/**
 * Порт логики скилла sw1pp3r/Kaspi-skill (scripts/kaspi.py) на TypeScript:
 * нормализация поисковой выдачи, релевантность, обязательные/исключающие признаки,
 * склейка дублей модели, окна доставки, разбор страницы товара и предложений продавцов.
 */

export type DeliveryGroup = "today" | "tomorrow" | "later" | "unknown";
export type DeliveryWindow = "today" | "tomorrow" | "fast" | "any";

export const SHOP_ROOT = "https://kaspi.kz/shop";

const STOPWORDS = new Set([
  "и", "в", "на", "для", "с", "по", "из", "шт", "штук", "купить", "товар", "kaspi", "каспи", "kz",
]);

const RU_MONTHS = [
  "", "января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября",
  "октября", "ноября", "декабря",
];

export interface SearchItem {
  id: string;
  configSku?: string;
  title: string;
  brand?: string;
  price?: string;
  unitPrice: number | null;
  rating: number | null;
  reviews: number | null;
  link: string | null;
  categoryId?: string;
  category: string[];
  categoryCodes: string[];
  baseProductCodes: string[];
  deliveryDuration: string | null;
  deliveryGroup: DeliveryGroup;
  deliveryLabel: string;
  matchedQueries: string[];
  relevanceScore?: number;
  rejectionReasons?: string[];
  canonicalModelKey?: string;
  variants?: number;
  image?: string | null;
}

export interface SellerOffer {
  merchantId: string | null;
  merchantName: string | null;
  merchantSku: string | null;
  merchantRating: number | null;
  merchantReviews: number | null;
  price: number | null;
  deliveryType: string | null;
  deliveryDate: string | null;
  deliveryCost: number | null;
  deliveryGroup: DeliveryGroup;
  deliveryLabel: string;
}

export interface ProductContext {
  brand: string | null;
  categoryCodes: string[];
  baseProductCodes: string[];
  groups: null;
  productSeries: string[];
}

export interface ProductDetail {
  url: string;
  sku: string | null;
  title: string | null;
  brand: string | null;
  rating: number | null;
  reviews: number | null;
  lowPrice: number | null;
  highPrice: number | null;
  description: string | null;
  specifications: { group?: string; name: string; value: string }[];
  context: ProductContext;
  warnings: string[];
  image: string | null;
}

export function deliveryInfo(raw: unknown): { deliveryDuration: string | null; deliveryGroup: DeliveryGroup; deliveryLabel: string } {
  const value = String(raw ?? "").trim().toUpperCase() || null;
  let group: DeliveryGroup = "unknown";
  let label = "Срок не подтвержден";
  if (value === "EXPRESS" || value === "TODAY") {
    group = "today";
    label = value === "EXPRESS" ? "Экспресс / сегодня*" : "Сегодня*";
  } else if (value === "TOMORROW") {
    group = "tomorrow";
    label = "Завтра*";
  } else if (value && /^TILL_(\d+)_DAYS$/.test(value)) {
    group = "later";
    label = `До ${value.match(/^TILL_(\d+)_DAYS$/)![1]} дн.*`;
  } else if (value === "OTHER") {
    group = "later";
    label = "Позже / срок в карточке*";
  }
  return { deliveryDuration: value, deliveryGroup: group, deliveryLabel: label };
}

export function isKaspiUrl(url: string): boolean {
  try {
    const u = new URL(url);
    const h = u.hostname.toLowerCase();
    return (u.protocol === "https:" || u.protocol === "http:") && (h === "kaspi.kz" || h.endsWith(".kaspi.kz"));
  } catch {
    return false;
  }
}

/** Публичная ссылка без сессионных и трекинговых параметров — только код города. */
export function publicProductUrl(link: string | null | undefined, cityCode: string): string | null {
  if (!link) return null;
  const abs = link.startsWith("http") ? link : SHOP_ROOT + link;
  if (!isKaspiUrl(abs)) return null;
  const u = new URL(abs);
  return `${u.protocol}//${u.host}${u.pathname}?c=${encodeURIComponent(cityCode)}`;
}

