import * as THREE from 'three';
import { Rng } from '../../core/rng';

/**
 * The leaf atlas: every tree, tuft and spray in the game is a card showing one of these pictures, dabbed once at start-up.
 * 8 × 8 squares. Red = how light the dab is (the shader turns that, and the light on the whole mass, into three flat tones),
 * green = where there is paint, blue = 1 for the second pigment (bark, plumes, petals).
 * Cells 0–63 are one square, counted along rows. 128 + column is a tall picture filling rows 6 and 7.
 */
export const LEAF = {
  BROAD: [0, 1, 2, 3, 4, 5], MAPLE: [6, 7], CEDAR: [8, 9, 10, 11], PINE: [12, 13, 14, 15],
  TREE: [16, 17, 18], FOREST: [19, 20, 21], BAMBOO: [22, 23],
  TUFT: [24, 25, 26], SUSUKI: [27, 28, 29], FERN: [30, 31],
  WEED: [32, 33, 34], HYDRANGEA: [35, 36], SUNFLOWER: [37, 38], RICE: [39], FOAM: [40, 41, 42], SHRUB: [43, 44, 45], PAD: [46, 47],
  SUGI: [128, 129, 130, 131], CULMS: [132, 133], TALLTREE: [134, 135],
} as const;

class Easel {
  private cx = 0; private cy = 0;
  constructor(readonly g: CanvasRenderingContext2D, readonly rng: Rng, private px: number) {}
  /** Centre the brush on a cell; +y is up, the square runs -1…1 (a tall one -2…2 in y). */
  cell(i: number): this {
    if (i >= 128) { this.cx = (i - 128 + 0.5) * this.px; this.cy = 7 * this.px; } else { this.cx = ((i % 8) + 0.5) * this.px; this.cy = (Math.floor(i / 8) + 0.5) * this.px; }
    const g = this.g, p = this.px, x = this.cx - p / 2, h = i >= 128 ? p * 2 : p;
    g.restore(); g.save(); g.beginPath(); g.rect(x + 2, this.cy - h / 2 + 2, p - 4, h - 4); g.clip();
    return this;
  }
  private ink(v: number, mat: number): void { this.g.fillStyle = `rgb(${Math.max(0, Math.min(255, Math.round(v * 255)))},255,${mat ? 255 : 0})`; }
  /** One touch of the brush: a pointed leaf `len` long lying along `a` (0 = right, π/2 = up), centred on x, y. */
  dab(x: number, y: number, len: number, wide: number, a: number, v: number, mat = 0): void {
    const g = this.g, k = this.px / 2, ca = Math.cos(a), sa = Math.sin(a), c = ca * len * 0.5 * k, s = -sa * len * 0.5 * k, X = this.cx + x * k, Y = this.cy - y * k, nx = sa * wide * k, ny = ca * wide * k;
    this.ink(v, mat); g.beginPath(); g.moveTo(X - c, Y - s); g.quadraticCurveTo(X - c * 0.1 + nx, Y - s * 0.1 + ny, X + c, Y + s); g.quadraticCurveTo(X - c * 0.1 - nx, Y - s * 0.1 - ny, X - c, Y - s); g.fill();
  }
  blob(x: number, y: number, rx: number, ry: number, v: number, mat = 0): void { this.ink(v, mat); const k = this.px / 2; this.g.beginPath(); this.g.ellipse(this.cx + x * k, this.cy - y * k, rx * k, ry * k, 0, 0, 7); this.g.fill(); }
  /** A tapering, bending stroke. */
  stroke(x0: number, y0: number, x1: number, y1: number, bend: number, w0: number, w1: number, v: number, mat = 0): void {
    const g = this.g, k = this.px / 2, dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, mx = (x0 + x1) / 2 + nx * bend, my = (y0 + y1) / 2 + ny * bend, wm = (w0 + w1) / 2;
    const X = (a: number): number => this.cx + a * k, Y = (a: number): number => this.cy - a * k;
    this.ink(v, mat); g.beginPath(); g.moveTo(X(x0 + nx * w0), Y(y0 + ny * w0)); g.quadraticCurveTo(X(mx + nx * wm), Y(my + ny * wm), X(x1 + nx * w1), Y(y1 + ny * w1)); g.lineTo(X(x1 - nx * w1), Y(y1 - ny * w1)); g.quadraticCurveTo(X(mx - nx * wm), Y(my - ny * wm), X(x0 - nx * w0), Y(y0 - ny * w0)); g.fill();
  }

