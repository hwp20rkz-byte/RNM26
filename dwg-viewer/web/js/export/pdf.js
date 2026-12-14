// Экспорт в PDF: векторный чертёж (линии, заливки, текст с кириллицей) и отчёт о проверке с фрагментами узлов.
import { K_LINE, K_FILL, K_TEXT, apply } from '../scene.js';
import { Renderer } from '../renderer.js';
import { IssueHighlight } from '../ui/tools.js';
import { SEVERITY, CATEGORIES } from '../analyzer/index.js';

export const PAGE_SIZES = { A4: [210, 297], A3: [297, 420], A2: [420, 594], A1: [594, 841], A0: [841, 1189] };

let fontCache = null;
async function loadFonts() {
  if (fontCache) return fontCache;
  const get = async (f) => {
    const buf = new Uint8Array(await (await fetch(new URL(`../../vendor/fonts/${f}`, import.meta.url))).arrayBuffer());
    let s = '';
    for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
    return btoa(s);
  };
  fontCache = { regular: await get('DejaVuSansCondensed.ttf'), bold: await get('DejaVuSansCondensed-Bold.ttf') };
  return fontCache;
}

async function newDoc(opts) {
  const { jsPDF } = window.jspdf || {};
  if (!jsPDF) throw new Error('Модуль PDF не загружен');
  const doc = new jsPDF({ unit: 'mm', format: opts.format, orientation: opts.orientation, compress: true });
  const f = await loadFonts();
  doc.addFileToVFS('DwgSans.ttf', f.regular);
  doc.addFont('DwgSans.ttf', 'DwgSans', 'normal');
  doc.addFileToVFS('DwgSans-Bold.ttf', f.bold);
  doc.addFont('DwgSans-Bold.ttf', 'DwgSans', 'bold');
  doc.setFont('DwgSans', 'normal');
  return doc;
}

const hex = (css) => [parseInt(css.slice(1, 3), 16), parseInt(css.slice(3, 5), 16), parseInt(css.slice(5, 7), 16)];

/**
 * Векторный PDF текущего вида/чертежа.
 * @param {Renderer} r рендерер (виды, скрытые слои)
 * @param {object} o { area: [x0,y0,x1,y1] в координатах вида, format: 'A3', orientation: 'landscape'|'portrait'|'auto',
 *   colorMode: 'color'|'mono'|'gray', lineweights: bool, background: 'white'|'screen', title, markup: strokes[] }
 */
export async function exportDrawingPdf(r, o) {
  const [x0, y0, x1, y1] = o.area;
  const aw = x1 - x0, ah = y1 - y0;
  let orientation = o.orientation;
  if (orientation === 'auto') orientation = aw >= ah ? 'landscape' : 'portrait';
  const doc = await newDoc({ format: o.format.toLowerCase(), orientation });
  const W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight();
  const margin = 10, footer = o.title ? 6 : 0;
  const k = Math.min((W - 2 * margin) / aw, (H - 2 * margin - footer) / ah);
  const ox = (W - aw * k) / 2, oy = (H - footer - ah * k) / 2;
  // вид → страница (y вниз)
  const P = [k, 0, 0, -k, ox - x0 * k, oy + y1 * k];

  // цвета для печати: временно переключаем тему рендерера
  const saved = { bgKey: r.bgKey, colorMode: r.colorMode };
  r.bgKey = o.background === 'screen' ? r.bgKey : 'white';
  r.colorMode = o.colorMode;
  r.colorCache.clear();
  try {
    if (o.background === 'screen') {
      doc.setFillColor(...hex(r.resolveColor(-1)));
      doc.rect(0, 0, W, H, 'F');
    }
    doc.setLineCap('round');
    doc.setLineJoin('round');
    for (const v of r.views) drawViewPdf(doc, r, v, P, o, [x0, y0, x1, y1]);
    // пометки
    if (o.markup?.length) {
      for (const s of o.markup) {
        doc.setDrawColor(...hex(s.color)); doc.setLineWidth(0.5);
        s.pts.forEach((p, i) => { const [x, y] = apply(P, p[0], p[1]); i ? doc.lineTo(x, y) : doc.moveTo(x, y); });
        doc.stroke();
      }
    }
  } finally {
    Object.assign(r, saved);
    r.colorCache.clear();
  }
  if (o.title) {
    doc.setFont('DwgSans', 'normal'); doc.setFontSize(7); doc.setTextColor(110);
    doc.text(o.title, margin, H - margin / 2 - 1);
    if (o.isModel) doc.text(`Масштаб на листе ≈ 1:${Math.round((o.unitMm || 1) / k)}`, W - margin, H - margin / 2 - 1, { align: 'right' });
  }
  return doc.output('blob');
}