/** Код товара из ссылки вида /shop/p/name-123456/ */
export function skuFromUrl(url: string): string | null {
  const m = url.match(/-(\d{5,})\/?(?:[?#]|$)/);
  return m ? m[1] : null;
}

function num(v: unknown): number | null {
  if (v == null || v === "") return null;
  const x = typeof v === "number" ? v : Number(String(v).replace(/\s/g, "").replace(",", "."));
  return Number.isFinite(x) ? x : null;
}

function arr(v: unknown): string[] {
  return Array.isArray(v) ? v.filter((x) => x != null).map(String) : [];
}

export function normalizeItem(raw: Record<string, unknown>, query: string, cityCode: string): SearchItem {
  const images = raw.previewImages as { medium?: string; small?: string }[] | undefined;
  return {
    id: String(raw.id ?? raw.configSku ?? ""),
    configSku: raw.configSku != null ? String(raw.configSku) : undefined,
    title: String(raw.title ?? ""),
    brand: raw.brand != null ? String(raw.brand) : undefined,
    price: raw.priceFormatted != null ? String(raw.priceFormatted) : undefined,
    unitPrice: num(raw.unitPrice),
    rating: num(raw.rating),
    reviews: num(raw.reviewsQuantity ?? raw.reviews),
    link: publicProductUrl(raw.shopLink as string | undefined, cityCode),
    categoryId: raw.categoryId != null ? String(raw.categoryId) : undefined,
    category: arr(raw.category ?? raw.categoryRu),
    categoryCodes: arr(raw.categoryCodes),
    baseProductCodes: arr(raw.baseProductCodes),
    matchedQueries: [query],
    image: Array.isArray(images) && images[0] ? (images[0].medium ?? images[0].small ?? null) : null,
    ...deliveryInfo(raw.deliveryDuration),
  };
}

export function normalizeWords(value: unknown): string[] {
  return (String(value ?? "").toLowerCase().match(/[0-9a-zа-яё]+/g) ?? []).filter(
    (t) => !STOPWORDS.has(t) && t.length > 1,
  );
}

function compact(value: unknown): string {
  return String(value ?? "").toLowerCase().replace(/[^0-9a-zа-яё]+/g, "");
}

function searchableText(item: SearchItem): string {
  const values: string[] = [];
  for (const v of [item.title, item.brand, item.categoryId]) if (v) values.push(String(v));
  values.push(...item.category, ...item.categoryCodes, ...item.baseProductCodes);
  return values.join(" ").toLowerCase();
}

function matchesGroup(haystack: string, expression: string): boolean {
  const ch = compact(haystack);
  return expression
    .split("|")
    .map((o) => o.trim().toLowerCase())
    .filter(Boolean)
    .some((o) => haystack.includes(o) || ch.includes(compact(o)));
}

export function queryScore(item: SearchItem, query: string): number {
  const hay = searchableText(item);
  const tokens = new Set(normalizeWords(hay));
  const ch = compact(hay);
  const qt = normalizeWords(query);
  if (!qt.length) return 0;
  let mw = 0;
  let tw = 0;
  let modelHit = false;
  for (const t of qt) {
    const isModel = /\d/.test(t) && t.length >= 3;
    const w = isModel ? 3 : 1;
    tw += w;
    if (tokens.has(t) || (isModel && ch.includes(compact(t)))) {
      mw += w;
      modelHit ||= isModel;
    }
  }
  let score = (75 * mw) / Math.max(1, tw);
  const brand = (item.brand ?? "").trim().toLowerCase();
  if (brand && brand !== "без бренда" && brand !== "no name" && query.toLowerCase().includes(brand)) score += 10;
  if (modelHit) score += 15;
  const nq = normalizeWords(query).join(" ");
  if (nq && normalizeWords(item.title).join(" ").includes(nq)) score += 10;
  score += Math.min(10, 4 * Math.max(0, item.matchedQueries.length - 1));
  return Math.min(100, Math.round(score * 100) / 100);
}

const DELIVERY_ORDER: Record<DeliveryGroup, number> = { today: 0, tomorrow: 1, later: 2, unknown: 3 };

export interface Filters {
  requireTerms: string[];
  excludeTerms: string[];
  minRelevance: number;
}

export function rankAndFilter(items: SearchItem[], queries: string[], f: Filters): { accepted: SearchItem[]; rejected: SearchItem[] } {
  const accepted: SearchItem[] = [];
  const rejected: SearchItem[] = [];
  for (const item of items) {
    const hay = searchableText(item);
    const reasons: string[] = [];
    if (f.requireTerms.length && !f.requireTerms.every((t) => matchesGroup(hay, t))) reasons.push("не выполнены обязательные признаки");
    if (f.excludeTerms.some((t) => matchesGroup(hay, t))) reasons.push("совпало исключающее слово");
    const best = Math.max(0, ...queries.map((q) => queryScore(item, q)));
    item.relevanceScore = best;
    if (best < f.minRelevance) reasons.push(`низкая релевантность (${best})`);
    if (reasons.length) {
      item.rejectionReasons = reasons;
      rejected.push(item);
    } else accepted.push(item);
  }
  accepted.sort(
    (a, b) =>
      (b.relevanceScore ?? 0) - (a.relevanceScore ?? 0) ||
      DELIVERY_ORDER[a.deliveryGroup] - DELIVERY_ORDER[b.deliveryGroup] ||
      Math.log1p(b.reviews ?? 0) - Math.log1p(a.reviews ?? 0) ||
      (a.unitPrice ?? Infinity) - (b.unitPrice ?? Infinity),
  );
  return { accepted, rejected };
}

export function canonicalModelKey(item: SearchItem): string {
  const source = item.baseProductCodes.join(" ").toLowerCase();
  const candidates = source.match(/(?<![0-9a-zа-яё])(?=[0-9a-zа-яё.\-]{3,})(?:[a-zа-яё]*\d[0-9a-zа-яё.\-]*)/g) ?? [];
  const ids = new Set([compact(item.id), compact(item.configSku)]);
  const models = candidates.map(compact).filter((c) => c.length >= 3 && !ids.has(c));
  const model = models.reduce((a, b) => (b.length > a.length ? b : a), "");
  if (!model) return `id:${item.id || compact(item.title)}`;
  return `${compact(item.brand || "unknown")}:${compact(item.categoryId || item.categoryCodes[0] || "")}:${model}`;
}

/** Склейка одинаковых моделей: в группе выигрывает листинг с более быстрой доставкой. */
export function dedupeModels(items: SearchItem[]): SearchItem[] {
  const groups = new Map<string, SearchItem[]>();
  for (const it of items) {
    const key = canonicalModelKey(it);
    it.canonicalModelKey = key;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(it);
  }
  const out: SearchItem[] = [];
  for (const variants of groups.values()) {
    variants.sort(
      (a, b) =>
        DELIVERY_ORDER[a.deliveryGroup] - DELIVERY_ORDER[b.deliveryGroup] ||
        (b.relevanceScore ?? 0) - (a.relevanceScore ?? 0) ||
        (a.unitPrice ?? Infinity) - (b.unitPrice ?? Infinity),
    );
    const winner = variants[0];
    winner.matchedQueries = [...new Set(variants.flatMap((v) => v.matchedQueries))];
    winner.variants = variants.length;
    out.push(winner);
  }
  out.sort(
    (a, b) =>
      (b.relevanceScore ?? 0) - (a.relevanceScore ?? 0) ||
      DELIVERY_ORDER[a.deliveryGroup] - DELIVERY_ORDER[b.deliveryGroup],
  );
  return out;
}

export function acceptedGroups(w: DeliveryWindow): Set<DeliveryGroup> {
  return new Set<DeliveryGroup>(
    ({ today: ["today"], tomorrow: ["tomorrow"], fast: ["today", "tomorrow"], any: ["today", "tomorrow", "later"] } as const)[w],
  );
}

export function partitionByDelivery(items: SearchItem[], w: DeliveryWindow) {
  const ok = acceptedGroups(w);
  const primary: SearchItem[] = [];
  const later: SearchItem[] = [];
  const unknown: SearchItem[] = [];
  for (const it of items) {
    if (ok.has(it.deliveryGroup)) primary.push(it);
    else if (it.deliveryGroup === "unknown") unknown.push(it);
    else later.push(it);
  }
  return { primary, later, unknown };
}

/* ---------- Страница товара ---------- */

function decodeHtml(s: string): string {
  return s
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&");
}

export function cleanHtml(v: unknown): string | null {
  if (v == null) return null;
  const t = decodeHtml(String(v).replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, " "))
    .replace(/[ \t]+/g, " ")
    .replace(/\s*\n\s*/g, "\n")
    .trim();
  return t || null;
}

/** Достаёт первое JSON-значение после "key": из текста страницы. */
export function extractJsonValue(page: string, key: string): unknown {
  const re = new RegExp(`"${key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"\\s*:\\s*`, "g");
  let m: RegExpExecArray | null;
  while ((m = re.exec(page))) {
    const v = rawDecode(page, m.index + m[0].length);
    if (v !== undefined) return v;
  }
  return undefined;
}

/** Аналог json.JSONDecoder().raw_decode — парсит одно JSON-значение с позиции. */
export function rawDecode(text: string, start: number): unknown {
  const ch = text[start];
  if (ch !== "[" && ch !== "{" && ch !== '"') {
    const m = text.slice(start, start + 40).match(/^(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|true|false|null)/);
    return m ? JSON.parse(m[1]) : undefined;
  }
  let depth = 0;
  let inStr = false;
  for (let i = start; i < text.length; i++) {
    const c = text[i];
    if (inStr) {
      if (c === "\\") i++;
      else if (c === '"') {
        inStr = false;
        if (depth === 0) return safeParse(text.slice(start, i + 1));
      }
      continue;
    }
    if (c === '"') inStr = true;
    else if (c === "[" || c === "{") depth++;
    else if (c === "]" || c === "}") {
      depth--;
      if (depth === 0) return safeParse(text.slice(start, i + 1));
    }
  }
  return undefined;
}

function safeParse(s: string): unknown {
  try {
    return JSON.parse(s);
  } catch {
    return undefined;
  }
}

function walk(value: unknown, visit: (o: Record<string, unknown>) => boolean): Record<string, unknown> | null {
  if (Array.isArray(value)) {
    for (const v of value) {
      const r = walk(v, visit);
      if (r) return r;
    }
  } else if (value && typeof value === "object") {
    const o = value as Record<string, unknown>;
    if (visit(o)) return o;
    for (const v of Object.values(o)) {
      const r = walk(v, visit);
      if (r) return r;
    }
  }
  return null;
}

export function extractJsonLd(page: string): Record<string, unknown> | null {
  const re = /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(page))) {
    const parsed = safeParse(decodeHtml(m[1].trim()));
    const found = walk(parsed, (o) => {
      const t = o["@type"];
      return t === "Product" || (Array.isArray(t) && t.includes("Product"));
    });
    if (found) return found;
  }
  return null;
}

