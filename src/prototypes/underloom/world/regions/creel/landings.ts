/** Work left on the five landings of the Creel. All coordinates local to each room. */
import type { Mason, P } from '../../../areas/mason';
import { beam, deco, drape, tau, tube, turned } from '../../kits/common';
import { wood } from '../../kits/creel';
import { boards, post, strap } from './scaffold';

const rim = deco({ tex: 'brass', tint: 0xf4b764, glow: 0.24 });
const dark = deco({ ...post, tint: 0x593429 });
/** Two stops read as legs under a reel seen end on. Join them into a
 * sprung buffer beam and follow the polished rails out of its shadow. */
export function bufferBeam(m: Mason, y: number, z: number, s: number) {
  const iron = deco({ ...strap, tint: 0x392934 }), timber = deco({ ...wood, tint: 0xb1703e });
  m.at(0, y, z, s > 0 ? 0 : Math.PI, () => {
    m.box(0, 0.18, 0.44, 2.51, 0.39, 0.27, timber);
    m.box(0, 0.16, 0.54, 2.65, 0.1, 0.22, iron);
    for (const x of [-0.85, 0.85]) {
      m.box(x, 0.11, 0.54, 0.23, 0.51, 0.18, iron);
      m.bar([x, 0.4, 0.6], [x, 0.4, 0.68], 0.066, rim, 6);
      beam(m, [x, 0.37, 0.59], [x, -0.12, 1.12], 0.17, 0.2, timber);
    }
  });
}

/** The fallen press has pulled the drying line out after it. One length of
 * yellow lining is still over the line, in the gap facing Spindle Wood. */
export function fallenLine(m: Mason) {
  // The west truss ends over the stair, carried out on two long knees.
  for (const z of [-8, 16]) beam(m, [-24, 35.6, 4], [-24, 38.66, z], 0.47, 0.56, dark);
  for (const [x, z] of [[-12, 4], [-12, -8], [24, 4], [24, -8]]) {
    // Retain the lower uprights either side of the low hanging rail.
    if (x === -12) {
      m.box(x, 0, z, 0.8, 13.36, 0.8, post, 'b');
      m.box(x, 13.24, z, 0.93, 0.22, 0.93, deco(strap));
    }
    // Bridge the old post sockets above head height. Carry the roof across
    // to the neighbouring upright or the east wall.
    const left = x === 24 ? 12 : -24, right = x === 24 ? 35.44 : 0;
    m.box((left + right) / 2, 35.33, z, right - left, 0.86, 0.64, dark);
    m.box(x, 36.16, z, 0.76, 3.78, 0.76, dark, 'tb');
    for (const side of [-1, 1])
      beam(m, [side < 0 ? left : right, left === -24 && z === 4 && side < 0 ? 35.43 : 32.15, z], [x + side * 6, 35.63, z], 0.46, 0.61, dark);
  }
  const line = (t: number): P => [-24 + 24 * t, 35.56 - 9.85 * t - 3.98 * Math.sin(t * Math.PI), 4 + 2.15 * t];
  tube(m, Array.from({ length: 29 }, (_, i) => line(i / 28)), 0.09, deco({ tex: 'twist', tint: 0x513230 }), { n: 6 });
  for (const [from, width, drop, tint] of [[0.23, 0.19, 7.4, 0x324770], [0.425, 0.12, 5.28, 0xfba545], [0.595, 0.09, 3.24, 0xb74728]]) {
    for (const [a,b] of [[0,0.09],[0.09,0.13],[0.13,1]]) {
      drape(m, 14, 7, (u, k) => {
        const v = a + k * (b - a), d = 1 - v, [x, y, z] = line(from + width * u);
        return [x + d * d * (1.82 + 0.6 * u), y - drop * d + 0.23 * d * Math.cos(u * 8), z + d * (1.42 + 0.36 * Math.sin(21 * u + 4 * v))];
      }, { tex: 'cloth', tint: a === 0.09 ? 0xffefbf : tint, glow: 0.34 }, { wide: width * 24, high: drop * (b - a) });
    }
  }
  // A strip of reject cards taken by the wind, still joined by the red
  // selvage. It lies along the runner and folds over the first drop.
  for (let i = 0; i < 12; i++) {
    const card = (u: number,v: number): P => {
      const t = (i + 0.94 * v) * 0.53, fall = Math.max(0, t - 3.18);
      return [29.53 + Math.max(0, 3.18 - t) - fall * 0.12, 20.035 - fall + 0.026 * Math.sin(u * 4 + i), -14.72 + u * 1.13 + 0.16 * Math.sin(1.6 * t)];
    };
    drape(m, 4, 2, card, { tex: 'cloth', tint: i % 3 ? 0xf8cd8a : 0xeb885a, glow: 0.32 }, { wide: 1.12, high: 0.5 });
    for (const u of [0.06,0.94]) m.bar(card(u, 0), card(u, 1.12), 0.043, deco({ tex: 'twist', tint: 0xae3425 }), 5);
    for (const u of [0.24,0.43,0.62,0.81]) if ((i + u * 17) % 3 < 1.6) m.bar(card(u, 0.42), card(u, 0.64), 0.057, dark, 5);
  }
  m.lamp(30, 22.3, -12.9, 0xffca74, 8, 2.3);
  m.lamp(-10.6, 27.5, 9.4, 0xffce86, 12, 2.2);
}

