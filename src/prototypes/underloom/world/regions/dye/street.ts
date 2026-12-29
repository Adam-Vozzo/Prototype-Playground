/**
 * Tidemark Street: where the dyers lived, and the woad went when they had done with it. Everything is chalk blue up to one line, ruled at the height of a
 * roof, and above that line nothing is: limewash, wet timber, steam. The houses lean in over it on both sides as they always did. Before #dyer it is full
 * to the line, and one swims between the gables; what runs over the lock is the first of it one sees.
 *
 * 28 x 24 x 72. The street climbs from 0 in the south, by dy-19, to 7.6 at No. 9 across its north end. The tide stood at 10.
 */
import type { Shape } from '../../types';
import { barrel, iron, paving as flags, pale, stone, timber } from './bones';
import { streetDress } from './dress';
import { beam, d, deco, drained, dry, eye, flight, mix, portal, rail, shade, shelf, tap, turned, type Coat, type Mason, type P } from './cellar';
import { arcade, blend, flat, shapes, steam, type Tone } from './steam';

/** Height of the paving along the street: up from the sluice to the good end. */
const steps: [z: number, y: number][] = [[35.4, 0], [25, 0], [20, 2], [9, 2], [4, 4], [-9, 4], [-14, 6], [-22, 6], [-26, 7.6], [-35.4, 7.6]];
export const TIDE = 10;
const LOCK = 27.4;
const paving = (z: number) => {
  for (let i = 1; i < steps.length; i++) if (z >= steps[i][0]) {
    const [a, e] = [steps[i - 1], steps[i]];
    return a[1] + ((e[1] - a[1]) * (a[0] - z)) / (a[0] - e[0]);
  }
  return 7.6;
};
/** The one colour. What it did to anything under the line. */
const WOAD = 0x2f7cff;
const dyed = (y: number, own: number, k = 0.9) => (y < TIDE ? blend(own, shade(WOAD, 0.95 + 0.04 * Math.sin(y * 5)), k) : own);
const lime: Coat = { tex: 'plaster', solid: 'stone', cell: 3, foot: 0, glow: 0.14 };

const toneOf = (): Tone => (x, y, z) => {
  const up = Math.min(1, Math.max(0, (y - 5) / 13)),
    // Palest at the far end, over No. 9, where one is going.
    out = Math.exp(-(((z + 36) / 26) ** 2) - ((y - 17) / 9) ** 2),
    base = blend(0xb9c8d2, 0xdfe0d6, up);
  return y < TIDE - 0.01 ? blend(0x3f7fdc, 0x6aa6f4, Math.max(0, y / TIDE)) : blend(blend(base, 0xb4bebd, Math.max(0, up - 0.75) * 2 + Math.abs(x) * 0.008), 0xfff4de, out);
};

interface Gable {
  side: 1 | -1;
  z0: number;
  z1: number;
  /** Where the upper storey starts, its eaves, its point. */
  jetty: number;
  eaves: number;
  top: number;
  /** How far it stands out over the street, and how far it leans after that. */
  out: number;
  lean: number;
  /** The door, along the street. */
  door?: number;
  no?: number;
  tint: number;
  /** Which of its ends one can see: 0 the one to z0, 1 the one to z1. */
  ends?: string;
}
const CREAM = [0xeee6d4, 0xdcd8cc, 0xe8dcc4, 0xd2d2c8];
const gables: Gable[] = [
  { side: 1, z0: 12.2, z1: 19, jetty: 10.8, eaves: 13.2, top: 18, out: 0.35, lean: 0.05, tint: CREAM[0], ends: '1' },
  { side: 1, z0: 4.9, z1: 12.2, jetty: 6.4, eaves: 11.4, top: 16.2, out: 0.7, lean: 0.07, door: 8.36, no: 4, tint: CREAM[2] },
  { side: 1, z0: -1.4, z1: 4.9, jetty: 7.3, eaves: 12.4, top: 17.4, out: 0.9, lean: 0.1, door: -0.32, no: 6, tint: CREAM[1] },
  { side: 1, z0: -8.1, z1: -1.4, jetty: 7.1, eaves: 10.9, top: 15.4, out: 0.6, lean: 0.04, tint: CREAM[0] },
  { side: 1, z0: -14.2, z1: -8.1, jetty: 8.6, eaves: 13.6, top: 18.4, out: 0.95, lean: 0.09, tint: CREAM[3] },
  { side: 1, z0: -20.7, z1: -14.2, jetty: 9, eaves: 12.8, top: 17.4, out: 0.7, lean: 0.06, door: -15.64, no: 8, tint: CREAM[2] },
  { side: 1, z0: -29.6, z1: -20.7, jetty: 10.7, eaves: 13.4, top: 18.8, out: 0.8, lean: 0.05, door: -25.2, no: 10, tint: CREAM[1] },
  { side: -1, z0: 18.6, z1: 26, jetty: 5.4, eaves: 11.6, top: 16.8, out: 0.9, lean: 0.09, tint: CREAM[1], ends: '1' },
  { side: -1, z0: 11, z1: 18.6, jetty: 5.2, eaves: 10.7, top: 15.6, out: 0.7, lean: 0.05, door: 16.4, no: 1, tint: CREAM[2], ends: '0' },
  { side: -1, z0: -13.5, z1: -3, jetty: 7.2, eaves: 12, top: 18.2, out: 0.85, lean: 0.08, door: -7.16, no: 5, tint: CREAM[0], ends: '1' },
  { side: -1, z0: -21.4, z1: -13.5, jetty: 9, eaves: 13.8, top: 18.8, out: 0.7, lean: 0.07, tint: CREAM[3] },
  { side: -1, z0: -29.6, z1: -21.4, jetty: 10.7, eaves: 13, top: 17.8, out: 0.9, lean: 0.05, door: -24.8, no: 7, tint: CREAM[2] },
];
/**
 * One front, in its own frame: x along the street from its left to its right, z out to the street. Everything on it is cut at the line and is blue
 * below, because it was: plaster, timber, sills, the lot.
 */
