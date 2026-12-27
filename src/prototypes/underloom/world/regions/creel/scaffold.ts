/**
 * What the Creel is made of: one scaffold against the north wall of the hall. Its uprights stand on a 12 m grid of the WORLD, so a post
 * that goes into a ceiling comes out of the floor of the room above in the same place, and its ties lie on the same levels everywhere.
 */
import type { Coat, Mason, P } from '../../../areas/mason';
import type { ShapeKit } from '../../types';
import { THICK } from '../../kit';
import { socket } from '../../kits/joinery';
import { beam, chance, deco, dist, joists, ledge, mix, ramp, shade, spline, tube } from '../../kits/common';
import { floor, hue, kept, light, rack, sheet, stood, threads, wall, wood } from '../../kits/creel';
import { SUN } from '../../../look/sun';

export const GRID = 12;
/** The darkest wood there is here: what stands up is a line against the haze, and stays one from near by. */
export const post: Coat = { ...wood, tint: 0x5e4446, cell: 4, foot: 0.3 };
export const strap = deco({ tex: 'iron', tint: 0x7c6468 });
/** Sheet iron: no pin sticks in it and nobody climbs it. Where a wall has to mean no. */
export const iron: Coat = { tex: 'iron', tint: 0xd0a898, solid: 'metal', cell: 3, glow: 0.05 };
export const boards: Coat = { ...floor, cell: 3 };
/** The ground of a room: darker than any deck or path on it. */
export const ground: Coat = { ...floor, tint: 0x9c7468, cell: 3 };
/** Boards that have had eleven generations of afternoon. */
export const walling: Coat = { ...wall, tint: 0xc8a08c, cell: 3 };
export const darker = (c: Coat, k = 0.75): Coat => ({ ...c, tint: shade(c.tint ?? 0xffffff, k) });

/** Grid lines that cross this room, in its own space, at least `edge` in from the wall. */
export function lines(r: ShapeKit, axis: 0 | 2, edge = 1.2): number[] {
  const at = r.plan.at![axis],
    half = r.plan.size![axis] / 2 - edge,
    out: number[] = [];
  for (let k = Math.ceil((at - half) / GRID); k * GRID <= at + half; k++) out.push(k * GRID - at);
  return out;
}
/**
 * A band of paint round an upright, laid on by eye with a wide brush: its two edges waver by a finger or two and are thin, and where hands and shoulders go by, a metre to a metre and a half up and at the corners most, the wood is back.
 */
function painted(m: Mason, x: number, z: number, t: number, tint: number, under: Coat) {
  const n = 8,
    w = (t + 0.024) / n,
    out = t / 2 + 0.012,
    rnd = chance(m, x, 1, z, 7),
    over = (k: number, lit: number) => [16, 8, 0].reduce((c, s) => c | (Math.min(255, Math.round((((tint >> s) & 255) * k + (((under.tint ?? 0xffffff) >> s) & 255) * (1 - k)) * lit)) << s), 0),
    coat = (k: number, lit: number) => deco({ ...wood, tint: over(k, lit), glow: 0.1 * k, cell: 4 });
  for (let side = 0; side < 4; side++) {
    const c = Math.cos((side * Math.PI) / 2),
      s = Math.sin((side * Math.PI) / 2),
      at = (u: number, y: number): P => [x + u * c + out * s, y, z - u * s + out * c];
    for (let i = 0; i < n; i++) {
      const u = -t / 2 - 0.012 + i * w,
        edge = Math.min(i, n - 1 - i),
        lit = 0.93 + rnd() * 0.1,
        step = (k: number) => Math.round(rnd() * k) * 0.05,
        wave = Math.sin(side * 2.1 + i * 0.55 + x + z) * 0.022,
        low = 0.5 + wave + step(1) * 0.4,
        high = 2.5 - wave + step(1) * 0.4,
        stroke = (y0: number, y1: number, k: number) => y1 - y0 > 0.02 && m.quad(at(u, y0), at(u + w, y0), at(u + w, y1), at(u, y1), coat(k, lit));
      const worn = rnd() < [0.9, 0.5, 0.2, 0.1][edge],
        a = worn ? 1 + step(6) : high,
        b = worn ? a + 0.1 + step(edge ? 4 : 10) : high;
      stroke(low, a - (worn ? 0.1 : 0), 1);
      if (worn) {
        stroke(a - 0.1, a, 0.5);
        stroke(b, b + 0.1, 0.5);
        stroke(b + 0.1, high, 1);
      }
      stroke(low - 0.05, low, 0.45);
      stroke(high, high + 0.05, 0.45);
    }
  }
}

/** The landing's wedged socket on an iron sole that spans the boards, pinned through to the bearer at either end. */
export function shoe(m: Mason, x: number, y: number, z: number, t: number) {
  const head = { ...strap, tint: 0xca9a73 };
  m.box(x, y, z, t + 0.92, 0.045, t + 0.48, { ...strap, tint: 0x473336 }, 'b');
  m.box(x, y + 0.045, z, t + 0.84, 0.105, t + 0.4, strap, 'b', { ...strap, tint: 0x9c7970 });
  socket(m, x, y + 0.15, z, t, { ...strap, tint: 0xa38270 }, { h: 0.29, out: 0.17 });
  // Low enough to step up on, and there to the foot.
  m.clip(x, y, z, t + 0.34, 0.38, t + 0.34, 'metal');
  for (const s of [-1, 1]) m.box(x + s * (t / 2 + 0.29), y + 0.15, z, 0.16, 0.085, 0.16, head, 'b');
}
/** The uprights, floor to ceiling, strapped every ten metres of the world's height. `band`: painted round as high as one reaches, in the colour of the row. */
export function uprights(m: Mason, r: ShapeKit, o: { skip?: (x: number, z: number) => boolean; to?: number; thick?: number; coat?: Coat; band?: (x: number, z: number) => number } = {}) {
  const t = o.thick ?? 0.8,
    top = o.to ?? r.h,
    base = r.plan.at![1];
  for (const x of lines(r, 0))
    for (const z of lines(r, 2)) {
      if (o.skip?.(x, z)) continue;
      m.box(x, 0, z, t, top, t, o.coat ?? post, 'tb');
      shoe(m, x, 0, z, t);
      // As high as an arm reaches, its row's own colour.
      if (o.band) painted(m, x, z, t, o.band(x, z), o.coat ?? post);
      for (let y = Math.ceil(base / 10) * 10 - base; y < top - 0.4; y += 10) if (y > 0.4) m.box(x, y - 0.2, z, t + 0.12, 0.4, t + 0.12, strap);
    }
}
/** No reel is put where an upright of the grid comes up through a shelf. World metres. */
export const offPosts = (x: number, z: number, R: number) => Math.abs(x - Math.round(x / GRID) * GRID) > R + 0.55 || Math.abs(z - Math.round(z / GRID) * GRID) > R + 0.55;
/** Beams between uprights and walls; `y` is where their top is. `z`/`x` name the grid line they lie along. */
export function tie(m: Mason, a: P, b: P, thick = 0.5) {
  beam(m, [a[0], a[1] - thick / 2, a[2]], [b[0], b[1] - thick / 2, b[2]], 0.4, thick, { ...post, cell: 6 });
}
/**
 * A floor of boards from (x0,z0) to (x1,z1), its top at y, on joists, with a beam along every edge that shows: two thirds of a metre in all.
 * `open`: the sides that go on into a wall or another floor.
 */
