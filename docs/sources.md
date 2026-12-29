# Sources and rights

- Tagged Hebrew and Greek, and lexicons: [STEPBible.org](https://www.STEPBible.org), Tyndale House Cambridge, [CC BY 4.0](https://github.com/STEPBible/STEPBible-Data). Reformatted here, and part of the dictionary entries translated into Japanese by an AI model (Claude), which STEPBible.org has not reviewed. Credit is required and shown on the site.
- Places: [OpenBible.info Bible Geocoding Data](https://github.com/openbibleinfo/Bible-Geocoding-Data), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Reduced here to one spot for each place. Credit is required and shown on the site.
- Coasts and lakes: [Natural Earth](https://www.naturalearthdata.com), public domain.
- フリーダム・バイブル: [eBible.org](https://ebible.org/details.php?id=jpnm), public domain, edition of 19 December 2026. eBible.org calls it a draft and asks for corrections. It does not say who translated it, from what, or how. Its verses are divided exactly as in the World English Bible, which eBible.org also publishes, down to the same five empty ones. So it may have been translated from that English version. A copy is kept in `data/freedom-bible.txt`, because the file at eBible.org changes without notice.
- KJV: [eBible.org](https://ebible.org/details.php?id=eng-kjv2006), file of 15 November 2026. A copy is kept in `data/kjv.txt`, with a few wrongly split words joined again ("where unto") and the psalm titles marked.
- BSB: the publisher's own file at [bereanbible.com](https://bereanbible.com/bsb.txt), public domain (CC0), dated 31 July 2026. A copy is kept in `data/bsb.txt`.
- 文語訳: [bible_databases](https://github.com/scrollmapper/bible_databases). A few verses are divided again, and 2 Chronicles 2:13 is filled in, from [Wikisource](https://ja.wikisource.org).
- 口語訳: [open-bibles](https://github.com/seven1m/open-bibles).
- Used only for checking, and not shown on the site: the Hebrew Bible and the Septuagint word list of [Open Scriptures](https://github.com/openscriptures) (CC BY 4.0). [What has been checked](checks.md) says how.
- The KJV is public domain outside the United Kingdom, where it is under Crown copyright.
- The 口語訳 (1954/55) is public domain in Japan. **Its status in the United States is disputed**: copyright there may still be running. So the published site does not carry it. It is used only in development: to read with `npm run dev`, to match the spelling of names, and to test the Japanese meanings.
- Fonts: Gentium Plus, Noto Serif Hebrew, Alegreya Sans, Zen Old Mincho, Zen Kaku Gothic New (SIL Open Font License).
