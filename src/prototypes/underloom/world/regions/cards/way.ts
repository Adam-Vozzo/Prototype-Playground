/** The Cards, on the way: The Ear (from the Harness), Pasteboard Canyon, and the Waste Chute (out over the Creel). */
import type { Shapes } from '../../types';
import { chamber, drum as sorter, upper, elbow, tray } from '../waste';
import { laced } from '../../../player/holds';
import { along, around, at, board, chance, drum, porch, c, deck, deco, hung, iron, k, LAMP, looseCard, wear, stockFloor, mix, oak, onWall, pages, panel, paper, rock, shade, shell, side, spill, tau, tube, arc, WHITE, beam, type Coat, type Kit, type Mason, type P } from './hall';
import { bowed, burst, cliffs, gantry, heap, inspection, runner, scraps } from './cliffs';
import { cards } from './pattern';

const PI = Math.PI;

/* ---------- The Ear ---------- */

/** The way in: once round the outside, half way round the inside, down eight metres. Angles as in `at`, but going west first. */
export const EAR = {
  /** From the door to the heart. */
  a0: 0.62,
  a1: 9.55,
  /** Middle of the way, and how high it lies, at angle `t`. */
  R: (t: number) => (t < 3.3 ? 10.9 : mix(10.9, 4.3, Math.min(1, (t - 3.3) / 3.3))),
  y: (t: number) => mix(8, 0, Math.min(1, Math.max(0, (t - 0.62) / (9.3 - 0.62)))),
};
/** Where one stands on it. */
export const earAt = (t: number, off = 0): P => at(-t, EAR.R(t) + off, EAR.y(t));

// The gap above the way to the Canyon. From the binding on the high wall
// one can dash into the bell of the Ear and land on the sounding board.
const bay = tau / 24, mouth = { a0: 8 * bay, a1: 11 * bay, y0: 14, y1: 24 };

function soundingBoard(m: Mason) {
  const R = 13.35;
  const wood: Coat = { ...oak, tint: 0xb48671, glow: 0.32 };
  const gilt: Coat = { tex: 'brass', solid: false, cell: 99, tint: 0xffcd8e, glow: 0.67 };
  const glow: Coat = { tex: 'plain', solid: false, cell: 99, tint: 0xffdc9c, glow: 1.15 };
  const cloth: Coat = { tex: 'felt', solid: false, tint: 0x1c9585, glow: 0.51 };
  const square = (a: number) => 13.76 / Math.max(Math.abs(Math.sin(a)), Math.abs(Math.cos(a)));
  for (let i = 0; i < 24; i++) {
    const a = i * bay, b = a + bay, mid = (a + b) / 2, open = i >= 8 && i < 11;
    // The round case rises through a square plinth. Cap the four corners.
    const p = (a: number, r: number): [number, number] => [r * Math.sin(a), r * Math.cos(a)];
    const inner = open ? 10.3 : R + 0.03;
    m.prism([p(a, inner), p(a, square(a)), p(b, square(b)), p(b, inner)], 13.55, 14, wood, { ...stockFloor, cell: 2.5 });
    if (open) {
      // The worn landing edge under the two lamps catches the dash.
      beam(m, at(a, 10.32, 13.875), at(b, 10.32, 13.875), 0.18, 0.18, gilt);
      const pad = (t: number, d: number) => at(t, d, 14.018);
      for (const [r, to] of [[10.3, 10.46], [10.46, 13.2], [13.2, 13.36]]) {
        m.quad(pad(a, to), pad(b, to), pad(b, r), pad(a, r), r === 10.46 ? cloth : gilt);
      }
    }
    if (open || i === 11) {
      beam(m, at(a, R, 10.45), at(a, 10.5, 13.5), 0.34, 0.38, wood);
      beam(m, at(a, 10.3, 13.46), at(a, R, 13.46), 0.4, 0.32, wood);
    }
    // The outside is close enough to touch on the way across.
    const lo = open ? mouth.y1 : 14;
    m.quad(at(a, R + 0.05, lo), at(b, R + 0.05, lo), at(b, R + 0.05, 47.4), at(a, R + 0.05, 47.4),
      { ...panel, tint: 0x98a5bc, glow: 0.33, solid: false });
    const [x, , z] = at(a, R);
    m.at(x, 0, z, a, () => {
      const start = i >= 8 && i <= 11 ? 24 : 14;
      m.box(0, start, 0, 0.35, 47.4 - start, 0.46, wood, 'bt');
      for (const y of [start, 30, 40]) m.box(0, y, 0, 0.44, 0.26, 0.55, gilt);
    });
    if (!open) beam(m, at(a, R, 13.87), at(b, R, 13.87), 0.66, 0.36, wood);
    for (const y of [24.17, 30.2, 40.2, 47.2]) beam(m, at(a, R + 0.05, y), at(b, R + 0.05, y), 0.36, 0.38, wood);
    if (i >= 4 && i < 14) {
      const [x, , z] = at(mid, (R + 0.05) * Math.cos(bay / 2));
      m.at(x, 0, z, mid, () => {
        for (const y of [25, 31, 41]) {
          m.quad([-1.2, y, 0.1], [1.2, y, 0.1], [1.2, y + 4.39, 0.1], [-1.2, y + 4.39, 0.1], glow);
          for (const u of [-1.24, 0, 1.24]) m.box(u, y, 0.14, 0.12, 4.4, 0.23, wood, 'nbt');
          for (const v of [0, 2.15, 4.32]) m.box(0, y + v, 0.14, 2.62, 0.13, 0.24, wood, 'n');
        }
      });
    }
  }

  // Two jambs carry a curved header, and a pair of lamps light the cloth from inside.
  for (const a of [mouth.a0, mouth.a1]) {
    const [x, , z] = at(a, R);
    m.at(x, 14, z, a, () => {
      m.box(0, 0, 0, 0.84, 10, 0.84, wood, 'bt');
      for (const h of [0.36, 1.7, 6.1, 9.64]) m.box(0, h, 0, 0.94, 0.17, 0.94, gilt);
      m.bar([0, 2.32, 0.4], [0, 2.32, 0.85], 0.12, gilt, 6);
      m.lathe(0, 1.2, 0.82, [[0, 0.16], [0.25, 0.34], [0.88, 0.34], [1.11, 0.11]], 8, glow);
      m.lamp(0, 2, 1.2, LAMP, 9, 3.5);
    });
  }
  // Follow the same three chords as the drum, with a flat cut across the crown.
  for (const i of [8, 10]) {
    const foot = (i === 8 ? 8 : 11) * bay, head = (i === 8 ? 9 : 10) * bay;
    beam(m, at(foot, R, 20.3), at(head, R, 24), 0.6, 0.61, wood);
    beam(m, at(foot, R, 19.94), at(head, R, 23.64), 0.64, 0.13, gilt);
    m.poly([at(foot, R, 20.3), at(head, R, 24), at(foot, R, 24)], { ...wood, double: true });
  }
}

// The two sides of the crossing share an arch twenty metres below the rail.
// Carry the facing down to its opening and leave the existing reveals in place.
function casing(m: Mason, r: Kit, side: 'w' | 'n' | 'e', h: number) {
  const door = r.doors['ca-1'], u = along(side, door.at[0], door.at[2]);
  const half = (side === 'n' ? r.w : r.d) / 2 - (side === 'w' ? 0.6 : 0.24);
  const coat = { ...panel, tint: 0xba9685, glow: 0.42, cell: 3 };
  onWall(m, r, side, () => {
    around(-half, half, 0, h, side === 'n' ? [] : [{
      x0: u - door.wide / 2, x1: u + door.wide / 2, y0: door.at[1], y1: door.at[1] + door.high,
    }], (a, b, lo, hi) => {
      m.quad([b, lo, -0.35], [a, lo, -0.35], [a, hi, -0.35], [b, hi, -0.35], coat);
    });
    const timber = { ...oak, tint: 0xb8886f, glow: 0.45 };
    for (const x of [-half + 0.19, half - 0.19, 0, -7, 7]) {
      if (side === 'e' && Math.abs(x - u) < 2.6) continue;
      m.box(x, 0, -0.37, 0.38, h, 0.38, timber, 'bt');
    }
    if (side !== 'w') return;
    for (const y of [37, 43, 50.9]) m.box(0, y, -0.39, half * 2 - 0.24, 0.48, 0.4, timber);
    for (const x of [-13.1, -3.5, 3.5, 13.1]) {
      const width = Math.abs(x) > 7 ? 12 : 7;
      for (let i = -1; i <= 1; i++) {
        const mid = x + i * width / 4;
        m.box(mid, 45, -0.38, 1.25, 3.6, 0.12, { tex: 'plain', tint: 0xffdc9c, glow: 0.96, solid: false });
        for (const a of [-0.66, 0.66]) m.box(mid + a, 45, -0.45, 0.14, 3.6, 0.21, timber, 'sbt');
        for (const h of [44.92, 46.72, 48.51]) m.box(mid, h, -0.46, 1.48, 0.18, 0.24, timber, 's');
      }
    }
  });
}

