/** The east lofts, held on the same columns: the store where the teasels seeded, the shed the herd walks through, the bins, and the bay nobody reaches the end of. */
import { drying } from './drying';
import type { Shape } from '../../types';
import {
  after, boards, breach, c, chance, chill, columns, deco, duct, flight, gallery, girder, glazing, hump, iron, k, land, lineShaft, lip, mix, old, portal, pressed, rags, ruin, skirt, smooth, swell, tau, track, tube, turned, wall, windows,
  type Coat, type Ground, type Mason, type P,
} from './mill';
import { beam, drape } from '../../kits/line';
import { bearing, cart, clod, fallen, fringe, hooves, lodged, rubbed, skep, skin, sprouts, swept, tatters, tram } from './dress';
import { redWool } from './wheel';

/** The loose green wool from the bin, over the rail and through the latch. */
function skein(m: Mason, knots: P[], width: number) {
  const path = c.spline(knots, knots.length * 5) as P[];
  const thickness = (t: number) => width * (0.37 + 0.63 * smooth(3.24, 5, path[Math.round(t * (path.length - 1))][1]));
  tube(m, path, thickness, deco({ tex: 'twist', tint: 0x269e88, glow: 0.18 }), { n: 6 });
  tube(m, path.map(([x, y, z], i): P => {
    const a = i * 0.86, slack = Math.sin(i * Math.PI / (path.length - 1)) * smooth(3.24, 4, y);
    return [x + Math.cos(a) * width, y - width * slack * (2 + Math.sin(a)), z + width * Math.sin(a)];
  }), (t) => thickness(t) * 0.46, deco({ tex: 'twist', tint: 0x124e4c }), { n: 4 });
}

/* ---------- Teasel Thicket ---------- */
/** A teasel that got to the light: a bent stem with a head of hooks on it, and leaves lower down. */
export function teasel(m: Mason, x: number, y: number, z: number, h: number, s: number, lean = 0) {
  const r = chance(m, x, y, z, 5),
    a = lean || r() * tau,
    b = 0.12 * h,
    pts = c.spline([[x, Math.max(0.03, y - 0.4), z], [x + Math.sin(a) * b * 0.3, y + h * 0.5, z + Math.cos(a) * b * 0.3], [x + Math.sin(a) * b, y + h - s * 0.4, z + Math.cos(a) * b]], 6) as P[];
  tube(m, pts, (t) => mix(0.045, 0.03, t) * (1 + h * 0.18), { tex: 'twist', tint: 0x8d7f5e, solid: h > 4 ? 'wood' : false, uv: 0.6 }, { n: 5, caps: false });
  k.burr(m, pts[6][0], y + h - s * 0.55, pts[6][2], s, { tint: 0x9a7c5a });
  for (let i = 0; i < 3; i++) {
    const q = pts[1 + i],
      f = r() * tau,
      l = 0.5 + h * 0.13;
    for (const e of [0, Math.PI]) {
      const d: P = [Math.sin(f + e), 0, Math.cos(f + e)],
        w: P = [d[2] * 0.12 * l, 0, -d[0] * 0.12 * l];
      m.quad([q[0] - w[0], q[1], q[2] - w[2]], [q[0] + w[0], q[1], q[2] + w[2]], [q[0] + d[0] * l + w[0] * 0.2, q[1] + l * 0.5, q[2] + d[2] * l + w[2] * 0.2], [q[0] + d[0] * l - w[0] * 0.2, q[1] + l * 0.5, q[2] + d[2] * l - w[2] * 0.2], { tex: 'twist', tint: 0x7f8060, double: true, solid: false, cell: 99 });
    }
  }
}
/**
 * The one all the others are the children of. It came up through the floor before the roof went, and its head is as big as a house: an egg of hooks in a
 * crown of long thorns, with whatever the wind has brought it hanging on the side away from the wheel.
 */
function giant(m: Mason, x: number, y: number, z: number) {
  const rnd = chance(m, x, 7, z),
    wood: Coat = { tex: 'twist', tint: 0x8a744f, uv: 1.1 },
    thorn = deco({ tex: 'plank', tint: 0x6e5236 }),
    H = 3.34,
    pts = c.spline([[x, Math.max(0.03, y - 0.6), z], [x + 0.5, y + H * 0.36, z + 0.2], [x + 0.3, y + H * 0.7, z + 0.3], [x - 0.5, y + H, z + 0.1]], 8) as P[];
  tube(m, pts, (t) => mix(0.42, 0.27, t), { ...wood, solid: 'wood' }, { n: 8, caps: false });
  for (let i = 0; i < 46; i++) {
    const p = pts[1 + Math.floor(rnd() * 6)],
      a = rnd() * tau,
      h = p[1] + rnd() * 0.9;
    m.bar([p[0] + Math.sin(a) * 0.3, h, p[2] + Math.cos(a) * 0.3], [p[0] + Math.sin(a) * 0.62, h - 0.1, p[2] + Math.cos(a) * 0.62], 0.05, thorn, 3, 0.006);
  }
  // Leaves in pairs, grown together round the stem into a cup. There is snow in it.
  for (const [i, l, f] of [[3, 3, 0.5], [6, 1.9, 2.1]] as const) {
    const q = pts[i];
    for (const e of [0, Math.PI]) {
      const d: P = [Math.sin(f + e), 0, Math.cos(f + e)],
        rib = (t: number, s: number): P => {
          const w = 0.62 * Math.sin(Math.min(1, t * 1.15 + 0.12) * Math.PI) ** 0.7 * (l / 3);
          return [q[0] + d[0] * l * t + d[2] * w * s, q[1] + 1.5 * Math.sin(t * 2.3) * (l / 3) - t * t * 0.5 + Math.abs(s) * 0.22, q[2] + d[2] * l * t - d[0] * w * s];
        };
      for (let j = 0; j < 6; j++)
        for (const s of [-1, 0] as const) m.quad(rib(j / 6, s), rib(j / 6, s + 1), rib((j + 1) / 6, s + 1), rib((j + 1) / 6, s), { tex: 'twist', tint: 0x77784f, double: true, solid: false, cell: 99, uv: 1.2 });
    }
    turned(m, q[0], q[1] + 0.1, q[2], [[0, 0.3], [0.22, 0.75], [0.4, 0.1]], 8, deco(k.floor));
  }
  c.tilted(m, ...pts[8], 0.4, 0.14, 0.26, () => {
    const at = (h: number) => 2.3 * Math.sin(Math.min(1, 0.1 + h * 0.92) * Math.PI) ** 0.62;
    turned(m, 0, -0.1, 0, Array.from({ length: 9 }, (_, i): [number, number] => [(i / 8) * 6.4, i === 8 ? 0.25 : at(i / 8)]), 14, { tex: 'wool', tint: 0xcf8544, solid: 'cork', cell: 3 });
    // Hooks in rows that run up round it, as on any teasel.
    const n = 160;
    for (let i = 0; i < n; i++) {
      const h = (i + 0.5) / n,
        a = i * 2.39996,
        R = at(h),
        [s, q] = [Math.sin(a), Math.cos(a)],
        up = -0.35 + h * 1.1;
      m.bar([s * R * 0.92, h * 6.3 - 0.1, q * R * 0.92], [s * (R + 0.52), h * 6.3 + up * 0.5, q * (R + 0.52)], 0.055, { ...thorn, tint: i % 5 ? 0xa06c36 : 0xd9a45c }, 3, 0.012);
    }
    // The crown.
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * tau + 0.2,
        l = 1 + 0.35 * Math.sin(i * 2.7),
        [s, q] = [Math.sin(a), Math.cos(a)];
      tube(m, c.spline([[s * 0.3, -0.15, q * 0.3], [s * 2, -0.5, q * 2], [s * 3.3, 0.9 * l, q * 3.3], [s * 3.4, 3.1 * l, q * 3.4], [s * 2.9, 4.8 * l, q * 2.9]], 9) as P[], (t) => mix(0.12, 0.02, t), deco({ tex: 'plank', tint: 0x7d6440 }), { n: 5, caps: false });
    }
    // A strip wound twice round the hooks.
    drape(m, 48, 3, (u, v) => {
      const a = 1.2 - u * tau * 1.84, h = 0.18 + u * 0.46 + v * 0.085 + 0.045 * Math.cos(a * 2),
        radius = at(h) + 0.18 + 0.12 * Math.sin(a * 5 + v);
      return [radius * Math.sin(a), h * 6.3, radius * Math.cos(a)];
    }, { ...redWool, solid: false, sway: false }, { wide: 25, high: 0.55 });
    k.cap(m, -0.2, 5.48, 0, 3.15, 3, 0.88);
  });
  // Red wool, off the wheel in the field next door. It got this far, and it still wants to go on.
  const top: P = [pts[8][0], pts[8][1], pts[8][2]],
    ribbon = (from: P, long: number, wide: number, turn: number) => {
      const n = 11,
        p = (t: number, e: number): P => [from[0] - long * t * Math.cos(turn), from[1] - 1.9 * t * t - 0.3 * t + 0.34 * Math.sin(t * 9 + turn * 5) * t + (e - 0.5) * wide * (1 - 0.5 * t), from[2] + long * t * Math.sin(turn) + 0.4 * Math.sin(t * 7 + 1) * t];
      for (let i = 0; i < n; i++) m.quad(p(i / n, 0), p((i + 1) / n, 0), p((i + 1) / n, 1), p(i / n, 1), { ...redWool, double: true, solid: false, cell: 99 });
    };
  ribbon([top[0] - 1.4, top[1] + 3.1, top[2] + 1.3], 7.6, 1, 1.02);
  ribbon([top[0] - 1.6, top[1] + 2, top[2] + 1.2], 5, 0.55, 0.8);
}
/**
 * One row of combs, holding back a shelf of lint. Every bay is a frame of its own between posts, and forty years have leant on each of them differently: they
 * have sunk by a hand, or tipped, or lost a board, and the lint comes through there. What they have caught hangs on the front.
 */
