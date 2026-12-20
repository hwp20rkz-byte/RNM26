import { newProduct, unitEconomics } from "../core/economics";
import { money, moneyShort, pct } from "../core/format";
import { portfolio } from "../core/portfolio";
import { useStore } from "../store";
import { Kpi, StatusBadge, marginStatus } from "./common";
import { IconBox, IconPlus } from "./icons";

export function ProductsScreen() {
  const { products, settings, open, upsertProduct } = useStore();
  const sum = portfolio(products, settings.tariffs, settings.tax, settings.fixedCosts);

  const addExample = () => {
    const p = newProduct({
      name: "Пример: термокружка 500 мл",
      categoryId: "home",
      price: 6990,
      costPrice: 18,
      costCurrency: "CNY",
      fxRate: 72,
      importPerUnit: 450,
      weightKg: 0.45,
      packaging: 150,
      adsPercent: 5,
      returnRate: 3,
      returnCost: 300,
      salesPerMonth: 60,
    });
    upsertProduct(p);
    open({ kind: "product", id: p.id });
  };

  return (
    <>
      {products.length > 0 && (
        <section className="card" aria-label="Итог за месяц">
          <div className="small muted">Чистая прибыль в месяц по плану</div>
          <div className="hero" style={{ color: sum.netProfit < 0 ? "var(--critical)" : undefined }}>{money(sum.netProfit)}</div>
          <div className="kpis" style={{ marginTop: 12 }}>
            <Kpi label="Выручка/мес" value={moneyShort(sum.revenue)} />
            <Kpi label="Рентабельность" value={pct(sum.margin)} />
            <Kpi label="Продаж/мес" value={`${Math.round(sum.units)} шт`} />
            <Kpi label="Деньги в закупке" value={moneyShort(sum.workingCapital)} />
          </div>
        </section>
      )}

      {products.length === 0 ? (
        <section className="card empty">
          <IconBox />
          <h2>Добавьте свой товар</h2>
          <p className="muted">
            Укажите цену на Kaspi, закупку, вес и категорию — приложение посчитает комиссию, НДС, Kaspi Доставку, возвраты,
            налоги и покажет прибыль, маржу и ROI. Во вкладке «Рынок» найдите товар на Kaspi и оцените спрос и конкурентов.
          </p>
          <div className="btn-row" style={{ justifyContent: "center" }}>
            <button className="btn" onClick={() => { const p = newProduct(); upsertProduct(p); open({ kind: "edit", id: p.id }); }}>
              <IconPlus /> Новый товар
            </button>
            <button className="btn secondary" onClick={addExample}>Открыть пример</button>
          </div>
        </section>
      ) : (
        <section className="card" aria-label="Мои товары">
          <h2>Мои товары · {products.length}</h2>
          <ul className="list">
            {products.map((p) => {
              const ue = unitEconomics(p, settings.tariffs, settings.tax);
              const st = marginStatus(ue.margin, settings.targetMargin);
              const snaps = p.snapshots.filter((x) => typeof x.minPrice === "number");
              const last = snaps.at(-1)?.minPrice ?? null;
              const prev = snaps.at(-2)?.minPrice ?? null;
              const delta = last != null && prev != null ? last - prev : 0;
              const undercut = last != null && last < p.price;
              return (
                <li key={p.id} className="row tap" onClick={() => open({ kind: "product", id: p.id })}>
                  <div className="grow">
                    <div className="title">{p.name || "Без названия"}</div>
                    <div className="small muted num">
                      {money(p.price)} · прибыль {money(ue.netProfit)}/шт · {p.salesPerMonth} шт/мес
                    </div>
                    {(delta !== 0 || undercut) && (
                      <div className="small num" style={{ marginTop: 4 }}>
                        {delta !== 0 && <StatusBadge status={delta < 0 ? "warning" : "info"}>Конкурент {delta < 0 ? "−" : "+"}{money(Math.abs(delta))}</StatusBadge>}{" "}
                        {undercut && <span className="muted">мин. цена {money(last)}</span>}
                      </div>
                    )}
                  </div>
                  <div className="right">
                    <StatusBadge status={st.status}>{pct(ue.margin)}</StatusBadge>
                    <div className="small muted num" style={{ marginTop: 4 }}>ROI {pct(ue.roi)}</div>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {products.length > 0 && (
        <button
          className="btn fab"
          onClick={() => {
            const p = newProduct();
            upsertProduct(p);
            open({ kind: "edit", id: p.id });
          }}
        >
          <IconPlus /> Товар
        </button>
      )}
    </>
  );
}
