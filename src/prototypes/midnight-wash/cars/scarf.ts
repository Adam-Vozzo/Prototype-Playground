import * as THREE from 'three';
import type { CarState } from '../core/types';
import { smooth } from '../core/rng';

/** Joints along it, metres of cloth, half its width where it's widest, half its thickness. */
const N = 24, LONG = 1.78, WIDE = 0.088, THICK = 0.006;
/** Stitches across (each column is a rib of the knit), tassels, and points down a tassel. */
const ACROSS = 6, TASSELS = 7, DOWN = 5;
/** Which pieces of it are knitted in the second colour: a broad band and a narrow one near the tail, one further up. */
const BANDS = new Set([10, 11, 18, 19, 21]);
type Tint = readonly [number, number, number];
const RED: Tint = [0.92, 0.085, 0.05], BACK: Tint = [0.6, 0.04, 0.06], CREAM: Tint = [1, 0.9, 0.66], STRAW: Tint = [0.9, 0.68, 0.4];
/** The side of the car the scarf flies along, as a table of how far out the bodywork comes: metres a cell, cells along, cells up. */
const CELL = 0.1, ALONG = 32, UP = 16;
/** A tassel's outline: side by side at the hem, loose lower down, and then a point. */
const PLAIT = [0.0115, 0.0112, 0.0106, 0.0088, 0.004];

/**
 * A long knitted scarf out of the driver's window. Each joint chases the one before it, so whatever the window does (a slide, a swerve, the brakes) runs down the
 * cloth and cracks at the end; the wind adds waves that travel the same way and grow as they go. Slow down and it sinks; stop and it hangs down the door.
 * One small mesh, moved in the car's own space, painted with the car's own material. Nothing is allocated while it flies.
 */
export class Scarf {
  readonly mesh: THREE.Mesh;
  /** Each joint: which way the cloth runs (out from the car, up), how fast that's changing, and how far it's wrung. */
  private out = new Float64Array(N + 1); private outV = new Float64Array(N + 1); private up = new Float64Array(N + 1); private upV = new Float64Array(N + 1);
  /** Where each joint is, and which way it faces across: x, y, z, x, y, z. */
  private at = new Float64Array((N + 1) * 6);
  private pos: Float32Array; private nor: Float32Array; private side = new Float32Array(ALONG * UP); private geo = new THREE.BufferGeometry();
  private wave = 0; private t = 0; private reel = 1; private v = 0; private gust = 0;

  /** `from`: where it leaves the window. `body`: the car's own solid mesh, to keep clear of. */
  constructor(material: THREE.Material, private from: readonly number[], body: THREE.BufferGeometry) {
    this.feel(body);
    const sheet = N * 2 * (ACROSS + 1), verts = sheet * 2 + TASSELS * DOWN * 2, tint = new Uint8Array(verts * 4), info = new Uint8Array(verts * 4), index: number[] = [];
    this.pos = new Float32Array(verts * 3); this.nor = new Float32Array(verts * 3);
    const paint = (v: number, c: Tint, rib: number): void => {
      for (let i = 0; i < 3; i++) tint[v * 4 + i] = Math.round(Math.min(1, c[i]! * rib) * 255); tint[v * 4 + 3] = 3;
      // No ink between its colours: the seed makes up what the colour takes off the number the ink goes by (celMaterial).
      const id = (c[0] * 0.31 + c[1] * 0.57 + c[2] * 0.73) * rib; info[v * 4 + 1] = Math.round(((2.385 - id) % 1) / 0.71 * 255) & 255;
    };
    // Every piece has its own two rows, so the bands have clean edges.
    let v = 0; for (let face = 0; face < 2; face++) for (let k = 0; k < N; k++) {
      for (let row = 0; row < 2; row++) for (let a = 0; a <= ACROSS; a++, v++) { const band = BANDS.has(k); paint(v, face ? (band ? STRAW : BACK) : band ? CREAM : RED, a & 1 ? 1 : 0.84); if (row && a < ACROSS) { const q = v - ACROSS - 1; if (face) index.push(q, v + 1, v, q, q + 1, v + 1); else index.push(q, v, v + 1, q, v + 1, q + 1); } }
    }
    for (let n = 0; n < TASSELS; n++) for (let k = 0; k < DOWN; k++) { paint(v, CREAM, n & 1 ? 1 : 0.9); paint(v + 1, CREAM, n & 1 ? 1 : 0.9); if (k) index.push(v - 2, v, v + 1, v - 2, v + 1, v - 1); v += 2; }
    const g = this.geo, moving = (a: Float32Array): THREE.BufferAttribute => { const b = new THREE.BufferAttribute(a, 3); b.setUsage(THREE.DynamicDrawUsage); return b; };
    g.setAttribute('position', moving(this.pos)); g.setAttribute('normal', moving(this.nor)); g.setAttribute('aTint', new THREE.BufferAttribute(tint, 4, true)); g.setAttribute('aInfo', new THREE.BufferAttribute(info, 4, true)); g.setAttribute('aBone', new THREE.BufferAttribute(new Uint8Array(verts * 4), 4)); g.setIndex(index);
    this.mesh = new THREE.Mesh(g, material); this.mesh.frustumCulled = false; this.mesh.layers.set(1); // not in the wet road's mirror
    for (let i = 0; i <= N; i++) { this.out[i] = 0.4; this.up[i] = -0.2; }
  }

