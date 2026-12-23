import { MeshoptSimplifier as Slim } from 'meshoptimizer/simplifier';
import type { Grid } from './clay';

/** The simplifier is a small wasm module: wait for this before building. */
export const meshReady = Slim.ready;

/**
 * A drawn surface. Vertices are shared only between faces of the same colour, so colour stays flat to
 * the edge. pos: i16×4 in 1/16 cells · color: rgb + surface flags · normal: xyz + occlusion 0–127.
 */
export interface SurfaceMesh {
  count: number; // triangles
  pos: Int16Array;
  color: Uint8Array;
  normal: Int8Array;
  index: Uint32Array;
  /** Local bounds in cells: x0 y0 z0 x1 y1 z1. */
  bounds: number[];
}

/** Grows typed arrays as faces arrive. */
class Pen {
  pos = new Int16Array(16384); color = new Uint8Array(16384); normal = new Int8Array(16384); index = new Uint32Array(24576);
  v = 0; i = 0;
  vertex(x: number, y: number, z: number, rgb: number, flag: number, nx: number, ny: number, nz: number, ao: number): number {
    const o = this.v * 4;
    if (o === this.pos.length) {
      const p = new Int16Array(o * 2), c = new Uint8Array(o * 2), n = new Int8Array(o * 2);
      p.set(this.pos); c.set(this.color); n.set(this.normal); this.pos = p; this.color = c; this.normal = n;
    }
    this.pos[o] = Math.round(x * 16); this.pos[o + 1] = Math.round(y * 16); this.pos[o + 2] = Math.round(z * 16);
    this.color[o] = rgb >> 16; this.color[o + 1] = (rgb >> 8) & 255; this.color[o + 2] = rgb & 255; this.color[o + 3] = flag;
    this.normal[o] = Math.round(nx * 127); this.normal[o + 1] = Math.round(ny * 127); this.normal[o + 2] = Math.round(nz * 127); this.normal[o + 3] = Math.round(ao * 127);
    return this.v++;
  }
  quad(a: number, b: number, c: number, d: number): void {
    if (this.i + 6 > this.index.length) { const n = new Uint32Array(this.index.length * 2); n.set(this.index); this.index = n; }
    this.index.set([a, b, c, a, c, d], this.i); this.i += 6;
  }
}

