import * as THREE from 'three';
import { Rng, clamp, lerp } from '../../core/rng';
import type { PlaceId, Rgb } from '../../core/types';
import type { PlaceMix } from '../../paint/mood';
import { Dabs, dabMaterial } from './dabs';
import { OUT, SKY } from './wash';

type U = Record<string, THREE.IUniform>;
type P = [number, number];
/** What a cut-out is: a plain wash, a block with windows, land, snow on land, something catching light. */
const WASH = 0, BLOCK = 1, LAND = 2, SNOW = 3;

/** Flat cut-outs in sky degrees, laid down from the farthest to the nearest. */
class Cut {
  private pos: number[] = []; private look: number[] = []; private index: number[] = [];
  /** Kilometres away: decides how much air lies over it. */
  km = 5; kind = WASH; seed = 0.5;
  /** Lighter or darker than its neighbours, about 0. */
  tone = 0;
  readonly lights = new Dabs();
  set(o: { km?: number; kind?: number; seed?: number; tone?: number }): this { Object.assign(this, { kind: WASH, tone: 0 }, o); return this; }
  private vert(x: number, y: number, up: number): number { this.pos.push(x, y, up); this.look.push(this.km, this.kind, this.seed, this.tone); return this.pos.length / 3 - 1; }
  quad(a: P, b: P, c: P, d: P, low = 0, high = 1): this { const i = this.vert(a[0], a[1], low); this.vert(b[0], b[1], low); this.vert(c[0], c[1], high); this.vert(d[0], d[1], high); this.index.push(i, i + 1, i + 2, i, i + 2, i + 3); return this; }
  /** Standing block: left edge, foot, width, height. */
  block(x: number, y: number, w: number, h: number): this { return this.quad([x, y], [x + w, y], [x + w, y + h], [x, y + h]); }
  /** Thick line. */
  line(a: P, b: P, t: number): this { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = (-dy / l) * t * 0.5, ny = (dx / l) * t * 0.5; return this.quad([a[0] - nx, a[1] - ny], [b[0] - nx, b[1] - ny], [b[0] + nx, b[1] + ny], [a[0] + nx, a[1] + ny], 0.8, 0.9); }
  /** Land from one bearing to another: its top is a function of the bearing. */
  ridge(from: number, to: number, step: number, top: (x: number) => number, floor = -0.4): this {
    let last = -1;
    for (let x = from; x <= to + 1e-6; x += step) { const y = top(x), i = this.vert(x, floor, 0); this.vert(x, Math.max(floor, y), 1); if (last >= 0) this.index.push(last, i, i + 1, last, i + 1, last + 1); last = i; }
    return this;
  }
  disc(x: number, y: number, r: number): this { const c = this.vert(x, y, 0.5); let p = -1; for (let i = 0; i <= 16; i++) { const a = (i / 16) * Math.PI * 2, v = this.vert(x + Math.cos(a) * r, y + Math.sin(a) * r, 0.5 + Math.sin(a) * 0.5); if (p >= 0) this.index.push(c, p, v); p = v; } return this; }
  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.pos), 3)); g.setAttribute('aLook', new THREE.BufferAttribute(new Float32Array(this.look), 4)); g.setIndex(this.index); return g;
  }
}

/** Value noise along a line, for ridges. */
const wave = (seed: number) => { const t = Array.from({ length: 512 }, ((r) => () => r.next())(new Rng(seed))); return (x: number): number => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(t[i & 511]!, t[(i + 1) & 511]!, u); }; };
const WARM: Rgb = [1.35, 0.6, 0.14], AMBER: Rgb = [1.3, 0.38, 0.04], WHITE: Rgb = [0.95, 1.05, 0.85], TEAL: Rgb = [0.12, 0.95, 0.8], RED: Rgb = [1.5, 0.05, 0.05], PINK: Rgb = [1.3, 0.14, 0.5];
/** Aircraft-warning lamp: slow and never quite together. */
const lamp = (c: Cut, r: Rng, x: number, y: number, size = 0.3): void => { c.lights.add(x, y, size, RED, { blink: -r.range(2.6, 3.8), phase: r.next() }); };
/** A light and what the water makes of it. */
const onWater = (c: Cut, x: number, y: number, size: number, col: Rgb, fall = 1): void => { c.lights.add(x, y, size, col); c.lights.add(x, -0.25 - 1.0 * fall - y * 0.25, size * 1.15, [col[0] * 0.6, col[1] * 0.6, col[2] * 0.6], { tall: (1.1 * fall) / (size * 1.15), kind: 1 }); };

