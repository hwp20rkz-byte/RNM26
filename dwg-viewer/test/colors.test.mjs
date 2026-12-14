import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aciToRgb, contrastRatio, ensureContrast, rgbToCss } from '../web/js/colors.js';

test('ACI: основные цвета', () => {
  assert.equal(aciToRgb(1), 0xff0000);
  assert.equal(aciToRgb(5), 0x0000ff);
  assert.equal(rgbToCss(0x00ff00), '#00ff00');
});

test('контраст тёмного синего на тёмном фоне повышается', () => {
  const bg = 0x212830;
  const fixed = ensureContrast(0x0000ff, bg, 1.6);
  assert.ok(contrastRatio(fixed, bg) >= 1.6 - 1e-6);
});
