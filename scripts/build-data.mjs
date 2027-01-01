// Turns data/raw/ into the static files the site loads. See README for the formats.
import { mkdirSync, readFileSync, readdirSync, rmSync, rmdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BOOKS, NT_START, byOsis } from './lib/books.mjs';
import { DEV_ONLY, readTexts } from './lib/texts.mjs';
import { HEBREW_SPELLINGS, consonants, hebrewName, readHebrewNumbers, readLexicon, readTokens, septuagintHebrew } from './lib/tagged.mjs';
import { matchNames, readDrafts, readOwn, readTable } from './lib/glosses.mjs';
import { ENTRY_FILE, firstMeaning, japaneseEntries, readPhrases } from './lib/entries.mjs';
import { readParts, readPhrases as readSmallPhrases } from './lib/phrases.mjs';
import { WITNESSES, linkedWords, partsOf, witnesses } from './lib/witness.mjs';
import { NAMES_OF_GOD, layout } from './lib/layout.mjs';
import { phraseEnds, readOrder } from './lib/order.mjs';
import { MATCHED, readMatches } from './lib/match.mjs';
import { readPlaces, readScenes, whereUsed } from './lib/places.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const raw = join(root, 'data/raw');
const out = join(root, 'public/data');
const dev = join(root, 'data/dev'); // for the dev server and the scripts, never the site
// Files are replaced in place and stale ones removed at the end: a running dev server loses
// track of a folder that is deleted and made again.
const written = new Set();
const write = (path, data, to = out) => {
  const file = join(to, path);
  mkdirSync(dirname(file), { recursive: true });
  written.add(file);
  writeFileSync(file, data instanceof Uint8Array ? data : JSON.stringify(data));
};

const { grid, versions, report } = readTexts(raw, join(root, 'data'));
const lexicon = readLexicon(raw);

// Verse numbering: one running index over the grid.
let total = 0;
const chapterStart = grid.map((chapters) => chapters.map((n) => (total += n) - n));
const verseIndex = (osis) => {
  const [book, c, v] = osis.split('.'); const b = byOsis.get(book);
  return +v <= (grid[b]?.[c - 1] ?? 0) ? chapterStart[b][c - 1] + +v - 1 : undefined;
};

// A few tagged words point at a sub-entry the lexicon lacks; use the number's first entry.
const byNumber = new Map();
for (const e of lexicon.values()) if (!byNumber.has(e.tag.slice(0, 5))) byNumber.set(e.tag.slice(0, 5), e);
const lookup = (tag) => lexicon.get(tag) ?? byNumber.get(tag.slice(0, 5));

// Pass 1: gather words.
const words = new Map(); // node → { count, verses:Set, senses:Map(tag → count), names }
const tokens = [];
const unknown = new Set();
for (const t of readTokens(raw)) {
  const verse = chapterStart[t.b][t.c - 1] + t.v - 1;
  if (!(t.v <= grid[t.b][t.c - 1])) throw new Error(`verse off the grid: ${BOOKS[t.b].osis} ${t.c}:${t.v}`);
  const nodes = [];
  for (const tag of t.tags) {
    const entry = lookup(tag);
    if (!entry) { unknown.add(tag); continue; }
    if (nodes.includes(entry.node)) continue;
    nodes.push(entry.node);
    const w = words.get(entry.node) ?? { count: 0, verses: new Set(), senses: new Map(), names: 0 };
    w.count++; w.verses.add(verse); w.names += t.name ? 1 : 0;
    w.senses.set(entry.tag, (w.senses.get(entry.tag) ?? 0) + 1);
    words.set(entry.node, w);
  }
  tokens.push({ ...t, verse, nodes });
}
const ids = [...words.keys()].sort((a, b) => (a[0] === b[0] ? a.localeCompare(b, 'en') : a[0] === 'H' ? -1 : 1));
const index = new Map(ids.map((id, i) => [id, i]));
if (ids.length > 0xffff) throw new Error('too many words for 16-bit ids');