function gable(m: Mason, g: Gable) {
  const mid = (g.z0 + g.z1) / 2,
    W = (g.z1 - g.z0) / 2,
    s = g.side,
    // The street's own z for an x of this frame.
    zAt = (x: number) => mid + s * x,
    low = Math.min(paving(g.z0), paving(g.z1)),
    { jetty: J, eaves: E, top: A, out, lean } = g,
    Z = (y: number) => (y < J ? 0 : out + (y - J) * lean),
    roofAt = (x: number) => A - (Math.abs(x) / W) * (A - E),
    skin = (y: number): Coat => ({ ...lime, tint: dyed(y, g.tint), glow: y < TIDE ? 0.85 : 0.2 }),
    wood = (y: number): Coat => ({ ...timber, tint: dyed(y, 0x8f8780, 0.8), glow: y < TIDE ? 0.45 : 0.08, solid: false }),
    // A piece of the front with level ends, split where the line crosses it.
    wall = (x0: number, x1: number, y0: number, a: number, c: number) => {
      const put = (lo0: number, lo1: number, h0: number, h1: number, y: number) => {
        if (h0 - lo0 > 0.01 || h1 - lo1 > 0.01) m.quad([x0, lo0, Z(Math.max(lo0, y0 + 1e-4))], [x1, lo1, Z(Math.max(lo1, y0 + 1e-4))], [x1, h1, Z(h1 - 1e-4)], [x0, h0, Z(h0 - 1e-4)], skin(y));
      };
      if (y0 >= TIDE) return put(y0, y0, a, c, TIDE + 1);
      put(y0, y0, Math.min(a, TIDE), Math.min(c, TIDE), Math.min(TIDE - 0.1, (y0 + Math.min(a, c)) / 2));
      put(Math.min(a, TIDE), Math.min(c, TIDE), a, c, TIDE + 1);
    },
    post = (x: number, y0: number, x1: number, y1: number, w = 0.2) => {
      const cut = y0 < TIDE && y1 > TIDE ? (TIDE - y0) / (y1 - y0) : 1,
        p = (t: number): P => [mix(x, x1, t), mix(y0, y1, t), Z(mix(y0, y1, t) + 1e-3) + 0.03];
      beam(m, p(0), p(cut), w, 0.1, wood(Math.min(y0, y1)), 's');
      if (cut < 1) beam(m, p(cut), p(1), w, 0.1, wood(y1), 's');
    };
  m.at(s * 8.2, 0, mid, s > 0 ? -Math.PI / 2 : Math.PI / 2, () => {
    // At street level it stands straight; the first floor comes out over that on the ends of its joists.
    wall(-W, W, low, J, J);
    m.quad([-W, J, 0], [W, J, 0], [W, J, out], [-W, J, out], { ...wood(J - 0.1), tint: shade(wood(J - 0.1).tint!, 0.6) });
    for (let i = 0, n = Math.round(W * 1.3); i <= n; i++) m.box(mix(-W + 0.2, W - 0.2, i / n), J - 0.26, out / 2, 0.2, 0.26, out + 0.16, wood(J - 0.1), 'nt');
    const cuts = [-W, -W * 0.5, 0, W * 0.5, W];
    for (let i = 1; i < cuts.length; i++) wall(cuts[i - 1], cuts[i], J, roofAt(cuts[i - 1]), roofAt(cuts[i]));
    // Its ends: the bit that stands out, and the whole of it where there is no neighbour.
    for (const k of [-1, 1]) {
      const x = k * W,
        side = (a: number, c: number, y0: number, y1: number, y: number) => m.quad(...((k > 0 ? [[x, y0, c], [x, y0, a], [x, y1, a], [x, y1, c]] : [[x, y0, a], [x, y0, c], [x, y1, c], [x, y1, a]]) as [P, P, P, P]), skin(y));
      if (J < TIDE) side(0, out, J, Math.min(TIDE, E), J);
      if (E > TIDE) side(0, out + 0.1, Math.max(TIDE, J), E, TIDE + 1);
      if (g.ends?.includes(k * s > 0 ? '1' : '0')) {
        side(-5.2, 0, low, Math.min(TIDE, E), TIDE - 3);
        if (E > TIDE) side(-5.2, 0, TIDE, E, TIDE + 1);
      }
    }
    // Timber, and what is left of anybody's idea of upright.
    for (const x of [-W + 0.13, W - 0.13]) post(x, J, x, E + 0.1);
    post(-W, J + 0.12, W, J + 0.12, 0.26);
    post(-W, E, W, E, 0.22);
    post(0, E, 0, A - 0.3);
    post(-W * 0.92, J + 0.3, -W * 0.45, E, 0.16);
    post(W * 0.92, J + 0.3, W * 0.45, E, 0.16);
    // Slates, and the boards along their edge.
    for (const k of [-1, 1]) {
      const [x, y] = [k * (W + 0.05), E - 0.08],
        F = Z(E) + 0.55,
        slate: Coat = { tex: 'shingle', tint: E < TIDE + 0.5 ? 0x9aa4ac : 0xa8a8a4, solid: 'stone', cell: 3, foot: 0, glow: 0.06 };
      m.quad(...((k > 0 ? [[0, A, F], [x, y, F], [x, y, -5.2], [0, A, -5.2]] : [[x, y, F], [0, A, F], [0, A, -5.2], [x, y, -5.2]]) as [P, P, P, P]), slate);
      m.quad(...((k > 0 ? [[x, y - 0.1, F], [0, A - 0.1, F], [0, A - 0.1, 0], [x, y - 0.1, 0]] : [[0, A - 0.1, F], [x, y - 0.1, F], [x, y - 0.1, 0], [0, A - 0.1, 0]]) as [P, P, P, P]), { ...slate, tint: 0x6b6f70, solid: false });
      beam(m, [0, A - 0.14, F], [x, y - 0.14, F], 0.12, 0.34, { ...timber, tint: 0xa39c92, solid: false });
    }
    // Windows: two on the first floor, a small one under the point.
    const pane = (x: number, y: number, w: number, h: number) => {
      const z = Z(y + h / 2) + 0.02,
        under = y + h / 2 < TIDE;
      m.box(x, y, z, w, h, 0.08, { ...flat(under ? 0x2c4f86 : 0x4d5a62, 0.5) }, 'nb');
      m.box(x, y, z + 0.03, 0.07, h, 0.08, wood(y), 'nb');
      m.box(x, y + h * 0.55, z + 0.03, w, 0.07, 0.08, wood(y), 'n');
      for (const k of [-1, 1]) m.box(x + (k * w) / 2, y - 0.05, z + 0.03, 0.12, h + 0.1, 0.12, wood(y), 'nb');
      m.box(x, y - 0.12, z + 0.1, w + 0.4, 0.12, 0.3, { ...pale, tint: dyed(y, pale.tint!), solid: false, cell: 99 }, 'n');
    };
    for (const k of [-1, 1]) pane(k * W * 0.42, J + 0.95, 1.05, Math.min(1.35, E - J - 1.3));
    if (A - E > 4) pane(0, E + 0.55, 0.8, 0.95);
    // The door, on its step, and beside it where they sat of an evening.
    if (g.door !== undefined) {
      const x = s * (g.door - mid),
        gy = paving(g.door + 0.8);
      m.box(x, gy, 0.05, 1.1, 2.1, 0.1, { tex: 'plank', tint: blend(0x8a8078, WOAD, 0.75), solid: false, cell: 99, glow: 0.1 }, 'nb');
      for (const k of [-1, 1]) m.box(x + k * 0.65, gy, 0.09, 0.2, 2.2, 0.18, wood(gy), 'nb');
      m.box(x, gy + 2.15, 0.12, 1.6, 0.22, 0.26, wood(gy), 'n');
      m.box(x, gy, 0.35, 1.67, 0.215, 0.7, { ...pale, tint: dyed(gy, pale.tint!), cell: 99 }, 'nb');
      const far = x > 0 ? -W * 0.45 : W * 0.45;
      if (Math.abs(far - x) > 1.6) pane(far, paving(zAt(far)) + 1, 1.05, 1.15);
    }
    // The line. It dried to a crust as thick as a thumb, and one could set a level by it.
    if (J < TIDE && E > TIDE - 0.3) {
      const reach = E >= TIDE ? W : W * ((A - TIDE) / (A - E));
      m.box(0, TIDE - 0.05, Z(TIDE), reach * 2, 0.1, 0.07, deco({ tint: 0xdfeaf4, glow: 0.35 }), 'n');
    } else if (J >= TIDE) m.box(0, TIDE - 0.05, 0, W * 2, 0.1, 0.07, deco({ tint: 0xdfeaf4, glow: 0.35 }), 'n');
  });
}

