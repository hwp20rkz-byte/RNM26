import { DeliveryZone, Tariffs, findCategory, kaspiDeliveryFee } from "./tariffs";
import type { ReviewStats } from "./reviews";

export type DeliveryMode = "kaspi_city" | "kaspi_kz" | "kaspi_express" | "own" | "pickup";
export type TaxRegime = "simplified" | "ip_our" | "too_our" | "none";
export type Currency = "KZT" | "CNY" | "USD" | "RUB" | "EUR";

export interface MarketSnapshot {
  /** ISO-дата снимка */
  at: string;
  reviews: number | null;
  rating: number | null;
  sellers: number | null;
  minPrice: number | null;
  medianPrice: number | null;
  maxPrice: number | null;
}

export interface Product {
  id: string;
  name: string;
  categoryId: string;
  /** Ссылка на карточку товара на kaspi.kz (необязательно) */
  kaspiUrl?: string;
  /** Код товара Kaspi (SKU карточки) */
  kaspiSku?: string;
  /** Ваш артикул в Kaspi MC — для сопоставления заказов из API */
  merchantSku?: string;

  /** Цена продажи на Kaspi, ₸ (то, что платит покупатель) */
  price: number;
  /** Закупочная цена за единицу в валюте закупки */
  costPrice: number;
  costCurrency: Currency;
  /** Курс валюты к тенге */
  fxRate: number;
  /** Карго/доставка до склада, таможня, сертификация — на единицу, ₸ */
  importPerUnit: number;
  /** Вес единицы с упаковкой, кг */
  weightKg: number;
  /** Сколько единиц обычно в одном заказе */
  unitsPerOrder: number;

  deliveryMode: DeliveryMode;
  /** Своя доставка: стоимость за заказ, ₸ */
  ownDeliveryCost: number;
  /** Упаковка, маркировка, расходники — на единицу, ₸ */
  packaging: number;
  /** Прочие переменные расходы на единицу (фулфилмент, хранение), ₸ */
  otherPerUnit: number;

  /** Реклама (Kaspi Реклама и др.), % от выручки — ДРР */
  adsPercent: number;
  /** Фиксированный рекламный бюджет на товар, ₸/мес */
  adsMonthly: number;

  /** Доля возвратов, % */
  returnRate: number;
  /** Расходы на один возврат (обратная логистика, переупаковка), ₸ */
  returnCost: number;
  /** Доля возвращённого товара, который не продать повторно, % */
  writeOffShare: number;

  /** Доля продаж в рассрочку 0-0-24, % */
  installment24Share: number;
  /** Ручная ставка комиссии, % без НДС (перекрывает категорию) */
  commissionOverride?: number | null;

  /** План продаж, шт/мес */
  salesPerMonth: number;
  /** Закупка с НДС (для зачёта входящего НДС плательщиком НДС) */
  purchaseWithVat: boolean;

  snapshots: MarketSnapshot[];
  /** Последние данные рынка с Kaspi (кеш для офлайн-просмотра) */
  market?: MarketCache | null;
  createdAt: string;
}

export interface MarketCache {
  fetchedAt: string;
  title: string | null;
  reviews: number | null;
  rating: number | null;
  offers: { merchantName: string | null; merchantId: string | null; price: number | null; deliveryLabel: string; merchantRating: number | null }[];
  /** Сводка по отзывам из API (спрос по датам, доли продавцов, жалобы) */
  reviewStats?: ReviewStats | null;
}

export interface TaxSettings {
  regime: TaxRegime;
  /** Упрощённая декларация, % от дохода (база 4 %, маслихат ±50 %) */
  simplifiedRate: number;
  /** ИПН ИП на ОУР, % от прибыли */
  ipRate: number;
  /** КПН ТОО, % от прибыли */
  tooRate: number;
  /** Плательщик НДС */
  vatPayer: boolean;
}

export interface FixedCost {
  id: string;
  name: string;
  amount: number;
}

export const DEFAULT_TAX: TaxSettings = {
  regime: "simplified",
  simplifiedRate: 4,
  ipRate: 10,
  tooRate: 20,
  vatPayer: false,
};

export interface ExpenseLine {
  key: string;
  label: string;
  /** ₸ на одну проданную (невозвращённую) единицу */
  amount: number;
  group: "goods" | "kaspi" | "logistics" | "marketing" | "tax" | "other";
}

