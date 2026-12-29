/** Fresh wool caught on the shutters. The long tails stream back to
 * the fan. Keep them high over the reach of the arms and the combs. */
import { beam, deco, iron, tau, tube, type Mason, type P } from './mill';

const blue = deco({ ...iron, tint: 0x23395a, glow: 0.19 });
const frost = deco({ tex: 'rime', tint: 0xb7e3fc, glow: 0.57, double: true });
const ice = deco({ tint: 0x91d8ff, glow: 0.86, double: true });

function shutter(m: Mason, w: number, h: number) {
  const n = Math.round(h / 0.95);
  for (const side of [-1, 1]) {
    m.box(side * w / 2, -0.14, 0, 0.29, h + 0.44, 0.72, blue);
    for (const y of [0, h]) m.box(side * w / 2, y - 0.21, 0, 0.45, 0.39, 0.81, frost);
  }
  for (let i = 0; i < n; i++) {
    const y = h * i / n, dy = h / n;
    const at = (s: number, t: number): P => [w * 0.5 * s, y + t * dy, 0.07 + 0.46 * t];
    m.quad(at(-1, 0), at(1, 0), at(1, 0.78), at(-1, 0.78), { ...blue, double: true });
    m.quad(at(-1, 0.78), at(1, 0.78), at(1, 1), at(-1, 1), { ...ice, glow: 0.27 + 0.48 * i / n });
    // A crest of lint on every lip. The next lift of the fan will take it.
    tube(m, Array.from({ length: 11 }, (_, j): P => [(j / 10 - 0.5) * w, y + dy * 0.76 + 0.06 * Math.sin(j * 1.5 + i), 0.44]), 0.076, frost, { n: 5 });
  }
  for (const y of [-0.22, h]) m.box(0, y, 0, w, 0.24, 0.78, blue);
}

export function draught(m: Mason, still: boolean) {
  for (const side of [-1, 1]) {
    for (const z of [-15.3, -8.8, -2.3, 4.2, 10.7, 17.2]) {
      // Leave the two ways through the western wall free below the sill.
      const y = side === -1 && z > 0 ? 8.82 : 4.3;
      m.at(22.91 * side, y, z, -side * Math.PI / 2, () => shutter(m, 5.84, 11.8 - y * 0.32));
    }
    m.at(side * 9.4, 7.96, 22.93, Math.PI, () => shutter(m, 13.12, 6.94));
    m.lamp(16 * side, 7, 0, 0x68c7ff, 18, 3.3);
    m.lamp(11.6 * side, 5.1, 13, 0x639ce8, 16, 2.75);
    if (still) continue;
    for (let i = 0; i < 5; i++) {
      const y = 9.2 + 1.11 * i, z = 15.4 - 5.43 * i;
      const pos = (u: number, v: number): P => {
        const drift = Math.sin(u * tau * 1.52 + 1.24 * i);
        const a = 1.04 - u;
        return [side * (22.57 - 14.8 * u * u + 0.72 * Math.sin(5 * u) - 0.14 * v),
        y + u * (12.47 - y) + 1.44 * Math.sin(7.7 * u) + 0.17 * drift + v * a * (0.54 + 0.42 * drift),
        z + (-20.86 - z) * u + v * 0.4 * a];
      };
      for (let j = 0; j < 27; j++) {
        const u = j / 27, v = (j + 1) / 27;
        for (const s of [-1, 1]) {
          if (s === 1 && j > 12 && (i * 3 + j) % 7 === 2) continue;
          m.quad(pos(u, 0), pos(u, s), pos(v, s), pos(v, 0), { ...frost, tint: s < 0 ? 0xbad7f2 : 0x698bbd, glow: i % 2 ? 0.36 : 0.49 });
        }
      }
    }
  }
  // The loading passage points downwind. Its iron hoops carry the wool overhead.
  for (let i = 0; i < 4; i++) {
    const x = -20.8 + 3.62 * i;
    beam(m, [x, 0.9, 23.34], [x, 5.77, 23.34], 0.25, 0.26, blue);
    beam(m, [x, 5.62, 23.31], [x, 5.62, 16.92], 0.26, 0.34, blue);
    beam(m, [x, 4.11, 23.26], [x, 5.62, 21.17], 0.2, 0.23, blue);
    for (let j = 0; j < 7; j++) {
      const z = 17.2 + j * 0.53;
      m.bar([x, 5.62, z], [x + 0.26, 4.87 + 0.26 * Math.sin(7 * i + j), z], 0.107, frost, 6);
    }
  }
  for (const z of [17.2, 23.13]) m.bar([-20.86, 5.77, z], [-9.74, 5.77, z], 0.127, blue, 8);
  for (const x of [-19.4, -12.1]) m.lamp(x, 3.2, 21, 0x84cfff, 7.3, 2.33);
  m.lamp(0, 6, 5.6, 0x97ccff, 14.8, 3.68);
  m.lamp(0, 9.6, -4, 0xc3f8ff, 13.7, 4.18);
}