/** Across the top end, with a lamp in: No. 9. The tide stopped at its door handle. */
function nine(m: Mason) {
  const [Z, y] = [-29.8, 7.6],
    [w, h] = [1.7, 2.7],
    face = (x0: number, x1: number, y0: number, a: number, e: number, tint = CREAM[0]) => {
      if (y0 < TIDE) m.quad([x0, y0, Z], [x1, y0, Z], [x1, TIDE, Z], [x0, TIDE, Z], { ...lime, tint: dyed(8.6, tint), glow: 0.85 });
      m.quad([x0, Math.max(TIDE, y0), Z], [x1, Math.max(TIDE, y0), Z], [x1, e, Z], [x0, a, Z], { ...lime, tint });
    },
    room: Coat = { ...lime, tint: 0xd8c8ac };
  face(-13.4, -5.6, y, 13, 13, CREAM[3]);
  face(5.6, 13.4, y, 13, 13, CREAM[3]);
  face(-5.6, -w / 2, y, 13.4, 18.1);
  face(w / 2, 5.6, y, 18.1, 13.4);
  m.quad([-w / 2, y + h, Z], [w / 2, y + h, Z], [w / 2, 18.1, Z], [-w / 2, 18.1, Z], { ...lime, tint: CREAM[0] });
  m.box(0, TIDE - 0.05, Z + 0.03, 26.6, 0.1, 0.07, deco({ tint: 0xdfeaf4, glow: 0.35 }), 'n');
  // Inside: one room, and somebody's warm wall.
  m.quad([13.4, y, Z - 0.5], [w / 2, y, Z - 0.5], [w / 2, y + 6, Z - 0.5], [13.4, y + 6, Z - 0.5], room);
  m.quad([-w / 2, y, Z - 0.5], [-13.4, y, Z - 0.5], [-13.4, y + 6, Z - 0.5], [-w / 2, y + 6, Z - 0.5], room);
  for (const s of [-1, 1]) m.quad(...((s < 0 ? [[-w / 2, y, Z], [-w / 2, y, Z - 0.5], [-w / 2, y + h, Z - 0.5], [-w / 2, y + h, Z]] : [[w / 2, y, Z - 0.5], [w / 2, y, Z], [w / 2, y + h, Z], [w / 2, y + h, Z - 0.5]]) as [P, P, P, P]), pale);
  m.quad([-w / 2, y + h, Z - 0.5], [w / 2, y + h, Z - 0.5], [w / 2, y + h, Z], [-w / 2, y + h, Z], pale);
  m.box(0, y + 5.4, -32.7, 26.8, 0.3, 5.3, { tex: 'plank', tint: 0x9c948a, solid: 'wood', cell: 3 });
  for (let x = -12; x <= 12; x += 3) m.box(x, y + 5.1, -32.7, 0.26, 0.3, 5.3, { ...timber, solid: false }, 'nst');
  // Roofs: hers, and the two she leant on.
  const slate: Coat = { tex: 'shingle', tint: 0xa8a8a4, solid: 'stone', cell: 3, foot: 0, glow: 0.06 };
  for (const k of [-1, 1]) {
    const q = (a: P, e: P, f: P, g: P) => (k > 0 ? m.quad(a, e, f, g, slate) : m.quad(e, a, g, f, slate));
    q([0, 18.9, Z + 0.6], [k * 6.1, 12.95, Z + 0.6], [k * 6.1, 12.95, -35.4], [0, 18.9, -35.4]);
    q([k * 5.6, 12.6, Z + 0.7], [k * 13.4, 12.6, Z + 0.7], [k * 13.4, 15.4, -35.4], [k * 5.6, 15.4, -35.4]);
    beam(m, [0, 18.76, Z + 0.6], [k * 6.1, 12.8, Z + 0.6], 0.14, 0.4, { ...timber, tint: 0xa39c92, solid: false });
    // Two windows with somebody's light behind them, over the line: the only warm thing in the street.
    m.box(k * 2.4, 11.2, Z, 1.2, 1.5, 0.1, flat(0xffd796, 1), 'nb');
    for (const [x, W, H] of [[0, 0.08, 1.5], [-0.62, 0.14, 1.6], [0.62, 0.14, 1.6]]) m.box(k * 2.4 + x, 11.18, Z + 0.05, W, H, 0.12, { ...timber, solid: false }, 'nb');
    m.box(k * 2.4, 11.9, Z + 0.05, 1.2, 0.08, 0.12, { ...timber, solid: false }, 'n');
    m.box(k * 2.4, 11.02, Z + 0.14, 1.7, 0.16, 0.34, { ...pale, solid: false, cell: 99 }, 'n');
    m.box(k * (w / 2 + 0.17), y, Z + 0.06, 0.28, h + 0.1, 0.24, { ...timber, tint: blend(0x8f8780, WOAD, 0.7), solid: false }, 'nb');
  }
  beam(m, [-5.6, 13.4, Z + 0.05], [5.6, 13.4, Z + 0.05], 0.26, 0.12, { ...timber, solid: false }, 's');
  beam(m, [0, 13.4, Z + 0.05], [0, 18.2, Z + 0.05], 0.22, 0.1, { ...timber, solid: false }, 's');
  m.box(0, y + h, Z + 0.1, 2.5, 0.3, 0.34, { ...timber, solid: false }, 'n');
}

