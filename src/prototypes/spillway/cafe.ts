import { randomSource, seed } from './course';
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { casting } from './casting';
import type { Solid } from './collision';

type Point = [number, number, number];
type Batch = ReturnType<ReturnType<typeof casting>['at']>['trim'];

// The furniture is modelled in metres around its own axes, so chairs
// can sit askew without separating the pivots, feet or back uprights.
export function cafe(
  forms: ReturnType<typeof casting>,
  solids: Solid[],
  X: (x: number) => number,
  y: number,
  d: number,
) {
  const random = randomSource(seed ^ Math.floor(d * 173));
  const { trim, wood, rock } = forms.at(d);
  const frame = 0x414641,
    ash = [0x926646, 0xb18b61, 0x946b49, 0xa57c57, 0xb38963];
  const axis = (x: number, v: number, h: number): Point => [X(x), y + h, -d - v];
  function turn(x: number, v: number, h: number, profile: number[][], c: number, segments = 48, batch = trim) {
    const shape = new T.LatheGeometry(
      profile.map(([r, a]) => new T.Vector2(r, a)),
      segments,
    );
    shape.translate(...axis(x, v, h));
    batch.add(shape, c, 2 * Math.PI * Math.max(...profile.map((p) => p[0])), 0.11);
  }
  function espresso(x: number, v: number, h: number) {
    const glaze = 0xe4e1cd;
    turn(
      x,
      v,
      h,
      [
        [0, 0],
        [0.04, 0],
        [0.07, 0.009],
        [0.072, 0.012],
        [0.071, 0.015],
        [0.045, 0.007],
        [0, 0.005],
      ],
      glaze,
    );
    turn(
      x,
      v,
      h + 0.006,
      [
        [0, 0],
        [0.023, 0],
        [0.024, 0.006],
        [0.033, 0.013],
        [0.041, 0.047],
        [0.042, 0.067],
        [0.038, 0.067],
        [0.036, 0.046],
        [0.025, 0.011],
        [0, 0.01],
      ],
      glaze,
    );
    // Bend from the outside of the cup at both ends, leaving the bowl clear.
    const loop = new T.TorusGeometry(0.018, 0.0034, 8, 28, Math.PI);
    loop.rotateZ(-Math.PI / 2);
    loop.rotateZ(-0.135);
    loop.translate(0.0385, 0, 0);
    loop.rotateY(random() * Math.PI * 2);
    loop.translate(...axis(x, v, h + 0.046));
    trim.add(loop, glaze, 0.11, 0.024);
    trim.pipe(axis(x, v, h + 0.05), axis(x, v, h + 0.053), 0.036, 0x4c2d1d, 40);
  }
  function chair(x: number, v: number, angle: number, index: number) {
    const ox = X(x),
      oz = -d - v;
    const sn = Math.sin(angle),
      cs = Math.cos(angle);
    const p = (u: number, h: number, z: number): Point => [ox + cs * u + sn * z, y + h, oz - sn * u + cs * z];
    function slat(z: number, h: number, w: number, r: number, t: number, rot: number, c: number, batch: Batch) {
      const g = new RoundedBoxGeometry(w, r, t, 1, Math.min(0.004, t * 0.23, r * 0.23));
      g.rotateX(rot);
      g.translate(0, h, z);
      g.rotateY(angle);
      g.translate(ox, y, oz);
      batch.add(g, c, w, Math.max(t, r));
    }
    function bar(u: number, a: number, b: number, z: number, h: number, w = 0.012, t = 0.024) {
      const length = Math.hypot(z - a, h - b);
      const g = new T.BoxGeometry(w, length, t);
      g.rotateX(Math.atan2(z - a, h - b));
      g.translate(u, (b + h) * 0.5, (a + z) * 0.5);
      g.rotateY(angle);
      g.translate(ox, y, oz);
      trim.add(g, frame, t, length);
    }
    const foot = 0.211;
    // Legs sit on opposite sides of each pivot. Rear uprights are a
    // continuation of the longer straps, with two rails below the slats.
    for (const s of [-1, 1]) {
      bar(0.173 * s, foot, 0.012, -0.156, 0.428);
      bar(0.189 * s, -foot, 0.012, 0.156, 0.428);
      bar(0.173 * s, -0.155, 0.405, -0.222, 0.843, 0.014, 0.019);
      bar(0.18 * s, -0.197, 0.427, 0.192, 0.427, 0.032, 0.016);
      for (const k of [-1, 1]) {
        const u = s * (k < 0 ? 0.189 : 0.173);
        trim.pipe(p(u, 0, k * foot), p(u, 0.023, k * foot), 0.016, 0x282925, 12);
      }
      trim.pipe(p(0.16 * s, 0.252, 0), p(0.204 * s, 0.252, 0), 0.014, 0x838177, 16);
    }
    for (const k of [-1, 1]) {
      const w = k < 0 ? 0.189 : 0.173;
      trim.pipe(p(-w, 0.103, k * 0.131), p(w, 0.103, k * 0.131), 0.008, frame, 12);
    }
    for (let j = -2; j <= 2; j++)
      slat(j * 0.077, 0.447, 0.436, 0.024, 0.069, 0, ash[(j + 2 + index) % 5], wood);
    for (const h of [0.69, 0.786]) {
      const z = -0.155 - 0.153 * (h - 0.405) + 0.019;
      slat(z, h, 0.432, 0.079, 0.022, -0.15, ash[(index + (h > 0.7 ? 1 : 0)) % 5], wood);
      for (const s of [-1, 1])
        trim.pipe(p(0.173 * s, h, z - 0.028), p(0.173 * s, h, z + 0.013), 0.0055, 0x908c7f, 12);
    }
    solids.push({ x: ox, d: d + v - 0.208, y: y + 0.46, width: 0.416, height: 0.46, depth: 0.416 });
    const back = p(0, 0.825, -0.19);
    solids.push({
      x: back[0],
      d: -back[2] - 0.04 - 0.2 * Math.abs(sn),
      y: back[1],
      width: 0.08 + Math.abs(cs) * 0.4,
      height: 0.365,
      depth: 0.08 + 0.4 * Math.abs(sn),
    });
  }
  for (const [i, v] of [8.82, 11.32, 14.28, 16.45].entries()) {
    const x = 33.75 + (random() - 0.5) * 0.21;
    const mid = (a: number, h: number, b: number): Point => axis(x + a, v + b, h);
    // Porous stone, a rolled edge and a chamfer beneath the lip.
    const slab = new T.LatheGeometry(
      [
        [0, 0.714],
        [0.384, 0.714],
        [0.405, 0.726],
        [0.409, 0.73],
        [0.409, 0.747],
        [0.406, 0.752],
        [0.4, 0.754],
        [0, 0.754],
      ].map(([r, h]) => new T.Vector2(r, h)),
      96,
    );
    // Keep aggregate at world scale across the top and bottom faces.
    const positions = slab.getAttribute('position'),
      uv = slab.getAttribute('uv');
    for (let k = 0; k < positions.count; k++) uv.setXY(k, positions.getX(k) + 0.5, positions.getZ(k) + 0.5);
    slab.translate(...mid(0, 0, 0));
    rock.add(slab, 0xcac3b0, 1, 1);
    for (const s of [-1, 1]) {
      for (const t of [-1, 1]) {
        const a = 0.138 * s,
          b = 0.138 * t;
        trim.pipe(mid(0.225 * s, 0.02, 0.225 * t), mid(a, 0.701, b), 0.016, frame, 16);
        trim.pipe(mid(0.225 * s, 0, 0.225 * t), mid(0.224 * s, 0.031, 0.224 * t), 0.019, 0x292e29, 16);
      }
      trim.box(...mid(0.138 * s, 0.714, 0), 0.038, 0.038, 0.34, frame);
      trim.box(...mid(0, 0.705, 0.138 * s), 0.242, 0.02, 0.022, frame);
    }
    solids.push({ x: X(x), d: d + v - 0.39, y: y + 0.754, width: 0.78, height: 0.754, depth: 0.78 });
    const sign = Math.sign(X(1) - X(0));
    chair(
      x - 0.71 - random() * 0.1,
      v + 0.28 * (random() - 0.5),
      (sign * Math.PI) / 2 + 0.58 * (random() - 0.5),
      i,
    );
    chair(
      x + 0.71 + random() * 0.18,
      v + 0.34 * (random() - 0.5),
      (-sign * Math.PI) / 2 + 0.7 * (random() - 0.5),
      i + 1,
    );
    if (i === 1 || random() > 0.62) {
      espresso(x + 0.13 + random() * 0.1, v + 0.24 * (random() - 0.5), 0.754);
      if (random() > 0.52) espresso(x - 0.195, v - 0.06, 0.754);
    }
  }
  // Serving stock, kept in loose groups along the two shelves and worktop.
  // Offset the lids and rolled rims from their containers by a few millimetres.
  const stock = (v: number) => (X(1) < X(0) ? 26.82 - v : v);
  for (const [level, start, count] of [
    [1.52, 10.43, 4],
    [1.52, 14.82, 3],
    [2.046, 11.94, 4],
    [0.966, 15.72, 3],
  ]) {
    for (let i = 0; i < count; i++) {
      const v = stock(start + i * 0.306),
        u = level < 1 ? 41.04 : 41.25;
      const h = 0.204 + random() * 0.121;
      turn(
        u,
        v,
        level,
        [
          [0, 0],
          [0.098, 0],
          [0.11, 0.014],
          [0.11, h - 0.026],
          [0.099, h - 0.011],
          [0.099, h],
          [0, h],
        ],
        [0x905539, 0x6f8477, 0xd1c0a1][Math.floor(random() * 3)],
        24,
      );
      turn(
        u,
        v,
        level + h - 0.013,
        [
          [0.1, 0],
          [0.105, 0.002],
          [0.105, 0.023],
          [0.094, 0.029],
          [0, 0.029],
        ],
        0xb2b0a3,
        24,
      );
    }
  }
  for (const [level, start] of [
    [1.52, 12.34],
    [2.046, 14.07],
    [0.966, 11.81],
  ]) {
    for (let i = 0; i < 3; i++) {
      const n = 2 + Math.floor(random() * 4);
      for (let j = 0; j < n; j++)
        turn(
          level < 1 ? 41.01 : 41.24,
          stock(start + 0.303 * i),
          level + 0.024 * j,
          [
            [0, 0],
            [0.071, 0],
            [0.077, 0.01],
            [0.117, 0.027],
            [0.117, 0.033],
            [0.073, 0.016],
            [0, 0.016],
          ],
          0xdad4be,
          20,
        );
    }
  }
  for (const start of [10.31, 14.16]) {
    const group = 1 + Math.floor(random() * 3);
    for (let i = 0; i < group; i++) espresso(37.74 + (random() - 0.5) * 0.09, stock(start + i * 0.206), 1.084);
  }
}
