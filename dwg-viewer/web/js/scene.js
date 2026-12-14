// Преобразование базы DWG (формат @mlightcad/libredwg-web) в плоский список
// примитивов в мировых координатах: полилинии, заливки, тексты.
// Блоки раскрываются рекурсивно, дуги/сплайны аппроксимируются ломаными.
// Модуль чистый (без DOM): используется и в браузере, и в Node (анализатор, тесты).

import { aciToRgb, FOREGROUND } from './colors.js';
import { fontKind, decodeText, decodeMText } from './text.js';

export const K_LINE = 0;
export const K_FILL = 1;
export const K_TEXT = 2;

/** Специальный цвет: заливка цветом фона (WIPEOUT). */
export const BACKGROUND = -1;

// Индексы весов линий DWG → сотые доли мм.
const LW_TABLE = [0, 5, 9, 13, 15, 18, 20, 25, 30, 35, 40, 50, 53, 60, 70, 80, 90, 100, 106, 120, 140, 158, 200, 211];
const LW_BYLAYER = -1, LW_BYBLOCK = -2, LW_DEFAULT = -3;

function lwFromRaw(v) {
  if (v === undefined || v === null) return LW_BYLAYER;
  if (v < 0) return v; // уже в формате DXF
  if (v <= 23) return LW_TABLE[v];
  if (v === 29) return LW_BYLAYER;
  if (v === 30) return LW_BYBLOCK;
  if (v === 31) return LW_DEFAULT;
  return v > 31 ? v : LW_DEFAULT;
}

// ---- аффинные матрицы [a, b, c, d, e, f]: x' = a·x + c·y + e, y' = b·x + d·y + f
export const IDENTITY = [1, 0, 0, 1, 0, 0];
export function mul(m, n) {
  return [
    m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1],
    m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3],
    m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5],
  ];
}
export function translate(x, y) { return [1, 0, 0, 1, x, y]; }
export function rotate(a) { const c = Math.cos(a), s = Math.sin(a); return [c, s, -s, c, 0, 0]; }
export function scale(sx, sy) { return [sx, 0, 0, sy, 0, 0]; }
export function apply(m, x, y) { return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]; }
export function invert(m) {
  const det = m[0] * m[3] - m[1] * m[2];
  const a = m[3] / det, b = -m[1] / det, c = -m[2] / det, d = m[0] / det;
  return [a, b, c, d, -(a * m[4] + c * m[5]), -(b * m[4] + d * m[5])];
}

function ocsMirror(ext) {
  return ext && typeof ext.z === 'number' && ext.z < -1e-9;
}

function arcSegments(sweep, r, m) {
  const sc = Math.hypot(m[0], m[1]) * r;
  const base = sc < 1e-6 ? 4 : Math.ceil(Math.abs(sweep) / (2 * Math.PI) * 72);
  return Math.max(4, Math.min(180, base));
}

function arcPoints(cx, cy, r, a0, a1, m, out) {
  let sweep = a1 - a0;
  while (sweep <= 0) sweep += 2 * Math.PI;
  const n = arcSegments(sweep, r, m);
  for (let i = 0; i <= n; i++) {
    const a = a0 + (sweep * i) / n;
    out.push(cx + r * Math.cos(a), cy + r * Math.sin(a));
  }
}

/** Точки сегмента полилинии с выпуклостью (bulge) без начальной точки. */
function bulgePoints(x0, y0, x1, y1, bulge, m, out) {
  if (!bulge || Math.abs(bulge) < 1e-9) { out.push(x1, y1); return; }
  const theta = 4 * Math.atan(bulge);
  const dx = x1 - x0, dy = y1 - y0;
  const chord = Math.hypot(dx, dy);
  if (chord < 1e-12) { out.push(x1, y1); return; }
  const r = chord / (2 * Math.sin(theta / 2));
  const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
  const h = r * Math.cos(theta / 2);
  // центр слева от хорды при положительном bulge
  const nx = -dy / chord, ny = dx / chord;
  const cx = mx + nx * h, cy = my + ny * h;
  const a0 = Math.atan2(y0 - cy, x0 - cx);
  const n = arcSegments(Math.abs(theta), Math.abs(r), m);
  for (let i = 1; i <= n; i++) {
    const a = a0 + (theta * i) / n;
    out.push(cx + Math.abs(r) * Math.cos(a), cy + Math.abs(r) * Math.sin(a));
  }
}