// Pass 2: describe words. The label is the dictionary's for the word's most used sense, unless
// data/en-labels.tsv has a better one; a row there names the label it replaces.
const labels = new Map(readTable(join(root, 'data/en-labels.tsv'), 3).map(([id, theirs, ours]) => [id, { theirs, ours }]));
const nodes = ids.map((id) => {
  const w = words.get(id);
  const senses = [...w.senses].sort((a, b) => b[1] - a[1]).map(([tag, n]) => ({ ...lexicon.get(tag), n }));
  const main = senses[0];
  let gloss = main.gloss.split(':')[0].trim() || main.gloss;
  const better = labels.get(id);
  if (better) {
    if (better.theirs !== gloss) throw new Error(`en-labels.tsv: ${id} is "${gloss}", not "${better.theirs}"`);
    gloss = better.ours; labels.delete(id);
  }
  return {
    id, greek: id[0] === 'G', aramaic: main.kind.startsWith('A:'), name: w.names > w.count / 2,
    lemma: main.lemma, translit: main.translit, gloss, count: w.count,
    verses: [...w.verses].sort((a, b) => a - b), senses,
  };
});

if (labels.size) throw new Error(`en-labels.tsv: no such word: ${[...labels.keys()].join(' ')}`);

// Japanese glosses.
const own = readOwn(join(root, 'data/ja-lexicon.json'));
const drafts = readDrafts(join(root, 'data/ja-glosses.tsv'));
const kougo = [];
versions.kougo.forEach((book) => book.text.forEach((ch) => ch.forEach((t) => kougo.push(t.replace(/\{([^|]+)\|[^}]+\}/g, '$1')))));
const names = matchNames(
  nodes.filter((n) => n.name).map((n) => ({ ...n, verses: new Set(n.verses) })), kougo,
);
// Names the matching gets wrong or misses. Each must be written so in the verse it is taken from.
const setNames = new Map(readTable(join(root, 'data/ja-names.tsv'), 4).map(([id, name, place, version]) => {
  const v = verseIndex(place.replace(/[ :]/g, '.')); const node = nodes[index.get(id)];
  if (!node?.verses.includes(v)) throw new Error(`ja-names.tsv: ${id} is not in ${place}`);
  const [book, c, n] = place.split(/[ :]/); const text = versions[version][byOsis.get(book)].text[c - 1][n - 1];
  if (!text.replace(/\{([^|]+)\|[^}]+\}/g, '$1').includes(name)) throw new Error(`ja-names.tsv: ${place} in ${version} has no ${name}`);
  return [id, name];
}));
// Each part of each draft is tested against the Japanese Bibles in the verses that use its word.
const wordsOf = Array.from({ length: total }, () => []);
nodes.forEach((n, i) => { for (const v of n.verses) wordsOf[v].push(i); });
const agrees = witnesses(
  Object.entries(WITNESSES).map(([id, plain]) => versions[id].flatMap((book) => book.text.flat().map(plain))),
  nodes.map((n) => n.verses), wordsOf,
);
const ja = nodes.map((n, i) => {
  const plain = n.id.replace(/[a-z]$/, '');
  if (own[plain]) return [own[plain].gloss, 'own'];
  if (drafts.has(n.id)) {
    const parts = agrees.parts(drafts.get(n.id), i).flatMap((r, k) => (r === 'yes' ? [k] : []));
    return [drafts.get(n.id), !parts.length ? 'draft' : parts.length < partsOf(drafts.get(n.id)).length ? 'partly' : 'agreeing', parts];
  }
  if (setNames.has(n.id)) return [setNames.get(n.id), 'named'];
  if (names.has(n.id)) return [names.get(n.id), 'name'];
  return ['', ''];
});

