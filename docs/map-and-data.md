# The map and the data

How the files behind the site are built, and how each word gets its place on the map.

## How the data is made

| File in `public/data` | Contents |
| --- | --- |
| `graph.bin` | node positions, word counts, word–verse threads, word–word links (read by `src/graph.ts`) |
| `map.json` | coasts, grid, names of lands and towns, outlines of the groups of words, the parts of the Bible |
| `words.json`, `books.json` | labels, meanings, book names, verses per chapter, and where Hebrew Bibles number verses differently |
| `source/<book>.json` | each verse's words in order, with their form and contextual meaning |
| `text/<version>/<book>.json` | the four versions, on the KJV's verse numbering |
| `lexicon/*.json` | dictionary entries, in English and, where translated, in Japanese |

Choices worth knowing:

- Words are grouped as the STEPBible lexicon groups them: by Strong's number, with unrelated words that share a number kept apart (H2617a חֶסֶד "kindness", H2617b "shame").
- Hebrew prefixes and suffixes ("and", "in", "his") are not nodes. Nor are the few Old Testament words rebuilt from the Greek.
- New Testament words are included if either the critical text or the text behind the KJV has them.
- Psalm titles count as part of verse 1.
- Septuagint links come from notes in Abbott-Smith's lexicon, matched by spelling and corrected where a look-alike was matched. Ambiguous spellings are left out, so an absent link does not mean there is none.
- BSB leaves out 16 verses for textual reasons, and the フリーダム・バイブル four (Luke 17:36, Acts 8:37, 15:34 and 24:7). The 文語訳 leaves out 15.
- Where the 文語訳 runs verses together, the text stands at each of them, marked with all their numbers, such as 4–5.
- Errors found in the source files are corrected in separate tables, not in the files. [What has been checked](checks.md) lists them.
- The フリーダム・バイブル closes Romans 14 with the three verses that the KJV has at 16:25–27. They are moved there.
- Links to other sites are made in `src/links.ts`. Blue Letter Bible, Bible Hub and 原語で聖書検索 go by Strong's number. The STEP Bible needs the STEPBible's own letter too. Sefaria and the 新共同訳 number about 2,000 Old Testament verses as Hebrew Bibles do.
- The 口語訳 goes to `data/dev`, not `public/data`. Only `npm run dev` serves it, and `npm run build` stops if it finds a copy among the site's files.

## Where a word stands

1. The name of a place stands at that place.
2. Any other word goes to one of the places its verses belong to: the one nearest, all told, to the rest. It never lands at a spot between places that no verse belongs to.
3. In the Gospels and Acts, a verse belongs to where it happens or where its words are spoken: the Sermon on the Mount near Capernaum, the crucifixion at Jerusalem. `data/scenes.tsv` lists these places passage by passage. A place the verse names counts too, by half as much.
4. In the other books, a verse belongs to the places it names. If it names none, it borrows from verses close by in its chapter. If there are none, it counts, weakly, for where its book is set. Letters always count for where they were sent.
5. A word belongs to a place in Israel, Jerusalem above all, if at least two fifths of its use is known to be there, however rare it is. If the place is only borrowed from verses close by, the word must also be found in five verses or more.
6. Words found in 60 verses or more that belong to no one region lie loosely round Israel, the most used nearest: Greek ones towards Anatolia, Hebrew ones towards Arabia.
7. The rest, about 5,100, are scattered over the lands. Each is drawn towards the book on the ring that it is found in most, and the rarer it is, the more strongly. Greek ones lie to the north-west and Hebrew ones elsewhere. Near the border they mix. The words that cross it, or stand closest to it, are those tied most closely to the other language: first the same word, person or place in both, then those with the most counterparts. Words with no counterpart lie furthest from it.

Things to keep in mind when reading the map:

- Outside the Gospels and Acts, naming a place counts as being there, even if the event happens elsewhere. So Old Testament words of the temple or the law, whose verses often name no place, may stand further from Jerusalem or Sinai than they should.
- Of the 260 passages in `data/scenes.tsv`, 11 are placed by a guess, because the Bible does not say where they happen. Most of Jesus' teaching on the way to Jerusalem (Luke 10–18) is among them, set by the Jordan. These count for less.
- **A scattered word says nothing about the land it lies in.** Only words close to a name or inside an outline stand there because of the places in their verses.
- A scattered word lies towards its book, but often not right beside it. Of those found in a single verse, about seven in ten are within 10 degrees of their book, as seen from Jerusalem. Some books have more rare words than there is room for nearby, and the words near the border between the languages keep to it.
- An outline marks 14 words or more used at places over 300 km from Jerusalem that stand close together. Its colour is that of the language most of them belong to. Nearby places can share one.
- Distances shrink away from Jerusalem, so Israel is drawn larger than life. The map also reaches further to the west and east than to the north and south.
- Israel is far smaller on the map than its words need, so they spread well beyond it, over what are really Syria and the desert. What holds is their order: Galilee's words to the north, Jerusalem's in the middle and Judah's to the south. The more of a well-used word's use is known to be at its place, the nearer it stands.
- Where there is no room, words move outwards to the nearest free spot. In and near Israel they keep to the land. In the groups further away they may cover some sea, and the coast is drawn over them.
- The faint lines seen while nothing is chosen are not a count. They show words found in 2 to 30 verses, and where a book is closely tied to a place, they are brightened or thinned so that each such tie can be seen. Without this, Daniel at Babylon would outshine all the rest. Choose a word to see all its threads, drawn alike.
- Many places are uncertain. Each stands at the spot OpenBible.info rates highest. "Babylon" in 1 Peter and Revelation, which it reads as Rome, is kept at Babylon.
