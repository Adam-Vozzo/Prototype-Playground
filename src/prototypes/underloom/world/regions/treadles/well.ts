/**
 * The Windlass: a well with a town square at the bottom, and the lake kept in it by a plug on a red rope. Daylight comes in at the very top, through one
 * round eye, and gets as far as the water. Under that it is lamps: the square's, with somebody home in every house.
 */
import type { ShapeKit } from '../../types';
import { bench, festoon } from './town';
import { b, beam, brick, c, dark, deck, deco, iron, k, light, oak, piers, setts, slabs, stone, tube, turned, type Coat, type Mason, type P } from './bed';

const W = Math.PI / 2;
/** Where the water stops, from the top. Each is a metre under a landing; at the last the floor is dry. */
export const STOPS = [25, 18.5, 12, 5.5, 0];
/** The colour of the water in here: bottle green, with the day still in it. */
export const GREEN = 0x1d4a34;
/** The one loud thing: the rope the lake hangs on. */
const RED = 0xf04a30,
  /** Where the square ends and the well stands on it, and where its brick begins, and its dome. */
  RIM = 11,
  TIDE = 26.4,
  DOME = 40,
  HALF = 13.42,
  /** Its axle, so that who comes in at the door sees the whole of it over the water. */
  AXLE = 33,
  Z = -4;

/** A round corner: the middle of it, how round, and the quarter it fills, clockwise from north. Left to right as one looks at it from inside. */
type Corner = [x: number, z: number, r: number, from: number, y0: number, y1: number];
const CORNERS: Corner[] = [
  [HALF - 6, 6 - HALF, 6, 0, RIM, DOME],
  [HALF - 6, HALF - 6, 6, 1, RIM, DOME],
  // Under the top landing. Over it is the way in, and that is square.
  [5 - HALF, HALF - 5, 5, 2, RIM, 25.2],
  [4 - HALF, 4 - HALF, 4, 3, RIM, DOME],
];
const arc = ([x, z, r, q]: Corner, i: number, n: number, y: number, off = 0): P => {
  const a = (q + i / n) * W;
  return [x + Math.sin(a) * (r - off), y, z - Math.cos(a) * (r - off)];
};

