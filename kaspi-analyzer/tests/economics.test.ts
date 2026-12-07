import { describe, expect, it } from "vitest";
import { DEFAULT_TARIFFS, kaspiDeliveryFee, normalizeTariffs } from "../src/core/tariffs";
import {
  DEFAULT_TAX,
  breakEvenPrice,
  commissionRateFor,
  monthly,
  newProduct,
  priceForMargin,
  unitEconomics,
} from "../src/core/economics";
import { portfolio } from "../src/core/portfolio";
import { competitionStats, estimateDemand, expectedShare } from "../src/core/demand";

const T = DEFAULT_TARIFFS;

describe("Kaspi Доставка", () => {
  it("до 10 000 ₸ — по сумме заказа, вес не важен", () => {
    expect(kaspiDeliveryFee(T, 500, 50, "city")).toBe(49.14);
    expect(kaspiDeliveryFee(T, 2999, 1, "kz")).toBe(149.14);
    expect(kaspiDeliveryFee(T, 7000, 1, "kz")).toBe(799.14);
    expect(kaspiDeliveryFee(T, 9999.99, 1, "city")).toBe(699.14);
  });
  it("от 10 000 ₸ — по весу", () => {
    expect(kaspiDeliveryFee(T, 10000, 5, "city")).toBe(1099.14);
    expect(kaspiDeliveryFee(T, 25000, 5.01, "express")).toBe(1849.14);
    expect(kaspiDeliveryFee(T, 25000, 20, "kz")).toBe(3599.14);
    expect(kaspiDeliveryFee(T, 99000, 150, "kz")).toBe(11999.14);
  });
  it("Infinity переживает JSON", () => {
    const back = normalizeTariffs(JSON.parse(JSON.stringify(T)));
    expect(back.deliveryByWeight.at(-1)!.maxKg).toBe(Infinity);
    expect(kaspiDeliveryFee(back, 50000, 500, "city")).toBe(6449.14);
  });
});