/** A town seen across water or fields: a ragged run of blocks, some taller, with a scatter of lit windows. */
function town(c: Cut, r: Rng, from: number, to: number, km: number, h: (x: number) => number, o: { wide?: number; lit?: number; water?: boolean; foot?: number } = {}): void {
  const wide = o.wide ?? 1;
  for (let x = from; x < to;) {
    const w = r.range(0.5, 1.5) * wide, y = Math.max(0.12, h(x) * r.range(0.45, 1.15)), foot = o.foot ?? -0.35; c.set({ km, kind: BLOCK, seed: r.next(), tone: r.range(-0.08, 0.08) }).block(x, foot, w, y - foot);
    if (r.chance(0.3)) c.block(x + w * r.range(0.1, 0.5), y, w * r.range(0.2, 0.4), r.range(0.1, 0.25) * wide);
    if (y > 2.4 && r.chance(0.5)) { c.line([x + w * 0.5, y], [x + w * 0.5, y + 0.7], 0.12); lamp(c, r, x + w * 0.5, y + 0.75, 0.26); }
    for (let i = 0, n = r.int(0, Math.ceil(3 * (o.lit ?? 1))); i < n; i++) { const lx = x + r.next() * w, ly = r.range(0, y * 0.8), col = r.pick([WARM, WARM, AMBER, WHITE, TEAL]), k = r.range(0.35, 1); if (o.water && r.chance(0.35)) onWater(c, lx, Math.min(ly, 0.5), r.range(0.14, 0.24), [col[0] * k, col[1] * k, col[2] * k], r.range(0.5, 1.3)); else c.lights.add(lx, ly, r.range(0.12, 0.2), [col[0] * k, col[1] * k, col[2] * k]); }
    x += w * r.range(0.75, 1.05);
  }
}
/** The great cone, snow down to its shoulders. */
function cone(c: Cut, x: number, half: number, h: number): void {
  const n = wave(31), shape = (a: number): number => { const k = Math.abs(a - x) / half; return h * Math.min(1, Math.pow(Math.max(0, 1 - k), 1.55) * 1.22) + (n(a * 4) - 0.5) * 0.08; };
  c.set({ km: 16, kind: LAND, seed: 0.3 }).ridge(x - half, x + half, 0.4, shape);
  c.set({ km: 16, kind: SNOW, seed: 0.3 }); const w = half * 0.42, line = (a: number): number => h * 0.62 + (n(a * 1.1 + 50) - 0.5) * h * 0.3 + (n(a * 3.4 + 9) - 0.5) * h * 0.16;
  let p: number | null = null; for (let a = x - w; a <= x + w; a += 0.16) { const b = a + 0.16; if (shape(a) > line(a) && shape(b) > line(b)) c.quad([a, line(a)], [b, line(b)], [b, shape(b)], [a, shape(a)], 0, 1); p = b; } void p;
}

