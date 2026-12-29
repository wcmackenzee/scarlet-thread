// How strongly each thread shows while nothing is chosen. All threads drawn alike would only show
// where the most of them overlap: Daniel, whose Aramaic words nearly all stand at Babylon and Susa,
// would outshine Romans at Rome or Jonah at Nineveh, though they are tied to their places as closely.
import type { Graph } from './graph';

type Web = Pick<Graph, 'wordCount' | 'versesOf' | 'role' | 'xy' | 'verseBook' | 'books' | 'map'>;
export interface Bundle { book: number; place: string; threads: number; share: number; times: number; density: number; weight: number }
export interface Resting { word: number; verse: number; weight: number }

/** Threads of words used a handful of times: they carry the local shape. */
const FEW = 2; const MANY = 30;
/** How near a place's name a word must stand to count as being there. */
const AT = 130;
/** A book belongs to a place if at least this share of its threads go there, and this many times what is usual. */
const SHARE = 0.08; const TIMES = 3;

export function resting(g: Web): { threads: Resting[]; bundles: Bundle[] } {
  const threads: (Resting & { key: string })[] = []; const bundles = new Map<string, Bundle>();
  const perBook = new Map<number, number>(); const perPlace = new Map<string, number>();
  const add = <K>(map: Map<K, number>, key: K) => map.set(key, (map.get(key) ?? 0) + 1);
  for (let word = 0; word < g.wordCount; word++) {
    const verses = g.versesOf(word); if (verses.length < FEW || verses.length > MANY) continue;
    const x = g.xy[word * 2]; const y = g.xy[word * 2 + 1];
    // Grammar words stand along the ring, and scattered words far from any name: at no place.
    const far = (n: { x: number; y: number }) => Math.hypot(n.x - x, n.y - y);
    const near = g.map.names.reduce((a, b) => (far(b) < far(a) ? b : a)); const place = g.role(word) === 1 || far(near) > AT ? '' : near.en;
    for (const verse of verses) {
      const book = g.verseBook[verse]; const key = `${book} ${place}`; threads.push({ word, verse, weight: 1, key });
      add(perBook, book); add(perPlace, place);
      const b = bundles.get(key); if (b) b.threads++; else bundles.set(key, { book, place, threads: 1, share: 0, times: 0, density: 0, weight: 1 });
    }
  }
  for (const b of bundles.values()) {
    const [from, to] = g.books[b.book].angles;
    b.share = b.threads / perBook.get(b.book)!; b.times = (b.share * threads.length) / perPlace.get(b.place)!;
    b.density = b.threads / Math.max(20, 1000 * (to - from));
    // Bundles that mark a book's own place are brought closer together in strength, and keep their order.
    if (b.place && b.share >= SHARE && b.times >= TIMES) b.weight = Math.min(4, (4.5 * b.density ** 0.24) / b.density);
  }
  // One screen level is about the faintest a thread can be, so a bundle is weakened by leaving threads out.
  const drawn = new Map<string, number>();
  const kept = threads.flatMap(({ key, ...t }) => {
    const { weight } = bundles.get(key)!; if (weight >= 1) return [{ ...t, weight }];
    const n = drawn.get(key) ?? 0; drawn.set(key, n + 1); return Math.floor((n + 1) * weight) > Math.floor(n * weight) ? [t] : [];
  });
  return { threads: kept, bundles: [...bundles.values()] };
}
