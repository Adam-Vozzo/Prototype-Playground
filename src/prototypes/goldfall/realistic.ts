import * as T from 'three';
import { part } from './stargazer';
import { cloth, witchHat } from './cloth';
import { seatedArms } from './arms';
import { visage } from './visage';

const { sin, cos, PI, exp } = Math;
const V = T.Vector3;
type Piece = ReturnType<typeof part>;

// Fit a surface through elliptical cross sections [height, width, depth, forward offset].
function sculpt(
  rows: number[][],
  distort: (p: T.Vector3, a: number, t: number) => void,
  sides = 64,
  steps = 48,
) {
  const profile = new T.CatmullRomCurve3(
    rows.map(([y, w, d]) => new V(w, y, d)),
    false,
    'catmullrom',
  );
  const centers = new T.CatmullRomCurve3(
    rows.map(([y, , , z]) => new V(0, y, z)),
    false,
    'catmullrom',
  );
  const g = new T.LatheGeometry(
    Array.from({ length: steps + 1 }, (_, j) => new T.Vector2(1, j)),
    sides,
  );
  const pos = g.attributes.position;
  for (let j = 0; j <= steps; j++) {
    const t = j / steps,
      { x: w, y, z: d } = profile.getPoint(t),
      offset = centers.getPoint(t).z;
    for (let k = 0; k <= sides; k++) {
      const a = (k * 2 * PI) / sides,
        p = new V(w * sin(a), y, d * cos(a) + offset);
      distort(p, a, t);
      pos.setXYZ(k * (steps + 1) + j, p.x, p.y, p.z);
    }
  }
  g.computeVertexNormals();
  return g;
}

// Tapered sweeps for the cords, fur and locks of hair.
function strand(piece: Piece, c: number, points: number[][], start: number, end = start) {
  const curve = new T.CatmullRomCurve3(points.map((p) => new V(...p)));
  const n = points.length * 2;
  const tube = new T.TubeGeometry(curve, n, 1, 6, false);
  const pos = tube.attributes.position;
  for (let j = 0; j <= n; j++) {
    const center = curve.getPointAt(j / n);
    for (let k = 0; k < 7; k++) {
      const i = j * 7 + k;
      const v = new V()
        .fromBufferAttribute(pos, i)
        .sub(center)
        .multiplyScalar(start + ((end - start) * j) / n)
        .add(center);
      pos.setXYZ(i, v.x, v.y, v.z);
    }
  }
  tube.computeVertexNormals();
  piece.add(tube, c, 0, 0, 0);
}

