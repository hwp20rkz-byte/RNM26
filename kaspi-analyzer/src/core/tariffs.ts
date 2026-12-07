/**
 * Тарифы Kaspi Магазина для продавца (по умолчанию — состояние на 2026 год).
 *
 * Все ставки и суммы — БЕЗ НДС. С 1 января 2026 НДС в РК 16 %, Kaspi начисляет его сверху
 * на комиссию и на стоимость Kaspi Доставки. Значения редактируются в «Настройках»:
 * официальный источник — Kaspi Гид для партнёров и кабинет Kaspi MC.
 */

export type DeliveryZone = "city" | "kz" | "express";

export interface CategoryTariff {
  id: string;
  name: string;
  /** Комиссия за продажу, % без НДС */
  rate: number;
  /** Пометка о степени уверенности в ставке */
  note?: string;
}

export interface SumBracket {
  /** Верхняя граница суммы заказа, ₸ (не включительно) */
  maxSum: number;
  city: number;
  kz: number;
  express: number;
}

export interface WeightBracket {
  /** Верхняя граница веса заказа, кг (включительно); Infinity — «свыше» */
  maxKg: number;
  city: number;
  kz: number;
  express: number;
  /** true — значение не подтверждено официальной таблицей, проверьте в Kaspi Гид */
  estimated?: boolean;
}

export interface Tariffs {
  /** НДС, %, начисляемый Kaspi на свои услуги и применяемый к обороту плательщика НДС */
  vatRate: number;
  categories: CategoryTariff[];
  /** Комиссия при продаже в рассрочку 0-0-24 (акция), % без НДС */
  installment24Rate: number;
  /** Порог суммы заказа: ниже — тариф доставки по сумме, от него — по весу */
  sumThreshold: number;
  deliveryBySum: SumBracket[];
  deliveryByWeight: WeightBracket[];
  /** Дата/версия, на которую актуальны тарифы — показывается в интерфейсе */
  version: string;
}

export const DEFAULT_TARIFFS: Tariffs = {
  vatRate: 16,
  installment24Rate: 11.3,
  sumThreshold: 10000,
  version: "Kaspi, с 01.01.2026 / 05.01.2026",
  categories: [
    { id: "phones", name: "Телефоны и гаджеты", rate: 10.9 },
    { id: "appliances", name: "Бытовая техника", rate: 10.9 },
    { id: "tv", name: "ТВ, Аудио, Видео", rate: 10.9 },
    { id: "computers", name: "Компьютеры", rate: 10.9 },
    { id: "furniture", name: "Мебель", rate: 10.9 },
    { id: "beauty", name: "Красота и здоровье", rate: 10.9 },
    { id: "kids", name: "Детские товары", rate: 10.9 },
    { id: "home", name: "Товары для дома и дачи", rate: 10.9 },
    { id: "construction", name: "Строительство, ремонт", rate: 10.9 },
    { id: "sport", name: "Спорт, туризм", rate: 10.9 },
    { id: "leisure", name: "Досуг, книги", rate: 10.9 },
    { id: "auto", name: "Автотовары", rate: 10.9 },
    { id: "clothes", name: "Одежда", rate: 10.9 },
    { id: "shoes", name: "Обувь", rate: 10.9 },
    { id: "accessories", name: "Аксессуары", rate: 10.9 },
    { id: "office", name: "Канцелярские товары", rate: 10.9 },
    { id: "gifts", name: "Подарки, товары для праздников", rate: 10.9 },
    { id: "pets", name: "Товары для животных (корма)", rate: 6.4, note: "часть подкатегорий 10,9 %" },
    { id: "pharmacy", name: "Аптека", rate: 6.4, note: "по подкатегориям 6,4–10,9 %" },
    { id: "food", name: "Продукты питания", rate: 6.4 },
    { id: "jewelry", name: "Украшения", rate: 13.5 },
  ],
  // Заказы до 10 000 ₸: тариф зависит только от суммы заказа (вес не важен).
  deliveryBySum: [
    { maxSum: 1000, city: 49.14, kz: 49.14, express: 49.14 },
    { maxSum: 3000, city: 149.14, kz: 149.14, express: 149.14 },
    { maxSum: 5000, city: 199.14, kz: 199.14, express: 199.14 },
    { maxSum: 10000, city: 699.14, kz: 799.14, express: 799.14 },
  ],
  // Заказы от 10 000 ₸: тариф по весу заказа.
  deliveryByWeight: [
    { maxKg: 5, city: 1099.14, kz: 1299.14, express: 1699.14 },
    { maxKg: 15, city: 1349.14, kz: 1699.14, express: 1849.14 },
    { maxKg: 30, city: 2299.14, kz: 3599.14, express: 3149.14 },
    { maxKg: 60, city: 2899.14, kz: 5549.14, express: 4349.14, estimated: true },
    { maxKg: 100, city: 4149.14, kz: 8399.14, express: 5599.14, estimated: true },
    { maxKg: Infinity, city: 6449.14, kz: 11999.14, express: 8449.14 },
  ],
};

export function findCategory(tariffs: Tariffs, id: string): CategoryTariff | undefined {
  return tariffs.categories.find((c) => c.id === id);
}

/**
 * Стоимость Kaspi Доставки за один заказ, ₸ без НДС.
 * @param orderSum сумма заказа (цена × количество), ₸
 * @param weightKg вес всего заказа, кг
 */
export function kaspiDeliveryFee(
  tariffs: Tariffs,
  orderSum: number,
  weightKg: number,
  zone: DeliveryZone,
): number {
  if (orderSum < tariffs.sumThreshold) {
    const row =
      tariffs.deliveryBySum.find((r) => orderSum < r.maxSum) ??
      tariffs.deliveryBySum[tariffs.deliveryBySum.length - 1];
    return row ? row[zone] : 0;
  }
  const w = Math.max(0, weightKg);
  const row =
    tariffs.deliveryByWeight.find((r) => w <= r.maxKg) ??
    tariffs.deliveryByWeight[tariffs.deliveryByWeight.length - 1];
  return row ? row[zone] : 0;
}

/** JSON не умеет Infinity — при сохранении/загрузке заменяем на большое число. */
export const INFINITE_KG = 1e9;

export function normalizeTariffs(t: Tariffs): Tariffs {
  return {
    ...t,
    deliveryByWeight: t.deliveryByWeight.map((r) => ({
      ...r,
      maxKg: r.maxKg == null || r.maxKg >= INFINITE_KG ? Infinity : r.maxKg,
    })),
  };
}
