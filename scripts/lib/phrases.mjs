// Japanese for what the source text has but the lexicon does not: a Hebrew preposition with a pronoun, such as לוֹ "to him",
// and the small parts joined to a Hebrew word, such as the "in" of בְּרֵאשִׁית.
import { readTable } from './glosses.mjs';

const letters = (form) => form.normalize('NFD').replace(/[^\u05d0-\u05ea]/g, '');
/** Whether a Hebrew "you" is several people. English does not show it. */
export const several = (form) => /(כ[םמןנ]|כון|כנה)$/.test(letters(form));

/** data/ja-phrases.tsv as a function: a form and its English → its Japanese, if there is one. `unused` names the lines never asked for. */
export function readPhrases(path) {
  const table = new Map(readTable(path, 2)); const left = new Set(table.keys());
  const find = (form, gloss) => {
    const key = [`${gloss} (מ)`, gloss].find((k, i) => table.has(k) && (i || /^ו?מ/.test(letters(form))));
    if (key === undefined) return undefined;
    left.delete(key); const ja = table.get(key);
    return several(form) ? ja.replaceAll('あなた', 'あなたがた') : ja;
  };
  return { find, unused: () => [...left] };
}

/** The English of a part as data/ja-parts.tsv has it. */
export const plainPart = (gloss) => {
  if (/\[[^\]]*belong/.test(gloss)) return 'belong to';
  if (/^\[about\]/.test(gloss)) return 'about to';
  return gloss.replace(/\[[^\]]*\]?/g, '').replace(/[<>?]/g, '').replace(/\bthe\b/g, '').replace(/\s+/g, ' ').trim().replace(/^its$/, 'it');
};
const PRONOUN = /^H90[234]\d$/;
/** What ties a pronoun to its word: whose, whom or who. After a preposition, nothing. */
const tie = (ja, tag, kind) => {
  const end = tag[3] === '4' ? 'が' : kind === 'V' ? (tag[3] === '3' ? 'を' : 'の') : 'NA'.includes(kind) ? 'の' : '';
  return ja === 'それ' && end === 'の' ? 'その' : ja + end;
};

/** data/ja-parts.tsv as a function: a word's parts → the Japanese of each, blank for the word itself. */
export function readParts(path) {
  const table = new Map(readTable(path, 3).map(([tag, en, ja]) => [`${tag} ${en}`, ja])); const left = new Set(table.keys());
  const find = (parts) => parts.map(({ tag, gloss, own }, i) => {
    if (own) return '';
    const key = [`${tag} ${plainPart(gloss)}`, `${tag} *`].find((k) => table.has(k));
    if (key === undefined) throw new Error(`${path} has nothing for ${tag} "${gloss}"`);
    left.delete(key);
    return PRONOUN.test(tag) ? tie(table.get(key), tag, parts.slice(0, i).findLast((p) => p.own)?.kind ?? '') : table.get(key);
  });
  return { find, unused: () => [...left] };
}
