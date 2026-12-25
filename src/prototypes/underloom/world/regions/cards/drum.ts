/** The Cards, in the middle: the round Index, the copyists' dormitory in the cliff, and the room that isn't in the Index. */
import type { Shapes } from '../../types';
import { arc, at, b, board, c, chance, climb, deco, drum, glow, iron, k, LAMP, lip, mix, oak, pages, panel, paper, parquet, porch, rail, ringDeck, ringStair, rock, shade, shell, side, spill, tau, tube, WHITE, written, type Coat, type Gap, type P } from './hall';
import { cards } from './pattern';

const PI = Math.PI,
  deg = PI / 180;

/* ---------- The Index ---------- */

export const R = 22;
/** Inner edge of both galleries, and their heights. */
export const RING = { r0: 18.4, one: 22, two: 32 };
/** The great drawers that go in and out, from the floor to the first gallery: angle and top. Eight, to the card on the reader's desk. */
export const DRAWERS = Array.from({ length: 8 }, (_, i) => ({ a: (196 + i * 9.4) * deg, y: 2.4 + i * 2.5 }));
export const DRAWER = { w: 3, h: 0.9, long: 3.3 };

const index: Shapes['index'] = (m, r) => {
  r.floor(parquet);
  const plain = { piers: false, coat: { ...panel, cell: 6 } };
  for (const s of 'nsew') side(m, r, s as 'n', s === 's' ? { ...plain, wins: [{ at: 0, y: 24, w: 4.4, h: 6.4 }, { at: 0, y: 34, w: 4.4, h: 4.2 }] } : plain);
  // The corner with two doors in it, one over the other.
  const nook: Gap[] = [];
  for (const [y, high] of [[0, 4.4], [RING.one, 4.4]]) {
    const [p, q, e] = [13.2, 17.6, 23.4];
    nook.push({ a0: Math.atan2(p, q), a1: Math.atan2(q, p), y0: y, y1: y + high });
    if (y) for (const f of [[[p, q], [p, e], [q, e], [q, p]], [[q, p], [q, e], [e, e], [e, p]]]) m.quad(...(f.map(([x, z]) => [x, y + 0.004, z]) as [P, P, P, P]), parquet);
    for (const f of [[[p, q], [q, p], [q, e], [p, e]], [[q, p], [e, p], [e, e], [q, e]]]) m.quad(...(f.map(([x, z]) => [x, y + high, z]) as [P, P, P, P]), { ...oak, foot: 0 });
    m.quad([p, y, e], [p, y, q], [p, y + high, q], [p, y + high, e], panel);
    m.quad([q, y, p], [e, y, p], [e, y + high, p], [q, y + high, p], panel);
    // Which way: in dots, as everything is here.
    for (const [i, j] of [[0, 0], [1, 1], [1, -1], [2, 2], [2, -2], [1, 0], [2, 0], [3, 0], [4, 0], [5, 0], [6, 0]]) m.quad([20 + i * 0.3 - 0.09, y + 2 + j * 0.3, 13.23], [20 + i * 0.3 + 0.09, y + 2 + j * 0.3, 13.23], [20 + i * 0.3 + 0.09, y + 2.2 + j * 0.3, 13.23], [20 + i * 0.3 - 0.09, y + 2.2 + j * 0.3, 13.23], { tex: 'plain', tint: WHITE, glow: 1, solid: false, cell: 99 });
    c.lamp(m, r, 18.6, y + 3.9, 18.6, { kind: 'hang', drop: 0.6, color: LAMP, reach: 9, power: 1.2 });
  }
  // Out over the Harness, south: one window over the other.
  for (const [y, high] of [[23.6, 7.3], [33.6, 5]]) nook.push(porch(m, r, { face: 's', at: [0, y, 24] }, R, { half: 2.7, high }));
  const up = porch(m, r, 'ca-4', R, { y: RING.two, high: 5.4, floor: false }),
    gaps = [...nook, porch(m, r, 'ca-3', R), up, porch(m, r, 'ca-5', R, { half: 1.8 }), porch(m, r, 'ca-16', R, { half: 1.7 })];
  climb(m, [-10.7, RING.two, 19.3], [-10.7, RING.two + 2, 22.2], 3.7);
  m.box(-10.7, RING.two, 22.8, 3.7, 2, 1.2, pages, '', paper);
  // Millions of drawers. The tile is exactly a panel wide.
  const face: Coat = { tex: 'drawers', tint: 0xe8d4b8, uv: (2 * R * Math.sin(PI / 24)) / 3, solid: 'wood', foot: 0.1, cell: 3 };
  drum(m, R, 0, 39.4, (_, y) => ({ ...face, tint: y > 33 ? 0xa8967e : 0xe8d4b8 }), gaps);
  for (let i = 0; i < 24; i++) {
    const a = (i * tau) / 24;
    if (gaps.some((q) => [-tau, 0, tau].some((s) => a > q.a0 + s - 0.02 && a < q.a1 + s + 0.02))) continue;
    const [x, , z] = at(a, R - 0.12);
    m.at(x, 0, z, a + PI, () => m.box(0, 0, 0, 0.5, 39.4, 0.34, deco({ ...oak }), 'nbt'));
  }
  // The wall itself is a card: a line of it is lit between the galleries, and one above, and goes round and round.
  const round = (u: number): [number, number, number] => {
    const [x, , z] = at(u / R, R - 0.4);
    return [x, z, u / R + PI];
  };
  written(m, cards.index.rows, round, 0.14 * R, (tau - 0.14) * R, 25, [1.15, 0.72]);
  written(m, cards.canyon.rows, round, 0.14 * R, (tau - 0.14) * R, 36.4, [1.15, 0.72]);
  written(m, cards.press.rows, round, tau * R * 0.02, tau * R * 0.5, 10.6, [1.15, 0.72]);
  // Two galleries. The first has a piece out of it, over the last of the great drawers.
  const last = DRAWERS[7].a;
  ringDeck(m, last + 5 * deg, last - 5 * deg + tau, RING.r0, R, RING.one, { open: [[PI - 0.16 + tau, PI + 0.16 + tau], [90 * deg + tau, 106 * deg + tau], [last, last + 12 * deg]] });
  ringDeck(m, 0, tau, RING.r0, R, RING.two, { open: [[PI - 0.16, PI + 0.16], [46 * deg, 60 * deg]] });
  ringStair(m, 104 * deg, 52 * deg, 15.4, 18.35, RING.one, RING.two);
  for (const t of [0.15, 0.4, 0.65, 0.9]) {
    const a = mix(104, 52, t) * deg,
      y = mix(RING.one, RING.two, t);
    m.bar(at(a, 15.6, y - 0.3), at(a, 15.6, 39), 0.06, deco(iron), 4);
    m.bar(at(a, 15.6, y - 0.5), at(a, 18.4, y - 0.5), 0.12, deco(oak), 4);
  }
  // Slots for the great drawers.
  for (const d of DRAWERS) {
    const [x, , z] = at(d.a, R - 0.05);
    m.at(x, d.y - DRAWER.h, z, d.a + PI, () => {
      m.box(0, -0.12, 0, DRAWER.w + 0.5, DRAWER.h + 0.24, 0.12, deco({ tex: 'plain', tint: 0x2c2218 }), 'n');
      for (const s of [-1, 1]) m.box(s * (DRAWER.w / 2 + 0.2), -0.2, 0.05, 0.22, DRAWER.h + 0.4, 0.22, deco(oak), 'n');
    });
  }
  // A lid with holes in it: a lamp the size of a pond behind card.
  m.poly(Array.from({ length: 24 }, (_, i) => at((-i * tau) / 24, R, 39.32)), { ...k.wood, cell: 5 });
  m.poly(Array.from({ length: 16 }, (_, i) => at((-i * tau) / 16, 8, 39.3)), { tex: 'dotlight', tint: k.hue.white, glow: 1, solid: false, cell: 99, uv: 5 });
  for (const q of [8, 14]) tube(m, Array.from({ length: 25 }, (_, i) => at((i * tau) / 24, q, 39.1)), 0.34, deco(oak), { n: 5 });
  m.lamp(0, 34, 0, WHITE, 30, 1.7);
  r.ceiling(oak);
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) * tau) / 8;
    spill(m, Math.sin(a) * 5.4, 0, Math.cos(a) * 5.4, 3.4, 5.4, a, { power: 0.75, wide: 1.9 });
  }
  r.mark('shaft', 0, 39, 0);
  // The hoist, for whoever has a trolley.
  r.mark('hoist', 0, 0, -16.5);
  m.bar([2.3, 0, -14.8], [2.3, 1.1, -14.8], 0.07, iron, 6);
  m.bar([2.3, 1.05, -14.8], [2.3, 1.35, -14.5], 0.05, deco(iron), 5);
  m.box(2.3, 1.32, -14.46, 0.16, 0.16, 0.16, { tex: 'plain', tint: k.hue.wax, solid: false, cell: 99 });
  for (const s of [-1, 1]) m.box(s * 1.9, 0, -17.9, 0.26, 39.3, 0.26, { ...oak, cell: 6 }, 'tb');
  // In the middle: what reads out where things are, and the card it goes by.
  arc(m, 0, tau / 4, 0.01, 4.6, 0, 0.35, pages, paper);
  for (let i = 1; i < 4; i++) arc(m, (i * tau) / 4, ((i + 1) * tau) / 4, 0.01, 4.6, 0, 0.35, pages, paper);
  k.reader(m, 0, 0.35, 0, 4.4, { yaw: 0.5, h: 3 });
  board(m, r, cards.index, ...(at(222 * deg, 13, 0.7) as P), 222 * deg + PI, 5.2, { h: 4.4 });
  for (const [a, d] of [[20, 12], [70, 15], [150, 13], [330, 14]]) {
    const [x, , z] = at(a * deg, d);
    k.desk(m, r, x, 0, z, { yaw: a * deg + 2.6 });
  }
  for (const [a, d, h] of [[45, 9, 3.2], [120, 17, 2.2], [262, 16, 3], [340, 18.6, 4.2], [318, 9, 1.4]]) {
    const [x, , z] = at(a * deg, d);
    k.stack(m, x, 0, z, 2.2, h, 1.8, { yaw: a });
  }
  k.nook(m, r, ...(at(100 * deg, 11, 0) as P), 'returns');
  // The stall's place, under the gallery on the south side.
  r.mark('stall', ...at(2 * deg, 19.4, 0), PI);
  // A case with no handle on the upper gallery, and the drawer that is very slightly open.
  const [gx, , gz] = at(150 * deg, 20.7);
  m.at(gx, RING.two, gz, 150 * deg + PI, () => {
    m.box(0, 0, -0.5, 2.6, 0.9, 1.3, oak, 'b');
    for (const s of [-1, 1]) m.box(s * 1.2, 0.9, -0.5, 0.2, 1.7, 1.28, oak, 'bt');
    m.box(0, 2.6, -0.5, 2.6, 0.2, 1.3, oak);
    r.mark('glass', 0, 0.9, 0.1);
    r.mark('item:ca-patch-index', 0, 0.95, -0.5);
  });
  r.mark('name', 16.6, 1.6, 16.6);
  for (const [a, y] of [[60, 3.4], [130, 3.4], [300, 3.4], [240, 25.4], [330, 25.4], [120, 25.4], [200, 35.4], [20, 35.4]]) {
    const [x, , z] = at(a * deg, R - 0.3);
    c.lamp(m, r, x, y, z, { kind: 'wall', yaw: a * deg + PI, color: LAMP, reach: 13, power: 1 });
  }
  for (const a of [30, 110, 290]) r.mark('den', ...at(a * deg, 14, 0));
  for (const a of [0, 60, 130, 210, 300]) r.mark('haunt', ...at(a * deg, 10, 0));
  m.zone('shelter', 0, 0, 0, 40, 4, 40);
  void b; void rail; void shade; void lip;
};

