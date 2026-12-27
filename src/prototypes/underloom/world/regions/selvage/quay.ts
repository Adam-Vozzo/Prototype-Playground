/**
 * The goods quay: what is behind the goods gate. A broad worn flight up from the gate's court to a wharf over the whole of the bow, on round to the
 * goods hoist, and along its outer side the pit in which the great wheel of the works hangs (quay.live.ts), with the timbers that hold it standing
 * astride the way: whoever comes from the hoist walks out under them.
 */
import { CatmullRomCurve3, Matrix4, Vector3 } from 'three';
import type { Coat, P } from '../../../areas/mason';
import { half, WHARF } from '../../../areas/selvage/hull';
import { oak, tint, trim, type Kit } from '../../../areas/selvage/kit';
import { tube } from '../../kits/line';

type At = [number, number];
const board: Coat = { tex: 'plank', tint: tint.board, solid: 'wood', cell: 2.8, uv: 2.4 },
  iron: Coat = { tex: 'iron', tint: tint.iron, solid: false, cell: 9 },
  great: Coat = { ...oak, tint: 0x7a5238, cell: 5 },
  stone: Coat = { tex: 'slab', tint: tint.pale, solid: 'stone', cell: 3 },
  UP = WHARF,
  /** Where the town's box ends: there the boards go on, up to the cage and round it (creel/west.ts). */
  EDGE = -24,
  /** The flight: from and to along x, where its foot is, how many steps and how deep. */
  FLIGHT = { x0: -1.5, x1: 5.4, z: -34, n: 10, run: 0.42 },
  HEAD = FLIGHT.z - FLIGHT.n * FLIGHT.run,
  /** The wharf's two edges, west to east: towards the town, and along the pit. */
  near: At[] = [[EDGE, -35.6], [-20.6, -34.5], [-17, -33.7], [-11, -35.2], [-5.2, -36.4], [FLIGHT.x0, HEAD + 0.3]],
  pit: At[] = [[EDGE, -43.8], [-21, -45.4], [-17, -47], [-13, -47.4], [1, -47.4], [3.2, -46.7], [FLIGHT.x1, -45]];
const on = (line: At[], x: number) => {
  for (let i = 1; i < line.length; i++) if (x <= line[i][0]) return line[i - 1][1] + ((x - line[i - 1][0]) / (line[i][0] - line[i - 1][0])) * (line[i][1] - line[i - 1][1]);
  return line.at(-1)![1];
};

const RED = 0xd0402c;
/** The great wheel: where its middle is and how far out its rim. A part of it is all that anybody ever sees from the street. */
export const WHEEL = { x: -11.5, y: 15.4, z: -49.75, r: 17.4 };
/** The line of hooks: from a small wheel up in the great one's timbers to another over the hoist's side of the wharf. */
const HERE = { x: -7.9, y: 9.4, z: -45.6 };
export const FAR = { x: -22.4, y: 5.6 + UP, z: -39.7, r: 0.7 };
/** A place on the lower line, 0 at the wheel and 1 at the hoist. What hangs there hangs from here. */
export const line = (u: number): P => [HERE.x + (FAR.x - HERE.x) * u, HERE.y - 0.6 + (FAR.y - 0.1 - HERE.y) * u - 1.2 * u * (1 - u), HERE.z + (FAR.z - HERE.z) * u];
export const LINE = Math.hypot(FAR.x - HERE.x, FAR.z - HERE.z);

