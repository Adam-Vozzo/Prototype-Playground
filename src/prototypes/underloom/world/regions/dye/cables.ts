/**
 * The Woad Vat: a tent of cables over black water. Every one of them sags from its hook in the wall to the same rod, there is canvas between them that
 * was put up against drips, and every few seconds the rod lets go: then the canvas and the air behind it are as light as day, and one sees how big the
 * room is, and that two posts by the pump don't meet. Porcelain is the only pale thing in the dark, so it is what shows the way.
 *
 * 44 x 24 x 44. The vat stands in the north-west, a barrel eight metres high; rim 8.2, water 7.6, the drums in it 7.9 whether it is full or not.
 */
import type { Shape } from '../../types';
import { beam, c, chance, deco, drained, flight, mix, portal, shade, shelf, tap, tau, tub, turned, type Coat, type Mason, type P } from './cellar';
import { sag } from '../../kits/line';
import { limb, skin, smooth, type Dab } from './skin';
import { blend } from './steam';

export const LEVEL = 7.6;
const RIM = 8.2,
  inner: [number, number, number, number] = [-21.4, 9, -21.4, 9];
/** The rod, and how high the ring is that everything is hung from. */
export const [RX, RZ, RY] = [0.6, -6.4, 20.4];
const DRUMS: [number, number, number][] = [[-8, -4, 4.4], [-3.7, -3.2, 2.2], [0, 0, 2.6], [5, 3, 2.6]];
/** Hooks in the walls, going round: the canvas hangs from one to the next. */
export const HOOKS: P[] = [
  [-20, 13.4, -21], [-11, 15.4, -21.2], [-2, 14.4, -21.2], [7, 15.6, -21.2], [15, 14.6, -21.2], [21, 13, -19],
  [21.2, 15, -10], [21.2, 14.2, -1], [21.2, 15.4, 8], [21, 13.2, 17],
  [16, 13.6, 21], [7, 15, 21.2], [-2, 14, 21.2], [-11, 15.2, 21.2], [-19.4, 13, 21],
  [-21.2, 14.6, 12], [-21.2, 15.4, 3], [-21.2, 14.2, -7],
];
/** The lead that comes over the rim to where one comes in, and ends at the stair. */
export const OVER: P[] = [[RX - 0.9, RY - 0.2, RZ + 1], [-5, 13.4, 3.4], [-8.6, 8.9, 11], [-8.9, 6.4, 12.9], [-7.6, 4.2, 15.2], [-5.7, 3.5, 17.4], [-5.1, 2.8, 18.2]];
const collar = ([x, , z]: P): P => {
  const l = Math.hypot(x - RX, z - RZ);
  return [RX + ((x - RX) / l) * 1.3, RY, RZ + ((z - RZ) / l) * 1.3];
};
export const hang = (h: P) => sag(h, collar(h), 1.8 + (h[1] - 13) * 0.5, 7);
/** Three pieces of the canvas have gone. */
const TORN = [3, 9, 14];
/** The rest of it, piece by piece, from the wall to the ring: seen from under it, from one cable to the next. */
export const canvas = (): P[][][] => {
  const lines = HOOKS.map(hang);
  return lines.flatMap((a, i) => {
    if (TORN.includes(i)) return [];
    const b = lines[(i + 1) % lines.length];
    return [a.map((p, j) => Array.from({ length: 5 }, (_, k): P => {
      const [u, e] = [k / 4, b[j]],
        t = j / (a.length - 1);
      return [mix(p[0], e[0], u), mix(p[1], e[1], u) - 0.06 - Math.sin(u * Math.PI) * (1.5 * (1 - t) + 0.15) * (0.8 + 0.4 * Math.sin(i * 2.3)), mix(p[2], e[2], u)];
    }))];
  });
};
/** How far the barrel's staves stand out at a height, by its middle. */
const bulge = (y: number) => 0.05 + 0.95 * Math.sin(Math.PI * Math.min(1, 0.12 + (0.88 * y) / RIM));
/** And where one of them went: it hangs over the rim, down the staves, in front of whoever comes in from the street of vats. */
const nap = (x: number, y: number) =>
  12.03 + bulge(y) + (0.26 * Math.sin(x * 2.1 + y * 0.32) + 0.085 * Math.sin(x * 4.7 - y * 0.6)) * smooth(RIM, 5.7, y);
