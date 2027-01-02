import { h } from '../../../lib/dom';
import type { Input, TouchPad } from '../core/input';
import { clamp, Rng, smooth } from '../core/rng';
import type { Game } from '../game';
import { Sim } from '../sim/sim';
import { el, flag } from './bits';
import { rgb, sheet, wobble } from './paper';

/**
 * What a thumb drives with: a gas pedal and a brake, a steering wheel, a headlamp to flash and a mirror to look back in.
 * They say what's going on by being it. The boost you have is blue paint in the gas pedal, and it goes red and steams with the engine.
 * core/input.ts decides where everything is and what the fingers are doing to it; this only draws. Nothing's painted until somebody touches the screen.
 */
type Rgb = readonly [number, number, number];
type Shape = (x: number, y: number) => number;
const INKY: Rgb = [20, 18, 40], STEEL: Rgb = [150, 150, 176], WARM: Rgb = [236, 214, 184], BLUE: Rgb = rgb('#5fcad6'), HOT: Rgb = rgb('#e2543a'), WARMING: Rgb = rgb('#a878d8'), CREAM: Rgb = [251, 242, 220];
const mix = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** Soft noise in a tile, painted once: 16 blots across, 16 dots to a blot, three sizes of them. Looked up, not worked out, or the pedals take a second and a half to paint. */
let tile: Float32Array | null = null;
function noise(): Float32Array {
  if (tile) return tile; const r = new Rng(77), T = (tile = new Float32Array(65536));
  for (const [n, much] of [[16, 0.55], [32, 0.28], [64, 0.17]] as const) {
    const v = Float32Array.from({ length: n * n }, () => r.next()), step = 256 / n, at = (i: number, j: number): number => v[(j % n) * n + (i % n)]!;
    for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const i = Math.floor(x / step), j = Math.floor(y / step), a = smooth(0, 1, x / step - i), b = smooth(0, 1, y / step - j); T[y * 256 + x]! += much * ((at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b); }
  }
  return T;
}
/** 0…1, in blots about `size` px across. */
function clouds(r: Rng, size: number): Shape { const T = noise(), k = 16 / size, a = r.int(0, 255) + 4096, b = r.int(0, 255) + 4096; return (x, y) => T[((y * k + b) & 255) * 256 + ((x * k + a) & 255)]!; }

/** How far inside a box with round corners: 0 on the edge, more further in. */
const box = (cx: number, cy: number, hw: number, hh: number, r: number): Shape => (x, y) => { const a = Math.abs(x - cx) - hw + r, b = Math.abs(y - cy) - hh + r; return -(Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - r); };
const disc = (cx: number, cy: number, r: number): Shape => (x, y) => r - Math.hypot(x - cx, y - cy);