describe("юнит-экономика", () => {
  const p = newProduct({
    name: "Тест",
    categoryId: "home",
    price: 15000,
    costPrice: 5000,
    weightKg: 1,
    returnRate: 0,
    packaging: 100,
  });

  it("считает комиссию, НДС на услуги Kaspi, доставку и упрощёнку", () => {
    const ue = unitEconomics(p, T, DEFAULT_TAX);
    expect(ue.commission).toBeCloseTo(1635, 2);
    expect(ue.commissionVat).toBeCloseTo(261.6, 2);
    expect(ue.delivery).toBeCloseTo(1099.14, 2);
    expect(ue.deliveryVat).toBeCloseTo(175.86, 2);
    expect(ue.incomeTax).toBeCloseTo(600, 2);
    const expected = 15000 - 5000 - 1635 - 261.6 - 1099.14 - 175.86 - 100 - 600;
    expect(ue.netProfit).toBeCloseTo(expected, 2);
    expect(ue.margin).toBeCloseTo((expected / 15000) * 100, 4);
    expect(ue.markup).toBeCloseTo(200, 4);
  });

  it("возвраты увеличивают отгрузки и списания", () => {
    const base = unitEconomics(p, T, DEFAULT_TAX);
    const withReturns = unitEconomics({ ...p, returnRate: 10, returnCost: 500, writeOffShare: 50 }, T, DEFAULT_TAX);
    // 1/0.9 отгрузки: доставка ×1.111, плюс 0.111 × (500 + 2500)
    expect(withReturns.delivery).toBeCloseTo(1099.14 / 0.9, 2);
    const returnsLine = withReturns.lines.find((l) => l.key === "returns")!;
    expect(returnsLine.amount).toBeCloseTo((1 / 0.9 - 1) * 3000, 2);
    expect(withReturns.netProfit).toBeLessThan(base.netProfit);
  });

  it("рассрочка 0-0-24 повышает комиссию пропорционально доле", () => {
    expect(commissionRateFor({ ...p, installment24Share: 50 }, T)).toBeCloseTo((10.9 + 11.3) / 2, 6);
    expect(commissionRateFor({ ...p, commissionOverride: 8 }, T)).toBe(8);
  });

  it("валютная закупка пересчитывается по курсу", () => {
    const ue = unitEconomics({ ...p, costPrice: 50, costCurrency: "CNY", fxRate: 72, importPerUnit: 400 }, T, DEFAULT_TAX);
    expect(ue.unitCost).toBe(50 * 72 + 400);
  });

  it("плательщик НДС: исходящий НДС минус зачёт НДС Kaspi", () => {
    const tax = { ...DEFAULT_TAX, vatPayer: true, regime: "too_our" as const };
    const ue = unitEconomics(p, T, tax);
    const vatOut = (15000 * 0.16) / 1.16;
    expect(ue.vatPayable).toBeCloseTo(vatOut - 261.6 - 175.86, 2);
    expect(ue.incomeTax).toBeCloseTo(ue.profitBeforeTax * 0.2, 4);
  });

  it("точка безубыточности по цене даёт прибыль ≈ 0", () => {
    const be = breakEvenPrice(p, T, DEFAULT_TAX)!;
    expect(be).toBeGreaterThan(5000);
    expect(unitEconomics(p, T, DEFAULT_TAX, be).netProfit).toBeGreaterThanOrEqual(0);
    expect(unitEconomics(p, T, DEFAULT_TAX, be - 2).netProfit).toBeLessThan(0.5);
  });

  it("цена под целевую маржу", () => {
    const price = priceForMargin(p, T, DEFAULT_TAX, 25)!;
    expect(unitEconomics(p, T, DEFAULT_TAX, price).margin).toBeGreaterThanOrEqual(25);
  });

  it("месячный P&L и безубыточный объём", () => {
    const m = monthly({ ...p, salesPerMonth: 100, adsMonthly: 50000 }, T, DEFAULT_TAX, 100000);
    expect(m.revenue).toBe(1_500_000);
    expect(m.fixed).toBe(150000);
    const ue = unitEconomics(p, T, DEFAULT_TAX);
    expect(m.netProfit).toBeCloseTo(ue.netProfit * 100 - 150000, 2);
    expect(m.breakEvenUnits).toBe(Math.ceil(150000 / ue.netProfit));
  });

  it("портфель распределяет постоянные расходы по выручке", () => {
    const a = { ...p, id: "a", salesPerMonth: 100 };
    const b = { ...p, id: "b", salesPerMonth: 300 };
    const s = portfolio([a, b], T, DEFAULT_TAX, [{ id: "1", name: "Аренда", amount: 200000 }]);
    expect(s.rows[0].fixedShare).toBeCloseTo(50000, 4);
    expect(s.rows[1].fixedShare).toBeCloseTo(150000, 4);
    expect(s.revenue).toBe(6_000_000);
    const lineSum = s.byLine.reduce((acc, l) => acc + l.amount, 0);
    expect(s.revenue - lineSum).toBeCloseTo(s.netProfit, 2);
  });
});

describe("спрос и конкуренция", () => {
  it("по приросту отзывов", () => {
    const d = estimateDemand(
      [
        { at: "2026-11-01T00:00:00Z", reviews: 100, rating: 4.8, sellers: 5, minPrice: 1, medianPrice: 1, maxPrice: 1 },
        { at: "2026-11-16T00:00:00Z", reviews: 130, rating: 4.8, sellers: 5, minPrice: 1, medianPrice: 1, maxPrice: 1 },
      ],
      130,
      { reviewRate: 5, defaultAgeMonths: 12 },
    );
    expect(d.method).toBe("tracking");
    expect(d.monthlySales).toBe(1200); // 30 отзывов за 15 дн → 60/мес → /5%
    expect(d.confidence).toBe("средняя");
  });
  it("грубо по возрасту карточки", () => {
    const d = estimateDemand([], 240, { reviewRate: 5, defaultAgeMonths: 12 });
    expect(d.monthlySales).toBe(400);
  });
  it("статистика цен без своего магазина", () => {
    const s = competitionStats(
      [{ merchantName: "Я", price: 900 }, { merchantName: "A", price: 1000 }, { merchantName: "B", price: 1200 }, { merchantName: "C", price: 1500 }],
      1100,
      "я",
    );
    expect(s.sellers).toBe(3);
    expect(s.minPrice).toBe(1000);
    expect(s.medianPrice).toBe(1200);
    expect(s.myRank).toBe(2);
    expect(expectedShare(990, s)).toBeGreaterThan(expectedShare(1300, s));
  });
});
