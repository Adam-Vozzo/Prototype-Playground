/** The Cards, where the machines are: the Press, the Hall of Holes, the Laced Stair and the Chain Drive. */
import type { Shapes } from '../../types';
import { around, b, beam, board, c, chance, climb, deck, deco, glow, hung, iron, k, LAMP, lip, oak, pages, panel, paper, parquet, rail, shade, shell, side, spill, tau, tube, WHITE, type Coat, type P } from './hall';
import { laced } from '../../../player/holds';
import { cards } from './pattern';

const PI = Math.PI;

/* ---------- The Press ---------- */

/** Six stamps across the floor: middle of each (z), size, how high they wait. `holes`: x of the holes in it, and half their width. */
export const STAMP = { x: 0.6, w: 23, d: 4.2, h: 1.5, up: 5.2, half: 1.3, z: [-17.4, -10.8, -4.2, 2.4, 9, 15.6], holes: [[], [6], [-7, 5], [0], [-8, 8], [-5.4, 7.4]] as number[][] };

const press: Shapes['press'] = (m, r) => {
  const { STAMP: s } = { STAMP },
    [x0, x1, z0, z1] = [-r.w / 2 + 0.6, r.w / 2 - 0.6, -r.d / 2 + 0.6, r.d / 2 - 0.6];
  shell(m, r, { east: { wins: [-14, -6, 2, 10].map((z) => ({ at: z, y: 9.4, w: 4.6, h: 6.6 })) }, west: { shelves: [0, 9] }, south: { shelves: [3, 12] } });
  // The bed of it: a plate under each stamp, sunk a finger and polished by what comes down on it, with a pale line where it is safe.
  for (const [i, z] of s.z.entries()) {
    m.box(s.x, 0, z, s.w, 0.05, s.d, { ...iron, tint: 0xa49880, cell: 3 }, 'b');
    for (const q of [-1, 1]) m.box(s.x, 0, z + q * (s.d / 2 + 0.16), s.w, 0.07, 0.16, lip, 'b');
    // The holes, drawn on the floor as they'll come down round you.
    for (const x of s.holes[i]) for (const [px, pz, w, d] of [[0, -1, 2, 0.14], [0, 1, 2, 0.14], [-1, 0, 0.14, 2], [1, 0, 0.14, 2]]) m.box(s.x + x + px * s.half, 0.05, z + pz * s.half, w > 1 ? s.half * 2 : w, 0.02, d > 1 ? s.half * 2 : d, lip, 'b');
    // What each one runs in: a frame from wall to wall, its feet the only thing you can walk round, and you can't.
    for (const [x, w] of [[(x0 + s.x - s.w / 2) / 2, s.x - s.w / 2 - x0], [(x1 + s.x + s.w / 2) / 2, x1 - s.x - s.w / 2]]) m.box(x, 0, z, w - 0.1, 10, s.d - 1.4, { ...iron, tint: 0x80766a }, 'b');
    m.box(s.x, 9.6, z, x1 - x0, 1.4, s.d - 1.2, { ...oak, tint: 0xa08c74 }, 'ew');
    for (const q of [-6, 6]) m.box(s.x + q, 11, z, 1.6, 1.2, 1.6, deco(iron), 'b');
    r.mark('stamp', s.x, 0.05, z);
  }
  board(m, r, cards.press, x1 - 0.3, 1.2, -21.6, -PI / 2, 6.6, { h: 4.4 });
  board(m, r, { ...cards.press, id: 'press2' }, -6, 1, z1 - 0.5, PI, 6.6, { h: 4.4 });
  // Up at the far end and back over the top.
  climb(m, [13.6, 0, 21.4], [-10.8, 14, 21.4], 3.2);
  deck(m, x0, -20.4, -10.8, z1, 14, { wall: 'w' });
  rail(m, [-10.9, 14, -20.4], [-10.9, 14, 19.7]);
  deck(m, x0, z0, 9, -20.4, 14, { wall: 'n', rail: '' });
  rail(m, [-10.8, 14, -20.5], [9, 14, -20.5]);
  rail(m, [8.9, 14, z0], [8.9, 14, -20.4]);
  r.mark('item:ca-notion-metro', s.x - 5.4, 0.05, 15.6);
  // Out of the way of the lot, for whoever is waiting: a step against the wall by the door.
  k.stack(m, -11, 0, -22.6, 4, 1.6, 3, {});
  k.nook(m, r, 11, 0, -23, 'returns');
  for (const [i, z] of [-7.5, -0.9, 5.7, 12.3].entries()) spill(m, 11.6 - (i % 2) * 3, 0.004, z + 0.7, 1.4, 9, -PI / 2, { wide: 1 });
  for (const [x, z] of [[-4, -21.6], [4, 19.4], [-8, 19]]) r.mark('den', x, 0, z);
  for (const z of [-14, -7.5, -0.9, 5.7, 12.3, 19]) r.mark('haunt', -2, 0, z);
  for (const [x, y, z] of [[0, 18, -22], [-13, 18, -8], [-13, 18, 10], [0, 18, 22]]) glow(m, r, x, y, z, 14, 1.1);
  for (const z of [-20.6, -7.5, 5.7, 18.6]) m.lamp(0, 3.4, z, WHITE, 13, 1);
  m.zone('shelter', x0 + 3, 0, z0 + 3, 9, 13, 5);
};

