// Lists words with no Japanese meaning, most used first, with what the Kougo-yaku and Bungo-yaku say
// in their verses. The Freedom Bible is left out, so that it can check what is written from these. For whoever writes the meanings: npm run ja:worklist -- <least uses> <most uses>
// Each line: number, word, English senses, uses | Kougo-yaku terms with the verses they appear in | Bungo-yaku terms.
// Words that share a Strong's number end with "not:" and the others under it, whose senses do not belong here.
import { read, readBuilt } from './lib/built.mjs';
import { plainText } from './lib/witness.mjs';

const [least = 20, most = Infinity] = process.argv.slice(2).map(Number);
const { words, uses, versesOf: verses, wordsOf, version } = readBuilt(); const V = wordsOf.length;

/** Each verse's terms: kanji as the text sets them (with one letter of ending), and katakana. */
const terms = ['kougo', 'bungo'].map((id) => version(id).map((text) => {
  const found = id === 'kougo' ? [...text.matchAll(/\{([^|{}]+)\|[^{}]+\}([ぁ-ん]?)/g)].flatMap((m) => [m[1], m[1] + m[2]]) : plainText(text).match(/[\u3400-\u9fff々]{1,3}/g) ?? [];
  return new Set([...found, ...(text.match(/[ァ-ヴー]{2,}/g) ?? [])].map(plainText));
}));
const total = terms.map((list) => { const n = new Map(); for (const set of list) for (const t of set) n.set(t, (n.get(t) ?? 0) + 1); return n; });
const top = (i, t, n) => {
  const hits = new Map(); for (const v of verses[i]) for (const x of terms[t][v]) hits.set(x, (hits.get(x) ?? 0) + 1);
  const scored = [...hits].map(([x, k]) => [x, k, k * Math.log((k / verses[i].length) / (total[t].get(x) / V))]).filter(([, k]) => k > 1 || verses[i].length < 4).sort((a, b) => b[2] - a[2]);
  const kept = []; for (const s of scored) { if (!kept.some(([x]) => x.startsWith(s[0]) || s[0].startsWith(x))) kept.push(s); if (kept.length === n) break; }
  return kept.map(([x, k]) => `${x}${k}`).join(' ');
};
const shards = new Map();
const senses = (id) => {
  const file = `lexicon/${id[0]}${Math.floor(+id.slice(1, 5) / 250)}.json`; if (!shards.has(file)) shards.set(file, read(file));
  return [...new Set(shards.get(file)[id].senses.map((s) => s.gloss.replace(/^.*?: ?/, '').trim() || s.gloss))].slice(0, 5).join('; ');
};
const sharing = new Map(); words.id.forEach((id, i) => { const k = id.slice(0, 5); sharing.set(k, [...(sharing.get(k) ?? []), i]); });
const others = (id) => { const list = sharing.get(id.slice(0, 5)).filter((i) => words.id[i] !== id); return list.length ? ` | not: ${list.map((i) => `${words.id[i]} ${words.gloss[i]}`).join(', ')}` : ''; };
words.id.map((id, i) => ({ id, i, n: uses[i] })).filter(({ i, n }) => !words.ja[i] && n >= least && n <= most).sort((a, b) => b.n - a.n)
  .forEach(({ id, i, n }) => console.log([id, words.lemma[i], [words.gloss[i], senses(id)].filter((x, k, l) => l.indexOf(x) === k).join(' = '), n, `| ${top(i, 0, 4)} | ${top(i, 1, 2)}${others(id)}`].join(' ')));
