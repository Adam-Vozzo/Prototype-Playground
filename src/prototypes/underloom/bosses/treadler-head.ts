/** The face at the end of the climb. The water has worn the hollows deeper than the eyes.
 * Chin just below zero, looking along +Z. Her hand rides on the same nod as her mouth. */
import * as T from 'three';
import type { Coat, P } from '../areas/mason';
import { bell, egg, hoop, mixed, sheet, strand, tau, v3, type Clay, type Slow } from './clay';

const chalk = { tex: 'plain', solid: false, glow: 0.24, tint: 0xaeb4ae } as const satisfies Coat,
  bone = 0xcbc8b8,
  shade = 0x56676b;
function face(a: number, e: number) {
  const x = Math.sin(a),
    z = Math.cos(a),
    y = Math.sin(e),
    r = Math.cos(e),
    u = Math.abs(a),
    relief =
      0.14 * bell(u - 0.43, 0.39) * bell(y - 0.24, 0.1) -
      0.2 * bell(u - 0.48, 0.26) * bell(y - 0.065, 0.14) +
      0.165 * bell(u - 0.71, 0.27) * bell(y + 0.13, 0.115) -
      0.24 * bell(u - 0.82, 0.31) * bell(y + 0.37, 0.2) +
      0.18 * bell(u, 0.12) * bell(y - 0.04, 0.29) +
      0.13 * bell(u, 0.35) * bell(y + 0.46, 0.16) +
      0.34 * bell(u, 0.6) * bell(y + 0.81, 0.19);
  return v3(1.34 * x * r * (1 + 0.31 * Math.min(0, y) + relief), 1.38 + y * 1.93, 1.32 * z * r * (1 + relief) + 0.33 * Math.max(0, -y));
}

export function* mask(c: Clay): Slow {
  yield* sheet(c, 72, 46, chalk, (u, v) => face((u - 0.5) * tau, (v - 0.5) * Math.PI), {
    tint: (u, v) => {
      const a = Math.abs(u - 0.5) * tau,
        e = (v - 0.5) * Math.PI;
      return mixed(bone, shade, 0.2 + 0.54 * bell(a - 0.48, 0.32) * bell(e - 0.07, 0.18) + 0.56 * bell(a - 0.82, 0.32) * bell(e + 0.41, 0.24));
    },
  });
  const line = (ps: P[], r: number, color: number) =>
    strand(
      c,
      ps.map((p) => v3(...p)),
      (t) => r * Math.sin(0.02 + t * 3.1) ** 0.45,
      { ...chalk, tint: color },
      { n: 8, bits: 12, out: () => v3(0, 0, 1) },
    );
  yield* line(
    [
      [0, 1.96, 1.34],
      [0, 1.54, 1.48],
      [0, 0.96, 1.77],
      [0, 0.81, 1.59],
    ],
    0.16,
    bone,
  );
  for (const s of [-1, 1]) {
    yield* egg(c, [s * 0.17, 0.93, 1.5], [0.14, 0.105, 0.17], chalk, { n: 12 });
    const x = 0.56 * s;
    yield* egg(c, [x, 1.51, 1.08], [0.286, 0.158, 0.181], { ...chalk, tint: 0xcaddd9 }, { n: 16 });
    yield* line(
      [
        [x - 0.32 * s, 1.49, 1.24],
        [x - 0.12 * s, 1.56, 1.27],
        [x + 0.16 * s, 1.59, 1.2],
        [x + 0.33 * s, 1.52, 0.96],
      ],
      0.085,
      0x808982,
    );
    yield* line(
      [
        [x - 0.3 * s, 1.43, 1.23],
        [x, 1.38, 1.22],
        [x + 0.28 * s, 1.46, 1.04],
      ],
      0.056,
      shade,
    );
    yield* line(
      [
        [s * 0.13, 1.76, 1.39],
        [s * 0.47, 1.9, 1.36],
        [s * 0.88, 1.9, 1.04],
        [s * 1.1, 1.82, 0.77],
      ],
      0.103,
      bone,
    );
    for (let j = 0; j < 3; j++) {
      const h = 0.23 + j * 0.036;
      yield* strand(
        c,
        [0.28, 0.52, 0.83, 1.05].map((a) => face(a * s, -h + 0.16 * Math.sin(a * 3.3 + 0.62 * j)).add(v3(0.012 * s, 0, 0.015))),
        (t) => 0.012 * Math.sin(t * Math.PI),
        { ...chalk, tint: 0x939083 },
        { n: 4, bits: 9, out: () => v3(0, 0, 1) },
      );
    }
    yield* egg(c, [x - 0.03 * s, 1.482, 1.255], [0.069, 0.036, 0.018], { ...chalk, tint: 0x739190 }, { n: 10 });
    yield* egg(c, [s * 1.32, 1.41, -0.08], [0.21, 0.51, 0.31], { ...chalk, tint: shade }, { n: 16 });
    yield* line(
      [
        [s * 1.29, 1.25, 0.12],
        [s * 1.51, 1.77, 0.12],
        [s * 1.53, 1.91, -0.37],
        [s * 1.46, 1.22, -0.24],
        [s * 1.32, 1, -0.03],
      ],
      0.103,
      bone,
    );
  }
  for (let j = 0; j < 4; j++) {
    const h = 0.38 + j * 0.057;
    yield* strand(
      c,
      [-0.69, -0.41, -0.2, 0.2, 0.41, 0.69].map((a) => face(a, h + 0.07 * a * a + 0.019 * Math.cos(a * 7 + j)).add(v3(0, 0, 0.016))),
      (t) => 0.011 * Math.sin(t * Math.PI),
      { ...chalk, tint: 0x999b8e },
      { n: 4, bits: 16, out: () => v3(0, 0, 1) },
    );
  }
  yield* line(
    [
      [-0.5, 0.4, 1.21],
      [0, 0.46, 1.48],
      [0.51, 0.37, 1.21],
    ],
    0.063,
    shade,
  );
}

