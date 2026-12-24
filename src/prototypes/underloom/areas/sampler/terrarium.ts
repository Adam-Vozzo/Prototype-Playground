/** The Terrarium: a drowned corner of the wild under a broken glass bell, and a safe walk above it. */
import * as T from 'three';
import type { Coat, P } from '../mason';
import { field, random } from '../../look/paint';
import { ecosystem } from '../../fauna/warden';
import { Glows, shaft } from '../../look/glow';
import { mist } from '../../look/mist';
import { water } from '../../look/water';
import { pickup } from '../../sim/props';
import { mossLip } from './cloth';
import { banner, curve, facing, floorWord, hang, hue, rail, seam, slab, thread, v3, wallRuler, type Yard } from './kit';
import * as plan from './plan';

const t = plan.terrarium,
  rim = 2.4,
  x0 = t.x - t.w / 2 + rim,
  x1 = t.x + t.w / 2 - rim,
  z0 = t.z - t.d / 2 + rim,
  z1 = t.z + t.d / 2 - rim;
const pond = { x: 46.5, z: -9.5, rx: 8, rz: 7.5, y: t.floor - 0.35 };
/** The Heddle's round. Nothing stands within a stride of it: on the west side it bends in to pass the thimble's mouth. */
export const walk = Array.from({ length: 10 }, (_, i) => {
  const a = (i / 10) * Math.PI * 2;
  if (i === 6) return v3(33.8, t.floor, -4.8);
  if (i === 7) return v3(31, t.floor, 2.8);
  return v3(t.x - 2.2 + Math.sin(a) * 9.5, t.floor, t.z + 3.5 + Math.cos(a) * 12);
});
const smooth = (a: number, b: number, v: number) => {
  const k = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
const offWalk = (x: number, z: number) => {
  let d = 99;
  for (let i = 0; i < walk.length; i++) {
    const a = walk[i],
      b = walk[(i + 1) % walk.length];
    const [dx, dz] = [b.x - a.x, b.z - a.z],
      k = Math.min(1, Math.max(0, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz)));
    d = Math.min(d, Math.hypot(x - a.x - dx * k, z - a.z - dz * k));
  }
  return d;
};
/** How far from a cave or the thimble, or from the level ground before its mouth. */
const offCaves = (x: number, z: number) =>
  Math.min(
    ...[...dens.shuttlejaw, [thimble.x, thimble.z, thimble.yaw]].map(([cx, cz, yaw]) => {
      const [dx, dz] = [x - cx, z - cz],
        k = Math.min(7, Math.max(0, dx * Math.sin(yaw) + dz * Math.cos(yaw)));
      return Math.hypot(dx - Math.sin(yaw) * k, dz - Math.cos(yaw) * k);
    }),
  );
/** Height of the ground. */
export function ground(x: number, z: number) {
  const u = (x - x0) / (x1 - x0),
    v = (z - z0) / (z1 - z0);
  const edge = Math.min(x - x0, x1 - x, z - z0, z1 - z);
  const bumps = (field(u, v, 5, 6, 3) - 0.5) * 2.4 + (field(u, v, 11, 12, 8) - 0.5) * 0.9;
  const bank = (1 - smooth(0, 6.5, edge)) * (1.6 + 2.6 * field(u, v, 4, 5, 21));
  const wet = smooth(1.15, 0.45, Math.hypot((x - pond.x) / pond.rx, (z - pond.z) / pond.rz));
  const tame = Math.min(smooth(1.6, 5, offWalk(x, z)), smooth(3, 5.5, offCaves(x, z)));
  return t.floor + (bumps * 0.75 + bank) * tame * (1 - wet) - wet * 3.2;
}