function bay(): Cut {
  const c = new Cut(), r = new Rng(101), n = wave(7);
  cone(c, -5, 15, 5.4);
  c.set({ km: 10, kind: LAND, seed: 0.2 }).ridge(-180, 180, 1.2, (x) => 0.5 + n(x * 0.11) * 1.7);
  town(c, r, -180, 180, 7.5, (x) => 0.45 + n(x * 0.16 + 90) * 1.2, { lit: 0.8, water: true });
  const down = (x: number, at: number, w: number): number => Math.exp(-Math.pow((x - at) / w, 2));
  town(c, r, 34, 118, 5.5, (x) => 0.5 + 3.6 * down(x, 78, 16) + 2 * down(x, 52, 6), { lit: 1.3, water: true });
  town(c, r, -150, -72, 5.5, (x) => 0.5 + 3 * down(x, -110, 15), { lit: 1.2, water: true });
  // The bridge: two towers, a sagging cable, hangers, the deck, a necklace of lamps.
  const bx = -33, gap = 19, H = 5.6, deck = 1.15, cable = (x: number): number => { const k = (x - bx) / (gap / 2); return Math.abs(k) <= 1 ? deck + 0.35 + (H - deck - 0.5) * k * k : Math.max(deck, H - 0.15 - (H - deck) * (Math.abs(k) - 1) * 1.15); };
  c.set({ km: 3.4, tone: -0.05 });
  for (let x = bx - 17; x < bx + 17; x += 0.85) c.line([x, deck], [x, Math.max(deck, cable(x))], 0.07);
  for (let x = bx - 17.6; x < bx + 17.6; x += 0.8) c.line([x, cable(x)], [x + 0.82, cable(x + 0.8)], 0.17);
  c.quad([bx - 26, deck - 0.24], [bx + 26, deck - 0.24], [bx + 26, deck + 0.08], [bx - 26, deck + 0.08], 0.7, 0.9);
  for (let x = bx - 25; x <= bx + 25; x += 3.1) if (Math.abs(x - bx) > gap / 2 + 1) c.block(x, -0.3, 0.3, deck);
  for (const s of [-1, 1]) { const x = bx + (s * gap) / 2; for (const k of [-0.34, 0.2]) c.block(x + k, -0.35, 0.26, H + 0.35); for (const y of [deck + 1.2, H - 0.5, deck - 0.4]) c.block(x - 0.34, y, 0.8, 0.26); c.block(x - 0.75, -0.4, 1.6, 0.5); lamp(c, r, x, H + 0.2, 0.36); lamp(c, r, x, H * 0.55, 0.26); }
  for (let x = bx - 16.5; x <= bx + 16.5; x += 1.1) c.lights.add(x, cable(x) + 0.05, 0.17, [0.6, 1.05, 0.85]);
  for (let x = bx - 25; x <= bx + 25; x += 1.6) onWater(c, x, deck + 0.22, 0.17, AMBER, 1.2);
  // A wheel on the far shore, turning colours.
  const wx = 25, wy = 3.1, R = 2.5; c.set({ km: 3.6 }); for (let i = 0; i < 36; i++) { const a = (i / 36) * Math.PI * 2, b = ((i + 1) / 36) * Math.PI * 2; c.line([wx + Math.cos(a) * R, wy + Math.sin(a) * R], [wx + Math.cos(b) * R, wy + Math.sin(b) * R], 0.14); if (i % 3 === 0) c.line([wx, wy], [wx + Math.cos(a) * R, wy + Math.sin(a) * R], 0.075); }
  c.line([wx, wy], [wx - 1.3, -0.3], 0.22).line([wx, wy], [wx + 1.3, -0.3], 0.22).block(wx - 2.4, -0.35, 4.8, 0.6);
  for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2, col = i % 3 === 0 ? PINK : i % 3 === 1 ? TEAL : WARM; c.lights.add(wx + Math.cos(a) * R, wy + Math.sin(a) * R, 0.24, col, { blink: 5, phase: (i % 12) / 12 }); c.lights.add(wx + Math.cos(a) * R * 0.55, wy + Math.sin(a) * R * 0.55, 0.15, [col[0] * 0.6, col[1] * 0.6, col[2] * 0.6], { blink: 5, phase: (i % 12) / 12 + 0.3 }); }
  for (let i = -2; i <= 2; i++) onWater(c, wx + i, 0.2, 0.2, i % 2 ? PINK : TEAL, 1.3);
  // Container cranes with their arms up, and stacked boxes.
  for (const [x, k, up] of [[41, 1.15, 1], [45.5, 1.05, 0], [50, 1.2, 1], [-62, 1.3, 1], [-67.5, 1.2, 1], [-73, 1.05, 0], [128, 1.2, 1], [134, 1.1, 0]] as const) {
    const h = 2.5 * k, w = 1.5 * k, f = x > 0 ? -1 : 1; c.set({ km: 2.9, tone: -0.06 });
    c.line([x, -0.3], [x + w * 0.18, h], 0.2).line([x + w, -0.3], [x + w * 0.82, h], 0.2).line([x + w * 0.05, h * 0.42], [x + w * 0.95, h * 0.42], 0.15).line([x + w * 0.1, h * 0.42], [x + w * 0.85, h], 0.1).line([x - w * 0.5, h], [x + w * 1.4, h], 0.22);
    const root: P = [f > 0 ? x + w : x, h], tip: P = up ? [root[0] + f * 1.5 * k, h + 2.3 * k] : [root[0] + f * 2.6 * k, h + 0.06]; c.line(root, tip, 0.18).line([x + w * 0.5, h], [x + w * 0.5, h + 1.1 * k], 0.16).line([x + w * 0.5, h + 1.1 * k], [lerp(root[0], tip[0], 0.7), lerp(root[1], tip[1], 0.7)], 0.075);
    lamp(c, r, tip[0], tip[1] + 0.1); onWater(c, x + w * 0.5, h * 0.9, 0.24, AMBER, 1.5); c.lights.add(x + w * 0.2, h * 0.45, 0.17, WARM);
  }
  for (const a of [36, -78, 122]) for (let i = 0; i < 26; i++) c.set({ km: 2.9, tone: r.range(-0.14, 0.2), seed: r.next() }).block(a + r.int(0, 17) * 1.05, -0.35, 1, r.int(1, 4) * 0.27);
  // The refinery: stacks, columns, balls, a flare that never goes out.
  for (const o of [92, -98]) { c.set({ km: 3.2 }); for (let i = 0; i < 13; i++) { const x = o + r.range(-9, 9), h = r.range(0.8, 3.4), w = r.range(0.22, 0.6); c.block(x, -0.35, w, h + 0.35); for (let k = 0; k < 4; k++) c.lights.add(x + r.next() * w, r.range(0.1, h), 0.17, r.chance(0.7) ? AMBER : WHITE); if (h > 2.4) lamp(c, r, x + w / 2, h + 0.1, 0.24); } for (let i = 0; i < 4; i++) c.disc(o - 7 + i * 1.7, 0.35, 0.7); c.line([o + 3, -0.3], [o + 3, 4.3], 0.2); c.lights.add(o + 3, 4.75, 0.6, [2.2, 1.05, 0.3], { tall: 1.5, blink: -1.3 }); }
  // Ships at anchor.
  for (const [x, k] of [[-14, 1], [9, 0.8], [62, 1.2], [-52, 0.9], [-125, 1.1], [150, 1]] as const) { c.set({ km: 2.6, tone: -0.1 }).quad([x + 0.3 * k, -0.5], [x + 4.1 * k, -0.5], [x + 4.6 * k, 0.12 * k], [x, 0.06 * k]); c.block(x + 0.5 * k, 0.05, 0.8 * k, 0.75 * k).line([x + 3 * k, 0], [x + 3 * k, 0.75 * k], 0.09); onWater(c, x + 0.9 * k, 0.8 * k, 0.24, WHITE); onWater(c, x + 3 * k, 0.8 * k, 0.18, AMBER); c.lights.add(x + 0.7 * k, 0.4 * k, 0.13, WARM); }
  return c;
}

