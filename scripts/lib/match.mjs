// Ties words of a Japanese Bible to the source words behind them. Nobody has published such a list for a Japanese version,
// so this works it out: from which words keep turning up in the same verses, and from the Japanese meanings of the source words.
// It leaves out what it cannot tell. docs/map-and-data.md says how far it can be trusted.
import { readFileSync } from 'node:fs';
import { plainText, stems } from './witness.mjs';

const KANJI = '\\u3400-\\u9fff々'; const SOLID = new RegExp(`[${KANJI}ァ-ヶー]`); const KATA = /^[ァ-ヶー]+$/;
const segmenter = new Intl.Segmenter('ja', { granularity: 'word' });
/** The text with old characters made modern, each letter still at its place. */
const plain = (text) => [...text].map((c) => { const p = plainText(c); return p.length === c.length ? p : c; }).join('');

// Pronouns are tied by rule: in Hebrew most are part of another word, and in both languages a verb can imply one.
const PRONOUNS = [
  ['we', /^(私たち|わたしたち|われわれ|我々|我ら|われら|我等|われ等|我儕|われ儕)/], ['they', /^(彼ら|彼等|かれら)/], ['she', /^彼女/],
  ['you', /^(あなたがた|あなた方|あなたたち|あなた|汝ら|汝等|汝|なんぢら|なんぢ|なんじら|なんじ)/], ['I', /^(私|わたし|我が|わが|我|われ|吾)/], ['he', /^(彼|かれ)/],
];
const PERSON = new Map(Object.entries({ I: 'I me my mine myself', you: 'you your yours yourself yourselves', he: 'he him his himself', she: 'she her hers herself', they: 'they them their theirs themselves', we: 'we us our ours ourselves' }).flatMap(([p, all]) => all.split(' ').map((w) => [w.toLowerCase(), p])));
const personsOf = (gloss) => new Set((gloss.toLowerCase().match(/[a-z]+/g) ?? []).map((w) => PERSON.get(w)).filter(Boolean));

const WHOLE = /[ァ-ヶー]{2,}|第?[〇一二三四五六七八九十百千万]{2,}/g; // names, and numbers, which the segmenter cuts in pieces
const NUMBER = /^第?[〇一二三四五六七八九十百千万]{2,}$/;
const VAGUE = new Set(['物', '者', '事', '方', 'こと', 'もの', 'ところ', 'ため', 'とき', 'これ', 'それ', 'その', 'この']);
/** The words of a verse that can be tied: [from, to) in the text, what to count them as, and a pronoun's person. */
function unitsOf(text) {
  const out = []; let until = 0; const whole = [...text.matchAll(WHOLE)].map((m) => [m.index, m.index + m[0].length]);
  for (const { segment, index, isWordLike } of segmenter.segment(text)) {
    if (!isWordLike || index < until) continue;
    const run = whole.find(([from, to]) => index < to && index + segment.length > from);
    if (run && run[0] >= index) {
      if (run[0] > index && new RegExp(`[${KANJI}]`).test(text.slice(index, run[0]))) out.push({ from: index, to: run[0], key: text.slice(index, run[0]).replace(/[ぁ-ん]+$/, '') });
      out.push({ from: run[0], to: run[1], key: text.slice(...run) }); until = run[1]; continue;
    }
    const pronoun = PRONOUNS.map(([person, form]) => [person, form.exec(text.slice(index))?.[0]]).find(([, said]) => said);
    // Not 我 in a longer word, such as 我慢, nor われ or かれ at the end of a verb.
    if (pronoun && !(/^[ぁ-ん]/.test(pronoun[1]) && new RegExp(`[${KANJI}]`).test(text[index - 1] ?? '')) && !(pronoun[1].length === 1 && new RegExp(`[${KANJI}]`).test(text[index + 1] ?? '') && segment.length > 1)) {
      until = index + pronoun[1].length; out.push({ from: index, to: until, person: pronoun[0] }); continue;
    }
    const solid = SOLID.test(segment); const said = solid ? segment.replace(/(?<=[^ぁ-ん])[はがをにのとでも]$/, '') : segment; const lead = !solid && /^[はがをにでと]..../.test(segment) ? 1 : 0;
    const unit = { from: index + lead, to: index + said.length, key: solid ? said.replace(/[ぁ-ん]+$/, '') : said.slice(lead) };
    if (!VAGUE.has(unit.key) && (solid || unit.key.length > 2)) out.push(unit);
  }
  return out;
}
/** Joins what the segmenter cut in two but the text nearly always has together, such as 羊飼 in 羊飼い. */
function joinUnits(all) {
  const alone = new Map(); const together = new Map(); const add = (map, k) => map.set(k, (map.get(k) ?? 0) + 1);
  const touch = (a, b) => a?.key && b.key && a.to === b.from && a.to - a.from === a.key.length && SOLID.test(b.key[0]) && !NUMBER.test(a.key) && !NUMBER.test(b.key);
  for (const units of all) units.forEach((u, i) => { if (u.key) add(alone, u.key); if (touch(units[i - 1], u)) add(together, `${units[i - 1].key} ${u.key}`); });
  return all.map((units) => units.reduce((out, u) => {
    const last = out.at(-1); const n = touch(last, u) ? together.get(`${last.key} ${u.key}`) ?? 0 : 0;
    if (n >= 3 && n >= 0.5 * Math.min(alone.get(last.key), alone.get(u.key))) out[out.length - 1] = { from: last.from, to: u.to, key: last.key + u.key }; else out.push(u);
    return out;
  }, []));
}

