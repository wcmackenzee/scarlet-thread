// Writes data/freedom-words.tsv and data/bungo-words.tsv: which source word stands behind each word of two Japanese Bibles.
// npm run match:ja, after npm run data. It takes about 40 s, so the result is kept and the build only reads it.
import { execFile } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { read, readBook } from './lib/built.mjs';
import { MATCHED, matchWords } from './lib/match.mjs';

const only = process.argv[2];
if (!only) { // each version by itself, at the same time
  const all = await Promise.all(Object.keys(MATCHED).map((id) => promisify(execFile)(process.execPath, ['--max-old-space-size=4000', fileURLToPath(import.meta.url), id])));
  process.stdout.write(all.map((x) => x.stdout).join(''));
} else {
  const verses = [];
  for (const { id } of read('books.json')) {
    const { text } = readBook(only, id);
    read(`source/${id}.json`).forEach((chapter, c) => chapter.forEach((tokens, v) => { if (text[c][v]) verses.push({ at: `${id} ${c + 1}:${v + 1}`, text: text[c][v], tokens }); }));
  }
  const ties = matchWords(verses, read('words.json')); const title = { freedom: 'フリーダム・バイブル', bungo: '文語訳' }[only];
  writeFileSync(new URL(`../data/${MATCHED[only]}`, import.meta.url), `# Which source word stands behind each word of the ${title}. Matched by a computer with scripts/match-japanese.mjs: unfinished,
# not reviewed by a person, and wrong in places. Words it could not match with some confidence are left out.
# TAB after the verse and after its length in characters; then for each tie where the word starts and ends in the verse,
# and after the colon the place of the source word, all counted from 0.
# Licence: CC BY 4.0, crediting Scarlet Thread and STEPBible.org: see data/LICENSE.md.
${verses.flatMap((v, i) => (ties[i].length ? [`${v.at}\t${v.text.length}\t${ties[i].map((t) => `${t.from}-${t.to}:${t.place}`).join(' ')}\n`] : [])).join('')}`);
  console.log(`${title}: ${ties.flat().length} ties in ${ties.filter((t) => t.length).length} of ${verses.length} verses`);
}