function rack(m: Mason, x0: number, x1: number, z: number, y: number, h: number, lies: Ground) {
  const n = Math.max(3, Math.round((x1 - x0) / 3.3)),
    w = (x1 - x0) / n,
    rnd = chance(m, x0, y, z, 3),
    post: Coat = { ...old, tint: 0x5f5458 },
    foot = Math.max(0.02, y - 0.6),
    sink = Array.from({ length: n }, (_, i) => 0.24 * Math.sin(i * 2.4 + x0) - 0.06);
  for (let i = 0; i <= n; i++) {
    const x = x0 + i * w,
      lean = (rnd() - 0.5) * 0.12,
      up = y + h + 0.05 + rnd() * 0.75;
    c.tilted(m, x, foot, z + 0.05, 0, lean, lean * 0.6, () => m.box(0, -0.1, 0, 0.36, up - foot, 1.12, post, ''));
    k.cap(m, x, up - 0.03, z + 0.05, 0.5, 1.2, 0.2, false);
    // A shore against it, where it has begun to go, with its foot in the lint below.
    if (i > 0 && i < n && i % 2) {
      const f = lies(x, z + 2.5);
      if (up - f > 1.8) beam(m, [x, f - 0.3, z + 2.6], [x, mix(f, up, 0.72), z + 0.6], 0.2, 0.26, post);
    }
  }
  for (let i = 0; i < n; i++) {
    const x = x0 + (i + 0.5) * w,
      top = y + h - 1.4 + sink[i],
      gone = rnd() < 0.42 ? 1 + Math.floor(rnd() * 2) : -1,
      rows = Math.max(2, Math.round((top - foot) / 0.62)),
      each = (top - foot) / rows;
    // Behind the boards, what holds: dark, a hand further back.
    m.box(x, foot, z + 0.08, w - 0.3, top - foot, 0.5, { ...old, tint: 0x4a4248 }, 'bt');
    for (let j = 0; j < rows; j++) {
      const b = foot + j * each;
      if (j === rows - gone) {
        // It has come through.
        k.soft(m, x, z + 0.42, w * 0.86, 1.3, 5, 3, (u, v) => b - 0.16 + (each + 0.2) * Math.sqrt(Math.max(0, 1 - u * u)) * (1 - 0.5 * (v + 1) * 0.9), k.floor);
        continue;
      }
      c.tilted(m, x, b + 0.02, z + 0.26, 0, (rnd() - 0.5) * 0.1, (rnd() - 0.5) * 0.05, () => m.box(0, 0, 0, w - 0.32, each - 0.07, 0.24, deco({ ...old, tint: [0x9a8a7c, 0x857870, 0xa8968a, 0x776a68][Math.floor(rnd() * 4)], cell: 99 }), 'n'));
    }
    k.hackle(m, x, top, z + 0.08, w - 0.34, 1.87 + 0.66 * Math.sin(i * 2.3 + x0), { rows: 2, fluff: 0 });
    // Wool they have caught, in tufts, along the foot of the teeth.
    k.soft(m, x + (rnd() - 0.5) * 0.8, z + 0.1, 1.5 + rnd() * 1.2, 1.1, 4, 3, (u, v) => top + 0.42 + 0.5 * Math.sqrt(Math.max(0, 1 - u * u)) * (1 - v * v * 0.8), { ...k.floor, solid: false });
    if ((i + Math.round(x1)) % 3 === 0) {
      // A whole fleece caught here. The teeth show through where it has begun to split.
      drape(m, 12, 5, (u, v) => {
        const fold = 0.09 * Math.sin(26 * u + v), fall = 1 - v;
        return [x + (u - 0.5) * (w - 0.22) + fold, top + 1.53 - 0.32 * Math.cos(11 * u)
          - fall * (1.48 + 1.06 * Math.sin(Math.PI * u) + 0.46 * Math.sin(16 * u)), z + 0.06 + 0.72 * Math.sin(fall * 2.2) + fold];
      }, { tex: 'cloth', sway: false, tint: 0xe8dfd7 }, { wide: w, high: 2.4 });
    }
    // And what wasn't wool: a scarf, half a hat, one glove.
    if (rnd() < 0.45) {
      const tint = [0x5f7688, 0x7a8f5a, 0x8a5a86, 0xb08a58][Math.floor(rnd() * 4)],
        q = x + (rnd() - 0.5) * w * 0.5,
        long = 0.9 + rnd() * 0.9;
      drape(m, 2, 4, (u, v) => [q + (u - 0.5) * 0.36 + 0.1 * Math.sin(v * 6), top + 1.05 - (1 - v) * long, z + 0.66 + 0.1 * Math.sin((1 - v) * 5 + u)], { tex: 'cloth', tint, sway: false }, { wide: 0.36, high: long });
    }
  }
}
const thicket: Shape = (m, r) => {
  r.daylight();
  r.outlook();
  const low = after(r) ? 2 : 0,
    wave = swell(r),
    pts: P[] = [[-21.8, 0, 16.3], [-9, 0.3, 14.4], [5, 0.7, 13.2], [15, 1.9, 10], [17, 3, 3.6], [8, 3.6, 1.4], [-6, 4.4, 1.4], [-16, 5.2, -1.4], [-17, 5.6, -7], [-8, 6.2, -8.6], [6, 7.2, -8.4], [15, 8.4, -11], [16.3, 10, -17.6], [16.3, 10, -21.8]],
    way = track(pts, 2.6),
    // Four shelves of it, each held back by a rack of combs, with a way through at alternate ends.
    shelf: Ground = (x, z) =>
      0.4 + 3.4 * (1 - smooth(5.4, 8.2, z - (x > 10 ? (x - 10) * 0.1 : 0))) + 2.3 * (1 - smooth(-4.6, -1.8, z)) + 2.6 * (1 - smooth(-14.6, -11.8, z)) + 0.05 * (z < 7 && z > -3 ? 8 - x : z <= -3 ? x + 4 : 0) + 0.3 * wave(x, z, 8),
    ground: Ground = pressed((x, z) => Math.max(0.03, shelf(x, z) + 1.6 * hump(x, z, -14, 20, 10, 6) + 2 * hump(x, z, 1, 21, 14, 7) - low * smooth(0, 1.5, shelf(x, z))), [way], 2.2);
  r.floor({ ...boards, tint: 0x857a78 });
  const lies = land(m, r, ground, { step: 1.9, ways: low ? [] : [way], bare: low ? 0.09 : 0 });
  // With the wind gone the teasels have it to themselves, and come up wherever the boards let them.
  if (low) sprouts(m, [[-17, 15.6, 8], [-10, 11, 7], [-4, 15.8, 9], [2.6, 17.6, 6], [6.4, 11.2, 8], [11.4, 14.6, 7], [-14, 3.4, 7], [-4, 0.6, 8], [6, 3.4, 7], [14.4, 5, 6], [-9, -6.6, 7], [3, -10.4, 7], [16.6, -8, 6]], ground);
  // Four walls and a corner of the roof. The combs go on holding back what the walls no longer do.
  const roof = 17,
    standing = (x: number, z: number) => z < 0 && x > -4;
  ruin(m, r, 'n', { top: (x) => mix(13.4, 17.5, smooth(-10, 8, x)), hole: { y: 9.6, w: 3, h: 3, skip: (x) => x > -6 }, wool: 0.4 });
  ruin(m, r, 'e', { top: (z) => mix(17, 8, smooth(-10, 2, z)) + 0.8 * Math.sin(z / 2), hole: { y: 6, w: 3.2, h: 7, skip: (z) => z > -4 }, wool: 0.4, piers: -1.2, rough: 0.8 });
  ruin(m, r, 's', { top: (x) => 7.4 + 2.4 * Math.sin(x / 6 + 1), hole: { y: 3.6, w: 3.4, h: 6, skip: (x) => x > 12 }, wool: 0.45 });
  ruin(m, r, 'w', { top: (z) => mix(14.5, 8.6, smooth(-12, 8, z)) + Math.sin(z / 3), hole: { y: 6.8, w: 3.2, h: 6, skip: (z) => z < -14 }, wool: 0.4 });
  glazing(m, r, { y: roof, rise: 2.5, bones: standing, missing: (x, z) => z > -10 || x < 8 });
  columns(m, r, (x, z) => lies(x, z) - 0.4, (x, z) => (standing(x + 2, z) || standing(x + 2, z - 4) ? roof - 1.2 : ground(x, z) + 5 + 2 * Math.sin(x + z * 2)), { every: 2, skip: (x, z) => z > 8 && x < 14, broken: (x, z) => !(standing(x + 2, z) || standing(x + 2, z - 4)) });
  // The racks: gigs of wire combs, for raising a nap.
  for (const [x0, x1, z, y, h] of [[-21, -8, 7, 0.2, 3.6], [-7, 10.5, 7, 0.4, 3.6], [-11.5, 4, -3, 3.4, 3.2], [5, 21, -3, 3, 3.6], [-21, -6, -13, 5.4, 3.4], [-5, 9.5, -13, 6.4, 3.4]] as const) rack(m, x0, x1, z, y, h, lies);
  giant(m, 10.4, lies(10.4, 8.65), 8.65);
  skein(m, [[12.3, 3.5, 21.85], [13.4, 3.24, 19.6], [14.4, 3.05, 17], [13.72, 3.84, 12.6], [10.8, 4.6, 8.9], [9.2, 4.08, 7.1], [7.8, 4.4, 6.9], [6.5, 3.3, 7.65], [5.98, 2.26, 7.68]], 0.09);
  for (const [x, z, h, s] of [[-19, 9.5, 6, 1.7], [-3, 19.5, 5, 1.5], [3, 9.4, 7.5, 2.1], [-13, 20, 4, 1.2], [20, -1, 6.4, 1.9], [1, 4.4, 5.5, 1.7], [-12, 4.6, 4.6, 1.5], [-20, 2, 7, 2.2], [-1, -5, 5, 1.6], [9, -5.2, 6, 1.9], [-20, -11, 6, 1.8], [-12, -17, 7, 2.4], [-3, -19.6, 5, 1.8], [5, -16, 6, 2], [20.4, -9, 4.6, 1.5], [11, -20.4, 4.4, 1.4]] as const) teasel(m, x, ground(x, z), z, h, s);
  for (const [x, z, s] of [[-6, 18.2, 2.4], [8, 17, 1.4], [12, 2, 1.8], [-1, -11.2, 1.3], [-16, -18, 3], [2, -19, 2.2]] as const) k.burr(m, x, ground(x, z) - 0.2, z, s, { solid: true });
  rags(m, r, way, ground, { every: 11, from: 4, lit: (i) => i % 3 === 0 });
  portal(m, r, 'dr-3');
  portal(m, r, 'dr-16', { lamp: false });
  // The comb store, in the corner. It has filled up to the lintel.
  const Q = Math.max(0.02, ground(19.2, 19.4) - 0.4);
  m.box(19.2, 0, 19.4, 4.36, Q + 0.04, 3.9, { ...old }, 'b');
  m.box(19.24, Q, 17.3, 4.3, 3.38, 0.24, { ...old, tint: 0x8d7c74 }, 'b');
  for (const s of [-1, 1]) m.box(17.1, Q, 19.4 + s * 1.7, 0.24, 3.4, 0.9, { ...old, tint: 0x8d7c74 }, 'b');
  m.box(17.1, Q + 2.5, 19.4, 0.24, 0.9, 2.6, { ...old, tint: 0x8d7c74 });
  // Corner posts, a gable with snow on it, and a sign for those who can't read: a comb.
  for (const [x, z] of [[17.06, 17.24], [17.06, 21.2], [21.2, 17.2]] as const) m.box(x, Q - 0.2, z, 0.42, 3.75, 0.42, { ...old, tint: 0x5f5458 });
  k.roof(m, 19, Q + 3.42, 19.3, 5.4, 5.1, 2.1, { ends: { ...old, tint: 0x9a8678 }, under: true });
  for (let x = 17.8; x < 21; x += 0.86) m.box(x, Q, 17.15, 0.12, 3.36, 0.08, deco({ ...old, tint: 0x5f5458 }), 'bs');
  m.quad([20.3, Q + 1.2, 17.13], [19.2, Q + 1.2, 17.13], [19.2, Q + 2.3, 17.13], [20.3, Q + 2.3, 17.13], { tex: 'frostpane', tint: 0xb9bce0, solid: false, cell: 99 }, [[0, 0], [1, 0], [1, 1], [0, 1]]);
  c.tilted(m, 16.2, Q + 4.05, 19.3, -Math.PI / 2, 0, 0.05, () => {
    m.box(0, 0, 0, 1.7, 0.34, 0.12, deco({ ...old, tint: 0xa84a34 }), '');
    for (let i = 0; i < 7; i++) m.bar([-0.72 + i * 0.24, 0.02, 0], [-0.72 + i * 0.24, -0.55, 0], 0.045, deco({ tex: 'iron', tint: 0xc2c0cc }), 4, 0.012);
  });
  // Old combs that lost too many teeth, stood against the side of it.
  for (const [x, a] of [[18.2, 0.3], [18.9, 0.38], [20.1, 0.26]] as const) c.tilted(m, x, ground(x, 16.4) - 0.1, 16.3, 0.1 * x, -a, 0.1, () => {
    m.box(0, 0, 0, 0.2, 2.3, 0.12, { ...old, tint: 0x9a7c66 }, '');
    for (let i = 0; i < 8; i++) if ((i * 7 + Math.round(x)) % 5) m.bar([0, 0.3 + i * 0.25, 0.05], [0.42, 0.34 + i * 0.25, 0.1], 0.03, deco({ tex: 'iron', tint: 0xc2c0cc }), 4, 0.01);
  });
  k.light(m, r, 16.9, Q + 3.1, 17.4, { kind: 'wall', yaw: -Math.PI / 2, reach: 8, size: 0.8 });
  // Combs came out of here in baskets, once a week.
  skep(m, 15.84, ground(15.84, 16.14), 16.14, 0.4, false);
  skep(m, 15.16, ground(15.16, 20.92), 20.92, 1.1);
  r.mark('lintwall', 17.1, Q, 19.4, Math.PI / 2);
  r.mark('patch', 19.9, Q + 0.05, 19.4);
  if (!low) chill(m, r, 0.35);
  r.mark('brazier', -18.6, lies(-18.6, 12), 12);
  r.mark('brazier', 12.4, ground(12.4, -8.2), -8.2);
  for (const [x, z] of [[6, 17.6], [-13, 1.6], [4, -0.6], [-4, -8.2], [12.6, -15.4]] as const) r.mark('teasel', x, ground(x, z), z);
  portal(m, r, 'dr-15', { lamp: false });
};

