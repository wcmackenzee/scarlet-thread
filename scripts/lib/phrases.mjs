// Japanese for what the source text has but the lexicon does not: a Hebrew preposition with a pronoun, such as לוֹ "to him".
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
