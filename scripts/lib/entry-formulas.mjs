// The set formulas of the dictionary entries, for scripts/lib/entries.mjs. A phrase that has no translation
// as a whole is taken apart here: grammar notes ("with accusative of person(s)"), works cited ("MM, VGT, see
// word"), ancient authors and names are put into Japanese by rule, and only the rest, a meaning such as
// "to go in, enter", has to be translated. Names in it become {A}, {B} …, so that "father of Bilhan" and
// "father of Harim" are translated once, as "father of {A}".
const AUTHORS = {
  Hom: 'ホメロス', Hes: 'ヘシオドス', Pind: 'ピンダロス', Pi: 'ピンダロス', Aesch: 'アイスキュロス', Æsch: 'アイスキュロス', Soph: 'ソフォクレス', Eur: 'エウリピデス', Aristoph: 'アリストファネス', Ar: 'アリストファネス',
  Hdt: 'ヘロドトス', Thuc: 'トゥキュディデス', Thue: 'トゥキュディデス', Xen: 'クセノフォン', Plat: 'プラトン', Plato: 'プラトン', Arist: 'アリストテレス', Aristot: 'アリストテレス', Dem: 'デモステネス', Isocr: 'イソクラテス', Lys: 'リュシアス', Aeschin: 'アイスキネス', Æschin: 'アイスキネス',
  Hipp: 'ヒッポクラテス', Hippocr: 'ヒッポクラテス', Theophr: 'テオフラストス', Theocr: 'テオクリトス', Menand: 'メナンドロス', Polyb: 'ポリュビオス', Polybius: 'ポリュビオス', Diod: 'ディオドロス', Strab: 'ストラボン', Strabo: 'ストラボン', Plut: 'プルタルコス', Luc: 'ルキアノス', Lucian: 'ルキアノス',
  Philo: 'フィロン', FlJ: 'ヨセフス', Diosc: 'ディオスコリデス', Galen: 'ガレノス', Epict: 'エピクテトス', Athen: 'アテナイオス', Ath: 'アテナイオス', Paus: 'パウサニアス', Babr: 'バブリオス', Anthol: 'ギリシャ詞華集', Anth: 'ギリシャ詞華集',
  Inscr: '碑文', Papyri: 'パピルス', Trag: '悲劇作家', Aq: 'アキュラ訳', Sm: 'シュンマコス訳', Al: '訳者不明の訳', Vg: 'ウルガタ訳', Homer: 'ホメロス',
};
const NAMED_AUTHORS = {
  'Herdotus Historicus': 'ヘロドトス', 'Xenophon Historicus': 'クセノフォン', Thucydides: 'トゥキュディデス', 'Aeschulus Tragicus': 'アイスキュロス', 'Sophocles Tragicus': 'ソフォクレス', Euripides: 'エウリピデス',
  'Aristophanes Comicus': 'アリストファネス', 'Plato Philosophus': 'プラトン', 'Iliad by Homer': 'ホメロス『イリアス』', 'Odyssey by Homer': 'ホメロス『オデュッセイア』', 'New Testament': '新約聖書', 'Demosthenes Orator': 'デモステネス',
  'Aristotle Philosophus': 'アリストテレス', 'Aeschines Orator': 'アイスキネス', 'Isocrates Orator': 'イソクラテス', 'Lysias Orator': 'リュシアス', 'Pindar Lyricus': 'ピンダロス', 'Hesiod Epicus': 'ヘシオドス', Hesiod: 'ヘシオドス', 'Polybius Historicus': 'ポリュビオス', Pindar: 'ピンダロス', Plato: 'プラトン', Aristotle: 'アリストテレス', Demosthenes: 'デモステネス',
};
// Words of the titles and editors cited, which stay as they are.
const CITED = new Set(('MM VGT M Pr Bl BL Bl. BI El EL B1 WM DB DCG ICC Swete Hort Cremer Thayer Tr Syn Deiss BS LAE Field Notes Lft Westc Mayor Kennedy Sources Dalman Words AR Eph Exp Times Abbott Essays JV Jg Milligan Moulton LS WH App Intr Thackeray Thack Gr Mayser Burton Rutherford Eutherford '
  + 'NPhr NTD CGT EGT Ellic Page Zorell Lex Meyer Veitch Hatch Boisacq Grimm Kühner Ramsay Gifford Rendall Vau Vaughan Epp Jo Gosp Mk Ap Phi Col Th Gal Past Charles APOT Edwards Robertson Robinson Gospels Lightfoot Plummer Driver Tdf Enc Br Int Ro Cor Lk Ac Ja He Pe Bp Armitage Constr Quar Hamilton Kühner Thumb MGr Jannaris JThS CR HDB SH St Paul Trav and also & f ff n p pp vol i ii iii iv v vi vii viii ix x xi xii xiii xiv xv xvi xvii xviii xix xx xxi xxii xxiii xxiv xxv xxvi lxx ad Ecclesia Prol Proleg Gosp Rackham Blass Winer Simcox Schmiedel Nestle').split(' '));