export async function terrarium(y: Yard) {
  const { m } = y;
  basin(y);
  land(y);
  cloche(y);
  ways(y);
  litter(y);
  const at = (x: number, z: number, up = 0.05) => v3(x, ground(x, z) + up, z);
  const warden = await ecosystem(y.game, {
    bounds: new T.Box3(v3(x0, -18, z0), v3(x1, -1.5, z1)),
    counts: { nib: 8, shuttlejaw: 1, snips: 3, heddle: 1, beadle: 1 },
    dens: {
      nib: dens.nib.map(([x, z]) => at(x, z)),
      shuttlejaw: dens.shuttlejaw.map(([x, z]) => v3(x, t.floor + 0.05, z)),
      snips: dens.snips.map(([x, h, z]) => v3(x, h + 0.05, z)),
      beadle: [at(thimble.x, thimble.z, 0.4)],
    },
    perches: [10, 4, -4, -14].map((z) => v3(t.x - 2, -0.25, z)),
    lint: [[33, 6], [35.5, 9.5], [31.5, 11], [38, 11.5], [36, 4.5], [29.6, 8.2], [40.4, 8.6], [34, 13.4], [43.8, 15.6], [28.4, 1.4], [40.2, -7.6]].map(([x, z]) => at(x, z)),
    walk,
    haunts: [at(pond.x - pond.rx * 0.95, pond.z + 3), at(34, 8), at(47, 12), at(30, -9)],
  });
  y.off.push(() => warden.dispose());
  y.spawns.terrarium = { pos: v3(24.5, 0.1, 25.6), yaw: facing(24.5, 25.6, t.x, t.z) };
  water(m, pond.x, pond.y, pond.z, pond.rx * 2.3, pond.rz * 2.3, 3.2, 0x4d5f58, { murk: 0.85, mirror: 0x8aa090 });
  // Damp that never gets over the wall: green where it is thick, and thicker still over the pond.
  mist(m, t.x, -17, t.z, t.w - 2 * rim, 14.5, t.d - 2 * rim, 0x8aa090, 0.016);
  mist(m, pond.x, pond.y - 0.2, pond.z, 19, 2.8, 18, 0xa3b3a4, 0.018);
  // Sun, by way of the missing panes.
  m.group.add(shaft(v3(49, 19, 9), v3(-0.5, -0.9, -0.3), 36, 3.4, 0xe9ecc6, 0.2));
  m.group.add(shaft(v3(41, 24, 13), v3(-0.42, -0.9, -0.3), 40, 2, 0xe9ecc6, 0.16));

}

function basin(y: Yard) {
  const { m } = y;
  // Porch, then a walk all the way round the rim.
  slab(m, 24, 0, 30, 9, 12, { h: 4, open: 'n' });
  const h = 19,
    o = { h, cell: 5 };
  slab(m, t.x, 0, z1 + rim / 2, t.w, rim, { ...o, open: 'ew' });
  slab(m, t.x, 0, z0 - rim / 2, t.w, rim, { ...o, open: 'ew' });
  slab(m, x0 - rim / 2, 0, t.z, rim, z1 - z0, { ...o, open: 'ns' });
  slab(m, x1 + rim / 2, 0, t.z, rim, z1 - z0, { ...o, open: 'ns' });
  m.box(t.x, -h - 1, t.z, t.w, 1, t.d, { tex: 'sm-wall', tint: hue.under, uv: 8, cell: 10 });
  hang(m, [[t.x - 19.4, 0, t.z + 22.4], [t.x + 19.4, 0, t.z + 22.4], [t.x + 19.4, 0, t.z - 22.4], [t.x - 19.4, 0, t.z - 22.4]]);
  // Damp climbs the walls from below: a skirt of moss, ragged at the top.
  const r = random(31);
  const skirt = (a: P, b: P) => {
    const n = 14,
      p = (k: number): P => [a[0] + (b[0] - a[0]) * k, 0, a[2] + (b[2] - a[2]) * k],
      tops = Array.from({ length: n + 1 }, (_, i) => -8.8 + (i % 2 ? 2.2 : 0) + r() * 2.6),
      yaw = Math.atan2(-(b[2] - a[2]), b[0] - a[0]);
    for (let i = 0; i < n; i++) {
      const [p0, p1] = [p(i / n), p((i + 1) / n)];
      m.quad([p0[0], -17, p0[2]], [p1[0], -17, p1[2]], [p1[0], tops[i + 1], p1[2]], [p0[0], tops[i], p0[2]], { tex: 'moss', tint: 0x86a076, uv: 3, solid: false, cell: 4 });
      const q = p((i + 0.5) / n);
      m.card(q[0] + Math.sin(yaw) * 0.05, (tops[i] + tops[i + 1]) / 2 - 2.6, q[2] + Math.cos(yaw) * 0.05, 3.1, 3, yaw, { tex: 'leaf', tint: r() < 0.5 ? 0x88a270 : 0x6f8c66, cell: 4 });
    }
  };
  const e = 0.03;
  skirt([x0, 0, z0 + e], [x1, 0, z0 + e]);
  skirt([x1, 0, z1 - e], [x0, 0, z1 - e]);
  skirt([x1 - e, 0, z0], [x1 - e, 0, z1]);
  skirt([x0 + e, 0, z1], [x0 + e, 0, z0]);
  wallRuler(m, [x0 + 6, -14, z0 + 0.05], [1, 0], 14);
}

