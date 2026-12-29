// On a phone or an upright tablet the reading panel is a sheet over the lower part of the web. It
// rests at three heights: a strip that leaves the web free, about half, and all but the controls.
export const SHEET = '(max-width: 560px), (max-width: 1100px) and (orientation: portrait)'; // the same in style.css
export type Stop = 'peek' | 'half' | 'full';
const STOPS: Stop[] = ['peek', 'half', 'full'];
const PEEK = 128;

export class Sheet {
  readonly on = matchMedia(SHEET);
  stop: Stop = 'half';
  private dragged = -Infinity; // some browsers follow a drag with a click
  /** `bar`: where the controls end. `settled`: the sheet has come to rest at another height. */
  constructor(private root: HTMLElement, private bar: () => number, private settled: () => void) {
    addEventListener('resize', () => this.set(this.stop, false));
    // Once the heading has scrolled away, the strip names the word or verse instead.
    root.addEventListener('scroll', () => { root.classList.toggle('scrolled', root.scrollTop > 2); root.classList.toggle('past', root.scrollTop > 90); }, { passive: true });
    let from: { id: number; y: number; h: number; moved: boolean; last: number; at: number; speed: number } | null = null;
    // The strip along the top is the handle, apart from its buttons.
    root.addEventListener('pointerdown', (e) => {
      const at = e.target as HTMLElement; if (!this.on.matches || !e.isPrimary || !at.closest('.tools') || at.closest('.icon')) return;
      from = { id: e.pointerId, y: e.clientY, h: root.offsetHeight, moved: false, last: e.clientY, at: e.timeStamp, speed: 0 };
    });
    root.addEventListener('pointermove', (e) => {
      if (!from || e.pointerId !== from.id) return;
      const dy = e.clientY - from.y;
      if (!from.moved) { if (Math.abs(dy) < 6) return; from.moved = true; root.setPointerCapture(e.pointerId); document.body.classList.add('dragging'); }
      const ms = e.timeStamp - from.at; if (ms > 0) { from.speed = 0.6 * ((e.clientY - from.last) / ms) + 0.4 * from.speed; from.last = e.clientY; from.at = e.timeStamp; }
      this.paint(Math.max(PEEK - 20, Math.min(this.height('full'), from.h - dy)));
    });
    const end = (e: PointerEvent) => {
      if (!from || e.pointerId !== from.id) return;
      const { moved, speed, at } = from; from = null; if (!moved) return;
      document.body.classList.remove('dragging');
      this.dragged = e.timeStamp;
      const h = root.offsetHeight; const flick = e.timeStamp - at < 120 && Math.abs(speed) > 0.4;
      const ahead = STOPS.filter((x) => (speed > 0 ? this.height(x) < h : this.height(x) > h)); // a flick goes on to the next height
      const near = flick && ahead.length ? ahead : STOPS;
      this.set(near.reduce((a, b) => (Math.abs(this.height(b) - h) < Math.abs(this.height(a) - h) ? b : a)));
    };
    root.addEventListener('pointerup', end); root.addEventListener('pointercancel', end);
  }
  height(stop: Stop) {
    const most = innerHeight - this.bar() - 4;
    return stop === 'peek' ? PEEK : stop === 'full' ? most : Math.max(PEEK, Math.min(innerHeight * 0.52, most - 150));
  }
  /** What the sheet covers of the web when it comes to rest. All of it would leave nothing to frame, so half counts. */
  get covers() { return this.height(this.stop === 'peek' ? 'peek' : 'half'); }
  set(stop: Stop, tell = true) {
    const other = stop !== this.stop; this.stop = stop; document.body.dataset.sheet = stop; this.paint(this.height(stop));
    const handle = this.root.querySelector('.handle'); handle?.setAttribute('aria-expanded', String(stop === 'full'));
    if (other && tell) this.settled();
  }
  /** Pressing the handle, for those who do not drag. */
  press(e: Event) { if (e.timeStamp - this.dragged > 300) this.set(this.stop === 'half' ? 'full' : 'half'); }
  private paint(h: number) { document.documentElement.style.setProperty('--sheet', `${Math.round(h)}px`); }
}