const ear: Shapes['ear'] = (m, r) => {
  // One sees the Canyon from in here, and what is outside that.
  r.outlook();
  r.daylight();
  const vellum: Coat = { tex: 'rag', tint: 0xffead5, solid: 'wood', cell: 1.4 };
  shell(m, r, { piers: false, lid: false, to: 14, sill: stockFloor, floor: { ...stockFloor, cell: 1.2 } });
  casing(m, r, 'n', 13.55);
  casing(m, r, 'e', 13.55);
  drum(m, 13.35, 0, 47.4, () => ({ ...panel, tint: 0x766580, glow: 0.19, cell: 4 }), [mouth, porch(m, r, 'ca-lock', 13.35, { sill: stockFloor }), porch(m, r, 'ca-1', 13.35, { half: 1.9 })]);
  soundingBoard(m);
  const half = 2.1,
    // The way out runs under the outer turn.
    tunnel = (t: number) => t > 3.75 && t < 4.6;
  const bend = (t: number) => Math.min(8.7, EAR.R(t) - half - 0.1),
    skin = (t: number, y: number, off = 0) => at(-t, bend(t) + off, y);
  // On returning to this door face along the first bend, clear of the shutter.
  r.mark('spawn.ca-lock', -5, 8.1, 10.7, -2.1);
  // The step inside the door: level, and wide enough to stop and wonder.
  for (let i = 0; i < 4; i++) arc(m, mix(-EAR.a0, 0.16, i / 4), mix(-EAR.a0, 0.16, (i + 1) / 4), 8.53, 13.35, 0.03, 8, pages, stockFloor);
  looseCard(m, -3.4, 8, 10.34, 0.16, 2.68, 1.94);
  const n = 58;
  for (let i = 0; i < n; i++) {
    const [p, q] = [mix(EAR.a0, EAR.a1, i / n), mix(EAR.a0, EAR.a1, (i + 1) / n)],
      t = (p + q) / 2,
      [R, y] = [EAR.R(t), EAR.y(t)],
      out = t < 3.3 ? 13.35 : R + half;
    if (i % 4 === 0 && t < 7.5) {
      // Lay the dots on a single tread so they never hover above the next.
      const [x, , z] = at(-t, R - 1.72);
      spill(m, x, y, z, R * 0.097, 2.4, -t, { power: 0.57 });
    }
    if (y > 0.05) arc(m, -q, -p, bend(q) - 0.08, out, tunnel(t) ? y - 0.45 : 0.03, y, { ...pages, tint: shade(k.hue.edge, 0.82 + ((i * 7) % 5) * 0.05), foot: 0.15 }, { ...stockFloor, tint: shade(0xf8e2cc, 0.93 + 0.055 * Math.cos(i * 1.4)), glow: 0.3 });
  }
  // The punched strip winds down the shell at eye level. The holes catch
  // more light on every turn until the whole inside of the horn shines.
  const crown = (t: number) => EAR.y(t) + 5.5 + 5 * Math.sin(t * 0.5) ** 2;
  for (let i = 0; i < 58; i++) {
    const p = 0.18 + i * 0.15, q = p + 0.15,
      open = p < 4.6 && q > 3.75,
      stripe = (t: number) => EAR.y(t) + 0.96,
      base = (t: number) => open ? EAR.y(t) - 0.5 : 0,
      band = (lo: (t: number) => number, hi: (t: number) => number, coat: Coat, off = 0) =>
        m.quad(skin(q, lo(q), off), skin(p, lo(p), off), skin(p, hi(p), off), skin(q, hi(q), off), { ...coat, double: true }),
      face = { ...vellum, cell: 2, tint: shade(0xf5dbba, 0.94 + 0.06 * Math.cos(Math.floor(i / 3) * 7)), glow: 0.22 + 0.018 * p };
    band(base, stripe, face);
    // Count the holes in eights as the strip unwinds. The brass lips
    // carry the next leaf and let the light graze the lower edge.
    const z = 0.084, cols = Math.max(1, Math.round(bend(p) * 0.36));
    const point = (u: number, v: number, off = z): P => {
      const t = mix(q, p, u);
      return skin(t, stripe(t) + v * 1.15, off);
    };
    band(stripe, t => stripe(t) + 1.15, { tex: 'plain', tint: 0xffdba2, glow: 0.86 + 0.035 * p, solid: 'wood' });
    for (const v of [0, 1]) m.bar(point(0, v), point(1, v), 0.055, deco({ tex: 'brass', tint: 0xffca8a, glow: 0.42 }), 8);
    const skinCoat = deco({ ...face, tint: i % 6 ? 0xe6b889 : 0xffdda8, glow: 0.32, cell: 99 });
    for (let j = 0; j < cols; j++) for (let row = 0; row < 3; row++) {
      const u = (j + 0.5) / cols, v = (row + 0.5) / 3, du = 0.5 / cols, dv = 1 / 6;
      if (!((0b10110101 >> ((i + j + 3 * row) % 8)) & 1)) {
        m.quad(point(u - du, v - dv), point(u + du, v - dv), point(u + du, v + dv), point(u - du, v + dv), skinCoat);
        continue;
      }
      const rim = (k: number, square = false, off = z) => {
        const a = (k + 0.5) * tau / 12, x = Math.cos(a), y = Math.sin(a);
        return square ? point(u + du * x / Math.max(Math.abs(x), Math.abs(y)), v + dv * y / Math.max(Math.abs(x), Math.abs(y))) :
          point(u + x * Math.min(du * 0.62, 0.114 / (0.15 * bend(p))), v + y * 0.099, off);
      };
      for (let k = 0; k < 12; k++) {
        m.quad(rim(k, true), rim(k + 1, true), rim(k + 1), rim(k), skinCoat);
        m.quad(rim(k), rim(k + 1), rim(k + 1, false, -0.04), rim(k, false, -0.04), { ...skinCoat, tint: 0xb57548, glow: k < 6 ? 0.31 : 0.76 });
      }
    }
    band(t => stripe(t) + 1.15, crown, face);
    m.bar(skin(p, crown(p)), skin(q, crown(q)), 0.08, deco(oak), 4);
    if (i % 3 === 0) m.bar(skin(p, base(p)), skin(p, crown(p)), 0.065, deco(oak), 5);
  }
  // The first few cards in the stack are still tied. One lies loose.
  k.nook(m, r, -0.65, 8, 10.6, 'returns', { yaw: -1.17, s: 1.65 });
  spill(m, -4.5, 8, 8.2, 1.1, 2.6, -0.3, { power: 0.62 });
  // A rib breaks the long sweep at each of the nine echo beats.
  for (let i = 0; i < 9; i++) {
    const a = 0.58 + i * 0.38, top = EAR.y(a);
    const [x, , z] = at(-a, 13.16);
    m.at(x, top, z, -a, () => {
      m.box(0, 0, 0, 0.31, 14 - top, 0.32, deco(oak), 'nbt');
      for (const y of [0.18, 1.7, 3.84]) m.box(0, y, 0, 0.41, 0.135, 0.39, deco({ tex: 'brass', tint: 0xffc575, glow: 0.47 }));
    });
  }
  c.lamp(m, r, -5.44, 10.6, 6.85, { kind: 'wall', yaw: -0.68, color: LAMP, reach: 7, power: 2 });
  // The horn itself: wide as the room at the roof, narrow as a hat over the heart of it.
  const horn: [number, number][] = [[7, 1.5], [9, 1.9], [13, 2.9], [18, 4.4], [24, 6.4], [31, 9], [38, 11.6], [47.3, 13.2]],
    sides = 18;
  for (let j = 1; j < horn.length; j++)
    for (let i = 0; i < sides; i++) {
      const [a, z] = [(i / sides) * tau, ((i + 1) / sides) * tau],
        [y0, r0] = horn[j - 1],
        [y1, r1] = horn[j],
        q = [at(a, r0, y0), at(z, r0, y0), at(z, r1, y1), at(a, r1, y1)] as [P, P, P, P];
      m.quad(...q, { tex: i % 3 ? 'rag' : 'punchhole', tint: shade(0xffca93, 0.89 + (i % 2) * 0.11), glow: 0.28 + 0.13 * j, solid: false, double: true, cell: 5 });
    }
  for (const [y, R] of [horn[0], horn[3], horn[5]]) tube(m, Array.from({ length: 19 }, (_, i) => at((i / 18) * tau, R + 0.05, y)), 0.13, deco({ tex: 'brass', tint: k.hue.brass }), { n: 5 });
  for (const [a, y, R] of [[0.8, 18, 4.5], [mouth.a0, 18, 4.5], [4, 18, 4.5], [5.6, 18, 4.5], [0.2, 31, 9.1], [1.8, 31, 9.1], [3.4, 31, 9.1], [5, 31, 9.1]]) m.bar(at(a, R, y), at(a, 13.33, y + 9), 0.09, deco(iron), 5);
  // Sound comes down it, and light with it.
  m.poly(Array.from({ length: 24 }, (_, i) => at(-i * bay, 13.4, 47.4)), { tex: 'plain', tint: WHITE, glow: 1.6, double: true, solid: 'glass', cell: 99 });
  m.lamp(0, 40, 0, WHITE, 26, 1.3);
  // Nine reeds of unequal length, hung by their shoulders in the mouth.
  const brass = deco({ tex: 'brass', tint: 0xffba75, glow: 0.48, cell: 99 });
  m.lathe(0, 6.78, 0, [[0, 1.82], [0.1, 1.89], [0.24, 1.89], [0.31, 1.58]], 36, brass);
  for (let i = 0; i < 9; i++) {
    const [x, , z] = at(i * tau / 9, 1.67), y = 4.2 + 0.22 * ((i * 5) % 9);
    m.bar([x, y, z], [x, 6.85, z], 0.083, brass, 10);
    m.lathe(x, y - 0.23, z, [[0, 0.19], [0.06, 0.21], [0.16, 0.12], [0.26, 0.082]], 12, brass);
    m.bar([x, y - 0.26, z], [x, y - 0.21, z], 0.145, deco({ tex: 'plain', tint: WHITE, glow: 1.08 }), 10);
  }
  m.lamp(0, 5.5, 0, WHITE, 14, 5.1);
  r.halo(0, 7.1, 0, WHITE, 3, 0.6, 0.02);
  r.mark('shaft', 0, 7, 0);
  // The heart: a small round floor with something on it that has been listening.
  k.reader(m, 0.4, 0, 0.6, 1.7, { yaw: 0.6, h: 1.15 });
  r.mark('heart', 0.4, 1.4, 0.6);
  m.zone('shelter', 0, 0, 0, 6, 4, 6);
  // Out: a slot between stacks, under the turn one came in by.
  for (const s of [-1, 1]) {
    const z = -8.7 + 2.5 * s;
    beam(m, [s > 0 ? 6.6 : 3.2, 2.2, z], [13.3, 2.2, z], 0.5, 4.4, pages);
    for (const x of [7.2, 10.6]) m.box(x, 0, z, 0.26, 4.36, 0.56, deco({ tex: 'felt', tint: 0x996967 }), 'bt');
  }
  wear(m, 8.94, 0, -8.63, PI / 2, 8, 1.4);
  looseCard(m, 9.2, 0, -7.28, 0.16, 3.1, 1.65);
  for (const x of [6.9, 9.5, 12.4]) {
    m.box(x, 3.88, -8.7, 0.23, 0.48, 4.53, deco(oak), 't');
    for (const s of [-1, 1]) beam(m, [x, 3.93, -8.7 + 1.36 * s], [x, 2.92, -8.7 + 2.34 * s], 0.19, 0.21, brass);
  }
  spill(m, 7.34, 0.011, -10.5, 2.9, 3.84, 0.36, { power: 0.76 });
  m.lamp(6.45, 2.7, -8.82, WHITE, 9, 3.3);
  k.nook(m, r, 7.8, 0, -10.2, 'returns', { yaw: 0, s: 1.2 });
  for (const t of [0.72, 1.9, 3.3, 4.4]) {
    const [x, , z] = at(-t, 13.16);
    c.lamp(m, r, x, EAR.y(t) + 2.65, z, { kind: 'wall', yaw: PI - t, color: LAMP, reach: 8, power: 2.2 });
  }
  for (const t of [5.5, 7.42]) {
    const [x, , z] = skin(t, 0, 0.06);
    c.lamp(m, r, x, EAR.y(t) + 2.42, z, { kind: 'wall', yaw: -t, color: LAMP, reach: 8, power: 2.3 });
  }
  m.box(9.97, 4.36, -8.7, 6.71, 0.24, 5.4, oak);
  c.lamp(m, r, 11.6, 4.4, -8.7, { kind: 'hang', drop: 1.3, color: WHITE, reach: 9, power: 2.3 });
  for (let i = 0; i <= 16; i++) {
    const t = mix(EAR.a0, EAR.a1, i / 16);
    r.mark('path', ...earAt(t));
  }
  r.mark('perch', ...at(2.4, 3, 11.5));
  r.mark('perch', ...at(5, 6.2, 22.5));
};

