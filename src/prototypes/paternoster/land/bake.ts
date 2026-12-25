/** Collects static geometry into chunks about one screen across, so whatever is off screen costs nothing. */
import * as THREE from 'three';
import { rgb } from '../core/math';
import { Shape, type V3 } from '../look/mesh';
import type { Stage } from '../look/stage';
import { tileIndex, type Tile } from '../look/tiles';

export type C3 = readonly [number, number, number];
export const c3 = (hex: number, k = 1): C3 => {
  const [r, g, b] = rgb(hex);
  return [Math.min(1, r * k), Math.min(1, g * k), Math.min(1, b * k)];
};
export const scale3 = (c: C3, k: number): C3 => [Math.min(1, c[0] * k), Math.min(1, c[1] * k), Math.min(1, c[2] * k)];
export const mix3 = (a: C3, b: C3, t: number): C3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** What a flat surface looks like. */
export interface Paint {
  tile: Tile;
  c: C3;
  /** Colour along the top edge; same as `c` if missing. */
  top?: C3;
  /** Texture repeats per metre. 0 stretches one tile over the face. */
  uv?: number;
  glow?: number;
  sway?: number;
}
type Q4 = readonly [C3, C3, C3, C3];

/** One quad, corners counter-clockwise from the front: bottom left, bottom right, top right, top left. */
export function quad(s: Shape, a: V3, b: V3, c: V3, d: V3, uv: readonly [number, number, number, number], tile: Tile, col: Q4, glow = 0, sway = 0): void {
  const ux = b[0] - a[0];
  const uy = b[1] - a[1];
  const uz = b[2] - a[2];
  const vx = d[0] - a[0];
  const vy = d[1] - a[1];
  const vz = d[2] - a[2];
  let nx = uy * vz - uz * vy;
  let ny = uz * vx - ux * vz;
  let nz = ux * vy - uy * vx;
  const l = Math.hypot(nx, ny, nz) || 1;
  nx /= l;
  ny /= l;
  nz /= l;
  const t = tileIndex(tile);
  const [u0, v0, u1, v1] = uv;
  const put = (p: V3, cc: C3, u: number, v: number, sw: number) => {
    s.pos.push(p[0], p[1], p[2]);
    s.nor.push(nx, ny, nz);
    s.col.push(cc[0], cc[1], cc[2]);
    s.uvs.push(u, v);
    s.dat.push(t, sw, glow, 0);
  };
  // swaying things hang from their top edge
  put(a, col[0], u0, v0, sway);
  put(b, col[1], u1, v0, sway);
  put(c, col[2], u1, v1, 0);
  put(a, col[0], u0, v0, sway);
  put(c, col[2], u1, v1, 0);
  put(d, col[3], u0, v1, 0);
}

export class Bake {
  private chunks = new Map<string, Shape>();
  constructor(readonly size = 14) {}
  at(x: number, z: number, peek = false): Shape {
    const k = `${Math.floor(x / this.size)},${Math.floor(z / this.size)}${peek ? 'p' : ''}`;
    let s = this.chunks.get(k);
    if (!s) this.chunks.set(k, (s = new Shape()));
    return s;
  }
  add(shape: Shape, x: number, y: number, z: number, yaw = 0, o: { peek?: boolean; tint?: number; scale?: number } = {}): void {
    this.at(x, z, o.peek).add(shape, { at: [x, y, z], rot: [0, yaw, 0], tint: o.tint, scale: o.scale });
  }

  private cols(p: Paint): Q4 {
    const t = p.top ?? p.c;
    return [p.c, p.c, t, t];
  }
  private uv(p: Paint, a: number, b: number, y0: number, y1: number): readonly [number, number, number, number] {
    const r = p.uv ?? 0.5;
    // whole tiles stretched, or measured in metres
    return r === 0 ? [0, 0, 1, 1] : [a * r, y0 * r, b * r, y1 * r];
  }
  /** Faces south (towards the camera). */
  south(x0: number, x1: number, y0: number, y1: number, z: number, p: Paint, peek = false): void {
    if (x1 - x0 < 1e-3 || y1 - y0 < 1e-3) return;
    quad(this.at((x0 + x1) / 2, z - 0.01, peek), [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], this.uv(p, x0, x1, y0, y1), p.tile, this.cols(p), p.glow, p.sway);
  }
  /** Faces east (+x). Seen when it's left of the screen. */
  east(x: number, z0: number, z1: number, y0: number, y1: number, p: Paint, peek = false): void {
    if (z1 - z0 < 1e-3 || y1 - y0 < 1e-3) return;
    quad(this.at(x, (z0 + z1) / 2, peek), [x, y0, z1], [x, y0, z0], [x, y1, z0], [x, y1, z1], this.uv(p, -z1, -z0, y0, y1), p.tile, this.cols(p), p.glow, p.sway);
  }
  /** Faces west (-x). Seen when it's right of the screen. */
  west(x: number, z0: number, z1: number, y0: number, y1: number, p: Paint, peek = false): void {
    if (z1 - z0 < 1e-3 || y1 - y0 < 1e-3) return;
    quad(this.at(x, (z0 + z1) / 2, peek), [x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0], this.uv(p, z0, z1, y0, y1), p.tile, this.cols(p), p.glow, p.sway);
  }
  /** Lies flat. */
  flat(x0: number, z0: number, x1: number, z1: number, y: number, p: Paint, peek = false): void {
    const r = p.uv ?? 0.5;
    quad(this.at((x0 + x1) / 2, (z0 + z1) / 2, peek), [x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], r === 0 ? [0, 0, 1, 1] : [x0 * r, -z1 * r, x1 * r, -z0 * r], p.tile, this.cols(p), p.glow, p.sway);
  }
  /** A box without the sides nobody sees (north and bottom). */
  box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, p: Paint, o: { peek?: boolean; lid?: Paint; ends?: boolean } = {}): void {
    this.south(x0, x1, y0, y1, z1, p, o.peek);
    if (o.ends !== false) {
      this.west(x0, z0, z1, y0, y1, p, o.peek);
      this.east(x1, z0, z1, y0, y1, p, o.peek);
    }
    this.flat(x0, z0, x1, z1, y1, o.lid ?? { ...p, c: p.top ?? p.c }, o.peek);
  }

  get triangles(): number {
    let n = 0;
    for (const s of this.chunks.values()) n += s.triangles;
    return n;
  }
  finish(stage: Stage, root: THREE.Group): void {
    for (const [k, s] of this.chunks) {
      if (!s.pos.length) continue;
      const m = stage.mesh(s, k.endsWith('p') ? 'peek' : 'static');
      m.matrixAutoUpdate = false;
      m.updateMatrix();
      root.add(m);
    }
    this.chunks.clear();
  }
}