export function deck(m: Mason, x0: number, z0: number, x1: number, z1: number, y: number, o: { open?: string; thick?: number; joist?: boolean; lip?: number | false } = {}) {
  const t = o.thick ?? 0.3,
    w = x1 - x0,
    d = z1 - z0;
  ledge(m, (x0 + x1) / 2, y - t, (z0 + z1) / 2, w, t, d, { ...wood, tint: 0x6a4e50, foot: 0, cell: 3 }, { top: boards, lip: o.lip ?? 0xffe6bc, open: o.open });
  const edge = { ...post, cell: 6, foot: 0 },
    rim = 0.36;
  fringe(m, x0, z0, x1, z1, y - t - rim, o.open ?? '');
  for (const [side, x, z, long, across] of [['n', (x0 + x1) / 2, z0 + 0.19, w, 0], ['s', (x0 + x1) / 2, z1 - 0.19, w, 0], ['w', x0 + 0.19, (z0 + z1) / 2, d, 1], ['e', x1 - 0.19, (z0 + z1) / 2, d, 1]] as const)
    if (!o.open?.includes(side)) m.box(x, y - t - rim, z, across ? 0.32 : long - 0.06, rim, across ? long - 0.7 : 0.32, edge, 't');
  if (o.joist === false) return;
  // They run the short way, and stick out a little, as joists do. The kit lays them from the line towards +z (or -x).
  if (w > d) joists(m, [x0 + 0.5, y - t, z0 + 0.1], [x1 - 0.5, y - t, z0 + 0.1], d - 0.2, deco(darker(wood)), { every: 1.8, w: 0.22, h: 0.34 });
  else joists(m, [x1 - 0.1, y - t, z0 + 0.5], [x1 - 0.1, y - t, z1 - 0.5], w - 0.2, deco(darker(wood)), { every: 1.8, w: 0.22, h: 0.34 });
}
/** What hangs down from the edges of a floor: ends of thread that were tied to a joist once, a bunch every few metres, no two as long. */
function fringe(m: Mason, x0: number, z0: number, x1: number, z1: number, y: number, open: string) {
  const c = chance(m, x0, y, z1, 61);
  for (const [side, a, b, at] of [['n', x0, x1, z0 + 0.32], ['s', x0, x1, z1 - 0.32], ['w', z0, z1, x0 + 0.32], ['e', z0, z1, x1 - 0.32]] as const) {
    if (open.includes(side) || b - a < 3) continue;
    for (let u = a + 0.6 + c() * 2; u < b - 1; u += 1.6 + c() * 3.4) {
      const w = 0.35 + c() * 0.5,
        long = 0.7 + c() ** 2 * 2.2,
        p = (s: number, h: number): P => (side === 'n' || side === 's' ? [u + s, y + h, at] : [at, y + h, u + s]),
        q = m.world(...p(0, 0));
      m.quad(p(-w, -long), p(w, -long * (0.8 + c() * 0.3)), p(w, 0.3), p(-w, 0.3), { tex: 'strung', tint: dusty(kept(q.x, q.y - 4, q.z), 0.5), solid: false, double: true, cell: 9 });
    }
  }
}
/**
 * What every doorway here is lined with, `skip` aside: thread on both sides as one goes through, a lamp over the sill, a pale frame round it with a few reels
 * on top, and a runner that comes out of it into the room, `long` metres. Seen from behind the hero this is the first picture of any room.
 */
