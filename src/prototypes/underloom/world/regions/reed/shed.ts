/** Selvage, small enough to fit in the eye of the shuttle.
 * The lintel carries the roofs. Nothing crosses the door home. */
import { beam, deco, k, type Mason, type Kit, type P } from './comb';

const milk = deco({ tex: 'twist', tint: 0xfffffc, glow: 0.92, double: true });
const pearl = deco({ tex: 'reediron', tint: 0xb9cce2, glow: 0.57 });
const blue = deco({ tex: 'reedcast', tint: 0x647895, glow: 0.61, double: true });

function windows(m: Mason, x: number, y: number) {
  const glass = deco({ tex: 'plain', tint: 0xffbf52, glow: 1, double: true });
  m.box(x, y - 0.32, -23.36, 11.65, 0.34, 0.92, pearl);
  // Light through the eye, behind the skyline. A half-hoop stands on
  // the ends of the lintel. The two layers of silk meet on its rim.
  const eye = (i: number, radius: number, z: number): P => [
    x + Math.cos(Math.PI * i / 28) * radius, y + Math.sin(Math.PI * i / 28) * radius * 1.24, z,
  ];
  for (let i = 0; i < 28; i++) {
    m.tri([x, y, -23.94], eye(i, 5.66, -23.94), eye(i + 1, 5.66, -23.94), { ...glass, tint: 0xfff5d4 });
    m.quad(eye(i, 5.53, -23.91), eye(i, 5.81, -23.91), eye(i + 1, 5.81, -23.91), eye(i + 1, 5.53, -23.91), { ...milk, tint: 0xffdf97 });
  }
  for (const s of [-1, 1]) beam(m, [x + s * 1.96, 1, -23.56], [x + s * 5.25, y - 0.12, -23.46], 0.22, 0.22, pearl);
  for (let i = -5; i <= 5; i++) {
    const a = x + i * 0.93, h = i === 0 ? 3.75 : 1.5 + Math.cos(i * 3.85) * 0.52 - Math.abs(i) * 0.13;
    const z = -23.3 + 0.12 * Math.sin(i * 4.7);
    m.box(a, y, z, 0.9, h, 0.61, { ...pearl, tint: i % 2 ? 0x8292a7 : 0xb1a8ab });
    const peak = i === 0 ? 1.37 : 0.54;
    m.prism([[a - 0.51, z - 0.43], [a + 0.51, z - 0.43], [a + 0.51, z + 0.43], [a - 0.51, z + 0.43]], y + h - 0.08, y + h, blue);
    for (const s of [-1, 1]) beam(m, [a + s * 0.49, y + h, z], [a, y + h + peak, z], 0.8, 0.12, blue);
    m.tri([a - 0.45, y + h, z + 0.31], [a + 0.45, y + h, z + 0.31], [a, y + h + peak, z + 0.31], pearl);
    if (i % 2) m.box(a - 0.31, y + h, z, 0.16, 0.69, 0.17, blue);
    for (let j = 0.26; j < h - 0.15; j += 0.58) for (const u of [-0.29, 0.05]) {
      m.quad([a + u, y + j, z + 0.32], [a + u + 0.21, y + j, z + 0.32], [a + u + 0.21, y + j + 0.31, z + 0.32], [a + u, y + j + 0.31, z + 0.32], glass);
    }
  }
  m.lamp(x, y + 1.4, -21.9, 0xffcf8f, 11, 3.8);
}

/** A quarter turn in the iron. Round off the corner that hid the roofs
 * from the door. The worn part of the tread runs on to the hooks. */
function landing(m: Mason) {
  const n = 12, iron = { ...k.cast, cell: 99 },
    worn = { tint: [0xffe5be, 0xffe5be, k.hue.cast, k.hue.cast], glow: [0.33, 0.33, 0, 0] };
  const at = (i: number, u: number, y = 18): P => {
    const a = i / n * Math.PI / 2;
    return [-25.4 + 4.1 * u * Math.sin(a), y, 0.52 - 4.46 * u * Math.cos(a)];
  };
  for (let i = 0; i < n; i++) {
    const a = (u: number, y = 18) => at(i, u, y),
      b = (u: number, y = 18) => at(i + 1, u, y);
    m.tri(a(0), b(0.28), a(0.28), iron);
    m.quad(b(0.55), a(0.55), a(0.28), b(0.28), iron, undefined, worn);
    m.quad(a(0.55), b(0.55), b(0.88), a(0.88), iron, undefined, worn);
    m.quad(a(0.88), b(0.88), b(1), a(1), iron);
    m.quad(b(1, 17.6), a(1, 17.6), a(1), b(1), iron);
    m.tri(a(0, 17.6), a(1, 17.6), b(1, 17.6), iron);
  }
  m.quad(at(0, 1, 17.6), at(0, 0, 17.6), at(0, 0), at(0, 1), iron);
  m.quad(at(n, 0, 17.6), at(n, 1, 17.6), at(n, 1), at(n, 0), iron);
  for (const [x, z] of [[-24.66, -3.62], [-22.04, -1.61]])
    m.box(x, 17.1, (z + 0.36) / 2, 0.42, 0.5, 0.36 - z, iron, 't');
}

export function shed(m: Mason, r: Kit) {
  landing(m);
  const door = r.doors['re-7'], x = door.at[0], high = door.high + 0.86;
  windows(m, x, high);
  // The old north bar is bare. Hang the hooks outside the western
  // shoulder of the warp, between the two cross members.
  m.box(-20.37, 26.98, -12.37, 3.1, 0.61, 21.39, pearl);
  m.box(-23, 27.03, -2, 3.5, 0.44, 0.44, pearl);
  m.box(-24.5, 26.99, 10.48, 0.42, 0.52, 24.96, pearl);
  m.box(0.1, 26.98, 22.96, 49.8, 0.73, 0.74, pearl);
  beam(m, [-20.45, 27.26, -2], [-21, 27.26, 22.96], 0.4, 0.56, pearl);
  for (const s of [-1, 1]) {
    const pin: P = [x + 4.18 * s, high - 0.26, -23.04];
    const end = s < 0 ? -22 : 24.55;
    const shoulder = s < 0 ? -21 : end;
    const point = (u: number, v: number): P => [
      pin[0] + s * 1.54 * u + (x + 3.5 * s + (shoulder - x - 3.5 * s) * u - pin[0] - s * 1.54 * u) * v,
      pin[1] + (27.21 - pin[1]) * v - (1.9 + u * 1.42) * Math.sin(v * Math.PI),
      pin[2] + 46 * v,
    ];
    for (let j = 0; j < 4; j++) {
      const a = j / 4, b = a + 0.25;
      m.quad(point(0, a), point(1, a), point(1, b), point(0, b), { ...k.net, tint: 0xf9ffff, glow: 0.73, cell: 8 }, [[0, a * 19], [12, a * 19], [12, b * 19], [0, b * 19]]);
      for (let i = 0; i <= 16; i++) {
        const u = i / 16;
        m.bar(point(u, a), point(u, b), i % 4 ? 0.059 : 0.129, i % 4 ? milk : pearl, 3);
      }
    }
    for (let j = 0; j < 24; j++) {
      const floor = (t: number, e: number): P => [x + s * (1.77 + j * (0.2 + t * (Math.abs(end - x) - 6.52) / 24) + e), 0.028, -23 + 46 * t];
      const w = j % 4 ? 0.064 : 0.19;
      m.quad(floor(0, 0), floor(1, 0), floor(1, w), floor(0, w), j % 4 ? milk : { ...milk, tint: 0xb4cadb, glow: 0.56 });
    }
  }
}
