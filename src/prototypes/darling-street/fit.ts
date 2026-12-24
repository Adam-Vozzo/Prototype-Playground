import { ground, strip } from './land';
import { Frame, mixHex, rng, type Mesher, type V3 } from './mesher';
import type { Fit, Front, Goods } from './parade';
import { bench, GREEN, pot } from './props';
import type { Brush, P2 } from './section';
import { M } from './shaders';

/** What a shopfront is given besides its own table. */
export interface Room {
  b?: Brush;
  /** How far there is to go behind the wall, where it has been cut away for the front. Without it everything is painted on the wall. */
  deep?: number;
  /** The awning overhead: its underside, and how far out it comes. */
  over?: [y: number, d: number];
}

// ── Glass ───────────────────────────────────────────────────────────────────
/** Which of the painted rooms have their lights on at night: the same sum as in `surface` in shaders.ts. */
const frac = (v: number) => v - Math.floor(v);
const hash = (x: number, y: number) => { let [a, b, c] = [frac(x * 0.1031), frac(y * 0.1031), frac(x * 0.1031)]; const d = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33); a += d; b += d; c += d; return frac((a + b) * c); };
const LIT = Array.from({ length: 60 }, (_, i) => i + 1).filter((i) => hash(i, 7) > 0.4), DIM = Array.from({ length: 60 }, (_, i) => i + 1).filter((i) => hash(i, 7) < 0.32);
type Rand = () => number;
const pick = <T>(r: Rand, a: readonly T[]) => a[Math.floor(r() * a.length)];
const pane = (m: Mesher, f: Frame, x0: number, y0: number, x1: number, y1: number, z: number, room: number, kind: number = M.SHOP) =>
  m.poly([f.at(x0, y0, z), f.at(x1, y0, z), f.at(x1, y1, z), f.at(x0, y1, z)], '#8fa3b0', kind, [room + 0.02, 0, room + 0.98, 0, room + 0.98, 1, room + 0.02, 1]);

// ── Window displays ─────────────────────────────────────────────────────────
/** A window to be filled: three planes one behind another, `z[0]` at the back, and how thick a thing may be. */
interface Show { m: Mesher; f: Frame; a: number; b: number; lo: number; hi: number; floor: number; z: [number, number, number]; d: number; r: Rand; c: string }
type Layer = 0 | 1 | 2;
/** Colours lose some strength behind glass. */
const soft = (c: string) => mixHex(c, '#93a0aa', 0.2);
/** A flat shape in one of the three planes. Whatever would come over the edge of the window is cut short. */
const shape = (s: Show, p: P2[], l: Layer, c: string, kind: number = M.PLAIN, k = 1) => s.m.poly(p.map(([x, y]) => s.f.at(Math.min(s.b, Math.max(s.a, x)), Math.min(s.hi, y), s.z[l])), soft(c), kind, p.flatMap(([x, y]) => [x * k, y * k]));
const card = (s: Show, x0: number, y0: number, x1: number, y1: number, l: Layer, c: string, kind: number = M.PLAIN, k = 1) => shape(s, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], l, c, kind, k);
const lump = (s: Show, x0: number, y0: number, x1: number, y1: number, l: Layer, c: string) => (s.d ? s.m.box(s.f, Math.max(s.a, x0), y0, s.z[l] - s.d, Math.min(s.b, x1), Math.min(s.hi, y1), s.z[l], soft(c), M.PLAIN, 'bd') : card(s, x0, y0, x1, y1, l, c));
const round = (s: Show, x: number, y: number, r: number, l: Layer, c: string, n = 8, ry = r) => shape(s, Array.from({ length: n }, (_, i): P2 => [x + Math.cos(((i + 0.5) / n) * 6.283) * r, y + Math.sin(((i + 0.5) / n) * 6.283) * ry]), l, c);
/** `n` things evenly across, a little out of place. */
const along = (s: Show, step: number, each: (x: number, i: number, n: number) => void, a = s.a, b = s.b, most = 9) => { const n = Math.max(1, Math.min(most, Math.floor((b - a) / step))); for (let i = 0; i < n; i++) each(a + ((b - a) * (i + 0.5)) / n, i, n); };
const lamp = (s: Show, x: number, y: number, c: string, w = 0.17) => { card(s, x - 0.012, y + 0.2, x + 0.012, s.hi, 1, '#5c5a5c'); shape(s, [[x - w, y], [x + w, y], [x + w * 0.35, y + 0.2], [x - w * 0.35, y + 0.2]], 1, c); card(s, x - w * 0.7, y - 0.045, x + w * 0.7, y, 1, '#ffe7a8'); };
const lamps = (s: Show, c: string, w?: number) => along(s, 0.95, (x) => lamp(s, x, s.hi - 0.5 - s.r() * 0.12, c, w), s.a + 0.1, s.b - 0.1, 3);
/** A pair of shelves across the back, and what stands on each. */
const shelves = (s: Show, at: number[], c: string, each: (y: number, i: number) => void) => at.forEach((t, i) => { const y = s.lo + (s.hi - s.lo) * t; if (y < s.hi - 0.24) { lump(s, s.a + 0.06, y - 0.035, s.b - 0.06, y, 0, c); each(y, i); } });
const bottle = (s: Show, x: number, y: number, h: number, l: Layer, c: string) => { const w = h * 0.15; card(s, x - w, y, x + w, y + h * 0.62, l, c); card(s, x - w * 0.4, y + h * 0.62, x + w * 0.4, y + h, l, c); };
const stand = (s: Show, y: number) => Math.max(s.lo, s.floor + y);

const BOOKS = ['#b5604f', '#d9a94f', '#5f7f8f', '#7f9a72', '#e4d6b4', '#8a6a86', '#cf8a62', '#4f6480', '#c9c2ae'], CLOTH = ['#c98f86', '#8fa3ae', '#d8c79f', '#6f8a7e', '#b8735f', '#e6ddcb', '#7b7896', '#d4b06a'];
const BLOOM = ['#e08a94', '#f0c25a', '#f4ead8', '#c987b4', '#e5764f', '#b7a0d8'], CRUST = ['#d29a55', '#c18345', '#dcae6c', '#b77a44'], WINE = ['#5f7a5a', '#7a4148', '#c9a65c', '#6b5a44', '#93a77a', '#a8c0c4'];

