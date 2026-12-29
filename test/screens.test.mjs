// The layout for phones and tablets is decided in two places, the styles and the script, which must agree.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const css = read('src/style.css');
test('the styles and the script turn the panel into a sheet on the same screens', () => {
  const query = /SHEET = '([^']+)'/.exec(read('src/sheet.ts'))[1];
  const block = css.split(`@media ${query} {`)[1]; assert.ok(block, query);
  assert.match(block.split('\n}')[0], /#panel \{[^}]*height: var\(--sheet\)/);
});
test('controls are large enough for a finger, and fields do not make an iPhone zoom in', () => {
  const touch = css.split('@media (pointer: coarse) {')[1].split('\n}')[0];
  assert.match(touch, /\.icon \{ width: 44px; height: 44px; \}/); assert.match(touch, /\.search input, #bar select, \.row select \{ font-size: 16px; \}/);
});
