/**
 * The Mushroom Beds: a leg of somebody's corduroy trousers, lying where it was dropped, and farmed. Its ribs are the furrows. It is night above it,
 * and what light there is comes up from the crop and from the water between the rows; one walks down over the knee, where it has been patched.
 */
import type { Shape } from '../../types';
import { blend, drapes, eaten, gather, once, outside, steps, stitching, WOOL, type Hole } from './coats';
import { deco, draped, hung, k, land, mix, outdoors, post, red, smooth, swell, track, tube, type Coat, type P } from './wood';

const RIB = 3.6,
  TEAL = 0x3e8084,
  NIGHT = 0x12303e,
  LIT = 0xa8d8b8,
  PATCH = 0xe08496;
/** The knee: its middle, half its size, and how it was sewn on. */
const KNEE = { x: 9.4, z: 6.6, half: 4.6, turn: 0.3 };

export const garden: Shape = (m, r) => {
  outdoors(r);
  const down = track([[22.4, 8, 3.3], [15, 8, 3.6], [10.6, 6.6, 9.6], [3, 4, 13.4], [-6, 1.2, 11], [-8.4, 0.3, 4], [-3.7, 0.17, -2], [-3.7, 0.17, -17], [-3.7, 0, -19], [-3.7, 0, -20.4]], 3),
    west = track([[-3.7, 0.17, -11], [-12, 0.17, -12.6], [-19, 0.17, -12.7], [-21, 0, -12.7], [-22.4, 0, -12.7]], 3),
    ways = [down, west],
    s = swell(r),
    raw = draped(ways, (x, z) => s(x, z, 9) * 0.5, 2.4),
    off = once((x, z) => Math.min(down.at(x, z).off, west.at(x, z).off)),
    rib = (x: number) => (0.5 + 0.5 * Math.cos((x / RIB) * Math.PI * 2)) ** 0.75,
    // Trodden flat where people go, and in front of the doors.
    ground = once((x, z) => {
      // Away from the way it begins to fall at once, so that one sees the rows from the door.
      const field = smooth(mix(-1, 2.2, smooth(1.6, 4.4, off(x, z))), -4.4, z),
        free = smooth(1.5, 3.2, off(x, z)) * smooth(-19, -16.6, z);
      return mix(raw(x, z), 0, field * smooth(1.2, 2.4, off(x, z))) + rib(x) * free * mix(0.5, 0.85, field);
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
      return { tint: blend(blend(knee(x, z) > 0 ? blend(base, PATCH, 0.9) : base, LIT, on * 0.6), 0xffb088, f * 0.6), glow: 0.02 + f * 0.24 + (knee(x, z) > 0 ? 0.12 : 0) + on * 0.06 };
    },
  });
  // Sewn on in a hurry, with big stitches.
  const corner = (a: number, b: number): P => [KNEE.x + a * Math.cos(KNEE.turn) - b * Math.sin(KNEE.turn), 0, KNEE.z + a * Math.sin(KNEE.turn) + b * Math.cos(KNEE.turn)],
    e = KNEE.half - 0.5,
    free = (x: number, z: number) => off(x, z) > 0.4;
  stitching(m, ground, [corner(-e, -e), corner(e, -e), corner(e, e), corner(-e, e), corner(-e, -e)], { side: 0, tint: 0xf0d8c8, every: 1.7, free });
  stitching(m, ground, down.pts.filter((p) => Math.abs(p[0]) < 18 && p[2] > -15.5), { side: 1.5, tint: 0xd896a6, loose: [30], every: 2.4, free: (x, z) => knee(x, z) < -0.6 });

  /* Round it: more of the same, going up into the dark. */
  const dusk = (_x: number, y: number) => blend(0x3c7c80, 0x0e2430, smooth(0, 15, y) ** 0.7),
    back: Coat = { tex: 'plain', tint: 0x0a1820, solid: 'cloth', cell: 9 };
  for (const [side, nibbles] of [['n', [[13, 12.4, 0.3], [14, 13.6, 0.18]]], ['s', [[-11, 15, 0.34], [4, 13, 0.24]]], ['w', [[2, 13, 0.3], [9, 15, 0.22]]], ['e', []]] as ['n' | 's' | 'e' | 'w', [number, number, number][]][])
    drapes(m, r, side, { top: 23, over: ground, behind: back, tex: 'corduroy', uv: 2.2, deep: 1.1, every: 1.1, rows: 3.6, round: 3, tint: dusk, glow: (_x, y) => 0.03 + 0.1 * smooth(7, 0, y), nibbles });
  const trunks: [x: number, z: number, waist: number, crown: number][] = [[-17, 6, 1.5, 3.8], [18, -5.6, 1.3, 3], [17, 14, 1.4, 3.6], [-15.6, 16, 1.2, 2.8], [2.6, 4.4, 1.1, 6]],
    stars: Hole[] = [{ u: -9, v: -7, r: 1.1 }, { u: 8, v: -12, r: 0.9 }, { u: 4, v: 10, r: 1.2 }, { u: -17, v: -3, r: 0.7 }, { u: 13, v: 2, r: 0.7 }],
    roof = (x: number, z: number) => 22.6 - trunks.reduce((a, [X, Z, , w]) => a + 2.2 * Math.exp(-(((x - X) ** 2 + (z - Z) ** 2) / (w * w))), 0) - 1.3 * Math.abs(Math.sin(x * 0.29)) + 0.4 * Math.sin(z * 0.4);
  r.ceiling({ tex: 'plain', tint: 0xb8dce4, glow: 1.1, solid: false, cell: 99 }, { y: 23.8 });
  eaten(m, steps(-21.7, 21.7, 1.8), steps(-19.7, 19.7, 2.4), (x, z) => [x, roof(x, z), z], (x, z) => outside(stars, x, z), () => ({ tex: WOOL, solid: 'cloth', cell: 99 }), (x, z) => [x / 4, z / 4], { tint: () => 0x18303e, glow: () => 0.03 });
  for (const [x, z, waist, crown] of trunks) gather(m, x, ground(x, z) - 0.5, z, roof(x, z) + 0.3, waist, { crown, foot: 2.2, over: ground, lobes: 6, tex: 'corduroy', uv: 2.2, tint: (t) => blend(0x2c5c64, 0x122834, smooth(0.05, 0.7, t)), glow: (t) => 0.06 * smooth(0.2, 0, t) });

  /* The crop, and what stands between the rows. */
  for (const [i, c] of crop.entries()) k.mushroom(m, c.lit ? r : null, c.x, ground(c.x, c.z) - 0.05, c.z, c.w * 1.15, { h: 0.7 + c.w * 0.6, lit: c.lit ? 1 : 0.8, solid: true, tint: [0xff6a4a, 0xff7e50, 0xf05a4c][i % 3] });
  r.water(2.2, 0.16, -11.2, 38.2, 11.6, 0.2, 0x2c7478, { shallow: true });
  // Somebody's stakes, and string from one to the next.
  for (const i of [2, 4]) {
    const x = (i + 0.5) * RIB,
      pin = (z: number): P => [x, ground(x, z) + 1.5, z];
    for (const z of [-15.6, -10.4, -5]) m.bar([x, ground(x, z) - 0.2, z], [x + 0.06, ground(x, z) + 1.8, z], 0.05, deco({ tex: 'iron', tint: 0xb8c4cc }), 5), m.lathe(x + 0.06, ground(x, z) + 1.76, z, [[0, 0.03], [0.07, 0.13], [0.15, 0.15], [0.24, 0.1], [0.28, 0.01]], 8, deco({ tex: 'plain', tint: 0xf0d8c8, glow: 0.2 }));
    tube(m, [pin(-15.6), [x, 1.2, -13], pin(-10.4), [x, 1.2, -7.6], pin(-5)], () => 0.03, deco({ tex: 'twist', tint: 0xe8d0c8, uv: 0.6 }), { n: 4, caps: false });
  }

  /* Light from people, at the ways in and out. */
  post(m, r, 17.4, 8.1, 6.2, { h: 3, reach: 20, power: 3.6 });
  post(m, r, -6.4, ground(-6.4, -15.2), -15.2, { h: 3 });
  post(m, r, -17.6, ground(-17.6, -10.2), -10.2, { h: 3 });
  post(m, r, 0.2, ground(0.2, 14.8), 14.8, { h: 3, reach: 18, power: 3 });
  for (const h of [stars[0], stars[2]]) {
    for (const d of [-0.6, 0.6]) m.lamp(h.u + d, 66, h.v, 0xbfe4ec, 150, 2);
    r.mark('fall', h.u, ground(h.u, h.v), h.v);
  }
  r.mist(0, 0, -11, 42, 3, 13, 0x3c7c80, 0.012);
  hung(m, r, 5, 14, 19, (_x, z) => z > -4);
  for (const [x, z, w, tilt] of [[-13, 0.6, 1.8, 0.2], [7.6, 13.8, 1.4, 0.1]]) k.button(m, x, ground(x, z) + 0.05, z, w, { tilt, tint: 0x8aa09c, yaw: x });

  // The spore: up on a button you would have to be pulled to.
  k.button(m, -12.6, 11.6, 13.4, 2.8, { thread: red });
  gather(m, -12.6, ground(-12.6, 13.4) - 0.4, 13.6, 11.8, 0.8, { crown: 1.3, foot: 2.2, over: ground, tex: 'corduroy', uv: 2.2, tint: (t) => blend(0x2c5c64, 0x4c8c8c, t) });
  r.mark('mo-notion-spore', -12.6, 12, 13.4);
  r.mark('ring', -12.6, 15.4, 13.4);
  for (const [x, z] of [[10.8, -9], [7.2, -14], [-7.2, -7], [-14.4, -8]]) r.mark('row', x, ground(x, z), z);
  r.mark('case', -18, ground(-18, 1), 1);
  r.mark('case', 18, ground(18, -14), -14);
};