function drawViewPdf(doc, r, v, P, o, area) {
  const M = v.m ? mul6(P, v.m) : P;
  const scale = Math.hypot(M[0], M[1]);
  // видимая область в координатах вида
  const inv = inv6(v.m || [1, 0, 0, 1, 0, 0]);
  const cs = [[area[0], area[1]], [area[2], area[1]], [area[0], area[3]], [area[2], area[3]]].map(([x, y]) => apply(inv, x, y));
  let vx0 = Math.min(...cs.map((c) => c[0])), vx1 = Math.max(...cs.map((c) => c[0]));
  let vy0 = Math.min(...cs.map((c) => c[1])), vy1 = Math.max(...cs.map((c) => c[1]));
  doc.saveGraphicsState();
  if (v.clip) {
    const a = apply(P, v.clip[0], v.clip[1]), b = apply(P, v.clip[2], v.clip[3]);
    doc.rect(Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]), null);
    doc.clip(); doc.discardPath();
    const ci = inv6(v.m);
    const cc = [[v.clip[0], v.clip[1]], [v.clip[2], v.clip[3]]].map(([x, y]) => apply(ci, x, y));
    vx0 = Math.max(vx0, Math.min(cc[0][0], cc[1][0])); vx1 = Math.min(vx1, Math.max(cc[0][0], cc[1][0]));
    vy0 = Math.max(vy0, Math.min(cc[0][1], cc[1][1])); vy1 = Math.min(vy1, Math.max(cc[0][1], cc[1][1]));
  }
  const hidden = r.hiddenLayers, frozen = v.frozen;
  const minSize = 0.05 / scale; // < 0.05 мм на листе — не выводим
  const out = (bb) => bb[2] < vx0 || bb[0] > vx1 || bb[3] < vy0 || bb[1] > vy1 || (bb[2] - bb[0] < minSize && bb[3] - bb[1] < minSize);
  for (const bt of v.batches) {
    if (hidden.has(bt.layer) || frozen?.has(bt.layer)) continue;
    const col = hex(r.resolveColor(bt.color));
    if (bt.k === K_FILL) {
      doc.setFillColor(...col);
      if (bt.alpha) doc.setGState(new doc.GState({ opacity: bt.alpha }));
      let n = 0;
      for (const p of bt.prims) {
        if (out(p.bb)) continue;
        for (const ring of p.rings) {
          for (let i = 0; i < ring.length; i += 2) { const x = M[0] * ring[i] + M[2] * ring[i + 1] + M[4], y = M[1] * ring[i] + M[3] * ring[i + 1] + M[5]; i ? doc.lineTo(x, y) : doc.moveTo(x, y); }
          doc.close();
        }
        if (++n % 200 === 0) { doc.fillEvenOdd(); }
      }
      doc.fillEvenOdd();
      if (bt.alpha) doc.setGState(new doc.GState({ opacity: 1 }));
      continue;
    }
    doc.setDrawColor(...col);
    let lwMm = o.lineweights ? (bt.lw > 0 ? bt.lw / 100 : bt.lw === 0 ? 0.05 : 0.18) : 0.13;
    if (bt.ww) lwMm = Math.max(lwMm, bt.ww * scale);
    doc.setLineWidth(lwMm);
    if (bt.dash) {
      const pat = bt.dash.map((x) => Math.max(Math.abs(x) * scale, x === 0 ? 0.15 : 0.1));
      const total = pat.reduce((s, x) => s + x, 0);
      doc.setLineDashPattern(total > 0.6 && total < 400 ? pat : [], 0);
    } else doc.setLineDashPattern([], 0);
    let n = 0;
    for (const p of bt.prims) {
      if (out(p.bb)) continue;
      const pts = p.pts;
      for (let i = 0; i < pts.length; i += 2) {
        const x = M[0] * pts[i] + M[2] * pts[i + 1] + M[4], y = M[1] * pts[i] + M[3] * pts[i + 1] + M[5];
        i ? doc.lineTo(x, y) : doc.moveTo(x, y);
      }
      if (p.closed) doc.close();
      if (++n % 500 === 0) doc.stroke();
    }
    doc.stroke();
  }
  doc.setLineDashPattern([], 0);
  if (r.showText) {
    const vrot = Math.atan2(M[1], M[0]);
    for (const p of v.texts) {
      if (hidden.has(p.layer) || frozen?.has(p.layer) || out(p.bb)) continue;
      const hMm = p.hgt * scale;
      if (hMm < 0.35) continue;
      const fontMm = hMm * 1.1;
      doc.setFont('DwgSans', p.bold ? 'bold' : 'normal');
      doc.setFontSize(fontMm / 25.4 * 72);
      doc.setTextColor(...hex(r.resolveColor(p.color)));
      const [sx, sy] = apply(M, p.x, p.y);
      const th = -(-p.rot + vrot); // CCW, радианы, в системе листа
      const ux = Math.cos(th), uy = -Math.sin(th); // направление строки (y вниз)
      const nx = -uy, ny = ux; // вниз по строкам
      const voff = p.va === 3 ? fontMm / 1.1 : p.va === 2 ? fontMm / 2.2 : 0;
      p.lines.forEach((line, i) => {
        if (!line) return;
        const w = doc.getTextWidth(line) * p.wf;
        const shift = p.ha === 1 ? -w / 2 : p.ha === 2 ? -w : 0;
        const dy = voff + i * fontMm / 1.1 * p.lineGap;
        const x = sx + ux * shift + nx * dy, y = sy + uy * shift + ny * dy;
        doc.text(line, x, y, { angle: th * 180 / Math.PI, horizontalScale: p.wf !== 1 ? p.wf : undefined });
      });
    }
  }
  doc.restoreGraphicsState();
}

