// Loads the web: every word, every verse, and the threads between them.
import type { Lang, VersionId } from './i18n';
import type { HebrewRun } from './links';
import type { Role } from './size';

export interface Book { id: string; en: string; enShort: string; ja: string; jaShort: string; chapters: number[]; angles: [number, number]; hebrew?: HebrewRun[] }
declare const __DATA_VERSION__: string; // see vite.config.mjs
const address = (path: string) => `/data/${path}?v=${__DATA_VERSION__}`;

export interface Words { id: string[]; lemma: string[]; translit: string[]; gloss: string[]; ja: string[]; jaSource: string; jaParts: Record<string, number[]>; jaLinked: Record<string, number[]>; role: string; step: string; aramaic: number[] }
/** The map inside the ring. Outlines and lines run [x, y, x, y, …]. */
export interface WorldMap {
  coast: number[][]; clusters: { greek: number; words: number; loops: number[][] }[]; grid: number[][];
  names: { x: number; y: number; above?: number; en: string; ja: string; rank: 0 | 1 | 2 }[]; // a town or district, a land, Jerusalem
  sections: { en: string; ja: string; angles: [number, number] }[]; // the parts of the Bible, round the ring
}
export type Kin = { word: number; kind: 0 | 1 | 2 | 3 }; // septuagint, borrowed, aramaic, related
export interface BookText { text: string[][]; merged?: Record<string, string> }
/** A piece of the source text, with its words in the web. A "/" divides the parts of a Hebrew word.
 *  The Japanese is blank for the word itself, whose meaning is in `Words`. */
export type Token = [form: string, gloss: string, ja: string, ...words: number[]];
export interface Entry { senses: { gloss: string; n: number; text: string; ja?: string; head?: string }[]; more: number; ja?: string }

const cache = new Map<string, Promise<unknown>>();
function json<T>(path: string): Promise<T> {
  let hit = cache.get(path) as Promise<T> | undefined;
  if (!hit) {
    hit = fetch(address(path)).then((r) => {
      if (!r.ok) throw new Error(`${path}: ${r.status}`);
      return r.json() as Promise<T>;
    });
    hit.catch(() => cache.delete(path)); // allow a retry
    cache.set(path, hit);
  }
  return hit;
}

export class Graph {
  readonly wordCount: number;
  readonly verseCount: number;
  readonly count: Uint32Array; // occurrences of each word
  readonly xy: Float32Array; // words, then verses
  readonly verseFrom: Uint32Array; // verse → start in verseWords
  readonly verseWords: Uint16Array;
  readonly wordFrom: Uint32Array; // word → start in wordVerses
  readonly wordVerses: Uint32Array;
  readonly kin: Kin[][];
  readonly verseBook: Uint8Array;
  readonly verseChapter: Uint8Array;
  readonly verseNumber: Uint8Array;
  readonly bookFrom: number[] = [];
  readonly aramaic: Set<number>;

  constructor(buffer: ArrayBuffer, readonly words: Words, readonly books: Book[], readonly map: WorldMap) {
    let at = 0;
    const take = <T>(Type: { new (b: ArrayBuffer, o: number, n: number): T; BYTES_PER_ELEMENT: number }, n: number) => {
      const view = new Type(buffer, at, n);
      at += n * Type.BYTES_PER_ELEMENT;
      return view;
    };
    const [W, V, L, R] = take(Uint32Array, 4);
    this.wordCount = W; this.verseCount = V;
    this.count = take(Uint32Array, W);
    this.xy = Float32Array.from(take(Int16Array, (W + V) * 2), (q) => q / 16);
    const perVerse = take(Uint16Array, V);
    this.verseWords = take(Uint16Array, L);
    const rel = take(Uint16Array, R * 3);

    this.verseFrom = new Uint32Array(V + 1);
    for (let v = 0; v < V; v++) this.verseFrom[v + 1] = this.verseFrom[v] + perVerse[v];
    this.wordFrom = new Uint32Array(W + 1);
    for (const w of this.verseWords) this.wordFrom[w + 1]++;
    for (let w = 0; w < W; w++) this.wordFrom[w + 1] += this.wordFrom[w];
    this.wordVerses = new Uint32Array(L);
    const next = this.wordFrom.slice();
    for (let v = 0; v < V; v++) for (let i = this.verseFrom[v]; i < this.verseFrom[v + 1]; i++) this.wordVerses[next[this.verseWords[i]]++] = v;

    this.kin = Array.from({ length: W }, () => []);
    for (let i = 0; i < rel.length; i += 3) {
      const kind = rel[i + 2] as Kin['kind'];
      this.kin[rel[i]].push({ word: rel[i + 1], kind });
      this.kin[rel[i + 1]].push({ word: rel[i], kind });
    }
    for (const list of this.kin) list.sort((a, b) => a.kind - b.kind || this.count[b.word] - this.count[a.word]);

    this.verseBook = new Uint8Array(V); this.verseChapter = new Uint8Array(V); this.verseNumber = new Uint8Array(V);
    let v = 0;
    books.forEach((book, b) => {
      this.bookFrom.push(v);
      book.chapters.forEach((n, c) => {
        for (let i = 1; i <= n; i++, v++) { this.verseBook[v] = b; this.verseChapter[v] = c + 1; this.verseNumber[v] = i; }
      });
    });
    this.aramaic = new Set(words.aramaic);
  }

