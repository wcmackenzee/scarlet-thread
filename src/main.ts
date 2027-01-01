import './style.css';
import { ICONS, el, icon, scripture } from './dom';
import { Graph } from './graph';
import { STRINGS, VERSIONS, type Lang, type VersionId } from './i18n';
import { Panel, type Settings } from './panel';
import { Search, type Hit } from './search';
import { SHEET, Sheet } from './sheet';
import { Web, type Node } from './web';
declare const __COMMIT__: string; // see vite.config.mjs

const $ = (id: string) => document.getElementById(id)!;
const slim = matchMedia('(max-width: 800px)'); // no room for the names of both languages
const little = matchMedia(`${SHEET}, (max-height: 600px)`); // the legend starts closed
const snug = matchMedia('(max-width: 1080px)'); // no room for the full names of the versions
const query = new URLSearchParams(location.search);

// ---- settings ----
const isVersion = (v: string | null, lang: Lang): v is VersionId => VERSIONS.some((x) => x.id === v && x.lang === lang);
const versionFor = (lang: Lang): VersionId => {
  const saved = localStorage.getItem(`version.${lang}`);
  return isVersion(saved, lang) ? saved : lang === 'ja' ? 'freedom' : 'kjv';
};
const asked = query.get('lang') ?? localStorage.getItem('lang') ?? navigator.language.slice(0, 2);
const lang: Lang = asked === 'ja' ? 'ja' : 'en';
const settings: Settings = { lang, version: versionFor(lang), furigana: localStorage.getItem('furigana') !== 'off', order: localStorage.getItem('order') === 'english' ? 'english' : 'source' };
let s = STRINGS[lang];

let web: Web; let graph: Graph; let search: Search; let panel: Panel; let sheet: Sheet;
let current: Node | null = null;

// ---- where we are, kept in the address ----
function fromHash(): Node | null {
  const m = /^#\/(word|verse)\/([\w.]+)$/.exec(location.hash); if (!m) return null;
  const index = m[1] === 'word' ? graph.wordById(m[2]) : graph.verseById(m[2]);
  return index < 0 ? null : { type: m[1] as Node['type'], index };
}
function go(node: Node | null) {
  const hash = node ? `#/${node.type}/${node.type === 'word' ? graph.words.id[node.index] : graph.verseId(node.index)}` : '';
  if (hash === location.hash) return;
  history.pushState(null, '', hash || location.pathname + location.search); arrive();
}
function arrive() {
  const had = current; current = fromHash();
  panel.show(current); document.body.classList.toggle('reading', !!current);
  if (!current && sheet.stop === 'full') sheet.set('half', false); // the next choice should not hide the web
  web.select(current); if (!current && had) web.whole();
  document.title = current ? `${current.type === 'word' ? graph.words.lemma[current.index] : graph.verseLabel(current.index, settings.lang)} · ${s.title}` : s.title;
}

