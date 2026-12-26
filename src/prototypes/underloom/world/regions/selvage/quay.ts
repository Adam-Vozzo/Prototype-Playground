/**
 * The goods quay: what is behind the lace gate. A fan of boards from the bow's west edge round to the goods hoist, the bank along its outer
 * side, the goods wheel that everybody sees through the bars from the street, and what one weighs and wheels things about with.
 */
import { CatmullRomCurve3, Matrix4, Vector3 } from 'three';
import type { Coat, P } from '../../../areas/mason';
import { half } from '../../../areas/selvage/hull';
import { oak, tint, trim, type Kit } from '../../../areas/selvage/kit';
import { tube } from '../../kits/line';

type At = [number, number];
const board: Coat = { tex: 'plank', tint: tint.board, solid: 'wood', cell: 2.2 },
  iron: Coat = { tex: 'iron', tint: tint.iron, solid: false, cell: 9 },
  /** A curve from a to c that leans towards b. */
  bend = (a: At, b: At, c: At) => (u: number): At => [0, 1].map((i) => a[i] * (1 - u) ** 2 + 2 * b[i] * u * (1 - u) + c[i] * u * u) as At,
  /** Where the town's box ends: there the boards go on, up to the cage and round it (creel/west.ts). */
  EDGE = -24,
  south = bend([-16.9, -32], [-17.4, -37.6], [EDGE, -35.6]),
  north = bend([-9.2, -41.2], [-13.6, -47.2], [EDGE, -43.8]),
  /** The bank along the outer side: how wide it is, how far round it goes, and how high it is there. Carts go up it from the bow. */
  BANK = 1.7,
  END = 0.72,
  HIGH = 0.8,
  rise = (u: number) => HIGH * Math.min(1, u / 0.27);
/** Between the bank's outer edge and its inner one: a point on the line across the fan. */
const across = (u: number, off: number): At => {
  const [x, z] = north(u),
    [a, b] = south(u),
    len = Math.hypot(a - x, b - z);
  return [x + ((a - x) * off) / len, z + ((b - z) * off) / len];
};

const RED = 0xd0402c,
  /** A finger above the ship's deck. Not under it: the game knows by somebody's feet which room they are in, and the town begins at nought. */
  LEVEL = 0.02;
/** The goods wheel: where its axle is, how wide it is, and the small one over the hoist's door it is roped to. */
export const WHEEL = { x: 0.6, y: 5.3, z: -42.2, r: 3 };
export const FAR = { x: -22.4, y: 5.6, z: -39.7, r: 0.7 };
/** A place on the lower line, 0 at the wheel and 1 at the hoist. What hangs there hangs from here. */
export const line = (u: number): P => [WHEEL.x + (FAR.x - WHEEL.x) * u, WHEEL.y - 0.62 + (FAR.y - 0.1 - WHEEL.y) * u - 1.2 * u * (1 - u), WHEEL.z + (FAR.z - WHEEL.z) * u];

/** A four-sided piece of floor whose boards lie across it, given going round from the inner corner it starts at. */
function plate(k: Kit, a: At, b: At, c: At, d: At, y: [number, number], coat: Coat) {
  const yaw = Math.atan2(-(b[1] - a[1]), b[0] - a[0]),
    [cos, sin] = [Math.cos(yaw), Math.sin(yaw)],
    own = ([x, z]: At, h: number): P => [(x - a[0]) * cos - (z - a[1]) * sin, h, (x - a[0]) * sin + (z - a[1]) * cos];
  k.m.at(a[0], 0, a[1], yaw, () => k.m.quad(own(d, y[0]), own(c, y[1]), own(b, y[1]), own(a, y[0]), coat));
}