// Links between words: [a, b, kind].
const KIND = { septuagint: 0, borrowed: 1, aramaic: 2, related: 3 };
const relations = new Map();
// data/word-links.tsv: links between Greek and Hebrew that would join the wrong words.
const amended = new Map(readTable(join(root, 'data/word-links.tsv'), 5).map(([kind, greek, found, meant]) => {
  const at = (id) => { if (!index.has(id)) throw new Error(`word-links.tsv: no word ${id}`); return index.get(id); };
  return [`${kind === 'name' ? KIND.borrowed : KIND.septuagint} ${at(greek)} ${at(found)}`, { meant: meant === '-' ? [] : meant.split(',').map(at), used: false }];
}));
const relate = (a, b, kind) => {
  const amend = kind <= KIND.borrowed && a !== undefined && b !== undefined ? amended.get(nodes[a].greek ? `${kind} ${a} ${b}` : `${kind} ${b} ${a}`) : undefined;
  if (amend) { amend.used = true; for (const m of amend.meant) pair(nodes[a].greek ? a : b, m, kind); } else pair(a, b, kind);
};
const pair = (a, b, kind) => {
  if (a === undefined || b === undefined || a === b) return;
  const k = `${Math.min(a, b)},${Math.max(a, b)}`;
  if (!relations.has(k) || relations.get(k) > kind) relations.set(k, kind);
};
// The lexicon names Hebrew words by spelling, not number. Try in turn: a listed exception; the
// full pointing; the pointing without its optional vowel letters; the consonants alone, for words
// of three letters or more. Past the full pointing, a spelling several words share counts only if
// one of them is at least four times as common as any other.
const byLemma = new Map(); const byVowels = new Map(); const byConsonants = new Map(); const byName = new Map();
const add = (map, key, i) => map.set(key, (map.get(key) ?? new Set()).add(i));
const vowels = (w) => w.replace(/\u05d5\u05b9|\u05b9\u05d5/g, '\u05b9').replace(/\u05d5\u05bc/g, '\u05bb').replace(/([\u05b4\u05b5])\u05d9/g, '$1').normalize('NFC');
nodes.forEach((n, i) => {
  if (n.greek) return;
  for (const lemma of new Set(n.senses.flatMap((s) => s.lemma.split(/,\s*/)))) {
    const seen = byLemma.get(lemma);
    if (seen === undefined || nodes[seen].count < n.count) byLemma.set(lemma, i);
    add(byVowels, vowels(lemma), i); add(byConsonants, consonants(lemma), i);
    if (n.name) add(byName, lemma, i);
  }
});
const clear = (found) => {
  const [first, second] = [...(found ?? [])].sort((x, y) => nodes[y].count - nodes[x].count);
  return second === undefined || nodes[first].count >= 4 * nodes[second].count ? first : undefined;
};
const hebrewWord = (spelling, greek) => {
  const listed = HEBREW_SPELLINGS[`${greek.normalize('NFC')} ${spelling}`] ?? HEBREW_SPELLINGS[spelling];
  if (listed) return index.get(listed);
  const pointed = /[\u05b0-\u05bb]/.test(spelling);
  const exact = pointed ? byLemma.get(spelling) ?? clear(byVowels.get(vowels(spelling))) : undefined;
  const bare = consonants(spelling);
  if (exact !== undefined || bare.replace(/[\u05c1\u05c2]/g, '').length < 3) return exact;
  const found = [...(byConsonants.get(bare) ?? [])];
  // An unpointed spelling is a verb's root.
  const verbs = found.filter((i) => !nodes[i].aramaic && nodes[i].senses[0].kind === 'H:V');
  const top = Math.max(...found.map((i) => nodes[i].count));
  return clear(found) ?? (!pointed && verbs.some((i) => nodes[i].count * 5 >= top) ? clear(verbs) : undefined);
};
nodes.forEach((n, i) => {
  const pointed = n.senses.some((s) => /Greek of/.test(s.relation) && lookup(s.target)?.node.startsWith('H'));
  for (const s of n.senses) {
    if (n.greek) for (const w of septuagintHebrew(s.html)) relate(i, hebrewWord(w, n.lemma), KIND.septuagint);
    const target = s.target && lookup(s.target);
    // A Greek name the lexicon does not point to a Hebrew one, though its entry gives the Hebrew.
    if (n.greek && !pointed) for (const w of hebrewName(s)) relate(i, clear(byName.get(w)), KIND.borrowed);
    if (!target) continue;
    const j = index.get(target.node);
    if (j === undefined) continue;
    const crosses = nodes[j].greek !== n.greek;
    relate(i, j, crosses ? KIND.borrowed : /Aramaic/.test(s.relation) ? KIND.aramaic : KIND.related);
  }
});
for (const [k, { used }] of amended) if (!used) throw new Error(`word-links.tsv: nothing to correct for ${k.split(' ').slice(1).map((i) => nodes[i].id).join(' ')}`);