const distance = (a, b) => {
  let row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) { const next = [i]; for (let j = 1; j <= b.length; j++) next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); row = next; }
  return row[b.length];
};
/** How much of a word of the text a meaning accounts for, from 0 to 1. */
function fitOf(text, unit, meanings) {
  let best = 0; const kana = !SOLID.test(unit.key);
  for (const parts of meanings) {
    if (!parts.every((p) => text.includes(p))) {
      if (parts.length === 1 && KATA.test(parts[0]) && KATA.test(unit.key) && parts[0].length > 2 && distance(parts[0], unit.key) * 4 <= Math.max(parts[0].length, unit.key.length)) best = Math.max(best, 0.8); // a name spelt another way
      continue;
    }
    for (const p of parts) for (let at = text.indexOf(p); at >= 0; at = text.indexOf(p, at + 1)) {
      if (kana && at !== unit.from) continue; // not ところ in ふところ
      const shared = Math.min(at + p.length, unit.from + unit.key.length) - Math.max(at, unit.from); if (shared > 0) best = Math.max(best, shared / unit.key.length);
    }
  }
  return best;
}

/**
 * `verses`: [{ text, tokens }], a token as in public/data/source. `words`: words.json.
 * Gives for each verse its ties, [from, to, place of the source word], in the order of the text.
 * `meanings: false` leaves the meanings out of it, to measure what the counting is worth by itself.
 */