/** B-сплайн (NURBS) по алгоритму де Бура. */
function nurbsPoints(degree, knots, ctrl, weights, segments) {
  const n = ctrl.length;
  if (n < 2 || !knots || knots.length < n + degree + 1) return ctrl.flatMap((p) => [p.x, p.y]);
  const lo = knots[degree], hi = knots[n];
  const out = [];
  for (let s = 0; s <= segments; s++) {
    let t = lo + ((hi - lo) * s) / segments;
    if (s === segments) t = hi - 1e-10;
    let k = degree;
    while (k < n - 1 && t >= knots[k + 1]) k++;
    const d = [];
    for (let j = 0; j <= degree; j++) {
      const p = ctrl[k - degree + j];
      const w = weights?.[k - degree + j] ?? 1;
      d.push([p.x * w, p.y * w, w]);
    }
    for (let r = 1; r <= degree; r++) {
      for (let j = degree; j >= r; j--) {
        const i = k - degree + j;
        const den = knots[i + degree - r + 1] - knots[i];
        const a = den === 0 ? 0 : (t - knots[i]) / den;
        d[j] = [0, 1, 2].map((q) => (1 - a) * d[j - 1][q] + a * d[j][q]);
      }
    }
    const [x, y, w] = d[degree];
    out.push(x / w, y / w);
  }
  return out;
}

function bboxOf(pts) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < pts.length; i += 2) {
    const x = pts[i], y = pts[i + 1];
    if (x < x0) x0 = x; if (x > x1) x1 = x;
    if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  return [x0, y0, x1, y1];
}

function finite(pts) {
  for (let i = 0; i < pts.length; i++) if (!Number.isFinite(pts[i])) return false;
  return true;
}

export class SceneBuilder {
  constructor(db) {
    this.db = db;
    const h = db.header || {};
    this.ltscale = h.LTSCALE || 1;
    this.dimasz = (h.DIMASZ || 2.5) * (h.DIMSCALE || 1);
    this.layers = new Map();
    this.layerByHandle = new Map();
    for (const l of db.tables?.LAYER?.entries || []) {
      const aci = Math.abs(l.colorIndex ?? 7);
      const info = {
        name: l.name,
        aci,
        color: aciToRgb(aci || 7),
        ltype: (l.lineType || 'Continuous').toUpperCase(),
        lw: lwFromRaw(l.lineweight),
        off: !!l.off || (l.colorIndex ?? 0) < 0,
        frozen: !!l.frozen,
        locked: !!l.locked,
        plot: l.plotFlag !== 0,
        count: 0,
      };
      if (info.lw === LW_BYLAYER || info.lw === LW_BYBLOCK) info.lw = LW_DEFAULT;
      this.layers.set(l.name, info);
      if (l.handle) this.layerByHandle.set(l.handle, l.name);
    }
    if (!this.layers.has('0')) this.layers.set('0', { name: '0', aci: 7, color: FOREGROUND, ltype: 'CONTINUOUS', lw: LW_DEFAULT, off: false, frozen: false, count: 0 });
    this.ltypes = new Map();
    for (const t of db.tables?.LTYPE?.entries || []) {
      const pat = (t.pattern || []).map((p) => p.elementLength).filter((v) => Number.isFinite(v));
      this.ltypes.set(String(t.name).toUpperCase(), pat.length >= 2 ? pat : null);
    }
    this.styles = new Map();
    for (const s of db.tables?.STYLE?.entries || []) {
      this.styles.set(String(s.name).toUpperCase(), { font: s.font || '', kind: fontKind(s.font), bold: /bd|bold/i.test(s.font || '') });
    }
    this.blocks = new Map();
    for (const b of db.tables?.BLOCK_RECORD?.entries || []) this.blocks.set(b.name, b);
    this.modelHandle = (db.tables?.BLOCK_RECORD?.entries || []).find((b) => /^\*model_space$/i.test(b.name))?.handle;
    this.warnings = new Set();
  }

  /** Список листов: Model + листы бумаги. */
  layouts() {
    const out = [{ name: 'Model', handle: this.modelHandle, paper: false, tab: 0 }];
    for (const l of this.db.objects?.LAYOUT || []) {
      if (/^model$/i.test(l.layoutName)) continue;
      const block = (this.db.tables?.BLOCK_RECORD?.entries || []).find((b) => b.handle === l.paperSpaceTableId);
      const count = block ? this.db.entities.filter((e) => e.ownerBlockRecordSoftId === block.handle).length : 0;
      out.push({ name: l.layoutName, handle: l.paperSpaceTableId, paper: true, tab: l.tabOrder, layout: l, count });
    }
    return out.sort((a, b) => a.tab - b.tab);
  }

