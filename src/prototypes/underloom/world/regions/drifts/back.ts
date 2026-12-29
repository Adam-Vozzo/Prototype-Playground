/** The back of the mill: the room the lint comes from, the belt that took the wool away, and the flue the Dyeworks breathes through. */
import { draught } from './draught';
import type { Shape } from '../../types';
import {
  after, along, beam, boards, chance, columns, dark, deco, duct, dusk, fan, flange, gallery, girder, hump, iron, k, land, mix, old, portal, pressed, rail, shade, skirt, smooth, swell, tau, thread, track, tube, turned, warmth, windows,
  type Coat, type Ground, type Mason, type P,
} from './mill';
import { bench, cans, clod, mitts, sheet, skep } from './dress';
import * as c from '../../kits/common';
import * as dye from '../../kits/dye';

const copper: Coat = { tex: 'iron', tint: 0xffa14c, glow: 0.22, solid: false, cell: 99 },
  black: Coat = { ...dark, tint: 0x36303b, solid: false, cell: 99 };
const thick: Coat = { tex: 'rime', tint: 0x8c828c, solid: 'stone', foot: 0.3 },
  soot: Coat = { ...old, tint: 0x6e6264 };

/* ---------- The Blow Room ---------- */
/** The great fan: where its hub is in the room, and how long its blades are. */
export const FAN = { at: [0, 14.2, -22.4], R: 9.2 } as const;
/** Six of them on a boss. `moving.ts` turns them while there is a wind. */
export function vanes(m: Mason) {
  const c0: Coat = { ...dark, tint: 0x3c3a48, solid: false, double: true, cell: 99 };
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * tau,
      at = (q: number, e: number, z: number): P => [Math.sin(a) * q + Math.cos(a) * e, Math.cos(a) * q - Math.sin(a) * e, z];
    // A blade is four overlapping leaves. The leading edge is rolled back on
    // itself, and the narrow strip of bare copper turns in and out of the day.
    const edge = (t: number, side: number) => at(0.72 + t * 7.91, 1.08 * t * t + side * (0.4 + 1.64 * t), side * (0.21 + 0.31 * t));
    for (let j = 0; j < 4; j++) {
      const u = j / 4, v = (j + 1) / 4;
      m.quad(edge(u, -1), edge(u, 1), edge(v, 1), edge(v, -1), { ...c0, tint: j % 2 ? 0x3a3040 : 0x503e43 });
      m.bar(edge(u, 1), edge(v, 1), 0.105, copper, 6);
      m.bar(edge(v, -1), edge(v, 1), 0.068, { ...iron, solid: false }, 5);
      m.bar(edge(u, 0), edge(v, 0), 0.18 - u * 0.08, black, 6);
    }
  }
  c.tilted(m, 0, 0, -0.5, 0, Math.PI / 2, 0, () => turned(m, 0, 0, 0, [[0, 1.15], [0.7, 1.05], [1, 0.5]], 12, { ...iron, tint: 0x565260, solid: false }));
}
const blowroom: Shape = (m, r) => {
  const low = after(r),
    wave = swell(r),
    // In between its own rolls, along the south wall, and only then round to where one sees it.
    ground: Ground = pressed((x, z) => 0.1 + (low ? 0.4 : 1) * 3.2 * smooth(17, 24, Math.hypot(x, z)) + 0.15 * wave(x, z, 7), [track([[-23.8, 0, 21.3], [-17, 0.12, 20.9], [-9, 0.12, 20.6], [-3, 0.1, 19.4], [-0.6, 0.05, 14]], 3.6), track([[-23.8, 2, 4.3], [-19, 1.2, 4], [-14, 0.1, 3]], 3)], 2.4),
    // It keeps its own floor clear, as far as its arms go and a bit.
    rim = 13.3,
    lies: Ground = (x, z) => {
      const q = Math.hypot(x, z);
      return Math.min(Math.max(0.05, ground(x, z)), (q - rim) * 0.16);
    };
  r.floor({ ...boards, tint: 0x879fbb });
  skirt(m, r);
  land(m, r, (x, z) => lies(x, z) - 0.6 * (1 - smooth(14.8, 15.8, Math.hypot(x, z))), { step: 2.1, hill: lies });
  // The edge of that, round as a plate.
  {
    const n = 64,
      slope = (p: readonly number[], i: 0 | 2) => (lies(p[0] + (i ? 0 : 0.8), p[2] + (i ? 0.8 : 0)) - lies(p[0] - (i ? 0 : 0.8), p[2] - (i ? 0.8 : 0))) / 1.6,
      up = (p: readonly number[]): P => {
        const [a, b] = [slope(p, 0), slope(p, 2)],
          l = Math.hypot(a, 1, b);
        return [-a / l, 1 / l, -b / l];
      },
      rows = [rim - 0.1, 14.3, 15.6, 17.2, 18.4],
      at = (i: number, j: number): P => {
        const a = (i / n) * tau,
          q = rows[j] + (j === 0 ? 0.25 * Math.sin(i * 1.7) + 0.15 * Math.sin(i * 4.1) : 0),
          [x, z] = [Math.sin(a) * q, Math.cos(a) * q];
        return [x, j === 0 ? -0.02 : j === 4 ? lies(x, z) - 0.45 : lies(x, z) + 0.05, z];
      };
    for (let i = 0; i < n; i++)
      for (let j = 0; j < 4; j++) {
        const q = [at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)] as const;
        m.quad(q[0], q[1], q[2], q[3], { ...k.floor, cell: 99 }, q.map((p) => [p[0] / 4, -p[2] / 4]), { nor: q.map(up) });
      }
    // How far it reaches: it has worn that into the boards, one groove for either hand.
    const worn = (q: number, w: number, tint: number, y: number) => {
      for (let i = 0; i < n; i++) {
        const p = (t: number, e: number): P => [Math.sin((t / n) * tau) * e, y, Math.cos((t / n) * tau) * e];
        m.quad(p(i, q), p(i, q + w), p(i + 1, q + w), p(i + 1, q), { ...boards, tint, solid: false, cell: 99 }, [[0, 0], [0, w / 3], [0.3, w / 3], [0.3, 0]]);
      }
    };
    worn(5.9, 1.5, 0x95b3d5, 0.02);
    for (const q of [6.1, 6.6, 7.1]) worn(q, 0.12, 0x314562, 0.03);
  }
  if (low) {
    // Now that it stands still, the great fan lies on the floor as well, as long as an evening, and the Carder across it.
    const [s, by] = [0.55, 0.62],
      lit = (x: number, z: number) => {
        const v = (z - FAN.at[2]) * s - FAN.at[1],
          q = Math.hypot(x, v),
          a = ((Math.atan2(x, v) + tau) / (tau / 6)) % 1,
          off = Math.min(a, 1 - a) * (tau / 6) * q,
          past = (z - 1.6) * s,
          body = (z > -1.6 ? 1 : 0) * (1 - smooth(2.1, 2.5, Math.abs(x))) * (1 - smooth(4.3, 5, past)),
          pipe = (z > -1 ? 1 : 0) * (1 - smooth(0.6, 0.9, Math.abs(x)));
        return smooth(1, 1.6, q) * (1 - smooth(FAN.R - 0.8, FAN.R - 0.1, q)) * smooth(0.4 + 0.12 * q, 0.75 + 0.13 * q, off) * (1 - Math.max(body, pipe)) * (1 - smooth(rim - 1.4, rim - 0.6, Math.hypot(x, z)));
      };
    for (let x = -rim; x < rim; x += by)
      for (let z = -rim; z < rim; z += by) {
        const at: [number, number][] = [[x, z + by], [x + by, z + by], [x + by, z], [x, z]],
          g = at.map(([a, b]) => 1.15 * lit(a, b));
        if (Math.max(...g) > 0.02) m.quad([at[0][0], 0.045, at[0][1]], [at[1][0], 0.045, at[1][1]], [at[2][0], 0.045, at[2][1]], [at[3][0], 0.045, at[3][1]], { ...boards, tint: 0xa4dcf5, solid: false, cell: 99 }, at.map(([a, b]) => [a / 3, b / 3]), { glow: g });
      }
  }
  draught(m, low);
  r.mist(0, 0, 0, 48, 32, 48, 0x28528a, 0.004);
  r.walls({ ...thick, tint: 0x486086 }, { reveal: old });
  r.ceiling(soot, { y: 31 });
  for (const z of [-16, 0, 16]) girder(m, [-23, 30.6, z], [23, 30.6, z], 2, { every: 3.4 });
  columns(m, r, 0, 28.8, { every: 2, r: 0.5, skip: (x, z) => z === 0 || (x === -6 && z > 0) });
  // Where it all goes out: one great mouth in the north wall, with the white day behind it. Its blades are in moving.ts.
  along(m, r, 'n', () => {
    const [x, y, R] = [FAN.at[0], FAN.at[1], FAN.R],
      disc = (q: number, z: number, coat: Coat) => m.poly(Array.from({ length: 28 }, (_, i): P => [x + Math.sin((-i / 28) * tau) * q, y + Math.cos((-i / 28) * tau) * q, z]), coat);
    disc(R + 0.1, 0.03, { tint: low ? 0xd7f3ff : 0x95ddff, glow: 1, solid: false, cell: 99 });
    tube(m, c.ring(x, y, 0.3, R + 0.35, { up: true, n: 28 }), 0.62, { ...iron, tint: 0x6a6674 }, { n: 7, caps: false });
    // A deep inlet with the stays fixed to the roof, seen on either side of
    // the Carder's pipe. None of the housing projects into the fight.
    // The split casing stops on either side of the loading sill. The bottom
    // part of the original hoop is where somebody can get up on it.
    const profile = [[9.27, 0.12], [9.27, 2.02], [9.48, 2.02], [9.57, 2.17], [9.93, 2.17], [10.29, 1.87], [10.29, 0.81], [11.04, 0.81], [11.04, 0.11]];
    const on = (i: number, j: number): P => {
      const [q, z] = profile[j];
      return [q * Math.sin(i * tau / 64), y + q * Math.cos(i * tau / 64), z];
    };
    for (let i = -24; i < 24; i++) {
      for (let j = 0; j < profile.length - 1; j++) {
        m.quad(on(i, j), on(i + 1, j), on(i + 1, j + 1), on(i, j + 1), j === 2 || j === 3 ? copper : j === 6 ? { ...iron, solid: false } : black);
      }
    }
    for (const i of [-24, 24]) for (let j = 1; j < profile.length - 1; j++) {
      m.tri(on(i, 0), on(i, j), on(i, j + 1), { ...black, double: true });
    }
    for (let i = -12; i < 12; i++) {
      const a = tau * (i + 0.5) / 32;
      m.bar([9.68 * Math.sin(a), y + 9.68 * Math.cos(a), 2.04], [9.68 * Math.sin(a), y + 9.68 * Math.cos(a), 2.28], 0.16, black, 6);
    }
    for (const s of [-1, 1]) {
      const shoe: P = [s * 8.08, y + 6.31, 1.66];
      beam(m, shoe, [s * 16, 29.8, 3.4], 0.67, 0.8, black);
      beam(m, [s * 10.4, y, 0.74], [s * 16, 29.8, 3.4], 0.42, 0.54, black);
      m.bar(shoe, [s * 8.08, y + 6.31, 2.52], 0.66, copper, 8);
      tube(m, c.spline([[s * 16, 29.8, 3.4], [s * 15.66, 18.8, 3.24], [s * 13.6, y, 2.8], [s * 10.1, y, 1.35]], 18), 0.32, { ...iron, solid: false }, { n: 8 });
    }
    // The guard: four bars one way and two the other.
    for (const [u, tilt] of [[-0.62, 0], [-0.22, 0], [0.22, 0], [0.62, 0], [-0.4, 1], [0.4, 1]] as const) {
      const half = Math.sqrt(1 - u * u) * R,
        a: P = tilt ? [x - half, y + u * R, 1.7] : [x + u * R, y - half, 1.7],
        b: P = tilt ? [x + half, y + u * R, 1.7] : [x + u * R, y + half, 1.7];
      m.bar(a, b, 0.09, dark, 5);
    }
    tube(m, c.ring(x, y, 1.7, R + 0.1, { up: true, n: 24 }), 0.16, dark, { n: 5, caps: false });
    for (let i = 0; i < 8; i++) {
      const [s, q] = [Math.sin((i * tau) / 8) * (R + 0.2), Math.cos((i * tau) / 8) * (R + 0.2)];
      m.bar([x + s, y + q, 0.1], [x + s * 0.985, y + q * 0.985, 1.7], 0.1, dark, 5);
    }
    beam(m, [x - R, y, 0.5], [x + R, y, 0.5], 0.4, 0.5, dark);
    if (!low) k.cornice(m, [x - 5, y - R + 1.5, 1.8], [x + 5, y - R + 1.5, 1.8], { h: 1.6 });
  });
  // And one to breathe in by, over the way in, with the evening in it.
  along(m, r, 's', () => fan(m, 0, 19, 4.4, low ? 0xd3f6ff : 0x7ed2ff));
  for (const [x, z] of [[-22, -8], [22, -8], [22, 10]] as const) tube(m, [[x, 0, z], [x, 22, z], [x * 0.7, 27, z], [x * 0.4, 27, z]], 1.1, { ...iron, tint: 0x8d8996, cell: 3 }, { n: 8 });
  for (const side of ['n', 's'] as const) windows(m, r, side, 21, 2.6, 6.4, { every: 2, packed: low ? 0.05 : 0.35, lit: 0.9, tint: 0x9ddaef, skip: (u) => (side === 's' ? Math.abs(u) < 6 : Math.abs(u) < 12) });
  // It has never been told to stop, so it hasn't. Nobody took the rolls away, so it stacked them.
  for (const [x, z, h, yaw] of [[21.6, -9.4, 2.1, 1.57], [21.8, -4.6, 2.2, 1.6], [21.6, 0.4, 2, 1.55], [21.7, -7, 2.1, 1.59], [21.6, -2.2, 2, 1.56], [-7.2, -21.6, 2.1, 0.02], [-2.4, -21.8, 2.2, -0.03], [2.4, -21.6, 2, 0.02], [-4.8, -21.7, 2, 0], [0, -21.7, 2.1, 0.02], [-1.6, -18.9, 1.9, 0.12]] as const) {
    const up = [-7, -2.2].includes(z) || [-4.8, 0].includes(x);
    k.lapRoll(m, x, (z === -18.9 ? lies(x, z + 1) + 0.03 : lies(x, z) - 0.3) + (up ? 1.9 : 0), z, h, 4.4, { yaw, tint: up ? 0xddeeff : 0xb3c6e3 });
  }
  // The latest, right across the way in: two high and two deep, and one goes along behind them as behind a wall.
  for (const [x, y, z, h, yaw] of [[-19.1, 0, 15.5, 2.2, 0.02], [-19, 0, 17.7, 2.2, -0.02], [-19.2, 1.92, 16.6, 2.2, 0.01], [-14.5, 0, 15.6, 2.3, -0.01], [-14.4, 0, 17.8, 2.2, 0.03], [-14.6, 2, 16.7, 2.2, -0.03], [-9.9, 0, 15.8, 2.2, 0.03], [-9.8, 0, 17.9, 2.2, -0.04]] as const)
    m.at(x, (low ? 0.02 : 0.1) + y, z, yaw, () => {
      const ticket = (x < -16) !== !!y;
      k.lapRoll(m, 0, 0, 0, h, 4.4, { tint: y ? 0xeef6ff : 0xc4dcef, loose: false, tied: ticket });
      if (ticket) return;
      const q = h / 2;
      for (const u of [-1.75, -1.47, 1.08]) {
        tube(m, Array.from({ length: 17 }, (_, j): P => [u + 0.16 * Math.cos(j * tau / 16), q + (q + 0.04) * Math.cos(j * tau / 16), (q + 0.04) * Math.sin(j * tau / 16)]),
          0.067, { tex: 'twist', tint: y ? 0x405479 : 0x323146, solid: false }, { n: 5, caps: false });
      }
    });
  // A single caged loading lamp in the lane behind the rolls.
  m.bar([-14.8, 3.74, 23.36], [-14.8, 3.74, 21.84], 0.08, black, 6);
  turned(m, -14.8, 2.88, 21.84, [[0, 0.21], [0.72, 0.21]], 10, { tint: 0x9fdfff, glow: 1, solid: false });
  turned(m, -14.8, 3.57, 21.84, [[0, 0.48], [0.22, 0.099]], 10, black);
  for (let j = 0; j < 6; j++) m.at(-14.8, 2.83, 21.84, j * tau / 6, () => m.box(0, 0, 0.22, 0.044, 0.8, 0.042, black));
  m.lamp(-14.8, 3.16, 21.56, 0x78d7ff, 11, 3.42);
  // Everything red ends here: in under the rollers.
  if (!low) thread(m, [[-23.4, 0.2, 21.2], [-19, 0.24, 20.4], [-14, 0.24, 21.3], [-9, 0.24, 20.4], [-4, 0.22, 20], [-1.6, 0.16, 16.6], [-0.4, 0.08, 12.6], [0.7, 0.08, 9.4], [-0.2, 0.09, 6.2], [0.1, 0.1, 3.4], [0, 0.3, 2.5]], 0.07, 72);
  // It began with the wool. Then it had the plaster, as high as it could reach, and it has started on the brick.
  for (const [side, u, y, w, h] of [['w', 2, 3.6, 7, 5.6], ['w', -12, 3.2, 8, 6.8], ['s', -9, 3.4, 9, 5.4], ['s', 9, 3.8, 7, 7], ['e', 10, 3.4, 8, 6.2], ['n', 14, 3.6, 7, 6]] as const)
    along(m, r, side, () => {
      const q = chance(m, u, y, w);
      const flake = Array.from({ length: 13 }, (_, i): P => {
        const a = (i / 13) * tau,
          e = 0.72 + q() * 0.4;
        return [u + (Math.sin(a) * w * e) / 2, y + h / 2 + (Math.cos(a) * h * e) / 2, 0.04];
      });
      for (let i = 0; i < flake.length; i++) m.tri([u, y + h / 2, 0.04], flake[(i + 1) % flake.length], flake[i], { tex: 'brick', tint: 0x4d617a, solid: false, cell: 3 });
      // Five teeth to a comb.
      for (let i = 0; i < 4; i++) {
        const [x, v, l, a] = [u + (q() - 0.5) * w * 0.8, y + h * (0.2 + q() * 0.5), 1.6 + q() * 1.4, 0.4 + q() * 0.5];
        for (let j = 0; j < 5; j++) m.bar([x + j * 0.22, v, 0.05 + i * 0.013], [x + j * 0.22 + Math.sin(a) * l, v + Math.cos(a) * l, 0.05 + i * 0.013], 0.03, { ...dark, solid: false }, 3);
      }
    });
  // The wind main starts here, and goes west.
  duct(m, [[-22.9, 24, 21], [-15, 24, 20], [-6, 25.5, 14], [-2, 26, 6]], 1.3);
  m.lamp(0, 14, -17, low ? 0xc7ebfa : 0x81bdff, 34, 2.6);
  m.lamp(0, 9, -9, low ? 0xdae9ff : 0x75bcff, 18, 1.6);
  m.lamp(0, 22, 14, 0xb7dfff, 22, 1.4);
  k.light(m, r, -23, 5.6, 18.4, { kind: 'wall', color: 0x88ccff, yaw: Math.PI / 2, reach: 11, power: 1.9 });
  // Over the end of the rolls, where one comes round.
  k.light(m, r, -6.9, 0.2, 15, { kind: 'post', color: 0x88ccff, h: 2.6, yaw: 0.6, reach: 12, power: 2.2 });
  k.light(m, r, 17, 5, -22.6, { kind: 'wall', color: 0x88ccff, yaw: 0, reach: 12, power: 1.6 });
  // Its back to the day, its face to whoever comes in.
  r.mark('carder', 0, 0.03, 0, 0);
  // In front of it, clear of its hands. The fight asks for the patch by its own name, and found only the middle of the machine.
  for (const name of ['patch', 'dr-patch-blow']) r.mark(name, 0, 0.05, 6.8);
  r.mark('tr-notion-cushion', 2.1, 0.05, 7.6);
  portal(m, r, 'dr-10', { lamp: false });
  portal(m, r, 'dr-11', { lamp: false });
};

