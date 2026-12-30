// Reads the six Bible versions onto one verse grid: the KJV's 31,102 verses.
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
    const k = key(codes.length - 1, +m[2], +m[3]);
    // <…> opens a verse with a psalm's title; [ ] marks words the KJV's translators added.
    const [, title = '', text] = /^(?:<([^>]*)>)?(.*)$/.exec(m[4].replace(/[[\]]/g, ''));
    verses.set(k, { text, title, refs: [k] });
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

/** The Free Bible Version numbers two places as modern editions do; the second, Revelation 12:18, is empty. */
function fbvToKjv(verses) {
  const [last, extra] = [14, 15].map((v) => key(byOsis.get('3John'), 1, v)); const end = verses.get(extra); const empty = key(byOsis.get('Rev'), 12, 18);
  if (!end?.text || verses.get(empty)?.text) throw new Error('fbv: 3 John 1:15 or Revelation 12:18 is not as it was');
  verses.get(last).text += ` ${end.text}`; verses.delete(extra); verses.delete(empty);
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

/**
 * Places where the Bungo-yaku file puts text under the wrong verse, or prints one text twice
 * because the translation runs two verses together. The file's words are kept; only where they
 * stand changes, except in 2 Chronicles 2:13, which is empty there and comes from Wikisource.
 */
function repairBungo(verses) {
  const at = (osis, c, v) => key(byOsis.get(osis), c, v);
  const get = (k) => verses.get(k)?.text ?? '';
  const set = (k, text) => verses.set(k, { text, title: '', refs: [k] });
  const expect = (ok, where) => { if (!ok) throw new Error(`bungo: ${where} is not as it was; look at the repair again`); };
  /** Divides a text before `mark` between two verses. */
  const divide = (from, mark, first, second) => {
    const text = get(from); const cut = text.indexOf(mark);
    expect(cut > 0, from); set(first, text.slice(0, cut).trim()); set(second, text.slice(cut).trim());
  };
  expect(!get(at('Exod', 7, 25)) && !get(at('2Sam', 19, 25)) && !get(at('2Chr', 2, 13)), 'a verse known to be empty');
  divide(at('Exod', 7, 24), 'ヱホバ河を撃たまひてより', at('Exod', 7, 24), at('Exod', 7, 25));
  divide(at('2Sam', 19, 26), '彼こたへけるは', at('2Sam', 19, 25), at('2Sam', 19, 26));
  set(at('2Chr', 2, 13), '今我わが達人ヒラムといふ才智ある工人一人を汝におくる');
  const number = get(at('Neh', 7, 7));
  divide(at('Neh', 7, 6), '是皆ゼルバベル', at('Neh', 7, 6), at('Neh', 7, 7));
  set(at('Neh', 7, 7), `${get(at('Neh', 7, 7))} ${number}`);
  // 1 Samuel 13: verse 15 is printed as two, so that 16 to 20 stand one late; 20 and 21 are one.
  const saul = [15, 16, 17, 18, 19, 20, 21].map((v) => get(at('1Sam', 13, v)));
  expect(/^サウルおのれとともにある民をかぞふる/.test(saul[1]) && /^イスラエル人皆其耜鋤/.test(saul[6]), '1 Samuel 13');
  set(at('1Sam', 13, 15), `${saul[0]} ${saul[1]}`);
  for (let v = 16; v < 20; v++) set(at('1Sam', 13, v), saul[v - 14]);
  for (const v of [20, 21]) set(at('1Sam', 13, v), saul[6]);
  // Verses that hold the same text are one, and are labelled so.
  let run = [];
  for (const k of [...verses.keys()]) {
    const text = get(k); const chapter = (x) => x.split('.', 2).join('.');
    if (text && run.length && get(run[0]) === text && chapter(run[0]) === chapter(k)) {
      run.push(k); for (const r of run) verses.get(r).refs = run;
    } else run = [k];
  }
}

export function readTexts(raw, own) {
  const kjv = readLines(`${own}/kjv.txt`);
  const kougo = readOsis(`${raw}/kougo.osis.xml`);
  kougoToKjv(kougo);
  const bungo = readJson(`${raw}/JapBungo.json`);
  for (const verse of bungo.values()) verse.text = cleanBungo(verse.text);
  repairBungo(bungo);
  const freedom = readLines(`${own}/freedom-bible.txt`);
  freedomToKjv(freedom);
  const fbv = readLines(`${own}/fbv.txt`);
  fbvToKjv(fbv);
  const sources = { kjv, bsb: readLines(`${own}/bsb.txt`), fbv, freedom, bungo, kougo };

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
