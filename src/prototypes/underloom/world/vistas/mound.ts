/**
 * The Thrums from outside: one hill. A loom drops what is cut off, and it has been dropping it here for longer than anybody can say, so the rooms aren't boxes on cords but holes in a heap of
 * waste: it has slumped round them, runs out below them into the lake, and has grown over. Made from the rooms themselves, so that nothing has to be kept in step by hand: a field that says how
 * far a point is from the heap, and the skin where that is nought. Valleys are left round the rooms without walls, and wherever a window looks out (holes.ts).
 */
import { swell } from '../land';
import { places } from '../plan/places';
import type { Brush, Mat, P3 } from './brush';
import { WIDE } from './aside';
import { holes } from './holes';

interface Room {
  id: string;
  lo: P3;
  hi: P3;
  open: boolean;
  sees: boolean;
}
const CELL = 3,
  /** Metres it runs out for each metre down. */
  RUN = 0.34,
  FLOOR = -152;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v)),
  /** The lower of the two, melted together over `k` metres. */
  melt = (a: number, b: number, k: number) => {
    const h = Math.max(k - Math.abs(a - b), 0) / k;
    return Math.min(a, b) - h * h * k * 0.25;
  };
/** How far outside a box: square to it inside, round the corners outside. */
const off = (x: number, y: number, z: number) => Math.hypot(Math.max(x, 0), Math.max(y, 0), Math.max(z, 0)) + Math.min(Math.max(x, y, z), 0);

function fieldOf(all: Room[]) {
  const inside = all.filter((r) => r.id.startsWith('thrums.') && !r.open && r.hi[1] > -136),
    /** Where nothing of it may be. */
    clear = all.filter((r) => r.sees && !inside.includes(r) && r.hi[1] > FLOOR),
    box = (r: Room) => ({ x: (r.lo[0] + r.hi[0]) / 2, z: (r.lo[2] + r.hi[2]) / 2, w: (r.hi[0] - r.lo[0]) / 2, d: (r.hi[2] - r.lo[2]) / 2, y0: r.lo[1], y1: r.hi[1], open: r.open }),
    A = inside.map(box),
    C = clear.map(box),
    views = holes.flatMap(([id, face, a0, a1, b0, b1]) => {
      const r = all.find((q) => q.id === id);
      if (!r || id === WIDE) return [];
      const z = face === 'n' || face === 's',
        s = face === 's' || face === 'e' ? 1 : -1,
        // Along an east or west wall the height comes first.
        [p0, p1, y0, y1] = z ? [a0, a1, b0, b1] : [b0, b1, a0, a1];
      return [{ z, s, at: (s > 0 ? r.hi : r.lo)[z ? 2 : 0], a: (p0 + p1) / 2, w: (p1 - p0) / 2, b: (y0 + y1) / 2, h: (y1 - y0) / 2 }];
    });
  // The Slipway's shutter is closed when windows are measured. Leave the landing on
  // the other side clear too, or the slope from the wall to the floor covers the way back.
  const [x, y, z] = places.doors['th-5'].at!;
  views.push({ z: true, s: 1, at: z - CELL, a: x, w: 6, b: y + 2, h: 4 });
  /** Metres further out than its walls: a little from its top down, more below its floor. */
  const spread = (r: { y0: number; y1: number }, y: number) => clamp(r.y1 - y, 0, r.y1 - r.y0) * 0.1 + Math.max(0, r.y0 - y) * RUN;
  const near = (x: number, y: number, z: number) => {
    const lump = swell(x + y * 0.4, z - y * 0.3, 21, 3) * 1.7 + swell(x - y * 0.8, z + y * 0.7, 9, 8) * 0.8;
    let d = 1e3,
      valley = -1e3;
    for (const r of A) {
      const out = spread(r, y),
        e = off(Math.abs(x - r.x) - r.w - out + 3, y - r.y1 + 3, Math.abs(z - r.z) - r.d - out + 3) - 3;
      if (e < d + 12) d = melt(d, e, 12);
    }
    d -= 2.6 + lump;
    // Valleys: from the floor of a room without walls outwards and up.
    for (const r of C) {
      const up = y - r.y0;
      if (up < -4 || y > r.y1 + (r.open ? 30 : 0.5)) continue;
      const dx = Math.abs(x - r.x) - r.w,
        dz = Math.abs(z - r.z) - r.d,
        out = r.open ? clamp(up, 0, 26) * 0.5 + 0.4 : 0.4,
        e = off(dx - out, -up, dz - out);
      if (r.open) {
        // At the turn a face can cross the corner even with both ends outside.
        // Allow for that span, easing back up to the floor one cell in.
        const rim = Math.max(dx, dz),
          below = 0.15 + 1.65 * clamp(1 + rim / CELL);
        valley = Math.max(valley, Math.min(up + below, CELL * 0.7 + lump * 0.15 - rim));
      }
      d = -melt(-d, e, 2.5);
    }
    // The rooms next to a valley still have something over their walls.
    for (const r of A) {
      if (y < r.y0 - 8 || y > r.y1 + 8) continue;
      const out = spread(r, y) * 0.6,
        e = off(Math.abs(x - r.x) - r.w - out + 4, Math.max(y - r.y1, r.y0 - y) + 4, Math.abs(z - r.z) - r.d - out + 4) - 7;
      if (e < 5) d = melt(d, e - clamp(lump * 0.7, 0, 2), 4);
    }
    // Turn that covering down to meet the valley floor before the skin is drawn.
    d = Math.max(d, valley);
    // What a window sees: wider the further it is.
    for (const h of views) {
      const far = ((h.z ? z : x) - h.at) * h.s;
      if (far < -0.4 || far > 90) continue;
      const wide = 0.5 + Math.max(0, far) * 0.55,
        e = Math.max(Math.abs((h.z ? x : z) - h.a) - h.w - wide, y - h.b - h.h - 0.5 - Math.max(0, far) * 0.4, h.b - h.h - y - 0.5 - Math.max(0, far) * 0.3);
      d = Math.max(d, -e);
    }
    return d;
  };
  return { near, clear, inside };
}

