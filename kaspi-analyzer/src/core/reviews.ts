/**
 * Аналитика отзывов Kaspi. API отзывов отдаёт дату, оценку, текст, фото покупателей (galleryImages)
 * и магазин-продавец (merchant) — десктопный сайт их скрывает (наблюдение расширения kaspi-plus).
 * Для продавца это три вещи: спрос по датам, доли продавцов по отзывам и типичные жалобы.
 */

export interface ReviewImage {
  small: string | null;
  large: string | null;
}

export interface Review {
  id: string;
  author: string;
  /** ISO-дата (yyyy-mm-dd) или null, если не распознана */
  date: string | null;
  rating: number;
  plus: string;
  minus: string;
  text: string;
  images: ReviewImage[];
  merchantCode: string | null;
  merchantName: string | null;
  helpful: number;
}

export interface StarCounts {
  1: number;
  2: number;
  3: number;
  4: number;
  5: number;
}

const isHttp = (u: unknown): u is string => typeof u === "string" && /^https?:\/\//i.test(u);

/** Дата отзыва приходит строкой «21.03.2024», ISO или числом-таймстампом. */
export function parseReviewDate(raw: unknown): string | null {
  if (raw == null || raw === "") return null;
  if (typeof raw === "number" && Number.isFinite(raw)) {
    const d = new Date(raw > 1e12 ? raw : raw * 1000);
    return Number.isNaN(d.getTime()) ? null : d.toISOString().slice(0, 10);
  }
  const s = String(raw).trim();
  const m = s.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})/);
  if (m) return `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
  const iso = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;
  if (/^\d{10,13}$/.test(s)) return parseReviewDate(Number(s));
  return null;
}

export function normalizeReview(raw: Record<string, unknown>, idx: number): Review {
  const comment = (raw.comment ?? {}) as Record<string, unknown>;
  const merchant = (raw.merchant ?? null) as Record<string, unknown> | null;
  const feedback = (raw.feedback ?? {}) as Record<string, unknown>;
  const gallery = Array.isArray(raw.galleryImages) ? (raw.galleryImages as Record<string, unknown>[]) : [];
  const images: ReviewImage[] = gallery
    .filter((g) => g && typeof g === "object" && (isHttp(g.large) || isHttp(g.medium) || isHttp(g.small)))
    .map((g) => ({
      small: isHttp(g.small) ? g.small : isHttp(g.medium) ? g.medium : null,
      large: isHttp(g.large) ? g.large : isHttp(g.medium) ? g.medium : isHttp(g.small) ? g.small : null,
    }));
  const rating = Number(raw.rating);
  return {
    id: String(raw.id ?? `${raw.author ?? "?"}_${raw.date ?? ""}_${idx}`),
    author: String(raw.author ?? "Покупатель"),
    date: parseReviewDate(raw.date),
    rating: Number.isFinite(rating) ? Math.max(0, Math.min(5, rating)) : 0,
    plus: typeof comment.plus === "string" ? comment.plus.trim() : "",
    minus: typeof comment.minus === "string" ? comment.minus.trim() : "",
    text: typeof comment.text === "string" ? comment.text.trim() : "",
    images,
    merchantCode: merchant && merchant.code != null && String(merchant.code).trim() ? String(merchant.code).trim() : null,
    merchantName: merchant && typeof merchant.name === "string" && merchant.name.trim() ? merchant.name.trim() : null,
    helpful: typeof feedback.positive === "number" ? feedback.positive : 0,
  };
}

/** summary.statistic: [{rate|rating|stars, count|total}] */
export function parseStarSummary(summary: unknown): StarCounts | null {
  const stat = (summary as { statistic?: unknown })?.statistic;
  if (!Array.isArray(stat) || !stat.length) return null;
  const c: StarCounts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  let ok = false;
  for (const it of stat as Record<string, unknown>[]) {
    const rate = Math.round(Number(it?.rate ?? it?.rating ?? it?.stars ?? it?.score ?? 0));
    const cnt = Number(it?.count ?? it?.total ?? 0);
    if (rate >= 1 && rate <= 5 && Number.isFinite(cnt)) {
      c[rate as 1 | 2 | 3 | 4 | 5] = cnt;
      ok = true;
    }
  }
  return ok ? c : null;
}

export function starCountsFrom(reviews: Review[]): StarCounts {
  const c: StarCounts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  for (const r of reviews) {
    const s = Math.round(r.rating);
    if (s >= 1 && s <= 5) c[s as 1 | 2 | 3 | 4 | 5] += 1;
  }
  return c;
}

const DAY = 86_400_000;

export interface Velocity {
  /** Отзывов за последние N дней */
  last30: number;
  last90: number;
  /** Отзывов в месяц по последним 90 дням (или по доступному окну) */
  perMonth: number;
  /** Окно в днях, по которому посчитана скорость */
  windowDays: number;
  /** true — выгрузка не дотянулась до начала окна, скорость — нижняя граница */
  lowerBound: boolean;
  oldest: string | null;
  newest: string | null;
}

/**
 * Скорость отзывов по датам. reviews — свежие отзывы (сортировка «сначала новые»).
 * complete — выгружены все отзывы карточки.
 */
export function reviewVelocity(reviews: Review[], now: Date, complete: boolean): Velocity {
  const dated = reviews.map((r) => r.date).filter((d): d is string => !!d).sort();
  const t = now.getTime();
  const age = (d: string) => (t - Date.parse(`${d}T12:00:00Z`)) / DAY;
  const last30 = dated.filter((d) => age(d) <= 30).length;
  const last90 = dated.filter((d) => age(d) <= 90).length;
  const oldest = dated[0] ?? null;
  const newest = dated[dated.length - 1] ?? null;
  const coveredDays = oldest ? age(oldest) : 0;
  // Если выгрузка не покрыла 90 дней и есть ещё отзывы — считаем по покрытому окну.
  // Окно — 90 дней или меньше, если отзывы не покрывают 90 дней (молодая карточка или неполная выгрузка).
  let windowDays = 90;
  let lowerBound = false;
  if (coveredDays < 90) {
    windowDays = Math.max(7, coveredDays);
    lowerBound = !complete && coveredDays < 7;
  }
  const inWindow = dated.filter((d) => age(d) <= windowDays).length;
  return {
    last30,
    last90,
    perMonth: windowDays > 0 ? (inWindow / windowDays) * 30 : 0,
    windowDays: Math.round(windowDays),
    lowerBound,
    oldest,
    newest,
  };
}

/** Отзывы по месяцам за последние N месяцев (для гистограммы). */
export function monthlyCounts(reviews: Review[], now: Date, months = 12): { month: string; label: string; count: number }[] {
  const out: { month: string; label: string; count: number }[] = [];
  const names = ["янв", "фев", "мар", "апр", "май", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"];
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    const key = d.toISOString().slice(0, 7);
    out.push({ month: key, label: names[d.getUTCMonth()], count: 0 });
  }
  const idx = new Map(out.map((o, i) => [o.month, i]));
  for (const r of reviews) {
    if (!r.date) continue;
    const i = idx.get(r.date.slice(0, 7));
    if (i != null) out[i].count += 1;
  }
  return out;
}

export interface MerchantShare {
  code: string | null;
  name: string;
  reviews: number;
  share: number;
  avgRating: number;
}

/** Доли продавцов по отзывам за окно (по умолчанию 90 дней) — прокси доли продаж. */
export function merchantShares(reviews: Review[], now: Date, days = 90): { rows: MerchantShare[]; total: number; withMerchant: number } {
  const t = now.getTime();
  const pool = reviews.filter((r) => !r.date || (t - Date.parse(`${r.date}T12:00:00Z`)) / DAY <= days);
  const map = new Map<string, { code: string | null; name: string; n: number; sum: number }>();
  let withMerchant = 0;
  for (const r of pool) {
    if (!r.merchantName && !r.merchantCode) continue;
    withMerchant++;
    const key = r.merchantCode ? `c:${r.merchantCode}` : `n:${(r.merchantName ?? "").toLowerCase()}`;
    const cur = map.get(key) ?? { code: r.merchantCode, name: r.merchantName ?? r.merchantCode ?? "—", n: 0, sum: 0 };
    cur.n += 1;
    cur.sum += r.rating;
    map.set(key, cur);
  }
  const rows = [...map.values()]
    .map((m) => ({ code: m.code, name: m.name, reviews: m.n, share: withMerchant ? m.n / withMerchant : 0, avgRating: m.n ? m.sum / m.n : 0 }))
    .sort((a, b) => b.reviews - a.reviews);
  return { rows, total: pool.length, withMerchant };
}

export interface ComplaintTheme {
  key: string;
  label: string;
  count: number;
  /** Доля среди негативных отзывов */
  share: number;
  quotes: string[];
}

const THEMES: { key: string; label: string; re: RegExp }[] = [
  { key: "defect", label: "Брак, сломался, не работает", re: /брак|слома|не работа|перестал|трещин|разбит|лопн|порва|отвалил|сгорел|дефект|не включ/i },
  { key: "size", label: "Размер, не подошёл", re: /размер|маломер|большемер|не подош|мал[а-я]* |велик|узк|короч|длинн/i },
  { key: "mismatch", label: "Не соответствует описанию / фото", re: /не соответ|не как на фото|отлича|другой цвет|другого цвета|не тот|не та |описани/i },
  { key: "quality", label: "Качество, материал, запах", re: /качеств|дешёв|дешев|тонк|хлип|запах|воня|пластик|китай|ткань|облез|линя/i },
  { key: "fake", label: "Подделка, не оригинал", re: /подделк|не оригинал|фейк|копия|паль/i },
  { key: "delivery", label: "Доставка, упаковка, комплектация", re: /доставк|курьер|упаков|помят|коробк|комплект|не хватал|не положил|привезли/i },
  { key: "seller", label: "Продавец, обслуживание", re: /продав|магазин|не отвеча|возврат|обман|хамств/i },
];

export function reviewText(r: Review): string {
  return [r.minus, r.text, r.plus].filter(Boolean).join(" ");
}

/** Темы жалоб в отзывах на 1–3★ с примерами цитат. */
export function complaintThemes(reviews: Review[], maxQuotes = 2): { negative: number; negativeShare: number; themes: ComplaintTheme[] } {
  const neg = reviews.filter((r) => r.rating > 0 && r.rating <= 3);
  const themes = THEMES.map((t) => {
    const hits = neg.filter((r) => t.re.test(reviewText(r)));
    return {
      key: t.key,
      label: t.label,
      count: hits.length,
      share: neg.length ? hits.length / neg.length : 0,
      quotes: [
        ...new Set(
          hits
            .map((r) => {
              const s = (r.minus || r.text || r.plus).replace(/\s+/g, " ");
              return s.length > 160 ? `${s.slice(0, 157)}…` : s;
            })
            .filter(Boolean),
        ),
      ].slice(0, maxQuotes),
    };
  })
    .filter((t) => t.count > 0)
    .sort((a, b) => b.count - a.count);
  const rated = reviews.filter((r) => r.rating > 0).length;
  return { negative: neg.length, negativeShare: rated ? neg.length / rated : 0, themes };
}

/** Компактная сводка для хранения в товаре (без самих отзывов и фото). */
export interface ReviewStats {
  fetchedAt: string;
  loaded: number;
  complete: boolean;
  totalPhotos: number | null;
  stars: StarCounts;
  starsFromSummary: boolean;
  velocity: Velocity;
  monthly: { month: string; label: string; count: number }[];
  merchants: MerchantShare[];
  merchantsWithData: number;
  negativeShare: number;
  themes: ComplaintTheme[];
}

export function buildReviewStats(
  reviews: Review[],
  opts: { now: Date; complete: boolean; summaryStars: StarCounts | null; totalPhotos: number | null },
): ReviewStats {
  const ms = merchantShares(reviews, opts.now);
  const c = complaintThemes(reviews);
  return {
    fetchedAt: opts.now.toISOString(),
    loaded: reviews.length,
    complete: opts.complete,
    totalPhotos: opts.totalPhotos,
    stars: opts.summaryStars ?? starCountsFrom(reviews),
    starsFromSummary: !!opts.summaryStars,
    velocity: reviewVelocity(reviews, opts.now, opts.complete),
    monthly: monthlyCounts(reviews, opts.now),
    merchants: ms.rows.slice(0, 15),
    merchantsWithData: ms.withMerchant,
    negativeShare: c.negativeShare,
    themes: c.themes,
  };
}
