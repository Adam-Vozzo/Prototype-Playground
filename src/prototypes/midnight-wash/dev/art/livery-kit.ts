import type { Fit } from './sheet';
import { curve, type Ink, type Pen, type Pt } from './pen';

/** What every set of graphics is made with (livery-art.ts, livery-famous.ts): the colours on the bench, and the marks that turn up on more than one car. */
export type Draw = (p: Pen, f: Fit) => void;
export interface Design { /** One picture right round each half of the car, in the side's metres (Livery.round): it's drawn first, and the others go over it. */ round?: Draw; side?: Draw; top?: Draw; tail?: Draw; nose?: Draw; /** No drops beside the washes: a uniform, a sign. */ neat?: boolean; /** How much of its colour shines by itself. */ glow?: number; /** Only its very brightest colours do (one channel all the way up): little lamps, windows, neon. */ lamps?: boolean }
export const INK = '#1b1730', WHITE = '#faf6ea', CREAM = '#f3e7c6', RED = '#d6361f', CORAL = '#ef6b47', GOLD = '#dfa23a', BRONZE = '#a8692a', YELLOW = '#f6c634', INDIGO = '#26336d', SEA = '#2c6ca6', SKY = '#8fc4d6', FOAM = '#eef3ea', TEAL = '#17908a', ROSE = '#c8336a', GREEN = '#1c5a45';
export const { PI, cos, sin, min, max } = Math, TAU = PI * 2;
/** `n` numbers from `a` to `b`. */
export const span = (a: number, b: number, n: number): number[] => Array.from({ length: n }, (_, i) => a + ((b - a) * i) / (n - 1));
export const polar = (x: number, y: number, r: number, a: number): Pt => [x + cos(a) * r, y + sin(a) * r];
/** Where one thing can sit in the middle of the tail: between the lamps if there's room, or else over the number plate. */
export const middle = (f: Fit): { y: number; w: number; between: boolean } => (f.lampIn > 0.2 ? { y: (f.lampLow + f.lampTop) / 2, w: f.lampIn * 2, between: true } : { y: f.lampLow - 0.13, w: 1.1, between: false });
export const star = (p: Pen, x: number, y: number, r: number, a: number, col: string, o = {}): void => { const q: Pt[] = []; for (let i = 0; i < 10; i++) q.push(polar(x, y, i % 2 ? r * 0.47 : r, a + PI / 2 + (i * PI) / 5)); p.fill(col, q, { shake: r * 0.03, ...o }); };
/** Parallel bands leaning by `lean` metres for each metre up. */
export const bands = (p: Pen, x: number, y0: number, y1: number, lean: number, list: readonly (readonly [string, number])[]): void => { let a = x; for (const [col, w] of list) { if (col) p.fill(col, [[a + y0 * lean, y0], [a + w + y0 * lean, y0], [a + w + y1 * lean, y1], [a + y1 * lean, y1]]); a += w; } };
export const roundel = (p: Pen, x: number, y: number, r: number, n: string, back = WHITE, ink = INK, turn = 0): void => { p.dot(back, x, y, r, { ink, w: r * 0.07 }); p.text(n, x, y, r * 1.18, ink, { max: r * 1.45, turn }); };
export const mirror = (p: Pen, job: () => void): void => { job(); p.flip(job); };
export const checks = (p: Pen, col: string, x0: number, x1: number, y: number, s: number, rows: number): void => { for (let i = 0, n = Math.round((x1 - x0) / s); i < n; i++) for (let j = 0; j < rows; j++) if ((i + j) % 2 === 0) p.box(col, x0 + i * s, y + j * s, x0 + (i + 1) * s, y + (j + 1) * s, { shake: 0.003 }); };

/* ── Big shapes, for designs that run the whole length of the car ── */
/** How high the shoulder is at x. In a design's `round`, anything above it lies on the bonnet, the roof or the boot: that much further in. */
export const shoulder = (f: Fit, x: number): number => (x < f.screen ? f.hood0 + ((f.hood1 - f.hood0) * (x - f.nose)) / (f.screen - f.nose) : x < f.deck ? f.h : f.boot);
/** One sweep of the arm: out of nothing, to its widest, and off to a point. `full`: how far along it's widest. */
export const sweep = (p: Pen, col: Ink, pts: readonly Pt[], w: number, full = 0.4, o = {}): void => { p.pull(col, pts, span(0, 1, 9).map((t) => w * (t < full ? 1 - (1 - t / full) ** 2 : max(0, 1 - ((t - full) / (1 - full)) ** 1.7))), o); };
/** A torn edge from `a` to `b`: claws of paint, every one a little different. `out`: how far they reach to the left of the way there; `lean`: how far along. */
export function ragged(p: Pen, a: Pt, b: Pt, n: number, out: number, lean = 0.5): Pt[] {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), q: Pt[] = [a]; let t = 0;
  for (let i = 0; i < n; i++) { const d = ((i + 1) / n - t) * p.some(0.75, 1.15), u = t + d * lean + lean * 0.4 / n, h = out * p.some(0.45, 1.1); q.push([a[0] + dx * u - (dy / l) * h, a[1] + dy * u + (dx / l) * h]); t = i === n - 1 ? 1 : min(1, t + d); const k = i === n - 1 ? 0 : out * p.some(-0.1, 0.12); q.push([a[0] + dx * t - (dy / l) * k, a[1] + dy * t + (dx / l) * k]); }
  return q;
}
/** A soft-cornered shape. */
export const soft = (...pts: Pt[]): Pt[] => curve(pts, true);
/** A ribbon between two lines, each a smooth curve: how a stripe that follows the body is drawn. */
export const between = (top: readonly Pt[], low: readonly Pt[]): Pt[] => [...curve(top), ...curve(low).reverse()];