/** One thin wash after another, each with its own ragged edge and pooled rim, painted in design px at the screen's own sharpness. */
class Sheet {
  readonly node: HTMLCanvasElement; private x: CanvasRenderingContext2D; private k = Math.min(3, Math.max(2, devicePixelRatio || 1)); private n = 0;
  constructor(readonly w: number, readonly h: number, private seed: number) { [this.node, this.x] = sheet(w * this.k, h * this.k); this.x.lineCap = this.x.lineJoin = 'round'; }
  /**
   * `tint` gets the spot and how far in it is, and says what the paint is there. The rest is what water does: pigment carried out to a dark line at the edge, a back-run where it was
   * touched twice (`bloom`), and the tooth of the paper, which drinks it in the hollows and shows through on the tops (`grain`).
   */
  wash(shape: Shape, tint: Rgb | ((x: number, y: number, d: number) => Rgb), o: { alpha?: number | ((x: number, y: number, d: number) => number); rag?: number; rim?: number; mottle?: number; grain?: number; bloom?: number; /** Where it is, if it's a small thing on a big sheet: top and bottom. */ span?: [number, number] } = {}): this {
    const { alpha = 1, rag = 1.6, rim = 0.3, mottle = 0.2, grain = 1, bloom = 0, span = [0, this.h] } = o, s = this.seed + ++this.n * 17, r = new Rng(s), edge = clouds(r, 9), body = clouds(r, 26), tooth = clouds(r, 2.7), run = clouds(r, 31), W = this.node.width, k = this.k, from = Math.max(0, Math.floor(span[0] * k)), H = Math.min(this.node.height, Math.ceil(span[1] * k)) - from, [c, y] = sheet(W, H), im = y.createImageData(W, H), D = im.data;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const X = i / k, Y = (j + from) / k; let d = shape(X, Y); if (d < -rag) continue; const t = tooth(X * 0.94 + Y * 0.34, Y * 0.94 - X * 0.34) - 0.5; d += (edge(X, Y) - 0.5) * 2 * rag + t * 0.7 * grain; if (d <= 0) continue;
      let q = typeof tint === 'function' ? tint(X, Y, d) : tint; const b = bloom ? run(X, Y) : 0, back = bloom * smooth(0.48, 0.62, b), lip = bloom * smooth(0.36, 0.49, b) * (1 - smooth(0.49, 0.53, b)); if (back || t > 0.05) q = mix(q, CREAM, back * 0.17 + grain * smooth(0.05, 0.4, t) * 0.2);
      const pool = (1 - smooth(0.4, 1.7, d)) * 0.75 + (1 - smooth(1, 8, d)) * 0.4, dark = (1 + (body(X, Y) - 0.5) * 2 * mottle - Math.max(0, -t) * 0.36 * grain - lip * 0.13) * (1 - Math.min(0.85, pool * rim * 1.15)), p = (j * W + i) * 4;
      D[p] = clamp(q[0] * dark, 0, 255); D[p + 1] = clamp(q[1] * dark, 0, 255); D[p + 2] = clamp(q[2] * (dark + pool * rim * 0.22), 0, 255); D[p + 3] = 255 * clamp(d * k, 0, 1) * clamp(typeof alpha === 'function' ? alpha(X, Y, d) : alpha, 0, 1);
    }
    y.putImageData(im, 0, 0); this.x.drawImage(c, 0, from); return this;
  }
  /** A brush pen gone round twice, never quite the same way, and lifted here and there. */
  line(pts: readonly (readonly [number, number])[], width = 1.7, color: Rgb = INKY, alpha = 0.9, loose = 0.8): this {
    const x = this.x, k = this.k; x.strokeStyle = `rgb(${color.map(Math.round).join(' ')} / ${alpha})`;
    for (let go = 0; go < 2; go++) {
      const r = new Rng(this.seed + ++this.n * 31), a = wobble(r, 13), b = wobble(r, 11), w = wobble(r, 19), dry = wobble(r, 23); let t = 0;
      for (let i = 1; i < pts.length; i++) {
        const [X0, Y0] = pts[i - 1]!, [X1, Y1] = pts[i]!, len = Math.hypot(X1 - X0, Y1 - Y0), n = Math.max(1, Math.ceil(len / 3));
        for (let q = 0; q < n; q++) { const f = q / n, g = (q + 1.15) / n, at = (v: number, s: number): [number, number] => [(X0 + (X1 - X0) * v + a(s) * loose) * k, (Y0 + (Y1 - Y0) * v + b(s) * loose) * k]; x.lineWidth = width * k * (go ? 0.45 : 0.8 + w(t) * 0.75); x.globalAlpha = smooth(-0.95, -0.35, dry(t)); x.beginPath(); x.moveTo(...at(f, t)); t += len / n; x.lineTo(...at(g, t)); x.stroke(); }
      }
    }
    x.globalAlpha = 1; return this;
  }
}
const corners = (x0: number, y0: number, x1: number, y1: number, r: number): [number, number][] => {
  const out: [number, number][] = []; for (const [cx, cy, from] of [[x1 - r, y0 + r, -90], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, 90], [x0 + r, y0 + r, 180]] as const) for (let a = 0; a <= 90; a += 22.5) { const t = ((from + a) * Math.PI) / 180; out.push([cx + Math.cos(t) * r, cy + Math.sin(t) * r]); }
  out.push(out[0]!); return out;
};
const round = (cx: number, cy: number, r: number, from = 0, to = 360): [number, number][] => Array.from({ length: Math.ceil(Math.abs(to - from) / 9) + 1 }, (_, i) => { const t = ((Math.min(to, from + i * 9)) * Math.PI) / 180; return [cx + Math.cos(t) * r, cy + Math.sin(t) * r]; });

