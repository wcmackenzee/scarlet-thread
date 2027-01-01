# 出典と権利

> **翻訳について**：この日本語版は、AI（Claude）が英語版をもとに作成した下書きです。できるかぎり正確に訳していますが、日本語を母語とする人による確認はまだ受けていません。内容に食い違いがある場合は、[英語版](../sources.md)を優先してください。

- 語の情報を付けたヘブライ語・ギリシャ語本文と辞書：[STEPBible.org](https://www.STEPBible.org)（Tyndale House Cambridge）、[CC BY 4.0](https://github.com/STEPBible/STEPBible-Data)。このサイト用に形式を変え、辞書の説明の一部をAI（Claude）が日本語に訳しています。この訳は、STEPBible.orgの確認を受けたものではありません。出典の表示が必要で、サイトに表示しています。
- 場所：[OpenBible.info Bible Geocoding Data](https://github.com/openbibleinfo/Bible-Geocoding-Data)、[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。場所ごとに一つの地点に絞っています。出典の表示が必要で、サイトに表示しています。
- 海岸線と湖：[Natural Earth](https://www.naturalearthdata.com)、パブリックドメイン。
- フリーダム・バイブル：[eBible.org](https://ebible.org/details.php?id=jpnm)、パブリックドメイン、2026年12月19日版。eBible.orgはこの訳を草案とし、改善の提案を募っています。だれが、何をもとに、どのように訳したかは書かれていません。節の分け方は、同じeBible.orgが発行する英語訳World English Bibleと完全に一致し、空になっている五つの節まで同じです。そのため、この英語訳から訳された可能性があります。eBible.orgのファイルは予告なく変わるので、`data/freedom-bible.txt` に写しを置いています。
- KJV：[eBible.org](https://ebible.org/details.php?id=eng-kjv2006)、2026年11月15日付のファイル。`data/kjv.txt` に写しを置いています。誤って分かれていた単語（「where unto」など）をつなぎ、詩篇の表題に印を付けました。
- BSB：発行元のファイル（[bereanbible.com](https://bereanbible.com/bsb.txt)）、パブリックドメイン（CC0）、2026年7月31日付。`data/bsb.txt` に写しを置いています。語句ごとのもとの原語は、発行元の[対訳表](https://bereanbible.com/bsb_tables.tsv)（パブリックドメイン、2026年10月27日付）から取り、`data/bsb-words.tsv` に収めています。
- Free Bible Version：© 2018 Dr. Jonathan Gallagher、[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)、[eBible.org](https://ebible.org/engfbv/copyright.htm)、2026年12月25日付のファイル。`data/fbv.txt` に写しを置いています。言葉は変えていません。詩篇の表題に印を付け、詩篇119篇の文字の名をそれぞれの段落の初めに置き、脚注を省き、サイトではヨハネの第三の手紙 1:15を14節につなげているだけです。出典の表示が必要で、サイトに表示しています。手を加えたものを配布するときは、同じライセンスにする必要があります。
- 文語訳：[bible_databases](https://github.com/scrollmapper/bible_databases)。[ウィキソース](https://ja.wikisource.org)をもとに、いくつかの節の区切りを直し、歴代志下 2:13を補いました。
- 口語訳：[open-bibles](https://github.com/seven1m/open-bibles)。
- 確認のためだけに使い、サイトには載せていないもの：[Open Scriptures](https://github.com/openscriptures) のヘブライ語聖書と、七十人訳の単語一覧（CC BY 4.0）。使い方は[確認したことと、していないこと](checks.md)で説明しています。
- KJVは、イギリス以外ではパブリックドメインです。イギリスでは国王の著作権（Crown copyright）のもとにあります。
- 口語訳（1954/55年）は、日本ではパブリックドメインです。**アメリカ合衆国での扱いには争いがあり**、著作権がまだ存続している可能性があります。そのため、公開するサイトには載せていません。使うのは開発のときだけです。`npm run dev` で読むほか、名前の表記の照合と、日本語の訳語の検証に使います。
- フォント：Gentium Plus、Noto Serif Hebrew、Alegreya Sans、Zen Old Mincho、Zen Kaku Gothic New（SIL Open Font License）。

## このサイトのデータを使うには

- **ソフトウェア**は、MITライセンスです。
- **日本語の訳語と辞書の説明**は、[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)です。「緋の糸」（Scarlet Thread）とSTEPBible.orgの両方のクレジットを表示し、ライセンスへのリンクを付け、変更した場合はその旨を示せば、複製、変更、配布ができます。辞書の説明はSTEPBibleの辞書を訳したものなので、そのクレジットは必ず残してください。表示する文面は[データの利用条件](https://github.com/wcmackenzee/scarlet-thread/blob/main/data/LICENSE.md)にあります。
- 日本語のほとんどはAIが書いたもので、人による確認は受けていません。配布するときは、その旨を伝えてください。
- 聖書の本文とそのほかの資料には、上に記したそれぞれの条件が適用されます。
