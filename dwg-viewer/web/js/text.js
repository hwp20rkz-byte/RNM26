// Декодирование текста AutoCAD: управляющие коды MTEXT, %%-коды,
// и эмуляция кириллических SHX-шрифтов, в которых русские буквы набраны латиницей.

// cyrillic.shx: «алфавитная» раскладка — A..` (0x41..0x60) соответствуют А..Я.
const CYR_ALPHA_UPPER = 'АБВГДЕЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ';
const CYR_ALPHA_LOWER = 'абвгдежзийклмнопрстуфхцчшщъыьэ'; // a..~ (0x61..0x7E)

// cyriltlc.shx: транслитерационная раскладка. Пары подтверждены по чертежам
// (ЧЕРТИЛ = CERTIL, МАСШТАБ = MASWTAB, ЭТАЖА = _TAXA, ДЛЯ = DL`, СИСТЕМЫ = SISTEM\).
const CYR_TRANSLIT = {
  A: 'А', B: 'Б', C: 'Ч', D: 'Д', E: 'Е', F: 'Ф', G: 'Г', H: 'Х', I: 'И', K: 'К', L: 'Л',
  M: 'М', N: 'Н', O: 'О', P: 'П', R: 'Р', S: 'С', T: 'Т', U: 'У', V: 'В', W: 'Ш', X: 'Ж',
  Y: 'Й', Z: 'З', '\\': 'Ы', _: 'Э', '`': 'Я',
};

// Обратное отображение cp1254 (турецкая кодовая страница, которой LibreDWG декодирует такие
// чертежи) в байты — чтобы перечитать текст «русских» SHX/TTF-шрифтов как cp1251.
const CP1254_SPECIAL = { 'Ğ': 0xd0, 'İ': 0xdd, 'Ş': 0xde, 'ğ': 0xf0, 'ı': 0xfd, 'ş': 0xfe };

export function fontKind(fontFile) {
  const f = String(fontFile || '').toLowerCase().replace(/\.shx$/, '');
  if (f === 'cyrillic' || f === 'cyrillic_ii') return 'cyr-alpha';
  if (f === 'cyriltlc') return 'cyr-translit';
  if (/russian|simplecs|cyr/.test(f)) return 'cp1251';
  return 'plain';
}

export function remapShx(text, kind) {
  if (kind === 'cyr-alpha') {
    let out = '';
    for (const ch of text) {
      const c = ch.charCodeAt(0);
      if (c >= 0x41 && c <= 0x60) out += CYR_ALPHA_UPPER[c - 0x41];
      else if (c >= 0x61 && c <= 0x7e) out += CYR_ALPHA_LOWER[c - 0x61];
      else out += ch;
    }
    return out;
  }
  if (kind === 'cyr-translit') {
    let out = '';
    for (const ch of text) {
      const up = ch.toUpperCase();
      const m = CYR_TRANSLIT[up] ?? CYR_TRANSLIT[ch];
      if (m) out += ch !== up && /[a-z]/.test(ch) ? m.toLowerCase() : m;
      else out += ch;
    }
    return out;
  }
  if (kind === 'cp1251') {
    let out = '';
    for (const ch of text) {
      let b = CP1254_SPECIAL[ch];
      const c = ch.charCodeAt(0);
      if (b === undefined && c >= 0xc0 && c <= 0xff) b = c;
      if (b !== undefined) out += String.fromCharCode(0x410 + (b - 0xc0));
      else if (c === 0xa8) out += 'Ё';
      else if (c === 0xb8) out += 'ё';
      else out += ch;
    }
    return out;
  }
  return text;
}

/** %%c, %%d, %%p, %%nnn и подчёркивания. */
export function decodePercent(s) {
  return s
    .replace(/%%(\d{3})/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/%%[cC]/g, 'Ø')
    .replace(/%%[dD]/g, '°')
    .replace(/%%[pP]/g, '±')
    .replace(/%%[uUoOkK]/g, '')
    .replace(/%%%/g, '%');
}

/**
 * Разбор MTEXT в массив строк без форматирования.
 * Поддерживает \P, \~, \\, \{ \}, \U+XXXX, \S (дроби), игнорирует \f \H \W \Q \T \A \C \L \O \K.
 */
export function parseMText(raw) {
  const s = String(raw ?? '');
  const lines = [''];
  let i = 0;
  const push = (t) => { lines[lines.length - 1] += t; };
  while (i < s.length) {
    const ch = s[i];
    if (ch === '\\') {
      const n = s[i + 1];
      if (n === undefined) { i++; continue; }
      if (n === 'P' || n === 'n') { lines.push(''); i += 2; continue; }
      if (n === '~') { push(' '); i += 2; continue; }
      if (n === '\\' || n === '{' || n === '}') { push(n); i += 2; continue; }
      if (n === 'U' && s[i + 2] === '+') {
        const hex = s.slice(i + 3, i + 7);
        if (/^[0-9a-fA-F]{4}$/.test(hex)) { push(String.fromCharCode(parseInt(hex, 16))); i += 7; continue; }
      }
      if (n === 'S') {
        const end = s.indexOf(';', i);
        const body = end > 0 ? s.slice(i + 2, end) : '';
        push(body.replace(/[#^]/g, '/'));
        i = end > 0 ? end + 1 : s.length;
        continue;
      }
      if ('LlOoKk'.includes(n)) { i += 2; continue; }
      if ('fFHWQTACcpa'.includes(n) || /[A-Za-z]/.test(n)) {
        const end = s.indexOf(';', i);
        i = end > 0 ? end + 1 : i + 2;
        continue;
      }
      push(n); i += 2; continue;
    }
    if (ch === '{' || ch === '}') { i++; continue; }
    if (ch === '\n') { lines.push(''); i++; continue; }
    push(ch); i++;
  }
  return lines.map((l) => decodePercent(l));
}

/** TEXT/ATTRIB: однострочный текст без кодов MTEXT (обратная косая черта — обычный символ). */
export function decodeText(raw, kind = 'plain') {
  return remapShx(decodePercent(String(raw ?? '')), kind);
}

export function decodeMText(raw, kind = 'plain') {
  return parseMText(raw).map((l) => remapShx(l, kind));
}

/** Имя CSS-шрифта для стиля текста. */
export function cssFontFor(fontFile) {
  const f = String(fontFile || '').toLowerCase();
  if (/arialbd|bold/.test(f)) return { family: 'DwgSans', weight: 700 };
  return { family: 'DwgSans', weight: 400 };
}
