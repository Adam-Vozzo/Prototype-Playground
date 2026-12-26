/** The back of the mill: the room the lint comes from, the belt that took the wool away, and the flue the Dyeworks breathes through. */
import type { Shape } from '../../types';
import {
  after, along, beam, boards, chance, columns, dark, duct, fan, gallery, girder, hump, iron, k, land, mix, old, portal, pressed, smooth, swell, tau, track, tube, turned, warmth, windows,
  type Coat, type Ground, type P,
} from './mill';
import { bench, cans, mitts, skep } from './dress';
import * as c from '../../kits/common';
import * as dye from '../../kits/dye';

const thick: Coat = { tex: 'rime', tint: 0xa8958e, solid: 'stone', foot: 0.3 },
  soot: Coat = { ...old, tint: 0x6e6264 };

/* ---------- The Blow Room ---------- */
const blowroom: Shape = (m, r) => {
  const low = after(r),
    wave = swell(r),
    ground: Ground = pressed((x, z) => 0.1 + (low ? 0.4 : 1) * 3.2 * smooth(17, 24, Math.hypot(x, z)) + 0.15 * wave(x, z, 7), [track([[-23.8, 0, 21.3], [-19, 0.1, 18], [-12, 0.1, 11]], 3.4), track([[-23.8, 2, 4.3], [-19, 1.2, 4], [-14, 0.1, 3]], 3)], 3);
  r.floor({ ...boards, tint: 0x8a7d78 });
  land(m, r, (x, z) => Math.min(Math.max(0.03, ground(x, z)), (Math.hypot(x, z) - 12.6) * 0.14), { step: 2.1 });
  r.walls(thick, { reveal: old, thick: 1 });
  r.ceiling(soot, { y: 31 });
  for (const z of [-16, 0, 16]) girder(m, [-23, 30.6, z], [23, 30.6, z], 2, { every: 3.4 });
  columns(m, r, 0, 28.8, { every: 2, r: 0.5, skip: (_, z) => z === 0 });
  // Where it all goes out: three mouths, high up.
  along(m, r, 'n', () => {
    fan(m, -10, 17, 4.4);
    fan(m, 10, 17, 4.4);
  });
  along(m, r, 's', () => fan(m, 0, 19, 4.4));
  for (const [x, z] of [[-22, -8], [22, -8], [22, 10]] as const) tube(m, [[x, 0, z], [x, 22, z], [x * 0.7, 27, z], [x * 0.4, 27, z]], 1.1, { ...iron, tint: 0x8d8996, cell: 3 }, { n: 8 });
  for (const side of ['n', 's'] as const) windows(m, r, side, 21, 2.6, 6.4, { every: 2, packed: 0.35, skip: (u) => (side === 's' ? Math.abs(u) < 6 : Math.abs(Math.abs(u) - 10) < 6) });
  // It has never been told to stop, so it hasn't. Nobody took the rolls away, so it stacked them.
  for (const [x, z, h, yaw] of [[21.6, -9.4, 2.1, 1.57], [21.8, -4.6, 2.2, 1.6], [21.6, 0.4, 2, 1.55], [21.7, -7, 2.1, 1.59], [21.6, -2.2, 2, 1.56], [-7.2, -21.6, 2.1, 0.02], [-2.4, -21.8, 2.2, -0.03], [2.4, -21.6, 2, 0.02], [-4.8, -21.7, 2, 0], [0, -21.7, 2.1, 0.02], [-1.6, -18.9, 1.9, 0.12]] as const) {
    const up = [-7, -2.2].includes(z) || [-4.8, 0].includes(x);
    k.lapRoll(m, x, ground(x, z) - 0.35 + (up ? 1.9 : 0), z, h, 4.4, { yaw, tint: up ? 0xe6d8c4 : 0xd0c0aa });
  }
  // It began with the wool. Then it had the plaster, as high as it could reach, and it has started on the brick.
  for (const [side, u, y, w, h] of [['w', 2, 3.6, 7, 5.6], ['w', -12, 3.2, 8, 6.8], ['s', -9, 3.4, 9, 5.4], ['s', 9, 3.8, 7, 7], ['e', 10, 3.4, 8, 6.2], ['n', 14, 3.6, 7, 6]] as const)
    along(m, r, side, () => {
      const q = chance(m, u, y, w);
      m.poly(Array.from({ length: 13 }, (_, i): P => {
        const a = (i / 13) * tau,
          e = 0.72 + q() * 0.4;
        return [u + (Math.sin(a) * w * e) / 2, y + h / 2 + (Math.cos(a) * h * e) / 2, 0.04];
      }), { tex: 'brick', tint: 0x7e5d58, solid: false, cell: 3 });
      // Five teeth to a comb.
      for (let i = 0; i < 4; i++) {
        const [x, v, l, a] = [u + (q() - 0.5) * w * 0.8, y + h * (0.2 + q() * 0.5), 1.6 + q() * 1.4, 0.4 + q() * 0.5];
        for (let j = 0; j < 5; j++) m.bar([x + j * 0.22, v, 0.05 + i * 0.013], [x + j * 0.22 + Math.sin(a) * l, v + Math.cos(a) * l, 0.05 + i * 0.013], 0.03, { ...dark, solid: false }, 3);
      }
    });
  // The wind main starts here, and goes west.
  duct(m, [[-22.9, 24, 21], [-15, 24, 20], [-6, 25.5, 14], [-2, 26, 6]], 1.3);
  m.lamp(0, 14, 0, 0xffd0a0, 30, 1.4);
  m.lamp(-14, 6, 14, 0xe6e0f4, 18, 1);
  k.light(m, r, -22.6, 6, 17, { kind: 'wall', yaw: Math.PI / 2, reach: 12, power: 1.8 });
  k.light(m, r, 17, 5, -22.6, { kind: 'wall', yaw: 0, reach: 12, power: 1.6 });
  r.mark('carder', 0, 0.03, 0, Math.PI);
  r.mark('patch', 0, 0.05, -8);
  portal(m, r, 'dr-10', { lamp: false, deep: 1 });
  portal(m, r, 'dr-11', { lamp: false, deep: 1 });
};