  /** Примитивы пространства (модели или листа) по handle записи блока. */
  buildSpace(spaceHandle) {
    const prims = [];
    const ctx = { m: IDENTITY, layer: null, color: null, lw: LW_DEFAULT, ltype: null, depth: 0, src: null, ent: null, block: null };
    for (const e of this.db.entities) {
      if (e.ownerBlockRecordSoftId !== spaceHandle) continue;
      if (e.type === 'ATTRIB') continue;
      try {
        this.emit(e, { ...ctx, src: e.handle, ent: e.type }, prims);
      } catch (err) {
        this.warnings.add(`${e.type}: ${err.message}`);
      }
    }
    return prims;
  }

  buildModel() { return this.buildSpace(this.modelHandle); }

  /** Лист: примитивы бумаги + видовые экраны с преобразованием модели. */
  buildLayout(layoutName, modelPrims) {
    const lay = this.layouts().find((l) => l.name === layoutName);
    if (!lay || !lay.paper) return null;
    const paper = this.buildSpace(lay.handle);
    const viewports = [];
    for (const e of this.db.entities) {
      if (e.type !== 'VIEWPORT' || e.ownerBlockRecordSoftId !== lay.handle) continue;
      if (e.viewportId === 1 || !(e.viewHeight > 0) || !(e.height > 0)) continue;
      if ((e.statusBitFlags || e.status || 0) & 131072) continue;
      const k = e.height / e.viewHeight;
      const tx = (e.targetPoint?.x || 0) + (e.displayCenter?.x || 0);
      const ty = (e.targetPoint?.y || 0) + (e.displayCenter?.y || 0);
      let m = mul(translate(e.viewportCenter.x, e.viewportCenter.y), mul(scale(k, k), translate(-tx, -ty)));
      if (e.viewTwistAngle) m = mul(translate(e.viewportCenter.x, e.viewportCenter.y), mul(rotate(e.viewTwistAngle), mul(scale(k, k), translate(-tx, -ty))));
      const frozen = new Set((e.frozenLayerIds || []).map((hd) => this.layerByHandle.get(hd)).filter(Boolean));
      viewports.push({
        m,
        scale: k,
        clip: [e.viewportCenter.x - e.width / 2, e.viewportCenter.y - e.height / 2, e.viewportCenter.x + e.width / 2, e.viewportCenter.y + e.height / 2],
        frozen,
        prims: modelPrims,
      });
    }
    const L = lay.layout || {};
    const ps = L.plotSettings || {};
    let paperRect = null;
    if (L.minLimit && L.maxLimit && L.maxLimit.x > L.minLimit.x) paperRect = [L.minLimit.x, L.minLimit.y, L.maxLimit.x, L.maxLimit.y];
    return { name: layoutName, paper, viewports, paperRect, plot: ps };
  }

  // ---- разрешение свойств
  effLayer(e, ctx) {
    return e.layer === '0' && ctx.layer ? ctx.layer : e.layer || '0';
  }

  effColor(e, ctx, layerName) {
    const ci = e.colorIndex;
    if (typeof e.color === 'number' && e.color >= 0 && ci !== 256 && ci !== 0 && (ci === undefined || ci > 256)) return e.color & 0xffffff;
    if (ci === 256 || ci === undefined || ci === null) {
      const li = this.layers.get(layerName);
      return li ? li.color : FOREGROUND;
    }
    if (ci === 0) return ctx.color ?? FOREGROUND;
    return aciToRgb(Math.abs(ci));
  }

  effLw(e, ctx, layerName) {
    const v = lwFromRaw(e.lineweight);
    if (v === LW_BYLAYER) return this.layers.get(layerName)?.lw ?? LW_DEFAULT;
    if (v === LW_BYBLOCK) return ctx.lw ?? LW_DEFAULT;
    return v;
  }

  effLtype(e, ctx, layerName) {
    const lt = String(e.lineType || 'BYLAYER').toUpperCase();
    let name = lt;
    if (lt === 'BYLAYER' || lt === '') name = this.layers.get(layerName)?.ltype || 'CONTINUOUS';
    else if (lt === 'BYBLOCK') name = ctx.ltype || 'CONTINUOUS';
    return name;
  }

