// Отрисовка сцены на Canvas 2D. Координаты пересчитываются вручную в double:
// чертежи в мировых координатах (сотни тысяч мм) дают дрожание при float32-трансформах Canvas.

import { FOREGROUND, rgbToCss, ensureContrast, toGray } from './colors.js';
import { K_LINE, K_FILL, K_TEXT, BACKGROUND, apply } from './scene.js';

export const BACKGROUNDS = {
  dark: { name: 'AutoCAD тёмный', bg: 0x212830, fg: 0xffffff, ui: 'dark' },
  black: { name: 'Чёрный', bg: 0x000000, fg: 0xffffff, ui: 'dark' },
  white: { name: 'Белый', bg: 0xffffff, fg: 0x000000, ui: 'light' },
  paper: { name: 'Бумага', bg: 0xf5f2ea, fg: 0x1a1a1a, ui: 'light' },
  blueprint: { name: 'Синька', bg: 0x0e3a66, fg: 0xffffff, ui: 'dark', mono: 0xdbeafe },
};

const MM_PX = 96 / 25.4;

/** Группировка примитивов в пакеты одного стиля: одна команда stroke() на пакет. */
export function buildBatches(prims) {
  const map = new Map();
  const texts = [];
  for (const p of prims) {
    if (p.k === K_TEXT) { texts.push(p); continue; }
    const dashKey = p.dash ? p.dash.map((v) => v.toPrecision(3)).join(',') : '';
    const wwKey = p.ww ? p.ww.toPrecision(3) : '';
    const key = `${p.k}|${p.layer}|${p.color}|${p.lw}|${dashKey}|${wwKey}|${p.alpha || ''}`;
    let b = map.get(key);
    if (!b) {
      b = { k: p.k, layer: p.layer, color: p.color, lw: p.lw, dash: p.dash, ww: p.ww || 0, alpha: p.alpha || 0, prims: [] };
      map.set(key, b);
    }
    b.prims.push(p);
  }
  const batches = [...map.values()];
  // заливки рисуем первыми, чтобы не перекрывать линии
  batches.sort((a, b) => (a.k === K_FILL ? 0 : 1) - (b.k === K_FILL ? 0 : 1));
  return { batches, texts };
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.dpr = Math.min(window.devicePixelRatio || 1, 3);
    this.view = { cx: 0, cy: 0, zoom: 1 };
    this.views = [];
    this.bgKey = 'dark';
    this.colorMode = 'color'; // color | mono | gray
    this.contrast = true;
    this.showLw = false;
    this.showText = true;
    this.hiddenLayers = new Set();
    this.overlays = [];
    this.highlight = null;
    this.colorCache = new Map();
    this.lastDrawMs = 0;
  }

  get theme() { return BACKGROUNDS[this.bgKey] || BACKGROUNDS.dark; }

  setViews(views) {
    this.views = views.map((v) => ({ ...v, ...buildBatches(v.prims) }));
  }

  resize() {
    const r = this.canvas.getBoundingClientRect();
    this.w = Math.max(1, r.width);
    this.h = Math.max(1, r.height);
    this.canvas.width = Math.round(this.w * this.dpr);
    this.canvas.height = Math.round(this.h * this.dpr);
  }

  fit(bb, pad = 0.04) {
    const w = bb[2] - bb[0] || 1, h = bb[3] - bb[1] || 1;
    this.view.zoom = Math.min(this.w / (w * (1 + 2 * pad)), this.h / (h * (1 + 2 * pad)));
    this.view.cx = (bb[0] + bb[2]) / 2;
    this.view.cy = (bb[1] + bb[3]) / 2;
  }

  toScreen(x, y) {
    return [(x - this.view.cx) * this.view.zoom + this.w / 2, (this.view.cy - y) * this.view.zoom + this.h / 2];
  }

  toWorld(sx, sy) {
    return [(sx - this.w / 2) / this.view.zoom + this.view.cx, this.view.cy - (sy - this.h / 2) / this.view.zoom];
  }

  zoomAt(sx, sy, factor) {
    const [wx, wy] = this.toWorld(sx, sy);
    this.view.zoom *= factor;
    this.view.cx = wx - (sx - this.w / 2) / this.view.zoom;
    this.view.cy = wy + (sy - this.h / 2) / this.view.zoom;
  }

  panBy(dx, dy) {
    this.view.cx -= dx / this.view.zoom;
    this.view.cy += dy / this.view.zoom;
  }

  resolveColor(c) {
    const t = this.theme;
    const key = `${c}|${this.bgKey}|${this.colorMode}|${this.contrast}`;
    let v = this.colorCache.get(key);
    if (v) return v;
    let rgb;
    if (c === BACKGROUND) rgb = t.bg;
    else if (c === FOREGROUND || this.colorMode === 'mono') rgb = t.mono ?? t.fg;
    else {
      rgb = c;
      if (this.colorMode === 'gray') rgb = toGray(rgb);
      if (this.contrast) rgb = ensureContrast(rgb, t.bg, t.ui === 'light' ? 2.4 : 1.6);
    }
    v = rgbToCss(rgb);
    this.colorCache.set(key, v);
    return v;
  }

  lwPx(lw, zoomMm = null) {
    if (!this.showLw) return 1;
    const mm = lw > 0 ? lw / 100 : lw === 0 ? 0.05 : 0.25;
    const px = zoomMm ? mm * zoomMm : mm * MM_PX;
    return Math.max(1, Math.min(px, 12));
  }

  /** Полная перерисовка. */
  draw() {
    const t0 = performance.now();
    const ctx = this.ctx;
    const t = this.theme;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.fillStyle = rgbToCss(t.bg);
    ctx.fillRect(0, 0, this.w, this.h);
    for (const v of this.views) this.drawView(v);
    this.drawOverlays();
    this.lastDrawMs = performance.now() - t0;
  }

  /** Матрица view → экран (с учётом матрицы видового экрана листа). */
  screenMatrix(vm) {
    const z = this.view.zoom;
    const S = [z, 0, 0, -z, this.w / 2 - this.view.cx * z, this.h / 2 + this.view.cy * z];
    if (!vm) return S;
    return [
      S[0] * vm[0] + S[2] * vm[1], S[1] * vm[0] + S[3] * vm[1],
      S[0] * vm[2] + S[2] * vm[3], S[1] * vm[2] + S[3] * vm[3],
      S[0] * vm[4] + S[2] * vm[5] + S[4], S[1] * vm[4] + S[3] * vm[5] + S[5],
    ];
  }

  drawView(v) {
    const ctx = this.ctx;
    const M = this.screenMatrix(v.m);
    const scale = Math.hypot(M[0], M[1]);
    // видимая область в координатах вида
    const inv = invert6(M);
    const corners = [[0, 0], [this.w, 0], [0, this.h], [this.w, this.h]].map(([x, y]) => apply(inv, x, y));
    let vx0 = Math.min(...corners.map((c) => c[0])), vx1 = Math.max(...corners.map((c) => c[0]));
    let vy0 = Math.min(...corners.map((c) => c[1])), vy1 = Math.max(...corners.map((c) => c[1]));
    ctx.save();
    if (v.clip) {
      const S = this.screenMatrix(null);
      const [x0, y0] = apply(S, v.clip[0], v.clip[1]);
      const [x1, y1] = apply(S, v.clip[2], v.clip[3]);
      ctx.beginPath();
      ctx.rect(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0), Math.abs(y1 - y0));
      ctx.clip();
      const ci = invert6(v.m);
      const cc = [[v.clip[0], v.clip[1]], [v.clip[2], v.clip[3]]].map(([x, y]) => apply(ci, x, y));
      vx0 = Math.max(vx0, Math.min(cc[0][0], cc[1][0])); vx1 = Math.min(vx1, Math.max(cc[0][0], cc[1][0]));
      vy0 = Math.max(vy0, Math.min(cc[0][1], cc[1][1])); vy1 = Math.min(vy1, Math.max(cc[0][1], cc[1][1]));
    }
    const minSize = 0.6 / scale;
    const hidden = this.hiddenLayers;
    const frozen = v.frozen;
    const a = M[0], b = M[1], c = M[2], d = M[3], e = M[4], f = M[5];
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    for (const bt of v.batches) {
      if (hidden.has(bt.layer) || (frozen && frozen.has(bt.layer))) continue;
      const css = this.resolveColor(bt.color);
      if (bt.k === K_FILL) {
        ctx.fillStyle = css;
        ctx.globalAlpha = bt.alpha || 1;
        ctx.beginPath();
        let any = false;
        for (const p of bt.prims) {
          const bb = p.bb;
          if (bb[2] < vx0 || bb[0] > vx1 || bb[3] < vy0 || bb[1] > vy1) continue;
          if (bb[2] - bb[0] < minSize && bb[3] - bb[1] < minSize) continue;
          for (const r of p.rings) {
            ctx.moveTo(a * r[0] + c * r[1] + e, b * r[0] + d * r[1] + f);
            for (let i = 2; i < r.length; i += 2) ctx.lineTo(a * r[i] + c * r[i + 1] + e, b * r[i] + d * r[i + 1] + f);
            ctx.closePath();
          }
          any = true;
        }
        if (any) ctx.fill('evenodd');
        ctx.globalAlpha = 1;
        continue;
      }
      ctx.strokeStyle = css;
      let lw = this.lwPx(bt.lw);
      if (bt.ww) lw = Math.max(lw, bt.ww * scale);
      ctx.lineWidth = lw;
      if (bt.dash) {
        const total = bt.dash.reduce((s, x) => s + Math.abs(x), 0) * scale;
        if (total > 3 && total < 4000) ctx.setLineDash(bt.dash.map((x) => Math.max(Math.abs(x) * scale, x === 0 ? 0.8 : 0.5)));
        else ctx.setLineDash([]);
      } else ctx.setLineDash([]);
      ctx.beginPath();
      let n = 0;
      for (const p of bt.prims) {
        const bb = p.bb;
        if (bb[2] < vx0 || bb[0] > vx1 || bb[3] < vy0 || bb[1] > vy1) continue;
        if (bb[2] - bb[0] < minSize && bb[3] - bb[1] < minSize) continue;
        const pts = p.pts;
        let px = a * pts[0] + c * pts[1] + e, py = b * pts[0] + d * pts[1] + f;
        ctx.moveTo(px, py);
        const last = pts.length - 2;
        for (let i = 2; i < pts.length; i += 2) {
          const x = a * pts[i] + c * pts[i + 1] + e, y = b * pts[i] + d * pts[i + 1] + f;
          if (i !== last && Math.abs(x - px) < 0.4 && Math.abs(y - py) < 0.4) continue;
          ctx.lineTo(x, y);
          px = x; py = y;
        }
        if (p.closed) ctx.closePath();
        if (++n > 4000) { ctx.stroke(); ctx.beginPath(); n = 0; }
      }
      ctx.stroke();
    }
    ctx.setLineDash([]);
    if (this.showText) this.drawTexts(v, M, scale, vx0, vy0, vx1, vy1);
    ctx.restore();
  }

  drawTexts(v, M, scale, vx0, vy0, vx1, vy1) {
    const ctx = this.ctx;
    const hidden = this.hiddenLayers;
    const frozen = v.frozen;
    const vrot = Math.atan2(M[1], M[0]);
    ctx.textBaseline = 'alphabetic';
    for (const p of v.texts) {
      if (hidden.has(p.layer) || (frozen && frozen.has(p.layer))) continue;
      const bb = p.bb;
      if (bb[2] < vx0 || bb[0] > vx1 || bb[3] < vy0 || bb[1] > vy1) continue;
      const px = p.hgt * scale;
      if (px < 1.5) continue;
      const [sx, sy] = apply(M, p.x, p.y);
      const css = this.resolveColor(p.color);
      if (px < 3.5) {
        // «греческий» текст: полоса вместо букв на мелком масштабе
        ctx.fillStyle = css;
        ctx.globalAlpha = 0.45;
        ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
        ctx.translate(sx, sy);
        ctx.rotate(-p.rot + vrot);
        const w = Math.max(...p.lines.map((l) => l.length)) * px * 0.55 * p.wf;
        const ox = p.ha === 1 ? -w / 2 : p.ha === 2 ? -w : 0;
        ctx.fillRect(ox, -px * 0.8, w, px * 0.6);
        ctx.globalAlpha = 1;
        continue;
      }
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.translate(sx, sy);
      ctx.rotate(-p.rot + vrot);
      ctx.scale(p.wf * (p.mirror ? -1 : 1), 1);
      ctx.font = `${p.bold ? 700 : 400} ${px * 1.1}px DwgSans, "DejaVu Sans Condensed", "Arial Narrow", sans-serif`;
      ctx.fillStyle = css;
      ctx.textAlign = p.ha === 1 ? 'center' : p.ha === 2 ? 'right' : 'left';
      const voff = p.va === 3 ? px : p.va === 2 ? px / 2 : 0;
      for (let i = 0; i < p.lines.length; i++) ctx.fillText(p.lines[i], 0, voff + i * px * p.lineGap);
    }
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  /** Оверлеи: подсветка замечаний, измерения, пометки. Рисуются в экранных координатах. */
  drawOverlays() {
    const ctx = this.ctx;
    for (const o of this.overlays) {
      if (typeof o.draw === 'function') { ctx.save(); o.draw(ctx, this); ctx.restore(); }
    }
  }
}

function invert6(m) {
  const det = m[0] * m[3] - m[1] * m[2];
  const a = m[3] / det, b = -m[1] / det, c = -m[2] / det, d = m[0] / det;
  return [a, b, c, d, -(a * m[4] + c * m[5]), -(b * m[4] + d * m[5])];
}