/* ---------- The Fleece Walk ---------- */
const BALES = 9;
/**
 * The way through the engines, between the first two of them: from the west lane, 5 up, slantwise down to the boards behind the mill's window. While it
 * blows, a drift fills it but for a slit under the iron; when the lint has settled there is a stair. `t` runs along it from its west mouth, `s` across it.
 */
const CUT = { a: [-5.6, -19], b: [0.9, -25], half: 2.05, up: 5.25 } as const,
  LONG = Math.hypot(CUT.b[0] - CUT.a[0], CUT.b[1] - CUT.a[1]),
  [CX, CZ] = [(CUT.b[0] - CUT.a[0]) / LONG, (CUT.b[1] - CUT.a[1]) / LONG],
  cut = (x: number, z: number) => ({ t: (x - CUT.a[0]) * CX + (z - CUT.a[1]) * CZ, s: -(x - CUT.a[0]) * CZ + (z - CUT.a[1]) * CX }),
  /** Where its south (1) or north (-1) side is, at `x`. */
  side = (x: number, s: 1 | -1) => CUT.a[1] + ((x - CUT.a[0]) * CZ) / CX + (s * CUT.half) / CX,
  /** How high the stair is there, as a slope. */
  tread = (x: number, z: number) => CUT.up * (1 - Math.min(1, Math.max(0, (cut(x, z).t - 0.4) / (LONG - 0.4)))),
  /** Between two colours. */
  blend = (a: number, b: number, t: number) => [16, 8, 0].reduce((n, q) => n | (Math.round(mix((a >> q) & 255, (b >> q) & 255, t)) << q), 0);