  base(e, ctx) {
    const layer = this.effLayer(e, ctx);
    const li = this.layers.get(layer);
    if (li) li.count++;
    const ltName = this.effLtype(e, ctx, layer);
    const pat = this.ltypes.get(ltName);
    const sx = Math.hypot(ctx.m[0], ctx.m[1]);
    return {
      layer,
      color: this.effColor(e, ctx, layer),
      lw: this.effLw(e, ctx, layer),
      dash: pat ? pat.map((v) => v * this.ltscale * (e.lineTypeScale || 1) * sx) : null,
      ltName,
      h: ctx.src,
      et: ctx.ent,
      blk: ctx.block,
    };
  }

  pushLine(pts, closed, e, ctx, out, extra) {
    if (pts.length < 4 || !finite(pts)) return;
    const m = ctx.m;
    const w = new Float64Array(pts.length);
    for (let i = 0; i < pts.length; i += 2) {
      w[i] = m[0] * pts[i] + m[2] * pts[i + 1] + m[4];
      w[i + 1] = m[1] * pts[i] + m[3] * pts[i + 1] + m[5];
    }
    out.push({ k: K_LINE, pts: w, closed, bb: bboxOf(w), ...this.base(e, ctx), ...extra });
  }

  pushFill(rings, e, ctx, out, extra) {
    const m = ctx.m;
    const wr = [];
    let all = [];
    for (const r of rings) {
      if (r.length < 6 || !finite(r)) continue;
      const w = new Float64Array(r.length);
      for (let i = 0; i < r.length; i += 2) {
        w[i] = m[0] * r[i] + m[2] * r[i + 1] + m[4];
        w[i + 1] = m[1] * r[i] + m[3] * r[i + 1] + m[5];
      }
      wr.push(w);
      all = all.concat(Array.from(bboxOf(w)));
    }
    if (!wr.length) return;
    const bb = bboxOf(all);
    out.push({ k: K_FILL, rings: wr, bb, ...this.base(e, ctx), ...extra });
  }

  pushText(str, x, y, height, rot, wf, ha, va, styleName, e, ctx, out, opts = {}) {
    const lines = Array.isArray(str) ? str : [str];
    if (!lines.some((l) => l && l.trim())) return;
    const m = ctx.m;
    const [wx, wy] = apply(m, x, y);
    const sx = Math.hypot(m[0], m[1]);
    const sy = Math.hypot(m[2], m[3]);
    const det = m[0] * m[3] - m[1] * m[2];
    const ang = Math.atan2(m[1], m[0]);
    const h = height * sy;
    if (!(h > 0) || !Number.isFinite(wx) || !Number.isFinite(wy)) return;
    const st = this.styles.get(String(styleName || 'STANDARD').toUpperCase());
    const rotW = rot + ang;
    const ww = wf * (sy ? sx / sy : 1);
    // габарит: ширина ≈ 0.6·h на символ
    const maxLen = Math.max(...lines.map((l) => l.length));
    const lineGap = opts.lineGap || 1.6;
    const tw = maxLen * h * 0.6 * ww;
    const th = h * (1 + (lines.length - 1) * lineGap);
    const c = Math.cos(rotW), s = Math.sin(rotW);
    const ox = ha === 1 ? -tw / 2 : ha === 2 ? -tw : 0;
    const oy = va === 3 ? -h : va === 2 ? -h / 2 : 0;
    const corners = [[ox, oy + h], [ox + tw, oy + h], [ox + tw, oy - th + h], [ox, oy - th + h]];
    const cpts = [];
    for (const [u, v] of corners) cpts.push(wx + u * c - v * s, wy + u * s + v * c);
    out.push({
      k: K_TEXT, x: wx, y: wy, hgt: h, rot: rotW, wf: ww, lines, str: lines.join(' ').trim(), ha, va,
      bold: !!st?.bold, mirror: det < 0, lineGap, bb: bboxOf(cpts), style: styleName || '', ...this.base(e, ctx),
    });
  }

  textKind(styleName) {
    return this.styles.get(String(styleName || 'STANDARD').toUpperCase())?.kind || 'plain';
  }

