/** From the Snarl's hall to the gate of Selvage: Knot Hall, the Slipway, the Toll Road. */
import type { Shapes } from '../../types';
import { socket } from '../../kits/joinery';
import { boards, c, dark, k, marks, net, oak, planks, road, type Coat, type Mason, type P, type ShapeKit } from './bits';
import { cart, festoon, milestone, outside, perched, thicket, verge } from './dress';
import { coiled, SIGNAL } from './knot';
import { slip } from './slip';

const trim: Coat = { ...dark, solid: false }, pale: Coat = { ...oak, solid: false };

/** The yard has put out its canvas to dry. The foot of each length blows out, the head is pegged to the sill. `firm`: one can get at it, so it holds, and it is laced to the wall down both sides. */
function awning(m: Mason, x: number, end: number, high: number, long: number, out: number, tint: number, firm = false) {
  const n = Math.ceil((end - x) * 4),
    point = (i: number, t: number): P => {
      const u = i / n, a = c.mix(x, end, u),
        fold = Math.sin(a * 2.56 + 0.8 * Math.sin(a * 1.15) + t) + 0.28 * Math.sin(a * 5 - t);
      return [a + 0.16 * Math.sin(t * 3.7 + x) * t, high - t * long - 0.55 * Math.sin(Math.PI * u) * t + fold * 0.07 * t,
        -17.03 + (0.17 + t * 0.51) * fold + out * (1 - (1 - t) ** 3) + 0.36 * Math.sin(t * 3.14)];
    },
    rows = [0, 0.12, 0.33, 0.56, 0.60, 0.65, 0.69, 0.9, 1];
  m.box((x + end) / 2, high - 0.08, -17.24, end - x - 0.24, 0.21, 1.02, trim);
  for (let i = 0; i < n; i++) {
    for (let j = 1; j < rows.length; j++) {
      const [a, b] = [rows[j - 1], rows[j]],
        hem = j === 6 || j === 8,
        cloth: Coat = { tex: 'rag', tint: hem ? 0x526458 : tint, cell: 99, solid: firm && 'cloth', double: true },
        uv = (k: number, v: number): [number, number] => [(k * (end - x)) / n / 2.4, v * long / 2.4];
      m.quad(point(i, b), point(i + 1, b), point(i + 1, a), point(i, a), cloth, [uv(i, b), uv(i + 1, b), uv(i + 1, a), uv(i, a)]);
    }
    const [a, b, d] = point(i, 1), h = 0.34 + 0.3 * (1 + Math.sin(i * 2.9));
    m.card(a, b - h, d, 0.46, h + 0.07, i * 0.05, { tex: 'threads', tint, cell: 99 });
    if (i % 4 === 1) m.box(...point(i, 0), 0.11, 0.25, 0.38, pale);
  }
  if (firm)
    for (const i of [0, n])
      for (let j = 1; j < rows.length; j++) {
        const [p, q] = [point(i, rows[j - 1]), point(i, rows[j])];
        m.quad([q[0], q[1], -17.3], q, p, [p[0], p[1], -17.3], { tex: 'rag', tint: c.shade(tint, 0.8), cell: 99, solid: 'cloth', double: true }, [[0, q[1] / 2.4], [(q[2] + 17.3) / 2.4, q[1] / 2.4], [(p[2] + 17.3) / 2.4, p[1] / 2.4], [0, p[1] / 2.4]]);
      }
}