/** Pressed steel with the light coming from top left. The first wash went on wet and got away past the line in places. */
function plate(w: number, hgt: number, seed: number): HTMLCanvasElement {
  const r = new Rng(seed), drift = clouds(r, 21), cx = w / 2 + SPILL, cy = hgt / 2 + SPILL, body = box(cx, cy, w / 2 - 3, hgt / 2 - 3, 13), W = w + SPILL * 2, H = hgt + SPILL * 2;
  return new Sheet(W, H, seed).wash((x, y) => body(x, y) + 0.5 + (drift(x, y) - 0.4) * 15, [122, 122, 206], { alpha: 0.5, rag: 0.5, rim: 0.5, mottle: 0.4, grain: 0.5 })
    .wash(body, (x, y, d) => { const low = (x / W) * 0.35 + (y / H) * 0.65 + (drift(x + 40, y) - 0.5) * 0.9, c = mix(mix([255, 240, 212], [176, 180, 226], smooth(0.02, 0.5, low)), [94, 92, 166], smooth(0.45, 1, low)); return mix(c, [226, 142, 138], smooth(0.56, 0.74, drift(x * 1.3 + 90, y * 1.3)) * 0.5 * smooth(0, 3, d)); }, { rag: 1.3, rim: 0.42, mottle: 0.16, bloom: 0.8, grain: 0.7 })
    .wash(box(cx, cy, w / 2 - 11, hgt / 2 - 12, 7), (x, y) => mix([36, 34, 74], [78, 56, 110], smooth(0.3, 0.7, drift(x, y + 30))), { rag: 1.3, rim: 0.5, mottle: 0.25, bloom: 0.5, grain: 0.5 }).node;
}
/** The rubber over the paint: each rib one pull of a loaded brush, wet where it lands and dry by the far side, with paper left along the top for the light. */
function ribs(w: number, hgt: number, rows: number, seed: number): HTMLCanvasElement {
  const s = new Sheet(w, hgt, seed), r = new Rng(seed), worn = clouds(r, 20), top = 15, pitch = (hgt - 2 * top) / rows, l = 15, R = w - 15;
  for (let i = 0; i < rows; i++) {
    const y = top + pitch * (i + 0.5) + r.range(-0.5, 0.5), b = pitch * r.range(0.27, 0.33), sag = wobble(r, 24), fat = wobble(r, 15), from = l + r.range(-0.5, 2), to = R - r.range(-0.5, 2.5), tone = r.next(), span: [number, number] = [y - b * 1.5 - 3, y + b * 1.5 + 6];
    const pull: Shape = (x, Y) => { const u = (x - from) / (to - from), half = b * (0.9 + fat(x) * 0.18); return Math.min(half - Math.abs(Y - y - sag(x) * 0.9), (x - from) * 0.9, (to - x) * 0.9 + 1) - smooth(0.75, 1, u) * 0.5; };
    s.wash((x, Y) => pull(x, Y - 2.1) + 1, [18, 15, 36], { alpha: 0.6, rag: 0.7, rim: 0, grain: 0.4, span })
      .wash(pull, (x, Y) => mix(mix([92, 98, 168], [154, 108, 160], tone * 0.7 + (worn(x, Y) - 0.5) * 1.1 + 0.15), CREAM, smooth(b * 0.1, -b * 0.9, Y - y) * (0.22 + smooth(0.36, 0.6, worn(x * 0.7, i * 31)) * 0.6)), { alpha: (x, Y) => 0.9 - smooth(0.42, 0.7, worn(x, Y)) * 0.3 - smooth(0.7, 1, (x - from) / (to - from)) * 0.25, rag: 1, rim: 0.42, mottle: 0.2, grain: 0.6, span });
  }
  return s.line(corners(4, 3.4, w - 3, hgt - 4, 12), 1.9, INKY, 0.92, 1.25).line(corners(11.5, 12.5, w - 11.5, hgt - 12.5, 7), 1.1, INKY, 0.6, 1).node;
}
/** How far past the line a wash may run, in px. */
const SPILL = 9;
/** Paint deep enough to fill the pedal: the top HEAD px are its edge. Rising it's wet, and feels its way up in fingers; going down it dries, streaky, to a hard line. */
const HEAD = 24;
function paint(w: number, hgt: number, color: Rgb, seed: number, wet: boolean): HTMLCanvasElement {
  const r = new Rng(seed), shore = wobble(r, 15), finger = wobble(r, 5.5), hair = wobble(r, 1.6), deep = clouds(r, 30), line = (x: number): number => HEAD - (wet ? shore(x) * 7 + Math.max(0, finger(x)) * 8 : shore(x) * 4 + hair(x) * 4.5);
  return new Sheet(w, hgt + HEAD, seed).wash((x, y) => y - line(x), (x, y, d) => mix(mix(color, [246, 255, 246], 0.42 * deep(x, y) + smooth(9, 0, d) * (wet ? 0.3 : 0.05)), mix(color, INKY, 0.3), smooth(HEAD, hgt, y) * 0.75 + (deep(x + 50, y) - 0.5) * 0.5), { rag: wet ? 2.4 : 0.8, rim: wet ? 0.3 : 0.6, mottle: 0.3, bloom: 1, grain: wet ? 0.8 : 1.6, alpha: (x, _y, d) => (wet ? 0.35 + 0.65 * smooth(0, 9, d) : 0.82 + 0.18 * smooth(0, 30, d) - smooth(26, 2, d) * smooth(0.1, 0.7, hair(x * 0.6)) * 0.5) }).node;
}
/** Wet paint thrown up off the top edge in tongues: there's more up there. */
function lick(w: number, hgt: number, color: Rgb, seed: number): HTMLCanvasElement {
  const n = wobble(new Rng(seed), 6), tongues = [[0.14, 0.34, 9], [0.33, 0.72, 12], [0.52, 1, 13], [0.71, 0.62, 11], [0.88, 0.38, 8]] as const;
  const shape: Shape = (x, y) => { const up = (hgt - y) / hgt; let d = -9; for (const [at, tall, half] of tongues) { const v = up / (tall * 0.92); if (v < 1) d = Math.max(d, half * (1 - v) ** 0.75 * (0.8 + up * 0.2) - Math.abs(x - at * w - Math.sin(up * 4.5 + at * 9) * 4 * up + n(y + at * 90) * 0.9)); } return d; };
  return new Sheet(w, hgt, seed).wash(shape, (_x, y, d) => mix(color, [250, 255, 246], smooth(hgt * 0.35, hgt, y) * 0.6 * smooth(0, 6, d)), { alpha: (_x, y) => 0.25 + 0.7 * smooth(0, hgt * 0.7, y), rag: 0.9, rim: 0.3 }).node;
}
function shade(w: number, hgt: number, seed: number): HTMLCanvasElement { return new Sheet(w, hgt, seed).wash(box(w / 2, hgt / 2, w / 2 - 4, hgt / 2 - 4, 22), [14, 12, 28], { alpha: (_x, _y, d) => 0.5 * smooth(0, 17, d), rag: 1.6, rim: 0, grain: 0, mottle: 0 }).node; }

