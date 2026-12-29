type Child = Node | string | null | undefined | false;
/** el('button.chip', { onclick }, 'text', child) */
export function el<K extends keyof HTMLElementTagNameMap>(spec: K | `${K}.${string}`, props: Record<string, unknown> = {}, ...children: Child[]): HTMLElementTagNameMap[K] {
  const [tag, ...classes] = spec.split('.');
  const node = document.createElement(tag as K);
  if (classes.length) node.className = classes.join(' ');
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === false) continue;
    if (k in node && !k.includes('-')) (node as Record<string, unknown>)[k] = v; else node.setAttribute(k, v === true ? '' : String(v));
  }
  node.append(...children.filter((c): c is Node | string => !!c));
  return node;
}

/** Line drawings, so that a button looks the same whatever the typeface. */
export function icon(shape: string) {
  const i = el('i', { 'aria-hidden': 'true' });
  i.innerHTML = `<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${shape}</svg>`; return i;
}
export const ICONS = {
  close: '<path d="M5 5l14 14M19 5L5 19"/>', previous: '<path d="M15 5l-7 7 7 7"/>', next: '<path d="M9 5l7 7-7 7"/>',
  down: '<path d="M6 9l6 6 6-6"/>', plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>', whole: '<circle cx="12" cy="12" r="8"/>',
  away: '<path d="M14 5h5v5M19 5l-9 9M11 6H6v12h12v-5"/>',
  sun: '<circle cx="12" cy="12" r="4.5"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/>',
  moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z"/>',
};

/** Scripture as stored: <psalm title> first, furigana as {漢字|かな}. */
export function scripture(text: string, furigana: boolean): DocumentFragment {
  const out = document.createDocumentFragment();
  const fill = (into: Node, s: string) => {
    for (const [, base, kana, plain] of s.matchAll(/\{([^|{}]+)\|([^{}]+)\}|([^{]+|\{)/g)) {
      if (plain) into.appendChild(document.createTextNode(plain));
      else if (!furigana) into.appendChild(document.createTextNode(base));
      else into.appendChild(el('ruby', {}, base, el('rt', {}, kana)));
    }
  };
  const m = /^<([^>]*)>([\s\S]*)$/.exec(text);
  if (m) { const title = el('span.psalm-title'); fill(title, m[1]); out.append(title); }
  fill(out, m ? m[2] : text);
  return out;
}
