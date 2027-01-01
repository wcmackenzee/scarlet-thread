// The reading panel: a word with its verses, or a verse with its words.
import { ICONS, el, icon, scripture } from './dom';
import type { Graph, Kin, Token } from './graph';
import { STRINGS, VERSIONS, type Lang, type VersionId } from './i18n';
import { inStrongs, strongs, verseLinks, wordLinks, type Link } from './links';
import type { Node } from './web';

export interface Settings { lang: Lang; version: VersionId; furigana: boolean; order: 'source' | 'english' }
const PAGE = 30;
/** The Japanese versions whose words have been matched to the source words: scripts/lib/match.mjs. */
const MATCHED: VersionId[] = ['freedom', 'bungo'];
/** Senses that share one text of the dictionary, which is then shown once under all their headings.
 *  Lines such as ": give/deliver" are the dictionary's codes for the sense, which the heading gives. */
const sameText = <T extends { text: string }>(senses: T[]) => {
  const groups = new Map<string, T[]>();
  for (const sense of senses) { const text = sense.text.replace(/^(§\s*)?:.*\n?/gm, '').trim() || sense.text; groups.set(text, [...(groups.get(text) ?? []), sense]); }
  return [...groups].map(([text, group]) => ({ group, text: group.length > 1 ? text : group[0].text }));
};

export class Panel {
  private turn = 0; // guards against late loads after the reader has moved on
  private observer?: IntersectionObserver;
  constructor(private g: Graph, private root: HTMLElement, private settings: Settings, private go: (n: Node | null) => void, private read: (v: VersionId) => void, private resize: (e: Event) => void) {}

  show(node: Node | null) {
    this.turn++; this.observer?.disconnect();
    this.root.hidden = !node;
    if (!node) { this.root.replaceChildren(); return; }
    this.root.lang = this.settings.lang;
    this.root.replaceChildren(...(node.type === 'word' ? this.word(node.index) : this.verse(node.index)));
    this.root.scrollTop = 0;
  }

  private get s() { return STRINGS[this.settings.lang]; }
  /** `brief` stands in for the heading while only a strip of the sheet is showing. */
  private tools(brief: HTMLElement, ...extra: HTMLElement[]) {
    return el('div.tools', {}, el('button.handle', { type: 'button', title: this.s.resize, 'aria-label': this.s.resize, 'aria-expanded': String(document.body.dataset.sheet === 'full'), onclick: this.resize }), ...extra, brief, el('button.icon', { type: 'button', title: this.s.close, 'aria-label': this.s.close, onclick: () => this.go(null) }, icon(ICONS.close)));
  }
  private script(w: number) { return this.g.isGreek(w) ? { lang: 'grc', dir: 'ltr' } : { lang: 'he', dir: 'rtl' }; }
  private chip(w: number) {
    return el(`button.chip.${this.g.isGreek(w) ? 'greek' : 'hebrew'}`, { type: 'button', onclick: () => this.go({ type: 'word', index: w }) },
      el('span.lemma', this.script(w), this.g.words.lemma[w]), el('span', {}, this.g.gloss(w, this.settings.lang)));
  }

  /** Other sites with more on this word or verse: folded for a word, whose verses come after. */
  private further(links: Link[], folded: boolean, note?: string | false) {
    const { lang } = this.settings;
    return el(folded ? 'details' : 'section', {}, folded ? el('summary', {}, this.s.further) : el('h3', {}, this.s.further),
      el('ul.links', {}, ...links.map((l) => el('li', {}, el('a', { href: l.url, target: '_blank', rel: 'noopener noreferrer' },
        el('span', {}, el('b', {}, l.name), el('span.note', {}, l.about[lang])), icon(ICONS.away))))),
      note && el('p.note', {}, note), el('p.note', {}, this.s.furtherNote));
  }
  /** Other words under the same Strong's number, which sites that go by the number put on one page. */
  private sharing(w: number) {
    const { id } = this.g.words; const number = id[w].slice(0, 5);
    if (!inStrongs(id[w])) return false;
    const others = id.flatMap((other, i) => (i !== w && other.startsWith(number) ? [i] : []));
    return others.length > 0 && this.s.sharedNumber(`${number[0]}${strongs(number)}`, others.map((i) => this.g.gloss(i, this.settings.lang)));
  }