const CASES = { accusative: '対格', dative: '与格', genitive: '属格', nom: '主格', nominative: '主格', ace: '対格', acc: '対格', gen: '属格', dat: '与格' };
const CASE_OF = { 'of person': '人の', 'of thing': '物の', 'pers.': '人の', 'obj.': '目的語の', 'subj.': '主語の', 'subjc.': '主語の', 'loc.': '場所の', 'instr.': '手段の', 'ref.': '関係の', 'part.': '部分の', 'poss.': '所有の', 'pret.': '価格の', 'pretii': '価格の', 'commod.': '利益の', 'cogn.': '同族の', 'epexeg.': '説明の', 'appos.': '同格の', 'temp.': '時の' };
const FORMS = {
  inf: '不定詞', infin: '不定詞', infinitive: '不定詞', ptcp: '分詞', participle: '分詞', indic: '直説法', subjc: '接続法', subj: '接続法', opt: '希求法', optat: '希求法', optative: '希求法', impv: '命令法', adv: '副詞', adj: '形容詞', art: '冠詞', subst: '名詞', neg: '否定詞', prep: '前置詞',
  'inf. aor': 'アオリスト不定詞', 'inf. pres': '現在不定詞', 'inf. praes': '現在不定詞', 'subjc. aor': 'アオリスト接続法', 'indic. aor': 'アオリスト直説法', 'indic. fut': '未来直説法', 'indic. pres': '現在直説法', 'artic. inf': '冠詞付きの不定詞',
};
const STEMS = { 'ni.': 'ニファル', 'hi.': 'ヒフィル', 'pi.': 'ピエル', 'pu.': 'プアル', 'ho.': 'ホファル', 'hoph.': 'ホファル', 'hith.': 'ヒトパエル', 'hithp.': 'ヒトパエル', 'hit.': 'ヒトパエル', 'kal': 'カル', 'qal': 'カル', 'pil.': 'ピレル', 'po.': 'ポエル', 'aph.': 'アフェル', 'pa.': 'パエル', 'hithpo.': 'ヒトポエル' };
// Whole pieces between commas.
const PIECES = {
  'absol.': '単独で', absol: '単独で', 'pass.': '受動態', 'act.': '能動態', 'mid.': '中動態', 'pl.': '複数形', 'sing.': '単数形', 'trans.': '他動詞', 'intrans.': '自動詞', metaphorically: '比喩的に', metaphorical: '比喩的に', metaphor: '比喩', 'metaph.': '比喩的に', figuratively: '比喩的に', 'fig.': '比喩的に', 'id.': '同じく',
  'by meton.': '換喩で', 'hence by meton.': 'そこから換喩で', 'neut.': '中性形', 'masc.': '男性形', 'fem.': '女性形', 'as subst.': '名詞として', substantively: '名詞として', 'as adj.': '形容詞として', 'as adv.': '副詞として', adverbially: '副詞として', 'ptcp.': '分詞', 'inf.': '不定詞', 'impers.': '非人称で', 'compar.': '比較級', 'superl.': '最上級', 'neut. pl.': '中性複数形', 'mid. and pass.': '中動態と受動態', 'pass. and mid.': '受動態と中動態',
  'in cl.': '古典ギリシャ語で', 'cl.': '古典ギリシャ語', 'as in cl.': '古典ギリシャ語と同じく', 'as also in cl.': '古典ギリシャ語でも同じ', 'in late gk.': '後期ギリシャ語で', 'late gk.': '後期ギリシャ語', literally: '文字どおり', 'lit.': '文字どおり', 'prop.': '本来は', properly: '本来は', 'in general': '一般に', generally: '一般に', ethically: '倫理的な意味で', 'in ethical sense': '倫理的な意味で', 'reflex.': '再帰的に', 'causal': '使役で',
  'of person': '人について', 'of persons': '人について', 'of men': '人について', 'of thing': '物について', 'of things': '物について', 'of god': '神について', 'of christ': 'キリストについて', 'of christians': 'キリスト者について', 'of time': '時について', 'of place': '場所について', 'of animals': '動物について',
  'which see': 'その項を参照', 'al.': 'ほか', al: 'ほか', 'et al.': 'ほか', 'etc.': 'など', 'and freq.': 'ほか多数', 'and frequently': 'ほか多数', 'al. mult.': 'ほか多数', freq: '多数', 'ib.': '同じ箇所', 'lxx': '七十人訳', 'rec.': '公認本文', wh: 'WH', 'wh, mg.': 'WH の欄外', 'indecl.': '不変化', indecl: '不変化', 'syn.': '類義語', syn: '類義語', 'eccl.': '教会用語', 'infr.': '後述', 'supr.': '前述', 'see supr.': '前述を参照', 'see infr.': '後述を参照', 'but see infr.': 'ただし、後述を参照', 'but see supr.': 'ただし、前述を参照',
  'adv.': '副詞', 'prep.': '前置詞', 'adj.': '形容詞', 'subst.': '名詞', 'not elsewhere': 'ほかには出ない', 'not cl.': '古典ギリシャ語にはない', 'poët.': '詩語', 'mg.': '欄外', 'ev': '英語訳', 'rv': 'RV', 'av': 'AV', 'r, mg.': 'R の欄外', 'r, txt.': 'R の本文', 'wh, txt.': 'WH の本文', 'lat.': 'ラテン語', 'wh om.': 'WH は省く', 'dimin.': '指小語', 'depon.': '能動の意味を持つ中動・受動態動詞', 'hellenistic': 'ヘレニズム期のギリシャ語', 'attic': 'アッティカ方言', 'att.': 'アッティカ方言', 'ion.': 'イオニア方言',
};
const LEADS = [ // a word before a list, and how the list then reads
  [/^(?:but )?(?:cf\.|cp\.|see(?: also)?:?|v\.)(?: also)? /, (x) => (/を参照$/.test(x) ? x : `${x}を参照`)], [/^opposite to /, (x) => `${x}の反対で`], [/^sc\. /, (x) => `${x}を補う`], [/^rec\. /i, (x) => `公認本文では${x}`], [/^heb\. /i, (x) => `ヘブライ語${x}`], [/^aram\. /i, (x) => `アラム語${x}`], [/^lat\. /i, (x) => `ラテン語${x}`],
  [/^= cl\. /, (x) => `＝古典ギリシャ語の${x}`], [/^= /, (x) => `＝${x}`], [/^dimin\. of /, (x) => `${x}の指小語`], [/^from /, (x) => `${x}から`], [/^i\.e\. /, (x) => `すなわち${x}`], [/^like (?:heb\. )?/i, (x) => `${x}と同じく`], [/^e\.g\. /, (x) => `例えば${x}`], [/^lxx (?:for )?/i, (x) => `七十人訳では${x}の訳語`],
  [/^(?:fr\.|akin to) /, (x, m) => (m === 'fr. ' ? `${x}から` : `${x}と同系`)], [/^wh,? /i, (x) => `WH では${x}`],
];
const LXX_WORDS = {
  'al.': 'ほか', al: 'ほか', 'etc.': 'など', and: '、', Da: 'ダニ', Dan: 'ダニ', TH: 'TH', LXX: 'LXX', 'Ep.': '手紙', Jdth: 'ユディ', 'Jdth.': 'ユディ ', Mac: 'マカ', 'Mac.': 'マカ', Wis: '知恵', Sir: 'シラ', I: 'Ⅰ', II: 'Ⅱ', III: 'Ⅲ', IV: 'Ⅳ', Est: 'エズラ', A: 'A', B: 'B', R: 'R', S: 'S', F: 'F', 'A.': 'A', 'B.': 'B', 'R.': 'R',
  'Aq.': 'アキュラ訳', 'Sm.': 'シュンマコス訳', 'Th.': 'テオドティオン訳', 'Al.': '訳者不明の訳', Bl: 'Bl', 'Es.': 'エス', Es: 'エス', Pr: '箴', Jb: 'ヨブ', Ec: '伝', Ps: '詩', 'Pss.': '詩', Pss: '詩', Is: 'イザ', Je: 'エレ', Ez: 'エゼ', Ge: '創', Ex: '出', Le: 'レビ', Nu: '民', De: '申', ithp: 'イトパエル', 'ithp.': 'イトパエル', 'pilp.': 'ピルペル', 'freq.': '多数', frequently: '多数', 'hi': 'ヒフィル', ni: 'ニファル', pi: 'ピエル',
};
const CONNECTS = /(?:^|\s)(?:see:?|cf\.|in|at|on|of|with|and|or|to|from|as|for|by|like|also|exc\.|except|before|after|but|the|=|than|against|into|through|over|under|than|is|unto)$/;
// Notes in brackets at either end of a phrase of the Hebrew lexicon.
const NOTES = {
  reflexive: '再帰', subjective: '主観的に', objective: '客観的に', active: '能動', intransitive: '自動詞', transitive: '他動詞', causative: '使役', general: '一般に', 'of water': '水について', 'of person(s)': '人について', 'of thing(s)': '物について', 'of sound': '音について', 'of land/city': '土地や町について', participle: '分詞', 'part.': '分詞', 'pass participle': '受動分詞', 'participle as subst': '名詞としての分詞', fig: '比喩', 'fig.': '比喩', figurative: '比喩', metaph: '比喩', 'metaph.': '比喩', 'lit.': '文字どおり', literal: '文字どおり', literally: '文字どおり', subst: '名詞として', 'subst.': '名詞として', meton: '換喩', 'meton.': '換喩',
  'of God': '神について', 'of animals': '動物について', 'of animal': '動物について', 'of beasts': '獣について', 'of time': '時について', 'of man': '人について', 'of men': '人について', 'of humans': '人について', 'of people': '人について', 'of direction': '方角について', 'of place': '場所について', 'of location': '場所について', 'of land': '土地について', 'of water': '水について', 'of women': '女性について', 'of woman': '女性について', 'of eyes': '目について', 'of ears': '耳について', 'of heart': '心について', 'of life': '命について', 'of anger': '怒りについて', 'of birds': '鳥について', 'of plants': '植物について', 'of idols': '偶像について', 'of cattle': '家畜について', 'of grain': '穀物について', 'of blood': '血について', 'of angels': '御使いについて', 'of leprosy': '重い皮膚病について', 'of the king': '王について', 'of object': '物について', 'of objects': '物について', 'of tree': '木について', 'of metal': '金属について',
  'bad sense': '悪い意味で', 'as adverb': '副詞として', 'as adv': '副詞として', 'as adv.': '副詞として', adv: '副詞', 'with prep': '前置詞とともに', 'in general': '一般に', 'as cardinal number': '基数', 'cardinal number': '基数', 'as ordinal number': '序数', 'ordinal number': '序数', ethically: '倫理的に', morally: '道徳的に', physically: '身体的に', physical: '身体', collective: '集合的に', coll: '集合的に', 'coll.': '集合的に', infinitive: '不定詞', poetic: '詩語', passive: '受動', 'with negative': '否定詞とともに', abstract: '抽象', 'as ornament': '飾りとして', prophetic: '預言について', female: '女性', 'meaning uncertain': '意味は不確か', 'meaning probable': '意味は推定', 'meaning dubious': '意味は不確か', personified: '擬人化', 'by extension': '広い意味で', '?': '？', 'of person': '人について', 'of persons': '人について', 'of things': '物について', 'of honour': '名誉について',
  "P'al": 'ペアル', "P'il": 'ペイル', Ithpael: 'イトパエル', "Ithp'al": 'イトパアル', "Ithp'el": 'イトペエル', "Hithp'el": 'ヒトペエル', Hothpael: 'ホトパエル', Hiph: 'ヒフィル', Hoph: 'ホファル', Niph: 'ニファル', CLBL: 'CLBL', TWOT: 'TWOT', BDB: 'BDB', 'BDB/TWOT': 'BDB/TWOT', KJV: 'KJV', NIV: 'NIV',
};
// Names that the words of the site do not give, or give in another sense.
const NAMES = {
  Benjamite: 'ベニヤミンびと', Judaite: 'ユダびと', Judahite: 'ユダびと', Gadite: 'ガドびと', Asherite: 'アセルびと', Simeonite: 'シメオンびと', Merarite: 'メラリびと', Manassehite: 'マナセびと', Naphtalite: 'ナフタリびと', Issacharite: 'イッサカルびと', Ephrathite: 'エフラタびと', Ammonite: 'アンモンびと', Assyrian: 'アッスリヤびと', Babylonian: 'バビロニヤびと', Persian: 'ペルシャびと', Syrian: 'スリヤびと', Kohathite: 'コハテびと',
  Levites: 'レビびと', Levite: 'レビびと', Israelites: 'イスラエルびと', Israelite: 'イスラエルびと', Canaanites: 'カナンびと', Canaanite: 'カナンびと', Moabites: 'モアブびと', Philistines: 'ペリシテびと', Edomites: 'エドムびと', Ammonites: 'アンモンびと', Midianites: 'ミデアンびと', Amorites: 'アモリびと', Hittites: 'ヘテびと', Amalekites: 'アマレクびと', Gibeonites: 'ギベオンびと', Assyrians: 'アッスリヤびと', Egyptians: 'エジプトびと', Egyptian: 'エジプトびと',
  Ashdod: 'アシドド', Ammon: 'アンモン', Tekoa: 'テコア', Cyrene: 'クレネ', Nazareth: 'ナザレ', Anathoth: 'アナトテ', Macedonia: 'マケドニヤ', Solomon: 'ソロモン', Christ: 'キリスト', Jehovah: 'ヤハウェ', Yahweh: 'ヤハウェ', Palestine: 'パレスチナ', Mesopotamia: 'メソポタミヤ', Transjordan: 'ヨルダンの東', Judea: 'ユダヤ', Jew: 'ユダヤ人', Jews: 'ユダヤ人', Euphrates: 'ユフラテ', Tigris: 'チグリス',
};
const NOT_NAMES = new Set('Dan On So Put No Ram Three River Straight Beautiful Preparation Augustan Hebrew Portico Havens Skull Highest Hosts Abaddon Naphath Aramaic Lord LORD One The A An In Of For Sea Valley Gate King Queen Mount Feast Holy Almighty Son Father Place God\'s Scripture Sabbath Selah Er Ur Ai Uz Ono Mesha Aha Ate Magi'.split(' '));
const STAY = new Set(['Abib', 'Miktam', 'Maskil', 'Alamoth', 'Asherah', 'Leviathan', 'Paddan', 'Rab-mag', 'Rab-saris', 'Rabshakeh', 'Caphtorim', 'Shephelah', 'Hagri', 'Nehelam', 'Pirathon', 'Ir-hatmarim', 'Gentile-like', 'Hellenist', 'Pentecost', 'Passover', 'Galilean']);
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

