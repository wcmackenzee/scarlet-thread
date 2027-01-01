# Scarlet Thread · 緋の糸

Every Hebrew, Aramaic and Greek word of the Bible, and every verse it appears in, as one web.

- Each source word is a node, labelled in its own script. Each of the 31,102 verses is a node, labelled by book, chapter and verse.
- Choose a word to see its threads run out to every verse that uses it, with the verses listed in the Bible version you picked. Choose a verse to see its words, in order, and follow any of them.
- Lines between words join Hebrew and Greek: the Hebrew words a Greek word translates in the Septuagint, names and loanwords, and Aramaic counterparts.
- Each word and verse links to the same place on Blue Letter Bible, Bible Hub, STEP Bible and others for deeper study.
- English and Japanese, for the interface, book names, meanings and Bible versions (KJV, Berean Standard Bible, Free Bible Version, フリーダム・バイブル, 文語訳). `npm run dev` adds the 口語訳 with furigana, which the published site must not carry: see [Sources and rights](docs/sources.md).

The Bible runs clockwise round the ring from Genesis at the top. Each spoke is a chapter. Inside the ring is a map of the Bible's world, from Spain to India and from the Black Sea to Cush, centred on Jerusalem with six names of God around it. Words stand where they are used: "crucify" at Jerusalem, "parable" in Galilee, Pharaoh in Egypt, "tongue" at Corinth. The larger groups away from Israel are outlined. Common words used everywhere lie round Israel. Rarer ones with no place of their own are scattered over the lands, towards the book they are found in most: Greek over Europe and Anatolia and Hebrew over the rest, mixing where they meet.

## Run it

Node 22.18 or later.

```sh
npm install
npm run fetch   # source texts → data/raw (about 150 MB, pinned versions)
npm run data    # builds public/data in about 20 s
npm run dev
```

`npm test` checks the built data. `npm run build` writes a static site to `dist/`; any static host will do.

`data/bsb-words.tsv` ties the English of the Berean Standard Bible to the source words. To make it again from a newer copy of the publisher's [translation tables](https://bereanbible.com/bsb_tables.tsv), run `npm run data`, then `npm run import:bsb -- bsb_tables.tsv "27 October 2026"` with the date of that copy.

`data/freedom-words.tsv` and `data/bungo-words.tsv` tie two Japanese versions to the source words. A computer matched them, and the work is unfinished: [how it is done](docs/map-and-data.md). After changing the Japanese meanings, run `npm run data`, `npm run match:ja` (about 40 s) and `npm run data` again.

## Publishing