  /** A trunk through points in one smooth curve, spreading at the foot, its lighter side along the left. */
  trunk(pts: readonly [number, number][], w0: number, w1: number, v: number): void {
    const n = pts.length - 1, at = (u: number): [number, number] => { const i = Math.min(n - 1, Math.floor(u * n)), t = u * n - i, P = (j: number): readonly [number, number] => pts[Math.max(0, Math.min(n, j))]!; const f = (k: 0 | 1): number => { const a = P(i - 1)[k], b = P(i)[k], c = P(i + 1)[k], d = P(i + 2)[k]; return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a))); }; return [f(0), f(1)]; };
    for (const [side, wide, tone] of [[0, 1, v], [-0.45, 0.35, v + 0.26]] as const) for (let i = 0; i < 28; i++) { const u = i / 28, a = at(u), b = at(Math.min(1, (i + 1.35) / 28)), W = (q: number): number => (w0 + (w1 - w0) * q) * (1 + 0.8 * Math.max(0, 1 - q * 9) ** 2); this.stroke(a[0] + side * W(u), a[1], b[0] + side * W(u), b[1], 0, W(u) * wide, W(u + 1 / 28) * wide, tone, 1); }
  }

  /**
   * One rounded mass of leaves, light from the upper left: a dark bed, then dabs that lighten towards the top.
   * `droop` 0 = leaves fan out from the middle, 1 = they hang.
   */
  mass(x: number, y: number, rx: number, ry: number, n: number, leaf: number, base: number, o: { droop?: number; thin?: number; lift?: number } = {}): void {
    const r = this.rng, droop = o.droop ?? 0, thin = o.thin ?? 0.34, lift = o.lift ?? 0.4;
    this.blob(x, y - ry * 0.06, rx * (rx > 0.4 ? 0.66 : 0.56), ry * (rx > 0.4 ? 0.64 : 0.54), base - 0.1);
    for (let i = 0; i < 22; i++) { const a = (i / 22) * Math.PI * 2, px = Math.cos(a), py = Math.sin(a); this.dab(x + px * rx * 0.55, y + py * ry * 0.55, Math.min(0.26, Math.min(rx, ry) * 0.75), Math.min(0.1, Math.min(rx, ry) * 0.3), a + (-Math.PI / 2 - a) * droop + r.range(-0.6, 0.6), base - 0.1 + py * 0.06); }
    for (let i = 0; i < n; i++) {
      const t = i / n, a = r.next() * Math.PI * 2, q = Math.sqrt(r.next()), px = Math.cos(a) * q, py = Math.sin(a) * q;
      // Later dabs sit higher and to the left, so the light ones lie on top.
      const up = py * 0.72 - px * 0.42;
      if (up + (r.next() - 0.5) * 0.9 < t * 1.5 - 0.95) continue;
      const out = Math.atan2(py * ry, px * rx), hang = -Math.PI / 2 + px * 0.55;
      const l = leaf * r.range(0.7, 1.35);
      this.dab(x + px * rx * 0.9, y + py * ry * 0.9, l, l * thin, out + (hang - out) * droop + (r.next() - 0.5) * 1.1, base + up * lift * (0.35 + 0.65 * t) + (r.next() - 0.5) * 0.13);
    }
  }
  /** Loose leaves round the outside, so no edge is a circle. */
  strays(x: number, y: number, rx: number, ry: number, n: number, leaf: number, base: number, droop = 0): void {
    const r = this.rng;
    for (let i = 0; i < n; i++) { const a = r.next() * Math.PI * 2, q = r.range(0.86, 1.06), px = Math.cos(a) * q, py = Math.sin(a) * q; const out = Math.atan2(py, px); this.dab(x + px * rx, y + py * ry, leaf * r.range(0.6, 1.1), leaf * 0.32, out + (-Math.PI / 2 - out) * droop + (r.next() - 0.5) * 1.6, base + py * 0.24 + (r.next() - 0.5) * 0.12); }
  }
}

