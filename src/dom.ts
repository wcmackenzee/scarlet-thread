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