Each push to `main` rebuilds the site from the pinned sources, tests it and publishes it to GitHub Pages at [scarlet.wcmackenzee.org](https://scarlet.wcmackenzee.org) (`.github/workflows/pages.yml`). If a test fails, the site stays as it was. To publish again without a change, run the workflow by hand from the Actions tab.

The site must be served from the top of its domain: its addresses start with `/`.

## Japanese meanings

The site shows the first of these that exists, and English otherwise:

1. `data/ja-lexicon.json`: your own entries. Import them from a nihongo-strongs-builder database with `npm run import:strongs -- ../nihongo-strongs-builder/strongs.db`, then run `npm run data`. Entries still marked `[未訳]` are skipped.
2. `data/ja-glosses.tsv`: short meanings for every word except names found by the next two steps. **Machine-drafted, not read through by a person**; the site says so on each word.
3. `data/ja-names.tsv`: 25 names set by hand, where the matching below went wrong. Each gives the verse it comes from, and the build looks it up there.
4. Names, matched automatically to the katakana in the 口語訳 by comparing where each name occurs. The doubtful ones were read beside their verses, but no person has reviewed them; also marked on the site.

### How the drafts are checked

A right meaning should turn up in the verses that use its word far more often than it does elsewhere. `npm run data` tests every draft this way against three Japanese Bibles, the 口語訳, the 文語訳 and the フリーダム・バイブル (`scripts/lib/witness.mjs`) and the site says which ones agree, part by part. A meaning that only ever appears beside another word it fits better does not count: that is what keeps 銀 from passing for "gold".

This shows that a translation chose that wording for that word. It does **not** show that the meaning is complete or that its nuance is right, and it says little about rare words. [How the Japanese meanings are made and checked](docs/japanese-meanings.md) describes the whole process, how far the test can be trusted, and what is still open.

- `npm run ja:worklist -- 2 2` lists the words used twice that have no Japanese meaning, with the lexicon's senses and the terms the 口語訳 and 文語訳 use in their verses.
- `npm run data -- --list-unconfirmed` lists the drafts with no part that agrees, or that cannot be tested.
- `npm run ja:accuracy` measures the test itself, with meanings that are wrong on purpose. `-- --with kougo,bungo` tests against those versions only.

### The dictionary entries

The longer entries come from an English lexicon. `data/ja-entries.tsv` has their phrases in Japanese, each translated once: **machine-drafted, not read through by a person**. All 14,526 entries are done. One that a change to the data leaves incomplete is shown in English, with a note.

- `npm run ja:entries` says how much is done. `-- 100` lists the phrases that words used 100 times or more still need, and `-- --add FILE` adds translations.

[The method](docs/japanese-meanings.md#the-dictionary-entries) is described with the rest.

### Small words

`data/ja-phrases.tsv` has the Japanese for the 410 phrases of the source text that no dictionary word covers, mostly a Hebrew preposition with a pronoun ("to him"). **Machine-drafted, not read through by a person.** The build stops if a phrase is no longer in the source text.

`data/ja-parts.tsv` does the same for what is joined to a Hebrew word, such as "and", "in" and "his". Also **machine-drafted, not read through by a person**.

## Corrections to the sources

The source files have errors, and these correct them. The build stops if a label, name, link or number no longer fits its source.

- `data/en-labels.tsv`: English meanings.
- `data/word-links.tsv`: links between Greek and Hebrew words.
- `data/scenes.tsv`: where each passage of the Old Testament, the Gospels and Acts takes place, which decides where its words stand on the map. **Machine-drafted, not read through by a person.**
- `TAG_FIXES`, `MISPLACED` and `HEADWORDS` in `scripts/lib/tagged.mjs`: wrong Strong's numbers, dictionary entries and headwords.

[What has been checked, and what has not](docs/checks.md) says how the errors were found and what nobody has looked at yet.

## Documentation

The [docs](docs/index.md) folder is also a part of the site, under `/docs/`:

- [Using Scarlet Thread](docs/index.md)
- [The map and the data](docs/map-and-data.md): the files in `public/data`, how words and verses are chosen, and where a word stands
- [How the Japanese meanings are made and checked](docs/japanese-meanings.md)
- [What has been checked, and what has not](docs/checks.md)
- [Sources and rights](docs/sources.md): **read this before hosting the site publicly**

Each page has a Japanese version in [docs/ja](docs/ja/index.md). **These are best-effort drafts made by Claude, not yet checked by a Japanese reader**, and each says so at the top. Remove the note from a page once someone has checked it.

To add a page, write `docs/<name>.md` and `docs/ja/<name>.md`, each starting with a `#` title, and list it in `scripts/lib/docs.mjs`. `npm run dev` shows changes at `/docs/`. When a page changes, change both languages: `npm test` checks that they have the same headings, tables, code and figures.

## Licence

- **The software** is under the [MIT licence](LICENSE).
- **The Japanese data** (`data/ja-*`, and the same text on the site) is under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Credit both Scarlet Thread and STEPBible.org, whose dictionary it is translated and drafted from. [data/LICENSE.md](data/LICENSE.md) has the wording to use.
- **The Bible texts and other sources** keep their own terms, listed in the same file and in [Sources and rights](docs/sources.md).