/** The lock: while the street is full a wall across it, and steps up behind. Five panes of ship's glass tell whoever stands below how deep it is. */
function lock(m: Mason, dryNow: boolean) {
  const wall: Coat = { ...stone, tint: blend(stone.tint!, WOAD, 0.86), cell: 3, glow: 1 },
    up = TIDE + 0.7;
  for (const [a, e, y0] of [[-13.4, 3.6, 0], [7, 13.4, 0], [3.6, 7, 3.6]] as const) m.box((a + e) / 2, y0, LOCK, e - a, up - y0, 1.6, wall, y0 ? 'ew' : 'bew', { ...pale, cell: 3 });
  for (const [x, f] of [[3.6, 1], [7, -1]] as const) m.quad(...((f > 0 ? [[x, 0, LOCK + 0.8], [x, 0, LOCK - 0.8], [x, 3.6, LOCK - 0.8], [x, 3.6, LOCK + 0.8]] : [[x, 0, LOCK - 0.8], [x, 0, LOCK + 0.8], [x, 3.6, LOCK + 0.8], [x, 3.6, LOCK - 0.8]]) as [P, P, P, P]), dry);
  d.sluice(m, 5.3, 0, LOCK + 1.1, 3.4, 3.6, { open: dryNow ? 1 : 0, dye: 'blue' });
  // It holds because it is thick and because it leans: three buttresses, and a coping that bellies where the weight is.
  for (const x of [-9.4, -3.4, 1.6, 9]) {
    const p = (dx: number, y: number, z: number): P => [x + dx * 0.55, y, LOCK + 0.8 + z],
      c: Coat = { ...stone, tint: blend(0xb4bab4, WOAD, 0.7), cell: 3, glow: 1 };
    m.quad(p(-1, 0, 1.3), p(1, 0, 1.3), p(1, 8.8, 0.02), p(-1, 8.8, 0.02), c);
    m.quad(p(1, 0, 1.3), p(1, 0, 0), p(1, 8.8, 0), p(1, 8.8, 0.02), c);
    m.quad(p(-1, 0, 0), p(-1, 0, 1.3), p(-1, 8.8, 0.02), p(-1, 8.8, 0), c);
  }
  // Where it runs over: a slot, and a lip as long as a door, so that it falls clear of the gate.
  m.quad([4.1, 9.7, LOCK + 0.82], [6.5, 9.7, LOCK + 0.82], [6.5, 10.35, LOCK + 0.82], [4.1, 10.35, LOCK + 0.82], flat(0x24508c, 0.8));
  m.box(5.3, 9.42, LOCK + 1.4, 2.7, 0.28, 1.2, { ...pale, tint: blend(pale.tint!, WOAD, 0.35), cell: 99 }, 'n');
  for (const s of [-1, 1]) m.box(5.3 + s * 1.27, 9.7, LOCK + 1.4, 0.16, 0.3, 1.2, { ...pale, tint: blend(pale.tint!, WOAD, 0.35), cell: 99 }, 'nb');
  for (let i = 0; i < 5; i++) m.at(10.9, 1.3 + i * 1.85, LOCK + 0.8, 0, () => {
    m.poly(Array.from({ length: 12 }, (_, k): P => [Math.cos((k / 12) * Math.PI * 2) * 0.42, Math.sin((k / 12) * Math.PI * 2) * 0.42, 0.07]), flat(dryNow ? 0x3c4a54 : blend(0x3f7fd8, 0xbfe0ff, i / 4), 1));
    for (let k = 0; k < 12; k++) {
      const [a, e] = [(k / 12) * Math.PI * 2, ((k + 1) / 12) * Math.PI * 2],
        q = (t: number, R: number, z: number): P => [Math.cos(t) * R, Math.sin(t) * R, z];
      m.quad(q(a, 0.42, 0.12), q(a, 0.58, 0.12), q(e, 0.58, 0.12), q(e, 0.42, 0.12), deco({ ...iron, tint: 0xa88a6c }));
      m.quad(q(a, 0.58, 0.12), q(a, 0.58, 0), q(e, 0.58, 0), q(e, 0.58, 0.12), deco({ ...iron, tint: 0x8c7258 }));
    }
  });
}