/** Separable box blur, twice: close to a gaussian. In place. */
function blur(a: Float32Array, nx: number, ny: number, nz: number, r: number): Float32Array {
  const w = 1 / (2 * r + 1), line = new Float32Array(Math.max(nx, ny, nz));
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
 * The smooth skin of a sculpture (surface nets): one vertex per cell the surface passes through, placed
 * where it really is, so outlines are clean curves and light falls in whole shapes.
 * soft: how far around each point the surface direction is read, in cells. 0.5 keeps every edge, 2 rounds light over small bumps.
 */
export function meshGrid(g: Grid, soft = 1, back = true): SurfaceMesh {
  const { nx, ny, nz, col, flag, busy, dist } = g, pen = new Pen(), S = [1, nx, nx * ny], KX = Math.ceil(nx / 4), KY = Math.ceil(ny / 4), blockOf = (x: number, y: number, z: number) => busy[((z >> 2) * KY + (y >> 2)) * KX + (x >> 2)];
  if (dist.length) {
    // Occlusion: how full the neighbourhood is, on a half-size copy.
    const hx = (nx >> 1) + 5, hy = (ny >> 1) + 5, hz = (nz >> 1) + 5, occ = new Float32Array(hx * hy * hz);
    for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0, i = (z * ny + y) * nx; x < nx; x++, i++) if (!(x & 3) && !blockOf(x, y, z)) { x += 3; i += 3; } else if (dist[i] <= 0) occ[(((z >> 1) + 2) * hy + (y >> 1) + 2) * hx + (x >> 1) + 2] += 0.125;
    blur(occ, hx, hy, hz, 2);
    const at = (x: number, y: number, z: number) => (x < 0 || y < 0 || z < 0 || x >= nx || y >= ny || z >= nz ? 2 : dist[(z * ny + y) * nx + x]);
    const D = (x: number, y: number, z: number) => {
      const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), u = x - X, v = y - Y, w = z - Z;
      return ((at(X, Y, Z) * (1 - u) + at(X + 1, Y, Z) * u) * (1 - v) + (at(X, Y + 1, Z) * (1 - u) + at(X + 1, Y + 1, Z) * u) * v) * (1 - w)
        + ((at(X, Y, Z + 1) * (1 - u) + at(X + 1, Y, Z + 1) * u) * (1 - v) + (at(X, Y + 1, Z + 1) * (1 - u) + at(X + 1, Y + 1, Z + 1) * u) * v) * w;
    };
    const ids = new Map<number, number>(), CX = nx + 2, CY = ny + 2, e = 0.4 + soft * 0.6, tints = new Map<number, number>();
    const corner = [0, 0, 0, 0, 0, 0, 0, 0];
    /** Vertex of the cell whose low corner is voxel (x, y, z). */
    const vert = (x: number, y: number, z: number, rgb: number, fl: number, tint: number): number => {
      const key = (((z + 1) * CY + y + 1) * CX + x + 1) * 4096 + tint, had = ids.get(key);
      if (had !== undefined) return had;
      for (let i = 0; i < 8; i++) corner[i] = at(x + (i & 1), y + ((i >> 1) & 1), z + (i >> 2));
      let px = 0, py = 0, pz = 0, n = 0;
      for (let i = 0; i < 8; i++) for (let a = 1; a < 8; a <<= 1) {
        if (i & a) continue;
        const p = corner[i], q = corner[i | a];
        if (p <= 0 === q <= 0) continue;
        const t = Math.max(0.02, Math.min(0.98, p / (p - q)));
        px += (i & 1) + (a === 1 ? t : 0); py += ((i >> 1) & 1) + (a === 2 ? t : 0); pz += (i >> 2) + (a === 4 ? t : 0); n++;
      }
      px = x + px / n; py = y + py / n; pz = z + pz / n;
      let a = D(px + e, py, pz) - D(px - e, py, pz), b = D(px, py + e, pz) - D(px, py - e, pz), c = D(px, py, pz + e) - D(px, py, pz - e);
      const L = Math.hypot(a, b, c) || 1; a /= L; b /= L; c /= L;
      const X = Math.max(0, Math.min(hx - 1, Math.round((px + a * 3) / 2 + 1.75))), Y = Math.max(0, Math.min(hy - 1, Math.round((py + b * 3) / 2 + 1.75))), Z = Math.max(0, Math.min(hz - 1, Math.round((pz + c * 3) / 2 + 1.75)));
      const ao = Math.max(0, Math.min(1, (occ[(Z * hy + Y) * hx + X] - 0.28) * 2));
      const v = pen.vertex(g.x0 + px + 0.5, g.y0 + py + 0.5, g.z0 + pz + 0.5, rgb, fl, a, b, c, ao);
      ids.set(key, v);
      return v;
    };
    const c = [0, 0, 0], q = [0, 0, 0];
    for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
      if (!(x & 3) && blockOf(x, y, z) !== 1) { x += 3; continue; }
      const i = (z * ny + y) * nx + x;
      if (!(dist[i] <= 0) || !col[i]) continue;
      const rgb = col[i] - 1, fl = flag[i], tk = rgb * 256 + fl;
      let tint = tints.get(tk);
      if (tint === undefined) tints.set(tk, (tint = tints.size % 4096));
      c[0] = x; c[1] = y; c[2] = z;
      for (let axis = 0; axis < 3; axis++) for (const s of [1, -1]) {
        const o = c[axis] + s, lim = axis === 0 ? nx : axis === 1 ? ny : nz;
        if (o >= 0 && o < lim && dist[i + s * S[axis]] <= 0) continue;
        // The four cells around the crossed edge.
        const u = (axis + 1) % 3, v = (axis + 2) % 3, base = s > 0 ? c[axis] : c[axis] - 1, k = [0, 0, 0, 0];
        for (let m = 0; m < 4; m++) {
          q[axis] = base; q[u] = c[u] - (m === 0 || m === 3 ? 1 : 0); q[v] = c[v] - (m < 2 ? 1 : 0);
          k[m] = vert(q[0], q[1], q[2], rgb, fl, tint);
        }
        if (!back && pen.normal[k[0] * 4 + 2] < -50 && pen.normal[k[2] * 4 + 2] < -50) continue;
        if (s > 0) pen.quad(k[0], k[1], k[2], k[3]); else pen.quad(k[3], k[2], k[1], k[0]);
      }
    }
  }
  // Cloth and other thin sheets: two faces and a rim, straight from the surface itself.
  const B = [g.x0, g.y0, g.z0, g.x0 + nx, g.y0 + ny, g.z0 + nz];
  for (const s of g.sheets) {
    const { nu, nv, p, n, th, paint, flag: f } = s, W = nu + 1;
    const put = (i: number, j: number, side: 1 | -1, rgb: number, edge?: number[]) => {
      const o = (j * W + i) * 3, w = (th[j * W + i] / 2) * side, N = edge ?? [n[o] * side, n[o + 1] * side, n[o + 2] * side], X = p[o] + n[o] * w, Y = p[o + 1] + n[o + 1] * w, Z = p[o + 2] + n[o + 2] * w;
      B[0] = Math.min(B[0], X); B[1] = Math.min(B[1], Y); B[2] = Math.min(B[2], Z); B[3] = Math.max(B[3], X); B[4] = Math.max(B[4], Y); B[5] = Math.max(B[5], Z);
      return pen.vertex(X, Y, Z, rgb, f, N[0], N[1], N[2], 0);
    };
    const gone = (i: number, j: number) => i < 0 || j < 0 || i >= nu || j >= nv || paint(i, j, 1) < 0 || th[j * W + i] <= 0;
    for (const side of [1, -1] as const) {
      const seen = new Map<number, number>();
      const v = (i: number, j: number, rgb: number) => { const key = (j * W + i) * 16777216 + rgb; let q = seen.get(key); if (q === undefined) seen.set(key, (q = put(i, j, side, rgb))); return q; };
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
        if (gone(i, j)) continue;
        const rgb = paint(i, j, side), a = v(i, j, rgb), b = v(i + 1, j, rgb), c = v(i + 1, j + 1, rgb), d = v(i, j + 1, rgb);
        if (side > 0) pen.quad(a, b, c, d); else pen.quad(d, c, b, a);
        // The rim that closes a sheet with some thickness; a flat one has none to show.
        if (side < 0 || th[j * W + i] < 1e-6) continue;
        for (const [x, y, i0, j0, i1, j1] of [[i - 1, j, i, j + 1, i, j], [i + 1, j, i + 1, j, i + 1, j + 1], [i, j - 1, i, j, i + 1, j], [i, j + 1, i + 1, j + 1, i, j + 1]]) {
          if (!gone(x, y)) continue;
          const o = (j0 * W + i0) * 3, q = (j1 * W + i1) * 3, e = [p[q] - p[o], p[q + 1] - p[o + 1], p[q + 2] - p[o + 2]], N = [e[1] * n[o + 2] - e[2] * n[o + 1], e[2] * n[o] - e[0] * n[o + 2], e[0] * n[o + 1] - e[1] * n[o]], L = Math.hypot(...N) || 1, E = N.map((t) => t / L);
          pen.quad(put(i0, j0, 1, rgb, E), put(i0, j0, -1, rgb, E), put(i1, j1, -1, rgb, E), put(i1, j1, 1, rgb, E));
        }
      }
    }
  }
  return { count: pen.i / 3, pos: pen.pos.slice(0, pen.v * 4), color: pen.color.slice(0, pen.v * 4), normal: pen.normal.slice(0, pen.v * 4), index: pen.index.slice(0, pen.i), bounds: B };
}

