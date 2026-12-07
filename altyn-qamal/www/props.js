'use strict';
/*  Декорации, животные и киноэффекты «Алтын Қамал» (всё рисуется кодом).
    Каждая функция получает контекст g и локальные координаты; t — время в секундах. */
window.AQ_Props = (function () {
  const TAU = Math.PI * 2;
  const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  function ell(g, x, y, rx, ry, col, rot) { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot || 0, 0, TAU); g.fill(); }
  function line(g, pts, w, col, cap) {
    g.strokeStyle = col; g.lineWidth = w; g.lineCap = cap || 'round'; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.stroke();
  }
  function glowAt(g, x, y, r, col) {
    g.save(); g.globalCompositeOperation = 'lighter';
    const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); g.restore();
  }

  // ───────────── Растения ─────────────
  // Пальма: изогнутый ствол с кольцами, веер листьев, гроздь фиников
  function palm(g, x, yF, h, seed, t, snowy) {
    const lean = (hash(seed, 3) - 0.5) * 26, sway = Math.sin(t * 0.9 + seed) * 2.2;
    const top = [x + lean + sway * 0.4, yF - h];
    const pts = [];
    for (let i = 0; i <= 10; i++) { const k = i / 10; pts.push([x + lean * k * k + sway * 0.4 * k * k, yF - h * k]); }
    for (let i = 0; i < 10; i++) {
      const a = pts[i], b = pts[i + 1], w = 6.5 - i * 0.3;
      line(g, [a, b], w, i % 2 ? '#7b4f27' : '#8f5f30', 'butt');
      g.fillStyle = 'rgba(40,20,5,0.35)'; g.fillRect(a[0] - w / 2, a[1] - 1, w, 1.2);
    }
    // финики
    for (let i = 0; i < 6; i++) ell(g, top[0] - 4 + (i % 3) * 3.5, top[1] + 4 + Math.floor(i / 3) * 3, 2, 2.4, i % 2 ? '#c8641e' : '#e07b28');
    // листья
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI / 2 + (i - 3) * 0.5 + Math.sin(t * 1.3 + i + seed) * 0.06;
      const len = 26 + (i % 2) * 6, droop = 14 + Math.abs(i - 3) * 3;
      const ex = top[0] + Math.cos(a) * len * 1.2, ey = top[1] + Math.sin(a) * len * 0.5 + droop;
      const mx = top[0] + Math.cos(a) * len * 0.6, my = top[1] + Math.sin(a) * len * 0.7 - 6;
      g.fillStyle = i % 2 ? '#2f9e44' : '#237a36';
      g.beginPath(); g.moveTo(top[0], top[1]);
      g.quadraticCurveTo(mx, my - 5, ex, ey); g.quadraticCurveTo(mx + 2, my + 4, top[0], top[1] + 2); g.fill();
      g.strokeStyle = 'rgba(200,255,170,0.35)'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(top[0], top[1]); g.quadraticCurveTo(mx, my - 1, ex, ey); g.stroke();
      if (snowy) { g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(top[0], top[1] - 1); g.quadraticCurveTo(mx, my - 6, ex, ey - 1); g.stroke(); }
    }
    return top;
  }
  // Ель под снегом (зимний сад)
  function fir(g, x, yF, h, seed, t) {
    g.fillStyle = '#4a2e1a'; g.fillRect(x - 2.5, yF - 10, 5, 10);
    const tiers = 4;
    for (let i = 0; i < tiers; i++) {
      const k = i / tiers, w = (1 - k) * h * 0.42 + 5, y0 = yF - 8 - k * h * 0.85, y1 = y0 - h * 0.34;
      g.fillStyle = i % 2 ? '#1d5c45' : '#174d3a';
      g.beginPath(); g.moveTo(x - w, y0); g.lineTo(x, y1); g.lineTo(x + w, y0); g.closePath(); g.fill();
      g.fillStyle = '#f3f8ff';
      g.beginPath(); g.moveTo(x - w * 0.55, y0 - (y0 - y1) * 0.45); g.lineTo(x, y1); g.lineTo(x + w * 0.55, y0 - (y0 - y1) * 0.45);
      g.quadraticCurveTo(x, y0 - (y0 - y1) * 0.25, x - w * 0.55, y0 - (y0 - y1) * 0.45); g.fill();
      g.fillRect(x - w, y0 - 1.5, w * 2, 2);
    }
    // гирлянда-огоньки
    for (let i = 0; i < 6; i++) {
      const on = Math.sin(t * 3 + i * 1.7 + seed) > 0;
      const px = x + (hash(seed, i) - 0.5) * h * 0.5, py = yF - 14 - hash(i, seed) * h * 0.7;
      g.fillStyle = on ? ['#ffd23f', '#ff5d8f', '#7de2fc'][i % 3] : 'rgba(255,255,255,0.25)';
      g.fillRect(px - 1, py - 1, 2, 2);
    }
  }
  // Куст / цветы / кактус / роза — мелкий декор на полу
  function plant(g, kind, x, yF, seed, t) {
    const sw = Math.sin(t * 1.5 + seed) * 1.2;
    if (kind === 'cactus') {
      g.fillStyle = '#3c8d4f'; g.fillRect(x - 3, yF - 22, 6, 18); ell(g, x, yF - 22, 3, 3, '#3c8d4f');
      g.fillRect(x - 9, yF - 16, 3, 8); g.fillRect(x - 9, yF - 10, 6, 3); g.fillRect(x + 6, yF - 19, 3, 9); g.fillRect(x + 3, yF - 12, 6, 3);
      ell(g, x, yF - 25, 2.2, 2, '#ff5d8f');
      return;
    }
    if (kind === 'snow') { // сугроб с ледяными кристаллами
      ell(g, x, yF - 6, 13, 5, '#eaf3ff'); ell(g, x - 5, yF - 8, 7, 4, '#ffffff');
      g.fillStyle = 'rgba(125,226,252,0.8)'; g.beginPath(); g.moveTo(x + 6, yF - 8); g.lineTo(x + 8, yF - 20); g.lineTo(x + 10, yF - 8); g.fill();
      return;
    }
    const leaf = kind === 'rose' ? '#1e6b3a' : '#2e8b57';
    for (let i = 0; i < 5; i++) ell(g, x - 8 + i * 4 + sw * (i % 2), yF - 8 - (i % 2) * 4, 6, 5, i % 2 ? leaf : '#256f45');
    const fc = kind === 'rose' ? ['#e63946', '#ff5d8f'] : ['#ffd23f', '#c77dff'];
    for (let i = 0; i < 4; i++) ell(g, x - 7 + i * 5 + sw, yF - 13 - (i % 2) * 4, 2.2, 2.2, fc[i % 2]);
  }

  // ───────────── Животные ─────────────
  // Обезьяна на пальме. mood: 0 — голодная (тянет руку), 1 — сыта (ест фрукт, качается)
  function monkey(g, x, y, t, mood, face, s) {
    s = s || 1; face = face || 1;
    g.save(); g.translate(x, y); g.scale(s * face, s);
    const bob = mood ? Math.sin(t * 6) * 1.5 : Math.sin(t * 2) * 0.6;
    // хвост
    g.strokeStyle = '#6b4226'; g.lineWidth = 2.2; g.lineCap = 'round';
    g.beginPath(); g.moveTo(-5, 6); g.bezierCurveTo(-16, 10, -18, -2 + Math.sin(t * 2.5) * 4, -10, -6 + Math.sin(t * 2.5) * 3); g.stroke();
    // тело
    ell(g, 0, 3 + bob, 7, 8.5, '#7a4b2a'); ell(g, 1.5, 5 + bob, 4, 5, '#d9a877');
    // ноги
    ell(g, -4, 11 + bob, 3.5, 2.6, '#6b4226'); ell(g, 4, 11 + bob, 3.5, 2.6, '#6b4226');
    // голова
    const hy = -8 + bob;
    ell(g, -6, hy - 1, 3, 3, '#7a4b2a'); ell(g, 6, hy - 1, 3, 3, '#7a4b2a'); ell(g, -6, hy - 1, 1.6, 1.6, '#d9a877'); ell(g, 6, hy - 1, 1.6, 1.6, '#d9a877');
    ell(g, 0, hy, 6.5, 6, '#7a4b2a'); ell(g, 1, hy + 1.5, 4.5, 3.8, '#e7bb8c');
    g.fillStyle = '#1a0f08'; g.fillRect(-1.6, hy - 1.5, 1.5, 1.8); g.fillRect(2.2, hy - 1.5, 1.5, 1.8);
    if (mood) { g.strokeStyle = '#1a0f08'; g.lineWidth = 0.8; g.beginPath(); g.arc(1.2, hy + 2, 2, 0.2, Math.PI - 0.2); g.stroke(); }
    else { g.fillStyle = '#1a0f08'; g.fillRect(0, hy + 2.6, 2.6, 0.9); }
    // руки
    if (mood) {
      const a = Math.sin(t * 6) * 0.3;
      line(g, [[5, 0 + bob], [8, -4 + bob + a * 4], [5, -5 + bob]], 2.4, '#6b4226');
      ell(g, 5, -6 + bob, 3, 3, '#e63946'); ell(g, 5, -8 + bob, 1, 1.2, '#2e8b57');
    } else {
      const reach = Math.sin(t * 3) * 2;
      line(g, [[5, 0 + bob], [11 + reach, -3 + bob], [15 + reach, -2 + bob]], 2.4, '#6b4226');
    }
    line(g, [[-5, 0 + bob], [-8, -6 + bob], [-6, -12 + bob]], 2.4, '#6b4226');
    g.restore();
  }
  // Слон в царской попоне: качает хоботом, хлопает ушами, иногда трубит
  function elephant(g, x, yF, t, face, seed) {
    g.save(); g.translate(x, yF - 4); g.scale(face, 1);
    const step = Math.sin(t * 1.2 + seed) * 1.2, ear = Math.sin(t * 2.2 + seed) * 0.12, trunk = Math.sin(t * 1.1 + seed);
    const trumpet = (t * 0.25 + seed * 0.1) % 1 > 0.92;
    const body = '#8e8a9c', dark = '#6f6b80', light = '#a9a5b8';
    // хвост
    line(g, [[-30, -32], [-36, -22 + Math.sin(t * 3) * 3], [-35, -16]], 1.6, dark);
    // задние ноги
    g.fillStyle = dark; g.fillRect(-26, -24, 10, 24 + step * 0.5); g.fillRect(10, -24, 10, 24 - step * 0.5);
    // тело
    ell(g, -4, -34, 30, 19, body);
    ell(g, -4, -42, 24, 9, light);
    // попона
    g.fillStyle = '#b5172f'; g.beginPath(); g.moveTo(-20, -50); g.lineTo(10, -50); g.lineTo(14, -26); g.lineTo(-24, -26); g.closePath(); g.fill();
    g.fillStyle = '#ffd23f'; g.fillRect(-22, -29, 36, 3);
    for (let i = 0; i < 6; i++) { ell(g, -19 + i * 6, -23, 1.6, 2.2, '#ffd23f'); }
    g.strokeStyle = '#ffd23f'; g.lineWidth = 1; g.beginPath(); g.moveTo(-14, -46); g.lineTo(-5, -38); g.lineTo(4, -46); g.stroke();
    // передние ноги
    g.fillStyle = body; g.fillRect(-20, -24, 10, 24 - step * 0.5); g.fillRect(16, -24, 10, 24 + step * 0.5);
    g.fillStyle = '#d7d3e0'; for (const lx of [-20, 16]) for (let i = 0; i < 3; i++) g.fillRect(lx + 1 + i * 3, -2, 2, 2);
    // голова
    ell(g, 26, -42, 13, 12, body);
    // ухо
    g.save(); g.translate(20, -44); g.rotate(ear); ell(g, -2, 2, 9, 12, dark); ell(g, -2, 2, 6, 9, '#c79aa5'); g.restore();
    // бивень и хобот
    line(g, [[32, -34], [38, -30], [41, -33]], 2.4, '#fff8e7');
    const tx = trumpet ? 46 : 40 + trunk * 3, ty = trumpet ? -62 : -12 + trunk * 2;
    g.strokeStyle = body; g.lineWidth = 6; g.lineCap = 'round';
    g.beginPath(); g.moveTo(34, -40); g.bezierCurveTo(42, -32, trumpet ? 50 : 42, trumpet ? -48 : -24, tx, ty); g.stroke();
    g.fillStyle = '#1a1220'; g.beginPath(); g.arc(28, -46, 1.6, 0, TAU); g.fill();
    // налобное украшение
    g.fillStyle = '#ffd23f'; g.beginPath(); g.moveTo(24, -55); g.lineTo(30, -52); g.lineTo(26, -47); g.closePath(); g.fill();
    if (trumpet) { g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 1; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(tx + 2, ty - 2, 4 + i * 4, -1.2, 0.2); g.stroke(); } }
    g.restore();
    return trumpet;
  }
  // Верблюд (двугорбый, бактриан)
  function camel(g, x, yF, t, face) {
    g.save(); g.translate(x, yF); g.scale(face || 1, 1);
    const c = '#b07a45', d = '#8f5f33', st = Math.sin(t * 3);
    for (const [lx, ph] of [[-12, 0], [-7, 1], [8, 1], [13, 0]]) line(g, [[lx, -22], [lx + (ph ? st : -st) * 3, -11], [lx + (ph ? st : -st) * 1.5, 0]], 2.6, ph ? c : d);
    ell(g, 0, -27, 17, 8, c);
    ell(g, -6, -35, 6, 6, c); ell(g, 6, -35, 6, 6, c);
    g.fillStyle = '#b5172f'; g.fillRect(-2, -36, 4, 10);
    line(g, [[14, -28], [20, -36], [21, -46]], 5, c);
    ell(g, 25, -47, 6, 3.4, c, 0.15);
    g.fillStyle = '#2a1a10'; g.fillRect(25, -49, 1.3, 1.3);
    line(g, [[-17, -27], [-21, -20]], 1.5, d);
    g.restore();
  }
  // Крокодил в канале под мостком. st: 0 — под водой, 0.5 — всплывает, 1 — щёлкает пастью
  function crocodile(g, x, yF, t, st, seed) {
    // вода в канале (перед плитой пола)
    const wy = yF + 2;
    const wg = g.createLinearGradient(0, wy, 0, wy + 12); wg.addColorStop(0, '#1f8a8a'); wg.addColorStop(1, '#0d3b46');
    g.fillStyle = wg; g.fillRect(x - 20, wy, 40, 12);
    g.strokeStyle = 'rgba(200,255,250,0.5)'; g.lineWidth = 0.8;
    for (let i = 0; i < 3; i++) { const ox = ((t * 10 + i * 13 + seed) % 40) - 20; g.beginPath(); g.moveTo(x + ox - 4, wy + 3 + i * 3); g.lineTo(x + ox + 4, wy + 3 + i * 3); g.stroke(); }
    // доски мостка
    g.fillStyle = '#8a5a2b'; for (let i = 0; i < 5; i++) g.fillRect(x - 20 + i * 8 + 0.5, yF - 5, 7, 5);
    g.fillStyle = '#5e3b1b'; g.fillRect(x - 20, yF, 40, 2);
    if (st <= 0) { // только глаза над водой
      const ex = x - 8 + Math.sin(t * 0.7 + seed) * 6;
      ell(g, ex, wy + 1, 3, 2, '#3f7d3a'); ell(g, ex + 6, wy + 1, 3, 2, '#3f7d3a');
      g.fillStyle = '#ffe066'; g.fillRect(ex - 0.6, wy, 1.4, 1.2); g.fillRect(ex + 5.4, wy, 1.4, 1.2);
      return;
    }
    const open = st >= 1 ? 0.55 + Math.abs(Math.sin(t * 9)) * 0.45 : 0.1;
    const rise = st >= 1 ? 30 : 12;
    g.save(); g.translate(x, wy + 4);
    // нижняя челюсть
    g.fillStyle = '#356b31';
    g.beginPath(); g.moveTo(-10, 0); g.lineTo(-6, -rise * 0.9); g.lineTo(4, -rise * 0.9 + open * 4); g.lineTo(10, 0); g.closePath(); g.fill();
    // верхняя челюсть (раскрывается)
    g.save(); g.translate(-4, -rise * 0.5); g.rotate(-open * 0.9);
    g.fillStyle = '#4a8f43'; g.beginPath(); g.moveTo(-6, 4); g.lineTo(-2, -rise * 0.75); g.lineTo(9, -rise * 0.65); g.lineTo(12, 4); g.closePath(); g.fill();
    g.fillStyle = '#fff8e7'; for (let i = 0; i < 5; i++) { const yy = -rise * 0.65 + 4 + i * (rise * 0.13); g.beginPath(); g.moveTo(10, yy); g.lineTo(13.5, yy + 1.5); g.lineTo(10, yy + 3); g.fill(); }
    g.fillStyle = '#6aa95f'; for (let i = 0; i < 4; i++) g.fillRect(-1 + i * 2.5, -rise * 0.4 + i * 3, 2, 2);
    ell(g, 1, -rise * 0.55, 2.6, 2.6, '#ffe066'); g.fillStyle = '#1a1a10'; g.fillRect(0.5, -rise * 0.55 - 1.6, 1, 3.2);
    g.restore();
    g.fillStyle = '#c94f5f'; g.fillRect(-3, -rise * 0.6, 8, rise * 0.4);
    g.restore();
    if (st >= 1) { g.fillStyle = 'rgba(220,255,250,0.7)'; for (let i = 0; i < 5; i++) g.fillRect(x - 12 + hash(i, Math.floor(t * 8)) * 24, wy - 2 - hash(Math.floor(t * 8), i) * 6, 1.5, 1.5); }
  }
  // Сказочные существа: tulpar — крылатый конь, barys — снежный барс, samruk — птица Самұрық, deer — золотой олень
  function creature(g, kind, x, y, s, t, face) {
    g.save(); g.translate(x, y); g.scale(s * (face || 1), s);
    const fl = Math.sin(t * 7);
    if (kind === 'tulpar') {
      // крылья (заднее)
      g.fillStyle = '#d9f0ff'; g.beginPath(); g.moveTo(-2, -22); g.quadraticCurveTo(-14, -44 - fl * 8, -26, -36 - fl * 10); g.quadraticCurveTo(-14, -30, -2, -18); g.fill();
      ell(g, 0, -18, 16, 8, '#f8f8ff');
      for (const [lx, ph] of [[-11, 0], [-7, 1], [8, 2], [12, 3]]) line(g, [[lx, -12], [lx + Math.sin(t * 5 + ph) * 2, -2], [lx, 6]], 2.6, '#e8e8f2');
      line(g, [[12, -22], [18, -34], [20, -38]], 5, '#f8f8ff');
      ell(g, 23, -38, 6, 4, '#f8f8ff', 0.4); g.fillStyle = '#1a1a2a'; g.fillRect(24, -40, 1.4, 1.4);
      line(g, [[10, -26], [16, -40], [14, -44]], 2.2, '#ffd23f');
      line(g, [[-15, -20], [-24, -14 + fl * 2], [-22, -8]], 2.4, '#ffd23f');
      g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(2, -22); g.quadraticCurveTo(-6, -52 - fl * 10, -22, -46 - fl * 12); g.quadraticCurveTo(-8, -32, 4, -18); g.fill();
      g.strokeStyle = '#7de2fc'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(0, -24); g.quadraticCurveTo(-8, -44 - fl * 10, -20, -45 - fl * 12); g.stroke();
    } else if (kind === 'barys') {
      const pace = Math.sin(t * 4);
      line(g, [[-14, -10], [-24, -14], [-28, -24 + Math.sin(t * 2) * 4]], 4, '#e6e8ee');
      ell(g, 0, -12, 15, 7, '#eceef3');
      for (const [lx, ph] of [[-10, 0], [-6, 1], [7, 1], [11, 0]]) line(g, [[lx, -8], [lx + pace * (ph ? 2 : -2), 0]], 3.2, '#dfe2ea');
      ell(g, 16, -16, 6.5, 5.5, '#eceef3'); ell(g, 13, -21, 2, 2, '#eceef3'); ell(g, 19, -21, 2, 2, '#eceef3');
      g.fillStyle = '#2b2b33'; for (let i = 0; i < 9; i++) { const px = -12 + hash(i, 5) * 24, py = -16 + hash(5, i) * 8; g.beginPath(); g.arc(px, py, 1.3, 0, TAU); g.fill(); }
      g.fillStyle = '#5ac8fa'; g.fillRect(17, -18, 1.6, 1.4); g.fillStyle = '#c94f5f'; g.fillRect(21, -14, 1.5, 1);
    } else if (kind === 'samruk') {
      // хвост-веер
      for (let i = 0; i < 5; i++) { const a = 2.4 + i * 0.18; g.strokeStyle = ['#ffd23f', '#ff9f1c', '#2ec4b6', '#ffd23f', '#ff5d8f'][i]; g.lineWidth = 3; g.beginPath(); g.moveTo(-6, -14); g.quadraticCurveTo(-6 + Math.cos(a) * 14, -14 + Math.sin(a) * 6, -6 + Math.cos(a) * 26, -8 + Math.sin(a) * 18 + Math.sin(t * 2 + i) * 2); g.stroke(); }
      ell(g, 0, -16, 10, 7, '#ff9f1c');
      g.fillStyle = '#ffd23f'; g.beginPath(); g.moveTo(-2, -18); g.quadraticCurveTo(-8, -36 - fl * 8, -22, -34 - fl * 10); g.quadraticCurveTo(-8, -24, 4, -14); g.fill();
      line(g, [[6, -20], [10, -28]], 4, '#ff9f1c'); ell(g, 11, -31, 4, 3.6, '#ffb703');
      g.fillStyle = '#ffd23f'; g.beginPath(); g.moveTo(14, -31); g.lineTo(19, -30); g.lineTo(14, -28); g.fill();
      g.fillStyle = '#2ec4b6'; for (let i = 0; i < 3; i++) g.fillRect(8 + i * 2, -38 + i, 1.2, 4);
      g.fillStyle = '#1a1a2a'; g.fillRect(12, -32.5, 1.3, 1.3);
      line(g, [[-2, -10], [-2, -2]], 1.4, '#8a5a2b'); line(g, [[3, -10], [3, -2]], 1.4, '#8a5a2b');
    } else { // deer
      ell(g, 0, -14, 13, 6.5, '#e0a93b');
      for (const [lx, ph] of [[-9, 0], [-5, 1], [6, 1], [10, 0]]) line(g, [[lx, -10], [lx + Math.sin(t * 3 + ph) * 1.5, 0]], 2.2, '#c98f2a');
      line(g, [[10, -18], [14, -26]], 4, '#e0a93b'); ell(g, 16, -28, 5, 3.4, '#e0a93b', 0.3);
      g.strokeStyle = '#fff3b0'; g.lineWidth = 1.2;
      g.beginPath(); g.moveTo(14, -31); g.lineTo(12, -40); g.moveTo(13, -36); g.lineTo(9, -39); g.moveTo(16, -31); g.lineTo(20, -40); g.moveTo(18, -36); g.lineTo(22, -37); g.stroke();
      g.fillStyle = '#1a1a2a'; g.fillRect(17, -29, 1.3, 1.3);
      g.fillStyle = 'rgba(255,255,255,0.7)'; for (let i = 0; i < 6; i++) g.fillRect(-9 + i * 3, -16 + (i % 2) * 3, 1.2, 1.2);
    }
    g.restore();
    if (kind === 'deer' || kind === 'samruk') glowAt(g, x, y - 18 * s, 22 * s, 'rgba(255,220,120,0.18)');
  }
  // Клетка зверинца: постамент, золотые прутья, купол
  function cage(g, x, yF, kind, t, open) {
    const w = 34, h = 50, x0 = x - w / 2, yb = yF - 6, yt = yb - h;
    g.fillStyle = '#5b3a6e'; g.fillRect(x0 - 3, yb - 2, w + 6, 6);
    g.fillStyle = '#ffd23f'; g.fillRect(x0 - 3, yb - 3, w + 6, 1.5);
    if (!open) creature(g, kind, x + 2, yb - 2, 0.62, t, 1);
    // прутья
    g.strokeStyle = '#e6b422'; g.lineWidth = 1.4;
    for (let i = 0; i <= 6; i++) {
      const bx = x0 + i * (w / 6);
      if (open && i >= 2 && i <= 4) continue;
      g.beginPath(); g.moveTo(bx, yb); g.lineTo(bx, yt); g.stroke();
    }
    g.beginPath(); g.moveTo(x0, yt); g.quadraticCurveTo(x, yt - 20, x0 + w, yt); g.stroke();
    g.beginPath(); g.moveTo(x0, yt); g.lineTo(x0 + w, yt); g.moveTo(x0, yb - 14); g.lineTo(x0 + w, yb - 14); g.stroke();
    g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(x, yt - 16, 3, 0, TAU); g.fill();
    g.strokeStyle = '#ffd23f'; g.beginPath(); g.arc(x, yt - 21, 3, 0, TAU); g.stroke();
    if (open) { // распахнутая дверца
      g.strokeStyle = 'rgba(230,180,34,0.8)';
      for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(x0 + w + 2 + i * 4, yb - 2); g.lineTo(x0 + w + 2 + i * 4, yt + 4); g.stroke(); }
    } else {
      g.fillStyle = '#b07d10'; g.fillRect(x - 3, yb - 26, 6, 7); g.strokeStyle = '#b07d10'; g.beginPath(); g.arc(x, yb - 26, 2.5, Math.PI, 0); g.stroke();
    }
  }
  // ───────────── Предметы ─────────────
  function keyItem(g, x, y, t) {
    const b = Math.sin(t * 3) * 2; y += b;
    glowAt(g, x, y, 14, 'rgba(255,210,63,0.35)');
    g.strokeStyle = '#ffd23f'; g.lineWidth = 2; g.beginPath(); g.arc(x - 5, y, 3.5, 0, TAU); g.stroke();
    g.fillStyle = '#ffd23f'; g.fillRect(x - 1.5, y - 1, 10, 2); g.fillRect(x + 5, y, 2, 4); g.fillRect(x + 8, y, 1.6, 3);
  }
  function fruit(g, x, y, t) {
    const b = Math.sin(t * 3 + x) * 1.5; y += b;
    glowAt(g, x, y, 12, 'rgba(255,120,80,0.3)');
    ell(g, x, y, 5, 5, '#d62839'); ell(g, x - 1.5, y - 1.5, 1.6, 1.6, 'rgba(255,255,255,0.5)');
    g.fillStyle = '#ffb3b3'; g.beginPath(); g.moveTo(x - 2, y - 4.5); g.lineTo(x, y - 7); g.lineTo(x + 2, y - 4.5); g.fill();
  }
  function coin(g, x, y, t) {
    const k = Math.cos(t * 4 + x * 0.1), w = Math.max(0.6, Math.abs(k) * 5);
    y += Math.sin(t * 2.5 + x) * 1.2;
    ell(g, x, y, w, 5, k > 0 ? '#ffd23f' : '#e6a817');
    if (w > 2) { g.fillStyle = '#b07d10'; g.fillRect(x - w * 0.35, y - 1.2, w * 0.7, 2.4); }
    g.fillStyle = 'rgba(255,255,255,0.7)'; g.fillRect(x - w * 0.5, y - 3, 1, 1.6);
  }
  // Фонарь: ice — ледяной фонарь, forge — горн-жаровня
  function lantern(g, x, yF, lit, t, kind) {
    if (kind === 'forge') {
      g.strokeStyle = '#3a2a2a'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(x - 9, yF - 5); g.lineTo(x - 5, yF - 20); g.moveTo(x + 9, yF - 5); g.lineTo(x + 5, yF - 20); g.moveTo(x, yF - 5); g.lineTo(x, yF - 20); g.stroke();
      g.fillStyle = '#4a3434'; g.beginPath(); g.moveTo(x - 12, yF - 24); g.lineTo(x + 12, yF - 24); g.lineTo(x + 7, yF - 17); g.lineTo(x - 7, yF - 17); g.closePath(); g.fill();
      g.fillStyle = '#ffcf40'; g.fillRect(x - 12, yF - 25, 24, 1.5);
      if (lit) {
        for (let i = 0; i < 5; i++) { const fh = 8 + Math.abs(Math.sin(t * 9 + i * 1.3)) * 8; g.fillStyle = i % 2 ? '#ff9f1c' : '#ffd166'; g.beginPath(); g.moveTo(x - 9 + i * 4.5, yF - 24); g.lineTo(x - 7 + i * 4.5, yF - 24 - fh); g.lineTo(x - 5 + i * 4.5, yF - 24); g.fill(); }
        glowAt(g, x, yF - 30, 36, 'rgba(255,150,40,0.45)');
      } else { g.fillStyle = '#2a2020'; g.fillRect(x - 9, yF - 27, 18, 3); }
      return;
    }
    // ледяной фонарь: прозрачная призма на ножке
    g.fillStyle = 'rgba(200,235,255,0.5)'; g.fillRect(x - 3, yF - 18, 6, 13);
    g.fillStyle = 'rgba(210,240,255,0.75)';
    g.beginPath(); g.moveTo(x - 10, yF - 18); g.lineTo(x - 7, yF - 40); g.lineTo(x, yF - 46); g.lineTo(x + 7, yF - 40); g.lineTo(x + 10, yF - 18); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 0.8; g.stroke();
    g.beginPath(); g.moveTo(x - 4, yF - 22); g.lineTo(x - 2, yF - 40); g.stroke();
    if (lit) {
      const f = 1 + Math.sin(t * 8) * 0.15;
      ell(g, x, yF - 28, 3.2 * f, 5.5 * f, '#ffb347'); ell(g, x, yF - 27, 1.6, 3, '#fff3b0');
      glowAt(g, x, yF - 28, 40, 'rgba(255,200,120,0.45)');
    } else ell(g, x, yF - 26, 2, 1.2, '#55627a');
  }

  // ───────────── Задники улицы ─────────────
  function dome(g, x, yB, w, h, col, tip) {
    g.fillStyle = col; g.beginPath(); g.moveTo(x - w / 2, yB);
    g.bezierCurveTo(x - w * 0.62, yB - h * 0.55, x - w * 0.12, yB - h * 0.8, x, yB - h);
    g.bezierCurveTo(x + w * 0.12, yB - h * 0.8, x + w * 0.62, yB - h * 0.55, x + w / 2, yB); g.fill();
    if (tip) { g.fillStyle = tip; g.fillRect(x - 0.7, yB - h - 6, 1.4, 6); g.beginPath(); g.arc(x, yB - h - 7, 1.6, 0, TAU); g.fill(); }
  }
  function skyline(g, W, base, rx, col, hi, kind) {
    // крепостные стены, купола, минареты, юрты
    for (let i = 0; i < 9; i++) {
      const sx = ((i * 71 + rx * 37) % (W + 60)) - 30, h = 22 + hash(i, rx) * 34, w = 26 + hash(rx, i) * 30;
      g.fillStyle = col; g.fillRect(sx - w / 2, base - h, w, h);
      for (let k = 0; k < Math.floor(w / 7); k++) g.fillRect(sx - w / 2 + k * 7, base - h - 3, 4, 3);
      if (hash(i, rx + 9) > 0.45) dome(g, sx, base - h, w * 0.7, 18 + hash(i, 4) * 10, hi, hi);
      if (hash(i, rx + 3) > 0.6) { g.fillStyle = col; g.fillRect(sx + w / 2 - 4, base - h - 40, 5, 40); dome(g, sx + w / 2 - 1.5, base - h - 40, 8, 8, hi, hi); }
      g.fillStyle = kind === 'winter' ? 'rgba(255,230,160,0.7)' : 'rgba(255,220,140,0.55)';
      for (let k = 0; k < 3; k++) if (hash(i * 3 + k, rx) > 0.5) g.fillRect(sx - w / 3 + k * w / 3, base - h * 0.6, 2, 3);
    }
    if (kind === 'oasis') for (let i = 0; i < 3; i++) { // юрты на переднем плане
      const yx = ((i * 157 + rx * 53) % W);
      g.fillStyle = '#e9d8b4'; g.beginPath(); g.moveTo(yx - 14, base); g.lineTo(yx - 14, base - 9); g.quadraticCurveTo(yx, base - 22, yx + 14, base - 9); g.lineTo(yx + 14, base); g.fill();
      g.strokeStyle = '#b5172f'; g.lineWidth = 1; g.beginPath(); g.moveTo(yx - 14, base - 9); g.lineTo(yx + 14, base - 9); g.stroke();
      g.fillStyle = '#6b4226'; g.fillRect(yx - 3, base - 7, 6, 7);
    }
  }
  function backdrop(g, kind, W, H, rx, ry) {
    if (kind === 'oasis') {
      const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#1e5aa8'); gr.addColorStop(0.55, '#6fb3d9'); gr.addColorStop(1, '#f6d49a');
      g.fillStyle = gr; g.fillRect(0, 0, W, H);
      glowAt(g, W * 0.8 - rx * 30, 40, 70, 'rgba(255,240,180,0.6)'); ell(g, W * 0.8 - rx * 30, 40, 13, 13, '#fff6d0');
      for (let i = 0; i < 4; i++) { const cx = ((i * 140 + rx * 60) % (W + 80)) - 40; ell(g, cx, 30 + i * 9, 26, 6, 'rgba(255,255,255,0.55)'); ell(g, cx + 14, 27 + i * 9, 16, 5, 'rgba(255,255,255,0.6)'); }
      g.fillStyle = '#e3b778'; g.beginPath(); g.moveTo(0, H * 0.72);
      for (let x = 0; x <= W; x += 20) g.lineTo(x, H * 0.7 - Math.sin((x + rx * 200) * 0.012) * 12); g.lineTo(W, H); g.lineTo(0, H); g.fill();
      skyline(g, W, H * 0.72, rx + ry * 5, 'rgba(176,120,70,0.75)', '#2ec4b6', 'oasis');
      for (let i = 0; i < 5; i++) { // силуэты пальм вдали
        const px = ((i * 113 + rx * 41) % W), base = H * 0.74;
        g.strokeStyle = 'rgba(60,90,50,0.6)'; g.lineWidth = 2; g.beginPath(); g.moveTo(px, base); g.quadraticCurveTo(px + 4, base - 20, px + 2, base - 34); g.stroke();
        g.fillStyle = 'rgba(50,100,55,0.6)'; for (let k = 0; k < 5; k++) ell(g, px + 2 + Math.cos(k * 1.3) * 8, base - 34 + Math.sin(k * 1.3) * 3, 8, 2.4, 'rgba(50,100,55,0.6)', k * 0.6);
      }
      // караван верблюдов
      for (let i = 0; i < 3; i++) {
        const cx = ((i * 26 + rx * 90) % W), cy = H * 0.66 + 6;
        g.fillStyle = 'rgba(120,80,40,0.7)'; ell(g, cx, cy - 6, 7, 3.5, 'rgba(120,80,40,0.7)'); ell(g, cx - 2, cy - 9, 3, 3, 'rgba(120,80,40,0.7)');
        g.fillRect(cx + 5, cy - 12, 2, 7); ell(g, cx + 8, cy - 12, 2.5, 1.6, 'rgba(120,80,40,0.7)');
        for (let k = 0; k < 4; k++) g.fillRect(cx - 5 + k * 3, cy - 4, 1, 5);
      }
      return;
    }
    if (kind === 'zoo') {
      const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#2b1a4f'); gr.addColorStop(0.5, '#7a3e8e'); gr.addColorStop(1, '#f08a5d');
      g.fillStyle = gr; g.fillRect(0, 0, W, H);
      skyline(g, W, H * 0.8, rx + ry * 7, 'rgba(60,25,70,0.8)', '#ffd23f', 'zoo');
      // мраморная аркада
      for (let i = 0; i < 7; i++) {
        const ax = i * 80 - 20 + (rx * 30) % 80;
        g.fillStyle = 'rgba(235,225,245,0.18)'; g.fillRect(ax, 40, 10, H - 40);
        g.strokeStyle = 'rgba(255,240,255,0.22)'; g.lineWidth = 3; g.beginPath(); g.arc(ax + 45, 70, 35, Math.PI, 0); g.stroke();
      }
      // свисающие лианы и фонарики
      for (let i = 0; i < 10; i++) {
        const lx = hash(i, rx + 2) * W, len = 20 + hash(rx, i) * 40;
        g.strokeStyle = 'rgba(46,139,87,0.7)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(lx, 0); g.quadraticCurveTo(lx + 6, len / 2, lx, len); g.stroke();
        for (let k = 0; k < 4; k++) ell(g, lx + (k % 2 ? 3 : -3), k * len / 4 + 4, 2.6, 1.4, 'rgba(60,170,100,0.8)', k);
        if (i % 3 === 0) { ell(g, lx, len + 4, 3, 4, '#ff9f1c'); glowAt(g, lx, len + 4, 14, 'rgba(255,170,60,0.35)'); }
      }
      return;
    }
    if (kind === 'winter') {
      const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#061633'); gr.addColorStop(0.6, '#1d3b6e'); gr.addColorStop(1, '#6f8fc7');
      g.fillStyle = gr; g.fillRect(0, 0, W, H);
      for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(255,255,255,${0.3 + hash(i, 7) * 0.6})`; g.fillRect(hash(i, rx + 1) * W, hash(rx + 1, i) * H * 0.5, 1, 1); }
      // северное сияние
      g.save(); g.globalCompositeOperation = 'lighter';
      for (let b = 0; b < 3; b++) {
        const ag = g.createLinearGradient(0, 10, 0, 90); ag.addColorStop(0, 'rgba(0,0,0,0)'); ag.addColorStop(0.5, ['rgba(80,255,180,0.16)', 'rgba(120,180,255,0.14)', 'rgba(200,120,255,0.1)'][b]); ag.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = ag; g.beginPath(); g.moveTo(0, 30 + b * 10);
        for (let x = 0; x <= W; x += 16) g.lineTo(x, 30 + b * 10 + Math.sin((x + rx * 160) * 0.02 + b) * 14);
        for (let x = W; x >= 0; x -= 16) g.lineTo(x, 80 + b * 10 + Math.sin((x + rx * 160) * 0.02 + b) * 14);
        g.fill();
      }
      g.restore();
      ell(g, W * 0.18 + rx * 20, 36, 11, 11, '#f4f7ff'); ell(g, W * 0.18 + rx * 20 + 4, 33, 10, 10, '#0f2550');
      g.fillStyle = '#dfe9f8'; g.beginPath(); g.moveTo(0, H * 0.78);
      for (let x = 0; x <= W; x += 20) g.lineTo(x, H * 0.76 - Math.sin((x + rx * 170) * 0.015) * 10); g.lineTo(W, H); g.lineTo(0, H); g.fill();
      skyline(g, W, H * 0.78, rx + ry * 3, 'rgba(40,60,110,0.85)', '#e8f4ff', 'winter');
      for (let i = 0; i < 6; i++) { const fx = ((i * 97 + rx * 47) % W); g.fillStyle = 'rgba(25,60,70,0.7)'; g.beginPath(); g.moveTo(fx - 8, H * 0.8); g.lineTo(fx, H * 0.8 - 26); g.lineTo(fx + 8, H * 0.8); g.fill(); g.fillStyle = 'rgba(240,248,255,0.8)'; g.beginPath(); g.moveTo(fx - 4, H * 0.8 - 13); g.lineTo(fx, H * 0.8 - 26); g.lineTo(fx + 4, H * 0.8 - 13); g.fill(); }
    }
  }

  // ───────────── Питомцы ─────────────
  function eagle(g, x, y, t, face) {
    g.save(); g.translate(x, y); g.scale(face, 1);
    const f = Math.sin(t * 9);
    g.fillStyle = '#5a3a1e'; g.beginPath(); g.moveTo(-2, 0); g.quadraticCurveTo(-10, -10 - f * 8, -20, -4 - f * 10); g.quadraticCurveTo(-10, 0, -2, 3); g.fill();
    ell(g, 0, 1, 7, 3.6, '#6b4226');
    g.fillStyle = '#4a2e14'; g.beginPath(); g.moveTo(-6, 1); g.lineTo(-12, 4); g.lineTo(-6, 3); g.fill();
    ell(g, 6, -2, 3.2, 3, '#e0b04a'); g.fillStyle = '#ffd23f'; g.beginPath(); g.moveTo(8.5, -2.5); g.lineTo(11, -1); g.lineTo(8.5, 0); g.fill();
    g.fillStyle = '#1a1a1a'; g.fillRect(6.5, -3, 1, 1);
    g.fillStyle = '#6b4226'; g.beginPath(); g.moveTo(2, 0); g.quadraticCurveTo(-4, -14 + f * 8, -16, -10 + f * 9); g.quadraticCurveTo(-6, -2, 4, 2); g.fill();
    g.restore();
  }

  // ───────────── Киноэффекты ─────────────
  let noiseC = null;
  function noise() {
    if (noiseC) return noiseC;
    noiseC = document.createElement('canvas'); noiseC.width = noiseC.height = 128;
    const nc = noiseC.getContext('2d'), id = nc.createImageData(128, 128);
    for (let i = 0; i < id.data.length; i += 4) { const v = Math.random() * 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255 * (Math.random() < 0.5 ? 0.0 : 0.35); }
    nc.putImageData(id, 0, 0);
    return noiseC;
  }
  // «Старое кино»: зерно, царапины, пылинки, мерцание проектора, сепия, виньетка
  function film(g, W, H, t, amt, sepia) {
    const n = noise();
    g.save();
    if (sepia) { g.globalCompositeOperation = 'color'; g.fillStyle = `rgba(150,105,60,${0.45 * sepia})`; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; }
    g.globalAlpha = 0.18 * amt; g.globalCompositeOperation = 'overlay';
    const ox = Math.floor(Math.random() * 128), oy = Math.floor(Math.random() * 128);
    for (let x = -ox; x < W; x += 128) for (let y = -oy; y < H; y += 128) g.drawImage(n, x, y);
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    const fr = Math.floor(t * 24);
    if (hash(fr, 1) < 0.5 * amt) { g.fillStyle = 'rgba(255,250,230,0.35)'; g.fillRect(hash(fr, 2) * W, 0, 0.7, H); }
    if (hash(fr, 3) < 0.25 * amt) { g.fillStyle = 'rgba(20,10,0,0.4)'; g.fillRect(hash(fr, 4) * W, 0, 0.6, H); }
    for (let i = 0; i < 3; i++) if (hash(fr, 10 + i) < 0.3 * amt) { g.fillStyle = 'rgba(15,8,0,0.6)'; g.beginPath(); g.arc(hash(fr, 20 + i) * W, hash(fr, 30 + i) * H, 0.6 + hash(fr, 40 + i) * 1.4, 0, TAU); g.fill(); }
    g.fillStyle = `rgba(255,240,210,${(hash(fr, 5) - 0.5) * 0.06 * amt})`; if (hash(fr, 5) > 0.5) g.fillRect(0, 0, W, H);
    else { g.fillStyle = `rgba(0,0,0,${(0.5 - hash(fr, 5)) * 0.08 * amt})`; g.fillRect(0, 0, W, H); }
    const vg = g.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, W * 0.65);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, `rgba(20,10,0,${0.55 * amt})`);
    g.fillStyle = vg; g.fillRect(0, 0, W, H);
    g.restore();
  }
  // «ЭЛТ-монитор» тех лет: строки развёртки, тёмные углы, лёгкое мерцание
  let scanC = null;
  function crt(g, W, H, t) {
    if (!scanC) {
      scanC = document.createElement('canvas'); scanC.width = 4; scanC.height = 3;
      const sc = scanC.getContext('2d'); sc.fillStyle = 'rgba(0,0,0,0.28)'; sc.fillRect(0, 2, 4, 1);
      sc.fillStyle = 'rgba(255,0,0,0.03)'; sc.fillRect(0, 0, 1, 2); sc.fillStyle = 'rgba(0,255,0,0.03)'; sc.fillRect(1, 0, 1, 2); sc.fillStyle = 'rgba(0,0,255,0.03)'; sc.fillRect(2, 0, 1, 2);
    }
    g.save();
    g.fillStyle = g.createPattern(scanC, 'repeat'); g.fillRect(0, 0, W, H);
    const roll = (t * 30) % (H + 40) - 20;
    g.fillStyle = 'rgba(255,255,255,0.03)'; g.fillRect(0, roll, W, 14);
    const vg = g.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, W * 0.62);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.6)');
    g.fillStyle = vg; g.fillRect(0, 0, W, H);
    g.restore();
  }
  // Ирисовая шторка (круг, как в немом кино): k = 0 — экран чёрный, 1 — полностью открыт
  function iris(g, W, H, cx, cy, k) {
    if (k >= 1) return;
    const r = Math.max(0, k) * Math.hypot(W, H);
    g.save(); g.fillStyle = '#000';
    g.beginPath(); g.rect(0, 0, W, H); g.arc(cx, cy, r, 0, TAU, true); g.fill('evenodd');
    g.strokeStyle = 'rgba(255,210,63,0.5)'; g.lineWidth = 1.5; if (r > 2) { g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.stroke(); }
    g.restore();
  }
  // Титр немого кино: орнаментальная рамка
  function intertitle(g, W, H, k) {
    g.save(); g.globalAlpha = k;
    g.fillStyle = '#0b0806'; g.fillRect(0, 0, W, H);
    g.strokeStyle = '#d9c08a'; g.lineWidth = 1.5;
    g.strokeRect(W * 0.12, H * 0.2, W * 0.76, H * 0.6); g.strokeRect(W * 0.12 + 5, H * 0.2 + 5, W * 0.76 - 10, H * 0.6 - 10);
    for (const [cx, cy] of [[W * 0.12, H * 0.2], [W * 0.88, H * 0.2], [W * 0.12, H * 0.8], [W * 0.88, H * 0.8]]) { g.beginPath(); g.arc(cx, cy, 6, 0, TAU); g.stroke(); }
    g.restore();
  }

  return { palm, fir, plant, monkey, elephant, camel, crocodile, creature, cage, keyItem, fruit, coin, lantern, backdrop, eagle, film, crt, iris, intertitle, glowAt };
})();
