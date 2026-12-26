/** The working floors under all that: the old mill with its attic window, the drum shop, the store with the coats, the picker hall, and a loft of lost things. */
import type { Shape } from '../../types';
import {
  after, boards, c, columns, dark, deco, duct, flight, gallery, girder, hump, iron, k, land, lineShaft, old, portal, pressed, rail, smooth, swell, track, trail, tube, turned, warmth, windows,
  type Coat, type Ground, type Mason, type P,
} from './mill';
import { bench, boots, cans, clock, desk, mitts, notices, scales, skep } from './dress';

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
    heap: Ground = (x, z) => 0.04 + (low ? 1.2 : 3.4) * hump(x, z, 0.5, 0, 15, 16) + (low ? 0.4 : 1.8) * hump(x, z, -17, 3, 9, 18) + 0.7 * hump(x, z, 17, 1, 8, 12);
  r.floor({ ...boards, tint: 0x94867e });
  land(m, r, heap, { step: 1.6, bare: 0.12 });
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
  columns(m, r, A, 28.4, { r: 0.25, skip: (_, z) => z < 5 });
  // The wind main, through the attic from end to end.
  duct(m, [[-6, 28, -21.5], [-6, 28, 21.5]], 1.3);
  // Down.
  flight(m, [-13, B, -18.2], [-13, A, -7.9], 2.4, { rail: 'r' });
  flight(m, [10.2, 0, 14], [10.2, B, 3.9], 2.3, { rail: 'l' });
  // Glass, with the drift against it.
  for (const s of ['e', 'w'] as const) {
    for (const [y, h] of [[1.6, 5], [B + 1.4, 5], [A + 1.4, 6]] as const) windows(m, r, s, y, 2.8, h, { packed: low ? 0.08 : y < A ? 0.92 : 0.5, lit: low ? 0.85 : 0.5, tint: low ? 0xe6e2f0 : 0xb9bce0, skip: (z) => (s === 'e' && y < 3 && Math.abs(z - 11.3) < 4) || (y > A && z < 5) });
  }
  m.lamp(0, 24, -6, 0xcfd0ee, 26, low ? 1.6 : 1);
  m.lamp(-12, 4, -2, 0xb4b8e4, 16, 1);
  // The feeder of the first card, across the way north. What wind there is comes out under it.
  const F: Coat = { ...old, tint: 0x8a7b74 };
  for (const s of [-1, 1]) m.box(-3.7 + s * 2.9, 0, -18.2, 1.2, 4.6, 6.4, F);
  // Its throat: two rollers one can lie down under, and wire over them, so that from the drums one sees into the mill and not at the back of a box.
  for (const [y, z, h] of [[1.58, -15.6, 0.46], [2.1, -16.6, 0.5]] as const) k.roller(m, -3.7, y, z, h * 2, 4.7, { stand: false, wool: true });
  m.clip(-3.7, 1.05, -16.1, 4.6, 3.55, 1.6, 'metal');
  m.box(-3.7, 2.5, -16.1, 4.6, 2.1, 0.1, { tex: 'grate', tint: 0x9a94a2, solid: 'metal' }, 'tbew');
  for (const x of [-4.9, -3.7, -2.5]) m.box(x, 2.45, -16.1, 0.1, 2.15, 0.16, deco(dark), 'tb');
  m.box(-3.7, 2.45, -16.1, 4.6, 0.14, 0.3, deco(dark));
  m.box(-3.7, 4.6, -18.2, 7.2, 0.4, 6.6, F);
  k.roller(m, -3.7, 5.9, -16.6, 1.7, 6.4, { stand: false, wool: true });
  k.belt(m, [[-3.7, 5.2, -15.2], [-3.7, 4.2, -13.6], [-3.7, 2.6, -12.2]], 3.6, { solid: false });
  if (!low) m.zone('wind', -3.7, 0, -16, 4.4, 1.1, 2.6, { way: [0, 0, 24] });
  k.stove(m, r, -14.6, 0, 18.6, { pipe: 8.6 });
  k.light(m, r, -4, A + 9, 14, { drop: 4, reach: 14, power: 1.7 });
  k.light(m, r, 12, B + 8.4, -10, { drop: 3, reach: 13, power: 1.5 });
  k.light(m, r, -9, 8.4, 11, { drop: 3, reach: 12, power: 1.5 });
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
  for (const [x, z, f] of [[9.6, 19.4, 0], [11.4, 18.6, 1], [10.4, 16.8, 0], [13.2, 20, 0]] as const) skep(m, x, A, z, x, !!f);
  k.lapRoll(m, 5.4, A, 19.2, 1.5, 2.8, { yaw: 0.2 });
  k.lapRoll(m, 5.2, A, 17.2, 1.5, 2.8, { yaw: 0.12 });
  mitts(m, [-16.8, A + 2.6, 12], [-7.8, A + 2.5, 18], 6);
  // By the stove: somebody's evening.
  boots(m, [-16.8, 0, 20.9], [-13.2, 0, 20.9], 3);
  bench(m, [-16.6, 0, 15.2], [-12.8, 0, 14.9]);
  // What the card made, waiting for the belt to come back for it.
  cans(m, [[2.2, 0.05, -19.4], [3.4, 0.05, -18.8], [2.6, 0.05, -17.8], [4.6, 0.05, -20], [-9.6, 0.05, -19.8], [-10.6, 0.05, -18.7]], {});
  r.mark('page', 12.6, B + 0.84, -8);
  for (const [x, y, z] of [[15.6, B, -17], [-15.8, 0, -8], [14.6, A, 18]] as const) r.mark('den', x, y, z);
  for (const [x, z] of [[-9, 6], [11, 7]] as const) r.mark('teasel', x, heap(x, z), z);
  for (const [x, z] of [[-10, 14], [4, 16], [-13, -2]] as const) r.mark('haunt', x, heap(x, z), z);
  for (const d of ['dr-6', 'dr-7', 'dr-14']) portal(m, r, d, { lamp: d !== 'dr-7' });
};

