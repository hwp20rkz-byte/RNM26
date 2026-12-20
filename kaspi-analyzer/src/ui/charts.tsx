import { useRef, useState } from "react";
import type { ExpenseLine, UnitEconomics } from "../core/economics";
import { money, pct } from "../core/format";

const GROUPS: { key: ExpenseLine["group"] | "profit"; label: string; color: string }[] = [
  { key: "goods", label: "Товар", color: "var(--series-1)" },
  { key: "kaspi", label: "Комиссия Kaspi", color: "var(--series-2)" },
  { key: "logistics", label: "Логистика", color: "var(--series-3)" },
  { key: "marketing", label: "Реклама", color: "var(--series-4)" },
  { key: "tax", label: "Налоги", color: "var(--series-5)" },
  { key: "other", label: "Прочее", color: "var(--series-6)" },
  { key: "profit", label: "Прибыль", color: "var(--series-7)" },
];

/** «Куда уходит цена»: сегментированная полоса долей цены продажи. */
export function PriceSplit({ ue }: { ue: UnitEconomics }) {
  const [hover, setHover] = useState<string | null>(null);
  const sums = GROUPS.map((g) => ({
    ...g,
    amount: g.key === "profit" ? Math.max(0, ue.netProfit) : ue.lines.filter((l) => l.group === g.key).reduce((s, l) => s + l.amount, 0),
  })).filter((g) => g.amount > 0.5);
  const total = Math.max(ue.price, sums.reduce((s, g) => s + g.amount, 0));
  const active = sums.find((s) => s.key === hover);
  return (
    <div>
      <div className="stackbar" role="img" aria-label="Распределение цены продажи по статьям">
        {sums.map((g) => (
          <div
            key={g.key}
            style={{ width: `${(g.amount / total) * 100}%`, background: g.color }}
            onClick={() => setHover(g.key === hover ? null : g.key)}
            onMouseEnter={() => setHover(g.key)}
            onMouseLeave={() => setHover(null)}
            title={`${g.label}: ${money(g.amount)}`}
          />
        ))}
      </div>
      <p className="small muted" style={{ minHeight: 20, margin: "8px 0 0" }}>
        {active
          ? `${active.label}: ${money(active.amount)} · ${pct((active.amount / Math.max(1, ue.price)) * 100)} цены`
          : "Нажмите на сегмент, чтобы увидеть сумму"}
      </p>
      <div className="chart-legend">
        {sums.map((g) => (
          <span key={g.key}>
            <i style={{ background: g.color }} />
            {g.label} {pct((g.amount / Math.max(1, ue.price)) * 100)}
          </span>
        ))}
      </div>
    </div>
  );
}

/** Прибыль на единицу в зависимости от цены (одна серия, ноль и текущая цена отмечены). */
export function PriceCurve({
  points,
  current,
  breakEven,
}: {
  points: { price: number; profit: number; margin: number }[];
  current: number;
  breakEven: number | null;
}) {
  const ref = useRef<SVGSVGElement>(null);
  const [hi, setHi] = useState<number | null>(null);
  if (points.length < 2) return null;
  const W = 340;
  const H = 180;
  const pad = { l: 8, r: 8, t: 12, b: 24 };
  const xs = points.map((p) => p.price);
  const ys = points.map((p) => p.profit);
  const x0 = Math.min(...xs);
  const x1 = Math.max(...xs);
  const y0 = Math.min(0, ...ys);
  const y1 = Math.max(0, ...ys);
  const sx = (x: number) => pad.l + ((x - x0) / (x1 - x0 || 1)) * (W - pad.l - pad.r);
  const sy = (y: number) => pad.t + (1 - (y - y0) / (y1 - y0 || 1)) * (H - pad.t - pad.b);
  const d = points.map((p, i) => `${i ? "L" : "M"}${sx(p.price).toFixed(1)},${sy(p.profit).toFixed(1)}`).join("");
  const hp = hi != null ? points[hi] : null;
  const pick = (clientX: number) => {
    const r = ref.current?.getBoundingClientRect();
    if (!r) return;
    const x = ((clientX - r.left) / r.width) * W;
    let best = 0;
    points.forEach((p, i) => {
      if (Math.abs(sx(p.price) - x) < Math.abs(sx(points[best].price) - x)) best = i;
    });
    setHi(best);
  };
  return (
    <div style={{ position: "relative" }}>
      <svg
        ref={ref}
        viewBox={`0 0 ${W} ${H}`}
        width="100%"
        role="img"
        aria-label="Прибыль на единицу при разной цене"
        onPointerMove={(e) => pick(e.clientX)}
        onPointerDown={(e) => pick(e.clientX)}
        onPointerLeave={() => setHi(null)}
        style={{ touchAction: "pan-y", display: "block" }}
      >
        <line x1={pad.l} x2={W - pad.r} y1={sy(0)} y2={sy(0)} stroke="var(--neutral-400)" strokeWidth={1} />
        {current >= x0 && current <= x1 && (
          <line x1={sx(current)} x2={sx(current)} y1={pad.t} y2={H - pad.b} stroke="var(--neutral-400)" strokeDasharray="4 4" />
        )}
        {breakEven != null && breakEven >= x0 && breakEven <= x1 && (
          <circle cx={sx(breakEven)} cy={sy(0)} r={4} fill="var(--surface)" stroke="var(--text)" strokeWidth={2} />
        )}
        <path d={d} fill="none" stroke="var(--series-1)" strokeWidth={2} strokeLinejoin="round" />
        {hp && (
          <>
            <line x1={sx(hp.price)} x2={sx(hp.price)} y1={pad.t} y2={H - pad.b} stroke="var(--neutral-600)" strokeWidth={1} />
            <circle cx={sx(hp.price)} cy={sy(hp.profit)} r={5} fill="var(--series-1)" stroke="var(--surface)" strokeWidth={2} />
          </>
        )}
        <text x={pad.l} y={H - 6} fontSize="11" fill="var(--text-muted)">{money(x0)}</text>
        <text x={W - pad.r} y={H - 6} fontSize="11" fill="var(--text-muted)" textAnchor="end">{money(x1)}</text>
      </svg>
      {hp && (
        <div className="tooltip" style={{ left: `${(sx(hp.price) / W) * 100}%`, top: `${(sy(hp.profit) / H) * 100}%` }}>
          {money(hp.price)} → {money(hp.profit)} ({pct(hp.margin)})
        </div>
      )}
      <p className="hint">Пунктир — текущая цена, кружок — точка безубыточности. Проведите пальцем по графику.</p>
    </div>
  );
}

