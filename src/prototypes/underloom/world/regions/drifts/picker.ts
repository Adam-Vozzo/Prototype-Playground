import { beam, c, dark, deco, iron, k, old, tau, tube, turned, type Coat, type Mason, type P } from './mill';
import { lodged, tatters } from './dress';

/** The picker stopped part way down its guides. The ragged end of the lap is still in the teeth. */
export function picker(m: Mason, radius: (up: number) => number) {
  const angle = Math.atan2(3.2, 18.2), half = Math.hypot(3.2, 18.2) / 2,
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
  const lap = c.spline([[14.76, 30.65, -0.5], [13.65, 30.73, -0.5], [12.91, 30.38, -0.48], [10.1, 27.35, -0.14], [6.31, 25.33, 0.86], [2.7, 24.58, 2.76], [0.65, 24.47, 5.05], [0.54, 24.24, 7.59]], 32);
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
  // A cork-clad counterweight beside the west walk. Its face still takes the pin for the quilt.
  k.corkPillar(m, -6, 12, 6, 2.6, 5.4, { shelves: 0, hoops: true });
  turned(m, -6, 11.7, 6, [[0, 1], [0.14, 1.38], [0.4, 1.38]], 16, blue);
  for (const s of [-1, 1]) m.bar([-6 + s * 0.8, 17.75, 6], [-6 + s * 0.8, 45.95, 6], 0.082, dark, 7);
  const tilt = 0.113, level = 6.25;
  m.at(-1.7, 0, 8, angle, () => {
    // The winding barrel above takes up two flat leather belts. Its shaft sits in collars around the posts.
    const length = 2 * half - 4.8;
    k.roller(m, 0, 22.5, 0, 3.6, length, { stand: false, wool: true, axle: true });
    for (const s of [-1, 1]) {
      for (const y of [level + s * half * Math.tan(tilt), 22.5]) {
        const x = s * half;
        turned(m, x, y, 0, [[-0.77, 1.77], [-0.63, 1.93], [-0.49, 1.93], [-0.42, 1.79], [0.42, 1.79], [0.49, 1.93], [0.63, 1.93], [0.77, 1.77]], 20, blue);
        for (let i = 0; i < 12; i++) {
          const a = (i + 0.5) * tau / 12;
          m.bar([x + 1.72 * Math.sin(a), y, 1.72 * Math.cos(a)], [x + 1.83 * Math.sin(a), y, 1.83 * Math.cos(a)], 0.089, brass, 6);
        }
      }
      const x = s * 4.94;
      c.tilted(m, x - 0.45, 22.5, 0, 0, 0, -Math.PI / 2, () =>
        turned(m, 0, 0, 0, [[0, 1.83], [0.06, 1.95], [0.84, 1.95], [0.9, 1.83]], 24, { ...old, tint: 0x6e4739 }, { caps: false }));
      for (const side of [-1, 1]) {
        beam(m, [x, level + 0.61 + x * Math.tan(tilt), side * 0.46], [x, 22.34, side * 1.89], 0.7, 0.09, { ...old, tint: 0x715043 });
      }
    }
    c.tilted(m, 0, level, 0, 0, 0, tilt, () => {
      m.box(0, -0.55, 0, 2 * half - 3, 1.12, 1.36, blue);
      m.box(0, -0.77, 0, 2 * half - 3.5, 0.22, 1.16, { ...old, tint: 0xb38456 });
      for (const side of [-1, 1]) {
        m.box(0, -0.43, side * 0.69, length + 0.5, 0.09, 0.051, brass);
        for (const x of [-4.94, 4.94]) {
          m.box(x, 0.24, side * 0.46, 1.01, 0.55, 0.35, dark);
          m.box(x, -0.55, side * 0.693, 0.89, 1.12, 0.09, dark);
          m.bar([x, 0.01, side * 0.67], [x, 0.01, side * 0.82], 0.18, brass, 8);
        }
      }
      for (let i = -9; i <= 9; i++) {
        const x = i * 0.76, bent = i === -4 ? 0.37 : 0, tip = i === -5 ? -2.14 : -4.68 + 0.23 * Math.cos(i * 0.6);
        m.bar([x, -0.77, 0], [x, -1.16, 0], 0.235, dark, 9, 0.19);
        tube(m, [[x, -1.16, 0], [x, tip + 0.8, -0.06], [x + bent, tip, -0.43]], (t) => 0.185 - t * t * 0.149, tooth, { n: 9 });
      }
      lodged(m, [-7.67, 0.57, 0], [7.67, 0.57, 0], 0.68, 0.76, { solid: true });
      for (const [a, b, y] of [[-4.54, -6.85, -2.2], [1.6, -1.45, -2.08], [6.91, 3.79, -3.11]] as const) {
        tube(m, [[a, y + 0.25, 0], [(a + b) / 2, y, -0.22], [b, y + 0.28, 0]], (t) => 0.2 + Math.sin(t * Math.PI) * 0.36, { tex: 'wool', tint: 0xf2e6d3, solid: 'cloth' }, { n: 9 });
        tatters(m, [a - 0.12, y + 0.04, -0.22], [b + 0.12, y + 0.04, -0.22], 1.15, { every: 0.32, thick: 0.32 });
      }
    });
  });
}
