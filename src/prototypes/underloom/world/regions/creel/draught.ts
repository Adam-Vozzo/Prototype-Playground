/** Details seen against the sky in the tall Creel rooms. */
import type { Mason, P } from '../../../areas/mason';
import { beam, deco, drape, tube } from '../../kits/common';
import { post } from './scaffold';
import { bars } from './broadcloth';

const wood = deco({ ...post, tint: 0x553339 });
const brass = deco({ tex: 'brass', tint: 0xffc273, glow: 0.54 });
const silk = (tint: number, glow = 0.43) => deco({ tex: 'cloth', tint, double: true, glow });
const pine = 0x137b76, cream = 0xffdea1;

/** The little fanlight fits over the net alone. Do not carry it across
 * the missing boards or in front of the seat on the other side. */
export function bow(m: Mason, y: number) {
  const at = (u: number, k: number, z: number): P =>
    [-7.12 - 3.52 * k * Math.cos(u), y + 0.65 + 4.56 * k * Math.sin(u), z];
  for (const k of [0.83, 1, 1.14]) {
    tube(m, Array.from({ length: 37 }, (_, j) => at(Math.PI * j / 36, k, 13.29)),
      k === 1 ? 0.16 : 0.071, k === 1 ? wood : brass, { n: 8 });
  }
  for (let j = 0; j < 22; j++) {
    const a = j * Math.PI / 22, b = (j + 1) * Math.PI / 22;
    for (const [r, R, c] of [[0.84, 1, j % 3 ? pine : cream], [1, 1.14, 0x493348]]) {
      m.quad(at(a, r, 13.36), at(a, R, 13.36), at(b, R, 13.36), at(b, r, 13.36), silk(c, 0.76));
    }
    beam(m, at(a, 0.81, 13.25), at(a, 1.18, 13.25), 0.11, 0.1, wood);
    m.bar(at(a, 0.92, 13.38), at(a, 0.92, 13.1), 0.075, brass, 8);
  }
  for (const [x, left] of [[-10.64, -11.38], [-3.6, -2.18]]) {
    // The post over the break hangs by an iron strap from the lintel.
    m.box(x, y - 0.24, 13.41, 0.24, 7.06, 0.22, wood);
    m.box(x, y + 6.41, 13.26, 0.19, 3.98, 0.21, wood);
    m.box(x, y + 6.28, 13.23, 0.33, 0.83, 0.18, brass);
    for (const h of [0.75, 4.7, 6.58]) m.box(x, y + h, 13.39, 0.38, 0.15, 0.32, brass);
    const a = Math.min(x, left), b = Math.max(x, left);
    for (let i = 0; i < 5; i++) {
      const k = (b - a) / 5;
      m.box(a + k * (i + 0.5), y + 0.13 * i, 13.51, k - 0.013, 6.66 - 0.13 * i, 0.12, wood);
    }
  }
  m.box(-6.9, y + 6.57, 13.44, 9.27, 0.24, 0.3, wood);
  for (const a of [0.38, 0.91, 1.57, 2.23, 2.76]) {
    const p = at(a, 1.08, 13.42);
    beam(m, p, [p[0], y + 6.64, p[2]], 0.15, 0.13, wood);
  }
  // A copper wind bell hangs in either spandrel. The two clappers
  // are blown towards the same side of the opening.
  for (const a of [0.49, 2.65]) {
    const p = at(a, 0.838, 13.29);
    const atBell = (t: number): P => [p[0] - 0.24 * t, p[1] - t, p[2] - 0.12 * t];
    m.bar(p, atBell(0.65), 0.026, wood, 6);
    m.bar(atBell(0.55), atBell(1.06), 0.096, brass, 12, 0.21);
    m.bar(atBell(1.02), atBell(1.16), 0.067, wood, 8);
  }
  m.lamp(-8.5, y + 2, 10.2, 0xffc575, 6, 3.3);
}

/** The cloth caught on the first pull lifts into the draught. Its other
 * end is wound on a spindle in the wall beside the climb. */
export function gale(m: Mason) {
  const points = (u: number, v: number): P => {
    const a = u - 0.5, lift = Math.sin(v * Math.PI), side = Math.sin(v * 2.9 * Math.PI);
    return [-8.94 - 4.19 * v + 2.45 * lift + 0.53 * side + a * 0.8 * (1 - v) + 0.19 * lift * Math.sin(23 * u + v * 9),
      2.18 + 7.62 * v - 2.04 * lift + 0.13 * lift * Math.cos(u * 11 + 10 * v),
      -9.73 + 12.15 * v + 2.68 * lift + a * v * (1.24 + 2.56 * lift) + 0.53 * side];
  };
  for (const [a, b, c] of [[0, 0.07, 0x243549], [0.07, 0.13, cream], [0.13, 0.91, 0x0ea690], [0.91, 0.98, cream], [0.98, 1, pine]]) {
    drape(m, 8, 36, (u, v) => points(a + u * (b - a), v), silk(c, 0.63), { wide: 3 * (b - a), high: 18 });
  }
  m.bar([-13.16, 9.8, 1.33], [-13.16, 9.8, 3.46], 0.26, brass, 12);
  for (const z of [1.39, 3.4]) m.box(-13.23, 9.23, z, 0.32, 0.88, 0.22, wood);
  bars(m, -1.35, 0, -9.04, 13, 5, 1.81, 0xffcf87);
  m.lamp(-6.81, 4.32, -4.3, 0x56efff, 10, 4);
  m.lamp(-10, 2, 3.1, 0xffbc66, 8, 4);
}

/** A proper pull, sunk into a moulded panel. */
export function pull(m: Mason, w: number, h: number) {
  for (const s of [-1, 1]) {
    m.box(0, h * 0.47 + s * (h * 0.39), 0.15, w - 0.37, 0.095, 0.09, wood);
    m.box(s * (w / 2 - 0.23), h * 0.08, 0.15, 0.09, h * 0.78, 0.09, wood);
    m.bar([s * 0.56, h * 0.55, 0.13], [s * 0.56, h * 0.55, 0.28], 0.18, brass, 8);
  }
  tube(m, [[-0.56, h * 0.55, 0.26], [-0.43, h * 0.36, 0.35], [0.43, h * 0.36, 0.35], [0.56, h * 0.55, 0.26]], 0.058, brass, { n: 6 });
}