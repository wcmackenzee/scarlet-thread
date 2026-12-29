// Where each word is used, on the ground. Positions are flat kilometres from Jerusalem,
// [east, north], keeping true distance and direction from there.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { BOOKS } from './books.mjs';

const EARTH = 6371;
const RAD = Math.PI / 180;
export const JERUSALEM = [35.23, 31.78];

export function fromJerusalem([lon, lat]) {
  const l = (lon - JERUSALEM[0]) * RAD; const p = lat * RAD; const p0 = JERUSALEM[1] * RAD;
  const c = Math.acos(Math.min(1, Math.sin(p0) * Math.sin(p) + Math.cos(p0) * Math.cos(p) * Math.cos(l)));
  const a = Math.atan2(Math.cos(p) * Math.sin(l), Math.cos(p0) * Math.sin(p) - Math.sin(p0) * Math.cos(p) * Math.cos(l));
  return [EARTH * c * Math.sin(a), EARTH * c * Math.cos(a)];
}
const apart = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

// Letters are placed where they were sent, other books that name few places where they are set.
const LETTERS = {
  Rom: [12.48, 41.89], '1Cor': [22.88, 37.91], '2Cor': [22.88, 37.91], Gal: [32.5, 38.7], Eph: [27.34, 37.94], Phil: [24.29, 41.01],
  Col: [29.26, 37.79], Phlm: [29.26, 37.79], '1Thess': [22.95, 40.64], '2Thess': [22.95, 40.64], '1Tim': [27.34, 37.94], '2Tim': [27.34, 37.94],
  Titus: [24.95, 35.06], '1Pet': [35, 39.5], '2Pet': [35, 39.5], '1John': [27.34, 37.94], '2John': [27.34, 37.94], '3John': [27.34, 37.94],
};
const SETTINGS = { Rev: [26.55, 37.31], Job: [36.5, 30.5], Esth: [48.25, 32.19], Dan: [44.42, 32.54], Ezek: [45.2, 32.1] }; // the rest: Jerusalem

/** Every place the Bible names, at the spot most scholars favour. `verseIndex` turns "Gen.1.1" into a verse number. */
export function readPlaces(raw, verseIndex) {
  const places = [];
  for (const line of readFileSync(join(raw, 'places.jsonl'), 'utf8').split('\n')) {
    if (!line.trim()) continue;
    const place = JSON.parse(line); let best = null; let top = -Infinity;
    for (const id of place.identifications ?? []) {
      const score = id.score?.time_total ?? 0;
      for (const { lonlat } of id.resolutions ?? []) if (lonlat && score > top) { top = score; best = lonlat; }
    }
    const verses = [...new Set((place.verses ?? []).map((v) => verseIndex(v.osis)).filter((v) => v !== undefined))];
    if (best && verses.length) places.push({ name: place.friendly_id, at: fromJerusalem(best.split(',').map(Number)), verses });
  }
  // The source reads Babylon in Revelation and 1 Peter as Rome. The word is Babylon, so it stays there.
  const babylon = places.find((p) => p.name === 'Babylon 1');
  for (const p of places) if (/^Babylon \d/.test(p.name)) p.at = babylon.at;
  return places;
}

const plain = (name) => name.toLowerCase().replace(/ \d+$/, '').replace(/^(mount|sea of|city of) /, '').replace(/[^a-z]/g, '');

/** The one of these weighted spots that lies nearest, all told, to the others: never a spot between them. */
function middle(points) {
  const sites = new Map();
  for (const [at, weight] of points) { const k = at.join(); const s = sites.get(k); if (s) s[1] += weight; else sites.set(k, [at, weight]); }
  let best; let least = Infinity;
  for (const [at] of sites.values()) {
    let sum = 0;
    for (const [other, weight] of sites.values()) { sum += weight * apart(at, other); if (sum >= least) break; }
    if (sum < least) { least = sum; best = at; }
  }
  return best;
}

/**
 * For each word: `at`, the spot; `place`, if the word is that place's own name; `share`, how much of
 * its use falls within 200 km of the spot.
 */
export function whereUsed(grid, words, places) {
  const chapter = []; const book = [];
  grid.forEach((chapters, b) => chapters.forEach((n, c) => { for (let i = 0; i < n; i++) { chapter.push(b * 200 + c); book.push(b); } }));
  const named = chapter.map(() => []);
  places.forEach((p, i) => p.verses.forEach((v) => named[v].push(i)));

  // The evidence of each verse: the places it names; failing that, those named close by in its
  // chapter; failing that, weakly, where the book is set. Letters always count their destination.
  const evidence = chapter.map((_, v) => {
    const id = BOOKS[book[v]].osis; const here = named[v];
    const found = here.map((p) => [places[p].at, 1 / here.length]);
    if (LETTERS[id]) return [...found, [fromJerusalem(LETTERS[id]), here.length ? 0.3 : 0.6]];
    if (found.length) return found;
    for (let step = 1; step <= 10 && found.length < 4; step++) for (const u of [v - step, v + step]) {
      if (chapter[u] === chapter[v]) for (const p of named[u]) found.push([places[p].at, (0.55 * Math.exp(-step / 5)) / named[u].length]);
    }
    return found.length ? found : [[fromJerusalem(SETTINGS[id] ?? JERUSALEM), 0.12]];
  });

  return words.map((w) => {
    // A place's own name goes to that place: the meaning matches, or the two share nearly all their verses.
    const near = new Map(); let own = null; let top = 0;
    for (const v of w.verses) for (const p of named[v]) near.set(p, (near.get(p) ?? 0) + 1);
    for (const [p, n] of near) {
      const same = plain(places[p].name) === plain(w.gloss); const part = n / w.verses.length;
      const overlap = n / (w.verses.length + places[p].verses.length - n); const score = same ? part + 0.5 : overlap;
      if (((same && part >= 0.4) || overlap >= 0.6) && score > top) { own = places[p]; top = score; }
    }
    const points = w.verses.flatMap((v) => evidence[v]); const at = own?.at ?? middle(points);
    let total = 0; let close = 0;
    for (const [spot, weight] of points) { total += weight; if (apart(spot, at) <= 200) close += weight; }
    return { at, place: own?.name ?? null, share: close / total };
  });
}
