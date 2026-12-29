// Where every node sits. The Bible runs clockwise round a ring from Genesis (top): each chapter
// is a spoke, its verses stepping outwards, with gaps between the parts of the Bible. Inside the
// ring lies a map (globe.mjs) with Jerusalem at its centre and the names of God round it. Each
// word stands as near as there is room to where it is used (places.mjs); words used everywhere
// fill the centre. Grammar words keep to a band between the map and the ring.
import { wordRadius } from '../../src/size.ts';
import { NT_START, SECTIONS } from './books.mjs';
import { EDGE, captions, coastlines, graticule, reach, readLand, toMap } from './globe.mjs';

const RADIUS = 1000;
const TAU = Math.PI * 2;
const TOP = -TAU / 4;
const GAP = 0.07; // radians between the testaments
const SECTION_GAP = 0.028;
const OT_SHARE = 0.68;
const BAND = [958, 990];
const NAMES_AT = 138;
const GAP_BETWEEN = 0.9; // least space between two dots
// The names of God, clockwise from the top: YHWH facing Christ, the two words for God side by side.
export const NAMES_OF_GOD = ['H3068', 'H0430', 'G2316', 'G5547', 'G2424', 'G2962'];

function ring(grid) {
  const sectionOf = (b) => SECTIONS.findLastIndex((s) => b >= s.first);
  const chapters = grid.flatMap((counts, b) => counts.map((n) => ({ b, n })));
  const arcs = [(TAU - 2 * GAP) * OT_SHARE, (TAU - 2 * GAP) * (1 - OT_SHARE)];
  const sectors = [{ from: TOP + GAP / 2, arc: arcs[0] }, { from: TOP + GAP * 1.5 + arcs[0], arc: arcs[1] }];
  const angle = [];
  sectors.forEach((s, t) => {
    const mine = chapters.filter((ch) => +(ch.b >= NT_START) === t); const first = sectionOf(mine[0].b);
    const step = (s.arc - (sectionOf(mine.at(-1).b) - first) * SECTION_GAP) / mine.length;
    mine.forEach((ch, i) => angle.push(s.from + step * (i + 0.5) + SECTION_GAP * (sectionOf(ch.b) - first)));
  });
  const verseXY = []; const verseAngle = []; const books = [];
  chapters.forEach((ch, i) => {
    (books[ch.b] ??= []).push(angle[i]);
    for (let v = 0; v < ch.n; v++) {
      // Psalm 119 has 176 verses; past 60 the steps shorten so one spoke does not set the scale.
      const r = RADIUS + 14 + 4.4 * Math.min(v, 60) + 2.4 * Math.max(0, v - 60);
      verseXY.push(Math.cos(angle[i]) * r, Math.sin(angle[i]) * r); verseAngle.push(angle[i]);
    }
  });
  const bookAngles = books.map((a) => [a[0], a.at(-1)]);
  const sections = SECTIONS.map(({ first, en, ja }, i) => ({ en, ja, angles: [bookAngles[first][0], bookAngles[(SECTIONS[i + 1]?.first ?? grid.length) - 1][1]] }));
  return { sectors, verseXY, verseAngle, bookAngles, sections };
}

/** Spots already taken, looked up by square. */
function crowd() {
  const SIDE = 20; const cells = new Map(); // SIDE is wider than any two dots and their gap
  const key = (x, y) => Math.floor(x / SIDE) * 4096 + Math.floor(y / SIDE);
  return {
    free(x, y, r) {
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const p of cells.get(key(x + i * SIDE, y + j * SIDE)) ?? []) {
        if ((p.x - x) ** 2 + (p.y - y) ** 2 < (p.r + r + GAP_BETWEEN) ** 2) return false;
      }
      return true;
    },
    add(p) { const k = key(p.x, p.y); const at = cells.get(k); if (at) at.push(p); else cells.set(k, [p]); },
  };
}

/** A fixed number from 0 to 1 for each whole number, so that every build gives the same map. */
const toss = (i) => (Math.imul(i + 1, 2654435761) >>> 0) / 4294967296;

/**
 * `words`: { id, greek, role, verses, linked } — linked if it has a counterpart in the other language.
 * `uses`: the matching list from whereUsed().
 */
