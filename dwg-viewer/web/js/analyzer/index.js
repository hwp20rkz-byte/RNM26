// Анализатор ошибок проектирования водоснабжения (В1, Т3, Т4) и теплоснабжения (Т1, Т2).
// Работает по геометрии и текстам чертежа: слои → системы, подписи → диаметры,
// нагрузочные единицы → проверка диаметров, топология → обрывы и недотяги.
// Каждое замечание несёт уровень уверенности: Точно / Вероятно / Предположение.

import { K_LINE, K_TEXT, distSeg, primLength, polygonArea } from '../scene.js';
import * as G from './geom.js';
import * as KB from './knowledge.js';

export const SEVERITY = {
  critical: { label: 'Критично', rank: 0 },
  major: { label: 'Существенно', rank: 1 },
  minor: { label: 'Незначительно', rank: 2 },
  info: { label: 'К сведению', rank: 3 },
};

export const CATEGORIES = {
  hydraulics: 'Гидравлика и диаметры',
  topology: 'Схема сети и соединения',
  equipment: 'Оборудование и арматура',
  docs: 'Оформление и маркировка',
  cad: 'Качество DWG',
};

const UNIT_MM = { 1: 25.4, 2: 304.8, 4: 1, 5: 10, 6: 1000, 14: 100 };

class Ctx {
  constructor(doc, opts) {
    this.doc = doc;
    this.prims = doc.model;
    this.builder = doc.builder;
    this.opts = opts;
    this.issues = [];
    this.notes = [];
    const ins = doc.db?.header?.INSUNITS;
    this.u = UNIT_MM[ins] || this.guessUnit();
    this.texts = this.prims.filter((p) => p.k === K_TEXT);
    this.sysOfLayer = new Map();
    for (const name of this.builder.layers.keys()) this.sysOfLayer.set(name, classify(name));
  }

  guessUnit() {
    const hs = this.prims.filter((p) => p.k === K_TEXT).map((p) => p.hgt).sort((a, b) => a - b);
    const med = hs[Math.floor(hs.length / 2)] || 2.5;
    return med > 20 ? 1 : med > 1 ? 10 : 1000; // текст 100–300 → мм; 2.5 → см; 0.2 → м
  }

  mm(v) { return v / this.u; } // мм → единицы чертежа

  add(issue) {
    this.issues.push({ id: `${issue.rule}-${this.issues.length + 1}`, confidence: 'Точно', ...issue });
  }

  sys(p) { return this.sysOfLayer.get(p.layer) || null; }
}

function classify(layer) {
  if (KB.NOT_PIPE.test(layer)) return null;
  for (const s of KB.SYSTEMS) if (s.re.test(layer)) return s.id;
  return null;
}

