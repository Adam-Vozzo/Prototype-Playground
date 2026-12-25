/** The Cards, on the way: The Ear (from the Harness), Pasteboard Canyon, and the Waste Chute (out over the Creel). */
import type { Shapes } from '../../types';
import { laced } from '../../../player/holds';
import { at, board, drum, porch, c, deck, deco, glow, hung, iron, k, LAMP, lines, mix, oak, pages, panel, paper, parquet, rock, shade, shell, side, spill, tau, tube, arc, WHITE, beam, type Coat, type P } from './hall';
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

const ear: Shapes['ear'] = (m, r) => {
  // One sees the Canyon from in here, and what is outside that.
  r.outlook();
  shell(m, r, { piers: false });
  drum(m, 13.35, 0, 47.4, (_, y) => ({ ...(y > 20 ? paper : panel), tint: y > 20 ? 0xb8a488 : k.hue.black }), [porch(m, r, 'ca-lock', 13.35), porch(m, r, 'ca-1', 13.35, { half: 1.9 })]);
  const half = 2.1,
    // The way out runs under the outer turn.
    tunnel = (t: number) => t > 3.75 && t < 4.6;
  // The step inside the door: level, and wide enough to stop and wonder.
  for (let i = 0; i < 4; i++) arc(m, mix(-EAR.a0, 0.16, i / 4), mix(-EAR.a0, 0.16, (i + 1) / 4), 8.8, 13.35, 0.03, 8, pages, paper);
  const n = 58;
  for (let i = 0; i < n; i++) {
    const [p, q] = [mix(EAR.a0, EAR.a1, i / n), mix(EAR.a0, EAR.a1, (i + 1) / n)],
      t = (p + q) / 2,
      [R, y] = [EAR.R(t), EAR.y(t)],
      out = t < 3.3 ? 13.35 : R + half;
    if (y > 0.05) arc(m, -q, -p, Math.max(0.6, R - half), out, tunnel(t) ? y - 0.45 : 0.03, y, { ...pages, tint: shade(k.hue.edge, 0.82 + ((i * 7) % 5) * 0.05), foot: 0.15 }, paper);
  }
  // The wall between one turn and the next: card on edge, taller the further in, like the inside of a shell.
  const wall = 46;
  for (let i = 0; i < wall; i++) {
    const [p, q] = [mix(0.2, 8.9, i / wall), mix(0.2, 8.9, (i + 1) / wall)],
      inner = (t: number) => (t < 3.3 ? 8.7 : EAR.R(t) - half - 0.1),
      t = (p + q) / 2;
    if (inner(t) < 1.6) continue;
    const top = EAR.y(t) + 5.5 + 5 * Math.sin(t * 0.5) ** 2,
      open = t > 3.75 && t < 4.6,
      [u, v] = [at(-p, inner(p)), at(-q, inner(q))],
      coat: Coat = { ...paper, tint: shade(k.hue.card, 0.86 + (i % 3) * 0.07) },
      y0 = open ? EAR.y(t) - 0.4 : 0.06;
    beam(m, [u[0], (y0 + top) / 2, u[2]], [v[0], (y0 + top) / 2, v[2]], 0.16, top - y0, coat);
    if (i % 2 === 0) m.bar([u[0], y0, u[2]], [u[0], top + 0.3, u[2]], 0.09, deco(oak), 5);
  }
  // The horn itself: wide as the room at the roof, narrow as a hat over the heart of it.
  const horn: [number, number][] = [[7, 1.5], [9, 1.9], [13, 2.9], [18, 4.4], [24, 6.4], [31, 9], [38, 11.6], [47.3, 13.2]],
    sides = 18;
  for (let j = 1; j < horn.length; j++)
    for (let i = 0; i < sides; i++) {
      const [a, z] = [(i / sides) * tau, ((i + 1) / sides) * tau],
        [y0, r0] = horn[j - 1],
        [y1, r1] = horn[j],
        q = [at(a, r0, y0), at(z, r0, y0), at(z, r1, y1), at(a, r1, y1)] as [P, P, P, P];
      m.quad(...q, { tex: (i + j) % 3 ? 'punched' : 'punchhole', tint: shade(k.hue.card, 0.8 + (i % 2) * 0.1), solid: false, double: true, cell: 4 });
    }
  for (const [y, R] of [horn[0], horn[3], horn[5]]) tube(m, Array.from({ length: 19 }, (_, i) => at((i / 18) * tau, R + 0.05, y)), 0.13, deco({ tex: 'brass', tint: k.hue.brass }), { n: 5 });
  for (const [a, y, R] of [[0.8, 18, 4.5], [2.4, 18, 4.5], [4, 18, 4.5], [5.6, 18, 4.5], [0.2, 31, 9.1], [1.8, 31, 9.1], [3.4, 31, 9.1], [5, 31, 9.1]]) m.bar(at(a, R, y), at(a, 15.5, y + 9).map((v, i) => (i === 1 ? v : Math.max(-13.3, Math.min(13.3, v)))) as P, 0.09, deco(iron), 5);
  // Sound comes down it, and light with it.
  m.lamp(0, 40, 0, WHITE, 26, 1.3);
  m.lamp(0, 5.5, 0, WHITE, 11, 1.6);
  r.halo(0, 7.1, 0, WHITE, 3, 0.6, 0.02);
  r.mark('shaft', 0, 7, 0);
  // The heart: a small round floor with something on it that has been listening.
  k.reader(m, 0.4, 0, 0.6, 1.7, { yaw: 0.6, h: 1.15 });
  r.mark('heart', 0.4, 1.4, 0.6);
  m.zone('shelter', 0, 0, 0, 6, 4, 6);
  // Out: a slot between stacks, under the turn one came in by.
  const w = 1.9;
  for (const s of [-1, 1]) {
    const [x0, z0, x1, z1] = [3.2, -5.6 + s * w, 13.3, -8.7 + s * w];
    void z0;
    beam(m, [x0 + (s > 0 ? 3.4 : 0), 2.2, z1 + 0.6 * s], [x1, 2.2, z1 + 0.6 * s], 0.5, 4.4, { ...pages });
  }
  for (const [t, d] of [[0.2, 12], [1.9, 12.2], [3.3, 12], [5.2, 8.8], [6.6, 6], [8.2, 5.4]] as const) {
    const [x, , z] = at(-t, d);
    c.lamp(m, r, x, EAR.y(t) + 3.4, z, { kind: 'post', h: 0.01, color: LAMP, reach: 11, power: 1.1 });
  }
  c.lamp(m, r, 11.6, 3.6, -8.7, { kind: 'hang', drop: 0.5, color: WHITE, reach: 9, power: 1.3 });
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
export const LEAVES = { w: 17, h: 39, at: [[-14, -4], [2, -9], [16, -2]] as [x: number, z: number][] };

const canyon: Shapes['canyon'] = (m, r) => {
  const { w, h, d } = r,
    [x0, x1, z0, z1] = [-w / 2 + 0.6, w / 2 - 0.6, -d / 2 + 0.6, d / 2 - 0.6];
  r.outlook();
  r.daylight();
  // Floor, with a well in it: the Creel, straight down.
  const well = [21, 29, -9, 3];
  for (const [a, z, p, q] of [[x0, well[0], z0, z1], [well[1], x1, z0, z1], [well[0], well[1], z0, well[2]], [well[0], well[1], well[3], z1]]) m.quad([a, 0, q], [z, 0, q], [z, 0, p], [a, 0, p], parquet);
  for (const [p, q] of [[[well[0], well[2]], [well[1], well[2]]], [[well[1], well[3]], [well[0], well[3]]], [[well[0], well[3]], [well[0], well[2]]], [[well[1], well[2]], [well[1], well[3]]]]) {
    // Its sides, and a kerb to lean on.
    m.quad([p[0], 0, p[1]], [q[0], 0, q[1]], [q[0], 0.55, q[1]], [p[0], 0.55, p[1]], { ...oak, double: true });
    beam(m, [p[0], 0.5, p[1]], [q[0], 0.5, q[1]], 0.4, 0.2, oak);
  }
  for (let x = well[0] + 0.55; x < well[1] - 0.2; x += 0.55) m.box(x, 0.02, (well[2] + well[3]) / 2, 0.08, 0.1, well[3] - well[2], { ...iron, cell: 99 }, 'b');
  for (const z of [-6, -3, 0]) m.box((well[0] + well[1]) / 2, -0.06, z, well[1] - well[0], 0.16, 0.16, deco(iron));
  const tall = (at: number, y: number, hh: number, ww = 4.4) => ({ at, y, w: ww, h: hh });
  side(m, r, 'w', { shelves: [0, 30] });
  side(m, r, 'n', { wins: [tall(-6, 6, 14), tall(2, 6, 14), tall(10, 6, 14), tall(18, 6, 14), tall(26, 6, 14)] });
  side(m, r, 's', { wins: [-6, 2, 10, 18, 26].map((x) => tall(x, 2.4, 26)) });
  side(m, r, 'e', { wins: [tall(-10, 2, 30, 5), tall(-2, 2, 30, 5), tall(6, 2, 30, 5), tall(14, 2, 30, 5)] });
  r.ceiling({ ...k.wood, cell: 6 });
  // What they hang from: rails the length of the room, on beams across it.
  for (const z of [-15, 9]) m.box(-0.5, TOP - 0.7, z, w - 1.4, 0.7, 1.5, { ...oak, cell: 4 }, 'ew', parquet);
  for (const x of lines(r, 0, 2)) {
    m.box(x, TOP - 1.6, 0, 0.8, 0.9, d - 1.4, { ...oak, cell: 4 }, 'ns');
    for (const z of [-15, 9]) m.bar([x, TOP, z + 0.55], [x, h - 0.6, z + 0.55], 0.1, deco(iron), 5);
  }
  // The ones that don't move, against the walls and across the far end: so many that the ones that do are hard to tell.
  for (const [x, z, ww, hh, yaw] of [[-5, 13.6, 9, 38, PI / 2], [9, 13.4, 9, 36, PI / 2], [23, 12.8, 9, 38.6, PI / 2], [-22, -13, 9, 30, 0], [30.5, -7, 9, 30, PI / 2]] as const) hung(m, x, TOP - 0.2, z, ww, hh, yaw);
  for (const [x, z, ww, hh] of [[-24, 3, 7, 24], [8, -15.8, 7, 20], [22, -15.8, 7, 27]] as const) hung(m, x, TOP - 0.4, z, ww, hh, PI / 2, { holes: true });
  // Where one comes in from the Ear, thirty-two metres up: a shelf with cards all round it, and the way on is over the top.
  deck(m, x0, 9.4, -24, z1, 32, { wall: 'w' });
  deck(m, -24, 14, -17, 16.7, 32);
  const sheet = (ax: number, az: number, bx: number, bz: number, holes = false) => hung(m, (ax + bx) / 2, TOP - 0.03, (az + bz) / 2, Math.hypot(bx - ax, bz - az), TOP - 32.07, Math.atan2(-(bz - az), bx - ax), { holes });
  sheet(x0, 9.4, -24, 9.4, true);
  sheet(-23.9, 9.6, -23.9, 13.6);
  sheet(-24, 13.9, -17, 13.9);
  sheet(-17, 13.9, -17, 16.8, true);
  sheet(-24, 16.8, -17, 16.8);
  sheet(-23.9, 17, -23.9, z1);
  c.lamp(m, r, -30, 40, 15, { kind: 'hang', drop: 3, color: LAMP, reach: 12, power: 1.4 });
  laced(m, -20.5, 32, 13.9 + 0.1, 11, { yaw: 0 });
  laced(m, -20.5, 32, 16.8 - 0.1, 11, { yaw: PI });
  m.box(-20.5, 46.4, 13.4, 0.6, 0.5, 11, { ...oak, solid: false });
  r.mark('ring', -20.5, 45.6, 15.3);
  // Across the top one can walk: from that corner out along the rail to the hoist.
  deck(m, -24.2, 9.75, -16.6, 13.7, TOP, { rail: '' });
  r.mark('hoist', 33.2, 0, 6.2);
  m.box(33.2, TOP + 6, 6.2, 3, 0.6, 3, { ...oak, solid: false });
  // The yard's back door, and a ladder down from it.
  deck(m, x0, z0, -28, -14.4, 26, { wall: 'n', rail: 'e' });
  deck(m, x0, -14.4, -31.5, -9, 13, { wall: 'w' });
  k.ladder(m, -33.4, 13, -13.2, 13.6, { yaw: 0, lean: 0.9 });
  k.ladder(m, -30.6, 0, -10.2, 13.6, { yaw: PI / 2, lean: 0.9 });
  // One card short of all the others, with nothing leading to it.
  hung(m, 30, 31, -15, 6, 26, 0, { thick: 1.6 });
  r.mark('item:ca-lint-1', 30, 31, -15);
  // The sun, in dots, as it comes between them.
  for (const x of [-6, 2, 10, 18]) spill(m, x + 1.6, 0, 12.4 - ((x + 6) % 3), 3.6, 11, PI - 0.5, { power: 0.8 });
  spill(m, 30, 0, 3, 3.4, 7, PI - 0.5, { power: 0.8 });
  board(m, r, cards.canyon, -34.6, 5, 2, PI / 2, 6);
  // Lamps along the way through, so that the great cards are seen from the door.
  for (const [x, z, yaw] of [[-27, -14.6, 0.6], [-24.5, 1.5, 2], [-6, 5.4, -1.8], [6, -3, 0.4], [18.6, 4.6, -2]]) c.lamp(m, r, x, 0, z, { kind: 'post', h: 3.4, yaw, color: LAMP, reach: 14, power: 1.7, size: 1.3 });
  // Rock and scraps along the foot.
  k.nook(m, r, -26, 0, 14, 'returns');
  k.nook(m, r, 18, 0, -16, 'returns');
  k.stack(m, -8, 0, 17, 3, 2.2, 2, { yaw: 0.2 });
  k.stack(m, 33, 0, 16, 3.4, 1.6, 2.4, { yaw: 0.4 });
  for (const [x, z] of [[-30, -4], [-10, 8], [8, 6], [27, 7]]) r.mark('den', x, 0, z);
  for (const [x, z] of [[-24, -8], [-8, 2], [8, -2], [18, 8]]) r.mark('haunt', x, 0, z);
  for (const [x, y, z, reach] of [[-30, 9, -6, 16], [-30, 24, 0, 16]]) glow(m, r, x, y, z, reach, 1);
  // Shelter from the Beat: a long desk against the north wall, and a stack one can creep behind.
  m.box(-20, 2.6, -17.6, 9, 0.6, 3.4, oak, '', parquet);
  for (const x of [-24.2, -20, -15.8]) k.pilaster(m, x, 0, -16.6, 0.7, 2.6);
  m.zone('shelter', -20, 0, -17.6, 9, 2.6, 3.4);
};

/* ---------- The Waste Chute ---------- */

/** A slide going round and down: from the ledge at the door to the tray over the hole. */
export const SLIDE = { cx: 1.5, cz: 0, R: 8.4, wide: 3.2, turns: 2.55, a0: -PI / 2 - 0.55, top: 55.2, low: 2.4 };
export const slideAt = (t: number, off = 0): P => {
  const s = SLIDE,
    a = s.a0 + t * s.turns * tau,
    [x, , z] = at(a, s.R + off);
  return [x + s.cx, mix(s.top, s.low, t), z + s.cz];
};
const chute: Shapes['chute'] = (m, r) => {
  const { w, h, d } = r,
    [x0, x1, z0, z1] = [-w / 2 + 0.6, w / 2 - 0.6, -d / 2 + 0.6, d / 2 - 0.6],
    tin: Coat = { tex: 'iron', tint: 0xb4a894, solid: 'glass', cell: 3 };
  r.outlook();
  r.daylight();
  r.floor({ ...rock });
  side(m, r, 'w', { coat: rock, wins: [{ at: 5, y: 62, w: 5, h: 8 }] });
  side(m, r, 'n', { coat: rock });
  side(m, r, 'e', { wins: [{ at: -5, y: 8, w: 6, h: 12, open: false }, { at: 3, y: 26, w: 6, h: 12 }, { at: -5, y: 44, w: 6, h: 12 }] });
  side(m, r, 's', { wins: [{ at: 6, y: 16, w: 6, h: 12 }, { at: -6, y: 34, w: 6, h: 12 }] });
  r.ceiling(oak);
  // The ledge inside the door, and the lip of the slide.
  deck(m, x0, -9, -9.6, -0.4, 56, { wall: 'w', rail: 'n' });
  deck(m, -9.6, -9, -3.4, -5.4, 56, { rail: 'ne' });
  // A bucket on a rope, for whoever has to go back up and see to it.
  r.mark('hoist', -13.2, 0, 1.4);
  for (const z of [-0.2, 3]) m.bar([x0 + 0.3, 0, z], [x0 + 0.3, 62, z], 0.12, deco(iron), 5);
  m.box(-13.4, 62, 1.4, 3.6, 0.5, 0.6, { ...oak, solid: false });
  const n = 92,
    half = SLIDE.wide / 2;
  for (let i = 0; i < n; i++) {
    const [p, q] = [i / n, (i + 1) / n],
      [a, z] = [slideAt(p, -half), slideAt(q, -half)],
      [b1, y1] = [slideAt(p, half), slideAt(q, half)],
      up = (v: P, k: number): P => [v[0], v[1] + k, v[2]];
    // Dished, so that it keeps hold of whoever is in it.
    m.quad(up(b1, 0.35), up(y1, 0.35), z, a, tin);
    m.quad(up(y1, 1.15), up(b1, 1.15), up(b1, 0.35), up(y1, 0.35), { ...tin, double: true });
    m.quad(up(a, 0), up(z, 0), up(z, 0.8), up(a, 0.8), { ...tin, double: true });
    m.quad(up(a, -0.12), up(z, -0.12), up(y1, 0.2), up(b1, 0.2), deco({ ...oak, cell: 3 }));
    if (i % 9 === 4) {
      // Trestles: it is carried all the way down.
      for (const v of [slideAt(p, -half - 0.2), slideAt(p, half + 0.2)]) m.bar([v[0], v[1], v[2]], [v[0], Math.max(0, v[1] - 9.6), v[2]], 0.13, deco(oak), 5);
      beam(m, up(a, -0.3), up(b1, -0.1), 0.2, 0.3, deco(oak));
    }
  }
  // Its foot: a tray of white dots, knee deep, and the flap.
  const f = slideAt(1);
  m.box(f[0], 0, f[2], 0.1, 0.1, 0.1, deco(oak));
  for (let i = 0; i < 5; i++) c.bank(m, -8 + i * 4, 0.06 + i * 0.01, 6 - (i % 2) * 5, 9, 7, 1.12 + (i % 3) * 0.5, { tex: 'dotlight', tint: 0xfff4dc, solid: 'earth', cell: 3 } as Coat);
  m.zone('shelter', -11, 0, 8, 8, 5, 7);
  for (let i = 0; i <= 24; i++) r.mark('slide', ...slideAt(i / 24));
  m.lamp(SLIDE.cx, 60, 0, WHITE, 24, 1.2);
  m.lamp(SLIDE.cx, 32, 0, WHITE, 22, 0.8);
  m.lamp(-6, 6, 6, WHITE, 16, 1.2);
  c.lamp(m, r, -13, 60.5, -3, { kind: 'hang', drop: 1.2, color: LAMP, reach: 10, power: 1.3 });
  void h; void x1; void z0; void z1;
};

const way: Shapes = { ear, canyon, chute };
export default way;
