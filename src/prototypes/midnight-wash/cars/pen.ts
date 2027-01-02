import { Rng } from '../core/rng';

/** The brush the liveries are painted with (cars/liveries.ts): flat colours, confident shapes, edges a hand wouldn't quite keep straight. Metres, y up. */
export type Pt = readonly [number, number];
export const BRUSH = 'MW Livery', BOLD = 'MW Livery Bold';
interface How { /** Round off every corner. */ soft?: boolean; /** How unsteady the hand is, in metres. */ shake?: number; /** An ink line round it: colour and width. */ ink?: string; w?: number; /** A pull with rounded ends. */ round?: boolean }
interface Words { font?: string; edge?: string; w?: number; turn?: number; lean?: number; max?: number; /** Which of its ends is at x: -1 the one towards -x. */ align?: -1 | 0 | 1; squash?: number }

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
export class Pen {
  readonly rng: Rng; private seed: number; private size = 1;
  constructor(readonly c: CanvasRenderingContext2D, id: string, piece: number, private mirrored: boolean) { let h = 11; for (const q of id) h = (h * 31 + q.charCodeAt(0)) | 0; this.seed = Math.abs(h) % 1000; this.rng = new Rng(this.seed * 8 + (piece === 1 ? 0 : piece)); }
  private noise(x: number): number { const f = (i: number): number => { const s = Math.sin(i * 127.1 + this.seed) * 43758.5453; return s - Math.floor(s) - 0.5; }, i = Math.floor(x), t = x - i, u = t * t * (3 - 2 * t); return f(i) * (1 - u) + f(i + 1) * u; }
  private path(p: readonly Pt[], shake: number, closed: boolean): void {
    const c = this.c, amp = (shake * 2) / this.size, per = 9 * this.size; let s = 0; c.beginPath();
    for (let i = 0, n = p.length; i < n + (closed ? 1 : 0); i++) { const a = p[i % n]!, b = p[(i + 1) % n]!, last = !closed && i === n - 1, d = last ? 0 : Math.hypot(b[0] - a[0], b[1] - a[1]), steps = Math.max(1, Math.min(60, Math.ceil(d * per * 1.5)));
      for (let j = 0; j < (i === n || last ? 1 : steps); j++) { const t = j / steps, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, q = (s + d * t) * per, e = closed && i === n ? 0 : 1; if (e) c.lineTo(x + this.noise(q) * amp, y + this.noise(q + 531) * amp); } s += d; }
    if (closed) c.closePath();
  }
  /** A filled shape. */
  fill(col: string, p: readonly Pt[], o: How = {}): this { const c = this.c; this.path(o.soft ? curve(p, true) : p, o.shake ?? 0.006, true); if (o.ink) { c.lineJoin = 'round'; c.lineWidth = (o.w ?? 0.014) * 2; c.strokeStyle = o.ink; c.stroke(); } c.fillStyle = col; c.fill(); return this; }
  /** Several shapes run into one, with a single line round the lot. */
  mass(col: string, ink: string, w: number, shapes: readonly (readonly Pt[])[]): this { for (const q of shapes) this.fill(ink, q, { ink, w, shake: 0.003 }); for (const q of shapes) this.fill(col, q, { shake: 0.003 }); return this; }
  /** A pull of the brush through some points, its width at each of them in between `w`'s values. */
  pull(col: string, p: readonly Pt[], w: number | readonly number[], o: How = {}): this { return this.fill(col, stroke(p, w, o.round), { shake: 0.004, ...o }); }
  dot(col: string, x: number, y: number, r: number, o: How = {}): this { return this.fill(col, disc(x, y, r), { shake: Math.min(0.006, r * this.size * 0.06), ...o }); }
  oval(col: string, x: number, y: number, a: number, b: number, turn = 0, o: How = {}): this { const p: Pt[] = [], C = Math.cos(turn), S = Math.sin(turn); for (let i = 0; i < 20; i++) { const t = (i / 20) * Math.PI * 2, u = Math.cos(t) * a, v = Math.sin(t) * b; p.push([x + u * C - v * S, y + u * S + v * C]); } return this.fill(col, p, { shake: Math.min(0.005, b * this.size * 0.06), ...o }); }
  /** A circle, or part of one: from `a` to `b` in turns. */
  ring(col: string, x: number, y: number, r: number, w: number, a = 0, b = 1): this { const p: Pt[] = [], n = Math.max(6, Math.round(Math.abs(b - a) * 24)); for (let i = 0; i <= n; i++) { const t = (a + ((b - a) * i) / n) * Math.PI * 2; p.push([x + Math.cos(t) * r, y + Math.sin(t) * r]); } const c = this.c; this.path(p, Math.min(0.004, r * this.size * 0.05), b - a === 1); c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(); return this; }
  box(col: string, x0: number, y0: number, x1: number, y1: number, o: How = {}): this { return this.fill(col, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], o); }
  /** Draw something moved, turned and sized. */
  at(x: number, y: number, size: number, turn: number, job: () => void): this { const c = this.c, was = this.size; c.save(); c.translate(x, y); c.rotate(turn); c.scale(size, size); this.size = was * Math.abs(size); job(); this.size = was; c.restore(); return this; }
  /** The other way round, left to right. */
  flip(job: () => void): this { const c = this.c; c.save(); c.scale(-1, 1); this.mirrored = !this.mirrored; job(); this.mirrored = !this.mirrored; c.restore(); return this; }
  /** Only inside a shape. */
  inside(p: readonly Pt[], job: () => void, soft = false): this { const c = this.c; c.save(); this.path(soft ? curve(p, true) : p, 0.006, true); c.clip(); job(); c.restore(); return this; }
  /** Words, always the right way round. `h`: how tall. */
  text(t: string, x: number, y: number, h: number, col: string, o: Words = {}): this {
    const c = this.c, px = 100, k = h / px; c.save(); c.translate(x, y); c.rotate(o.turn ?? 0); if (this.mirrored) c.scale(-1, 1); c.scale(k * (o.squash ?? 1), -k); if (o.lean) c.transform(1, 0, -o.lean, 1, 0, 0);
    c.font = `${px}px "${o.font ?? BOLD}", "Hiragino Sans", "Yu Gothic", "Noto Sans CJK JP", "Noto Sans JP", sans-serif`; c.textBaseline = 'middle'; const to = (o.align ?? 0) * (this.mirrored ? -1 : 1); c.textAlign = to < 0 ? 'left' : to > 0 ? 'right' : 'center';
    const w = c.measureText(t).width * k * (o.squash ?? 1); if (o.max && w > o.max) c.scale(o.max / w, 1);
    if (o.edge) { c.strokeStyle = o.edge; c.lineWidth = ((o.w ?? 0.014) * 2) / k; c.lineJoin = 'round'; c.strokeText(t, 0, 4); } c.fillStyle = col; c.fillText(t, 0, 4); c.restore(); return this;
  }
  /** One letter under another, as signs are written. */
  column(t: string, x: number, y: number, h: number, col: string, o: Words = {}): this { [...t].forEach((q, i) => this.text(q, x, y - i * h * 1.02, h, col, o)); return this; }
  some(a: number, b: number): number { return a + (b - a) * this.rng.next(); }
}
