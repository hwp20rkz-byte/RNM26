'use strict';
/*  Декорации и персонажи версии 5: джунгли, река с водопадами, остров, Дворец песен.
    Дополняет window.AQ_Props; всё рисуется кодом, t — время в секундах. */
(function (P) {
  const TAU = Math.PI * 2;
  const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  function ell(g, x, y, rx, ry, col, rot) { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot || 0, 0, TAU); g.fill(); }
  function line(g, pts, w, col) {
    g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.stroke();
  }
  const glowAt = P.glowAt;

  // ───────────── Вода, водопады, кувшинки ─────────────
  // Вода в клетке: kind 'river' — бирюзовое течение, 'sea' — лазурное море с пеной. shoreL/shoreR — берег слева/справа
  function water(g, x, yF, t, kind, seed, shoreL, shoreR) {
    const x0 = x - 20, top = yF - 13, bot = yF + 10;
    const sea = kind === 'sea';
    const gr = g.createLinearGradient(0, top, 0, bot);
    gr.addColorStop(0, sea ? '#4fd1e0' : '#3fb6b0'); gr.addColorStop(0.45, sea ? '#1f8fc2' : '#1d7f95'); gr.addColorStop(1, sea ? '#0e4f86' : '#0d3f5a');
    g.fillStyle = gr; g.fillRect(x0, top, 40, bot - top);
    // течение: блики плывут по воде
    g.strokeStyle = 'rgba(220,255,250,0.55)'; g.lineWidth = 0.9;
    for (let i = 0; i < 4; i++) {
      const sp = sea ? 6 : 16, ox = ((t * sp + i * 11 + seed * 7) % 44) - 22, yy = top + 3 + i * 5;
      g.beginPath(); g.moveTo(x + ox - 5, yy); g.quadraticCurveTo(x + ox, yy - 1.5, x + ox + 5, yy); g.stroke();
    }
    // поверхность волной
    g.fillStyle = sea ? 'rgba(210,250,255,0.75)' : 'rgba(190,245,235,0.7)';
    g.beginPath(); g.moveTo(x0, top + 1);
    for (let i = 0; i <= 8; i++) g.lineTo(x0 + i * 5, top + Math.sin(t * 3 + (x0 + i * 5) * 0.25) * 1.3);
    g.lineTo(x0 + 40, top + 2.5); g.lineTo(x0, top + 2.5); g.closePath(); g.fill();
    // пена у берегов
    g.fillStyle = 'rgba(255,255,255,0.8)';
    if (shoreL) for (let i = 0; i < 4; i++) ell(g, x0 + 2 + Math.sin(t * 4 + i) * 1.5, top + 2 + i * 3, 2.4, 1.3, 'rgba(255,255,255,0.75)');
    if (shoreR) for (let i = 0; i < 4; i++) ell(g, x0 + 38 - Math.sin(t * 4 + i) * 1.5, top + 2 + i * 3, 2.4, 1.3, 'rgba(255,255,255,0.75)');
    // жители: рыбка выпрыгивает (река), черепаха проплывает (море)
    const ph = (t * 0.22 + seed * 0.37) % 1;
    if (!sea && ph < 0.12) fishJump(g, x, top, ph / 0.12, seed % 2 ? '#ff9f1c' : '#ffd23f');
    if (sea && ph > 0.55 && ph < 0.85) { const k = (ph - 0.55) / 0.3; turtle(g, x0 - 6 + k * 52, top + 7, t, 1, 0.55); }
  }
  function fishJump(g, x, yW, k, col) {
    const fx = x - 10 + k * 20, fy = yW - Math.sin(k * Math.PI) * 18, a = (k - 0.5) * 1.8;
    g.save(); g.translate(fx, fy); g.rotate(a);
    ell(g, 0, 0, 5, 2.4, col); g.fillStyle = col; g.beginPath(); g.moveTo(-4, 0); g.lineTo(-8, -2.5); g.lineTo(-8, 2.5); g.fill();
    g.fillStyle = '#1a1a1a'; g.fillRect(2.5, -0.9, 1, 1);
    g.restore();
    if (k < 0.15 || k > 0.85) { g.fillStyle = 'rgba(255,255,255,0.8)'; for (let i = 0; i < 4; i++) g.fillRect(fx - 3 + i * 2, yW - 2 - i % 2, 1.2, 1.2); }
  }
  function turtle(g, x, y, t, face, s) {
    g.save(); g.translate(x, y); g.scale((face || 1) * (s || 1), s || 1);
    const pad = Math.sin(t * 4) * 0.5;
    for (const [lx, ly, sg] of [[-7, 3, -1], [7, 3, 1], [-6, -3, -1], [6, -3, 1]]) ell(g, lx, ly, 4.5, 2, '#5aa86a', sg * (0.5 + pad));
    ell(g, 12, 0, 4, 3, '#5aa86a'); g.fillStyle = '#123'; g.fillRect(13.5, -1.2, 1, 1);
    ell(g, 0, 0, 10, 7, '#7a5a2a'); ell(g, 0, 0, 8, 5.5, '#a07838');
    g.strokeStyle = 'rgba(70,45,15,0.7)'; g.lineWidth = 0.8;
    g.beginPath(); g.moveTo(-8, 0); g.lineTo(8, 0); g.moveTo(-3, -5); g.lineTo(-3, 5); g.moveTo(3, -5); g.lineTo(3, 5); g.stroke();
    g.restore();
  }
  // Водопад над клеткой: st 0 — тонкая струйка, 0.5 — набирает силу, 1 — бурный поток (сталкивает)
  function waterfall(g, x, yTop, yF, t, st, seed) {
    const w = st >= 1 ? 30 : st > 0 ? 18 : 9, x0 = x - w / 2, h = yF - 4 - yTop;
    const gr = g.createLinearGradient(x0, 0, x0 + w, 0);
    gr.addColorStop(0, 'rgba(150,230,255,0.45)'); gr.addColorStop(0.5, st >= 1 ? 'rgba(235,252,255,0.92)' : 'rgba(210,245,255,0.75)'); gr.addColorStop(1, 'rgba(150,230,255,0.45)');
    g.fillStyle = gr; g.fillRect(x0, yTop, w, h);
    // струи бегут вниз
    g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 1;
    const n = Math.max(2, Math.floor(w / 5));
    for (let i = 0; i < n; i++) {
      const sx = x0 + 2 + i * ((w - 4) / Math.max(1, n - 1)), off = ((t * (st >= 1 ? 260 : 150) + hash(i, seed) * 80) % 40);
      for (let y = yTop - 40 + off; y < yF - 6; y += 40) { g.beginPath(); g.moveTo(sx, Math.max(yTop, y)); g.lineTo(sx, Math.min(yF - 6, y + 16)); g.stroke(); }
    }
    // кромка обрыва
    g.fillStyle = 'rgba(255,255,255,0.85)'; g.fillRect(x0 - 2, yTop, w + 4, 2.5);
    // пена и брызги у подножия
    const foam = st >= 1 ? 1.6 : st > 0 ? 1.1 : 0.7;
    for (let i = 0; i < 7; i++) ell(g, x - w * 0.7 + i * (w * 1.4 / 6), yF - 6 - Math.abs(Math.sin(t * 7 + i)) * 3 * foam, 4 * foam, 2.6 * foam, 'rgba(255,255,255,0.85)');
    g.fillStyle = 'rgba(230,250,255,0.9)';
    for (let i = 0; i < 8 * foam; i++) { const k = (t * 1.6 + hash(i, seed + 3)) % 1; g.fillRect(x + (hash(seed, i) - 0.5) * w * 2.4 * k, yF - 8 - Math.sin(k * Math.PI) * 18 * foam, 1.4, 1.4); }
    glowAt(g, x, yF - 12, 26 * foam, 'rgba(200,240,255,0.22)');
  }
  // Кувшинка (река) или плот (остров), sink 0..1 — уходит под воду
  function pad(g, x, yF, t, kind, sink, seed) {
    const bob = Math.sin(t * 2.2 + seed) * 1.2, y = yF - 6 + bob + sink * 12;
    g.save(); g.globalAlpha = 1 - sink * 0.7;
    if (kind === 'raft') {
      for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#a0703a' : '#8a5a2b'; g.fillRect(x - 17, y - 5 + i * 2.4, 34, 2.6); }
      g.fillStyle = '#5e3b1b'; g.fillRect(x - 12, y - 6, 2.5, 11); g.fillRect(x + 9, y - 6, 2.5, 11);
      g.strokeStyle = '#d9c08a'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(x - 12, y - 2); g.lineTo(x - 9.5, y + 1); g.moveTo(x + 9, y - 2); g.lineTo(x + 11.5, y + 1); g.stroke();
    } else {
      ell(g, x, y, 18, 5.5, '#2f8f4a'); ell(g, x - 1, y - 1, 16, 4.2, '#3fae5a');
      g.fillStyle = '#1d6b3a'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 18, y - 2); g.lineTo(x + 18, y + 2); g.fill();
      g.strokeStyle = 'rgba(20,80,40,0.6)'; g.lineWidth = 0.7; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(x, y); g.lineTo(x - 14 + i * 6, y - 3.5 + (i % 2) * 6); g.stroke(); }
      if (seed % 3 === 0) { ell(g, x - 6, y - 3, 3, 2.4, '#ff8fab'); ell(g, x - 6, y - 4.5, 1.6, 1.6, '#ffd6e0'); }
    }
    g.restore();
    if (sink > 0 && sink < 1) for (let i = 0; i < 4; i++) ell(g, x - 14 + i * 9, yF - 7, 2.5, 1, 'rgba(255,255,255,0.7)');
  }

  // ───────────── Джунгли ─────────────
  // Лист-батут: огромный упругий лист на стебле; squash 0..1 — прогиб после прыжка
  function leafPad(g, x, yF, t, squash) {
    const s = 1 - squash * 0.45 + Math.sin(t * 2) * 0.03;
    line(g, [[x, yF - 3], [x + 2, yF - 9 * s]], 3, '#2d6a2f');
    g.save(); g.translate(x, yF - 10 * s); g.scale(1, s);
    g.fillStyle = '#3cb44b'; g.beginPath(); g.moveTo(-19, 0); g.quadraticCurveTo(-10, -9, 0, -7); g.quadraticCurveTo(12, -9, 20, -1); g.quadraticCurveTo(6, 4, -19, 0); g.fill();
    g.fillStyle = '#2a8f3a'; g.beginPath(); g.moveTo(-19, 0); g.quadraticCurveTo(0, 3, 20, -1); g.quadraticCurveTo(6, 5, -19, 0); g.fill();
    g.strokeStyle = '#a8f0a0'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(-17, -1); g.quadraticCurveTo(0, -6, 18, -1); g.stroke();
    for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(-12 + i * 7, -4); g.lineTo(-9 + i * 7, -7.5); g.stroke(); }
    g.restore();
    if (squash > 0.05) for (let i = 0; i < 5; i++) ell(g, x - 14 + i * 7, yF - 14 - squash * 10 * hash(i, 3), 1.6, 1, 'rgba(200,255,190,0.8)');
  }
  // Лиана свисает сверху с листиками
  function liana(g, x, yTop, len, t, seed) {
    const sw = Math.sin(t * 1.1 + seed) * 5;
    g.strokeStyle = '#3d6b2a'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(x, yTop); g.bezierCurveTo(x + sw * 0.3, yTop + len * 0.35, x + sw, yTop + len * 0.7, x + sw * 0.8, yTop + len); g.stroke();
    for (let i = 1; i < 7; i++) {
      const k = i / 7, lx = x + sw * k * 0.9, ly = yTop + len * k;
      ell(g, lx + (i % 2 ? 3 : -3), ly, 3.2, 1.6, i % 2 ? '#4caf50' : '#2e7d32', (i % 2 ? 0.6 : -0.6));
    }
    if (seed % 2) { ell(g, x + sw * 0.8, yTop + len + 2, 2.6, 2.6, '#ff5d8f'); ell(g, x + sw * 0.8, yTop + len + 2, 1, 1, '#ffd23f'); }
  }
  // Дерево джунглей: корни-подпорки, широкая крона, свисающие лианы и цветы
  function jungleTree(g, x, yF, h, seed, t) {
    g.fillStyle = '#5a3d22';
    g.beginPath(); g.moveTo(x - 4, yF - 4); g.lineTo(x - 3, yF - h * 0.7); g.lineTo(x + 3, yF - h * 0.7); g.lineTo(x + 4, yF - 4); g.fill();
    for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(x + sd * 3, yF - 18); g.quadraticCurveTo(x + sd * 8, yF - 8, x + sd * 12, yF - 3); g.lineTo(x + sd * 8, yF - 3); g.quadraticCurveTo(x + sd * 5, yF - 8, x + sd * 2, yF - 12); g.fill(); }
    const cy = yF - h * 0.72, sw = Math.sin(t * 0.8 + seed) * 1.2;
    const greens = ['#1f6b34', '#2e8b45', '#3fa357', '#2a7a3e'];
    for (let i = 0; i < 9; i++) ell(g, x - 18 + hash(i, seed) * 36 + sw, cy - 6 - hash(seed, i) * 14, 9 + hash(i, 2) * 5, 6 + hash(2, i) * 3, greens[i % 4]);
    for (let i = 0; i < 3; i++) { const lx = x - 14 + i * 13; line(g, [[lx, cy], [lx + sw, cy + 14 + i * 4]], 1.2, '#3d6b2a'); }
    for (let i = 0; i < 4; i++) ell(g, x - 14 + hash(i, seed + 4) * 28, cy - 12 + hash(seed + 4, i) * 12, 1.8, 1.8, ['#ff5d8f', '#ffd23f', '#ff9f1c', '#c77dff'][i]);
  }
  // Змея в кусте: st 0 — спит в кусте, 0.5 — куст шуршит (сейчас выскочит), 1 — бросок
  function snakeBush(g, x, yF, t, st, seed) {
    const shake = st === 0.5 ? Math.sin(t * 40) * 1.5 : 0;
    if (st >= 1) {
      const rise = 26 + Math.sin(t * 10) * 2, sway = Math.sin(t * 6) * 3;
      g.strokeStyle = '#6abf3a'; g.lineWidth = 5; g.lineCap = 'round';
      g.beginPath(); g.moveTo(x - 4, yF - 6); g.bezierCurveTo(x - 10, yF - 16, x + 8 + sway, yF - 18, x + 2 + sway, yF - rise); g.stroke();
      g.strokeStyle = '#f2d14a'; g.lineWidth = 1.2; g.setLineDash([2, 3]);
      g.beginPath(); g.moveTo(x - 4, yF - 6); g.bezierCurveTo(x - 10, yF - 16, x + 8 + sway, yF - 18, x + 2 + sway, yF - rise); g.stroke(); g.setLineDash([]);
      ell(g, x + 4 + sway, yF - rise - 2, 5, 3.6, '#5aae30', 0.3);
      g.fillStyle = '#ffe066'; g.fillRect(x + 5 + sway, yF - rise - 4, 1.6, 1.6);
      line(g, [[x + 9 + sway, yF - rise - 1], [x + 13 + sway, yF - rise - 1 + Math.sin(t * 30)], [x + 15 + sway, yF - rise - 3]], 0.8, '#e63946');
    }
    for (let i = 0; i < 6; i++) ell(g, x - 11 + i * 4.4 + shake * (i % 2 ? 1 : -1), yF - 6 - (i % 2) * 4, 6.5, 5, i % 2 ? '#2e7d32' : '#1b5e20');
    if (st < 1 && seed % 2) { ell(g, x + 3, yF - 9, 1.2, 1.2, '#ffe066'); ell(g, x + 6, yF - 9, 1.2, 1.2, '#ffe066'); }
  }
  // Попугай-ара: talk — машет крыльями и открывает клюв; palette — цвета перьев
  const PARROT_COLS = [['#e63946', '#3a86ff', '#ffd23f'], ['#2ec46b', '#ffd23f', '#e63946'], ['#3a86ff', '#ffd23f', '#2ec4b6']];
  function parrot(g, x, y, t, face, s, talk, kind) {
    const [c1, c2, c3] = PARROT_COLS[(kind || 0) % 3];
    g.save(); g.translate(x, y); g.scale((face || 1) * (s || 1), s || 1);
    const flap = talk ? Math.sin(t * 16) : Math.sin(t * 1.5) * 0.15, bob = talk ? Math.abs(Math.sin(t * 8)) * 1.5 : Math.sin(t * 2) * 0.5;
    // хвост
    g.fillStyle = c2; g.beginPath(); g.moveTo(-3, 6 + bob); g.lineTo(-9, 24); g.lineTo(-5, 24); g.lineTo(1, 7 + bob); g.fill();
    g.fillStyle = c1; g.beginPath(); g.moveTo(-1, 6 + bob); g.lineTo(-5, 22); g.lineTo(-2, 22); g.lineTo(2, 7 + bob); g.fill();
    // тело и крыло
    ell(g, 0, 2 + bob, 6, 8, c1);
    g.fillStyle = c2; g.beginPath(); g.moveTo(-4, -2 + bob); g.quadraticCurveTo(-12, 4 - flap * 8, -8, 12 + bob); g.quadraticCurveTo(-2, 8, 2, -1 + bob); g.fill();
    g.fillStyle = c3; g.fillRect(-7, 3 + bob - flap * 2, 4, 2);
    // голова
    ell(g, 3, -7 + bob, 5, 4.6, c1); ell(g, 4.5, -7.5 + bob, 2.4, 2.2, '#fff8e7');
    g.fillStyle = '#111'; g.fillRect(4.8, -8.4 + bob, 1.3, 1.3);
    // клюв
    const open = talk ? Math.abs(Math.sin(t * 12)) * 2 : 0;
    g.fillStyle = '#2b2b2b'; g.beginPath(); g.moveTo(7, -8 + bob); g.quadraticCurveTo(12, -7 + bob, 9.5, -3 + bob); g.lineTo(7, -5 + bob); g.fill();
    g.fillStyle = '#4a4a4a'; g.beginPath(); g.moveTo(7, -4.5 + bob + open); g.lineTo(9.5, -3 + bob + open); g.lineTo(7, -2.5 + bob + open); g.fill();
    // лапки на ветке
    line(g, [[-1, 9 + bob], [-1, 11]], 1, '#6b4226'); line(g, [[2, 9 + bob], [2, 11]], 1, '#6b4226');
    g.restore();
  }
  // Жёрдочка для попугая (на полу)
  function perch(g, x, yF) {
    g.fillStyle = '#6b4226'; g.fillRect(x - 1.5, yF - 34, 3, 30); g.fillRect(x - 12, yF - 35, 24, 2.6);
    ell(g, x, yF - 4, 8, 2.5, '#4a2e14');
    ell(g, x - 10, yF - 34, 3, 2, '#3fa357'); ell(g, x + 11, yF - 34, 3, 2, '#3fa357');
  }

  // ───────────── Остров ─────────────
  // Краб: бочком семенит, щёлкает клешнями
  function crab(g, x, yF, t, face, ph, s) {
    s = s || 1;
    g.save(); g.translate(x, yF - 4); g.scale(s, s);
    const w = Math.sin(ph * 14);
    g.strokeStyle = '#b5301f'; g.lineWidth = 1.4;
    for (let i = 0; i < 3; i++) for (const sd of [-1, 1]) {
      const lx = sd * (5 + i * 2.5); g.beginPath(); g.moveTo(lx * 0.6, -4); g.lineTo(lx + sd * 2, -6 + (i + (sd > 0 ? 1 : 0)) % 2 * w * 1.5); g.lineTo(lx + sd * 4, 0); g.stroke();
    }
    ell(g, 0, -6, 9, 5.5, '#e0442e'); ell(g, -1, -7.5, 6, 3, '#ff6b4a');
    // глаза на стебельках
    line(g, [[-2.5, -10], [-3, -14]], 1, '#b5301f'); line(g, [[2.5, -10], [3, -14]], 1, '#b5301f');
    ell(g, -3, -15, 1.7, 1.7, '#fff'); ell(g, 3, -15, 1.7, 1.7, '#fff');
    g.fillStyle = '#111'; g.fillRect(-3 + face * 0.6, -15.6, 1, 1.2); g.fillRect(3 + face * 0.6, -15.6, 1, 1.2);
    // клешни
    const snap = Math.abs(Math.sin(t * 5 + ph)) * 0.5;
    for (const sd of [-1, 1]) {
      line(g, [[sd * 7, -7], [sd * 11, -11]], 1.8, '#e0442e');
      ell(g, sd * 13, -13, 3.6, 2.8, '#ff5a3c', sd * 0.4);
      g.strokeStyle = '#8a1f12'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(sd * 13, -13); g.lineTo(sd * (16 + snap * 2), -15 - snap * 3); g.stroke();
    }
    g.restore();
  }
  // Часть карты сокровищ
  function mapPiece(g, x, y, t, seed) {
    y += Math.sin(t * 2.6 + seed) * 2;
    glowAt(g, x, y, 16, 'rgba(255,220,140,0.4)');
    g.save(); g.translate(x, y); g.rotate(Math.sin(t * 1.4 + seed) * 0.15);
    g.fillStyle = '#f0dca8'; g.beginPath(); g.moveTo(-8, -6); g.lineTo(6, -7); g.lineTo(8, 1); g.lineTo(4, 7); g.lineTo(-7, 6); g.lineTo(-9, 0); g.closePath(); g.fill();
    g.strokeStyle = '#a07838'; g.lineWidth = 0.8; g.stroke();
    g.setLineDash([1.5, 1.5]); g.beginPath(); g.moveTo(-6, 3); g.quadraticCurveTo(-1, -5, 3, 1); g.stroke(); g.setLineDash([]);
    g.strokeStyle = '#d62839'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(2, -1); g.lineTo(5, 3); g.moveTo(5, -1); g.lineTo(2, 3); g.stroke();
    g.restore();
  }
  // Сундук: open — крышка откинута, сияет золото
  function chest(g, x, yF, t, open) {
    const y = yF - 5;
    if (open) glowAt(g, x, y - 16, 40, 'rgba(255,210,80,0.5)');
    g.fillStyle = '#7a4a1e'; g.fillRect(x - 15, y - 16, 30, 16);
    g.fillStyle = '#5e3812'; for (let i = 0; i < 3; i++) g.fillRect(x - 15, y - 12 + i * 5, 30, 1);
    g.fillStyle = '#ffd23f'; g.fillRect(x - 15, y - 16, 3, 16); g.fillRect(x + 12, y - 16, 3, 16);
    if (open) {
      for (let i = 0; i < 9; i++) ell(g, x - 10 + hash(i, 1) * 20, y - 17 - hash(1, i) * 5, 2.6, 2, i % 3 ? '#ffd23f' : '#ffe9a8');
      ell(g, x - 4, y - 20, 2.4, 2.4, '#e63946'); ell(g, x + 5, y - 19, 2.2, 2.2, '#2ec4b6');
      g.fillStyle = '#8a5a26'; g.beginPath(); g.moveTo(x - 15, y - 16); g.lineTo(x - 13, y - 30); g.lineTo(x + 17, y - 30); g.lineTo(x + 15, y - 16); g.closePath(); g.fill();
      g.fillStyle = '#ffd23f'; g.fillRect(x - 13, y - 30, 30, 2);
      g.fillStyle = 'rgba(255,240,180,0.85)'; for (let i = 0; i < 6; i++) { const k = (t * 0.8 + hash(i, 9)) % 1; g.fillRect(x - 12 + hash(9, i) * 24, y - 20 - k * 30, 1.5, 1.5); }
    } else {
      g.fillStyle = '#8a5a26'; g.beginPath(); g.moveTo(x - 15, y - 16); g.quadraticCurveTo(x, y - 27, x + 15, y - 16); g.fill();
      g.fillStyle = '#ffd23f'; g.fillRect(x - 15, y - 17, 30, 2);
      g.fillStyle = '#c9a227'; g.fillRect(x - 3, y - 15, 6, 7); g.fillStyle = '#3a2410'; g.fillRect(x - 0.8, y - 13, 1.6, 3);
    }
  }
  // Морская звезда и ракушки на песке
  function starfish(g, x, yF, seed) {
    g.fillStyle = seed % 2 ? '#ff8a5c' : '#ff5d8f'; g.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 1.6 : 4.2; g.lineTo(x + Math.cos(a) * r, yF - 6 + Math.sin(a) * r * 0.55); }
    g.fill();
    ell(g, x + 9, yF - 5, 2.6, 1.8, '#f6e7d0'); g.strokeStyle = 'rgba(160,120,90,0.7)'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(x + 9, yF - 6.8); g.lineTo(x + 9, yF - 3.4); g.stroke();
  }

  // ───────────── Дворец песен ─────────────
  // Жемчужина в раковине
  function pearl(g, x, yF, t) {
    const y = yF - 6;
    g.fillStyle = '#f3d9e6'; g.beginPath(); g.moveTo(x - 9, y); g.quadraticCurveTo(x, y - 4, x + 9, y); g.quadraticCurveTo(x, y + 4, x - 9, y); g.fill();
    g.fillStyle = '#e8b9cf'; g.beginPath(); g.moveTo(x - 9, y - 1); g.quadraticCurveTo(x - 4, y - 14, x + 9, y - 3); g.quadraticCurveTo(x, y - 6, x - 9, y - 1); g.fill();
    g.strokeStyle = 'rgba(160,90,120,0.6)'; g.lineWidth = 0.6; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(x - 7 + i * 4, y - 2); g.lineTo(x - 5 + i * 3, y - 9); g.stroke(); }
    const sh = 0.8 + Math.sin(t * 3) * 0.2;
    glowAt(g, x, y - 3, 14 * sh, 'rgba(255,240,255,0.55)');
    ell(g, x, y - 3, 3.4, 3.4, '#fdf6ff'); ell(g, x - 1, y - 4, 1.2, 1.2, '#ffffff');
  }
  // Фонтан: мраморная чаша и струи
  function fountain(g, x, yF, t, seed) {
    g.fillStyle = '#e8e0f0'; g.fillRect(x - 3, yF - 20, 6, 16);
    g.fillStyle = '#d4c8e4'; g.beginPath(); g.moveTo(x - 16, yF - 20); g.lineTo(x + 16, yF - 20); g.lineTo(x + 11, yF - 14); g.lineTo(x - 11, yF - 14); g.closePath(); g.fill();
    g.fillStyle = '#ffd23f'; g.fillRect(x - 16, yF - 21, 32, 1.4);
    ell(g, x, yF - 20, 14, 2.2, '#5fc8e8');
    g.fillStyle = '#d4c8e4'; g.fillRect(x - 8, yF - 6, 16, 3);
    // струи
    g.strokeStyle = 'rgba(200,240,255,0.85)'; g.lineWidth = 1.2;
    for (let i = -2; i <= 2; i++) {
      const hgt = 16 + Math.sin(t * 3 + i + seed) * 2, ex = x + i * 6;
      g.beginPath(); g.moveTo(x, yF - 26); g.quadraticCurveTo(x + i * 3, yF - 26 - hgt, ex, yF - 21); g.stroke();
    }
    ell(g, x, yF - 27, 2, 2.4, '#e6f8ff');
    g.fillStyle = 'rgba(230,250,255,0.9)'; for (let i = 0; i < 5; i++) { const k = (t * 1.3 + hash(i, seed)) % 1; g.fillRect(x - 12 + hash(seed, i) * 24, yF - 21 - Math.sin(k * Math.PI) * 6, 1.2, 1.2); }
  }
  // Кипарис-топиарий у дворца
  function cypress(g, x, yF, h, seed) {
    g.fillStyle = '#c98f5a'; g.fillRect(x - 8, yF - 12, 16, 8); g.fillStyle = '#ffd23f'; g.fillRect(x - 8, yF - 12, 16, 1.4);
    g.fillStyle = '#1f5f3a'; g.beginPath(); g.moveTo(x, yF - 12 - h); g.quadraticCurveTo(x + 10, yF - 12 - h * 0.5, x + 6, yF - 12); g.lineTo(x - 6, yF - 12); g.quadraticCurveTo(x - 10, yF - 12 - h * 0.5, x, yF - 12 - h); g.fill();
    g.fillStyle = 'rgba(120,200,140,0.35)'; for (let i = 0; i < 5; i++) ell(g, x - 3 + hash(i, seed) * 4, yF - 18 - i * (h / 6), 2.4, 1.6, 'rgba(120,200,140,0.35)');
  }
  // Музыкант на ковре: kind — dombra / kobyz / sybyzgy; playing — играет (летят ноты)
  const MUS = { dombra: ['#2a9d8f', '#ffd23f', '#e9d8a6'], kobyz: ['#9d4edd', '#ffd23f', '#f3e6f7'], sybyzgy: ['#e63946', '#ffd23f', '#fff4d6'] };
  function musician(g, x, yF, t, kind, playing, face) {
    const [coat, trim, hat] = MUS[kind] || MUS.dombra, f = face || 1;
    // ковёр
    g.fillStyle = '#b5172f'; g.fillRect(x - 18, yF - 5, 36, 3); g.fillStyle = '#ffd23f'; for (let i = 0; i < 6; i++) g.fillRect(x - 16 + i * 6, yF - 4.4, 2, 1.6);
    g.save(); g.translate(x, yF - 5); g.scale(f, 1);
    const sway = playing ? Math.sin(t * 5) * 1.5 : Math.sin(t * 1) * 0.3;
    // сидит, скрестив ноги
    ell(g, 0, -3, 11, 4, '#3a2a4a');
    g.fillStyle = coat; g.beginPath(); g.moveTo(-8, -4); g.lineTo(-6 + sway * 0.3, -24); g.lineTo(6 + sway * 0.3, -24); g.lineTo(8, -4); g.closePath(); g.fill();
    g.fillStyle = trim; g.fillRect(-1 + sway * 0.3, -24, 2, 20);
    ell(g, sway * 0.5, -29, 5, 5.2, '#e0a878');
    if (!playing) { g.fillStyle = '#3a2214'; g.fillRect(-2 + sway * 0.5, -27, 4, 1); } // грустит молча
    g.fillStyle = '#1a1010'; g.fillRect(1.5 + sway * 0.5, -30, 1.2, 1.2);
    // шапка: тақия
    g.fillStyle = hat; g.beginPath(); g.arc(sway * 0.5, -32, 5.2, Math.PI, 0); g.fill(); g.fillStyle = trim; g.fillRect(-5 + sway * 0.5, -32.5, 10.4, 1.4);
    // инструмент
    if (kind === 'dombra') {
      g.save(); g.translate(2, -13); g.rotate(-0.55 + (playing ? Math.sin(t * 10) * 0.04 : 0));
      ell(g, 0, 0, 7, 5, '#a0612a'); ell(g, 0, 0, 2, 2, '#3a2010'); g.fillStyle = '#7a4a1e'; g.fillRect(5, -1.2, 22, 2.4); g.fillStyle = '#ffd23f'; g.fillRect(26, -1.6, 2.5, 3.2);
      g.restore();
      line(g, [[-4, -18], [2, -14 + (playing ? Math.sin(t * 20) * 2 : 0)]], 2.2, coat);
    } else if (kind === 'kobyz') {
      g.save(); g.translate(5, -10); g.rotate(-0.15);
      g.fillStyle = '#8a5a26'; g.beginPath(); g.moveTo(-3, 6); g.quadraticCurveTo(-6, -6, -2, -18); g.lineTo(2, -18); g.quadraticCurveTo(6, -6, 3, 6); g.fill();
      ell(g, 0, 2, 3, 3, '#e9d8a6'); g.fillStyle = '#5e3812'; g.fillRect(-1, -24, 2, 7);
      g.restore();
      const bow = playing ? Math.sin(t * 6) * 6 : 0;
      line(g, [[-8 + bow, -10], [12 + bow, -14]], 1.2, '#d9c08a');
    } else {
      g.save(); g.translate(4, -26); g.rotate(0.9);
      g.fillStyle = '#c9a26a'; g.fillRect(0, -1.2, 24, 2.6); g.fillStyle = '#5e3812'; for (let i = 0; i < 3; i++) g.fillRect(9 + i * 4, -0.6, 1.4, 1.4);
      g.restore();
    }
    g.restore();
    if (playing) for (let i = 0; i < 3; i++) {
      const k = (t * 0.6 + i / 3) % 1, nx = x + f * (8 + k * 14) + Math.sin(k * 6 + i) * 4, ny = yF - 30 - k * 34;
      g.globalAlpha = 1 - k; g.fillStyle = ['#ffd23f', '#7de2fc', '#ff8fab'][i];
      ell(g, nx, ny, 2.4, 1.8, g.fillStyle, -0.4); g.fillRect(nx + 1.6, ny - 7, 1, 7); g.globalAlpha = 1;
    }
  }
  // Салют
  function firework(g, x, y, k, col) {
    if (k < 0.25) { const yy = y + (1 - k / 0.25) * 60; g.fillStyle = '#fff3b0'; g.fillRect(x - 0.6, yy, 1.2, 4); return; }
    const e = (k - 0.25) / 0.75, r = 6 + e * 26;
    g.save(); g.globalAlpha = 1 - e; g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 14; i++) { const a = i * TAU / 14; g.fillStyle = col; g.fillRect(x + Math.cos(a) * r - 1, y + Math.sin(a) * r + e * e * 10 - 1, 2, 2); g.fillRect(x + Math.cos(a) * r * 0.6 - 0.6, y + Math.sin(a) * r * 0.6 + e * e * 8 - 0.6, 1.2, 1.2); }
    g.restore();
  }

  // ───────────── Растения ─────────────
  const basePlant = P.plant;
  function plant(g, kind, x, yF, seed, t) {
    const sw = Math.sin(t * 1.5 + seed) * 1.2;
    if (kind === 'fern') {
      for (let i = 0; i < 6; i++) { const a = -2.6 + i * 0.42; line(g, [[x, yF - 4], [x + Math.cos(a) * 9 + sw, yF - 4 + Math.sin(a) * 12], [x + Math.cos(a) * 14 + sw, yF - 4 + Math.sin(a) * 15 + 4]], 2.2, i % 2 ? '#2e8b45' : '#3fa357'); }
      if (seed % 3 === 0) { ell(g, x + 2, yF - 16, 2.6, 2.6, '#ff5d8f'); ell(g, x + 2, yF - 16, 1, 1, '#fff3b0'); }
      return;
    }
    if (kind === 'reed') {
      for (let i = 0; i < 5; i++) { const lx = x - 8 + i * 4; line(g, [[lx, yF - 4], [lx + sw * (i % 2 ? 1 : -1), yF - 18 - (i % 3) * 5]], 1.3, '#5a8f3a'); }
      ell(g, x - 4 + sw, yF - 22, 1.6, 4, '#6b4226'); ell(g, x + 4 - sw, yF - 25, 1.6, 4, '#6b4226');
      return;
    }
    if (kind === 'starfish') { starfish(g, x, yF, seed); return; }
    if (kind === 'tulip') {
      for (let i = 0; i < 3; i++) { const lx = x - 6 + i * 6; line(g, [[lx, yF - 4], [lx + sw, yF - 14]], 1.2, '#2e7d32'); ell(g, lx + sw, yF - 16, 2.4, 3.2, ['#e63946', '#ffd23f', '#c77dff'][(i + seed) % 3]); }
      return;
    }
    basePlant(g, kind, x, yF, seed, t);
  }

  // ───────────── Задники ─────────────
  const baseBackdrop = P.backdrop;
  function backdrop(g, kind, W, H, rx, ry) {
    if (kind === 'jungle') return backJungle(g, W, H, rx, ry);
    if (kind === 'river') return backRiver(g, W, H, rx, ry);
    if (kind === 'island') return backIsland(g, W, H, rx, ry);
    if (kind === 'palace') return backPalace(g, W, H, rx, ry);
    return baseBackdrop(g, kind, W, H, rx, ry);
  }
  function backJungle(g, W, H, rx, ry) {
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#0f3d2a'); gr.addColorStop(0.5, '#1f6b45'); gr.addColorStop(1, '#0b2a1c');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    // лучи солнца сквозь кроны
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 4; i++) { const lx = ((i * 137 + rx * 61) % (W + 100)) - 50; g.fillStyle = 'rgba(230,255,170,0.07)'; g.beginPath(); g.moveTo(lx, 0); g.lineTo(lx + 26, 0); g.lineTo(lx + 110, H); g.lineTo(lx + 60, H); g.closePath(); g.fill(); }
    g.restore();
    // древний храм в тумане
    const tx = W * 0.6 - (rx % 3) * 40;
    g.fillStyle = 'rgba(40,90,70,0.55)';
    for (let i = 0; i < 5; i++) g.fillRect(tx - 60 + i * 12, H * 0.42 + i * -14, 120 - i * 24, 16);
    g.fillRect(tx - 8, H * 0.42 - 82, 16, 14);
    // слои деревьев-великанов
    for (let l = 0; l < 3; l++) {
      const col = ['rgba(20,70,45,0.65)', 'rgba(15,55,35,0.8)', 'rgba(8,38,24,0.95)'][l];
      for (let i = 0; i < 6; i++) {
        const sx = ((i * 97 + rx * (23 + l * 17) + l * 40) % (W + 80)) - 40, w = 10 + l * 6;
        g.fillStyle = col; g.fillRect(sx - w / 2, 0, w, H);
        for (let k = 0; k < 4; k++) ell(g, sx + (hash(i, k + l) - 0.5) * 70, 18 + k * 12 + l * 10, 34 - l * 4, 14, col);
      }
    }
    // свисающие лианы
    for (let i = 0; i < 12; i++) {
      const lx = hash(i, rx + 11) * W, len = 30 + hash(rx + 11, i) * 70;
      g.strokeStyle = 'rgba(40,110,50,0.8)'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(lx, 0); g.quadraticCurveTo(lx + 8, len / 2, lx + 2, len); g.stroke();
      for (let k = 1; k < 5; k++) ell(g, lx + (k % 2 ? 4 : 0), len * k / 5, 3, 1.4, 'rgba(70,160,80,0.85)', k);
      if (i % 4 === 0) { ell(g, lx + 2, len + 3, 2.6, 2.6, '#ff5d8f'); }
    }
    // туман у земли и светлячки
    const mist = g.createLinearGradient(0, H * 0.6, 0, H); mist.addColorStop(0, 'rgba(180,230,200,0)'); mist.addColorStop(1, 'rgba(180,230,200,0.18)');
    g.fillStyle = mist; g.fillRect(0, H * 0.6, W, H * 0.4);
    for (let i = 0; i < 18; i++) { const fx = hash(i, rx + ry * 3) * W, fy = 40 + hash(rx + 5, i) * (H - 60); glowAt(g, fx, fy, 6, 'rgba(220,255,120,0.5)'); g.fillStyle = '#efffa0'; g.fillRect(fx - 0.6, fy - 0.6, 1.2, 1.2); }
    // тигр отдыхает на ветке далеко
    if ((rx + ry) % 3 === 1) {
      const bx = W * 0.25, by = H * 0.35;
      g.fillStyle = 'rgba(60,40,20,0.8)'; g.fillRect(bx - 50, by + 6, 100, 4);
      ell(g, bx, by, 18, 6, 'rgba(230,140,40,0.85)'); ell(g, bx + 18, by - 2, 6, 5, 'rgba(230,140,40,0.85)');
      g.fillStyle = 'rgba(30,20,10,0.8)'; for (let i = 0; i < 5; i++) g.fillRect(bx - 12 + i * 6, by - 5, 1.6, 9);
      line(g, [[bx - 18, by], [bx - 26, by + 10], [bx - 24, by + 18]], 2, 'rgba(230,140,40,0.85)');
    }
  }
  function backRiver(g, W, H, rx, ry) {
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#5fb6e8'); gr.addColorStop(0.55, '#a9e0f2'); gr.addColorStop(1, '#3f8f7a');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    // радуга над водопадом
    g.save(); g.globalAlpha = 0.28; g.lineWidth = 4;
    ['#ff5d5d', '#ffb347', '#ffe066', '#7dd87d', '#6ab0ff', '#b38cff'].forEach((c, i) => { g.strokeStyle = c; g.beginPath(); g.arc(W * 0.55 - rx * 30, H * 0.85, 150 - i * 5, Math.PI * 1.05, Math.PI * 1.95); g.stroke(); });
    g.restore();
    // снежные горы
    for (let l = 0; l < 2; l++) {
      g.fillStyle = l ? '#5c8fa8' : '#86b5cc'; g.beginPath(); g.moveTo(0, H * 0.55);
      for (let x = 0; x <= W; x += 30) g.lineTo(x, H * (0.3 + l * 0.12) + Math.abs(Math.sin((x + rx * 140 + l * 90) * 0.011)) * 40 + hash(x, l) * 8);
      g.lineTo(W, H * 0.6); g.lineTo(0, H * 0.6); g.fill();
    }
    g.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 4; i++) { const px = ((i * 131 + rx * 140) % W); g.beginPath(); g.moveTo(px - 10, H * 0.33 + 10); g.lineTo(px, H * 0.28); g.lineTo(px + 10, H * 0.33 + 10); g.fill(); }
    // скалы каньона и большой водопад
    g.fillStyle = '#4a6b5a'; g.fillRect(0, H * 0.45, W, H * 0.55);
    for (let i = 0; i < 6; i++) { const cx = ((i * 89 + rx * 57) % (W + 60)) - 30; g.fillStyle = i % 2 ? '#3d5c4c' : '#557a66'; g.fillRect(cx - 20, H * 0.45 - hash(i, rx) * 30, 40, H); }
    const fx = W * 0.5 - (rx % 2) * 120 + 60;
    const fg = g.createLinearGradient(fx - 18, 0, fx + 18, 0); fg.addColorStop(0, 'rgba(200,240,255,0.5)'); fg.addColorStop(0.5, 'rgba(240,252,255,0.9)'); fg.addColorStop(1, 'rgba(200,240,255,0.5)');
    g.fillStyle = fg; g.fillRect(fx - 18, H * 0.38, 36, H * 0.5);
    g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 1; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(fx - 15 + i * 6, H * 0.4); g.lineTo(fx - 15 + i * 6, H * 0.86); g.stroke(); }
    for (let i = 0; i < 8; i++) ell(g, fx - 28 + i * 8, H * 0.86, 9, 5, 'rgba(255,255,255,0.7)');
    // зелень по краям и цапля
    for (let i = 0; i < 8; i++) ell(g, ((i * 67 + rx * 31) % W), H * 0.47, 18, 7, i % 2 ? '#3f8f4a' : '#2f7a3e');
    if ((rx + ry) % 2 === 0) {
      const hx = W * 0.22, hy = H * 0.7;
      line(g, [[hx, hy], [hx, hy + 18]], 1.2, '#e8e8e8'); ell(g, hx + 2, hy - 4, 7, 4, '#f4f6f8'); line(g, [[hx + 7, hy - 6], [hx + 9, hy - 16], [hx + 12, hy - 17]], 1.6, '#f4f6f8');
      g.fillStyle = '#ffb347'; g.beginPath(); g.moveTo(hx + 12, hy - 18); g.lineTo(hx + 19, hy - 16.5); g.lineTo(hx + 12, hy - 15.5); g.fill();
    }
    const haze = g.createLinearGradient(0, H * 0.5, 0, H); haze.addColorStop(0, 'rgba(220,245,255,0)'); haze.addColorStop(1, 'rgba(220,245,255,0.22)');
    g.fillStyle = haze; g.fillRect(0, H * 0.5, W, H * 0.5);
  }
  function backIsland(g, W, H, rx, ry) {
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#2b8fd6'); gr.addColorStop(0.5, '#8fd8f2'); gr.addColorStop(0.62, '#ffe7b8'); gr.addColorStop(0.63, '#2fb5c9'); gr.addColorStop(1, '#0f6f9a');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    const sx = W * 0.75 - rx * 24; glowAt(g, sx, 40, 80, 'rgba(255,245,200,0.55)'); ell(g, sx, 40, 15, 15, '#fffbe0');
    for (let i = 0; i < 5; i++) { const cx = ((i * 150 + rx * 70) % (W + 100)) - 50, cy = 24 + (i % 3) * 14; ell(g, cx, cy, 30, 8, 'rgba(255,255,255,0.8)'); ell(g, cx + 16, cy - 5, 18, 7, 'rgba(255,255,255,0.85)'); }
    // дальние острова с пальмами
    const hz = H * 0.62;
    for (let i = 0; i < 3; i++) {
      const ix = ((i * 190 + rx * 110) % (W + 120)) - 60, iw = 50 + hash(i, rx) * 40;
      g.fillStyle = '#e8cf8f'; g.beginPath(); g.ellipse(ix, hz, iw, 9, 0, Math.PI, 0); g.fill();
      g.fillStyle = '#3f9e5a'; g.beginPath(); g.ellipse(ix, hz - 4, iw * 0.7, 9, 0, Math.PI, 0); g.fill();
      for (let k = 0; k < 2; k++) { const px = ix - 10 + k * 22; line(g, [[px, hz - 6], [px + 3, hz - 28]], 1.6, '#6b4a2a'); for (let a = 0; a < 5; a++) ell(g, px + 3 + Math.cos(a * 1.3) * 7, hz - 28 + Math.sin(a * 1.3) * 2.5, 7, 1.8, '#2e7d3e', a * 0.7); }
    }
    // парусник
    const bx = ((rx * 160 + 80) % (W + 60)) - 30;
    g.fillStyle = '#6b3f1f'; g.beginPath(); g.moveTo(bx - 18, hz - 4); g.lineTo(bx + 18, hz - 4); g.lineTo(bx + 12, hz + 2); g.lineTo(bx - 12, hz + 2); g.fill();
    g.fillStyle = '#fff8e7'; g.beginPath(); g.moveTo(bx, hz - 36); g.lineTo(bx, hz - 6); g.lineTo(bx + 16, hz - 8); g.fill(); g.beginPath(); g.moveTo(bx - 2, hz - 30); g.lineTo(bx - 2, hz - 6); g.lineTo(bx - 14, hz - 8); g.fill();
    g.fillStyle = '#e63946'; g.fillRect(bx - 1, hz - 40, 8, 4);
    // волны и блики
    g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 1;
    for (let i = 0; i < 14; i++) { const wx = hash(i, rx + 2) * W, wy = hz + 8 + hash(rx + 2, i) * (H - hz - 10); g.beginPath(); g.moveTo(wx - 6, wy); g.quadraticCurveTo(wx, wy - 2, wx + 6, wy); g.stroke(); }
    // дельфин и чайки
    if ((rx + ry) % 2 === 1) { const dx = W * 0.3, dy = hz + 14; g.fillStyle = '#5a7f9e'; g.beginPath(); g.moveTo(dx - 14, dy); g.quadraticCurveTo(dx, dy - 16, dx + 14, dy - 2); g.quadraticCurveTo(dx, dy - 8, dx - 14, dy); g.fill(); g.beginPath(); g.moveTo(dx - 2, dy - 10); g.lineTo(dx - 5, dy - 16); g.lineTo(dx + 2, dy - 11); g.fill(); }
    g.strokeStyle = 'rgba(60,60,70,0.7)'; g.lineWidth = 1;
    for (let i = 0; i < 4; i++) { const gx = hash(i, rx + 7) * W, gy = 50 + hash(rx + 7, i) * 40; g.beginPath(); g.moveTo(gx - 5, gy - 2); g.quadraticCurveTo(gx - 2, gy - 4, gx, gy); g.quadraticCurveTo(gx + 2, gy - 4, gx + 5, gy - 2); g.stroke(); }
  }
  function backPalace(g, W, H, rx, ry) {
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#120a3a'); gr.addColorStop(0.55, '#4a1f6e'); gr.addColorStop(1, '#d9774a');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 50; i++) { g.fillStyle = `rgba(255,255,240,${0.3 + hash(i, 5) * 0.6})`; g.fillRect(hash(i, rx + 3) * W, hash(rx + 3, i) * H * 0.4, 1, 1); }
    // застывшие вспышки салюта (живой салют — в игре, когда возвращается музыка)
    for (let i = 0; i < 3; i++) firework(g, hash(i, rx + 9) * W, 30 + hash(rx + 9, i) * 40, 0.55, ['rgba(255,210,63,0.9)', 'rgba(125,226,252,0.9)', 'rgba(255,93,143,0.9)'][i]);
    // золотой дворец с куполами и минаретами
    const base = H * 0.66, cx = W * 0.5 - (rx % 3 - 1) * 70;
    g.fillStyle = '#3a1f5a'; g.fillRect(cx - 130, base - 46, 260, 46);
    for (const [dx, w, h] of [[0, 70, 58], [-80, 40, 34], [80, 40, 34]]) {
      g.fillStyle = '#e6b422'; g.beginPath(); g.moveTo(cx + dx - w / 2, base - 46);
      g.bezierCurveTo(cx + dx - w * 0.62, base - 46 - h * 0.55, cx + dx - w * 0.12, base - 46 - h * 0.8, cx + dx, base - 46 - h);
      g.bezierCurveTo(cx + dx + w * 0.12, base - 46 - h * 0.8, cx + dx + w * 0.62, base - 46 - h * 0.55, cx + dx + w / 2, base - 46); g.fill();
      g.fillStyle = 'rgba(255,240,180,0.45)'; g.fillRect(cx + dx - w * 0.2, base - 46 - h * 0.7, 3, h * 0.5);
    }
    for (const dx of [-140, 140]) { g.fillStyle = '#4a2a6e'; g.fillRect(cx + dx - 6, base - 110, 12, 110); ell(g, cx + dx, base - 112, 8, 10, '#e6b422'); g.fillStyle = '#ffd23f'; g.fillRect(cx + dx - 0.7, base - 128, 1.4, 8); }
    g.fillStyle = 'rgba(255,210,120,0.85)';
    for (let i = 0; i < 9; i++) { const wx = cx - 110 + i * 27; g.beginPath(); g.moveTo(wx - 5, base - 8); g.lineTo(wx - 5, base - 26); g.quadraticCurveTo(wx, base - 34, wx + 5, base - 26); g.lineTo(wx + 5, base - 8); g.fill(); }
    // гирлянды фонариков
    for (let s = 0; s < 2; s++) {
      g.strokeStyle = 'rgba(255,220,150,0.6)'; g.lineWidth = 0.8; g.beginPath();
      for (let x = 0; x <= W; x += 8) g.lineTo(x, 20 + s * 26 + Math.sin(x * 0.03 + s) * 6 + Math.abs(Math.sin(x * 0.012)) * 10);
      g.stroke();
      for (let x = 10; x < W; x += 34) { const y = 20 + s * 26 + Math.sin(x * 0.03 + s) * 6 + Math.abs(Math.sin(x * 0.012)) * 10; ell(g, x, y + 4, 2.6, 3.4, ['#ff5d8f', '#ffd23f', '#7de2fc'][(x / 34 + s) % 3 | 0]); glowAt(g, x, y + 4, 8, 'rgba(255,200,120,0.3)'); }
    }
    // мраморная терраса
    g.fillStyle = 'rgba(240,230,250,0.25)'; g.fillRect(0, base, W, H - base);
    for (let i = 0; i < 8; i++) { const ax = i * 70 - 10 + (rx * 25) % 70; g.fillStyle = 'rgba(245,235,255,0.2)'; g.fillRect(ax, base - 20, 8, H); }
  }

  Object.assign(P, { water, fishJump, turtle, waterfall, pad, leafPad, liana, jungleTree, snakeBush, parrot, perch, crab, mapPiece, chest, starfish, pearl, fountain, cypress, musician, firework, plant, backdrop });
})(window.AQ_Props);