export function analyze(doc, opts = {}) {
  const ctx = new Ctx(doc, opts);
  const rules = [
    ruleSystemsOverview, ruleTopology, ruleLabels, ruleLoadUnits, ruleRisers, ruleRiserValves,
    ruleHotDeadEnds, ruleDhwRequirements, ruleEquipmentTags, ruleTerminology, ruleShxFonts,
    ruleUnderlay, ruleCadHygiene, ruleHeating, ruleOutsideFrame,
  ];
  for (const r of rules) {
    try { r(ctx); } catch (err) { ctx.notes.push(`Правило ${r.name} не выполнено: ${err.message}`); }
  }
  // одно и то же замечание от совпадающих текстов (дубли подписей в файле) выдаём один раз
  const seen = new Set();
  ctx.issues = ctx.issues.filter((it) => {
    const k = `${it.rule}|${it.title}|${it.bb ? it.bb.map((v) => Math.round(v)).join(',') : ''}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  ctx.issues.sort((a, b) => SEVERITY[a.severity].rank - SEVERITY[b.severity].rank);
  ctx.issues.forEach((it, i) => { it.no = i + 1; });
  return { issues: ctx.issues, stats: ctx.stats, notes: ctx.notes, unitMm: ctx.u, conclusion: conclusion(ctx) };
}

// ---------------------------------------------------------------- обзор систем
function ruleSystemsOverview(ctx) {
  const per = {};
  for (const p of ctx.prims) {
    const s = ctx.sys(p);
    if (!s || p.k !== K_LINE || p.closed) continue;
    per[s] = per[s] || { length: 0, layers: new Set(), count: 0 };
    per[s].length += primLength(p) * ctx.u / 1000;
    per[s].layers.add(p.layer);
    per[s].count++;
  }
  ctx.stats = {
    systems: Object.fromEntries(Object.entries(per).map(([k, v]) => [k, { name: KB.SYSTEMS.find((s) => s.id === k)?.name || k, lengthM: Math.round(v.length * 10) / 10, layers: [...v.layers], count: v.count }])),
    entities: ctx.doc.db.entities.length,
    primitives: ctx.prims.length,
    layers: ctx.builder.layers.size,
    blocks: ctx.builder.blocks.size,
    texts: ctx.texts.length,
    unitMm: ctx.u,
  };
}

// ---------------------------------------------------------------- топология: обрывы, недотяги
function pipePrimTest(ctx) {
  return (p) => (p.k === K_LINE && !p.closed && !p.circle && !p.vpFrame ? ctx.sys(p) : null);
}

function terminalGrid(ctx) {
  const g = new G.Grid(ctx.mm(2000));
  ctx.prims.forEach((p) => {
    if (p.k === K_TEXT) return;
    const isPipe = p.k === K_LINE && !p.closed && !p.circle && ctx.sys(p);
    if (isPipe) return;
    const role = Object.entries(KB.LAYER_ROLES).find(([k, re]) => k !== 'architecture' && re.test(p.layer));
    const mepLayer = /MEK|MEP|ВК|ОВ|SU|WATER|PIPE|ТРУБ/i.test(p.layer);
    if (!role && !(mepLayer && (p.closed || p.circle))) return;
    const w = p.bb[2] - p.bb[0], h = p.bb[3] - p.bb[1];
    if (Math.max(w, h) > ctx.mm(6000)) return;
    g.insertBox(p, p.bb[0], p.bb[1], p.bb[2], p.bb[3]);
  });
  return g;
}

const LEGEND_WORDS = /POTABLE|WATER|SUYU|SOĞUK|SOGUK|SICAK|SIRK|ХОЛОД|ГОРЯЧ|ЦИРКУЛ|ВОДОПРОВОД|ОБОЗНАЧЕН|LEGEND/i;

const SYS_LETTER = /^[BВTТKКPР]\d{1,2}(\.\d+)?$/;

function distBox(x, y, bb) {
  const dx = Math.max(bb[0] - x, 0, x - bb[2]), dy = Math.max(bb[1] - y, 0, y - bb[3]);
  return Math.hypot(dx, dy);
}

/** Конец трубы у арматуры или у контура оборудования (любого слоя, кроме архитектуры). */
function endsAtEquipment(ctx, e) {
  if (!ctx.equipGrid) {
    ctx.equipGrid = new G.Grid(ctx.mm(2000));
    for (const p of ctx.prims) {
      if (p.k === K_TEXT || KB.LAYER_ROLES.architecture.test(p.layer) || ctx.sys(p)) continue;
      const w = p.bb[2] - p.bb[0], h = p.bb[3] - p.bb[1];
      const valve = KB.LAYER_ROLES.valve.test(p.layer);
      if (!valve && !(p.closed || p.circle || p.k === 1)) continue;
      if (Math.max(w, h) > ctx.mm(8000) || Math.max(w, h) < ctx.mm(40)) continue;
      ctx.equipGrid.insertBox(p, p.bb[0], p.bb[1], p.bb[2], p.bb[3]);
    }
  }
  for (const p of ctx.equipGrid.near(e.x, e.y, ctx.mm(700))) {
    const lim = KB.LAYER_ROLES.valve.test(p.layer) ? ctx.mm(700) : ctx.mm(200);
    if (distBox(e.x, e.y, p.bb) <= lim) return true;
  }
  return false;
}

/** Зона условных обозначений: рядом (до 12 м) заголовок легенды или подписи с названиями систем. */
function legendZone(ctx, e) {
  if (!ctx.legendTexts) ctx.legendTexts = ctx.texts.filter((t) => LEGEND_WORDS.test(t.str) && !KB.LAYER_ROLES.riser.test(t.layer) && !/KOLYAZ/i.test(t.layer));
  let n = 0;
  for (const t of ctx.legendTexts) if (distBox(e.x, e.y, t.bb) < ctx.mm(12000)) n++;
  return n >= 2;
}

function ruleTopology(ctx) {
  const test = pipePrimTest(ctx);
  const segs = G.segmentsOf(ctx.prims, test);
  if (!segs.length) { ctx.notes.push('Трубопроводы по слоям не распознаны — проверка топологии пропущена.'); return; }
  const grid = G.segGrid(segs, ctx.mm(1500));
  ctx.pipeSegs = segs;
  ctx.pipeGrid = grid;
  const term = terminalGrid(ctx);
  ctx.termGrid = term;
  const ends = G.primEnds(ctx.prims, test);
  const textGrid = new G.Grid(ctx.mm(1500));
  for (const t of ctx.texts) textGrid.insertBox(t, t.bb[0], t.bb[1], t.bb[2], t.bb[3]);
  const tolJoin = ctx.mm(3), tolGap = ctx.mm(120), tolTerm = ctx.mm(150);
  const dangling = [], gaps = [];
  const linked = new Set(); // примитивы, соединённые хотя бы с одним другим
  for (const e of ends) {
    let joined = false, nearSame = null;
    for (const s of grid.near(e.x, e.y, tolGap)) {
      if (s.pi === e.pi) continue;
      const d = distSeg(e.x, e.y, s.x0, s.y0, s.x1, s.y1);
      if (d <= tolJoin) { joined = true; linked.add(e.pi); linked.add(s.pi); break; }
      if (s.sys === e.sys && d <= tolGap * 1.6 && (!nearSame || d < nearSame.d)) nearSame = { d, s };
    }
    if (joined) continue;
    let terminal = false;
    for (const t of term.near(e.x, e.y, tolTerm)) {
      if (e.x >= t.bb[0] - tolTerm && e.x <= t.bb[2] + tolTerm && e.y >= t.bb[1] - tolTerm && e.y <= t.bb[3] + tolTerm) { terminal = true; break; }
    }
    if (terminal) continue;
    const p = ctx.prims[e.pi];
    // короткие изолированные отрезки — образцы линий в легенде/условных обозначениях
    if (primLength(p) < ctx.mm(3000) && !grid.near(e.x, e.y, ctx.mm(1500)).size) continue;
    if (nearSame) {
      // разрыв линии на пересечении с другой трубой — принятый способ показать обход, не ошибка
      const s = nearSame.s;
      const L2 = (s.x1 - s.x0) ** 2 + (s.y1 - s.y0) ** 2 || 1;
      const t = Math.max(0, Math.min(1, ((e.x - s.x0) * (s.x1 - s.x0) + (e.y - s.y0) * (s.y1 - s.y0)) / L2));
      const qx = s.x0 + t * (s.x1 - s.x0), qy = s.y0 + t * (s.y1 - s.y0);
      const mx = (e.x + qx) / 2, my = (e.y + qy) / 2;
      let crossing = false;
      for (const o of grid.near(mx, my, nearSame.d)) {
        if (o.pi === e.pi || o.pi === s.pi) continue;
        if (distSeg(mx, my, o.x0, o.y0, o.x1, o.y1) <= nearSame.d * 0.6 + tolJoin) { crossing = true; break; }
      }
      if (!crossing) for (const t2 of term.near(mx, my, nearSame.d)) {
        if (mx >= t2.bb[0] && mx <= t2.bb[2] && my >= t2.bb[1] && my <= t2.bb[3]) { crossing = true; break; }
      }
      // разрыв под буквенное обозначение системы (В1, Т3…) по ГОСТ 21.206 — тоже норма
      if (!crossing) for (const tx of textGrid.near(mx, my, nearSame.d)) {
        const pad = ctx.mm(30);
        if (mx >= tx.bb[0] - pad && mx <= tx.bb[2] + pad && my >= tx.bb[1] - pad && my <= tx.bb[3] + pad) { crossing = true; break; }
      }
      if (!crossing) gaps.push({ ...e, d: nearSame.d });
    } else {
      // буквенный разрыв (В1/Т3…) с большим зазором, арматура или оборудование у конца — это не обрыв
      const letterNear = [...textGrid.near(e.x, e.y, ctx.mm(500))].some((tx) => SYS_LETTER.test(tx.str.trim()) &&
        distBox(e.x, e.y, tx.bb) <= ctx.mm(450));
      if (letterNear) continue;
      if (endsAtEquipment(ctx, e)) continue;
      // образец линии в легенде: рядом подпись с названием системы, а у линии оба конца свободны (проверяется ниже)
      const legendNear = [...textGrid.near(e.x, e.y, ctx.mm(2500))].some((tx) => LEGEND_WORDS.test(tx.str));
      dangling.push({ ...e, legendNear });
    }
  }
  // образцы линий в легенде и прочие короткие отрезки, свободные с обоих концов, не считаем сетью
  const freeCount = new Map();
  for (const e of [...gaps, ...dangling]) freeCount.set(e.pi, (freeCount.get(e.pi) || 0) + 1);
  // одиночный отрезок (ни с чем не соединён) короче 8 м — образец в легенде или обрывок, разрезанный буквой системы
  const isolated = (e) => (freeCount.get(e.pi) >= 2 && (primLength(ctx.prims[e.pi]) < ctx.mm(3500) || e.legendNear)) ||
    (!linked.has(e.pi) && primLength(ctx.prims[e.pi]) < ctx.mm(8000) && e.legendNear !== undefined && legendZone(ctx, e));
  for (const arr of [gaps, dangling]) for (let i = arr.length - 1; i >= 0; i--) if (isolated(arr[i])) arr.splice(i, 1);
  for (const grp of G.cluster(gaps, ctx.mm(2000))) {
    const pts = grp.map((g) => [g.x, g.y]);
    const sysName = KB.SYSTEMS.find((s) => s.id === grp[0].sys)?.name || grp[0].sys;
    ctx.add({
      rule: 'gap', severity: 'minor', category: 'topology', confidence: 'Точно',
      title: `Недотяг трубопровода ${grp[0].sys}: ${grp.length} разрыв(а) до ${Math.round(Math.max(...grp.map((g) => g.d)) * ctx.u)} мм`,
      description: `Конец линии ${sysName} (слой «${grp[0].layer}») не доведён до соседнего участка той же системы на ${grp.map((g) => Math.round(g.d * ctx.u)).join(', ')} мм. На печати разрыв почти не виден, но сеть топологически не замкнута: подсчёт длин, перенос в BIM и проверка схемы дают ошибку, а монтажник может трактовать разрыв как заглушку.`,
      recommendation: 'Соединить участки (обрезать/удлинить до пересечения) либо явно показать заглушку/отвод на другой отметке.',
      bb: G.bboxAround(pts, ctx.mm(600)), points: pts, handles: [...new Set(grp.map((g) => g.h))],
    });
  }
  for (const grp of G.cluster(dangling, ctx.mm(2500))) {
    const pts = grp.map((g) => [g.x, g.y]);
    const sys = [...new Set(grp.map((g) => g.sys))].join(', ');
    ctx.add({
      rule: 'dangling', severity: grp.length > 2 ? 'major' : 'minor', category: 'topology', confidence: 'Вероятно',
      title: `Обрыв трубопровода ${sys}: ${grp.length} свободн. конец(ов) без подключения`,
      description: `Трубопровод заканчивается, не подходя к прибору, стояку, арматуре или другому трубопроводу. Возможные причины: не показан стояк/переход на другой этаж, не нарисован прибор или отвод, линия не дочерчена. Слой: ${[...new Set(grp.map((g) => g.layer))].join(', ')}.`,
      recommendation: 'Показать, куда уходит трубопровод (стояк с обозначением, «на отм. …», заглушка, прибор) либо дочертить участок.',
      bb: G.bboxAround(pts, ctx.mm(800)), points: pts, handles: [...new Set(grp.map((g) => g.h))],
    });
  }
  // дублирующиеся отрезки
  const dupKey = new Map();
  let dups = 0; const dupPts = [];
  for (const s of segs) {
    if (s.len < ctx.mm(1)) continue;
    const r = (v) => Math.round(v / ctx.mm(1));
    const a = `${r(s.x0)},${r(s.y0)}`, b = `${r(s.x1)},${r(s.y1)}`;
    const k = `${s.layer}|${a < b ? a + '|' + b : b + '|' + a}`;
    if (dupKey.has(k)) { dups++; dupPts.push([(s.x0 + s.x1) / 2, (s.y0 + s.y1) / 2]); } else dupKey.set(k, s);
  }
  if (dups) {
    ctx.add({
      rule: 'dup-seg', severity: 'minor', category: 'cad', confidence: 'Точно',
      title: `Наложенные (дублирующиеся) отрезки трубопроводов: ${dups} шт.`,
      description: 'Одинаковые отрезки на одном слое лежат друг на друге. Длины в спецификации завышаются, правка одного отрезка оставляет второй.',
      recommendation: 'Выполнить OVERKILL по слоям трубопроводов.',
      bb: G.bboxAround(dupPts, ctx.mm(1000)), points: dupPts.slice(0, 200),
    });
  }
}

// ---------------------------------------------------------------- подписи диаметров
function collectLabels(ctx) {
  if (ctx.labels) return ctx.labels;
  const segs = ctx.pipeSegs || [];
  const grid = ctx.pipeGrid || G.segGrid(segs, ctx.mm(1500));
  const dotsByLayer = new Map();
  for (const p of ctx.prims) {
    if (p.k === K_LINE && p.circle && p.circle.r < ctx.mm(80)) {
      if (!dotsByLayer.has(p.layer)) dotsByLayer.set(p.layer, new G.Grid(ctx.mm(1000)));
      const cx = (p.bb[0] + p.bb[2]) / 2, cy = (p.bb[1] + p.bb[3]) / 2;
      dotsByLayer.get(p.layer).insertBox({ x: cx, y: cy, r: p.circle.r }, cx, cy, cx, cy);
    }
  }
  const leaderGrid = new G.Grid(ctx.mm(1000));
  for (const p of ctx.prims) if (p.k === K_LINE && !p.closed && p.pts.length === 4 && !ctx.sys(p)) leaderGrid.insertBox(p, p.bb[0], p.bb[1], p.bb[2], p.bb[3]);
  const labels = [];
  const orphans = [];
  const dotsOnLeader = (dg, l, tol) => {
    const out = [];
    for (const d of dg.query(l.bb[0] - tol, l.bb[1] - tol, l.bb[2] + tol, l.bb[3] + tol)) {
      if (distSeg(d.x, d.y, l.pts[0], l.pts[1], l.pts[2], l.pts[3]) <= d.r + tol) out.push([d.x, d.y]);
    }
    return out;
  };
  for (const t of ctx.texts) {
    const ds = KB.parseDiameters(t.str);
    if (ds.length !== 1 || t.str.length > 24) continue;
    if (KB.LAYER_ROLES.architecture.test(t.layer)) continue;
    const cx = (t.bb[0] + t.bb[2]) / 2, cy = (t.bb[1] + t.bb[3]) / 2;
    const R = Math.max(t.hgt * 6, ctx.mm(900));
    const dg = dotsByLayer.get(t.layer);
    let anchors = [];
    // 1) выноска от текста: все точки-засечки на ней (одна подпись может относиться к нескольким трубам)
    let leader = null, ld = Infinity;
    for (const l of leaderGrid.near(cx, cy, R)) {
      if (l.layer !== t.layer) continue;
      const p0 = [l.pts[0], l.pts[1]], p1 = [l.pts[2], l.pts[3]];
      const dIn = (p) => Math.max(t.bb[0] - p[0], 0, p[0] - t.bb[2]) + Math.max(t.bb[1] - p[1], 0, p[1] - t.bb[3]);
      const near = Math.min(dIn(p0), dIn(p1));
      if (near < t.hgt * 1.5 && near < ld) { ld = near; leader = l; }
    }
    if (leader && dg) anchors = dotsOnLeader(dg, leader, ctx.mm(5));
    if (leader && !anchors.length) {
      const p0 = [leader.pts[0], leader.pts[1]], p1 = [leader.pts[2], leader.pts[3]];
      anchors = [Math.hypot(p0[0] - cx, p0[1] - cy) > Math.hypot(p1[0] - cx, p1[1] - cy) ? p0 : p1];
    }
    // 2) ближайшая засечка
    if (!anchors.length && dg) {
      let best = null, bd = Infinity;
      for (const d of dg.near(cx, cy, R)) { const dd = Math.hypot(d.x - cx, d.y - cy); if (dd < bd) { bd = dd; best = d; } }
      if (best && bd <= R) anchors = [[best.x, best.y]];
    }
    let found = false;
    const seenSys = new Set();
    for (const at of anchors.length ? anchors : [[cx, cy]]) {
      const hit = G.nearestSeg(grid, at[0], at[1], anchors.length ? ctx.mm(60) : t.hgt * 2.5);
      if (!hit || seenSys.has(hit.seg.sys)) continue;
      seenSys.add(hit.seg.sys);
      found = true;
      labels.push({ d: ds[0], sys: hit.seg.sys, seg: hit.seg, x: at[0], y: at[1], tx: cx, ty: cy, text: t, material: materialNear(ctx, at[0], at[1]) });
    }
    if (!found) orphans.push({ t, x: cx, y: cy });
  }
  ctx.labels = labels;
  ctx.labelOrphans = orphans;
  return labels;
}

function materialNear(ctx, x, y) {
  if (!ctx.matHints) {
    ctx.matHints = [];
    for (const t of ctx.texts) {
      for (const m of KB.MATERIAL_HINTS) if (m.re.test(t.str)) { ctx.matHints.push({ x: (t.bb[0] + t.bb[2]) / 2, y: (t.bb[1] + t.bb[3]) / 2, material: m.material }); break; }
    }
  }
  let best = null, bd = ctx.mm(9000);
  for (const h of ctx.matHints) {
    const d = Math.hypot(h.x - x, h.y - y);
    if (d < bd) { bd = d; best = h.material; }
  }
  return best;
}

function ruleLabels(ctx) {
  const labels = collectLabels(ctx);
  ctx.stats.diameterLabels = labels.length;
  const bySys = {};
  for (const l of labels) (bySys[l.sys] = bySys[l.sys] || new Map()).set(l.d, ((bySys[l.sys] || new Map()).get(l.d) || 0) + 1);
  ctx.stats.diametersBySystem = Object.fromEntries(Object.entries(bySys).map(([k, m]) => [k, Object.fromEntries([...m.entries()].sort((a, b) => a[0] - b[0]))]));
  // неоднозначность Ø: стальные трубы (DN) и полимерные (наружный диаметр) под одним знаком
  const mats = new Set(labels.map((l) => l.material).filter(Boolean));
  if (mats.has('steel') && mats.has('ppr')) {
    const pprOnly = labels.filter((l) => l.material === 'ppr' && !KB.PPR_SIZES.includes(l.d));
    ctx.add({
      rule: 'dia-notation', severity: 'major', category: 'docs', confidence: 'Точно',
      title: 'Одним знаком «Ø» обозначены и условный проход стальных труб (DN), и наружный диаметр полимерных',
      description: `На листе есть оцинкованные стальные и полипропиленовые трубы, и для обеих используется запись «Ø20», «Ø25». Для стали «Ø25» читается как DN25 (внутр. ≈27 мм), для PP-R — как наружный 25 мм (внутр. ≈16,6 мм при PN20). Разница по сечению около 2,7 раза. Ошибка закупки или монтажа на таких участках означает недобор расхода.${pprOnly.length ? ` Есть подписи, несуществующие для PP-R: ${[...new Set(pprOnly.map((l) => 'Ø' + l.d))].join(', ')}.` : ''}`,
      recommendation: 'По ГОСТ 21.601/ГОСТ Р 21.619 для стальных труб указывать «Ду25» (или 32×2,8), для полимерных — «PP-R 25×4,2». Отдельно указать SDR/PN.',
      norm: 'ГОСТ 21.601-2011 (правила выполнения документации ВК)',
      bb: G.bboxAround(labels.slice(0, 1).map((l) => [l.x, l.y]), ctx.mm(3000)),
      points: labels.filter((l) => l.material === 'ppr').slice(0, 30).map((l) => [l.x, l.y]),
    });
  }
  if (ctx.labelOrphans?.length) {
    const pts = ctx.labelOrphans.map((o) => [o.x, o.y]);
    for (const grp of G.cluster(ctx.labelOrphans, ctx.mm(4000))) {
      if (grp.length < 2) continue;
      const gp = grp.map((o) => [o.x, o.y]);
      ctx.add({
        rule: 'label-orphan', severity: 'minor', category: 'docs', confidence: 'Вероятно',
        title: `Подписи диаметров без трубопровода: ${grp.map((o) => o.t.str).slice(0, 6).join(', ')}${grp.length > 6 ? '…' : ''}`,
        description: 'Выноска с диаметром не указывает на линию трубопровода распознанной системы: трубопровод удалён или перенесён, либо он на нестандартном слое.',
        recommendation: 'Проверить актуальность подписей, привязать выноски к трубопроводам.',
        bb: G.bboxAround(gp, ctx.mm(800)), points: gp,
      });
    }
    ctx.stats.orphanLabels = pts.length;
  }
  // участки без подписи диаметра
  const chains = buildChains(ctx);
  const labeledSegs = new Set(labels.map((l) => l.seg));
  let unl = chains.filter((c) => ['B1', 'T3', 'T4'].includes(c.sys) && c.length * ctx.u >= 6000 && !c.segs.some((s) => labeledSegs.has(s.orig)));
  unl.sort((a, b) => b.length - a.length);
  ctx.stats.unlabeledChains = unl.length;
  for (const c of unl.slice(0, 40)) {
    const pts = c.segs.flatMap((s) => [[s.x0, s.y0], [s.x1, s.y1]]);
    ctx.add({
      rule: 'no-diameter', severity: 'minor', category: 'docs', confidence: 'Вероятно',
      title: `Участок ${c.sys} длиной ${(c.length * ctx.u / 1000).toFixed(1)} м без обозначения диаметра`,
      description: 'Между точками разветвления нет ни одной подписи диаметра. Диаметр приходится угадывать по соседним участкам, ошибки закупки и монтажа здесь типичны.',
      recommendation: 'Указать диаметр каждого расчётного участка (между ответвлениями) или дать примечание «диаметры, не указанные на плане, — по схеме».',
      norm: 'ГОСТ 21.601-2011',
      bb: G.bboxAround(pts, ctx.mm(700)), points: [[c.segs[0].x0, c.segs[0].y0]],
    });
  }
}

/** Цепочки трубопровода между узлами (разветвлениями и концами). */
function buildChains(ctx) {
  if (ctx.chains) return ctx.chains;
  const segs = (ctx.pipeSegs || []).filter((s) => s.len > ctx.mm(0.5));
  const tol = ctx.mm(3);
  const grid = G.segGrid(segs, ctx.mm(1500));
  // точки разбиения (Т-образные примыкания)
  const splits = new Map();
  for (const s of segs) {
    for (const [x, y] of [[s.x0, s.y0], [s.x1, s.y1]]) {
      for (const o of grid.near(x, y, tol)) {
        if (o === s || o.sys !== s.sys) continue;
        const d = distSeg(x, y, o.x0, o.y0, o.x1, o.y1);
        if (d > tol) continue;
        const t = ((x - o.x0) * (o.x1 - o.x0) + (y - o.y0) * (o.y1 - o.y0)) / (o.len * o.len);
        if (t > 0.001 && t < 0.999) {
          if (!splits.has(o)) splits.set(o, []);
          splits.get(o).push(t);
        }
      }
    }
  }
  const parts = [];
  for (const s of segs) {
    const ts = [0, ...(splits.get(s) || []).sort((a, b) => a - b), 1];
    for (let i = 1; i < ts.length; i++) {
      if (ts[i] - ts[i - 1] < 1e-6) continue;
      parts.push({ x0: s.x0 + (s.x1 - s.x0) * ts[i - 1], y0: s.y0 + (s.y1 - s.y0) * ts[i - 1], x1: s.x0 + (s.x1 - s.x0) * ts[i], y1: s.y0 + (s.y1 - s.y0) * ts[i], sys: s.sys, orig: s });
    }
  }
  const nodeKey = (x, y) => `${Math.round(x / tol)},${Math.round(y / tol)}`;
  const adj = new Map();
  parts.forEach((p, i) => {
    p.a = nodeKey(p.x0, p.y0); p.b = nodeKey(p.x1, p.y1);
    for (const k of [p.a, p.b]) { if (!adj.has(k)) adj.set(k, []); adj.get(k).push(i); }
  });
  const used = new Uint8Array(parts.length);
  const chains = [];
  const walk = (start, i) => {
    const chain = { segs: [], length: 0, sys: parts[i].sys };
    let node = start, cur = i;
    while (cur !== undefined && !used[cur]) {
      used[cur] = 1;
      const p = parts[cur];
      chain.segs.push(p);
      chain.length += Math.hypot(p.x1 - p.x0, p.y1 - p.y0);
      node = p.a === node ? p.b : p.a;
      const nb = (adj.get(node) || []).filter((j) => !used[j] && parts[j].sys === chain.sys);
      if ((adj.get(node) || []).length !== 2 || nb.length !== 1) break;
      cur = nb[0];
    }
    return chain;
  };
  for (const [k, list] of adj) if (list.length !== 2) for (const i of list) if (!used[i]) chains.push(walk(k, i));
  for (let i = 0; i < parts.length; i++) if (!used[i]) chains.push(walk(parts[i].a, i));
  ctx.chains = chains;
  return chains;
}

// ---------------------------------------------------------------- нагрузочные единицы → диаметр
function luCheck(ctx, lu, label, where, extra = {}) {
  // Консервативно: всегда берём наиболее «выгодную» трактовку — стальная труба Ду (больший внутренний диаметр).
  const declared = label.material || 'steel';
  const id = KB.innerDiameter(label.d, 'steel');
  const max = KB.maxLuForId(id);
  if (!(lu > 0) || !Number.isFinite(max)) return;
  const ratio = lu / max;
  if (ratio <= 1.25) return;
  const sysName = label.sys === 'T3' ? 'Т3 (горячая)' : 'В1 (холодная)';
  const need = KB.STEEL_SIZES.find((d) => KB.maxLuForId(KB.innerDiameter(d, 'steel')) >= lu);
  ctx.add({
    rule: 'lu-diameter', severity: ratio > 2 ? 'critical' : 'major', category: 'hydraulics', confidence: 'Вероятно',
    title: `${sysName}: Ø${label.d} мал для нагрузки ${lu} LU (Ду${label.d} допускает ≈${max.toFixed(0)} LU)`,
    description: `${where} Суммарная нагрузка ${lu} нагрузочных единиц (по подписи проектировщика). Даже в самой благоприятной трактовке (стальная труба Ду${label.d}, внутр. ${id} мм) таблица EN 806-3 допускает около ${max.toFixed(0)} LU: перегрузка ${Math.round((ratio - 1) * 100)}%.${declared === 'ppr' ? ' Если участок из PP-R, где Ø — наружный диаметр, сечение ещё меньше.' : ''} Последствия: скорость выше 2 м/с, шум, падение напора у дальних приборов.`,
    recommendation: need ? `Принять не менее Ду${need} либо подтвердить расчётом по СП 30.13330 (расход по вероятности действия приборов) со скоростью ≤1,5 м/с.` : 'Выполнить гидравлический расчёт участка.',
    norm: 'EN 806-3 (метод единиц нагрузки); СП 30.13330.2020 / СП РК 4.01-101-2012',
    bb: G.bboxAround([[label.x, label.y], ...(extra.pts || [])], ctx.mm(900)), points: [[label.x, label.y]],
  });
}

function ruleLoadUnits(ctx) {
  const labels = collectLabels(ctx);
  const loads = ctx.texts.filter((t) => KB.LAYER_ROLES.load.test(t.layer)).map((t) => ({ t, lu: KB.parseLoadUnits(t.str), x: (t.bb[0] + t.bb[2]) / 2, y: (t.bb[1] + t.bb[3]) / 2 })).filter((l) => l.lu);
  ctx.stats.loadLabels = loads.length;
  if (!loads.length) {
    ctx.notes.push('Подписи нагрузочных единиц не найдены — проверка диаметров по нагрузке не выполнялась.');
    return;
  }
  const frozen = [...new Set(loads.map((l) => l.t.layer))].filter((n) => { const li = ctx.builder.layers.get(n); return li && (li.frozen || li.off); });
  if (frozen.length) {
    ctx.add({
      rule: 'load-hidden', severity: 'minor', category: 'docs', confidence: 'Точно',
      title: `Расчётные нагрузки (${loads.length} подписей) на замороженном слое «${frozen.join(', ')}»`,
      description: 'Нагрузочные единицы, по которым подбирались диаметры, не выводятся на печать. Проверяющий и монтажник не видят обоснования диаметров, а при правке трассы нагрузки легко забыть пересчитать.',
      recommendation: 'Вывести нагрузки на схемы (аксонометрию) или приложить таблицу расчёта участков.',
      bb: G.bboxAround(loads.map((l) => [l.x, l.y]), ctx.mm(1000)), points: loads.map((l) => [l.x, l.y]).slice(0, 200),
    });
  }
  const used = new Set();
  for (const L of loads) {
    const R = Math.max(L.t.hgt * 12, ctx.mm(1200));
    for (const [kind, sys] of [['cold', 'B1'], ['hot', 'T3']]) {
      const lu = L.lu[kind];
      if (!(lu > 0)) continue;
      // нагрузку проектировщик пишет рядом с текстом подписи диаметра
      let best = null, bd = Infinity;
      for (const lb of labels) {
        if (lb.sys !== sys) continue;
        const d = Math.hypot(lb.tx - L.x, lb.ty - L.y);
        if (d < bd) { bd = d; best = lb; }
      }
      if (!best || bd > Math.max(L.t.hgt * 8, best.text.hgt * 5)) continue;
      // неоднозначность: другая подпись той же системы с другим диаметром почти на том же расстоянии
      const rival = labels.some((lb) => lb !== best && lb.sys === sys && lb.d !== best.d && Math.hypot(lb.tx - L.x, lb.ty - L.y) < bd * 1.35);
      if (rival) continue;
      const key = `${best.x}|${best.y}|${lu}`;
      if (used.has(key)) continue;
      used.add(key);
      luCheck(ctx, lu, best, `Нагрузка «${L.t.str}» (ХВС-ГВС) у подписи «${best.text.str}».`, { pts: [[L.x, L.y]] });
    }
  }
}

// ---------------------------------------------------------------- стояки
function ruleRisers(ctx) {
  const rt = ctx.texts.filter((t) => /(KOLON|RISER|СТОЯК)\s*(NO|№)?\s*[:.]?/i.test(t.str) && /[A-ZА-Я]\d\.\d/i.test(t.str));
  const parsed = rt.map((t) => {
    const ids = (t.str.split(/NO\s*:|№/i)[1] || t.str).split('/').map((s) => s.trim());
    return { t, ids, x: t.bb[0], y: (t.bb[1] + t.bb[3]) / 2, lang: /RISER|POTABLE/i.test(t.str) ? 'en' : /СТОЯК/i.test(t.str) ? 'ru' : 'tr', raw: (t.str.split(/NO\s*:|№/i)[1] || '').trim() };
  });
  ctx.stats.riserLabels = parsed.length;
  // опечатки в номерах
  for (const p of parsed) {
    if (/\/-|-\/|\/\/|\s-\s?[A-Z]/.test(p.raw)) {
      ctx.add({
        rule: 'riser-typo', severity: 'minor', category: 'docs', confidence: 'Точно',
        title: `Опечатка в номере стояка: «${p.raw}»`,
        description: 'Лишний символ в обозначении стояка. При сопоставлении с аксонометрией и спецификацией такой номер не находится автоматически.',
        recommendation: 'Исправить обозначение.',
        bb: p.t.bb, points: [[p.x, p.y]],
      });
    }
  }
  // пары «турецкий — английский» рядом: номера должны совпадать
  const tr = parsed.filter((p) => p.lang === 'tr'), en = parsed.filter((p) => p.lang === 'en');
  const norm = (s) => s.replace(/[-\s]/g, '').replace(/^\//, '');
  for (const a of tr) {
    let best = null, bd = Infinity;
    for (const b of en) { const d = Math.hypot(a.x - b.x, a.y - b.y); if (d < bd) { bd = d; best = b; } }
    if (!best || bd > a.t.hgt * 6) continue;
    const ia = a.ids.map(norm).join('/'), ib = best.ids.map(norm).join('/');
    if (ia !== ib) {
      ctx.add({
        rule: 'riser-mismatch', severity: 'major', category: 'docs', confidence: 'Точно',
        title: `Номер стояка различается в двух языках: «${a.raw}» и «${best.raw}»`,
        description: 'В соседних подписях одного стояка (турецкой и английской) указаны разные номера. Аксонометрия, спецификация и исполнительная документация ссылаются на разные стояки: неверный монтаж ответвлений или ошибочная опрессовка.',
        recommendation: 'Привести обозначение к одному номеру по аксонометрической схеме.',
        bb: G.unionBox(a.t.bb, best.t.bb), points: [[a.x, a.y]],
      });
    }
    if (/SICAK|HOT|ГОРЯЧ/i.test(a.t.str) !== /SICAK|HOT|ГОРЯЧ/i.test(best.t.str)) {
      ctx.add({
        rule: 'riser-name', severity: 'minor', category: 'docs', confidence: 'Точно',
        title: `Наименование стояка ${a.raw} различается: «${a.t.str.split(/NO/i)[0].trim()}» / «${best.t.str.split(/NO/i)[0].trim()}»`,
        description: 'В одной подписи стояк назван стояком горячей воды, в другой — хозяйственно-питьевого водопровода. Стояк включает три трубопровода (В1/Т3/Т4), наименование должно быть одинаковым.',
        recommendation: 'Унифицировать наименование.',
        bb: G.unionBox(a.t.bb, best.t.bb), points: [[a.x, a.y]],
      });
    }
  }
  // дубли номеров внутри одного языка
  for (const group of [tr, en]) {
    const seen = new Map();
    for (const p of group) {
      const first = norm(p.ids[0] || '');
      if (!first) continue;
      if (seen.has(first)) {
        const o = seen.get(first);
        ctx.add({
          rule: 'riser-duplicate', severity: 'major', category: 'docs', confidence: 'Точно',
          title: `Номер стояка ${p.ids[0]} присвоен двум разным стоякам`,
          description: `Подписи «${o.raw}» и «${p.raw}» начинаются с одного номера В1, а стояки разные (расстояние ${Math.round(Math.hypot(o.x - p.x, o.y - p.y) * ctx.u / 1000)} м). Один из стояков не найдётся в спецификации и на схемах.`,
          recommendation: 'Перенумеровать стояки по единой системе.',
          bb: G.unionBox(o.t.bb, p.t.bb), points: [[o.x, o.y], [p.x, p.y]],
        });
      }
      seen.set(first, p);
    }
  }
  // диаметры стояков «Øa-Øb-Øc» (В1-Т3-Т4)
  const trip = ctx.texts.filter((t) => KB.parseDiameters(t.str).length === 3 && KB.LAYER_ROLES.riser.test(t.layer) || (KB.parseDiameters(t.str).length === 3 && /KOLYAZ|RISER|СТОЯК/i.test(t.layer)));
  const order = ctx.texts.some((t) => /В1\s*-\s*Т3\s*-\s*Т4|B1-T3-T4|\(C1-S3-S4\)/i.test(t.str)) ? 'B1-T3-T4' : 'B1-T3-T4';
  const loads = ctx.texts.filter((t) => KB.LAYER_ROLES.load.test(t.layer)).map((t) => ({ t, lu: KB.parseLoadUnits(t.str), x: (t.bb[0] + t.bb[2]) / 2, y: (t.bb[1] + t.bb[3]) / 2 })).filter((l) => l.lu);
  const labels = collectLabels(ctx);
  ctx.stats.riserDiameterLabels = trip.length;
  for (const t of trip) {
    const [b1, t3, t4] = KB.parseDiameters(t.str);
    const cx = (t.bb[0] + t.bb[2]) / 2, cy = (t.bb[1] + t.bb[3]) / 2;
    if (t4 > t3) {
      ctx.add({
        rule: 'circ-gt-supply', severity: 'major', category: 'hydraulics', confidence: 'Точно',
        title: `Стояк ${t.str}: циркуляционный Т4 (Ø${t4}) больше подающего Т3 (Ø${t3})`,
        description: 'Циркуляционный трубопровод несёт только расход циркуляции, он не может быть больше подающего. Скорее всего, перепутан порядок диаметров в подписи.',
        recommendation: 'Проверить подпись и аксонометрию; Т4 обычно на 1–2 типоразмера меньше Т3.',
        bb: t.bb, points: [[cx, cy]],
      });
    } else if (t4 === t3 && t3 >= 25) {
      ctx.add({
        rule: 'circ-eq-supply', severity: 'minor', category: 'hydraulics', confidence: 'Вероятно',
        title: `Стояк ${t.str}: циркуляция Т4 равна подаче Т3 (Ø${t3})`,
        description: 'Циркуляционный трубопровод того же диаметра, что и подающий, обычно завышен. Расход циркуляции невелик (10–30% расчётного расхода ГВС), а лишний объём воды увеличивает теплопотери и время прогрева.',
        recommendation: 'Подобрать Т4 по расходу циркуляции (СП 30.13330) и скорости 0,2–0,5 м/с; как правило, на 1–2 типоразмера меньше Т3.',
        bb: t.bb, points: [[cx, cy]],
      });
    }
    // нагрузка на стояк
    let L = null, bd = Infinity;
    for (const l of loads) { const d = Math.hypot(l.x - cx, l.y - cy); if (d < bd) { bd = d; L = l; } }
    if (L && bd < Math.max(t.hgt * 10, ctx.mm(3000))) {
      if (L.lu.cold) luCheck(ctx, L.lu.cold, { d: b1, sys: 'B1', x: cx, y: cy, material: materialNear(ctx, cx, cy) || 'steel', text: t }, `Стояк «${t.str}», нагрузка «${L.t.str}».`);
      if (L.lu.hot) luCheck(ctx, L.lu.hot, { d: t3, sys: 'T3', x: cx, y: cy, material: materialNear(ctx, cx, cy) || 'steel', text: t }, `Стояк «${t.str}», нагрузка «${L.t.str}».`);
    }
    // подводка к стояку: сам стояк находится по выноске от подписи
    const rp = riserPointFromText(ctx, t);
    if (rp) {
      for (const [sys, dr] of [['B1', b1], ['T3', t3]]) {
        // Подводкой считаем только трубу, которая упирается в кружок стояка, и её продолжение без ответвлений
        const feedPrims = riserFeedPrims(ctx, rp, sys);
        if (!feedPrims.size) continue;
        let fl = null, fd = Infinity;
        for (const lb of labels) {
          if (lb.sys !== sys || !feedPrims.has(lb.seg.pi)) continue;
          const d = Math.hypot(lb.x - rp[0], lb.y - rp[1]);
          if (d < fd) { fd = d; fl = lb; }
        }
        if (!fl || fd > ctx.mm(2500) || fl.d === dr) continue;
        const sysRu = sys === 'T3' ? 'Т3' : 'В1';
        if (fl.d < dr) {
          ctx.add({
            rule: 'feed-lt-riser', severity: 'major', category: 'hydraulics', confidence: 'Вероятно',
            title: `${sysRu}: подводка Ø${fl.d} к стояку меньше диаметра стояка Ø${dr}`,
            description: `Стояк «${t.str}»${L ? ` (нагрузка ${L.t.str})` : ''}: участок ${sys === 'T3' ? 'горячей' : 'холодной'} воды, примыкающий к стояку, подписан Ø${fl.d} (${Math.round(fd * ctx.u)} мм от стояка), стояк — Ø${dr}. По ходу воды диаметр не уменьшают перед участком с той же нагрузкой: пропускную способность стояка ограничит подводка.`,
            recommendation: `Принять подводку не меньше Ø${dr} (или уменьшить стояк по расчёту) и согласовать подписи плана и аксонометрии.`,
            norm: 'СП 30.13330.2020 / СП РК 4.01-101-2012 (гидравлический расчёт)',
            bb: G.bboxAround([[fl.x, fl.y], rp], ctx.mm(1500)), points: [[fl.x, fl.y], rp],
          });
        } else {
          ctx.add({
            rule: 'feed-ne-riser', severity: 'minor', category: 'hydraulics', confidence: 'Вероятно',
            title: `${sysRu}: подводка Ø${fl.d}, а стояк Ø${dr} — диаметры одного участка не согласованы`,
            description: `Стояк «${t.str}»${L ? ` (нагрузка ${L.t.str})` : ''}: примыкающий участок подписан Ø${fl.d}${L ? ', нагрузка на нём та же' : ''}. Одинаковый расход в трубе одного назначения не требует перехода на меньший диаметр у основания стояка: либо подводка завышена, либо стояк занижен. Это признак того, что план и расчёт не сверены.`,
            recommendation: 'Сверить с гидравлическим расчётом и аксонометрией; привести подписи к одному значению.',
            bb: G.bboxAround([[fl.x, fl.y], rp], ctx.mm(1500)), points: [[fl.x, fl.y], rp],
          });
        }
      }
    }
  }
}

/** Точка стояка: конец выноски, начинающейся у подписи стояка. */
function riserPointFromText(ctx, t) {
  if (!ctx.leaderIndex) {
    ctx.leaderIndex = new Map();
    for (const p of ctx.prims) {
      if (p.k !== K_LINE || p.closed || p.circle) continue;
      if (!ctx.leaderIndex.has(p.layer)) ctx.leaderIndex.set(p.layer, []);
      ctx.leaderIndex.get(p.layer).push(p);
    }
  }
  const lines = ctx.leaderIndex.get(t.layer) || [];
  const tol = ctx.mm(5);
  const pad = t.hgt * 2;
  const inBox = (x, y) => x >= t.bb[0] - pad && x <= t.bb[2] + pad && y >= t.bb[1] - pad && y <= t.bb[3] + pad;
  const ends = (p) => [[p.pts[0], p.pts[1]], [p.pts[p.pts.length - 2], p.pts[p.pts.length - 1]]];
  const visited = new Set();
  // Полка выноски может проходить над/под текстом, а не начинаться у него: ищем сегменты, пересекающие рамку
  const bx = [t.bb[0] - pad, t.bb[1] - pad, t.bb[2] + pad, t.bb[3] + pad];
  const segHitsBox = (p) => {
    for (let i = 0; i + 3 < p.pts.length; i += 2) {
      const x1 = p.pts[i], y1 = p.pts[i + 1], x2 = p.pts[i + 2], y2 = p.pts[i + 3];
      if (Math.max(x1, x2) < bx[0] || Math.min(x1, x2) > bx[2] || Math.max(y1, y2) < bx[1] || Math.min(y1, y2) > bx[3]) continue;
      if (inBox(x1, y1) || inBox(x2, y2)) return true;
      // отрезок пересекает рамку: проверка по 9 точкам достаточна для коротких рамок
      for (let k = 1; k < 16; k++) { const f = k / 16; if (inBox(x1 + (x2 - x1) * f, y1 + (y2 - y1) * f)) return true; }
    }
    return false;
  };
  let frontier = lines.filter(segHitsBox);
  frontier.forEach((p) => visited.add(p));
  const pts = [];
  while (frontier.length) {
    const next = [];
    for (const p of frontier) {
      for (const e of ends(p)) {
        pts.push(e);
        for (const q of lines) {
          if (visited.has(q)) continue;
          if (ends(q).some(([x, y]) => Math.hypot(x - e[0], y - e[1]) <= tol)) { visited.add(q); next.push(q); }
        }
      }
    }
    frontier = next;
    if (visited.size > 30) break;
  }
  const cx = (t.bb[0] + t.bb[2]) / 2, cy = (t.bb[1] + t.bb[3]) / 2;
  let far = null, fd = 0;
  for (const p of pts) { const d = Math.hypot(p[0] - cx, p[1] - cy); if (d > fd) { fd = d; far = p; } }
  return far && fd > t.hgt * 4 ? far : null;
}

/** Индексы примитивов системы sys, подходящих к кружкам стояка у точки rp (до первого разветвления). */
function riserFeedPrims(ctx, rp, sys) {
  const out = new Set();
  const segs = ctx.pipeSegs || [];
  if (!segs.length) return out;
  const grid = ctx.pipeGrid || (ctx.pipeGrid = G.segGrid(segs, ctx.mm(1500)));
  const circles = [];
  for (const p of ctx.prims) {
    if (p.k !== K_LINE || !p.circle) continue;
    // только условные обозначения стояков: кружки смесителей/трапов рядом дают ложные «подводки»
    if (!KB.LAYER_ROLES.riser.test(p.layer) && !/KOL|RISER|СТОЯК/i.test(p.layer)) continue;
    const x = (p.bb[0] + p.bb[2]) / 2, y = (p.bb[1] + p.bb[3]) / 2;
    if (Math.hypot(x - rp[0], y - rp[1]) <= ctx.mm(1200)) circles.push({ x, y, r: p.circle.r });
  }
  if (!circles.length) return out;
  const tol = ctx.mm(5);
  const near = (x, y, r) => [...grid.near(x, y, r)];
  let frontier = [];
  for (const c of circles) {
    for (const s of near(c.x, c.y, c.r + ctx.mm(150))) {
      if (s.sys !== sys) continue;
      const e0 = Math.hypot(s.x0 - c.x, s.y0 - c.y), e1 = Math.hypot(s.x1 - c.x, s.y1 - c.y);
      const d = Math.min(e0, e1);
      if (d <= c.r + ctx.mm(150)) frontier.push({ s, from: e0 < e1 ? [s.x1, s.y1] : [s.x0, s.y0] });
    }
  }
  const seen = new Set();
  for (let depth = 0; depth < 4 && frontier.length; depth++) {
    const next = [];
    for (const { s, from } of frontier) {
      if (seen.has(s)) continue;
      seen.add(s); out.add(s.pi);
      // соседние сегменты той же системы в свободном конце; если их больше одного — тройник, дальше не идём
      const cont = near(from[0], from[1], tol).filter((q) => q !== s && q.sys === sys && !seen.has(q) &&
        (Math.hypot(q.x0 - from[0], q.y0 - from[1]) <= tol || Math.hypot(q.x1 - from[0], q.y1 - from[1]) <= tol));
      const tee = near(from[0], from[1], tol).some((q) => q !== s && q.sys === sys && distSeg(from[0], from[1], q.x0, q.y0, q.x1, q.y1) <= tol &&
        Math.hypot(q.x0 - from[0], q.y0 - from[1]) > tol && Math.hypot(q.x1 - from[0], q.y1 - from[1]) > tol);
      if (tee || cont.length !== 1) continue;
      const q = cont[0];
      next.push({ s: q, from: Math.hypot(q.x0 - from[0], q.y0 - from[1]) <= tol ? [q.x1, q.y1] : [q.x0, q.y0] });
    }
    frontier = next;
  }
  return out;
}

function riserSymbols(ctx) {
  if (ctx.risers) return ctx.risers;
  const pts = [];
  for (const p of ctx.prims) {
    if (p.k !== K_LINE || !p.circle) continue;
    if (!KB.LAYER_ROLES.riser.test(p.layer) && !/KOL$|KOL[^A-Z]/i.test(p.layer)) continue;
    pts.push({ x: (p.bb[0] + p.bb[2]) / 2, y: (p.bb[1] + p.bb[3]) / 2, layer: p.layer });
  }
  ctx.risers = G.cluster(pts, ctx.mm(500)).map((g) => ({ x: g.reduce((s, p) => s + p.x, 0) / g.length, y: g.reduce((s, p) => s + p.y, 0) / g.length, n: g.length, layers: [...new Set(g.map((p) => p.layer))] }));
  return ctx.risers;
}

function ruleRiserValves(ctx) {
  const risers = riserSymbols(ctx);
  ctx.stats.riserSymbols = risers.length;
  if (!risers.length) return;
  const vg = new G.Grid(ctx.mm(1500));
  let valves = 0;
  for (const p of ctx.prims) if (p.k !== K_TEXT && KB.LAYER_ROLES.valve.test(p.layer)) { vg.insertBox(p, p.bb[0], p.bb[1], p.bb[2], p.bb[3]); valves++; }
  if (!valves) {
    ctx.add({ rule: 'no-valves', severity: 'major', category: 'equipment', confidence: 'Вероятно', title: 'На плане не найдено ни одной запорной арматуры', description: 'Слой арматуры не распознан или пуст.', recommendation: 'Показать запорную арматуру на вводе, ответвлениях и у основания стояков.', bb: null });
    return;
  }
  // Стояк — только обозначение с подписью (выноской): кружки насосов и арматуры на тех же слоях не считаем
  const labelTexts = ctx.texts.filter((t) => /KOLON|RISER|СТОЯК/i.test(t.str) || KB.parseDiameters(t.str).length === 3);
  const labelled = [];
  for (const t of labelTexts) {
    const rp = riserPointFromText(ctx, t);
    if (rp) labelled.push({ rp, t });
  }
  const nameOf = (r) => {
    const near = labelled.filter((l) => Math.hypot(l.rp[0] - r.x, l.rp[1] - r.y) <= ctx.mm(1500));
    const named = near.find((l) => /NO[:\s]/i.test(l.t.str));
    return near.length ? (named ? named.t.str.replace(/^.*NO[:\s]*/i, '') : near[0].t.str) : null;
  };
  const candidates = labelled.length ? risers.filter((r) => nameOf(r) !== null) : risers;
  ctx.stats.labelledRisers = candidates.length;
  const without = candidates.filter((r) => !vg.near(r.x, r.y, ctx.mm(1500)).size);
  const sheet = ctx.texts.map((t) => t.str).join(' ');
  const lowest = /-\s*3\s*\.?\s*(KAT|ЭТАЖ|LEVEL)|LEVEL-3|-3-ГО|ПОДВАЛ|BODRUM|BASEMENT/i.test(sheet);
  for (const r of without) {
    ctx.add({
      rule: 'riser-no-valve', severity: 'major', category: 'equipment', confidence: 'Вероятно',
      title: `Стояк ${nameOf(r) || ''} без запорной арматуры у основания`.replace('  ', ' '),
      description: `В радиусе 1,5 м от стояка (${r.n} трубопровод(а) на слоях ${r.layers.join(', ')}) не показано ни крана, ни задвижки.${lowest ? ' Лист — нижний уровень, здесь стояки начинаются, отключающая арматура и спускные краны нужны у основания каждого стояка.' : ''} Без них стояк нельзя отключить для ремонта, не останавливая всю систему.`,
      recommendation: 'Установить шаровые краны на В1, Т3, Т4 у основания стояка и спускник (дренажный кран) в нижней точке; на Т4 — балансировочный/термостатический клапан.',
      norm: 'СП 30.13330.2020 / СП РК 4.01-101-2012 (запорная арматура у основания стояков)',
      bb: [r.x - ctx.mm(1500), r.y - ctx.mm(1500), r.x + ctx.mm(1500), r.y + ctx.mm(1500)], points: [[r.x, r.y]],
    });
  }
}

// ---------------------------------------------------------------- ГВС: тупики, циркуляция
function ruleHotDeadEnds(ctx) {
  const segs = ctx.pipeSegs || [];
  const hot = segs.filter((s) => s.sys === 'T3');
  const circ = segs.filter((s) => s.sys === 'T4');
  if (!hot.length) return;
  if (!circ.length) {
    ctx.add({
      rule: 'no-circulation', severity: 'critical', category: 'hydraulics', confidence: 'Вероятно',
      title: 'Система ГВС без циркуляционного трубопровода',
      description: 'Есть подающие трубопроводы Т3, циркуляционные Т4 не найдены. Вода в тупиковых участках остывает ниже 60 °C (риск легионеллы), у приборов долго идёт холодная вода.',
      recommendation: 'Предусмотреть циркуляцию Т4 по магистралям и стоякам.',
      norm: 'СП 30.13330.2020 / СП РК 4.01-101-2012; DVGW W 551 (тупиковые участки ГВС)',
      bb: null,
    });
    return;
  }
  const cg = G.segGrid(circ, ctx.mm(1500));
  const D = ctx.mm(900);
  const accompanied = (s) => {
    const mx = (s.x0 + s.x1) / 2, my = (s.y0 + s.y1) / 2;
    for (const c of cg.near(mx, my, D)) if (distSeg(mx, my, c.x0, c.y0, c.x1, c.y1) <= D && (s.len < ctx.mm(400) || G.parallel(s, c, 20))) return true;
    return false;
  };
  const lonely = hot.filter((s) => !accompanied(s));
  // группируем соседние «одинокие» участки
  const pts = lonely.map((s) => ({ x: (s.x0 + s.x1) / 2, y: (s.y0 + s.y1) / 2, s }));
  const labels = collectLabels(ctx);
  for (const grp of G.cluster(pts, ctx.mm(1200))) {
    const L = grp.reduce((a, p) => a + p.s.len, 0) * ctx.u / 1000;
    if (L < 6) continue;
    let d = 20;
    const near = labels.filter((l) => l.sys === 'T3' && grp.some((p) => Math.hypot(l.x - p.x, l.y - p.y) < ctx.mm(2500)));
    if (near.length) d = Math.max(...near.map((l) => l.d));
    const mat = near[0]?.material || 'steel';
    const V = KB.litresPerMetre(d, mat) * L;
    if (V <= 3) continue;
    const gp = grp.flatMap((p) => [[p.s.x0, p.s.y0], [p.s.x1, p.s.y1]]);
    ctx.add({
      rule: 'dhw-deadend', severity: V > 6 ? 'major' : 'minor', category: 'hydraulics', confidence: 'Вероятно',
      title: `Тупиковый участок Т3 ≈${L.toFixed(1)} м без циркуляции (объём ≈${V.toFixed(1)} л > 3 л)`,
      description: `На участке горячей воды нет параллельного циркуляционного трубопровода Т4 в пределах 0,9 м. При Ø${d} (${mat === 'ppr' ? 'PP-R' : 'сталь'}) объём воды ≈${V.toFixed(1)} л. Правило «3 литров» (DVGW W 551, EN 806-2): тупик большего объёма остывает между водоразборами, у прибора долго идёт холодная вода, растёт риск легионеллы.`,
      recommendation: 'Довести циркуляцию до конца участка (или до ответвления ≤3 л), либо применить саморегулирующийся греющий кабель.',
      norm: 'DVGW W 551; EN 806-2; СП 30.13330.2020 / СП РК 4.01-101-2012',
      bb: G.bboxAround(gp, ctx.mm(800)), points: [[grp[0].x, grp[0].y]],
    });
  }
}

function ruleDhwRequirements(ctx) {
  const all = ctx.texts.map((t) => t.str).join('\n');
  const hasHot = (ctx.pipeSegs || []).some((s) => s.sys === 'T3');
  const hasCirc = (ctx.pipeSegs || []).some((s) => s.sys === 'T4');
  if (hasCirc && !/balans|balanc|termostat|thermostat|STAD|MTCV|TBV|CIRCON|балансир|термостатич|регулятор\s+температ/i.test(all)) {
    ctx.add({
      rule: 'no-balancing', severity: 'major', category: 'equipment', confidence: 'Вероятно',
      title: 'Не показаны балансировочные (термостатические) клапаны на циркуляции Т4',
      description: 'На листе нет ни одной балансировочной или термостатической арматуры циркуляции. Без увязки циркуляционных колец вода циркулирует по ближайшим стоякам, а в дальних температура падает ниже 55–60 °C.',
      recommendation: 'Установить на каждом циркуляционном стояке/ветке термостатический клапан (MTCV, CIRCON и т. п.) или ручной балансировочный клапан с измерительными ниппелями, отразить в легенде.',
      norm: 'СП 30.13330.2020 / СП РК 4.01-101-2012 (увязка циркуляционных колец); DVGW W 553',
      bb: null,
    });
  }
  if (hasHot && !/IZOLASYON|INSUL|ИЗОЛЯЦ|теплоизол|ARMAFLEX|K-FLEX|ENERGOFLEX/i.test(all) && !ctx.prims.some((p) => KB.LAYER_ROLES.insulation.test(p.layer))) {
    ctx.add({ rule: 'no-insulation', severity: 'major', category: 'equipment', confidence: 'Вероятно', title: 'Не указана тепловая изоляция трубопроводов Т3/Т4', description: 'Нет ни условного обозначения, ни примечания по изоляции.', recommendation: 'Указать тип и толщину изоляции (СП 61.13330).', norm: 'СП 61.13330.2012', bb: null });
  }
  const inlet = ctx.texts.find((t) => /ŞEHİR|SEHIR|ŞEBEKE|SEBEKE|CITY\s*(MAIN|WATER)|ГОРОДСК|ВВОД\s+ВОДОПР|MAIN\s+INLET/i.test(t.str));
  if (inlet && !/SAYAÇ|SAYAC|METER|СЧ[ЕЁ]ТЧИК|ВОДОМЕР|РАСХОДОМЕР|ВОДОМЕРН/i.test(all)) {
    ctx.add({
      rule: 'no-meter', severity: 'major', category: 'equipment', confidence: 'Вероятно',
      title: 'Ввод от городской сети без водомерного узла',
      description: `Подпись «${inlet.str}» указывает на ввод от городской сети, но на листе не показан водомерный узел (счётчик, фильтр, обводная линия с опломбированной задвижкой).`,
      recommendation: 'Показать водомерный узел по СП 30.13330 (или дать ссылку на лист, где он есть). Для зданий с пожарным водопроводом — обвод с электрозадвижкой.',
      norm: 'СП 30.13330.2020 / СП РК 4.01-101-2012 (водомерные узлы)',
      bb: inlet.bb, points: [[inlet.x, inlet.y]],
    });
  }
  if (inlet && !/ÇEK|CEK\s*VALF|CHECK\s*VALVE|ОБРАТН|BACKFLOW|GERİ\s*TEPME|ДИСКОННЕКТОР/i.test(all)) {
    ctx.add({
      rule: 'no-backflow', severity: 'minor', category: 'equipment', confidence: 'Предположение',
      title: 'Нет обозначения обратного клапана/защиты от обратного тока на вводе',
      description: 'В легенде и подписях не найдено обратных клапанов. Если они есть только графикой, в легенде их нет, и арматуру нельзя однозначно идентифицировать.',
      recommendation: 'Дополнить легенду всеми применёнными видами арматуры: обратный клапан, редуктор давления, фильтр, спускник.',
      bb: inlet.bb, points: [[inlet.x, inlet.y]],
    });
  }
}

// ---------------------------------------------------------------- оборудование: марки
function ruleEquipmentTags(ctx) {
  const tagRe = /^([A-Z]{1,5})-(\d{1,3})([A-Z]{0,3})$/;
  const tags = ctx.texts.filter((t) => tagRe.test(t.str.trim()) && !KB.LAYER_ROLES.architecture.test(t.layer));
  const names = ctx.texts.filter((t) => !tagRe.test(t.str.trim()) && t.str.length > 2 && t.str.length < 40 && !KB.LAYER_ROLES.architecture.test(t.layer) && !KB.parseDiameters(t.str).length && /[a-zа-я]/i.test(t.str));
  const byTag = new Map();
  for (const t of tags) {
    const k = t.str.trim();
    if (!byTag.has(k)) byTag.set(k, []);
    byTag.get(k).push(t);
  }
  ctx.stats.equipmentTags = byTag.size;
  for (const [k, list] of byTag) {
    if (list.length < 2) continue;
    const pts = list.map((t) => [(t.bb[0] + t.bb[2]) / 2, (t.bb[1] + t.bb[3]) / 2]);
    ctx.add({
      rule: 'tag-duplicate', severity: 'major', category: 'equipment', confidence: 'Точно',
      title: `Марка оборудования ${k} присвоена ${list.length} разным аппаратам`,
      description: 'Одинаковой позицией помечено несколько единиц оборудования. Спецификация, заказ и пусконаладка по позициям становятся неоднозначными; при двух линиях водоподготовки разные аппараты сливаются в одну позицию.',
      recommendation: `Присвоить уникальные позиции (например, ${k}.1, ${k}.2) и сверить со спецификацией.`,
      bb: G.bboxAround(pts, ctx.mm(600)), points: pts,
    });
  }
  // марка ↔ наименование: обе надписи внутри одного условного обозначения (окружности) аппарата
  const circles = ctx.prims.filter((p) => p.k === K_LINE && p.circle && p.circle.r > ctx.mm(150) && p.circle.r < ctx.mm(2500));
  for (const t of tags) {
    const pref = tagRe.exec(t.str.trim())[1];
    const rule = KB.EQUIPMENT_PREFIX.find((r) => r.prefix.test(pref));
    if (!rule) continue;
    const cx = (t.bb[0] + t.bb[2]) / 2, cy = (t.bb[1] + t.bb[3]) / 2;
    let host = null;
    for (const c of circles) {
      const ox = (c.bb[0] + c.bb[2]) / 2, oy = (c.bb[1] + c.bb[3]) / 2;
      if (Math.hypot(cx - ox, cy - oy) < c.circle.r && (!host || c.circle.r < host.circle.r)) host = c;
    }
    if (!host) continue;
    const ox = (host.bb[0] + host.bb[2]) / 2, oy = (host.bb[1] + host.bb[3]) / 2;
    const inside = names.filter((n) => Math.hypot((n.bb[0] + n.bb[2]) / 2 - ox, (n.bb[1] + n.bb[3]) / 2 - oy) < host.circle.r && KB.EQUIPMENT_PREFIX.some((r) => r.words.test(n.str)));
    if (!inside.length || inside.some((n) => rule.words.test(n.str))) continue;
    const best = inside[0];
    const actual = KB.EQUIPMENT_PREFIX.find((r) => r.words.test(best.str));
    ctx.add({
      rule: 'tag-mismatch', severity: 'major', category: 'equipment', confidence: 'Точно',
      title: `Марка ${t.str} стоит на аппарате «${best.str}»`,
      description: `Префикс «${pref}» в системе маркировки листа означает ${rule.name}, а в том же условном обозначении подписан ${actual ? actual.name : 'другой аппарат'} («${best.str}»). При заказе по позиции будет поставлено не то оборудование.`,
      recommendation: 'Исправить марку по спецификации оборудования.',
      bb: host.bb, points: [[cx, cy]],
    });
  }
}

// ---------------------------------------------------------------- терминология и шрифты
function ruleTerminology(ctx) {
  const seen = new Set();
  for (const t of ctx.texts) {
    for (const r of KB.TERMINOLOGY) {
      if (!r.re.test(t.str)) continue;
      const key = r.fix + '|' + t.str;
      if (seen.has(key)) continue;
      seen.add(key);
      ctx.add({
        rule: 'terminology', severity: 'minor', category: 'docs', confidence: 'Точно',
        title: `Ошибка в русском тексте: «${t.str}»`,
        description: `${r.why}. Для объекта в Казахстане русский текст — юридически значимая часть документации.`,
        recommendation: `Заменить на «${r.fix}».`,
        bb: t.bb, points: [[t.x, t.y]],
      });
    }
  }
}

function ruleShxFonts(ctx) {
  const used = new Map();
  for (const t of ctx.texts) {
    const st = ctx.builder.styles.get(String(t.style || '').toUpperCase());
    if (!st || st.kind === 'plain') continue;
    if (!used.has(st.font)) used.set(st.font, []);
    used.get(st.font).push(t);
  }
  if (!used.size) return;
  const all = [...used.values()].flat();
  ctx.add({
    rule: 'shx-cyrillic', severity: 'minor', category: 'cad', confidence: 'Точно',
    title: `Русский текст набран латиницей под SHX-шрифты ${[...used.keys()].join(', ')} (${all.length} надписей)`,
    description: 'Надписи вроде «VOLOEN\\J COEOPQOCOE» превращаются в «ХОЛОДНЫЙ ВОДОПРОВОД» только при наличии этих SHX-шрифтов. В любом другом просмотрщике, при экспорте в PDF без шрифта и при копировании текста документ нечитаем, а поиск по тексту не работает. DWG Inspector перекодирует такие надписи автоматически.',
    recommendation: 'Перевести стили на TTF/Unicode-шрифты (GOST type A/B, Arial) и перенабрать тексты.',
    bb: G.bboxAround(all.map((t) => [t.x, t.y]), ctx.mm(500)), points: all.map((t) => [t.x, t.y]).slice(0, 100),
  });
}

// ---------------------------------------------------------------- подоснова, качество DWG
function ruleUnderlay(ctx) {
  const arch = ctx.texts.filter((t) => KB.LAYER_ROLES.architecture.test(t.layer) && /[A-ZА-ЯİŞĞÜÖÇ]{3,}/.test(t.str) && t.str.length >= 4);
  const byStr = new Map();
  for (const t of arch) { const k = t.str.trim(); if (!byStr.has(k)) byStr.set(k, []); byStr.get(k).push(t); }
  const offsets = [];
  for (const list of byStr.values()) {
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const a = list[i], b = list[j];
      if (a.layer === b.layer) continue;
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (d > ctx.mm(20) && d < ctx.mm(2500)) offsets.push({ a, b, d });
    }
  }
  const layerPairs = new Map();
  for (const o of offsets) {
    const k = [o.a.layer, o.b.layer].sort().join(' ↔ ');
    if (!layerPairs.has(k)) layerPairs.set(k, []);
    layerPairs.get(k).push(o);
  }
  for (const [k, list] of layerPairs) {
    if (list.length < 5) continue;
    const ds = list.map((o) => o.d * ctx.u).sort((a, b) => a - b);
    const pts = list.map((o) => [o.a.x, o.a.y]);
    // преобладающий вектор смещения (с округлением до 50 мм)
    const vec = new Map();
    for (const o of list) {
      const [la, lb] = o.a.layer < o.b.layer ? [o.a, o.b] : [o.b, o.a];
      const k = `${Math.round((lb.x - la.x) * ctx.u / 50) * 50},${Math.round((lb.y - la.y) * ctx.u / 50) * 50}`;
      vec.set(k, (vec.get(k) || 0) + 1);
    }
    const top = [...vec.entries()].sort((a, b) => b[1] - a[1])[0];
    ctx.add({
      rule: 'double-underlay', severity: 'major', category: 'docs', confidence: 'Вероятно',
      title: `Две архитектурные подосновы: ${list.length} наименований помещений продублированы со смещением ${Math.round(ds[0])}–${Math.round(ds[ds.length - 1])} мм`,
      description: `Одни и те же наименования помещений есть на слоях «${k}» и стоят со смещением (чаще всего встречается вектор ${top[0]} мм — ${top[1]} раз). Значит, в файл вставлены две разные версии архитектуры (вероятно, вставленный внешний файл MIM_* и старая копия). Трассировка сетей привязана к одной из версий, и неизвестно, к актуальной ли: стояки и выпуски могут попасть в стены и проёмы.`,
      recommendation: 'Оставить одну актуальную подоснову (внешняя ссылка на текущий архитектурный лист), удалить старую, проверить привязку стояков и проходов.',
      bb: G.bboxAround(pts, ctx.mm(1000)), points: pts.slice(0, 60),
    });
  }
}

function ruleCadHygiene(ctx) {
  const pipeLayers = [...ctx.sysOfLayer.entries()].filter(([, s]) => s).map(([n]) => n);
  // размеры на слоях трубопроводов
  const dimsOnPipes = ctx.doc.db.entities.filter((e) => e.type === 'DIMENSION' && pipeLayers.includes(e.layer));
  if (dimsOnPipes.length) {
    const pts = dimsOnPipes.map((e) => [e.definitionPoint.x, e.definitionPoint.y]);
    ctx.add({
      rule: 'dims-on-pipe-layer', severity: 'minor', category: 'cad', confidence: 'Точно',
      title: `Размеры (${dimsOnPipes.length} шт.) на слое трубопровода «${[...new Set(dimsOnPipes.map((e) => e.layer))].join(', ')}»`,
      description: 'Размеры лежат на слое сети. Подсчёт длин по слою захватывает служебную геометрию, а отключение слоя сети скрывает размеры.',
      recommendation: 'Перенести размеры на слой оформления.',
      bb: G.bboxAround(pts, ctx.mm(1500)), points: pts,
    });
  }
  // блоки на слоях MEP
  const mepInserts = ctx.doc.db.entities.filter((e) => e.type === 'INSERT' && /^MEK|MEP|^ВК|^ОВ/i.test(e.layer)).length;
  const mepPrims = ctx.prims.filter((p) => /^MEK|MEP/i.test(p.layer)).length;
  if (mepPrims > 500 && mepInserts === 0) {
    ctx.add({
      rule: 'exploded', severity: 'minor', category: 'cad', confidence: 'Точно',
      title: 'Оборудование и арматура выполнены расчленёнными примитивами (0 блоков на слоях MEK)',
      description: `На слоях инженерных систем ${mepPrims} примитивов и ни одного блока. Количество кранов, приборов и аппаратов не подсчитать автоматически (атрибутов нет), спецификацию сверяют вручную, повторное использование узлов невозможно.`,
      recommendation: 'Заменить арматуру и оборудование блоками с атрибутами (марка, Ду, тип), спецификацию формировать по атрибутам.',
      bb: null,
    });
  }
  // переопределение цвета на слоях сетей
  const overrides = ctx.doc.db.entities.filter((e) => pipeLayers.includes(e.layer) && e.colorIndex !== 256 && e.colorIndex !== undefined && e.type !== 'DIMENSION');
  if (overrides.length > 10) {
    ctx.add({
      rule: 'color-override', severity: 'info', category: 'cad', confidence: 'Точно',
      title: `Цвет объектов трубопроводов задан вручную, а не «ПоСлою» (${overrides.length} шт.)`,
      description: 'Цвет определяет толщину пера в monochrome/CTB-печати. Объекты с собственным цветом печатаются иначе, чем остальная сеть.',
      recommendation: 'Выполнить SETBYLAYER для слоёв сетей.',
      bb: null,
    });
  }
  // нулевые отрезки
  const zero = ctx.doc.db.entities.filter((e) => e.type === 'LINE' && Math.hypot(e.endPoint.x - e.startPoint.x, e.endPoint.y - e.startPoint.y) < 1e-6);
  if (zero.length > 5) ctx.add({ rule: 'zero-length', severity: 'info', category: 'cad', confidence: 'Точно', title: `Отрезки нулевой длины: ${zero.length} шт.`, description: 'Мусорная геометрия, мешает привязкам и топологическим проверкам.', recommendation: 'Удалить (OVERKILL / PURGE).', bb: G.bboxAround(zero.map((e) => [e.startPoint.x, e.startPoint.y]), ctx.mm(1000)), points: zero.map((e) => [e.startPoint.x, e.startPoint.y]).slice(0, 100) });
}

function ruleHeating(ctx) {
  const s = ctx.stats.systems || {};
  if (s.T1 && s.T2 && s.T2.lengthM < s.T1.lengthM * 0.5) {
    ctx.add({
      rule: 'heat-return', severity: 'minor', category: 'cad', confidence: 'Вероятно',
      title: `Обратные трубопроводы теплоснабжения на своём слое: ${s.T2.lengthM} м при ${s.T1.lengthM} м подающих`,
      description: `Слой обратки (${s.T2.layers.join(', ')}) содержит в ${(s.T1.lengthM / Math.max(0.1, s.T2.lengthM)).toFixed(1)} раза меньше трубопроводов, чем слой подачи (${s.T1.layers.join(', ')}). Обратные линии либо выполнены на других слоях (условное обозначение по слою не работает), либо не показаны.`,
      recommendation: 'Перенести обратные трубопроводы на слой Т2 и проверить полноту схемы теплового пункта.',
      bb: null,
    });
  }
}

function ruleOutsideFrame(ctx) {
  // рамка листа: наибольший замкнутый прямоугольник
  let frame = null, best = 0;
  for (const p of ctx.prims) {
    if (p.k !== K_LINE || !(p.closed || (p.pts.length >= 10 && p.pts[0] === p.pts[p.pts.length - 2] && p.pts[1] === p.pts[p.pts.length - 1]))) continue;
    if (p.pts.length > 12) continue;
    const a = polygonArea(p.pts);
    if (a > best) { best = a; frame = p; }
  }
  if (!frame) return;
  const all = ctx.prims;
  const W = frame.bb[2] - frame.bb[0], H = frame.bb[3] - frame.bb[1];
  const ext = all.reduce((e, p) => [Math.min(e[0], p.bb[0]), Math.min(e[1], p.bb[1]), Math.max(e[2], p.bb[2]), Math.max(e[3], p.bb[3])], [Infinity, Infinity, -Infinity, -Infinity]);
  if (W * H < (ext[2] - ext[0]) * (ext[3] - ext[1]) * 0.15) return;
  const out = all.filter((p) => p.bb[2] < frame.bb[0] || p.bb[0] > frame.bb[2] || p.bb[3] < frame.bb[1] || p.bb[1] > frame.bb[3]);
  if (out.length < 3) return;
  const layers = [...new Set(out.map((p) => p.layer))];
  const pts = out.map((p) => [(p.bb[0] + p.bb[2]) / 2, (p.bb[1] + p.bb[3]) / 2]);
  ctx.add({
    rule: 'outside-frame', severity: 'info', category: 'cad', confidence: 'Точно',
    title: `Объекты за пределами рамки листа: ${out.length} примитивов`,
    description: `Вне рамки лежит геометрия на слоях: ${layers.slice(0, 8).join(', ')}${layers.length > 8 ? '…' : ''}. «Показать всё» и печать по границам работают неверно, в спецификацию могут попасть неучтённые элементы.`,
    recommendation: 'Удалить или перенести на отдельный лист/вид.',
    bb: G.bboxAround(pts, ctx.mm(2000)), points: pts.slice(0, 50),
  });
}

// ---------------------------------------------------------------- заключение
function conclusion(ctx) {
  const c = { critical: 0, major: 0, minor: 0, info: 0 };
  for (const i of ctx.issues) c[i.severity]++;
  let verdict;
  if (c.critical) verdict = `Выпуск «в производство работ» без исправления невозможен: ${c.critical} критичн. замечани${c.critical === 1 ? 'е' : 'й'} влияют на работоспособность системы (гидравлика, подача воды к приборам).`;
  else if (c.major) verdict = `Проект требует доработки: ${c.major} существенн. замечани${c.major === 1 ? 'е' : 'й'} (арматура, маркировка, оформление) приведут к ошибкам закупки и монтажа.`;
  else verdict = 'Критичных и существенных замечаний не выявлено. Устраните мелкие недочёты оформления.';
  return { counts: c, verdict };
}

/** Внутренние функции — для тестов и отладки. */
export const _internals = { riserPointFromText, riserFeedPrims, collectLabels, buildChains, Ctx, classify };