/* ---------- The Roving Belt ---------- */
/** The road of fleece, foot to head, and the wheel that ought to drive it. Its live half runs a hand's breadth above what is drawn here. */
export const RUN = { a: [25, 0.7, 0.3], b: [-22.4, 13.85, 0.3], wide: 7, hub: [-3, 9.8, 5.7], R: 3.4 } as const;
const belt: Shape = (m, r) => {
  const wave = swell(r),
    low = after(r),
    day = low ? 0xfff0da : 0xe8eeff,
    up = (x: number) => mix(RUN.a[1], RUN.b[1], (RUN.a[0] - x) / (RUN.a[0] - RUN.b[0])),
    // It has banked up on both sides of the foot, so that one gets on from anywhere there.
    ground: Ground = (x, z) => {
      const y = 0.5 + 0.5 * wave(x, z, 9) + 2.4 * hump(x, z, -24, 0, 18, 24) + 1.6 * hump(x, z, 8, 10, 26, 8) + 2.5 * hump(x, z, 17, -5.6, 10, 8) + 1.2 * hump(x, z, 19, 7, 8, 7) - (Math.abs(x + 9) < 3 ? smooth(-6, -10, z) : 0) - 1.6 * smooth(23, 28, x);
      return Math.max(0.03, Math.abs(z - 0.3) < 4 && x < 25.6 ? Math.min(y, up(x) - 0.55) : y);
    },
    road: P[] = [25, 13, 1, -11, -22.4].map((x) => [x, up(x) - 0.06, 0.3]);
  r.floor({ ...boards, tint: 0x7a6e6c });
  skirt(m, r);
  const lies = land(m, r, ground, { step: 2.2, ways: low ? [] : [track([[-9, 0, -11.6], [-8.4, 0, -7.6], [-3, 0, -5.8], [5, 0, -6.4], [13, 0, -6], [17, 0, -4.9]], 2)] });
  r.walls({ ...thick, tint: 0xb09c92 }, { reveal: old });
  r.ceiling(soot, { y: 43 });
  for (const x of [-24, -8, 8, 24]) girder(m, [x, 42.6, -11.4], [x, 42.6, 11.4], 1.6, { every: 2.6 });
  windows(m, r, 'n', 14, 3, 18, { packed: low ? 0.05 : 0.16, lit: 1, tint: day, skip: (x) => x < 2 || x > 16 });
  // Roving, hung up to air and never taken in: from the rails under the roof to the floor, all down both sides. It hides the walls, but for one place where the
  // rail has come down, and it has been drawn back for the doors.
  for (const s of [-1, 1]) {
    const n = 112,
      Z = s * 10.7,
      X = (i: number) => mix(-29.2, 29.2, i / n),
      parted = (x: number) => (s < 0 ? Math.max(0, 1 - Math.abs(x + 9) / 5.4) : 0),
      torn = (x: number) => (s < 0 ? smooth(1, 4, x) * (1 - smooth(15, 18.5, x)) : 0.9 * smooth(-19.6, -21.4, x)),
      hem = (i: number) => {
        const x = X(i),
          rag = 0.5 * Math.sin(i * 2.3) + 0.35 * Math.sin(i * 5.1);
        return Math.max(ground(x, Z) - 0.1, 7.6 * Math.min(1, 1.7 * parted(x)) ** 0.7, torn(x) * (s < 0 ? 31 + 3 * Math.sin(x * 0.9) : 25) + rag * (torn(x) > 0.1 ? 1.4 : 0));
      },
      at = (i: number, t: number): P => {
        const lo = hem(i),
          // Deep folds, that run together a little towards the rail.
          fold = Math.sin(i * 0.29 + s * 2 + t * 3.4),
          deep = 0.58 * Math.sin(i * 1.72 + 1.3 * Math.sin(i * 0.31) + fold) * (1 - 0.34 * t),
          sweep = (1 - t) * Math.sin(3.5 * t + s) * Math.sin(i * 0.21);
        return [X(i) + 1.54 * sweep, mix(lo, 37, t), Z - s * (0.62 + deep + fold * 0.43 + (lo < 5 ? 1.46 * (1 - smooth(0, 0.18, t)) : 0))];
      },
      rows = [0, 0.037, 0.11, 0.24, 0.42, 0.71, 1],
      ink = (i: number, t: number) => {
        const f = (1 + Math.sin(i * 1.72 + 1.3 * Math.sin(i * 0.31) + Math.sin(i * 0.29 + s * 2 + t * 3.4))) / 2,
          blue = 0.5 + 0.5 * Math.sin(0.29 * i + s * 2 + t * 3.4);
        return shade(blue < 0.38 ? 0xa3abd3 : 0xfff2de, (0.58 + 0.42 * f) * (0.66 + 0.34 * blue));
      };
    for (let i = 0; i < n; i++)
      for (let j = 1; j < rows.length; j++) {
        const [t0, t1] = [rows[j - 1], rows[j]],
          q = [[i, t0], [i + 1, t0], [i + 1, t1], [i, t1]] as [number, number][],
          p = q.map(([a, t]) => at(a, t));
        m.quad(p[0], p[1], p[2], p[3], { tex: 'roving', tint: 0xffffff, glow: 0.2, solid: false, double: true, cell: 99 }, q.map(([a], e) => [(a * 58.4) / n / 3, p[e][1] / 3]), { tint: q.map(([a, t]) => ink(a, t)) });
      }
    for (const [x0, x1] of s < 0 ? [[-29.4, 1.6], [17.4, 29.4]] : [[-19.8, 29.4]]) m.bar([x0, 37, Z - s * 0.4], [x1, 37, Z - s * 0.4], 0.12, dark, 6);
  }
  // The last take-up wheel, over the breach where the six strands leave the mill.
  along(m, r, 'w', () => {
    const [y0, y1, w] = [14.6, 30, 7.4],
      rim = Array.from({ length: 19 }, (_, i): [number, number] => {
        const t = i / 18,
          a = Math.PI * t,
          e = 1 + 0.05 * Math.sin(i * 2.7) + 0.04 * Math.sin(i * 5.3);
        return [Math.cos(a) * w * e * (1 + 0.12 * Math.sin(a * 3)), mix(y0, y1, Math.sin(a) ** 0.6 * e * 0.96)];
      }),
      edge = [...rim.slice(1, -1), [-w * 0.94, y0], [0, y0 - 0.7], [w * 0.94, y0]] as [number, number][];
    for (let i = 0; i < edge.length; i++) {
      m.tri([0, 21, 0.04], [...edge[i], 0.04], [...edge[(i + 1) % edge.length], 0.04], { tint: day, glow: 1, solid: false, cell: 99 });
    }
    // The axle stands out from the wall. Eight tapering spokes, a grooved rim
    // and the broken driving band hanging off one side of it.
    const cy = 21.7, radius = 5.04;
    for (const side of [-1, 1]) {
      const u = 6.8 * side;
      m.box(u, 15, 0.48, 0.41, 14, 0.89, black);
      beam(m, [u, 17.4, 0.62], [0, cy, 1.1], 0.28, 0.44, black);
      beam(m, [u, 27.1, 0.62], [0, cy, 1.1], 0.28, 0.44, black);
    }
    m.bar([0, cy, 0.1], [0, cy, 3.34], 0.58, black, 12);
    flange(m, 0, cy, 1.35, radius - 0.51, 1.04, 0.52, black);
    for (const z of [1.3, 2.33]) flange(m, 0, cy, z, radius - 0.19, 0.18, 0.34, copper);
    for (let i = 0; i < 8; i++) {
      const a = (i + 0.21) * tau / 8;
      m.bar([0, cy, 1.92], [Math.sin(a) * 4.73, cy + Math.cos(a) * 4.73, 1.92], 0.36, black, 6, 0.15);
    }
    flange(m, 0, cy, 1.41, 0.48, 1.33, 0.64, black, 18);
    flange(m, 0, cy, 2.71, 0.53, 0.19, 0.42, copper, 18);
    const band: P[] = [[-5.04, 16.9, 1.9], [-5.04, cy, 1.9]];
    for (let i = 1; i <= 20; i++) band.push([-5.07 * Math.cos(i * Math.PI / 20), cy + 5.07 * Math.sin(i * Math.PI / 20), 1.91]);
    band.push([5.32, 19.54, 1.89], [5.64, 17.03, 1.96], [6.61, 16.36, 1.4], [7.06, 16.92, 0.76]);
    for (let i = 1; i < band.length; i++) {
      const a = band[i - 1], b = band[i], edge = ([x, y, z]: P): P => [x, y, z + 0.37];
      m.quad(a, b, edge(b), edge(a), { ...old, solid: false, double: true });
    }
    // The bricks at its edge, black against it.
    for (let i = 0; i < edge.length; i++) {
      const [a, b] = [edge[i], edge[(i + 1) % edge.length]];
      beam(m, [a[0], a[1], 0.2], [b[0], b[1], 0.2], 0.5 + 0.3 * ((i * 7) % 3), 0.64 + 0.03 * (i % 5), deco({ ...thick, tint: 0x54485a }));
    }
  });
  m.lamp(-24, 25, 0, day, 34, 3);
  m.lamp(-10, 17, 0, day, 26, 1.6);
  // The road of fleece, on trestles, and the drum it goes over at each end.
  k.belt(m, road, 7);
  // The frame it runs in.
  for (const q of [-1, 1]) beam(m, [RUN.a[0], up(RUN.a[0]) - 0.4, 0.3 + q * 3.62], [RUN.b[0], up(RUN.b[0]) - 0.4, 0.3 + q * 3.62], 0.14, 0.66, { ...old, tint: 0x8d7f78 });
  // Cast shoes and oil lamps bracket the rising fleece. Keep the handholds clear.
  for (const x of [20, 10, 0, -10, -20]) {
    for (const s of [-1, 1]) m.at(x, up(x), 0.3 + s * 4.22, 0, () => {
      m.box(0, -0.83, 0, 0.68, 1.12, 0.33, black);
      m.bar([0, -0.31, 0], [0, -0.31, -s * 0.8], 0.2, black, 8);
      m.bar([0, -0.3, -s * 0.12], [0, -0.3, -s * 0.24], 0.12, copper, 6);
      m.box(0, 0.29, 0, 0.59, 0.08, 0.35, copper);
    });
    const z = 0.3 + (x % 20 ? 4.22 : -4.22);
    m.bar([x, up(x) + 0.3, z], [x, up(x) + 1.6, z], 0.071, black, 6);
    turned(m, x, up(x) + 1.38, z, [[0, 0.19], [0.38, 0.21]], 8, { tint: 0xffcb73, glow: 1, solid: false });
    turned(m, x, up(x) + 1.75, z, [[0, 0.33], [0.17, 0.09]], 8, black);
    m.lamp(x, up(x) + 1.58, z, 0xffaf54, 10, 2.7);
  }
  // And the board along its edge, that one takes hold of.
  for (const q of [-1, 1]) beam(m, [RUN.a[0], up(RUN.a[0]) - 0.04, 0.3 + q * 3.86], [RUN.b[0], up(RUN.b[0]) - 0.04, 0.3 + q * 3.86], 0.62, 0.1, { ...old, tint: 0xa08f84, foot: 0 });
  for (const [x, y] of [16, 4, -10, -20].map((q) => [q, up(q)] as const)) {
    for (const s of [-1, 1]) beam(m, [x, 0.1, 0.3 + s * 4.6], [x, y - 0.5, 0.3 + s * 3.1], 0.4, 0.5, { ...old });
    beam(m, [x, y - 0.9, -3.7], [x, y - 0.9, 4.3], 0.46, 0.5, { ...old });
  }
  // The one at its foot is let into the floor: one steps on to it from the door.
  k.roller(m, 25.4, -0.06, 0.3, 1.4, 7.6, { yaw: Math.PI / 2, stand: false });
  k.roller(m, -22.6, 12.2, 0.3, 2.8, 7.6, { yaw: Math.PI / 2, stand: false });
  // At its head it was split into ropes, and they went out over the sill, one for every wheel in the Creel.
  for (let i = 0; i < 6; i++) {
    const z = -2.7 + i * 1.15;
    tube(m, c.spline([[-22.6, 13.95, z], [-24.4, 14.14, z + 0.3 * Math.sin(i * 2)], [-26.6, 14.12, z + 0.5 * Math.sin(i * 3.1)], [-28.4, 14.2, z * 0.9], [-29.2, 15.1, z * 0.85], [-29.56, 15.3, z * 0.85], [-30, 15.3, z * 0.85]], 14), 0.15, deco({ tex: 'roving', tint: 0xf6f0ea, uv: 1 }), { n: 5 });
  }
  // A comb on the sill. The six ropes pass through its teeth and vanish into the light.
  for (let i = 0; i <= 6; i++) {
    const z = (-3.275 + i * 1.15) * 0.85;
    m.box(-29.24, 13.82, z, 0.28, 1.93, 0.14, deco(old));
  }
  m.box(-29.24, 15.7, 0.15, 0.32, 0.19, 6.12, deco(old));
  gallery(m, [-29.3, 14, 0.3], [-23.2, 14, 0.3], 9, { hold: 'post', floor: ground, rail: '' });
  gallery(m, [-26.7, 14, 4.6], [-26.7, 14, 11.3], 3.34, { hold: 'post', floor: ground, rail: 'lr' });
  // One frame for both stages. The carrier's chute is beside the older walk, clear of its headroom.
  const oak: Coat = { ...old, tint: 0x945e40, foot: 0 };
  m.box(-24.83, 18.22, 10.81, 7.14, 0.28, 2.38, oak);
  for (const x of [-28.22, -25.22, -21.42]) {
    const y = x < -25 ? 14 : ground(x, 9.87) - 0.5;
    m.box(x, y, 9.87, 0.25, 18.01 - y, 0.26, dark);
    m.box(x, 17.92, 10.78, 0.3, 0.32, 2.4, dark);
    beam(m, [x, 16.9, 9.87], [x, 17.95, 11.31], 0.19, 0.22, dark);
  }
  // A guard catches the first stride through the wicket and turns it onto the slide.
  rail(m, [-28.23, 18.5, 9.72], [-25.15, 18.5, 9.72]);
  rail(m, [-21.43, 18.5, 9.72], [-21.43, 18.5, 11.45]);
  // A crosshead seated on the roller deck at one end and a pair of uprights at the other.
  m.box(-23.16, 13.69, 4.65, 3.88, 0.3, 1.04, oak);
  for (const x of [-24.93, -21.42]) {
    const y = ground(x, 4.8) - 0.55;
    m.box(x, y, 4.8, 0.26, 13.73 - y, 0.26, dark);
    beam(m, [x, 13.85, 4.55], [x, 18.31, 9.84], 0.22, 0.38, dark);
  }
  // Its edges stop short of the uprights' outer faces.
  beam(m, [-23.21, 13.91, 4.56], [-23.21, 18.37, 9.76], 3.62, 0.24, oak);
  for (const x of [-24.94, -23.42, -21.46]) beam(m, [x, 14.06, 4.45], [x, 18.52, 9.65], 0.11, 0.23, dark);
  for (let i = 1; i < 14; i++) {
    const t = i / 14;
    m.box(-24.18, 13.96 + 4.46 * t, 4.46 + 5.2 * t, 1.44, 0.17, 0.15, { ...boards, tint: 0xe5bb82, solid: false });
  }
  for (const x of [-23.02, -22.43, -21.86]) beam(m, [x, 14, 4.48], [x, 18.46, 9.68], 0.56, 0.04, deco({ ...boards, tint: 0xd09865 }));
  // And with the lint out of the air there is an evening behind it.
  if (low) for (const x of [-27.6, -25.9]) dusk(m, [x, 4.9], [x + 0.5, 11], 1.3, 14);
  // What it carried, and where it was put on.
  cans(m, [[26.6, 0.05, -5.4], [25.4, 0.05, -5.9], [27.6, 0.05, -6.3], [26.4, 0.05, -7]]);
  // Whoever came up from the Creel went to look for the end of the road, along under it, and has left a lamp on the way.
  k.light(m, r, -6.98, lies(-6.98, -4.57), -4.57, { kind: 'post', h: 2.2, yaw: 2.9, reach: 9, power: 3.1 });
  // A can as high as a door, on its side, and what was coiled up in it.
  c.tilted(m, -3.2, lies(-4.6, -3.8) + 1.1, -3, -0.75, 0, Math.PI / 2 + 0.06, () => {
    turned(m, 0, 0, 0, [[0, 1.2], [0.1, 1.28], [0.2, 1.2], [1.7, 1.2], [1.75, 1.26], [1.85, 1.2], [3.3, 1.2], [3.4, 1.3], [3.3, 1.12]], 14, { ...iron, tint: 0xc08a70 }, { caps: false });
    turned(m, 0, 0.4, 0, [[0, 1.14], [2.4, 1.1], [2.75, 0.9], [2.9, 0.5], [2.94, 0.05]], 12, { tex: 'roving', tint: 0xffffff, glow: 0.22, solid: false }, { caps: false });
  });
  // Three ends of it, let fall in loops, and the last of each has gone under.
  for (let i = 0; i < 3; i++) {
    const mouth: P = [-5.5, lies(-5.5, -5.3) + 0.7 + i * 0.22, -5.4 + i * 0.12],
      loops = Array.from({ length: 55 }, (_, j): P => {
        const t = j / 54,
          a = t * tau * 2.12 + i * 1.9,
          x = mix(-6.1, -11.2, t) + Math.cos(a) * (0.88 + 0.21 * i) * Math.min(1, t * 5),
          z = mix(-6, -6.7 - i * 0.5, t) + Math.sin(a) * (0.6 + 0.25 * i) * Math.min(1, t * 5);
        return [x, lies(x, z) + 0.03 + 0.02 * i + 0.03 * Math.sin(a) - 0.4 * smooth(0.93, 1, t), z];
      });
    // Low enough on the floor to be stepped over.
    // The few inches still pinched in the mouth are much thinner than the coils.
    tube(m, [mouth, c.mixP(mouth, loops[2], 0.68), ...loops.slice(2)], (t) => 0.027 + 0.041 * smooth(0.05, 0.16, t), deco({ tex: 'roving', tint: 0xffffff, glow: 0.22, uv: 1 }), { n: 6 });
  }
  // The longest of them somebody has picked up by its end, and drawn after them to the foot of the road. They stood their lamp there.
  tube(m, c.spline(([[-6.4, -6.2], [-6.8, -7.4], [-5.4, -8], [-3, -7.5], [-0.4, -7.2], [2.4, -6.6], [5, -7], [8, -6.4], [11, -6.6], [14, -5.9], [16.6, -5.2], [18.4, -4.2], [19, -3.4]] as const).map(([x, z]): P => [x, lies(x, z) + 0.07, z]), 60), 0.11, deco({ tex: 'roving', tint: 0xffffff, glow: 0.22, uv: 1 }), { n: 6 });
  k.light(m, r, 18.2, lies(18.2, -5.2), -5.2, { kind: 'post', h: 2.4, yaw: -0.5, reach: 11, power: 2.4 });
  k.lapRoll(m, 21, ground(21, -7), -7.6, 1.7, 3, { yaw: 0.3, trod: true });
  k.lapRoll(m, 20.4, ground(20.4, -9.4), -9.8, 1.7, 3, { yaw: 0.2, trod: true });
  skep(m, -28.4, 14, 5.6, 0.3);
  // What the drive wheel hangs on, and the shaft that still goes round in it.
  const [hx, hy, hz] = RUN.hub;
  beam(m, [hx - 1.4, 0.1, hz + 1.3], [hx, hy, hz + 1.1], 0.4, 0.5, { ...old });
  beam(m, [hx + 1.4, 0.1, hz + 1.3], [hx, hy, hz + 1.1], 0.4, 0.5, { ...old });
  tube(m, [[hx, hy, hz + 0.5], [hx, hy, 11.4]], 0.16, dark, { n: 7 });
  r.mark('hub', hx, hy - 1.3, hz - 1.4);
  k.light(m, r, -26.7, 18.2, 10.4, { drop: 0.55, reach: 10, power: 1.8 });
  portal(m, r, 'dr-eye', { lamp: false });
  // Seen through the hoop over the stove as soon as the shutter goes up.
  beam(m, [-26.4, 22.16, 11.5], [-26.4, 22.16, 9.16], 0.16, 0.22, dark);
  beam(m, [-26.4, 22.16, 9.53], [-26.4, 23.4, 11.5], 0.13, 0.16, dark);
  k.light(m, r, -26.4, 22.08, 9.6, { kind: 'hang', drop: 1.06, color: 0xffe0a0, power: 3, reach: 8 });
  k.light(m, r, 22, 10, -6, { drop: 3, reach: 14, power: 1.7 });
  m.lamp(14, 14, 0, day, 26, 1.3);
  for (const d of ['dr-11', 'dr-12', 'cr-belt']) portal(m, r, d, { lamp: d === 'cr-belt' });
};