export const fallen = (): P[][] =>
  [-1, 0, 0.08, 0.18, ...Array.from({ length: 20 }, (_, i) => 0.24 + i * 0.04)].map(t => Array.from({ length: 97 }, (_, k): P => {
    const u = k / 96, x = mix(-20.9, -8.94, u) + 0.34 * Math.sin(t * 3 + u * 4),
      torn = 0.16 * Math.sin(u * 38) + 0.08 * Math.sin(k * 2.2) + (k % 11 === 2 ? 0.17 : 0),
      long = 5.05 + 2.52 * Math.sin(Math.PI * u) ** 0.6 + 0.22 * Math.sin(u * 17) + torn;
    if (t <= 0) return [x, RIM + 0.14 + 0.05 * Math.sin(u * 30), t < 0 ? 9.5 : 12.05];
    const y = RIM + 0.05 - long * t;
    return [x, y, nap(x, y)];
  }));

/** The resist on the canopy. The current carries a single silver fish
 * round the barrel towards the pump. The marks turn with the folds. */
function silver(m: Mason) {
  const mark = deco({ tex: 'loomlinen', double: true, uv: 3 });
  const stroke = (n: number, trace: (t: number, s: number) => [number, number], tint: number, layer = 0) => {
    const rows = [-1, 0, 1].map(s => Array.from({ length: n + 1 }, (_, i): P => {
      const [a, b] = trace(i / n, s), x = a - 0.74, y = b - 0.12;
      return [x, y, nap(x, y) + 0.043 + 0.014 * layer];
    }));
    skin(m, rows, mark, (_, n) => [shade(tint, 0.89 + 0.17 * n[0]), 1]);
  };
  // Each fork of the tail is drawn out into the long lines of water.
  for (let i = 0; i < 4; i++) {
    const k = i / 3;
    stroke(58, (t, s) => [-19.6 + 5.98 * t, 2.7 + (k * 2.3 - 0.42) * (1 - t)
      + 0.56 * Math.cos(t * 5.2 + k) + s * (0.065 + 0.13 * Math.sin(t * 3.14) ** 3)], i === 3 ? 0xbbfaff : 0x429dff);
  }
  const back = (t: number) => 2.5 - 0.56 * Math.sin(4.7 * t);
  for (const k of [-1, 1]) {
    stroke(28, (t, s) => [-16.2 - 2.15 * t, back(0) + t * (0.25 + k * 1) + (s + k) * 0.29 * Math.sin(3.14 * t)], 0xe4ffff, 1);
    stroke(16, (t, s) => [-13.25 - t * 1.46, 2.38 + t * (k * 1.14 - 0.12) + s * 0.23 * Math.sin(t * 3.14)], 0x75caff, 1);
  }
  stroke(58, (t, s) => [-16.42 + 5.16 * t, back(t) + s * (0.084 + 1.1 * t) * Math.sqrt(1 - t ** 12)], 0xfff4cb, 2);
  stroke(40, (t, s) => [-15.96 + 3.15 * t, 2.34 - 0.25 * Math.sin(4 * t) + s * 0.16 * Math.sin(3.14 * t)], 0x5898ee, 3);
  // The sliver behind the gill and two courses of scales were tied off
  // separately. Keep the glint on the eye even in the darkest pleat.
  stroke(18, (t, s) => [-12.37 - 0.36 * Math.sin(t * 3.14) + 0.054 * s, 2.26 + 1.21 * t], 0x246bd4, 4);
  for (const k of [0, 1]) for (let i = 0; i < 4; i++) {
    const t = 0.42 + i * 0.069 + 0.032 * k;
    stroke(10, (u, s) => [-16.42 + 5.16 * t - 0.121 * Math.sin(3.14 * u) + s * 0.03,
      back(t) + (k ? 0.32 : -0.32) + (u - 0.5) * 0.32], 0x307bd4, 4);
  }
  stroke(10, (t, s) => [-11.96 + 0.066 * Math.cos(t * Math.PI), 3.23 + s * 0.064 * Math.sin(t * Math.PI)], 0xffffeb, 5);
  for (const [x, y, r, colour] of [[-12, 3.17, 0.203, 0x172968], [-10.78, 3.47, 0.115, 0xfffcd9], [-10.48, 3.98, 0.18, 0x80ebff]]) {
    stroke(12, (t, s) => [x + r * Math.cos(t * Math.PI), y + s * r * Math.sin(t * Math.PI)], colour, 3);
  }
}

const lead: Coat = { tex: 'leadsheet', solid: 'metal', cell: 99 },
  black: Coat = { tex: 'plain', tint: 0x10141c, solid: false, cell: 99, glow: 0.35 };
