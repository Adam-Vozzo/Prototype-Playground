import { Rng } from '../core/rng';
import { veil } from './soak';

/** The brush the liveries are painted with (cars/liveries.ts): confident shapes, washes that run from one colour into another, a contour that swells and thins. cars/soak.ts then lets it all run and dry like watercolour. Metres, y up. */
export type Pt = readonly [number, number];
/** One colour, or a wash of several (Pen.wash, Pen.glow). */
export type Ink = string | CanvasGradient;
export const BRUSH = 'MW Livery', BOLD = 'MW Livery Bold';
interface How { /** Round off every corner. */ soft?: boolean; /** How unsteady the hand is, in metres. */ shake?: number; /** A line round it: colour, and how wide at most. It swells and thins, as a loaded brush does. */ ink?: string; w?: number; /** A pull with rounded ends. */ round?: boolean }
export interface Words { font?: string; edge?: string; w?: number; turn?: number; lean?: number; max?: number; /** Which of its ends is at x: -1 the one towards -x. */ align?: -1 | 0 | 1; squash?: number }

/** Points along a curve through `p`. */
export function curve(p: readonly Pt[], closed = false, n = 9): Pt[] {
  const out: Pt[] = [], m = p.length, at = (i: number): Pt => p[closed ? (i + m) % m : Math.max(0, Math.min(m - 1, i))]!;
  for (let i = 0; i < (closed ? m : m - 1); i++) { const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2);
    for (let j = 0; j < n; j++) { const t = j / n, u = t * t, v = u * t, f = (k: 0 | 1): number => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * v); out.push([f(0), f(1)]); } }
  if (!closed) out.push(p[m - 1]!); return out;
}
/** The outline of a stroke through `p`, its width at each point in between `w`'s values. */
export function stroke(p: readonly Pt[], w: number | readonly number[], round = false): Pt[] {
  const q = curve(p), W = typeof w === 'number' ? [w, w] : w, n = q.length, L: Pt[] = [], R: Pt[] = [];
  for (let i = 0; i < n; i++) { const a = q[Math.max(0, i - 1)]!, b = q[Math.min(n - 1, i + 1)]!, dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, t = (i / (n - 1)) * (W.length - 1), j = Math.min(W.length - 2, Math.floor(t)), h = (W[j]! + (W[j + 1]! - W[j]!) * (t - j)) / 2, [x, y] = q[i]!; L.push([x - (dy / l) * h, y + (dx / l) * h]); R.push([x + (dy / l) * h, y - (dx / l) * h]); }
  const end = (a: Pt, b: Pt): Pt[] => { const x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2, r = Math.hypot(a[0] - b[0], a[1] - b[1]) / 2, s = Math.atan2(a[1] - y, a[0] - x); return [1, 2, 3, 4, 5].map((k) => [x + Math.cos(s - (k * Math.PI) / 6) * r, y + Math.sin(s - (k * Math.PI) / 6) * r] as Pt); };
  return round ? [...L, ...end(L[n - 1]!, R[n - 1]!), ...R.reverse(), ...end(R[n - 1]!, L[0]!)] : [...L, ...R.reverse()];
}
export const disc = (x: number, y: number, r: number): Pt[] => Array.from({ length: 20 }, (_, i) => [x + Math.cos(i * 0.1 * Math.PI) * r, y + Math.sin(i * 0.1 * Math.PI) * r] as Pt);
/** One line of lettering, kept until the rest of the sheet is dry, so it stays sharp. */
export interface Written { t: string; h: number; col: string; o: Words; mirrored: boolean; at: DOMMatrix; clips: readonly (readonly [Path2D, DOMMatrix])[] }
/** An unsteady hand: smooth, and the same every time. */
const HAND = (() => { const r = new Rng(77); return Float32Array.from({ length: 1024 }, () => r.next() - 0.5); })();
const sway = (x: number): number => { const i = Math.floor(x), t = x - i, u = t * t * (3 - 2 * t); return HAND[i & 1023]! * (1 - u) + HAND[(i + 1) & 1023]! * u; };
export class Pen {
  readonly rng: Rng; private seed: number; private size = 1; private clips: (readonly [Path2D, DOMMatrix])[] = [];
  constructor(readonly c: CanvasRenderingContext2D, id: string, piece: number, private letters: Written[]) { let h = 11; for (const q of id) h = (h * 31 + q.charCodeAt(0)) | 0; this.seed = Math.abs(h) % 1000; this.rng = new Rng(this.seed * 8 + piece); }
  private mirrored = false;
  /** The points a hand would have gone through: never quite straight, never a corner that wasn't asked for. */
  private trace(p: readonly Pt[], shake: number, closed: boolean): Pt[] {
    const out: Pt[] = [], amp = (shake * 2) / this.size, per = 7 * this.size; let s = this.seed;
    for (let i = 0, n = p.length; i < (closed ? n : n - 1); i++) { const a = p[i]!, b = p[(i + 1) % n]!, d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d < 1e-6) continue; const steps = amp ? Math.max(1, Math.min(80, Math.ceil(d * per * 4))) : 1;
      for (let j = 0; j < steps; j++) { const t = j / steps, q = (s + d * t) * per; out.push([a[0] + (b[0] - a[0]) * t + sway(q) * amp, a[1] + (b[1] - a[1]) * t + sway(q + 531.3) * amp]); } s += d; }
    if (!closed) out.push(p[p.length - 1]!); return out;
  }
  private path(p: readonly Pt[], closed: boolean): Path2D { const q = new Path2D(); for (const [x, y] of p) q.lineTo(x, y); if (closed) q.closePath(); return q; }
  /** The same shape, a little bigger all round, and not everywhere by as much. */
  private swell(p: readonly Pt[], w: number): Pt[] {
    const n = p.length; let area = 0; for (let i = 0; i < n; i++) { const a = p[i]!, b = p[(i + 1) % n]!; area += a[0] * b[1] - b[0] * a[1]; } const o = area > 0 ? 1 : -1; let s = this.seed * 1.7;
    return p.map(([x, y], i) => { const a = p[(i + n - 1) % n]!, b = p[(i + 1) % n]!, l = Math.hypot(x - a[0], y - a[1]) || 1, m = Math.hypot(b[0] - x, b[1] - y) || 1, ux = (y - a[1]) / l, uy = (a[0] - x) / l, vx = (b[1] - y) / m, vy = (x - b[0]) / m, k = Math.min(3.5, 1 / Math.max(0.05, 1 + ux * vx + uy * vy)); s += l;
      const g = w * Math.max(0.12, 0.85 + 2.1 * sway(s * 3.2 * this.size)) * k * o; return [x + (ux + vx) * g, y + (uy + vy) * g]; });
  }
  /** A wash that runs from one colour to the next on its way from `a` to `b`. */
  wash(a: Pt, b: Pt, ...cols: string[]): CanvasGradient { const g = this.c.createLinearGradient(a[0], a[1], b[0], b[1]); cols.forEach((q, i) => g.addColorStop(i / (cols.length - 1), q)); return g; }
  /** The same, from the middle outwards. */
  glow(x: number, y: number, r: number, ...cols: string[]): CanvasGradient { const g = this.c.createRadialGradient(x, y, 0, x, y, r); cols.forEach((q, i) => g.addColorStop(i / (cols.length - 1), q)); return g; }
  /** A filled shape. */
  fill(col: Ink, p: readonly Pt[], o: How = {}): this { const c = this.c, q = this.trace(o.soft ? curve(p, true) : p, o.shake ?? 0.005, true); if (o.ink) { c.fillStyle = o.ink; c.fill(this.path(this.swell(q, o.w ?? 0.014), true)); } c.fillStyle = col; c.fill(this.path(q, true)); return this; }
  /** A pull of a brush that's running dry: it breaks up into the marks of its own hairs towards the end, and a little at the start. */
  dry(col: Ink, p: readonly Pt[], w: number | readonly number[], from = 0.45): this {
    const q = curve(p), n = q.length, W = typeof w === 'number' ? [w, w] : w, most = Math.max(...W), hairs = Math.max(4, Math.min(16, Math.round(most * this.size * 70))); this.pull(col, q.slice(0, Math.max(2, Math.ceil(n * from))), W.map((v, i) => (i === W.length - 1 ? v * 0.8 : v)).slice(0, Math.max(2, Math.ceil(W.length * from) + 1)), { shake: 0.003 });
    for (let h = 0; h < hairs; h++) { const u = (h + 0.5) / hairs - 0.5, a = Math.floor(n * from * this.some(0.4, 0.9)), b = Math.ceil(n * (from + (1 - from) * this.some(0.25, 1) * (1 - Math.abs(u) * 0.7))), hair: Pt[] = [];
      for (let i = a; i < Math.min(n, b); i++) { const [x, y] = q[i]!, e = q[Math.min(n - 1, i + 1)]!, d = q[Math.max(0, i - 1)]!, l = Math.hypot(e[0] - d[0], e[1] - d[1]) || 1, t = (i / (n - 1)) * (W.length - 1), j = Math.min(W.length - 2, Math.floor(t)), v = (W[j]! + (W[j + 1]! - W[j]!) * (t - j)) * u; hair.push([x - ((e[1] - d[1]) / l) * v, y + ((e[0] - d[0]) / l) * v]); }
      if (hair.length > 2) this.fill(col, stroke(hair.filter((_, i) => i % 3 === 0 || i === hair.length - 1), [(most / hairs) * 1.5, (most / hairs) * 1.25, 0.001]), { shake: 0.002 }); }
    return this;
  }
  /** Several shapes run into one, with a single line round the lot. */
  mass(col: Ink, ink: string, w: number, shapes: readonly (readonly Pt[])[]): this { for (const q of shapes) { this.c.fillStyle = ink; this.c.fill(this.path(this.swell(this.trace(q, 0.003, true), w), true)); } for (const q of shapes) this.fill(col, q, { shake: 0.003 }); return this; }
  /** A pull of the brush through some points, its width at each of them in between `w`'s values. */
  pull(col: Ink, p: readonly Pt[], w: number | readonly number[], o: How = {}): this { return this.fill(col, stroke(p, w, o.round), { shake: 0.004, ...o }); }
  dot(col: Ink, x: number, y: number, r: number, o: How = {}): this { return this.fill(col, disc(x, y, r), { shake: Math.min(0.006, r * this.size * 0.06), ...o }); }
  oval(col: Ink, x: number, y: number, a: number, b: number, turn = 0, o: How = {}): this { const p: Pt[] = [], C = Math.cos(turn), S = Math.sin(turn); for (let i = 0; i < 20; i++) { const t = (i / 20) * Math.PI * 2, u = Math.cos(t) * a, v = Math.sin(t) * b; p.push([x + u * C - v * S, y + u * S + v * C]); } return this.fill(col, p, { shake: Math.min(0.005, b * this.size * 0.06), ...o }); }
  /** A circle, or part of one: from `a` to `b` in turns. */
  ring(col: Ink, x: number, y: number, r: number, w: number, a = 0, b = 1): this { const p: Pt[] = [], n = Math.max(6, Math.round(Math.abs(b - a) * 24)); for (let i = 0; i <= n; i++) { const t = (a + ((b - a) * i) / n) * Math.PI * 2; p.push([x + Math.cos(t) * r, y + Math.sin(t) * r]); } const c = this.c; c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(this.path(this.trace(p, Math.min(0.004, r * this.size * 0.05), b - a === 1), b - a === 1)); return this; }
  box(col: Ink, x0: number, y0: number, x1: number, y1: number, o: How = {}): this { return this.fill(col, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], o); }
  /** Draw something moved, turned and sized. */
  at(x: number, y: number, size: number, turn: number, job: () => void): this { const c = this.c, was = this.size; c.save(); c.translate(x, y); c.rotate(turn); c.scale(size, size); this.size = was * Math.abs(size); job(); this.size = was; c.restore(); return this; }
  /** The other way round, left to right. */
  flip(job: () => void): this { const c = this.c; c.save(); c.scale(-1, 1); this.mirrored = !this.mirrored; job(); this.mirrored = !this.mirrored; c.restore(); return this; }
  /** Draw as if the metal were folded flat: through another set of axes, and only between two corners of these ones. `back`: seen in a mirror, so the words have to be turned round. */
  fold(m: readonly [number, number, number, number, number, number], [x0, y0, x1, y1]: readonly [number, number, number, number], back: boolean, job: () => void): this { const c = this.c, q = new Path2D(); q.rect(x0, y0, x1 - x0, y1 - y0); c.save(); c.clip(q); this.clips.push([q, c.getTransform()]); c.transform(...m); if (back) this.mirrored = !this.mirrored; job(); if (back) this.mirrored = !this.mirrored; this.clips.pop(); c.restore(); return this; }
  /** Only inside a shape. */
  inside(p: readonly Pt[], job: () => void, soft = false): this { const c = this.c, q = this.path(this.trace(soft ? curve(p, true) : p, 0.004, true), true); c.save(); c.clip(q); this.clips.push([q, c.getTransform()]); job(); this.clips.pop(); c.restore(); return this; }
  /** Words, always the right way round. `h`: how tall. They go on last, when everything else is dry, so nothing drawn later covers them. */
  text(t: string, x: number, y: number, h: number, col: string, o: Words = {}): this { const c = this.c; c.save(); c.translate(x, y); c.rotate(o.turn ?? 0); this.letters.push({ t, h, col, o, mirrored: this.mirrored, at: c.getTransform(), clips: [...this.clips] }); c.restore(); return this; }
  /** One letter under another, as signs are written. */
  column(t: string, x: number, y: number, h: number, col: string, o: Words = {}): this { [...t].forEach((q, i) => this.text(q, x, y - i * h * 1.02, h, col, o)); return this; }
  some(a: number, b: number): number { return a + (b - a) * this.rng.next(); }
}
/** Writes one line where the canvas now stands. */
export function letter(c: CanvasRenderingContext2D, { t, h, col, o, mirrored }: Written): void {
  const px = 100, k = h / px; if (mirrored) c.scale(-1, 1); c.scale(k * (o.squash ?? 1), -k); if (o.lean) c.transform(1, 0, -o.lean, 1, 0, 0);
  c.font = `${px}px "${o.font ?? BOLD}", "Hiragino Sans", "Yu Gothic", "Noto Sans CJK JP", "Noto Sans JP", sans-serif`; c.textBaseline = 'middle'; const to = (o.align ?? 0) * (mirrored ? -1 : 1); c.textAlign = to < 0 ? 'left' : to > 0 ? 'right' : 'center';
  const w = c.measureText(t).width * k * (o.squash ?? 1); if (o.max && w > o.max) c.scale(o.max / w, 1);
  if (o.edge) { c.strokeStyle = o.edge; c.lineWidth = ((o.w ?? 0.014) * 2) / k; c.lineJoin = 'round'; c.strokeText(t, 0, 4); } c.fillStyle = col; c.fillText(t, 0, 4); c.fillStyle = veil(c); c.fillText(t, 0, 4);
}
