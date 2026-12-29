/** Selvage, small enough to fit in the eye of the shuttle.
 * The lintel carries the roofs. Nothing crosses the door home. */
import { frame } from '../../frame';
import { beam, deco, k, tube, type Mason, type Kit, type P } from './comb';

const milk = deco({ tex: 'twist', tint: 0xfffffc, glow: 0.92, double: true });
const pearl = deco({ tex: 'reediron', tint: 0xb9cce2, glow: 0.57 });
const blue = deco({ tex: 'reedcast', tint: 0x647895, glow: 0.61, double: true });

const bronze = deco({ tex: 'reediron', tint: 0xf0bc79, glow: 0.57 });
const gunmetal = deco({ tex: 'reediron', tint: 0x37465f, glow: 0.35 });
const warm = deco({ tex: 'plain', tint: 0xffc566, glow: 1, double: true });

/** A pierced shuttle, its two cheeks rising from either side of the
 * latch. The light is behind the belfry, the lower houses in front. */
function windows(m: Mason, x: number, y: number) {
  const z = -23.04;
  const arc = (i: number, r: number, d: number): P => {
    const a = Math.PI * i / 40;
    return [x + Math.cos(a) * r, y + Math.sin(a) * r * 1.18, z + d];
  };
  const path = (r: number, d: number) => Array.from({ length: 41 }, (_, i) => arc(i, r, d));
  // Daylight through amber silk. A ridge either side of the river
  // gives even the smallest roofs a dark ground to stand on.
  for (let i = 0; i < 40; i++) {
    const a = arc(i, 7.58, -0.88), b = arc(i + 1, 7.58, -0.88), centre: P = [x, y, z - 0.88];
    m.quad(a, b, centre, centre, { ...warm, cell: 99 }, undefined,
      { tint: [0xffb477, 0xffb477, 0xfff9d9, 0xfff9d9] });
  }
  tube(m, path(7.71, -0.33), 0.58, gunmetal, { n: 12 });
  tube(m, path(7.25, 0.03), 0.155, bronze, { n: 8 });
  tube(m, path(7.84, 0.2), 0.093, pearl, { n: 6 });
  for (let i = 0; i <= 40; i += 2) m.bar(arc(i, 7.53, 0.17), arc(i, 7.53, 0.31), 0.114, bronze, 8, 0.076);
  for (const s of [-1, 1]) {
    const heel = x + s * 7.7;
    m.bar([heel, -0.23, z], [heel, y + 0.13, z], 0.53, { ...gunmetal, solid: 'metal' }, 12, 0.61);
    for (const h of [0.14, y - 0.45, y]) m.bar([heel, h, z], [heel, h + 0.21, z], 0.73, bronze, 14);
    const arch: P[] = [];
    for (let i = 0; i <= 12; i++) {
      const a = Math.PI * i / 12;
      arch.push([x + s * (4.86 + 2.8 * Math.cos(a)), 0.11 + (y - 0.38) * Math.sin(a), z]);
    }
    tube(m, arch, 0.29, gunmetal, { n: 10 });
    tube(m, arch.map(([u, v, d]) => [u, v, d + 0.28]), 0.066, bronze, { n: 6 });
    const ridge = (j: number): P => [x + s * j * 0.5, y + (1.6 + j * 0.17 + 0.38 * Math.sin(j * 1.47 + s)) * Math.min(1, (15 - j) / 3), z - 0.78];
    for (let i = 0; i < 15; i++) {
      const a = ridge(i), b = ridge(i + 1);
      m.quad([a[0], y, a[2]], [b[0], y, b[2]], b, a, { ...blue, tint: 0x947288 });
    }
  }
  m.box(x, y - 0.56, z, 15.72, 0.57, 1.42, gunmetal);
  m.box(x, y - 0.22, z, 15.81, 0.12, 1.55, bronze);
  m.box(x, y - 0.88, z, 4.84, 0.34, 1.18, blue);
  const house = (u: number, d: number, h: number, w: number, rise: number, tint: number) => {
    const a = x + u, b = y + h, roof = { ...gunmetal, tint: d < 0 ? 0x55465e : 0x263550 };
    const lime = { ...blue, tint };
    m.box(a, y, d + z, w, h, 0.54, lime, 'b');
    for (const side of [-1, 1]) {
      const f = d + z + side * 0.274;
      m.tri([a - w / 2, b, f], [a + w / 2, b, f], [a, b + rise, f], lime);
      beam(m, [a + side * (w / 2 + 0.075), b - 0.04, d + z], [a, b + rise, d + z], 0.72 + side * 0.04, 0.115, roof);
    }
    if (u > 0 && h > 1.25) m.box(a + w * 0.28, b, d + z, 0.14, rise * 0.72 + 0.39, 0.15, roof);
    for (let j = 0.23; j < h - 0.25; j += 0.56) for (const side of [-1, 1]) {
      const l = a + side * w * 0.23, q = d + z + 0.28;
      if (Math.sin(u * 15 + side + j * 6) > 0.73) continue;
      m.quad([l - 0.095, y + j, q], [l + 0.095, y + j, q], [l + 0.095, y + j + 0.32, q], [l - 0.095, y + j + 0.32, q], warm);
    }
  };
  for (let i = -6; i <= 6; i++) {
    const h = 1.42 + Math.cos(i * 2.6 + 1) * 0.66 + (6 - Math.abs(i)) * 0.29;
    house(i * 1.01, -0.36, h, 0.99, 0.65 + (i % 3) * 0.13, i % 2 ? 0xb88a79 : 0x836477);
  }
  for (let i = -7; i <= 7; i++) {
    if (!i) continue;
    house(i * 0.885, 0.31, 1.36 + Math.cos(i * 3.76) * 0.47, 0.858, 0.62, i % 2 ? 0x506587 : 0x806273);
  }
  const tower = (h: number, r: number, h2: number, r2: number, coat: typeof bronze) =>
    m.bar([x, y + h, z + 0.25], [x, y + h2, z + 0.25], r, coat, 12, r2);
  tower(-0.057, 0.77, 4.4, 0.63, gunmetal);
  tower(4.34, 0.92, 4.58, 0.82, bronze);
  tower(4.58, 0.67, 5.54, 0.67, { ...bronze, tint: 0xffdc82, glow: 1 });
  for (let i = 0; i < 8; i++) {
    const a = x + Math.cos(i * Math.PI / 4) * 0.69, d = z + 0.25 + Math.sin(i * Math.PI / 4) * 0.69;
    m.bar([a, y + 4.56, d], [a, y + 5.56, d], 0.074, gunmetal, 5);
  }
  tower(5.52, 1.03, 6.25, 0.39, gunmetal);
  tower(6.24, 0.41, 7.46, 0.05, gunmetal);
  tower(7.36, 0.12, 7.74, 0.022, bronze);
  m.bar([x, y + 3.2, z + 0.86], [x, y + 3.2, z + 0.96], 0.41, warm, 16);
  for (const [u, v] of [[0.2, 0.14], [-0.08, 0.32]]) m.bar([x, y + 3.2, z + 0.98], [x + u, y + 3.2 + v, z + 0.98], 0.036, gunmetal, 5);
  m.lamp(x, y + 1.4, -21.9, 0xffbd6f, 13, 4);
}