/** Splits at the marks that `at` matches, outside brackets: [[part, mark], …]. */
function split(text, at) {
  const out = []; let depth = 0; let from = 0;
  for (let i = 0; i < text.length; i++) {
    if ('(['.includes(text[i])) depth++; else if (')]'.includes(text[i])) depth = Math.max(0, depth - 1);
    else if (!depth && at.test(text.slice(i, i + 6)) && (text[i] !== '.' || /(?:[a-z]{4,}|[)}\]]|\bal|etc|[ivx]\.\s)$/.test(text.slice(from, i)))) { out.push([text.slice(from, i).trim(), text[i]]); from = i + 1; }
  }
  if (text.slice(from).trim()) out.push([text.slice(from).trim(), '']);
  return out;
}
const JA_MARK = { ';': '；', ':': '：', '.': '。', ',': '、', '': '' };

/** formulas(find, named): find(key) looks up a translation; named(name) is a name in Japanese or ''. */
export function formulas(find, named) {
  const nameOf = (x) => NAMES[x] ?? (NOT_NAMES.has(x) || STAY.has(x) ? '' : /^(?:[゠-ヿ]+(?:びと|人)?|神)$/.test(named(x)) ? named(x) : '');
  // "{A}びと" (or "{A}の人") is said of a place (ギレアデ) and of a people, whose name has its ending already (レビびと, ユダヤ人, クリスチャン).
  // "{A}語" is a people's language, without that ending (エジプト語).
  const withPeople = (name, people) => (people === '語' ? name.replace(/(?:びと|人)$/, '') + people : /(?:びと|人|クリスチャン)$/.test(name) ? name : name + people);
  /** A phrase as it is listed: slots numbered from 1, names as letters, no article in front. */
  function general(piece) {
    const slots = []; const names = [];
    let key = piece.replace(/\{(\d+)\}/g, (_, n) => `{${slots.push(n)}}`);
    key = key.replace(/(?<![\w'’.-])[A-Z][\w'’-]*\w(?![\w-])/g, (x, at, all) => {
      if (x === 'Dor' && all[at + 3] === '.') return x; // Doric, not the town of Dor
      const own = x.replace(/['’]s$/, ''); const ja = nameOf(own); return ja && names.length < 26 ? `{${LETTERS[names.push(ja) - 1]}}${x.slice(own.length)}` : x;
    });
    key = key.replace(/[\s,;:]+$/, '').replace(/^(To|The|An?|Of|In|With|As|For|One|By|Later|Generally|From|At|Any|Metaphorical|Some|That|Those) /, (m) => m.toLowerCase()).replace(/^(?:an?|the) (?=[\w{])/, '').replace(/([a-z)]{3})\.$/, '$1');
    return { key, fill: (ja) => ja.replace(/\{(\d+)\}/g, (_, n) => `{${slots[n - 1]}}`).replace(/\{([A-Z])\}(びと|人(?!々)|の人(?![々口])|語)?/g, (_, c, people = '') => withPeople(names[LETTERS.indexOf(c)], people)) };
  }
  function meaning(piece) { const { key, fill } = general(piece); if (/^\{[A-Z]\}$/.test(key)) return { ja: fill(key) }; const ja = find(key); return ja === undefined ? { missing: key } : { ja: fill(ja) }; }

  // ---- the Hebrew lexicon ----
  function hebrew(key) {
    const whole = general(key); const known = find(whole.key); if (known !== undefined) return { ja: whole.fill(known), missing: [] };
    if (/^\{[A-Z]\}$/.test(whole.key)) return { ja: whole.fill(whole.key), missing: [] };
    let s = key.trim(); const before = []; const after = [];
    for (let m; (m = s.match(/^\(([^()]+)\)\s+(?=\S)/)) && NOTES[m[1]]; s = s.slice(m[0].length)) before.push(`（${NOTES[m[1]]}）`);
    for (let m; (m = s.match(/\s*\(([^()]+)\)[.;,]?$/)) && NOTES[m[1]] && m.index; s = s.slice(0, m.index)) after.unshift(`（${NOTES[m[1]]}）`);
    if (/^\([^()]+\)$/.test(s) && NOTES[s.slice(1, -1)]) return { ja: `${before.join('')}（${NOTES[s.slice(1, -1)]}）`, missing: [] };
    const { ja, missing } = meaning(s); return missing ? { missing: [missing] } : { ja: before.join('') + ja + after.join(''), missing: [] };
  }

  // ---- the Greek lexicon ----
  const cited = (s) => {
    const x = s.replace(/^(\d)Mac, l\.with$/, 'l.with'); if (/^l+\.\s?with$/.test(x)) return s.startsWith('l') ? '前掲の箇所' : `Ⅰマカ、前掲の箇所`;
    const m = s.match(/^(.*?)(?:,? (see word|s\.v+\.?|in l\.?|l\.with))?$/); const words = m[1].replace(/[().,§&;:"–]/g, ' ').trim().split(/\s+/);
    if (!m[1] || !words.every((w) => CITED.has(w) || /^\d+[a-z]?(?:-\d+)?f{0,2}$/.test(w)) || !words.some((w) => /[A-Z]/.test(w))) return undefined;
    return m[1] + ({ 'see word': ' の該当項', 'in l.': ' の該当箇所', 'in l': ' の該当箇所', 'l.with': '、前掲箇所' }[m[2]] ?? (m[2] ? ' の該当項' : ''));
  };
  const withWhat = (s) => {
    const parts = s.split(/ and |, /); const said = [];
    for (const p of parts) {
      const m = p.match(/^(?:with )?(dupl\. |cogn\. )?(accusative|dative|genitive|nom\.|nominative|acc\.|gen\.|dat\.)(?: (of persons?|of things?|[a-z]+\.?))?$/);
      if (m && (!m[3] || CASE_OF[m[3].replace(/s$/, '')])) { said.push(`${m[1] === 'dupl. ' ? '二つの' : m[1] ? '同族の' : ''}${m[3] ? CASE_OF[m[3].replace(/s$/, '')] : ''}${CASES[m[2].replace('.', '')]}`); continue; }
      const form = FORMS[p.replace(/^with /, '').replace(/\.$/, '')]; if (!form) return undefined; said.push(form);
    }
    return said.join('と');
  };
  /** One piece between commas that is a formula, or undefined. */
  let gloss; // the meaning inside "({1}, to go)", when that is all that is wanting
  function atom(raw) {
    let s = raw.trim().replace(/"\s*(?=$|\()/g, '').trim(); if (!s) return '';
    if (!/[A-Za-zÀ-ÿ]/.test(s.replace(/\{\d+\}/g, ''))) return s.replace(/\s+/g, ' ').replace(/\}\./g, '}').replace(/\s*\(\s*/g, '（').replace(/\s*\)\s*/g, '）');
    if (/^\[in LXX/.test(s)) return septuagint(s);
    { const m = s.match(/^\((\{\d+\}),? ([a-z][^(){}]*)\)$/); const said = m && !brackets(`${m[1]}, ${m[2]}`) && meaning(m[2]); if (said?.ja) return `（${m[1]}「${said.ja}」）`; if (said?.missing) gloss = said.missing; }
    { const m = s.match(/^(\{\d+\}) (and freq\.|and frequently|passim)$/); if (m) return `${m[1]}ほか多数`; }
    { const m = s.match(/^(\{\d+\}\S*):(\d+[a-z]?)\s?(ff?\.)?$/); if (m) return `${m[1]}:${m[2]}${m[3] ? '以下' : ''}`; }
    { const m = s.match(/^(\{\d+\}|\d+)\s?ff?\.$/); if (m) return `${m[1]}以下`; }
    const tail = s.match(/^(.*\S)\s*\(([^()]*(?:\([^()]*\)[^()]*)*)\)[.,]?$/);
    if (tail) { const a = atom(tail[1]); const b = brackets(tail[2]); return a !== undefined && b !== undefined ? `${a}（${b}）` : undefined; }
    const only = s.match(/^\(([^()]*(?:\([^()]*\)[^()]*)*)\)[.,]?$/); if (only) { const b = brackets(only[1]); return b === undefined ? undefined : `（${b}）`; }
    const low = s.toLowerCase(); if (Object.hasOwn(PIECES, low)) return PIECES[low]; if (Object.hasOwn(PIECES, `${low}.`)) return PIECES[`${low}.`]; if (Object.hasOwn(PIECES, low.replace(/\.$/, ''))) return PIECES[low.replace(/\.$/, '')];
    if (Object.hasOwn(NAMED_AUTHORS, s)) return NAMED_AUTHORS[s]; if (Object.hasOwn(AUTHORS, s.replace(/\.$/, ''))) return AUTHORS[s.replace(/\.$/, '')];
    let m = s.match(/^\{(\d+)\}\.? (.+)$/); // a slot, then a formula without a comma
    if (m) { const rest = STEMS[m[2]] ? `（${STEMS[m[2]]}）` : Object.hasOwn(NAMED_AUTHORS, m[2]) ? `（${NAMED_AUTHORS[m[2]]}）` : /^(?:al|etc)\.?$/.test(m[2]) ? PIECES[`${m[2].replace('.', '')}.`] : undefined; if (rest) return `{${m[1]}}${rest}`; }
    m = s.match(/^((?:id\. )?)(.*?)\s?before (\{\d+\}\.?)$/i);
    if (m) { const how = m[2] ? (atom(m[2].replace(/,$/, ''))) : ''; if (how !== undefined) return `${m[1] ? '同じく' : ''}${how ? `${how}、` : ''}${m[3].replace('.', '')}の前で`; }
    m = s.match(/^((?:id\. )?)(with .+)$/); if (m) { const w = withWhat(m[2]); if (w) return `${m[1] ? '同じく' : ''}${w}とともに`; }
    m = s.match(/^(\{\d+\}\.?) (with .+)$/); if (m) { const w = withWhat(m[2]); if (w) return `${w}とともに${m[1].replace('.', '')}`; }
    for (const [re, say] of LEADS) { m = s.match(re); if (m) { const x = list(s.slice(m[0].length)); return x === undefined ? undefined : say(x, m[0]); } }
    return cited(s);
  }
  function list(s) {
    const whole = cited(s.trim()); if (whole !== undefined) return whole;
    const parts = split(s, /^,/).map(([p]) => atom(p)); return parts.some((p) => p === undefined) ? undefined : join(parts);
  }
  const join = (parts) => parts.filter(Boolean).reduce((a, p) => (!a ? p : /^(?:ほか|など)/.test(p) ? a + p : `${a}、${p}`), '');
  /** What stands in brackets: several notes with ";" between them. */
  function brackets(s) {
    const parts = split(s, /^;/).map(([p]) => {
      const x = p.trim(); const lead = LEADS.find(([re]) => re.test(x));
      if (lead) { const at = x.match(lead[0])[0]; const said = list(x.slice(at.length)); return said === undefined ? undefined : `${at.startsWith('but') ? 'ただし、' : ''}${lead[1](said, at)}`; }
      return list(x);
    });
    return parts.some((p) => p === undefined) ? undefined : parts.join('；');
  }
  /** "[in LXX chiefly for {1}, also for {2} hi., etc. ;]" */
  function septuagint(s) {
    const strict = septuagintList(s); if (strict) return strict;
    const m = s.match(/^\[in LXX\s*[:,;]\s*([^\]]*)\](\s*\*)?[.,:;]?$/); if (!m || /\bfor\b/.test(m[1])) return undefined;
    const x = words(m[1].replace(/\s*;\s*(\*?)\s*$/, '$1')); return x && `［七十人訳：${x}${m[2] ? ' *' : ''}］`;
  }
  /** A list of places in the Septuagint, word for word. */
  function words(s) {
    let bad = false;
    const x = s.replace(/[A-Za-z][A-Za-z]*\.?/g, (w, at) => {
      if (/\{$/.test(s.slice(0, at))) return w;
      const said = STEMS[w] ?? LXX_WORDS[w]; if (said === undefined) bad = true; return said;
    });
    return bad ? undefined : x.replace(/\s*,\s*(?=ほか|など)/g, '').replace(/\s+(?=ほか|など|、)/g, '').replace(/\s*[,;]\s*/g, '、').replace(/、+/g, '、').replace(/\s*\(\s*/g, '（').replace(/\s*\)/g, '）').replace(/\s*\*/g, ' *').replace(/([ⅠⅡⅢⅣ]) /g, '$1').trim();
  }
  function septuagintList(s) {
    const m = s.match(/^\[in LXX((?:[^\]]|\{\d+\})*?)\s*;?\s*(\*?)\s*;?\s*\](\s*\*?)[.,:;]?$/); if (!m) return undefined;
    let x = m[1].trim(); const star = m[2] || m[3].trim() ? ' *' : '';
    const items = (t) => { const said = split(t.replace(/\s+,/g, ',').replace(/;/g, ','), /^,/).map(([p]) => atom(p.replace(/^(?:and |also )?(?:for )?/, '').replace(/^\((.*)\)$/, '$1')) ?? stems(p)); return said.some((p) => p === undefined) ? undefined : join(said); };
    const stems = (p) => { const n = p.trim().match(/^(?:for )?(\{\d+\})((?:,? ?(?:[a-z]+\.|kal|qal))+)$/); if (!n) return undefined; const all = n[2].match(/[a-z]+\.?/g); return all.every((q) => STEMS[q]) ? `${n[1]}（${all.map((q) => STEMS[q]).join('、')}）` : undefined; };
    if (/^[:;]/.test(x)) { const said = items(x.slice(1)); return said === undefined ? undefined : `［七十人訳：${said}${star}］`; }
    const how = x.match(/^,?\s*(chiefly|mostly|very freq\.|very frequently|freq\.|frequently|always|nearly always|almost always|usually|generally|most freq\.|most frequently|everywhere|only|sometimes|rarely)?,?\s*for\s+/); if (!how) return undefined;
    const HOW = { chiefly: 'おもに', mostly: 'おもに', 'very freq.': '非常に多く', 'very frequently': '非常に多く', 'freq.': '多く', frequently: '多く', always: '常に', 'nearly always': 'ほとんど常に', 'almost always': 'ほとんど常に', usually: 'ふつう', generally: 'ふつう', 'most freq.': '最も多く', 'most frequently': '最も多く', everywhere: 'どこでも', only: 'ただ', sometimes: 'ときに', rarely: 'まれに' };
    const [first, ...more] = x.slice(how[0].length).split(/,?\s*(?:and )?also (?:freq\. |frequently )?for /); const a = items(first); const b = more.length ? items(more.join(', ')) : ''; if (a === undefined || b === undefined) return undefined;
    return `［七十人訳では${HOW[how[1]] ?? ''}${a}の訳語${b ? `。${b}の訳語でもある` : ''}${star}］`;
  }
  function clause(s) {
    const pieces = split(s, /^,/).map(([p]) => p); const said = pieces.map((p) => atom(p));
    let a = 0; let b = pieces.length; while (b > a && said[b - 1] !== undefined) b--; while (a < b && said[a] !== undefined) a++;
    if (a === b) return { ja: join(said), missing: [] };
    let head = pieces.slice(a, b).join(', '); const extra = [];
    for (;;) { // what follows the meaning without a comma: references, and formulas in brackets
      let m = head.match(/^(.*\S)\s*\(([^()]*(?:\([^()]*\)[^()]*)*)\)[.,]?$/); const note = m && brackets(m[2]);
      if (m && note !== undefined && note !== null && !CONNECTS.test(m[1])) { extra.unshift(`（${note}）`); head = m[1]; continue; }
      m = head.match(/^(.*\S)\s*(\[in LXX[^\]]*\])$/); const lxx = m && septuagint(m[2]); if (lxx) { extra.unshift(lxx); head = m[1]; continue; }
      m = head.match(/^(.*[^\s,.}])\s+(\{\d+\})[."]*$/); if (m && refs.has(m[2]) && !CONNECTS.test(m[1])) { extra.unshift(`、${m[2]}`); head = m[1]; continue; }
      break;
    }
    if (/^\(\{\d+\},? [a-z][^(){}]*\)$/.test(head) && gloss) { const wanting = gloss; gloss = undefined; return { missing: [wanting] }; }
    const { ja, missing } = meaning(head.replace(/,$/, '')); if (missing) return { missing: [missing] };
    return { ja: join([...said.slice(0, a), ja + extra.join('').replace(/^、(?=\{)/, '、'), ...said.slice(b)]), missing: [] };
  }
  let refs = new Set();
  function greek(key, tokens) {
    refs = new Set(tokens.flatMap((t, i) => (t.kind === 'refs' ? [`{${i + 1}}`] : [])));
    const lxx = septuagint(key.trim()); if (lxx) return { ja: lxx, missing: [] };
    const whole = general(key); const known = find(whole.key); if (known !== undefined) return { ja: whole.fill(known), missing: [] };
    const plain = key.replace(/\bcf \./g, 'cf.').replace(/^C\. (?=(?:accusative|dative|genitive|inf|ptcp|indic|subjc)\b)/, 'with ').replace(/\b(person|thing)\(s\)/g, '$1').replace(/\bMetaphoric(?:al)?\b/g, 'Metaphorically').replace(/†\s*$/, '').trim();
    const parts = split(plain, /^(?:[;:](?:\s|$)|\.(?:\s+(?:[A-Z][a-z]|\{)|$))/).map(([p, mark]) => ({ mark, ...(septuagintIn(p) ?? clause(p)) }));
    const missing = parts.flatMap((p) => p.missing); if (missing.length) return { missing };
    const dagger = /†\s*$/.test(key) ? '†' : '';
    return { ja: parts.map((p, i) => p.ja + (i === parts.length - 1 && !p.mark && /[^,]\.$/.test(plain) ? '。' : JA_MARK[p.mark])).join('').replace(/。。/g, '。') + dagger, missing: [] };
  }
  const septuagintIn = (p) => { const x = /^\[in LXX/.test(p) && septuagint(p); return x ? { ja: x, missing: [] } : undefined; };
  return { hebrew, greek };
}
