// The map inside the ring: the Bible's world seen from above Jerusalem, on a globe whose edges
// curve away. Distances shrink outwards, so Israel is larger than life and Spain and India still fit.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { JERUSALEM } from './places.mjs';

export const EDGE = 940;
const RAD = Math.PI / 180;
const LON = JERUSALEM[0] * RAD; const LAT = JERUSALEM[1] * RAD;

// How far the map reaches, in degrees: furthest west, to Spain, and east, to India.
const [NORTH, SOUTH, WEST, EAST] = [27, 27, 37, 32].map((d) => d * RAD);
export const reach = (bearing) => {
  const x = Math.sin(bearing); const y = Math.cos(bearing); return 1 / Math.hypot(x / (x < 0 ? WEST : EAST), y / (y < 0 ? SOUTH : NORTH));
};
// Distances shrink outwards about as the square root does: enough to give Israel room, and little
// enough that the coasts keep their shapes.
const POWER = 0.5; const SOFT = 0.3 * RAD; // SOFT keeps the very centre from being stretched without limit
const curve = (c) => (c + SOFT) ** POWER - SOFT ** POWER;
/** An angle from Jerusalem along the earth, and a bearing → a point on the map. */
export function toMap(distance, bearing) {
  const r = (EDGE * curve(distance)) / curve(reach(bearing));
  return [r * Math.sin(bearing), -r * Math.cos(bearing)];
}
export function project(lon, lat) {
  const l = lon * RAD - LON; const p = lat * RAD;
  const c = Math.acos(Math.min(1, Math.sin(LAT) * Math.sin(p) + Math.cos(LAT) * Math.cos(p) * Math.cos(l)));
  const bearing = Math.atan2(Math.cos(p) * Math.sin(l), Math.cos(LAT) * Math.sin(p) - Math.sin(LAT) * Math.cos(p) * Math.cos(l));
  return c <= reach(bearing) ? toMap(c, bearing) : null;
}
function unproject(x, y) {
  const r = Math.hypot(x, y); if (r > EDGE) return null;
  const bearing = Math.atan2(x, -y); const c = ((r / EDGE) * curve(reach(bearing)) + SOFT ** POWER) ** (1 / POWER) - SOFT;
  const p = Math.asin(Math.sin(LAT) * Math.cos(c) + Math.cos(LAT) * Math.sin(c) * Math.cos(bearing));
  const l = LON + Math.atan2(Math.sin(bearing) * Math.sin(c) * Math.cos(LAT), Math.cos(c) - Math.sin(LAT) * Math.sin(p));
  return [l / RAD, p / RAD];
}

/** Land and water over part of the earth, as a grid of cells: a function giving 1, 0, or -1 off the grid. */
function chart(shapes, x0, y0, step, nx, ny) {
  const cells = new Uint8Array(nx * ny); const x1 = x0 + nx * step; const y1 = y0 + ny * step;
  for (const { polygons, land } of shapes) for (const polygon of polygons) {
    let south = 90; let north = -90; let west = 200; let east = -200;
    for (const [x, y] of polygon[0]) { south = Math.min(south, y); north = Math.max(north, y); west = Math.min(west, x); east = Math.max(east, x); }
    if (east < x0 || west > x1 || north < y0 || south > y1 || (!land && north - south < 0.15)) continue; // small lakes are left out
    const cuts = Array.from({ length: ny }, () => []);
    for (const ring of polygon) for (let i = 1; i < ring.length; i++) {
      const [ax, ay] = ring[i - 1]; const [bx, by] = ring[i]; if (ay === by) continue;
      const low = Math.min(ay, by); const high = Math.max(ay, by);
      for (let j = Math.max(0, Math.ceil((low - y0 - 1e-7) / step)); j < ny; j++) {
        const y = y0 + j * step + 1e-7; if (y >= high) break;
        if (y >= low) cuts[j].push(ax + ((y - ay) / (by - ay)) * (bx - ax));
      }
    }
    cuts.forEach((xs, j) => {
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2) {
        for (let k = Math.max(0, Math.ceil((xs[i] - x0) / step)); k <= Math.min(nx - 1, (xs[i + 1] - x0) / step); k++) cells[j * nx + k] = +land;
      }
    });
  }
  return (lon, lat) => {
    const i = Math.round((lon - x0) / step); const j = Math.round((lat - y0) / step);
    return i < 0 || j < 0 || i >= nx || j >= ny ? -1 : cells[j * nx + i];
  };
}