function paintBroad(e: Easel, i: number): void {
  const r = e.cell(i).rng, n = r.int(6, 8);
  e.strays(0, 0, 0.8, 0.72, 46, 0.13, 0.32);
  e.mass(0, -0.04, 0.72, 0.62, 90, 0.15, 0.2, { lift: 0.1 });
  const lobes = Array.from({ length: n }, (_, k) => { const a = (k / n) * Math.PI * 2 + r.range(-0.35, 0.35), q = k === 0 ? 0.1 : r.range(0.36, 0.54); return { x: Math.cos(a) * q, y: Math.sin(a) * q * 0.85, s: r.range(0.28, 0.42) }; }).sort((a, b) => b.y - a.y);
  for (const l of lobes) e.mass(l.x, l.y, l.s * 1.12, l.s * 0.82, 110, 0.105, 0.4 + l.y * 0.18 - l.x * 0.08, { lift: 0.42 });
}
function paintMaple(e: Easel, i: number): void {
  const r = e.cell(i).rng;
  // Flat fans of small leaves, one above another, with gaps of sky.
  for (let k = 0; k < 9; k++) { const y = 0.66 - k * 0.16, x = r.range(-0.36, 0.36), w = r.range(0.34, 0.56) * (1 - Math.abs(y) * 0.35); e.mass(x, y, w, 0.15, 95, 0.085, 0.42 + y * 0.18, { lift: 0.34, thin: 0.42 }); e.strays(x, y - 0.02, w * 1.05, 0.17, 20, 0.08, 0.34, 0.4); }
}
function paintCedar(e: Easel, i: number): void {
  const r = e.cell(i).rng;
  e.mass(0, 0, 0.6, 0.6, 60, 0.2, 0.18, { droop: 0.8, lift: 0.08 });
  // Heavy tassels, each a teardrop hanging from a bough.
  const n = 11;
  for (let k = 0; k < n; k++) {
    const t = k / (n - 1), y = 0.56 - t * 1.0, w = 0.26 + 0.42 * Math.sin(Math.min(1, t * 1.25 + 0.1) * Math.PI * 0.75), x = (k % 2 ? 1 : -1) * w * r.range(0.35, 0.95);
    e.strays(x, y - 0.06, 0.24, 0.26, 12, 0.13, 0.26, 0.9);
    e.mass(x, y, r.range(0.22, 0.32), r.range(0.2, 0.28), 62, 0.14, 0.36 + y * 0.16 - x * 0.1, { droop: 0.86, thin: 0.2, lift: 0.42 });
  }
}
function paintPine(e: Easel, i: number): void {
  const r = e.cell(i).rng;
  // Wind-bent pads: flat lumpy clouds of needles on a crooked bough.
  let bx = r.range(-0.2, 0.2), by = -0.82;
  const pads = [[r.range(0.12, 0.3), -0.34, 0.5], [r.range(-0.42, -0.24), 0.0, 0.46], [r.range(0.1, 0.3), 0.24, 0.42], [r.range(-0.2, 0.05), 0.54, 0.4]] as const;
  const trunk: [number, number][] = [[bx, -1], [bx, by]];
  for (const [x, y] of pads) { trunk.push([x * 0.42, y - 0.04]); e.stroke(bx, by, x + Math.sign(x) * 0.2, y, r.range(-0.06, 0.06), 0.02, 0.006, 0.26, 1); bx = x * 0.42; by = y - 0.04; }
  e.trunk(trunk, 0.05, 0.014, 0.3);
  for (const [x, y, w] of pads) for (let k = 0; k < 4; k++) {
    const X = x + (k - 1.5) * w * 0.46, Y = y + r.range(-0.03, 0.05) - Math.abs(k - 1.5) * 0.03, W = w * r.range(0.3, 0.42), H = r.range(0.09, 0.13);
    e.blob(X, Y - 0.02, W * 0.8, H * 0.55, 0.16);
    for (let q = 0; q < 90; q++) { const px = r.range(-1, 1), py = r.range(-0.5, 1) * Math.sqrt(1 - px * px); e.dab(X + px * W, Y + py * H, 0.1, 0.014, Math.PI / 2 - px * 1.1 + r.range(-0.6, 0.6), 0.32 + py * 0.24 - px * 0.06 + r.range(-0.09, 0.09)); }
  }
}
function crown(e: Easel, cx: number, cy: number, w: number, h: number, n: number, leaf: number, base: number): void {
  const r = e.rng;
  e.strays(cx, cy, w * 0.98, h * 0.98, Math.round(n * 7), leaf * 1.1, base - 0.08);
  e.mass(cx, cy, w * 0.9, h * 0.88, 70, leaf * 1.6, base - 0.2, { lift: 0.08 });
  const lobes = Array.from({ length: n }, () => { const a = r.next() * Math.PI * 2, q = Math.sqrt(r.next()) * 0.78; return { x: Math.cos(a) * q, y: Math.sin(a) * q }; }).sort((a, b) => b.y - a.y);
  for (const l of lobes) e.mass(cx + l.x * w, cy + l.y * h, w * r.range(0.24, 0.36), h * r.range(0.18, 0.28), 60, leaf, base + l.y * 0.16 - l.x * 0.08, { lift: 0.4 });
}
function paintTree(e: Easel, i: number): void {
  const r = e.cell(i).rng, lean = r.range(-0.12, 0.12);
  e.stroke(0, -1, lean, 0.1, 0.06, 0.07, 0.035, 0.25, 1);
  for (const s of [-1, 1]) e.stroke(lean * 0.4, -0.5, s * 0.42, 0.12, -s * 0.08, 0.035, 0.014, 0.22, 1);
  crown(e, lean, 0.16, 0.82, 0.68, 15, 0.075, 0.38);
}
function paintSugiAt(e: Easel, x: number, y0: number, y1: number, w: number, bare: number, leaf: number, base: number, full = false): void {
  const r = e.rng, h = y1 - y0;
  e.stroke(x, y0, x, y0 + h * 0.8, r.range(-0.02, 0.02), Math.max(0.012, w * 0.09), 0.012, 0.34, 1);
  e.stroke(x - w * 0.05, y0, x - w * 0.02, y0 + h * 0.7, 0, Math.max(0.005, w * 0.03), 0.004, 0.62, 1);
  // Ragged tiers: wide and heavy low in the crown, a soft rounded point on top, sky showing between a few. Behind them its own dark middle: the two sides never part down the trunk.
  const n = Math.max(7, Math.round(h * 7));
  for (let k = 0; k < n; k++) {
    const t = k / (n - 1), y = y1 - 0.05 - t * (h * (1 - bare) - 0.05), ww = w * Math.pow(Math.sin(Math.min(1, 0.12 + t * 0.95) * Math.PI * 0.62), 0.8) * r.range(0.72, 1.08);
    e.strays(x, y - 0.05, ww, 0.13, 9, leaf * 1.2, base - 0.1, 0.9);
    if (full) e.blob(x, y - 0.06, ww * 0.42, 0.14, base - 0.12);
    for (const s of k % 2 ? [-1, 1] : [1, -1]) e.mass(x + s * ww * r.range(0.3, 0.58), y + r.range(-0.03, 0.03), ww * 0.56, Math.max(0.07, ww * 0.34), Math.round(20 + ww * 70), leaf, base - s * 0.07 - t * 0.08, { droop: 0.72, thin: 0.24, lift: 0.4 });
  }
}
function paintForest(e: Easel, i: number): void {
  const r = e.cell(i).rng;
  // A stand seen from far off: three layers of crowns and a dark foot.
  for (let row = 0; row < 3; row++) {
    const n = 7 - row;
    for (let k = 0; k < n; k++) {
      const x = -0.86 + (1.72 * (k + r.range(0.2, 0.8))) / n, top = 0.86 - row * 0.4 - r.next() * 0.34 - Math.abs(x) * 0.16;
      if (i !== 20 && r.chance(0.42)) crown(e, x, top - 0.24, 0.2, 0.24, 6, 0.06, 0.3 + row * 0.03);
      else paintSugiAt(e, x, -1, top, 0.17 + row * 0.02, 0.1, 0.065, 0.3 + row * 0.035);
    }
  }
}
function paintBamboo(e: Easel, i: number): void {
  const r = e.cell(i).rng;
  for (let k = 0; k < 9; k++) {
    const x0 = r.range(-0.5, 0.5), y0 = r.range(-0.55, 0.6), dir = r.sign(), x1 = x0 + dir * r.range(0.3, 0.5), y1 = y0 - r.range(-0.1, 0.25), v = 0.3 + y0 * 0.2;
    e.stroke(x0 * 0.6, y0 + 0.1, x1, y1, dir * 0.1, 0.008, 0.004, 0.4, 1);
    for (let q = 0; q < 26; q++) { const t = r.next(); e.dab(x0 * 0.6 + (x1 - x0 * 0.6) * t + r.range(-0.08, 0.08), y0 + 0.08 + (y1 - y0) * t + r.range(-0.12, 0.04), r.range(0.14, 0.24), 0.026, -Math.PI / 2 + dir * r.range(0.1, 1.1) * 0.8, v + r.range(-0.12, 0.3)); }
  }
}
function paintGrass(e: Easel, i: number, kind: 'tuft' | 'susuki' | 'rice'): void {
  const r = e.cell(i).rng, n = kind === 'tuft' ? 74 : 66, tall = kind === 'tuft' ? 1.5 : 1.4;
  for (let k = 0; k < n; k++) {
    const t = k / n, x = r.range(-0.5, 0.5), lean = x * 0.7 + r.range(-0.3, 0.3), h = tall * r.range(0.45, 1) * (1 - Math.abs(x) * 0.5) * (1.12 - t * 0.5);
    e.stroke(x * 0.72, -1, Math.max(-0.92, Math.min(0.92, x * 0.72 + lean)), -1 + h, -lean * 0.32, 0.024, 0.002, 0.16 + t * 0.42 + r.range(-0.08, 0.14));
  }
  if (kind === 'susuki') for (let k = 0; k < 12; k++) {
    // Plumes: slender, all bowed the one way like wet hair, never a hand of fat fingers.
    const x = -0.5 + (k / 11) * 0.8 + r.range(-0.04, 0.04), top = 0.12 + 0.5 * r.next() + 0.16 * Math.sin((k / 11) * Math.PI), lean = r.range(0.16, 0.3), len = r.range(0.34, 0.46);
    e.stroke(x * 0.6, -1, x + lean * 0.35, top, -0.05, 0.011, 0.008, 0.4);
    for (let q = 0; q < 30; q++) { const t = q / 29, px = x + lean * 0.35 + t * lean * 1.25, py = top + t * len * (1 - t * 0.55); e.dab(px + r.range(-0.012, 0.02), py, 0.13 * (1.15 - t * 0.6), 0.011, 1.15 - t * 1.5 + r.range(-0.25, 0.1), 0.42 + r.range(-0.16, 0.36), 1); }
  }
  if (kind === 'rice') for (let k = 0; k < 22; k++) { const x = r.range(-0.5, 0.5), y = r.range(-0.1, 0.35), s = r.sign(); for (let q = 0; q < 9; q++) e.dab(x + s * q * 0.02, y - q * q * 0.0045, 0.055, 0.016, -0.6 * s - 0.5, 0.6 + r.range(-0.15, 0.25), 1); }
}
function paintFern(e: Easel, i: number): void {
  const r = e.cell(i).rng, n = 11;
  for (let k = 0; k < n; k++) {
    const a = Math.PI * (0.06 + (0.88 * ((k * 5) % n)) / (n - 1)) + r.range(-0.08, 0.08), len = r.range(0.75, 1.0), v = 0.26 + (k / n) * 0.26, bend = Math.abs(Math.cos(a) * 0.4);
    for (let q = 0; q < 15; q++) {
      const t = (q + 1) / 15, x = Math.cos(a) * len * t * 0.86, y = -0.86 + Math.sin(a) * len * 1.35 * t - bend * t * t * 1.35, dir = Math.atan2(Math.sin(a) * 1.35 - bend * 2.7 * t, Math.cos(a)), l = 0.27 * Math.sin((0.14 + t * 0.86) * Math.PI) + 0.03;
      for (const s of [-1, 1]) e.dab(x + Math.cos(dir + s * 1.15) * l * 0.45, y + Math.sin(dir + s * 1.15) * l * 0.45, l, l * 0.2, dir + s, v + (s > 0 ? 0.12 : -0.05) + r.range(-0.05, 0.05));
    }
  }
}
function paintWeed(e: Easel, i: number, leaf = 0.19): void {
  const r = e.cell(i).rng, n = leaf < 0.15 ? 420 : 190;
  // A low mound: dark and full at the foot, leaves catching light along the top.
  for (let k = 0; k < 9; k++) { const x = -0.7 + k * 0.175; e.blob(x, -0.86, 0.17, 0.34 * (1 - x * x) + 0.05, 0.13); }
  const bumps = [r.range(0, 6), r.range(0, 6)];
  for (let k = 0; k < n; k++) {
    const t = k / n, x = r.range(-0.86, 0.86), env = (1 - Math.pow(Math.abs(x), 2.4)) * (1.05 + 0.3 * Math.sin(x * 5 + bumps[0]!) + 0.16 * Math.sin(x * 11 + bumps[1]!)), q = Math.min(1, r.range(-0.05, 0.75) + t * 0.3), l = leaf * r.range(0.6, 1.25);
    if (q > 0.4 && k % 3 === 0) e.stroke(x * 0.82, -0.9, x, -0.94 + env * q, x * 0.05, 0.011, 0.005, 0.12 + q * 0.2);
    e.dab(x, -0.94 + env * q, l, l * 0.42, Math.PI / 2 - x * 1.2 + r.range(-1, 1), 0.1 + q * 0.42 + t * 0.06 + r.range(-0.1, 0.1));
  }
}
function paintHydrangea(e: Easel, i: number): void {
  const r = e.cell(i).rng; paintWeed(e, i, 0.24);
  for (let k = 0; k < 9; k++) { const x = -0.68 + (k % 5) * 0.34 + r.range(-0.08, 0.08), y = (k < 5 ? -0.46 : -0.02) + r.range(-0.12, 0.16) - Math.abs(x) * 0.2, s = r.range(0.17, 0.22); e.blob(x, y, s, s * 0.82, 0.26, 1); for (let q = 0; q < 60; q++) { const a = r.next() * 7, d = Math.sqrt(r.next()), px = Math.cos(a) * d, py = Math.sin(a) * d; e.blob(x + px * s, y + py * s * 0.85, 0.032, 0.028, 0.45 + py * 0.3 - px * 0.12 + r.range(-0.1, 0.12), 1); } }
}
function paintSunflower(e: Easel, i: number): void {
  const r = e.cell(i).rng;
  for (let k = 0; k < 4; k++) {
    const x = -0.6 + k * 0.4 + r.range(-0.08, 0.08), top = r.range(0.1, 0.6);
    e.stroke(x * 0.9, -1, x, top, 0.05, 0.04, 0.028, 0.4); if (k === 0) for (let q = 0; q < 26; q++) e.dab(r.range(-0.72, 0.72), r.range(-1, -0.55), 0.4, 0.09, 1.57 + r.range(-0.8, 0.8), r.range(0.16, 0.4));
    for (let q = 0; q < 6; q++) { const y = -0.85 + (q * (top + 0.75)) / 6, s = q % 2 ? 1 : -1; e.dab(x + s * 0.13, y, 0.3, 0.11, s > 0 ? -0.35 : Math.PI + 0.35, 0.3 + q * 0.04 + r.range(-0.06, 0.12)); }
    for (let q = 0; q < 17; q++) { const a = (q / 17) * Math.PI * 2; e.dab(x + Math.cos(a) * 0.15, top + Math.sin(a) * 0.14, 0.17, 0.034, a, 0.66 + Math.sin(a) * 0.16 + r.range(-0.08, 0.1), 1); }
    e.blob(x, top, 0.095, 0.09, 0.1, 1); e.blob(x - 0.015, top + 0.02, 0.05, 0.045, 0.22, 1);
  }
}
function paintFoam(e: Easel, i: number): void {
  const r = e.cell(i).rng;
  for (let k = 0; k < 230; k++) { const x = r.range(-1, 1) * 0.86, env = Math.pow(1 - Math.abs(x) * 0.95, 0.8), q = Math.pow(r.next(), 1.7), y = -0.95 + q * 1.8 * env, s = (0.13 - q * 0.1) * r.range(0.6, 1.2); e.blob(x, y, s, s * r.range(0.6, 1), 0.45 + q * 0.5 + r.range(-0.12, 0.12), 1); }
}
/** One flat cloud of pine needles, drawn twice as tall as it's shown: level and dark underneath, tufts standing up along the top. */
function paintPad(e: Easel, i: number): void {
  const r = e.cell(i).rng, lumps = Array.from({ length: 7 }, (_, k) => { const x = -0.62 + k * 0.207 + r.range(-0.04, 0.04); return { x, y: -0.12 + 0.34 * (1 - Math.abs(x) * 1.25) + r.range(-0.1, 0.12), w: r.range(0.24, 0.33), h: r.range(0.34, 0.46) * (1.1 - Math.abs(x) * 0.5) }; }).sort((a, b) => b.y - a.y);
  for (const l of lumps) e.blob(l.x, l.y - 0.1, l.w * 0.85, l.h * 0.62, 0.14);
  for (let q = 0; q < 60; q++) { const x = r.range(-0.84, 0.84), a = -Math.PI / 2 + x * 1.3 + r.range(-0.7, 0.7); e.dab(x * 0.95, -0.25 + r.range(-0.08, 0.06) - x * x * 0.06, 0.16, 0.024, a, 0.15 + r.range(-0.05, 0.05)); }
  for (const l of lumps) for (let q = 0; q < 190; q++) { const t = q / 190, px = r.range(-1, 1), py = r.range(-0.55, 1) * Math.sqrt(1 - px * px); e.dab(l.x + px * l.w, l.y + py * l.h, 0.21 * r.range(0.7, 1.2), 0.02, Math.PI / 2 - px * 1.15 + r.range(-0.5, 0.5), 0.3 + py * 0.24 - px * 0.06 + l.y * 0.14 + t * 0.06 + r.range(-0.1, 0.1)); }
}
function paintCulms(e: Easel, i: number): void {
  const r = e.cell(i).rng;
  for (let k = 0; k < 7; k++) {
    const x = -0.62 + k * 0.2 + r.range(-0.05, 0.05), lean = r.range(-0.3, 0.3), top = r.range(1.2, 1.7), lit = r.chance(0.4), w = r.range(0.02, 0.03), nod = lean < 0 ? -1 : 1;
    e.stroke(x, -2, x + lean, top, 0, w, 0.008, lit ? 0.62 : 0.34, 1); e.stroke(x - w * 0.5, -2, x + lean - 0.003, top, 0, w * 0.25, 0.002, lit ? 0.85 : 0.55, 1);
    // Its tip bows over under the weight of its last leaves, all of them hanging.
    const tip = (u: number): [number, number] => [x + lean + nod * 0.26 * u ** 1.7 + lean * 0.12 * u, top + 0.2 * u - 0.17 * u * u]; for (let q = 0; q < 8; q++) { const a = tip(q / 8), b = tip((q + 1.3) / 8); e.stroke(a[0], a[1], b[0], b[1], 0, 0.008 - q * 0.0006, 0.007 - q * 0.0006, lit ? 0.62 : 0.34, 1); }
    for (let q = 0; q < 15; q++) { const u = 0.05 + (q / 14) * 0.95, a = tip(u), L = 0.2 - u * 0.05, d = -Math.PI / 2 + nod * (0.5 - u * 0.2) * (q % 2 ? 1 : -1.3); e.dab(a[0] + Math.cos(d) * L * 0.45, a[1] + Math.sin(d) * L * 0.45, L, 0.028, d, 0.44 + ((q * 7) % 5) * 0.05); }
    for (let y = -1.9; y < 1; y += 0.24) { const t = (y + 2) / (top + 2); e.stroke(x + lean * t - w, y, x + lean * t + w, y, 0, 0.007, 0.007, 0.12, 1); }
    // Leaves in hands of five or six, each hand on its own twig off a joint.
    for (let q = 0; q < 13; q++) { const t = 0.44 + (q / 12) * 0.53, s = q % 2 ? 1 : -1, X = x + lean * t, Y = -2 + (top + 2) * t, l = r.range(0.12, 0.3) * (1.15 - t * 0.4), up = r.range(0.02, 0.12), v = 0.22 + (t - 0.4) * 0.45; e.stroke(X, Y, X + s * l, Y + up, -s * 0.03, 0.009, 0.004, 0.3, 1); for (let k2 = 0; k2 < 6; k2++) { const u = 0.35 + k2 * 0.13, a = -Math.PI / 2 + s * r.range(0.15, 1.2), L = r.range(0.14, 0.23); e.dab(X + s * l * u + Math.cos(a) * L * 0.45, Y + up * u + Math.sin(a) * L * 0.45, L, 0.026, a, v + r.range(-0.1, 0.26)); } }
  }
}
function paintTall(e: Easel, i: number): void {
  e.cell(i);
  e.stroke(0, -2, 0.05, 0.3, 0.05, 0.08, 0.03, 0.28, 1); e.stroke(-0.03, -2, 0.02, 0, 0.05, 0.025, 0.01, 0.6, 1);
  for (const [s, y] of [[-1, -0.7], [1, -0.4], [-1, 0.1], [1, 0.4]] as const) e.stroke(0.02, y, s * 0.5, y + 0.5, -s * 0.08, 0.035, 0.012, 0.24, 1);
  crown(e, 0, 0.5, 0.86, 1.32, 26, 0.075, 0.38);
}

