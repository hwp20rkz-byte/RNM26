import { useState } from "react";
import { unitEconomics } from "../core/economics";
import { money, moneyShort, pct } from "../core/format";
import { portfolio } from "../core/portfolio";
import { importSales } from "../kaspi/merchant";
import { useStore } from "../store";
import { HBars } from "./charts";
import { Busy, Callout, Kpi, SelectField, StatusBadge, marginStatus } from "./common";
import { csv, shareText } from "./files";
import { IconShare } from "./icons";

export function ReportScreen() {
  const { products, settings, sales, setSales, open, upsertProduct, setTab } = useStore();
  const { tariffs, tax } = settings;
  const sum = portfolio(products, tariffs, tax, settings.fixedCosts);
  const [days, setDays] = useState("30");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const ranked = [...sum.rows].sort((a, b) => b.month.netProfit - a.month.netProfit);
  const groups = new Map<string, number>();
  const groupLabel: Record<string, string> = {
    goods: "Закупка товара",
    kaspi: "Комиссия Kaspi + НДС",
    logistics: "Доставка, упаковка, возвраты",
    marketing: "Реклама",
    tax: "Налоги",
    other: "Прочее и постоянные",
  };
  for (const l of sum.byLine) groups.set(l.group, (groups.get(l.group) ?? 0) + l.amount);

  const exportCsv = () =>
    shareText(
      `kaspi-pnl-${new Date().toISOString().slice(0, 10)}.csv`,
      csv([
        ["Товар", "Цена", "Шт/мес", "Выручка", "Себестоимость/ед", "Комиссия/ед", "Доставка/ед", "Прибыль/ед", "Маржа %", "ROI %", "Прибыль/мес"],
        ...sum.rows.map((r) => {
          const ue = unitEconomics(r.product, tariffs, tax);
          return [
            r.product.name,
            r.product.price,
            r.month.units,
            r.month.revenue,
            ue.unitCost,
            ue.commission + ue.commissionVat,
            ue.delivery + ue.deliveryVat,
            ue.netProfit,
            ue.margin,
            ue.roi,
            r.month.netProfit,
          ];
        }),
        [],
        ["Статья", "Сумма за месяц"],
        ["Выручка", sum.revenue],
        ...sum.byLine.map((l) => [l.label, l.amount] as (string | number)[]),
        ["Чистая прибыль", sum.netProfit],
      ]),
      "text/csv",
    );

  const runImport = async () => {
    setError(null);
    setBusy("Подключаюсь к Kaspi MC…");
    try {
      setSales(await importSales(settings.merchantToken, Number(days), setBusy));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const monthFactor = sales ? 30 / Math.max(1, (Date.parse(sales.to) - Date.parse(sales.from)) / 86_400_000) : 1;

  return (
    <>
      {products.length === 0 ? (
        <Callout status="info">Добавьте товары — здесь появится отчёт о доходах и расходах магазина.</Callout>
      ) : (
        <>
          <section className="card">
            <div className="small muted">Чистая прибыль магазина в месяц</div>
            <div className="hero" style={{ color: sum.netProfit < 0 ? "var(--critical)" : undefined }}>{money(sum.netProfit)}</div>
            <div className="kpis" style={{ marginTop: 12 }}>
              <Kpi label="Выручка" value={moneyShort(sum.revenue)} />
              <Kpi label="Рентабельность" value={pct(sum.margin)} />
              <Kpi label="Деньги в закупке" value={moneyShort(sum.workingCapital)} />
              <Kpi label="ROI денег в год" value={pct(sum.annualRoi)} sub="при запасе на 1 мес" />
            </div>
          </section>

          <section className="card">
            <h2>Расходы за месяц</h2>
            <HBars rows={[...groups.entries()].filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).map(([k, v]) => ({ label: groupLabel[k] ?? k, value: v }))} />
            <table className="t" style={{ marginTop: 12 }}>
              <tbody>
                <tr><td>Выручка</td><td className="n">{money(sum.revenue)}</td></tr>
                {sum.byLine.map((l) => (
                  <tr key={l.key}><td className="muted">− {l.label}</td><td className="n">{money(l.amount)}</td></tr>
                ))}
                <tr className="total"><td>Чистая прибыль</td><td className="n">{money(sum.netProfit)}</td></tr>
              </tbody>
            </table>
          </section>

          <section className="card">
            <h2>Рейтинг товаров по прибыли</h2>
            <ul className="list">
              {ranked.map((r) => {
                const ue = unitEconomics(r.product, tariffs, tax);
                const st = marginStatus(ue.margin, settings.targetMargin);
                return (
                  <li key={r.product.id} className="row tap" onClick={() => { setTab("products"); open({ kind: "product", id: r.product.id }); }}>
                    <div className="grow">
                      <div className="title">{r.product.name || "Без названия"}</div>
                      <div className="small muted num">{r.month.units} шт · выручка {moneyShort(r.month.revenue)} · {pct((r.month.revenue / Math.max(1, sum.revenue)) * 100)} оборота</div>
                    </div>
                    <div className="right">
                      <div className="num" style={{ fontWeight: 700 }}>{moneyShort(r.month.netProfit)}</div>
                      <StatusBadge status={st.status}>{pct(ue.margin)}</StatusBadge>
                    </div>
                  </li>
                );
              })}
            </ul>
            <button className="btn ghost block" onClick={exportCsv} style={{ marginTop: 12 }}><IconShare /> Экспорт в Excel (CSV)</button>
          </section>
        </>
      )}

      <section className="card stack">
        <h2>Реальные продажи из Kaspi MC</h2>
        <p className="small muted" style={{ margin: 0 }}>
          Merchant API отдаёт ваши завершённые заказы и возвраты — это точные продажи, а не оценка. Токен задаётся в настройках и хранится только на телефоне.
        </p>
        <SelectField label="Период" value={days} onChange={setDays} options={[{ value: "14", label: "14 дней" }, { value: "30", label: "30 дней" }, { value: "60", label: "60 дней" }, { value: "90", label: "90 дней" }]} />
        <button className="btn block" onClick={runImport} disabled={!!busy || !settings.merchantToken}>Загрузить заказы</button>
        {!settings.merchantToken && <p className="hint">Сначала укажите токен: Настройки → Kaspi Merchant API.</p>}
        {busy && <Busy text={busy} />}
        {error && <Callout status="critical">{error}</Callout>}
        {sales && (
          <>
            <p className="small muted">
              {new Date(sales.from).toLocaleDateString("ru-RU")} – {new Date(sales.to).toLocaleDateString("ru-RU")} · заказов {sales.orders}
              {sales.truncated && " (показаны первые 400)"}
            </p>
            <div className="scroll-x">
              <table className="t">
                <thead><tr><th>Товар</th><th className="n">Шт</th><th className="n">Выручка</th><th className="n">Возвр.</th><th></th></tr></thead>
                <tbody>
                  {sales.rows.map((r) => {
                    const match = products.find((p) => p.merchantSku && p.merchantSku === r.code);
                    const perMonth = Math.round(r.units * monthFactor);
                    const retPct = r.units + r.returned > 0 ? (r.returned / (r.units + r.returned)) * 100 : 0;
                    return (
                      <tr key={r.code}>
                        <td>{r.name}<div className="small muted mono">{r.code}</div></td>
                        <td className="n">{r.units}</td>
                        <td className="n">{moneyShort(r.revenue)}</td>
                        <td className="n">{pct(retPct)}</td>
                        <td>
                          {match ? (
                            <button className="btn secondary" onClick={() => upsertProduct({ ...match, salesPerMonth: perMonth, returnRate: Math.round(retPct * 10) / 10 })}>
                              В план {perMonth}/мес
                            </button>
                          ) : (
                            <span className="small muted">нет товара с этим артикулом</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </>
  );
}