/** Reads the coasts; gives a function telling whether a point of the map is on land. */
export function readLand(raw) {
  const shapes = [['land', true], ['lakes', false]].flatMap(([file, land]) => JSON.parse(readFileSync(join(raw, `${file}.geojson`), 'utf8')).features
    .map(({ geometry: g }) => ({ land, polygons: g.type === 'Polygon' ? [g.coordinates] : g.coordinates })));
  const wide = chart(shapes, -40, -8, 0.05, 2700, 1560); const close = chart(shapes, 32, 28.5, 0.005, 1300, 1300); // finer round Israel
  return (x, y) => {
    const spot = unproject(x, y); if (!spot) return 0;
    const fine = close(...spot); return fine >= 0 ? fine : Math.max(0, wide(...spot));
  };
}

const tenth = (v) => Math.round(v * 10) / 10;

/** Evens out the steps the tracing leaves: each point moves a little towards its neighbours. */
function soften(loop) {
  const n = loop.length - 2; if (n < 40) return loop; // small islands would shrink
  const out = Array.from({ length: n }, (_, i) => tenth((loop[(i + n - 2) % n] + 2 * loop[i] + loop[(i + 2) % n]) / 4));
  return [...out, out[0], out[1]];
}

/** Outlines of what `isIn` gives 1 for, as closed loops [x, y, x, y, …], traced along a fine grid. `box`: the part of the map to look at. */
export function outlines(isIn, [left, top, right, bottom] = [-EDGE, -EDGE, EDGE, EDGE]) {
  const step = 2; const level = 0.3; // low, so that islands a step or two wide are still drawn
  const x0 = left - step; const y0 = top - step; const n = Math.ceil(Math.max(right - left, bottom - top) / step) + 3; const land = new Float32Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    let sum = 0; for (const dx of [-1, 0, 1]) for (const dy of [-1, 0, 1]) sum += isIn(x0 + i * step + dx, y0 + j * step + dy);
    land[j * n + i] = sum / 9;
  }
  const cross = ([i, j], [k, l]) => {
    const p = land[j * n + i]; const t = (level - p) / (land[l * n + k] - p);
    return [tenth(x0 + (i + (k - i) * t) * step), tenth(y0 + (j + (l - j) * t) * step)];
  };
  const pieces = [];
  for (let j = 0; j + 1 < n; j++) for (let i = 0; i + 1 < n; i++) {
    const corners = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]]; const on = corners.map(([x, y]) => land[y * n + x] > level); const cuts = [];
    for (let e = 0; e < 4; e++) if (on[e] !== on[(e + 1) % 4]) cuts.push(cross(corners[e], corners[(e + 1) % 4]));
    for (let e = 0; e + 1 < cuts.length; e += 2) pieces.push([cuts[e], cuts[e + 1]]);
  }
  // Join the pieces end to end.
  const ends = new Map(); const add = (k, v) => { const at = ends.get(k); if (at) at.push(v); else ends.set(k, [v]); };
  pieces.forEach((piece, i) => piece.forEach((p, e) => add(p.join(), [i, e])));
  const used = new Set(); const loops = [];
  pieces.forEach((_, first) => {
    if (used.has(first)) return;
    const loop = []; let next = [first, 0];
    while (next) {
      const [i, e] = next; used.add(i); loop.push(...pieces[i][e]); const far = pieces[i][1 - e];
      next = ends.get(far.join()).find(([k]) => !used.has(k)); if (!next) loop.push(...far);
    }
    loops.push(soften(loop));
  });
  return loops;
}

