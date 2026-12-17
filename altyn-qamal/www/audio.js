'use strict';
// Звук: всё синтезируется WebAudio на лету, без внешних файлов.
// Музыка: оригинальные мелодии в казахских ладах. Инструменты: домбра (щипковая струна),
// сыбызгы (флейта), бурдон, дауылпаз (бубен), колокольчики. Общая реверберация.
window.AQ_Audio = (function () {
  let ac = null, master = null, musicGain = null, sfxGain = null, revIn = null, enabled = true;
  const pluckCache = new Map();
  let noiseB = null;

  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ac = new AC();
    master = ac.createGain(); master.gain.value = enabled ? 0.8 : 0;
    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.2;
    master.connect(comp); comp.connect(ac.destination);
    sfxGain = ac.createGain(); sfxGain.gain.value = 0.9; sfxGain.connect(master);
    musicGain = ac.createGain(); musicGain.gain.value = 0.45; musicGain.connect(master);
    // реверберация: импульс из затухающего шума
    const conv = ac.createConvolver(), len = Math.floor(ac.sampleRate * 2.4), ir = ac.createBuffer(2, len, ac.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
    conv.buffer = ir;
    revIn = ac.createGain(); revIn.gain.value = 0.32;
    const revOut = ac.createGain(); revOut.gain.value = 0.55;
    revIn.connect(conv); conv.connect(revOut); revOut.connect(master);
    musicGain.connect(revIn);
    noiseB = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const nd = noiseB.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    if (pending) { const p = pending; pending = null; playTrack(p); }
  }
  function setEnabled(v) { enabled = v; if (master) master.gain.value = v ? 0.8 : 0; }

  function env(g, t, a, peak, dec) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec);
  }
  function tone(type, f0, f1, dur, vol, out, when) {
    if (!ac) return;
    const t = when || ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t);
    if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    env(g, t, 0.005, vol, dur); o.connect(g); g.connect(out || sfxGain); o.start(t); o.stop(t + dur + 0.05);
  }
  function noise(dur, vol, filterType, f0, f1, q, out, when) {
    if (!ac) return;
    const t = when || ac.currentTime, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseB; f.type = filterType; f.frequency.setValueAtTime(f0, t);
    if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + dur); f.Q.value = q || 1;
    env(g, t, 0.004, vol, dur); s.connect(f); f.connect(g); g.connect(out || sfxGain);
    s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
  }
  // Щипковая струна (Karplus–Strong) — домбра
  function pluckBuffer(freq) {
    const k = Math.round(freq * 4);
    if (pluckCache.has(k)) return pluckCache.get(k);
    const sr = ac.sampleRate, n = Math.floor(sr * 1.8), b = ac.createBuffer(1, n, sr), d = b.getChannelData(0);
    const p = Math.max(2, Math.round(sr / freq)), ring = new Float32Array(p);
    for (let i = 0; i < p; i++) ring[i] = (Math.random() * 2 - 1) * (0.6 + 0.4 * Math.sin(i / p * Math.PI));
    let idx = 0;
    for (let i = 0; i < n; i++) {
      const nx = (idx + 1) % p, v = ring[idx];
      ring[idx] = 0.4988 * (v + ring[nx]);
      d[i] = v * 0.6; idx = nx;
    }
    pluckCache.set(k, b); return b;
  }
  function pluck(freq, when, vol, out, bright) {
    if (!ac) return;
    const s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter();
    s.buffer = pluckBuffer(freq); f.type = 'lowpass'; f.frequency.value = bright || 3400;
    g.gain.value = vol; s.connect(f); f.connect(g); g.connect(out || sfxGain);
    s.start(when || ac.currentTime);
  }
  // Сыбызгы: синус + треугольник, вибрато и дыхание
  function flute(freq, t, dur, vol, out) {
    const o = ac.createOscillator(), o2 = ac.createOscillator(), g = ac.createGain(), lfo = ac.createOscillator(), lg = ac.createGain(), f = ac.createBiquadFilter();
    o.type = 'sine'; o2.type = 'triangle'; o.frequency.value = freq; o2.frequency.value = freq;
    lfo.frequency.value = 5.2; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(freq * 0.007, t + Math.min(0.35, dur * 0.6));
    lfo.connect(lg); lg.connect(o.frequency); lg.connect(o2.frequency);
    const g2 = ac.createGain(); g2.gain.value = 0.28;
    f.type = 'lowpass'; f.frequency.value = 2600;
    o.connect(g); o2.connect(g2); g2.connect(g); g.connect(f); f.connect(out);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.07);
    g.gain.setValueAtTime(vol * 0.85, t + Math.max(0.08, dur - 0.1));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.12);
    [o, o2, lfo].forEach((x) => { x.start(t); x.stop(t + dur + 0.2); });
    noise(0.09, vol * 0.25, 'bandpass', freq * 2, 0, 3, out, t); // придых
  }
  // Бурдон: два расстроенных «пилы» через фильтр
  function drone(freq, t, dur, vol, out) {
    const g = ac.createGain(), f = ac.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = 520; f.Q.value = 0.7;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.25);
    g.gain.setValueAtTime(vol, t + Math.max(0.26, dur - 0.2)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.25);
    for (const det of [-4, 5]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = freq; o.detune.value = det; o.connect(f); o.start(t); o.stop(t + dur + 0.3); }
    f.connect(g); g.connect(out);
  }
  // Колокольчик: негармонические обертоны
  function bell(freq, t, vol, out) {
    [[1, 1, 1.6], [2.76, 0.4, 0.7], [5.4, 0.15, 0.35]].forEach(([m, a, d]) => tone('sine', freq * m, 0, d, vol * a, out, t));
  }
  // Дауылпаз: низкий удар, шлепок, бубенцы
  function drum(kind, t, vol, out) {
    if (kind === 'k') { tone('sine', 120, 48, 0.28, vol, out, t); noise(0.08, vol * 0.4, 'lowpass', 400, 120, 1, out, t); }
    else if (kind === 's') { noise(0.13, vol * 0.55, 'bandpass', 1500, 900, 1.2, out, t); tone('triangle', 240, 160, 0.08, vol * 0.25, out, t); }
    else if (kind === 'h') noise(0.04, vol * 0.25, 'highpass', 6000, 0, 1, out, t);
    else if (kind === 'm') noise(0.07, vol * 0.3, 'bandpass', 7000, 5000, 1.5, out, t); // шейкер
    else if (kind === 't') { tone('sine', 220, 160, 0.16, vol * 0.7, out, t); noise(0.03, vol * 0.2, 'bandpass', 900, 0, 2, out, t); } // том
    else if (kind === 'c') { for (let i = 0; i < 3; i++) noise(0.02, vol * 0.4, 'bandpass', 1300, 0, 1.4, out, t + i * 0.012); } // хлопок
  }
  // Маримба (джунгли): деревянный брусок — основной тон и четвёртая гармоника, короткое затухание
  function marimba(freq, t, vol, out) {
    tone('sine', freq, 0, 0.45, vol, out, t); tone('sine', freq * 4, 0, 0.09, vol * 0.35, out, t); tone('triangle', freq * 2, 0, 0.12, vol * 0.18, out, t);
    noise(0.015, vol * 0.3, 'bandpass', freq * 6, 0, 2, out, t);
  }
  // Стальной барабан (остров): мягкая атака, звонкие обертоны и лёгкий «плывущий» тон
  function steel(freq, t, vol, out) {
    [[1, 1, 0.9], [2.0, 0.5, 0.55], [3.01, 0.22, 0.35], [4.2, 0.08, 0.2]].forEach(([m, a, d]) => {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(freq * m * 1.01, t); o.frequency.exponentialRampToValueAtTime(freq * m, t + 0.05);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol * a, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g); g.connect(out); o.start(t); o.stop(t + d + 0.05);
    });
  }
  // Кобыз (дворец): смычковая струна — «пила» через полосовой фильтр, медленная атака, глубокое вибрато
  function kobyz(freq, t, dur, vol, out) {
    const o = ac.createOscillator(), o2 = ac.createOscillator(), g = ac.createGain(), bp = ac.createBiquadFilter(), lp = ac.createBiquadFilter();
    const lfo = ac.createOscillator(), lg = ac.createGain();
    o.type = 'sawtooth'; o2.type = 'sawtooth'; o.frequency.value = freq; o2.frequency.value = freq; o2.detune.value = 7;
    lfo.frequency.value = 5.6; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(freq * 0.012, t + Math.min(0.4, dur * 0.7));
    lfo.connect(lg); lg.connect(o.frequency); lg.connect(o2.frequency);
    bp.type = 'bandpass'; bp.frequency.value = Math.min(3200, freq * 2.6); bp.Q.value = 1.4; lp.type = 'lowpass'; lp.frequency.value = 2400;
    o.connect(bp); o2.connect(bp); bp.connect(lp); lp.connect(g); g.connect(out);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.14);
    g.gain.setValueAtTime(vol * 0.9, t + Math.max(0.15, dur - 0.08)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.18);
    [o, o2, lfo].forEach((x) => { x.start(t); x.stop(t + dur + 0.25); });
    noise(Math.min(0.5, dur), vol * 0.12, 'bandpass', freq * 3, 0, 4, out, t); // шорох смычка
  }
  const NOTE = (n) => 220 * Math.pow(2, n / 12); // n — полутоны от A3

  // ───────────── Мелодии (все оригинальные) ─────────────
  const SC = {
    dor: [0, 2, 3, 5, 7, 9, 10], aeo: [0, 2, 3, 5, 7, 8, 10], mix: [0, 2, 4, 5, 7, 9, 10],
    phd: [0, 1, 4, 5, 7, 8, 10], lyd: [0, 2, 4, 6, 7, 9, 11], pmaj: [0, 2, 4, 7, 9], ion: [0, 2, 4, 5, 7, 9, 11]
  };
  // Партия: inst, vol, seq (ступени лада; '.' пауза, '-' тянуть ноту), oct — сдвиг в октавах
  const TRACKS = {
    title: { bpm: 96, root: 5, sc: 'dor', parts: [
      { inst: 'pluck', vol: 0.5, seq: '4 4 3 4 5 4 3 2 | 3 3 2 3 4 . 2 . | 4 4 3 4 5 6 7 6 | 5 4 3 2 1 2 0 . | 4 4 3 4 5 4 3 2 | 3 3 2 3 4 . 2 . | 4 4 3 4 5 6 7 6 | 5 4 3 2 1 2 0 . | 7 . 6 7 8 7 6 5 | 6 5 4 5 4 . 3 . | 4 5 6 5 4 3 2 3 | 1 2 3 1 0 . 0 . | 7 . 6 7 8 7 6 5 | 6 5 4 5 4 . 3 . | 4 5 6 5 4 3 2 3 | 1 2 3 1 0 . . .' },
      { inst: 'pluck', vol: 0.3, oct: -1, seq: '0 . 0 4 0 . 0 4 | 0 . 0 4 0 . 0 4 | 3 . 3 6 3 . 3 6 | 4 . 4 1 0 . 0 4' },
      { inst: 'flute', vol: 0.16, seq: '. . . . . . . . | . . . . . . . . | . . . . . . . . | . . . . . . . . | . . . . . . . . | . . . . . . . . | . . . . . . . . | . . . . . . . . | 7 - - - 8 - 7 - | 6 - - - 4 - - - | 4 - 5 - 6 - 5 - | 3 - - - 2 - - - | 9 - - - 8 - 7 - | 6 - - - 4 - - - | 5 - 4 - 3 - 2 - | 0 - - - - - - -' },
      { inst: 'drone', vol: 0.07, oct: -2, seq: '0 - - - - - - - - - - - - - - - | 3 - - - - - - - 4 - - - - - - -' },
      { inst: 'drum', vol: 0.35, seq: 'k . . h s . h . | k . h . s . h h' }
    ] },
    l1: { bpm: 76, root: 0, sc: 'aeo', parts: [
      { inst: 'pluck', vol: 0.5, seq: '0 . . 2 3 . 2 . | 0 . . -1 -2 . . . | 0 . . 2 3 . 4 . | 3 2 . 0 -1 . . . | 0 . . 2 3 . 2 . | 0 . . -1 -2 . . . | 4 . . 3 4 . 5 . | 4 3 2 . 3 . . . | 2 . 1 . 0 . -1 . | -2 . -1 . 0 . . .' },
      { inst: 'bell', vol: 0.06, oct: 1, seq: '. . . . . . . . | . . . . . . 4 . | . . . . . . . . | . . 2 . . . . . | . . . . . 6 . . | . . . . . . . . | . . . . . . . . | . 4 . . . . . .' },
      { inst: 'drone', vol: 0.09, oct: -2, seq: '0 - - - - - - - - - - - - - - - | -2 - - - - - - - 0 - - - - - - -' },
      { inst: 'drum', vol: 0.3, seq: 'k . . . . . . . | k . . . . . s . | k . . . . . . . | k . . . . . . h' }
    ] },
    l2: { bpm: 104, root: -2, sc: 'mix', parts: [
      { inst: 'flute', vol: 0.15, seq: '4 - 5 4 3 - 2 - | 3 - 4 3 2 - 0 - | 1 2 3 4 5 - 4 - | 3 - - - . . . . | 4 - 5 4 3 - 2 - | 3 - 4 3 2 - 0 - | 1 2 3 1 0 - -1 - | 0 - - - . . . . | 7 - 6 5 6 - 4 - | 5 - 4 3 4 - 2 - | 3 4 5 6 7 - 6 5 | 4 - - - . . . . | 7 - 6 5 6 - 4 - | 5 - 4 3 4 - 2 - | 3 2 1 2 0 - - - | . . . . . . . .' },
      { inst: 'pluck', vol: 0.32, oct: -1, seq: '0 4 7 4 0 4 7 4 | 1 5 8 5 1 5 8 5 | 2 6 9 6 2 6 9 6 | 0 4 7 4 0 4 7 4 | 3 7 10 7 3 7 10 7 | 1 5 8 5 1 5 8 5 | 4 8 11 8 4 8 11 8 | 0 4 7 4 0 . 0 .' },
      { inst: 'drone', vol: 0.06, oct: -2, seq: '0 - - - - - - - - - - - - - - -' },
      { inst: 'drum', vol: 0.32, seq: 'k . h . s . h h | k . h . s . h .' }
    ] },
    l3: { bpm: 84, root: 3, sc: 'pmaj', parts: [
      { inst: 'bell', vol: 0.12, oct: 1, seq: '0 . 2 . 4 . 3 . | 2 . 1 . 0 . . . | 3 . 4 . 5 . 4 . | 3 . 2 . 1 . . . | 5 . 4 . 3 . 4 . | 2 . 3 . 1 . . . | 0 . 1 . 2 . 4 . | 3 . . . 0 . . .' },
      { inst: 'flute', vol: 0.13, seq: '. . . . . . . . | . . . . . . . . | . . . . . . . . | . . . . . . . . | 5 - - - 4 - - - | 3 - - - 2 - - - | 6 - - - 5 - - - | 4 - - - - - - - | 7 - - - 6 - 5 - | 4 - - - 3 - - - | 5 - 4 - 3 - 2 - | 0 - - - - - - - | . . . . . . . . | . . . . . . . . | . . . . . . . . | . . . . . . . .' },
      { inst: 'pluck', vol: 0.26, oct: -1, seq: '0 2 4 5 4 2 0 2 | -1 1 3 4 3 1 -1 1 | 0 2 4 5 4 2 0 2 | 1 3 5 6 5 3 1 3' },
      { inst: 'drone', vol: 0.05, oct: -2, seq: '0 - - - - - - - - - - - - - - -' },
      { inst: 'drum', vol: 0.2, seq: 'h . . . h . . . | h . . h h . . .' }
    ] },
    l4: { bpm: 132, root: -5, sc: 'phd', parts: [
      { inst: 'pluck', vol: 0.34, seq: '0 0 1 0 2 0 1 0 | 0 0 1 0 3 2 1 0' },
      { inst: 'pluck', vol: 0.45, oct: 1, seq: '0 . 0 1 2 . 1 0 | 1 . 0 -1 0 . . . | 0 . 0 1 3 . 2 1 | 2 1 0 -1 -2 -3 -4 -6 | 4 . 4 5 6 . 5 4 | 5 . 4 3 4 . . . | 4 3 2 1 2 1 0 -1 | 0 . . . 0 . . .' },
      { inst: 'drone', vol: 0.08, oct: -2, seq: '0 - - - - - - - - - - - - - - -' },
      { inst: 'drum', vol: 0.42, seq: 'k . s k k . s . | k . s k k s s s' }
    ] },
    // 5 — Пальмовый оазис: «шаг верблюда» (размер в три удара), домбра в мажорной пентатонике
    l5: { bpm: 120, root: 2, sc: 'pmaj', parts: [
      { inst: 'pluck', vol: 0.5, seq: '0 . 2 3 . 2 | 4 . 3 2 . 0 | 1 . 2 3 . 4 | 2 . . 0 . . | 0 . 2 3 . 2 | 4 . 5 6 . 5 | 4 . 3 2 . 1 | 0 . . . . . | 5 . 4 5 . 6 | 7 . 6 5 . 4 | 3 . 4 5 . 3 | 2 . . 1 . . | 5 . 4 5 . 6 | 7 . 8 7 . 5 | 4 . 3 2 . 1 | 0 . . . . .' },
      { inst: 'pluck', vol: 0.3, oct: -1, seq: '0 . 4 . 4 . | 0 . 4 . 4 . | 1 . 4 . 4 . | 0 . 4 . 4 .' },
      { inst: 'flute', vol: 0.12, oct: 1, seq: '. . . . . . | . . . . . . | . . . . . . | . . . . . . | . . . . . . | . . . . . . | . . . . . . | . . . . . . | 5 - - 4 - - | 3 - - - - - | 2 - - 3 - - | 1 - - - - - | 5 - - 6 - - | 7 - - 5 - - | 4 - 3 - 2 - | 0 - - - - -' },
      { inst: 'drone', vol: 0.06, oct: -2, seq: '0 - - - - - - - - - - - | 0 - - - - - 1 - - - - -' },
      { inst: 'drum', vol: 0.34, seq: 'k . h s . h | k . h s h h' }
    ] },
    // 6 — Царский зверинец: игривый миксолидийский танец с колокольчиками
    l6: { bpm: 126, root: 0, sc: 'mix', parts: [
      { inst: 'pluck', vol: 0.46, seq: '4 . 4 5 6 . 4 . | 3 . 3 4 5 . 3 . | 2 3 4 2 1 2 3 1 | 0 . 2 . 4 . . . | 4 . 4 5 6 . 7 . | 8 . 7 6 5 . 4 . | 3 4 5 3 2 1 0 -1 | 0 . . . 0 . . .' },
      { inst: 'bell', vol: 0.07, oct: 1, seq: '. . . . 7 . . . | . . . . 6 . . . | . . . . 4 . . . | . . 2 . . . 4 . | . . . . 9 . . . | . . 8 . . . 7 . | . . . . 4 . . . | . 2 . . 0 . . .' },
      { inst: 'pluck', vol: 0.28, oct: -1, seq: '0 . 4 . 2 . 4 . | -1 . 3 . 1 . 3 . | -2 . 2 . 0 . 2 . | -3 . 1 . 4 . 1 .' },
      { inst: 'drone', vol: 0.05, oct: -2, seq: '0 - - - - - - - - - - - - - - -' },
      { inst: 'drum', vol: 0.34, seq: 'k . h k s . h . | k . h . s h s h' }
    ] },
    // 7 — Зимний сад: медленный лидийский вальс колокольчиков и сыбызгы
    l7: { bpm: 90, root: 7, sc: 'lyd', parts: [
      { inst: 'bell', vol: 0.11, oct: 1, seq: '0 . 4 . 7 . | 6 . 4 . 2 . | 3 . 5 . 7 . | 6 . . . . . | 7 . 6 . 4 . | 5 . 3 . 1 . | 2 . 4 . 3 . | 0 . . . . .' },
      { inst: 'flute', vol: 0.13, seq: '. . . . . . | . . . . . . | . . . . . . | . . . . . . | 4 - - - 5 - | 6 - - - 4 - | 3 - - 2 - - | 4 - - - - - | 7 - - - 6 - | 5 - - - 3 - | 2 - 3 - 1 - | 0 - - - - -' },
      { inst: 'pluck', vol: 0.24, oct: -1, seq: '0 . 4 . 7 . | 1 . 5 . 8 . | 2 . 6 . 9 . | 1 . 5 . 8 .' },
      { inst: 'drone', vol: 0.06, oct: -2, seq: '0 - - - - - - - - - - - | 1 - - - - - - - - - - -' },
      { inst: 'drum', vol: 0.14, seq: 'h . . h . . | h . . h h .' }
    ] },
    // 8 — Изумрудные джунгли: маримба в дорийском ладу, перекличка птиц, шейкеры и томы
    l8: { bpm: 118, root: 0, sc: 'dor', parts: [
      { inst: 'marimba', vol: 0.32, oct: 1, seq: '4 . 4 6 7 . 6 4 | 3 . 4 3 1 . 0 . | 4 . 4 6 7 . 9 8 | 7 . . . 6 . . . | 4 . 4 6 7 . 6 4 | 3 . 4 3 1 . 0 . | 1 . 3 4 3 . 1 0 | -1 . 0 . . . . . | 7 . 8 . 9 . 7 . | 8 . 7 . 6 . 4 . | 6 . 7 . 8 . 6 . | 7 . 6 . 4 . . . | 4 . 4 6 7 . 6 4 | 3 . 4 3 1 . 0 . | 1 . 3 4 3 . 1 0 | -1 . 0 . . . . .' },
      { inst: 'pluck', vol: 0.34, oct: -1, seq: '0 . 0 4 . 0 3 . | -2 . -2 2 . -2 1 . | -3 . -3 1 . -3 0 . | -1 . -1 3 . 4 3 .' },
      { inst: 'bell', vol: 0.05, oct: 2, seq: '. . . . . . 9 7 | . . . . . . . . | . . . . . . . . | . . 11 9 . . . . | . . . . . . . . | . . . . . . 9 7 | . . . . . . . . | . . . . . . . .' },
      { inst: 'drone', vol: 0.05, oct: -2, seq: '0 - - - - - - - - - - - - - - - | -2 - - - - - - - -1 - - - - - - -' },
      { inst: 'drum', vol: 0.32, seq: 'k . m t s m m . | k m . k s . m t | k . m t s m m . | k m t k s t t s' }
    ] },
    // 9 — Река водопадов: «журчащие» арпеджио I–vi–IV–V в размере 6/8 и поющая сыбызгы
    l9: { bpm: 140, root: 3, sc: 'ion', parts: [
      { inst: 'pluck', vol: 0.3, seq: '0 2 4 7 4 2 | -2 0 2 5 2 0 | -4 -2 0 3 0 -2 | -3 -1 1 4 1 -1', bright: 4200 },
      { inst: 'flute', vol: 0.15, oct: 1, seq: '4 - - 2 - 4 | 5 - - 4 - 2 | 3 - - 5 - 7 | 6 - - 5 - 4 | 4 - - 7 - 9 | 8 - - 7 - 5 | 7 - 5 - 3 - | 4 - - - - - | 9 - - 8 - 7 | 7 - - 5 - 4 | 5 - - 7 - 5 | 4 - - 6 - 8 | 9 - 8 - 7 - | 5 - - 4 - 2 | 3 - 2 - 1 - | 0 - - - - -' },
      { inst: 'bell', vol: 0.05, oct: 2, seq: '. . . . 7 . | . . . . . 9 | . . . . . . | . 11 . . . . | . . . 7 . . | . . . . 4 . | . . . . . . | . . 2 . . .' },
      { inst: 'drone', vol: 0.05, oct: -2, seq: '0 - - - - - | -2 - - - - - | -4 - - - - - | -3 - - - - -' },
      { inst: 'drum', vol: 0.2, seq: 'k . h . h . | s . h . h h' }
    ] },
    // 10 — Черепаший остров: стальной барабан, синкопы калипсо, шейкер и хлопки
    l10: { bpm: 112, root: 7, sc: 'ion', parts: [
      { inst: 'steel', vol: 0.3, oct: 1, seq: '0 . 2 4 . 4 2 4 | 5 . 4 2 . 0 . . | 1 . 2 3 . 3 2 3 | 4 . 3 1 . -1 . . | 0 . 2 4 . 4 2 4 | 5 . 7 8 . 7 5 4 | 3 . 2 1 . -1 1 2 | 0 . . . . . . . | 7 . 7 . 8 7 5 . | 5 . 5 . 7 5 3 . | 4 . 4 . 5 4 2 . | 1 . 2 . 3 . 4 . | 7 . 7 . 8 7 5 . | 5 . 5 . 7 5 3 . | 4 . 3 . 2 . 1 . | 0 . . . . . . .' },
      { inst: 'pluck', vol: 0.36, oct: -1, seq: '0 . . 0 4 . 0 . | 3 . . 3 7 . 3 . | 4 . . 4 1 . 4 . | 4 . . 4 1 . 4 . | 0 . . 0 4 . 0 . | 3 . . 3 7 . 3 . | 4 . . 4 1 . 4 . | 0 . . 0 4 . 2 .' },
      { inst: 'marimba', vol: 0.12, oct: 1, seq: '. . 4 . . 4 . . | . . 5 . . 5 . . | . . 6 . . 6 . . | . . 6 . . 6 . . | . . 4 . . 4 . . | . . 5 . . 5 . . | . . 6 . . 6 . . | . . 4 . . 2 . .' },
      { inst: 'drum', vol: 0.32, seq: 'k . m c . m k m | k . m c m m c m' }
    ] },
    // 11 — Дворец песен: кобыз ведёт торжественную тему, домбра играет быстрый кюй, бубен — марш
    l11: { bpm: 100, root: 0, sc: 'dor', parts: [
      { inst: 'kobyz', vol: 0.12, seq: '0 - - - 4 - - - | 3 - 2 - 3 - 4 - | 5 - - - 4 - 3 - | 4 - - - - - - - | 0 - - - 4 - - - | 3 - 2 - 3 - 4 - | 5 - 6 - 7 - 6 - | 7 - - - - - - - | 9 - - - 8 - 7 - | 8 - 7 - 6 - 4 - | 5 - 6 - 7 - 5 - | 4 - - - - - - - | 3 - 4 - 5 - 4 - | 3 - 2 - 1 - 2 - | 3 - - - 1 - - - | 0 - - - - - - -' },
      { inst: 'pluck', vol: 0.3, seq: '0 4 0 4 2 4 0 4 | -1 3 -1 3 1 3 -1 3 | -2 2 -2 2 0 2 -2 2 | -3 1 -3 1 -1 1 -3 1' },
      { inst: 'bell', vol: 0.06, oct: 1, seq: '7 . . . . . . . | . . . . . . . . | . . . . . . . . | 4 . 7 . 11 . . . | 7 . . . . . . . | . . . . . . . . | . . . . . . . . | 9 . 11 . 14 . . .' },
      { inst: 'drone', vol: 0.06, oct: -2, seq: '0 - - - - - - - - - - - - - - - | 0 - - - - - - - -3 - - - - - - -' },
      { inst: 'drum', vol: 0.36, seq: 'k . . k s . . . | k . k . s . s s' }
    ] },
    // ── Миры версии 6 (уровни 12–31): десять новых тем, по две на мир, и их вариации ──
    // 12 — Кристальный грот: капли-колокольчики над эоловым басом, эхо пещеры
    l12: { bpm: 88, root: 2, sc: 'aeo', parts: [
      { inst: 'bell', vol: 0.11, oct: 1, seq: '0 . . 4 . . 7 . | 6 . . 4 . . 2 . | 3 . . 5 . . 7 . | 9 . . . 7 . . . | 0 . . 4 . . 7 . | 8 . . 7 . . 5 . | 4 . . 2 . . 1 . | 0 . . . . . . .' },
      { inst: 'flute', vol: 0.12, seq: '. . . . . . . . | . . . . . . . . | 4 - - - 3 - - - | 2 - - - 4 - - - | 5 - - - 4 - 3 - | 2 - - - 0 - - - | -1 - 0 - 2 - 1 - | 0 - - - - - - -' },
      { inst: 'pluck', vol: 0.26, oct: -1, seq: '0 . 4 . 7 . 4 . | -2 . 2 . 5 . 2 . | -3 . 1 . 4 . 1 . | -1 . 3 . 6 . 3 .' },
      { inst: 'drone', vol: 0.07, oct: -2, seq: '0 - - - - - - - - - - - - - - - | -3 - - - - - - - -1 - - - - - - -' },
      { inst: 'drum', vol: 0.18, seq: 'k . . . h . . . | k . . h . . h .' }
    ] },
    // 13 — Пещера летучих мышей: тревожный фригийский пульс маримбы
    l13: { bpm: 128, root: -3, sc: 'phd', parts: [
      { inst: 'marimba', vol: 0.3, oct: 1, seq: '0 1 0 . 2 1 0 . | 0 1 3 . 2 1 0 -1 | 0 1 0 . 4 3 2 . | 1 . 0 . -1 . 0 . | 4 5 4 . 6 5 4 . | 3 4 3 . 2 1 0 . | 1 2 3 . 2 1 0 -1 | 0 . . . 0 . . .' },
      { inst: 'pluck', vol: 0.32, oct: -1, seq: '0 . 0 0 1 . 0 . | 0 . 0 0 -1 . 0 .' },
      { inst: 'bell', vol: 0.05, oct: 2, seq: '. . . . . . . 7 | . . . . . . . . | . . . . . . . 8 | . . . . . . . .' },
      { inst: 'drone', vol: 0.08, oct: -2, seq: '0 - - - - - - - - - - - - - - -' },
      { inst: 'drum', vol: 0.38, seq: 'k . m k s . m m | k m . k s m t t' }
    ] },
    // 16 — Ковыльная степь: галоп домбры (кюй), кобыз отвечает широкой мелодией
    l16: { bpm: 138, root: 0, sc: 'dor', parts: [
      { inst: 'pluck', vol: 0.4, seq: '0 0 4 0 3 0 4 0 | 0 0 4 0 5 4 3 2 | 3 3 7 3 6 3 7 3 | 4 3 2 1 0 . 0 . | 0 0 4 0 3 0 4 0 | 0 0 4 0 5 4 3 2 | 5 5 9 5 8 5 7 6 | 4 3 2 1 0 . 0 .' },
      { inst: 'kobyz', vol: 0.11, seq: '. . . . . . . . | . . . . . . . . | . . . . . . . . | . . . . . . . . | 7 - - - 6 - 4 - | 5 - - - 4 - 2 - | 3 - 4 - 5 - 6 - | 4 - - - - - - -' },
      { inst: 'pluck', vol: 0.24, oct: -1, seq: '0 . 4 . 0 . 4 . | -2 . 2 . -2 . 2 . | -3 . 1 . -3 . 1 . | -1 . 3 . 4 . 3 .' },
      { inst: 'drone', vol: 0.06, oct: -2, seq: '0 - - - - - - - - - - - - - - -' },
      { inst: 'drum', vol: 0.36, seq: 'k . h k . h k . | k . h k s . h h' }
    ] },
    // 17 — Стойбище кочевников: тёплая колыбельная у очага, сыбызгы и домбра
    l17: { bpm: 92, root: 5, sc: 'pmaj', parts: [
      { inst: 'flute', vol: 0.15, seq: '2 - - 3 4 - - - | 3 - 2 - 0 - - - | 1 - 2 - 3 - 4 - | 2 - - - - - - - | 4 - - 5 6 - - - | 5 - 4 - 3 - - - | 2 - 1 - 2 - 3 - | 0 - - - - - - -' },
      { inst: 'pluck', vol: 0.32, oct: -1, seq: '0 . 2 4 0 . 2 4 | -1 . 1 3 -1 . 1 3 | -2 . 0 2 -2 . 0 2 | -1 . 1 3 2 . 1 .' },
      { inst: 'bell', vol: 0.05, oct: 1, seq: '. . . . 7 . . . | . . . . . . . . | . . . . 6 . . . | . . . . . . . .' },
      { inst: 'drone', vol: 0.06, oct: -2, seq: '0 - - - - - - - - - - - - - - -' },
      { inst: 'drum', vol: 0.22, seq: 'k . . h s . . . | k . h . s . . h' }
    ] },
    // 20 — Облачные пастбища: невесомая лидийская флейта и звёздные колокольчики
    l20: { bpm: 96, root: 7, sc: 'lyd', parts: [
      { inst: 'flute', vol: 0.15, oct: 1, seq: '0 - - - 4 - - - | 3 - - - 2 - - - | 4 - - - 7 - - - | 6 - - - - - - - | 7 - 6 - 4 - 3 - | 4 - - - 2 - - - | 1 - 2 - 3 - 1 - | 0 - - - - - - -' },
      { inst: 'bell', vol: 0.08, oct: 2, seq: '0 . 4 . 7 . 4 . | 1 . 5 . 8 . 5 . | 2 . 6 . 9 . 6 . | 1 . 5 . 8 . 5 .' },
      { inst: 'pluck', vol: 0.2, oct: -1, seq: '0 . . . 4 . . . | 1 . . . 5 . . . | 2 . . . 6 . . . | 1 . . . 5 . . .' },
      { inst: 'drone', vol: 0.05, oct: -2, seq: '0 - - - - - - - - - - - - - - -' }
    ] },
    // 21 — Ущелье восходящих ветров: быстрые арпеджио-вихри и гулкий бубен
    l21: { bpm: 150, root: 2, sc: 'mix', parts: [
      { inst: 'pluck', vol: 0.3, seq: '0 2 4 7 9 7 4 2 | -1 1 3 6 8 6 3 1 | -2 0 2 5 7 5 2 0 | -3 -1 1 4 6 4 1 -1', bright: 4600 },
      { inst: 'flute', vol: 0.14, oct: 1, seq: '4 - - - 5 - 4 - | 3 - - - 1 - - - | 2 - - - 4 - 5 - | 6 - - - - - - - | 7 - - - 6 - 4 - | 5 - - - 3 - - - | 4 - 3 - 2 - 1 - | 0 - - - - - - -' },
      { inst: 'drone', vol: 0.06, oct: -2, seq: '0 - - - - - - - -1 - - - - - - - | -2 - - - - - - - -3 - - - - - - -' },
      { inst: 'drum', vol: 0.36, seq: 'k . h h s . h . | k h h . s . t t' }
    ] },
    // 24 — Большой базар: фригийская мажорная тема (хиджаз), маримба и стальной барабан
    l24: { bpm: 120, root: 4, sc: 'phd', parts: [
      { inst: 'steel', vol: 0.28, oct: 1, seq: '0 . 1 2 . 3 2 1 | 2 . 1 0 . . . . | 2 . 3 4 . 5 4 3 | 4 . 3 2 1 . . . | 4 . 5 6 . 7 6 5 | 6 . 5 4 . 3 . . | 3 . 2 1 . 2 1 0 | 0 . . . . . . .' },
      { inst: 'marimba', vol: 0.14, seq: '. . 4 . . 4 . . | . . 3 . . 3 . . | . . 4 . . 4 . . | . . 2 . . 2 . .' },
      { inst: 'pluck', vol: 0.34, oct: -1, seq: '0 . . 0 1 . 0 . | 0 . . 0 -1 . 0 . | 0 . . 0 2 . 1 . | 1 . . 0 -1 . 0 .' },
      { inst: 'drone', vol: 0.07, oct: -2, seq: '0 - - - - - - - - - - - - - - -' },
      { inst: 'drum', vol: 0.38, seq: 'k . m k . m s . | k m . k s . m c' }
    ] },
    // 25 — Караван-сарай: мерный шаг каравана в три доли, кобыз и колокол на шее верблюда
    l25: { bpm: 104, root: -1, sc: 'aeo', parts: [
      { inst: 'kobyz', vol: 0.11, seq: '0 - - 2 - - | 3 - - 4 - 3 | 2 - - 0 - - | -1 - - - - - | 0 - - 2 - - | 4 - - 5 - 4 | 3 - 2 - 1 - | 0 - - - - - | 4 - - 5 - - | 7 - - 6 - 5 | 4 - - 3 - - | 2 - - - - - | 4 - - 3 - 2 | 1 - - 2 - 1 | 0 - -1 - -2 - | 0 - - - - -' },
      { inst: 'pluck', vol: 0.3, oct: -1, seq: '0 . 4 . 7 . | -2 . 2 . 5 . | -3 . 1 . 4 . | -1 . 3 . 6 .' },
      { inst: 'bell', vol: 0.06, seq: '7 . . . . . | . . . 7 . . | 7 . . . . . | . . . 6 . .' },
      { inst: 'drone', vol: 0.06, oct: -2, seq: '0 - - - - - - - - - - - | -2 - - - - - - - - - - -' },
      { inst: 'drum', vol: 0.3, seq: 'k . h s . h | k . h s h h' }
    ] },
    // 28 — Врата тени: медленный кобыз над низким гулом, редкие удары как шаги стражи
    l28: { bpm: 70, root: -4, sc: 'aeo', parts: [
      { inst: 'kobyz', vol: 0.12, seq: '0 - - - - - 1 - | 2 - - - 1 - 0 - | -1 - - - 0 - - - | -2 - - - - - - - | 2 - - - 3 - 4 - | 5 - - - 4 - 2 - | 3 - 2 - 1 - -1 - | 0 - - - - - - -' },
      { inst: 'bell', vol: 0.05, oct: 1, seq: '. . . . . . . . | . . . . 7 . . . | . . . . . . . . | . . . . . . 5 .' },
      { inst: 'drone', vol: 0.1, oct: -2, seq: '0 - - - - - - - - - - - - - - - | -1 - - - - - - - -2 - - - - - - -' },
      { inst: 'drum', vol: 0.3, seq: 'k . . . . . . . | k . . . s . . .' }
    ] },
    // 29 — Зал призраков: призрачный вальс колокольчиков с «плывущей» флейтой
    l29: { bpm: 84, root: 1, sc: 'dor', parts: [
      { inst: 'bell', vol: 0.1, oct: 1, seq: '0 . 2 . 4 . | 3 . 1 . -1 . | 0 . 2 . 4 . | 6 . . . . . | 7 . 6 . 4 . | 3 . 1 . 0 . | -1 . 1 . 2 . | 0 . . . . .' },
      { inst: 'flute', vol: 0.11, oct: 1, seq: '. . . . . . | . . . . . . | 4 - - - 3 - | 2 - - - - - | 6 - - - 4 - | 3 - - - 1 - | 0 - - -1 - - | 0 - - - - -' },
      { inst: 'pluck', vol: 0.22, oct: -1, seq: '0 . 4 . 4 . | -2 . 2 . 2 . | -3 . 1 . 1 . | -1 . 3 . 3 .' },
      { inst: 'drone', vol: 0.08, oct: -2, seq: '0 - - - - - - - - - - - | -3 - - - - - - - - - - -' }
    ] },
    l32: { bpm: 112, root: 5, sc: 'lyd', parts: [
      { inst: 'flute', vol: 0.15, seq: '0 - 2 - 4 - 7 - | 6 - 4 - 5 - 4 - | 2 - 4 - 7 - 9 - | 8 - - - 7 - - - | 9 - 8 - 7 - 6 - | 7 - 6 - 4 - 2 - | 3 - 4 - 1 - 2 - | 0 - - - - - - -' },
      { inst: 'pluck', vol: 0.32, oct: -1, seq: '0 4 7 9 0 4 7 9 | 1 5 8 10 1 5 8 10 | 2 6 9 11 2 6 9 11 | 1 5 8 10 1 5 8 10' },
      { inst: 'bell', vol: 0.05, oct: 2, seq: '0 . . . . . . . | . . . . 4 . . . | 2 . . . . . . . | . . . . 7 . . .' },
      { inst: 'drone', vol: 0.06, oct: -2, seq: '0 - - - - - - - - - - - - - - -' },
      { inst: 'drum', vol: 0.36, seq: 'k . h . s . h . | k k h . s . h s' }
    ] },
    boss: { bpm: 144, root: 3, sc: 'phd', parts: [
      { inst: 'pluck', vol: 0.45, seq: '0 1 0 -1 0 1 2 1 | 0 1 0 -1 -2 -1 0 . | 4 5 4 3 4 5 6 5 | 4 3 2 1 0 . 0 .' },
      { inst: 'pluck', vol: 0.36, oct: -1, seq: '0 . 0 0 1 . 0 . | 0 . 0 0 -1 . 0 .' },
      { inst: 'flute', vol: 0.12, oct: 1, seq: '0 - - - 1 - - - | 0 - - - -1 - - - | 2 - - - 1 - - - | 0 - - - - - - -' },
      { inst: 'drone', vol: 0.09, oct: -2, seq: '0 - - - - - - - - - - - - - - -' },
      { inst: 'drum', vol: 0.48, seq: 'k s k s k s s s | k s k k k s s s' }
    ] },
    chapter: { bpm: 72, root: 0, sc: 'aeo', parts: [
      { inst: 'flute', vol: 0.15, seq: '4 - - - 3 - 2 - | 3 - - - 0 - - - | 2 - 3 - 4 - 5 - | 4 - - - - - - - | 6 - - - 5 - 4 - | 3 - 4 - 2 - - - | 1 - 2 - 3 - 1 - | 0 - - - - - - -' },
      { inst: 'pluck', vol: 0.3, oct: -1, seq: '0 4 7 4 9 4 7 4 | -2 2 5 2 7 2 5 2 | -3 1 4 1 6 1 4 1 | -1 3 6 3 8 3 6 3' },
      { inst: 'drone', vol: 0.06, oct: -2, seq: '0 - - - - - - - - - - - - - - -' }
    ] },
    victory: { bpm: 112, root: 5, sc: 'ion', parts: [
      { inst: 'pluck', vol: 0.5, seq: '0 2 4 7 . 7 9 7 | 4 . 5 4 2 . 0 . | 3 4 5 7 . 9 8 7 | 8 . . . 7 . . . | 7 . 9 7 5 4 5 . | 4 . 2 . 4 5 7 . | 5 4 2 4 1 2 -1 . | 0 . . . 0 . . .' },
      { inst: 'flute', vol: 0.13, oct: 1, seq: '0 - - - 2 - - - | 1 - - - 0 - - - | 3 - - - 4 - - - | 5 - - - 4 - - - | 4 - - - 3 - - - | 2 - - - 4 - - - | 3 - 2 - 1 - -1 - | 0 - - - - - - -' },
      { inst: 'drone', vol: 0.06, oct: -2, seq: '0 - - - - - - - - - - - - - - -' },
      { inst: 'drum', vol: 0.36, seq: 'k . h . s . h . | k . h h s . h .' }
    ] }
  };
  // вариации тем для уровней 14, 15, 18, 19, 22, 23, 26, 27, 30, 31
  const VARS = { l14: ['l12', 3, 0.92, { 0: 'steel' }], l15: ['l13', -2, 1.08, { 0: 'pluck' }], l18: ['l16', 2, 1.06, { 1: 'flute' }], l19: ['l17', -3, 0.9, { 0: 'kobyz' }],
    l22: ['l20', 5, 1.05, { 1: 'steel' }], l23: ['l21', -2, 1.04, { 1: 'kobyz' }], l26: ['l24', 2, 1.08, { 0: 'marimba' }], l27: ['l25', 3, 0.95, { 0: 'flute' }],
    l30: ['l28', 2, 1.12, { 0: 'flute' }], l31: ['l29', -2, 1.25, { 0: 'marimba' }] };
  for (const name in VARS) {
    const [src, dr, kb, insts] = VARS[name], b = TRACKS[src];
    TRACKS[name] = { bpm: Math.round(b.bpm * kb), root: b.root + dr, sc: b.sc, parts: b.parts.map((p, i) => Object.assign({}, p, insts[i] ? { inst: insts[i] } : {})) };
  }
  // разбор партий
  for (const name in TRACKS) {
    const tr = TRACKS[name];
    for (const p of tr.parts) p.ev = p.seq.split(/\s+/).filter((s) => s && s !== '|');
  }
  function degFreq(tr, d, oct) {
    const sc = SC[tr.sc], n = sc.length, o = Math.floor(d / n), i = ((d % n) + n) % n;
    return NOTE(tr.root + sc[i] + 12 * (o + (oct || 0)));
  }
  let cur = null, curName = null, step = 0, nextT = 0, timer = null, pending = null;
  // Режим музыки: 'some' — на уровнях мелодия звучит ~40 с, затем ~75 с тишины; 'always'; 'off'
  let musicMode = 'some', inter = false, segEnd = 0, restEnd = 0, resting = false, baseVol = 0.34;
  const PLAY_S = 40, REST_S = 75;
  function schedule() {
    if (!ac || !cur) return;
    const sp = 60 / cur.bpm / 2;
    if (inter) {
      if (!resting && nextT > segEnd) {
        resting = true; restEnd = ac.currentTime + REST_S;
        musicGain.gain.cancelScheduledValues(ac.currentTime);
        musicGain.gain.setValueAtTime(musicGain.gain.value, ac.currentTime);
        musicGain.gain.linearRampToValueAtTime(0.0001, ac.currentTime + 3);
      }
      if (resting) {
        if (ac.currentTime < restEnd) return;
        resting = false; step = 0; nextT = ac.currentTime + 0.1; segEnd = ac.currentTime + PLAY_S;
        musicGain.gain.cancelScheduledValues(ac.currentTime);
        musicGain.gain.setValueAtTime(0.0001, ac.currentTime); musicGain.gain.linearRampToValueAtTime(baseVol, ac.currentTime + 2);
      }
    }
    while (nextT < ac.currentTime + 0.25) {
      for (const p of cur.parts) {
        const tok = p.ev[step % p.ev.length];
        if (tok === '.' || tok === '-') continue;
        if (p.inst === 'drum') { drum(tok, nextT, p.vol, musicGain); continue; }
        const d = +tok, f = degFreq(cur, d, p.oct);
        if (p.inst === 'pluck') pluck(f, nextT, p.vol, musicGain, p.bright || 3000);
        else if (p.inst === 'bell') bell(f, nextT, p.vol, musicGain);
        else if (p.inst === 'marimba') marimba(f, nextT, p.vol, musicGain);
        else if (p.inst === 'steel') steel(f, nextT, p.vol, musicGain);
        else {
          let len = 1; while (p.ev[(step + len) % p.ev.length] === '-' && len < 32) len++;
          if (p.inst === 'flute') flute(f, nextT, len * sp, p.vol, musicGain);
          else if (p.inst === 'kobyz') kobyz(f, nextT, len * sp, p.vol, musicGain);
          else drone(f, nextT, len * sp, p.vol, musicGain);
        }
      }
      step++; nextT += sp;
    }
  }
  function playTrack(name) {
    if (!TRACKS[name]) return;
    if (!ac) { pending = name; return; }
    if (curName === name && (timer || musicMode === 'off')) return;
    stopMusic();
    curName = name;
    if (musicMode === 'off') return;
    cur = TRACKS[name]; step = 0; nextT = ac.currentTime + 0.12;
    baseVol = name === 'title' || name === 'chapter' || name === 'victory' ? 0.5 : 0.34;
    inter = musicMode === 'some' && /^l\d+$/.test(name); resting = false; segEnd = ac.currentTime + PLAY_S;
    musicGain.gain.cancelScheduledValues(ac.currentTime);
    musicGain.gain.setValueAtTime(baseVol, ac.currentTime);
    timer = setInterval(schedule, 40); schedule();
  }
  function stopMusic() {
    if (timer) clearInterval(timer);
    timer = null; cur = null; curName = null; pending = null; resting = false;
  }
  function setMusicMode(m) {
    musicMode = m; const name = curName || pending;
    stopMusic(); if (name) playTrack(name);
  }

  const sfx = {
    step() { noise(0.05, 0.08, 'lowpass', 500, 200); },
    jump() { noise(0.12, 0.12, 'bandpass', 600, 1600, 2); },
    land() { noise(0.12, 0.25, 'lowpass', 300, 80); tone('sine', 90, 50, 0.12, 0.2); },
    thud() { noise(0.25, 0.4, 'lowpass', 250, 60); tone('sine', 70, 35, 0.25, 0.35); },
    grab() { noise(0.06, 0.12, 'highpass', 1500, 3000); },
    swish() { noise(0.16, 0.15, 'bandpass', 900, 3500, 3); },
    clash() { tone('square', 1800, 900, 0.12, 0.08); tone('sine', 2600, 2400, 0.35, 0.12); noise(0.08, 0.2, 'highpass', 3000); },
    hit() { noise(0.12, 0.3, 'bandpass', 500, 200, 2); tone('sawtooth', 220, 90, 0.15, 0.1); },
    hurt() { tone('square', 300, 110, 0.25, 0.12); },
    die() { tone('sawtooth', 330, 55, 1.1, 0.15); noise(0.6, 0.15, 'lowpass', 600, 80); },
    unsheathe() { noise(0.3, 0.12, 'highpass', 2500, 6000, 4); tone('sine', 3000, 3200, 0.3, 0.05); },
    potion() { const t = ac.currentTime; for (let i = 0; i < 5; i++) tone('sine', 400 + Math.random() * 500, 900, 0.08, 0.1, null, t + i * 0.09); },
    poison() { tone('sawtooth', 200, 60, 0.6, 0.12); },
    gate() { const t = ac.currentTime; for (let i = 0; i < 8; i++) noise(0.03, 0.12, 'bandpass', 1200, 900, 5, null, t + i * 0.055); },
    plate() { noise(0.05, 0.2, 'lowpass', 900, 300); tone('square', 160, 120, 0.06, 0.08); },
    crumble() { noise(0.35, 0.22, 'lowpass', 1200, 150); },
    spikes() { tone('square', 1200, 600, 0.08, 0.1); noise(0.1, 0.2, 'highpass', 2000); },
    fire() { noise(0.5, 0.15, 'bandpass', 400, 900, 0.7); },
    blade() { noise(0.22, 0.07, 'bandpass', 2000, 600, 6); },
    door() { noise(1.2, 0.2, 'lowpass', 220, 90); },
    bell() { const t = ac.currentTime; [0, 7, 12, 19].forEach((n, i) => { bell(NOTE(n + 12), t + i * 0.16, 0.2, sfxGain); }); },
    select() { pluck(NOTE(12), ac.currentTime, 0.5); },
    hint() { const t = ac.currentTime; bell(NOTE(19), t, 0.08, sfxGain); bell(NOTE(24), t + 0.1, 0.06, sfxGain); },
    jingle() { const t = ac.currentTime; [0, 3, 5, 7, 10, 12].forEach((n, i) => pluck(NOTE(n), t + i * 0.12, 0.6)); },
    deathTune() { const t = ac.currentTime; [7, 5, 3, 2, 0, -5].forEach((n, i) => pluck(NOTE(n - 12) * 2, t + i * 0.22, 0.6)); },
    correct() { const t = ac.currentTime; [7, 12, 16].forEach((n, i) => pluck(NOTE(n), t + i * 0.08, 0.6)); },
    wrong() { tone('triangle', 220, 160, 0.35, 0.15); tone('triangle', 233, 150, 0.35, 0.1); },
    victory() { const t = ac.currentTime; [0, 4, 7, 12, 7, 12, 16, 19].forEach((n, i) => pluck(NOTE(n), t + i * 0.15, 0.6)); },
    coin() { const t = ac.currentTime; tone('square', NOTE(31), 0, 0.07, 0.05, null, t); tone('square', NOTE(36), 0, 0.16, 0.05, null, t + 0.06); },
    chomp() { noise(0.08, 0.35, 'lowpass', 700, 200); tone('square', 140, 70, 0.1, 0.12); },
    splash() { noise(0.4, 0.18, 'bandpass', 1500, 400, 1.2); },
    free() { const t = ac.currentTime; [0, 4, 7, 11, 14, 19].forEach((n, i) => bell(NOTE(n + 12), t + i * 0.08, 0.12, sfxGain)); },
    ignite() { noise(0.45, 0.22, 'bandpass', 300, 1400, 0.8); tone('sine', 220, 440, 0.3, 0.06); },
    trumpet() { const t = ac.currentTime; tone('sawtooth', 300, 520, 0.5, 0.06, null, t); tone('sawtooth', 450, 760, 0.45, 0.04, null, t + 0.05); },
    monkey() { const t = ac.currentTime; for (let i = 0; i < 3; i++) tone('square', 900 + i * 120, 1500, 0.07, 0.05, null, t + i * 0.09); },
    task() { const t = ac.currentTime; [0, 4, 7, 12, 16].forEach((n, i) => pluck(NOTE(n + 5), t + i * 0.1, 0.6)); bell(NOTE(29), t + 0.5, 0.15, sfxGain); },
    buy() { const t = ac.currentTime; [12, 16, 19, 24].forEach((n, i) => tone('square', NOTE(n), 0, 0.09, 0.05, null, t + i * 0.06)); },
    projector() { noise(0.6, 0.05, 'bandpass', 2400, 0, 6); },
    boing() { tone('sine', 180, 520, 0.22, 0.2); tone('triangle', 360, 900, 0.18, 0.06); noise(0.1, 0.1, 'lowpass', 900, 300); },
    hiss() { noise(0.45, 0.12, 'highpass', 4000, 7000, 1); },
    parrot() { const t = ac.currentTime; [0, 1, 0].forEach((k, i) => tone('square', 1400 + k * 500, 2100 - k * 300, 0.07, 0.05, null, t + i * 0.08)); },
    surge() { noise(0.9, 0.2, 'lowpass', 1800, 400, 0.8); },
    pearl() { const t = ac.currentTime; [24, 28, 31, 36].forEach((n, i) => bell(NOTE(n), t + i * 0.05, 0.08, sfxGain)); },
    mapPiece() { noise(0.25, 0.12, 'bandpass', 2500, 1200, 2); const t = ac.currentTime; [12, 19].forEach((n, i) => pluck(NOTE(n), t + 0.1 + i * 0.1, 0.5)); },
    chest() { const t = ac.currentTime; noise(0.35, 0.2, 'lowpass', 600, 200); [0, 4, 7, 12, 16, 19, 24].forEach((n, i) => steel(NOTE(n + 7), t + 0.25 + i * 0.07, 0.12, sfxGain)); },
    crab() { const t = ac.currentTime; for (let i = 0; i < 2; i++) noise(0.02, 0.15, 'bandpass', 3000, 0, 4, null, t + i * 0.06); },
    dombra() { const t = ac.currentTime; [0, 7, 12, 7, 10, 7, 12, 14, 12].forEach((n, i) => pluck(NOTE(n), t + i * 0.1, 0.55)); },
    kobyzRiff() { const t = ac.currentTime; [[0, 0.5], [3, 0.3], [5, 0.3], [7, 0.8]].reduce((acc, [n, d]) => { kobyz(NOTE(n), t + acc, d, 0.16, sfxGain); return acc + d; }, 0); },
    sybyzgy() { const t = ac.currentTime; [[12, 0.25], [14, 0.25], [15, 0.25], [19, 0.7]].reduce((acc, [n, d]) => { flute(NOTE(n), t + acc, d, 0.18, sfxGain); return acc + d; }, 0); },
    whoosh() { noise(0.55, 0.2, 'bandpass', 300, 2400, 1.4); tone('sine', 200, 700, 0.5, 0.05); },
    crystal() { const t = ac.currentTime; [19, 26, 31].forEach((n, i) => bell(NOTE(n), t + i * 0.06, 0.1, sfxGain)); },
    starGet() { const t = ac.currentTime; [12, 19, 24, 28, 31].forEach((n, i) => bell(NOTE(n + 2), t + i * 0.05, 0.08, sfxGain)); tone('sine', 1800, 2600, 0.3, 0.04, null, t); },
    shatter() { noise(0.35, 0.25, 'highpass', 3500, 1500, 2); const t = ac.currentTime; for (let i = 0; i < 4; i++) tone('sine', 2400 + Math.random() * 1600, 1200, 0.12, 0.04, null, t + i * 0.04); },
    batScreech() { const t = ac.currentTime; tone('square', 2600, 3400, 0.06, 0.03, null, t); tone('square', 3000, 2200, 0.08, 0.03, null, t + 0.07); },
    batHit() { noise(0.12, 0.18, 'bandpass', 1800, 600, 3); tone('square', 1500, 400, 0.15, 0.05); },
    ghostWail() { tone('sine', 420, 300, 0.9, 0.06); tone('triangle', 430, 310, 0.9, 0.03); },
    ghostPoof() { noise(0.5, 0.16, 'lowpass', 2000, 200, 0.7); const t = ac.currentTime; [12, 7, 3].forEach((n, i) => bell(NOTE(n + 12), t + i * 0.08, 0.06, sfxGain)); },
    neigh() { const t = ac.currentTime; for (let i = 0; i < 5; i++) tone('sawtooth', 700 - i * 60, 500 - i * 50, 0.09, 0.05, null, t + i * 0.08); noise(0.2, 0.08, 'bandpass', 1200, 600, 2, null, t + 0.4); },
    puff() { noise(0.3, 0.12, 'lowpass', 1400, 300, 0.8); },
    merchant() { const t = ac.currentTime; [0, 1, 4, 5, 7].forEach((n, i) => pluck(NOTE(n + 4), t + i * 0.08, 0.5)); },
    firework() { const t = ac.currentTime; tone('sine', 300, 1500, 0.35, 0.04, null, t); noise(0.5, 0.18, 'lowpass', 2500, 200, 0.7, null, t + 0.35); }
  };

  return {
    init, setEnabled, playTrack, stopMusic, setMusicMode,
    get resting() { return resting; },
    startMusic() { playTrack('title'); },
    get track() { return curName || pending; },
    play(name) { if (!ac || !enabled) return; try { sfx[name] && sfx[name](); } catch (e) { /* звук не критичен */ } }
  };
})();