export function realistic(seat: T.Group, refresh: () => void) {
  const skin = 0x354863;
  const body = part(seat),
    head = part(body.node, 0, 1.703, 0.082);
  const { blink, atlas } = visage(head.node, refresh);
  const hat = witchHat(head.node);
  hat.scale.set(0.99475, 0.78, 0.93);
  hat.position.y = 0.147;
  hat.rotation.set(0.06, 0, 0.02);
  // Fine waves fall from under the brim and break over the mantle.
  for (let i = 0; i < 214; i++) {
    const a = 0.89 + (i * (2 * PI - 1.78)) / 213;
    const points = Array.from({ length: 18 }, (_, j) => {
      const f = j / 17,
        r = 0.24 + 0.44 * f + 0.032 * sin(5 * i + 10 * f);
      return [
        r * sin(a) + 0.021 * sin(21 * f + i),
        0.21 - f * (0.88 + 0.18 * cos(i * 2.9)),
        r * cos(a) + 0.035 + 0.038 * cos(i + 14 * f),
      ];
    });
    strand(head, [0x203455, 0x385378, 0x526e93, 0x80a2c2, 0x223458][i % 5], points, 0.011, 0.0008);
  }
  head.finish(true);
  strand(
    body,
    skin,
    [
      [0, 1.219, 0],
      [0, 1.424, 0.055],
      [0, 1.57, 0.057],
    ],
    0.114,
    0.094,
  );
  // Seated skirt runs from the waist over the thighs, then falls past the rock.
  const gown = sculpt(
    [
      [-0.62, 1.05, 0.506, 0.79],
      [-0.5, 0.98, 0.46, 0.76],
      [-0.14, 0.763, 0.55, 0.613],
      [0.154, 0.57, 0.65, 0.381],
      [0.292, 0.46, 0.54, 0.29],
      [0.388, 0.349, 0.317, 0.103],
      [0.529, 0.281, 0.246, 0.023],
      [0.71, 0.245, 0.187, 0],
      [0.96, 0.293, 0.208, 0.027],
      [1.114, 0.347, 0.246, 0.026],
      [1.263, 0.381, 0.188, 0],
      [1.341, 0.146, 0.131, 0],
    ],
    (p, a, t) => {
      const fold =
        0.021 * sin(19 * a + 4 * t) + 0.014 * cos(11 * a - 6 * t) + 0.009 * sin(32 * a + 2 * t);
      p.x += sin(a) * fold - 0.14 * (1 - t) ** 2;
      p.z += 0.097 * cos(5 * a + t * 2) * (1 - t) ** 2;
      p.y += 0.065 * sin(a * 3 + 0.6) * (1 - t) ** 2;
      p.z += cos(a) * fold;
      p.y += 0.035 * sin(a * 7) * (1 - t) ** 4;
    },
    112,
    68,
  );
  body.add(gown, 0x869aaa, 0, 0, 0);
  const gownTint = gown.attributes.color;
  for (let i = 0; i < gownTint.count; i++) {
    const v = gown.attributes.position;
    const x = v.getX(i),
      y = v.getY(i),
      z = v.getZ(i);
    const occlusion = 0.54 + 0.36 * exp(-x * x * 4) + 0.09 * sin(y * 72 + x * 5 + z * 12) * sin(120 * z);
    const band = Math.abs(y + 0.374 + 0.051 * cos(x * 6));
    const value = occlusion * (band < 0.012 || Math.abs(band - 0.056) < 0.006 ? 0.67 : 1);
    gownTint.setXYZ(i, gownTint.getX(i) * value, gownTint.getY(i) * value, gownTint.getZ(i) * value);
  }
  body.add(new T.CylinderGeometry(0.288, 0.31, 0.085, 48).scale(1, 1, 0.87), 0x49566b, 0, 0.66, 0);
  for (const y of [0.625, 0.679])
    strand(
      body,
      0x756854,
      Array.from({ length: 42 }, (_, j) => {
        const a = (j * PI) / 20;
        return [0.301 * sin(a), y + 0.012 * sin(a * 3), 0.267 * cos(a)];
      }),
      0.012,
    );
  body.oval(0x394056, 0, 1.314, 0.02, 0.196, 0.071, 0.154);
  body.oval(0x827254, 0, 1.189, 0.266, 0.083, 0.092, 0.028);
  body.oval(0x325979, 0, 1.189, 0.292, 0.054, 0.067, 0.017);
  body.oval(0x75a4bd, -0.015, 1.207, 0.311, 0.016, 0.02, 0.009);
  for (let j = 0; j < 12; j++) {
    const a = (j * PI) / 6;
    body.oval(0x99855e, 0.066 * sin(a), 1.189 + 0.074 * cos(a), 0.292, 0.009, 0.009, 0.01);
  }
  for (let j = 0; j < 2; j++)
    body.oval(0xc8c3a4, 0, 1.04 - j * 0.108, 0.259 - 0.025 * j, 0.017, 0.02, 0.012);
  // Mantle flares out from the collar, opening along two curved front edges.
  const mantle = part(body.node);
  const cape = (a: number, t: number) => {
    const f = 1 - t,
      theta = 0.69 + a * (1 - 0.69 / PI);
    const r = 0.17 + 0.52 * (1 - exp(-f * 13)) + 0.48 * f * f;
    const fold =
      0.047 * sin(theta * 13 + 3 * t) +
      0.029 * cos(theta * 23 - 6 * t) +
      0.015 * sin(theta * 51 + 8 * t);
    const width = r + fold * (0.4 + f);
    return new V(
      width * sin(theta),
      1.368 - 1.78 * f ** 1.46 + 0.045 * sin(7 * theta) * f + 0.05 * sin(23 * theta) * f ** 6,
      (0.148 + 0.43 * (1 - exp(-f * 14)) + 0.17 * f + fold) * cos(theta) -
        0.089 +
        0.76 * f ** 3 * Math.max(0, cos(theta)),
    );
  };
  cloth(mantle.node, cape, 0x394155, 'fur');
  for (let i = 0; i < 52; i++) {
    const a = (i * 2.39996) % (2 * PI);
    const pts = Array.from({ length: 9 }, (_, j) => {
      const f = j / 8,
        p = cape(a, 0.245 * (1 - f));
      return [p.x + 0.06 * f * sin(i), p.y - 0.24 * f ** 3 * (1 + 0.3 * cos(i)), p.z + 0.04 * f];
    });
    strand(mantle, 0x333745, pts, 0.038, 0.001);
  }
  for (let i = 0; i < 740; i++) {
    const a = (i * 2.39996) % (2 * PI),
      t = 0.15 + 0.85 * ((i * 0.61803) % 1);
    const points = Array.from({ length: 5 }, (_, j) => {
      const f = j / 4;
      const p = cape(a + 0.018 * sin(i + f * 3), Math.max(0, t - f * 0.148));
      const out = 0.018 + 0.037 * f;
      const angle = 0.69 + a * (1 - 0.69 / PI);
      return [p.x + out * sin(angle), p.y - 0.147 * f * f, p.z + out * cos(angle)];
    });
    strand(mantle, [0x364158, 0x252d3d, 0x50576a, 0x414659][i % 4], points, 0.018, 0.0006);
  }
  for (const s of [-1, 1]) {
    for (const twist of [-1, 1]) {
      const cord = Array.from({ length: 62 }, (_, j) => {
        const f = j / 61;
        return [
          s * (0.145 + 0.195 * (1 - exp(-12 * f)) + 0.46 * f * f + 0.017 * sin(84 * f) * twist),
          1.335 - 1.815 * f ** 1.46,
          0.165 + 0.275 * (1 - exp(-12 * f)) + 0.125 * f + 0.61 * f ** 3 + 0.021 * cos(84 * f) * twist,
        ];
      });
      strand(mantle, twist > 0 ? 0x6b5f4c : 0x46382d, cord, 0.026, 0.033);
    }
    for (let j = 0; j < 160; j++) {
      const f = j / 159;
      const p = f * 0.47;
      const x = s * (0.231 + 0.34 * f + 0.036 * sin(j * 7));
      const y = 1.321 - 0.24 * f - 0.07 * cos(j * 4);
      const z = 0.211 + 0.119 * sin(j * 2.4);
      strand(
        mantle,
        [0x555864, 0x30333f, 0x3c404f][j % 3],
        [
          [x, y, z],
          [x + s * 0.082, y - 0.093, z + 0.069],
          [x + s * (0.149 + p * 0.15), y - 0.276 - 0.056 * cos(j), z + 0.111],
        ],
        0.027,
        0.001,
      );
    }
  }
  seatedArms(body);
  mantle.finish(true);
  mantle.node.scale.set(1.123, 0.986, 1);
  mantle.node.position.y = 1.34 * (1 - mantle.node.scale.y);
  body.finish(true);
  const animate = (t: number) => {
    head.node.rotation.set(
      -0.046 + 0.018 * sin(t * 0.96),
      0.055 * cos(t * 0.8),
      -0.024 + 0.016 * sin(t * 0.93),
    );
    blink.value = Math.min(1, 1.3 * Math.pow(Math.max(0, cos(t * 1.39 + 1.8)), 190));
  };
  return { animate, dispose: () => atlas.dispose() };
}