const FIT: Record<Fit, (s: Show) => void> = {
  books(s) {
    const { a, b, lo, r } = s;
    shelves(s, [0.38, 0.7], '#a5845c', (y) => { let x = a + 0.1; const n = Math.max(4, Math.min(9, (b - a) * 3.4)), gap = Math.max(0.3, (b - a - 0.2 - n * 0.115) / Math.max(1, Math.floor(n / 4))); for (let i = 1; x < b - 0.2; i++) { const w = 0.075 + r() * 0.07; card(s, x, y, x + w, y + 0.24 + r() * 0.13, 0, pick(r, BOOKS)); x += w + 0.012 + (i % 5 === 0 ? gap * (0.7 + r() * 0.5) : 0); } });
    lump(s, a + 0.04, lo, b - 0.04, lo + 0.07, 2, '#b8946a');
    along(s, 0.4, (x) => { const w = 0.13 + r() * 0.04, h = 0.34 + r() * 0.12, c = pick(r, BOOKS); card(s, x - w, lo + 0.07, x + w, lo + 0.07 + h, 1, c); if (r() < 0.6) card(s, x - w * 0.65, lo + 0.07 + h * 0.6, x + w * 0.65, lo + 0.07 + h * 0.78, 2, '#efe6d0'); }, a + 0.08, b - 0.08, 6);
  },
  bread(s) {
    const { a, b, lo, r } = s, loaf = (x: number, y: number, w: number, h: number, l: Layer) => shape(s, [[x - w, y], [x + w, y], [x + w * 1.05, y + h * 0.55], [x + w * 0.6, y + h], [x - w * 0.6, y + h], [x - w * 1.05, y + h * 0.55]], l, pick(r, CRUST));
    shelves(s, [0.36, 0.68], '#c8a677', (y, k) => along(s, k ? 0.32 : 0.36, (x) => { if (r() > 0.12) loaf(x + (r() - 0.5) * 0.05, y, k ? 0.115 : 0.145, k ? 0.17 : 0.2, 1); }, a + 0.1, b - 0.1, 8));
    lump(s, a + 0.05, lo, b - 0.05, lo + 0.1, 2, '#e9dcc0');
    along(s, 0.22, (x, i) => round(s, x, lo + 0.14, 0.08, 1, i % 4 === 3 ? '#b5655a' : pick(r, CRUST), 6, 0.065), a + 0.1, b - 0.1, 8);
    const x = r() < 0.5 ? a + 0.3 : b - 0.3; for (let i = 0; i < 4; i++) shape(s, [[x - 0.13 + i * 0.075, lo + 0.42], [x - 0.08 + i * 0.075, lo + 0.42], [x - 0.11 + i * 0.09, lo + 0.9 - (i % 2) * 0.08], [x - 0.16 + i * 0.09, lo + 0.9 - (i % 2) * 0.08]], 2, CRUST[i]);
    shape(s, [[x - 0.13, lo + 0.1], [x + 0.13, lo + 0.1], [x + 0.18, lo + 0.42], [x - 0.18, lo + 0.42]], 2, '#a87f4f');
  },
  cafe(s) {
    const { a, b, hi, r } = s, W = b - a, bar = stand(s, 1.02), flip = r() < 0.5, X = (t: number) => (flip ? b - t * W : a + t * W), span = (t0: number, t1: number): P2 => (flip ? [X(t1), X(t0)] : [X(t0), X(t1)]);
    const [p, q] = span(0.02, 0.8); if (bar > s.lo + 0.12) lump(s, p, s.lo, q, bar - 0.05, 0, pick(r, ['#a77f5a', '#7f8f86', '#c9b594', '#8a6f63'])); lump(s, p - 0.02, bar - 0.05, q + 0.02, bar, 1, '#e8dcc3');
    const [c0, c1] = span(0.1, 0.1 + Math.min(0.32, 0.6 / W)); lump(s, c0, bar, c1, bar + 0.32, 0, '#b9bfc1'); card(s, c0 + 0.06, bar + 0.1, c1 - 0.06, bar + 0.2, 1, '#6e7276');
    along(s, 0.16, (x) => card(s, x - 0.035, bar, x + 0.035, bar + 0.09, 1, '#f1eadb'), ...span(0.48, 0.74), 4);
    const [m0, m1] = span(0.5, 0.94); if (hi - bar > 0.75) { card(s, m0, bar + 0.28, m1, Math.min(hi - 0.1, bar + 0.8), 0, '#4f5a57'); for (let i = 0; i < 3; i++) card(s, m0 + 0.07, Math.min(hi - 0.1, bar + 0.8) - 0.13 - i * 0.12, m0 + (m1 - m0) * (0.55 + r() * 0.32), Math.min(hi - 0.1, bar + 0.8) - 0.1 - i * 0.12, 1, '#e4dcc8'); }
    lamps(s, pick(r, ['#c2714e', '#e0b25c', '#6f8f8a', '#d9d2c0']));
  },
  clothes(s) {
    const { a, b, lo, hi, r } = s, H = Math.min(1.5, hi - lo - 0.12), y = lo + 0.02;
    const [p, q] = r() < 0.5 ? [a + 0.1, a + (b - a) * 0.62] : [b - (b - a) * 0.62, b - 0.1], rail = Math.min(hi - 0.18, lo + H * 1.02);
    card(s, p, rail, q, rail + 0.025, 0, '#8d8a86'); along(s, 0.2, (x) => { const w = 0.07 + r() * 0.03, h = 0.5 + r() * 0.35; shape(s, [[x - w, rail - h], [x + w, rail - h], [x + w * 0.8, rail - 0.03], [x - w * 0.8, rail - 0.03]], 0, pick(r, CLOTH)); }, p, q, 6);
    along(s, 0.95, (x, i) => {
      const k = H / 1.5, c = pick(r, CLOTH), Y = (t: number) => y + t * k, two = r() < 0.4;
      card(s, x - 0.014, y, x + 0.014, Y(0.6), 1, '#7b6a58'); lump(s, x - 0.14, y, x + 0.14, y + 0.03, 1, '#8f7b63');
      if (two) { shape(s, [[x - 0.17, Y(0.78)], [x + 0.17, Y(0.78)], [x + 0.2, Y(1.22)], [x + 0.12, Y(1.32)], [x - 0.12, Y(1.32)], [x - 0.2, Y(1.22)]], 2, c); shape(s, [[x - 0.15, Y(0.2)], [x + 0.15, Y(0.2)], [x + 0.14, Y(0.78)], [x - 0.14, Y(0.78)]], 2, pick(r, CLOTH)); }
      else { shape(s, [[x - 0.26, Y(0.4)], [x + 0.26, Y(0.4)], [x + 0.11, Y(0.95)], [x - 0.11, Y(0.95)]], 2, c); shape(s, [[x - 0.11, Y(0.95)], [x + 0.11, Y(0.95)], [x + 0.17, Y(1.24)], [x + 0.1, Y(1.32)], [x - 0.1, Y(1.32)], [x - 0.17, Y(1.24)]], 2, c); }
      card(s, x - 0.035, Y(1.32), x + 0.035, Y(1.4), 2, '#d9c3a4');
      if (i % 2) lump(s, x + 0.28, lo, x + 0.5 < b ? x + 0.5 : b - 0.04, lo + 0.2, 1, pick(r, CLOTH));
    }, a + 0.05, b - 0.05, 4);
  },
  shoes(s) {
    const { a, b, lo, r } = s, shoe = (x: number, y: number, d: number, l: Layer) => shape(s, (d > 0 ? [0, 1, 2, 3, 4] : [4, 3, 2, 1, 0]).map((i): P2 => [x + d * [-0.15, 0.17, 0.14, -0.02, -0.14][i], y + [0, 0, 0.07, 0.13, 0.19][i]]), l, pick(r, ['#a5704f', '#6b6670', '#c9775a', '#ecd9b0', '#8fa3b4', '#c25a52']));
    shelves(s, [0.44, 0.72], '#cdbfa6', (y) => along(s, 0.46, (x) => { if (r() > 0.15) shoe(x, y, r() < 0.5 ? 1 : -1, 1); }, a + 0.12, b - 0.12, 6));
    along(s, 0.62, (x) => { const h = 0.08 + Math.floor(r() * 3) * 0.13, d = r() < 0.5 ? 1 : -1; lump(s, x - 0.26, lo, x + 0.26, lo + h, 1, pick(r, ['#e2d8c4', '#d9b98a', '#c9d3cc', '#e3c3b2'])); shoe(x - 0.05, lo + h, d, 1); shoe(x + 0.07, lo + h, d, 2); }, a + 0.05, b - 0.05, 5);
  },
  flowers(s) {
    const { a, b, lo, r } = s;
    const bunch = (x: number, y: number, k: number, l: 0 | 1) => {
      const c = pick(r, BLOOM), n = 4 + Math.floor(r() * 2);
      shape(s, [[x - 0.09 * k, y], [x + 0.09 * k, y], [x + 0.13 * k, y + 0.26 * k], [x - 0.13 * k, y + 0.26 * k]], l, pick(r, ['#8b9296', '#b9bfb8', '#a07a58', '#6f8792']));
      shape(s, [[x - 0.12 * k, y + 0.26 * k], [x + 0.12 * k, y + 0.26 * k], [x + 0.24 * k, y + 0.5 * k], [x + 0.1 * k, y + 0.66 * k], [x - 0.12 * k, y + 0.64 * k], [x - 0.24 * k, y + 0.48 * k]], l, pick(r, ['#6f8f58', '#5f7f58', '#86a066']));
      for (let i = 0; i < n; i++) round(s, x + (((i + 0.5) / n) * 0.44 - 0.22) * k, y + (0.44 + (i % 2) * 0.15 + r() * 0.06) * k, (0.055 + r() * 0.02) * k, (l + 1) as Layer, r() < 0.8 ? c : pick(r, BLOOM), 5);
    };
    lump(s, a + 0.06, lo, b - 0.06, lo + 0.42, 0, '#b59a74');
    along(s, 0.52, (x) => bunch(x, lo + 0.42, 1, 0), a + 0.05, b - 0.05, 5);
    along(s, 0.62, (x) => bunch(x + (r() - 0.5) * 0.1, lo, 0.85, 1), a + 0.12, b - 0.12, 4);
  },
  bottles(s) {
    const { a, b, lo, r } = s;
    const wide = b - a > 2.6 ? 1.5 : 1; shelves(s, r() < 0.5 ? [0.36, 0.68] : [0.42, 0.74], '#a07c56', (y) => { let x = a + 0.14 + r() * 0.12; while (x < b - 0.12) { const c = pick(r, WINE), n = 2 + Math.floor(r() * 3), h = 0.3 + r() * 0.07; for (let i = 0; i < n && x < b - 0.12; i++, x += 0.125) bottle(s, x, y, h, 0, c); x += (0.12 + r() * 0.24) * wide; } });
    along(s, 0.8, (x) => { lump(s, x - 0.23, lo, x + 0.23, lo + 0.2, 2, '#c29a68'); for (const e of [-0.13, 0, 0.13]) bottle(s, x + e, lo + 0.12, 0.34, 1, pick(r, WINE)); }, a, b, 3);
  },
  homewares(s) {
    const { a, b, lo, hi, r } = s, top = lo + 0.3; let k = Math.floor(r() * 6);
    lump(s, a + 0.08, top - 0.05, b - 0.08, top, 1, '#b58f63'); for (const x of [a + 0.16, b - 0.2]) card(s, x, lo, x + 0.04, top - 0.05, 1, '#957450');
    along(s, 0.6, (x) => {
      const c = pick(r, [...CLOTH, '#d9a05e', '#8fb0ae']), t = k++ % 6, S = Math.min(1.45, (hi - top) / 0.85), on = (p: P2[], l: Layer, c: string) => shape(s, p.map(([u, v]): P2 => [x + u * S, top + v * S]), l, c);
      if (t === 0) { on([[-0.025, 0], [0.025, 0], [0.025, 0.3], [-0.025, 0.3]], 2, '#8a7f70'); on([[-0.17, 0.28], [0.17, 0.28], [0.1, 0.52], [-0.1, 0.52]], 2, '#f6e2ae'); }
      else if (t === 1) { on([[-0.06, 0], [0.06, 0], [0.12, 0.16], [0.04, 0.32], [-0.04, 0.32], [-0.12, 0.16]], 2, c); for (const [u, v] of [[-0.12, 0.66], [0.02, 0.74], [0.14, 0.62]]) on([[-0.012, 0.32], [0.012, 0.32], [u + 0.035, v], [u, v + 0.07], [u - 0.035, v]], 1, '#86a066'); }
      else if (t === 2) for (let i = 0; i < 3; i++) on([[-0.05, i * 0.075], [0.05, i * 0.075], [0.15 - i * 0.02, 0.075 + i * 0.075], [-0.15 + i * 0.02, 0.075 + i * 0.075]], 2, i % 2 ? '#efe6d6' : c);
      else if (t === 3) { on([[-0.16, 0], [0.16, 0], [0.14, 0.14], [0.18, 0.29], [-0.18, 0.29], [-0.14, 0.14]], 2, c); on([[-0.12, 0.29], [0.13, 0.29], [0.15, 0.36], [-0.15, 0.36]], 2, '#efe6d6'); }
      else if (t === 4) { on([[-0.09, 0], [-0.02, 0], [-0.02, 0.26], [-0.09, 0.26]], 2, '#efe2c4'); on([[0.04, 0], [0.12, 0], [0.12, 0.17], [0.04, 0.17]], 2, c); }
      else { round(s, x, top + 0.19 * S, 0.18 * S, 1, c, 9); round(s, x, top + 0.19 * S, 0.11 * S, 2, '#f0e8d8', 8); }
      if (hi - top > 1.1 && t % 2 === 0) { const y = top + 0.78, w = 0.18 + r() * 0.05; card(s, x - w, y, x + w, Math.min(hi - 0.06, y + 0.46), 0, '#8f7656'); card(s, x - w + 0.045, y + 0.045, x + w - 0.045, Math.min(hi - 0.105, y + 0.415), 1, pick(r, ['#a9c0c4', '#e4c9a0', '#b7c7a2'])); }
    }, a + 0.05, b - 0.05, 5);
  },
  chemist(s) {
    const { a, b, lo, hi, r } = s, x = (a + b) / 2, y = Math.min(hi - 0.32, lo + (hi - lo) * 0.76), k = Math.min(0.3, (b - a) * 0.2);
    shelves(s, [0.12, 0.36], '#e3e2da', (Y) => along(s, 0.17, (q) => { if (r() > 0.12) { const w = 0.045 + r() * 0.03; card(s, q - w, Y, q + w, Y + 0.12 + r() * 0.12, 0, pick(r, ['#efe9dc', '#a9cdd3', '#e6b7a9', '#cfe0c0', '#e9d49a', '#b7bfdc'])); } }, a + 0.1, b - 0.1, 11));
    round(s, x, y, k * 1.2, 1, '#f3f1e8', 10); card(s, x - k * 0.26, y - k * 0.8, x + k * 0.26, y + k * 0.8, 2, '#4f9a72'); card(s, x - k * 0.8, y - k * 0.26, x + k * 0.8, y + k * 0.26, 2, '#4f9a72');
    if (b - a > 1.6) { const q = r() < 0.5 ? a + 0.32 : b - 0.32; card(s, q - 0.22, y - 0.34, q + 0.22, y + 0.24, 1, '#dfe9e2'); card(s, q - 0.17, y - 0.12, q + 0.17, y + 0.19, 2, pick(r, ['#c9dfe6', '#eccfbf', '#e9deae'])); }
  },
  glasses(s) {
    const { a, b, lo, hi, r } = s, H = hi - lo, big = r() < 0.5 ? 0 : 1;
    along(s, 0.62, (x, i) => {
      if (i % 3 === big) { const y = lo + H * 0.52, c = pick(r, ['#5d4a44', '#7a4148', '#4f6480']); card(s, x - 0.26, y - 0.42, x + 0.26, y + 0.42, 0, pick(r, ['#ead9c2', '#cfdde0', '#e3cfc4'])); for (const e of [-0.11, 0.11]) { round(s, x + e, y + 0.06, 0.095, 1, c, 9); round(s, x + e, y + 0.06, 0.07, 2, '#c5dade', 8); } card(s, x - 0.03, y + 0.07, x + 0.03, y + 0.095, 1, c); return; }
      card(s, x - 0.23, lo + 0.1, x + 0.23, hi - 0.12, 0, '#efeae0');
      for (let k = 0; k < 4; k++) { const y = lo + 0.26 + ((H - 0.55) * k) / 3, c = pick(r, ['#5d5a60', '#8a5a44', '#a63f3f', '#4f6480', '#b8923f']); for (const e of [-0.085, 0.085]) round(s, x + e, y, 0.072, 1, c, 6, 0.055); card(s, x - 0.03, y + 0.005, x + 0.03, y + 0.022, 1, c); }
    }, a + 0.04, b - 0.04, 5);
  },
  hair(s) {
    const { a, b, r } = s, y = stand(s, 1.5), rim = pick(r, ['#c9a25a', '#e9dfcb', '#5f5b5e']), seat = pick(r, ['#6b4a48', '#5d6b70', '#a8745c']);
    along(s, 1, (x) => {
      if (y + 0.3 < s.hi) { round(s, x, y, 0.3, 0, rim, 11); round(s, x, y, 0.255, 1, '#c9dbe0', 11); }
      const h = Math.max(s.lo + 0.02, s.floor + 0.5);
      if (h > s.floor + 0.2 && s.lo < s.floor + 0.4) { card(s, x - 0.03, s.lo, x + 0.03, h, 2, '#a5a8a8'); card(s, x - 0.17, s.lo, x + 0.17, s.lo + 0.04, 2, '#a5a8a8'); }
      lump(s, x - 0.24, h, x + 0.24, h + 0.12, 2, seat); shape(s, [[x - 0.19, h + 0.12], [x + 0.19, h + 0.12], [x + 0.21, h + 0.52], [x + 0.13, h + 0.6], [x - 0.13, h + 0.6], [x - 0.21, h + 0.52]], 2, seat);
    }, a, b, 3);
    along(s, 0.14, (x) => bottle(s, x, s.lo, 0.16 + r() * 0.06, 1, pick(r, ['#efe6d6', '#c9a65c', '#93a7a0'])), a + 0.08, a + 0.7, 4);
  },
  cards(s) {
    const { a, b, lo, hi, r } = s, rows = Math.min(4, Math.max(2, Math.floor((hi - lo - 0.3) / 0.38))), step = Math.min(0.42, (hi - lo - 0.25) / rows);
    along(s, 0.44, (x) => { for (let k = 0; k < rows; k++) { if (r() < 0.1) continue; const y = hi - 0.14 - (k + 1) * step + 0.06; card(s, x - 0.17, y, x + 0.17, y + step - 0.09, 1, '#f1ece0'); card(s, x - 0.145, y + (step - 0.09) * 0.38, x + 0.145, y + step - 0.12, 2, pick(r, ['#a9c0c9', '#c9ab8a', '#9db08a', '#d8b98f', '#b9a6a0', '#c2d0d4'])); } }, a + 0.08, b - 0.08, 7);
    if (lo < s.floor + 0.4) lump(s, a + 0.1, lo, b - 0.1, lo + 0.1, 0, '#cfc6b4');
  },
  bank(s) {
    const { a, b, lo, hi, r } = s, y = stand(s, 0.95), hue = pick(r, ['#5f82a8', '#b5564c', '#5c8a78', '#d19a4a']);
    card(s, a, y, b, y + 0.34, 2, '#dfe6e6'); card(s, a, y - 0.07, b, y - 0.02, 2, hue);
    const x = r() < 0.5 ? a + (b - a) * 0.28 : b - (b - a) * 0.28, w = Math.min(0.36, (b - a) * 0.2), top = Math.min(hi - 0.12, y + 1);
    card(s, x - w, Math.max(lo + 0.08, y - 0.3), x + w, top, 0, '#efe9dd'); card(s, x - w + 0.05, y + 0.42, x + w - 0.05, top - 0.05, 1, hue);
    lump(s, a + 0.1, lo, b - 0.1, Math.max(lo + 0.05, y - 0.35), 0, '#b7b3a8');
  },
  toys(s) {
    const { a, b, lo, hi, r } = s, HUE = ['#d9705c', '#e9b84f', '#5f9aa8', '#8fae6a', '#b58ac0'];
    along(s, 0.24, (x, i) => shape(s, [[x - 0.09, hi - 0.06], [x, hi - 0.24], [x + 0.09, hi - 0.06]], 2, HUE[i % 5]), a, b, 14);
    let k = Math.floor(r() * 4);
    along(s, 0.55, (x) => {
      const c = pick(r, HUE), t = k++ % 4;
      if (t === 0) { const F = '#b98a58'; round(s, x, lo + 0.16, 0.16, 1, F, 8); round(s, x, lo + 0.4, 0.12, 1, F, 8); for (const e of [-0.1, 0.1]) round(s, x + e, lo + 0.51, 0.045, 1, F, 5); round(s, x, lo + 0.38, 0.055, 2, '#ead3ac', 6); round(s, x, lo + 0.16, 0.085, 2, '#ead3ac', 7); }
      else if (t === 1) { round(s, x, lo + 0.17, 0.17, 1, c, 10); shape(s, [[x - 0.165, lo + 0.13], [x + 0.165, lo + 0.13], [x + 0.165, lo + 0.21], [x - 0.165, lo + 0.21]], 2, '#f1e7d2'); }
      else if (t === 2) for (const [e, y] of [[-0.12, 0], [0.12, 0], [0, 0.2]]) lump(s, x + e - 0.09, lo + y, x + e + 0.09, lo + y + 0.18, 2, pick(r, HUE));
      else { card(s, x - 0.2, lo + 0.08, x + 0.14, lo + 0.22, 1, c); card(s, x - 0.18, lo + 0.22, x - 0.02, lo + 0.38, 1, pick(r, HUE)); for (const e of [-0.12, 0.07]) round(s, x + e, lo + 0.075, 0.07, 2, '#6b6660', 7); }
      if (hi - lo > 1.2 && t % 2) { const y = lo + 0.72 + r() * 0.25; shape(s, [[x, y - 0.17], [x + 0.13, y + 0.06], [x, y + 0.2], [x - 0.13, y + 0.06]], 0, pick(r, HUE)); card(s, x - 0.012, y - 0.4, x + 0.012, y - 0.17, 0, '#efe6d6'); }
    }, a + 0.04, b - 0.04, 5);
  },
  fruit(s) {
    const { a, b, lo, r } = s, HUE = ['#d8604a', '#e79a45', '#e6c94f', '#8fae55', '#a75a72', '#c7d06a'];
    const tray = (x: number, y: number, w: number, l: 0 | 1) => { const c = pick(r, HUE); shape(s, [[x - w, y + 0.12], [x + w, y + 0.12], [x + w * 0.9, y + 0.22], [x + w * 0.4, y + 0.28], [x - w * 0.4, y + 0.28], [x - w * 0.9, y + 0.22]], l, c); for (let i = 0; i < 3; i++) round(s, x + (((i + 0.5) / 3) * 1.4 - 0.7) * w, y + 0.18 + (i % 2) * 0.05, 0.045, (l + 1) as Layer, mixHex(c, '#fff0c8', 0.35), 4); card(s, x - w, y, x + w, y + 0.13, (l + 1) as Layer, '#b98f5e'); };
    lump(s, a + 0.05, lo, b - 0.05, lo + 0.36, 0, '#a5845c');
    along(s, 0.52, (x, _, n) => tray(x, lo + 0.36, ((b - a) / n) * 0.42, 0), a + 0.05, b - 0.05, 6); along(s, 0.56, (x, _, n) => tray(x, lo + 0.02, ((b - a) / n) * 0.42, 1), a + 0.05, b - 0.05, 6);
    along(s, 0.9, (x) => { const y = s.hi - 0.3; card(s, x - 0.012, y, x + 0.012, s.hi, 1, '#6b6660'); for (const e of [-0.07, 0, 0.07]) shape(s, [[x + e - 0.03, y - 0.26], [x + e + 0.03, y - 0.27], [x + e * 0.4 + 0.03, y], [x + e * 0.4 - 0.03, y]], 1, '#e3c24e'); }, a + 0.1, b - 0.1, 2);
  },
  fish(s) {
    const { a, b, lo, hi, r } = s, y = stand(s, 0.7);
    card(s, a, y + 0.5, b, Math.min(hi, y + 1.1), 0, '#8fb7c2', M.TILE, 2.6);
    lump(s, a + 0.04, lo, b - 0.04, Math.max(lo + 0.05, y), 0, '#cfd8d8'); shape(s, [[a + 0.06, y], [b - 0.06, y], [b - 0.12, y + 0.46], [a + 0.12, y + 0.46]], 1, '#eaf1f0');
    for (const k of [0, 1]) along(s, 0.46, (x) => { const d = r() < 0.5 ? 1 : -1, q = x + (k ? 0.1 : -0.06), Y = y + 0.12 + k * 0.2, c = pick(r, ['#9fb0b8', '#d99a86', '#7f929c', '#c7b18c']); round(s, q, Y, 0.15, 2, c, 8, 0.05); shape(s, d > 0 ? [[q + 0.13, Y], [q + 0.23, Y - 0.05], [q + 0.23, Y + 0.06]] : [[q - 0.23, Y - 0.05], [q - 0.13, Y], [q - 0.23, Y + 0.06]], 2, c); }, a + 0.16, b - 0.2, 6);
    along(s, 0.7, (x) => round(s, x, y + 0.42, 0.045, 2, '#ecd24f', 6), a + 0.1, b - 0.1, 4); if (hi - y > 1.35) lamps(s, '#dfe6e6', 0.14);
  },
  bar(s) {
    const { a, b, r } = s, y = stand(s, 1.08);
    if (s.hi - y > 0.6) { lump(s, a + 0.1, y + 0.3, b - 0.1, y + 0.335, 0, '#8a6644'); let x = a + 0.2; while (x < b - 0.2) { bottle(s, x, y + 0.335, 0.24 + r() * 0.06, 0, pick(r, WINE)); x += 0.12 + (r() < 0.25 ? 0.22 : 0); } }
    if (y > s.lo) lump(s, a + 0.02, s.lo, b - 0.02, y - 0.06, 0, pick(r, ['#7a5742', '#5f6f68', '#8a6a4c'])); lump(s, a, y - 0.06, b, y, 1, '#c09a68');
    const t = a + (b - a) * (0.3 + r() * 0.4); for (const e of [-0.12, 0, 0.12]) { card(s, t + e - 0.018, y, t + e + 0.018, y + 0.16, 1, '#c9a24a'); card(s, t + e - 0.026, y + 0.16, t + e + 0.026, y + 0.3, 1, pick(r, ['#a63f3f', '#4f6480', '#e4d6b4'])); }
    along(s, 0.62, (x) => { const top = Math.max(s.lo + 0.05, y - 0.32); lump(s, x - 0.16, top, x + 0.16, top + 0.05, 2, '#a5744c'); if (s.lo < top - 0.1) { for (const e of [-1, 1]) shape(s, [[x + e * 0.15 - 0.014, s.lo], [x + e * 0.15 + 0.014, s.lo], [x + e * 0.1 + 0.014, top], [x + e * 0.1 - 0.014, top]], 2, '#6b5a4c'); card(s, x - 0.13, s.lo + 0.22, x + 0.13, s.lo + 0.245, 2, '#6b5a4c'); } }, a + 0.1, b - 0.1, 5);
    lamps(s, pick(r, ['#c98a3e', '#8a4a42', '#5c7a70']), 0.14);
  },
  office(s) {
    const { a, b, lo, hi, r } = s, n = Math.max(1, Math.round((b - a) / 1.1)), w = (b - a) / n, c = pick(r, ['#d8d6cc', '#c9d0d0', '#d6cdb9']);
    for (let i = 0; i < n; i++) { const y = lo + (hi - lo) * [0.52, 0.3, 0.64, 0.12][Math.floor(r() * 4)]; card(s, a + i * w + 0.03, y, a + (i + 1) * w - 0.03, hi, 1, c, M.BOARD, 3.4); card(s, a + i * w + 0.03, y - 0.03, a + (i + 1) * w - 0.03, y, 1, mixHex(c, '#6b6660', 0.3)); }
    lump(s, a + 0.08, lo, b - 0.08, lo + 0.06, 0, '#b08d66'); const x = r() < 0.5 ? a + 0.3 : b - 0.3;
    shape(s, [[x - 0.07, lo + 0.06], [x + 0.07, lo + 0.06], [x + 0.1, lo + 0.22], [x - 0.1, lo + 0.22]], 2, '#c98a62'); shape(s, [[x - 0.05, lo + 0.22], [x + 0.05, lo + 0.22], [x + 0.2, lo + 0.42], [x + 0.06, lo + 0.62], [x - 0.12, lo + 0.58], [x - 0.2, lo + 0.38]], 2, '#7f9c62');
  },
  papered(s) {
    const { a, b, lo, hi, r } = s, n = Math.max(1, Math.round((b - a) / 0.95)), w = (b - a) / n, c = pick(r, ['#e2d6ba', '#d5cbb8', '#dcdccf']);
    for (let i = 0; i < n; i++) { const y = lo + 0.03 + (r() < 0.35 ? r() * 0.3 : r() * 0.05); card(s, a + i * w + 0.02, y, a + (i + 1) * w - 0.02, hi, 0, mixHex(c, '#b9a78a', r() * 0.18)); card(s, a + i * w + 0.02, y, a + (i + 1) * w - 0.02, y + 0.035, 1, mixHex(c, '#8a7f70', 0.4)); }
    const x = a + (b - a) * (0.3 + r() * 0.4), y = lo + (hi - lo) * 0.55; card(s, x - 0.12, y, x + 0.12, y + 0.32, 1, '#f1ede2');
  },
};
/** Something quiet for a window nobody has described. */
function plain(s: Show) {
  const { a, b, lo, hi, r } = s, t = r(), x = r() < 0.5 ? a + Math.min(0.35, (b - a) * 0.3) : b - Math.min(0.35, (b - a) * 0.3);
  if (t < 0.3) { const c = pick(r, ['#d9cfb8', '#c5b49a', '#b9c4c2']), y = hi - (hi - lo) * (0.16 + r() * 0.2); card(s, a + 0.02, y, b - 0.02, hi, 1, c); card(s, a + 0.02, y - 0.03, b - 0.02, y, 1, mixHex(c, '#6b6660', 0.35)); }
  else if (t < 0.55) { shape(s, [[x - 0.08, lo], [x + 0.08, lo], [x + 0.12, lo + 0.2], [x - 0.12, lo + 0.2]], 2, '#b98a66'); shape(s, [[x - 0.06, lo + 0.2], [x + 0.06, lo + 0.2], [x + 0.24, lo + 0.45], [x + 0.08, lo + 0.75], [x - 0.13, lo + 0.68], [x - 0.24, lo + 0.42]], 1, '#7f9c62'); }
  else if (t < 0.8) { const y = lo + (hi - lo) * 0.42; card(s, x - 0.2, y, x + 0.2, y + 0.54, 1, '#eee6d6'); card(s, x - 0.15, y + 0.17, x + 0.15, y + 0.49, 2, pick(r, CLOTH)); }
  else along(s, 0.4, () => { const q = a + 0.15 + r() * (b - a - 0.3), h = 0.12 + r() * 0.2; card(s, q - 0.07, lo, q + 0.07, lo + h, 1, pick(r, CLOTH)); }, a, b, 4);
}