function inner(): Cut {
  const c = new Cut(), r = new Rng(202), n = wave(17);
  const rows: [number, number, number, number, number][] = [[7.5, 3.2, 6, 1.5, -2], [4.6, 2.6, 9.5, 1.9, -4], [2.7, 1, 8.5, 2.6, -8]];
  rows.forEach(([km, low, high, wide, foot], row) => {
    c.set({ km }).quad([-180, foot - 4], [180, foot - 4], [180, 0.4 - row * 0.5], [-180, 0.4 - row * 0.5]);
    for (let x = -180; x < 180;) {
      const w = r.range(0.7, 1.5) * wide, v = n(x * 0.13 + row * 60), gate = row === 2 ? clamp(Math.abs(x) / 16 - 0.45, 0, 1) : 1, h = (low + (high - low) * Math.pow(v, 1.5) * r.range(0.7, 1.25)) * gate + (row === 2 ? 0 : 0.6);
      c.set({ km, kind: BLOCK, seed: r.next(), tone: r.range(-0.08, 0.1) }).block(x, foot, w, h - foot);
      if (r.chance(0.35)) { const s = w * r.range(0.45, 0.7), a = x + (w - s) * r.next(), e = r.range(0.4, 1.4); c.block(a, h, s, e); if (r.chance(0.6)) { c.line([a + s / 2, h + e], [a + s / 2, h + e + 1.1], 0.12); lamp(c, r, a + s / 2, h + e + 1.15); } }
      else if (h > 3) { c.block(x + w * 0.15, h, w * 0.22, 0.24); if (r.chance(0.3)) lamp(c, r, x + w - 0.1, h + 0.12, 0.24); }
      if (row > 0 && r.chance(0.16)) { const col = r.pick([PINK, TEAL, WHITE, AMBER]); for (let k = 0; k < 4; k++) c.lights.add(x + w * 0.5, h - 0.5 - k * 0.42, 0.28, [col[0] * 0.8, col[1] * 0.8, col[2] * 0.8]); }
      x += w * r.range(0.8, 1.25);
    }
    if (row === 0) { // The lattice tower: orange-lit legs drawing together
      const x = -19, H = 12.6, half = (y: number): number => 0.2 + 2.1 * Math.pow(1 - y / H, 2.4); c.set({ km: 4.2, tone: 0.12 });
      for (let y = 0; y < H - 0.5; y += 0.7) for (const s of [-1, 1]) { c.line([x + s * half(y), y], [x + s * half(y + 0.7), y + 0.7], 0.2); c.line([x + s * half(y), y], [x - s * half(y + 0.7), y + 0.7], 0.085); }
      c.block(x - 1.05, 4.7, 2.1, 0.5).block(x - 0.62, 8.2, 1.24, 0.4).line([x, H - 1], [x, H + 1.6], 0.14); lamp(c, r, x, H + 1.7, 0.4);
      for (let y = 0.4; y < H; y += 0.55) for (const s of [-1, 1]) c.lights.add(x + s * half(y), y, 0.21, [1.4, 0.36, 0.05]);
      for (let k = -3; k <= 3; k++) c.lights.add(x + k * 0.3, 4.95, 0.18, WARM);
    }
  });
  return c;
}