  emit(e, ctx, out) {
    if (e.isVisible === false) return;
    const mir = ocsMirror(e.extrusionDirection);
    const lctx = mir ? { ...ctx, m: mul(ctx.m, [-1, 0, 0, 1, 0, 0]) } : ctx;
    switch (e.type) {
      case 'LINE':
        this.pushLine([e.startPoint.x, e.startPoint.y, e.endPoint.x, e.endPoint.y], false, e, ctx, out);
        break;
      case 'LWPOLYLINE':
      case 'POLYLINE2D': {
        const v = e.vertices || [];
        if (!v.length) break;
        const closed = !!(e.flag & 1) || !!e.closed;
        const pts = [v[0].x, v[0].y];
        for (let i = 1; i < v.length; i++) bulgePoints(v[i - 1].x, v[i - 1].y, v[i].x, v[i].y, v[i - 1].bulge, lctx.m, pts);
        if (closed && v.length > 2) bulgePoints(v[v.length - 1].x, v[v.length - 1].y, v[0].x, v[0].y, v[v.length - 1].bulge, lctx.m, pts);
        const sxw = Math.hypot(lctx.m[0], lctx.m[1]);
        const width = (e.constantWidth || e.startWidth || 0) * sxw;
        this.pushLine(pts, false, e, lctx, out, width > 0 ? { ww: width } : undefined);
        break;
      }
      case 'POLYLINE3D': {
        const v = e.vertices || [];
        const pts = v.flatMap((p) => [p.x, p.y]);
        if (e.flag & 1 && v.length > 2) pts.push(v[0].x, v[0].y);
        this.pushLine(pts, false, e, ctx, out);
        break;
      }
      case 'CIRCLE': {
        const pts = [];
        arcPoints(e.center.x, e.center.y, e.radius, 0, 2 * Math.PI, lctx.m, pts);
        this.pushLine(pts, true, e, lctx, out, { circle: { r: e.radius * Math.hypot(lctx.m[0], lctx.m[1]) } });
        break;
      }
      case 'ARC': {
        const pts = [];
        arcPoints(e.center.x, e.center.y, e.radius, e.startAngle, e.endAngle, lctx.m, pts);
        this.pushLine(pts, false, e, lctx, out);
        break;
      }
      case 'ELLIPSE': {
        const c = e.center, mj = e.majorAxisEndPoint;
        const a = Math.hypot(mj.x, mj.y), b = a * (e.axisRatio || 1);
        const rot = Math.atan2(mj.y, mj.x);
        let t0 = e.startAngle ?? 0, t1 = e.endAngle ?? 2 * Math.PI;
        let sweep = t1 - t0; while (sweep <= 0) sweep += 2 * Math.PI;
        const n = arcSegments(sweep, a, ctx.m);
        const pts = [];
        const cr = Math.cos(rot), sr = Math.sin(rot);
        for (let i = 0; i <= n; i++) {
          const t = t0 + (sweep * i) / n;
          const x = a * Math.cos(t), y = b * Math.sin(t);
          pts.push(c.x + x * cr - y * sr, c.y + x * sr + y * cr);
        }
        this.pushLine(pts, false, e, mir ? lctx : ctx, out);
        break;
      }
      case 'SPLINE': {
        let pts;
        if (e.controlPoints?.length >= 2 && e.knots?.length) {
          pts = nurbsPoints(e.degree || 3, e.knots, e.controlPoints, e.weights?.length ? e.weights : null, Math.min(400, e.controlPoints.length * 12));
        } else pts = (e.fitPoints || []).flatMap((p) => [p.x, p.y]);
        this.pushLine(pts, false, e, ctx, out);
        break;
      }
      case 'SOLID':
      case 'TRACE': {
        const p = [e.corner1, e.corner2, e.corner4 || e.corner3, e.corner3].filter(Boolean);
        this.pushFill([p.flatMap((q) => [q.x, q.y])], e, lctx, out);
        break;
      }
      case '3DFACE': {
        const p = [e.corner1, e.corner2, e.corner3, e.corner4 || e.corner3].filter(Boolean);
        const pts = p.flatMap((q) => [q.x, q.y]); pts.push(p[0].x, p[0].y);
        this.pushLine(pts, true, e, ctx, out);
        break;
      }
      case 'WIPEOUT': {
        const bp = e.boundary || e.clippingBoundary || [];
        if (bp.length >= 3) {
          const r = bp.flatMap((q) => [q.x, q.y]);
          this.pushFill([r], e, ctx, out, { color: BACKGROUND, wipe: true });
        }
        break;
      }
      case 'HATCH':
        this.emitHatch(e, lctx, out);
        break;
      case 'POINT': {
        const p = e.position; const d = 0.5;
        this.pushLine([p.x - d, p.y, p.x + d, p.y], false, e, ctx, out, { point: true });
        break;
      }
      case 'TEXT':
      case 'ATTRIB':
      case 'ATTDEF': {
        if (e.type === 'ATTDEF' && ctx.depth > 0) break;
        const t = e.type === 'TEXT' ? e : e.text || e;
        if (e.type !== 'TEXT' && (e.flags & 1)) break; // невидимый атрибут
        const raw = e.type === 'ATTDEF' && !(t.text) ? e.tag : t.text;
        const kind = this.textKind(t.styleName);
        const str = decodeText(raw, kind);
        const useAlign = (t.halign || 0) !== 0 || (t.valign || 0) !== 0;
        let p = useAlign && t.endPoint && (t.endPoint.x !== 0 || t.endPoint.y !== 0) ? t.endPoint : t.startPoint;
        let ha = t.halign || 0;
        let va = t.valign || 0;
        if (ha === 3 || ha === 5) { p = t.startPoint; ha = 0; }
        if (ha === 4) { ha = 1; va = 2; }
        const tctx = ocsMirror(t.extrusionDirection) ? lctx : ctx;
        this.pushText(str, p.x, p.y, t.textHeight || 1, t.rotation || 0, t.xScale || 1, ha, va, t.styleName, e, tctx, out, { tag: e.tag });
        break;
      }
      case 'MTEXT': {
        const kind = this.textKind(e.styleName);
        const lines = this.wrapMText(decodeMText(e.text, kind), e);
        const ap = e.attachmentPoint || 1;
        const ha = (ap - 1) % 3;
        const row = Math.floor((ap - 1) / 3); // 0 верх, 1 середина, 2 низ
        const h = e.textHeight || 1;
        const gap = 1.667 * (e.lineSpacing || 1);
        const total = h + (lines.length - 1) * h * gap;
        // переводим привязку MTEXT в базовую линию первой строки
        let dy = 0;
        if (row === 0) dy = -h; else if (row === 1) dy = total / 2 - h; else dy = total - h;
        let rot = e.rotation || 0;
        if (e.direction && (e.direction.x || e.direction.y)) rot = Math.atan2(e.direction.y, e.direction.x);
        const ip = e.insertionPoint;
        const x = ip.x - dy * Math.sin(rot), y = ip.y + dy * Math.cos(rot);
        this.pushText(lines, x, y, h, rot, 1, ha, 0, e.styleName, e, ocsMirror(e.extrusionDirection) ? lctx : ctx, out, { lineGap: gap });
        break;
      }
      case 'INSERT':
        this.emitInsert(e, ctx, out);
        break;
      case 'DIMENSION': {
        const blk = this.blocks.get(e.name);
        if (blk?.entities?.length && ctx.depth < 12) {
          const layer = this.effLayer(e, ctx);
          const sub = { ...ctx, layer, color: this.effColor(e, ctx, layer), lw: this.effLw(e, ctx, layer), depth: ctx.depth + 1, block: ctx.block || e.name };
          for (const c of blk.entities) this.emit(c, sub, out);
        } else if (e.textPoint && Number.isFinite(e.measurement)) {
          const txt = e.text && e.text !== '<>' ? decodeText(e.text) : String(Math.round(e.measurement * 100) / 100);
          this.pushText(txt, e.textPoint.x, e.textPoint.y, this.dimasz, e.textRotation || 0, 1, 1, 2, '', e, ctx, out);
        }
        break;
      }
      case 'LEADER': {
        const v = e.vertices || [];
        if (v.length < 2) break;
        this.pushLine(v.flatMap((p) => [p.x, p.y]), false, e, ctx, out);
        if (e.isArrowheadEnabled !== false) {
          const [p0, p1] = v;
          const L = Math.hypot(p1.x - p0.x, p1.y - p0.y) || 1;
          const ux = (p1.x - p0.x) / L, uy = (p1.y - p0.y) / L;
          const a = Math.min(this.dimasz, L / 3), w = a / 6;
          const bx = p0.x + ux * a, by = p0.y + uy * a;
          this.pushFill([[p0.x, p0.y, bx - uy * w, by + ux * w, bx + uy * w, by - ux * w]], e, ctx, out);
        }
        break;
      }
      case 'VIEWPORT': {
        if (e.viewportId === 1) break;
        const c = e.viewportCenter, w = e.width / 2, h = e.height / 2;
        this.pushLine([c.x - w, c.y - h, c.x + w, c.y - h, c.x + w, c.y + h, c.x - w, c.y + h, c.x - w, c.y - h], true, e, ctx, out, { vpFrame: true });
        break;
      }
      case 'IMAGE':
      case 'OLE2FRAME': {
        const p = e.position || e.insertionPoint;
        if (!p || !e.uPixel) break;
        break;
      }
      case 'MLINE': {
        const v = e.vertices || [];
        this.pushLine(v.flatMap((p) => [p.vertex?.x ?? p.x, p.vertex?.y ?? p.y]), false, e, ctx, out);
        break;
      }
      default:
        break;
    }
  }

