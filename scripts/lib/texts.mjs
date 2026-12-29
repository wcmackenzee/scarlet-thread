// Reads the five Bible versions onto one verse grid: the KJV's 31,102 verses.
import { readFileSync } from 'node:fs';
import { BOOKS, NT_START, byOsis } from './books.mjs';

/**
 * Versions for work on the project only: the site must not carry them. The Kougo-yaku may still be
 * in copyright in the United States. These are kept out of public/, and a build that finds one stops.
 */
export const DEV_ONLY = ['kougo'];

const key = (b, c, v) => `${b}.${c}.${v}`;

/** OSIS XML → Map("book.chapter.verse" → { text, refs }). Furigana become {漢字|かな}. */
function readOsis(path) {
  const xml = readFileSync(path, 'utf8')
    .replace(/<header>[\s\S]*?<\/header>/, '')
    .replace(/<note\b[\s\S]*?<\/note>/g, '');
  const verses = new Map();
  let current = null; // the ids of the open verse
  let title = null; // text of an open psalm title
  let pendingTitle = '';
  let skipping = false;
  let ruby = null;
  for (const [, tag, text] of xml.matchAll(/<([^>]+)>|([^<]+)/g)) {
    if (text !== undefined) {
      if (skipping) continue;
      const piece = ruby ? `{${text}|${ruby}}` : text;
      if (title !== null) title += piece;
      else if (current) verses.get(current[0]).text += piece;
      continue;
    }
    if (/^verse\b/.test(tag)) {
      const id = tag.match(/\sosisID="([^"]+)"/);
      // This KJV also carries the Apocrypha, which the tagged sources do not cover.
      if (!id || /\seID=/.test(tag) || !byOsis.has(id[1].split('.')[0])) { current = null; continue; }
      current = id[1].split(' ').map((ref) => {
        const [book, c, v] = ref.replace(/!.*/, '').split('.'); // Exod.22.3!a, !b: one verse in parts
        return key(byOsis.get(book), +c, +v);
      });
      if (verses.has(current[0]) && id[1].includes('!')) continue; // a later part: append
      const verse = { text: '', refs: current, title: pendingTitle.trim() };
      pendingTitle = '';
      for (const k of current) verses.set(k, verse);
    } else if (tag === '/verse') current = null;
    else if (/^chapter\b/.test(tag)) pendingTitle = '';
    else if (/^title\b/.test(tag)) {
      if (/type="psalm"/.test(tag)) title = '';
      else skipping = true;
    } else if (tag === '/title') {
      if (title !== null) pendingTitle = title;
      title = null;
      skipping = false;
    } else if (/^w\b/.test(tag)) ruby = tag.match(/gloss="([^"]+)"/)?.[1] ?? null;
    else if (tag === '/w') ruby = null;
  }
  return verses;
}

function readJson(path) {
  const verses = new Map();
  JSON.parse(readFileSync(path, 'utf8')).books.forEach((book, b) => {
    for (const c of book.chapters) for (const v of c.verses) {
      const k = key(b, c.chapter, v.verse);
      verses.set(k, { text: v.text, refs: [k], title: '' });
    }
  });
  return verses;
}

/** One verse to a line, "GEN 1:1 text", the books in our order under other codes. */
function readLines(path) {
  const codes = []; const verses = new Map();
  for (const line of readFileSync(path, 'utf8').split(/\r?\n/)) {
    const m = /^(\w{3}) (\d+):(\d+) ?(.*)$/.exec(line);
    if (!m) { if (line.trim()) throw new Error(`${path}: cannot read "${line.slice(0, 40)}"`); continue; }
    if (codes.at(-1) !== m[1]) codes.push(m[1]);
    const k = key(codes.length - 1, +m[2], +m[3]); verses.set(k, { text: m[4], title: '', refs: [k] });
  }
  if (codes.length !== BOOKS.length) throw new Error(`${path}: ${codes.length} books, not ${BOOKS.length}`);
  return verses;
}
/** The Freedom Bible closes Romans 14 with the three verses the KJV has at the end of the letter. */
function freedomToKjv(verses) {
  const b = byOsis.get('Rom');
  for (const v of [24, 25, 26]) {
    const from = key(b, 14, v); const to = key(b, 16, v + 1); const verse = verses.get(from);
    if (!verse?.text || verses.get(to)?.text) throw new Error(`freedom: expected ${from} and not ${to}`);
    verses.set(to, { ...verse, refs: [to] }); verses.delete(from);
  }
}