export interface UnitEconomics {
  price: number;
  revenueNet: number;
  unitCost: number;
  commissionRate: number;
  commission: number;
  commissionVat: number;
  deliveryPerOrder: number;
  delivery: number;
  deliveryVat: number;
  lines: ExpenseLine[];
  totalExpenses: number;
  profitBeforeTax: number;
  incomeTax: number;
  vatPayable: number;
  netProfit: number;
  /** Маржа (рентабельность продаж), % */
  margin: number;
  /** Наценка к себестоимости, % */
  markup: number;
  /** ROI на вложенные в единицу деньги, % */
  roi: number;
  /** Маржинальный доход до фиксированных расходов и налога на прибыль */
  contribution: number;
}

export function deliveryZoneOf(mode: DeliveryMode): DeliveryZone | null {
  if (mode === "kaspi_city") return "city";
  if (mode === "kaspi_kz") return "kz";
  if (mode === "kaspi_express") return "express";
  return null;
}

export function commissionRateFor(p: Product, tariffs: Tariffs): number {
  const base =
    p.commissionOverride != null && Number.isFinite(p.commissionOverride)
      ? p.commissionOverride
      : (findCategory(tariffs, p.categoryId)?.rate ?? 10.9);
  const s = clamp(p.installment24Share, 0, 100) / 100;
  const promo = Math.max(base, tariffs.installment24Rate);
  return base * (1 - s) + promo * s;
}

function clamp(v: number, lo: number, hi: number): number {
  if (!Number.isFinite(v)) return lo;
  return Math.min(hi, Math.max(lo, v));
}

function n(v: number | undefined | null): number {
  return Number.isFinite(v as number) ? (v as number) : 0;
}

/**
 * Юнит-экономика на одну проданную (невозвращённую) единицу.
 * Возвраты учитываются как дополнительные отгрузки: на 1 продажу приходится 1/(1−r) отгрузок.
 */
export function unitEconomics(
  p: Product,
  tariffs: Tariffs,
  tax: TaxSettings,
  priceOverride?: number,
): UnitEconomics {
  const price = Math.max(0, priceOverride ?? n(p.price));
  const v = n(tariffs.vatRate) / 100;
  const r = clamp(n(p.returnRate), 0, 95) / 100;
  const shipments = 1 / (1 - r);
  const extraShipments = shipments - 1;
  const units = Math.max(1, Math.round(n(p.unitsPerOrder)) || 1);

  const unitCost = n(p.costPrice) * (p.costCurrency === "KZT" ? 1 : n(p.fxRate)) + n(p.importPerUnit);

  const commissionRate = commissionRateFor(p, tariffs);
  const commission = (price * commissionRate) / 100;
  const commissionVat = commission * v;

  const zone = deliveryZoneOf(p.deliveryMode);
  let deliveryPerOrder = 0;
  let kaspiDelivery = false;
  if (zone) {
    deliveryPerOrder = kaspiDeliveryFee(tariffs, price * units, n(p.weightKg) * units, zone);
    kaspiDelivery = true;
  } else if (p.deliveryMode === "own") {
    deliveryPerOrder = n(p.ownDeliveryCost);
  }
  const delivery = (deliveryPerOrder / units) * shipments;
  const deliveryVat = kaspiDelivery ? delivery * v : 0;

  const returnsCost = extraShipments * (n(p.returnCost) + (clamp(n(p.writeOffShare), 0, 100) / 100) * unitCost);
  const packaging = n(p.packaging) * shipments;
  const other = n(p.otherPerUnit);
  const ads = (price * n(p.adsPercent)) / 100;

  const vatOut = tax.vatPayer ? (price * v) / (1 + v) : 0;
  const revenueNet = price - vatOut;
  const vatIn = tax.vatPayer
    ? commissionVat + deliveryVat + (p.purchaseWithVat ? (unitCost * v) / (1 + v) : 0)
    : 0;
  const vatPayable = tax.vatPayer ? vatOut - vatIn : 0;

  const lines: ExpenseLine[] = [
    { key: "cost", label: "Себестоимость товара", amount: unitCost, group: "goods" },
    { key: "commission", label: `Комиссия Kaspi ${fmtPct(commissionRate)}`, amount: commission, group: "kaspi" },
    { key: "commissionVat", label: `НДС ${tariffs.vatRate}% на комиссию`, amount: commissionVat, group: "kaspi" },
  ];
  if (kaspiDelivery) {
    lines.push({ key: "delivery", label: "Kaspi Доставка", amount: delivery, group: "logistics" });
    lines.push({ key: "deliveryVat", label: `НДС ${tariffs.vatRate}% на доставку`, amount: deliveryVat, group: "logistics" });
  } else if (p.deliveryMode === "own") {
    lines.push({ key: "delivery", label: "Своя доставка", amount: delivery, group: "logistics" });
  }
  lines.push(
    { key: "packaging", label: "Упаковка", amount: packaging, group: "logistics" },
    { key: "returns", label: "Возвраты и списания", amount: returnsCost, group: "logistics" },
    { key: "ads", label: "Реклама (ДРР)", amount: ads, group: "marketing" },
    { key: "other", label: "Прочие на единицу", amount: other, group: "other" },
  );
  if (tax.vatPayer) {
    lines.push({ key: "vat", label: "НДС к уплате", amount: vatPayable, group: "tax" });
  }

  const preTaxExpenses = lines.reduce((s, l) => s + l.amount, 0);
  const profitBeforeTax = price - preTaxExpenses;
  const incomeTax = incomeTaxFor(tax, revenueNet, profitBeforeTax);
  lines.push({ key: "incomeTax", label: incomeTaxLabel(tax), amount: incomeTax, group: "tax" });

  const totalExpenses = preTaxExpenses + incomeTax;
  const netProfit = price - totalExpenses;
  const invested = unitCost + packaging;

  return {
    price,
    revenueNet,
    unitCost,
    commissionRate,
    commission,
    commissionVat,
    deliveryPerOrder,
    delivery,
    deliveryVat,
    lines,
    totalExpenses,
    profitBeforeTax,
    incomeTax,
    vatPayable,
    netProfit,
    margin: price > 0 ? (netProfit / price) * 100 : 0,
    markup: unitCost > 0 ? ((price - unitCost) / unitCost) * 100 : 0,
    roi: invested > 0 ? (netProfit / invested) * 100 : 0,
    contribution: profitBeforeTax - (tax.regime === "simplified" ? incomeTax : 0),
  };
}

