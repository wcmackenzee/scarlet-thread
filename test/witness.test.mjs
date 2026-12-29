// Checks the test that Japanese meanings go through: right ones pass, and wrong ones do not.
import test from 'node:test';
import assert from 'node:assert/strict';
import { checker, readBuilt } from '../scripts/lib/built.mjs';
import { plainText, stems, withReadings } from '../scripts/lib/witness.mjs';

const built = readBuilt(); const { words, uses } = built; const agrees = checker(built);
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
  const drafts = words.id.flatMap((_, w) => (words.role[w] === '0' && '24'.includes(words.jaSource[w]) ? [w] : []));
  const wrong = drafts.filter((w, i) => agrees(words.ja[drafts[(i + 997) % drafts.length]], w) === 'yes').length;
  assert.ok(wrong / drafts.length < 0.015, `${wrong} of ${drafts.length}`);
  const right = drafts.filter((w) => words.jaSource[w] === '4').length;
  assert.ok(right / drafts.length > 0.93, `${right} of ${drafts.length}`);
});
test('the site marks as agreeing only the drafts that do', () => {
  words.id.forEach((id, w) => { if ('24'.includes(words.jaSource[w])) assert.equal(words.jaSource[w] === '4', agrees(words.ja[w], w) === 'yes', id); });
});
test('every word used 20 times or more has a Japanese meaning', () => {
  const missing = words.id.filter((_, w) => uses[w] >= 20 && !words.ja[w]);
  assert.deepEqual(missing, []);
});
