# How the Japanese meanings are made and checked

This describes the process as it stands on 29 December 2026. It is a record of current practice, not a finished standard: the process will be revised later, and [Questions for the next revision](#questions-for-the-next-revision) lists where it is weakest.

It is written for anyone who maintains the site, adds meanings, or reviews them. No Hebrew, Greek or statistics is assumed.

## In short

- Every Hebrew, Aramaic and Greek word should have a short Japanese meaning. 7,395 of 14,526 now do. Because those are the common words, they cover 97.1% of all word uses in the Bible.
- Most are drafts written by an AI model (Claude). **No reader of Hebrew or Greek has reviewed them.**
- Each draft is tested by computer against two Japanese Bibles, the 口語訳 and the 文語訳. The test asks whether the translators used that wording in the verses where the word occurs.
- The test is good at catching a meaning that belongs to a different word. It cannot judge nuance, and it often cannot confirm a right meaning either.
- The site marks every draft as a draft, whether or not it passes. Where a meaning has several parts and only some pass, it names those.

## Where a meaning comes from

The site shows the first of these that exists. If none does, it shows the English meaning and says that there is no Japanese one yet.

| Order | Source | Words | Share of all word uses | Tested? |
| --- | --- | ---: | ---: | --- |
| 1 | `data/ja-lexicon.json`: the project owner's own entries | 2 | under 0.1% | No |
| 2 | `data/ja-glosses.tsv`: drafts | 4,829 | 90.6% | Yes |
| 3 | Names matched to the 口語訳 by computer | 2,564 | 6.5% | No |
| – | No Japanese meaning yet | 7,131 | 2.9% | – |

An owner's entry always replaces a draft. Moving a meaning there is also the only way, at present, to record that a person has approved it.

"Word" means an entry in the STEPBible lexicon. These follow Strong's numbers, with a letter added where one number covers unrelated words. For example, H2617a חֶסֶד is いつくしみ ("kindness"), while H2617b, spelled the same, means "shame" and still has no Japanese meaning.

## How a draft is written

The drafts were written in four rounds, from different evidence:

| Round | Words | Written from |
| --- | --- | --- |
| First | 678 of the most used words | The lexicon's English meanings. This was before the test existed |
| Second | The other 1,299 words used 20 times or more | The lexicon's English senses, plus the terms that stand out in the word's own verses in the two Japanese Bibles |
| Third | The 1,199 words used 10 to 19 times | The same as the second |
| Fourth | The 1,653 words used 5 to 9 times | The same as the second |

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
| Every part agrees | The translators' wording in these verses supports each part | 2,774 | 訳語は下書きです。口語訳または文語訳の該当箇所の訳し方と合っています。 |
| Some parts agree | It supports the parts the site names, and the others are unconfirmed | 1,519 | 訳語は下書きです。「銀」は口語訳または文語訳の該当箇所の訳し方と合っていますが、ほかは未確認です。 |
| No part agrees | It supports none of them | 523 | 訳語は未確認の下書きです。 |
| Cannot be tested | Nothing is left to look for, as with その（冠詞） | 13 | Same |

A part can fail in two ways. **No** means that the wording is not there often enough. **Shared** means that it is there, but another word may explain it, so it proves nothing.

Names carry their own note, 口語訳との自動照合による表記です。, and the owner's entries carry none.

A part that does not agree is not necessarily wrong. It is a reason to look again. Often it is a modern word the two versions do not use, as in しし・ライオン for "lion", or a sense found in one or two verses. This is why unconfirmed parts are kept and marked, and not removed.

After looking at the evidence, about 75 meanings were reworded: about 30 in the second round, 28 in the third and 17 in the fourth. The others stayed as they were. **The rule should not be loosened to let more drafts pass.**

## How far the test can be trusted

`npm run ja:accuracy` measures the figures in this section. The first round's figure needs the drafts as they were originally:

```
git show a098134:data/ja-glosses.tsv > first-round.tsv
npm run ja:accuracy -- --drafts first-round.tsv
```

### It rarely passes a wrong meaning from elsewhere

| Meaning given to each word | Agrees | Shared | No |
| --- | ---: | ---: | ---: |
| Its own draft | 88.3% | 9.9% | 1.8% |
| A random other word's | 0.2% | 1.6% | 98.1% |
| That of the word most often beside it | 7.1% | 57.0% | 35.9% |
| Grammar words: their own draft | 51.2% | 24.4% | 24.4% |
| Grammar words: a random other grammar word's | 3.1% | 9.2% | 87.7% |

In this table a meaning agrees if any one of its parts does. The first three rows leave out grammar words such as "from" and "if", which Japanese often expresses in other ways.

**The 88.3% is not the share of meanings that are correct.** It is flattering for three reasons:

- Meanings that failed were reworded before it was measured.
- The second, third and fourth rounds were drafted using the same two Bibles that then tested them.
- The limits in the rule (15%, 5%, 30%) were chosen by trying them on the words of the first two rounds.

Fairer figures come from drafts as they were first written, before any rewording:

| Round | Ordinary words | At least one part agrees | Parts that agree |
| --- | ---: | ---: | ---: |
| First, written before the test existed | 581 | 94.8% | 89.3% |
| Third, written with the evidence from the two Bibles | 1,159 | 88.8% | 69.6% |
| Fourth, written with the same kind of evidence | 1,626 | 78.8% | 58.4% |

The figures fall from round to round because each round's words are rarer, and rarer words are harder to confirm. They do not show that the later drafts are worse, or that they are as good. No such figure was recorded for the second.

### It leaves many right parts unconfirmed

Each part of a meaning is judged by itself:

| Part tested | Agrees | Shared | No |
| --- | ---: | ---: | ---: |
| The draft's own parts, without step 5 | 65.3% | 12.3% | 22.3% |
| The draft's own parts, as the site shows them | 68.7% | 11.0% | 20.4% |
| A random wrong part added to the draft | 0.2% | 1.3% | 98.5% |
| A part added from the word most often beside it | 6.8% | 51.9% | 41.3% |

So a wrong part from elsewhere is almost never named as confirmed. A wrong part from a word that is often nearby is named about once in 15 times. For words used 5 to 9 times it was 16.1%, about once in 6, although only 137 of them have a neighbour close enough to test. That is the mistake to look for in a review.

Nearly a third of the drafts' own parts are unconfirmed. Some of them were wrong. After the fourth round, the words that share a Strong's number were compared with each other, and 12 meanings held a sense of another word under the same number. H4759a "vision", for example, also said 鏡 ("mirror"), which is H4759b. Seven of the 12 were from earlier rounds, and an earlier read-through had missed them. All 12 are corrected. The test had left each of those parts unconfirmed.

The drafts, the read-through and the comparison are all the work of the same AI model, so none of this is a review.

### It says little about rare words

To imitate rare words, common words were tested on only a few of their verses. Here a meaning agrees if any one of its parts does:

| Verses | Right meaning agrees | Right meaning shared | Right meaning no | Neighbour's meaning agrees |
| ---: | ---: | ---: | ---: | ---: |
| 1 | 1.4% | 64.5% | 34.1% | 0.1% |
| 2 | 34.4% | 38.8% | 26.8% | 0.0% |
| 3 | 47.9% | 35.1% | 17.0% | 0.0% |
| 5 | 60.7% | 29.7% | 9.6% | 0.6% |
| 10 | 76.2% | 19.8% | 4.0% | 3.6% |
| 20 | 88.1% | 10.3% | 1.6% | 6.0% |

With few verses the test stays cautious: it seldom passes a neighbour's meaning, but it cannot confirm most right ones either. In a single verse there is almost no way to tell which word a term translates. This matters for the words still to be done, of which 3,836 are used only once. Truly rare words may do somewhat better than this, since their meanings also tend to be rarer, but that has not been measured.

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
2. List the words: `npm run ja:worklist -- 3 4` gives those used 3 or 4 times that have no meaning.
3. Write the meanings, following the conventions above.
4. Add them to `data/ja-glosses.tsv`: the number, a TAB, the meaning. Use each number once.
5. Run `npm run data -- --list-unconfirmed`. It rebuilds the site's data and lists every draft with no part that agrees.
6. Look up the verses of each draft in that list. Reword it if the translators' choice is better, and leave it if there is a good reason for it. Compare words that share a Strong's number with each other.
7. Run `npm test`, then `npm run ja:accuracy`, and update the figures here.

What is left:

| Uses | 3–4 | 2 | 1 | Total |
| --- | ---: | ---: | ---: | ---: |
| Words | 1,587 | 1,708 | 3,836 | 7,131 |

About 580 of these are probably names, judging by the capital letter in their English meaning.

## Questions for the next revision

None of these is decided.

1. **Unconfirmed parts.** They are kept and marked. Who decides whether each is right, and should any be removed?
2. **Human review.** Who reviews, in what order, and how is it recorded? A separate "reviewed" mark, with the reviewer and date, would keep a reviewed draft distinct from an owner's entry. Theologically weighty words such as חֶסֶד, πνεῦμα and λόγος could come first.
3. **Rare words.** What other evidence could confirm them? Candidates are related words in the same language, their Greek or Hebrew counterparts, and printed Japanese lexicons, if their licences allow it.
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
