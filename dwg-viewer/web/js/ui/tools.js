// Инструменты поверх чертежа: подсветка замечания, измерение длины/площади, пометки (redline), выбор объекта.
import { K_LINE, K_FILL, K_TEXT, distSeg, polygonArea } from '../scene.js';
import { Grid } from '../analyzer/geom.js';

const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

/** Пространственный индекс примитивов модели для выбора и привязки. */
export class PickIndex {
  constructor(prims, extents) {
    const span = Math.max(extents[2] - extents[0], extents[3] - extents[1]) || 1000;
    this.grid = new Grid(span / 200);
    this.prims = prims;
    for (const p of prims) this.grid.insertBox(p, p.bb[0], p.bb[1], p.bb[2], p.bb[3]);
  }

  /** Ближайший видимый примитив к точке (радиус в мировых единицах). */
  pick(x, y, r, hidden) {
    let best = null, bd = Infinity;
    for (const p of this.grid.near(x, y, r)) {
      if (hidden.has(p.layer)) continue;
      const bb = p.bb;
      if (x < bb[0] - r || x > bb[2] + r || y < bb[1] - r || y > bb[3] + r) continue;
      let d = Infinity;
      if (p.k === K_LINE) {
        const pts = p.pts;
        if (pts.length === 2) d = Math.hypot(pts[0] - x, pts[1] - y);
        for (let i = 2; i < pts.length; i += 2) d = Math.min(d, distSeg(x, y, pts[i - 2], pts[i - 1], pts[i], pts[i + 1]));
        if (p.closed && pts.length > 4) d = Math.min(d, distSeg(x, y, pts[pts.length - 2], pts[pts.length - 1], pts[0], pts[1]));
      } else if (p.k === K_TEXT || p.k === K_FILL) {
        d = x >= bb[0] && x <= bb[2] && y >= bb[1] && y <= bb[3] ? r * 0.5 : Infinity; // текст и заливка — по рамке
      }
      if (d < bd) { bd = d; best = p; }
    }
    return bd <= r ? best : null;
  }

  /** Привязка к ближайшей вершине или концу/середине отрезка. */
  snap(x, y, r, hidden) {
    let best = null, bd = r;
    for (const p of this.grid.near(x, y, r)) {
      if (p.k !== K_LINE || hidden.has(p.layer)) continue;
      const pts = p.pts;
      if (p.circle) {
        const cx = (p.bb[0] + p.bb[2]) / 2, cy = (p.bb[1] + p.bb[3]) / 2;
        const d = Math.hypot(cx - x, cy - y);
        if (d < bd) { bd = d; best = [cx, cy, 'центр']; }
        continue;
      }
      for (let i = 0; i < pts.length; i += 2) {
        const d = Math.hypot(pts[i] - x, pts[i + 1] - y);
        if (d < bd) { bd = d; best = [pts[i], pts[i + 1], 'вершина']; }
        if (i >= 2) {
          const mx = (pts[i] + pts[i - 2]) / 2, my = (pts[i + 1] + pts[i - 1]) / 2;
          const dm = Math.hypot(mx - x, my - y);
          if (dm < bd) { bd = dm; best = [mx, my, 'середина']; }
        }
      }
    }
    return best;
  }
}

/** Подсветка замечания: «облако» вокруг области и маркеры точек. */
export class IssueHighlight {
  constructor() { this.issue = null; }
  set(issue) { this.issue = issue; }
  draw(ctx, r) {
    const is = this.issue;
    if (!is || !is.bb) return;
    const col = { critical: css('--status-critical'), major: css('--status-major'), minor: css('--status-minor') }[is.severity] || css('--status-info');
    const [x0, y0] = r.toScreen(is.bb[0], is.bb[3]);
    const [x1, y1] = r.toScreen(is.bb[2], is.bb[1]);
    const w = Math.max(x1 - x0, 24), h = Math.max(y1 - y0, 24);
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    ctx.setTransform(r.dpr, 0, 0, r.dpr, 0, 0);
    ctx.strokeStyle = col;
    ctx.lineWidth = 3;
    revisionCloud(ctx, cx - w / 2 - 8, cy - h / 2 - 8, w + 16, h + 16);
    ctx.stroke();
    ctx.fillStyle = col;
    for (const p of is.points || []) {
      const [sx, sy] = r.toScreen(p[0], p[1]);
      ctx.beginPath(); ctx.arc(sx, sy, 12, 0, Math.PI * 2); ctx.lineWidth = 3; ctx.stroke();
      ctx.beginPath(); ctx.arc(sx, sy, 3, 0, Math.PI * 2); ctx.fill();
    }
    // номер замечания
    const label = `№${is.no}`;
    ctx.font = `600 14px ${css('--font-ui')}`;
    const tw = ctx.measureText(label).width + 16;
    const lx = cx - w / 2 - 8, ly = cy - h / 2 - 8 - 28;
    ctx.fillRect(lx, ly, tw, 24);
    ctx.fillStyle = '#10141a';
    ctx.fillText(label, lx + 8, ly + 17);
  }
}

