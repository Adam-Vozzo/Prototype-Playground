import * as THREE from 'three';
import type { Rgb } from '../core/types';

/**
 * What a surface is made of. Carried per vertex; paint/surfaces/*.ts decides how each is painted.
 * Numbers 0–19 are paint/surfaces/generic.ts, 20–39 road.ts, 40–59 city.ts, 60–79 nature.ts. Add yours in your own range.
 */
export const K = {
  PLAIN: 0, CONCRETE: 1, METAL: 2, GLASS: 3, WOOD: 4, PLASTER: 5, TILE: 6,
  ASPHALT: 20, MARKING: 21, SIGN: 22,
  WINDOWS: 40,
  FOLIAGE: 60, GRASS: 61, ROCK: 62, WATER: 63, BARK: 64,
} as const;
export type Kind = (typeof K)[keyof typeof K];

export interface Brush {
  color: Rgb;
  kind?: Kind;
  /** Light it gives off by itself, 0–1 (stored up to 1, multiplied in the shader by the mood's `electric`). */
  glow?: number;
  /** 0–1, any number that should differ between neighbours (window pattern, pigment drift). */
  seed?: number;
  /** Metres the wind moves it, 0–1. */
  sway?: number;
}

/**
 * Collects triangles for one draw call. Attributes: position (relative to `origin`), normal, uv (metres unless the
 * kind says otherwise), aTint (rgb + kind), aInfo (glow, seed, sway, 0), aRoad (s, d, h: road space, which lights it by the street lamps).
 */
export class Mesher {
  private p: number[] = []; private n: number[] = []; private u: number[] = []; private t: number[] = []; private i: number[] = []; private r: number[] = [];
  private brush: Brush = { color: [1, 1, 1] };
  private road: [number, number, number] = [0, 99, 0];
  constructor(readonly origin: THREE.Vector3) {}
  get empty(): boolean { return this.p.length === 0; }
  get triangles(): number { return this.p.length / 9; }
  use(b: Brush): this { this.brush = b; return this; }
  /** Road space for the following vertices, when it isn't given per vertex. */
  near(s: number, d: number, h: number): this { this.road = [s, d, h]; return this; }

  vert(x: number, y: number, z: number, nx: number, ny: number, nz: number, u: number, v: number, road = this.road): void {
    const b = this.brush, o = this.origin;
    this.p.push(x - o.x, y - o.y, z - o.z); this.n.push(nx, ny, nz); this.u.push(u, v);
    this.t.push(b.color[0], b.color[1], b.color[2], (b.kind ?? 0) / 255);
    this.i.push(b.glow ?? 0, b.seed ?? 0, b.sway ?? 0, 0);
    this.r.push(road[0], road[1], road[2]);
  }
  /** Corners in world space, counter-clockwise seen from the front. uv runs a(0,0) b(u,0) c(u,v) d(0,v); defaults to metres. */
  quad(a: ArrayLike<number>, b: ArrayLike<number>, c: ArrayLike<number>, d: ArrayLike<number>, opts: { uv?: [number, number, number, number]; roads?: [number, number, number][] } = {}): void {
    const ux = b[0]! - a[0]!, uy = b[1]! - a[1]!, uz = b[2]! - a[2]!, vx = d[0]! - a[0]!, vy = d[1]! - a[1]!, vz = d[2]! - a[2]!;
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const [u0, v0, u1, v1] = opts.uv ?? [0, 0, Math.hypot(ux, uy, uz), Math.hypot(vx, vy, vz)];
    const P = [a, b, c, a, c, d], U = [[u0, v0], [u1, v0], [u1, v1], [u0, v0], [u1, v1], [u0, v1]], R = [0, 1, 2, 0, 2, 3];
    for (let k = 0; k < 6; k++) { const q = P[k]!; this.vert(q[0]!, q[1]!, q[2]!, nx, ny, nz, U[k]![0]!, U[k]![1]!, opts.roads?.[R[k]!]); }
  }
  /** Box standing on (x, y, z), turned by `heading`: w across, h up, l along. */
  box(x: number, y: number, z: number, heading: number, w: number, h: number, l: number, faces = { top: true, bottom: false }): void {
    const c = Math.cos(heading), n = Math.sin(heading), hw = w / 2, hl = l / 2;
    const q = (a: number, e: number, up: number): [number, number, number] => [x + c * a + n * e, y + up, z + n * a - c * e];
    const A = q(-hw, -hl, 0), B = q(hw, -hl, 0), C = q(hw, hl, 0), D = q(-hw, hl, 0), E = q(-hw, -hl, h), F = q(hw, -hl, h), G = q(hw, hl, h), H = q(-hw, hl, h);
    this.quad(A, B, F, E); this.quad(B, C, G, F); this.quad(C, D, H, G); this.quad(D, A, E, H);
    if (faces.top) this.quad(E, F, G, H);
    if (faces.bottom) this.quad(D, C, B, A);
  }
  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    const u8 = (a: number[]): Uint8Array => Uint8Array.from(a, (v) => Math.max(0, Math.min(255, Math.round(v * 255))));
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(Int8Array.from(this.n, (v) => Math.round(v * 127)), 3, true));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(this.u), 2));
    g.setAttribute('aTint', new THREE.BufferAttribute(u8(this.t), 4, true));
    g.setAttribute('aInfo', new THREE.BufferAttribute(u8(this.i), 4, true));
    g.setAttribute('aRoad', new THREE.BufferAttribute(new Float32Array(this.r), 3));
    g.computeBoundingSphere();
    return g;
  }
}

/** Collects lights to be drawn as soft painted sprites: position, colour, size in metres, and how far they smear down a wet road. */
export class Glows {
  readonly at: number[] = []; readonly color: number[] = []; readonly size: number[] = [];
  constructor(readonly origin: THREE.Vector3) {}
  add(p: ArrayLike<number>, color: Rgb, size: number, streak = 1): void {
    this.at.push(p[0]! - this.origin.x, p[1]! - this.origin.y, p[2]! - this.origin.z); this.color.push(...color); this.size.push(size, streak);
  }
}
