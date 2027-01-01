// Reads STEPBible's word-by-word Hebrew OT and Greek NT (CC BY 4.0).
import { readFileSync } from 'node:fs';
import { byStep } from './books.mjs';

const lines = (path) => readFileSync(path, 'utf8').replace(/^\ufeff/, '').split(/\r?\n/);

/** Accents of the synagogue reading tradition, and STEP's stress mark: noise at this size. */
export const plainHebrew = (s) => s.replace(/[\u0591-\u05af\u05bd]/g, '').normalize('NFC');
const cleanGloss = (s) => s.replace(/\s*[/\\]\s*/g, ' ').replace(/\s+/g, ' ').trim();

/**
 * Tags in STEPBible's files that name another word than the one in the text: [tag there, ours].
 * If a line changes, the build stops, so that the correction is looked at again.
 */
const TAG_FIXES = {
  'Jos.15.32#04': ['H7417I', 'H7417G'], // the town Rimmon in the south: the dictionary has no H7417I
  'Jos.19.7#02': ['H7417I', 'H7417G'],
  '1Ch.4.32#04': ['H7417I', 'H7417G'],
  '2Sa.12.17#11': ['H1254B', 'H1262'], // David did not eat (בָּרָה), not "fatten"
  'Isa.60.14#14': ['H5892I', 'H5892B'], // "the city of the LORD", not עִיר "excitement"
  'Mat.5.32#21': ['G0620', 'G0630H'], // a divorced woman: from ἀπολύω, as earlier in the verse, not ἀπολείπω
  'Luk.16.18#14': ['G0620', 'G0630H'],
};
const pending = new Set(Object.keys(TAG_FIXES));
const fixed = (place, tags) => {
  const [from, to] = TAG_FIXES[place] ?? [];
  if (!from) return tags;
  if (!tags.includes(from)) throw new Error(`${place}: no ${from} to correct`);
  pending.delete(place);
  return tags.map((t) => (t === from ? to : t));
};