function mountains(): Cut {
  const c = new Cut(), r = new Rng(303);
  const rows: [number, number, number, number, number][] = [[14, 5, 7.5, 0.035, -1], [9, 3.4, 7, 0.05, -2], [6, 1.6, 6.4, 0.07, -4], [4, -0.4, 5.4, 0.085, -7], [2.6, -3, 5.2, 0.1, -50]];
  rows.forEach(([km, low, rise, f, floor], row) => {
    const n = wave(40 + row), top = (x: number): number => { const big = n(x * f + 200), v = 1 - Math.abs(2 * n(x * f * 2.1 + 90) - 1); return low + rise * (0.62 * big + 0.3 * v * big + 0.08 * n(x * 0.9)) + (row > 2 ? Math.pow(n(x * (row === 4 ? 2.6 : 3.7) + 7), 2) * (row === 4 ? 0.62 : 0.3) : 0); };
    c.set({ km, kind: LAND, seed: row * 0.19 }).ridge(-180, 180, row > 2 ? 0.28 : 0.8, top, floor);
    if (row === 1) for (let x = -170; x < 180; x += 17) { // Pylons walking over the ridge
      const y = top(x); c.set({ km: 8 }).line([x - 0.16, y], [x, y + 1.05], 0.09).line([x + 0.16, y], [x, y + 1.05], 0.09).line([x - 0.4, y + 0.72], [x + 0.4, y + 0.72], 0.09); if (r.chance(0.5)) lamp(c, r, x, y + 1.15, 0.22); }
    if (row === 2) for (const [x, w] of [[33, 15], [-52, 11], [108, 16], [-128, 14]] as const) for (let i = 0; i < 110; i++) { // A town down in the valley
      const a = (r.next() + r.next() + r.next()) / 1.5 - 1, col = r.pick([WARM, WARM, AMBER, WHITE, TEAL]), k = r.range(0.25, 0.9); c.lights.add(x + a * w, -1.6 + r.range(-1.1, 1.1) * (1 - Math.abs(a)) + 1.2, r.range(0.11, 0.19), [col[0] * k, col[1] * k, col[2] * k]); }
    if (row === 3) for (let i = 0; i < 26; i++) { const x = r.range(-180, 180); c.lights.add(x, top(x) - r.range(0.8, 2.6), 0.18, WARM); }
  });
  return c;
}