/** The highest and the lowest the ground comes against a stretch of wall and behind it, by the frame's own measure. */
function lie(f: Frame, a: number, b: number, back = 0): [hi: number, lo: number] {
  let hi = -9, lo = 9;
  for (const x of [a, (a + b) / 2, b]) for (const z of [0.25, Math.min(0, back)]) { const p = f.at(x, 0, z), y = ground(p[0], p[2]) - f.oy; hi = Math.max(hi, y); if (z > 0) lo = Math.min(lo, y); }
  return [hi, lo];
}

// ── The front itself ────────────────────────────────────────────────────────
type Quad = [x0: number, y0: number, x1: number, y1: number];
/** The part of the wall a front takes the place of, if it can be cut away to look in behind. */
export const opening = (o: Front, w: number): Quad | undefined => ((o.kind ?? 'glass') === 'glass' || o.kind === 'fold' ? [o.from * w, 0, o.to * w, o.top ?? 2.75] : undefined);
/** A flat stretch of wall from y0 to y1 with holes in it, which may not overlap. */
export function pierced(m: Mesher, f: Frame, x0: number, y0: number, x1: number, y1: number, z: number, c: string, kind: number, holes: Quad[]) {
  const put = (a: number, p: number, b: number, q: number) => { if (b - a > 0.001 && q - p > 0.001) m.poly([f.at(a, p, z), f.at(b, p, z), f.at(b, q, z), f.at(a, q, z)], c, kind, [a, p, b, p, b, q, a, q]); };
  let x = x0;
  for (const [a, p, b, q] of [...holes].sort((s, t) => s[0] - t[0])) { put(x, y0, a, y1); put(a, y0, b, p); put(a, q, b, y1); x = b; }
  put(x, y0, x1, y1);
}
/** Upright faces along a plan, left to right. */
const skirt = (m: Mesher, f: Frame, p: P2[], y0: number, y1: number, c: string, kind: number = M.PLAIN) => p.slice(1).forEach(([x, z], i) => { const [u, v] = p[i], l = Math.hypot(x - u, z - v); m.poly([f.at(u, y0, v), f.at(x, y0, z), f.at(x, y1, z), f.at(u, y1, v)], c, kind, [0, 0, l, 0, l, y1 - y0, 0, y1 - y0]); });
const flat = (m: Mesher, f: Frame, p: P2[], y: number, c: string, up: boolean, kind: number = M.PLAIN) => m.poly((up ? p : [...p].reverse()).map(([x, z]) => f.at(x, y, z)), c, kind, undefined, [0, up ? 1 : -1, 0]);

