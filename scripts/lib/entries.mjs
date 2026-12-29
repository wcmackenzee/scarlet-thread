// The dictionary entries in Japanese. An entry is translated line by line:
//   1. references, words in Hebrew or Greek letters, and names with a Strong's number are taken out
//      and put back by computer, as {1}, {2} …, so that none can be miscopied;
//   2. the set lines about a person ("son of: …") are translated by the rules below;
//   3. every other phrase is looked up in data/ja-entries.tsv, where each is translated once.
// An entry is shown in Japanese only if every line of it is translated.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { BOOKS } from './books.mjs';
import { formulas } from './entry-formulas.mjs';

const SCRIPT = '\\u0370-\\u03ff\\u1f00-\\u1fff\\u0590-\\u05ff\\ufb1d-\\ufb4f\\u0300-\\u036f';
const book = new Map(BOOKS.map((b) => [b.step, b.jaShort]));
// The entries write some books in other ways. "1Ki" to "4Ki" in the Greek entries are the four
// books of Kingdoms of the Septuagint: Samuel and Kings.
for (const [short, step] of Object.entries({
  Ps: 'Psa', Pr: 'Pro', Le: 'Lev', De: 'Deu', Ne: 'Neh', Je: 'Jer', La: 'Lam', Eze: 'Ezk', Da: 'Dan', Ho: 'Hos', Jol: 'Jol', Am: 'Amo', Ob: 'Oba',
  Mt: 'Mat', Mk: 'Mrk', Lk: 'Luk', Jn: 'Jhn', Ac: 'Act', Phi: 'Php', Ju: 'Jud', '1Jo': '1Jn', '2Jo': '2Jn', '3Jo': '3Jn', Ezr: 'Ezr',
})) if (book.has(step)) book.set(short, book.get(step));
for (const [short, name] of Object.entries({
  Sir: 'シラ', Si: 'シラ', Wis: '知恵', Tob: 'トビ', Jdt: 'ユディ', Bar: 'バル', Su: 'スザ', Sus: 'スザ', Bel: 'ベル',
  '1Es': 'エズラ一', '2Es': 'エズラ二', '1Ma': 'Ⅰマカ', '2Ma': 'Ⅱマカ', '3Ma': 'Ⅲマカ', '4Ma': 'Ⅳマカ', '1Mac': 'Ⅰマカ', '2Mac': 'Ⅱマカ', '3Mac': 'Ⅲマカ', '4Mac': 'Ⅳマカ',
})) book.set(short, name);
const KINGDOMS = { '1Ki': '王国一', '2Ki': '王国二', '3Ki': '王国三', '4Ki': '王国四' };
const names = [...new Set([...book.keys(), ...Object.keys(KINGDOMS)])].sort((a, b) => b.length - a.length).join('|');

const REF = `(?<![A-Za-z\\d])(?:${names})\\b(?:\\.\\s?|\\s)\\d+(?:[:.]\\d+)?(?![\\d]*[A-Za-z])`;
const MORE = `(?:(?:,\\s?|\\s|-{1,2}|;\\s(?=\\d+[.:]))\\d+(?:[:.]\\d+)?(?![\\d]*[A-Za-z(]))`;
const REFS = `${REF}${MORE}*(?:,?\\s${REF}${MORE}*)*`;
const NAME = "(?:[A-Z][\\w'’\\-]*)(?: (?:of |the )*[A-Z][\\w'’\\-]*)*";
const TAGGED = `${NAME} \\([HG]\\d{4}[A-Za-z]?\\)`;
const CROSS = `(?:[a-z][a-z.'’\\- ]*|[^\\s()]+) \\([${SCRIPT}\\s\\-,־׀]+"[^"]*" [HG]\\d{4}[A-Za-z]?\\)`;
const WORDS = `[\\-–]?[${SCRIPT}][${SCRIPT}'’᾽·\\-–]*(?:(?:, | |\\. )[\\-–]?[${SCRIPT}][${SCRIPT}'’᾽·\\-–]*)*`;
const CUT_SHORT = new RegExp(`([${SCRIPT}]{3,})\\. ([${SCRIPT}]{1,2})$`);
const TOKEN = new RegExp(`(?<cross>${CROSS})|(?<tagged>${TAGGED}(?:(?:, | and |, and )${TAGGED})*)|(?<refs>${REFS})|(?<words>${WORDS})`, 'gu');

