/** What people left lying about: the furniture of the rooms one comes back through. None of it is needed to get anywhere. */
import type { Mason, P } from '../../kits/line';
import type { ShapeKit } from '../../types';
import { beam, c, chance, d, deco, drained, mix, shade, spar, tau, tube, turned } from './cellar';
import type { Coat } from '../../../areas/mason';
import type { Dye } from '../../kits/dye';
import { laid } from '../../../look/paint';
import { blend } from './steam';

const plank: Coat = { tex: 'plank', tint: 0x9a8876, cell: 99 },
  iron: Coat = { tex: 'iron', tint: 0x6a6460, cell: 6, solid: 'metal' };

/** Three gutters in the floor, one from under each channel, and one drain: on paper it is a drawing of how colours are made. */
export const gutters: [Dye, P[]][] = [
  ['red', [[4.9, 0, 12.2], [4.9, 0, 8.4], [12.6, 0, 3.2]]],
  ['yellow', [[19.6, 0, 8.6], [15.6, 0, 3.6]]],
  ['blue', [[17, 0, -19.4], [17, 0, -8], [14.4, 0, -0.2]]],
];
/** The three of them, clean, as they are for as long as nobody lets them meet. */
export const RIBBON: Record<Dye, number> = { red: 0xe23a28, yellow: 0xf0b020, blue: 0x2f7cff };
/** Last stone of each launder, where the running sheet leaves its bed. */
export const mouths: Record<Dye, P> = { red: [-3, 13.4, 13.4], yellow: [-4.4, 16.9, 6], blue: [-3.4, 7.7, -21.4] };
export const vatLevel = 6.2;
/** And what they come to: every colour there is, on its way out. */
export const PLUM = 0xa83a5e;
export function mixingDress(m: Mason, r: ShapeKit) {
  const low = drained(r);
  for (const [dye, pts] of gutters) {
    d.gutter(m, r, pts, 0.86, { dye, lit: low ? 0 : 2.8, kerb: 0.086, tint: low ? shade(RIBBON[dye], 0.32) : RIBBON[dye], stone: 0x98786c });
    if (!low) for (const [x, , z] of pts) m.lamp(x, 0.95, z, RIBBON[dye], 8, 3.8);
    // A pipe down to it from the channel overhead.
    const [x, , z] = pts[0],
      top = { red: 12.6, yellow: 17, blue: 6.9 }[dye],
      from: P = { red: [6, top, 13.6] as P, yellow: [19.6, top, 6.4] as P, blue: [17, top, -21] as P }[dye];
    d.pipe(m, [from, [x, top - 1.2, z], [x, 0.5, z]], 0.2, { tint: 0xb0aca2, valve: 1, drip: low ? undefined : dye });
  }
  // The drain, with a kerb a cart could go over, and what it all comes out as.
  c.turned(m, 14, 0, 2, [[0, 2.7], [0.14, 2.55], [0.16, 1.95], [0.02, 1.85]], 40, { tex: 'slab', tint: 0xd5a98b, solid: 'stone', cell: 2, foot: 0 }, { caps: false });
  m.poly(Array.from({ length: 40 }, (_, i): P => [14 + Math.sin((i / 40) * tau) * 1.86, 0.052, 2 + Math.cos((i / 40) * tau) * 1.86]), { tint: low ? 0x2c2428 : 0xff7096, glow: low ? 0.2 : 1.6, cell: 3, solid: 'grate' });
  const lip = { ...deco(iron), tint: 0xc6825a };
  for (const radius of [0.54, 1.86, 2.42]) turned(m, 14, 0.12, 2, [[0, radius + 0.07], [0.075, radius + 0.05], [0.075, radius - 0.05], [0, radius - 0.07]], 40, lip, { caps: false });
  for (let i = 0; i < 16; i++) m.at(14, 0, 2, i * tau / 16, () => {
    m.bar([0, 0.115, 0.54], [0, 0.115, 1.88], 0.063, deco(iron), 6);
    turned(m, 0, 0.15, 2.22, [[0, 0.084], [0.046, 0.08]], 6, lip);
  });
  turned(m, 14, 0.06, 2, [[0, 0.52], [0.11, 0.48], [0.15, 0.3]], 18, deco(iron));
  // Stirring: a shaft along the rim of the vat, off the steam main, and three paddles as long as a mast.
  const shaft: Coat = { ...iron, solid: 'metal' };
  for (const z of [-15, 1, 16.5]) {
    beam(m, [-3.2, 7, z - 1.1], [-3.2, 11.6, z], 0.34, 0.34, { ...d.bears.wood, cell: 4 });
    beam(m, [-3.02, 7, z + 1.1], [-3.02, 11.5, z], 0.34, 0.34, { ...d.bears.wood, cell: 4 });
    const dye = z < -7 ? 'blue' : z < 9 ? 'yellow' : 'red';
    // With the vat empty they have gone down on their blades and lean there, as oars do against a boathouse.
    d.paddle(m, low ? -5.5 : -9.4, low ? 0.03 : 3.6, z, 11, { yaw: Math.PI / 2, lean: low ? 0.238 : 0.5, dye });
    // On the dry stones, clear of the puddles, and a sill in front of the foot so that it can't slide.
    if (low) m.box(-5.73, 0, z, 0.34, 0.24, 2.6, { ...d.bears.wood, cell: 4 }, 'b');
    turned(m, -3.2, 11.3, z, [[0, 0.5], [0.6, 0.5]], 10, deco(iron));
    // The arm it goes round on.
    m.bar([-3.2, 11.6, z], low ? [-3.15, 9.7, z] : [-5.3, 11.4, z], 0.11, iron, 6);
  }
  m.bar([-3.2, 11.6, -17.4], [-3.2, 11.6, 19], 0.16, shaft, 8);
  // Work: racks of jars, skeins to dry, a crane with the next bale on it, and the barrels everybody stands on to see in.
  for (const [x, z, yaw, w] of [[8.4, 23.2, Math.PI, 3.4], [27.2, 3.4, -Math.PI / 2, 4.4], [27.2, 13.4, -Math.PI / 2, 3.4]] as const) d.jars(m, r, x, 0, z, w, { yaw, rows: 3 });
  d.crane(m, 3, 0, -12, 9, { yaw: -Math.PI / 2, arm: 6.4, drop: 1.4, load: 'bale' });
  d.nook(m, r, 11.6, 0, -13.4, 'hanks', { yaw: 0.5 });
  d.nook(m, r, 22, 0, -4, 'barrels', { yaw: -0.8, dye: 'blue' });
  d.nook(m, r, 11, 0, 19.6, 'hanks', { yaw: 1.7 });
  c.clutter(m, 20.6, 0, 8.4, 2.2, ['bucket', 'reel', 'jar', 'bucket'], { n: 4 });
  c.clutter(m, 2, 0, -4.4, 1.57, ['bucket', 'reel', 'bucket'], { n: 3 });
  // Woad comes out of its vat green and turns blue in the air: hung on a line from its own channel to over the foot of the stair, the further the bluer.
  const from: P = [9.6, 8.3, -20.9],
    to: P = [-0.75, 9.4, 6],
    on = (t: number): P => [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t - 2 * t * (1 - t), from[2] + (to[2] - from[2]) * t],
    along = Math.atan2(to[2] - from[2], from[0] - to[0]);
  for (let i = 0; i < 12; i++) m.bar(on(i / 12), on((i + 1) / 12), 0.045, deco({ tex: 'plank', tint: 0x8a7c66, cell: 99 }), 5);
  for (const p of [from, to]) m.box(p[0], p[1] - 0.16, p[2], 0.3, 0.32, 0.3, deco(iron));
  for (const [t, tint, long] of [[0.2, 0xe2e098, 4], [0.42, 0xa4d2be, 4.6], [0.64, 0x62a8e0, 4.3], [0.86, 0x3a7cf0, 5]] as const) d.bolt(m, ...on(t), 2.6, long, { tint, yaw: along, wet: true, back: long * 0.55, pole: false });
  for (const t of [0.31, 0.75]) d.light(m, r, ...on(t), { drop: 1.3, reach: 14, power: 1.7 });
  // The lamp there.
  d.light(m, r, 3.2, 0, 5.8, { kind: 'post', h: 3.6, yaw: -Math.PI / 2, reach: 13, power: 1.3 });
  // And one up at the snow, at the head of the way down.
  d.light(m, r, 16.4, 24, -20, { kind: 'post', h: 2.2, yaw: 0.9, reach: 9, power: 1.6 });
  // Hung to drip over the gallery's rail, out of everybody's way.
  for (const [z, dye, long] of [[9.4, 'yellow', 6], [12.6, 'red', 8]] as const) d.bolt(m, 22.6, 14.6, z, 2.4, long, { tint: dye === 'red' ? 0xf0e9da : 0xdcd6c8, yaw: Math.PI / 2, wet: true, back: long * 0.6, pole: false });
  m.bar([22.6, 14.6, 8], [22.6, 14.6, 14], 0.1, { ...d.bears.wood, cell: 4 }, 6);
  for (const [y, z] of [[14.6, 8], [14.6, 14]] as const) m.bar([22.6, y, z], [24.4, y + 1.2, z], 0.07, iron, 5);
}

