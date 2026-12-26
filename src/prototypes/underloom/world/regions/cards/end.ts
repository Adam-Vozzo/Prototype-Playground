/** The Cards, at the far end: the Deckles' yard, the Blanks, the Reading, the Last Card, and the door to the weather. */
import type { Mason } from '../../../areas/mason';
import type { Shapes } from '../../types';
import { b, beam, c, climb, deck, g, glow, hung, iron, k, LAMP, lines, oak, pages, panel, parquet, rail, rock, shade, shell, side, spill, tau, WHITE, type Coat, type P } from './hall';

const PI = Math.PI;

/* ---------- Deckle Yard ---------- */

const yard: Shapes['yard'] = (m, r) => {
  const [x0, x1, z0, z1] = [-r.w / 2 + 0.6, r.w / 2 - 0.6, -r.d / 2 + 0.6, r.d / 2 - 0.6];
  // The corner of the roof that came off. Lead underfoot, walls to where they broke, and the sun in over the top of them.
  const lead: Coat = { tex: 'slab', tint: 0xa89c88, solid: 'stone', cell: 3 };
  r.floor(lead);
  side(m, r, 's', { to: 15 });
  side(m, r, 'e', { to: 9.4, coat: rock });
  side(m, r, 'n', { to: 11, coat: rock });
  side(m, r, 'w', { to: 13, coat: rock });
  // What is left of the rafters on the south side, and a strip of roof one can stand under.
  for (const [i, x] of lines(r, 0, 2).entries()) {
    m.box(x, 14.62, z1 - 6.1, 0.8, 0.9, 12 - (i % 3) * 3, oak, '');
    m.box(x, 0, z1 - 6.4, 0.7, 14.6, 0.7, oak, 'b');
  }
  m.box(-5, 15.5, z1 - 3.4, 33, 0.4, 6.6, { ...oak, tex: 'shingle', tint: 0x8c7f72 }, '');
  m.zone('shelter', -5, 0, z1 - 3.4, 33, 15, 6.6);
  // The guillotine: a bed of iron with a blade over it as wide as a cart.
  m.box(2, 0, -13, 12, 1.3, 6, { ...iron, tint: 0x958a7c }, 'b', lead);
  for (const s of [-1, 1]) m.box(2 + s * 6.4, 0, -13, 1.1, 8.4, 2.2, { ...iron }, 'b');
  m.box(2, 7.2, -13, 14.6, 1.4, 1.8, { ...iron }, '');
  m.box(2, 4.4, -13, 11.4, 2, 0.24, { ...iron, tint: 0xd8d0c0, cell: 99 }, '');
  m.box(2, 8.6, -13, 3.4, 0.5, 1.8, oak);
  r.mark('item:ca-notion-tape', 2, 9.1, -13);
  for (const [x, z, w, h, d, yaw] of [[-8.6, -15, 4, 2.2, 4, 0.1], [-12.6, -13.4, 3, 4.6, 3.4, -0.1], [-6, -19, 3.6, 6, 3, 0], [-15, 4, 3.4, 1.7, 3, 0.4], [15, -6, 3.2, 2, 3.6, 0.3], [16.4, 6, 3, 3.4, 3, -0.2], [-16.4, -8, 3, 3.2, 4, 0.2]]) k.stack(m, x, 0, z, w, h, d, { yaw });
  // Offcuts, in drifts.
  for (const [x, z, w, d, h] of [[-16, 14, 8, 7, 1.1], [17, -16, 8, 8, 1.6], [8, -18, 9, 5, 0.9], [-2, 3, 6, 5, 0.35], [10, 10, 7, 6, 0.5]]) c.bank(m, x, 0, z, w, d, h, { tex: 'punched', tint: 0xe6d8b8, solid: 'cloth', cell: 3 });
  for (const [x, z] of [[-14, -2], [12, -12], [14, 1], [-3, -8]]) r.mark('den', x, 0, z);
  for (const [x, z] of [[0, 8], [-8, 0], [8, 2], [0, -4], [-10, 10], [12, 12]]) r.mark('haunt', x, 0, z);
  for (const [x, z] of [[-9.7, 21], [19.3, 21]]) c.lamp(m, r, x + 2.4, 4.4, z, { kind: 'wall', yaw: PI, color: LAMP, reach: 10, power: 1.2 });
  g.tufts(m, 0, 11, z0 + 0.5, 30, 1, 14, {});
  void x0; void x1;
};

/* ---------- The Blanks ---------- */