/** The shuttle wears a blue hollow through the middle of the warp.
 * Each hank comes over the breast beam, then under the eye. */
function race(m: Mason, x: number, high: number) {
  const W = 25.4;
  const stops = [-W, -20, -14, -9, x - 2.17, x - 1.9, x - 1.66, x + 1.66, x + 1.9, x + 2.17, 0, 7, 16, W];
  const silk = [0x918596, 0xc1b5b1, 0xdcd6cb, 0xc3b8b9, 0x55617b, 0xe1ad68, 0xe9d7ba, 0xe9d7ba, 0xe1ad68, 0x55617b, 0xc5c1c6, 0xe0d9ca, 0xc4b7b1, 0x968696];
  for (let i = 1; i < stops.length; i++) {
    const a = stops[i - 1], b = stops[i];
    m.quad([a, 0, 23.4], [b, 0, 23.4], [b, 0, -23.4], [a, 0, -23.4], { ...k.warp, cell: 2.3, glow: 0.26 },
      [[a / 2, 11.7], [b / 2, 11.7], [b / 2, -11.7], [a / 2, -11.7]],
      { tint: [silk[i - 1], silk[i], silk[i], silk[i - 1]] });
  }
  m.box(0, -0.35, 0, W * 2, 0.35, 46.8, { ...k.warp, cell: 5 }, 't');
  for (const s of [-1, 1]) {
    const u = x + s * 1.99;
    m.box(u, 0.006, 0, 0.32, 0.043, 46.75, gunmetal);
    for (const offset of [-0.105, 0.105]) m.bar([u + offset, 0.048, -23.35], [u + offset, 0.048, 23.35], 0.028, bronze, 6);
    for (let j = -7; j <= 7; j++) {
      m.box(u, 0.045, j * 3.1, 0.356, 0.045, 0.19, bronze);
      m.bar([u, 0.084, j * 3.1], [u, 0.104, j * 3.1], 0.064, gunmetal, 6);
    }
    const end = s < 0 ? -25.06 : 25.06;
    m.bar([end, -0.14, -23.35], [end, -0.14, 23.35], 0.258, pearl, 12);
    // The lower sheet is picked up at the two flanks of the doorway.
    const at = (j: number, t: number): P => [
      x + s * ((3 + j * 0.08) * (1 - t) + (2.46 + j * (Math.abs(end - x) - 2.46) / 60) * t),
      0.034 + (high - 0.36) * Math.max(0, 1 - t * 15) ** 2, -23.3 + 46.6 * t,
    ];
    const ts = [0, 0.015, 0.031, 0.047, 0.07, 1];
    const fold = (j: number, t: number): P => {
      const [a, b, c] = at(j, t);
      return [a, b - 0.046, c];
    };
    // Back the raised ends with the same silk. It must take a pin
    // and carry a climber all the way to the lip.
    const hem = { ...k.warp, tint: 0xc6b7a6, double: true };
    for (let i = 0; i < 4; i++) {
      const a = ts[i], b = ts[i + 1];
      const j = s > 0 ? 0 : 59, last = 59 - j;
      m.quad(fold(j, b), fold(last, b), fold(last, a), fold(j, a), hem);
      for (const end of [j, last]) {
        const p = fold(end, a), q = fold(end, b);
        m.quad(p, q, [q[0], -0.06, q[2]], [p[0], -0.06, p[2]], hem);
      }
    }
    for (let j = 0; j < 60; j++) {
      const cord = j % 10 === 0 ? { ...milk, tint: 0x7986a0, glow: 0.32 } : j % 5 ? { ...milk, tint: 0xfbe9cf, glow: 0.54 } : pearl;
      const w = j % 5 ? 0.025 : 0.043;
      tube(m, ts.map(t => at(j, t)), w, cord, { n: 4, caps: false });
    }
  }
}

