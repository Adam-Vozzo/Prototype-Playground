/**
 * The Weld Vat: the inside of a copper dish with its lid on. Floor and roof are two smooth curves that nearly touch at the edge, both of them varnished
 * by a hundred years of sour yellow; there isn't a corner in it, and nothing on the floor to stop one. One doesn't walk here, one is poured. The day
 * comes in all the way round the knob, and goes on round and round in the varnish.
 *
 * 48 x 20 x 40. The slick begins at x -18 and is level with the doors there; from the middle it climbs to the south-east and to the landing.
 */
import type { Shape } from '../../types';
import { c, chance, d, deco, drained, portal, shade, steamMain, tap, tau, turned, type Coat, type P } from './cellar';
import { hollow, limb, skin, smooth, type Dab } from './skin';
import { blend } from './steam';

/** The knob: where the light is. */
const [KX, KZ, KR] = [0, 0, 5.2];
const EDGE = -18,
  LIP = 6.4;
const k = smooth;
/** The dish: level round the edge at the doors, down in the middle, and up like a slide at the far side. */
export const Y = (x: number, z: number) => 0.3 + 3.6 * k(9, 19.4, x) * k(-4, -10, z) + 3.2 * k(9, 19, z) + 1.4 * k(12, 21, x) * (1 - k(-4, -10, z));