/** From the landing a loose end leads up over the spools. Its other end is still wound on the last one. */
function landing(m: Mason, r: ShapeKit) {
  const floor: Coat = { tex: 'plank', tint: 0xad9681, solid: 'wood', cell: 1.2, uv: 3 };
  m.box(15.7, -0.59, -14.6, 9.6, 0.59, 5.68, { ...oak, tint: 0x5c4e42 }, 'b', floor);
  m.box(17.3, -0.23, -17.7, 3.3, 0.24, 0.62, floor, 'b');
  for (const x of [11.28, 20.1]) {
    c.beam(m, [x, -0.26, -17.4], [x, -0.26, -11.55], 0.54, 0.61, trim);
    k.cord(m, [x, -0.12, -11.65], [x + (x > 15 ? 1.2 : -1.2), 3.78, -8.99], { r: 0.14 });
    k.cord(m, [x, 0, -17.2], [x, 9.9, -17.5], { r: 0.12 });
  }
  verge(m, [11.2, 0, -17.2], [15.5, 0, -17.2], { hang: 0 });
  verge(m, [20.3, 0, -17], [20.3, 0, -12], { out: Math.PI / 2, hang: 0.4 });
  // A rail on both sides, where there is nothing but air. Over it, for whoever wants to see what is down there.
  for (const x of [11, 20.34]) c.railing(m, [[x, 0, -16.7], [x, 0.02, -9.2]], { tint: 0xb8a078, gap: 2.4 });
  const spool = (x: number, y: number, z: number, h: number, w: number, dyed = false) => {
    const hub: Coat = { ...boards, tint: 0xbba283, foot: 0, cell: 99, uv: 2.3 };
    c.turned(m, x, y, z, [[0, w], [0.2, w], [0.26, w * 0.78], [h - 0.26, w * 0.78], [h - 0.2, w], [h, w]], 16, hub, { caps: 'top', cap: { ...floor, tint: 0xf4d39e, glow: 0.18 } });
    const yarn: Coat = { tex: 'roving', tint: dyed ? SIGNAL : 0xc9b48e, glow: dyed ? 0.38 : 0.06, solid: false, uv: 1.6 };
    c.turned(m, x, y, z, [[0.22, w * 0.81], [0.35, w * 0.92], [h - 0.34, w * 0.95], [h - 0.22, w * 0.84]], 16, yarn, { caps: false });
    if (dyed) {
      const turns = c.ring(x, y + 0.39, z, w * 0.921, { n: 80, turns: 5, rise: h - 0.78, grow: 0.03 });
      c.tube(m, turns, 0.039, { ...yarn, tex: 'twist', tint: 0x48b596, glow: 0.29 }, { n: 4 });
    }
    c.turned(m, x, y, z, [[h + 0.016, 0.25], [h + 0.017, 0.21]], 12, trim, { caps: 'top' });
  };
  // A bearer across the gap, let into the beam. The stacked pairs stand on these.
  for (const x of [11.32, 12.68, 14.78, 16.1, 18.4, 19.9]) c.beam(m, [x, -0.24, -12.4], [x, -0.24, -8.87], 0.4, 0.47, pale);
  // Gangboards over the bearers, from the landing to the beam: nobody who runs in at the door goes down between the two. They are newer than
  // the floor, and lie the other way about, a little proud of it, no two the same length.
  for (let i = 0, x = 10.92; x < 20.4; i++) {
    const w = Math.min(20.52 - x, 0.74 + ((i * 7) % 5) * 0.09), near = -11.52 + ((i * 5) % 4) * 0.09;
    m.box(x + w / 2, -0.17, (near - 9.02) / 2, w - 0.035, 0.2 + ((i * 3) % 4) * 0.006, near + 9.02 < 0 ? -9.02 - near : 0.1, { ...floor, tint: c.shade(0xc8a878, 0.86 + ((i * 5) % 7) * 0.035), uv: 2.2 }, 'b');
    for (const z of [-11.2, -9.5]) for (const s of [-0.2, 0.2]) m.box(x + w / 2 + s, 0.03 + ((i * 3) % 4) * 0.006, z, 0.05, 0.012, 0.05, c.deco({ tex: 'iron', tint: 0x4a4038 }), 'b');
    x += w;
  }
  spool(12.4, 0, -13.2, 1.4, 1.2);
  for (const x of [12, 15.44]) {
    spool(x, 0, -10.6, 1.4, 1.1);
    spool(x, 1.4, -10.6, 1.3, 1.05, x > 13);
  }
  spool(16.5, 0, -13.4, 1.4, 1.26, true);
  c.tube(m, c.spline([[16.52, 0.52, -14.55], [16.8, 0.12, -14.64], [17.2, 0.05, -14.83], [18.13, 0.05, -14.9], [18.4, 0.05, -15.4], [18.15, 0.05, -15.82], [17.86, 0.05, -15.88]], 25), 0.045, { tex: 'twist', tint: SIGNAL, glow: 0.32, solid: false }, { n: 6 });
  // The last of the canvas lies over the beam beside the jump.
  const hanging: P[] = [[19.1, 4.56, -6.84], [19, 4.83, -8.2], [19, 4.76, -9.05], [19, 4.53, -9.32], [19.12, 3.5, -9.51], [19, 2.6, -9.46], [19.13, 2.32, -9.49], [19.14, 2.18, -9.52], [19.1, 1.89, -9.59], [19.01, 1.47, -9.69]];
  const at = ([x, y, z]: P, i: number): P => [x + i * 0.23, y + 0.05 * Math.sin(i * 0.7), z + Math.sin(i * 1.21 + y) * 0.09];
  for (let i = -8; i < 8; i++) {
    for (let j = 1; j < hanging.length; j++) {
      const a = hanging[j - 1], b = hanging[j], stripe = j === 6 || j === 8 || i === -7 || i === 6;
      m.quad(at(a, i), at(a, i + 1), at(b, i + 1), at(b, i), { tex: 'rag', double: true, solid: false, tint: stripe ? 0xffe3ad : SIGNAL, glow: 0.36, cell: 99 });
    }
    const [x, y, z] = at(hanging[hanging.length - 1], i);
    m.card(x, y - 0.39, z, 0.4, 0.46, i * 0.05, { tex: 'threads', tint: 0xf2d899, cell: 99 });
  }
  festoon(m, r, [19.4, 4.4, -17.5], [13.55, 6.6, -8.7], 0.7, 1.5);
  m.box(13.55, 4.18, -8.7, 0.17, 2.56, 0.17, dark, 'b');
  k.light(m, r, 18.8, 0, -12.35, { kind: 'post', yaw: -1, power: 2.7, reach: 9 });
}

/** A watch room between the two masonry towers, with its round amber window over the door. */
function gatehouse(m: Mason, r: ShapeKit, z: number) {
  const wood = trim, tile = { ...pale, tint: 0x50685e }, plaster = c.deco({ tex: 'roving', tint: 0xe1cb9e });
  // Work facing out over the road. Splayed knees under the projecting floor, a curved roof above.
  m.at(39.95, 10, z, -Math.PI / 2, () => {
    m.box(0, 4.88, 0.95, 7.3, 2.6, 1.87, plaster);
    m.box(0, 4.49, 1.31, 8.3, 0.4, 1.86, wood);
    m.tri([-3.64, 7.47, 1.87], [3.64, 7.47, 1.87], [0, 10.36, 1.87], plaster);
    for (const side of [-1, 1]) {
      for (const x of [1.42, 3.47]) m.box(x * side, 4.84, 1.91, 0.23, 2.92, 0.21, wood);
      c.beam(m, [1.47 * side, 4.93, 1.98], [3.4 * side, 7.3, 1.98], 0.18, 0.21, wood);
      c.beam(m, [2.05 * side, 2.25, 0.48], [2.87 * side, 4.62, 2.12], 0.32, 0.36, wood);
      c.beam(m, [0, 10.3, 1.96], [3.72 * side, 7.34, 1.96], 0.28, 0.32, wood);
      const slope = [[0, 10.67], [1.55, 8.98], [3.28, 7.83], [4.75, 7.41]];
      for (let i = 1; i < slope.length; i++) {
        const [[x, y], [X, Y]] = [slope[i - 1], slope[i]];
        c.beam(m, [x * side, y, 1.48], [X * side, Y, 1.48], 2.94, 0.37, tile);
        c.beam(m, [x * side, y - 0.16, 2.98], [X * side, Y - 0.16, 2.98], 0.24, 0.3, wood);
      }
    }
    m.box(0, 7.37, 1.95, 7.55, 0.21, 0.19, wood);
    m.box(0, 7.52, 1.96, 0.26, 2.94, 0.21, wood);
    const disc = (radius: number, depth: number, coat: Coat) => m.poly(Array.from({ length: 24 }, (_, i): P =>
      [radius * Math.cos(i * Math.PI / 12), 6.14 + radius * Math.sin(i * Math.PI / 12), depth]), coat);
    disc(1.22, 2.06, wood);
    disc(1.01, 2.1, c.deco({ tex: 'plain', tint: 0xffc983, glow: 0.9 }));
    for (const s of [-1, 1]) {
      m.box(0.33 * s, 5.16, 2.17, 0.09, 1.97, 0.1, wood);
      m.box(0, 6.14 + 0.33 * s, 2.19, 1.95, 0.1, 0.1, wood);
    }
  });
  r.halo(37.65, 16.14, z, 0xffbf68, 5, 0.38, 0.08);
}

