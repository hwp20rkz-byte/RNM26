import { useEffect, useState } from "react";
import { competitionStats, estimateDemand } from "../core/demand";
import { newProduct } from "../core/economics";
import { dateTime, int, money } from "../core/format";
import { FullDetail, SearchResult, fetchDetail, searchKaspi } from "../kaspi/client";
import { DeliveryWindow, SearchItem } from "../kaspi/parse";
import { useStore } from "../store";
import { Busy, Callout, Kpi, Segmented, Sheet, StatusBadge, Switch, TextField } from "./common";
import { IconExternal, IconPlus, IconSearch } from "./icons";
import { KaspiQr } from "./Qr";
import { OffersTable, copyText } from "./OffersTable";
import { ReviewsPanel } from "./ReviewsPanel";
import type { ReviewStats } from "../core/reviews";

const WINDOWS: { value: DeliveryWindow; label: string }[] = [
  { value: "today", label: "Сегодня" },
  { value: "tomorrow", label: "Завтра" },
  { value: "fast", label: "До завтра" },
  { value: "any", label: "Любой" },
];

const CATEGORY_HINTS: [RegExp, string][] = [
  [/smartphone|phone|телефон|гаджет|headphone|наушник|watch|часы/i, "phones"],
  [/computer|notebook|ноутбук|компьют|printer|принтер/i, "computers"],
  [/tv|audio|телевиз|аудио|видео/i, "tv"],
  [/appliance|техника|kitchen appliances|пылесос|холодильн/i, "appliances"],
  [/furniture|мебел/i, "furniture"],
  [/beauty|cosmetic|красот|косметик|парфюм/i, "beauty"],
  [/child|kids|toy|детск|игрушк/i, "kids"],
  [/pharma|medicine|аптек|лекарств/i, "pharmacy"],
  [/food|grocer|продукт|напит/i, "food"],
  [/pet|животн|корм/i, "pets"],
  [/jewel|украшен|ювелир/i, "jewelry"],
  [/shoe|обув/i, "shoes"],
  [/cloth|одежд/i, "clothes"],
  [/auto|car|автотовар|шин/i, "auto"],
  [/sport|спорт|туризм/i, "sport"],
  [/construction|repair|строит|ремонт|инструмент/i, "construction"],
  [/office|stationery|канцел/i, "office"],
  [/book|книг|досуг|хобби/i, "leisure"],
  [/accessor|аксессуар|сумк/i, "accessories"],
];

function guessCategory(codes: string[]): string {
  const hay = codes.join(" ");
  return CATEGORY_HINTS.find(([re]) => re.test(hay))?.[1] ?? "home";
}

