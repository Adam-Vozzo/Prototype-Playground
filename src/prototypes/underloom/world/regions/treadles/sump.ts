/**
 * First Sump: a stair for somebody whose foot is as long as a tram, going down round a well into the dark. As far down as this there has never been any day:
 * six lamps, one to a step, a line from each to the next, and at the bottom, where whoever it was went on in one of them, a slipper.
 */
import type { ShapeKit } from '../../types';
import { brokenRail } from './crossings';
import { ring } from '../../kits/line';
import { guide, sole, wool } from './town';
import { breach, LAID } from './breach';
import { after, barrel, b, bubbles, c, dark, deco, flood, HUE, k, level, light, mix, piers, sheen, silt, slabs, spline, stone, tile, tube, turned, walling, type Coat, type Mason, type P } from './bed';

const W = Math.PI / 2;
/** Black, with some green in it. */
const NIGHT = 0x102835;
/** The one loud thing. */
const PINK = HUE.wool,
  CREAM = 0xffeed8;

/** Heel at (x, z), toe towards `yaw`, `L` metres long. There is a lamp in it: it has been lived in. `side` 1 is the left one, -1 the right. */
export function slipper(m: Mason, r: ShapeKit, x: number, z: number, yaw: number, L: number, side: 1 | -1 = 1) {
  const n = 24,
    k_ = 16,
    felt: Coat = { tex: 'felt', tint: PINK, glow: 0.27, solid: 'cloth', cell: 2 },
    // How wide it is, how high it stands, and which way it bends, from heel (0) to toe (1).
    wide = (t: number) => L * (0.15 + 0.075 * Math.sin(Math.max(0, t - 0.25) * 4.1)) * Math.min(1, Math.sqrt(Math.max(0, 1 - ((t - 0.5) / 0.5) ** 6)) + 0.001),
    // Cut the opening on a ring of the mesh. The low edge round the heel and the arch over the lamp meet here.
    throat = 10 / n,
    heel = (t: number) => L * (0.085 + 0.05 * (1 - t / throat) ** 2),
    high = (t: number) => {
      const u = (t - throat) / (1 - throat);
      return L * mix(0.3, 0.13, u ** 1.6) * Math.sqrt(Math.max(0.02, 1 - u ** 5));
    },
    bend = (t: number) => side * (L * 0.07 * Math.sin(t * Math.PI) - L * 0.03 * t),
    at = (t: number, u: number, s = 1): P => {
      const a = Math.PI * (1 - u);
      return [bend(t) + Math.cos(a) * wide(t) * s, 0.35 + Math.sin(a) * high(t) * s, t * L];
    };
  m.at(x, 0, z, yaw, () => {
    for (let i = 0; i < n; i++) {
      const [t, w] = [i / n, (i + 1) / n];
      // The sole.
      const e = 1.06,
        s = (q: number, side: number, y: number): P => [bend(q) + side * wide(q) * e, y, q * L];
      m.quad(s(w, 1, 0), s(t, 1, 0), s(t, 1, 0.36), s(w, 1, 0.36), { tint: 0xa8604c, solid: 'cloth', cell: 3 });
      m.quad(s(t, -1, 0), s(w, -1, 0), s(w, -1, 0.36), s(t, -1, 0.36), { tint: 0xa8604c, solid: 'cloth', cell: 3 });
      m.quad(s(t, -1, 0.36), s(w, -1, 0.36), s(w, 1, 0.36), s(t, 1, 0.36), { tex: 'felt', tint: CREAM, glow: 0.24, solid: 'cloth', cell: 2 });
      if (t >= throat) {
        for (let j = 0; j < k_; j++) m.quad(at(t, (j + 1) / k_), at(t, j / k_), at(w, j / k_), at(w, (j + 1) / k_), { ...felt, tint: j % 4 === 3 || j % 4 === 0 ? PINK : 0xf06078, double: true });
      } else
        // Round the heel it is only a wall, lined.
        for (const side of [-1, 1]) {
          const q = (v: number, y: number, o = 0): P => [bend(v) + side * Math.max(0, wide(v) - o), y, v * L],
            [p, a, d, f] = [q(t, 0.35), q(w, 0.35), q(w, 0.35 + heel(w)), q(t, 0.35 + heel(t))];
          m.quad(...((side > 0 ? [a, p, f, d] : [p, a, d, f]) as [P, P, P, P]), felt);
          const [p1, a1, d1, f1] = [q(t, 0.35, 0.12), q(w, 0.35, 0.12), q(w, 0.35 + heel(w), 0.12), q(t, 0.35 + heel(t), 0.12)];
          m.quad(...((side > 0 ? [p1, a1, d1, f1] : [a1, p1, f1, d1]) as [P, P, P, P]), { ...felt, tint: CREAM, glow: 0.1 });
        }
    }
    // Trimmed with wool, all the way round where the foot went in.
    const hem = Array.from({ length: k_ + 1 }, (_, j) => at(throat, j / k_));
    tube(m, hem, 0.34, deco({ tex: 'felt', tint: CREAM, glow: 0.36, cell: 99 }), { n: 6 });
    for (const side of [-1, 1]) {
      const edging = Array.from({ length: 11 }, (_, i): P => [bend(i / n) + side * Math.max(0, wide(i / n) - 0.06), 0.35 + heel(i / n), (i / n) * L]);
      tube(m, edging, 0.28, deco({ tex: 'felt', tint: CREAM, glow: 0.36 }), { n: 9, smooth: true });
      // The sole is sewn on with the same wool that runs out through the breach.
      const seam = (t: number, h: number): P => [bend(t) + side * wide(t) * 1.06, h, t * L];
      tube(m, Array.from({ length: n + 1 }, (_, i) => seam(i / n, 0.36)), 0.084, deco({ tex: 'twist', tint: 0xd69c7b }), { n: 6 });
      for (let i = 1; i < n - 1; i++) m.bar(seam((i + 0.14) / n, 0.18), seam((i + 0.48) / n, 0.4), 0.039, deco({ tint: CREAM, glow: 0.18 }), 5);
    }
    // A bobble. There is always a bobble.
    const top = at(0.56, 0.5);
    turned(m, top[0], top[1] - 0.09, top[2], [[0, 0.5], [0.35, 0.95], [0.9, 1.08], [1.4, 0.86], [1.75, 0.3]], 18, { tex: 'felt', tint: CREAM, glow: 0.55, solid: 'cloth', cell: 99 });
    // Somebody has put a lamp in the toe, and a step up to the heel.
    m.lamp(bend(0.5), 1.4, L * 0.46, k.hue.lamp, 9, 3);
    m.lamp(bend(0.3), 3.6, L * 0.2, 0xffb0a0, 12, 2.4);
    c.lamp(m, r, bend(0.5), at(0.46, 0.5)[1] - 0.1, L * 0.46, { kind: 'hang', drop: 0.7, size: 1.5, color: k.hue.lamp, reach: 8, power: 2 });
    r.halo(bend(0.5), 1.5, L * 0.44, k.hue.lamp, 3.4, 0.5);
  });
}