/** Worn cloth, wool and what grows on them: one family, by where on the hill it is. */
const TONES: P3[] = [[0x8f, 0x96, 0x68], [0xa8, 0x9c, 0x76], [0xb3, 0x98, 0x82], [0x84, 0x8c, 0x74], [0x9a, 0xa0, 0x66], [0xa0, 0x8c, 0x74]],
  tone = (t: number, k: number) => {
    const u = clamp(t, 0, 0.9999) * (TONES.length - 1),
      i = Math.floor(u),
      f = u - i;
    return TONES[i].reduce((s, c, j) => (s << 8) | clamp(Math.round((c + (TONES[i + 1][j] - c) * f) * k), 0, 255), 0);
  };

export function* mound(b: Brush, all: Room[]): Generator<void> {
  const { near, clear, inside } = fieldOf(all),
    span = (k: number, by: number): [number, number] => [Math.min(...inside.map((r) => r.lo[k])) - by, Math.max(...inside.map((r) => r.hi[k])) + by],
    [x0, x1] = span(0, 42),
    [z0, z1] = span(2, 42),
    y0 = FLOOR,
    y1 = Math.max(...inside.map((r) => r.hi[1])) + 9,
    nx = Math.ceil((x1 - x0) / CELL),
    ny = Math.ceil((y1 - y0) / CELL),
    nz = Math.ceil((z1 - z0) / CELL),
    f = new Float32Array((nx + 1) * (ny + 1) * (nz + 1)),
    I = (i: number, j: number, k: number) => (j * (nz + 1) + k) * (nx + 1) + i;
  // Made while somebody plays, so one row at a time.
  for (let j = 0; j <= ny; j++)
    for (let k = 0; k <= nz; k++) {
      for (let i = 0; i <= nx; i++) f[I(i, j, k)] = near(x0 + i * CELL, y0 + j * CELL, z0 + k * CELL);
      yield;
    }
  /* One corner in every cell the skin goes through, in the middle of where it crosses the cell's edges. */
  const at = new Map<number, P3>(),
    way = new Map<number, P3>(),
    air = new Map<number, number>();
  for (let j = 0; j < ny; j++)
    for (let k = 0; k < nz; k++) {
      for (let i = 0; i < nx; i++) {
        let n = 0;
        const sum: P3 = [0, 0, 0],
          v = (q: number) => f[I(i + (q & 1), j + ((q >> 1) & 1), k + (q >> 2))];
        for (let q = 0; q < 8; q++)
          for (const e of [1, 2, 4]) {
            if (q & e) continue;
            const a = v(q),
              c = v(q | e);
            if (a < 0 === c < 0) continue;
            const t = a / (a - c);
            sum[0] += (q & 1) + (e === 1 ? t : 0);
            sum[1] += ((q >> 1) & 1) + (e === 2 ? t : 0);
            sum[2] += (q >> 2) + (e === 4 ? t : 0);
            n++;
          }
        if (!n) continue;
        const p: P3 = [x0 + (i + sum[0] / n) * CELL, y0 + (j + sum[1] / n) * CELL, z0 + (k + sum[2] / n) * CELL];
        // Never in a room somebody looks out of: flat against its side instead, so that no edge is left open.
        for (const r of clear) {
          const by = [r.lo[0] - p[0], p[0] - r.hi[0], r.lo[1] - p[1], r.lo[2] - p[2], p[2] - r.hi[2]];
          if (Math.max(...by, p[1] - r.hi[1]) >= -0.06) continue;
          const m = by.indexOf(Math.max(...by));
          if (m === 0) p[0] = r.lo[0] - 0.06;
          if (m === 1) p[0] = r.hi[0] + 0.06;
          if (m === 2) p[1] = r.lo[1] - 0.06;
          if (m === 3) p[2] = r.lo[2] - 0.06;
          if (m === 4) p[2] = r.hi[2] + 0.06;
        }
        const g = [0, 1, 2].map((a) => near(...(p.map((c, d) => c + (d === a ? 1.2 : 0)) as P3)) - near(...(p.map((c, d) => c - (d === a ? 1.2 : 0)) as P3))),
          l = Math.hypot(...g) || 1,
          w = g.map((c) => c / l) as P3;
        at.set(I(i, j, k), p);
        way.set(I(i, j, k), w);
        // Down in a fold there is less light.
        air.set(I(i, j, k), clamp(0.28 + (near(p[0] + w[0] * 9, p[1] + w[1] * 9 + 2, p[2] + w[2] * 9) / 10) * 0.72, 0.2, 1));
      }
      yield;
    }
  let n = 0;
  for (let j = 1; j < ny; j++) {
    for (let k = 1; k < nz; k++)
      for (let i = 1; i < nx; i++)
        for (const a of [0, 1, 2]) {
          const here = f[I(i, j, k)] < 0,
            next = f[I(i + (a === 0 ? 1 : 0), j + (a === 1 ? 1 : 0), k + (a === 2 ? 1 : 0))] < 0;
          if (here === next) continue;
          const ring = a === 0 ? [I(i, j - 1, k - 1), I(i, j, k - 1), I(i, j, k), I(i, j - 1, k)] : a === 1 ? [I(i - 1, j, k - 1), I(i - 1, j, k), I(i, j, k), I(i, j, k - 1)] : [I(i - 1, j - 1, k), I(i, j - 1, k), I(i, j, k), I(i - 1, j, k)];
          if (next) ring.reverse();
          const p = ring.map((q) => at.get(q));
          if (p.some((q) => !q)) continue;
          const [A, B, C, D] = p as P3[],
            w = ring.map((q) => way.get(q)!),
            up = (w[0][1] + w[1][1] + w[2][1] + w[3][1]) / 4,
            // Laid down in layers, so its colours run round the hill and sag.
            m: Mat = up > 0.72 ? { tex: 'turf', tint: 0, uv: 7 } : { tex: up < 0.25 ? 'folded' : 'thrum', tint: 0, uv: up < 0.25 ? 9 : 6 },
            tints = (p as P3[]).map(([x, y, z], i) => {
              const t = 0.5 + 0.42 * swell(x * 0.5 + 40, y * 2.2 + z * 0.5, 17, 5) + 0.12 * swell(x, z + y, 6, 2),
                green = clamp((w[i][1] - 0.45) * 2.4);
              return tone(t * (1 - green) + (t * 0.5 + 0.08) * green, 1 + green * 0.06);
            });
          b.quad(A, B, C, D, m, null, ring.map((q) => air.get(q)!) as [number, number, number, number], w, tints);
          if (++n % 200 === 0) yield;
        }
  }
}