  wrapMText(lines, e) {
    const width = e.rectWidth || 0;
    const h = e.textHeight || 1;
    if (!(width > 0)) return lines;
    const maxChars = Math.max(4, Math.floor(width / (h * 0.6)));
    const out = [];
    for (const line of lines) {
      if (line.length <= maxChars) { out.push(line); continue; }
      let cur = '';
      for (const word of line.split(/(\s+)/)) {
        if ((cur + word).length > maxChars && cur.trim()) { out.push(cur.trimEnd()); cur = word.trimStart(); }
        else cur += word;
      }
      if (cur) out.push(cur);
    }
    return out;
  }

  emitHatch(e, ctx, out) {
    const rings = [];
    for (const p of e.boundaryPaths || []) {
      const r = [];
      if (p.vertices) {
        const v = p.vertices;
        if (!v.length) continue;
        r.push(v[0].x, v[0].y);
        for (let i = 1; i < v.length; i++) bulgePoints(v[i - 1].x, v[i - 1].y, v[i].x, v[i].y, v[i - 1].bulge, ctx.m, r);
        if (v.length > 2) bulgePoints(v[v.length - 1].x, v[v.length - 1].y, v[0].x, v[0].y, v[v.length - 1].bulge, ctx.m, r);
      } else {
        for (const ed of p.edges || []) {
          if (ed.type === 1) {
            if (!r.length) r.push(ed.start.x, ed.start.y);
            r.push(ed.end.x, ed.end.y);
          } else if (ed.type === 2) {
            const tmp = [];
            let a0 = ed.startAngle, a1 = ed.endAngle;
            if (ed.isCCW === 0 || ed.isCCW === false) {
              // по часовой: углы заданы зеркально
              // по часовой стрелке: дуга CCW от −end до −start, обход в обратном порядке
              const pts = [];
              arcPoints(ed.center.x, ed.center.y, ed.radius, -a1, -a0, ctx.m, pts);
              for (let i = pts.length - 2; i >= 0; i -= 2) tmp.push(pts[i], pts[i + 1]);
            } else arcPoints(ed.center.x, ed.center.y, ed.radius, a0, a1, ctx.m, tmp);
            r.push(...tmp);
          } else if (ed.type === 3) {
            const mj = ed.end; const a = Math.hypot(mj.x, mj.y); const b = a * ed.lengthOfMinorAxis;
            const rot = Math.atan2(mj.y, mj.x);
            let t0 = ed.startAngle, t1 = ed.endAngle; let sw = t1 - t0; while (sw <= 0) sw += 2 * Math.PI;
            const ccw = !(ed.isCCW === 0 || ed.isCCW === false);
            const n = 36;
            for (let i = 0; i <= n; i++) {
              const t = ccw ? t0 + (sw * i) / n : -(t0 + (sw * i) / n);
              const x = a * Math.cos(t), y = b * Math.sin(t);
              r.push(ed.center.x + x * Math.cos(rot) - y * Math.sin(rot), ed.center.y + x * Math.sin(rot) + y * Math.cos(rot));
            }
          } else if (ed.type === 4) {
            const pts = ed.controlPoints?.length ? nurbsPoints(ed.degree || 3, ed.knots, ed.controlPoints, ed.controlPoints.map((c) => c.weight ?? 1), 48) : (ed.fitDatum || []).flatMap((q) => [q.x, q.y]);
            r.push(...pts);
          }
        }
      }
      if (r.length >= 6) rings.push(r);
    }
    if (!rings.length) return;
    const solid = e.solidFill === 1 || /^solid$/i.test(e.patternName || '');
    if (solid) this.pushFill(rings, e, ctx, out, { hatch: 'solid' });
    else {
      this.pushFill(rings, e, ctx, out, { hatch: e.patternName || 'pattern', alpha: 0.18 });
      for (const r of rings) this.pushLine([...r, r[0], r[1]], true, e, ctx, out, { hatchEdge: true });
    }
  }