// The map. A word's part of speech tells whether it is a grammar word.
const GRAMMAR = /^[HA]:(Part|Prep|Neg|DemP|PerP|RelP|IndP|Intg|Conj|Cond)|^G:(T|CONJ|PREP|PRT|COND|P|P-\d|D|R|X|I|K|Q|C-|F-\d)($|[-+ ])/;
// How closely each word is tied to the other language: by the number of its counterparts there, and
// above all by being the same word, person or place.
const linked = nodes.map(() => 0);
for (const [k, kind] of relations) { const [a, b] = k.split(',').map(Number); if (nodes[a].greek !== nodes[b].greek) for (const i of [a, b]) linked[i] += kind === KIND.borrowed ? 100 : 1; }
nodes.forEach((n, i) => { n.role = NAMES_OF_GOD.includes(n.id) ? 2 : GRAMMAR.test(n.senses[0].kind) ? 1 : 0; n.linked = linked[i]; });
const places = readPlaces(raw, verseIndex);
const scenes = readScenes(readTable(join(root, 'data/scenes.tsv'), 4), grid, places, verseIndex);
const placed = layout(grid, nodes, whereUsed(grid, nodes, places, scenes), raw);
write('map.json', placed.map);

// graph.bin: little-endian; see src/graph.ts for the reader.
const perVerse = Array.from({ length: total }, () => []);
for (const t of tokens) for (const id of t.nodes) {
  const i = index.get(id);
  if (!perVerse[t.verse].includes(i)) perVerse[t.verse].push(i);
}
const links = perVerse.flat();
const rel = [...relations].flatMap(([k, kind]) => [...k.split(',').map(Number), kind]);
const q = (xs) => Int16Array.from(xs, (x) => Math.round(x * 16)); // 1/16 unit; |x| < 2048
const parts = [
  Uint32Array.of(ids.length, total, links.length, rel.length / 3),
  Uint32Array.from(nodes, (n) => n.count),
  q(placed.wordXY), q(placed.verseXY),
  Uint16Array.from(perVerse, (v) => v.length), Uint16Array.from(links), Uint16Array.from(rel),
];
write('graph.bin', Buffer.concat(parts.map((p) => Buffer.from(p.buffer, p.byteOffset, p.byteLength))));

// Parts that do not agree by themselves may still be supported by a word this one is linked to.
const linkedTo = linkedWords([...relations.keys()].map((k) => k.split(',').map(Number)), nodes.map((n) => n.verses), (i) => nodes[i].role === 0 && !ja[i][1].startsWith('name'));
const supported = new Map(ja.flatMap(([gloss, grade], i) => {
  const found = grade === 'draft' || grade === 'partly' ? agrees.linked(gloss, i, linkedTo[i]) : [];
  return found.length ? [[i, found]] : [];
}));

const JA_SOURCE = { '': 0, own: 1, draft: 2, name: 3, agreeing: 4, partly: 5, named: 6 };
write('words.json', {
  id: ids,
  lemma: nodes.map((n) => n.lemma),
  translit: nodes.map((n) => n.translit),
  gloss: nodes.map((n) => n.gloss),
  ja: ja.map((g) => g[0]),
  jaSource: ja.map((g) => JA_SOURCE[g[1]]).join(''),
  jaParts: Object.fromEntries(ja.flatMap((g, i) => (g[1] === 'partly' ? [[i, g[2]]] : []))), // which parts agree
  jaLinked: Object.fromEntries(supported), // which others a linked word supports
  role: nodes.map((n) => n.role).join(''),
  step: nodes.map((n) => n.senses[0].tag[5] ?? ' ').join(''), // the lexicon's letter for the most used sense
  aramaic: nodes.flatMap((n, i) => (n.aramaic ? [i] : [])),
});
const hebrewNumbers = readHebrewNumbers(raw);
write('books.json', BOOKS.map(({ osis, en, enShort, ja: j, jaShort }, b) => ({
  id: osis, en, enShort, ja: j, jaShort, chapters: grid[b], angles: placed.bookAngles[b],
  ...(hebrewNumbers.get(b)?.length && { hebrew: hebrewNumbers.get(b) }),
})));