/* ---------- The Copyists' Dormitory ---------- */

const copyists: Shapes['copyists'] = (m, r) => {
  shell(m, r, { shelves: undefined, north: { coat: rock }, south: { coat: rock }, east: { coat: rock, wins: [{ at: 0, y: 1.6, w: 7, h: 6.4 }] } });
  // Beds for people three times your size: a floor of its own at the height of a mattress, and room to live underneath.
  const bunk = (x: number, z: number, s: number, tint = 0xe2d6c0) =>
    m.at(x, 0, z, s > 0 ? PI : 0, () => {
      m.box(0, 1, 0, 3, 0.3, 5.6, { ...oak, cell: 3 });
      for (const a of [-1, 1]) for (const q of [-1, 1]) m.box(a * 1.36, 0, q * 2.66, 0.26, q < 0 ? 3 : 1.9, 0.26, { ...oak, cell: 6 }, 'b');
      m.box(0, 1.6, -2.7, 2.6, 1.1, 0.14, deco(oak));
      m.box(0, 1.3, 0.1, 2.8, 0.34, 5.2, { tex: 'felt', tint, solid: 'cloth', cell: 3 }, 'b');
      m.box(0, 1.64, -1.8, 1.9, 0.26, 0.9, { tex: 'felt', tint: 0xf2ead8, solid: 'cloth', cell: 99 }, 'b');
      // Thrown back to the left, all of them.
      m.box(-0.7, 1.64, 1.5, 1.7, 0.2, 1.7, { tex: 'felt', tint: shade(tint, 0.8), solid: 'cloth', cell: 99 }, 'b');
    });
  for (const [i, x] of [-11.5, -5.5, 0.5, 6.5, 12.5].entries()) for (const s of [-1, 1]) if (!(i === 0 && s > 0)) bunk(x, s * 8.2, s);
  for (const x of [-8.5, -2.5, 3.5, 9.5]) for (const s of [-1, 1]) m.box(x, 0, s * 10.2, 1.3, 1.5, 1.1, { ...oak, cell: 3 }, 'b');
  // Ten gowns on ten hooks, the same length to the finger; an eleventh hook. A candle by each bed, burnt down to the same mark.
  const z1 = r.d / 2 - 0.6;
  m.box(1.4, 3.3, z1 - 0.1, 27, 0.24, 0.2, deco(oak), 's');
  for (let i = 0; i < 11; i++) {
    const x = -11 + i * 2.5;
    m.bar([x, 3.4, z1 - 0.2], [x, 3.5, z1 - 0.5], 0.05, deco(iron), 4);
    if (i === 8) continue;
    m.at(x, 0.9, z1 - 0.42, 0, () => {
      m.lathe(0, 0, 0, [[0, 0.62], [0.9, 0.44], [1.9, 0.36], [2.3, 0.2], [2.5, 0.05]], 7, { tex: 'felt', tint: 0x8c8296, solid: false, cell: 99 }, false);
      for (const s of [-1, 1]) m.bar([s * 0.2, 2.1, 0], [s * 0.62, 0.9, 0.05], 0.13, { tex: 'felt', tint: 0x7c7286, solid: false, cell: 99 }, 5);
    });
  }
  for (const [i, x] of [-8.5, -2.5, 3.5, 9.5].entries())
    for (const s of [-1, 1]) {
      m.bar([x, 1.5, s * 10.2], [x, 1.86, s * 10.2], 0.09, { tex: 'plain', tint: 0xf0e4c8, solid: false, cell: 99 }, 6);
      const lit = i === 3 && s < 0;
      if (!lit) continue;
      m.lathe(x, 1.86, s * 10.2, [[0, 0.03], [0.08, 0.06], [0.24, 0]], 5, { tex: 'plain', tint: LAMP, glow: 1, solid: false, cell: 99 });
      m.lamp(x, 2.4, s * 9.7, LAMP, 8, 1.4);
    }
  // Somebody's stove, still in, and your place beside it.
  c.pillar(m, -13, 0, 9.4, 1.4, 2.2, iron, { n: 8 });
  m.bar([-13, 2.24, 9.4], [-13, 11.6, 9.4], 0.24, deco(iron), 7);
  m.lamp(-12.2, 1.4, 7.8, 0xffb060, 10, 1.8);
  r.halo(-12.5, 1, 8.5, 0xffb060, 1.4, 0.6, 0.2);
  r.mark('bed', -9.6, 0, 7.6, PI);
  r.mark('quillon', 14.6, 0, 1.4, PI / 2 + 0.4);
  r.mark('window', 16.8, 1.6, 0);
  r.mark('item:ca-page-copy', 12.5, 1.95, -6.6);
  k.desk(m, r, 15.6, 0, -3.4, { yaw: -PI / 2 });
  climb(m, [10.4, 0, 0], [13, 1.2, 0], 0.01 + 1.6);
  m.box(14.6, 0, 0, 3.2, 1.2, 1.7, pages, 'b', paper);
  for (const x of [-10, 0, 10]) glow(m, r, x, 11, 0, 12, 1);
  m.zone('shelter', 0, 0, 0, r.w - 2, 8, r.d - 2);
};