export function layout(grid, words, uses, raw) {
  const { sectors, verseXY, verseAngle, bookAngles, sections } = ring(grid);
  const xy = new Array(words.length);

  const seats = NAMES_OF_GOD.map((_, i) => [Math.cos(TOP + (TAU * i) / 6) * NAMES_AT, Math.sin(TOP + (TAU * i) / 6) * NAMES_AT]);
  words.forEach((w, i) => { if (w.role === 2) xy[i] = seats[NAMES_OF_GOD.indexOf(w.id)]; });

  // Grammar words, spread evenly along the band on their own side, in the order they lean.
  sectors.forEach((s, t) => {
    const lean = (w) => w.verses.reduce((sum, v) => sum + verseAngle[v], 0) / w.verses.length;
    const mine = words.flatMap((w, i) => (w.role === 1 && +w.greek === t ? [{ i, lean: lean(w) }] : [])).sort((a, b) => a.lean - b.lean);
    mine.forEach(({ i }, n) => {
      const a = s.from + (s.arc * (n + 0.5)) / mine.length; const r = BAND[0] + (BAND[1] - BAND[0]) * ((n % 3) / 2);
      xy[i] = [Math.cos(a) * r, Math.sin(a) * r];
    });
  });

  // The rest. Those used everywhere, or mainly at Jerusalem, gather round the centre: Greek to the
  // north, towards Galilee and Anatolia, Hebrew round the rest. The more a word has to do with the
  // other language, the further it may lean across, so that the two mix gradually.
  const seat = (i) => {
    const w = words[i]; const lean = toss(i); const pull = w.linked ? 1 : 0.35; const x = 20 + 60 * (toss(i + 50021) - 0.5);
    return w.greek ? [x, -95 + pull * 150 * lean ** 2] : [x, 75 - pull * 190 * lean ** 3];
  };
  const list = words.flatMap((w, i) => {
    if (w.role) return [];
    const n = w.verses.length; const { at, place, share } = uses[i]; const km = Math.hypot(...at);
    const everywhere = !place && ((n >= 12 && share < 0.5) || (n >= 100 && share < 0.65));
    const central = everywhere || (km < 30 && !(place && km > 6));
    const bearing = Math.atan2(at[0], at[1]);
    // Places choose first, then the most used and most local words.
    const rank = (place ? 1000 : 0) + Math.log(n + 1) * (central ? 0.9 : 0.35 + 0.65 * share);
    return [{ i, central, rank, r: wordRadius(n), to: central ? seat(i) : toMap(Math.min(km / 6371, reach(bearing) * 0.985), bearing) }];
  }).sort((a, b) => b.rank - a.rank || toss(a.i) - toss(b.i));

  const landAt = readLand(raw);
  const side = 2 * EDGE + 1; const open = new Uint8Array(side * side); // 1 where a word could still go
  const cell = (x, y) => (Math.round(y) + EDGE) * side + Math.round(x) + EDGE;
  for (let y = -EDGE; y <= EDGE; y++) for (let x = -EDGE; x <= EDGE; x++) open[cell(x, y)] = landAt(x, y);
  // Specks of land too small to be drawn on the map are no place for a word.
  const land = open.slice();
  for (let y = 1 - EDGE; y < EDGE; y++) for (let x = 1 - EDGE; x < EDGE; x++) {
    const c = cell(x, y); let around = 0; for (const row of [-side, 0, side]) for (const i of [-1, 0, 1]) around += land[c + row + i];
    if (around < 4) open[c] = 0;
  }
  const smallest = wordRadius(1);
  const close = (p) => { // the cells too near this dot for even the smallest other
    const full = p.r + smallest + GAP_BETWEEN - 0.75; const n = Math.ceil(full);
    for (let y = Math.round(p.y) - n; y <= p.y + n; y++) for (let x = Math.round(p.x) - n; x <= p.x + n; x++) {
      if (Math.abs(x) <= EDGE && Math.abs(y) <= EDGE && Math.hypot(x - p.x, y - p.y) < full) open[cell(x, y)] = 0;
    }
  };
  // Room is kept for each name of God with its lettering, and for Jerusalem's own mark and name.
  const kept = (x, y, r) => Math.hypot(x, y) < 9 + r || (x / (64 + r)) ** 2 + ((y - 14) / (12 + r)) ** 2 < 1
    || seats.some(([a, b]) => Math.hypot(x - a, y - b) < 29 + r || ((x - a) / (60 + r)) ** 2 + ((y - b - 46) / (29 + r)) ** 2 < 1);
  // Steps of a spiral, each about as far from the next: the order in which spots are tried.
  const spiral = new Float64Array(400_000 * 2);
  for (let k = 0; k < spiral.length / 2; k++) { const d = 1.25 * Math.sqrt(k); spiral[2 * k] = Math.cos(k * 2.39996323) * d; spiral[2 * k + 1] = Math.sin(k * 2.39996323) * d; }
  const taken = crowd(); const reached = new Map(); const moved = [];
  for (const p of list) {
    // Words that start together carry on from about where the last one found room.
    const start = [Math.round(p.to[0] / 5), Math.round(p.to[1] / 5), Math.round(p.r * 2)].join();
    for (let k = reached.get(start) ?? 0; ; k++) {
      if (k >= spiral.length / 2) throw new Error(`no room on the map for ${words[p.i].id}`);
      const x = p.to[0] + spiral[2 * k]; const y = p.to[1] + spiral[2 * k + 1]; const r = Math.sqrt(x * x + y * y);
      if (r > EDGE - 3 || !open[cell(x, y)] || (r < 240 && kept(x, y, p.r)) || !taken.free(x, y, p.r)) continue;
      p.x = x; p.y = y; reached.set(start, Math.max(0, k - 40)); moved.push(Math.hypot(x - p.to[0], y - p.to[1])); break;
    }
    taken.add(p); close(p); xy[p.i] = [p.x, p.y];
  }
  moved.sort((a, b) => a - b);

  return {
    verseXY, wordXY: xy.flat(), bookAngles,
    map: {
      sections, names: captions(list.filter((p) => !p.central).map((p) => xy[p.i])), coast: coastlines(landAt), grid: graticule(),
    },
    report: `${list.filter((p) => p.central).length} words round Jerusalem, ${list.filter((p) => !p.central).length} elsewhere; half within ${Math.round(moved[moved.length >> 1])} units of their place, the furthest ${Math.round(moved.at(-1))}`,
  };
}