function round(m: Mason, low: Coat, high: Coat) {
  const n = 4;
  for (const q of CORNERS) {
    const [, , , , y0, y1] = q;
    // Staves, where round meets straight.
    for (const i of [0, n]) for (const [a, e] of [[y0 + 0.3, Math.min(y1, 25)], [27, y1]]) if (e > a) {
      const p = arc(q, i, n, a, 0.05);
      m.box(p[0], a, p[2], 0.7, e - a, 0.7, { ...stone, tint: a > 26 ? 0x7c8a78 : 0xa0b4a0, solid: false, cell: 4 }, 'tb');
    }
    for (let i = 0; i < n; i++)
      for (const [a, e, coat] of [[y0, Math.min(y1, TIDE), low], [TIDE, y1, high]] as [number, number, Coat][])
        if (e > a) m.quad(arc(q, i, n, a), arc(q, i + 1, n, a), arc(q, i + 1, n, e), arc(q, i, n, e), coat);
    // What it stands on: the corner of the square's own ceiling.
    const [cx, cz] = [Math.sign(q[0]) * HALF, Math.sign(q[1]) * HALF];
    m.poly([[cx, y0 - 0.1, cz], ...Array.from({ length: n + 1 }, (_, i) => arc(q, n - i, n, y0 - 0.1))], slabs);
    tube(m, Array.from({ length: n + 1 }, (_, i) => arc(q, i, n, y0 + 0.3, 0.1)), 0.42, deco({ ...stone, cell: 99 }), { n: 5, caps: false });
  }
}
/** All the way round the well at one height, corners and all. */
function band(m: Mason, y: number, h: number, coat: Coat) {
  const inset = h < 0.4 ? 0.055 : 0.2,
    at = (q: Corner, i: number) => arc(q, i, 4, y, inset),
    pts: P[] = [];
  for (const q of CORNERS) if (y < q[4] || y > q[5]) pts.push([Math.sign(q[0]) * (HALF - inset), y, Math.sign(q[1]) * (HALF - inset)]);
    else for (let i = 0; i <= 4; i++) pts.push(at(q, i));
  pts.forEach((a, i) => {
    const e = pts[(i + 1) % pts.length];
    // Not across the door one comes in by.
    if (y > 26 && a[2] > HALF - 0.3 && e[2] > HALF - 0.3) return;
    m.quad(a, e, [e[0], y + h, e[2]], [a[0], y + h, a[2]], coat);
    if (h < 0.4) return;
    // The one that hides where two walls meet goes back to them, above and below, or one sees out behind it.
    const out = (p: P, up: number): P => [p[0] * 1.03, up, p[2] * 1.03];
    m.quad(out(a, y), out(e, y), e, a, coat);
    m.quad([a[0], y + h, a[2]], [e[0], y + h, e[2]], out(e, y + h), out(a, y + h), coat);
  });
}
/** Brick going in from the walls to one round eye, and the day standing in it. */
function dome(m: Mason, r: ShapeKit) {
  const n = 24,
    R = 5.4,
    TOP = 48,
    square = (i: number): P => {
      const a = (i / n) * Math.PI * 2,
        [s, q] = [Math.sin(a), -Math.cos(a)],
        f = HALF / Math.max(Math.abs(s), Math.abs(q));
      return [s * f, DOME, q * f];
    },
    ring = (i: number, y: number, u: number): P => {
      const [x, , z] = square(i),
        a = (i / n) * Math.PI * 2;
      return [x + (Math.sin(a) * R - x) * u, y, z + (-Math.cos(a) * R - z) * u];
    };
  const rows: [number, number, number][] = [[DOME, 0, 0x7e8a74], [DOME + 4.4, 0.36, 0x929e86], [TOP - 1, 0.8, 0xacb89c], [TOP, 1, 0xc8d4b8]];
  for (let j = 1; j < rows.length; j++)
    for (let i = 0; i < n; i++) m.quad(ring(i, rows[j - 1][0], rows[j - 1][1]), ring(i + 1, rows[j - 1][0], rows[j - 1][1]), ring(i + 1, rows[j][0], rows[j][1]), ring(i, rows[j][0], rows[j][1]), { ...brick, tint: rows[j][2], solid: false });
  for (let i = 0; i < n; i++) m.quad(ring(i, TOP, 1), ring(i + 1, TOP, 1), ring(i + 1, 55, 1), ring(i, 55, 1), { ...brick, tint: 0xd8e4c8, glow: 0.25, solid: false });
  m.poly(Array.from({ length: n }, (_, i) => ring(i, 54.9, 1)), { tint: 0xdcf2dc, glow: 1, solid: false, cell: 99 });
  tube(m, Array.from({ length: n + 1 }, (_, i) => ring(i % n, TOP, 0.98)), 0.34, deco({ ...stone, cell: 99 }), { n: 5, caps: false });
  r.ceiling({ ...oak, tint: 0x7c867c, cell: 12 });
  m.lamp(0, 51, 0, 0xdaf4dc, 30, 3);
  m.lamp(0, 41, 0, 0xcfeed4, 26, 2.4);
  m.lamp(1, 29, 1, 0xb4dcc0, 19, 1.8);
  r.mist(0, 22, 0, 9, 28, 9, 0xb8d8bc, 0.012);
}
/** As thick as a house and as old. What it winds is the one red thing in here, and it goes down through everything. */
function windlass(m: Mason) {
  const wood: Coat = { ...oak, tint: 0xa8ac98, cell: 4 },
    R = 3,
    [rx, rz] = [-4, Z + R + 0.25];
  c.tilted(m, 0, AXLE, Z, 0, 0, W, () => turned(m, 0, -7, 0, [[0, 0.8], [0, 4.5], [0.6, 4.5], [0.7, R], [13.3, R], [13.4, 4.5], [14, 4.5], [14, 0.8]], 16, wood));
  tube(m, [[-HALF, AXLE, Z], [HALF, AXLE, Z]], 0.6, iron, { n: 8 });
  // Pins round both rims, for somebody with arms.
  for (const s of [-1, 1]) for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    m.bar([s * 7.02, AXLE + Math.cos(a) * 4, Z + Math.sin(a) * 4], [s * 8, AXLE + Math.cos(a) * 4, Z + Math.sin(a) * 4], 0.16, deco({ ...iron, cell: 99 }), 5);
  }
  const brass = deco({ ...iron, tint: 0xeeb15c, glow: 0.39 });
  for (const s of [-1, 1]) {
    m.bar([s * 6.94, AXLE, Z], [s * 7.53, AXLE, Z], 1.29, brass, 14);
    for (const u of [8.82, 10.38]) m.bar([s * (u - 0.16), AXLE, Z], [s * (u + 0.16), AXLE, Z], 1.02, brass, 12);
  }
  m.lamp(-4, 30.6, 3.2, 0xeab560, 19, 4.2);
  m.lamp(4.2, 36.8, -0.6, 0x9cdabc, 15, 3);
  // What carries it: two timbers from wall to wall, bent by it.
  for (const s of [-1, 1]) {
    const sag = (z: number) => AXLE - 1.9 - Math.cos((z / HALF) * W) * 0.9;
    for (const [a, e] of [[-HALF, Z], [Z, 1.6], [1.6, 7], [7, HALF]]) beam(m, [s * 9.6, sag(a), a], [s * 9.6, sag(e), e], 0.9, 1.1, { ...wood, solid: 'wood' });
    m.box(s * 9.6, AXLE - 2.6, Z, 1.3, 3.2, 1.8, wood);
    for (const e of [-1, 1]) beam(m, [s * 9.6, sag(0), Z + e * 3.6], [s * 9.6, AXLE + 0.4, Z + e * 0.9], 0.6, 0.6, wood);
  }
  // One fall off the drum, tangent to its first turn. The other
  // end goes into the wood, the lower eye round the plug's staple.
  const rope = deco({ tex: 'twist', tint: RED, glow: 0.38, cell: 99 });
  const line: P[] = [[rx, 3.3, rz], [rx, 11, rz], [rx, 22, rz]];
  for (let j = 0; j <= 144; j++) {
    const a = j * Math.PI / 8, d = R + 0.28 - Math.max(0, j - 141) * 0.23;
    line.push([rx + j * 0.043, AXLE + Math.sin(a) * d, Z + Math.cos(a) * d]);
  }
  tube(m, line, 0.32, rope, { n: 6 });
  tube(m, [[rx, 3.64, rz], [rx, 3.21, rz + 0.29], [rx, 2.64, rz + 0.32], [rx, 2.32, rz], [rx, 2.64, rz - 0.32], [rx, 3.21, rz - 0.29], [rx, 3.64, rz]], 0.19, rope, { n: 6, caps: false });
  turned(m, rx, 3.4, rz, [[0, 0.41], [0.34, 0.36]], 10, deco({ ...iron, tint: 0xeab475, glow: 0.35 }));
  // A collar on it wherever the water stops.
  for (const y of STOPS.slice(0, 4)) turned(m, rx, y - 0.3, rz, [[0, 0.36], [0.06, 0.56], [0.5, 0.56], [0.56, 0.36]], 8, deco({ tint: 0xf4e8cc, glow: 0.2, cell: 99 }));
  // And what is on the end of it. It is a plug.
  // The setts give way to the cut stones of the drain. Water stays
  // behind its outer lip when the last of the square is dry.
  const rim = (i: number, d: number, h: number): P => [rx + d * Math.sin(i * Math.PI / 16), h, rz + d * Math.cos(i * Math.PI / 16)];
  for (let i = 0; i < 32; i++) {
    const outer = i % 4 ? 4.92 : 5.12, end = i + 0.966,
      flag = deco({ ...slabs, tint: [0xb4bc9e, 0x92a290, 0x798c82, 0xa8ac9c, 0x778481][i % 5] });
    m.quad(rim(i, 3.25, 0.05), rim(i, outer, 0.012), rim(end, outer, 0.012), rim(end, 3.25, 0.05), flag);
    m.quad(rim(i, 3.46, 0.052), rim(i, 3.91, 0.052), rim(i + 1, 3.91, 0.052), rim(i + 1, 3.46, 0.052), deco({ ...iron, tint: 0x516954 }));
    for (const a of [i, i + 0.5]) {
      m.quad(rim(a, 3.5, 0.066), rim(a, 3.87, 0.066), rim(a + 0.32, 3.87, 0.066), rim(a + 0.32, 3.5, 0.066), deco({ tint: 0x0b231e }));
    }
    if (!(i % 4)) turned(m, ...rim(i + 0.48, 4.36, 0.027), [[0, 0.14], [0.06, 0.1]], 8, brass);
  }
  m.lamp(rx - 0.8, 3.9, rz + 0.8, 0xffcc7a, 8, 3.6);
  turned(m, rx, 0, rz, [[0, 3.3], [0.22, 3.3], [0.3, 2.9], [0.06, 2.7]], 16, { ...stone, cell: 99 });
  turned(m, rx, 0.04, rz, [[0, 2.5], [0.24, 2.5], [0.5, 1.7], [1.3, 1.5], [1.5, 0.6]], 14, { ...iron, tint: 0x8c948c, cell: 99 });
  tube(m, Array.from({ length: 11 }, (_, i): P => [rx + Math.sin((i / 10) * 6.283) * 0.6, 2 - Math.cos((i / 10) * 6.283) * 0.6, rz]), 0.13, deco({ ...iron, tint: 0xd0b070, cell: 99 }), { n: 5, caps: false });
}