export function doorways(m: Mason, r: ShapeKit, o: { skip?: string[]; long?: Record<string, number>; lampX?: Record<string, number> } = {}) {
  const frame = deco({ ...wood, tint: 0xf0d0a0, foot: 0, glow: 0.12 });
  for (const q of Object.values(r.doors)) {
    if (q.face === 'up' || q.face === 'down' || o.skip?.includes(q.id)) continue;
    const { wide: w, high: h } = q,
      long = o.long?.[q.id] ?? 3.6;
    m.at(...q.at, q.yaw, () => {
      const c = chance(m, 1, 0, 1, 83),
        up = Math.max(1, Math.round((h - 0.2) / 2.1)) / 2;
      for (const s of [-1, 1]) {
        const x = s * (w / 2 - 0.02),
          [z0, z1] = s < 0 ? [THICK - 0.04, 0.05] : [0.05, THICK - 0.04],
          u = 0.03 + Math.floor(c() * 6) * 0.125,
          p = m.world(x, h / 2, 0);
        m.quad([x, 0.1, z0], [x, 0.1, z1], [x, h - 0.1, z1], [x, h - 0.1, z0], { tex: 'spools', tint: kept(p.x + s * 9, p.y, p.z), solid: false, cell: 99, glow: 0.42 }, [[u, 0], [u + 0.13, 0], [u + 0.13, up], [u, up]]);
        m.box(s * (w / 2 + 0.135), 0, THICK + 0.145, 0.26, h, 0.26, frame, 'nb');
      }
      m.box(0, h, THICK + 0.19, w + 0.8, 0.26, 0.34, frame, 'n');
      m.small(() => {
        for (const k of [-0.32, 0.14, 0.36]) {
          const p = m.world(k * 20, h, 0);
          if (c() < 0.75) stood(m, k * w, h + 0.26, THICK + 0.18, 0.15, 0.34 + c() * 0.2, kept(p.x, p.y, p.z), 6, false);
        }
      });
      light(m, r, o.lampX?.[q.id] ?? 0, h, THICK * 0.72, { drop: 0.42, reach: 6.5, power: 1.5, size: 0.62, color: hue.lamp });
      // Every other one has ends of thread hung in it, long at the sides and tied up in the middle, against the draught.
      if (c() < 0.5) {
        const z = THICK - 0.06;
        for (const s of [-1, 1])
          for (let i = 0; i < 3; i++) {
            const [a, b] = [s * (w / 2 - 0.03 - i * 0.26), s * (w / 2 - 0.31 - i * 0.26)],
              long = [1.5, 0.95, 0.5][i] * (0.85 + c() * 0.3),
              q = m.world(a + i * 7, h, 0);
            if (Math.abs(b) < 0.25) break;
            const [l, k] = s < 0 ? [a, b] : [b, a];
            m.quad([l, h - long, z], [k, h - long, z], [k, h, z], [l, h, z], { tex: 'strung', tint: dusty(kept(q.x, q.y, q.z), 0.3), solid: false, double: true, cell: 9, glow: 0.1, uv: 0.9 });
          }
      }
      if (long > 0) runner(m, [[0, 0.03], [(c() - 0.5) * 0.3, long]], Math.min(1.3, w - 0.5), kept(q.at[0] * 3, q.at[1], q.at[2] * 2));
    });
  }
}
// The two pale borders, measured across half a runner. Keep them in register on slopes as well as level boards.
const stripes = [-1, -0.86, -0.75, 0.75, 0.86, 1];

/** As in the Gallery, lay both edges off the same tangent. At a shared sill, cut across the grain along the room boundary. */
export function curvedRunner(m: Mason, line: [number, number][], y: number, tint: number, wide: number, end = wide, sill?: 'first' | 'last') {
  const path = spline(line.map(([x, z]) => [x, y + 0.06, z]), line.length * 5),
    last = path.length - 1;
  let along = 0;
  const rows = path.map(([x, h, z], i) => {
    const [a, , b] = path[Math.max(0, i - 1)], [u, , v] = path[Math.min(last, i + 1)],
      [dx, dz] = i === 0 ? [line[1][0] - x, line[1][1] - z] : i === last ? [x - line.at(-2)![0], z - line.at(-2)![1]] : [u - a, v - b],
      cut = (i === 0 && sill === 'first') || (i === last && sill === 'last'),
      half = mix(wide, end, i / last) / 2, length = Math.hypot(dx, dz),
      across = cut ? half * length / dz : half * dz / length, back = cut ? 0 : half * dx / length;
    return stripes.map((s): P => [x + across * s, h, z - back * s]);
  });
  for (let i = 1; i <= last; i++) {
    const a = rows[i - 1], b = rows[i], next = along + dist(path[i - 1], path[i]) / 3;
    for (let k = 0; k < 5; k++)
      m.quad(a[k], b[k], b[k + 1], a[k + 1], { tex: 'cloth', tint: k % 2 ? 0xe8cfa4 : tint, solid: false, cell: 99 },
        [[along, 0], [next, 0], [next, 1], [along, 1]]);
    along = next;
  }
}

/** A strip of cloth on the floor from point to point, for feet: dark, with a pale edge, and not quite flat any more. */
export function runner(m: Mason, line: [number, number][], wide: number, tint: number, y = 0) {
  const c = chance(m, line[0][0], y, line[0][1], 87),
    // No two were woven by the same hand: an edge down both sides, a bar every so often, or a bar at the end.
    sort = Math.floor(c() * 3),
    cloth = (k: number): Coat => ({ tex: 'cloth', tint: k ? 0xe8cfa4 : shade(tint, 0.62), solid: false, cell: 2 });
  const way = line.slice(1).map(([x, z], i) => Math.atan2(x - line[i][0], z - line[i][1])),
    // Where it bends, both pieces are cut to the same slant, so that no floor shows between them.
    slant = (i: number) => (i > 0 && i < way.length ? Math.tan(Math.atan2(Math.sin(way[i] - way[i - 1]), Math.cos(way[i] - way[i - 1])) / 2) : 0);
  line.slice(1).forEach(([x1, z1], i) => {
    const [x0, z0] = line[i],
      long = Math.hypot(x1 - x0, z1 - z0),
      n = Math.max(1, Math.round(long / 0.9));
    m.at(x0, y + 0.05, z0, way[i], () => {
      const row = Array.from({ length: n + 1 }, (_, j) => {
        const h = j % n ? c() * 0.05 : 0,
          s = (c() - 0.5) * 0.1,
          bend = j ? (j === n ? -slant(i + 1) : 0) : slant(i);
        // It lies flat next to a bend: a piece cut aslant and rucked as well would poke through its own edging.
        return { z: (long * j) / n, h: (j === 1 && slant(i)) || (j === n - 1 && slant(i + 1)) ? 0 : h, s: bend ? 0 : s, k: bend };
      });
      for (let j = 0; j < n; j++) {
        const [a, b] = [row[j], row[j + 1]],
          put = (u: number, v: number, up: number, k: number) => m.quad([b.s + u, b.h + up, b.z + u * b.k], [b.s + v, b.h + up, b.z + v * b.k], [a.s + v, a.h + up, a.z + v * a.k], [a.s + u, a.h + up, a.z + u * a.k], cloth(k));
        put(-wide / 2, wide / 2, 0, 0);
        if (!sort) for (const s of [-1, 1]) put(s * wide * 0.4 - 0.045, s * wide * 0.4 + 0.045, 0.012, 1);
        else if (sort === 1 ? j % 2 : j === n - 1 || !j) {
          const at = (t: number, u: number): P => [a.s + (b.s - a.s) * t + u, a.h + (b.h - a.h) * t + 0.012, a.z + a.k * u + (b.z + b.k * u - a.z - a.k * u) * t];
          for (const t of sort === 1 ? [0.42] : [0.3, 0.5, 0.7]) m.quad(at(t + 0.1, -wide / 2), at(t + 0.1, wide / 2), at(t, wide / 2), at(t, -wide / 2), cloth(1));
        }
      }
    });
  });
}
/**
 * A board walk that goes up or down from a to b: pale edges, a strip of `cloth` down the middle, and an underside that is something, for it is seen from below
 * by everybody who isn't on it. Joists stick out of it, and what people had no more use for hangs off them.
 */