export function incomeTaxFor(tax: TaxSettings, revenueNet: number, profitBeforeTax: number): number {
  switch (tax.regime) {
    case "simplified":
      return (revenueNet * n(tax.simplifiedRate)) / 100;
    case "ip_our":
      return (Math.max(0, profitBeforeTax) * n(tax.ipRate)) / 100;
    case "too_our":
      return (Math.max(0, profitBeforeTax) * n(tax.tooRate)) / 100;
    default:
      return 0;
  }
}

export function incomeTaxLabel(tax: TaxSettings): string {
  switch (tax.regime) {
    case "simplified":
      return `Налог упрощёнка ${fmtPct(tax.simplifiedRate)} от дохода`;
    case "ip_our":
      return `ИПН ${fmtPct(tax.ipRate)} от прибыли`;
    case "too_our":
      return `КПН ${fmtPct(tax.tooRate)} от прибыли`;
    default:
      return "Налог на доход";
  }
}

function fmtPct(v: number): string {
  return `${(Math.round(v * 100) / 100).toString().replace(".", ",")}%`;
}

export interface MonthlyResult {
  units: number;
  revenue: number;
  /** Расходы по статьям за месяц (без фиксированных) */
  lines: ExpenseLine[];
  variableExpenses: number;
  fixed: number;
  profitBeforeTax: number;
  incomeTax: number;
  netProfit: number;
  margin: number;
  /** Деньги, замороженные в закупке месячного объёма */
  workingCapital: number;
  /** Точка безубыточности, шт/мес (с учётом фиксированных) */
  breakEvenUnits: number | null;
}

/**
 * Месячный P&L товара. fixedAllocated — доля общих фиксированных расходов, отнесённая на товар.
 * Для режимов с налогом на прибыль налог пересчитывается после вычета фиксированных расходов.
 */
