// Reads the built web back from public/data, for the scripts and tests that check it.
import { readFileSync } from 'node:fs';
import { DEV_ONLY } from './texts.mjs';
import { WITNESSES, linkedWords, witnesses } from './witness.mjs';

const load = (p) => JSON.parse(readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8'));
export const read = (p) => load(`public/data/${p}`);
/** One book of a version, from where the build put it. */
export const readBook = (id, book) => load(`${DEV_ONLY.includes(id) ? 'data/dev' : 'public/data'}/text/${id}/${book}.json`);
export function readBuilt() {
  const words = read('words.json'); const books = read('books.json');
  const bin = readFileSync(new URL('../../public/data/graph.bin', import.meta.url));
  const W = bin.readUInt32LE(0); const V = bin.readUInt32LE(4);
  const uses = Array.from({ length: W }, (_, i) => bin.readUInt32LE(16 + 4 * i));
  const versesOf = Array.from({ length: W }, () => []); const wordsOf = Array.from({ length: V }, () => []);
  const per = 16 + 4 * W + 4 * (W + V); let at = per + 2 * V;
  for (let v = 0; v < V; v++) for (let i = bin.readUInt16LE(per + 2 * v); i--; at += 2) {
    const w = bin.readUInt16LE(at); versesOf[w].push(v); wordsOf[v].push(w);
  }
  const relations = Array.from({ length: bin.readUInt32LE(12) }, (_, i) => [0, 2, 4].map((k) => bin.readUInt16LE(at + 6 * i + k)));
  const linked = linkedWords(relations, versesOf, (w) => words.role[w] === '0' && !'36'.includes(words.jaSource[w]));
  const version = (id) => books.flatMap((b) => readBook(id, b.id).text.flat());
  return { words, uses, versesOf, wordsOf, relations, linked, version };
}
/** The check the build runs on each draft. `ids`: fewer versions, to see what each one adds. */
export const checker = ({ version, versesOf, wordsOf }, ids = Object.keys(WITNESSES)) => witnesses(ids.map((id) => version(id).map(WITNESSES[id])), versesOf, wordsOf);