const TILES = 2.4;
/** Glazed tiles on a panel standing out to z, with a chequer or a stripe of the second colour. */
function glazed(m: Mesher, f: Frame, x0: number, y0: number, x1: number, y1: number, z0: number, z: number, [c, c2]: [string, string?], stripe: boolean) {
  m.box(f, x0, y0, z0, x1, y1, z, c, M.PLAIN, 'fbd');
  m.poly([f.at(x0, y0, z), f.at(x1, y0, z), f.at(x1, y1, z), f.at(x0, y1, z)], c, M.TILE, [x0, y0, x1, y0, x1, y1, x0, y1].map((v) => v * TILES));
  if (!c2) return;
  const put = (a: number, p: number, b: number, q: number) => m.poly([f.at(a, p, z + 0.014), f.at(b, p, z + 0.014), f.at(b, q, z + 0.014), f.at(a, q, z + 0.014)], c2, M.PLAIN);
  if (stripe) { put(x0, y1 - 0.13, x1, y1 - 0.05); if (y1 - y0 > 0.9) put(x0, y0 + 0.12, x1, y0 + 0.2); return; }
  const rows = Math.max(1, Math.min(2, Math.round((y1 - y0) / 0.2))), s = Math.min(0.2, (y1 - y0) / rows), n = Math.max(1, Math.round((x1 - x0) / 0.2)), w = (x1 - x0) / n, h = y1 - y0 > 0.9 ? 0.2 : s;
  if (y1 - y0 > 0.9) { for (let y = y0 + 0.2; y < y1 - 0.2; y += 0.44) put((x0 + x1) / 2 - 0.07, y, (x0 + x1) / 2 + 0.07, y + 0.14); return; }
  for (let i = 0; i < n; i++) for (let k = 0; k < rows; k++) if ((i + k) % 2) put(x0 + i * w, y1 - (k + 1) * h, x0 + (i + 1) * w, y1 - k * h);
}
/** Small coloured panes along the top. */
function leaded(m: Mesher, f: Frame, x0: number, y0: number, x1: number, y1: number, z: number, c: string, k: number) {
  const n = Math.max(2, Math.round((x1 - x0) / 0.19)), w = (x1 - x0) / n, HUE = [c, '#e8cf8e', mixHex(c, '#f3ead2', 0.55), '#b8cfc0'];
  m.poly([f.at(x0, y0, z), f.at(x1, y0, z), f.at(x1, y1, z), f.at(x0, y1, z)], '#5d5e63', M.PLAIN);
  const put = (p: P2[], c: string) => m.poly(p.map(([x, y]) => f.at(x, y, z + 0.014)), c, M.PLAIN);
  for (let i = 0; i < n; i++) {
    const a = x0 + i * w + 0.013, b = a + w - 0.026, p = y0 + 0.013, q = y1 - 0.013, mid = (p + q) / 2, e = (a + b) / 2;
    if ((i + k) % 3 === 1) { put([[a, p], [b, p], [b, mid - 0.09], [e, mid - 0.16 > p ? mid - 0.13 : p + 0.03], [a, mid - 0.09]], HUE[2]); put([[e, mid - 0.1], [b, mid], [e, mid + 0.1], [a, mid]], HUE[0]); put([[a, mid + 0.09], [e, mid + 0.13], [b, mid + 0.09], [b, q], [a, q]], HUE[2]); }
    else put([[a, p], [b, p], [b, q], [a, q]], HUE[(i + k) % 4]);
  }
}

