# How the Japanese meanings are made and checked

This describes the process as it stands on 29 December 2026. It is a record of current practice, not a finished standard: the process will be revised later, and [Questions for the next revision](#questions-for-the-next-revision) lists where it is weakest.

It is written for anyone who maintains the site, adds meanings, or reviews them. No Hebrew, Greek or statistics is assumed.

## In short

- Every Hebrew, Aramaic and Greek word has a short Japanese meaning: all 14,526 of them.
- Most are drafts written by an AI model (Claude). **No reader of Hebrew or Greek has reviewed them.**
- Each draft is tested by computer against three Japanese Bibles: the 口語訳, the 文語訳 and the フリーダム・バイブル. The test asks whether any of them uses that wording in the verses where the word occurs.
- The test is good at catching a meaning that belongs to a different word. It cannot judge nuance, and it often cannot confirm a right meaning either, above all for rare words. 2,898 of the 11,924 drafts have no confirmed part.
- The longer dictionary entries are in Japanese too, all 14,526 of them. [They are drafts that no test covers](#the-dictionary-entries).
- The site marks every draft as a draft, whether or not it passes. Where a meaning has several parts and only some pass, it names those. Parts with weaker evidence, from a related word, get a separate note that does not call them confirmed.

## Where a meaning comes from

The site shows the first of these that exists. Every word has one now. If a change to the data brings a word that has none, the site shows its English meaning and says so.

| Order | Source | Words | Share of all word uses | Tested? |
| --- | --- | ---: | ---: | --- |
| 1 | `data/ja-lexicon.json`: the project owner's own entries | 2 | under 0.1% | No |
| 2 | `data/ja-glosses.tsv`: drafts | 11,924 | 93.5% | Yes |
| 3 | `data/ja-names.tsv`: names set by hand from the 口語訳 or the フリーダム・バイブル, where the matching went wrong | 25 | under 0.1% | No |
| 4 | Names matched to the 口語訳 by computer | 2,575 | 6.5% | No |

An owner's entry always replaces a draft. Moving a meaning there is also the only way, at present, to record that a person has approved it.

"Word" means an entry in the STEPBible lexicon. These follow Strong's numbers, with a letter added where one number covers unrelated words. For example, H2617a חֶסֶד is いつくしみ ("kindness"), while H2617b, spelled the same, means "shame" and is 恥・恥ずべき事.

## How a draft is written

The drafts were written in seven rounds, from different evidence:

| Round | Words | Written from |
| --- | --- | --- |
| First | 678 of the most used words | The lexicon's English meanings. This was before the test existed |
| Second | The other 1,299 words used 20 times or more | The lexicon's English senses, plus the terms that stand out in the word's own verses in the 口語訳 and the 文語訳 |
| Third | The 1,199 words used 10 to 19 times | The same as the second |
| Fourth | The 1,653 words used 5 to 9 times | The same as the second |
| Fifth | The 1,587 words used 3 or 4 times | The same as the second |
| Sixth | The 1,673 words used twice | The same as the second |
| Seventh | The 3,835 words used once | The same as the second |

`npm run ja:worklist` prints the evidence used from the second round on, one word to a line. It leaves out the フリーダム・バイブル, so that no draft is written from it and it can serve as a separate check. This is one from the third:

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
- Do not copy wording that is now considered discriminatory. H6883 צָרַעַת is 重い皮膚病, not らい病, although it does not pass the test.

## How a draft is tested

The right meaning of a word should turn up in that word's verses far more often than in the rest of the Bible. `npm run data` tests every draft this way, using `scripts/lib/witness.mjs`, in three Japanese Bibles:

- **The 口語訳 and the 文語訳** were each translated from the Hebrew and Greek by scholars. The published site does not carry the 口語訳, but the test still uses it ([Sources and rights](sources.md) says why).
- **The フリーダム・バイブル**, added after the fifth round, is in modern Japanese. It is a draft, and nobody has said who made it or from what. It may have been translated from English. So its agreement shows that a wording fits the verse, but is weaker evidence that the wording renders the Hebrew or Greek word.

**1. Make the texts comparable.** Old character forms become modern ones (國 → 国). The 口語訳 is searched both as written and with its furigana, so しもべ is found where the text has 僕.

**2. Decide what to look for.** Each part of a meaning is tested by itself. It is reduced to its kanji without endings, because the versions spell endings differently: 起こす becomes 起. If there are several groups of kanji, a verse must have all of them, except for very general ones such as 者 or 物. A meaning written only in kana loses common endings, or its last letter.

**3. Count.** In at least one of the three versions, both must hold:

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

The same test showed 金 agreeing with the word for *silver*, which looked like a mistake. It was not: where gold is not mentioned, the 口語訳 often translates כֶּסֶף as 金 read かね, "money". The draft had been 銀 alone, and is now 銀・金銭. The site still says that only 銀 is confirmed, because the versions write 金 far more often than 金銭.

## What the results mean

| Result | Meaning | Drafts | What the site says |
| --- | --- | ---: | --- |
| Every part agrees | The wording of these verses supports each part | 5,871 | 訳語は下書きです。口語訳、文語訳、フリーダム・バイブルのいずれかの該当箇所の訳し方と合っています。 |
| Some parts agree | It supports the parts the site names, and the others are unconfirmed | 3,155 | 訳語は下書きです。「銀」は口語訳、文語訳、フリーダム・バイブルのいずれかの該当箇所の訳し方と合っていますが、ほかは未確認です。 |
| No part agrees | It supports none of them | 2,864 | 訳語は未確認の下書きです。 |
| Cannot be tested | Nothing is left to look for, as with その（冠詞） | 34 | Same |

A part can fail in two ways. **No** means that the wording is not there often enough. **Shared** means that it is there, but another word may explain it, so it proves nothing.

If a related word supports any of the unconfirmed parts, a second note names them: 「吹く」は、この単語の節にも、つながりのある単語の節にも見られます。弱い手がかりで、確認にはあたりません。 This is so for 741 parts of 662 drafts.

Names carry their own note, 口語訳との自動照合による表記です。 The 25 set by hand say 日本語訳聖書から選んだ表記です。人による確認はまだです。 The owner's entries carry none.

A part that does not agree is not necessarily wrong. It is a reason to look again. Often it is a word the versions seldom use, as in しし・ライオン for "lion", or a sense found in one or two verses. This is why unconfirmed parts are kept and marked, and not removed.

After looking at the evidence, about 220 meanings were reworded: about 30 in the second round, 28 in the third, 17 in the fourth, 120 in the fifth and 26 in the last two. The fifth has more because about 150 of its doubtful drafts were compared with every verse the word is used in, and many proved too literal or missed a sense. In the last two rounds, only the 303 drafts that shared no wording with any of their verses were read again. **The rest of the unconfirmed drafts of those rounds were not looked up one by one.** The others stayed as they were. **The rule should not be loosened to let more drafts pass.**

## How far the test can be trusted

`npm run ja:accuracy` measures the figures in this section. `--with` chooses the versions to test against. The first round's figures need the drafts as they were originally:

```
git show a098134:data/ja-glosses.tsv > first-round.tsv
npm run ja:accuracy -- --drafts first-round.tsv --with kougo,bungo
```

### It rarely passes a wrong meaning from elsewhere

| Meaning given to each word | Agrees | Shared | No |
| --- | ---: | ---: | ---: |
| Its own draft | 70.3% | 23.3% | 6.4% |
| A random other word's | 0.1% | 1.4% | 98.5% |
| That of the word most often beside it | 9.0% | 60.2% | 30.9% |
| Grammar words: their own draft | 45.1% | 27.7% | 27.3% |
| Grammar words: a random other grammar word's | 1.9% | 7.7% | 90.4% |

In this table a meaning agrees if any one of its parts does. The first three rows leave out grammar words such as "from" and "if", which Japanese often expresses in other ways.

**The 70.3% is not the share of meanings that are correct.** It is flattering for three reasons:

- Meanings that failed were reworded before it was measured.
- The second to seventh rounds were drafted using two of the three Bibles that test them.
- The limits in the rule (15%, 5%, 30%) were chosen by trying them on the words of the first two rounds.

Fairer figures come from drafts as they were first written, before any rewording. The first two figures use the two Bibles the test had then. The last two use only the フリーダム・バイブル, which no draft was written from:

| Round | Ordinary words | Two Bibles: at least one part agrees | Two Bibles: parts that agree | フリーダム・バイブル: at least one part agrees | フリーダム・バイブル: parts that agree |
| --- | ---: | ---: | ---: | ---: | ---: |
| First, written before the test existed | 581 | 94.8% | 89.3% | 90.2% | 85.3% |
| Third, written with the evidence from the two Bibles | 1,159 | 88.8% | 69.6% | 76.4% | 57.4% |
| Fourth, written with the same kind of evidence | 1,626 | 78.8% | 58.5% | 64.1% | 44.9% |
| Fifth, written with the same kind of evidence | 1,560 | 70.1% | 49.2% | 55.2% | 36.9% |
| Sixth, written with the same kind of evidence | 1,655 | 54.9% | 41.5% | 38.7% | 28.5% |
| Seventh, written with the same kind of evidence | 3,795 | 41.2% | 34.5% | 24.2% | 20.2% |

The figures fall from round to round because each round's words are rarer, and rarer words are harder to confirm. They do not show that the later drafts are worse, or that they are as good. No such figure was recorded for the second.

The フリーダム・バイブル alone confirms less. That is partly because one version gives fewer chances than two, and partly because it was not the source of the drafts. How much is due to each has not been measured.

### What the third Bible changed

The フリーダム・バイブル was added on 29 December 2026, without changing any draft or the rule. The figures in this section were taken then, when there were 6,416 drafts. This is what each version confirmed, out of 8,646 parts confirmed in all, grammar words included:

| Version | Parts it confirms by itself | Parts lost if it is left out |
| --- | ---: | ---: |
| 口語訳 | 7,247 | 1,507 |
| 文語訳 | 4,123 | 328 |
| フリーダム・バイブル | 6,287 | 966 |

- 966 parts became confirmed, and 248 drafts that had no confirmed part now have one. **These rest on the フリーダム・バイブル alone**, or on it together with another version in step 5. The site does not mark them separately.
- 45 parts are no longer confirmed. All of them had passed only at step 5, which looks at the verses where no passing part is found. With a third version there are fewer of those.
- Wrong meanings pass a little more often too, because there is one more chance to agree. For the word most often beside the tested one, it rose from 7.2% to 8.9%.

With all 11,924 drafts, 12,296 parts are confirmed, and 1,543 of them would be lost without the フリーダム・バイブル.

### It leaves many right parts unconfirmed

Each part of a meaning is judged by itself:

| Part tested | Agrees | Shared | No |
| --- | ---: | ---: | ---: |
| The draft's own parts, without step 5 | 58.2% | 21.1% | 20.6% |
| The draft's own parts, as the site shows them | 60.1% | 20.0% | 19.9% |
| A random wrong part added to the draft | 0.1% | 0.9% | 99.0% |
| A part added from the word most often beside it | 8.3% | 56.2% | 35.5% |

So a wrong part from elsewhere is almost never named as confirmed. A wrong part from a word that is often nearby is named about once in 12 times. Rare words are no worse on average: 8.4% for words in up to 4 verses, and 7.1% for those in 5 to 9.

The danger is two rare words that nearly always occur together, such as the instruments listed in Daniel 3. Within the fifth round, 48 words had a neighbour like that, and its meaning passed for half of them when tested with two Bibles. That is the mistake to look for in a review.

About 40% of the drafts' own parts are unconfirmed. Some of them were wrong. After the fourth round, the words that share a Strong's number were compared with each other, and 12 meanings held a sense of another word under the same number. H4759a "vision", for example, also said 鏡 ("mirror"), which is H4759b. Seven of the 12 were from earlier rounds, and an earlier read-through had missed them. All 12 are corrected. The test had left each of those parts unconfirmed. The same comparison found no such mix-up in the fifth round, or in the last two.

The drafts, the read-through and the comparison are all the work of the same AI model, so none of this is a review.

### It says little about rare words

To imitate rare words, common words were tested on only a few of their verses. Here a meaning agrees if any one of its parts does:

| Verses | Right meaning agrees | Right meaning shared | Right meaning no | Neighbour's meaning agrees |
| ---: | ---: | ---: | ---: | ---: |
| 1 | 1.0% | 70.9% | 28.1% | 4.6% |
| 2 | 39.6% | 38.3% | 22.1% | 0.0% |
| 3 | 54.8% | 32.8% | 12.4% | 0.0% |
| 5 | 67.5% | 26.6% | 5.8% | 1.0% |
| 10 | 83.5% | 15.1% | 1.4% | 3.9% |
| 20 | 92.5% | 6.4% | 1.1% | 6.4% |

With few verses the test stays cautious: it seldom passes a neighbour's meaning, but it cannot confirm most right ones either. In a single verse there is almost no way to tell which word a term translates. Truly rare words do better than this, since their meanings also tend to be rarer: at least one part agrees for 41.2% of the words used once, as first drafted. That is weaker evidence than it looks. Those drafts were written with the terms of that same verse at hand, and a rare term passes there whichever word it translates. With the フリーダム・バイブル alone it is 24.2%.

### Support from a related word is a hint

To see what the weaker label is worth, parts already confirmed for words in 5 to 9 verses were looked for in only a few of those verses, with wrong parts offered beside them. This is the share that was supported:

| Verses | The word's own confirmed parts | A random other word's | That of the word most often beside it | Another meaning of the linked word |
| ---: | ---: | ---: | ---: | ---: |
| 1 | 37.3% | 0.0% | 2.2% | 7.4% |
| 2 | 43.4% | 0.0% | 2.2% | 14.3% |
| 3 | 45.2% | 0.0% | 3.4% | 20.9% |

In a single verse this finds far more right parts than the test itself, and it rarely supports a neighbour's. Its weak point is the last column: words that are related often differ in just the way that matters, and it can support a sense that belongs only to the other word. This is why it has its own label. The figures are probably a little generous, because the parts used were ones the test had already confirmed.

## What the test cannot show

- **Nuance.** It shows that a version chose a wording. It does not show how that wording differs from the Hebrew or Greek in range, tone or theology.
- **Completeness.** It does not notice a missing sense. A sense found in few of a word's verses can also fail even when it is right, although step 5 finds some of these.
- **Which sense belongs in which verse.** A word has one meaning line for the whole Bible.
- **Independence from the Bibles used.** If the versions share a habit or an old interpretation, the test rewards following it. One agreeing version is enough, and that may be the フリーダム・バイブル, whose origin is unknown. A better modern word can fail.
- **Exact wording.** Comparing kanji without endings can confuse words that share a character, such as 金 "gold" and 金 "money".
- **Names.** This test does not cover them. They are matched by where they occur and how they sound. A separate check on 29 December 2026 found that the フリーダム・バイブル spells 1,620 of the 2,575 the same way. The doubtful ones were read beside their verses, and the wrong ones corrected ([What has been checked](checks.md)). No person has reviewed them. 187 of 2,787 names have no match. Those have drafts instead, tested like the others.
- **The owner's entries.** They are shown as written. An entry also applies to every word that shares its Strong's number, even unrelated ones (520 numbers cover more than one word), so an entry for H2617 would label both "kindness" and "shame".

## Adding or changing meanings

No word is without a meaning now. These steps are for words that new data brings, and steps 5 to 7 also for changes to a draft.

1. Run `npm run data`, so that the lists are up to date.
2. List the words: `npm run ja:worklist -- 2 2` gives those used twice that have no meaning. `-- 1 1` does the same for those used once.
3. Write the meanings, following the conventions above.
4. Add them to `data/ja-glosses.tsv`: the number, a TAB, the meaning. Use each number once.
5. Run `npm run data -- --list-unconfirmed`. It rebuilds the site's data and lists every draft with no part that agrees.
6. Look up the verses of each draft in that list. Reword it if the translators' choice is better, and leave it if there is a good reason for it. Compare words that share a Strong's number with each other.
7. Run `npm test`, then `npm run ja:accuracy`, and update the figures here.

The dictionary entries take a name's Japanese from its meaning here. So a new or changed name can leave a phrase in `data/ja-entries.tsv` without a use or without a translation, and the build then says which. Keep notes such as （人名） out of a name, because they would appear inside the entries.

## The dictionary entries

Under **Dictionary entry**, the site shows what the lexicon says about a word. In Japanese it says 辞書の説明. The lexicon is in English. All 14,526 of its entries that the site uses have been put into Japanese, those of the most used words first.

**These translations are drafts written by an AI model (Claude), and nobody has reviewed them.** The site says so above each one, and gives the English original below it. The test described on this page does not cover them.

An entry is translated line by line, by `scripts/lib/entries.mjs`:

1. The computer takes out the Bible references, the Hebrew and Greek words, and the names that have a Strong's number, and puts them back afterwards. They are never retyped. References get Japanese book names, and names the spelling used on the site.
2. Whatever has a fixed form is translated by rules: lines such as "son of: …", grammar notes ("with accusative"), works and authors cited, and names inside a phrase. The rules are in `scripts/lib/entry-formulas.mjs`.
3. Every other phrase is translated once, in `data/ja-entries.tsv`, and used wherever it occurs. There are 33,977. A phrase that needs another translation for one word has a line of its own, with the number in front: `H0168:home`. There are 35 of these.

An entry appears in Japanese only when every line of it is translated, so no entry mixes the two languages. If a change to the data leaves one incomplete, the site shows it in English, with a note that says so. The titles of reference works keep their usual abbreviations, such as "Cremer" and "MM, VGT".

The computer checks that each phrase keeps all its references, names and source words, that no English is left in the Hebrew entries, and that every translation is still in use. After that, short phrases shared by unrelated words were read again, because one translation may not suit them all. Most of the 35 separate translations come from that. **None of this shows that a translation is right.**

To correct a translation, change its line in `data/ja-entries.tsv`. If new data brings phrases that have no translation yet:

1. `npm run ja:entries -- 1` lists them, with a number for each. `npm run ja:entries -- G0026,H7965` does the same for the words named.
2. Write a file with a line for each: the number, a TAB, the Japanese. Keep `{1}`, `{A}` and so on, which stand for what the computer puts back.
3. `npm run ja:entries -- --add FILE` checks the lines and adds them. `npm run ja:entries` shows how much is done.
4. Run `npm run data` and `npm test`, and update the figures here.

## Small words with no entry

Hebrew often joins a preposition and a pronoun into one short word, such as לוֹ "to him" or בָּהּ "in it". The source data gives these no number, so they have no entry and no place in the web. They appear only among the source words of a verse, 6,082 times. With a few other words that have no number, they make 410 different English phrases.

`data/ja-phrases.tsv` gives each phrase its Japanese, and `scripts/lib/phrases.mjs` puts it in place. Words that the English supplies are in （） in Japanese too: "[is] in it" is その中に（ある）. The Hebrew decides two things that the English leaves open:

- **One person or several.** English "you" can be either. The Japanese is あなた or あなたがた, by the ending of the Hebrew.
- **"Of" in the sense of "out of".** Where the Hebrew begins with מ, "of them" is そのうちの.

**These too are drafts written by an AI model (Claude), and nobody has reviewed them.** The test described on this page does not cover them, and the site does not mark them one by one. Each phrase has one translation for all its verses, although a Hebrew preposition can mean different things in different places.

## Small words joined to another

Hebrew also joins small words to a longer one: "and", "the" and the prepositions before it, and pronouns after it. So בְּרֵאשִׁית is בְּ "in" and רֵאשִׁית "beginning". STEPBible marks where the parts divide and gives the English of each, and 145,595 words have such parts, nearly half of the Hebrew. The site draws a line between them, and gives each part its meaning in the same colour.

The word itself has its usual Japanese meaning. `data/ja-parts.tsv` has the Japanese of everything joined to it, by the kind of part and its English in the verse: בְּ is 〜の中に・〜で for "in" and 〜とき for "when". A pronoun gets its ending from the word it is joined to: 彼の after a noun, 彼を after a verb, 彼 after a preposition.

**This table, too, was drafted by an AI model (Claude), and nobody has reviewed it.** The choice between the meanings of a part rests on STEPBible's English.

## Questions for the next revision

None of these is decided.

1. **Unconfirmed parts.** They are kept and marked. Who decides whether each is right, and should any be removed?
2. **Human review.** Who reviews, in what order, and how is it recorded? A separate "reviewed" mark, with the reviewer and date, would keep a reviewed draft distinct from an owner's entry. Theologically weighty words such as חֶסֶד, πνεῦμα and λόγος could come first.
3. **Rare words.** What could confirm them? Related words give weak support to some, but the test shows little about a word used once. Printed Japanese lexicons, if their licences allow it, or a reader of Hebrew and Greek may be the only sound way to check the rest.
4. **An independent measure.** A reviewer could judge a random sample without seeing the test's results. That would give a true accuracy figure, which nothing here does.
5. **Names.** Have a person check a sample, and the 187 that could not be matched. The spellings follow the 口語訳, and some differ from the フリーダム・バイブル on the site: ネブカデネザル there is ネブカドネザル.
6. **Meaning in context.** Should a word with several senses show the one that fits the verse?
7. **Shared numbers.** Should an owner's entry name the exact word (H2617a) and not only the number?
8. **The third Bible.** Should a part that only the フリーダム・バイブル confirms have a label of its own?
9. **The dictionary entries.** What could check them, apart from a person who reads both languages?

## Where things are

| File | Purpose |
| --- | --- |
| `data/ja-glosses.tsv` | The drafts |
| `data/ja-lexicon.json` | The owner's entries, imported with `npm run import:strongs` |
| `data/ja-names.tsv` | Names set by hand, each with the verse it comes from |
| `data/ja-entries.tsv` | The dictionary entries' phrases, with their Japanese |
| `scripts/ja-worklist.mjs` | Lists words without a meaning, with evidence |
| `scripts/lib/witness.mjs` | The test |
| `scripts/lib/glosses.mjs` | Name matching, and reading the data files |
| `scripts/build-data.mjs` | Chooses each word's meaning, runs the test and records the result |
| `scripts/lib/entries.mjs` | Puts the dictionary entries into Japanese |
| `scripts/lib/entry-formulas.mjs` | The rules for the fixed forms |
| `scripts/ja-entries.mjs` | Lists the phrases still to translate, and adds translations |
| `scripts/ja-accuracy.mjs` | Measures how far the test can be trusted |
| `test/witness.test.mjs` | Checks that right meanings pass and wrong ones do not |
| `test/entries.test.mjs` | Checks that the Japanese entries are complete |

The source texts and their licences are listed in [Sources and rights](sources.md).