/** Горизонтальные полосы: величины одной природы (одна серия). */
export function HBars({ rows }: { rows: { label: string; value: number }[] }) {
  const max = Math.max(1, ...rows.map((r) => Math.abs(r.value)));
  return (
    <div role="list">
      {rows.map((r) => (
        <div className="hbar" role="listitem" key={r.label}>
          <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.label}</span>
          <div className="track">
            <div className="fill" style={{ width: `${(Math.abs(r.value) / max) * 100}%` }} />
          </div>
          <span className="num small">{money(r.value)}</span>
        </div>
      ))}
    </div>
  );
}

/** История минимальной цены конкурентов по снимкам рынка (одна серия) + ваша цена пунктиром. */
export function PriceHistory({ points, myPrice }: { points: { at: string; min: number }[]; myPrice: number }) {
  const [hi, setHi] = useState<number | null>(null);
  if (points.length < 2) return null;
  const W = 340;
  const H = 140;
  const pad = { l: 8, r: 8, t: 12, b: 22 };
  const ts = points.map((p) => Date.parse(p.at));
  const vs = points.map((p) => p.min);
  const t0 = Math.min(...ts);
  const t1 = Math.max(...ts);
  const v0 = Math.min(...vs, myPrice) * 0.97;
  const v1 = Math.max(...vs, myPrice) * 1.03;
  const sx = (t: number) => pad.l + ((t - t0) / (t1 - t0 || 1)) * (W - pad.l - pad.r);
  const sy = (v: number) => pad.t + (1 - (v - v0) / (v1 - v0 || 1)) * (H - pad.t - pad.b);
  const d = points.map((p, i) => `${i ? "L" : "M"}${sx(ts[i]).toFixed(1)},${sy(p.min).toFixed(1)}`).join("");
  const fmt = (t: number) => new Date(t).toLocaleDateString("ru-RU", { day: "numeric", month: "short" });
  const h = hi != null ? points[hi] : null;
  return (
    <div style={{ position: "relative" }}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="История минимальной цены конкурентов" style={{ display: "block" }}>
        <line x1={pad.l} x2={W - pad.r} y1={sy(myPrice)} y2={sy(myPrice)} stroke="var(--neutral-400)" strokeDasharray="4 4" />
        <path d={d} fill="none" stroke="var(--series-1)" strokeWidth={2} />
        {points.map((p, i) => (
          <circle key={i} cx={sx(ts[i])} cy={sy(p.min)} r={hi === i ? 6 : 4} fill="var(--series-1)" stroke="var(--surface)" strokeWidth={2}
            onPointerEnter={() => setHi(i)} onPointerDown={() => setHi(i)} onPointerLeave={() => setHi(null)} style={{ cursor: "pointer" }} />
        ))}
        <text x={pad.l} y={H - 6} fontSize="11" fill="var(--text-muted)">{fmt(t0)}</text>
        <text x={W - pad.r} y={H - 6} fontSize="11" fill="var(--text-muted)" textAnchor="end">{fmt(t1)}</text>
      </svg>
      {h && hi != null && (
        <div className="tooltip" style={{ left: `${(sx(ts[hi]) / W) * 100}%`, top: `${(sy(h.min) / H) * 100}%` }}>
          {fmt(ts[hi])}: {money(h.min)}
        </div>
      )}
      <p className="hint">Линия — минимальная цена конкурентов при каждом обновлении, пунктир — ваша цена.</p>
    </div>
  );
}
