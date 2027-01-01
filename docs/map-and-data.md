# The map and the data

How the files behind the site are built, and how each word gets its place on the map.

## How the data is made

| File in `public/data` | Contents |
| --- | --- |
| `graph.bin` | node positions, word counts, word–verse threads, word–word links (read by `src/graph.ts`) |
| `map.json` | coasts, grid, names of lands and towns, outlines of the groups of words, the parts of the Bible |
| `words.json`, `books.json` | labels, meanings, book names, verses per chapter, and where Hebrew Bibles number verses differently |
| `source/<book>.json` | each verse's words in order, with their form and contextual meaning, divided into parts in Hebrew, and the Japanese of what is in no dictionary |
| `order/<book>.json` | the phrases of the Berean Standard Bible, and the source words behind each |
| `match/<version>/<book>.json` | the words of the フリーダム・バイブル and the 文語訳, with the source word behind each |
| `text/<version>/<book>.json` | the five versions, on the KJV's verse numbering |
| `lexicon/*.json` | dictionary entries, in English and, where translated, in Japanese |

Choices worth knowing:

- Words are grouped as the STEPBible lexicon groups them: by Strong's number, with unrelated words that share a number kept apart (H2617a חֶסֶד "kindness", H2617b "shame").
- Hebrew prefixes and suffixes ("and", "in", "his") are not nodes. A verse's source words show them, divided from the word by a line. Nor are the few Old Testament words rebuilt from the Greek.
- New Testament words are included if either the critical text or the text behind the KJV has them.
- Psalm titles count as part of verse 1.
- Septuagint links come from notes in Abbott-Smith's lexicon, matched by spelling and corrected where a look-alike was matched. Ambiguous spellings are left out, so an absent link does not mean there is none.
- BSB and the Free Bible Version leave out the same 16 verses for textual reasons, and the フリーダム・バイブル four (Luke 17:36, Acts 8:37, 15:34 and 24:7). The 文語訳 leaves out 15.
- The English word order comes from the translation tables of the BSB's publisher. Their Hebrew and Greek differ here and there from STEPBible's, so the words are paired by spelling and Strong's number: 443,272 of 447,086 (99.1%) have a partner. A word without one is shown as not translated. In 5 verses (Exodus 38:28, Deuteronomy 32:43, Judges 16:14, 1 Chronicles 1:17 and Psalm 145:13) the tables have other English than the BSB's text, so these keep the order of the Hebrew.
- Where the 文語訳 runs verses together, the text stands at each of them, marked with all their numbers, such as 4–5.
- The Free Bible Version sometimes divides its sentences between verses differently, so a phrase may stand one verse earlier or later than in the others. Its 3 John 1:15 is joined to verse 14.
- Errors found in the source files are corrected in separate tables, not in the files. [What has been checked](checks.md) lists them.
- The フリーダム・バイブル closes Romans 14 with the three verses that the KJV has at 16:25–27. They are moved there.
- Links to other sites are made in `src/links.ts`. Blue Letter Bible, Bible Hub and 原語で聖書検索 go by Strong's number. The STEP Bible needs the STEPBible's own letter too. Sefaria and the 新共同訳 number about 2,000 Old Testament verses as Hebrew Bibles do.
- The 口語訳 goes to `data/dev`, not `public/data`. Only `npm run dev` serves it, and `npm run build` stops if it finds a copy among the site's files.

## How Japanese words are matched to the source words

**This is unfinished, and wrong in places.** We know of no published list that ties a Japanese Bible to the Hebrew and Greek word by word, so `scripts/lib/match.mjs` works one out for the フリーダム・バイブル and the 文語訳:

1. It divides each verse into words, and keeps those with kanji or katakana and the longer ones in hiragana.
2. It counts which Japanese words and source words keep turning up in the same verses, at about the same place.
3. It looks for our [Japanese meanings](japanese-meanings.md) of the source words in the verse.
4. It ties a word only where a meaning fits or the count is clear, and leaves it out otherwise. Pronouns such as 私 and 彼 are tied only where the verse leaves little doubt.

| | フリーダム・バイブル | 文語訳 |
| --- | --- | --- |
| Words tied | 249,554 | 222,150 |
| Kanji and katakana that light up | 68% | 64% |
| Source words that have a match, without the small words | 73% | 67% |

The AI model (Claude) that wrote the matching also read 80 verses taken at random. It found about 1 tie in 100 wrong in the フリーダム・バイブル and 2 in 100 in the 文語訳. No person has checked this, and a reader who knows the languages may well find more.

What is still open: particles, short words in hiragana, most numbers of more than one word, and pronouns where several fit. Where a word stands more than once in a verse, the wrong one may light up. `npm run match:ja` makes the lists again. Run it after changing the Japanese meanings, and update the figures here.

## Where a word stands

