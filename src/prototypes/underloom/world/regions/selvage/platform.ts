/** Railway iron made into a shelter. Seven hoops over the platform,
 * with old sail between. The sign hangs from the last tie. */
import { beam, deco, tube, type Mason, type P } from './kit';

const iron = deco({ tex: 'girder', tint: 0x315355, glow: 0.32, cell: 4 });
const patina = { ...iron, tint: 0x6e9991 };
const rim = { ...iron, tint: 0xe4ac63, glow: 0.54 };
const sail = deco({ tex: 'cloth', tint: 0xffdfb1, glow: 0.54, double: true, cell: 4 });

export function canopy(m: Mason) {
  // The town end. The same cream rim as the sign, but with the
  // three gables of the town picked out against enamel.
  m.at(-12.7, 0, -15.4, 0, () => {
    const arch = (i: number): P => {
      const a = Math.PI * i / 24;
      return [2.44 * Math.cos(a), 3.6 + 0.95 * Math.sin(a), 0.061];
    };
    tube(m, Array.from({ length: 25 }, (_, i) => arch(i)), 0.085, patina, { n: 6 });
    for (let i = 0; i < 24; i++) {
      const a = arch(i), b = arch(i + 1);
      m.quad([a[0], 3.45, 0.058], a, b, [b[0], 3.45, 0.058], { ...iron, double: true });
    }
    for (const s of [-1, 1]) {
      m.box(s * 1.9, 0, 0.04, 1.16, 3.61, 0.084, iron, 'bn');
      for (const k of [-1, 1]) {
        const v = 1.9 * s + 0.48 * k;
        m.bar([v, 0.15, 0.09], [v, 3.55, 0.09], 0.045, patina, 6);
      }
      for (const h of [0.12, 2.91, 3.46]) m.box(1.9 * s, h, 0.105, 1.19, 0.083, 0.083, rim, 'n');
    }
    m.box(0, 3.04, 0.04, 2.64, 0.44, 0.09, iron, 'n');
    beam(m, [-2.49, 3.46, 0.13], [2.49, 3.46, 0.13], 0.09, 0.103, rim);
    for (const x of [-0.73, 0, 0.73]) {
      const h = x ? 3.87 : 4.16;
      for (const s of [-1, 1]) beam(m, [x, h, 0.123], [x + s * 0.36, h - 0.27, 0.123], 0.099, 0.091, rim);
      m.box(x, 3.48, 0.09, 0.16, h - 3.62, 0.079, sail, 'n');
    }
  });
  const rib = (j: number, z: number, h = 0): P => {
    const a = Math.PI * (j / 20 - 0.5);
    return [-8.75 + Math.sin(a) * 6.03, 4.86 + 2.64 * Math.cos(a) + h, z];
  };
  const start = -14.25, pitch = 1.68, end = start + pitch * 6;
  for (const x of [-14.78, -2.72]) {
    beam(m, [x, 4.81, start - 0.27], [x, 4.81, end + 0.29], 0.19, 0.28, iron);
    for (const z of [start, end]) {
      m.bar([x, 0, z], [x, 4.74, z], 0.131, { ...iron, solid: 'metal' }, 12);
      for (const [y, h, r, coat] of [[0, 0.43, 0.223, iron], [0.43, 0.095, 0.218, rim],
        [3.52, 0.11, 0.173, rim], [4.3, 0.41, 0.208, patina]] as const)
        m.bar([x, y, z], [x, y + h, z], r, coat, 12);
      const s = x < -8 ? 1 : -1;
      for (const [dx, dz] of [[s, 0], [0, z === start ? 1 : -1]]) {
        tube(m, Array.from({ length: 13 }, (_, i): P => {
          const a = Math.PI / 2 * i / 12, r = 1.15 * (1 - Math.cos(a));
          return [x + r * dx, 3.54 + 1.19 * Math.sin(a), z + r * dz];
        }), 0.072, patina, { n: 6 });
        m.bar([x + dx * 0.31, 4.34, z + dz * 0.31], [x + dx * 0.31, 4.71, z + dz * 0.31], 0.045, rim, 6);
      }
    }
  }
  for (let i = 0; i <= 6; i++) {
    const z = start + i * pitch;
    tube(m, Array.from({ length: 21 }, (_, j) => rib(j, z)), i % 3 ? 0.068 : 0.117, iron, { n: 7 });
    if (i === 0 || i === 6) {
      beam(m, rib(0, z), rib(20, z), 0.12, 0.16, iron);
      for (let j = 2; j < 20; j += 2) {
        const p = rib(j, z);
        m.bar([p[0], 4.89, z], p, 0.038, patina, 6);
        m.bar([p[0], 5, z], [p[0], 5.13, z], 0.08, rim, 6);
      }
    }
    if (i === 6) break;
    for (let j = 0; j < 20; j++) {
      const coat = j === 1 || j === 18 ? { ...sail, tint: 0x54857e } :
        { ...sail, tint: (j + i) % 5 ? 0xffe0b4 : 0xf3c798 };
      for (let k = 0; k < 4; k++) {
        const p = (u: number, v: number) => rib(u, z + pitch * v / 4, 0.065 - 0.19 * Math.sin(v * Math.PI / 4));
        m.quad(p(j, k), p(j + 1, k), p(j + 1, k + 1), p(j, k + 1), coat);
      }
    }
  }
  for (const j of [4, 10, 16]) beam(m, rib(j, start, -0.12), rib(j, end, -0.12), 0.11, 0.13, patina);
  for (const x of [-9.05, -4.85]) {
    beam(m, [x, 4.82, end], [x, 4.82, -4.58], 0.14, 0.13, iron);
    m.bar([x, 4.71, -4.58], [x, 4.82, -4.58], 0.135, rim, 8);
  }

  for (let j = 0; j < 10; j++) {
    const z = -5.01 + j * 0.58;
    m.box(-11.47, 0.52, z, 0.41, 0.045, 0.552, { ...patina, tint: j % 4 ? 0x668681 : 0x7c9687 });
    m.box(-11.795, 0.49, z, 0.08, 0.55, 0.552, iron);
  }
}

