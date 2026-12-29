// Links from a word or a verse to other sites for deeper study.
import type { Lang } from './i18n';

type Text = Record<Lang, string>;
export interface Link { name: string; about: Text; url: string }
/** Where a run of verses starts in Hebrew Bibles: [chapter, verse, Hebrew chapter, first verse, last verse]. */
export type HebrewRun = [c: number, v: number, chapter: number, from: number, to: number];

/** Each site's names for the 66 books, in order. The STEP Bible uses the ids this site has. */
const codes = (s: string) => s.split(' ');
const BLB = codes('gen exo lev num deu jos jdg rth 1sa 2sa 1ki 2ki 1ch 2ch ezr neh est job psa pro ecc sng isa jer lam eze dan hos joe amo oba jon mic nah hab zep hag zec mal mat mar luk jhn act rom 1co 2co gal eph phl col 1th 2th 1ti 2ti tit phm heb jas 1pe 2pe 1jo 2jo 3jo jde rev');
const YOUVERSION = codes('GEN EXO LEV NUM DEU JOS JDG RUT 1SA 2SA 1KI 2KI 1CH 2CH EZR NEH EST JOB PSA PRO ECC SNG ISA JER LAM EZK DAN HOS JOL AMO OBA JON MIC NAM HAB ZEP HAG ZEC MAL MAT MRK LUK JHN ACT ROM 1CO 2CO GAL EPH PHP COL 1TH 2TH 1TI 2TI TIT PHM HEB JAS 1PE 2PE 1JN 2JN 3JN JUD REV');
/** Where the 新共同訳 differs from the KJV in the New Testament, or, with null, has no such verse. */
const SHINKYODO: Record<string, string | null> = {
  'Neh.7.68': null, 'Acts.19.41': '19.40', '2Cor.13.13': '13.12', '2Cor.13.14': '13.13', 'Phil.1.16': '1.17', 'Phil.1.17': '1.16', '3John.1.14': '1.14-15',
};
const roman = (en: string) => en.replace(/^2 /, 'II ').replace(/^1 /, 'I ');

/** The Strong's number without the site's own letter: H2617a → 2617. */
export const strongs = (id: string) => +id.slice(1, 5);
/** Numbers above these are the STEPBible's own, for words that Strong's dictionary lacks. */
export const inStrongs = (id: string) => strongs(id) <= (id[0] === 'G' ? 5624 : 8674);

/** `letter`: the STEPBible's letter for the word's most used sense, if it has one. */
export function wordLinks(id: string, letter: string, lang: Lang): Link[] {
  const greek = id[0] === 'G'; const n = strongs(id); const links: Link[] = [];
  // It writes Hebrew numbers with a nought in front (02617, 0776), and lacks the last one.
  if (lang === 'ja' && inStrongs(id) && id !== 'H8674') links.push({ name: '原語で聖書検索', url: `https://gengodekensaku.com/resultgroup/?keyword=${greek ? '' : '0'}${n}`, about: { en: '', ja: '使われている節を日本語（口語訳）で一覧' } });
  if (inStrongs(id)) links.push(
    { name: 'Blue Letter Bible', url: `https://www.blueletterbible.org/lexicon/${id[0].toLowerCase()}${n}/kjv/${greek ? 'tr' : 'wlc'}/0-1/`,
      about: greek ? { en: 'Thayer’s Greek lexicon, and its verses in the KJV', ja: 'セイヤーのギリシャ語辞典と、KJVでの用例' } : { en: 'Gesenius’ Hebrew lexicon, and its verses in the KJV', ja: 'ゲセニウスのヘブライ語辞典と、KJVでの用例' } },
    { name: 'Bible Hub', url: `https://biblehub.com/${greek ? 'greek' : 'hebrew'}/${n}.htm`,
      about: greek ? { en: 'Strong’s and Thayer’s dictionaries side by side', ja: 'ストロングとセイヤーの辞典を並べて表示' } : { en: 'Strong’s and Brown-Driver-Briggs side by side', ja: 'ストロングとBDB（ヘブライ語辞典）を並べて表示' } });
  links.push({ name: 'STEP Bible', url: `https://www.stepbible.org/?q=strong=${id.slice(0, 5)}${letter}${lang === 'ja' ? '&lang=ja' : ''}`,
    about: { en: 'Its verses, and words related to it', ja: '使われている節と、関連する語' } });
  return links;
}