1. The name of a place stands at that place.
2. Any other word goes to one of the places its verses belong to: the one nearest, all told, to the rest. It never lands at a spot between places that no verse belongs to.
3. A verse belongs to where it happens or where its words are spoken: the giving of the law at Sinai, the building of the temple at Jerusalem, the Sermon on the Mount near Capernaum. `data/scenes.tsv` lists these places passage by passage, for the Old Testament, the Gospels and Acts. A place the verse names counts too, by half as much.
4. Where the Bible gives no such place, a verse belongs to the places it names. This goes for lists, borders, prophecies against other nations, Proverbs and most of the Psalms. If the verse names none, it borrows from verses close by in its chapter. If there are none, it counts, weakly, for where its book is set. Letters always count for where they were sent.
5. A word belongs to a place in Israel if at least two fifths of its use is known to be there. If the place is only borrowed from verses close by, the word must also be found in five verses or more. Words found in only one or two verses do not stand there, unless they are the name of the place. Two fifths is also enough for a place more than 300 km away, however often the word is used: Moses and Aaron stand at Sinai.
6. Jerusalem lies midway between the other places. So a word whose verses are spread up and down Israel is not put at Jerusalem, but in a loose fringe round Israel. Beyond it lie the words found in 60 verses or more that belong to no one region, the most used nearest. In both, Greek words lie towards Anatolia and Hebrew ones towards Arabia.
7. The rest, about 5,000, are scattered over the lands. Each is drawn towards the book on the ring that it is found in most, and the rarer it is, the more strongly. Greek ones lie to the north-west and Hebrew ones elsewhere. Near the border they mix. The words that cross it, or stand closest to it, are those tied most closely to the other language: first the same word, person or place in both, then those with the most counterparts. Words with no counterpart lie furthest from it.

Things to keep in mind when reading the map:

- Of the 914 passages in `data/scenes.tsv`, 13 are placed by a guess, because the Bible does not say where they happen. Most of Jesus' teaching on the way to Jerusalem (Luke 10–18) is among them, set by the Jordan. These count for less. So do 14 passages of prophecy and wisdom whose place is given only by the heading or setting of the book, such as much of Isaiah.
- Some words have two homes. "Altar" is found in 137 verses set at Sinai and in 122 set at or near Jerusalem, so it stands at neither, but round Israel.
- **A scattered word says nothing about the land it lies in.** Only words close to a name or inside an outline stand there because of the places in their verses.
- A scattered word lies towards its book, but often not right beside it. Of those found in a single verse, about six in ten are within 10 degrees of their book, as seen from Jerusalem. Some books have more rare words than there is room for nearby, and the words near the border between the languages keep to it.
- An outline marks 14 words or more used at places over 300 km from Jerusalem that stand close together. Its colour is that of the language most of them belong to. Nearby places can share one.
- Distances shrink away from Jerusalem, so Israel is drawn larger than life. The map also reaches further to the west and east than to the north and south.
- Israel is far smaller on the map than its words need, so they spread well beyond it, over what are really Syria, Egypt and the desert. The words used most at a place, and most only there, stand nearest to it. After them come words found in 5 to 19 verses that belong mostly to one place outside Jerusalem, such as Hannah at Shiloh. The lighter a word, the further out it stands and the more room it has. The sides hold: Galilee's words lie to the north, and Judah's to the south.
- Where there is no room, words move outwards to the nearest free spot. In and near Israel they keep to the land. In the groups further away they may cover some sea, and the coast is drawn over them.
- The faint lines seen while nothing is chosen are not a count. They show words found in 2 to 30 verses, and where a book is closely tied to a place, they are brightened or thinned so that each such tie can be seen. Without this, Daniel at Babylon would outshine all the rest. Choose a word to see all its threads, drawn alike.
- Many places are uncertain. Each stands at the spot OpenBible.info rates highest. "Babylon" in 1 Peter and Revelation, which it reads as Rome, is kept at Babylon.
- **Nobody knows where Eden was**, and OpenBible.info's leading answer says so. Its next one is in Armenia. The spot on the map is our choice: between the Tigris and the Euphrates, the two rivers of Genesis 2:14 that are still known, and between Assyria and Babylon, a little to the west. The words of Genesis 2 and 3 stand there, and so do Cain and Abel.
- For 25 other names, the leading answer is that the name is not a place, or that the place is unknown. Each stands at the next answer that has a position, so take its spot lightly. They are Ai (Jeremiah 49:3), Baalah (Joshua 15:29), Bether, Caleb Ephrathah, Ezel, Gibbar, Gibea, Goiim (Genesis 14), Hadad-rimmon, Hammath (1 Chronicles 2:55), Hara, Harim, Harosheth-hagoyim, Heres (Judges 8:13), Lehem, Mezahab, Misgab, Nebo (Ezra 10:43), Nehelam, Resen, Senaah, Tarshish where it names a kind of ship, Tishbe, the Valley of Baca and Zelzah.