const walk: Shape = (m, r) => {
  const low = after(r) ? 2 : 0,
    wave = swell(r),
    // Out along the west side into the wind, round the end, and back with it behind you.
    way = track([[-17.6, 8, -23.7], [-13, 7.6, -21], [-11, 6.8, -12], [-11, 5.6, 2], [-11, 4.6, 16], [-9.5, 3.8, 28], [-1, 3.2, 33], [8, 2.6, 28], [9.5, 2, 16], [8.6, 1.4, 0], [8, 0.8, -18], [4, 0.2, -32], [2.3, 0, -39.6]].map(([x, y, z]): P => [x, Math.max(0.03, y - low * smooth(-38, -26, z) * (x < -12 && z < -20 ? 0.2 : 1)), z]), 3),
    base: Ground = (x, z) => {
      const west = mix(7.8, 4, smooth(-30, 30, z)),
        east = mix(0.5, 3, smooth(-36, 32, z));
      return mix(west, east, smooth(-6, 2, x + (z > 24 ? (z - 24) * 0.5 : 0)));
    },
    lane: Ground = pressed(
      (x, z) => Math.max(0.03, base(x, z) + 0.45 * wave(x, z, 10) + 2.6 * hump(x, z, -17, 6, 9, 30) + 2.2 * hump(x, z, 17, -14, 9, 34) + 3 * hump(x, z, 16, 34, 18, 14) + 2.4 * hump(x, z, -16, -38, 14, 12) - low),
      [way],
      3,
    ),
    /** The drift in the cut, or, under the stair, nothing but its foundations. */
    fill = (t: number, x: number) => (low ? (t < 0.2 ? CUT.up - 0.12 : mix(CUT.up - 1, -0.6, (t - 0.2) / (LONG - 1.4))) : mix(6, 1.2, Math.min(1, Math.max(0, (x + 5.1) / 6)))),
    ground: Ground = (x, z) => {
      // At the Field's end it lies as it does on the other side of the line.
      const y = mix(8 + breach(z + 23.7), lane(x, z), Math.max(smooth(-15, -11.5, x), smooth(5, 8, Math.abs(z + 23.7)))),
        { t, s } = cut(x, z),
        near = (1 - smooth(low || t > 0 ? 2.2 : 3, low || t > 0 ? 4 : 5.5, Math.abs(s))) * smooth(low ? -2.6 : -5.6, low ? -0.9 : -2.6, t) * (1 - smooth(LONG + 0.4, LONG + 3.4, t));
      return near ? Math.max(low ? -0.6 : 0.03, mix(y, fill(t, x), near)) : y;
    };
  r.floor({ ...boards, tint: 0x857a78 });
  // The middle, x -5.6 to 1: engines in a row with the lint packed hard between them, too sheer to climb.
  const west = -5.6,
    east = (z: number) => mix(0.6, 2.6, smooth(-30, 0, z)),
    S = 24,
    // South of the gap it lies lower, slumped towards it. Not north of it: there the lane is high, and one would get up.
    top = (z: number) => 12.8 - low * 1.2 - (z + 40) * 0.062 + 0.4 * Math.sin(z * 0.7) - (low ? 0.4 : 1.2) * smooth(-21.6, -19, z) * smooth(-13, -16.5, z);
  const sheet = land(m, r, ground, { step: 2, ways: low ? [] : [way], coat: (x, z) => (x > west + 0.6 && x < east(z) - 0.8 && z < S - 1 && Math.abs(cut(x, z).s) > 3.4 ? null : k.floor), bare: low ? 0.09 : 0 });
  // Packed in layers, a winter to each, bellied where the damp got in, and round at the top.
  const bulge = (u: number, v: number) => 4 * v * (1 - v) * (0.42 * wave(u, v * 23, 7) + 0.3 * wave(u + 40, v * 31, 3)),
    ins = 1.15,
    /** How far it has leant back at `h` of its height. */
    lean = (h: number) => 0.2 * h + 0.8 * h ** 7,
    ROWS = [0, 0.14, 0.3, 0.46, 0.62, 0.76, 0.87, 0.95, 1],
    winters = (y: number, u: number) => {
      const q = y * 0.62 + 0.55 * wave(u, y * 2, 12);
      return blend(0xcfc9da, 0xf2edf2, 0.5 + 0.5 * Math.sin(q * 2.4));
    },
    swells = (u: number) => smooth(0, 0.06, u) * smooth(1, 0.94, u),
    /** One long side of it, from corner to corner, left to right for whoever stands before it. `lo`: what it lies on, if not the floor. */
    flank = (a: [number, number], b: [number, number], ta: [number, number], tb: [number, number], belly: number, lo: Ground = () => 0) => {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
        n = Math.max(3, Math.round(l / 1.7)),
        [ox, oz] = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
      const net = ROWS.map((v) =>
        Array.from({ length: n + 1 }, (_, i): P => {
          const u = i / n,
            base = lo(mix(a[0], b[0], u), mix(a[1], b[1], u)),
            H = top(mix(a[1], b[1], u)),
            y = mix(base, H, v),
            f = lean(y / H),
            [x, z] = [mix(mix(a[0], b[0], u), mix(ta[0], tb[0], u), f), mix(mix(a[1], b[1], u), mix(ta[1], tb[1], u), f)],
            out = belly * bulge(a[0] + a[1] + u * l, v) * swells(u);
          return [x + ox * out, y, z + oz * out];
        }),
      );
      skin(m, net, { ...k.floor, tex: 'lap', uv: 3.2 }, { tint: (j, i) => winters(net[j][i][1], net[j][i][0] + net[j][i][2]) });
    },
    wIn = west + ins,
    eIn = (z: number) => east(z) - ins,
    // Its corners at the cut: on the ground, and on top.
    eN = CUT.b[1] - CUT.half / CX,
    eS = CUT.b[1] + CUT.half / CX,
    lid = (z0: number, z1: number, xl: (z: number) => number, xr: (z: number) => number) => {
      const n = Math.max(1, Math.round((z1 - z0) / 1.8)),
        acr = [0, 0.2, 0.5, 0.8, 1];
      skin(
        m,
        Array.from({ length: n + 1 }, (_, j) => {
          const z = mix(z1, z0, j / n),
            [p, q] = [xl(z), xr(z)];
          return acr.map((u): P => [mix(p, q, u), top(z) + 0.4 * Math.min(1, (q - p) / 4) * (1 - Math.abs(2 * u - 1) ** 3) * (1 + 0.5 * wave(mix(p, q, u), z, 5)), z]);
        }),
        k.floor,
        { flat: true },
      );
    },
    /** Along the cut, `x` of its south or north side at `z`. */
    on = (s: 1 | -1) => (z: number) => CUT.a[0] + ((z - side(CUT.a[0], s)) * CX) / CZ,
    /** The snow on top of it, where it comes over the edge from a to b, left to right for whoever stands below; `back` is in. */
    brow = (a: [number, number], b: [number, number], back: [number, number]) => {
      const n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.3)),
        at = (i: number, k: number, down: number): P => {
          const [x, z] = [mix(a[0], b[0], i / n), mix(a[1], b[1], i / n)];
          return [x + back[0] * k, top(z) - down, z + back[1] * k];
        },
        q = a[0] + a[1],
        // Gone at both ends, before the corner is.
        much = (i: number) => smooth(0, 1.6, Math.min(i, n - i)),
        hang = (i: number) => 0.3 + 0.55 * much(i) + much(i) * (0.42 * Math.sin(i * 1.7 + q) + 0.26 * Math.sin(i * 3.1 + q)),
        out = (i: number) => mix(0.3, -0.5 - 0.16 * Math.sin(i * 1.1 + q), much(i));
      skin(
        m,
        [
          Array.from({ length: n + 1 }, (_, i) => at(i, out(i) + 0.42, hang(i) - 0.04)),
          Array.from({ length: n + 1 }, (_, i) => at(i, out(i) + 0.06, hang(i))),
          Array.from({ length: n + 1 }, (_, i) => at(i, out(i), hang(i) * 0.55)),
          Array.from({ length: n + 1 }, (_, i) => at(i, out(i) + 0.3, 0.1)),
          Array.from({ length: n + 1 }, (_, i) => at(i, 0.35, -0.1)),
        ],
        k.floor,
      );
    },
    // The engines' own casing comes up to here beside the stair. What is above it is lint, and hangs over the rail.
    rail: Ground = (x, z) => tread(x, z) + 2.25;
  const [xN, xS] = [east(eN), east(eS)],
    [nw, sw, ne, se] = [side(west, -1), side(west, 1), side(xN, -1), side(xS, 1)],
    [nwT, swT, neT, seT] = [side(wIn, -1), side(wIn, 1), side(xN - ins, -1), side(xS - ins, 1)];
  // North of the cut.
  flank([west, -39.4], [west, nw], [wIn, -39.4], [wIn, nwT], 1);
  flank([west, nw], [xN, ne], [wIn, nwT], [xN - ins, neT], 0.45, rail);
  flank([xN, ne], [east(-39.4), -39.4], [xN - ins, neT], [eIn(-39.4), -39.4], 1);
  lid(-39.4, neT, () => wIn, eIn);
  lid(neT, nwT, () => wIn, on(-1));
  // And south of it, as far as the last engine.
  flank([xS, se], [west, sw], [xS - ins, seT], [wIn, swT], 0.45, rail);
  flank([west, sw], [west, S], [wIn, swT], [wIn, S - ins], 1);
  flank([west, S], [east(S), S], [wIn, S - ins], [eIn(S), S - ins], 1.5);
  flank([east(S), S], [xS, se], [eIn(S), S - ins], [xS - ins, seT], 1);
  lid(seT, swT, on(1), eIn);
  lid(swT, S - ins, () => wIn, eIn);
  brow([wIn, -39.4], [wIn, nwT], [1, 0]);
  brow([wIn, swT], [wIn, S - ins], [1, 0]);
  brow([eIn(neT), neT], [eIn(-39.4), -39.4], [-1, 0]);
  brow([eIn(S - ins), S - ins], [eIn(seT), seT], [-1, 0]);
  // The casing: boards on studs, a rail along the top, and at its foot whatever has blown in.
  const cased: Coat = { ...old, tint: 0x8f7c74, foot: 0.3, cell: 1.2 },
    trim = deco({ ...old, tint: 0x6d5d5a, foot: 0 });
  for (const s of [-1, 1] as const) {
    const X = s < 0 ? xN : xS,
      face = (x: number, out = 0): [number, number] => [x + s * out * CZ, side(x, s) - s * out * CX],
      at = (x: number, up: number, out = 0): P => {
        const [q, z] = face(x, out);
        return [q, up + tread(x, side(x, s)), z];
      },
      // Where the stair ends there is a corner in its rail.
      kink = CUT.a[0] + 0.4 * CX - s * CUT.half * CZ,
      xs = [west, ...(kink > west + 0.3 ? [kink] : []), X];
    for (let i = 1; i < xs.length; i++) {
      const [p, q] = s < 0 ? [xs[i - 1], xs[i]] : [xs[i], xs[i - 1]];
      const foot = (x: number): P => {
          const e = at(x, -0.7, 0.035);
          return [e[0], Math.max(-0.3, e[1]), e[2]];
        };
      m.quad(foot(p), foot(q), at(q, 2.32, 0.035), at(p, 2.32, 0.035), cased);
      // Short of the west iron, or its end looks out through what hangs there.
      beam(m, at(Math.max(west + 0.4, p), 2.3, 0.05), at(Math.max(west + 0.4, q), 2.3, 0.05), 0.2, 0.14, trim);
      beam(m, at(p, 1.05, 0.05), at(q, 1.05, 0.05), 0.07, 0.16, trim);
    }
    const n = 6;
    for (let i = 1; i < n; i++) beam(m, at(mix(west, X, i / n), -0.3, 0.06), at(mix(west, X, i / n), 2.24, 0.06), 0.15, 0.09, trim);
  }
  // The irons at its two mouths, and what the main lies on where it crosses.
  const rust: Coat = { ...iron, tint: 0x7a7684 },
    [HW, HE] = [8.5, 6.2];
  // Flush with its sides, slantwise as it goes, or they catch the eye of whoever walks along the wall.
  const [wn, ws] = [side(west + 0.45, -1), side(west - 0.25, 1)],
    [en, es] = [side(xN + 0.25, -1), side(xS - 0.45, 1)];
  for (const z of [wn - 0.31, ws + 0.31]) m.box(west + 0.1, 0, z, 0.7, 9.3, 0.62, rust, 'b');
  for (const [x, z] of [[xN - 0.1, en - 0.32], [xS - 0.1, es + 0.32]]) m.box(x, 0, z, 0.7, 7, 0.64, rust, 'b');
  m.box(west + 0.1, HW, (wn + ws) / 2, 0.55, 0.6, ws - wn, rust, 'ns');
  beam(m, [xN - 0.1, HE + 0.3, en], [xS - 0.1, HE + 0.3, es], 0.5, 0.6, rust);
  for (const s of [1, -1] as const) m.box(-2, 7.9, side(-2, s) + s * 0.1, 3, 0.85, 0.7, rust);
  // A driving belt off the shaft, slung across under the first iron. In the end it lets go on one side.
  const belt: Coat = { tex: 'plank', tint: 0x5b4038, solid: 'cloth' },
    [bx, bn, bs] = [west - 0.3, wn, ws];
  if (low) tube(m, [[bx, 6.6, bs], [bx - 0.05, 6.2, bs - 0.12], [bx - 0.02, 5.6, bs - 0.06], [bx - 0.12, 5.2, bs - 0.2], [bx - 0.5, 5.18, bs - 0.9]], 0.06, { ...belt, solid: false }, { n: 5 });
  else tube(m, [0, 0.25, 0.5, 0.75, 1].map((t): P => [bx, 6.44 - 0.3 * t * (1 - t), mix(bn, bs, t)]), 0.06, belt, { n: 5 });
  if (low) {
    flight(m, [CUT.b[0] + 0.2, 0.03, CUT.b[1] - 0.18], [CUT.a[0] + 0.35, CUT.up, CUT.a[1] - 0.32], CUT.half * 2 - 0.1, { coat: { ...old, tint: 0xb09c8c, foot: 0 } });
    // Lint has settled in the corners of its steps, where nobody treads.
    const [A, B] = [[CUT.b[0] + 0.2, CUT.b[1] - 0.18], [CUT.a[0] + 0.35, CUT.a[1] - 0.32]],
      steps = Math.ceil((CUT.up - 0.03) / 0.34),
      run = Math.hypot(B[0] - A[0], B[1] - A[1]),
      rnd = chance(m, 4, 1, 7);
    m.at(A[0], 0.03, A[1], Math.atan2(A[0] - B[0], A[1] - B[1]), () => {
      for (let i = 0; i < steps; i++)
        for (const s of [-1, 1]) {
          const w = 0.35 + 0.75 * rnd() * (s > 0 ? 1 : 0.8),
            h = 0.1 + 0.2 * rnd(),
            d = run / steps;
          if (rnd() < 0.25) continue;
          // Deepest against the wall and the next step, and nothing at the edge.
          k.soft(m, s * (1.93 - w / 2), -(i + 0.5) * d, w, d, 3, 3, (u, v) => ((i + 1) * (CUT.up - 0.042)) / steps + h * smooth(-1, 0.9, u * s) * smooth(1, -0.7, v) - 0.012, { ...k.floor, solid: false });
        }
    });
    // Its landing, out into the lane: the lint lies up to the edge of it.
    const at = (t: number): P => [CUT.a[0] + t * CX, CUT.up - 0.15, CUT.a[1] + t * CZ];
    beam(m, at(0.52), at(-2.1), CUT.half * 2 - 0.1, 0.3, { ...old, tint: 0xb09c8c, foot: 0 });
    const corner = (t: number, s: number): P => [CUT.a[0] + t * CX - s * CZ, CUT.up + 0.02, CUT.a[1] + t * CZ + s * CX];
    // Where the boards have come out of the snow again, one sooty boot pointing down.
    const print = (from: number, to: number, a: number, b: number) => {
      const toe = (t: number, s: number) => corner(-0.86 + t, 0.36 + s + t * 0.23);
      m.quad(toe(from, -a), toe(from, a), toe(to, b), toe(to, -b), { tex: 'plank', tint: 0x342826, solid: false });
    };
    print(-0.26, -0.21, 0.063, 0.107);
    print(-0.21, -0.1, 0.107, 0.105);
    print(-0.042, 0.06, 0.092, 0.126);
    print(0.076, 0.18, 0.127, 0.12);
    print(0.196, 0.254, 0.114, 0.067);
    lodged(m, corner(-2.05, -2.5), corner(-2.05, 2.5), 0.75, 0.3);
    lodged(m, corner(-2.3, -1.95), corner(1.6, -1.95), 0.7, 0.34);
    lodged(m, corner(-2.3, 1.95), corner(-0.9, 1.95), 0.7, 0.34);
  }
  else {
    // Full to the irons, and lying over them from the one to the other like a saddle, higher where the engines hold it up.
    const over: [number, number, number][] = [[-5.78, 8.7, 9.02], [-6, 8.98, 9.04], [-5.95, 9.26, 9.06], [-5.6, 9.48, 9.12], [-5, 9.76, 9.4], [-4, 10.1, 10.1], [-2.9, 10.3, 10.5], [-1.9, 10.2, 10.6], [-1.1, 9.5, 10], [-0.4, 8.6, 9.2], [0.2, 7.75, 8.3], [0.62, 7.2, 7.5], [0.98, 6.96, 6.8], [1.08, 6.72, 6.75], [0.96, 6.46, 6.7]],
      n = 13,
      net = Array.from({ length: n + 1 }, (_, j) => {
        const u = 1 - (2 * j) / n;
        return over.map(([x, mid, edge], i): P => {
          const hem = i === 0 || i === over.length - 1 ? (0.2 * Math.sin(j * 1.3 + i) + 0.15 * Math.sin(j * 3.1 + 1)) * (1 - Math.abs(u) ** 4) : 0,
            // Its two ends go in behind the posts.
            X = x + (i < 4 ? (-5.45 - x) * Math.abs(u) ** 5 : 0) + (x > -1 ? mix(xN, xS, (u + 1) / 2) - 0.9 : 0);
          return [X, mix(mid, edge, Math.abs(u) ** 2.6) + hem + 0.12 * wave(x * 2, u * 6, 4) * (i > 2 && i < over.length - 3 ? 1 : 0), side(X, 1) - ((1 - u) * CUT.half * 1.14) / CX + (0.14 * CUT.half) / CX];
        });
      });
    skin(m, net, k.floor);
    // From below it is what a cellar has for a ceiling.
    skin(
      m,
      Array.from({ length: 8 }, (_, j) =>
        Array.from({ length: 8 }, (_, i): P => {
          const x = mix(west, 0.9, i / 7),
            u = (j / 7) * 2 - 1;
          return [x, mix(HW, HE, i / 7) + 0.12 + (i % 7 ? 0.22 * wave(x * 3, u * 9, 5) - 0.3 * u * u : 0), side(x, 1) - ((1 - u) * CUT.half * 1.02) / CX];
        }),
      ),
      { ...k.floor, tint: 0xc6c0d2 },
    );
    // Lint has no inside: whoever jumps under it bumps their head.
    m.clip(west, 6.92, (wn + ws) / 2, 0.66, HW - 6.92, ws - wn);
    m.clip(west - 0.1, 6.22, (wn + ws) / 2, 0.5, 0.26, ws - wn);
    // And what hangs from the iron, with the fire behind it.
    tatters(m, [west + 0.1, HW + 0.06, wn], [west + 0.1, HW + 0.06, ws], 1.6, { every: 0.42, lit: 0.8 });
  }
  // The last of them stands with its nose out: a doffer drum in its frame, and the tray the fleece came off on.
  k.roller(m, -1.5, 3.2, S + 0.9, 3.2, 6.6, { wool: true, stand: 3.2 });
  k.roller(m, -1.5, 5.7, S - 0.1, 1.5, 6.2, { stand: false });
  c.tilted(m, -1.5, 1.7, S + 3, 0, 0.32, 0, () => m.box(0, 0, 0, 6, 0.14, 2.2, { ...old, tint: 0x9a8a80 }));
  for (const z of [-31, -11, 5, 18]) {
    const axle = 5.35 - (z + 27) * 0.05,
      R = 6.5 * 0.07;
    k.roller(m, -1.8, axle, z, 6.5, 9.6, { stand: false });
    // Its weight goes down on both sides: here on a stand out on the boards, there on a stump of iron in the lane.
    bearing(m, 3.34, axle, z, 0, axle > 4.4 ? 1.6 : 1.3, R);
    m.box(-6.94, 0, z, 0.46, axle - R + 0.02, 0.9, { ...iron, tint: 0x716c7c }, 'b');
    m.box(-6.94, axle - R + 0.02, z, 0.5, R * 2 + 0.1, R * 2 + 0.4, { ...iron, tint: 0x5c5866 }, 'b');
    // The iron it hangs in, which shows on the lane's side.
    for (const s of [-1, 1]) m.box(west + 0.2, 0, z + s * 3.9, 0.7, 9.4 - low * 1.2 - (z + 27) * 0.05, 0.55, { ...iron, tint: 0x7a7684 });
    m.box(west + 0.14, 8.6 - low * 1.2 - (z + 27) * 0.05, z, 0.5, 0.7, 8.6, { ...iron, tint: 0x7a7684 });
  }
  // The wind main comes out of the mill's attic and along the top of them, and turns round into a horn. A branch goes off to the field.
  duct(m, c.spline([[-2, 10, -39.4], [-2, 10, 0], [-2, 10, 24], [-3.4, 10, 32], [-7.4, 10, 36], [-10.6, 10, 34.6], [-11, 10, 31]], 16) as P[], 1.3);
  // Strapped to a yoke, clear of the herd. From the high gallery one can see behind the bell.
  const copper: Coat = { ...iron, tint: 0xd19b67, solid: false };
  for (const x of [-16, -6]) {
    const y = ground(x, 28.94) - 0.51;
    m.box(x, y, 28.94, 0.42, 15.62 - y, 0.56, iron);
    m.box(x, y, 28.94, 0.81, 1.29, 0.94, iron, 'b');
    beam(m, [x, 12.91, 28.94], [mix(x, -11, 0.52), 15.04, 28.94], 0.31, 0.39, iron);
    beam(m, [mix(x, -11, 0.58), 15.1, 28.94], [mix(x, -11, 0.58), 11.46, 28.49], 0.33, 0.17, copper);
  }
  girder(m, [-16.38, 15.82, 28.94], [-5.62, 15.82, 28.94], 0.92);
  lodged(m, [-16.36, 15.84, 28.94], [-5.62, 15.84, 28.94], 0.53, 0.39);
  c.tilted(m, -11, 10, 31, Math.PI, Math.PI / 2, 0, () => {
    const ribs: [number, number][] = [[-0.12, 1.34], [0.68, 1.4], [1.76, 1.83], [2.46, 2.44], [3, 3.31], [3.26, 3.98], [3.32, 4.12]];
    turned(m, 0, 0, 0, ribs, 36, { ...iron, tint: 0x9a94a0, cell: 2 }, { caps: false });
    turned(m, 0, 0, 0, ribs.map(([y, r]) => [y + 0.09, r - 0.12]), 36, { ...iron, tint: 0x746779, cell: 2 }, { caps: false, inner: true });
    turned(m, 0, 3.26, 0, [[0, 3.92], [0.06, 4.16], [0.21, 4.24], [0.36, 4.15], [0.38, 3.97], [0.16, 3.86]], 40, copper, { caps: false });
    turned(m, 0, 3.17, 0, [[0, 2.01], [0.16, 2.06], [0.21, 1.89], [0, 1.88]], 32, copper, { caps: false });
    turned(m, 0, 3.01, 0, [[0, 0.56], [0.4, 0.56], [0.52, 0.38]], 16, iron);
    for (let i = 0; i < 12; i++) {
      const a = i * tau / 12, s = Math.sin(a), q = Math.cos(a);
      m.bar([s * 0.47, 3.26, q * 0.47], [s * 4, 3.33, q * 4], 0.099, deco(iron), 7, 0.069);
      m.bar([s * 4.06, 3.6, q * 4.06], [s * 4.06, 3.75, q * 4.06], 0.11, deco(iron), 7);
      tube(m, ribs.map(([y, r]) => [s * r, y, q * r]), 0.07, copper, { n: 5, caps: false });
    }
    // Every rag begins on a bar. A few have frayed into two long tails.
    if (!low)
      for (const i of [1, 2, 4, 5, 7, 9, 10]) {
        const a = i * tau / 12, R = i % 3 === 1 ? 2.77 : 1.54, long = 2.84 + ((i * 1.3) % 2),
          at = (t: number, e: number): P => [Math.sin(a) * R * (1 + 0.33 * t) + e * 0.26 * (1 - 0.43 * t), 3.25 + long * t, Math.cos(a) * R * (1 + 0.29 * t) + 0.29 * Math.sin(t * 8 + i) * t];
        for (let j = 0; j < 9; j++) m.quad(at(j / 9, -1), at(j / 9, 1), at((j + 1) / 9, 1), at((j + 1) / 9, -1), { ...redWool, double: true, solid: false, cell: 99 });
        if (i % 2) tube(m, [at(0.73, 0.8), at(1, 1), at(1.26, 1.7)], (t) => 0.07 - 0.06 * t, { ...redWool, solid: false }, { n: 5 });
      }
  });
  m.lamp(-10.5, 11.4, 23.4, 0xffdcac, 14, 4.1);
  duct(m, [[-2, 10.6, -14], [-2, 16, -14], [-4, 17, -14], [-17.4, 17, -14]], 1);
  lineShaft(m, [-1.8, 20, -38], [-1.8, 20, -29.4], { every: 8.6, roof: 23.6, to: [null, [-1.8, 11.5, -28]] });
  // What it hangs from: out of the mill's end wall and under the trusses.
  m.box(-1.8, 23.52, -34.2, 0.3, 0.44, 11.4, { ...iron, tint: 0x5a5660 });
  // The shed's walls, and as much of its roof as leans on the mill. South there is hardly a wall at all: that is where it comes in.
  const roof = 24,
    standing = (_: number, z: number) => z < -28;
  ruin(m, r, 'n', { top: (x) => 25.6 - Math.abs(x) * 0.12, wool: 0.35 });
  // The west side is down to where one could just not get over it, so that the low sun comes in along the whole lane and stands on the bales. One pier of it
  // still holds up the main to the field.
  ruin(m, r, 'w', { top: (z) => (z < -29 ? mix(24.6, 17, smooth(-34, -29, z)) : z < -18.6 ? 12 : z < -11 ? 19.4 : Math.max(ground(-17, z) + low, 4) + 4.4 + 0.5 * Math.sin(z / 4)), wool: 0.4, rough: 0.5, piers: -1.2 });
  ruin(m, r, 'e', { top: (z) => mix(21.8, 11, smooth(-14, 26, z)) + 0.9 * Math.sin(z / 3), hole: { y: 7.2, w: 3.4, h: 7.5, skip: (z) => z < 0 }, wool: 0.4 });
  ruin(m, r, 's', { top: (x) => 8.6 + 1.6 * Math.sin(x / 3), hole: { y: 5.4, w: 4, h: 6 }, wool: 0.45 });
  glazing(m, r, { y: roof, rise: 3.4, bones: standing, missing: (x, z) => z > -28 || Math.sin(x * 2 + z) > 0 });
  columns(m, r, ground, (x, z) => (standing(x, z - 3) ? roof - 1.2 : x > 0 ? 14.6 + 2 * Math.sin(z) : ground(x, z) + 6 + 3 * Math.sin(z * 1.3)), { every: 2, r: 0.42, skip: (x, z) => x < -8 && ((z > -30 && z < -16) || z > 0), broken: (x, z) => !standing(x, z - 3) });
  // The mill's old end wall, and its attic window, which is a door now.
  k.roof(m, 2.3, 3.6, -37.9, 8, 3, 2.6, { ends: false });
  // Where the snow is worn away under the attic eave, its stout corbels and bent iron straps show.
  for (const x of [-0.85, 5.45]) {
    m.box(x, 0, -38.84, 0.36, 3.58, 0.57, old);
    beam(m, [x, 2.03, -38.76], [x, 3.54, -36.66], 0.22, 0.29, old);
    for (const y of [0.47, 2.33]) m.box(x, y, -38.84, 0.41, 0.21, 0.63, iron);
    lodged(m, [x - 0.8, 0, -38.23], [x + 0.87, 0, -38.23], 1.18, 0.47);
  }
  // Along the east wall, up to the bins.
  // From the mill's window one comes to it from below and from the side, so there is a step up there too, and the rail is open.
  const foot = Math.max(low ? 0.4 : 1, ground(15.9, 24) + 0.2),
    deckAt = (z: number) => mix(foot, 18, (24 - z) / 58);
  gallery(m, [15.9, foot, 24], [15.9, 18, -34], 2.6, { hold: 'left', rail: 'r', gaps: [[21, 24], [41, 44.4]], open: [[5.6, 9.4]] });
  for (const [x, z, up] of [[13.5, 16.6, 0.95], [11.7, 17.1, 1.95]] as const) {
    const g = ground(x, z) - 0.25;
    if (deckAt(16.6) - up - g > 0.5) k.bale(m, x, g, z, 1.9, deckAt(16.6) - up - g, 2.6, { yaw: 1.5 + 0.1 * x, ties: 2 });
  }
  gallery(m, [15.9, 18, -33.8], [15.9, 18, -39.3], 2.8, { hold: 'left', rail: '' });
  gallery(m, [14.6, 18, -37.8], [10, 18, -37.8], 3, { hold: 'right', rail: 'l', open: [[0.89, 4.7]] });
  lodged(m, [13.68, 18, -36.44], [10.18, 18, -36.44], 0.43, 0.48);
  // It blows across these boards and in at the door, and lies on both sides of the sill.
  if (!low) {
    k.dune(m, 11.6, 18, -38.7, 4, 1.9, 0.34, { yaw: 0.15 });
    lodged(m, [17, 18, -39.2], [17, 18, -34.4], 1, 0.5, { lean: 1 });
  }
  lip(m, sheet, -17.45, -18, -23.7, 8);
  portal(m, r, 'dr-6');
  portal(m, r, 'dr-5');
  // Nothing stands in the lane itself: it is as wide as a Fleece. Its rags are up on the bales.
  rags(m, r, way, ground, { every: 11, from: 64, off: 2.4, lit: (i) => i % 3 === 1, blow: Math.PI, h: 3.2 });
  // Forty years of Fleeces have leant on this one; and the cart the bales came off, on its nose under the horn.
  rubbed(m, -12, ground(-12, -8), -8, 0.42);

  rubbed(m, 4, ground(4, 24), 24, 0.42);
  cart(m, -15, ground(-15, 30.6) - 0.15, 30.6, 2.86, { nose: 0.25, load: 1 });
  if (!low) swept(m, 2.3, 0.05, -37.4, 3.4, 3, 0, [4.6, 2.6, -39.2]);
  if (low) {
    tram(m, [[-17.6, 5.98, -23.7], [-13, 5.9, -23.4]]);
    tram(m, [[2.3, 0, -39.6], [6.4, 0, -33], [9, 0, -24], [9, 0, 8]]);
    cart(m, 9, 0.16, -20, 0, { nose: 0.02, load: 2 });
    sprouts(m, [[12, -10, 9], [6, -16, 7], [10.4, 3, 9], [6.8, -30, 6], [-9, 24, 8], [-12.4, 8, 6], [-9.6, -6, 6], [3, 30, 6]], ground);
  }
  r.mark('sixth', 13, ground(13, 30), 30, Math.PI);
  for (const [x, z, yaw] of [[-14.2, -30.67, 0], [-8.3, -27.4, 0.3], [-12.6, -28.4, 0.5], [-7.6, -31.6, -0.2], [-15.4, -27.5, 0.4], [-11, -31.4, 0.1]] as const) r.mark('fleece', x, ground(x, z), z, yaw);
  // Things to stand behind, off the back of the last cart as it went: down the wall side, a short run apart.
  for (let i = 0; i < BALES; i++) {
    const z = -16.6 + i * 5,
      h = 2.5 + 0.3 * Math.sin(i * 5),
      y = Math.min(ground(-15, z), ground(-13.7, z)) - 0.25;
    k.bale(m, -15, y, z, 2.9, h, 1.8, { yaw: 0.14 * Math.sin(i * 1.7) });
    if (i % 3 !== 1) lodged(m, [-16.35, y + h, z + 0.44], [-13.63, y + h, z + 0.23], 1.04, 0.46 + 0.21 * Math.sin(i), { solid: true });
    if (i % 2 === 0) k.marker(m, r, -14.4, y + h - 0.1, z, 2.4, { lit: i === 4, yaw: Math.PI });
  }
  if (!low) {
    // Out of the horn, down the west side. Walking, you go backwards; running flat out you gain a little, from bale to bale; behind a Fleece you stroll.
    m.zone('wind', -11.6, 0, 4, 11.6, 16, 50, { way: [0, 0, -13] });
    m.zone('wind', 9.4, 0, -4, 16, 16, 66, { way: [0, 0, -3.6] });
    m.zone('cold', -11.6, 0, 0, 12, 28, 78, { force: 0.8 });
    m.zone('cold', 6.4, 0, 0, 23, 28, 78, { force: 0.45 });
  }
  // Fires stand well off it: Fleeces bolt from fire.
  r.mark('brazier', -16.6, ground(-16.6, -39), -39);
  r.mark('brazier', -15, ground(-15, 36.6), 36.6);
  // This one is seen through the cut, from the lane, and has to be big for that: the haze eats a small one.
  r.mark('beacon', 8.2, ground(8.2, -31.2), -31.2);
  m.lamp(8.2, ground(8.2, -31.2) + 3, -31.2, 0xffb050, 15, 1.4);
  r.halo(8.2, ground(8.2, -31.2) + 2.3, -31.2, 0xff9038, 2.6, 0.3, 0.12);
  // Where the lane and the boards come up against the packed sides there is never a corner.
  for (const [a, b] of [[-39, nw - 0.8], [sw + 0.8, S]]) lodged(m, [west, 0, b], [west, 0, a], 1.5, 0.9, { lean: -1, every: 0.9, on: ground, solid: true });
  for (const [a, b] of [[-39, ne - 0.7], [se + 0.7, S]])
    for (let i = 0, n = 3; i < n; i++) {
      const [p, q] = [mix(a, b, i / n) - (i ? 0.4 : 0), mix(a, b, (i + 1) / n)];
      lodged(m, [east(p) - 0.05, 0, p], [east(q) - 0.05, 0, q], low ? 1.5 : 1.7, low ? 1.2 : 0.8, { lean: -1, every: 0.8, bare: low ? 0.15 : 0, on: low ? undefined : ground });
    }
  // What came out of the wall when it went, on this side; and something comes this way every day.
  fallen(m, -16, -29.6, sheet, 5, 2.4, wall);
  fallen(m, -16.2, -17.4, sheet, 3, 2, wall);
  hooves(m, [[-17.7, 0, -23.7], [-14.6, 0, -23.2], [-11.8, 0, -21.4], [-9.8, 0, -17.4], [-9.2, 0, -11]], sheet, { every: 1.15, size: 0.3, gauge: 0.62 });
  // The herd's round: from the fold in the lee of the end wall down into the wind, about, and home with it behind them.
  for (const [x, z] of [[-9, -25], [-9, -18], [-9, 0], [-9.2, 20], [-7.6, 29.4], [1, 31.6], [8.6, 25], [9.4, 12], [6.6, 14], [6, 27], [-4, 31.4], [-9.4, 26], [-8.8, 0], [-9, -18], [-9.4, -26]] as const) r.mark('round', x, ground(x, z), z);
  r.mark('den', 14.6, ground(14.6, 36), 36);
};
/* ---------- White Den ---------- */
const bin: Coat = { ...old, tint: 0xb09c8c, foot: 0.3 };
/** Where the thing under the lint has just been: in past the first bin, between all the others, and down by the last one, where the tools are. */
const WAKE: P[] = [[-9, 0, 13.6], [-12.2, 0, 13.5], [-15.2, 0, 11.9], [-15.9, 0, 9.3], [-13.4, 0, 6.9], [-9.4, 0, 5.6], [-5.4, 0, 4.6], [-1.4, 0, 3.4], [0.6, 0, 0.2], [0, 0, -4.6], [-1.6, 0, -8.8], [-5.6, 0, -11.4], [-9.4, 0, -13.2], [-10.8, 0, -16.6]];
/** It lifts the lint in one long back, higher the nearer to it, and leaves what it broke off lying in clods along both sides. */
function wake(m: Mason, top: Ground) {
  const n = 74,
    pts = c.spline(WAKE, n) as P[],
    rnd = chance(m, 3, 1, 8),
    across = [-1.75, -1, -0.45, 0, 0.45, 1, 1.75],
    side = (i: number): [number, number] => {
      const [a, b] = [pts[Math.max(0, i - 1)], pts[Math.min(n, i + 1)]],
        l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1;
      return [(b[2] - a[2]) / l, -(b[0] - a[0]) / l];
    },
    high = (i: number) => (0.62 + 0.44 * (i / n)) * smooth(0, 5, i) * smooth(n, n - 3, i) * (1 + 0.12 * Math.sin(i * 1.3)),
    // Thin where it began: from the door it lies there like a line of writing.
    wide = (i: number) => mix(0.4, 1, smooth(0, 26, i)),
    at = (i: number, e: number): P => {
      const [sx, sz] = side(i),
        [x, z] = [pts[i][0] + sx * e * wide(i), pts[i][2] + sz * e * wide(i)],
        t = Math.abs(e) / 1.75;
      return [x, top(x, z) + high(i) * Math.max(0, 1 - t * t) ** 1.4 - (t > 0.99 ? 0.1 : 0), z];
    },
    face = (i: number, e: number): P => {
      const [sx, sz] = side(i),
        d = (at(i, e + 0.15)[1] - at(i, e - 0.15)[1]) / 0.3,
        l = Math.hypot(d, 1);
      return [(-d * sx) / l, 1 / l, (-d * sz) / l];
    };
  for (let i = 0; i < n; i++)
    for (let j = 1; j < across.length; j++) {
      const [e, f] = [across[j - 1], across[j]];
      m.quad(at(i, f), at(i, e), at(i + 1, e), at(i + 1, f), { ...k.floor, tint: 0xfaf8ff, cell: 99 }, undefined, { nor: [face(i, f), face(i, e), face(i + 1, e), face(i + 1, f)], tint: [f, e, e, f].map((q) => (Math.abs(q) > 1.5 ? 0x737fa4 : Math.abs(q) > 0.9 ? 0x9da6c6 : q < 0 ? 0xdbe6ff : 0xffffff)) });
    }
  // What rolled off its back: a few together, then none for a while, and each lies on whatever is under it, the lint or the foot of the back.
  const on: Ground = (x, z) => {
    let [near, far] = [0, 99];
    pts.forEach((p, i) => {
      const d = Math.hypot(x - p[0], z - p[2]);
      if (d < far) (near = i), (far = d);
    });
    const t = far / wide(near) / 1.75;
    return top(x, z) + high(near) * Math.max(0, 1 - t * t) ** 1.4;
  };
  for (let i = 6; i < n - 1; i++)
    for (const s of [-1, 1]) {
      if (rnd() < 0.62) continue;
      for (let g = 1 + Math.floor(rnd() * 3.4); g > 0; g--) {
        const e = s * (1.05 + rnd() * 1.1),
          p = at(i, e),
          w = (0.12 + 0.34 * rnd() ** 1.6) * (0.75 + (0.4 * i) / n);
        clod(m, p[0] + (rnd() - 0.5) * 0.7, p[2] + (rnd() - 0.5) * 0.7, w, w * (0.42 + 0.2 * rnd()), on, rnd);
      }
    }
  // And the hole it went down by.
  const [hx, , hz] = pts[n],
    hy = top(hx, hz);
  turned(m, hx, hy - 0.12, hz - 0.5, [[0, 2.1], [0.34, 1.75], [0.5, 1.4], [0.42, 1.15], [0.16, 1.0]], 14, { ...k.floor, solid: false }, { caps: false });
  m.poly(Array.from({ length: 14 }, (_, i): P => [hx + 1.2 * Math.sin((-i / 14) * tau), hy + 0.1, hz - 0.5 + 1.2 * Math.cos((-i / 14) * tau)]), { tint: 0x23243a, solid: false, cell: 99 });
}
const ermineden: Shape = (m, r) => {
  const low = after(r),
    top = 2.2,
    wave = swell(r),
    lint = (x: number, z: number) => top + 0.16 * wave(x, z, 7) + 0.9 * hump(x, z, 21, 20, 12, 12) + 0.8 * hump(x, z, 0, -21, 30, 6),
    // From the door it goes up in one long slope as far as the bin with the light on it, and what swam up it lies there like a line on a page.
    ground: Ground = (x, z) =>
      low
        ? 0.05 + 0.5 * hump(x, z, 18, 18, 14, 14) + 0.4 * hump(x, z, -20, -4, 10, 20)
        : // The first turn of the wake is visible from the bare boards at the sill.
          mix(mix(lint(x, z), 0.16 + 2.12 * smooth(18, -4, z), (1 - smooth(4.4, 10, Math.abs(x + 15.4))) * smooth(-7, 1, z)), -0.14, (1 - smooth(3.2, 6, Math.abs(x + 15.6))) * smooth(15.4, 17.6, z));
  r.floor({ ...boards, tint: 0x8b807c });
  skirt(m, r);
  const lies = land(m, r, ground, { step: 1.9 });
  r.walls({ ...wall, tint: 0x9d8a86 }, { reveal: old });
  r.ceiling({ ...old, tint: 0x6e6468 }, { y: 19 });
  // The last of the day, through the west windows, and it lies across the whole of the floor.
  windows(m, r, 'w', 7.6, 3.4, 8, { packed: 0.3, lit: 1, tint: 0xffdfb4, skip: (z) => z < -12 });
  for (const [x, z] of [[-7, -7], [-7, 1], [5, -9]] as const) m.lamp(x, 5.4, z, 0xffd9a8, 11, 1.9);
  if (!low) {
    wake(m, lies);
    // The bare boards inside the door are where feet and the door keep them bare: the lint comes in over their ends from all round.
    const bare = (a: number) => {
      let q = 0.6;
      while (q < 9 && lies(-15.7 + Math.sin(a) * q, Math.min(21.4, 21.7 + Math.cos(a) * q)) < 0.02) q += 0.1;
      return q;
    };
    fringe(m, -15.7, 21.7, [Math.PI / 2 + 0.03, Math.PI * 1.5 - 0.03], bare, (x, z) => Math.max(0, lies(x, z)), 1.7);
  }
  // What was in the bins once, baled, for a cart that hasn't come: along the south side as high as they could throw.
  for (const [x, y, z, w] of [[-5.6, 0, 19.7, 3], [-2.4, 0, 19.9, 3], [0.8, 0, 19.7, 3], [4, 0, 19.9, 3], [7.2, 0, 19.7, 3], [-4, 1, 20, 3], [-0.8, 1, 20.1, 3], [2.4, 1, 20, 3], [5.7, 1, 20.1, 3], [-2.4, 2, 20.2, 3], [0.9, 2, 20.2, 3]] as const)
    k.bale(m, x, (low ? 0 : 1.6) + y * 2.05, z, w, 2.05, 2, { yaw: 0.05 * Math.sin(x * 3), ties: 2, cap: y === 2 });
  c.joists(m, [-21, 19, -21.3], [21, 19, -21.3], 42.6, { ...old, tint: 0x6a6064 }, { every: 4, h: 0.5 });
  for (const z of [-10, 6]) girder(m, [-21.4, 18.5, z], [21.4, 18.5, z], 1.1, { every: 3 });
  columns(m, r, ground, 17.4, { every: 2 });
  drying(m);
  // Bins, with their lids on. Hard ground.
  for (const [x, z, w, d, h, dye] of [[-19.4, 11.6, 3.2, 5, 2.7, 0x8fae62], [-3, 10.6, 5.6, 5, 2.8, 0xe0a63c], [6.6, 13, 6, 5, 3, 0x4c86b4], [15.4, 6, 7, 6, 2.8, 0xd0533c], [6, -2, 6.4, 6, 3.1, 0xa8669e], [-6.4, -4.6, 6, 5.4, 2.8, 0xf0e4c4], [-16, -10, 7, 7, 3, 0x4c9a8c], [13, -11, 6, 6, 2.9, 0x8a5a44]] as const) {
    c.ledge(m, x, 0, z, w, h, d, { ...bin, tint: 0xaa7146, glow: 0.31 });
    for (const s of [-1, 1]) for (const t of [-1, 1]) {
      const a = x + s * (w / 2 - 0.16), b = z + t * (d / 2 - 0.16);
      m.box(a, 0, b, 0.54, h - 0.12, 0.54, deco({ ...old, tint: 0x713c25 }), 'b');
      m.box(a, h - 0.46, b, 0.57, 0.11, 0.57, deco({ tint: 0xffb258, glow: 0.45 }));
    }
    // Its colour, on a board all round: they stand out of the white like boats.
    for (const s of [-1, 1]) {
      m.box(x, h - 0.44, z + s * (d / 2 + 0.03), w + 0.12, 0.36, 0.07, deco({ ...old, tint: dye }), 'b');
      m.box(x + s * (w / 2 + 0.03), h - 0.44, z, 0.07, 0.36, d + 0.12, deco({ ...old, tint: dye }), 'b');
    }
  }
  // A rag on a pole at each, dyed as the wool in it was. They are how you say where you are in here.
  for (const [x, z, h, rag] of [[-18.4, 13.4, 2.7, 0x7a8f5a], [-5.4, 12.8, 2.8, 0xc99a3c], [9.2, 15, 3, 0x3f6a8c], [18.4, 8.6, 2.8, 0xb4503c], [8.8, -4.6, 3.1, 0x8a5a86], [-9, -2.4, 2.8, 0xd8cdb4], [-19, -13, 3, 0x4c7a72], [15.6, -13.6, 2.9, 0x6a4a3a]] as const)
    k.marker(m, r, x, h, z, 2.6, { rag, yaw: x * 0.4, foot: 0.42 });
  // The skein has run off the reel and caught high on the flag.
  skein(m, [[-14, 3.08, -8.8], [-13.7, 3.12, -7.7], [-15, 3.1, -7.45], [-15.6, 3.12, -8.44],
    [-14.1, 3.12, -8.9], [-14.32, 3.13, -7.8], [-16.85, 3.14, -8.1], [-18.95, 4.1, -10],
    [-19, 5.26, -13], [-17.8, 5.42, -14.6], [-15.25, 7.1, -16], [-13.9, 10.6, -18.05],
    [-13.4, 14.9, -19], [-12.9, 16.6, -20.35], [-11.7, 17.5, -21.86]], 0.13);
  // Two pin scars through the paint on the bin end.
  for (const x of [-14.65, -14.24]) {
    m.bar([x, 2.48, -6.425], [x + 0.09, 2.95, -6.425], 0.058, deco({ tint: 0x3c3235 }), 5, 0.015);
    m.bar([x + 0.05, 2.48, -6.41], [x + 0.12, 2.92, -6.41], 0.027, deco({ tint: 0xffcd81 }), 4, 0.008);
  }
  // One lid was never put back, and one bin was never emptied.
  c.tilted(m, 13, 2.9, -14.1, 0, -1.15, 0, () => m.box(0, 0, 0, 5.4, 0.16, 2.6, { ...old, tint: 0x9a8a80 }));
  k.lapRoll(m, 4.6, 3.1, -3.6, 1.3, 2.4, { yaw: 0.5 });
  skep(m, -19.8, 2.7, 10.6, 0.4);
  skep(m, -1.4, 2.8, 12, 1.2, false);
  // What goes about under it leaves a ridge behind, like a mole's.
  if (!low)
    for (const [x, z, w, yaw] of [[10.8, 1.8, 6, -0.7], [16.6, -16, 5, 0.8]] as const) k.dune(m, x, ground(x, z) - 0.06, z, w, 1.3, 0.42, { yaw, n: 6, ridge: 0 });
  // Two panes of the roof have gone, and the day comes down on the far bin, where the tools are.
  c.daylight(m, r, -14, 18.9, -8, 4, 5, { down: 15, color: 0xe6e4f6, power: 2 });
  c.daylight(m, r, 7, 18.9, 9, 4, 5, { down: 15, color: 0xe6e4f6, power: 1.7 });
  // Out by the wall, up to where the light is.
  // It goes down to the boards. While the lint lies one gets on at the ninth step.
  flight(m, low ? [19.9, 0, 9.6] : [19.9, 2.4, 6.4], [19.9, 8.4, -1.6], 2, { rail: 'l' });
  gallery(m, [19.9, 8.4, -1.5], [19.9, 8.4, -21.2], 2.6, { hold: 'right', rail: 'l', gaps: [[7, 10]], open: [[2, 5.6], [17, 21]] });
  m.box(18.68, 8.4, -5.3, 0.16, 0.14, 3.6, old, 'b');
  flight(m, [18.4, 8.4, -20.1], [10.6, 14, -20.1], 2.2, { rail: 'l' });
  gallery(m, [10.7, 14, -20.1], [-14.4, 14, -20.1], 2.4, { hold: 'right', rail: 'l', gaps: [[8, 11.2]], open: [[20.6, 24]] });
  // Before the door the rail has gone, but for a kerb. Down there one sees where something has swum.
  m.box(-11.6, 14, -18.98, 3.5, 0.16, 0.2, { ...old, tint: 0x6a5c5c }, 'b');
  if (!low) m.zone('trigger', 0, 0, 0, 42, top, 42, { id: 'lint' });
  // Somebody's tool roll, on the lid of the furthest bin.
  m.box(-16, 3, -10, 1.64, 0.04, 1.08, deco({ tex: 'cloth', tint: 0x8a5236 }), 'b');
  m.bar([-16.7, 3.13, -10.5], [-16.7, 3.13, -9.5], 0.16, deco({ tex: 'cloth', tint: 0x754126 }), 9);
  r.mark('bodkin', -16, 3.04, -10);
  if (!low) chill(m, r, 0.3);
  r.mark('brazier', -20, ground(-20, 5.6), 5.6);
  for (const [x, z] of [[17, -17], [-19, 0], [1, 5]] as const) r.mark('den', x, ground(x, z), z);
  for (const [x, z] of [[-10, 7], [1, 6], [11, 9], [10, -6], [0, -9], [-11, -13]] as const) r.mark('haunt', x, ground(x, z), z);
  portal(m, r, 'dr-5', { lamp: false });
  portal(m, r, 'dr-16');
  // Low, and from the one side: it is what one sees a back by.
  if (!low) m.lamp(-20.4, 3, 9, 0xffd2a0, 9, 2), m.lamp(-15, 6, 15, 0xb8c4ff, 12, 1.4);
  m.lamp(0, 9, 0, 0xc8c4e0, 26, 0.9);
};

