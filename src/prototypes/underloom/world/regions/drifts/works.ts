/** The working floors under all that: the old mill with its attic window, the drum shop, the store with the coats, the picker hall, and a loft of lost things. */
import type { Shape } from '../../types';
import { cloakroom, packingCase } from './cloakroom';
import { picker } from './picker';
import {
  after, along, beam, boards, c, chance, columns, dark, deco, duct, flange, flight, gallery, girder, hump, iron, k, land, lineShaft, mix, mixP, old, pane, portal, pressed, rail, shade, skirt, smooth, dusk, sunlit, swell, tau, thread, track, trail, tube, turned, warmth, windows, wound,
  type Coat, type Ground, type Mason, type P,
} from './mill';
import { bench, boots, cans, clock, desk, dial, mitts, notices, scales, skep } from './dress';
import { stopped } from './stopped';

const gilt: Coat = { tex: 'iron', tint: 0xffb458, glow: 0.21, solid: false, cell: 99 };
const sooty: Coat = { ...old, tint: 0x6e6264 },
  brown: Coat = { tex: 'brick', tint: 0xa58a7a, solid: 'stone', foot: 0.35 };
/** A floor of boards on joists, with its thickness and what is under it. */
function storey(m: Mason, x0: number, x1: number, z0: number, z1: number, y: number, o: { coat?: Coat; joists?: boolean; skip?: string } = {}) {
  const w = x1 - x0,
    d = z1 - z0,
    x = (x0 + x1) / 2,
    z = (z0 + z1) / 2;
  m.box(x, y - 0.22, z, w, 0.22, d, { ...sooty, cell: 2.6 }, o.skip ?? '', o.coat ?? { ...boards, tint: 0x9a8c86 });
  // A beam under every edge: a floor has a side to it.
  for (const q of [z0 + 0.07, z1 - 0.07]) m.box(x, y - 0.64, q, w, 0.42, 0.18, deco(sooty), 't');
  for (const q of [x0 + 0.07, x1 - 0.07]) m.box(q, y - 0.64, z, 0.18, 0.42, d - 0.36, deco(sooty), 't');
  if (o.joists ?? true) c.joists(m, [x0 + 0.3, y - 0.22, z0], [x1 - 0.3, y - 0.22, z0], d, sooty, { every: 2, h: 0.32 });
}

