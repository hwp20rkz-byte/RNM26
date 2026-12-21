import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const C = require('../web/calc.js');

// Примеры с правилами транспозиции (каждая пара проверяется в обе стороны).
const PAIRS = [
  [{ sph: 2, cyl: 1, axis: 90 }, { sph: 3, cyl: -1, axis: 180 }],
  [{ sph: -2, cyl: 1, axis: 90 }, { sph: -1, cyl: -1, axis: 180 }],
  [{ sph: -1.5, cyl: 4, axis: 180 }, { sph: 2.5, cyl: -4, axis: 90 }],
  [{ sph: -2.75, cyl: 2.75, axis: 135 }, { sph: 0, cyl: -2.75, axis: 45 }],
  [{ sph: 6, cyl: -0.25, axis: 5 }, { sph: 5.75, cyl: 0.25, axis: 95 }],
  [{ sph: 3.5, cyl: 3.5, axis: 100 }, { sph: 7, cyl: -3.5, axis: 10 }],
  [{ sph: 0, cyl: 3.75, axis: 180 }, { sph: 3.75, cyl: -3.75, axis: 90 }],
  [{ sph: 4, cyl: -2, axis: 130 }, { sph: 2, cyl: 2, axis: 40 }],
  [{ sph: -3, cyl: -1, axis: 45 }, { sph: -4, cyl: 1, axis: 135 }],
];

for (const [a, b] of PAIRS) {
  test(`транспозиция ${C.fmtRx({ ...a, spherical: false })} ⇄ ${C.fmtRx({ ...b, spherical: false })}`, () => {
    const t1 = C.transpose(a);
    assert.deepEqual([t1.sph, t1.cyl, t1.axis], [b.sph, b.cyl, b.axis]);
    const t2 = C.transpose(b);
    assert.deepEqual([t2.sph, t2.cyl, t2.axis], [a.sph, a.cyl, a.axis]);
  });
}

test('двойная транспозиция возвращает исходный рецепт на всей сетке', () => {
  for (let s = -10; s <= 10; s += 0.25) {
    for (let c = -6; c <= 6; c += 0.25) {
      if (Math.abs(c) < 1e-9) continue;
      for (let ax = 1; ax <= 180; ax += 7) {
        const back = C.transpose(C.transpose({ sph: s, cyl: c, axis: ax }));
        assert.equal(back.sph, Math.round(s * 100) / 100 || 0);
        assert.equal(back.cyl, Math.round(c * 100) / 100 || 0);
        assert.equal(back.axis, ax);
      }
    }
  }
});

test('ось 0° эквивалентна 180°', () => {
  assert.equal(C.normAxis(0), 180);
  assert.equal(C.transpose({ sph: 1, cyl: 1, axis: 0 }).axis, 90);
  assert.equal(C.perpAxis(90), 180);
  assert.equal(C.perpAxis(91), 1);
});

test('без цилиндра транспозиция не меняет сферу', () => {
  const t = C.transpose({ sph: -2.5, cyl: 0, axis: NaN });
  assert.equal(t.spherical, true);
  assert.equal(t.sph, -2.5);
});

test('крест сил и сфероэквивалент', () => {
  const m = C.meridians({ sph: -3, cyl: -1, axis: 45 });
  assert.deepEqual(m, [{ axis: 45, power: -3 }, { axis: 135, power: -4 }]);
  assert.equal(C.sphericalEquivalent({ sph: -3, cyl: -1, axis: 45 }), -3.5);
});

test('валидация рецепта', () => {
  assert.ok(C.validateRx({ sph: 31, cyl: 0, axis: 0 }).sph);
  assert.ok(C.validateRx({ sph: 0, cyl: -1, axis: NaN }).axis);
  assert.ok(C.validateRx({ sph: 0, cyl: -1, axis: 181 }).axis);
  assert.ok(C.validateRx({ sph: 0, cyl: -1, axis: 12.5 }).axis);
  assert.deepEqual(C.validateRx({ sph: 0, cyl: 0, axis: NaN }), {});
});

test('разбор ввода', () => {
  assert.equal(C.parseNum('-1,25'), -1.25);
  assert.equal(C.parseNum('\u22122.5'), -2.5);
  assert.equal(C.parseNum('+3'), 3);
  assert.ok(Number.isNaN(C.parseNum('abc')));
  assert.ok(Number.isNaN(C.parseNum('')));
  assert.ok(Number.isNaN(C.parseNum('1..2')));
});

test('форматирование диоптрий', () => {
  assert.equal(C.fmtD(2), '+2,00');
  assert.equal(C.fmtD(-0.25), '\u22120,25');
  assert.equal(C.fmtD(0), '0,00');
  assert.equal(C.fmtD(-0.0001), '0,00');
});

test('диаметр: 54 / 16 / PD 64, запас 2 мм', () => {
  const r = C.lensDiameter({ ed: 54, dbl: 16, pdMode: 'bino', pd: 64, allowance: 2 });
  assert.equal(r.ok, true);
  assert.equal(r.framePd, 70);
  assert.equal(r.right.decentration, 3);
  assert.equal(r.right.direction, 'in');
  assert.equal(r.minDiameter, 62); // 2·54 + 16 − 64 + 2
  assert.equal(r.right.blank, 65);
});

test('диаметр: 53 / 17 / PD 63 без запаса совпадает с 2A + DBL − PD', () => {
  const r = C.lensDiameter({ ed: 53, dbl: 17, pdMode: 'bino', pd: 63, allowance: 0 });
  assert.equal(r.minDiameter, 2 * 53 + 17 - 63);
  assert.equal(r.right.blank, 60);
});

test('диаметр: моно-PD даёт разные значения для глаз', () => {
  const r = C.lensDiameter({ ed: 52, dbl: 18, pdMode: 'mono', pdR: 31, pdL: 33, allowance: 2 });
  assert.equal(r.right.decentration, 4);
  assert.equal(r.left.decentration, 2);
  assert.equal(r.right.minDiameter, 62);
  assert.equal(r.left.minDiameter, 58);
  assert.equal(r.minDiameter, 62);
});

test('диаметр: PD шире оправы — децентрация наружу', () => {
  const r = C.lensDiameter({ ed: 48, dbl: 16, pdMode: 'bino', pd: 70, allowance: 2 });
  assert.equal(r.right.decentration, -3);
  assert.equal(r.right.direction, 'out');
  assert.equal(r.minDiameter, 56);
});

test('диаметр: предупреждения и ошибки', () => {
  const big = C.lensDiameter({ ed: 62, dbl: 22, pdMode: 'bino', pd: 56, allowance: 2 });
  assert.equal(big.right.blank, null);
  assert.ok(big.warnings.length >= 1);
  const bad = C.lensDiameter({ ed: 0, dbl: 0, pdMode: 'bino', pd: 0, allowance: 2 });
  assert.equal(bad.ok, false);
  assert.ok(bad.errors.ed && bad.errors.dbl && bad.errors.pd);
});