/* ---------- the street ---------- */
/** What the tide did to a colour at a height: the street knows (`dyed` in street.ts). */
type Dyed = (y: number, own: number, k?: number) => number;
/** A line across the street with what was on it that Monday. */
function washing(m: Mason, dyed: Dyed, x0: number, x1: number, y: number, z: number, what: [kind: 'shirt' | 'sheet' | 'sock' | 'apron', tint: number][]) {
  const n = 12,
    dip = (t: number) => y - 0.5 * Math.sin(Math.PI * t),
    at = (t: number): P => [x0 + (x1 - x0) * t, dip(t), z + 0.05 * Math.sin(t * 9)];
  tube(m, Array.from({ length: n + 1 }, (_, i) => at(i / n)), 0.022, deco({ tint: 0x8f8a80 }), { n: 3 });
  what.forEach(([kind, own], i) => {
    const t = (i + 0.9) / (what.length + 0.8),
      [x, top] = at(t),
      coat: Coat = { tex: 'rag', tint: dyed(top - 0.5, own), glow: 0.5, solid: false, double: true, cell: 2 },
      put = (w: number, h: number, dx = 0, dy = 0, turn = 0) => m.at(x, top, z, turn, () => m.quad([dx - w / 2, dy - h, 0.02], [dx + w / 2, dy - h, 0.02], [dx + w / 2, dy, 0], [dx - w / 2, dy, 0], coat));
    if (kind === 'sheet') put(1.7, 1.9);
    else if (kind === 'apron') (put(0.5, 0.5), put(0.84, 0.8, 0, -0.5));
    else if (kind === 'sock') (put(0.16, 0.5, -0.14), put(0.16, 0.5, 0.14), put(0.26, 0.14, -0.08, -0.5), put(0.26, 0.14, 0.2, -0.5));
    else (put(0.7, 1.05), put(0.34, 0.3, -0.5, -0.02), put(0.34, 0.3, 0.5, -0.02));
  });
}
/** Boots by a door, side by side, toes out. */
function boots(m: Mason, x: number, y: number, z: number, yaw: number, tint: number, s = 1) {
  m.small(() =>
    m.at(x, y, z, yaw, () => {
      for (const k of [-0.13, 0.13]) {
        m.box(k * s, 0, 0.06 * s, 0.15 * s, 0.13 * s, 0.34 * s, deco({ ...plank, tint }), 'b');
        m.box(k * s, 0.12 * s, -0.04 * s, 0.14 * s, 0.26 * s, 0.16 * s, deco({ ...plank, tint: shade(tint, 0.85) }), 'b');
      }
    }),
  );
}
export function streetDress(m: Mason, r: ShapeKit, paving: (z: number) => number, dyed: Dyed) {
  const blue = (y: number, own = 0xb0a898) => dyed(y, own, 0.8);
  // Three lines from house to house: two that went under with everything on them, and one that didn't. All of it was white once.
  washing(m, dyed, -7.9, 7.9, 9.3, -4.6, [['shirt', LINEN], ['apron', LINEN], ['sheet', LINEN], ['shirt', LINEN], ['sock', LINEN], ['shirt', LINEN], ['shirt', LINEN]]);
  washing(m, dyed, -7.9, 7.9, 12.2, -11.4, [['sheet', LINEN], ['apron', 0xd8d0c0], ['shirt', LINEN], ['sock', LINEN], ['sock', 0xd8d0c0], ['sheet', LINEN]]);
  washing(m, dyed, -7.9, 7.9, 14.4, -19, [['shirt', 0xd8d0c0], ['shirt', LINEN], ['sheet', LINEN], ['apron', LINEN], ['shirt', 0xd8d0c0], ['sock', LINEN]]);
  // A pair of boots at every door, and a small pair at No. 5.
  for (const [side, dz] of [[1, 8.4], [1, -0.3], [1, -15.6], [1, -25.2], [-1, 16.4], [-1, -7.2], [-1, -24.8]] as const) {
    const y = paving(dz + 0.8);
    boots(m, side * 7.5, y + 0.18, dz + 1.05, side > 0 ? -Math.PI / 2 : Math.PI / 2, blue(y, 0x6a5446));
    if (dz === -7.2) boots(m, -7.45, y + 0.18, dz + 1.55, Math.PI / 2, blue(y, 0x8c5a48), 0.62);
  }
  // The pump they all drew from, a bench round it, a handcart with its shafts in the air, tubs, and flowerpots over the tide.
  const py = paving(-6);
  c.turned(m, 1.6, py, -6.4, [[0, 0.6], [0.3, 0.62], [0.34, 0.34], [2.1, 0.3], [2.2, 0.44], [2.5, 0.2], [2.8, 0.05]], 10, { ...iron, tint: blue(py, 0x7a7068) });
  tube(m, [[1.6, py + 1.7, -6.1], [1.6, py + 1.74, -5.6], [1.6, py + 1.4, -5.45]], 0.08, deco({ ...iron, tint: blue(py, 0x7a7068) }), { n: 6 });
  tube(m, [[1.3, py + 2, -6.5], [0.8, py + 2.3, -6.6], [0.35, py + 1.3, -6.6]], 0.045, deco({ ...iron, tint: blue(py, 0x7a7068) }), { n: 5 });
  for (let i = 0; i < 5; i++) {
    const a = 1.1 + (i / 5) * tau * 0.9;
    m.at(1.6 + Math.sin(a) * 2, py, -6.4 + Math.cos(a) * 2, a, () => {
      m.box(0, 0.42, 0, 1.9, 0.1, 0.5, { ...plank, tint: blue(py), solid: 'wood' });
      for (const s of [-0.7, 0.7]) m.box(s, 0, 0, 0.14, 0.42, 0.42, deco({ ...plank, tint: blue(py) }), 'bt');
    });
  }
  const cy = paving(12);
  m.at(-3.4, cy, 13, 0.5, () => {
    m.box(0, 0.62, 0, 1.5, 0.1, 2.4, { ...plank, tint: blue(cy), solid: 'wood' });
    for (const s of [-0.75, 0.75]) (m.box(s, 0.7, 0, 0.08, 0.4, 2.4, deco({ ...plank, tint: blue(cy) }), 'b'), m.bar([s * 0.7, 0.66, 1.1], [s * 0.7, 1.7, 3], 0.05, deco({ ...plank, tint: blue(cy) }), 5));
    for (const s of [-0.92, 0.92]) m.at(s, 0.6, 0, Math.PI / 2, () => {
      tube(m, Array.from({ length: 17 }, (_, i): P => [Math.sin((i / 16) * tau) * 0.58, Math.cos((i / 16) * tau) * 0.58, 0]), 0.05, deco({ ...plank, tint: blue(cy) }), { n: 5, caps: false });
      for (let i = 0; i < 4; i++) m.bar([Math.sin((i / 4) * Math.PI) * 0.58, Math.cos((i / 4) * Math.PI) * 0.58, 0], [-Math.sin((i / 4) * Math.PI) * 0.58, -Math.cos((i / 4) * Math.PI) * 0.58, 0], 0.03, deco({ ...plank, tint: blue(cy) }), 4);
    });
    for (const [x, z, h] of [[-0.3, -0.6, 0.5], [0.32, -0.5, 0.62], [0, 0.4, 0.44]] as const) m.box(x, 0.72, z, 0.6, h, 0.62, { ...plank, tint: blue(cy, 0xc8b8a0), solid: 'wood' }, 'b');
  });
  for (const [x, z, what] of [[6.6, 2.4, ['bucket', 'reel', 'bucket']], [-6.8, 12.8, ['reel', 'bucket', 'bucket']], [-6.5, -18.4, ['bucket', 'reel', 'bucket']], [6.8, -22.6, ['reel', 'bucket', 'reel']], [10.6, 29.6, ['bucket', 'reel', 'bucket']]] as const) c.clutter(m, x, paving(z), z, x > 0 ? -1.57 : 1.57, what, { n: 3, tint: blue(paving(z)) });
  // By the lock stair: a board with a tag for everybody who lived here, and every one of them turned round.
  m.at(13.3, 0, 30.6, -Math.PI / 2, () => {
    m.box(0, 1.1, 0.06, 2.6, 1.7, 0.1, deco({ ...plank, tint: 0xa8b4bc }));
    for (let i = 0; i < 41; i++) m.box(-1.13 + (i % 11) * 0.225, 2.5 - Math.floor(i / 11) * 0.34, 0.13, 0.13, 0.2, 0.03, deco({ ...iron, tint: 0xd0a860 }));
    c.turned(m, 0.76, 1.52, 0.14, [[0, 0.07], [0.03, 0.07]], 8, deco({ tint: 0xc8503c }));
  });
  r.mark('tags', 12.6, 1.2, 30.6);
}
const LINEN = 0xf2ebdc;

