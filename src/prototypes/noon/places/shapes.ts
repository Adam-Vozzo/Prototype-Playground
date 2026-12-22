/** Small modelling helpers shared by the daylight places. */
import { BufferAttribute, BufferGeometry, Matrix4, Vector3 } from 'three';
import type { Kit, Look } from '../kit';

export type P2 = [number, number];
export const ease = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
/** Leaves quickly, arrives slowly. */
export const settle = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 - (1 - t) ** 3);

/** Repeat inner points of a lathe profile so its corners stay sharp. */
export const crisp = (p: P2[]): P2[] => p.flatMap((q, i) => (i && i < p.length - 1 ? [q, q] : [q])) as P2[];

/** Thick pipe standing on y. */
export function pipe(k: Kit, look: Look, x: number, y: number, z: number, ro: number, ri: number, h: number, seg = 72): Kit {
  return k.lathe(look, x, y, z, crisp([[ri, 0], [ro, 0], [ro, h], [ri, h], [ri, 0]]), seg);
}

/** Flat prism: a convex outline (x,z, any winding) from y0 to y1. */
export function prism(k: Kit, look: Look, outline: P2[], y0: number, y1: number): Kit {
  let a = 0;
  outline.forEach(([x, z], i) => {
    const [u, v] = outline[(i + 1) % outline.length];
    a += x * v - u * z;
  });
  const o = a > 0 ? outline : [...outline].reverse();
  const pos: number[] = [], nor: number[] = [];
  const tri = (p: number[][], n: number[]) => p.forEach((q) => { pos.push(...q); nor.push(...n); });
  for (let i = 1; i < o.length - 1; i++) {
    tri([[o[0][0], y1, o[0][1]], [o[i + 1][0], y1, o[i + 1][1]], [o[i][0], y1, o[i][1]]], [0, 1, 0]);
    tri([[o[0][0], y0, o[0][1]], [o[i][0], y0, o[i][1]], [o[i + 1][0], y0, o[i + 1][1]]], [0, -1, 0]);
  }
  for (let i = 0; i < o.length; i++) {
    const [x, z] = o[i], [u, v] = o[(i + 1) % o.length], l = Math.hypot(u - x, v - z) || 1;
    const n = [(v - z) / l, 0, -(u - x) / l];
    tri([[x, y0, z], [x, y1, z], [u, y1, v]], n);
    tri([[x, y0, z], [u, y1, v], [u, y0, v]], n);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3));
  return k.matrix(g, look, new Matrix4(), true);
}

/** Rotation about y that turns local +z towards (dx, dz). */
export const facing = (dx: number, dz: number) => Math.atan2(dx, dz);
export const V = (x: number, y: number, z: number) => new Vector3(x, y, z);