const STEMS = {
  Qal: 'カル', Niphal: 'ニファル', Piel: 'ピエル', Pual: 'プアル', Hiphil: 'ヒフィル', Hophal: 'ホファル', Hithpael: 'ヒトパエル',
  Poel: 'ポエル', Poal: 'ポアル', Polel: 'ポレル', Polal: 'ポラル', Polpal: 'ポルパル', Pilpel: 'ピルペル', Pilel: 'ピレル', Pulal: 'プラル', Pealal: 'ペアルアル', Tiphil: 'ティフィル',
  Hithpolel: 'ヒトポレル', Hithpoel: 'ヒトポエル', Hithpalpel: 'ヒトパルペル', Hithpalel: 'ヒトパレル', Hothpaal: 'ホトパアル', Hishtaphel: 'ヒシュタフェル', Nithpael: 'ニトパエル',
  Peal: 'ペアル', Peil: 'ペイル', Pael: 'パエル', Aphel: 'アフェル', Haphel: 'ハフェル', Shaphel: 'シャフェル', Hophael: 'ホファエル',
  Ithpeel: 'イトペエル', Ithpaal: 'イトパアル', Hithpeel: 'ヒトペエル', Hithpaal: 'ヒトパアル', Hithaphel: 'ヒトアフェル', Ithpoel: 'イトポエル', Ishtaphel: 'イシュタフェル',
};
const STEM = new RegExp(`^\\((${Object.keys(STEMS).join('|')})\\)\\s*`);

const TRIBES = {
  Levi: 'レビ', Judah: 'ユダ', Benjamin: 'ベニヤミン', Asher: 'アセル', Gad: 'ガド', Manasseh: 'マナセ', Simeon: 'シメオン', Reuben: 'ルベン',
  Ephraim: 'エフライム', Issachar: 'イッサカル', Naphtali: 'ナフタリ', Zebulun: 'ゼブルン', Dan: 'ダン',
};
const PEOPLES = {
  Egyptians: 'エジプト人', Edomites: 'エドム人', Arabs: 'アラビヤ人', Ammonites: 'アンモン人', Moabites: 'モアブ人', Cushites: 'クシ人', Midianites: 'ミデアン人',
  Syrians: 'スリヤ人', Gomerians: 'ゴメルの民', Greeks: 'ギリシャ人', Canaanites: 'カナン人',
};
const ERAS = {
  'at the time of Divided Monarchy': '王国分裂の時代', 'at the time of Exile and Return': '捕囚と帰還の時代', 'at the time of Egypt and Wilderness': 'エジプトと荒野の時代',
  'at the time of United Monarchy': '統一王国の時代', 'at the time of the Patriarchs': '族長の時代', "before Israel's Monarchy": '王国より前の時代', 'at the time before the Flood': '洪水より前の時代',
  'at the time of Egypt and Wilderness and Israel before the Monarchy': 'エジプトと荒野から、王国より前までの時代', 'at the time of United Monarchyand Divided Monarchy': '統一王国から王国分裂までの時代',
  'at the time of the New Testament': '新約の時代', 'at the time of the New Testament ': '新約の時代',
};
const WHO = { man: '男性', woman: '女性', king: '王', queen: '女王', prophet: '預言者', Judge: '士師', judge: '士師', prophetess: '女預言者' };
const RELATIONS = {
  'son of': '父母', 'daughter of': '父母', 'father of': '子', 'mother of': '子', 'brother of': '兄弟姉妹', 'sister of': '兄弟姉妹',
  'half-brother of': '異父・異母の兄弟姉妹', 'half-sister of': '異父・異母の兄弟姉妹', 'married to': '結婚相手',
};
const LINKS = {
  'Also named': '別名', 'Another name of': '次の語の別名', 'Another spelling of': '次の語の別のつづり', 'Aramaic of': '次の語のアラム語形', 'Aramaic equivalent': '対応するアラム語',
  'Hebrew equivalent': '対応するヘブライ語', 'Also means': '次の語の意味もある', 'Combined with': '次の語と合わせて使う', 'Group of': '次の人から出た民', 'Also spelled': '別のつづり',
};
const NUMBERING = /^(?:(?:\d+[a-z]?\d*[a-z]?\d*\)|\((?:[a-z]|with|[ivx]+)\)|[IVX]+\.|\d+\.|[α-ω]\))\s*)+/;