/** The same verse in the numbering of Hebrew Bibles. A psalm's title has verses of its own there. */
export function hebrewVerse(runs: HebrewRun[], c: number, v: number) {
  let at = { c, from: v, to: v };
  for (const [rc, rv, chapter, from, to] of runs) if (rc === c && rv <= v) at = rv === v ? { c: chapter, from, to } : { c: chapter, from: to + v - rv, to: to + v - rv };
  return at;
}

/** Sefaria follows printed Hebrew Bibles that count "you shall not murder" to "false witness" as one verse. */
function sefariaVerse(id: string, h: ReturnType<typeof hebrewVerse>) {
  const first = ({ 'Exod.20': 13, 'Deut.5': 17 } as Record<string, number>)[`${id}.${h.c}`];
  return !first || h.from <= first ? h : { c: h.c, from: Math.max(first, h.from - 3), to: Math.max(first, h.to - 3) };
}

/** `book`: the number of the book from 0, with its id and English name. `c`, `v`: in the KJV's numbering. */
export function verseLinks(book: number, { id, en, hebrew }: { id: string; en: string; hebrew?: HebrewRun[] }, c: number, v: number, lang: Lang): Link[] {
  const hub = en === 'Song of Solomon' ? 'songs' : en.toLowerCase().replaceAll(' ', '_');
  const h = hebrewVerse(hebrew ?? [], c, v); const span = (x: typeof h) => `${x.c}.${x.from}${x.to > x.from ? `-${x.to}` : ''}`;
  const links: Link[] = [
    { name: 'Blue Letter Bible', url: `https://www.blueletterbible.org/kjv/${BLB[book]}/${c}/${v}/`, about: { en: 'Word by word, with commentaries and cross-references', ja: '逐語対訳、注解、関連する箇所' } },
    { name: 'Bible Hub', url: `https://biblehub.com/commentaries/${hub}/${c}-${v}.htm`, about: { en: 'Classic commentaries on this verse', ja: 'この節についての古典的な注解' } },
    { name: 'STEP Bible', url: `https://www.stepbible.org/?q=version=KJV@${lang === 'ja' ? 'version=JapKougo@' : ''}reference=${id}.${c}.${v}${lang === 'ja' ? '&options=VNUGVH&display=INTERLEAVED&lang=ja' : ''}`,
      about: { en: 'The Hebrew or Greek behind each English word', ja: '口語訳とKJVを並べ、KJVの単語ごとに原語を表示' } },
    { name: 'OpenBible.info', url: `https://www.openbible.info/labs/cross-references/search?q=${encodeURIComponent(`${en} ${c}:${v}`)}`, about: { en: 'Related verses, ranked by readers’ votes', ja: '関連する節（読者の投票順）' } },
  ];
  if (book < 39) links.push({ name: 'Sefaria', url: `https://www.sefaria.org/${(id === 'Song' ? 'Song of Songs' : roman(en)).replaceAll(' ', '_')}.${span(sefariaVerse(id, h))}`, about: { en: 'The Hebrew text with Jewish commentaries', ja: 'ヘブライ語本文とユダヤ教の注解' } });
  if (lang === 'ja') links.unshift({ name: '原語で聖書検索', url: `https://gengodekensaku.com/text/?book=${book + 1}&chapter=${c}#v${v}`, about: { en: '', ja: '口語訳とKJVを並べ、原語の番号を表示' } });
  const other = SHINKYODO[`${id}.${c}.${v}`];
  if (lang === 'ja' && other !== null) links.unshift({ name: '新共同訳', url: `https://www.bible.com/ja/bible/1819/${YOUVERSION[book]}.${other ?? span(h)}`, about: { en: '', ja: '現代の日本語訳（聖書アプリ YouVersion）' } });
  return links;
}