/** The last portal sits on a pair of cantilevered bearers from the
 * final sleeper, just below the polished edge of the rail. */
export function lastPier(m: Mason) {
  for (const s of [-1, 1]) {
    const z = 8.5 + s * 1.04;
    beam(m, [12.4, 8.61, z], [14.79, 9.37, z], 0.31, 0.36, iron);
    beam(m, [13, 8.8, z], [14.65, 9.47, 8.5 + s * 2.42], 0.2, 0.24, patina);
    m.bar([14.65, 9.64, z], [14.65, 9.71, z], 0.18, rim, 10);
  }
  const arc = Array.from({ length: 21 }, (_, i): P => [14.65, 14 + 1.97 * Math.sin(i * Math.PI / 20), 8.5 + 2.42 * Math.cos(i * Math.PI / 20)]);
  tube(m, arc, 0.13, rim, { n: 7 });
}

/** Brass caps on both handrails.
 * From the head of the stair they pick out the turn back to the quay. */
export function handrails(m: Mason) {
  for (let i = 0; i < 2; i++) {
    const point = (t: number, s: number, h: number): P => i
      ? [-12.2 + t * 9.6, 8 + t * 8 + h, 14.3 + s * 1.05]
      : [-13.6 + s * 1.05, t * 8 + h, 3.4 + t * 9.6];
    for (const s of [-1, 1]) {
      m.bar(point(0, s, 1.16), point(1, s, 1.16), 0.071, rim, 8);
      for (let j = 0; j <= 5; j++) {
        const t = j / 5;
        m.bar(point(t, s, 0.82), point(t, s, 1.21), 0.091, patina, 8);
        if (j % 5) continue;
        m.bar(point(t, s, 1.21), point(t, s, 1.39), 0.12, { ...sail, glow: 1.4 }, 8);
        m.bar(point(t, s, 1.39), point(t, s, 1.44), 0.13, iron, 8);
      }
    }
  }
  m.lamp(-13.5, 9.7, 14.3, 0xffd598, 6, 1.65);
}
