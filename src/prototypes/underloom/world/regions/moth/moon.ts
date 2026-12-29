/**
 * The Moon Room: somebody's black velvet cloak, spread out from wall to wall, and in it one round hole as big as a house. The light that comes in by that
 * lies on the floor like a pond. The moths think it is the moon. It is the lamp on Selvage's heddle.
 */
import type { Shape } from '../../types';
import { blend, crescent, drapes, eaten, gather, once, outside, skin, steps, WOOL, type Hole } from './coats';
import { CLIMB } from './jumper';
import { chimney, deco, draped, k, land, mix, outdoors, post, red, smooth, spline, swell, tau, track, tube, type Coat, type P } from './wood';

/** The hole: how far along the east side, how high its middle, how big. And where what comes in by it lies. */
export const MOON = { z: -4.4, y: 10.6, r: 6.9 },
  POND = { x: -1.6, z: 0.6, r: 6.6 };
const INK = 0x10142a,
  VELVET = 0x2c3866,
  RIM = 0xc8dcf0;

/** The clasp: where it hangs on the west side, and how big. */
const CLASP = { x: -14.9, y: 10.4, z: -2.9, r: 4.1 };
function clasp(m: Parameters<Shape>[0], r: Parameters<Shape>[1]) {
  const { x, y, z, r: R } = CLASP,
    N = 28,
    // It looks at the way up from the latch, and a little down.
    n: P = [0.93, -0.2, 0.31],
    side: P = [0.316, 0, -0.949],
    up: P = [n[1] * side[2] - n[2] * side[1], n[2] * side[0] - n[0] * side[2], n[0] * side[1] - n[1] * side[0]],
    on = (a: number, w: number, out: number): P => [0, 1, 2].map((i) => [x, y, z][i] + (side[i] * Math.cos(a) + up[i] * Math.sin(a)) * w + n[i] * out) as P,
    // Pearl: what is in it goes round once from the cold end to the rose one.
    pearl = (a: number, w: number) => blend(blend(0xa8c4e8, 0xe8c8dc, 0.5 + 0.5 * Math.sin(a * 2 + w * 1.7)), 0xf4fbff, smooth(0.9, 0.35, w / R)),
    rows: [w: number, out: number][] = [[0.05, 0.1], [R * 0.3, 0.14], [R * 0.62, 0.3], [R * 0.8, 0.5], [R * 0.86, 0.86], [R * 0.96, 0.9], [R * 1.03, 0.62], [R, 0]];
  for (let j = 1; j < rows.length; j++)
    for (let i = 0; i < N; i++) {
      const [a, b] = [(i / N) * tau, ((i + 1) / N) * tau],
        [[w, o], [W, O]] = [rows[j - 1], rows[j]],
        lit = (v: number) => (j < 4 ? mix(1.15, 0.55, smooth(0.1, 0.8, v / R)) : 0.36),
        normal = (v: number): P => {
          const dy = W - w, dr = o - O, l = Math.hypot(dy, dr);
          return n.map((f, k) => (f * dy + dr * (side[k] * Math.cos(v) + up[k] * Math.sin(v))) / l) as P;
        },
        c4 = [pearl(a, w), pearl(a, W), pearl(b, W), pearl(b, w)];
      m.quad(on(a, w, o), on(a, W, O), on(b, W, O), on(b, w, o), { tex: WOOL, solid: false, cell: 99 }, ([[a, w], [a, W], [b, W], [b, w]] as const).map(([v, l]): [number, number] => [(Math.cos(v) * l) / 5, (Math.sin(v) * l) / 5]), { nor: [normal(a), normal(a), normal(b), normal(b)], tint: c4, glow: [lit(w), lit(W), lit(W), lit(w)] });
    }
  // It is sewn on by two cords, and they go up into the folds.
  for (const s of [-1, 1]) tube(m, [on(Math.PI / 2 + s * 0.5, R * 0.94, 0.5), on(Math.PI / 2 + s * 0.34, R * 1.5, 0.2), on(Math.PI / 2 + s * 0.2, R * 2.6, -0.7)], () => 0.2, deco({ tex: 'twist', tint: 0x7088c0, uv: 1 }), { n: 6 });
  // A second moon when seen from the latch, until the four holes and
  // the crossed cord show the scale of the button holding the cloak.
  for (const s of [-1, 1]) {
    for (const t of [-1, 1]) {
      const hole = steps(0, 15, 1).map((i) => {
        const u = s + 0.45 * Math.cos(i * tau / 16), v = t + 0.45 * Math.sin(i * tau / 16);
        return on(Math.atan2(v, u), Math.hypot(u, v), 0.34);
      });
      m.poly(hole, deco({ tint: INK, double: true }));
    }
    const a = Math.atan2(s, 1);
    tube(m, spline([on(a, 1.43, 0.28), on(a, 1.16, 0.68), on(a, 0, 0.88 + s * 0.18), on(a + Math.PI, 1.16, 0.68), on(a + Math.PI, 1.43, 0.28)], 18), 0.17, deco({ tex: 'twist', tint: 0x5260a2, uv: 0.6 }), { n: 8 });
  }
  const mid = on(0, 0, 0.6);
  r.halo(mid[0], mid[1], mid[2], 0xe8f4ff, 9, 0.55, 0.05);
  m.lamp(mid[0] + 2.4, mid[1], mid[2] + 1, 0xd0e2ff, 13, 1.6);
}