/* ---------- The Roving Belt ---------- */
/** The road of fleece, foot to head, and the wheel that ought to drive it. Its live half runs a hand's breadth above what is drawn here. */
export const RUN = { a: [25, 0.7, 0.3], b: [-22.4, 13.85, 0.3], wide: 7, hub: [-3, 9.8, 5.7], R: 3.4 } as const;
const belt: Shape = (m, r) => {
  const wave = swell(r),
    ground: Ground = (x, z) => Math.max(0.03, 0.5 + 0.5 * wave(x, z, 9) + 2.4 * hump(x, z, -24, 0, 18, 24) + 1.6 * hump(x, z, 8, 10, 26, 8) - (Math.abs(x + 9) < 3 ? smooth(-6, -10, z) : 0) - smooth(23, 28, x)),
    up = (x: number) => mix(RUN.a[1], RUN.b[1], (RUN.a[0] - x) / (RUN.a[0] - RUN.b[0])),
    road: P[] = [25, 13, 1, -11, -22.4].map((x) => [x, up(x) - 0.06, 0.3]);
  r.floor({ ...boards, tint: 0x7a6e6c });
  land(m, r, ground, { step: 2.2 });
  r.walls({ ...thick, tint: 0xb09c92 }, { reveal: old });
  r.ceiling(soot, { y: 43 });
  for (const x of [-24, -8, 8, 24]) girder(m, [x, 42.6, -11.4], [x, 42.6, 11.4], 1.6, { every: 2.6 });
  windows(m, r, 's', 18, 3, 16, { every: 2, packed: 0.2 });
  windows(m, r, 'n', 20, 3, 14, { every: 2, packed: 0.2, skip: (x) => x < 0 });
  // The road of fleece, on trestles, and the drum it goes over at each end.
  k.belt(m, road, 7);
  // The frame it runs in.
  for (const q of [-1, 1]) beam(m, [RUN.a[0], up(RUN.a[0]) - 0.4, 0.3 + q * 3.62], [RUN.b[0], up(RUN.b[0]) - 0.4, 0.3 + q * 3.62], 0.14, 0.66, { ...old, tint: 0x8d7f78 });
  for (const [x, y] of [16, 4, -10, -20].map((q) => [q, up(q)] as const)) {
    for (const s of [-1, 1]) beam(m, [x, 0.1, 0.3 + s * 4.6], [x, y - 0.5, 0.3 + s * 3.1], 0.4, 0.5, { ...old });
    beam(m, [x, y - 0.9, -3.7], [x, y - 0.9, 4.3], 0.46, 0.5, { ...old });
  }
  k.roller(m, 25.6, 1.3, 0.3, 2.4, 7.6, { yaw: Math.PI / 2, stand: false });
  k.roller(m, -22.6, 12.2, 0.3, 2.8, 7.6, { yaw: Math.PI / 2, stand: false });
  // From its head it goes up again, out through the wall and north to the Creel.
  k.belt(m, [[-22, 16.4, -6.4], [-14, 24, -7.6], [-9, 33, -9], [-7, 41, -10.6]], 4.4, { solid: false, rollers: false });
  gallery(m, [-29.3, 14, 0.3], [-23.2, 14, 0.3], 9, { hold: 'post', floor: ground, rail: '' });
  gallery(m, [-26.7, 14, 4.6], [-26.7, 14, 11.3], 3.34, { hold: 'post', floor: ground, rail: 'lr' });
  // What it carried, and where it was put on.
  cans(m, [[26.6, 0.05, -5.4], [25.4, 0.05, -5.9], [27.6, 0.05, -6.3], [26.4, 0.05, -7]]);
  k.lapRoll(m, 21, ground(21, -7), -7.6, 1.7, 3, { yaw: 0.3 });
  k.lapRoll(m, 20.4, ground(20.4, -9.4), -9.8, 1.7, 3, { yaw: 0.2 });
  skep(m, -28.4, 14, 5.6, 0.3);
  // What the drive wheel hangs on, and the shaft that still goes round in it.
  const [hx, hy, hz] = RUN.hub;
  beam(m, [hx - 1.4, 0.1, hz + 1.3], [hx, hy, hz + 1.1], 0.4, 0.5, { ...old });
  beam(m, [hx + 1.4, 0.1, hz + 1.3], [hx, hy, hz + 1.1], 0.4, 0.5, { ...old });
  tube(m, [[hx, hy, hz + 0.5], [hx, hy, 11.4]], 0.16, dark, { n: 7 });
  r.mark('hub', hx, hy - 1.3, hz - 1.4);
  k.light(m, r, -26.7, 20, 8, { drop: 2, reach: 14, power: 1.8 });
  k.light(m, r, 22, 10, -6, { drop: 3, reach: 14, power: 1.7 });
  m.lamp(0, 20, 0, 0xd0cce6, 34, 1.1);
  for (const d of ['dr-11', 'dr-12', 'cr-belt']) portal(m, r, d, { lamp: d === 'cr-belt' });
};

