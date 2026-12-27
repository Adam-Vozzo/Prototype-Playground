/** The work that went on in the other eleven rooms, and what it was done with. Nothing here is in anybody's way. */
import type { Mason, P } from '../../kits/line';
import type { ShapeKit } from '../../types';
import { along, beam, c, chance, d, deco, drained, mix, shade, tau, tube, turned, type Coat } from './cellar';
import { soak } from './dress';

const plank: Coat = { tex: 'plank', tint: 0x968470, cell: 99, solid: 'wood' },
  pole = deco({ tex: 'plank', tint: 0x9c8a72, cell: 99 }),
  iron: Coat = { tex: 'iron', tint: 0x6a6460, cell: 6, solid: 'metal' };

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
/** Lint is raked into baskets here, and a chair is kept under the warm for whoever's turn it is. */
export function ventfootWork(m: Mason, r: ShapeKit, floor: Coat) {
  tools(m, 15.35, 0, 1.4, -Math.PI / 2, ['rake', 'rake', 'broom', 'rake']);
  for (const [x, z, k] of [[13.4, -1.6, 1], [14.3, -2.9, 0.8], [-12.8, 11.4, 1]] as const) {
    turned(m, x, 0, z, [[0, 0.4 * k], [0.7 * k, 0.62 * k], [0.72 * k, 0.55 * k]], 11, { tex: 'plank', tint: 0xa08c68, cell: 1.4, solid: 'wood' });
    turned(m, x, 0.62 * k, z, [[0, 0.56 * k], [0.24 * k, 0.4 * k], [0.36 * k, 0.05]], 9, { tex: 'lint', tint: 0xecd8d6, solid: 'cloth', cell: 2 });
  }
  bench(m, 7.4, 0.02, 9.4, 0.5, 2.4);
  c.clutter(m, 14.2, 0, 11.4, -1.4, ['bucket', 'reel', 'basket'], { n: 3 });
  soak(m, floor, [[11, -8.4, 'blue', 2.2], [-8.4, 10.4, 'red', 2.2], [-13.2, 3.6, 'yellow', 2.2]]);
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
          m.quad([a[0], a[1], 0.98], [e[0], e[1], 0.98], [e[0], e[1], -0.98], [a[0], a[1], -0.98], { tint: shade(0xe4d8c0, 1 - i * 0.09), solid: i ? false : 'wood', double: true });
        }
        if (i) continue;
        // Eleven reds and one space. Follow the creases of the actual page.
        for (let g = 0; g < 6; g++) if (s < 0 || g < 5) {
          const [u, v] = [0.34 + (g % 3) * 0.4, g < 3 ? -0.46 : 0.4];
          for (let k = 1; k < p.length; k++) {
            const [a, b] = [p[k - 1], p[k]],
              lo = Math.max(s * a[0], u - 0.15),
              hi = Math.min(s * b[0], u + 0.15),
              at = (x: number, z: number): P => [s * x, mix(a[1], b[1], (s * x - a[0]) / (b[0] - a[0])) + 0.009, v + z];
            if (lo >= hi) continue;
            const [l, r] = s > 0 ? [lo, hi] : [hi, lo];
            m.quad(at(l, 0.3), at(r, 0.3), at(r, -0.3), at(l, -0.3), deco({ tint: shade(0xc8503c, 0.5 + (g + (s > 0 ? 6 : 0)) * 0.055) }));
          }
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
  turned(m, -3.2, 0, -2.9, [[0, 0.24], [0.42, 0.2], [0.44, 0.32], [0.52, 0.32]], 10, { ...plank, cell: 1.4 });
  void r;
}
/** Kermes are brushed off the wall with a feather on a stick, into a tin, by somebody on a rope who sings so they know. */
export function kermesWork(m: Mason, r: ShapeKit, floor: Coat) {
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
  soak(m, floor, [[7.8, -5, 'red', 1.7], [6.6, 2, 'red', 1.2]]);
}
/** The Red Room: everything hangs high or stands by the walls, because of what goes on in the middle. */
export function redWork(m: Mason, r: ShapeKit, vault: (x: number, z: number) => number) {
  const low = drained(r);
  for (const [x, z, long, w] of [[-10, -4, 6.4, 3], [-10, 6, 5.4, 2.4], [6, -6, 5.8, 3], [6, 7, 7, 2.4], [-2, 13, 6, 3.4], [-2, -13, 5.2, 2.8]] as const) {
    const along = x === -2;
    d.bolt(m, x, 16.4, z, w, long, { dye: 'red', yaw: along ? 0 : Math.PI / 2, tint: low ? 0xe4dccf : shade(0x4c1a20, 0.8 + (long % 1) * 0.4), wet: true, back: long * 0.7 });
    // Every pole on two irons out of the vault.
    for (const s of [-1, 1]) {
      const [a, e] = along ? [x + s * (w / 2 + 0.3), z] : [x, z + s * (w / 2 + 0.3)];
      if (vault(a, e) > 16.6) m.bar([a, 16.4, e], [a, vault(a, e) + 0.1, e], 0.05, iron, 5);
    }
  }
  // Aprons on pegs, one for each of the prentices she used to have, and one peg lower than the rest.
  along(m, r, 'e', () => {
    for (let i = 0; i < 9; i++) {
      const x = -8 + i * 1.6,
        y = i === 8 ? 1.5 : 2.3;
      m.bar([x, y, 0], [x, y + 0.08, 0.2], 0.03, pole, 5);
      if (i !== 8) m.quad([x - 0.36, y - 1.3, 0.14], [x + 0.36, y - 1.3, 0.14], [x + 0.2, y, 0.12], [x - 0.2, y, 0.12], deco({ tint: shade(low ? 0xd4ccc0 : 0x3c161a, 0.8 + (i % 3) * 0.16), double: true }));
    }
  });
  tools(m, -10, 0, 21.35, Math.PI, ['ladle', 'ladle', 'broom', 'ladle', 'broom'], 4);
  bench(m, 3, 0, 20.2, 0, 4, low ? 0x8c8680 : 0x5a3a38);
  d.jars(m, r, 12, 0, 21, 4, { yaw: Math.PI, rows: 3, dyes: ['red'] });
  c.clutter(m, 19.8, 0, 16, -1.57, ['bucket', 'reel', 'bucket'], { n: 4 });
}
/** It eats candle ends, tenters nobody mended, and once a pianola. */
export function boilerWork(m: Mason, r: ShapeKit) {
  const q = chance(m, 9, 9, 9, 9);
  // The stokers stack the billets crosswise. The last course is the
  // surface of the woodpile, right out to its four corners.
  for (let j = 0; j < 3; j++) for (let i = 0; i < 8; i++) {
    const cross = j === 1,
      pitch = (cross ? 4.6 : 4.4) / 8,
      long = (cross ? 4.4 : 4.6) + q() * 0.24,
      colour = shade(0xa58463, 0.72 + q() * 0.42);
    m.at(12.4, j / 3, -10, cross ? Math.PI / 2 : 0, () => {
      m.box((i - 3.5) * pitch, 0, (q() - 0.5) * 0.24, pitch - 0.016, 1 / 3, long, { ...plank, solid: false, tint: colour, glow: 0.08 }, 'b');
    });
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
      [x, z] = [4 + Math.sin(a) * 6.02, 8 + Math.cos(a) * 6.02];
    m.at(x, 11, z, a, () => {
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
  c.clutter(m, 8.4, 0, -8.2, -0.8, ['bucket', 'reel', 'bucket'], { n: 3 });
  void r;
}
