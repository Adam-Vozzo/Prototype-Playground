/**
 * The Weld Vat: the inside of a copper dish with its lid on. Floor and roof are two smooth curves that nearly touch at the edge, both of them varnished
 * by a hundred years of sour yellow; there isn't a corner in it, and nothing on the floor to stop one. One doesn't walk here, one is poured. The day
 * comes in all the way round the knob, and goes on round and round in the varnish.
 *
 * 48 x 20 x 40. The slick begins at x -18 and is level with the doors there; from the middle it climbs to the south-east and to the landing.
 */
import type { Shape } from '../../types';
import { beam, c, chance, d, deco, drained, mix, portal, shade, steamMain, tap, tau, turned, type Coat, type P } from './cellar';
import { beaten, hollow, limb, skin, smooth, type Dab } from './skin';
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
    metal: Coat = { tex: 'planished', solid: 'metal', cell: 99 },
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
      const a = Math.atan2(x, z);
      const board = 0.12 * Math.sin(21 * a) + 0.06 * Math.cos(36 * a) + 0.04 * Math.sin(8 * a + y * 0.6);
      return [blend(blend(0x39221b, 0xc18242, 0.19 + 0.26 * s + board + 0.2 * (1 - up) + (dish ? 0.12 : 0)), 0xffe6a0, near * 0.74), 0.83];
    },
    /** Turned on a wheel: band by band, and across all of them two long wedges of light, no two bands quite agreeing where. */
    pan: Dab = ([x, y, z]) => {
      const l = far(x, z),
        near = Math.exp(-l / 9),
        a = Math.atan2(z - KZ, x - KX) + 0.16 * Math.sin(l * 2.9),
        s = 0.3 + 0.16 * Math.sin(l * 5.1) + 0.6 * Math.max(0, Math.cos(2 * (a - 0.5))) ** 3;
      // Streaks of weld spiral in towards the bright centre. The long
      // curl leads the eye round the same slope that carries the feet.
      const turn = 3 * Math.atan2(z, x) + l * 0.84 + 0.1 * Math.sin(l * 1.85),
        wake = (0.5 + 0.5 * Math.cos(turn)) ** 5,
        lip = (0.5 + 0.5 * Math.cos(turn + 0.6)) ** 12,
        ground = blend(0x9a5011, 0xffc018, 0.15 + s * 0.39 + wake * 0.46);
      return low ? [blend(blend(0x815135, 0xf4bc48, 0.1 + 0.46 * s + y * 0.05), 0xfff0c0, near * 0.7), 0.85]
        : [blend(ground, 0xfff997, Math.min(1, 0.64 * lip + near * 0.56)), 0.87];
    };
  const plate: Coat = { ...metal, tint: low ? 0xa8a078 : 0xc89838, glow: 0.35, cell: 6 };
  for (const s of ['n', 's', 'e', 'w'] as const) r.wall(s, { ...plate, cell: 16 }, { reveal: plate });

  r.ceiling({ ...plate, cell: 16 });
  /* The lid sits on the dish: the one leans out as it goes up and the other in, and where they meet there is a lip all the way round. */
  const crown = (x: number, z: number) => 15.4 - 3.6 * (far(x, z) / 27) ** 2,
    rows = hollow(m, r, { ...metal, tex: 'stave' }, lid, {
      round: [9, 1.4, 13, 12],
      each: 1.12,
      ys: [0, 1.1, 2.2, 3.3, 4.4, 5.5, LIP],
      off: (x, y, z) => (z < -11 ? 0.4 : x < -14 ? 1 : 2.6) * Math.max(0, 1 - y / LIP) ** 1.8,
      crown,
      rings: 14,
      bend: 0.42,
      open: (x, z) => far(x, z) < KR + 2.4,
    }),
    lip = rows.find((row) => Math.abs(row[0][1] - LIP) < 0.01)!,
    way = r.doors['dy-7'].at,
    gap = lip.findIndex((p) => p[0] > 22 && p[2] > way[2] + 2);
  limb(m, [...lip.slice(gap), ...lip.slice(0, gap).filter((p) => !(p[0] > 20.5 && Math.abs(p[2] - way[2]) < 2.2))].map(([x, y, z]): P => [x * 0.997, y, z * 0.997]), () => 0.26, { ...metal, solid: false }, () => [low ? 0xf4ffe0 : 0xb46c18, 0.64], { n: 6, fine: 1 });
  // The cooper bent narrow staves up over the dome. The darker ribs
  // stop on the two hoops, clear of the doorways under the lip.
  const start = rows.indexOf(lip), ribs = rows.slice(start).filter(row => far(row[0][0], row[0][2]) > KR + 1);
  const nail: Coat = deco({ tex: 'planished', tint: low ? 0x996f45 : 0xc8843a, glow: 0.55 });
  for (let i = 0; i < lip.length; i += 4) {
    const seam = ribs.map(row => row[i]).filter(([x,,z]) => far(x, z) > KR + 1.5);
    for (let j = 1; j < seam.length; j++) {
      m.bar(seam[j-1], seam[j], 0.094, { ...nail, tint: low ? 0x416457 : 0x60351c }, 7);
      if (j === 1 || j === 5) {
        const [x, y, z] = seam[j];
        m.bar([x, y, z], [x * 0.993, y - 0.12, z * 0.993], 0.12, nail, 8);
      }
    }
  }
  for (const j of [1, 5]) ribs[j].forEach((p, i, row) => m.bar(p, row[(i + 1) % row.length], j === 1 ? 0.14 : 0.09, nail, 8));
  // One seam, from the dish to the knob, where the sheet was joined: a strap over it, and a rivet to every blow.
  const at = rows[0].reduce((best, p, i) => (Math.hypot(p[0] - 23, p[2] - 3) < Math.hypot(rows[0][best][0] - 23, rows[0][best][2] - 3) ? i : best), 0),
    line = rows.filter((row) => far(row[at][0], row[at][2]) > KR + 1.2).map((row): P => {
      const [x, y, z] = row[at],
        l = far(x, z);
      return [x - (x / l) * 0.1, y - 0.06, z - (z / l) * 0.1];
    }),
    strap = (o: number): P[] => line.map(([x, y, z]) => [x, y, z + o]);
  skin(m, [0.52, 0.36, -0.36, -0.52].map((o, i) => strap(o).map(([x, y, z]): P => (i % 3 ? [x - 0.07, y - 0.05, z] : [x, y, z]))), { ...metal, solid: false, double: true }, ([x, , z]) => [blend(low ? 0x3c7c6c : 0x74440a, low ? 0xb8e4cc : 0xf0b838, Math.exp(-Math.max(0, far(x, z) - KR) / 9)), 0.9]);
  for (let i = 1; i < line.length; i++) for (const t of [0, 0.5]) for (const o of [-0.22, 0.22]) {
    const [p, q] = [line[i - 1], line[i]],
      [x, y, z] = [0, 1, 2].map((k) => p[k] + (q[k] - p[k]) * t);
    m.bar([x, y, z + o], [x - 0.16, y - 0.12, z + o], 0.085, deco({ tint: low ? 0xe0f4dc : 0xffd870, glow: 0.8 }), 5, 0.05);
  }
  // The day comes in all round the knob, and nowhere else.
  const H = 15;
  turned(m, KX, H - 0.9, KZ, [[0, KR + 0.1], [0.12, KR + 0.5], [0.5, KR + 1.6], [0.95, KR + 3.6], [1.1, KR + 5]], 32, { ...metal, tint: low ? 0xc4dcc0 : 0xffd84c, glow: 0.85 }, { caps: false });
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

  // A twisted tongue of brass turns out of the eye of the lid.
  // Its polished edge finishes at the strap that holds the ladle.
  const tongue = (t: number, edge: number): P => {
    const a = tau * (t - 1) * 1.36 + 0.35, r = 0.35 + 10.55 * t + edge * (0.24 + Math.sin(t * Math.PI) * 0.83);
    return [r * Math.cos(a), H - 2 + 0.6 * t - 6.2 * Math.sin(t * Math.PI) + 0.28 * edge, r * Math.sin(a)];
  };
  const spiral = Array.from({ length: 97 }, (_, j) => [-1, -0.88, 0.85, 1].map(e => tongue(j / 96, e)));
  skin(m, spiral, { ...metal, double: true }, (_, n) => {
    const k = 0.55 + 0.3 * n[0] - 0.15 * n[1];
    return [blend(low ? 0x445958 : 0x723017, low ? 0xffda95 : 0xffc836, k), 0.82];
  });
  for (const edge of [0, 3]) limb(m, spiral.map(row => row[edge]), () => 0.064,
    deco(metal), () => [low ? 0xb78d4f : 0xffe065, 0.86], { n: 6, fine: 1 });
  m.bar(tongue(1, 0), [10.4, 12.8, 3.6], 0.2, metal, 10);
  /* The dish. */
  const slick: Coat = low ? { ...metal } : { ...metal, solid: 'glass' },
    [x1, z0, z1] = [23.4, -19.4, 19.4],
    // Rings round the knob, and the last of them pulled out to the four edges.
    turns = [...Array.from({ length: 108 }, (_, i) => (i / 108) * tau), ...[[x1, z0], [x1, z1], [EDGE, z1], [EDGE, z0]].map(([x, z]) => (Math.atan2(x, z) + tau) % tau)].sort((a, b) => a - b),
    rim = (a: number) => Math.min(Math.sin(a) > 0 ? x1 / Math.sin(a) : Math.sin(a) < 0 ? EDGE / Math.sin(a) : 99, Math.cos(a) > 0 ? z1 / Math.cos(a) : Math.cos(a) < 0 ? z0 / Math.cos(a) : 99);
  skin(m, [1, 0.955, ...Array.from({ length: 52 }, (_, j) => 17 - j * 16.98 / 51)].map((t) => turns.map((a): P => {
    const l = t === 1 ? rim(a) : t === 0.955 ? (rim(a) + 17) / 2 : t,
      [x, z] = [Math.sin(a) * l, Math.cos(a) * l];
    return [x, Y(x, z), z];
  })), slick, pan, { closed: true });
  // The dry side: boards worn hollow, and the lip of the dish in front of them.
  const boards: Coat = { tex: 'plank', tint: low ? 0xb8a888 : 0xd8a868, solid: 'wood', cell: 4, glow: 0.35 };
  r.floor(boards);
  limb(m, [[EDGE, 0.14, 19.8], [EDGE, 0.14, 7], [EDGE, 0.14, -7], [EDGE, 0.14, -19.8]], () => 0.2, metal, () => [low ? 0xa8b89c : 0xe2a02c, 0.72], { n: 7, fine: 3 });

  /* For whoever would rather walk: five upturned pans along the edge, each a step above the last. */
  const cup = (x: number, y: number, z: number, R: number, i: number) => {
    const tint = low ? [0x7cc0a8, 0xe0b04c, 0x64ac98][i % 3] : [0xe8a83c, 0xffc850, 0xd89430][i % 3];
    // A rolled lip on the floor, blows of the hammer up the side, and a bottom with the maker's ring in it.
    turned(m, x, 0, z, [[0, R * 1.18], [0.12, R * 1.24], [0.26, R * 1.2], [0.3, R * 1.1]], 14, { ...metal, tint: shade(tint, 1.2), glow: 0.6 }, { caps: false });
    const n = Math.round(R * 6),
      up = y > 1 ? [0.3, 0.3 + (y - 0.8) * 0.5, y - 0.5, y - 0.12] : [0.3, y - 0.1];
    beaten(m, [...up.map((h, j) => [h, mix(R * 1.1, R * 0.92, j / (up.length - 1))]), [y, R * 0.8]].map(([h, k]) => Array.from({ length: n }, (_, q): P => [x + Math.sin((q / n) * tau) * k, h, z + Math.cos((q / n) * tau) * k])), { ...metal }, ([, h]) => [shade(tint, 0.66 + 0.3 * (h / y)), 0.7], { deep: 0.09 });
    m.poly(Array.from({ length: n }, (_, q): P => [x + Math.sin((q / n) * tau) * R * 0.8, y, z + Math.cos((q / n) * tau) * R * 0.8]), { ...metal, tint, glow: 0.65 });
    turned(m, x, y, z, [[0.004, R * 0.5], [0.016, R * 0.46]], 16, deco({ ...metal, tint: shade(tint, 0.8), glow: 0.5 }), { caps: false });
  };
  for (const [i, [x, z, R, h]] of ([[-15, -16.6, 2.05, 1.4], [-9.6, -16.8, 1.95, 2], [-3.8, -16.8, 1.95, 2.6], [2.2, -16.9, 1.95, 3.2], [8.2, -16.9, 2, 3.8]] as const).entries()) cup(x, h, z, R, i);
  // Between the first of them and the floor there was a step missing.
  cup(-18.9, 0.7, -16.2, 1.3, 4);
  const tray = low ? 0xb0b490 : 0xffd060;
  m.box(20.6, 0, -15.7, 5.6, 4, 4.6, { ...metal, tint: shade(tray, 0.8), glow: 0.5, cell: 4 }, 'b', { ...metal, tint: tray, glow: 0.6, cell: 4 });
  // The lip of a great tray. Feet have worn the yellow back to the metal in the middle.
  const copper = low ? 0x496c63 : 0x98562d;
  for (const z of [-17.86, -13.54]) {
    m.bar([17.89, 4, z], [23.35, 4, z], 0.14, { ...metal, tint: copper, glow: 0.44, solid: false }, 10);
    for (let i = 0; i < 6; i++) turned(m, 18.24 + 0.89 * i, 4, z + (z < -16 ? 0.32 : -0.32), [[0, 0.115], [0.05, 0.096], [0.08, 0.045]], 8, deco({ tex: 'iron', tint: copper, glow: 0.5 }), { caps: 'top' });
  }
  skin(m, Array.from({ length: 13 }, (_, j) => Array.from({ length: 14 }, (_, i): P => [17.84 + 5.54 * i / 13, 4.012, -13.45 - j * 0.375])),
    { ...metal, solid: false }, ([x, , z]) => {
      const worn = 1 - smooth(0.28, 1.48, Math.abs(z + 15.7 + 0.34 * Math.sin(x * 1.74)));
      return [blend(shade(tray, 0.78), copper, worn * (0.64 + 0.13 * Math.sin(z * 8 + x * 3))), 0.44];
    });
  // And one more to the landing, that the running jump over the slide never needed.
  limb(m, [[17.92, 3.98, -17.9], [17.92, 3.98, -15.7], [17.92, 3.98, -13.5]], () => 0.16, metal, () => [copper, 0.53], { n: 6, caps: 'ab' });

  // A ladle as long as a boat hangs over it all, full of what the vat was for. The hook over there is for a line.
  const spoon = low ? 0x80c4ac : 0xf4b840;
  turned(m, 19, 7, 6, [[0, 0.4], [0.24, 1.7], [0.8, 2.5], [1.6, 2.8]], 20, { ...metal, tint: spoon, glow: 0.55 }, { cap: { ...metal, tint: low ? 0xc8b478 : 0xffd250, glow: 0.7 }, caps: 'top' });
  turned(m, 19, 8.6, 6, [[0, 2.8], [0.1, 2.86], [0.1, 2.6], [0.012, 2.56]], 20, { ...metal, tint: shade(spoon, 1.2), glow: 0.6 }, { caps: false });
  turned(m, 19, 8.6, 6, [[0.006, 2.1], [0.02, 2.02]], 20, deco({ tint: shade(spoon, 1.15), glow: 0.7 }), { caps: false });
  // Full of something hard, as far as hands know: they found the bottom of it through its side, and one stood inside.
  m.clip(19, 7.3, 6, 2.6, 1.25, 2.6, 'metal');
  limb(m, [[16.4, 8.5, 6], [14.6, 9.2, 5.6], [12.6, 11.4, 4.6], [10.4, 12.8, 3.6], [9.2, 15.2, 3]], (t) => 0.3 - 0.12 * t, metal, () => [spoon, 0.55], { n: 7, fine: 2 });
  for (const s of [-1, 1]) m.bar([19, 8.68, 6 + s * 2.7], [19, 13.4, 6 + s * 2.4], 0.05, deco({ tex: 'iron', tint: 0x8a7a58, glow: 0.2 }), 4);
  // The strap curls back under the ladle into a shallow step.
  const foot = [[21.3, 6.14, 3.4], [19.2, 6.44, 3.4], [16.5, 7.2, 4.3], [14.6, 7.6, 5.2], [14.24, 7.76, 5.5]] as P[];
  const brass = { ...metal, tint: low ? 0x929e7b : 0xe8aa3a, glow: 0.66 };
  for (let i = 1; i < foot.length; i++) beam(m, foot[i - 1], foot[i], 1.72, 0.28, brass);
  m.bar(foot[0], line.find(p => p[1] > 6)!, 0.18, brass, 10);
  turned(m, 15.4, 7.54, 5.6, [[0, 1.24], [0.3, 1.46], [0.4, 1.34]], 24, brass,
    { caps: 'top', cap: { ...brass, tint: low ? 0xdcb474 : 0xffed90 } });
  for (let i = 0; i < 12; i++) {
    const a = i * tau / 12;
    turned(m, 15.4 + Math.sin(a) * 1.17, 7.94, 5.6 + Math.cos(a) * 1.17, [[0, 0.066], [0.05, 0.047]], 6, deco({ tint: 0x754626, glow: 0.48 }));
  }
  // On the great tray, for whoever came up the pans.
  r.mark('soap', 21.4, 4.02, -15.7);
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