/** Three spokes, thin rim: the kind that came with somebody else's car. */
function wheel(d: number): HTMLCanvasElement {
  const s = new Sheet(d, d, 61), loose = clouds(new Rng(62), 22), c = d / 2, R = c - 7, rim: Shape = (x, y) => 6.2 - Math.abs(Math.hypot(x - c, y - c) - R + 4);
  const spoke = (deg: number): Shape => { const t = (deg * Math.PI) / 180, X = Math.cos(t), Y = Math.sin(t); return (x, y) => { const a = (x - c) * X + (y - c) * Y, b = Math.abs((y - c) * X - (x - c) * Y); return Math.min(a, R - 5 - a, 6.5 - a * 0.035 - b); }; };
  for (const a of [4, 176, 90]) s.wash(spoke(a), (_x, y) => mix(STEEL, WARM, smooth(d * 0.6, d * 0.3, y) * 0.5), { rag: 1, rim: 0.5, bloom: 0.8 });
  for (const a of [4, 176, 90]) { const t = (a * Math.PI) / 180; for (const q of [24, 36, 47]) s.wash(disc(c + Math.cos(t) * q * (d / 160), c + Math.sin(t) * q * (d / 160), 2.4), INKY, { rag: 0.3, rim: 0 }); }
  s.wash((x, y) => rim(x, y) + 1 + (loose(x, y) - 0.45) * 11, [132, 116, 166], { alpha: 0.5, rag: 0.4, rim: 0.45, grain: 0.5 });
  s.wash(rim, (x, y, q) => mix(mix([58, 46, 78], [104, 76, 104], loose(x + 30, y)), [226, 206, 196], smooth(3, 7.5, q) * (0.2 + smooth(d * 0.62, 0, x + y - d * 0.4) * 0.55) * (0.5 + loose(y, x))), { rag: 1.2, rim: 0.55, mottle: 0.35, bloom: 0.7 });
  s.wash(disc(c, c, 17), (x, y) => mix([42, 38, 64], STEEL, smooth(c + 12, c - 16, x * 0.4 + y * 0.6) * 0.6), { rag: 0.8 }).wash(disc(c, c, 8.5), HOT, { rag: 0.6, mottle: 0.25 });
  // A turn of tape at the top: that's how you know where straight on is.
  s.wash((x, y) => Math.min(rim(x, y), 8 - Math.abs(x - c), c - y), WARM, { rag: 0.4 });
  return s.line(round(c, c, R + 2.2), 1.7).line(round(c, c, R - 10), 1.2, INKY, 0.8).line(round(c, c, 17), 1.3).node;
}
/** A round lamp out of an older car. */
function lamp(d: number): HTMLCanvasElement {
  const c = d / 2, s = new Sheet(d, d, 83), fl = (x: number): number => 0.5 + 0.5 * Math.sin((x - c) * 0.95);
  s.wash(disc(c, c, c - 3), (x, y) => mix([104, 102, 138], WARM, smooth(d * 0.8, d * 0.15, x * 0.4 + y * 0.6) * 0.85), { rag: 0.8 })
    .wash(disc(c, c, c - 8.5), (x, y) => mix(mix([255, 250, 226], [246, 190, 104], smooth(c * 0.1, c * 0.85, Math.hypot(x - c, y - c * 0.94))), [196, 132, 78], fl(x) * 0.26), { rag: 0.8, rim: 0.4, mottle: 0.16, bloom: 0.6 });
  for (const q of [-0.5, 0, 0.5]) { const X = c + q * c * 0.9, H = Math.sqrt(Math.max(0, (c - 11) ** 2 - (X - c) ** 2)); s.line([[X, c - H], [X, c + H]], 0.9, [142, 92, 62], 0.5, 0.5); }
  return s.line(round(c, c, c - 3.5), 1.8).line(round(c, c, c - 8.5), 1.1, INKY, 0.75).line(round(c, c, c - 14, 195, 255), 2.2, [255, 255, 250], 0.9).node;
}
/** The frame and the night in the glass. Their lamps go over it. */
function mirror(w: number, hgt: number): [HTMLCanvasElement, HTMLCanvasElement] {
  const face = box(w / 2, hgt / 2, w / 2 - 3, hgt / 2 - 3, 15), glass = box(w / 2, hgt / 2, w / 2 - 8.5, hgt / 2 - 8.5, 10), n = clouds(new Rng(9), 14);
  const back = new Sheet(w, hgt, 91).wash(face, (x, y) => mix([40, 36, 60], [150, 142, 166], smooth(hgt * 0.5, 2, y + x * 0.06) * 0.8), { rag: 0.8 })
    .wash(glass, (x, y) => { const road = Math.abs(x - w / 2) < 2 + (y - hgt * 0.5) * 1.9 && y > hgt * 0.5; return road ? [58, 58, 98] : y > hgt * 0.5 ? [44, 52, 92] : mix([150, 140, 190], [64, 84, 150], smooth(hgt * 0.5, 6, y) + (n(x, y) - 0.5) * 0.5); }, { rag: 0.6 });
  const front = new Sheet(w, hgt, 92).line(corners(3.5, 3.5, w - 3.5, hgt - 3.5, 14), 1.8).line(corners(8.5, 8.5, w - 8.5, hgt - 8.5, 10), 1.1, INKY, 0.8).line([[17, 12.5], [w * 0.4, 11.5]], 1.6, [255, 255, 250], 0.5).line([[w * 0.62, hgt - 12], [w * 0.68, 12]], 2.2, [255, 255, 250], 0.16);
  return [back.node, front.node];
}
/** Where a thumb goes: ridges round a whorl. */
function print(w: number, hgt: number): HTMLCanvasElement {
  const s = new Sheet(w, hgt, 7), r = new Rng(21), c = w / 2, m = hgt * 0.53;
  s.wash((x, y) => (1 - Math.hypot((x - c) / (w / 2 - 2), (y - hgt / 2) / (hgt / 2 - 2))) * 20, CREAM, { alpha: (_x, _y, d) => 0.34 * smooth(0, 7, d), rim: 0, rag: 2 });
  for (let k = 1; k < 7; k++) { const a = k * (w / 2 - 4) / 6.3, b = a * 1.34, gap = r.range(-60, 200); s.line(Array.from({ length: 38 }, (_, i) => { const t = ((gap + 24 + i * 8.4) * Math.PI) / 180; return [c + Math.cos(t) * a, m + Math.sin(t) * b + (Math.sin(t) < 0 ? 0 : a * 0.12)]; }), 1.9, [255, 249, 230], 0.95, 0.9); }
  return s.node;
}
/** The handbrake: a rubber grip on a steel stalk, with the button on the end. */
function lever(w: number, hgt: number): HTMLCanvasElement {
  const c = w / 2;
  return new Sheet(w, hgt, 131).wash(box(c, hgt * 0.7, 5, hgt * 0.34, 3), STEEL, { rag: 0.7, rim: 0.5 }).wash(box(c, hgt * 0.45, 10, hgt * 0.33, 8), (x, y) => mix([70, 62, 104], [34, 30, 58], smooth(c - 8, c + 9, x + y * 0.05)), { rag: 0.9, rim: 0.45, mottle: 0.25, bloom: 0.6 }).wash(box(c, 8, 6.5, 6, 4), HOT, { rag: 0.5, mottle: 0.2 })
    .line(corners(c - 10, hgt * 0.12, c + 10, hgt * 0.78, 8), 1.7).line(corners(c - 6.5, 2.5, c + 6.5, hgt * 0.14, 4), 1.4).line([[c - 7, hgt * 0.4], [c + 7, hgt * 0.38]], 1.1, INKY, 0.6).line([[c - 7, hgt * 0.53], [c + 7, hgt * 0.51]], 1.1, INKY, 0.6).line([[c - 5, hgt * 0.2], [c - 5.5, hgt * 0.34]], 2, CREAM, 0.6).node;
}
function puff(d: number, seed: number): HTMLCanvasElement { return new Sheet(d, d, seed).wash(disc(d / 2, d / 2, d / 2 - 7), [246, 240, 232], { alpha: (_x, _y, q) => 0.55 * smooth(0, d * 0.34, q), rag: 7, rim: 0, mottle: 0.08, grain: 0.3 }).node; }

