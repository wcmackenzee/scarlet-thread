// The dictionary entries' phrases that have no Japanese yet, for whoever translates them.
//   npm run ja:entries -- 200          lists the phrases that the words used 200 times or more still need
//   npm run ja:entries -- G0026,H7965  the same for these words
//   npm run ja:entries -- --add FILE   adds translations to data/ja-entries.tsv: "number<TAB>Japanese" lines,
//                                      with the numbers of the last list
//   npm run ja:entries                 says how many entries are done, and which translations no entry uses
// It reads what npm run data built, and data/ja-entries.tsv as it is now.
// Each phrase is listed under the most used word that has it ("# number, word, English, Japanese (uses)").
// {1}, {2} … stand for references, names with a number, and Greek and Hebrew words. Each must be in the Japanese once.
// For a translation that suits one word only, write "H5414:the phrase<TAB>Japanese" instead of the number.
// "| Bebai=ベバイ" after a phrase gives the names in it as the site writes them,
// and "| also: H1234 …" other words with the same phrase, which it must suit too.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { read, readBuilt } from './lib/built.mjs';
import { ENTRY_FILE, faulty, firstMeaning, japaneseEntries, readPhrases, writePhrases } from './lib/entries.mjs';
import { readLexicon } from './lib/tagged.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const file = join(root, ENTRY_FILE); const list = join(root, 'data/dev/ja-entries-list.json');
const [first, second] = process.argv.slice(2); const phrases = readPhrases(file);
if (first === '--add') {
  const keys = JSON.parse(readFileSync(list, 'utf8')); let bad = 0; let added = 0;
  for (const line of readFileSync(second, 'utf8').split('\n')) {
    if (!line.trim()) continue;
    const [n, ja, more] = line.split('\t'); const own = n.match(/^([HG]\d{4}:)(.*)$/); const key = own ? own[2] : keys[n];
    const fault = !key ? 'no such number' : more !== undefined ? 'two TABs' : faulty(key, ja ?? '');
    if (fault) { console.error(`${n}: ${fault}${key ? `\n    ${key}\n    ${ja}` : ''}`); bad++; continue; }
    phrases.set((own?.[1] ?? '') + key, ja.trim()); added++;
  }
  writePhrases(file, phrases); console.log(`${added} added, ${bad} refused`);
  process.exitCode = bad ? 1 : 0;
} else {
  const { words, uses } = readBuilt(); const index = new Map(words.id.map((id, i) => [id, i])); const shards = new Map();
  const entryOf = (id) => { const f = `lexicon/${id[0]}${Math.floor(+id.slice(1, 5) / 250)}.json`; if (!shards.has(f)) shards.set(f, read(f)); return shards.get(f)[id]; };
  const byNumber = new Map(); const lexicon = readLexicon(join(root, 'data/raw')); for (const e of lexicon.values()) if (!byNumber.has(e.tag.slice(0, 5))) byNumber.set(e.tag.slice(0, 5), e);
  const { said, missing, stale } = japaneseEntries(
    words.id.map((id, i) => ({ id, lemma: words.lemma[i], gloss: words.gloss[i], ja: words.ja[i], count: uses[i], senses: entryOf(id).senses })),
    (tag) => { const i = index.get((lexicon.get(tag) ?? byNumber.get(tag.slice(0, 5)))?.node); return i === undefined ? '' : firstMeaning(words.ja[i], words.gloss[i]); }, phrases,
  );
  if (stale.length) console.error(`no entry has these phrases, and the build will stop at them: ${stale.join(' | ')}`);
  if (first === undefined) {
    const total = uses.reduce((a, b) => a + b); const done = said.flatMap((x, i) => (x ? [i] : []));
    console.log(`${done.length} of ${said.length} entries are in Japanese (${(100 * done.reduce((a, i) => a + uses[i], 0) / total).toFixed(1)}% of all word uses); ${missing.length} phrases to go`);
  } else {
    const ids = /^[GH]/.test(first) && first.split(','); let last;
    const wanted = ids ? missing.filter(({ users }) => users.some((w) => ids.includes(w.id))) : missing.filter(({ word }) => word.count >= +first);
    mkdirSync(dirname(list), { recursive: true }); writeFileSync(list, JSON.stringify(wanted.map(({ key }) => key)));
    wanted.forEach(({ key, word: w, names, others }, n) => {
      if (w !== last) console.log(`# ${w.id} ${w.lemma} ${w.gloss} ${w.ja} (${w.count})`); last = w;
      console.log([`${n}\t${key}`, names.join(' '), others.length && `also: ${others.slice(0, 2).map((o) => `${o.id.slice(0, 5)} ${(o.ja || o.gloss).split('・')[0]}`).join('; ')}`].filter(Boolean).join(' | '));
    });
  }
}
