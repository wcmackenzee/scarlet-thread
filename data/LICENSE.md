# Terms for the data

The [MIT licence](../LICENSE) of this repository covers its software. The files in this folder have the terms below.

## The Japanese data: CC BY 4.0

| File | What it is |
| --- | --- |
| `ja-entries.tsv` | The STEPBible dictionary entries, translated into Japanese phrase by phrase |
| `ja-glosses.tsv` | Short Japanese meanings, drafted from the STEPBible lexicon |
| `ja-names.tsv` | Japanese names set by hand |
| `ja-phrases.tsv` | The short phrases of STEPBible's tagged text that have no dictionary word, in Japanese |
| `ja-parts.tsv` | Japanese for the small words joined to a Hebrew word, such as "and" and "his" |
| `freedom-words.tsv`, `bungo-words.tsv` | Which source word stands behind each word of the フリーダム・バイブル and the 文語訳, matched by a computer with the help of our Japanese meanings |
| `ja-lexicon.json` | Japanese entries written by W. C. Mackenzee |

These are licensed under the [Creative Commons Attribution 4.0 International licence](https://creativecommons.org/licenses/by/4.0/) (CC BY 4.0). So is the same Japanese text in the files that `npm run data` builds from them, and on the site. You may copy, change and share it, also commercially, if you give credit, link to the licence and say what you changed.

Please credit it like this, and **keep the STEPBible credit**. The dictionary entries and the short phrases are a translation of STEPBible's work and the short meanings are drafted from it, so its own licence requires the credit too:

> Japanese meanings and dictionary entries: Scarlet Thread (緋の糸), W. C. Mackenzee, https://github.com/wcmackenzee/scarlet-thread, CC BY 4.0. Translated and adapted from lexicon and text data created by STEPBible.org, based on work at Tyndale House Cambridge, https://github.com/STEPBible/STEPBible-Data, CC BY 4.0.

- **Most of this text was written by an AI model (Claude), and no person has reviewed it.** Please tell your readers so. STEPBible.org has not reviewed or endorsed it.
- In some countries, text written by an AI may not be protected by copyright. Where that is so, you need no permission from us for that part. STEPBible's terms still apply to what comes from its work.
- The licence gives no rights in the Japanese Bibles that the meanings were compared with.

## The other files

| File | Terms |
| --- | --- |
| `kjv.txt` | Public domain, except in the United Kingdom, where it is under Crown copyright |
| `bsb.txt` | Public domain (CC0) |
| `bsb-words.tsv` | Public domain: drawn from the translation tables of the BSB's publisher |
| `fbv.txt` | © 2018 Dr. Jonathan Gallagher, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| `freedom-bible.txt` | Public domain |
| `en-labels.tsv`, `word-links.tsv` | Our corrections: MIT. Wording quoted from the lexicon: STEPBible.org, CC BY 4.0 |
| `scenes.tsv` | Our list: MIT. Names of places: OpenBible.info, CC BY 4.0 |

`npm run fetch` puts the source files in `raw/`. They are not part of this repository, and each keeps its own terms. [Sources and rights](../docs/sources.md) has the details of every source.

## 日本語データの利用条件

`ja-entries.tsv`、`ja-glosses.tsv`、`ja-names.tsv`、`ja-phrases.tsv`、`ja-parts.tsv`、`freedom-words.tsv`、`bungo-words.tsv`、`ja-lexicon.json` の日本語データは、[クリエイティブ・コモンズ 表示 4.0 国際ライセンス](https://creativecommons.org/licenses/by/4.0/deed.ja)（CC BY 4.0）で利用できます。上のクレジットを表示し、ライセンスへのリンクを付け、変更した場合はその旨を示してください。STEPBible.orgのクレジットは必ず残してください。ほとんどがAI（Claude）の書いた下書きで、人による確認は受けていません。内容に食い違いがある場合は、英語の説明を優先してください。