/*
 * 28 x 56 x 28. In at the south, y 26; out at the bottom, west. The water itself is in `live`: it stops a metre under each landing and at the floor.
 * There is a wheel at every one of them, so that nobody is ever left where the water isn't.
 */
export function well(m: Mason, r: ShapeKit) {
  const low: Coat = { ...k.tile, tint: 0xb4ccb4, foot: 0, cell: 4 },
    high: Coat = { ...brick, tint: 0x7e8a74, cell: 4 };
  r.floor(setts);
  for (const s of 'nsew' as Iterable<'n' | 's' | 'e' | 'w'>) {
    r.wall(s, dark, { to: RIM, reveal: slabs });
    // Laid by hand where there is no door in it, so that straight and round take the light alike.
    if (s === 's') r.wall(s, low, { from: RIM, to: TIDE, reveal: slabs });
    else m.at(0, 0, 0, { n: 0, e: -W, w: W }[s], () => m.quad([-HALF, RIM, -HALF], [HALF, RIM, -HALF], [HALF, TIDE + 0.3, -HALF], [-HALF, TIDE + 0.3, -HALF], low));
    r.wall(s, high, { from: TIDE, to: DOME + 0.4, reveal: slabs });
  }
  round(m, low, high);
  piers(m, r, 'nsew', { to: RIM - 0.6 });
  for (const [x, z, w, d] of [[0, 13.2, 26.8, 0.5], [0, -13.2, 26.8, 0.5], [13.2, 0, 0.5, 26], [-13.2, 0, 0.5, 26]]) m.box(x, RIM - 0.62, z, w, 0.9, d, { ...stone, solid: false }, '');
  dome(m, r);
  windlass(m);
  r.mark('well-eye', 0, 51, 0);
  // Where the lake stands at each wheel: a pale line all the way round.
  for (const y of STOPS.slice(0, 4)) band(m, y - 0.2, 0.36, deco({ tint: 0x93ad93, glow: 0.08, cell: 6 }));
  band(m, TIDE - 0.2, 0.5, deco({ ...stone, cell: 6 }));

  const land = (x0: number, z0: number, x1: number, z1: number, y: number, open: string) => {
    deck(m, x0, z0, x1, z1, y, 0.8, stone, open);
  };
  land(-13.4, 8.4, -1, 13.4, 26, 'sw');
  land(8.4, -3, 13.4, 9, 19.5, 'e');
  land(-3, -13.4, 9, -8.4, 13, 'n');
  land(-13.4, -5.6, -8.4, 3.4, 6.5, 'w');
  for (const x of [-9, -3]) b.corbel(m, x, 25.2, 13.38, 3, 1, stone, { yaw: Math.PI });
  for (const z of [-0.4, 6]) b.corbel(m, 13.38, 18.7, z, 3, 1, stone, { yaw: -W });
  for (const x of [0, 6]) b.corbel(m, x, 12.2, -13.38, 3, 1, stone);
  for (const z of [-4, 2]) b.corbel(m, -13.38, 5.7, z, 3, 1, stone, { yaw: W });
  // At every stop, the red handwheel closes a pipe that goes back
  // into the wall. The lit level glass is visible across the water.
  const valve = (x: number, y: number, z: number, yaw: number) => {
    r.mark('wheel', x, y, z, yaw);
    const brass = deco({ ...iron, tint: 0xefaf59, glow: 0.38 });
    const bronze = deco({ ...iron, tint: 0xad7752, glow: 0.25 });
    m.at(x, y, z, yaw, () => {
      tube(m, [[0, 0.49, 0], [0, 0.49, -0.84], [0, 0.7, -1.14], [0, 1.09, -1.2], [0, 3.26, -1.2], [0, 3.62, -1.34], [0, 3.74, -1.55], [0, 3.74, -2.16]], 0.205, bronze, { n: 8, caps: false });
      turned(m, 0, 0.22, 0, [[0, 0.32], [0.16, 0.32], [0.48, 0.21], [0.61, 0.23], [0.68, 0.17]], 10, bronze);
      turned(m, 0, 1.73, -1, [[0, 0.114], [1.24, 0.114]], 8, deco({ tint: 0xffdd8a, glow: 1 }));
      for (const h of [1.61, 2.94]) turned(m, 0, h, -1.14, [[0, 0.326], [0.15, 0.326]], 8, brass);
      for (let j = 1; j < 5; j++) m.box(0, 1.72 + 0.24 * j, -0.92, 0.2, 0.047, 0.12, bronze);
    });
    const p: P = [x - Math.sin(yaw) * 0.71, y + 2.26, z - Math.cos(yaw) * 0.71];
    m.lamp(...p, k.hue.lamp, 8, 2.55);
    r.halo(...p, k.hue.lamp, 2.2, 0.5);
  };
  valve(-3, 26, 11.6, Math.PI);
  valve(11.8, 19.5, 6.6, -W);
  valve(6.4, 13, -11.8, 0);
  valve(-11.8, 6.5, -3.6, W);
  valve(-11.6, 0, -1.2, W);
  light(m, r, -12.4, 26, 9.4, 3, { reach: 16, power: 2.4 });
  light(m, r, 12.4, 19.5, -1.8, 3, { reach: 14, power: 2.4 });
  light(m, r, -1.8, 13, -12.4, 3, { reach: 14, power: 2.4 });
  light(m, r, -12.4, 6.5, 2.2, 3, { reach: 12, power: 2.4 });
  c.lamp(m, r, -13.3, 3.8, -1.2, { kind: 'wall', yaw: W, color: k.hue.lamp, size: 1.5, reach: 13, power: 3 });

  // The two shutters are flood doors. Their lintels bear on the
  // same deep rebates, even when the lake covers both of them.
  for (const { face, at, wide, high } of Object.values(r.doors)) {
    if (face !== 'w') continue;
    const z = at[2], jamb = deco({ ...stone, tint: 0xb0b6a1 });
    for (const side of [-1, 1]) {
      const q = z + side * (wide / 2 + 0.269);
      m.box(-13.32, 0, q, 0.36, high + 0.05, 0.38, jamb, 'wb');
      for (const y of [0.09, high - 0.33]) m.box(-13.29, y, q, 0.46, 0.21, 0.46, deco(iron));
    }
    m.box(-13.3, high + 0.05, z, 0.53, 0.47, wide + 1.12, jamb, 'w');
    c.lamp(m, r, -13.38, high + 1.21, z, { kind: 'wall', yaw: W, color: k.hue.lamp, size: 1.4, reach: 8, power: 2.1 });
  }

  // The bottom of it is a square, and nobody has seen it with the water out. They are all in.
  const paint = [0xe8d8b0, 0xc0d8c4, 0xe0bc98, 0xd8dcc4, 0xc8ccd8, 0xecd0a4];
  for (const [i, [x, z, w, h, yaw]] of [[7.4, -12, 5.8, 9, 0], [1.4, -12, 5.4, 8, 0], [12, -5.4, 5.6, 9.4, -W], [12, 1, 5.2, 8.4, -W], [7.6, 12, 6, 9.6, Math.PI], [1.4, 12, 5.4, 8.6, Math.PI]].entries())
    k.house(m, r, x, 0, z, w, h, { yaw, deep: 1.5, lit: 0.72, bright: 1.7, coat: { tex: 'quaystone', uv: 1.8, tint: paint[i], solid: 'stone', foot: 0.2, cell: 4 } });
  light(m, r, 6.6, 0, -2.6, 4.6, { reach: 15, power: 2.8 });
  festoon(m, r, [11.6, 7.4, -5.4], [-13.46, 8.6, 8], 8, { sag: 1.4, lamps: 2 });
  festoon(m, r, [7.4, 7.6, 11.6], [1.4, 7.2, -11.6], 7, { sag: 1.2, lamps: 1 });
  bench(m, 8.4, 0, -2.6, W);
  k.boat(m, 4.4, 0.45, 8.8, 3.8, { yaw: 1.4, roll: 0.36, tint: 0xb8a078 });

  r.mark('eel', 1, 3, 4);
  r.mark('nib', -7, 26, 10.4);
  r.mark('nib', 11, 19.5, 2);
  r.mark('spill', 2, 26, 12);
  r.mark('bubbles', 6, 0.2, 2.4, 5);
}
