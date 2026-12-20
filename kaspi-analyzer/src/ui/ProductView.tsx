import { useState } from "react";
import { adviseProduct } from "../core/advice";
import { competitionStats, estimateDemand, expectedShare } from "../core/demand";
import { MarketSnapshot, Product, breakEvenPrice, monthly, priceCurve, priceForMargin, unitEconomics } from "../core/economics";
import { dateTime, int, money, pct } from "../core/format";
import { portfolio } from "../core/portfolio";
import { fetchDetail } from "../kaspi/client";
import { useStore } from "../store";
import { PriceCurve, PriceHistory, PriceSplit } from "./charts";
import { OffersTable, copyText } from "./OffersTable";
import { ReviewsPanel } from "./ReviewsPanel";
import { Busy, Callout, Kpi, Sheet, StatusBadge, marginStatus } from "./common";
import { IconExternal, IconQr, IconRefresh } from "./icons";
import { KaspiQr } from "./Qr";

export function ProductView({ product: p }: { product: Product }) {
  const { settings, upsertProduct, products } = useStore();
  const { tariffs, tax, targetMargin } = settings;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [qr, setQr] = useState(false);

  const ue = unitEconomics(p, tariffs, tax);
  const be = breakEvenPrice(p, tariffs, tax);
  const target = priceForMargin(p, tariffs, tax, targetMargin);
  const fixedShare = portfolio(products, tariffs, tax, settings.fixedCosts).rows.find((r) => r.product.id === p.id)?.fixedShare ?? 0;
  const m = monthly(p, tariffs, tax, fixedShare);
  const st = marginStatus(ue.margin, targetMargin);

  const offers = p.market?.offers ?? [];
  const stats = competitionStats(offers, p.price, settings.shopName);
  const reviewStats = p.market?.reviewStats ?? null;
  const demand = estimateDemand(p.snapshots, p.market?.reviews ?? null, settings.demand, reviewStats?.velocity);
  const hasMarket = !!p.market;
  const advice = adviseProduct(p, tariffs, tax, targetMargin, hasMarket || reviewStats ? { stats, demand, reviews: reviewStats } : null);
  const [copied, setCopied] = useState<string | null>(null);
  const copy = async (label: string, text: string) => {
    if (await copyText(text)) {
      setCopied(label);
      setTimeout(() => setCopied(null), 1500);
    }
  };
  const history = p.snapshots.filter((x) => typeof x.minPrice === "number").map((x) => ({ at: x.at, min: x.minPrice as number }));
  const share = expectedShare(p.price, stats);
  const expectedUnits = demand.monthlySales != null ? Math.round(demand.monthlySales * share) : null;

  const lo = Math.max(1, Math.min(be ?? p.price, p.price) * 0.7);
  const hi = Math.max(p.price, target ?? 0, stats.maxPrice ?? 0) * 1.3;
  const curve = priceCurve(p, tariffs, tax, lo, hi, 60);

  const refresh = async () => {
    if (!p.kaspiUrl) return;
    setBusy(true);
    setError(null);
    try {
      const d = await fetchDetail(p.kaspiUrl, settings.location, settings.useZone, "any");
      const s = competitionStats(d.offers, null, settings.shopName);
      const snap: MarketSnapshot = {
        at: d.fetchedAt,
        reviews: d.reviews,
        rating: d.rating,
        sellers: s.sellers,
        minPrice: s.minPrice,
        medianPrice: s.medianPrice,
        maxPrice: s.maxPrice,
      };
      upsertProduct({
        ...p,
        kaspiSku: d.sku ?? p.kaspiSku,
        snapshots: [...p.snapshots, snap].slice(-120),
        market: {
          reviewStats: p.market?.reviewStats ?? null,
          fetchedAt: d.fetchedAt,
          title: d.title,
          reviews: d.reviews,
          rating: d.rating,
          offers: d.offers.map((o) => ({
            merchantName: o.merchantName,
            merchantId: o.merchantId,
            price: o.price,
            deliveryLabel: o.deliveryLabel,
            merchantRating: o.merchantRating,
          })),
        },
      });
      if (d.offerError) setError(`Продавцы не загружены: ${d.offerError}`);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <section className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
          <div>
            <div className="small muted">Чистая прибыль с продажи</div>
            <div className="hero" style={{ color: ue.netProfit < 0 ? "var(--critical)" : undefined }}>{money(ue.netProfit)}</div>
          </div>
          <StatusBadge status={st.status}>{st.label}</StatusBadge>
        </div>
        <div className="kpis" style={{ marginTop: 12 }}>
          <Kpi label="Маржа (рентаб. продаж)" value={pct(ue.margin)} />
          <Kpi label="Наценка" value={pct(ue.markup)} />
          <Kpi label="ROI на вложенное" value={pct(ue.roi)} />
          <Kpi label="Цена" value={money(p.price)} />
        </div>
      </section>

      <section className="card">
        <h2>Куда уходит цена</h2>
        <PriceSplit ue={ue} />
        <table className="t" style={{ marginTop: 12 }}>
          <tbody>
            <tr><td>Цена продажи</td><td className="n">{money(ue.price)}</td></tr>
            {ue.lines.map((l) => (
              <tr key={l.key}><td className="muted">− {l.label}</td><td className="n">{money(l.amount)}</td></tr>
            ))}
            <tr className="total"><td>Чистая прибыль</td><td className="n">{money(ue.netProfit)}</td></tr>
          </tbody>
        </table>
        <p className="hint">
          Тарифы: {tariffs.version}. Комиссия {pct(ue.commissionRate)} без НДС, НДС {tariffs.vatRate}% сверху.
          {ue.deliveryPerOrder > 0 && ` Доставка за заказ ${money(ue.deliveryPerOrder)} без НДС.`}
          {p.returnRate > 0 && ` Учтены возвраты ${pct(p.returnRate)}.`}
        </p>
      </section>

      <section className="card">
        <h2>Выводы</h2>
        <div className="stack">
          {advice.map((a, i) => (
            <Callout key={i} status={a.status}>{a.text}</Callout>
          ))}
        </div>
      </section>

      <section className="card">
        <h2>Ценовые ориентиры</h2>
        <table className="t">
          <tbody>
            <tr><td>Безубыточная цена</td><td className="n">{money(be)}</td></tr>
            <tr><td>Цена для маржи {pct(targetMargin)}</td><td className="n">{money(target)}</td></tr>
            {stats.minPrice != null && <tr><td>Мин. цена конкурентов</td><td className="n">{money(stats.minPrice)}</td></tr>}
            {stats.medianPrice != null && <tr><td>Медиана конкурентов</td><td className="n">{money(stats.medianPrice)}</td></tr>}
          </tbody>
        </table>
        <h3>Прибыль на единицу от цены</h3>
        <PriceCurve points={curve} current={p.price} breakEven={be} />
      </section>

      <section className="card">
        <h2>Доходы и расходы за месяц</h2>
        <p className="small muted" style={{ marginTop: 0 }}>План {int(m.units)} шт/мес</p>
        <table className="t">
          <tbody>
            <tr><td>Выручка</td><td className="n">{money(m.revenue)}</td></tr>
            {m.lines.filter((l) => Math.abs(l.amount) > 0.5).map((l) => (
              <tr key={l.key}><td className="muted">− {l.label}</td><td className="n">{money(l.amount)}</td></tr>
            ))}
            {p.adsMonthly > 0 && <tr><td className="muted">− Реклама, фикс. бюджет</td><td className="n">{money(p.adsMonthly)}</td></tr>}
            {fixedShare > 0 && <tr><td className="muted">− Доля постоянных расходов</td><td className="n">{money(fixedShare)}</td></tr>}
            <tr className="total"><td>Чистая прибыль</td><td className="n">{money(m.netProfit)}</td></tr>
          </tbody>
        </table>
        <div className="kpis" style={{ marginTop: 12 }}>
          <Kpi label="Рентабельность" value={pct(m.margin)} />
          <Kpi label="Деньги в закупке" value={money(m.workingCapital)} />
          <Kpi label="Безубыточный объём" value={m.breakEvenUnits != null ? `${m.breakEvenUnits} шт/мес` : "—"} sub={m.fixed > 0 ? `при фикс. ${money(m.fixed)}` : "нет фикс. расходов"} />
          <Kpi label="Прибыль в год" value={money(m.netProfit * 12)} />
        </div>
      </section>

      <section className="card">
        <h2>Рынок и спрос</h2>
        {!p.kaspiUrl ? (
          <Callout status="info">Добавьте ссылку на карточку Kaspi в редакторе товара или найдите товар во вкладке «Рынок» — появятся конкуренты, цены и оценка спроса.</Callout>
        ) : (
          <div className="stack">
            <div className="btn-row">
              <button className="btn" onClick={refresh} disabled={busy}><IconRefresh /> Обновить с Kaspi</button>
              <button className="btn ghost" onClick={() => setQr(true)}><IconQr /> QR</button>
              <a className="btn ghost" href={p.kaspiUrl} target="_blank" rel="noreferrer"><IconExternal /> Kaspi</a>
            </div>
            <div className="btn-row">
              {p.kaspiSku && <button className="btn ghost" onClick={() => copy("код", p.kaspiSku!)}>{copied === "код" ? "Скопировано" : `Код ${p.kaspiSku}`}</button>}
              <button className="btn ghost" onClick={() => copy("ссылка", p.kaspiUrl!)}>{copied === "ссылка" ? "Скопировано" : "Ссылка"}</button>
            </div>
            {busy && <Busy text="Загружаю карточку и продавцов…" />}
            {error && <Callout status="critical">{error}</Callout>}
            {p.market && (
              <>
                <p className="small muted" style={{ margin: 0 }}>
                  {settings.location.cityName} · проверено {dateTime(p.market.fetchedAt)} · снимков: {p.snapshots.length}
                </p>
                <div className="kpis">
                  <Kpi label="Продавцов" value={int(stats.sellers)} />
                  <Kpi label="Отзывов" value={int(p.market.reviews)} sub={p.market.rating ? `рейтинг ${p.market.rating}` : undefined} />
                  <Kpi label="Спрос карточки" value={demand.monthlySales != null ? `≈${int(demand.monthlySales)} шт/мес` : "—"} sub={`достоверность: ${demand.confidence}`} />
                  <Kpi label="Ваша вероятная доля" value={expectedUnits != null ? `≈${int(expectedUnits)} шт/мес` : "—"} sub={`${pct(share * 100)} продаж карточки`} />
                </div>
                <p className="hint">{demand.note}. Доля — оценка по позиции вашей цены среди продавцов.</p>
                {expectedUnits != null && expectedUnits > 0 && expectedUnits !== p.salesPerMonth && (
                  <button className="btn secondary block" onClick={() => upsertProduct({ ...p, salesPerMonth: expectedUnits })}>
                    Взять в план {expectedUnits} шт/мес
                  </button>
                )}
                {offers.length > 0 && <OffersTable offers={offers} myShopName={settings.shopName} />}
                {history.length >= 2 && (
                  <>
                    <h3>История цены конкурентов</h3>
                    <PriceHistory points={history} myPrice={p.price} />
                  </>
                )}
                <p className="hint">* Сроки и цены продавцов — с Kaspi для выбранного города; точная доставка подтверждается при оформлении.</p>
              </>
            )}
          </div>
        )}
      </section>

      {p.kaspiSku && (
        <section className="card">
          <h2>Отзывы покупателей</h2>
          <ReviewsPanel
            sku={p.kaspiSku}
            productUrl={p.kaspiUrl}
            location={settings.location}
            stats={reviewStats}
            myShopName={settings.shopName}
            onStats={(rs) => {
              const cur = useStore.getState().products.find((x) => x.id === p.id) ?? p;
              upsertProduct({
                ...cur,
                market: { ...(cur.market ?? { fetchedAt: rs.fetchedAt, title: null, reviews: null, rating: null, offers: [] }), reviewStats: rs },
              });
            }}
          />
        </section>
      )}

      {qr && p.kaspiUrl && (
        <Sheet title="QR товара" onClose={() => setQr(false)}>
          <KaspiQr productUrl={p.kaspiUrl} cityCode={settings.location.cityCode} />
        </Sheet>
      )}
    </>
  );
}