  static async load(): Promise<Graph> {
    const [buffer, words, books, map] = await Promise.all([
      fetch(address('graph.bin')).then((r) => { if (!r.ok) throw new Error(`graph: ${r.status}`); return r.arrayBuffer(); }),
      json<Words>('words.json'), json<Book[]>('books.json'), json<WorldMap>('map.json'),
    ]);
    return new Graph(buffer, words, books, map);
  }

  role(w: number) { return +this.words.role[w] as Role; }
  isGreek(w: number) { return this.words.id[w][0] === 'G'; }
  versesOf(w: number) { return this.wordVerses.subarray(this.wordFrom[w], this.wordFrom[w + 1]); }
  wordsOf(v: number) { return this.verseWords.subarray(this.verseFrom[v], this.verseFrom[v + 1]); }
  wordById(id: string) { return this.words.id.indexOf(id); }
  /** The reader's language where we have it, English otherwise. */
  gloss(w: number, lang: Lang) { return (lang === 'ja' && this.words.ja[w]) || this.words.gloss[w]; }

  verseAt(b: number, c: number, n: number): number {
    const book = this.books[b];
    if (!book || !(n >= 1 && n <= (book.chapters[c - 1] ?? 0))) return -1;
    return this.bookFrom[b] + book.chapters.slice(0, c - 1).reduce((x, y) => x + y, 0) + n - 1;
  }
  verseById(id: string): number {
    const [book, c, n] = id.split('.');
    return this.verseAt(this.books.findIndex((b) => b.id === book), +c, +n);
  }
  verseId(v: number) { return `${this.books[this.verseBook[v]].id}.${this.verseChapter[v]}.${this.verseNumber[v]}`; }
  verseLabel(v: number, lang: Lang, short = false, number?: string) {
    const b = this.books[this.verseBook[v]];
    const name = lang === 'ja' ? (short ? b.jaShort : b.ja) : (short ? b.enShort : b.en);
    return `${name} ${this.verseChapter[v]}:${number ?? this.verseNumber[v]}`;
  }

  text(version: VersionId, book: number) { return json<BookText>(`text/${version}/${this.books[book].id}.json`); }
  /** The phrases of the BSB, with the words behind each: [where it ends in the verse, ...places of the words]. 0: not known. */
  order(book: number) { return json<(number[][] | 0)[][]>(`order/${this.books[book].id}.json`); }
  /** The words of a Japanese version with the source word behind each: [length of the verse, [from, to, place], ...]. 0: none known. */
  match(version: VersionId, book: number) { return json<([number, ...number[][]] | 0)[][]>(`match/${version}/${this.books[book].id}.json`); }
  source(book: number) { return json<Token[][][]>(`source/${this.books[book].id}.json`); }
  async entry(w: number): Promise<Entry> {
    const id = this.words.id[w];
    const shard = await json<Record<string, Entry>>(`lexicon/${id[0]}${Math.floor(+id.slice(1, 5) / 250)}.json`);
    return shard[id];
  }
}