// ---- controls ----
function applyLanguage() {
  s = STRINGS[settings.lang]; document.documentElement.lang = settings.lang; document.title = s.title;
  $('threads').setAttribute('aria-label', s.canvas); $('threads').setAttribute('role', 'img');
  drawBar(); drawLegend(); drawZoom();
  if (web) { web.lang = settings.lang; web.relabel(); }
}
function refresh() { const top = $('panel').scrollTop; panel?.show(current); $('panel').scrollTop = top; }
function setLanguage(next: Lang) {
  if (next === settings.lang) return;
  settings.lang = next; settings.version = versionFor(next); localStorage.setItem('lang', next);
  applyLanguage(); if (graph) { panel.show(current); if (current) document.title = `${current.type === 'word' ? graph.words.lemma[current.index] : graph.verseLabel(current.index, next)} · ${s.title}`; }
}
function setVersion(next: VersionId) {
  settings.version = next; localStorage.setItem(`version.${VERSIONS.find((v) => v.id === next)!.lang}`, next); drawBar(); refresh();
}
const dark = () => (document.documentElement.dataset.theme ?? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')) === 'dark';

/** The browser's own bars take the colour of the page. */
const tint = () => document.querySelector('meta[name=theme-color]')!.setAttribute('content', getComputedStyle(document.documentElement).getPropertyValue('--ground').trim());

function drawBar() {
  const version = el('select', { 'aria-label': s.version, title: s.version, onchange: () => setVersion(version.value as VersionId) }, ...[...VERSIONS].sort((a, b) => +(b.lang === settings.lang) - +(a.lang === settings.lang)).map((v) => el('option', { value: v.id, selected: v.id === settings.version, lang: v.lang }, v.name)));
  // Where room is short the menu still lists full names, but the closed control shows the short one: the real menu lies unseen over it.
  const chosen = VERSIONS.find((v) => v.id === settings.version)!;
  const pick = snug.matches ? el('span.pick', {}, el('span', { lang: chosen.lang, 'aria-hidden': 'true' }, chosen.short), icon(ICONS.down), version) : version;
  const langs = el('div.switch', { role: 'group', 'aria-label': s.language }, ...(['en', 'ja'] as const).map((l) =>
    el('button', { type: 'button', lang: l, 'aria-pressed': String(l === settings.lang), 'aria-label': l === 'en' ? 'English' : '日本語', onclick: () => setLanguage(l) }, l === 'en' ? (slim.matches ? 'EN' : 'English') : '日本語')));
  const theme = el('button.theme', { type: 'button', title: dark() ? s.toLight : s.toDark, 'aria-label': dark() ? s.toLight : s.toDark, onclick: () => {
    const next = dark() ? 'light' : 'dark'; document.documentElement.dataset.theme = next; localStorage.setItem('theme', next); web?.readColors(); drawBar(); tint();
  } }, icon(dark() ? ICONS.sun : ICONS.moon), el('span', {}, dark() ? s.light : s.dark));
  const kana = settings.version === 'kougo' && el('label.check', {}, el('input', { type: 'checkbox', checked: settings.furigana, onchange: (e: Event) => {
    settings.furigana = (e.target as HTMLInputElement).checked; localStorage.setItem('furigana', settings.furigana ? 'on' : 'off'); refresh();
  } }), s.furigana);
  $('bar').replaceChildren(el('h1', {}, el('a', { href: location.pathname, onclick: (e: Event) => { e.preventDefault(); if (graph) { go(null); web.whole(); } } }, s.title)), searchBox(), el('div.controls', {}, pick, kana, langs), theme, el('a.docs', { href: settings.lang === 'ja' ? 'docs/ja/' : 'docs/', title: s.docsNote }, s.docs));
}

let fitHits = () => {}; visualViewport?.addEventListener('resize', () => fitHits());
function searchBox() {
  const input = el('input', { type: 'search', placeholder: s.search, 'aria-label': `${s.search} (${s.searchHint})`, role: 'combobox', 'aria-expanded': 'false', 'aria-controls': 'hits', autocomplete: 'off', autocapitalize: 'off', enterkeyhint: 'go', spellcheck: false });
  const list = el('ul', { id: 'hits', role: 'listbox', hidden: true }); let hits: Hit[] = []; let on = 0;
  /** Keeps the results above a phone's keyboard. */
  const fit = () => { const v = visualViewport; if (!list.hidden && v) list.style.maxHeight = `${Math.max(120, Math.min(innerHeight * 0.6, v.offsetTop + v.height - list.getBoundingClientRect().top - 10))}px`; };
  fitHits = fit;
  const close = () => { list.hidden = true; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); };
  const choose = (h?: Hit) => { if (h) { close(); input.value = ''; input.blur(); go({ type: h.type, index: h.index }); } };
  const mark = () => { [...list.children].forEach((c, i) => c.setAttribute('aria-selected', String(i === on))); if (hits.length) { input.setAttribute('aria-activedescendant', `hit-${on}`); list.children[on]?.scrollIntoView({ block: 'nearest' }); } };
  const show = () => {
    if (!graph) return;
    if (!input.value.trim()) { list.replaceChildren(el('li.hint', {}, s.searchHint)); hits = []; }
    else {
      hits = search.run(input.value, settings.lang); on = 0;
      list.replaceChildren(...(hits.length ? hits.map((h, i) => el('li', { id: `hit-${i}`, role: 'option', onmousedown: (e: Event) => e.preventDefault(), onclick: () => choose(h) },
        ...(h.type === 'verse' ? [el('b', {}, graph.verseLabel(h.index, settings.lang))] : [
          el(`span.lemma.${graph.isGreek(h.index) ? 'greek' : 'hebrew'}`, { lang: graph.isGreek(h.index) ? 'grc' : 'he' }, graph.words.lemma[h.index]),
          el('span.what', {}, graph.gloss(h.index, settings.lang)), el('span.num', {}, `${graph.words.translit[h.index]} · ${graph.count[h.index].toLocaleString()}`)])))
        : [el('li.hint', {}, s.noResults)]));
      mark();
    }
    list.hidden = false; input.setAttribute('aria-expanded', 'true'); fit();
  };
  input.oninput = show; input.onfocus = show; input.onblur = close;
  input.onkeydown = (e) => {
    if (e.isComposing) return; // Enter that only confirms a kanji conversion
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (hits.length) { on = (on + (e.key === 'ArrowDown' ? 1 : hits.length - 1)) % hits.length; mark(); } }
    else if (e.key === 'Enter') choose(hits[on]); else if (e.key === 'Escape') { close(); input.blur(); e.stopPropagation(); }
  };
  return el('div.search', { role: 'search' }, input, list);
}