/* ---------- White-Out ---------- */
/** Forty-one rag poles, each to the left of the last, going in and in. In room space, from the door. */
export const posts: P[] = (() => {
  const out: P[] = [[-17.7, 0, 20.4], [-14.6, 0, 18.2], [-11.4, 0, 16.4]],
    step = 3.4;
  let a = Math.atan2(-11.4, 16.4),
    rad = 16.6;
  while (out.length < 41) {
    // As much further in at every step as brings the last of them to the middle.
    rad -= 3.2 / rad;
    a += step / rad;
    out.push([Math.sin(a) * rad, 0, Math.cos(a) * rad]);
  }
  return out;
})();
/** The way the wind goes here: from the lamp to the door. All the rags point home. */
export const HOME = [-0.6, 0.8] as const;
/** Lint, and nothing that isn't. */
const white: Coat = { ...k.floor, tint: 0xf4f2f8 };
/** Somebody who has only sat down so as not to lose count: against his post, knees up, his hat well down, and forty years of lint in his lap. He faces +z. */
function sitter(m: Mason, x: number, y: number, z: number, yaw: number) {
  const coat = deco({ tex: 'cloth', tint: 0x3b3c52 }),
    wool = deco({ tex: 'cloth', tint: 0xa8402e }),
    snow = deco(white),
    skin = deco({ tint: 0xb9a596 });
  m.at(x, y, z, yaw, () => {
    turned(m, 0, 0, 0, [[0, 0.3], [0.16, 0.29], [0.36, 0.23], [0.52, 0.2], [0.6, 0.1]], 9, coat);
    for (const s of [-1, 1]) {
      // Knees together, boots out, and the hands on top of them.
      m.bar([s * 0.11, 0.13, 0.08], [s * 0.1, 0.42, 0.4], 0.105, coat, 7, 0.085);
      m.bar([s * 0.1, 0.42, 0.4], [s * 0.12, 0.05, 0.56], 0.08, coat, 7, 0.07);
      m.box(s * 0.12, 0, 0.64, 0.13, 0.11, 0.26, deco({ tint: 0x2e2830 }), '');
      m.bar([s * 0.21, 0.5, 0.04], [s * 0.24, 0.32, 0.26], 0.075, coat, 6, 0.06);
      m.bar([s * 0.24, 0.32, 0.26], [s * 0.07, 0.45, 0.45], 0.06, coat, 6, 0.05);
    }
    // One mitten on, the other off, for whoever comes to find.
    turned(m, 0.06, 0.42, 0.47, [[0, 0.05], [0.05, 0.075], [0.13, 0.03]], 7, wool);
    turned(m, -0.06, 0.43, 0.46, [[0, 0.035], [0.04, 0.05], [0.08, 0.02]], 6, skin);
    turned(m, 0, 0.52, 0.03, [[0, 0.17], [0.07, 0.19], [0.14, 0.14]], 9, wool);
    turned(m, 0, 0.6, 0.07, [[0, 0.1], [0.08, 0.145], [0.2, 0.14], [0.27, 0.08]], 9, skin);
    m.bar([0, 0.69, 0.2], [0, 0.66, 0.26], 0.03, skin, 5, 0.018);
    turned(m, 0, 0.72, 0.06, [[0, 0.17], [0.06, 0.175], [0.16, 0.13], [0.22, 0.05]], 9, wool);
    // What has come down on him since.
    turned(m, 0, 0.88, 0.05, [[0, 0.15], [0.05, 0.13], [0.1, 0.05]], 9, snow);
    turned(m, 0, 0.1, 0.2, [[0, 0.36], [0.1, 0.3], [0.17, 0.12]], 9, snow);
    for (const s of [-1, 1]) turned(m, s * 0.17, 0.53, -0.02, [[0, 0.11], [0.05, 0.09], [0.09, 0.02]], 7, snow);
    // The candle, down to the saucer.
    turned(m, 0.52, 0.02, 0.4, [[0, 0.13], [0.03, 0.15], [0.05, 0.13]], 9, deco({ tex: 'iron', tint: 0x9a8f86 }));
    turned(m, 0.52, 0.06, 0.4, [[0, 0.07], [0.05, 0.05], [0.055, 0.01]], 7, deco({ tint: 0xeadfb8 }));
  });
}
/** A smoking wick held in the lee of each post and the short, uneven
 * steps to the next shelter. All the rags blow home, across the prints. */