/**
 * The same skin with as few triangles as will do: flat stretches become a handful, curves and colour
 * edges stay. error = how far the surface may move, in cells; size = its width in cells.
 */
export function slim(m: SurfaceMesh, error: number, size: number): SurfaceMesh {
  if (m.count < 60) return m;
  const n = m.pos.length / 4, pos = new Float32Array(n * 3), nor = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    for (let a = 0; a < 3; a++) { pos[i * 3 + a] = m.pos[i * 4 + a] / 16; nor[i * 4 + a] = m.normal[i * 4 + a] / 127; }
    nor[i * 4 + 3] = m.normal[i * 4 + 3] / 127;
  }
  // A surface may turn about as much as it may move, or the edge of the shade would wander.
  const w = (error * 7) / size, [index] = Slim.simplifyWithAttributes(m.index, pos, 3, nor, 4, [w, w, w, w * 0.4], null, 0, error, ['ErrorAbsolute']);
  const [map, count] = Slim.compactMesh(index), out = { pos: new Int16Array(count * 4), color: new Uint8Array(count * 4), normal: new Int8Array(count * 4) };
  for (let i = 0; i < n; i++) if (map[i] !== 0xffffffff) for (const k of ['pos', 'color', 'normal'] as const) for (let a = 0; a < 4; a++) out[k][map[i] * 4 + a] = m[k][i * 4 + a];
  return { ...out, count: index.length / 3, index, bounds: m.bounds };
}
