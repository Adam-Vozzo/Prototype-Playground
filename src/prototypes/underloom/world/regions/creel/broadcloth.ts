/** The Creel seen on the way in. The colours belong to the work on each machine. */
import type { Mason, P } from '../../../areas/mason';
import { beam, deco, drape, tau, tube } from '../../kits/common';
import { boards, post } from './scaffold';

const night = deco({ ...post, solid: false, tint: 0x392738 }), edge = deco({ tex: 'beech', tint: 0xf3b77a, glow: 0.26 });
const dye = (tint: number, glow = 0.48) => deco({ tex: 'cloth', tint, glow, uv: 3.2, double: true });
const blue = 0x18bdb6, rust = 0xec4224, flax = 0xffdfac;

/** The colour of the light lies across the grain in strips, as far as the
 * shadow of the next rack. Cut the ends on the same bias as the mullions. */
export function bars(m: Mason, x: number, y: number, z: number, w: number, n: number, step: number, tint: number, yaw = 0) {
  m.at(x, y, z, yaw, () => {
    for (let i = 0; i < n; i++) {
      const depth = step * (i % 4 === 3 ? 0.25 : 0.69);
      const a = i * step, b = a + depth, l = -w / 2, r = w / 2;
      const at = (u: number, v: number): P => [u, 0.033, v + u * 0.32];
      m.quad(at(l, b), at(r, b), at(r, a), at(l, a), deco({ ...boards, solid: false, cell: 2, tint, glow: i % 3 ? 0.51 : 0.29 }));
    }
  });
}

/** A length off the loom. The binding and diamond ends turn with the weave. */
export function web(m: Mason, x: number, y: number, z: number, width: number, length: number, tint: number, yaw = 0) {
  m.at(x, y + 0.051, z, yaw, () => {
    const strip = (a: number, b: number, c: number, d: number, colour: number, h: number) => {
      m.quad([a, h, d], [b, h, d], [b, h, c], [a, h, c], dye(colour, 0.38));
    };
    const end = width / 2;
    strip(-end, end, 0, length, tint, 0);
    for (const s of [-1, 1]) {
      for (const [a, b, c] of [[0, 0.06, 0x352439], [0.06, 0.082, flax], [0.13, 0.14, flax]]) {
        const l = s * end * (1 - a), r = s * end * (1 - b);
        strip(Math.min(l, r), Math.max(l, r), 0, length, c, 0.009);
      }
      for (let i = 0.32; i < length; i += 0.58) {
        const a = s * end * 0.891;
        m.quad([a, 0.013, i - 0.18], [a + 0.048, 0.013, i], [a, 0.013, i + 0.18], [a - 0.048, 0.013, i], dye(flax, 0.72));
      }
    }
    for (const d of [0.1, 0.27, length - 0.18]) strip(-end * 0.86, end * 0.86, d, d + 0.06, flax, 0.01);
  });
}

/** Fill the bays one sees end on with turned wood and three different
 * weights of yarn. Each shelf is deeper than its largest bobbin. */
export function stock(m: Mason, x: number, y: number, z: number, yaw: number, n: number, rows: number, pitch: number, tint: number) {
  m.at(x, y + 0.018, z, yaw, () => {
    const wide = (n + 0.24) * pitch, h = 1.68 * pitch;
    m.clip(0, -0.018, 0.51 * pitch, wide + 0.16, h * rows + 0.17, pitch * 1.12, 'wood');
    m.box(0, -0.007, 0, wide, h * rows, 0.16, night);
    for (const a of [-1, 1]) m.box(a * wide / 2, -0.014, pitch * 0.5, 0.14, h * rows, pitch, night);
    for (let j = 0; j <= rows; j++) {
      m.box(0, h * j + 0.012, 0.52 * pitch, wide + 0.2, 0.14, pitch * 1.1, night);
      m.box(0, h * j + 0.05, 1.08 * pitch, wide + 0.2, 0.06, 0.04, edge);
      if (j === rows) break;
      for (let i = 0; i < n; i++) {
        const k = (i * 7 + j * 5) % 9, a = (i - (n - 1) / 2) * pitch, b = h * j + 0.14, r = pitch * (0.36 + 0.013 * k);
        const at = (dy: number): P => [a, b + dy, 0.54 * pitch], len = h * (0.52 + 0.041 * k);
        m.bar(at(0.081), at(len - 0.084), r * 0.78, deco({ tex:'wound', tint: k < 3 ? tint : k < 6 ? 0x978394 : 0xd6ad86, glow: k < 3 ? 0.49 : 0.23 }), 9);
        for (const e of [0, len - 0.11]) m.bar(at(e), at(e + 0.11), r, night, 9);
        m.bar(at(len - 0.042), at(len + 0.16), 0.12, night, 7);
      }
    }
  });
}

