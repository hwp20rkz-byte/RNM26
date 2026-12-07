import { KaspiError, http, sleep } from "./http";

/**
 * Kaspi Merchant API (токен: Kaspi MC → Настройки → Токен API).
 * Даёт ВАШИ реальные заказы — единственный точный источник продаж.
 * Формат API Kaspi может меняться; при ошибке сверяйтесь с документацией в кабинете.
 */
const API = "https://kaspi.kz/shop/api/v2";
const WINDOW_DAYS = 14;

export interface SalesRow {
  code: string;
  name: string;
  units: number;
  revenue: number;
  orders: number;
  returned: number;
  sellerDelivery: number;
}

export interface SalesImport {
  from: string;
  to: string;
  orders: number;
  rows: SalesRow[];
  truncated: boolean;
}

interface OrderData {
  id: string;
  attributes: {
    code?: string;
    totalPrice?: number;
    status?: string;
    creationDate?: number;
    deliveryCostForSeller?: number;
  };
}

async function api(path: string, token: string): Promise<{ data?: unknown; meta?: { pageCount?: number } }> {
  return (await http(`${API}${path}`, {
    headers: { "X-Auth-Token": token, "Content-Type": "application/vnd.api+json", Accept: "application/vnd.api+json" },
    responseType: "json",
  })) as { data?: unknown; meta?: { pageCount?: number } };
}

export async function importSales(
  token: string,
  days: number,
  onProgress?: (msg: string) => void,
  maxOrders = 400,
): Promise<SalesImport> {
  if (!token.trim()) throw new KaspiError("Укажите токен Kaspi Merchant API в настройках");
  const to = Date.now();
  const from = to - days * 86_400_000;
  const orders: OrderData[] = [];
  let truncated = false;
  for (let start = from; start < to && !truncated; start += WINDOW_DAYS * 86_400_000) {
    const end = Math.min(to, start + WINDOW_DAYS * 86_400_000);
    for (let page = 0; page < 50; page++) {
      onProgress?.(`Заказы ${new Date(start).toLocaleDateString("ru-RU")}–${new Date(end).toLocaleDateString("ru-RU")}, стр. ${page + 1}`);
      const q = new URLSearchParams({
        "page[number]": String(page),
        "page[size]": "100",
        "filter[orders][state]": "ARCHIVE",
        "filter[orders][creationDate][$ge]": String(start),
        "filter[orders][creationDate][$le]": String(end),
      });
      const res = await api(`/orders?${q}`, token.trim());
      const data = Array.isArray(res.data) ? (res.data as OrderData[]) : [];
      orders.push(...data);
      if (orders.length >= maxOrders) {
        truncated = true;
        break;
      }
      if (data.length < 100 || (res.meta?.pageCount != null && page + 1 >= res.meta.pageCount)) break;
      await sleep(300);
    }
  }
  const rows = new Map<string, SalesRow>();
  for (const [i, o] of orders.slice(0, maxOrders).entries()) {
    if (i % 10 === 0) onProgress?.(`Состав заказов ${i + 1}/${Math.min(orders.length, maxOrders)}`);
    const status = String(o.attributes?.status ?? "");
    const isReturn = /RETURN/.test(status);
    const isDone = status === "COMPLETED";
    if (!isReturn && !isDone) continue;
    const entries = await api(`/orders/${encodeURIComponent(o.id)}/entries`, token.trim());
    const list = Array.isArray(entries.data) ? (entries.data as { attributes?: Record<string, unknown> }[]) : [];
    const share = list.length ? 1 / list.length : 1;
    for (const e of list) {
      const a = e.attributes ?? {};
      const offer = (a.offer ?? {}) as { code?: string; name?: string };
      const code = String(offer.code ?? a.productCode ?? "—");
      const row = rows.get(code) ?? { code, name: String(offer.name ?? code), units: 0, revenue: 0, orders: 0, returned: 0, sellerDelivery: 0 };
      const qty = Number(a.quantity ?? 1) || 1;
      if (isDone) {
        row.units += qty;
        row.revenue += Number(a.totalPrice ?? (Number(a.basePrice ?? 0) * qty)) || 0;
        row.orders += 1;
        row.sellerDelivery += (Number(o.attributes?.deliveryCostForSeller ?? 0) || 0) * share;
      } else row.returned += qty;
      rows.set(code, row);
    }
    await sleep(150);
  }
  return {
    from: new Date(from).toISOString(),
    to: new Date(to).toISOString(),
    orders: orders.length,
    rows: [...rows.values()].sort((a, b) => b.revenue - a.revenue),
    truncated,
  };
}