export const moonroom: Shape = (m, r) => {
  outdoors(r);
  const s = swell(r),
    way = track([[-18.4, 0, -8.7], [-10, 0, -5.4], [-1.6, 0, 0.8], [9, 0, 9], [18.4, 0, 11.3]], 3.2),
    pond = (x: number, z: number) => Math.hypot((x - POND.x) / 1.35, z - POND.z) / POND.r,
    rough = draped([way], (x, z) => Math.max(0, s(x, z, 8)) * 0.8 + 2.6 * smooth(11, 17, Math.max(Math.abs(x), Math.abs(z))), 2),
    ground = once((x, z) => rough(x, z) * smooth(0.85, 1.5, pond(x, z)) * mix(1, 0.3, smooth(5, 2, Math.hypot(x - 7.4, z + 12)))),
    shone = (x: number, z: number) => smooth(1.04, 0.88, pond(x, z));
  land(m, r, ground, {
    step: 1,
    uv: 4,
    dry: true,
    coat: () => ({ tex: WOOL, solid: 'cloth', foot: 0 }),
    soft: (x, z, _y, lean) => {
      const on = smooth(2.4, 0.8, way.at(x, z).off),
        p = shone(x, z);
      return { tint: blend(blend(blend(0x4c5c94, INK, smooth(0.4, 1.4, lean) * 0.7), 0x9cb0dc, on * 0.5), 0xc4dcff, p), glow: 0.03 + 0.95 * p };
    },
  });

  // (Something under it at its edges, where it doesn't quite reach the sides.)
  r.floor({ tex: 'plain', tint: 0x1c2444, solid: 'cloth', cell: 12 }, { y: -0.12 });
  m.box(0, -0.8, 0, 35.7, 0.6, 35.7, { tex: 'plain', tint: 0x1c2444, solid: 'cloth', cell: 12 }, 'b');

  /* The cloak: folds of it on three sides, and on the east it has been pulled flat, and there is the hole. */
  const dark = (_x: number, y: number) => blend(VELVET, INK, smooth(3, 24, y)),
    back: Coat = { tex: 'plain', tint: 0x080a16, solid: 'cloth', cell: 9 },
    bite = (a: number) => 1 + 0.016 * Math.sin(a * 5 + 1) + 0.014 * Math.sin(a * 11) + 0.012 * Math.sin(a * 23 + 2),
    around = (x: number, y: number) => Math.hypot(x - MOON.z, y - MOON.y) / (MOON.r * bite(Math.atan2(y - MOON.y, x - MOON.z)));
  for (const side of ['n', 's', 'w'] as const) drapes(m, r, side, { top: 27, over: ground, behind: back, tex: WOOL, uv: 4, deep: 1.1, every: 1.2, rows: 4, tint: dark, glow: (_x, y) => 0.02 + 0.07 * smooth(8, 0, y) });
  // The wall behind it only up to the top of the door, or one could get in behind the cloth; above that there is nothing but the day.
  r.wall('e', back, { to: r.doors['mo-13'].at[1] + r.doors['mo-13'].high + 0.02 });
  // (Seen from inside, along the east side runs from north to south.)
  drapes(m, r, 'e', {
    own: ['mo-13'], top: 27,
    over: ground,
    tex: WOOL,
    uv: 4,
    deep: 0.5,
    swing: 0.2,
    every: 0.85,
    rows: 0.85,
    keep: (x, y) => (around(x, y) - 1) * MOON.r,
    holes: [{ u: 11.4, v: 19.4, r: 0.9 }, { u: 8.6, v: 22, r: 0.45 }, { u: -13.6, v: 17.6, r: 0.6 }],
    tint: (x, y) => blend(dark(x, y), RIM, smooth(1.42, 1.02, around(x, y)) ** 2 * 0.85),
    glow: (x, y) => 0.02 + 0.5 * smooth(1.42, 1.02, around(x, y)) ** 2,
  });
  // Fold both sides of the opening into one continuous dark roll.
  const shutter = r.doors['mo-13'], h = shutter.high, w = shutter.wide / 2, z = shutter.at[2];
  const turn = (v: number): P[] => {
    const edge = w + 0.29 + v;
    return [[17.48, -0.16, z - edge - 0.32], [17.32, h * 0.49, z - edge],
      [17.34, h + 0.17, z - edge], [17.38, h + 0.66 + v, z - w * 0.65],
      [17.36, h + 0.48 + v, z], [17.36, h + 0.66 + v, z + w * 0.65],
      [17.34, h + 0.17, z + edge], [17.32, h * 0.49, z + edge], [17.46, -0.16, z + edge + 0.31]];
  };
  for (const v of [0, 0.42]) {
    tube(m, spline(turn(v), 34), 0.27, deco({ tex: WOOL, tint: v ? 0x28345a : 0x536790, glow: 0.12 }), { n: 8 });
  }
  tube(m, spline(turn(0.22), 34).map(([x, y, u]): P => [x - 0.21, y, u]), 0.052,
    deco({ tex: 'twist', tint: RIM, glow: 0.36 }), { n: 5 });
  // What is left of the edge: loose ends all round it, bright against the dark.
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * tau + Math.sin(i * 3) * 0.06,
      R = MOON.r * 1.01,
      long = 0.5 + 0.7 * Math.abs(Math.sin(i * 7.3)),
      p = (d: number, down: number, out: number): P => [17.1 - out, MOON.y + Math.sin(a) * (R - d) - down, MOON.z + Math.cos(a) * (R - d)];
    if (p(0, 0, 0)[1] < 3.6) continue;
    tube(m, [p(-0.2, 0, 0.1), p(long * 0.5, long * 0.1, 0.2), p(long, long * 0.5, 0.1)], (t) => 0.07 * (1 - t * 0.7), deco({ tex: 'twist', tint: 0x9cb0d8, uv: 0.6, glow: 0.4 }), { n: 4, caps: false });
  }
  const stars: Hole[] = [{ u: -9, v: -8, r: 0.5 }, { u: -4, v: 9, r: 0.35 }, { u: 5, v: -11, r: 0.6 }, { u: 9, v: 5, r: 0.4 }, { u: -13, v: 4, r: 0.35 }, { u: 1, v: -2, r: 0.4 }, { u: 13, v: 12, r: 0.45 }],
    trunks: [x: number, z: number, waist: number, crown: number][] = [[-11.6, 3.4, 1.4, 4.4], [2.6, 13.4, 1.6, 4], [-3, -13.6, 1.3, 3.8], [14, 6.4, 1, 2.6]],
    roof = (x: number, z: number) => 26.6 - trunks.reduce((a, [X, Z, , w]) => a + 2.2 * Math.exp(-(((x - X) ** 2 + (z - Z) ** 2) / (w * w))), 0) - 1.2 * Math.abs(Math.sin(x * 0.27)) + 0.4 * Math.sin(z * 0.4);
  r.ceiling({ tex: 'plain', tint: 0xdce8f4, glow: 1.1, solid: false, cell: 99 }, { y: 28 });
  eaten(m, steps(-17.7, 17.7, 1.8), steps(-17.7, 17.7, 1.8), (x, z) => [x, roof(x, z), z], (x, z) => outside(stars, x, z), () => ({ tex: WOOL, solid: 'cloth', cell: 99 }), (x, z) => [x / 4, z / 4], { tint: () => 0x1a2244, glow: () => 0.03 });
  for (const [x, z, waist, crown] of trunks) gather(m, x, ground(x, z) - 0.5, z, roof(x, z) + 0.3, waist, { crown, foot: 2.1, over: ground, lobes: 6, tex: WOOL, uv: 4, tint: (t) => blend(0x2c3866, 0x161c38, t), glow: () => 0.02 });

  // From where the lamp is. It has a long way to come, so the hole lies on the floor as it is.
  const from: P = [17.4, MOON.y, MOON.z],
    dir = [from[0] - POND.x, from[1], from[2] - POND.z],
    far = 3.4;
  m.lamp(POND.x + dir[0] * far, dir[1] * far, POND.z + dir[2] * far, 0xe8f4ff, 170, 5);
  m.lamp(POND.x, 5, POND.z, 0xc4dcff, 20, 1.6);
  m.lamp(14, 11, -2, 0xb8d0f8, 13, 1.4);
  post(m, r, 14.6, ground(14.6, 13.8), 13.8, { h: 3 });
  post(m, r, -14.4, ground(-14.4, -11.2), -11.2, { h: 3 });
  k.lanternPost(m, r, -8.4, ground(-8.4, 9), 9, { kind: 'post', h: 2.6 });
  r.halo(17, MOON.y, MOON.z, 0xe8f4ff, 13.5, 0.7, 0.05);
  // Whoever comes in below the hole, by the latch, has it over their shoulder. What they see is the clasp of the cloak, mother of pearl, with the moon in it.
  clasp(m, r);
  r.mark('moonbeam', POND.x, 0, POND.z);
  r.mark('bed', -10.6, ground(-10.6, 8) + 0.05, 8, 2.2);

  // The mark from the pocket again, over the latch home.
  crescent(m, (u, v) => [17.04 - 0.06 * Math.cos(4 * v), 5.91 + v, 11.3 + u]);
  // Pale binding on the cut edge of the cloak.
  for (const s of [-1, 1]) {
    const edge = steps(0, 1, 1 / 32).map((u): P => {
      const a = -Math.PI / 2 + Math.PI * u;
      return [16.88, MOON.y + Math.sin(a) * (MOON.r + 0.28), MOON.z + s * Math.cos(a) * (MOON.r + 0.28)];
    });
    tube(m, edge, 0.18, deco({ tex: 'silk', tint: 0xbad0ec, glow: 0.49, uv: 1.2 }), { n: 7 });
  }
  for (const [x, z] of [[-15.1, -8], [15.5, 11.5]]) m.lamp(x, 2.4, z, 0xffcca0, 12, 2.6);

  // The loose side of the cloak sweeps round from the clasp. Its silk
  // lining turns out as it rises to the Eye, leaving both jumping faces clear.
  const scallop = spline([[-15, 10.5, -3.9], [-13.1, 6.3, -7.8], [-9.4, 3.3, -11.6], [-5, 2.95, -12.1], [-0.3, 4, -12.9], [2.3, 5.1, -12.55], [3.84, 7.4, -12.2], [5.12, 8.5, -12.16]], 44),
    course = scallop.map((_, i) => i),
    train = (i: number, t: number): P => {
      const [x, y, z] = scallop[i], billow = 0.26 * Math.sin(0.82 * i + t) + 0.21 * Math.cos(i * 0.32);
      return [x - (1 - t) * Math.sin(i * 0.14), mix(Math.min(y - 0.72, mix(5.4, -0.15, smooth(-12.6, -10, x))), y, t), z + billow * (1 - t) - (1 - t) ** 4 * 2.5];
    };
  skin(m, train, course, [0, 0.13, 0.31, 0.53, 0.71, 0.77, 0.86, 0.91, 1], { tex: 'herringbone', solid: 'cloth', double: true }, { sampled: true, uv: (i, t) => [i / 4, t * 3], tint: (i, t) => blend(t > 0.75 && t < 0.9 ? 0x95b5e5 : VELVET, INK, 0.27 + 0.26 * Math.sin(i * 0.82 + t)), glow: (_, t) => 0.04 + 0.26 * t });
  tube(m, scallop, 0.22, deco({ tex: 'twist', tint: RIM, uv: 1.2, glow: 0.38 }), { n: 9 });
  for (let i = 0; i < course.length - 1; i += 2) m.bar(train(i, 0.81), train(i + 1, 0.81), 0.064, deco({ tex: 'twist', tint: 0xffe6b4, glow: 0.64 }), 5);
  // Beyond the Eye the same fold lies doubled back against the east wall.
  const corner = spline([[9.55, 9.52, -12.2], [11.4, 8.75, -11.88], [13.3, 5.88, -10.6], [15.46, 4.48, -8.46], [17.71, 3.52, -5.4]], 20);
  skin(m, (i, v) => {
    const [x, y, z] = corner[i];
    return [x + 0.45 * (1 - v), mix(-0.15, y, v), z + Math.sin(i * 1.4 + v) * 0.26 * (1 - v)];
  }, corner.map((_, i) => i), [0, 0.3, 0.55, 0.86, 1], { tex: 'herringbone', solid: 'cloth', double: true }, { sampled: true, tint: (i, v) => blend(VELVET, RIM, (0.4 + 0.22 * Math.sin(i * 1.4 + v)) * v), glow: (_, v) => 0.33 * v, uv: (i, v) => [i / 4, v * 3] });
  tube(m, corner, 0.21, deco({ tex: 'twist', tint: RIM, uv: 1.2, glow: 0.48 }), { n: 9 });
  m.lamp(-10.2, 4.8, -9.6, 0x96c6ff, 13, 3.4);

  // An eye on a button, high up between two folds that stand by themselves; and what the ladder looks like, once more.
  const cloth: Coat = { tex: WOOL, tint: 0x5c70a8, solid: 'cloth', uv: 4, cell: 2.4 };
  for (const [x, w, h] of [[9.5, 2.2, 9.6], [5.3, 1.2, 8.6]] as const) {
    m.box(x, 0, -14.4, w, h, 4.4, cloth, 'b', { ...cloth, tint: 0x9cb0dc });
    // The velvet rounds over at each end. Turn just the binding over the flat top.
    const a = w * 0.49, clothEdge = deco({ tex: WOOL, tint: 0x8296c8, uv: 2.8 });
    for (const s of [-1, 1]) {
      const z = -14.4 + s * 2.2;
      m.lathe(x, 0, z, [[0, a], [h - a, a], [h - a * 0.55, a * 0.9], [h - a * 0.15, a * 0.52], [h + 0.02, a * 0.08]], 12, clothEdge);
      tube(m, [[x + s * a, h - 0.095, -16.6], [x + s * a, h - 0.095, -12.2]], 0.105, deco({ tex: 'twist', tint: 0x849ad4, uv: 0.8 }), { n: 6 });
    }
  }
  // The pale side comes round the toe in a single pleat. When the cloak
  // lies flat again the two bindings will be one long silver edge.
  for (const [x, w, h] of [[9.5, 2.2, 9.6], [5.3, 1.2, 8.6]]) {
    const tip = (u: number, v: number): P => {
      const a = u * 1.42, width = w * (0.51 + 0.03 * Math.sin(11 * v) + 0.06 * (1 - v));
      return [x + width * Math.sin(a), h * v - 0.08, -12.17 + width * Math.cos(a) + 0.22 * (1 - v) * Math.cos(a * 3) + 0.04];
    };
    const rows = steps(0, 1, 1 / 16);
    skin(m, tip, steps(-1, 1, 0.1), rows, deco({ tex: 'heather' }), { sampled: true, uv: (u, v) => [u * w / 2, v * 4], tint: (u) => blend(0x48588e, 0xc4d5ff, 0.5 + 0.48 * Math.cos(u * 4)), glow: (_, v) => 0.12 + 0.56 * v });
    for (const e of [-1, 1]) {
      const start = rows.map((v) => tip(0.69 * e, v));
      tube(m, [...start, [x + e * w * 0.44, h - 0.06, -12.08], [x + e * w * 0.44, h - 0.06, -16.55]], 0.112, deco({ tex: 'twist', tint: RIM, glow: 0.31 }), { n: 7 });
    }
    tube(m, steps(-1, 1, 0.1).map((u) => tip(u, 1)), 0.15, deco({ tex: 'silk', tint: RIM, glow: 0.29 }), { n: 8 });
  }
  for (const [x, e] of [[5.92, 1], [8.38, -1]]) {
    const at = (y: number, z: number): P => [x, y, -13.6 + e * z];
    const edge = (y: number, s: number) => at(y, s * (0.88 + 0.12 * Math.cos(2.3 * y)));
    for (const s of [-1, 1]) tube(m, steps(0.15, 8.48, 0.26).map((y) => edge(y, s)), 0.082, deco({ tex: 'twist', tint: CLIMB, glow: 0.7 }), { n: 6 });
    for (let i = 0; i < 12; i++) {
      const y = 0.6 + i * 0.68;
      tube(m, [edge(y, -1), [x + e * 0.11, y - 0.13, -13.6], edge(y + 0.12 * Math.cos(i), 1)], 0.064, deco({ tex: 'silk', tint: CLIMB, glow: 0.74 }), { n: 6 });
    }
  }
  chimney(m, [5.96, 0, -13.4], [8.34, 0, -13.4], 8.6);
  // (Buttons that are solid throw you. This one is only sewn on, and what one stands on is flat.)
  m.clip(9.5, 9.6, -14.4, 1.7, 0.2, 1.7, 'cloth');
  k.button(m, 9.5, 9.62, -14.4, 2.1, { thread: red, solid: false });
  // A second one on its edge behind it, and light on it: from the bed it looks as if somebody up there was looking back.
  k.button(m, 9.55, 9.5, -15.98, 2.6, { yaw: -0.42, tilt: 1.22, solid: false });
  m.lamp(8.6, 11.8, -14, 0xffdca8, 9, 1.3);
  m.lamp(7.1, 4, -13, 0x9cf4cc, 9, 1.8);
  r.mark('mo-notion-eye', 9.5, 10, -14.4);
  for (let i = 0; i < 6; i++) r.mark('moth', POND.x + 4 + i * 1.6 + Math.sin(i) * 1.5, 4 + i * 1.3, POND.z - 0.6 + Math.cos(i) * 2);
};
