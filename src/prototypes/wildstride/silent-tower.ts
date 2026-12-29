import * as T from 'three';
import { Batch, type Point } from './mesh';
import { rng } from './geography';

const iron = 0x37333d,
  timber = 0x4e2f29,
  wood = 0x89482e,
  gold = 0xfcc46a,
  brass = 0xb9792b;
const slate = [0x344248, 0x4f5050, 0x384046, 0x424956, 0x414449, 0x383441];
const { sin, cos, PI } = Math;

// The vale's landmark is a tapering stave frame. Everything below the
// overhang fits inside the tower's collision circle, including the feet.
export function silentTower(seed: number) {
  const roll = rng(seed),
    root = new T.Group();
  root.name = 'The silent tower';
  const frame = new Batch(true),
    bell = new Batch(true);
  function chain(b: Batch, points: Point[], r: number, colour: number) {
    for (let k = 1; k < points.length; k++) b.beam(points[k - 1], points[k], r, r, colour, 6);
  }
  const rot = (d: number, x: number, y: number, z: number): Point => [
    x * cos(d) + z * sin(d),
    y,
    z * cos(d) - x * sin(d),
  ];
  function roof(foot: number, r: number, top: number, R: number, rows: number, flare: number) {
    for (let i = 0; i < 4; i++) {
      const a = i * PI * 0.5;
      const edge = (s: number, u: number, lip = 0): Point => {
        const w = r + (R - r) * s;
        return rot(a, w * u, T.MathUtils.lerp(foot, top, s) + flare * u * u * (1 - s) ** 3 + lip, w);
      };
      // First course rests on a deep fascia. Individual cedar shingles
      // overlap in staggered rows with a different wear line on every edge.
      const point = (u: number, h: number) => edge(0, u, h);
      for (const t of [-1, 1]) {
        frame.quad(point(0, 0), point(t, 0), point(t, -0.24), point(0, -0.24), timber);
        frame.beam(point(0, -0.1), point(t, -0.1), 0.053, 0.053, brass);
      }
      frame.tri(point(0, -0.23), point(-1, -0.23), point(1, -0.23), timber);
      frame.quad(point(-1, 0), point(1, 0), edge(1, 1), edge(1, -1), iron);
      for (let row = 0; row < rows; row++) {
        const s = row / rows;
        const pieces = Math.round((r * (1 - s) + R * s) * 5);
        for (let j = 0; j < pieces; j++) {
          const u = (2 * j) / pieces - 1,
            v = (2 * (j + 1)) / pieces - 1;
          const tint = slate[Math.floor(roll() * 6)];
          const lo = s - 0.027 * roll(),
            h = 0.085 + 0.034 * roll();
          const k = edge(lo, u, h),
            l = edge(lo, v, h);
          frame.quad(k, l, edge(s + 1 / rows, v, 0.041), edge(s + 1 / rows, u, 0.041), tint);
          frame.quad(k, l, edge(lo, v, h - 0.048), edge(lo, u, h - 0.048), iron, 0.63);
        }
      }
      chain(frame, [edge(1, 1, 0.091), edge(0.3, 1, 0.107), edge(0, 1, 0.126)], 0.105, wood);
      // Recurved brass-capped finials at all four corners.
      const prow = rot(a, r + 0.39, foot + flare + 0.46, r + 0.39);
      frame.beam(edge(0, 1), prow, 0.173, 0.11, timber);
      frame.beam(prow, rot(a, r + 0.39, foot + flare + 0.82, r + 0.39), 0.133, 0.025, gold);
    }
  }
  frame.box(0, 6.27, 0, 3, 0.7, 3, timber);
  for (let i = 0; i < 4; i++) {
    const a = i * PI * 0.5,
      side = (x: number, y: number, z = 1.03) => rot(a, x, y, z);
    const x = sin(a) + cos(a),
      z = cos(a) - sin(a);
    for (let j = 0; j < 3; j++)
      frame.box(
        x,
        0.02 + j * 0.32,
        z,
        0.79 - 0.09 * j,
        0.39,
        0.8 - 0.1 * j,
        j === 1 ? 0x736563 : 0x484249,
        0.065 * roll(),
      );
    frame.beam([x, 0.59, z], [x * 0.88, 6, z * 0.88], 0.313, 0.208, timber, 8);

    for (const h of [0.86, 1.19, 3.87, 5.44]) {
      const w = 1 - h * 0.02;
      frame.box(w * x, h, w * z, 0.62 - h * 0.023, 0.158, 0.62 - h * 0.023, iron);
      frame.box(w * x, h + 0.107, w * z, 0.62 - h * 0.022, 0.05, 0.62 - h * 0.022, brass);
      frame.beam(side(w, h, w + 0.245), side(w, h, w + 0.335), 0.061, 0.037, gold);
    }
    frame.beam(side(1.43, 5.62, 0.876), side(-1.43, 5.62, 0.876), 0.218, 0.218, timber, 4);
    for (const d of [-1, 1]) {
      frame.beam(side(d * 0.941, 3.89, 0.93), side(d * 0.24, 5.64, 0.93), 0.142, 0.13, wood, 5);
      frame.beam(side(d * 0.941, 4.22, 0.931), side(d * 1.98, 5.98, 1.97), 0.11, 0.154, timber);
      chain(frame, [side(d * 0.675, 4.65, 1.06), side(d * 0.006, 5.52, 1.06)], 0.047, brass);
    }
    // Timber cheeks around the crown and two gilded knots on every face.
    for (let j = 0; j < 7; j++) {
      const w = (j - 3) * 0.334;
      frame.beam(side(w, 7.28, 1.14), side(w, 9.04, 1.14), 0.18, 0.147, j % 2 ? wood : timber, 5);
    }
    for (const d of [-1, 1]) {
      frame.beam(side(d * 1.19, 7.3, 1.21), side(d * 1.19, 9.1, 1.21), 0.16, 0.14, iron, 5);
      chain(frame, [side(0, 7.36, 1.335), side(d * 0.57, 8.08, 1.335), side(0, 8.86, 1.335)], 0.057, gold);
    }
    frame.tri(side(-0.23, 8.1, 1.335), side(0.23, 8.1, 1.335), side(0, 8.6, 1.335), gold);
    frame.tri(side(-0.23, 8.1, 1.335), side(0.23, 8.1, 1.335), side(0, 7.65, 1.335), brass);
  }
  roof(6, 2.27, 7.52, 1.14, 6, 0.39);
  roof(8.83, 1.86, 12.68, 0.23, 9, 0.42);
  frame.beam([0, 12.59, 0], [0, 13.42, 0], 0.31, 0.13, brass, 10);
  frame.beam([0, 13.38, 0], [0, 14.86, 0], 0.097, 0.042, timber);
  frame.rock(0, 14.86, 0, 0.146, 0.179, 0.146, gold);
  frame.beam([0, 5.65, -1.03], [0, 5.65, 1.03], 0.206, 0.206, wood, 8);
  // Bell profile is continuous through the waist. Separate bright lips
  // catch the sky even when looking up into the shaded chamber.
  const profile = [
    [0.23, 0],
    [0.37, -0.39],
    [0.57, -0.48],
    [0.64, -0.64],
    [0.69, -1.17],
    [0.8, -1.46],
    [1.03, -1.75],
    [1.015, -1.86],
    [0.93, -1.86],
    [0.56, -1.18],
  ];
  const ring = (j: number): Point[] =>
    Array.from({ length: 24 }, (_, k) => {
      const a = (k * PI) / 12;
      return [sin(a) * profile[j][0], profile[j][1], cos(a) * profile[j][0]];
    });
  for (let j = 1; j < profile.length; j++) bell.join(ring(j), ring(j - 1), j === 7 ? gold : j > 7 ? iron : brass);
  for (const [r, y] of [
    [0.69, -0.71],
    [0.775, -1.33],
    [0.932, -1.59],
    [1.06, -1.78],
  ])
    bell.beam([0, y, 0], [0, y + 0.067, 0], r, r, gold, 24);
  bell.beam([0, -2.08, 0], [0, -0.23, 0], 0.108, 0.125, iron, 10);
  bell.rock(0, -2.05, 0, 0.2, 0.22, 0.2, iron);
  chain(
    bell,
    [
      [0, -2.05, 0],
      [0.12, -2.61, 0.19],
      [0.13, -3.4, 0.29],
    ],
    0.052,
    0xd0a260,
  );
  for (let i = 0; i < 7; i++)
    bell.beam(
      [0.13, -3.36, 0.29],
      [0.13 + 0.099 * sin(i), -3.48 - roll() * 0.26, 0.29 + 0.09 * cos(i)],
      0.021,
      0.013,
      0xf6d594,
    );
  const bronze = bell.finish();
  bronze.position.y = 5.63;
  root.add(frame.finish(), bronze);

  const flag = new Batch();
  for (let i = 0; i < 12; i++) {
    const u = i / 12,
      h = u < 0.84 ? 1 : (1 - u) * 6;
    const x = u * 3,
      X = x + 0.25;
    flag.quad(
      [x, 0.08, 0],
      [x, -0.69 * h, 0],
      [X, -0.62 * h, 0],
      [X, 0.08, 0],
      i === 2 || i === 4 ? gold : 0x197197,
    );
    flag.quad([x, 0.09, 0], [X, 0.09, 0], [X, 0.02, 0], [x, 0.02, 0], gold);
  }
  const vane = flag.finish();
  vane.position.y = 14.55;
  root.add(vane);
  const attr = vane.geometry.attributes.position,
    origin = attr.clone();
  function update(time: number, struck: number, _night: number, reduced: boolean) {
    bronze.rotation.x = struck && !reduced ? 0.39 * sin(time * 2.1) : 0;
    for (let k = 0; k < attr.count; k++) {
      const u = origin.getX(k);
      attr.setZ(k, 0.17 * u * sin(3.8 * u - time * 3.34));
      attr.setY(k, origin.getY(k) + u * (0.061 * sin(2.1 * u - time * 2.86) - 0.155));
    }
    attr.needsUpdate = true;
  }
  return { root, update };
}
