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

export const V = (x: number, y: number, z: number) => new Vector3(x, y, z);

/** Skin over a row of matching closed outlines, flat shaded, ends capped. */
export function loft(k: Kit, look: Look, rows: [number, number, number][][]): Kit {
  const pos: number[] = [];
  const quad = (a: number[], b: number[], c: number[], d: number[]) => pos.push(...a, ...b, ...c, ...a, ...c, ...d);
  const m = rows[0].length;
  for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < m; j++) quad(rows[i][j], rows[i + 1][j], rows[i + 1][(j + 1) % m], rows[i][(j + 1) % m]);
  const a = rows[0], b = rows[rows.length - 1];
  for (let j = 1; j < m - 1; j++) pos.push(...a[0], ...a[j], ...a[j + 1], ...b[0], ...b[j + 1], ...b[j]);
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.computeVertexNormals();
  return k.matrix(g, look, new Matrix4(), true);
}