/* ---------- Pasteboard Canyon ---------- */

const TOP = 41;
/** Turning cards: middle, and which way they stand when the day begins. The engine of the room is in index.ts. */
export const LEAVES = { w: 16, h: 36.62, at: [[-14, -4], [2, -9], [16, -2]] as [x: number, z: number][] };

const canyon: Shapes['canyon'] = (m, r) => {
  const { w, d } = r,
    [x0, x1, z0, z1] = [-w / 2 + 0.6, w / 2 - 0.6, -d / 2 + 0.6, d / 2 - 0.6];
  r.outlook();
  r.daylight();
  r.mist(0, -1, 0, 78, 49, 48, 0xc0cfe3, 0.0034);
  // Floor, with a well in it: the Creel, straight down.
  const well = [21, 29, -9, 3];
  for (const [a, z, p, q] of [[x0, well[0], z0, z1], [well[1], x1, z0, z1], [well[0], well[1], z0, well[2]], [well[0], well[1], well[3], z1]]) m.quad([a, 0, q], [z, 0, q], [z, 0, p], [a, 0, p], { ...stockFloor, tint: 0xb7b2ae, cell: 1.8, glow: 0.17 });
  for (const [p, q] of [[[well[0], well[2]], [well[1], well[2]]], [[well[1], well[3]], [well[0], well[3]]], [[well[0], well[3]], [well[0], well[2]]], [[well[1], well[2]], [well[1], well[3]]]]) {
    // Its sides, and a kerb to lean on.
    m.quad([p[0], 0, p[1]], [q[0], 0, q[1]], [q[0], 0.55, q[1]], [p[0], 0.55, p[1]], { ...oak, double: true });
    beam(m, [p[0], 0.5, p[1]], [q[0], 0.5, q[1]], 0.4, 0.2, oak);
  }
  for (let x = well[0] + 0.55; x < well[1] - 0.2; x += 0.55) m.box(x, 0.02, (well[2] + well[3]) / 2, 0.08, 0.1, well[3] - well[2], { ...iron, cell: 99 }, 'b');
  for (const z of [-6, -3, 0]) m.box((well[0] + well[1]) / 2, -0.06, z, well[1] - well[0], 0.16, 0.16, deco(iron));
  // One can stand on it anywhere, also with small feet.
  m.clip((well[0] + well[1]) / 2, -0.06, (well[2] + well[3]) / 2, well[1] - well[0], 0.17, well[3] - well[2], 'metal');
  // The roof ends over the door. The library is open to the valley from here on.
  side(m, r, 'w', { sill: stockFloor, shelves: [0, 30], coat: { ...panel, tint: 0xc3a6a0, glow: 0.14, cell: 5 } });
  // The casing of the uppermost row, along the back of the west wall.
  // At the last upright there is a break in the rail facing the Ear.
  // The two places a pin has scuffed on the way to the dash.
  for (const [x, y, z, yaw] of [[-25.35, 43.28, 11.8, -0.12], [-35.65, 52, 6.26, 0]]) {
    const narrow = y === 52;
    looseCard(m, x, y, z, yaw, narrow ? 0.48 : 3.2, narrow ? 1.7 : 2.3, narrow ? 0.2 : 0.51);
  }
  // The ends of the sheets have been dragged down the fascia by pins.
  // From below one sees the torn edge before one can see the top.
  for (const [x, y, z] of [[-23.55, 43.28, 11.8], [-35.39, 52, 6.26]]) {
    const fray = (i: number): P => [x + 0.014, y - 0.28 - 0.065 * Math.cos(i * 2.3), z + i * 0.15];
    const edge = (i: number): P => [x + 0.014, y + 0.005, z + i * 0.15];
    for (let i = -5; i < 5; i++) {
      m.quad(edge(i), edge(i + 1), fray(i + 1), fray(i), { ...stockFloor, tint: 0xffe8b4, glow: 0.87, solid: false });
      if (i % 2) m.bar([x + 0.015, y - 0.15, z + i * 0.135], [x + 0.026, y - 0.15, z + i * 0.135], 0.056, deco({ tex: 'plain', tint: 0x724230 }), 7);
    }
  }
  const cap: Coat = { ...oak, tint: 0xb7886b, glow: 0.31 };
  casing(m, r, 'w', 51.52);
  m.box(-35.67, 51.52, 0, 0.56, 0.48, 38.8, cap);
  for (const [start, end] of [[-19.4, 4.6], [10.8, 19.4]]) {
    const count = Math.ceil((end - start) / 3);
    for (let i = 0; i <= count; i++) {
      const z = mix(start, end, i / count);
      m.box(-35.76, 52, z, 0.28, 1.26, 0.28, cap, 'bt');
      m.box(-35.76, 53.02, z, 0.32, 0.13, 0.32, deco(iron), 'bt');
    }
    for (const h of [52.38, 53.26]) m.box(-35.76, h, (start + end) / 2, 0.26, 0.15, end - start + 0.28, cap);
  }
  side(m, r, 'n', { sill: stockFloor, to: 32, piers: false, coat: { ...pages, tint: 0xd2d2dc, glow: 0.12, cell: 4 } });
  for (const s of ['s', 'e'] as const) side(m, r, s, { to: 2.8, piers: false, coat: pages });
  m.box(-29.5, 42.8, 13.8, 11.9, 0.48, 11.15, oak);
  // The outer faces of the library. Keep a dash on top of the stacks
  // within the room, even at the open ends of the rail.
  m.clip(35.85, 2.75, 0, 0.2, 49.25, 40);
  m.clip(0, 32, -19.84, 72, 20, 0.2);
  m.clip(0, 2.75, 19.84, 72, 49.25, 0.2);
  cliffs(m);
  gantry(m);
  // Where one comes in from the Ear, thirty-two metres up: a shelf with cards all round it, and the way on is over the top.
  deck(m, x0, 9.4, -24, z1, 32, { wall: 'w', top: { ...stockFloor, tint: 0xb7a99d, glow: 0.16, cell: 0.7 } });
  deck(m, -24, 14, -17, 16.7, 32, { top: { ...stockFloor, tint: 0xc4b8a8, glow: 0.22 } });
  r.mark('spawn.ca-1', -34.1, 32.04, 15.3, 1.84);
  inspection(m, cards.canyon.rows);
  wear(m, -29.6, 32, 15.3, Math.PI / 2, 10.8, 1.34, 0xb7a99d);
  looseCard(m, -32.4, 32, 12.12, -0.13, 3.7, 2.42);
  looseCard(m, -26.8, 32, 16.29, 0.28, 2.2, 1.43);
  looseCard(m, -20.3, 41, 11.84, -0.12, 4.2, 2.52);
  wear(m, 5.2, 0, 6.9, Math.PI / 2, 30, 1.6, 0xb7b2ae);
  looseCard(m, 16.8, 0, 5.86, -0.34, 4.8, 2.36);
  looseCard(m, -8.6, 0, 8.22, 0.22, 3.84, 2.55);
  m.lamp(-30.8, 34.1, 10.26, WHITE, 9, 4.5);
  m.lamp(-18.2, 36.2, 15.4, WHITE, 13, 5.2);
  m.lamp(-25.2, 34.7, 15.4, WHITE, 8, 2.1);
  k.nook(m, r, -26.5, 32, 10.6, 'returns', { yaw: 0.3, s: 1.4 });
  // Unbound end of the pack. A few sheets have slipped past the strap.
  k.stack(m, -30.8, 32, 18.35, 4.7, 2.42, 1.65, { yaw: PI, n: 7, lean: -0.12, tint: 0xfffcf4, slip: 0.13 });
  for (const [i, x] of [-32.13, -29.4].entries()) {
    const band = { tex: 'felt', tint: i ? 0x547576 : 0x735962, glow: 0.28, solid: false, cell: 1 } as const;
    m.box(x, 32, 18.22, 0.32, 2.45, 2.14, band, 'b');
    m.box(x, 33.35, 17.13, 0.42, 0.28, 0.075, deco({ tex: 'brass', tint: 0xffdf93, glow: 0.56 }), 's');
  }
  m.at(-30.6, 34.46, 17.62, -0.17, () => {
    for (let i = 0; i < 4; i++) {
      const point = (j: number, s: number): P => [s * 0.79, 0.02 - 0.039 * Math.max(0, j - 1) ** 2 * (1 + s * 0.31), 0.52 - 0.42 * j];
      m.quad(point(i, -1), point(i, 1), point(i + 1, 1), point(i + 1, -1), { ...paper, double: true, glow: 0.53, solid: false });
    }
  });
  k.stack(m, -26.24, 32, 17.95, 2.2, 1.1, 1.2, { yaw: -0.32, n: 3 });
  scraps(m, -29.4, 32, 16.9, 0.31, 8);
  // The two bound spines take the wall jumps. Lacing sits outside the
  // boards, clear of their faces. Day comes through the end leaves.
  const sheet = (ax: number, az: number, bx: number, bz: number, holes = false) => {
    const w = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(-(bz - az), bx - ax);
    if (holes) return hung(m, (ax + bx) / 2, TOP - 0.04, (az + bz) / 2, w, 8.96, yaw, { holes });
    m.at((ax + bx) / 2, 32, (az + bz) / 2, yaw, () => {
      m.box(0, 0, 0, w, 8.96, 0.3, { tex: 'rag', tint: 0xf8f6f1, glow: 0.29, solid: 'wood', cell: 1.1 }, 'b', pages);
      for (const s of [-1, 1]) {
        m.box(s * (w * 0.5 - 0.25), 0, 0, 0.22, 8.96, 0.33, deco(pages), 'tb');
        for (const y of [0.24, 3.4, 7.7]) m.box(0, y, s * 0.155, w - 0.78, 0.94, 0.016, deco({ ...paper, glow: 0.28 }), 'btew');
      }
    });
  };
  sheet(x0, 9.4, -24, 9.4, true);
  // The tie ends on the two uprights, leaving the laced faces clear.
  for (const z of [13.87, 16.83]) {
    m.box(-24.09, 32, z, 0.18, 8.97, 0.37, deco({ tex: 'felt', tint: 0x228a80, glow: 0.43 }), 'b');
    for (const y of [32.22, 34.6, 38.5, 40.72]) m.box(-24.1, y, z, 0.21, 0.12, 0.41, deco({ tex: 'brass', tint: 0xffdb9a, glow: 0.46 }));
  }
  sheet(-23.9, 9.6, -23.9, 13.6);
  sheet(-24, 13.9, -17, 13.9);
  sheet(-17, 13.9, -17, 16.8, true);
  sheet(-24, 16.8, -17, 16.8);
  sheet(-23.9, 17, -23.9, z1);
  c.lamp(m, r, -30, 42.9, 15, { kind: 'hang', drop: 6, color: LAMP, reach: 12, power: 1.4 });
  laced(m, -20.5, 32, 13.9 + 0.16, 8.94, { yaw: 0 });
  laced(m, -20.5, 32, 16.8 - 0.16, 8.94, { yaw: PI });
  r.mark('ring', -20.5, 45.6, 15.3);
  // Across the top one can walk: from that corner out along the rail to the hoist.
  deck(m, -24.2, 9.95, -16.6, 13.7, TOP, { rail: '-', top: { ...stockFloor, tint: 0xc1b9b4, glow: 0.17 } });
  r.mark('hoist', 33.2, 0, 6.2);
  c.lamp(m, r, 30.4, 47, 6.2, { kind: 'hang', drop: 3, color: WHITE, power: 2.6, reach: 14, size: 1.7 });
  m.lamp(-15, 46, 9, WHITE, 18, 1.65);
  scraps(m, -23, 41, 10.8, -0.18, 5);
  scraps(m, -18, 41, 12.9, 0.84, 3);
  for (const x of [-12, 4, 19]) {
    c.lamp(m, r, x, 41, 9.86, { kind: 'post', h: 2.15, yaw: 0.15, color: WHITE, reach: 6, power: 1 });
    spill(m, x - 1.25, 41, 9.64, 1.12, 1.22, PI - 0.44, { power: 0.62 });
  }
  // What the knife has pushed through under the closed back door.
  for (const [x, length, turn] of [[-32.3, 1.62, 0.22], [-33.1, 1.1, -0.28], [-32.84, 1.91, -0.08]]) {
    m.at(x, 26.026 + 0.012 * turn, -19.39, turn, () => {
      const strip = { tex: 'rag', double: true, solid: false, glow: 0.53, tint: 0xffe0a7 } as const;
      m.box(0, 0, length / 2, 0.23, 0.01, length, deco({ ...strip, double: false }), 'b');
      const tip = (j: number, u: number): P => [u, 0.01 + 0.16 * (1 - Math.cos(j * 0.52)), length + 0.16 * Math.sin(j * 0.52)];
      for (let j = 0; j < 9; j++) m.quad(tip(j, -0.115), tip(j, 0.115), tip(j + 1, 0.115), tip(j + 1, -0.115), strip);
    });
  }
  // The yard's back door, and a ladder down from it.
  deck(m, x0, z0, -28, -14.4, 26, { wall: 'n', rail: 'e', top: { ...stockFloor, tint: 0xc1b9b4, glow: 0.17 } });
  deck(m, x0, -14.4, -31.5, -9, 13, { wall: 'w', top: { ...stockFloor, tint: 0xc1b9b4, glow: 0.17 } });
  k.ladder(m, -33.4, 13, -13.2, 13.6, { yaw: 0, lean: 0.9 });
  k.ladder(m, -30.6, 0, -10.2, 13.6, { yaw: PI / 2, lean: 0.9 });
  burst(m);
  // One card short of all the others, with nothing leading to it.
  m.box(30, 0, -15, 6, 31, 1.6, { ...pages, tint: 0xffe3ca }, 'b', paper);
  m.lamp(30, 34.6, -14.1, WHITE, 11, 2.4);
  r.mark('item:ca-lint-1', -27, 32.08, 13.2);
  // The two brass stops the operator brought into line with the latch.
  for (const s of [-1, 1]) m.bar([27.3, 31, -15.2 + s * 0.46], [27.3, 31.49, -15.2 + s * 0.46], 0.056, deco({ tex: 'iron', tint: 0xffc944, glow: 0.76 }), 6);
  m.lamp(-32.7, 28, -18.7, 0xffc558, 6, 3);
  // The sun, in dots, as it comes between them.
  for (const x of [-6, 2, 10, 18]) spill(m, x + 1.6, 0, 12.4 - ((x + 6) % 3), 3.6, 11, PI - 0.5, { power: 0.8 });
  spill(m, 30, 0, 3, 3.4, 7, PI - 0.5, { power: 0.8 });
  board(m, r, cards.canyon, -34.6, 5, 2, PI / 2, 6);
  // Lamps along the way through, so that the great cards are seen from the door.
  for (const [x, z, yaw] of [[-26.4, -13.6, 0.6], [-22.4, -1.6, 2], [-6, 5.4, -1.8], [6, -3, 0.4], [18.6, 4.6, -2]]) c.lamp(m, r, x, 0, z, { kind: 'post', h: 3.4, yaw, color: LAMP, reach: 14, power: 1.7, size: 1.3 });
  // A packet has slid off the west shelf. Its leaves have spread out
  // towards the first gate. Pass on either side, or bound across the fold.
  for (const [x, z, w, h, yaw] of [[-32.7, -1.7, 2.6, 3.6, 0.18], [-29.7, -3.2, 4.6, 2.15, 0.56], [-27.4, -4.1, 3.8, 1.1, 0.38], [-25.4, -5, 3.2, 0.51, 0.17], [-33.9, -15.7, 1.4, 0.66, -0.14]]) {
    k.stack(m, x, -h * 0.022, z, w, h, 2.08, { yaw, n: 4, lean: 0.26, slip: 0.48, tint: 0xffebca });
    scraps(m, x - 1, 0, z + 1.6, yaw, 6);
  }
  // And one to get up on the low sheaf by.
  k.stack(m, -0.2, 0, 10.9, 2.6, 1.3, 1.7, { yaw: 0.14, n: 4, slip: 0.3, tint: 0xffebca });
  // Under that landing the wall is packets too, some pushed further in than others, each with its two tapes.
  const pick = chance(m, -30, 12, -19, 7), way = r.doors['ca-2'],
    door = { x0: way.at[0] - way.wide / 2 - 0.7, x1: way.at[0] + way.wide / 2 + 0.7, y0: -1, y1: way.at[1] + way.high + 1.6 };
  for (let y = 0.02, j = 0; y < 23.4; j++) {
    const h = 3 + pick() * 1.7;
    for (let x = x0 + 0.05; x < -25.6; ) {
      const wide = 2.5 + pick() * 2.1, out = 0.22 + 0.72 * pick() + (j < 3 ? 0.16 * (3 - j) : 0);
      const coat: Coat = { ...pages, tint: shade(0xd8d3dc, 0.78 + pick() * 0.36), glow: 0.13 + 0.05 * pick(), foot: 0.3, cell: 3.4 };
      around(x, x + wide, y, y + h, [door], (a, b, lo, hi) => {
        if (b - a < 0.4 || hi - lo < 0.4) return;
        m.box((a + b) / 2, lo, z0 + out / 2, b - a - 0.09, hi - lo - 0.12, out, coat, 'n');
        if (b - a > 1.2) for (const q of [0.24, 0.76]) m.box(a + (b - a) * q, lo - 0.012, z0 + out / 2 + 0.03, 0.16, hi - lo - 0.09, out + 0.02, { tex: 'felt', tint: 0x6d5a66, glow: 0.12, solid: false }, 'nb');
      });
      x += wide;
    }
    y += h;
  }
  // Light the threshold under the Yard landing, well clear of its ladders.
  m.box(-31.7, 5.24, -18.5, 0.18, 0.16, 1.66, oak);
  c.lamp(m, r, -31.7, 5.3, -17.82, { kind: 'hang', drop: 0.95, reach: 13, power: 3.8, size: 1.8, color: WHITE });
  for (const s of [-1, 1]) {
    const x = -31.7 + s * 1.87;
    m.box(x, 0, -19.13, 0.28, 5.3, 0.44, oak, 'bn');
    m.box(x, 2.24, -18.89, 0.35, 2.98, 0.07, { tex: 'felt', tint: 0x00998e, glow: 0.4, solid: false }, 'n');
    beam(m, [x, 3.75, -19], [-31.7 + s * 0.6, 5.18, -19], 0.18, 0.18, oak);
  }
  m.box(-31.7, 5.16, -19, 4.74, 0.28, 0.65, oak);
  m.lamp(-27, 5.4, -3.8, 0xffe1b7, 13, 2.8);
  spill(m, -29.3, 0, -8.8, 2.8, 5.6, PI + 0.37, { power: 0.63 });
  // Draughts through the open leaves carry the offcuts to the shelves.
  for (const [x, z, a, n] of [[-34, -13, -1.3, 14], [-32, -5, 0.6, 13], [-26, -7, -0.47, 9], [-19, 5, 0.32, 12], [-11, 8, 0.2, 9], [2, 4, -0.41, 14], [12, -1, -0.7, 16], [20, 5, -0.32, 14]]) scraps(m, x, 0, z, a, n);
  k.nook(m, r, -34, 0, -6.2, 'returns', { yaw: 1.2 });
  k.nook(m, r, -29.2, 26, -16.6, 'returns', { yaw: 0.5 });
  r.mark('fire', -34.4, 26, -17.9);
  k.nook(m, r, -25.4, 0, 8, 'returns', { yaw: 2.9 });
  // One of the great cards that came down, and stands there with its back up: a gate to walk under. The carpet of the Index comes out to it, so from
  // anywhere among the leaves there is something ahead, and from there a line to the door.
  bowed(m, -25.2, 5, PI / 2 + 0.14, { span: 9.4, high: 5.3, deep: 5.4, card: { ...paper, tint: 0xffe9cc, glow: 0.4, cell: 3 }, lining: { tex: 'felt', tint: 0x1fb9a3, glow: 0.5 } });
  runner(m, [[-11, 0.012, 6.6], [-17.6, 0.012, 6.1], [-24.4, 0.012, 5.6], [-27.8, 0.012, 2.6], [-24.2, 0.012, -1.4], [-23.6, 0.012, -6.4], [-27.4, 0.012, -9.3], [-31.2, 0.012, -13], [-31.7, 0.012, -19.3]], 1.5, { tex: 'felt', tint: 0x1fb9a3, glow: 0.36 }, { tex: 'rag', tint: 0xffe2b6, glow: 0.4 });
  m.lamp(-25.6, 3.4, 5, 0xffd9a0, 11, 2.6);
  for (const [x, z, long, yaw] of [[-21.4, 7, 5.4, -1.8], [-28.6, -9.4, 4.8, PI + 0.6]]) spill(m, x, 0.012, z, 2.6, long, yaw, { power: 0.78 });
  k.nook(m, r, 22, 0, -12, 'returns');
  r.mark('snip', 2, 42.3, 9.33, -1.4);
  r.mark('over', 8, 43, 6);
  r.mark('perch', 5.8, 40.24, 9);
  r.mark('perch', 29, 46.8, 6.2);
  r.mark('nibbles', 12, 0.03, 8, -1.67);
  r.mark('under', 9, 0.03, 5.1);
  r.mark('shelter', 4, 0.03, 4.4);
  for (const [x, z] of [[-30, -4], [-10, 8], [8, 6], [27, 7]]) r.mark('den', x, 0, z);
  for (const [x, z] of [[-24, -8], [-8, 2], [8, -2], [18, 8]]) r.mark('haunt', x, 0, z);
  for (const y of [8.8, 23]) c.lamp(m, r, -35, y, -6, { kind: 'wall', yaw: PI / 2, reach: 15, power: 2.2, color: LAMP });
  for (const x of [-6, 13]) m.lamp(x + 5, 6, 7, WHITE, 16, 2.1);
  c.lamp(m, r, -32, 25.6, -15.6, { kind: 'hang', drop: 5.5, color: LAMP, reach: 15 });
  c.lamp(m, r, -34.86, 28.2, -16, { kind: 'wall', yaw: PI / 2, reach: 11, color: LAMP });
  spill(m, -27, 0, -3, 2.35, 7.8, PI - 0.46, { power: 0.63 });
  m.zone('shelter', -25.6, 0, 3.4, 5, 3, 7);
};

