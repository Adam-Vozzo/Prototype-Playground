/** The first pair of sounding boards open like wings into the Nave. */
import { boards, deco, k, marble, timber, type Coat, type Kit, type Mason, type P } from './office';

const brass = deco({ tex: 'washedoak', tint: 0xffd482, glow: 0.56 });
const lining = deco({ ...timber, tint: 0x735346, glow: 0.23 });
const oak = deco({ ...timber, tint: 0xb4845d, glow: 0.31 });
const dark = deco({ ...timber, tint: 0x41303a, glow: 0.19 });
const blue = deco({ tex: 'greyfelt', tint: 0x55748e, glow: 0.43 });

export function crossing(m: Mason, r: Kit, wall: Coat) {
  const q = r.doors['ha-4'], nave = q.face === 'e', half = q.wide / 2;
  m.at(...q.at, q.yaw, () => {
    // Close the two spandrels against the same curve used by the joinery.
    // The two linings butt together at the middle of the wall.
    const outline = q.plan.outline!;
    const lip = (j: number, w: number, z: number): P => {
      const [x, y] = outline[j];
      // On the Nave side the shoulder carries the cut gallery post.
      return [x * (half + w), y * (q.high + (nave ? 2.45 : 1.5) * w), z];
    };
    for (let j = 1; j < outline.length; j++) {
      const a = lip(j - 1, 0, 0.6), b = lip(j, 0, 0.6);
      if (a[0] !== b[0]) {
        const left: P = [a[0], q.high, 0.6], right: P = [b[0], q.high, 0.6];
        if (a[1] === q.high) m.tri(a, b, right, wall);
        else if (b[1] === q.high) m.tri(a, b, left, wall);
        else m.quad(a, b, right, left, wall);
      }
      const fold = (w: number, z: number, v: number, depth: number, coat: Coat) =>
        m.quad(lip(j - 1, w, z), lip(j, w, z), lip(j, v, depth), lip(j - 1, v, depth), coat);
      fold(0, 0, 0, 0.68, { ...timber, tint: 0xa37654, glow: 0.38, cell: 2 });
      fold(0, 0.68, 0.07, 0.84, lining);
      fold(0.07, 0.84, 0.15, 0.91, brass);
      fold(0.15, 0.91, 0.44, 1.08, blue);
      fold(0.44, 1.08, 0.64, 0.59, { ...blue, tint: 0x8dabb8 });
    }
    sill(m, half, nave);
    if (nave) {
      for (const s of [-1, 1]) wing(m, s);
    } else {
      m.box(0, -0.28, 0.3, q.wide, 0.28, 0.6, timber, 'tns');
      m.lamp(0, 5.6, 1.5, 0xffecb7, 9, 2);
    }
  });
}

/** The old strip of felt, still only 2.6 m. The brass that holds it
 * down is rubbed almost smooth where everybody walks. */
function sill(m: Mason, half: number, nave: boolean) {
  const floor = nave ? { ...marble, tint: 0xb6a9ba, glow: 0.23 } : { ...boards, tint: 0xd5e8f6, glow: 0.27 };
  const strip = (x0: number, x1: number, y: number, z0: number, z1: number, coat: Coat) =>
    m.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], coat);
  strip(-half, -1.3, 0, 0, 0.6, floor);
  strip(1.3, half, 0, 0, 0.6, floor);
  strip(-1.3, 1.3, 0, 0, 0.6, k.felt);
  if (nave) {
    strip(-1.3, 1.3, 0.025, 0.6, 3, k.felt);
    return;
  }
  const wear = (x: number) => Math.min(1, Math.abs(x) / 1.55);
  const edge = (x: number, t: number): P => [x, (0.024 + 0.032 * wear(x)) * (1 - t * t), 0.56 + t * 0.21];
  const cuts = [-half, -1.55, -0.93, 0, 0.93, 1.55, half];
  for (let i = 1; i < cuts.length; i++) {
    const a = cuts[i - 1], b = cuts[i], worn = wear((a + b) / 2);
    for (let t = -1; t < 1; t += 0.5) {
      m.quad(edge(a, t), edge(a, t + 0.5), edge(b, t + 0.5), edge(b, t),
        Math.abs(t + 0.25) > 0.5 ? lining : { ...brass, glow: 0.82 - worn * 0.46 });
    }
  }
}

/** Four fluted boards in one case. The seam of each board is also
 * the start of the next, from the stone bench up to the lobed crown. */
