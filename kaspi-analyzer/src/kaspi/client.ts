import { Review, StarCounts, normalizeReview, parseStarSummary } from "../core/reviews";
import { KaspiError, http, sleep } from "./http";
import {
  DeliveryWindow,
  Filters,
  ProductDetail,
  SearchItem,
  SellerOffer,
  dedupeModels,
  isKaspiUrl,
  normalizeItem,
  normalizeOffers,
  offerPayload,
  parseProductPage,
  partitionByDelivery,
  rankAndFilter,
  selectOffer,
} from "./parse";

const SEARCH_URL = "https://kaspi.kz/yml/product-view/pl/results";
const OFFER_URL = "https://kaspi.kz/yml/offer-view/offers";
const SHORTEN_URL = "https://kaspi.kz/shop/u/shorten";

export interface Location {
  cityCode: string;
  cityName: string;
  zone: string | null;
  timezone: string;
}

export const CITIES: Location[] = [
  { cityCode: "750000000", cityName: "Алматы", zone: "Magnum_ZONE1", timezone: "Asia/Almaty" },
  { cityCode: "710000000", cityName: "Астана", zone: null, timezone: "Asia/Almaty" },
  { cityCode: "511010000", cityName: "Шымкент", zone: null, timezone: "Asia/Almaty" },
  { cityCode: "351010000", cityName: "Караганда", zone: null, timezone: "Asia/Almaty" },
  { cityCode: "151010000", cityName: "Актобе", zone: null, timezone: "Asia/Aqtobe" },
  { cityCode: "551010000", cityName: "Павлодар", zone: null, timezone: "Asia/Almaty" },
  { cityCode: "631010000", cityName: "Усть-Каменогорск", zone: null, timezone: "Asia/Almaty" },
  { cityCode: "231010000", cityName: "Атырау", zone: null, timezone: "Asia/Atyrau" },
];

/** Ограничения скилла: не больше 6 вариантов запроса и 20 результатов на запрос, пауза между запросами. */
export const LIMITS = { queries: 6, perQuery: 20, details: 6, delayMs: 800 };

export interface SearchParams {
  queries: string[];
  location: Location;
  useZone: boolean;
  window: DeliveryWindow;
  filters: Filters;
  sort?: string;
}

export interface SearchResult {
  fetchedAt: string;
  primary: SearchItem[];
  later: SearchItem[];
  unknown: SearchItem[];
  rejected: SearchItem[];
  perQuery: { query: string; returned: number }[];
}

export async function searchKaspi(p: SearchParams, onProgress?: (msg: string) => void): Promise<SearchResult> {
  const queries = [...new Set(p.queries.map((q) => q.trim()).filter(Boolean))];
  if (!queries.length) throw new KaspiError("Введите хотя бы один запрос");
  if (queries.length > LIMITS.queries) throw new KaspiError(`Не больше ${LIMITS.queries} вариантов запроса за раз`);
  const zone = p.useZone ? p.location.zone : null;
  const byKey = new Map<string, SearchItem>();
  const perQuery: { query: string; returned: number }[] = [];
  for (const [i, q] of queries.entries()) {
    onProgress?.(`Поиск «${q}» (${i + 1}/${queries.length})`);
    const params = new URLSearchParams({ text: q, c: p.location.cityCode, sort: p.sort ?? "relevance", page: "0" });
    if (zone) params.set("q", `:availableInZones:${zone}`);
    const referer = `https://kaspi.kz/shop/search/?text=${encodeURIComponent(q)}&c=${p.location.cityCode}`;
    const data = (await http(`${SEARCH_URL}?${params}`, {
      headers: { Referer: referer, Accept: "application/json, text/*" },
      responseType: "json",
    })) as { data?: unknown[] };
    const raw = Array.isArray(data?.data) ? data.data : [];
    perQuery.push({ query: q, returned: raw.length });
    for (const r of raw.slice(0, LIMITS.perQuery)) {
      if (!r || typeof r !== "object") continue;
      const item = normalizeItem(r as Record<string, unknown>, q, p.location.cityCode);
      const key = item.id || item.link || item.title;
      const existing = byKey.get(key);
      if (existing) {
        if (!existing.matchedQueries.includes(q)) existing.matchedQueries.push(q);
      } else byKey.set(key, item);
    }
    if (i + 1 < queries.length) await sleep(LIMITS.delayMs);
  }
  const { accepted, rejected } = rankAndFilter([...byKey.values()], queries, p.filters);
  const deduped = dedupeModels(accepted);
  const parts = partitionByDelivery(deduped, p.window);
  return { fetchedAt: new Date().toISOString(), ...parts, rejected, perQuery };
}

export interface FullDetail extends ProductDetail {
  offers: SellerOffer[];
  selectedOffer: SellerOffer | null;
  offerError?: string;
  fetchedAt: string;
}