// Definitions, in shards of 250 numbers, with the Japanese of those that are wholly translated.
const LISTED = 12; // senses shown
const phrases = readPhrases(join(root, ENTRY_FILE));
const entries = japaneseEntries(
  nodes.map((n, i) => ({ id: n.id, gloss: n.gloss, ja: ja[i][0], count: n.count, senses: n.senses.slice(0, LISTED).map((s) => ({ gloss: s.gloss, text: s.definition })) })),
  (tag) => { const i = index.get(lookup(tag)?.node); return i === undefined ? '' : firstMeaning(ja[i][0], nodes[i].gloss); }, phrases,
);
if (entries.stale.length) throw new Error(`${ENTRY_FILE}: no entry has ${entries.stale.length} of its phrases: ${entries.stale.slice(0, 5).map((k) => `"${k}"`).join(', ')}`);
const shards = {};
nodes.forEach((n, i) => {
  const shard = `${n.id[0]}${Math.floor(+n.id.slice(1, 5) / 250)}`;
  const note = own[n.id.replace(/[a-z]$/, '')]; const said = entries.said[i];
  (shards[shard] ??= {})[n.id] = {
    senses: n.senses.slice(0, LISTED).map((s, k) => ({ gloss: s.gloss, n: s.n, text: s.definition, ...(said && { ja: said[k][1], head: said[k][0] }) })),
    more: Math.max(0, n.senses.length - LISTED),
    ...(note && { ja: note.definition }),
  };
});
for (const [name, data] of Object.entries(shards)) write(`lexicon/${name}.json`, data);

// The versions, and the source words in order: [form, gloss, Japanese, ...word ids]. A "/" divides the form, the gloss
// and the Japanese of a Hebrew word with parts. The Japanese is blank for the word itself: words.json has it.
for (const [id, books] of Object.entries(versions)) {
  books.forEach((book, b) => write(`text/${id}/${BOOKS[b].osis}.json`, book, DEV_ONLY.includes(id) ? dev : out));
}
const source = grid.map((chapters) => chapters.map((n) => Array.from({ length: n }, () => [])));
const small = readSmallPhrases(join(root, 'data/ja-phrases.tsv')); const joined = readParts(join(root, 'data/ja-parts.tsv'));
for (const t of tokens) {
  // A word with a part missing from the dictionary, or with the same word twice, stays in one piece.
  const parts = t.parts?.filter((p) => p.own).length === t.nodes.length ? t.parts : undefined;
  const ja = t.nodes.length ? (parts ? joined.find(parts).join('/') : '') : small.find(t.form, t.gloss) ?? '';
  const [form, gloss] = parts ? [parts.map((p) => p.form).join('/'), parts.map((p) => p.gloss).join('/')] : [t.form, t.gloss];
  source[t.b][t.c - 1][t.v - 1].push([form, gloss, ja, ...t.nodes.map((id) => index.get(id))]);
}
for (const [file, table] of [['ja-phrases', small], ['ja-parts', joined]]) if (table.unused().length) throw new Error(`data/${file}.tsv: not in the source text: ${table.unused().join(', ')}`);
source.forEach((book, b) => write(`source/${BOOKS[b].osis}.json`, book));

