// The 66 books: STEPBible code, OSIS code, chapters are counted from the texts.
// [step, osis, English, English short, Japanese, Japanese short]
const rows = `
Gen|Gen|Genesis|Gen|創世記|創
Exo|Exod|Exodus|Exod|出エジプト記|出
Lev|Lev|Leviticus|Lev|レビ記|レビ
Num|Num|Numbers|Num|民数記|民
Deu|Deut|Deuteronomy|Deut|申命記|申
Jos|Josh|Joshua|Josh|ヨシュア記|ヨシ
Jdg|Judg|Judges|Judg|士師記|士
Rut|Ruth|Ruth|Ruth|ルツ記|ルツ
1Sa|1Sam|1 Samuel|1 Sam|サムエル記上|サム上
2Sa|2Sam|2 Samuel|2 Sam|サムエル記下|サム下
1Ki|1Kgs|1 Kings|1 Kgs|列王紀上|王上
2Ki|2Kgs|2 Kings|2 Kgs|列王紀下|王下
1Ch|1Chr|1 Chronicles|1 Chr|歴代志上|代上
2Ch|2Chr|2 Chronicles|2 Chr|歴代志下|代下
Ezr|Ezra|Ezra|Ezra|エズラ記|エズ
Neh|Neh|Nehemiah|Neh|ネヘミヤ記|ネヘ
Est|Esth|Esther|Esth|エステル記|エス
Job|Job|Job|Job|ヨブ記|ヨブ
Psa|Ps|Psalms|Ps|詩篇|詩
Pro|Prov|Proverbs|Prov|箴言|箴
Ecc|Eccl|Ecclesiastes|Eccl|伝道の書|伝
Sng|Song|Song of Solomon|Song|雅歌|雅
Isa|Isa|Isaiah|Isa|イザヤ書|イザ
Jer|Jer|Jeremiah|Jer|エレミヤ書|エレ
Lam|Lam|Lamentations|Lam|哀歌|哀
Ezk|Ezek|Ezekiel|Ezek|エゼキエル書|エゼ
Dan|Dan|Daniel|Dan|ダニエル書|ダニ
Hos|Hos|Hosea|Hos|ホセア書|ホセ
Jol|Joel|Joel|Joel|ヨエル書|ヨエ
Amo|Amos|Amos|Amos|アモス書|アモ
Oba|Obad|Obadiah|Obad|オバデヤ書|オバ
Jon|Jonah|Jonah|Jonah|ヨナ書|ヨナ
Mic|Mic|Micah|Mic|ミカ書|ミカ
Nam|Nah|Nahum|Nah|ナホム書|ナホ
Hab|Hab|Habakkuk|Hab|ハバクク書|ハバ
Zep|Zeph|Zephaniah|Zeph|ゼパニヤ書|ゼパ
Hag|Hag|Haggai|Hag|ハガイ書|ハガ
Zec|Zech|Zechariah|Zech|ゼカリヤ書|ゼカ
Mal|Mal|Malachi|Mal|マラキ書|マラ
Mat|Matt|Matthew|Matt|マタイによる福音書|マタイ
Mrk|Mark|Mark|Mark|マルコによる福音書|マルコ
Luk|Luke|Luke|Luke|ルカによる福音書|ルカ
Jhn|John|John|John|ヨハネによる福音書|ヨハネ
Act|Acts|Acts|Acts|使徒行伝|使徒
Rom|Rom|Romans|Rom|ローマ人への手紙|ローマ
1Co|1Cor|1 Corinthians|1 Cor|コリント人への第一の手紙|Ⅰコリ
2Co|2Cor|2 Corinthians|2 Cor|コリント人への第二の手紙|Ⅱコリ
Gal|Gal|Galatians|Gal|ガラテヤ人への手紙|ガラ
Eph|Eph|Ephesians|Eph|エペソ人への手紙|エペ
Php|Phil|Philippians|Phil|ピリピ人への手紙|ピリ
Col|Col|Colossians|Col|コロサイ人への手紙|コロ
1Th|1Thess|1 Thessalonians|1 Thess|テサロニケ人への第一の手紙|Ⅰテサ
2Th|2Thess|2 Thessalonians|2 Thess|テサロニケ人への第二の手紙|Ⅱテサ
1Ti|1Tim|1 Timothy|1 Tim|テモテへの第一の手紙|Ⅰテモ
2Ti|2Tim|2 Timothy|2 Tim|テモテへの第二の手紙|Ⅱテモ
Tit|Titus|Titus|Titus|テトスへの手紙|テト
Phm|Phlm|Philemon|Phlm|ピレモンへの手紙|ピレ
Heb|Heb|Hebrews|Heb|ヘブル人への手紙|ヘブ
Jas|Jas|James|Jas|ヤコブの手紙|ヤコ
1Pe|1Pet|1 Peter|1 Pet|ペテロの第一の手紙|Ⅰペテ
2Pe|2Pet|2 Peter|2 Pet|ペテロの第二の手紙|Ⅱペテ
1Jn|1John|1 John|1 John|ヨハネの第一の手紙|Ⅰヨハ
2Jn|2John|2 John|2 John|ヨハネの第二の手紙|Ⅱヨハ
3Jn|3John|3 John|3 John|ヨハネの第三の手紙|Ⅲヨハ
Jud|Jude|Jude|Jude|ユダの手紙|ユダ
Rev|Rev|Revelation|Rev|ヨハネの黙示録|黙示`;

export const BOOKS = rows.trim().split('\n').map((row) => {
  const [step, osis, en, enShort, ja, jaShort] = row.split('|');
  return { step, osis, en, enShort, ja, jaShort };
});
export const NT_START = 39;
// The parts of the Bible, by the number of their first book.
export const SECTIONS = [
  { first: 0, en: 'Law', ja: '律法' }, { first: 5, en: 'History', ja: '歴史書' },
  { first: 17, en: 'Poetry', ja: '詩歌' }, { first: 22, en: 'Prophets', ja: '預言書' },
  { first: 39, en: 'Gospels', ja: '福音書' }, { first: 43, en: 'Acts', ja: '使徒行伝' },
  { first: 44, en: 'Letters', ja: '書簡' }, { first: 65, en: 'Revelation', ja: '黙示録' },
];
export const byStep = new Map(BOOKS.map((b, i) => [b.step, i]));
export const byOsis = new Map(BOOKS.map((b, i) => [b.osis, i]));
