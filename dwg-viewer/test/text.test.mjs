import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fontKind, decodeText, decodeMText, decodePercent } from '../web/js/text.js';

test('fontKind распознаёт псевдокириллические SHX', () => {
  assert.equal(fontKind('cyrillic.shx'), 'cyr-alpha');
  assert.equal(fontKind('CYRILTLC.SHX'), 'cyr-translit');
  assert.equal(fontKind('simplex.shx'), 'plain');
});

test('cyrillic.shx: латиница по алфавиту → кириллица', () => {
  assert.equal(decodeText('RSO`K VOH.B\\SOCOJ COE\\ (C1-S3-S4)', 'cyr-alpha'), 'СТОЯК ХОЗ.БЫТОВОЙ ВОДЫ (В1-Т3-Т4)');
});

test('коды %% (диаметр, градус, плюс-минус)', () => {
  assert.equal(decodePercent('%%c25'), 'Ø25');
  assert.equal(decodePercent('%%p0.00'), '±0.00');
  assert.equal(decodePercent('90%%d'), '90°');
});

test('MTEXT: абзацы и форматирование', () => {
  const lines = decodeMText('{\\fArial|b1;ПЛАН}\\PЭТАЖА');
  assert.deepEqual(lines, ['ПЛАН', 'ЭТАЖА']); // \P — новая строка, коды шрифта удалены
});
