// Ties each phrase of the Berean Standard Bible to the source words behind it.
import { readFileSync } from 'node:fs';

/** The words of an English text, without punctuation or case. */
export const wordsOf = (text) => text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];

// Without accents, vowel points, and the letters for paragraphs that follow the last word of a Hebrew verse.
const letters = (form) => form.split('׃')[0].normalize('NFD').replace(/\p{M}/gu, '').replace(/[^\p{L}]/gu, '').toLowerCase();
const distance = (a, b) => {
  let row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) { const next = [i]; for (let j = 1; j <= b.length; j++) next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); row = next; }
  return row[b.length];
};

/**
 * Pairs the words of two editions of a verse: [our place → theirs]. The same words in the same order first; then, in what
 * lies between, words that are the same, have the same Strong's number, or are spelt nearly alike.
 */
export function pairWords(ours, theirs) {
  const a = ours.map((w) => letters(w.form)); const b = theirs.map((w) => letters(w.form));
  const best = Array.from({ length: a.length + 1 }, () => new Uint16Array(b.length + 1));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) best[i][j] = a[i] === b[j] ? best[i + 1][j + 1] + 1 : Math.max(best[i + 1][j], best[i][j + 1]);
  const pairs = new Map(); const gaps = []; let gap = [[], []];
  for (let i = 0, j = 0; i < a.length || j < b.length;) {
    if (i < a.length && j < b.length && a[i] === b[j]) { pairs.set(i++, j++); gaps.push(gap); gap = [[], []]; }
    else if (j >= b.length || (i < a.length && best[i + 1][j] >= best[i][j + 1])) gap[0].push(i++); else gap[1].push(j++);
  }
  gaps.push(gap);
  const alike = [
    (i, j) => a[i] === b[j],
    (i, j) => theirs[j].strongs && ours[i].strongs.includes(theirs[j].strongs),
    (i, j) => distance(a[i], b[j]) * 3 <= Math.max(a[i].length, b[j].length),
  ];
  for (const same of alike) {
    for (const [mine, other] of [...gaps, [gaps.flatMap((g) => g[0]), gaps.flatMap((g) => g[1])]]) for (const i of mine) {
      if (pairs.has(i)) continue;
      const j = other.find((x) => same(i, x) && ![...pairs.values()].includes(x)); if (j !== undefined) pairs.set(i, j);
    }
  }
  return pairs;
}

/** data/bsb-words.tsv: "Gen 1:1" → its phrases, [how many English words, ...places of the source words]. */
export const readOrder = (path) => new Map(readFileSync(path, 'utf8').split('\n').filter((l) => l && !l.startsWith('#')).map((line) => {
  const [at, phrases] = line.split('\t');
  return [at, phrases.split(' ').map((p) => { const [n, places] = p.split(':'); return [+n, ...(places ? places.split(',').map(Number) : [])]; })];
}));

/** The phrases with the place in the text where each ends, instead of its number of words: [end, ...places]. */
export function phraseEnds(text, phrases, at) {
  const words = [...text.matchAll(/[\p{L}\p{N}]+/gu)].map((m) => [m.index, m.index + m[0].length]); let n = 0;
  const ends = phrases.map(([count, ...places]) => {
    n += count;
    if (n === 0) return [0, ...places];
    if (n >= words.length) return [text.length, ...places];
    // Up to the last space or dash before the next word, so that an opening quotation mark goes with what it opens.
    const from = words[n - 1][1]; const cut = Math.max(...[' ', '—'].map((c) => text.lastIndexOf(c, words[n][0] - 1))) + 1;
    return [cut > from ? cut : words[n][0], ...places];
  });
  if (n !== words.length) throw new Error(`data/bsb-words.tsv: ${at} has ${words.length} words, not ${n}. Run "npm run import:bsb" again.`);
  return ends;
}