  // ---- a word ----
  private word(w: number): HTMLElement[] {
    const { g, s } = this; const { lang } = this.settings; const greek = g.isGreek(w); const verses = g.versesOf(w);
    const language = g.aramaic.has(w) ? s.aramaic : greek ? s.greek : s.hebrew;
    const source = g.words.jaSource[w];
    const quote = (parts: number[]) => parts.map((i) => `「${g.words.ja[w].split('・')[i]}」`).join('');
    const supported = lang === 'ja' && g.words.jaLinked[w];
    const note = lang === 'ja' ? [s.untranslated, '', s.draft, s.nameMatch, s.draftAgrees, source === '5' && s.draftPart(quote(g.words.jaParts[w])), s.nameSet][+source] : '';
    const head = el('header.word', {},
      el(`h2.lemma.${greek ? 'greek' : 'hebrew'}`, this.script(w), g.words.lemma[w]),
      el('p.gloss', {}, g.gloss(w, lang)),
      el('p.facts', {}, `${language} · ${g.words.translit[w]} · ${g.words.id[w]}`),
      note && el('p.note', {}, note),
      supported && el('p.note', {}, s.draftLinked(quote(supported))),
      el('p.count', {}, s.counts(g.count[w], verses.length)));

    const kin = g.kin[w]; const groups: HTMLElement[] = [];
    const titles: Record<Kin['kind'], string> = {
      0: greek ? s.septuagintFromGreek : s.septuagintFromHebrew, 1: greek ? s.borrowedFromGreek : s.borrowedFromHebrew, 2: s.aramaicKin, 3: s.related,
    };
    for (const kind of [1, 0, 2, 3] as const) {
      const list = kin.filter((k) => k.kind === kind);
      if (list.length) groups.push(el('section', {}, el('h3', {}, titles[kind]), el('div.chips', {}, ...list.map((k) => this.chip(k.word)))));
    }

    const meaning = el('div.entry');
    const details = el('details', {}, el('summary', {}, s.meaning), meaning);
    details.addEventListener('toggle', async () => {
      if (!details.open || meaning.childElementCount) return;
      try {
        const entry = await g.entry(w);
        const more = entry.more > 0 && el('p.note', {}, s.moreSenses(entry.more));
        const many = entry.senses.length > 1;
        const english = () => sameText(entry.senses).map(({ group, text }) => {
          const name = many && el('strong', {}, `${group.map((sense) => `${sense.gloss.split(':').pop()!.trim()} (${sense.n})`).join(', ')}${group.length > 1 ? '\n' : ' '}`);
          return text ? el('p', { lang: 'en' }, name, text) : el('p.note', {}, name, s.noEntry);
        });
        if (lang === 'ja' && entry.ja) meaning.append(el('p', { lang: 'ja' }, entry.ja));
        else if (!entry.senses.some((sense) => sense.text)) meaning.append(el('p.note', {}, s.noEntry));
        else if (lang === 'ja' && entry.senses.every((sense) => sense.ja !== undefined)) {
          meaning.append(el('p.note', {}, s.entryDraft), ...sameText(entry.senses).map(({ group, text }) => {
            const name = many && el('strong', {}, `${group.map((sense) => `${sense.head}（${sense.n}）`).join('、')}${group.length > 1 ? '\n' : ' '}`);
            return text ? el('p', { lang: 'ja' }, name, group[0].ja) : el('p.note', {}, name, s.noEntry);
          }));
          if (more) meaning.append(more);
          meaning.append(el('details', {}, el('summary', {}, s.original), ...english()));
        } else {
          if (s.meaningNote) meaning.append(el('p.note', {}, s.meaningNote));
          meaning.append(...english());
          if (more) meaning.append(more);
        }
      } catch { meaning.replaceChildren(el('p.note', {}, s.failedPart)); }
    });

    // Verses, with a strip of the 66 books showing where they fall.
    const perBook = new Array<number>(66).fill(0); for (const v of verses) perBook[g.verseBook[v]]++;
    const list = el('ol.verses');
    const pick = el('select', { 'aria-label': s.verses },
      el('option', { value: '' }, s.allBooks(verses.length)),
      ...g.books.flatMap((b, i) => (perBook[i] ? [el('option', { value: String(i) }, `${b[lang]} (${perBook[i]})`)] : [])));
    const most = Math.max(...perBook);
    const strip = el('div.strip', { 'aria-hidden': 'true' }, ...g.books.map((b, i) => el(`span${i === 39 ? '.nt' : ''}` as 'span', {
      title: `${b[lang]}: ${perBook[i]}`,
      onclick: perBook[i] ? () => { pick.value = pick.value === String(i) ? '' : String(i); fill(); } : undefined,
    }, el('i', { style: `height:${perBook[i] ? Math.max(6, (perBook[i] / most) * 100) : 0}%` }))));
    const fill = () => {
      const only = pick.value;
      [...strip.children].forEach((c, i) => c.classList.toggle('off', only !== '' && only !== String(i)));
      this.list(list, only === '' ? [...verses] : [...verses].filter((v) => g.verseBook[v] === +only), w);
    };
    pick.onchange = fill; fill();
    const brief = el('p.brief', { 'aria-hidden': 'true' }, el('span.lemma', this.script(w), g.words.lemma[w]), el('span', {}, g.gloss(w, lang)));
    return [this.tools(brief), head, ...groups, details, this.further(wordLinks(g.words.id[w], g.words.step[w].trim(), lang), true, this.sharing(w)),
      el('section', {}, el('div.row', {}, el('h3', {}, s.verses), pick), strip, list)];
  }