/* ---------- The Hall of Holes ---------- */

/** Squares of light, by letter (pattern.ts): the middle of the top of each. */
export const SQUARES: Record<string, P> = {
  a: [13.2, 5, -5.4], b: [9, 6.1, -8], c: [4.6, 7.2, -10], d: [0, 8.3, -11], e: [-4.6, 9.5, -11.2], f: [-9.2, 10.7, -10.8], g: [-13.4, 11.9, -9], h: [-16.8, 13.1, -6],
  i: [4.4, 8.6, -5.2], j: [3.2, 10, -0.6], k: [4.8, 11.4, 3.8], l: [8.4, 12.8, 6.8],
};
export const SQUARE = 2.7;
/** The card the light comes through, under the roof. */
export const SIEVE = 31;

const holes: Shapes['holes'] = (m, r) => {
  const [x0, x1, z0, z1] = [-r.w / 2 + 0.6, r.w / 2 - 0.6, -r.d / 2 + 0.6, r.d / 2 - 0.6];
  shell(m, r, { west: { wins: [-10, -2, 6].map((z) => ({ at: z, y: 3, w: 4.4, h: 22 })) }, north: { shelves: [0, 16] }, east: { shelves: [8, 24] } });
  // In at the level of the lamp.
  deck(m, 16.4, -8.4, x1, 4.4, 4, { thick: 4 });
  climb(m, [20, 0, 11.4], [20, 4, 4.4], 3);
  // The lamp, that stands for the sun, and the stand its cards are kept in.
  c.pillar(m, 19.6, 4, -6, 0.5, 1.6, iron, { n: 8 });
  m.lathe(19.6, 5.6, -6, [[0, 0.3], [0.2, 0.9], [1.1, 1.1], [1.7, 0.8], [1.9, 0.2]], 10, { tex: 'brass', tint: k.hue.brass, solid: 'metal' });
  r.halo(18.4, 6.6, -6.4, WHITE, 3, 0.8, 0.02);
  m.lamp(17, 6.6, -6.4, WHITE, 16, 2);
  r.mark('lamp', 19.6, 4, -4.2);
  r.mark('rack', 20.6, 4, 1.8);
  m.box(21.8, 4, 1.8, 1.4, 0.5, 3.4, oak, 'b');
  for (const q of [-1, 0, 1]) m.box(21.8, 4.5, 1.8 + q * 1, 1.2, 1.9, 0.1, { ...paper, cell: 99 }, 'b');
  // Under the roof: a card as big as a floor, hung level, and a mirror to throw the light through it.
  for (const x of [-20, -10, 0, 10, 20]) m.box(x, SIEVE + 0.3, 0, 0.3, 0.3, r.d - 1.4, deco(oak));
  m.quad([x0 + 2, SIEVE, z0 + 2], [x1 - 2, SIEVE, z0 + 2], [x1 - 2, SIEVE, z1 - 2], [x0 + 2, SIEVE, z1 - 2], { tex: 'punched', tint: 0xa8987c, solid: false, double: true, cell: 4 });
  for (const [x, z, w, l] of [[-9, 14, 7, 12], [2, 0, 6, 9], [12, 6, 5, 12]]) spill(m, x, 0, z, w, l, PI - 0.3, { power: 0.45, wide: 1.1 });
  // A pier of card where the road ends: from here it is a long way to the door, with nothing in between.
  k.stack(m, -18.4, 0, -4, 5, 13.4, 5, { n: 9, slip: 0.05 });
  // The door out, twelve metres up. Two sheets of card stand under it, close enough to touch both.
  deck(m, -16.4, 12.5, -7, z1, 12, { wall: 's', rail: 'ew' });
  for (const x of [-13.1, -10.3]) m.box(x, 0, 10.6, 0.4, 14.4, 3.8, { ...pages, cell: 3 }, 'b');
  laced(m, -12.9, 0, 10.6, 13.6, { yaw: PI / 2 });
  laced(m, -10.5, 0, 10.6, 13.6, { yaw: -PI / 2 });
  // A shelf that the other card goes to.
  deck(m, 11.2, 8, 17.2, 13.6, 14, {});
  for (const [x, z] of [[12, 13], [16.4, 13], [12, 8.6], [16.4, 8.6]]) m.box(x, 0, z, 0.5, 13.5, 0.5, { ...oak }, 'tb');
  r.mark('item:ca-spool-holes', 14.4, 14, 11);
  k.stack(m, 4, 0, 12, 5, 2.2, 3, { yaw: 0.2 });
  k.stack(m, 7.6, 0, 13, 3, 4.2, 3, { yaw: -0.1 });
  k.nook(m, r, 0, 0, 2, 'returns');
  k.nook(m, r, -6, 0, -14, 'clerk');
  for (const x of [-16, 0, 14]) m.lamp(x, 26, 0, WHITE, 24, 0.8);
  c.lamp(m, r, 23, 9.4, -2.7, { kind: 'wall', yaw: -PI / 2, color: LAMP, reach: 10, power: 1 });
  c.lamp(m, r, -11.7, 16.6, 17, { kind: 'wall', yaw: PI, color: WHITE, reach: 12, power: 1.6 });
  m.zone('shelter', 19, 0, 13, 8, 4, 8);
};