/* ---------- somebody's room ---------- */
/** Madder sweeps, and keeps what the others left, and has tried every colour there is on a strip of cloth and pinned it up by how close it was. */
export function prenticeDress(m: Mason, r: ShapeKit) {
  const wood: Coat = { ...plank, tint: 0xa08a74, solid: 'wood' };
  // A bed off the floor, against the warm pipe's wall, with a curtain, and a box under it.
  // Along the east wall: the strips. All of them have come out white.
  m.at(9.36, 0, 5.4, -Math.PI / 2, () => {
    m.bar([-3.2, 2.7, 0.08], [3.2, 2.7, 0.08], 0.04, { ...wood, solid: false }, 5);
    for (let i = 0; i < 15; i++) {
      const x = -3 + i * 0.43;
      m.quad([x - 0.13, 1.5 + (i % 4) * 0.12, 0.12], [x + 0.13, 1.5 + (i % 4) * 0.12, 0.12], [x + 0.13, 2.7, 0.1], [x - 0.13, 2.7, 0.1], deco({ tex: 'dyed', tint: i === 11 ? 0xf0dcd2 : 0xeee8dc, double: true, cell: 2 }));
      m.box(x, 2.62, 0.13, 0.05, 0.12, 0.05, deco({ ...plank, tint: DYE3[i % 3] }));
    }
  });
  // The table: seven brushes in a jar, a cup, and one stool, and another stool in case.
  for (const [x, z] of [[-2.6, -5.6], [0, -5.7]] as const) c.turned(m, x, 0, z, [[0, 0.24], [0.42, 0.2], [0.44, 0.32], [0.52, 0.32]], 10, { ...wood, cell: 1.4 });
  c.turned(m, -2.4, 0.9, -7.5, [[0, 0.1], [0.24, 0.13]], 8, deco({ tex: 'plaster', tint: 0xd8ccba, cell: 1 }));
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9;
    m.bar([-2.4, 1, -7.5], [-2.4 + Math.sin(a) * 0.16, 1.5 + (i % 3) * 0.06, -7.5 + Math.cos(a) * 0.16], 0.016, deco(wood), 4);
    m.box(-2.4 + Math.sin(a) * 0.17, 1.5 + (i % 3) * 0.06, -7.5 + Math.cos(a) * 0.17, 0.05, 0.1, 0.05, deco({ tint: 0xefe9dc }));
  }
  // Brooms in order of size, and all the buckets there are.
  for (let i = 0; i < 4; i++) {
    const x = 3.4 + i * 0.7,
      h = 2.3 - i * 0.34;
    m.bar([x, 0.2, -8.9], [x + 0.06, h, -9.3], 0.035, deco(wood), 5);
    m.box(x, 0, -8.86, 0.5 - i * 0.06, 0.26, 0.2, deco({ ...plank, tint: 0xc8b48c }), 'b');
  }
  d.jars(m, r, 7.4, 0, -9.3, 2.8, { rows: 3, dyes: ['red', 'yellow', 'blue'] });
  c.clutter(m, -8.2, 0, 4.6, 1.57, ['bucket', 'bucket', 'bucket', 'bucket', 'bucket'], { n: 5, wide: 3.2 });
  // Drip buckets out on the floor, one under each colour that comes through the roof. It has always been this many.
  for (const [x, z, dye] of [[-3.6, 3.2, 'red'], [-1.4, 5.4, 'yellow'], [-4.6, 6.4, 'blue']] as const) {
    c.turned(m, x, 0, z, [[0, 0.3], [0.5, 0.4], [0.5, 0.35], [0.38, 0.34]], 12, { ...wood, tint: 0x8c7a68, cell: 1.4 }, { caps: 'bottom' });
    c.turned(m, x, 0.38, z, [[0, 0.34], [0.004, 0]], 12, deco({ tint: d.dyes[dye].liquid, glow: 0.5 }), { caps: false });
    r.mark('drip', x, 0.4, z);
  }
  // A rug, and an apron drying that has had a much more interesting time than anybody.
  m.quad([-0.8, 0.022, 3], [3.6, 0.022, 3], [3.6, 0.022, -2.2], [-0.8, 0.022, -2.2], { tex: 'rag', tint: 0xeadcc4, cell: 2, solid: 'cloth', glow: 0.3 });
  m.quad([-0.5, 0.03, 2.7], [3.3, 0.03, 2.7], [3.3, 0.03, 2.3], [-0.5, 0.03, 2.3], deco({ tex: 'dyed', tint: 0xb0503e, cell: 2 }));
  m.quad([-0.5, 0.03, -1.5], [3.3, 0.03, -1.5], [3.3, 0.03, -1.9], [-0.5, 0.03, -1.9], deco({ tex: 'dyed', tint: 0x52789e, cell: 2 }));
}
const DYE3 = [0xb0503e, 0x52789e, 0xbca04e];