/* ---------- The Buried Mill ---------- */
const mill: Shape = (m, r) => {
  const low = after(r),
    A = 18,
    B = 9,
    // Down here it has come in under everything, but for where somebody goes: from the door by the flue to the stove, and round the heap to the feeder.
    trod = [track([[18, 0, 11.3], [13, 0, 11.6], [7.5, 0, 15.6], [-4, 0, 17], [-15, 0, 17.4]], 3.4), track([[13, 0, 11.6], [11, 0, 5], [9.6, 0, -3], [4, 0, -9.6], [-3.7, 0, -11.6], [-3.7, 0, -22]], 3.2)],
    wave = swell(r),
    heap: Ground = (x, z) => {
      const deep = 0.42 + 0.5 * wave(x, z, 9) + (low ? 1.2 : 3.6) * hump(x, z, 0.5, 0, 17, 18) + (low ? 0.4 : 1.8) * hump(x, z, -17, 3, 9, 18) + 0.9 * hump(x, z, 17, 1, 9, 12),
        off = Math.min(trod[0].at(x, z).off, trod[1].at(x, z).off);
      return mix(-0.12, low ? deep * 0.7 : deep, smooth(0.7, 3.6, off));
    };
  r.floor({ ...boards, tint: 0x94867e });
  skirt(m, r);
  land(m, r, heap, { step: 1.35 });
  r.walls(brown, { reveal: old });
  r.ceiling(sooty, { y: 30 });
  c.joists(m, [-17, 30, -21.3], [17, 30, -21.3], 42.6, sooty, { every: 4, h: 0.5 });
  for (const z of [-14, 2, 14]) girder(m, [-17.4, 29.4, z], [17.4, 29.4, z], 1.2, { every: 3 });
  // Three floors, and the hole where the hopper came down through two of them.
  storey(m, -17.4, 17.4, 5, 21.4, A);
  storey(m, -17.4, -8.6, -8, 5, A);
  storey(m, -17.4, 17.4, -21.4, -3, B);
  storey(m, 7.4, 17.4, -3, 4, B);
  c.brokenEdge(m, [-8.5, A - 0.015, 5.01], [17.3, A - 0.015, 5.01], { ...boards, tint: 0x9a8c86 }, { reach: 0.9 });
  c.brokenEdge(m, [7.3, B - 0.015, -3.01], [-17.3, B - 0.015, -3.01], { ...boards, tint: 0x9a8c86 }, { reach: 0.9 });
  columns(m, r, 0, B - 0.5, { r: 0.3, skip: (x, z) => z === -18 || (x === -8 && z < -8) || (x === 0 && z === -2) });
  columns(m, r, B, A - 0.5, { r: 0.27, skip: (x, z) => (z > -3 && x < 7) || x > 15 });
  // Upstairs, three of them have had something come down on them. Two still have hold of it.
  const snapped = (x: number, z: number) => x === 0 || (x === 8 && z < 8);
  columns(m, r, A, (x, z) => (!snapped(x, z) ? 28.4 : z < 8 ? 23.1 : 19.6), { r: 0.25, skip: (_, z) => z < 5, broken: snapped });
  m.bar([1.4, A + 0.24, 15.2], [9.6, A + 0.24, 12.9], 0.24, iron, 8, 0.22);
  // The turret clock. It was up on the roof, for the whole valley to be late by.
  const face = { x: 3.7, y: A + 3.35, z: 6.9, R: 4.15, yaw: -0.16, lean: -0.5, roll: -0.3 },
    onFace = (a: number, q: number, h: number): P => {
      const [u, v] = [Math.sin(a) * q, Math.cos(a) * q],
        [x, y] = [u * Math.cos(face.roll) - v * Math.sin(face.roll), u * Math.sin(face.roll) + v * Math.cos(face.roll)],
        [y1, z1] = [y * Math.cos(face.lean) - h * Math.sin(face.lean), y * Math.sin(face.lean) + h * Math.cos(face.lean)];
      return [face.x + x * Math.cos(face.yaw) + z1 * Math.sin(face.yaw), face.y + y1, face.z - x * Math.sin(face.yaw) + z1 * Math.cos(face.yaw)];
    };
  c.tilted(m, face.x, face.y, face.z, face.yaw, face.lean, face.roll, () => {
    dial(m, face.R, low ? 0xfff0dc : 0xffead4, [1, 4, 8, 9, 16]);
    flange(m, 0, 0, -0.86, 4.04, 0.73, 0.42, dark);
    flange(m, 0, 0, -0.06, 4.29, 0.17, 0.12, gilt);
    for (let i = 0; i < 24; i++) {
      const a = i * tau / 24;
      m.bar([4.17 * Math.sin(a), 4.17 * Math.cos(a), 0.2], [4.17 * Math.sin(a), 4.17 * Math.cos(a), 0.31], 0.09, gilt, 6);
    }
  });
  // The day from the north end comes through it, and lays a second one on the boards.
  for (let i = 0; i < 12; i++)
    for (const [q0, q1, e] of [[0.5, 2.4, 0.09], [2.6, 3.9, 0.03]] as const) {
      const cast = (a: number, q: number): P => {
          const p = onFace((a * tau) / 12, q, 0),
            [sx, sy, sz] = [1, A + 13, -13],
            t = (sy - A) / (sy - p[1]);
          return [sx + (p[0] - sx) * t, A + 0.02, sz + (p[2] - sz) * t];
        },
        q = [cast(i + e, q0), cast(i + e, q1), cast(i + 1 - e, q1), cast(i + 1 - e, q0)] as const;
      if (q.some((p) => p[2] > 21.3 || p[2] < 6)) continue;
      m.quad(q[0], q[1], q[2], q[3], { ...boards, tint: low ? 0xffe4b8 : 0xc4ccf4, solid: false, cell: 99 }, q.map((p): [number, number] => [p[2] / 3, p[0] / 3]), { glow: q.map((p) => 0.62 * (1 - smooth(9, 22, p[2]))) });
    }
  c.daylight(m, null, 2.6, 29.9, 1.4, 9.5, 7, { down: 24, color: low ? 0xfff0dc : 0xdfe7ff, power: 1.9, n: 2 });
  // Its pendulum went on down, through the hole the hopper had left, and stands in the heap by its bob.
  // Swung to where one sees it shine from the vent door, under the stair.
  const bob: P = [6.2, heap(6.2, 8.6) + 0.95, 8.6],
    hung: P = [3.4, A + 1.6, 3.2];
  // The bent spindle still reaches the ratchet, between two cheeks of the case.
  const spindle = onFace(0, 0, -3.82);
  m.bar(onFace(0, 0, 0), spindle, 0.34, deco(dark), 12);
  for (const s of [-1, 1]) {
    const cheek: P = [hung[0] + s * 0.48, hung[1], hung[2]];
    beam(m, onFace(s * 1.35, 3.99, -0.55), cheek, 0.28, 0.37, deco(dark));
    beam(m, cheek, mixP(hung, bob, 0.28), 0.14, 0.17, deco(iron));
  }
  m.bar(spindle, hung, 0.38, gilt, 10);
  m.bar([2.64, hung[1], 3.2], [4.16, hung[1], 3.2], 0.54, deco(dark), 12);
  m.bar(bob, hung, 0.13, { ...iron, tint: 0x8a7a5c }, 6);
  c.tilted(m, ...bob, 1.25, Math.PI / 2 - 0.4, 0.1, () => {
    turned(m, 0, -0.32, 0, [[0, 1.1], [0.1, 1.7], [0.32, 1.86], [0.54, 1.7], [0.64, 1.1]], 32, { ...gilt, solid: 'metal' });
    for (const s of [-1, 1]) c.tilted(m, 0, 0, 0, 0, Math.PI * s / 2, 0, () => {
      flange(m, 0, 0, 0.19, 1.45, 0.18, 0.16, dark);
      flange(m, 0, 0, 0.31, 0.66, 0.19, 0.082, gilt);
      m.bar([0, 0, 0.29], [0, 0, 0.43], 0.63, deco(dark), 24);
      m.bar([0, 0, 0.42], [0, 0, 0.69], 0.42, gilt, 12, 0.23);
      for (let j = 0; j < 12; j++) {
        const a = j * tau / 12;
        m.bar([0.74 * Math.cos(a), 0.74 * Math.sin(a), 0.35], [1.38 * Math.cos(a), 1.38 * Math.sin(a), 0.3], 0.106, gilt, 6, 0.018);
      }
    });
  });
  m.lamp(8.4, bob[1] + 2.2, bob[2] + 1.8, 0xffbd6d, 13, 4);
  k.dune(m, 6, A, 9, 15, 5.4, 1.5, { yaw: -0.1, n: 14 });
  k.dune(m, 12.8, A, 9.4, 8, 9, 1.3, { yaw: 0.5 });
  k.dune(m, -1.8, A, 7.6, 6, 3.6, 0.7, { yaw: 0.2 });
  // The wind main, through the attic from end to end.
  duct(m, [[-6, 28, -21.5], [-6, 28, 21.5]], 1.3);
  // Down.
  flight(m, [-13, B, -18.2], [-13, A, -7.9], 2.4, { rail: 'r', shoe: true });
  flight(m, [10.2, 0, 14], [10.2, B, 3.9], 2.3, { rail: 'l', shoe: true });
  // Glass, with the drift against it.
  for (const s of ['e', 'w'] as const) {
    // Down here it has them all but covered. Only up in the attic does the day get over it, and in the evening some sun.
    for (const [y, h] of [[1.6, 5], [B + 1.4, 5], [A + 1.4, 6]] as const) windows(m, r, s, y, 2.8, h, { packed: low ? 0.08 : y < A ? 0.92 : 0.36, lit: low ? 0.85 : y < A ? 0.5 : 0.95, tint: low ? 0xe6e2f0 : y < A ? 0xa9b2e4 : s === 'w' ? 0xffd9a4 : 0xc2ccec, skip: (z) => (s === 'e' && y < 3 && Math.abs(z - 11.3) < 4) || (y > A && z < 5) });
  }
  // Over the desks, across the whole of the north end: three as high as a house, and the drift stands against them like a face. In the middle one it has got in.
  along(m, r, 'n', () => {
    for (const u of [-11.6, 0, 11.6]) {
      pane(m, u, 15.8, 9.6, 12.4, { packed: low ? 0.06 : u ? 0.46 : 0.6, lit: 1, tint: low ? 0xfff0dc : 0xdce4ff });
      for (const s of [-2.4, 0, 2.4]) m.box(u + s, 15.8, 0.1, s ? 0.16 : 0.3, 12.4, 0.14, deco(dark), 'tbn');
    }
  });
  // And what sun there is, on the boards by the west wall.
  for (const z of [8, 16]) sunlit(m, -17.3, z + 0.6, 2.8, A, 2.4, 7.2, 0xffcf90, 0.75);
  if (!low) {
    k.soft(m, 0.4, -18.6, 8.4, 5.2, 9, 7, (u, v) => B - 0.05 + 7.4 * Math.max(0, 1 - ((v + 1) / 2) ** 0.62) * (1 - u * u) ** 0.8, k.floor);
    k.cornice(m, [-3.4, 15.9, -21], [3.8, 15.9, -21], { h: 0.9 });
  }
  m.lamp(0, 21, -14, low ? 0xffecd0 : 0xc6d2fa, 30, 2.6);
  m.lamp(0, 11, -2, 0xffc082, 23, 2.2);
  m.lamp(-12, 21, 12, 0xffc68a, 14, 2);
  m.lamp(-12, 4, -2, 0xa4aee8, 16, 1);
  // The feeder of the first card, across the way north. What wind there is comes out under it.
  const F: Coat = { ...old, tint: 0x8a7b74 };
  for (const s of [-1, 1]) m.box(-3.7 + s * 2.9, 0, -18.2, 1.2, 4.6, 6.4, F);
  // Its throat: two rollers one can lie down under, and wire over them, so that from the drums one sees into the mill and not at the back of a box.
  for (const [y, z, h] of [[1.58, -15.6, 0.46], [2.1, -16.6, 0.5]] as const) k.roller(m, -3.7, y, z, h * 2, 4.7, { stand: false, wool: true });
  for (const side of [-1, 1]) {
    const x = -3.7 + side * 2.36;
    m.box(x, 0, -16.05, 0.33, 4.58, 1.94, deco(dark), 'b');
    for (const z of [-17.03, -15.07]) {
      m.box(x, 0.12, z, 0.61, 4.49, 0.22, deco(dark));
      for (const y of [0.37, 1.58, 2.14, 4.33]) m.bar([x, y, z - 0.19], [x, y, z + 0.19], y > 1 && y < 3 ? 0.21 : 0.088, gilt, 8);
    }
  }
  m.lamp(-5.1, 2.94, -18.5, 0xffa863, 7, 2.8);
  m.clip(-3.7, 1.05, -16.1, 4.6, 3.55, 1.6, 'metal');
  m.box(-3.7, 2.5, -16.1, 4.6, 2.1, 0.1, { tex: 'grate', tint: 0x9a94a2, solid: 'metal' }, 'tbew');
  for (const x of [-4.9, -3.7, -2.5]) m.box(x, 2.45, -16.1, 0.1, 2.15, 0.16, deco(dark), 'tb');
  m.box(-3.7, 2.45, -16.1, 4.6, 0.14, 0.3, deco(dark));
  m.box(-3.7, 4.6, -18.2, 7.2, 0.4, 6.6, F);
  k.roller(m, -3.7, 5.9, -16.6, 1.7, 6.4, { stand: false, wool: true });
  k.belt(m, [[-3.7, 5.2, -15.2], [-3.7, 4.2, -13.6], [-3.7, 2.6, -12.2]], 3.6, { solid: false });
  if (!low) m.zone('wind', -3.7, 0, -16, 4.4, 1.1, 2.6, { way: [0, 0, 24] });
  k.stove(m, r, -14.6, 0, 18.6, { pipe: 8.6 });
  k.light(m, r, 9.8, 29.8, 18, { drop: 8, reach: 12, power: 1.7 });
  // One desk still has its lamp. The clerk is expected back.
  k.light(m, r, 13.4, B + 0.84, -8.6, { kind: 'post', h: 1.5, yaw: -1.9, reach: 12, power: 2.4 });
  k.light(m, r, 13.2, 8.4, 8, { drop: 4.6, reach: 11, power: 2 });
  k.light(m, r, -9, A - 0.5, 11, { drop: 12.4, reach: 13, power: 1.8 });
  // Over the feeder's mouth: what one sees of the mill from the drums is lit.
  k.light(m, r, -3.7, 8.6, -9.4, { drop: 3.4, reach: 13, power: 2 });
  warmth(m, -14.6, 0, 17.4, 6);
  r.mark('bed', -10.4, 0, 19.2, Math.PI);
  // Desks, on the middle floor, where the light was.
  for (const [x, z, yaw] of [[12.6, -8, 0.1], [12.4, -12.4, -0.05], [8.6, -17.6, 1.5]] as const) desk(m, x, B, z, yaw);
  clock(m, 6, B + 5, -21.3, 0, 0.7);
  notices(m, 11, B + 1.3, -21.36, 0, 5, 2, 9);
  // Attic: the lint people bring in on their boots, and the empties, stacked where nobody would trip on them.
  trail(m, track([[-1.7, A, 21.6], [-2.4, A, 16], [-7, A, 9], [-13, A, 5], [-13, A, -7]], 2), () => A, [-17, 17, -8, 22]);
  trail(m, track([[-13, B, -18.6], [-6, B, -17], [2, B, -10], [9.6, B, -4], [10.2, B, 3.6]], 2), () => B, [-17, 17, -21, 4]);
  // In at the window, over the edge, across the heap and in under the feeder: that is one way of getting down.
  // On the way it has gone round both hands of the clock, out by a pane that isn't there, and down the pendulum.
  const hour = (3.83 / 12) * tau,
    minute = (5 / 6) * tau;
  if (!low)
    thread(m, [
      [-1.5, A + 0.06, 21.5], [-0.6, A + 0.06, 18], [-0.9, A + 0.1, 14.6], [-1.5, A + 0.9, 10.6],
      onFace(minute + 0.12, 3.1, 0.6), onFace(minute - 0.14, 2.7, 0.5), onFace(minute - 0.1, 2.5, 0.2), onFace(minute + 0.2, 1.9, 0.6), onFace(0.4, 1.1, 0.75), onFace(hour - 0.3, 1.9, 0.5), onFace(hour + 0.25, 2.1, 0.55),
      onFace(4.5 * (Math.PI / 6), 2.3, 0.3), onFace(4.5 * (Math.PI / 6), 2.5, -0.6), [4.6, A + 1.2, 4.6], [3.5, A + 1.5, 3.4],
      ...Array.from({ length: 13 }, (_, i): P => {
        const p = mixP(hung, bob, (i + 0.5) / 14);
        return [p[0] + 0.24 * Math.sin(i * 2.1), p[1], p[2] + 0.24 * Math.cos(i * 2.1)];
      }),
      [5.8, heap(5.8, 3.4) + 0.1, 3.4], [5, heap(5, -1.6) + 0.1, -1.6], [2.4, heap(2.4, -5) + 0.1, -5], [-0.8, heap(-0.8, -8.4) + 0.1, -8.4], [-3.2, 0.1, -10.8], [-3.8, 0.07, -12.4], [-3.5, 0.07, -16], [-3.7, 0.07, -21.4],
    ], 0.05, 110);
  for (const [x, z, f] of [[9.6, 19.4, 0], [11.4, 18.6, 1], [10.4, 16.8, 0], [13.2, 20, 0]] as const) skep(m, x, A, z, x, !!f);
  k.lapRoll(m, 5.4, A, 19.2, 1.5, 2.8, { yaw: 0.2 });
  k.lapRoll(m, 5.2, A, 17.2, 1.5, 2.8, { yaw: 0.12 });
  mitts(m, [-16.8, A + 2.6, 12], [-7.8, A + 2.5, 18], 6);
  // By the stove: somebody's evening.
  boots(m, [-16.8, 0, 20.9], [-13.2, 0, 20.9], 3);
  bench(m, [-16.6, 0, 15.2], [-12.8, 0, 14.9]);
  // What the card made, waiting for the belt to come back for it.
  cans(m, [[2.2, 0.05, -19.4], [3.4, 0.05, -18.8], [2.6, 0.05, -17.8], [4.6, 0.05, -20], [-9.6, 0.05, -19.8], [-10.6, 0.05, -18.7]], {});
  r.mark('page', 12.66, B + 0.78, -7.32, 0.1);
  for (const [x, y, z] of [[15.6, B, -17], [-15.8, 0, -8], [14.6, A, 18]] as const) r.mark('den', x, y, z);
  for (const [x, z] of [[-9, 6], [11, 7]] as const) r.mark('teasel', x, heap(x, z), z);
  for (const [x, z] of [[-10, 14], [4, 16], [-13, -2]] as const) r.mark('haunt', x, heap(x, z), z);
  for (const d of ['dr-6', 'dr-7', 'dr-14']) portal(m, r, d, { lamp: d !== 'dr-7' });
};