/** Ревизионное облако по прямоугольнику (как REVCLOUD в AutoCAD). */
export function revisionCloud(ctx, x, y, w, h) {
  const arc = Math.max(10, Math.min(28, Math.min(w, h) / 4));
  const pts = [];
  const side = (ax, ay, bx, by) => {
    const L = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.round(L / arc));
    for (let i = 0; i < n; i++) pts.push([ax + (bx - ax) * i / n, ay + (by - ay) * i / n]);
  };
  side(x, y, x + w, y); side(x + w, y, x + w, y + h); side(x + w, y + h, x, y + h); side(x, y + h, x, y);
  ctx.beginPath();
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
    const rad = Math.hypot(b[0] - a[0], b[1] - a[1]) / 2;
    const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
    ctx.moveTo(a[0], a[1]);
    ctx.arc(mx, my, rad, ang + Math.PI, ang, false);
  }
}

/** Измерение: длина ломаной или площадь контура с привязкой к вершинам. */
export class MeasureTool {
  constructor(app) {
    this.app = app;
    this.mode = 'dist';
    this.pts = [];
    this.hoverPt = null;
    this.capture = false;
  }
  setMode(m) { this.mode = m; this.pts = []; this.app.redrawOverlay(); this.report(); }
  clear() { this.pts = []; this.app.redrawOverlay(); this.report(); }
  undo() { this.pts.pop(); this.app.redrawOverlay(); this.report(); }

  tap(sx, sy) {
    const r = this.app.r;
    const [wx, wy] = r.toWorld(sx, sy);
    const snap = this.app.pickIndex?.snap(wx, wy, 14 / r.view.zoom, r.hiddenLayers);
    this.pts.push(snap ? [snap[0], snap[1]] : [wx, wy]);
    this.app.redrawOverlay();
    this.report();
    if (snap) this.app.toast(`Привязка: ${snap[2]}`, 900);
  }

  hover(p) {
    if (!this.pts.length) return;
    this.hoverPt = this.app.r.toWorld(p[0], p[1]);
  }

  length() {
    let L = 0;
    for (let i = 1; i < this.pts.length; i++) L += Math.hypot(this.pts[i][0] - this.pts[i - 1][0], this.pts[i][1] - this.pts[i - 1][1]);
    return L;
  }

  report() {
    const u = this.app.unitMm;
    let text = '';
    if (this.mode === 'dist') {
      const L = this.length() * u;
      const last = this.pts.length > 1 ? Math.hypot(this.pts.at(-1)[0] - this.pts.at(-2)[0], this.pts.at(-1)[1] - this.pts.at(-2)[1]) * u : 0;
      text = this.pts.length < 2 ? 'Коснитесь начальной точки' : `L = ${fmtLen(L)}${this.pts.length > 2 ? ` (послед. ${fmtLen(last)})` : ''}`;
    } else {
      if (this.pts.length < 3) text = 'Отметьте ≥ 3 вершины контура';
      else {
        const flat = this.pts.flat();
        const A = Math.abs(polygonArea(flat)) * u * u / 1e6;
        const P = (this.length() + Math.hypot(this.pts[0][0] - this.pts.at(-1)[0], this.pts[0][1] - this.pts.at(-1)[1])) * u;
        text = `S = ${A.toFixed(2)} м² · P = ${fmtLen(P)}`;
      }
    }
    this.app.setToolValue(text);
  }

