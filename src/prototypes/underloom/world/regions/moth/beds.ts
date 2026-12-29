/**
 * The Mushroom Beds: a leg of somebody's corduroy trousers, lying where it was dropped, and farmed. Its ribs are the furrows. It is night above it,
 * and what light there is comes up from the crop and from the water between the rows; one walks down over the knee, where it has been patched.
 */
import type { Shape } from '../../types';
import { blend, drapes, eaten, gather, laid, once, outside, skin, steps, stitching, WOOL, type Hole } from './coats';
import { deco, draped, hung, k, land, mix, outdoors, post, red, smooth, spline, swell, track, tube, type Coat, type P } from './wood';

const RIB = 3.6,
  TEAL = 0x3e8084,
  NIGHT = 0x12303e,
  LIT = 0xa8d8b8,
  PATCH = 0xe08496;
/** The knee: its middle, half its size, and how it was sewn on. */
const KNEE = { x: 9.4, z: 6.6, half: 4.6, turn: 0.3 };

export const garden: Shape = (m, r) => {
  outdoors(r);
  const down = track([[22.4, 8, 3.3], [19, 7.7, 3.3], [14.6, 6.3, 5.4], [10, 5, 9.8], [3, 3.2, 13], [-6, 1, 11], [-8.4, 0.3, 4], [-3.7, 0.17, -2], [-3.7, 0.17, -17], [-3.7, 0, -19], [-3.7, 0, -20.4]], 3),
    west = track([[-3.7, 0.17, -11], [-12, 0.17, -12.6], [-19, 0.17, -12.7], [-21, 0, -12.7], [-22.4, 0, -12.7]], 3),
    ways = [down, west],
    s = swell(r),
    raw = draped(ways, (x, z) => s(x, z, 9) * 0.5, 2.4),
    off = once((x, z) => Math.min(down.at(x, z).off, west.at(x, z).off)),
    rib = (x: number) => (0.5 + 0.5 * Math.cos((x / RIB) * Math.PI * 2)) ** 0.75,
    // Trodden flat where people go, and in front of the doors.
    ground = once((x, z) => {
      // Away from the way it falls at once, as a lap does, so that one sees the rows from the door.
      const field = smooth(mix(-1, 7.6, smooth(1.4, 3.6, off(x, z))), -3.4, z),
        free = smooth(1.5, 3.2, off(x, z)) * smooth(-19, -16.6, z);
      return mix(raw(x, z), 0, field * smooth(1.2, 2.4, off(x, z))) + rib(x) * free * mix(0.5, 0.85, field) + 0.075 * free * (1 + Math.sin(z * 1.84 + x));
    }),
    // The crop: on the ribs, as they stand.
    crop: { x: number; z: number; w: number; lit: boolean }[] = [];
  let n = 0;
  for (const i of [-4, -3, -2, 0, 1, 2, 3, 4])
    for (let z = -15.6; z < -4; z += 2.3) {
      if (off(i * RIB, z) < 2) continue;
      crop.push({ x: i * RIB, z, w: 0.8 + ((n * 37) % 10) * 0.13, lit: n % 3 === 0 });
      n++;
    }
  const by = (x: number, z: number) => crop.reduce((v, c) => Math.max(v, c.w * Math.exp(-(((x - c.x) ** 2 + (z - c.z) ** 2) / 2.6))), 0),
    knee = (x: number, z: number) => {
      const [a, b] = [x - KNEE.x, z - KNEE.z],
        [u, v] = [a * Math.cos(KNEE.turn) + b * Math.sin(KNEE.turn), b * Math.cos(KNEE.turn) - a * Math.sin(KNEE.turn)];
      return KNEE.half - Math.max(Math.abs(u), Math.abs(v));
    };
  land(m, r, ground, {
    step: 0.9,
    x: [-21.6, 21.6],
    uv: 2,
    dry: true,
    coat: (x, z) => ({ tex: knee(x, z) > 0 ? 'herringbone' : 'corduroy', solid: 'cloth', foot: 0 }),
    soft: (x, z, y, lean) => {
      const on = smooth(2.4, 0.7, off(x, z)),
        low = z < -3 ? rib(x) : 0.6,
        f = by(x, z);
      const base = blend(blend(NIGHT, TEAL, 0.35 + 0.5 * low + 0.2 * (y / 8)), NIGHT, smooth(0.6, 1.6, lean) * 0.5);
      return { tint: blend(blend(knee(x, z) > 0 ? blend(base, PATCH, 0.9) : base, LIT, on * 0.6), 0xffb088, f * 0.6), glow: 0.03 + f * 0.24 + (knee(x, z) > 0 ? 0.12 : 0) + on * 0.15 };
    },
  });
  // Sewn on in a hurry, with big stitches.
  const corner = (a: number, b: number): P => [KNEE.x + a * Math.cos(KNEE.turn) - b * Math.sin(KNEE.turn), 0, KNEE.z + a * Math.sin(KNEE.turn) + b * Math.cos(KNEE.turn)],
    e = KNEE.half - 0.5,
    free = (x: number, z: number) => off(x, z) > 0.3;
  stitching(m, laid(r, ground, { step: 0.9, x: [-21.6, 21.6] }), [corner(-e, -e), corner(e, -e), corner(e, e), corner(-e, e), corner(-e, -e)], { side: 0, tint: 0xf0d8c8, wide: 0.24, every: 1.8, free });

  /* Round it: more of the same, going up into the dark. */
  const dusk = (_x: number, y: number) => blend(0x3c7c80, 0x0e2430, smooth(0, 15, y) ** 0.7),
    back: Coat = { tex: 'plain', tint: 0x0a1820, solid: 'cloth', cell: 9 };
  for (const [side, nibbles] of [['n', [[13, 12.4, 0.3], [14, 13.6, 0.18]]], ['s', [[-11, 15, 0.34], [4, 13, 0.24]]], ['w', [[2, 13, 0.3], [9, 15, 0.22]]], ['e', []]] as ['n' | 's' | 'e' | 'w', [number, number, number][]][])
    drapes(m, r, side, { top: 23, over: ground, behind: back, tex: 'corduroy', uv: 2.2, deep: 1.1, every: 1.1, rows: 3.6, round: 3, tint: dusk, glow: (_x, y) => 0.03 + 0.1 * smooth(7, 0, y), nibbles });
  const trunks: [x: number, z: number, waist: number, crown: number][] = [[-19.3, 6, 1.3, 2.1], [18, -5.6, 1.3, 3], [17, 14, 1.4, 3.6], [-15.6, 16, 1.2, 2.8], [4.4, 17, 1.1, 2.6]],
    stars: Hole[] = [{ u: -9, v: -7, r: 1.1 }, { u: 8, v: -12, r: 0.9 }, { u: 4, v: 10, r: 1.2 }, { u: -17, v: -3, r: 0.7 }, { u: 13, v: 2, r: 0.7 }],
    roof = (x: number, z: number) => 22.6 - trunks.reduce((a, [X, Z, , w]) => a + 2.2 * Math.exp(-(((x - X) ** 2 + (z - Z) ** 2) / (w * w))), 0) - 1.3 * Math.abs(Math.sin(x * 0.29)) + 0.4 * Math.sin(z * 0.4);
  r.ceiling({ tex: 'plain', tint: 0xb8dce4, glow: 1.1, solid: false, cell: 99 }, { y: 23.8 });
  eaten(m, steps(-21.7, 21.7, 1.8), steps(-19.7, 19.7, 2.4), (x, z) => [x, roof(x, z), z], (x, z) => outside(stars, x, z), () => ({ tex: WOOL, solid: 'cloth', cell: 99 }), (x, z) => [x / 4, z / 4], { tint: () => 0x18303e, glow: () => 0.03 });
  for (const [x, z, waist, crown] of trunks) gather(m, x, ground(x, z) - 0.5, z, roof(x, z) + 0.3, waist, { crown, foot: 2.2, over: ground, lobes: 6, tex: 'corduroy', uv: 2.2, tint: (t) => blend(0x2c5c64, 0x122834, smooth(0.05, 0.7, t)), glow: (t) => 0.06 * smooth(0.2, 0, t) });

  // The other end of the trousers. Somebody has pegged the bib up to dry
  // by its braces. The turned corner makes a lookout over the furrows.
  const brass = deco({ tex: 'iron', tint: 0xf4b886, glow: 0.42 }),
    cord = deco({ tex: 'corduroy', tint: TEAL, uv: 2.2 }),
    seam = deco({ tex: 'twist', tint: 0xe4bb92, glow: 0.32, uv: 0.6 }),
    bib = (z: number, t: number): P => [-18.2 + (1.1 + 0.34 * Math.sin(z) + 1.45 * t) * (1 - (z / 10) ** 6), mix(-0.3, 11.8 + z * 0.08 + 0.04 * z * z, t), 4 + z],
    zs = steps(-10, 10, 0.55);
  skin(m, bib, zs, steps(0, 1, 1 / 12), { tex: 'corduroy', solid: 'cloth', double: true }, { flip: true, sampled: true, uv: (z, t) => [z / 2.2, t * 5], tint: (z, t) => blend(NIGHT, TEAL, 0.5 + 0.2 * Math.sin(z) + t * 0.3), glow: (_, t) => t * 0.18 });
  tube(m, zs.map((z) => bib(z, 1)), 0.28, cord, { n: 9 });
  for (const s of [-1, 1]) {
    const [x, y, z] = bib(s * 6.6, 1), side = (u: number, v: number): P => [x - 0.26 + Math.sin(v * 4) * 0.3 + u * 0.17, mix(y - 3.8, 22.86, v), z + u * 1.88 + s * v * 1.9];
    skin(m, side, [-1, -0.85, -0.67, 0.67, 0.85, 1], steps(0, 1, 0.1), { tex: 'herringbone', solid: 'cloth', double: true }, { flip: true, sampled: true, uv: (u, v) => [u, v * 6], tint: (u) => Math.abs(u) === 0.85 ? 0xffcc95 : 0xb55652, glow: () => 0.32 });
    for (const u of [-1, 1]) tube(m, steps(0, 1, 0.1).map((v) => side(u, v)), 0.12, cord, { n: 6 });
    const buckle = (u: number, v: number): P => [x + 0.34 + u * 0.16, y + 2.3 + v, z + u + s * 0.82];
    tube(m, [[-2.1, -0.8], [-2.1, 0.82], [-1.75, 1.2], [1.75, 1.2], [2.1, 0.82], [2.1, -0.8], [1.75, -1.2], [-1.75, -1.2], [-2.1, -0.8]].map(([u, v]) => buckle(u, v)), 0.15, brass, { n: 8, mitre: true, caps: false });
    m.bar(buckle(-2, 0), buckle(2, 0), 0.15, brass, 8);
    k.button(m, x + 0.19, y - 3.5, z, 3.3, { tilt: 1.53, yaw: Math.PI / 2, tint: 0xf9d3a8, thread: red, solid: false });
  }
  // A pocket with two lines of topstitching, bellying out under its own weight.
  const patch = (u: number, v: number): P => {
    const [x, y, z] = bib(u * 4.35, mix(0.18 + 0.15 * Math.abs(u), 0.84, v));
    return [x + 0.06 + (1 - u ** 4) * v * 0.92, y, z];
  };
  skin(m, patch, steps(-1, 1, 0.1), steps(0, 1, 0.1), { tex: 'herringbone', solid: 'cloth', double: true }, { flip: true, sampled: true, uv: (u, v) => [u * 2, v * 3], tint: () => 0x68a5a0, glow: () => 0.21 });
  tube(m, steps(-1, 1, 0.1).map((u) => patch(u, 1)), 0.2, seam, { n: 8 });
  for (const s of [-1, 1]) for (let i = 0; i < 10; i++) {
    m.bar(patch(s * i / 10, 0.07), patch(s * (i + 0.65) / 10, 0.07), 0.08, seam, 5);
    m.bar(patch(s * 0.94, i / 10), patch(s * 0.94, (i + 0.65) / 10), 0.08, seam, 5);
  }
  m.lamp(-10, 10, 3.4, 0xffdfb2, 18, 3.7);
  m.lamp(-11, 13, 13, 0xffc578, 9, 2.2);

  /* The crop, and what stands between the rows. */
  for (const [i, c] of crop.entries()) k.mushroom(m, c.lit ? r : null, c.x, ground(c.x, c.z) - 0.05, c.z, c.w * 1.15, { h: 0.7 + c.w * 0.6, lit: c.lit ? 1 : 0.8, solid: true, tint: [0xff6a4a, 0xff7e50, 0xf05a4c][i % 3] });
  // One damp rib has run up over the patch. Seen from the Fold, these
  // caps lead the eye down to the longer rows, without closing the path.
  for (const [x, z, w, h] of [[13, 1.5, 2.6, 4.9], [11, 0.5, 1.65, 2.4], [6.9, 3, 4.4, 5.4], [5.2, 2, 2.1, 3.1], [3.3, 4.6, 2.8, 3.4], [-1.3, 5.1, 3.6, 4.7], [-2.9, 5.8, 1.7, 2.4], [-9.8, 7.6, 2.9, 3.1]])
    k.mushroom(m, r, x, ground(x, z) - 0.21, z, w, { h, lit: 1.18, solid: true, tint: 0xf86b46, lean: 0.08 * Math.cos(z) });
  r.water(2.2, 0.128, -11.2, 38.2, 11.6, 0.2, 0x2c7478, { shallow: true, ragged: 1.1 });
  // Somebody's stakes, and string from one to the next.
  for (const i of [2, 4]) {
    const x = (i + 0.5) * RIB,
      pin = (z: number): P => [x, ground(x, z) + 1.5, z];
    for (const z of [-15.6, -10.4, -5]) m.bar([x, ground(x, z) - 0.2, z], [x + 0.06, ground(x, z) + 1.8, z], 0.05, deco({ tex: 'iron', tint: 0xb8c4cc }), 5), m.lathe(x + 0.06, ground(x, z) + 1.76, z, [[0, 0.03], [0.07, 0.13], [0.15, 0.15], [0.24, 0.1], [0.28, 0.01]], 8, deco({ tex: 'plain', tint: 0xf0d8c8, glow: 0.2 }));
    tube(m, [pin(-15.6), [x, 1.2, -13], pin(-10.4), [x, 1.2, -7.6], pin(-5)], () => 0.03, deco({ tex: 'twist', tint: 0xe8d0c8, uv: 0.6 }), { n: 4, caps: false });
  }

  // Where the path divides, the green yarn unwinding from a case
  // has caught on the lamp outside the village, across the shallow water.
  const road = laid(r, ground, { step: 0.9, x: [-21.6, 21.6] }),
    yarn = deco({ tex: 'twist', tint: 0x82f5cc, glow: 0.96, uv: 0.48 });
  const curl = steps(0, 1, 0.025).map((t): P => {
    const x = -4.43 - 13.17 * t, z = -7.8 - 3.4 * Math.sin(t * Math.PI * 0.88) + 0.25 * Math.sin(12 * t) - 0.95 * t;
    return [x, Math.max(road(x, z), 0.14) + 0.068, z];
  });
  tube(m, curl, 0.106, yarn, { n: 6 });
  // A bight has been taken round the post nearest the Market. The
  // caught end points across the furrows even from the doorway.
  const loop = steps(0, 1, 0.04).map((t): P => [-6.4 + 0.17 * Math.cos(4 * Math.PI * t), 1.49 + t * 0.34, -15.2 + 0.17 * Math.sin(4 * Math.PI * t)]);
  const strand = (x: number, z: number): P => [x, Math.max(road(x, z), 0.14) + 0.08, z];
  const loose = spline([strand(-3.43, -14.32), strand(-3.12, -14.4), strand(-2.93, -14.04),
    strand(-3.82, -13.83), strand(-4.8, -14.02), strand(-5.72, -14.84), [-6.07, 0.93, -15.15], loop[0]], 28);
  const taut = spline([loop[loop.length - 1], [-6.29, 1.82, -15], [-6.61, 1.41, -14.56],
    strand(-8, -13.55), strand(-9.8, -12.94), curl[21]], 22);
  tube(m, [...loose, ...loop.slice(1), ...taut.slice(1)], 0.084, yarn, { n: 6 });
  const knot = steps(0, 2, 0.0625).map((t): P => [-17.6 - Math.sin(t * 2 * Math.PI) * 0.15, 0.33 + t * 0.14, -10.2 - Math.cos(t * 2 * Math.PI) * 0.15]);
  m.bar(curl[curl.length - 1], knot[0], 0.06, yarn, 6);
  tube(m, knot, 0.06, yarn, { n: 6 });
  k.grubCase(m, r, -4.65, road(-4.65, -7.71) - 0.04, -7.71, 1.24, { yaw: -0.83, lie: true, tint: 0x86bc9c, lit: true });

  /* Light from people, at the ways in and out. */
  post(m, r, 17.4, 8.1, 6.2, { h: 3, reach: 20, power: 3.6 });
  post(m, r, -6.4, ground(-6.4, -15.2), -15.2, { h: 3 });
  post(m, r, -17.6, ground(-17.6, -10.2), -10.2, { h: 4.8, reach: 19, power: 4.2 });
  // The same green reflected in the wet furrows and on the back of the door.
  m.lamp(-18.6, 2.8, -12.6, 0x79ffcb, 12, 4.6);
  m.lamp(-4.65, road(-4.65, -7.71) + 1.2, -7.71, 0x72ffc4, 10, 4.1);
  post(m, r, 0.2, ground(0.2, 14.8), 14.8, { h: 3, reach: 18, power: 3 });
  for (const h of [stars[0], stars[2]]) {
    for (const d of [-0.6, 0.6]) m.lamp(h.u + d, 66, h.v, 0xbfe4ec, 150, 2);
    r.mark('fall', h.u, ground(h.u, h.v), h.v);
  }
  r.mist(0, 0, -11, 42, 3, 13, 0x3c7c80, 0.012);
  hung(m, r, 5, 14, 19, roof, (_x, z) => z > -4);
  for (const [x, z, w, tilt] of [[-13, 0.6, 1.8, 0.2], [7.6, 13.8, 1.4, 0.1]]) k.button(m, x, ground(x, z) + 0.05, z, w, { tilt, tint: 0x8aa09c, yaw: x });

  // A high button you have to be pulled to. An empty husk on the way to its mother.
  k.button(m, -12.6, 11.6, 13.4, 2.8, { thread: red });
  gather(m, -12.6, ground(-12.6, 13.4) - 0.4, 13.6, 11.8, 0.8, { crown: 1.3, foot: 2.2, over: ground, tex: 'corduroy', uv: 2.2, tint: (t) => blend(0x2c5c64, 0x4c8c8c, t) });
  k.grubCase(m, null, -13.45, 11.86, 13.7, 1.25, { yaw: -0.48 });
  r.mark('ring', -12.6, 15.4, 13.4);
  // The ring hangs by a cord from the shoulder. A smaller case beside
  // the path is visible from the high button and the market road alike.
  tube(m, [[-12.6, 15.8, 13.4], [-12.6, 17.8, 13.4], [-12.6, roof(-12.6, 13.4) + 0.35, 13.4]], 0.063, seam, { n: 6 });
  k.grubCase(m, r, -14.3, ground(-14.3, 2.5) - 0.1, 2.5, 3.3, { lit: true, yaw: 1.28 });
  for (const [x, z] of [[10.8, -9], [7.2, -14], [-7.2, -7], [-14.4, -1.9]]) r.mark('row', x, ground(x, z), z);
  // A second eye hangs low enough for somebody leaving the market.
  // From the swing the hat will carry one over the furrows to the cases.
  tube(m, [[-11.8, 8.6, -12.4], [-11.8, 12, -12.4], [-11.8, roof(-11.8, -12.4) + 0.28, -12.4]], 0.066, seam, { n: 6 });
  r.mark('ring', -11.8, 8.2, -12.4);
  r.mark('case', -14.8, ground(-14.8, 1), 1);
  r.mark('case', 18, ground(18, -14), -14);
};
