import {
  FixedCost,
  MonthlyResult,
  Product,
  TaxSettings,
  incomeTaxFor,
  monthly,
  unitEconomics,
} from "./economics";
import type { Tariffs } from "./tariffs";

export interface PortfolioRow {
  product: Product;
  month: MonthlyResult;
  fixedShare: number;
}

export interface PortfolioSummary {
  rows: PortfolioRow[];
  revenue: number;
  units: number;
  /** Сумма по статьям расходов за месяц */
  byLine: { key: string; label: string; amount: number; group: string }[];
  fixedTotal: number;
  netProfit: number;
  margin: number;
  workingCapital: number;
  /** Годовой ROI на оборотный капитал (упрощённо: прибыль×12 / капитал), % */
  annualRoi: number;
}

/** Общие фиксированные расходы распределяются по товарам пропорционально выручке. */
export function portfolio(
  products: Product[],
  tariffs: Tariffs,
  tax: TaxSettings,
  fixedCosts: FixedCost[],
): PortfolioSummary {
  const fixedTotal = fixedCosts.reduce((s, f) => s + (Number.isFinite(f.amount) ? f.amount : 0), 0);
  const revenues = products.map((p) => unitEconomics(p, tariffs, tax).price * Math.max(0, p.salesPerMonth || 0));
  const totalRevenue = revenues.reduce((s, v) => s + v, 0);
  const rows: PortfolioRow[] = products.map((p, i) => {
    const share =
      totalRevenue > 0 ? revenues[i] / totalRevenue : products.length ? 1 / products.length : 0;
    const fixedShare = fixedTotal * share;
    return { product: p, month: monthly(p, tariffs, tax, fixedShare), fixedShare };
  });
  const byLineMap = new Map<string, { key: string; label: string; amount: number; group: string }>();
  for (const row of rows) {
    for (const l of row.month.lines) {
      const key = l.key === "commission" ? "commission" : l.key;
      const label = l.key === "commission" ? "Комиссия Kaspi" : l.label;
      const cur = byLineMap.get(key) ?? { key, label, amount: 0, group: l.group };
      cur.amount += l.amount;
      byLineMap.set(key, cur);
    }
  }
  const adsFixed = rows.reduce((s, r) => s + (r.product.adsMonthly || 0), 0);
  const byLine = [...byLineMap.values()];
  if (adsFixed > 0) byLine.push({ key: "adsFixed", label: "Реклама, фикс. бюджет", amount: adsFixed, group: "marketing" });
  if (fixedTotal > 0) byLine.push({ key: "fixed", label: "Постоянные расходы", amount: fixedTotal, group: "other" });
  const revenue = rows.reduce((s, r) => s + r.month.revenue, 0);
  // Налог на прибыль считается по бизнесу целиком: убыток одного товара уменьшает базу других.
  const profitBeforeTax = rows.reduce((s, r) => s + r.month.profitBeforeTax, 0);
  const revenueNet = rows.reduce(
    (s, r) => s + unitEconomics(r.product, tariffs, tax).revenueNet * r.month.units,
    0,
  );
  const totalTax = incomeTaxFor(tax, revenueNet, profitBeforeTax);
  const taxLine = byLine.find((l) => l.key === "incomeTax");
  if (taxLine) taxLine.amount = totalTax;
  const netProfit = profitBeforeTax - totalTax;
  const workingCapital = rows.reduce((s, r) => s + r.month.workingCapital, 0);
  return {
    rows,
    revenue,
    units: rows.reduce((s, r) => s + r.month.units, 0),
    byLine: byLine.filter((l) => Math.abs(l.amount) > 0.005),
    fixedTotal,
    netProfit,
    margin: revenue > 0 ? (netProfit / revenue) * 100 : 0,
    workingCapital,
    annualRoi: workingCapital > 0 ? ((netProfit * 12) / workingCapital) * 100 : 0,
  };
}