export function matchWords(verses, words, { meanings = true, least = 0.12 } = {}) {
  const known = words.ja.map((ja) => (ja ? stems(ja) : [])); const ids = new Map(); const number = (k) => ids.get(k) ?? (ids.set(k, ids.size), ids.size - 1);
  const texts = verses.map((v) => plain(v.text)); const cut = joinUnits(texts.map(unitsOf));
  const ready = verses.map(({ tokens }, v) => {
    const text = texts[v]; const units = cut[v]; const named = units.filter((u) => u.key);
    const source = tokens.flatMap(([, , , ...w], place) => w.map((word) => ({ word, place })));
    // Two words written as one, such as 天地, when each half is the whole meaning of another source word.
    for (const u of [...named]) if (new RegExp(`^[${KANJI}]{2}$`).test(u.key) && [...u.key].every((c) => source.some((s) => known[s.word].some((p) => p.length === 1 && p[0] === c)))) {
      const second = { from: u.from + 1, to: u.to, key: u.key[1] }; units.splice(units.indexOf(u) + 1, 0, second); named.splice(named.indexOf(u) + 1, 0, second); u.key = u.key[0]; u.to = u.from + 1;
    }
    for (const u of named) u.id = number(u.key);
    return { text, tokens, units, named, source, fits: named.map((u) => source.map((s) => fitOf(text, u, known[s.word]))) };
  });
  // IBM's first model, both ways round, favouring words at about the same place in the verse.
  const K = ids.size; const at = (w, k) => w * K + k; const close = (i, n, j, m) => Math.exp(-2 * Math.abs((i + 0.5) / n - (j + 0.5) / m)); let said = new Map(); let meant = new Map();
  for (let round = 0; round < 6; round++) {
    const counts = [new Map(), new Map()]; const byWord = new Float64Array(words.id.length); const byKey = new Float64Array(K);
    const add = (map, k, x) => map.set(k, (map.get(k) ?? 0) + x);
    for (const { named, source, fits } of ready) {
      const n = source.length; const m = named.length;
      const first = (i, j) => (meanings ? 1 + 10 * fits[j][i] : 1);
      for (let j = 0; j < m; j++) {
        const p = source.map((s, i) => (round ? said.get(at(s.word, named[j].id)) ?? 0 : first(i, j)) * close(i, n, j, m)); const all = p.reduce((a, b) => a + b, 1e-3);
        p.forEach((x, i) => { if (x / all > 1e-3) { add(counts[0], at(source[i].word, named[j].id), x / all); byWord[source[i].word] += x / all; } });
      }
      for (let i = 0; i < n; i++) {
        const p = named.map((u, j) => (round ? meant.get(at(source[i].word, u.id)) ?? 0 : first(i, j)) * close(i, n, j, m)); const all = p.reduce((a, b) => a + b, 1e-3);
        p.forEach((x, j) => { if (x / all > 1e-3) { add(counts[1], at(source[i].word, named[j].id), x / all); byKey[named[j].id] += x / all; } });
      }
    }
    // The half keeps a word met once or twice from looking certain.
    said = new Map([...counts[0]].map(([k, c]) => [k, c / (byWord[Math.floor(k / K)] + 0.5)])); meant = new Map([...counts[1]].map(([k, c]) => [k, c / (byKey[k % K] + 0.5)]));
  }
  return ready.map(({ text, tokens, units, named, source, fits }) => {
    const n = source.length; const m = named.length; const options = [];
    named.forEach((u, j) => {
      const strength = source.map((s) => Math.sqrt((said.get(at(s.word, u.id)) ?? 0) * (meant.get(at(s.word, u.id)) ?? 0)));
      const score = source.map((s, i) => (strength[i] + (meanings && fits[j][i] >= 0.5 ? 0.03 : 0)) * (meanings ? 1 + 6 * fits[j][i] : 1) * close(i, n, j, m));
      const order = [...source.keys()].sort((a, b) => score[b] - score[a]); const i = order[0]; if (i === undefined) return;
      const rival = order.find((x) => source[x].word !== source[i].word); const clear = rival === undefined || score[i] >= 1.5 * score[rival];
      const fit = meanings ? fits[j][i] : 0; if (NUMBER.test(u.key) && fit < 1) return; const kana = !SOLID.test(u.key); const name = KATA.test(u.key);
      // A little word, such as an article or "in", is only tied where its meaning says so.
      const sure = fit >= 0.5 ? clear && strength[i] > (kana ? 0.05 : 0.004) : words.role[source[i].word] !== '1' && clear && strength[i] >= (kana ? 2 : name ? 3 : 1) * least && !(meanings && fits[j].some((f) => f >= 0.5));
      if (sure) for (const x of order) if (source[x].word === source[i].word) options.push({ u, j, place: source[x].place, score: score[x], word: source[i].word, strength: strength[i], fit });
    });
    // The best first. Each word of the text has one source word, and a source word one place in the text, or two that touch.
    const ties = []; const taken = new Set(); const held = new Map();
    for (const o of options.sort((a, b) => b.score - a.score)) {
      if (taken.has(o.u)) continue; const mine = held.get(o.place) ?? [];
      if (mine.length && !mine.some((h) => h.key !== o.u.key && Math.max(h.from, o.u.from) - Math.min(h.to, o.u.to) <= 1)) continue;
      taken.add(o.u); held.set(o.place, [...mine, o.u]); ties.push({ from: o.u.from, to: o.u.to, place: o.place, word: o.word, strength: o.strength, fit: o.fit });
    }
    // Where a word stands twice in both, the first goes with the first.
    for (const word of new Set(ties.map((t) => t.word))) {
      const mine = ties.filter((t) => t.word === word); if (mine.length < 2 || new Set(mine.map((t) => t.place)).size !== mine.length) continue;
      const places = mine.map((t) => t.place).sort((a, b) => a - b); mine.sort((a, b) => a.from - b.from).forEach((t, k) => { t.place = places[k]; });
    }
    // A pronoun: with the word it belongs to (私の羊飼い, "my shepherd"), or if only one word of the verse has that person.
    const persons = tokens.map(([, gloss]) => personsOf(gloss));
    for (const u of units.filter((x) => x.person)) {
      const after = ties.find((t) => text.slice(u.to, t.from).match(/^[のが]?$/) && t.from >= u.to && (text[u.to] === 'の' || /[がの]$/.test(text.slice(u.from, t.from))));
      const all = persons.flatMap((p, i) => (p.has(u.person) ? [i] : []));
      const place = after && all.includes(after.place) ? after.place : all.length === 1 && units.filter((x) => x.person === u.person).length === 1 ? all[0] : undefined;
      if (place !== undefined) ties.push({ from: u.from, to: u.to, place, person: u.person });
    }
    // What touches and has one source word is one tie, such as 聖 and 所 in 聖所.
    return ties.sort((a, b) => a.from - b.from).reduce((out, t) => { const last = out.at(-1); if (last?.place === t.place && last.to === t.from && !last.person && !t.person) last.to = t.to; else out.push(t); return out; }, []);
  });
}

/** The Japanese versions that are matched, and the file each is kept in. */
export const MATCHED = { freedom: 'freedom-words.tsv', bungo: 'bungo-words.tsv' };
/** data/<version>-words.tsv: "Gen 1:1" → [length of the verse, [from, to, place of the source word], ...]. */
export const readMatches = (path) => new Map(readFileSync(path, 'utf8').split('\n').filter((l) => l && !l.startsWith('#')).map((line) => {
  const [at, length, ties] = line.split('\t'); return [at, [+length, ...ties.split(' ').map((t) => t.split(/[-:]/).map(Number))]];
}));