/** Lines of longitude and latitude, ten degrees apart. */
export function graticule() {
  const lines = [];
  const trace = (spots) => {
    let line = []; const end = () => { if (line.length > 2) lines.push(line); line = []; };
    for (const [lon, lat] of spots) { const p = project(lon, lat); if (p) line.push(...p.map(tenth)); else end(); }
    end();
  };
  for (let lon = -20; lon <= 100; lon += 10) trace(Array.from({ length: 161 }, (_, i) => [lon, -10 + i * 0.55]));
  for (let lat = -10; lat <= 80; lat += 10) trace(Array.from({ length: 281 }, (_, i) => [-40 + i * 0.6, lat]));
  return lines;
}

// Names written on the map. Rank 2 is Jerusalem, 1 a land, 0 a town or district.
const NAMES = [
  { en: 'Jerusalem', ja: 'エルサレム', at: [35.235, 31.778], rank: 2 },
  { en: 'Rome', ja: 'ローマ', at: [12.5, 41.9], rank: 1 }, { en: 'Macedonia', ja: 'マケドニヤ', at: [22.9, 40.9], rank: 1 },
  { en: 'Galatia', ja: 'ガラテヤ', at: [32.5, 39.2], rank: 1 }, { en: 'Egypt', ja: 'エジプト', at: [31.2, 29.6], rank: 1 },
  { en: 'Sinai', ja: 'シナイ', at: [34, 28.5], rank: 1 }, { en: 'Cush', ja: 'クシ', at: [33.8, 17.5], rank: 1 },
  { en: 'Sheba', ja: 'シバ', at: [44.2, 15.5], rank: 1 }, { en: 'Assyria', ja: 'アッスリヤ', at: [43.2, 36.4], rank: 1 },
  { en: 'Babylon', ja: 'バビロン', at: [44.4, 32.5], rank: 1 }, { en: 'Persia', ja: 'ペルシャ', at: [50, 34.8], rank: 1 },
  { en: 'Spain', ja: 'スペイン', at: [-5, 39], rank: 1 }, { en: 'India', ja: 'インド', at: [67, 25.5], rank: 1 },
  { en: 'Corinth', ja: 'コリント', at: [22.9, 37.9], rank: 0 }, { en: 'Ephesus', ja: 'エペソ', at: [27.3, 37.9], rank: 0 },
  { en: 'Crete', ja: 'クレテ', at: [24.9, 35.2], rank: 0 }, { en: 'Susa', ja: 'スサ', at: [48.3, 32.2], rank: 0 },
  { en: 'Ararat', ja: 'アララテ', at: [44.3, 39.7], rank: 0 }, { en: 'Damascus', ja: 'ダマスコ', at: [36.3, 33.5], rank: 0 },
  { en: 'Galilee', ja: 'ガリラヤ', at: [35.5, 32.95], rank: 0 }, { en: 'Samaria', ja: 'サマリヤ', at: [35.2, 32.28], rank: 0 },
  { en: 'Edom', ja: 'エドム', at: [35.6, 30.7], rank: 0 }, { en: 'Moab', ja: 'モアブ', at: [35.75, 31.35], rank: 0 },
  { en: 'Tyre', ja: 'ツロ', at: [35.2, 33.27], rank: 0 }, { en: 'Gaza', ja: 'ガザ', at: [34.45, 31.5], rank: 0 },
];
/** `clusters`: the dots of each, as [x, y]. The name of a place with a cluster is written below it or, failing that, above. */
export function captions(clusters) {
  return NAMES.map(({ en, ja, at, rank }) => {
    let [x, y] = project(...at); let above;
    const cluster = clusters.find((c) => c.dots.some((p) => Math.hypot(p[0] - x, p[1] - y) < 14));
    if (cluster) { const near = cluster.dots.filter((p) => Math.abs(p[0] - x) < 30).map((p) => p[1]); y = Math.max(...near) + 24; above = Math.round(Math.min(...near) - 24); }
    return { en, ja, rank, x: Math.round(x), y: Math.round(y), above };
  });
}