const clean: Coat = { tex: 'plain', tint: 0xf6efe0, solid: 'wood', cell: 3, foot: 0.1 };
const blanks: Shapes['blanks'] = (m, r) => {
  const [x0, x1, z0, z1] = [-r.w / 2 + 0.6, r.w / 2 - 0.6, -r.d / 2 + 0.6, r.d / 2 - 0.6];
  shell(m, r, { floor: clean, coat: clean, piers: false, south: { wins: [{ at: -10, y: 13, w: 3, h: 11 }, { at: 4, y: 13, w: 3, h: 11 }], piers: false } });
  // Nothing on any of it: stacks of the next cloth, up to the ceiling, with a way through.
  const tall = (x: number, z: number, w: number, d: number, h: number) => {
    k.stack(m, x, 0, z, w, h, d, { tint: 0xfffaf0, slip: 0.1 });
    // A clean sheet on top of each: there isn't a hole in the room.
    if (h < 20) m.box(x, h, z, w + 0.3, 0.05, d + 0.3, clean);
  };
  for (const [x, z, w, d, h] of [
    [-14.6, -9.6, 5, 7.4, 26], [-8.6, -11, 6, 4.6, 24], [-2.4, -10.6, 5.6, 5.4, 26.6], [4, -11.2, 6, 4, 22], [10.4, -10.4, 5.6, 5.6, 26], [15.2, -7, 4, 9, 24],
    [-14.8, 9.4, 4.8, 7.4, 25], [-9, 11, 5.6, 4.4, 12], [-3, 11.2, 5.4, 4.2, 9], [3.6, 11.2, 5.6, 3.8, 12], [9.4, 11.4, 5, 3.4, 25],
    [-6, -1.4, 3.6, 5, 5.2], [6.4, -2.6, 4, 4.4, 3.4],
  ]) tall(x, z, w, d, h);
  // From the red door: two metres down, on card nobody has walked on.
  deck(m, x0, -3, -13.6, 1.6, 2, { thick: 2, top: clean, rail: '-' });
  climb(m, [-10.4, 0, -0.7], [-13.6, 2, -0.7], 3, { tint: 0xfffaf0, top: clean });
  r.mark('bed', 11.6, 0, 1.4, -PI / 2);
  r.mark('item:ca-page-blanks', -3, 9.1, 10.4);
  r.mark('heart', 0, 1.6, 3);
  // The stairs to the page are just less of the next cloth.
  tall(-0.2, 5.8, 2.6, 2.6, 2.4);
  tall(2.8, 7.4, 2.6, 2.6, 4.8);
  m.box(0, 0, 8.05, 1.9, 6.9, 1.5, clean);
  for (const [x, y, z, s] of [[-8, 9, 3, 18], [8, 9, 3, 18], [0, 22, 0, 24]]) m.lamp(x, y, z, 0xfffaf0, s, 1.3);
  c.lamp(m, r, 13.4, 3, 0, { kind: 'hang', drop: 0.8, color: LAMP, reach: 8, power: 1.3 });
  m.zone('shelter', 0, 0, 0, r.w - 2, 6, r.d - 2);
  void x1; void z0; void z1;
};

/* ---------- The Reading ---------- */

/** The middle of the arena. Fifteen metres clear all round. */
export const ARENA: P = [4, 0, 4];
const reading: Shapes['reading'] = (m, r) => {
  const [x0, x1, z0, z1] = [-r.w / 2 + 0.6, r.w / 2 - 0.6, -r.d / 2 + 0.6, r.d / 2 - 0.6];
  shell(m, r, {
    shelves: [0, 9],
    south: { wins: [-14, -6, 2, 10, 18].map((x) => ({ at: x, y: 6, w: 5, h: 17 })) },
    east: { wins: [-4, 4, 12].map((z) => ({ at: z, y: 10, w: 5, h: 13 })), shelves: [0, 9] },
    west: { shelves: [0, 9] },
  });
  // In high up, at the back, as one comes late into a reading; and down the side of it.
  deck(m, x0, z0, -12.4, -13, 12, { wall: 'nw', rail: '' });
  rail(m, [-12.5, 12, z0], [-12.5, 12, -13]);
  rail(m, [-17.6, 12, -13.1], [-12.4, 12, -13.1]);
  climb(m, [-19.6, 0, 6.4], [-19.6, 12, -13], 3.4);
  r.mark('reader', ...ARENA, PI);
  r.mark('quillon', -15.2, 12, -17.4, 0.9);
  r.mark('item:ca-pocket-read', ...ARENA);
  for (const x of [-6, 2, 10]) spill(m, x + 1, 0, 14.6, 4.4, 13, PI - 0.45, { power: 0.8 });
  m.zone('shelter', -19.6, 0, -8, 3.4, 5, 10);
  // Chairs for forty, stacked: nobody has come for a while. All of it round the edge.
  for (const [x, z, h] of [[-13.6, 17, 3], [18.6, 18.6, 2.4], [19.4, -13, 3.4], [-12.6, -9.6, 4]]) k.stack(m, x, 0, z, 2.6, h, 2.2, {});
  k.reader(m, 6, 0, -17.6, 6, { yaw: 0, h: 4 });
  // The page being read, twelve metres of it, and the lamp behind it.
  k.screen(m, r, -3.4, 5.4, z0 + 0.4, 9, 7, { throw: 0, power: 2.4 });
  for (const x of [-2, 10, 18]) glow(m, r, x, 26, 4, 18, 1);
  m.lamp(4, 12, 6, WHITE, 26, 1.2);
  c.lamp(m, r, 19.4, 4.4, z0 + 0.1, { kind: 'wall', yaw: 0, color: LAMP, reach: 10, power: 1.3 });
  c.lamp(m, r, x0 + 0.1, 16, -19.4, { kind: 'wall', yaw: PI / 2, color: LAMP, reach: 11, power: 1.4 });
  void x1; void z1;
};