  /** Fills a list of verses a page at a time, as the reader scrolls. */
  private list(into: HTMLElement, verses: number[], w: number) {
    this.observer?.disconnect(); into.replaceChildren();
    const turn = this.turn; let at = 0; const end = el('li.end');
    const more = () => {
      const page = verses.slice(at, (at += PAGE));
      end.before(...page.map((v) => this.verseRow(v, w)));
      if (at >= verses.length) { this.observer?.disconnect(); end.remove(); }
    };
    into.append(end);
    this.observer = new IntersectionObserver((seen) => { if (turn === this.turn && seen.some((e) => e.isIntersecting)) { more(); if (at < verses.length) { this.observer!.unobserve(end); this.observer!.observe(end); } } }, { root: this.root, rootMargin: '600px' });
    more(); if (at < verses.length) this.observer.observe(end); // the list may not be on the page yet
  }

  private verseRow(v: number, w: number) {
    const { g } = this; const { lang } = this.settings;
    const ref = el('span.ref', {}, g.verseLabel(v, lang)); const text = el('span.text', this.textLang()); const used = el('span.used');
    const ja = lang === 'ja' && g.words.ja[w];
    void this.load(v, text, ref);
    g.source(g.verseBook[v]).then((book) => {
      const seen = new Map<string, string>(); // each form of the word here, with its English in this verse
      for (const [parts, gloss, , ...words] of book[g.verseChapter[v] - 1][g.verseNumber[v] - 1]) {
        const form = parts.replaceAll('/', ''); if (words.includes(w) && !seen.has(form)) seen.set(form, gloss.replaceAll('/', ' '));
      }
      const forms = [...seen].map(([form, gloss]) => el('span', {}, el('bdi.lemma', this.script(w), form), !ja && ` ${gloss}`));
      // The Japanese is one meaning for the word, not a wording for each verse, so it is given once.
      used.append(...forms, ...(ja && forms.length ? [el('span', { lang: 'ja' }, ja)] : []));
    }).catch(() => {});
    return el('li', {}, el('button', { type: 'button', onclick: () => this.go({ type: 'verse', index: v }) }, ref, text, used));
  }

  private textLang() { return { lang: VERSIONS.find((x) => x.id === this.settings.version)!.lang }; }

