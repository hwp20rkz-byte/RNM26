import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SceneBuilder } from '../web/js/scene.js';
import { analyze } from '../web/js/analyzer/index.js';
import { parseDiameters, parseLoadUnits, maxLuForId, innerDiameter } from '../web/js/analyzer/knowledge.js';
import { makeDb } from './fixtures.mjs';

const run = (opts) => {
  const db = makeDb(opts);
  const builder = new SceneBuilder(db);
  return analyze({ db, builder, model: builder.buildModel() });
};

test('разбор подписей диаметров и нагрузок', () => {
  assert.deepEqual(parseDiameters('Ø25-Ø20-Ø15'), [25, 20, 15]);
  assert.deepEqual(parseDiameters('D11'), []); // марка двери, не диаметр
  assert.deepEqual(parseDiameters('DN50'), [50]);
  assert.deepEqual(parseLoadUnits('34-23,5'), { cold: 34, hot: 23.5 });
  assert.equal(parseLoadUnits('B339'), null);
});

test('пропускная способность растёт с диаметром', () => {
  const a = maxLuForId(innerDiameter(20, 'steel'));
  const b = maxLuForId(innerDiameter(32, 'steel'));
  assert.ok(b > a * 3);
});

test('недотяг трубы 60 мм находится', () => {
  const r = run({ gap: 60 });
  assert.ok(r.issues.some((i) => i.rule === 'gap'), r.issues.map((i) => i.rule).join(','));
});

test('сплошная труба без разрыва не даёт недотяга', () => {
  const r = run({ gap: 0 });
  assert.ok(!r.issues.some((i) => i.rule === 'gap'));
});

test('одинаковая марка на двух аппаратах — замечание', () => {
  const r = run({ tags: [['SF-02', 30000, 5000], ['SF-02', 33000, 5000]] });
  assert.ok(r.issues.some((i) => i.rule === 'tag-duplicate'), r.issues.map((i) => i.rule).join(','));
});

test('результат содержит заключение и нумерацию', () => {
  const r = run({});
  assert.ok(r.conclusion.verdict.length > 10);
  r.issues.forEach((is, i) => assert.equal(is.no, i + 1));
});
