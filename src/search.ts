import type { Graph } from './graph';
import type { Lang } from './i18n';

export type Hit = { type: 'word' | 'verse'; index: number };

/** Lower-case, no accents, vowel points or breathing marks; hiragana and katakana as typed. */
export function fold(s: string): string {
  return s.normalize('NFD').replace(/[\u0300-\u036f\u0591-\u05c7ʾʿ'’.־]/g, '').normalize('NFC').toLowerCase()
    .replaceAll('ς', 'σ').trim();
}

export class Search {
  private lemma: string[]; private translit: string[]; private gloss: string[]; private ja: string[];
  constructor(private g: Graph) {
    this.lemma = g.words.lemma.map(fold);
    this.translit = g.words.translit.map(fold);
    this.gloss = g.words.gloss.map(fold);
    this.ja = g.words.ja;
  }

  private verse(query: string): number {
    const m = /^(.+?)\s*(\d{1,3})(?:\s*[:：.章\s]\s*(\d{1,3}))?\s*節?$/.exec(query.normalize('NFKC').trim());
    if (!m) return -1;
    const squash = (s: string) => s.normalize('NFKC').toLowerCase().replace(/[\s.]/g, '');
    const name = squash(m[1]);
    const names = this.g.books.map((b) => [b.en, b.enShort, b.id, b.ja, b.jaShort].map(squash));
    let b = names.findIndex((n) => n.includes(name));
    if (b < 0 && (name.length >= 2)) b = names.findIndex((n) => n.some((x) => x.startsWith(name)));
    if (b < 0) return -1;
    // A one-chapter book may be cited by verse alone: Jude 3.
    return !m[3] && this.g.books[b].chapters.length === 1 ? this.g.verseAt(b, 1, +m[2]) : this.g.verseAt(b, +m[2], +(m[3] ?? 1));
  }

  run(query: string, lang: Lang, limit = 12): Hit[] {
    const q = fold(query);
    if (!q) return [];
    const hits: Hit[] = [];
    const v = this.verse(query);
    if (v >= 0) hits.push({ type: 'verse', index: v });
    const strong = /^([hg])0*(\d{1,4})([a-z]?)$/.exec(q);
    const number = strong && strong[1].toUpperCase() + strong[2].padStart(4, '0');
    const wordStart = new RegExp(`(^|[^\\p{L}])${q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'u');
    const scored: [number, number][] = [];
    for (let w = 0; w < this.g.wordCount; w++) {
      let s = 0;
      if (number) { if (this.g.words.id[w].startsWith(number)) s = 100; }
      else if (this.lemma[w] === q) s = 90;
      else if (this.ja[w] === query.trim() || this.gloss[w] === q) s = lang === 'ja' && this.ja[w] === query.trim() ? 85 : 80;
      else if (this.ja[w].split(/[・（]/).includes(query.trim())) s = 75;
      else if (this.translit[w] === q) s = 70;
      else if (this.lemma[w].startsWith(q)) s = 50;
      else if (q.length > 1 && wordStart.test(this.gloss[w])) s = 45;
      else if (q.length > 1 && this.translit[w].startsWith(q)) s = 40;
      else if (this.ja[w].includes(query.trim())) s = 35;
      if (s) scored.push([w, s + Math.log(1 + this.g.count[w])]);
    }
    scored.sort((a, b) => b[1] - a[1]);
    for (const [index] of scored.slice(0, limit - hits.length)) hits.push({ type: 'word', index });
    return hits;
  }
}
