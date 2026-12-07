import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  dedupeModels,
  normalizeItem,
  normalizeOffers,
  parseProductPage,
  partitionByDelivery,
  rankAndFilter,
  selectOffer,
  skuFromUrl,
} from "../src/kaspi/parse";

const fx = (n: string) => readFileSync(new URL(`./fixtures/${n}`, import.meta.url), "utf8");

describe("поиск (порт скилла)", () => {
  const raw = JSON.parse(fx("search_lopatka.json")).data as Record<string, unknown>[];
  const q = "лопатка кухонная деревянная";
  const items = raw.map((r) => normalizeItem(r, q, "750000000"));

  it("нормализует карточку и чистит ссылку", () => {
    expect(items[0].link).toBe("https://kaspi.kz/shop/p/ikea-lopatka-602-950-23-1-sht-buk-110371831/?c=750000000");
    expect(items[0].reviews).toBe(68);
    expect(items[0].deliveryGroup).toBe("tomorrow");
    expect(items[1].deliveryLabel).toBe("До 5 дн.*");
  });

  it("исключающие слова и склейка одинаковых моделей", () => {
    const { accepted, rejected } = rankAndFilter(items, [q, "IKEA UTFORMA лопатка бук"], {
      requireTerms: ["лопатка|шпатель"],
      excludeTerms: ["силикон|пластик|пвх"],
      minRelevance: 20,
    });
    expect(rejected.some((r) => r.title.includes("ПВХ"))).toBe(true);
    const deduped = dedupeModels(accepted);
    const ikea = deduped.filter((i) => i.canonicalModelKey?.includes("60295023"));
    expect(ikea).toHaveLength(1);
    expect(ikea[0].deliveryGroup).toBe("tomorrow"); // быстрая доставка выигрывает у TILL_5_DAYS
    const parts = partitionByDelivery(deduped, "fast");
    expect(parts.primary.every((i) => i.deliveryGroup === "today" || i.deliveryGroup === "tomorrow")).toBe(true);
  });
});

describe("страница товара и продавцы", () => {
  it("достаёт характеристики, контекст и противоречия", () => {
    const d = parseProductPage(fx("product_conflict.html"), "https://kaspi.kz/shop/p/x-123456/?c=750000000");
    expect(d.specifications.find((s) => s.name === "Длина")?.value).toBe("32 см");
    expect(d.context.categoryCodes).toContain("Kitchen utensils");
    expect(d.warnings.length).toBeGreaterThan(0);
  });

  it("абсолютная дата продавца важнее enum TOMORROW", () => {
    const offers = normalizeOffers(JSON.parse(fx("offers.json")), "Asia/Almaty", new Date("2026-07-23T03:00:00Z"));
    expect(offers[0].merchantName).toBe("УЮТ");
    expect(offers[0].price).toBe(1529);
    expect(offers[0].deliveryType).toBe("EXPRESS");
    expect(offers[0].deliveryGroup).toBe("today");
    expect(offers[0].deliveryLabel).toContain("23 июля");
    expect(selectOffer(offers, "today")?.merchantName).toBe("УЮТ");
  });

  it("SKU из ссылки", () => {
    expect(skuFromUrl("https://kaspi.kz/shop/p/ikea-lopatka-110371831/?c=750000000")).toBe("110371831");
  });
});
