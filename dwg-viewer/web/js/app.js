// DWG Inspector: просмотр DWG/DXF и проверка проектов водоснабжения. Главный контроллер интерфейса.
import { openDocument, ACAD_VERSIONS } from './loader.js';
import { Renderer, BACKGROUNDS } from './renderer.js';
import { sceneExtents, K_LINE, K_FILL, K_TEXT, primLength, polygonArea } from './scene.js';
import { analyze, SEVERITY, CATEGORIES } from './analyzer/index.js';
import { Gestures } from './ui/gestures.js';
import { PickIndex, IssueHighlight, MeasureTool, MarkupTool, MarkupLayer, SelectionHighlight, fmtLen } from './ui/tools.js';
import { h, icon, iconBtn, fmtBytes, plural } from './ui/dom.js';
import * as store from './storage.js';
import * as platform from './platform.js';

const $ = (id) => document.getElementById(id);
const SHORT_SEV = { critical: 'Критично', major: 'Существ.', minor: 'Мелкие', info: 'Справочно' };
const UNIT_NAMES = { 1: 'дюймы', 2: 'футы', 4: 'мм', 5: 'см', 6: 'м' };
const UNIT_MM = { 1: 25.4, 2: 304.8, 4: 1, 5: 10, 6: 1000 };

const DEFAULTS = {
  bg: 'dark', colorMode: 'color', showLw: false, showText: true, contrast: true,
  pdf: { area: 'extents', format: 'A3', orientation: 'auto', colorMode: 'mono', lineweights: true, background: 'white', markup: true },
};

class App {
  constructor() {
    this.settings = store.loadSettings(DEFAULTS);
    this.settings.pdf = { ...DEFAULTS.pdf, ...this.settings.pdf };
    this.canvas = $('canvas');
    this.ov = $('overlay');
    this.ovCtx = this.ov.getContext('2d');
    this.r = new Renderer(this.canvas);
    this.applySettings();
    this.doc = null;
    this.layout = 'Model';
    this.analysis = null;
    this.issueFilter = new Set(['critical', 'major', 'minor', 'info']);
    this.issueHl = new IssueHighlight();
    this.selHl = new SelectionHighlight();
    this.measure = new MeasureTool(this);
    this.markup = new MarkupTool(this);
    this.markupLayer = new MarkupLayer(this.markup);
    this.tool = null; // 'measure' | 'markup' | 'info'
    this.panel = null;

    this.gestures = new Gestures(this.ov, this.r, {
      redraw: () => this.redraw(),
      targets: () => [this.canvas, this.ov],
      onTap: (p) => this.onTap(p),
      onLongPress: (p) => this.pickAt(p),
      onMove: (p) => this.showCoords(p),
      tool: () => (this.tool === 'markup' ? this.markup : this.tool === 'measure' ? this.measure : null),
    });
    this.bindUi();
    this.resize();
    new ResizeObserver(() => { this.resize(); if (this.doc) this.redraw(); }).observe($('stage'));
    platform.onHostFile((buf, name, err) => (err ? this.toast(`Не удалось прочитать файл: ${err.message}`) : this.openBuffer(buf, name)));
    this.renderRecent();
  }

  // ------------------------------------------------------------ интерфейс
  bindUi() {
    const fi = $('fileInput');
    fi.addEventListener('change', async () => {
      const f = fi.files[0];
      if (f) this.openBuffer(await f.arrayBuffer(), f.name);
      fi.value = '';
    });
    $('btnOpen').onclick = $('btnOpenBig').onclick = () => platform.requestOpen(fi);
    $('btnFit').onclick = () => this.fit();
    $('btnZoomIn').onclick = () => this.gestures.zoomBy(this.r.w / 2, this.r.h / 2, 1.6);
    $('btnZoomOut').onclick = () => this.gestures.zoomBy(this.r.w / 2, this.r.h / 2, 1 / 1.6);
    $('btnSearch').onclick = () => this.openPanel('search');
    $('btnInfo').onclick = () => this.setTool(this.tool === 'info' ? null : 'info');
    $('sheetClose').onclick = () => this.closePanel();
    $('toolClose').onclick = () => this.setTool(null);
    for (const b of document.querySelectorAll('.dock__btn')) b.onclick = () => (this.panel === b.dataset.panel ? this.closePanel() : this.openPanel(b.dataset.panel));
    const menu = $('menu');
    $('btnMore').onclick = (e) => { e.stopPropagation(); menu.hidden = !menu.hidden; };
    document.addEventListener('click', (e) => { if (!menu.hidden && !menu.contains(e.target)) menu.hidden = true; });
    menu.addEventListener('click', (e) => {
      const act = e.target.closest('[data-act]')?.dataset.act;
      menu.hidden = true;
      if (act === 'open') platform.requestOpen(fi);
      else if (act === 'docinfo') this.doc && this.openPanel('docinfo');
      else if (act === 'close') this.closeDocument();
      else if (act === 'about') this.openPanel('about');
    });
    // перетаскивание файла
    const app = $('app');
    app.addEventListener('dragover', (e) => { e.preventDefault(); app.classList.add('is-dragging'); });
    app.addEventListener('dragleave', () => app.classList.remove('is-dragging'));
    app.addEventListener('drop', async (e) => {
      e.preventDefault(); app.classList.remove('is-dragging');
      const f = e.dataTransfer.files[0];
      if (f) this.openBuffer(await f.arrayBuffer(), f.name);
    });
    // клавиатура (планшет с клавиатурой, десктоп)
    document.addEventListener('keydown', (e) => {
      if (e.target.matches('input, select')) return;
      if (e.key === 'Escape') { if (this.tool) this.setTool(null); else this.closePanel(); }
      if (!this.doc) return;
      if (e.key === 'f' || e.key === 'F') this.fit();
      if (e.key === '+' || e.key === '=') $('btnZoomIn').click();
      if (e.key === '-') $('btnZoomOut').click();
      if ((e.ctrlKey || e.metaKey) && e.key === 'f') { e.preventDefault(); this.openPanel('search'); }
      if (this.panel === 'issue' && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) this.stepIssue(e.key === 'ArrowRight' ? 1 : -1);
    });
  }

