/** What people left lying about: the furniture of the rooms one comes back through. None of it is needed to get anywhere. */
import type { Mason, P } from '../../kits/line';
import type { ShapeKit } from '../../types';
import { beam, c, chance, d, deco, drained, mixP, shade, tau, tube, turned } from './cellar';
import type { Coat } from '../../../areas/mason';
import type { Dye } from '../../kits/dye';

const plank: Coat = { tex: 'plank', tint: 0x9a8876, cell: 99 },
  iron: Coat = { tex: 'iron', tint: 0x6a6460, cell: 6, solid: 'metal' };

/** Three gutters in the floor, one from under each channel, and one drain: on paper it is a drawing of how colours are made. */
export const gutters: [Dye, P[]][] = [
  ['red', [[4.9, 0, 12.2], [4.9, 0, 8.4], [12.6, 0, 3.2]]],
  ['yellow', [[19.6, 0, 8.6], [15.6, 0, 3.6]]],
  ['blue', [[17, 0, -19.4], [17, 0, -8], [14.4, 0, -0.2]]],
];
export function mixingDress(m: Mason, r: ShapeKit) {
  const low = drained(r);
  for (const [dye, pts] of gutters) {
    d.gutter(m, r, pts, 0.9, { dye, lit: 0, kerb: 0.1 });
    if (!low) m.lamp(pts[1][0], 0.8, pts[1][2], d.dyes[dye].glow, 8, 1.1);
    // A pipe down to it from the channel overhead.
    const [x, , z] = pts[0],
      top = { red: 12.6, yellow: 17, blue: 6.9 }[dye],
      from: P = { red: [6, top, 13.6] as P, yellow: [19.6, top, 6.4] as P, blue: [17, top, -21] as P }[dye];
    d.pipe(m, [from, [x, top - 1.2, z], [x, 0.5, z]], 0.2, { tint: 0xc8a070, valve: 1, drip: low ? undefined : dye });
  }
  // The drain, with a kerb a cart could go over, and what it all comes out as.
  c.turned(m, 14, 0, 2, [[0, 2.5], [0.14, 2.4], [0.16, 1.9], [0.02, 1.8]], 16, { tex: 'slab', tint: 0x9c9088, solid: 'stone', cell: 3, foot: 0 }, { caps: false });
  m.quad([12.2, 0.052, 3.8], [15.8, 0.052, 3.8], [15.8, 0.052, 0.2], [12.2, 0.052, 0.2], { tint: low ? 0x3a302c : 0x8a4e3a, glow: low ? 0 : 0.5, cell: 3, solid: 'grate' });
  for (let i = -4; i <= 4; i++) m.box(14 + i * 0.4, 0.07, 2, 0.12, 0.09, 3.4 - Math.abs(i) * 0.32, deco(iron), 'b');
  if (!low) m.lamp(14, 0.9, 2, 0xc88a5c, 8, 1.2);
  // Stirring: a shaft along the rim of the vat, off the steam main, and three paddles as long as a mast.
  const shaft: Coat = { ...iron, solid: 'metal' };
  for (const z of [-15, 1, 16.5]) {
    beam(m, [-3.2, 7, z - 1.1], [-3.2, 11.6, z], 0.34, 0.34, { ...d.bears.wood, cell: 4 });
    beam(m, [-3.02, 7, z + 1.1], [-3.02, 11.5, z], 0.34, 0.34, { ...d.bears.wood, cell: 4 });
    const dye = z < -7 ? 'blue' : z < 9 ? 'yellow' : 'red';
    d.paddle(m, -9.4, low ? 1.2 : 3.6, z, 11, { yaw: Math.PI / 2, lean: low ? 0.62 : 0.5, dye });
    turned(m, -3.2, 11.3, z, [[0, 0.5], [0.6, 0.5]], 10, deco(iron));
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
  // Hung to drip over the gallery's rail, out of everybody's way.
  for (const [z, dye, long] of [[-15.4, 'blue', 7], [-12.6, 'red', 9], [9.4, 'yellow', 6], [12.6, 'red', 8]] as const) d.bolt(m, 22.6, z < 0 ? 22 : 14.6, z, 2.4, long, { dye, yaw: Math.PI / 2, wet: true, back: long * 0.6, pole: false });
  for (const [z0, z1, y] of [[-17, -11, 22], [8, 14, 14.6]] as const) m.bar([22.6, y, z0], [22.6, y, z1], 0.1, { ...d.bears.wood, cell: 4 }, 6);
  for (const [y, z] of [[22, -17], [22, -11], [14.6, 8], [14.6, 14]] as const) m.bar([22.6, y, z], [24.4, y + 1.2, z], 0.07, iron, 5);
}

/* ---------- the street ---------- */
/** Under the tide everything went the same blue; over it, things are still the colour somebody chose. */
const tideTint = (tide: number, y: number, own: number) => (y < tide ? shade(mixTint(own, 0x4f78a8, 0.8), 0.9 + 0.1 * Math.sin(y * 9)) : own);
const mixTint = (p: number, q: number, k: number) => [16, 8, 0].reduce((s, n) => s | (Math.round(((p >> n) & 255) * (1 - k) + ((q >> n) & 255) * k) << n), 0);

/** A line across the street with what was on it that Monday. */
function washing(m: Mason, tide: number, x0: number, x1: number, y: number, z: number, what: [kind: 'shirt' | 'sheet' | 'sock' | 'apron', tint: number][]) {
  const n = 12,
    dip = (t: number) => y - 0.5 * Math.sin(Math.PI * t),
    at = (t: number): P => [x0 + (x1 - x0) * t, dip(t), z + 0.05 * Math.sin(t * 9)];
  tube(m, Array.from({ length: n + 1 }, (_, i) => at(i / n)), 0.022, deco({ tint: 0x8f8a80 }), { n: 3 });
  what.forEach(([kind, own], i) => {
    const t = (i + 0.9) / (what.length + 0.8),
      [x, top] = at(t),
      coat: Coat = { tex: 'dyed', tint: tideTint(tide, top - 0.5, own), solid: false, double: true, cell: 2 },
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
export function streetDress(m: Mason, r: ShapeKit, tide: number, paving: (z: number) => number) {
  const dry = drained(r),
    q = chance(m, 0, 0, 0, 77),
    blue = (y: number, own = 0xa08870) => tideTint(tide, y, own);
  // Three lines: two that went under with everything on them, and one that didn't.
  washing(m, tide, -8.2, 8.2, 9.2, 0.6, [['shirt', 0xd8c8b0], ['apron', 0xb0503e], ['sheet', 0xe8dcc8], ['shirt', 0xbca04e], ['sock', 0xc0b0a0], ['shirt', 0xd8c8b0], ['shirt', 0xb0503e]]);
  washing(m, tide, -8.2, 8.2, 11, -11.4, [['sheet', 0xe8dcc8], ['apron', 0x52789e], ['shirt', 0xd8c8b0], ['sock', 0xb0503e], ['sock', 0xbca04e], ['sheet', 0xd8c8b0]]);
  washing(m, tide, -8.2, 8.2, 14.6, -19, [['shirt', 0xb0503e], ['shirt', 0xe8dcc8], ['sheet', 0xbca04e], ['apron', 0xe8dcc8], ['shirt', 0x8c5a78], ['sock', 0xb0503e]]);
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
  // Window boxes: red over the tide, if the window was high enough.
  for (const [side, z, y] of [[1, -14.8, 12.1], [-1, -18.4, 12.1], [1, 12.4, 8.1], [-1, 21, 8.1], [1, -3, 10.1], [-1, -5, 10.1]] as const) {
    const x = side * 7.78;
    m.box(x, y, z, 0.42, 0.34, 1.4, deco({ ...plank, tint: blue(y) }));
    for (let i = 0; i < 6; i++) {
      const fz = z - 0.55 + i * 0.22,
        h = 0.26 + q() * 0.24;
      m.bar([x, y + 0.3, fz], [x - side * 0.12, y + 0.3 + h, fz + (q() - 0.5) * 0.12], 0.014, deco({ tint: blue(y, 0x6c7c4c) }), 3);
      m.box(x - side * 0.13, y + 0.28 + h, fz, 0.11, 0.09, 0.11, deco({ tint: blue(y, 0xc8503c), glow: y > tide ? 0.12 : 0 }));
    }
  }
  // By the lock stair: a board with a tag for everybody who lived here, and every one of them turned round.
  m.at(13.3, 0, 30.6, -Math.PI / 2, () => {
    m.box(0, 1.1, 0.06, 2.6, 1.7, 0.1, deco({ ...plank, tint: 0x5f7d9c }));
    for (let i = 0; i < 41; i++) m.box(-1.13 + (i % 11) * 0.225, 2.5 - Math.floor(i / 11) * 0.34, 0.13, 0.13, 0.2, 0.03, deco({ ...iron, tint: 0xd0a860 }));
    c.turned(m, 0.76, 1.52, 0.14, [[0, 0.07], [0.03, 0.07]], 8, deco({ tint: 0xc8503c }));
  });
  r.mark('tags', 12.6, 1.2, 30.6);
  if (!dry) return;
  // What the tide left in the corners: a line of blue salt, thick as a thumb, where it stood longest.
  for (const [a, e] of [[[-8.063, tide, 26], [-8.063, tide, -13]], [[8.063, tide, -29.4], [8.063, tide, 19]]] as [P, P][]) for (let i = 0; i < 30; i++) {
    const p = mixP(a, e, (i + 0.5) / 30);
    m.box(p[0], p[1] - 0.05 - 0.03 * q(), p[2], 0.071 + q() * 0.08, 0.04 + q() * 0.08, 0.6 + q() * 0.6, deco({ tint: 0x94b4da }));
  }
}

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
  m.quad([-0.8, 0.022, 3], [3.6, 0.022, 3], [3.6, 0.022, -2.2], [-0.8, 0.022, -2.2], { tex: 'dyed', tint: 0xb89c84, cell: 2, solid: 'cloth' });
  m.quad([-0.5, 0.03, 2.7], [3.3, 0.03, 2.7], [3.3, 0.03, 2.3], [-0.5, 0.03, 2.3], deco({ tex: 'dyed', tint: 0xb0503e, cell: 2 }));
  m.quad([-0.5, 0.03, -1.5], [3.3, 0.03, -1.5], [3.3, 0.03, -1.9], [-0.5, 0.03, -1.9], deco({ tex: 'dyed', tint: 0x52789e, cell: 2 }));
}
const DYE3 = [0xb0503e, 0x52789e, 0xbca04e];

/* ---------- the loft ---------- */
/** What drips leave on a floor in a hundred years. */
export function stains(m: Mason, at: readonly (readonly [x: number, z: number, dye: Dye, R?: number])[]) {
  const q = chance(m, 3, 0, 5, 91);
  at.forEach(([x, z, dye, R = 1.5], i) => {
    const n = 13,
      y = 0.012 + (i % 4) * 0.004,
      p = Array.from({ length: n }, (_, j): P => {
        const a = (j / n) * tau,
          k = R * (0.84 + q() * 0.26);
        return [x + Math.sin(a) * k, y, z + Math.cos(a) * k];
      });
    m.poly(p, { tint: shade(d.dyes[dye].stain, 1.15), solid: false, cell: 3 });
    for (let j = 0; j < 5; j++) {
      const a = q() * tau,
        k = R * (1.42 + q() * 0.6),
        s = 0.06 + q() * 0.12;
      m.poly(Array.from({ length: 6 }, (_, t): P => [x + Math.sin(a) * k + Math.sin((t / 6) * tau) * s, y + 0.001 + j * 0.0005, z + Math.cos(a) * k + Math.cos((t / 6) * tau) * s]), { tint: d.dyes[dye].stain, solid: false, cell: 3 });
    }
  });
}
/** A tenter: a fence of rails with a hook every hand, and wet cloth hung on it by its edges until it learns to be flat. */
function tenter(m: Mason, x: number, z: number, long: number, yaw: number, cloth: (Dye | null)[]) {
  const wood: Coat = { ...plank, tint: 0x94806c, solid: 'wood' };
  m.at(x, 0, z, yaw, () => {
    const n = cloth.length,
      w = long / n;
    for (let i = 0; i <= n; i++) {
      const X = -long / 2 + i * w;
      m.box(X, 0, 0, 0.18, 2.5, 0.18, { ...wood, tex: 'plank' }, 'b');
      beam(m, [X, 0, 0.9], [X, 1.7, 0.05], 0.1, 0.1, deco(wood));
    }
    for (const y of [0.42, 2.3]) m.box(0, y, 0, long, 0.12, 0.1, wood);
    cloth.forEach((dye, i) => {
      const X = -long / 2 + (i + 0.5) * w;
      if (dye) m.quad([X - w / 2 + 0.14, 0.5, 0.06], [X + w / 2 - 0.14, 0.5, 0.06], [X + w / 2 - 0.14, 2.32, 0.06], [X - w / 2 + 0.14, 2.32, 0.06], { tex: 'dyed', tint: d.dyes[dye].cloth, solid: 'cloth', cell: 2, double: true });
      for (let k = 0; k < 9; k++) for (const y of [0.52, 2.27]) m.box(X + ((k + 0.5) / 9 - 0.5) * (w - 0.3), y, 0.08, 0.025, 0.06, 0.05, deco(iron));
    });
  });
}
export function loftDress(m: Mason, r: ShapeKit) {
  // They stand edge to the sun, so that it goes down the lanes between them.
  tenter(m, 5.6, -8.6, 12, 0.62, ['yellow', 'yellow', 'red', null]);
  tenter(m, -1.6, -9.6, 12, 0.62, ['blue', null, 'blue', 'red']);
  tenter(m, 11.6, -4.2, 9, 0.62, ['blue', 'yellow', 'yellow']);
  stains(m, [[4, -17, 'blue', 1.8], [-10, -13, 'blue', 1.6], [-6, -3, 'yellow', 1.8], [1, 1, 'red', 2], [-11, 4.4, 'red', 1.2], [6, 5, 'yellow', 2], [0, 19, 'red', 1.7], [-9, -20, 'red', 1.7], [7, 15, 'blue', 1.5], [-3, 21, 'yellow', 1.3]]);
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
  c.clutter(m, 6.2, 0, -22, 0.2, ['reel', 'bucket', 'reel'], { n: 3 });
}
