// Проверка проходимости уровней: строит граф перемещений по клеткам и ищет
// путь от старта к мечу / плите выхода / выходу. Запуск: node tools/validate-levels.js
'use strict';
const path = require('path');
global.window = {};
require(path.join(__dirname, '..', 'www', 'levels.js'));
const LEVELS = global.window.AQ_LEVELS;

const FLOOR = new Set('_TW|^~prGPEhHxsbf@gKdwQvoYMFecCkilJnqUujXzmLNOBDVSAZI<>tya'.split(''));
const TASKS = { words: 'w', coins: 'o', fruit: 'M', cages: 'C', lanterns: 'l', guards: 'g', parrots: 'q', pearls: 'u', treasure: 'X', musicians: 'm', crystals: 'D', horses: 'S', stars: 'Z', merchants: 't', ghosts: 'y' };
let ok = true;

LEVELS.forEach((lv, li) => {
  const g = lv.rows.map((r) => r.split(''));
  const h = g.length, w = g[0].length;
  const errs = [];
  if (w % 12 || h % 3) errs.push(`size ${w}x${h} not a multiple of rooms`);
  g.forEach((r, i) => { if (r.length !== w) errs.push(`row ${i} has length ${r.length}, expected ${w}`); });
  // как в игре: пустота над стеной становится полом
  for (let r = 0; r < h - 1; r++) for (let c = 0; c < w; c++) if (g[r][c] === ' ' && g[r + 1][c] === '#') g[r][c] = '_';
  const cell = (r, c) => (r < 0 || c < 0 || c >= w ? '#' : r >= h ? ' ' : g[r][c]);
  const st = (r, c) => r >= 0 && r < h && FLOOR.has(cell(r, c));
  const empty = (r, c) => cell(r, c) === ' ' || cell(r, c) === 'R'; // над водой можно перепрыгнуть
  const water = (r, c) => cell(r, c) === 'R';
  const key = (r, c) => r * 1000 + c;
  let start, exit, sword, plate; const scrolls = [], items = [];
  for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) {
    const ch = g[r][c];
    if (ch === '@') start = [r, c];
    if (ch === 'E') exit = [r, c];
    if (ch === 's') sword = [r, c];
    if (ch === 'P') plate = [r, c];
    if (ch === 'w') scrolls.push([r, c]);
    if ('oMFCklqujXmDSZty'.includes(ch)) items.push([r, c, ch]);
    // осыпающаяся плита, кристальный мост и облако не должны лежать прямо на кладке
    if ('~BI'.includes(ch) && r + 1 < h && g[r + 1][c] === '#') errs.push(`${ch} at ${r},${c} lies on masonry`);
    if (ch === 'A' && (r < 2 || g[r - 1][c] !== ' ' || g[r - 2][c] !== ' ')) errs.push(`updraft at ${r},${c} has no headroom`);
  }
  if (!start) errs.push('no start'); if (!exit) errs.push('no exit');
  function landFrom(r, c, extra) {
    // падение в колонке c начиная с ряда r (пустая клетка); возвращает ряд приземления
    let rr = r;
    while (rr < h && !st(rr, c)) { if (cell(rr, c) === '#' || water(rr, c)) return null; rr++; }
    if (rr >= h) return null;
    return rr;
  }
  function moves(r, c) {
    const out = [];
    for (const d of [-1, 1]) {
      const c1 = c + d;
      // восходящий поток: при движении в сторону d поднимает на два яруса, на клетку вперёд
      if (cell(r, c) === 'A' && cell(r - 1, c) === ' ' && cell(r - 2, c) === ' ' && cell(r - 1, c1) !== '#' && cell(r, c1) !== '#') {
        if (st(r - 2, c1) && cell(r - 2, c1) !== '#') { out.push([r - 2, c1]); continue; }
        if (st(r - 1, c1)) { out.push([r - 1, c1]); continue; }
      }
      // поток можно перепрыгнуть: с места через одну клетку или с разбега через две
      if (cell(r, c1) === 'A' && st(r, c - d)) {
        if (st(r, c + 2 * d) && cell(r, c + 2 * d) !== 'A') out.push([r, c + 2 * d]);
        else if (!st(r, c + 2 * d) && cell(r, c + 2 * d) !== '#' && st(r, c + 3 * d)) out.push([r, c + 3 * d]);
      }
      if (st(r, c1)) out.push([r, c1]);
      else if (empty(r, c1)) {
        const lr = landFrom(r, c1);
        if (lr !== null && lr - r <= 3) out.push([lr, c1]); // со свисанием: до 3 рядов
        if (empty(r, c + 2 * d) || st(r, c + 2 * d)) {
          if (st(r, c + 2 * d)) out.push([r, c + 2 * d]); // прыжок с места через 1 клетку
          else if (empty(r, c + 2 * d) && st(r, c + 3 * d) && st(r, c - d)) out.push([r, c + 3 * d]); // с разбега через 2
        }
      }
      // прыжок вверх на уступ
      if (cell(r - 1, c) === ' ' && st(r - 1, c1) && cell(r - 1, c1) !== '#') out.push([r - 1, c1]);
      // лист-батут: с разбега наверх, через клетку вперёд
      if (cell(r, c) === 'J' && cell(r - 1, c) === ' ' && !st(r - 1, c1) && cell(r - 1, c1) !== '#' && cell(r, c1) !== '#' && st(r - 1, c + 2 * d) && cell(r - 1, c + 2 * d) !== '#') out.push([r - 1, c + 2 * d]);
    }
    return out;
  }
  function reach(from) {
    const seen = new Map([[key(...from), from]]);
    const q = [from];
    while (q.length) {
      const [r, c] = q.shift();
      for (const m of moves(r, c)) { const k = key(...m); if (!seen.has(k)) { seen.set(k, m); q.push(m); } }
    }
    return seen;
  }
  if (start && exit) {
    const R = reach(start);
    const has = (p) => p && R.has(key(...p));
    if (!has(exit)) errs.push('exit unreachable from start');
    if (sword && !has(sword)) errs.push('sword unreachable');
    if (plate && !has(plate)) errs.push('exit plate unreachable');
    if (scrolls.length !== 8) errs.push(`${scrolls.length} word scrolls, expected 8`);
    scrolls.forEach((p) => { if (!has(p)) errs.push(`scroll ${p} unreachable`); });
    items.forEach((p) => { if (!has(p)) errs.push(`item ${p[2]} at ${p[0]},${p[1]} unreachable`); });
    const cnt = (ch) => items.filter((p) => p[2] === ch).length;
    if (!TASKS[lv.task]) errs.push(`unknown task ${lv.task}`);
    if (lv.task === 'fruit' && (cnt('M') < 1 || cnt('F') < cnt('M'))) errs.push('fruit task: need a fruit for every monkey');
    if (lv.task === 'cages' && (cnt('C') < 1 || cnt('k') < cnt('C'))) errs.push('cages task: need a key for every cage');
    if (lv.task === 'lanterns' && cnt('l') < 1) errs.push('lanterns task: no lanterns');
    if (lv.task === 'coins' && cnt('o') < 1) errs.push('coins task: no coins');
    if (lv.task === 'parrots' && cnt('q') < 1) errs.push('parrots task: no parrots');
    if (lv.task === 'musicians' && cnt('m') < 1) errs.push('musicians task: no musicians');
    for (const [t, ch] of [['crystals', 'D'], ['horses', 'S'], ['stars', 'Z'], ['merchants', 't'], ['ghosts', 'y']]) if (lv.task === t && cnt(ch) < 1) errs.push(`${t} task: none placed`);
    if (lv.task === 'pearls' && cnt('u') < 1) errs.push('pearls task: no pearls');
    if (lv.task === 'treasure' && (cnt('X') !== 1 || cnt('j') < 1)) errs.push('treasure task: need one chest and map pieces');
    if (plate && has(plate) && !reach(plate).has(key(...exit))) errs.push('exit unreachable after plate');
    // тупики: клетки, из которых выход больше недостижим
    const dead = [];
    for (const [k, p] of R) if (!reach(p).has(key(...exit))) dead.push(p.join(','));
    if (dead.length) console.log(`  level ${li + 1}: dead ends (no way back): ${dead.join(' ')}`);
    console.log(`level ${li + 1}: ${w}x${h}, reachable cells ${R.size}`);
  }
  if (errs.length) { ok = false; console.log(`LEVEL ${li + 1} ERRORS:\n  ` + errs.join('\n  ')); }
});
process.exit(ok ? 0 : 1);