/* ---------- Carding Drums ---------- */
/** The three drums: how high, how far along, how thick. Their live halves turn; when the wind has stopped they stand in the shape. */
export const DRUMS = [{ y: 12.1, z: 10.4, R: 3 }, { y: 5.5, z: 1.6, R: 3.4 }, { y: 9.4, z: -8.4, R: 4.4 }] as const;
/** Slats round the last drum, an arm's length deep: they carried the fleece over the top. */
export function paddles(m: Mason, R: number) {
  for (let i = 0; i < 12; i++) c.tilted(m, 0, 0, 0, 0, (i / 12) * Math.PI * 2 + 0.09, 0, () => m.box(0, -0.06, R + 0.24, 14.6, 0.12, 0.62, { ...old, tint: 0xa08c7c, foot: 0 }));
}
const drums: Shape = (m, r) => {
  const low = after(r),
    D = 8,
    wave = swell(r),
    // By the warm wall it never settles.
    pit: Ground = (x, z) => 0.03 + smooth(3, 8.5, Math.hypot(x + 13.4, z - 6)) * (0.6 + 2.4 * hump(x, z, 0, -18, 30, 18) + 1.6 * hump(x, z, 0, 17, 26, 14) + 0.4 * wave(x, z, 8));
  r.floor({ ...boards, tint: 0x7a6e6c });
  land(m, r, pit, { step: 2 });
  r.walls(brown, { reveal: old });
  r.ceiling(sooty, { y: 19.2 });
  c.joists(m, [-13, 19.2, -25.3], [13, 19.2, -25.3], 50.6, sooty, { every: 4.4, h: 0.4 });
  for (const z of [-22, -14, -2, 6, 16]) girder(m, [-13.4, 18.8, z], [13.4, 18.8, z], 1, { every: 2.6 });
  // In at the top, and down to the working deck.
  storey(m, -13.4, 13.4, 20.4, 25.4, 14);
  rail(m, [-13, 14, 20.6], [-1.6, 14, 20.6]);
  rail(m, [2.2, 14, 20.6], [13, 14, 20.6]);
  flight(m, [0.3, D, 14.2], [0.3, 14, 20.5], 2.6, { rail: 'lr' });
  storey(m, -9, 9, 5.4, 15, D);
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
        m.box(-w / 2 + 0.3, 0, 0, 0.6, top, 0.5, iron);
        m.box(w / 2 - 0.3, 0, 0, 0.6, top, 0.5, iron);
        m.box(0, d.y - 0.5, 0, w - 0.1, 1, 0.6, { ...iron, tint: 0x8a8490 });
        // Wire guards, so that nobody lost another sleeve.
        m.box(0, Math.max(5.2, d.y + 0.5), 0, w - 0.04, 13.4 - Math.max(5.2, d.y + 0.5), 0.12, { tex: 'grate', tint: 0x9a94a2, solid: 'metal' }, 'tbew');
        turned(m, 0, d.y - 0.6, 0, [[0, 0.9], [1.2, 0.9]], 8, dark);
      });
  if (low)
    DRUMS.forEach((d, i) => {
      k.roller(m, 0, d.y, d.z, d.R * 2, 16.4, { stand: false });
      if (i === 2) m.at(0, d.y, d.z, 0, () => paddles(m, d.R));
    });
  lineShaft(m, [-11, 16.6, 19], [-11, 16.6, -23], { every: 8.4, roof: 18.8, to: [null, [-10, 12, 10.4], [-10, 6, 1.6], [-10, 10, -8.4], null] });
  k.light(m, r, 0.3, 18.8, 23, { drop: 1, reach: 12, power: 1.8 });
  k.light(m, r, 6, 18, -20, { drop: 3, reach: 14, power: 1.8 });
  k.light(m, r, -10.5, 13, 6, { drop: 1, reach: 14, power: 1.6 });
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
  // Up under the roof on the far side, where only something thrown would land.
  m.box(12.2, 15.6, -2, 2.4, 0.3, 3, { ...old });
  for (const z of [-3.2, -0.8]) m.bar([11.2, 15.6, z], [13.3, 14, z], 0.08, dark, 5);
  r.mark('lint', 12.2, 15.92, -2);
};

