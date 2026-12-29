// Draws the web with WebGL (nodes and threads) and a 2D canvas on top (labels).
import { resting } from './ambient';
import type { Graph } from './graph';
import type { Lang } from './i18n';
import { wordRadius } from './size';

export type Node = { type: 'word' | 'verse'; index: number };
type Rect = { left: number; top: number; right: number; bottom: number };

const NODE_VS = `#version 300 es
layout(location=0) in vec2 pos; layout(location=1) in float size; layout(location=2) in float kind; layout(location=3) in float state;
uniform vec2 view; uniform vec3 cam; uniform float grow, dpr, focused, least, thin;
uniform vec3 hebrew, greek, verse, thread;
out vec4 color; out float round_; out float px; flat out float ring;
void main() {
  gl_Position = vec4((pos * cam.z + cam.xy) / view * vec2(2, -2) + vec2(-1, 1), 0, 1);
  bool grammar = kind > 2.5, isVerse = !grammar && kind > 1.5, lit = state > 0.5;
  // Seen from far off, words are smaller than a dot can be drawn: the rarer, the fainter.
  float r = max(size * grow, isVerse ? 0.75 : least);
  float full = isVerse || lit ? 1.0 : mix(min(1.0, size * grow / least), 1.0, thin);
  if (lit) r = isVerse ? max(r, 3.0) : max(r, 5.0);
  if (state > 1.5) r += 3.0;
  px = 2.0 * (r + 1.0) * dpr; gl_PointSize = px;
  vec3 c = isVerse ? (lit ? thread : verse) : (grammar ? kind - 3.0 : kind) > 0.5 ? greek : hebrew;
  color = vec4(c, focused > 0.5 && !lit ? (isVerse ? 0.3 : 0.16) : isVerse && !lit ? 0.75 : grammar && !lit ? 0.4 : 1.0);
  color.a *= full;
  round_ = isVerse ? 0.0 : 1.0; ring = state > 1.5 ? 1.0 : 0.0;
}`;
const NODE_FS = `#version 300 es
precision highp float;
in vec4 color; in float round_; in float px; flat in float ring; uniform vec3 ground; uniform float dpr; out vec4 o;
void main() {
  vec2 p = (gl_PointCoord - 0.5) * px;
  float h = px * 0.5 - dpr;
  float d = round_ > 0.5 ? length(p) - h : max(abs(p.x), abs(p.y)) - h * 0.88;
  float a = 1.0 - smoothstep(-0.5 * dpr, 0.5 * dpr, d);
  vec3 c = color.rgb;
  if (ring > 0.5 && d > -4.0 * dpr && d < -2.0 * dpr) c = ground;
  o = vec4(c, 1) * color.a * a;
}`;
// A thread is a ribbon along a curve that bends towards the centre of the web.
const THREAD_VS = `#version 300 es
layout(location=0) in vec4 ends; layout(location=1) in float tone; layout(location=2) in float weight;
uniform vec2 view; uniform vec3 cam; uniform float steps, width, bend, drawn;
uniform vec3 hebrew, greek, thread, kin; uniform float alpha;
out vec4 color; out float side;
vec2 screen(vec2 p) { return p * cam.z + cam.xy; }
void main() {
  float t = float(gl_VertexID / 2) / steps * drawn;
  vec2 a = ends.xy, b = ends.zw, c = (a + b) * 0.5 * bend;
  vec2 p = screen(mix(mix(a, c, t), mix(c, b, t), t));
  vec2 dir = mix(c - a, b - c, t);
  vec2 n = length(dir) > 0.0 ? normalize(vec2(-dir.y, dir.x)) : vec2(0);
  side = float(gl_VertexID % 2) * 2.0 - 1.0;
  p += n * side * (width * 0.5 + 0.5);
  gl_Position = vec4(p / view * vec2(2, -2) + vec2(-1, 1), 0, 1);
  color = vec4(tone < 0.5 ? hebrew : tone < 1.5 ? greek : tone < 2.5 ? thread : kin, alpha * weight);
}`;
const THREAD_FS = `#version 300 es
precision highp float; in vec4 color; in float side; uniform float width; out vec4 o;
void main() { float edge = (1.0 - abs(side)) * (width * 0.5 + 0.5); o = vec4(color.rgb, 1) * color.a * min(edge, 1.0); }`;

function program(gl: WebGL2RenderingContext, vs: string, fs: string) {
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s) ?? 'shader');
  }
  gl.linkProgram(p);
  const at = new Map<string, WebGLUniformLocation | null>();
  return { p, u: (name: string) => { if (!at.has(name)) at.set(name, gl.getUniformLocation(p, name)); return at.get(name)!; } };
}
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.trim().slice(i, i + 2), 16) / 255) as [number, number, number];
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const MIN_SCALE = 0.08; const MAX_SCALE = 60;

