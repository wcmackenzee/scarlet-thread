// Writes data/bsb-words.tsv: which source words stand behind each phrase of the Berean Standard Bible.
// npm run import:bsb -- FILE, with the publisher's https://bereanbible.com/bsb_tables.tsv and after npm run data.
import { createReadStream, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { read, readBook } from './lib/built.mjs';
import { pairWords, wordsOf } from './lib/order.mjs';

const books = read('books.json'); const ids = read('words.json').id;
const named = new Map(books.map((b) => [b.en, b])); named.set('Psalm', named.get('Psalms')); named.set('Song of Solomon', named.get('Song of Solomon') ?? named.get('Song of Songs'));

// The table has a row for each source word, and names the verse only on its first.
const rows = new Map(); let verse; let first = true;
for await (const line of createInterface({ input: createReadStream(process.argv[2]) })) {
  if (first) { first = false; continue; }
  const c = line.split('\t'); verse = c[12]?.trim() || verse;
  const row = { at: +c[0] || +c[1] || 0, order: +c[2] || 0, form: (c[5] ?? '').trim(), strongs: +(c[10] || c[11]) || 0, text: (c[18] ?? '').trim() };
  if (row.form || row.text) { if (!rows.has(verse)) rows.set(verse, []); rows.get(verse).push(row); }
}

const out = []; const odd = []; const count = { ours: 0, paired: 0, phrases: 0, verses: 0 };
for (const book of books) {
  const source = read(`source/${book.id}.json`); const { text } = readBook('bsb', book.id);
  const name = [...named].filter(([, b]) => b === book).map(([n]) => n).find((n) => rows.has(`${n} 1:1`));
  source.forEach((chapter, c) => chapter.forEach((tokens, v) => {
    const at = `${book.id} ${c + 1}:${v + 1}`; const said = wordsOf(text[c][v]); const theirs = (rows.get(`${name} ${c + 1}:${v + 1}`) ?? []);
    if (!said.length) return; // a verse the BSB leaves out
    const inSource = theirs.filter((r) => r.form).sort((a, b) => a.at - b.at);
    const pairs = pairWords(tokens.map(([form, , , ...w]) => ({ form, strongs: w.map((i) => +ids[i].slice(1, 5)) })), inSource);
    count.ours += tokens.length; count.paired += pairs.size; count.verses++;
    const ours = new Map([...pairs].map(([i, j]) => [inSource[j], i]));

    // Phrases in the order of the English: [how many of its words, ...our words behind it]. "vvv" shares the phrase
    // after it and ". . ." the one before it; "-" is not translated, and has a phrase of no words.
    const phrases = []; let wait = [];
    for (const row of theirs.sort((a, b) => a.order - b.order)) {
      const mine = ours.has(row) ? [ours.get(row)] : []; const words = wordsOf(row.text.replace(/vvv|\. \. \./g, ' '));
      if (words.length) { phrases.push({ words, tokens: [...wait, ...mine] }); wait = []; }
      else if (row.text.includes('vvv')) wait.push(...mine);
      else if (row.text.includes('. . .') && phrases.some((p) => p.words.length)) phrases.findLast((p) => p.words.length).tokens.push(...mine);
      else if (mine.length) phrases.push({ words: [], tokens: mine });
    }
    if (wait.length) phrases.push({ words: [], tokens: wait });
    if (phrases.flatMap((p) => p.words).join(' ') !== said.join(' ')) { odd.push(at); return; }
    // Words only our text has go after the word before them.
    tokens.forEach((_, i) => {
      if (phrases.some((p) => p.tokens.includes(i))) return;
      const near = phrases.findLastIndex((p) => p.tokens.includes(i - 1)); phrases.splice(near + 1, 0, { words: [], tokens: [i] });
    });
    count.phrases += phrases.filter((p) => p.words.length).length;
    out.push(`${at}\t${phrases.map((p) => `${p.words.length}:${p.tokens.sort((a, b) => a - b).join(',')}`).join(' ')}`);
  }));
}
writeFileSync(new URL('../data/bsb-words.tsv', import.meta.url), `# Which source words stand behind each phrase of the Berean Standard Bible, in the order of the English.
# Written by scripts/import-bsb-tables.mjs from the publisher's translation tables, https://bereanbible.com/bsb_tables.tsv,
# dated ${process.argv[3] ?? 'unknown'}, which are in the public domain. TAB after the verse; then for each phrase how many English words it has,
# a colon, and the places of the source words in the verse, counted from 0. A phrase of 0 words: not translated,
# or not in the text the BSB follows.
${out.join('\n')}
`);
console.log(count, `${(100 * count.paired / count.ours).toFixed(1)}% of the source words paired`); console.log(`${odd.length} verses left out, as the table's English differs from data/bsb.txt: ${odd.join(', ')}`);
