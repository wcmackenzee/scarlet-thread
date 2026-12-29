// Reads STEPBible's word-by-word Hebrew OT and Greek NT (CC BY 4.0).
import { readFileSync } from 'node:fs';
import { byStep } from './books.mjs';

const lines = (path) => readFileSync(path, 'utf8').replace(/^\ufeff/, '').split(/\r?\n/);

/** Accents of the synagogue reading tradition, and STEP's stress mark: noise at this size. */
export const plainHebrew = (s) => s.replace(/[\u0591-\u05af\u05bd]/g, '').normalize('NFC');
const cleanGloss = (s) => s.replace(/\s*[/\\]\s*/g, ' ').replace(/\s+/g, ' ').trim();

const row = /^(\w{3})\.(\d+)\.(\d+)([^#\t]*)#\d+=([^\t]+)$/;

/**
 * Yields { b, c, v, form, gloss, tags, name } in reading order, on the KJV verse grid.
 * `tags` are STEP's disambiguated Strong's numbers for the word itself; Hebrew prefixes
 * and suffixes (H9000 and up) are left out.
 */
export function* readTokens(raw) {
  for (const part of ['Gen-Deu', 'Jos-Est', 'Job-Sng', 'Isa-Mal']) {
    for (const line of lines(`${raw}/tahot-${part}.txt`)) {
      const f = line.split('\t');
      const m = row.exec(f[0]);
      // X: words rebuilt from the Greek OT, which no Hebrew manuscript has.
      if (!m || m[5].startsWith('X')) continue;
      yield {
        b: byStep.get(m[1]), c: +m[2], v: Math.max(1, +m[3]), // psalm titles (v0) open verse 1
        form: plainHebrew(f[1].replace(/\\.*$/, '').replaceAll('/', '')).trim(),
        gloss: cleanGloss(f[3]),
        tags: [...f[4].matchAll(/\{(H[0-8]\d{3}[A-Za-z]?)/g)].map((t) => t[1]),
        name: /Np/.test(f[5]),
      };
    }
  }
  for (const part of ['Mat-Jhn', 'Act-Rev']) {
    for (const line of lines(`${raw}/tagnt-${part}.txt`)) {
      const f = line.split('\t');
      const m = row.exec(f[0]);
      // Keep words of the critical text (N) or the text behind the KJV (K).
      if (!m || !/[nk]/i.test(m[5].split('(')[0])) continue;
      const kjv = /\[(\d+)\.(\d+)\]/.exec(m[4]);
      let [c, v] = kjv ? [+kjv[1], +kjv[2]] : [+m[2], +m[3]];
      const form = f[1].replace(/\s*\([^)]*\)\s*$/, '').replace(/[.,;·¶]/g, '').trim();
      yield {
        b: byStep.get(m[1]), c, v, form,
        gloss: cleanGloss(f[2].replace(/^\s*[\[{]\d+(\.\d+)?[\]}]\s*/, '')),
        tags: [...f[3].matchAll(/(G\d{4}[A-Za-z]?)=/g)].map((t) => t[1]),
        name: /=N-\w+-P/.test(f[3]),
      };
    }
  }
}

const plainText = (html) => html
  .replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]*>/g, '')
  .replace(/^\s*_+/gm, '').replace(/[ \t]+/g, ' ').replace(/ *\n\s*/g, '\n').trim();

/** The brief lexicons: Map(disambiguated tag → entry). `node` is the word it belongs to. */
export function readLexicon(raw) {
  const entries = new Map();
  for (const file of ['tbesh', 'tbesg']) {
    for (const line of lines(`${raw}/${file}.txt`)) {
      if (!/^[HG]\d{4}/.test(line)) continue;
      const f = line.split('\t');
      const [tag, relation = ''] = f[1].split('=').map((s) => s.trim());
      if (entries.has(tag)) continue;
      entries.set(tag, {
        tag, node: f[0].trim(), relation,
        target: f[2].match(/[HG]\d{4}[A-Za-z]?/)?.[0] ?? '',
        lemma: file === 'tbesh' ? plainHebrew(f[3]).trim() : f[3].split(',')[0].trim(),
        translit: f[4].trim().replaceAll('.', ''),
        kind: f[5].trim(), gloss: f[6].trim(), html: f[7] ?? '', definition: plainText(f[7] ?? ''),
      });
    }
  }
  return entries;
}

/** Hebrew words that a Greek entry says it stands for in the Septuagint. */
export function septuagintHebrew(html) {
  const note = /\[\s*in LXX([\s\S]*?)\]/.exec(html);
  if (!note) return [];
  const words = note[1].replace(/<[^>]*>/g, '').match(/[\u05b0-\u05ea\u0591-\u05af]{2,}/g) ?? [];
  return [...new Set(words.map(plainHebrew))];
}
/** Consonants only, keeping the dot that tells shin from sin. */
export const consonants = (s) => s.normalize('NFD').replace(/[\u0591-\u05c0\u05c3-\u05c7]/g, '');
