'use strict';
/*  Декорации и персонажи версии 6: Кристальные пещеры, Великая степь, Небесные острова,
    Базар Шёлкового пути и Замок теней. Дополняет window.AQ_Props; всё рисуется кодом. */
(function (P) {
  const TAU = Math.PI * 2;
  const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  function ell(g, x, y, rx, ry, col, rot) { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot || 0, 0, TAU); g.fill(); }
  function line(g, pts, w, col) {
    g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.stroke();
  }
  function poly(g, pts, col) { g.fillStyle = col; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.closePath(); g.fill(); }
  const glowAt = P.glowAt;
  const CRY = ['#b388ff', '#7de2fc', '#ff8fd8', '#9cffd9'];

  // ───────────── Кристальные пещеры ─────────────
  // кристалл-самоцвет (собирается): гранёный камень с бликом
  function gemShape(g, x, y, s, col) {
    poly(g, [[x, y - s * 1.6], [x + s * 0.8, y - s * 0.4], [x + s * 0.5, y + s * 0.6], [x - s * 0.5, y + s * 0.6], [x - s * 0.8, y - s * 0.4]], col);
    poly(g, [[x, y - s * 1.6], [x + s * 0.8, y - s * 0.4], [x, y - s * 0.1]], 'rgba(255,255,255,0.35)');
    poly(g, [[x - s * 0.5, y + s * 0.6], [x, y - s * 0.1], [x + s * 0.5, y + s * 0.6]], 'rgba(0,0,0,0.2)');
  }
  function crystal(g, x, yF, t, seed) {
    const bob = Math.sin(t * 2.4 + seed) * 2, y = yF - 18 + bob, col = CRY[seed % 4];
    glowAt(g, x, y, 16, 'rgba(200,160,255,0.35)');
    gemShape(g, x, y, 5.5, col);
    const s = Math.max(0, Math.sin(t * 3 + seed * 2)); g.fillStyle = `rgba(255,255,255,${s})`; g.fillRect(x - 3, y - 7, 1.5, 1.5);
  }
  // мерцающий кристальный мост: state 0 — твёрдый, 0.5 — мигает (скоро исчезнет), 1 — пропал
  function crystalBridge(g, x, yF, t, state, seed, k) {
    const fr = yF - 2;
    if (state >= 1) { // призрачный контур
      g.strokeStyle = `rgba(190,160,255,${0.18 + 0.1 * Math.sin(t * 4 + seed)})`; g.lineWidth = 1; g.setLineDash([3, 3]);
      g.beginPath(); g.moveTo(x - 20, fr); g.lineTo(x - 14, fr - 11); g.lineTo(x + 26, fr - 11); g.lineTo(x + 20, fr); g.closePath(); g.stroke(); g.setLineDash([]);
      return;
    }
    const a = state > 0 ? (Math.sin(t * 28) > 0 ? 0.9 : 0.35) : 1;
    g.save(); g.globalAlpha = a;
    const gr = g.createLinearGradient(0, fr - 11, 0, fr + 8); gr.addColorStop(0, '#e8d8ff'); gr.addColorStop(0.5, '#a77bff'); gr.addColorStop(1, '#5a2d9c');
    poly(g, [[x - 20, fr], [x - 14, fr - 11], [x + 26, fr - 11], [x + 20, fr]], gr);
    g.fillStyle = 'rgba(120,70,200,0.85)'; g.fillRect(x - 20, fr, 40, 7);
    for (let i = 0; i < 4; i++) { const sx = x - 16 + i * 10 + hash(seed, i) * 4; poly(g, [[sx, fr + 7], [sx + 3, fr + 7], [sx + 1.5, fr + 12 + hash(i, seed) * 5]], 'rgba(170,130,255,0.85)'); }
    g.fillStyle = 'rgba(255,255,255,0.7)'; g.fillRect(x - 16, fr - 2, 30, 1);
    g.restore();
    g.save(); g.globalCompositeOperation = 'lighter';
    const p = (t * 0.6 + (k || 0) * 0.13) % 1; g.fillStyle = `rgba(200,180,255,${0.35 * (1 - state)})`; g.fillRect(x - 20 + p * 40, fr - 9, 4, 8);
    g.restore();
  }
  // летучая мышь: машет крыльями, глаза светятся
  function bat(g, x, y, t, face, ph, s) {
    s = s || 1; const flap = Math.sin(t * 16 + ph);
    g.save(); g.translate(x, y); g.scale(face * s, s);
    const wing = (side) => {
      g.fillStyle = '#3a2350';
      g.beginPath(); g.moveTo(0, -1);
      g.quadraticCurveTo(side * 8, -8 - flap * 7, side * 16, -4 - flap * 9);
      g.lineTo(side * 13, 1 - flap * 3); g.lineTo(side * 10, -1 - flap * 2); g.lineTo(side * 7, 2 - flap); g.lineTo(side * 4, 0);
      g.closePath(); g.fill();
    };
    wing(-1); wing(1);
    ell(g, 0, 0, 4.5, 5, '#4a2d66');
    poly(g, [[-3, -4], [-2, -8], [-0.5, -4]], '#4a2d66'); poly(g, [[3, -4], [2, -8], [0.5, -4]], '#4a2d66');
    ell(g, -1.6, -1, 1.1, 1.1, '#ffe066'); ell(g, 1.6, -1, 1.1, 1.1, '#ffe066');
    g.fillStyle = '#fff'; g.fillRect(-1, 2, 0.8, 1.4); g.fillRect(0.4, 2, 0.8, 1.4);
    g.restore();
  }
  // друза кристаллов (дерево пещер)
  function crystalCluster(g, x, yF, seed, t) {
    glowAt(g, x, yF - 20, 34, 'rgba(170,120,255,0.25)');
    for (let i = 0; i < 6; i++) {
      const a = -Math.PI / 2 + (i - 2.5) * 0.32 + (hash(seed, i) - 0.5) * 0.2, len = 18 + hash(i, seed) * 26, w = 4 + hash(seed + 1, i) * 4;
      const bx = x + (i - 2.5) * 4, ex = bx + Math.cos(a) * len, ey = yF - 4 + Math.sin(a) * len;
      const col = CRY[(seed + i) % 4];
      poly(g, [[bx - w / 2, yF - 4], [bx + w / 2, yF - 4], [ex + w * 0.3, ey + 4], [ex, ey], [ex - w * 0.3, ey + 4]], col);
      poly(g, [[bx - w / 2, yF - 4], [ex - w * 0.3, ey + 4], [ex, ey], [bx, yF - 4]], 'rgba(255,255,255,0.3)');
    }
    const s = Math.max(0, Math.sin(t * 2 + seed)); g.fillStyle = `rgba(255,255,255,${s})`; g.fillRect(x - 2, yF - 30, 2, 2);
  }

  // ───────────── Великая степь ─────────────
  // ковыль под ветром: gust 0..1, dir ±1
  function windGrass(g, x, yF, t, gust, dir, seed) {
    for (let i = 0; i < 7; i++) {
      const lx = x - 18 + i * 6 + hash(seed, i) * 3, h = 10 + hash(i, seed) * 8;
      const bend = (Math.sin(t * 2 + i + seed) * 1.5 + gust * dir * 9);
      line(g, [[lx, yF - 3], [lx + bend * 0.5, yF - 3 - h * 0.6], [lx + bend, yF - 3 - h]], 1.1, i % 2 ? '#e8d48a' : '#c9b062');
      ell(g, lx + bend, yF - 3 - h, 1.4, 2.6, 'rgba(250,245,220,0.9)', bend * 0.08);
    }
    if (gust > 0.05) { // струи ветра
      g.strokeStyle = `rgba(255,255,255,${0.55 * gust})`; g.lineWidth = 1;
      for (let i = 0; i < 3; i++) {
        const ph = ((t * 1.6 + i * 0.33 + seed * 0.1) % 1), sx = x - 24 + ph * 48 * dir + (dir < 0 ? 48 : 0) * 0, sy = yF - 18 - i * 14;
        const xx = dir > 0 ? x - 24 + ph * 48 : x + 24 - ph * 48;
        g.beginPath(); g.moveTo(xx, sy); g.quadraticCurveTo(xx + dir * 6, sy - 3, xx + dir * 12, sy); g.stroke();
        void sx;
      }
    }
  }
  // юрта (киіз үй): купол, решётка-кереге, дверь, шанырак
  function yurt(g, x, yF, seed, t) {
    const w = 34, h = 22;
    g.fillStyle = '#efe4cf'; g.beginPath(); g.moveTo(x - w / 2, yF - 4); g.lineTo(x - w / 2, yF - 4 - h * 0.55); g.quadraticCurveTo(x, yF - 4 - h * 1.45, x + w / 2, yF - 4 - h * 0.55); g.lineTo(x + w / 2, yF - 4); g.closePath(); g.fill();
    g.strokeStyle = '#b5172f'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x - w / 2, yF - 4 - h * 0.55); g.lineTo(x + w / 2, yF - 4 - h * 0.55); g.stroke();
    g.strokeStyle = '#2b6cb0'; g.lineWidth = 1; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(x + i * 6, yF - 4 - h * 0.55); g.lineTo(x + i * 6 + 3, yF - 4 - h * 0.55 - 3); g.lineTo(x + i * 6 + 6, yF - 4 - h * 0.55); g.stroke(); }
    // орнамент «қошқар мүйіз» на поясе
    g.strokeStyle = '#b5172f'; g.lineWidth = 0.9;
    for (let i = -1; i <= 1; i++) { const cx = x + i * 10; g.beginPath(); g.arc(cx - 2, yF - 9, 2, 0, Math.PI * 1.5); g.moveTo(cx + 4, yF - 9); g.arc(cx + 2, yF - 9, 2, 0, -Math.PI * 1.5, true); g.stroke(); }
    // дверь
    g.fillStyle = '#c0392b'; g.fillRect(x - 4, yF - 15, 8, 11); g.fillStyle = '#ffd23f'; g.fillRect(x - 4, yF - 15, 8, 1.2); g.fillRect(x - 0.5, yF - 15, 1, 11);
    // шанырак и дымок
    ell(g, x, yF - 4 - h * 1.0, 4, 1.6, '#8a5a2b');
    for (let i = 0; i < 3; i++) { const ph = ((t || 0) * 0.4 + i / 3 + seed * 0.1) % 1; ell(g, x + Math.sin(ph * 6 + i) * 3, yF - 4 - h - ph * 22, 2 + ph * 3, 2 + ph * 3, `rgba(220,220,220,${0.4 * (1 - ph)})`); }
  }
  // конь-тұлпар: state 'walk' | 'graze' | 'run' | 'tamed'
  function horse(g, x, yF, t, face, state, ph, coat) {
    const run = state === 'run', graze = state === 'graze', tamed = state === 'tamed';
    const sp = run ? 16 : state === 'walk' ? 8 : 0, k = t * sp + (ph || 0);
    const col = coat || '#8b5a2b', dark = '#4a2a12';
    g.save(); g.translate(x, yF - 2); g.scale(face, 1);
    const bodyY = -24 + (run ? Math.abs(Math.sin(k)) * -2 : 0);
    // ноги
    const leg = (lx, a) => { const sw = Math.sin(k + a) * (run ? 0.7 : 0.35); line(g, [[lx, bodyY + 4], [lx + Math.sin(sw) * 6, bodyY + 13], [lx + Math.sin(sw) * 8, -2]], 2.4, col); ell(g, lx + Math.sin(sw) * 8, -1.5, 2, 1.3, dark); };
    leg(-9, 0); leg(-6, Math.PI); leg(8, Math.PI * 0.5); leg(11, Math.PI * 1.5);
    // хвост
    const tw = Math.sin(t * 3 + (ph || 0)) * 3;
    g.strokeStyle = dark; g.lineWidth = 3; g.beginPath(); g.moveTo(-13, bodyY - 2); g.quadraticCurveTo(-20, bodyY + 2 + tw, -18 - (run ? 6 : 0), bodyY + 12); g.stroke();
    // корпус
    ell(g, 0, bodyY, 15, 7.5, col);
    ell(g, 2, bodyY + 3, 12, 3.5, 'rgba(0,0,0,0.12)');
    // шея и голова
    const hy = graze ? bodyY + 14 : bodyY - 12, hx = graze ? 19 : 16;
    poly(g, [[9, bodyY - 5], [13, bodyY - 3], [hx + 2, hy + 2], [hx - 3, hy - 2]], col);
    ell(g, hx + 4, hy + 1, 6.5, 3.6, col, graze ? 0.9 : 0.35);
    poly(g, [[hx - 1, hy - 3], [hx + 1, hy - 8], [hx + 2, hy - 3]], col);
    ell(g, hx + 3, hy - 0.5, 0.9, 0.9, '#120a05');
    // грива
    g.strokeStyle = dark; g.lineWidth = 2.2; g.beginPath(); g.moveTo(hx - 2, hy - 3); g.quadraticCurveTo(10, bodyY - 12, 6, bodyY - 5); g.stroke();
    if (tamed) { // нарядная попона и уздечка
      g.fillStyle = '#b5172f'; g.fillRect(-6, bodyY - 7, 12, 8); g.fillStyle = '#ffd23f'; g.fillRect(-6, bodyY - 7, 12, 1.4); g.fillRect(-6, bodyY, 12, 1);
      g.strokeStyle = '#ffd23f'; g.lineWidth = 1; g.beginPath(); g.moveTo(hx + 1, hy - 2); g.lineTo(hx + 7, hy + 2); g.stroke();
    }
    g.restore();
  }
  // беркут в небе степи (силуэт)
  function eagleGlide(g, x, y, s, t) {
    const f = Math.sin(t * 2) * 0.25;
    g.fillStyle = 'rgba(40,30,25,0.75)'; g.beginPath(); g.moveTo(x, y);
    g.quadraticCurveTo(x - 8 * s, y - (4 + f * 6) * s, x - 16 * s, y - (1 + f * 8) * s); g.quadraticCurveTo(x - 8 * s, y + 1 * s, x, y + 2 * s);
    g.quadraticCurveTo(x + 8 * s, y + 1 * s, x + 16 * s, y - (1 + f * 8) * s); g.quadraticCurveTo(x + 8 * s, y - (4 + f * 6) * s, x, y); g.fill();
  }

  // ───────────── Небесные острова ─────────────
  // восходящий поток: решётка-отдушина и вихри, которые поднимаются
  function updraft(g, x, yF, t, seed) {
    g.fillStyle = '#5a7fb8'; g.fillRect(x - 13, yF - 6, 26, 3);
    g.fillStyle = 'rgba(255,255,255,0.6)'; for (let i = 0; i < 5; i++) g.fillRect(x - 11 + i * 5, yF - 6, 2, 3);
    g.save(); g.globalCompositeOperation = 'lighter';
    const gr = g.createLinearGradient(0, yF - 150, 0, yF); gr.addColorStop(0, 'rgba(170,230,255,0)'); gr.addColorStop(1, 'rgba(170,230,255,0.22)');
    g.fillStyle = gr; g.fillRect(x - 13, yF - 150, 26, 146);
    for (let i = 0; i < 6; i++) {
      const ph = (t * 0.9 + i / 6 + seed * 0.07) % 1, yy = yF - 8 - ph * 140, sw = Math.sin(ph * 12 + i) * 6;
      g.strokeStyle = `rgba(230,250,255,${0.7 * (1 - ph)})`; g.lineWidth = 1.2;
      g.beginPath(); g.arc(x + sw, yy, 4 + ph * 3, Math.PI * 0.1, Math.PI * 1.2); g.stroke();
    }
    g.restore();
  }
  // облако-платформа: sink 0..1 — тает и проваливается
  function cloudPad(g, x, yF, t, sink, seed) {
    const a = 1 - sink, y = yF - 6 + sink * 10 + Math.sin(t * 1.6 + seed) * 1.2;
    if (a <= 0.02) return;
    g.save(); g.globalAlpha = a;
    ell(g, x, y + 3, 22, 6, 'rgba(160,190,230,0.9)');
    ell(g, x - 10, y - 1, 11, 7, '#f4f8ff'); ell(g, x + 9, y - 2, 12, 8, '#ffffff'); ell(g, x, y - 5, 10, 7, '#ffffff');
    ell(g, x + 4, y - 7, 5, 3, 'rgba(255,255,255,0.9)');
    g.restore();
  }
  // осколок звезды (собирается)
  function starPiece(g, x, yF, t, seed) {
    const y = yF - 20 + Math.sin(t * 2 + seed) * 2.5, r = 6.5, rot = t * 1.2 + seed;
    glowAt(g, x, y, 18, 'rgba(255,240,150,0.45)');
    g.fillStyle = '#ffe066'; g.beginPath();
    for (let i = 0; i < 10; i++) { const a = rot + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.8)'; g.fillRect(x - 1, y - 1, 2, 2);
  }
  // небесное дерево: розовая крона и висящие корни
  function skyTree(g, x, yF, seed, t) {
    const sw = Math.sin(t * 0.8 + seed) * 1.5;
    line(g, [[x, yF - 4], [x - 2, yF - 22], [x + sw, yF - 40]], 4, '#8a5a3a');
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, rr = 12 + hash(seed, i) * 4; ell(g, x + sw + Math.cos(a) * rr * 0.9, yF - 44 + Math.sin(a) * rr * 0.55, 9, 7, i % 2 ? '#ffb3d1' : '#ff8fc0'); }
    ell(g, x + sw, yF - 46, 11, 8, '#ffd1e3');
    for (let i = 0; i < 4; i++) { const ph = (t * 0.3 + i * 0.25 + seed * 0.1) % 1; ell(g, x + sw - 12 + i * 8 + Math.sin(ph * 6) * 4, yF - 40 + ph * 36, 1.6, 1, `rgba(255,190,220,${1 - ph})`); }
  }

  // ───────────── Базар Шёлкового пути ─────────────
  // ковёр-самоход: dir ±1 — куда везёт
  function carpet(g, x, yF, t, dir, seed) {
    const fr = yF - 3;
    g.save();
    g.beginPath(); g.moveTo(x - 20, fr); g.lineTo(x - 14, fr - 11); g.lineTo(x + 26, fr - 11); g.lineTo(x + 20, fr); g.closePath(); g.clip();
    g.fillStyle = '#9b1d2e'; g.fillRect(x - 22, fr - 12, 50, 14);
    const off = (t * 26 * dir) % 12;
    for (let i = -3; i < 5; i++) {
      const cx = x - 16 + i * 12 + off;
      poly(g, [[cx, fr - 5.5], [cx + 4, fr - 9], [cx + 8, fr - 5.5], [cx + 4, fr - 2]], i % 2 ? '#ffd23f' : '#2ec4b6');
      ell(g, cx + 4, fr - 5.5, 1.2, 1.2, '#fff4d6');
    }
    g.fillStyle = 'rgba(255,210,63,0.8)'; g.fillRect(x - 22, fr - 11, 50, 1.2); g.fillRect(x - 22, fr - 1.5, 50, 1.2);
    g.restore();
    // бахрома и стрелка движения
    g.fillStyle = '#ffd23f'; for (let i = 0; i < 5; i++) g.fillRect(x - 18 + i * 9, fr + 1, 1, 3);
    const ax = x + 3 + Math.sin(t * 6) * 2 * dir;
    g.fillStyle = 'rgba(255,255,255,0.75)'; poly(g, [[ax + dir * 5, fr - 6], [ax - dir * 2, fr - 9.5], [ax - dir * 2, fr - 2.5]], 'rgba(255,255,255,0.7)');
  }
  // купец: kind 0 — пряности, 1 — шелка, 2 — сладости
  function merchant(g, x, yF, t, kind, done, face) {
    const k = kind % 3, robe = ['#2b6cb0', '#7b2cbf', '#0f9b8e'][k], sash = ['#ffd23f', '#ff8fd8', '#ffb347'][k];
    // прилавок
    g.fillStyle = '#7a4a24'; g.fillRect(x + face * 8 - 10, yF - 20, 20, 16);
    g.fillStyle = '#5a3418'; g.fillRect(x + face * 8 - 11, yF - 21, 22, 3);
    if (k === 0) { ell(g, x + face * 8 - 5, yF - 22, 4, 2.6, '#e07a1f'); ell(g, x + face * 8 + 4, yF - 22, 4, 2.6, '#c0392b'); ell(g, x + face * 8, yF - 24, 3.4, 2.2, '#ffd23f'); }
    else if (k === 1) { g.fillStyle = '#ff5d8f'; g.fillRect(x + face * 8 - 9, yF - 25, 6, 4); g.fillStyle = '#7de2fc'; g.fillRect(x + face * 8 - 2, yF - 26, 6, 5); g.fillStyle = '#ffd23f'; g.fillRect(x + face * 8 + 4, yF - 24, 5, 3); }
    else { for (let i = 0; i < 3; i++) ell(g, x + face * 8 - 6 + i * 6, yF - 22.5, 2.6, 2, ['#ff9ec7', '#fff3b0', '#9be564'][i]); }
    // фигура
    const bob = Math.sin(t * 2 + k) * 0.8;
    g.save(); g.translate(x - face * 4, yF - 4 + bob); g.scale(face, 1);
    poly(g, [[-7, 0], [7, 0], [5, -24], [-5, -24]], robe);
    g.fillStyle = sash; g.fillRect(-5.5, -14, 11, 2.4);
    ell(g, 0, -29, 5, 5.4, '#e2b48a');
    // тюбетейка / тюрбан
    if (k === 1) { ell(g, 0, -33.5, 6, 3.6, '#ffffff'); ell(g, 1, -35, 3, 2, '#e9e1ff'); ell(g, 3, -34, 1.2, 1.2, '#ff5d8f'); }
    else { g.fillStyle = k === 0 ? '#1b1b2b' : '#b5172f'; g.beginPath(); g.moveTo(-5, -32); g.lineTo(5, -32); g.lineTo(4, -36.5); g.lineTo(-4, -36.5); g.closePath(); g.fill(); g.fillStyle = '#ffd23f'; g.fillRect(-4.5, -33.2, 9, 0.9); }
    g.fillStyle = '#3a2416'; g.fillRect(1.5, -30.5, 1.4, 1.2);
    if (k === 0) { g.fillStyle = '#5a3a2a'; g.beginPath(); g.moveTo(-3, -26); g.quadraticCurveTo(0, -20, 3, -26); g.fill(); }
    const arm = done ? Math.sin(t * 6) * 0.6 : 0.2;
    line(g, [[3, -20], [7 + Math.cos(arm) * 2, -14 - Math.sin(arm) * 7]], 2.2, robe);
    g.restore();
    if (done) glowAt(g, x, yF - 30, 20, 'rgba(255,220,120,0.22)');
  }
  // лавка с навесом (дерево базара)
  function stall(g, x, yF, seed, t) {
    const cols = [['#e63946', '#fff4d6'], ['#2ec4b6', '#fff4d6'], ['#ffd23f', '#9b1d2e']][seed % 3];
    g.fillStyle = '#6b3f1f'; g.fillRect(x - 17, yF - 44, 2.5, 40); g.fillRect(x + 14.5, yF - 44, 2.5, 40);
    for (let i = 0; i < 6; i++) { poly(g, [[x - 20 + i * 7, yF - 46], [x - 13 + i * 7, yF - 46], [x - 13 + i * 7, yF - 38], [x - 16.5 + i * 7, yF - 35], [x - 20 + i * 7, yF - 38]], i % 2 ? cols[0] : cols[1]); }
    void t;
    // кувшины и ковры на прилавке
    g.fillStyle = '#8a5a2b'; g.fillRect(x - 16, yF - 16, 32, 12);
    ell(g, x - 8, yF - 20, 4, 5, '#c8773a'); ell(g, x - 8, yF - 25, 2, 1.2, '#a0582a');
    ell(g, x + 3, yF - 19, 3.4, 4, '#2b6cb0'); ell(g, x + 10, yF - 19, 3, 3.6, '#e9c46a');
    g.fillStyle = '#9b1d2e'; g.fillRect(x - 14, yF - 13, 10, 7); g.fillStyle = '#ffd23f'; g.fillRect(x - 14, yF - 10, 10, 1);
  }

  // ───────────── Замок теней ─────────────
  // призрак: alpha — насколько проявился (вредит, когда виден)
  function ghost(g, x, y, t, alpha, face, ph) {
    if (alpha <= 0.02) return;
    g.save(); g.globalAlpha = alpha; g.translate(x, y); g.scale(face, 1);
    glowAt(g, 0, -4, 26, 'rgba(160,200,255,0.35)');
    const gr = g.createLinearGradient(0, -18, 0, 14); gr.addColorStop(0, 'rgba(235,245,255,0.95)'); gr.addColorStop(1, 'rgba(170,190,255,0.25)');
    g.fillStyle = gr; g.beginPath(); g.moveTo(-10, 0); g.quadraticCurveTo(-11, -18, 0, -19); g.quadraticCurveTo(11, -18, 10, 0);
    for (let i = 0; i <= 4; i++) { const xx = 10 - i * 5, yy = 10 + Math.sin(t * 6 + i + (ph || 0)) * 2.5 + (i % 2 ? -3 : 0); g.lineTo(xx, yy); }
    g.closePath(); g.fill();
    ell(g, -3.5, -9, 2, 2.8, '#1b1438'); ell(g, 3.5, -9, 2, 2.8, '#1b1438');
    ell(g, 0, -3, 2.2, 1.6 + Math.abs(Math.sin(t * 3)) * 1.5, '#1b1438');
    line(g, [[-9, -6], [-15, -2 + Math.sin(t * 4) * 3]], 2.2, 'rgba(220,235,255,0.8)');
    g.restore();
  }
  // готический канделябр (дерево Замка теней)
  function candelabra(g, x, yF, seed, t) {
    g.fillStyle = '#2a2236'; g.fillRect(x - 1.5, yF - 40, 3, 36); g.fillRect(x - 8, yF - 6, 16, 3);
    g.strokeStyle = '#3a3050'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 12, yF - 34); g.quadraticCurveTo(x, yF - 26, x + 12, yF - 34); g.stroke();
    for (const dx of [-12, 0, 12]) {
      const yy = dx ? yF - 37 : yF - 44;
      g.fillStyle = '#efe6d2'; g.fillRect(x + dx - 1.5, yy - 6, 3, 6);
      const f = Math.sin(t * 9 + dx + seed) * 0.8;
      glowAt(g, x + dx, yy - 9, 14, 'rgba(255,190,90,0.45)');
      ell(g, x + dx + f * 0.5, yy - 9, 1.8, 3.4, '#ffcf6b'); ell(g, x + dx + f * 0.5, yy - 8.5, 0.9, 1.8, '#fff6d0');
    }
  }

  // ───────────── Фонари по темам ─────────────
  const baseLantern = P.lantern;
  function lantern(g, x, yF, lit, t, kind) {
    if (kind === 'hearth') { // очаг-костёр у юрты
      for (let i = 0; i < 5; i++) ell(g, x - 10 + i * 5, yF - 4, 3.2, 2.2, '#6b6157');
      line(g, [[x - 9, yF - 5], [x + 7, yF - 10]], 2.6, '#5a3a20'); line(g, [[x + 9, yF - 5], [x - 7, yF - 10]], 2.6, '#6b4426');
      g.strokeStyle = '#3a2a1a'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x - 9, yF - 4); g.lineTo(x, yF - 26); g.lineTo(x + 9, yF - 4); g.stroke();
      ell(g, x, yF - 17, 5, 4, '#4a4040'); g.fillStyle = '#2a2020'; g.fillRect(x - 5, yF - 18, 10, 1.4);
      if (lit) {
        glowAt(g, x, yF - 10, 30, 'rgba(255,160,60,0.55)');
        for (let i = 0; i < 3; i++) { const f = Math.sin(t * 10 + i * 2) * 1.2; ell(g, x - 3 + i * 3 + f, yF - 9 - i % 2, 2.6, 5, i === 1 ? '#ffd23f' : '#ff7a1a'); }
        for (let i = 0; i < 2; i++) { const ph = (t * 0.7 + i * 0.5) % 1; ell(g, x + Math.sin(ph * 5) * 3, yF - 24 - ph * 16, 2 + ph * 2, 2 + ph * 2, `rgba(200,200,200,${0.35 * (1 - ph)})`); }
      }
      return;
    }
    if (kind === 'paper') { // бумажный фонарь базара
      g.strokeStyle = '#3a2a1a'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, yF - 4); g.lineTo(x, yF - 46); g.stroke();
      g.fillStyle = '#3a2a1a'; g.fillRect(x - 6, yF - 4, 12, 2);
      ell(g, x, yF - 34, 8, 10, lit ? '#ff6b4a' : '#7a3a30');
      g.fillStyle = lit ? '#ffd23f' : '#5a3a30'; g.fillRect(x - 5, yF - 45, 10, 2); g.fillRect(x - 5, yF - 25, 10, 2);
      g.strokeStyle = 'rgba(0,0,0,0.25)'; for (let i = -1; i <= 1; i++) { g.beginPath(); g.ellipse(x, yF - 34, Math.abs(i) * 5 + 1, 10, 0, 0, TAU); g.stroke(); }
      if (lit) glowAt(g, x, yF - 34, 30, 'rgba(255,140,80,0.5)');
      return;
    }
    if (kind === 'candle') { // большая свеча в подсвечнике
      g.fillStyle = '#3a3050'; g.fillRect(x - 7, yF - 6, 14, 3); g.fillRect(x - 2, yF - 12, 4, 7); g.fillRect(x - 6, yF - 14, 12, 2.5);
      g.fillStyle = '#efe6d2'; g.fillRect(x - 3.5, yF - 30, 7, 16);
      g.fillStyle = 'rgba(255,255,255,0.4)'; g.fillRect(x - 3, yF - 30, 1.5, 16);
      if (lit) {
        const f = Math.sin(t * 9) * 0.8;
        glowAt(g, x, yF - 34, 34, 'rgba(255,190,90,0.6)');
        ell(g, x + f * 0.5, yF - 35, 2.4, 4.6, '#ffcf6b'); ell(g, x + f * 0.5, yF - 34, 1.2, 2.4, '#fff6d0');
      } else line(g, [[x, yF - 30], [x, yF - 33]], 1, '#222');
      return;
    }
    if (kind === 'crystal') { // кристальная лампа
      g.fillStyle = '#4a3a6a'; g.fillRect(x - 6, yF - 6, 12, 3);
      gemShape(g, x, yF - 16, 6, lit ? '#9cffd9' : '#5a5a7a');
      if (lit) { glowAt(g, x, yF - 18, 32, 'rgba(140,255,220,0.5)'); const s = Math.abs(Math.sin(t * 3)); g.fillStyle = `rgba(255,255,255,${s})`; g.fillRect(x - 1, yF - 25, 2, 2); }
      return;
    }
    baseLantern(g, x, yF, lit, t, kind);
  }

  // ───────────── Растения v6 ─────────────
  const basePlant = P.plant;
  function plant(g, kind, x, yF, seed, t) {
    const sw = Math.sin(t * 1.5 + seed) * 1.2;
    if (kind === 'shard') { for (let i = 0; i < 3; i++) { const h = 6 + hash(seed, i) * 7; poly(g, [[x - 5 + i * 4, yF - 4], [x - 2 + i * 4, yF - 4], [x - 3 + i * 4 + (i - 1), yF - 4 - h]], CRY[(seed + i) % 4]); } return; }
    if (kind === 'grass') { for (let i = 0; i < 5; i++) { const lx = x - 8 + i * 4; line(g, [[lx, yF - 3], [lx + sw + (i - 2), yF - 12 - (i % 2) * 4]], 1, '#d9c27a'); } ell(g, x + sw + 1, yF - 15, 1.2, 2.4, '#f7f0d8'); return; }
    if (kind === 'skyflower') { for (let i = 0; i < 3; i++) { const lx = x - 5 + i * 5; line(g, [[lx, yF - 3], [lx + sw, yF - 11]], 1, '#5aa05a'); for (let k = 0; k < 5; k++) ell(g, lx + sw + Math.cos(k * 1.26) * 2.2, yF - 12 + Math.sin(k * 1.26) * 2.2, 1.4, 1.4, '#ffffff'); ell(g, lx + sw, yF - 12, 1, 1, '#ffd23f'); } return; }
    if (kind === 'jar') { ell(g, x, yF - 9, 6, 7, ['#c8773a', '#2b6cb0', '#7a5a96'][seed % 3]); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x - 3, yF - 17, 6, 3); g.fillStyle = '#ffd23f'; g.fillRect(x - 5, yF - 10, 10, 1); return; }
    if (kind === 'candle') { g.fillStyle = '#efe6d2'; g.fillRect(x - 2, yF - 12, 4, 9); ell(g, x, yF - 3, 4, 1.4, '#efe6d2'); const f = Math.sin(t * 9 + seed) * 0.6; ell(g, x + f, yF - 15, 1.4, 2.6, '#ffcf6b'); return; }
    basePlant(g, kind, x, yF, seed, t);
  }

  // ───────────── Задники ─────────────
  function backCrystal(g, W, H, rx, ry) {
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#0c0620'); gr.addColorStop(0.6, '#24124a'); gr.addColorStop(1, '#120a2a');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    // своды пещеры и сталактиты
    for (let l = 0; l < 2; l++) {
      g.fillStyle = l ? 'rgba(40,20,80,0.9)' : 'rgba(60,35,110,0.6)';
      for (let i = 0; i < 14; i++) { const sx = ((i * 41 + rx * (37 + l * 21) + l * 17) % (W + 40)) - 20, len = 16 + hash(i, l + ry) * 50; poly(g, [[sx - 9, 0], [sx + 9, 0], [sx + 1, len]], g.fillStyle); }
    }
    // светящиеся друзы на дальней стене
    for (let i = 0; i < 9; i++) {
      const cx = ((i * 67 + rx * 53) % (W + 60)) - 30, cy = H * (0.35 + hash(i, rx + 3) * 0.5), col = CRY[i % 4];
      glowAt(g, cx, cy, 26, col === '#7de2fc' ? 'rgba(125,226,252,0.22)' : 'rgba(179,136,255,0.22)');
      g.globalAlpha = 0.55; for (let k = 0; k < 3; k++) poly(g, [[cx - 4 + k * 4, cy], [cx + k * 4, cy], [cx - 2 + k * 4 + (k - 1) * 2, cy - 10 - hash(k, i) * 10]], col); g.globalAlpha = 1;
    }
    // подземный водопад-мерцание
    g.fillStyle = 'rgba(125,226,252,0.06)'; g.fillRect(((rx * 97) % W), 0, 18, H);
  }
  function backSteppe(g, W, H, rx, ry) {
    const night = ry > 0 && rx % 2 === 1;
    const gr = g.createLinearGradient(0, 0, 0, H);
    if (night) { gr.addColorStop(0, '#0c1238'); gr.addColorStop(0.6, '#3b2a6a'); gr.addColorStop(1, '#d98a4a'); }
    else { gr.addColorStop(0, '#2f7fd0'); gr.addColorStop(0.6, '#9fd3f0'); gr.addColorStop(1, '#f3e2a8'); }
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    if (night) for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,255,240,${0.4 + hash(i, 2) * 0.6})`; g.fillRect(hash(i, rx) * W, hash(rx, i) * H * 0.5, 1.2, 1.2); }
    else { glowAt(g, W * 0.78 - rx * 25, 38, 60, 'rgba(255,245,200,0.6)'); ell(g, W * 0.78 - rx * 25, 38, 12, 12, '#fff8d8'); }
    // облака
    for (let i = 0; i < 4; i++) { const cx = ((i * 150 + rx * 70) % (W + 100)) - 50, cy = 26 + i * 12; ell(g, cx, cy, 30, 7, 'rgba(255,255,255,0.6)'); ell(g, cx + 16, cy - 4, 18, 6, 'rgba(255,255,255,0.7)'); }
    // горы Алатау на горизонте
    g.fillStyle = night ? 'rgba(60,50,100,0.8)' : 'rgba(120,140,190,0.75)';
    g.beginPath(); g.moveTo(0, H * 0.62);
    for (let x = 0; x <= W; x += 30) { const p = x + rx * 160; g.lineTo(x, H * 0.62 - 20 - Math.abs(Math.sin(p * 0.011)) * 40 - hash(Math.floor(p / 30), 3) * 10); }
    g.lineTo(W, H); g.lineTo(0, H); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.75)';
    for (let x = 0; x <= W; x += 30) { const p = x + rx * 160, hh = 20 + Math.abs(Math.sin(p * 0.011)) * 40 + hash(Math.floor(p / 30), 3) * 10; if (hh > 50) poly(g, [[x - 6, H * 0.62 - hh + 10], [x, H * 0.62 - hh], [x + 6, H * 0.62 - hh + 10]], 'rgba(255,255,255,0.75)'); }
    // волны ковыля
    g.fillStyle = night ? '#5a4a3a' : '#d8c06a';
    g.beginPath(); g.moveTo(0, H * 0.74); for (let x = 0; x <= W; x += 16) g.lineTo(x, H * 0.72 - Math.sin((x + rx * 210) * 0.02) * 5); g.lineTo(W, H); g.lineTo(0, H); g.fill();
    // далёкий аул и табун
    for (let i = 0; i < 3; i++) { const yx = ((i * 170 + rx * 83) % (W + 60)) - 30; g.save(); g.translate(yx, H * 0.72); g.scale(0.5, 0.5); yurt(g, 0, 0, i, 0); g.restore(); }
    for (let i = 0; i < 5; i++) { const hx = ((i * 37 + rx * 120 + 40) % W); g.save(); g.translate(hx, H * 0.77); g.scale(0.35, 0.35); horse(g, 0, 0, 0, i % 2 ? 1 : -1, 'graze', i, i % 2 ? '#5a3a1a' : '#a0703a'); g.restore(); }
    eagleGlide(g, ((rx * 130 + 60) % W), 50 + (rx % 3) * 10, 1.2, rx);
  }
  function backSky(g, W, H, rx, ry) {
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#3f7fe0'); gr.addColorStop(0.55, '#9fd0ff'); gr.addColorStop(1, '#ffe2f0');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    glowAt(g, W * 0.2 + rx * 20, 40, 70, 'rgba(255,250,220,0.6)'); ell(g, W * 0.2 + rx * 20, 40, 13, 13, '#fffbe0');
    // радуга
    for (let i = 0; i < 6; i++) { g.strokeStyle = ['rgba(255,80,80,0.22)', 'rgba(255,160,60,0.22)', 'rgba(255,230,80,0.22)', 'rgba(90,220,120,0.22)', 'rgba(80,160,255,0.22)', 'rgba(160,100,255,0.22)'][i]; g.lineWidth = 4; g.beginPath(); g.arc(W * 0.6 - rx * 40, H * 1.05, 170 - i * 4, Math.PI * 1.05, Math.PI * 1.95); g.stroke(); }
    // парящие острова вдали
    for (let i = 0; i < 4; i++) {
      const ix = ((i * 137 + rx * 77) % (W + 80)) - 40, iy = H * (0.3 + hash(i, ry + 1) * 0.4), s = 0.5 + hash(rx, i) * 0.5;
      ell(g, ix, iy, 26 * s, 6 * s, 'rgba(120,180,110,0.7)');
      poly(g, [[ix - 24 * s, iy], [ix + 24 * s, iy], [ix + 6 * s, iy + 26 * s], [ix - 4 * s, iy + 30 * s]], 'rgba(150,120,170,0.55)');
      ell(g, ix - 6 * s, iy - 8 * s, 8 * s, 8 * s, 'rgba(255,170,210,0.55)');
    }
    // облачное море внизу
    for (let i = 0; i < 12; i++) { const cx = ((i * 53 + rx * 41) % (W + 60)) - 30; ell(g, cx, H - 10 + Math.sin(i) * 4, 34, 16, 'rgba(255,255,255,0.85)'); }
  }
  function backBazaar(g, W, H, rx, ry) {
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#f08a4b'); gr.addColorStop(0.5, '#ffc46b'); gr.addColorStop(1, '#f6dca0');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    glowAt(g, W * 0.7 - rx * 30, 60, 80, 'rgba(255,240,180,0.6)'); ell(g, W * 0.7 - rx * 30, 60, 15, 15, '#fff2c8');
    // купола и минареты Самарканда (силуэты)
    for (let i = 0; i < 6; i++) {
      const bx = ((i * 97 + rx * 59) % (W + 80)) - 40, base = H * 0.66, hh = 30 + hash(i, 5) * 40;
      g.fillStyle = 'rgba(160,90,60,0.65)'; g.fillRect(bx - 18, base - hh, 36, hh);
      ell(g, bx, base - hh, 15, 15, 'rgba(40,140,170,0.8)'); g.fillStyle = 'rgba(40,140,170,0.8)'; g.fillRect(bx - 1, base - hh - 22, 2, 8);
      if (i % 2) { g.fillStyle = 'rgba(170,100,60,0.7)'; g.fillRect(bx + 24, base - hh - 30, 8, hh + 30); ell(g, bx + 28, base - hh - 30, 5, 5, 'rgba(40,140,170,0.8)'); }
    }
    // гирлянды фонариков
    for (let k = 0; k < 2; k++) {
      g.strokeStyle = 'rgba(80,40,20,0.6)'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, 30 + k * 30); g.quadraticCurveTo(W / 2, 60 + k * 30, W, 30 + k * 30); g.stroke();
      for (let i = 1; i < 12; i++) { const u = i / 12, lx = u * W, ly = (1 - u) * (1 - u) * (30 + k * 30) + 2 * u * (1 - u) * (60 + k * 30) + u * u * (30 + k * 30); ell(g, lx, ly + 5, 3, 4, ['#ff5d8f', '#ffd23f', '#2ec4b6'][(i + k) % 3]); }
    }
    // навесы рядов
    for (let i = 0; i < 8; i++) { const sx = ((i * 71 + rx * 47) % (W + 60)) - 30; for (let s = 0; s < 4; s++) poly(g, [[sx + s * 8, H * 0.7], [sx + s * 8 + 8, H * 0.7], [sx + s * 8 + 8, H * 0.76], [sx + s * 8, H * 0.78]], s % 2 ? 'rgba(230,57,70,0.6)' : 'rgba(255,244,214,0.6)'); }
    void ry;
  }
  // ───────────── Задник по виду ─────────────
  const baseBackdrop = P.backdrop;
  function backdrop(g, kind, W, H, rx, ry) {
    if (kind === 'crystal') return backCrystal(g, W, H, rx, ry);
    if (kind === 'steppe') return backSteppe(g, W, H, rx, ry);
    if (kind === 'sky') return backSky(g, W, H, rx, ry);
    if (kind === 'bazaar') return backBazaar(g, W, H, rx, ry);
    return baseBackdrop(g, kind, W, H, rx, ry);
  }

  Object.assign(P, { crystal, crystalBridge, bat, crystalCluster, gemShape, windGrass, yurt, horse, eagleGlide, updraft, cloudPad, starPiece, skyTree, carpet, merchant, stall, ghost, candelabra, lantern, plant, backdrop });
})(window.AQ_Props);
