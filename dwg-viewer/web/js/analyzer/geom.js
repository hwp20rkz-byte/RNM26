// Геометрические утилиты анализатора: сегменты, пространственная сетка, граф трубопроводов.
import { K_LINE, distSeg } from '../scene.js';

export class Grid {
  constructor(cell) { this.cell = cell; this.map = new Map(); }
  key(ix, iy) { return ix * 1000003 + iy; }
  insertBox(item, x0, y0, x1, y1) {
    const c = this.cell;
    const ix0 = Math.floor(x0 / c), ix1 = Math.floor(x1 / c), iy0 = Math.floor(y0 / c), iy1 = Math.floor(y1 / c);
    if ((ix1 - ix0 + 1) * (iy1 - iy0 + 1) > 4000) return; // защита от гигантских объектов
    for (let ix = ix0; ix <= ix1; ix++) for (let iy = iy0; iy <= iy1; iy++) {
      const k = this.key(ix, iy);
      let arr = this.map.get(k);
      if (!arr) { arr = []; this.map.set(k, arr); }
      arr.push(item);
    }
  }
  query(x0, y0, x1, y1) {
    const c = this.cell; const out = new Set();
    const ix0 = Math.floor(x0 / c), ix1 = Math.floor(x1 / c), iy0 = Math.floor(y0 / c), iy1 = Math.floor(y1 / c);
    for (let ix = ix0; ix <= ix1; ix++) for (let iy = iy0; iy <= iy1; iy++) {
      const arr = this.map.get(this.key(ix, iy));
      if (arr) for (const it of arr) out.add(it);
    }
    return out;
  }
  near(x, y, r) { return this.query(x - r, y - r, x + r, y + r); }
}

/** Сегменты трубопроводов из примитивов-линий. */
export function segmentsOf(prims, test) {
  const segs = [];
  prims.forEach((p, pi) => {
    if (p.k !== K_LINE || p.point || p.hatchEdge) return;
    const sys = test(p);
    if (!sys) return;
    const pts = p.pts;
    for (let i = 2; i < pts.length; i += 2) {
      const s = { x0: pts[i - 2], y0: pts[i - 1], x1: pts[i], y1: pts[i + 1], sys, layer: p.layer, pi, h: p.h, first: i === 2, last: i === pts.length - 2 };
      s.len = Math.hypot(s.x1 - s.x0, s.y1 - s.y0);
      segs.push(s);
    }
  });
  return segs;
}

export function segGrid(segs, cell) {
  const g = new Grid(cell);
  for (const s of segs) g.insertBox(s, Math.min(s.x0, s.x1), Math.min(s.y0, s.y1), Math.max(s.x0, s.x1), Math.max(s.y0, s.y1));
  return g;
}

export function nearestSeg(grid, x, y, r, filter) {
  let best = null, bd = Infinity;
  for (const s of grid.near(x, y, r)) {
    if (filter && !filter(s)) continue;
    const d = distSeg(x, y, s.x0, s.y0, s.x1, s.y1);
    if (d < bd) { bd = d; best = s; }
  }
  return bd <= r ? { seg: best, d: bd } : null;
}

export function segAngle(s) { return Math.atan2(s.y1 - s.y0, s.x1 - s.x0); }

export function parallel(a, b, tolDeg = 12) {
  let d = Math.abs(segAngle(a) - segAngle(b)) % Math.PI;
  if (d > Math.PI / 2) d = Math.PI - d;
  return d < (tolDeg * Math.PI) / 180;
}

/** Концы полилиний (свободные концы трубопроводов-кандидаты). */
export function primEnds(prims, test) {
  const ends = [];
  prims.forEach((p, pi) => {
    if (p.k !== K_LINE || p.closed || p.point || p.hatchEdge) return;
    const sys = test(p);
    if (!sys) return;
    const n = p.pts.length;
    if (n < 4) return;
    const len = Math.hypot(p.pts[n - 2] - p.pts[0], p.pts[n - 1] - p.pts[1]);
    if (len < 1e-6 && n === 4) return;
    ends.push({ x: p.pts[0], y: p.pts[1], pi, sys, layer: p.layer, h: p.h, dir: [p.pts[2] - p.pts[0], p.pts[3] - p.pts[1]] });
    ends.push({ x: p.pts[n - 2], y: p.pts[n - 1], pi, sys, layer: p.layer, h: p.h, dir: [p.pts[n - 4] - p.pts[n - 2], p.pts[n - 3] - p.pts[n - 1]] });
  });
  return ends;
}

export function bboxAround(points, pad) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of points) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  return [x0 - pad, y0 - pad, x1 + pad, y1 + pad];
}

export function unionBox(a, b) {
  if (!a) return b; if (!b) return a;
  return [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])];
}

/** Кластеризация точек (одиночная связь) с радиусом r. */
export function cluster(points, r) {
  const g = new Grid(r);
  points.forEach((p, i) => g.insertBox(i, p.x, p.y, p.x, p.y));
  const parent = points.map((_, i) => i);
  const find = (i) => (parent[i] === i ? i : (parent[i] = find(parent[i])));
  points.forEach((p, i) => {
    for (const j of g.near(p.x, p.y, r)) {
      if (j <= i) continue;
      const q = points[j];
      if (Math.hypot(p.x - q.x, p.y - q.y) <= r) parent[find(j)] = find(i);
    }
  });
  const groups = new Map();
  points.forEach((p, i) => {
    const k = find(i);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(p);
  });
  return [...groups.values()];
}