export class Web {
  onHover: (node: Node | null, x: number, y: number) => void = () => {};
  onPick: (node: Node | null) => void = () => {};
  /** The part of the window not covered by panels. */
  free: () => Rect = () => ({ left: 0, top: 0, right: innerWidth, bottom: innerHeight });
  lang: Lang = 'en';
  readonly ready: boolean;

  private gl: WebGL2RenderingContext | null;
  private ctx: CanvasRenderingContext2D;
  private nodes!: ReturnType<typeof program>; private threads!: ReturnType<typeof program>;
  private nodeVao!: WebGLVertexArrayObject; private stateBuf!: WebGLBuffer;
  private ambient!: { vao: WebGLVertexArrayObject; n: number };
  private active!: { vao: WebGLVertexArrayObject; buf: WebGLBuffer; n: number };
  private size: Float32Array; private state: Float32Array; private order: Uint32Array;
  private lit: number[] = []; private selected = -1;
  private cam = { x: 0, y: 0, s: 0.3 };
  private w = 0; private h = 0; private dpr = 1;
  private queued = false; private flight = 0; private drawn = 1; private drawStart = 0;
  private colors: Record<string, [number, number, number]> = {}; private css: Record<string, string> = {};
  private widths = new Map<string, number>();
  private taken = new Uint8Array(0); private cols = 0;
  private marks: [i: number, x: number, y: number, w: number, h: number][] = []; // the labels on show
  private reach: number[] = [];