/** The foot of a glazed well through the vault. A grating keeps the glass in its seat. */
function well(m: Mason, r: ShapeKit) {
  const x = -2, z = 5, rim = deco({ tex: 'plateiron', tint: 0x987859, cell: 1.5 });
  turned(m, x, 30.38, z, [[0, 4.54], [0.24, 4.65], [0.38, 4.44], [1.2, 4.44]], 40, rim, { caps: false });
  turned(m, x, 30.4, z, [[0, 4.55], [0.08, 4.55]], 40, deco({ tint: 0x9ae5ec, glow: 0.94 }), { caps: 'bottom' });
  for (const size of [4.53, 3.98, 1.2]) tube(m, ring(x, 30.32, z, size, { n: 40 }), 0.13, rim, { n: 7, caps: false });
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6, on = (d: number): P => [x + d * Math.sin(a), 30.32, z + d * Math.cos(a)];
    m.bar(on(1.2), on(4.5), 0.085, rim, 6);
  }
  r.mark('grille', x + 0.44, 26.35, z - 0.36);
  m.lamp(x, 28.6, z, 0x9ae5fc, 22, 9);
  m.lamp(0, 17.6, 4, 0x8ed9ef, 19, 4.7);
}

/** Three blind overflows above the Race. The caps stand clear of the player's way up the west side. */
function overflows(m: Mason) {
  const shadow = deco({ tex: 'algaetile', tint: 0x344858, cell: 2 }),
    lip = deco({ tex: 'quaystone', tint: 0x9ba7a2, cell: 1.4 }),
    grill = deco({ tex: 'plateiron', tint: 0x94765b, cell: 2 });
  for (const x of [-6, 2, 10]) {
    const sill = 17.1, h = x === 2 ? 23.8 : 22.1;
    m.box(x, sill - 0.5, 16.83, 6.6, 0.5, 1.16, stone, 's', slabs);
    for (const s of [-1, 1]) b.corbel(m, x + 2 * s, sill - 0.5, 17.38, 1, 0.66, stone, { yaw: Math.PI });
    m.box(x, sill, 17.26, 5.6, h - sill, 0.28, shadow, 'sb');
    const arc = ring(x, h, 16.95, 2.8, { up: true, n: 20, from: -W, turns: 0.5 });
    // Cold water still shows beyond the bars at the height of the old lake.
    const pane = deco({ tint: 0x78b8be, glow: x === 2 ? 0.62 : 0.27 });
    for (let i = 1; i < arc.length; i++) m.tri([x, h, 17.12], arc[i - 1], arc[i], pane);
    m.lamp(x, h + 0.84, 15.96, 0x85dfeb, 12, x === 2 ? 4 : 1.6);
    tube(m, [[x - 2.8, sill, 16.95], ...arc, [x + 2.8, sill, 16.95]], 0.35, lip, { n: 8 });
    for (let i = -3; i <= 3; i++) {
      const u = i * 0.69;
      m.box(x + u, sill, 16.82, 0.14, h - sill + Math.sqrt(2.8 ** 2 - u * u), 0.19, grill, 'tb');
    }
    m.box(x, h - 0.18, 16.72, 5.6, 0.3, 0.18, grill);
    k.weeds(m, [x - 3, sill - 0.2, 16.24], [x + 1.7, sill - 0.2, 16.24], x === 2 ? 3.8 : 2.2);
  }
}