/** Wipes away whatever touches nothing else: a leaf with no twig hangs in the air when its card is a metre wide. */
function sweepLoose(D: Uint8ClampedArray, cell: number, px: number): void {
  const tall = cell >= 128, X = (tall ? cell - 128 : cell % 8) * px, Y = (tall ? 6 : Math.floor(cell / 8)) * px, H = tall ? px * 2 : px, n = px * H, at = (i: number): number => ((Y + Math.floor(i / px)) * px * 8 + X + (i % px)) * 4;
  const seen = new Uint8Array(n), stack = new Int32Array(n), least = px * px * 0.02;
  for (let i = 0; i < n; i++) {
    if (seen[i] || D[at(i) + 1]! < 90) continue; let top = 0, size = 0; stack[size++] = i; seen[i] = 1;
    while (top < size) { const j = stack[top++]!, x = j % px; for (const k of [x > 0 ? j - 1 : -1, x < px - 1 ? j + 1 : -1, j - px, j + px]) if (k >= 0 && k < n && !seen[k] && D[at(k) + 1]! >= 90) { seen[k] = 1; stack[size++] = k; } }
    if (size < least) for (let k = 0; k < size; k++) { const j = at(stack[k]!); D[j] = 84; D[j + 1] = D[j + 2] = 0; }
  }
}