const NX = 17,
  NZ = 20;
const knot = (i: number, j: number): P => {
  const x = x0 + ((x1 - x0) * i) / NX,
    z = z0 + ((z1 - z0) * j) / NZ;
  return [x, ground(x, z), z];
};
/** Bare earth from wall to wall, and moss laid over it in two depths. */
function land({ m }: Yard) {
  for (let j = 0; j < NZ; j++)
    for (let i = 0; i < NX; i++) m.quad(knot(i, j + 1), knot(i + 1, j + 1), knot(i + 1, j), knot(i, j), { tex: 'earth', tint: 0x82796e, uv: 4, solid: 'earth', cell: 3 });
  const grain = (x: number, z: number, n: number, seed: number) => field((x - x0) / (x1 - x0), (z - z0) / (z1 - z0), n, Math.round(n * 1.2), seed) - 0.5;
  const moss = (x: number, z: number) => {
    const k = field((x - x0) / (x1 - x0), (z - z0) / (z1 - z0), 6, 7, 5) - 0.28 + grain(x, z, 21, 9) * 0.16;
    // Not on the Heddle's round, nor down in the wet.
    return Math.min(k, (offWalk(x, z) - 1.2) * 0.16 + grain(x, z, 16, 4) * 0.1, (ground(x, z) - pond.y - 0.2) * 0.4);
  };
  carpet(m, moss, 0x7d9670, 0.02);
  carpet(m, (x, z) => Math.min(moss(x, z) - 0.12, grain(x, z, 9, 12) * 0.5 + 0.04), 0x97ac78, 0.045);
}
/**
 * A carpet over the ground wherever `f` is above zero. Its border follows the zero line, not the grid; the ragged edge is
 * a strip laid along it, with a low fringe standing up behind.
 */