/** The last warp is still on the beam. It spans the entire street at the
 * Belt Foot end. A second length runs back along the press towards the lift. */
export function warpBeam(m: Mason) {
  const y = 5.36, z = -17.2;
  for (const x of [-14.3, -6]) {
    m.box(x, y - 0.7, z, 0.47, 13.66 - y, 0.58, night);
    beam(m, [x, y, z], [x, 13.7, -16], 0.41, 0.45, night);
    beam(m, [x, y, z], [x, 13.7, -28], 0.41, 0.45, night);
  }
  const p = (x: number): P => [x, y, z];
  m.bar(p(-15.65), p(-5.53), 0.49, night, 10);
  for (const x of [-13.8, -6.82]) {
    m.bar(p(x - 0.21), p(x + 0.21), 2.88, night, 20);
    m.bar(p(x - 0.085), p(x + 0.085), 2.94, edge, 20);
  }
  m.bar(p(-13.61), p(-7), 2.48, deco({ tex:'wound', tint: blue, glow: 0.56 }), 24);
  for (const x of [-13.3, -12.94, -8.14, -7.81, -7.47]) m.bar(p(x), p(x + 0.15), 2.52, dye(flax), 18);
  for (let i = 0; i < 13; i++) {
    const x = -13.35 + i * 0.49;
    const points = Array.from({ length: 10 }, (_, j):P => {
      const t = j / 9;
      return [x + 6.1 * t, y - 2.43 + 10.8 * t - 1.88 * Math.sin(t * Math.PI), z + 13.2 * t];
    });
    tube(m, points, 0.066, deco({ tex:'twist', tint: i % 4 ? blue : flax, glow: 0.49 }), { n: 4, caps: false });
  }
  beam(m, [-8, 13.73, -4], [0, 13.73, -4], 0.24, 0.26, night);
  // A short cut left at the beam, with a loose selvedge drawn sideways
  // across the boards. Keep the whole sill bare.
  bars(m, -9.72, 0, -32.7, 8.2, 8, 1.65, 0xfbbc79);
  web(m, -10.24, 0, -23.36, 3.32, 6.16, 0x137f86);
  for (const s of [-1, 1]) {
    const loose = Array.from({ length: 45 }, (_, i): P => {
      const u = i / 44;
      return [-10.24 + s * (1.43 + 0.32 * Math.sin(21 * u)) + 2.17 * Math.sin(5 * u), 0.09, -23.34 - (s < 0 ? 5 : 6.3) * u];
    });
    tube(m, loose, 0.055, dye(blue), { n: 5 });
  }
  bars(m, 1.1, 0, 23, 10, 5, 1.8, 0xeaa765);
  web(m, 0, 0, 26.8, 3.78, 8.92, 0x137f86);
  stock(m, -15.24, 0, -28, Math.PI / 2, 5, 3, 1.32, blue);
  m.lamp(-10.4, 3.2, -24.8, 0xffbf71, 10.3, 4.7);
  m.lamp(-7, 8.6, -15.4, 0x71ceff, 16, 4.8);
  m.lamp(1.1, 3.7, 27.5, 0xffc483, 10, 3.4);
}

