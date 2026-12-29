import { beam, c, dark, deco, iron, k, old, tau, tube, turned, type Coat, type Mason, type P } from './mill';
import { lodged, tatters } from './dress';

/** The picker stopped part way down its guides. The ragged end of the lap is still in the teeth. */
export function picker(m: Mason, radius: (up: number) => number) {
  const angle = -Math.atan2(6.4, 13.4), half = Math.hypot(6.4, 13.4) / 2,
    blue: Coat = { ...iron, tint: 0x526078, cell: 1.2 },
    brass = deco({ tex: 'brass', tint: 0xdba565 }),
    tooth: Coat = { ...iron, tint: 0xa9a8b7, cell: 1.2 };
  // The lint comes through the east wall between two high windows. The feed roll hangs from
  // the two surviving floor beams. Its fleece falls slack over the winding barrel below.
  m.at(15.38, 30.1, -0.5, -Math.PI / 2, () => {
    m.box(0, -0.92, 0.34, 4.18, 2.05, 0.71, blue);
    m.box(0, 0.14, 0.71, 3.21, 0.66, 0.11, dark);
    for (const s of [-1, 1]) {
      m.box(s * 1.97, -0.78, 1.28, 0.31, 0.96, 1.72, dark);
      beam(m, [s * 1.97, -0.56, 1.92], [s * 2.5, 2.99, 0.8], 0.15, 0.16, dark);
      beam(m, [s * 1.97, -0.53, 1.87], [s * 1.97, -2.15, 0.01], 0.17, 0.2, dark);
      m.bar([s * 2.1, -0.42, 1.73], [s * 2.21, -0.42, 1.73], 0.21, brass, 10);
    }
    k.roller(m, 0, -0.42, 1.73, 1.38, 3.49, { stand: false, axle: true });
  });
  // Both edges have to turn the corner. A tighter bend than half the fleece's width doubles the inside edge back on itself.
  const lap = c.spline([[14.76, 30.65, -0.5], [13.65, 30.73, -0.5], [12.91, 30.38, -0.54], [10.1, 27.35, -1.04], [7.21, 25.33, -1.37], [4.8, 24.58, -0.91], [3.16, 24.42, 0.24], [2.02, 24.25, 1.96]], 28);
  k.belt(m, lap, 2.94, { rollers: false });

  // Where the picker scraped the side of the exit post, wool caught on the binding and came off in turns.
  // Keep the tacking surface and the two climbing rests clear beneath.
  const wrap = (a: number, y: number, d: number): P => [10 + Math.sin(a) * (radius(y) + d), y, -10 + Math.cos(a) * (radius(y) + d)];
  for (let j = 0; j < 4; j++) {
    const pts = Array.from({ length: 37 }, (_, i) => {
      const a = (i / 36) * tau + j * 0.35;
      return wrap(a, 10.47 + j * 0.22 + 0.13 * Math.cos(a * 2 + j * 0.24) + (j === 3 ? 0.24 * Math.sin(a) : 0), 0.028);
    });
    tube(m, pts, (t) => 0.108 + 0.036 * Math.sin(t * 24 + j), deco({ tex: 'wool', tint: j === 0 ? 0xc3b7ab : 0xede6d9 }), { n: 7, caps: false });
  }
  tube(m, [wrap(2.55, 10.49, 0.062), wrap(2.37, 10.32, 0.14), wrap(2.16, 10.26, 0.16), wrap(2.1, 10.39, 0.074)], (t) => 0.084 - 0.048 * t, deco({ tex: 'wool', tint: 0xdbccb4 }), { n: 7 });
  m.at(0.7, 0, 1.2, angle, () => {
    // The winding barrel above takes up two flat leather belts. Its shaft sits in collars around the posts.
    const length = 2 * half - 4.8;
    k.roller(m, 0, 22.5, 0, 3.6, length, { stand: false, wool: true, axle: true });
    m.box(0, 6.45, 0, 2 * half - 3, 1.12, 1.36, blue);
    m.box(0, 6.23, 0, 2 * half - 3.5, 0.22, 1.16, { ...old, tint: 0x956444 });
    for (const s of [-1, 1]) {
      for (const y of [7, 22.5]) {
        const x = s * half;
        turned(m, x, y, 0, [[-0.77, 1.77], [-0.63, 1.93], [-0.49, 1.93], [-0.42, 1.79], [0.42, 1.79], [0.49, 1.93], [0.63, 1.93], [0.77, 1.77]], 20, blue);
        for (let i = 0; i < 12; i++) {
          const a = (i + 0.5) * tau / 12;
          m.bar([x + 1.72 * Math.sin(a), y, 1.72 * Math.cos(a)], [x + 1.83 * Math.sin(a), y, 1.83 * Math.cos(a)], 0.089, brass, 6);
        }
      }
      const x = s * 3.87;
      c.tilted(m, x - 0.45, 22.5, 0, 0, 0, -Math.PI / 2, () =>
        turned(m, 0, 0, 0, [[0, 1.83], [0.06, 1.95], [0.84, 1.95], [0.9, 1.83]], 24, { ...old, tint: 0x6e4739 }, { caps: false }));
      for (const side of [-1, 1]) {
        beam(m, [x, 7.51, side * 0.46], [x, 22.34, side * 1.89], 0.7, 0.09, { ...old, tint: 0x715043 });
        m.box(x, 7.24, side * 0.46, 1.01, 0.55, 0.35, dark);
        m.box(x, 6.45, side * 0.693, 0.89, 1.12, 0.09, dark);
        m.bar([x, 7.01, side * 0.67], [x, 7.01, side * 0.82], 0.18, brass, 8);
      }
      m.box(0, 6.57, s * 0.69, length - 0.08, 0.065, 0.051, brass);
    }
    for (let i = -8; i <= 8; i++) {
      const x = i * 0.62, bent = i === -4 ? 0.36 : 0, tip = i === -5 ? 5.22 : 3.34 + 0.24 * Math.cos(i * 0.5);
      m.bar([x, 6.23, 0], [x, 5.86, 0], 0.218, dark, 8, 0.17);
      tube(m, [[x, 5.86, 0], [x, 4.1 + (i === -5 ? 1.38 : 0), -0.09], [x + bent, tip, -0.42]], (t) => 0.148 - t * t * 0.122, tooth, { n: 8 });
    }
    lodged(m, [-5.67, 7.57, 0], [5.67, 7.57, 0], 0.68, 0.76, { solid: true });
    // A sliver of fleece, torn short at the broken tooth.
    for (const [a, b, y] of [[-3.86, -5.14, 5.4], [1.57, -2.22, 4.7], [5, 3.28, 5.08]] as const) {
      tube(m, [[a, y + 0.25, 0], [(a + b) / 2, y, -0.22], [b, y + 0.28, 0]], (t) => 0.18 + Math.sin(t * Math.PI) * 0.33, { tex: 'wool', tint: 0xf2e6d3, solid: 'cloth' }, { n: 9 });
      tatters(m, [a - 0.12, y + 0.04, -0.22], [b + 0.12, y + 0.04, -0.22], 0.78, { every: 0.29, thick: 0.32 });
    }
  });
}
