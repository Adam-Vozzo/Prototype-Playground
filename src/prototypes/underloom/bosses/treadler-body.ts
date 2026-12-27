import * as T from 'three';
import { recipe, sheet as paint, weather } from '../look/paint';
import type { Coat, Mason, P } from '../areas/mason';
import { bell, type Clay, egg, hoop, turned, mixed, type Slow, sheet, strand, tau, v3 } from './clay';

export const PINK = 0xff5379,
  LAP = 6.8,
  STEPS = [
    [2.35, 9.34, -1.52],
    [1.64, 10.84, -2.55],
    [0.24, 11.98, -2.64],
  ] as const,
  EAR = 11.76;
const { lerp, smoothstep } = T.MathUtils,
  pearl = { tex: 'plain', cell: 99, solid: false, glow: 0.17, tint: 0x658888 } as const satisfies Coat;
// A row of overlapping mica scales, like the ends of the slates on the drowned houses.
// One repeat is a metre and a half. The next row begins half a scale along.
recipe('nacre', () =>
  paint(96, 96, (ink, rand) => {
    ink.fillStyle = '#5e807f';
    ink.fillRect(0, 0, 96, 96);
    for (let y = -16; y < 108; y += 8)
      for (let i = -1; i <= 8; i++) {
        const x = i * 12 + (y % 16 === 0 ? 0 : 6);
        ink.fillStyle = '#53726f';
        ink.beginPath();
        ink.ellipse(x, y, 6.7, 8.7, 0, 0, tau);
        ink.fill();
        ink.fillStyle = ['#a3b9b2', '#afc1bc', '#adc1c3', '#bed2c3', '#9ab4ba'][Math.floor(rand() * 5)];
        ink.beginPath();
        ink.ellipse(x, y + 0.55, 6.1, 7.89, 0, 0, tau);
        ink.fill();
        ink.strokeStyle = '#d8e8d6';
        ink.beginPath();
        ink.ellipse(x, y + 0.5, 5.9, 7.64, 0, Math.PI * 1.14, Math.PI * 1.81);
        ink.stroke();
        ink.fillStyle = '#f4eedb';
        ink.fillRect(x + 2, y - 6, rand() < 0.22 ? 3 : 1, 1);
      }
  }),
);
// One length from shoulder to wrist. The last scales break into freckles,
// leaving thin blue vessels visible through the skin. Negative V runs back
// from the bare wrist end of the same sheet for the palm and fingers.
const tide = { ...pearl, tex: 'tide-skin', glow: 0.1 } as const;
recipe('tide-skin', () =>
  paint(112, 384, (ink, rand) => {
    ink.fillStyle = '#e1dfd1';
    ink.fillRect(0, 0, 112, 384);
    for (let i = 0; i < 16; i++) {
      const x = rand() * 112,
        y = rand() * 313;
      ink.strokeStyle = '#46767843';
      ink.beginPath();
      ink.moveTo(x, y);
      ink.bezierCurveTo(x + 3, y + 23, x - 11, y + 28, x - 7, y + 63);
      ink.moveTo(x - 5, y + 31);
      ink.lineTo(x + 5, y + 48);
      ink.stroke();
    }
    for (let i = 0; i < 430; i++) {
      const x = rand() * 112,
        y = rand() * 384,
        r = rand() ** 4 * 2.2 + 0.4;
      ink.fillStyle = i % 3 ? '#75433063' : '#fffaeaa0';
      ink.beginPath();
      ink.arc(x, y, r, 0, tau);
      ink.fill();
    }
    for (let y = 392; y > 96; y -= 8) {
      for (let j = 0; j < 8; j++) {
        const x = j * 14 + (y % 16 ? 7 : 0),
          deep = smoothstep(y + 33 * Math.sin((x * tau) / 112), 112, 292);
        if (rand() > deep) continue;
        for (const dx of x === 0 ? [0, 112] : [x]) {
          ink.fillStyle = '#5b7a7b';
          ink.beginPath();
          ink.ellipse(dx, y, 7.5, 9, 0, 0, tau);
          ink.fill();
          ink.fillStyle = j % 3 ? '#abc5bf' : '#c2cebd';
          ink.beginPath();
          ink.ellipse(dx, y + 0.5, 6.9, 8.3, 0, 0, tau);
          ink.fill();
          ink.fillStyle = '#fff6d4';
          ink.fillRect(dx + 1, y - 7, 3, 1);
        }
      }
    }
    weather(ink, 42, 43);
  }),
);
const spine = [
  [1.9, 1.02, 6.34, 0, 0],
  [1.65, 1.04, 4.72, 0.94, 0.83],
  [2.67, 1.05, 1.07, 1.13, 1.02],
  [4.94, 1.18, -2.73, 1.27, 1.17],
  [8.72, 1.6, -5.1, 1.45, 1.32],
  [13.46, 1.25, -4.33, 1.56, 1.16],
  [16.5, 1.15, 0.57, 1.67, 1.15],
  [16.58, 1.18, 6.64, 1.69, 1.17],
  [13.52, 1.45, 10.57, 1.8, 1.35],
  [9.52, 3.34, 11.43, 1.64, 1.46],
  [5.98, 4.95, 9.14, 1.65, 1.57],
  [5.7, 6.87, 4.34, 1.8, 1.71],
  [7.46, 7.44, -0.7, 2.17, 2.01],
  [5.77, 6.91, -3.24, 2.38, 2.09],
  [2.42, 6.05, -2, 2.46, 2.08],
  [-0.59, 5.98, 0.47, 2.66, 2.16],
  [-3.42, 6.14, 0.14, 2.71, 2.5],
  [-4.17, 6.9, -2.91, 2.11, 1.92],
  [-4.11, 7.36, -4.13, 0, 0],
];
const curve = new T.CatmullRomCurve3(spine.map(([x, y, z]) => v3(x, y, z)));
export const frame = (u: number) => {
  const i = Math.min(spine.length - 2, Math.floor(u)),
    t = u / (spine.length - 1),
    origin = curve.getPoint(t),
    ahead = curve.getTangent(t),
    side = v3(0, 1, 0).cross(ahead).normalize(),
    up = ahead.clone().cross(side),
    r = lerp(spine[i][3], spine[i + 1][3], u - i),
    h = lerp(spine[i][4], spine[i + 1][4], u - i);
  return { origin, ahead, side, up, r, h };
};
export function back(m: Mason, start: number, end: number) {
  const n = 24,
    row = (k: number) => {
      const { origin, side, up, r, h } = frame(k);
      return Array.from({ length: n }, (_, i) => {
        const x = -Math.sin((i * tau) / n),
          cos = Math.cos((i * tau) / n),
          y = cos > 0 ? 1 - (1 - cos) ** 1.65 : cos;
        return {
          dye: mixed(mixed(0x164453, 0x498f8a, smoothstep(Math.abs(x), 0.13, 0.94)), 0xe4d8af, smoothstep(-cos + 0.14 * Math.sin(k * 4 + i), 0.08, 0.71)),
          p: origin
            .clone()
            .addScaledVector(side, x * r)
            .addScaledVector(up, y * h)
            .toArray() as P,
          n: side
            .clone()
            .multiplyScalar(x * h)
            .addScaledVector(up, y * r)
            .normalize()
            .toArray() as P,
        };
      });
    };
  let a = row(start);
  for (let i = start * 6 + 1; i <= end * 6; i++) {
    const b = row(i / 6);
    for (let j = 0; j < n; j++) {
      const k = (j + 1) % n;
      const width = start < 4 ? 5 : start < 10 ? 7 : 9,
        u = (j * width) / n,
        u1 = ((j + 1) * width) / n;
      const v = (i - 1) * 0.45;
      m.quad(
        a[j].p,
        a[k].p,
        b[k].p,
        b[j].p,
        { ...pearl, tex: 'nacre', solid: 'cloth' },
        [
          [u, v],
          [u1, v],
          [u1, v + 0.45],
          [u, v + 0.45],
        ],
        { nor: [a[j].n, a[k].n, b[k].n, b[j].n], tint: [a[j].dye, a[k].dye, b[k].dye, b[j].dye] },
      );
    }
    a = b;
  }
}
/** The bright selvedge is continuous. Where it clears the bent arm of the chair it
 * folds over the wrist and runs out on the shoulder. */