/* ---------- The Waste Chute ---------- */

/** Discarded cards go back up the wall, laced at either end. The weight
 * pulls the lower roller tight. Only the middle of a leaf can buckle. */
function takeUp(m: Mason, at: number, bottom: number, count: number) {
  const step = 3.8, height = count * step;
  const edge = deco({ ...oak, cell: 99, tint: 0x523530 }),
    pin = deco({ ...iron, cell: 99, tint: 0xffbd78, glow: 0.45 });
  m.at(at, bottom, 0, 0, () => {
    for (const y of [0, height]) {
      m.bar([-3.4, y, 0.6], [3.4, y, 0.6], 0.54, edge, 16);
      for (const s of [-1, 1]) {
        m.box(s * 3.33, y - 0.64, 0.42, 0.46, 1.28, 0.9, edge, 'n');
        m.bar([s * 3.33, y, 0.85], [s * 3.33, y, 1.03], 0.32, pin, 10);
      }
    }
    for (let i = 0; i < count; i++) {
      const y = i * step, bow = 0.24 * Math.sin(2.36 * i);
      const page = deco({ tex: 'punched', tint: [0xb69c86, 0xd4bda1, 0x9c9190][i % 3], glow: 0.35 });
      for (const s of [-1, 1]) {
        const l = Math.min(s * 2.94, 0), h = l + 2.94;
        const leaf = (x: number, dy: number): P => [x, y + dy, x ? 1.14 : 1.14 + bow];
        m.quad(leaf(l, 0.1), leaf(h, 0.1), leaf(h, 3.7), leaf(l, 3.7), page);
        m.box(s * 2.94, y + 0.1, 1.09, 0.12, 3.6, 0.2, edge);
        for (const dy of [0.08, 3.72]) beam(m, leaf(l, dy), leaf(h, dy), 0.11, 0.14, edge);
        for (const x of [1.96, 2.42]) m.bar([s * x, y - 0.24, 1.23], [s * x, y + 0.24, 1.23], 0.07, pin, 5);
      }
    }
  });
}