const entities = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&apos;': "'" };
const tidy = (s, id, book) => {
  const t = s.replace(/&\w+;/g, (e) => entities[e] ?? e).replace(/\s+/g, ' ').trim();
  // In the Bungo-yaku's Old Testament spaces mark the phrasing; in its New Testament they are
  // stray line breaks, often inside a word (聖 靈).
  if (id === 'bungo') return book < NT_START ? t.replace(/ (?=[、。])/g, '').replaceAll(' ', '　') : t.replaceAll(' ', '');
  // In the Kougo-yaku a space is only ever a line break in the markup, and in the Freedom Bible one
  // between lines or beside a mark that is gone (主 は). Psalm 119's letter names stay apart.
  if (id === 'freedom') return t.replace(/^([ァ-ヴー]+) /, '$1　').replaceAll(' ', '');
  return id === 'kougo' ? t.replaceAll(' ', '') : t;
};

/** The Kougo-yaku numbers three places as modern editions do; move them to the KJV grid. */
function kougoToKjv(verses) {
  const at = (osis, c, v) => key(byOsis.get(osis), c, v);
  const join = (from, to, before) => {
    const a = verses.get(from); const b = verses.get(to);
    if (!a || !b) throw new Error(`kougo: expected ${from} and ${to}`);
    verses.set(to, { ...b, text: before ? a.text + b.text : b.text + a.text });
    verses.delete(from);
  };
  join(at('3John', 1, 15), at('3John', 1, 14), false);
  join(at('Rev', 12, 18), at('Rev', 13, 1), true);
  const greeting = verses.get(at('2Cor', 13, 12));
  verses.set(at('2Cor', 13, 14), { ...verses.get(at('2Cor', 13, 13)), refs: [at('2Cor', 13, 14)] });
  greeting.refs = [at('2Cor', 13, 12), at('2Cor', 13, 13)];
  verses.set(at('2Cor', 13, 13), greeting);
}

/** Leftover markup in the Bungo-yaku file. */
const cleanBungo = (s) => s
  .replace(/\]\(ゆき\)\}/, '').replace(/\\/g, '').replace(/／/g, '　').replace(/｀/g, '、')
  .replace(/([ァ-ヴ])−/g, '$1ー').replace(/^\s*[\[［]なし[\]］]\s*$/, '');

export function readTexts(raw, own) {
  const kjv = readOsis(`${raw}/kjv.osis.xml`);
  const kougo = readOsis(`${raw}/kougo.osis.xml`);
  kougoToKjv(kougo);
  const bungo = readJson(`${raw}/JapBungo.json`);
  for (const verse of bungo.values()) verse.text = cleanBungo(verse.text);
  const freedom = readLines(`${own}/freedom-bible.txt`);
  freedomToKjv(freedom);
  const sources = { kjv, bsb: readJson(`${raw}/BSB.json`), freedom, bungo, kougo };

  // The grid: verses per chapter, per book.
  const grid = BOOKS.map(() => []);
  for (const k of kjv.keys()) {
    const [b, c, v] = k.split('.').map(Number);
    grid[b][c - 1] = Math.max(grid[b][c - 1] ?? 0, v);
  }

  const versions = {};
  const report = {};
  for (const [id, verses] of Object.entries(sources)) {
    const missing = [];
    versions[id] = grid.map((chapters, b) => {
      const merged = {};
      const text = chapters.map((count, c) => Array.from({ length: count }, (_, v) => {
        const k = key(b, c + 1, v + 1);
        const verse = verses.get(k);
        const body = verse ? tidy(verse.text, id, b) : '';
        if (!body) { missing.push(`${BOOKS[b].osis}.${c + 1}.${v + 1}`); return ''; }
        if (verse.refs.length > 1) {
          const nums = verse.refs.map((r) => +r.split('.')[2]);
          merged[`${c + 1}:${v + 1}`] = `${nums[0]}–${nums.at(-1)}`;
        }
        const heading = tidy(verse.title, id, b);
        return heading ? `<${heading}>${body}` : body;
      }));
      return Object.keys(merged).length ? { text, merged } : { text };
    });
    report[id] = missing;
  }
  return { grid, versions, report };
}
