// Where each word is used, on the ground: by where the events of its verses
// happen and their words are spoken (data/scenes.tsv), and by the places they name. Positions are flat kilometres from Jerusalem,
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
  // Its leading answer for Eden is that the place is unknown, and the next is in Armenia. Of the four rivers of
  // Genesis 2 two are known, the Tigris and the Euphrates, so we set it between them, and between Assyria and Babylon.
  places.find((p) => p.name === 'Eden 1').at = fromJerusalem([43, 34.3]);
  return places;
}

// How the place of a verse is known: from the passage itself, or only from where its book is set or was sent. Else, from verses close by.
const TOLD = 2; const ASSUMED = 1;
export const LEADING = 0.4; // the least part of a word's known use that makes a place its own
const SURE = { text: 1, context: 0.8, guess: 0.4, heading: 0.3 };

/** Where each verse takes place: the spot and how far to trust it, null if not known, or undefined in books not listed. */
export function readScenes(rows, grid, places, verseIndex) {
  const spots = new Map(places.map((p) => [p.name, p.at])); const scenes = [];
  const from = rows.map(([ref, name, sure]) => {
    const v = verseIndex(ref.replace(/[ :]/g, '.')); const at = spots.get(name); const none = name === '-';
    if (v === undefined || (none ? sure !== 'none' : !at || !SURE[sure])) throw new Error(`scenes.tsv: cannot use "${ref} ${name} ${sure}"`);
    return { v, book: ref.split(' ')[0], scene: none ? null : [at, SURE[sure], TOLD] };
  });
  from.forEach(({ v, book, scene }, i) => {
    const next = from[i + 1]; const b = BOOKS.findIndex((x) => x.osis === book);
    const end = next?.book === book ? next.v : verseIndex(`${book}.${grid[b].length}.${grid[b].at(-1)}`) + 1;
    if (end <= v) throw new Error(`scenes.tsv: ${book} is out of order at ${rows[i][0]}`);
    for (let u = v; u < end; u++) scenes[u] = scene;
  });
  return scenes;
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
 * its use falls within 200 km of the spot; `sure`, how much of it is known to fall within 30 km, by
 * more than where its books are set or were sent, or 0 if too much of it falls elsewhere; `leads`, that part of all that is known; `told`, how much of it falls within 200 km by what the
 * passages themselves say, or 0 if they put too much of it elsewhere.
 */
export function whereUsed(grid, words, places, scenes) {
  const chapter = []; const book = [];
  grid.forEach((chapters, b) => chapters.forEach((n, c) => { for (let i = 0; i < n; i++) { chapter.push(b * 200 + c); book.push(b); } }));
  const named = chapter.map(() => []);
  places.forEach((p, i) => p.verses.forEach((v) => named[v].push(i)));

  // The evidence of each verse: where it takes place, and by half as much the places it names. Where
  // the first is not known: the places it names; failing that, those named close by in its chapter;
  // failing that, weakly, where the book is set. Letters always count their destination.
  const evidence = chapter.map((_, v) => {
    const id = BOOKS[book[v]].osis; const here = named[v];
    const found = here.map((p) => [places[p].at, 1 / here.length, TOLD]);
    if (scenes[v]) return [scenes[v], ...found.map(([at, weight]) => [at, weight / 2, TOLD])];
    if (LETTERS[id]) return [...found, [fromJerusalem(LETTERS[id]), here.length ? 0.3 : 0.6, ASSUMED]];
    if (found.length) return found;
    for (let step = 1; step <= 10 && found.length < 4; step++) for (const u of [v - step, v + step]) {
      if (chapter[u] === chapter[v]) for (const p of named[u]) found.push([places[p].at, (0.55 * Math.exp(-step / 5)) / named[u].length]);
    }
    return found.length ? found : [[fromJerusalem(SETTINGS[id] ?? JERUSALEM), 0.12, ASSUMED]];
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
    let total = 0; let close = 0; let known = 0; let here = 0; let told = 0; let all = 0;
    for (const [spot, weight, how] of points) {
      const km = apart(spot, at); total += weight; if (how !== ASSUMED) { known += weight; if (km <= 30) here += weight; }
      if (how === TOLD) all += weight;
      if (km <= 200) { close += weight; if (how === TOLD) told += weight; }
    }
    return { at, place: own?.name ?? null, share: close / total, leads: here / (known || 1), sure: here >= known * LEADING ? here / w.verses.length : 0, told: told >= all * LEADING ? told / w.verses.length : 0 };
  });
}
