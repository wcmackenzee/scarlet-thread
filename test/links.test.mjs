// Checks the links to other sites. The addresses were tried on the sites themselves; this keeps them so.
import test from 'node:test';
import assert from 'node:assert/strict';
import { hebrewVerse, inStrongs, verseLinks, wordLinks } from '../src/links.ts';
import { read } from '../scripts/lib/built.mjs';

const books = read('books.json'); const words = read('words.json');
const verse = (ref, site, lang = 'ja') => {
  const [id, c, v] = ref.split('.'); const b = books.findIndex((x) => x.id === id);
  return verseLinks(b, books[b], +c, +v, lang).find((l) => l.name === site)?.url;
};
const word = (id, site, lang = 'en') => wordLinks(id, words.step[words.id.indexOf(id)].trim(), lang).find((l) => l.name === site)?.url;

test('a word leads to its own number on each site', () => {
  assert.equal(word('G0026', 'Blue Letter Bible'), 'https://www.blueletterbible.org/lexicon/g26/kjv/tr/0-1/');
  assert.equal(word('H2617a', 'Blue Letter Bible'), 'https://www.blueletterbible.org/lexicon/h2617/kjv/wlc/0-1/');
  assert.equal(word('H2617a', 'Bible Hub'), 'https://biblehub.com/hebrew/2617.htm');
  assert.equal(word('H2617a', 'STEP Bible'), 'https://www.stepbible.org/?q=strong=H2617A'); assert.equal(word('H2617b', 'STEP Bible'), 'https://www.stepbible.org/?q=strong=H2617B');
  assert.equal(word('H3117', 'STEP Bible'), 'https://www.stepbible.org/?q=strong=H3117G'); // H3117 alone finds nothing there
  assert.equal(word('G0026', 'STEP Bible', 'ja'), 'https://www.stepbible.org/?q=strong=G0026&lang=ja');
  assert.equal(word('G0026', '原語で聖書検索', 'ja'), 'https://gengodekensaku.com/resultgroup/?keyword=26'); assert.equal(word('H0776', '原語で聖書検索', 'ja'), 'https://gengodekensaku.com/resultgroup/?keyword=0776');
  assert.equal(word('G0026', '原語で聖書検索'), undefined);
});
test('words that Strong’s lacks are not sent to sites that go by its numbers', () => {
  assert.equal(inStrongs('G5624'), true); assert.equal(inStrongs('G6053'), false);
  assert.equal(words.step.length, words.id.length);
  for (const [lang, all] of [['en', 3], ['ja', 4]]) words.id.forEach((id, i) => assert.equal(wordLinks(id, words.step[i].trim(), lang).length, (inStrongs(id) ? all : 1) - (lang === 'ja' && id === 'H8674' ? 1 : 0), id));
});
test('a verse leads to the same verse on each site', () => {
  assert.equal(verse('John.3.16', 'Blue Letter Bible'), 'https://www.blueletterbible.org/kjv/jhn/3/16/');
  assert.equal(verse('Song.1.2', 'Bible Hub'), 'https://biblehub.com/commentaries/songs/1-2.htm'); assert.equal(verse('1Sam.3.4', 'Bible Hub'), 'https://biblehub.com/commentaries/1_samuel/3-4.htm');
  assert.equal(verse('Song.1.2', 'STEP Bible', 'en'), 'https://www.stepbible.org/?q=version=KJV@reference=Song.1.2');
  assert.equal(verse('1John.4.8', 'OpenBible.info'), 'https://www.openbible.info/labs/cross-references/search?q=1%20John%204%3A8');
  assert.equal(verse('2Kgs.2.1', 'Sefaria'), 'https://www.sefaria.org/II_Kings.2.1'); assert.equal(verse('Song.1.2', 'Sefaria'), 'https://www.sefaria.org/Song_of_Songs.1.2');
  assert.equal(verse('Song.1.2', 'STEP Bible'), 'https://www.stepbible.org/?q=version=KJV@version=JapKougo@reference=Song.1.2&options=VNUGVH&display=INTERLEAVED&lang=ja');
  assert.equal(verse('Rev.22.21', '原語で聖書検索'), 'https://gengodekensaku.com/text/?book=66&chapter=22#v21');
  assert.equal(verse('John.3.16', 'Sefaria'), undefined); assert.equal(verse('John.3.16', '新共同訳', 'en'), undefined);
});
test('Hebrew Bibles number some verses differently', () => {
  const at = (ref) => { const [id, c, v] = ref.split('.'); const h = hebrewVerse(books.find((b) => b.id === id).hebrew ?? [], +c, +v); return `${h.c}.${h.from}-${h.to}`; };
  for (const [kjv, hebrew] of [['Gen.31.55', '32.1-1'], ['Gen.32.1', '32.2-2'], ['Gen.33.1', '33.1-1'], ['Joel.2.28', '3.1-1'], ['Mal.4.6', '3.24-24'], ['Ps.51.1', '51.1-3'], ['Ps.51.2', '51.4-4'], ['Ps.23.1', '23.1-1'], ['Neh.7.68', '7.68-68'], ['Neh.7.69', '7.68-68'], ['Neh.7.73', '7.72-72']]) assert.equal(at(kjv), hebrew, kjv);
  // Sefaria joins four of the Ten Commandments into one verse.
  for (const [kjv, sefaria] of [['Exod.20.12', '20.12'], ['Exod.20.13', '20.13'], ['Exod.20.16', '20.13'], ['Exod.20.17', '20.14'], ['Exod.20.26', '20.23'], ['Deut.5.16', '5.16'], ['Deut.5.20', '5.17'], ['Deut.5.33', '5.30']]) assert.ok(verse(kjv, 'Sefaria').endsWith(`.${sefaria}`), kjv);
  const total = books.slice(0, 39).reduce((n, b) => n + b.chapters.reduce((m, verses, c) => m + Array.from({ length: verses }, (_, v) => hebrewVerse(b.hebrew ?? [], c + 1, v + 1)).filter((h, v) => h.c !== c + 1 || h.from !== v + 1 || h.to !== v + 1).length, 0), 0);
  assert.ok(total > 1900 && total < 2100, `${total} verses numbered differently`);
});
test('the 新共同訳 is linked by its own numbers', () => {
  for (const [kjv, theirs] of [['John.3.16', 'JHN.3.16'], ['Mal.4.6', 'MAL.3.24'], ['Exod.20.17', 'EXO.20.17'], ['Phil.1.16', 'PHP.1.17'], ['2Cor.13.14', '2CO.13.13'], ['Acts.19.41', 'ACT.19.40'], ['3John.1.14', '3JN.1.14-15']]) assert.equal(verse(kjv, '新共同訳'), `https://www.bible.com/ja/bible/1819/${theirs}`);
  assert.equal(verse('Neh.7.68', '新共同訳'), undefined); // it leaves the verse out
});