/* ---------- The Last Card ---------- */

/** A pair of them, a little open, points down: two loops, two shanks that cross, two blades. */
function scissors(m: Mason, coat: Coat, at: (x: number, y: number) => P) {
  for (const s of [-1, 1]) {
    for (let i = 0; i < 12; i++) {
      const [p, q] = [(i * tau) / 12, ((i + 1) * tau) / 12],
        on = (a: number, r: number) => at(s * 0.62 + Math.sin(a) * r * 0.86, 1.25 + Math.cos(a) * r);
      m.quad(on(p, 0.34), on(q, 0.34), on(q, 0.54), on(p, 0.54), coat);
    }
    m.poly([at(s * 0.52, 0.76), at(s * 0.34, 0.82), at(-s * 0.1, 0.02), at(s * 0.12, 0)], coat);
    m.poly([at(s * 0.12, 0), at(-s * 0.1, 0.02), at(-s * 0.5, -1.95), at(-s * 0.36, -1.5)], coat);
  }
}

const lastcard: Shapes['lastcard'] = (m, r) => {
  const [x0, x1, z0, z1] = [-r.w / 2 + 0.6, r.w / 2 - 0.6, -r.d / 2 + 0.6, r.d / 2 - 0.6];
  shell(m, r, { north: { coat: rock }, west: { coat: rock, shelves: undefined } });
  deck(m, -6.6, 6.6, 1.2, z1, 8, { wall: 's', rail: '' });
  rail(m, [-6.6, 8, 6.7], [-1, 8, 6.7]);
  // Down one side to the floor, up the other to the drawer.
  climb(m, [7.6, 0, 9.4], [1.2, 8, 9.4], 3);
  climb(m, [x0 + 1.6, 8, 5.4], [x0 + 1.6, 14, -5.8], 2.6, { slim: true });
  deck(m, x0, 5.4, -6.6, z1, 8, { wall: 'we' });
  deck(m, x0, z0 - 0.05, -3, -5.8, 14, { wall: 'nw', rail: '' });
  rail(m, [-3.1, 14, z0], [-3.1, 14, -5.8]);
  // It stands by itself, in a frame, with a lamp on each side of it: a hole in the middle, and through the hole the other side.
  const [cx, cz, w, h] = [2.4, -2, 5, 8];
  r.mark('card', cx, 0.8, cz);
  m.box(cx, 0, cz, w + 2.4, 0.8, 3, { ...oak }, 'b', parquet);
  for (const s of [-1, 1]) m.box(cx + s * (w / 2 + 0.2), 0.8, cz, 0.4, h, 0.6, oak, 'b');
  m.box(cx, 0.8 + h, cz, w + 0.8, 0.4, 0.6, oak);
  // One hole in it, and the lamp behind that. In front it lies on the floor, twice as long.
  const [y0, mid] = [0.8, 0.8 + h * 0.5],
    lit: Coat = { tex: 'plain', tint: WHITE, glow: 1, solid: false, cell: 99, double: true };
  m.quad([cx - w / 2, y0, cz], [cx + w / 2, y0, cz], [cx + w / 2, y0 + h, cz], [cx - w / 2, y0 + h, cz], { tex: 'plain', cell: 99, tint: 0xf4e6c6 });
  m.quad([cx + w / 2, y0, cz - 0.05], [cx - w / 2, y0, cz - 0.05], [cx - w / 2, y0 + h, cz - 0.05], [cx + w / 2, y0 + h, cz - 0.05], { tex: 'plain', tint: 0xf6ecd8, cell: 99 });
  scissors(m, lit, (x, y) => [cx + x, mid + y, cz + 0.03]);
  scissors(m, { ...lit, tint: 0xd8c8a8, glow: 0.5 }, (x, y) => [cx + x, mid + y, cz - 0.08]);
  scissors(m, { ...lit, glow: 0.75 }, (x, y) => [cx - x * 1.25, 0.025, cz + 6.2 - y * 1.7]);
  m.clip(cx, y0, cz, w, h, 0.2, 'wood');
  for (const s of [-1, 1]) c.lamp(m, r, cx + s * 4.6, 5.4, cz + 1.4, { kind: 'post', h: 0.01, color: WHITE, reach: 10, power: 1.4 });
  m.lamp(cx, 5, cz - 4, WHITE, 12, 1.4);
  r.mark('item:unpick', cx, 0.05, cz + 3.4);
  r.mark('back', cx, 3, cz - 1.2);
  r.mark('sewn', x1, 0, 5.3, -PI / 2);
  m.zone('shelter', 5.4, 0, 6, 8, 6, 7);
  k.stack(m, 7, 0, -9, 3, 2.4, 2.6, {});
  c.lamp(m, r, -6.7, 18.4, z0 + 0.1, { kind: 'wall', yaw: 0, color: LAMP, reach: 10, power: 1.3 });
  void beam;
};

