# How the Japanese meanings are made and checked

This describes the process as it stands on 29 December 2026. It is a record of current practice, not a finished standard: the process will be revised later, and [Questions for the next revision](#questions-for-the-next-revision) lists where it is weakest.

It is written for anyone who maintains the site, adds meanings, or reviews them. No Hebrew, Greek or statistics is assumed.

## In short

- Every Hebrew, Aramaic and Greek word should have a short Japanese meaning. 4,543 of 14,526 now do. Because those are the common words, they cover 91.0% of all word uses in the Bible.
- Most are drafts written by an AI model (Claude). **No reader of Hebrew or Greek has reviewed them.**
- Each draft is tested by computer against two Japanese Bibles, the 口語訳 and the 文語訳. The test asks whether the translators used that wording in the verses where the word occurs.
- The test is good at catching a meaning that belongs to a different word. It cannot judge nuance, and it does not test every part of a meaning that lists several.
- The site marks every draft as a draft, whether or not it passes.

## Where a meaning comes from

The site shows the first of these that exists. If none does, it shows the English meaning and says that there is no Japanese one yet.

| Order | Source | Words | Share of all word uses | Tested? |
| --- | --- | ---: | ---: | --- |
| 1 | `data/ja-lexicon.json`: the project owner's own entries | 2 | under 0.1% | No |
| 2 | `data/ja-glosses.tsv`: drafts | 1,977 | 84.5% | Yes |
| 3 | Names matched to the 口語訳 by computer | 2,564 | 6.5% | No |
| – | No Japanese meaning yet | 9,983 | 9.0% | – |

An owner's entry always replaces a draft. Moving a meaning there is also the only way, at present, to record that a person has approved it.

"Word" means an entry in the STEPBible lexicon. These follow Strong's numbers, with a letter added where one number covers unrelated words. For example, H2617a חֶסֶד is いつくしみ ("kindness"), while H2617b, spelled the same, means "shame" and still has no Japanese meaning.

## How a draft is written

The drafts were written in two rounds, from different evidence:

| Round | Words | Written from |
| --- | --- | --- |
| First | 678 of the most used words | The lexicon's English meanings. This was before the test existed |
| Second | The other 1,299 words used 20 times or more | The lexicon's English senses, plus the terms that stand out in the word's own verses in the two Japanese Bibles |

`npm run ja:worklist` prints the evidence for the second kind of round, one word to a line:

```
H1367 גְּבוּלָה border 10 | 境6 業4 嗣4 奪っ2 | 産業4 境界3
```

This gives the number, the word, its English meaning and how often it is used (10 times). After that come the terms most typical of its verses, first in the 口語訳 and then in the 文語訳, each with the number of verses that have it. Here 境 and 境界 ("border") fit the English. 業, 嗣 and 産業 come from the inheritance the border surrounds, so they are not its meaning. Telling these apart is the drafter's judgement, guided by the English.

Conventions:

- Keep it short: one to three alternatives separated by ・, with the main sense first. Example: 銀・金銭.
- Use modern character forms, and the dictionary form of verbs.
- Prefer the word the 口語訳 uses where it has a settled one, such as バプテスマ or しもべ.
- Put explanations in （ ）, and use 〜 where another word would stand: その（冠詞）, 〜の上に. The test ignores both.
- Do not copy wording that is now considered discriminatory. H6883 צָרַעַת is 重い皮膚病, not らい病, although this means it cannot pass the test.

## How a draft is tested

The 口語訳 and the 文語訳 were each translated from the Hebrew and Greek by scholars. So the right meaning of a word should turn up in that word's verses far more often than in the rest of the Bible. `npm run data` tests every draft this way, using `scripts/lib/witness.mjs`.

**1. Make the texts comparable.** Old character forms become modern ones (國 → 国). The 口語訳 is searched both as written and with its furigana, so しもべ is found where the text has 僕.

**2. Decide what to look for.** Each alternative is reduced to its kanji without endings, because the versions spell endings differently: 起こす becomes 起. If there are several groups of kanji, a verse must have all of them, except for very general ones such as 者 or 物. A meaning written only in kana loses common endings, or its last letter.

**3. Count.** In at least one of the two versions, both must hold:

- The meaning appears in at least 15% of the word's verses.
- That is more than chance explains. Given how common the meaning is across the Bible, the probability of so many matches must be 5% or less.

A verse counts if it has **any one** of the alternatives.

**4. Rule out neighbours.** Words that often appear together, such as silver and gold, would otherwise pass for each other. So the test looks for rivals: words found in at least 30% of the matching verses that fit the meaning better than the tested word does. It takes the three best. For each, it sets aside the verses containing that rival and repeats step 3 on the rest. The meaning must still pass every time.

"Fit" is the overlap between the verses that have the word and the verses that have the meaning: twice the number they share, divided by the two totals added together.

### An example: gold and silver

| Word | Meaning tested | In the word's verses | In all verses | In its verses without the other metal | Result |
| --- | --- | ---: | ---: | ---: | --- |
| H2091 זָהָב "gold" | 金 | 327 of 336 | 1.8% | 196 of 197 | Agrees |
| H2091 זָהָב "gold" | 銀 | 130 of 336 | 1.0% | 1 of 197 | Shared |
| H3701 כֶּסֶף "silver" | 銀 | 271 of 343 | 1.0% | 142 of 204 | Agrees |

(Counts are from the 口語訳.) 銀 is far too common in the verses about gold to be chance, but it disappears once the word for silver is set aside.

The same test showed 金 agreeing with the word for *silver*, which looked like a mistake. It was not: where gold is not mentioned, the 口語訳 often translates כֶּסֶף as 金 read かね, "money". The draft had been 銀 alone, and is now 銀・金銭.

## What the results mean

| Result | Meaning | Drafts | What the site says |
| --- | --- | ---: | --- |
| Agrees | The translators' wording in these verses supports at least one alternative | 1,831 | 訳語は下書きです。口語訳または文語訳の該当箇所の訳し方と合っています。 |
| Shared | The wording is there, but another word may explain it, so this proves nothing | 89 | 訳語は未確認の下書きです。 |
| No | The wording is not there often enough | 50 | Same |
| Cannot be tested | Nothing is left to look for, as with その（冠詞） | 7 | Same |

Names carry their own note, 口語訳との自動照合による表記です。, and the owner's entries carry none.

A draft that does not agree is not necessarily wrong. It is a reason to look again. After looking at the evidence, about 30 meanings were reworded. The others stayed as they were, and 146 drafts are still unconfirmed. **The rule should not be loosened to let more drafts pass.**

## How far the test can be trusted

`npm run ja:accuracy` measures the figures in this section. The first round's figure needs the drafts as they were originally:

```
git show a098134:data/ja-glosses.tsv > first-round.tsv
npm run ja:accuracy -- --drafts first-round.tsv
```

### It rarely passes a wrong meaning from elsewhere

| Meaning given to each word | Agrees | Shared | No |
| --- | ---: | ---: | ---: |
| Its own draft | 95.2% | 3.8% | 1.0% |
| A random other word's | 0.5% | 1.8% | 97.7% |
| That of the word most often beside it | 7.9% | 51.0% | 41.1% |
| Grammar words: their own draft | 62.9% | 14.3% | 22.9% |
| Grammar words: a random other grammar word's | 5.2% | 8.1% | 86.7% |

The first three rows leave out grammar words such as "from" and "if", which Japanese often expresses in other ways.

**The 95.2% is not the share of meanings that are correct.** It is flattering for three reasons:

- Meanings that failed were reworded before it was measured.
- The second round was drafted using the same two Bibles that then tested it.
- The limits in the rule (15%, 5%, 30%) were chosen by trying them on these same words.

The fairest figure available is for the first round as originally written, before the test existed: 94.8% of its 581 ordinary words agree. Those are the most used words, which are also the easiest to confirm.

### It does not test every alternative

A meaning passes if any one alternative does. This is the largest gap in the process:

- Tested one at a time, only 68.4% of the alternatives in passing meanings agree. The rest are not shown to be wrong, but nothing supports them.
- When a random wrong alternative was added to meanings that agree, 95.2% of them still passed.

So "agrees" on 銀・金銭 means that at least one of the two is supported, not both.

### It says little about rare words

To imitate rare words, common words were tested on only a few of their verses:

| Verses | Right meaning agrees | Right meaning shared | Right meaning no | Neighbour's meaning agrees |
| ---: | ---: | ---: | ---: | ---: |
| 1 | 1.4% | 64.5% | 34.1% | 0.0% |
| 2 | 34.4% | 38.8% | 26.8% | 0.0% |
| 3 | 47.9% | 35.1% | 17.0% | 0.0% |
| 5 | 60.7% | 29.7% | 9.6% | 0.6% |
| 10 | 76.2% | 19.8% | 4.0% | 3.6% |
| 20 | 88.1% | 10.3% | 1.6% | 5.7% |

With few verses the test stays cautious: it seldom passes a neighbour's meaning, but it cannot confirm most right ones either. In a single verse there is almost no way to tell which word a term translates. This matters for the words still to be done, of which 3,836 are used only once. Truly rare words may do somewhat better than this, since their meanings also tend to be rarer, but that has not been measured.

## What the test cannot show

- **Nuance.** It shows that translators chose a wording. It does not show how that wording differs from the Hebrew or Greek in range, tone or theology.
- **Completeness.** It does not notice a missing sense. A sense found in few of a word's verses can also fail even when it is right.
- **Which sense belongs in which verse.** A word has one meaning line for the whole Bible.
- **Independence from the two Bibles.** If both versions share a habit or an old interpretation, the test rewards following it. A better modern word can fail.
- **Exact wording.** Comparing kanji without endings can confuse words that share a character, such as 金 "gold" and 金 "money".
- **Names.** These are matched by where they occur and how they sound, and are not checked afterwards. Their accuracy has not been measured. 223 of 2,787 names found no match.
- **The owner's entries.** They are shown as written. An entry also applies to every word that shares its Strong's number, even unrelated ones (520 numbers cover more than one word), so an entry for H2617 would label both "kindness" and "shame".

## Doing the next batch

1. Run `npm run data`, so that the lists are up to date.
2. List the words: `npm run ja:worklist -- 10 19` gives those used 10 to 19 times that have no meaning.
3. Write the meanings, following the conventions above.
4. Add them to `data/ja-glosses.tsv`: the number, a TAB, the meaning. Use each number once.
5. Run `npm run data -- --list-unconfirmed`. It rebuilds the site's data and lists every draft that does not agree.
6. Look up the verses of each draft in that list. Reword it if the translators' choice is better, and leave it if there is a good reason for it.
7. Run `npm test`, then `npm run ja:accuracy`, and update the figures here.

What is left:

| Uses | 10–19 | 5–9 | 3–4 | 2 | 1 | Total |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Words | 1,199 | 1,653 | 1,587 | 1,708 | 3,836 | 9,983 |

About 750 of these are probably names, judging by the capital letter in their English meaning.

## Questions for the next revision

None of these is decided.

1. **Test each alternative separately.** Should the site show which are supported, and should unsupported ones be removed?
2. **Human review.** Who reviews, in what order, and how is it recorded? A separate "reviewed" mark, with the reviewer and date, would keep a reviewed draft distinct from an owner's entry. Theologically weighty words such as חֶסֶד, πνεῦμα and λόγος could come first.
3. **Rare words.** What other evidence could confirm them? Candidates are related words in the same language, their Greek or Hebrew counterparts, and printed Japanese lexicons, if their licences allow it.
4. **An independent measure.** A reviewer could judge a random sample without seeing the test's results. That would give a true accuracy figure, which nothing here does.
5. **Names.** Check a sample, and find the 223 that are missing.
6. **Meaning in context.** Should a word with several senses show the one that fits the verse?
7. **Wording on the site.** Does 合っています ("matches") claim too much for a meaning with several alternatives?
8. **Shared numbers.** Should an owner's entry name the exact word (H2617a) and not only the number?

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