/** The dyers put the post above the reach of the water. The front
 * step, two drying shelves and the lintel form a stair up the gable. */
function oilskin(m: Mason, r: Parameters<Shape>[1]) {
  const wood = { ...timber, tint: 0x34588c, glow: 0.59 }, brim = { ...pale, tint: 0x7297c4, glow: 0.66 };
  const box = { ...timber, tint: 0x98422e, glow: 0.59 };
  for (const [z, y, edge, width] of [[13.4, 3.62, -5.5, 2.1], [10.7, 5.32, -5.62, 2.18], [13.1, 7, -5, 2.15], [15.85, 8.68, -5.45, 2.28], [18.85, 10.32, -3.78, 3.06]]) {
    const west = y < 5 ? -8.25 : -7.7;
    m.box((edge + west) / 2, y - 0.32, z, edge - west, 0.32, width, wood, 'w', y < TIDE ? brim : { ...pale, tint: 0xf2d398, glow: 0.71 });
    for (const k of [-1, 1]) {
      const at = z + k * width * 0.33;
      beam(m, [west, y - 1.23, at], [edge - 0.2, y - 0.3, at], 0.16, 0.18, wood);
    }
  }
  // The strip of dry cloth sticks out at the corner. The patch itself
  // only comes loose when the red stitches have been pulled.
  for (const z of [17.86, 19.84]) m.box(-6.39, 10.32, z, 1.22, 1.72, 0.18, box, 'b');
  m.box(-6.95, 10.32, 18.85, 0.18, 1.72, 1.83, box, 'b');
  m.box(-6.36, 12.04, 18.85, 1.54, 0.18, 2.42, box);
  m.box(-5.87, 12.22, 18.26, 0.86, 0.07, 0.6, { ...box, tint: 0xffd680, glow: 0.85 }, 'b');
  r.mark('patch', -6.33, 10.41, 18.85);
  r.mark('seam', -5.79, 10.32, 18.85);
  r.mark('page', -7.78, 3.22, 16.4);
  m.lamp(-5, 11.74, 18.85, 0xffad52, 7.2, 3.7);
  m.lamp(-6.6, 3.9, 16.4, 0xffd082, 5.6, 2.6);
}