function sea(): Cut {
  const c = new Cut(), r = new Rng(404), n = wave(71);
  const land = (from: number, to: number, km: number, h: number, f: number): ((x: number) => number) => { const top = (x: number): number => { const k = (x - from) / (to - from); return h * Math.pow(Math.max(0, Math.sin(Math.PI * clamp(k, 0, 1))), 0.6) * (0.4 + 0.8 * n(x * f + km * 13)) + (km < 5 ? n(x * 2.9) * 0.16 : 0); }; c.set({ km, kind: LAND, seed: (km * 0.37) % 1 }).ridge(from, to, 0.35, top, -0.32); return top; };
  cone(c, 7, 12, 3.9);
  land(-180, -52, 11, 2.7, 0.13); land(62, 180, 11, 3, 0.12); land(-46, -24, 9, 1.1, 0.2); land(28, 38, 9, 0.8, 0.4);
  land(-170, -70, 6, 3.6, 0.12); land(88, 175, 6, 4.2, 0.12); land(-66, -41, 5, 1.9, 0.18);
  const cape = land(46, 104, 3.6, 3.6, 0.1); land(-140, -84, 3.4, 4, 0.13);
  // The lighthouse at the end of the cape, and rocks off it.
  const lx = 49.5, ly = 1.2; c.set({ km: 3, kind: LAND, seed: 0.7 }).ridge(43, 56, 0.3, (x) => 1.3 * Math.pow(Math.max(0, Math.sin((Math.PI * (x - 43)) / 13)), 0.7) + n(x * 2) * 0.14, -0.35);
  c.set({ km: 1.8, tone: 0.55 }).quad([lx - 0.3, ly - 0.2], [lx + 0.3, ly - 0.2], [lx + 0.2, ly + 1.7], [lx - 0.2, ly + 1.7], 0.6, 1).block(lx - 0.32, ly + 1.7, 0.64, 0.12).block(lx - 0.14, ly + 1.8, 0.28, 0.3);
  c.lights.add(lx, ly + 1.98, 0.75, [2.3, 2.1, 1.4], { blink: 5.2 }).add(lx, ly + 1.98, 0.22, [1.2, 1, 0.6]); c.lights.add(lx, -1.5, 0.8, [1.1, 1, 0.65], { tall: 1.8, kind: 1, blink: 5.2 }); c.lights.add(lx + 1.3, ly + 0.05, 0.18, WARM);
  // Villages along the shore.
  for (const [x, w] of [[-108, 14], [-58, 5], [80, 14], [128, 16], [-150, 12]] as const) for (let i = 0; i < 30; i++) { const a = r.next() * 2 - 1, col = r.pick([WARM, WARM, AMBER, WHITE]), k = r.range(0.4, 1); if (r.chance(0.4)) onWater(c, x + a * w, 0.05, 0.18, [col[0] * k, col[1] * k, col[2] * k], 0.8); else c.lights.add(x + a * w, r.range(0, 0.9) * (1 - a * a), 0.16, [col[0] * k, col[1] * k, col[2] * k]); }
  // Squid boats: strings of white lamps far out, bright enough to light the sea under them.
  for (const [x, k] of [[-37, 0.8], [-18, 1.2], [-12, 0.7], [15, 0.8], [24, 1.15], [36, 0.7], [60, 0.8], [-80, 1], [120, 0.9]] as const) { c.set({ km: 2.6, tone: -0.1 }).quad([x - 0.7 * k, -0.42 * k], [x + 0.7 * k, -0.42 * k], [x + 0.95 * k, -0.06], [x - 0.85 * k, -0.1]).block(x - 0.45 * k, -0.1, 0.4 * k, 0.32 * k).line([x + 0.1, -0.1], [x + 0.1, 0.75 * k], 0.08); for (let i = 0; i < 4; i++) onWater(c, x + (-0.45 + i * 0.36) * k, 0.42 * k, 0.21 * k, [1.2, 1.5, 1.25], 1.4 * k); }
  void cape; return c;
}