/** A glazed door leaf standing at z, handle to the left or right. */
function leaf(m: Mesher, f: Frame, a: number, b: number, y: number, top: number, z: number, c: string, style: number, right: boolean, room: number) {
  const e = Math.min(0.12, (b - a) * 0.14), foot = style === 0 ? 0.16 : style === 1 ? 0.52 : 0.92;
  const over = top - y > 2.4 ? y + 2.12 : 0; // glass over a door that needn't be so tall
  m.box(f, a, y, z - 0.05, b, top, z, c, M.PLAIN, z < 0 ? 'btdlr' : 'btd'); if (over) { pane(m, f, a + e * 0.7, over + 0.08, b - e * 0.7, top - 0.06, z + 0.015, room, M.GLASS); top = over; }
  pane(m, f, a + e, y + foot, b - e, top - e, z + 0.015, room);
  if (style) m.box(f, a + e, y + 0.14, z, b - e, y + foot - 0.12, z + 0.015, mixHex(c, '#3a3338', 0.22), M.PLAIN, 'btdlr');
  else m.box(f, a + e, y + foot + 0.72, z + 0.015, b - e, y + foot + 0.78, z + 0.05, mixHex(c, '#ffffff', 0.25), M.PLAIN, 'b');
  const x = right ? b - e * 0.5 : a + e * 0.5; m.box(f, x - 0.02, y + 0.95, z, x + 0.02, y + 1.25, z + 0.06, '#d9ac52', M.PLAIN, 'btd');
}

