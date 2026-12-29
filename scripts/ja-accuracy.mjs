// Measures how far the check on Japanese meanings can be trusted: npm run ja:accuracy
// Uses the built data, so run `npm run data` first. docs/japanese-meanings.md explains each figure.
//   -- --drafts <file>   measures another list of drafts, such as an earlier version
import { checker, readBuilt } from './lib/built.mjs';
import { readDrafts } from './lib/glosses.mjs';
import { stems } from './lib/witness.mjs';

const built = readBuilt(); const { words, versesOf, wordsOf } = built; const agrees = checker(built);
const at = process.argv.indexOf('--drafts');
const file = at > 0 ? process.argv[at + 1] : new URL('../data/ja-glosses.tsv', import.meta.url).pathname;
const index = new Map(words.id.map((id, i) => [id, i]));
const drafts = [...readDrafts(file)].map(([id, gloss]) => [index.get(id), gloss]).filter(([w]) => w !== undefined);
const testable = drafts.filter(([, gloss]) => stems(gloss).length);
const ordinary = testable.filter(([w]) => words.role[w] !== '1'); const grammar = testable.filter(([w]) => words.role[w] === '1');
const meaning = new Map(ordinary);

const show = (name, results) => {
  const seen = results.filter((r) => r); const share = (r) => `${((100 * seen.filter((x) => x === r).length) / seen.length).toFixed(1)}%`.padStart(6);
  console.log(`${name.padEnd(56)}${String(seen.length).padStart(5)}   agrees ${share('yes')}   shared ${share('shared')}   no ${share('no')}`);
};
const other = (list, n) => { const [, gloss] = list[(n * 7919 + 13) % list.length]; return gloss; };
/** Do two meanings look for some of the same text? Then one is no wrong meaning for the other. */
const overlap = (a, b) => stems(a).some((x) => stems(b).some((y) => x.some((p) => y.some((q) => p.includes(q) || q.includes(p)))));
/** The words most often beside this one, those that are common everywhere counting less. */
const beside = (w, gloss, least = 3) => {
  const n = new Map(); for (const v of versesOf[w]) for (const x of wordsOf[v]) if (x !== w && meaning.has(x)) n.set(x, (n.get(x) ?? 0) + 1);
  return [...n].filter(([x, k]) => k >= least && !overlap(gloss, meaning.get(x)))
    .sort(([a, j], [b, k]) => k / Math.sqrt(versesOf[b].length) - j / Math.sqrt(versesOf[a].length)).map(([x]) => meaning.get(x));
};

console.log(`${drafts.length} drafts, ${testable.length} of them testable\n`);
show('Ordinary words', ordinary.map(([w, g]) => agrees(g, w)));
for (const [lo, hi] of [[1, 29], [30, 59], [60, 199], [200, Infinity]]) show(`  in ${lo} to ${hi} verses`, ordinary.map(([w, g]) => (versesOf[w].length >= lo && versesOf[w].length <= hi ? agrees(g, w) : null)));
show('Grammar words', grammar.map(([w, g]) => agrees(g, w)));

console.log('\nWrong meanings on purpose');
show('A random other word\'s', ordinary.map(([w, g], n) => { const x = other(ordinary, n); return overlap(g, x) ? null : agrees(x, w); }));
show('That of the word most often beside it', ordinary.map(([w, g]) => { const [x] = beside(w, g); return x ? agrees(x, w) : null; }));
show('That of the word second most often beside it', ordinary.map(([w, g]) => { const x = beside(w, g)[1]; return x ? agrees(x, w) : null; }));
show('Grammar words: a random other grammar word\'s', grammar.map(([w, g], n) => { const x = other(grammar, n); return overlap(g, x) ? null : agrees(x, w); }));

console.log('\nEach alternative tested by itself, in meanings that agree and have several');
const several = ordinary.filter(([w, g]) => stems(g).length > 1 && agrees(g, w) === 'yes');
show('Alternatives', several.flatMap(([w, g]) => g.replace(/[(（][^)）]*[)）]/g, '').split('・').map((x) => agrees(x, w))));
show('A wrong alternative added to a right meaning', several.map(([w, g], n) => agrees(`${g}・${other(ordinary, n)}`, w)));

// Rare words: take meanings that agree over all of a word's verses, and test them on a few of those.
console.log('\nRare words, imitated with a few verses each of words found in 60 or more');
const common = ordinary.filter(([w, g]) => versesOf[w].length >= 60 && agrees(g, w) === 'yes');
let seed = 1; const random = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
for (const few of [1, 2, 3, 5, 10, 20]) {
  const right = []; const wrong = [];
  for (const [w, g] of common) {
    const all = versesOf[w]; const some = new Set(); while (some.size < few) some.add(all[Math.floor(random() * all.length)]);
    versesOf[w] = [...some]; right.push(agrees(g, w)); const [x] = beside(w, g, Math.min(few, 3)); if (x) wrong.push(agrees(x, w)); versesOf[w] = all;
  }
  show(`${few} verse${few > 1 ? 's' : ''}: the right meaning`, right); show('   that of the word most often beside it', wrong);
}
