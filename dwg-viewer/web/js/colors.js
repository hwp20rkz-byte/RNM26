// Палитра AutoCAD Color Index (ACI) и работа с цветом.
// Индексы 10–249 строятся по правилу AutoCAD: 24 тона по 15°, по 10 оттенков
// (5 уровней яркости × насыщенный/разбавленный). Совпадает с таблицей AutoCAD.

const FIXED = {
  1: 0xff0000, 2: 0xffff00, 3: 0x00ff00, 4: 0x00ffff, 5: 0x0000ff,
  6: 0xff00ff, 7: 0xffffff, 8: 0x414141, 9: 0x808080,
  250: 0x333333, 251: 0x505050, 252: 0x696969, 253: 0x828282, 254: 0xbebebe, 255: 0xffffff,
};

function hsv(h, s, v) {
  const c = v * s;
  const hp = (h / 60) % 6;
  const x = c * (1 - Math.abs((hp % 2) - 1));
  let r = 0, g = 0, b = 0;
  if (hp < 1) [r, g, b] = [c, x, 0];
  else if (hp < 2) [r, g, b] = [x, c, 0];
  else if (hp < 3) [r, g, b] = [0, c, x];
  else if (hp < 4) [r, g, b] = [0, x, c];
  else if (hp < 5) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  const m = v - c;
  const f = (t) => Math.floor((t + m) * 255 + 1e-9);
  return (f(r) << 16) | (f(g) << 8) | f(b);
}

export const ACI = new Array(256).fill(0);
(() => {
  const levels = [1, 0.8, 0.6, 0.5, 0.3];
  for (let i = 1; i < 256; i++) {
    if (FIXED[i] !== undefined) { ACI[i] = FIXED[i]; continue; }
    if (i >= 10 && i <= 249) {
      const k = i - 10;
      const hue = Math.floor(k / 10) * 15;
      const j = k % 10;
      ACI[i] = hsv(hue, j % 2 ? 0.5 : 1, levels[j >> 1]);
    }
  }
})();

/** Специальное значение: цвет переднего плана (ACI 7: белый на тёмном фоне, чёрный на светлом). */
export const FOREGROUND = -7;

/** Цвет примитива как число RGB либо FOREGROUND. */
export function aciToRgb(index) {
  if (index === 7 || index === 255) return FOREGROUND;
  if (index > 0 && index < 256) return ACI[index];
  return FOREGROUND;
}

export function rgbToCss(rgb) {
  return '#' + (rgb & 0xffffff).toString(16).padStart(6, '0');
}

export function luminance(rgb) {
  const ch = [(rgb >> 16) & 255, (rgb >> 8) & 255, rgb & 255].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}

export function contrastRatio(a, b) {
  const la = luminance(a), lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** Затемняет/осветляет цвет, пока контраст к фону не станет >= minRatio (режим «контраст» на белом фоне). */
export function ensureContrast(rgb, bg, minRatio = 2.2) {
  if (contrastRatio(rgb, bg) >= minRatio) return rgb;
  const darken = luminance(bg) > 0.4;
  let r = (rgb >> 16) & 255, g = (rgb >> 8) & 255, b = rgb & 255;
  for (let i = 0; i < 12; i++) {
    const k = darken ? 0.82 : 1.18;
    r = Math.min(255, Math.round(r * k + (darken ? 0 : 8)));
    g = Math.min(255, Math.round(g * k + (darken ? 0 : 8)));
    b = Math.min(255, Math.round(b * k + (darken ? 0 : 8)));
    const c = (r << 16) | (g << 8) | b;
    if (contrastRatio(c, bg) >= minRatio) return c;
  }
  return darken ? 0x202020 : 0xf0f0f0;
}

export function toGray(rgb) {
  const y = Math.round(0.299 * ((rgb >> 16) & 255) + 0.587 * ((rgb >> 8) & 255) + 0.114 * (rgb & 255));
  return (y << 16) | (y << 8) | y;
}