const row = /^(\w{3})\.(\d+)\.(\d+)([^#\t]*)#(\d+)=([^\t]+)$/;
const placeOf = (m) => `${m[1]}.${m[2]}.${m[3]}#${m[5]}`;

/**
 * The parts STEP divides a Hebrew word into, such as בְּ/רֵאשִׁית "in/ beginning": { form, gloss, tag, own, kind }.
 * `own` marks the word itself, and `kind` is its part of speech. Undefined for a word in one piece.
 */
function partsOf(f) {
  const [forms, glosses, tags, kinds] = [f[1], f[3], f[4], f[5]].map((s) => s.replace(/\\.*$/, '').split('/'));
  if (forms.length < 2 || [glosses, tags, kinds].some((x) => x.length !== forms.length)) return undefined;
  const parts = [];
  forms.forEach((form, i) => {
    const tag = tags[i].replace(/[{}+]/g, '').trim();
    // A space or hyphen between two words written as one.
    if (!tag || tag === 'H9014') { if (parts.length) parts.at(-1).form += plainHebrew(form); return; }
    parts.push({ form: plainHebrew(form), gloss: cleanGloss(glosses[i]), tag, own: /^H[0-8]/.test(tag), kind: kinds[i].replace(i ? /^/ : /^[HA]/, '')[0] });
  });
  // The Aramaic article comes last, but in some lines its English comes before the word's.
  const last = parts.at(-1); const before = parts.at(-2);
  if (last?.tag === 'H9010' && /^(<the>|the)$/.test(before?.gloss)) [last.gloss, before.gloss] = [before.gloss, last.gloss];
  return parts.length > 1 ? parts : undefined;
}

/**
 * Yields { b, c, v, form, gloss, tags, name, parts } in reading order, on the KJV verse grid.
 * `tags` are STEP's disambiguated Strong's numbers for the word itself; Hebrew prefixes
 * and suffixes (H9000 and up) are left out.
 */
export function* readTokens(raw) {
  for (const part of ['Gen-Deu', 'Jos-Est', 'Job-Sng', 'Isa-Mal']) {
    for (const line of lines(`${raw}/tahot-${part}.txt`)) {
      const f = line.split('\t');
      const m = row.exec(f[0]);
      // X: words rebuilt from the Greek OT, which no Hebrew manuscript has.
      if (!m || m[6].startsWith('X')) continue;
      if (!f[1].trim()) continue; // an empty place: the reading followed (Qere) has no word here, where the written text (Ketiv) has one
      yield {
        b: byStep.get(m[1]), c: +m[2], v: Math.max(1, +m[3]), // psalm titles (v0) open verse 1
        form: plainHebrew(f[1].replace(/\\.*$/, '').replaceAll('/', '')).trim(),
        gloss: cleanGloss(f[3]),
        tags: fixed(placeOf(m), [...f[4].matchAll(/\{(H[0-8]\d{3}[A-Za-z]?)/g)].map((t) => t[1])),
        name: /Np/.test(f[5]),
        parts: partsOf(f),
      };
    }
  }
  for (const part of ['Mat-Jhn', 'Act-Rev']) {
    for (const line of lines(`${raw}/tagnt-${part}.txt`)) {
      const f = line.split('\t');
      const m = row.exec(f[0]);
      // Keep words of the critical text (N) or the text behind the KJV (K).
      if (!m || !/[nk]/i.test(m[6].split('(')[0])) continue;
      const kjv = /\[(\d+)\.(\d+)\]/.exec(m[4]);
      let [c, v] = kjv ? [+kjv[1], +kjv[2]] : [+m[2], +m[3]];
      const form = f[1].replace(/\s*\([^)]*\)\s*$/, '').replace(/[.,;·¶]/g, '').trim();
      yield {
        b: byStep.get(m[1]), c, v, form,
        gloss: cleanGloss(f[2].replace(/^\s*[\[{]\d+(\.\d+)?[\]}]\s*/, '')),
        tags: fixed(placeOf(m), [...f[3].matchAll(/(G\d{4}[A-Za-z]?)=/g)].map((t) => t[1])),
        name: /=N-\w+-P/.test(f[3]),
      };
    }
  }
  if (pending.size) throw new Error(`tags to correct were not found: ${[...pending].join(' ')}`);
}

/**
 * How Hebrew Bibles number the Old Testament's verses where the KJV differs: for each book, runs
 * [chapter, verse, Hebrew chapter, first verse, last verse]. After a run starts, the verses count on
 * together to the end of the KJV's chapter. src/links.ts reads them.
 * Nehemiah 7:68, the horses and mules, is not in all Hebrew Bibles. The file counts it with 7:67,
 * but those that have it print it at the start of their 7:68.
 */
export function readHebrewNumbers(raw) {
  const books = new Map(); // book → "c.v" → Hebrew chapter → { words, from, to }
  for (const part of ['Gen-Deu', 'Jos-Est', 'Job-Sng', 'Isa-Mal']) {
    for (const line of lines(`${raw}/tahot-${part}.txt`)) {
      const m = /^(\w{3})\.(\d+)\.(\d+)(?:\((\d+)\.(\d+)\))?[^#\t]*#/.exec(line);
      if (!m) continue;
      const b = byStep.get(m[1]); const at = `${+m[2]}.${Math.max(1, +m[3])}`; const [c, v] = [+(m[4] ?? m[2]), line.startsWith('Neh.7.68(') ? 68 : +(m[5] ?? m[3])];
      if (!books.has(b)) books.set(b, new Map());
      const verses = books.get(b); if (!verses.has(at)) verses.set(at, new Map());
      const h = verses.get(at).get(c) ?? { words: 0, from: v, to: v };
      verses.get(at).set(c, { words: h.words + 1, from: Math.min(h.from, v), to: Math.max(h.to, v) });
    }
  }
  return new Map([...books].map(([b, verses]) => {
    const runs = []; let chapter = 0; let next = [];
    for (const [at, found] of [...verses].sort((x, y) => { const [a, b] = [x, y].map((z) => z[0].split('.').map(Number)); return a[0] - b[0] || a[1] - b[1]; })) {
      const [c, v] = at.split('.').map(Number);
      if (c !== chapter) { chapter = c; next = [c, 1]; }
      // A verse split between two Hebrew chapters goes with the larger part.
      const [hc, h] = [...found].sort((x, y) => y[1].words - x[1].words)[0];
      if (hc !== next[0] || h.from !== next[1] || h.to !== h.from) runs.push([c, v, hc, h.from, h.to]);
      next = [hc, h.to + 1];
    }
    return [b, runs];
  }));
}

const plainText = (html) => html
  .replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]*>/g, '')
  .replace(/^\s*_+/gm, '').replace(/[ \t]+/g, ' ').replace(/ *\n\s*/g, '\n').trim();

/**
 * Entries of the Greek lexicon file that hold another word's text, such as "adulteress" under
 * μόδιος "bushel" (found by comparing each text's headword with its word). They are left out.
 */
const MISPLACED = new Set(['G0062', 'G2424K', 'G2600', 'G3426', 'G4076', 'G4776', 'G4821']);
/** Headwords the file gives in another form than the word its verses have: [word, transliteration]. */
const HEADWORDS = { G2748: ['Κεδρών', 'Kedrōn'], G5441: ['φύλαξ', 'phulax'] };

/** The brief lexicons: Map(disambiguated tag → entry). `node` is the word it belongs to. */
export function readLexicon(raw) {
  const entries = new Map();
  for (const file of ['tbesh', 'tbesg']) {
    for (const line of lines(`${raw}/${file}.txt`)) {
      if (!/^[HG]\d{4}/.test(line)) continue;
      const f = line.split('\t');
      const [tag, relation = ''] = f[1].split('=').map((s) => s.trim());
      if (entries.has(tag)) continue;
      const html = MISPLACED.has(tag) ? '' : f[7] ?? '';
      const [word, sound] = HEADWORDS[tag] ?? [f[3].split(/[,=]/)[0].trim(), f[4].trim()];
      entries.set(tag, {
        tag, node: f[0].trim(), relation,
        target: f[2].match(/[HG]\d{4}[A-Za-z]?/)?.[0] ?? '',
        lemma: file === 'tbesh' ? plainHebrew(f[3]).trim() : word,
        translit: sound.replaceAll('.', ''),
        kind: f[5].trim(), gloss: f[6].trim(), html, definition: plainText(html),
      });
    }
  }
  return entries;
}

const hebrewIn = (text) => [...new Set((text.match(/[\u05b0-\u05ea\u0591-\u05af]{2,}/g) ?? []).map(plainHebrew))];

/** Hebrew words that a Greek entry says it stands for in the Septuagint. */
export function septuagintHebrew(html) {
  // "[in LXX chiefly for …]", "[frequently in LXX, and nearly always for …]", "[As equiv. in LXX for …]";
  // but not notes on what other Greek versions have, or on what the Septuagint does not.
  const note = /[[(](?!\s*(?:not|in (?:Aq|Sm|Al|Gr)\b))[^[\]()]{0,30}?\b[iínr]+n\s+LXX([^\]]*)\]/i.exec(html.replace(/<[^>]*>/g, ''));
  return note ? hebrewIn(note[1]) : [];
}
/** The Hebrew a Greek name is said to carry over: "(Heb. יַעֲקֹב)". Notes that only compare ("cf. Heb.") do not count. */
export function hebrewName({ kind, html }) {
  if (!kind.startsWith('N:')) return [];
  const note = /\((?:[^()]*;\s*)?Heb\.?,?\s*([\u0591-\u05ea][\u0591-\u05ea \u05be]*)/.exec(html.replace(/<[^>]*>/g, ''));
  return note ? [plainHebrew(note[1]).trim()] : [];
}
/** Spellings in the Greek lexicon's notes that no rule resolves: misprints, plurals and inflected forms. */
export const HEBREW_SPELLINGS = Object.fromEntries(Object.entries({
  'פָּנִים': 'H6440', 'מַיִם': 'H4325', 'לַיִל': 'H3915', 'מֵת': 'H4191', 'מִן': 'H4480a',
  'כָּבַד': 'H3513', 'צָדַק': 'H6663', 'סֶפֶר': 'H5612a', 'נֶצַח': 'H5331', 'רָשׁ': 'H7326',
  'ענה': 'H6030b', 'רעה': 'H7462b', 'שׁבר': 'H7666', 'מוּל': 'H4135a', 'עוּר': 'H5782', 'תְּאֵן': 'H8384',
  'מְצוּלָה': 'H4688', 'חֵיל': 'H2428a', 'צוּף': 'H6688', 'κωφός חָרָשׁ': 'H2795',
  // Misprints, with the word meant
  'מַשֶׂה': 'H4639', // מַעֲשֶׂה
  'פִּפְאֶרֶת': 'H8597', // תִּפְאֶרֶת
  'יָתִיד': 'H3173', // יָחִיד
  'אָהוֹת': 'H0269', // אָחוֹת
  'חֲלֹם': 'H1988', // הֲלֹם
  'δύναμις צָבָה': 'H6635b', // צָבָא
}).map(([spelling, id]) => [plainHebrew(spelling), id]));

/** Consonants only, keeping the dot that tells shin from sin. */
export const consonants = (s) => s.normalize('NFD').replace(/[\u0591-\u05c0\u05c3-\u05c7]/g, '');