export function quay(k: Kit) {
  const { m } = k;
  wharf(k);
  flight(k);
  timbers(k);
  // Where the cage comes through the boards there is no wall and no door, only two posts and what hangs across them: the small wheel, and one word.
  m.at(0, UP, 0, 0, () => {
    const y = FAR.y - UP;
    for (const s of [-1, 1]) {
      k.beam([FAR.x, 0, FAR.z + s * 4.1], [FAR.x, 7.1, FAR.z + s * 3.7], 0.42, 0.42, great);
      k.beam([FAR.x, 5, FAR.z + s * 3.8], [FAR.x, 6.6, FAR.z + s * 2.2], 0.2, 0.2, trim, 'tb');
      k.beam([FAR.x, 6.5, FAR.z + s * 0.3], [FAR.x, y - 0.2, FAR.z + s * 0.24], 0.16, 0.12, oak);
    }
    k.beam([FAR.x, 6.6, FAR.z - 4.5], [FAR.x, 6.6, FAR.z + 4.5], 0.36, 0.4, great);
    hoop(k, FAR.x, y, FAR.z, FAR.r, 10, 0.08, 0xc8553c);
    m.at(FAR.x + 0.16, 0, FAR.z, Math.PI / 2, () => k.fascia(0, 6.42, 'gate', 2.6));
    goods(k);
    scales(k, 2.7, -43);
    m.at(-9.4, 0, -37.6, 0.9, () => cart(k));
    // What came last, and never went on.
    for (const [x, h, z, s, yaw] of [[4.5, 0, -40, 1.2, 0.1], [4.6, 0, -41.3, 1, 0.3], [4.5, 1, -40.1, 0.8, 0.2]]) k.crate(x, h, z, s, yaw);
    k.sack(3.4, 0, -39.4, 0.8);
    // Somebody waited here for the boat as well, in the days when there was one, with their back to the town.
    k.bench(-0.4, 0, -45.6, 2.2, Math.PI);
  });
  corner(k, -1);
  corner(k, 1);
}

/** Boards over the bow, two metres up. Every one of them runs from the town's side to the pit, so it is trodden round and not along. */
function wharf(k: Kit) {
  const { m } = k,
    cuts: number[] = [];
  for (const [a, b, n] of [[EDGE, -17, 4], [-17, -11, 3], [-11, -5.2, 3], [-5.2, FLIGHT.x0, 2], [FLIGHT.x0, FLIGHT.x1, 3]]) for (let i = 0; i < n; i++) cuts.push(a + ((b - a) * i) / n);
  cuts.push(FLIGHT.x1);
  const wall: Coat = { tex: 'stone', tint: 0xa08a70, solid: 'stone', cell: 3, foot: 0.45 },
    pale: Coat = { ...trim, tint: 0xd0bc94, cell: 9 };
  for (let i = 1; i < cuts.length; i++) {
    const [a, b] = [cuts[i - 1], cuts[i]],
      top = b > FLIGHT.x0 + 0.01,
      [n0, n1] = top ? [HEAD, HEAD] : [on(near, a), on(near, b)],
      [p0, p1] = [on(pit, a), on(pit, b)];
    m.quad([a, UP, n0], [b, UP, n1], [b, UP, p1], [a, UP, p0], { ...board, tint: [0x9a8060, 0x8e7354, 0xa3886a][i % 3] });
    // Stone towards the town, and piles and boards towards the pit.
    if (!top) {
      m.quad([a, b < -16.9 ? -1.4 : -0.02, n0], [b, b < -16.9 ? -1.4 : -0.02, n1], [b, UP, n1], [a, UP, n0], wall);
      k.beam([a, UP + 0.01, n0 + 0.05], [b, UP + 0.01, n1 + 0.05], 0.3, 0.1, pale, 'tb');
    }
    m.quad([b, UP - 1.1, p1], [a, UP - 1.1, p0], [a, UP, p0], [b, UP, p1], { ...board, tint: 0x5e4a3c, cell: 9 });
    k.beam([a, UP + 0.01, p0 - 0.05], [b, UP + 0.01, p1 - 0.05], 0.3, 0.12, pale, 'tb');
    if (i % 3 === 2) k.beam([a, -4, p0 + 0.3], [a, UP - 0.2, p0 + 0.3], 0.5, 0.5, { ...great, solid: false, cell: 9 }, 'tb');
  }
  const east = FLIGHT.x1;
  m.quad([east, -0.02, HEAD], [east, -0.02, on(pit, east)], [east, UP, on(pit, east)], [east, UP, HEAD], wall);
  k.rail([...near.slice(0, -1), [FLIGHT.x0 - 0.3, HEAD + 0.4] as At].map(([x, z]): P => [x, UP, z - 0.12]), 0.95, 'rope');
  k.rail(pit.map(([x, z]): P => [x, UP, z + 0.16]), 1);
  k.rail([[east - 0.12, UP, HEAD - 0.3], [east - 0.12, UP, -45]], 0.95);
}