export function MarketScreen() {
  const { settings, updateSettings, upsertProduct, open, setTab } = useStore();
  const [queries, setQueries] = useState("");
  const [require, setRequire] = useState("");
  const [exclude, setExclude] = useState("");
  const [window, setWindow] = useState<DeliveryWindow>("any");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SearchResult | null>(null);
  const [selected, setSelected] = useState<SearchItem | null>(null);

  const run = async () => {
    setError(null);
    setBusy("Поиск…");
    try {
      const r = await searchKaspi(
        {
          queries: queries.split("\n"),
          location: settings.location,
          useZone: settings.useZone,
          window,
          filters: {
            requireTerms: require.split(",").map((s) => s.trim()).filter(Boolean),
            excludeTerms: exclude ? [exclude.split(",").map((s) => s.trim()).filter(Boolean).join("|")] : [],
            minRelevance: 20,
          },
        },
        setBusy,
      );
      setResult(r);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const groups: { title: string; items: SearchItem[] }[] = result
    ? [
        { title: window === "any" ? "Найдено" : "Подходит по доставке", items: result.primary },
        { title: "Можно подождать", items: result.later },
        { title: "Срок не подтверждён", items: result.unknown },
      ].filter((g) => g.items.length)
    : [];

  return (
    <>
      <section className="card stack">
        <h2>Поиск на Kaspi</h2>
        <TextField
          label="Запросы (до 6, каждый с новой строки)"
          multiline
          value={queries}
          onChange={setQueries}
          placeholder={"термокружка 500 мл\nтермокружка с крышкой стальная"}
          hint="2–4 варианта формулировки дают более полную картину рынка"
        />
        <div className="grid2">
          <TextField label="Обязательно (через запятую)" value={require} onChange={setRequire} placeholder="термо|термос" />
          <TextField label="Исключить" value={exclude} onChange={setExclude} placeholder="пластик, детская" />
        </div>
        <Segmented label="Срок доставки" value={window} options={WINDOWS} onChange={setWindow} />
        <Switch
          label={`${settings.location.cityName}${settings.location.zone ? ` · зона ${settings.location.zone}` : ""}`}
          checked={settings.useZone && !!settings.location.zone}
          onChange={(useZone) => updateSettings({ useZone })}
          hint="Зона сужает выдачу до товаров, доступных в вашем районе. Город меняется в настройках."
        />
        <button className="btn block" onClick={run} disabled={!!busy || !queries.trim()}>
          <IconSearch /> Найти
        </button>
        {busy && <Busy text={busy} />}
        {error && <Callout status="critical">{error}</Callout>}
      </section>

      {result && (
        <p className="small muted">
          Проверено {dateTime(result.fetchedAt)} · {result.perQuery.map((q) => `«${q.query}»: ${q.returned}`).join(", ")}
          {result.rejected.length > 0 && ` · отсеяно ${result.rejected.length}`}
        </p>
      )}

      {groups.map((g) => (
        <section className="card" key={g.title}>
          <h2>{g.title} · {g.items.length}</h2>
          <ul className="list">
            {g.items.map((it) => {
              const d = estimateDemand([], it.reviews, settings.demand);
              return (
                <li key={it.id} className="row tap" onClick={() => setSelected(it)}>
                  {it.image && <img className="thumb" src={it.image} alt="" loading="lazy" width={56} height={56} />}
                  <div className="grow">
                    <div className="title">{it.title}</div>
                    <div className="small muted num">
                      {it.rating ? `★ ${it.rating} · ` : ""}{int(it.reviews ?? 0)} отзывов
                      {d.monthlySales != null && ` · ≈${int(d.monthlySales)} шт/мес`}
                    </div>
                    <div className="small muted">{it.deliveryLabel}{it.variants && it.variants > 1 ? ` · ${it.variants} листинга` : ""}</div>
                  </div>
                  <div className="right num" style={{ fontWeight: 700 }}>{money(it.unitPrice)}</div>
                </li>
              );
            })}
          </ul>
        </section>
      ))}

      {result && !groups.length && <Callout status="info">Ничего не найдено. Ослабьте фильтры или переформулируйте запрос.</Callout>}

      {selected && (
        <DetailSheet
          item={selected}
          onClose={() => setSelected(null)}
          onAnalyze={(d, reviewStats) => {
            const s = competitionStats(d.offers, null, settings.shopName);
            const p = newProduct({
              name: d.title ?? selected.title,
              kaspiUrl: d.url,
              kaspiSku: d.sku ?? undefined,
              categoryId: guessCategory([...selected.categoryCodes, ...selected.category, ...d.context.categoryCodes]),
              price: s.minPrice ?? selected.unitPrice ?? 0,
              snapshots: [
                { at: d.fetchedAt, reviews: d.reviews ?? selected.reviews, rating: d.rating, sellers: s.sellers, minPrice: s.minPrice, medianPrice: s.medianPrice, maxPrice: s.maxPrice },
              ],
              market: {
                reviewStats,
                fetchedAt: d.fetchedAt,
                title: d.title,
                reviews: d.reviews ?? selected.reviews,
                rating: d.rating ?? selected.rating,
                offers: d.offers.map((o) => ({ merchantName: o.merchantName, merchantId: o.merchantId, price: o.price, deliveryLabel: o.deliveryLabel, merchantRating: o.merchantRating })),
              },
            });
            upsertProduct(p);
            setSelected(null);
            setTab("products");
            open({ kind: "edit", id: p.id });
          }}
        />
      )}
    </>
  );
}

function DetailSheet({ item, onClose, onAnalyze }: { item: SearchItem; onClose: () => void; onAnalyze: (d: FullDetail, reviews: ReviewStats | null) => void }) {
  const { settings } = useStore();
  const [detail, setDetail] = useState<FullDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [qr, setQr] = useState(false);
  const [reviewStats, setReviewStats] = useState<ReviewStats | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!item.link) return;
    let alive = true;
    setLoading(true);
    fetchDetail(item.link, settings.location, settings.useZone, "any")
      .then((d) => alive && setDetail(d))
      .catch((e: Error) => alive && setError(e.message))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [item.link, settings.location, settings.useZone]);

  const stats = detail ? competitionStats(detail.offers, null, settings.shopName) : null;
  const demand = estimateDemand([], detail?.reviews ?? item.reviews, settings.demand, reviewStats?.velocity);

  return (
    <Sheet title="Карточка товара" onClose={onClose}>
      <div className="card">
        <div style={{ fontWeight: 650 }}>{detail?.title ?? item.title}</div>
        <div className="small muted">{item.brand} · {item.category.join(" / ")}</div>
        <div className="kpis" style={{ marginTop: 12 }}>
          <Kpi label="Цена в выдаче" value={money(item.unitPrice)} />
          <Kpi label="Отзывов" value={int(detail?.reviews ?? item.reviews)} sub={item.rating ? `★ ${item.rating}` : undefined} />
          <Kpi label="Продавцов" value={stats ? int(stats.sellers) : "…"} />
          <Kpi label={demand.method === "reviews_dated" ? "Спрос" : "Спрос (грубо)"} value={demand.monthlySales != null ? `≈${int(demand.monthlySales)} шт/мес` : "—"} sub={demand.method === "reviews_dated" ? "по датам отзывов" : "по числу отзывов"} />
        </div>
      </div>
      {loading && <Busy text="Проверяю продавцов и характеристики…" />}
      {error && <Callout status="critical">{error}</Callout>}
      {detail && (
        <>
          <div className="btn-row">
            <button className="btn" onClick={() => onAnalyze(detail, reviewStats)}><IconPlus /> Анализировать как мой товар</button>
            <button className="btn ghost" onClick={() => setQr((v) => !v)}>QR</button>
            <a className="btn ghost" href={detail.url} target="_blank" rel="noreferrer"><IconExternal /> Kaspi</a>
            <button className="btn ghost" onClick={async () => { if (await copyText(detail.url)) { setCopied(true); setTimeout(() => setCopied(false), 1500); } }}>{copied ? "Скопировано" : "Ссылка"}</button>
          </div>
          {qr && <div className="card"><KaspiQr productUrl={detail.url} cityCode={settings.location.cityCode} /></div>}
          {detail.warnings.map((w) => <Callout key={w} status="warning">{w}</Callout>)}
          {stats && stats.minPrice != null && (
            <div className="card">
              <h2>Продавцы · {stats.sellers}</h2>
              <p className="small muted" style={{ marginTop: 0 }}>
                от {money(stats.minPrice)} · медиана {money(stats.medianPrice)} · до {money(stats.maxPrice)}
              </p>
              {detail.selectedOffer && (
                <p className="small">
                  <StatusBadge status="info">Быстрее и дешевле</StatusBadge> {detail.selectedOffer.merchantName}, {money(detail.selectedOffer.price)}, {detail.selectedOffer.deliveryLabel}
                </p>
              )}
              <OffersTable offers={detail.offers} myShopName={settings.shopName} />
            </div>
          )}
          {detail.sku && (
            <div className="card">
              <h2>Отзывы покупателей</h2>
              <ReviewsPanel sku={detail.sku} productUrl={detail.url} location={settings.location} stats={reviewStats} onStats={setReviewStats} myShopName={settings.shopName} />
            </div>
          )}
          {detail.specifications.length > 0 && (
            <div className="card">
              <h2>Характеристики</h2>
              <table className="t">
                <tbody>
                  {detail.specifications.slice(0, 40).map((s, i) => (
                    <tr key={i}><td className="muted">{s.name}</td><td>{s.value}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="hint">* Срок и стоимость доставки зависят от адреса, продавца и времени заказа; окончательно — при оформлении в Kaspi. Проверено {dateTime(detail.fetchedAt)}.</p>
        </>
      )}
    </Sheet>
  );
}