/** How high the paint stands: at nothing its edge has gone too. */
const stand = (v: number): string => `translateY(${((1 - v) * 117).toFixed(1)}%)`;
const control = (cls: string, label: string, ...kids: (Node | null)[]): HTMLElement => h('div', { class: `mw-ped ${cls}`, role: 'button', 'aria-label': label }, ...kids);
/** A number that gives a little: it goes down with your foot and comes back up past where it started. */
class Spring { v = 0; private s = 0; step(to: number, dt: number, stiff: number, damping: number): number { for (let n = Math.max(1, Math.ceil(dt / 0.008)), d = dt / n; n-- > 0;) { this.s += ((to - this.v) * stiff - this.s * damping) * d; this.v += this.s * d; } return this.v; } still(): void { this.v = this.s = 0; } }

export class Pedals {
  readonly root = el('mw-pedals off');
  private gas!: HTMLElement; private brake!: HTMLElement; private flash!: HTMLElement; private look!: HTMLElement; private wheel!: HTMLElement;
  private gasPlate!: HTMLElement; private brakePlate!: HTMLElement; private fill!: HTMLElement; private stain!: HTMLElement; private dried!: HTMLElement; private violet!: HTMLElement; private red!: HTMLElement; private theirs!: HTMLElement; private thumb!: HTMLElement; private foot!: HTMLElement; private hand!: HTMLElement;
  private painted = false; private laid = -1; private R = 80;
  private gasDown = new Spring(); private brakeDown = new Spring(); private turn = 0; private level = 0; private mark = 0; private dry = 0; private heat = 0;
  private wrote = new Map<HTMLElement, number>(); private pressed = 0; private steered = 0; private tried = 0; private slid = 0; private hold = 0;