export function gangway(m: Mason, a: P, b: P, wide: number, o: { cloth?: number; hung?: boolean; landing?: number; toFloor?: boolean } = {}) {
  ramp(m, a, b, wide, 0.3, { ...boards, cell: 3 });
  const [dx, dy, dz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
    long = Math.hypot(dx, dz),
    [nx, nz] = [dz / long, -dx / long],
    c = chance(m, ...a, 91),
    at = (t: number, s: number, y: number): P => [a[0] + dx * t + nx * s, a[1] + dy * t + y, a[2] + dz * t + nz * s],
    dark = deco({ ...post, foot: 0 }),
    lip = deco({ ...wood, foot: 0, tint: 0xe8c898, glow: 0.05 });
  for (const s of [-1, 1]) {
    beam(m, at(0, s * (wide / 2 + 0.05), 0.02), at(1, s * (wide / 2 + 0.05), 0.02), 0.12, 0.2, lip);
    beam(m, at(0, s * (wide / 2 - 0.45), -0.46), at(1, s * (wide / 2 - 0.45), -0.46), 0.2, 0.34, dark);
  }
  const n = Math.max(2, Math.round(long / 1.5));
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n,
      out = wide / 2 + 0.12 + c() * 0.3;
    beam(m, at(t, -out, -0.34), at(t, out, -0.34), 0.17, 0.17, deco({ ...wood, foot: 0, tint: 0x9a7460 }));
    if (o.hung !== false && c() < 0.34 && a[1] + dy * t > 4) {
      const s = (c() < 0.5 ? -1 : 1) * (wide / 2 - 0.1 + c() * 0.3),
        p = at(t, s, 0),
        drop = 0.9 + c() * 1.3,
        q = m.world(p[0] * 3, p[1], p[2] * 3);
      tube(m, [[p[0], p[1] - 0.3, p[2]], [p[0], p[1] - drop, p[2]]], 0.02, deco({ tex: 'twist', uv: 0.5, tint: hue.dust }), { n: 3 });
      stood(m, p[0], p[1] - drop - 0.5, p[2], 0.17 + c() * 0.08, 0.52, kept(q.x, q.y, q.z), 6, false);
    }
  }
  if (o.cloth === undefined) return;
  if (o.landing) {
    // The ramp starts under the landing. Follow each stripe to the first edge it crosses, then fold down onto the slope.
    // At the sharp bends the cloth straddles a corner, so that corner needs its own crease.
    const edge = o.landing, corner = edge * (Math.sign(dx) * nx + Math.sign(dz) * nz);
    const fold = (s: number): P[] => {
      const lip = Math.min((edge - Math.sign(dx) * nx * s) / Math.abs(dx), (edge - Math.sign(dz) * nz * s) / Math.abs(dz)),
        flat = (t: number, h: number) => at(t, s, h - dy * t),
        over = lip + 0.09 / long;
      const row = [flat(0, 0.06), flat(lip - 0.05 / long, 0.06), flat(lip + 0.045 / long, 0.035),
        flat(over, -0.04), at(over, s, 0.09), at(lip + 0.18 / long, s, 0.035), at(1, s, 0.035)];
      if (o.toFloor) row.push(at(1 + 0.06 / long, s, 0), at(1 + 0.12 / long, s, 0.06 - b[1] - dy * 0.12 / long));
      return row;
    };
    const cuts = stripes.map(s => s * 0.75);
    for (let i = 1; i < cuts.length; i++) {
      const a = cuts[i - 1], b = cuts[i], tint = i % 2 ? o.cloth : 0xe8cfa4;
      let left = fold(a);
      for (const end of corner > a && corner < b ? [corner, b] : [b]) {
        const right = fold(end);
        for (let k = 1; k < left.length; k++) m.quad(left[k], right[k], right[k - 1], left[k - 1], { tex: 'cloth', tint, solid: false, cell: 2 });
        left = right;
      }
    }
    return;
  }
  const strip = (s0: number, s1: number, up: number, tint: number) => m.quad(at(1, s0, up), at(1, s1, up), at(0, s1, up), at(0, s0, up), { tex: 'cloth', tint, solid: false, cell: 2 });
  strip(-0.75, 0.75, 0.03, o.cloth);
  for (const s of [-1, 1]) strip(s * 0.62 - 0.05, s * 0.62 + 0.05, 0.042, 0xe8cfa4);
}
/** Fluff that has blown up against the foot of something, from a to b, on the side of one's right hand: `high` at its best. */
export function drift(m: Mason, a: [number, number], b: [number, number], high = 0.4, y = 0) {
  const c = chance(m, a[0], y, a[1], 89),
    long = Math.hypot(b[0] - a[0], b[1] - a[1]);
  m.at(a[0], y, a[1], Math.atan2(-(b[1] - a[1]), b[0] - a[0]), () => {
    for (let u = c() * 2.5; u < long; ) {
      const w = Math.min(1.2 + c() * 3.4, long - u + 0.4),
        h = high * (0.45 + c() * 0.65),
        d = 0.6 + h * (1.6 + c()),
        n = Math.max(5, Math.round(w / 0.55)),
        warm = c();
      // Highest in the middle and against what stopped it, run out to nothing in front.
      const at = (i: number): [P, P, P] => {
        const t = i / n,
          k = Math.sin(t * Math.PI) ** 0.6 * (0.8 + 0.2 * Math.sin(t * 9 + warm * 6)),
          x = u + w * t;
        return [[x, h * k, -0.05], [x + (c() - 0.5) * 0.2, h * k * 0.8, d * k * 0.4], [x, 0.012, d * k * (0.85 + c() * 0.3) + 0.02]];
      };
      let p = at(0);
      for (let i = 1; i <= n; i++) {
        const q = at(i),
          coat: Coat = { tex: 'lint', tint: warm < 0.5 ? 0xd8b898 : 0xc4a09c, solid: false, cell: 99, uv: 1.2 };
        for (const k of [0, 1]) m.quad(p[k + 1], q[k + 1], q[k], p[k], coat);
        p = q;
      }
      u += w + c() ** 2 * 7;
    }
  });
}
/**
 * The afternoon itself, where it comes down: the floor at (x,y,z) lit by what gets in over `wide` metres, cut into strips by whatever stands in the opening,
 * the light that comes up off it, and (mark 'day') the beam it is the end of. It lies the way the sun has lain for as long as there have been boards.
 */