export const weld: Shape = (m, r) => {
  const low = drained(r),
    metal: Coat = { tex: 'roving', solid: 'metal', cell: 99 },
    q = chance(m, 8, 8, 8, 8),
    /** Rings of light round the knob, as in the bottom of a pan. */
    sheen = (x: number, z: number) => {
      const l = Math.hypot(x - KX, z - KZ);
      return 0.5 + 0.5 * Math.sin(l * 1.08 + Math.atan2(z - KZ, x - KX));
    },
    far = (x: number, z: number) => Math.hypot(x - KX, z - KZ),
    lid: Dab = ([x, y, z], n) => {
      const l = far(x, z),
        near = Math.exp(-Math.max(0, l - KR) / 6),
        up = 0.5 - 0.5 * n[1],
        s = sheen(x, z),
        // Under the lip it is still the dish.
        dish = y < LIP + 0.01;
      if (low) return dish ? [blend(0xa87420, 0xf0b840, 0.15 + 0.5 * s + y * 0.07), 0.85] : [blend(blend(0x4c9484, 0xa4dcc0, 0.2 + 0.5 * s + 0.3 * (1 - up)), 0xfffae0, near * 0.7), 0.85];
      return [blend(blend(0x8c5806, 0xffc21c, 0.1 + 0.55 * s + 0.4 * (1 - up) + (dish ? 0.15 : 0)), 0xfff8a8, near * 0.8), 0.95];
    },
    pan: Dab = ([x, y, z]) => {
      const near = Math.exp(-far(x, z) / 9),
        s = sheen(x, z);
      return low ? [blend(blend(0xa87420, 0xf4bc48, 0.1 + 0.6 * s + y * 0.05), 0xfff0c0, near * 0.7), 0.85] : [blend(blend(0xa86a04, 0xffd428, 0.05 + 0.85 * s), 0xfffac0, near * 0.9), 0.95];
    };
  const plate: Coat = { ...metal, tint: low ? 0xa8a078 : 0xc89838, glow: 0.35, cell: 6 };
  for (const s of ['n', 's', 'e', 'w'] as const) r.wall(s, { ...plate, cell: 16 }, { reveal: plate });

  r.ceiling({ ...plate, cell: 16 });
  /* The lid sits on the dish: the one leans out as it goes up and the other in, and where they meet there is a lip all the way round. */
  const crown = (x: number, z: number) => 15.4 - 3.6 * (far(x, z) / 27) ** 2,
    scoured: [number, number, number] = [KX, KZ, 26],
    rows = hollow(m, r, metal, lid, {
      round: [9, 1.4, 14, 12],
      each: 2.3,
      ys: [0, 1.4, 3, 4.6, LIP],
      off: (x, y, z) => (z < -11 ? 0.4 : x < -14 ? 1 : 2.6) * Math.max(0, 1 - y / LIP) ** 1.8,
      crown,
      rings: 9,
      bend: 0.42,
      open: (x, z) => far(x, z) < KR + 1.4,
      scoured,
    }),
    lip = rows.find((row) => Math.abs(row[0][1] - LIP) < 0.01)!,
    way = r.doors['dy-7'].at,
    gap = lip.findIndex((p) => p[0] > 22 && p[2] > way[2] + 2);
  limb(m, [...lip.slice(gap), ...lip.slice(0, gap).filter((p) => !(p[0] > 20.5 && Math.abs(p[2] - way[2]) < 2.2))].map(([x, y, z]): P => [x * 0.997, y, z * 0.997]), () => 0.26, { ...metal, solid: false }, () => [low ? 0xf4ffe0 : 0xfff29c, 0.95], { n: 6, fine: 1 });
  // The day comes in all round the knob, and nowhere else.
  const H = 15;
  turned(m, KX, H - 0.9, KZ, [[0, KR + 0.1], [0.12, KR + 0.5], [0.5, KR + 1.6], [0.95, KR + 3.6]], 32, { ...metal, tint: low ? 0xc4dcc0 : 0xffd84c, glow: 0.85 }, { caps: false });
  turned(m, KX, H - 0.9, KZ, [[0, KR + 0.1], [1.05, KR + 0.1]], 32, { ...metal, solid: false, tint: low ? 0xf4ffe8 : 0xfff2a8, glow: 0.95 }, { inner: true, caps: false });
  turned(m, KX, H + 0.1, KZ, [[0, KR + 0.1], [1.6, KR + 1.2]], 28, { tint: low ? 0xfff4dc : 0xfff2b8, glow: 1, solid: false }, { inner: true, caps: false });
  m.poly(Array.from({ length: 24 }, (_, i): P => [KX - Math.sin((i / 24) * tau) * (KR + 1.2), H + 1.7, KZ + Math.cos((i / 24) * tau) * (KR + 1.2)]).reverse(), { tint: low ? 0xfffaea : 0xfffbd4, glow: 1, solid: 'metal', cell: 99, double: true });
  turned(m, KX, H - 0.5, KZ, [[0, 0.2], [0.25, 2.4], [1, 3.6], [2.6, 3.9]], 24, { ...metal, tint: low ? 0x4c8c7c : 0xa86c0c, glow: 0.7 }, { caps: false });
  turned(m, KX, H - 2.1, KZ, [[0, 0.1], [0.3, 0.62], [0.8, 0.7], [1.3, 0.34], [1.8, 0.5]], 14, { ...metal, tint: low ? 0x8ca894 : 0xffd45c, glow: 0.7 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * tau + 0.3,
      at = (o: number, y: number): P => [KX + Math.sin(a) * o, y, KZ + Math.cos(a) * o];
    m.bar(at(3.6, H + 0.9), at(KR + 0.4, H + 0.3), 0.11, deco({ ...metal, tint: low ? 0x62786c : 0x8c6418, glow: 0.3 }), 5);
  }

  /* The dish. */
  const slick: Coat = low ? { ...metal } : { ...metal, solid: 'glass' },
    [x1, z0, z1] = [23.4, -19.4, 19.4],
    // Rings round the knob, and the last of them pulled out to the four edges.
    turns = [...Array.from({ length: 32 }, (_, i) => (i / 32) * tau), ...[[x1, z0], [x1, z1], [EDGE, z1], [EDGE, z0]].map(([x, z]) => (Math.atan2(x, z) + tau) % tau)].sort((a, b) => a - b),
    rim = (a: number) => Math.min(Math.sin(a) > 0 ? x1 / Math.sin(a) : Math.sin(a) < 0 ? EDGE / Math.sin(a) : 99, Math.cos(a) > 0 ? z1 / Math.cos(a) : Math.cos(a) < 0 ? z0 / Math.cos(a) : 99);
  skin(m, [1, 0.955, ...[17, 15.6, 14.2, 12.8, 11.4, 10, 8.5, 7, 5.5, 4, 2.5, 1.2, 0.02]].map((t) => turns.map((a): P => {
    const l = t === 1 ? rim(a) : t < 1 && t > 0.9 ? (rim(a) + 17) / 2 : t,
      [x, z] = [Math.sin(a) * l, Math.cos(a) * l];
    return [x, Y(x, z), z];
  })), slick, pan, { closed: true, round: scoured });
  // The dry side: boards worn hollow, and the lip of the dish in front of them.
  const boards: Coat = { tex: 'plank', tint: low ? 0xb8a888 : 0xd8a868, solid: 'wood', cell: 4, glow: 0.35 };
  r.floor(boards);
  limb(m, [[EDGE, 0.14, 19.8], [EDGE, 0.14, 7], [EDGE, 0.14, -7], [EDGE, 0.14, -19.8]], () => 0.2, metal, () => [low ? 0xa8b89c : 0xffe480, 0.8], { n: 7, fine: 3 });

  /* For whoever would rather walk: five upturned pans along the edge, each a step above the last. */
  const cup = (x: number, y: number, z: number, R: number, i: number) => {
    const tint = low ? [0x7cc0a8, 0xe0b04c, 0x64ac98][i % 3] : [0xe8a83c, 0xffc850, 0xd89430][i % 3];
    turned(m, x, 0, z, [[0, R * 1.18], [0.24, R * 1.2], [0.3, R * 1.1], [y - 0.5, R * 0.98], [y - 0.12, R * 0.9], [y, R * 0.8]], 18, { ...metal, tint, glow: 0.5 }, { cap: { ...metal, tint: shade(tint, 1.25), glow: 0.6 }, caps: 'top' });
    turned(m, x, y, z, [[0.004, R * 0.5], [0.016, R * 0.46]], 16, deco({ ...metal, tint: shade(tint, 0.8), glow: 0.5 }), { caps: false });
  };
  for (const [i, [x, z, R, h]] of ([[-15, -16.6, 2.05, 1.4], [-9.6, -16.8, 1.95, 2], [-3.8, -16.8, 1.95, 2.6], [2.2, -16.9, 1.95, 3.2], [8.2, -16.9, 2, 3.8]] as const).entries()) cup(x, h, z, R, i);
  // Between the first of them and the floor there was a step missing.
  cup(-18.9, 0.7, -16.2, 1.3, 4);
  const tray = low ? 0xb0b490 : 0xffd060;
  m.box(20.6, 0, -15.7, 5.6, 4, 4.6, { ...metal, tint: shade(tray, 0.8), glow: 0.5, cell: 4 }, 'b', { ...metal, tint: tray, glow: 0.6, cell: 4 });
  // And one more to the landing, that the running jump over the slide never needed.
  limb(m, [[17.92, 3.98, -17.9], [17.92, 3.98, -15.7], [17.92, 3.98, -13.5]], () => 0.16, metal, () => [low ? 0xc8d0b0 : 0xffec9c, 0.7], { n: 6, caps: 'ab' });

  // A ladle as long as a boat hangs over it all, and in its bowl is what somebody left. The hook over there is for a line.
  const spoon = low ? 0x80c4ac : 0xf4b840;
  turned(m, 19, 7, 6, [[0, 0.4], [0.24, 1.7], [0.8, 2.5], [1.6, 2.8]], 20, { ...metal, tint: spoon, glow: 0.55 }, { cap: { ...metal, tint: low ? 0xc8b478 : 0xffd250, glow: 0.7 }, caps: 'top' });
  turned(m, 19, 8.6, 6, [[0, 2.8], [0.1, 2.86], [0.1, 2.6], [0.012, 2.56]], 20, { ...metal, tint: shade(spoon, 1.2), glow: 0.6 }, { caps: false });
  limb(m, [[16.4, 8.5, 6], [14.6, 9.2, 5.6], [12.6, 11.4, 4.6], [10.4, 12.8, 3.6], [9.2, 15.2, 3]], (t) => 0.3 - 0.12 * t, metal, () => [spoon, 0.55], { n: 7, fine: 2 });
  for (const s of [-1, 1]) m.bar([19, 8.68, 6 + s * 2.7], [19, 13.4, 6 + s * 2.4], 0.05, deco({ tex: 'iron', tint: 0x8a7a58, glow: 0.2 }), 4);
  r.mark('soap', 19.8, 8.6, 6);
  r.mark('ring', 10, 11.6, 2);
  steamMain(m, r, { tex: 'roving', tint: low ? 0x70bca4 : 0xe88428, glow: 0.55 });
  portal(m, r, 'dy-4', { tint: low ? 0xb8b498 : 0xf0c870 });
  portal(m, r, 'dy-7', { tint: low ? 0xb8b498 : 0xf0c870 });
  tap(m, r, -23.3, 0, 8, Math.PI / 2);
  for (const [x, z] of [[2, 2], [-4, 12], [14, 8]] as const) r.mark('den', x, Y(x, z), z);
  for (const [x, z] of [[-10, 0], [2, 8], [8, -6]] as const) r.mark('haunt', x, Y(x, z), z);
  // You left your boots at the edge.
  for (const [z, a, g] of [[-8.6, 0.3, 1], [-7.7, -0.4, 1], [-6.6, 0.1, 0.85], [-4.4, 0.8, 1]] as const) for (const s of [-0.13, 0.13]) m.at(-19.4, 0, z, a + Math.PI / 2, () => {
    m.box(s * g, 0, 0, 0.16 * g, 0.3 * g, 0.17 * g, deco({ tint: 0x6c4a30, glow: 0.2 }), 'b');
    m.box(s * g, 0, 0.12 * g, 0.16 * g, 0.12 * g, 0.2 * g, deco({ tint: 0x7c5838, glow: 0.2 }), 'b');
  });
  // Weld itself, in sheaves, taller than anybody.
  for (const [x, z, h] of [[-21.4, 12.6, 1], [-20.4, 14.4, 1.2], [-22.2, 14.8, 1.1], [-21, -12.4, 0.9]] as const) {
    turned(m, x, 0.7 * h, z, [[0, 0.36], [0.2, 0.36]], 8, deco({ tex: 'twist', tint: 0xb08c4c, glow: 0.2 }), { caps: false });
    for (let i = 0; i < 16; i++) {
      const a = q() * tau,
        e = 0.35 + q() * 0.55;
      m.bar([x + Math.sin(a) * 0.36, 0, z + Math.cos(a) * 0.36], [x + Math.sin(a) * e, (2.2 + q() * 1.2) * h, z + Math.cos(a) * e], 0.035, deco({ tint: shade(low ? 0xb8a858 : 0xf0c038, 0.75 + q() * 0.4), glow: 0.4 }), 3, 0.09);
    }
  }
  c.clutter(m, -20.8, 0, 5, 1.5, ['bucket', 'reel'], { n: 2 });
  const sun = low ? 0xffecc8 : 0xffe890;
  m.lamp(KX, 11, KZ, sun, 26, 2.4);
  for (const [x, z] of [[-13, 2], [12, -8], [13, 10], [-6, -12], [-4, 13]] as const) m.lamp(x, 6, z, low ? 0xf0dcb0 : 0xffd060, 16, 1.3);
  m.lamp(-21, 4, -4, low ? 0xf0dcb0 : 0xffd878, 13, 1.4);
  r.halo(KX, H - 0.4, KZ, sun, 6, 0.25, 0.02);
  r.mist(KX, 0.3, KZ, 10, 14, 10, sun, 0.008);
  void d;
};