function carpet(m: Yard['m'], f: (x: number, z: number) => number, tint: number, lift: number) {
  const N = 3,
    coat: Coat = { tex: 'moss', tint, uv: 3, solid: false, cell: 3 },
    edge: Coat = { tex: 'sm-moss-lip', tint, solid: false, cell: 3 };
  type Q = { p: P; f: number };
  const laid = (pts: P[]) => {
    const q = pts.length === 3 ? [...pts, pts[2]] : pts;
    m.quad(q[0], q[1], q[2], q[3], coat, q.map(([x, , z]): [number, number] => [x / 3, -z / 3]));
  };
  /** Border pieces by where they start, moss always on the same hand. */
  const next = new Map<string, { a: P; b: P }>(),
    name = (p: P) => `${Math.round(p[0] * 200)},${Math.round(p[2] * 200)}`;
  const cut = (tri: Q[]) => {
    const inside: P[] = [];
    let out: P | null = null,
      back: P | null = null;
    tri.forEach((a, k) => {
      const b = tri[(k + 1) % 3];
      if (a.f > 0) inside.push(a.p);
      if (a.f > 0 === b.f > 0) return;
      // Measured from the same end whichever side it is met from, so that neighbours agree.
      const [u, v] = a.p[0] < b.p[0] || (a.p[0] === b.p[0] && a.p[2] < b.p[2]) ? [a, b] : [b, a],
        t = u.f / (u.f - v.f),
        at = u.p.map((c, n) => c + (v.p[n] - c) * t) as P;
      inside.push(at);
      if (a.f > 0) out = at;
      else back = at;
    });
    if (inside.length > 2) laid(inside);
    if (out && back && name(out) !== name(back)) next.set(name(out), { a: out, b: back });
  };
  for (let j = 0; j < NZ; j++)
    for (let i = 0; i < NX; i++) {
      const [a, b, c, d] = [knot(i, j + 1), knot(i + 1, j + 1), knot(i + 1, j), knot(i, j)];
      // The ground's own two triangles, cut finer without leaving their planes.
      for (const [o, u, v] of [[a, b, c], [a, c, d]]) {
        const q = (s: number, t: number): Q => {
          const p = o.map((n, k) => n + ((u[k] - n) * s + (v[k] - n) * t) / N) as P;
          p[1] += lift;
          return { p, f: f(p[0], p[2]) };
        };
        const grid = Array.from({ length: N + 1 }, (_, s) => Array.from({ length: N + 1 - s }, (_, t) => q(s, t)));
        const all = grid.flat();
        if (all.every((e) => e.f <= 0)) continue;
        if (all.every((e) => e.f > 0)) laid([grid[0][0].p, grid[N][0].p, grid[0][N].p]);
        else
          for (let s = 0; s < N; s++)
            for (let t = 0; t < N - s; t++) {
              cut([grid[s][t], grid[s + 1][t], grid[s][t + 1]]);
              if (s + t < N - 1) cut([grid[s + 1][t], grid[s + 1][t + 1], grid[s][t + 1]]);
            }
      }
    }
  // Follow each border round, dropping the shortest steps.
  const heads = new Set([...next.values()].map((e) => name(e.b)));
  const starts = [...next.keys()].sort((a, b) => Number(heads.has(a)) - Number(heads.has(b)));
  for (const s of starts) {
    if (!next.has(s)) continue;
    const line: P[] = [next.get(s)!.a];
    for (let k = s; next.has(k); ) {
      const { b } = next.get(k)!;
      next.delete(k);
      k = name(b);
      const l = line[line.length - 1];
      if (Math.hypot(b[0] - l[0], b[2] - l[2]) > 0.4 || !next.has(k)) line.push(b);
    }
    if (line.length > 2) hem(m, line, edge, lift);
  }
}
function hem(m: Yard['m'], line: P[], coat: Coat, lift: number) {
  const closed = Math.hypot(line[0][0] - line[line.length - 1][0], line[0][2] - line[line.length - 1][2]) < 0.05,
    n = line.length - 1;
  const at = (k: number) => line[closed ? (k + n) % n : Math.min(n, Math.max(0, k))];
  const lay = (p: P, x: number, z: number, o: number, up: number): P => [p[0] + x * o, height(p[0] + x * o, p[2] + z * o) + lift + up, p[2] + z * o];
  const side = Array.from({ length: n + 1 }, (_, k) => {
    const [a, b] = [at(k - 1), at(k + 1)],
      l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1;
    return [-(b[2] - a[2]) / l, (b[0] - a[0]) / l];
  });
  const [top, foot] = mossLip.flat,
    [hi, lo] = mossLip.fringe;
  let u = 0;
  for (let k = 0; k < n; k++) {
    const [a, b] = [line[k], line[k + 1]],
      [[ax, az], [bx, bz]] = [side[k], side[k + 1]],
      w = u + Math.hypot(b[0] - a[0], b[2] - a[2]) / mossLip.long;
    m.quad(lay(a, ax, az, 0.72, 0.012), lay(b, bx, bz, 0.72, 0.012), lay(b, bx, bz, -0.24, 0.02), lay(a, ax, az, -0.24, 0.02), coat, [[u, foot], [w, foot], [w, top], [u, top]]);
    m.quad(lay(a, ax, az, 0.16, -0.05), lay(b, bx, bz, 0.16, -0.05), lay(b, bx, bz, 0.3, 0.26), lay(a, ax, az, 0.3, 0.26), coat, [[u, lo], [w, lo], [w, hi], [u, hi]]);
    u = w;
  }
}
/** Height of the ground as built: flat between its corners. */
function height(x: number, z: number) {
  const u = Math.min(NX - 1e-6, Math.max(0, ((x - x0) / (x1 - x0)) * NX)),
    v = Math.min(NZ - 1e-6, Math.max(0, ((z - z0) / (z1 - z0)) * NZ)),
    [i, j] = [Math.floor(u), Math.floor(v)],
    s = u - i,
    t = 1 - (v - j),
    [a, b, c, d] = [knot(i, j + 1), knot(i + 1, j + 1), knot(i + 1, j), knot(i, j)].map((p) => p[1]);
  return s >= t ? a + s * (b - a) + t * (c - b) : a + t * (d - a) + s * (c - d);
}