/** A wheel silhouetted against the slots in its case. Its own shadow
 * lengthens towards the foot of the stair and the pay hatch. */
export function greatWheel(m: Mason) {
  m.box(-11.41, 0, -0.96, 1.64, 1.16, 8.23, { ...night, solid: 'wood' }, 'b');
  m.box(-11.41, 1.16, -0.96, 1.76, 0.18, 8.31, { ...edge, solid: 'wood' });
  // The wheel runs in a boarded case. Keep the lip of the six-metre
  // landing clear and carry feet right up to the raised rim.
  m.box(-11.65, 0, -0.96, 0.29, 12.17, 12.31, night, 'b');
  for (const z of [-7.04, 5.12]) m.box(-11.16, 0, z, 0.86, 12.22, 0.24, night, 'b');
  m.box(-11.19, 12.18, -0.96, 0.96, 0.27, 12.52, night);
  m.clip(-11.28, 0, -0.96, 1.04, 12.45, 12.43, 'wood');
  m.at(-11.32, 6.08, -0.96, Math.PI / 2, () => {
    const at = (r: number, a: number, z: number): P => [r * Math.cos(a), r * Math.sin(a), z];
    const arc = (r: number, z: number, width: number, tint: number) => tube(m,
      Array.from({ length: 65 }, (_, i) => at(r, i * tau / 64, z)), width,
      deco({ tex: 'iron', tint }), { n: 7, caps: false });
    m.bar([0, 0, -0.33], [0, 0, -0.19], 6.09, night, 48);
    for (let i = 0; i < 32; i++) {
      const a = i * tau / 32;
      for (const [r, R] of [[0.75, 4.46], [4.58, 5.73]]) {
        m.quad(at(r, a, -0.17), at(R, a, -0.17), at(R, a + 0.186, -0.17), at(r, a + 0.186, -0.17),
          dye(i % 5 ? 0xffdc9f : 0xffac65, 1.73));
      }
      beam(m, at(5.48, a, 0.16), at(5.94, a, 0.16), 0.41, 0.41, night);
      if (i % 4) continue;
      beam(m, at(0.6, a, 0.19), at(5.4, a + 0.28, 0.19), 0.43, 0.54, night);
      beam(m, at(3.4, a + 0.23, 0.17), at(5.35, a - 0.19, 0.15), 0.23, 0.28, night);
      m.bar(at(5.34, a + 0.28, 0.35), at(5.34, a + 0.28, 0.62), 0.15, edge, 8);
    }
    arc(5.37, 0.19, 0.34, 0x361f2b);
    arc(5.03, 0.19, 0.075, 0xc3543c);
    arc(1.73, 0.18, 0.17, 0x271c2b);
    for (const [r, z] of [[1.04, 0.57], [0.7, 0.83], [0.32, 1.17]]) m.bar([0, 0, 0.24 * r], [0, 0, z], r, z === 0.83 ? edge : night, 12);
  });
  const at = (r: number, a: number): P => [2 + r * Math.cos(a), 0.037, 4 + r * Math.sin(a)];
  for (let i = 0; i < 44; i++) {
    const a = i * tau / 44;
    for (const [r, R] of [[5.65, 5.86], [6, 7.38], [7.46, 7.58]]) {
      m.quad(at(r, a), at(r, a + 0.14), at(R, a + 0.14), at(R, a), dye(R === 7.38 ? (i % 4 ? 0x802330 : rust) : flax, 0.34));
    }
  }
  bars(m, 9.7, 0, -4.1, 6.5, 8, 1.33, 0xffc078);
  stock(m, 13.27, 0, 7.85, -Math.PI / 2, 6, 3, 1.27, 0xaa4942);
  stock(m, 13.27, 0, -7.96, -Math.PI / 2, 5, 3, 1.42, 0xaa4942);
  m.lamp(-8.7, 5.3, 1.3, 0xffbd6b, 16, 5.7);
  m.lamp(1.2, 2.8, -5.4, 0x69a6ff, 12, 3.5);
  m.lamp(7.1, 3, 1.6, 0xffb15f, 8.4, 4.1);
}

