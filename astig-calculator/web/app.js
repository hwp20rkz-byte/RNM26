/* Интерфейс ОптиКалк. Логика расчёта — в calc.js (window.OptiCalc). */
(function () {
  'use strict';

  var C = window.OptiCalc;
  var STORE_KEY = 'opticalc:v1';
  var bridge = window.AndroidBridge || null;

  var EYES = [
    { id: 'od', badge: 'OD', name: 'Правый глаз' },
    { id: 'os', badge: 'OS', name: 'Левый глаз' }
  ];

  var RX_FIELDS = [
    { key: 'sph', label: 'Сфера', abbr: 'Sph', unit: 'D', kind: 'diopter', step: 0.25, min: -30, max: 30, sign: true },
    { key: 'cyl', label: 'Цилиндр', abbr: 'Cyl', unit: 'D', kind: 'diopter', step: 0.25, min: -10, max: 10, sign: true },
    { key: 'axis', label: 'Ось', abbr: 'Ax', unit: '°', kind: 'axis', step: 1, min: 0, max: 180, sign: false }
  ];

  var FRAME_FIELDS = [
    { key: 'ed', label: 'Макс. диаметр окуляра', abbr: 'ED / A', unit: 'мм', kind: 'mm', step: 1, min: 30, max: 80, placeholder: '54' },
    { key: 'dbl', label: 'Ширина мостика', abbr: 'DBL', unit: 'мм', kind: 'mm', step: 1, min: 8, max: 30, placeholder: '16' },
    { key: 'allowance', label: 'Запас на обработку', abbr: '', unit: 'мм', kind: 'mm', step: 0.5, min: 0, max: 6, placeholder: '2' }
  ];

  var PD_FIELDS = {
    bino: [{ key: 'pd', label: 'Межзрачковое расстояние', abbr: 'PD', unit: 'мм', kind: 'mm', step: 0.5, min: 40, max: 80, placeholder: '64' }],
    mono: [
      { key: 'pdR', label: 'Моно-PD правого', abbr: 'OD', unit: 'мм', kind: 'mm', step: 0.5, min: 20, max: 40, placeholder: '32' },
      { key: 'pdL', label: 'Моно-PD левого', abbr: 'OS', unit: 'мм', kind: 'mm', step: 0.5, min: 20, max: 40, placeholder: '32' }
    ]
  };

  var TAB_TITLES = {
    transpose: 'Транспозиция рецепта',
    diameter: 'Диаметр очковой линзы',
    help: 'Справка и правила'
  };

  function defaults() {
    return {
      tab: 'transpose',
      rx: {
        od: { sph: '0,00', cyl: '0,00', axis: '0' },
        os: { sph: '0,00', cyl: '0,00', axis: '0' }
      },
      diam: { ed: '', dbl: '', allowance: '2', pdMode: 'bino', pd: '', pdR: '', pdL: '' }
    };
  }

  var state = load();

  function load() {
    var base = defaults();
    try {
      var raw = window.localStorage.getItem(STORE_KEY);
      if (!raw) return base;
      var saved = JSON.parse(raw);
      if (saved && saved.rx && saved.diam) {
        base.tab = TAB_TITLES[saved.tab] ? saved.tab : base.tab;
        EYES.forEach(function (e) { Object.assign(base.rx[e.id], saved.rx[e.id] || {}); });
        Object.assign(base.diam, saved.diam);
      }
    } catch (err) { /* повреждённое хранилище — начинаем с чистого листа */ }
    return base;
  }

  var saveTimer = null;
  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      try { window.localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (err) { /* без хранилища тоже работаем */ }
    }, 250);
  }

  /* ---------------- Утилиты DOM ---------------- */

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function fmtField(field, value) {
    if (!isFinite(value)) return '';
    if (field.kind === 'diopter') return C.fmtD(value);
    if (field.kind === 'axis') return String(Math.round(value));
    return C.fmtMm(value);
  }

  var ICON_MINUS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12"/></svg>';
  var ICON_PLUS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12M12 6v12"/></svg>';

  function fieldHtml(scope, field, value) {
    var id = scope + '-' + field.key;
    var mode = field.kind === 'axis' ? 'numeric' : 'decimal';
    return '' +
      '<div class="field" data-scope="' + scope + '" data-key="' + field.key + '">' +
        '<label class="field__label" for="' + id + '">' + esc(field.label) +
          (field.abbr ? ' <span class="field__abbr">' + esc(field.abbr) + '</span>' : '') +
        '</label>' +
        '<div class="stepper">' +
          (field.sign ? '<button type="button" class="stepper__btn stepper__btn--sign" data-act="sign" aria-label="Сменить знак: ' + esc(field.label) + '">±</button>' : '') +
          '<button type="button" class="stepper__btn" data-act="dec" aria-label="Уменьшить: ' + esc(field.label) + '">' + ICON_MINUS + '</button>' +
          '<div class="stepper__value">' +
            '<input class="stepper__input" id="' + id + '" type="text" inputmode="' + mode + '" autocomplete="off" spellcheck="false"' +
              ' value="' + esc(value) + '"' + (field.placeholder ? ' placeholder="' + esc(field.placeholder) + '"' : '') +
              ' aria-describedby="' + id + '-err">' +
            '<span class="stepper__unit" aria-hidden="true">' + esc(field.unit) + '</span>' +
          '</div>' +
          '<button type="button" class="stepper__btn" data-act="inc" aria-label="Увеличить: ' + esc(field.label) + '">' + ICON_PLUS + '</button>' +
        '</div>' +
        '<p class="field__error" id="' + id + '-err"></p>' +
      '</div>';
  }

  /* ---------------- Поля: ввод и степперы ---------------- */

  var FIELD_INDEX = {};
  RX_FIELDS.forEach(function (f) { FIELD_INDEX['rx:' + f.key] = f; });
  FRAME_FIELDS.concat(PD_FIELDS.bino, PD_FIELDS.mono).forEach(function (f) { FIELD_INDEX['diam:' + f.key] = f; });

  function fieldMeta(el) {
    var scope = el.getAttribute('data-scope');
    var key = el.getAttribute('data-key');
    var isRx = scope === 'od' || scope === 'os';
    return {
      scope: scope,
      key: key,
      def: FIELD_INDEX[(isRx ? 'rx:' : 'diam:') + key],
      bag: isRx ? state.rx[scope] : state.diam
    };
  }

  function setValue(el, text, reformat) {
    var m = fieldMeta(el);
    var num = C.parseNum(text);
    var shown = reformat && isFinite(num) ? fmtField(m.def, num) : text;
    m.bag[m.key] = shown;
    var input = $('.stepper__input', el);
    if (input.value !== shown) input.value = shown;
    recalc();
    save();
  }

  function step(el, act) {
    var m = fieldMeta(el);
    var cur = C.parseNum(m.bag[m.key]);
    if (!isFinite(cur)) cur = m.def.kind === 'mm' && m.def.placeholder ? C.parseNum(m.def.placeholder) : 0;
    var next;
    if (act === 'sign') {
      next = -cur;
    } else {
      next = cur + (act === 'inc' ? m.def.step : -m.def.step);
      if (m.def.kind === 'axis') {
        next = Math.round(next);
        if (next > 180) next -= 180;
        if (next < 1) next += 180;
      } else {
        next = Math.min(m.def.max, Math.max(m.def.min, Math.round(next * 100) / 100));
      }
    }
    setValue(el, fmtField(m.def, next), false);
  }

  function bindFields(root) {
    root.addEventListener('input', function (e) {
      if (!e.target.classList.contains('stepper__input')) return;
      setValue(e.target.closest('.field'), e.target.value, false);
    });
    root.addEventListener('focusout', function (e) {
      if (!e.target.classList.contains('stepper__input')) return;
      setValue(e.target.closest('.field'), e.target.value, true);
    });
    root.addEventListener('keydown', function (e) {
      if (!e.target.classList.contains('stepper__input')) return;
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        e.preventDefault();
        step(e.target.closest('.field'), e.key === 'ArrowUp' ? 'inc' : 'dec');
      } else if (e.key === 'Enter') {
        e.target.blur();
      }
    });

    // Нажатие и удержание: шаг сразу, потом автоповтор.
    var holdTimer = null;
    var repeatTimer = null;
    function stopHold() {
      clearTimeout(holdTimer);
      clearInterval(repeatTimer);
      holdTimer = repeatTimer = null;
    }
    root.addEventListener('pointerdown', function (e) {
      var btn = e.target.closest('.stepper__btn');
      if (!btn || e.button > 0) return;
      e.preventDefault(); // не забираем фокус и не открываем клавиатуру
      var field = btn.closest('.field');
      var act = btn.getAttribute('data-act');
      step(field, act);
      if (act === 'sign') return;
      holdTimer = setTimeout(function () {
        repeatTimer = setInterval(function () { step(field, act); }, 70);
      }, 420);
    });
    ['pointerup', 'pointercancel', 'blur'].forEach(function (t) {
      window.addEventListener(t, stopHold);
    });
    root.addEventListener('pointerout', function (e) {
      if (e.target.closest && e.target.closest('.stepper__btn')) stopHold();
    });
    // Клавиатура / TalkBack: click с detail === 0.
    root.addEventListener('click', function (e) {
      var btn = e.target.closest('.stepper__btn');
      if (!btn || e.detail !== 0) return;
      step(btn.closest('.field'), btn.getAttribute('data-act'));
    });
  }

  /* ---------------- Транспозиция ---------------- */

  function renderEyes() {
    var html = EYES.map(function (eye) {
      return '' +
        '<article class="card eye" data-eye="' + eye.id + '">' +
          '<header class="eye__head">' +
            '<span class="badge badge--' + eye.id + '">' + eye.badge + '</span>' +
            '<h2 class="card__title">' + eye.name + '</h2>' +
          '</header>' +
          '<div class="fields">' +
            RX_FIELDS.map(function (f) { return fieldHtml(eye.id, f, state.rx[eye.id][f.key]); }).join('') +
          '</div>' +
          '<div class="eye__result" aria-live="polite"></div>' +
        '</article>';
    }).join('');
    $('#eyes').innerHTML = html;
  }

  function rxLine(rx) {
    if (rx.spherical) {
      return '<p class="rxline"><span class="rxline__v">' + C.fmtD(rx.sph) + '</span><span class="rxline__u">Sph</span></p>';
    }
    return '<p class="rxline">' +
      '<span class="rxline__v">' + C.fmtD(rx.sph) + '</span>' +
      '<span class="rxline__sep">/</span>' +
      '<span class="rxline__v">' + C.fmtD(rx.cyl) + '</span>' +
      '<span class="rxline__ax">× ' + rx.axis + '°</span>' +
    '</p>';
  }

  function eyeRx(id) {
    var raw = state.rx[id];
    return { sph: C.parseNum(raw.sph), cyl: C.parseNum(raw.cyl), axis: C.parseNum(raw.axis) };
  }

  var lastRx = {};

  function renderEyeResult(eye) {
    var card = $('.eye[data-eye="' + eye.id + '"]');
    var res = C.analyzeRx(eyeRx(eye.id));
    lastRx[eye.id] = res;

    RX_FIELDS.forEach(function (f) {
      var fieldEl = $('.field[data-key="' + f.key + '"]', card);
      var msg = res.errors[f.key] || '';
      fieldEl.classList.toggle('field--error', !!msg);
      $('.field__error', fieldEl).textContent = msg;
    });

    var out = $('.eye__result', card);
    if (!res.ok) {
      out.innerHTML = '<p class="eye__empty">Проверьте значения — пересчёт появится автоматически.</p>';
      return;
    }
    if (res.input.spherical) {
      out.innerHTML = '' +
        '<p class="eye__label">Без цилиндра</p>' +
        rxLine(res.input) +
        '<p class="hint">Цилиндра нет — запись одинакова в любой форме, транспозиция не нужна.</p>';
      return;
    }

    var t = res.transposed;
    var fromLabel = res.inputForm === 'plus' ? 'плюс-цилиндр' : 'минус-цилиндр';
    var toLabel = res.inputForm === 'plus' ? 'минус-цилиндром' : 'плюс-цилиндром';
    var m = res.meridians;
    var offGrid = [res.input.sph, res.input.cyl].some(function (v) { return Math.abs(v * 4 - Math.round(v * 4)) > 1e-6; });

    out.innerHTML = '' +
      '<p class="eye__label">Запись с ' + toLabel + '</p>' +
      rxLine(t) +
      '<dl class="facts">' +
        '<div><dt>Исходная</dt><dd>' + esc(C.fmtRx(res.input)) + ' (' + fromLabel + ')</dd></div>' +
        '<div><dt>Крест сил</dt><dd>' + m[0].axis + '°: ' + C.fmtD(m[0].power) + ' · ' + m[1].axis + '°: ' + C.fmtD(m[1].power) + '</dd></div>' +
        '<div><dt>Сфероэквивалент</dt><dd>' + C.fmtD(res.se) + ' D</dd></div>' +
      '</dl>' +
      (offGrid ? '<p class="notice notice--warn">Значения обычно кратны 0,25 D — проверьте рецепт.</p>' : '');
  }

  function rxSummary() {
    var lines = [];
    EYES.forEach(function (eye) {
      var res = lastRx[eye.id];
      if (!res || !res.ok) { lines.push(eye.badge + ': —'); return; }
      if (res.input.spherical) { lines.push(eye.badge + ': ' + C.fmtRx(res.input)); return; }
      lines.push(eye.badge + ': ' + C.fmtRx(res.input) + '  =  ' + C.fmtRx(res.transposed));
    });
    return lines.join('\n').replace(/\u2212/g, '-');
  }

  /* ---------------- Диаметр ---------------- */

  function renderDiamFields() {
    $('#frame-fields').innerHTML = FRAME_FIELDS.map(function (f) { return fieldHtml('diam', f, state.diam[f.key]); }).join('');
    renderPdFields();
  }

  function renderPdFields() {
    var mode = state.diam.pdMode;
    $('#pd-fields').innerHTML = PD_FIELDS[mode].map(function (f) { return fieldHtml('diam', f, state.diam[f.key]); }).join('');
    $all('[data-pdmode]').forEach(function (b) {
      b.setAttribute('aria-checked', String(b.getAttribute('data-pdmode') === mode));
    });
  }

  var lastDiam = null;

  function diamParams() {
    var d = state.diam;
    return {
      ed: C.parseNum(d.ed),
      dbl: C.parseNum(d.dbl),
      allowance: C.parseNum(d.allowance),
      pdMode: d.pdMode,
      pd: C.parseNum(d.pd),
      pdR: C.parseNum(d.pdR),
      pdL: C.parseNum(d.pdL)
    };
  }

  function dirText(eye) {
    if (eye.direction === 'none') return '0 мм — центр совпадает';
    return C.fmtMm(Math.abs(eye.decentration)) + ' мм ' + (eye.direction === 'in' ? 'к носу' : 'к виску');
  }

  function renderDiamResult() {
    var res = C.lensDiameter(diamParams());
    lastDiam = res;
    var active = FRAME_FIELDS.concat(PD_FIELDS[state.diam.pdMode]);
    var missing = [];

    active.forEach(function (f) {
      var el = $('.field[data-scope="diam"][data-key="' + f.key + '"]');
      var raw = String(state.diam[f.key] || '').trim();
      var msg = res.errors[f.key] || '';
      if (msg && raw === '') { missing.push(f.label.toLowerCase()); msg = ''; }
      el.classList.toggle('field--error', !!msg);
      $('.field__error', el).textContent = msg;
    });

    var box = $('#diam-result');
    if (!res.ok) {
      box.classList.add('result--empty');
      box.innerHTML = missing.length
        ? '<p class="eye__empty">Заполните: ' + esc(missing.join(', ')) + '.</p>'
        : '<p class="eye__empty">Проверьте значения, отмеченные красным.</p>';
      return;
    }
    box.classList.remove('result--empty');

    var mono = state.diam.pdMode === 'mono';
    var blankMax = Math.max(res.right.blank || Infinity, res.left.blank || Infinity);
    var blankText = isFinite(blankMax) ? 'Ø' + blankMax + ' мм' : 'больше 85 мм';

    var rows = '<div><dt>Межцентровое оправы</dt><dd>' + C.fmtMm(res.framePd) + ' мм</dd></div>';
    if (mono) {
      rows += '' +
        '<div><dt>Децентрация OD</dt><dd>' + dirText(res.right) + '</dd></div>' +
        '<div><dt>Децентрация OS</dt><dd>' + dirText(res.left) + '</dd></div>' +
        '<div><dt>Диаметр OD / OS</dt><dd>' + C.fmtMm(res.right.minDiameter) + ' / ' + C.fmtMm(res.left.minDiameter) + ' мм</dd></div>';
    } else {
      rows += '<div><dt>Децентрация на глаз</dt><dd>' + dirText(res.right) + '</dd></div>';
    }

    box.innerHTML = '' +
      '<p class="eye__label">Минимальный диаметр</p>' +
      '<p class="bignum">' + C.fmtMm(res.minDiameter) + '<span class="bignum__u">мм</span></p>' +
      '<p class="blank">Стандартная заготовка: <b>' + blankText + '</b></p>' +
      '<dl class="facts">' + rows + '</dl>' +
      res.warnings.map(function (w) { return '<p class="notice notice--warn">' + esc(w) + '</p>'; }).join('');
  }

  function diamSummary() {
    var r = lastDiam;
    if (!r || !r.ok) return '';
    var d = state.diam;
    var lines = [
      'Оправа: ' + C.fmtMm(C.parseNum(d.ed)) + '□' + C.fmtMm(C.parseNum(d.dbl)) + ', межцентровое ' + C.fmtMm(r.framePd) + ' мм',
      d.pdMode === 'mono'
        ? 'Моно-PD: OD ' + C.fmtMm(r.right.mono) + ' / OS ' + C.fmtMm(r.left.mono) + ' мм'
        : 'PD: ' + C.fmtMm(C.parseNum(d.pd)) + ' мм',
      'Запас: ' + C.fmtMm(C.parseNum(d.allowance)) + ' мм',
      'Минимальный диаметр: ' + C.fmtMm(r.minDiameter) + ' мм' +
        (d.pdMode === 'mono' ? ' (OD ' + C.fmtMm(r.right.minDiameter) + ', OS ' + C.fmtMm(r.left.minDiameter) + ')' : '')
    ];
    var blankMax = Math.max(r.right.blank || Infinity, r.left.blank || Infinity);
    lines.push('Заготовка: ' + (isFinite(blankMax) ? 'Ø' + blankMax + ' мм' : 'больше 85 мм'));
    return lines.join('\n').replace(/\u2212/g, '-');
  }

  /* ---------------- Справка ---------------- */

  function renderExamples() {
    var src = [
      [-2, 1, 90], [-1.5, 4, 180], [-2.75, 2.75, 135], [5.75, 0.25, 95],
      [3.5, 3.5, 100], [0, 3.75, 180], [2, 2, 40]
    ];
    var rows = src.map(function (s) {
      var plus = { sph: s[0], cyl: s[1], axis: s[2] };
      var minus = C.transpose(plus);
      function cell(rx) {
        return '<span class="mono">' + C.fmtD(rx.sph) + ' / ' + C.fmtD(rx.cyl) + ' × ' + rx.axis + '°</span>';
      }
      return '<tr><td>' + cell(plus) + '</td><td>' + cell(minus) + '</td></tr>';
    }).join('');
    $('#examples tbody').innerHTML = rows;
  }

  /* ---------------- Общие действия ---------------- */

  function recalc() {
    EYES.forEach(renderEyeResult);
    renderDiamResult();
  }

  var snackTimer = null;
  function snack(text) {
    var el = $('#snackbar');
    el.textContent = text;
    el.classList.add('snackbar--show');
    clearTimeout(snackTimer);
    snackTimer = setTimeout(function () { el.classList.remove('snackbar--show'); }, 2200);
  }

  function copyText(text) {
    if (!text) { snack('Нечего копировать — заполните поля'); return; }
    if (bridge && bridge.copy) { bridge.copy(text); snack('Скопировано'); return; }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { snack('Скопировано'); }, function () { fallbackCopy(text); });
      return;
    }
    fallbackCopy(text);
  }

  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
    document.body.removeChild(ta);
    snack(ok ? 'Скопировано' : 'Не удалось скопировать');
  }

  function shareText(text) {
    if (!text) { snack('Нечего отправлять — заполните поля'); return; }
    if (bridge && bridge.share) { bridge.share(text); return; }
    if (navigator.share) { navigator.share({ text: text }).catch(function () {}); return; }
    copyText(text);
  }

  function setTab(tab, fromUser) {
    if (!TAB_TITLES[tab]) tab = 'transpose';
    state.tab = tab;
    $all('.tabbar__btn').forEach(function (b) {
      var on = b.getAttribute('data-tab') === tab;
      b.setAttribute('aria-selected', String(on));
      b.tabIndex = on ? 0 : -1;
    });
    $all('.panel').forEach(function (p) { p.hidden = p.id !== 'panel-' + tab; });
    $('#appbar-sub').textContent = TAB_TITLES[tab];
    if (fromUser) window.scrollTo(0, 0);
    save();
  }

  function bindActions() {
    $('.tabbar').addEventListener('click', function (e) {
      var b = e.target.closest('.tabbar__btn');
      if (b) setTab(b.getAttribute('data-tab'), true);
    });
    $('.tabbar').addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      var tabs = $all('.tabbar__btn');
      var i = tabs.indexOf(document.activeElement);
      if (i < 0) return;
      var next = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
      next.focus();
      setTab(next.getAttribute('data-tab'), true);
    });

    $('#btn-copy-rx').addEventListener('click', function () { copyText(rxSummary()); });
    $('#btn-share-rx').addEventListener('click', function () { shareText(rxSummary()); });
    $('#btn-od-os').addEventListener('click', function () {
      state.rx.os = Object.assign({}, state.rx.od);
      renderEyes();
      recalc();
      save();
      snack('Рецепт OD перенесён в OS');
    });
    $('#btn-reset-rx').addEventListener('click', function () {
      state.rx = defaults().rx;
      renderEyes();
      recalc();
      save();
    });

    $all('[data-pdmode]').forEach(function (b) {
      b.addEventListener('click', function () {
        var mode = b.getAttribute('data-pdmode');
        if (mode === state.diam.pdMode) return;
        // Переносим значение между режимами, чтобы не вводить заново.
        if (mode === 'mono') {
          var pd = C.parseNum(state.diam.pd);
          if (isFinite(pd) && !state.diam.pdR && !state.diam.pdL) {
            state.diam.pdR = state.diam.pdL = C.fmtMm(pd / 2);
          }
        } else {
          var r = C.parseNum(state.diam.pdR);
          var l = C.parseNum(state.diam.pdL);
          if (isFinite(r) && isFinite(l) && !state.diam.pd) state.diam.pd = C.fmtMm(r + l);
        }
        state.diam.pdMode = mode;
        renderPdFields();
        recalc();
        save();
      });
    });
    $('#btn-copy-diam').addEventListener('click', function () { copyText(diamSummary()); });
    $('#btn-reset-diam').addEventListener('click', function () {
      state.diam = defaults().diam;
      renderDiamFields();
      recalc();
      save();
    });
  }

  // Вызывается из Android по кнопке «Назад». true — событие обработано.
  window.OptiCalcApp = {
    onBack: function () {
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
      if (state.tab !== 'transpose') { setTab('transpose', true); return true; }
      return false;
    }
  };

  function init() {
    renderEyes();
    renderDiamFields();
    renderExamples();
    bindFields(document.getElementById('main'));
    bindActions();
    setTab(state.tab, false);
    recalc();
    if (bridge && bridge.version) {
      try { $('#app-version').textContent = bridge.version(); } catch (err) { /* версия не критична */ }
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
