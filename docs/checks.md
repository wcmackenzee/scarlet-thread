# What has been checked, and what has not

On 29 December 2026 the data behind the site was compared, as far as possible, with sources made by other people. This page says what was compared, what was wrong, and what nobody has looked at yet.

**The checks were made by an AI model (Claude)**: by computer first, then by reading where two sources disagreed. No reader of Hebrew or Greek has reviewed the results.

## In short

- The Bible texts and the numbering of the Hebrew and Greek words agree closely with independent copies. The errors found are corrected.
- The English meanings and the names had scattered errors, about one word in a hundred. Those found are corrected.
- The links from the Septuagint were the weakest part: 337 of 4,480 led to the wrong Hebrew word, usually one spelled alike. They are corrected.
- The Japanese meanings are still machine-written drafts, and so the part of the site to trust least. [How the Japanese meanings are made and checked](japanese-meanings.md) covers them.

## What was compared

| Data | Compared with | Result |
| --- | --- | --- |
| KJV | Two other copies, every verse | The same words. Only spacing and hyphens differ |
| BSB | The publisher's own file, every verse | The copy used before had the wrong text in about 129 verses. The site now uses the publisher's file |
| Free Bible Version | The BSB, every verse | Every verse stands under the right number, and the same 16 are left out |
| 文語訳 | The copy on Wikisource: all of the New Testament and 21,633 verses of the Old | The same text, but some verses were divided wrongly and three were missing. Repaired |
| Hebrew words | The Open Scriptures Hebrew Bible, which numbers the words separately | 99.1% have the same Strong's number. Each kind of difference was read, and five places were wrong |
| Greek words | A parsed copy of the Greek text behind the KJV | 96.3% of the words that could be paired have the same number. Nearly all the rest are two ways of numbering the same word. Two places were wrong |
| English meanings | How each word is translated in its verses, and Strong's dictionary | 10,065 agree with both, 2,946 with one and 1,344 with neither. Those 1,344 were read |
| Japanese names | The spelling in the フリーダム・バイブル | 1,620 of 2,575 are spelled the same. The doubtful ones were read beside their verses |
| Septuagint links | The Open Scriptures list of the words in each verse of the Septuagint | See [below](#links-between-hebrew-and-greek) |
| Dictionary entries | Strong's dictionary | Seven entries belonged to another word |
| Links to other sites | The pages they open, on 29 December 2026 | Every Hebrew verse number was compared with Sefaria's text. The rest was sampled: the last verse of every book, and about 50 words on each site. Those errors found are corrected |

## What was corrected

The source files are left as they are. The corrections are kept apart, so that anyone can read or dispute them:

| Where | What it corrects | Entries |
| --- | --- | ---: |
| `data/en-labels.tsv` | English meanings | 103 |
| `data/ja-names.tsv` | Japanese names that the computer matched wrongly or missed | 25 |
| `data/word-links.tsv` | Links between Greek and Hebrew words | 352 |
| `scripts/lib/tagged.mjs` | Words given the wrong Strong's number | 7 |
| `scripts/lib/tagged.mjs` | Dictionary entries that belong to another word, now left out | 7 |
| `scripts/lib/tagged.mjs` | Headwords in the wrong form | 2 |
| `scripts/lib/texts.mjs` | Verses of the 文語訳 | – |

If a source file changes so that a correction in the first four rows no longer fits, `npm run data` stops and names it.

### English meanings

The site shows one short meaning for each word, taken from the most used sense in the STEPBible lexicon. A few of these gave a wrong idea of the word. G1212 δῆλος said "Urim" and now says "evident". For several names it gave another name of the same person or place, so H0917 בְּדָן was "Barak" and is now "Bedan".

The dictionary's own entry is still shown in full below the meaning, in English, or in Japanese with the English below it.

### Links between Hebrew and Greek

The Septuagint links come from notes in a Greek lexicon that give Hebrew words by their spelling, and unrelated Hebrew words are often spelled alike. ἀγορά "marketplace" was linked to שׁוֹק "leg", where שׁוּק "street" was meant.

If a Greek word does translate a Hebrew one, the two should meet somewhere: the Greek word should stand in a Septuagint verse whose Hebrew has the other. Of the 4,457 links there are now:

| Result | Links |
| --- | ---: |
| The two words meet in at least one verse | 4,140 |
| They never meet. These were read and kept, because the lexicon gives them and no other word fits better | 171 |
| Cannot be tested, because the Greek word is not in the list | 146 |

Meeting in a verse does not prove that one word translates the other.

All 226 links marked as the same word, person or place were read, and 15 were corrected.

## What has not been checked

- **By a person.** No reader of Hebrew or Greek has reviewed the corrected meanings, names or links, and no native reader has reviewed the Japanese pages.
- **The dictionary entries themselves.** They were checked for belonging to the right word, not for being right.
- **The Japanese translation of the dictionary entries.** It covers all 14,526 words. The computer checks that nothing is missing, not that the translation is right. [How they are translated](japanese-meanings.md#the-dictionary-entries) says more.
- **English meanings that agree with only one of the two sources.** These 2,946 were not all read.
- **Greek words that could not be paired.** About one in ten is spelled differently in the two texts. Words found only in the modern critical text were not compared either.
- **Parts of the 文語訳 Old Testament.** Wikisource has no usable text for Numbers, for parts of 1 Samuel or for Isaiah 1.
- **The Free Bible Version.** Its verses stand beside the right verses. The translation is the work of one person, and we have not checked it.
- **The フリーダム・バイブル.** Its verses stand beside the right verses. Nobody has checked the translation.
- **Other links between words**, such as related forms and Aramaic counterparts. They come from the dictionary, and only samples were read.
- **What other sites say.** The links lead to the right word or verse. The content is theirs, and their addresses may change.
- **Places.** The positions are those of OpenBible.info. Where each passage of the Old Testament, the Gospels and Acts takes place was drafted by an AI. Of the 678 passages whose place it takes from the text, 657 name it in the same chapter. The other 21 were read again. No person has reviewed the list.
- **The Japanese meanings of rare words.** 2,898 drafts have no part that the test confirms, most of them for words used once or twice. The site marks them as unconfirmed.

If you find a mistake, please [report it on GitHub](https://github.com/wcmackenzee/scarlet-thread/issues).