/** The checking floor from above and below. Fit a nosing to the ends of
 * the joists and turn the binding back under the lip. */
export function cutEdge(m: Mason) {
  for (let i = 0; i < 23; i++) {
    const x = -13 + i * 0.83;
    m.box(x, 15.46, 10.04, 0.79, 0.51, 0.19, deco({ ...wood, tint: i % 4 ? 0xba7750 : 0x925338 }));
  }
  m.box(-3.67, 15.24, 9.85, 19.24, 0.31, 0.75, dark);
  for (const x of [-12.67, -8, -3.8, 0.2, 5.37]) {
    m.box(x, 15.21, 10.18, 0.29, 0.73, 0.14, deco(strap));
    beam(m, [x, 15.24, 10.19], [x, 15.35, 8.46], 0.28, 0.15, deco(strap));
  }
  // The folded sample hangs across the white slit, with indigo edging.
  for (const [a, b, tint] of [[0, 0.12, 0x483654], [0.12, 0.18, 0xffbc50], [0.18, 0.88, 0x982f30], [0.88, 1, 0x483654]]) {
    drape(m, 6, 14, (u, v) => {
      const t = a + u * (b - a);
      return [-11.89 + 0.18 * Math.sin(t * 9 + v * 6), 24.56 + 32.8 * v + (1 - v) * 0.48 * Math.cos(5 * t), -2 + (t - 0.5) * 1.86];
    }, { tex: 'cloth', tint, glow: 0.14 }, { wide: 1.86 * (b - a), high: 32.8 });
  }
}

/** The height of the quay is easy to lose from the cage. A deep band of
 * blue with a pair of bright edges runs around three sides of the shaft. */
export function quay(m: Mason) {
  const blue = deco({ ...boards, tint: 0x354669 });
  for (let i = -1; i <= 1; i++) m.at(0, 0, 0, i * Math.PI / 2 + Math.PI / 2, () => {
    for (let j = 0; j < 7; j++) {
      const x = (j - 3) * 2.06;
      m.box(x, 57.09, -7.28, 2.04, 2.54, 0.15, blue, 'n');
      for (const y of [57.24, 59.46]) m.box(x, y, -7.17, 2.06, 0.095, 0.09, rim, 'n');
    }
  });
  for (const y of [31.2, 34.6, 37]) {
    m.box(0.44, y, 7.1, 4.54, 0.21, 0.54, dark);
    for (const [j, tint] of [0xa94a32, 0xf4c36d, 0x497a73].entries()) {
      const x = -0.84 + j * 1.16;
      m.bar([x, y + 0.21, 7.06], [x, y + 1.55 + 0.33 * Math.sin(j + y), 7.06], 0.34, deco({ ...wood, tint, glow: 0.22 }), 10);
    }
  }
  m.lamp(0, 34, 5.64, 0xffce8d, 10, 2.78);
  m.lamp(-1, 60.4, -1, 0xffd99a, 12, 2.18);
}

/** The fallen lengths had been numbered with dyed tape before the floor gave way. */
export function onLedger(m: Mason) {
  for (const [x, z, l] of [[-11.6, -26.6, 2.7], [-11.6, -12.6, 3.3], [-11.6, -9.4, 1.5]]) {
    const cloth = (tint: number) => deco({ tex: 'cloth', tint, double: true, glow: 0.18 });
    for (const [a, b, tint] of [[0, 0.08, 0xeaa84e], [0.08, 0.17, 0x423951], [0.17, 1, 0x39737b]]) {
      drape(m, 7, 3, (u, t) => {
        const v = a + (b - a) * t;
        return [x + (1 - v) * 0.46 + 0.18 * Math.sin(v * Math.PI) + 0.084 * Math.sin(u * 19 + v), 14.76 - (1 - v) * (l + 0.11 * Math.cos(u * 7)), z + (u - 0.5) * 1.76];
      }, cloth(tint), { wide: 1.76, high: (b - a) * l });
    }
    m.bar([x, 14.76, z - 1.06], [x, 14.76, z + 1.06], 0.12, dark, 6);
  }
  for (const [z, y, h] of [[-16, 6.46, 8.3], [-12, 11.66, 10.3], [0, 9.68, 7], [17, 17.56, 9]]) {
    // Shutters pulled halfway across a bay, their lower edge in the sun.
    for (const dz of [-1.46, 1.46]) {
      beam(m, [14.57, y + h - 0.18, z + dz], [16.15, y + h - 0.18, z + dz], 0.16, 0.19, dark);
    }
    m.box(14.58, y, z, 0.14, h, 3.45, deco({ ...boards, tint: 0x704036 }), 'etb');
    for (const v of [y - 0.06, y + h - 0.24]) m.box(14.46, v, z, 0.21, 0.3, 3.65, dark);
    beam(m, [14.42, y + 0.19, z - 1.53], [14.42, y + h - 0.2, z + 1.53], 0.14, 0.24, dark);
  }
  m.lamp(-2.2, 6.8, -18.8, 0xffb36a, 13, 2.45);
}
/** The great top bearing. Seen from below, the iron teeth and the rim at the
 * foot of the screw are the same size. Light comes through the oil slots. */