  private async load(v: number, into: HTMLElement, ref: HTMLElement) {
    const { g } = this; const { version, furigana, lang } = this.settings; const c = g.verseChapter[v]; const n = g.verseNumber[v];
    try {
      const book = await g.text(version, g.verseBook[v]); const text = book.text[c - 1][n - 1];
      if (text) into.replaceChildren(scripture(text, furigana));
      else into.replaceChildren(el('span.note', { lang }, this.s.omitted)); // every blank is a verse the translators left out
      const merged = book.merged?.[`${c}:${n}`]; if (merged) ref.textContent = g.verseLabel(v, lang, false, merged);
    } catch { into.replaceChildren(el('span.note', { lang }, this.s.failedPart)); }
  }

  // ---- a verse ----
  private verse(v: number): HTMLElement[] {
    const { g, s } = this; const { lang } = this.settings; const greek = g.verseBook[v] >= 39;
    const title = el('h2.ref', {}, g.verseLabel(v, lang)); const text = el('p.scripture', this.textLang()); const loaded = this.load(v, text, title);
    const script = greek ? 'greek' : 'hebrew'; const words = el(`div.source.${script}`);
    const step = (d: number, label: string, mark: string) => el('button.icon', { type: 'button', title: label, 'aria-label': label, disabled: v + d < 0 || v + d >= g.verseCount, onclick: () => this.go({ type: 'verse', index: v + d }) }, icon(mark));
    const turn = this.turn; const { version } = this.settings; const bsb = version === 'bsb'; const matched = MATCHED.includes(version); const note = el('p.note'); const order = el('div.switch.order', { role: 'group', 'aria-label': s.order });
    const ordering = el('div.ordering', { hidden: !bsb }, el('span', { 'aria-hidden': 'true' }, s.orderLabel), order);
    const draft = el('p.note.unfinished', { hidden: true }, el('strong', {}, s.unfinished), s.matchDraft);
    const at = <T>(book: T[][]) => book[g.verseChapter[v] - 1][g.verseNumber[v] - 1];
    Promise.all([g.source(g.verseBook[v]), bsb ? g.order(g.verseBook[v]) : undefined, matched ? g.match(version, g.verseBook[v]) : undefined, loaded]).then(([source, orders, matches]) => {
      if (turn !== this.turn) return;
      const known = orders && at(orders); const tokens = at(source);
      const phrases = known && known.at(-1)![0] === text.textContent!.length ? known : undefined; // not when the verse failed to load
      const spans = phrases && this.phrases(text, phrases);
      const found = matches && at(matches); const ties = found && found[0] === text.textContent!.length ? this.matches(text, found.slice(1) as number[][]) : undefined;
      draft.hidden = !ties;
      const draw = () => {
        const english = bsb && this.settings.order === 'english'; const laid = tokens.map((t) => this.token(t, greek));
        order.replaceChildren(...(['source', 'english'] as const).map((o) => el('button', { type: 'button', 'aria-pressed': String((o === 'english') === english), onclick: () => {
          this.settings.order = o; localStorage.setItem('order', o); draw();
        } }, o === 'source' ? s.orders.source[script] : s.orders.english)));
        words.classList.toggle('phrases', !!(english && phrases)); words.dir = greek || (english && phrases) ? 'ltr' : 'rtl';
        words.replaceChildren(...(english && phrases ? phrases.map(([, ...places], i) => el('div.phrase', {},
          el('span.said', { lang: 'en' }, spans![i]?.textContent!.trim() || '–'), el('div.behind', { dir: greek ? 'ltr' : 'rtl' }, ...places.map((p) => laid[p])))) : laid));
        if (spans) phrases!.forEach(([, ...places], i) => { if (spans[i]) this.tie([spans[i]!], places.map((p) => laid[p])); });
        ties?.forEach((said, place) => this.tie(said, [laid[place]]));
        note.replaceChildren(...[english && phrases ? s.orderNote : s.sourceNote[script], spans && s.orderHint, english && !phrases && s.orderMissing].filter((x): x is string => !!x).join(lang === 'ja' ? '' : ' '));
      };
      draw();
    }).catch(() => words.append(el('p.note', { dir: 'auto' }, s.failedPart)));
    const offer = !bsb && s.orderOffer && el('p.note', {}, el('button.offer', { type: 'button', onclick: () => { this.settings.order = 'english'; localStorage.setItem('order', 'english'); this.read('bsb'); } }, s.orderOffer));
    return [this.tools(el('p.brief', { 'aria-hidden': 'true' }, el('span.ref', {}, g.verseLabel(v, lang))), step(-1, s.previous, ICONS.previous), step(1, s.next, ICONS.next)), el('header.passage', {}, title, text),
      el('section', {}, el('div.row', {}, el('h3', {}, s.source), ordering), note, draft, offer, words),
      this.further(verseLinks(g.verseBook[v], g.books[g.verseBook[v]], g.verseChapter[v], g.verseNumber[v], lang), false)];
  }