  emitInsert(e, ctx, out) {
    if (ctx.depth > 16) return;
    const blk = this.blocks.get(e.name);
    const layer = this.effLayer(e, ctx);
    const color = this.effColor(e, ctx, layer);
    const lw = this.effLw(e, ctx, layer);
    const ltype = this.effLtype(e, ctx, layer);
    if (blk?.entities?.length) {
      const bp = blk.basePoint || { x: 0, y: 0 };
      const ip = e.insertionPoint;
      const sx = e.xScale || 1, sy = e.yScale || 1;
      const mirror = ocsMirror(e.extrusionDirection);
      const cols = Math.max(1, e.columnCount || 1), rows = Math.max(1, e.rowCount || 1);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          let m = mul(translate(ip.x, ip.y), mul(rotate(e.rotation || 0), mul(translate(c * (e.columnSpacing || 0), r * (e.rowSpacing || 0)), mul(scale(sx, sy), translate(-bp.x, -bp.y)))));
          if (mirror) m = mul([-1, 0, 0, 1, 0, 0], m);
          const sub = { m: mul(ctx.m, m), layer, color, lw, ltype, depth: ctx.depth + 1, src: ctx.src, ent: ctx.ent, block: ctx.block || e.name };
          for (const c2 of blk.entities) {
            try { this.emit(c2, sub, out); } catch (err) { this.warnings.add(`${c2.type} в блоке ${e.name}: ${err.message}`); }
          }
        }
      }
    }
    for (const a of e.attribs || []) {
      try { this.emit(a, { ...ctx, layer: ctx.layer }, out); } catch { /* пропуск битого атрибута */ }
    }
  }
}

