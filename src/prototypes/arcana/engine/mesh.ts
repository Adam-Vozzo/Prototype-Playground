import type { Grid } from './clay';

/** One instance per merged face. 20 bytes: i16×4 (x,y,z,face) · u8×4 (w,h,ao,flags) · u8×4 (rgb,–) · i8×4 (normal,–). */
export interface FaceMesh {
  count: number;
  pos: Int16Array;
  size: Uint8Array;
  color: Uint8Array;
  normal: Int8Array;
  /** Local bounds: x0 y0 z0 x1 y1 z1. */
  bounds: number[];
}

/** Separable box blur, twice: close to a gaussian. Works in place on a padded copy. */
function blur(src: Float32Array, nx: number, ny: number, nz: number, r: number): Float32Array {
  const a = src, w = 1 / (2 * r + 1), line = new Float32Array(Math.max(nx, ny, nz));
  const run = (start: number, step: number, n: number) => {
    let s = 0;
    for (let i = 0; i < n; i++) line[i] = a[start + i * step];
    for (let i = 0; i < Math.min(r, n); i++) s += line[i];
    for (let i = 0; i < n; i++) {
      if (i + r < n) s += line[i + r];
      if (i - r - 1 >= 0) s -= line[i - r - 1];
      a[start + i * step] = s * w;
    }
  };
  for (let pass = 0; pass < 2; pass++) {
    for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) run((z * ny + y) * nx, 1, nx);
    for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++) run(z * ny * nx + x, nx, ny);
    for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) run(y * nx + x, nx * ny, nz);
  }
  return a;
}

/**
 * Turn a voxel grid into its visible faces, merged where colour and light agree.
 * Every surface voxel gets a smooth normal and an occlusion value (0 open … 15 deep in a fold), both
 * from blurred copies of the solid, so forms read as sculpted rather than as stairs.
 * cull: face directions no camera can see, e.g. 'z-' (backs) or 'y-' (undersides).
 */