const tidemark: Shape = (m, r) => {
  const dryNow = drained(r),
    tone = toneOf(),
    blue = (own: number, k = 0.8) => blend(own, WOAD, k),
    street: Coat = { ...flags, tint: blue(flags.tint!, dryNow ? 0.48 : 0.86), glow: 0.8, cell: 2.5 },
    treads: Coat = { ...pale, tint: blue(pale.tint!, dryNow ? 0.55 : 0.86), glow: 0.95 };
  r.floor(street);
  for (const s of ['n', 's', 'e', 'w'] as const) r.wall(s, { ...stone, tint: blue(stone.tint!, 0.5), cell: 6 }, { reveal: { ...pale, tint: s === 's' ? pale.tint : blue(pale.tint!, 0.5) } });
  r.ceiling({ ...flat(0x9aa6a6, 0.6), solid: 'stone' });
  // No sky, but a long way up: one curve of limewash from wall to wall, and steam in it.
  barrel(m, r, tone, { along: 'z', spring: 14, crown: 23.2, ribs: [-26, -17, -8, 1, 10, 19, 28], each: 5, n: 10, far: 0.85, tint: 0xc4c8c0 });
  for (const q of [[-3, 1, -20, -14], [-1, 3, 6, 12], [-4, 0, -33, -29]] as const) eye(m, r, [...q], { down: 15, y: 22.7, color: 0xfff0d8, power: 1.3, n: 1 });
  // The ends, and the gap between No. 5 and No. 1: more roofs, going away.
  steam(m, r, 'n', tone, { y0: 12, y1: 22.6, w: 3, h: 1.4 });
  // The brickwork beside the stair goes on above the landing before it gives way to steam.
  const coping = TIDE + 1.72;
  steam(m, r, 's', tone, { y0: coping, y1: 22.6, w: 3, h: 1.3 });
  steam(m, r, 's', tone, { y0: 0.02, y1: coping, w: 3, h: 1.3, on: { ...stone, solid: false, foot: 0, cell: 99 }, glow: 0.56 });
  steam(m, r, 'w', tone, { x0: -11.5, x1: 3.5, y0: 4, y1: 15.5, w: 2.5, h: 1 });
  steam(m, r, 'w', tone, { x0: -35.4, x1: -26, y0: 0.02, y1: 14, w: 2.4, h: 1.25, on: { ...stone, solid: false, foot: 0, cell: 99 }, glow: 0.3 });
  steam(m, r, 'e', tone, { x0: 19, x1: 35.4, y0: 0.02, y1: 14, w: 2.4, h: 1.25, on: { ...stone, solid: false, foot: 0, cell: 99 }, glow: 0.3 });
  const roofs = (at: number[], foot: number, eaves: number, high: number): [number, number, number][] => at.slice(1).flatMap((x, i) => [[at[i], foot, eaves], [(at[i] + x) / 2, foot, eaves + high * (i % 2 ? 0.8 : 1)], [x, foot, eaves]] as [number, number, number][]),
    dim = (deep: number, k: number) => (_: number, y: number) => blend(tone(deep, y, 0), 0x587a94, k),
    gap = shapes(m, r, 'w'),
    end = shapes(m, r, 'n');
  gap.band(roofs([-12, -7.4, -3.6, 1, 5], 4, 11.6, 3), dim(-13, 0.1), 3);
  gap.band(roofs([-12, -9, -5.2, -1, 2.6, 5], 4, 9.2, 2.6), dim(-13, 0.24), 3);
  end.band(roofs([-13.4, -8, -3, 2.4, 8, 13.4], 12, 17.4, 3.6), dim(0, 0.07), 3);
  const back = shapes(m, r, 's');
  back.band(arcade([-12.6, -6.4, 0, 6.4, 12.6], 1, TIDE, 12, 17), dim(0, 0.12), 3);
  back.band(arcade([-9.6, 3, 13.4], 1.7, TIDE, 13, 22), dim(0, 0.24), 3);
  end.band(arcade([-11, 11], 1.6, 12, 12, 20), dim(0, 0.12), 3);

  /* The paving, in flats and flights, from house to house. */
  for (let i = 1; i < steps.length; i++) {
    const [[z0, y0], [z1, y1]] = [steps[i - 1], steps[i]];
    if (y0 === y1) {
      if (y0 > 0) m.box(0, 0, (z0 + z1) / 2, 26.8, y0, z0 - z1, street, 'ew');
    } else flight(m, [0, y0, z0], [0, y1, z1], 26.8, { foot: 0, coat: street, top: treads });
  }
  for (const g of gables) gable(m, g);
  // One leg of the loom goes down through the gap: as thick as a house, and blue to the line like the rest of the street.
  const leg: [number, number][] = [[-13.4, 10], [-8.9, 10], [-8, 9.1], [-8, -1.1], [-8.9, -2], [-13.4, -2]],
    off = 0.015;
  for (let i = 1; i < leg.length; i++) {
    const [[a, c], [e, f]] = [leg[i - 1], leg[i]],
      l = Math.hypot(e - a, f - c),
      [nx, nz] = [(-(f - c) / l) * off, ((e - a) / l) * off];
    m.quad([a + nx, 2, c + nz], [e + nx, 2, f + nz], [e + nx, TIDE, f + nz], [a + nx, TIDE, c + nz], { ...lime, tint: dyed(8, 0x9a948c), glow: 0.7, solid: false });
  }
  // No. 5 keeps its milk on a slab between its own gable and the leg, over the line, where it is cool. One gets on to the roof from there.
  m.box(-7.7, 10.45, -2.5, 1.9, 0.3, 1.1, { ...pale, cell: 99 });
  for (const x of [-8.3, -7.1]) m.box(x, 10.02, -2.5, 0.24, 0.43, 1, { ...timber, solid: false }, 't');
  for (const [x, k] of [[-8.2, 1], [-7.86, 0.8]] as const) turned(m, x, 10.75, -2.6, [[0, 0.12 * k], [0.2 * k, 0.13 * k], [0.3 * k, 0.07 * k], [0.36 * k, 0.09 * k]], 8, deco({ tint: 0xe4e6e0, glow: 0.2 }));
  nine(m);
  r.mark('nine', 0, 7.6, -29.8, 0);
  // No. 9. A brass numeral, and the lid of the post box left up.
  const brass = deco({ ...iron, tint: 0xffcf7a, glow: 0.82 });
  const numeral = (i: number): P => [0.43 * Math.sin(i * Math.PI / 9), 12.28 + 0.45 * Math.cos(i * Math.PI / 9), -29.59];
  for (let j = 0; j < 18; j++) m.bar(numeral(j), numeral(j + 1), 0.085, brass, 8);
  m.bar(numeral(4), [0.28, 11.55, -29.59], 0.085, brass, 8);
  m.bar([0.28, 11.55, -29.59], [-0.16, 11.19, -29.59], 0.085, brass, 8);
  for (const k of [-1, 1]) m.bar([k * 0.43, 12.28, -29.84], [k * 0.43, 12.28, -29.54], 0.046, brass, 8);
  const tin = { ...iron, tint: 0x244b8e, glow: 0.57 };
  m.box(-1.86, 8.49, -29.54, 0.94, 0.08, 0.52, tin);
  m.box(-1.86, 8.57, -29.31, 0.94, 0.51, 0.06, tin, 'b');
  for (const x of [-2.27, -1.45]) m.box(x, 8.57, -29.56, 0.08, 0.51, 0.44, tin, 'b');
  m.box(-1.86, 9.1, -29.71, 1.02, 0.55, 0.085, tin);
  m.lamp(0, 11.6, -27.9, 0xffb457, 8, 3.5);
  oilskin(m, r);
  r.mark('kettle', 4, 8.5, -34);
  m.box(4, 7.6, -34.2, 1.6, 0.9, 1.2, { ...iron }, 'b');
  m.lamp(1, 10.4, -32.6, 0xffc27a, 10, 2.2);
  m.lamp(0, 12, -28, 0xffdca4, 12, 1.2);


  /* The way in from the bottom of the vat: an alley a storey up, and stairs down the front of No. 4. */
  const work: Coat = { ...stone, tint: blue(stone.tint!, 0.84), glow: 1 };
  shelf(m, [13.5, 8, 21.3], [4.4, 8, 21.3], 3.6, { foot: 0, coat: work, top: treads });
  flight(m, [5.9, 2, 10.4], [5.9, 8, 19.5], 3, { foot: 2, coat: work, top: treads, rail: 'lr' });
  // An alley eight metres up wants something to hold on to.
  rail(m, [7.5, 8, 19.6], [13.3, 8, 19.6]);
  rail(m, [4.6, 8, 23], [13.3, 8, 23]);
  rail(m, [4.52, 8, 19.7], [4.52, 8, 22.85]);
  lock(m, dryNow);
  flight(m, [3.6, 0, 33.7], [-10.2, TIDE + 0.7, 33.7], 3.2, { foot: 0, rail: 'r', coat: { ...stone, tint: blue(stone.tint!, 0.3) }, top: pale });
  shelf(m, [-11.8, TIDE + 0.7, 35.4], [-11.8, TIDE + 0.7, LOCK + 0.8], 3.2, { foot: 0, coat: stone, top: pale });
  m.box(-7.42, coping - 0.14, 35.28, 11.78, 0.19, 0.18, { ...pale, solid: false }, 's');
  d.light(m, r, -12.54, 12.69, 35.36, { kind: 'wall', yaw: Math.PI, size: 1.5, reach: 7, power: 4.2 });
  rail(m, [-10.32, TIDE + 0.7, 31.95], [-10.32, TIDE + 0.7, LOCK + 0.95]);

  // The dry side of the lock belongs to the high landing in Sluice
  // Head. The tide gauge, scoured channel and worn steps stay put
  // when the street empties. The far end of the gate opens on air.
  for (const x of [3.11, 7.49]) {
    m.box(x, 0, 28.39, 0.35, 10.54, 0.38, { ...iron, tint: 0x4a594f }, 'b');
    for (let i = 0; i <= 19; i++) m.box(x, 0.5 + i * 0.5, 28.6, i % 2 ? 0.47 : 0.23, 0.067, 0.06,
      deco({ ...iron, tint: i === 19 ? 0xffc762 : 0xd6d3b3, glow: 0.69 }));
  }
  for (let n = 0; n < 13; n++) {
    const p = (i: number): P => [5.3 + Math.cos(i * Math.PI / 13) * 2.16, 3.65 + 2.12 * Math.sin(i * Math.PI / 13), 28.39];
    m.bar(p(n), p(n + 1), 0.23, { ...pale, tint: 0x7491a6 }, 8);
  }
  m.lamp(5.3, 4.5, 31, dryNow ? 0xffc080 : 0x87bdff, 10, 2.8);
  // Board ends pale where the last load of kettles came out.
  for (let i = 0; i < 7; i++) {
    const x = 4.96 + i * 1.21;
    m.box(x, 8.006, 21.3, 1.18, 0.027, 3.46, deco({ ...timber, tint: i % 3 ? 0x647894 : 0x788da0, glow: 0.66 }), 'b');
  }
  /* Water, and light. */
  if (!dryNow) {
    r.water(0, TIDE, (LOCK - 0.8 - 35.4) / 2, 26.8, LOCK - 0.8 + 35.4, TIDE, 0x3a78cc, { murk: 0.6, dye: 'blue', mirror: 0x5c9cf4, glow: 0.45 });
    // What runs over: it falls beside the gate and goes the way everything goes, down.
    r.water(5.3, 0.07, 29.9, 3.4, 3.4, 0.07, 0x3a78cc, { shallow: true, murk: 0.8, dye: 'blue', mirror: 0x5c9cf4, glow: 0.5, foam: true });
    // Into a basin, with a stone across every corner; and out of the one that lies lowest through a gutter to a grate at the foot of the wall.
    const kerb: Coat = { ...pale, tint: blue(pale.tint!, 0.7), glow: 0.5, cell: 99 };
    for (const [x, z, w, e] of [[5.3, 28.28, 4, 0.3], [5.3, 31.58, 4, 0.3], [3.62, 29.93, 0.3, 3], [6.98, 29.93, 0.3, 3]] as const) m.box(x, 0, z, w, 0.24, e, kerb, 'b');
    for (const [x, z, a] of [[3.9, 28.55, 1], [6.7, 28.55, -1], [3.9, 31.3, -1], [6.7, 31.3, 1]] as const) m.at(x, 0, z, (a * Math.PI) / 4, () => m.box(0, 0, 0, 1.5, 0.23, 0.5, kerb, 'b'));
    d.gutter(m, null, [[7.1, 0, 30.6], [11.9, 0, 30.6]], 0.5, { dye: 'blue', kerb: 0.16, lit: 0, tint: 0x3a78cc, stone: blue(0xb4b9b4, 0.7) });
    d.floorGrate(m, null, 12.6, 0, 30.6, 1.3, 1.5, { out: true });
    for (const z of [22, 8, -6, -20]) m.lamp(0, 11.4, z, 0x7fb4ff, 18, 2);
    m.lamp(5.3, 3.4, 30.6, 0x6fa8ff, 13, 4);
    m.lamp(5.3, 9.6, 30, 0x86b8ff, 12, 2.4);
  } else {
    for (const [x, z, w0, d0, y0] of [[2, 14, 8, 6, 2], [-1, -4, 7, 6, 4], [1, -18, 8, 5, 6]] as const) for (const [k, tint] of [[1.06, 0x1d4fb4], [1, 0x6fa4ee], [0.72, 0x8fbcf6]] as const) m.poly(Array.from({ length: 18 }, (_, i): P => {
      // What is left of it stands about in the hollows, as still as glass, with the vault in it.
      const a = (i / 18) * Math.PI * 2,
        q = k * (0.86 + 0.14 * Math.sin(a * 3 + x) + 0.08 * Math.sin(a * 5 + z));
      return [x + (k < 1 ? 0.5 : 0) + Math.sin(a) * w0 * 0.5 * q, y0 + 0.03 - k * 0.012, z + Math.cos(a) * d0 * 0.5 * q];
    }), flat(tint, 0.9));
    for (const [z, y0] of [[14, 2], [-4, 4], [-18, 6], [30, 0]] as const) d.light(m, r, z > 0 ? 6.4 : -6.4, y0, z, { kind: 'post', h: 3.4, reach: 11, power: 1.6, yaw: z > 0 ? -1.57 : 1.57 });
    for (const z of [22, 4, -14]) m.lamp(0, paving(z) + 2.4, z, 0x9cc4ff, 17, 1.6);
  }
  for (const [z, k] of [[27, 1.8], [12, 2], [-4, 2], [-20, 2.6]] as const) m.lamp(0, 18.6, z, 0xf4ecda, 30, k);
  m.lamp(-8, 13, 31, 0xf2ead8, 14, 1.6);
  streetDress(m, r, paving, dyed);
  portal(m, r, 'dy-18', { tint: blue(0xc3c6bf, 0.4), lamp: dryNow });
  portal(m, r, 'dy-19', { tint: 0xb8bcb6 });
  tap(m, r, 7.8, paving(-18), -26.6, Math.PI);
  for (const [x, z] of [[3, 12], [-4, -6], [4, -18]] as const) r.mark('den', x, paving(z), z);
  for (const [x, z] of [[-2, 16], [2, 0], [0, -20]] as const) r.mark('haunt', x, paving(z), z);
};

export default { tidemark };