/* ---------- The Warm Vent ---------- */
const vent: Shape = (m, r) => {
  const Y = 20,
    R = 4.6,
    red: Coat = { tex: 'brick', tint: 0xa8685a, solid: 'stone', foot: 0.2 },
    wave = swell(r),
    // A multiple of eight, so that a spoke runs into each corner: with twenty the floor went straight across them and left four holes.
    n = 48;
  // The flue of the Dyeworks' boilers, with one floor of the mill let in round its lip.
  r.walls(red, { reveal: old });
  r.floor({ tex: 'slab', tint: 0x7a5a52, solid: 'stone' });
  skirt(m, r);
  r.ceiling(soot, { y: 47 });
  const lip = (a: number, q: number): P => [Math.sin(a) * q, 0, Math.cos(a) * q],
    out = (a: number): P => {
      const s = 13.4 / Math.max(Math.abs(Math.sin(a)), Math.abs(Math.cos(a)));
      return [Math.sin(a) * s, 0, Math.cos(a) * s];
    },
    // Where nobody lets it lie: from the door past the hole to where the herd sleeps, one way, as wide as the widest of them.
    worn = c.spline([[-15, 0, -2.7], [-12.6, 0, -2.7], [-9.6, 0, -1.9], [-7.6, 0, 0.6], [-6.4, 0, 3.6], [-4.4, 0, 6.6], [-2.4, 0, 8.6]], 40) as P[],
    /** How far into the lint a point is, below 0 on the bare stone. The warm air goes the same way as they do; on the other sides it lies up against the iron. */
    into: Ground = (x, z) => {
      const q = Math.hypot(x, z),
        lee = smooth(-0.1, 0.9, (-x * 0.86 + z * 0.5) / (q || 1));
      let way = 99;
      worn.forEach((p, i) => (way = Math.min(way, Math.hypot(x - p[0], z - p[2]) - mix(1.45, 1.15, smooth(0, 16, i)) - 0.5 * smooth(28, 40, i))));
      // Nothing about it is regular but the hole.
      const rough = 0.34 * wave(x, z, 2.7) + 0.2 * wave(z + 5, x - 3, 1.1);
      const [a, b] = [way + rough * smooth(-13.2, -11, x), q - 5.4 - mix(-1.7, 0.6, lee) + rough * lee],
        both = Math.max(0, 1.5 - Math.abs(a - b)) / 1.5;
      // Between the two no spit of it stays lying.
      return Math.min(a, b) - both * both * 0.375 * lee;
    },
    deep: Ground = (x, z) => {
      const q = Math.hypot(x, z),
        d = into(x, z);
      if (d <= 0 || q < 5.1) return Math.min(d, q - 5.1);
      // Hollows, the shape of whoever sleeps there.
      const nest = hump(x, z, 7.6, 4.4, 4, 4) + hump(x, z, -2, 9.6, 4, 4),
        wall = 13.4 / Math.max(Math.abs(x), Math.abs(z), 0.01),
        lies = mix(0.25, 0.5 + 0.5 * wave(x, z, 6) - 0.4 * nest, smooth(5.2, 9.6, q)) + 0.9 * Math.min(1, Math.max(0, (q - 9.6) / (q * wall - 9.6))),
        door = smooth(1.2, 4.2, Math.hypot(x + 13.4, z + 2.7));
      return Math.min(mix(0.1 * smooth(0, 0.9, d), Math.max(0.1, lies), smooth(0.1, 2.3, d) * mix(0.35, 1, door)) + 0.004, q - 5.1);
    };
  for (let i = 0; i < n; i++) {
    const a = (i / n) * tau,
      b = ((i + 1) / n) * tau,
      p = lip(a, R),
      q = lip(b, R),
      u = out(a),
      v = out(b);
    // Keep the stone continuous even where the snow covers it.
    const ring = [lip(a, R), lip(a, 6.6), lip(a, 9.6), out(a)],
      next = [q, lip(b, 6.6), lip(b, 9.6), v];
    for (let j = 0; j < 3; j++) {
      const [e, f] = [ring[j], next[j + 1]];
      let seen = !j;
      for (let g = 0; g <= 6 && !seen; g++) for (const w of [0, 0.5, 1]) if (into(mix(e[0], ring[j + 1][0], g / 6) * (1 - w) + mix(next[j][0], f[0], g / 6) * w, mix(e[2], ring[j + 1][2], g / 6) * (1 - w) + mix(next[j][2], f[2], g / 6) * w) < 0.5) seen = true;
      // In small pieces, or a corner that lies under the lint pulls its shadow half across what doesn't.
      m.quad(...([e, ring[j + 1], f, next[j]].map((p): P => [p[0], Y, p[2]]) as [P, P, P, P]), { tex: 'slab', tint: 0xa08078, solid: 'stone', cell: seen ? 0.7 : 3 }, [e, ring[j + 1], f, next[j]].map((p): [number, number] => [p[0] / 3, -p[2] / 3]));
    }
    // Its throat, and the vault that carries the floor.
    m.quad([q[0], Y - 3, q[2]], [p[0], Y - 3, p[2]], [p[0], Y, p[2]], [q[0], Y, q[2]], { ...red, cell: 2 });
    m.quad([v[0], Y - 7, v[2]], [u[0], Y - 7, u[2]], [p[0], Y - 3, p[2]], [q[0], Y - 3, q[2]], { ...red, cell: 3 });
  }
  // One sheet, and it goes on under the brick on every side: nobody slips down between the two.
  sheet(m, [-13.95, -13.95, 13.95, 13.95], Y, deep);
  // What came off somebody on the way through.
  const loose = chance(m, 4, Y, 9);
  for (let i = 0, n = 0; i < 400 && n < 22; i++) {
    const p = worn[4 + Math.floor(loose() * 35)],
      [x, z] = [p[0] + (loose() - 0.5) * 4, p[2] + (loose() - 0.5) * 4],
      d = into(x, z);
    if (d > -0.12 || d < -0.75 || Math.hypot(x, z) < 5.7 || x < -12.6) continue;
    const s = 0.07 + 0.2 * loose() ** 2;
    clod(m, x, z, s, s * 0.38, () => Y, loose);
    n++;
  }
  // Round the hole an iron hoop, in eight lengths, riveted down, and the rail stands on that.
  const cast: Coat = { ...iron, tint: 0x6f6670, solid: false, cell: 1.4 },
    hoop: [number, number][] = [[R + 0.78, 0.02], [R + 0.72, 0.12], [R + 0.06, 0.15], [R - 0.05, 0.09], [R - 0.05, -0.5]];
  for (let i = 0; i < n; i++) {
    const [a, b] = [(i / n) * tau, ((i + 1) / n) * tau],
      on = (t: number, [q, h]: [number, number]): P => [Math.sin(t) * q, Y + h, Math.cos(t) * q];
    for (let j = 1; j < hoop.length; j++) m.quad(on(a, hoop[j - 1]), on(b, hoop[j - 1]), on(b, hoop[j]), on(a, hoop[j]), cast);
    const t = (a + b) / 2;
    if (i % 2) for (const q of [R + 0.14, R + 0.62]) m.at(Math.sin(t) * q, Y + 0.12, Math.cos(t) * q, t, () => m.box(0, 0, 0, 0.09, 0.06, 0.09, { ...cast, tint: 0x9a8f96 }, 'b'));
    if (i % 6 === 0) m.at(Math.sin(a) * (R + 0.39), Y + 0.1, Math.cos(a) * (R + 0.39), a, () => m.box(0, 0, 0, 0.34, 0.08, 0.74, { ...cast, tint: 0x5c5560 }, 'b'));
  }
  // The mouth of it, a long way up, with the sky in it. The mill's columns come down on the ring, and carry the arms.
  c.daylight(m, r, 0, 46.8, 0, 9, 9, { down: 24, color: 0xe6e4f6, power: 1.7, n: 2 });
  for (const [x, z] of [[-8.6, -8.6], [8.6, -8.6], [8.6, 8.6], [-8.6, 8.6]] as const) turned(m, x, Y, z, [[0, 0.62], [0.5, 0.6], [0.7, 0.4], [14, 0.36], [14.6, 0.7], [15, 0.72]], 8, { ...iron, tint: 0x7c7076, cell: 2 });
  for (const s of [-1, 1]) {
    girder(m, [-13.3, Y + 15.4, s * 8.6], [13.3, Y + 15.4, s * 8.6], 1.2, { every: 2.4 });
    // Yarn, dyed down there and dried up here, on poles between the columns. The near ends have gone the colour of the lint.
    const rail = Y + (s < 0 ? 6.3 : 5.4);
    dye.hanks(m, [s * 8.6, rail, -8.5], [s * 8.6, rail, 8.5], { long: s < 0 ? 3.1 : 2.92, each: 0.72, dyes: s < 0 ? ['red', 'yellow'] : ['yellow', 'blue', 'red'] });
  }
  dye.hanks(m, [8.5, Y + 6.5, -8.6], [-8.5, Y + 6.5, -8.6], { long: 2.4, each: 0.8, dyes: ['blue', 'red', 'yellow'] });
  // A kerb and a rail round the hole, for as far as people leant on it.
  for (let i = 0; i < 14; i++) {
    const a = ((i + 2.6) / 20) * tau,
      p = lip(a, R + 0.35),
      q = lip(a + tau / 20, R + 0.35);
    if (i === 6 || i === 7) continue;
    m.bar([p[0], Y - 0.1, p[2]], [p[0], Y + 1.05, p[2]], 0.05, dark, 5);
    turned(m, p[0], Y + 0.13, p[2], [[0, 0.17], [0.05, 0.16], [0.09, 0.09], [0.2, 0.07]], 7, { ...cast, tint: 0x5c5560 }, { caps: false });
    if (i < 13 && i !== 5) m.bar([p[0], Y + 1.02, p[2]], [q[0], Y + 1.02, q[2]], 0.04, { ...dark, tint: 0xa79a94, solid: false }, 5);
  }
  // Up through the floor and away under the mill: what keeps the needle room's pipes warm.
  for (const [x, z, R0] of [[12.6, -12.6, 0.62], [11, -12.8, 0.4], [-12.8, 12.6, 0.5]] as const) dye.pipe(m, [[x, 0.2, z], [x, Y + 4, z], [x, Y + 13, z], [x, 46, z]], R0, { tint: 0xa87a64 });
  dye.pipe(m, [[12.6, Y + 9, -12.4], [12.6, Y + 9, -2], [12.6, Y + 9, 8], [12.6, Y + 9, 13.2]], 0.34, { valve: 1, tint: 0xa87a64, hang: 3 });
  // Three arms across the hole, high up, and a chain down the middle of it.
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * tau + 0.3;
    const [x, , z] = out(a);
    beam(m, [x, Y + 11, z], [0, Y + 9, 0], 0.4, 0.6, { ...old });
  }
  // The copper hood gathers steam for the drying room. Leave the bell open to
  // the sky and the release ring visible below it even when the shutters drop.
  const hood: [number, number][] = [[3.54, 4.92], [3.83, 4.91], [3.97, 4.52], [4.18, 4.51], [4.81, 3.35], [6.98, 2.43], [8.21, 2.24], [8.25, 2.51], [8.59, 2.51], [8.66, 2.22], [11.4, 2.22]];
  turned(m, 0, Y, 0, hood, 48, { tex: 'stainedcopper', tint: 0xd57c46, solid: false, double: true }, { caps: false });
  for (let i = 0; i < 12; i++) {
    const a = i * tau / 12;
    tube(m, hood.slice(0, 7).map(([h, q]): P => [Math.sin(a) * q, Y + h, Math.cos(a) * q]), 0.096, black, { n: 6 });
    m.bar([2.26 * Math.sin(a), Y + 8.6, 2.26 * Math.cos(a)], [4.49 * Math.sin(a), Y + 3.97, 4.49 * Math.cos(a)], 0.046, copper, 6);
  }
  for (const [h, q, w] of [[3.52, 4.91, 0.17], [3.91, 4.79, 0.085], [8.36, 2.53, 0.114], [11.4, 2.23, 0.14], [0.11, 4.61, 0.072]]) {
    tube(m, c.ring(0, Y + h, 0, q, { n: 48 }), w, copper, { n: 6, caps: false });
  }
  turned(m, 0, Y + 3.54, 0, [[0, 4.86], [0.26, 4.85], [0.37, 4.49]], 48, { tint: 0xff923d, glow: 0.95, solid: false }, { caps: false, inner: true });
  for (let j = 0; j < 13; j++) m.at(0, Y + 5.28 + j * 0.3, 0, j % 2 ? 0.31 : 1.88, () => {
    tube(m, Array.from({ length: 11 }, (_, i): P => [Math.sin(i * tau / 10) * 0.119, Math.cos(i * tau / 10) * 0.222, 0]), 0.042, j % 3 === 0 ? copper : black, { n: 5, caps: false });
  });
  m.lamp(2.8, Y + 3.4, -0.8, 0xffaf60, 12, 2.8);
  // Where the lid hangs, and the breath under it: enough to lift somebody small, not enough to hold them.
  r.mark('lid', 0, Y, 0);
  m.zone('updraft', 0, 0.4, 0, 9, Y - 0.6, 9, { force: 74 });
  // The other way at it: a perch by the pulley, for whoever can go up a wall. Three goes up the brick beside it, by the rungs, and across: right under it
  // it would only be a roof.
  m.box(1.9, Y + 5.1, -12.4, 3.2, 0.3, 2, { ...old });
  for (const s of [-1, 1]) m.bar([1.9 + s * 1.4, Y + 5.1, -11.6], [1.9 + s * 1.4, Y + 3.5, -13.3], 0.08, dark, 5);
  for (let y = Y + 4.4; y < Y + 8; y += 0.5) m.bar([-0.4, y, -13.26], [0.4, y, -13.26], 0.04, { ...dark, solid: false }, 4);
  r.mark('weight', 1.9, Y + 5.4, -12.6);
  warmth(m, 0, Y - 2, 0, 17);
  m.lamp(0, 9, 0, 0xff4a2a, 24, 3);
  m.lamp(0, Y + 0.6, 0, 0xff5030, 11, 3);
  m.lamp(0, Y + 9, 0, 0xc8d4ff, 24, 1.6);
  r.halo(0, Y - 0.6, 0, 0xff4a2a, 8, 0.75);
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
  // White heat along the joints of the grate, beneath the pull chain.
  for (let i = 0; i < 4; i++) m.at(0, 0, 0, i * tau / 4, () => {
    m.box(0, 0.032, 3.54, 7.28, 0.116, 0.2, black);
    for (let j = -4; j <= 4; j++) {
      m.box(j * 0.74, 0.149, 3.54, 0.59, 0.022, 0.08, { tint: 0xff7e36, glow: 1, solid: false });
      m.box(j * 0.74, 0.122, 3.71, 0.13, 0.1, 0.31, copper);
    }
  });
  m.lamp(-0.55, 1.65, 0.36, 0xff6d2e, 10, 3.7);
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
