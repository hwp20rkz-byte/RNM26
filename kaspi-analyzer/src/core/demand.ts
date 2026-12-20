import type { MarketSnapshot } from "./economics";
import type { Velocity } from "./reviews";

export interface DemandSettings {
  /** Какая доля покупателей оставляет отзыв, % (на Kaspi обычно 3–10 %) */
  reviewRate: number;
  /** Предполагаемый возраст карточки, мес — если истории снимков ещё нет */
  defaultAgeMonths: number;
}

export const DEFAULT_DEMAND: DemandSettings = { reviewRate: 5, defaultAgeMonths: 12 };

export interface DemandEstimate {
  /** Продаж карточки в месяц (все продавцы вместе) */
  monthlySales: number | null;
  method: "reviews_dated" | "tracking" | "reviews_age" | "none";
  confidence: "низкая" | "средняя";
  note: string;
}

/**
 * Kaspi не публикует продажи. Оцениваем их через отзывы:
 * 1) по приросту отзывов между снимками (точнее, нужно ≥ 3 дней наблюдения);
 * 2) по общему числу отзывов и предполагаемому возрасту карточки (грубо).
 */
export function estimateDemand(
  snapshots: MarketSnapshot[],
  currentReviews: number | null,
  settings: DemandSettings,
  dated?: Velocity | null,
): DemandEstimate {
  const rate = Math.max(0.1, settings.reviewRate) / 100;
  // 0) Лучший источник: даты отзывов из API — скорость сразу, без ожидания снимков
  if (dated && !dated.lowerBound && (dated.last90 > 0 || dated.windowDays >= 30)) {
    return {
      monthlySales: Math.round(dated.perMonth / rate),
      method: "reviews_dated",
      confidence: dated.windowDays >= 60 && dated.last90 >= 10 ? "средняя" : "низкая",
      note: `${(Math.round(dated.perMonth * 10) / 10).toLocaleString("ru-RU")} отзывов/мес по датам за ${dated.windowDays} дн. (за 30 дн.: ${dated.last30}), доля оставляющих отзыв ${settings.reviewRate}%`,
    };
  }
  const withReviews = snapshots
    .filter((s) => typeof s.reviews === "number")
    .sort((a, b) => a.at.localeCompare(b.at));
  if (withReviews.length >= 2) {
    const first = withReviews[0];
    const last = withReviews[withReviews.length - 1];
    const days = (Date.parse(last.at) - Date.parse(first.at)) / 86_400_000;
    if (days >= 3) {
      const delta = Math.max(0, (last.reviews as number) - (first.reviews as number));
      const perMonth = (delta / days) * 30 / rate;
      return {
        monthlySales: Math.round(perMonth),
        method: "tracking",
        confidence: days >= 14 ? "средняя" : "низкая",
        note: `+${delta} отзывов за ${Math.round(days)} дн., доля оставляющих отзыв ${settings.reviewRate}%`,
      };
    }
  }
  const reviews = currentReviews ?? withReviews[withReviews.length - 1]?.reviews ?? null;
  if (reviews != null && reviews > 0) {
    const age = Math.max(1, settings.defaultAgeMonths);
    return {
      monthlySales: Math.round(reviews / rate / age),
      method: "reviews_age",
      confidence: "низкая",
      note: `${reviews} отзывов / ${settings.reviewRate}% / ${age} мес. Обновите рынок через 1–2 недели — оценка станет точнее`,
    };
  }
  return {
    monthlySales: null,
    method: "none",
    confidence: "низкая",
    note: "Нет отзывов — спрос не оценить. Ориентируйтесь на похожие карточки",
  };
}

export interface OfferLike {
  merchantName?: string | null;
  merchantId?: string | null;
  price?: number | null;
}

export interface CompetitionStats {
  sellers: number;
  minPrice: number | null;
  medianPrice: number | null;
  maxPrice: number | null;
  /** Место вашей цены среди продавцов (1 — самая низкая) */
  myRank: number | null;
}

export function competitionStats(
  offers: OfferLike[],
  myPrice: number | null,
  myShopName?: string,
): CompetitionStats {
  const own = (myShopName ?? "").trim().toLowerCase();
  const rivals = offers.filter(
    (o) =>
      typeof o.price === "number" &&
      o.price > 0 &&
      !(own && ((o.merchantName ?? "").toLowerCase() === own || (o.merchantId ?? "").toLowerCase() === own)),
  );
  const prices = rivals.map((o) => o.price as number).sort((a, b) => a - b);
  const median =
    prices.length === 0
      ? null
      : prices.length % 2
        ? prices[(prices.length - 1) / 2]
        : (prices[prices.length / 2 - 1] + prices[prices.length / 2]) / 2;
  return {
    sellers: prices.length,
    minPrice: prices[0] ?? null,
    medianPrice: median,
    maxPrice: prices[prices.length - 1] ?? null,
    myRank: myPrice != null && myPrice > 0 ? prices.filter((x) => x < myPrice).length + 1 : null,
  };
}

/**
 * Эвристика доли продаж карточки, которую заберёт продавец.
 * Kaspi показывает предложения по возрастанию цены — первая позиция забирает основную часть.
 */
export function expectedShare(myPrice: number, stats: CompetitionStats): number {
  if (stats.sellers === 0 || stats.minPrice == null) return 1;
  const n = stats.sellers + 1;
  if (myPrice <= stats.minPrice) return Math.max(0.35, 1 / n);
  if (stats.medianPrice != null && myPrice <= stats.medianPrice) return 1 / n;
  return 0.4 / n;
}