  /** Divides the verse into its phrases: a span for each, or nothing for words that are not translated. */
  private phrases(into: HTMLElement, phrases: number[][]) {
    const text = into.textContent!; let from = 0;
    const parts: (HTMLElement | string)[] = [];
    const spans = phrases.map(([end]) => {
      const said = text.slice(from, end); from = Math.max(from, end); if (!said) return undefined;
      const span = el('span.said', {}, said.trimEnd()); parts.push(span, said.slice(said.trimEnd().length)); return span;
    });
    into.replaceChildren(...parts); return spans;
  }
  /** Puts a span round each word of the verse that is tied to a source word, and gives them by the place of that word. */
  private matches(into: HTMLElement, ties: number[][]) {
    const text = into.textContent!; let from = 0; const parts: (HTMLElement | string)[] = []; const said = new Map<number, HTMLElement[]>();
    for (const [start, end, place] of ties) {
      const span = el('span.said', {}, text.slice(start, end)); parts.push(text.slice(from, start), span); from = end;
      said.set(place, [...(said.get(place) ?? []), span]);
    }
    into.replaceChildren(...parts, text.slice(from)); return said;
  }
  /** Marks a phrase and the words behind it together, when either is pointed at, reached by keyboard or, for the phrase, tapped. */
  private tie(phrase: HTMLElement[], words: HTMLElement[]) {
    const all = [...phrase, ...words]; const lit = (on: boolean) => (e: Event) => { if ((e as PointerEvent).pointerType !== 'touch') all.forEach((x) => x.classList.toggle('lit', on)); };
    for (const x of all) { x.onpointerenter = lit(true); x.onpointerleave = lit(false); x.onfocus = lit(true); x.onblur = lit(false); }
    for (const said of phrase) said.onclick = () => {
      for (const x of this.root.querySelectorAll('.lit')) x.classList.remove('lit');
      all.forEach((x) => x.classList.add('lit')); words[0]?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    };
  }

  /** A word of the source text over its meaning. Where small words are joined to it, a line divides them in both,
   *  and each part has the colour of its meaning. */
  private token([form, gloss, ja, ...words]: Token, greek: boolean) {
    const own = [...words]; // the Japanese of each word itself goes where the parts leave a blank
    const japanese = this.settings.lang === 'ja' && ja.split('/').map((part) => part || (own.length ? this.g.words.ja[own.shift()!] : ''));
    const meaning = japanese && japanese.every(Boolean) ? japanese : gloss.split('/'); const forms = form.split('/');
    // A preposition with a pronoun has no word of its own: the pronoun, at the end, counts as joined after.
    const mine = words.length ? ja.split('/').map((part) => !part) : []; const last = words.length ? mine.lastIndexOf(true) : forms.length - 2;
    const role = (i: number) => (mine[i] ? 'own' : i > last ? 'after' : i % 2 ? 'second' : 'before');
    const parts = (all: string[]) => (all.length > 1 ? all.map((part, i) => el(`span.part.${role(i)}` as 'span', {}, part)) : all);
    const inner = [el('span.lemma', { lang: greek ? 'grc' : 'he', dir: greek ? 'ltr' : 'rtl' }, ...parts(forms)),
      el('span.sense', { dir: 'ltr', lang: meaning === japanese ? 'ja' : 'en' }, ...parts(meaning))];
    if (!words.length) return el('span.token', {}, ...inner);
    return el('button.token', { type: 'button', onclick: () => this.go({ type: 'word', index: words[0] }) }, ...inner);
  }
}