/* ---------- Misfiled ---------- */

const misfile: Shapes['misfile'] = (m, r) => {
  // Two walls that belong to other rooms, and what was left between them.
  shell(m, r, { floor: pages, north: { coat: rock }, west: { coat: { ...iron, tex: 'iron' } }, east: { coat: panel }, south: { coat: panel } });
  for (const [x, z, h, w] of [[-7.4, -7.4, 8, 3], [-3.6, -8, 5.6, 3], [0.4, -8, 9.4, 3], [4.6, -8, 4.2, 3], [-8, -3, 6, 2.4], [-8.2, 1.4, 3.4, 2.4], [-7.6, 6, 7.4, 3]]) k.stack(m, x, 0, z, w, h, 2.4, { slip: 0.3 });
  k.desk(m, r, -1, 0, 1, { yaw: 0.9 });
  // Everybody who was let off, along the wall, a corner turned down on each.
  for (let i = 0; i < 9; i++)
    for (let j = 0; j < 4; j++) {
      const x = -7.6 + i * 1.86 + chance(m, i, j, 0)() * 0.4,
        y = 1.3 + j * 1.25 + chance(m, i, j, 0, 3)() * 0.3,
        f = 0.3;
      m.at(x, y, r.d / 2 - 0.68, PI, () => {
        const face: Coat = { tex: 'punched', tint: shade(0xf2e4c4, 0.86 + 0.2 * chance(m, i, j, 0, 7)()), solid: false, cell: 99, double: true };
        m.poly([[-0.62, 0, 0], [0.62, 0, 0], [0.62, 0.8 - f, 0.02], [0.62 - f, 0.8, 0.02], [-0.62, 0.8, 0]], face);
        m.poly([[0.62, 0.8 - f, 0.03], [0.62 - f, 0.8, 0.03], [0.62 - f * 0.9, 0.8 - f * 0.9, 0.12]], { tex: 'plain', tint: 0xb89c6c, solid: false, cell: 99, double: true });
        m.box(0, 0.84, 0, 0.07, 0.07, 0.1, { tex: 'brass', tint: k.hue.brass, solid: false, cell: 99 });
      });
    }
  k.cardstair(m, 3, 0, 5.4, 2.4, 2.2, 2.6, { yaw: 1 });
  r.mark('drawer', -3.6, 0, -6);
  m.zone('shelter', 0, 0, 0, r.w - 2, 8, r.d - 2);
  r.mark('item:ca-page-misfile', -2.4, 0, -4.4);
  r.mark('item:ca-pin-misfile', -7.6, 7.5, 6);
  k.nook(m, r, 4.6, 0, -3.4, 'returns');
  c.lamp(m, r, -1, 9.6, 0, { kind: 'hang', drop: 3, color: LAMP, reach: 12, power: 1.5 });
};

const round: Shapes = { index, copyists, misfile };
export default round;