export function monthly(
  p: Product,
  tariffs: Tariffs,
  tax: TaxSettings,
  fixedAllocated = 0,
  unitsOverride?: number,
): MonthlyResult {
  const ue = unitEconomics(p, tariffs, tax);
  const units = Math.max(0, unitsOverride ?? n(p.salesPerMonth));
  const fixed = n(p.adsMonthly) + n(fixedAllocated);
  const varLines = ue.lines
    .filter((l) => l.key !== "incomeTax")
    .map((l) => ({ ...l, amount: l.amount * units }));
  const variableExpenses = varLines.reduce((s, l) => s + l.amount, 0);
  const revenue = ue.price * units;
  const profitBeforeTax = revenue - variableExpenses - fixed;
  const incomeTax = incomeTaxFor(tax, ue.revenueNet * units, profitBeforeTax);
  const netProfit = profitBeforeTax - incomeTax;
  const perUnitAfterSimplified =
    ue.profitBeforeTax - (tax.regime === "simplified" ? ue.incomeTax : 0);
  return {
    units,
    revenue,
    lines: [...varLines, { key: "incomeTax", label: incomeTaxLabel(tax), amount: incomeTax, group: "tax" }],
    variableExpenses,
    fixed,
    profitBeforeTax,
    incomeTax,
    netProfit,
    margin: revenue > 0 ? (netProfit / revenue) * 100 : 0,
    workingCapital: (ue.unitCost + n(p.packaging)) * units,
    breakEvenUnits: fixed > 0 && perUnitAfterSimplified > 0 ? Math.ceil(fixed / perUnitAfterSimplified) : null,
  };
}

/**
 * Минимальная цена, при которой метрика ≥ цели. Тариф доставки ступенчатый,
 * поэтому функция немонотонна — сканируем сеткой и уточняем бисекцией.
 */
export function solvePrice(
  p: Product,
  tariffs: Tariffs,
  tax: TaxSettings,
  target: (ue: UnitEconomics) => boolean,
): number | null {
  const ue0 = unitEconomics(p, tariffs, tax, 0);
  const hi = Math.max(10000, ue0.unitCost * 20 + 20000);
  const steps = 4000;
  const step = hi / steps;
  let prev = 0;
  for (let i = 1; i <= steps; i++) {
    const x = step * i;
    if (target(unitEconomics(p, tariffs, tax, x))) {
      let lo = prev;
      let up = x;
      for (let k = 0; k < 40; k++) {
        const mid = (lo + up) / 2;
        if (target(unitEconomics(p, tariffs, tax, mid))) up = mid;
        else lo = mid;
      }
      return Math.ceil(up);
    }
    prev = x;
  }
  return null;
}

export function breakEvenPrice(p: Product, tariffs: Tariffs, tax: TaxSettings): number | null {
  return solvePrice(p, tariffs, tax, (ue) => ue.netProfit >= 0);
}

export function priceForMargin(
  p: Product,
  tariffs: Tariffs,
  tax: TaxSettings,
  marginPct: number,
): number | null {
  return solvePrice(p, tariffs, tax, (ue) => ue.price > 0 && ue.margin >= marginPct);
}

/** Кривая «цена → прибыль на единицу» для графика чувствительности */
export function priceCurve(
  p: Product,
  tariffs: Tariffs,
  tax: TaxSettings,
  from: number,
  to: number,
  points = 40,
): { price: number; profit: number; margin: number }[] {
  const out: { price: number; profit: number; margin: number }[] = [];
  const a = Math.max(1, from);
  const b = Math.max(a + 1, to);
  for (let i = 0; i <= points; i++) {
    const x = a + ((b - a) * i) / points;
    const ue = unitEconomics(p, tariffs, tax, x);
    out.push({ price: x, profit: ue.netProfit, margin: ue.margin });
  }
  return out;
}

export function newProduct(partial: Partial<Product> = {}): Product {
  return {
    id: partial.id ?? `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
    name: "",
    categoryId: "home",
    price: 0,
    costPrice: 0,
    costCurrency: "KZT",
    fxRate: 1,
    importPerUnit: 0,
    weightKg: 0.5,
    unitsPerOrder: 1,
    deliveryMode: "kaspi_city",
    ownDeliveryCost: 0,
    packaging: 0,
    otherPerUnit: 0,
    adsPercent: 0,
    adsMonthly: 0,
    returnRate: 2,
    returnCost: 0,
    writeOffShare: 30,
    installment24Share: 0,
    commissionOverride: null,
    salesPerMonth: 30,
    purchaseWithVat: false,
    snapshots: [],
    createdAt: new Date().toISOString(),
    ...partial,
  };
}