  /** How far out the bodywork comes, all along that side. */
  private feel(g: THREE.BufferGeometry): void {
    const P = g.attributes.position!.array, I = g.index!.array, S = this.side, raw = new Float32Array(ALONG * UP), z0 = this.from[2]! - 2 * CELL;
    for (let k = 0; k < I.length; k += 3) {
      const a = I[k]! * 3, b = I[k + 1]! * 3, c = I[k + 2]! * 3; if (Math.max(P[a]!, P[b]!, P[c]!) < 0.3) continue;
      const n = Math.min(12, 1 + Math.ceil(Math.max(Math.abs(P[a + 2]! - P[b + 2]!), Math.abs(P[a + 2]! - P[c + 2]!), Math.abs(P[a + 1]! - P[b + 1]!), Math.abs(P[a + 1]! - P[c + 1]!)) / CELL * 1.5));
      for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) { const u = i / n, w = j / n, r = 1 - u - w, q = Math.floor((P[a + 2]! * r + P[b + 2]! * u + P[c + 2]! * w - z0) / CELL), y = Math.floor((P[a + 1]! * r + P[b + 1]! * u + P[c + 1]! * w) / CELL); if (q < 0 || q >= ALONG || y < 0 || y >= UP) continue; const o = q * UP + y; raw[o] = Math.max(raw[o]!, P[a]! * r + P[b]! * u + P[c]! * w); }
    }
    for (let q = 0; q < ALONG; q++) for (let y = 0; y < UP; y++) { let m = 0; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const a = q + i, b = y + j; if (a >= 0 && a < ALONG && b >= 0 && b < UP) m = Math.max(m, raw[a * UP + b]!); } S[q * UP + y] = m; }
  }
  /** The same table, read between its cells. */
  private flank(y: number, z: number): number {
    const a = Math.max(0, Math.min(ALONG - 1.001, (z - this.from[2]!) / CELL + 1.5)), b = Math.max(0, Math.min(UP - 1.001, y / CELL - 0.5)), i = Math.floor(a), j = Math.floor(b), u = a - i, w = b - j, S = this.side, o = i * UP + j;
    return (S[o]! * (1 - u) + S[o + UP]! * u) * (1 - w) + (S[o + 1]! * (1 - u) + S[o + UP + 1]! * u) * w;
  }

  /** `roll`: how far the body leans, which the cloth doesn't. */
  update(c: CarState, dt: number, roll: number): void {
    const V = c.speed, blow = smooth(3, 24, V), course = Math.atan2(c.vd, Math.max(4, c.vs)), slip = (c.yaw - course) * blow, turn = Math.max(-2.5, Math.min(2.5, c.yawRate)) * 0.1;
    this.t += dt; this.v += (V - this.v) * (1 - Math.exp(-dt / 0.3)); this.wave += dt * (2.2 + this.v * 0.27); this.reel += (0.5 + 0.5 * blow - this.reel) * (1 - Math.exp(-dt / 0.5));
    this.gust += (0.75 + 0.35 * Math.sin(this.t * 0.83) * Math.sin(this.t * 1.37 + 1) - this.gust) * (1 - Math.exp(-dt / 0.4));
    // The wind holds it up; its own weight pulls it down; the car swings it about.
    const wantOut = Math.max(0.12, Math.min(1.25, 0.1 + 0.3 * blow + slip * 0.9 + turn - c.ay * 0.012)), wantUp = -1.38 * (1 - blow) * (1 - blow) + 0.13 * blow - Math.max(0, -c.ax) * 0.012 * blow + roll * 0.5;
    const O = this.out, OV = this.outV, E = this.up, EV = this.upV, w = 42 + this.v * 0.9, K = w * w, C = 2 * 0.64 * w, steps = Math.max(1, Math.ceil(Math.min(dt, 0.05) * 300)), h = Math.min(dt, 0.05) / steps;
    for (let n = 0; n < steps; n++) for (let i = N; i >= 0; i--) { const a = i ? O[i - 1]! : wantOut, b = i ? E[i - 1]! : wantUp; OV[i]! += ((a - O[i]!) * K - OV[i]! * C) * h; O[i]! += OV[i]! * h; EV[i]! += ((b - E[i]!) * K - EV[i]! * C) * h; E[i]! += EV[i]! * h; }
    this.lay(blow); this.sew();
  }

  /** Where the cloth goes: out over the sill, clear of the car, and off down the wind. */
  private lay(blow: number): void {
    const A = this.at, [X, Y, Z] = this.from as [number, number, number], ds = (LONG * this.reel) / N, p = this.wave, strong = (0.1 + 0.9 * blow) * this.gust; let x = X - 0.05, y = Y + 0.01, z = Z;
    for (let i = 0; i <= N; i++) {
      const u = i / N, grow = strong * (0.06 + 0.94 * u), sill = Math.exp(-u / 0.07), o = i * 6;
      const a = this.out[i]! + sill * 1.0 + grow * (0.62 * Math.sin(8.4 * u - p) + 0.2 * Math.sin(14.1 * u - p * 1.73 + 1.1)), e = this.up[i]! * (1 - sill) + sill * 0.15 + grow * (0.5 * Math.sin(7.1 * u - p * 0.91 + 2.2) + 0.17 * Math.sin(15.3 * u - p * 1.61));
      const ce = Math.cos(e), dx = Math.sin(a) * ce, dy = Math.sin(e), dz = Math.cos(a) * ce;
      if (i) { x += dx * ds; y += dy * ds; z += dz * ds; }
      // Never through the car, and never on the road.
      const clear = this.flank(y, z) + 0.035 + 0.3 * WIDE, off = x - clear * smooth(0.02, 0.14, u), k = 0.05; x += off > k ? 0 : off < -k ? -off : ((k - off) * (k - off)) / (4 * k); y = Math.max(y, 0.1);
      A[o] = x; A[o + 1] = y; A[o + 2] = z;
      // Across it: upright like a flag, leaning with the wave, and wrung right over now and then so the other side shows.
      const wring = 0.45 + strong * u * (1.05 * Math.sin(5.2 * u - p * 0.57) + 1.5 * u * Math.sin(this.t * 0.9 - u * 2.6)), hx = dz, hz = -dx, l = 1 / (Math.sqrt(hx * hx + hz * hz) || 1), sx = hx * l, sz = hz * l, ux = -dy * dx, uy = dx * dx + dz * dz, uz = -dy * dz, m = 1 / (Math.sqrt(ux * ux + uy * uy + uz * uz) || 1), cw = Math.cos(wring), sw = Math.sin(wring);
      A[o + 3] = ux * m * cw + sx * sw; A[o + 4] = uy * m * cw; A[o + 5] = uz * m * cw + sz * sw;
    }
  }

  /** The sheet, both sides of it, and the fringe. */
  private sew(): void {
    const A = this.at, P = this.pos, Q = this.nor, half = N * 2 * (ACROSS + 1); let v = 0;
    for (let k = 0; k < N; k++) for (let row = 0; row < 2; row++) {
      const i = k + row, u = i / N, o = i * 6, b = Math.max(0, i - 1) * 6, f = Math.min(N, i + 1) * 6, tx = A[f]! - A[b]!, ty = A[f + 1]! - A[b + 1]!, tz = A[f + 2]! - A[b + 2]!, X = A[o + 3]!, Y = A[o + 4]!, Z = A[o + 5]!;
      let nx = ty * Z - tz * Y, ny = tz * X - tx * Z, nz = tx * Y - ty * X; const l = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1); nx *= l; ny *= l; nz *= l;
      // Bunched at the window, widest a third of the way down, a little narrower at the tail.
      const wide = WIDE * (0.42 + 0.58 * smooth(0, 0.3, u)) * (1 - 0.24 * smooth(0.35, 1, u)), bunch = 1 - smooth(0, 0.3, u);
      for (let a = 0; a <= ACROSS; a++, v++) {
        const e = (a / ACROSS) * 2 - 1, cup = (0.022 * e * e + 0.016 * bunch * Math.cos(e * 7)) * (wide / WIDE), x = A[o]! + X * wide * e + nx * cup, y = A[o + 1]! + Y * wide * e + ny * cup, z = A[o + 2]! + Z * wide * e + nz * cup, j = v * 3, r = (v + half) * 3, t = THICK * (1 - 0.7 * e * e), tip = -0.45 * e;
        P[j] = x + nx * t; P[j + 1] = y + ny * t; P[j + 2] = z + nz * t; P[r] = x - nx * t; P[r + 1] = y - ny * t; P[r + 2] = z - nz * t;
        const mx = nx + X * tip, my = ny + Y * tip, mz = nz + Z * tip; Q[j] = mx; Q[j + 1] = my; Q[j + 2] = mz; Q[r] = -mx; Q[r + 1] = -my; Q[r + 2] = -mz;
      }
    }
    // Tassels: each carries the wave on by itself, a little late and a little apart.
    v = half * 2; const o = N * 6, q = (N - 2) * 6, wide = WIDE * 0.76, X = A[o + 3]!, Y = A[o + 4]!, Z = A[o + 5]!; let tx = A[o]! - A[q]!, ty = A[o + 1]! - A[q + 1]!, tz = A[o + 2]! - A[q + 2]!; const l = 1 / (Math.sqrt(tx * tx + ty * ty + tz * tz) || 1); tx *= l; ty *= l; tz *= l;
    const nx = ty * Z - tz * Y, ny = tz * X - tx * Z, nz = tx * Y - ty * X, strong = this.gust * Math.min(1, this.v / 24), step = (0.155 * (0.8 + 0.2 * this.reel)) / (DOWN - 1);
    for (let n = 0; n < TASSELS; n++) {
      const e = ((n + 0.5) / TASSELS) * 2 - 1, late = n * 1.9; let x = A[o]! + X * wide * e, y = A[o + 1]! + Y * wide * e, z = A[o + 2]! + Z * wide * e;
      for (let k = 0; k < DOWN; k++) {
        const u = k / (DOWN - 1), sway = strong * (0.6 * Math.sin(8.4 - this.wave + u * 2.4 + late * 0.12) + 0.14 * Math.sin(this.wave * 1.9 + late - u * 2)), fan = e * 0.12 + strong * u * 0.13 * Math.sin(this.wave * 1.3 + late * 1.7);
        if (k) { const s = step * (0.9 + 0.2 * ((n * 7) % 5) / 4); x += (tx + nx * sway + X * fan) * s; y += (ty + ny * sway + Y * fan - 0.35 * (1 - strong)) * s; z += (tz + nz * sway + Z * fan) * s; y = Math.max(y, 0.04); }
        for (let d = -1; d < 2; d += 2, v++) { const j = v * 3, w = PLAIT[k]! * d; P[j] = x + X * w; P[j + 1] = y + Y * w; P[j + 2] = z + Z * w; Q[j] = nx; Q[j + 1] = ny; Q[j + 2] = nz; }
      }
    }
    const g = this.geo.attributes; g.position!.needsUpdate = g.normal!.needsUpdate = true;
  }
  dispose(): void { this.geo.dispose(); }
}