export function meshGrid(g: Grid, merge = true, cull = '', soft = 2): FaceMesh {
  const { nx, ny, nz, col, flag } = g, n = nx * ny * nz, pad = 4;
  const at = (x: number, y: number, z: number) => (x < 0 || y < 0 || z < 0 || x >= nx || y >= ny || z >= nz ? 0 : col[(z * ny + y) * nx + x]);
  const PX = nx + 2 * pad, PY = ny + 2 * pad, PZ = nz + 2 * pad, id = (x: number, y: number, z: number) => ((z + pad) * PY + y + pad) * PX + x + pad;
  const occ = new Float32Array(PX * PY * PZ);
  for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0, i = (z * ny + y) * nx; x < nx; x++, i++) if (col[i]) occ[id(x, y, z)] = 1;
  const near = blur(occ.slice(), PX, PY, PZ, soft), far = blur(occ, PX, PY, PZ, 5);
  const nrm = new Int32Array(n).fill(-1), aoc = new Uint8Array(n), ids = new Map<number, number>();
  // Directions in 63 steps on metal, where every wobble shows in the reflection, and 31 elsewhere.
  const Q = (v: number, fine: boolean) => (fine ? Math.round(v * 31) : Math.round(v * 15) * 2) + 31;
  const light = (x: number, y: number, z: number): number => {
    const i = (z * ny + y) * nx + x;
    if (nrm[i] >= 0) return nrm[i];
    const p = id(x, y, z);
    let a = near[p - 1] - near[p + 1], b = near[p - PX] - near[p + PX], c = near[p - PX * PY] - near[p + PX * PY];
    const L = Math.hypot(a, b, c) || 1; a /= L; b /= L; c /= L;
    const m = (flag[i] & 8) !== 0;
    // How full is the neighbourhood a little way out from the true surface? `near` tells how far inside
    // it this voxel's centre sits, so gentle slopes don't show a ring at every step.
    const out = 4 + Math.max(-1.5, Math.min(1.5, (near[p] - 0.5) * (2 * soft + 1)));
    const sx = Math.max(-pad, Math.min(nx + pad - 1.01, x + a * out)), sy = Math.max(-pad, Math.min(ny + pad - 1.01, y + b * out)), sz = Math.max(-pad, Math.min(nz + pad - 1.01, z + c * out));
    const X = Math.floor(sx), Y = Math.floor(sy), Z = Math.floor(sz), u = sx - X, v = sy - Y, w = sz - Z, s = id(X, Y, Z), P = PX * PY;
    const f = ((far[s] * (1 - u) + far[s + 1] * u) * (1 - v) + (far[s + PX] * (1 - u) + far[s + PX + 1] * u) * v) * (1 - w)
      + ((far[s + P] * (1 - u) + far[s + P + 1] * u) * (1 - v) + (far[s + P + PX] * (1 - u) + far[s + P + PX + 1] * u) * v) * w;
    aoc[i] = Math.max(0, Math.min(15, Math.round((f - 0.2) * 30)));
    return (nrm[i] = Q(a, m) * 3969 + Q(b, m) * 63 + Q(c, m));
  };

  let cap = 4096, count = 0;
  let pos = new Int16Array(cap * 4), size = new Uint8Array(cap * 4), color = new Uint8Array(cap * 4), normal = new Int8Array(cap * 4);
  const dim = [nx, ny, nz], off = [g.x0, g.y0, g.z0], c = [0, 0, 0];
  for (let axis = 0; axis < 3; axis++) {
    const u = (axis + 1) % 3, v = (axis + 2) % 3, nu = dim[u], nv = dim[v], key = new Float64Array(nu * nv), info = new Int32Array(nu * nv * 3);
    for (let s = 0; s < 2; s++) {
      if (cull.includes('xyz'[axis] + (s ? '+' : '-'))) continue;
      const step = s ? 1 : -1;
      for (let d = 0; d < dim[axis]; d++) {
        let any = false;
        for (let q = 0; q < nv; q++) for (let p = 0; p < nu; p++) {
          c[axis] = d; c[u] = p; c[v] = q;
          const m = q * nu + p, col0 = at(c[0], c[1], c[2]);
          key[m] = 0;
          if (!col0) continue;
          c[axis] = d + step;
          if (at(c[0], c[1], c[2])) continue;
          c[axis] = d;
          const i = (c[2] * ny + c[1]) * nx + c[0], f = flag[i], sn = f & 7 ? 125023 : light(c[0], c[1], c[2]), af = ((f & 7 ? 0 : aoc[i]) << 8) | f;
          info[m * 3] = col0 - 1; info[m * 3 + 1] = af; info[m * 3 + 2] = sn;
          let ci = ids.get(col0);
          if (ci === undefined) ids.set(col0, (ci = ids.size + 1));
          key[m] = ci + 65536 * (sn + 262144 * af);
          any = true;
        }
        if (!any) continue;
        for (let q = 0; q < nv; q++) for (let p = 0; p < nu; p++) {
          const m = q * nu + p, K = key[m];
          if (!K) continue;
          let w = 1, h = 1;
          if (merge) {
            while (p + w < nu && w < 255 && key[m + w] === K) w++;
            grow: while (q + h < nv && h < 255) {
              for (let e = 0; e < w; e++) if (key[m + h * nu + e] !== K) break grow;
              h++;
            }
          }
          for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) key[m + b * nu + a] = 0;
          if (count === cap) {
            cap *= 2;
            const gp = new Int16Array(cap * 4), gs = new Uint8Array(cap * 4), gc = new Uint8Array(cap * 4), gn = new Int8Array(cap * 4);
            gp.set(pos); gs.set(size); gc.set(color); gn.set(normal);
            pos = gp; size = gs; color = gc; normal = gn;
          }
          const o = count * 4, rgb = info[m * 3], af = info[m * 3 + 1], sn = info[m * 3 + 2];
          c[axis] = d; c[u] = p; c[v] = q;
          pos[o] = c[0] + off[0]; pos[o + 1] = c[1] + off[1]; pos[o + 2] = c[2] + off[2]; pos[o + 3] = axis * 2 + s;
          size[o] = w; size[o + 1] = h; size[o + 2] = af >> 8; size[o + 3] = af & 255;
          color[o] = rgb >> 16; color[o + 1] = (rgb >> 8) & 255; color[o + 2] = rgb & 255; color[o + 3] = 255;
          normal[o] = (Math.floor(sn / 3969) - 31) * 4; normal[o + 1] = ((Math.floor(sn / 63) % 63) - 31) * 4; normal[o + 2] = ((sn % 63) - 31) * 4;
          count++;
        }
      }
    }
  }
  return {
    count, pos: pos.slice(0, count * 4), size: size.slice(0, count * 4), color: color.slice(0, count * 4), normal: normal.slice(0, count * 4),
    bounds: [g.x0, g.y0, g.z0, g.x0 + nx, g.y0 + ny, g.z0 + nz],
  };
}
