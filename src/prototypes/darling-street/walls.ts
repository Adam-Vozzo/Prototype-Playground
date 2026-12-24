import type { Chunks } from './buildings';
import { ground } from './land';
import type { Mesher } from './mesher';
import type { Brush, Job, P2 } from './section';
import { M } from './shaders';
import { Walker } from './walker';

/** Lace, leaves and wires, which nobody walks into. */
const SOFT = new Set<number>([M.LACE, M.FROND, M.HULL, M.WIRE, M.MARK, M.WATER]);
/** Fences you see through, which stop you but not the camera. */
const OPEN = new Set<number>([M.PALING, M.PICKET, M.BARS, M.LATTICE]);
/** Knee to hip: a wall that crosses this height above the ground is in your way. */
const KNEE = 0.6;

/** Whatever has been drawn as a wall at body height with nothing solid behind it is made solid here, so that you never walk through one that a builder forgot. */
export function* stops(b: Brush, chunks: Chunks): Job {
  const known = new Walker(), done = new Set<number>(), bars: Brush['segs'] = [], slabs: Brush['solids'] = [];
  known.add(0, b.solids, b.segs, b.discs);
  for (const m of chunks.all()) yield* upright(m, (ax, az, bx, bz, top, kind) => {
    const l = Math.hypot(bx - ax, bz - az), n = Math.ceil(l / 1.4), ux = (bx - ax) / l, uz = (bz - az) / l;
    for (let i = 0; i < n; i++) {
      const p: P2 = [ax + ux * ((l * i) / n), az + uz * ((l * i) / n)], q: P2 = [ax + ux * ((l * (i + 1)) / n), az + uz * ((l * (i + 1)) / n)], x = (p[0] + q[0]) / 2, z = (p[1] + q[1]) / 2;
      const k = Math.round(x * 5) * 100003 + Math.round(z * 5);
      if (done.has(k)) continue;
      done.add(k);
      if (known.deep(x, z) > 0.12) continue;
      if (OPEN.has(kind) || top < ground(x, z) + 1.7) bars.push([...p, ...q]);
      else slabs.push({ p: [[p[0] - uz * 0.08, p[1] + ux * 0.08], [q[0] - uz * 0.08, q[1] + ux * 0.08], [q[0] + uz * 0.08, q[1] - ux * 0.08], [p[0] + uz * 0.08, p[1] - ux * 0.08]], top });
    }
  });
  b.segs.push(...bars);
  b.solids.push(...slabs);
}

/** Every triangle that stands upright across knee height, as the line it cuts along the ground. */
function* upright(m: Mesher, found: (ax: number, az: number, bx: number, bz: number, top: number, kind: number) => void): Job {
  const { pos, idx, tint } = m.raw;
  for (let i = 0; i < idx.length; i += 3) {
    if (i % 6000 === 0) yield;
    const a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3, ya = pos[a + 1], yb = pos[b + 1], yc = pos[c + 1], lo = Math.min(ya, yb, yc), hi = Math.max(ya, yb, yc);
    if (hi - lo < 0.5) continue;
    const kind = tint[idx[i] * 4 + 3];
    if (SOFT.has(kind)) continue;
    const ux = pos[b] - pos[a], uy = yb - ya, uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = yc - ya, vz = pos[c + 2] - pos[a + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    if (Math.abs(ny) > 0.35 * Math.hypot(nx, ny, nz)) continue;
    const h = ground((pos[a] + pos[b] + pos[c]) / 3, (pos[a + 2] + pos[b + 2] + pos[c + 2]) / 3) + KNEE;
    if (h < lo || h > hi) continue;
    const cut: number[] = [];
    for (const [p, q] of [[a, b], [b, c], [c, a]]) {
      const yp = pos[p + 1] - h, yq = pos[q + 1] - h;
      if (yp < 0 === yq < 0) continue;
      const t = yp / (yp - yq);
      cut.push(pos[p] + (pos[q] - pos[p]) * t, pos[p + 2] + (pos[q + 2] - pos[p + 2]) * t);
    }
    if (cut.length === 4 && Math.hypot(cut[2] - cut[0], cut[3] - cut[1]) > 0.35) found(cut[0], cut[1], cut[2], cut[3], hi, kind);
  }
}
