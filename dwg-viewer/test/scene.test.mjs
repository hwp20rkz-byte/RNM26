import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SceneBuilder, sceneExtents, K_LINE, K_TEXT, primLength } from '../web/js/scene.js';
import { makeDb } from './fixtures.mjs';

test('строит примитивы модели и габариты', () => {
  const b = new SceneBuilder(makeDb());
  const prims = b.buildModel();
  const lines = prims.filter((p) => p.k === K_LINE);
  assert.ok(lines.length >= 6);
  assert.equal(primLength(lines[0]), 10000);
  const t = prims.find((p) => p.k === K_TEXT);
  assert.equal(t.str, 'Ø32');
  const ext = sceneExtents(prims, false);
  assert.ok(ext[0] <= 0 && ext[2] >= 20000);
});

test('цвет по слою (ByLayer) берётся из таблицы слоёв', () => {
  const b = new SceneBuilder(makeDb());
  const p = b.buildModel().find((x) => x.layer === 'MEK_SOGUKSU');
  assert.equal(p.color, b.layers.get('MEK_SOGUKSU').color);
});