/** Up from the gate: ten steps a little broader than its arch, between two walls that go up with them, and on those the lamps, so that from the street one sees two rows of them climb. */
function flight(k: Kit) {
  const { m } = k,
    { x0, x1, z, n, run } = FLIGHT,
    rise = UP / n;
  // Dark in front and pale where feet come down: they are what the rest is measured by, and have to be counted from the other side of the leaves.
  for (let i = 0; i < n; i++) {
    const [y, b] = [i * rise, z - i * run],
      wear = [0xbca888, 0xb09c7e, 0xc4b090][(i * 5) % 3];
    m.quad([x0, y, b], [x1, y, b], [x1, y + rise, b], [x0, y + rise, b], { ...stone, tint: 0x84705a, foot: 0.3 });
    m.quad([x0, y + rise - 0.06, b + 0.012], [x1, y + rise - 0.06, b + 0.012], [x1, y + rise + 0.008, b + 0.012], [x0, y + rise + 0.008, b + 0.012], { ...stone, tint: 0xf4e4bc, solid: false, cell: 9 });
    m.quad([x0, y + rise, b], [x1, y + rise, b], [x1, y + rise, b - run], [x0, y + rise, b - run], { ...stone, tint: wear });
    m.quad([x0, y + rise + 0.008, b + 0.01], [x1, y + rise + 0.008, b + 0.01], [x1, y + rise + 0.008, b - 0.1], [x0, y + rise + 0.008, b - 0.1], { ...stone, tint: 0xf0dfb8, solid: false, cell: 9 });
  }
  for (const s of [-1, 1]) {
    const x = s < 0 ? x0 - 0.28 : x1 + 0.28;
    for (let i = 0; i < 3; i++) {
      const y = 0.55 + i * 0.86,
        a = z - (i * n * run) / 3,
        b = a - (n * run) / 3;
      m.box(x, 0, (a + b) / 2, 0.56, y, a - b, { ...stone, tint: 0xb09c80 }, 'b');
      m.box(x, y, (a + b) / 2, 0.7, 0.12, a - b + 0.1, { ...stone, tint: 0xd0bd9a, cell: 9 }, 'b');
      // A short iron with its lamp held out over the steps.
      const c = (a + b) / 2;
      k.beam([x, y + 0.1, c], [x, y + 2, c], 0.1, 0.1, iron, 'b');
      k.beam([x, y + 1.94, c], [x - s * 0.42, y + 2.08, c], 0.07, 0.07, iron, 'tb');
      k.lantern(x - s * 0.4, y + 2.06, c, { drop: 0.08, radius: 8, power: 1.25, size: 1.15 });
    }
  }
}