// The phrases of the BSB with the source words behind each: [where it ends in the verse, ...places of the words], or 0 without them.
const order = readOrder(join(root, 'data/bsb-words.tsv'));
source.forEach((book, b) => write(`order/${BOOKS[b].osis}.json`, book.map((chapter, c) => chapter.map((words, v) => {
  const at = `${BOOKS[b].osis} ${c + 1}:${v + 1}`; const phrases = order.get(at); if (!phrases) return 0;
  const places = phrases.flatMap((p) => p.slice(1));
  if (places.length !== words.length || new Set(places).size !== words.length) throw new Error(`data/bsb-words.tsv: ${at} has not the ${words.length} source words. Run "npm run import:bsb" again.`);
  return phraseEnds(versions.bsb[b].text[c][v], phrases, at);
}))));

// The words of two Japanese versions with the source word behind each: [length of the verse, [from, to, place], ...], or 0 without any.
for (const [id, file] of Object.entries(MATCHED)) {
  const matches = readMatches(join(root, 'data', file));
  source.forEach((book, b) => write(`match/${id}/${BOOKS[b].osis}.json`, book.map((chapter, c) => chapter.map((words, v) => {
    const at = `${BOOKS[b].osis} ${c + 1}:${v + 1}`; const found = matches.get(at); if (!found) return 0;
    const [length, ...ties] = found;
    if (length !== versions[id][b].text[c][v]?.length || ties.some(([from, to, place]) => !(from < to && to <= length && words[place]))) throw new Error(`data/${file}: ${at} does not fit the text. Run "npm run match:ja" again.`);
    return found;
  }))));
}

for (const f of readdirSync(out, { recursive: true, withFileTypes: true })) {
  const file = join(f.parentPath, f.name);
  if (f.isFile() && !written.has(file)) rmSync(file);
}
for (const f of readdirSync(join(out, 'text'))) if (!readdirSync(join(out, 'text', f)).length) rmdirSync(join(out, 'text', f));

const kinds = Object.keys(KIND).map((k, i) => `${k} ${[...relations.values()].filter((r) => r === i).length}`);
const jaCount = (s) => ja.filter((g) => g[1] === s).length;
const jaTokens = nodes.reduce((a, n, i) => a + (ja[i][0] ? n.count : 0), 0) / nodes.reduce((a, n) => a + n.count, 0);
console.log(`words     ${nodes.filter((n) => !n.greek).length} Hebrew/Aramaic, ${nodes.filter((n) => n.greek).length} Greek`);
console.log(`verses    ${total} (New Testament from ${chapterStart[NT_START][0]})`);
console.log(`threads   ${links.length} word–verse; between words: ${kinds.join(', ')}`);
console.log(`map       ${placed.report}`);
console.log(`japanese  ${jaCount('own')} own, ${jaCount('agreeing') + jaCount('partly') + jaCount('draft')} drafts (${jaCount('agreeing')} agree with the Japanese Bibles, ${jaCount('partly')} in part; a linked word supports parts of ${supported.size}), ${jaCount('name')} names matched and ${jaCount('named')} set by hand, of ${nodes.filter((n) => n.name).length}; covers ${(jaTokens * 100).toFixed(1)}% of all occurrences`);
console.log(`entries   ${entries.said.filter(Boolean).length} in Japanese; ${entries.missing.length} phrases to go`);
console.log(`skipped   ${unknown.size} unknown tags ${[...unknown].slice(0, 10).join(' ')}`);
for (const [id, missing] of Object.entries(report)) console.log(`${id.padEnd(9)} ${missing.length} blank verses${missing.length ? `: ${missing.join(' ')}` : ''}`);
if (process.argv.includes('--list-unconfirmed')) {
  nodes.forEach((n, i) => { if (ja[i][1] === 'draft') console.log([n.id, n.lemma, n.gloss, n.count, ja[i][0]].join('\t')); });
}
if (process.argv.includes('--list-frequent')) {
  nodes.filter((n) => !n.name).sort((a, b) => b.count - a.count).slice(0, 620)
    .forEach((n) => console.log([n.id, n.lemma, n.gloss, n.count, ja[nodes.indexOf(n)][0]].join('\t')));
}