/** { key, tokens }: a phrase with its references, names and Greek and Hebrew words as {1}, {2} … */
export function phrase(text) {
  const tokens = [];
  const key = text.replace(TOKEN, (m, ...rest) => {
    const groups = rest.at(-1); const kind = Object.keys(groups).find((k) => groups[k] !== undefined);
    const tail = m.match(/[\s,]*$/)[0]; tokens.push({ kind, text: m.slice(0, m.length - tail.length) });
    return `{${tokens.length}}${tail}`;
  });
  return { key: key.trim(), tokens };
}

/** The heading of a sense: "scroll: read" → "read". */
export const headingOf = (gloss) => gloss.split(':').pop().trim();

/** What is wrong with a translation of `key`, or ''. */
export function faulty(key, ja) {
  const slots = (s) => (s.match(/\{(?:\d+|[A-Z])\}/g) ?? []).sort().join();
  if (!ja.trim()) return 'empty';
  if (slots(key) !== slots(ja)) return `has ${slots(ja) || 'no slots'}, not ${slots(key) || 'none'}`;
  return '';
}

/** Says a reference the Japanese way: "Exo.4.14; 5.1" → "出 4:14; 5:1". */
export function reference(text, greek) {
  return text.replace(new RegExp(`(?<![A-Za-z\\d])(${names})\\b(?:\\.\\s?|\\s)(?=\\d)`, 'g'), (_, b) => `${(greek && KINGDOMS[b]) || book.get(b)} `)
    .replace(/(\d)\.(\d)/g, '$1:$2').replace(/--/g, '–');
}

export const ENTRY_FILE = 'data/ja-entries.tsv';
export function readPhrases(file) {
  const out = new Map(); if (!existsSync(file)) return out;
  readFileSync(file, 'utf8').split('\n').forEach((line, i) => {
    if (!line || line.startsWith('#')) return;
    const [key, ja, more] = line.split('\t'); const at = `${ENTRY_FILE} line ${i + 1}`;
    if (!ja || more !== undefined) throw new Error(`${at}: needs a phrase, a TAB and its Japanese`);
    if (out.has(key)) throw new Error(`${at}: "${key}" is there twice`);
    const fault = faulty(key.replace(/^[HG]\d{4}:/, ''), ja); if (fault) throw new Error(`${at}: "${key}" ${fault}`);
    out.set(key, ja);
  });
  return out;
}
export function writePhrases(file, phrases) {
  const head = readFileSync(file, 'utf8').split('\n').filter((l) => l.startsWith('#'));
  writeFileSync(file, `${[...head, ...[...phrases].sort(([a], [b]) => (a < b ? -1 : 1)).map((p) => p.join('\t'))].join('\n')}\n`);
}

/**
 * translator(phrases, nameOf, named): nameOf(tag) is the Japanese of a word by its Strong's number,
 * and named(name) that of an English name; either may be ''.
 * entry(text, { greek, name }) → { ja, missing, used }: `missing` lists the phrases still to translate.
 */