function wing(m: Mason, s: number) {
  const stone = { ...marble, tint: 0x827687, glow: 0.32 };
  const block = (x: number, y: number, width: number, height: number, depth: number, coat: Coat) =>
    m.box(s * (x + width / 2), y, 0.59 + depth / 2, width, height, depth, coat, 'nb');
  block(4.02, 0, 5.49, 0.19, 1.18, stone);
  block(4.09, 0.19, 5.31, 0.49, 1.04, { ...stone, tint: 0x63576c });
  block(4.04, 0.68, 5.42, 0.13, 1.13, { ...stone, tint: 0xb2a5a0 });
  block(4.22, 0.81, 5.07, 0.19, 0.95, lining);
  const face = (a: P, b: P, c: P, d: P, coat: Coat) =>
    s > 0 ? m.quad(a, b, c, d, coat) : m.quad(b, a, d, c, coat);
  const heights = [8.32, 8.44, 7.07, 5.43, 3.48];
  for (let i = 0; i < 4; i++) {
    const point = (u: number, t: number, z?: number): P => {
      const crown = heights[i] * (1 - u) + heights[i + 1] * u + 0.7 * Math.sin(u * Math.PI);
      const x = 4.3 + (i + u) * (1.04 + 0.43 * t) + t * 0.13;
      return [s * x, 0.97 + (crown - 0.97) * t, z ?? 1.33 - t * 0.31 + Math.sin(u * Math.PI) * 0.18];
    };
    for (let j = 0; j < 4; j++) {
      const a = j / 4, b = (j + 1) / 4;
      face(point(a, 0), point(b, 0), point(b, 1), point(a, 1),
        { ...blue, tint: [0x56738f, 0x769cba, 0x8bafc4, 0x608199][j] });
      // The return runs right into the plaster, with a dark rebate behind.
      face(point(a, 1), point(b, 1), point(b, 1, 0.58), point(a, 1, 0.58), oak);
      face(point(a, 1, 0.68), point(b, 1, 0.68), point(b, 1.027, 0.612), point(a, 1.027, 0.612), dark);
      face(point(a, 1.027, 0.612), point(b, 1.027, 0.612), point(b, 1.034, 0.59), point(a, 1.034, 0.59), dark);
    }
    m.bar(point(0, 0), point(0, 1), 0.068, brass, 6);
    if (i === 0) face(point(0, 0, 0.58), point(0, 0), point(0, 1), point(0, 1, 0.58), lining);
    if (i === 3) {
      face(point(1, 0), point(1, 0, 0.58), point(1, 1, 0.58), point(1, 1), lining);
      m.bar(point(1, 0), point(1, 1), 0.085, brass, 6);
    }
  }
  m.lamp(4.5 * s, 3.4, 3, 0xffe3b7, 8, 1.4);
}

/** An open stall has its pearl set into the outer cheek. Its roof is
 * a single pleated hood, with a golden face towards each room. */
export function openStall(m: Mason, out: number) {
  m.box(0, 0, -0.45, 1.68, 0.5, 0.87, k.wood, 'b', { ...k.felt, tint: k.hue.plum });
  m.bar([-0.83, 1.1, -0.14], [0.83, 1.1, -0.14], 0.045, brass, 6);
  m.box(out * 0.9, 0, -0.45, 0.18, 2.52, 1.69, { ...timber, tint: 0x724b41 }, 'tb');
  const disc = (angle: number, x: number, radius: number): P =>
    [out * x, 1.55 + radius * Math.cos(angle), -0.45 + radius * Math.sin(angle)];
  const pearl = deco({ tint: 0xffedc9, glow: 0.83, double: true });
  for (let i = 0; i < 16; i++) {
    const a = i * Math.PI / 8, b = (i + 1) * Math.PI / 8;
    m.tri(disc(0, 0.7, 0), disc(a, 0.78, 0.65), disc(b, 0.78, 0.65), pearl);
    m.quad(disc(a, 0.78, 0.65), disc(a, 0.74, 0.73), disc(b, 0.74, 0.73), disc(b, 0.78, 0.65), { ...pearl, tint: 0xc49358, glow: 0.48 });
    m.quad(disc(a, 0.74, 0.73), disc(a, 0.82, 0.78), disc(b, 0.82, 0.78), disc(b, 0.74, 0.73), { ...pearl, tint: 0x885532, glow: 0.36 });
  }
  m.box(-out * 0.84, 0, -0.46, 0.2, 0.23, 1.68, lining, 'b');
  for (const z of [-1.12, 0.2]) {
    m.box(-out * 0.84, 0, z, 0.16, 2.52, 0.16, oak, 'tb');
    m.box(-out * 0.84, 2.23, z, 0.23, 0.26, 0.23, brass);
  }
  m.box(-out * 0.84, 1.04, -0.46, 0.134, 0.12, 1.32, lining);
  m.box(0, 2.48, -0.45, 2.14, 0.21, 1.85, lining);
  m.box(0, 2.69, -0.45, 2.24, 0.085, 1.94, brass);
  const hem = (i: number, s: number, t: number): P => {
    const a = (i - 5) * 0.231;
    return [(1.05 + 1.04 * t) * Math.sin(a), 2.774 + t * (0.21 + (1.3 + 0.13 * (i % 2)) * Math.cos(a)),
      -0.45 + s * (0.85 + t * (0.08 + (i % 2) * 0.21))];
  };
  for (let i = 0; i < 10; i++) {
    for (const s of [-1, 1]) {
      const a = s > 0 ? i : i + 1, b = a + s;
      m.quad(hem(a, s, 0), hem(b, s, 0), hem(b, s, 1), hem(a, s, 1),
        deco({ tex: 'greyfelt', tint: i % 2 ? 0xffd655 : 0xffac19, glow: 1.12 }),
        [[0.14, 0.22], [0.22, 0.22], [0.32, 0.72], [0.09, 0.72]]);
      m.bar(hem(a, s, 1), hem(b, s, 1), 0.047, brass, 5);
    }
    m.quad(hem(i, 1, 1), hem(i + 1, 1, 1), hem(i + 1, -1, 1), hem(i, -1, 1), oak);
  }
  for (const i of [0, 10])
    m.quad(hem(i, -1, 0), hem(i, 1, 0), hem(i, 1, 1), hem(i, -1, 1), { ...blue, tint: 0x9d6a37, double: true });
}