export async function fetchDetail(rawUrl: string, location: Location, useZone: boolean, window: DeliveryWindow): Promise<FullDetail> {
  if (!isKaspiUrl(rawUrl)) throw new KaspiError("Нужна ссылка на товар kaspi.kz");
  const u = new URL(rawUrl);
  if (!u.searchParams.get("c")) u.searchParams.set("c", location.cityCode);
  const page = (await http(u.toString(), { headers: { Referer: "https://kaspi.kz/shop/" } })) as string;
  const publicUrl = `${u.protocol}//${u.host}${u.pathname}?c=${location.cityCode}`;
  const detail = parseProductPage(String(page), publicUrl);
  let offers: SellerOffer[] = [];
  let offerError: string | undefined;
  if (detail.sku) {
    try {
      await sleep(LIMITS.delayMs);
      offers = await fetchOffers(detail.sku, publicUrl, location, useZone ? location.zone : null, detail);
    } catch (e) {
      offerError = (e as Error).message;
      detail.warnings.push("Не удалось проверить предложения продавцов");
    }
  }
  return {
    ...detail,
    offers,
    selectedOffer: selectOffer(offers, window),
    offerError,
    fetchedAt: new Date().toISOString(),
  };
}

export async function fetchOffers(
  sku: string,
  productUrl: string,
  location: Location,
  zone: string | null,
  detail: Pick<ProductDetail, "context">,
  limit = 50,
): Promise<SellerOffer[]> {
  const res = await http(`${OFFER_URL}/${encodeURIComponent(sku)}`, {
    method: "POST",
    headers: {
      Referer: productUrl,
      Accept: "application/json, text/*",
      "Content-Type": "application/json; charset=UTF-8",
      "X-KS-City": location.cityCode,
    },
    body: offerPayload(sku, location.cityCode, zone, detail.context, limit),
    responseType: "json",
  });
  return normalizeOffers(res, location.timezone);
}

/** Официальная короткая ссылка приложения Kaspi (l.kaspi.kz) — из неё строим QR. */
export async function officialAppLink(productUrl: string, cityCode: string): Promise<string> {
  const u = new URL(productUrl);
  const target = `${u.protocol}//${u.host}${u.pathname}?c=${cityCode}&referrer=desktop_QR`;
  const res = (await http(`${SHORTEN_URL}?url=${encodeURIComponent(target)}`, {
    headers: { Referer: productUrl, Accept: "application/json, text/*", "X-KS-City": cityCode },
  })) as string;
  const short = String(res).trim().replace(/^"|"$/g, "");
  if (!short.startsWith("https://l.kaspi.kz/")) throw new KaspiError("Kaspi не вернул официальную ссылку приложения");
  return short;
}

/* ---------- Отзывы ---------- */


const REVIEWS_URL = "https://kaspi.kz/yml/review-view/api/v1/reviews/product";

export type ReviewFilter = "COMMENT" | "PICTURE" | "NEGATIVE" | "POSITIVE";

export interface ReviewsResult {
  reviews: Review[];
  summaryStars: StarCounts | null;
  totalPhotos: number | null;
  /** Выгружены все отзывы по фильтру */
  complete: boolean;
}

/**
 * Свежие отзывы карточки: /yml/review-view/api/v1/reviews/product/{sku}.
 * Ограничение трафика: не больше maxPages страниц, пауза между запросами.
 */
export async function fetchReviews(
  sku: string,
  location: Location,
  opts: { filter?: ReviewFilter; maxPages?: number; pageSize?: number; productUrl?: string } = {},
  onProgress?: (msg: string) => void,
): Promise<ReviewsResult> {
  const filter = opts.filter ?? "COMMENT";
  const maxPages = Math.min(20, opts.maxPages ?? 8);
  const limit = opts.pageSize ?? 50;
  const reviews: Review[] = [];
  const seen = new Set<string>();
  let summaryStars: StarCounts | null = null;
  let totalPhotos: number | null = null;
  let complete = false;
  for (let page = 0; page < maxPages; page++) {
    onProgress?.(`Отзывы: страница ${page + 1}…`);
    const q = new URLSearchParams({ limit: String(limit), page: String(page), filter, sort: "DATE" });
    if (page === 0) q.set("withAgg", "true");
    const res = (await http(`${REVIEWS_URL}/${encodeURIComponent(sku)}?${q}`, {
      headers: {
        Accept: "application/json, text/*",
        "X-KS-City": location.cityCode,
        Referer: opts.productUrl ?? `https://kaspi.kz/shop/p/-${sku}/?c=${location.cityCode}`,
      },
      responseType: "json",
    })) as { data?: unknown[]; summary?: unknown; imagesSummaryCount?: number };
    const data = Array.isArray(res?.data) ? res.data : [];
    if (page === 0) {
      summaryStars = parseStarSummary(res?.summary);
      totalPhotos = typeof res?.imagesSummaryCount === "number" ? res.imagesSummaryCount : null;
    }
    let added = 0;
    data.forEach((raw, i) => {
      if (!raw || typeof raw !== "object") return;
      const r = normalizeReview(raw as Record<string, unknown>, page * limit + i);
      if (seen.has(r.id)) return;
      seen.add(r.id);
      reviews.push(r);
      added++;
    });
    // Сервер мог урезать limit — страница короче запрошенной, но не пустая, значит размер страницы меньше.
    if (data.length === 0 || added === 0) {
      complete = true;
      break;
    }
    if (page === 0 && data.length < limit && data.length < 10) {
      complete = true;
      break;
    }
    if (page + 1 < maxPages) await sleep(500);
  }
  return { reviews, summaryStars, totalPhotos, complete };
}
