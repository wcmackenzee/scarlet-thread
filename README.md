# Scarlet Thread · 緋の糸

Every Hebrew, Aramaic and Greek word of the Bible, and every verse it appears in, as one web.

- Each source word is a node, labelled in its own script. Each of the 31,102 verses is a node, labelled by book, chapter and verse.
- Choose a word to see its threads run out to every verse that uses it, with the verses listed in the Bible version you picked. Choose a verse to see its words, in order, and follow any of them.
- Lines between words join Hebrew and Greek: the Hebrew words a Greek word translates in the Septuagint, names and loanwords, and Aramaic counterparts.
- English and Japanese, for the interface, book names, meanings and Bible versions (KJV, Berean Standard Bible, 口語訳 with furigana, 文語訳).

The Bible runs clockwise round the ring from Genesis at the top. Each spoke is a chapter. Words sit near the passages that use them; the most widely used sit nearest the centre.

## Run it

Node 22.18 or later.

```sh
npm install
npm run fetch   # source texts → data/raw (about 140 MB, pinned versions)
npm run data    # builds public/data; the first run lays out the web and takes about 25 s
npm run dev
```

`npm test` checks the built data. `npm run build` writes a static site to `dist/`; any static host will do.

## Japanese meanings

The site shows the first of these that exists, and English otherwise:

1. `data/ja-lexicon.json`: your own entries. Import them from a nihongo-strongs-builder database with `npm run import:strongs -- ../nihongo-strongs-builder/strongs.db`, then run `npm run data`. Entries still marked `[未訳]` are skipped.
2. `data/ja-glosses.tsv`: short glosses for the most frequent words. **Machine-drafted and unreviewed**; the site says so on each word.
3. Names, matched automatically to the katakana in the 口語訳 by comparing where each name occurs. Mostly right, not checked one by one; also marked on the site.

## How the data is made

| File in `public/data` | Contents |
| --- | --- |
| `graph.bin` | node positions, word counts, word–verse threads, word–word links (read by `src/graph.ts`) |
| `words.json`, `books.json` | labels, meanings, book names, verses per chapter |
| `source/<book>.json` | each verse's words in order, with their form and contextual meaning |
| `text/<version>/<book>.json` | the four versions, on the KJV's verse numbering |
| `lexicon/*.json` | dictionary entries |

Choices worth knowing:

- Words are grouped as the STEPBible lexicon groups them: by Strong's number, with unrelated words that share a number kept apart (H2617a חֶסֶד "kindness", H2617b "shame").
- Hebrew prefixes and suffixes ("and", "in", "his") are not nodes. Nor are the few Old Testament words rebuilt from the Greek.
- New Testament words are included if either the critical text or the text behind the KJV has them.
- Psalm titles count as part of verse 1.
- Septuagint links come from notes in Abbott-Smith's lexicon, matched by spelling. Ambiguous spellings are left out, so an absent link does not mean there is none.
- BSB leaves out 16 verses for textual reasons. The 文語訳 leaves out 15, and its source file lacks three more (Exodus 7:25, 2 Samuel 19:25, 2 Chronicles 2:13).

## Sources and rights

- Tagged Hebrew and Greek, and lexicons: [STEPBible.org](https://www.STEPBible.org), Tyndale House Cambridge, [CC BY 4.0](https://github.com/STEPBible/STEPBible-Data). Reformatted here. Credit is required and shown on the site.
- KJV and 口語訳: [open-bibles](https://github.com/seven1m/open-bibles). BSB (CC0) and 文語訳: [bible_databases](https://github.com/scrollmapper/bible_databases).
- The KJV is public domain outside the United Kingdom, where it is under Crown copyright.
- The 口語訳 (1954/55) is public domain in Japan. **Its status in the United States is disputed**: copyright there may still be running. Settle this before hosting it publicly.
- Fonts: Gentium Plus, Noto Serif Hebrew, Alegreya Sans, Zen Old Mincho, Zen Kaku Gothic New (SIL Open Font License).