/** What the wheel hangs in: three legs as thick as a person is long, one by the pit and two right across the wharf, a keeper's hut up by the axle, lamps. Towards the hoist there is none, so that whoever steps off has the wheel before them. */
function timbers(k: Kit) {
  const { m } = k,
    { x, y } = WHEEL,
    z = -46.9,
    foot = (fx: number, fz: number) => m.box(fx, UP, fz, 1.5, 0.5, 1.5, { ...stone, cell: 9 }, 'b');
  for (const s of [-1, 1]) {
    if (s > 0) {
      k.beam([x + 6.6, UP, z + 0.4], [x + 0.7, y + 0.6, z], 0.85, 0.8, great);
      foot(x + 6.6, z + 0.6);
    }
    // Across: one goes under these.
    const fx = x + (s < 0 ? -5.4 : 4.4),
      fz = s < 0 ? -35.6 : -39.4;
    k.beam([fx, UP, fz], [x + s * 0.9, y - 0.9, z + 0.5], 0.75, 0.7, great);
    foot(fx, fz);
    for (const h of [0.4, 0.62]) m.box(...mix([fx, UP, fz], [x + s * 0.9, y - 0.9, z + 0.5], h), 0.9, 0.3, 0.95, { ...iron, tint: 0x6a5e54 });
  }
  // Tied together at two heights, and braced.
  const leg = (h: number): P[] => [mix([x - 5.4, UP, -35.6], [x - 0.9, y - 0.9, z + 0.5], h), mix([x + 4.4, UP, -39.4], [x + 0.9, y - 0.9, z + 0.5], h), mix([x + 6.6, UP, z + 0.4], [x + 0.7, y + 0.6, z], h)];
  for (const h of [0.42, 0.68]) {
    const [a, b, c] = leg(h);
    k.beam(a, b, 0.42, 0.42, great);
    k.beam(b, c, 0.42, 0.42, great);
  }
  k.beam(leg(0.44)[1], leg(0.67)[2], 0.26, 0.26, great, 'tb');
  // The bearing.
  m.box(x, y - 1, z, 2.6, 0.7, 1.3, great);
  m.box(x, y - 0.3, z, 1.9, 1.5, 1, { ...iron, tint: 0x8a7a68, solid: 'metal' });
  // By it a landing with a rail, no bigger than a cart, and the hut of whoever greased it. Their ladder goes up from the wharf, through a gap in the rail.
  const floor = y - 3.2,
    [a, b] = [x - 3.6, x + 3.6],
    // Between the two legs, where there is room for whoever is on it.
    up = x - 0.15;
  m.box(x, floor - 0.18, z + 0.9, 7.2, 0.18, 2.2, { ...board, cell: 4 });
  for (const s of [-1, 1]) k.beam([x + s * 2.6, floor - 0.15, z + 1.9], [x + s * 2.2, floor - 1.9, z + 0.3], 0.18, 0.18, trim, 'tb');
  k.rail([[a, floor, z + 0.1], [a, floor, z + 1.95], [up - 0.55, floor, z + 1.95]], 0.95);
  k.rail([[up + 0.55, floor, z + 1.95], [b, floor, z + 1.95], [b, floor, z + 0.1]], 0.95);
  // And one along the back, for whoever comes over the edge with a run at it.
  k.rail([[a, floor, z - 0.12], [b, floor, z - 0.12]], 0.95);
  m.at(x + 2.2, floor, z + 0.85, 0, () => {
    m.box(0, 0, 0, 1.9, 2.1, 1.5, { tex: 'plank', tint: 0x9a5a44, solid: 'wood', cell: 3 }, 'b');
    for (const s of [-1, 1]) m.quad([s < 0 ? -1.15 : 0, s < 0 ? 2 : 2.9, 0.95], [s < 0 ? 0 : 1.15, s < 0 ? 2.9 : 2, 0.95], [s < 0 ? 0 : 1.15, s < 0 ? 2.9 : 2, -0.95], [s < 0 ? -1.15 : 0, s < 0 ? 2 : 2.9, -0.95], { tex: 'shingle', tint: 0x7a5a48, cell: 3, double: false });
    m.tri([-1, 2.1, 0.76], [1, 2.1, 0.76], [0, 2.9, 0.76], { tex: 'plank', tint: 0x9a5a44, solid: false });
    m.at(0, 0, 0.75, 0, () => k.panel(-0.4, 0.75, 0.75, 0.95, 'lit', 0.03, { glow: 0.95 }));
    k.halo(-0.4, 1.2, 1.1, tint.lamp, 2.6, 0.5);
  });
  k.lantern(a + 0.3, floor + 2.1, z + 1.7, { drop: 0.2, radius: 9, power: 1.3, size: 1.2 });
  k.beam([a, floor, z + 1.95], [a, floor + 2.2, z + 1.95], 0.12, 0.12, trim);
  for (const [lx, h, lz] of [[x - 1.7, 8.4, z + 1.4], [x + 2.6, 7.6, z + 1]]) k.lantern(lx, UP + h, lz, { drop: 1.6, radius: 11, power: 1.4, size: 1.2 });
  const rung: Coat = { ...trim, tint: 0xb09672, cell: 9 };
  for (const s of [-0.28, 0.28]) k.beam([up + s, UP, z + 2.14], [up + s, floor + 1, z + 2.14], 0.08, 0.1, rung);
  const steps = Math.floor((floor - UP) / 0.42);
  for (let i = 1; i <= steps; i++) m.bar([up - 0.3, UP + i * 0.42, z + 2.14], [up + 0.3, UP + i * 0.42, z + 2.14], 0.035, rung, 3);
  m.hold([up, UP + 0.1, z + 2.2], [up, floor + 0.1, z + 2.2], 'pole', { face: [0, 0, 1], first: 0.32, every: 0.42, wide: 0.6 });
  // The small wheel the line of hooks comes round, and its rope.
  hoop(k, HERE.x, HERE.y, HERE.z, 0.62, 10, 0.08, 0xc8553c);
  k.beam([HERE.x, HERE.y, HERE.z - 0.1], [HERE.x + 0.2, HERE.y + 0.2, z], 0.16, 0.16, great);
  const rope: Coat = { tex: 'rope', tint: RED, cell: 9 };
  k.cord([HERE.x, HERE.y + 0.62, HERE.z], [FAR.x, FAR.y + FAR.r, FAR.z], 0.4, 0.045, rope);
  k.cord([HERE.x, HERE.y - 0.62, HERE.z], [FAR.x, FAR.y - FAR.r, FAR.z], 0.3, 0.045, rope);
}
const mix = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** The Creel's own things, on this side of nothing: big spools stood about where they were rolled, and its red thread, that has got as far as the gate. */
function goods(k: Kit) {
  const { m } = k;
  for (const [x, z, s, tint] of [[-20.9, -36.4, 1, 0xc8553c], [-19.6, -36, 0.8, 0xd8a848], [-22.4, -43, 1.15, 0x5f9c84]]) {
    const wood: Coat = { tex: 'plank', tint: 0xb08a5c, solid: 'wood', cell: 9 };
    k.stood(x, 0, z, [[0, 0.62 * s], [0.14 * s, 0.62 * s]], 12, wood);
    m.lathe(x, 0.12 * s, z, [[0, 0.44 * s], [0.5 * s, 0.52 * s], [1 * s, 0.44 * s]], 12, { tex: 'sv-wound', tint, solid: 'cloth', cell: 9 }, false);
    k.stood(x, 1.1 * s, z, [[0, 0.62 * s], [0.14 * s, 0.62 * s]], 12, wood);
  }
  const way: P[] = [[-24, 0, -36.7], [-22.6, 0, -37.7], [-21.2, 0, -38.9], [-19.4, 0, -39.1], [-18, 0, -38.1], [-17.4, 0, -39.2], [-18.6, 0, -40.2], [-17.2, 0, -41], [-14.4, 0, -40], [-11, 0, -40.6], [-7, 0, -41.4], [-3.4, 0, -40.4], [-1, 0, -39.4], [0.2, 0, HEAD - 0.3]];
  const lie = new CatmullRomCurve3(way.map(([x, y, z]) => new Vector3(x, y + 0.05, z))).getPoints(32);
  const down: P[] = [];
  // Over each step it hangs a little, and then it has reached the gate.
  for (let i = 1; i <= FLIGHT.n; i++) down.push([0.3 + i * 0.1, 0.06 - ((i - 1) * UP) / FLIGHT.n, HEAD + i * FLIGHT.run - 0.38], [0.34 + i * 0.1, 0.06 - ((i - 1) * UP) / FLIGHT.n, HEAD + i * FLIGHT.run + 0.03]);
  tube(m, [...lie.map((p): P => [p.x, p.y, p.z]), ...down, [1.5, 0.06 - UP, -33.4], [1.9, 0.06 - UP, -32.4], [1.6, 0.11 - UP, -31]], 0.05, { tex: 'rope', tint: RED, solid: false, cell: 9 }, { n: 4 });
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
    m.lathe(p[0], p[1] - drop - 0.05, p[2], [[0, 0.3], [0.08, 0.5]], 10, { ...brass, double: false, solid: 'metal' }, false);
    m.lathe(p[0], p[1] - drop - 0.02, p[2], [[0, 0.46], [0.001, 0.01]], 10, { ...brass, solid: 'metal' }, false);
  }
  m.lathe(a[0], a[1] - 1.72, a[2], [[0, 0.26], [0.3, 0.2], [0.34, 0.08], [0.46, 0.07]], 6, { ...iron, tint: 0x4a4540, solid: 'metal' });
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
  k.m.clip(x + s * 0.75, -0.6, -30, 1.6, 4.8, 0.14, 'grate');
}
