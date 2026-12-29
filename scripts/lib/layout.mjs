// Where every node sits. The Bible runs clockwise round a ring from Genesis (top): each chapter
// is a spoke, its verses stepping outwards, with gaps between the parts of the Bible. Inside the
// ring lies a map (globe.mjs) with Jerusalem at its centre and the names of God round it. Each
// word stands as near as there is room to where it is used (places.mjs), those of Jerusalem at
// the centre; common words used everywhere lie loosely round Israel, and rarer ones that belong nowhere in particular are scattered
// over the lands, towards their books. Grammar words keep to a band between the map and the ring.
import { wordRadius } from '../../src/size.ts';
import { NT_START, SECTIONS } from './books.mjs';
import { EDGE, captions, outlines, graticule, reach, readLand, toMap } from './globe.mjs';
import { LEADING } from './places.mjs';

const RADIUS = 1000;
const TAU = Math.PI * 2;
const TOP = -TAU / 4;
const GAP = 0.07; // radians between the testaments
const SECTION_GAP = 0.028;
const OT_SHARE = 0.68;
const BAND = [958, 990];
const NAMES_AT = 138;
const GAP_BETWEEN = 0.5; // least space between two dots
const LOOSE = 60; // words used in fewer verses than this, and at no place in particular, are scattered over the lands
const RARE = 3; // words used in fewer verses than this stand in Israel only if they name a place there
const ROOM = [1, 9]; // the space round the weightiest word of Israel, and round the lightest
const FEW = 5; // words used in fewer verses than this stand at a place in Israel only if their own verses tell of it
const USED = 20; // from this many verses, a word of Israel chooses its spot ahead of the rarer ones
const TIED = 0.6; // and with this much of its use at one place outside Jerusalem, a rarer word chooses next
const KNOWN = 0.4; // how much of a word's use must be known to be at a place in Israel for it to belong there
const FAR = 300; // km from Jerusalem beyond which words form clusters of their own
const JOIN = 11; const LEAST = 14; // the widest gap within a cluster, and the fewest words in one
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
function crowd(SIDE = 20) {
  const cells = new Map(); // SIDE is wider than any two dots and their gap
  const key = (x, y) => Math.floor(x / SIDE) * 4096 + Math.floor(y / SIDE);
  return {
    free(x, y, r) {
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const p of cells.get(key(x + i * SIDE, y + j * SIDE)) ?? []) {
        if ((p.x - x) ** 2 + (p.y - y) ** 2 < (p.r + r + GAP_BETWEEN) ** 2) return false;
      }
      return true;
    },
    /** The dots reached from this one in steps no wider than `gap`. */
    spread(from, gap, ok) {
      const seen = new Set([from]); const all = [from];
      for (const p of all) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const q of cells.get(key(p.x + i * SIDE, p.y + j * SIDE)) ?? []) {
        if (!seen.has(q) && ok(q) && Math.hypot(p.x - q.x, p.y - q.y) - p.r - q.r < gap) { seen.add(q); all.push(q); }
      }
      return all;
    },
    add(p) { const k = key(p.x, p.y); const at = cells.get(k); if (at) at.push(p); else cells.set(k, [p]); },
  };
}

/** A fixed number from 0 to 1 for each whole number, so that every build gives the same map. */
const toss = (i) => (Math.imul(i + 1, 2654435761) >>> 0) / 4294967296;

