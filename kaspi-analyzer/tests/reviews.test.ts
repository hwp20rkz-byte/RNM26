import { describe, expect, it } from "vitest";
import {
  buildReviewStats,
  complaintThemes,
  merchantShares,
  monthlyCounts,
  normalizeReview,
  parseReviewDate,
  parseStarSummary,
  reviewVelocity,
} from "../src/core/reviews";
import { estimateDemand } from "../src/core/demand";

const NOW = new Date("2026-12-20T09:00:00Z");
const daysAgo = (n: number) => {
  const d = new Date(NOW.getTime() - n * 86_400_000);
  return `${String(d.getUTCDate()).padStart(2, "0")}.${String(d.getUTCMonth() + 1).padStart(2, "0")}.${d.getUTCFullYear()}`;
};

function raw(i: number, age: number, rating: number, merchant: string | null, text = "", minus = "") {
  return {
    id: `r${i}`,
    author: `A${i}`,
    date: daysAgo(age),
    rating,
    comment: { plus: "", minus, text },
    galleryImages: i % 3 === 0 ? [{ small: "https://resources.cdn-kaspi.kz/s.jpg", large: "https://resources.cdn-kaspi.kz/l.jpg" }, { small: "javascript:alert(1)" }] : [],
    merchant: merchant ? { code: merchant.toLowerCase(), name: merchant } : null,
    feedback: { positive: i },
  };
}

describe("разбор отзыва", () => {
  it("дата в разных форматах", () => {
    expect(parseReviewDate("05.03.2026")).toBe("2026-03-05");
    expect(parseReviewDate("2026-03-05T10:00:00Z")).toBe("2026-03-05");
    expect(parseReviewDate(Date.UTC(2026, 2, 5))).toBe("2026-03-05");
    expect(parseReviewDate("вчера")).toBeNull();
  });
  it("фото, продавец, полезность; небезопасные ссылки отбрасываются", () => {
    const r = normalizeReview(raw(3, 1, 5, "Uyut", "Отлично"), 0);
    expect(r.images).toHaveLength(1);
    expect(r.images[0].large).toContain("l.jpg");
    expect(r.merchantName).toBe("Uyut");
    expect(r.merchantCode).toBe("uyut");
    expect(r.helpful).toBe(3);
  });
  it("сводка звёзд", () => {
    expect(parseStarSummary({ statistic: [{ rate: 5, count: 80 }, { rating: 1, total: 4 }] })).toEqual({ 1: 4, 2: 0, 3: 0, 4: 0, 5: 80 });
    expect(parseStarSummary(null)).toBeNull();
  });
});

describe("спрос по датам отзывов", () => {
  // 30 отзывов равномерно за 90 дней + 20 старых
  const list = [
    ...Array.from({ length: 30 }, (_, i) => normalizeReview(raw(i, i * 3, 5, i % 3 ? "A-shop" : "B-shop"), i)),
    ...Array.from({ length: 20 }, (_, i) => normalizeReview(raw(100 + i, 200 + i, 4, "C-shop"), 100 + i)),
  ];

  it("скорость за 90 дней", () => {
    const v = reviewVelocity(list, NOW, true);
    expect(v.last90).toBe(30);
    expect(v.last30).toBe(11); // 0,3,…,30
    expect(v.perMonth).toBeCloseTo(10, 5);
    expect(v.lowerBound).toBe(false);
  });

  it("молодая карточка: окно по фактическому покрытию", () => {
    const young = Array.from({ length: 10 }, (_, i) => normalizeReview(raw(i, i * 2, 5, null), i)); // 0..18 дней
    const v = reviewVelocity(young, NOW, true);
    expect(v.windowDays).toBe(18);
    expect(v.perMonth).toBeCloseTo((10 / 18) * 30, 0);
  });

  it("оценка спроса берёт даты отзывов первыми", () => {
    const v = reviewVelocity(list, NOW, false);
    const d = estimateDemand([], 50, { reviewRate: 5, defaultAgeMonths: 12 }, v);
    expect(d.method).toBe("reviews_dated");
    expect(d.monthlySales).toBe(200); // 10 отзывов/мес / 5%
    expect(d.confidence).toBe("средняя");
  });

  it("доли продавцов за 90 дней", () => {
    const s = merchantShares(list, NOW);
    expect(s.withMerchant).toBe(30);
    expect(s.rows[0].name).toBe("A-shop");
    expect(s.rows[0].share).toBeCloseTo(20 / 30, 5);
    expect(s.rows.find((r) => r.name === "C-shop")).toBeUndefined();
  });

  it("гистограмма по месяцам", () => {
    const m = monthlyCounts(list, NOW, 12);
    expect(m).toHaveLength(12);
    expect(m.at(-1)!.month).toBe("2026-12");
    expect(m.reduce((s, x) => s + x.count, 0)).toBe(50);
  });
});

describe("жалобы", () => {
  it("темы негатива с цитатами", () => {
    const list = [
      normalizeReview(raw(1, 1, 1, "A", "", "Пришёл брак, через неделю сломался"), 1),
      normalizeReview(raw(2, 2, 2, "A", "Размер маломерит, не подошёл"), 2),
      normalizeReview(raw(3, 3, 3, "B", "", "Упаковка помята, курьер опоздал"), 3),
      normalizeReview(raw(4, 4, 5, "B", "Всё отлично"), 4),
      normalizeReview(raw(5, 5, 1, "B", "", "Не работает из коробки"), 5),
    ];
    const c = complaintThemes(list);
    expect(c.negative).toBe(4);
    expect(c.negativeShare).toBeCloseTo(0.8, 5);
    expect(c.themes[0].key).toBe("defect");
    expect(c.themes[0].count).toBe(2);
    expect(c.themes.map((t) => t.key)).toEqual(expect.arrayContaining(["size", "delivery"]));
    const stats = buildReviewStats(list, { now: NOW, complete: true, summaryStars: null, totalPhotos: 7 });
    expect(stats.stars[1]).toBe(2);
    expect(stats.totalPhotos).toBe(7);
  });
});