  constructor(private game: Game, private input: Input | null) { if (input?.mode === 'touch') this.paint(); }

  reset(): void { this.gasDown.still(); this.brakeDown.still(); this.turn = this.pressed = this.steered = this.tried = this.slid = this.hold = 0; this.wrote.clear(); }

  /** While the rest's still loading on a phone; otherwise the first time a finger comes near. */
  private paint(): void {
    this.painted = true;
    const well = el('mw-ped-well', this.stain = el('mw-ped-level mw-ped-stain', el('mw-ped-paint', paint(66, 144, BLUE, 33, false))), this.fill = el('mw-ped-level', el('mw-ped-paint', paint(66, 144, BLUE, 27, true)), this.dried = el('mw-ped-paint mw-ped-dry', paint(66, 144, BLUE, 29, false)), this.violet = el('mw-ped-paint mw-ped-red', paint(66, 144, WARMING, 27, true)), this.red = el('mw-ped-paint mw-ped-red', paint(66, 144, HOT, 27, true))));
    this.gas = control('mw-ped-gas', 'Gas. Slide up past the top to boost', el('mw-ped-shade', shade(118, 190, 3)), el('mw-ped-glow'), this.gasPlate = el('mw-ped-plate', el('mw-ped-lick', lick(84, 46, BLUE, 15)), el('mw-ped-steel', plate(90, 164, 41)), well, ribs(90, 164, 9, 43)), el('mw-ped-steam', puff(44, 5), puff(52, 8), puff(40, 12)), this.thumb = el('mw-ped-print', print(50, 64)));
    this.brake = control('mw-ped-brake', 'Brake. Slide up past the top for the handbrake, to slide', el('mw-ped-shade', shade(140, 118, 4)), el('mw-ped-lever', el('mw-ped-pull'), lever(44, 84)), el('mw-ped-glow'), this.brakePlate = el('mw-ped-plate', el('mw-ped-steel', plate(112, 92, 51)), ribs(112, 92, 4, 53)), this.foot = el('mw-ped-print', print(50, 64)));
    this.flash = control('mw-ped-flash', 'Flash your lights to race them', el('mw-ped-glow'), lamp(64));
    const [back, front] = mirror(100, 46); this.look = control('mw-ped-look', 'Look back', back, el('mw-ped-glass', this.theirs = el('mw-ped-lamps', h('i'), h('i'))), front);
    this.wheel = h('div', { class: 'mw-ped mw-ped-wheel', role: 'img', 'aria-label': 'Slide your left thumb to steer' }, wheel(160)); this.hand = el('mw-ped mw-ped-print mw-ped-hand', print(50, 64));
    this.root.append(this.wheel, this.hand, this.brake, this.gas, this.look, this.flash);
  }