export function topBearing(m: Mason, x: number, z: number) {
  const iron = deco({ ...strap, tint: 0x39232d }), day = deco({ tex: 'cloth', tint: 0xffdfa5, glow: 1.3, double: true });
  const point = (a: number, r: number, y: number): P => [x + Math.sin(a) * r, y, z + Math.cos(a) * r];
  for (const [radius, height, coat] of [[5.55, 46.45, iron], [5.49, 46.23, rim], [4, 46.26, iron], [1.5, 45.96, rim]] as const) {
    tube(m, Array.from({length: 49}, (_, i) => point(tau * i / 48, radius, height)), coat === iron ? 0.24 : 0.088, coat, { n: 7, caps: false });
  }
  for (let i = 0; i < 24; i++) {
    const a = i * tau / 24;
    if (i % 3 === 0) beam(m, point(a, 0.74, 46.25), point(a, 5.59, 46.52), 0.34, 0.54, dark);
    beam(m, point(a, 5.52, 46.57), point(a, 6.2, 46.65), 0.57, 0.6, iron);
    m.quad(point(a, 4.14, 47.78), point(a + 0.21, 4.14, 47.78), point(a + 0.21, 5.45, 47.78), point(a, 5.45, 47.78), day);
  }
  turned(m, x, 45.74, z, [[0, 0.68], [0.22, 1.62], [0.83, 1.5], [1.42, 1.1], [2.25, 1.28]], 20, iron);
  m.lamp(x - 1.8, 44.2, z, 0xffd79c, 17, 2.4);
}

/** A loop of drive belt crossing the blind corner. Its underside lights the
 * red bobbins just where the runner ends on the high landing. */
export function returnBelt(m: Mason) {
  for (const y of [32.9, 42.7]) {
    m.bar([-5.7, y, -13.37], [-5.7, y, -11.42], 0.24, dark, 8);
    m.bar([-5.7, y, -13.1], [-5.7, y, -11.64], 1.63, dark, 24);
    for (const z of [-13.13, -11.65]) m.bar([-5.7, y, z], [-5.7, y, z + 0.12], 1.74, rim, 24);
    // The brass lip stands proud of a recessed iron face. The six spokes
    // and their keys can still be read from the opposite side of the stair.
    const face = (a: number, r: number, z: number): P => [-5.7 + r * Math.sin(a), y + r * Math.cos(a), z];
    const iron = deco({ ...strap, tint: 0x4e3028 });
    m.bar([-5.7, y, -11.55], [-5.7, y, -11.48], 1.53, iron, 24);
    for (let i = 0; i < 6; i++) {
      const a = tau * i / 6 + y;
      beam(m, face(a, 0.34, -11.42), face(a, 1.58, -11.42), 0.22, 0.16, rim);
      m.bar(face(a, 1.27, -11.41), face(a, 1.27, -11.26), 0.12, iron, 6);
    }
    m.bar([-5.7, y, -11.52], [-5.7, y, -11.27], 0.55, rim, 12);
    m.bar([-5.7, y, -11.3], [-5.7, y, -11.11], 0.33, iron, 8);
  }
  for (const side of [-1, 1]) drape(m, 4, 9, (u, v) => [-5.7 + side * (1.63 + 0.15 * Math.sin(v * Math.PI)), 32.9 + v * 9.8, -13 + u * 1.3],
    { tex: 'cloth', tint: 0x963325, glow: 0.29 }, { wide: 1.3, high: 9.8 });
  m.lamp(-6.44, 32.25, -8.55, 0xffc375, 10, 2.35);
  m.lamp(-3.65, 31.6, 4.58, 0xffda91, 11, 3.4);
  m.lamp(3.75, 4.1, 9.8, 0xffb44d, 10, 3.2);
  m.lamp(5.4, 3.1, 3.4, 0xffc467, 7.6, 4.1);
}