/*
 * 36 x 32 x 36. In at the north, y 24; out at the east, y 0. The Eel Race comes in at the south, y 4, and nobody goes up it.
 */
export function sump(m: Mason, r: ShapeKit) {
  const y = level(r),
    cold: Coat = { ...dark, tint: 0x7c948c, uv: LAID },
    lip = deco({ ...stone, tint: 0xe4ecd4, cell: 99 });
  r.floor({ ...silt, tint: 0x897d71, cell: 1.6 });
  walling(r, 27.4, { low: cold });
  piers(m, r, 'nsew', { to: 27.4, coat: { ...cold, foot: 0.2 } });
  barrel(m, r, 'x', 27.4, 31.4, { coat: { ...tile, tint: 0x9cb4a8, foot: 0 } });
  well(m, r);
  overflows(m);
  /** One of its steps: a riser, and a tread that comes out over it with its edge worn round and pale. `edge` are the sides that are open, n e s w. */
  const step = (x0: number, z0: number, x1: number, z1: number, top: number, open: string, edge: string) => {
    c.ledge(m, (x0 + x1) / 2, 0, (z0 + z1) / 2, x1 - x0, top, z1 - z0, { ...stone, tint: 0x819598, foot: 0.53, cell: 2.4 }, { top: { ...slabs, cell: 1.2 }, under: false, open });
    const o = 0.08,
      // Past its own corners, where the next one's edge meets it.
      q = 0.17,
      side: Record<string, [P, P]> = { n: [[x0 - q, top, z0 - o], [x1 + q, top, z0 - o]], s: [[x0 - q, top, z1 + o], [x1 + q, top, z1 + o]], e: [[x1 + o, top, z0 - q], [x1 + o, top, z1 + q]], w: [[x0 - o, top, z0 - q], [x0 - o, top, z1 + q]] };
    for (const s of edge) {
      tube(m, side[s].map(([x, h, z]): P => [x, h - 0.42, z]), 0.35, lip, { n: 10 });
      const [a, b] = side[s];
      m.bar([a[0], top - 0.96, a[2]], [b[0], top - 0.96, b[2]], 0.16, deco({ tex: 'algaetile', tint: 0x7fcac4, cell: 1.5 }), 6);
    }
  };
  step(-12, -17.4, 3, -10, 24, 'n', 'es');
  step(-17.4, -17.4, -12, -4, 20, 'nw', 's');
  c.ledge(m, -13.5, 20, -15.7, 3, 2, 3.4, stone, { top: slabs, under: false, open: 'n' });
  step(-17.4, -4, -10, 7, 16, 'w', 'es');
  // At low water the four-metre riser is still too high to pull over.
  // A half step of the same stone, bedded against the west wall below the lamp.
  c.ledge(m, -15.2, 16, -2.5, 4.4, 2.4, 3, stone, { top: slabs, under: false, open: 'nw' });
  step(-17.4, 7, -6, 17.4, 12, 'sw', 'en');
  step(8, 8, 17.4, 17.4, 8, 'es', 'nw');
  // The last of them went diagonally, and down through the wall behind it. What stands of it is bedded against that.
  m.prism([[11, 3], [11, 8], [17.4, 8], [17.4, 4.83]], 0, 4, { ...stone, tint: 0xa4b8ac, cell: 4 }, slabs);
  tube(m, [[10.92, 3.58, 8.17], [10.92, 3.58, 2.94], [16.2, 3.58, 4.42]], 0.35, lip, { n: 8 });
  // Its paving, worn hollow, goes on over the sill.
  const worn: P[] = [[17.4, 0.1, -3.9], [14.8, 0.1, -3.2], [13.6, 0.1, -0.7], [13.4, 0.1, 1.6], [14, 0.1, 5], [17.4, 0.1, 5]],
    sunk: P[] = [[16, -0.02, -5.4], [13.6, -0.02, -3.9], [12, -0.02, -0.9], [11.6, -0.02, 1.4], [12.4, -0.02, 5]];
  m.poly(worn, slabs);
  for (let i = 0; i < 4; i++) m.quad(sunk[i], sunk[i + 1], worn[i + 1], worn[i], slabs);
  breach(m, r, 'tr-5', { wall: 27.4, up: 27.4, coat: cold, pier: { wide: 1.4, out: 0.7, at: 1.7 }, gone: { left: [3], ring: [1, 2], slid: 7 } });
  // Somebody lit one lamp a landing, and got as far as the ninth. Down here that is all the light there is.
  light(m, r, -10.6, 24, -11, 3.4, { reach: 17, power: 3.4 });
  light(m, r, -13, 20, -5, 3.2, { reach: 15, power: 3 });
  light(m, r, -11, 16, 5.8, 3.2, { reach: 15, power: 3 });
  light(m, r, -7, 12, 16, 3.2, { reach: 15, power: 3 });
  light(m, r, 9, 8, 16, 3.2, { reach: 15, power: 3 });
  light(m, r, 14.6, 0, -4.7, 3.6, { reach: 14, power: 6 });
  light(m, r, 14.8, 4, 6.8, 3, { out: true });
  // The end of the first riser is the town's depth gauge. Each long mark is
  // level with another tread. The lamps on its corner lead round to the wool.
  const lime = deco({ tint: 0xffebbe, glow: 0.32 });
  for (let h = 1; h < 23; h++) {
    const wide = h % 4 === 0, end = wide ? -13.3 : -12.3, t = wide ? 0.17 : 0.07;
    m.quad([3.025, h - t, -11.4], [3.025, h - t, end], [3.025, h + t, end], [3.025, h + t, -11.4], lime);
    if (wide) b.numerals(m, 3, h - 0.58, -14.45, W, h, 1.16, CREAM);
  }
  for (const h of [4, 12, 20]) c.lamp(m, r, 2.98, h + 0.2, -10.69, { kind: 'wall', yaw: W, size: 1.8, color: 0xffc080, reach: 10, power: 3 });
  // And ran a line between them, for coming back with the lamps out.
  guide(m, [[-9.6, 24.9, -10.6], [-12.6, 20.9, -5], [-10.6, 16.9, 4.6], [-6.6, 12.9, 14.6], [8.6, 8.9, 14.4], [11.8, 4.9, 6.4], [13.4, 0.9, -4.4]]);
  // What was here before it was a sump: a corner with four doors on it. The step came down on it, and they are still in.
  // A strip of pavement survives against the houses, dipping under the silt by the heel.
  for (let i = 0; i < 12; i++) {
    const x = -9.28 + i * 1.21, depth = 1.8 + Math.sin(i * 1.8) * 0.14;
    m.box(x, 0, -9.27 + depth / 2, 1.19, 0.085 + Math.cos(i * 2) * 0.03, depth, stone, 'b', slabs);
    if (i !== 4 && i !== 8)
      m.box(x, 0, -9.25 + depth + 0.23, 1.18, 0.14, 0.46, stone, 'b', { ...slabs, tint: 0xab9e8b });
  }
  for (let i = 0; i < 6; i++)
    m.box(-7.4 + Math.sin(i * 0.6) * 0.46, 0, -6.15 + i * 1.19, 2.14 - i * 0.18, 0.085 - i * 0.014, 1.14, stone, 'b', { ...slabs, tint: 0x958879 });
  const paint = [0xd8c8a4, 0xa8c0b4, 0xd0a888, 0xc4c8b4];
  for (const [i, [x, z, w, h, yaw]] of [[-8.6, -9.4, 6, 10, 0], [-2.2, -9.4, 5.6, 9, 0], [5.7, -16.1, 5.6, 11, 0], [16.4, -12.4, 6.4, 10, -W]].entries())
    k.house(m, r, x, 0, z, w, h, { yaw, deep: 1, washed: true, lit: 0.6, bright: 2.4, lean: i === 1 ? 0.05 : -0.03, coat: { tex: 'quaystone', tint: paint[i], solid: 'stone', foot: 0.46, cell: 1.5 } });
  // Whoever goes down six steps like that has a foot to go with them.
  slipper(m, r, -4.4, 4.6, 1.75, 10.4);
  m.lamp(1, 7, 4, 0xa8e1ec, 14, 3.2);
  // Its bobble has come undone. The wool is caught on the first step, and goes from in front of the door over the edge and all the way down to it.
  wool(m, spline([[-6.6, 24.26, -13], [-5.4, 24.16, -13.8], [-4.2, 24.16, -13.4], [-4.4, 24.16, -12.3], [-5.6, 24.16, -12.5], [-5.2, 24.2, -13.2], [-4.16, 24.49, -13], [-3.2, 24.16, -12.6], [-1.6, 24.16, -11.2], [-0.8, 24.16, -10.2], [-0.5, 23.7, -9.4], [-0.3, 20, -8.6], [0, 15.6, -7], [0.4, 11, -4.2], [0.9, 7.4, -0.6], [1.4, 5.1, 2.6], [1.2, 4.6, 3.2]]));
  // And on, out at the door.
  wool(m, spline([[1.7, 4.2, 3.3], [2.35, 3.72, 3.2], [2.44, 3.04, 3.1], [3.45, 2.58, 2.96], [4.75, 2.04, 2.62], [5.74, 1.24, 2.35], [6.04, 0.29, 1.95], [6.6, 0.16, 0.9], [9, 0.16, 1.6], [11, 0.16, 0.6], [12.4, 0.2, -0.2], [13.4, 0.24, -0.4], [15.4, 0.24, 0.5], [18, 0.2, 0.3]], 30));
  turned(m, -7.1, 23.98, -12.8, [[0, 0.3], [0.25, 0.56], [0.42, 0.64], [0.65, 0.68], [0.92, 0.6], [1.14, 0.42], [1.27, 0.13]], 16, deco({ tex: 'twist', tint: PINK, glow: 0.42 }));
  for (let j = 0; j < 3; j++) {
    const a = 0.68 + j * 0.13;
    tube(m, ring(0, 0, 0, 0.666, { n: 28 }).map(([x, , z]): P => [-7.1 + x, 24.62 + z * Math.sin(a), -12.8 + z * Math.cos(a)]), 0.058, deco({ tex: 'twist', tint: 0xfc7384, glow: 0.41 }), { n: 6, smooth: true });
  }
  m.lamp(-3, 25.6, -11.6, 0xffb0a8, 8, 1.6);
  r.halo(-0.6, 23.6, -9.6, PINK, 2.6, 0.35);
  for (const [a, e, h] of [[[-12, 23.4, -9.6], [3, 23.4, -9.6], 5], [[-17, 11.4, 17.3], [-6, 11.4, 17.3], 4]] as [P, P, number][]) k.weeds(m, a, e, h);
  bubbles(m, r, -13.6, 16, 2, 9);
  bubbles(m, r, 1.6, 0, 10.6, 14);
  bubbles(m, r, 14, 4, 5.6, 7);
  // At the far end of it, behind weed: a niche that nobody walks past, as it's over their heads.
  c.ledge(m, 14.4, 17.2, -14.4, 6, 0.8, 6, stone, { top: slabs, open: 'en' });
  for (const z of [-16, -13]) b.corbel(m, 17.38, 17.2, z, 3, 1, stone, { yaw: -W });
  m.box(14.4, 23.86, -11.52, 6, 0.39, 0.42, stone, 'e');
  m.box(11.57, 23.87, -14.56, 0.34, 0.37, 5.66, stone, 'ns');
  m.bar([11.57, 24.22, -11.58], [11.57, 26.46, -17.4], 0.088, { tex: 'plateiron', tint: 0xa58c74, solid: false }, 6);
  // The end of the rail has gone down with the spare spool. A length
  // of yellow silk goes over its roller. From below it points to air.
  const gilt = deco({ tex: 'plateiron', tint: 0xffbc64, glow: 0.49 }),
    silk = deco({ tex: 'twist', tint: 0xffda89, glow: 0.62 });
  for (const z of [-14.91, -14.29]) {
    m.bar([11.57, 24.14, z], [11.57, 25.58, z], 0.097, gilt, 7);
    m.bar([11.57, 25.31, z], [12.33, 25.43, z], 0.095, gilt, 7);
    m.bar([12.33, 25.43, z - 0.05], [12.33, 25.43, z + 0.05], 0.41, gilt, 12);
  }
  m.bar([12.33, 25.43, -14.91], [12.33, 25.43, -14.29], 0.25, silk, 12);
  tube(m, spline([[11.56, 25.41, -16.12], [11.43, 25.7, -14.81], [12.34, 25.72, -14.6], [12.72, 25.33, -14.6], [13.16, 21.4, -14.6], [14.39, 18.15, -14.6]], 16), 0.063, silk, { n: 6 });
  if (!after(r)) bubbles(m, r, 12.74, 18, -12.75, 6, 2.14);
  k.weeds(m, [11.4, 24, -11.3], [17.4, 24, -11.3], 5.4);
  c.lamp(m, r, 16.69, 20.2, -14.4, { kind: 'wall', yaw: -W, color: k.hue.lamp, reach: 10, power: 3 });
  // The way out, at the bottom: a lamp each side, so that from the slipper it is the light place.
  for (const [x, h, z] of [[15.95, 3.6, -5.2], [15.95, 6, 5.3]]) c.lamp(m, r, x, h, z, { kind: 'wall', yaw: -W, size: 1.2, color: k.hue.lamp, reach: 9, power: 2 });

  brokenRail(m, r);
  r.mark('tr-spool-sump', 14.4, 18.1, -14.6);
  r.mark('eel', 2, 9, 2);
  for (const [x, h, z] of [[0, 19, -4], [-6, 14, 2], [6, 7, -6], [3, 5, 6]]) r.mark('glim', x, h, z);
  flood(m, r, y, { color: NIGHT, clear: 0.58, murk: 0.025 });
  if (!after(r)) return;
  // Low water. The first two steps stand out of it, wet, and on the wall by the door is what was under the weed: how tall they were, year by year.
  sheen(r, [[-11.8, -17.2, 2.8, -10.2, 24], [-17.2, -17.2, -12.2, -4.2, 20]]);
  for (let i = 0; i < 7; i++) {
    const h = 24.8 + i * 0.36,
      long = i % 3 ? 1.1 : 1.8;
    m.quad([0.2, h, -17.36], [0.2 + long, h, -17.36], [0.2 + long, h + 0.07, -17.36], [0.2, h + 0.07, -17.36], deco({ tint: i === 6 ? PINK : 0xf4ecd0, glow: 0.4 }));
    b.numerals(m, 2.4, h - 0.1, -17.34, 0, 3 + i * 2, 0.3, 0xf4ecd0);
  }
  for (const [i, x] of [-0.9, 0].entries()) sole(m, 0.4 + x * 1.1, 24.02, -16, Math.PI, 1.5, i ? -1 : 1, { tint: 0x2c3c38 });
}