/* ---------- Carding Drums ---------- */
/** The three drums: how high, how far along, how thick. Their live halves turn; when the wind has stopped they stand in the shape. */
export const DRUMS = [{ y: 12.9, z: 10.4, R: 3 }, { y: 5.5, z: 1.6, R: 3.4 }, { y: 9.4, z: -8.4, R: 4.4 }] as const;
/** The same machine on both sides of the stoppage. All the dressing turns with its drum. */
export function card(m: Mason, i: number) {
  const { R } = DRUMS[i];
  k.roller(m, 0, 0, 0, R * 2, 16.4, { stand: false, wool: i > 0, tint: i ? undefined : 0x534858 });
  wound(m, R, 13, 3 - i * 0.5);
  if (i === 2) paddles(m, R);
  for (const s of [-1, 1]) c.tilted(m, s * 7.82, 0, 0, s * Math.PI / 2, 0, 0, () => {
    flange(m, 0, 0, -0.14, R - 0.1, 0.45, 0.22, dark, 32);
    flange(m, 0, 0, 0.22, R + 0.09, 0.085, 0.06, gilt, 32);
  });
  if (i === 0) {
    // Lines of bent steel staples, catching the light one row at a time.
    for (let j = 0; j < 24; j++) c.tilted(m, 0, 0, 0, 0, j * tau / 24, 0, () => {
      m.box(0, -0.068, R - 0.04, 15.6, 0.136, 0.16, deco(dark));
      for (let k = 0; k < 44; k++) {
        const x = (k - 21.5) * 0.348 + (j % 2) * 0.15;
        m.bar([x, 0, R + 0.023], [x, 0.165, R + 0.29], 0.078, { ...gilt, tint: 0xc5b7a6, glow: 0.1 }, 4, 0.009);
      }
    });
  } else if (i === 1) {
    for (let j = 0; j < 11; j++) {
      const x = -7.48 + j * 1.43;
      tube(m, Array.from({ length: 33 }, (_, k): P => {
        const a = tau * k / 32;
        return [x + 0.28 * Math.sin(a * 2 + j), R * Math.sin(a), R * Math.cos(a)];
      }), 0.107, { tex: 'wool', tint: j % 3 ? 0xe5d7c9 : 0xfff6e6, solid: false }, { n: 5, caps: false });
    }
  }
}

/** Slats round the last drum, an arm's length deep: they carried the fleece over the top. */
export function paddles(m: Mason, R: number) {
  for (let i = 0; i < 12; i++) c.tilted(m, 0, 0, 0, 0, (i / 12) * Math.PI * 2 + 0.09, 0, () => m.box(0, -0.06, R + 0.24, 14.6, 0.12, 0.62, { ...old, tint: 0xa08c7c, foot: 0 }));
}
/** The little carriage came in from the stair on the right. On the far side
 * somebody raked the sweepings clear, then left the rake to get both hands free. */