export function day(m: Mason, r: ShapeKit, x: number, y: number, z: number, wide: number, o: { long?: number; from?: number; strips?: number; seen?: boolean } = {}) {
  const flat = Math.hypot(SUN[0], SUN[2]),
    [ax, az] = [-SUN[0] / flat, -SUN[2] / flat],
    long = o.long ?? wide * 1.7,
    n = o.strips ?? Math.max(2, Math.round(wide / 1.9)),
    c = chance(m, x, y, z, 97),
    at = (u: number, v: number, h: number): P => [x + az * u + ax * v, y + h, z - ax * u + az * v];
  let u = -wide / 2;
  for (let i = 0; i < n; i++) {
    const w = (wide / n) * (0.55 + c() * 0.35),
      [v0, v1] = [-long / 2 - c() * long * 0.2, long / 2 + (c() - 0.4) * long * 0.3];
    // Twice, the second a little smaller: a half shadow, as wide as the sun.
    for (const [k, e] of [[0, 0], [1, 0.14]] as const)
      m.quad(at(u + w - e, v0 + e * 2, 0.026 + k * 0.006 + (i % 2) * 0.002), at(u + e, v0 + e * 2, 0.026 + k * 0.006 + (i % 2) * 0.002), at(u + e, v1 - e * 2, 0.026 + k * 0.006 + (i % 2) * 0.002), at(u + w - e, v1 - e * 2, 0.026 + k * 0.006 + (i % 2) * 0.002), { ...floor, tint: k ? 0xffdc9c : 0xf4b878, solid: false, cell: 4, glow: k ? 1.75 : 1.05 });
    u += wide / n;
  }
  m.lamp(...at(0, 0, 1.6), hue.day, wide + 6, 1.7);
  if (o.seen === false) return;
  const t = o.from ?? 30;
  r.mark('day', x + SUN[0] * t, y + SUN[1] * t, z + SUN[2] * t);
}
/** From the edge of a deck down to the wall it hangs from. */
export function brace(m: Mason, edge: P, foot: P) {
  beam(m, edge, foot, 0.3, 0.34, deco(post));
}
/** Threads on their way south: a sheet of them overhead from one end of the room to the other. This is where the Warp begins. */
export function warp(m: Mason, r: ShapeKit, x0: number, x1: number, y0: number, y1: number, o: { n?: number; tint?: number; z0?: number; z1?: number } = {}) {
  const z = r.d / 2 - 0.55;
  sheet(m, [x0, y0, o.z0 ?? -z], [x1, y0, o.z0 ?? -z], [x0, y1, o.z1 ?? z], [x1, y1, o.z1 ?? z], o.n ?? 24, { tint: o.tint ?? threads[2], bars: false, r: 0.03, sag: 0.3 });
}
/**
 * What is left of a roof, over the room from z0 to z1: `whole` metres of it from the north end still boarded, then bare rafters.
 * Every rafter lies on a wall at both ends and on whatever uprights are between.
 */
export function rafters(m: Mason, r: ShapeKit, coat: Coat, whole: number) {
  const y = r.h - 0.1,
    hx = r.w / 2 - 0.1,
    hz = r.d / 2 - 0.1,
    edge = whole - hz,
    c = chance(m, whole, y, hx, 3),
    n = Math.round((hx * 2) / 1.3);
  if (whole > 0) m.quad([-hx, y - 0.7, edge], [-hx, y - 0.7, -hz], [hx, y - 0.7, -hz], [hx, y - 0.7, edge], coat);
  // The boards end where each of them happened to.
  for (let i = 0; i < n; i++) {
    const x = -hx + ((i + 0.5) * hx * 2) / n,
      far = whole > 0 ? 0.4 + c() ** 2 * 5 : 0;
    if (far) m.box(x, y - 0.72, edge + far / 2, (hx * 2) / n - 0.05, 0.16, far, { ...coat, cell: 99 }, 'n');
  }
  const main = lines(r, 2, 0.4);
  for (const z of main) if (z > edge - 1) m.box(0, y - 0.9, z, hx * 2, 0.8, 0.44, { ...post, cell: 6 }, 'ew');
  for (const x of lines(r, 0, 0.4)) m.box(x, y - 1.6, 0, 0.44, 0.7, hz * 2, { ...post, cell: 6 }, 'ns');
}
/** Rolling road: two rails from a to b (their tops), with sleepers, and stops at both ends. */
export function rails(m: Mason, a: P, b: P, gauge: number) {
  const n = Math.max(1, Math.round(dist(a, b) / 3));
  for (const s of [-1, 1]) beam(m, [a[0] + (s * gauge) / 2, a[1] - 0.15, a[2]], [b[0] + (s * gauge) / 2, b[1] - 0.15, b[2]], 0.26, 0.3, { ...wood, tint: 0xc0a274, cell: 6 });
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    m.box(a[0], a[1] - 0.52 + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, gauge + 0.8, 0.24, 0.3, deco(post));
  }
}
/** An arm from a post or a wall with an eye at its end for the line. Leaves the mark 'ring'. */
export function ringArm(m: Mason, r: ShapeKit, from: P, at: P) {
  beam(m, from, [at[0], at[1] + 0.95, at[2]], 0.24, 0.3, deco(post));
  beam(m, [from[0], from[1] - 1.6, from[2]], [from[0] + (at[0] - from[0]) * 0.6, from[1] + (at[1] + 0.95 - from[1]) * 0.6, from[2] + (at[2] - from[2]) * 0.6], 0.16, 0.18, deco(post));
  tube(m, [[at[0], at[1] + 0.9, at[2]], [at[0], at[1] + 0.3, at[2]]], 0.05, strap, { n: 5 });
  r.mark('ring', ...at);
}
/** These are big rooms, and dry wood takes a lot of lamp. */
const MORE = 1.25;
/** A lamp and its halo on a bracket out of a wall or a post. */
/** A hood and guard outside the glass, so even a lamp against a dark post has a silhouette. */
function lantern(m: Mason, r: ShapeKit, x: number, y: number, z: number, o: NonNullable<Parameters<typeof light>[5]>) {
  const [X, Y, Z] = light(m, r, x, y, z, o), s = o.size ?? 1,
    metal = deco({ tex: 'iron', tint: 0x543d2e });
  m.lathe(X, Y, Z, [[-0.23 * s, 0.09 * s], [-0.16 * s, 0.19 * s], [-0.093 * s, 0.18 * s]], 8, metal);
  m.lathe(X, Y, Z, [[0.077 * s, 0.24 * s], [0.13 * s, 0.24 * s], [0.24 * s, 0.08 * s]], 8, metal);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2, dx = Math.cos(a) * 0.155 * s, dz = Math.sin(a) * 0.155 * s;
    m.bar([X + dx, Y - 0.13 * s, Z + dz], [X + dx, Y + 0.1 * s, Z + dz], 0.023 * s, metal, 4);
  }
}
export const lampOn = (m: Mason, r: ShapeKit, x: number, y: number, z: number, yaw: number, o: { reach?: number; power?: number; color?: number } = {}) => lantern(m, r, x, y, z, { kind: 'wall', yaw, reach: (o.reach ?? 11) * 1.1, power: (o.power ?? 1.1) * MORE, color: o.color ?? hue.lamp });
export const lampHung = (m: Mason, r: ShapeKit, x: number, y: number, z: number, drop: number, o: { reach?: number; power?: number; size?: number; color?: number } = {}) => lantern(m, r, x, y, z, { drop, reach: (o.reach ?? 13) * 1.1, power: (o.power ?? 1.1) * MORE, size: o.size ?? 1, color: o.color ?? hue.lamp });
/** Where a planned thing is to lie: `live` puts out whatever has a mark. */
export const spot = (r: ShapeKit, id: string, x: number, y: number, z: number, yaw = 0) => r.mark(`item:${id}`, x, y, z, yaw);
/** The same six as the regions round about see from outside (tools/underloom/anatomy/far.mjs). */
export const DYES = [0xecd6a4, 0xd69a90, 0xc4ccb8, 0xe0bc78, 0x8ca4b8, 0xa890b4];

