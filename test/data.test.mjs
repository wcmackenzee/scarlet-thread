// Checks the generated web against facts that can be looked up in any concordance.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => JSON.parse(readFileSync(new URL(`../public/data/${p}`, import.meta.url)));
const words = read('words.json'); const books = read('books.json');
const bin = readFileSync(new URL('../public/data/graph.bin', import.meta.url));
const buf = bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength);
const [W, V, L, R] = new Uint32Array(buf, 0, 4);
let at = 16; const counts = new Uint32Array(buf, at, W); at += W * 4;
const xy = new Int16Array(buf, at, (W + V) * 2); at += xy.byteLength;
const per = new Uint16Array(buf, at, V); at += per.byteLength;
const links = new Uint16Array(buf, at, L); at += links.byteLength;
const rel = new Uint16Array(buf, at, R * 3);
const w = (id) => words.id.indexOf(id);
const verse = (book, c, v) => {
  let n = 0; for (const b of books) { if (b.id === book) return n + b.chapters.slice(0, c - 1).reduce((x, y) => x + y, 0) + v - 1; n += b.chapters.reduce((x, y) => x + y, 0); }
};
const wordsOf = (v) => { let a = 0; for (let i = 0; i < v; i++) a += per[i]; return [...links.subarray(a, a + per[v])]; };

test('every verse of the Bible is a node', () => {
  assert.equal(books.length, 66); assert.equal(books.flatMap((b) => b.chapters).length, 1189); assert.equal(V, 31102);
  assert.equal(at + rel.byteLength, bin.byteLength);
});
test('every verse has at least one source word, and every word at least one verse', () => {
  assert.equal([...per].filter((n) => !n).length, 0);
  assert.equal(new Set(links).size, W);
});
test('known verses hold their known words', () => {
  const gen = wordsOf(verse('Gen', 1, 1));
  for (const id of ['H7225', 'H1254a', 'H0430', 'H8064', 'H0776']) assert.ok(gen.includes(w(id)), id);
  const john = wordsOf(verse('John', 3, 16));
  for (const id of ['G0025', 'G2316', 'G2889', 'G3439', 'G4100', 'G2222']) assert.ok(john.includes(w(id)), id);
  assert.ok(wordsOf(verse('Ps', 23, 1)).includes(w('H3068')));
  assert.ok(wordsOf(verse('Rev', 22, 21)).includes(w('G5485')));
});
test('no Hebrew in the New Testament, no Greek in the Old', () => {
  const nt = verse('Matt', 1, 1); let i = 0;
  for (let v = 0; v < V; v++) for (let k = 0; k < per[v]; k++) assert.equal(words.id[links[i++]][0], v < nt ? 'H' : 'G');
});
test('word counts agree with published concordance figures', () => {
  assert.equal(counts[w('G0026')], 116); // ἀγάπη
  const lord = counts[w('H3068')]; assert.ok(lord > 6400 && lord < 6900, `YHWH ${lord}`); // about 6,520–6,830 by edition
});
const joined = (a, b) => { for (let i = 0; i < rel.length; i += 3) if ((rel[i] === w(a) && rel[i + 1] === w(b)) || (rel[i] === w(b) && rel[i + 1] === w(a))) return true; return false; };
test('Greek and Hebrew counterparts are joined', () => {
  assert.ok(joined('G0026', 'H0160'), 'ἀγάπη – אַהֲבָה'); assert.ok(joined('G0025', 'H0157'), 'ἀγαπάω – אָהֵב'); assert.ok(joined('G0086', 'H7585'), 'ᾅδης – שְׁאוֹל'); assert.ok(joined('G0002', 'H0175'), 'Ἀαρών – אַהֲרֹן');
});
test('nodes do not sit on top of each other', () => {
  const seen = new Set(); for (let i = 0; i < xy.length; i += 2) seen.add(`${xy[i]},${xy[i + 1]}`);
  assert.ok(seen.size > (W + V) * 0.999, `${W + V - seen.size} share a place`);
});
for (const id of ['kjv', 'bsb', 'kougo', 'bungo']) test(`${id} fits the verse grid, with only known blanks`, () => {
  const blanks = [];
  for (const b of books) {
    const { text } = read(`text/${id}/${b.id}.json`);
    assert.deepEqual(text.map((c) => c.length), b.chapters, b.id);
    text.forEach((c, i) => c.forEach((t, j) => { if (!t) blanks.push(`${b.id}.${i + 1}.${j + 1}`); assert.doesNotMatch(t, /osisID|\\|undefined/); }));
  }
  assert.equal(blanks.length, { kjv: 0, bsb: 16, kougo: 0, bungo: 18 }[id], blanks.join(' '));
});
test('versions line up on well-known verses', () => {
  const t = (id, b, c, v) => read(`text/${id}/${b}.json`).text[c - 1][v - 1].replace(/\{([^|]+)\|[^}]+\}/g, '$1');
  assert.match(t('kjv', 'Ps', 23, 1), /The LORD is my shepherd/); assert.match(t('kougo', 'Ps', 23, 1), /主はわたしの牧者/);
  assert.match(t('kougo', 'Exod', 22, 3), /日がのぼって/); assert.match(t('kougo', '2Cor', 13, 14), /聖霊の交わり/);
  assert.match(t('bungo', '2Cor', 13, 14), /聖靈の交感/); assert.match(t('kougo', '3John', 1, 14), /平安/); assert.match(t('kougo', 'Rev', 13, 1), /海の砂の上に立った/);
});
test('counterparts are found however the lexicon words its note or spells the Hebrew', () => {
  for (const [greek, hebrew, why] of [
    ['G1242', 'H1285', 'covenant: "frequently in LXX"'], ['G0080', 'H0251', 'brother: "[In LXX (Hort …), for"'],
    ['G5204', 'H4325', 'water: listed under another form'], ['G4100', 'H0539', 'believe: a bare verb root'],
    ['G2098', 'H1309', 'gospel: an extra vowel letter'], ['G0079', 'H0269', 'sister: a misprint'],
    ['G2384', 'H3290', 'Jacob: only "(Heb. …)"'],
  ]) assert.ok(joined(greek, hebrew), why);
});
test('names are paired with names, not with words spelled alike', () => {
  assert.ok(!joined('G0451', 'H2583'), 'Anna is not "to camp"'); assert.ok(!joined('G2197', 'H2140'), 'Zechariah is not Zaccai');
});
