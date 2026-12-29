// Where every node sits. The Bible runs clockwise round a ring from Genesis (top):
// each chapter is a spoke, its verses stepping outwards. Words sit inside the ring, beside
// the passages that use them: the wider a word's use, the nearer it is to the centre.
import { forceCollide, forceSimulation, forceX, forceY } from 'd3-force';
import { NT_START } from './books.mjs';

export const RADIUS = 1000;
const TAU = Math.PI * 2;
const GAP = 0.05; // radians between the testaments
const OT_SHARE = 0.68;

export function wordRadius(verses) { return 1.7 + 1.05 * Math.log(1 + verses) ** 1.15; }

export function layout(grid, words) {
  // Chapters → angles.
  const chapters = [];
  grid.forEach((counts, b) => counts.forEach((n, c) => chapters.push({ b, c, n })));
  const otCount = chapters.filter((ch) => ch.b < NT_START).length;
  const otArc = (TAU - 2 * GAP) * OT_SHARE;
  const ntArc = (TAU - 2 * GAP) * (1 - OT_SHARE);
  const sectors = [
    { from: -TAU / 4 + GAP / 2, arc: otArc, first: 0, count: otCount },
    { from: -TAU / 4 + GAP * 1.5 + otArc, arc: ntArc, first: otCount, count: chapters.length - otCount },
  ];
  const angle = chapters.map((_, i) => {
    const s = sectors[i < otCount ? 0 : 1];
    return s.from + (s.arc * (i - s.first + 0.5)) / s.count;
  });

  const verseXY = []; const verseChapter = [];
  chapters.forEach((ch, i) => {
    for (let v = 0; v < ch.n; v++) {
      // Psalm 119 has 176 verses; past 60 the steps shorten so one spoke does not set the scale.
      const r = RADIUS + 14 + 4.4 * Math.min(v, 60) + 2.4 * Math.max(0, v - 60);
      verseXY.push(Math.cos(angle[i]) * r, Math.sin(angle[i]) * r);
      verseChapter.push(i);
    }
  });

  const nodes = words.map((w) => {
    const s = sectors[w.greek ? 1 : 0];
    const at = w.verses.map((v) => (verseChapter[v] - s.first + 0.5) / s.count);
    const mean = at.reduce((a, b) => a + b, 0) / at.length;
    const sd = Math.sqrt(at.reduce((a, b) => a + (b - mean) ** 2, 0) / at.length);
    const spread = Math.min(1, sd / 0.3); // 0.29 is a perfectly even spread
    const reach = Math.min(1, Math.log(at.length) / Math.log(w.greek ? 900 : 2500));
    const r = RADIUS * (0.95 - 0.5 * spread - 0.33 * reach * spread);
    const theta = s.from + s.arc * mean;
    const x = Math.cos(theta) * r; const y = Math.sin(theta) * r;
    return { x, y, ax: x, ay: y, r: wordRadius(at.length), s };
  });

  const inside = () => {
    for (const n of nodes) {
      const d = Math.hypot(n.x, n.y); const max = RADIUS - 8 - n.r;
      if (d > max) { n.x *= max / d; n.y *= max / d; }
      // Keep each language on its own side of the borders between the testaments.
      const r = Math.min(d, max);
      const pad = Math.min(0.5, (n.r + 10) / Math.max(r, 1));
      let t = (Math.atan2(n.y, n.x) - n.s.from) % TAU;
      if (t < 0) t += TAU;
      if (t < pad || t > n.s.arc - pad) {
        const nearStart = t < pad || t > n.s.arc + (TAU - n.s.arc) / 2;
        const a = n.s.from + (nearStart ? pad : n.s.arc - pad);
        n.x = Math.cos(a) * r; n.y = Math.sin(a) * r;
      }
    }
  };
  forceSimulation(nodes)
    .force('x', forceX((n) => n.ax).strength(0.06))
    .force('y', forceY((n) => n.ay).strength(0.06))
    .force('collide', forceCollide((n) => n.r + 1.5).strength(0.9).iterations(2))
    .force('inside', inside)
    .stop().tick(260);
  inside();

  const books = [];
  chapters.forEach((ch, i) => { (books[ch.b] ??= []).push(angle[i]); });
  return {
    verseXY,
    wordXY: nodes.flatMap((n) => [n.x, n.y]),
    bookAngles: books.map((a) => [a[0], a.at(-1)]),
  };
}
