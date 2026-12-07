import { Product, TaxSettings, breakEvenPrice, priceForMargin, unitEconomics } from "./economics";
import { CompetitionStats, DemandEstimate, expectedShare } from "./demand";
import { money, pct } from "./format";
import type { Tariffs } from "./tariffs";

export interface Advice {
  status: "good" | "warning" | "critical" | "info";
  text: string;
}

/** Правила-рекомендации по товару: цена, логистические пороги, возвраты, рынок, план. */
export function adviseProduct(
  p: Product,
  tariffs: Tariffs,
  tax: TaxSettings,
  targetMargin: number,
  market?: { stats: CompetitionStats; demand: DemandEstimate } | null,
): Advice[] {
  const out: Advice[] = [];
  const ue = unitEconomics(p, tariffs, tax);
  const be = breakEvenPrice(p, tariffs, tax);
  const target = priceForMargin(p, tariffs, tax, targetMargin);

  if (ue.netProfit < 0) {
    out.push({ status: "critical", text: `Каждая продажа в минус на ${money(-ue.netProfit)}. Безубыточная цена — ${money(be)}.` });
  } else if (ue.margin < targetMargin) {
    out.push({ status: "warning", text: `Маржа ${pct(ue.margin)} ниже цели ${pct(targetMargin)}. Для цели нужна цена ${money(target)}.` });
  } else {
    out.push({ status: "good", text: `Маржа ${pct(ue.margin)} — выше цели ${pct(targetMargin)}. Запас до безубыточности ${money(p.price - (be ?? 0))} с единицы.` });
  }

  // Ступени тарифа Kaspi Доставки: 5 000 и 10 000 ₸ за заказ
  const units = Math.max(1, p.unitsPerOrder || 1);
  if (p.deliveryMode.startsWith("kaspi")) {
    for (const edge of [5000, tariffs.sumThreshold]) {
      const orderSum = p.price * units;
      if (orderSum >= edge && orderSum < edge * 1.1) {
        const alt = Math.floor((edge - 10) / units / 10) * 10;
        const altUe = unitEconomics(p, tariffs, tax, alt);
        if (altUe.netProfit > ue.netProfit) {
          out.push({
            status: "info",
            text: `Сумма заказа чуть выше порога ${money(edge)}, тариф доставки скачком растёт. При цене ${money(alt)} прибыль выше: ${money(altUe.netProfit)} против ${money(ue.netProfit)}.`,
          });
        }
      }
    }
    const share = (ue.delivery + ue.deliveryVat) / Math.max(1, p.price);
    if (share > 0.12 && units === 1) {
      const bundle = unitEconomics({ ...p, unitsPerOrder: 2 }, tariffs, tax);
      out.push({
        status: "info",
        text: `Доставка съедает ${pct(share * 100)} цены. Набор из 2 шт в одном заказе даёт ${money(bundle.netProfit)} с единицы вместо ${money(ue.netProfit)}.`,
      });
    }
  }

  if (p.returnRate > 5) {
    out.push({ status: "warning", text: `Возвраты ${pct(p.returnRate)} — выше обычного для Kaspi. Каждый процент возвратов стоит доставки туда-обратно и части товара.` });
  }
  if (ue.roi > 0 && ue.roi < 15) {
    out.push({ status: "warning", text: `ROI ${pct(ue.roi)} на оборот: деньги в товаре работают слабо — проверьте скорость продаж.` });
  }
  const commissionShare = ((ue.commission + ue.commissionVat) / Math.max(1, p.price)) * 100;
  if (p.installment24Share > 0) {
    out.push({ status: "info", text: `Рассрочка 0-0-24 у ${pct(p.installment24Share)} продаж поднимает комиссию до ${pct(commissionShare)} цены с НДС.` });
  }

  if (market) {
    const { stats, demand } = market;
    if (stats.minPrice != null) {
      if (p.price > stats.minPrice) {
        const buybox = Math.max(1, Math.floor(stats.minPrice - 1));
        const bbUe = unitEconomics(p, tariffs, tax, buybox);
        out.push({
          status: bbUe.netProfit > 0 ? "info" : "warning",
          text:
            `Ваша цена — ${stats.myRank}-я из ${stats.sellers + 1}. Самая низкая у конкурентов ${money(stats.minPrice)}. ` +
            (bbUe.netProfit > 0
              ? `При ${money(buybox)} вы первые в списке и зарабатываете ${money(bbUe.netProfit)} с продажи.`
              : `Встать первым (${money(buybox)}) можно только в убыток ${money(bbUe.netProfit)} — конкурировать сервисом и доставкой, не ценой.`),
        });
      } else {
        out.push({ status: "good", text: `Ваша цена ниже всех ${stats.sellers} конкурентов — вы первые в списке продавцов.` });
      }
    }
    if (demand.monthlySales != null) {
      const share = expectedShare(p.price, stats);
      const expected = Math.round(demand.monthlySales * share);
      if (p.salesPerMonth > expected * 1.5) {
        out.push({
          status: "warning",
          text: `План ${p.salesPerMonth} шт/мес выглядит оптимистично: карточка продаёт ≈${demand.monthlySales} шт/мес, ваша вероятная доля ≈${expected} шт.`,
        });
      }
    }
  }
  return out;
}
