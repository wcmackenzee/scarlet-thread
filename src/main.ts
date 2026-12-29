import './style.css';
import { el, scripture } from './dom';
import { Graph } from './graph';
import { STRINGS, VERSIONS, type Lang, type VersionId } from './i18n';
import { Panel, type Settings } from './panel';
import { Search, type Hit } from './search';
import { Web, type Node } from './web';

const $ = (id: string) => document.getElementById(id)!;
const narrow = matchMedia('(max-width: 760px)');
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
const settings: Settings = { lang, version: versionFor(lang), furigana: localStorage.getItem('furigana') !== 'off' };
let s = STRINGS[lang];

let web: Web; let graph: Graph; let search: Search; let panel: Panel;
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
const dark = () => (document.documentElement.dataset.theme ?? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')) === 'dark';

const SUN = '<circle cx="12" cy="12" r="4.5"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/>';
const MOON = '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z"/>';
const icon = (shape: string) => { const i = el('i', { 'aria-hidden': 'true' }); i.innerHTML = `<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${shape}</svg>`; return i; };

function drawBar() {
  const version = el('select', { 'aria-label': s.version, title: s.version, onchange: () => {
    settings.version = version.value as VersionId;
    localStorage.setItem(`version.${VERSIONS.find((v) => v.id === settings.version)!.lang}`, settings.version); drawBar(); refresh();
  } }, ...[...VERSIONS].sort((a, b) => +(b.lang === settings.lang) - +(a.lang === settings.lang)).map((v) => el('option', { value: v.id, selected: v.id === settings.version, lang: v.lang, title: v.name }, snug.matches ? v.short : v.name)));
  const langs = el('div.switch', { role: 'group', 'aria-label': s.language }, ...(['en', 'ja'] as const).map((l) =>
    el('button', { type: 'button', lang: l, 'aria-pressed': String(l === settings.lang), onclick: () => setLanguage(l) }, l === 'en' ? 'English' : '日本語')));
  const theme = el('button.theme', { type: 'button', title: dark() ? s.toLight : s.toDark, 'aria-label': dark() ? s.toLight : s.toDark, onclick: () => {
    const next = dark() ? 'light' : 'dark'; document.documentElement.dataset.theme = next; localStorage.setItem('theme', next); web?.readColors(); drawBar();
  } }, icon(dark() ? SUN : MOON), el('span', {}, dark() ? s.light : s.dark));
  const kana = settings.version === 'kougo' && el('label.check', {}, el('input', { type: 'checkbox', checked: settings.furigana, onchange: (e: Event) => {
    settings.furigana = (e.target as HTMLInputElement).checked; localStorage.setItem('furigana', settings.furigana ? 'on' : 'off'); refresh();
  } }), s.furigana);
  $('bar').replaceChildren(el('h1', {}, el('a', { href: location.pathname, onclick: (e: Event) => { e.preventDefault(); if (graph) { go(null); web.whole(); } } }, s.title)), searchBox(), el('div.controls', {}, version, kana, langs), theme, el('a.docs', { href: settings.lang === 'ja' ? 'docs/ja/' : 'docs/', title: s.docsNote }, s.docs));
}

function searchBox() {
  const input = el('input', { type: 'search', placeholder: s.search, 'aria-label': `${s.search} (${s.searchHint})`, role: 'combobox', 'aria-expanded': 'false', 'aria-controls': 'hits', autocomplete: 'off', spellcheck: false });
  const list = el('ul', { id: 'hits', role: 'listbox', hidden: true }); let hits: Hit[] = []; let on = 0;
  const close = () => { list.hidden = true; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); };
  const choose = (h?: Hit) => { if (h) { close(); input.value = ''; input.blur(); go({ type: h.type, index: h.index }); } };
  const mark = () => { [...list.children].forEach((c, i) => c.setAttribute('aria-selected', String(i === on))); if (hits.length) { input.setAttribute('aria-activedescendant', `hit-${on}`); list.children[on]?.scrollIntoView({ block: 'nearest' }); } };
  const show = () => {
    if (!graph) return;
    if (!input.value.trim()) { list.replaceChildren(el('li.hint', {}, s.searchHint)); hits = []; }
    else {
      hits = search.run(input.value, settings.lang); on = 0;
      list.replaceChildren(...(hits.length ? hits.map((h, i) => el('li', { id: `hit-${i}`, role: 'option', onpointerdown: (e: Event) => { e.preventDefault(); choose(h); } },
        ...(h.type === 'verse' ? [el('b', {}, graph.verseLabel(h.index, settings.lang))] : [
          el(`span.lemma.${graph.isGreek(h.index) ? 'greek' : 'hebrew'}`, { lang: graph.isGreek(h.index) ? 'grc' : 'he' }, graph.words.lemma[h.index]),
          el('span.what', {}, graph.gloss(h.index, settings.lang)), el('span.num', {}, `${graph.words.translit[h.index]} · ${graph.count[h.index].toLocaleString()}`)])))
        : [el('li.hint', {}, s.noResults)]));
      mark();
    }
    list.hidden = false; input.setAttribute('aria-expanded', 'true');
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
  const open = localStorage.getItem('legend') !== 'closed' && !narrow.matches;
  const box = el('details', { open }, el('summary', {}, el('ul', {}, key('hebrew', s.hebrew), key('greek', s.greek), key('verse', s.verse), key('thread', s.thread), key('kin', s.kin))), el('p', {}, s.legend), el('p.credits', {}, el('a', { href: 'https://www.STEPBible.org' }, s.credits), el('br'), el('a', { href: 'https://www.openbible.info/geo/' }, s.placeCredits)));
  box.ontoggle = () => { if (!narrow.matches) localStorage.setItem('legend', box.open ? 'open' : 'closed'); };
  $('legend').replaceChildren(box);
}
function drawZoom() {
  const b = (label: string, mark: string, f: () => void) => el('button.icon', { type: 'button', title: label, 'aria-label': label, onclick: f }, mark);
  $('zoom').replaceChildren(b(s.zoomIn, '+', () => web?.zoom(1.8)), b(s.zoomOut, '−', () => web?.zoom(1 / 1.8)), b(s.whole, '○', () => web?.whole()));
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
applyLanguage(); $('status').textContent = s.loading; snug.addEventListener('change', drawBar);
try {
  const fonts = ['16px "Gentium Plus"', '16px "Noto Serif Hebrew"', '500 14px "Alegreya Sans"'].map((f, i) => document.fonts.load(f, ['λόγος', 'דָּבָר', 'John'][i]));
  [graph] = await Promise.all([Graph.load(), Promise.allSettled(fonts)]);
  search = new Search(graph); panel = new Panel(graph, $('panel'), settings, go);
  web = new Web(graph, $('threads') as HTMLCanvasElement, $('labels') as HTMLCanvasElement);
  web.lang = settings.lang; web.onHover = hover; web.onPick = go;
  web.free = () => {
    const top = $('bar').getBoundingClientRect().bottom; const p = $('panel').getBoundingClientRect();
    // On a wide window the whole web moves over just enough to clear the legend.
    const ring = innerHeight - top; const over = 2 * $('legend').getBoundingClientRect().right + ring - innerWidth;
    if ($('panel').hidden) return { left: !narrow.matches && over > 0 && innerWidth - over >= ring ? over : 0, top, right: innerWidth, bottom: innerHeight };
    return narrow.matches ? { left: 0, top, right: innerWidth, bottom: p.top } : { left: 0, top, right: p.left, bottom: $('legend').getBoundingClientRect().top };
  };
  $('status').textContent = web.ready ? '' : s.noWebgl;
  web.whole(true); arrive();
  addEventListener('popstate', arrive);
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && current) go(null); });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { web.readColors(); drawBar(); });
  document.fonts.addEventListener('loadingdone', () => web.relabel()); // Japanese faces arrive in pieces
} catch (error) {
  console.error(error); $('status').textContent = s.failed;
}