/** The space behind a window, closed by painted glass, or by a wall if there's nothing in the way. */
function alcove(m: Mesher, f: Frame, a: number, b: number, lo: number, hi: number, back: number, lip: number, n: number, id: () => number, wall?: string) {
  if (back < 0) {
    const s = '#7d8187', p = (z: number): P2[] => [[a, z], [b, z], [b, back], [a, back]];
    flat(m, f, p(0), lo, '#c9b797', true); flat(m, f, p(lip), hi, s, false); skirt(m, f, [[a, 0], [a, back]], lo, hi, s); skirt(m, f, [[b, back], [b, 0]], lo, hi, s);
  }
  if (wall) m.poly([f.at(a, lo, back), f.at(b, lo, back), f.at(b, hi, back), f.at(a, hi, back)], wall, M.PLAIN);
  else for (let j = 0; j < n; j++) pane(m, f, a + ((b - a) * j) / n, lo, a + ((b - a) * (j + 1)) / n, hi, back, id());
}
interface Laid { doors: P2[]; clear: P2[] }
/** Plate glass, a riser, a door: the usual shopfront, laid out as `form` says or as its place on the street suggests. */
export function shopglass(m: Mesher, f: Frame, x0: number, x1: number, y: number, o: Omit<Front, 'from' | 'to'>, room: Room, r: Rand): Laid {
  const W = x1 - x0, c = o.c, top = y + (o.top ?? 2.75), form = o.form, lite = mixHex(c, '#ffffff', 0.16), deep = room.deep ?? 0, D = Math.min(0.46, deep), cut = deep > 0.15;
  const rooms = r() < 0.78 ? LIT : DIM, id = () => pick(r, rooms), old = !!(o.stall || o.lead || o.tiles || form === 'recess' || form === 'bay');
  const low = o.fit && ['cafe', 'bar', 'clothes', 'cards', 'bank', 'hair', 'office'].includes(o.fit);
  const riser = o.tiles ? pick(r, [0.5, 0.6]) : o.stall ? pick(r, [0.42, 0.5, 0.58]) : old || !low ? pick(r, [0.34, 0.46, 0.56]) : pick(r, [0.12, 0.12, 0.34]);
  const head = top - y < 2.45 ? (o.lead ? 0.42 : 0) : o.lead ? pick(r, [0.5, 0.6]) : old ? pick(r, [0.45, 0.55, 0.66]) : pick(r, [0, 0.42, 0.58, 0.58]), hi = top - (head || 0.07), lo = y + riser, wide = pick(r, [0.07, 0.09, 0.12]), span = pick(r, [1.1, 1.5, 2.1]);
  const bar = (a: number, b: number, p: number, q: number, z1 = 0.13, col = c, z0 = 0) => m.box(f, a, p, z0, b, q, z1, col, M.PLAIN, q - p > 0.1 ? 'btd' : 'bd');
  // Where the door goes: the middle of the bay it was given, or hard against the end.
  const P = o.tiles && W > 2.4 ? 0.26 : 0, X0 = x0 + P, X1 = x1 - P, L = X1 - X0, n = Math.max(2, Math.round(L / 1.7)), at = o.door ?? pick(r, [0.1, 0.5, 0.9]), none = at === -1, only = !none && L < 1.4;
  const dw = only ? L : form === 'split' ? Math.min(1.7, L * 0.55) : Math.min(1.02, L * 0.5), d = Math.min(n - 1, Math.floor(n * at)), cx = only ? (X0 + X1) / 2 : d === 0 ? X0 + dw / 2 + 0.05 : d === n - 1 ? X1 - dw / 2 - 0.05 : X0 + ((d + 0.5) * L) / n;
  let dl = none ? X1 : cx - dw / 2, dr = none ? X1 : cx + dw / 2;
  if (dl - X0 < 0.4) dl = Math.max(X0, Math.min(dl, X0 + 0.05)); if (X1 - dr < 0.4) dr = X1;
  const recess = form === 'recess' && !none, R = cut ? Math.min(0.95, deep) : 0;
  const sl = recess && dl - X0 > 0.8 ? Math.min(0.5, (dl - X0) * 0.4) : 0, sr = recess && X1 - dr > 0.8 ? Math.min(0.5, (X1 - dr) * 0.4) : 0, wins: P2[] = [];
  if (dl - sl - X0 > 0.06) wins.push([X0, dl - sl]); if (X1 - dr - sr > 0.06) wins.push([dr + sr, X1]);
  const main = wins.reduce((s, q, i) => (q[1] - q[0] > (wins[s]?.[1] ?? 0) - (wins[s]?.[0] ?? 0) ? i : s), 0), far = form === 'counter' && wins.length > 1 && r() < 0.5 && wins[1 - main][1] - wins[1 - main][0] > 0.9 ? 1 - main : main;

  // Lintel, transom, piers
  m.box(f, x0 - 0.1, top, 0.02, x1 + 0.1, top + 0.16, 0.18, lite, M.PLAIN, 'b');
  for (const s of P ? [0, 1] : []) glazed(m, f, s ? X1 : x0, y - 0.15, s ? x1 : X0, top, 0.02, 0.1, o.tiles!, false);
  m.box(f, X0, hi, 0, X1, hi + 0.07, 0.12, c, M.PLAIN, cut ? 'bd' : 'b');
  if (head) {
    const step = pick(r, [0.55, 0.9, 1.4]), k = Math.max(1, Math.round(L / step)), w = L / k;
    for (let i = 0; i < k; i++) if (o.lead) leaded(m, f, X0 + i * w + 0.03, hi + 0.07, X0 + (i + 1) * w - 0.03, top, 0.05, o.lead, i); else pane(m, f, X0 + i * w + 0.03, hi + 0.07, X0 + (i + 1) * w - 0.03, top, 0.05, id(), M.GLASS);
    for (let i = 0; i <= k; i++) bar(Math.max(X0, X0 + i * w - 0.03), Math.min(X1, X0 + i * w + 0.03), hi + 0.07, top, 0.1);
  }

  // Windows
  wins.forEach(([a, b], i) => {
    const w = b - a, bay = form === 'bay' && i === main && w > 1.1, hatch = form === 'counter' && i === far, back = cut ? -D : 0.07, [up, down] = lie(f, a, b, back), sill = Math.max(hatch ? y + 0.98 : lo, Math.min(up + 0.09, hi - 1)), foot = Math.min(y, down) - 0.15, face = o.stall ?? c;
    if (w < 0.32) { bar(a, b, y, hi); return; }
    const plan: P2[] = bay ? [[a, 0], [a + 0.2, 0.26], [b - 0.2, 0.26], [b, 0]] : [];
    // Riser
    if (bay) { skirt(m, f, plan, foot, sill, face, o.stall ? M.RENDER : M.PLAIN); flat(m, f, [...plan].reverse(), sill, lite, true); }
    else if (o.tiles && !hatch) glazed(m, f, a, foot, b, sill, 0, 0.11, o.tiles, r() < 0.35);
    else m.box(f, a, foot, 0, b, sill, 0.11, face, o.stall ? M.RENDER : hatch ? M.BOARD : M.PLAIN, 'bd');
    if (!bay && !o.tiles && riser > 0.3) bar(a, b, sill - 0.05, sill + 0.015, 0.15, lite, 0.1);
    const k = Math.max(1, Math.round(w / span)), lw = w / k;
    alcove(m, f, a, b, sill, hi, back, bay ? 0 : 0.12, k, id, hatch ? pick(r, ['#b79c78', '#a3a08c', '#c2a58c']) : undefined);
    const z: Show['z'] = bay ? (cut ? [-D + 0.08, 0, 0.16] : [0.1, 0.15, 0.2]) : cut ? [-D + 0.08, -D * 0.52, -0.05] : [0.085, 0.1, 0.115];
    const show: Show = { m, f, a: a + (bay ? 0.2 : wide / 2 + 0.02), b: b - (bay ? 0.2 : wide / 2 + 0.02), lo: sill + 0.012, hi: hi - 0.01, floor: y, z, d: cut ? 0.06 : 0, r, c };
    if (show.b - show.a > 0.3) (o.fit ? FIT[o.fit] : plain)(show);
    // Bars and posts
    if (bay) {
      for (const [p, q, t] of [[plan[0], plan[1], 1], [plan[2], plan[3], 1]] as [P2, P2, number][]) m.poly([f.at(p[0], sill, p[1]), f.at(q[0], sill, q[1]), f.at(q[0], hi, q[1]), f.at(p[0], hi, p[1])], '#8fa3b0', M.SHOP, ((u) => [u + 0.02, 0, u + 0.98, 0, u + 0.98, t, u + 0.02, t])(id()));
      for (const [x, q] of plan) m.rod(f.at(x, y, q), f.at(x, hi, q), 0.04, 0.04, c, 4);
      const lid: P2[] = [[a - 0.05, 0.02], [a + 0.17, 0.32], [b - 0.17, 0.32], [b + 0.05, 0.02]]; skirt(m, f, lid, hi, hi + 0.12, lite); flat(m, f, [...lid].reverse(), hi, c, false);
      const s = hi + 0.12, roof = '#8f9698'; m.poly([f.at(...at3(lid[1], s)), f.at(...at3(lid[2], s)), f.at(b - 0.05, s + 0.2, 0.135), f.at(a + 0.05, s + 0.2, 0.135)], roof, M.PLAIN); m.poly([f.at(...at3(lid[0], s)), f.at(...at3(lid[1], s)), f.at(a + 0.05, s + 0.2, 0.135)], roof, M.PLAIN); m.poly([f.at(...at3(lid[2], s)), f.at(...at3(lid[3], s)), f.at(b - 0.05, s + 0.2, 0.135)], roof, M.PLAIN);
      for (let j = 1; j < k; j++) bar(a + j * lw - 0.02, a + j * lw + 0.02, sill, hi, 0.27, c, 0.23);
    } else {
      for (let j = 0; j <= k; j++) if (!hatch || j === 0 || j === k) bar(Math.max(a, a + j * lw - wide / 2), Math.min(b, a + j * lw + wide / 2), sill, hi);
      if (hatch) {
        m.box(f, a - 0.04, sill - 0.03, 0.02, b + 0.04, sill + 0.03, 0.36, '#c9a878', M.PLAIN, 'b');
        for (const e of [a + 0.2, b - 0.2]) m.poly([f.at(e, sill - 0.03, 0.11), f.at(e, sill - 0.03, 0.32), f.at(e, sill - 0.26, 0.11)], c, M.PLAIN);
        const p = f.at(a + 0.04, hi - 0.02, 0.135), q = f.at(b - 0.04, hi - 0.02, 0.135), u = f.at(b - 0.04, hi + 0.1, 0.62), v = f.at(a + 0.04, hi + 0.1, 0.62); m.poly([v, u, q, p], lite, M.BOARD);
        for (const [s, t] of [[v, a], [u, b]] as [V3, number][]) m.rod(f.at(t, hi - 0.5, 0.12), s, 0.012, 0.012, '#8d8a86', 3);
        for (const [x, h, col] of [[0.2, 0.2, '#e9dfc8'], [0.32, 0.14, '#c98a62'], [0.8, 0.17, '#a9c0b4']] as [number, number, string][]) m.rod(f.at(a + x * w, sill + 0.03, 0.22), f.at(a + x * w, sill + 0.03 + h, 0.22), 0.06, 0.05, col, 6);
      }
    }
  });
  if (none) return { doors: [], clear: [] };

  // The door
  const style = old ? pick(r, [1, 1, 2]) : pick(r, [0, 0, 1]), right = r() < 0.5, step = '#c5b9a4', [up, down] = lie(f, dl - sl, dr + sr, recess ? -R : -0.17), Y = Math.max(y + 0.05, Math.min(up + 0.035, y + 0.6));
  const sills = (a: number, b: number, z0: number) => { m.box(f, a + 0.014, Math.min(y, down) - 0.15, z0, b - 0.014, Y, 0.16, step, M.STONE, 'bd'); if (Y - down > 0.3) m.box(f, a + 0.014, down - 0.15, 0.16, b - 0.014, (Y + down) / 2, 0.45, step, M.STONE, 'bd'); };
  const leaves = (a: number, b: number, lo: number, hi: number, z: number) => { if (form === 'split') { leaf(m, f, a, (a + b) / 2 - 0.006, lo, hi, z, c, style, true, id()); leaf(m, f, (a + b) / 2 + 0.006, b, lo, hi, z, c, style, false, id()); } else leaf(m, f, a, b, lo, hi, z, c, style, right, id()); };
  if (!recess) {
    const z = cut ? -0.12 : 0.06; sills(dl, dr, cut ? -0.17 : 0);
    bar(dl, dl + 0.06, y, hi); bar(dr - 0.06, dr, y, hi);
    if (cut) { flat(m, f, [[dl, 0.12], [dr, 0.12], [dr, -0.17], [dl, -0.17]], hi, c, false); skirt(m, f, [[dl + 0.06, 0], [dl + 0.06, -0.17]], y, hi, c); skirt(m, f, [[dr - 0.06, -0.17], [dr - 0.06, 0]], y, hi, c); }
    leaves(dl + 0.06, dr - 0.06, Y, hi, z);
    return { doors: [[dl, dr]], clear: [[dl - 0.15, dr + 0.15]] };
  }
  const a = dl - sl, b = dr + sr, floor = o.tiles?.[1] ? o.tiles : pick(r, [['#e6dcc6', '#8d5f52'], ['#ddd6c6', '#6b7078'], ['#d9b48e', '#a4604c'], ['#c98a6c']] as [string, string?][]), face = o.tiles?.[0] ?? o.stall ?? c;
  for (const x of [a, b]) bar(x - 0.05, x + 0.05, y, hi);
  if (cut) {
    const X = (u: number, v: number) => a + (dl - a) * v + (b - a + (dr - dl - b + a) * v) * u, all: P2[] = [[a, 0], [b, 0], [dr, -R], [dl, -R]]; sills(a, b, 0);
    flat(m, f, all, Y, floor[0], true, M.TILE); flat(m, f, [[a, 0.12], [b, 0.12], [b, 0], [dr, -R], [dl, -R], [a, 0]], hi, '#8b8d92', false);
    if (floor[1]) { const nu = Math.max(4, Math.round((b - a) / 0.27)); for (let i = 0; i < nu; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) flat(m, f, ([[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]] as P2[]).map(([u, v]): P2 => [X(u / nu, v / 4), (-R * v) / 4]), Y + 0.013, floor[1], true); }
    for (const [p, q, open] of [[[a, 0], [dl, -R], sl], [[b, 0], [dr, -R], sr]] as [P2, P2, number][]) {
      skirt(m, f, [p, q], Y, open ? lo : hi, open ? face : mixHex(c, '#8b8d92', 0.3), o.tiles && open ? M.TILE : M.PLAIN);
      if (open) { const u = id(); m.poly([f.at(...at3(p, lo)), f.at(...at3(q, lo)), f.at(...at3(q, hi)), f.at(...at3(p, hi))], '#8fa3b0', M.SHOP, [u + 0.02, 0, u + 0.98, 0, u + 0.98, 1, u + 0.02, 1]); const e = p[0] < q[0] ? 0.022 : -0.022; skirt(m, f, [[p[0] + e, p[1]], [q[0] + e, q[1]]], lo - 0.03, lo + 0.05, lite); }
    }
    leaves(dl + 0.013, dr - 0.013, Y, hi, 0.06 - R);
  } else { // painted in perspective
    const z = 0.05, dy = 0.2, uy = 0.1, il = sl ? dl : dl + 0.1, ir = sr ? dr : dr - 0.1, back = (v: number) => y + dy + ((v - y) * (hi - uy - y - dy)) / (hi - y), q = (p: P2[], c: string, kind: number = M.PLAIN, uv?: number[]) => m.poly(p.map(([x, v]) => f.at(x, v, z)), c, kind, uv);
    q([[a, y], [b, y], [ir, back(y)], [il, back(y)]], floor[0], M.TILE); q([[il, back(hi)], [ir, back(hi)], [b, hi], [a, hi]], '#777a80');
    for (const [e, i, open] of [[a, il, sl], [b, ir, sr]] as [number, number, number][]) {
      q([[e, y], [i, back(y)], [i, back(open ? lo : hi)], [e, open ? lo : hi]], mixHex(face, '#5d5f66', 0.25));
      if (open) { const u = id(); q([[e, lo], [i, back(lo)], [i, back(hi)], [e, hi]], '#8fa3b0', M.SHOP, [u + 0.02, 0, u + 0.98, 0, u + 0.98, 1, u + 0.02, 1]); }
    }
    leaves(il, ir, back(y), back(hi), 0.07);
  }
  return { doors: [[dl, dr]], clear: [[a - 0.1, b + 0.1]] };
}
const at3 = ([x, z]: P2, y: number): V3 => [x, y, z];

