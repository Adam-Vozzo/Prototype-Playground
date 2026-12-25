/** The work that went on in the other eleven rooms, and what it was done with. Nothing here is in anybody's way. */
import type { Mason, P } from '../../kits/line';
import type { ShapeKit } from '../../types';
import { along, beam, c, chance, d, deco, drained, shade, tau, tube, turned, type Coat, type Dye } from './cellar';
import { stains } from './dress';

const plank: Coat = { tex: 'plank', tint: 0x968470, cell: 99, solid: 'wood' },
  pole = deco({ tex: 'plank', tint: 0x9c8a72, cell: 99 }),
  iron: Coat = { tex: 'iron', tint: 0x6a6460, cell: 6, solid: 'metal' },
  bare: Coat = { tint: 0xa89478, cell: 99, solid: false };

type Tool = 'rake' | 'broom' | 'ladle' | 'shovel' | 'hook';
/** Long-handled things leaning on a wall. x, z: the foot of the wall; `yaw`: which way it faces. */
function tools(m: Mason, x: number, y: number, z: number, yaw: number, what: readonly Tool[], long = 3) {
  const q = chance(m, x, y, z, 7);
  m.at(x, y, z, yaw, () => {
    m.box(0, long * 0.8, 0.06, what.length * 0.55 + 0.3, 0.12, 0.12, deco(plank));
    what.forEach((kind, i) => {
      const X = (i - (what.length - 1) / 2) * 0.55 + (q() - 0.5) * 0.14,
        h = long * (0.9 + q() * 0.2),
        foot: P = [X + (q() - 0.5) * 0.2, 0.05, 0.62],
        top: P = [X, h, 0.16];
      m.bar(foot, top, 0.028, pole, 5);
      if (kind === 'rake') (m.box(foot[0], 0.02 + i * 0.007, 0.62 + i * 0.009, 0.62, 0.07, 0.07, pole), [-0.24, -0.08, 0.08, 0.24].forEach((s) => m.box(foot[0] + s, i * 0.006, 0.72 + i * 0.007, 0.03, 0.05, 0.18, pole)));
      else if (kind === 'broom') m.box(foot[0], 0, 0.62, 0.42, 0.24, 0.16, deco({ ...plank, tint: 0xc0aa7c }), 'b');
      else if (kind === 'ladle') turned(m, foot[0], 0, 0.7, [[0, 0.13], [0.12, 0.2], [0.2, 0.19]], 8, deco(iron));
      else if (kind === 'shovel') m.box(foot[0], 0, 0.64, 0.34, 0.46, 0.05, deco(iron), 'b');
      else tube(m, [[X, h, 0.16], [X + 0.03, h + 0.2, 0.2], [X + 0.18, h + 0.24, 0.24], [X + 0.24, h + 0.08, 0.26]], 0.025, deco(iron), { n: 4 });
    });
  });
}
function bench(m: Mason, x: number, y: number, z: number, yaw: number, long: number, tint = 0x968470) {
  m.at(x, y, z, yaw, () => {
    m.box(0, 0.42, 0, long, 0.09, 0.46, { ...plank, tint });
    for (const s of [-1, 1]) m.box(s * (long / 2 - 0.25), 0, 0, 0.12, 0.42, 0.4, deco({ ...plank, tint: shade(tint, 0.85) }), 'bt');
  });
}
/** A trestle with something on it. */
function table(m: Mason, x: number, y: number, z: number, yaw: number, w: number, build: (top: number) => void) {
  m.at(x, y, z, yaw, () => {
    m.box(0, 0.86, 0, w, 0.09, 1, plank);
    for (const s of [-1, 1]) for (const e of [-0.36, 0.36]) beam(m, [s * (w / 2 - 0.3), 0, e], [s * (w / 2 - 0.36), 0.86, e * 0.6], 0.09, 0.09, deco(plank));
    build(0.95);
  });
}
/** Shelves on legs, and what stands on every one of them. */
function rack(m: Mason, x: number, y: number, z: number, yaw: number, w: number, rows: number, put: (x: number, y: number, row: number) => void, step = 0.5) {
  m.at(x, y, z, yaw, () => {
    for (const s of [-1, 1]) for (const e of [0.12, 0.62]) m.box((s * w) / 2, 0, e, 0.09, rows * 0.62 + 0.3, 0.09, deco(plank), 'b');
    for (let i = 0; i < rows; i++) {
      const Y = 0.28 + i * 0.62;
      m.box(0, Y, 0.37, w - 0.1, 0.05, 0.56, { ...plank });
      for (let X = -w / 2 + step * 0.7; X < w / 2 - step * 0.4; X += step) put(X, Y + 0.05, i);
    }
  });
}