/* ---------- The Needle Room ---------- */
const needleroom: Shape = (m, r) => {
  r.floor({ ...boards, tint: 0x9c8a7c });
  r.walls(brown, { reveal: old });
  r.ceiling(sooty, { y: 11.2 });
  c.joists(m, [-11, 11.2, -15.3], [11, 11.2, -15.3], 30.6, sooty, { every: 2.2, h: 0.3 });
  columns(m, r, 0, 10.8, { r: 0.24, skip: (x, z) => z > 12 && x > 0 && x < 4 });
  // The notice board: cork, wall to wall. The shop was on the other side of it; the notices were for them.
  m.box(0, 0, 10, 22.8, 7.4, 0.8, { tex: 'cork', tint: 0xcfb48c, solid: 'cork' });
  m.box(0, 7.4, 10, 22.8, 0.3, 1.1, old);
  // Crates on the far side: whoever comes that way can climb back.
  for (const [x, z, w, h] of [[9.6, 13.6, 3, 1.5], [9.9, 11.5, 2, 3], [7.4, 11.5, 2, 4.5], [4.9, 11.5, 2, 6]] as const) m.box(x, 0, z, w, h, 1.9, { ...old, tint: 0x9a8878 }, 'b');
  // Forty coats, on three rails with two sides, and what goes with them.
  for (const x of [-7, -1, 5]) {
    m.box(x, 2.35, -5, 0.3, 0.95, 17, { ...old, tint: 0x85756e });
    for (const z of [-13.35, -7.8, -2.2, 3.35]) m.box(x, 0, z, 0.34, 3.5, 0.34, { ...old, tint: 0x75655e });
    bench(m, [x + 0.62, 0, 3], [x + 0.62, 0, -13]);
    boots(m, [x - 0.16, 0, 3], [x - 0.16, 0, -13], 9);
    k.hooks(m, [x + 0.16, 2.8, -13.2], [x + 0.16, 2.8, 3.2], { each: 1.35, coats: 0.6, hold: false });
    k.hooks(m, [x - 0.16, 2.8, 3.2], [x - 0.16, 2.8, -13.2], { each: 1.35, coats: 0.55, hold: false });
  }
  k.light(m, r, -9.5, 11, 6, { drop: 5, reach: 13, power: 1.8 });
  k.light(m, r, 8, 11, -8, { drop: 5, reach: 13, power: 1.6 });
  k.light(m, r, 0.4, 11, 13, { drop: 4.6, reach: 11, power: 2.4 });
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
  // What came down when they did.
  c.rubble(m, 2.5, 0, 11, 1.1, { tex: 'cork', tint: 0xc9ae88, solid: false }, { n: 9, big: 0.24 });
  k.hooks(m, [-1.2, 1.9, 10.42], [-3.4, 1.9, 10.42], { each: 0.8, coats: 0.4, hold: false });
  notices(m, 0, 1.1, 9.6, Math.PI, 20, 3.4, 34);
  clock(m, -11.36, 6.2, -5, Math.PI / 2, 0.9);
  // Needles, by the thousand, for putting back what the drums lost: each size on its own stand along the wall.
  for (const [z, h] of [[-12, 2.6], [-8.6, 2.2], [-5.2, 1.8], [-1.8, 1.4]] as const) k.hackle(m, 10.4, 0, z, 2.6, h, { yaw: -Math.PI / 2, fluff: 0 });
  // One track across the boards, and it isn't forty years old.
  trail(m, track([[-11, 0, 7.3], [-9, 0, 6.8], [-8.6, 0, 3], [-8.4, 0, 1.6]], 1.6), () => 0, [-11.2, 11, -15, 9]);
  portal(m, r, 'dr-8', { lamp: false });
  portal(m, r, 'dr-9', { lamp: false });
  r.mark('pin', -7.6, 1.05, 2.4, -Math.PI / 2);
};