const PAINT = /* glsl */ `precision highp float; precision highp sampler2DArray; in vec2 vP; in float vUp; flat in vec4 vLook; uniform float uShow;
${SKY}${OUT}
void main() {
  vec4 paint = sheet(4.0, vP); // While the seam of dawn is thin, far land stands dark against it instead of soaking it up.
  float seam = smoothstep(-8.0, -7.0, uSunAt.y) * (1.0 - smoothstep(-5.0, -1.0, uSunAt.y)) * step(0.0, uSunAt.x); vec3 air = fogged(skyWash(vec2(vP.x, mix(1.2, 8.0, seam)), paint), vec2(vP.x, 1.2), paint), haze = mix(uHaze, air, 0.5);
  float km = vLook.x, thick = (1.0 - exp(-km * uHazeDensity * mix(230.0, 115.0, uPlaces.z))) * 0.88; thick *= 1.0 - 0.42 * uSunAt.z * smoothstep(-6.0, 0.0, uSunAt.y) * smoothstep(0.0, 1.0, uSunAt.x) * (1.0 - uRain); thick = mix(1.0, thick, uShow); int kind = int(vLook.y + 0.5);
  vec3 c = uFar * (1.0 + vLook.w * 1.4) * (0.86 + 0.3 * paint.r + 0.12 * paint.g), glow = vec3(0.0);
  if (kind == ${LAND}) c *= 0.92 + 0.17 * smoothstep(0.32, 0.72, vnoise(vP * vec2(0.55, 1.5) + vLook.z * 40.0 + paint.g));
  // Pigment settles along the top as the wash dries; the foot stands in mist.
  c *= mix(1.0, 0.84, smoothstep(0.72, 1.0, vUp));
  float mist = mix(exp(-max(0.0, vP.y + 0.35) / (0.7 + km * 0.13)) * 0.75, exp(-max(0.0, vUp) * 3.0) * smoothstep(0.15, 0.55, 1.0 - vUp + (paint.r - 0.5) * 0.7) * 0.95, uPlaces.z);
  float hid = shutIn(); c = wet(c, haze, max(thick, mist * smoothstep(1.0, 5.0, km)));
  if (kind == ${SNOW}) c = mix(c, mix(uCloudLit, air, 0.35), 0.62 - 0.45 * fogAmount());
  // Low sun warms the side that faces it.
  float s = vP.x - uSunAt.x; s -= 360.0 * floor(s / 360.0 + 0.5); c += uSunGlow * exp(-pow(s / 26.0, 2.0)) * 0.1 * uSunAt.z * risen() * (1.0 - 0.7 * fogAmount());
  if (kind == ${BLOCK}) {
    vec2 g = vP * vec2(2.7, 2.3) + vLook.z * vec2(17.0, 9.0), i = floor(g), f = abs(fract(g) - 0.5); float bay = hash(floor(g * vec2(0.5, 0.34)) + vLook.z * 7.0);
    float on = step(1.0 - uWindows * 0.5, hash(i + vLook.z * 31.0)) * step(0.4, bay);
    float pane = smoothstep(0.42, 0.24, f.x) * smoothstep(0.4, 0.2, f.y) * smoothstep(0.0, 0.05, 1.0 - vUp) * smoothstep(-0.1, 0.25, vP.y);
    vec3 warm = mix(vec3(1.0, 0.5, 0.14), vec3(0.4, 0.85, 0.9), step(0.8, hash(i * 1.7 + 3.0)));
    glow = warm * pane * on * (0.2 + 0.7 * hash(i + 5.0)) * uElectric * (1.0 - thick * 0.72) * uShow;
  }
  if (hid > 0.01) { c = wet(c, fogged(c, vP, paint), hid); glow *= 1.0 - hid; }
  emit(c + glow, min(0.5, dot(glow, vec3(0.3))), vec3(0.0), 0.0, 0.0);
}`;

