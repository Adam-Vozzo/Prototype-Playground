import * as THREE from 'three';
import type { Rgb } from '../core/types';

/**
 * What a surface is made of. Carried per vertex; paint/surfaces/*.ts decides how each is painted.
 * Numbers 0–19 are paint/surfaces/generic.ts, 20–39 road.ts, 40–59 city.ts, 60–79 nature.ts. Add yours in your own range.
 */
export const K = {
  PLAIN: 0, CONCRETE: 1, METAL: 2, GLASS: 3, WOOD: 4, PLASTER: 5, TILE: 6,
  ASPHALT: 20, MARKING: 21, SIGN: 22, PARAPET: 23, STEEL: 24, PANEL: 25, BORE: 26, DECAL: 27, REFLECT: 28, BLOCKS: 29, UNDERSIDE: 30, VERGE: 31, POOL: 32, FLASH: 33, LENS: 34, IVY: 35,
  WINDOWS: 40, OFFICE: 41, FLATS: 42, SHOPS: 43, CITYSIGN: 44, STAIRS: 45, CORRUGATED: 46, CONTAINER: 47, LATTICE: 48, TRAIN: 49, SEA: 50, STREETS: 51, ROOFTILE: 52, BLINK: 53, WALL: 54, HULL: 55, TREES: 56, YARD: 57, TOWER: 58, STEAM: 59,
  FOLIAGE: 60, GRASS: 61, ROCK: 62, WATER: 63, BARK: 64,
  // CARD: a leaf-atlas picture that turns to face you (surfaces/nature.ts). SOIL: forest floor. BRINE: open water, uv = metres along, metres off shore. FALL: falling water. WIRE: a line that never gets thinner than a pixel.
  CARD: 65, SOIL: 70, BRINE: 71, FALL: 72, WIRE: 73, STONE: 74, SHOJI: 75, KAWARA: 76, BALLAST: 77, RAILCAR: 78, FIELD: 79,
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
  /** 0–255, spare: which picture of the leaf atlas a painted card shows (see surfaces/nature.ts). */
  cell?: number;
}

/**
 * Collects triangles for one draw call. Attributes: position (relative to `origin`), normal, uv (metres unless the
 * kind says otherwise), aTint (rgb + kind), aInfo (glow, seed, sway, 0), aRoad (s, d, h: road space, which lights it by the street lamps).
 */
export class Mesher {
  // Typed and grown by doubling: a chunk is tens of thousands of vertices, built while driving.
  private size = 0; private room = 3072;
  private p = new Float32Array(this.room * 3); private n = new Int8Array(this.room * 3); private u = new Float32Array(this.room * 2);
  private t = new Uint8ClampedArray(this.room * 4); private i = new Uint8ClampedArray(this.room * 4); private r = new Float32Array(this.room * 3);
  private brush: Brush = { color: [1, 1, 1] };
  private road: [number, number, number] = [0, 99, 0];
  constructor(public origin: THREE.Vector3) {}
  /** Start afresh somewhere else, keeping the room it has grown: nothing to allocate for the next one. */
  reset(origin: THREE.Vector3): this { this.origin = origin; this.size = 0; return this.use({ color: [1, 1, 1] }).near(0, 99, 0); }
  get empty(): boolean { return this.size === 0; }
  get triangles(): number { return this.size / 3; }
  use(b: Brush): this { this.brush = b; return this; }
  /** Road space for the following vertices, when it isn't given per vertex. */
  near(s: number, d: number, h: number): this { this.road = [s, d, h]; return this; }

  vert(x: number, y: number, z: number, nx: number, ny: number, nz: number, u: number, v: number, road = this.road): void {
    if (this.size === this.room) this.grow();
    const b = this.brush, o = this.origin, c = b.color, k = this.size++, a = k * 3, q = k * 4, P = this.p, N = this.n, T = this.t, I = this.i, R = this.r;
    P[a] = x - o.x; P[a + 1] = y - o.y; P[a + 2] = z - o.z;
    N[a] = Math.round(nx * 127); N[a + 1] = Math.round(ny * 127); N[a + 2] = Math.round(nz * 127);
    this.u[k * 2] = u; this.u[k * 2 + 1] = v;
    T[q] = c[0] * 255; T[q + 1] = c[1] * 255; T[q + 2] = c[2] * 255; T[q + 3] = b.kind ?? 0;
    I[q] = (b.glow ?? 0) * 255; I[q + 1] = (b.seed ?? 0) * 255; I[q + 2] = (b.sway ?? 0) * 255; I[q + 3] = b.cell ?? 0;
    R[a] = road[0]; R[a + 1] = road[1]; R[a + 2] = road[2];
  }
  /** Room for this many vertices from the start: growing a big one in the middle of a drive would hold a frame up. */
  reserve(vertices: number): this { if (vertices > this.room) this.grow(Math.ceil(vertices / this.room)); return this; }
  private grow(k = 2): void {
    this.room *= k;
    const more = <T extends Float32Array | Int8Array | Uint8ClampedArray>(a: T): T => { const b = new (a.constructor as new (n: number) => T)(a.length * k); b.set(a); return b; };
    this.p = more(this.p); this.n = more(this.n); this.u = more(this.u); this.t = more(this.t); this.i = more(this.i); this.r = more(this.r);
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
  /** What build() copies, uncopied: these look straight into the mesher's own memory, so they're good until its next reset(). */
  views(): Record<'position' | 'normal' | 'uv' | 'aTint' | 'aInfo' | 'aRoad', THREE.BufferAttribute> {
    const n = this.size, A = THREE.BufferAttribute, bytes = (a: Uint8ClampedArray): Uint8Array => new Uint8Array(a.buffer, 0, n * 4);
    return {
      position: new A(this.p.subarray(0, n * 3), 3), normal: new A(this.n.subarray(0, n * 3), 3, true), uv: new A(this.u.subarray(0, n * 2), 2),
      aTint: new A(bytes(this.t), 4, true), aInfo: new A(bytes(this.i), 4, true), aRoad: new A(this.r.subarray(0, n * 3), 3),
    };
  }
  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry(), n = this.size;
    g.setAttribute('position', new THREE.BufferAttribute(this.p.slice(0, n * 3), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(this.n.slice(0, n * 3), 3, true));
    g.setAttribute('uv', new THREE.BufferAttribute(this.u.slice(0, n * 2), 2));
    g.setAttribute('aTint', new THREE.BufferAttribute(new Uint8Array(this.t.slice(0, n * 4).buffer), 4, true));
    g.setAttribute('aInfo', new THREE.BufferAttribute(new Uint8Array(this.i.slice(0, n * 4).buffer), 4, true));
    g.setAttribute('aRoad', new THREE.BufferAttribute(this.r.slice(0, n * 3), 3));
    g.computeBoundingSphere();
    return g;
  }
}

/** Collects lights to be drawn as soft painted sprites: position, colour, size in metres, and how far they smear down a wet road. */
export class Glows {
  readonly at: number[] = []; readonly color: number[] = []; readonly size: number[] = [];
  /** Per light, the seed of the sign it belongs to (see napping() in materials.ts), or 1: burns all night. */
  readonly seed: number[] = []; whose = 1;
  constructor(readonly origin: THREE.Vector3) {}
  add(p: ArrayLike<number>, color: Rgb, size: number, streak = 1): void {
    this.at.push(p[0]! - this.origin.x, p[1]! - this.origin.y, p[2]! - this.origin.z); this.color.push(...color); this.size.push(size, streak); this.seed.push(this.whose);
  }
}