function workingDeck(m: Mason, y: number) {
  const steel: Coat = { tex: 'iron', tint: 0xa79789, solid: false, cell: 2 },
    ash: Coat = { ...old, tint: 0x674333, solid: false },
    lint: Coat = { ...k.floor, tint: 0xe4d9c9, solid: false };
  m.at(0, y, 0, 0, () => {
    for (const z of [9.68, 11.22]) {
      m.box(0.55, 0.005, z, 16.8, 0.017, 0.29, ash, 'b');
      m.box(0.55, 0.02, z, 16.72, 0.033, 0.104, steel, 'b');
      for (let j = -7; j < 9; j++) {
        m.box(j + 0.3, 0.023, z, 0.16, 0.015, 0.39, { ...steel, tint: 0x534955 }, 'b');
        for (const s of [-1, 1]) m.bar([j + 0.3, 0.036, z + s * 0.122], [j + 0.3, 0.06, z + s * 0.122], 0.036, steel, 5);
      }
    }
    // Scallops of lint, almost flat at the inner edge where the teeth passed.
    for (const [x, z, w, a] of [[-4.6, 12.9, 4.3, -0.32], [4.8, 13.9, 5.6, 0.22], [5.4, 6.76, 3.7, -0.68], [-6.6, 7.42, 3.8, 0.52]]) {
      m.at(x, 0, z, a, () => {
        for (let i = 0; i < 3; i++) {
          const r = 1 + i * 0.29;
          if (i === 2) for (let j = 0; j < 15; j++) {
            const t = Math.sin(j * 1.88 + z) * 0.41, h = 0.05 + 0.06 * Math.cos(j * 7.8) ** 2,
              across = r * (0.58 - 2.8 * t * t) - 0.42 + 0.19 * Math.cos(j * 4.6);
            turned(m, w * t * 0.74, -0.014, across, [[0, h * 1.44], [h, h], [h * 1.3, h * 0.28]], 6, lint);
          }
          tube(m, Array.from({ length: 15 }, (_, j): P => {
            const t = j / 14 - 0.5;
            return [w * t * 0.74, -0.014, r * (0.58 - 2.8 * t * t) - 0.67];
          }), (t) => (0.047 + i * 0.033) * (0.36 + Math.sin(t * Math.PI) * (0.82 + 0.23 * Math.sin(t * 28 + z))), lint, { n: 6 });
        }
      });
    }
    m.at(-4.86, 0, 12.09, -0.36, () => {
      m.bar([0, 0.074, -0.08], [0, 0.047, 1.74], 0.051, { ...ash, tint: 0xda9a51 }, 9, 0.039);
      m.bar([0, 0.051, 1.15], [0, 0.048, 1.61], 0.059, { tex: 'twist', tint: 0xb13826, solid: false }, 8);
      m.box(0, 0.038, 0, 1.08, 0.097, 0.126, steel);
      for (let j = -5; j <= 5; j++) m.bar([j * 0.1, 0.082, 0], [j * 0.1, 0.019, -0.38], 0.031, steel, 5, 0.013);
    });
  });
  m.lamp(-5, y + 1.63, 12.7, 0xffc486, 7, 2.2);
}
const drums: Shape = (m, r) => {
  const low = after(r),
    D = 8,
    wave = swell(r),
    // By the warm wall it never settles.
    pit: Ground = (x, z) => 0.03 + smooth(3, 8.5, Math.hypot(x + 13.4, z - 6)) * (0.6 + 2.4 * hump(x, z, 0, -18, 30, 18) + 1.6 * hump(x, z, 0, 17, 26, 14) + 0.4 * wave(x, z, 8));
  r.floor({ ...boards, tint: 0x7a6e6c });
  skirt(m, r);
  land(m, r, pit, { step: 2 });
  r.walls(brown, { reveal: old });
  r.ceiling(sooty, { y: 19.2 });
  c.joists(m, [-13, 19.2, -25.3], [13, 19.2, -25.3], 50.6, sooty, { every: 4.4, h: 0.4 });
  for (const z of [-22, -14, -2, 6, 16]) girder(m, [-13.4, 18.8, z], [13.4, 18.8, z], 1, { every: 2.6 });
  // In at the top, and down to the working deck.
  storey(m, -13.4, 13.4, 20.4, 25.4, 14);
  // Nothing between you and it but a kerb to stop a barrow.
  rail(m, [-13, 14, 20.6], [-7.4, 14, 20.6]);
  rail(m, [7.9, 14, 20.6], [13, 14, 20.6]);
  for (const [a, b] of [[-7.3, -1.2], [1.8, 7.8]] as const) m.box((a + b) / 2, 14, 20.55, b - a, 0.16, 0.22, { ...old, tint: 0x6a5c5c }, 'b');
  flight(m, [0.3, D, 14.2], [0.3, 14, 20.5], 2.6);
  // The day comes in at the far end: the whole of that wall is glass, from the deck to the roof, so that all three stand black against it.
  along(m, r, 'n', () => {
    for (const u of [-10, -3.35, 3.35, 10]) {
      pane(m, u, 9.1, 5.7, 9, { packed: low ? 0.05 : 0.17, lit: 1, tint: low ? 0xfff0dc : 0xe6ecff });
      for (const s of [-1.5, 0, 1.5]) m.box(u + s, 9.1, 0.1, 0.14, 9, 0.12, deco(dark), 'tbn');
      m.box(u, 13.6, 0.12, 5.7, 0.2, 0.14, deco(dark), 'new');
    }
  });
  // Under the roof on either side it runs along in one strip: two white lines that go where one is going.
  for (const s of ['e', 'w'] as const)
    along(m, r, s, () => {
      const n = 9,
        [a, b] = s === 'e' ? [-25, 20] : [-20, 25];
      m.quad([a, 15.5, 0.03], [b, 15.5, 0.03], [b, 18.2, 0.03], [a, 18.2, 0.03], { tex: 'daypane', tint: low ? 0xfff0dc : 0xe6ecff, glow: 0.95, solid: false, cell: 5 }, [[0, 0], [n * 2, 0], [n * 2, 1], [0, 1]]);
      for (let i = 0; i <= n; i++) m.box(mix(a, b, i / n), 15.5, 0.1, 0.3, 2.7, 0.14, deco(dark), 'tbn');
      for (const y of [15.24, 18.2]) m.box((a + b) / 2, y, 0.12, b - a + 0.6, 0.26, 0.24, deco({ ...old, tint: 0x6a5c5c }), 'n');
    });
  // And down through the roof over the second and the third, which have the fleece on them: from under the first those are the lightest things there are.
  for (const x of [-5, 1.6]) c.daylight(m, null, x, 19.1, -1.6, 5.4, 2.2, { down: 11, color: low ? 0xfff0dc : 0xe6ecff, power: 1.2, n: 1 });
  m.lamp(0, 13.4, -20, low ? 0xffecd0 : 0xd2dcff, 24, 2.8);
  m.lamp(0, 12.4, -1.8, low ? 0xffecd0 : 0xdce4ff, 11, 3.4);
  m.lamp(0, 17.8, 17.6, low ? 0xffecd0 : 0xffbb76, 14, 3.7);
  storey(m, -9, 9, 5.4, 15, D);
  workingDeck(m, D);
  storey(m, -9, 9, -3.3, -2, D, { joists: false });
  storey(m, -13.4, 13.4, -25.4, -13.2, D);
  gallery(m, [-9, 14, -14.6], [11, 14, -14.6], 2.4, { hold: 'rod', roof: 18.6, rail: 'l', open: [[0, 3], [17, 20]] });
  flight(m, [-8, D, -24.4], [-8, 14, -15.8], 2.2, { rail: 'l' });
  // Out of the pit again.
  flight(m, [11.4, pit(11.4, 0), 0], [11.4, D, 10.9], 1.9, { rail: 'l' });
  storey(m, 9, 13.4, 10.8, 13.4, D, { joists: false });
  for (const s of [-1, 1])
    for (const d of DRUMS)
      // Frames the drums hang in. They are as wide as the hall's walk, so nobody goes round.
      m.at(s * 8.8, 0, d.z, Math.PI / 2, () => {
        const w = d.R * 2 + 1.6,
          top = d.y + d.R * 0.4;
        if (d === DRUMS[1] && s < 0) {
          // On one leg here, or it would stand in the way of whoever comes in from the warm.
          m.box(0, 0, 0, 1.3, d.y - 0.4, 0.5, iron);
          for (const q of [-1, 1]) m.box(q * (w / 2 - 0.3), d.y - 0.3, 0, 0.6, top - d.y + 0.3, 0.5, iron), beam(m, [q * (w / 2 - 0.4), d.y - 0.3, 0], [q * 0.5, 2.6, 0], 0.3, 0.34, deco(iron));
        } else
          for (const q of [-1, 1]) {
            // The first hangs over the deck, and stands on that.
            const y0 = d === DRUMS[0] ? D : 0;
            m.box(q * (w / 2 - 0.3), y0, 0, 0.6, top - y0, 0.5, iron);
          }
        m.box(0, d.y - 0.5, 0, w - 0.1, 1, 0.6, { ...iron, tint: 0x8a8490 });
        // The shaft projects through its bearing and a scalloped keeper plate.
        for (const side of [-1, 1]) c.tilted(m, 0, d.y, 0, side < 0 ? Math.PI : 0, 0, 0, () => {
          flange(m, 0, 0, 0.26, 0.66, 0.36, 0.59, dark, 20);
          flange(m, 0, 0, 0.58, 0.57, 0.14, 0.28, gilt, 20);
          m.bar([0, 0, 0.31], [0, 0, 0.86], 0.55, deco(iron), 12);
          for (let i = 0; i < 8; i++) {
            const x = Math.sin(i * tau / 8), y = Math.cos(i * tau / 8);
            m.bar([x, y, 0.53], [x, y, 0.69], 0.096, gilt, 6);
          }
        });
        // Wire guards, so that nobody lost another sleeve.
        m.box(0, Math.max(5.2, d.y + 0.5), 0, w - 0.04, 13.4 - Math.max(5.2, d.y + 0.5), 0.12, { tex: 'grate', tint: 0x9a94a2, solid: 'metal' }, 'tbew');
        turned(m, 0, d.y - 0.6, 0, [[0, 0.9], [1.2, 0.9]], 8, dark);
      });
  if (low) {
    // The sun gets in under the roof now, along the decks.
    for (const [a, b] of [[[-13.1, 24.8], [1, 23.4]], [[-13.1, 22.6], [-1, 21.4]]] as const) dusk(m, [...a], [...b], 1.7, 14);
    for (const z of [-14.9, -18.4, -22]) dusk(m, [-6.6, z], [z < -20 ? 9 : 11.5, z - 1.7], 1.9, D);
    // Nothing carries anybody over any more. So somebody has put up a stair.
    flight(m, [4.6, D, 5.6], [4.6, 14.5, -4.4], 1.9, { rail: 'lr', coat: { ...old, tint: 0xb8a28c, foot: 0 } });
    gallery(m, [4.6, 14.5, -4.4], [4.6, 14.5, -13.3], 1.9, { hold: 'rod', roof: 18.6, rail: 'lr', lint: false });
    DRUMS.forEach((d, i) => m.at(0, d.y, d.z, 0, () => card(m, i)));
  }
  lineShaft(m, [-11, 16.6, 19], [-11, 16.6, -23], { every: 8.4, roof: 18.8, to: [null, [-10, 12, 10.4], [-10, 6, 1.6], [-10, 10, -8.4], null] });
  k.light(m, r, 5.6, 18.8, 22.4, { drop: 1.6, reach: 11, power: 2.6 });
  k.light(m, r, 11.6, 18.8, -18.4, { drop: 7.4, reach: 11, power: 2 });
  // Under each of the first two, where somebody had to see to the teeth.
  k.light(m, r, 13.2, 4.6, -1.6, { kind: 'wall', yaw: -Math.PI / 2, reach: 10, power: 2 });
  for (const [x, y, z] of [[7.6, D + 2.6, 14.6], [-7.6, D + 2.6, 14.6], [-7.8, D + 2.4, -2.6]] as const) k.light(m, r, x, y, z, { kind: 'wall', yaw: x > 0 ? -2 : 2, reach: 9, power: 2 });
  if (!low) {
    thread(m, [[0.2, 14.06, 25.4], [-1.3, 14.06, 23.6], [-2.6, 14.06, 21.6], [-3.4, 14.2, 20.5], [-3.6, 13.6, 18], [-4.2, 13.6, 14], [-5, DRUMS[0].y + 2.4, DRUMS[0].z + 2]], 0.055);
    thread(m, [[5.6, DRUMS[2].y + 1.8, DRUMS[2].z - 4.3], [6.2, 9, -13.6], [6.6, D + 0.07, -14.6], [9.4, D + 0.07, -15.8], [11.4, D + 0.07, -17.2], [13.5, D + 0.07, -16.7]], 0.055);
  }
  portal(m, r, 'dr-7', { lamp: false });
  portal(m, r, 'dr-8');
  // Those that ran off the last drum, and nobody carried away.
  cans(m, [[6.6, D, -19], [7.7, D, -20], [5.6, D, -20.2], [6.8, D, -21.4]], { from: [2, 12.4, -12.2] });
  cans(m, [[-11.6, D, 11.8], [-12.4, D, 12.8]]);
  // Whoever goes in from the warm puts a coat on first; whoever comes out sits here a while.
  k.hooks(m, [-13.3, 2.9, 12.6], [-13.3, 2.9, 8.8], { each: 0.8, coats: 0.85 });
  boots(m, [-13.2, 0.04, 12.4], [-13.2, 0.04, 9], 4);
  bench(m, [-10.2, 0.03, 3.4], [-12.6, 0.03, 2.6]);
  mitts(m, [-13.2, 3.5, 1.6], [-10, 3.3, 0.4], 5);
  // The one warm wall. What light there is comes round the edges of the shutter.
  portal(m, r, 'dr-warm', { lamp: false, tint: 0x8a5a4c });
  m.lamp(-11.6, 1.4, 6, 0xff6a42, 13, 2.2);
  for (const [y, h, w] of [[0.06, 0.05, 2.5], [3.02, 0.05, 2.7]] as const) m.box(-13.36, y, 6, 0.04, h, w, { tint: 0xff6a3a, glow: 1.3, solid: false, cell: 99 });
  r.halo(-12.8, 0.5, 6, 0xff6a42, 2.6, 0.5);
  warmth(m, -11.6, 0, 6, 6);
  // The mill fire escape. A waxed hitch keeps the line off the floor
  // until somebody melts it. The upper block hangs from the girder.
  m.bar([-9.63, 18.67, 6], [-9.63, 10.34, 6], 0.086, dark, 6);
  m.bar([-9.63, 10.35, 5.72], [-9.63, 10.35, 6.28], 0.36, gilt, 10);
  m.bar([-9.14, 8, 6], [-9.28, 10.35, 6], 0.067, deco(dark), 6);
  m.bar([-9.14, 8, 6], [-8.86, 7.94, 6], 0.084, deco(dark), 6);
  turned(m, -9.97, 0, 6, [[0, 0.36], [0.24, 0.26], [0.9, 0.13], [1.1, 0.28]], 8, dark);
  turned(m, -9.97, 1.08, 6, [[0, 0.28], [0.27, 0.2], [0.33, 0.053]], 8, deco({ tint: 0xffdf96, glow: 0.51 }));
  // Up under the roof on the far side, where only something thrown would land.
  m.box(12.2, 15.6, -2, 2.4, 0.3, 3, { ...old });
  // The flared scoop catches the waste even when the drum is stopping.
  // Two iron ribs take the weight back to the wall.
  beam(m, [11.75, 14.78, -6.4], [11.75, 15.74, -3.51], 3.2, 0.22, old);
  for (const x of [10.22, 13.28]) beam(m, [x, 14.98, -6.4], [x, 15.94, -3.51], 0.12, 0.21, gilt);
  for (const z of [-5.92, -4]) {
    const h = 14.66 + (z + 6.4) * 0.332;
    beam(m, [10.45, h, z], [13.39, h - 1.7, z], 0.14, 0.19, deco(dark));
  }
  for (const z of [-3.2, -0.8]) m.bar([11.2, 15.6, z], [13.3, 14, z], 0.08, dark, 5);
  r.mark('lint', 7.8, 8.06, -16.6);
  // The waste belt carries the combings back over the guards. Both ends
  // turn on shafts let into the east wall, just short of the mill door.
  for (const z of [0, 18]) {
    m.bar([10.8, 15.26, z], [13.44, 15.26, z], 0.14, dark, 8);
    m.bar([11.14, 15.26, z], [13.04, 15.26, z], 0.49, deco(old), 12);
    for (const x of [11.08, 13.1]) m.bar([x - 0.06, 15.26, z], [x + 0.06, 15.26, z], 0.54, gilt, 12);
  }
  m.box(12.09, 14.76, 9, 1.84, 0.08, 18, deco(dark));
  // The combings slide over the kerb into the mill. A rider who
  // forgets to spring off slides down with them.
  beam(m, [12.04, 15.31, 18.42], [12.04, 13.9, 20.86], 2.13, 0.21, old);
  for (const x of [11.06, 13.02]) beam(m, [x, 15.53, 18.42], [x, 14.12, 20.86], 0.14, 0.24, gilt);
  for (let i = 0; i < 2; i++) m.box(12.09, 15.66, i ? 17.5 : 0.5, 1.84, 0.1, 1, { ...k.floor, solid: 'cloth' });
  thread(m, [[12.28, 15.96, -2.7], [12.28, 15.96, -0.52], [12.07, 15.81, 0.5]], 0.063);
};