  applySettings() {
    const s = this.settings;
    this.r.bgKey = s.bg; this.r.colorMode = s.colorMode; this.r.showLw = s.showLw; this.r.showText = s.showText; this.r.contrast = s.contrast;
    this.r.colorCache.clear();
    const theme = BACKGROUNDS[s.bg] || BACKGROUNDS.dark;
    document.documentElement.dataset.ui = theme.ui;
    document.querySelector('meta[name=theme-color]').content = theme.ui === 'light' ? '#f3f5f8' : '#14181f';
    $('stage').style.background = '#' + theme.bg.toString(16).padStart(6, '0');
    store.saveSettings(s);
  }

  resize() {
    this.r.resize();
    const b = this.ov.getBoundingClientRect();
    this.ov.width = Math.round(b.width * this.r.dpr);
    this.ov.height = Math.round(b.height * this.r.dpr);
  }

  toast(msg, ms = 2600) {
    const t = $('toast');
    t.textContent = msg; t.classList.add('is-on');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => t.classList.remove('is-on'), ms);
  }

  busy(text) {
    $('busy').hidden = !text;
    if (text) $('busyText').textContent = text;
  }

  // ------------------------------------------------------------ документ
  async openBuffer(buf, name) {
    if (!buf) return;
    const copy = buf.slice(0); // исходный буфер передаётся в Worker
    this.busy('Чтение файла…');
    try {
      const t0 = performance.now();
      const doc = await openDocument(buf, name, (m) => this.busy(m));
      this.setDocument(doc, copy);
      this.toast(`Открыт за ${((performance.now() - t0) / 1000).toFixed(1)} с · ${doc.model.length.toLocaleString('ru-RU')} объектов`);
      store.addRecent(name, copy).then(() => this.renderRecent());
    } catch (e) {
      console.error(e);
      this.toast(`Не удалось открыть «${name}»: ${e.message}`, 6000);
    } finally {
      this.busy(null);
    }
  }

  setDocument(doc, buffer) {
    this.doc = doc;
    this.docKey = store.fileKey(doc.name, buffer.byteLength);
    const ins = doc.db?.header?.INSUNITS;
    this.unitMm = UNIT_MM[ins] || 1;
    this.unitName = UNIT_NAMES[ins] || 'мм (по умолчанию)';
    this.analysis = null;
    this.issueHl.set(null);
    this.selHl.prim = null;
    this.pickIndex = null;
    this.layout = 'Model';
    // скрытые слои: выключенные и замороженные в файле
    this.r.hiddenLayers = new Set([...doc.builder.layers.values()].filter((l) => l.off || l.frozen).map((l) => l.name));
    this.showModel();
    $('empty').hidden = true;
    $('fabs').hidden = false;
    for (const b of document.querySelectorAll('.dock__btn, #btnSearch, #btnInfo')) b.disabled = false;
    $('docName').textContent = doc.name;
    $('docMeta').textContent = `${ACAD_VERSIONS[doc.acadVersion] || doc.acadVersion} · ${fmtBytes(doc.size)} · ${doc.builder.layers.size} слоёв · ${doc.layouts.length - 1} ${plural(doc.layouts.length - 1, 'лист', 'листа', 'листов')}`;
    store.loadMarkup(this.docKey).then((s) => { this.markup.strokes = s; this.drawOverlay(); });
    this.closePanel();
    // проверка — сразу в фоне: значок на кнопке «Проверка»
    setTimeout(() => this.runAnalysis(true), 60);
  }

  closeDocument() {
    this.doc = null;
    this.r.setViews([]);
    this.setTool(null);
    this.closePanel();
    $('empty').hidden = false;
    $('fabs').hidden = true;
    $('coords').hidden = true;
    $('issueBadge').hidden = true;
    for (const b of document.querySelectorAll('.dock__btn, #btnSearch, #btnInfo')) b.disabled = true;
    $('docName').textContent = 'DWG Inspector';
    $('docMeta').textContent = 'Просмотр DWG/DXF и проверка проектов ВК';
    this.r.draw();
    this.drawOverlay();
    this.renderRecent();
  }

  showModel() {
    this.layout = 'Model';
    this.r.setViews([{ prims: this.doc.model }]);
    this.extents = this.doc.extents;
    this.fit();
  }

  showLayout(name) {
    if (name === 'Model') { this.showModel(); return; }
    const L = this.doc.builder.buildLayout(name, this.doc.model);
    if (!L) return;
    const paperBg = { prims: [], k: 'paper' };
    const views = [{ prims: L.paper }, ...L.viewports.map((v) => ({ prims: v.prims, m: v.m, clip: v.clip, frozen: v.frozen }))];
    this.r.setViews(views);
    this.layout = name;
    const ext = L.paper.length ? sceneExtents(L.paper, false) : null;
    this.extents = L.paperRect || ext || [0, 0, 420, 297];
    this.issueHl.set(null);
    this.fit();
    void paperBg;
  }

  fit() {
    if (!this.extents) return;
    this.r.fit(this.extents);
    this.redraw();
  }

  redraw() {
    if (!this.doc) return;
    this.r.draw();
    this.drawOverlay();
  }

  redrawOverlay() { this.drawOverlay(); }

  drawOverlay() {
    const ctx = this.ovCtx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.ov.width, this.ov.height);
    if (!this.doc) return;
    const isModel = this.layout === 'Model';
    const items = [this.markupLayer, this.selHl, this.measure];
    if (isModel) items.unshift(this.issueHl);
    for (const o of items) { ctx.save(); o.draw(ctx, this.r); ctx.restore(); }
  }

  saveMarkup() { if (this.docKey) store.saveMarkup(this.docKey, this.markup.strokes); }

  showCoords(p) {
    if (!this.doc || this.layout !== 'Model') { $('coords').hidden = true; return; }
    const [x, y] = this.r.toWorld(p[0], p[1]);
    const c = $('coords');
    c.hidden = false;
    c.textContent = `X ${(x * this.unitMm / 1000).toFixed(3)}  Y ${(y * this.unitMm / 1000).toFixed(3)} м`;
  }

  // ------------------------------------------------------------ касания и инструменты
  onTap(p) {
    if (!this.doc) return;
    if (this.tool === 'measure') { this.measure.tap(p[0], p[1]); return; }
    if (this.tool === 'info') { this.pickAt(p); return; }
    // касание рядом с подсвеченным замечанием — ничего; иначе снимаем выделение объекта
    if (this.selHl.prim) { this.selHl.prim = null; this.drawOverlay(); }
  }

  ensurePickIndex() {
    if (!this.pickIndex && this.doc) this.pickIndex = new PickIndex(this.doc.model, this.doc.extents);
    return this.pickIndex;
  }

  pickAt(p) {
    if (!this.doc) return;
    if (this.layout !== 'Model') { this.toast('Свойства объектов доступны в пространстве модели'); return; }
    const [x, y] = this.r.toWorld(p[0], p[1]);
    const prim = this.ensurePickIndex().pick(x, y, 12 / this.r.view.zoom, this.r.hiddenLayers);
    this.selHl.prim = prim;
    this.drawOverlay();
    if (prim) this.openPanel('props', prim);
    else this.toast('Объект не найден — коснитесь линии точнее');
  }

  setTool(t) {
    if (t && this.layout !== 'Model') { this.showModel(); this.toast('Инструменты работают в пространстве модели'); }
    this.tool = t;
    const bar = $('toolBar');
    $('stage').classList.toggle('is-measure', t === 'measure' || t === 'info');
    $('stage').classList.toggle('is-markup', t === 'markup');
    $('btnInfo').setAttribute('aria-pressed', String(t === 'info'));
    const btns = $('toolButtons');
    btns.replaceChildren();
    if (!t) { bar.hidden = true; this.measure.pts = []; this.drawOverlay(); return; }
    bar.hidden = false;
    this.closePanel();
    if (t === 'measure') {
      this.ensurePickIndex();
      $('toolLabel').textContent = this.measure.mode === 'dist' ? 'Длина' : 'Площадь';
      btns.append(
        iconBtn('ruler', 'Длина', () => { this.measure.setMode('dist'); $('toolLabel').textContent = 'Длина'; }),
        iconBtn('area', 'Площадь', () => { this.measure.setMode('area'); $('toolLabel').textContent = 'Площадь'; }),
        iconBtn('undo', 'Отменить точку', () => this.measure.undo()),
        iconBtn('trash', 'Очистить', () => this.measure.clear()),
      );
      this.measure.report();
    } else if (t === 'markup') {
      $('toolLabel').textContent = 'Пометки';
      $('toolValue').textContent = '';
      const colors = [['#ff3b30', 'красный'], ['#ffcc00', 'жёлтый'], ['#34c759', 'зелёный'], ['#0a84ff', 'синий']];
      for (const [c, n] of colors) {
        const b = h('button', { class: 'icon-btn', 'aria-label': `Цвет: ${n}`, 'aria-pressed': String(this.markup.color === c) },
          h('span', { class: 'chip__dot', style: { background: c, width: '20px', height: '20px' } }));
        b.onclick = () => { this.markup.color = c; for (const x of btns.querySelectorAll('[aria-pressed]')) x.setAttribute('aria-pressed', 'false'); b.setAttribute('aria-pressed', 'true'); };
        btns.append(b);
      }
      btns.append(iconBtn('undo', 'Отменить', () => this.markup.undo()), iconBtn('trash', 'Удалить все пометки', () => this.markup.clear()));
    } else if (t === 'info') {
      $('toolLabel').textContent = 'Коснитесь объекта';
      $('toolValue').textContent = '';
    }
  }

  /** Кнопка «Назад» Android: закрыть меню, инструмент или панель; false — выйти из приложения. */
  handleBack() {
    if (!$('menu').hidden) { $('menu').hidden = true; return true; }
    if (this.tool) { this.setTool(null); return true; }
    if (this.panel === 'issue') { this.openPanel('check'); return true; }
    if (this.panel) { this.closePanel(); return true; }
    return false;
  }

  setToolValue(t) { $('toolValue').textContent = t; }

  // ------------------------------------------------------------ проверка
  runAnalysis(silent = false) {
    if (!this.doc) return;
    try {
      const t0 = performance.now();
      this.analysis = analyze(this.doc);
      this.analysis.ms = performance.now() - t0;
    } catch (e) {
      console.error(e);
      if (!silent) this.toast(`Ошибка проверки: ${e.message}`);
      return;
    }
    const c = this.analysis.conclusion.counts;
    const badge = $('issueBadge');
    const n = c.critical || c.major || c.minor;
    badge.hidden = !n;
    badge.textContent = n > 99 ? '99+' : String(n);
    badge.dataset.level = c.critical ? 'critical' : c.major ? 'major' : 'minor';
    if (this.panel === 'check') this.openPanel('check');
  }

  focusIssue(is) {
    if (this.layout !== 'Model') this.showModel();
    this.issueHl.set(is);
    if (is.bb) {
      const bb = is.bb;
      const pad = Math.max(Math.max(bb[2] - bb[0], bb[3] - bb[1]) * 0.6, 3500 / this.unitMm);
      // учитываем панель: на телефоне снизу, на планшете справа
      const wide = window.matchMedia('(min-width: 900px)').matches;
      this.r.fit([bb[0] - pad, bb[1] - pad, bb[2] + pad, bb[3] + pad], 0.02);
      if (wide) this.r.panBy(-200, 0); else this.r.panBy(0, -this.r.h * 0.22);
    }
    this.redraw();
  }

  stepIssue(d) {
    const list = this.visibleIssues();
    const i = list.indexOf(this.curIssue);
    const next = list[(i + d + list.length) % list.length];
    if (next) this.openPanel('issue', next);
  }

  visibleIssues() { return (this.analysis?.issues || []).filter((i) => this.issueFilter.has(i.severity)); }

  // ------------------------------------------------------------ панели
  openPanel(name, arg) {
    if (!this.doc && !['about'].includes(name)) return;
    this.panel = name;
    for (const b of document.querySelectorAll('.dock__btn')) b.setAttribute('aria-pressed', String(b.dataset.panel === name || (name === 'issue' && b.dataset.panel === 'check')));
    const body = $('sheetBody');
    const actions = $('sheetActions');
    actions.replaceChildren();
    body.replaceChildren();
    body.scrollTop = 0;
    const fn = this[`panel_${name}`];
    $('sheetTitle').textContent = fn.call(this, body, actions, arg) || '';
    $('sheet').setAttribute('aria-hidden', 'false');
    $('app').classList.add('has-drawer');
  }

  closePanel() {
    this.panel = null;
    $('sheet').setAttribute('aria-hidden', 'true');
    $('app').classList.remove('has-drawer');
    for (const b of document.querySelectorAll('.dock__btn')) b.setAttribute('aria-pressed', 'false');
  }

  panel_layers(body) {
    const layers = [...this.doc.builder.layers.values()].filter((l) => l.count > 0 || !l.off).sort((a, b) => a.name.localeCompare(b.name, 'ru'));
    const hidden = this.r.hiddenLayers;
    const list = h('ul', { class: 'list' });
    const search = h('input', { class: 'input', type: 'search', placeholder: 'Поиск слоя', 'aria-label': 'Поиск слоя' });
    const render = () => {
      const q = search.value.trim().toLowerCase();
      list.replaceChildren(...layers.filter((l) => !q || l.name.toLowerCase().includes(q)).map((l) => {
        const off = hidden.has(l.name);
        const col = l.color < 0 ? (BACKGROUNDS[this.r.bgKey].ui === 'light' ? '#000' : '#fff') : '#' + (l.color & 0xffffff).toString(16).padStart(6, '0');
        const li = h('li', { class: `row${off ? ' is-off' : ''}` },
          h('button', { class: 'row__btn', 'aria-pressed': String(!off), onclick: () => { off ? hidden.delete(l.name) : hidden.add(l.name); this.redraw(); render(); } },
            h('span', { class: 'layer-color', style: { background: col } }),
            h('span', { class: 'row__main' }, h('div', { class: 'row__title', text: l.name }), h('div', { class: 'row__sub', text: [l.frozen && 'заморожен в файле', l.off && 'выключен в файле', l.ltype && l.ltype !== 'CONTINUOUS' && l.ltype].filter(Boolean).join(' · ') })),
            h('span', { class: 'count', text: l.count.toLocaleString('ru-RU') }),
            icon(off ? 'eye-off' : 'eye')));
        return li;
      }));
    };
    search.oninput = render;
    const setAll = (fn) => { for (const l of layers) fn(l) ? hidden.delete(l.name) : hidden.add(l.name); this.redraw(); render(); };
    body.append(
      h('div', { class: 'section' }, search),
      h('div', { class: 'section seg' },
        h('button', { class: 'chip', onclick: () => setAll(() => true) }, 'Все'),
        h('button', { class: 'chip', onclick: () => setAll((l) => !l.off && !l.frozen) }, 'Как в файле'),
        h('button', { class: 'chip', onclick: () => setAll((l) => /MEK|MEP|ВК|ОВ|PIPE|SU|KOL|VANA|TCAP|TYB/i.test(l.name)) }, 'Только инженерные'),
        h('button', { class: 'chip', onclick: () => setAll(() => false) }, 'Скрыть все')),
      h('div', { class: 'section' }, list));
    render();
    return `Слои · ${layers.length}`;
  }

  panel_sheets(body) {
    const list = h('ul', { class: 'list' });
    for (const l of this.doc.layouts) {
      const active = l.name === this.layout;
      list.append(h('li', { class: 'row' }, h('button', { class: 'row__btn', 'aria-current': active ? 'true' : null, onclick: () => { this.showLayout(l.name); this.closePanel(); } },
        icon(l.paper ? 'sheets' : 'drawing'),
        h('span', { class: 'row__main' }, h('div', { class: 'row__title', text: l.paper ? l.name : 'Модель' }), h('div', { class: 'row__sub', text: l.paper ? `${l.count || 0} объектов на листе` : `${this.doc.model.length.toLocaleString('ru-RU')} объектов` })),
        active ? h('span', { class: 'tag', text: 'открыт' }) : null)));
    }
    body.append(h('div', { class: 'section' }, list), h('p', { class: 'hint' }, 'Листы показывают видовые экраны с замороженными в них слоями, как при печати из AutoCAD.'));
    return 'Модель и листы';
  }

  panel_view(body) {
    const s = this.settings;
    const sw = h('div', { class: 'swatches' });
    for (const [k, b] of Object.entries(BACKGROUNDS)) {
      sw.append(h('button', { class: 'swatch', 'aria-pressed': String(s.bg === k), onclick: () => { s.bg = k; this.applySettings(); this.redraw(); this.openPanel('view'); } },
        h('span', { class: 'swatch__fill', style: { background: '#' + b.bg.toString(16).padStart(6, '0') } }), b.name));
    }
    const modes = h('div', { class: 'seg' }, ...[['color', 'Цвет'], ['mono', 'Ч/б'], ['gray', 'Оттенки серого']].map(([k, n]) =>
      h('button', { class: 'chip', 'aria-pressed': String(s.colorMode === k), onclick: () => { s.colorMode = k; this.applySettings(); this.redraw(); this.openPanel('view'); } }, n)));
    const sw2 = (key, label, hint) => {
      const inp = h('input', { type: 'checkbox', class: 'switch', role: 'switch', checked: s[key] || null, 'aria-label': label });
      inp.onchange = () => { s[key] = inp.checked; this.applySettings(); this.redraw(); };
      return h('label', { class: 'field' }, h('span', { class: 'field__label' }, label, hint ? h('div', { class: 'row__sub', text: hint }) : null), inp);
    };
    body.append(
      h('div', { class: 'section' }, h('h3', { class: 'section__title', text: 'Фон' }), sw),
      h('div', { class: 'section' }, h('h3', { class: 'section__title', text: 'Цвета' }), modes),
      h('div', { class: 'section' },
        sw2('showLw', 'Веса линий', 'Толщины из слоёв и объектов'),
        sw2('showText', 'Текст'),
        sw2('contrast', 'Контраст к фону', 'Тёмные цвета на тёмном фоне осветляются')));
    return 'Вид';
  }

  panel_tools(body) {
    const tile = (ic, title, sub, fn) => h('li', { class: 'row' }, h('button', { class: 'row__btn', onclick: fn }, icon(ic),
      h('span', { class: 'row__main' }, h('div', { class: 'row__title', text: title }), h('div', { class: 'row__sub', text: sub }))));
    body.append(h('ul', { class: 'list' },
      tile('ruler', 'Расстояние', 'Длина ломаной с привязкой к вершинам', () => { this.measure.mode = 'dist'; this.setTool('measure'); }),
      tile('area', 'Площадь и периметр', 'Контур по точкам', () => { this.measure.mode = 'area'; this.setTool('measure'); }),
      tile('pen', 'Пометки', `Рисование поверх чертежа${this.markup.strokes.length ? ` · ${this.markup.strokes.length} шт.` : ''}`, () => this.setTool('markup')),
      tile('info', 'Свойства объекта', 'Слой, тип, длина, текст', () => this.setTool('info')),
      tile('search', 'Поиск текста', 'Марки, номера стояков, помещения', () => this.openPanel('search'))));
    return 'Инструменты';
  }

  panel_search(body) {
    const inp = h('input', { class: 'input', type: 'search', placeholder: 'Например, B1.1 или Ø32', 'aria-label': 'Текст для поиска', enterkeyhint: 'search' });
    const list = h('ul', { class: 'list' });
    const texts = this.doc.model.filter((p) => p.k === K_TEXT && p.str);
    const run = () => {
      const q = inp.value.trim().toLowerCase();
      if (q.length < 2) { list.replaceChildren(h('p', { class: 'hint', text: 'Введите не менее 2 символов' })); return; }
      const found = texts.filter((t) => t.str.toLowerCase().includes(q) && !this.r.hiddenLayers.has(t.layer));
      list.replaceChildren(h('p', { class: 'hint', text: `Найдено: ${found.length}` }), ...found.slice(0, 200).map((t) => h('li', { class: 'row' },
        h('button', { class: 'row__btn', onclick: () => this.zoomTo(t) },
          h('span', { class: 'row__main' }, h('div', { class: 'row__title', text: t.str }), h('div', { class: 'row__sub', text: t.layer }))))));
    };
    inp.oninput = run;
    body.append(h('div', { class: 'section' }, inp), list);
    setTimeout(() => inp.focus(), 50);
    return 'Поиск текста';
  }

  zoomTo(p) {
    if (this.layout !== 'Model') this.showModel();
    const bb = p.bb, pad = Math.max(bb[2] - bb[0], bb[3] - bb[1], 3000 / this.unitMm);
    this.r.fit([bb[0] - pad, bb[1] - pad, bb[2] + pad, bb[3] + pad], 0);
    if (!window.matchMedia('(min-width: 900px)').matches) this.r.panBy(0, -this.r.h * 0.22);
    this.selHl.prim = p;
    this.redraw();
  }

  panel_props(body, actions, p) {
    const L = this.doc.builder.layers.get(p.layer);
    const rows = [
      ['Тип', p.et || (p.k === K_TEXT ? 'TEXT' : p.k === K_FILL ? 'HATCH' : 'LINE')],
      ['Слой', p.layer],
      ['Цвет', p.color < 0 ? 'по слою / основной' : '#' + (p.color & 0xffffff).toString(16).padStart(6, '0')],
      ['Тип линии', p.ltName || L?.ltype || '—'],
      ['Вес линии', p.lw > 0 ? `${(p.lw / 100).toFixed(2)} мм` : p.lw === 0 ? '0' : 'по умолчанию'],
    ];
    if (p.blk) rows.push(['В блоке', p.blk]);
    if (p.k === K_TEXT) rows.push(['Текст', p.str], ['Высота', `${(p.hgt * this.unitMm).toFixed(0)} мм`], ['Стиль', p.style || '—']);
    if (p.k === K_LINE) {
      if (p.circle) rows.push(['Радиус', fmtLen(p.circle.r * this.unitMm)], ['Диаметр', fmtLen(2 * p.circle.r * this.unitMm)]);
      rows.push([p.closed ? 'Периметр' : 'Длина', fmtLen(primLength(p) * this.unitMm)]);
      if (p.closed && p.pts.length >= 6) rows.push(['Площадь', `${(Math.abs(polygonArea(Array.from(p.pts))) * this.unitMm * this.unitMm / 1e6).toFixed(3)} м²`]);
    }
    rows.push(['Handle', p.h || '—']);
    body.append(h('dl', { class: 'props' }, ...rows.flatMap(([k, v]) => [h('dt', { text: k }), h('dd', { text: String(v) })])));
    actions.append(iconBtn('eye-off', 'Скрыть слой', () => { this.r.hiddenLayers.add(p.layer); this.selHl.prim = null; this.redraw(); this.closePanel(); this.toast(`Слой «${p.layer}» скрыт`); }));
    return 'Свойства';
  }

  panel_check(body, actions) {
    if (!this.analysis) {
      body.append(h('p', { class: 'hint', text: 'Проверка ещё не выполнена.' }), h('button', { class: 'btn btn--primary btn--block', onclick: () => this.runAnalysis() }, 'Проверить чертёж'));
      return 'Проверка проекта';
    }
    const a = this.analysis, c = a.conclusion.counts;
    actions.append(iconBtn('export', 'Отчёт PDF', () => this.exportReport()));
    const level = c.critical ? 'critical' : c.major ? 'major' : 'minor';
    body.append(h('div', { class: 'section' },
      h('div', { class: 'verdict', 'data-level': level }, h('p', { class: 'verdict__text', text: a.conclusion.verdict })),
      h('div', { class: 'stats' }, ...Object.entries(SEVERITY).map(([k, s]) => {
        const on = this.issueFilter.has(k);
        return h('button', { class: 'stat', 'aria-pressed': String(on), 'aria-label': `${s.label}: ${c[k] || 0}. Показать или скрыть`, onclick: () => { on ? this.issueFilter.delete(k) : this.issueFilter.add(k); this.openPanel('check'); } },
          h('span', { class: 'stat__num', text: c[k] || 0 }), h('span', { class: 'stat__label', text: SHORT_SEV[k] }));
      }))));
    const issues = this.visibleIssues();
    for (const [cat, label] of Object.entries(CATEGORIES)) {
      const items = issues.filter((i) => i.category === cat);
      if (!items.length) continue;
      body.append(h('div', { class: 'section' }, h('h3', { class: 'section__title', text: `${label} · ${items.length}` }),
        h('ul', { class: 'list' }, ...items.map((is) => h('li', { class: 'row' },
          h('button', { class: 'row__btn', onclick: () => this.openPanel('issue', is) },
            h('span', { class: 'sev', 'data-sev': is.severity }),
            h('span', { class: 'row__main' }, h('div', { class: 'row__title', text: is.title }), h('div', { class: 'row__sub', text: `№${is.no} · ${SEVERITY[is.severity].label} · ${is.confidence}` }))))))));
    }
    if (a.notes?.length) body.append(h('div', { class: 'section' }, h('h3', { class: 'section__title', text: 'Ограничения' }), ...a.notes.map((n) => h('p', { class: 'hint', text: n }))));
    body.append(h('div', { class: 'section' }, h('p', { class: 'hint', text: `Проверка заняла ${Math.round(a.ms)} мс. Правила основаны на СП 30.13330 / СП РК 4.01-101, ГОСТ 21.601, EN 806 и практике проектирования; выводы «Вероятно» требуют сверки с аксонометрией и расчётом.` })));
    return `Проверка · ${a.issues.length}`;
  }

  panel_issue(body, actions, is) {
    this.curIssue = is;
    this.focusIssue(is);
    const list = this.visibleIssues();
    actions.append(iconBtn('prev', 'Предыдущее', () => this.stepIssue(-1)), iconBtn('next', 'Следующее', () => this.stepIssue(1)));
    body.append(h('div', { class: 'detail' },
      h('div', { class: 'seg' }, h('span', { class: 'tag', text: SEVERITY[is.severity].label }), h('span', { class: 'tag', text: CATEGORIES[is.category] }), h('span', { class: 'tag', text: is.confidence })),
      h('h3', { text: is.title }),
      h('p', { text: is.description }),
      h('dl', {},
        is.recommendation && [h('dt', { text: 'Что сделать' }), h('dd', { text: is.recommendation })],
        is.norm && [h('dt', { text: 'Основание' }), h('dd', { text: is.norm })],
        is.bb && [h('dt', { text: 'Координаты узла' }), h('dd', { class: 'count', text: `X ${((is.bb[0] + is.bb[2]) / 2 * this.unitMm / 1000).toFixed(2)} м · Y ${((is.bb[1] + is.bb[3]) / 2 * this.unitMm / 1000).toFixed(2)} м` })]),
      h('div', { class: 'btn-row', style: { marginTop: 'var(--sp-3)' } },
        h('button', { class: 'btn', onclick: () => this.openPanel('check') }, 'К списку'),
        h('button', { class: 'btn', onclick: () => this.focusIssue(is) }, 'Показать'))));
    return `№${is.no} из ${list.length}`;
  }

  panel_export(body) {
    const o = this.settings.pdf;
    const sel = (key, label, opts) => {
      const s = h('select', { class: 'input', 'aria-label': label }, ...opts.map(([v, n]) => h('option', { value: v, selected: o[key] === v || null }, n)));
      s.onchange = () => { o[key] = s.value; store.saveSettings(this.settings); };
      return h('label', { class: 'field' }, h('span', { class: 'field__label', text: label }), h('span', { style: { flex: '1.4' } }, s));
    };
    const tog = (key, label) => {
      const inp = h('input', { type: 'checkbox', class: 'switch', role: 'switch', checked: o[key] || null, 'aria-label': label });
      inp.onchange = () => { o[key] = inp.checked; store.saveSettings(this.settings); };
      return h('label', { class: 'field' }, h('span', { class: 'field__label', text: label }), inp);
    };
    body.append(
      h('div', { class: 'section' }, h('h3', { class: 'section__title', text: 'Чертёж в PDF (вектор)' }),
        sel('area', 'Область', [['extents', 'Весь чертёж/лист'], ['view', 'Текущий вид на экране']]),
        sel('format', 'Формат', Object.keys({ A4: 1, A3: 1, A2: 1, A1: 1, A0: 1 }).map((k) => [k, k])),
        sel('orientation', 'Ориентация', [['auto', 'Автоматически'], ['landscape', 'Альбомная'], ['portrait', 'Книжная']]),
        sel('colorMode', 'Цвет', [['mono', 'Чёрно-белый'], ['color', 'Цветной'], ['gray', 'Оттенки серого']]),
        sel('background', 'Фон', [['white', 'Белый (печать)'], ['screen', 'Как на экране']]),
        tog('lineweights', 'Веса линий'),
        tog('markup', 'Включить пометки'),
        h('div', { class: 'btn-row' },
          h('button', { class: 'btn btn--primary', onclick: () => this.exportPdf('save') }, 'Сохранить PDF'),
          h('button', { class: 'btn', onclick: () => this.exportPdf('share') }, 'Поделиться'))),
      h('div', { class: 'section' }, h('h3', { class: 'section__title', text: 'Другое' }),
        h('div', { class: 'btn-row' },
          h('button', { class: 'btn', onclick: () => this.exportPng() }, 'Снимок PNG'),
          h('button', { class: 'btn', onclick: () => this.exportReport() }, 'Отчёт о проверке'))));
    return 'Экспорт';
  }

  panel_docinfo(body) {
    const d = this.doc;
    const kinds = {};
    for (const e of d.db.entities) kinds[e.type] = (kinds[e.type] || 0) + 1;
    const rows = [
      ['Файл', d.name], ['Размер', fmtBytes(d.size)], ['Формат', `${d.acadVersion} (${ACAD_VERSIONS[d.acadVersion] || 'неизвестно'})`],
      ['Единицы', this.unitName], ['Разбор', `${Math.round(d.parseMs)} мс`], ['Объектов модели', d.model.length.toLocaleString('ru-RU')],
      ['Слоёв', d.builder.layers.size], ['Блоков', d.builder.blocks.size], ['Листов', d.layouts.length - 1],
    ];
    const top = Object.entries(kinds).sort((a, b) => b[1] - a[1]).slice(0, 12);
    body.append(h('dl', { class: 'props' }, ...rows.flatMap(([k, v]) => [h('dt', { text: k }), h('dd', { text: String(v) })])),
      h('div', { class: 'section' }, h('h3', { class: 'section__title', text: 'Объекты по типам' }), h('dl', { class: 'props' }, ...top.flatMap(([k, v]) => [h('dt', { text: k }), h('dd', { class: 'count', text: v.toLocaleString('ru-RU') })]))),
      d.builder.warnings.size ? h('div', { class: 'section' }, h('h3', { class: 'section__title', text: 'Предупреждения' }), ...[...d.builder.warnings].slice(0, 20).map((w) => h('p', { class: 'hint', text: w }))) : null);
    return 'Сведения о файле';
  }

  panel_about(body) {
    body.append(
      h('p', { class: 'hint', text: 'DWG Inspector — просмотр чертежей AutoCAD (DWG R13–2018+, DXF) и автоматизированная проверка проектов внутреннего водоснабжения и теплоснабжения.' }),
      h('p', { class: 'hint', text: 'Чтение DWG: LibreDWG (GPL-3.0). PDF: jsPDF (MIT). Шрифты: DejaVu, Inter (OFL). Файлы обрабатываются только на устройстве.' }),
      h('p', { class: 'hint', text: 'Ограничения: шрифты SHX заменяются близким по начертанию; прокси-объекты и 3D-тела не отображаются; проверка анализирует план и не заменяет гидравлический расчёт.' }));
    return 'О программе';
  }

  // ------------------------------------------------------------ экспорт
  async exportPdf(action) {
    const { exportDrawingPdf } = await import('./export/pdf.js');
    const o = this.settings.pdf;
    let area = this.extents;
    if (o.area === 'view') {
      const [x0, y1] = this.r.toWorld(0, 0), [x1, y0] = this.r.toWorld(this.r.w, this.r.h);
      area = [x0, y0, x1, y1];
    }
    this.busy('Формирование PDF…');
    await new Promise((r) => setTimeout(r, 30));
    try {
      const blob = await exportDrawingPdf(this.r, {
        ...o, area, title: `${this.doc.name} · ${this.layout === 'Model' ? 'Модель' : this.layout}`,
        markup: o.markup && this.layout === 'Model' ? this.markup.strokes : [], unitMm: this.unitMm, isModel: this.layout === 'Model',
      });
      await platform.saveBlob(blob, this.baseName() + (this.layout === 'Model' ? '' : `_${this.layout}`) + '.pdf', 'application/pdf', action);
      this.toast(`PDF готов · ${fmtBytes(blob.size)}`);
    } catch (e) { console.error(e); this.toast(`Ошибка PDF: ${e.message}`, 5000); } finally { this.busy(null); }
  }

  async exportPng() {
    // снимок: чертёж + оверлеи в один растр
    const c = document.createElement('canvas');
    c.width = this.canvas.width; c.height = this.canvas.height;
    const ctx = c.getContext('2d');
    ctx.drawImage(this.canvas, 0, 0); ctx.drawImage(this.ov, 0, 0);
    const blob = await new Promise((r) => c.toBlob(r, 'image/png'));
    await platform.saveBlob(blob, this.baseName() + '.png', 'image/png', 'save');
  }

  async exportReport() {
    if (!this.analysis) this.runAnalysis();
    if (!this.analysis) return;
    const { exportReportPdf } = await import('./export/pdf.js');
    if (this.layout !== 'Model') this.showModel();
    this.busy('Формирование отчёта…');
    try {
      const big = this.doc.model.filter((p) => p.k === K_TEXT && p.hgt * this.unitMm >= 250);
      const sheetTitle = [big.find((p) => /ПЛАН\s+СИСТЕМ/i.test(p.str)), big.find((p) => /S[İI]STEM[İI]/i.test(p.str))].filter(Boolean).map((p) => p.str).join(' / ');
      const blob = await exportReportPdf({
        docInfo: { name: this.doc.name, version: ACAD_VERSIONS[this.doc.acadVersion] || this.doc.acadVersion, prims: this.doc.model.length, units: this.unitName, unitMm: this.unitMm, sheetTitle },
        result: this.analysis, views: this.r.views, hiddenLayers: this.r.hiddenLayers,
        onProgress: (m) => this.busy(m),
      });
      await platform.saveBlob(blob, this.baseName() + '_заключение.pdf', 'application/pdf', 'save');
      this.toast(`Отчёт готов · ${fmtBytes(blob.size)}`);
    } catch (e) { console.error(e); this.toast(`Ошибка отчёта: ${e.message}`, 5000); } finally { this.busy(null); }
  }

  baseName() { return (this.doc?.name || 'drawing').replace(/\.(dwg|dxf)$/i, ''); }

  // ------------------------------------------------------------ недавние
  async renderRecent() {
    const list = await store.listRecent();
    $('recentWrap').hidden = !list.length;
    $('recentList').replaceChildren(...list.map((r) => h('li', { class: 'row' },
      h('button', { class: 'row__btn', onclick: async () => { const rec = await store.getRecent(r.key); if (rec) this.openBuffer(rec.data.slice(0), rec.name); } },
        icon('file'), h('span', { class: 'row__main' }, h('div', { class: 'row__title', text: r.name }), h('div', { class: 'row__sub', text: `${fmtBytes(r.size)} · ${new Date(r.time).toLocaleString('ru-RU', { dateStyle: 'short', timeStyle: 'short' })}` }))),
      iconBtn('trash', `Убрать ${r.name} из недавних`, async () => { await store.removeRecent(r.key); this.renderRecent(); }))));
  }
}

window.app = new App();