function mul6(a, b) {
  return [
    a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1],
    a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3],
    a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5],
  ];
}
function inv6(m) {
  const det = m[0] * m[3] - m[1] * m[2];
  const a = m[3] / det, b = -m[1] / det, c = -m[2] / det, d = m[0] / det;
  return [a, b, c, d, -(a * m[4] + c * m[5]), -(b * m[4] + d * m[5])];
}

// ------------------------------------------------------------------ отчёт о проверке

/** Растровый фрагмент чертежа вокруг замечания (для отчёта). */
export function renderIssueImage(views, hiddenLayers, issue, opts = {}) {
  const w = opts.w || 1100, h = opts.h || 620;
  const canvas = document.createElement('canvas');
  const r = new Renderer(canvas);
  r.dpr = 1; r.w = w; r.h = h; canvas.width = w; canvas.height = h;
  r.bgKey = opts.bg || 'white';
  r.contrast = true;
  r.hiddenLayers = hiddenLayers;
  r.views = views; // батчи уже построены
  const hl = new IssueHighlight();
  hl.set(issue);
  r.overlays = [hl];
  const bb = issue.bb;
  const pad = Math.max(bb[2] - bb[0], bb[3] - bb[1]) * 0.35 + 800 / (opts.unitMm || 1);
  r.fit([bb[0] - pad, bb[1] - pad, bb[2] + pad, bb[3] + pad], 0);
  r.draw();
  return canvas.toDataURL('image/jpeg', 0.78);
}