/* ---------- the loft ---------- */
/** Where the joints of `plank` are on its sheet, 128 across. Its boards run along z. */
const JOINTS = [0, 15, 28, 45, 59, 71, 87, 100, 115, 128];
/**
 * A dye that has gone into a floor and not one that lies on it: `coat` once more, the very sheet that is there, so that every board and joint goes on through it, only
 * coloured, and out at its edge it is the floor again. On boards it has run along the grain, on each as far as that one would let it. The colour is a dye's or your own.
 */
export function soak(m: Mason, coat: Coat, at: readonly (readonly [x: number, z: number, dye: Dye | number, R?: number])[]) {
  const q = chance(m, 5, 0, 2, 47),
    bare = coat.tint ?? 0xffffff,
    size = laid(coat.tex),
    lay: Coat = { ...coat, solid: false, foot: 0, cell: 99 };
  at.forEach(([x, z, dye, R = 1.5], i) => {
    const y = 0.008 + (i % 4) * 0.002,
      full = blend(bare, typeof dye === 'number' ? dye : d.dyes[dye].glow, 0.9),
      dry = coat.glow ?? 0,
      put = (u: number, v: number, t: number): [P, number, number] => [[u, y, v], blend(full, bare, t), mix(Math.max(dry, 0.75), dry, t)],
      quad = (f: [P, number, number][]) => m.quad(f[0][0], f[1][0], f[2][0], f[3][0], lay, undefined, { tint: f.map((k) => k[1]), glow: f.map((k) => k[2]) });
    if (coat.tex === 'plank') {
      for (let n = Math.floor((x - R) / size); n * size < x + R; n++)
        for (let k = 1; k < JOINTS.length; k++) {
          const [a, b] = [(n + JOINTS[k - 1] / 128) * size, (n + JOINTS[k] / 128) * size],
            u = Math.abs((a + b) / 2 - x) / R;
          if (u >= 0.98) continue;
          const half = R * Math.sqrt(1 - u * u),
            thin = 0.75 * u * u * u,
            [l, r] = [half * (0.8 + q() * 0.75), half * (0.8 + q() * 0.75)],
            row = [[-l, 1], [-l * 0.6, thin + (1 - thin) * 0.3], [0, thin], [r * 0.6, thin + (1 - thin) * 0.3], [r, 1]];
          for (let j = 1; j < row.length; j++) quad([put(a, z + row[j][0], row[j][1]), put(b, z + row[j][0], row[j][1]), put(b, z + row[j - 1][0], row[j - 1][1]), put(a, z + row[j - 1][0], row[j - 1][1])]);
        }
      return;
    }
    // On stone it spreads, and a tongue of it goes off here and there.
    const n = Math.max(9, Math.min(22, Math.round(R * 14))),
      own = Array.from({ length: n }, () => 0.72 + q() * 0.5 + (q() < 0.2 ? 0.4 : 0)),
      on = (j: number, k: number, t: number) => {
        const a = ((j % n) / n) * tau;
        return put(x + Math.sin(a) * R * own[j % n] * k, z + Math.cos(a) * R * own[j % n] * k, t);
      };
    for (let j = 0; j < n; j++) {
      quad([on(j, 0.7, 0.24), on(j + 1, 0.7, 0.24), put(x, z, 0), put(x, z, 0)]);
      quad([on(j, 1, 1), on(j + 1, 1, 1), on(j + 1, 0.7, 0.24), on(j, 0.7, 0.24)]);
    }
  });
}
/** A tenter: a fence of rails with a hook every hand, and wet cloth hung on it by its edges until it learns to be flat. 2: a piece of the green one. */
function tenter(m: Mason, x: number, z: number, long: number, yaw: number, cloth: (0 | 1 | 2)[]) {
  const wood: Coat = { ...plank, tint: 0xa8927a, solid: 'wood' };
  m.at(x, 0, z, yaw, () => {
    const n = cloth.length,
      w = long / n;
    for (let i = 0; i <= n; i++) {
      const X = -long / 2 + i * w;
      m.box(X, 0, 0, 0.18, 2.5, 0.18, { ...wood, tex: 'plank' }, 'b');
      beam(m, [X, 0, 0.9], [X, 1.7, 0.05], 0.1, 0.1, deco(wood));
    }
    // All its legs stand on one runner, and that on a skid under every one, or it would go over with the first wind.
    spar(m, [-long / 2 - 0.25, 0.17, 0], [long / 2 + 0.25, 0.17, 0], 0.24, 0.14, deco({ ...wood, tint: 0x94806a }), '');
    for (let i = 0; i <= n; i++) m.box(-long / 2 + i * w, 0, 0.42, 0.24, 0.12, 1.5, deco({ ...wood, tint: 0x94806a }), 'b');
    for (const y of [0.48, 2.36]) spar(m, [-long / 2, y, 0], [long / 2, y, 0], 0.1, 0.12, wood);
    cloth.forEach((on, i) => {
      const X = -long / 2 + (i + 0.5) * w;
      if (on) m.quad([X - w / 2 + 0.14, 0.5, 0.06], [X + w / 2 - 0.14, 0.5, 0.06], [X + w / 2 - 0.14, 2.32, 0.06], [X - w / 2 + 0.14, 2.32, 0.06], { tex: 'rag', tint: on === 2 ? 0x2ea85e : 0xf0e6d0, solid: 'cloth', cell: 2, double: true, glow: on === 2 ? 0.8 : 0.45 });
      for (let k = 0; k < 9; k++) for (const y of [0.52, 2.27]) m.box(X + ((k + 0.5) / 9 - 0.5) * (w - 0.3), y, 0.08, 0.025, 0.06, 0.05, deco(iron));
    });
  });
}
export function loftDress(m: Mason, r: ShapeKit) {
  // They stand edge to the sun, so that it goes down the lanes between them.
  tenter(m, 5.6, -8.6, 12, 0.62, [1, 1, 2, 2]);
  tenter(m, -1.6, -9.6, 12, 0.62, [1, 0, 1, 1]);
  tenter(m, 11.6, -4.2, 9, 0.62, [1, 1, 1]);
  d.nook(m, r, 13.4, 0, 3.4, 'hanks', { yaw: 0.9 });
  d.nook(m, r, -4.4, 0, 1.6, 'barrels', { yaw: 0.4, dye: 'yellow' });
  // The winch the poles come down by, with its handle worn thin in the middle.
  m.at(17.2, 0, -1.6, -Math.PI / 2, () => {
    for (const s of [-0.9, 0.9]) m.box(s, 0, 0.6, 0.24, 1.5, 0.5, { ...plank, tint: 0x8c7a68, solid: 'wood' }, 'b');
    m.bar([-1.2, 1.2, 0.6], [1.2, 1.2, 0.6], 0.09, { ...iron }, 8);
    m.bar([-0.7, 1.2, 0.6], [0.7, 1.2, 0.6], 0.32, { ...plank, tint: 0xc0ac8c }, 9);
    m.bar([1.2, 1.2, 0.6], [1.2, 0.7, 0.75], 0.04, deco(iron), 5);
    m.bar([1.2, 0.7, 0.75], [1.62, 0.7, 0.75], 0.05, deco(iron), 5);
    m.bar([0.3, 1.5, 0.6], [0.3, 30, 0.3], 0.03, deco(iron), 4);
  });
  c.clutter(m, 15.4, 0, 8.6, -1.2, ['bucket', 'reel', 'bucket', 'reel'], { n: 4 });
  // The reels by Snell's bench are big enough to stand on.
  for (const [x, z, h] of [[5.45, -21.95, 0.46], [6.75, -21.95, 0.53]]) {
    turned(m, x, 0, z, [[0, 0.29], [0.06, 0.29], [0.08, 0.19], [h - 0.08, 0.19], [h - 0.06, 0.29], [h, 0.29]], 12, { tex: 'plank', tint: 0xbb8c65, solid: 'wood' });
  }
  c.clutter(m, 6.1, 0, -22.65, 0.2, ['bucket'], { n: 1 });
}