export function quay(k: Kit) {
  const { m } = k,
    n = 10;
  // The fan. Every board of it runs from the inside of the bend to the outside, so it is trodden round and not along.
  for (let i = 0; i < n; i++) {
    const [u, v] = [i / n, (i + 1) / n];
    plate(k, south(u), south(v), north(v), north(u), [LEVEL, LEVEL], { ...board, uv: 2.4, cell: 2.8, tint: [0x9a8060, 0x8e7354, 0xa3886a][i % 3] });
    for (const [side, way] of [[south, 1], [north, -1]] as const) {
      const [a, b] = way > 0 ? [side(u), side(v)] : [side(v), side(u)];
      m.quad([b[0], -0.42, b[1]], [a[0], -0.42, a[1]], [a[0], LEVEL, a[1]], [b[0], LEVEL, b[1]], { ...trim, solid: false, cell: 9 });
    }
  }
  bank(k);
  k.rail([[-17.3, 0, -32.2], ...[0.25, 0.5, 0.75, 0.97].map((u): P => [south(u)[0], 0, south(u)[1] - 0.1])], 0.95, 'rope');
  // Where the cage comes through the boards there is no wall and no door, only two posts and what hangs across them: the small wheel, and one word.
  for (const s of [-1, 1]) {
    k.beam([FAR.x, 0, FAR.z + s * 4.1], [FAR.x, 7.1, FAR.z + s * 3.7], 0.42, 0.42, { ...oak, tint: 0x7a5238 });
    k.beam([FAR.x, 5, FAR.z + s * 3.8], [FAR.x, 6.6, FAR.z + s * 2.2], 0.2, 0.2, trim, 'tb');
    k.beam([FAR.x, 6.5, FAR.z + s * 0.3], [FAR.x, FAR.y - 0.2, FAR.z + s * 0.24], 0.16, 0.12, oak);
  }
  k.beam([FAR.x, 6.6, FAR.z - 4.5], [FAR.x, 6.6, FAR.z + 4.5], 0.36, 0.4, { ...oak, tint: 0x7a5238 });
  hoop(k, FAR.x, FAR.y, FAR.z, FAR.r, 10, 0.08, 0xc8553c);
  m.at(FAR.x + 0.16, 0, FAR.z, Math.PI / 2, () => k.fascia(0, 6.42, 'gate', 2.6));
  goods(k);
  frame(k);
  scales(k, 4.75, -36.1);
  m.at(-2.9, 0, -34.7, 0.75, () => cart(k));
  // What came last, and never went on: up by the house, and two on the bank.
  for (const [x, y, z, s, yaw] of [[6.2, 0, -42.6, 1.35, 0.5], [5, 0, -43.7, 1.1, 0.75], [6, 1.08, -42.7, 0.9, 0.2], [-13.6, HIGH, -43.9, 1.05, 0.2]]) k.crate(x, y, z, s, yaw);
  k.sack(4.3, 0, -42.8, 0.8);
  for (const [i, u] of [0.52, 0.575, 0.63].entries()) {
    const [x, z] = across(u, 0.5);
    m.lathe(x, HIGH, z, [[0, 0.24], [0.06, 0.24], [0.1, 0.12], [0.56, 0.12], [0.6, 0.24], [0.66, 0.24]], 8, { tex: 'plank', tint: [0xb0734c, 0x8a9a86, 0xc9ab7a][i], solid: 'wood', cell: 9 });
  }
  // Somebody waited here for the boat as well, in the days when there was one, with their back to the town.
  k.bench(0.1, 0, -45.6, 2.2, Math.PI);
  corner(k, -1);
  corner(k, 1);
}

/** The Creel's own things, on this side of nothing: big spools stood about where they were rolled, and its red thread, that has got as far as the bow. */
function goods(k: Kit) {
  const { m } = k;
  for (const [x, z, s, tint] of [[-20.9, -37, 1, 0xc8553c], [-19.7, -36.6, 0.8, 0xd8a848], [-22.6, -43, 1.15, 0x5f9c84]]) {
    const wood: Coat = { tex: 'plank', tint: 0xb08a5c, solid: 'wood', cell: 9 };
    k.stood(x, 0, z, [[0, 0.62 * s], [0.14 * s, 0.62 * s]], 12, wood);
    m.lathe(x, 0.12 * s, z, [[0, 0.44 * s], [0.5 * s, 0.52 * s], [1 * s, 0.44 * s]], 12, { tex: 'sv-wound', tint, solid: 'cloth', cell: 9 }, false);
    k.stood(x, 1.1 * s, z, [[0, 0.62 * s], [0.14 * s, 0.62 * s]], 12, wood);
  }
  const way: At[] = [[-24, -36.7], [-22.6, -37.7], [-21.2, -38.9], [-19.4, -39.1], [-18, -38.1], [-17.4, -39.2], [-18.6, -40.2], [-17.2, -41], [-14.4, -40], [-11, -38.9], [-7.4, -39.4], [-5, -41.2], [-2.6, -40.8], [-1.9, -41.9], [-1.8, -43]];
  const lie = new CatmullRomCurve3(way.map(([x, z]) => new Vector3(x, LEVEL + 0.045, z))).getPoints(40);
  tube(m, lie.map((p): P => [p.x, p.y, p.z]), 0.05, { tex: 'rope', tint: RED, solid: false, cell: 9 }, { n: 4 });
}

