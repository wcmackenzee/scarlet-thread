// Checks the generated web against facts that can be looked up in any concordance.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { read, readBook, readBuilt } from '../scripts/lib/built.mjs';
import { DEV_ONLY } from '../scripts/lib/texts.mjs';
import { readDrafts, readTable } from '../scripts/lib/glosses.mjs';
import { wordRadius } from '../src/size.ts';
import { several } from '../scripts/lib/phrases.mjs';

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
const joined = (a, b) => { const [x, y] = [w(a), w(b)]; for (let i = 0; i < rel.length; i += 3) if ((rel[i] === x && rel[i + 1] === y) || (rel[i] === y && rel[i + 1] === x)) return true; return false; };
test('Greek and Hebrew counterparts are joined', () => {
  assert.ok(joined('G0026', 'H0160'), 'ἀγάπη – אַהֲבָה'); assert.ok(joined('G0025', 'H0157'), 'ἀγαπάω – אָהֵב'); assert.ok(joined('G0086', 'H7585'), 'ᾅδης – שְׁאוֹל'); assert.ok(joined('G0002', 'H0175'), 'Ἀαρών – אַהֲרֹן');
});
test('nodes do not sit on top of each other', () => {
  const seen = new Set(); for (let i = 0; i < xy.length; i += 2) seen.add(`${xy[i]},${xy[i + 1]}`);
  assert.ok(seen.size > (W + V) * 0.999, `${W + V - seen.size} share a place`);
});
for (const id of ['kjv', 'bsb', 'fbv', 'freedom', 'bungo', 'kougo']) test(`${id} fits the verse grid, with only known blanks`, () => {
  const blanks = [];
  for (const b of books) {
    const { text } = readBook(id, b.id);
    assert.deepEqual(text.map((c) => c.length), b.chapters, b.id);
    text.forEach((c, i) => c.forEach((t, j) => { if (!t) blanks.push(`${b.id}.${i + 1}.${j + 1}`); assert.doesNotMatch(t, /osisID|\\|undefined/); }));
  }
  assert.equal(blanks.length, { kjv: 0, bsb: 16, fbv: 16, freedom: 4, bungo: 15, kougo: 0 }[id], blanks.join(' '));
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
const text = (id, b, c, v) => readBook(id, b).text[c - 1][v - 1].replace(/\{([^|]+)\|[^}]+\}/g, '$1');
test('the English texts are the publishers\', free of the slips found in other copies', () => {
  assert.match(text('kjv', 'Gen', 1, 1), /^In the beginning God created the heaven and the earth\.$/);
  assert.match(text('kjv', 'John', 21, 11), /an hundred and fifty and three/); assert.equal(text('kjv', 'Ezek', 17, 24).match(/have dried up the green tree/g).length, 1);
  assert.match(text('kjv', 'Col', 3, 17), /^And whatsoever/); assert.match(text('kjv', '1Cor', 4, 17), /every where in every church/); assert.match(text('kjv', 'Ps', 3, 1), /^<A Psalm of David/);
  assert.match(text('bsb', 'Num', 1, 32), /Ephraim/); assert.match(text('bsb', 'Num', 1, 33), /40,500/); assert.match(text('bsb', '1Chr', 5, 6), /Beerah/); assert.match(text('bsb', '1Chr', 4, 21), /linen workers/); assert.match(text('bsb', 'Neh', 11, 14), /Zabdiel/);
  for (const id of ['kjv', 'bsb', 'fbv']) for (const b of books) for (const t of readBook(id, b.id).text.flat()) assert.doesNotMatch(t, /[[\]¶{}]|^.+</, `${id} ${b.id}`);
});
test('the Free Bible Version stands on the right verses, with its psalm titles apart', () => {
  assert.match(text('fbv', 'Prov', 25, 11), /^Advice given at the right time/); assert.match(text('fbv', 'Rev', 22, 21), /grace/); assert.match(text('fbv', 'Mal', 4, 5), /Elijah/);
  assert.match(text('fbv', '3John', 1, 14), /face to face\. May peace be with you!.*by name\.$/);
  assert.match(text('fbv', 'Ps', 3, 1), /^<A psalm of David[^>]*Absalom\.>Lord, my enemies/); assert.doesNotMatch(text('fbv', 'Ps', 119, 8), /Beth/); assert.match(text('fbv', 'Ps', 119, 9), /^<Beth>How/);
  assert.equal(readBook('fbv', 'Ps').text.flat().filter((x) => x.startsWith('<')).length, 138);
});
test('the Bungo-yaku stands on its verses where its file is out of step', () => {
  assert.match(text('bungo', '1Sam', 13, 15), /凡そ六百人/); assert.match(text('bungo', '1Sam', 13, 16), /ミクマシ/); assert.match(text('bungo', '1Sam', 13, 18), /ベテホロン/); assert.match(text('bungo', '1Sam', 13, 19), /鐵工/);
  assert.match(text('bungo', 'Exod', 7, 25), /七日たちぬ/); assert.match(text('bungo', '2Sam', 19, 25), /往ざりしや$/); assert.match(text('bungo', '2Chr', 2, 13), /ヒラム/); assert.match(text('bungo', 'Neh', 7, 7), /ゼルバベル.*人數/);
  const merged = (b, ref) => readBook('bungo', b).merged[ref];
  assert.equal(merged('1Sam', '13:20'), '20–21'); assert.equal(merged('Luke', '2:5'), '4–5'); assert.equal(merged('Ps', '132:4'), '3–5');
});
test('no version but the Bungo-yaku and Kougo-yaku gives two verses one text', () => {
  for (const id of ['kjv', 'bsb', 'fbv', 'freedom', 'bungo', 'kougo']) for (const b of books) {
    const { text: t, merged } = readBook(id, b.id);
    t.forEach((c, i) => c.forEach((x, j) => { if (j && x.length > 25 && x === c[j - 1]) assert.ok(merged?.[`${i + 1}:${j + 1}`], `${id} ${b.id} ${i + 1}:${j + 1}`); }));
  }
});
test('words tagged wrongly in the source stand under the right word', () => {
  for (const [id, not, ...ref] of [['G0630', 'G0620', 'Matt', 5, 32], ['G0630', 'G0620', 'Luke', 16, 18], ['H1262', 'H1254b', '2Sam', 12, 17], ['H5892b', 'H5892a', 'Isa', 60, 14], ['H7417c', 'H7417a', 'Josh', 15, 32]]) {
    const there = wordsOf(verse(...ref)); assert.ok(there.includes(w(id)), `${id} ${ref}`); assert.ok(!there.includes(w(not)), `${not} ${ref}`);
  }
});
test('the dictionary does not show another word\'s entry, and headwords are those of the verses', () => {
  const entry = (id) => read(`lexicon/${id[0]}${Math.floor(+id.slice(1, 5) / 250)}.json`)[id].senses[0].text;
  for (const id of ['G0062', 'G2600', 'G3426', 'G4076', 'G4776', 'G4821']) assert.equal(entry(id), '', id); assert.match(entry('G3428'), /adulteress/);
  assert.equal(words.lemma[w('G5441')], 'φύλαξ'); assert.equal(words.lemma[w('G2748')], 'Κεδρών'); assert.ok(!words.lemma.some((l) => /=/.test(l)));
});
test('links between Greek and Hebrew join the word meant, not one spelled alike', () => {
  for (const [greek, right, wrong] of [['G2574', 'H1581', 'H1580'], ['G4166', 'H7462b', 'H7451c'], ['G0058', 'H7784', 'H7785'], ['G3491', 'H0591', 'H0592'], ['G2172', 'H5087', 'H5074'], ['G0716', 'H7393', 'H7392'], ['G0955', 'H1100', 'H7854'], ['G0005', 'H0002', 'H3068']]) {
    assert.ok(joined(greek, right), `${greek} ${right}`); assert.ok(!joined(greek, wrong), `${greek} ${wrong}`);
  }
  for (const [, greek, found, meant] of table('word-links.tsv', 5)) if (meant !== '-') for (const m of meant.split(',')) assert.ok(joined(greek, m), `${greek} ${found} → ${m}`);
});
const table = (name, width) => readTable(new URL(`../data/${name}`, import.meta.url), width);
test('labels set by hand are shown, and say what the word is in its verses', () => {
  const said = new Map(); for (const b of books) for (const t of read(`source/${b.id}.json`).flat(2)) for (const i of t.slice(3)) said.set(i, `${said.get(i) ?? ''} ${t[1].replaceAll('/', ' ').toLowerCase()}`);
  // Particles, and words the source glosses by another term: read one by one.
  const readByEye = ['G9992', 'G1067', 'G5020', 'H0853', 'H6883', 'H5512a', 'H4453', 'H4036', 'H0401', 'G0335', 'H3227b', 'H7232', 'H1686'];
  const rows = table('en-labels.tsv', 3); assert.equal(new Set(rows.map((r) => r[0])).size, rows.length); const off = [];
  for (const [id, , ours] of rows) {
    assert.equal(words.gloss[w(id)], ours, id);
    const terms = ours.toLowerCase().replace(/\(.*?\)|\bto\b|\bbe\b/g, ' ').match(/[a-z]{2,}/g) ?? [];
    if (!readByEye.includes(id) && !terms.some((t) => said.get(w(id)).includes(t.slice(0, 5).replace(/[ey]$/, '')))) off.push(`${id} ${ours}: ${said.get(w(id)).slice(0, 80)}`);
  }
  assert.deepEqual(off, []);
});
test('no label is an empty or marked-up one', () => { for (const [i, g] of words.gloss.entries()) assert.match(g, /^[^`[\]<>]*[A-Za-z][^`[\]<>]*$/, words.id[i]); });
test('Japanese names: those set by hand are shown, and two people or places in one verse do not share a wrong name', () => {
  for (const [id, name] of table('ja-names.tsv', 4)) { assert.equal(words.ja[w(id)], name, id); assert.equal(words.jaSource[w(id)], '6', id); }
  for (const [id, name] of [['H5654', 'オベデ・エドム'], ['H0883', 'ベエル・ラハイ・ロイ'], ['H1177', 'バアル・ハナン'], ['H0085', 'アブラハム'], ['H1732', 'ダビデ'], ['G2424', 'イエス'], ['G3972', 'パウロ']]) assert.equal(words.ja[w(id)], name, id);
});
test('each draft is given once, to a word of the web', () => {
  const file = readFileSync(new URL('../data/ja-glosses.tsv', import.meta.url), 'utf8').split('\n').filter((l) => l && !l.startsWith('#')).map((l) => l.split('\t')[0]);
  assert.equal(new Set(file).size, file.length); assert.equal(readDrafts(new URL('../data/ja-glosses.tsv', import.meta.url)).size, file.length);
  assert.deepEqual(file.filter((id) => w(id) < 0), []);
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
test('words stand where the events happen and the words are spoken', () => {
  for (const [id, what] of [['G4717', 'to crucify'], ['G4716', 'cross'], ['G2411', 'temple'], ['G3957', 'Passover'], ['H1964', 'temple (Hebrew)'], ['H3742', 'cherub'], ['H3548', 'priest'], ['H4428', 'king']]) assert.ok(apart(spot(id), [0, 0]) < 120, `${what} ${Math.round(apart(spot(id), [0, 0]))}`);
  assert.ok(apart(spot('H4908'), place('Sinai')) < 90, `tabernacle ${Math.round(apart(spot('H4908'), place('Sinai')))}`);
  for (const [id, what] of [['G3850', 'parable'], ['G4687', 'to sow'], ['G3107', 'blessed'], ['G0932', 'kingdom']]) assert.ok(apart(spot(id), place('Galilee')) < 60, `${what} ${Math.round(apart(spot(id), place('Galilee')))}`);
});
test('the people of the Exodus stand where their story is told', () => {
  for (const [id, where, what, most] of [
    ['H4872', 'Sinai', 'Moses', 90], ['H0175', 'Sinai', 'Aaron', 90], ['H4813', 'Sinai', 'Miriam', 120], ['H3503', 'Sinai', 'Jethro', 120], ['H6326', 'Egypt', 'Puah', 110],
    ['H1109a', 'Moab', 'Balaam', 90], ['H1111', 'Moab', 'Balak', 90], ['H5511', 'Moab', 'Sihon', 90], ['H6765', 'Moab', 'Zelophehad', 130],
  ]) assert.ok(apart(spot(id), place(where)) < most, `${what} is ${Math.round(apart(spot(id), place(where)))} from ${where}`);
});
test('Eden lies between Assyria and Babylon', () => {
  for (const id of ['H5731b', 'H2332', 'H7014b', 'H1893']) {
    const [x, y] = spot(id); assert.ok(x > 320 && x < place('Babylon')[0] && y > place('Assyria')[1] && y < place('Babylon')[1], `${id} ${x} ${y}`);
  }
});
test('every verse of the Old Testament, the Gospels and Acts is given a place, or none on purpose, and how it is known', () => {
  const rows = table('scenes.tsv', 4); const at = rows.map(([ref]) => { const [b, c, v] = ref.split(/[ :]/); const k = books.findIndex((x) => x.id === b); assert.ok(+v <= books[k].chapters[c - 1], ref); return [k, +c, +v]; });
  for (const b of books.slice(0, 44)) assert.ok(rows.some((r) => r[0] === `${b.id} 1:1`), b.id);
  assert.ok(rows.every((r) => ['text', 'context', 'heading', 'guess', 'none'].includes(r[2])));
  at.forEach((a, i) => { const b = at[i - 1]; if (b) assert.ok((a[0] - b[0] || a[1] - b[1] || a[2] - b[2]) > 0, rows[i][0]); });
  for (const [ref, name, sure] of rows) assert.equal(name === '-', sure === 'none', ref);
});
test('the closest spots go to the words used most, and most only there, with more room further out', () => {
  const at = [...Array(W).keys()].filter((i) => words.role[i] === '0').map((i) => ({ i, d: apart([xy[2 * i] / 16, xy[2 * i + 1] / 16], [0, 0]), n: versesOf[i].length }));
  const uses = (from, to) => { const l = at.filter((p) => p.d >= from && p.d < to).map((p) => p.n).sort((a, b) => a - b); return l[l.length >> 1]; };
  assert.ok(uses(0, 120) >= 20 && uses(300, 400) <= 6, `${uses(0, 120)} ${uses(300, 400)}`);
  const crowd = at.filter((p) => p.d < 180).length; assert.ok(crowd < 2200, `${crowd} words crowd round Jerusalem`);
});
test('Jerusalem is at the centre, among words, with the names of God round it', () => {
  assert.ok(apart(place('Jerusalem'), [0, 0]) < 5);
  for (const id of ['H3068', 'H0430', 'G2316', 'G2962', 'G2424', 'G5547']) { const d = apart(spot(id), [0, 0]); assert.ok(d > 100 && d < 150, `${id} ${d}`); }
  for (const id of ['H3068', 'H0430', 'G2316', 'G2962', 'G2424', 'G5547']) for (let i = 0; i < W; i++) if (words.id[i] !== id) assert.ok(apart([xy[2 * i] / 16, xy[2 * i + 1] / 16], spot(id)) > 24 + radius(i), `${words.id[i]} lies on ${id}`);
  const near = [...Array(W).keys()].filter((i) => apart([xy[2 * i] / 16, xy[2 * i + 1] / 16], [0, 0]) < 130).length;
  assert.ok(near > 200, `only ${near} words close to Jerusalem`);
});
test('words lie under the lettering of the names of God, where there is land', () => {
  for (const id of ['H3068', 'H0430', 'G2316', 'G5547', 'G2424']) {
    const [x, y] = spot(id); const near = [...Array(W).keys()].filter((i) => Math.abs(xy[2 * i] / 16 - x) < 50 && Math.abs(xy[2 * i + 1] / 16 - y - 46) < 18).length;
    assert.ok(near > 40, `${near} words under ${id}`);
  }
});
test('groups of words away from Israel are outlined, in the colour of their language', () => {
  const at = (id) => map.clusters.filter((c) => inside(c.loops, ...spot(id)));
  for (const [id, greek] of [['H4714', false], ['H0894', false], ['H5210', false], ['G4516', true], ['G2882', true], ['G2181', true]]) { const found = at(id); assert.equal(found.length, 1, id); assert.equal(found[0].greek > 0.5, greek, id); }
  assert.equal(at('H3389').length, 0); assert.ok(map.clusters.every((c) => c.words >= 14 && c.loops.length));
});
const ISRAEL = 500; // how far the words of Israel and those lying round it reach
test('words used everywhere lie close round Israel, and the rarest lie further out', () => {
  // Israel itself is held by its own words, used often or not; words used everywhere lie close round them.
  const far = (from, to) => { const d = [...Array(W).keys()].filter((i) => words.role[i] === '0' && versesOf[i].length >= from && versesOf[i].length < to).map((i) => apart([xy[2 * i] / 16, xy[2 * i + 1] / 16], [0, 0])).sort((a, b) => a - b); return d[d.length >> 1]; };
  const steps = [far(100, 1e6), far(20, 60), far(1, 2)]; assert.ok(steps[0] < 260 && Math.max(steps[0], steps[1]) + 80 < steps[2], steps.join(' '));
});
test('a scattered word lies towards the book it is found in, if that is a single verse', () => {
  const owner = books.flatMap((b, k) => Array(b.chapters.reduce((x, y) => x + y, 0)).fill(k)); const home = [];
  const byName = (x, y) => map.names.some((n) => Math.hypot(n.x - x, n.y - y) < 130) || map.clusters.some((c) => inside(c.loops, x, y)); // these may stand there for their place
  for (let i = 0; i < W; i++) {
    const [x, y] = [xy[2 * i] / 16, xy[2 * i + 1] / 16]; if (words.role[i] !== '0' || versesOf[i].length !== 1 || byName(x, y) || Math.hypot(x, y) < ISRAEL) continue;
    const [from, to] = books[owner[versesOf[i][0]]].angles; const off = Math.abs((((Math.atan2(y, x) - (from + to) / 2) * 180) / Math.PI + 900) % 360 - 180) - ((to - from) * 90) / Math.PI; home.push(off < 10);
  }
  const part = home.filter(Boolean).length / home.length; assert.ok(home.length > 700 && part > 0.55, `${home.length} ${part.toFixed(2)}`);
});
test('the scattered words that stand among those of the other language are the ones tied to it', () => {
  const tied = new Set(readBuilt().relations.filter(([a, b]) => words.id[a][0] !== words.id[b][0]).flatMap(([a, b]) => [a, b]));
  const all = [...Array(W).keys()].filter((i) => words.role[i] === '0').map((i) => ({ i, greek: words.id[i][0] === 'G', x: xy[2 * i] / 16, y: xy[2 * i + 1] / 16 })).filter((p) => Math.hypot(p.x, p.y) > ISRAEL);
  const amid = { true: [0, 0], false: [0, 0] }; const apartFrom = { true: [0, 0], false: [0, 0] };
  for (const p of all) {
    const near = all.map((q) => [Math.hypot(p.x - q.x, p.y - q.y), q]).filter(([d]) => d < 60).sort((a, b) => a[0] - b[0]).slice(1, 9);
    if (near.length < 5 || near[2][0] < 7) continue; // on its own, or in a group used at one place
    const others = near.filter(([, q]) => q.greek !== p.greek).length / near.length; if (others > 0 && others <= 0.5) continue;
    const tally = (others ? amid : apartFrom)[p.greek]; tally[0]++; tally[1] += +tied.has(p.i);
  }
  for (const greek of [true, false]) { const [in_, out] = [amid[greek], apartFrom[greek]].map(([n, k]) => { assert.ok(n > 60, `${n}`); return k / n; }); assert.ok(in_ > 0.9 && out < 0.5, `${greek ? 'Greek' : 'Hebrew'} ${in_.toFixed(2)} ${out.toFixed(2)}`); }
});
test('Greek thins out south of Jerusalem, with no gap between the languages', () => {
  const part = (from, to) => { const mine = [...Array(W).keys()].filter((i) => { const [x, y] = [xy[2 * i] / 16, xy[2 * i + 1] / 16]; return Math.abs(x) < 200 && y >= from && y < to; }); assert.ok(mine.length > 150, `${from}`); return mine.filter((i) => words.id[i][0] === 'G').length / mine.length; };
  const [north, middle, south] = [part(-400, -230), part(-230, 0), part(100, 300)];
  // The middle holds the words of Israel, where the two languages meet.
  assert.ok(north > 0.5 && middle > 0.35 && middle < 0.65 && south < 0.2, [north, middle, south].map((x) => x.toFixed(2)).join(' '));
});
const inside = (loops, x, y) => { let hit = false; for (const l of loops) for (let i = 0, j = l.length - 2; i < l.length; j = i, i += 2) if ((l[i + 1] > y) !== (l[j + 1] > y) && x < ((l[j] - l[i]) * (y - l[i + 1])) / (l[j + 1] - l[i + 1]) + l[i]) hit = !hit; return hit; };
test('ordinary words stand on land or in a group used away from Israel, inside the ring, and none overlap', () => {
  let checked = 0; let wet = 0; let touching = 0; const cells = new Map(); const mine = [...Array(W).keys()].filter((i) => words.role[i] === '0');
  for (const i of mine) {
    const x = xy[2 * i] / 16; const y = xy[2 * i + 1] / 16; const r = radius(i); assert.ok(Math.hypot(x, y) < 940, words.id[i]);
    if (i % 7 === 0 && ++checked && !inside(map.coast, x, y) && !map.clusters.some((c) => inside(c.loops, x, y)) && !map.coast.some((l) => { for (let k = 0; k < l.length; k += 2) if (Math.hypot(l[k] - x, l[k + 1] - y) < 1.5) return true; return false; })) wet++;
    const cx = Math.floor(x / 20); const cy = Math.floor(y / 20);
    for (let a = cx - 1; a <= cx + 1; a++) for (let b = cy - 1; b <= cy + 1; b++) for (const p of cells.get(`${a},${b}`) ?? []) if (Math.hypot(p.x - x, p.y - y) < p.r + r) touching++;
    const k = `${cx},${cy}`; cells.set(k, [...(cells.get(k) ?? []), { x, y, r }]);
  }
  assert.equal(touching, 0); assert.ok(wet < checked / 100, `${wet} of ${checked} words at sea`); // a few places too small to be outlined, such as Malta
});
test('every land and part of the Bible is named in both languages, on the map', () => {
  for (const n of map.names) assert.ok(n.en && /^[ァ-ヶー]+$/.test(n.ja) && Math.hypot(n.x, n.y) < 940, n.en);
  assert.equal(map.sections.length, 8); assert.ok(map.sections.every((s) => s.en && s.ja && s.angles[0] <= s.angles[1]));
});
test('every piece of the source text with no word of its own has its Japanese', () => {
  let n = 0; const at = (book, c, v, gloss) => read(`source/${book}.json`)[c - 1][v - 1].find((t) => t[1] === gloss)?.[2];
  for (const b of books) for (const t of read(`source/${b.id}.json`).flat(2)) {
    assert.ok(t[0], b.id); if (t.length > 3) continue;
    n++; assert.ok(t[2], `${b.id}: ${t}`); assert.doesNotMatch(t[2], /[A-Za-z<>/]/, `${t}`);
    if (/あなた/.test(t[2])) assert.equal(/あなたがた/.test(t[2]), several(t[0]), `${t}`);
  }
  assert.equal(n, 6082);
  assert.equal(at('Gen', 3, 16, 'over <the>/you'), 'あなたの上に'); assert.equal(at('Judg', 8, 23, 'over <the>/you'), 'あなたがたの上に'); // the woman; the men of Israel
  assert.deepEqual(['לְךָ', 'לָךְ', 'לָכֶם', 'לָכֶנָה', 'לְכָה'].map(several), [false, false, true, true, false]);
});
test('each phrase of the Berean Standard Bible stands over the source words behind it', () => {
  const missing = []; let n = 0;
  for (const b of books) {
    const source = read(`source/${b.id}.json`); const bsb = readBook('bsb', b.id).text;
    for (const [c, chapter] of read(`order/${b.id}.json`).entries()) for (const [v, phrases] of chapter.entries()) {
      const at = `${b.id} ${c + 1}:${v + 1}`; if (!phrases) { if (bsb[c][v]) missing.push(at); continue; }
      const ends = phrases.map((p) => p[0]); n += phrases.length;
      assert.ok(ends.every((e, i) => !i || e >= ends[i - 1]), at); assert.equal(ends.at(-1), bsb[c][v].length, at); // the whole verse, in order
      assert.deepEqual(phrases.flatMap((p) => p.slice(1)).sort((x, y) => x - y), source[c][v].map((_, i) => i), at); // every word once
    }
  }
  assert.deepEqual(missing, ['Exod 38:28', 'Deut 32:43', 'Judg 16:14', '1Chr 1:17', 'Ps 145:13']); assert.ok(n > 380000, `${n}`);
  const behind = (book, c, v, said) => {
    const phrases = read(`order/${book}.json`)[c - 1][v - 1]; const verse = text('bsb', book, c, v); const words = read(`source/${book}.json`)[c - 1][v - 1];
    return phrases.filter(([end], i) => verse.slice(i ? phrases[i - 1][0] : 0, end).trim() === said).map((p) => p.slice(1).map((x) => words[x][0]).join(' ').normalize('NFC'));
  };
  assert.deepEqual(behind('John', 3, 16, 'shall not perish'), ['μὴ ἀπόληται'.normalize('NFC')]); assert.deepEqual(behind('John', 3, 16, 'God'), ['θεὸς'.normalize('NFC')]);
  assert.deepEqual(behind('Gen', 1, 1, 'God'), ['אֱלֹהִים'.normalize('NFC')]); assert.deepEqual(behind('Gen', 2, 24, 'to his wife,'), ['בְּ/אִשְׁתּ/וֹ'.normalize('NFC')]);
});
test('the words of two Japanese versions are tied to the source words behind them, where that is known', () => {
  const cut = (id, book, c, v) => { const verse = readBook(id, book).text[c - 1][v - 1]; const found = read(`match/${id}/${book}.json`)[c - 1][v - 1]; return Object.fromEntries(found.slice(1).map(([from, to, place]) => [verse.slice(from, to), words.lemma[read(`source/${book}.json`)[c - 1][v - 1][place][3]].normalize('NFC')])); };
  for (const [id, least] of [['freedom', 240000], ['bungo', 210000]]) {
    let n = 0;
    for (const b of books) {
      const source = read(`source/${b.id}.json`); const { text: said } = readBook(id, b.id);
      for (const [c, chapter] of read(`match/${id}/${b.id}.json`).entries()) for (const [v, found] of chapter.entries()) {
        if (!found) continue; const at = `${id} ${b.id} ${c + 1}:${v + 1}`; const [length, ...ties] = found; let end = 0; assert.equal(length, said[c][v].length, at);
        for (const [from, to, place] of ties) { assert.ok(from >= end && to > from && to <= length && source[c][v][place], at); end = to; n++; }
      }
    }
    assert.ok(n > least, `${id}: ${n}`);
  }
  const love = cut('freedom', 'John', 3, 16); for (const [ja, greek] of [['神', 'θεός'], ['愛', 'ἀγαπάω'], ['永遠', 'αἰώνιος'], ['命', 'ζωή']]) assert.equal(love[ja], greek.normalize('NFC'), ja);
  const shepherd = cut('bungo', 'Ps', 23, 1); assert.equal(shepherd['牧者'], shepherd['我が']); assert.ok(shepherd['ヱホバ']);
  assert.ok(!existsSync(new URL('../public/data/match/kougo', import.meta.url)));
});
test('a Hebrew word is divided from what is joined to it, and each part has its meaning', () => {
  let n = 0;
  for (const b of books) for (const [form, gloss, ja, ...ids] of read(`source/${b.id}.json`).flat(2)) {
    const [forms, glosses, parts] = [form, gloss, ja].map((x) => x.split('/')); if (forms.length === 1) { if (ids.length) assert.equal(ja, ''); continue; }
    n++; assert.equal(glosses.length, forms.length, form); assert.ok(forms.every(Boolean), form); assert.doesNotMatch(ja, /[A-Za-z*]/, form);
    if (ids.length) { assert.equal(parts.length, forms.length, form); assert.equal(parts.filter((p) => !p).length, ids.length, form); }
  }
  assert.equal(n, 145595);
  const of = (book, c, v, i) => read(`source/${book}.json`)[c - 1][v - 1][i].slice(0, 3);
  assert.deepEqual(of('Gen', 1, 1, 0), ['בְּ/רֵאשִׁית', 'in/beginning', '〜の中に・〜で/']);
  assert.equal(of('Ps', 23, 3, 0)[2], '/わたしの'); // my soul
  assert.equal(of('Ps', 23, 3, 2)[2], '/わたしを'); // he leads me
  const god = read('source/Ezra.json')[3][23].find((t) => t[0].startsWith('אֱלָהָ/')); assert.deepEqual(god.slice(1, 3), ['God/<the>', '/その（冠詞）']); // in Aramaic the article comes last
});