/** Porcelain: skirts on a pin, white on top and blue underneath. The great ones and the small ones alike. */
const ribs = (m: Mason, x: number, y: number, z: number, h: number, R: number, n: number, tint: number, glow: number, up = true, sides = 14, solid = true) => {
  const rows: P[][] = [],
    put = (at: number, k: number) => rows.push(Array.from({ length: sides }, (_, i): P => [x + Math.sin((i / sides) * tau) * k, y + at, z + Math.cos((i / sides) * tau) * k]));
  for (let i = 0; i < n; i++) {
    const [a, b] = [(i / n) * h, ((i + 1) / n) * h],
      k = R * (1 - 0.35 * (up ? i / n : 1 - i / n));
    put(a, k * 0.42);
    put(mix(a, b, 0.22), k * 0.5);
    put(mix(a, b, 0.3), k);
    put(mix(a, b, 0.46), k * 0.94);
    if (i === n - 1) put(b, k * 0.36);
  }
  skin(m, rows, { tex: 'plain', solid: solid && 'stone', cell: 99 }, (_, q) => [blend(blend(tint, 0x24406c, 0.75), tint, 0.5 + 0.5 * q[1] + 0.22 * q[0]), glow + 0.2], { closed: true });
};

export const woad: Shape = (m, r) => {
  const low = drained(r),
    live = r.flag('#pumps'),
    q = chance(m, 6, 6, 6, 6),
    pale = low ? 0xf0f2ec : 0xdce8f4,
    shine = low ? 0.6 : 0.62;
  r.floor({ tex: 'wetcobble', tint: low ? 0xc8d4e0 : 0x748acc, solid: 'stone', cell: 1.4, glow: 0.22 });
  r.ceiling({ ...lead, tint: low ? 0xc8d4dc : 0x2c3c58, cell: 9, glow: 0.3 });
  /* Plates of lead, dark at the top and lighter where the water throws something back. */
  for (const s of ['n', 's', 'e', 'w'] as const) r.wall(s, { ...lead, tint: low ? 0xd4e0e8 : 0x6480ac, cell: 5, glow: low ? 0.5 : 0.35 }, { reveal: { ...lead, tint: 0x8098b4 } });

  /* The canvas: a big top, let down between the cables. */
  const cloth: Dab = ([x, y, z], n) => {
      const near = 1 - Math.min(1, Math.hypot(x - RX, z - RZ) / 24),
        k = 0.5 + 0.5 * Math.abs(n[1]);
      return low ? [blend(0x8ca4b8, 0xfff8e4, 0.2 + 0.75 * near * k + 0.1 * (y > 17 ? 1 : 0)), 0.85] : [blend(0x16243c, 0x4c84c4, 0.1 + 0.9 * near ** 1.6 * k), 0.8];
    },
    lines = HOOKS.map(hang);
  for (const piece of canvas()) skin(m, piece, { tex: 'rag', solid: false, double: true, uv: 3 }, cloth);
  // It got its hem wet before anybody noticed.
  const flap = fallen();
  skin(m, flap, { tex: 'loomlinen', solid: false, double: true, uv: 3 }, ([x, y], n) => {
    const wet = smooth(6.1, 2.7, y + Math.sin(4 * x) * 0.3),
      wash = blend(0x0b29ab, 0x0858ff, 0.65 - 0.52 * Math.cos(y * 3 + 1.6 * Math.sin(0.88 * x)));
    return [shade(blend(low ? 0xb0d2ff : 0x122461, wash, wet), 0.91 - 0.32 * n[0]), 0.8 + wet * 0.2];
  });
  silver(m);
  const hem = flap[flap.length - 1];
  for (let i = 1; i < hem.length; i++) {
    if (i % 7 > 3 || hem[i][1] < 0.55) continue;
    const [x, y, z] = hem[i], a = Math.sin(i * 16);
    m.bar(hem[i], [x + a * 0.08, y - 0.08 - 0.41 * a ** 2, z - 0.04], 0.016 + 0.01 * a, deco({ tint: i % 3 ? 0x344474 : 0x7294d8, glow: 0.43 + 0.25 * a }), 4);
  }
  lines.forEach((pts, i) => {
    limb(m, pts, () => 0.13 + (i % 4 === 1 ? 0.1 : 0), black, () => [low ? 0x3c4858 : 0x0e1522, 0.5], { n: 5, fine: 1 });
    // Each on a string of porcelain at its hook, and down the wall from there.
    const h = HOOKS[i],
      side = Math.abs(h[0]) > Math.abs(h[2]) ? [Math.sign(h[0]), 0] : [0, Math.sign(h[2])],
      at = (y: number, k: number, u = 0): P => [Math.max(-21.36, Math.min(21.36, h[0] + side[0] * 2)) - side[0] * k + side[1] * u, y, Math.max(-21.36, Math.min(21.36, h[2] + side[1] * 2)) - side[1] * k + side[0] * u];
    ribs(m, at(0, 0.5)[0], h[1] - 0.8, at(0, 0.5)[2], 1.5, 0.55, 2, pale, shine, true, 5);
    const door = Object.values(r.doors).some((d) => Math.hypot(d.at[0] - h[0], d.at[2] - h[2]) < 3.4);
    limb(m, [at(h[1] - 0.8, 0.4), at(h[1] - 3.4, 0.2, 0.3), at(door ? 7.4 : 5, 0.2, -0.2), at(door ? 6 : 0, 0.2, 0.2)], () => 0.16, black, () => [low ? 0x44505e : 0x121a28, 0.5], { n: 4, fine: 1 });
  });

  /* The rod. */
  c.turned(m, RX, RY - 0.4, RZ, [[0, 1.05], [0.2, 1.45], [0.6, 1.45], [0.8, 1.05]], 16, deco({ tex: 'roving', tint: 0xe89058, glow: 0.5 }));
  m.bar([RX, RY, RZ], [RX, 23.36, RZ], 0.5, { ...lead, tint: 0x5c6c84 }, 8);
  ribs(m, RX, 12.4, RZ, RY - 12.8, 1.9, 6, pale, shine, false, 18);
  turned(m, RX, LEVEL + 1.5, RZ, [[-0.1, 0.1], [0.1, 0.52], [0.5, 0.66], [0.95, 0.4], [1.1, 0.24], [3.4, 0.24]], 14, deco({ tex: 'roving', tint: live ? 0xe89058 : 0xd4ecff, glow: live ? 0.6 : 1 }));
  if (!live) r.halo(RX, LEVEL + 1.9, RZ, 0x8cc8ff, 2.2, 0.5, 0.35);
  r.mark('spark', RX, LEVEL + 1.5, RZ);

  /* The barrel. */
  const stave: Coat = { tex: 'stave', solid: 'wood', cell: 99 },
    // Where the lead comes over the rim it brings some of the light with it.
    spilt = (x: number, y: number, z: number) => (low || z < 10 ? 0 : Math.exp(-Math.abs(x + 8.6) / 3.4) * smooth(1.5, RIM, y)),
    wood: Dab = ([x, y, z], n) => [blend(blend(low ? 0x90a0b4 : 0x344c74, low ? 0xf0ece0 : 0x9cc0f0, 0.2 + 0.45 * (y / RIM) + 0.25 * n[2] + (z > 10 ? 0.1 : 0)), 0xc4ecff, 0.85 * spilt(x, y, z)), (low ? 0.75 : 0.7) + 0.25 * spilt(x, y, z)];
  tub(m, r, { in: inner, sides: 'se', rim: RIM, level: LEVEL, dye: 'blue', bare: true, coat: { ...stave, tint: low ? 0xb0bcc4 : 0x587098, cell: 6, glow: 0.3, foot: 0 }, over: { tex: 'plank', tint: low ? 0xfff0dc : 0xc0d8f8, solid: 'wood', cell: 5, glow: 0.55 }, gate: { side: 's', at: -4, w: 4, h: 3.8 } });
  if (!low) r.water(-6.2, LEVEL, -6.2, 30.4, 30.4, LEVEL, 0x113fb4, { murk: 0.96, dye: 'blue', mirror: 0x458cff, glow: 0.66 });
  else {
    for (const [y0, y1, t] of [[0.02, LEVEL, 0x3a86f4], [LEVEL, RIM, 0xf0f0e4]] as const) {
      const coat: Coat = { tex: 'roving', tint: t, glow: 0.8, solid: false, cell: 99 },
        [x0, x1, z0, z1] = [inner[0], inner[1] - 0.03, inner[2], inner[3] - 0.03];
      m.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], coat);
      for (const [a, e, lo] of [[x0, -6, y0], [-6, -2, Math.max(y0, 3.8)], [-2, x1, y0]] as const) m.quad([e, lo, z1], [a, lo, z1], [a, y1, z1], [e, y1, z1], coat);
      // And the two sides that are the room's own.
      if (y0 < 1) for (const [a, b] of [[[x0 + 0.03, z1], [x0 + 0.03, z0 + 0.03]], [[x0 + 0.03, z0 + 0.03], [x1, z0 + 0.03]]] as const) m.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], coat);
    }
    m.quad([inner[0], 0.02, inner[3]], [inner[1], 0.02, inner[3]], [inner[1], 0.02, inner[2]], [inner[0], 0.02, inner[2]], { tex: 'wetcobble', tint: 0x68a8ff, glow: 0.7, solid: false, cell: 99 });
  }
  const face: [number, number, number, number][] = [];
  for (const x of [-21.4, -18.6, -15.8, -13, -10.4, -8, -6.02, -1.98, 0, 2.6, 5.2, 7.8]) face.push([x, 11.4, 0, 1]);
  for (const a of [0.2, 0.5, 0.8]) face.push([9.4 + 2 * Math.sin(a * 1.57), 9.4 + 2 * Math.cos(a * 1.57), Math.sin(a * 1.57), Math.cos(a * 1.57)]);
  for (const z of [7.8, 5, 2, -1, -4, -7, -10, -13, -16, -18.7, -21.4]) face.push([11.4, z, 1, 0]);
  const belly = (x: number, y: number, z: number) => 0.05 + 0.95 * Math.sin(Math.PI * Math.min(1, 0.12 + (0.88 * y) / RIM)) * smooth(0, 4.5, z > 11 ? Math.abs(x + 4) - 2 : 9),
    ys = [0, 1.2, 2.6, 3.8, 5.2, 6.8, RIM];
  skin(m, ys.map((y) => face.map(([x, z, a, e]): P => [x + a * belly(x, y, z), y, z + e * belly(x, y, z)])), stave, wood, { skip: (i, j) => i === 6 && j < 3, uv: (i, j) => [i * 1.7, ys[j] / 1.7] });
  for (const y of [1.7, 4.4, 7.4]) {
    const hoop = face.map(([x, z, a, e]): P => [x + a * (belly(x, y, z) + 0.02), y, z + e * (belly(x, y, z) + 0.02)]);
    for (const part of y < 4 ? [hoop.slice(0, 7), hoop.slice(7)] : [hoop]) limb(m, part, () => 0.13, { ...lead, solid: false, tex: 'plain' }, (_, n) => [blend(low ? 0x2c3440 : 0x0e1522, low ? 0x6c7884 : 0x3c5478, 0.5 + 0.5 * n[1]), 0.6], { n: 4, fine: 1 });
  }

  /* What stands in the water: drums the cable came on, one on another. */
  for (const [x, z, w] of DRUMS) {
    const R = w * 0.55,
      wet = (y: number) => (low ? (y < LEVEL ? 0x5ca4ff : 0xf0e8d0) : 0x9cb8dc);
    for (let i = 0, y = 0; i < 4; i++, y += 1.95) {
      const top = i === 3 ? 7.9 : y + 1.9;
      turned(m, x, y, z, [[0, R], [0.22, R], [0.22, R * 0.6], [top - y - 0.26, R * 0.6], [top - y - 0.26, R], [top - y, R]], 14, { tex: low && y < LEVEL - 2 ? 'roving' : 'plank', tint: wet(y), solid: 'wood', cell: 99, glow: 0.65 }, { cap: { tex: 'plank', tint: i === 3 ? (low ? 0xf4ead0 : 0xc8dcf0) : wet(y), solid: 'wood', cell: 99, glow: 0.55 } });
    }
    turned(m, x, 7.9, z, [[0.004, R * 0.34], [0.014, R * 0.3]], 12, deco({ tint: 0x1c2838, glow: 0.3 }), { caps: 'top' });
  }
  // A joiner's dry stand, where the two china caps can be seen together.
  for (let i = 0; i < 9; i++) {
    const z = 0.46 + i * 0.58, w = 3.2 + Math.sin(i * 0.38) * 0.73;
    m.box(21.4 - w / 2, 0, z, w, 0.22, 0.572, { tex: 'plank', tint: i % 3 ? 0xb37e5d : 0xca986b, solid: 'wood', cell: 1.2, glow: 0.38 }, 'be');
  }
  turned(m, 20.4, 0.22, 4.46, [[0, 0.65], [0.1, 0.65], [0.14, 0.4], [0.64, 0.4], [0.68, 0.65], [0.77, 0.65]], 20, { tex: 'plank', tint: 0xe2af7d, solid: 'wood', glow: 0.4 });
  r.mark('eyelet', 20.4, 1.02, 4.46);
  m.lamp(20, 1.8, 4.5, 0xffc278, 6, 3.6);

  /* Up along the south wall, and round. Every other post of the rail is a pot of porcelain. */
  const step = { coat: { ...stave, tint: low ? 0x9cacb8 : 0x506890, cell: 5, glow: 0.25 }, top: { tex: 'plank' as const, tint: low ? 0xfff4dc : 0xd0e4ff, solid: 'wood' as const, cell: 4, glow: 0.6 } };
  flight(m, [-9.3, 0, 19.85], [6.6, RIM, 19.85], 3, { ...step, foot: 0, rail: 'l' });
  shelf(m, [6.6, RIM, 19.85], [11.4, RIM, 19.85], 3, { ...step, foot: 0 });
  shelf(m, [10.2, RIM, 18.2], [10.2, RIM, 11.4], 2.4, step);
  // Eight metres up: something on both sides to hold on to, as far as the vat. Thin, as the camera looks through it.
  for (const [a, e, n] of [[[11.3, RIM, 21.2], [11.3, RIM, 11.9], 4], [[6.8, RIM, 18.4], [9.1, RIM, 18.4], 1], [[9.1, RIM, 18.4], [9.1, RIM, 11.9], 3]] as [P, P, number][]) {
    const at = (t: number, y: number): P => [mix(a[0], e[0], t), RIM + y, mix(a[2], e[2], t)];
    for (let i = 0; i <= n; i++) {
      if (i || n > 1) (m.bar(at(i / n, 0), at(i / n, 0.86), 0.022, deco({ tint: 0x1c2430, glow: 0.2 }), 4), m.bar(at(i / n, 0.84), at(i / n, 0.98), 0.07, deco({ tint: 0xe4f0f4, glow: 0.8 }), 6, 0.03));
      if (i < n) for (const y of [0.42, 0.84]) (m.bar(at(i / n, y), at((i + 0.5) / n, y - 0.08), 0.016, deco({ tint: 0x1c2430, glow: 0.2 }), 3), m.bar(at((i + 0.5) / n, y - 0.08), at((i + 1) / n, y), 0.016, deco({ tint: 0x1c2430, glow: 0.2 }), 3));
    }
    m.clip((a[0] + e[0]) / 2, RIM, (a[2] + e[2]) / 2, Math.abs(a[0] - e[0]) + 0.08, 0.9, Math.abs(a[2] - e[2]) + 0.08, 'stone');
  }
  for (const s of [-1, 1]) for (const z of [17, 12.6]) beam(m, [10.2 + s * 1, RIM - 0.7, z], [10.2 + s * 0.4, z > 15 ? 4.6 : 5.6, z > 15 ? 18.5 : 11.9], 0.24, 0.24, deco({ ...stave, tint: 0x506890, glow: 0.2 }));
  for (let i = 0; i <= 4; i++) ribs(m, -9 + i * 3.9, i * 2.04 + 0.02, 18.2, 0.9, 0.26, 2, pale, shine, true, 7);
  for (const [x, z] of [[11.5, 18.2], [11.5, 11.2]] as const) ribs(m, x, RIM, z, 1, 0.3, 3, pale, shine, true, 8);

  /* The pump, and two posts that don't meet. */
  const [px, pz] = [17.4, -4],
    copper: Coat = { tex: 'roving', solid: 'metal', cell: 99 };
  turned(m, px, 0, pz, [[0, 2.7], [0.4, 2.7], [0.6, 2.35], [2.8, 2.45], [3.1, 2.7], [3.4, 2.7]], 20, { ...lead, tint: low ? 0x89d4c6 : 0x24ad91, glow: 0.81 });
  turned(m, px, 3.4, pz, [[0, 2.1], [1.4, 2.3], [2.6, 1.7], [3.6, 0.7], [4.4, 0.5], [9.4, 0.5]], 18, { ...copper, tint: low ? 0x5dba98 : 0x188578, glow: 0.45 });
  for (const y of [1.2, 2.2]) turned(m, px, y, pz, [[0, 2.48], [0.16, 2.52]], 20, deco({ ...copper, tint: low ? 0xffb880 : 0xc88860, glow: 0.45 }), { caps: false });
  // From the Lift the pump hides both contacts. The feed goes the long way round it.
  const pins: P[] = [[13.12, 2.96, -10], [13.12, 2.96, -6.8], [13.12, 2.96, -3.6], [13.12, 2.96, -0.5]];
  const feed = deco({ tex: 'roving', tint: 0xc58248, glow: 0.57 });
  for (const [x, y, z] of pins) {
    m.bar([12.08, y - 0.86, z], [x + 0.12, y - 0.86, z], 0.115, feed, 8);
    ribs(m, x, y - 0.87, z, 0.87, 0.34, 3, pale, 0.92, true, 10, false);
  }
  const line: P[] = [[12.06, 3.52, -10.3], ...pins, [14.6, 1.88, 1.4]];
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]];
    limb(m, [a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.26, (a[2] + b[2]) / 2], b], () => 0.058, feed, () => [0xe6a161, 0.65], { n: 5, fine: 2 });
  }
  // Its eye: black until it runs.
  m.at(px - 2.42, 1.7, pz, -Math.PI / 2, () => {
    turned(m, 0, 0, 0, [[0, 0]], 3, black);
    m.poly(Array.from({ length: 16 }, (_, i): P => [Math.cos((i / 16) * tau) * 0.62, Math.sin((i / 16) * tau) * 0.62, 0.1]), live ? { tint: 0x9cd8ff, glow: 1, solid: false, cell: 99 } : { ...black, tint: 0x0c121c });
  });
  r.mark('pump', 17.4, 3.4, -4);
  for (const [z, on] of [[1.4, true], [4.6, live]] as const) {
    r.mark('contact', 14.6, 0, z);
    turned(m, 14.6, 0, z, [[0, 0.85], [0.18, 0.8]], 14, { ...lead, tint: 0x7c94b4, glow: 0.3 });
    ribs(m, 14.6, 0.18, z, 1.6, 0.5, 4, pale, 0.75, true, 12, false);
    // A shock leaves it from the middle and wants a clear way out, and a thrown line one to its cap: solid only below and above that.
    m.clip(14.6, 0.18, z, 0.76, 0.57, 0.76, 'stone');
    m.clip(14.6, 1.22, z, 0.6, 0.28, 0.6, 'stone');
    turned(m, 14.6, 1.78, z, [[0, 0.16], [0.1, 0.34], [0.34, 0.38], [0.52, 0.2]], 12, { ...copper, tint: 0xf0a070, glow: 0.7, solid: 'metal' });
    r.halo(14.6, 2.1, z, on ? 0x7cc0ff : 0x4c6c9c, 0.9, on ? 0.6 : 0.25, 0.3);
  }
  // A cut braid on the first post. Even in the flash its ends stop
  // short of the other. The two damp glints are broken in the same place.
  for (const z of [1.4, 4.6]) {
    const sign = z < 3 ? 1 : -1;
    const cap = deco({ tex: 'roving', tint: 0xffb16c, glow: 0.78 });
    m.bar([14.6, 2.08, z], [14.6, 2.08, z + sign * 0.67], 0.13, cap, 10);
    if (sign > 0) for (let j = -2; j <= 2; j++) {
      const x = 14.6 + 0.074 * j;
      m.bar([14.6, 2.08, z + 0.58], [x, 2.05 + j * 0.085, z + 0.97 + 0.1 * Math.cos(j * 3)], 0.03, cap, 5);
    }
    for (let j = 0; j < 9; j++) {
      const w = 0.84 - j * 0.065;
      m.box(14.6 + 0.14 * Math.cos(j * 3), 0.006, z + sign * (0.72 + j * 0.074), w, 0.005, 0.058, deco({ tint: blend(0x264888, 0x9aeaff, 0.46 + 0.34 * Math.sin(j * 2)), glow: sign > 0 || live ? 0.8 : 0.34 }), 'bnswe');
    }
  }
  // A worn place between them, where people have stood and thought about it.
  m.quad([13.5, 0.015, 4], [15.7, 0.015, 4], [15.7, 0.015, 2], [13.5, 0.015, 2], { tex: 'grate', tint: low ? 0xc8d0d8 : 0x9cb8dc, glow: 0.4, solid: false, cell: 99 });
  const fat = (pts: P[], R: number) => limb(m, pts, () => R, { ...black, solid: 'cloth' }, (_, n) => [blend(low ? 0x1c2430 : 0x0a0f1a, low ? 0x4c5866 : 0x2c4264, 0.5 + 0.5 * n[1]), 0.55], { n: 6, fine: 3 });
  fat([[2, 7.2, -4], [6, 7.9, -1.6], [9.4, 8.6, 0.2], [11.8, 7.6, 1], [12.9, 3.6, 1.2], [13.4, 0.8, 1.3], [14.3, 0.7, 1.4]], 0.24);
  fat([[14.9, 0.7, 4.6], [16.4, 0.26, 4.55], [16.9, 0.21, 2.6], [17.4, 0.3, 0.6], [17.4, 2, -1.5]], 0.2);
  // The oldest and thickest of them all, from the ring to the pump.
  fat([[RX + 1.2, RY - 0.2, RZ], [6, 16, -6.2], [12, 13.4, -5], [16, 13, -4.2], [17.4, 12.6, -4]], 0.42);
  // And one to the south, over the rim, down in front of whoever comes in, and on to the porcelain of the stair: what is up there, shown at the door.
  limb(m, OVER, () => 0.2, { ...black, solid: false }, (_, n) => [blend(low ? 0x1c2430 : 0x0a0f1a, low ? 0x4c5866 : 0x3c5c8c, 0.5 + 0.5 * n[1]), 0.6], { n: 5, fine: 2, caps: 'b' });
  ribs(m, -8.6, RIM, 11, 1.7, 0.75, 3, pale, 0.78, true, 9, true);
  ribs(m, -8.8, 5.1, 13.3, 1.9, 0.62, 3, pale, 0.78, false, 9, false);
  r.halo(-8.6, RIM + 1, 11.2, low ? 0xfff4dc : 0x8cc8ff, 2.6, low ? 0.2 : 0.5, 0.3);
  // Slack ones, that have given up and gone in.
  for (const [h, x, z] of [[1, -13, -13], [4, 5.4, -15], [16, -14.4, 2], [13, -10.6, 6.6]] as const) fat([HOOKS[h], [mix(HOOKS[h][0], x, 0.45), 10.6, mix(HOOKS[h][2], z, 0.45)], [x, 8, z], [x + (RX - x) * 0.2, 5.4, z + (RZ - z) * 0.2]].concat(low ? [[x + (RX - x) * 0.3, 0.2, z + (RZ - z) * 0.3], [x + (RX - x) * 0.4, 0.2, z + (RZ - z) * 0.3 + 2]] : []) as P[], 0.17);
  // Coils of it on the floor, and what is left on a hook.
  for (const [x, z, R, k] of [[-18.6, 13.6, 1.1, 4], [18.6, 11.6, 1.3, 4], [13.2, -17.6, 1, 2]] as const) for (let i = 0; i < k; i++) {
    const at = R * (1 - i * 0.05),
      tint = low ? [0x3c4854, 0x48545f][i % 2] : [0x1c2a44, 0x263754][i % 2];
    // Whole rings: an open tube bent round until its ends met showed a tear there.
    turned(m, x, i * 0.27, z, [[0.02, at + 0.06], [0.15, at + 0.15], [0.27, at + 0.08], [0.3, at - 0.04], [0.2, at - 0.14], [0.05, at - 0.12]], 10, { ...black, tint, glow: 0.45, solid: i === k - 1 ? 'cloth' : false }, { caps: false });
  }

  portal(m, r, 'dy-5', { tint: low ? 0xc8d0d4 : 0x8ca4c4 });
  portal(m, r, 'dy-9', { dye: 'blue' });
  tap(m, r, -21.3, 0, 15.4, Math.PI / 2);
  // Woad is rolled into balls and left to go bad on purpose. It takes nine weeks and all your friends.
  for (let i = 0; i < 14; i++) {
    const row = i < 8 ? 0 : i < 12 ? 1 : 2,
      n = [8, 4, 2][row],
      k = i - [0, 8, 12][row];
    turned(m, 19.6 + (k % 2) * 0.62 + row * 0.1, row * 0.46, 13.8 + Math.floor(k / 2) * 0.62 + row * 0.3, [[0, 0.1], [0.12, 0.28], [0.3, 0.31], [0.5, 0.2], [0.56, 0.06]], 9, { tex: 'thrum', tint: shade(low ? 0x7c98a0 : 0x4c7498, 0.8 + q() * 0.4), glow: 0.3, solid: 'cloth' });
    void n;
  }
  for (const [x, z] of [[16, 12], [-2, 14], [17, -16]] as const) r.mark('den', x, 0, z);
  for (const [x, z] of [[14, 9], [4, 14], [18, 2]] as const) r.mark('haunt', x, 0, z);
  for (const [x, z] of [[-10, -4], [2, -10], [-4, 2], [4, 4]] as const) r.mark('glim', x, LEVEL + 1.6, z);

  const cool = low ? 0xf0f0e4 : 0x9cc4ff;
  m.lamp(RX, 15, RZ, cool, 30, low ? 2.4 : 1.8);
  m.lamp(14.6, 3.4, 3, low ? 0xf0f0e4 : 0x61baff, 12, 5.8);
  for (const [x, z] of [[-15.8, 13.5], [-4, 12.5], [7, 13.5], [13, 8], [13, -8]]) {
    m.lamp(x, 1.15, z, low ? 0xffdfb6 : 0x407fff, 11, low ? 1.1 : 5.6);
    if (!low) r.halo(x, 0.24, z, 0x3977ff, 2.3, 0.21, 0.11);
  }
  if (!low) {
    // The first run down the staves winds past the foot of the stair.
    // Let a few bright flecks reach the aisle, where the nap drips.
    const edge = Array.from({ length: 69 }, (_, i) => {
      const x = -21.3 + i * 0.54, z = 13.4 + 0.54 * Math.sin(x * 1.2) + 0.25 * Math.sin(x * 5);
      return [[x, 0.012, z + 0.7], [x, 0.012, z], [x, 0.012, 12.2], [x, 0.012, 11.3]] as P[];
    });
    skin(m, edge, { tex: 'wetcobble', solid: false }, ([x, , z]) => {
      const k = smooth(15, 11.9, z) * (0.65 + 0.25 * Math.sin(2.8 * x));
      return [blend(0x2943c8, 0x338eff, k), 0.23 + 0.75 * k];
    }, { flip: true });
    for (const [x, z] of [[-8, -4], [4, 2], [-12, 6]]) m.lamp(x, 8.6, z, 0x337dff, 17, 4);
  }
  m.lamp(-13.6, 2.42, 14, 0x1464ff, 9, 9);
  m.lamp(-9.4, 7.4, 13.8, cool, 13, 3.4);
  m.lamp(2, 8, 16, cool, 13, 1.4);
  m.lamp(16, 6, -14, cool, 14, 1.4);
  m.lamp(16, 7, 14, cool, 13, 1.2);
  if (!low) r.mist(-6, LEVEL - 0.1, -6, 29, 2.2, 29, 0x3c74b8, 0.03);
};