/** Full-height panes that fold back. */
export function folding(m: Mesher, f: Frame, x0: number, x1: number, y: number, o: Omit<Front, 'from' | 'to'>, room: Room, r: Rand): Laid {
  const top = y + (o.top ?? 2.75), W = x1 - x0, n = Math.max(2, Math.round(W / pick(r, [0.72, 0.85, 0.98]))), w = W / n, head = top - y > 2.45 ? pick(r, [0.44, 0.52, 0.6]) : 0, hi = top - (head || 0.06), deep = room.deep ?? 0, cut = deep > 0.15, D = Math.min(0.5, deep), [up, down] = lie(f, x0, x1, cut ? -D : 0), lo = Math.max(y + 0.13, Math.min(up + 0.06, hi - 1.2)), c = o.c, rooms = r() < 0.8 ? LIT : DIM, id = () => pick(r, rooms);
  const bar = (a: number, b: number, p: number, q: number, z1 = 0.12, col = c) => m.box(f, a, p, 0, b, q, z1, col, M.PLAIN, 'bd');
  m.box(f, x0 - 0.05, top, 0.02, x1 + 0.05, top + 0.1, 0.15, mixHex(c, '#ffffff', 0.12), M.PLAIN, 'b');
  m.box(f, x0, Math.min(y, down) - 0.15, 0, x1, lo, 0.13, c, M.PLAIN, 'bd'); bar(x0, x1, hi, hi + 0.06);
  alcove(m, f, x0, x1, lo, hi, cut ? -D : 0.07, 0.12, Math.ceil(n / 2), id);
  const s: Show = { m, f, a: x0 + 0.08, b: x1 - 0.08, lo: lo + 0.012, hi: hi - 0.01, floor: y, z: cut ? [-D + 0.08, -D * 0.5, -0.05] : [0.082, 0.094, 0.106], d: cut ? 0.06 : 0, r, c };
  (o.fit ? FIT[o.fit] : plain)(s);
  if (head) for (let i = 0, k = Math.ceil(n / 2); i < k; i++) { const a = x0 + (i * W) / k + 0.03, b = x0 + ((i + 1) * W) / k - 0.03; if (o.lead) leaded(m, f, a, hi + 0.06, b, top, 0.05, o.lead, i); else pane(m, f, a, hi + 0.06, b, top, 0.05, id(), M.GLASS); }
  const e = pick(r, [0.028, 0.038]); for (let i = 0; i <= n; i++) bar(Math.max(x0, x0 + i * w - e), Math.min(x1, x0 + i * w + e), lo, top);
  const g = Math.floor(n / 2); m.box(f, x0 + g * w - 0.012, y + 0.95, 0.12, x0 + g * w + 0.012, y + 1.25, 0.16, '#d9ac52', M.PLAIN, 'b');
  return { doors: [[x0 + (g - 1) * w, x0 + (g + 1) * w]], clear: [[x0 + (g - 1) * w, x0 + (g + 1) * w]] };
}

/** Something to see in the windows of a front that's a wall with openings in it, `code` as in `bays`. */
export function dress(m: Mesher, f: Frame, x0: number, x1: number, y: number, o: Omit<Front, 'from' | 'to'>, code: string, r: Rand) {
  const cw = (x1 - x0) / code.length, arch = o.kind === 'arch', top = o.top ?? 2.75;
  [...code].forEach((k, i) => {
    const x = x0 + cw * (i + 0.5), big = arch ? Math.min(cw * 0.34, 0.95) : 0;
    const q = arch ? (k === 'a' ? [big, 0.77, top - big, 0.09] : 0) : k === 'v' ? [cw * 0.4, 0.6, 1.96, 0.095] : k === 'V' ? [cw * 0.45, 0.82, 2.1, 0.085] : k === 'w' ? [Math.min(cw * 0.3, 0.52), 0.74, 1.56, 0.075] : 0;
    if (!q) return;
    const [W, lo, hi, z] = q, all: P2[] = arch || k !== 'w' ? [[x - W, x], [x, x + W]] : [[x - W, x + W]];
    for (const [a, b] of all) if (b - a > 0.45) FIT[o.fit!]({ m, f, a: a + 0.06, b: b - 0.06, lo: y + lo, hi: y + hi, floor: y, z: [z + 0.013, z + 0.026, z + 0.039], d: 0, r, c: o.c });
  });
}