const head: Shapes['chute'] = (m, r) => {
  const x0 = -r.w / 2 + 0.6, cx = 1.5, cz = 0;
  const tin: Coat = { tex: 'iron', tint: 0xdceaff, glow: 0.74, solid: 'glass', cell: 3 },
    seam = deco({ tex: 'brass', tint: 0xffbe63, glow: 0.82, cell: 99 }),
    shell = { ...rock, cell: 6, tint: 0x737999, glow: 0.21 };
  // The board on the outside of the bend runs straight on to the Racks.
  for (const [a, b, z0, z1] of [[-16, 16, -12, 0], [-16, -11, 0, 12], [-2, 16, 0, 12], [-11, -2, 9.5, 12]]) {
    m.box((a + b) / 2, -0.7, (z0 + z1) / 2, b - a, 0.7, z1 - z0, shell);
  }
  for (const x of [-11, -2]) m.bar([x, 0.03, 0], [x, 0.03, 9.5], 0.08, seam, 6);
  m.box(-5.4, 0.016, 10.32, 19.8, 0.022, 1.28, deco({ tex: 'felt', tint: 0x168778, glow: 0.72 }), 'b');
  side(m, r, 'w', { coat: shell, piers: false, wins: [{ at: 5, y: 62, w: 5, h: 8 }] });
  // The delivery flap is hinged over the side path down to the Racks.
  m.bar([-15.2, 6, 6.7], [-15.2, 6, 11.85], 0.2, seam, 8);
  for (const s of [7.3, 11.1]) m.bar([-15.2, 8.5, s], [-12.2, 5.5, s], 0.05, seam, 5);
  m.quad([-15.2, 6, 7], [-12.1, 5.5, 7], [-12.1, 5.5, 11.45], [-15.2, 6, 11.45], { ...oak, tint: 0xab3822, glow: 0.7, double: true });
  m.lamp(-13.8, 3.2, 9, LAMP, 9, 5);
  side(m, r, 'n', { coat: shell, piers: false });
  side(m, r, 'e', { coat: shell, piers: false, wins: [-5, 3, -5].map((at, i) => ({ at, y: 8 + i * 18, w: 6, h: 12 })) });
  side(m, r, 's', { coat: shell, piers: false, wins: [
    { at: 6, y: 16, w: 6, h: 12, open: true }, { at: -6, y: 34, w: 6, h: 12, open: true },
    { at: 6.6, y: 31, w: 8.4, h: 25, open: true },
  ] });
  onWall(m, r, 's', () => {
    takeUp(m, -0.2, 9, 13);
    // A louvred sill hides the underside of the neighbouring gallery.
    for (const y of [31, 43.5]) {
      m.box(-6.6, y, 0.24, 8.95, 0.38, 0.54, deco(oak));
      beam(m, [-10.78, y + 12.5, 0.18], [-2.45, y + 0.22, 0.18], 0.32, 0.29, deco(oak));
    }
    for (const x of [-10.62, -7.76, -5.04, -2.56]) m.box(x, 30.8, -0.12, 0.29, 25.4, 0.38, deco(iron));
    for (let j = 0; j < 15; j++) {
      const y = 31 + j * 1.58;
      m.box(-6.6, y + 0.23, -0.37, 8.46, 0.12, 0.5, deco(oak), 'ew');
      if (j < 7) m.box(-6.6, y + 0.35, -0.51, 8.46, 1.48, 0.09, deco({ tex: 'punched', tint: 0xf8dfb5, glow: 0.72 }), 'newtb');
    }
  });
  onWall(m, r, 'w', () => takeUp(m, 6.5, 5, 12));
  onWall(m, r, 'e', () => takeUp(m, 6.97, 39, 7));
  m.lamp(7, 39, 10, 0xffedbc, 19, 5.8);
  r.halo(8, 37, 10.8, 0xffdd93, 10, 0.35);
  // A card with the holes still in, across each of the lights in the east.
  for (const [z, y] of [[-5, 8], [3, 26], [-5, 44]]) {
    m.box(15.94, y, z, 0.04, 12, 6, deco({ tex: 'punched', glow: 0.95, tint: 0xffebbb }), 'ensbt');
  }
  r.ceiling(oak);
  r.mist(0, 0, 0, 34, 93, 26, 0x9185aa, 0.008);
  r.mark('spawn.ca-17', -13.5, 56.02, -4.7, PI / 2);
  r.mark('spawn.ca-chute', -12.7, 0.02, 9.3, 2.14);
  // The shaft is built in lifts. The crossed stays and the passing
  // joints give a measure of speed on the blind half of each turn.
  const frame = { ...oak, tint: 0xb39a9a, glow: 0.38, cell: 7 };
  for (const x of [-13.6, -3, 7, 14.1]) m.box(x, 0, -11.09, 0.58, 72, 0.6, frame, 'bn');
  for (let i = 0; i < 7; i++) {
    const y = i * 10 + 3.6;
    m.box(0, y, -10.66, 30.7, 0.66, 0.29, frame, 'ew');
    for (const x of [-13.6, -3]) {
      beam(m, [x, y + 0.52, -10.94], [x + 10, y + 10, -10.94], 0.27, 0.19, deco(frame));
      beam(m, [x, y + 10, -10.71], [x + 10, y + 0.52, -10.71], 0.27, 0.19, deco(frame));
    }
    const z = i < 4 && i % 2 ? 8.86 : -8.55;
    m.box(14.87, y, z, 1.15, 0.44, 1.38, frame, 'e');
    m.box(14.65, y + 0.44, z, 0.6, 1.48, 0.65, deco({ tex: 'plain', tint: WHITE, glow: 0.97 }), 'b');
    m.box(14.65, y + 1.92, z, 0.88, 0.17, 0.92, seam);
    r.halo(14.26, y + 1.15, z, LAMP, 3, 0.46);
  }
  // A single length of green from the seam to the rolled lip.
  deck(m, x0, -9, -9, -0.4, 56, { wall: 'w', rail: 'n' });
  const band: Coat = { tex: 'felt', tint: 0x168778, glow: 0.62, solid: false };
  m.box(-12.2, 56.016, -4.7, 6.4, 0.022, 1.36, band, 'b');
  for (const x of [-10.1, -9.7, -9.3]) m.box(x, 56.04, -4.7, 0.11, 0.014, 1.32, seam, 'b');
  for (const s of [-1, 1]) m.bar([cx + s * 0.32, -0.04, cz], [cx + s * 0.32, 91.45, cz], 0.29, deco(iron), 8);
  m.clip(cx, 0, cz, 1.16, 91.4, 0.56, 'metal');
  // A bucket on a rope, for whoever has to go back up and see to it.
  r.mark('hoist', -13.2, 0, 1.4);
  // The return rope passes behind the moving cage. Its lower wheel is
  // visible from the call lever even when the cage is at the very top.
  for (const z of [-0.2, 3]) m.bar([x0 + 0.3, 4.85, z], [x0 + 0.3, 62, z], 0.094, seam, 5);
  const onWheel = (i: number, radius: number): P => [-15.08, 4.85 + radius * Math.sin(i * tau / 18), 1.4 + radius * Math.cos(i * tau / 18)];
  for (let i = 0; i < 18; i++) {
    m.bar(onWheel(i, 1.6), onWheel(i + 1, 1.6), 0.14, seam, 5);
    if (i % 3 === 0) m.bar(onWheel(i, 0), onWheel(i, 1.6), 0.11, deco(tin), 5);
  }
  m.bar([-15.45, 4.85, 1.4], [-14.76, 4.85, 1.4], 0.43, seam, 10);
  m.bar([-14.76, 4.85, 1.4], [-14.67, 4.85, 1.4], 0.24, deco({ tex: 'plain', tint: WHITE, glow: 1 }), 8);
  r.halo(-14.62, 4.85, 1.4, LAMP, 2.2, 0.6);
  m.lamp(-13.12, 4.8, 1.4, LAMP, 10, 3.7);
  // A brass mouth to the pit. The green binding turns up to the call handle.
  for (const x of [-11, -2]) {
    const s = x === -11 ? -1 : 1;
    m.box(x + 0.22 * s, -0.9, 4.75, 0.61, 0.91, 9.55, deco({ ...iron, tint: 0x836b62 }), 'ns');
    for (let j = 0; j < 9; j++) m.box(x + 0.24 * s, 0.013, j + 0.75, 0.27, 0.012, 0.45, seam);
  }
  m.box(-11.98, 0.01, 6.26, 1.04, 0.014, 6.82, band, 'b');
  for (const x of [-12.54, -11.42]) m.box(x, 0.01, 6.26, 0.08, 0.016, 6.82, seam, 'b');
  m.box(-12.83, 0.01, 1.6, 3.42, 0.018, 3.08, deco(oak), 'b');
  c.lamp(m, r, -15.3, 2.5, 3.9, { kind: 'wall', yaw: PI / 2, color: LAMP, reach: 7, power: 2.6 });
  m.box(-13.4, 62, 1.4, 3.6, 0.5, 0.6, { ...oak, solid: false });
  // Twelve saddles tie the spiral to the king post.
  for (let i = 1; i <= 12; i++) {
    const q = upper.getPointAt(i * 0.031), y = q.y - 28.46;
    beam(m, [cx, y, cz], [q.x - 76, y, q.z + 124], 0.32, 0.3, deco(iron));
    m.bar([cx, y - 0.32, cz], [cx, y + 0.32, cz], 0.83, seam, 10);
    m.bar([q.x - 76, y, q.z + 124], [q.x - 76, y + 0.32, q.z + 124], 0.1, deco(iron), 6);
    // Lamps on the inner rim go by one after the other.
    const v = upper.getTangentAt(i * 0.031).setY(0).normalize();
    const x = q.x - 76 - v.z * 1.97, z = q.z + 124 + v.x * 1.97;
    beam(m, [q.x - 76, y, q.z + 124], [x, y, z], 0.19, 0.16, deco(iron));
    m.lathe(x, y, z, [[0, 0.09], [1.05, 0.09], [1.14, 0.26]], 8, seam);
    m.lathe(x, y + 1.14, z, [[0, 0.19], [0.48, 0.15]], 8, deco({ tex: 'plain', tint: WHITE, glow: 1 }));
    m.lathe(x, y + 1.62, z, [[0, 0.25], [0.13, 0.08]], 8, seam);
    r.halo(x, y + 1.38, z, LAMP, 2, 0.64);
  }
  // Eleven generations of holes. Some have settled against the far walls.
  // The lighter ones follow the hero down to the dyers.
  const soft: Coat = { tex: 'rag', tint: 0xffe9d2, glow: 0.42, solid: 'cloth' },
    great = heap(m, 5, -3.2, 20.8, 16.4, 2.6, soft, { walls: 'ne', rough: 0.24, cell: 0.8 }),
    small = heap(m, 4.2, 6.45, 7.5, 5.7, 0.97, soft, { rough: 0.3, cell: 0.55 }),
    rnd = chance(m, 5, 0, -3.2, 61),
    lies = (x: number, z: number) => Math.max(0.012, x > -5.4 && z < 5 ? great(x, z) : 0, Math.abs(x - 4.2) < 3.75 && Math.abs(z - 6.45) < 2.85 ? small(x, z) : 0);
  const paper: P[] = [];
  for (let i = 0; i < 420; i++) {
    // Thick on the heaps, thin away from them, none in the way of the door and the cage.
    const far = rnd() ** 0.7, a = rnd() * tau,
      [x, z] = i % 4 ? [5 + Math.sin(a) * far * 14, -3.2 + Math.cos(a) * far * 11.5] : [4.2 + Math.sin(a) * far * 6.6, 6.45 + Math.cos(a) * far * 4.6],
      size = 0.07 + 0.12 * rnd() ** 2;
    if ((x < -1.9 && z > 1.8) || Math.abs(x) > 15.1 || Math.abs(z) > 11.1 || Math.hypot(x - cx, z - cz) < 1) continue;
    if (paper.some(([a, b, radius]) => (x - a) ** 2 + (z - b) ** 2 < (size + radius) ** 2)) continue;
    paper.push([x, z, size]);
    m.poly(Array.from({ length: 6 }, (_, j): P => {
      const [u, v] = [x + Math.sin((j / 6) * tau) * size, z + Math.cos((j / 6) * tau) * size];
      return [u, lies(u, v) + 0.02, v];
    }), deco({ tex: 'plain', tint: i % 5 ? WHITE : 0xf1c9a0, glow: 0.8 }));
  }
  m.zone('shelter', -11, 0, 8, 8, 5, 7);
  m.lamp(cx, 60, 0, WHITE, 24, 1.2);
  m.lamp(cx, 32, 0, WHITE, 22, 0.8);
  m.lamp(-6, 6, 6, WHITE, 16, 1.2);
  c.lamp(m, r, -13, 60.5, -3, { kind: 'hang', drop: 1.2, color: LAMP, reach: 10, power: 1.3 });
};

