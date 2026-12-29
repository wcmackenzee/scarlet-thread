// Japanese glosses. Four sources, best first:
//   1. data/ja-lexicon.json   written by the project owner (npm run import:strongs)
//   2. data/ja-glosses.tsv    short drafts for the most frequent words
//   3. data/ja-names.tsv      names set by hand, each with a verse of a Japanese Bible that has it
//   4. names, found by matching each name's verses against the katakana in the Kougo-yaku
import { existsSync, readFileSync } from 'node:fs';

const KANA = {
  ア: 'a', イ: 'i', ウ: 'u', エ: 'e', オ: 'o', カ: 'ka', キ: 'ki', ク: 'ku', ケ: 'ke', コ: 'ko',
  ガ: 'ga', ギ: 'gi', グ: 'gu', ゲ: 'ge', ゴ: 'go', サ: 'sa', シ: 'si', ス: 'su', セ: 'se', ソ: 'so',
  ザ: 'za', ジ: 'zi', ズ: 'zu', ゼ: 'ze', ゾ: 'zo', タ: 'ta', チ: 'ti', ツ: 'tu', テ: 'te', ト: 'to',
  ダ: 'da', ヂ: 'di', ヅ: 'du', デ: 'de', ド: 'do', ナ: 'na', ニ: 'ni', ヌ: 'nu', ネ: 'ne', ノ: 'no',
  ハ: 'ha', ヒ: 'hi', フ: 'fu', ヘ: 'he', ホ: 'ho', バ: 'ba', ビ: 'bi', ブ: 'bu', ベ: 'be', ボ: 'bo',
  パ: 'pa', ピ: 'pi', プ: 'pu', ペ: 'pe', ポ: 'po', マ: 'ma', ミ: 'mi', ム: 'mu', メ: 'me', モ: 'mo',
  ヤ: 'ya', ユ: 'yu', ヨ: 'yo', ラ: 'ra', リ: 'ri', ル: 'ru', レ: 're', ロ: 'ro', ワ: 'wa', ヱ: 'e',
  ン: 'n', ヴ: 'vu',
};
/** Reduces a name to consonant classes, so エルサレム and Jerusalem look alike. */
export function skeleton(s) {
  const latin = [...s].map((ch) => KANA[ch] ?? ch).join('')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  return latin
    .replace(/ch|kh|q|c|g|x/g, 'k').replace(/ph|p|f/g, 'p').replace(/th|t|d/g, 't')
    .replace(/sh|ts|tz|s|z/g, 's').replace(/v|b/g, 'b').replace(/l|r/g, 'r').replace(/m|n/g, 'n')
    .replace(/[^kptsbrn]/g, '').replace(/(.)\1+/g, '$1');
}
export function likeness(a, b) {
  const x = skeleton(a); const y = skeleton(b);
  if (!x || !y) return x === y ? 1 : 0;
  let prev = Array.from({ length: y.length + 1 }, (_, i) => i);
  for (let i = 1; i <= x.length; i++) {
    const row = [i];
    for (let j = 1; j <= y.length; j++) {
      row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (x[i - 1] === y[j - 1] ? 0 : 1));
    }
    prev = row;
  }
  return 1 - prev[y.length] / Math.max(x.length, y.length);
}

/** names: [{ id, gloss, translit, verses:Set }], verseText: verse index → Kougo-yaku text */
export function matchNames(names, verseText) {
  const where = new Map();
  verseText.forEach((text, v) => {
    // A name of several words (オベデ・エドム) counts both whole and in its pieces.
    for (const kana of new Set([...text.match(/[ァ-ヴー]{2,}/g) ?? [], ...text.match(/[ァ-ヴー]+(?:・[ァ-ヴー]+)+/g) ?? []])) {
      if (!where.has(kana)) where.set(kana, new Set());
      where.get(kana).add(v);
    }
  });
  const inVerse = new Map();
  for (const [kana, vs] of where) for (const v of vs) {
    if (!inVerse.has(v)) inVerse.set(v, []);
    inVerse.get(v).push(kana);
  }
  const found = new Map();
  for (const name of names) {
    const shared = new Map();
    for (const v of name.verses) for (const k of inVerse.get(v) ?? []) shared.set(k, (shared.get(k) ?? 0) + 1);
    const scored = [...shared].map(([kana, n]) => {
      const cover = n / name.verses.size;
      const dice = (2 * n) / (name.verses.size + where.get(kana).size);
      const like = Math.max(likeness(kana, name.gloss), likeness(kana, name.translit));
      return { kana, score: like * (0.5 * cover + 0.5 * dice), like, cover };
    }).sort((x, y) => y.score - x.score);
    const best = scored[0];
    // Another spelling of the same name (ベテレホブ, ベテ・レホブ), or a piece of it, is no rival.
    const bare = (kana) => kana.replaceAll('・', '');
    const second = scored.find((x) => !bare(x.kana).includes(bare(best.kana)) && !bare(best.kana).includes(bare(x.kana)))?.score ?? 0;
    if (best && best.like >= 0.66 && best.cover >= 0.5 && best.score > second * 1.08) found.set(name.id, best.kana);
  }
  return found;
}

export function readDrafts(path) {
  const out = new Map();
  if (!existsSync(path)) return out;
  for (const line of readFileSync(path, 'utf8').split('\n')) {
    if (!line || line.startsWith('#')) continue;
    const [id, gloss] = line.split('\t');
    out.set(id, gloss);
  }
  return out;
}
/** A table with tabs and # comments: its rows, each of `width` cells. */
export const readTable = (path, width) => readFileSync(path, 'utf8').split('\n').filter((l) => l && !l.startsWith('#')).map((line) => {
  const cells = line.split('\t');
  if (cells.length !== width || cells.some((c) => !c)) throw new Error(`${path}: expected ${width} cells in "${line}"`);
  return cells;
});
export const readOwn = (path) => (existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : {});