function crossing(m: Mason, top: Ground, head: P, i: number) {
  const [x, , z] = posts[i], [a, , b] = posts[i + 1] ?? [x - 0.17, 0, z + 2],
    angle = Math.atan2(a - x, b - z), dx = Math.sin(angle), dz = Math.cos(angle),
    rnd = chance(m, x, i, z);
  if (i !== 6) {
    const length = (1.24 + 0.38 * rnd()) * (1 - 0.4 * smooth(28, 40, i)),
      height = 0.52 - 0.23 * smooth(28, 40, i);
    drape(m, 9, 4, (u, v) => {
      const l = u * (length - 0.31 * (1 - Math.abs(v * 2 - 1))),
        billow = u * 0.21 * Math.sin(l * 6.2 + v * 1.7 + i);
      return [head[0] + HOME[0] * l + 0.8 * billow,
        head[1] - 0.08 - (1 - v) * height - 0.24 * u + 0.09 * Math.sin(l * 7 + i),
        head[2] + HOME[1] * l + 0.6 * billow];
    }, { tex: 'cloth', tint: 0xc73419, sway: false }, { wide: length, high: height });
  }
  const ash = deco({ tint: 0x302634 });
  m.bar([x, top(x, z) + 0.19, z], [x + HOME[0] * 0.046, top(x, z) + 0.71, z + HOME[1] * 0.046], 0.112, ash, 6, 0.05);
  // A heel, then the broader toe. Set each corner on the actual facets.
  const stain = (u: number, v: number, w: number, h: number, tint: number) => {
    m.poly(Array.from({ length: 7 }, (_, j): P => {
      const t = j * tau / 7, along = h * Math.cos(t), across = w * Math.sin(t),
        px = u + along * dx + across * dz, pz = v + along * dz - across * dx;
      return [px, top(px, pz) + 0.016, pz];
    }), { tint, solid: false, cell: 99, double: true });
  };
  for (let j = 0; j < 9; j++) {
    const u = 0.49 + rnd() * 0.57, v = (rnd() - 0.5) * 0.4;
    stain(x + HOME[0] * u + HOME[1] * v, z + HOME[1] * u - HOME[0] * v, 0.04 * rnd() + 0.023, 0.06, 0x514654);
  }
  const steps = i === 40 ? 3 : 5;
  for (let j = 0; j < steps; j++) {
    const t = (j + 1) / (steps + 1), sway = 0.28 * Math.sin(t * Math.PI) + (j % 2 ? 0.115 : -0.115),
      px = mix(x, a, t) + sway * dz, pz = mix(z, b, t) - sway * dx,
      tint = j < 2 ? 0x62596a : 0x928ba1;
    stain(px, pz, 0.102, 0.125, tint);
    stain(px - dx * 0.178, pz - dz * 0.178, 0.074, 0.061, tint);
  }
}

