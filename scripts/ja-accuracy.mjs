// Measures how far the check on Japanese meanings can be trusted: npm run ja:accuracy
// Uses the built data, so run `npm run data` first. docs/japanese-meanings.md explains each figure.
//   -- --drafts <file>       measures another list of drafts, such as an earlier version
//   -- --with kougo,bungo    checks against these versions only
import { spawn } from 'node:child_process';
import { checker, readBuilt } from './lib/built.mjs';
import { readDrafts } from './lib/glosses.mjs';
import { WITNESSES, partsOf, stems } from './lib/witness.mjs';

const option = (name) => { const at = process.argv.indexOf(name); return at > 0 ? process.argv[at + 1] : undefined; };
// Each part of the report runs in a process of its own, all at once.
const PARTS = 6; const part = Number(option('--part') ?? -1);
if (part < 0) {
  const run = (n) => new Promise((done, fail) => {
    const child = spawn(process.execPath, [...process.argv.slice(1), '--part', n], { stdio: ['ignore', 'pipe', 'inherit'] }); let text = '';
    child.stdout.setEncoding('utf8').on('data', (x) => { text += x; }); child.on('error', fail).on('close', (code) => (code ? fail(new Error(`part ${n} failed`)) : done(text)));
  });
  for (const text of await Promise.all(Array.from({ length: PARTS }, (_, n) => run(n)))) process.stdout.write(text);
  process.exit();
}

const ids = option('--with')?.split(',') ?? Object.keys(WITNESSES);
if (ids.some((id) => !WITNESSES[id])) throw new Error(`--with takes ${Object.keys(WITNESSES).join(', ')}`);
const built = readBuilt(); const { words, versesOf, wordsOf, linked } = built; const agrees = checker(built, ids);
const file = option('--drafts') ?? new URL('../data/ja-glosses.tsv', import.meta.url).pathname;
const index = new Map(words.id.map((id, i) => [id, i]));
const drafts = [...readDrafts(file)].map(([id, gloss]) => [index.get(id), gloss]).filter(([w]) => w !== undefined);
const testable = drafts.filter(([, gloss]) => stems(gloss).length);
const ordinary = testable.filter(([w]) => words.role[w] !== '1'); const grammar = testable.filter(([w]) => words.role[w] === '1');
const meaning = new Map(ordinary);