/** A platform the height of a cart along the outer side, up from the bow by a slope one can push something up. */
function bank(k: Kit) {
  const { m } = k,
    n = 9,
    top: Coat = { ...board, tint: 0xb09672, uv: 2, cell: 2.4 },
    face: Coat = { tex: 'plank', tint: 0x6f5a44, solid: 'wood', cell: 9, foot: 0.4 };
  for (let i = 0; i < n; i++) {
    const [u, v] = [(END * i) / n, (END * (i + 1)) / n],
      [a, b, c, d] = [across(u, BANK), across(v, BANK), north(v), north(u)],
      [g, h] = [rise(u), rise(v)];
    plate(k, a, b, c, d, [g, h], top);
    m.quad([b[0], -0.02, b[1]], [a[0], -0.02, a[1]], [a[0], g, a[1]], [b[0], h, b[1]], face);
    m.quad([d[0], -0.42, d[1]], [c[0], -0.42, c[1]], [c[0], h, c[1]], [d[0], g, d[1]], face);
    // A pale lip, worn by what was rolled over it.
    k.beam([a[0], g + 0.01, a[1]], [b[0], h + 0.01, b[1]], 0.16, 0.07, { ...trim, tint: 0xd0bc94 }, 'tb');
  }
  const [a, b] = [across(END, BANK), north(END)];
  m.quad([b[0], -0.02, b[1]], [a[0], -0.02, a[1]], [a[0], HIGH, a[1]], [b[0], HIGH, b[1]], face);
  k.rail([...[0, 0.17, 0.34, 0.51, 0.68, END].map((u): P => [north(u)[0], rise(u), north(u)[1]]), ...[0.86, 0.98].map((u): P => [north(u)[0], 0, north(u)[1] + 0.1])], 0.95);
  // The arm that takes things off the line, and its hook.
  const [x, z] = across(0.4, 0.7);
  k.beam([x, HIGH, z], [x, 4.5, z], 0.24, 0.24, oak);
  k.beam([x, 4.15, z], [x + 0.9, 4.5, z + 2.5], 0.16, 0.2, oak);
  k.beam([x, 2.9, z], [x + 0.55, 4.3, z + 1.55], 0.12, 0.12, trim, 'tb');
  k.lantern(x, 4.2, z + 0.3, { drop: 0.25, radius: 10, power: 1.25 });
  hook(k, [x + 0.86, 4.42, z + 2.4], 1.5);
}

/** A hook on a length of chain, with nothing on it. */
export function hook(k: Kit, [x, y, z]: P, drop: number, s = 1) {
  const c: Coat = { ...iron, tint: 0x4a433c };
  k.m.bar([x, y, z], [x, y - drop, z], 0.03 * s, c, 3);
  tube(k.m, [[0, 0], [0.03, -0.12], [0.15, -0.24], [0.13, -0.42], [-0.04, -0.47], [-0.16, -0.36]].map(([a, b]): P => [x + a * s, y - drop + b * s, z]), 0.04 * s, c, { n: 4 });
}

function hoop(k: Kit, x: number, y: number, z: number, r: number, n: number, w: number, color: number) {
  tube(k.m, Array.from({ length: n + 1 }, (_, i): P => [x + Math.cos((i / n) * 2 * Math.PI) * r, y + Math.sin((i / n) * 2 * Math.PI) * r, z]), w, { tex: 'plank', tint: color, solid: false, cell: 9 }, { n: 4 });
}

/** What the wheel hangs in: two pairs of legs astride the bow, and the line away over the boards. */
function frame(k: Kit) {
  const { m } = k,
    { x, y, z } = WHEEL;
  for (const s of [-1, 1]) {
    for (const t of [-1, 1]) {
      k.beam([x + t * 2.5, 0, z + s * 0.95], [x - t * 0.22, y + 0.75, z + s * 0.62], 0.3, 0.26, { ...oak, tint: 0x7a5238 });
      m.box(x + t * 2.5, 0, z + s * 0.95, 0.6, 0.16, 0.6, { tex: 'slab', tint: tint.pale, solid: 'stone', cell: 9 }, 'b');
    }
    k.beam([x - 2, 1.35, z + s * 0.86], [x + 2, 1.35, z + s * 0.86], 0.14, 0.18, trim);
  }
  for (const t of [-1, 1]) k.beam([x + t * 2, 1.35, z - 0.86], [x + t * 2, 1.35, z + 0.86], 0.14, 0.14, trim, 'tb');
  k.lantern(x + 1.75, 1.3 + 2.2, z + 1.2, { drop: 0.2, radius: 10, power: 1.25 });
  k.beam([x + 0.75, 3.55, z + 0.7], [x + 1.85, 3.52, z + 1.25], 0.07, 0.07);
  const rope: Coat = { tex: 'rope', tint: RED, cell: 9 };
  k.cord([x, y + 0.62, z], [FAR.x, FAR.y + FAR.r, FAR.z], 0.4, 0.045, rope);
  k.cord([x, y - 0.62, z], [FAR.x, FAR.y - FAR.r, FAR.z], 0.3, 0.045, rope);
}