export function sceneExtents(prims, robust = true) {
  if (!prims.length) return [0, 0, 100, 100];
  if (!robust) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const p of prims) { x0 = Math.min(x0, p.bb[0]); y0 = Math.min(y0, p.bb[1]); x1 = Math.max(x1, p.bb[2]); y1 = Math.max(y1, p.bb[3]); }
    return [x0, y0, x1, y1];
  }
  // Отбрасываем 0.2% крайних объектов: одиночные «улетевшие» объекты не должны ломать «показать всё».
  const xs = [], ys = [];
  for (const p of prims) { xs.push((p.bb[0] + p.bb[2]) / 2); ys.push((p.bb[1] + p.bb[3]) / 2); }
  xs.sort((a, b) => a - b); ys.sort((a, b) => a - b);
  const q = (arr, t) => arr[Math.min(arr.length - 1, Math.max(0, Math.floor(t * (arr.length - 1))))];
  const lo = 0.002, hi = 0.998;
  let x0 = q(xs, lo), x1 = q(xs, hi), y0 = q(ys, lo), y1 = q(ys, hi);
  const dx = (x1 - x0) * 0.03 || 1, dy = (y1 - y0) * 0.03 || 1;
  return [x0 - dx, y0 - dy, x1 + dx, y1 + dy];
}

/** Расстояние от точки до отрезка. */
export function distSeg(px, py, x0, y0, x1, y1) {
  const dx = x1 - x0, dy = y1 - y0;
  const L = dx * dx + dy * dy;
  let t = L ? ((px - x0) * dx + (py - y0) * dy) / L : 0;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (x0 + t * dx), py - (y0 + t * dy));
}

export function primLength(p) {
  if (p.k !== K_LINE) return 0;
  let L = 0;
  for (let i = 2; i < p.pts.length; i += 2) L += Math.hypot(p.pts[i] - p.pts[i - 2], p.pts[i + 1] - p.pts[i - 1]);
  return L;
}

export function polygonArea(pts) {
  let a = 0;
  for (let i = 0; i < pts.length; i += 2) {
    const j = (i + 2) % pts.length;
    a += pts[i] * pts[j + 1] - pts[j] * pts[i + 1];
  }
  return Math.abs(a) / 2;
}
