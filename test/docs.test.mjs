// Checks the documentation pages: every link leads somewhere, and scripts are marked.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { LANGS, PAGES, address, page, render, slug } from '../scripts/lib/docs.mjs';

const all = LANGS.flatMap((lang) => PAGES.map(([name]) => [name, lang]));
const pages = new Map(all.map(([name, lang]) => [`/docs/${address(lang, name)}`, page(name, lang)]));
test('every link in the documentation leads to a page and a heading that exist', () => {
  assert.equal(pages.size, 2 * PAGES.length);
  for (const [url, html] of pages) for (const [, href] of html.matchAll(/<a [^>]*href="([^"]+)"/g)) {
    if (/^https:/.test(href)) continue;
    const to = new URL(href, `http://x${url}`); if (to.pathname === '/') continue;
    assert.ok(pages.has(to.pathname), `${url} → ${href}`);
    if (to.hash) assert.ok(pages.get(to.pathname).includes(`id="${decodeURIComponent(to.hash.slice(1))}"`), `${url} → ${href}`);
  }
});
test('the two languages have the same headings, tables, code and figures', () => {
  for (const [name] of PAGES) {
    const [en, ja] = LANGS.map((lang) => render(name, lang)); const both = (f, what) => assert.deepEqual(f(ja), f(en), `${name}: ${what}`);
    both((r) => r.headings.map((h) => h.depth), 'headings');
    for (const tag of ['tr', 'td', 'ol', 'ul', 'li']) both((r) => r.html.split(`<${tag}`).length, tag);
    both((r) => r.html.match(/<pre>[\s\S]*?<\/pre>/g), 'code samples'); both((r) => (r.html.match(/https:[^"]+/g) ?? []).sort(), 'outside links');
    both((r) => (r.html.replace(/<[^>]+>/g, ' ').match(/\d[\d,]*(?:\.\d+)?%|\d,\d{3}|\b\d{3,}\b/g) ?? []).sort(), 'figures');
  }
});
test('every Japanese page says at the top that it is a draft, and leads to the English one', () => {
  for (const [name] of PAGES) {
    assert.match(render(name, 'ja').html, new RegExp(`^<h1>[^\\n]+</h1>\\n<blockquote>[\\s\\S]{0,40}翻訳について[\\s\\S]*下書き[\\s\\S]*英語版</a>`), name);
    assert.ok(readFileSync(new URL(`../docs/ja/${name}.md`, import.meta.url), 'utf8').includes(`(../${name}.md)`), name);
  }
});
test('emphasis is never left as asterisks', () => { for (const [name, lang] of all) assert.doesNotMatch(render(name, lang).html.replace(/<(pre|code)>[\s\S]*?<\/\1>/g, ''), /\*\*/, `${lang} ${name}`); });
test('each page has one title and no heading address twice', () => {
  for (const [name, lang] of all) {
    const { headings } = render(name, lang); assert.equal(headings.filter((h) => h.depth === 1).length, 1, name);
    const ids = headings.map((h) => h.id); assert.equal(new Set(ids).size, ids.length, name);
  }
  assert.equal(slug('An example: gold and silver'), 'an-example-gold-and-silver');
});
test('Hebrew, Greek and Japanese are marked as such, and code samples are left alone', () => {
  const { html } = render('japanese-meanings');
  assert.match(html, /<bdi lang="he">זָהָב<\/bdi>/); assert.match(html, /<span lang="grc">πνεῦμα<\/span>/); assert.match(html, /<span lang="ja">口語訳<\/span>/);
  assert.doesNotMatch(/<pre>[\s\S]*?<\/pre>/.exec(html)[0], /lang=/);
});
test('every data file has its terms stated, and the Japanese ones carry theirs', () => {
  const folder = new URL('../data/', import.meta.url); const terms = readFileSync(new URL('LICENSE.md', folder), 'utf8');
  for (const f of readdirSync(folder, { withFileTypes: true })) {
    if (!f.isFile() || f.name === 'LICENSE.md') continue;
    assert.ok(terms.includes(`\`${f.name}\``), f.name);
    if (/^ja-.*\.tsv$/.test(f.name)) assert.match(readFileSync(new URL(f.name, folder), 'utf8').slice(0, 900), /^# Licence: CC BY 4\.0.*STEPBible\.org/m, f.name);
  }
  for (const part of ['Tyndale House Cambridge', 'https://github.com/STEPBible/STEPBible-Data', 'https://creativecommons.org/licenses/by/4.0/']) assert.ok(terms.includes(part), part);
});
