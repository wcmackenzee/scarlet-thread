// Checks the dictionary entries in Japanese: nothing left in English, and nothing lost on the way.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { read } from '../scripts/lib/built.mjs';
import { ENTRY_FILE, faulty, japaneseEntries, phrase, readPhrases, reference, translator } from '../scripts/lib/entries.mjs';

const phrases = readPhrases(fileURLToPath(new URL(`../${ENTRY_FILE}`, import.meta.url)));
const entries = readdirSync(new URL('../public/data/lexicon', import.meta.url)).flatMap((f) => Object.entries(read(`lexicon/${f}`)));
const done = entries.filter(([, e]) => e.senses[0].ja !== undefined);
const of = (id) => entries.find(([x]) => x === id)[1].senses;
const numbers = (s) => (s.replace(/(\d)\.(\d)/g, '$1:$2').match(/\d+:\d+/g) ?? []).sort().join(); // chapter and verse

test('an entry is in Japanese whole or not at all', () => {
  assert.ok(done.length > 400);
  for (const [id, { senses }] of entries) assert.equal(new Set(senses.map((s) => s.ja === undefined)).size, 1, id);
  for (const [id, { senses }] of done) for (const s of senses) {
    assert.equal(!s.ja, !s.text.replace(/^(§\s*)?(:.*)?$/gm, '').trim(), id);
    if (senses.length > 1) assert.match(s.head, /[\u3040-\u30ff\u4e00-\u9fff]/, id);
  }
});
test('no English is left in the Japanese Hebrew entries', () => {
  const kept = /\b(?:(?:NIV|KJV)： ?[A-Z][a-z]+|[HG]\d{4}[A-Za-z]?|KJV|NIV|TWOT|BDB|CLBL|[a-z]\)|\d+[a-z]\d*[a-z]?\d*|coccus|ilicis|el|yon|elohim|berith|Oshea|Hammelech)\b/g;
  for (const [id, { senses }] of done) if (id[0] === 'H') for (const s of senses) assert.doesNotMatch(s.ja.replace(kept, ''), /[A-Za-z]{3}/, id);
});
test('a language, Christians and Doric are not taken for a people or a town', () => {
  for (const [id, { senses }] of done) for (const s of senses) assert.doesNotMatch(s.ja, /(?:びと|人)語|クリスチャン(?:びと|の人)|ドル\. /, id);
});
test('no name in an entry has the ending for a people twice', () => {
  for (const [id, { senses }] of done) for (const s of senses) assert.doesNotMatch(s.ja, /びと(?:びと|人(?!々)|の人(?!々))|人びと/, id);
});
test('every phrase keeps its references, names and source words', () => {
  for (const [key, ja] of phrases) assert.equal(faulty(key.replace(/^[HG]\d{4}:/, ''), ja), '', key);
  assert.notEqual(faulty('of men, {1}; {2}', '人について、{1}'), ''); assert.notEqual(faulty('of men, {1}', '人について、{1}、{1}'), ''); assert.notEqual(faulty('love', ''), '');
  // The verse numbers of a whole entry, as they come out.
  for (const id of ['G0026', 'G2316', 'G3056', 'G5485', 'G3551']) assert.equal(numbers(of(id)[0].ja), numbers(of(id)[0].text), id);
});
test('references are written the Japanese way', () => {
  assert.equal(reference('Exo.4.14; 5.1'), '出 4:14; 5:1');
  assert.equal(reference('1Ki.2.3'), '王上 2:3'); assert.equal(reference('1Ki.2.3', true), '王国一 2:3'); // Samuel, in the Septuagint
  assert.deepEqual(phrase('of God, Jhn.3.16; with ἐν').tokens.map((t) => t.kind), ['refs', 'words']);
});
test('a phrase no entry has is reported, and one word can have its own', () => {
  const word = (id) => ({ id, lemma: '', gloss: 'x', ja: '', count: 1, senses: [{ gloss: 'x', text: '1) make' }] });
  const { said, missing, stale } = japaneseEntries([word('H0001'), word('H0002')], () => '', new Map([['make', '作る'], ['H0002:make', '〜にする'], ['unused', '不要']]));
  assert.deepEqual(said.map((s) => s[0][1]), ['1) 作る', '1) 〜にする']); assert.deepEqual(missing, []); assert.deepEqual(stale, ['unused']);
  assert.deepEqual(japaneseEntries([word('H0001')], () => '', new Map()).missing.map((m) => m.key), ['make']);
});
test('grammar notes, works cited, authors and names go by rule', () => {
  const t = translator(new Map([['to go in, enter', '入る'], ['father of {A}', '{A}の父'], ['to toil', '労する']]), () => '', (name) => ({ Harim: 'ハリム' })[name] ?? '');
  const greek = (text) => t.entry(text, { greek: true }); const hebrew = (text) => t.entry(text);
  assert.equal(greek('to go in, enter: with accusative of person(s), Mat.5:1, al.; before εἰς, Mrk.1:2 (cf. MM, VGT, see word)').ja, '入る：人の対格とともに、マタイ 5:1ほか；εἰςの前で、マルコ 1:2（MM, VGT の該当項を参照）');
  assert.equal(greek('[in LXX chiefly for בּוֹא, also for יָצָא hi., etc. ;]').ja, '［七十人訳ではおもにבּוֹאの訳語。יָצָא（ヒフィル）などの訳語でもある］');
  assert.equal(greek('(κόπος, to toil)').ja, '（κόπος「労する」）'); assert.equal(greek('Hom., Plat., al.').ja, 'ホメロス、プラトンほか。');
  assert.equal(hebrew('the father of Harim (fig.)').ja, 'ハリムの父（比喩）');
  // A people's name brings its own ending, a place takes the phrase's: アッスリヤびと, never アッスリヤびとびと.
  const chief = translator(new Map([['chief of the {A}', '{A}びとのかしら'], ['man of {A}', '{A}の人']]), () => '', (name) => ({ Harim: 'ハリム' })[name] ?? '');
  assert.equal(chief.entry('chief of the Harim').ja, 'ハリムびとのかしら'); assert.equal(chief.entry('chief of the Assyrians').ja, 'アッスリヤびとのかしら');
  assert.equal(chief.entry('man of Harim').ja, 'ハリムの人'); assert.equal(chief.entry('man of Levites').ja, 'レビびと');
  assert.deepEqual(greek('to go out: with dative, Mat.5:1').missing, ['to go out']); assert.deepEqual(hebrew('son of Harim').missing, ['son of {A}']);
});