/* ---------- The Laced Stair ---------- */

/** Leaves going round: up on the west side, over, and down on the east. Middle x and z, half the distance, lowest and highest floor. */
export const LEAF = { x: 0, z: 4.6, half: 6, low: 0.5, top: 38, n: 11, size: [3.4, 3.2] as [number, number], speed: 2.4 };
const lacestair: Shapes['lacestair'] = (m, r) => {
  const [x0, x1, z0, z1] = [-r.w / 2 + 0.6, r.w / 2 - 0.6, -r.d / 2 + 0.6, r.d / 2 - 0.6];
  shell(m, r, {
    shelves: [0, 14],
    south: { wins: [[-6, 6, 20], [6, 6, 20], [-6, 32, 20], [6, 32, 20]].map(([x, y, h]) => ({ at: x, y, w: 4.6, h })) },
    west: { wins: [[-6, 18, 18], [6, 18, 18], [-6, 42, 18]].map(([z, y, h]) => ({ at: z, y, w: 4.6, h })) },
  });
  // Two wheels for the leaves, and the shaft they turn on let into the south wall.
  for (const [y, s] of [[LEAF.top - LEAF.half + 1.7, 1], [LEAF.low + LEAF.half + 1.7, -1]]) {
    void s;
    for (const q of [-1, 1]) {
      tube(m, Array.from({ length: 21 }, (_, i): P => [LEAF.x + Math.cos((i * tau) / 20) * LEAF.half, y + Math.sin((i * tau) / 20) * LEAF.half, LEAF.z + q * 2]), 0.16, deco(iron), { n: 4 });
      for (let i = 0; i < 6; i++) m.bar([LEAF.x, y, LEAF.z + q * 2], [LEAF.x + Math.cos((i * tau) / 6) * LEAF.half, y + Math.sin((i * tau) / 6) * LEAF.half, LEAF.z + q * 2], 0.1, deco(oak), 4);
    }
    m.bar([LEAF.x, y, LEAF.z + 2], [LEAF.x, y, z1 - 1], 0.34, deco(iron), 7);
    m.box(LEAF.x, y - 1.2, z1 - 0.9, 1.8, 2, 2, deco(oak));
  }
  for (const x of [-LEAF.half, LEAF.half]) for (const q of [-2, 2]) m.bar([x, LEAF.low + LEAF.half, LEAF.z + q], [x, LEAF.top - LEAF.half, LEAF.z + q], 0.07, deco({ tex: 'twist', tint: k.hue.wax }), 4);
  // The way to the wheel: a glass landing outside the door, higher than anything that stops there.
  deck(m, -3.4, z0, 6, -9.2, 40, { wall: 'n' });
  const glass: Coat = { tex: 'clearglass', tint: 0xdfe8e0, solid: 'glass', cell: 99, double: true };
  for (const [ax, az, bx, bz] of [[-3.4, -9.2, 6, -9.2], [-3.4, z0, -3.4, -9.2], [6, -9.2, 6, z0]]) {
    m.quad([ax, 40, az], [bx, 40, bz], [bx, 45.4, bz], [ax, 45.4, az], glass);
    m.bar([ax, 45.4, az], [bx, 45.4, bz], 0.08, { ...iron, solid: false }, 5);
    for (let i = ax === bx ? 1 : 0; i <= (ax === bx ? 2 : 3); i++) m.bar([ax + ((bx - ax) * i) / 3, 40, az + ((bz - az) * i) / 3], [ax + ((bx - ax) * i) / 3, 45.4, az + ((bz - az) * i) / 3], 0.05, deco(iron), 4);
  }
  r.mark('ring', 3.4, 48, -6.4);
  // Somewhere to get off half way: the reader's own shelf, with a chair.
  deck(m, x0, -2, -9, 9, 22, { wall: 'w', rail: '' });
  k.desk(m, r, -11.8, 22, 6.6, { yaw: PI / 2 });
  for (const x of [-6, 6]) spill(m, x + 1.4, 0, 11.4, 3.8, 9, PI - 0.4, { power: 0.8 });
  // A bed at the foot, behind stacks, where nothing sees in.
  k.stack(m, 9.4, 0, -6.4, 6, 3.4, 1.6, {});
  k.stack(m, 5.6, 0, -8.6, 1.6, 2.6, 2.6, {});
  r.mark('bed', 10, 0, -10.6, PI);
  c.lamp(m, r, 11.6, 2.6, -12.8, { kind: 'wall', yaw: 0, color: LAMP, reach: 8, power: 1.6 });
  for (const [x, y, z, s] of [[0, 9, -10, 16], [0, 30, -8, 20], [0, 52, 0, 26]]) m.lamp(x, y, z, WHITE, s, 1);
  c.lamp(m, r, 1.3, 44.6, z0 + 0.1, { kind: 'wall', yaw: 0, color: WHITE, reach: 12, power: 1.6 });
  c.lamp(m, r, 12.9, 4.2, 4.4, { kind: 'wall', yaw: -PI / 2, color: 0xff9a78, reach: 9, power: 1.5 });
  for (const [x, z] of [[-9, -9], [-10, 9]]) r.mark('den', x, 0, z);
  for (const [x, z] of [[-6, -6], [0, -5], [9, 9]]) r.mark('haunt', x, 0, z);
  m.zone('shelter', 9.8, 0, -10, 7, 4, 6);
  void x1;
};