/** The shade is hauled tight at the corners, full in the middle and fraying along its eastern edge. */
/** Beside the road, not in it: a cleat bolted to the edging of the great beam for a post to stand on, and an iron round the post and back to the edging. `side`: 1 south, -1 north. */
const EDGE = 4.62 + 0.345;
function stirrup(m: Mason, x: number, side: number, w: number) {
  const iron = c.deco({ tex: 'iron', tint: 0x736755 }),
    z = (out: number) => -4 + side * (EDGE + out);
  m.box(x, 2.85, z(w * 0.55), w + 0.34, 0.28, w * 1.1 + 0.12, c.deco(trim));
  c.beam(m, [x, 2.9, z(w * 0.9)], [x, 2.36, z(-0.1)], w * 0.8, 0.2, c.deco(trim));
  for (const y of [3.36, 3.94]) {
    m.box(x, y, z(0.02), w + 0.62, 0.12, 0.05, iron);
    m.box(x, y, z(w / 2 + 0.02), w + 0.07, 0.12, w + 0.09, iron);
    for (const s of [-1, 1]) m.box(x + s * (w / 2 + 0.2), y + 0.03, z(0.06), 0.06, 0.06, 0.05, { ...iron, tint: 0xa89a80 });
  }
}
function shade(m: Mason, r: ShapeKit) {
  const arch = (u: number, v: number): P => [
    5.6 - v * 8.4 + 0.35 * Math.sin(u * Math.PI) * (1 - v),
    9.9 + 1.45 * Math.cos(u * Math.PI / 2) - 1.4 * Math.sin(v * Math.PI) + 0.18 * Math.cos(u * 15) * Math.sin(v * Math.PI) - u * 0.7,
    -4 + u * (5 - 0.5 * Math.sin(v * Math.PI)),
  ];
  for (const end of [0, 1]) {
    const edge = Array.from({ length: 19 }, (_, i) => arch(i / 9 - 1, end));
    c.tube(m, edge, 0.19, pale, { n: 8 });
    for (const side of [-1, 1]) {
      // Its trees stand on the great beam's shoulders, outside the road, and lean in over it.
      const top = arch(side, end), foot: P = [top[0] - 0.46, 3.05, -4 + side * (EDGE + 0.2)];
      c.beam(m, foot, top, 0.34, 0.38, dark);
      stirrup(m, foot[0], side, 0.38);
      c.beam(m, c.mixP(foot, top, 0.62), arch(side * 0.6, end), 0.21, 0.19, pale);
      k.cord(m, top, [foot[0] - 3.8, 4.39, -4 + side * 4.44], { r: 0.06 });
    }
    if (!end) festoon(m, r, arch(-0.87, 0), arch(0.87, 0), 1.45, 1.4);
  }
  for (let i = -18; i < 18; i++) {
    const u = i / 18, v = (i + 1) / 18;
    for (let j = 0; j < 12; j++) {
      const a = j / 12, b = (j + 1) / 12;
      m.quad(arch(u, a), arch(u, b), arch(v, b), arch(v, a), {
        tex: 'rag', tint: i % 5 === 0 ? 0x889271 : 0xc6b683, solid: false, double: true, cell: 99, glow: 0.12,
      }, [[u * 2, a * 3], [u * 2, b * 3], [v * 2, b * 3], [v * 2, a * 3]]);
    }
    const [x, y, z] = arch(u, 0), h = 0.38 + 0.74 * u * u;
    m.card(x, y - h, z, 0.48, h, 1.57 + Math.sin(i) * 0.32, { tex: 'threads', tint: 0xbfb188, cell: 99 });
  }
}