/* ---------- The Warm Vent ---------- */
const vent: Shape = (m, r) => {
  const Y = 20,
    R = 4.6,
    red: Coat = { tex: 'brick', tint: 0xa8685a, solid: 'stone', foot: 0.2 },
    wave = swell(r),
    // A multiple of eight, so that a spoke runs into each corner: with twenty the floor went straight across them and left four holes.
    n = 24;
  // The flue of the Dyeworks' boilers, with one floor of the mill let in round its lip.
  r.walls(red, { reveal: old });
  r.floor({ tex: 'slab', tint: 0x7a5a52, solid: 'stone' });
  r.ceiling(soot, { y: 47 });
  const lip = (a: number, q: number): P => [Math.sin(a) * q, 0, Math.cos(a) * q],
    out = (a: number): P => {
      const s = 13.4 / Math.max(Math.abs(Math.sin(a)), Math.abs(Math.cos(a)));
      return [Math.sin(a) * s, 0, Math.cos(a) * s];
    },
    rows = [R, 6.4, 9.6],
    at = (t: number, j: number): P => {
      const p = j < 3 ? lip(t, rows[j]) : out(t),
        // Hollows, the shape of whoever sleeps there.
        nest = hump(p[0], p[2], 7.6, 4.4, 4, 4) + hump(p[0], p[2], -2, 9.6, 4, 4),
        y = j === 0 ? 0 : j === 1 ? 0.12 : 0.5 + 0.5 * wave(p[0], p[2], 6) + (j === 3 ? 0.9 : 0) - 0.4 * nest,
        door = 1 - smooth(1.6, 4.5, Math.hypot(p[0] + 13.4, p[2] + 2.7));
      return [p[0], Y + mix(y, 0, door), p[2]];
    };
  for (let i = 0; i < n; i++) {
    const a = (i / n) * tau,
      b = ((i + 1) / n) * tau,
      p = lip(a, R),
      q = lip(b, R),
      u = out(a),
      v = out(b);
    for (let j = 0; j < 3; j++) m.quad(at(a, j), at(a, j + 1), at(b, j + 1), at(b, j), j ? k.floor : { tex: 'slab', tint: 0xa08078, solid: 'stone', cell: 3 });
    // Its throat, and the vault that carries the floor.
    m.quad([q[0], Y - 3, q[2]], [p[0], Y - 3, p[2]], [p[0], Y, p[2]], [q[0], Y, q[2]], { ...red, cell: 2 });
    m.quad([v[0], Y - 7, v[2]], [u[0], Y - 7, u[2]], [p[0], Y - 3, p[2]], [q[0], Y - 3, q[2]], { ...red, cell: 3 });
  }
  // The mouth of it, a long way up, with the sky in it. The mill's columns come down on the ring, and carry the arms.
  c.daylight(m, r, 0, 46.8, 0, 9, 9, { down: 24, color: 0xe6e4f6, power: 1.7, n: 2 });
  for (const [x, z] of [[-8.6, -8.6], [8.6, -8.6], [8.6, 8.6], [-8.6, 8.6]] as const) turned(m, x, Y, z, [[0, 0.62], [0.5, 0.6], [0.7, 0.4], [14, 0.36], [14.6, 0.7], [15, 0.72]], 8, { ...iron, tint: 0x7c7076, cell: 2 });
  for (const s of [-1, 1]) {
    girder(m, [-13.3, Y + 15.4, s * 8.6], [13.3, Y + 15.4, s * 8.6], 1.2, { every: 2.4 });
    // Yarn, dyed down there and dried up here, on poles between the columns. The near ends have gone the colour of the lint.
    dye.hanks(m, [s * 8.6, Y + 7.4, -8], [s * 8.6, Y + 7.4, 8], { long: 2.6, each: 0.78, dyes: s < 0 ? ['red', 'yellow'] : ['yellow', 'blue'] });
  }
  dye.hanks(m, [8, Y + 9.6, -8.6], [-8, Y + 9.6, -8.6], { long: 2.4, each: 0.8, dyes: ['blue', 'red', 'yellow'] });
  // A kerb and a rail round the hole, for as far as people leant on it.
  for (let i = 0; i < 14; i++) {
    const a = ((i + 2.6) / 20) * tau,
      p = lip(a, R + 0.35),
      q = lip(a + tau / 20, R + 0.35);
    if (i === 6 || i === 7) continue;
    m.bar([p[0], Y - 0.1, p[2]], [p[0], Y + 1.05, p[2]], 0.05, dark, 5);
    if (i < 13 && i !== 5) m.bar([p[0], Y + 1.02, p[2]], [q[0], Y + 1.02, q[2]], 0.04, { ...dark, tint: 0xa79a94, solid: false }, 5);
  }
  // Up through the floor and away under the mill: what keeps the needle room's pipes warm.
  for (const [x, z, R0] of [[12.6, -12.6, 0.62], [11, -12.8, 0.4], [-12.8, 12.6, 0.5]] as const) dye.pipe(m, [[x, 0.2, z], [x, Y + 4, z], [x, Y + 13, z], [x, 46, z]], R0, { tint: 0xa87a64 });
  dye.pipe(m, [[12.6, Y + 9, -12.4], [12.6, Y + 9, -2], [12.6, Y + 9, 8], [12.6, Y + 9, 13.2]], 0.34, { valve: 1, tint: 0xa87a64, hang: 3 });
  // Three arms across the hole, high up, and a chain down the middle of it.
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * tau + 0.3;
    beam(m, [Math.sin(a) * 13.4, Y + 11, Math.cos(a) * 13.4], [0, Y + 9, 0], 0.4, 0.6, { ...old });
  }
  tube(m, [[0, Y + 9, 0], [0, Y + 5.2, 0]], 0.09, dark, { n: 5 });
  // Where the lid hangs, and the breath under it: enough to lift somebody small, not enough to hold them.
  r.mark('lid', 0, Y, 0);
  m.zone('updraft', 0, 0.4, 0, 9, Y - 0.6, 9, { force: 74 });
  // The other way at it: a perch by the pulley, for whoever can go up a wall.
  m.box(0, Y + 8.2, -12.4, 3, 0.3, 2, { ...old });
  for (const s of [-1, 1]) m.bar([s * 1.3, Y + 8.2, -11.6], [s * 1.3, Y + 6.6, -13.3], 0.08, dark, 5);
  for (let y = Y + 4.4; y < Y + 8; y += 0.5) m.bar([-0.4, y, -13.2], [0.4, y, -13.2], 0.04, dark, 4);
  r.mark('weight', 0, Y + 8.5, -12.6);
  warmth(m, 0, Y - 2, 0, 17);
  m.lamp(0, 9, 0, 0xff5a3a, 22, 2.4);
  m.lamp(0, Y + 1.5, 0, 0xff8a5a, 15, 1.6);
  r.halo(0, Y - 1, 0, 0xff6a4a, 6, 0.5);
  k.light(m, r, -10, Y + 6, 6, { drop: 1.5, reach: 12, power: 1.4 });
  portal(m, r, 'dr-14');
  portal(m, r, 'dy-vent');
  // The foot of it: four piers with the vault on them, and the grating the breath comes up through.
  for (const [x, z] of [[-9.4, -9.4], [9.4, -9.4], [9.4, 9.4], [-9.4, 9.4]] as const) {
    dye.pier(m, x, 0, z, 2.2, 13.6, { stain: x * z > 0 ? 'red' : 'yellow', high: 1.4 + (x > 0 ? 0.8 : 0) });
    for (const [u, v] of [[-x, z], [x, -z]] as const) {
      // An arch from each to the next.
      const mid: P = [(x + u) / 2, 16.6, (z + v) / 2];
      if (x < u || z < v) tube(m, [0, 0.2, 0.4, 0.6, 0.8, 1].map((t): P => [mix(x, u, t), 13.2 + (mid[1] - 13.2) * Math.sqrt(4 * t * (1 - t)), mix(z, v, t)]), 0.7, { ...red, solid: false, cell: 2 }, { n: 4, caps: false });
    }
  }
  dye.floorGrate(m, r, 0, 0.02, 0, 7, 7, { power: 1.8 });
  dye.duckboards(m, [[-11.2, 0, -1], [-7.6, 0, -0.8], [-4, 0, 0]], 1.8, { h: 0.22 });
  dye.kettle(m, r, 10.2, 0, 1.6, 3.4, { yaw: -Math.PI / 2 });
  dye.pipe(m, [[10.2, 4.5, 1.6], [10.2, 9, 1.6], [13.4, 9.6, 1.6]], 0.3);
  dye.pipe(m, [[3.2, 0.5, -3.2], [7.4, 0.5, -7.2], [7.4, 0.5, -12], [11, 0.5, -12.8]], 0.4, { valve: 1 });
  dye.pipe(m, [[-3.2, 0.5, 3.2], [-7, 0.5, 6.8], [-12.6, 0.5, 6.8]], 0.4, { valve: 0 });
  // Rungs in the brick, for somebody taller, or somebody the ladder used to reach.
  for (let y = 5.6; y < 16.6; y += 0.62) m.bar([-0.55, y, -13.05], [0.55, y, -13.05], 0.05, { ...dark, tint: 0x9a8478 }, 5);
  // All that has ever been dropped down it. Nobody down here knew whose any of it was.
  for (const [x, z, s, h] of [[4.6, 5.6, 4.6, 0.8], [-5.6, -5, 5, 0.7], [1.6, -8.4, 5.4, 1]] as const) k.dune(m, x, -0.06, z, s, s * 0.8, h, { yaw: x, n: 6, ridge: 0 });
  mitts(m, [-7.9, 3.4, -9.4], [7.9, 3.2, -9.4], 8);
  skep(m, 5.6, 0.5, 6, 0.3, false);
  // The end of the lid's chain, with a ring in it to pull.
  tube(m, [[0, Y - 0.4, 0], [0, 1.7, 0]], 0.05, { ...dark, solid: false }, { n: 4 });
  tube(m, c.ring(0, 1.36, 0, 0.32, { up: true, n: 9 }) as P[], 0.06, { ...iron, tint: 0xc8a070, solid: false }, { n: 5, caps: false });
  // Whoever trades up here has the warmest pitch in the mill: a mat, a kettle that never needs a fire, one of everything.
  m.at(-10.4, Y + 0.92, 9.6, 2.2, () => {
    m.box(0, 0, 0, 3.4, 0.1, 2.4, { tex: 'wool', tint: 0x9a5a48, solid: 'cloth', cell: 2 }, 'b');
    m.box(0, 0.04, 0.96, 3.2, 0.08, 0.3, { tex: 'wool', tint: 0xd8b46a, solid: false, cell: 2 }, 'b');
  });
  dye.jars(m, r, -12.9, Y + 0.95, 10.6, 2.4, { yaw: Math.PI / 2, rows: 2 });
  skep(m, -8.2, Y + 0.7, 12, 0.8, false);
  skep(m, 11.4, Y + 1.2, -4.6, 0.2);
  // Everybody's washing dries here, whoever they are.
  mitts(m, [-13.2, Y + 4.4, 2.6], [-3.4, Y + 4.2, 13.2], 9);
  bench(m, [-12.8, Y + 0.7, 5.6], [-12.6, Y + 0.75, 8]);
  for (const [x, z, yaw] of [[7.6, 4.4, -2.1], [-2, 9.6, 3]] as const) r.mark('fleece', x, Y + 0.6, z, yaw);
  r.mark('stall', -11.4, Y + 1, 9, Math.PI / 2);
  for (const [x, z] of [[11, -8], [8.4, 11.4], [-6, -11.6]] as const) r.mark('den', x, Y + 1, z);
  for (const [x, z] of [[-6, 3], [5.4, -4.4], [1.4, 7]] as const) r.mark('haunt', x, Y + 0.3, z);
};

export default { blowroom, belt, vent };