  constructor(private g: Graph, private canvas: HTMLCanvasElement, private overlay: HTMLCanvasElement) {
    const total = g.wordCount + g.verseCount;
    this.size = new Float32Array(total); this.state = new Float32Array(total);
    for (let w = 0; w < g.wordCount; w++) this.size[w] = wordRadius(g.versesOf(w).length, g.role(w));
    this.size.fill(1.5, g.wordCount);
    // Labels go to the most used words first.
    this.order = Uint32Array.from({ length: g.wordCount }, (_, i) => i).sort((a, b) => this.size[b] - this.size[a]);
    this.ctx = overlay.getContext('2d')!;
    this.gl = canvas.getContext('webgl2', { antialias: false, premultipliedAlpha: true });
    this.ready = !!this.gl;
    if (this.gl) this.setup(this.gl);
    canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());
    canvas.addEventListener('webglcontextrestored', () => { this.setup(this.gl!); this.applyState(); this.draw(); });
    this.readColors();
    new ResizeObserver(() => this.resize()).observe(canvas.parentElement!);
    this.resize();
    this.listen();
  }

  // ---- setup ----
  private setup(gl: WebGL2RenderingContext) {
    const { g } = this;
    this.nodes = program(gl, NODE_VS, NODE_FS); this.threads = program(gl, THREAD_VS, THREAD_FS);
    const buffer = (loc: number, n: number, data: Float32Array | null, divisor = 0) => {
      const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
      if (data) gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(loc, divisor);
      return b;
    };
    this.nodeVao = gl.createVertexArray(); gl.bindVertexArray(this.nodeVao);
    buffer(0, 2, g.xy); buffer(1, 1, this.size);
    buffer(2, 1, Float32Array.from(this.size, (_, i) => (i >= g.wordCount ? 2 : (g.isGreek(i) ? 1 : 0) + (g.role(i) === 1 ? 3 : 0))));
    this.stateBuf = buffer(3, 1, this.state);

    const { threads } = resting(g);
    const ends = threads.flatMap((t) => [...this.at(t.word), ...this.at(g.wordCount + t.verse)]);
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    buffer(0, 4, new Float32Array(ends), 1); buffer(1, 1, Float32Array.from(threads, (t) => (g.isGreek(t.word) ? 1 : 0)), 1);
    buffer(2, 1, Float32Array.from(threads, (t) => t.weight), 1);
    this.ambient = { vao, n: threads.length };

    const activeVao = gl.createVertexArray(); gl.bindVertexArray(activeVao);
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 20, 0); gl.vertexAttribDivisor(0, 1);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 20, 16); gl.vertexAttribDivisor(1, 1);
    gl.vertexAttrib1f(2, 1); // the threads of a chosen word or verse all weigh the same
    this.active = { vao: activeVao, buf, n: 0 };
    gl.bindVertexArray(null);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }

  readColors() {
    const style = getComputedStyle(document.documentElement);
    for (const name of ['ground', 'ink', 'muted', 'hebrew', 'greek', 'thread', 'verse']) {
      this.css[name] = style.getPropertyValue(`--${name}`).trim(); this.colors[name] = rgb(this.css[name]);
    }
    this.draw();
  }
  relabel() { this.widths.clear(); this.draw(); }

  private resize() {
    const box = this.canvas.parentElement!.getBoundingClientRect();
    this.w = box.width; this.h = box.height; this.dpr = Math.min(devicePixelRatio || 1, 2);
    for (const c of [this.canvas, this.overlay]) { c.width = Math.round(this.w * this.dpr); c.height = Math.round(this.h * this.dpr); }
    this.draw();
  }

  // ---- geometry ----
  private at(i: number): [number, number] { return [this.g.xy[i * 2], this.g.xy[i * 2 + 1]]; }
  private grow() { return this.cam.s <= 1 ? this.cam.s ** 1.15 : this.cam.s ** 0.55; }
  private id(n: Node) { return n.type === 'word' ? n.index : this.g.wordCount + n.index; }
  private node(i: number): Node { return i < this.g.wordCount ? { type: 'word', index: i } : { type: 'verse', index: i - this.g.wordCount }; }

  /** Under a finger: a label, or a dot. Where the dots are too close to tell apart, how much closer to look. */
  private touch(x: number, y: number): Node | number | null {
    let mark = -1; let bestD = 9;
    for (const [i, l, t, w, h] of this.marks) { const d = Math.hypot(Math.max(l - x, 0, x - l - w), Math.max(t - y, 0, y - t - h)); if (d < bestD) { bestD = d; mark = i; } }
    if (mark >= 0) return this.node(mark);
    const { x: cx, y: cy, s } = this.cam; const wx = (x - cx) / s; const wy = (y - cy) / s; const xy = this.g.xy; const near = 12 / s;
    let n = 0; for (let i = 0; i < this.size.length; i++) if (Math.abs(xy[i * 2] - wx) < near && Math.abs(xy[i * 2 + 1] - wy) < near) n++;
    const hit = this.find(x, y, true); const lit = hit && this.lit.includes(this.id(hit));
    return lit || n < 5 || s >= MAX_SCALE / 2 ? hit : Math.min(5, Math.max(2, Math.sqrt(n / 2)));
  }
  private find(x: number, y: number, touch: boolean): Node | null {
    const { x: cx, y: cy, s } = this.cam; const wx = (x - cx) / s; const wy = (y - cy) / s;
    const grow = this.grow(); const xy = this.g.xy;
    let best = -1; let bestD = Infinity;
    const test = (i: number, slack: number) => {
      const d = Math.hypot(xy[i * 2] - wx, xy[i * 2 + 1] - wy) * s - this.size[i] * grow;
      if (d < slack && d < bestD) { bestD = d; best = i; }
    };
    for (const i of this.lit) test(i, touch ? 18 : 10);
    if (best < 0) for (let i = 0; i < this.size.length; i++) test(i, touch ? 14 : 5);
    return best < 0 ? null : this.node(best);
  }

  // ---- selection ----
  select(node: Node | null, move = true) {
    const { g } = this; const W = g.wordCount;
    this.state.fill(0); this.lit = []; this.selected = -1;
    const lines: number[] = []; const reach: number[] = this.reach = [];
    if (node) {
      const me = this.id(node); this.selected = me; reach.push(me);
      const tie = (i: number, tone: number) => { lines.push(...this.at(me), ...this.at(i), tone); this.state[i] = 1; this.lit.push(i); };
      if (node.type === 'word') {
        for (const v of g.versesOf(node.index)) { tie(W + v, 2); reach.push(W + v); }
        const kin = g.kin[node.index];
        for (const k of kin) { tie(k.word, 3); if (kin.length <= 6) reach.push(k.word); }
      } else for (const w of g.wordsOf(node.index)) { tie(w, 2); reach.push(w); }
      this.state[me] = 2; this.lit.push(me);
    }
    if (this.gl) {
      this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.active.buf);
      this.gl.bufferData(this.gl.ARRAY_BUFFER, new Float32Array(lines), this.gl.DYNAMIC_DRAW);
      this.active.n = lines.length / 5;
    }
    this.applyState();
    this.drawStart = calm.matches ? 0 : performance.now(); this.drawn = calm.matches ? 1 : 0;
    if (node && move) this.fit(reach); else this.draw();
  }
  private applyState() {
    if (!this.gl) return;
    this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.stateBuf);
    this.gl.bufferData(this.gl.ARRAY_BUFFER, this.state, this.gl.DYNAMIC_DRAW);
  }

  // ---- camera ----
  /** Shows the chosen node and its threads again, after the space for them has changed. */
  refit() { if (this.selected >= 0) this.fit(this.reach); }
  private fit(ids: Iterable<number>, max = 4) {
    let x0 = Infinity; let y0 = Infinity; let x1 = -Infinity; let y1 = -Infinity;
    for (const i of ids) { const [x, y] = this.at(i); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    this.frame(x0, y0, x1, y1, 70, max);
  }
  private frame(x0: number, y0: number, x1: number, y1: number, pad: number, max: number, jump = false) {
    const f = this.free(); const w = f.right - f.left; const h = f.bottom - f.top;
    const p = Math.min(pad, w / 6, h / 6);
    const s = Math.max(MIN_SCALE, Math.min(max, (w - 2 * p) / Math.max(1, x1 - x0), (h - 2 * p) / Math.max(1, y1 - y0)));
    this.fly({ s, x: f.left + w / 2 - ((x0 + x1) / 2) * s, y: f.top + h / 2 - ((y0 + y1) / 2) * s }, jump);
  }
  whole(jump = false) {
    let r = 0; for (let i = this.g.wordCount * 2; i < this.g.xy.length; i += 2) r = Math.max(r, Math.hypot(this.g.xy[i], this.g.xy[i + 1]));
    // Psalm 119 reaches far out on one side only; frame the ring, not the spike.
    r = Math.min(r, 1400); this.frame(-r, -r, r, r, 14, 4, jump);
  }
  /** Brings a place on the screen to the middle, and nearer. */
  private near(k: number, x: number, y: number) {
    const f = this.free(); const s = Math.min(MAX_SCALE, this.cam.s * k); const q = s / this.cam.s;
    this.fly({ s, x: (f.left + f.right) / 2 - (x - this.cam.x) * q, y: (f.top + f.bottom) / 2 - (y - this.cam.y) * q });
  }
  zoom(k: number, x?: number, y?: number) {
    const f = this.free(); const px = x ?? (f.left + f.right) / 2; const py = y ?? (f.top + f.bottom) / 2;
    const s = Math.max(MIN_SCALE, Math.min(MAX_SCALE, this.cam.s * k)); const q = s / this.cam.s;
    const to = { s, x: px - (px - this.cam.x) * q, y: py - (py - this.cam.y) * q };
    if (x === undefined) this.fly(to); else { this.flight++; this.cam = to; this.draw(); }
  }
  private fly(to: Web['cam'], jump = false) {
    const id = ++this.flight; const from = { ...this.cam };
    if (jump || calm.matches) { this.cam = to; this.draw(); return; }
    const start = performance.now(); const ms = 650;
    // Interpolate the world point in the middle of the window, and the zoom in logarithmic steps.
    const mx = this.w / 2; const my = this.h / 2;
    const c0 = [(mx - from.x) / from.s, (my - from.y) / from.s]; const c1 = [(mx - to.x) / to.s, (my - to.y) / to.s];
    const step = (now: number) => {
      if (id !== this.flight) return;
      const t = Math.min(1, (now - start) / ms); const e = t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;
      const s = from.s * (to.s / from.s) ** e;
      this.cam = { s, x: mx - (c0[0] + (c1[0] - c0[0]) * e) * s, y: my - (c0[1] + (c1[1] - c0[1]) * e) * s };
      this.draw(); if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  // ---- input ----
  private listen() {
    const el = this.canvas; const down = new Map<number, { x: number; y: number }>();
    let moved = 0; let pinch = 0; let slack = 4; // a finger is never quite still
    el.addEventListener('pointerdown', (e) => { el.setPointerCapture(e.pointerId); down.set(e.pointerId, { x: e.clientX, y: e.clientY }); moved = down.size === 1 ? 0 : Infinity; slack = e.pointerType === 'mouse' ? 4 : 10; pinch = 0; this.flight++; });
    el.addEventListener('pointermove', (e) => {
      const p = down.get(e.pointerId);
      if (!p) {
        if (e.pointerType === 'mouse') { const n = this.find(e.clientX, e.clientY, false); el.style.cursor = n ? 'pointer' : 'grab'; this.onHover(n, e.clientX, e.clientY); }
        return;
      }
      const dx = e.clientX - p.x; const dy = e.clientY - p.y; moved += Math.hypot(dx, dy); p.x = e.clientX; p.y = e.clientY;
      if (down.size === 1) { if (moved > slack) { this.cam.x += dx; this.cam.y += dy; el.style.cursor = 'grabbing'; this.onHover(null, 0, 0); this.draw(); } return; }
      const [a, b] = [...down.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y);
      this.cam.x += dx / 2; this.cam.y += dy / 2;
      if (pinch) this.zoom(d / pinch, (a.x + b.x) / 2, (a.y + b.y) / 2);
      pinch = d;
    });
    const up = (e: PointerEvent) => {
      const single = down.size === 1; down.delete(e.pointerId); pinch = 0;
      if (e.type === 'pointerup' && single && moved <= slack) {
        this.onHover(null, 0, 0); if (e.pointerType === 'mouse') { this.onPick(this.find(e.clientX, e.clientY, false)); return; }
        const hit = this.touch(e.clientX, e.clientY); if (typeof hit === 'number') this.near(hit, e.clientX, e.clientY); else this.onPick(hit);
      }
    };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('pointerleave', () => this.onHover(null, 0, 0));
    el.addEventListener('wheel', (e) => { e.preventDefault(); this.onHover(null, 0, 0); this.zoom(Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : 0.0016) * (e.ctrlKey ? 5 : 1)), e.clientX, e.clientY); }, { passive: false });
    el.addEventListener('keydown', (e) => {
      const pan: Record<string, [number, number]> = { ArrowLeft: [60, 0], ArrowRight: [-60, 0], ArrowUp: [0, 60], ArrowDown: [0, -60] };
      if (pan[e.key]) { this.flight++; this.cam.x += pan[e.key][0]; this.cam.y += pan[e.key][1]; this.draw(); e.preventDefault(); }
      else if (e.key === '+' || e.key === '=') this.zoom(1.5); else if (e.key === '-') this.zoom(1 / 1.5); else if (e.key === '0') this.whole();
    });
  }

  // ---- drawing ----
  draw() { if (!this.queued) { this.queued = true; requestAnimationFrame((t) => { this.queued = false; this.paint(t); }); } }

  private paint(now: number) {
    if (this.drawn < 1) { const t = Math.min(1, Math.max(0, now - this.drawStart) / 700); this.drawn = t >= 1 ? 1 : 1 - (1 - t) ** 3; if (this.drawn < 1) this.draw(); }
    const { gl, cam } = this; const focused = this.selected >= 0;
    if (gl && !gl.isContextLost()) {
      const [r, g, b] = this.colors.ground;
      gl.viewport(0, 0, this.canvas.width, this.canvas.height); gl.clearColor(r, g, b, 1); gl.clear(gl.COLOR_BUFFER_BIT);
      const { u } = this.threads; gl.useProgram(this.threads.p);
      gl.uniform2f(u('view'), this.w, this.h); gl.uniform3f(u('cam'), cam.x, cam.y, cam.s);
      for (const c of ['hebrew', 'greek', 'thread']) gl.uniform3fv(u(c), this.colors[c]);
      gl.uniform3fv(u('kin'), this.colors.ink);
      const run = (set: { vao: WebGLVertexArrayObject; n: number }, steps: number, width: number, alpha: number, bend: number, drawn: number) => {
        if (!set.n || alpha <= 0) return;
        gl.uniform1f(u('steps'), steps); gl.uniform1f(u('width'), width); gl.uniform1f(u('alpha'), alpha); gl.uniform1f(u('bend'), bend); gl.uniform1f(u('drawn'), drawn);
        gl.bindVertexArray(set.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 2 * (steps + 1), set.n);
      };
      if (!focused) run(this.ambient, 5, 0.8, Math.min(0.09, 0.015 * Math.max(0.35, cam.s) ** 0.9), 0.94, 1);
      const n = this.active.n;
      if (focused) run(this.active, 20, n < 60 ? 1.6 : 1, n < 60 ? 0.85 : n < 400 ? 0.5 : n < 2000 ? 0.22 : 0.1, 0.86, this.drawn);

      const v = this.nodes.u; gl.useProgram(this.nodes.p);
      gl.uniform2f(v('view'), this.w, this.h); gl.uniform3f(v('cam'), cam.x, cam.y, cam.s);
      gl.uniform1f(v('grow'), this.grow()); gl.uniform1f(v('dpr'), this.dpr); gl.uniform1f(v('focused'), focused ? 1 : 0);
      gl.uniform1f(v('least'), Math.min(0.8, Math.max(0.35, cam.s * 2.5))); gl.uniform1f(v('thin'), Math.min(1, cam.s / 0.32));
      for (const c of ['hebrew', 'greek', 'verse', 'thread', 'ground']) gl.uniform3fv(v(c), this.colors[c]);
      gl.bindVertexArray(this.nodeVao); gl.drawArrays(gl.POINTS, 0, this.size.length);
      gl.bindVertexArray(null);
    }
    this.paintLabels(focused);
  }

  /** Reserves screen space for a label; false if something is already there, and then only `always` reserves the rest. */
  private claim(x: number, y: number, w: number, h: number, always = false) {
    const c = 6; const x0 = Math.max(0, (x / c) | 0); const y0 = Math.max(0, (y / c) | 0);
    const x1 = Math.min(this.cols - 1, ((x + w) / c) | 0); const y1 = Math.min(this.taken.length / this.cols - 1, ((y + h) / c) | 0);
    for (let r = y0; r <= y1; r++) for (let q = x0; q <= x1; q++) if (!always && this.taken[r * this.cols + q]) return false;
    for (let r = y0; r <= y1; r++) this.taken.fill(1, r * this.cols + x0, r * this.cols + x1 + 1);
    return true;
  }
  private measure(font: string, text: string) {
    const k = font + text; let w = this.widths.get(k);
    if (w === undefined) { if (this.widths.size > 20000) this.widths.clear(); this.ctx.font = font; w = this.ctx.measureText(text).width; this.widths.set(k, w); }
    return w;
  }

  private paintLabels(focused: boolean) {
    const { ctx, g, cam, lang } = this; const W = g.wordCount; const grow = this.grow();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); ctx.clearRect(0, 0, this.w, this.h);
    this.cols = Math.ceil(this.w / 6) + 1; const rows = Math.ceil(this.h / 6) + 1;
    if (this.taken.length !== this.cols * rows) this.taken = new Uint8Array(this.cols * rows); else this.taken.fill(0);
    this.marks = [];
    this.paintMap(focused);
    ctx.lineJoin = 'round'; ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
    const ui = lang === 'ja' ? '"Zen Kaku Gothic New", sans-serif' : '"Alegreya Sans", sans-serif';
    const write = (text: string, font: string, x: number, y: number, color: string) => {
      ctx.font = font; ctx.strokeStyle = this.css.ground; ctx.lineWidth = 3.5; ctx.fillStyle = color; ctx.strokeText(text, x, y); ctx.fillText(text, x, y);
    };
    const word = (i: number, must: boolean) => {
      let x = g.xy[i * 2] * cam.s + cam.x; const y = g.xy[i * 2 + 1] * cam.s + cam.y;
      if (x < -60 || y < -30 || x > this.w + 60 || y > this.h + 30) return;
      const r = this.size[i] * grow; const main = this.selected === i; const god = g.role(i) === 2;
      const px = main ? 24 : god ? Math.round(Math.min(30, Math.max(Math.min(17, 9 + cam.s * 22), r * 1.5))) : Math.round(Math.min(22, Math.max(must ? 14 : 11, r * 1.5)));
      const font = `${px}px ${g.isGreek(i) ? '"Gentium Plus"' : '"Noto Serif Hebrew"'}, serif`;
      const text = g.words.lemma[i]; const w = this.measure(font, text);
      const small = must || r > (god ? 7 : 13); const gloss = small ? g.gloss(i, lang) : ''; const gf = `${main ? 14 : 12}px ${ui}`;
      const gw = small ? this.measure(gf, gloss) : 0;
      let top = y + Math.max(r, must ? 5 : 0) + 2; const h = px * 1.25 + (small ? 14 : 0); const bw = Math.max(w, gw);
      if (god && !focused && cam.s < 0.25) { // on a small screen the six names stand a little further apart than their dots
        const [wx, wy] = this.at(i); x = cam.x + Math.sign(wx) * Math.max(Math.abs(wx) * cam.s, 27); top = cam.y + Math.sign(wy) * Math.max(Math.abs(wy) * cam.s, Math.abs(wy) > 100 ? 26 : 9) - px * 0.62;
      }
      // All six names of God are always written, and no name of a place covers their dots.
      if (god) this.claim(x - r, y - r, 2 * r, 2 * r, true);
      if (!this.claim(x - bw / 2 - 2, top, bw + 4, h, main || god) && !main && !god) return;
      this.marks.push([i, x - bw / 2, top, bw, h]);
      write(text, font, x, top + px * 0.62, this.css.ink);
      if (small) write(gloss, gf, x, top + px * 1.25 + 6, this.css.muted);
    };
    const verse = (v: number, must: boolean) => {
      const i = W + v; const x = g.xy[i * 2] * cam.s + cam.x; const y = g.xy[i * 2 + 1] * cam.s + cam.y;
      if (x < -60 || y < -20 || x > this.w + 60 || y > this.h + 20) return;
      const main = this.selected === i; const font = `${main ? '700 17' : must ? '500 13' : '12'}px ${ui}`;
      const text = g.verseLabel(v, lang, !main); const w = this.measure(font, text); const h = main ? 20 : 14;
      const top = y + Math.max(this.size[i] * grow, must ? 3 : 0) + (main ? 7 : 2);
      const at = main ? Math.max(w / 2 + 8, Math.min(this.w - w / 2 - 8, x)) : x; // the chosen verse is always legible
      if (!this.claim(at - w / 2 - 2, top, w + 4, h) && !main) return;
      this.marks.push([i, at - w / 2, top, w, h]);
      write(text, font, at, top + h / 2, must ? this.css.ink : this.css.muted);
    };

    if (!focused) { for (let i = 0; i < W; i++) if (g.role(i) === 2) word(i, false); this.paintPlaces(ui); }
    if (focused) {
      if (this.selected < W) word(this.selected, true); else verse(this.selected - W, true);
      const words = this.lit.filter((i) => i < W && i !== this.selected).sort((a, b) => this.size[a] - this.size[b]);
      for (const i of words) word(i, true);
    }
    this.paintBooks(ui); this.paintSections(ui);
    if (focused) { for (const i of this.lit) if (i >= W && i !== this.selected) verse(i - W, true); return; }
    if (cam.s < 0.5) return; // from afar, only the names of God and the lands
    // Label what is big enough to read, and always the hundred most used words.
    let n = 0;
    for (const i of this.order) { if (n >= 100 && (this.size[i] * grow < 4.2 || n > 2500)) break; n++; if (g.role(i) !== 2) word(i, false); }
    if (cam.s > 5) {
      const x0 = -cam.x / cam.s; const x1 = (this.w - cam.x) / cam.s; const y0 = -cam.y / cam.s; const y1 = (this.h - cam.y) / cam.s;
      for (let v = 0; v < g.verseCount; v++) { const x = g.xy[(W + v) * 2]; const y = g.xy[(W + v) * 2 + 1]; if (x > x0 && x < x1 && y > y0 && y < y1) verse(v, false); }
    }
  }

  /** The land and its coasts, lines of longitude and latitude, and the outlines of the clusters of words. */
  private paintMap(focused: boolean) {
    const { ctx, cam } = this; const { coast, grid, clusters } = this.g.map;
    const trace = (lines: number[][]) => {
      ctx.beginPath();
      for (const l of lines) for (let i = 0; i < l.length; i += 2) {
        const x = l[i] * cam.s + cam.x; const y = l[i + 1] * cam.s + cam.y; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
      }
    };
    ctx.save(); ctx.lineWidth = 1; ctx.strokeStyle = ctx.fillStyle = this.css.muted;
    trace(grid); ctx.globalAlpha = 0.16; ctx.stroke();
    trace(coast); ctx.globalAlpha = 0.13; ctx.fill('evenodd');
    // The coast shows through the words as a seam.
    ctx.strokeStyle = this.css.ground; ctx.lineWidth = cam.s < 0.25 ? 1.8 : 2.6; ctx.globalAlpha = 0.75; ctx.stroke();
    ctx.strokeStyle = this.css.ink; ctx.lineWidth = 1; ctx.globalAlpha = 0.6; ctx.stroke();
    for (const c of clusters) {
      trace(c.loops); ctx.lineJoin = 'round'; ctx.strokeStyle = this.css[c.greek > 0.5 ? 'greek' : 'hebrew'];
      const k = Math.min(1, Math.max(0.7, cam.s * 3)); for (const [width, alpha] of [[9, 0.12], [5, 0.2], [1.5, 1]]) { ctx.lineWidth = width * k; ctx.globalAlpha = alpha * (focused ? 0.35 : 1); ctx.stroke(); }
    }
    ctx.restore();
  }

  /** Names of lands and towns, the larger first, and first of those the ones with a cluster of words. One that is in the way of
   *  another shifts a little, or waits for more room. On a small screen the names of God crowd the lands just east and west of
   *  Israel, so their names may also stand beside their clusters, on the side away from it. */
  private paintPlaces(ui: string) {
    const { ctx, cam } = this; const size = Math.min(1.5, Math.max(0.75, cam.s ** 0.3 * 1.25)); const small = cam.s < 0.25;
    ctx.save(); ctx.textAlign = 'center'; ctx.strokeStyle = this.css.ground; ctx.fillStyle = this.css.ink; ctx.lineWidth = 4.5;
    for (const n of [...this.g.map.names].sort((a, b) => b.rank - a.rank || (small ? +(b.above !== undefined) - +(a.above !== undefined) : 0))) {
      if (!n.rank && cam.s < 0.2) continue;
      const x = n.x * cam.s + cam.x; const y = n.y * cam.s + cam.y; const px = Math.round((n.rank ? 15 : 12.5) * size); let shift = 0;
      if (n.rank === 2) {
        ctx.beginPath(); ctx.arc(x, y, 3, 0, 7); ctx.fill();
        if (cam.s < 0.62) continue; // the names of God come first until there is room for both
        shift = 14;
      }
      const text = this.lang === 'ja' ? n.ja : n.rank ? n.en.toUpperCase() : n.en;
      ctx.font = `700 ${px}px ${ui}`; ctx.letterSpacing = n.rank ? '0.12em' : '0.02em';
      const w = ctx.measureText(text).width;
      const up = n.above === undefined ? [] : [n.above * cam.s + cam.y];
      const middle = up.map((v) => (v + y) / 2); // of its cluster, whose words end 24 short of either name
      const reach = up.map((v) => Math.min(45 * cam.s, Math.max(0, (y - v) / 2 - 24 * cam.s)));
      const beside = !small || Math.hypot(n.x, n.y) > 450 || Math.abs(n.x) < Math.abs(n.y) ? [] : up.map(() => x + Math.sign(n.x) * (reach[0] + 6 + w / 2));
      const spots = [[x, y + shift], ...up.map((v) => [x, v]), ...beside.flatMap((s) => [0, 0.7, -0.7, 1.4, -1.4].map((k) => [s, middle[0] + k * px])),
        [x, y + shift + 1.3 * px], [x, (up[0] ?? y + shift) - 1.3 * px], ...middle.map((v) => [x, v])];
      const spot = spots.find(([sx, sy]) => this.claim(sx - w / 2 - 3, sy - px * 0.6, w + 6, px * 1.2));
      if (spot) { ctx.strokeText(text, spot[0], spot[1]); ctx.fillText(text, spot[0], spot[1]); }
      if (spot && beside.length) this.claim(x - reach[0], middle[0] - reach[0], 2 * reach[0], 2 * reach[0], true); // no other name covers its cluster
    }
    ctx.restore();
  }

  /** The parts of the Bible, lettered along the outside of the ring. */
  private paintSections(ui: string) {
    const { ctx, cam } = this; const px = Math.round(Math.min(26, Math.max(12, 44 * cam.s))); const r = 1395 * cam.s;
    ctx.save(); ctx.textAlign = 'center'; ctx.font = `700 ${px}px ${ui}`; ctx.fillStyle = this.css.ink; ctx.strokeStyle = this.css.muted; ctx.lineWidth = 1;
    for (const { en, ja, angles: [from, to] } of this.g.map.sections) {
      ctx.beginPath(); ctx.arc(cam.x, cam.y, 1004 * cam.s, from - 0.003, to + 0.003); ctx.stroke();
      const middle = (from + to) / 2; const under = Math.sin(middle) > 0.25; // lettered the other way up along the bottom
      const letters = [...(this.lang === 'ja' ? ja : en)]; const widths = letters.map((c) => ctx.measureText(c).width + px * 0.08);
      let at = -widths.reduce((a, b) => a + b, 0) / 2;
      letters.forEach((c, i) => {
        const turn = (at + widths[i] / 2) / r; at += widths[i]; const a = middle + (under ? -turn : turn);
        ctx.save(); ctx.translate(cam.x + Math.cos(a) * r, cam.y + Math.sin(a) * r); ctx.rotate(a + (under ? -Math.PI / 2 : Math.PI / 2)); ctx.fillText(c, 0, 0); ctx.restore();
      });
    }
    ctx.restore();
  }

  /** Book names stand round the outside of the ring, turned to face it. */
  private paintBooks(ui: string) {
    if (this.cam.s < 0.2) return; // on a small screen, only the parts of the Bible
    const { ctx, cam, g } = this; const font = `500 ${cam.s > 0.6 ? 14 : 12}px ${ui}`; const need = cam.s > 0.6 ? 15 : 12.5;
    let last = -Infinity;
    g.books.forEach((book) => {
      const angle = (book.angles[0] + book.angles[1]) / 2; const r = 1000 + 14 + 4.4 * Math.min(60, Math.max(...book.chapters)) + 14;
      const along = angle * r * cam.s; if (along - last < need) return; last = along;
      const x = Math.cos(angle) * r * cam.s + cam.x; const y = Math.sin(angle) * r * cam.s + cam.y;
      if (x < -80 || y < -80 || x > this.w + 80 || y > this.h + 80) return;
      const flip = Math.cos(angle) < 0; const full = cam.s > 0.6;
      const text = this.lang === 'ja' ? (full ? book.ja : book.jaShort) : full ? book.en : book.enShort;
      ctx.save(); ctx.translate(x, y); ctx.rotate(flip ? angle + Math.PI : angle); ctx.textAlign = flip ? 'right' : 'left';
      ctx.font = font; ctx.strokeStyle = this.css.ground; ctx.lineWidth = 3.5; ctx.fillStyle = this.css.muted; ctx.strokeText(text, 0, 0); ctx.fillText(text, 0, 0); ctx.restore();
    });
  }
}