/** A quarter turn in the iron. Round off the corner that hid the roofs
 * from the door. The worn part of the tread runs on to the hooks. */
function landing(m: Mason) {
  const n = 20, iron = { ...k.iron, tint: 0x546582, glow: 0.31, cell: 99 },
    worn = { tint: [0xffe5be, 0xffe5be, 0x69788c, 0x69788c], glow: [0.33, 0.33, 0, 0] };
  const at = (i: number, u: number, y = 18): P => {
    const a = i / n * Math.PI / 2;
    return [-25.4 + 4.1 * u * Math.sin(a), y, 0.52 - 4.46 * u * Math.cos(a)];
  };
  for (let i = 0; i < n; i++) {
    const a = (u: number, y = 18) => at(i, u, y),
      b = (u: number, y = 18) => at(i + 1, u, y);
    for (const radius of [0.28, 0.88, 0.97]) {
      const rim = (t: number) => at(t, radius, 18.005);
      m.bar(rim(i), rim(i + 1), radius === 0.97 ? 0.056 : 0.027, bronze, 6);
    }
    if (i % 2 === 1) m.bar(a(0.925), a(0.925, 18.05), 0.081, bronze, 8, 0.057);
    m.tri(a(0), b(0.28), a(0.28), iron);
    m.quad(b(0.55), a(0.55), a(0.28), b(0.28), iron, undefined, worn);
    m.quad(a(0.55), b(0.55), b(0.88), a(0.88), iron, undefined, worn);
    m.quad(a(0.88), b(0.88), b(1), a(1), iron);
    m.quad(b(1, 17.6), a(1, 17.6), a(1), b(1), iron);
    m.tri(a(0, 17.6), a(1, 17.6), b(1, 17.6), iron);
  }
  m.quad(at(0, 1, 17.6), at(0, 0, 17.6), at(0, 0), at(0, 1), iron);
  m.quad(at(n, 0, 17.6), at(n, 1, 17.6), at(n, 1), at(n, 0), iron);
  for (const [x, z] of [[-24.66, -3.62], [-22.04, -1.61]])
    m.box(x, 17.1, (z + 0.36) / 2, 0.42, 0.5, 0.36 - z, iron, 't');
}