  draw(ctx, r) {
    if (!this.pts.length) return;
    ctx.setTransform(r.dpr, 0, 0, r.dpr, 0, 0);
    const col = css('--accent-400');
    ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 2;
    const sp = this.pts.map((p) => r.toScreen(p[0], p[1]));
    ctx.beginPath();
    sp.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
    if (this.mode === 'area' && sp.length > 2) { ctx.closePath(); ctx.globalAlpha = 0.15; ctx.fill(); ctx.globalAlpha = 1; }
    ctx.stroke();
    for (const p of sp) { ctx.beginPath(); ctx.arc(p[0], p[1], 5, 0, Math.PI * 2); ctx.fill(); }
    // подписи длин сегментов
    ctx.font = `600 13px ${css('--font-mono')}`;
    for (let i = 1; i < sp.length; i++) {
      const L = Math.hypot(this.pts[i][0] - this.pts[i - 1][0], this.pts[i][1] - this.pts[i - 1][1]) * this.app.unitMm;
      const mx = (sp[i][0] + sp[i - 1][0]) / 2, my = (sp[i][1] + sp[i - 1][1]) / 2;
      const t = fmtLen(L), w = ctx.measureText(t).width + 8;
      ctx.fillStyle = 'rgba(16,20,26,.85)'; ctx.fillRect(mx - w / 2, my - 18, w, 18);
      ctx.fillStyle = col; ctx.fillText(t, mx - w / 2 + 4, my - 5);
    }
  }
}

export function fmtLen(mm) {
  if (mm >= 1000) return `${(mm / 1000).toFixed(mm >= 100000 ? 1 : 3)} м`;
  return `${Math.round(mm)} мм`;
}

/** Пометки от руки в мировых координатах (сохраняются для файла, попадают в PDF). */
export class MarkupTool {
  constructor(app) {
    this.app = app;
    this.strokes = [];
    this.cur = null;
    this.capture = true;
    this.color = '#ff3b30';
  }
  down(p) {
    this.cur = { color: this.color, w: 3, pts: [this.app.r.toWorld(p[0], p[1])] };
    this.strokes.push(this.cur);
    return true;
  }
  move(p) {
    if (!this.cur) return;
    this.cur.pts.push(this.app.r.toWorld(p[0], p[1]));
    this.app.redrawOverlay();
  }
  up() {
    if (this.cur && this.cur.pts.length < 2) this.strokes.pop();
    this.cur = null;
    this.app.saveMarkup();
    this.app.redrawOverlay();
  }
  undo() { this.strokes.pop(); this.app.saveMarkup(); this.app.redrawOverlay(); }
  clear() { this.strokes = []; this.app.saveMarkup(); this.app.redrawOverlay(); }
}

/** Слой пометок: рисуется всегда, даже когда инструмент выключен. */
export class MarkupLayer {
  constructor(tool) { this.tool = tool; }
  draw(ctx, r) {
    ctx.setTransform(r.dpr, 0, 0, r.dpr, 0, 0);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const s of this.tool.strokes) {
      ctx.strokeStyle = s.color; ctx.lineWidth = s.w;
      ctx.beginPath();
      s.pts.forEach((p, i) => { const [x, y] = r.toScreen(p[0], p[1]); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
      ctx.stroke();
    }
  }
}

/** Подсветка выбранного объекта. */
export class SelectionHighlight {
  constructor() { this.prim = null; }
  draw(ctx, r) {
    const p = this.prim;
    if (!p) return;
    ctx.setTransform(r.dpr, 0, 0, r.dpr, 0, 0);
    ctx.strokeStyle = css('--accent-400'); ctx.lineWidth = 4; ctx.globalAlpha = 0.85;
    if (p.k === K_LINE) {
      ctx.beginPath();
      for (let i = 0; i < p.pts.length; i += 2) { const [x, y] = r.toScreen(p.pts[i], p.pts[i + 1]); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      if (p.closed) ctx.closePath();
      ctx.stroke();
    } else {
      const [x0, y0] = r.toScreen(p.bb[0], p.bb[3]); const [x1, y1] = r.toScreen(p.bb[2], p.bb[1]);
      ctx.strokeRect(x0 - 3, y0 - 3, x1 - x0 + 6, y1 - y0 + 6);
    }
    ctx.globalAlpha = 1;
  }
}
