'use strict';
// Звук: всё синтезируется WebAudio на лету, без внешних файлов.
window.AQ_Audio = (function () {
  let ac = null, master = null, musicGain = null, enabled = true;
  const pluckCache = new Map();
  let musicTimer = null, musicStep = 0, musicOn = false;

  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ac = new AC();
    master = ac.createGain(); master.gain.value = enabled ? 0.7 : 0; master.connect(ac.destination);
    musicGain = ac.createGain(); musicGain.gain.value = 0.5; musicGain.connect(master);
  }
  function setEnabled(v) { enabled = v; if (master) master.gain.value = v ? 0.7 : 0; }

  function noiseBuf(dur) {
    const n = Math.floor(ac.sampleRate * dur), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }
  function env(g, t, a, peak, dec) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec);
  }
  function tone(type, f0, f1, dur, vol, out) {
    if (!ac) return;
    const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t);
    if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    env(g, t, 0.005, vol, dur); o.connect(g); g.connect(out || master); o.start(t); o.stop(t + dur + 0.05);
  }
  function noise(dur, vol, filterType, f0, f1, q) {
    if (!ac) return;
    const t = ac.currentTime, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf(dur + 0.05); f.type = filterType; f.frequency.setValueAtTime(f0, t);
    if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + dur); f.Q.value = q || 1;
    env(g, t, 0.004, vol, dur); s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + dur + 0.05);
  }
  // Щипковая струна (Karplus–Strong) — звучит как домбра
  function pluckBuffer(freq) {
    const k = Math.round(freq);
    if (pluckCache.has(k)) return pluckCache.get(k);
    const sr = ac.sampleRate, n = Math.floor(sr * 1.6), b = ac.createBuffer(1, n, sr), d = b.getChannelData(0);
    const p = Math.max(2, Math.round(sr / freq)), ring = new Float32Array(p);
    for (let i = 0; i < p; i++) ring[i] = Math.random() * 2 - 1;
    let idx = 0;
    for (let i = 0; i < n; i++) {
      const nx = (idx + 1) % p, v = ring[idx];
      ring[idx] = 0.4985 * (v + ring[nx]);
      d[i] = v * 0.6; idx = nx;
    }
    pluckCache.set(k, b); return b;
  }
  function pluck(freq, when, vol, out) {
    if (!ac) return;
    const s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter();
    s.buffer = pluckBuffer(freq); f.type = 'lowpass'; f.frequency.value = 3200;
    g.gain.value = vol; s.connect(f); f.connect(g); g.connect(out || master);
    s.start(when || ac.currentTime);
  }
  const NOTE = (n) => 220 * Math.pow(2, n / 12); // n — полутоны от A3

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
    potion() { for (let i = 0; i < 5; i++) setTimeout(() => tone('sine', 400 + Math.random() * 500, 900, 0.08, 0.1), i * 90); },
    poison() { tone('sawtooth', 200, 60, 0.6, 0.12); },
    gate() { for (let i = 0; i < 8; i++) setTimeout(() => noise(0.03, 0.12, 'bandpass', 1200, 900, 5), i * 55); },
    plate() { noise(0.05, 0.2, 'lowpass', 900, 300); tone('square', 160, 120, 0.06, 0.08); },
    crumble() { noise(0.35, 0.22, 'lowpass', 1200, 150); },
    spikes() { tone('square', 1200, 600, 0.08, 0.1); noise(0.1, 0.2, 'highpass', 2000); },
    fire() { noise(0.5, 0.15, 'bandpass', 400, 900, 0.7); },
    blade() { noise(0.22, 0.07, 'bandpass', 2000, 600, 6); },
    door() { noise(1.2, 0.2, 'lowpass', 220, 90); },
    bell() { [0, 7, 12, 19].forEach((n, i) => setTimeout(() => { tone('sine', NOTE(n + 12), 0, 3, 0.18); tone('sine', NOTE(n + 24) * 1.01, 0, 2, 0.06); }, i * 160)); },
    select() { if (ac) pluck(NOTE(12), ac.currentTime, 0.5); },
    jingle() { if (!ac) return; const t = ac.currentTime; [0, 3, 5, 7, 10, 12].forEach((n, i) => pluck(NOTE(n), t + i * 0.12, 0.6)); },
    deathTune() { if (!ac) return; const t = ac.currentTime; [7, 5, 3, 2, 0, -5].forEach((n, i) => pluck(NOTE(n - 12) * 2, t + i * 0.22, 0.6)); },
    correct() { if (!ac) return; const t = ac.currentTime; [7, 12, 16].forEach((n, i) => pluck(NOTE(n), t + i * 0.08, 0.6)); },
    wrong() { tone('triangle', 220, 160, 0.35, 0.15); tone('triangle', 233, 150, 0.35, 0.1); },
    victory() { if (!ac) return; const t = ac.currentTime; [0, 4, 7, 12, 7, 12, 16, 19].forEach((n, i) => pluck(NOTE(n), t + i * 0.15, 0.6)); }
  };

  // Небольшая мелодия в ладу, близком к казахским кюям: ритм «тақ-тұқ» с бурдоном.
  const MEL = [0, 3, 5, 7, 5, 3, 5, 0, 0, 3, 5, 10, 7, 5, 3, 5,
    7, 10, 12, 10, 7, 5, 7, 3, 5, 3, 0, -2, 0, 3, 0, null];
  function musicTick() {
    if (!ac || !musicOn) return;
    const t = ac.currentTime + 0.05;
    const n = MEL[musicStep % MEL.length];
    if (n !== null) pluck(NOTE(n), t, 0.55, musicGain);
    if (musicStep % 2 === 0) pluck(NOTE(-12), t, 0.35, musicGain); // бурдон на нижней струне
    if (musicStep % 4 === 3) pluck(NOTE(-5), t + 0.09, 0.25, musicGain);
    musicStep++;
  }
  function startMusic() {
    if (!ac || musicOn) return; musicOn = true; musicStep = 0;
    musicTimer = setInterval(musicTick, 210);
  }
  function stopMusic() { musicOn = false; if (musicTimer) clearInterval(musicTimer); musicTimer = null; }

  return {
    init, setEnabled, startMusic, stopMusic,
    play(name) { if (!ac || !enabled) return; try { sfx[name] && sfx[name](); } catch (e) { /* звук не критичен */ } }
  };
})();
