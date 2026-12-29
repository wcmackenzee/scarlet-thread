// Imports your own Japanese entries from a nihongo-strongs-builder database:
//   npm run import:strongs -- ../nihongo-strongs-builder/strongs.db
// Entries still marked [未訳] are skipped. Existing entries are kept unless the database has a newer one.
import { DatabaseSync } from 'node:sqlite';
import { writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readOwn } from './lib/glosses.mjs';

const path = process.argv[2];
if (!path) { console.error('usage: npm run import:strongs -- <path to strongs.db>'); process.exit(1); }
const file = join(dirname(fileURLToPath(import.meta.url)), '../data/ja-lexicon.json');
const entries = readOwn(file);
const db = new DatabaseSync(path, { readOnly: true });
let n = 0;
for (const r of db.prepare('SELECT strongs_number, jp_translation, jp_definition FROM concordance').all()) {
  if (!r.jp_translation.trim() || r.jp_translation.includes('[未訳]')) continue;
  const id = r.strongs_number[0].toUpperCase() + String(+r.strongs_number.slice(1)).padStart(4, '0');
  entries[id] = { gloss: r.jp_translation.trim(), definition: r.jp_definition.replace('[未定義]', '').trim() };
  n++;
}
db.close();
const sorted = Object.fromEntries(Object.entries(entries).sort(([a], [b]) => a.localeCompare(b, 'en')));
writeFileSync(file, `${JSON.stringify(sorted, null, 2)}\n`);
console.log(`${n} entries imported, ${Object.keys(sorted).length} in all`);
