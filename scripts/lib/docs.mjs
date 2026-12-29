// Turns docs/*.md and docs/ja/*.md into the documentation pages under /docs/ and /docs/ja/.
// Links between the files work both on GitHub and on the site.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Marked } from 'marked';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const REPO = 'https://github.com/wcmackenzee/scarlet-thread';
/** The pages in the order of the menu: file name, and its name in the menu. Each has a Japanese version. */
export const PAGES = [
  ['index', { en: 'Using Scarlet Thread', ja: '緋の糸の使い方' }],
  ['map-and-data', { en: 'The map and the data', ja: '地図とデータ' }],
  ['japanese-meanings', { en: 'Japanese meanings', ja: '日本語の訳語' }],
  ['checks', { en: 'What has been checked', ja: '確認したこと' }],
  ['sources', { en: 'Sources and rights', ja: '出典と権利' }],
];
export const LANGS = ['en', 'ja'];
const TEXT = {
  en: { site: 'Scarlet Thread', docs: 'Docs', open: 'Open the web', skip: 'Skip to the text', contents: 'Contents', menu: 'Documentation', here: 'On this page', near: 'Previous and next page', previous: 'Previous', next: 'Next', source: 'This page on GitHub', anchor: 'Link to this section' },
  ja: { site: '緋の糸', docs: '解説', open: '図を開く', skip: '本文へ移動', contents: '目次', menu: '解説の目次', here: 'このページの内容', near: '前後のページ', previous: '前のページ', next: '次のページ', source: 'このページをGitHubで見る', anchor: 'この見出しへのリンク' },
};