const shapes: Shapes = {
  /* 44 x 24 x 44. In at the south, y 0; out at the west, y 18, by what the Snarl leaves hanging. */
  knot: coiled,

  /* 64 x 36 x 24. A race for shuttles, on trestles. A cage takes you up over all of it from the east door, and then you run it. */
  slipway: slip,

  /* 80 x 44 x 36, open. The toll beam from the Post to the town; world/frame.ts makes both. Its top is at y 4, z -9..1. */
  tollroad(m, r) {
    const gate = r.doors['th-gate'].at,
      inn = r.doors['th-5'].at,
      TOP = 4;
    r.mist(0, -65, 12, 150, 62, 150, 0x8faa9f, 0.071);
    r.mist(16, 0, 0, 86, 54, 80, 0xe2cf99, 0.0016);
    landing(m, r);
    // Jambs come forward of the weatherboards. A light left on, to find the way back.
    for (const x of [15.46, 19.14]) m.box(x, 0, -17.39, 0.6, 4.34, 0.56, trim);
    m.box(17.3, 3.64, -17.38, 4.9, 0.62, 0.7, pale);
    k.light(m, r, 17.3, 3.99, -17.12, { kind: 'wall', reach: 7, power: 1.5 });
    // What the Slipway looks like from here: boards on posts, with the wood growing down over them.
    m.at(17, 0, -17.95, 0, () => outside(m, 45.6, -0.5, 9.8, [[inn[0] - 17, 0, 4.2, 3.6]], 0x6d7058));
    // The shipwrights' windows, under the eaves.
    for (const [x, y, lit] of [[1.6, 5.6, 1], [6.2, 5.8, 0], [25, 5.4, 1], [30.4, 5.6, 1], [-2.6, 6.2, 0]] as const) {
      m.quad([x - 0.9, y, -17.36], [x + 0.9, y, -17.36], [x + 0.9, y + 1.5, -17.5], [x - 0.9, y + 1.5, -17.5], { tex: 'plain', tint: lit ? 0xffc468 : 0x26281f, glow: lit ? 0.95 : 0, solid: false, cell: 99 });
      for (const s of [-1, 0, 1]) m.box(x + s * 0.95, y - 0.05, -17.38, 0.12, 1.65, 0.12, c.deco({ tex: 'wetwood', tint: 0x4a3c2a }));
      m.box(x, y - 0.14, -17.24, 2.3, 0.14, 0.4, c.deco({ tex: 'wetwood', tint: 0x8a7250 }));
      for (const s of [-1, 1]) m.at(x + s * 1.4, y, -17.3, s * 0.2, () => m.box(0, 0, 0, 0.8, 1.55, 0.08, c.deco({ tex: 'wetwood', tint: 0x4f6f66 })));
      if (lit) r.halo(x, y + 0.7, -17, 0xffc468, 5, 0.4, 0.1);
    }
    for (const [x, end, y, h, d, tint] of [
      [-5.6, 0.4, 6.1, 4.3, 4.3, 0x9c997a], [0.2, 4.5, 5.4, 3.8, 4.3, 0xb7b191],
      [4.4, 9.7, 5.5, 4, 3.2, 0xcac4a3], [21.1, 27, 5.3, 3.6, 5, 0xc9c6a1],
      [26.8, 32, 5.5, 4.4, 4.5, 0xa79579], [32, 39.4, 6.1, 4.7, 5.4, 0xbcc2a5],
    ]) awning(m, x, end, y, h, d, tint, x < 10);
    // Nobody gets down between the yard's wall and the net under the road.
    m.clip(-1.9, 0.6, -17.4, 24.4, 24, 0.3, 'wood');
    // An upper valance, gathered where the windows need light.
    for (const [x, end, h] of [[-5.6, 2.9, 1.75], [3, 8, 2.1], [8.1, 14.2, 3.1], [14.3, 20.3, 2.55], [20.4, 26, 1.8], [26.1, 33, 2], [33.1, 39.5, 3.55]])
      awning(m, x, end, 9.83, h, 1.35, 0x938d67);
    // Weatherboards lap down over the hill beside the landing. Their braces take the forward pull of the canvas.
    for (const x of [11.38, 21.04]) {
      m.box(x, -0.28, -16.7, 1.2, 4.8, 0.88, trim);
      c.beam(m, [x, 2.2, -16.5], [x, 4.45, -15.55], 0.24, 0.26, pale);
      m.box(x, 4.4, -16.42, 1.26, 0.28, 2.15, pale);
    }
    // The road: thread ends in bundles as thick as a waist, laid along the beam and lashed round it, trodden to felt in the middle.
    const X0 = -21.6,
      X1 = 26.5,
      wob = (x: number) => Math.sin(x * 0.23) * 0.3,
      pts: P[] = [];
    for (let x = X0; x <= X1; x += 2.4) pts.push([x, TOP + 0.5, -4 + wob(x)]);
    road(m, pts, 9, { h: 0.5, bands: 80, cords: 1, tint: 0x9f9268, top: { tex: 'roving', uv: 2.7, cell: 1.4, tint: 0x737747 } });
    // The centre has been walked nearly white. Moss and loose cords only stand proud along the two verges.
    const hem = [0, 0.8, 1.53, 1.62, 1.78, 1.91, 2.55, 3.25],
      colours = [0xf7dfac, 0xf1d8a2, 0xb79a69, 0xe5c48c, 0x8f7955, 0x9f9b66, 0x7d8651],
      nap = (x: number, z: number): P => {
        const edge = Math.max(0, Math.abs(z) - 1.8);
        return [x, 4.554 + Math.sin(x * 0.7) * 0.02 + edge * (0.07 + 0.06 * Math.sin(x * 1.3 + z)),
          -4 + wob(x) + z + Math.sin(x * 0.6) * 0.08 + Math.sin(z * 2 + x * 0.5) * 0.05];
      };
    for (const side of [-1, 1]) {
      for (let j = 1; j < hem.length; j++) {
        const a = side < 0 ? -hem[j - 1] : hem[j], b = side < 0 ? -hem[j] : hem[j - 1];
        for (let i = 0; i < 60; i++) {
          const x = X0 + i * 0.8,
            q = [nap(x, a), nap(x + 0.8, a), nap(x + 0.8, b), nap(x, b)],
            sun = 0.5 + 0.5 * Math.sin(0.48 * x + a * 0.85);
          m.quad(q[0], q[1], q[2], q[3], { tex: 'roving', tint: c.shade(colours[j - 1], 0.92 + 0.08 * sun), glow: j <= 2 ? 0.11 : 0, solid: false, cell: 99 }, q.map(([u, , v]) => [v / 2.9, u / 2.9]));
        }
      }
      for (const [i, o] of [2.97, 3.55, 4.14].entries())
        c.tube(m, pts.map(([x, y, z], j): P => [x + (j === 0 ? -0.4 - i * 0.36 : 0), y - 0.17 + Math.sin(x * 0.4 + i * 2) * 0.06, z + side * o + Math.sin(x * 0.31 + i) * 0.09]), 0.32, { tex: 'twist', tint: [0xb3a878, 0x848455, 0x9e925e][i], solid: false, cell: 4 }, { n: 7 });
      for (let x = X0 + 3; x < X1; x += 6.1) {
        const z = -4 + wob(x);
        c.tube(m, [[x, 4.48, z + side * 2.54], [x, 4.7, z + side * 2.9], [x, 4.72, z + side * 4.25], [x, 4.48, z + side * 4.64], [x, 4, z + side * 4.65]], 0.087, { tex: 'twist', tint: 0x95744d, solid: false }, { n: 5 });
        k.tufts(m, x - 0.5, 4.59, z + side * 3.36, { n: 9, h: 0.48, r: 0.8 });
      }
      // The great beam has chamfered shoulders. Bolt the edging to them below the lashings.
      m.box(2.4, 3.21, -4 + side * 4.62, 48.12, 1.02, 0.69, { ...trim, tint: 0x726143 });
      for (let x = X0 + 2; x < X1; x += 4.8)
        m.box(x, 2.95, -4 + side * 4.93, 0.25, 1.44, 0.22, c.deco({ tex: 'iron', tint: 0x736755 }));
      verge(m, [X0, 4.4, -4 + side * 4.55], [X1, 4.4, -4 + side * 4.55], { hang: 2.4, out: side > 0 ? 0 : Math.PI });
    }
    // Milestones. They count down, and the last is not at the gate.
    for (const [x, n] of [[-18, '5'], [-9.6, '4'], [-1.2, '3'], [7.2, '2'], [19.75, '1']] as const) milestone(m, x, TOP + 0.5, -7.3 + wob(x), n, 0);
    const tar = trim, brass = c.deco({ tex: 'iron', tint: 0xe5ad50, glow: 0.09 });
    // Joist ends for a ramp to the gate, on legs that stand on the beam.
    const a: P = [26, TOP + 0.5, -4],
      b: P = [37, gate[1], gate[2]],
      n = 18;
    for (let i = 0; i < n; i++) {
      const [x, , z] = c.mixP(a, b, (i + 0.5) / n),
        y = c.mix(a[1], b[1], (i + 0.93) / n),
        w = 6.4 + ((i * 7) % 3) * 0.5;
      m.box(x, y - 0.42, z, 0.72, 0.42, w, { ...oak, tint: c.shade(0xd6b481, 0.88 + ((i * 5) % 4) * 0.07), uv: 1.4, cell: 1 });
      // A continuation of the pale strip, tacked over the nose of each step.
      m.box(x, y - 0.29, z, 0.87, 0.314, 3.1, { tex: 'roving', tint: 0xf7db9e, glow: 0.19, solid: false, cell: 0.8 }, 'eb');
      for (const side of [-1, 1]) m.box(x, y - 0.28, z + side * 1.48, 0.9, 0.33, 0.1, { tex: 'rag', tint: 0xad8052, solid: false, double: true, cell: 99 }, 'eb');
      m.box(x - 0.36, y - 0.12, z, 0.08, 0.115, w - 0.02, tar);
      for (const side of [-1, 1]) m.box(x, y - 0.43, z + side * (w / 2 - 0.33), 0.74, 0.44, 0.24, tar);
    }
    c.ramp(m, [a[0] - 0.2, a[1] - 0.3, a[2] - 2], [b[0], b[1] - 0.42, b[2] - 2], 0.4, 0.5, dark);
    c.ramp(m, [a[0] - 0.2, a[1] - 0.3, a[2] + 2], [b[0], b[1] - 0.42, b[2] + 2], 0.4, 0.5, dark);
    m.box(38.4, gate[1] - 0.6, gate[2], 3.2, 0.6, 7, { ...oak, tint: 0xbfa779, cell: 2 });
    m.box(38.47, gate[1], gate[2], 2.86, 0.025, 3.1, { tex: 'roving', tint: 0xf7db9e, glow: 0.19, solid: false, cell: 0.8 });
    for (const side of [-1, 1]) m.box(38.47, gate[1] + 0.021, gate[2] + side * 1.48, 2.8, 0.025, 0.1, { tex: 'rag', tint: 0xad8052, solid: false, double: true }, 'b');
    for (const x of [30, 34, 37.6]) for (const z of [-2.2, 0.4]) m.box(x, TOP, z - (x < 32 ? 1.2 : 0), 0.5, c.mix(a[1], b[1], Math.min(1, (x - 26) / 11)) - TOP - 0.35, 0.5, dark, 'b');
    for (const s of [-1, 1]) c.railing(m, [0, 0.35, 0.7, 1].map((t): P => [c.mix(27, 37.6, t), c.mix(5.1, b[1], t), c.mix(-3.9, b[2], t) + s * 3.1]).concat([[39.3, b[1], b[2] + s * 3.3]]), { tint: 0x8c8c70, gap: 2.6 });
    // The shutter runs in a pair of deep jambs on the end beam of the town.
    m.box(39.7, gate[1] - 1.1, 0, 0.58, 1.09, 9.6, tar);
    for (const z of [-3.6, 0.2]) c.beam(m, [39.5, 9.23, z], [35, 4, z], 0.69, 0.8, tar);
    for (const side of [-1, 1]) {
      const z = gate[2] + side * 1.94;
      m.box(39.6, gate[1], z, 0.78, 4.35, 0.72, tar);
      for (const dy of [0.1, 3.55]) m.box(39.6, gate[1] + dy, z, 0.87, 0.28, 0.85, { ...oak, solid: false });
      k.light(m, r, 39.22, gate[1] + 2.65, z, { kind: 'wall', yaw: -Math.PI / 2, reach: 7, power: 1.4 });
    }
    m.box(39.48, gate[1] + 3.94, gate[2], 0.9, 0.68, 5.6, { ...oak, solid: false });
    m.box(39.46, gate[1] + 4.61, gate[2], 1.06, 0.21, 6.2, tar);
    gatehouse(m, r, gate[2]);
    // The toll-keeper's box: shut, swept, with its brass done.
    const hut: Coat = { ...boards, tint: 0xa79f80, cell: 2 };
    m.at(23.4, TOP + 0.5, -7, 0, () => {
      m.box(0, 0, -0.2, 3, 2.5, 2, hut, 'b');
      // On four sleepers laid in the turf, with its corner posts on the front one's ends.
      for (const [x, z, w, d] of [[0, 0.87, 3.7, 0.42], [0, -1.26, 3.52, 0.3], [-1.61, -0.225, 0.3, 1.74], [1.61, -0.225, 0.3, 1.74]]) m.box(x, -0.2, z, w, w > 1 ? 0.44 : 0.37, d, { ...tar, solid: false }, 'b');
      m.box(0, 0.95, 0.86, 2.3, 0.12, 0.42, { ...oak, tint: 0xb0a883, cell: 1 });
      // A shutter across the whole hatch, with the bar dropped into its two shoes.
      m.box(0, 1.06, 0.82, 2.4, 1.18, 0.12, tar);
      for (let i = -3; i <= 3; i++) m.box(i * 0.32, 1.08, 0.91, 0.3, 1.1, 0.1, { ...pale, tint: i % 2 ? 0x626f64 : 0x57665a });
      for (const y of [1.24, 2.04]) m.box(0, y, 0.98, 2.23, 0.1, 0.1, tar);
      for (const s of [-1, 1]) m.box(s * 1.08, 1.41, 1.04, 0.13, 0.37, 0.2, tar);
      m.box(0, 1.54, 1, 2.64, 0.16, 0.14, pale);
      for (const s of [-1, 1]) {
        m.box(s * 1.43, 0, 0.8, 0.19, 2.91, 0.25, tar);
        c.beam(m, [s * 1.43, 1.87, 0.85], [s * 1.43, 2.51, 1.73], 0.14, 0.16, tar);
      }
      c.turned(m, 0.37, 1.07, 0.965, [[0, 0.093], [0.03, 0.09]], 9, brass);
      m.box(0, 0.34, 0.84, 1.12, 0.48, 0.1, tar);
      m.box(0, 0.42, 0.9, 0.96, 0.32, 0.04, brass);
      for (const x of [-0.33, -0.18, -0.04, 0.24, 0.33]) m.box(x, 0.51, 0.926, 0.044, 0.14, 0.02, tar);
      for (const s of [-1, 1]) c.beam(m, [s * 1, 2.44, 1.8], [s * 1, 2.95, -1.4], 0.12, 0.12, dark);
      c.beam(m, [0, 2.35, 2], [0, 3.45, -0.25], 4, 0.12, { ...hut, tint: 0x8a7f66 });
      c.beam(m, [0, 3.45, -0.2], [0, 2.7, -1.6], 3.96, 0.12, { ...hut, tint: 0x7c7058 });
      // Overlapping courses and a rolled ridge.
      m.box(0, 2.47, -0.2, 2.97, 0.4, 1.97, { ...hut, solid: false });
      for (const s of [-1, 1]) {
        const end: P = [0, s > 0 ? 2.35 : 2.7, s > 0 ? 2 : -1.6], ridge: P = [0, 3.45, -0.225];
        const rows = s > 0 ? 5 : 3;
        for (let i = 0; i < rows; i++) {
          const [, y, z] = c.mixP(end, ridge, i / rows), [, top, back] = c.mixP(end, ridge, (i + 1) / rows);
          c.beam(m, [0, y + 0.105, z + s * 0.075], [0, top + 0.08, back], 4.1, 0.12, { ...hut, tint: i % 2 ? 0x55716a : 0x608075, solid: false });
        }
      }
      m.bar([-2.06, 3.54, -0.225], [2.06, 3.54, -0.225], 0.16, tar, 8);
    });
    k.light(m, r, 21, TOP + 0.5, -5.4, { kind: 'post', yaw: 0.8 });
    // Half a bobbin, out of the wind.
    m.at(17.4, TOP + 0.5, -1.7, 0, () => {
      const N = 9,
        arc = (R: number): [number, number][] => Array.from({ length: N + 1 }, (_, i) => [Math.cos((i / N) * Math.PI) * R, Math.sin((i / N) * Math.PI) * R * 1.26]),
        [o, inn2] = [arc(2.14), arc(1.89)],
        stave: Coat = { tex: 'wetwood', tint: 0xa79c7a, solid: 'wood', cell: 2 };
      for (let i = 0; i < N; i++) {
        const t = { ...stave, tint: c.shade(stave.tint!, 0.82 + ((i * 5) % 4) * 0.08) };
        m.quad([o[i][0], o[i][1], 1.9], [o[i][0], o[i][1], -1.9], [o[i + 1][0], o[i + 1][1], -1.9], [o[i + 1][0], o[i + 1][1], 1.9], t);
        m.quad([inn2[i + 1][0], inn2[i + 1][1], 1.9], [inn2[i + 1][0], inn2[i + 1][1], -1.9], [inn2[i][0], inn2[i][1], -1.9], [inn2[i][0], inn2[i][1], 1.9], { ...t, tint: c.shade(t.tint, 0.6) });
        for (const s of [-1, 1]) {
          const q = [[inn2[i][0], inn2[i][1]], [o[i][0], o[i][1]], [o[i + 1][0], o[i + 1][1]], [inn2[i + 1][0], inn2[i + 1][1]]].map(([x, y]): P => [x, y, 1.9 * s]);
          m.poly(s > 0 ? q : q.reverse(), t);
        }
      }
      for (const z of [-1.3, 1.3]) c.tube(m, arc(2.2).map(([x, y]): P => [x, y, z]), 0.1, c.deco({ tex: 'iron', tint: 0x6a5648 }), { n: 5, caps: false });
      verge(m, [-0.66, 2.56, 0.4], [0.66, 2.56, 0.4], { hang: 0 });
      k.coil(m, 1.3, 0, -0.9, 1.1);
    });
    k.light(m, r, -10.4, TOP + 0.5, -0.4, { kind: 'post', yaw: Math.PI });
    r.mark('board', 23.4, TOP + 0.5, -5.8, 0);
    // The riggers' shelf on the Post, and their rungs.
    planks(m, -20.7, 10, -4, 2.8, 6);
    for (const z of [-6.4, -1.6]) c.beam(m, [-19.6, 9.6, z], [-22, 7.4, z], 0.3, 0.3, dark);
    for (let y = TOP + 1.3; y < 11; y += 0.8) c.tube(m, [[-21.7, y, -0.4], [-21.7, y, 0.7]], 0.06, { tex: 'iron', tint: 0x77726c }, { n: 5 });
    m.hold([-21.6, TOP + 0.6, 0.15], [-21.6, 11.6, 0.15], 'pole', { face: [1, 0, 0], first: 0.7, every: 0.8, wide: 1.1 });
    k.coil(m, -20.7, 10, -6, 1.2, { tint: k.hue.rust });
    k.light(m, r, -20.2, 10, -1.6, { kind: 'post', h: 1.8 });
    r.mark('page', -20.8, 10, -4);
    marks(r, 'perch', [[17.4, TOP + 2.7, -1.7], [23.4, TOP + 3, -5.6]]);
    // Under both sides something to fall into. The outer corners come back to the beam on outriggers.
    for (const x of [-11, 15]) {
      c.beam(m, [x, 3.62, 0.78], [x, 2.58, 17], 0.47, 0.58, tar);
      k.cord(m, [x, 2.6, 17], [x < 0 ? -17.6 : 9, 8.86, 1.14], { r: 0.12, tint: k.hue.old });
    }
    // A bale on the line from the outrigger to the gate, low enough to look down on the lashings.
    const hook: P = [22.6, 2.14, 9.8], line = c.deco({ tex: 'twist', tint: 0x95744d });
    for (const end of [[15, 2.6, 17], [32, 3.41, 0.76]] as P[]) c.tube(m, [end, hook], 0.095, line);
    m.at(hook[0], 0.08, hook[2], 0.74, () => {
      m.box(0, 0, 0, 2.25, 1.3, 1.61, c.deco({ tex: 'weave', tint: 0xad8652 }));
      for (const s of [-1, 1]) {
        const x = s * 0.72;
        c.tube(m, [[x, 1.3, 0.84], [x, -0.045, 0.84], [x, -0.045, -0.84], [x, 1.3, -0.84], [x, 1.32, 0.84]], 0.075, trim);
        for (const z of [-0.81, 0.81]) c.tube(m, [[x, 1.32, z], [0, 2.06, 0]], 0.055, line);
      }
    });
    net(m, 2, 1.6, 6.6, 26, 9.4, 1.2, [[-11, TOP - 0.4, 1], [15, TOP - 0.4, 1], [15, 2.6, 17], [-11, 2.6, 17]]);
    net(m, -2, 1.6, -13.4, 24, 7.6, 1.2, [[-14, 2.6, -17.6], [10, 2.6, -17.6], [10, TOP - 0.4, -9], [-14, TOP - 0.4, -9]]);
    // Each net has a rolled, stitched rim. Even edge on, one can tell what catches a fall.
    for (const [x, z, w, d] of [[2, 6.6, 26, 9.4], [-2, -13.4, 24, 7.6]]) {
      for (const s of [-1, 1]) for (const along of [true, false]) {
        const edge = Array.from({ length: 9 }, (_, i): P => {
          const t = i / 4 - 1;
          return [x + w * (along ? t : s) / 2, 1.31 - 0.25 * Math.abs(t), z + d * (along ? s : t) / 2];
        });
        c.tube(m, edge, 0.31, { tex: 'twist', tint: 0x867755, solid: false }, { n: 7 });
      }
    }
    for (const [x, z] of [[8, 1.6], [-6, 1.6], [-9, -9.8]]) {
      const edge = z > 0 ? 0.24 : -8.25;
      m.box(x, TOP + 0.1, edge, 0.32, 3.55, 0.32, tar);
      // Let into a block between the lashed cords.
      socket(m, x, TOP + 0.4, edge, 0.32, { ...oak, tint: 0x8a7450 }, { h: 0.4, out: 0.2 });
      c.beam(m, [x, TOP + 3.47, edge], [x, TOP + 3.47, z], 0.31, 0.28, tar);
      c.beam(m, [x, TOP + 2.46, edge], [x, TOP + 3.47, z], 0.18, 0.19, tar);
      k.cord(m, [x, TOP + 3.4, z], [x, 0.8, z], { r: 0.09, hold: 'pole', knots: 3 });
    }
    for (const x of [1, 12.6]) k.light(m, r, x, TOP + 0.5, -0.4, { kind: 'post' });
    // A sunshade for the carters makes the riggers' end a second stretch of road.
    shade(m, r);
    // The wood itself: cables from the Post to the walls of the town, and all that has been thrown over them. Thin over the road, thick to
    // the sides, and thinnest to the west, where one looks out.
    const kinds = 'sshscsshcw';
    thicket(m, [
      { a: [-22, 34, 1], b: [39.6, 25, 4.1], sag: 4, long: (t) => 4 + t * 11, r: 0.34, each: 3.4, kinds, trees: [[0.14, 9, 3.4], [0.33, 7, 3], [0.5, 10, 3.8], [0.68, 7, 3.2], [0.85, 9, 3.6]] },
      { a: [-22, 37, 1], b: [39.6, 29, 4.1], sag: 3, long: (t) => 5 + t * 9, r: 0.3, each: 4, gaps: 0.3, kinds, trees: [[0.24, 17, 4.6], [0.44, 13, 4], [0.6, 20, 4.4], [0.77, 14, 4]] },
      { a: [-22, 31, -10], b: [39.6, 26, -3.5], sag: 4, long: (t) => 5 + t * 8, r: 0.34, each: 3.4, kinds, trees: [[0.24, 6, 3], [0.47, 9, 3], [0.72, 6, 3], [0.9, 8, 3]] },
    ]);
    // The trees grow down from a pair of spars lashed to the gate towers.
    for (const z of [-3.5, 4.1]) {
      m.bar([39.61, 14.35, z], [39.61, 29.65, z], 0.34, tar, 8, 0.22);
      for (const y of [20.1, 24.9, 26.1, 29]) c.turned(m, 39.61, y, z, [[0, 0.41], [0.28, 0.41]], 9, c.deco({ tex: 'twist', tint: 0xc6ac7d }));
    }
    // A short second lift from the gate to the uprights, with loose cords trailing downwards.
    for (const z of [-3.5, 4.1]) {
      c.beam(m, [39.5, 14.8, z], [39.25, 18.2, z * 0.58], 0.32, 0.46, trim);
      k.cord(m, [39.6, 23, z], [37.15, 17.45, z], { r: 0.1 });
    }
    // The riggers' street goes up the Post, not along anything: five doors, one above another, and a sixth round the north side.
    for (const [x, y, z, yaw, o] of [
      [-24.6, 5.2, 2.1, 0, { w: 4.8, tint: 0xb99a66, roof: 0x9a4f38 }],
      [-30.4, 9.4, 2.1, 0, { w: 4.4, d: 3, tint: 0x9c8a6a, roof: 0x6f7a4c }],
      [-24.4, 13.2, 2.1, 0, { w: 4.4, d: 4.2, h: 3.8, tint: 0xc7a873, roof: 0x55707c }],
      [-29.6, 18.6, 2.1, 0, { w: 5, d: 3.2, tint: 0xa88a5c, roof: 0x9a4f38, lit: false }],
      [-24.2, 23.4, 2.1, 0, { w: 4, d: 3.4, tint: 0xb99a66, roof: 0x9a4f38 }],
      [-25.4, 15.4, -10.1, Math.PI, { w: 5, d: 4, tint: 0xb08e60, roof: 0x9a4f38 }],
      [-26, 21.6, -10.1, Math.PI, { w: 4.2, d: 3.2, tint: 0xc7a873, roof: 0x55707c }],
    ] as const) perched(m, r, x, y, z, yaw, o);
    for (const [x, z, y0, y1] of [[-27.4, 2.24, 5, 9.2], [-27.3, 2.24, 9.6, 13.2], [-27, 2.24, 13.6, 18.4], [-26.8, 2.24, 18.8, 23.2]] as const) {
      for (const s of [-0.32, 0.32]) m.bar([x + s, y0, z], [x + s, y1 + 0.8, z], 0.05, c.deco({ tex: 'wetwood', tint: 0x6a553a }), 4);
      for (let y = y0 + 0.4; y < y1 + 0.6; y += 0.62) m.bar([x - 0.32, y, z], [x + 0.32, y, z], 0.04, c.deco({ tex: 'wetwood', tint: 0x8a7250 }), 4);
    }
    // Their hoist, with a bale on it that has been on its way up for some time, and their washing.
    c.beam(m, [-23.4, 28.6, 1], [-17.4, 30, 1], 0.4, 0.5, dark);
    k.cord(m, [-17.8, 29.7, 1], [-17.8, 16.4, 1], { r: 0.06, tint: 0x8a7a58 });
    m.box(-17.8, 14.8, 1, 2.2, 1.6, 1.8, { tex: 'weave', tint: 0xc05a48, solid: false, cell: 1.4, uv: 0.8 });
    const dry = c.sag([-24.2, 17.6, 5.2], [-17.8, 16, 1], 0.7, 8);
    c.tube(m, dry, 0.04, c.deco({ tex: 'twist', tint: 0xd8d0b4 }), { n: 4 });
    for (const [i, tint] of [0xe8e2cc, 0xc05a48, 0xe8e2cc, 0x6f8fb0, 0xd9b45a].entries()) {
      const [a, b] = [dry[i + 1], dry[i + 2]].map((p): P => [c.mix(dry[i + 1][0], p[0], 0.8), p[1], c.mix(dry[i + 1][2], p[2], 0.8)]);
      m.quad([a[0], a[1] - 1.5 - (i % 3) * 0.4, a[2] + 0.2], [b[0], b[1] - 1.5 - (i % 2) * 0.5, b[2] + 0.2], b, a, { tex: 'weave', tint, solid: false, double: true, cell: 1.4 });
    }
    // A winch house on two sleepers let into the Post, carried at the far end by stays.
    m.box(-28, -0.5, 14.7, 7.38, 0.78, 0.48, tar);
    for (const x of [-31.46, -24.54]) {
      m.box(x, -0.61, 8.3, 1.08, 0.55, 13, tar);
      k.cord(m, [x, 26.2, 1.85], [x, 0.12, 14.7], { r: 0.16, tint: k.hue.old });
    }
    perched(m, r, -28, 0.36, 9.6, 0, { w: 5.4, d: 5, h: 4.2, tint: 0xa98c5e, roof: 0x55707c, stands: true });
    // A line of lamps along the south side, all the way to the gate. By the sunshade it is tied to one of the trees that hold that up.
    const post = (x: number, y: number, z: number, h: number) => (m.box(x, 3.05, z, 0.34, y + h - 3.05, 0.34, dark, 'b'), stirrup(m, x, 1, 0.34), [x, y + h - 0.1, z] as P),
      at = -4 + EDGE + 0.18,
      poles = [post(-17.6, TOP + 0.5, at, 4.6), [-2.95, TOP + 4.8, 1.06] as P, post(9, TOP + 0.5, at, 4.6), post(25.4, TOP + 0.5, at, 4.8), [39.36, 14.39, gate[2] + 2.6] as P];
    for (let i = 1; i < poles.length; i++) festoon(m, r, poles[i - 1], poles[i], 1.3);
    // Half a load, left where the news reached it. Nobody remembers which news.
    cart(m, 2.8, TOP + 0.5, -1.7, 0.24);
    for (const p of [[17.3, 0, -15], [14, 0, -13], [12, 2.7, -10.6], [10, 4.5, -5], [18, 4.5, -4], [25, 4.5, -3.6], [31, 7.2, -2], [37, 10, 0.3]] as P[]) r.mark('farthing', ...p);
  },
};
export default shapes;