/* ---------- The Storm Door ---------- */

const stormdoor: Shapes['stormdoor'] = (m, r) => {
  const [x0, x1, z0, z1] = [-r.w / 2 + 0.6, r.w / 2 - 0.6, -r.d / 2 + 0.6, r.d / 2 - 0.6];
  r.daylight();
  shell(m, r, { south: { wins: [{ at: -8, y: 4, w: 4.4, h: 9 }, { at: 8, y: 4, w: 4.4, h: 9 }, { at: 0.4, y: 9, w: 4.4, h: 7 }] }, west: { wins: [{ at: 8, y: 5, w: 5, h: 8 }] }, east: { shelves: [0, 14] }, north: { shelves: [4, 14] } });
  // Card that has been rained on through a crack for eleven generations: swollen, leaning, sprouting.
  for (const [x, z, w, h, d, lean] of [[-8, -9, 4, 7, 4, 0.06], [-3, -12, 4, 11, 3, -0.03], [-8.6, -2, 3.6, 4.4, 4, 0.08], [9, 2, 3, 6, 5, -0.05], [-2.6, -4.4, 3.4, 2.4, 3, 0.1], [5.6, 7.4, 3, 1.8, 3, 0.1]]) k.stack(m, x, 0, z, w, h, d, { lean, slip: 0.3, tint: 0xc8bca0, n: Math.round(h) });
  // A broad binding down the back gives the feet one face to push off.
  // Otherwise a hand catches the third card and pulls one inside the stack.
  m.box(-3.2, 0, -13.48, 2.36, 11.02, 0.58, { tex: 'felt', tint: 0x94605b, solid: 'wood' }, 'sb');
  m.box(-3.2, 11.02, -12, 2.36, 0.04, 3.54, c.deco({ tex: 'felt', tint: 0x94605b }), 'b');
  r.mark('item:ca-lint-2', -3, 11.1, -12);
  for (const [x, z, w, d] of [[1.6, 11, 4.6, 2.6], [-1.6, 8.6, 2.6, 2], [3, 7.4, 2.2, 1.6], [-7, 6, 3, 2.4], [6.4, 12.4, 2.2, 1.6]]) r.water(x, 0.05, z, w, d, 0.05, 0x5a5e58, { shallow: true });
  // Rungs of a kind for whoever wants the top of the tallest.
  for (const [x, y, z] of [[-9.4, 15, -4], [0, 16.4, 2], [8, 14.4, -6]]) r.mark('perch', x, y, z);
  m.box(0, 17.4, 2, r.w - 1.4, 0.8, 0.8, oak, 'ew');
  c.lamp(m, r, 10, 4.2, z0 + 0.1, { kind: 'wall', yaw: 0, color: LAMP, reach: 10, power: 1.3 });
  m.lamp(0, 7, 11, 0xc8d6e4, 18, 1.5);
  c.lamp(m, r, 0, 17, -4, { kind: 'hang', drop: 5, color: LAMP, reach: 14, power: 1 });
  r.mark('bang', 0.3, 0, 14.6, PI);
  m.zone('shelter', 0, 0, -8, 18, 5, 12);
  void x0; void x1; void z1;
};

void b; void glow; void hung; void lines; void pages; void panel; void shade;
const end: Shapes = { yard, blanks, reading, lastcard, stormdoor };
export default end;
