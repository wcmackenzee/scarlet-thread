// Checks how strongly each book's threads to its places show while nothing is chosen.
import test from 'node:test';
import assert from 'node:assert/strict';
import { resting } from '../src/ambient.ts';
import { read, readBuilt } from '../scripts/lib/built.mjs';
import { readFileSync } from 'node:fs';

const { words, versesOf } = readBuilt(); const books = read('books.json'); const W = words.id.length;
const bin = readFileSync(new URL('../public/data/graph.bin', import.meta.url));
const { threads, bundles } = resting({
  wordCount: W, versesOf: (w) => versesOf[w], role: (w) => +words.role[w], books, map: read('map.json'),
  xy: Float32Array.from({ length: 2 * W }, (_, i) => bin.readInt16LE(16 + 4 * W + 2 * i) / 16),
  verseBook: books.flatMap((b, i) => Array(b.chapters.reduce((x, y) => x + y, 0)).fill(i)),
});
const bundle = (book, place) => bundles.find((b) => books[b.book].id === book && b.place === place);
const shown = (b) => b.density * b.weight;

test('Daniel still stands out, but no longer several times over', () => {
  const daniel = bundle('Dan', 'Babylon');
  for (const [book, place] of [['Esth', 'Susa'], ['1Cor', 'Corinth'], ['Rom', 'Rome'], ['Col', 'Ephesus']]) {
    const other = bundle(book, place); const ratio = shown(daniel) / shown(other);
    assert.ok(other.weight > 1 && ratio > 1 && ratio < 2, `${book} ${ratio.toFixed(2)}`); assert.ok(daniel.density / other.density > 2, book);
  }
  assert.ok(daniel.weight > 0.25 && daniel.weight < 1);
});
test('only a book’s own places are changed, and stronger ties stay stronger', () => {
  const changed = bundles.filter((b) => b.weight !== 1); assert.ok(changed.length > 20 && changed.length < 100, `${changed.length}`);
  for (const b of changed) assert.ok(b.share >= 0.08 && b.times >= 3 && b.weight <= 4);
  const order = changed.sort((a, b) => a.density - b.density).map(shown);
  order.forEach((x, i) => assert.ok(!i || x >= order[i - 1] - 1e-9));
});
test('threads are left out only where a bundle is weakened', () => {
  const lost = bundles.reduce((n, b) => n + b.threads, 0) - threads.length;
  const expected = bundles.reduce((n, b) => n + b.threads * Math.max(0, 1 - b.weight), 0);
  assert.ok(Math.abs(lost - expected) < bundles.length, `${lost} ${expected}`); assert.ok(threads.every((t) => t.weight >= 1));
});