/* ---------- The Needle Room ---------- */
const needleroom: Shape = (m, r) => {
  r.floor({ ...boards, tint: 0x827572, cell: 1.1 });
  skirt(m, r);
  r.walls({ ...brown, tint: 0x837682 }, { reveal: old });
  r.ceiling(sooty, { y: 11.2 });
  c.joists(m, [-11, 11.2, -15.3], [11, 11.2, -15.3], 30.6, sooty, { every: 2.2, h: 0.3 });
  // A clear span above the coat rails. The low trusses end in wall pockets either side of the glass.
  for (const z of [-11.6, -4, 3.6]) {
    girder(m, [-11.4, 10.92, z], [11.4, 10.92, z], 1.55);
    for (const s of [-1, 1]) {
      m.box(s * 11.3, 0, z, 0.2, 9.37, 0.56, dark, 'b');
      beam(m, [s * 11.22, 7.45, z], [s * 9.25, 9.44, z], 0.25, 0.24, dark);
    }
  }
  // Late light reaches the pin through a single uncovered pane. Blue lint outside all the rest.
  r.daylight();
  along(m, r, 'w', () => {
    pane(m, 0.3, 1.3, 5.8, 7.6, { packed: 0.37, tint: 0xffdbad, lit: 1, reach: 12 });
    for (const u of [-1.15, 0.3, 1.75]) m.box(u, 1.3, 0.13, 0.1, 7.6, 0.15, dark, 'nbt');
  });
  along(m, r, 'e', () => {
    for (const z of [-7.8, -0.2, 6.66]) pane(m, z, 2.9, z > 5 ? 4.1 : 5.2, 5.9, { packed: 0.52, tint: 0xb4cffc, lit: 0.92, reach: 10 });
  });
  along(m, r, 'n', () => {
    for (const x of [-7, -1, 5]) {
      pane(m, x, 1.3, 4.6, 7.8, { packed: 0.61, tint: 0xb9d4ff, lit: 1, reach: 12 });
      m.box(x, 1.3, 0.13, 0.12, 7.8, 0.16, dark, 'nbt');
    }
  });
  dusk(m, [-10.05, 1.8], [-4.8, -4.9], 3.2, 0, 0xffd9a6, 0.48);
  // The notice board: cork, wall to wall. The shop was on the other side of it; the notices were for them.
  m.box(0, 0, 10, 22.8, 7.4, 0.8, { tex: 'cork', tint: 0xcfb48c, solid: 'cork' });
  // Its capping lies flush, or whoever comes up the face knocks their head on it a hand's breadth from the top. What sticks out is only a bead.
  m.box(0, 7.4, 10, 22.8, 0.3, 0.8, old);
  m.box(0, 7.46, 10, 22.76, 0.16, 0.94, { ...old, solid: false });
  // Crates on the far side: whoever comes that way can climb back.
  for (const [x, z, w, h] of [[9.6, 13.6, 3, 1.5], [9.9, 11.5, 2, 3], [7.4, 11.5, 2, 4.5], [4.9, 11.5, 2, 6]] as const) packingCase(m, x, 0, z, w, h, 1.9, 0x869294);
  // And where the thread goes over, what the shop had by way of stock: one comes down on it, turns to the lamp over the door, and it is two steps to the boards.
  for (const [x, w, n] of [[-2.84, 2.7, 5], [-0.1, 2.1, 3]] as const)
    for (let i = 0; i < n; i++) packingCase(m, x + 0.07 * Math.sin(i * 2.3 + x), i * 0.97, 11.74, w - 0.05 * (i % 2), 0.97, 2.6 - 0.06 * (i % 2), [0x9a8878, 0x8a7a70, 0xa8927c][(i + n) % 3]);
  cloakroom(m);
  for (const [x, z] of [[-4, -4], [2, 3.6], [8, -11.6]] as const) k.light(m, r, x, 9.38, z, { drop: 6.1, reach: 9, power: 1.35 });
  k.light(m, r, -8.3, 9.38, 3.6, { drop: 6.35, reach: 11, power: 4.6 });
  // And one over the top of the board. It is how one sees that the board has a top.
  k.light(m, r, -2, 11.1, 9.4, { drop: 1.9, reach: 10, power: 2.6 });
  k.light(m, r, 0.4, 11, 13, { drop: 4.6, reach: 12, power: 2.6 });
  k.light(m, r, 2.3, 11, 11.8, { drop: 7.15, reach: 7, power: 3.8, size: 1.3 });
  along(m, r, 's', () => pane(m, -2.3, 4.2, 4.6, 5.8, { lit: 1, tint: 0xb6d2ff, packed: 0.34, reach: 10 }));
  // The back of the board, for whoever comes in from the picker: bare cork, with a lamp on it. The shop's own long pins are still in, two by two, up to the
  // edge, and below them the holes of everybody who went up without.
  const pin = (x: number, y: number, tint: number, long = 0.62) => {
    m.bar([x, y, 10.38], [x + 0.03, y + 0.1, 10.4 + long], 0.028, deco({ tex: 'iron', tint: 0xb8b4c0 }), 5, 0.028);
    turned(m, x + 0.035, y + 0.02 + 0.1, 10.4 + long, [[-0.1, 0.03], [-0.06, 0.1], [0.04, 0.12], [0.1, 0.05]], 8, deco({ tint }));
  };
  for (let i = 0; i < 6; i++) {
    const x = 2.3 + (i % 2 ? 0.34 : -0.34) + 0.18 * Math.sin(i * 2.1),
      y = 1.15 + i * 1.02;
    pin(x, y, 0xc23a26);
    for (const s of [-0.16, 0.16]) for (const h of [0.35, 0.72]) m.box(x * 0.6 + 0.9 + s, y + h, 10.41, 0.09, 0.09, 0.03, deco({ tint: 0x2c2018 }), 'nbtew');
  }
  // Somebody's red wool, wound from one to the next.
  tube(m, [[2.5, 0.1, 11.2], ...Array.from({ length: 6 }, (_, i): P => [2.3 + (i % 2 ? 0.34 : -0.34) + 0.18 * Math.sin(i * 2.1) + 0.02, 1.2 + i * 1.02, 10.72]), [2.3, 7.72, 10.2]], 0.022, deco({ tex: 'twist', tint: 0xc23a26 }), { n: 4, caps: false });
  // And on this side from notice to notice, round a drawing pin at each, to the one place where it goes over.
  if (!after(r)) {
    const up: P[] = [[-9.4, 1.5, 9.5], [-8, 2.9, 9.5], [-6.9, 2.3, 9.5], [-6.6, 3.9, 9.5], [-5.4, 5, 9.5], [-2.9, 5.3, 9.5], [-2.3, 6.8, 9.5]];
    thread(m, [[-11.9, 0.06, 7.4], [-10.8, 0.06, 8.3], [-9.9, 0.3, 9.3], ...up, [-2.3, 7.74, 9.5], [-1.4, 7.76, 10], [0.6, 7.76, 9.9], [2.3, 7.76, 10.2]], 0.045, 72);
    for (const [x, y] of up) c.tilted(m, x, y, 9.56, 0, -Math.PI / 2, 0, () => turned(m, 0, 0, 0, [[0, 0.1], [0.05, 0.13], [0.09, 0.05]], 8, deco({ tint: 0xc8301e })));
  }
  // A shelf for the paste pot, half way: one can stand on it and get one's pin back. It hangs to the left of the way up under the thread's end: over it, it would be a roof.
  m.box(-5.4, 4.0, 9.18, 1.6, 0.14, 0.86, { ...old, tint: 0xa08a78 });
  for (const x of [-6, -4.8]) beam(m, [x, 3.3, 9.56], [x, 3.96, 8.86], 0.12, 0.12, deco(old));
  turned(m, -4.95, 4.14, 9.3, [[0, 0.16], [0.24, 0.19], [0.3, 0.15]], 9, deco({ tex: 'iron', tint: 0x9a8f86 }));
  // What came down when they did.
  c.rubble(m, 2.5, 0, 11, 1.1, { tex: 'cork', tint: 0xc9ae88, solid: false }, { n: 9, big: 0.24 });
  // The shop saved the paper patterns. Two halves of a coat, pleats marked on the skirt.
  for (const [x, y, z, yaw] of [[-5.95, 1.05, 9.59, Math.PI], [2.28, 0.62, 10.41, 0], [5, 1.4, 9.59, Math.PI]] as const) {
    m.at(x, y, z, yaw, () => {
      for (const s of [-1, 1]) {
        const paper = deco({ tex: 'plain', tint: s < 0 ? 0xeaddbe : 0xd6c19a });
        const hem = (dx: number, up: number): P => [s * dx, up, 0.021 + 0.008 * dx];
        const panel = (a: P, b: P, c: P, d: P) => s > 0 ? m.quad(a, b, c, d, paper) : m.quad(b, a, d, c, paper);
        panel(hem(0.06, 0), hem(0.81, 0.06), hem(0.56, 1.25), hem(0.06, 1.25));
        panel(hem(0.06, 1.25), hem(0.56, 1.25), hem(0.72, 2.16), hem(0.06, 2.37));
        for (let j = 0; j < 7; j++) m.box(s * (0.47 - j * 0.025), 0.12 + j * 0.145, 0.033, 0.023, 0.077, 0.006, deco({ tint: 0x80685c }));
        m.bar([s * 0.39, 2.14, 0], [s * 0.39, 2.14, 0.08], 0.045, deco({ tex: 'brass', tint: 0xac8544 }), 7);
      }
    });
  }
  for (const [x, w] of [[-9, 3], [-0.7, 7], [8.6, 4]] as const) notices(m, x, 1.1, 9.6, Math.PI, w, 3.4, Math.round(2 * w));
  clock(m, -11.36, 6.2, -5, Math.PI / 2, 0.9);
  // Needles, by the thousand, for putting back what the drums lost: each size on its own stand along the wall.
  for (const [z, h] of [[-12, 2.6], [-8.6, 2.2], [-5.2, 1.8], [-1.8, 1.4]] as const) k.hackle(m, 10.4, 0, z, 2.6, h, { yaw: -Math.PI / 2, fluff: 0 });
  // One track across the boards, and it isn't forty years old.
  trail(m, track([[-11, 0, 7.3], [-9, 0, 6.8], [-8.6, 0, 3], [-8.4, 0, 1.6]], 1.6), () => 0, [-11.2, 11, -15, 9]);
  portal(m, r, 'dr-8', { lamp: false });
  portal(m, r, 'dr-9', { lamp: false });
  r.mark('pin', -7.56, 1.17, 2.36, -Math.PI / 2);
};