/** A glass bell with most of its glass gone. */
function cloche(y: Yard) {
  const { m } = y,
    top = 27,
    ribs = 10;
  const iron: Coat = { tex: 'verdigris', tint: 0x6f8f88, solid: 'metal', cell: 7 };
  const p = (a: number, k: number): P => {
    // Squarish at the foot, round by the shoulder.
    const s = Math.sin(a),
      c = Math.cos(a),
      sq = 1 / Math.max(Math.abs(s), Math.abs(c)),
      q = Math.cos(k * Math.PI * 0.5) ** 0.72,
      b = 1 + (sq - 1) * (1 - k) ** 1.5 * 0.86;
    return [t.x + s * q * 18.9 * b, Math.sin(k * Math.PI * 0.5) * top, t.z + c * q * 21.9 * b];
  };
  const steps = 9;
  for (let i = 0; i < ribs; i++) {
    const a = ((i + 0.5) / ribs) * Math.PI * 2;
    thread(m, Array.from({ length: steps }, (_, k) => new T.Vector3(...p(a, (k / (steps - 1)) * 0.965))), 0.26, iron, 5);
    const f = p(a, 0);
    m.box(f[0], 0, f[2], 1.1, 0.7, 1.1, { tex: 'sm-wall', tint: 0xcfc8d2, uv: 8, cell: 3 }, 'b');
  }
  const at = [0, 0.26, 0.52, 0.76, 0.965];
  for (const k of at.slice(1, -1)) thread(m, Array.from({ length: ribs * 2 + 1 }, (_, i) => new T.Vector3(...p(((i / 2 + 0.5) / ribs) * Math.PI * 2, k))), 0.15, iron, 4);
  // Finial: a hook, because it was lifted off once, by hand.
  m.lathe(t.x, top - 0.9, t.z, [[0, 3], [0.5, 3.1], [1.1, 1.4], [2.2, 0.7], [3, 1.3], [4.2, 1.3], [5, 0.2]], 10, { ...iron, tex: 'brass', tint: 0xa8946f });
  thread(m, curve([[t.x, 31.5, t.z], [t.x, 95, t.z]], 2), 0.12, { tint: 0x4d4758, cell: 60 }, 4);
  // What glass is left.
  const r = random(8);
  for (let j = 0; j < at.length - 1; j++)
    for (let i = 0; i < ribs; i++) {
      // None low down on the Hoop's side: that is where you look in.
      if (r() > [0.3, 0.42, 0.36, 0.5][j] || (!j && i > 5 && i < 9)) continue;
      const a = ((i + 0.53) / ribs) * Math.PI * 2,
        b = ((i + 1.47) / ribs) * Math.PI * 2;
      m.quad(p(a, at[j] + 0.015), p(b, at[j] + 0.015), p(b, at[j + 1] - 0.015), p(a, at[j + 1] - 0.015), { tex: 'glasspane', tint: 0xcfd6d2, double: true, solid: false, cell: 6 }, [[0, 0], [1, 0], [1, 1], [0, 1]]);
    }
}

function ways(y: Yard) {
  const { m } = y;
  const grate: Coat = { tex: 'grate', tint: 0xa79fb0, uv: 1, solid: 'metal', cell: 3 };
  // The walk across: lattice underfoot, so there is no pretending.
  const cx = t.x - 2,
    w = 2.2;
  m.quad([cx - w / 2, 0, z1 + 0.1], [cx + w / 2, 0, z1 + 0.1], [cx + w / 2, 0, z0 - 0.1], [cx - w / 2, 0, z0 - 0.1], grate);
  for (const s of [-1, 1]) {
    m.box(cx + (s * w) / 2, -0.22, t.z, 0.14, 0.24, z1 - z0 + 0.3, { tex: 'rust', tint: 0x8d706c, uv: 3, solid: 'metal', cell: 5 });
    const x = cx + s * (w / 2);
    rail(m, s > 0 ? [[x, 0, z0], [x, 0, pond.z - 1.4]] : [[x, 0, z0], [x, 0, z1]]);
    if (s > 0) rail(m, [[x, 0, pond.z + 1.4], [x, 0, z1]]);
  }
  for (let k = 0; k < 7; k++) m.box(cx, -0.2, z0 + 3 + k * 5.8, w, 0.14, 0.16, { tex: 'rust', tint: 0x7d625f, uv: 3, solid: false, cell: 5 });
  // Diving board over the deep end.
  m.box(cx + w / 2 + 2.6, -0.14, pond.z, 5.4, 0.14, 1.3, { tex: 'plank', tint: 0xb39a86, uv: 3, solid: 'wood', cell: 2 });
  floorWord(m, 'DEEP', cx + w / 2 + 3.4, 0, pond.z, 0.55, Math.PI / 2, hue.ox);
  // Slow way: a ramp down the west wall.
  const rx = x0 + 1.3,
    from = z1 - 3.2,
    to = from - 27,
    low = ground(rx, to - 1.5) - 0.1;
  const c: Coat = { tex: 'sm-top', tint: 0xb9b2be, uv: 5, cell: 3 },
    s: Coat = { tex: 'sm-wall', tint: 0x9b93a4, uv: 8, cell: 4 };
  m.box(rx, -0.6, from + 1.6, 2.6, 0.6, 3.2, { ...s, cell: 3 }, '', c);
  m.quad([rx - 1.3, 0, from], [rx + 1.3, 0, from], [rx + 1.3, low, to], [rx - 1.3, low, to], c);
  m.quad([rx + 1.3, -18, from], [rx + 1.3, -18, to], [rx + 1.3, low, to], [rx + 1.3, 0, from], s);
  m.quad([rx + 1.3, -18, from + 3.2], [rx + 1.3, -18, from], [rx + 1.3, -0.6, from], [rx + 1.3, -0.6, from + 3.2], s);
  for (let k = 0; k < 26; k++) {
    const q = k / 26;
    m.box(rx, low * q - 0.03, from - 27 * q - 0.2, 2.6, 0.08, 0.14, { tint: 0xd8d0da, solid: false, cell: 9 }, 'b');
  }
  // Quick way: a pole.
  const pz = t.z + 14,
    foot = ground(cx - 1.7, pz);
  m.bar([cx - 1.7, foot, pz], [cx - 1.7, 1.6, pz], 0.08, { tex: 'brass', tint: 0xc0a878, uv: 1.5, cell: 6, solid: false }, 6);
  m.hold([cx - 1.7, foot + 0.3, pz], [cx - 1.7, 1.5, pz]);
  // The Hoop's side.
  // Wider than the ledge, so its feet stand on a beam run through it.
  const turn = facing(19, 14, 0, 44);
  banner(m, 'terrarium', x0 - rim + 0.6, 4.2, 14, 5.4, turn, 4.7);
  m.at(x0 - rim + 0.6, -0.34, 14, turn, () => m.box(0, 0, -0.1, 7, 0.36, 0.42, { tex: 'plank', tint: hue.timber, uv: 2, cell: 6, solid: false }));
  rail(m, [[x0 - 0.12, 0, z1 - 4], [x0 - 0.12, 0, z0 + 6]]);
  rail(m, [[x1 + 0.12, 0, z0 + 2], [x1 + 0.12, 0, z1 - 2]]);
}