/** The weighing beam, on its round stone. It has weighed the one iron for so long that it has stayed down on that side. */
function scales(k: Kit, x: number, z: number) {
  const { m } = k,
    stone: Coat = { tex: 'slab', tint: tint.pale, solid: 'stone', cell: 3 },
    brass: Coat = { tex: 'verdigris', tint: tint.copper, solid: false, cell: 9 };
  k.stood(x, 0, z, [[0, 1.62], [0.24, 1.52]], 14, stone);
  m.lathe(x, 0.24, z, [[0, 0.3], [0.2, 0.26], [0.3, 0.13], [2.7, 0.09], [2.8, 0.2], [2.95, 0.03]], 8, { ...iron, solid: 'metal' }, false);
  const [a, b]: P[] = [[x - 1.35, 2.62, z + 0.1], [x + 1.35, 3.14, z + 0.1]];
  k.beam(a, b, 0.1, 0.16, brass);
  for (const [p, drop] of [[a, 1.75], [b, 1.75]] as const) {
    for (const [dx, dz] of [[-0.42, 0.24], [0.42, 0.24], [0, -0.48]]) m.bar(p, [p[0] + dx, p[1] - drop, p[2] + dz], 0.016, iron, 3);
    m.lathe(p[0], p[1] - drop - 0.05, p[2], [[0, 0.3], [0.08, 0.5]], 10, { ...brass, double: false }, false);
    m.lathe(p[0], p[1] - drop - 0.02, p[2], [[0, 0.46], [0.001, 0.01]], 10, brass, false);
  }
  m.lathe(a[0], a[1] - 1.72, a[2], [[0, 0.26], [0.3, 0.2], [0.34, 0.08], [0.46, 0.07]], 6, { ...iron, tint: 0x4a4540 });
}

/** A handcart, let down on its shafts. */
export function cart(k: Kit) {
  const { m } = k,
    wood: Coat = { ...oak, tint: 0x9a5a3c, cell: 9 };
  k.beam([0, 0.62, 0.95], [0, 0.5, -0.95], 1.15, 0.1, wood);
  for (const s of [-1, 1]) {
    k.beam([s * 0.56, 0.72, 0.95], [s * 0.56, 0.6, -0.95], 0.07, 0.26, { ...wood, tint: 0xb06a44 });
    k.beam([s * 0.46, 0.55, 0.4], [s * 0.4, 0.05, -2.1], 0.08, 0.09, trim);
    m.with(lying(s * 0.72, 0.44, 0.15), () => m.lathe(0, 0, 0, [[0, 0.44], [0.09, 0.44]], 12, { tex: 'plank', tint: 0x6a5240, solid: 'wood', cell: 9 }));
  }
}
/** A frame lying on its side: what is turned upright in it has its axle along x. */
function lying(x: number, y: number, z: number) {
  return new Matrix4().makeRotationZ(-Math.PI / 2).setPosition(x - 0.045, y, z);
}

/** Where the lace meets the gunwale, irons stick out over the drop, so that nobody walks round the end of it on the rail. */
function corner(k: Kit, s: 1 | -1) {
  const x = s * (half(-30) - 0.3);
  for (let i = 0; i < 6; i++) {
    const a = -0.5 + (i / 5) * 2,
      l = 1.5 - 0.08 * Math.abs(i - 2);
    k.m.bar([x, 1.2, -30], [x + s * Math.cos(a) * l, 1.2 + Math.sin(a) * l, -30], 0.05, { ...iron, tint: 0x5a534a }, 4, 0.015);
  }
  k.m.clip(x + s * 0.75, -0.6, -30, 1.6, 3.6, 0.14, 'grate');
}