const whiteout: Shape = (m, r) => {
  const wave = swell(r),
    lane = (x: number, z: number) => (1 - smooth(2.4, 6, Math.abs(x + 17.7))) * smooth(15, 21, z),
    // No walls that one would see: the white only gets steeper, until there is no going on.
    ground: Ground = (x, z) => mix(0.55 + 0.35 * wave(x, z, 8) + 2.5 * smooth(18, 23.8, Math.max(Math.abs(x), Math.abs(z))) ** 1.6, 0.05, lane(x, z)),
    top = land(m, r, ground, { step: 1.9, coat: () => white });
  r.floor({ ...boards, tint: 0x857a78 });
  for (const s of ['n', 'e', 's', 'w'] as const) ruin(m, r, s, { top: () => 7.6, rough: 0.3, piers: 0, coat: { ...white, solid: 'stone' } });
  posts.forEach(([x, , z], i) => {
    // They have been going under for forty years, and the last ones have had most of it.
    const h = i < 16 ? 2.5 : mix(2.5, 1.25, smooth(16, 40, i));
    // The seventh has nearly lost its own: that one is made in `live`, for it goes while you look (moving.ts).
    const head = k.marker(m, r, x, top(x, z), z, h, { yaw: Math.atan2(-HOME[1], HOME[0]), rag: 0xb83a26, lit: i === 0, bare: true });
    crossing(m, top, head, i);
    if (i === 6) r.mark('torn', ...head);
    if (i === 0) r.mark('caught', ...head);
    r.mark('post', x, top(x, z), z);
    // Nine matches: one struck at every fourth post, and left standing.
    if (i % 4 === 3 && i < 37) {
      const [mx, mz] = [x + HOME[1] * 0.7, z - HOME[0] * 0.7],
        g = top(mx, mz);
      m.bar([mx, g - 0.1, mz], [mx + 0.06, g + 0.36, mz + 0.03], 0.03, deco({ tex: 'plank', tint: 0xd8bd8c }), 4, 0.03);
      m.bar([mx + 0.06, g + 0.36, mz + 0.03], [mx + 0.13, g + 0.54, mz - 0.03], 0.034, deco({ tint: 0x1c1820 }), 5, 0.045);
    }
  });
  const near = (i: number, by: number): P => {
      const [p, q] = [posts[i], posts[i - 1]],
        l = Math.hypot(q[0] - p[0], q[2] - p[2]),
        [x, z] = [p[0] + ((q[0] - p[0]) / l) * by, p[2] + ((q[2] - p[2]) / l) * by];
      return [x, top(x, z), z];
    },
    seat = near(37, 0.32),
    yaw = Math.atan2(posts[36][0] - posts[37][0], posts[36][2] - posts[37][2]);
  sitter(m, seat[0], seat[1] - 0.05, seat[2], yaw);
  // An arm on his post, and a bell on that, for whoever comes after him.
  const [bx, , bz] = posts[37],
    by = top(bx, bz) + 1.5;
  m.bar([bx, by, bz], [bx + 0.5, by + 0.22, bz + 0.12], 0.035, deco({ tex: 'plank', tint: 0x6b5a4c }), 5, 0.025);
  r.mark('bell', bx + 0.48, by + 0.18, bz + 0.12);
  r.mark('sitter', ...near(37, 1.7), yaw);
  chill(m, r, 1);
  if (!after(r)) m.zone('wind', 0, 0, 0, 47, 12, 47, { way: [HOME[0] * 5, 0, HOME[1] * 5] });
  // Three posts further on, the lamp. An iron one, taller than all the rags, and out.
  const [ex, , ez] = near(40, -2),
    ey = top(ex, ez),
    dark = deco({ tex: 'iron', tint: 0x3a3642 });
  m.bar([ex, ey - 0.3, ez], [ex, ey + 2.9, ez], 0.09, { ...dark, solid: 'metal' }, 7, 0.06);
  turned(m, ex, ey - 0.3, ez, [[0, 1.1], [0.38, 0.66], [0.66, 0.34], [0.92, 0.06]], 10, deco(white), { caps: false });
  for (const [h, w] of [[2.86, 0.26], [3.5, 0.34]] as const) turned(m, ex, ey + h, ez, [[0, w], [0.07, w * 0.8], [0.12, 0.05]], 6, dark);
  for (let i = 0; i < 6; i++) m.bar([ex + 0.2 * Math.sin((i * tau) / 6), ey + 2.9, ez + 0.2 * Math.cos((i * tau) / 6)], [ex + 0.26 * Math.sin((i * tau) / 6), ey + 3.52, ez + 0.26 * Math.cos((i * tau) / 6)], 0.018, dark, 3);
  turned(m, ex, ey + 3.6, ez, [[0, 0.24], [0.1, 0.18], [0.16, 0.04]], 8, deco(white));
  // A wire bail and a hood against the wind. Leave the centre clear for the flame.
  tube(m, c.spline([[-0.2, 3.56], [-0.3, 3.97], [0, 4.22], [0.3, 3.97], [0.2, 3.56]].map(([u, v]): P => [ex + u * 0.72, ey + v, ez + u * 0.69]), 14) as P[], 0.033, dark, { n: 5 });
  turned(m, ex, ey + 3.4, ez, [[0, 0.31], [0.06, 0.47], [0.13, 0.46], [0.24, 0.2]], 12, dark);
  turned(m, ex, ey + 3.52, ez, [[0, 0.43], [0.07, 0.31], [0.17, 0.09]], 12, deco(white));
  turned(m, ex, ey + 2.95, ez, [[0, 0.1], [0.07, 0.06], [0.17, 0.03]], 8, dark);
  r.mark('lamp', ex, ey, ez);
  // The other hand. The letter is tucked inside the open cuff.
  const mx = ex - 1.1, mz = ez - 0.2, my = top(mx, mz),
    wool = deco({ tex: 'cloth', tint: 0xb73828 });
  c.tilted(m, mx, my, mz, 0.6, -0.96, 0, () => {
    turned(m, 0, -0.12, 0, [[0, 0.08], [0.13, 0.23], [0.43, 0.21], [0.54, 0.16], [0.59, 0.22], [0.72, 0.22], [0.72, 0.17], [0.55, 0.16]], 12, wool, { caps: false });
    m.bar([0.12, 0.28, 0], [0.34, 0.12, 0], 0.11, wool, 8, 0.072);
    turned(m, 0, 0.48, 0, [[0, 0.224], [0.046, 0.224]], 12, deco({ tint: 0xffd38c }), { caps: false });
  });
  r.mark('mitten', mx - 0.22, my + 0.35, mz - 0.3);
  for (const [x, z] of [[14, 14], [-14, -13]] as const) r.mark('den', x, top(x, z), z);
  r.mark('brazier', -21, top(-21, 19.6), 19.6);
  portal(m, r, 'dr-15');
};

export default { thicket, walk, ermineden, whiteout };