export function extractSpecs(page: string): { group?: string; name: string; value: string }[] {
  const start = page.indexOf('"specifications"');
  if (start < 0) return [];
  const arrStart = page.indexOf("[", start);
  const groups = arrStart >= 0 ? rawDecode(page, arrStart) : undefined;
  const specs: { group?: string; name: string; value: string }[] = [];
  if (Array.isArray(groups)) {
    for (const g of groups as Record<string, unknown>[]) {
      if (!g || typeof g !== "object" || !Array.isArray(g.features)) continue;
      for (const f of g.features as Record<string, unknown>[]) {
        const name = String(f?.name ?? "").trim();
        const vals = Array.isArray(f?.featureValues)
          ? (f.featureValues as Record<string, unknown>[]).filter((x) => x?.value != null).map((x) => String(x.value).trim())
          : [];
        if (name && vals.length) specs.push({ group: String(g.name ?? "").trim(), name, value: vals.join(", ") });
      }
    }
  }
  return specs.slice(0, 120);
}

export function detectConflicts(description: string | null, specs: { name: string; value: string }[]): string[] {
  const warnings: string[] = [];
  const d = (description ?? "").toLowerCase();
  const map = new Map(specs.map((s) => [s.name.trim().toLowerCase(), s.value.trim()]));
  const length = map.get("длина");
  if (length) {
    const sm = length.match(/\d+(?:[.,]\d+)?/);
    const ranges = [...d.matchAll(/(\d+(?:[.,]\d+)?)\s*(?:-|–|—|до)\s*(\d+(?:[.,]\d+)?)\s*см/g)];
    if (sm && ranges.length) {
      const x = parseFloat(sm[0].replace(",", "."));
      const fits = ranges.some((r) => parseFloat(r[1].replace(",", ".")) <= x && x <= parseFloat(r[2].replace(",", ".")));
      if (!fits) warnings.push(`Длина расходится: характеристики ${length}, описание ${ranges[0][1]}–${ranges[0][2]} см`);
    }
  }
  const material = (map.get("материал") ?? "").toLowerCase();
  const precise = ["бук", "береза", "берёза", "тик", "дуб", "бамбук"].filter((m) => d.includes(m));
  if ((material === "дерево" || material === "древесина") && precise.length) {
    warnings.push(`Материал указан неравномерно: в характеристиках «${material}», в описании «${precise[0]}»`);
  }
  return warnings;
}