/* ---------- The Chain Drive ---------- */

/** Links on a chain round two wheels in the plane z: up on the west, down on the east. */
export const LINK = { x: 0, z: -4, R: 10, low: 12, high: 44, n: 11, speed: 2.6, size: [3, 2.8] as [number, number] };
/** Where the k-th part (0..1) of the way round is, from the lowest point, going up on the west side: the floor of the link. */
export function linkAt(t: number): P {
  const L = LINK,
    straight = L.high - L.low,
    half = PI * L.R,
    all = 2 * straight + 2 * half;
  let s = (((t % 1) + 1) % 1) * all;
  const turn = (y: number, a: number): P => [L.x + Math.sin(a) * L.R, y - Math.cos(a) * L.R, L.z];
  if (s < half / 2) return turn(L.low, -s / L.R);
  s -= half / 2;
  if (s < straight) return [L.x - L.R, L.low + s, L.z];
  s -= straight;
  if (s < half) return turn(L.high, -PI / 2 - s / L.R);
  s -= half;
  if (s < straight) return [L.x + L.R, L.high - s, L.z];
  s -= straight;
  return turn(L.low, PI / 2 - s / L.R);
}
export const LOOP = 2 * (LINK.high - LINK.low) + 2 * PI * LINK.R;

const chain: Shapes['chain'] = (m, r) => {
  const [x0, x1, z0, z1] = [-r.w / 2 + 0.6, r.w / 2 - 0.6, -r.d / 2 + 0.6, r.d / 2 - 0.6];
  shell(m, r, {
    north: { wins: [[-14, 10, 16], [14, 10, 16], [-14, 34, 16], [14, 34, 16]].map(([x, y, h]) => ({ at: x, y, w: 5, h })) },
    west: { wins: [{ at: 6, y: 20, w: 5, h: 10 }, { at: 6, y: 50.6, w: 5, h: 6 }] },
    south: { shelves: [6, 20] },
  });
  // The case: trusses over it, and two uprights either side that carry the axles.
  for (const y of [LINK.low, LINK.high])
    for (const q of [z0 + 0.9, LINK.z + 3.1]) {
      m.box(0, y - 0.6, q, 2.2, 1.2, 0.9, deco(iron));
    }
  for (const q of [z0 + 0.9, LINK.z + 3.1]) m.box(0, 0, q, 1.5, 59, 0.8, { ...oak, cell: 6 }, 'tb');
  m.bar([0, LINK.low, z0 + 0.4], [0, LINK.low, LINK.z + 3.4], 0.5, deco(iron), 8);
  m.bar([0, LINK.high, z0 + 0.4], [0, LINK.high, LINK.z + 3.4], 0.5, deco(iron), 8);
  for (const s of [-1, 1]) m.bar([s * LINK.R, LINK.low, z0 + 2], [s * LINK.R, LINK.high, z0 + 2], 0.12, deco(iron), 5);
  for (const y of [22, 34]) m.box(0, y, z0 + 0.9, LINK.R * 2 + 2, 0.8, 0.6, { ...oak }, '');
  r.mark('wheel', 0, LINK.low, z0 + 2.4);
  r.mark('wheel', 0, LINK.high, z0 + 2.4);
  // Where one steps in: a dais along the bottom of the loop, a step lower than the links.
  deck(m, -6, -1.9, 6, 2.6, 2, { thick: 2 });
  climb(m, [0, 0, 6], [0, 2, 2.6], 4);
  // Off again at the top, on the west side, and round to the door.
  deck(m, -16.6, -7.4, -11.9, z1, 48, { rail: '' });
  deck(m, x0, -1.2, -16.6, z1, 48, { wall: 'w' });
  rail(m, [-11.95, 48, -1.6], [-11.95, 48, z1]);
  rail(m, [-16.6, 48, -7.3], [-11.95, 48, -7.3]);
  for (const [x, z] of [[-12.6, 12], [-12.6, 2], [-16.2, -6.6]]) m.bar([x, 47.6, z], [x, 59.4, z], 0.09, deco(iron), 5);
  for (const x of [-14, 13]) spill(m, x, 0, -11.6, 4, 10, 0.3, { power: 0.6 });
  // For whoever had to oil it: three ladders, and two landings to be out of breath on.
  k.ladder(m, -18.8, 0, -4.2, 16.7, { yaw: PI, lean: 2.8 });
  deck(m, x0, -1.2, -16, 8, 16, { wall: 'w', rail: 'e' });
  k.ladder(m, -18.8, 16, 6.9, 16.7, { yaw: 0, lean: 2.8 });
  deck(m, x0, -6, -16, 4, 32, { wall: 'w', rail: 'e' });
  k.ladder(m, -18.8, 32, -4.2, 16.7, { yaw: PI, lean: 2.8 });
  board(m, r, cards.chain, 4.4, 2.4, z1 - 0.4, PI, 5, { h: 3 });
  k.stack(m, 14, 0, -8, 5, 3, 4, {});
  k.stack(m, 17.4, 0, 2, 3, 1.8, 3, { yaw: 0.3 });
  k.nook(m, r, -14, 0, 9, 'returns');
  k.nook(m, r, 8, 0, 9, 'clerk');
  for (const [x, z] of [[12, 6], [-14, -9]]) r.mark('den', x, 0, z);
  for (const [x, z] of [[-4, 9], [8, 6], [14, 0]]) r.mark('haunt', x, 0, z);
  for (const [x, y, z] of [[-12.6, 46.8, 8], [0, 58, 6], [-17, 31, 0]]) r.mark('perch', x, y, z);
  for (const [x, y, z, s] of [[0, 8, 4, 18], [0, 28, 2, 24], [0, 52, 4, 22]]) m.lamp(x, y, z, WHITE, s, 1);
  c.lamp(m, r, x1 - 0.1, 4.2, 8, { kind: 'wall', yaw: -PI / 2, color: LAMP, reach: 10, power: 1.3 });
  c.lamp(m, r, -12, 4.4, z1 - 0.1, { kind: 'wall', yaw: PI, color: LAMP, reach: 10, power: 1.3 });
  c.lamp(m, r, -20, 52.4, z1 - 0.1, { kind: 'wall', yaw: PI, color: LAMP, reach: 11, power: 1.4 });
  m.zone('shelter', -14, 0, 9, 8, 5, 8);
};

void around; void b; void beam; void chance; void hung; void panel; void parquet; void shade; void side;
const works: Shapes = { press, holes, lacestair, chain };
export default works;