/** A colour with wood dust on it, `k` of the way to being only that: close by the boards painted between the bobbins must not be purple too. */
export const dusty = (c: number, k: number) => [16, 8, 0].reduce((s, b) => (s << 8) | Math.round(((c >> b) & 255) * (1 - k) + ((0xe0c4a0 >> b) & 255) * k), 0);
/** While `build` runs, every upright quad of painted bobbins falls apart into bays of four, `high` metres tall, and each gets the colour of what is kept there. */
export function panels(m: Mason, high: number, build: () => void, dust = 0) {
  const quad = m.quad.bind(m);
  m.quad = (a, b, c, d, coat, uv) => {
    if (coat.tex !== 'spools' || uv) return quad(a, b, c, d, coat, uv);
    const wide = Math.hypot(b[0] - a[0], b[2] - a[2]),
      tall = d[1] - a[1],
      cols = Math.max(1, Math.round(wide / 4)),
      rows = Math.max(1, Math.round(tall / high)),
      at = (u: number, v: number): P => [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * u + (d[i] - a[i]) * v) as P;
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols; i++) {
        const [u0, u1, v0, v1] = [i / cols, (i + 1) / cols, (j * high) / tall, j === rows - 1 ? 1 : ((j + 1) * high) / tall],
          w = m.world(...at((u0 + u1) / 2, (v0 + v1) / 2)),
          n = Math.max(1, Math.round(high / 2.1)) / 2,
          s = (i + j) % 2 ? 0.5 : 0;
        // The boards painted on it lie where the boards of the rack are.
        quad(at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1), { ...coat, tint: dusty(kept(w.x, w.y, w.z), dust) }, [[s, 0], [s + 1, 0], [s + 1, n], [s, n]]);
      }
  };
  build();
  m.quad = quad;
}

/** A rack of `rows` shelves, `each` metres apart; its uprights end just over the top shelf. Returns the height one stands at on top. */
export function stack(m: Mason, x: number, y: number, z: number, w: number, rows: number, o: NonNullable<Parameters<typeof rack>[6]> = {}) {
  const sh = o.shelf ?? 3.2;
  panels(m, sh, () => rack(m, x, y, z, w, rows * sh + 0.3, { flat: true, free: offPosts, ...o, shelf: sh }));
  return y + rows * sh + 0.12;
}
/** A closed press: boards all round with shelves painted on them, so there is nothing to climb, and a floor on top at y + h. */
export function press(m: Mason, x: number, y: number, z: number, w: number, h: number, d: number, o: { open?: string } = {}) {
  panels(m, 4.2, () => m.box(x, y, z, w, h - 0.2, d, { tex: 'spools', tint: 0xffffff, solid: 'wood', cell: 4, glow: 0.12 }, 'tb'), 0.4);
  ledge(m, x, y + h - 0.2, z, w + 0.4, 0.2, d + 0.4, wood, { top: boards, open: o.open });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) m.box(x + (sx * (w - 0.2)) / 2, y, z + (sz * (d - 0.2)) / 2, 0.36, h - 0.2, 0.36, post, 'tb');
}

