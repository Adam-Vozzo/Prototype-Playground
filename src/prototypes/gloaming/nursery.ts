import * as T from 'three';
import { Forms, type P } from './forms';
import { paint, random, grain, turn, type Ink } from './paint';
import type { Light } from './quay';

const { sin, cos } = Math;

function line(c: Ink, color: string, x: number, y: number, u: number, v: number, width: number) {
  c.lineWidth = width;
  c.strokeStyle = color;
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(u, v);
  c.stroke();
}

// One sheet per plant species. Each spray has its own growth direction,
// from the shadowed centre to the lighter new leaves on the outer shoots.
export function nursery() {
  const r = random(813);
  const bark = paint(96, 128, (c) => {
    c.fillStyle = '#957057';
    c.fillRect(0, 0, 96, 128);
    for (let j = 0; j < 245; j++) {
      const x = r() * 96,
        y = r() * 158 - 29;
      const cold = r() > 0.44;
      let u = x;
      for (let i = 0; i < 6; i++) {
        const v = u + 4 * r() - 2;
        line(c, cold ? '#261a2160' : '#ffe39c50', u, y + 7 * i, v, y + 7 * i + 7, 1 + 2.8 * r());
        u = v;
      }
    }
    for (let j = 0; j < 12; j++) {
      const x = 96 * r(),
        y = 128 * r();
      for (let i = 0; i < 14; i++) {
        c.fillStyle = i % 2 ? '#91a57156' : '#44493098';
        c.fillRect(x + 8 * r(), y + 10 * r(), 3, 2);
      }
    }
    grain(c, 41);
  });
  // Shapes are designed directly at the texel scale and share a small palette.
  function leaf(c: Ink, x: number, y: number, angle: number, l: number, col: string) {
    const u = l * cos(angle),
      v = l * sin(angle);
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + 0.48 * u - 0.26 * v, y + 0.48 * v + 0.26 * u);
    c.lineTo(x + u, y + v);
    c.lineTo(x + 0.54 * u + 0.26 * v, y + 0.54 * v - 0.26 * u);
    c.closePath();
    c.fill();
  }
  const deciduous = paint(160, 144, (c) => {
    const colors = ['#644851', '#7c665b', '#a48c7b', '#d5bb8c', '#fff4b9', '#ffffec'];
    for (let i = 0; i < 45; i++) {
      const a = i * 2.4,
        d = 0.29 + Math.sqrt(r()) * 0.62;
      const x = 80 + 62 * cos(a) * d,
        y = 69 + 53 * sin(a) * d;
      const mid = 80 + (x - 80) * 0.52 + r() * 14 - 7;
      line(c, '#483332', 80, 99, mid, (99 + y) / 2, 1.7);
      line(c, '#543a33', mid, (99 + y) / 2, x, y, 1.3);
      const contrast = r() * 0.85;
      for (let j = 0; j < 52; j++) {
        const t = j * 2.4,
          q = Math.sqrt(r());
        const u = x + 15 * cos(t) * q,
          v = y + 12 * sin(t) * q;
        const k = Math.min(5, Math.max(0, Math.floor(2.94 - v / 45 + contrast + r() * 2.4 - (j < 26 ? 1.6 : 0))));
        leaf(c, u, v, 1.36 + 1.55 * cos(t) + r() * 0.78, 4 + 6 * r(), colors[k]);
      }
    }
    grain(c, 28);
  });
  const fir = paint(192, 144, (c) => {
    for (const side of [-1, 1]) {
      for (let i = 0; i < 22; i++) {
        const d = r(),
          x = 96 + (26 + 49 * d) * side,
          y = 40 + 84 * r() - 24 * d;
        const ax = 96 + side * 19 * r(),
          ay = 13 + 42 * r();
        line(c, '#333638', 96, 32, ax, ay, 4);
        line(c, '#3a423d', ax, ay, x, y, 2);
        for (let j = 0; j < 30; j++) {
          const u = j / 30,
            xx = ax + (x - ax) * u,
            yy = ay + (y - ay) * u,
            len = 6 + (1 - u) * 15 * r(),
            col = ['#3c463e', '#58644e', '#a7ab77', '#7c896d', '#c9ca8a'][Math.floor(r() * 2 + u * 2 + (i % 2))];
          line(c, col, xx, yy, xx + side * (5 + r() * 9), yy + len - 6, 2.1);
          line(c, col, xx, yy, xx + side * (5 + r() * 9), yy - 8, 1.6);
        }
      }
    }
    grain(c, 38);
  });
  function meadow(flowers: string[]) {
    return paint(128, 104, (c) => {
      for (let i = 0; i < 107; i++) {
        const x = r() * 122 + 3,
          h = 27 + r() * 54,
          u = 62 + (x - 62) * (0.62 + r() * 0.25),
          y = 104 - h;
        const stem = ['#515d3e', '#565f3b', '#69754e', '#93915a', '#415243'][Math.floor(r() * 5)];
        line(c, '#2b3932', u, 105, x, y, 1.8);
        leaf(c, u, 106, Math.atan2(-h, x - u), h * 0.82, stem);
        for (let j = 0; j < 5; j++) {
          const q = 0.18 + r() * 0.79;
          leaf(
            c,
            u + (x - u) * q,
            104 - h * q,
            -1.57 + (j % 2 ? 1 : -1) * (0.5 + r() * 0.88),
            6 + 14 * r(),
            q > 0.71 && r() < 0.34 ? '#b5af6f' : stem,
          );
        }
      }
      for (let j = 0; j < flowers.length * 7; j++) {
        const x = 12 + r() * 104,
          y = 8 + r() * (j % 4 ? 47 : 23);
        const petals = flowers[j % flowers.length];
        line(c, '#536043', x * 0.86 + 8, 104, x, y, 1.6);
        for (let i = 0; i < 5; i++) {
          const a = (turn * i) / 5 + j * 2;
          leaf(c, x, y + 2, a, 8, '#5c282d');
          leaf(c, x, y, a, 7.7, petals);
        }
        c.fillStyle = '#ffce69';
        c.fillRect(x - 1.6, y - 1.8, 3.5, 3);
        c.fillStyle = '#fff7d2';
        c.fillRect(x - 3, y - 3, 2, 2);
      }
      grain(c, 35);
    });
  }
  const plants = [
    meadow([]),
    meadow(['#dda59b', '#c15353', '#ecb96a']),
    meadow(['#f4da99', '#faf1d6', '#bac7ce']),
  ];
  function spray(f: Forms, x: number, y: number, z: number, w: number, h: number, kind: number) {
    const angle = turn * r();
    for (let i = 0; i < 2; i++) {
      const a = angle + i * 1.58;
      const u = w * 0.54 * cos(a),
        v = w * 0.54 * sin(a);
      const shift = 0.2 * w;
      f.face(
        [
          [x - u * 0.8, y, z - v * 0.8],
          [x + u * 0.8, y, z + v * 0.8],
          [x + u + shift * sin(a), y + h, z + v - shift * cos(a)],
          [x - u + shift * sin(a), y + h, z - v - shift * cos(a)],
        ],
        0xfff7e8,
        plants[i ? 0 : kind],
        0.79 + r() * 0.36,
        undefined,
        0.33,
      );
    }
  }
  // The same bark wraps the fluted roots and branches as the trunk.
  function wood(f: Forms, a: P, b: P, w: number, h: number) {
    const axis = new T.Vector3(...b).sub(new T.Vector3(...a)).normalize();
    const u = axis
        .clone()
        .cross(new T.Vector3(0, 1, 0))
        .normalize(),
      v = axis.clone().cross(u);
    const ring = (base: P, radius: number, j: number) =>
      new T.Vector3(...base)
        .addScaledVector(u, radius * cos((j * turn) / 5))
        .addScaledVector(v, radius * sin((j * turn) / 5))
        .toArray() as P;
    for (let i = 0; i < 5; i++) {
      f.face(
        [ring(a, w, i), ring(a, w, i + 1), ring(b, h, i + 1), ring(b, h, i)],
        0xb4a59a,
        bark,
        0.56 + 0.31 * sin((i * turn) / 5),
        [0.17 + 0.12 * sin(i * 2.5) ** 2, 0.9],
        0.78,
      );
    }
    f.face(
      Array.from({ length: 5 }, (_, i) => ring(b, h, i)),
      0x49342a,
    );
  }
  function grove(f: Forms, x: number, z: number, k: number, col: number, light: Light) {
    // Continuous knotted trunk with a flared root and a leaning crown.
    const conifer = col === 3;
    const trunk: P[] = [];
    const knots = [0, 0.28, 0.64, 1.33, 2.05, 2.53, 3.2, 4.51, 5.92, 7.57];
    const n = 10,
      rot = turn * r();
    const at = (angle: number, length: number, h: number): P => [
      x + cos(angle) * length * k,
      h * k,
      z + sin(angle) * length * k,
    ];
    for (let i = 0; i < knots.length; i++) {
      const h = knots[i],
        radius = [0.69, 0.52, 0.4, 0.344, 0.33, 0.344, 0.265, 0.155, 0.088, 0.025][i] * (conifer ? 0.76 : 1);
      const p = at(rot + sin(i * 0.64), h * 0.057, h);
      trunk.push(p);
      for (let j = 0; j < n; j++) {
        const a = (j * turn) / n,
          s = radius * (1 + 0.133 * sin(j * 2.3 + 0.24 * i)) * k;
        const curr: P = [p[0] + s * cos(a), p[1], p[2] + s * sin(a)];
        trunk.push(curr);
      }
      if (!i) continue;
      for (let j = 0; j < n; j++) {
        const j0 = i * (n + 1) + j + 1,
          j1 = i * (n + 1) + ((j + 1) % n) + 1;
        f.face(
          [trunk[j0 - n - 1], trunk[j1 - n - 1], trunk[j1], trunk[j0]],
          0xc3ada2,
          bark,
          (0.6 + 0.28 * cos(j * 0.64 + 0.31)) * (i === 1 ? 0.68 : 1),
          [0.25 + 0.09 * sin(j * 2.7), 0.78 + 0.18 * cos(i * 2.39)],
          0.89,
        );
      }
    }
    for (let i = 0; i < 8; i++) {
      const a = i * 2.399,
        u = at(a, 0.72, 0.14);
      wood(f, at(a, 0.16, 0.77), u, k * 0.22, 0.13 * k);
      wood(f, u, at(a + r() - 0.5, 1.14, 0.03), 0.13 * k, 0.035 * k);
    }
    const cover = conifer ? fir : deciduous;
    const colors = [0xe59d41, 0xcf5629, 0x98373e, 0x698f82];
    function sprayBranch(pos: P, w: number, h: number, shade: number) {
      const [u, y, v] = pos;
      const spin = r() * turn;
      for (let i = 0; i < 3; i++) {
        const a = spin + (i * turn) / 3,
          dx = w * k * cos(a),
          dz = w * k * sin(a);
        const dy = h * k * (1 + r() * 0.31);
        const lean = (r() - 0.5) * (conifer ? 0.34 : 0.91);
        const slope = conifer ? 0.71 : 1;
        f.face(
          [
            [u - dx * 0.93, y - dy * 0.48, v - dz * 0.93],
            [u + dx * 0.93, y - dy * 0.48, v + dz * 0.93],
            [u + slope * dx + lean * dz, y + dy * 0.52, v + slope * dz - lean * dx],
            [u - slope * dx + lean * dz, y + dy * 0.52, v - slope * dz - lean * dx],
          ],
          colors[col],
          cover,
          shade,
          undefined,
          0.52,
        );
      }
    }
    if (conifer) {
      for (let i = 0; i < 13; i++) {
        const [u, , v] = trunk[(3 + Math.floor(i * 0.5)) * (n + 1)];
        const a = i * 2.4,
          d = (1 - i / 15) * 1.97;
        const tip: P = [u + k * d * 0.26 * cos(a), (1.72 + i * 0.45) * k, v + k * d * 0.26 * sin(a)];
        sprayBranch(tip, d, 1.89, 0.66 + r() * 0.56);
      }
      sprayBranch(trunk[9 * (n + 1)], 0.64, 1.63, 1.15);
      return;
    }
    for (let i = 0; i < 11; i++) {
      const angle = 2.399 * i + rot,
        reach = 1.44 + r() * 1.53;
      const start = trunk[(4 + Math.floor(i * 0.31)) * (n + 1)];
      const h = 2.85 + i * 0.23 + 0.55 * r();
      const joint = at(angle + 0.29, reach * 0.55, h);
      wood(f, start, joint, 0.163 * k, 0.103 * k);
      const end = at(angle, reach, h + 0.74 + r() * 0.84);
      wood(f, joint, end, 0.109 * k, 0.046 * k);
      const fork = at(angle - 0.23, reach * 0.85, h + 0.09);
      const far = at(angle - 0.47, reach + 0.25, h + 0.26 + r() * 0.61);
      wood(f, joint, fork, 0.079 * k, 0.055 * k);
      f.bar(fork, far, 0.055 * k, 0x4c3032, 0.02 * k, 4);
      sprayBranch(end, 1.28 + r() * 0.72, 2.13 + r() * 0.8, 0.69 + i * 0.043);
      sprayBranch(far, 1.09 + r() * 0.59, 1.54 + r() * 0.53, 0.63 + i * 0.034);
      // The old wishing tree carries the tags and little brass glass votives
      // of the last tide. Each hangs directly from a living branch.
      if (col === 0 && x === 12 && i < 8) {
        const px = joint[0] * 0.59 + fork[0] * 0.41,
          pz = joint[2] * 0.59 + fork[2] * 0.41;
        const base = joint[1] * 0.59 + fork[1] * 0.41;
        const y = Math.max(2.12, base - 1.24 - r() * 1.36);
        f.bar([px, base, pz], [px, y, pz], 0.014, 0x543b35, 0.012, 4);
        f.lathe(
          px,
          y - 0.41,
          pz,
          [
            [0, 0.01],
            [0.09, 0.091],
            [0.12, 0.143],
            [0.31, 0.115, 0xffb144, 2.83],
            [0.34, 0.154],
            [0.43, 0.023],
          ],
          0x7c5036,
          5,
        );
        light(px, y - 0.18, pz, 1.06);
        for (const side of [-1, 1]) {
          const u = px + side * 0.091,
            v = pz - 0.02;
          const ribbon = side === -1 ? 0x953335 : 0xcaa269;
          f.bar([px, y + 0.1, pz], [u, y, v], 0.018, ribbon, 0.019, 4);
          f.face(
            [
              [u - 0.023, y - 0.48, v + 0.09],
              [u + 0.032, y - 0.51, v + 0.09],
              [u + 0.041, y, v],
              [u - 0.032, y, v],
            ],
            ribbon,
          );
        }
      }
    }
    sprayBranch(trunk[9 * (n + 1)], 1.96, 2.64, 1.17);
  }
  return { grove, spray };
}