/** Like toss(), but without its regular steps, which would show as a pattern among the scattered words. */
function chance(i) {
  let h = Math.imul(i + 1, 0x9e3779b1); h = Math.imul(h ^ (h >>> 16), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** The outline round a cluster of dots. */
function around(dots) {
  const STEP = 2; const on = new Set(); const key = (i, j) => i * 8192 + j;
  for (const p of dots) {
    const d = p.r + 7;
    for (let i = Math.floor((p.x - d) / STEP); i <= (p.x + d) / STEP; i++) for (let j = Math.floor((p.y - d) / STEP); j <= (p.y + d) / STEP; j++) if (Math.hypot(i * STEP - p.x, j * STEP - p.y) < d) on.add(key(i, j));
  }
  const xs = dots.map((p) => p.x); const ys = dots.map((p) => p.y); const MARGIN = 20;
  const box = [Math.min(...xs) - MARGIN, Math.min(...ys) - MARGIN, Math.max(...xs) + MARGIN, Math.max(...ys) + MARGIN];
  return outlines((x, y) => +on.has(key(Math.round(x / STEP), Math.round(y / STEP))), box).filter((l) => l.length > 60); // without the gaps inside
}

/**
 * Which spot each word takes: a list of numbers of spots. The words start in the order of their
 * homes round the ring, and then two change places wherever that brings them nearer home, all
 * told. `pull`: how much a word's distance counts.
 */
function nearest(words, spots) {
  const turn = (x, y) => (Math.atan2(y, x) - TOP + 2 * TAU) % TAU;
  const sorted = (list, by) => list.map((_, k) => k).sort((a, b) => by(list[a]) - by(list[b]));
  const at = []; const round = sorted(spots, (s) => turn(s.x, s.y)); sorted(words, (w) => turn(...w.home)).forEach((w, k) => { at[w] = round[k]; });
  const cost = (w, s) => words[w].pull * Math.hypot(words[w].home[0] - spots[s].x, words[w].home[1] - spots[s].y);
  for (let k = 0, idle = 0; k < 6e6 && idle < 4e5; k++, idle++) {
    const a = Math.floor(chance(2 * k) * words.length); const b = Math.floor(chance(2 * k + 1) * words.length);
    if (cost(a, at[b]) + cost(b, at[a]) < cost(a, at[a]) + cost(b, at[b]) - 1e-9) { [at[a], at[b]] = [at[b], at[a]]; idle = 0; }
  }
  return at;
}

/** Words with dots of one size change places, two at a time, wherever that brings them nearer to where they belong, all told. */
function trade(dots) {
  const off = (p, q) => Math.hypot(p.to[0] - q.x, p.to[1] - q.y);
  for (let k = 0, idle = 0; k < 4e6 && idle < 60 * dots.length + dots.length ** 2 / 2; k++, idle++) {
    const p = dots[Math.floor(chance(2 * k) * dots.length)]; const q = dots[Math.floor(chance(2 * k + 1) * dots.length)];
    if (off(p, q) + off(q, p) < off(p, p) + off(q, q) - 1e-6) { [p.i, p.to, q.i, q.to] = [q.i, q.to, p.i, p.to]; idle = 0; }
  }
}

/**
 * Words that belong to no place in particular lie thinly over the lands, each towards the book it is
 * found in most (`homeOf`), and the rarer the more so:
 * Greek ones over Europe, Anatolia and the coast west of Egypt, Hebrew ones over the rest. Near the
 * border between the two they mix: those that cross it are tied most closely to the other language.
 */
function scatter(loose, words, taken, open, homeOf) {
  // How far inside the Greek lands a spot is, in degrees of its bearing from Jerusalem; below 0, outside.
  // They lie to the north-west, up to 66 degrees either side of a bearing of 320.
  const inside = (x, y) => 66 - Math.abs((((Math.atan2(x, -y) / TAU) * 360 + 220) % 360) - 180);
  const tries = [];
  for (let k = 0; ; k++) {
    const d = 2.2 * Math.sqrt(k); if (d > EDGE - 10) break;
    const a = k * 2.39996323; const x = Math.cos(a) * d + 5 * (chance(k) - 0.5); const y = Math.sin(a) * d + 5 * (chance(k + 1e6) - 0.5);
    if (open(x, y) && taken.free(x, y, 8)) tries.push({ x, y, d, r: 0 });
  }
  const settle = (size) => { // the spots there are at this spacing, which widens outwards
    const seen = crowd(64); return tries.filter((s) => { const ok = seen.free(s.x, s.y, size * (0.34 + (s.d / EDGE) ** 1.1) - GAP_BETWEEN); if (ok) seen.add(s); return ok; });
  };
  let low = 1; let high = 60; let spots = [];
  for (let t = 0; t < 14; t++) { const size = (low + high) / 2; const found = settle(size); if (found.length >= loose.length) { spots = found; low = size; } else high = size; }
  if (!spots.length) throw new Error('no room for the words that belong to no place');
  // The spots furthest inside the Greek lands go to the Greek words, with some chance near the border.
  spots = spots.slice(0, loose.length).map((s, k) => { const c = 0.001 + 0.998 * chance(k + 2e6); const at = inside(s.x, s.y); return { ...s, at, g: at + 9 * Math.log(c / (1 - c)) }; });
  const greek = loose.filter((p) => words[p.i].greek).length; const line = spots.map((s) => s.g).sort((a, b) => b - a)[greek - 1];
  return [true, false].flatMap((language) => {
    const over = (s) => (language ? line - s.at : s.at - line); // how far into the other language's lands
    const byTie = (a, b) => words[b.i].linked - words[a.i].linked || b.n - a.n || toss(a.i) - toss(b.i);
    const mine = loose.filter((p) => words[p.i].greek === language).sort(byTie);
    const theirs = spots.filter((s) => s.g >= line === language).sort((a, b) => over(b) - over(a));
    // The words tied most closely to the other language go furthest over the border and nearest to
    // it, a part at a time; the rest fill the lands behind. Within a part, each lies towards its book.
    const tied = mine.filter((p) => words[p.i].linked).length; const out = [];
    for (let from = 0; from < mine.length;) {
      const to = from < tied ? Math.min(tied, from + 100) : mine.length;
      const part = mine.slice(from, to); const here = theirs.slice(from, to);
      nearest(part.map((p) => ({ home: homeOf(p.i), pull: 1 / Math.sqrt(p.n) })), here).forEach((k, n) => out.push([part[n], here[k].x, here[k].y]));
      from = to;
    }
    return out;
  });
}

/**
 * `words`: { id, greek, role, verses, linked } — `linked`: how closely it is tied to the other language, 0 for not at all.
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

  // The rest. Those that belong to Jerusalem stand there, the well-used ones Greek towards the north, Hebrew the south. The
  // more a word has to do with the other language, the further it may lean across, so that the two mix.
  const seat = (i) => {
    const w = words[i]; const lean = toss(i); const pull = w.linked ? 1 : 0.35; const x = 40 * (toss(i + 50021) - 0.5);
    return w.greek ? [x, -65 + pull * 105 * lean ** 2] : [x, 50 - pull * 130 * lean ** 3];
  };
  // Words used everywhere lie loosely round Israel, the most used nearest: Greek towards Anatolia, Hebrew towards Arabia.
  // Nearer still lie those used up and down Israel.
  const ringed = (i, d) => { const a = ((words[i].greek ? 10 : 115) + 85 * (chance(i) + chance(i + 3e6) - 1)) / 360 * TAU; return [Math.sin(a) * d, -Math.cos(a) * d]; };
  const round = (i) => ringed(i, 290 - 130 * Math.min(1, Math.log(words[i].verses.length / LOOSE) / 3) + 50 * (chance(i + 4e6) - 0.5));
  const fringe = (i) => ringed(i, 200 + 80 * chance(i + 4e6));
  const list = words.flatMap((w, i) => {
    if (w.role) return [];
    const n = w.verses.length; const { at, place, share, sure, leads, told } = uses[i]; const known = told >= KNOWN; const km = Math.hypot(...at);
    // A word is used everywhere unless one place away from Israel clearly leads, as Sinai does for Moses.
    const away = km >= FAR && leads >= LEADING;
    const everywhere = !place && !away && ((n >= 12 && share < 0.4) || (n >= 100 && share < 0.65));
    const central = everywhere || (km < 30 && !(place && km > 6));
    const bearing = Math.atan2(at[0], at[1]); const own = toMap(Math.min(km / 6371, reach(bearing) * 0.985), bearing);
    // Jerusalem lies midway between the other places, so a word must be known to be used there, not only about there.
    const jerusalem = central && !place && !everywhere && sure >= KNOWN && (known || n >= FEW);
    const about = central && !place && !everywhere && !jerusalem && known; // used up and down Israel
    const far = !central && km >= FAR; const loose = !place && !far && (n < RARE || (n < FEW && !known) || (central && !jerusalem && !about && n < LOOSE));
    // Places choose first, then the words of far places, then the well-used words of Israel, then those
    // tied to one place there, then its rarest place names, then the words used everywhere, then the rest of Israel's. Among each go first the most used and most local.
    const local = !place && !loose && !everywhere && !far && (jerusalem || !central);
    const tied = local && !central && n >= FEW && leads >= TIED;
    const weight = Math.log(n + 1) * (local ? leads : central ? 0.9 : 0.35 + 0.65 * share);
    const rank = (place && (far || n >= RARE) ? 1000 : far ? 700 : place ? 400 : local && n >= USED ? 500 : tied ? 450 : local || about ? 100 : 300) + weight;
    return [{ i, n, central, jerusalem, about, local, tied, loose, far, rank, r: wordRadius(n), to: jerusalem && n < USED ? [0, 0] : jerusalem || place ? (central ? seat(i).map((x) => x / 2) : own) : about ? fringe(i) : central ? round(i) : own }];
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
  // Room is kept for the dot of each name of God, and for Jerusalem's own mark. Their lettering is written over the words.
  const kept = (x, y, r) => Math.hypot(x, y) < 9 + r
    || seats.some(([a, b]) => Math.hypot(x - a, y - b) < 26 + r);
  // Steps of a spiral, each about as far from the next: the order in which spots are tried.
  const spiral = new Float64Array(400_000 * 2);
  for (let k = 0; k < spiral.length / 2; k++) { const d = 0.8 * Math.sqrt(k); spiral[2 * k] = Math.cos(k * 2.39996323) * d; spiral[2 * k + 1] = Math.sin(k * 2.39996323) * d; }
  // The words of Israel take more and more room, the lighter they are.
  for (const p of list) if (!p.far) p.room = ROOM[0];
  const near = list.filter((p) => p.rank < 700 && !p.loose); near.forEach((p, k) => { p.room = ROOM[0] + (ROOM[1] - ROOM[0]) * (k / near.length) ** 1.3; });
  const taken = crowd(); const reached = new Map(); const moved = [];
  for (const p of list) {
    if (p.loose) continue;
    // Words that start together carry on from about where the last one found room.
    const start = [Math.round(p.to[0] / 5), Math.round(p.to[1] / 5), Math.round(p.r * 2)].join();
    for (let k = reached.get(start) ?? 0; ; k++) {
      if (k >= spiral.length / 2) throw new Error(`no room on the map for ${words[p.i].id}`);
      const x = p.to[0] + spiral[2 * k]; const y = p.to[1] + spiral[2 * k + 1]; const r = Math.sqrt(x * x + y * y);
      if (r > EDGE - 3 || (!p.far && !land[cell(x, y)]) || (r < 240 && kept(x, y, p.r)) || !taken.free(x, y, p.r + (p.room ?? 0))) continue;
      p.x = x; p.y = y; reached.set(start, Math.max(0, k - 40)); moved.push(Math.hypot(x - p.to[0], y - p.to[1])); break;
    }
    taken.add(p); close(p); xy[p.i] = [p.x, p.y];
  }
  // Rarer words of Israel trade spots with others of the same size, those tied to one place only among themselves, until each lies as near its own place as it can.
  for (const same of Map.groupBy(list.filter((p) => p.local && p.n < USED), (p) => `${p.n} ${p.tied}`).values()) {
    trade(same); for (const p of same) xy[p.i] = [p.x, p.y];
  }
  const bookOf = grid.flatMap((counts, b) => counts.flatMap((n) => Array(n).fill(b)));
  const homeOf = (i) => { // on the ring, amid the word's verses in the book that has most of them
    const books = Map.groupBy(words[i].verses, (v) => bookOf[v]); const own = [...books.values()].reduce((a, b) => (b.length > a.length ? b : a));
    const a = own.reduce((sum, v) => sum + verseAngle[v], 0) / own.length; return [Math.cos(a) * RADIUS, Math.sin(a) * RADIUS];
  };
  scatter(list.filter((p) => p.loose), words, taken, (x, y) => open[cell(x, y)] && !kept(x, y, 5), homeOf).forEach(([p, x, y]) => { p.x = x; p.y = y; xy[p.i] = [x, y]; });
  moved.sort((a, b) => a - b);

  // Words used at places outside Israel that stand close together are a cluster, outlined on the map.
  const seen = new Set(); const clusters = [];
  for (const p of list) {
    if (!p.far || seen.has(p)) continue;
    const members = taken.spread(p, JOIN, (q) => q.far); members.forEach((q) => seen.add(q));
    if (members.length >= LEAST) clusters.push({ dots: members, greek: members.filter((q) => words[q.i].greek).length / members.length });
  }

  return {
    verseXY, wordXY: xy.flat(), bookAngles,
    map: {
      sections, names: captions(clusters.map((c) => ({ dots: c.dots.map((p) => [p.x, p.y]) }))), coast: outlines(landAt), grid: graticule(),
      clusters: clusters.map(({ dots, greek }) => ({ greek: Math.round(greek * 100) / 100, words: dots.length, loops: around(dots) })),
    },
    report: `${list.filter((p) => p.jerusalem && !p.loose).length} words at Jerusalem, ${list.filter((p) => p.about && !p.loose).length} up and down Israel, ${list.filter((p) => p.central && !p.loose && !p.jerusalem && !p.about).length} used everywhere, ${list.filter((p) => p.loose).length} scattered over the lands, ${list.filter((p) => !p.central && !p.loose).length} at other places they are used, ${clusters.length} clusters; half within ${Math.round(moved[moved.length >> 1])} units of their place, the furthest ${Math.round(moved.at(-1))}`,
  };
}