type Side = 'n' | 's' | 'e' | 'w';
/** Along a wall, in its own flat space: left to right as seen from inside. `a` and `b` are x or z of the room. */
const across = (side: Side, a: number, b: number): [number, number] => (side === 'n' || side === 'e' ? [a, b] : [-b, -a]);
function onWall(m: Mason, r: ShapeKit, side: Side, build: () => void) {
  const deep = (side === 'n' || side === 's' ? r.d : r.w) / 2 - THICK,
    yaw = { n: 0, s: Math.PI, e: -Math.PI / 2, w: Math.PI / 2 }[side];
  m.at(Math.sin(yaw) * -deep, 0, Math.cos(yaw) * -deep, yaw, build);
}
/** A piece of a wall with whatever doors are in it, for a wall that isn't the same all the way along: from `a` to `b` (x or z), `y0` to `y1`. */
export function panel(m: Mason, r: ShapeKit, side: Side, a: number, b: number, y0: number, y1: number, coat: Coat) {
  const [u0, u1] = across(side, a, b);
  onWall(m, r, side, () => {
    const holes = Object.values(r.doors)
        .filter((d) => d.face === side && d.at[1] < y1 && d.at[1] + d.high > y0)
        .map((d) => {
          const u = { n: d.at[0], s: -d.at[0], e: d.at[2], w: -d.at[2] }[side];
          return { x0: u - d.wide / 2, x1: u + d.wide / 2, y0: d.at[1], y1: d.at[1] + d.high };
        })
        .filter((q) => q.x1 > u0 && q.x0 < u1)
        .sort((p, q) => p.x0 - q.x0),
      put = (x0: number, x1: number, lo: number, hi: number, c = coat) => x1 - x0 > 1e-3 && hi - lo > 1e-3 && m.quad([x0, lo, 0], [x1, lo, 0], [x1, hi, 0], [x0, hi, 0], c);
    let x = u0;
    for (const q of holes) {
      put(x, q.x0, y0, y1);
      put(q.x0, q.x1, y0, q.y0);
      put(q.x0, q.x1, q.y1, y1);
      const s = q.y0 + 0.012,
        t = -THICK;
      m.quad([q.x0, q.y0, 0], [q.x0, q.y0, t], [q.x0, q.y1, t], [q.x0, q.y1, 0], boards);
      m.quad([q.x1, q.y0, t], [q.x1, q.y0, 0], [q.x1, q.y1, 0], [q.x1, q.y1, t], boards);
      m.quad([q.x0, q.y1, t], [q.x1, q.y1, t], [q.x1, q.y1, 0], [q.x0, q.y1, 0], boards);
      m.quad([q.x0, s, 0], [q.x1, s, 0], [q.x1, s, t], [q.x0, s, t], { ...boards, foot: 0 });
      m.quad([q.x0, q.y0, 0], [q.x1, q.y0, 0], [q.x1, s, 0], [q.x0, s, 0], { ...boards, foot: 0 });
      x = q.x1;
    }
    put(x, u1, y0, y1);
  });
}
/**
 * Where the boards have gone and the afternoon comes in: a frame round nothing from `a` to `b` and `y0` to `y1`, posts on the grid between, and
 * the few planks nobody got round to; `posts: false` where the beam over it is to span it alone, for a view. The room has to say `r.outlook()` and `r.daylight()`.
 */
export function bay(m: Mason, r: ShapeKit, side: Side, a: number, b: number, y0: number, y1: number, o: { planks?: number; rail?: number; posts?: false } = {}) {
  const [u0, u1] = across(side, a, b),
    c = chance(m, a, y0, b, 7),
    frame = { ...post, cell: 6 },
    grid = lines(r, side === 'n' || side === 's' ? 0 : 2, 0.2).map((q) => (side === 'n' || side === 'e' ? q : -q));
  onWall(m, r, side, () => {
    const mid = (u0 + u1) / 2,
      long = u1 - u0;
    m.box(mid, y0 - 0.5, -THICK / 2, long + 0.5, 0.5, THICK - 0.04, frame);
    m.box(mid, y1, -THICK / 2, long + 0.5, 0.6, THICK - 0.04, frame);
    for (const u of [u0, ...grid.filter((q) => o.posts !== false && q > u0 + 1.5 && q < u1 - 1.5), u1]) m.box(u, y0, -THICK / 2, 0.5, y1 - y0, THICK - 0.08, frame, 'tb');
    for (const h of o.rail ? [o.rail] : []) m.box(mid, h, -THICK / 2 + 0.02, long, 0.3, 0.3, frame);
    for (let i = 0; i < (o.planks ?? 0); i++) {
      const u = u0 + 0.8 + ((i + 0.2 + c() * 0.6) * (long - 1.6)) / o.planks!,
        h = (y1 - y0) * (0.2 + c() * 0.6),
        up = c() < 0.7;
      m.box(u, up ? y1 - h : y0, -0.09 - (i % 5) * 0.09, 0.7 + c() * 0.5, h, 0.07, { ...walling, cell: 3 }, up ? 't' : 'b');
    }
  });
}
/** A whole wall with one such opening in it. */
export function gapped(m: Mason, r: ShapeKit, side: Side, coat: Coat, a: number, b: number, y0: number, y1: number, o: { planks?: number; rail?: number; posts?: false; sun?: false | readonly [number, number] } = {}) {
  const half = (side === 'n' || side === 's' ? r.w : r.d) / 2,
    roof = y1 > r.h - 1;
  if (a > -half + 1) panel(m, r, side, -half, a, 0, r.h, coat);
  if (b < half - 1) panel(m, r, side, b, half, 0, r.h, coat);
  const from = Math.max(a, -half),
    to = Math.min(b, half);
  panel(m, r, side, from, to, 0, y0 - 0.3, coat);
  if (!roof) panel(m, r, side, from, to, y1 + 0.3, r.h, coat);
  bay(m, r, side, Math.max(a, 0.85 - half), Math.min(b, half - 0.85), y0, roof ? r.h - 0.8 : y1, o);
  // The sun is in the south-west: by these two sides it comes in, and stands in the dust. `sun`: only from here to there; not in front of a view, where it would be a curtain.
  if (side === 'n' || side === 'e' || o.sun === false) return;
  const [u0, u1] = across(side, ...(o.sun ?? ([from, to] as const))),
    n = Math.max(1, Math.round((u1 - u0) / 13));
  onWall(m, r, side, () => {
    for (let i = 0; i < n; i++) r.mark('shine', u0 + ((i + 0.5) * (u1 - u0)) / n, y0 + (Math.min(y1, r.h - 1) - y0) * (0.45 + 0.35 * ((i * 0.618) % 1)), 0.3);
  });
}
/** A wall that is the front of a rack too deep to see into: panels in its threads' colours, framed on the grid. Nothing to climb by. */
export function racked(m: Mason, r: ShapeKit, side: Side, a: number, b: number, y0: number, y1: number, high = 4) {
  const [u0, u1] = across(side, a, b),
    n = Math.max(1, Math.round((u1 - u0) / 12)),
    rows = Math.max(1, Math.round((y1 - y0) / high)),
    tall = rows * high,
    frame = deco({ ...post, cell: 6, foot: 0 });
  onWall(m, r, side, () => {
    panels(m, high, () => m.quad([u0, y0, 0.05], [u1, y0, 0.05], [u1, y0 + tall, 0.05], [u0, y0 + tall, 0.05], { tex: 'spools', solid: false, cell: 4, glow: 0.2 }));
    for (let i = 0; i <= n; i++) m.box(u0 + ((u1 - u0) * i) / n, y0, 0.09, 0.36, tall + 0.1, 0.44, frame, 'nb');
    for (let j = 0; j <= rows; j++) m.box((u0 + u1) / 2, y0 + j * high - 0.09, 0.16, u1 - u0, 0.16, 0.36, frame, 'new');
  });
}
/**
 * Boards that have shrunk, with the day in the cracks: `n` bright lines on a wall between `a` and `b` and `y0` and `y1`, and the little light that
 * gets in by them. Where a room is shut, this is how one knows there is an outside.
 */