/* ---------- Picker Hall ---------- */
const pickerhall: Shape = (m, r) => {
  const wave = swell(r),
    ground: Ground = pressed((x, z) => 1.1 + 0.9 * wave(x, z, 9) + 1.6 * hump(x, z, 10, 12, 22, 14) + 1.4 * hump(x, z, -14, 12, 14, 20), [track([[-5.7, 0, -15.8], [-5.7, 0.2, -12], [-2, 0.9, -7]], 2.6)], 3);
  r.floor({ ...boards, tint: 0x7a6e6c });
  land(m, r, (x, z) => Math.max(0.03, ground(x, z)), { step: 1.9 });
  r.walls(brown, { reveal: old });
  r.ceiling(sooty, { y: 47.3 });
  for (const z of [-10, -2, 6]) girder(m, [-15.4, 46.2, z], [15.4, 46.2, z], 1.4, { every: 2.6 });
  // The mill's columns, lagged with cork so that nothing should strike a spark off them.
  for (const [x, z, s, n] of [[-6, -2, 3.2, 5], [2, 6, 3, 4], [10, -10, 3, 3], [10, 6, 3.4, 5], [-6, 6, 2.6, 3], [2, -10, 2.4, 2]] as const) k.corkPillar(m, x, 0, z, s, 45.6, { shelves: n });
  // The wind main, on its way from the Blow Room.
  duct(m, [[15.5, 34, -13], [-15.5, 34, -13]], 1.3);
  // What is left of three floors, round the walls.
  for (const y of [12, 23, 34]) {
    storey(m, -15.4, 15.4, 13.4, 15.4, y, { joists: false });
    storey(m, -15.4, -13.2, -15.4, 13.4, y, { joists: false });
    for (const z of [-10, -2, 6]) m.box(-14.3, y - 0.9, z, 2.2, 0.68, 0.4, dark);
  }
  for (const s of ['w', 's', 'n'] as const) for (const y of [2.6, 14, 25, 36]) windows(m, r, s, y, 2.6, 6, { packed: y < 20 ? 0.9 : 0.4, lit: 0.35 + y * 0.012, tint: 0xc4c4e6, skip: (u) => Math.abs(u) > 13 });
  // Where the floors went through, once.
  for (const y of [12, 23, 34])
    for (const z of y < 13 ? [-3, 2, 7, 12] : [-13, -8, -3, 2, 7, 12]) m.box(14.9, y - 0.7, z, 1 + ((z * 7 + y) % 5) * 0.3, 0.5, 0.36, { ...sooty });
  for (const y of [12, 23]) c.brokenEdge(m, [-13.19, y - 0.015, 13.4], [-13.19, y - 0.015, -15.4], { ...boards, tint: 0x9a8c86 }, { reach: 1.1 });
  gallery(m, [14, 10, -15.2], [14, 10, -9.4], 2.74, { hold: 'left', rail: '' });
  storey(m, 9.8, 14.8, 11.8, 15.4, 30);
  for (const y of [8, 20, 32, 42]) m.lamp(0, y, 0, 0xc8c6e8, 24, 0.9);
  portal(m, r, 'dr-9');
  portal(m, r, 'dr-10');
  r.mark('quilt', -14.3, 12.02, 6);
  for (const [x, z] of [[-10, 8], [11, 12], [2, -12]] as const) r.mark('teasel', x, Math.max(0.03, ground(x, z)), z);
  for (const [x, z] of [[13.6, -13], [-13, -10]] as const) r.mark('den', x, Math.max(0.03, ground(x, z)), z);
  for (const [x, z] of [[-2, 2], [6, 10], [-10, -6]] as const) r.mark('haunt', x, Math.max(0.03, ground(x, z)), z);
  portal(m, r, 'dr-13');
};

