// Checks the generated web against facts that can be looked up in any concordance.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { read, readBook } from '../scripts/lib/built.mjs';
import { DEV_ONLY } from '../scripts/lib/texts.mjs';
import { wordRadius } from '../src/size.ts';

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
for (const id of ['kjv', 'bsb', 'freedom', 'bungo', 'kougo']) test(`${id} fits the verse grid, with only known blanks`, () => {
  const blanks = [];
  for (const b of books) {
    const { text } = readBook(id, b.id);
    assert.deepEqual(text.map((c) => c.length), b.chapters, b.id);
    text.forEach((c, i) => c.forEach((t, j) => { if (!t) blanks.push(`${b.id}.${i + 1}.${j + 1}`); assert.doesNotMatch(t, /osisID|\\|undefined/); }));
  }
  assert.equal(blanks.length, { kjv: 0, bsb: 16, freedom: 4, bungo: 18, kougo: 0 }[id], blanks.join(' '));
});
test('versions for development only are kept apart from the site', () => {
  for (const id of DEV_ONLY) assert.ok(!existsSync(new URL(`../public/data/text/${id}`, import.meta.url)), id);
  assert.ok(DEV_ONLY.includes('kougo'));
});
test('versions line up on well-known verses', () => {
  const t = (id, b, c, v) => readBook(id, b).text[c - 1][v - 1].replace(/\{([^|]+)\|[^}]+\}/g, '$1');
  assert.match(t('kjv', 'Ps', 23, 1), /The LORD is my shepherd/); assert.match(t('kougo', 'Ps', 23, 1), /主はわたしの牧者/);
  assert.match(t('kougo', 'Exod', 22, 3), /日がのぼって/); assert.match(t('kougo', '2Cor', 13, 14), /聖霊の交わり/);
  assert.match(t('freedom', 'Ps', 23, 1), /主は私の羊飼い/); assert.match(t('freedom', 'Rom', 16, 27), /唯一の知恵ある神/); assert.match(t('freedom', '2Cor', 13, 14), /聖霊の交わり/);
  assert.match(t('freedom', 'Rev', 13, 1), /海辺の砂の上に立った/); assert.match(t('freedom', 'Mal', 4, 5), /エリヤ/); assert.match(t('freedom', 'Joel', 2, 28), /霊を/);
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

// ---- the map ----
const map = read('map.json');
const spot = (id) => { const i = w(id); assert.ok(i >= 0, id); return [xy[2 * i] / 16, xy[2 * i + 1] / 16]; };
const place = (en) => { const n = map.names.find((x) => x.en === en); assert.ok(n, en); return [n.x, n.y]; };
const apart = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const radius = (i) => wordRadius(new Set(versesOf[i]).size, +words.role[i]);
const versesOf = Array.from({ length: W }, () => []); { let k = 0; for (let v = 0; v < V; v++) for (let j = 0; j < per[v]; j++) versesOf[links[k++]].push(v); }

test('words stand where they are used', () => { // the map is 1880 across; a name may be written up to 100 below its place
  for (const [id, where, what] of [
    ['H6547', 'Egypt', 'Pharaoh'], ['H4714', 'Egypt', 'Egypt'], ['H0894', 'Babylon', 'Babylon'], ['H0635', 'Susa', 'Esther'],
    ['H8659', 'Spain', 'Tarshish'], ['G1100', 'Corinth', 'tongue'], ['G4516', 'Rome', 'Rome'], ['H5210', 'Assyria', 'Nineveh'],
  ]) assert.ok(apart(spot(id), place(where)) < 110, `${what} is ${Math.round(apart(spot(id), place(where)))} from ${where}`);
});
test('Jerusalem is at the centre, among words, with the names of God round it', () => {
  assert.ok(apart(place('Jerusalem'), [0, 0]) < 5);
  for (const id of ['H3068', 'H0430', 'G2316', 'G2962', 'G2424', 'G5547']) { const d = apart(spot(id), [0, 0]); assert.ok(d > 100 && d < 150, `${id} ${d}`); }
  const near = [...Array(W).keys()].filter((i) => apart([xy[2 * i] / 16, xy[2 * i + 1] / 16], [0, 0]) < 130).length;
  assert.ok(near > 200, `only ${near} words close to Jerusalem`);
});
test('Greek thins out southwards and Hebrew northwards, with no gap between', () => {
  const part = (from, to) => { const mine = [...Array(W).keys()].filter((i) => { const [x, y] = [xy[2 * i] / 16, xy[2 * i + 1] / 16]; return Math.abs(x) < 200 && y >= from && y < to; }); assert.ok(mine.length > 150, `${from}`); return mine.filter((i) => words.id[i][0] === 'G').length / mine.length; };
  const [north, middle, south] = [part(-400, -230), part(-230, 0), part(100, 300)];
  assert.ok(north > middle && middle > south && north > 0.5 && south < 0.2, [north, middle, south].map((x) => x.toFixed(2)).join(' '));
});
test('ordinary words stand on land, inside the ring, and none overlap', () => {
  const inside = (x, y) => { let hit = false; for (const l of map.coast) for (let i = 0, j = l.length - 2; i < l.length; j = i, i += 2) if ((l[i + 1] > y) !== (l[j + 1] > y) && x < ((l[j] - l[i]) * (y - l[i + 1])) / (l[j + 1] - l[i + 1]) + l[i]) hit = !hit; return hit; };
  let wet = 0; let touching = 0; const cells = new Map(); const mine = [...Array(W).keys()].filter((i) => words.role[i] === '0');
  for (const i of mine) {
    const x = xy[2 * i] / 16; const y = xy[2 * i + 1] / 16; const r = radius(i); assert.ok(Math.hypot(x, y) < 940, words.id[i]);
    if (i % 7 === 0 && !inside(x, y) && !map.coast.some((l) => { for (let k = 0; k < l.length; k += 2) if (Math.hypot(l[k] - x, l[k + 1] - y) < 1.5) return true; return false; })) wet++;
    const cx = Math.floor(x / 20); const cy = Math.floor(y / 20);
    for (let a = cx - 1; a <= cx + 1; a++) for (let b = cy - 1; b <= cy + 1; b++) for (const p of cells.get(`${a},${b}`) ?? []) if (Math.hypot(p.x - x, p.y - y) < p.r + r) touching++;
    const k = `${cx},${cy}`; cells.set(k, [...(cells.get(k) ?? []), { x, y, r }]);
  }
  assert.equal(touching, 0); assert.equal(wet, 0, `${wet} words at sea`); // the drawn coast is smoothed, by about a unit
});
test('every land and part of the Bible is named in both languages, on the map', () => {
  for (const n of map.names) assert.ok(n.en && /^[ァ-ヶー]+$/.test(n.ja) && Math.hypot(n.x, n.y) < 940, n.en);
  assert.equal(map.sections.length, 8); assert.ok(map.sections.every((s) => s.en && s.ja && s.angles[0] <= s.angles[1]));
});