/** The two end standards carry the top beam. A hank of spare warp
 * comes off each bobbin to the jaws of the last knot. */
function standards(m: Mason, x: number, high: number) {
  const z = 22.98;
  for (const s of [-1, 1]) {
    const u = x + s * 10.4;
    const axle = (y: number): P => [u, y, z];
    m.bar(axle(-0.16), axle(27.27), 0.41, { ...gunmetal, solid: 'metal', cell: 4 }, 12, 0.29);
    for (const y of [0.18, 7.2, 19.08, 26.83]) m.bar(axle(y - 0.14), axle(y + 0.14), 0.64, bronze, 12);
    m.bar(axle(7.34), axle(19), 0.72, pearl, 16, 0.64);
    for (let i = 0; i <= 18; i++) {
      const v = i / 18, y = 7.53 + 11.22 * v, r = 0.75 - 0.08 * v;
      m.bar(axle(y - 0.1), axle(y + 0.08), r, i % 3 ? milk : bronze, 12);
      const a: P = [u, y, z - r + 0.04];
      const b: P = [x + s * (2.57 + v * 0.31), high - 0.45 + v * 0.29, z + 0.02];
      const yarn: P[] = [];
      for (let j = 0; j <= 8; j++) {
        const t = j / 8;
        yarn.push([a[0] + (b[0] - a[0]) * t, y + (b[1] - y) * t - (1.62 + v) * 4 * t * (1 - t), a[2] + t * (b[2] - a[2])]);
      }
      tube(m, yarn, i % 3 ? 0.046 : 0.085, i % 3 ? milk : pearl, { n: 4, caps: false });
    }
    m.bar([x + s * 2.62, high - 0.69, z], [x + s * 2.62, high + 0.09, z], 0.36, gunmetal, 10);
    m.bar([x + s * 2.62, high - 0.08, z], [x + s * 2.62, high + 0.16, z], 0.43, bronze, 10);
  }
}