const RISE = [0.38, 3.48, 7.55, 10.7, 13.98];
export function* fin(c: Clay, step: number): Slow {
  const upper = step >= 4,
    k = step - 4;
  const ridge = (u: number, v: number) => {
    if (upper) {
      const t = (k + u) / 3,
        line = arm.getPoint(t);
      return line.addScaledVector(v3(0.32, 0.83, 0.18), v - 0.69);
    }
    const t = lerp(RISE[step], RISE[step + 1], u),
      { origin, side, up, r, h, ahead } = frame(t),
      q = lerp(-0.63 + 0.1 * Math.sin(t * 0.92), -0.16, smoothstep(t, 12, 13.98)),
      w = v * (0.62 + 0.24 * Math.sin(t * 1.44) + 0.13 * Math.cos(t * 2.8) + 0.052 * Math.cos(t * 34));
    return origin
      .addScaledVector(side, r * q - 0.2 * w)
      .addScaledVector(up, h * Math.sqrt(1 - q * q) - 0.06 + w)
      .addScaledVector(ahead, -w * 0.53);
  };
  const n = upper ? 18 : 72;
  for (const flip of [false, true]) yield* sheet(c, n, 5, pearl, (u, v) => ridge(flip ? 1 - u : u, v), { tint: (_u, v) => mixed(0x245e68, PINK, smoothstep(v, 0.26, 0.98)) });
  yield* strand(
    c,
    Array.from({ length: n + 1 }, (_, i) => ridge(i / n, 1)),
    0.085,
    { ...pearl, tint: PINK, glow: 0.7 },
    { bits: n, n: 5, out: () => v3(0, 1, 0) },
  );
}
const arm = new T.CatmullRomCurve3([
  v3(2.47, 8.23, -1.35),
  v3(3.21, 8.94, -1.69),
  v3(3.08, 9.58, -2.13),
  v3(2.49, 10.17, -2.76),
  v3(2.05, 10.82, -2.95),
  v3(1.39, 11.56, -3.24),
  v3(0.58, 11.77, -3.08),
]);
export function* drape(c: Clay): Slow {
  const line = (pts: P[], r: number | ((t: number) => number), flat = 1, out = v3(0, 0, 1), wraps = 4) =>
    strand(
      c,
      pts.map((p) => v3(...p)),
      r,
      tide,
      { flat, n: 18, bits: 32, uv: [wraps, 1], out: () => out, tint: (t, u) => mixed(0x306374, 0xb5bfab, 0.18 + 0.58 * t + 0.09 * Math.cos(tau * u * 5)) },
    );
  yield* line(
    [
      [-4.12, 5.76, -2.4],
      [-4.13, 7.29, -3.3],
      [-3.62, 8.88, -3.65],
      [-3.16, 10.69, -3.28],
      [-2.1, 11.81, -2.4],
      [-1.22, 12.58, -1.15],
    ],
    (t) => 2.29 - 1.14 * t + 0.65 * Math.exp(-(((t - 0.6) * 7) ** 2)) - 0.53 * smoothstep(t, 0.61, 0.82) + 0.076 * bell(t - 0.85, 0.1) * Math.cos(tau * t * 12),
    0.77,
    v3(0, 0, 1),
    5,
  );
  yield* line(
    [
      [-3.14, 10.97, -3.47],
      [-1.28, 11.39, -2.77],
      [0.38, 10.91, -2.93],
      [1.89, 9.52, -2.87],
      [2.64, 8.56, -1.7],
      [2.75, 8.11, -0.81],
    ],
    (t) => 1.18 - 0.73 * t + 0.14 * Math.cos(7 * t) + 0.069 * bell(t - 0.63, 0.09) * Math.cos(tau * t * 11),
    1,
    v3(0, 1, 0),
    3,
  );
  // The loose fold under the listening arm runs right out on to her lap.
  yield* line(
    [
      [-1.93, 10.77, -2.84],
      [-0.17, 11, -2.6],
      [1.05, 10.15, -2.51],
      [1.68, 9.08, -2.07],
      [2.14, 7.48, -1.41],
    ],
    (t) => 1.36 - 0.39 * t,
    0.91,
    v3(0, 0, 1),
  );
  // The soft web from elbow to side catches a slip off the shoulder.
  yield* line(
    [
      [-1.75, 8.08, -2.02],
      [-0.85, 8.32, -1.47],
      [0.08, 8.36, -1.02],
      [1.04, 8.25, -1],
      [2.16, 8.15, -1.29],
    ],
    (t) => 1.43 - 0.36 * t,
    0.77,
    v3(0, 0, 1),
  );
  // Thumb towards her body, long fingers resting over the fall of the hip.
  const palm = { ...tide, tint: 0xb9c5b1 };
  yield* egg(c, [2.76, 8.26, -0.52], [0.81, 0.39, 0.85], palm, { n: 18, uv: [2, -0.28] });
  for (let i = 0; i < 4; i++) {
    const x = 2.22 + 0.37 * i,
      z = [1.42, 1.49, 1.17, 0.76][i],
      y = 7.98 - 0.18 * i,
      tip = x + 0.14 * (i - 1);
    yield* strand(
      c,
      [v3(x, 8.35, -0.61), v3(x, 8.38 - 0.036 * i, 0.07), v3(lerp(x, tip, 0.6), 8.24 - 0.112 * i, 0.66 * z), v3(tip, y, z), v3(tip - 0.02, y - 0.24, z + 0.04)],
      (t) => (0.204 - 0.078 * t + 0.029 * bell(t - 0.52, 0.09)) * (1 - t ** 15),
      palm,
      { n: 10, bits: 16, uv: [1, -0.32] },
    );
  }
  yield* strand(c, [v3(2.48, 8.25, -0.8), v3(2.09, 8.3, -0.44), v3(1.68, 8.31, 0.05), v3(1.53, 8.09, 0.49)], (t) => (0.31 - t * 0.15) * (1 - t ** 9), palm, {
    n: 12,
    bits: 14,
    uv: [1, -0.29],
  });
}