/** Lint is raked into baskets here, and a chair is kept under the warm for whoever's turn it is. */
export function ventfootWork(m: Mason, r: ShapeKit) {
  tools(m, 15.35, 0, 1.4, -Math.PI / 2, ['rake', 'rake', 'broom', 'rake']);
  for (const [x, z, k] of [[13.4, -1.6, 1], [14.3, -2.9, 0.8], [-12.8, 11.4, 1]] as const) {
    turned(m, x, 0, z, [[0, 0.4 * k], [0.7 * k, 0.62 * k], [0.72 * k, 0.55 * k]], 11, { tex: 'plank', tint: 0xa08c68, cell: 1.4, solid: 'wood' });
    turned(m, x, 0.62 * k, z, [[0, 0.56 * k], [0.24 * k, 0.4 * k], [0.36 * k, 0.05]], 9, { tex: 'lint', tint: 0xecd8d6, solid: 'cloth', cell: 2 });
  }
  bench(m, 7.4, 0.02, 9.4, 0.5, 2.4);
  c.clutter(m, 14.2, 0, 11.4, -1.4, ['bucket', 'reel', 'basket'], { n: 3 });
  stains(m, [[11, -11.4, 'blue', 1.1], [-11, 13, 'red', 1.1], [-12, -6, 'yellow', 1]]);
  void r;
}
/** The book: every page is a colour, and it lies open at the last one that worked. */
export function bookWork(m: Mason, r: ShapeKit) {
  const q = chance(m, 1, 2, 3, 4),
    leaf = (side: 1 | -1, i: number, n: number): P[] => Array.from({ length: 6 }, (_, k) => [side * (k / 5) * 1.5, 0.05 + (n - i) * 0.016 + Math.sin((k / 5) * Math.PI * 0.9) * (0.24 - i * 0.03), 0]);
  // On its own stand, by the window, big as a door.
  m.at(-4.8, 0, 4.4, 0.7, () => {
    for (const s of [-1, 1]) (m.box(s * 1.1, 0, 0, 0.16, 0.9, 1.5, { ...plank, tint: 0x7c6a58 }, 'b'), m.box(s * 0.78, 0.86, 0, 1.6, 0.1, 2.2, { ...plank, tint: 0x6a4438 }));
    m.at(0, 0.96, 0, 0, () => {
      for (const s of [-1, 1] as const) for (let i = 0; i < 4; i++) {
        const p = leaf(s, i, 4);
        for (let k = 1; k < p.length; k++) {
          const [a, e] = s > 0 ? [p[k - 1], p[k]] : [p[k], p[k - 1]];
          m.quad([a[0], a[1], 0.98], [e[0], e[1], 0.98], [e[0], e[1], -0.98], [a[0], a[1], -0.98], deco({ tint: 0xe4d8c0, double: true }));
        }
        if (i) continue;
        // Pinned to the open leaves: twelve of a red, and a space for the thirteenth.
        for (let g = 0; g < 6; g++) if (s < 0 || g < 5) {
          const [u, v] = [0.34 + (g % 3) * 0.4, g < 3 ? -0.46 : 0.4];
          m.box(s * u, 0.3, v, 0.3, 0.012, 0.6, deco({ tint: shade(0xc8503c, 0.5 + (g + (s > 0 ? 6 : 0)) * 0.055) }));
        }
      }
    });
    m.lamp(0, 2.2, 0, 0xffe2ba, 5, 1);
  });
  // A ladder on a rail: the library kind, for the top row.
  for (const s of [-0.34, 0.34]) beam(m, [3 + s, 0, -8.6], [3 + s, 10.4, -11.1], 0.09, 0.12, deco(plank));
  for (let i = 1; i < 21; i++) m.bar([2.66, i * 0.5, -8.6 - (i * 0.5 * 2.5) / 10.4], [3.34, i * 0.5, -8.6 - (i * 0.5 * 2.5) / 10.4], 0.03, pole, 5);
  m.clip(3, 0, -9.9, 0.8, 10.4, 0.3, 'wood');
  m.bar([-9.2, 10.5, -11.15], [9.2, 10.5, -11.15], 0.05, iron, 6);
  // Bolts on end in the corner, in the order of the rainbow except where somebody was in a hurry.
  [0x8c3a34, 0xb0503e, 0xc88048, 0xbca04e, 0x7c8c54, 0x52789e, 0x8c5a78, 0x5c5478].forEach((tint, i) => {
    const x = 5 + (i % 4) * 0.62,
      z = 10.9 - Math.floor(i / 4) * 0.7;
    turned(m, x, 0, z, [[0, 0.24], [1.5 + q() * 0.7, 0.24]], 9, { tex: 'dyed', tint, solid: 'cloth', cell: 2 });
  });
  for (let i = 0; i < 9; i++) {
    const [x, z, a, s] = [-6 + q() * 9, -2 + q() * 9, q() * tau, 0.16];
    m.quad([x + Math.sin(a) * s, 0.02 + i * 0.001, z + Math.cos(a) * s], [x + Math.cos(a) * s, 0.02 + i * 0.001, z - Math.sin(a) * s], [x - Math.sin(a) * s, 0.02 + i * 0.001, z - Math.cos(a) * s], [x - Math.cos(a) * s, 0.02 + i * 0.001, z + Math.sin(a) * s], deco({ tint: [0xb0503e, 0x52789e, 0xbca04e][i % 3] }));
  }
  turned(m, -3.2, 0, -2.9, [[0, 0.24], [0.42, 0.2], [0.44, 0.32], [0.52, 0.32]], 10, { ...plank, cell: 1.4 });
  void r;
}
/** Kermes are brushed off the wall with a feather on a stick, into a tin, by somebody on a rope who sings so they know. */
export function kermesWork(m: Mason, r: ShapeKit) {
  tools(m, -5, 0, -13.35, 0, ['broom', 'hook', 'broom', 'hook', 'broom'], 3.6);
  table(m, -4.4, 0, 12.4, Math.PI, 3, (top) => {
    for (let i = 0; i < 6; i++) turned(m, -1.2 + i * 0.46, top, 0.1 - (i % 2) * 0.3, [[0, 0.15], [0.2, 0.15]], 9, deco(iron), { cap: deco({ tint: 0x9c2f34 }) });
  });
  bench(m, -4.4, 0, 10.8, 0, 2.6);
  // The rope and its seat, up where the good ones are.
  tube(m, [[7.6, 43, -8], [7.7, 26, -8], [7.6, 12.4, -8]], 0.03, deco({ tex: 'twist', tint: 0xb0a08a }), { n: 4 });
  m.box(7.6, 12.3, -8, 0.9, 0.07, 0.36, plank);
  for (const s of [-0.4, 0.4]) m.bar([7.6 + s, 12.36, -8], [7.62, 13.7, -8], 0.018, deco({ tex: 'twist', tint: 0xb0a08a }), 3);
  d.nook(m, r, 1, 0, -11.6, 'barrels', { yaw: 0.3, dye: 'red' });
  stains(m, [[8, 11.6, 'red', 1.1], [7.8, -5, 'red', 1.3], [6.6, 2, 'red', 0.9]]);
}
/** Candles by the hundred, and seals for doors nobody has thought of yet. */
export function waxWork(m: Mason, r: ShapeKit) {
  const wax: Coat = { tint: 0xe6dcbc, cell: 99, solid: false };
  // The dipping frame: a wheel on its side over the pan, and a row of wicks under every spoke.
  turned(m, -1, 5.9, 8, [[0, 0.2], [0.5, 0.2]], 8, deco(iron));
  m.bar([-1, 6.2, 8], [-1, 15.6, 8], 0.07, deco(iron), 5);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * tau,
      e: P = [-1 + Math.sin(a) * 3.4, 6 - (i % 3) * 0.12, 8 + Math.cos(a) * 3.4];
    m.bar([-1, 6.15, 8], e, 0.05, pole, 5);
    for (let k = 0; k < 5; k++) {
      const t = 0.42 + k * 0.13;
      m.bar([-1 + Math.sin(a) * 3.4 * t, 6.05, 8 + Math.cos(a) * 3.4 * t], [-1 + Math.sin(a) * 3.4 * t, 4.9 - (i % 3) * 0.1, 8 + Math.cos(a) * 3.4 * t], 0.05 + (i % 3) * 0.018, wax, 5, 0.03);
    }
  }
  for (const [x, z, yaw, w] of [[-3, 17.3, Math.PI, 5], [-17.3, -9, Math.PI / 2, 4]] as const) rack(m, x, 0, z, yaw, w, 3, (X, Y, i) => m.bar([X, Y, 0.37], [X, Y + 0.2 + ((X * 7 + i * 3) % 1 + 1) * 0.12, 0.37], 0.06, wax, 6, 0.05), 0.3);
  table(m, 4, 0, -11.6, 0.2, 3.4, (top) => {
    for (let i = 0; i < 4; i++) turned(m, -1.2 + i * 0.7, top, 0.05, [[0, 0.24], [0.08, 0.26], [0.1, 0.18], [0.07, 0.17], [0.07, 0.01]], 12, { ...wax, tint: i === 2 ? 0xb0503e : 0xe6dcbc });
  });
  turned(m, 3.4, 0, -9.6, [[0, 0.24], [0.42, 0.2], [0.44, 0.32], [0.52, 0.32]], 10, { ...plank, cell: 1.4 });
  tools(m, -17.35, 0, -3.4, Math.PI / 2, ['ladle', 'ladle', 'broom', 'ladle']);
  c.clutter(m, -6, 0, 16.4, 3, ['bucket', 'reel', 'bucket'], { n: 3 });
  void r;
}
/** What comes down with the water is raked out before the wheel, and laid by in case. */
export function sluiceWork(m: Mason, r: ShapeKit, quay: number) {
  tools(m, 7, quay, 15.35, Math.PI, ['rake', 'hook', 'rake', 'hook', 'rake'], 4);
  const q = chance(m, 5, 5, 5, 5);
  // Laid by: boots, none of them pairs, and over them on the rail what was worth wringing out.
  m.at(13.6, quay, 14.9, Math.PI, () => {
    bench(m, 0, 0, 0.5, 0, 5);
    for (let i = 0; i < 7; i++) m.at(-2.1 + i * 0.7, 0.52, 0.5, (q() - 0.5) * 1.2, () => {
      const tint = [0x6a5446, 0x5f7d9c, 0x8c4a3c, 0x4e4a46, 0xa08c4e, 0x6a5446, 0x5f7d9c][i],
        s = 0.8 + q() * 0.5;
      m.box(0, 0, 0.06 * s, 0.15 * s, 0.13 * s, 0.34 * s, deco({ tint }), 'b');
      m.box(0, 0.12 * s, -0.04 * s, 0.14 * s, 0.28 * s, 0.16 * s, deco({ tint: shade(tint, 0.85) }), 'b');
    });
    for (const x of [-3.2, 3.2]) m.box(x, 0, 0, 0.14, 2.6, 0.14, plank, 'b');
    m.bar([-3.4, 2.55, 0], [3.4, 2.55, 0], 0.05, pole, 5);
    for (let i = 0; i < 5; i++) {
      const x = -2.4 + i * 1.2,
        h = 0.9 + q() * 0.6;
      m.quad([x - 0.4, 2.55 - h, 0.06], [x + 0.4, 2.55 - h, 0.06], [x + 0.42, 2.55, 0.05], [x - 0.42, 2.55, 0.05], deco({ tint: [0x52789e, 0xb0503e, 0x7c6a80, 0xbca04e, 0x52789e][i], double: true }));
    }
  });
  // Bollards along the edge, one with a rope still made fast, and nothing on the other end.
  for (const z of [-9.4, 10.6]) turned(m, 5.2, quay, z, [[0, 0.3], [0.5, 0.22], [0.62, 0.36], [0.78, 0.34]], 10, { ...iron, cell: 1.4 });
  tube(m, [[5.2, quay + 0.4, 10.6], [4.4, quay + 0.12, 10.9], [3.8, quay - 0.2, 11.1], [3.5, 5, 11.2], [3.4, 1, 11.4]], 0.045, deco({ tex: 'iron', tint: 0xa08c6c }), { n: 5 });
  c.clutter(m, 19.4, quay, 13.8, 3, ['bucket', 'reel', 'bucket'], { n: 3 });
  void r;
}
/** The Red Room: everything hangs high or stands by the walls, because of what goes on in the middle. */
export function redWork(m: Mason, r: ShapeKit) {
  const low = drained(r);
  for (const [x, z, long, w] of [[-10, -4, 6.4, 3], [-10, 6, 5.4, 2.4], [6, -6, 5.8, 3], [6, 7, 7, 2.4], [-2, 13, 6, 3.4], [-2, -13, 5.2, 2.8]] as const) d.bolt(m, x, 16.4, z, w, long, { dye: 'red', yaw: x === -2 ? 0 : Math.PI / 2, tint: low ? 0xd8c8b8 : shade(d.dyes.red.cloth, 0.8 + (long % 1) * 0.4), wet: true, back: long * 0.7 });
  // Aprons on pegs, one for each of the prentices she used to have, and one peg lower than the rest.
  along(m, r, 'e', () => {
    for (let i = 0; i < 9; i++) {
      const x = -8 + i * 1.6,
        y = i === 8 ? 1.5 : 2.3;
      m.bar([x, y, 0], [x, y + 0.08, 0.2], 0.03, pole, 5);
      if (i !== 8) m.quad([x - 0.36, y - 1.3, 0.14], [x + 0.36, y - 1.3, 0.14], [x + 0.2, y, 0.12], [x - 0.2, y, 0.12], deco({ tint: shade(0x8c4038, 0.8 + (i % 3) * 0.16), double: true }));
    }
  });
  tools(m, -10, 0, 21.35, Math.PI, ['ladle', 'ladle', 'broom', 'ladle', 'broom'], 4);
  bench(m, 3, 0, 20.2, 0, 4, 0x8a5a4c);
  d.jars(m, r, 12, 0, 21, 4, { yaw: Math.PI, rows: 3, dyes: ['red'] });
  c.clutter(m, 19.8, 0, 16, -1.57, ['bucket', 'reel', 'bucket'], { n: 4 });
}
/** It eats candle ends, tenters nobody mended, and once a pianola. */
export function boilerWork(m: Mason, r: ShapeKit) {
  const q = chance(m, 9, 9, 9, 9);
  // The heap, against the wall, and the shovel in it.
  for (let i = 0; i < 26; i++) {
    const t = i / 26,
      y = Math.floor(t * 3) * 0.42,
      x = 12.4 + (q() - 0.5) * (4.6 - y * 2.4),
      z = -10 + (q() - 0.5) * (5 - y * 2.4),
      a = (q() - 0.5) * 0.9;
    m.at(x, y + i * 0.013, z, a, () => m.box(0, 0, 0, 0.3 + q() * 0.3, 0.4, 1.5 + q() * 1.2, { ...plank, tint: shade(0x8a7460, 0.75 + q() * 0.4) }));
  }
  m.clip(12.4, 0, -10, 4.4, 1, 4.6, 'wood');
  tools(m, 17.35, 0, -4, -Math.PI / 2, ['shovel', 'rake', 'shovel']);
  // The barrow, on its way to the door of the fire.
  m.at(7.6, 0, -5.6, -0.7, () => {
    m.box(0, 0.42, 0, 0.9, 0.1, 1.3, plank);
    for (const s of [-0.45, 0.45]) (m.box(s, 0.5, 0, 0.07, 0.34, 1.3, deco(plank), 'b'), m.bar([s, 0.5, -0.5], [s * 1.1, 0.62, -1.5], 0.04, pole, 5), m.box(s * 0.8, 0, -0.5, 0.08, 0.42, 0.08, deco(plank), 'b'));
    turned(m, 0, 0.02, 0.9, [[0, 0.02], [0.02, 0.05]], 6, deco(iron));
    m.at(0.06, 0.3, 0.86, Math.PI / 2, () => tube(m, Array.from({ length: 13 }, (_, i): P => [Math.sin((i / 12) * tau) * 0.28, Math.cos((i / 12) * tau) * 0.28, 0]), 0.045, deco(iron), { n: 5, caps: false }));
  });
  // Three dials nobody reads and one somebody drew a face on.
  for (let i = 0; i < 4; i++) {
    const a = Math.PI + (i - 1.5) * 0.22,
      [x, z] = [4 + Math.sin(a) * 5.83, 8 + Math.cos(a) * 5.83];
    m.at(x, 7.5, z, a, () => {
      m.poly(Array.from({ length: 14 }, (_, k): P => [Math.cos((k / 14) * tau) * 0.42, Math.sin((k / 14) * tau) * 0.42, 0.06]), deco({ tint: 0xe8dcc4, glow: 0.35 }));
      if (i === 2) for (const [X, Y, w] of [[-0.14, 0.1, 0.07], [0.14, 0.1, 0.07], [0, -0.16, 0.3]] as const) m.box(X, Y, 0.08, w, 0.06, 0.02, deco({ tint: 0x3a302c }));
      else m.at(0, 0, 0.08, 0, () => m.quad([-0.03, -0.05, 0], [0.03, -0.05, 0], [0.2 - i * 0.12, 0.33, 0], [0.18 - i * 0.12, 0.33, 0], deco({ tint: 0x9c2f2a })));
    });
  }
  void r;
  bench(m, -9.6, 0, -15.6, 0, 3);
  c.clutter(m, -12.6, 0, -16, 0.3, ['bucket', 'reel', 'bucket'], { n: 3 });
}
/** The lift it was, before the rope went: the cage is still where it stopped, and it stopped politely. */
export function liftWork(m: Mason, r: ShapeKit) {
  m.at(-5.6, 0, -5.4, 0.5, () => {
    m.box(0, 0.06, 0, 2.6, 0.14, 2.6, { ...iron, tex: 'girder', cell: 3 });
    m.box(0, 2.9, 0, 2.6, 0.14, 2.6, { ...iron, tex: 'girder', cell: 3 });
    for (const x of [-1.2, 1.2]) for (const z of [-1.2, 1.2]) m.box(x, 0.2, z, 0.12, 2.7, 0.12, iron, '');
    for (let i = 0; i < 6; i++) (m.bar([-1.2, 0.2, -1 + i * 0.4], [-1.2, 2.9, -1 + i * 0.4], 0.03, deco(iron), 4), m.bar([-1 + i * 0.4, 0.2, -1.2], [-1 + i * 0.4, 2.9, -1.2], 0.03, deco(iron), 4));
    m.box(0, 0.2, -0.9, 1.6, 0.4, 0.4, plank);
    tube(m, [[0, 3.04, 0], [0.2, 3.5, 0.1], [0.9, 3.4, 0.5], [1.5, 3.1, 1.2], [1.7, 1.2, 1.7], [1.9, 0.06, 2.4], [2.8, 0.06, 2.6]], 0.05, deco(iron), { n: 5 });
  });
  tube(m, [[-3.6, 55, -3.6], [-3.7, 44, -3.6], [-3.6, 36, -3.6]], 0.06, deco(iron), { n: 5 });
  c.clutter(m, 8.4, 0, -8.2, -0.8, ['bucket', 'reel', 'bucket'], { n: 3 });
  void r;
}
/** Root goes in by the basket. It comes ashore as red as this. */
export function madderWork(m: Mason, r: ShapeKit) {
  const q = chance(m, 4, 4, 4, 4);
  for (const [x, z] of [[-19.4, 18.6], [-17.2, 19.4], [-19.6, 16.4]] as const) {
    turned(m, x, 0, z, [[0, 0.6], [1, 0.86], [1.04, 0.76]], 12, { tex: 'plank', tint: 0x8c7258, cell: 1.6, solid: 'wood' });
    for (let i = 0; i < 9; i++) {
      const a = q() * tau;
      m.bar([x + Math.sin(a) * 0.2, 0.9, z + Math.cos(a) * 0.2], [x + Math.sin(a) * 0.9, 1.3 + q() * 0.3, z + Math.cos(a) * 0.9], 0.06, deco({ tint: shade(0x9c4438, 0.7 + q() * 0.5) }), 4, 0.02);
    }
  }
  tools(m, -21.35, 0, -6.4, Math.PI / 2, ['rake', 'ladle', 'rake', 'broom'], 3.6);
  d.nook(m, r, 14.6, 0, -19.2, 'barrels', { yaw: -0.4, dye: 'red' });
  for (const [z, long] of [[-10, 5], [0.6, 6.4], [17, 5.6]] as const) d.bolt(m, -14.4, 12.6, z, 2.2, long, { dye: 'red', yaw: Math.PI / 2, wet: true, back: long * 0.7 });
  bench(m, -20.2, 0, 11.6, Math.PI / 2, 3);
  stains(m, [[-14.4, -10, 'red', 1.4], [-14.6, 17, 'red', 1.5], [4, -19.4, 'red', 1.2]]);
}
/** You left your boots and took a pair with nails in. One pair is out. */
export function weldWork(m: Mason, r: ShapeKit) {
  rack(m, -23.3, 0, -8.4, Math.PI / 2, 4.6, 3, (X, Y, i) => {
    if (i === 1 && X > 0.4 && X < 1.1) return;
    for (const s of [-0.1, 0.1]) (m.box(X + s, Y + 0.08, 0.37, 0.12, 0.06, 0.34, deco({ ...bare, tint: 0xbca04e })), m.box(X + s, Y, 0.27, 0.1, 0.08, 0.07, deco(bare), 'b'), m.box(X + s, Y, 0.46, 0.1, 0.08, 0.07, deco(bare), 'b'));
  }, 0.62);
  bench(m, -20.4, 0, -8.4, Math.PI / 2, 3);
  tools(m, -23.35, 0, 13.4, Math.PI / 2, ['rake', 'broom', 'rake', 'ladle'], 3.6);
  for (const [x, z, long] of [[-6, -9.4, 4], [-13, 4, 3.6], [6, 14.4, 3.4]] as const) d.bolt(m, x, 9.8, z, 2.2, long, { dye: 'yellow', yaw: z > 10 ? 0 : 0.4, wet: true, back: long * 0.8 });
  // Weld itself, in sheaves, taller than anybody.
  const q = chance(m, 8, 8, 8, 8);
  for (const [x, z] of [[-21.4, 17.6], [-19.6, 18.2], [-22, 15.8]] as const) for (let i = 0; i < 11; i++) {
    const a = q() * tau,
      k = 0.3 + q() * 0.5;
    m.bar([x + Math.sin(a) * 0.3, 0, z + Math.cos(a) * 0.3], [x + Math.sin(a) * k, 2 + q() * 0.9, z + Math.cos(a) * k], 0.03, deco({ tint: shade(0xb8a04c, 0.75 + q() * 0.5) }), 3, 0.07);
  }
  void r;
}
/** Woad is rolled into balls and left to go bad on purpose. It takes nine weeks and all your friends. */
export function woadWork(m: Mason, r: ShapeKit) {
  for (const [z, w] of [[-14, 5], [15.6, 4]] as const) rack(m, 21.3, 0, z, -Math.PI / 2, w, 4, (X, Y, i) => m.box(X, Y, 0.37, 0.24, 0.2, 0.24, deco({ tint: shade(i < 2 ? 0x4c6248 : 0x3e5a78, 0.85 + ((X * 5 + i) % 1) * 0.2) }), 'b'), 0.36);
  tools(m, -18, 0, 21.35, Math.PI, ['rake', 'ladle', 'rake', 'broom', 'rake'], 4);
  d.nook(m, r, -12, 0, 13, 'barrels', { yaw: 2.6, dye: 'blue' });
  d.nook(m, r, 16.6, 0, 12.8, 'hanks', { yaw: -1.2, dye: 'blue' });
  for (const [x, z, long] of [[4, 14.4, 4], [-3, 13.4, 5], [13.6, -12, 5.4]] as const) d.bolt(m, x, 13.4, z, 2.2, long, { dye: 'blue', yaw: x > 10 ? Math.PI / 2 : 0, wet: true, back: long * 0.7 });
  stains(m, [[13.6, -12, 'blue', 1.5], [15.6, 8.4, 'blue', 1.2], [-3, 13.4, 'blue', 1.3]] as [number, number, Dye, number][]);
}