  private place(): void {
    const T = this.input!.touch, at = (e: HTMLElement, p: TouchPad): void => { e.style.cssText = `left:${p.x}px;top:${p.y}px;width:${p.w}px;height:${p.h}px`; };
    this.laid = T.laid; at(this.gas, T.gas); at(this.brake, T.brake); at(this.flash, T.flash); at(this.look, T.look);
    this.R = T.steer.reach * 1.02; this.wheel.style.width = this.wheel.style.height = `${this.R * 2}px`; this.wrote.clear();
  }

  /** Writes a style only when what it's showing has moved enough to see. */
  private write(e: HTMLElement, v: number, how: (v: number) => void): void { const q = Math.round(v * 250); if (this.wrote.get(e) !== q) { this.wrote.set(e, q); how(v); } }

  update(dt: number): void {
    const I = this.input, on = I?.mode === 'touch'; flag(this.root, 'off', !on); if (!I || !on) return;
    const { sim } = this.game, c = sim.car, D = sim.duel, r = sim.rival, T = I.touch;
    I.offer(!!r && (r.waiting ? Math.abs(Sim.along(c) - Sim.along(r)) < 74 : D.on && sim.mods.flashSpirit > 0), !!r && D.on && D.gap > 10 && D.gap < 260 && !this.game.run.ended);
    if (!this.painted) this.paint(); if (this.laid !== T.laid) this.place();
    const S = I.state, limit = sim.mods.heatLimit;

    // The gas: how far down, how much blue's in it, how hot that is.
    const go = this.gasDown.step(T.floor ? 1.3 : S.throttle, dt, 900, 38), stop = this.brakeDown.step(T.squeeze, dt, 900, 40);
    this.write(this.gasPlate, go, (v) => { this.gasPlate.style.transform = `perspective(520px) translateY(${(v * 3).toFixed(1)}px) rotateX(${(1 + v * 12).toFixed(1)}deg) scale(${(1 - v * 0.03).toFixed(3)})`; });
    this.write(this.brakePlate, stop, (v) => { this.brakePlate.style.transform = `perspective(340px) translateY(${(v * 4).toFixed(1)}px) rotateX(${(1 + v * 15).toFixed(1)}deg) scale(${(1 - v * 0.05).toFixed(3)})`; });
    const ease = 1 - Math.exp(-dt / 0.07), was = this.level; this.level += (clamp(c.nerve / c.stats.nerveMax, 0, 1) - this.level) * ease; this.heat += ((c.cooked ? 1 : c.heat / limit) - this.heat) * ease;
    // It leaves a stain behind that takes its time to fade down after it.
    this.mark = Math.max(this.level, this.mark - dt * 0.07); this.dry = clamp(this.dry + (was - this.level > 0.02 * dt ? dt / 0.25 : this.level - was > 0.02 * dt ? -dt / 0.35 : 0), 0, 1);
    this.write(this.fill, this.level, (v) => { this.fill.style.transform = stand(v); }); this.write(this.stain, this.mark, (v) => { this.stain.style.transform = stand(v); }); this.write(this.dried, this.dry, (v) => { this.dried.style.opacity = v.toFixed(2); });
    // Blue to red by way of violet: straight across it goes through grey.
    this.write(this.red, this.heat, (v) => { this.violet.style.opacity = smooth(0.22, 0.55, v).toFixed(2); this.red.style.opacity = smooth(0.55, 0.9, v).toFixed(2); });
    flag(this.gas, 'ready', !c.boosting && !c.cooked && c.nerve > 14); flag(this.gas, 'floored', c.boosting); flag(this.gas, 'hot', c.cooked || c.heat > limit * 0.78); flag(this.gas, 'cooked', c.cooked); flag(this.gas, 'dry', T.floor && !c.boosting); flag(this.brake, 'on', T.brake.down); flag(this.brake, 'pulled', T.hand); flag(this.gas, 'free', sim.rig.free > 0 && !c.cooked);

    // The wheel: your thumb has it by the top of the rim, so it goes round under it.
    const st = T.steer, W = this.root.clientWidth, H = this.root.clientHeight, R = this.R, full = clamp((st.x - st.x0) / st.reach, -1, 1); this.turn += ((st.on ? full : 0) - this.turn) * (1 - Math.exp(-dt / (st.on ? 0.018 : 0.09)));
    const a = Math.asin(clamp(this.turn, -1, 1) * 0.94), x = st.on ? clamp(st.x0, R * 0.5, W) : Math.max(R + 18, W * 0.02 + R), y = st.on ? Math.min(st.y + Math.cos(a) * (R - 9), H + R * 0.3) : H - R * 0.42;
    this.write(this.wheel, a * 4 + x * 3.1 + y * 7.3, () => { this.wheel.style.transform = `translate(${(x - R).toFixed(1)}px, ${(y - R).toFixed(1)}px) rotate(${a.toFixed(3)}rad)`; }); flag(this.wheel, 'held', st.on);

    if (T.look.show && r) {
      // In a mirror left is left: their lamps are on the side they're on.
      const side = clamp((r.leg === c.leg ? r.d - c.d : 0) / 7.5, -1, 1), near = clamp(16 / D.gap, 0.16, 1.2);
      this.write(this.theirs, side * 9 + near * 3, () => { this.theirs.style.transform = `translate(${(side * 26).toFixed(1)}px, ${(near * 4).toFixed(1)}px) scale(${near.toFixed(2)})`; });
    }
    flag(this.look, 'off', !T.look.show); flag(this.look, 'on', T.look.down); flag(this.flash, 'off', !T.flash.show); flag(this.flash, 'on', T.flash.down);

    this.hints(dt);
  }