const show = (name, results) => {
  const seen = results.filter((r) => r); if (!seen.length) return; const share = (r) => `${((100 * seen.filter((x) => x === r).length) / seen.length).toFixed(1)}%`.padStart(6);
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

let seed = 1; const random = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
const parts = (gloss, w) => agrees.parts(gloss, w); const last = (gloss, w) => parts(gloss, w).at(-1);
const byRarity = (results) => { for (const [lo, hi] of [[1, 4], [5, 9], [10, 29], [30, Infinity]]) show(`  for words in ${lo} to ${hi} verses`, results.map((r, n) => { const k = versesOf[ordinary[n][0]].length; return k >= lo && k <= hi ? r : null; })); };

if (part === 0) {
  console.log(`${drafts.length} drafts, ${testable.length} of them testable, checked against ${ids.join(', ')}\n`);
  show('Ordinary words', ordinary.map(([w, g]) => agrees(g, w)));
  for (const [lo, hi] of [[1, 29], [30, 59], [60, 199], [200, Infinity]]) show(`  in ${lo} to ${hi} verses`, ordinary.map(([w, g]) => (versesOf[w].length >= lo && versesOf[w].length <= hi ? agrees(g, w) : null)));
  show('Grammar words', grammar.map(([w, g]) => agrees(g, w)));
}

if (part === 1) {
  console.log('\nWrong meanings on purpose');
  show('A random other word\'s', ordinary.map(([w, g], n) => { const x = other(ordinary, n); return overlap(g, x) ? null : agrees(x, w); }));
  const nearest = ordinary.map(([w, g]) => { const [x] = beside(w, g); return x ? agrees(x, w) : null; });
  show('That of the word most often beside it', nearest); byRarity(nearest);
  show('That of the word second most often beside it', ordinary.map(([w, g]) => { const x = beside(w, g)[1]; return x ? agrees(x, w) : null; }));
  show('Grammar words: a random other grammar word\'s', grammar.map(([w, g], n) => { const x = other(grammar, n); return overlap(g, x) ? null : agrees(x, w); }));
}

// The site names the parts that agree, so each is judged by itself. A part that fails is tried again on the verses
// where no agreeing part turns up: this finds rarer senses, and lets a few more wrong ones through.
if (part === 2) {
  console.log('\nEach part of a meaning by itself');
  show('Its own parts, first try only', ordinary.flatMap(([w, g]) => partsOf(g).map((x) => agrees(x, w))));
  show('Its own parts, as the site shows them', ordinary.flatMap(([w, g]) => parts(g, w)));
  const added = (pick) => ordinary.map(([w, g], n) => { const x = pick(w, g, n); return x && !overlap(g, x) ? last(`${g}・${partsOf(x)[0]}`, w) : null; });
  show('A random wrong part added', added((w, g, n) => other(ordinary, n)));
  const extra = added((w, g) => beside(w, g)[0]);
  show('One added from the word most often beside it', extra); byRarity(extra);
  const whole = { all: 0, some: 0, none: 0 }; for (const [w, g] of testable) { const r = parts(g, w); const yes = r.filter((x) => x === 'yes').length; whole[!yes ? 'none' : yes === r.length ? 'all' : 'some']++; }
  console.log(`Meanings, grammar words included: every part agrees ${whole.all}, some ${whole.some}, none ${whole.none}`);
}

// Rare words: take meanings that agree over all of a word's verses, and test them on a few of those.
if (part === 3) {
  console.log('\nRare words, imitated with a few verses each of words found in 60 or more');
  const common = ordinary.filter(([w, g]) => versesOf[w].length >= 60 && agrees(g, w) === 'yes');
  for (const few of [1, 2, 3, 5, 10, 20]) {
    const right = []; const wrong = [];
    for (const [w, g] of common) {
      const all = versesOf[w]; const some = new Set(); while (some.size < few) some.add(all[Math.floor(random() * all.length)]);
      versesOf[w] = [...some]; right.push(agrees(g, w)); const [x] = beside(w, g, Math.min(few, 3)); if (x) wrong.push(agrees(x, w)); versesOf[w] = all;
    }
    show(`${few} verse${few > 1 ? 's' : ''}: the right meaning`, right); show('   that of the word most often beside it', wrong);
  }
}

// The weaker label: a part found in the word's verses that also agrees for a linked word. To see what it is worth, take
// parts already confirmed for words in 5 to 9 verses, show it only a few of those verses, and offer it wrong parts too.
if (part === 4) {
  console.log('\nSupport from a linked word, for words in 5 to 9 verses with one to ask');
  const confirmed = new Map(ordinary.map(([w, g]) => { const r = parts(g, w); return [w, partsOf(g).filter((_, i) => r[i] === 'yes')]; }).filter(([, p]) => p.length));
  const asked = [...confirmed].filter(([w]) => versesOf[w].length >= 5 && versesOf[w].length <= 9 && linked[w].length);
  const offers = {
    'its own confirmed parts': asked.flatMap(([w, own]) => own.map((x) => [w, x])),
    'a random other word\'s': asked.map(([w], n) => [w, asked[(n * 7919 + 13) % asked.length][1][0]]),
    'that of the word most often beside it': asked.map(([w]) => [w, beside(w, meaning.get(w), 2)[0]]).filter(([, x]) => x).map(([w, x]) => [w, partsOf(x)[0]]),
    'another meaning of the linked word': asked.flatMap(([w]) => { const x = linked[w].flatMap((k) => confirmed.get(k) ?? []).find((p) => !overlap(meaning.get(w), p)); return x ? [[w, x]] : []; }),
  };
  for (const few of [1, 2, 3]) {
    const shown = new Map(asked.map(([w]) => { const some = new Set(); while (some.size < few) some.add(versesOf[w][Math.floor(random() * versesOf[w].length)]); return [w, [...some]]; }));
    for (const [name, list] of Object.entries(offers)) {
      const fair = list.filter(([w, x]) => stems(x).length && (name.startsWith('its') || !overlap(meaning.get(w), x)));
      const yes = fair.filter(([w, x]) => agrees.linked(x, w, linked[w], [], shown.get(w)).length).length;
      console.log(`${`${few} verse${few > 1 ? 's' : ''}: ${name}`.padEnd(56)}${String(fair.length).padStart(5)}   supported ${((100 * yes) / fair.length).toFixed(1)}%`);
    }
  }
  const open = ordinary.map(([w, g]) => { const r = parts(g, w); return [r.filter((x) => x !== 'yes' && x !== null).length, agrees.linked(g, w, linked[w], r).length]; });
  const sum = (i) => open.reduce((a, x) => a + x[i], 0);
  console.log(`Of ${sum(0)} parts that do not agree by themselves, a linked word supports ${sum(1)}`);
}

// What each version adds: the parts that only it confirms, found by leaving it out. A few parts go the other way.
if (part === 5 && ids.length > 1) {
  console.log('\nWhat each version adds, ordinary and grammar words together');
  const confirms = (list) => { const see = checker(built, list); return new Set(testable.flatMap(([w, g]) => see.parts(g, w).flatMap((r, i) => (r === 'yes' ? [`${w} ${i}`] : [])))); };
  const all = confirms(ids); console.log(`Parts confirmed with ${ids.join(', ')}: ${all.size}`);
  for (const id of ids) {
    const without = confirms(ids.filter((x) => x !== id)); const alone = confirms([id]);
    console.log(`${id.padEnd(10)}confirms ${alone.size} by itself; without it ${[...all].filter((x) => !without.has(x)).length} would be lost and ${[...without].filter((x) => !all.has(x)).length} gained`);
  }
}
