'use strict';
/*  АЛТЫН ҚАМАЛ / ЗОЛОТАЯ КРЕПОСТЬ — оригинальный кинематографичный платформер.
    Вся графика рисуется кодом (canvas 2D), звук синтезируется (audio.js). */
(function () {
  const I18N = window.AQ_I18N, LEVELS = window.AQ_LEVELS, SND = window.AQ_Audio, LRN = window.AQ_Learn, WD = LRN.W, PR = window.AQ_Props;
  const RW = 480, RH = 240, H = 270, TW = 40, TH = 80, STEP = 1 / 60;
  const TIME_TOTAL = 45 * 60;
  const GRAV = 1000;
  const FLOOR = new Set('_TW|^~prGPEhHxsbf@gKdwQvoYMFecCkilJnqUujXzmLNOBDVAZI<>t'.split(''));
  const D2R = Math.PI / 180;
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;

  // ───────────────────────── Хранилище и язык ─────────────────────────
  const store = {
    get(k, d) { try { const v = localStorage.getItem('aq_' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('aq_' + k, JSON.stringify(v)); } catch (e) { /* нет хранилища */ } }
  };
  function detectLang() {
    const l = (navigator.language || 'ru').toLowerCase();
    if (l.startsWith('kk')) return 'kk';
    if (l.startsWith('en')) return 'en';
    return 'ru';
  }
  // версия 5: Небесная башня переехала с 8-го места на 12-е — переносим её задание, монеты и фразы
  if (store.get('dataV', 0) < 5) {
    const tk = store.get('tasks', {}); if (tk[7]) { tk[11] = tk[7]; delete tk[7]; store.set('tasks', tk); }
    const g7 = store.get('got7', null); if (g7) { store.set('got11', g7); store.set('got7', []); }
    const bl = store.get('built', {}), nb = {}; let ch = false;
    for (const k of Object.keys(bl)) { const m = k.replace(/p7_/, 'p11_'); if (m !== k) ch = true; nb[m] = bl[k]; }
    if (ch) store.set('built', nb);
    store.set('dataV', 5);
  }
  // версия 6: перед башней добавлено 20 уровней — башня переезжает с 12-го места на 32-е
  if (store.get('dataV', 0) < 6) {
    const tk = store.get('tasks', {}); if (tk[11]) { tk[31] = tk[11]; delete tk[11]; store.set('tasks', tk); }
    const g11 = store.get('got11', null); if (g11) { store.set('got31', g11); store.set('got11', []); }
    const bl = store.get('built', {}), nb = {}; let ch = false;
    for (const k of Object.keys(bl)) { const m = k.replace(/p11_/, 'p31_'); if (m !== k) ch = true; nb[m] = bl[k]; }
    if (ch) store.set('built', nb);
    store.set('dataV', 6);
  }
  let lang = store.get('lang', detectLang());
  if (!I18N[lang]) lang = 'ru';
  const tr = (k) => I18N[lang][k];
  let soundOn = store.get('sound', true);
  SND.setEnabled(soundOn);
  let musicMode = store.get('music', 'some');
  SND.setMusicMode(musicMode);
  // киноэффекты: film — старая плёнка в главах и ирисовые шторки, crt — ещё и «ретро-ТВ» в игре, off — без эффектов
  let fxMode = store.get('fx', 'film');
  // кошелёк и гардероб
  let wallet = store.get('coins', 0);
  const owned = new Set(store.get('owned', ['erlan', 'none', 'nopet']));
  const equip = Object.assign({ skin: 'erlan', trail: 'none', pet: 'nopet' }, store.get('equip', {}));
  function addCoins(n) { wallet = Math.max(0, wallet + n); store.set('coins', wallet); }
  // изучаемый язык (en / kk / pl) и необязательный таймер
  let target = store.get('target', lang === 'en' ? 'kk' : 'en');
  let timed = store.get('timed', false);
  function fixTarget() { if (target === lang || !LRN.TARGETS.includes(target)) target = LRN.TARGETS.find((t) => t !== lang); }
  fixTarget();
  const tName = (t) => LRN.NAMES[lang][t || target];

  // ───────────────────────── Холст и масштаб ─────────────────────────
  const cv = document.getElementById('game');
  const ctx = cv.getContext('2d');
  let VW = RW, K = 1, OX = 0, cssFit = 1;
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const sw = window.innerWidth, sh = window.innerHeight;
    VW = Math.max(RW, Math.min(Math.round(RW * 1.75), Math.round(H * sw / sh)));
    cssFit = Math.min(sw / VW, sh / H);
    cv.style.width = Math.round(VW * cssFit) + 'px';
    cv.style.height = Math.round(H * cssFit) + 'px';
    cv.width = Math.round(VW * cssFit * dpr);
    cv.height = Math.round(H * cssFit * dpr);
    K = cv.width / VW;
    OX = Math.round((VW - RW) / 2);
    roomCache = null;
  }

  // ───────────────────────── Темы уровней ─────────────────────────
  const THEMES = [
    { bg: '#1d2b53', b1: '#26386b', b2: '#21305d', mortar: '#131b38', top: '#8fb3e6', front: '#3d5a8f', block: '#2f4c86', blockL: '#4a6db0', o1: '#2ec4b6', o2: '#ffcf40', sky: ['#070b26', '#2b2d7a'], light: '#ffb347', guard: '#2a9d4f' },
    { bg: '#3a1d52', b1: '#4a2668', b2: '#41205c', mortar: '#22102f', top: '#f0cd86', front: '#9c6b2f', block: '#62357f', blockL: '#8a55b0', o1: '#ff5d8f', o2: '#ffd23f', sky: ['#140832', '#7a2e8e'], light: '#ffc861', guard: '#d62839' },
    { bg: '#123d3a', b1: '#18504b', b2: '#154541', mortar: '#0a2422', top: '#b5ecae', front: '#3f8a5a', block: '#1f6b5c', blockL: '#2f8f7a', o1: '#f9f871', o2: '#ff9f1c', sky: ['#06142e', '#1d4e89'], light: '#fff3a3', guard: '#3a86ff' },
    { bg: '#4a1414', b1: '#5e1d16', b2: '#521813', mortar: '#260808', top: '#ffbd5a', front: '#a0461b', block: '#7a2a18', blockL: '#a33c1f', o1: '#ffd166', o2: '#ff4d6d', sky: ['#2b0505', '#c2451a'], light: '#ff9a3c', guard: '#f77f00' },
    { bg: '#1e3a6e', b1: '#27498a', b2: '#22427d', mortar: '#11213f', top: '#f4f7ff', front: '#8aa6d6', block: '#3c64b0', blockL: '#5b85d6', o1: '#7de2fc', o2: '#ffd700', sky: ['#0d1b4c', '#ff8c42'], light: '#ffe08a', guard: '#9d4edd' },
    // 5 — Пальмовый оазис (улица: небо, дюны, город караванщиков)
    { bg: '#c98d4a', b1: '#d9a05c', b2: '#cf9752', mortar: '#8a5a2b', top: '#f6dca0', front: '#c8873f', block: '#b9783c', blockL: '#dba060', o1: '#2ec4b6', o2: '#ffd23f', sky: ['#1e5aa8', '#6fb3d9'], light: '#fff0b0', guard: '#e07a1f', out: 'oasis' },
    // 6 — Царский зверинец (мраморная аркада на закате)
    { bg: '#4a2a5e', b1: '#5a3470', b2: '#512e66', mortar: '#2a1438', top: '#f3e6f7', front: '#b89ac8', block: '#7a5a96', blockL: '#a07cc0', o1: '#2ec46b', o2: '#ffd23f', sky: ['#2b1a4f', '#f08a5d'], light: '#ffcf8a', guard: '#2a9d4f', out: 'zoo' },
    // 7 — Зимний царский сад (снег, лёд, северное сияние)
    { bg: '#1d3b6e', b1: '#264a85', b2: '#22437a', mortar: '#10224a', top: '#f4f9ff', front: '#9fbbe0', block: '#5a7fb8', blockL: '#86a8dc', o1: '#7de2fc', o2: '#e8f4ff', sky: ['#061633', '#6f8fc7'], light: '#bfe3ff', guard: '#3a86ff', out: 'winter', snow: true },
    // 8 — Изумрудные джунгли (лианы, листья-батуты, светлячки)
    { bg: '#1f4a2e', b1: '#28603a', b2: '#235533', mortar: '#10301c', top: '#b8f28a', front: '#5a8a3a', block: '#3d6b2f', blockL: '#5e9447', o1: '#ff5d8f', o2: '#ffd23f', sky: ['#0b2a1c', '#2f7a4a'], light: '#e6ff9a', guard: '#e07a1f', out: 'jungle' },
    // 9 — Река водопадов (каменные берега, брызги, радуга)
    { bg: '#2f5a6a', b1: '#3a6e80', b2: '#356575', mortar: '#1a3640', top: '#d8f0e8', front: '#6a9488', block: '#4f7f86', blockL: '#74a8ae', o1: '#7de2fc', o2: '#ffd23f', sky: ['#3f8fc8', '#a9e0f2'], light: '#e6fbff', guard: '#3a86ff', out: 'river' },
    // 10 — Черепаший остров (песок, бирюзовое море, пальмы)
    { bg: '#d9b77a', b1: '#e6c58a', b2: '#dfbd80', mortar: '#a07c44', top: '#fff0c8', front: '#d6a85c', block: '#c99a56', blockL: '#ebc27e', o1: '#2ec4b6', o2: '#ff5d8f', sky: ['#2b8fd6', '#8fd8f2'], light: '#fffbe0', guard: '#e63946', out: 'island' },
    // 11 — Дворец песен (мрамор, золото, фонари, салют)
    { bg: '#3a1f5a', b1: '#4a2a70', b2: '#432566', mortar: '#1f1033', top: '#fff1c8', front: '#c9a2e0', block: '#6a4a96', blockL: '#9a78c8', o1: '#ffd23f', o2: '#ff5d8f', sky: ['#120a3a', '#d9774a'], light: '#ffd98a', guard: '#9d4edd', out: 'palace' },
    // 12 — Кристальные пещеры (аметист, бирюзовые друзы, мерцающие мосты)
    { bg: '#24124a', b1: '#2e1a5c', b2: '#281650', mortar: '#120a2a', top: '#e2d4ff', front: '#8a6ac8', block: '#3e2a78', blockL: '#5a44a0', o1: '#7de2fc', o2: '#ff8fd8', sky: ['#0c0620', '#3a1f6e'], light: '#c8b0ff', guard: '#7de2fc', out: 'crystal' },
    // 13 — Великая степь (ковыль, юрты, горы Алатау)
    { bg: '#b8964a', b1: '#c9a85c', b2: '#bf9e52', mortar: '#7a5a2a', top: '#efe2a8', front: '#b08a48', block: '#9a7a44', blockL: '#bf9c60', o1: '#2b6cb0', o2: '#ffd23f', sky: ['#2f7fd0', '#9fd3f0'], light: '#fff6c8', guard: '#b5172f', out: 'steppe' },
    // 14 — Небесные острова (облака, радуга, парящие скалы)
    { bg: '#7a9ad0', b1: '#8aa8dc', b2: '#829fd4', mortar: '#4a6aa0', top: '#ffffff', front: '#b8c8e8', block: '#8a7ab0', blockL: '#a898cc', o1: '#ff8fc0', o2: '#ffd23f', sky: ['#3f7fe0', '#ffe2f0'], light: '#fffbe0', guard: '#3a86ff', out: 'sky' },
    // 15 — Базар Шёлкового пути (глина, бирюзовые изразцы, ковры)
    { bg: '#c98a54', b1: '#d69a62', b2: '#cf925a', mortar: '#8a5430', top: '#f6e0b0', front: '#2a9db0', block: '#b8743e', blockL: '#d89858', o1: '#2ec4b6', o2: '#ffd23f', sky: ['#f08a4b', '#ffc46b'], light: '#fff0c0', guard: '#7b2cbf', out: 'bazaar' },
    // 16 — Замок теней (тёмный камень, свечи, призраки; во тьме видно только свет)
    { bg: '#1a1628', b1: '#221d34', b2: '#1e192e', mortar: '#0c0a14', top: '#8a84a8', front: '#4a4466', block: '#2e2a44', blockL: '#3e3a5a', o1: '#9cc8ff', o2: '#c77dff', sky: ['#05040c', '#2a1f4a'], light: '#ffcf8a', guard: '#5a5a7a', dark: true }
  ];

  // ───────────────────────── Ввод ─────────────────────────
  const KEYS = ['left', 'right', 'up', 'down', 'a', 'b', 'walk', 'pause', 'enter', 'hint'];
  const kb = {}, tc = {}, gp = {}, latch = {};
  const keys = {}, prev = {};
  KEYS.forEach((k) => { kb[k] = tc[k] = gp[k] = keys[k] = prev[k] = latch[k] = false; });
  const KEYMAP = {
    ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down', Space: 'b', KeyK: 'b', KeyX: 'b', ControlLeft: 'a', ControlRight: 'a',
    KeyJ: 'a', KeyZ: 'a', ShiftLeft: 'walk', ShiftRight: 'walk', KeyP: 'pause', KeyH: 'hint', Escape: 'pause', Enter: 'enter', NumpadEnter: 'enter'
  };
  window.addEventListener('keydown', (e) => {
    SND.init();
    const k = KEYMAP[e.code];
    if (k) { if (!kb[k]) latch[k] = true; kb[k] = true; e.preventDefault(); }
  });
  window.addEventListener('keyup', (e) => { const k = KEYMAP[e.code]; if (k) { kb[k] = false; e.preventDefault(); } });
  window.addEventListener('blur', () => { KEYS.forEach((k) => { kb[k] = false; }); if (scene === 'game' && !paused) paused = true; });
  document.addEventListener('visibilitychange', () => { if (document.hidden && scene === 'game') paused = true; });
  const pressed = (k) => (keys[k] && !prev[k]) || latch[k];

  // Сенсорное управление
  let touchUI = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
  let walkToggle = false;
  const touches = new Map();
  const CTRL = { pad: { x: 66, y: 196, r: 58 }, a: { x: 0, y: 188, r: 27 }, b: { x: 0, y: 226, r: 25 }, walk: { x: 0, y: 128, r: 17 }, pause: { x: 0, y: 16, r: 13 }, hint: { x: 0, y: 16, r: 13 } };
  function layoutControls() {
    CTRL.a.x = VW - 40; CTRL.b.x = VW - 100; CTRL.walk.x = VW - 34; CTRL.pause.x = VW - 18; CTRL.hint.x = VW - 50;
  }
  function toLogical(t) {
    const r = cv.getBoundingClientRect();
    return { x: (t.clientX - r.left) / r.width * VW, y: (t.clientY - r.top) / r.height * H };
  }
  function recomputeTouch() {
    tc.left = tc.right = tc.up = tc.down = tc.a = tc.b = false;
    for (const [, t] of touches) {
      if (t.ctrl === 'pad') {
        const dx = t.x - CTRL.pad.x, dy = t.y - CTRL.pad.y;
        if (dx < -14) tc.left = true; if (dx > 14) tc.right = true;
        if (dy < -18) tc.up = true; if (dy > 18) tc.down = true;
      } else if (t.ctrl === 'a') tc.a = true;
      else if (t.ctrl === 'b') tc.b = true;
    }
  }
  function hitCtrl(p) {
    const d = (c) => Math.hypot(p.x - c.x, p.y - c.y);
    if (d(CTRL.pause) < CTRL.pause.r + 10) return 'pause';
    if (d(CTRL.hint) < CTRL.hint.r + 8) return 'hint';
    if (d(CTRL.walk) < CTRL.walk.r + 6) return 'walk';
    if (d(CTRL.a) < CTRL.a.r + 10) return 'a';
    if (d(CTRL.b) < CTRL.b.r + 8) return 'b';
    if (p.x < VW * 0.42 && p.y > 90) return 'pad';
    return null;
  }
  function onTouchStart(e) {
    e.preventDefault(); SND.init(); touchUI = true;
    for (const t of e.changedTouches) {
      const p = toLogical(t);
      if (scene !== 'game' || paused || gameOverState || overlay) { uiTap(p); continue; }
      const c = hitCtrl(p);
      if (c === 'pause') { paused = true; continue; }
      if (c === 'hint') { showGoalHint(); continue; }
      if (c === 'walk') { walkToggle = !walkToggle; continue; }
      if (c === 'a' && !tc.a) latch.a = true;
      if (c === 'b' && !tc.b) latch.b = true;
      touches.set(t.identifier, { ctrl: c, x: p.x, y: p.y });
      if (c === 'pad') {
        const before = { up: tc.up, down: tc.down, left: tc.left, right: tc.right };
        recomputeTouch();
        ['up', 'down', 'left', 'right'].forEach((k) => { if (tc[k] && !before[k]) latch[k] = true; });
      }
    }
    recomputeTouch();
  }
  function onTouchMove(e) {
    e.preventDefault();
    for (const t of e.changedTouches) {
      const s = touches.get(t.identifier); if (!s) continue;
      const p = toLogical(t); s.x = p.x; s.y = p.y;
      if (s.ctrl === 'pad') { s.x = clamp(p.x, CTRL.pad.x - 80, CTRL.pad.x + 80); }
    }
    const before = { up: tc.up, down: tc.down, left: tc.left, right: tc.right };
    recomputeTouch();
    ['up', 'down', 'left', 'right'].forEach((k) => { if (tc[k] && !before[k]) latch[k] = true; });
  }
  function onTouchEnd(e) {
    e.preventDefault();
    for (const t of e.changedTouches) touches.delete(t.identifier);
    recomputeTouch();
  }
  cv.addEventListener('touchstart', onTouchStart, { passive: false });
  cv.addEventListener('touchmove', onTouchMove, { passive: false });
  cv.addEventListener('touchend', onTouchEnd, { passive: false });
  cv.addEventListener('touchcancel', onTouchEnd, { passive: false });
  cv.addEventListener('mousedown', (e) => { SND.init(); if (scene !== 'game' || paused || gameOverState || overlay) uiTap(toLogical(e)); else if (touchUI) { const c = hitCtrl(toLogical(e)); if (c === 'pause') paused = true; if (c === 'hint') showGoalHint(); } });

  function pollGamepad() {
    KEYS.forEach((k) => { gp[k] = false; });
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const p of pads) {
      if (!p) continue;
      const ax = p.axes[0] || 0, ay = p.axes[1] || 0, b = (i) => p.buttons[i] && p.buttons[i].pressed;
      if (ax < -0.5 || b(14)) gp.left = true; if (ax > 0.5 || b(15)) gp.right = true;
      if (ay < -0.5 || b(12) || b(3)) gp.up = true; if (ay > 0.5 || b(13)) gp.down = true;
      if (b(0)) gp.b = true; if (b(2) || b(1)) gp.a = true; if (b(4) || b(5) || b(6) || b(7)) gp.walk = true;
      if (b(9)) gp.pause = true; if (b(0)) gp.enter = true;
    }
  }
  function readInput() {
    pollGamepad();
    KEYS.forEach((k) => { keys[k] = kb[k] || tc[k] || gp[k]; });
    keys.walk = keys.walk || walkToggle;
  }
  function endInput() { KEYS.forEach((k) => { prev[k] = keys[k]; latch[k] = false; }); }

  // ───────────────────────── Позы и скелет ─────────────────────────
  function P(o) { return Object.assign({ b: 0, h: 0, l1: 0, k1: 0, l2: 0, k2: 0, a1: 0, e1: 0, a2: 0, e2: 0, s: 0, hy: 32, g: 1, rot: 0, dy: 0 }, o); }
  const POSE = {
    stand: P({ b: 2, l1: 4, k1: -4, l2: -5, k2: -3, a1: 5, e1: 12, a2: -4, e2: 10 }),
    breathe: P({ b: 4, h: 3, l1: 4, k1: -6, l2: -5, k2: -5, a1: 8, e1: 18, a2: -2, e2: 14 }),
    run1: P({ b: 14, l1: 40, k1: -14, l2: -30, k2: -42, a1: -38, e1: 50, a2: 42, e2: 46 }),
    run2: P({ b: 16, l1: 6, k1: -30, l2: -2, k2: -105, a1: -6, e1: 62, a2: 8, e2: 62, dy: -3 }),
    run3: P({ b: 14, l1: -30, k1: -42, l2: 40, k2: -14, a1: 42, e1: 46, a2: -38, e2: 50 }),
    run4: P({ b: 16, l1: -2, k1: -105, l2: 6, k2: -30, a1: 8, e1: 62, a2: -6, e2: 62, dy: -3 }),
    walk1: P({ b: 5, l1: 22, k1: -6, l2: -18, k2: -14, a1: -14, e1: 20, a2: 16, e2: 18 }),
    walk2: P({ b: 6, l1: 2, k1: -14, l2: -2, k2: -50, a1: 0, e1: 22, a2: 2, e2: 20 }),
    walk3: P({ b: 5, l1: -18, k1: -14, l2: 22, k2: -6, a1: 16, e1: 18, a2: -14, e2: 20 }),
    walk4: P({ b: 6, l1: -2, k1: -50, l2: 2, k2: -14, a1: 2, e1: 20, a2: 0, e2: 22 }),
    skid: P({ b: -14, l1: 30, k1: -10, l2: -12, k2: -40, a1: 40, e1: 30, a2: 70, e2: 20 }),
    crouch: P({ b: 32, h: -8, l1: 88, k1: -145, l2: 52, k2: -132, a1: 38, e1: 30, a2: 22, e2: 40 }),
    prep: P({ b: 22, l1: 48, k1: -84, l2: 20, k2: -72, a1: -42, e1: 30, a2: -52, e2: 30 }),
    jumpRun: P({ g: 0, hy: 30, b: 14, l1: 72, k1: -50, l2: -48, k2: -52, a1: 130, e1: 20, a2: -62, e2: 30 }),
    jumpStand: P({ g: 0, hy: 30, b: 8, l1: 58, k1: -84, l2: -12, k2: -74, a1: 150, e1: 15, a2: 140, e2: 15 }),
    fall: P({ g: 0, hy: 31, b: -4, l1: 22, k1: -46, l2: -12, k2: -30, a1: 165, e1: 25, a2: 150, e2: 30 }),
    reach: P({ b: 0, l1: 0, k1: 0, l2: -6, k2: -4, a1: 178, e1: 0, a2: 172, e2: 0 }),
    hang: P({ g: 0, hy: 31, b: -2, l1: 10, k1: -12, l2: -6, k2: -14, a1: 180, e1: 0, a2: 176, e2: 0 }),
    hang2: P({ g: 0, hy: 31, b: 2, l1: 2, k1: -8, l2: -12, k2: -18, a1: 180, e1: 0, a2: 176, e2: 0 }),
    climbA: P({ g: 0, hy: 31, b: 38, h: 12, l1: 12, k1: -22, l2: -10, k2: -32, a1: -8, e1: 72, a2: -4, e2: 72 }),
    climbB: P({ g: 0, hy: 17, b: 30, l1: 98, k1: -152, l2: 40, k2: -104, a1: 22, e1: 22, a2: 12, e2: 22 }),
    land: P({ b: 26, l1: 70, k1: -120, l2: 40, k2: -110, a1: 50, e1: 30, a2: 30, e2: 40 }),
    guard: P({ b: 6, l1: 32, k1: -34, l2: -30, k2: -12, a1: 55, e1: 35, s: 10, a2: -22, e2: 62 }),
    guard2: P({ b: 8, l1: 30, k1: -38, l2: -30, k2: -16, a1: 58, e1: 36, s: 8, a2: -20, e2: 64, h: 3 }),
    advance: P({ b: 10, l1: 46, k1: -28, l2: -22, k2: -26, a1: 60, e1: 30, s: 8, a2: -24, e2: 60 }),
    retreat: P({ b: 2, l1: 18, k1: -40, l2: -40, k2: -8, a1: 56, e1: 38, s: 12, a2: -20, e2: 64 }),
    windup: P({ b: -4, l1: 28, k1: -30, l2: -34, k2: -10, a1: 140, e1: 50, s: 20, a2: -30, e2: 70 }),
    lunge: P({ b: 22, l1: 62, k1: -46, l2: -52, k2: -4, a1: 88, e1: 2, s: 0, a2: -62, e2: 20 }),
    parry: P({ b: 0, l1: 28, k1: -30, l2: -30, k2: -12, a1: 96, e1: 70, s: 22, a2: -12, e2: 60 }),
    blocked: P({ b: -12, l1: 20, k1: -30, l2: -36, k2: -10, a1: 120, e1: 60, s: 30, a2: -40, e2: 50 }),
    hurt: P({ b: -24, h: -18, l1: 12, k1: -22, l2: -22, k2: -10, a1: 60, e1: 40, a2: -52, e2: 30 }),
    drink: P({ b: -8, h: -26, l1: 4, k1: -4, l2: -5, k2: -3, a1: 152, e1: 132, a2: -5, e2: 12 }),
    pick: P({ b: 50, h: -10, l1: 80, k1: -125, l2: 40, k2: -115, a1: 60, e1: 10, a2: 30, e2: 30 }),
    dead: P({ g: 0, hy: 6, rot: -90, b: -10, h: -20, l1: 10, k1: -15, l2: -20, k2: -10, a1: 120, e1: 20, a2: 160, e2: 10, dy: -5 }),
    ring: P({ b: -6, h: -20, l1: 10, k1: -6, l2: -10, k2: -4, a1: 165, e1: 20, a2: 150, e2: 30 })
  };
  const POSE_KEYS = ['b', 'h', 'l1', 'k1', 'l2', 'k2', 'a1', 'e1', 'a2', 'e2', 's', 'hy', 'g', 'rot', 'dy'];
  function mixPose(a, b, t, out) {
    out = out || {};
    for (const k of POSE_KEYS) out[k] = a[k] + (b[k] - a[k]) * t;
    return out;
  }
  const ANIM = {
    run: { f: ['run1', 'run2', 'run3', 'run4'], d: 0.13 },
    walk: { f: ['walk1', 'walk2', 'walk3', 'walk4'], d: 0.22 },
    idle: { f: ['stand', 'breathe'], d: 1.4 },
    guard: { f: ['guard', 'guard2'], d: 0.9 },
    hang: { f: ['hang', 'hang2'], d: 0.8 }
  };
  function sampleAnim(name, t) {
    const a = ANIM[name], n = a.f.length, u = t / a.d, i = Math.floor(u) % n, f = u - Math.floor(u);
    const s = f * f * (3 - 2 * f);
    return mixPose(POSE[a.f[i]], POSE[a.f[(i + 1) % n]], s);
  }
  const legH = (l, k) => Math.cos(l * D2R) * 15 + Math.cos((l + k) * D2R) * 16;

  // Палитры персонажей
  const PAL_HERO = { kind: 'hero', skin: '#e9b07f', skinD: '#c98d5c', coat: '#11a89e', coatD: '#0b7a73', trim: '#ffd23f', sash: '#e63946', pants: '#f4ead2', pantsD: '#cfc2a0', boot: '#3b2416', hat: '#d1172b', fur: '#f3e3c3', hatStyle: 'borik' };
  // Гардероб: наряды, след меча, спутник (цены в монетах)
  const SKINS = {
    erlan: { price: 0, pal: {} },
    batyr: { price: 80, pal: { coat: '#5c6b80', coatD: '#424e60', trim: '#ffd23f', sash: '#b5172f', pants: '#3a3a46', pantsD: '#2a2a33', boot: '#2a1a10', hat: '#c9ced8', fur: '#b5172f', hatStyle: 'helm' } },
    nomad: { price: 100, pal: { coat: '#8a5a2b', coatD: '#6b4320', trim: '#e9c46a', sash: '#2a9d8f', pants: '#efe3c8', pantsD: '#cbbd9c', boot: '#3b2416', hat: '#b5172f', fur: '#7a5230', hatStyle: 'tymaq' } },
    winter: { price: 120, pal: { coat: '#f1f5fb', coatD: '#c9d4e6', trim: '#7de2fc', sash: '#3a86ff', pants: '#dbe6f5', pantsD: '#b8c6dc', boot: '#5a3a2a', hat: '#3a86ff', fur: '#ffffff', hatStyle: 'tymaq' } },
    sultan: { price: 180, pal: { coat: '#6a1b9a', coatD: '#4a126c', trim: '#ffd700', sash: '#ffd700', pants: '#fff4d6', pantsD: '#e0d2b0', boot: '#7a1f1f', hat: '#fff4d6', fur: '#ffd700', hatStyle: 'turban' } },
    shadow: { price: 250, pal: { coat: '#1b1f3a', coatD: '#11142a', trim: '#7de2fc', sash: '#c77dff', pants: '#262a4a', pantsD: '#1a1d36', boot: '#0d0e1c', hat: '#1b1f3a', fur: '#3a3f6a', hatStyle: 'hood' } },
    ranger: { price: 140, pal: { coat: '#3f7a3a', coatD: '#2c5a28', trim: '#e9c46a', sash: '#ff9f1c', pants: '#c8b88a', pantsD: '#a89868', boot: '#4a2e14', hat: '#c8a86a', fur: '#3f7a3a', hatStyle: 'safari' } },
    sailor: { price: 140, pal: { coat: '#f4f7ff', coatD: '#cdd8ee', trim: '#1d4e89', sash: '#e63946', pants: '#1d4e89', pantsD: '#153a66', boot: '#2a1a10', hat: '#f4f7ff', fur: '#1d4e89', hatStyle: 'cap' } },
    khan: { price: 300, pal: { coat: '#b5172f', coatD: '#8a0f22', trim: '#ffd700', sash: '#ffd700', pants: '#fff4d6', pantsD: '#e0d2b0', boot: '#3a1a10', hat: '#ffd700', fur: '#ffffff', hatStyle: 'crown' } }
  };
  const TRAILS = { none: { price: 0 }, fire: { price: 60, cols: ['#ff9f1c', '#ffd166', '#e63946'] }, ice: { price: 60, cols: ['#7de2fc', '#e8f4ff', '#3a86ff'] }, rainbow: { price: 120, cols: ['#ff5d8f', '#ffd23f', '#2ec46b', '#7de2fc', '#c77dff'] }, water: { price: 90, cols: ['#4fd1e0', '#e6fbff', '#1f8fc2'] }, notes: { price: 110, cols: ['#ffd23f', '#ff8fab', '#7de2fc'] } };
  const PETS = { nopet: { price: 0 }, eagle: { price: 150 }, monkey: { price: 150 }, parrot: { price: 170 } };
  const palCache = {};
  function heroPal(id) { id = id || equip.skin; return palCache[id] || (palCache[id] = Object.assign({}, PAL_HERO, (SKINS[id] || SKINS.erlan).pal)); }
  function guardPal(theme, boss) {
    if (boss) return { kind: 'boss', skin: '#9c8bb5', skinD: '#7a6a94', coat: '#24123d', coatD: '#170a29', trim: '#ffd700', sash: '#9d4edd', pants: '#2d1b4e', pantsD: '#1f1238', boot: '#0d0718', hat: '#ffd700', fur: '#9d4edd', eye: '#ff3355' };
    const c = THEMES[theme].guard;
    return { kind: 'guard', skin: '#c48a5f', skinD: '#a06b45', coat: '#5b6478', coatD: '#3e4556', trim: '#c9ced8', sash: c, pants: '#2e2a33', pantsD: '#221f27', boot: '#1d1712', hat: '#9aa3b5', fur: c, eye: '#ffeb99' };
  }

  // Рисование фигуры: x — центр, fy — уровень стоп, face — направление (1 вправо, −1 влево)
  function drawFigure(x, fy, face, p, pal, opt) {
    opt = opt || {};
    const ground = Math.max(legH(p.l1, p.k1), legH(p.l2, p.k2)) + 1;
    const hy = p.g * ground + (1 - p.g) * p.hy;
    const V = (ang, len) => [Math.sin(ang * D2R) * len * face, Math.cos(ang * D2R) * len];
    ctx.save();
    ctx.translate(x, fy + p.dy);
    if (p.rot) ctx.rotate(p.rot * D2R * face);
    if (opt.alpha !== undefined) ctx.globalAlpha = opt.alpha;
    const hip = [0, -hy];
    const tor = [Math.sin(p.b * D2R) * 20 * face, -Math.cos(p.b * D2R) * 20];
    const sh = [hip[0] + tor[0], hip[1] + tor[1]];
    const hd = [sh[0] + Math.sin((p.b + p.h) * D2R) * 8.5 * face, sh[1] - Math.cos((p.b + p.h) * D2R) * 8.5];
    const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
    const seg = (a, b, w, c) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); };
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const leg = (l, k, cP, cB, back) => {
      const kn = add(hip, V(l, 15)), ft = add(kn, V(l + k, 16));
      seg(hip, kn, 6.5, cP);
      const mid = [lerp(kn[0], ft[0], 0.25), lerp(kn[1], ft[1], 0.25)];
      seg(kn, mid, 5.5, cP);
      seg(mid, ft, 5.2, cB);
      const toe = add(ft, V(l + k + 90, 6));
      seg(ft, toe, 4, cB);
      return kn;
    };
    const arm = (a, e, cS, back) => {
      const el = add(sh, V(a, 11)), hn = add(el, V(a + e, 10));
      seg(sh, el, back ? 5 : 5.5, cS);
      seg(el, hn, back ? 4.2 : 4.6, cS);
      ctx.fillStyle = back ? pal.skinD : pal.skin;
      ctx.beginPath(); ctx.arc(hn[0], hn[1], 2.4, 0, Math.PI * 2); ctx.fill();
      return hn;
    };
    // задняя рука
    arm(p.a2, p.e2, pal.coatD, true);
    // ножны за спиной (если меч не в руке)
    if (opt.sheath) {
      const s0 = add(hip, [-3 * face, -2]), s1 = add(s0, V(-128, 22));
      seg(s0, s1, 3, '#5a3a1a'); seg(s0, add(s0, V(-128, 3)), 4, pal.trim);
    }
    const kn2 = leg(p.l2, p.k2, pal.pantsD, pal.boot, true);
    const kn1 = leg(p.l1, p.k1, pal.pants, pal.boot, false);
    // полы халата / плаща
    const skirtLen = pal.kind === 'boss' ? 1.9 : 1.05;
    const k1e = [hip[0] + (kn1[0] - hip[0]) * skirtLen, hip[1] + (kn1[1] - hip[1]) * skirtLen];
    const k2e = [hip[0] + (kn2[0] - hip[0]) * skirtLen, hip[1] + (kn2[1] - hip[1]) * skirtLen];
    const nx = Math.cos(p.b * D2R) * face, ny = Math.sin(p.b * D2R);
    ctx.fillStyle = pal.coat;
    ctx.beginPath();
    ctx.moveTo(hip[0] - nx * 6, hip[1] - ny * 6 - 3);
    ctx.lineTo(k2e[0] - 3 * face, k2e[1] + 2);
    ctx.lineTo(k1e[0] + 3 * face, k1e[1] + 2);
    ctx.lineTo(hip[0] + nx * 6, hip[1] + ny * 6 - 3);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = pal.trim; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(k2e[0] - 3 * face, k2e[1] + 2); ctx.lineTo(k1e[0] + 3 * face, k1e[1] + 2); ctx.stroke();
    // туловище
    seg(hip, sh, 11, pal.coat);
    if (pal.kind === 'guard') { seg(add(hip, [0, -4]), add(sh, [0, 3]), 7, pal.hat); seg(add(hip, [0, -9]), add(hip, [0, -9]), 8, pal.trim); }
    seg(add(hip, [nx * 4.5, ny * 4.5 - 1]), add(sh, [nx * 4.5, ny * 4.5 + 2]), 1.5, pal.trim);
    seg(add(hip, [-nx * 5.5, -ny * 5.5 - 2]), add(hip, [nx * 5.5, ny * 5.5 - 2]), 3.2, pal.sash);
    // голова
    seg(sh, add(sh, [(hd[0] - sh[0]) * 0.4, (hd[1] - sh[1]) * 0.4]), 4, pal.skinD);
    ctx.fillStyle = pal.skin;
    ctx.beginPath(); ctx.arc(hd[0], hd[1], 5.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1a1010';
    const ex = hd[0] + 2.6 * face, ey = hd[1] - 0.6;
    if (pal.kind === 'hero') {
      ctx.fillRect(ex - 0.7, ey - 0.8, 1.5, 1.6);
      ctx.fillStyle = '#3a2214'; ctx.fillRect(hd[0] + (face > 0 ? 1 : -4.5), hd[1] + 2.4, 3.5, 1); // усы
      const hs = pal.hatStyle;
      if (hs === 'helm') { // дулыға батыра: стальной шлем с шишаком, бармицей и красным султаном
        ctx.fillStyle = '#8f99ab'; ctx.fillRect(hd[0] - 6, hd[1] - 2, 12, 6.5);
        ctx.fillStyle = pal.hat; ctx.beginPath(); ctx.moveTo(hd[0] - 6.4, hd[1] - 2.5); ctx.quadraticCurveTo(hd[0], hd[1] - 15, hd[0] + 6.4, hd[1] - 2.5); ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fillRect(hd[0] - 3 * face, hd[1] - 9, 1.2, 6);
        ctx.fillStyle = pal.trim; ctx.fillRect(hd[0] - 6.4, hd[1] - 3.6, 12.8, 1.8); ctx.fillRect(hd[0] - 0.7, hd[1] - 16, 1.4, 4);
        ctx.fillStyle = pal.fur; ctx.beginPath(); ctx.moveTo(hd[0], hd[1] - 15); ctx.quadraticCurveTo(hd[0] - 9 * face, hd[1] - 19, hd[0] - 11 * face, hd[1] - 9); ctx.quadraticCurveTo(hd[0] - 5 * face, hd[1] - 14, hd[0], hd[1] - 13); ctx.fill();
        ctx.fillStyle = '#1a1010'; ctx.fillRect(ex - 0.7, ey - 0.8, 1.5, 1.6);
      } else if (hs === 'tymaq') { // тымақ: меховая шапка с ушами
        ctx.fillStyle = pal.fur; roundRect(hd[0] - 7.5, hd[1] - 6, 15, 5, 2.4); ctx.fill();
        ctx.beginPath(); ctx.ellipse(hd[0] - 5 * face, hd[1] + 1.5, 2.6, 5.5, 0.2 * face, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = pal.hat; ctx.beginPath(); ctx.moveTo(hd[0] - 5.5, hd[1] - 5.5); ctx.lineTo(hd[0] - 1, hd[1] - 14); ctx.lineTo(hd[0] + 5.5, hd[1] - 5.5); ctx.closePath(); ctx.fill();
        ctx.fillStyle = pal.trim; ctx.fillRect(hd[0] - 1.6, hd[1] - 15.5, 3, 2.4);
      } else if (hs === 'turban') { // сәлде с пером и самоцветом
        ctx.fillStyle = pal.hat; ctx.beginPath(); ctx.ellipse(hd[0] - 0.5 * face, hd[1] - 5.5, 7.2, 5.4, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(180,150,90,0.6)'; ctx.lineWidth = 0.8;
        for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(hd[0] - 0.5 * face, hd[1] - 4.5 - i * 2.2, 6.6 - i * 1.2, 1.8, 0.15 * face, 0, Math.PI); ctx.stroke(); }
        ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.arc(hd[0] + 3 * face, hd[1] - 6, 1.6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = pal.trim; ctx.beginPath(); ctx.moveTo(hd[0] + 3 * face, hd[1] - 7); ctx.quadraticCurveTo(hd[0] + 1 * face, hd[1] - 17, hd[0] - 3 * face, hd[1] - 19); ctx.quadraticCurveTo(hd[0] + 3 * face, hd[1] - 14, hd[0] + 4 * face, hd[1] - 7); ctx.fill();
      } else if (hs === 'hood') { // капюшон тени со светящимися глазами
        ctx.fillStyle = pal.hat; ctx.beginPath(); ctx.arc(hd[0] - 0.8 * face, hd[1] - 0.5, 7, Math.PI * 0.95, Math.PI * 2.05); ctx.lineTo(hd[0] - 6 * face, hd[1] + 6); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(hd[0] - 5 * face, hd[1] - 6); ctx.lineTo(hd[0] - 10 * face, hd[1] - 9); ctx.lineTo(hd[0] - 6 * face, hd[1] - 2); ctx.fill();
        ctx.fillStyle = '#0d0e1c'; ctx.fillRect(hd[0] - 1 + face, hd[1] - 2.5, 6 * face, 5);
        ctx.fillStyle = pal.trim; ctx.shadowColor = pal.trim; ctx.shadowBlur = 5; ctx.fillRect(ex - 0.8, ey - 0.6, 2, 1.3); ctx.shadowBlur = 0;
      } else if (hs === 'safari') { // шляпа следопыта с широкими полями и пером
        ctx.fillStyle = pal.hat; ctx.beginPath(); ctx.ellipse(hd[0], hd[1] - 4, 9, 2.2, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(hd[0] - 0.4 * face, hd[1] - 5, 5, Math.PI, 0); ctx.fill();
        ctx.fillStyle = pal.coatD; ctx.fillRect(hd[0] - 5, hd[1] - 6, 10, 1.6);
        ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.moveTo(hd[0] - 3 * face, hd[1] - 6); ctx.quadraticCurveTo(hd[0] - 8 * face, hd[1] - 14, hd[0] - 10 * face, hd[1] - 12); ctx.quadraticCurveTo(hd[0] - 6 * face, hd[1] - 9, hd[0] - 2 * face, hd[1] - 5); ctx.fill();
      } else if (hs === 'cap') { // бескозырка моряка с ленточками
        ctx.fillStyle = pal.hat; ctx.beginPath(); ctx.ellipse(hd[0] - 0.5 * face, hd[1] - 6.5, 7, 2.6, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = pal.fur; ctx.fillRect(hd[0] - 6, hd[1] - 5.5, 12, 2.4);
        ctx.strokeStyle = pal.fur; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(hd[0] - 5 * face, hd[1] - 4.5); ctx.quadraticCurveTo(hd[0] - 9 * face, hd[1] - 1, hd[0] - 10 * face, hd[1] + 4); ctx.stroke();
        ctx.fillStyle = '#ffd23f'; ctx.fillRect(hd[0] - 0.8, hd[1] - 5.2, 1.6, 1.6);
      } else if (hs === 'crown') { // ханская корона с зубцами и самоцветами поверх меховой опушки
        ctx.fillStyle = pal.hat; ctx.beginPath();
        ctx.moveTo(hd[0] - 6, hd[1] - 4); ctx.lineTo(hd[0] - 6.5, hd[1] - 12); ctx.lineTo(hd[0] - 3, hd[1] - 8); ctx.lineTo(hd[0], hd[1] - 14);
        ctx.lineTo(hd[0] + 3, hd[1] - 8); ctx.lineTo(hd[0] + 6.5, hd[1] - 12); ctx.lineTo(hd[0] + 6, hd[1] - 4); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.arc(hd[0], hd[1] - 7.5, 1.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#2ec4b6'; ctx.fillRect(hd[0] - 4.5, hd[1] - 7, 1.4, 1.4); ctx.fillRect(hd[0] + 3.1, hd[1] - 7, 1.4, 1.4);
        ctx.fillStyle = pal.fur; roundRect(hd[0] - 6.8, hd[1] - 5.2, 13.6, 3.4, 1.6); ctx.fill();
      } else {
        // борік: тулья и меховая опушка
        ctx.fillStyle = pal.hat;
        ctx.beginPath(); ctx.arc(hd[0] - 0.5 * face, hd[1] - 4.2, 5.2, Math.PI, 0); ctx.fill();
        ctx.fillStyle = pal.trim; ctx.fillRect(hd[0] - 0.8 * face - 0.8, hd[1] - 10.2, 1.6, 2);
        ctx.fillStyle = pal.fur;
        roundRect(hd[0] - 6.8, hd[1] - 5.6, 13.6, 3.8, 1.8); ctx.fill();
      }
    } else {
      // шлем (дулыға) или корона колдуна
      ctx.fillStyle = pal.kind === 'boss' ? '#2b1a45' : '#3b3f4a';
      ctx.beginPath(); ctx.arc(hd[0], hd[1] + 0.5, 4.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = pal.eye; ctx.shadowColor = pal.eye; ctx.shadowBlur = pal.kind === 'boss' ? 6 : 2;
      ctx.fillRect(ex - 0.8, ey - 0.6, 2, 1.4);
      ctx.shadowBlur = 0;
      if (pal.kind === 'boss') {
        ctx.fillStyle = pal.hat;
        ctx.beginPath();
        ctx.moveTo(hd[0] - 6, hd[1] - 3); ctx.lineTo(hd[0] - 7, hd[1] - 12); ctx.lineTo(hd[0] - 3, hd[1] - 6);
        ctx.lineTo(hd[0], hd[1] - 13); ctx.lineTo(hd[0] + 3, hd[1] - 6); ctx.lineTo(hd[0] + 7, hd[1] - 12); ctx.lineTo(hd[0] + 6, hd[1] - 3);
        ctx.closePath(); ctx.fill();
      } else {
        ctx.fillStyle = pal.hat;
        ctx.beginPath(); ctx.moveTo(hd[0] - 6, hd[1] - 2); ctx.quadraticCurveTo(hd[0], hd[1] - 13, hd[0] + 6, hd[1] - 2); ctx.closePath(); ctx.fill();
        ctx.fillRect(hd[0] - 0.6, hd[1] - 14, 1.2, 4);
        ctx.fillStyle = pal.sash; ctx.fillRect(hd[0] - 6, hd[1] - 2.5, 12, 1.8);
      }
    }
    // передняя рука и меч
    const hn = arm(p.a1, p.e1, pal.coat, false);
    const el = add(sh, V(p.a1, 11));
    seg(add(el, V(p.a1 + p.e1, 7.5)), add(el, V(p.a1 + p.e1, 9)), 4.8, pal.trim);
    if (opt.sword) {
      const sa = p.a1 + p.e1 + p.s;
      const tip = add(hn, V(sa, 26));
      ctx.strokeStyle = pal.kind === 'boss' ? '#c77dff' : '#e9eef7'; ctx.lineWidth = 2.2;
      if (pal.kind === 'boss') { ctx.shadowColor = '#c77dff'; ctx.shadowBlur = 6; }
      ctx.beginPath(); ctx.moveTo(hn[0], hn[1]); ctx.lineTo(tip[0], tip[1]); ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.moveTo(hn[0], hn[1] - 0.6); ctx.lineTo(tip[0], tip[1] - 0.6); ctx.stroke();
      const g0 = add(hn, V(sa + 90, 3.5)), g1 = add(hn, V(sa - 90, 3.5));
      seg(g0, g1, 2.2, '#ffcf40');
      seg(hn, add(hn, V(sa + 180, 3)), 2.6, '#7a4a1a');
      if (opt.swipe) {
        const tc = opt.trail;
        const arcs = tc ? tc.length : 1;
        for (let i = 0; i < arcs; i++) {
          ctx.strokeStyle = tc ? tc[i] : '#ffffff'; ctx.globalAlpha = (opt.alpha === undefined ? 1 : opt.alpha) * opt.swipe * (tc ? 0.85 : 1); ctx.lineWidth = tc ? 2.2 : 3;
          if (tc) { ctx.shadowColor = tc[i]; ctx.shadowBlur = 6; }
          ctx.beginPath(); ctx.arc(sh[0], sh[1], 30 - i * 2.4, face > 0 ? -1.1 : Math.PI + 1.1, face > 0 ? 0.4 : Math.PI - 0.4, face < 0); ctx.stroke();
        }
        ctx.shadowBlur = 0; ctx.globalAlpha = opt.alpha === undefined ? 1 : opt.alpha;
      }
    }
    ctx.restore();
  }
  function roundRect(x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  // ───────────────────────── Мир ─────────────────────────
  let scene = 'title', paused = false, gameOverState = null; // null | 'dead' | 'timeup'
  let levelIdx = 0, lv = null, grid = null, theme = THEMES[0];
  let timeLeft = TIME_TOTAL, gameTime = 0, msg = null, banner = null;
  let gates = new Map(), plates = new Map(), crumbles = new Map(), spikes = new Map(), scrolls = new Map(), runes = new Map();
  let overlay = null, foundWords = 0;
  let debris = [], parts = [], guards = [], exitOpen = 0, exitOpening = false, exitCells = [];
  let player = null, levelStart = null, shake = 0, lastMinuteShown = -1, roomCache = null, cacheKey = '';
  let curRoom = { x: 0, y: 0 }, flash = 0, deathTimer = 0, victoryT = 0;
  // v4: задания, звери, предметы
  let coinsMap = new Map(), gotCoins = new Set(), coinTotal = 0, monkeys = new Map(), cages = new Map(), lanterns = new Map(), elephants = [];
  let freed = [], flakes = [], task = null, pet = null, irisT = 9, slowmo = 0, trailT = 0;
  const CREATURES = ['tulpar', 'barys', 'samruk', 'deer'];
  // v5: джунгли, река, остров, дворец песен
  let npcs = new Map(), crabs = [], pads = new Map(), leafSquash = new Map(), chestObj = null, fireworks = [], pearlTotal = 0, mapTotal = 0, fwT = 0;
  const MUS_KINDS = ['dombra', 'kobyz', 'sybyzgy'];
  // v6: кристальные мосты, летучие мыши, кони, призраки, осколки звёзд и кристаллы
  let bridges = new Map(), bats = [], horses = [], ghosts = [], crystalTotal = 0, starTotal = 0, darkCv = null;

  const key = (r, c) => r * 1000 + c;
  const cellAt = (r, c) => (c < 0 || c >= lv.w || r < 0 ? '#' : r >= lv.h ? ' ' : grid[r][c]);
  const isWall = (r, c) => cellAt(r, c) === '#';
  const isFloor = (r, c) => FLOOR.has(cellAt(r, c));
  const isEmpty = (r, c) => cellAt(r, c) === ' ';
  const rowOf = (y) => Math.floor((y - 1) / TH);
  const colOf = (x) => Math.floor(x / TW);
  function setCell(r, c, ch) { grid[r][c] = ch; roomCache = null; }

  function loadLevel(idx, fromSave) {
    levelIdx = idx;
    const def = LEVELS[idx];
    theme = THEMES[def.theme];
    lv = { w: def.rows[0].length, h: def.rows.length, def };
    grid = def.rows.map((r) => r.split(''));
    for (let r = 0; r < lv.h - 1; r++) for (let c = 0; c < lv.w; c++) if (grid[r][c] === ' ' && grid[r + 1][c] === '#') grid[r][c] = '_';
    gates = new Map(); plates = new Map(); crumbles = new Map(); spikes = new Map(); scrolls = new Map(); runes = new Map();
    coinsMap = new Map(); monkeys = new Map(); cages = new Map(); lanterns = new Map(); elephants = []; freed = []; coinTotal = 0;
    gotCoins = new Set(store.get('got' + idx, []));
    overlay = null; foundWords = 0; let wi = 0, ci = 0, qi = 0, mi = 0;
    npcs = new Map(); crabs = []; pads = new Map(); leafSquash = new Map(); chestObj = null; fireworks = []; pearlTotal = 0; mapTotal = 0;
    bridges = new Map(); bats = []; horses = []; ghosts = []; crystalTotal = 0; starTotal = 0; let ti = 0;
    debris = []; parts = []; guards = []; exitCells = []; exitOpen = 0; exitOpening = false;
    let start = null, hasPlate = false, hasBoss = false;
    for (let r = 0; r < lv.h; r++) for (let c = 0; c < lv.w; c++) {
      const ch = grid[r][c];
      if (ch === '@') { start = [r, c]; grid[r][c] = '_'; }
      else if (ch === 'g' || ch === 'K') {
        hasBoss = hasBoss || ch === 'K';
        guards.push(makeGuard(r, c, ch === 'K', def.guardHp));
        grid[r][c] = '_';
      } else if (ch === 'G') gates.set(key(r, c), { r, c, open: 0, target: 0, timer: 0, moving: false });
      else if (ch === 'p' || ch === 'r' || ch === 'P') { plates.set(key(r, c), { r, c, down: 0, gate: null, type: ch }); if (ch === 'P') hasPlate = true; }
      else if (ch === 'E') exitCells.push([r, c]);
      else if (ch === '^') spikes.set(key(r, c), { out: 0, near: 0 });
      else if (ch === 'w') scrolls.set(key(r, c), LRN.LEVEL_WORDS[idx][wi++ % 8]);
      else if (ch === 'Q') runes.set(key(r, c), { r, c, open: 0, solved: false });
      else if (ch === 'o') { coinTotal++; if (gotCoins.has(key(r, c))) grid[r][c] = '_'; else coinsMap.set(key(r, c), true); }
      else if (ch === 'M') monkeys.set(key(r, c), { r, c, fed: false, t: 0 });
      else if (ch === 'C') cages.set(key(r, c), { r, c, kind: CREATURES[ci++ % 4], open: false });
      else if (ch === 'l') lanterns.set(key(r, c), { r, c, lit: false });
      else if (ch === 'e') elephants.push({ r, c, face: c % 2 ? -1 : 1, seed: c * 0.7 + r, trumpet: false });
      else if (ch === 'q') npcs.set(key(r, c), { r, c, type: 'parrot', kind: qi++ % 3, done: false, talk: 0 });
      else if (ch === 'm') npcs.set(key(r, c), { r, c, type: 'musician', kind: MUS_KINDS[mi++ % 3], done: false, talk: 0 });
      else if (ch === 'u') pearlTotal++;
      else if (ch === 'j') mapTotal++;
      else if (ch === 'X') chestObj = { r, c, open: false };
      else if (ch === 'z') { crabs.push({ r, x: c * TW + 20, y: (r + 1) * TH, face: c % 2 ? -1 : 1, alive: true, ph: Math.random() * 6, dying: 0 }); grid[r][c] = '_'; }
      else if (ch === 'O') pads.set(key(r, c), { r, c, load: 0, sink: 0, st: 'up', t: 0 });
      // v6
      else if (ch === 'I') pads.set(key(r, c), { r, c, load: 0, sink: 0, st: 'up', t: 0, cloud: true });
      else if (ch === 'B') bridges.set(key(r, c), { r, c, k: bridges.size, under: grid[r][c - 1] === 'R' || grid[r][c + 1] === 'R' ? 'R' : ' ', st: 0 });
      else if (ch === 'a') { bats.push({ r, x0: c * TW + 20, x: c * TW + 20, y: r * TH + 30, ph: rand(0, 6), face: 1, alive: true, dying: 0 }); grid[r][c] = '_'; }
      else if (ch === 'S') { horses.push({ r, x: c * TW + 20, y: (r + 1) * TH, face: c % 2 ? -1 : 1, ph: rand(0, 6), tamed: false, st: 'walk', t: rand(0, 3), coat: ['#8b5a2b', '#5a3a1a', '#d9b98a', '#2a1a10'][horses.length % 4] }); grid[r][c] = '_'; }
      else if (ch === 'y') { ghosts.push({ r, x0: c * TW + 20, x: c * TW + 20, y: (r + 1) * TH - 40, ph: rand(0, 6), face: 1, alive: true, dying: 0, a: 0 }); grid[r][c] = '_'; }
      else if (ch === 't') npcs.set(key(r, c), { r, c, type: 'merchant', kind: ti++ % 3, done: false, talk: 0 });
      else if (ch === 'D') crystalTotal++;
      else if (ch === 'Z') starTotal++;
    }
    // задание уровня: прогресс считается по ходу игры, награда выдаётся один раз
    const doneTasks = store.get('tasks', {});
    task = { type: def.task || 'words', complete: false, everDone: !!doneTasks[idx], buildT: 0 };
    flakes = [];
    if (THEMES[def.theme].snow) for (let i = 0; i < 70; i++) flakes.push({ x: rand(0, RW), y: rand(0, RH), s: rand(0.6, 1.8), v: rand(14, 34), ph: rand(0, 6) });
    pet = null; irisT = 0; slowmo = 0;
    // связь плит и ворот: явная из уровня, иначе — ближайшие ворота
    for (const [, pl] of plates) {
      if (pl.type === 'P') continue;
      const link = def.links.find((l) => l[0] === pl.r && l[1] === pl.c);
      if (link) pl.gate = gates.get(key(link[2], link[3]));
      else {
        let best = null, bd = 1e9;
        for (const [, g] of gates) { const d = Math.hypot(g.c - pl.c, (g.r - pl.r) * 2); if (d < bd) { bd = d; best = g; } }
        pl.gate = best;
      }
    }
    if (!hasPlate && !hasBoss) exitOpen = 1;
    lv.hasBoss = hasBoss;
    const s = fromSave || levelStart;
    player = makeHero(start[0], start[1], s);
    player.fruit = 0; player.keys = 0; player.pearls = 0; player.maps = 0; player.crystals = 0; player.stars = 0; player.safe = { x: player.x, y: player.y };
    levelStart = { level: idx, maxHp: player.maxHp, sword: player.sword, time: timeLeft, target, v: 6 };
    store.set('save', levelStart);
    curRoom = roomOf(player);
    roomCache = null; gameOverState = null; deathTimer = 0;
    banner = { text: `${tr('level')} ${idx + 1} · ${LRN.TOPICS[idx][lang]}`, sub: tr('levelNames')[idx], t: 3.2 };
    if (timed) showTimeMsg(true);
    SND.play('jingle');
    hint = null; guideT = 0; gateGuide = null; exitGuide = false; lockedCd = 0; navCache = null; hintFlags = {};
    SND.playTrack('l' + (idx + 1));
    if (idx < 2) mentor('start', null, { delay: 3.4, dur: 7, guide: 10 });
    else mentor('task', taskText(), { delay: 3.4, dur: 6 });
  }
  function taskText() {
    const t = I18N[lang].tasks, th = THEMES[LEVELS[levelIdx].theme];
    if (task.type === 'lanterns') { if (th.snow) return t.lanternsIce; if (th.out === 'steppe') return t.lanternsHearth; if (th.dark) return t.lanternsCandle; if (th.out === 'crystal') return t.lanternsCrystal; }
    return t[task.type];
  }
  function taskProgress() {
    if (!task) return [0, 1];
    switch (task.type) {
      case 'words': return [foundWords, 8];
      case 'guards': return [guards.filter((g) => !g.alive).length, guards.length];
      case 'coins': return [gotCoins.size, coinTotal];
      case 'fruit': return [[...monkeys.values()].filter((m) => m.fed).length, monkeys.size];
      case 'cages': return [[...cages.values()].filter((m) => m.open).length, cages.size];
      case 'lanterns': return [[...lanterns.values()].filter((m) => m.lit).length, lanterns.size];
      case 'parrots': case 'musicians': { const a = [...npcs.values()].filter((n) => n.type === (task.type === 'parrots' ? 'parrot' : 'musician')); return [a.filter((n) => n.done).length, a.length]; }
      case 'pearls': return [player ? player.pearls || 0 : 0, pearlTotal];
      case 'treasure': return [(player ? player.maps || 0 : 0) + (chestObj && chestObj.open ? 1 : 0), mapTotal + 1];
      case 'crystals': return [player ? player.crystals || 0 : 0, crystalTotal];
      case 'stars': return [player ? player.stars || 0 : 0, starTotal];
      case 'horses': return [horses.filter((h) => h.tamed).length, horses.length];
      case 'ghosts': return [ghosts.filter((g) => !g.alive).length, ghosts.length];
      case 'merchants': { const a = [...npcs.values()].filter((n) => n.type === 'merchant'); return [a.filter((n) => n.done).length, a.length]; }
    }
    return [0, 1];
  }
  // спутник: беркут парит над плечом, обезьянка скачет следом
  function updatePet(dt) {
    if (equip.pet === 'nopet' || !player) { pet = null; return; }
    const e = player;
    if (!pet || pet.kind !== equip.pet || Math.abs(pet.x - e.x) > 300 || Math.abs(pet.y - e.y) > 200) pet = { kind: equip.pet, x: e.x - e.face * 24, y: e.y, vy: 0, hop: 0, face: e.face };
    if (pet.kind === 'eagle' || pet.kind === 'parrot') {
      const tx = e.x - e.face * 18, ty = e.y - (pet.kind === 'parrot' ? 74 : 82) + Math.sin(gameTime * 2.2) * 5;
      pet.x = lerp(pet.x, tx, Math.min(1, dt * 3)); pet.y = lerp(pet.y, ty, Math.min(1, dt * 3)); pet.face = Math.sign(e.x - pet.x) || e.face;
    } else {
      const tx = e.x - e.face * 26;
      const dx = tx - pet.x; pet.x += clamp(dx * dt * 4, -160 * dt, 160 * dt);
      if (Math.abs(dx) > 4) pet.face = Math.sign(dx);
      pet.hop = Math.abs(dx) > 6 ? Math.abs(Math.sin(gameTime * 12)) * 6 : 0;
      pet.y = lerp(pet.y, e.st === 'air' || e.st === 'hang' || e.st === 'climb' ? pet.y : e.y, Math.min(1, dt * 6));
    }
    // след меча: искры за бегущим героем
    const tr0 = TRAILS[equip.trail];
    if (tr0 && tr0.cols && ['run', 'air', 'strike'].includes(e.st)) {
      trailT -= dt;
      if (trailT <= 0) { trailT = 0.04; parts.push({ x: e.x - e.face * 6 + rand(-3, 3), y: e.y - rand(8, 40), vx: -e.face * rand(10, 30), vy: rand(-20, 5), life: 0.5, max: 0.5, col: tr0.cols[Math.floor(Math.random() * tr0.cols.length)], g: 0, size: rand(1.2, 2.4) }); }
    }
  }
  function updateTask(dt) {
    if (!task || task.complete) { if (task && task.buildT > 0) { task.buildT -= dt; if (task.buildT <= 0 && !overlay && player.st !== 'dead') openBuild(levelIdx); } return; }
    const [n, tot] = taskProgress();
    if (tot > 0 && n >= tot) {
      task.complete = true; SND.play('task'); flash = -0.6;
      const first = !task.everDone;
      if (first) { const d = store.get('tasks', {}); d[levelIdx] = 1; store.set('tasks', d); addCoins(50); task.everDone = true; }
      LRN.unlockPhrases(target, levelIdx);
      banner = { text: tr('taskDone'), sub: first ? tr('reward')(50) : taskText(), t: 2.6 };
      spark(player.x, player.y - 50, 30, '#ffd23f', 120, 1.2, 40);
      task.buildT = 2.4;
    }
  }

  function makeHero(r, c, s) {
    return {
      hero: true, x: c * TW + 20, y: (r + 1) * TH, vx: 0, vy: 0, face: 1, st: 'stand', t: 0,
      hp: s ? s.maxHp : 3, maxHp: s ? s.maxHp : 3, sword: s ? s.sword : false,
      pose: mixPose(POSE.stand, POSE.stand, 0), inv: 0, airY: 0, peakY: 0, hang: null, climb: null,
      target: null, riposte: 0, stepDir: 0, lastStep: 0, swipe: 0, drinkItem: null, fightOff: 0, quizCd: 0
    };
  }
  function makeGuard(r, c, boss, hp) {
    const tier = levelIdx;
    return {
      hero: false, boss, x: c * TW + 20, y: (r + 1) * TH, face: -1, st: 'idle', t: Math.random(),
      hp: boss ? 8 : hp, maxHp: boss ? 8 : hp, pose: mixPose(POSE.guard, POSE.guard, 0), alive: true,
      cd: rand(0.8, 1.6), parryChance: boss ? 0.55 : 0.2 + tier * 0.08, cdMin: boss ? 0.55 : 1.3 - tier * 0.15, cdMax: boss ? 1.1 : 2.2 - tier * 0.2,
      decided: false, stepDir: 0, swipe: 0, blinkCd: 4, spells: boss ? [6, 3] : [], said: false, bubble: null, stun: 0, pal: guardPal(LEVELS[levelIdx].theme, boss), alert: false, dying: 0
    };
  }
  const roomOf = (e) => ({ x: clamp(Math.floor(e.x / RW), 0, lv.w / 12 - 1), y: clamp(Math.floor((e.y - 30) / RH), 0, lv.h / 3 - 1) });

  function showMsg(text, dur) { msg = { text, t: dur || 2.5 }; }

  // ───────────── Наставник: подсказки после заданий и стрелка к цели ─────────────
  let hint = null, guideT = 0, gateGuide = null, exitGuide = false, lockedCd = 0, navCache = null, navT = 0, hintFlags = {};
  const HT = () => I18N[lang].hints;
  function mentor(k, arg, opts) {
    const h = HT()[k]; if (!h) return;
    hint = { text: typeof h === 'function' ? h(arg) : h, t: -((opts && opts.delay) || 0), dur: (opts && opts.dur) || 5.5 };
    if (opts && opts.guide) guideT = Math.max(guideT, opts.guide);
  }
  function onceHint(k, arg, opts) { if (hintFlags[k]) return; hintFlags[k] = true; mentor(k, arg, opts); }
  // текущая цель уровня: [ключ, ряд, колонка]
  function objective() {
    for (let r = 0; r < lv.h; r++) for (let c = 0; c < lv.w; c++) if (grid[r][c] === 's' && !player.sword) return ['sword', r, c];
    if (lv.hasBoss) {
      const b = guards.find((g) => g.boss && g.alive);
      if (b) return ['boss', rowOf(b.y), colOf(b.x)];
    }
    if (exitOpen < 1 && !exitOpening) for (const [, pl] of plates) if (pl.type === 'P') return ['plate', pl.r, pl.c];
    const e = exitCells[0];
    return e ? [levelIdx === LEVELS.length - 1 ? 'bell' : 'exit', e[0], e[1]] : null;
  }
  // поиск пути по клеткам (те же движения, что у героя): куда идти из текущей комнаты
  function navMoves(r, c) {
    const out = [], fl = (rr, cc) => rr >= 0 && rr < lv.h && isFloor(rr, cc), em = (rr, cc) => !isFloor(rr, cc) && !isWall(rr, cc);
    for (const d of [-1, 1]) {
      const c1 = c + d;
      if (cellAt(r, c) === 'A' && r >= 2 && isEmpty(r - 1, c) && isEmpty(r - 2, c) && !isWall(r - 1, c1) && !isWall(r, c1)) {
        if (fl(r - 2, c1) && !isWall(r - 2, c1)) { out.push([r - 2, c1]); continue; }
        if (fl(r - 1, c1)) { out.push([r - 1, c1]); continue; }
      }
      if (cellAt(r, c1) === 'A' && fl(r, c - d)) {
        if (fl(r, c + 2 * d) && cellAt(r, c + 2 * d) !== 'A') out.push([r, c + 2 * d]);
        else if (!fl(r, c + 2 * d) && !isWall(r, c + 2 * d) && fl(r, c + 3 * d)) out.push([r, c + 3 * d]);
      }
      if (isWall(r, c1)) continue;
      if (fl(r, c1)) out.push([r, c1]);
      else {
        let rr = r; while (rr < lv.h && !fl(rr, c1)) { if (isWall(rr, c1)) { rr = 99; break; } rr++; }
        if (rr < lv.h && rr - r <= 3) out.push([rr, c1]);
        if (fl(r, c + 2 * d)) out.push([r, c + 2 * d]);
        else if (em(r, c + 2 * d) && fl(r, c + 3 * d) && fl(r, c - d)) out.push([r, c + 3 * d]);
      }
      if (r > 0 && em(r - 1, c) && fl(r - 1, c1)) out.push([r - 1, c1]);
      if (cellAt(r, c) === 'J' && r > 0 && em(r - 1, c) && !isWall(r - 1, c1) && !isWall(r, c1) && fl(r - 1, c + 2 * d)) out.push([r - 1, c + 2 * d]);
    }
    return out;
  }
  function navPath(r0, c0, r1, c1) {
    const prev = new Map([[key(r0, c0), null]]), q = [[r0, c0]];
    while (q.length) {
      const [r, c] = q.shift();
      if (r === r1 && c === c1) break;
      for (const m of navMoves(r, c)) { const k = key(m[0], m[1]); if (!prev.has(k)) { prev.set(k, [r, c]); q.push(m); } }
    }
    if (!prev.has(key(r1, c1))) return null;
    const path = []; let cur = [r1, c1];
    while (cur) { path.unshift(cur); cur = prev.get(key(cur[0], cur[1])); }
    return path;
  }
  // точка для стрелки в текущей комнате: сама цель или клетка, где путь покидает комнату
  function guidePoint() {
    const ob = objective(); if (!ob) return null;
    navT -= 1 / 60;
    const pr = Math.min(lv.h - 1, rowOf(player.y)), pc = clamp(colOf(player.x), 0, lv.w - 1);
    if (!navCache || navT <= 0 || navCache.key !== ob[0] + pr + ',' + pc) {
      navT = 0.5;
      const path = navPath(pr, pc, ob[1], ob[2]);
      navCache = { key: ob[0] + pr + ',' + pc, path, ob };
    }
    const path = navCache.path, inRoom = (p) => Math.floor(p[1] / 12) === curRoom.x && Math.floor(p[0] / 3) === curRoom.y;
    if (!path) return { r: ob[1], c: ob[2], goal: true, kind: ob[0], dir: 0 };
    for (let i = 0; i < path.length; i++) {
      if (!inRoom(path[i])) {
        const last = path[Math.max(0, i - 1)], nx = path[i];
        const dir = nx[1] > last[1] ? 1 : nx[1] < last[1] ? -1 : 0;
        return { r: last[0], c: last[1], goal: false, kind: ob[0], dir, down: nx[0] > last[0], up: nx[0] < last[0] };
      }
    }
    return { r: ob[1], c: ob[2], goal: true, kind: ob[0], dir: 0 };
  }
  function updateHints(dt) {
    if (hint) { if (hint.t < 0 && hint.t + dt >= 0) SND.play('hint'); hint.t += dt; if (hint.t > hint.dur) hint = null; }
    if (guideT > 0) guideT -= dt;
    if (gateGuide) { gateGuide.t -= dt; const gg = gates.get(key(gateGuide.r, gateGuide.c)); if (gateGuide.t <= 0 || (gg && gg.target === 0) || (Math.abs(colOf(player.x) - gateGuide.c) <= 0 && rowOf(player.y) === gateGuide.r)) gateGuide = null; }
    if (lockedCd > 0) lockedCd -= dt;
    if (exitGuide) { const e = exitCells[0]; if (e && rowOf(player.y) === e[0] && Math.abs(colOf(player.x) - e[1]) <= 1) exitGuide = false; }
    if (player.hp === 1 && player.st !== 'dead') onceHint('lowHp', WD.heal[target]);
  }
  function showGoalHint() {
    const ob = objective(); if (!ob) return;
    hint = { text: HT().goal[ob[0]], t: 0.001, dur: 3.5 }; guideT = Math.max(guideT, 7); SND.play('hint');
  }
  function showTimeMsg(force) {
    const m = Math.ceil(timeLeft / 60);
    if (timeLeft <= 60) showMsg(tr('secondsLeft')(Math.ceil(timeLeft)), 2.5);
    else if (force || m !== lastMinuteShown) showMsg(tr('minutesLeft')(m), 3);
    lastMinuteShown = m;
  }

  // ───────────────────────── Частицы ─────────────────────────
  function spark(x, y, n, col, spd, life, grav) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, s = rand(spd * 0.3, spd);
      parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - spd * 0.3, life: rand(life * 0.5, life), max: life, col, g: grav === undefined ? 300 : grav, size: rand(1, 2.4) });
    }
  }
  function dust(x, y, n) {
    for (let i = 0; i < n; i++) parts.push({ x: x + rand(-10, 10), y: y - 2, vx: rand(-40, 40), vy: rand(-25, -5), life: rand(0.3, 0.6), max: 0.6, col: 'rgba(220,210,190,0.7)', g: 40, size: rand(1.5, 3) });
  }

  // ───────────────────────── Столкновения ─────────────────────────
  function gateBlocks(r, c) { const k = key(r, c), g = gates.get(k) || runes.get(k); return !!g && g.open < 0.8; }
  function guardBlocking(e, nx) {
    if (!e.hero) return nx;
    for (const g of guards) {
      if (!g.alive || Math.abs(g.y - e.y) > 4) continue;
      const before = e.x - g.x, after = nx - g.x;
      if (Math.abs(after) < 20 && Math.abs(after) < Math.abs(before)) return g.x + Math.sign(before || -g.face) * 20;
    }
    return nx;
  }
  // Сдвиг по горизонтали с учётом стен и ворот. Возвращает true, если упёрлись.
  function moveX(e, dx) {
    if (!dx) return false;
    let nx = e.x + dx, hit = false;
    const half = 8;
    const rows = new Set([rowOf(e.y), rowOf(e.y - 50)]);
    for (const r of rows) {
      const cMin = colOf(Math.min(e.x, nx) - half), cMax = colOf(Math.max(e.x, nx) + half);
      for (let c = cMin; c <= cMax; c++) {
        if (isWall(r, c)) {
          if (dx > 0 && c * TW >= e.x + half - 0.5) { nx = Math.min(nx, c * TW - half - 0.01); hit = true; }
          if (dx < 0 && (c + 1) * TW <= e.x - half + 0.5) { nx = Math.max(nx, (c + 1) * TW + half + 0.01); hit = true; }
        }
        if (gateBlocks(r, c)) {
          const gx = c * TW + 20;
          if (dx > 0 && e.x <= gx && nx + half > gx - 3) { nx = Math.min(nx, gx - 3 - half); hit = true; }
          if (dx < 0 && e.x >= gx && nx - half < gx + 3) { nx = Math.max(nx, gx + 3 + half); hit = true; }
        }
      }
    }
    nx = guardBlocking(e, nx);
    e.x = nx;
    return hit;
  }
  function supported(x, y, tol) {
    const r = rowOf(y);
    tol = tol === undefined ? 5 : tol;
    return isFloor(r, colOf(x)) || isFloor(r, colOf(x - tol)) || isFloor(r, colOf(x + tol));
  }
  // Поиск уступа: линия пола ly (верх ряда), рядом с x, face — сторона уступа
  function findLedge(x, ly, face, range) {
    const rL = ly / TH - 1;
    let best = null, bd = 1e9;
    const c0 = colOf(x - range - TW), c1 = colOf(x + range + TW);
    for (let bc = c0; bc <= c1 + 1; bc++) {
      for (const f of face ? [face] : [1, -1]) {
        const ledgeC = f > 0 ? bc : bc - 1, hangC = f > 0 ? bc - 1 : bc;
        if (!isFloor(rL, ledgeC) || isWall(rL, ledgeC) || gateBlocks(rL, ledgeC)) continue;
        if (!isEmpty(rL, hangC) || isWall(rL + 1, hangC)) continue;
        const ex = bc * TW, hx = ex - f * 10, d = Math.abs(hx - x);
        if (d <= range && d < bd) { bd = d; best = { ex, ey: ly, face: f, ledgeR: rL, ledgeC }; }
      }
    }
    return best;
  }
  // Край, с которого можно спуститься (герой стоит на полу ряда r)
  function findDropEdge(x, y) {
    const r = rowOf(y);
    let best = null, bd = 1e9;
    for (let bc = colOf(x) - 1; bc <= colOf(x) + 2; bc++) {
      for (const f of [1, -1]) { // f — сторона пола относительно края
        const floorC = f > 0 ? bc : bc - 1, gapC = f > 0 ? bc - 1 : bc;
        if (!isFloor(r, floorC) || !isEmpty(r, gapC) || isWall(r + 1, gapC)) continue;
        const ex = bc * TW, sx = ex + f * 12, d = Math.abs(sx - x);
        if (d < 26 && d < bd) { bd = d; best = { ex, ey: (r + 1) * TH, face: f, ledgeR: r, ledgeC: floorC }; }
      }
    }
    return best;
  }

  // ───────────────────────── Герой ─────────────────────────
  function setSt(e, st) { e.st = st; e.t = 0; }
  function hurt(e, dmg, kind, dir) {
    if (e.hero) {
      if (e.st === 'dead' || e.inv > 0) return;
      e.hp -= dmg; e.inv = 0.6; flash = 0.25; shake = 0.25;
      if (navigator.vibrate) { try { navigator.vibrate(60); } catch (er) { /* нет вибро */ } }
      if (e.hp <= 0) { die(e, kind); return; }
      SND.play('hurt');
      if (dir) { moveX(e, dir * 10); }
      if (e.st === 'fight' || e.st === 'fstep' || e.st === 'strike' || e.st === 'parry' || e.st === 'blocked') setSt(e, 'fhurt');
      else if (onGround(e)) setSt(e, 'hurt');
    }
  }
  function onGround(e) { return ['stand', 'run', 'walk', 'stop', 'turn', 'crouch', 'hurt', 'land', 'fight', 'fstep', 'fhurt', 'drink', 'pick'].includes(e.st); }
  function die(e, kind) {
    e.hp = 0; setSt(e, 'dead'); e.deathKind = kind; deathTimer = 0;
    SND.play('die'); setTimeout(() => SND.play('deathTune'), 500);
    shake = 0.4;
  }
  function startAir(e, vx, vy, pose) {
    e.vx = vx; e.vy = vy; e.airY = e.y; e.peakY = e.y; e.airPose = pose; setSt(e, 'air');
  }
  function heroTarget(e) {
    let best = null, bd = 1e9;
    for (const g of guards) {
      if (!g.alive || Math.abs(g.y - e.y) > 4) continue;
      const rg = roomOf(g), rp = roomOf(e);
      if (rg.y !== rp.y || Math.abs(rg.x - rp.x) > 1) continue;
      const d = Math.abs(g.x - e.x);
      if (d < 170 && d < bd) { bd = d; best = g; }
    }
    return best;
  }

  function updateHero(e, dt) {
    e.t += dt; if (e.inv > 0) e.inv -= dt; if (e.swipe > 0) e.swipe -= dt * 3;
    if (e.riposte > 0) e.riposte -= dt;
    const fwd = e.face > 0 ? keys.right : keys.left, back = e.face > 0 ? keys.left : keys.right;
    const dirKey = keys.right ? 1 : keys.left ? -1 : 0;
    let target = null;

    // Автоматический вход в бой
    if (['stand', 'run', 'walk', 'stop', 'turn'].includes(e.st)) {
      target = heroTarget(e);
      if (target) {
        if (e.sword) { e.target = target; e.face = Math.sign(target.x - e.x) || e.face; setSt(e, 'fight'); SND.play('unsheathe'); e.vx = 0; }
      }
    }

    switch (e.st) {
      case 'stand': case 'turn': case 'land': {
        if (e.st === 'turn' && e.t < 0.12) break;
        if (e.st === 'land' && e.t < (e.landDur || 0.15)) break;
        if (e.st !== 'stand') setSt(e, 'stand');
        if (!supported(e.x, e.y, 6)) { startAir(e, 0, 0, 'fall'); break; }
        if (pressed('up') || (keys.up && e.t > 0.25)) {
          if (tryEnterExit(e)) break;
          setSt(e, 'jumpUp'); e.ledge = null; break;
        }
        if (pressed('b')) { setSt(e, 'prep'); e.prepRun = false; break; }
        if (pressed('down') || keys.down) {
          const edge = findDropEdge(e.x, e.y);
          if (edge) { startClimb(e, edge, true); break; }
          setSt(e, 'crouch'); checkPickup(e); break;
        }
        if (pressed('a') && e.sword) { setSt(e, 'fight'); SND.play('unsheathe'); e.target = null; break; }
        if (dirKey) {
          if (dirKey !== e.face) { e.face = dirKey; setSt(e, 'turn'); break; }
          setSt(e, keys.walk ? 'walk' : 'run');
        }
        break;
      }
      case 'run': {
        const target = 140, icy = cellAt(rowOf(e.y), colOf(e.x)) === 'i';
        e.vx = lerp(e.vx, e.face * target, Math.min(1, dt * (icy ? 3.5 : 9)));
        if (moveX(e, e.vx * dt)) { e.vx = 0; setSt(e, 'stand'); break; }
        stepSound(e, 0.26);
        if (!supported(e.x, e.y, 2)) { startAir(e, e.vx * 0.8, 0, 'fall'); break; }
        if (pressed('b') || pressed('up')) { setSt(e, 'prep'); e.prepRun = true; break; }
        if (pressed('down')) { setSt(e, 'crouch'); e.vx = 0; break; }
        if (back) { setSt(e, 'skid'); e.turnAfter = true; break; }
        if (!fwd) { setSt(e, 'skid'); e.turnAfter = false; break; }
        if (keys.walk) setSt(e, 'walk');
        break;
      }
      case 'skid': {
        const icy = cellAt(rowOf(e.y), colOf(e.x)) === 'i';
        e.vx = lerp(e.vx, 0, Math.min(1, dt * (icy ? 1.7 : 8)));
        moveX(e, e.vx * dt);
        if (icy && Math.abs(e.vx) > 30 && Math.random() < 0.4) parts.push({ x: e.x, y: e.y - 2, vx: rand(-10, 10), vy: rand(-30, -10), life: 0.4, max: 0.4, col: '#e8f4ff', g: 60, size: 1.5 });
        if (!supported(e.x, e.y, 2)) { startAir(e, e.vx, 0, 'fall'); break; }
        if (e.t > (icy ? 0.75 : 0.22)) { e.vx = 0; if (e.turnAfter) { e.face = -e.face; setSt(e, back || fwd ? 'run' : 'stand'); } else setSt(e, 'stand'); }
        break;
      }
      case 'walk': {
        const sp = 46;
        // осторожный шаг: не сходит с края сам
        const nx = e.x + e.face * sp * dt;
        if (!supported(nx + e.face * 3, e.y, 0)) { setSt(e, 'stand'); break; }
        if (moveX(e, e.face * sp * dt)) { setSt(e, 'stand'); break; }
        stepSound(e, 0.44);
        if (!fwd) { setSt(e, 'stand'); break; }
        if (back) { e.face = -e.face; setSt(e, 'turn'); break; }
        if (!keys.walk) setSt(e, 'run');
        if (pressed('b')) { setSt(e, 'prep'); e.prepRun = false; }
        break;
      }
      case 'prep': {
        const dur = e.prepRun ? 0.07 : 0.16;
        if (e.prepRun) moveX(e, e.face * 120 * dt);
        if (e.t >= dur) {
          SND.play('jump');
          if (e.prepRun) startAir(e, e.face * 210, -265, 'jumpRun');
          else startAir(e, e.face * 125, -235, 'jumpStand');
        }
        break;
      }
      case 'air': updateAir(e, dt); break;
      case 'jumpUp': {
        if (e.t >= 0.17 && !e.ledgeChecked) {
          e.ledgeChecked = true;
          const ly = e.y - TH;
          e.ledge = findLedge(e.x, ly, e.face, 30) || findLedge(e.x, ly, -e.face, 22);
          if (e.ledge) { e.face = e.ledge.face; e.jumpFrom = { x: e.x, y: e.y }; SND.play('jump'); }
          else {
            const r = rowOf(e.y) - 1, c = colOf(e.x);
            if (cellAt(r, c) === '~') triggerCrumble(r, c, 0.05);
          }
        }
        if (e.ledge && e.t > 0.17) {
          const k = clamp((e.t - 0.17) / 0.14, 0, 1);
          e.x = lerp(e.jumpFrom.x, e.ledge.ex - e.ledge.face * 10, k);
          e.y = lerp(e.jumpFrom.y, e.ledge.ey + 72, k);
          if (k >= 1) { e.hang = e.ledge; setSt(e, 'hang'); SND.play('grab'); e.ledgeChecked = false; }
        } else if (e.t > 0.5) { e.ledgeChecked = false; setSt(e, 'stand'); }
        break;
      }
      case 'hang': {
        const hg = e.hang;
        if (!isFloor(hg.ledgeR, hg.ledgeC)) { startAir(e, 0, 0, 'fall'); break; }
        if (cellAt(hg.ledgeR, hg.ledgeC) === '~') triggerCrumble(hg.ledgeR, hg.ledgeC);
        if ((pressed('up') || (keys.up && e.t > 0.3)) && !gateBlocks(hg.ledgeR, hg.ledgeC)) { startClimb(e, hg, false); break; }
        if (pressed('down') || pressed('b') || (keys.down && e.t > 0.3)) { e.y += 2; startAir(e, 0, 0, 'fall'); break; }
        break;
      }
      case 'climb': {
        const c = e.climb, dur = 0.78;
        let k = clamp(e.t / dur, 0, 1);
        if (c.down) k = 1 - k;
        const f = c.face, pts = [
          [c.ex - f * 10, c.ey + 72], [c.ex - f * 4, c.ey + 38], [c.ex + f * 6, c.ey + 8], [c.ex + f * 13, c.ey]
        ];
        const seg = Math.min(2, Math.floor(k * 3)), u = k * 3 - seg;
        e.x = lerp(pts[seg][0], pts[seg + 1][0], u); e.y = lerp(pts[seg][1], pts[seg + 1][1], u);
        e.climbK = k;
        if (e.t >= dur) {
          if (c.down) { e.hang = c; e.x = pts[0][0]; e.y = pts[0][1]; setSt(e, 'hang'); }
          else { e.x = pts[3][0]; e.y = pts[3][1]; setSt(e, 'stand'); }
        }
        break;
      }
      case 'crouch': {
        if (!keys.down && e.t > 0.15) { setSt(e, 'stand'); break; }
        if (!supported(e.x, e.y, 6)) { startAir(e, 0, 0, 'fall'); break; }
        if (dirKey && e.t > 0.2 && keys.down) { // подкрадывание на корточках
          if (dirKey === e.face) { moveX(e, e.face * 22 * dt); if (!supported(e.x, e.y, 0)) moveX(e, -e.face * 22 * dt); }
          else e.face = dirKey;
        }
        break;
      }
      case 'pick': case 'drink': {
        if (e.st === 'drink' && e.t > 0.55 && e.drinkItem) { applyPotion(e, e.drinkItem); e.drinkItem = null; }
        if (e.t > (e.st === 'drink' ? 1.0 : 0.7)) setSt(e, 'stand');
        break;
      }
      case 'hurt': if (e.t > 0.35) setSt(e, 'stand'); if (!supported(e.x, e.y, 6)) startAir(e, 0, 0, 'fall'); break;
      case 'fight': case 'fstep': case 'strike': case 'parry': case 'blocked': case 'fhurt':
        updateHeroFight(e, dt, dirKey); break;
      case 'exit': {
        e.exitK = clamp(e.t / 1.3, 0, 1);
        if (e.t > 1.4 && !overlay && !e.reviewed) { e.reviewed = true; openReview(finishLevel); }
        break;
      }
      case 'ring': if (e.t > 3.2 && scene === 'game' && !overlay && !e.reviewed) { e.reviewed = true; openReview(() => { scene = 'victory'; victoryT = 0; SND.play('victory'); SND.playTrack('victory'); store.set('save', null); }); } break;
      case 'dead': deathTimer += dt; break;
    }

    // Ловушки и окружение
    if (e.st !== 'dead' && e.st !== 'exit' && e.st !== 'ring') {
      envHazards(e, dt);
    }
  }
  function stepSound(e, period) { e.lastStep += 1 / 60; if (e.lastStep > period) { e.lastStep = 0; SND.play('step'); } }
  function startClimb(e, edge, down) {
    e.climb = { ex: edge.ex, ey: edge.ey, face: edge.face, ledgeR: edge.ledgeR, ledgeC: edge.ledgeC, down };
    e.face = edge.face; setSt(e, 'climb'); SND.play('grab');
  }
  function updateAir(e, dt) {
    const prevY = e.y, prevHands = e.y - 72;
    e.vy += GRAV * dt;
    if (moveX(e, e.vx * dt)) { e.vx = -e.face * 15; SND.play('thud'); }
    let ny = e.y + e.vy * dt;
    // потолок
    if (e.vy < 0) {
      const headY = ny - 58, line = Math.floor((e.y - 58) / TH) * TH;
      if (headY < line && (isFloor(line / TH - 1, colOf(e.x)) || isWall(line / TH - 1, colOf(e.x)))) { ny = line + 58; e.vy = 0; }
    }
    e.peakY = Math.min(e.peakY, ny);
    // приземление
    if (e.vy > 0) {
      const L = Math.ceil(prevY / TH) * TH === prevY ? prevY + TH : Math.ceil(prevY / TH) * TH;
      if (ny >= L) {
        const r = L / TH - 1;
        const hitC = isFloor(r, colOf(e.x)) ? colOf(e.x) : isFloor(r, colOf(e.x + 8)) && !isWall(r, colOf(e.x + 8)) ? colOf(e.x + 8) : isFloor(r, colOf(e.x - 8)) && !isWall(r, colOf(e.x - 8)) ? colOf(e.x - 8) : null;
        if (hitC !== null && !isWall(r, hitC)) {
          e.y = L;
          if (colOf(e.x) !== hitC) e.x = clamp(e.x, hitC * TW + 6, hitC * TW + TW - 6);
          land(e, r, hitC); return;
        }
      }
    }
    // вода: упал в реку или море — течение выносит на берег
    if (e.vy > 0) { const wr = rowOf(prevY); if (ny >= (wr + 1) * TH && cellAt(wr, colOf(e.x)) === 'R') { splashRescue(e); return; } }
    // зацеп за уступ (кнопка меча или вверх)
    if (e.vy > 0 && (keys.a || keys.up)) {
      const handsNew = ny - 72;
      const L = Math.ceil(prevHands / TH) * TH;
      if (prevHands < L && handsNew >= L) {
        const ledge = findLedge(e.x, L, e.face, 22);
        if (ledge) { e.hang = ledge; e.x = ledge.ex - ledge.face * 10; e.y = ledge.ey + 72; e.vx = 0; e.vy = 0; setSt(e, 'hang'); SND.play('grab'); return; }
      }
    }
    e.y = ny;
    if (e.y > lv.h * TH + 200) die(e, 'fall');
    if (e.t > 0.25 && e.airPose !== 'fall' && e.vy > 150) e.airPose = 'fall';
  }
  function land(e, r, c) {
    const vxIn = e.vx;
    e.vx = 0; e.vy = 0;
    const rows = Math.round((e.y - e.airY) / TH - 0.05);
    const ch = cellAt(r, c);
    dust(e.x, e.y, 6);
    // прыжок на краба сверху — краб убегает с поля
    for (const cb of crabs) if (cb.alive && cb.r === r && Math.abs(cb.x - e.x) < 18) killCrab(cb);
    // лист-батут смягчает любое падение, а с разбега подбрасывает снова
    if (ch === 'J') {
      if (Math.abs(vxIn) > 40) { e.face = Math.sign(vxIn); bounce(e, r, c); }
      else { SND.play('boing'); leafSquash.set(key(r, c), 0.6); setSt(e, 'land'); e.landDur = 0.12; }
      return;
    }
    if (ch === '^') { spikesOut(r, c); die(e, 'spikes'); SND.play('spikes'); return; }
    if (ch === '~') triggerCrumble(r, c);
    if (rows >= 3) { SND.play('thud'); die(e, 'fall'); return; }
    if (rows === 2) { SND.play('thud'); shake = 0.3; setSt(e, 'land'); e.landDur = 0.7; hurt(e, 1, 'fall'); if (e.st !== 'dead') { e.st = 'land'; } return; }
    SND.play(rows === 1 ? 'thud' : 'land');
    setSt(e, 'land'); e.landDur = rows === 1 ? 0.32 : 0.12;
  }
  function bounce(e, r, c) {
    e.x = clamp(e.x, c * TW + 12, c * TW + 28);
    startAir(e, e.face * 100, -450, 'jumpRun'); SND.play('boing'); leafSquash.set(key(r, c), 1);
    for (let i = 0; i < 8; i++) parts.push({ x: e.x + rand(-14, 14), y: e.y - 8, vx: rand(-40, 40), vy: rand(-90, -30), life: 0.5, max: 0.5, col: i % 2 ? '#7dd87d' : '#c8ffb0', g: 200, size: rand(1.4, 2.4) });
    onceHint('leaf', null, { dur: 4.5 });
  }
  // восходящий поток: поднимает на два яруса и на клетку вперёд
  function launchUp(e, r, c) {
    e.x = c * TW + (e.face > 0 ? 14 : 26);
    startAir(e, e.face * 60, -590, 'jumpRun'); SND.play('whoosh');
    for (let i = 0; i < 10; i++) parts.push({ x: e.x + rand(-12, 12), y: e.y - rand(0, 30), vx: rand(-15, 15), vy: rand(-160, -90), life: 0.7, max: 0.7, col: i % 2 ? '#e6fbff' : '#bfe8ff', g: 0, size: rand(1.2, 2.2) });
    onceHint('updraft', null, { dur: 5 });
  }
  function windState() {
    const ph = gameTime % WIND_PERIOD, dir = Math.floor(gameTime / WIND_PERIOD) % 2 ? -1 : 1;
    const g = ph < 2.4 ? 0 : ph < 3.0 ? (ph - 2.4) / 0.6 * 0.35 : ph < 4.4 ? 1 : Math.max(0, (WIND_PERIOD - ph) / 0.6);
    return { g, dir };
  }
  function bridgeState(r, c) { const ph = (gameTime + c * 0.35 + r * 0.2) % BRIDGE_PERIOD; return ph < 2.8 ? 0 : ph < 3.4 ? 0.5 : 1; }
  function ghostHit(gh) {
    if (!gh.alive) return;
    gh.alive = false; gh.dying = 0; addCoins(5); SND.play('ghostPoof');
    spark(gh.x, gh.y, 22, '#cfe4ff', 110, 0.8, -40);
  }
  function batHit(b) {
    if (!b.alive) return;
    b.alive = false; b.dying = 0; addCoins(5); SND.play('batHit');
    spark(b.x, b.y, 14, '#c77dff', 90, 0.6, 200);
  }
  function killCrab(cb) {
    if (!cb.alive) return;
    cb.alive = false; cb.dying = 0; addCoins(5); SND.play('crab');
    spark(cb.x, cb.y - 10, 14, '#ff6b4a', 90, 0.6, 200);
  }
  // течение выносит героя на последний твёрдый берег: −1 жизнь, но не смерть
  function splashRescue(e) {
    const sx = e.x, sy = e.y;
    SND.play('splash'); shake = 0.15;
    for (let i = 0; i < 26; i++) parts.push({ x: sx + rand(-12, 12), y: sy - 10, vx: rand(-70, 70), vy: rand(-220, -80), life: rand(0.5, 0.9), max: 0.9, col: i % 3 ? '#bff4ff' : '#ffffff', g: 520, size: rand(1.2, 2.6) });
    const s = e.safe || { x: sx, y: sy };
    e.x = s.x; e.y = s.y; e.vx = 0; e.vy = 0; setSt(e, 'land'); e.landDur = 0.6; e.airY = e.y;
    if (e.hp > 1) { e.hp--; SND.play('hurt'); }
    e.inv = 1.4; flash = 0.18;
    mentor('water', null, { dur: 4 });
  }
  function checkPickup(e) {
    const r = rowOf(e.y), c = colOf(e.x), ch = cellAt(r, c);
    if (Math.abs(e.x - (c * TW + 20)) > 18) return;
    if (ch === 's') { setCell(r, c, '_'); e.sword = true; setSt(e, 'pick'); SND.play('unsheathe'); showMsg(tr('swordFound'), 3); spark(c * TW + 20, e.y - 6, 14, '#fff6c8', 80, 0.7, 0); mentor('sword', null, { guide: 8 }); }
    else if (ch === 'h' || ch === 'H' || ch === 'x') { setCell(r, c, '_'); e.drinkItem = ch; setSt(e, 'drink'); }
  }
  function applyPotion(e, ch) {
    const lw = WD[ch === 'h' ? 'heal' : ch === 'H' ? 'life' : 'poison']; LRN.markSeen(target, ch === 'h' ? 'heal' : ch === 'H' ? 'life' : 'poison');
    const lab = `«${lw[target]}» = ${lw[lang]}. `;
    if (ch === 'h') { e.hp = Math.min(e.maxHp, e.hp + 1); SND.play('potion'); showMsg(lab + tr('healed'), 3.5); spark(e.x, e.y - 40, 12, '#ff6b6b', 60, 0.8, -40); }
    if (ch === 'H') { e.maxHp = Math.min(10, e.maxHp + 1); e.hp = e.maxHp; SND.play('potion'); showMsg(lab + tr('lifeUp'), 3.5); flash = -0.5; spark(e.x, e.y - 40, 24, '#7dffb3', 80, 1.0, -40); }
    if (ch === 'x') { SND.play('poison'); showMsg(lab + tr('poison'), 3.5); spark(e.x, e.y - 40, 12, '#b388ff', 60, 0.8, -40); e.inv = 0; hurt(e, 1, 'poison'); }
  }
  function tryEnterExit(e) {
    if (exitOpen < 1) {
      for (const [r, c] of exitCells) if (rowOf(e.y) === r && Math.abs(e.x - (c * TW + 20)) < 30 && lockedCd <= 0) { lockedCd = 6; mentor(lv.hasBoss ? 'boss' : 'doorLocked', null, { guide: 10 }); return true; }
      return false;
    }
    for (const [r, c] of exitCells) {
      if (rowOf(e.y) === r && Math.abs(e.x - (c * TW + 20)) < 28) {
        e.x = c * TW + 20; e.exitK = 0;
        if (levelIdx === LEVELS.length - 1) { setSt(e, 'ring'); SND.play('bell'); flash = -1; spark(e.x, e.y - 70, 40, '#ffe066', 120, 1.6, 20); }
        else { setSt(e, 'exit'); SND.play('door'); }
        return true;
      }
    }
    return false;
  }
  function finishLevel() {
    if (levelIdx + 1 < LEVELS.length) {
      const s = { maxHp: player.maxHp, sword: player.sword };
      levelStart = null;
      const next = levelIdx + 1;
      startChapter(next, () => { scene = 'game'; loadLevel(next, s); });
    }
  }

  // Бой героя
  function updateHeroFight(e, dt, dirKey) {
    let tg = e.target;
    if (!tg || !tg.alive || Math.abs(tg.y - e.y) > 4) { tg = e.target = heroTarget(e); }
    if (tg && ['fight', 'fstep'].includes(e.st)) e.face = Math.sign(tg.x - e.x) || e.face;
    if (!supported(e.x, e.y, 4) && e.st !== 'strike') { startAir(e, 0, 0, 'fall'); return; }
    switch (e.st) {
      case 'fight': {
        if (!tg) { e.fightOff += dt; if (e.fightOff > 0.6 || dirKey || pressed('down')) { e.fightOff = 0; setSt(e, 'stand'); break; } }
        else e.fightOff = 0;
        if (pressed('a')) { setSt(e, 'strike'); e.hitDone = false; e.fast = e.riposte > 0; e.riposte = 0; SND.play('swish'); break; }
        if (pressed('up') || pressed('b')) { setSt(e, 'parry'); break; }
        if (pressed('down') && (!tg || Math.abs(tg.x - e.x) > 90)) { setSt(e, 'stand'); break; }
        if (dirKey && e.t > 0.05) { e.stepDir = dirKey * e.face; setSt(e, 'fstep'); }
        break;
      }
      case 'fstep': {
        const sp = e.stepDir > 0 ? 62 : 52;
        moveX(e, e.face * e.stepDir * sp * dt);
        if (e.t > 0.24) setSt(e, 'fight');
        else if (pressed('a')) { setSt(e, 'strike'); e.hitDone = false; e.fast = false; SND.play('swish'); }
        else if (pressed('up') || pressed('b')) setSt(e, 'parry');
        break;
      }
      case 'strike': {
        const wind = e.fast ? 0.06 : 0.13;
        if (e.t > wind && e.t < wind + 0.1) moveX(e, e.face * 40 * dt);
        if (!e.hitDone && e.t >= wind + 0.07) { e.hitDone = true; e.swipe = 1; resolveStrike(e); }
        if (e.st === 'strike' && e.t > wind + 0.3) setSt(e, 'fight');
        break;
      }
      case 'parry': if (e.t > 0.34) setSt(e, 'fight'); break;
      case 'blocked': moveX(e, -e.face * 30 * dt); if (e.t > 0.3) setSt(e, 'fight'); break;
      case 'fhurt': moveX(e, -e.face * 20 * dt); if (e.t > 0.35) setSt(e, 'fight'); break;
    }
  }
  function resolveStrike(att) {
    const foes = att.hero ? guards.filter((g) => g.alive) : [player];
    for (const d of foes) {
      if (Math.abs(d.y - att.y) > 4) continue;
      const dx = (d.x - att.x) * att.face;
      if (dx < 10 || dx > 64) continue;
      const parrying = d.st === 'parry' && d.t < 0.3 && d.face === -att.face;
      if (parrying) {
        setSt(att, 'blocked'); SND.play('clash'); shake = 0.12;
        spark((att.x + d.x) / 2, att.y - 44, 16, '#fff3b0', 160, 0.4, 200);
        if (d.hero) d.riposte = 0.5;
        return;
      }
      if (d.hero) {
        if (d.st === 'dead') return;
        SND.play('hit');
        spark(d.x, d.y - 40, 10, '#ffffff', 120, 0.3, 200);
        hurt(d, 1, 'sword', att.face);
      } else {
        SND.play('hit'); d.hp -= 1; shake = 0.12;
        spark(d.x, d.y - 40, 10, '#ffffff', 120, 0.3, 200);
        if (d.hp <= 0) { d.alive = false; setSt(d, 'dead'); SND.play('die'); if (d.boss) bossDefeated(); else if (!d.hero) onceHint('guard', null, { dur: 2.5 }); }
        else {
          setSt(d, 'hurt'); guardMove(d, att.face * 12);
          if (d.boss && d.spells.length && d.hp <= d.spells[0]) { d.spells.shift(); openQuiz('boss', { boss: d }); }
        }
      }
      return;
    }
  }
  function bossDefeated() {
    exitOpening = true; showMsg(tr('exitOpened'), 3); exitGuide = true; navCache = null;
    spark(player.x, player.y - 40, 30, '#c77dff', 120, 1.2, 0);
    mentor('bossDown', null, { delay: 1, dur: 6 }); SND.playTrack('l' + LEVELS.length);
    slowmo = 1.4; flash = -1; shake = 0.4;
  }

  // ───────────────────────── Стража ─────────────────────────
  function guardMove(g, dx) {
    const nx = g.x + dx;
    if (!supported(nx, g.y, 0) || isWall(rowOf(g.y), colOf(nx + Math.sign(dx) * 8)) || gateBlocks(rowOf(g.y), colOf(nx))) return false;
    if (Math.abs(nx - player.x) < 20 && Math.abs(player.y - g.y) < 4 && player.st !== 'dead' && Math.abs(nx - player.x) < Math.abs(g.x - player.x)) return false;
    g.x = nx; return true;
  }
  function updateGuard(g, dt) {
    g.t += dt; if (g.swipe > 0) g.swipe -= dt * 3;
    if (!g.alive) { g.dying += dt; return; }
    const p = player;
    const same = Math.abs(p.y - g.y) < 4 && p.st !== 'dead' && onGround(p) && Math.abs(roomOf(p).x - roomOf(g).x) <= 1 && roomOf(p).y === roomOf(g).y;
    const dist = Math.abs(p.x - g.x);
    const wasAlert = g.alert;
    g.alert = same && dist < 200;
    if (g.bubble) { g.bubble.t -= dt; if (g.bubble.t <= 0) g.bubble = null; }
    if (g.alert && !wasAlert && !g.said) { g.said = true; g.bubble = { text: WD.stop[target] + '!', t: 2 }; if (g.boss) { SND.playTrack('boss'); onceHint('boss', null, { delay: 1.2 }); } }
    if (g.boss) g.blinkCd -= dt;
    switch (g.st) {
      case 'idle': {
        if (!g.alert) break;
        g.face = Math.sign(p.x - g.x) || g.face;
        g.cd -= dt;
        if (p.st === 'strike' && p.t < 0.1 && !g.decided && dist < 70) {
          g.decided = true;
          if (Math.random() < g.parryChance) { setSt(g, 'parry'); break; }
        }
        if (p.st !== 'strike') g.decided = false;
        if (g.boss && g.hp <= 4 && g.blinkCd <= 0 && dist < 70) {
          const nx = p.x - (g.x - p.x);
          if (supported(nx, g.y, 0) && !isWall(rowOf(g.y), colOf(nx))) {
            spark(g.x, g.y - 30, 25, '#c77dff', 110, 0.6, 0); g.x = nx; g.face = Math.sign(p.x - g.x);
            spark(g.x, g.y - 30, 25, '#c77dff', 110, 0.6, 0); SND.play('fire'); g.blinkCd = 6; g.cd = 0.4; break;
          }
        }
        if (dist > 54 && g.t > 0.2) { g.stepDir = 1; setSt(g, 'step'); }
        else if (dist < 26) { g.stepDir = -1; setSt(g, 'step'); }
        else if (g.cd <= 0 && dist <= 62) {
          setSt(g, 'strike'); g.hitDone = false; g.cd = rand(g.cdMin, g.cdMax) * (p.sword ? 1 : 0.6); SND.play('swish');
        }
        break;
      }
      case 'step': {
        const moved = guardMove(g, g.face * g.stepDir * (g.boss ? 70 : 56) * dt);
        if (g.t > 0.26 || !moved) setSt(g, 'idle');
        break;
      }
      case 'strike': {
        const wind = g.boss ? 0.13 : 0.18;
        if (g.t > wind && g.t < wind + 0.1) guardMove(g, g.face * 36 * dt);
        if (!g.hitDone && g.t >= wind + 0.07) { g.hitDone = true; g.swipe = 1; resolveStrike(g); }
        if (g.st === 'strike' && g.t > wind + 0.34) setSt(g, 'idle');
        break;
      }
      case 'parry': if (g.t > 0.36) setSt(g, 'idle'); break;
      case 'blocked': guardMove(g, -g.face * 28 * dt); if (g.t > 0.32) setSt(g, 'idle'); break;
      case 'hurt': if (g.t > (g.stun || 0.36)) { g.stun = 0; setSt(g, 'idle'); } break;
    }
  }

  // ───────────────────────── Ловушки ─────────────────────────
  function triggerCrumble(r, c, delay) {
    const k = key(r, c);
    if (!crumbles.has(k)) { crumbles.set(k, { r, c, t: 0, delay: delay === undefined ? 0.42 : delay }); SND.play('crumble'); }
  }
  function spikesOut(r, c) { const s = spikes.get(key(r, c)); if (s) { if (s.out < 0.5) SND.play('spikes'); s.near = 1; s.out = 1; } }
  const PEND_PERIOD = 2.6;
  function pendAngle(r, c) { return 1.15 * Math.sin((gameTime + c * 0.37 + r * 0.9) * (Math.PI * 2 / PEND_PERIOD)); }
  // Магическая завеса: 1.8 с выключена, 0.5 с мигает (предупреждение), 1.1 с горит
  const CURTAIN_PERIOD = 3.4;
  const CROC_PERIOD = 4.2;
  function crocState(r, c) { const ph = (gameTime + c * 0.83 + r * 0.4) % CROC_PERIOD; return ph < 2.4 ? 0 : ph < 3.0 ? 0.5 : ph < 3.9 ? 1 : 0.5; }
  const SNAKE_PERIOD = 3.6, UFALL_PERIOD = 3.2, WIND_PERIOD = 5.0, BRIDGE_PERIOD = 4.6;
  function snakeState(r, c) { const ph = (gameTime + c * 0.71 + r * 0.5) % SNAKE_PERIOD; return ph < 2.2 ? 0 : ph < 2.8 ? 0.5 : 1; }
  function ufallState(r, c) { const ph = (gameTime + c * 0.47 + r * 0.3) % UFALL_PERIOD; return ph < 1.6 ? 0 : ph < 2.1 ? 0.5 : 1; }
  function curtainState(r, c) { const ph = (gameTime + c * 0.61 + r * 0.3) % CURTAIN_PERIOD; return ph < 1.8 ? 0 : ph < 2.3 ? 0.5 : 1; }
  function fireLevel(r, c) {
    const ph = (gameTime + c * 0.53) % 3.4;
    if (ph < 2.0) return 0;
    if (ph < 2.25) return (ph - 2.0) / 0.25;
    if (ph > 3.15) return (3.4 - ph) / 0.25;
    return 1;
  }
  function envHazards(e, dt) {
    const r = rowOf(e.y), c = colOf(e.x), ch = cellAt(r, c);
    const grounded = onGround(e);
    const near = (cc, d) => Math.abs(e.x - (cc * TW + 20)) < d;
    // монеты, фрукты, ключи
    if ((grounded || e.st === 'air') && near(c, 15)) {
      if (ch === 'o') { setCell(r, c, '_'); coinsMap.delete(key(r, c)); gotCoins.add(key(r, c)); store.set('got' + levelIdx, [...gotCoins]); addCoins(5); SND.play('coin'); spark(c * TW + 20, e.y - 30, 10, '#ffd23f', 70, 0.6, 60); }
      else if (ch === 'F') { setCell(r, c, '_'); e.fruit = (e.fruit || 0) + 1; SND.play('potion'); spark(c * TW + 20, e.y - 20, 10, '#ff6b6b', 60, 0.6, 40); onceHint('fruit', null, { dur: 4 }); }
      else if (ch === 'k') { setCell(r, c, '_'); e.keys = (e.keys || 0) + 1; SND.play('unsheathe'); spark(c * TW + 20, e.y - 20, 12, '#ffd23f', 70, 0.6, 40); onceHint('key', null, { dur: 4 }); }
    }
    if (grounded) for (let cc = c - 1; cc <= c + 1; cc++) {
      const m = monkeys.get(key(r, cc));
      if (m && !m.fed && near(cc, 34)) {
        if (e.fruit > 0) { e.fruit--; m.fed = true; m.t = 0; SND.play('monkey'); addCoins(5); spark(cc * TW + 20, e.y - 60, 14, '#ffd23f', 80, 0.8, 120); mentor('monkeyFed', null, { dur: 3 }); }
        else onceHint('needFruit', null, { dur: 3.5 });
      }
      const cg = cages.get(key(r, cc));
      if (cg && !cg.open && near(cc, 30)) {
        if (e.keys > 0) {
          e.keys--; cg.open = true; SND.play('free'); addCoins(10); flash = -0.4;
          freed.push({ kind: cg.kind, x: cc * TW + 22, y: (r + 1) * TH - 8, t: 0, dir: e.face || 1 });
          showMsg(tr('freed')(I18N[lang].creatures[cg.kind]), 3); spark(cc * TW + 20, e.y - 40, 26, '#fff3b0', 110, 1, 0);
        } else onceHint('needKey', null, { dur: 3.5 });
      }
      const ln = lanterns.get(key(r, cc));
      if (ln && !ln.lit && near(cc, 22)) { ln.lit = true; SND.play('ignite'); spark(cc * TW + 20, e.y - 40, 18, '#ffb347', 90, 0.8, -60); onceHint('lantern', null, { dur: 3 }); }
    }
    // v5: жемчуг, части карты, сундук
    if ((grounded || e.st === 'air') && near(c, 15)) {
      if (ch === 'u') { setCell(r, c, '_'); e.pearls = (e.pearls || 0) + 1; addCoins(3); SND.play('pearl'); spark(c * TW + 20, e.y - 14, 14, '#fdf6ff', 70, 0.7, 40); onceHint('pearl', null, { dur: 4 }); }
      else if (ch === 'j') { setCell(r, c, '_'); e.maps = (e.maps || 0) + 1; SND.play('mapPiece'); spark(c * TW + 20, e.y - 30, 14, '#ffe9a8', 70, 0.7, 40); showMsg(tr('mapPiece')(e.maps, mapTotal), 2.5); }
    }
    if (chestObj && !chestObj.open && grounded && r === chestObj.r && near(chestObj.c, 26)) {
      if ((e.maps || 0) >= mapTotal) { chestObj.open = true; SND.play('chest'); addCoins(25); flash = -0.5; spark(chestObj.c * TW + 20, e.y - 30, 34, '#ffd23f', 120, 1.1, 60); }
      else onceHint('needMap', null, { dur: 4 });
    }
    // v6: кристаллы и осколки звёзд
    if ((grounded || e.st === 'air') && near(c, 15)) {
      if (ch === 'D') { setCell(r, c, '_'); e.crystals = (e.crystals || 0) + 1; addCoins(3); SND.play('crystal'); spark(c * TW + 20, e.y - 18, 16, '#d6b8ff', 80, 0.7, 40); onceHint('crystal', null, { dur: 4 }); }
      else if (ch === 'Z') { setCell(r, c, '_'); e.stars = (e.stars || 0) + 1; addCoins(3); SND.play('starGet'); spark(c * TW + 20, e.y - 20, 18, '#ffe066', 90, 0.8, 20); onceHint('star', null, { dur: 4 }); }
    }
    // восходящий поток
    if (ch === 'A' && grounded && ['run', 'walk'].includes(e.st) && near(c, 14) && isEmpty(r - 1, c) && isEmpty(r - 2, c)) { launchUp(e, r, c); return; }
    if (ch === 'A' && near(c, 30)) onceHint('updraft', null, { dur: 5 });
    // кристальный мост
    if (ch === 'B' && grounded) onceHint('bridge', null, { dur: 5 });
    if (ch === 'I' && grounded) onceHint('cloud', null, { dur: 4.5 });
    // степной ветер: порыв сдвигает героя, бег против ветра замедляется
    if (ch === 'V' && near(c, 30)) onceHint('wind', null, { dur: 5 });
    if (ch === 'V' && grounded && e.st !== 'dead' && !['fight', 'fstep', 'strike', 'parry', 'blocked', 'fhurt'].includes(e.st)) {
      const w = windState();
      if (w.g > 0.85) { moveX(e, w.dir * 70 * dt); if (Math.random() < 0.3) parts.push({ x: e.x - w.dir * 20, y: e.y - rand(10, 60), vx: w.dir * rand(90, 140), vy: rand(-10, 10), life: 0.5, max: 0.5, col: 'rgba(255,255,255,0.8)', g: 0, size: 1.4 }); }
    }
    // ковёр-самоход везёт героя
    if ((ch === '<' || ch === '>') && grounded && e.st !== 'dead' && !['fight', 'fstep', 'strike', 'parry', 'blocked', 'fhurt', 'climb'].includes(e.st)) {
      moveX(e, (ch === '>' ? 1 : -1) * 55 * dt); onceHint('carpet', null, { dur: 4.5 });
    }
    // твёрдый берег запоминается: сюда вынесет течение
    if (grounded && ['stand', 'run', 'walk'].includes(e.st) && near(c, 12) && isFloor(r, c) && !'OUnJ~^cvBIA<>V'.includes(ch)) e.safe = { x: c * TW + 20, y: (r + 1) * TH };
    if (ch === 'O' && grounded) onceHint('pad', null, { dur: 4.5 });
    // лист-батут: с разбега подбрасывает на ярус выше
    if (ch === 'J' && e.st === 'run' && near(c, 9)) { bounce(e, r, c); return; }
    // змея в кустах: шуршит, потом бросается
    if (ch === 'n' && near(c, 22)) onceHint('snake', null, { dur: 5 });
    if (ch === 'n' && grounded && near(c, 14) && snakeState(r, c) === 1 && e.inv <= 0 && e.st !== 'dead') {
      const back = e.vx ? -Math.sign(e.vx) : -e.face;
      SND.play('hiss'); hurt(e, 1, 'fire', 0); moveX(e, back * 28); spark(c * TW + 20, e.y - 20, 12, '#9be564', 90, 0.5, 200);
      if (e.st !== 'dead') { e.inv = 1.2; if (e.st === 'run') setSt(e, 'stand'); }
    }
    // водопад: в момент «прилива» сталкивает назад, но не ранит
    if (ch === 'U' && near(c, 22)) onceHint('waterfall', null, { dur: 5 });
    if (e.pushCd > 0) e.pushCd -= dt;
    if (ch === 'U' && grounded && near(c, 16) && ufallState(r, c) === 1 && !(e.pushCd > 0) && e.st !== 'dead') {
      const back = e.vx ? -Math.sign(e.vx) : -e.face;
      SND.play('surge'); e.pushCd = 0.7; spark(c * TW + 20, e.y - 20, 16, '#e6fbff', 90, 0.5, 200);
      moveX(e, back * 30); if (['run', 'walk', 'skid'].includes(e.st)) { e.vx = 0; setSt(e, 'stand'); }
    }
    // крокодил под мостком: щёлкает по ритму, не убивает, а кусает и отбрасывает
    if (ch === 'c' && near(c, 18)) onceHint('croc', null, { dur: 5 });
    if (ch === 'c' && grounded && near(c, 14) && crocState(r, c) === 1 && e.inv <= 0 && e.st !== 'dead') {
      const back = e.vx ? -Math.sign(e.vx) : -e.face;
      SND.play('chomp'); hurt(e, 1, 'fire', 0); moveX(e, back * 28); spark(c * TW + 20, e.y - 10, 14, '#c8fff4', 90, 0.5, 200);
      if (e.st !== 'dead') { e.inv = 1.2; if (e.st === 'run') setSt(e, 'stand'); }
    }
    if (ch === 'i' && grounded) onceHint('ice', null, { dur: 5 });
    // свиток со словом
    if (grounded && ch === 'w' && Math.abs(e.x - (c * TW + 20)) < 14) {
      const id = scrolls.get(key(r, c)); setCell(r, c, '_'); foundWords++;
      if (id) {
        SND.play('unsheathe'); spark(c * TW + 20, e.y - 10, 16, '#fff3b0', 70, 0.7, 0); openCard(id);
        if (foundWords === 8) mentor('allWords', null, { dur: 4 }); else if (levelIdx === 0 && foundWords === 1) onceHint('firstWord', null, { dur: 5 });
        return;
      }
    }
    // рунные ворота: подойти лицом — вопрос
    if (grounded && e.quizCd <= 0 && ['stand', 'run', 'walk', 'skid'].includes(e.st)) {
      for (let cc = c - 1; cc <= c + 1; cc++) {
        const ru = runes.get(key(r, cc));
        if (ru && !ru.solved && Math.abs(e.x - (cc * TW + 20)) < 30 && (cc * TW + 20 - e.x) * e.face > 0) { e.vx = 0; setSt(e, 'stand'); openQuiz('rune', { rune: ru }); return; }
        const np = npcs.get(key(r, cc));
        if (np && !np.done && Math.abs(e.x - (cc * TW + 20)) < 30 && (cc * TW + 20 - e.x) * e.face > 0) {
          e.vx = 0; setSt(e, 'stand'); np.talk = 1.5; SND.play(np.type === 'parrot' ? 'parrot' : np.type === 'merchant' ? 'merchant' : 'dombra');
          openQuiz('npc', { npc: np }); return;
        }
      }
    }
    if (e.quizCd > 0) e.quizCd -= dt;
    // осыпающаяся плита
    if (grounded && ch === '~') triggerCrumble(r, c);
    // плиты
    if (grounded) for (const cc of [colOf(e.x - 6), colOf(e.x + 6)]) pressPlate(r, cc);
    // шипы
    for (let cc = c - 1; cc <= c + 1; cc++) {
      const s = spikes.get(key(r, cc));
      if (s && (grounded || e.st === 'air') && Math.abs(e.y - (r + 1) * TH) < 50) {
        if (s.out < 0.3) SND.play('spikes');
        s.near = 1;
      }
    }
    if (ch === '^' && grounded && ['run', 'skid', 'prep'].includes(e.st) && Math.abs(e.x - (c * TW + 20)) < 15) { die(e, 'spikes'); return; }
    // маятники
    for (let cc = c - 1; cc <= c + 1; cc++) {
      if (cellAt(r, cc) !== 'b') continue;
      const a = pendAngle(r, cc), px = cc * TW + 20, py = r * TH + 6;
      const tx = px + Math.sin(a) * 58, ty = py + Math.cos(a) * 58;
      if (Math.abs(tx - e.x) < 11 && ty > e.y - 62 && ty < e.y - 6) { die(e, 'blade'); SND.play('hit'); spark(e.x, e.y - 40, 16, '#ffffff', 140, 0.5, 200); return; }
    }
    // магическая завеса: не убивает, а отбрасывает и отнимает жизнь
    if (ch === 'v' && Math.abs(e.x - (c * TW + 20)) < 13 && curtainState(r, c) === 1 && e.inv <= 0 && e.st !== 'dead') {
      const back = e.vx ? -Math.sign(e.vx) : -e.face;
      hurt(e, 1, 'fire', 0); moveX(e, back * 26); spark(c * TW + 20, e.y - 40, 16, theme.o1, 110, 0.5, 0);
      if (e.st !== 'dead') { e.inv = 1.2; if (e.st === 'run') setSt(e, 'stand'); }
      onceHint('curtain', null, { dur: 4.5 });
    }
    // огонь
    if (ch === 'f' && Math.abs(e.x - (c * TW + 20)) < 15 && fireLevel(r, c) > 0.5 && e.inv <= 0) {
      hurt(e, 1, 'fire', -e.face); spark(e.x, e.y - 20, 12, '#ffb703', 100, 0.5, -100);
      if (e.st !== 'dead') e.inv = 1.2;
    }
  }
  function pressPlate(r, c) {
    const pl = plates.get(key(r, c));
    if (!pl) return;
    if (pl.down < 0.5) SND.play('plate');
    pl.down = 1;
    if (pl.type === 'P') {
      if (!exitOpening && exitOpen < 1) { exitOpening = true; SND.play('door'); showMsg(tr('exitOpened'), 3); exitGuide = true; navCache = null; mentor('exitPlate', null, { delay: 0.6, dur: 6 }); }
    } else if (pl.gate) {
      const g = pl.gate;
      if (pl.type === 'p') {
        if (g.target < 1 && g.open < 0.95) { SND.play('gate'); if (Math.abs(g.r - r) > 0 || Math.abs(g.c - c) > 11) showMsg(tr('gateOpened')); if (Math.abs(rowOf(player.y) - r) <= 0 && Math.abs(colOf(player.x) - c) <= 1) { gateGuide = { r: g.r, c: g.c, t: 9 }; mentor('gatePlate', null, { dur: 4 }); } }
        g.target = 1; g.timer = 9;
      } else { if (g.target > 0) SND.play('gate'); g.target = 0; g.timer = 0; g.fast = true; }
    }
  }
  function updateWorld(dt) {
    gameTime += dt;
    for (const [, pl] of plates) pl.down = Math.max(0, pl.down - dt * 3);
    for (const g of guards) if (g.alive) for (const cc of [colOf(g.x)]) {
      const pl = plates.get(key(rowOf(g.y), cc)); if (pl && pl.type !== 'P') pressPlate(rowOf(g.y), cc);
    }
    for (const [, g] of gates) {
      if (g.target > 0) { g.timer -= dt; if (g.timer <= 0) { g.target = 0; SND.play('gate'); } }
      if (g.open < g.target) g.open = Math.min(g.target, g.open + dt * 1.3);
      else if (g.open > g.target) { g.open = Math.max(g.target, g.open - dt * (g.fast ? 2 : 0.33)); if (g.open <= 0) g.fast = false; }
    }
    for (const [, ru] of runes) if (ru.solved && ru.open < 1) ru.open = Math.min(1, ru.open + dt * 1.2);
    for (const [k, s] of spikes) { if (s.near > 0) { s.out = Math.min(1, s.out + dt * 8); s.near -= dt; } else s.out = Math.max(0, s.out - dt * 1.5); }
    if (exitOpening && exitOpen < 1) { exitOpen = Math.min(1, exitOpen + dt * 0.5); if (Math.random() < 0.3) shake = Math.max(shake, 0.05); }
    // осыпание
    for (const [k, cr] of crumbles) {
      cr.t += dt;
      if (cr.t > cr.delay && cellAt(cr.r, cr.c) === '~') {
        setCell(cr.r, cr.c, ' ');
        debris.push({ x: cr.c * TW + 20, y: (cr.r + 1) * TH, vy: 0, c: cr.c, hitDone: false, rot: 0 });
        crumbles.delete(k);
      }
    }
    for (let i = debris.length - 1; i >= 0; i--) {
      const d = debris[i], prevY = d.y;
      d.vy += GRAV * dt; d.y += d.vy * dt; d.rot += dt * 3;
      // удар по герою
      if (!d.hitDone && Math.abs(player.x - d.x) < 16 && d.y > player.y - 64 && d.y - 8 < player.y - 30 && player.st !== 'dead') {
        d.hitDone = true; hurt(player, 1, 'debris'); if (player.st === 'hang') startAir(player, 0, 0, 'fall');
      }
      const L = Math.ceil(prevY / TH) * TH === prevY ? prevY + TH : Math.ceil(prevY / TH) * TH;
      if (d.y >= L) {
        const r = L / TH - 1;
        if (r >= lv.h) { debris.splice(i, 1); continue; }
        if (isFloor(r, d.c) || isWall(r, d.c)) {
          SND.play('crumble'); dust(d.x, L, 10); shake = Math.max(shake, 0.12);
          const ch = cellAt(r, d.c);
          if ('_TW|'.includes(ch)) setCell(r, d.c, 'd');
          if (ch === '~') triggerCrumble(r, d.c, 0.05);
          debris.splice(i, 1);
        }
      }
    }
    // частицы
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i]; p.life -= dt; if (p.life <= 0) { parts.splice(i, 1); continue; }
      p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
    }
    // освобождённые звери улетают / убегают
    for (let i = freed.length - 1; i >= 0; i--) { freed[i].t += dt; if (freed[i].t > 3.6) freed.splice(i, 1); }
    for (const f of flakes) { f.y += f.v * dt; f.x += Math.sin(gameTime * 0.8 + f.ph) * 10 * dt; if (f.y > RH) { f.y = -4; f.x = rand(0, RW); } }
    for (const el of elephants) {
      const tr0 = (gameTime * 0.25 + el.seed * 0.1) % 1 > 0.92;
      if (tr0 && !el.trumpet && Math.floor(el.c / 12) === curRoom.x && Math.floor(el.r / 3) === curRoom.y) SND.play('trumpet');
      el.trumpet = tr0;
    }
    for (const [, m] of monkeys) m.t += dt;
    // v5: крабы ходят по берегу и щиплют, кувшинки и плоты тонут под ногами
    const p = player;
    for (const cb of crabs) {
      if (!cb.alive) { cb.dying += dt; continue; }
      cb.ph += dt;
      const nx = cb.x + cb.face * 28 * dt, ahead = colOf(nx + cb.face * 14);
      if (!isFloor(cb.r, ahead) || 'OR'.includes(cellAt(cb.r, ahead)) || gateBlocks(cb.r, ahead)) cb.face = -cb.face; else cb.x = nx;
      if (p.st !== 'dead' && onGround(p) && rowOf(p.y) === cb.r && Math.abs(p.x - cb.x) < 15 && p.inv <= 0) {
        SND.play('crab'); hurt(p, 1, 'fire', 0); moveX(p, Math.sign(p.x - cb.x || 1) * 30);
        if (p.st !== 'dead') { p.inv = 1.2; if (p.st === 'run') setSt(p, 'stand'); }
        onceHint('crab', null, { dur: 4.5 });
      }
      if (p.st === 'strike' && p.t > 0.08 && rowOf(p.y) === cb.r && (cb.x - p.x) * p.face > 0 && Math.abs(cb.x - p.x) < 42) killCrab(cb);
    }
    for (const [, pd] of pads) {
      const on = p.st !== 'dead' && onGround(p) && rowOf(p.y) === pd.r && colOf(p.x) === pd.c;
      if (pd.st === 'up') { if (on) { pd.load += dt; if (pd.load > (pd.cloud ? 1.0 : theme.out === 'island' ? 1.3 : 0.8)) { pd.st = 'sinking'; SND.play(pd.cloud ? 'puff' : 'splash'); } } else pd.load = Math.max(0, pd.load - dt); }
      else if (pd.st === 'sinking') { pd.sink = Math.min(1, pd.sink + dt / 0.45); if (pd.sink >= 1) { pd.st = 'down'; pd.t = pd.cloud ? 2.2 : 1.8; grid[pd.r][pd.c] = pd.cloud ? ' ' : 'R'; } }
      else if (pd.st === 'down') { pd.t -= dt; if (pd.t <= 0) pd.st = 'rising'; }
      else { pd.sink = Math.max(0, pd.sink - dt / 0.6); if (pd.sink < 0.5) grid[pd.r][pd.c] = pd.cloud ? 'I' : 'O'; if (pd.sink <= 0) { pd.st = 'up'; pd.load = 0; } }
    }
    for (const [k, v] of leafSquash) { if (v - dt * 2.5 <= 0) leafSquash.delete(k); else leafSquash.set(k, v - dt * 2.5); }
    for (const [, n] of npcs) if (n.talk > 0) n.talk -= dt;
    updateV6(dt, p);
    // салют над Дворцом песен, когда музыка вернулась
    if (theme.out === 'palace' && task && task.complete) {
      fwT -= dt;
      if (fwT <= 0) { fwT = rand(0.45, 1.0); fireworks.push({ x: rand(40, RW - 40), y: rand(26, 90), t: 0, col: ['#ffd23f', '#7de2fc', '#ff5d8f', '#9be564', '#c77dff'][Math.floor(Math.random() * 5)] }); if (Math.random() < 0.5) SND.play('firework'); }
    }
    for (let i = fireworks.length - 1; i >= 0; i--) { fireworks[i].t += dt / 1.6; if (fireworks[i].t >= 1) fireworks.splice(i, 1); }
    // искры факелов и пузырьки зелий в текущей комнате
    if (Math.random() < 0.25) {
      const rx = curRoom.x * 12, ry = curRoom.y * 3;
      const r = ry + Math.floor(Math.random() * 3), c = rx + Math.floor(Math.random() * 12), ch = cellAt(r, c);
      if (ch === 'T') parts.push({ x: c * TW + 20 + rand(-2, 2), y: r * TH + 24, vx: rand(-8, 8), vy: rand(-40, -20), life: 0.8, max: 0.8, col: '#ffcf6b', g: -10, size: 1.2 });
    }
  }

  // v6: мосты мигают, мыши и призраки летают, кони пасутся
  const FIGHTING = ['fight', 'fstep', 'strike', 'parry', 'blocked', 'fhurt'];
  function updateV6(dt, p) {
    for (const [, b] of bridges) {
      const st = bridgeState(b.r, b.c);
      if (st !== b.st) {
        if (st === 1) { grid[b.r][b.c] = b.under; if (Math.abs(p.x - (b.c * TW + 20)) < 120 && rowOf(p.y) === b.r) SND.play('shatter'); }
        else if (b.st === 1) grid[b.r][b.c] = 'B';
        b.st = st;
      }
    }
    const alive = p.st !== 'dead';
    const swing = p.st === 'strike' && p.t > 0.08 && p.t < 0.32;
    for (const b of bats) {
      if (!b.alive) { b.dying += dt; b.y += dt * 60; continue; }
      const k = gameTime + b.ph, nx = b.x0 + Math.sin(k * 0.9) * 34;
      b.face = nx > b.x ? 1 : -1; b.x = nx; b.y = b.r * TH + 26 + Math.sin(k * 2.1) * 20;
      const hy = p.y - 34;
      if (alive && p.inv <= 0 && Math.abs(p.x - b.x) < 14 && b.y > p.y - 66 && b.y < p.y - 4) {
        SND.play('batScreech'); hurt(p, 1, 'fire', 0); moveX(p, Math.sign(p.x - b.x || 1) * 22);
        if (p.st !== 'dead') { p.inv = 1.2; if (p.st === 'run') setSt(p, 'stand'); }
        onceHint('bat', null, { dur: 4.5 });
      }
      if (swing && (b.x - p.x) * p.face > 0 && Math.abs(b.x - p.x) < 48 && Math.abs(b.y - hy) < 30) batHit(b);
      if (alive && Math.abs(p.x - b.x) < 90 && Math.abs(b.y - hy) < 60) onceHint('bat', null, { dur: 4.5 });
    }
    for (const g of ghosts) {
      if (!g.alive) { g.dying += dt; g.y -= dt * 30; continue; }
      const k = gameTime + g.ph, nx = g.x0 + Math.sin(k * 0.55) * 52;
      g.face = nx > g.x ? 1 : -1; g.x = nx; g.y = (g.r + 1) * TH - 40 + Math.sin(k * 1.7) * 6;
      g.a = clamp((0.5 + 0.5 * Math.sin(k * 0.9)) * 1.5 - 0.25, 0.12, 1);
      if (alive && g.a > 0.55 && p.inv <= 0 && rowOf(p.y) === g.r && Math.abs(p.x - g.x) < 16) {
        SND.play('ghostWail'); hurt(p, 1, 'fire', 0); moveX(p, Math.sign(p.x - g.x || 1) * 26);
        if (p.st !== 'dead') { p.inv = 1.2; if (p.st === 'run') setSt(p, 'stand'); }
      }
      if (swing && g.a > 0.3 && rowOf(p.y) === g.r && (g.x - p.x) * p.face > 0 && Math.abs(g.x - p.x) < 50) ghostHit(g);
      if (alive && rowOf(p.y) === g.r && Math.abs(p.x - g.x) < 140) onceHint(p.sword ? 'ghost' : 'ghostNoSword', null, { dur: 5 });
    }
    for (const h of horses) {
      h.t += dt;
      if (h.tamed) { h.st = 'tamed'; if (Math.abs(p.x - h.x) > 30 && rowOf(p.y) === h.r && alive) { const d = Math.sign(p.x - h.x); const nx = h.x + d * 50 * dt; if (isFloor(h.r, colOf(nx + d * 14)) && !gateBlocks(h.r, colOf(nx + d * 14))) { h.x = nx; h.face = d; } } continue; }
      const same = alive && rowOf(p.y) === h.r, dx = p.x - h.x, dist = Math.abs(dx);
      const scared = same && dist < 90 && ['run', 'air', 'skid', 'prep'].includes(p.st);
      let sp = 0;
      if (scared) { h.face = dx > 0 ? -1 : 1; sp = 95; h.st = 'run'; if (!h.neighed) { h.neighed = true; SND.play('neigh'); onceHint('horseShy', null, { dur: 5 }); } }
      else { h.neighed = false; const cyc = h.t % 7; if (cyc < 4) { sp = 26; h.st = 'walk'; } else { sp = 0; h.st = 'graze'; } }
      if (sp) {
        const nx = h.x + h.face * sp * dt, ahead = colOf(nx + h.face * 16);
        if (!isFloor(h.r, ahead) || 'ROI'.includes(cellAt(h.r, ahead)) || gateBlocks(h.r, ahead)) { if (!scared) h.face = -h.face; else h.st = 'graze'; }
        else h.x = nx;
      }
      if (same && dist < 70) onceHint('horse', null, { dur: 5 });
      if (same && dist < 22 && onGround(p) && !FIGHTING.includes(p.st)) {
        if (p.st === 'run' && !scared) { p.vx = 0; setSt(p, 'stand'); }
        if (p.st !== 'run') {
          h.tamed = true; h.st = 'tamed'; addCoins(10); SND.play('neigh'); flash = -0.3;
          spark(h.x, h.y - 30, 18, '#ffd23f', 80, 0.8, 40); showMsg(tr('horseTamed'), 2.5);
          for (let i = 0; i < 4; i++) parts.push({ x: h.x + rand(-8, 8), y: h.y - 40, vx: rand(-10, 10), vy: rand(-50, -30), life: 1, max: 1, col: '#ff5d8f', g: 0, size: 2.4 });
        }
      }
    }
  }

  // ───────────────────────── Обновление ─────────────────────────
  function update(dt) {
    readInput();
    if (scene === 'train') { if (overlay) updateOverlay(dt); else scene = 'title'; endInput(); return; }
    if (scene === 'chapter') { menuT += dt; if (menuT > 1 && (pressed('enter') || pressed('a') || pressed('b'))) { SND.play('select'); endChapter(); } endInput(); return; }
    if (['title', 'story', 'controls', 'victory', 'pick', 'dict', 'wardrobe'].includes(scene)) { updateMenu(dt); endInput(); return; }
    if (scene !== 'game') { endInput(); return; }
    if (pressed('pause')) { paused = !paused; if (paused) menuSel = 0; }
    if (paused) { updatePauseMenu(); endInput(); return; }
    if (gameOverState) {
      deathTimer += dt;
      if (deathTimer > 0.8 && (pressed('a') || pressed('b') || pressed('enter') || pressed('up'))) continueAfterDeath();
      endInput(); return;
    }
    if (overlay) { updateOverlay(dt); endInput(); return; }
    if (slowmo > 0) { slowmo -= dt; dt *= 0.3; } // замедленная съёмка (победа над колдуном)
    irisT += dt;
    if (pressed('hint')) showGoalHint();
    updateHints(dt);
    updateTask(dt);
    updatePet(dt);
    if (timed && player.st !== 'ring' && player.st !== 'exit') {
      timeLeft -= dt;
      if (timeLeft <= 0) { timeLeft = 0; gameOverState = 'timeup'; deathTimer = 0; SND.play('deathTune'); }
      const m = Math.ceil(timeLeft / 60);
      if ((m !== lastMinuteShown && (m % 5 === 0 || m <= 3)) || (timeLeft <= 60 && Math.ceil(timeLeft) % 15 === 0 && Math.ceil(timeLeft) !== msg?.sec)) {
        showTimeMsg(); if (msg) msg.sec = Math.ceil(timeLeft);
      }
    }
    updateWorld(dt);
    updateHero(player, dt);
    for (const g of guards) updateGuard(g, dt);
    if (player.st === 'dead' && deathTimer > 1.4 && !gameOverState) { gameOverState = 'dead'; deathTimer = 0; }
    const nr = roomOf(player);
    if (nr.x !== curRoom.x || nr.y !== curRoom.y) { curRoom = nr; roomCache = null; }
    if (msg) { msg.t -= dt; if (msg.t <= 0) msg = null; }
    if (banner) { banner.t -= dt; if (banner.t <= 0) banner = null; }
    if (shake > 0) shake -= dt;
    if (flash > 0) flash = Math.max(0, flash - dt); else if (flash < 0) flash = Math.min(0, flash + dt);
    animate(player, dt);
    for (const g of guards) animate(g, dt);
    endInput();
  }
  function continueAfterDeath() {
    if (gameOverState === 'timeup') { scene = 'title'; gameOverState = null; store.set('save', null); SND.startMusic(); return; }
    const s = levelStart;
    timeLeft = Math.max(timeLeft, 1);
    loadLevel(s.level, s);
  }

  // Анимация: целевая поза по состоянию + плавное смешивание
  function targetPose(e) {
    const st = e.st, t = e.t;
    if (!e.hero) {
      switch (st) {
        case 'idle': return e.alert ? sampleAnim('guard', t) : POSE.guard;
        case 'step': return e.stepDir > 0 ? POSE.advance : POSE.retreat;
        case 'strike': { const w = e.boss ? 0.13 : 0.18; return t < w ? POSE.windup : t < w + 0.18 ? POSE.lunge : POSE.guard; }
        case 'parry': return POSE.parry;
        case 'blocked': return POSE.blocked;
        case 'hurt': return POSE.hurt;
        case 'dead': return POSE.dead;
      }
      return POSE.guard;
    }
    switch (st) {
      case 'stand': case 'turn': return sampleAnim('idle', gameTime);
      case 'run': return sampleAnim('run', t + 0.13);
      case 'walk': return sampleAnim('walk', t);
      case 'skid': return POSE.skid;
      case 'prep': return POSE.prep;
      case 'air': return POSE[e.airPose] || POSE.fall;
      case 'land': return t < (e.landDur || 0.15) * 0.7 ? POSE.land : POSE.stand;
      case 'jumpUp': return e.ledge ? (t < 0.17 ? POSE.prep : POSE.hang) : t < 0.17 ? POSE.prep : t < 0.4 ? POSE.reach : POSE.stand;
      case 'hang': return sampleAnim('hang', t);
      case 'climb': { const k = e.climbK || 0; return k < 0.33 ? mixPose(POSE.hang, POSE.climbA, k / 0.33) : k < 0.66 ? mixPose(POSE.climbA, POSE.climbB, (k - 0.33) / 0.33) : mixPose(POSE.climbB, POSE.stand, (k - 0.66) / 0.34); }
      case 'crouch': return POSE.crouch;
      case 'pick': return t < 0.45 ? POSE.pick : POSE.stand;
      case 'drink': return t < 0.2 ? POSE.pick : t < 0.85 ? POSE.drink : POSE.stand;
      case 'hurt': case 'fhurt': return POSE.hurt;
      case 'fight': return sampleAnim('guard', t);
      case 'fstep': return e.stepDir > 0 ? POSE.advance : POSE.retreat;
      case 'strike': { const w = e.fast ? 0.06 : 0.13; return t < w ? POSE.windup : t < w + 0.16 ? POSE.lunge : POSE.guard; }
      case 'parry': return POSE.parry;
      case 'blocked': return POSE.blocked;
      case 'dead': return POSE.dead;
      case 'exit': return sampleAnim('walk', t);
      case 'ring': return t < 0.6 ? POSE.reach : sampleAnim('idle', t);
    }
    return POSE.stand;
  }
  function animate(e, dt) {
    const tp = targetPose(e);
    const fast = ['climb', 'run', 'walk', 'strike', 'air', 'hang'].includes(e.st) ? 22 : e.st === 'dead' ? 5 : 14;
    mixPose(e.pose, tp, Math.min(1, dt * fast), e.pose);
  }

  // ───────────────────────── Отрисовка мира ─────────────────────────
  function hash(a, b) { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
  function shade(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    r = clamp(Math.round(r + amt * 255), 0, 255); g = clamp(Math.round(g + amt * 255), 0, 255); b = clamp(Math.round(b + amt * 255), 0, 255);
    return `rgb(${r},${g},${b})`;
  }
  function buildRoomCache() {
    const c = document.createElement('canvas');
    c.width = Math.round(RW * K); c.height = Math.round(RH * K);
    const save = ctx;
    const g = c.getContext('2d');
    g.setTransform(K, 0, 0, K, 0, 0);
    drawRoomStatic(g, curRoom.x, curRoom.y);
    roomCache = c; cacheKey = curRoom.x + ',' + curRoom.y;
    return save;
  }
  function drawRoomStatic(g, rx, ry) {
    const th = theme, c0 = rx * 12, r0 = ry * 3;
    if (th.out) drawOutdoorBack(g, rx, ry); else drawIndoorBack(g, rx, ry);
    drawRoomCells(g, rx, ry);
  }
  // улица: небо, город, дюны / аркада / зимний сад + полупрозрачная кладка террас
  function drawOutdoorBack(g, rx, ry) {
    const th = theme;
    PR.backdrop(g, th.out, RW, RH, rx, ry);
    const haze = g.createLinearGradient(0, 0, 0, RH);
    haze.addColorStop(0, 'rgba(0,0,0,0)'); haze.addColorStop(1, hexA(th.mortar, 0.35));
    g.fillStyle = haze; g.fillRect(0, 0, RW, RH);
  }
  function drawIndoorBack(g, rx, ry) {
    const th = theme, c0 = rx * 12, r0 = ry * 3;
    // задняя стена
    g.fillStyle = th.bg; g.fillRect(0, 0, RW, RH);
    for (let y = 0; y < RH; y += 16) {
      const off = (y / 16) % 2 ? 0 : 20;
      for (let x = -20; x < RW; x += 40) {
        const v = hash(x + c0 * 40 + off, y + r0 * 80);
        g.fillStyle = v < 0.5 ? th.b1 : th.b2;
        g.fillRect(x + off + 1, y + 1, 38, 14);
        if (v > 0.88) { g.fillStyle = 'rgba(0,0,0,0.15)'; g.fillRect(x + off + 4, y + 4, 12, 6); }
      }
    }
    g.fillStyle = th.mortar; g.globalAlpha = 0.35;
    for (let y = 0; y < RH; y += 16) g.fillRect(0, y, RW, 1);
    g.globalAlpha = 1;
    // задняя стена темнее и уходит в глубину — кладка переднего плана читается лучше
    const depth = g.createLinearGradient(0, 0, 0, RH);
    depth.addColorStop(0, 'rgba(0,0,0,0.36)'); depth.addColorStop(0.5, 'rgba(0,0,0,0.2)'); depth.addColorStop(1, 'rgba(0,0,0,0.4)');
    g.fillStyle = depth; g.fillRect(0, 0, RW, RH);
    // орнаментальный фриз (мотив «қошқар мүйіз» — бараний рог)
    for (let rr = 0; rr < 3; rr++) {
      const y = rr * TH + 14;
      g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, y - 6, RW, 14);
      g.strokeStyle = th.o2; g.lineWidth = 1; g.globalAlpha = 0.55;
      g.beginPath(); g.moveTo(0, y - 6); g.lineTo(RW, y - 6); g.moveTo(0, y + 8); g.lineTo(RW, y + 8); g.stroke();
      g.strokeStyle = th.o1; g.lineWidth = 1.3; g.globalAlpha = 0.6;
      for (let x = 0; x < RW; x += 20) {
        g.beginPath();
        g.moveTo(x, y + 4); g.quadraticCurveTo(x + 5, y - 4, x + 10, y + 1);
        g.arc(x + 8, y + 1, 2, 0, Math.PI * 1.5, true);
        g.moveTo(x + 20, y + 4); g.quadraticCurveTo(x + 15, y - 4, x + 10, y + 1);
        g.stroke();
      }
      g.globalAlpha = 1;
    }
  }
  function drawRoomCells(g, rx, ry) {
    const th = theme, c0 = rx * 12, r0 = ry * 3;
    // декор и тени по клеткам
    for (let rr = 0; rr < 3; rr++) for (let cc = 0; cc < 12; cc++) {
      const r = r0 + rr, col = c0 + cc, ch = cellAt(r, col), x = cc * TW, yTop = rr * TH, yF = yTop + TH;
      if (ch === 'W') drawWindow(g, x, yTop, r, col);
      if (ch === '|') drawPillar(g, x, yTop);
      if (ch === 'T') drawTorchBracket(g, x, yTop);
      if (ch === 'E') drawDoorFrame(g, x, yTop);
      // тень под полом на задней стене
      if (isFloor(r, col) && !isWall(r + 1, col) && rr < 2) {
        const gr = g.createLinearGradient(0, yF + 4, 0, yF + 26);
        gr.addColorStop(0, 'rgba(0,0,0,0.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = gr; g.fillRect(x, yF + 4, TW, 22);
      }
    }
    // лучи света из окон
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let rr = 0; rr < 3; rr++) for (let cc = 0; cc < 12; cc++) {
      if (cellAt(r0 + rr, c0 + cc) !== 'W') continue;
      const wx = cc * TW + 9, wy = rr * TH + 22, yF = rr * TH + TH - 2;
      const bg = g.createLinearGradient(0, wy, 0, yF);
      bg.addColorStop(0, hexA(theme.sky[1], 0.32)); bg.addColorStop(1, hexA(theme.sky[1], 0.02));
      g.fillStyle = bg;
      g.beginPath(); g.moveTo(wx, wy + 8); g.lineTo(wx + 22, wy + 8); g.lineTo(wx + 52, yF); g.lineTo(wx + 14, yF); g.closePath(); g.fill();
    }
    // тёплый свет сверху (атмосфера)
    const amb = g.createRadialGradient(RW / 2, -40, 20, RW / 2, -40, RW * 0.8);
    amb.addColorStop(0, hexA(theme.light, 0.1)); amb.addColorStop(1, hexA(theme.light, 0));
    g.fillStyle = amb; g.fillRect(0, 0, RW, RH);
    g.restore();
    // блоки кладки
    for (let rr = 0; rr < 3; rr++) for (let cc = -1; cc <= 12; cc++) {
      const r = r0 + rr, col = c0 + cc;
      if (isWall(r, col)) drawBlock(g, cc * TW, rr * TH, r, col);
    }
    // полы (статичные)
    for (let rr = -1; rr < 3; rr++) for (let cc = -1; cc <= 12; cc++) {
      const r = r0 + rr, col = c0 + cc, ch = cellAt(r, col);
      if (isFloor(r, col) && !'~prPcOBI'.includes(ch)) drawSlab(g, cc * TW, (rr + 1) * TH, r, col, ch);
    }
    // растения на полу: кактусы в оазисе, розы в зверинце, сугробы в зимнем саду, цветы в Лунном саду
    const kind = { oasis: 'cactus', zoo: 'rose', winter: 'snow', jungle: 'fern', river: 'reed', island: 'starfish', palace: 'tulip', crystal: 'shard', steppe: 'grass', sky: 'skyflower', bazaar: 'jar' }[th.out] || (th.dark ? 'candle' : levelIdx === 2 ? 'bush' : null);
    // лианы свисают с кладки в джунглях
    if (th.out === 'jungle') for (let rr = 0; rr < 3; rr++) for (let cc = 0; cc < 12; cc++) {
      const r = r0 + rr, col = c0 + cc;
      if (isWall(r - 1, col) && !isWall(r, col) && hash(col * 3, r * 5) < 0.3) PR.liana(g, cc * TW + 10 + hash(r, col * 2) * 20, rr * TH - 2, 22 + hash(col, r * 3) * 26, 0, col);
    }
    if (kind) for (let rr = 0; rr < 3; rr++) for (let cc = 0; cc < 12; cc++) {
      const r = r0 + rr, col = c0 + cc;
      if (cellAt(r, col) !== '_' || hash(col * 7 + 3, r * 11) > 0.2) continue;
      if (!isFloor(r, col - 1) || !isFloor(r, col + 1) || 'ROBI'.includes(cellAt(r, col - 1)) || 'ROBI'.includes(cellAt(r, col + 1))) continue;
      PR.plant(g, hash(col, r) > 0.5 && kind === 'cactus' ? 'bush' : kind, cc * TW + 14 + hash(r, col) * 12, (rr + 1) * TH - 6, col, 0);
    }
  }
  function hexA(hex, a) { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; }
  function drawBlock(g, x, y, r, col) {
    const th = theme;
    g.fillStyle = th.block; g.fillRect(x, y - 7, TW, TH + 7);
    for (let yy = 0; yy < TH; yy += 13) {
      const off = (yy / 13) % 2 ? 0 : 10;
      for (let xx = -10; xx < TW; xx += 20) {
        const v = hash(col * 40 + xx + off, r * 80 + yy);
        g.fillStyle = v > 0.5 ? th.blockL : shade(th.block, 0.03);
        const bx = Math.max(x, x + xx + off + 1), bw = Math.min(x + TW, x + xx + off + 19) - bx;
        if (bw > 0) g.fillRect(bx, y + yy - 6, bw, 11);
      }
    }
    g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 1;
    for (let yy = 0; yy < TH; yy += 13) { g.beginPath(); g.moveTo(x, y + yy - 6.5); g.lineTo(x + TW, y + yy - 6.5); g.stroke(); }
    if (!isWall(r - 1, col)) {
      const gt = g.createLinearGradient(0, y - 7 - DY, 0, y - 7);
      gt.addColorStop(0, shade(th.top, -0.3)); gt.addColorStop(1, shade(th.top, 0.05));
      g.fillStyle = gt; g.beginPath(); g.moveTo(x, y - 7); g.lineTo(x + DX, y - 7 - DY); g.lineTo(x + TW + DX, y - 7 - DY); g.lineTo(x + TW, y - 7); g.closePath(); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(x, y - 7, TW, 1);
    }
    if (!isWall(r + 1, col) && r + 1 < lv.h) { g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x, y + TH - 4, TW, 4); }
    if (!isWall(r, col - 1)) { g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(x, y - 7, 2, TH + 7); }
    if (!isWall(r, col + 1)) {
      g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(x + TW - 3, y - 7, 3, TH + 7);
      g.fillStyle = shade(th.block, -0.35);
      g.beginPath(); g.moveTo(x + TW, y - 7); g.lineTo(x + TW + DX, y - 7 - DY); g.lineTo(x + TW + DX, y + TH - DY); g.lineTo(x + TW, y + TH); g.closePath(); g.fill();
    }
  }
  // Плита пола в псевдо-3D: верхняя грань уходит вглубь (косоугольная проекция), лицевая грань — толщина
  const DX = 6, DY = 11; // сдвиг задней кромки
  function drawSlab(g, x, yF, r, col, ch) {
    const th = theme, fr = yF - 2;
    const rightOpen = !isFloor(r, col + 1), leftOpen = !isFloor(r, col - 1);
    // верхняя грань
    const gr = g.createLinearGradient(0, fr - DY, 0, fr);
    gr.addColorStop(0, shade(th.top, -0.22)); gr.addColorStop(0.55, th.top); gr.addColorStop(1, shade(th.top, 0.12));
    g.fillStyle = gr;
    g.beginPath(); g.moveTo(x, fr); g.lineTo(x + DX, fr - DY); g.lineTo(x + TW + DX, fr - DY); g.lineTo(x + TW, fr); g.closePath(); g.fill();
    // стыки плит на верхней грани
    g.strokeStyle = 'rgba(0,0,0,0.18)'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(x + TW + 0.5, fr); g.lineTo(x + TW + DX + 0.5, fr - DY); g.stroke();
    g.beginPath(); g.moveTo(x + DX * 0.5, fr - DY * 0.5); g.lineTo(x + TW + DX * 0.5, fr - DY * 0.5); g.globalAlpha = 0.35; g.stroke(); g.globalAlpha = 1;
    // блик по передней кромке
    g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x, fr - 1, TW, 1);
    // лицевая грань
    const gf = g.createLinearGradient(0, fr, 0, yF + 7);
    gf.addColorStop(0, shade(th.front, 0.1)); gf.addColorStop(1, shade(th.front, -0.25));
    g.fillStyle = gf; g.fillRect(x, fr, TW, 9);
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x + TW - 1, fr, 1, 9);
    // торец справа (виден под углом)
    if (rightOpen) {
      g.fillStyle = shade(th.front, -0.35);
      g.beginPath(); g.moveTo(x + TW, fr); g.lineTo(x + TW + DX, fr - DY); g.lineTo(x + TW + DX, fr - DY + 9); g.lineTo(x + TW, fr + 9); g.closePath(); g.fill();
    }
    if (leftOpen) { g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(x, fr, 1.5, 9); }
    if (ch === 'd') {
      g.fillStyle = shade(th.front, -0.05);
      for (let i = 0; i < 6; i++) { const v = hash(col + i, r); g.fillRect(x + 4 + v * 30, fr - 6 - (i % 2) * 3, 4 + (i % 3), 3); }
    }
    if (ch === 'b') { g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(x + 10, fr - 6, 24, 2); }
    if (ch === 'f') {
      g.fillStyle = '#1a0d08'; roundRect2(g, x + 11, fr - 8, 20, 5, 2); g.fill();
      g.fillStyle = '#ff6a00'; g.globalAlpha = 0.5; g.fillRect(x + 13, fr - 7, 16, 2); g.globalAlpha = 1;
    }
    if (ch === '^') { g.fillStyle = 'rgba(0,0,0,0.5)'; for (let i = 0; i < 4; i++) g.fillRect(x + 9 + i * 8, fr - 6, 3, 2); }
    if (ch === 'i') { // лёд: голубая гладь с бликами
      g.fillStyle = 'rgba(160,220,255,0.75)';
      g.beginPath(); g.moveTo(x, fr); g.lineTo(x + DX, fr - DY); g.lineTo(x + TW + DX, fr - DY); g.lineTo(x + TW, fr); g.closePath(); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.85)'; g.fillRect(x + 6, fr - 4, 10, 1); g.fillRect(x + 22, fr - 8, 7, 1);
      g.fillStyle = 'rgba(120,200,255,0.55)'; g.fillRect(x, fr, TW, 9);
      g.fillStyle = 'rgba(230,248,255,0.9)'; for (let i = 0; i < 4; i++) g.fillRect(x + 3 + i * 10, fr + 9, 2, 3 + (i % 2) * 3);
    } else if (th.out === 'jungle') { // мох свисает с края плит
      g.fillStyle = 'rgba(90,170,70,0.9)';
      for (let i = 0; i < 5; i++) { const v = hash(col * 5 + i, r); g.beginPath(); g.ellipse(x + 4 + i * 8 + v * 3, fr + 1, 3.5, 2 + v * 3, 0, 0, Math.PI * 2); g.fill(); }
      g.fillStyle = 'rgba(150,220,110,0.6)'; g.fillRect(x + 2, fr - 3, TW - 4, 1.5);
    } else if (th.out === 'island') { // песок: рябь и ракушки
      g.strokeStyle = 'rgba(160,120,60,0.35)'; g.lineWidth = 0.8;
      for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(x + 4 + i * 2, fr - 3 - i * 3); g.quadraticCurveTo(x + 20, fr - 5 - i * 3, x + 36 + i * 2, fr - 3 - i * 3); g.stroke(); }
      if (hash(col, r * 3) > 0.7) { g.fillStyle = '#fff4e6'; g.beginPath(); g.ellipse(x + 10 + hash(r, col) * 20, fr - 5, 2.2, 1.5, 0, 0, Math.PI * 2); g.fill(); }
    } else if (th.out === 'palace') { // мрамор с золотой каймой и орнаментом
      g.fillStyle = 'rgba(255,215,90,0.9)'; g.fillRect(x, fr + 1, TW, 1.2); g.fillRect(x, fr + 7, TW, 1);
      g.fillStyle = 'rgba(255,215,90,0.55)'; g.beginPath(); g.moveTo(x + 20, fr + 2.5); g.lineTo(x + 23, fr + 4.5); g.lineTo(x + 20, fr + 6.5); g.lineTo(x + 17, fr + 4.5); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(160,120,200,0.35)'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(x + 6 + hash(col, r) * 10, fr - 2); g.lineTo(x + 18 + hash(r, col) * 14, fr - 8); g.stroke();
    } else if (th.out === 'river') { // мокрый камень: блики
      g.fillStyle = 'rgba(220,250,255,0.45)'; g.fillRect(x + 5 + hash(col, r) * 10, fr - 4, 8, 1); g.fillRect(x + 22, fr - 8, 6, 1);
      g.fillStyle = 'rgba(70,140,90,0.6)'; g.fillRect(x, fr + 6, TW, 2);
    } else if (th.out === 'crystal') { // аметистовая плита с кристалликами по краю
      g.fillStyle = 'rgba(200,170,255,0.35)'; g.fillRect(x + 4 + hash(col, r) * 12, fr - 6, 10, 1);
      for (let i = 0; i < 3; i++) { const v = hash(col * 3 + i, r); if (v > 0.55) { const sx = x + 4 + i * 12 + v * 4; g.fillStyle = ['#b388ff', '#7de2fc', '#ff8fd8'][i]; g.beginPath(); g.moveTo(sx, fr + 9); g.lineTo(sx + 3, fr + 9); g.lineTo(sx + 1.5, fr + 13 + v * 4); g.closePath(); g.fill(); } }
    } else if (th.out === 'steppe') { // дёрн с травой
      g.fillStyle = 'rgba(120,150,60,0.75)'; g.fillRect(x, fr - 1, TW, 2.5);
      g.strokeStyle = 'rgba(200,180,100,0.9)'; g.lineWidth = 0.8;
      for (let i = 0; i < 6; i++) { const v = hash(col + i, r * 7), gx = x + 2 + i * 7 + v * 3; g.beginPath(); g.moveTo(gx, fr - 1); g.lineTo(gx + 1 - v * 2, fr - 5 - v * 4); g.stroke(); }
    } else if (th.out === 'sky') { // белый мрамор с золотой нитью и травой по краю
      g.fillStyle = 'rgba(255,210,90,0.85)'; g.fillRect(x, fr + 4, TW, 1);
      g.fillStyle = 'rgba(120,200,110,0.85)'; for (let i = 0; i < 5; i++) { const v = hash(col * 5 + i, r); g.beginPath(); g.ellipse(x + 4 + i * 8, fr, 4, 1.6 + v, 0, 0, Math.PI * 2); g.fill(); }
    } else if (th.out === 'bazaar') { // изразцы
      for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#2ec4b6' : '#f6e0b0'; g.beginPath(); g.moveTo(x + i * 10 + 5, fr + 1.5); g.lineTo(x + i * 10 + 8, fr + 4.5); g.lineTo(x + i * 10 + 5, fr + 7.5); g.lineTo(x + i * 10 + 2, fr + 4.5); g.closePath(); g.fill(); }
      g.fillStyle = 'rgba(150,80,40,0.35)'; g.fillRect(x + 6 + hash(col, r) * 20, fr - 6, 7, 1);
    } else if (th.dark) { // трещины и паутина
      g.strokeStyle = 'rgba(160,150,200,0.25)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(x + 6 + hash(col, r) * 10, fr - 1); g.lineTo(x + 14 + hash(r, col) * 10, fr - 7); g.lineTo(x + 22, fr - 4); g.stroke();
    } else if (th.snow) { // снежная шапка на плитах
      g.fillStyle = '#f7fbff';
      g.beginPath(); g.moveTo(x, fr + 1); g.lineTo(x + DX, fr - DY); g.lineTo(x + TW + DX, fr - DY); g.lineTo(x + TW, fr + 1);
      for (let i = 4; i >= 0; i--) g.quadraticCurveTo(x + i * 8 + 4, fr + 3 + hash(col, i) * 3, x + i * 8, fr + 1);
      g.closePath(); g.fill();
    }
  }
  function roundRect2(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function drawWindow(g, x, yTop, r, col) {
    const th = theme, wx = x + 9, wy = yTop + 22, ww = 22, wh = 40;
    g.save();
    g.beginPath(); g.moveTo(wx, wy + wh); g.lineTo(wx, wy + 10); g.quadraticCurveTo(wx, wy - 4, wx + ww / 2, wy - 8); g.quadraticCurveTo(wx + ww, wy - 4, wx + ww, wy + 10); g.lineTo(wx + ww, wy + wh); g.closePath();
    const gr = g.createLinearGradient(0, wy - 8, 0, wy + wh); gr.addColorStop(0, th.sky[0]); gr.addColorStop(1, th.sky[1]);
    g.fillStyle = gr; g.fill(); g.clip();
    for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(255,255,255,' + (0.4 + hash(col, i) * 0.6) + ')'; g.fillRect(wx + hash(i, col) * ww, wy - 6 + hash(col, i + 9) * 30, 1, 1); }
    if ((col + r) % 2 === 0) { g.fillStyle = '#fff6d5'; g.beginPath(); g.arc(wx + 14, wy + 6, 5, 0, Math.PI * 2); g.fill(); g.fillStyle = th.sky[0]; g.beginPath(); g.arc(wx + 16.5, wy + 4.5, 4.4, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(wx, wy + 26, ww, 14);
    g.restore();
    g.strokeStyle = th.o2; g.lineWidth = 2;
    g.beginPath(); g.moveTo(wx, wy + wh); g.lineTo(wx, wy + 10); g.quadraticCurveTo(wx, wy - 4, wx + ww / 2, wy - 8); g.quadraticCurveTo(wx + ww, wy - 4, wx + ww, wy + 10); g.lineTo(wx + ww, wy + wh); g.stroke();
    g.lineWidth = 1; g.beginPath(); g.moveTo(wx + ww / 2, wy - 6); g.lineTo(wx + ww / 2, wy + wh); g.moveTo(wx, wy + 18); g.lineTo(wx + ww, wy + 18); g.stroke();
  }
  function drawPillar(g, x, yTop) {
    const th = theme, cx = x + 20;
    const gr = g.createLinearGradient(cx - 7, 0, cx + 7, 0);
    gr.addColorStop(0, shade(th.blockL, -0.1)); gr.addColorStop(0.4, shade(th.blockL, 0.15)); gr.addColorStop(1, shade(th.block, -0.15));
    g.fillStyle = gr; g.fillRect(cx - 6, yTop, 12, TH - 6);
    g.fillStyle = th.o2; g.fillRect(cx - 9, yTop + 2, 18, 4); g.fillRect(cx - 9, yTop + TH - 14, 18, 4);
    g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(cx - 2, yTop + 8, 1, TH - 24); g.fillRect(cx + 2, yTop + 8, 1, TH - 24);
  }
  function drawTorchBracket(g, x, yTop) {
    g.fillStyle = '#3a2a1a'; g.fillRect(x + 18, yTop + 32, 4, 14);
    g.fillStyle = theme.o2; g.fillRect(x + 15, yTop + 30, 10, 3);
    g.fillStyle = '#2a1a0a'; g.beginPath(); g.moveTo(x + 14, yTop + 26); g.lineTo(x + 26, yTop + 26); g.lineTo(x + 23, yTop + 32); g.lineTo(x + 17, yTop + 32); g.closePath(); g.fill();
  }
  function drawDoorFrame(g, x, yTop) {
    const th = theme;
    g.fillStyle = shade(th.block, -0.2);
    g.beginPath(); g.moveTo(x + 2, yTop + TH - 7); g.lineTo(x + 2, yTop + 26); g.quadraticCurveTo(x + 20, yTop + 4, x + 38, yTop + 26); g.lineTo(x + 38, yTop + TH - 7); g.closePath(); g.fill();
    g.fillStyle = '#06040a';
    g.beginPath(); g.moveTo(x + 7, yTop + TH - 7); g.lineTo(x + 7, yTop + 28); g.quadraticCurveTo(x + 20, yTop + 12, x + 33, yTop + 28); g.lineTo(x + 33, yTop + TH - 7); g.closePath(); g.fill();
    g.strokeStyle = th.o2; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(x + 2, yTop + TH - 7); g.lineTo(x + 2, yTop + 26); g.quadraticCurveTo(x + 20, yTop + 4, x + 38, yTop + 26); g.lineTo(x + 38, yTop + TH - 7); g.stroke();
    g.fillStyle = th.o1; g.beginPath(); g.arc(x + 20, yTop + 11, 3, 0, Math.PI * 2); g.fill();
  }

  // Динамические элементы комнаты
  function drawRoomDynamic(rx, ry) {
    const c0 = rx * 12, r0 = ry * 3, th = theme;
    for (let rr = -1; rr < 3; rr++) for (let cc = -1; cc <= 12; cc++) {
      const r = r0 + rr, col = c0 + cc, ch = cellAt(r, col), x = cc * TW, yTop = rr * TH, yF = yTop + TH;
      if (ch === '~') {
        const cr = crumbles.get(key(r, col));
        const sx = cr ? rand(-1.5, 1.5) : 0, sy = cr ? rand(-1, 1.5) : 0;
        ctx.save(); ctx.translate(sx, sy); drawSlab(ctx, x, yF, r, col, '_');
        ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(x + 10, yF - 12); ctx.lineTo(x + 16, yF - 5); ctx.lineTo(x + 24, yF - 9); ctx.lineTo(x + 31, yF - 2); ctx.lineTo(x + 31, yF + 6); ctx.stroke();
        ctx.restore();
      } else if (ch === 'p' || ch === 'r' || ch === 'P') {
        const pl = plates.get(key(r, col)), d = pl ? pl.down * 2.5 : 0;
        drawSlab(ctx, x, yF, r, col, '_');
        const py = yF - 4 + d;
        ctx.fillStyle = shade(th.front, -0.1);
        ctx.beginPath(); ctx.moveTo(x + 6, py + 2.5); ctx.lineTo(x + 34, py + 2.5); ctx.lineTo(x + 34, py); ctx.lineTo(x + 6, py); ctx.fill();
        ctx.fillStyle = shade(th.top, 0.08);
        ctx.beginPath(); ctx.moveTo(x + 6, py); ctx.lineTo(x + 10, py - 6); ctx.lineTo(x + 38, py - 6); ctx.lineTo(x + 34, py); ctx.closePath(); ctx.fill();
        ctx.fillStyle = ch === 'r' ? '#e63946' : ch === 'P' ? th.o2 : th.o1;
        ctx.beginPath(); ctx.moveTo(x + 13, py - 1.5); ctx.lineTo(x + 15, py - 4.5); ctx.lineTo(x + 31, py - 4.5); ctx.lineTo(x + 29, py - 1.5); ctx.closePath(); ctx.fill();
        if (ch === 'P') { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,210,63,${0.25 + 0.15 * Math.sin(gameTime * 4)})`; ctx.beginPath(); ctx.ellipse(x + 22, py - 3, 16, 5, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
      }
      if (ch === 'c' && rr >= 0) PR.crocodile(ctx, x + 20, yF, gameTime, crocState(r, col), col);
      // v6: мосты и облака (видны и в соседнем ряду сверху)
      const bd = bridges.get(key(r, col));
      if (bd) PR.crystalBridge(ctx, x + 20, yF, gameTime, bd.st === 1 ? 1 : bridgeState(r, col), col, bd.k);
      if (ch === 'I' || (pads.get(key(r, col)) || {}).cloud) { const pd = pads.get(key(r, col)); if (pd) PR.cloudPad(ctx, x + 20, yF, gameTime, pd.sink, col); }
      if ((ch === 'R' || ch === 'O') && rr >= 0) {
        const pd = pads.get(key(r, col));
        PR.water(ctx, x + 20, yF, gameTime, theme.out === 'island' ? 'sea' : 'river', col, !'RO'.includes(cellAt(r, col - 1)), !'RO'.includes(cellAt(r, col + 1)));
        if (pd) PR.pad(ctx, x + 20, yF, gameTime, theme.out === 'island' ? 'raft' : 'lily', pd.sink, col);
      }
      if (rr < 0) continue;
      if (ch === 'U') PR.waterfall(ctx, x + 20, yTop, yF, gameTime, ufallState(r, col), col);
      if (ch === 'A') PR.updraft(ctx, x + 20, yF, gameTime, col);
      if (ch === 'V') { const w = windState(); PR.windGrass(ctx, x + 20, yF, gameTime, w.g, w.dir, col); }
      if (ch === '<' || ch === '>') PR.carpet(ctx, x + 20, yF, gameTime, ch === '>' ? 1 : -1, col);
      if (ch === 'D') PR.crystal(ctx, x + 20, yF, gameTime, col);
      if (ch === 'Z') PR.starPiece(ctx, x + 20, yF, gameTime, col);
      if (ch === 'J') PR.leafPad(ctx, x + 20, yF, gameTime, leafSquash.get(key(r, col)) || 0);
      if (ch === 'n') PR.snakeBush(ctx, x + 20, yF, gameTime, snakeState(r, col), col);
      if (ch === 'L') PR.liana(ctx, x + 26, yTop, 50, gameTime, col);
      if (ch === 'N') PR.fountain(ctx, x + 20, yF, gameTime, col);
      if (ch === 'u') PR.pearl(ctx, x + 20, yF, gameTime);
      if (ch === 'j') PR.mapPiece(ctx, x + 20, yF - 18, gameTime, col);
      if (ch === 'X') PR.chest(ctx, x + 20, yF, gameTime, chestObj && chestObj.open);
      if (ch === 'q' || ch === 'm' || ch === 't') {
        const np = npcs.get(key(r, col)), face = player && player.x > x + 20 ? 1 : -1;
        if (ch === 'q') { PR.perch(ctx, x + 20, yF); PR.parrot(ctx, x + 20, yF - 46, gameTime, face, 1.15, np && np.talk > 0, np ? np.kind : 0); }
        else if (ch === 't') PR.merchant(ctx, x + 20, yF, gameTime, np ? np.kind : 0, !!(np && np.done), face);
        else PR.musician(ctx, x + 20, yF, gameTime, np ? np.kind : 'dombra', !!(np && np.done), face);
        if (np && !np.done) { // облачко с вопросом
          const bx = x + 20 + 12, by = yF - (ch === 'q' ? 72 : ch === 't' ? 56 : 52) + Math.sin(gameTime * 3) * 1.5;
          ctx.fillStyle = 'rgba(255,248,231,0.94)'; roundRect(bx - 7, by - 8, 14, 14, 5); ctx.fill();
          ctx.beginPath(); ctx.moveTo(bx - 5, by + 5); ctx.lineTo(bx - 9, by + 10); ctx.lineTo(bx - 1, by + 5); ctx.fill();
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = 'bold 10px "Trebuchet MS", sans-serif'; ctx.fillStyle = '#b5172f'; ctx.fillText('?', bx, by - 0.5);
        } else if (np && np.done && ch === 'q') PR.glowAt(ctx, x + 20, yF - 46, 18, 'rgba(160,255,140,0.25)');
      }
      if (ch === 'Y') drawTree(x + 20, yF, r, col);
      if (ch === 'M') {
        const top = PR.palm(ctx, x + 20, yF - 4, 64, col, gameTime, false), m = monkeys.get(key(r, col));
        const fed = m && m.fed;
        PR.monkey(ctx, top[0] + 2, top[1] + 22 + (fed ? 0 : Math.sin(gameTime * 2) * 1), gameTime, fed ? 1 : 0, player && player.x > col * TW + 20 ? 1 : -1, 0.95);
        if (!fed && player && Math.abs(player.x - (col * TW + 20)) < 90 && rowOf(player.y) === r) { // облачко «хочу гранат»
          const bx = top[0] + 18, by = top[1] + 4;
          ctx.fillStyle = 'rgba(255,248,231,0.92)'; roundRect(bx - 9, by - 9, 18, 16, 6); ctx.fill();
          ctx.beginPath(); ctx.moveTo(bx - 6, by + 6); ctx.lineTo(bx - 10, by + 11); ctx.lineTo(bx - 2, by + 6); ctx.fill();
          PR.fruit(ctx, bx, by - 1, 0);
        }
      }
      if (ch === 'e') { const el = elephants.find((q) => q.r === r && q.c === col); PR.elephant(ctx, x + 20, yF, gameTime, el ? el.face : 1, el ? el.seed : 0); }
      if (ch === 'C') { const cg = cages.get(key(r, col)); PR.cage(ctx, x + 20, yF, cg ? cg.kind : 'tulpar', gameTime, cg && cg.open); }
      if (ch === 'F') PR.fruit(ctx, x + 22, yF - 16, gameTime);
      if (ch === 'k') PR.keyItem(ctx, x + 20, yF - 18, gameTime);
      if (ch === 'o') PR.coin(ctx, x + 20, yF - 16, gameTime);
      if (ch === 'l') { const ln = lanterns.get(key(r, col)); PR.lantern(ctx, x + 20, yF - 3, ln && ln.lit, gameTime, theme.snow ? 'ice' : theme.out === 'steppe' ? 'hearth' : theme.out === 'bazaar' ? 'paper' : theme.out === 'crystal' ? 'crystal' : theme.dark ? 'candle' : 'forge'); }
      if (ch === 'T') drawFlame(x + 20, yTop + 24, col * 7 + r);
      if (ch === 'G') drawGate(x, yTop, gates.get(key(r, col)));
      if (ch === 'E') drawExit(x, yTop);
      if (ch === '^') drawSpikes(x, yF, spikes.get(key(r, col)));
      if (ch === 'b') drawPendulum(x + 20, yTop + 6, pendAngle(r, col));
      if (ch === 'v') drawCurtain(x + 20, yTop, yF, curtainState(r, col));
      if (ch === 'f') drawFire(x + 20, yF - 6, fireLevel(r, col), col);
      if (ch === 'h' || ch === 'H' || ch === 'x') drawPotion(x + 22, yF - 10, ch, col);
      if (ch === 's') drawSwordItem(x + 22, yF - 12);
      if (ch === 'w') drawScroll(x + 22, yF - 16, col);
      if (ch === 'Q') drawRune(x, yTop, runes.get(key(r, col)));
      if (ch === 'W') {
        ctx.fillStyle = 'rgba(255,250,220,0.55)';
        for (let i = 0; i < 7; i++) {
          const ph = (gameTime * 0.08 + hash(col, i)) % 1, dx = x + 14 + ph * 34 + Math.sin(gameTime + i * 2) * 3, dy = yTop + 34 + ph * 40;
          ctx.globalAlpha = Math.sin(ph * Math.PI) * 0.8; ctx.fillRect(dx, dy, 1.2, 1.2);
        }
        ctx.globalAlpha = 1;
      }
    }
  }
  // дерево по теме уровня: пальма (оазис, зверинец), ель (зимний сад), цветущее дерево (остальные)
  function drawTree(x, yF, r, col) {
    if (theme.out === 'winter') { PR.fir(ctx, x, yF - 4, 58, col, gameTime); return; }
    if (theme.out === 'crystal') { PR.crystalCluster(ctx, x, yF - 2, col, gameTime); return; }
    if (theme.out === 'steppe') { PR.yurt(ctx, x, yF - 2, col, gameTime); return; }
    if (theme.out === 'sky') { PR.skyTree(ctx, x, yF - 2, col, gameTime); return; }
    if (theme.out === 'bazaar') { PR.stall(ctx, x, yF - 2, col, gameTime); return; }
    if (theme.dark) { PR.candelabra(ctx, x, yF - 2, col, gameTime); return; }
    if (theme.out === 'jungle' || theme.out === 'river') { PR.jungleTree(ctx, x, yF - 2, theme.out === 'jungle' ? 72 : 60, col, gameTime); return; }
    if (theme.out === 'palace') { PR.cypress(ctx, x, yF - 2, 46 + hash(col, r) * 10, col); return; }
    if (theme.out) { PR.palm(ctx, x, yF - 4, 58 + hash(col, r) * 8, col, gameTime, false); return; }
    ctx.fillStyle = '#4a2e1a'; ctx.fillRect(x - 2.5, yF - 30, 5, 26);
    const cols = ['#ff5d8f', '#f9f871', '#7de2fc', '#c77dff'];
    for (let i = 0; i < 4; i++) { ctx.fillStyle = i % 2 ? '#1f6b5c' : '#2f8f7a'; ctx.beginPath(); ctx.arc(x - 9 + i * 6, yF - 38 - (i % 2) * 7, 10, 0, Math.PI * 2); ctx.fill(); }
    for (let i = 0; i < 8; i++) { ctx.fillStyle = cols[i % 4]; ctx.globalAlpha = 0.6 + 0.4 * Math.sin(gameTime * 2 + i); ctx.beginPath(); ctx.arc(x - 14 + hash(col, i) * 28, yF - 50 + hash(i, col) * 22, 1.8, 0, Math.PI * 2); ctx.fill(); }
    ctx.globalAlpha = 1;
  }
  function drawScroll(x, y, seed) {
    const b = Math.sin(gameTime * 2.5 + seed) * 2.5;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const gr = ctx.createRadialGradient(x, y + b, 0, x, y + b, 22);
    gr.addColorStop(0, 'rgba(255,230,150,0.55)'); gr.addColorStop(1, 'rgba(255,200,80,0)');
    ctx.fillStyle = gr; ctx.fillRect(x - 24, y - 24 + b, 48, 48); ctx.restore();
    ctx.fillStyle = '#f4e4bc'; ctx.fillRect(x - 9, y - 5 + b, 18, 10);
    ctx.fillStyle = '#d9c08a'; roundRect(x - 11, y - 7 + b, 4, 14, 2); ctx.fill(); roundRect(x + 7, y - 7 + b, 4, 14, 2); ctx.fill();
    ctx.fillStyle = '#e63946'; ctx.fillRect(x - 1.5, y - 5 + b, 3, 10);
    ctx.strokeStyle = 'rgba(90,42,6,0.6)'; ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.moveTo(x - 6, y - 2 + b); ctx.lineTo(x - 3, y - 2 + b); ctx.moveTo(x + 3, y + 1 + b); ctx.lineTo(x + 6, y + 1 + b); ctx.stroke();
  }
  function drawRune(x, yTop, ru) {
    const open = ru ? ru.open : 0, a = 1 - open, cx = x + 20, yF = yTop + TH - 7;
    // каменные столбы
    ctx.fillStyle = shade(theme.blockL, -0.05);
    ctx.fillRect(cx - 15, yTop + 6, 5, yF - yTop - 6); ctx.fillRect(cx + 10, yTop + 6, 5, yF - yTop - 6);
    ctx.fillStyle = theme.o2; ctx.fillRect(cx - 17, yTop + 4, 34, 4);
    if (a <= 0.01) return;
    ctx.save(); ctx.globalAlpha = a; ctx.globalCompositeOperation = 'lighter';
    const pulse = 0.6 + Math.sin(gameTime * 4 + x) * 0.25;
    const top = yTop + 8 + open * 60;
    for (let i = 0; i < 3; i++) {
      const bx = cx - 6 + i * 6;
      const gr = ctx.createLinearGradient(bx - 3, 0, bx + 3, 0);
      gr.addColorStop(0, 'rgba(46,196,182,0)'); gr.addColorStop(0.5, `rgba(125,226,252,${pulse})`); gr.addColorStop(1, 'rgba(46,196,182,0)');
      ctx.fillStyle = gr; ctx.fillRect(bx - 3, top, 6, yF - top);
    }
    ctx.restore();
    ctx.save(); ctx.globalAlpha = a;
    ctx.fillStyle = '#130828'; ctx.beginPath(); ctx.arc(cx, yTop + 40, 9, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#7de2fc'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(cx, yTop + 40, 9, 0, Math.PI * 2); ctx.stroke();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = 'bold 12px "Trebuchet MS", Roboto, sans-serif'; ctx.fillStyle = '#ffd23f'; ctx.fillText('?', cx, yTop + 40.5);
    ctx.restore();
  }
  function label(s, x, y, col) {
    ctx.font = 'bold 7px "Trebuchet MS", "Segoe UI", Roboto, sans-serif';
    const w = ctx.measureText(s).width + 6;
    ctx.fillStyle = 'rgba(10,5,20,0.75)'; roundRect(x - w / 2, y - 5.5, w, 11, 3); ctx.fill();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = col || '#fff4d6'; ctx.fillText(s, x, y + 0.5);
  }
  function drawFlame(x, y, seed) {
    const t = gameTime * 9 + seed;
    const fl = 1 + Math.sin(t) * 0.12 + Math.sin(t * 2.3) * 0.08;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const gr = ctx.createRadialGradient(x, y - 4, 0, x, y - 4, 60 * fl);
    gr.addColorStop(0, 'rgba(255,190,90,0.35)'); gr.addColorStop(1, 'rgba(255,120,40,0)');
    ctx.fillStyle = gr; ctx.fillRect(x - 64, y - 66, 128, 128);
    ctx.restore();
    ctx.fillStyle = '#ff5e1a';
    ctx.beginPath(); ctx.moveTo(x - 5, y); ctx.quadraticCurveTo(x - 6, y - 8 * fl, x + Math.sin(t * 1.7) * 2, y - 15 * fl); ctx.quadraticCurveTo(x + 6, y - 8 * fl, x + 5, y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.moveTo(x - 3, y); ctx.quadraticCurveTo(x - 3, y - 5 * fl, x + Math.sin(t * 2.1), y - 9 * fl); ctx.quadraticCurveTo(x + 3, y - 5 * fl, x + 3, y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fffbe6'; ctx.beginPath(); ctx.arc(x, y - 2, 1.6, 0, Math.PI * 2); ctx.fill();
  }
  function drawGate(x, yTop, g) {
    const open = g ? g.open : 0, th = theme;
    const top = yTop + 2, full = TH - 9, h = full * (1 - open) + 4;
    ctx.fillStyle = '#2a2a33'; ctx.fillRect(x + 12, top - 2, 16, 4);
    ctx.strokeStyle = '#8d93a6'; ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(x + 14 + i * 4, top); ctx.lineTo(x + 14 + i * 4, top + h); ctx.stroke(); }
    ctx.strokeStyle = '#5b6070'; ctx.lineWidth = 1.5;
    for (let y = top + 6; y < top + h - 2; y += 12) { ctx.beginPath(); ctx.moveTo(x + 12, y); ctx.lineTo(x + 28, y); ctx.stroke(); }
    ctx.fillStyle = th.o2;
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(x + 12.5 + i * 4, top + h); ctx.lineTo(x + 14 + i * 4, top + h + 4); ctx.lineTo(x + 15.5 + i * 4, top + h); ctx.fill(); }
  }
  function drawExit(x, yTop) {
    const th = theme, last = levelIdx === LEVELS.length - 1;
    const yF = yTop + TH - 7;
    if (last) {
      // Небесный колокол
      const glow = exitOpen;
      if (glow > 0) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const gr = ctx.createRadialGradient(x + 20, yTop + 40, 0, x + 20, yTop + 40, 50);
        gr.addColorStop(0, `rgba(255,220,120,${0.5 * glow})`); gr.addColorStop(1, 'rgba(255,200,80,0)');
        ctx.fillStyle = gr; ctx.fillRect(x - 30, yTop - 10, 100, 100); ctx.restore();
      }
      const sw = Math.sin(gameTime * 2) * (player.st === 'ring' ? 0.25 : 0.03);
      ctx.save(); ctx.translate(x + 20, yTop + 20); ctx.rotate(sw);
      ctx.strokeStyle = '#7a5a20'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(0, 0); ctx.stroke();
      const bg = ctx.createLinearGradient(-13, 0, 13, 0); bg.addColorStop(0, '#b8860b'); bg.addColorStop(0.45, '#ffe680'); bg.addColorStop(1, '#a0700a');
      ctx.fillStyle = bg;
      ctx.beginPath(); ctx.moveTo(-6, 0); ctx.quadraticCurveTo(-8, 8, -9, 18); ctx.quadraticCurveTo(-13, 26, -15, 28); ctx.lineTo(15, 28); ctx.quadraticCurveTo(13, 26, 9, 18); ctx.quadraticCurveTo(8, 8, 6, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = th.o1; ctx.fillRect(-12, 22, 24, 2);
      ctx.fillStyle = '#5a3a0a'; ctx.beginPath(); ctx.arc(Math.sin(gameTime * 3) * 2, 30, 3, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      if (exitOpen < 1) { // магическая печать до победы над колдуном
        ctx.strokeStyle = `rgba(199,125,255,${0.6 + Math.sin(gameTime * 4) * 0.3})`; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(x + 20, yTop + 40, 22, 0, Math.PI * 2); ctx.stroke();
      }
      return;
    }
    label(WD.exit[target], x + 20, yTop + 2, '#ffd23f');
    const h = (yF - (yTop + 28)) * (1 - exitOpen);
    if (exitOpen > 0) { // свет за дверью
      const gr = ctx.createLinearGradient(0, yTop + 20, 0, yF);
      gr.addColorStop(0, 'rgba(255,230,160,0.15)'); gr.addColorStop(1, 'rgba(255,200,100,0.45)');
      ctx.fillStyle = gr; ctx.fillRect(x + 7, yTop + 24, 26, yF - yTop - 24);
      // ступени наверх
      ctx.fillStyle = 'rgba(255,220,150,0.35)';
      for (let i = 0; i < 4; i++) ctx.fillRect(x + 9 + i * 3, yF - 6 - i * 9, 22 - i * 6, 3);
    }
    if (h > 1) {
      ctx.save();
      ctx.beginPath(); ctx.moveTo(x + 7, yF); ctx.lineTo(x + 7, yTop + 28); ctx.quadraticCurveTo(x + 20, yTop + 12, x + 33, yTop + 28); ctx.lineTo(x + 33, yF); ctx.closePath(); ctx.clip();
      const dy = yF - h - (yTop + 12) - 16;
      ctx.translate(0, -(yF - yTop - 28 - h) * 1);
      const gr = ctx.createLinearGradient(x + 7, 0, x + 33, 0); gr.addColorStop(0, '#8a5a12'); gr.addColorStop(0.5, '#e0a93a'); gr.addColorStop(1, '#7a4a0a');
      ctx.fillStyle = gr; ctx.fillRect(x + 7, yTop + 10, 26, yF - yTop - 10);
      ctx.strokeStyle = th.o1; ctx.lineWidth = 1.2;
      for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(x + 20, yTop + 34 + i * 12, 4, 0, Math.PI * 2); ctx.stroke(); }
      ctx.fillStyle = '#3a2208'; ctx.fillRect(x + 19.5, yTop + 12, 1, yF - yTop - 12);
      ctx.restore();
      void dy;
    }
  }
  function drawSpikes(x, yF, s) {
    const out = s ? s.out : 0;
    if (out <= 0.02) return;
    ctx.fillStyle = '#d8dde8';
    for (let i = 0; i < 4; i++) {
      const bx = x + 6 + i * 8, h = 16 * out;
      ctx.beginPath(); ctx.moveTo(bx, yF - 6); ctx.lineTo(bx + 2.5, yF - 6 - h); ctx.lineTo(bx + 5, yF - 6); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    for (let i = 0; i < 4; i++) ctx.fillRect(x + 8 + i * 8, yF - 6 - 14 * out, 0.8, 8 * out);
  }
  function drawPendulum(px, py, a) {
    const tx = px + Math.sin(a) * 58, ty = py + Math.cos(a) * 58;
    ctx.strokeStyle = '#4a4a55'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(tx, ty); ctx.stroke();
    ctx.fillStyle = theme.o2; ctx.beginPath(); ctx.arc(px, py, 3, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.translate(tx, ty); ctx.rotate(-a);
    const gr = ctx.createLinearGradient(-14, 0, 14, 0); gr.addColorStop(0, '#9aa2b5'); gr.addColorStop(0.5, '#f5f7ff'); gr.addColorStop(1, '#9aa2b5');
    ctx.fillStyle = gr;
    ctx.beginPath(); ctx.moveTo(-15, -3); ctx.quadraticCurveTo(0, 12, 15, -3); ctx.lineTo(10, -5); ctx.quadraticCurveTo(0, 3, -10, -5); ctx.closePath(); ctx.fill();
    ctx.restore();
    if (Math.abs(a) < 0.12 && Math.random() < 0.3) SND.play('blade');
  }
  function drawCurtain(cx, yTop, yF, st) {
    const th = theme, top = yTop + 8, bot = yF - 6;
    // излучатели: сверху и в полу
    for (const y of [top, bot]) { ctx.fillStyle = '#2a2238'; ctx.fillRect(cx - 9, y - 3, 18, 6); ctx.fillStyle = st ? th.o1 : shade(th.o1, -0.5); ctx.fillRect(cx - 5, y - 1, 10, 2); }
    if (st === 0) return;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    if (st === 0.5) { // предупреждение: тонкая мерцающая нить
      ctx.globalAlpha = 0.35 + 0.35 * Math.sin(gameTime * 40);
      ctx.fillStyle = th.o1; ctx.fillRect(cx - 1, top, 2, bot - top);
    } else {
      const w = 7 + Math.sin(gameTime * 30) * 1.5;
      const g = ctx.createLinearGradient(cx - w, 0, cx + w, 0);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.5, th.o1); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.9; ctx.fillStyle = g; ctx.fillRect(cx - w, top, w * 2, bot - top);
      ctx.fillStyle = '#ffffff'; ctx.globalAlpha = 0.8; ctx.fillRect(cx - 1, top, 2, bot - top);
      const gl = ctx.createRadialGradient(cx, (top + bot) / 2, 2, cx, (top + bot) / 2, 34);
      gl.addColorStop(0, hexA(th.o1, 0.35)); gl.addColorStop(1, hexA(th.o1, 0));
      ctx.globalAlpha = 1; ctx.fillStyle = gl; ctx.fillRect(cx - 34, top, 68, bot - top);
    }
    ctx.restore();
  }
  function drawFire(x, y, lvl, seed) {
    if (lvl <= 0) {
      if (Math.random() < 0.05) parts.push({ x: x + rand(-6, 6), y: y + curRoom.y * RH, vx: 0, vy: -20, life: 0.6, max: 0.6, col: 'rgba(120,120,120,0.5)', g: -10, size: 2 });
      return;
    }
    const h = 62 * lvl;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const gr = ctx.createRadialGradient(x, y - h / 2, 0, x, y - h / 2, 50);
    gr.addColorStop(0, `rgba(255,140,40,${0.45 * lvl})`); gr.addColorStop(1, 'rgba(255,80,0,0)');
    ctx.fillStyle = gr; ctx.fillRect(x - 50, y - h / 2 - 50, 100, 100);
    for (let i = 0; i < 3; i++) {
      const w = 12 - i * 3.5, t = gameTime * 12 + i * 2 + seed, hh = h * (1 - i * 0.18);
      ctx.fillStyle = ['rgba(255,80,20,0.85)', 'rgba(255,170,40,0.85)', 'rgba(255,245,200,0.9)'][i];
      ctx.beginPath(); ctx.moveTo(x - w, y);
      ctx.quadraticCurveTo(x - w * 1.2 + Math.sin(t) * 3, y - hh * 0.5, x + Math.sin(t * 1.3) * 4, y - hh);
      ctx.quadraticCurveTo(x + w * 1.2 + Math.cos(t) * 3, y - hh * 0.5, x + w, y); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    if (Math.random() < 0.4) parts.push({ x: x + rand(-6, 6), y: y - h * 0.6 + curRoom.y * RH, vx: rand(-20, 20), vy: rand(-80, -40), life: 0.5, max: 0.5, col: '#ffc94d', g: -30, size: 1.4, world: false });
    if (lvl > 0.95 && Math.random() < 0.02) SND.play('fire');
  }
  function drawPotion(x, y, ch, seed) {
    const big = ch === 'H', col = '#f6a440'; // все зелья одного цвета — различаются только надписью
    label(WD[ch === 'h' ? 'heal' : ch === 'H' ? 'life' : 'poison'][target], x, y - (big ? 30 : 25));
    const s = big ? 1.35 : 1;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const gr = ctx.createRadialGradient(x, y - 7 * s, 0, x, y - 7 * s, 18 * s);
    gr.addColorStop(0, col + '88'); gr.addColorStop(1, col + '00');
    ctx.fillStyle = gr; ctx.fillRect(x - 20, y - 30, 40, 40);
    ctx.restore();
    ctx.fillStyle = 'rgba(220,240,255,0.35)';
    ctx.beginPath(); ctx.arc(x, y - 5 * s, 5 * s, 0, Math.PI * 2); ctx.fill(); ctx.fillRect(x - 1.8 * s, y - 14 * s, 3.6 * s, 6 * s);
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y - 4.6 * s, 4.2 * s, 0, Math.PI); ctx.fill();
    ctx.fillRect(x - 4.2 * s, y - 5 * s, 8.4 * s, 1);
    ctx.fillStyle = '#8a5a2a'; ctx.fillRect(x - 2 * s, y - 16 * s, 4 * s, 2.5 * s);
    const bt = (gameTime * 1.5 + seed * 0.3) % 1;
    ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.beginPath(); ctx.arc(x - 1 + Math.sin(seed + gameTime * 3), y - 5 * s - bt * 10 * s, 0.9, 0, Math.PI * 2); ctx.fill();
  }
  function drawSwordItem(x, y) {
    ctx.strokeStyle = '#e9eef7'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x - 14, y + 1); ctx.lineTo(x + 12, y - 1); ctx.stroke();
    ctx.strokeStyle = '#ffcf40'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(x - 9, y - 3); ctx.lineTo(x - 9, y + 5); ctx.stroke();
    ctx.strokeStyle = '#7a4a1a'; ctx.beginPath(); ctx.moveTo(x - 9, y + 1); ctx.lineTo(x - 15, y + 1.5); ctx.stroke();
    const tw = (gameTime * 0.8) % 1;
    if (tw < 0.25) {
      const sx = x - 8 + tw * 80, a = Math.sin(tw / 0.25 * Math.PI);
      ctx.fillStyle = `rgba(255,255,255,${a})`;
      ctx.beginPath(); ctx.moveTo(sx, y - 6 * a); ctx.lineTo(sx + 1, y); ctx.lineTo(sx, y + 6 * a); ctx.lineTo(sx - 1, y); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(sx - 5 * a, y); ctx.lineTo(sx, y - 1); ctx.lineTo(sx + 5 * a, y); ctx.lineTo(sx, y + 1); ctx.closePath(); ctx.fill();
    }
  }

  function renderGame() {
    const rx = curRoom.x, ry = curRoom.y;
    if (!roomCache || cacheKey !== rx + ',' + ry) buildRoomCache();
    ctx.setTransform(K, 0, 0, K, 0, 0);
    ctx.fillStyle = '#05030a'; ctx.fillRect(0, 0, VW, H);
    drawSideBorders();
    let sx = 0, sy = 0;
    if (shake > 0) { sx = rand(-2, 2) * Math.min(1, shake * 5); sy = rand(-2, 2) * Math.min(1, shake * 5); }
    ctx.save();
    ctx.translate(OX + sx, sy);
    ctx.beginPath(); ctx.rect(0, 0, RW, RH); ctx.clip();
    ctx.drawImage(roomCache, 0, 0, RW, RH);
    drawRoomDynamic(rx, ry);
    // мировые координаты → экран
    ctx.save();
    ctx.translate(-rx * RW, -ry * RH);
    for (const d of debris) {
      ctx.save(); ctx.translate(d.x, d.y - 4); ctx.rotate(Math.sin(d.rot) * 0.2);
      ctx.fillStyle = theme.top; ctx.fillRect(-18, -4, 36, 6); ctx.fillStyle = theme.front; ctx.fillRect(-18, 2, 36, 4);
      ctx.restore();
    }
    drawGuide();
    for (const g of guards) drawEntity(g);
    if (pet && pet.kind === 'monkey') PR.monkey(ctx, pet.x, pet.y - 16 - pet.hop, gameTime, 1, pet.face, 0.7);
    drawEntity(player);
    if (pet && pet.kind === 'eagle') PR.eagle(ctx, pet.x, pet.y, gameTime, pet.face);
    if (pet && pet.kind === 'parrot') PR.parrot(ctx, pet.x, pet.y, gameTime, pet.face, 0.8, true, 0);
    for (const cb of crabs) {
      if (!cb.alive && cb.dying > 1.2) continue;
      if (Math.floor(cb.x / RW) !== rx || Math.floor((cb.y - 30) / RH) !== ry) continue;
      ctx.save(); if (!cb.alive) { ctx.globalAlpha = Math.max(0, 1 - cb.dying); ctx.translate(cb.x, cb.y - 4); ctx.scale(1, -1); ctx.translate(-cb.x, -cb.y + 4); }
      PR.crab(ctx, cb.x, cb.y, gameTime, cb.face, cb.alive ? cb.ph : 0, 1.1); ctx.restore();
    }
    const inRoom = (x, y) => Math.floor(x / RW) === rx && Math.floor((y - 1) / RH) === ry;
    for (const h of horses) if (inRoom(h.x, h.y)) PR.horse(ctx, h.x, h.y, gameTime, h.face, h.st, h.ph, h.coat);
    for (const b of bats) { if (b.dying > 1) continue; if (!inRoom(b.x, b.y)) continue; ctx.save(); if (!b.alive) ctx.globalAlpha = Math.max(0, 1 - b.dying); PR.bat(ctx, b.x, b.y, gameTime, b.face, b.ph, 1.1); ctx.restore(); }
    if (!theme.dark) drawGhosts(rx, ry);
    for (const fw of fireworks) PR.firework(ctx, rx * RW + fw.x, ry * RH + fw.y, fw.t, fw.col);
    for (const f of freed) { // освобождённый зверь: крылатые взлетают, остальные убегают
      const fly = f.kind === 'tulpar' || f.kind === 'samruk', k = f.t;
      const fx = f.x + f.dir * k * (fly ? 50 : 110), fy = f.y - (fly ? k * k * 22 + k * 20 : Math.abs(Math.sin(k * 8)) * 6);
      ctx.globalAlpha = clamp(3.6 - k, 0, 1); PR.creature(ctx, f.kind, fx, fy, 1, gameTime, f.dir); ctx.globalAlpha = 1;
      if (Math.random() < 0.5) parts.push({ x: fx + rand(-10, 10), y: fy - rand(5, 30), vx: 0, vy: rand(-10, 10), life: 0.6, max: 0.6, col: '#fff3b0', g: 0, size: 1.6 });
    }
    drawContextIcon();
    for (const p of parts) {
      ctx.globalAlpha = clamp(p.life / p.max, 0, 1);
      ctx.fillStyle = p.col; ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;
    ctx.restore();
    if (theme.dark) drawDarkness(rx, ry);
    // снег в зимнем саду
    if (flakes.length) { ctx.fillStyle = 'rgba(255,255,255,0.85)'; for (const f of flakes) { ctx.globalAlpha = 0.5 + f.s * 0.25; ctx.beginPath(); ctx.arc(f.x, f.y, f.s, 0, Math.PI * 2); ctx.fill(); } ctx.globalAlpha = 1; }
    // виньетка
    const vg = ctx.createRadialGradient(RW / 2, RH / 2, RH * 0.35, RW / 2, RH / 2, RW * 0.62);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.45)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, RW, RH);
    if (flash > 0) { ctx.fillStyle = `rgba(255,40,40,${flash * 1.4})`; ctx.fillRect(0, 0, RW, RH); }
    if (flash < 0) { ctx.fillStyle = `rgba(255,255,220,${-flash * 0.6})`; ctx.fillRect(0, 0, RW, RH); }
    // кино тех лет: смерть — сепия и зерно старой плёнки; вход и выход — ирисовая шторка
    if (fxMode !== 'off') {
      if (player.st === 'dead') PR.film(ctx, RW, RH, gameTime, clamp(deathTimer, 0, 1), clamp(deathTimer * 0.8, 0, 1));
      const hx = player.x - rx * RW, hy = player.y - ry * RH - 40;
      if (irisT < 0.9) PR.iris(ctx, RW, RH, hx, hy, irisT / 0.9);
      else if (player.st === 'exit') PR.iris(ctx, RW, RH, hx, hy, 1 - clamp((player.exitK || 0) * 1.05, 0, 1));
    }
    if (slowmo > 0) { ctx.fillStyle = 'rgba(0,0,0,0.85)'; ctx.fillRect(0, 0, RW, 14); ctx.fillRect(0, RH - 14, RW, 14); }
    ctx.restore();
    drawHUD();
    drawHintBox();
    if (touchUI) drawControls();
    if (banner) drawBanner();
    if (gameOverState) drawGameOver();
    if (overlay) renderOverlay();
    if (paused) drawPause();
  }
  function drawGhosts(rx, ry) {
    for (const g of ghosts) {
      if (g.dying > 1.2) continue;
      if (Math.floor(g.x / RW) !== rx || Math.floor((g.y + 39) / RH) !== ry) continue;
      PR.ghost(ctx, g.x, g.y, gameTime, g.alive ? g.a : Math.max(0, 1 - g.dying), g.face, g.ph);
    }
  }
  // Замок теней: тьма, в которой видно только то, что освещено
  function drawDarkness(rx, ry) {
    const w = Math.round(RW * K), h = Math.round(RH * K);
    if (!darkCv || darkCv.width !== w || darkCv.height !== h) { darkCv = document.createElement('canvas'); darkCv.width = w; darkCv.height = h; }
    const g = darkCv.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, w, h);
    g.setTransform(K, 0, 0, K, 0, 0);
    g.fillStyle = 'rgba(4,3,12,0.9)'; g.fillRect(0, 0, RW, RH);
    g.globalCompositeOperation = 'destination-out';
    const light = (x, y, r, a) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(0,0,0,${a})`); gr.addColorStop(0.6, `rgba(0,0,0,${a * 0.75})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); };
    const ox = rx * RW, oy = ry * RH, lit = [...lanterns.values()].filter((l) => l.lit).length;
    light(player.x - ox, player.y - oy - 36, 92 + lit * 6, 1);
    for (let rr = 0; rr < 3; rr++) for (let cc = -1; cc <= 12; cc++) {
      const r = ry * 3 + rr, c = rx * 12 + cc, ch = cellAt(r, c), x = cc * TW + 20, y = rr * TH;
      if (ch === 'T') light(x, y + 26, 52 + Math.sin(gameTime * 9 + c) * 3, 0.85);
      else if (ch === 'Y') light(x, y + 38, 58 + Math.sin(gameTime * 7 + c) * 3, 0.85);
      else if (ch === 'E' && exitOpen > 0) light(x, y + 46, 40 + exitOpen * 30, 0.8);
      else if (ch === 'l') { const ln = lanterns.get(key(r, c)); if (ln && ln.lit) light(x, y + 44, 130, 1); else light(x, y + 50, 16, 0.5); }
      else if ('wohHsPpQ'.includes(ch)) light(x, y + 62, 14, 0.6);
    }
    ctx.drawImage(darkCv, 0, 0, RW, RH);
    // призраки светятся сами — их видно и в темноте
    ctx.save(); ctx.translate(-rx * RW, -ry * RH); drawGhosts(rx, ry); drawGuide(); ctx.restore();
  }
  function drawEntity(e) {
    const r = roomOf(e);
    if (Math.abs(r.x - curRoom.x) > 1 || Math.abs(r.y - curRoom.y) > 0 && !(e.hero)) return;
    if (e.hero) {
      if (e.inv > 0 && e.st !== 'dead' && Math.floor(e.inv * 20) % 2 === 0) return;
      const fight = ['fight', 'fstep', 'strike', 'parry', 'blocked', 'fhurt'].includes(e.st);
      const alpha = e.st === 'exit' ? 1 - (e.exitK || 0) : undefined;
      drawFigure(e.x, e.y - 5, e.face, e.pose, heroPal(), { sword: fight && e.sword, sheath: e.sword && !fight, swipe: e.swipe > 0 ? e.swipe * 0.6 : 0, alpha, trail: trailCols() });
    } else {
      const alpha = e.alive ? 1 : Math.max(0.35, 1 - e.dying * 0.3);
      if (e.boss && e.alive) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const gr = ctx.createRadialGradient(e.x, e.y - 34, 0, e.x, e.y - 34, 46);
        gr.addColorStop(0, `rgba(157,78,221,${0.35 + Math.sin(gameTime * 5) * 0.1})`); gr.addColorStop(1, 'rgba(157,78,221,0)');
        ctx.fillStyle = gr; ctx.fillRect(e.x - 50, e.y - 84, 100, 100); ctx.restore();
      }
      drawFigure(e.x, e.y - 5, e.face, e.pose, e.pal, { sword: e.alive, swipe: e.swipe > 0 ? e.swipe * 0.6 : 0, alpha });
      if (e.bubble && e.alive) {
        ctx.font = 'bold 10px "Trebuchet MS", "Segoe UI", Roboto, sans-serif';
        const w = ctx.measureText(e.bubble.text).width + 12, bx = e.x, by = e.y - 90;
        ctx.fillStyle = '#fff8e7'; roundRect(bx - w / 2, by - 9, w, 18, 8); ctx.fill();
        ctx.beginPath(); ctx.moveTo(bx - 4, by + 8); ctx.lineTo(bx + 2, by + 15); ctx.lineTo(bx + 4, by + 8); ctx.fill();
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#7a1020'; ctx.fillText(e.bubble.text, bx, by + 0.5);
      }
    }
  }
  function trailCols() { const t = TRAILS[equip.trail]; if (!t || !t.cols) return null; if (equip.trail !== 'rainbow') return t.cols; const k = Math.floor(gameTime * 8); return t.cols.map((_, i) => t.cols[(i + k) % t.cols.length]); }
  function drawSideBorders() {
    if (OX <= 0) return;
    const th = theme;
    for (const side of [0, OX + RW]) {
      const gr = ctx.createLinearGradient(side, 0, side + OX, 0);
      gr.addColorStop(0, shade(th.bg, -0.12)); gr.addColorStop(1, shade(th.bg, -0.05));
      ctx.fillStyle = gr; ctx.fillRect(side, 0, OX, H);
      ctx.strokeStyle = th.o2; ctx.globalAlpha = 0.25; ctx.lineWidth = 1;
      for (let y = 10; y < H; y += 26) {
        const cx = side + OX / 2;
        ctx.beginPath(); ctx.moveTo(cx, y); ctx.lineTo(cx + 8, y + 9); ctx.lineTo(cx, y + 18); ctx.lineTo(cx - 8, y + 9); ctx.closePath(); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
  }
  function gem(x, y, s, fill, col) {
    ctx.beginPath(); ctx.moveTo(x, y - s); ctx.lineTo(x + s * 0.75, y); ctx.lineTo(x, y + s); ctx.lineTo(x - s * 0.75, y); ctx.closePath();
    if (fill) { ctx.fillStyle = col; ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fillRect(x - 1, y - s * 0.6, 1.5, s * 0.5); }
    else { ctx.strokeStyle = col; ctx.lineWidth = 1; ctx.stroke(); }
  }
  function drawHUD() {
    const y0 = RH;
    const gr = ctx.createLinearGradient(0, y0, 0, H); gr.addColorStop(0, '#120a1e'); gr.addColorStop(1, '#05030a');
    ctx.fillStyle = gr; ctx.fillRect(0, y0, VW, H - y0);
    ctx.fillStyle = theme.o2; ctx.fillRect(0, y0, VW, 1);
    const hx = OX + 12, hy = y0 + 15;
    for (let i = 0; i < player.maxHp; i++) gem(hx + i * 13, hy, 6, i < player.hp, i < player.hp ? '#ff3355' : '#7a2a3a');
    if (player.hp === 1 && Math.sin(gameTime * 10) > 0) gem(hx, hy, 7, true, '#ffffff');
    const tg = player.target && player.target.alive ? player.target : guards.find((g) => g.alive && g.alert);
    if (tg) for (let i = 0; i < tg.maxHp; i++) gem(OX + RW - 12 - i * 13, hy, 6, i < tg.hp, tg.boss ? '#c77dff' : theme.guard);
    else { PR.coin(ctx, OX + RW - 46, hy, gameTime * 0.5); text(String(wallet), OX + RW - 38, hy + 0.5, 10, '#ffe08a', true, 'left'); }
    // задание уровня: значок и прогресс
    if (task) {
      const [n, tot] = taskProgress(), tx = hx + player.maxHp * 13 + 8;
      drawTaskIcon(task.type, tx + 6, hy);
      text(task.complete ? '✓' : `${n}/${tot}`, tx + 19, hy + 0.5, 10, task.complete ? '#7dffb3' : '#fff4d6', true, 'left');
      let ix = tx + 50;
      if (player.fruit > 0) { PR.fruit(ctx, ix, hy, 0); text('×' + player.fruit, ix + 6, hy + 0.5, 9, '#ffb3b3', true, 'left'); ix += 26; }
      if (player.keys > 0) { PR.keyItem(ctx, ix, hy - 2, 0); text('×' + player.keys, ix + 9, hy + 0.5, 9, '#ffe08a', true, 'left'); }
      if (task.type === 'treasure' && player.maps > 0 && !(chestObj && chestObj.open)) { PR.mapPiece(ctx, ix + 4, hy, 0, 0); text(`${player.maps}/${mapTotal}`, ix + 14, hy + 0.5, 9, '#ffe9a8', true, 'left'); }
      ctx.textAlign = 'center';
    }
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (msg) { text(msg.text, OX + RW / 2, hy, 12, '#fff4d6', true); }
    else {
      const m = Math.floor(timeLeft / 60), s = Math.floor(timeLeft % 60);
      const words = `${tr('words')} ${foundWords}/8`;
      const nm = player.maxHp > 5 ? '' : `${tr('levelNames')[levelIdx]} · `, cxh = OX + RW * 0.57;
      if (timed) text(`${nm}${words} · ${m}:${String(s).padStart(2, '0')}`, cxh, hy, 10.5, timeLeft < 60 ? '#ff8a8a' : '#c9b8e8', false);
      else text(`${nm}${words}`, cxh, hy, 10.5, '#c9b8e8', false);
    }
  }
  function drawTaskIcon(type, x, y) {
    ctx.save();
    if (type === 'coins') PR.coin(ctx, x, y, 0);
    else if (type === 'fruit') PR.fruit(ctx, x, y, 0);
    else if (type === 'cages') PR.keyItem(ctx, x, y - 2, 0);
    else if (type === 'parrots') PR.parrot(ctx, x, y + 1, 0, 1, 0.55, false, 0);
    else if (type === 'pearls') { PR.glowAt(ctx, x, y, 8, 'rgba(255,240,255,0.5)'); ctx.fillStyle = '#fdf6ff'; ctx.beginPath(); ctx.arc(x, y, 3.6, 0, Math.PI * 2); ctx.fill(); }
    else if (type === 'treasure') { ctx.translate(x, y + 5); ctx.scale(0.42, 0.42); PR.chest(ctx, 0, 0, 0, false); }
    else if (type === 'musicians') { ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.ellipse(x - 1, y + 3, 3, 2.2, -0.4, 0, Math.PI * 2); ctx.fill(); ctx.fillRect(x + 1.2, y - 5, 1.3, 8); ctx.fillRect(x + 1.2, y - 5, 4, 1.5); }
    else if (type === 'lanterns') { ctx.fillStyle = '#ffb347'; ctx.beginPath(); ctx.ellipse(x, y, 3, 5, 0, 0, Math.PI * 2); ctx.fill(); PR.glowAt(ctx, x, y, 10, 'rgba(255,180,80,0.5)'); }
    else if (type === 'crystals') PR.gemShape(ctx, x, y + 3, 4, '#b388ff');
    else if (type === 'stars') { ctx.translate(x, y + 20); PR.starPiece(ctx, 0, 0, 0, 0); }
    else if (type === 'horses') { ctx.translate(x, y + 7); ctx.scale(0.4, 0.4); PR.horse(ctx, 0, 0, 0, 1, 'tamed', 0); }
    else if (type === 'ghosts') { ctx.translate(x, y + 4); ctx.scale(0.5, 0.5); PR.ghost(ctx, 0, 0, gameTime, 1, 1, 0); }
    else if (type === 'merchants') { ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#9b1d2e'; ctx.fillRect(x - 1, y - 3, 2, 6); ctx.fillRect(x - 3, y - 1, 6, 2); }
    else if (type === 'guards') { ctx.strokeStyle = '#e9eef7'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(x - 5, y + 5); ctx.lineTo(x + 5, y - 5); ctx.stroke(); ctx.strokeStyle = '#ffcf40'; ctx.beginPath(); ctx.moveTo(x - 5, y + 1); ctx.lineTo(x - 1, y + 5); ctx.stroke(); }
    else { ctx.fillStyle = '#f4e4bc'; ctx.fillRect(x - 5, y - 4, 10, 8); ctx.fillStyle = '#d9c08a'; ctx.fillRect(x - 6, y - 5, 2, 10); ctx.fillRect(x + 4, y - 5, 2, 10); }
    ctx.restore();
  }
  // текст, ужатый по ширине: возвращает итоговую ширину
  function fitSize(s, size, maxW) { ctx.font = `bold ${size}px "Trebuchet MS", "Segoe UI", Roboto, sans-serif`; const w = ctx.measureText(s).width; return w > maxW ? Math.max(7, size * maxW / w) : size; }
  function fitText(s, x, y, size, col, bold, maxW) { const sz = fitSize(s, size, maxW); text(s, x, y, sz, col, bold); ctx.font = `${bold ? 'bold ' : ''}${sz}px "Trebuchet MS", "Segoe UI", Roboto, sans-serif`; return ctx.measureText(s).width; }
  function text(s, x, y, size, col, bold, align) {
    ctx.font = `${bold ? 'bold ' : ''}${size}px "Trebuchet MS", "Segoe UI", Roboto, sans-serif`;
    if (align) ctx.textAlign = align;
    ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillText(s, x + 1, y + 1);
    ctx.fillStyle = col; ctx.fillText(s, x, y);
  }
  function drawControls() {
    ctx.save();
    const pd = CTRL.pad;
    ctx.globalAlpha = 0.22; ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(pd.x, pd.y, pd.r, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 0.55;
    const arrow = (dx, dy, on) => {
      ctx.fillStyle = on ? '#ffd23f' : '#ffffff';
      ctx.save(); ctx.translate(pd.x + dx * 36, pd.y + dy * 36); ctx.rotate(Math.atan2(dy, dx));
      ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(-6, -9); ctx.lineTo(-6, 9); ctx.closePath(); ctx.fill(); ctx.restore();
    };
    arrow(-1, 0, keys.left); arrow(1, 0, keys.right); arrow(0, -1, keys.up); arrow(0, 1, keys.down);
    const btn = (c, label, on, col) => {
      ctx.globalAlpha = on ? 0.6 : 0.3; ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 0.9; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      text(label, c.x, c.y, label.length > 4 ? 7.5 : 9, '#ffffff', true);
    };
    btn(CTRL.a, tr('btnSword'), keys.a, '#e63946');
    btn(CTRL.b, tr('btnJump'), keys.b, '#1d9bf0');
    btn(CTRL.walk, tr('btnWalk'), walkToggle, walkToggle ? '#2ec4b6' : '#666');
    ctx.globalAlpha = 0.5; ctx.fillStyle = '#fff';
    ctx.fillRect(CTRL.pause.x - 5, CTRL.pause.y - 6, 3.5, 12); ctx.fillRect(CTRL.pause.x + 1.5, CTRL.pause.y - 6, 3.5, 12);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; text('?', CTRL.hint.x, CTRL.hint.y + 0.5, 13, '#ffd23f', true);
    ctx.restore();
  }
  // ── окно наставника (оригинальный персонаж: старый толмач в калпаке) ──
  function drawMentorFace(x, y, s) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    const g = ctx.createRadialGradient(0, -3, 2, 0, 0, 16); g.addColorStop(0, '#2ec4b6'); g.addColorStop(1, '#0b4f57');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.save(); ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = '#1d6fb8'; ctx.fillRect(-14, 9, 28, 8);
    ctx.fillStyle = '#e2b48a'; ctx.beginPath(); ctx.ellipse(0, 1, 6.5, 7.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f5f1e6'; ctx.beginPath(); ctx.moveTo(-6, 2); ctx.quadraticCurveTo(0, 18, 6, 2); ctx.quadraticCurveTo(0, 7, -6, 2); ctx.fill();
    ctx.fillRect(-4, 3, 8, 1.6);
    ctx.fillStyle = '#f7f3ea'; ctx.beginPath(); ctx.moveTo(-8, -4); ctx.lineTo(-4, -16); ctx.lineTo(4, -16); ctx.lineTo(8, -4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#1b1b2b'; ctx.fillRect(-8.5, -5.5, 17, 2.6);
    ctx.fillStyle = '#3a2416'; ctx.fillRect(-3.6, -1.5, 1.8, 1.4); ctx.fillRect(1.8, -1.5, 1.8, 1.4);
    ctx.restore(); ctx.restore();
  }
  function wrapText(str, maxW, size) {
    ctx.font = `bold ${size}px "Trebuchet MS", "Segoe UI", Roboto, sans-serif`;
    const words = str.split(' '), lines = []; let cur = '';
    for (const w of words) { const t = cur ? cur + ' ' + w : w; if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }
    if (cur) lines.push(cur); return lines;
  }
  function drawHintBox() {
    if (!hint || hint.t < 0 || overlay) return;
    const a = clamp(Math.min(hint.t * 4, (hint.dur - hint.t) * 2), 0, 1);
    const lines = wrapText(hint.text, RW - 120, 10).slice(0, 3);
    let tw = 0; for (const l of lines) tw = Math.max(tw, ctx.measureText(l).width);
    const w = Math.min(RW - 24, tw + 62), h = 20 + lines.length * 13, x = OX + RW / 2 - w / 2, y = 6 - (1 - a) * 10;
    ctx.save(); ctx.globalAlpha = a;
    const bg = ctx.createLinearGradient(0, y, 0, y + h); bg.addColorStop(0, 'rgba(36,18,70,0.93)'); bg.addColorStop(1, 'rgba(16,8,34,0.93)');
    ctx.fillStyle = bg; roundRect(x, y, w, h, 9); ctx.fill();
    ctx.strokeStyle = 'rgba(255,210,63,0.8)'; ctx.lineWidth = 1.2; ctx.stroke();
    drawMentorFace(x + 22, y + h / 2, 0.95);
    ctx.textBaseline = 'middle';
    text(I18N[lang].mentor + ':', x + 44, y + 10, 8, '#7de2fc', true, 'left');
    lines.forEach((l, i) => text(l, x + 44, y + 23 + i * 13, 10, '#fff4d6', true, 'left'));
    ctx.restore(); ctx.textAlign = 'center';
  }
  // ── стрелка к цели (мировые координаты) ──
  function drawGuide() {
    let gp = null;
    if (gateGuide) gp = { r: gateGuide.r, c: gateGuide.c, goal: true };
    else if (guideT > 0 || exitGuide) gp = guidePoint();
    if (!gp) return;
    const x = gp.c * TW + 20, yF = (gp.r + 1) * TH, bob = Math.sin(gameTime * 6) * 3;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const gl = ctx.createRadialGradient(x, yF - 30, 0, x, yF - 30, 34);
    gl.addColorStop(0, 'rgba(255,214,90,0.4)'); gl.addColorStop(1, 'rgba(255,214,90,0)');
    ctx.fillStyle = gl; ctx.fillRect(x - 40, yF - 70, 80, 80);
    ctx.globalCompositeOperation = 'source-over';
    const chevron = (cx, cy, ang) => {
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang);
      ctx.fillStyle = '#ffd23f'; ctx.strokeStyle = '#4a2a00'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(11, 0); ctx.lineTo(-3, -10); ctx.lineTo(-3, -4); ctx.lineTo(-12, -4); ctx.lineTo(-12, 4); ctx.lineTo(-3, 4); ctx.lineTo(-3, 10); ctx.closePath();
      ctx.fill(); ctx.stroke(); ctx.restore();
    };
    if (gp.goal) chevron(x, yF - 72 + bob, Math.PI / 2);
    else if (!gp.dir && gp.down) chevron(x, yF - 30 + bob, Math.PI / 2);
    else if (!gp.dir && gp.up) chevron(x, yF - 60 - bob, -Math.PI / 2);
    else chevron(x + gp.dir * (6 + bob), yF - 40, gp.dir < 0 ? Math.PI : 0);
    ctx.restore();
  }
  // ── значок действия над героем ──
  function drawContextIcon() {
    if (overlay || !onGround(player) || player.st === 'dead') return;
    const r = rowOf(player.y), c = colOf(player.x), ch = cellAt(r, c);
    let icon = null;
    if ('hHx'.includes(ch) && Math.abs(player.x - (c * TW + 20)) < 16) icon = '▼';
    else if (exitOpen >= 1 && exitCells.some(([er, ec]) => er === r && Math.abs(player.x - (ec * TW + 20)) < 28)) icon = '▲';
    if (!icon) return;
    const x = player.x, y = player.y - 92 + Math.sin(gameTime * 5) * 2;
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; text(icon, x, y + 0.5, 10, '#ffd23f', true);
  }
  function drawBanner() {
    const a = clamp(Math.min(banner.t, 3.2 - banner.t) * 2, 0, 1);
    ctx.save(); ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(5,3,10,0.6)'; ctx.fillRect(OX + 80, 74, RW - 160, 56);
    ctx.fillStyle = theme.o2; ctx.fillRect(OX + 80, 74, RW - 160, 1); ctx.fillRect(OX + 80, 129, RW - 160, 1);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    text(banner.text, OX + RW / 2, 92, 13, theme.o1, true);
    text(banner.sub, OX + RW / 2, 112, 18, '#ffe9a8', true);
    ctx.restore();
  }


  // ───────────────────────── Обучение: карточки, вопросы, экзамен ─────────────────────────
  let voiceWarned = false, toast = null, lastAsked = null;
  function say(id) {
    const ok = LRN.speak(WD[id][target], target);
    if (!ok && !voiceWarned) { voiceWarned = true; toast = { text: tr('noVoice'), t: 3.5 }; }
  }
  function phraseText(id, l) { const p = LRN.phraseById(id); return p ? p[l] : ''; }
  function sayQ(q) {
    if (!q) return;
    if (q.phrase) { const ok = LRN.speak(phraseText(q.id, target), target); if (!ok && !voiceWarned) { voiceWarned = true; toast = { text: tr('noVoice'), t: 3.5 }; } }
    else say(q.id);
  }
  function levelPool() {
    const lw = LRN.LEVEL_WORDS[levelIdx], seen = LRN.seenIds(target);
    const p = lw.filter((id) => seen.includes(id));
    return p.length ? p : lw;
  }
  function newQ(pool, phrases) {
    const ph = phrases ? LRN.unlockedPhrases(target) : [];
    const q = ph.length >= 3 && Math.random() < 0.3 ? LRN.makePhraseQuestion(target, lang, ph, lastAsked) : LRN.makeQuestion(target, lang, pool, lastAsked);
    lastAsked = q.id;
    if (q.dir === 'fromTarget') setTimeout(() => sayQ(q), 250);
    return q;
  }
  // «Собери фразу»: слова изучаемого языка перемешаны, нажимать по порядку
  function openBuild(lvl) {
    const list = LRN.PHRASES[lvl]; if (!list) return;
    const built = store.get('built', {});
    let i = list.findIndex((_, k) => !built[target + LRN.phraseId(lvl, k)]); if (i < 0) i = Math.floor(Math.random() * list.length);
    const ph = list[i], words = ph[target].split(' ');
    let toks = words.map((w, k) => ({ w, k, used: false }));
    for (let n = 0; n < 6; n++) { toks = toks.sort(() => Math.random() - 0.5); if (toks.some((t, k) => t.k !== k) || toks.length < 2) break; }
    overlay = { type: 'build', id: LRN.phraseId(lvl, i), ph, toks, pos: 0, sel: 0, t: 0, wrongT: 0, done: false, mistakes: 0 };
    SND.play('hint');
  }
  function buildPick(i) {
    const ov = overlay; if (!ov || ov.type !== 'build' || ov.done) return;
    const tk = ov.toks[i]; if (!tk || tk.used) return;
    const want = ov.ph[target].split(' ')[ov.pos];
    if (tk.w === want) {
      tk.used = true; ov.pos++; SND.play('select');
      if (ov.pos >= ov.toks.length) {
        ov.done = true; ov.t = 0; SND.play('correct');
        const built = store.get('built', {}), k = target + ov.id;
        ov.reward = built[k] ? 0 : 15; built[k] = 1; store.set('built', built); if (ov.reward) addCoins(ov.reward);
        LRN.markAnswer(target, ov.id, ov.mistakes === 0);
        setTimeout(() => sayQ({ phrase: true, id: ov.id }), 200);
      }
      const nx = ov.toks.findIndex((t) => !t.used); ov.sel = Math.max(0, nx);
    } else { ov.wrongT = 0.45; ov.mistakes++; SND.play('wrong'); }
  }
  function openCard(id) { LRN.markSeen(target, id); overlay = { type: 'card', id, t: 0 }; say(id); }
  function openQuiz(kind, extra) {
    overlay = Object.assign({ type: 'quiz', kind, sel: 0, res: null, t: 0, n: 0, correct: 0, total: 0, limit: kind === 'boss' ? 10 : 0 }, extra || {});
    overlay.q = newQ(kind === 'train' ? overlay.pool : levelPool(), kind === 'train');
  }
  function openReview(done) { openQuiz('review', { total: 4, done, pool: LRN.LEVEL_WORDS[levelIdx] }); overlay.q = newQ(overlay.pool); }
  function openTraining() {
    scene = 'train';
    const pool = LRN.seenIds(target);
    if (pool.length < 3) { overlay = { type: 'info', text: tr('needMoreWords'), t: 0 }; return; }
    openQuiz('train', { pool });
  }
  function answer(i) {
    const ov = overlay;
    if (!ov || ov.type !== 'quiz' || ov.res) return;
    const ok = i === ov.q.answer;
    LRN.markAnswer(target, ov.q.id, ok);
    ov.res = { ok, picked: i, t: 0 };
    SND.play(ok ? 'correct' : 'wrong');
    setTimeout(() => sayQ(ov.q), 150);
  }
  function resolveQuiz(ov) {
    const ok = ov.res.ok;
    if (ov.kind === 'rune') {
      overlay = null;
      if (ok) { ov.rune.solved = true; SND.play('gate'); showMsg(tr('correct'), 1.5); mentor('rune', null, { delay: 0.4, dur: 3, guide: 5 }); if (timed) timeLeft += 10; spark(ov.rune.c * TW + 20, player.y - 40, 20, '#7de2fc', 90, 0.8, 0); }
      else { player.hp = Math.max(1, player.hp - 1); flash = 0.25; SND.play('hurt'); player.quizCd = 1.2; moveX(player, -player.face * 16); }
      return;
    }
    if (ov.kind === 'npc') {
      overlay = null;
      const np = ov.npc;
      if (ok) {
        np.done = true; np.talk = 2.5; addCoins(10); if (timed) timeLeft += 10;
        SND.play(np.type === 'parrot' ? 'parrot' : np.type === 'merchant' ? 'buy' : np.kind === 'kobyz' ? 'kobyzRiff' : np.kind === 'sybyzgy' ? 'sybyzgy' : 'dombra');
        spark(np.c * TW + 20, (np.r + 1) * TH - 50, 22, np.type === 'parrot' ? '#9be564' : '#ffd23f', 90, 0.9, 0);
        showMsg(tr(np.type === 'parrot' ? 'parrotThanks' : np.type === 'merchant' ? 'merchantThanks' : 'musicianThanks'), 2.5);
      } else { player.quizCd = 2.5; showMsg(tr('npcTryAgain'), 2.2); moveX(player, -player.face * 12); }
      return;
    }
    if (ov.kind === 'boss') {
      overlay = null;
      const b = ov.boss;
      if (ok) { b.stun = 2.6; setSt(b, 'hurt'); showMsg(tr('bossStunned'), 2.5); spark(b.x, b.y - 60, 20, '#ffe066', 90, 0.8, 0); }
      else { b.hp = Math.min(b.maxHp, b.hp + 2); player.hp = Math.max(1, player.hp - 1); flash = 0.25; showMsg(tr('bossHealed'), 2.5); spark(b.x, b.y - 40, 25, '#c77dff', 100, 0.8, 0); }
      return;
    }
    ov.n++; if (ok) ov.correct++;
    if (ov.kind === 'review' && ov.n >= ov.total) {
      ov.stage = 'done';
      ov.stars = ov.correct >= 4 ? 3 : ov.correct >= 3 ? 2 : 1;
      LRN.setStars(target, levelIdx, ov.stars);
      SND.play(ov.stars === 3 ? 'victory' : 'jingle');
      return;
    }
    ov.q = newQ(ov.pool || levelPool(), ov.kind === 'train'); ov.sel = 0; ov.res = null; ov.t = 0;
  }
  function closeOverlay() {
    const ov = overlay; overlay = null;
    if (ov && ov.kind === 'review' && ov.done) ov.done();
    if (ov && (ov.type === 'info' || ov.kind === 'train')) scene = 'title';
  }
  function updateOverlay(dt) {
    const ov = overlay; ov.t += dt;
    const ok = pressed('enter') || pressed('a') || pressed('b');
    if (ov.type === 'build') {
      if (ov.wrongT > 0) ov.wrongT -= dt;
      if (ov.done) { if (ov.t > 0.6 && ok) { overlay = null; showMsg(tr('phrasesNew'), 3.5); } return; }
      const free = ov.toks.map((t, i) => (t.used ? -1 : i)).filter((i) => i >= 0);
      let k = free.indexOf(ov.sel); if (k < 0) { ov.sel = free[0]; k = 0; }
      if (pressed('right') || pressed('down')) ov.sel = free[(k + 1) % free.length];
      if (pressed('left') || pressed('up')) ov.sel = free[(k + free.length - 1) % free.length];
      if (ov.t > 0.4 && ok) buildPick(ov.sel);
      return;
    }
    if (ov.type === 'card' || ov.type === 'info') {
      if (ov.type === 'card' && pressed('up')) say(ov.id);
      if (ov.t > 0.35 && (ok || pressed('down'))) closeOverlay();
      return;
    }
    if (ov.stage === 'done') { if (ov.t > 0.5 && ok) closeOverlay(); return; }
    if (ov.kind === 'train' && pressed('pause')) { closeOverlay(); return; }
    if (!ov.res) {
      if (pressed('down') || pressed('right')) ov.sel = (ov.sel + 1) % 3;
      if (pressed('up') || pressed('left')) ov.sel = (ov.sel + 2) % 3;
      if (ov.t > 0.3 && ok) answer(ov.sel);
      if (ov.limit && ov.t > ov.limit) answer(-1);
    } else {
      ov.res.t += dt;
      if (ov.res.t > (ov.res.ok ? 0.9 : 1.9)) { if (ov.stage !== 'done') { const was = ov.stage; resolveQuiz(ov); if (overlay && overlay.stage === 'done') overlay.t = 0; void was; } }
    }
  }
  function starShape(x, y, r, fill) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    ctx.closePath();
    if (fill) { ctx.fillStyle = '#ffd23f'; ctx.fill(); } else { ctx.strokeStyle = 'rgba(255,210,63,0.6)'; ctx.lineWidth = 1.2; ctx.stroke(); }
  }
  function uiButton(x, y, w, h, label, act, style, size) {
    buttons.push({ x, y, w, h, act });
    const cols = { gold: ['rgba(255,210,63,0.95)', 'rgba(230,120,30,0.95)', '#2a1200'], dark: ['rgba(40,20,70,0.92)', 'rgba(20,10,40,0.92)', '#fbeec1'], ok: ['#2ec46b', '#1a8a48', '#ffffff'], bad: ['#e63946', '#a01f2a', '#ffffff'], sel: ['rgba(125,226,252,0.95)', 'rgba(46,140,200,0.95)', '#08202a'] }[style || 'dark'];
    const gr = ctx.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, cols[0]); gr.addColorStop(1, cols[1]);
    ctx.fillStyle = gr; roundRect(x, y, w, h, 6); ctx.fill();
    ctx.strokeStyle = 'rgba(255,230,160,0.7)'; ctx.lineWidth = 1; roundRect(x, y, w, h, 6); ctx.stroke();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    text(label, x + w / 2, y + h / 2 + 0.5, size || 12, cols[2], true);
  }
  function fitTextL(s, x, y, size, col, bold, maxW) { const sz = bold ? fitSize(s, size, maxW) : size; text(s, x, y, sz, col, bold, 'left'); }
  function speakerIconDraw(x, y) {
    ctx.fillStyle = '#7de2fc'; ctx.beginPath(); ctx.moveTo(x - 5, y - 2.5); ctx.lineTo(x - 2.5, y - 2.5); ctx.lineTo(x + 1, y - 6); ctx.lineTo(x + 1, y + 6); ctx.lineTo(x - 2.5, y + 2.5); ctx.lineTo(x - 5, y + 2.5); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#7de2fc'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(x + 1, y, 5, -0.8, 0.8); ctx.stroke();
  }
  function speakerIcon(x, y, act) {
    buttons.push({ x: x - 12, y: y - 12, w: 24, h: 24, act });
    ctx.fillStyle = 'rgba(125,226,252,0.25)'; ctx.beginPath(); ctx.arc(x, y, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#7de2fc'; ctx.beginPath(); ctx.moveTo(x - 6, y - 3); ctx.lineTo(x - 3, y - 3); ctx.lineTo(x + 1, y - 7); ctx.lineTo(x + 1, y + 7); ctx.lineTo(x - 3, y + 3); ctx.lineTo(x - 6, y + 3); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#7de2fc'; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.arc(x + 1, y, 5, -0.8, 0.8); ctx.stroke(); ctx.beginPath(); ctx.arc(x + 1, y, 8, -0.8, 0.8); ctx.stroke();
  }
  function renderOverlay() {
    const ov = overlay, cx = VW / 2;
    ctx.fillStyle = 'rgba(5,3,12,0.72)'; ctx.fillRect(0, 0, VW, H);
    const pw = 320, px = cx - pw / 2, py = 22, ph = 228;
    const pg = ctx.createLinearGradient(0, py, 0, py + ph); pg.addColorStop(0, '#2a1450'); pg.addColorStop(1, '#130828');
    ctx.fillStyle = pg; roundRect(px, py, pw, ph, 12); ctx.fill();
    ctx.strokeStyle = theme.o2 || '#ffd23f'; ctx.lineWidth = 1.5; roundRect(px, py, pw, ph, 12); ctx.stroke();
    ctx.strokeStyle = 'rgba(125,226,252,0.35)'; ctx.lineWidth = 1; roundRect(px + 4, py + 4, pw - 8, ph - 8, 9); ctx.stroke();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (ov.type === 'info') {
      text(ov.text, cx, 110, 13, '#fff4d6', true);
      uiButton(cx - 60, 180, 120, 28, tr('back'), closeOverlay, 'gold');
      return;
    }
    if (ov.type === 'card') {
      const w = WD[ov.id], lvl = LRN.LEVEL_WORDS.findIndex((l) => l.includes(ov.id));
      text(tr('newWord'), cx, 44, 14, '#7de2fc', true);
      if (lvl >= 0) text(LRN.TOPICS[lvl][lang], cx, 62, 10, '#c9b8e8', false);
      // свиток
      ctx.fillStyle = '#f4e4bc'; roundRect(cx - 120, 76, 240, 58, 6); ctx.fill();
      ctx.fillStyle = '#d9c08a'; roundRect(cx - 126, 72, 12, 66, 5); ctx.fill(); roundRect(cx + 114, 72, 12, 66, 5); ctx.fill();
      ctx.font = `bold ${w[target].length > 11 ? 22 : 28}px "Trebuchet MS", "Segoe UI", Roboto, sans-serif`;
      ctx.fillStyle = '#5a2a06'; ctx.fillText(w[target], cx, 101);
      text(LRN.NATIVE[target], cx, 125, 9, '#8a5a2a', false);
      text(`= ${w[lang]}`, cx, 154, 16, '#ffffff', true);
      uiButton(cx - 130, 186, 120, 30, tr('listen'), () => say(ov.id), 'sel');
      uiButton(cx + 10, 186, 120, 30, tr('next'), closeOverlay, 'gold');
      return;
    }
    if (ov.type === 'build') {
      const words = ov.ph[target].split(' ');
      text(tr('buildTitle'), cx, 42, 14, '#7de2fc', true);
      fitText(ov.ph[lang], cx, 62, 11, '#c9b8e8', false, pw - 30);
      // собранная часть фразы
      ctx.fillStyle = '#f4e4bc'; roundRect(px + 16, 74, pw - 32, 30, 6); ctx.fill();
      const shown = words.slice(0, ov.pos).join(' ') + (ov.done ? '' : ' …');
      const sx = ov.wrongT > 0 ? Math.sin(ov.t * 60) * 3 : 0;
      fitText(shown, cx + sx, 89.5, 15, ov.done ? '#1a7a3a' : '#5a2a06', true, pw - 44);
      if (ov.done) {
        uiButton(cx - 130, 118, 120, 28, tr('listen'), () => sayQ({ phrase: true, id: ov.id }), 'sel');
        uiButton(cx + 10, 118, 120, 28, tr('next'), () => { overlay = null; showMsg(tr('phrasesNew'), 3.5); }, 'gold');
        text(tr('correct') + (ov.reward ? '  ' + tr('reward')(ov.reward) : ''), cx, 168, 13, '#7dffb3', true);
        text(tr('phrasesNew'), cx, 190, 9.5, '#c9b8e8', false);
        return;
      }
      text(tr('buildAsk'), cx, 116, 9.5, '#c9b8e8', false);
      // кнопки-слова с переносом строк
      ctx.font = 'bold 12px "Trebuchet MS", "Segoe UI", Roboto, sans-serif';
      let x = px + 16, y = 126; const maxX = px + pw - 16;
      ov.toks.forEach((tk, i) => {
        const w = Math.max(40, ctx.measureText(tk.w).width + 18);
        if (x + w > maxX) { x = px + 16; y += 32; }
        if (!tk.used) uiButton(x, y, w, 26, tk.w, () => { ov.sel = i; buildPick(i); }, i === ov.sel ? 'sel' : 'dark', 12);
        else { ctx.strokeStyle = 'rgba(255,255,255,0.15)'; ctx.lineWidth = 1; roundRect(x, y, w, 26, 6); ctx.stroke(); }
        x += w + 6;
        ctx.font = 'bold 12px "Trebuchet MS", "Segoe UI", Roboto, sans-serif';
      });
      return;
    }
    // вопросы
    const titles = { rune: tr('runeTitle'), boss: tr('spellTitle'), review: `${tr('reviewTitle')}  ${Math.min(ov.n + 1, ov.total)}/${ov.total}`, train: `${tr('trainTitle')} · ${tr('score')(ov.correct, ov.n)}`, npc: ov.npc ? tr(ov.npc.type === 'parrot' ? 'parrotTitle' : ov.npc.type === 'merchant' ? 'merchantTitle' : 'musicianTitle')(I18N[lang].npcNames[ov.npc.type === 'merchant' ? 'm' + ov.npc.kind : ov.npc.kind]) : '' };
    text(titles[ov.kind], cx, 42, 13, ov.kind === 'boss' ? '#ff8fd0' : '#7de2fc', true);
    if (ov.stage === 'done') {
      text(tr('reviewResult')(ov.correct, ov.total), cx, 84, 13, '#ffffff', true);
      for (let i = 0; i < 3; i++) starShape(cx - 40 + i * 40, 128, 16, i < ov.stars);
      uiButton(cx - 70, 180, 140, 30, tr('next'), closeOverlay, 'gold');
      return;
    }
    const q = ov.q;
    text(q.dir === 'toTarget' ? tr('askToTarget')(tr('langAdverb')[target]) : tr('askFromTarget'), cx, 62, 11, '#c9b8e8', false);
    const psz = q.phrase ? 14 : q.prompt.length > 12 ? 18 : 22;
    const pwid = fitText(q.prompt, cx, 86, psz, '#ffd23f', true, pw - 60);
    if (q.dir === 'fromTarget') speakerIcon(Math.min(cx + pwid / 2 + 18, px + pw - 14), 86, () => sayQ(q));
    for (let i = 0; i < 3; i++) {
      let style = i === ov.sel && !ov.res ? 'sel' : 'dark';
      if (ov.res) { if (i === q.answer) style = 'ok'; else if (i === ov.res.picked) style = 'bad'; }
      uiButton(cx - 140, 106 + i * 34, 280, 28, q.labels[i], () => { ov.sel = i; answer(i); }, style, fitSize(q.labels[i], 13, 268));
    }
    if (ov.res) {
      const right = q.phrase ? `${phraseText(q.id, target)} = ${phraseText(q.id, lang)}` : `${WD[q.id][target]} = ${WD[q.id][lang]}`;
      if (ov.res.ok) text(tr('correct'), cx, 216, 11, '#7dffb3', true); else fitText(`${tr('wrong')} ${right}`, cx, 216, 11, '#ff9a9a', true, pw - 20);
    }
    if (ov.limit && !ov.res) {
      const k = clamp(1 - ov.t / ov.limit, 0, 1);
      ctx.fillStyle = 'rgba(255,255,255,0.15)'; ctx.fillRect(cx - 120, 222, 240, 4);
      ctx.fillStyle = k > 0.3 ? '#c77dff' : '#ff3355'; ctx.fillRect(cx - 120, 222, 240 * k, 4);
    }
    if (ov.kind === 'train') uiButton(cx - 45, 226, 90, 18, tr('back'), closeOverlay, 'dark', 9);
  }

  // ───────────────────────── Меню и экраны ─────────────────────────
  let menuSel = 0, menuItems = [], menuT = 0;
  const buttons = [];
  function uiTap(p) {
    for (const b of buttons) if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) { SND.play('select'); b.act(); return; }
    if (scene === 'game' && gameOverState && deathTimer > 0.8) continueAfterDeath();
  }
  function setLang(l) { lang = l; store.set('lang', l); fixTarget(); store.set('target', target); }
  let pickStart = false, storyStart = false, dictPage = 0, dictTab = 0, wardTab = 0, wardSel = 0;
  function startPick(thenPlay) { pickStart = thenPlay; scene = 'pick'; menuSel = 0; }
  function titleMenu() {
    const save = store.get('save', null);
    const items = [];
    items.push({ label: tr('newGame'), act: () => startPick(true) });
    if (save) items.push({ label: tr('cont'), act: () => continueGame(save) });
    items.push({ label: tr('dictionary'), act: () => { scene = 'dict'; dictPage = 0; } });
    items.push({ label: tr('training'), act: openTraining });
    items.push({ label: tr('wardrobe'), act: () => { scene = 'wardrobe'; wardTab = 0; wardSel = 0; menuT = 0; } });
    items.push({ label: tr('story'), act: () => { storyStart = false; scene = 'story'; menuT = 0; SND.playTrack('chapter'); } });
    items.push({ label: tr('controls'), act: () => { scene = 'controls'; } });
    items.push({ label: soundOn ? tr('soundOn') : tr('soundOff'), act: toggleSound });
    items.push({ label: I18N[lang].music[musicMode], act: cycleMusic });
    items.push({ label: I18N[lang].fx[fxMode], act: cycleFx });
    items.push({ label: timed ? tr('timerOn') : tr('timerOff'), act: () => { timed = !timed; store.set('timed', timed); } });
    return items;
  }
  function pickItems() {
    const items = LRN.TARGETS.filter((t) => t !== lang).map((t) => ({
      label: `${LRN.NATIVE[t]} — ${LRN.NAMES[lang][t]}`,
      act: () => { target = t; store.set('target', t); if (pickStart) { storyStart = true; scene = 'story'; menuT = 0; SND.playTrack('chapter'); } else scene = 'title'; }
    }));
    items.push({ label: tr('back'), act: () => { scene = 'title'; } });
    return items;
  }
  function cycleFx() { fxMode = { film: 'crt', crt: 'off', off: 'film' }[fxMode]; store.set('fx', fxMode); if (fxMode !== 'off') SND.play('projector'); }
  function cycleMusic() { musicMode = { some: 'always', always: 'off', off: 'some' }[musicMode]; store.set('music', musicMode); SND.setMusicMode(musicMode); }
  function toggleSound() { soundOn = !soundOn; store.set('sound', soundOn); SND.setEnabled(soundOn); }
  function newGame() {
    SND.stopMusic(); timeLeft = TIME_TOTAL; levelStart = null; scene = 'game'; paused = false; gameTime = 0; lastMinuteShown = -1;
    loadLevel(0, { maxHp: 3, sword: false });
    banner.t = 3.2;
  }
  function continueGame(s) {
    if (!s.v && s.level === 4) s.level = LEVELS.length - 1; // старое сохранение: башня была пятым уровнем
    else if (s.v === 4 && s.level === 7) s.level = LEVELS.length - 1; // версия 4: башня была восьмым уровнем
    else if (s.v === 5 && s.level === 11) s.level = LEVELS.length - 1; // версия 5: башня была двенадцатым уровнем
    s.v = 6;
    if (s.target && s.target !== lang) target = s.target;
    SND.stopMusic(); timeLeft = s.time || TIME_TOTAL; levelStart = s; scene = 'game'; paused = false; lastMinuteShown = -1;
    loadLevel(s.level, s);
  }
  function updateMenu(dt) {
    menuT += dt;
    const go = pressed('enter') || pressed('a') || pressed('b');
    if (scene === 'title' || scene === 'pick') {
      menuItems = scene === 'title' ? titleMenu() : pickItems();
      const rows = scene === 'title' ? 4 : menuItems.length;
      if (pressed('down')) { menuSel = (menuSel + 1) % menuItems.length; SND.play('select'); }
      if (pressed('up')) { menuSel = (menuSel + menuItems.length - 1) % menuItems.length; SND.play('select'); }
      if (scene === 'title' && pressed('right')) menuSel = Math.min(menuItems.length - 1, menuSel + rows);
      if (scene === 'title' && pressed('left')) menuSel = Math.max(0, menuSel - rows);
      menuSel = clamp(menuSel, 0, menuItems.length - 1);
      if (go) { SND.init(); SND.play('select'); const it = menuItems[menuSel]; menuSel = 0; it.act(); }
      if (scene === 'pick' && pressed('pause')) scene = 'title';
    } else if (scene === 'dict') {
      const np = LEVELS.length;
      if (pressed('right')) dictPage = (dictPage + 1) % np;
      if (pressed('left')) dictPage = (dictPage + np - 1) % np;
      if (pressed('up') || pressed('down')) dictTab = 1 - dictTab;
      if (go || pressed('pause')) scene = 'title';
    } else if (scene === 'wardrobe') {
      const list = wardList();
      if (pressed('right')) { wardTab = (wardTab + 1) % 3; wardSel = 0; }
      if (pressed('left')) { wardTab = (wardTab + 2) % 3; wardSel = 0; }
      if (pressed('down')) wardSel = (wardSel + 1) % list.length;
      if (pressed('up')) wardSel = (wardSel + list.length - 1) % list.length;
      if (go) wardAct(list[wardSel]);
      if (pressed('pause')) scene = 'title';
    } else if (scene === 'story' || scene === 'controls') {
      if (go || pressed('pause')) { SND.play('select'); if (scene === 'story' && storyStart) { storyStart = false; newGame(); } else { scene = 'title'; SND.startMusic(); } }
    } else if (scene === 'victory') {
      victoryT += dt;
      if (victoryT > 2 && (pressed('enter') || pressed('a') || pressed('b'))) { scene = 'title'; SND.startMusic(); }
    }
  }
  function pauseItems() {
    return [
      { label: tr('resume'), act: () => { paused = false; } },
      { label: tr('restartLevel'), act: () => { paused = false; loadLevel(levelStart.level, levelStart); } },
      { label: soundOn ? tr('soundOn') : tr('soundOff'), act: toggleSound },
      { label: I18N[lang].music[musicMode], act: cycleMusic },
      { label: I18N[lang].fx[fxMode], act: cycleFx },
      { label: tr('mainMenu'), act: () => { paused = false; scene = 'title'; menuSel = 0; SND.startMusic(); } }
    ];
  }
  function updatePauseMenu() {
    const items = pauseItems();
    if (pressed('down')) menuSel = (menuSel + 1) % items.length;
    if (pressed('up')) menuSel = (menuSel + items.length - 1) % items.length;
    menuSel = clamp(menuSel, 0, items.length - 1);
    if (pressed('enter') || pressed('a') || pressed('b')) items[menuSel].act();
  }
  function drawButtonList(items, cx, y0, w, hgt, gap) {
    items.forEach((it, i) => {
      const x = cx - w / 2, y = y0 + i * (hgt + gap), sel = i === menuSel;
      buttons.push({ x, y, w, h: hgt, act: it.act });
      const gr = ctx.createLinearGradient(0, y, 0, y + hgt);
      gr.addColorStop(0, sel ? 'rgba(255,210,63,0.95)' : 'rgba(40,20,70,0.85)'); gr.addColorStop(1, sel ? 'rgba(230,120,30,0.95)' : 'rgba(20,10,40,0.85)');
      ctx.fillStyle = gr; roundRect(x, y, w, hgt, 6); ctx.fill();
      ctx.strokeStyle = sel ? '#fff4c2' : 'rgba(255,210,63,0.6)'; ctx.lineWidth = 1; roundRect(x, y, w, hgt, 6); ctx.stroke();
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      text(it.label, cx, y + hgt / 2 + 0.5, 12, sel ? '#2a1200' : '#fbeec1', true);
    });
  }
  function drawLangChips(y) {
    const ls = [['ru', 'RU'], ['kk', 'ҚАЗ'], ['en', 'EN']];
    ls.forEach(([l, lab], i) => {
      const w = 34, x = VW - 12 - (3 - i) * (w + 4), on = l === lang;
      buttons.push({ x, y, w, h: 18, act: () => setLang(l) });
      ctx.fillStyle = on ? '#ffd23f' : 'rgba(255,255,255,0.12)'; roundRect(x, y, w, 18, 9); ctx.fill();
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; text(lab, x + w / 2, y + 9.5, 9, on ? '#2a1200' : '#fff', true);
    });
  }
  const STARS = Array.from({ length: 90 }, (_, i) => ({ x: hash(i, 1), y: hash(i, 2) * 0.7, s: hash(i, 3) }));
  function drawSkyScene(t, sunrise) {
    const gr = ctx.createLinearGradient(0, 0, 0, H);
    if (sunrise) { gr.addColorStop(0, '#2b59c3'); gr.addColorStop(0.55, '#ff9a5a'); gr.addColorStop(1, '#ffd27a'); }
    else { gr.addColorStop(0, '#0a0628'); gr.addColorStop(0.55, '#4a1e6e'); gr.addColorStop(1, '#ff7b54'); }
    ctx.fillStyle = gr; ctx.fillRect(0, 0, VW, H);
    for (const s of STARS) { ctx.globalAlpha = sunrise ? 0.15 : 0.3 + 0.7 * Math.abs(Math.sin(t * (1 + s.s) + s.x * 20)); ctx.fillStyle = '#fff'; ctx.fillRect(s.x * VW, s.y * H, 1 + s.s, 1 + s.s); }
    ctx.globalAlpha = 1;
    // солнце / затмение
    const mx = VW * 0.78, my = 58;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const sg = ctx.createRadialGradient(mx, my, 0, mx, my, 70); sg.addColorStop(0, 'rgba(255,220,150,0.6)'); sg.addColorStop(1, 'rgba(255,150,80,0)');
    ctx.fillStyle = sg; ctx.fillRect(mx - 80, my - 80, 160, 160); ctx.restore();
    ctx.fillStyle = '#fff1c1'; ctx.beginPath(); ctx.arc(mx, my, 22, 0, Math.PI * 2); ctx.fill();
    if (!sunrise) { ctx.fillStyle = '#1a0b34'; ctx.beginPath(); ctx.arc(mx - 12 + Math.sin(t * 0.2) * 3, my - 3, 20, 0, Math.PI * 2); ctx.fill(); }
    // силуэт крепости
    const base = H - 30;
    ctx.fillStyle = sunrise ? '#5a2a4a' : '#130822';
    ctx.beginPath(); ctx.moveTo(0, H);
    let x = 0;
    while (x < VW) {
      const v = hash(Math.floor(x), 7), w = 30 + v * 40, hgt = 40 + v * 60;
      ctx.lineTo(x, base - hgt * 0.4); ctx.lineTo(x + w * 0.1, base - hgt * 0.4);
      for (let i = 0; i <= 8; i++) { const a = Math.PI + i / 8 * Math.PI; ctx.lineTo(x + w * 0.5 + Math.cos(a) * w * 0.38, base - hgt * 0.4 + Math.sin(a) * w * 0.38); }
      ctx.lineTo(x + w * 0.9, base - hgt * 0.4); ctx.lineTo(x + w, base - hgt * 0.4);
      if (v > 0.5) { ctx.lineTo(x + w + 3, base - hgt * 0.4); ctx.lineTo(x + w + 3, base - hgt - 20); ctx.lineTo(x + w + 6, base - hgt - 28); ctx.lineTo(x + w + 9, base - hgt - 20); ctx.lineTo(x + w + 9, base - hgt * 0.4); x += 9; }
      x += w;
    }
    ctx.lineTo(VW, H); ctx.closePath(); ctx.fill();
    // золотые окна
    for (let i = 0; i < 26; i++) { ctx.fillStyle = `rgba(255,${190 + hash(i, 4) * 60},80,${0.5 + 0.5 * Math.sin(t * 2 + i)})`; ctx.fillRect(hash(i, 5) * VW, base - 10 - hash(i, 6) * 30, 2, 3); }
    ctx.fillStyle = sunrise ? '#3a1a30' : '#0a0414'; ctx.fillRect(0, base, VW, H - base);
  }
  // ───────────── Сюжетные главы: объёмные 3D-сцены (перспективная проекция, движущаяся камера) ─────────────
  let chapter = null; // { idx, t, done }
  function startChapter(idx, done) {
    chapter = { idx, t: 0, done }; scene = 'chapter'; menuT = 0; SND.playTrack('chapter'); if (fxMode !== 'off') SND.play('projector');
  }
  function endChapter() { const c = chapter; chapter = null; if (c && c.done) c.done(); }
  const P3 = (cam, x, y, z) => { const dz = z - cam.z; if (dz < 4) return null; const s = cam.f / dz; return { x: VW / 2 + (x - cam.x) * s, y: cam.hy + (y - cam.y) * s, s }; };
  function skyGrad(c0, c1, c2) { const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, c0); g.addColorStop(0.55, c1); g.addColorStop(1, c2); ctx.fillStyle = g; ctx.fillRect(0, 0, VW, H); }
  function stars(t, n, seed) { for (let i = 0; i < n; i++) { const a = 0.4 + 0.6 * Math.abs(Math.sin(t * 1.3 + i * 7.1)); ctx.fillStyle = `rgba(255,255,240,${a})`; ctx.fillRect(hash(i, seed) * VW, hash(seed, i) * H * 0.45, 1.2, 1.2); } }
  function glow(x, y, r, col) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore(); }
  function quad(a, b, c, d, fill) { if (!a || !b || !c || !d) return; ctx.fillStyle = fill; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.closePath(); ctx.fill(); }
  // 0 — Отырар ночью: камера летит над дюнами к крепости
  function scene3dCity(t) {
    skyGrad('#070b2b', '#3b1f6e', '#d9774a'); stars(t, 90, 3);
    const cam = { x: Math.sin(t * 0.15) * 20, y: -60, z: t * 40, f: 220, hy: 150 };
    glow(VW * 0.78, 52, 60, 'rgba(255,240,200,0.35)'); ctx.fillStyle = '#fff3cf'; ctx.beginPath(); ctx.arc(VW * 0.78, 52, 16, 0, Math.PI * 2); ctx.fill();
    // крепость на горизонте
    const fx = VW / 2 - cam.x * 0.05;
    ctx.fillStyle = '#1a1033'; ctx.fillRect(fx - 70, 112, 140, 40);
    for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.arc(fx + i * 20, 112, 8, Math.PI, 0); ctx.fill(); }
    ctx.fillRect(fx - 8, 70, 16, 44); ctx.beginPath(); ctx.arc(fx, 70, 11, Math.PI, 0); ctx.fill();
    glow(fx, 66, 40 + Math.sin(t * 2) * 4, 'rgba(255,200,60,0.55)'); ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(fx, 64, 3.5, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < 14; i++) { ctx.fillStyle = 'rgba(255,200,90,0.8)'; ctx.fillRect(fx - 64 + hash(i, 2) * 128, 118 + hash(2, i) * 26, 1.5, 2); }
    ctx.fillStyle = '#2a1640'; ctx.fillRect(0, 150, VW, H);
    // дюны: полосы на земле в перспективе (дальние — первыми)
    const step = 60, base = Math.floor(cam.z / step) * step;
    for (let k = 24; k >= 0; k--) {
      const z = base + k * step + step;
      const pts = []; for (let x = -800; x <= 800; x += 80) { const p = P3(cam, x, Math.sin(x * 0.01 + z * 0.02) * 10, z); if (p) pts.push(p); }
      if (pts.length < 2) continue;
      const dd = clamp(1 - k / 24, 0, 1);
      ctx.fillStyle = `rgb(${Math.round(60 + dd * 130)},${Math.round(30 + dd * 70)},${Math.round(60 + dd * 20)})`;
      ctx.beginPath(); ctx.moveTo(pts[0].x, H); pts.forEach((p) => ctx.lineTo(p.x, p.y)); ctx.lineTo(pts[pts.length - 1].x, H); ctx.closePath(); ctx.fill();
    }
    // караван
    for (let i = 0; i < 5; i++) {
      const p = P3(cam, -150 + i * 34 + t * 8, -2, cam.z + 330); if (!p) continue;
      const s = p.s * 1.2, bob = Math.sin(t * 4 + i) * s;
      ctx.fillStyle = '#140a22';
      ctx.beginPath(); ctx.ellipse(p.x, p.y - 14 * s + bob, 10 * s, 5 * s, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(p.x - 2 * s, p.y - 19 * s + bob, 4 * s, Math.PI, 0); ctx.fill();
      ctx.fillRect(p.x + 8 * s, p.y - 22 * s + bob, 2.5 * s, 9 * s); ctx.fillRect(p.x + 8 * s, p.y - 23 * s + bob, 5 * s, 2.5 * s);
      for (const lx of [-7, -3, 4, 8]) ctx.fillRect(p.x + lx * s, p.y - 10 * s, 1.5 * s, 10 * s);
    }
  }
  // 1 — дворцовые залы: бесконечная колоннада, камера идёт вперёд
  function scene3dPalace(t) {
    skyGrad('#1a0b2e', '#3a1752', '#140820');
    const cam = { x: Math.sin(t * 0.3) * 8, y: -70, z: t * 70, f: 230, hy: 120 };
    const sp = 90, base = Math.floor(cam.z / sp) * sp;
    // пол-шахматка
    for (let k = 16; k >= 0; k--) {
      const z0 = base + k * sp, z1 = z0 + sp;
      for (let i = -3; i < 3; i++) {
        const x0 = i * 45, x1 = x0 + 45;
        const a = P3(cam, x0, 0, z0), b = P3(cam, x1, 0, z0), c = P3(cam, x1, 0, z1), d = P3(cam, x0, 0, z1);
        const dark = ((i + Math.floor(z0 / sp)) & 1) === 0;
        quad(a, b, c, d, dark ? '#4a2668' : '#d9a441');
      }
    }
    ctx.fillStyle = 'rgba(20,8,32,0.35)'; ctx.fillRect(0, 0, VW, H);
    // дальняя арка — свет
    glow(VW / 2, cam.hy - 30, 90, 'rgba(255,190,90,0.45)');
    for (let k = 16; k >= 0; k--) {
      const z = base + k * sp + sp / 2, fade = clamp(1 - k / 16, 0, 1);
      for (const side of [-1, 1]) {
        const p0 = P3(cam, side * 120, 0, z), p1 = P3(cam, side * 120, -190, z);
        if (!p0 || !p1) continue;
        const w = 13 * p0.s;
        const g = ctx.createLinearGradient(p0.x - w, 0, p0.x + w, 0);
        g.addColorStop(0, shade('#8a55b0', -0.3 + fade * 0.2)); g.addColorStop(0.45, shade('#f0cd86', -0.5 + fade * 0.5)); g.addColorStop(1, shade('#62357f', -0.4));
        ctx.fillStyle = g; ctx.fillRect(p0.x - w, p1.y, w * 2, p0.y - p1.y);
        ctx.fillStyle = '#ffd23f'; ctx.globalAlpha = 0.3 + fade * 0.7;
        ctx.fillRect(p0.x - w * 1.3, p1.y, w * 2.6, 6 * p0.s); ctx.fillRect(p0.x - w * 1.3, p0.y - 8 * p0.s, w * 2.6, 8 * p0.s); ctx.globalAlpha = 1;
      }
      // арка между колоннами и фонарь
      const l = P3(cam, -120, -190, z), r = P3(cam, 120, -190, z);
      if (l && r) {
        ctx.strokeStyle = `rgba(255,210,63,${0.2 + fade * 0.6})`; ctx.lineWidth = Math.max(1, 5 * l.s);
        ctx.beginPath(); ctx.moveTo(l.x, l.y); ctx.quadraticCurveTo((l.x + r.x) / 2, l.y - (r.x - l.x) * 0.45, r.x, r.y); ctx.stroke();
        const lp = P3(cam, 0, -150 + Math.sin(t * 2 + k) * 4, z);
        if (lp) { glow(lp.x, lp.y, 28 * lp.s * 3, `rgba(255,170,60,${0.25 + fade * 0.35})`); ctx.fillStyle = '#ffcf6a'; ctx.fillRect(lp.x - 3 * lp.s, lp.y - 5 * lp.s, 6 * lp.s, 10 * lp.s); }
      }
    }
  }
  // 2 — лунный сад: деревья в глубине, светлячки, отражение луны
  function scene3dGarden(t) {
    skyGrad('#040d26', '#123a6b', '#0b2b2a'); stars(t, 80, 5);
    const mx = VW * 0.3, my = 60;
    glow(mx, my, 80, 'rgba(200,230,255,0.4)'); ctx.fillStyle = '#eef6ff'; ctx.beginPath(); ctx.arc(mx, my, 22, 0, Math.PI * 2); ctx.fill();
    const cam = { x: t * 22, y: -55, z: 0, f: 220, hy: 140 };
    ctx.fillStyle = '#0c2a24'; ctx.fillRect(0, 140, VW, H);
    // пруд с отражением
    const pg = ctx.createLinearGradient(0, 150, 0, 200); pg.addColorStop(0, '#16426b'); pg.addColorStop(1, '#0a2238');
    ctx.fillStyle = pg; ctx.beginPath(); ctx.ellipse(VW / 2, 178, 150, 20, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(238,246,255,0.5)';
    for (let i = 0; i < 6; i++) ctx.fillRect(mx + 110 - 14 + Math.sin(t * 2 + i) * 4, 168 + i * 3, 28 - i * 4, 1.2);
    const trees = [];
    for (let i = -10; i < 40; i++) for (const z of [190, 300, 440]) trees.push({ x: i * 70 + hash(i, z) * 40, z: z + hash(z, i) * 60, h: 60 + hash(i + 3, z) * 50, c: i * 3 + z });
    trees.sort((a, b) => b.z - a.z);
    const cols = ['#ff5d8f', '#f9f871', '#7de2fc', '#c77dff', '#ff9f1c'];
    for (const tr0 of trees) {
      const p = P3(cam, tr0.x, 0, tr0.z), q = P3(cam, tr0.x, -tr0.h, tr0.z); if (!p || !q || p.x < -60 || p.x > VW + 60) continue;
      const fade = clamp(1.2 - tr0.z / 500, 0.3, 1);
      ctx.fillStyle = shade('#3b2416', -0.4 + fade * 0.3); ctx.fillRect(p.x - 3 * p.s, q.y, 6 * p.s, p.y - q.y);
      ctx.fillStyle = shade('#1f6b5c', -0.5 + fade * 0.45); ctx.beginPath(); ctx.arc(q.x, q.y, 30 * p.s, 0, Math.PI * 2); ctx.fill();
      for (let k = 0; k < 5; k++) { ctx.fillStyle = cols[(tr0.c + k) % 5]; ctx.globalAlpha = fade; ctx.beginPath(); ctx.arc(q.x + (hash(tr0.c, k) - 0.5) * 44 * p.s, q.y + (hash(k, tr0.c) - 0.5) * 34 * p.s, 3.2 * p.s, 0, Math.PI * 2); ctx.fill(); }
      ctx.globalAlpha = 1;
    }
    // светлячки в 3D
    for (let i = 0; i < 40; i++) {
      const x = cam.x + (hash(i, 9) - 0.5) * 500 + Math.sin(t * 0.7 + i) * 20, y = -20 - hash(9, i) * 80 + Math.sin(t * 1.3 + i * 2) * 8, z = 80 + hash(i, 4) * 320;
      const p = P3(cam, x, y, z); if (!p) continue;
      glow(p.x, p.y, 7 * p.s * 3, `rgba(220,255,120,${0.35 + 0.3 * Math.sin(t * 3 + i)})`);
    }
  }
  // 3 — огненные чертоги: лавовый канал, искры летят в лицо
  function scene3dForge(t) {
    skyGrad('#1a0303', '#4a0d07', '#120202');
    const cam = { x: Math.sin(t * 0.4) * 10, y: -60, z: t * 50, f: 230, hy: 125 };
    const sp = 70, base = Math.floor(cam.z / sp) * sp;
    glow(VW / 2, cam.hy, 140, 'rgba(255,120,30,0.4)');
    for (let k = 18; k >= 0; k--) {
      const z0 = base + k * sp, z1 = z0 + sp, fade = clamp(1 - k / 18, 0, 1);
      quad(P3(cam, -200, 0, z0), P3(cam, -30, 0, z0), P3(cam, -30, 0, z1), P3(cam, -200, 0, z1), shade('#5e1d16', -0.5 + fade * 0.4));
      quad(P3(cam, 30, 0, z0), P3(cam, 200, 0, z0), P3(cam, 200, 0, z1), P3(cam, 30, 0, z1), shade('#5e1d16', -0.5 + fade * 0.4));
      const lava = `rgb(255,${Math.round(90 + 60 * Math.sin(t * 3 + z0 * 0.05))},20)`;
      quad(P3(cam, -30, 4, z0), P3(cam, 30, 4, z0), P3(cam, 30, 4, z1), P3(cam, -30, 4, z1), lava);
      for (const side of [-1, 1]) {
        const a = P3(cam, side * 200, 0, z0), b = P3(cam, side * 200, -220, z0), c = P3(cam, side * 200, -220, z1), d = P3(cam, side * 200, 0, z1);
        quad(a, b, c, d, shade('#7a2a18', -0.55 + fade * 0.35));
        if (k % 2 === 0) { const f = P3(cam, side * 190, -60, z0 + sp / 2); if (f) { glow(f.x, f.y, 60 * f.s, 'rgba(255,140,40,0.5)'); ctx.fillStyle = '#ffd166'; ctx.fillRect(f.x - 3 * f.s, f.y - 6 * f.s, 6 * f.s, 9 * f.s); } }
      }
    }
    for (let i = 0; i < 60; i++) {
      const life = (t * 0.5 + hash(i, 1)) % 1, x = (hash(i, 2) - 0.5) * 60, y = -life * 160, z = cam.z + 30 + hash(2, i) * 300;
      const p = P3(cam, x + Math.sin(t * 3 + i) * 10, y, z); if (!p) continue;
      ctx.fillStyle = `rgba(255,${180 - life * 120},60,${1 - life})`; ctx.fillRect(p.x, p.y, 2 * p.s + 0.8, 2 * p.s + 0.8);
    }
  }
  // 4 — Небесная башня: камера облетает башню и поднимается сквозь облака
  function scene3dTower(t) {
    skyGrad('#0d1b4c', '#4b5bbf', '#ff8c42'); stars(t, 40, 11);
    const rot = t * 0.35, cx = VW / 2, top = 40, bot = H + 20, R = 52;
    for (let layer = 0; layer < 3; layer++) {   // дальние облака
      ctx.fillStyle = `rgba(255,${200 - layer * 30},${220 - layer * 40},${0.18 + layer * 0.08})`;
      for (let i = 0; i < 6; i++) { const x = ((i * 130 - t * (12 + layer * 10)) % (VW + 200)) - 100, y = 70 + layer * 50 + Math.sin(i) * 12; ctx.beginPath(); ctx.ellipse(x < -100 ? x + VW + 200 : x, y, 70, 14, 0, 0, Math.PI * 2); ctx.fill(); }
    }
    // башня-цилиндр: кирпичи на вращающейся поверхности
    const g = ctx.createLinearGradient(cx - R, 0, cx + R, 0);
    g.addColorStop(0, '#22427d'); g.addColorStop(0.35, '#8aa6d6'); g.addColorStop(1, '#11213f');
    ctx.fillStyle = g; ctx.fillRect(cx - R, top + 30, R * 2, bot - top);
    for (let row = 0; row < 26; row++) {
      const y = top + 34 + row * 10 + ((t * 18) % 10);
      for (let k = 0; k < 16; k++) {
        const a = rot + k / 16 * Math.PI * 2 + (row % 2) * 0.2, sx = Math.sin(a), cz = Math.cos(a);
        if (cz < 0) continue;
        ctx.fillStyle = `rgba(0,0,20,${0.15 + (1 - cz) * 0.2})`; ctx.fillRect(cx + sx * R - 0.5, y, 1, 9);
        if ((k + row) % 7 === 0 && row % 3 === 1) { ctx.fillStyle = `rgba(255,220,120,${cz})`; ctx.fillRect(cx + sx * R - 3 * cz, y - 4, 6 * cz, 8); }
      }
      ctx.fillStyle = 'rgba(0,0,0,0.15)'; ctx.fillRect(cx - R, y, R * 2, 1);
    }
    // купол и колокол
    const dg = ctx.createLinearGradient(cx - R, 0, cx + R, 0); dg.addColorStop(0, '#b8860b'); dg.addColorStop(0.4, '#fff2a8'); dg.addColorStop(1, '#8a5a00'); ctx.fillStyle = dg; ctx.beginPath(); ctx.moveTo(cx - R - 6, top + 32); ctx.quadraticCurveTo(cx, top - 30, cx + R + 6, top + 32); ctx.fill();
    glow(cx, top + 10, 70 + Math.sin(t * 3) * 8, 'rgba(255,230,120,0.6)');
    ctx.fillStyle = '#b8860b'; ctx.beginPath(); ctx.moveTo(cx - 10, top + 18); ctx.quadraticCurveTo(cx, top - 6, cx + 10, top + 18); ctx.closePath(); ctx.fill();
    // близкие облака проносятся вниз (камера поднимается)
    for (let i = 0; i < 5; i++) {
      const y = ((i * 70 + t * 60) % (H + 120)) - 60, x = (hash(i, 7) * VW) + Math.sin(t + i) * 20;
      const cg = ctx.createRadialGradient(x, y, 4, x, y, 90); cg.addColorStop(0, 'rgba(255,240,235,0.55)'); cg.addColorStop(1, 'rgba(255,240,235,0)');
      ctx.fillStyle = cg; ctx.fillRect(x - 90, y - 40, 180, 80);
    }
  }
  // 4 — Пальмовый оазис: камера скользит над озером, по берегу идут слоны и верблюды
  function scene3dOasis(t) {
    skyGrad('#1e4f9a', '#f2a65a', '#f6d49a');
    const sx = VW * 0.72; glow(sx, 96, 90, 'rgba(255,200,120,0.55)'); ctx.fillStyle = '#ffe9b0'; ctx.beginPath(); ctx.arc(sx, 96, 20, 0, Math.PI * 2); ctx.fill();
    const cam = { x: t * 26, y: -46, z: 0, f: 230, hy: 132 };
    // дюны вдали
    for (let l = 0; l < 3; l++) { ctx.fillStyle = ['#d99a5b', '#e7b273', '#f0c68a'][l]; ctx.beginPath(); ctx.moveTo(0, H); for (let x = 0; x <= VW; x += 12) ctx.lineTo(x, 120 + l * 8 - Math.sin((x + t * (8 + l * 6)) * 0.012 + l) * 10); ctx.lineTo(VW, H); ctx.fill(); }
    // озеро с отражением солнца
    const lg = ctx.createLinearGradient(0, 140, 0, H); lg.addColorStop(0, '#2b7fa8'); lg.addColorStop(1, '#0f3e5c');
    ctx.fillStyle = lg; ctx.fillRect(0, 142, VW, H - 142);
    for (let i = 0; i < 10; i++) { ctx.fillStyle = `rgba(255,220,150,${0.5 - i * 0.04})`; ctx.fillRect(sx - 30 + Math.sin(t * 2 + i) * 6, 146 + i * 6, 60 - i * 5, 1.5); }
    // пальмы и звери по берегам — в перспективе
    const objs = [];
    for (let i = -6; i < 40; i++) for (const side of [-1, 1]) objs.push({ x: i * 60 + hash(i, side + 5) * 30, z: side < 0 ? 150 + hash(i, 2) * 40 : 330 + hash(i, 3) * 60, kind: hash(i, side + 9) < 0.18 ? 'el' : hash(i, side + 7) < 0.3 ? 'cam' : 'palm', seed: i * 7 + side });
    objs.sort((a, b) => b.z - a.z);
    for (const o of objs) {
      const walk = o.kind === 'palm' ? 0 : t * 10;
      const p = P3(cam, o.x + walk, 0, o.z); if (!p || p.x < -80 || p.x > VW + 80) continue;
      ctx.save(); ctx.translate(p.x, p.y); ctx.scale(p.s * 1.3, p.s * 1.3);
      if (o.kind === 'palm') PR.palm(ctx, 0, 0, 70, o.seed, t, false);
      else if (o.kind === 'el') PR.elephant(ctx, 0, 0, t, 1, o.seed);
      else PR.camel(ctx, 0, 0, t + o.seed, 1);
      ctx.restore();
    }
    // птицы
    ctx.strokeStyle = 'rgba(40,20,10,0.6)'; ctx.lineWidth = 1;
    for (let i = 0; i < 7; i++) { const bx = ((i * 70 + t * 30) % (VW + 40)) - 20, by = 40 + hash(i, 4) * 40 + Math.sin(t * 2 + i) * 4, w = Math.sin(t * 8 + i) * 3; ctx.beginPath(); ctx.moveTo(bx - 5, by - w); ctx.lineTo(bx, by); ctx.lineTo(bx + 5, by - w); ctx.stroke(); }
  }
  // 5 — Царский зверинец: камера идёт по мраморной галерее, по сторонам золотые клетки
  function scene3dZoo(t) {
    skyGrad('#1d0f3a', '#5a2a6e', '#f08a5d');
    const cam = { x: Math.sin(t * 0.3) * 8, y: -58, z: t * 38, f: 230, hy: 128 };
    const sp = 80, base = Math.floor(cam.z / sp) * sp;
    glow(VW / 2, cam.hy - 20, 150, 'rgba(255,190,120,0.35)');
    for (let k = 16; k >= 0; k--) {
      const z0 = base + k * sp, z1 = z0 + sp, fade = clamp(1 - k / 16, 0, 1);
      quad(P3(cam, -160, 0, z0), P3(cam, 160, 0, z0), P3(cam, 160, 0, z1), P3(cam, -160, 0, z1), shade((k + Math.floor(z0 / sp)) % 2 ? '#d9c6e6' : '#b89ac8', -0.6 + fade * 0.5));
      for (const side of [-1, 1]) {
        const a = P3(cam, side * 160, 0, z0), b = P3(cam, side * 160, -200, z0), c = P3(cam, side * 160, -200, z1), d = P3(cam, side * 160, 0, z1);
        quad(a, b, c, d, shade('#7a5a96', -0.6 + fade * 0.4));
        // колонна и клетка
        const col = P3(cam, side * 150, 0, z0), colT = P3(cam, side * 150, -170, z0);
        if (col && colT) { ctx.fillStyle = shade('#f3e6f7', -0.5 + fade * 0.4); ctx.fillRect(col.x - 6 * col.s, colT.y, 12 * col.s, col.y - colT.y); }
        const cg = P3(cam, side * 105, 0, z0 + sp / 2);
        if (cg && cg.s > 0.12) {
          ctx.save(); ctx.translate(cg.x, cg.y); ctx.scale(cg.s * 1.6, cg.s * 1.6); ctx.globalAlpha = 0.4 + fade * 0.6;
          PR.cage(ctx, 0, 0, CREATURES[Math.abs(Math.floor(z0 / sp) + (side > 0 ? 1 : 0)) % 4], t, false);
          ctx.restore(); ctx.globalAlpha = 1;
          glow(cg.x, cg.y - 40 * cg.s, 30 * cg.s, 'rgba(255,210,100,0.25)');
        }
      }
    }
    // лепестки роз в воздухе
    for (let i = 0; i < 40; i++) {
      const life = (t * 0.2 + hash(i, 6)) % 1, x = (hash(i, 7) - 0.5) * 260 + Math.sin(t + i) * 20, y = -200 + life * 200, z = cam.z + 40 + hash(7, i) * 300;
      const p = P3(cam, x, y, z); if (!p) continue;
      ctx.fillStyle = `rgba(255,${90 + (i % 3) * 40},${140},${0.8 - life * 0.5})`; ctx.fillRect(p.x, p.y, 2.2 * p.s + 0.6, 1.4 * p.s + 0.6);
    }
  }
  // 6 — Зимний царский сад: снегопад в 3D, ели, замёрзший пруд, северное сияние
  function scene3dWinter(t) {
    skyGrad('#030b22', '#173263', '#7a9bd0'); stars(t, 70, 13);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let b = 0; b < 3; b++) {
      const ag = ctx.createLinearGradient(0, 20, 0, 110); ag.addColorStop(0, 'rgba(0,0,0,0)'); ag.addColorStop(0.5, ['rgba(80,255,180,0.22)', 'rgba(120,180,255,0.18)', 'rgba(200,120,255,0.14)'][b]); ag.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = ag; ctx.beginPath(); ctx.moveTo(0, 30 + b * 10);
      for (let x = 0; x <= VW; x += 12) ctx.lineTo(x, 30 + b * 12 + Math.sin(x * 0.02 + t * 0.6 + b) * 16);
      for (let x = VW; x >= 0; x -= 12) ctx.lineTo(x, 90 + b * 12 + Math.sin(x * 0.02 + t * 0.6 + b) * 16);
      ctx.fill();
    }
    ctx.restore();
    const cam = { x: Math.sin(t * 0.25) * 40, y: -50, z: t * 30, f: 230, hy: 140 };
    ctx.fillStyle = '#dfe9f8'; ctx.fillRect(0, 140, VW, H - 140);
    const pg = ctx.createLinearGradient(0, 150, 0, 210); pg.addColorStop(0, '#9cc4ec'); pg.addColorStop(1, '#5b84b8');
    ctx.fillStyle = pg; ctx.beginPath(); ctx.ellipse(VW / 2, 190, 170, 26, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 1; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(VW / 2 - 120 + i * 40, 178 + (i % 2) * 8); ctx.lineTo(VW / 2 - 90 + i * 40, 186 + (i % 3) * 5); ctx.stroke(); }
    const trees = [];
    for (let i = -8; i < 12; i++) for (const z of [0, 140, 280]) { const z0 = z + hash(z, i) * 60; trees.push({ x: i * 55 + hash(i, z) * 30, z: cam.z + 90 + (((z0 - cam.z) % 420) + 420) % 420, h: 70 + hash(i, z + 1) * 40, seed: i + z }); }
    trees.sort((a, b) => b.z - a.z);
    for (const tr0 of trees) {
      const p = P3(cam, tr0.x, 0, tr0.z); if (!p || p.x < -60 || p.x > VW + 60) continue;
      ctx.save(); ctx.translate(p.x, p.y); ctx.scale(p.s * 1.2, p.s * 1.2); PR.fir(ctx, 0, 0, tr0.h, tr0.seed, t); ctx.restore();
    }
    // ледяные фонари вдоль дорожки
    for (let k = 0; k < 8; k++) { const p = P3(cam, (k % 2 ? 1 : -1) * 60, 0, Math.floor(cam.z / 90) * 90 + k * 90 + 60); if (!p) continue; ctx.save(); ctx.translate(p.x, p.y); ctx.scale(p.s * 1.4, p.s * 1.4); PR.lantern(ctx, 0, 0, true, t, 'ice'); ctx.restore(); }
    // снег летит на камеру
    for (let i = 0; i < 140; i++) {
      const x = (hash(i, 1) - 0.5) * 500 + Math.sin(t * 0.7 + i) * 12, y = -((hash(i, 2) * 220 + t * 30 * (0.6 + hash(i, 3))) % 220), z = cam.z + 10 + hash(3, i) * 300;
      const p = P3(cam, x + cam.x, y, z); if (!p) continue;
      ctx.fillStyle = `rgba(255,255,255,${0.4 + p.s * 0.6})`; ctx.beginPath(); ctx.arc(p.x, p.y, Math.min(3, 0.6 + p.s * 1.6), 0, Math.PI * 2); ctx.fill();
    }
  }
  // 7 — Изумрудные джунгли: камера идёт по тропе между деревьями-великанами, летят попугаи
  function scene3dJungle(t) {
    skyGrad('#0b2a1c', '#1f6b45', '#2f8a4f');
    const cam = { x: Math.sin(t * 0.35) * 18, y: -52, z: t * 34, f: 230, hy: 132 };
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 5; i++) { const lx = VW * (0.15 + i * 0.18) + Math.sin(t * 0.3 + i) * 10; ctx.fillStyle = 'rgba(230,255,160,0.06)'; ctx.beginPath(); ctx.moveTo(lx, 0); ctx.lineTo(lx + 22, 0); ctx.lineTo(lx + 90, H); ctx.lineTo(lx + 40, H); ctx.closePath(); ctx.fill(); }
    ctx.restore();
    ctx.fillStyle = '#163d22'; ctx.fillRect(0, cam.hy, VW, H - cam.hy);
    // тропа
    const sp = 50, base = Math.floor(cam.z / sp) * sp;
    for (let k = 18; k >= 0; k--) {
      const z0 = base + k * sp, z1 = z0 + sp, fade = clamp(1 - k / 18, 0, 1);
      quad(P3(cam, -40, 0, z0), P3(cam, 40, 0, z0), P3(cam, 40, 0, z1), P3(cam, -40, 0, z1), shade('#8a6a3a', -0.55 + fade * 0.45));
    }
    // деревья, папоротники и лианы
    const objs = [];
    for (let i = 0; i < 30; i++) for (const side of [-1, 1]) {
      const z0 = i * 45 + hash(i, side + 3) * 30, z = cam.z + 30 + (((z0 - cam.z) % 1350) + 1350) % 1350;
      objs.push({ x: side * (70 + hash(i, side) * 120), z, seed: i * 3 + side, kind: hash(side, i) < 0.55 ? 'tree' : 'fern' });
    }
    objs.sort((a, b) => b.z - a.z);
    for (const o of objs) {
      const p = P3(cam, o.x, 0, o.z); if (!p || p.x < -120 || p.x > VW + 120) continue;
      const fog = clamp((o.z - cam.z) / 1300, 0, 1);
      ctx.save(); ctx.globalAlpha = 1 - fog * 0.6; ctx.translate(p.x, p.y); ctx.scale(p.s * 1.6, p.s * 1.6);
      if (o.kind === 'tree') PR.jungleTree(ctx, 0, 0, 90, o.seed, t); else PR.plant(ctx, 'fern', 0, 0, o.seed, t);
      ctx.restore();
    }
    for (let i = 0; i < 9; i++) { const lx = hash(i, 4) * VW + Math.sin(t + i) * 6; PR.liana(ctx, lx, 0, 40 + hash(4, i) * 60, t, i); }
    // попугаи пролетают через кадр
    for (let i = 0; i < 4; i++) {
      const k = (t * 0.12 + i * 0.27) % 1, px = -30 + k * (VW + 60), py = 50 + i * 22 + Math.sin(t * 3 + i) * 8;
      PR.parrot(ctx, px, py, t, 1, 1.4 - i * 0.15, true, i);
    }
    // светлячки
    for (let i = 0; i < 40; i++) { const fx = hash(i, 9) * VW + Math.sin(t + i) * 10, fy = 60 + hash(9, i) * (H - 80) + Math.cos(t * 0.8 + i) * 8, a = 0.4 + 0.6 * Math.abs(Math.sin(t * 2 + i)); glow(fx, fy, 6, `rgba(220,255,120,${a * 0.5})`); }
  }
  // 8 — Река водопадов: полёт над рекой к огромному водопаду с радугой
  function scene3dRiver(t) {
    skyGrad('#3f8fc8', '#a9e0f2', '#3f8f7a');
    const cam = { x: Math.sin(t * 0.25) * 20, y: -40, z: t * 45, f: 230, hy: 120 };
    // горы и водопад вдали
    for (let l = 0; l < 2; l++) { ctx.fillStyle = l ? '#4f7f86' : '#86b5cc'; ctx.beginPath(); ctx.moveTo(0, cam.hy); for (let x = 0; x <= VW; x += 20) ctx.lineTo(x, 50 + l * 30 + Math.abs(Math.sin((x + l * 90) * 0.013)) * 40); ctx.lineTo(VW, cam.hy); ctx.fill(); }
    const fx = VW / 2 - cam.x * 0.2;
    const fg = ctx.createLinearGradient(fx - 40, 0, fx + 40, 0); fg.addColorStop(0, 'rgba(210,245,255,0.5)'); fg.addColorStop(0.5, 'rgba(245,253,255,0.95)'); fg.addColorStop(1, 'rgba(210,245,255,0.5)');
    ctx.fillStyle = fg; ctx.fillRect(fx - 40, 50, 80, cam.hy - 46);
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1; for (let i = 0; i < 9; i++) { const off = (t * 80 + i * 13) % 30; ctx.beginPath(); ctx.moveTo(fx - 36 + i * 9, 50 + off); ctx.lineTo(fx - 36 + i * 9, cam.hy - 10); ctx.stroke(); }
    glow(fx, cam.hy - 4, 90, 'rgba(255,255,255,0.45)');
    ctx.save(); ctx.globalAlpha = 0.35; ctx.lineWidth = 5;
    ['#ff5d5d', '#ffb347', '#ffe066', '#7dd87d', '#6ab0ff', '#b38cff'].forEach((c, i) => { ctx.strokeStyle = c; ctx.beginPath(); ctx.arc(fx + 40, cam.hy + 20, 120 - i * 6, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke(); });
    ctx.restore();
    // вода в перспективе
    const sp = 40, base = Math.floor(cam.z / sp) * sp;
    for (let k = 22; k >= 0; k--) {
      const z0 = base + k * sp, z1 = z0 + sp, fade = clamp(1 - k / 22, 0, 1);
      quad(P3(cam, -400, 0, z0), P3(cam, 400, 0, z0), P3(cam, 400, 0, z1), P3(cam, -400, 0, z1), (k + Math.floor(z0 / sp)) % 2 ? shade('#1f8f9a', -0.3 + fade * 0.2) : shade('#2aa3a8', -0.3 + fade * 0.2));
      for (let j = 0; j < 3; j++) { const p = P3(cam, (hash(j, Math.floor(z0 / sp)) - 0.5) * 300, 0, z0 + 10); if (p) { ctx.fillStyle = 'rgba(230,255,255,0.6)'; ctx.fillRect(p.x - 6 * p.s, p.y, 12 * p.s, 1); } }
    }
    // берега с камышом
    for (const side of [-1, 1]) for (let k = 0; k < 14; k++) {
      const z = Math.floor(cam.z / 70) * 70 + k * 70 + (side > 0 ? 35 : 0), p = P3(cam, side * 180, 0, z); if (!p) continue;
      ctx.fillStyle = shade('#3f8f4a', -0.4 + clamp(1 - k / 14, 0, 1) * 0.3); ctx.beginPath(); ctx.ellipse(p.x + side * 40 * p.s, p.y, 70 * p.s, 14 * p.s, 0, 0, Math.PI * 2); ctx.fill();
      ctx.save(); ctx.translate(p.x, p.y); ctx.scale(p.s * 1.8, p.s * 1.8); PR.plant(ctx, 'reed', 0, 2, k, t); ctx.restore();
    }
    // кувшинки и выпрыгивающие рыбы
    for (let i = 0; i < 16; i++) {
      const z = cam.z + 40 + (((hash(i, 1) * 900 - cam.z * 0.0) % 900 + 900 - (cam.z % 900)) % 900), p = P3(cam, (hash(1, i) - 0.5) * 260, 0, z); if (!p || p.s < 0.15) continue;
      ctx.save(); ctx.translate(p.x, p.y); ctx.scale(p.s * 1.6, p.s * 1.6); PR.pad(ctx, 0, 6, t, 'lily', 0, i); ctx.restore();
    }
    for (let i = 0; i < 3; i++) { const k = (t * 0.4 + i * 0.33) % 1; if (k < 0.3) PR.fishJump(ctx, VW * (0.25 + i * 0.25), 190, k / 0.3, i % 2 ? '#ff9f1c' : '#ffd23f'); }
    // брызги-туман
    for (let i = 0; i < 50; i++) { const life = (t * 0.3 + hash(i, 3)) % 1; ctx.fillStyle = `rgba(255,255,255,${0.5 - life * 0.5})`; ctx.fillRect(fx + (hash(3, i) - 0.5) * 160 * life, cam.hy - 10 - life * 40, 1.5, 1.5); }
  }
  // 9 — Черепаший остров: камера плывёт к острову, рядом черепаха и дельфины
  function scene3dIsland(t) {
    skyGrad('#2b8fd6', '#8fd8f2', '#ffe7b8');
    const sx = VW * 0.25; glow(sx, 60, 70, 'rgba(255,245,200,0.5)'); ctx.fillStyle = '#fffbe0'; ctx.beginPath(); ctx.arc(sx, 60, 16, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < 5; i++) { const cx = ((i * 160 + t * 8) % (VW + 120)) - 60, cy = 30 + (i % 3) * 14; ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.beginPath(); ctx.ellipse(cx, cy, 34, 9, 0, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.ellipse(cx + 18, cy - 6, 20, 8, 0, 0, Math.PI * 2); ctx.fill(); }
    const cam = { x: Math.sin(t * 0.2) * 30, y: -36, z: t * 30, f: 230, hy: 128 };
    ctx.fillStyle = '#1f9fc0'; ctx.fillRect(0, cam.hy, VW, H - cam.hy);
    // остров приближается
    const iz = Math.max(160, 900 - t * 30), ip = P3({ x: cam.x, y: cam.y, z: 0, f: cam.f, hy: cam.hy }, 0, 0, iz);
    if (ip) {
      const s = ip.s;
      ctx.fillStyle = '#f0d898'; ctx.beginPath(); ctx.ellipse(ip.x, ip.y, 260 * s, 26 * s, 0, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#3f9e5a'; ctx.beginPath(); ctx.ellipse(ip.x + 10 * s, ip.y - 8 * s, 170 * s, 50 * s, 0, Math.PI, 0); ctx.fill();
      for (let k = 0; k < 6; k++) { ctx.save(); ctx.translate(ip.x - 150 * s + k * 60 * s, ip.y - 6 * s); ctx.scale(s * 2, s * 2); PR.palm(ctx, 0, 0, 60 + hash(k, 2) * 20, k, t, false); ctx.restore(); }
      ctx.save(); ctx.translate(ip.x + 60 * s, ip.y - 6 * s); ctx.scale(s * 1.6, s * 1.6); PR.chest(ctx, 0, 0, t, true); ctx.restore();
    }
    // волны
    const sp = 36, base = Math.floor(cam.z / sp) * sp;
    for (let k = 20; k >= 0; k--) {
      const z0 = base + k * sp; const pts = [];
      for (let x = -500; x <= 500; x += 50) { const p = P3(cam, x, Math.sin(x * 0.02 + t * 2 + z0 * 0.05) * 4, z0); if (p) pts.push(p); }
      if (pts.length < 2) continue;
      const fade = clamp(1 - k / 20, 0, 1);
      ctx.strokeStyle = `rgba(230,255,255,${0.2 + fade * 0.5})`; ctx.lineWidth = 0.6 + fade * 1.6;
      ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.stroke();
    }
    // черепаха и дельфин
    const tp = P3(cam, -60 + Math.sin(t * 0.5) * 30, 0, cam.z + 120);
    if (tp) PR.turtle(ctx, tp.x, tp.y, t, 1, tp.s * 2.2);
    const dk = (t * 0.3) % 1;
    if (dk < 0.5) { const dx = VW * 0.7, dy = 170 - Math.sin(dk * 2 * Math.PI) * 30; ctx.save(); ctx.translate(dx + dk * 80, dy); ctx.rotate(-0.6 + dk * 2.4); ctx.fillStyle = '#5a7f9e'; ctx.beginPath(); ctx.ellipse(0, 0, 18, 6, 0, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.moveTo(-2, -5); ctx.lineTo(-6, -12); ctx.lineTo(3, -5); ctx.fill(); ctx.beginPath(); ctx.moveTo(-17, 0); ctx.lineTo(-24, -5); ctx.lineTo(-24, 5); ctx.fill(); ctx.restore(); }
    // чайки
    ctx.strokeStyle = 'rgba(60,60,70,0.7)'; ctx.lineWidth = 1.2;
    for (let i = 0; i < 6; i++) { const gx = ((i * 90 + t * 24) % (VW + 40)) - 20, gy = 70 + hash(i, 8) * 40 + Math.sin(t * 2 + i) * 5, w = Math.sin(t * 7 + i) * 3; ctx.beginPath(); ctx.moveTo(gx - 6, gy - w); ctx.quadraticCurveTo(gx - 2, gy - 4, gx, gy); ctx.quadraticCurveTo(gx + 2, gy - 4, gx + 6, gy - w); ctx.stroke(); }
  }
  // 10 — Дворец песен: камера приближается к золотому дворцу, музыканты играют, гремит салют
  function scene3dSongs(t) {
    skyGrad('#120a3a', '#4a1f6e', '#d9774a'); stars(t, 80, 21);
    for (let i = 0; i < 6; i++) { const k = (t * 0.45 + i / 6) % 1; PR.firework(ctx, hash(i, Math.floor(t * 0.45 + i / 6)) * VW, 30 + hash(Math.floor(t * 0.45 + i / 6), i) * 60, k, ['#ffd23f', '#7de2fc', '#ff5d8f', '#9be564', '#c77dff', '#ffffff'][i]); }
    const cam = { x: Math.sin(t * 0.3) * 16, y: -50, z: t * 26, f: 230, hy: 140 };
    // дворец на горизонте
    const px = VW / 2 - cam.x * 0.1, base = cam.hy;
    ctx.fillStyle = '#3a1f5a'; ctx.fillRect(px - 150, base - 50, 300, 50);
    for (const [dx, w, h] of [[0, 80, 66], [-95, 44, 40], [95, 44, 40]]) {
      ctx.fillStyle = '#e6b422'; ctx.beginPath(); ctx.moveTo(px + dx - w / 2, base - 50);
      ctx.bezierCurveTo(px + dx - w * 0.62, base - 50 - h * 0.55, px + dx - w * 0.12, base - 50 - h * 0.8, px + dx, base - 50 - h);
      ctx.bezierCurveTo(px + dx + w * 0.12, base - 50 - h * 0.8, px + dx + w * 0.62, base - 50 - h * 0.55, px + dx + w / 2, base - 50); ctx.fill();
    }
    for (const dx of [-165, 165]) { ctx.fillStyle = '#4a2a6e'; ctx.fillRect(px + dx - 7, base - 120, 14, 120); ctx.fillStyle = '#e6b422'; ctx.beginPath(); ctx.ellipse(px + dx, base - 122, 9, 11, 0, 0, Math.PI * 2); ctx.fill(); }
    for (let i = 0; i < 10; i++) { ctx.fillStyle = `rgba(255,${200 + hash(i, 2) * 40},120,${0.6 + 0.4 * Math.sin(t * 3 + i)})`; ctx.fillRect(px - 130 + i * 28, base - 34, 6, 14); }
    glow(px, base - 60, 160, 'rgba(255,200,100,0.25)');
    // мраморная аллея с фонтанами
    const sp = 60, b0 = Math.floor(cam.z / sp) * sp;
    for (let k = 16; k >= 0; k--) {
      const z0 = b0 + k * sp, z1 = z0 + sp, fade = clamp(1 - k / 16, 0, 1);
      quad(P3(cam, -220, 0, z0), P3(cam, 220, 0, z0), P3(cam, 220, 0, z1), P3(cam, -220, 0, z1), shade((k + Math.floor(z0 / sp)) % 2 ? '#e8dcf4' : '#c9b4de', -0.65 + fade * 0.5));
    }
    const objs = [];
    for (let k = 0; k < 12; k++) for (const side of [-1, 1]) objs.push({ x: side * 120, z: b0 + k * sp + 30, kind: k % 3 === 0 ? 'fountain' : 'cypress', seed: k * 2 + side });
    for (const [i, kind] of [[0, 'dombra'], [1, 'kobyz'], [2, 'sybyzgy']]) objs.push({ x: -60 + i * 60, z: cam.z + 260 - ((t * 26) % 60) * 0 + i * 10, kind: 'mus', mk: kind, seed: i });
    objs.sort((a, b) => b.z - a.z);
    for (const o of objs) {
      const p = P3(cam, o.x, 0, o.z); if (!p || p.x < -80 || p.x > VW + 80) continue;
      ctx.save(); ctx.translate(p.x, p.y); ctx.scale(p.s * 1.7, p.s * 1.7);
      if (o.kind === 'fountain') PR.fountain(ctx, 0, 0, t, o.seed); else if (o.kind === 'cypress') PR.cypress(ctx, 0, 0, 60, o.seed); else PR.musician(ctx, 0, 0, t, o.mk, true, o.seed === 2 ? -1 : 1);
      ctx.restore();
    }
  }
  // ───────────── Главы версии 6: пять новых миров, у каждого четыре варианта света и камеры ─────────────
  function objsAlong(cam, n, spread, near, len, seedK, kindFn) {
    const objs = [];
    for (let i = 0; i < n; i++) for (const side of [-1, 1]) {
      const z0 = i * (len / n) + hash(i, side + seedK) * 30, z = cam.z + 30 + (((z0 - cam.z) % len) + len) % len;
      objs.push({ x: side * (near + hash(i, side + seedK * 3) * spread), z, seed: i * 3 + side + seedK, side, kind: kindFn(i, side) });
    }
    return objs.sort((a, b) => b.z - a.z);
  }
  function drawObj3d(cam, o, len, sc, fn) {
    if (o.z - cam.z < 90) return; // слишком близко к камере — не раздуваем на весь экран
    const p = P3(cam, o.x, o.y || 0, o.z); if (!p || p.x < -140 || p.x > VW + 140) return;
    const fog = clamp((o.z - cam.z) / (len - 50), 0, 1);
    ctx.save(); ctx.globalAlpha = 1 - fog * 0.7; ctx.translate(p.x, p.y); ctx.scale(p.s * sc, p.s * sc); fn(o); ctx.restore();
  }
  // 12–15 — Кристальные пещеры: полёт по тоннелю среди светящихся друз
  function scene3dCrystal(t, v) {
    skyGrad(['#0c0620', '#06101e', '#140620', '#0a0a24'][v], ['#2a1458', '#123a5a', '#3a1450', '#24124a'][v], '#120a2a');
    const cam = { x: Math.sin(t * 0.4 + v) * 16, y: -46, z: t * (30 + v * 4), f: 230, hy: 134 };
    ctx.fillStyle = '#1a0e38'; ctx.fillRect(0, cam.hy, VW, H - cam.hy);
    const sp = 50, base = Math.floor(cam.z / sp) * sp;
    for (let k = 18; k >= 0; k--) { const z0 = base + k * sp, z1 = z0 + sp, f = clamp(1 - k / 18, 0, 1); quad(P3(cam, -70, 0, z0), P3(cam, 70, 0, z0), P3(cam, 70, 0, z1), P3(cam, -70, 0, z1), shade(v === 2 ? '#2a6a8a' : '#4a2a8a', -0.6 + f * 0.45)); }
    // подземная река посередине
    if (v === 2) for (let k = 18; k >= 0; k--) { const z0 = base + k * sp; const a = P3(cam, -18, 0, z0), b = P3(cam, 18, 0, z0 + sp); if (a && b) { ctx.fillStyle = `rgba(125,226,252,${0.12 + 0.08 * Math.sin(t * 3 + k)})`; ctx.fillRect(Math.min(a.x, b.x), b.y, Math.abs(a.x - b.x) + 8, a.y - b.y); } }
    for (const o of objsAlong(cam, 24, 90, 70, 1200, 5 + v, (i) => (i % 3 ? 'cluster' : 'stal'))) drawObj3d(cam, o, 1200, 1.7, () => { if (o.kind === 'cluster') PR.crystalCluster(ctx, 0, 0, o.seed, t); else { ctx.fillStyle = '#3a2470'; ctx.beginPath(); ctx.moveTo(-10, -140); ctx.lineTo(10, -140); ctx.lineTo(0, -60 - hash(o.seed, 2) * 40); ctx.closePath(); ctx.fill(); } });
    for (let i = 0; i < 5 + v; i++) { const k = (t * 0.1 + i * 0.21) % 1; PR.bat(ctx, -20 + k * (VW + 40), 40 + i * 14 + Math.sin(t * 4 + i) * 6, t, 1, i, 1.3 - i * 0.1); }
    for (let i = 0; i < 36; i++) { const fx = hash(i, 9 + v) * VW, fy = hash(9 + v, i) * H * 0.8, a = 0.3 + 0.7 * Math.abs(Math.sin(t * 2 + i)); glow(fx, fy, 5, i % 2 ? `rgba(180,140,255,${a * 0.5})` : `rgba(125,226,252,${a * 0.5})`); }
  }
  // 16–19 — Великая степь: камера скользит над ковылём, бегут табуны, парит беркут
  function scene3dSteppe(t, v) {
    const night = v === 3, sunset = v === 1;
    skyGrad(night ? '#0a1030' : sunset ? '#3a2a6a' : '#2f7fd0', night ? '#3a2a6a' : sunset ? '#f08a4b' : '#9fd3f0', night ? '#5a3a2a' : '#e8c878');
    if (night) stars(t, 80, 11);
    const sx = VW * (sunset ? 0.3 : 0.78); glow(sx, sunset ? 110 : 46, 70, night ? 'rgba(220,230,255,0.35)' : 'rgba(255,240,190,0.55)');
    ctx.fillStyle = night ? '#f4f1e0' : '#fff6d0'; ctx.beginPath(); ctx.arc(sx, sunset ? 110 : 46, night ? 11 : 15, 0, Math.PI * 2); ctx.fill();
    const cam = { x: Math.sin(t * 0.25 + v) * 30, y: -40, z: t * 60, f: 220, hy: 128 };
    // горы
    ctx.fillStyle = night ? '#2a2450' : 'rgba(110,130,180,0.9)'; ctx.beginPath(); ctx.moveTo(0, cam.hy);
    for (let x = 0; x <= VW; x += 24) ctx.lineTo(x, cam.hy - 18 - Math.abs(Math.sin((x + v * 90 - cam.x) * 0.013)) * 34); ctx.lineTo(VW, cam.hy); ctx.fill();
    ctx.fillStyle = night ? '#3a3020' : '#d6bc6a'; ctx.fillRect(0, cam.hy, VW, H - cam.hy);
    const sp = 40, base = Math.floor(cam.z / sp) * sp;
    for (let k = 22; k >= 0; k--) { const z0 = base + k * sp, f = clamp(1 - k / 22, 0, 1); const a = P3(cam, -400, 0, z0), b = P3(cam, 400, 0, z0); if (a && b) { ctx.fillStyle = shade(night ? '#4a3a26' : '#e0c878', -0.25 + f * 0.2 + (k % 2) * 0.04); ctx.fillRect(0, b.y, VW, 3); } }
    for (const o of objsAlong(cam, 14, 160, 60, 1400, 7 + v, (i) => (i % 4 === 0 ? 'yurt' : i % 4 === 2 ? 'horse' : 'grass'))) drawObj3d(cam, o, 1400, 1.8, () => { if (o.kind === 'yurt') PR.yurt(ctx, 0, 0, o.seed, t); else if (o.kind === 'horse') PR.horse(ctx, 0, 0, t, o.side, 'run', o.seed, ['#8b5a2b', '#5a3a1a', '#d9b98a'][o.seed % 3]); else PR.plant(ctx, 'grass', 0, 0, o.seed, t); });
    PR.eagleGlide(ctx, VW * 0.5 + Math.sin(t * 0.5) * VW * 0.3, 52 + Math.sin(t * 0.8) * 10, 2.2, t);
    for (let i = 0; i < 20; i++) { const ph = (t * 0.5 + i * 0.05) % 1; ctx.strokeStyle = `rgba(255,255,255,${0.25 * (1 - ph)})`; ctx.beginPath(); const yy = 140 + hash(i, 3) * 120; ctx.moveTo(ph * VW, yy); ctx.lineTo(ph * VW + 30, yy - 2); ctx.stroke(); }
  }
  // 20–23 — Небесные острова: полёт сквозь облака мимо парящих скал
  function scene3dSky(t, v) {
    skyGrad(['#3f7fe0', '#5a4ac0', '#2a5ab0', '#7a3a90'][v], ['#9fd0ff', '#ffb3d1', '#9fe0ff', '#ff9a6a'][v], '#ffe2f0');
    glow(VW * 0.25, 46, 80, 'rgba(255,250,220,0.5)');
    for (let i = 0; i < 6; i++) { ctx.strokeStyle = ['rgba(255,80,80,0.25)', 'rgba(255,160,60,0.25)', 'rgba(255,230,80,0.25)', 'rgba(90,220,120,0.25)', 'rgba(80,160,255,0.25)', 'rgba(160,100,255,0.25)'][i]; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(VW * 0.62, H * 1.1, 230 - i * 6, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); }
    const cam = { x: Math.sin(t * 0.3 + v) * 40, y: -20 + Math.sin(t * 0.5) * 10, z: t * 70, f: 220, hy: 140 };
    const objs = [];
    for (let i = 0; i < 26; i++) { const z0 = i * 60 + hash(i, v) * 40, z = cam.z + 30 + (((z0 - cam.z) % 1560) + 1560) % 1560; objs.push({ x: (hash(i, 3 + v) - 0.5) * 420, y: (hash(v, i) - 0.5) * 120, z, seed: i, kind: i % 3 ? 'cloud' : 'isle' }); }
    objs.sort((a, b) => b.z - a.z);
    for (const o of objs) drawObj3d(cam, o, 1560, 2.0, () => {
      if (o.kind === 'cloud') { PR.cloudPad(ctx, 0, 0, t, 0, o.seed); PR.cloudPad(ctx, 18, 4, t, 0, o.seed + 1); }
      else { ctx.fillStyle = '#8a7ab0'; ctx.beginPath(); ctx.moveTo(-30, 0); ctx.lineTo(30, 0); ctx.lineTo(8, 38); ctx.lineTo(-6, 44); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#7ac86a'; ctx.beginPath(); ctx.ellipse(0, 0, 32, 7, 0, 0, Math.PI * 2); ctx.fill(); PR.skyTree(ctx, -6, 0, o.seed, t); PR.starPiece(ctx, 14, 0, t, o.seed); }
    });
  }
  // 24–27 — Базар Шёлкового пути: прогулка между лавками под гирляндами фонарей
  function scene3dBazaar(t, v) {
    const eve = v >= 2;
    skyGrad(eve ? '#1a1040' : '#f08a4b', eve ? '#7a3a6a' : '#ffc46b', eve ? '#3a1a2a' : '#f6dca0');
    if (eve) stars(t, 50, 17);
    const cam = { x: Math.sin(t * 0.3) * 10, y: -42, z: t * 34, f: 230, hy: 132 };
    // купола в конце улицы
    const dx = VW / 2 - cam.x * 0.1;
    ctx.fillStyle = eve ? '#2a1a3a' : 'rgba(170,100,60,0.9)'; ctx.fillRect(dx - 70, 80, 140, 52);
    ctx.fillStyle = eve ? '#1a4a6a' : '#2a9db0'; ctx.beginPath(); ctx.ellipse(dx, 80, 36, 30, 0, Math.PI, 0); ctx.fill();
    for (const m of [-64, 64]) { ctx.fillStyle = eve ? '#2a1a3a' : '#b8743e'; ctx.fillRect(dx + m - 6, 40, 12, 92); ctx.fillStyle = eve ? '#1a4a6a' : '#2a9db0'; ctx.beginPath(); ctx.arc(dx + m, 40, 7, Math.PI, 0); ctx.fill(); }
    ctx.fillStyle = eve ? '#3a2030' : '#c89a64'; ctx.fillRect(0, cam.hy, VW, H - cam.hy);
    const sp = 40, base = Math.floor(cam.z / sp) * sp;
    for (let k = 20; k >= 0; k--) { const z0 = base + k * sp, z1 = z0 + sp, f = clamp(1 - k / 20, 0, 1); quad(P3(cam, -50, 0, z0), P3(cam, 50, 0, z0), P3(cam, 50, 0, z1), P3(cam, -50, 0, z1), (k + Math.floor(cam.z / sp)) % 2 ? shade('#2a9db0', -0.5 + f * 0.4) : shade('#f6e0b0', -0.5 + f * 0.4)); }
    for (const o of objsAlong(cam, 16, 30, 70, 1000, 9 + v, (i) => (i % 4 === 1 ? 'merchant' : 'stall'))) drawObj3d(cam, o, 1000, 1.9, () => { if (o.kind === 'stall') PR.stall(ctx, 0, 0, o.seed, t); else PR.merchant(ctx, 0, 0, t, o.seed % 3, true, -o.side); });
    for (let i = 0; i < 24; i++) { const z = cam.z + 120 + i * 40 - (cam.z % 40); const p = P3(cam, (i % 2 ? -1 : 1) * 30, -110, z); if (!p) continue; glow(p.x, p.y, 14 * p.s * 4, eve ? 'rgba(255,140,80,0.5)' : 'rgba(255,200,120,0.3)'); ctx.fillStyle = ['#ff5d8f', '#ffd23f', '#2ec4b6'][i % 3]; ctx.beginPath(); ctx.ellipse(p.x, p.y, 4 * p.s * 4, 5 * p.s * 4, 0, 0, Math.PI * 2); ctx.fill(); }
  }
  // 28–31 — Замок теней: лунная ночь, шпили, свечи в окнах и призраки
  function scene3dShadow(t, v) {
    skyGrad('#05040c', ['#2a1f4a', '#1a2a4a', '#3a1a3a', '#2a1a2a'][v], '#0a0814'); stars(t, 70, 23 + v);
    const mx = VW * 0.72; glow(mx, 50, 70, 'rgba(200,210,255,0.35)'); ctx.fillStyle = '#e8ecff'; ctx.beginPath(); ctx.arc(mx, 50, 16, 0, Math.PI * 2); ctx.fill();
    const cam = { x: Math.sin(t * 0.2 + v) * 14, y: -50, z: t * 26, f: 240, hy: 140 };
    // силуэт замка
    const cx = VW / 2 - cam.x * 0.2, by = 140;
    ctx.fillStyle = '#0c0a18';
    ctx.fillRect(cx - 90, by - 50, 180, 50);
    for (const [ox, hh, w] of [[-90, 90, 22], [-40, 120, 26], [0, 150, 30], [40, 110, 24], [88, 80, 20]]) { ctx.fillRect(cx + ox - w / 2, by - hh, w, hh); ctx.beginPath(); ctx.moveTo(cx + ox - w / 2 - 3, by - hh); ctx.lineTo(cx + ox, by - hh - w * 1.1); ctx.lineTo(cx + ox + w / 2 + 3, by - hh); ctx.fill(); }
    for (let i = 0; i < 14; i++) { const wx = cx - 80 + hash(i, 4) * 160, wy = by - 20 - hash(4, i) * 110, a = 0.5 + 0.5 * Math.sin(t * 3 + i); ctx.fillStyle = `rgba(255,190,90,${a})`; ctx.fillRect(wx, wy, 3, 5); }
    ctx.fillStyle = '#100c1c'; ctx.fillRect(0, cam.hy, VW, H - cam.hy);
    const sp = 45, base = Math.floor(cam.z / sp) * sp;
    for (let k = 18; k >= 0; k--) { const z0 = base + k * sp, z1 = z0 + sp, f = clamp(1 - k / 18, 0, 1); quad(P3(cam, -36, 0, z0), P3(cam, 36, 0, z0), P3(cam, 36, 0, z1), P3(cam, -36, 0, z1), shade('#3a3456', -0.6 + f * 0.4)); }
    for (const o of objsAlong(cam, 14, 60, 60, 1100, 13 + v, (i) => (i % 2 ? 'candle' : 'tree'))) drawObj3d(cam, o, 1100, 1.8, () => { if (o.kind === 'candle') PR.candelabra(ctx, 0, 0, o.seed, t); else { ctx.strokeStyle = '#1a1428'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-2, -40); ctx.lineTo(-14, -60); ctx.moveTo(-2, -40); ctx.lineTo(10, -66); ctx.moveTo(4, -52); ctx.lineTo(18, -56); ctx.stroke(); } });
    for (let i = 0; i < 3 + v; i++) { const k = (t * 0.07 + i * 0.3) % 1; PR.ghost(ctx, -30 + k * (VW + 60), 90 + i * 20 + Math.sin(t * 2 + i) * 10, t, 0.5 + 0.4 * Math.sin(t + i), 1, i); }
    for (let i = 0; i < 30; i++) { const ph = (t * 0.05 + hash(i, 2)) % 1; ctx.fillStyle = `rgba(180,170,220,${0.15 * Math.sin(ph * Math.PI)})`; ctx.fillRect(hash(i, 5) * VW, H - ph * H * 0.6, 40, 2); }
  }
  const W6 = [scene3dCrystal, scene3dSteppe, scene3dSky, scene3dBazaar, scene3dShadow];
  const SCENES_V6 = Array.from({ length: 20 }, (_, i) => (t) => W6[Math.floor(i / 4)](t, i % 4));
  const SCENES3D = [scene3dCity, scene3dPalace, scene3dGarden, scene3dForge, scene3dOasis, scene3dZoo, scene3dWinter, scene3dJungle, scene3dRiver, scene3dIsland, scene3dSongs, ...SCENES_V6, scene3dTower];
  function renderChapter() {
    ctx.setTransform(K, 0, 0, K, 0, 0); buttons.length = 0;
    const c = chapter; if (!c) return;
    SCENES3D[c.idx](menuT);
    const ch = I18N[lang].chapters[c.idx];
    if (fxMode !== 'off') PR.film(ctx, VW, H, menuT, 1, 0.5);
    // киношные полосы и текст
    ctx.fillStyle = 'rgba(0,0,0,0.85)'; ctx.fillRect(0, 0, VW, 18);
    const g = ctx.createLinearGradient(0, H - 112, 0, H); g.addColorStop(0, 'rgba(5,3,12,0)'); g.addColorStop(0.3, 'rgba(5,3,12,0.82)'); g.addColorStop(1, 'rgba(5,3,12,0.95)');
    ctx.fillStyle = g; ctx.fillRect(0, H - 112, VW, 112);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const a = clamp(menuT * 1.5, 0, 1); ctx.globalAlpha = a;
    text(ch.title, VW / 2, H - 92, 15, '#ffd23f', true);
    ch.lines.forEach((l, i) => { ctx.globalAlpha = clamp((menuT - 0.6 - i * 0.7) * 2, 0, 1); text(l, VW / 2, H - 72 + i * 13, 10.5, '#f4ead2', false); });
    ctx.globalAlpha = 1;
    if (menuT > 1) { menuSel = 0; drawButtonList([{ label: I18N[lang].chapterNext, act: endChapter }], VW - 70, H - 20, 100, 20, 0); }
    // титр немого кино в начале главы
    if (fxMode !== 'off' && menuT < 1.6) {
      const k = menuT < 1.1 ? 1 : 1 - (menuT - 1.1) / 0.5;
      PR.intertitle(ctx, VW, H, k);
      ctx.globalAlpha = k; text(ch.title, VW / 2, H / 2, 16, '#e9d8b0', true); ctx.globalAlpha = 1;
      PR.film(ctx, VW, H, menuT, 1, 0.8);
    }
  }
  function renderTitle() {
    ctx.setTransform(K, 0, 0, K, 0, 0);
    buttons.length = 0;
    drawSkyScene(menuT, false);
    const cx = VW / 2;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `bold ${lang === 'en' ? 26 : 30}px "Trebuchet MS", "Segoe UI", Roboto, sans-serif`;
    const tg = ctx.createLinearGradient(0, 22, 0, 52); tg.addColorStop(0, '#fff6c2'); tg.addColorStop(0.5, '#ffd23f'); tg.addColorStop(1, '#e07a1f');
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillText(tr('title'), cx + 2, 40);
    ctx.fillStyle = tg; ctx.fillText(tr('title'), cx, 38);
    text(tr('subtitle'), cx, 62, 12, '#7de2fc', true);
    // герой на титуле
    drawFigure(cx - 190, 236, 1, sampleAnim('idle', menuT), heroPal(), { sheath: true });
    drawPetPreview(cx - 190, 236, menuT);
    // изучаемый язык
    const chip = `${tr('learning')}: ${LRN.NATIVE[target]} · ${tr('change')} ▸`;
    ctx.font = 'bold 10px "Trebuchet MS", Roboto, sans-serif';
    const cw = ctx.measureText(chip).width + 20;
    buttons.push({ x: cx - cw / 2, y: 72, w: cw, h: 18, act: () => startPick(false) });
    ctx.fillStyle = 'rgba(46,196,182,0.85)'; roundRect(cx - cw / 2, 72, cw, 18, 9); ctx.fill();
    text(chip, cx, 81.5, 10, '#06201c', true);
    menuItems = titleMenu();
    const rows = 4, w = 142, h = 24;
    menuItems.forEach((it, i) => {
      const col = Math.floor(i / rows), row = i % rows;
      const x = cx - (w * 1.5 + 6) + col * (w + 6), y = 98 + row * 30, sel = i === menuSel;
      uiButton(x, y, w, h, it.label, it.act, sel ? 'gold' : 'dark', fitSize(it.label, 11, w - 10));
    });
    drawLangChips(8);
    PR.coin(ctx, 20, 16, menuT); text(String(wallet), 30, 16.5, 11, '#ffe08a', true, 'left');
    const st = LRN.stars(target).reduce((a, b) => a + (b || 0), 0);
    text(`${tr('learnedWords')(LRN.learnedCount(target))} · ★ ${st}/${LEVELS.length * 3}`, VW - 12, H - 9, 8.5, 'rgba(255,255,255,0.65)', false, 'right');
    text('v4.0', 18, H - 8, 8, 'rgba(255,255,255,0.4)', false, 'left');
  }
  function renderTextScreen(lines, title) {
    ctx.setTransform(K, 0, 0, K, 0, 0);
    buttons.length = 0;
    drawSkyScene(menuT, false);
    ctx.fillStyle = 'rgba(8,4,20,0.78)'; roundRect(20, 14, VW - 40, H - 28, 10); ctx.fill();
    ctx.strokeStyle = 'rgba(255,210,63,0.6)'; roundRect(20, 14, VW - 40, H - 28, 10); ctx.stroke();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    text(title, VW / 2, 32, 15, '#ffd23f', true);
    lines.forEach((l, i) => text(l, VW / 2, 56 + i * 17, lines.length > 7 ? 9.5 : 11, '#f4ead2', false));
    menuSel = 0;
    const startNow = scene === 'story' && storyStart;
    drawButtonList([{ label: startNow ? tr('next') : tr('back'), act: () => { if (startNow) { storyStart = false; newGame(); } else scene = 'title'; } }], VW / 2, H - 46, 120, 22, 0);
  }
  function renderStory() {
    ctx.setTransform(K, 0, 0, K, 0, 0); buttons.length = 0;
    scene3dCity(menuT);
    ctx.fillStyle = 'rgba(8,4,20,0.66)'; roundRect(30, 16, VW - 60, H - 32, 10); ctx.fill();
    ctx.strokeStyle = 'rgba(255,210,63,0.6)'; ctx.lineWidth = 1; roundRect(30, 16, VW - 60, H - 32, 10); ctx.stroke();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    text(tr('story'), VW / 2, 34, 15, '#ffd23f', true);
    tr('storyText').forEach((l, i) => { ctx.globalAlpha = clamp((menuT - i * 0.35) * 2, 0, 1); text(l, VW / 2, 58 + i * 17, 11, '#f4ead2', false); });
    ctx.globalAlpha = 1; menuSel = 0;
    const startNow = storyStart;
    drawButtonList([{ label: startNow ? tr('next') : tr('back'), act: () => { if (startNow) { storyStart = false; newGame(); } else { scene = 'title'; SND.startMusic(); } } }], VW / 2, H - 40, 120, 22, 0);
  }
  function renderPick() {
    ctx.setTransform(K, 0, 0, K, 0, 0);
    buttons.length = 0;
    drawSkyScene(menuT, false);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    text(tr('chooseTarget'), VW / 2, 40, 18, '#ffd23f', true);
    const items = pickItems();
    items.forEach((it, i) => uiButton(VW / 2 - 120, 70 + i * 40, 240, 32, it.label, it.act, i === menuSel ? 'gold' : 'dark', i < items.length - 1 ? 14 : 11));
    drawLangChips(8);
  }
  function renderDict() {
    ctx.setTransform(K, 0, 0, K, 0, 0);
    buttons.length = 0;
    drawSkyScene(menuT, false);
    ctx.fillStyle = 'rgba(8,4,20,0.85)'; roundRect(16, 10, VW - 32, H - 20, 10); ctx.fill();
    ctx.strokeStyle = 'rgba(255,210,63,0.6)'; roundRect(16, 10, VW - 32, H - 20, 10); ctx.stroke();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const cx = VW / 2, pg = dictPage, ids = LRN.LEVEL_WORDS[pg], np = LEVELS.length;
    text(`${tr('dictionary')} · ${LRN.NATIVE[target]}`, cx, 26, 14, '#ffd23f', true);
    text(`${pg + 1}/${np} · ${LRN.TOPICS[pg][lang]} · ${tr('levelNames')[pg]}`, cx, 44, 10.5, '#7de2fc', true);
    const st = LRN.stars(target)[pg] || 0;
    for (let i = 0; i < 3; i++) starShape(cx - 14 + i * 14, 58, 5, i < st);
    // вкладки «Слова» / «Фразы»
    [tr('tabWords'), tr('tabPhrases')].forEach((lab, i) => uiButton(i ? VW - 112 : 30, 18, 82, 18, lab, () => { dictTab = i; }, dictTab === i ? 'gold' : 'dark', 9.5));
    if (dictTab === 1) {
      LRN.PHRASES[pg].forEach((ph, i) => {
        const x = cx - 186, y = 70 + i * 38, w = 372, h = 34, open = LRN.phraseUnlocked(target, pg, i);
        ctx.fillStyle = open ? 'rgba(46,196,182,0.14)' : 'rgba(255,255,255,0.05)'; roundRect(x, y, w, h, 6); ctx.fill();
        if (!open) { text(tr('lockedPhrase'), cx, y + h / 2, 10.5, 'rgba(255,255,255,0.35)', true); return; }
        buttons.push({ x, y, w, h, act: () => sayQ({ phrase: true, id: LRN.phraseId(pg, i) }) });
        ctx.textAlign = 'left'; fitTextL(ph[target], x + 10, y + 12, 12, '#ffd23f', true, w - 40);
        fitTextL(ph[lang], x + 10, y + 26, 9.5, '#f4ead2', false, w - 40);
        ctx.textAlign = 'center'; speakerIconDraw(x + w - 16, y + h / 2);
      });
    } else ids.forEach((id, i) => {
      const col = i % 2, row = Math.floor(i / 2), w = 180, h = 34;
      const x = col ? cx + 6 : cx - 6 - w, y = 70 + row * 38, m = LRN.mastery(target, id);
      ctx.fillStyle = m >= 0 ? 'rgba(46,196,182,0.14)' : 'rgba(255,255,255,0.05)'; roundRect(x, y, w, h, 6); ctx.fill();
      if (m < 0) { text(tr('locked'), x + w / 2, y + h / 2, 11, 'rgba(255,255,255,0.35)', true); return; }
      buttons.push({ x, y, w, h, act: () => say(id) });
      text(WD[id][target], x + 10, y + 12, 12.5, '#ffd23f', true, 'left');
      text(WD[id][lang], x + 10, y + 26, 9.5, '#f4ead2', false, 'left');
      for (let k = 0; k < 3; k++) gem(x + w - 34 + k * 10, y + h / 2, 4, k < m, '#7dffb3');
      ctx.textAlign = 'center';
    });
    uiButton(24, H / 2 - 16, 26, 32, '◀', () => { dictPage = (dictPage + np - 1) % np; }, 'dark', 12);
    uiButton(VW - 50, H / 2 - 16, 26, 32, '▶', () => { dictPage = (dictPage + 1) % np; }, 'dark', 12);
    text(`${tr('learnedWords')(LRN.learnedCount(target))} · ${tr('tapToHear')}`, cx, 228, 9, '#c9b8e8', false);
    uiButton(cx - 50, 238, 100, 20, tr('back'), () => { scene = 'title'; }, 'gold', 10);
  }
  // ───────────── Гардероб ─────────────
  function wardList() {
    if (wardTab === 0) return Object.keys(SKINS).map((id) => ({ cat: 'skin', id, price: SKINS[id].price, name: I18N[lang].skinNames[id] }));
    if (wardTab === 1) return Object.keys(TRAILS).map((id) => ({ cat: 'trail', id, price: TRAILS[id].price, name: I18N[lang].trailNames[id] }));
    return Object.keys(PETS).map((id) => ({ cat: 'pet', id, price: PETS[id].price, name: I18N[lang].petNames[id === 'nopet' ? 'none' : id] }));
  }
  function wardAct(it) {
    if (!it) return;
    if (!owned.has(it.id)) {
      if (wallet < it.price) { toast = { text: tr('notEnough'), t: 2 }; SND.play('wrong'); return; }
      addCoins(-it.price); owned.add(it.id); store.set('owned', [...owned]); SND.play('buy');
    }
    equip[it.cat] = it.id; store.set('equip', equip); pet = null;
  }
  function drawPetPreview(x, fy, t) {
    if (equip.pet === 'eagle') PR.eagle(ctx, x - 20, fy - 84 + Math.sin(t * 2) * 4, t, 1);
    else if (equip.pet === 'monkey') PR.monkey(ctx, x - 28, fy - 16 - Math.abs(Math.sin(t * 3)) * 3, t, 1, 1, 0.7);
    else if (equip.pet === 'parrot') PR.parrot(ctx, x - 20, fy - 78 + Math.sin(t * 2) * 4, t, 1, 0.9, Math.sin(t * 1.3) > 0.6, 0);
  }
  function renderWardrobe() {
    ctx.setTransform(K, 0, 0, K, 0, 0); buttons.length = 0;
    drawSkyScene(menuT, false);
    ctx.fillStyle = 'rgba(8,4,20,0.85)'; roundRect(16, 10, VW - 32, H - 20, 10); ctx.fill();
    ctx.strokeStyle = 'rgba(255,210,63,0.6)'; ctx.lineWidth = 1; roundRect(16, 10, VW - 32, H - 20, 10); ctx.stroke();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    text(tr('wardrobe'), VW / 2, 26, 15, '#ffd23f', true);
    PR.coin(ctx, VW - 70, 26, menuT); text(String(wallet), VW - 60, 26.5, 12, '#ffe08a', true, 'left');
    // витрина: герой с выбранным нарядом машет мечом
    const px = 96, fy = 190;
    ctx.fillStyle = 'rgba(255,255,255,0.05)'; roundRect(30, 44, 132, 164, 10); ctx.fill();
    const sw = (menuT % 2.2) / 2.2, swipe = sw > 0.7 ? (1 - sw) * 3 : 0;
    const list = wardList(), it = list[wardSel] || list[0];
    const pv = it && it.cat === 'skin' ? it.id : equip.skin;
    const trSave = equip.trail; if (it && it.cat === 'trail') equip.trail = it.id;
    drawFigure(px, fy, 1, sampleAnim(swipe > 0 ? 'idle' : 'idle', menuT), heroPal(pv), { sword: true, swipe: swipe * 0.9, trail: trailCols() });
    equip.trail = trSave;
    const petSave = equip.pet; if (it && it.cat === 'pet') equip.pet = it.id; drawPetPreview(px, fy, menuT); equip.pet = petSave;
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(px, fy + 2, 26, 5, 0, 0, Math.PI * 2); ctx.fill();
    // вкладки и список
    I18N[lang].wardTabs.forEach((lab, i) => uiButton(180 + i * 92, 44, 86, 22, lab, () => { wardTab = i; wardSel = 0; }, wardTab === i ? 'gold' : 'dark', fitSize(lab, 10.5, 78)));
    list.forEach((o, i) => {
      const col = i % 2, row = Math.floor(i / 2), w = 134, h = 34, x = 180 + col * 142, y = 74 + row * 36;
      const isEq = equip[o.cat] === o.id, has = owned.has(o.id) || o.price === 0;
      const sel = i === wardSel;
      buttons.push({ x, y, w, h, act: () => { wardSel = i; wardAct(o); } });
      ctx.fillStyle = sel ? 'rgba(125,226,252,0.25)' : 'rgba(255,255,255,0.06)'; roundRect(x, y, w, h, 7); ctx.fill();
      ctx.strokeStyle = isEq ? '#7dffb3' : sel ? '#7de2fc' : 'rgba(255,210,63,0.35)'; ctx.lineWidth = isEq ? 1.6 : 1; roundRect(x, y, w, h, 7); ctx.stroke();
      fitTextL(o.name, x + 10, y + 11, 11.5, '#fff4d6', true, w - 34);
      if (isEq) text(tr('equipped'), x + 10, y + 25, 9.5, '#7dffb3', true, 'left');
      else if (has) text(tr('equip'), x + 10, y + 25, 9.5, '#7de2fc', true, 'left');
      else { PR.coin(ctx, x + 15, y + 25, 0); text(`${o.price} · ${tr('buy')}`, x + 23, y + 25.5, 9.5, wallet >= o.price ? '#ffe08a' : '#ff9a9a', true, 'left'); }
      if (o.cat === 'skin') { const pl = heroPal(o.id); ctx.fillStyle = pl.coat; ctx.beginPath(); ctx.arc(x + w - 16, y + 17, 7, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = pl.trim; ctx.fillRect(x + w - 23, y + 16, 14, 2); }
      if (o.cat === 'trail' && TRAILS[o.id].cols) TRAILS[o.id].cols.forEach((c, k) => { ctx.fillStyle = c; ctx.fillRect(x + w - 26 + k * 4, y + 11, 3, 12); });
      ctx.textAlign = 'center';
    });
    uiButton(46, 218, 100, 22, tr('back'), () => { scene = 'title'; }, 'gold', 10);
  }
  function renderTrain() {
    ctx.setTransform(K, 0, 0, K, 0, 0);
    drawSkyScene(menuT, false);
    if (overlay) renderOverlay();
  }
  function renderVictory() {
    ctx.setTransform(K, 0, 0, K, 0, 0);
    buttons.length = 0;
    drawSkyScene(menuT, true);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    text(tr('victoryTitle'), VW / 2, 40, 28, '#fff3b0', true);
    tr('victoryText').forEach((l, i) => text(l, VW / 2, 78 + i * 18, 12, '#ffffff', false));
    const m = Math.floor(timeLeft / 60), s = String(Math.floor(timeLeft % 60)).padStart(2, '0');
    const st = LRN.stars(target).reduce((a, b) => a + (b || 0), 0);
    text(timed ? tr('timeLeftFinal')(m, s) : `${tr('learnedWords')(LRN.learnedCount(target))} · ${tr('starsTotal')(st)}`, VW / 2, 142, 12, '#ffe08a', true);
    drawFigure(VW / 2, 236, 1, sampleAnim('idle', menuT), heroPal(), { sheath: true });
    drawPetPreview(VW / 2, 236, menuT);
    if (Math.random() < 0.2) spark(rand(0, VW), rand(0, 120), 6, ['#ffd23f', '#ff5d8f', '#7de2fc'][Math.floor(Math.random() * 3)], 80, 1.2, 60);
    for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.life -= 1 / 60; if (p.life <= 0) { parts.splice(i, 1); continue; } p.vy += p.g / 60; p.x += p.vx / 60; p.y += p.vy / 60; ctx.globalAlpha = p.life / p.max; ctx.fillStyle = p.col; ctx.fillRect(p.x, p.y, 2, 2); }
    ctx.globalAlpha = 1;
    menuSel = 0;
    if (victoryT > 2) drawButtonList([{ label: tr('mainMenu'), act: () => { scene = 'title'; SND.startMusic(); } }], VW / 2, 160, 160, 22, 0);
  }
  function drawGameOver() {
    buttons.length = 0;
    ctx.fillStyle = 'rgba(10,0,5,0.6)'; ctx.fillRect(0, 0, VW, RH);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    text(gameOverState === 'timeup' ? tr('timeUp') : tr('died'), VW / 2, 100, gameOverState === 'timeup' ? 14 : 20, '#ff6b6b', true);
    if (deathTimer > 0.8 && Math.sin(gameTime * 6) > -0.3) text(tr('pressToContinue'), VW / 2, 132, 11, '#fff', false);
    gameTime += 0; // таймер анимации идёт через render
  }
  function drawPause() {
    buttons.length = 0;
    ctx.fillStyle = 'rgba(5,3,10,0.7)'; ctx.fillRect(0, 0, VW, H);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    text(tr('paused'), VW / 2, 34, 20, '#ffd23f', true);
    drawButtonList(pauseItems(), VW / 2, 56, 200, 24, 6);
    PR.coin(ctx, 20, 18, menuT); text(String(wallet), 30, 18.5, 11, '#ffe08a', true, 'left');
    drawLangChips(8);
  }

  // ───────────────────────── Основной цикл ─────────────────────────
  let last = 0, acc = 0;
  function frame(ts) {
    const dt = Math.min(0.1, (ts - last) / 1000 || 0); last = ts; acc += dt;
    let n = 0;
    while (acc >= STEP && n < 6) { update(STEP); acc -= STEP; n++; }
    if (n >= 6) acc = 0;
    try { render(); } catch (e) { console.error(e); }
    requestAnimationFrame(frame);
  }
  function render() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    buttons.length = 0;
    if (scene === 'game') renderGame();
    else if (scene === 'pick') renderPick();
    else if (scene === 'dict') renderDict();
    else if (scene === 'wardrobe') renderWardrobe();
    else if (scene === 'train') renderTrain();
    else if (scene === 'title') renderTitle();
    else if (scene === 'story') renderStory();
    else if (scene === 'chapter') renderChapter();
    else if (scene === 'controls') renderTextScreen(tr('controlsText'), tr('controls'));
    else if (scene === 'victory') renderVictory();
    if (fxMode === 'crt' && (scene === 'game' || scene === 'chapter')) { ctx.setTransform(K, 0, 0, K, 0, 0); PR.crt(ctx, VW, H, gameTime + menuT); }
    if (toast) {
      toast.t -= 1 / 60; if (toast.t <= 0) toast = null;
      else { ctx.setTransform(K, 0, 0, K, 0, 0); ctx.fillStyle = 'rgba(10,5,20,0.85)'; roundRect(VW / 2 - 170, 4, 340, 20, 8); ctx.fill(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; text(toast.text, VW / 2, 14.5, 9.5, '#ffd8a8', true); }
    }
  }

  // Кнопка «Назад» Android: пауза в игре, выход из главного меню
  window.aqBack = function () {
    if (scene === 'game') { paused = !paused; menuSel = 0; return 'handled'; }
    if (scene !== 'title') { overlay = null; scene = 'title'; return 'handled'; }
    return 'exit';
  };
  // Отладочный доступ для автотестов
  window.AQ_DEBUG = {
    get state() { return { scene, levelIdx, player, guards, timeLeft, gameOverState, curRoom }; },
    newGame, loadLevel: (i) => loadLevel(i, { maxHp: 3, sword: true }), setLang, keys: kb,
    get overlay() { return overlay; }, answer, runes: () => [...runes.values()].map((r) => ({ c: r.c, open: +r.open.toFixed(2), solved: r.solved })), setTarget: (t) => { target = t; }, openTraining, scene: (s) => { scene = s; menuT = 0; }, chapter: (i) => startChapter(i, () => { scene = 'game'; loadLevel(i, { maxHp: 3, sword: true }); }), get track() { return SND.track; }, showGoalHint,
    get coins() { return wallet; }, addCoins, get task() { return task && { type: task.type, complete: task.complete, progress: taskProgress() }; }, openBuild, buildPick, setFx: (m) => { fxMode = m; },
    get equip() { return equip; }, wardAct: (cat, id) => wardAct({ cat, id, price: (cat === 'skin' ? SKINS : cat === 'trail' ? TRAILS : PETS)[id].price }), irisT: () => irisT, setGameTime: (t) => { gameTime = t; },
    v6: () => ({ bridges: [...bridges.values()].map((b) => ({ r: b.r, c: b.c, st: b.st, cell: grid[b.r][b.c] })), bats: bats.map((b) => ({ x: Math.round(b.x), y: Math.round(b.y), alive: b.alive })), horses: horses.map((h) => ({ x: Math.round(h.x), r: h.r, tamed: h.tamed, st: h.st })), ghosts: ghosts.map((g) => ({ x: Math.round(g.x), a: +g.a.toFixed(2), alive: g.alive })), crystals: player.crystals, stars: player.stars, crystalTotal, starTotal, wind: windState(), progress: taskProgress(), task: task && task.type, st: player.st, x: Math.round(player.x), y: Math.round(player.y), hp: player.hp }),
    v5: () => ({ npcs: [...npcs.values()].map((n) => ({ r: n.r, c: n.c, type: n.type, kind: n.kind, done: n.done })), crabs: crabs.map((c) => ({ x: Math.round(c.x), r: c.r, alive: c.alive })), pads: [...pads.values()].map((d) => ({ r: d.r, c: d.c, st: d.st, sink: +d.sink.toFixed(2) })), chest: chestObj && chestObj.open, pearls: player.pearls, maps: player.maps, pearlTotal, mapTotal, safe: player.safe, fireworks: fireworks.length, cell: (r, c) => cellAt(r, c) })
  };

  window.addEventListener('resize', resize);
  resize(); layoutControls();
  const startAudio = () => { SND.init(); if (scene === 'title') SND.startMusic(); window.removeEventListener('pointerdown', startAudio); window.removeEventListener('keydown', startAudio); };
  window.addEventListener('pointerdown', startAudio); window.addEventListener('keydown', startAudio);
  requestAnimationFrame(frame);
})();