export function parseProductPage(page: string, url: string): ProductDetail {
  const product = extractJsonLd(page);
  const title = page.match(/<title>([\s\S]*?)<\/title>/i);
  let brand: unknown = product?.brand;
  if (brand && typeof brand === "object") brand = (brand as Record<string, unknown>).name;
  const rating = (product?.aggregateRating ?? null) as Record<string, unknown> | null;
  let offers = product?.offers as unknown;
  if (Array.isArray(offers)) offers = offers[0];
  const o = (offers ?? {}) as Record<string, unknown>;
  const specs = extractSpecs(page);
  let description = cleanHtml(product?.description);
  if (!description) {
    const m = page.match(/"description"\s*:\s*"([\s\S]*?)"\s*,\s*"image"/);
    if (m) description = cleanHtml(safeParse(`"${m[1]}"`) as string);
  }
  const categoryCodes = extractJsonValue(page, "categoryCodes");
  const baseCodes = extractJsonValue(page, "baseProductCodes");
  if (!brand) brand = extractJsonValue(page, "brand");
  let image: unknown = product?.image;
  if (Array.isArray(image)) image = image[0];
  return {
    url,
    sku: product?.sku != null ? String(product.sku) : skuFromUrl(url),
    title: (product?.name as string) ?? cleanHtml(title?.[1]),
    brand: typeof brand === "string" ? brand : null,
    rating: num(rating?.ratingValue),
    reviews: num(rating?.reviewCount ?? rating?.ratingCount),
    lowPrice: num(o.lowPrice ?? o.price),
    highPrice: num(o.highPrice ?? o.price),
    description,
    specifications: specs,
    context: {
      brand: typeof brand === "string" ? brand : null,
      categoryCodes: arr(categoryCodes),
      baseProductCodes: arr(baseCodes),
      groups: null,
      productSeries: [],
    },
    warnings: detectConflicts(description, specs),
    image: typeof image === "string" ? image : null,
  };
}