// ── Out on the footpath ─────────────────────────────────────────────────────
/** Half the room each takes along the wall. */
const ROOM: Record<Goods, number> = { rack: 0.6, crates: 0.62, pots: 0.42, board: 0.34, bench: 0.75, stools: 0.55, buckets: 0.55, barrel: 0.32, mat: 0 };
/** A round seat or table top on three legs. */
function perch(m: Mesher, x: number, z: number, h: number, w: number, c: string) {
  const y = ground(x, z), rim = (t: number, q: number, Y: number): V3 => [x + Math.cos(t) * q, y + Y, z + Math.sin(t) * q];
  for (let i = 0; i < 3; i++) m.rod(rim(i * 2.094 + x, w * 0.95, -0.02), rim(i * 2.094 + x, w * 0.5, h), 0.018, 0.018, '#6b5a4c', 3);
  m.rod([x, y + h, z], [x, y + h + 0.04, z], w, w, c, 8); m.poly(Array.from({ length: 8 }, (_, i) => rim(-i * 0.785, w, h + 0.04)), mixHex(c, '#fff6e2', 0.25), M.PLAIN);
}
/** Puts things out along a front, clear of its doors. `f` is the wall's frame, from x0 to x1. */
export function setOut(m: Mesher, f: Frame, x0: number, x1: number, o: Omit<Front, 'from' | 'to'>, laid: Laid, b: Brush | undefined, r: Rand) {
  // Free wall either side of the way in, filled from the outer ends.
  const cut = laid.clear[0] ?? [x1, x1], free: P2[] = [[x0 + 0.05, cut[0] - 0.05], [cut[1] + 0.05, x1 - 0.05]].filter(([p, q]) => q - p > 0.5) as P2[];
  for (const g of o.goods ?? []) {
    if (g === 'mat') { for (const [p, q] of laid.doors.slice(0, 1)) { const c = f.at((p + q) / 2 - 0.42, 0, 0.44), e = f.at((p + q) / 2 + 0.42, 0, 0.44); strip(m, c[0], c[2], e[0], e[2], 0.5, pick(r, ['#8a6f58', '#6f7a78', '#a08463']), M.PLAIN, 0.035); } continue; }
    const h = ROOM[g], slot = free.findIndex(([p, q]) => q - p >= h * 2); if (slot < 0) continue;
    const [p, q] = free[slot], left = slot === 0, x = left ? p + h : q - h; free[slot] = left ? [p + h * 2 + 0.1, q] : [p, q - h * 2 - 0.1]; if (free.length > 1) free.reverse();
    const on = (z: number) => { const [X, , Z] = f.at(x, 0, z); return new Frame(X, ground(X, Z), Z, f.ux, f.uz); }, z = g === 'board' ? 0.58 : g === 'bench' ? 0.42 : 0.4, k = on(z), disc = (dx: number, rad: number) => { const v = k.at(dx, 0, 0); b?.discs.push([v[0], v[2], rad]); };
    if (g === 'rack') {
      if (o.fit === 'clothes' || o.fit === 'shoes' || !o.fit) {
        for (const e of [-0.5, 0.5]) { m.rod(k.at(e, -0.05, 0), k.at(e, 1.42, 0), 0.02, 0.02, '#8d9194', 4); m.rod(k.at(e, 0.04, -0.2), k.at(e, 0.04, 0.2), 0.02, 0.02, '#8d9194', 4); } m.rod(k.at(-0.5, 1.4, 0), k.at(0.5, 1.4, 0), 0.02, 0.02, '#8d9194', 4);
        for (let i = 0; i < 6; i++) { const u = -0.42 + i * 0.165, w = 0.2, l = 0.62 + r() * 0.35; m.poly([k.at(u - 0.03, 1.38 - l, -w), k.at(u + 0.05, 1.38 - l, w), k.at(u + 0.03, 1.36, w * 0.7), k.at(u, 1.36, -w * 0.7)], pick(r, CLOTH), M.PLAIN); }
      } else { // sloping shelves of books, cards or papers
        const c = '#a5845c'; for (const e of [-0.52, 0.5]) m.poly([k.at(e, -0.05, -0.2), k.at(e, -0.05, 0.22), k.at(e, 0.5, 0.22), k.at(e, 1.15, -0.2)], c, M.PLAIN);
        for (const [Y, Z] of [[0.36, 0.14], [0.62, 0], [0.88, -0.14]]) { m.box(k, -0.52, Y - 0.03, Z - 0.14, 0.5, Y, Z + 0.06, c, M.PLAIN, 'bd'); for (let i = 0; i < 5; i++) if (r() > 0.1) { const u = -0.45 + i * 0.19; m.poly([k.at(u, Y, Z + 0.02), k.at(u + 0.15, Y, Z + 0.02), k.at(u + 0.15, Y + 0.22, Z - 0.07), k.at(u, Y + 0.22, Z - 0.07)], pick(r, BOOKS), M.PLAIN); } }
      }
      disc(-0.3, 0.3); disc(0.3, 0.3);
    } else if (g === 'crates') {
      const HUE = ['#d8604a', '#e79a45', '#e6c94f', '#8fae55', '#a75a72'];
      for (const [u, Y] of [[-0.31, 0], [0.31, 0]]) for (const t of [0, 1]) {
        const lo = Y + t * 0.3 - (t ? 0 : 0.05), Z = t ? -0.14 : 0.02, c = pick(r, HUE); m.box(k, u - 0.28, lo, Z - 0.2, u + 0.28, Y + t * 0.3 + 0.24, Z + 0.2, t ? '#c39c69' : '#b08a5a', M.BOARD, 'bd');
        const y = Y + t * 0.3 + 0.24; m.poly([k.at(u - 0.24, y + 0.015, Z + 0.17), k.at(u + 0.24, y + 0.015, Z + 0.17), k.at(u + 0.18, y + 0.09, Z), k.at(u - 0.18, y + 0.09, Z)], c, M.PLAIN); m.poly([k.at(u - 0.18, y + 0.09, Z), k.at(u + 0.18, y + 0.09, Z), k.at(u + 0.24, y + 0.015, Z - 0.17), k.at(u - 0.24, y + 0.015, Z - 0.17)], mixHex(c, '#fff0c8', 0.2), M.PLAIN);
        for (const e of [-0.13, 0.02, 0.15]) m.rod(k.at(u + e, y + 0.02, Z + 0.1), k.at(u + e, y + 0.09, Z + 0.09), 0.055, 0.02, mixHex(c, '#fff0c8', 0.3), 5);
      }
      disc(-0.3, 0.3); disc(0.3, 0.3);
    } else if (g === 'pots') {
      for (const [u, s] of [[-0.24, 0.2], [0.2, 0.16]] as P2[]) { const v = k.at(u, 0, s < 0.18 ? 0.06 : -0.04), Y = ground(v[0], v[2]) - 0.02, c = pick(r, ['#b0694a', '#8b9296', '#d9ccb2', '#6f8a86']); if (b) pot(b, v[0], Y, v[2], s, GREEN, c); else { m.rod([v[0], Y, v[2]], [v[0], Y + s * 1.1, v[2]], s * 0.55, s * 0.8, c, 7); m.blob([v[0], Y + s * 2, v[2]], [s, s * 1.2, s], GREEN[0], 3, 0.3, 6); } b?.discs.push([v[0], v[2], s]); }
    } else if (g === 'board') {
      const c = pick(r, ['#4f5a57', '#6b5648', '#54606e', '#8a5a4a']); for (const s of [1, -1]) { const P = (u: number, t: number, e = 0): V3 => k.at(u, t * 0.86 - 0.02, s * (0.2 - t * 0.17 + e)); m.poly([P(-0.27, 0), P(0.27, 0), P(0.27, 1), P(-0.27, 1)], '#b48a5c', M.PLAIN); m.poly([P(-0.23, 0.12, 0.016), P(0.23, 0.12, 0.016), P(0.23, 0.95, 0.016), P(-0.23, 0.95, 0.016)], c, M.PLAIN); for (let i = 0; i < 3; i++) { const w = 0.1 + r() * 0.08, t = 0.76 - i * 0.2; m.poly([P(-w, t, 0.03), P(w, t, 0.03), P(w, t + 0.06, 0.03), P(-w, t + 0.06, 0.03)], i ? '#ece4d2' : '#e8c878', M.PLAIN); } }
      disc(0, 0.28);
    } else if (g === 'bench') { const v = k.at(0, 0, 0); bench(m, v[0], v[2], Math.atan2(f.ux, -f.uz), 1.35, pick(r, ['#b98f62', '#8f9c8a', '#a5744c']), '#5d5b5c', r() < 0.4); disc(-0.4, 0.3); disc(0.4, 0.3); }
    else if (g === 'stools') { const c = pick(r, ['#c08a4e', '#a6533f', '#6f8a86', '#d8cfbc']); for (const u of [-0.36, 0.02]) { const v = k.at(u, 0, 0.05); perch(m, v[0], v[2], 0.46, 0.17, c); b?.discs.push([v[0], v[2], 0.2]); } const v = k.at(0.36, 0, 0); perch(m, v[0], v[2], 0.64, 0.23, '#d9b27c'); b?.discs.push([v[0], v[2], 0.24]); }
    else if (g === 'buckets') {
      for (const [u, Z] of [[-0.36, -0.06], [0.02, 0.1], [0.38, -0.05]]) { const c = pick(r, BLOOM), t = 0.24 + r() * 0.1; m.rod(k.at(u, -0.04, Z), k.at(u, t, Z), 0.09, 0.125, pick(r, ['#8b9296', '#6f8792', '#b9bfb8']), 6); m.rod(k.at(u, t, Z), k.at(u, t + 0.26, Z), 0.08, 0.18, '#6f8f58', 6); for (let i = 0; i < 5; i++) { const q = i ? 0.12 : 0, X = u + Math.cos(i * 1.257 + u) * q, V = Z + Math.sin(i * 1.257 + u) * q, Y = t + 0.33 - q * 0.4; m.rod(k.at(X, Y - 0.05, V), k.at(X, Y, V), 0.045, 0.07, c, 4); m.poly([0, 1, 2, 3].map((j) => k.at(X + Math.cos(j * 1.571) * 0.07, Y, V + Math.sin(j * 1.571) * 0.07)), mixHex(c, '#fff0c8', 0.35), M.PLAIN); } }
      disc(-0.26, 0.28); disc(0.28, 0.28);
    } else { m.rod(k.at(0, -0.05, 0), k.at(0, 0.4, 0), 0.22, 0.28, '#a5744c', 9); m.rod(k.at(0, 0.4, 0), k.at(0, 0.82, 0), 0.28, 0.22, '#a5744c', 9); m.poly(Array.from({ length: 9 }, (_, i): V3 => k.at(Math.cos(-i * 0.698) * 0.22, 0.82, Math.sin(-i * 0.698) * 0.22)), '#c39c69', M.PLAIN); for (const [Y, R] of [[0.14, 0.258], [0.64, 0.268]]) m.rod(k.at(0, Y, 0), k.at(0, Y + 0.05, 0), R, R, '#6b6a6c', 9); disc(0, 0.3); }
  }
}
/** A small board on two rods, end on to the wall, over the door. */
export function hangOut(m: Mesher, f: Frame, x: number, y: number, top: number, [text, bg, fg]: [string, string, string], b: Brush, over?: Room['over']) {
  const roof = over && over[1] > 0.9 ? over[0] : 0, w = Math.min(1.1, (roof ? over![1] : 1.5) - 0.45), h = 0.36, z0 = 0.3, z1 = z0 + w, lid = roof || top + 0.42, lo = Math.max(y + 2.1, lid - h - 0.2);
  m.box(f, x - 0.02, lo, z0, x + 0.02, lo + h, z1, mixHex(bg, fg, 0.25), M.PLAIN);
  if (!roof) { m.rod(f.at(x, lid, 0), f.at(x, lid, z1 + 0.08), 0.02, 0.02, '#5d5b5c', 4); m.rod(f.at(x, lid - 0.32, 0), f.at(x, lid, 0.32), 0.014, 0.014, '#5d5b5c', 3); }
  for (const z of [z0 + 0.1, z1 - 0.1]) m.rod(f.at(x, lo + h, z), f.at(x, lid, z), 0.012, 0.012, '#5d5b5c', 3);
  const p = f.at(x + 0.036, 0, z1), q = f.at(x - 0.036, 0, z0);
  b.signs.add(new Frame(...p, f.uz, -f.ux), w / 2, lo + 0.025, 0, w - 0.05, h - 0.05, text, bg, fg); b.signs.add(new Frame(...q, -f.uz, f.ux), w / 2, lo + 0.025, 0, w - 0.05, h - 0.05, text, bg, fg);
}
/** Chance that's the same on every visit, from where a front stands. */
export const chance = (f: Frame, x: number) => { const p = f.at(x, 0, 0); return rng(Math.round(p[0] * 37) * 7 + Math.round(p[2] * 41)); };