/* ---------- Picker Hall ---------- */
const pickerhall: Shape = (m, r) => {
  const low = after(r),
    wave = swell(r),
    // A tongue of combed lint, worn down the middle where the pickers ducked under the teeth.
    tongue = track([[-5.7, 0, -15.8], [-5.7, 0.2, -12], [-4.4, 0.7, -5], [-4.8, 0.32, 2], [-3.3, 0.18, 7.8], [-2, 0.45, 11.4]], 2.4),
    ground: Ground = pressed((x, z) => 1.1 + 0.9 * wave(x, z, 9) + 1.6 * hump(x, z, 10, 12, 22, 14) + 1.4 * hump(x, z, -14, 12, 14, 20)
      + 0.95 * hump(x, z, -7.6, 7, 3.8, 10) + 1.2 * hump(x, z, 2, 8, 4, 12), [tongue], 2.6);
  r.floor({ ...boards, tint: 0x7a6e6c });
  skirt(m, r);
  const lies = land(m, r, (x, z) => Math.max(0.03, ground(x, z)), { step: 1.12 });
  r.walls(brown, { reveal: old });
  r.ceiling(sooty, { y: 47.3 });
  for (const z of [-10, -2, 6]) girder(m, [-15.4, 46.2, z], [15.4, 46.2, z], 1.4, { every: 2.6 });
  // The mill's columns, lagged with cork so that nothing should strike a spark off them.
  r.daylight();
  const lagging = k.corkPillar(m, 10, 0, -10, 3, 45.6, { tint: 0xb09678, shelves: 3, hoops: true, rest: [[-0.6, 5.1], [-1.75, 7.2]] });
  for (const [x, z] of [[-10.8, 9.6], [7.4, 6.4]] as const) k.corkPillar(m, x, 0, z, 3.2, 45.6, { tint: 0x908080, shelves: 3, hoops: true });
  for (const [x, z] of [[-10.8, 9.6], [7.4, 6.4], [10, -10]] as const) m.box(x, 46.08, z, 2.55, 1.22, 2.55, dark);
  picker(m, lagging);
  // The high eastern light catches the winding barrel and reaches the broken floor in strips.
  along(m, r, 'e', () => {
    for (const z of [-5.4, 4.6]) for (const y of [14, 25.1, 36]) {
      pane(m, z, y, 7.1, 8.2, { packed: y < 16 ? 0.63 : 0.18, tint: 0xb1c8f5, lit: y < 16 ? 0.66 : 0.92 });
      for (const d of [-1.8, 0, 1.8]) m.box(z + d, y, 0.11, 0.12, 8.2, 0.12, { ...dark, solid: false }, 'tbn');
    }
  });
  m.lamp(11.8, 27, 3, 0xb5d5ff, 21, 2.3);
  m.lamp(7.2, 30.1, -3, 0xc8daff, 13, 2.3);
  m.lamp(10.4, 15, 2, 0xb5caff, 16, 1.7);
  m.lamp(-3, 4, 11, 0xffecc8, 15, 3.9);
  m.lamp(-5, 6, 3, 0xbdceff, 11, 1.7);
  // The wind main, on its way from the Blow Room.
  duct(m, [[15.5, 34, -13], [-15.5, 34, -13]], 1.3);
  // What is left of three floors, round the walls.
  for (const y of [12, 23, 34]) {
    storey(m, -15.4, 15.4, 13.4, 15.4, y, { joists: false });
    storey(m, -15.4, -13.2, -15.4, 13.4, y, { joists: false });
    for (const z of [-10, -2, 6]) m.box(-14.3, y - 0.9, z, 2.2, 0.68, 0.4, dark);
  }
  // Below, the lint has got to the lintels. From the first floor up there is an evening behind the glass, and the floors that have gone stand across it.
  for (const s of ['w', 'n'] as const) for (const y of [2.6, 14, 25, 36]) windows(m, r, s, y, 2.6, 6, { packed: y < 10 ? 0.92 : y < 20 ? 0.5 : 0.3, lit: y < 10 ? 0.4 : 0.9, tint: s === 'w' && y > 10 ? 0xffd9a4 : 0xaeb8e8, skip: (u) => Math.abs(u) > 13 || (s === 'n' && y < 20 && u > 5) });
  // But for one, by the way up, that is as wide as three and goes up through the floor that isn't there any more. Whoever gets as far as its sill has steps
  // from there: two bars of stone, a stretch apart, with nothing behind them but the evening.
  along(m, r, 'n', () => {
    pane(m, 9.9, 2.4, 5, 11.4, { packed: low ? 0.05 : 0.2, lit: 1, tint: low ? 0xfff0dc : 0xd4dcff });
    for (const s of [-1.25, 0, 1.25]) m.box(9.9 + s, 2.4, 0.1, 0.14, 11.4, 0.12, deco(dark), 'tbn');
    // The upper sill tucks under the gallery. Leave the climber headroom at its end.
    for (const [x0, x1, y] of [[7.2, 9.3, 5.7], [10.8, 12.6, 7.76]] as const) m.box((x0 + x1) / 2, y - 0.3, 0.55, x1 - x0, 0.3, 1.1, { ...brown, tint: 0xb8a294 });
  });
  m.lamp(9.9, 7, -14, low ? 0xfff0dc : 0xd4dcff, 11, 1.8);
  along(m, r, 's', () => {
    for (const u of [-8, 0, 8])
      for (const [y, h] of [[3, 7.4], [13.4, 8.2], [24.4, 8.2], [35.4, 8.2]] as const) {
        // Behind the last of these is the loft.
        if (u < -4 && y > 20 && y < 40) continue;
        pane(m, u, y < 10 ? 1.1 : y, y < 10 ? 7.23 : 5.6, y < 10 ? 9.4 : h, { packed: low ? 0.05 : y < 10 ? 0.19 : y < 20 ? 0.22 : 0.14, lit: y < 10 ? 1.55 : 1, tint: y < 10 ? 0xffebcd : 0xffc884 });
        for (const s of [-1.4, 0, 1.4]) m.box(u + s, y, 0.1, 0.14, h, 0.12, deco(dark), 'tbn');
      }
  });
  // Where the floors went through, once.
  for (const y of [12, 23, 34])
    for (const z of y < 13 ? [-3, 2, 7, 12] : [-13, -8, -3, 2, 7, 12]) m.box(14.9, y - 0.73, z, 1 + ((z * 7 + y) % 5) * 0.3, 0.5, 0.36, { ...sooty });
  // The planks are still square under the quilt. The jacket round its pier takes
  // a pin on either face, leaving a clear swing from the counterweight at z = 6.
  k.corkPillar(m, -13.86, 0, 2.48, 2.63, 11.32, { hoops: true, shelves: 0 });
  for (const [a, y] of [[3.13, 4.64], [2.35, 6.44], [1.57, 8.24], [0.79, 10.04]]) {
    m.at(-13.86, y, 2.48, a, () => {
      m.box(0, -0.27, 1.85, 1.49, 0.27, 1.64, { tex: 'cork', tint: 0xecbd88, solid: 'cork' });
      beam(m, [0, -1.34, 1.15], [0, -0.27, 2.1], 0.19, 0.18, deco(dark));
    });
  }
  for (const [y, from, to] of [[12, 13.4, 7.18], [12, 4.82, -15.4], [23, 13.4, -15.4]]) c.brokenEdge(m, [-13.19, y - 0.015, from], [-13.19, y - 0.015, to], { ...boards, tint: 0x9a8c86 }, { reach: 1.1 });
  // Thin stone return at the window, before the first deep iron girder.
  m.box(14, 9.86, -14.775, 2.74, 0.14, 0.85, { ...brown, tint: 0xb8a294 });
  gallery(m, [14, 10, -14.35], [14, 10, -9.4], 2.74, { hold: 'left', rail: '' });
  // Up there it has been cut back to a landing, with a rail: straight ahead one looks down on all of it, and the stair is to the left.
  storey(m, 9.8, 11.5, 11.7, 15.4, 30, { joists: false });
  storey(m, 11.5, 14.8, 13.2, 15.4, 30, { joists: false });
  rail(m, [11.6, 30, 13.3], [14.8, 30, 13.3]);
  k.light(m, r, 10.1, 30, 11.95, { kind: 'post', h: 1.7, yaw: 0.6, reach: 9, power: 2 });
  k.light(m, r, 15.38, 21.7, -10.5, { kind: 'wall', yaw: -Math.PI / 2, size: 1.4, reach: 10, power: 2 });
  // What the first floor has left along the east wall, still lying on the ends of its beams: a run and a jump from each to the next, round to the south side.
  for (const [z0, z1, y, x0] of [[-7.4, -5.7, 11, 13.2], [-3.9, -2.2, 12, 13], [1, 2.7, 12, 13.3], [5.9, 7.6, 12, 13], [10.8, 13.4, 12, 13.2]] as const) {
    m.box((x0 + 15.4) / 2, y - 0.2, (z0 + z1) / 2, 15.4 - x0, 0.2, z1 - z0, { ...sooty, cell: 2.6 }, 'e', { ...boards, tint: 0xa8988e });
    for (const z of [z0 + 0.3, z1 - 0.3]) beam(m, [15.4, y - 2, z], [x0 + 0.5, y - 0.3, z], 0.16, 0.2, deco(sooty));

    // The end of every board where it snapped.
    c.brokenEdge(m, [x0 + 0.01, y - 0.015, z1 - 0.1], [x0 + 0.01, y - 0.015, z0 + 0.1], { ...boards, tint: 0xa8988e }, { reach: 0.6 });
  }
  // The stair the pickers went home by: across the south windows, twice as high as a house, and in at the loft.
  const pale: Coat = { ...old, tint: 0xb09a88, foot: 0 };
  storey(m, -13.2, -10.6, 11.7, 13.4, 12, { joists: false });
  flight(m, [-10.7, 12, 12.55], [1.6, 23, 12.55], 1.6, { rail: 'l', coat: pale });
  storey(m, 1.5, 3.4, 11.7, 13.4, 23, { joists: false });
  flight(m, [3.3, 23, 12.55], [9.9, 30, 12.55], 1.6, { rail: 'l', coat: pale });
  for (const [x, y] of [[-7.6, 14.5], [-3.4, 18.3], [0.6, 21.8], [5.6, 25.1], [8.4, 28.1]] as const) {
    beam(m, [x, y - 0.1, 15.4], [x, y - 0.1, 11.8], 0.2, 0.24, deco(sooty));
    beam(m, [x, y - 2.6, 15.4], [x, y - 0.2, 12.6], 0.16, 0.2, deco(sooty));
  }
  for (const [x, y] of [[-12, 12], [2.5, 23]] as const) beam(m, [x, y - 2.4, 15.4], [x, y - 0.6, 12.2], 0.18, 0.22, deco(sooty));
  // The beams' ends lie on a ledge, and each has its strut under it.
  for (const y of [12, 23, 34]) {
    m.box(15.25, y - 1.02, y < 13 ? 4.5 : 0, 0.34, 0.32, y < 13 ? 21.6 : 30.6, deco(sooty));
    for (const z of y < 13 ? [-3, 2, 7, 12] : [-13, -8, -3, 2, 7, 12]) beam(m, [15.4, y - 2.3, z], [14.5, y - 0.72, z], 0.16, 0.2, deco(sooty));
  }
  for (const [y, tint, by] of [[7, 0x9aa6e0, 1.2], [18, 0xffd2a0, 1.5], [30, 0xffd2a0, 1.5], [42, 0xffd2a0, 1.2]] as const) m.lamp(0, y, 3, tint, 24, by);
  // Where it goes from here: round the thickest of them, up to where somebody could step off, and in at the door.
  k.light(m, r, 15.38, 12.64, -9.7, { kind: 'wall', yaw: -Math.PI / 2, reach: 13, power: 2.6 });
  if (!low) {
    // The wool goes under the open part of the comb, catches a tooth and comes back to the climb.
    const laid = (pts: P[]) => c.spline(pts, pts.length * 4).map(([x, , z]): P => [x, lies(x, z) + 0.065, z]);
    const up = Array.from({ length: 31 }, (_, i): P => {
      const h = 1.58 + 4.02 * i / 30, r = lagging(h) + 0.048, a = mix(-1.22, -tau * 1.25, i / 30);
      return [10 + r * Math.sin(a), h, -10 + r * Math.cos(a)];
    });
    thread(m, [...laid([[-5.7, 0, -15.6], [-5.6, 0, -11.5], [-4.3, 0, -6], [-5.04, 0, -2], [-4.8, 0, 2], [-3.65, 0, 5], [-2.9, 0, 7.4]]),
      [-2.09, 1.84, 7.64], [-1.93, 1.91, 7.84], ...laid([[-0.6, 0, 7.4], [2, 0, 5], [4.6, 0, 1.4], [5.5, 0, -4], [8, 0, -8]]),
      ...up, [7.9, 5.78, -14.6], [9, 5.78, -14.8], [10, 6.8, -14.6], [11, 7.98, -14.7], [12, 7.98, -14.8], [12.5, 9, -14.5], [12.9, 10.07, -14.2], [14.2, 10.07, -13.4], [15.6, 10.07, -12.7]], 0.058, 202);
  }
  // By the south windows, in what is left of the day.
  for (const x of [-8, 0, 8]) m.lamp(x, 11, 11, 0xffb870, 13, 1.7);
  portal(m, r, 'dr-9');
  portal(m, r, 'dr-10');
  // What a Loom Weight does to one of these: to be seen before one meets the big one.
  stopped(m, -10.4, Math.max(0.03, ground(-10.4, -11.6)), -11.6, 1.05);
  m.lamp(-8.4, 3.6, -10.6, 0xffc890, 8, 2.4);
  r.mark('stopped', -10, 1.6 + Math.max(0.03, ground(-10.4, -11.6)), -11.2);
  r.mark('quilt', -14.3, 12.02, 6);
  for (const [x, z] of [[-10, 8], [11, 12], [2, -12]] as const) r.mark('teasel', x, Math.max(0.03, ground(x, z)), z);
  for (const [x, z] of [[13.6, -13], [-13, -10]] as const) r.mark('den', x, Math.max(0.03, ground(x, z)), z);
  for (const [x, z] of [[-2, 2], [6, 10], [-10, -6]] as const) r.mark('haunt', x, Math.max(0.03, ground(x, z)), z);
  portal(m, r, 'dr-13');
};