export function translator(phrases, nameOf, named) {
  return { entry(text, { greek = false, name = '', number = '' } = {}) {
    const missing = []; const used = [];
    // A phrase may have a translation for one word only: "H5414:make".
    const find = (key) => { const k = [`${number}:${key}`, key].find((x) => phrases.has(x)); if (k !== undefined) used.push(k); return phrases.get(k); };
    const look = (key) => { const ja = find(key); if (ja === undefined) missing.push(key); return ja; };
    const rules = formulas(find, named);
    const short = (english) => {
      const plain = english.replace(/^\W+/, '').trim(); const known = !phrases.has(plain) && !phrases.has(`${number}:${plain}`) && named(plain);
      return known || (look(plain) ?? plain);
    };
    const token = ({ kind, text: t }) => {
      if (kind === 'refs') return reference(t, greek);
      // "φιλία. ἀ" is the end of one sentence and "ἀ.", the entry's own word cut short. \u037e is a Greek semicolon.
      if (kind === 'words') return t.replace(/\u037e$/, '').replace(CUT_SHORT, '$1。$2.');
      if (kind === 'cross') {
        const [, word, gloss, tag] = t.match(/\(([^"]+?)\s*"([^"]*)" ([HG]\d{4}[A-Za-z]?)\)$/); return `${word}（${nameOf(tag) || short(gloss)}、${tag}）`;
      }
      return [...t.matchAll(new RegExp(`(${NAME}) \\(([HG]\\d{4}[A-Za-z]?)\\)`, 'gu'))].map(([, latin, tag]) => `${nameOf(tag) || short(latin)}（${tag}）`).join('、');
    };
    const say = (s) => {
      if (!/[A-Za-z]/.test(s)) return s;
      const { key, tokens } = phrase(s); const fill = (ja) => ja.replace(/\{(\d+)\}/g, (_, n) => token(tokens[n - 1]));
      if (!/[A-Za-z]/.test(key)) return fill(key);
      const whole = find(key); if (whole !== undefined) return fill(whole);
      const parts = rules[greek ? 'greek' : 'hebrew'](key, tokens); missing.push(...parts.missing);
      return parts.missing.length ? s : fill(parts.ja);
    };
    const who = (s) => {
      const from = s.match(/^(Someone|People|A woman) descended from ([A-Z][\w'\-]+)(?:(?:,| who was) (a (?:man|woman)(?: of .+)?))?$/);
      if (from) {
        const [, kind, parent, rest] = from; const of = rest && who(`A${rest.slice(1)}`); if (!named(parent) || (rest && !of)) return undefined;
        return `${named(parent)}${of && of !== '男性' ? `（${of}）` : ''}の子孫${kind === 'A woman' ? 'の女性' : ''}`;
      }
      const m = s.match(/^A ?(man|woman|king|queen|prophet|prophetess|Judge)(?: ?of the tribe of (\w+)(\(\?\))?| of the Kingdom of (Israel)| of the (\w+))?$/); if (!m) return undefined;
      const [, kind, tribe, unsure, kingdom, people] = m;
      if (tribe) return TRIBES[tribe] && `${TRIBES[tribe]}族${unsure ? '（？）' : ''}の${WHO[kind]}`;
      if (kingdom) return `イスラエル王国の${WHO[kind]}`;
      if (people) return PEOPLES[people] && `${PEOPLES[people]}の${WHO[kind]}`;
      return WHO[kind];
    };
    /** One clause of a line about a person, or undefined if no rule fits. */
    const clause = (s) => {
      let m = s.match(/^(.+?),? living (.+?), (first|only) mentioned at (.+)$/);
      if (m) {
        const person = who(m[1].trim()); const era = ERAS[m[2].trim()]; const { key, tokens } = phrase(m[4]);
        if (person && era && key === '{1}') return `${era}の${person}。${m[3] === 'only' ? 'ここにだけ出る' : '最初に出る箇所'}：${token(tokens[0])}`;
      }
      m = s.match(/^also called ([A-Z][\w'\-]+) at (.+)$/);
      if (m && named(m[1])) { const { key, tokens } = phrase(m[2]); if (key === '{1}') return `別の呼び方：${named(m[1])}（${token(tokens[0])}）`; }
      const relation = Object.keys(RELATIONS).find((r) => s.startsWith(`${r}: `) || s.startsWith(`${r} `));
      if (relation) { const { key, tokens } = phrase(s.slice(relation.length).replace(/^:? /, '')); if (key === '{1}' && tokens[0].kind === 'tagged') return `${RELATIONS[relation]}：${token(tokens[0])}`; }
      return undefined;
    };
    const line = (full) => {
      // The Greek entries end with their source: (AS) is Abbott-Smith.
      const [, whole, end] = full.match(/^(.*?)(†?\s*(?:\((?:AS|ML)\))?)$/);
      return whole.trim() ? body(whole.trim()) + end : end;
    };
    const body = (marked) => {
      const whole = marked.replace(/^#(?=A )/, ''); // a stray mark in the lexicon
      const number = whole.match(NUMBERING)?.[0] ?? ''; let s = whole.slice(number.length); let head = number.replace(/\(with\)/g, '(c)');
      const stem = s.match(STEM); if (stem) { head += `（${STEMS[stem[1]]}）`; s = s.slice(stem[0].length); }
      if (!s) return head.trim();
      if (greek) return head + say(s);
      const link = s.match(new RegExp(`^(${Object.keys(LINKS).join('|')}):? (.+)$`));
      if (link) { const { key, tokens } = phrase(link[2]); if (key === '{1}' && tokens[0].kind === 'cross') return `${head}${LINKS[link[1]]}：${token(tokens[0])}`; }
      // § Aaron = "light bringer"
      const meant = s.match(/^§ ([^="]+) = ("[^"]+"(?: or "[^"]+")*)$/);
      if (meant && name && !/, | of /.test(meant[1])) return `§ ${name} ＝ ${meant[2].split(/ or (?=")/).map((q) => `「${say(q.slice(1, -1))}」`).join('または')}`;
      if (/\([HG]\d{4}[A-Za-z]?\)|mentioned at/.test(s)) {
        const parts = s.split(/;\s*(?=[a-zA-Z])/); const said = parts.map((p) => clause(p.replace(/;\s*$/, '').trim()));
        if (said.every((x) => x !== undefined)) return head + said.join('。');
        return head + parts.map((p, i) => said[i] ?? say(p.replace(/;\s*$/, '').trim())).join('。');
      }
      return head + say(s);
    };
    // Lines such as ": calf/lamb/young(ANIMAL)" are the lexicon's own codes for a sense, which the heading gives.
    const ja = text.split('\n').filter((l) => !/^(§\s*)?(:.*)?$/.test(l.trim())).map(line).join('\n');
    return { ja: missing.length ? '' : ja, missing, used };
  }, /** The heading of one of several senses. */
  heading(english, number = '') {
    const key = [`${number}:${english}`, english].find((x) => phrases.has(x));
    if (key !== undefined) return { ja: phrases.get(key), missing: [], used: [key] };
    const ja = /[A-Za-z]/.test(english) ? named(english) : english;
    return { ja, missing: ja || !english ? [] : [english], used: [] };
  } };
}

/** The first part of a short meaning; of a name in several parts ("Baal-hermon", バアル・ヘルモン), all of the name. */
export function firstMeaning(ja, gloss) {
  const parts = ja.split('・'); const n = /^[A-Z]/.test(gloss) ? gloss.split(/[- ]/).length : 1; const name = parts.slice(0, n);
  const whole = n > 1 && name.length > 1 && name.every((x) => /^[゠-ヿ]+$/.test(x)) && new Set(name.map((x) => x.slice(0, 2))).size === name.length;
  return whole ? name.join('・') : parts[0];
}

/**
 * The entries of all words, in Japanese where every line is translated.
 * words: [{ id, lemma, gloss, ja, count, senses: [{ gloss, text }] }]; nameOf(tag): a word's Japanese.
 * → { said, missing, stale }: `said[i]` is [[heading, text] for each sense] or undefined; `missing` lists
 *   { key, word, names, others } for each phrase still to translate, the most used words first.
 */
export function japaneseEntries(words, nameOf, phrases) {
  const known = new Map(); // English name → its Japanese, from the name used most
  for (const w of words) if (/^[A-Z]/.test(w.gloss) && w.ja && !(known.get(w.gloss)?.count >= w.count)) known.set(w.gloss, { ja: firstMeaning(w.ja, w.gloss), count: w.count });
  const named = (english) => known.get(english)?.ja ?? '';
  const translate = translator(phrases, nameOf, named); const missing = new Map(); const used = new Set();
  const said = words.map((w) => {
    const number = w.id.slice(0, 5);
    const senses = w.senses.map((s) => {
      const text = translate.entry(s.text, { greek: w.id[0] === 'G', name: firstMeaning(w.ja, w.gloss), number });
      const head = w.senses.length > 1 ? translate.heading(headingOf(s.gloss), number) : { ja: '', missing: [], used: [] };
      for (const key of [...head.used, ...text.used]) used.add(key);
      return { ja: [head.ja, text.ja], missing: [...head.missing, ...text.missing] };
    });
    for (const key of senses.flatMap((s) => s.missing)) missing.set(key, new Set(missing.get(key)).add(w));
    return senses.some((s) => s.missing.length) ? undefined : senses.map((s) => s.ja);
  });
  const todo = [...missing].map(([key, users]) => {
    const [word, ...others] = [...users].sort((a, b) => b.count - a.count);
    const names = [...new Set(key.match(/[A-Z][\w'\-]+/g) ?? [])].flatMap((x) => (named(x) ? [`${x}=${named(x)}`] : []));
    return { key, word, users: [...users], names, others: /[{(]/.test(key) || key.length > 30 ? [] : others.slice(0, 3) };
  });
  const order = new Map([...words].sort((a, b) => b.count - a.count).map((w, i) => [w, i]));
  return { said, stale: [...phrases.keys()].filter((key) => !used.has(key)), missing: todo.sort((a, b) => order.get(a.word) - order.get(b.word)) };
}