export function* hush(c: Clay): Slow {
  yield* egg(c, [-0.75, 0.27, 1.34], [0.71, 0.53, 0.34], chalk, { n: 18 });
  for (let i = 0; i < 4; i++) {
    const y = 0.72 - i * 0.23,
      reach = [0.58, 0.81, 0.74, 0.52][i];
    yield* strand(
      c,
      [v3(-0.78, y - 0.07, 1.49), v3(-0.27, y, 1.71 - i * 0.08), v3(0.25, y + 0.01, 1.66 - i * 0.09), v3(reach, y - 0.12, 1.32 - i * 0.08)],
      (t) => (0.14 - 0.028 * t + 0.019 * bell(t - 0.49, 0.105) + 0.014 * bell(t - 0.73, 0.09)) * Math.sqrt(1 - t ** 13),
      chalk,
      { n: 8, bits: 14, out: () => v3(0, 1, 0) },
    );
  }
  yield* hoop(c, v3(-0.17, 0.25, 1.56), v3(1, 0, 0), 0.158, 0.043, { ...chalk, tint: 0xdca754 });
  yield* strand(c, [v3(-0.88, -0.06, 1.41), v3(-0.42, -0.29, 1.17), v3(0.1, -0.16, 1.14)], (t) => 0.18 * (1 - t ** 5), chalk, { n: 8, out: () => v3(0, 0, 1) });
}
/** Finer roots combed back round the ears. The long weed beyond them rides the current. */
export function* crown(c: Clay): Slow {
  const hair = { tex: 'silk', solid: false, glow: 0.23 } as const,
    lock = (a: number, t: number) => {
      const e = 0.73 - 0.39 * bell(Math.abs(a) - 1.33, 0.42) - 1.53 * T.MathUtils.smoothstep(Math.abs(a), 1.49, 2.5),
        d = e + t * (Math.PI / 2 - e),
        point = face(a, d);
      point.y -= 1.38;
      point.multiplyScalar(0.99 + 0.15 * T.MathUtils.smoothstep(t, 0, 0.23) + 0.022 * Math.cos(19 * a + t * 5));
      point.y += 1.38;
      point.z -= 0.48 * t * t;
      return point;
    };
  yield* sheet(c, 80, 15, hair, (u, v) => lock(tau * (u - 0.5), v), {
    uv: [8, 1.3],
    tint: (u, v) => mixed(0x214e53, 0x99bba9, 0.15 + 0.42 * Math.sin(u * tau * 24 + v * 3) ** 2 + 0.36 * (1 - v)),
  });
  for (let i = 0; i < 39; i++) {
    const a = (i / 39 - 0.5) * tau;
    yield* strand(
      c,
      [lock(a, 0), lock(a + 0.04, 0.19), lock(a, 0.37), lock(a - 0.07, 0.63), lock(a - 0.15, 0.86), v3(-0.39, 2.1, -0.82)],
      (t) => (0.134 + 0.056 * Math.sin(i * 1.47)) * Math.sin(Math.PI * t) ** 0.58,
      hair,
      {
        n: 6,
        bits: 12,
        flat: 0.56,
        out: () => v3(Math.sin(a), 0.5, Math.cos(a)),
        tint: (t) => mixed(0x3b6b67, 0xd6dabf, 0.33 + 0.35 * Math.sin(i * 4) + 0.26 * (1 - t)),
        uv: [0.7, 2.7],
      },
    );
  }
  // Kept like the lamps under the glass roofs of the street.
  const brass = { ...chalk, tint: 0xbd934b };
  yield* hoop(c, v3(1.51, 1.04, 0.07), v3(1, 0, 0.36), 0.18, 0.045, brass);
  for (const y of [0.31, 0.96]) yield* hoop(c, v3(1.56, y, 0.11), v3(0, 1, 0), 0.215, 0.049, brass);
  for (let i = 0; i < 5; i++) {
    const a = (i * tau) / 5;
    yield* strand(
      c,
      [0.31, 0.65, 0.96].map((y) => v3(1.56 + Math.sin(a) * (y === 0.65 ? 0.32 : 0.21), y, 0.11 + Math.cos(a) * (y === 0.65 ? 0.32 : 0.21))),
      0.022,
      brass,
      { n: 5, bits: 8, out: () => v3(0, 0, 1) },
    );
  }
  yield* egg(c, [1.56, 0.23, 0.11], [0.105, 0.12, 0.105], brass, { n: 12 });
}
export function* glow(c: Clay): Slow {
  yield* egg(c, [1.56, 0.65, 0.11], [0.307, 0.41, 0.299], { ...chalk, tint: 0xffe5a1, glow: 1.14 }, { n: 18 });
}