/** Paints the atlas, once. `px` is the side of one square. */
export function makeLeafAtlas(px = 256): THREE.CanvasTexture {
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = px * 8;
  const g = canvas.getContext('2d')!; g.fillStyle = 'rgb(84,0,0)'; g.fillRect(0, 0, canvas.width, canvas.height); g.save();
  const e = new Easel(g, new Rng(20), px), each = (list: readonly number[], f: (e: Easel, i: number) => void): void => { for (const i of list) f(e, i); };
  each(LEAF.BROAD, paintBroad); each(LEAF.MAPLE, paintMaple); each(LEAF.CEDAR, paintCedar); each(LEAF.PINE, paintPine);
  each(LEAF.TREE, paintTree); each(LEAF.FOREST, paintForest); each(LEAF.BAMBOO, paintBamboo);
  each(LEAF.TUFT, (q, i) => paintGrass(q, i, 'tuft')); each(LEAF.SUSUKI, (q, i) => paintGrass(q, i, 'susuki')); each(LEAF.RICE, (q, i) => paintGrass(q, i, 'rice')); each(LEAF.FERN, paintFern);
  each(LEAF.WEED, (q, i) => paintWeed(q, i)); each(LEAF.SHRUB, (q, i) => paintWeed(q, i, 0.1)); each(LEAF.HYDRANGEA, paintHydrangea); each(LEAF.SUNFLOWER, paintSunflower); each(LEAF.FOAM, paintFoam); each(LEAF.PAD, paintPad);
  each(LEAF.SUGI, (q, i) => { q.cell(i); paintSugiAt(q, 0, -2, 1.86, 0.62 + (i % 3) * 0.08, 0.34 + (i % 2) * 0.1, 0.1, 0.36, true); });
  each(LEAF.CULMS, paintCulms); each(LEAF.TALLTREE, paintTall);
  g.restore();
  const all = g.getImageData(0, 0, canvas.width, canvas.height);
  for (const i of [...LEAF.BROAD, ...LEAF.MAPLE, ...LEAF.CEDAR, ...LEAF.PINE, ...LEAF.PAD, ...LEAF.TREE, ...LEAF.BAMBOO, ...LEAF.SUGI, ...LEAF.CULMS, ...LEAF.TALLTREE, ...LEAF.WEED, ...LEAF.SHRUB, ...LEAF.HYDRANGEA]) sweepLoose(all.data, i, px);
  g.putImageData(all, 0, 0);
  const t = new THREE.CanvasTexture(canvas); t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 2;
  return t;
}