const chute: Shapes['chute'] = (m, r) => {
  r.outlook();
  r.daylight();
  chamber(m, r, [-33, 108, -4], [32, 92, 24], head);
  for (const line of [upper, elbow]) tray(m, r, line);
  const brick: Coat = { ...rock, cell: 8, tint: 0x665b76, glow: 0.3 };
  for (const s of ['n', 'e', 's', 'w'] as const) r.wall(s, brick, { to: 108 });
  r.floor(brick);
  m.box(16, 108, 0, 66, 0.6, 32, brick);
  m.box(-33, 108, 12, 32, 0.6, 8, brick);
  r.mist(0, 0, 0, 98, 108, 32, 0x583b56, 0.011);
  // The ironwork under the tray. A return belt goes up behind the bars.
  m.at(-109, 80, 120, 0, () => {
    for (const x of [62, 76, 90, 104, 118, 132, 146, 156]) {
      for (const z of [-134, -106]) {
        m.box(x, -80, z, 0.7, 108, 0.72, deco(oak), 'tb');
        for (let y = -78; y < 27; y += 14) {
          m.box(x, y, z, 1, 0.64, 1, deco(iron));
          if (x < 146) beam(m, [x, y, z], [x + 14, y + 14, z], 0.36, 0.32, deco(oak));
        }
      }
    }
    for (let i = 1; i <= 10; i++) {
      const q = upper.getPointAt(i / 11);
      m.lamp(q.x, q.y + 3.8, q.z, i < 5 ? 0xc9eaff : 0xffab67, 18, 2.4);
      if (q.y < 24) {
        // A saddle under each bend, hung from the floor above.
        const v = upper.getTangentAt(i / 11).setY(0).normalize();
        const pin = (s: number, y: number): P => [q.x + s * v.z, y, q.z - s * v.x];
        beam(m, pin(-2.5, q.y - 0.54), pin(2.5, q.y - 0.54), 0.22, 0.3, deco(oak));
        for (const s of [-2.4, 2.4]) m.bar(pin(s, q.y - 0.54), pin(s, 28), 0.075, deco(iron), 6);
      }
    }
    // The return flight of the belt fills the southern grille.
    for (const x of [64, 86]) m.box(x, -40, -107, 0.7, 58, 0.7, deco(oak));
    for (const y of [-39, 17]) m.box(75, y, -107, 22, 0.6, 0.64, deco(oak));
    for (let x = 65; x < 86; x += 1.4) m.bar([x, -39, -107], [x, 17, -107], 0.1, deco(iron), 6);
    m.box(75, -38, -105.2, 17, 54, 0.58, deco({ ...oak, tint: 0xb44819, glow: 0.6 }));
    for (const y of [-38, 16]) m.bar([64, y, -105.2], [86, y, -105.2], 1.24, deco(iron), 14);
    m.lamp(76, -13, -109, 0xffbb55, 22, 4);
    // A slit in the casing casts a bar of afternoon light across the tin.
    for (let x = 88; x <= 101; x += 2.6) {
      m.box(x, -39, -135.24, 2.43, 2.8, 0.12, deco({ tex: 'punched', tint: 0xffdb94, glow: 1.7 }), 'newtb');
      r.halo(x, -37.6, -134.8, 0xffbf73, 5, 0.45);
    }
    m.lamp(94, -39, -122, 0xffc579, 11, 9);
    // One flat wheel below the through line. A raised return rail here
    // would go straight through the descending tray.
    m.lathe(111, -80, -117, [[0, 4], [19.5, 4], [21, 7.5], [22.55, 10.8], [22.67, 10.8]], 32, deco(iron));
    m.bar([111, -57.4, -117], [111, -51, -117], 4.4, deco(iron), 24);
    for (const y of [-56.8, -51.45]) m.bar([111, y, -117], [111, y + 0.4, -117], 4.6, deco({ ...iron, tint: 0xffb650, glow: 0.72 }), 24);
    // A great toothed flange reaches over the tray. Leave the wheel's
    // outside lane open under it for a second turn while the works load.
    const gold = deco({ ...iron, tint: 0xffb451, glow: 0.85, cell: 99 });
    m.lathe(111, -57.2, -117, [[0, 6.35], [4.6, 6.35], [6.4, 4.35], [7.3, 4.35],
      [7.8, 10.65], [8.9, 10.65], [9.1, 4.35]], 48, deco(iron));
    for (const y of [-56.7, -53.1, -49.35]) {
      const radius = y > -50 ? 10.72 : 6.42;
      m.lathe(111, y, -117, [[0, radius], [0.3, radius]], 48, gold, false);
    }
    for (let i = 0; i < 32; i++) {
      const a = i * tau / 32;
      m.at(111, 0, -117, a, () => {
        m.box(0, -49.15, 10.96, 1.08, 1.1, 1.2, deco(oak));
        m.box(0, -56.25, 6.38, 0.6, 3.05, 0.3, i % 4 ? deco(oak) : gold);
      });
    }
    m.lamp(110, -54, -125, 0xffac53, 13, 4);
    for (let i = 0; i < 12; i++) {
      const v = sorter.getPointAt(i / 12);
      beam(m, [111, -57.27, -117], [v.x, -57.23, v.z], 0.52, 0.22, deco(oak));
    }
    // The descending end rests on trestles. See the next one through
    // the first, and the punched stock in the light beyond the last.
    const strut = deco({ ...oak, cell: 5, tint: 0x9e785c, glow: 0.36 });
    for (const t of [0.24, 0.43, 0.63, 0.87]) {
      const q = elbow.getPointAt(t), v = elbow.getTangentAt(t), h = q.y - 0.64;
      m.at(q.x, 0, q.z, Math.atan2(-v.z, v.x), () => {
        m.box(0, h - 0.6, 0, 0.54, 0.6, 7.4, strut);
        for (const s of [-1, 1]) {
          m.bar([0, h, s], [0, q.y - 0.12, s], 0.14, deco(iron), 6);
          m.box(0, -80, s * 3.2, 0.64, h + 79.52, 0.68, strut, 'tb');
          if (h > -76) beam(m, [0, h - 3, s * 3.2], [0, h - 0.45, s * 0.73], 0.38, 0.31, strut);
          m.bar([0, h - 1.2, s * 3.2], [0, h - 0.72, s * 3.2], 0.56, gold, 8);
        }
      });
    }
    const glow = deco({ tex: 'punched', tint: 0xffc481, glow: 1.25, cell: 6 });
    for (const z of [-129, -117]) {
      m.box(157.23, -78, z, 0.18, 28, 10.5, glow, 'ensbt');
      for (const y of [-78, -72, -65, -58, -50])
        m.box(156.8, y, z, 0.88, 0.77, 11.6, strut, 'e');
      for (const dz of [-5.4, -1.6, 1.6, 5.4])
        m.box(156.4, -80, z + dz, 0.55, 31, 0.46, strut, 'b');
    }
    // The bell mouth at the joint belongs to this side of the wall.
    m.arch(142, -80, -105.14, 10.6, 9.4, 7.4, 8.3, 1.2, strut, 12);
    for (const x of [137.84, 146.16]) {
      m.box(x, -80, -105.8, 0.86, 6.9, 0.4, deco(iron), 'b');
      for (const y of [-78.1, -74.8]) {
        m.box(x, y, -106.05, 0.98, 0.32, 0.36, gold);
        m.box(x, y + 0.32, -106.05, 0.56, 0.92, 0.32, glow);
        r.halo(x, y + 0.77, -106.27, 0xffb567, 3, 0.58);
      }
    }
    m.lamp(152, -70, -121, 0xffbc69, 24, 6);
    m.lamp(126, -52, -118, LAMP, 32, 3);
    m.lamp(141, -71, -113, 0xff7755, 17, 3);
  });
};

const way: Shapes = { ear, canyon, chute };
export default way;