const escape = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const plain = (html) => html.replace(/<[^>]+>/g, '');
/** A heading's address, as GitHub makes it. */
export const slug = (text) => text.toLowerCase().replace(/&[a-z]+;|&#\d+;/g, '').replace(/[^\p{L}\p{N}\p{M}\s_-]/gu, '').trim().replace(/\s/g, '-');
const file = (lang, name) => `docs/${lang === 'en' ? '' : `${lang}/`}${name}.md`;
/** Where a page is, under /docs/. */
export const address = (lang, name) => `${lang === 'en' ? '' : `${lang}/`}${name === 'index' ? '' : `${name}/`}`;
/** The way from one page back up to /docs/. */
const upFrom = (lang, name) => '../'.repeat(address(lang, name).split('/').length - 1);

// Marks Hebrew, Greek and Japanese, so each gets its typeface and reading direction.
const SCRIPTS = [
  [/[\u0590-\u05ff]+(?:[ \u05be][\u0590-\u05ff]+)*/g, (s) => `<bdi lang="he">${s}</bdi>`],
  [/[\u0370-\u03ff\u1f00-\u1fff\u0300-\u036f]+(?: [\u0370-\u03ff\u1f00-\u1fff\u0300-\u036f]+)*/g, (s) => `<span lang="grc">${s}</span>`],
  [/[\u3000-\u30ff\u3400-\u9fff\uff00-\uffef]+/g, (s) => `<span lang="ja">${s}</span>`],
];
const markScripts = (html, lang) => html.replace(/<pre>[\s\S]*?<\/pre>|<[^>]+>|[^<]+/g, (part) => (part[0] === '<' ? part : SCRIPTS.slice(0, lang === 'ja' ? 2 : 3).reduce((s, [find, mark]) => s.replace(find, mark), part)));

/** One file → its title, its HTML and its headings. `up` leads from the page to /docs/. */
export function render(name, lang = 'en') {
  const headings = []; const used = new Map(); const up = upFrom(lang, name); const from = file(lang, name);
  const marked = new Marked({ gfm: true });
  marked.use({ renderer: {
    heading({ tokens, depth }) {
      const html = this.parser.parseInline(tokens); let id = slug(plain(html));
      const n = used.get(id) ?? 0; used.set(id, n + 1); if (n) id += `-${n}`;
      headings.push({ id, depth, html: plain(html) });
      return depth === 1 ? `<h1>${html}</h1>\n` : `<h${depth} id="${id}">${html}<a class="anchor" href="#${id}" aria-label="${TEXT[lang].anchor}">#</a></h${depth}>\n`;
    },
    link({ href, title, tokens }) {
      const page = /^(\.\.\/|ja\/)?([\w-]+)\.md(#.*)?$/.exec(href); const there = page?.[1] ? (page[1] === 'ja/' ? 'ja' : 'en') : lang;
      if (page ? !PAGES.some(([p]) => p === page[2]) : !/^(https?:|#)/.test(href)) throw new Error(`${from} links to ${href}, which the site does not have`);
      const to = page ? (up + address(there, page[2]) || './') + (page[3] ?? '') : href;
      return `<a href="${escape(to)}"${title ? ` title="${escape(title)}"` : ''}>${this.parser.parseInline(tokens)}</a>`;
    },
  } });
  // Wide tables scroll by themselves; the page does not.
  const html = marked.parse(readFileSync(join(root, from), 'utf8')).replace(/<table>/g, '<div class="table" tabindex="0"><table>').replace(/<\/table>/g, '</table></div>');
  return { title: headings.find((h) => h.depth === 1)?.html ?? name, html: markScripts(html, lang), headings };
}

/** The whole page. Its script and styles are Vite's to bundle. */
export function page(name, lang = 'en') {
  const { title, html, headings } = render(name, lang); const up = upFrom(lang, name); const s = TEXT[lang]; const other = lang === 'en' ? 'ja' : 'en'; const here = PAGES.findIndex(([p]) => p === name);
  const to = (p, l = lang) => up + address(l, p) || './';
  const link = ([p, label]) => `<a href="${to(p)}"${p === name ? ' aria-current="page"' : ''}>${escape(label[lang])}</a>`;
  const near = (i, cls, word) => (PAGES[i] ? `<a class="${cls}" href="${to(PAGES[i][0])}"><small>${word}</small>${escape(PAGES[i][1][lang])}</a>` : '<span></span>');
  const sections = headings.filter((h) => h.depth === 2 || h.depth === 3);
  const description = plain(/<p>([\s\S]*?)<\/p>/.exec(html.replace(/<blockquote>[\s\S]*?<\/blockquote>/, ''))?.[1] ?? '').replace(/\s+/g, ' ').replace(/"/g, '&quot;');
  return `<!doctype html>
<html lang="${lang}">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${title} · ${s.site}</title>
    <meta name="description" content="${description}" />
    <link rel="icon" href="/icon.svg" type="image/svg+xml" />
    <script>
      const theme = localStorage.getItem('theme');
      if (theme) document.documentElement.dataset.theme = theme;
    </script>
    <link rel="stylesheet" href="/src/docs.css" />
  </head>
  <body>
    <a class="skip" href="#text">${s.skip}</a>
    <header>
      <a class="home" href="${up}../">${s.site}</a>
      <span class="where">${s.docs}</span>
      <a id="language" href="${to(name, other)}" lang="${other}" hreflang="${other}">${other === 'ja' ? '日本語' : 'English'}</a>
      <button id="theme" type="button" hidden></button>
      <a class="back" href="${up}../">${s.open}</a>
    </header>
    <div class="columns">
      <nav class="menu" aria-label="${s.menu}">
        <details open><summary>${s.contents}</summary><ul>${PAGES.map((p) => `<li>${link(p)}</li>`).join('')}</ul></details>
      </nav>
      <main id="text" tabindex="-1">
        <article>
${html}
        </article>
        <nav class="near" aria-label="${s.near}">${near(here - 1, 'previous', s.previous)}${near(here + 1, 'next', s.next)}</nav>
        <p class="source"><a href="${REPO}/blob/main/${file(lang, name)}">${s.source}</a></p>
      </main>
      ${sections.length ? `<nav class="sections" aria-label="${s.here}"><p>${s.here}</p><ul>${sections.map((h) => `<li class="depth-${h.depth}"><a href="#${h.id}">${h.html}</a></li>`).join('')}</ul></nav>` : ''}
    </div>
    <script type="module" src="/src/docs.ts"></script>
  </body>
</html>
`;
}

/** Serves the pages while developing, and adds them to the build. */
export function docs() {
  const byFile = new Map(LANGS.flatMap((lang) => PAGES.map(([name]) => [resolve(root, 'docs', address(lang, name), 'index.html'), [name, lang]])));
  return {
    name: 'docs',
    config() {
      for (const lang of LANGS) {
        for (const f of readdirSync(join(root, dirname(file(lang, 'x')))).filter((x) => x.endsWith('.md'))) if (!PAGES.some(([p]) => `${p}.md` === f)) throw new Error(`${dirname(file(lang, 'x'))}/${f} is not listed in scripts/lib/docs.mjs`);
        for (const [p] of PAGES) if (!existsSync(join(root, file(lang, p)))) throw new Error(`${file(lang, p)} does not exist`);
      }
      return { build: { rolldownOptions: { input: [resolve(root, 'index.html'), ...byFile.keys()] } } };
    },
    resolveId: (id) => (byFile.has(id) ? id : undefined),
    load: (id) => (byFile.has(id) ? page(...byFile.get(id)) : undefined),
    configureServer(server) {
      server.watcher.add(join(root, 'docs'));
      server.watcher.on('all', (_, f) => { if (f.startsWith(join(root, 'docs')) && f.endsWith('.md')) server.ws.send({ type: 'full-reload' }); });
      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url, 'http://localhost').pathname; const found = byFile.get(resolve(root, `.${url}`, 'index.html'));
        if (!found) return next();
        if (!url.endsWith('/')) { res.writeHead(302, { location: `${url}/` }); return res.end(); }
        try { res.setHeader('content-type', 'text/html'); res.end(await server.transformIndexHtml(url, page(...found))); } catch (e) { next(e); }
      });
    },
  };
}