/* ---------- Предложения продавцов ---------- */

export function offerPayload(productId: string, cityCode: string, zone: string | null, ctx: ProductContext, limit: number) {
  const payload: Record<string, unknown> = {
    cityId: cityCode,
    id: productId,
    merchantUID: [],
    limit,
    page: 0,
    product: {
      brand: ctx.brand,
      categoryCodes: ctx.categoryCodes,
      baseProductCodes: ctx.baseProductCodes,
      groups: ctx.groups,
      productSeries: ctx.productSeries,
    },
    sortOption: "PRICE",
    highRating: null,
    searchText: null,
    isExcellentMerchant: false,
    installationId: "-1",
  };
  if (zone) payload.zoneId = [zone];
  return payload;
}

function localDateParts(iso: string, timeZone: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(d);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return { date: `${get("year")}-${get("month")}-${get("day")}`, month: Number(get("month")), day: Number(get("day")), time: `${get("hour")}:${get("minute")}` };
}

export function normalizeOffers(payload: unknown, timeZone = "Asia/Almaty", now = new Date()): SellerOffer[] {
  const list = (payload as { offers?: unknown[] })?.offers;
  if (!Array.isArray(list)) return [];
  const today = localDateParts(now.toISOString(), timeZone)?.date ?? "";
  const out: SellerOffer[] = [];
  for (const raw of list as Record<string, unknown>[]) {
    if (!raw || typeof raw !== "object") continue;
    const opts: { type: string; at: string | null; cost: number | null }[] = [];
    const ro = raw.deliveryOptions;
    if (ro && typeof ro === "object") {
      for (const [name, v] of Object.entries(ro as Record<string, Record<string, unknown>>)) {
        if (!v || typeof v !== "object") continue;
        opts.push({
          type: String(v.deliveryType ?? name).toUpperCase(),
          at: v.delivery ? String(v.delivery) : null,
          cost: num(v.deliveryCost ?? v.cost),
        });
      }
    }
    const pref = String(raw.deliveryType ?? "").toUpperCase();
    const chosen =
      opts.find((o) => o.type === pref) ?? opts.find((o) => o.type === "EXPRESS") ?? opts.find((o) => o.type === "TO_DOOR") ?? opts[0];
    let info = deliveryInfo(raw.deliveryDuration);
    let deliveryDate: string | null = null;
    let label = info.deliveryLabel;
    if (chosen?.at) {
      const lp = localDateParts(chosen.at, timeZone);
      if (lp) {
        deliveryDate = lp.date;
        const delta = Math.round((Date.parse(lp.date) - Date.parse(today)) / 86_400_000);
        const group: DeliveryGroup = delta <= 0 ? "today" : delta === 1 ? "tomorrow" : "later";
        info = { ...info, deliveryGroup: group };
        const kind = chosen.type === "EXPRESS" ? "Express" : chosen.type === "PICKUP" ? "Самовывоз" : "Доставка";
        const cost = chosen.cost ? `${Math.round(chosen.cost).toLocaleString("ru-RU")} ₸` : "бесплатно";
        label = `${kind}, ${lp.day} ${RU_MONTHS[lp.month]} до ${lp.time}, ${cost}*`;
      }
    }
    out.push({
      merchantId: raw.merchantId != null ? String(raw.merchantId) : null,
      merchantName: raw.merchantName != null ? String(raw.merchantName) : null,
      merchantSku: raw.merchantSku != null ? String(raw.merchantSku) : null,
      merchantRating: num(raw.merchantRating),
      merchantReviews: num(raw.merchantReviewsQuantity),
      price: num(raw.price),
      deliveryType: chosen?.type ?? null,
      deliveryDate,
      deliveryCost: chosen?.cost ?? null,
      deliveryGroup: info.deliveryGroup,
      deliveryLabel: label,
    });
  }
  return out;
}

export function selectOffer(offers: SellerOffer[], w: DeliveryWindow): SellerOffer | null {
  const ok = acceptedGroups(w);
  const eligible = offers.filter((o) => ok.has(o.deliveryGroup));
  const pool = eligible.length ? eligible : offers;
  if (!pool.length) return null;
  return [...pool].sort(
    (a, b) =>
      DELIVERY_ORDER[a.deliveryGroup] - DELIVERY_ORDER[b.deliveryGroup] ||
      (a.price ?? Infinity) - (b.price ?? Infinity) ||
      (b.merchantRating ?? 0) - (a.merchantRating ?? 0),
  )[0];
}