/* ---------- The Sorting Loft ---------- */
const sortingloft: Shape = (m, r) => {
  r.floor({ ...boards, tint: 0xa3917f });
  r.walls(brown, { reveal: old });
  r.ceiling(sooty, { y: 11 });
  c.joists(m, [-11, 11, -11.3], [11, 11, -11.3], 22.6, sooty, { every: 2.2, h: 0.32 });
  columns(m, r, 0, 10.6, { r: 0.24 });
  for (const [x, z] of [[-6.4, -2], [3, -2], [-3, 3.5], [6.6, 3.5], [-6.4, 9]] as const) k.finds(m, x, 0, z, { w: 5, rows: 5 });
  k.light(m, r, -7.7, 10.8, -8, { drop: 4, reach: 13, power: 1.8 });
  k.light(m, r, 5, 10.8, 5.4, { drop: 4, reach: 13, power: 1.8 });
  portal(m, r, 'dr-13', { lamp: false });
  m.box(6.8, 0, 9.4, 3, 0.9, 1.4, { ...old, tint: 0xa38c78 }, 'b');
  // One of every pair. Along the wall by size, and dusted.
  boots(m, [11.3, 0, 7], [11.3, 0, -11], 26, true);
  m.box(-11.2, 1.3, 0, 0.5, 0.08, 20, { ...old, tint: 0xa8937e });
  boots(m, [-11.4, 1.38, -9.6], [-11.4, 1.38, 9.6], 30, true);
  scales(m, 1.6, 0, 9, 0.2);
  skep(m, -1.6, 0, 9.4, 0.5);
  skep(m, 10, 0, -10, 0.2, false);
  trail(m, track([[-7.7, 0, -11.2], [-7, 0, -6], [-0.4, 0, -4.6], [0, 0, 4], [4, 0, 7]], 1.6), () => 0, [-11, 11, -11.4, 11]);
  r.mark('page', 6.2, 0.92, 9.3);
  r.mark('head', 7.6, 0.92, 9.4);
};

export default { mill, drums, needleroom, pickerhall, sortingloft };