/** One place's far things: a draw of cut-outs and a draw of lights. */
class Far {
  readonly root = new THREE.Group();
  private show = { value: 0 };
  private paint: THREE.ShaderMaterial; private lamps: THREE.ShaderMaterial; private geo: THREE.BufferGeometry; private dots: THREE.InstancedBufferGeometry;
  constructor(cut: Cut, uniforms: U) {
    const u = { ...uniforms, uShow: this.show };
    this.paint = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3, uniforms: u, side: THREE.DoubleSide, transparent: true, blending: THREE.NoBlending, depthWrite: false, fragmentShader: PAINT,
      vertexShader: /* glsl */ `in vec4 aLook; out vec2 vP; out float vUp; flat out vec4 vLook; uniform float uShow, uSkyYaw;
void main() { vP = position.xy; vUp = position.z; vLook = aLook; vec2 p = vP; p.y = mix(min(p.y, 0.0) - 0.6, p.y, uShow);
  float a = p.x * 0.0174533 + uSkyYaw, e = p.y * 0.0174533; vec4 c = projectionMatrix * vec4(mat3(viewMatrix) * (vec3(sin(a) * cos(e), sin(e), -cos(a) * cos(e)) * 100.0), 1.0); gl_Position = c.xyww; }`,
    });
    this.geo = cut.build(); const mesh = new THREE.Mesh(this.geo, this.paint); mesh.frustumCulled = false; mesh.renderOrder = 4.2;
    this.lamps = dabMaterial(u, 2); const dots = cut.lights.mesh(this.lamps); dots.renderOrder = 4.3; this.dots = dots.geometry;
    this.root.add(mesh, dots);
  }
  frame(show: number): void { this.show.value = show * show * (3 - 2 * show); this.root.visible = show > 0.01; }
  dispose(): void { this.paint.dispose(); this.lamps.dispose(); this.geo.dispose(); this.dots.dispose(); }
}

export function makeHorizon(uniforms: U): { root: THREE.Group; frame(at: PlaceMix): void; dispose(): void } {
  const root = new THREE.Group(), all: [PlaceId, Far][] = ([['bayshore', bay], ['inner', inner], ['touge', mountains], ['coast', sea]] as const).map(([p, make]) => [p, new Far(make(), uniforms)]);
  for (const [, f] of all) root.add(f.root);
  return { root, frame: (at) => { for (const [p, f] of all) f.frame(at[p]); }, dispose: () => { for (const [, f] of all) f.dispose(); } };
}