/** The two halves of the blue warp lift apart over the inspection slit.
 * The weft ends here, in the same shots of colour as the cut ends on the loom. */
export function blueWarp(m: Mason) {
  const ink = 0x2047bc;
  for (const side of [-1, 1]) {
    const z = -2 + side * 6.5;
    for (let i = 0; i < 22; i++) {
      const u = i / 21, end = -2 + side * (2.18 + 8.3 * u), r = i % 6;
      const thread = (a: number): P => [-9.96 + 11.94 * a,
        17.01 + 12.55 * a - 2.85 * Math.sin(a * Math.PI), end + (z + side * 2.68 - end) * Math.pow(a, 0.67)];
      tube(m, Array.from({ length: 11 }, (_, k) => thread(k / 10)), r === 0 ? 0.065 : 0.043,
        dye(r === 0 ? flax : r === 1 ? 0x62c6ff : ink, 0.73), { n: 5, caps: false });
    }
    beam(m, [2, 29.56, z + side * 2.68], [2, 29.56, side > 0 ? 13.45 : -13.45], 0.28, 0.32, night);
    stock(m, -5, 16, side > 0 ? 9.42 : -13.29, side > 0 ? Math.PI : 0, 5, 3, 1.34, ink);
  }
  bars(m, 9.1, 16, -7.1, 8.7, 7, 1.55, 0xffdf99);
  web(m, 13.78, 16.014, -1.7, 4.3, 16.49, ink, -Math.PI / 2);
  m.lamp(7.6, 19, -1.62, 0xffcd92, 10.4, 4.3);
  m.lamp(-5.4, 21, -4.25, 0x609fff, 17, 5.1);
  m.lamp(-6, 19, 3.7, 0x749eff, 11, 3.3);
}

/** A half-woven sail has bellied in at the rent in the roof. The line
 * twists as it passes the rail, and you see the back of the hem. */
export function sail(m: Mason) {
  const gold = 0xff9134;
  const curve = (t: number): P => [-24 + 24 * t, 36.44 - 5.9 * t - 0.78 * Math.sin(Math.PI * t), 4 + 5.6 * t];
  tube(m, Array.from({ length: 37 }, (_, i) => curve(i / 36)), 0.16, night, { n: 8 });
  beam(m, [0, 30.5, 4], [0, 30.5, 10.12], 0.36, 0.35, night);
  beam(m, [0, 27.3, 4], [0, 30.5, 9.6], 0.3, 0.32, night);
  for (const [a, b, c] of [[0, 0.045, 0x533452], [0.045, 0.091, flax], [0.091, 0.14, 0xc14d24], [0.14, 0.92, gold], [0.92, 1, 0xed6b20]]) {
    const shape = (u: number, v: number): P => {
      const t = 0.05 + u * 0.9, [x, y, z] = curve(t), k = (1 - v) * (1 - a) + (1 - b) * v;
      const dip = 2.2 + 10.7 * (1 - t) ** 2 + 1.56 * Math.cos(2 * Math.PI * t);
      return [x + 2.5 * k * Math.sin(4 * t), y - k * dip + 0.29 * k * Math.sin(26 * t), z + Math.sin(k * 2.5) * (2.6 + 0.65 * Math.cos(38 * t)) + k * 0.4 * Math.sin(63 * t)];
    };
    drape(m, 54, b - a > 0.25 ? 12 : 3, shape, dye(c, 0.6), { wide: 22, high: 8 * (b - a) });
  }
  bars(m, -11, 28, 15.11, 5.25, 2, 0.72, 0xffb05a);
  stock(m, -27.9, 6, -14.86, 0, 7, 3, 1.66, 0xd98848);
  stock(m, 19.63, 0, 14.4, Math.PI, 3, 4, 1.12, 0x994a35);
  m.lamp(-13, 29.6, 10.7, 0xffb051, 13, 5.8);
  m.lamp(-4, 24, 0.3, 0x78afff, 24, 5.7);
}
