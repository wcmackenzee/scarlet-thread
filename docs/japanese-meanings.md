# How the Japanese meanings are made and checked

This describes the process as it stands on 29 December 2026. It is a record of current practice, not a finished standard: the process will be revised later, and [Questions for the next revision](#questions-for-the-next-revision) lists where it is weakest.

It is written for anyone who maintains the site, adds meanings, or reviews them. No Hebrew, Greek or statistics is assumed.

## In short

- Every Hebrew, Aramaic and Greek word should have a short Japanese meaning. 8,982 of 14,526 now do. Because those are the common words, they cover 98.4% of all word uses in the Bible.
- Most are drafts written by an AI model (Claude). **No reader of Hebrew or Greek has reviewed them.**
- Each draft is tested by computer against two Japanese Bibles, the 口語訳 and the 文語訳. The test asks whether the translators used that wording in the verses where the word occurs.
- The test is good at catching a meaning that belongs to a different word. It cannot judge nuance, and it often cannot confirm a right meaning either.
- The site marks every draft as a draft, whether or not it passes. Where a meaning has several parts and only some pass, it names those. Parts with weaker evidence, from a related word, get a separate note that does not call them confirmed.

## Where a meaning comes from

The site shows the first of these that exists. If none does, it shows the English meaning and says that there is no Japanese one yet.

| Order | Source | Words | Share of all word uses | Tested? |
| --- | --- | ---: | ---: | --- |
| 1 | `data/ja-lexicon.json`: the project owner's own entries | 2 | under 0.1% | No |
| 2 | `data/ja-glosses.tsv`: drafts | 6,416 | 91.9% | Yes |
| 3 | Names matched to the 口語訳 by computer | 2,564 | 6.5% | No |
| – | No Japanese meaning yet | 5,544 | 1.6% | – |

An owner's entry always replaces a draft. Moving a meaning there is also the only way, at present, to record that a person has approved it.

"Word" means an entry in the STEPBible lexicon. These follow Strong's numbers, with a letter added where one number covers unrelated words. For example, H2617a חֶסֶד is いつくしみ ("kindness"), while H2617b, spelled the same, means "shame" and still has no Japanese meaning.

## How a draft is written

The drafts were written in five rounds, from different evidence:

| Round | Words | Written from |
| --- | --- | --- |
| First | 678 of the most used words | The lexicon's English meanings. This was before the test existed |
| Second | The other 1,299 words used 20 times or more | The lexicon's English senses, plus the terms that stand out in the word's own verses in the two Japanese Bibles |
| Third | The 1,199 words used 10 to 19 times | The same as the second |
| Fourth | The 1,653 words used 5 to 9 times | The same as the second |
| Fifth | The 1,587 words used 3 or 4 times | The same as the second |

`npm run ja:worklist` prints the evidence used from the second round on, one word to a line. This is one from the third:

```
H1367 גְּבוּלָה border 10 | 境6 業4 嗣4 奪っ2 | 産業4 境界3
```

This gives the number, the word, its English meaning and how often it is used (10 times). After that come the terms most typical of its verses, first in the 口語訳 and then in the 文語訳, each with the number of verses that have it. Here 境 and 境界 ("border") fit the English. 業, 嗣 and 産業 come from the inheritance the border surrounds, so they are not its meaning. Telling these apart is the drafter's judgement, guided by the English.

Where unrelated words share a Strong's number, the line ends with `not:` and the others under that number. Their senses do not belong in this word's meaning.

Conventions:

- Keep it short: usually one to three parts separated by ・, with the main sense first. Example: 銀・金銭.
- Use modern character forms, and the dictionary form of verbs.
- Prefer the word the 口語訳 uses where it has a settled one, such as バプテスマ or しもべ.
- Put explanations in （ ）, and use 〜 where another word would stand: その（冠詞）, 〜の上に. The test ignores both.
- Do not copy wording that is now considered discriminatory. H6883 צָרַעַת is 重い皮膚病, not らい病, although this means it cannot pass the test.

## How a draft is tested

The 口語訳 and the 文語訳 were each translated from the Hebrew and Greek by scholars. So the right meaning of a word should turn up in that word's verses far more often than in the rest of the Bible. `npm run data` tests every draft this way, using `scripts/lib/witness.mjs`.

**1. Make the texts comparable.** Old character forms become modern ones (國 → 国). The 口語訳 is searched both as written and with its furigana, so しもべ is found where the text has 僕.

**2. Decide what to look for.** Each part of a meaning is tested by itself. It is reduced to its kanji without endings, because the versions spell endings differently: 起こす becomes 起. If there are several groups of kanji, a verse must have all of them, except for very general ones such as 者 or 物. A meaning written only in kana loses common endings, or its last letter.

**3. Count.** In at least one of the two versions, both must hold:

- The part appears in at least 15% of the word's verses.
- That is more than chance explains. Given how common the part is across the Bible, the probability of so many matches must be 5% or less.

**4. Rule out neighbours.** Words that often appear together, such as silver and gold, would otherwise pass for each other. So the test looks for rivals: words found in at least 30% of the matching verses that fit the meaning better than the tested word does. It takes the three best. For each, it sets aside the verses containing that rival and repeats step 3 on the rest. The part must still pass every time.

"Fit" is the overlap between the verses that have the word and the verses that have the meaning: twice the number they share, divided by the two totals added together.

**5. Look again for rarer senses.** A rarer sense is found in few of a word's verses, so it can fail step 3 even when it is right. If some parts of a meaning passed and others did not, the others are tested once more, only on the verses where no passing part is found. G5154 τρίτος shows why: 第三の ("third") passes at once, and 三度目 ("the third time") passes in the verses where 第三 is not said.

### Weaker support from a related word

A word used three or four times gives the test little to work with. So a part that does not agree by itself is also looked for among the words this one is linked to on the site: its related forms, its Greek, Hebrew or Aramaic counterparts, and borrowed words. The part counts as **supported** only if both of these hold:

- It is found in at least one of the word's own verses.
- It passes steps 3 and 4 for a linked word, in that word's verses, leaving out any verse that the two words share. At least five verses must remain.

Names and grammar words are not used for this. For example, H5380 נָשַׁב "to blow" has 吹く, which does not agree by itself in three verses. It is found there, and it agrees for a linked word, so it is supported.

**Supported is not confirmed.** The site keeps the two apart, and the counts in the next section do not include it.

### An example: gold and silver

| Word | Meaning tested | In the word's verses | In all verses | In its verses without the other metal | Result |
| --- | --- | ---: | ---: | ---: | --- |
| H2091 זָהָב "gold" | 金 | 327 of 336 | 1.8% | 196 of 197 | Agrees |
| H2091 זָהָב "gold" | 銀 | 130 of 336 | 1.0% | 1 of 197 | Shared |
| H3701 כֶּסֶף "silver" | 銀 | 271 of 343 | 1.0% | 142 of 204 | Agrees |

(Counts are from the 口語訳.) 銀 is far too common in the verses about gold to be chance, but it disappears once the word for silver is set aside.

The same test showed 金 agreeing with the word for *silver*, which looked like a mistake. It was not: where gold is not mentioned, the 口語訳 often translates כֶּסֶף as 金 read かね, "money". The draft had been 銀 alone, and is now 銀・金銭. The site still says that only 銀 is confirmed, because the versions write 金 and not 金銭.

## What the results mean

| Result | Meaning | Drafts | What the site says |
| --- | --- | ---: | --- |
| Every part agrees | The translators' wording in these verses supports each part | 3,331 | 訳語は下書きです。口語訳または文語訳の該当箇所の訳し方と合っています。 |
| Some parts agree | It supports the parts the site names, and the others are unconfirmed | 2,202 | 訳語は下書きです。「銀」は口語訳または文語訳の該当箇所の訳し方と合っていますが、ほかは未確認です。 |
| No part agrees | It supports none of them | 866 | 訳語は未確認の下書きです。 |
| Cannot be tested | Nothing is left to look for, as with その（冠詞） | 17 | Same |

A part can fail in two ways. **No** means that the wording is not there often enough. **Shared** means that it is there, but another word may explain it, so it proves nothing.

If a related word supports any of the unconfirmed parts, a second note names them: 「吹く」は、この単語の節にも、つながりのある単語の節にも見られます。弱い手がかりで、確認にはあたりません。 This is so for 413 parts of 367 drafts.

Names carry their own note, 口語訳との自動照合による表記です。, and the owner's entries carry none.

A part that does not agree is not necessarily wrong. It is a reason to look again. Often it is a modern word the two versions do not use, as in しし・ライオン for "lion", or a sense found in one or two verses. This is why unconfirmed parts are kept and marked, and not removed.

After looking at the evidence, about 195 meanings were reworded: about 30 in the second round, 28 in the third, 17 in the fourth and 120 in the fifth. The fifth has more because about 150 of its doubtful drafts were compared with every verse the word is used in, and many proved too literal or missed a sense. The others stayed as they were. **The rule should not be loosened to let more drafts pass.**

## How far the test can be trusted

`npm run ja:accuracy` measures the figures in this section. The first round's figure needs the drafts as they were originally:

```
git show a098134:data/ja-glosses.tsv > first-round.tsv
npm run ja:accuracy -- --drafts first-round.tsv
```

### It rarely passes a wrong meaning from elsewhere

| Meaning given to each word | Agrees | Shared | No |
| --- | ---: | ---: | ---: |
| Its own draft | 84.4% | 13.4% | 2.2% |
| A random other word's | 0.1% | 1.6% | 98.3% |
| That of the word most often beside it | 7.2% | 57.7% | 35.0% |
| Grammar words: their own draft | 46.6% | 26.0% | 27.4% |
| Grammar words: a random other grammar word's | 2.8% | 6.0% | 91.2% |

In this table a meaning agrees if any one of its parts does. The first three rows leave out grammar words such as "from" and "if", which Japanese often expresses in other ways.

**The 84.4% is not the share of meanings that are correct.** It is flattering for three reasons:

- Meanings that failed were reworded before it was measured.
- The second to fifth rounds were drafted using the same two Bibles that then tested them.
- The limits in the rule (15%, 5%, 30%) were chosen by trying them on the words of the first two rounds.

Fairer figures come from drafts as they were first written, before any rewording:

| Round | Ordinary words | At least one part agrees | Parts that agree |
| --- | ---: | ---: | ---: |
| First, written before the test existed | 581 | 94.8% | 89.3% |
| Third, written with the evidence from the two Bibles | 1,159 | 88.8% | 69.6% |
| Fourth, written with the same kind of evidence | 1,626 | 78.8% | 58.4% |
| Fifth, written with the same kind of evidence | 1,560 | 70.1% | 49.2% |

The figures fall from round to round because each round's words are rarer, and rarer words are harder to confirm. They do not show that the later drafts are worse, or that they are as good. No such figure was recorded for the second.

### It leaves many right parts unconfirmed

Each part of a meaning is judged by itself:

| Part tested | Agrees | Shared | No |
| --- | ---: | ---: | ---: |
| The draft's own parts, without step 5 | 61.0% | 15.8% | 23.3% |
| The draft's own parts, as the site shows them | 63.9% | 14.2% | 21.8% |
| A random wrong part added to the draft | 0.1% | 1.1% | 98.8% |
| A part added from the word most often beside it | 6.9% | 52.8% | 40.3% |

So a wrong part from elsewhere is almost never named as confirmed. A wrong part from a word that is often nearby is named about once in 15 times, and rare words are no worse on average: 7.8% for words in up to 4 verses, and 5.4% for those in 5 to 9. (An earlier version of this page gave 16.1% for the latter. That compared those words only with each other, not with every word that has a meaning.)

The danger is two rare words that nearly always occur together, such as the instruments listed in Daniel 3. Within the fifth round, 48 words had a neighbour like that, and its meaning passed for half of them. That is the mistake to look for in a review.

More than a third of the drafts' own parts are unconfirmed. Some of them were wrong. After the fourth round, the words that share a Strong's number were compared with each other, and 12 meanings held a sense of another word under the same number. H4759a "vision", for example, also said 鏡 ("mirror"), which is H4759b. Seven of the 12 were from earlier rounds, and an earlier read-through had missed them. All 12 are corrected. The test had left each of those parts unconfirmed. The same comparison found no such mix-up in the fifth round.

The drafts, the read-through and the comparison are all the work of the same AI model, so none of this is a review.

### It says little about rare words

To imitate rare words, common words were tested on only a few of their verses. Here a meaning agrees if any one of its parts does:

| Verses | Right meaning agrees | Right meaning shared | Right meaning no | Neighbour's meaning agrees |
| ---: | ---: | ---: | ---: | ---: |
| 1 | 1.4% | 64.5% | 34.1% | 0.6% |
| 2 | 34.4% | 38.8% | 26.8% | 0.0% |
| 3 | 47.9% | 35.1% | 17.0% | 0.0% |
| 5 | 60.7% | 29.7% | 9.6% | 0.6% |
| 10 | 76.2% | 19.8% | 4.0% | 3.6% |
| 20 | 88.1% | 10.3% | 1.6% | 5.9% |

With few verses the test stays cautious: it seldom passes a neighbour's meaning, but it cannot confirm most right ones either. In a single verse there is almost no way to tell which word a term translates. This matters for the words still to be done, of which 3,836 are used only once. Truly rare words may do somewhat better than this, since their meanings also tend to be rarer, but that has not been measured.

### Support from a related word is a hint

To see what the weaker label is worth, parts already confirmed for words in 5 to 9 verses were looked for in only a few of those verses, with wrong parts offered beside them. This is the share that was supported:

| Verses | The word's own confirmed parts | A random other word's | That of the word most often beside it | Another meaning of the linked word |
| ---: | ---: | ---: | ---: | ---: |
| 1 | 34.0% | 0.0% | 1.7% | 6.6% |
| 2 | 39.0% | 0.0% | 2.0% | 10.2% |
| 3 | 40.8% | 0.0% | 2.2% | 16.2% |

In a single verse this finds far more right parts than the test itself, and it rarely supports a neighbour's. Its weak point is the last column: words that are related often differ in just the way that matters, and it can support a sense that belongs only to the other word. This is why it has its own label. The figures are probably a little generous, because the parts used were ones the test had already confirmed.

## What the test cannot show

- **Nuance.** It shows that translators chose a wording. It does not show how that wording differs from the Hebrew or Greek in range, tone or theology.
- **Completeness.** It does not notice a missing sense. A sense found in few of a word's verses can also fail even when it is right, although step 5 finds some of these.
- **Which sense belongs in which verse.** A word has one meaning line for the whole Bible.
- **Independence from the two Bibles.** If both versions share a habit or an old interpretation, the test rewards following it. A better modern word can fail.
- **Exact wording.** Comparing kanji without endings can confuse words that share a character, such as 金 "gold" and 金 "money".
- **Names.** These are matched by where they occur and how they sound, and are not checked afterwards. Their accuracy has not been measured. 223 of 2,787 names found no match.
- **The owner's entries.** They are shown as written. An entry also applies to every word that shares its Strong's number, even unrelated ones (520 numbers cover more than one word), so an entry for H2617 would label both "kindness" and "shame".

## Doing the next batch

1. Run `npm run data`, so that the lists are up to date.
2. List the words: `npm run ja:worklist -- 2 2` gives those used twice that have no meaning.
3. Write the meanings, following the conventions above.
4. Add them to `data/ja-glosses.tsv`: the number, a TAB, the meaning. Use each number once.
5. Run `npm run data -- --list-unconfirmed`. It rebuilds the site's data and lists every draft with no part that agrees.
6. Look up the verses of each draft in that list. Reword it if the translators' choice is better, and leave it if there is a good reason for it. Compare words that share a Strong's number with each other.
7. Run `npm test`, then `npm run ja:accuracy`, and update the figures here.

What is left:

| Uses | 2 | 1 | Total |
| --- | ---: | ---: | ---: |
| Words | 1,708 | 3,836 | 5,544 |

About 490 of these are probably names, judging by the capital letter in their English meaning.

## Questions for the next revision

None of these is decided.

1. **Unconfirmed parts.** They are kept and marked. Who decides whether each is right, and should any be removed?
2. **Human review.** Who reviews, in what order, and how is it recorded? A separate "reviewed" mark, with the reviewer and date, would keep a reviewed draft distinct from an owner's entry. Theologically weighty words such as חֶסֶד, πνεῦμα and λόγος could come first.
3. **Rare words.** What could confirm them? Related words now give weak support to some, but the test can confirm almost nothing about a word used once. Printed Japanese lexicons, if their licences allow it, or a reader of Hebrew and Greek may be the only sound way to do the rest.
4. **An independent measure.** A reviewer could judge a random sample without seeing the test's results. That would give a true accuracy figure, which nothing here does.
5. **Names.** Check a sample, and find the 223 that are missing.
6. **Meaning in context.** Should a word with several senses show the one that fits the verse?
7. **Shared numbers.** Should an owner's entry name the exact word (H2617a) and not only the number?

## Where things are

| File | Purpose |
| --- | --- |
| `data/ja-glosses.tsv` | The drafts |
| `data/ja-lexicon.json` | The owner's entries, imported with `npm run import:strongs` |
| `scripts/ja-worklist.mjs` | Lists words without a meaning, with evidence |
| `scripts/lib/witness.mjs` | The test |
| `scripts/lib/glosses.mjs` | Name matching, and reading the two data files |
| `scripts/build-data.mjs` | Chooses each word's meaning, runs the test and records the result |
| `scripts/ja-accuracy.mjs` | Measures how far the test can be trusted |
| `test/witness.test.mjs` | Checks that right meanings pass and wrong ones do not |

The source texts and their licences are listed in [Sources and rights](sources.md).
