// How large each word's dot is. The layout (scripts/lib/layout.mjs) and the renderer share this,
// so that dots set side by side are drawn side by side.

/** What a word does on the map: 0 an ordinary word, 1 a grammar word, 2 one of the names at the centre. */
export type Role = 0 | 1 | 2;

export function wordRadius(verses: number, role: Role = 0): number {
  if (role === 2) return 24;
  const r = 1.7 + 1.05 * Math.log(1 + verses) ** 1.15;
  return role === 1 ? 1.4 + r * 0.3 : r * 0.4;
}