export function shed(m: Mason, r: Kit) {
  r.daylight();
  landing(m);
  const door = r.doors['re-7'], x = door.at[0], high = door.high + 0.86;
  windows(m, x, high);
  race(m, x, high);
  standards(m, x, high);
  // Worn paint on the post beside the lit clock.
  frame(m, r, 0x847874);
  // The old north bar is bare. Hang the hooks outside the western
  // shoulder of the warp, between the two cross members.
  m.box(-20.37, 26.98, -12.37, 3.1, 0.61, 21.39, pearl);
  m.box(-23, 27.03, -2, 3.5, 0.44, 0.44, pearl);
  m.box(-24.5, 26.99, 10.48, 0.42, 0.52, 24.96, pearl);
  m.box(0.1, 26.98, 22.96, 49.8, 0.73, 0.74, pearl);
  beam(m, [-20.45, 27.26, -2], [-21, 27.26, 22.96], 0.4, 0.56, pearl);
  // A lifting eye at each end of the hammock's fall. The hauling part
  // is on the track side of the hooks, clear of the hooks themselves.
  for (const [x, z] of [[-18.55, 9.4], [-20.1, -0.42]]) {
    beam(m, [-24.5, 26.9, z], [x + 0.4, 26.9, z], 0.47, 0.45, gunmetal);
    beam(m, [-20.7, 27.25, z - 1.24], [x, 26.78, z], 0.22, 0.27, pearl);
    for (const s of [-1, 1]) m.bar([x, 26.57, z + 0.09 * s], [x, 26.57, z + 0.2 * s], 0.38, bronze, 12);
    m.bar([x, 26.57, z - 0.09], [x, 26.57, z + 0.09], 0.29, gunmetal, 12);
    for (let j = 0; j < 3; j++) m.bar([x, 26.21 - 0.095 * j, z], [x, 26.11 - 0.095 * j, z], 0.18 - 0.03 * j, milk, 7);
  }
  // Two suspenders catch the ends of the landing's bearers.
  for (const [u, v, a] of [[-24.66, 0.11, -24.5], [-24.66, -3.57, -20.95]]) {
    m.bar([u, 17.3, v], [a, 27.25, v], 0.107, { ...gunmetal, solid: 'metal' }, 8);
    m.bar([u, 17, v], [u, 18.24, v], 0.2, bronze, 10);
  }
  for (const s of [-1, 1]) {
    // Each side of the eye gathers six groups of ends. Leave air
    // between the groups so the skyline still reads from the high stair.
    const edge = s < 0 ? -20.94 : 24.46;
    const point = (u: number, v: number): P => {
      const a = s < 0 ? 1.46 - 0.34 * u : 1.25 * (1 - u);
      const start = x + s * 7.72 * Math.cos(a);
      // A high guide turns the west bank of ends up over the sight
      // line from the door. It hangs from the long member above.
      const lift = s < 0 ? 3.4 * Math.min(8 * v, (1 - v) / 0.875) : 0;
      return [
        start + (x + s * 1.82 + (edge - x - s * 1.82) * u - start) * v,
        (high + 9.1 * Math.sin(a)) * (1 - v) + 27.18 * v + lift - (s < 0 ? 0.42 : 2.1 + u) * Math.sin(v * Math.PI),
        -23.28 + 46.24 * v,
      ];
    };
    if (s < 0) {
      const head = point(1, 0.125), foot = point(0, 0.125);
      m.bar(head, foot, 0.184, bronze, 12);
      for (const end of [head, foot]) {
        const top: P = [end[0], 27.25, end[2]];
        m.bar(end, top, 0.083, gunmetal, 8);
        m.bar(end, [end[0], end[1] + 0.32, end[2]], 0.232, gunmetal, 10);
      }
      beam(m, [-20.35, 27.25, head[2]], [foot[0] + 0.4, 27.25, foot[2]], 0.39, 0.55, pearl);
    }
    for (let j = 0; j < 6; j++) {
      const a = j / 6, b = a + 0.154;
      for (let l = 0; l < 8; l++) {
        const p = l / 8, q = (l + 1) / 8;
        m.quad(point(a, p), point(b, p), point(b, q), point(a, q),
          { ...k.net, tint: j % 2 ? 0xfff3dd : 0xb5cae3, glow: 0.68, cell: 8 },
          [[0, p * 24], [1.4, p * 24], [1.4, q * 24], [0, q * 24]]);
      }
      for (let i = 0; i <= 9; i++) {
        const u = a + (b - a) * i / 9;
        const pts = Array.from({ length: 9 }, (_, l) => point(u, l / 8));
        tube(m, pts, i === 0 ? 0.114 : 0.036, i === 0 ? pearl : milk, { n: 4, caps: false });
      }
    }
  }
}

/** A hooked end folded back under the tread, with its riveted cheek
 * on the outside of the turn so the inside stays clear for the jump. */
export function hookStep(m: Mason, x: number, y: number, z: number) {
  m.box(x, y - 0.4, z, 3, 0.4, 2.2, { ...k.iron, tint: 0x5b7084, glow: 0.36 }, '',
    { ...k.wood, tint: 0xffdba9, glow: 0.44 });
  for (const side of [-1, 1]) {
    const f = z + side * 0.955;
    tube(m, [[x - 1.3, y - 0.04, f], [x - 1.3, y - 0.48, f], [x - 0.96, y - 0.79, f],
      [x + 0.94, y - 0.55, f], [x + 1.38, y - 0.36, f], [x + 1.38, y - 0.08, f]], 0.127, gunmetal);
    m.box(x, y - 0.06, f, 3.03, 0.072, 0.135, bronze);
    for (const p of [-1.32, 1.32]) m.bar([x + p, y, f], [x + p, y + 0.046, f], 0.085, gunmetal, 8);
  }
  m.bar([x - 1.3, y, z], [x - 1.3, y + 0.34, z], 0.21, bronze, 10, 0.13);
  m.bar([x - 1.3, y - 0.45, z - 1.03], [x - 1.3, y - 0.45, z + 1.03], 0.185, bronze, 10);
}