export function* reachFrom(c: Clay, upper: boolean): Slow {
  const length = upper ? 3.74 : 4.04;
  yield* strand(
    c,
    [v3(0, 0, -0.16), v3(0, 0.11, length * 0.37), v3(0, 0.075, length * 0.7), v3(0, 0, length + 0.06)],
    (t) => (upper ? 0.8 - 0.31 * t : 0.37 + 0.17 * bell(t - 0.24, 0.33) - 0.05 * t),
    tide,
    { bits: 16, n: 16, uv: [2, upper ? 1 : -0.48], tint: (t, u) => mixed(0x486b70, 0xb9b69f, 0.19 + Math.sin(u * tau * 6) * 0.074 + 0.62 * (upper ? 0.46 * t : 0.46 + 0.54 * t)) },
  );
  if (!upper) for (const z of [3.12, 3.29, 3.51]) yield* hoop(c, v3(0, 0.05, z), v3(0, 0, 1), 0.39, 0.056, { ...pearl, tint: z === 3.29 ? 0xd6aa5d : 0x426060 });
  if (upper) yield* egg(c, [0, 0, length], [0.52, 0.55, 0.51], { ...tide, tint: 0x91a69b }, { n: 16, uv: [2, -0.36] });
}
export function* mane(c: Clay): Slow {
  const line = (pts: P[], r: number | ((t: number) => number), flat = 1, out = v3(0, 0, 1)) =>
    strand(
      c,
      pts.map((p) => v3(...p)),
      r,
      pearl,
      { flat, n: 10, bits: 20, out: () => out },
    );
  for (let i = 0; i < 6; i++) {
    const h = i * 0.36;
    yield* line(
      [
        [-4.84, 8.62 + h, -3.15],
        [-4.28, 8.48 + h, -2.42],
        [-3.38, 8.41 + h, -2.17 + 0.13 * h],
        [-2.21, 8.86 + h, -2.71 + 0.21 * h],
      ],
      (t) => 0.146 * Math.sin(Math.PI * t) ** 0.53,
    );
  }
  for (let i = 0; i < 9; i++) {
    const t = i / 8;
    yield* line(
      [
        [-2.76, 11.73, -2.12],
        [-2.52 - 1.7 * t, 10.94, -1.84],
        [-2.34 - 2.42 * t, 9.98 - 0.51 * t, -1.59],
        [-3.32 - 2.25 * t, 8.37 + 1.42 * t, -1.32],
      ],
      (u) => 0.42 * Math.sin(Math.PI * u) ** 0.67,
      0.5,
    );
  }
  for (let j = 0; j < 8; j++) {
    const f = j / 7;
    yield* line(
      [
        [-3.55, 10.88, -3.4],
        [-4.9 - 0.7 * f, 10.25 - 0.75 * f, -3.6],
        [-5.6 - 1.77 * f, 9.56 - 1.4 * f, -3.43],
        [-6.19 - 2.57 * f, 8.92 - 3.65 * f, -2.7 + f],
      ],
      (t) => (0.5 - 0.25 * f) * Math.sin(Math.PI * t) ** 0.58,
      0.39,
    );
  }
  for (let j = 0; j < 10; j++) {
    const f = j / 9;
    yield* line(
      [
        [-3.55, 6, 1.08],
        [-4.63 - 0.71 * f, 5.7 - 0.52 * f, 2.38],
        [-5.4 - 1.18 * f, 5.52 - 2.8 * f, 3.21],
        [-5.48 - 1.9 * f, 5.72 - 4.68 * f, 3.75 + f],
      ],
      (t) => (0.47 - 0.11 * f) * Math.sin(Math.PI * t) ** 0.65,
      0.41,
    );
  }
}
/** Locks as long as the chair, some fine, some thick enough to have things growing on them. */
export function* tresses(c: Clay): Slow {
  const wool = { tex: 'silk', solid: false, glow: 0.42 } as const;
  let id = 0;
  const line = (pts: P[], r: number | ((t: number) => number), flat = 1) => {
    const i = ++id;
    return strand(
      c,
      pts.map((p) => v3(...p)),
      r,
      wool,
      {
        flat,
        n: 9,
        bits: 24,
        uv: [2, 10],
        out: () => v3(0, 0, 1),
        tint: (t, u) => mixed(0x244e52, 0xd9dfbf, 0.42 + 0.3 * Math.sin(i * 2.48) + 0.14 * Math.cos(u * 3 * tau) + 0.21 * t),
      },
    );
  };
  for (let i = 0; i < 25; i++) {
    const u = i / 24,
      s = Math.sin(i * 3.72),
      q = Math.cos(i * 1.35);
    yield* line(
      [
        [-1.26 + s * 0.16, 13.12 + 0.14 * q, -0.45 - 0.26 * u],
        [-1.76 + 0.58 * s, 14.19 + u * 0.64, -1.31 - u * 1.44],
        [-3.71 + 0.8 * s, 14.89 + 1.17 * u, -2.85 - u * 2.14],
        [-5.74 + s * 0.82, 14.75 + u * 2.4 + q * 0.49, -2.69 - u * 3.1],
        [-7.17 + s, 15.26 + u * 2.67 + s, -1.5 - u * 3.15],
        [-7.64 + s * 1.55, 16.73 + u * 3.4 + q, -1.4 - u * 2.46],
        [-10.84 + s * 2.59, 18.84 + u * 4.19 + q * 2.46, -2.4 - u * 3.5],
      ],
      (t) => (0.45 + 0.23 * s) * (1 - t) ** 0.65 * smoothstep(t, 0, 0.14),
      0.7,
    );
  }
  for (let i = 0; i < 11; i++) {
    const f = i / 10;
    yield* line(
      [
        [-1.77, 13.86, -1.1],
        [-2.4 + 1.79 * f, 14.76, -2.1],
        [-2.41 + 1.86 * f, 15.38, -3],
        [-1.7 + 2.24 * f, 15.42 + 1.32 * f, -3.92],
        [-0.86 + 3.22 * f, 15 + 0.75 * f, -4.28],
        [-0.53 + 4 * f, 14.21 + 1.21 * f, -3.6],
      ],
      (t) => 0.14 * Math.sin(t * Math.PI) ** 0.6,
      0.48,
    );
  }
  for (let i = 0; i < 6; i++) {
    const u = i / 5;
    yield* line(
      [
        [-1.69, 13.83, -1.2],
        [-2.18 - 0.3 * u, 13.37, -0.32],
        [-2.66 - 0.49 * u, 12.17, 0.11],
        [-3.75 - u, 11.67 + u, 0.24],
        [-5.28 - u * 1.2, 11.55 + u * 1.7, 0.22],
        [-6.71 - u, 12.42 + u * 1.7, -0.45],
      ],
      (t) => (0.18 + 0.12 * u) * (1 - t) ** 0.7 * smoothstep(t, 0, 0.13),
    );
  }
}
/** No stiff spines. She has worn two scalloped fans ragged on the iron. */
export function* fluke(c: Clay): Slow {
  yield* strand(c, [v3(0, 0, -1.12), v3(0.04, -0.18, 0.58), v3(0, -0.36, 1.72), v3(0, -0.64, 3.85)], (t) => 0.97 * (1 - t ** 2.2) * smoothstep(t, 0, 0.22), pearl, {
    n: 18,
    flat: 0.58,
    tint: (t, u) => mixed(0x164956, 0x619799, t * 0.68 + 0.15 * Math.cos(tau * u * 6)),
  });
  for (const s of [-1, 1]) {
    const blade = (u: number, v: number) => {
      const tip = 3.38 + u * 2.1 + 0.93 * Math.sin(u * Math.PI * 0.71) + 0.17 * Math.sin(u * 26 + s) * Math.sin(u * Math.PI) - 0.49 * bell(u - 0.68 - 0.06 * s, 0.025),
        x = s * (0.5 * u * (1 - v) + 4.28 * v * (1 - (1 - u) ** 1.67) + 0.29 * Math.sin(Math.PI * v) * u),
        z = lerp(0.58 + u * 0.37, tip, v) + 0.43 * Math.sin(Math.PI * v) * (1 - u),
        y =
          -0.64 + 0.39 * (1 - v) ** 3 + 0.126 * Math.sin(u * 34 + v * 1.72) * Math.sin(Math.PI * v) + 0.092 * Math.cos(u * 14) * v * v - 0.31 * smoothstep(Math.abs(x), 3.31, 3.91);
      return v3(x, y, z);
    };
    for (const flip of [false, true])
      yield* sheet(c, 56, 16, pearl, (u, v) => blade(flip ? 1 - u : u, v), {
        tint: (u, v) => mixed(0x164956, 0x94d9cc, 0.6 * v + 0.19 * Math.cos((flip ? 1 - u : u) * 34 + v * 1.72) + 0.24 * v ** 7),
      });
  }
  yield* strand(
    c,
    [v3(0.14, 0.47, -0.42), v3(0.08, 0.47, 0.18), v3(0, 0.21, 1.08), v3(-0.31, -0.16, 2.04), v3(-0.74, -0.47, 2.57)],
    (t) => 0.11 * (1 - t ** 4),
    { ...pearl, tint: PINK, glow: 0.65 },
    { bits: 14, n: 6 },
  );
}
/** Threads of the drowned street caught in the fins. The brass ones are old fare bells. */
export function* fringe(c: Clay): Slow {
  const brass = { ...pearl, tint: 0xb99156 },
    lip = { ...pearl, tint: 0xe1c182 };
  // The matching ring sits just behind the first knuckle on the resting hand.
  yield* hoop(c, v3(2.97, 8.27, 0.24), v3(0.09, -0.41, 1), 0.2, 0.047, brass);
  // A scalloped cape folded over the shoulder. The outer ray and the two shells
  // that weight it are what one sees looking back down from the ear.
  for (let i = 0; i < 13; i++) {
    const k = i / 12,
      r = 3.14 * k;
    yield* strand(
      c,
      [
        v3(-1.16, 11.62, -2.86),
        v3(-1.06 - 0.97 * k, 12.38, -3.33 - 0.8 * k),
        v3(-1.21 - 1.64 * k, 12.18 - 0.49 * k, -4.31 - 0.65 * k),
        v3(-0.99 - 2.1 * k, 11.48 - k, -4.9 - 0.35 * Math.sin(r)),
        v3(-0.6 - 3.52 * k, 10 - 1.36 * Math.sin(r), -5.47 + 0.21 * Math.sin(6 * r)),
      ],
      (t) => (0.24 + 0.05 * Math.cos(6 * r)) * (1 - t ** 4),
      pearl,
      { n: 7, bits: 12, flat: 0.4, out: () => v3(0, 1, -1), tint: (t, u) => mixed(0x1a4654, 0x7bb394, 0.13 + 0.55 * t + 0.16 * Math.cos(tau * u * 2) + 0.14 * Math.sin(6 * r)) },
    );
  }
  for (let j = 0; j < 4; j++) {
    const lift = 0.15 * j;
    yield* strand(
      c,
      [v3(-4.96, 10.8, -2.72), v3(-4.56, 10.48 + lift, -1.21), v3(-2.75, 9.76 + lift, -0.99), v3(-1.26, 10.69 + lift, -1.53), v3(-0.48, 11.59, -2.03)],
      0.052,
      j === 2 ? brass : { ...pearl, tint: 0x41635d },
      { n: 6, bits: 26 },
    );
  }
  for (const [x, y, z] of [
    [-2.83, 10.1, -0.98],
    [-1.32, 10.88, -1.49],
  ]) {
    yield* hoop(c, v3(x, y, z), v3(0.1, 0, 1), 0.12, 0.035, lip);
    yield* turned(
      c,
      [x, y - 0.63, z + 0.02],
      [
        [0, 0.27],
        [0.06, 0.29],
        [0.14, 0.22],
        [0.4, 0.17],
        [0.52, 0],
      ],
      14,
      brass,
    );
    yield* hoop(c, v3(x, y - 0.58, z + 0.02), v3(0, 1, 0), 0.275, 0.029, lip);
    yield* egg(c, [x, y - 0.66, z + 0.02], [0.078, 0.116, 0.078], lip, { n: 10 });
  }
  // Ragged weed laid down by the flow, over the shoulders and across the breast.
  for (let i = 0; i < 11; i++) {
    const u = i / 10;
    yield* strand(
      c,
      [
        v3(-2.19, 11.69, -1.53),
        v3(-2.86 + u * 0.7, 11.1, -1.16),
        v3(-2.96 + 2.4 * u, 10.18, -0.66 - 0.34 * u),
        v3(-3.35 + 3.62 * u, 9.21 + 0.32 * Math.sin(19 * u), -0.36 - 0.5 * u),
        v3(-3.74 + 4.1 * u, 8.08 + 0.48 * Math.sin(19 * u), -0.42),
      ],
      (t) => (0.178 + 0.11 * Math.sin(Math.PI * t)) * (1 - t ** 5),
      pearl,
      {
        bits: 14,
        n: 8,
        flat: 0.3,
        out: () => v3(0.16, 0, 1),
        tint: (t, v) => mixed(0x214b56, 0xadaf78, 0.16 + 0.26 * Math.sin(i * 13.4) + 0.24 * Math.sin(v * 4 * tau) + 0.36 * t),
      },
    );
  }
}