export function cracks(m: Mason, r: ShapeKit, side: Side, a: number, b: number, y0: number, y1: number, n: number, o: { power?: number } = {}) {
  const [u0, u1] = across(side, a, b),
    c = chance(m, a, y0, b, 11);
  onWall(m, r, side, () => {
    for (let i = 0; i < n; i++) {
      const u = u0 + ((i + 0.15 + c() * 0.7) * (u1 - u0)) / n,
        h = 2.5 + c() * 5,
        y = y0 + c() * Math.max(0, y1 - y0 - h),
        w = 0.025 + c() ** 2 * 0.06,
        lean = (c() - 0.5) * 0.06;
      m.quad([u - w, y, 0.03], [u + w * 0.4, y, 0.03], [u + w + lean, y + h, 0.03], [u + lean, y + h, 0.03], { tint: hue.day, glow: 1, solid: false, cell: 99 });
    }
    const k = Math.ceil(n / 4);
    for (let i = 0; i < k; i++) {
      const u = u0 + ((i + 0.5) * (u1 - u0)) / k,
        y = y0 + (y1 - y0) * (0.3 + c() * 0.4);
      m.lamp(u, y, 1.6, hue.day, 13, o.power ?? 0.8);
      if (side === 's' || side === 'w') r.mark('chink', u, y + 2, 0.2);
    }
  });
}
/**
 * Every board of this room from here on has stood in the same afternoon for eleven generations: `k` of its brown is gone on the sides that
 * face the sun, half as much on the others. Call it first. The rooms that are shut keep their brown, and that is how one tells them apart.
 */
export function bleached(m: Mason, k = 0.6) {
  const pale = [1, 0.86, 0.6],
    known = new Map<string, number>(),
    old = new Set(['roving', 'beech', 'plank']),
    fade = (coat: Coat, much: number): Coat => {
      if (!old.has(coat.tex ?? '') || coat.glow) return coat;
      const tint = coat.tint ?? 0xffffff,
        key = tint + '/' + much;
      let to = known.get(key);
      if (to === undefined) {
        // Painted wood stays painted: only what is brown goes pale.
        const [r, g, b] = [tint >> 16, (tint >> 8) & 255, tint & 255],
          // What was dark to begin with keeps it: black oak, and a floor under eleven generations of boots.
          dark = Math.min(1, Math.max(0, ((r * 0.3 + g * 0.59 + b * 0.11) / 255 - 0.52) / 0.12)),
          brown = Math.min(1, Math.max(0, 1 - (r - g - 40) / 40)) * much * dark,
          mix = (v: number, p: number) => Math.round(v + (p * 255 - v) * brown);
        known.set(key, (to = (mix(r, pale[0]) << 16) | (mix(g, pale[1]) << 8) | mix(b, pale[2])));
      }
      return { ...coat, tint: to };
    },
    quad = m.quad.bind(m),
    geo = m.geo.bind(m);
  m.quad = (a, b, c, d, coat, uv, soft) => {
    const [p, q, s] = [m.world(...a), m.world(...b), m.world(...d)],
      n = q.sub(p).cross(s.sub(p));
    quad(a, b, c, d, fade(coat, n.x * -0.62 + n.y * 0.42 + n.z * 0.66 > 0.05 * n.length() ? k : k / 2), uv, soft);
  };
  m.geo = (g, at, coat) => geo(g, at, fade(coat, k * 0.75));
}

/** Three wooden letters on a purple board, over the pay hatch, for either side of it. `y` is its lower edge, `z` the wall. */
export function payBoard(m: Mason, x: number, y: number, z: number, yaw = 0) {
  const cream = deco({ ...wood, foot: 0, tint: 0xffecc4, glow: 0.3 }),
    letters: [number, number, number, number][][] = [
      [[0, 0, 0, 1], [0, 1, 0.42, 0.92], [0.42, 0.92, 0.42, 0.55], [0.42, 0.55, 0, 0.46]],
      [[0, 0, 0.3, 1], [0.3, 1, 0.6, 0], [0.12, 0.36, 0.48, 0.36]],
      [[0, 1, 0.28, 0.48], [0.56, 1, 0.28, 0.48], [0.28, 0.48, 0.28, 0]],
    ];
  m.at(x, y, z, yaw, () => {
    m.box(0, 0, 0.07, 2.7, 0.94, 0.14, deco({ ...wood, foot: 0, tint: 0x8a5cb8, glow: 0.06 }), 'ntb');
    for (const v of [0, 0.86]) m.box(0, v, 0.11, 2.78, 0.08, 0.2, deco({ ...wood, foot: 0, tint: 0xd0a070 }), 'n');
    letters.forEach((l, i) => {
      l.forEach(([a, b, c, d], k) => beam(m, [-0.98 + i * 0.72 + a, 0.2 + b * 0.54, 0.17 + k * 0.014], [-0.98 + i * 0.72 + c, 0.2 + d * 0.54, 0.17 + k * 0.014], 0.12, 0.08, cream));
    });
  });
}
