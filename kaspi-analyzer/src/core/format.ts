const nf0 = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 0 });
const nf1 = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 1 });

export const money = (v: number | null | undefined): string =>
  v == null || !Number.isFinite(v) ? "—" : `${nf0.format(Math.round(v))} ₸`;

export const moneyShort = (v: number | null | undefined): string => {
  if (v == null || !Number.isFinite(v)) return "—";
  const a = Math.abs(v);
  if (a >= 1e9) return `${nf1.format(v / 1e9)} млрд ₸`;
  if (a >= 1e6) return `${nf1.format(v / 1e6)} млн ₸`;
  if (a >= 1e4) return `${nf1.format(v / 1e3)} тыс ₸`;
  return money(v);
};

export const pct = (v: number | null | undefined): string =>
  v == null || !Number.isFinite(v) ? "—" : `${nf1.format(v)}%`;

export const int = (v: number | null | undefined): string =>
  v == null || !Number.isFinite(v) ? "—" : nf0.format(v);

export const dateTime = (iso: string): string =>
  new Date(iso).toLocaleString("ru-RU", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });

export function parseNum(s: string): number {
  const v = Number(String(s).replace(/\s| /g, "").replace(",", "."));
  return Number.isFinite(v) ? v : 0;
}