/** What has fallen in over the years, and what grew on it. */
function litter(y: Yard) {
  const { m, game } = y,
    r = random(77);
  const on = (x: number, z: number, sink = 0) => ground(x, z) - sink;
  // Dressmaker's pins, stuck in like trees.
  const heads = [hue.ox, 0x86a89e, hue.bone, 0x6f6888];
  const pins: [number, number, number, number][] = [[25.4, -12, 7.5, 0.1], [28, -15.5, 10, -0.12], [52.6, 4, 9, 0.14], [54, 9.4, 6.4, -0.1], [31.5, 17.6, 8.6, 0.12], [49.8, 17.4, 11, -0.08], [44, 5, 6.2, 0.2], [23.4, 6.4, 5.6, -0.14], [38.6, -17, 8, 0.08], [52, -17.6, 9.4, -0.12], [46, 17, 4.8, 0.16]];
  const glows = new Glows();
  pins.forEach(([x, z, h, lean], i) => {
    const g = on(x, z),
      top: P = [x + lean * h, g + h, z + lean * h * 0.6],
      lit = i === 3 || i === 6 || i === 7 || i === 10;
    m.bar([x, g - 0.8, z], top, 0.14, { tex: 'sm-steel', tint: 0xa9a7b6, uv: 3, cell: 3, solid: 'metal' }, 6, 0.1);
    m.lathe(top[0], top[1] - 0.2, top[2], [[0, 0.16], [0.2, 0.62], [0.65, 0.86], [1.1, 0.7], [1.4, 0.2]], 9, lit ? { tint: 0xe4e2b4, glow: 0.9, cell: 3, solid: 'glass' } : { tex: 'bone', tint: heads[i % 4], uv: 2, cell: 3, solid: 'wood' });
    // Four have glass heads, and something in there has not gone out.
    if (lit) {
      m.lamp(top[0], top[1] - 0.8, top[2], 0xd6dc9c, 15, 1.7);
      glows.add(m.world(top[0], top[1] + 0.5, top[2]), 0xe6e6b0, 4.5, 0.6);
    }
    for (let k = 0; k < 3; k++) m.card(top[0] + Math.sin(k * 2.1) * 0.35, top[1] - 2.6, top[2] + Math.cos(k * 2.1) * 0.35, 1.5, 2.9, k * 1.05 + i, { tex: 'leaf', tint: 0x7d9a68, cell: 4 });
    grass(x, z, 3, 1.3);
  });
  glows.show(m.group);
  function grass(x: number, z: number, n: number, spread: number, tex = 'grass', tint = 0x8aa468) {
    for (let k = 0; k < n; k++) {
      const a = r() * 6.3,
        q = 0.4 + r() * spread,
        gx = Math.min(x1 - 0.6, Math.max(x0 + 3, x + Math.sin(a) * q)),
        gz = Math.min(z1 - 0.6, Math.max(z0 + 0.6, z + Math.cos(a) * q)),
        s = 0.8 + r() * 0.8;
      m.card(gx, on(gx, gz, 0.12), gz, 1.7 * s, (tex === 'reed' ? 2.2 : 1.15) * s, a, { tex, tint, sway: true, cell: 4 });
    }
  }
  // Meadow, on the sunny side.
  for (let i = 0; i < 26; i++) grass(30 + r() * 10, 3 + r() * 11, 1, 1.5, 'grass', i % 3 ? 0x9cb274 : 0xb8ac80);
  for (let i = 0; i < 12; i++) grass(x0 + 3 + r() * 31, z0 + 1 + r() * 39, 2, 1, 'grass', 0x7a9662);
  for (let i = 0; i < 16; i++) {
    const a = r() * 6.3;
    grass(pond.x + Math.sin(a) * pond.rx * 0.93, pond.z + Math.cos(a) * pond.rz * 0.93, 1, 0.5, 'reed', 0x90a470);
  }
  // A thimble on its side, deep enough to stand in. Something lives at the back.
  const th = thimble;
  const g = on(th.x, th.z);
  m.with(new T.Matrix4().makeRotationFromEuler(new T.Euler(Math.PI / 2 - 0.12, 0, 0, 'YXZ')).premultiply(new T.Matrix4().makeRotationY(th.yaw)).setPosition(th.x, g + 1.55, th.z), () => {
    const n = 11,
      p = (i: number, q: number, h: number): P => [Math.sin((i / n) * Math.PI * 2) * q, h, Math.cos((i / n) * Math.PI * 2) * q];
    const rows: [number, number][] = [[2.6, 2.2], [2.3, 2.3], [0, 2], [-2.4, 1.6], [-3.2, 0.9]];
    const brass: Coat = { tex: 'brass', tint: 0x9d9078, uv: 1.5, cell: 1.5, solid: 'metal' };
    for (let k = 1; k < rows.length; k++)
      for (let i = 0; i < n; i++) {
        const [h0, q0] = rows[k],
          [h1, q1] = rows[k - 1];
        m.quad(p(i, q0, h0), p(i + 1, q0, h0), p(i + 1, q1, h1), p(i, q1, h1), brass);
        m.quad(p(i + 1, q0 - 0.12, h0), p(i, q0 - 0.12, h0), p(i, q1 - 0.12, h1), p(i + 1, q1 - 0.12, h1), { ...brass, tint: 0x6e6458 });
      }
    for (let i = 0; i < n; i++) m.quad(p(i, 2.2, 2.6), p(i + 1, 2.2, 2.6), p(i + 1, 2.08, 2.6), p(i, 2.08, 2.6), { ...brass, tint: 0xd0c29c });
    m.poly(Array.from({ length: n }, (_, i) => p(n - i, 0.9, -3.2)), brass);
  });
  grass(th.x + 2, th.z + 2.4, 4, 1);
  // A button the size of a cart, leaning on nothing much.
  m.with(new T.Matrix4().makeRotationFromEuler(new T.Euler(1.1, 0.5, 0)).setPosition(33.5, on(33.5, -13) + 1.15, -13), () => {
    m.lathe(0, 0, 0, [[0, 2.5], [0.18, 2.7], [0.42, 2.6], [0.5, 2.2], [0.36, 1.8]], 14, { tex: 'bone', tint: 0x9b6a62, uv: 2, cell: 2.5, solid: 'wood' });
    for (const [a, b] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) m.box(a, 0.37, b, 0.42, 0.02, 0.42, { tint: 0x1d1924, solid: false });
  });
  // A bobbin on its side, half drowned.
  m.with(new T.Matrix4().makeRotationFromEuler(new T.Euler(0, 0.7, Math.PI / 2 - 0.1)).setPosition(51.5, pond.y - 0.3, -3.8), () => {
    m.lathe(0, 0, 0, [[0, 1.9], [0.5, 1.9], [0.55, 0.8], [4.1, 0.8], [4.15, 1.9], [4.65, 1.9]], 11, { tex: 'plank', tint: 0x9a7f6c, uv: 2, cell: 2.5, solid: 'wood' });
    m.lathe(0, 0.55, 0, [[0, 1.4], [1.8, 1.65], [3.55, 1.4]], 11, { tex: 'sm-twist', tint: 0x59786f, uv: 1, cell: 2.5, solid: 'cloth' }, false);
  });
  // Burrows: three flat stones and a lot of moss.
  for (const [x, z, a] of dens.nib) {
    const h = on(x, z);
    m.at(x, h - 0.2, z, a, () => {
      const stone: Coat = { tex: 'rubble', tint: 0x8d8890, uv: 3, cell: 1.4 };
      m.box(-0.85, 0, 0, 0.5, 1.25, 2.2, stone, 'b');
      m.box(0.85, 0, 0, 0.5, 1.25, 2.2, stone, 'b');
      m.box(0, 0, -1, 1.4, 1.25, 0.4, stone, 'b');
      m.with(new T.Matrix4().makeRotationZ(0.06).setPosition(0, 1.2, 0), () => m.box(0, 0, 0, 2.7, 0.4, 2.7, { tex: 'moss', tint: 0x76866a, uv: 3, cell: 1.5, solid: 'stone' }));
    });
    grass(x, z, 5, 2);
  }
  // Two caves in the banks, for whatever is long and low.
  for (const [x, z, a] of dens.shuttlejaw) {
    const h = t.floor - 0.2;
    m.at(x, h, z, a, () => {
      const c: Coat = { tex: 'sm-wall', tint: 0x857e8c, uv: 8, cell: 2, foot: 0.5 };
      m.box(-2.4, -1, 0, 1, 3.6, 5.4, c, 'b');
      m.box(2.4, -1, 0, 1, 3.6, 5.4, c, 'b');
      m.box(0, -1, -2.4, 4, 3.6, 0.6, c, 'b');
      m.with(new T.Matrix4().makeRotationX(0.05).setPosition(0, 2.5, 0.2), () => m.box(0, 0, 0, 6.4, 0.8, 6.2, { tex: 'moss', tint: 0x69795f, uv: 3, cell: 2, solid: 'stone' }));
      m.box(0, 0.02, 0, 3.9, 0.2, 5, { tex: 'earth', tint: 0x4d4840, uv: 4, cell: 1.5, solid: 'earth' }, 'b');
      for (let k = 0; k < 4; k++) m.card(-1.8 + k * 1.2, 1.3, 3.1, 1.3, 1.5, 0.1, { tex: 'leaf', tint: 0x64755c, cell: 4 });
    });
  }
  // Nests: shelves near the top, hung with whatever shone.
  for (const [x, h, z] of dens.snips) {
    m.box(x, h - 0.4, z, 2.6, 0.4, 2, { tex: 'plank', tint: 0x7b6b70, uv: 2, cell: 2, solid: 'wood' });
    m.lathe(x, h, z, [[0, 1], [0.35, 1.15], [0.5, 0.95]], 9, { tex: 'threads', tint: 0x6a6070, double: true, solid: false }, false);
    m.card(x, h - 2.4, z + (z > t.z ? -1 : 1), 2.4, 2.1, z > t.z ? Math.PI : 0, { tex: 'threads', tint: 0x7a7080 });
  }
  // Moss coming over the rim, in clumps.
  for (let i = 0; i < 16; i++) {
    const s = i % 4,
      k = r();
    const [x, z, a] = s === 0 ? [x0 + 0.1, z0 + 8 + k * 24, Math.PI / 2] : s === 1 ? [x1 - 0.1, z0 + 3 + k * 35, -Math.PI / 2] : s === 2 ? [x0 + 5 + k * 28, z0 + 0.1, 0] : [x0 + 5 + k * 28, z1 - 0.1, Math.PI];
    m.card(x, -2.9 - r() * 0.8, z, 2.6, 3.1, a, { tex: 'leaf', tint: r() < 0.5 ? 0x86a06e : 0x6c8862, cell: 4 });
  }
  pickup(game, 'lint', v3(33.4, on(33.4, -9.8) + 0.1, -9.8), 2);
  seam(m, [12.7, 0, 32], [19.7, 0, 32], 3.6);
}
/** The thimble on its side: one den, and one French knot. */
export const thimble = { x: 27.2, z: -4.5, yaw: 1.15 };
/** Doorsteps: x, z and which way they face; for Snips x, y, z. */
export const dens = {
  nib: [[26, 16.2, 2.4], [44.2, 18.2, 3.5], [37.6, -3.2, 0.6], [51.8, 11.8, -1.8]] as [number, number, number][],
  shuttlejaw: [[24.6, -16.2, 0.7], [51.6, 18, -2.5]] as [number, number, number][],
  snips: [[x1 - 1.4, -5.2, 2], [x0 + 8, -4.6, z0 + 1.1]] as [number, number, number][],
};