function drawLegend() {
  const key = (cls: string, label: string) => el('li', {}, el(`i.${cls}` as 'i'), label);
  const open = localStorage.getItem('legend') !== 'closed' && !little.matches;
  const box = el('details', { open }, el('summary', {}, el('b.key', {}, s.key), el('ul', {}, key('hebrew', s.hebrew), key('greek', s.greek), key('verse', s.verse), key('thread', s.thread), key('kin', s.kin))), el('p', {}, s.legend), el('p.credits', {}, el('a', { href: 'https://www.STEPBible.org' }, s.credits), el('br'), el('a', { href: 'https://www.openbible.info/geo/' }, s.placeCredits), el('br'), el('a', { href: 'https://ebible.org/engfbv/copyright.htm' }, s.fbvCredits),
    ...(__COMMIT__ ? [el('br'), el('a', { href: `https://github.com/wcmackenzee/scarlet-thread/commit/${__COMMIT__.slice(0, 40)}` }, s.build(__COMMIT__.slice(0, 7) + __COMMIT__.slice(40)))] : [])));
  box.ontoggle = () => { if (!little.matches) localStorage.setItem('legend', box.open ? 'open' : 'closed'); };
  $('legend').replaceChildren(box);
}
function drawZoom() {
  const b = (label: string, mark: string, f: () => void) => el('button.icon', { type: 'button', title: label, 'aria-label': label, onclick: f }, icon(mark));
  $('zoom').replaceChildren(b(s.zoomIn, ICONS.plus, () => web?.zoom(1.8)), b(s.zoomOut, ICONS.minus, () => web?.zoom(1 / 1.8)), b(s.whole, ICONS.whole, () => web?.whole()));
}

// ---- hover ----
let tipTurn = 0;
function hover(node: Node | null, x: number, y: number) {
  const tip = $('tip'); const turn = ++tipTurn; tip.hidden = !node; if (!node) return;
  const place = () => { const b = tip.getBoundingClientRect(); tip.style.left = `${Math.min(x + 14, innerWidth - b.width - 8)}px`; tip.style.top = `${y + 18 + b.height > innerHeight ? y - b.height - 12 : y + 18}px`; };
  if (node.type === 'word') {
    const w = node.index;
    tip.replaceChildren(el('b.lemma', { lang: graph.isGreek(w) ? 'grc' : 'he' }, graph.words.lemma[w]), el('span', {}, graph.gloss(w, settings.lang)), el('small', {}, s.counts(graph.count[w], graph.versesOf(w).length)));
  } else {
    const v = node.index; const text = el('span', { lang: VERSIONS.find((x) => x.id === settings.version)!.lang });
    tip.replaceChildren(el('b', {}, graph.verseLabel(v, settings.lang)), text);
    setTimeout(() => { if (turn === tipTurn) graph.text(settings.version, graph.verseBook[v]).then((book) => { if (turn !== tipTurn) return; text.append(scripture(book.text[graph.verseChapter[v] - 1][graph.verseNumber[v] - 1], false)); place(); }).catch(() => {}); }, 120);
  }
  place();
}

// ---- start ----
applyLanguage(); tint(); $('status').textContent = s.loading; for (const q of [snug, slim]) q.addEventListener('change', drawBar);
try {
  const fonts = ['16px "Gentium Plus"', '16px "Noto Serif Hebrew"', '500 14px "Alegreya Sans"'].map((f, i) => document.fonts.load(f, ['λόγος', 'דָּבָר', 'John'][i]));
  [graph] = await Promise.all([Graph.load(), Promise.allSettled(fonts)]);
  search = new Search(graph); sheet = new Sheet($('panel'), () => $('bar').getBoundingClientRect().bottom, () => web.refit());
  panel = new Panel(graph, $('panel'), settings, go, setVersion, (e) => sheet.press(e)); sheet.set('half', false);
  web = new Web(graph, $('threads') as HTMLCanvasElement, $('labels') as HTMLCanvasElement);
  web.lang = settings.lang; web.onHover = hover; web.onPick = go;
  web.free = () => {
    const top = $('bar').getBoundingClientRect().bottom; const p = $('panel').getBoundingClientRect();
    // On a wide window the whole web moves over just enough to clear the legend.
    const key = $('legend').getBoundingClientRect(); const ring = innerHeight - top; const over = 2 * key.right + ring - innerWidth;
    const above = key.height ? key.top : innerHeight; const open = $('legend').querySelector('details')!.open;
    if ($('panel').hidden) return { left: !sheet.on.matches && open && over > 0 && innerWidth - over >= ring ? over : 0, top, right: innerWidth, bottom: sheet.on.matches && !open ? above : innerHeight };
    return sheet.on.matches ? { left: 0, top, right: innerWidth, bottom: innerHeight - sheet.covers } : { left: 0, top, right: p.left, bottom: above };
  };
  $('status').textContent = web.ready ? '' : s.noWebgl;
  web.whole(true); arrive();
  addEventListener('popstate', arrive);
  // Turning a phone or tablet changes the shape of the space left for the web.
  const turned = () => requestAnimationFrame(() => { drawBar(); drawLegend(); requestAnimationFrame(() => { sheet.set(sheet.stop, false); if (current) web.refit(); else web.whole(); }); });
  for (const q of [sheet.on, matchMedia('(orientation: portrait)')]) q.addEventListener('change', turned);
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && current) go(null); });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { web.readColors(); drawBar(); tint(); });
  document.fonts.addEventListener('loadingdone', () => web.relabel()); // Japanese faces arrive in pieces
} catch (error) {
  console.error(error); $('status').textContent = s.failed;
}
