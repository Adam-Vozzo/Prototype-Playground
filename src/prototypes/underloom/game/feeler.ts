/**
 * Rays for the light: how far to the nearest triangle, and nothing else. The tree's own `raycastFirst` makes an object for every hit, with its
 * point, face and corner weights. A town asks half a million times and wants one number, so this walks the same tree and keeps no more than that.
 */
import { MeshBVH } from 'three-mesh-bvh';
import type { V3 } from './types';

/** The tree as it lies in memory: 32 bytes to a node, six numbers of bounds, then where its triangles or its second child are. */
interface Flat {
  f: Float32Array;
  u: Uint32Array;
  s: Uint16Array;
  pos: ArrayLike<number>;
  index: ArrayLike<number>;
}
const NODE = 8,
  LEAF = 0xffff;
const known = new WeakMap<MeshBVH, Flat>(),
  stack = new Uint32Array(256),
  far0 = new Float64Array(256);
function flat(bvh: MeshBVH): Flat {
  let t = known.get(bvh);
  if (!t) {
    const root = MeshBVH.serialize(bvh, { cloneBuffers: false }).roots[0];
    known.set(bvh, (t = { f: new Float32Array(root), u: new Uint32Array(root), s: new Uint16Array(root), pos: bvh.geometry.getAttribute('position').array, index: bvh.geometry.index!.array }));
  }
  return t;
}

/** Distance along `dir` (unit length) to the nearest triangle, either side of it, or -1. `any`: the first one found will do. `normal` gets the way it faces. */
export function feeler(bvh: MeshBVH, from: V3, dir: V3, far: number, any = false, normal?: V3): number {
  const { f, u, s, pos, index } = flat(bvh),
    { x: ox, y: oy, z: oz } = from,
    { x: dx, y: dy, z: dz } = dir,
    // Nought times infinity, on the very edge of a node, is not a number: every test below then lets the node in.
    ix = 1 / dx,
    iy = 1 / dy,
    iz = 1 / dz,
    // Which of a node's bounds one comes to first.
    ax = ix >= 0 ? 0 : 3,
    ay = iy >= 0 ? 1 : 4,
    az = iz >= 0 ? 2 : 5,
    bx = 3 - ax,
    by = 5 - ay,
    bz = 7 - az,
    // The triangles are looked at along the ray's longest side, sheared so that it runs straight: what two of them share is worked out alike for both, and
    // nothing slips between. The same sums as three's Ray.intersectTriangle, so that the light is the same to the last digit.
    [wx, wy, wz] = [Math.abs(dx), Math.abs(dy), Math.abs(dz)],
    kz = wx >= wy && wx >= wz ? 0 : wy >= wz ? 1 : 2,
    d = [dx, dy, dz],
    o = [ox, oy, oz],
    kx = (kz + (d[kz] >= 0 ? 1 : 2)) % 3,
    ky = (kz + (d[kz] >= 0 ? 2 : 1)) % 3,
    [okx, oky, okz] = [o[kx], o[ky], o[kz]],
    [sx, sy, sz] = [d[kx] / d[kz], d[ky] / d[kz], 1 / d[kz]];
  let best = far,
    hit = -1,
    top = 1;
  stack[0] = 0;
  far0[0] = 0;
  while (top) {
    if (far0[--top] > best) continue;
    let n = stack[top];
    for (;;) {
      if (s[n * 2 + 15] === LEAF) {
        for (let i = u[n + 6], end = i + s[n * 2 + 14]; i < end; i++) {
          const a = index[i * 3] * 3,
            b = index[i * 3 + 1] * 3,
            c = index[i * 3 + 2] * 3,
            akz = pos[a + kz] - okz,
            bkz = pos[b + kz] - okz,
            ckz = pos[c + kz] - okz,
            akx = pos[a + kx] - okx - sx * akz,
            aky = pos[a + ky] - oky - sy * akz,
            bkx = pos[b + kx] - okx - sx * bkz,
            bky = pos[b + ky] - oky - sy * bkz,
            ckx = pos[c + kx] - okx - sx * ckz,
            cky = pos[c + ky] - oky - sy * ckz,
            p = ckx * bky - cky * bkx,
            q = akx * cky - aky * ckx,
            w = bkx * aky - bky * akx;
          if ((p < 0 || q < 0 || w < 0) && (p > 0 || q > 0 || w > 0)) continue;
          const det = p + q + w;
          if (det === 0) continue;
          const t = (sz * (p * akz + q * bkz + w * ckz)) / det;
          if (t < 0 || t > best || (t === best && hit >= 0)) continue;
          if (any) return t;
          best = t;
          hit = i;
        }
        break;
      }
      const l = n + NODE,
        r = n + u[n + 6] * NODE;
      let l0 = Math.max((f[l + ax] - ox) * ix, (f[l + ay] - oy) * iy, (f[l + az] - oz) * iz, 0),
        r0 = Math.max((f[r + ax] - ox) * ix, (f[r + ay] - oy) * iy, (f[r + az] - oz) * iz, 0);
      if (l0 > best || l0 > Math.min((f[l + bx] - ox) * ix, (f[l + by] - oy) * iy, (f[l + bz] - oz) * iz)) l0 = Infinity;
      if (r0 > best || r0 > Math.min((f[r + bx] - ox) * ix, (f[r + by] - oy) * iy, (f[r + bz] - oz) * iz)) r0 = Infinity;
      if (l0 === Infinity && r0 === Infinity) break;
      const left = l0 <= r0;
      if (l0 !== Infinity && r0 !== Infinity) {
        stack[top] = left ? r : l;
        far0[top++] = left ? r0 : l0;
      }
      n = left ? l : r;
    }
  }
  if (hit < 0) return -1;
  if (normal) {
    const a = index[hit * 3] * 3,
      b = index[hit * 3 + 1] * 3,
      c = index[hit * 3 + 2] * 3,
      [e1x, e1y, e1z] = [pos[b] - pos[a], pos[b + 1] - pos[a + 1], pos[b + 2] - pos[a + 2]],
      [e2x, e2y, e2z] = [pos[c] - pos[a], pos[c + 1] - pos[a + 1], pos[c + 2] - pos[a + 2]];
    normal.set(e1y * e2z - e1z * e2y, e1z * e2x - e1x * e2z, e1x * e2y - e1y * e2x).normalize();
  }
  return best;
}