  /** Nobody reads on a road. A thumb print on the thing you haven't tried yet, until you've tried it. */
  private hints(dt: number): void {
    const { sim, save } = this.game, c = sim.car, T = this.input!.touch, new_ = (q: string): boolean => !save.taught.includes(q), learnt = (q: string): void => { if (new_(q)) save.taught.push(q); };
    if (T.gas.down) this.pressed += dt; if (this.pressed > 0.5) learnt('gas'); if (T.steer.on && Math.abs(T.steer.value) > 0.15) this.steered += dt; if (this.steered > 0.5) learnt('wheel');
    if (c.boosting) this.tried += dt; if (this.tried > 0.25) learnt('floor');
    const gas = new_('gas') && !this.input!.autoThrottle, boost = !gas && new_('floor') && c.nerve > 40 && !c.cooked && !T.brake.down && !sim.duel.on, wheel = new_('wheel');
    // The first tight bend: the brake, and up past its top.
    if (c.slide > 0.5) this.slid += dt; if (this.slid > 0.6) learnt('slide'); const slide = !gas && !wheel && new_('slide') && sim.leg.spec.place === 'touge' && !sim.duel.on && c.speed > 14 && Math.abs(c.leg.at(c.s + c.speed * 1.2).curv) > 0.013; this.hold = slide ? 2.5 : this.hold - dt;
    flag(this.foot, 'slide', this.hold > 0 && !T.hand);
    flag(this.thumb, 'press', gas && !T.gas.down); flag(this.thumb, 'slide', boost); flag(this.hand, 'off', !wheel || T.steer.on);
    if (wheel && !T.steer.on) this.write(this.hand, this.R + this.root.clientHeight, () => { const R = this.R; this.hand.style.left = `${Math.max(R + 18, this.root.clientWidth * 0.02 + R) - 25}px`; this.hand.style.top = `${this.root.clientHeight - R * 1.42 - 24}px`; });
  }
}