/* ---------- The Sorting Loft ---------- */
/** The cabinet: one and a half turns round the middle column, `at` 0..1 along it. It starts as a step and ends as high as a house. */
const COIL = { x: -2, z: 2, long: 1.5, r0: 8.4, pitch: 3.75, thick: 0.8 } as const;
const coil = (t: number, off = 0): [x: number, z: number, a: number] => {
  const a = Math.PI - t * COIL.long * tau,
    q = COIL.r0 - t * COIL.long * COIL.pitch + off;
  return [COIL.x + Math.sin(a) * q, COIL.z + Math.cos(a) * q, a];
};
/** Drawers on both sides of it, a man's chest at the beginning and a match-box at the end, and hardly one in thirty not quite shut. */
function cabinet(m: Mason) {
  const n = 50,
    rnd = chance(m, 2, 6, 2),
    high = (t: number) => 1.05 + 4.6 * t ** 1.15,
    carcase: Coat = { ...old, tint: 0x5c463c, foot: 0, cell: 99 },
    brass = deco({ tex: 'iron', tint: 0xd8a858 }),
    front = [0xc09a78, 0xd0a884, 0xac8668, 0xdcb890, 0xb89274];
  for (let i = 0; i < n; i++) {
    const [t0, t1] = [i / n, (i + 1) / n],
      t = (t0 + t1) / 2,
      s = mix(1, 0.4, t ** 0.7),
      half = COIL.thick / 2,
      p = (u: number, off: number, y: number): P => {
        const [x, z] = coil(u, off);
        return [x, y, z];
      },
      [h0, h1] = [high(t0), high(t1)],
      up = (u: number, long: number): [number, number][] => [[0, 0], [long, 0], [long, h1], [0, h0]].map(([a, b]) => [(a + u) / 2.6, b / 2.6]);
    const L = Math.hypot(p(t1, 0, 0)[0] - p(t0, 0, 0)[0], p(t1, 0, 0)[2] - p(t0, 0, 0)[2]);
    // Going in, the middle is on the right.
    m.quad(p(t1, half, 0), p(t0, half, 0), p(t0, half, h0), p(t1, half, h1), carcase, up(i, L));
    m.quad(p(t0, -half, 0), p(t1, -half, 0), p(t1, -half, h1), p(t0, -half, h0), carcase, up(i, L));
    m.quad(p(t0, -half - 0.06, h0), p(t1, -half - 0.06, h1), p(t1, half + 0.06, h1), p(t0, half + 0.06, h0), { ...old, tint: 0xb89a7e, foot: 0, cell: 99 }, [[0, 0], [L / 2.6, 0], [L / 2.6, 0.4], [0, 0.4]]);
    for (const e of [-1, 1]) {
      const off = e * (half + 0.035),
        cols = Math.max(1, Math.round(L / s)),
        dy = s * 0.72,
        rows = Math.floor((Math.min(h0, h1) - 0.12) / dy);
      for (let c0 = 0; c0 < cols; c0++)
        for (let j = 0; j < rows; j++) {
          const [u0, u1] = [mix(t0, t1, (c0 + 0.05) / cols), mix(t0, t1, (c0 + 0.95) / cols)],
            [y0, y1] = [0.1 + j * dy, 0.1 + (j + 0.93) * dy],
            out = rnd() < 0.05 && y0 < 2.8 ? 0.12 + rnd() * 0.3 : 0,
            face = (q: number, y: number) => p(q, off + e * out, y),
            [a, b] = e > 0 ? [u1, u0] : [u0, u1],
            coat: Coat = { ...old, tint: front[Math.floor(rnd() * 5)], foot: 0, cell: 99, solid: false };
          // Along the way in the day from the roof runs down them, and they are the lighter the higher they are.
          const day = e > 0 ? 0.34 * smooth(0.4, 0.55, t) : 0,
            [g0, g1] = [day * (y0 / h1) ** 1.4, day * (y1 / h1) ** 1.4];
          m.quad(face(a, y0), face(b, y0), face(b, y1), face(a, y1), coat, [[0, 0], [s / 2, 0], [s / 2, dy / 2], [0, dy / 2]], day ? { glow: [g0, g0, g1, g1] } : undefined);
          if (out) {
            for (const [q, w] of [[a, b], [b, a]] as const) m.quad(p(q, off, y0), p(q, off, y1), face(q, y1), face(q, y0), { ...coat, double: true }), void w;
            m.quad(face(a, y1 - 0.05), face(b, y1 - 0.05), p(b, off, y1 - 0.05), p(a, off, y1 - 0.05), { ...k.floor, tint: [0xf0e6d4, 0xc8583c, 0x6a84a8][Math.floor(rnd() * 3)], solid: false, cell: 99 });
          }
          // The sorter kept a snip of the right cloth under the pull.
          if ((i + c0 + j) % 3 === 0 || out) {
            const tint = [0x2a6a68, 0xe5bd65, 0x9f402b, 0xe7d8ac, 0x455173][Math.floor(i / 4 + j / 3) % 5],
              label = (u: number, v: number) => p(mix(a, b, u), off + e * (out + 0.018 + (1 - v) * 0.035), y0 + dy * v);
            m.quad(label(0.26, out ? -0.39 : 0.1), label(0.7, out ? -0.27 : 0.12), label(0.72, 0.44), label(0.28, 0.44), deco({ tex: 'cloth', tint, double: true }));
          }
          // A knob, and under it a label.
          const mid = (u0 + u1) / 2,
            w = 0.07 * s ** 0.5,
            ym = (y0 + y1) / 2 + 0.06 * s,
            tip = p(mid, off + e * (out + 0.1 * s ** 0.5), ym),
            k0 = [0, 1, 2].map((q): P => {
              const [x, , z] = p(mid + ((e * Math.sin((q * tau) / 3) * w) / L) * (t1 - t0) * -1, off + e * out, 0);
              return [x, ym + Math.cos((q * tau) / 3) * w, z];
            });
          for (let q = 0; q < 3; q++) m.tri(k0[q], k0[(q + 1) % 3], tip, { ...brass, double: true });
        }
    }
    // The scalloped crown of the drawers catches the light all the way round.
    for (const e of [-1, 1]) {
      const edge = e * (half + 0.045);
      m.bar(p(t0, edge, h0 - 0.063), p(t1, edge, h1 - 0.063), 0.078, deco({ ...old, tint: 0x5a362c }), 5);
      m.bar(p(t0, edge, h0 + 0.012), p(t1, edge, h1 + 0.012), 0.028, gilt, 5);
      if (i % 4 === 0) {
        const q = p(t0, edge, 0);
        m.box(q[0], 0, q[2], 0.097, h0, 0.097, deco({ ...iron, tint: 0x5d4038 }), 'b');
        for (const h of [0.19, h0 - 0.22]) m.bar(p(t0, edge, h), p(t0, edge + e * 0.08, h), 0.042, brass, 6);
      }
    }
    if (i && i < n - 1) continue;
    const q = i ? t1 : t0,
      h = i ? h1 : h0;
    m.quad(p(q, i ? -half : half, 0), p(q, i ? half : -half, 0), p(q, i ? half : -half, h), p(q, i ? -half : half, h), { ...carcase, tint: 0x9a7a5e });
  }
}
/** A button, `R` to its edge, standing on its rim at (x,y,z) and leaning back; it faces `yaw`. */
function button(m: Mason, x: number, y: number, z: number, R: number, yaw: number, tint: number, lean = 0.2) {
  c.tilted(m, x, y + R * Math.cos(lean) - 0.01, z, yaw, Math.PI / 2 - lean, 0, () => {
    const coat: Coat = { tex: 'plain', tint, solid: R > 0.25 ? 'wood' : false, cell: 99 };
    turned(m, 0, -R * 0.14, 0, R > 0.3 ? [[0, R * 0.92], [R * 0.1, R], [R * 0.22, R * 0.96], [R * 0.24, R * 0.76], [R * 0.14, R * 0.7]] : [[0, R], [R * 0.2, R]], R > 0.6 ? 20 : R > 0.2 ? 12 : 8, coat, { cap: { ...coat, tint: shade(tint, 0.86) } });
    if (R > 1.4) {
      // Heavy cord pulled through all four eyes, the cut end curling on the floor.
      const cord = deco({ tex: 'twist', tint: 0xffdfa5, glow: 0.22 });
      for (const e of [-1, 1]) {
        const h = e < 0 ? 0.146 : 0.29;
        tube(m, c.spline([[-0.35, 0, -0.35 * e], [-0.31, h * 0.9, -0.33 * e], [0.02, h, 0], [0.33, h * 0.84, 0.32 * e], [0.35, 0, 0.35 * e]], 16) as P[], (t) => 0.057 * (0.36 + 0.64 * Math.sin(t * Math.PI)), cord, { n: 8 });
      }
      tube(m, c.spline([[0.4, 0.04, 0.37], [0.5, 0.28, 0.46], [0.73, 0.36, 0.9], [0.8, 0.57, 1.29],
        [0.74, 1, 1.66], [0.23, 1.42, 1.78], [-0.15, 1.37, 1.76], [-0.28, 1.07, 1.7], [0.13, 0.88, 1.64]], 36) as P[], (t) => 0.049 - 0.026 * t, cord, { n: 7 });
    }
    if (R > 0.12) for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) m.poly(Array.from({ length: 6 }, (_, i): P => [u * R * 0.24 + Math.sin((i / 6) * tau) * R * 0.12, R * 0.02, v * R * 0.24 + Math.cos((i / 6) * tau) * R * 0.12]), { tint: 0x2a1c1c, solid: false, cell: 99 });
  });
}
const sortingloft: Shape = (m, r) => {
  r.floor({ ...boards, tint: 0xa3917f });
  skirt(m, r);
  r.walls(brown, { reveal: old });
  r.ceiling(sooty, { y: 11 });
  c.joists(m, [-11, 11, -11.3], [11, 11, -11.3], 22.6, sooty, { every: 2.2, h: 0.32 });
  columns(m, r, 0, 10.6, { r: 0.24 });
  cabinet(m);
  // Rolls of ribbon above the shelf of boots. The red button has its own slit of day.
  for (let i = 0; i < 7; i++) {
    const z = -4.9 + i * 0.86, h = 2.7 + 0.83 * Math.sin(i * 1.7),
      fabric = deco({ tex: 'cloth', tint: [0x405660, 0xc4a070, 0x794535, 0x284048][i % 4] });
    m.box(-11.32, h, z, 0.12, 10.7 - h, 0.79, fabric, 't');
    m.bar([-11.28, h, z - 0.4], [-11.28, h, z + 0.4], 0.26, fabric, 10);
    m.bar([-11.28, h, z - 0.49], [-11.28, h, z + 0.49], 0.071, gilt, 7);
  }
  c.daylight(m, null, -9.6, 10.63, -2.6, 2.4, 1.25, { down: 10, color: 0xffebca, power: 1.6, n: 1 });
  m.lamp(-10.3, 3.2, -3.5, 0xffdaab, 6.5, 1.7);
  // One of every button, by size. The first would do for a coat as big as the mill; the last three are in a saucer.
  const dyes = [0xc8442e, 0xf0e2c4, 0x35507c, 0x6d8b64, 0xe8dcc8, 0x8a4c6a, 0xb8683c, 0xf0e2c4, 0x3f6f74, 0xc8442e, 0xe0d4c0];
  button(m, -9.7, 0, -1.4, 1.45, 2.86, dyes[0], 0.26);
  button(m, -7.4, 0, 9.9, 1.2, 2.5, dyes[2], 0.24);
  for (let i = 0; i < 25; i++) {
    // Somebody has gone out with the seventh, and its place is kept.
    if (i === 6) continue;
    const t = 0.03 + 0.036 * i ** 0.94,
      R = 0.92 * 0.885 ** i,
      [x, z, a] = coil(t, -COIL.thick / 2 - 0.06 - R * 0.24);
    button(m, x, 0, z, R, a + Math.PI, dyes[(i * 3 + 1) % 11], 0.2);
  }
  const [gx, gz, ga] = coil(0.03 + 0.036 * 6 ** 0.94, -COIL.thick / 2 - 0.5);
  m.at(gx, 0, gz, ga + Math.PI, () => m.quad([-0.5, 0.02, 0.3], [0.5, 0.02, 0.3], [0.5, 0.02, -0.3], [-0.5, 0.02, -0.3], { ...boards, tint: 0xe4cfae, solid: false, cell: 99 }));
  // Where whoever does it sits: right in the middle, with what day there is coming down on the table.
  c.daylight(m, null, -1.2, 10.64, 2.7, 3.6, 3.6, { down: 10, color: 0xffe2b4, power: 2.6, n: 2 });
  m.lamp(-1.2, 2.4, 2.8, 0xffd9a0, 7, 1.4);
  m.lamp(-1.2, 7.4, 2.7, 0xffd090, 15, 2.6);
  // Two slits in the roof along the way in. The day falls down the front of the inner drawers, and draws a line on the boards at their foot, and on past the last of them to the table.
  for (const [x, z, w, d] of [[2.6, -1.4, 1.2, 3.6], [-1.3, 6.7, 3.6, 1.2]] as const) c.daylight(m, null, x, 10.64, z, w, d, { down: 9, color: 0xfff0d6, power: 1.7, n: 1 });
  for (let i = 0; i < 36; i++) {
    const at = (t: number, off: number, u: number): [P, number, [number, number]] => {
        const [x, z] = coil(t, off);
        return [[x, 0.025, z], 1.3 * smooth(0.4, 0.55, t) * (1 - smooth(1.12, 1.24, t)) * (1 - 0.85 * u), [x / 2.6, z / 2.6]];
      },
      [t0, t1] = [mix(0.4, 1.24, i / 36), mix(0.4, 1.24, (i + 1) / 36)],
      q = [at(t0, 0.5, 0), at(t0, 1.9, 1), at(t1, 1.9, 1), at(t1, 0.5, 0)];
    m.quad(q[0][0], q[1][0], q[2][0], q[3][0], { ...boards, tint: 0xffdca0, solid: false, cell: 99, double: true }, q.map((p) => p[2]), { glow: q.map((p) => p[1]) });
  }
  // From the side one comes in on, so that every drawer has its edge and the red one is red.
  m.lamp(-5.4, 5.6, -9.2, 0xffdcae, 15, 2.6);
  m.lamp(8.4, 5, 4, 0xffcf98, 11, 1.7);
  k.light(m, r, -7.7, 10.8, -8, { drop: 4, reach: 13, power: 2 });
  k.light(m, r, 9, 10.8, 5.4, { drop: 5, reach: 12, power: 1.6 });
  portal(m, r, 'dr-13', { lamp: false });
  m.box(-0.9, 0, 3.05, 2.2, 0.9, 1, { ...old, tint: 0xa38c78 }, 'b');
  // The little balance is still out by one button.
  m.at(-0.88, 0.9, 2.75, 0, () => {
    turned(m, 0, 0, 0, [[0, 0.21], [0.07, 0.18], [0.13, 0.06], [0.94, 0.044], [1.06, 0.08], [1.14, 0.018]], 10, gilt);
    m.bar([-0.57, 0.89, 0], [0.57, 1.01, 0], 0.038, gilt, 7);
    for (const s of [-1, 1]) {
      const x = s * 0.51, y = 0.95 + s * 0.054;
      for (const a of [0, tau / 3, -tau / 3]) m.bar([x, y, 0], [x + Math.sin(a) * 0.21, y - 0.56, Math.cos(a) * 0.21], 0.009, gilt, 4);
      turned(m, x, y - 0.64, 0, [[0, 0.09], [0.05, 0.18], [0.09, 0.216], [0.11, 0.21]], 10, gilt);
      turned(m, x, y - 0.53, 0, [[0, 0.07], [0.036, 0.07]], 8, deco({ tint: s > 0 ? 0xe9dfc6 : 0xae321e }));
    }
    for (let i = 0; i < 6; i++) {
      const radius = 0.082 - i * 0.008;
      turned(m, 0.49 - i * 0.19, 0, 0.6 + 0.11 * Math.sin(i), [[0, radius], [0.036, radius]], 10, deco({ tint: dyes[i] }));
    }
  });
  turned(m, -1.7, 0.9, 2.8, [[0, 0.1], [0.05, 0.2], [0.07, 0.17]], 10, { tint: 0xe9dfc6, solid: false, cell: 99 });
  for (const [u, v, q] of [[0, 0, 0xc8442e], [0.06, 0.04, 0x35507c], [-0.05, 0.05, 0xf0e2c4]] as const) turned(m, -1.7 + u, 0.95, 2.8 + v, [[0, 0.03], [0.02, 0.03]], 6, deco({ tint: q }));
  // One of every pair. Along the wall by size, and dusted.
  boots(m, [11.3, 0, 7], [11.3, 0, -11], 26, true);
  m.box(-11.2, 1.3, 0, 0.5, 0.08, 20, { ...old, tint: 0xa8937e });
  boots(m, [-11.4, 1.38, -9.6], [-11.4, 1.38, 9.6], 30, true);
  scales(m, 9, 0, 9.4, 0.7);
  skep(m, 1.6, 0, -10.2, 0.5);
  skep(m, 10, 0, -10, 0.2, false);
  r.mark('page', -0.1, 0.92, 2.85);
  r.mark('head', -1.75, 0.92, 3.3);
};

export default { mill, drums, needleroom, pickerhall, sortingloft };
