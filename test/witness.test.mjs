// Checks the test that Japanese meanings go through: right ones pass, and wrong ones do not.
import test from 'node:test';
import assert from 'node:assert/strict';
import { checker, readBuilt } from '../scripts/lib/built.mjs';
import { partsOf, plainText, stems, withReadings } from '../scripts/lib/witness.mjs';

const built = readBuilt(); const { words, uses, versesOf } = built; const agrees = checker(built);
const check = (id, gloss) => agrees(gloss, words.id.indexOf(id));

test('text is compared without furigana and in modern characters', () => {
  assert.equal(plainText('{神|かみ}の國'), '神の国'); assert.equal(withReadings('{僕|しもべ}'), '僕\nしもべ');
});
test('a meaning is looked for by its kanji, without endings or notes', () => {
  assert.deepEqual(stems('起こす・立てる'), [['起'], ['立']]);
  assert.deepEqual(stems('油を注ぐ者'), [['油', '注']]);
  assert.deepEqual(stems('その（冠詞）'), []);
});
test('right meanings agree with the Japanese Bibles', () => {
  for (const [id, gloss] of [['H2091', '金'], ['H3701', '銀'], ['G0026', '愛'], ['G4102', '信仰'], ['H4325', '水'], ['H3899', 'パン']]) assert.equal(check(id, gloss), 'yes', `${id} ${gloss}`);
});
test('the meaning of a word that is often beside it does not', () => {
  for (const [id, gloss] of [['H2091', '銀'], ['H8064', '地'], ['H1818', '肉'], ['G4102', '愛'], ['H4325', 'パン'], ['H3899', '水'], ['G0026', '信仰']]) assert.notEqual(check(id, gloss), 'yes', `${id} ${gloss}`);
});
test('meanings dealt out to the wrong words almost never agree', () => {
  const drafts = words.id.flatMap((_, w) => (words.role[w] === '0' && '245'.includes(words.jaSource[w]) ? [w] : []));
  const wrong = drafts.filter((w, i) => agrees(words.ja[drafts[(i + 997) % drafts.length]], w) === 'yes').length;
  assert.ok(wrong / drafts.length < 0.015, `${wrong} of ${drafts.length}`);
  // Rarer words are too seldom used to confirm this often.
  const common = drafts.filter((w) => versesOf[w].length >= 30); const right = common.filter((w) => words.jaSource[w] !== '2').length;
  assert.ok(right / common.length > 0.93, `${right} of ${common.length}`);
});
test('the site names exactly the parts that agree', () => {
  words.id.forEach((id, w) => {
    if (!'245'.includes(words.jaSource[w])) return;
    const parts = agrees.parts(words.ja[w], w).flatMap((r, i) => (r === 'yes' ? [i] : [])); const all = partsOf(words.ja[w]).length;
    assert.equal(words.jaSource[w], !parts.length ? '2' : parts.length < all ? '5' : '4', id); if (words.jaSource[w] === '5') assert.deepEqual(words.jaParts[w], parts, id);
  });
});
test('a wrong part is not carried by a right one', () => {
  const w = (id) => words.id.indexOf(id);
  assert.deepEqual(agrees.parts('金・銀', w('H2091')).map((r) => r === 'yes'), [true, false]); assert.deepEqual(agrees.parts('水・パン', w('H4325')).map((r) => r === 'yes'), [true, false]);
});
test('a rarer sense is found where the main one is not said', () => {
  const w = words.id.indexOf('G5154'); assert.notEqual(agrees('三度目', w), 'yes'); assert.deepEqual(agrees.parts('第三の・三度目', w), ['yes', 'yes']);
});
test('every word used 5 times or more has a Japanese meaning', () => {
  const missing = words.id.filter((_, w) => uses[w] >= 5 && !words.ja[w]);
  assert.deepEqual(missing, []);
});