/**
 * PDF-отчёт: титул, заключение, сводная таблица, карточки замечаний с фрагментами.
 * @param {object} ctx { doc (документ), result (analyze), views, hiddenLayers, author? }
 */
export async function exportReportPdf({ docInfo, result, views, hiddenLayers, maxImages = 60, onProgress }) {
  const pdf = await newDoc({ format: 'a4', orientation: 'portrait' });
  const W = 210, M = 16, CW = W - 2 * M;
  let y = M;
  const sevRgb = { critical: [214, 48, 49], major: [232, 120, 30], minor: [196, 160, 0], info: [60, 120, 210] };
  const page = () => { pdf.addPage(); y = M; };
  const need = (h) => { if (y + h > 297 - M) page(); };
  const para = (text, size = 9.5, style = 'normal', color = 30, gap = 1.5) => {
    pdf.setFont('DwgSans', style); pdf.setFontSize(size); pdf.setTextColor(color);
    const lines = pdf.splitTextToSize(String(text), CW);
    const lh = size * 0.42;
    for (const l of lines) { need(lh); pdf.text(l, M, y + lh * 0.8); y += lh; }
    y += gap;
  };

  // --- титул
  pdf.setFillColor(20, 28, 40); pdf.rect(0, 0, W, 46, 'F');
  pdf.setTextColor(255); pdf.setFont('DwgSans', 'bold'); pdf.setFontSize(18);
  pdf.text('Заключение по результатам проверки чертежа', M, 20);
  pdf.setFont('DwgSans', 'normal'); pdf.setFontSize(10);
  pdf.text('Внутренние системы водоснабжения (В1, Т3, Т4) и теплоснабжения', M, 29);
  pdf.text(`Файл: ${docInfo.name}`, M, 37);
  y = 56;
  para(`Формат: ${docInfo.version} · примитивов: ${docInfo.prims.toLocaleString('ru-RU')} · единицы: ${docInfo.units} · дата проверки: ${new Date().toLocaleDateString('ru-RU')}`, 8.5, 'normal', 90);
  if (docInfo.sheetTitle) para(`Лист: ${docInfo.sheetTitle}`, 9.5, 'bold');

  // --- заключение
  y += 2;
  const c = result.conclusion;
  pdf.setFillColor(244, 246, 249); need(30);
  const vy = y;
  para('ВЫВОД', 8, 'bold', 110, 0.5);
  para(c.verdict, 11, 'bold', 20, 2);
  const counts = Object.entries(SEVERITY).map(([k, s]) => `${s.label}: ${c.counts[k] || 0}`).join('   ·   ');
  para(counts, 9, 'normal', 60, 2);
  pdf.setDrawColor(...sevRgb[c.counts.critical ? 'critical' : c.counts.major ? 'major' : 'minor']); pdf.setLineWidth(1.2);
  pdf.line(M - 4, vy, M - 4, y - 1);

  para('Как читать замечания', 9.5, 'bold', 30, 1);
  para('Каждое замечание имеет степень (критично — влияет на работоспособность системы; существенно — приведёт к ошибкам закупки, монтажа или эксплуатации; незначительно — оформление) и уровень уверенности: «Точно» — установлено по данным чертежа однозначно; «Вероятно» — сильный вывод, требующий сверки с аксонометрической схемой и расчётом. Координаты X/Y даны в системе координат чертежа (м) для поиска узла в AutoCAD.', 8.5, 'normal', 70, 3);

  if (result.notes?.length) { para('Ограничения проверки', 9.5, 'bold', 30, 1); for (const n of result.notes) para(`• ${n}`, 8.5, 'normal', 70, 0.5); y += 2; }

  // --- технически неправильные узлы: сводная таблица
  const nodes = result.issues.filter((i) => i.severity === 'critical' || i.severity === 'major');
  para('Технически неправильные и требующие исправления узлы', 12, 'bold', 20, 2);
  const cols = [10, 22, 108, 38];
  const head = ['№', 'Степень', 'Узел / замечание', 'X ; Y, м'];
  const row = (cells, bold = false, fill = null) => {
    pdf.setFont('DwgSans', bold ? 'bold' : 'normal'); pdf.setFontSize(8);
    const wrapped = cells.map((t, i) => pdf.splitTextToSize(String(t), cols[i] - 2));
    const h = Math.max(...wrapped.map((w) => w.length)) * 3.4 + 2;
    need(h);
    if (fill) { pdf.setFillColor(...fill); pdf.rect(M, y, CW, h, 'F'); }
    let x = M;
    wrapped.forEach((w, i) => { pdf.setTextColor(30); w.forEach((l, j) => pdf.text(l, x + 1, y + 3.6 + j * 3.4)); x += cols[i]; });
    pdf.setDrawColor(220); pdf.setLineWidth(0.2); pdf.line(M, y + h, M + CW, y + h);
    y += h;
  };
  row(head, true, [232, 236, 242]);
  for (const is of nodes) {
    const cx = is.bb ? ((is.bb[0] + is.bb[2]) / 2 * docInfo.unitMm / 1000).toFixed(1) : '—';
    const cy = is.bb ? ((is.bb[1] + is.bb[3]) / 2 * docInfo.unitMm / 1000).toFixed(1) : '';
    row([is.no, SEVERITY[is.severity].label, is.title, is.bb ? `${cx} ; ${cy}` : '—']);
  }
  y += 4;

  // --- карточки замечаний
  page();
  para('Перечень замечаний', 14, 'bold', 20, 3);
  let images = 0;
  for (let n = 0; n < result.issues.length; n++) {
    const is = result.issues[n];
    onProgress?.(`Отчёт: замечание ${n + 1} из ${result.issues.length}`);
    need(30);
    pdf.setFillColor(...sevRgb[is.severity]); pdf.rect(M, y, 2, 9, 'F');
    pdf.setFont('DwgSans', 'bold'); pdf.setFontSize(10.5); pdf.setTextColor(20);
    const tl = pdf.splitTextToSize(`${is.no}. ${is.title}`, CW - 6);
    tl.forEach((l, i) => pdf.text(l, M + 5, y + 4.2 + i * 4.6));
    y += tl.length * 4.6 + 1.5;
    para(`${SEVERITY[is.severity].label} · ${CATEGORIES[is.category] || is.category} · ${is.confidence}${is.bb ? ` · X ${((is.bb[0] + is.bb[2]) / 2 * docInfo.unitMm / 1000).toFixed(2)} м; Y ${((is.bb[1] + is.bb[3]) / 2 * docInfo.unitMm / 1000).toFixed(2)} м` : ''}`, 8, 'normal', 100, 1);
    para(is.description, 9, 'normal', 35, 1);
    if (is.recommendation) para(`Рекомендация: ${is.recommendation}`, 9, 'normal', 25, 1);
    if (is.norm) para(`Основание: ${is.norm}`, 8, 'normal', 100, 1);
    if (is.bb && images < maxImages && (is.severity !== 'minor' || images < maxImages / 2)) {
      const img = renderIssueImage(views, hiddenLayers, is, { unitMm: docInfo.unitMm });
      const ih = CW * 620 / 1100;
      need(ih + 2);
      pdf.addImage(img, 'JPEG', M, y, CW, ih, undefined, 'FAST');
      pdf.setDrawColor(200); pdf.setLineWidth(0.2); pdf.rect(M, y, CW, ih);
      y += ih + 2;
      images++;
      if (images % 5 === 0) await new Promise((res) => setTimeout(res, 0)); // не блокировать интерфейс
    }
    y += 4;
  }
  // нумерация страниц
  const total = pdf.getNumberOfPages();
  for (let i = 1; i <= total; i++) {
    pdf.setPage(i); pdf.setFont('DwgSans', 'normal'); pdf.setFontSize(7.5); pdf.setTextColor(140);
    pdf.text(`DWG Inspector · автоматизированная проверка, требует инженерной сверки · стр. ${i} из ${total}`, W / 2, 297 - 7, { align: 'center' });
  }
  return pdf.output('blob');
}
