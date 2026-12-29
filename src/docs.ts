// The documentation pages are plain HTML; this adds the light/dark button and marks the section in view.
const root = document.documentElement; const system = matchMedia('(prefers-color-scheme: dark)');
const button = document.getElementById('theme') as HTMLButtonElement;
const dark = () => (root.dataset.theme ?? (system.matches ? 'dark' : 'light')) === 'dark';
const label = () => { button.textContent = root.lang === 'ja' ? (dark() ? 'ライト' : 'ダーク') : dark() ? 'Light' : 'Dark'; };
button.onclick = () => { const next = dark() ? 'light' : 'dark'; root.dataset.theme = next; localStorage.setItem('theme', next); label(); };
system.addEventListener('change', label); label(); button.hidden = false;

// The language chosen here is also the one the web opens in.
const language = document.getElementById('language') as HTMLAnchorElement;
language.onclick = () => localStorage.setItem('lang', language.lang);

// On a narrow window the contents start closed.
const narrow = matchMedia('(max-width: 800px)'); const menu = document.querySelector<HTMLDetailsElement>('.menu details')!;
const fold = () => { menu.open = !narrow.matches; }; narrow.addEventListener('change', fold); fold();

const links = [...document.querySelectorAll<HTMLAnchorElement>('.sections a')];
const headings = links.map((a) => document.getElementById(decodeURIComponent(a.hash.slice(1)))!);
let waiting = false;
const mark = () => {
  waiting = false; const end = innerHeight + scrollY >= document.body.scrollHeight - 2;
  const at = end ? headings.length - 1 : headings.findLastIndex((h) => h.getBoundingClientRect().top < 120);
  links.forEach((a, i) => { if (i === at) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
};
addEventListener('scroll', () => { if (!waiting) { waiting = true; requestAnimationFrame(mark); } }, { passive: true }); mark();
