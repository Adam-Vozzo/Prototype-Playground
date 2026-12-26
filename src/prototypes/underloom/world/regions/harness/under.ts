/** The lower storeys: the Vergers' Walk, the Gallery of Stopped Bells, the Bell-Maker's and the Breath. */
import * as common from '../../kits/common';
import type { Shapes } from '../../types';
import { after, base, beam, boards, chance, deck, deco, flight, four, heap, k, lampHung, lid, NOTE, onWall, plaster, plate, porches, row, ruleStone, shade, sheet, shell, side, spot, stuffing, timber, trunk, tube, turned, under, type P } from './office';

const shapes: Shapes = {
  vergers(m, r) {
    base(m, r);
    shell(m, r, { s: [...row(r, 's', { y: 8.4, w: 3.4, h: 9, power: 0.6 }, { skip: (x) => x > -11 && x < 7 })], w: [{ at: 8, y: 8.4, w: 3.4, h: 9, power: 0.6 }, { at: 16, y: 8.4, w: 3.4, h: 9, power: 0.6 }] });
    lid(m, r);
    porches(m, r);
    four(m, r);
    // A walk round a square, roofed at a height that suits them. On top of the roof is another walk, which nobody walks.
    const Y = 6.6;
    deck(m, -21.4, -21.4, -12, 21.4, Y, { open: 'nws' });
    deck(m, -12, -21.4, 2.6, -15, Y, { open: 'nw' });
    deck(m, 11.8, -21.4, 21.4, 21.4, Y, { open: 'nes' });
    deck(m, -12, 9, 11.8, 17.6, Y, { open: 'ews' });
    deck(m, -12, 17.6, -8.3, 21.4, Y, { open: 'nsw' });
    deck(m, 4.3, 17.6, 11.8, 21.4, Y, { open: 'nse' });
    for (const x of [-12, -6, 0, 6, 11.8]) for (const z of [-15, 9]) if (!(z < 0 && x === 6)) k.column(m, x, 0, z, 0.9, Y - 0.3);
    for (const x of [-12, 11.8]) for (const z of [-9, -3, 3]) k.column(m, x, 0, z, 0.9, Y - 0.3);
    flight(m, 3, 0, -18.6, 3.8, Y, -Math.PI / 2);
    flight(m, 19, Y, -5.9, 3.6, 14 - Y, Math.PI, { foot: Y });
    deck(m, 16.6, 4, 21.4, 21.4, 14, { open: 'es', hung: 'w', to: 19 });
    for (const p of [[-16.7, -18.4], [16.6, -18.4], [16.6, 13.4], [-16.7, 13.4]]) r.mark('walk', p[0], 0, p[1]);
    // The garth: felt laid like turf, and the string that everything here hangs from.
    m.quad([-11.4, 0.02, 8.4], [11.2, 0.02, 8.4], [11.2, 0.02, -14.4], [-11.4, 0.02, -14.4], { ...k.felt, cell: 3 });
    for (const [a, b] of [[[-21.2, 0.5, 2], [-12.4, 0.5, 2]], [[12.4, 0.5, -10], [21.2, 0.5, -10]], [[-2, 0.5, 9.6], [-2, 0.5, 17.8]]] as [P, P][]) {
      k.trip(m, a, b);
      r.mark('trip', ...a);
      r.mark('trip', ...b);
    }
    k.runner(m, [[-16.7, 0, 13.4], [-16.7, 0, 4]], 3);
    k.runner(m, [[16.6, 0, -18.4], [16.6, 0, 2]], 3);
    spot(r, 'ha-notion-felt', -4.4, 0.1, -3);
    k.nook(m, r, -6.5, 0, -4, 'bells', { s: 3 });
    lampHung(m, r, 19, 19.2, 13, 3, { reach: 12, power: 1 });
    // In the middle of the green, a clump of strings that go right up, and round them bushes, of the same stuff as the grass. They are clipped on Fridays.
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * 6.2832,
        [X, Z] = [Math.sin(a) * 2.1, -5.4 + Math.cos(a) * 2.1];
      trunk(m, X, Z, 0, 19.2, 0.15);
      stuffing(m, X, 0, Z, 0.24);
      turned(m, X, 3 + (i % 3) * 0.5, Z, [[0, 0.17], [0.2, 0.3], [0.4, 0.17]], 7, deco({ tex: 'bellmetal', tint: k.hue.bell }), { caps: false });
    }
    m.box(0, 0, -5.4, 2.2, 0.6, 2.2, { ...timber, cell: 2 }, 'b', { ...k.felt, tint: k.hue.plum });
    for (const [i, [X, Z, h]] of ([[-9.4, -12.2, 2.4], [9.2, -12.2, 2.4], [-9.4, 5.8, 2.4], [9.2, 5.8, 2.4], [-5, 5.4, 1.5], [5, 5.4, 1.5], [6.6, -4, 1.8]] as const).entries())
      turned(m, X, 0, Z, [[0, h * 0.44], [h * 0.12, h * 0.5], [h * 0.45, h * 0.32], [h * 0.8, h * 0.26], [h * 0.95, h * 0.12], [h * 1.02, h * 0.1], [h * 1.14, h * 0.12], [h * 1.22, h * 0.02]], 9, { ...k.felt, tint: i % 2 ? 0x8a9a7c : 0x7c8f78, cell: 2 });
    // Their lamps, their poles and their other hats.
    for (let i = 0; i < 8; i++) {
      const X = -10.4 + i * 1.1;
      m.bar([X, 0.1, -20.9], [X + 0.1, 4.6, -21.3], 0.05, deco(timber), 5);
      turned(m, X + 0.1, 4.6, -21.25, [[0, 0.06], [0.1, 0.2], [0.44, 0.17], [0.6, 0.04]], 6, i % 3 ? deco({ tex: 'bellmetal', tint: k.hue.bell }) : { tint: 0xffd690, glow: 0.8, solid: false });
    }
    m.box(-6.4, 2.6, -21.2, 9.4, 0.16, 0.3, deco(timber));
    m.lamp(-7, 4.4, -19.6, k.hue.lamp, 10, 1);
    for (const [X, Z] of [[-16.7, -9], [-16.7, 9], [16.6, 9], [5, 13.4]]) k.light(m, r, X, Y - 0.5, Z, { drop: 1.5, reach: 10, power: 1, size: 1 });
    for (const [X, z, yaw] of [[-20.6, -2, Math.PI / 2], [-20.6, 12, Math.PI / 2], [20.6, 8, -Math.PI / 2], [-2, 20.6, Math.PI]] as const) k.pew(m, X, 0, z, 5, { yaw });
  },

  stopped(m, r) {
    base(m, r, { ...boards, cell: 2 });
    shell(m, r, { w: row(r, 'w', { y: 2.6, w: 3.4, h: 17, power: 1 }, { from: -8 }), e: row(r, 'e', { y: 2.6, w: 2.6, h: 14, power: 0.4 }, { to: 8 }) });
    lid(m, r);
    porches(m, r);
    four(m, r);
    // From the Creel's window, over nothing.
    deck(m, -13.4, -21.6, -10.5, -17.1, 2, { open: 'w' });
    flight(m, -7.74, 0, -19.3, 3.6, 2, Math.PI / 2);
    // Up past the bells, twice.
    flight(m, 11.4, 0, -20, 3.2, 8, Math.PI);
    deck(m, 9.6, -9.42, 13.4, -5.6, 8, { open: 'ew' });
    deck(m, -13.4, -9.42, 9.6, -5.6, 8, { open: 'ew', hung: 'ns', to: 23, each: 5.6 });
    flight(m, 11.4, 8, -5.6, 3.2, 8, Math.PI, { hung: 23 });
    deck(m, 8.6, 4.9, 13.4, 23.4, 16, { open: 'e', hung: 'w', to: 23 });
    // Every bell that ever rang a floor to move.
    const q = chance(m, 0, 0, 0, 4);
    for (const [x, z, h, y] of [[-3.5, -15, 3.2, 9], [3.5, -14, 2.4, 7.4], [-3, 0, 4.4, 11], [4.4, 2, 2.8, 7], [-4, 9, 3, 7.4], [3.4, 10.6, 4.2, 10.4], [-2.4, 18, 2.6, 6.6], [4, 20, 3.4, 9]]) {
      k.bell(m, x, y, z, h, { mute: !after(r), solid: true, yoke: h * 1.3, rod: 23 - y, tint: shade(k.hue.bell, 0.85 + q() * 0.3) });
      r.mark('bell', x, y - h, z);
      // An end of it hangs out, for whoever has the face to pull.
      // Since: it is a rope, with a sally on it.
      const end = after(r) ? deco({ tex: 'twist', tint: k.hue.string }) : deco({ tex: 'wool', tint: 0xe6dcc8 });
      m.bar([x, y - h, z], [x, 1.5, z], 0.05, end, 5);
      m.bar([x, 1.9, z], [x, 1.2, z], 0.12, after(r) ? deco({ tex: 'wool', tint: NOTE[Math.floor(q() * 5)] }) : end, 6, 0.03);
    }
    for (const p of [[-8, 9.3, -5.8], [1, 9.3, -9.2], [-3, 11, 0], [3.4, 10.5, 10.6]]) r.mark('perch', p[0], p[1], p[2]);
    for (const [i, [X, Z]] of ([[-12.4, -13], [-12.6, -3], [12.2, 1], [-12.4, 9], [12.4, 12.6], [-11.8, 22.6], [5.6, 24], [-6.6, 24.6]] as const).entries()) heap(m, X, 0, Z, (after(r) ? 1.5 : 1) + (i % 3) * 0.4, i);
    common.clutter(m, -10.6, 0, 16, 0.3, ['sack', 'sack', 'sack', 'sack', 'sack'], { n: 5, wide: 3.4, tint: 0xcfc4b0 });
    common.clutter(m, 7, 0, 24.4, 0.1, ['sack', 'basket', 'sack', 'sack'], { n: 4, wide: 3, tint: 0xcfc4b0 });
    // The ladder it was done from.
    for (const e of [-1, 1]) beam(m, [-6.6, 0, 1.2 + e * 0.45], [-4.4, 7.4, 1.2 + e * 0.45], 0.1, 0.14, timber);
    for (let i = 1; i < 12; i++) m.bar([-6.6 + i * 0.185, i * 0.62, 0.8], [-6.6 + i * 0.185, i * 0.62, 1.6], 0.04, deco(timber), 4);
    // Whose rule it is.
    ruleStone(m, r, 0, 3.4, 25.2, 9, Math.PI);
    lampHung(m, r, 0, 23, 22, 6, { reach: 15, power: 0.9 });
  },

  bellmaker(m, r) {
    base(m, r, { ...boards, cell: 1.8 });
    shell(m, r, { e: row(r, 'e', { y: 3, w: 3.2, h: 10, power: 1 }) });
    lid(m, r);
    porches(m, r);
    // The bench it stands on, mended, with its ticket.
    m.box(-1.6, 0, 1.6, 7, 1, 2, { ...timber, cell: 2 }, 'b', { ...boards });
    spot(r, 'bell', -1.6, 1.05, 1.6);
    r.mark('ticket', 0.6, 1.05, 1.4);
    // Moulds in the sand, and the crane that lifts what comes out of it.
    for (const [x, z, h] of [[-8.6, 3.4, 2], [-8.8, 8.6, 2.8]]) {
      m.box(x, 0, z, 4.4, 0.9, 4.2, plaster, 'b', { tex: 'greyfelt', tint: 0xc09a6a, solid: 'earth' });
      k.bell(m, x, 0.9 + h * 0.95, z, h, { solid: true, tint: 0xb98f5c });
    }
    beam(m, [-11.4, 13, 6], [11.4, 13, 6], 0.6, 0.7, timber);
    k.bell(m, 3.6, 9.8, 6, 2.6, { solid: true, yoke: 3, rod: 3 });
    m.box(3.6, 12.9, 6, 0.9, 1, 1.1, deco({ tex: 'iron', tint: 0x6a5c50 }));
    tube(m, [[3.9, 13, 6.6], [4.6, 6, 7], [5.6, 1.6, 8.6], [5.8, 0.1, 8.2]], 0.05, deco({ tex: 'twist', tint: k.hue.string }), { n: 5 });
    // The furnace, banked.
    m.box(8.8, 0, 10.4, 4.6, 5.2, 4.6, plaster, 'b');
    m.box(8.8, 5.2, 10.8, 2, 10, 2, plaster, 'b');
    const iron = deco({ tex: 'iron', tint: 0x6a5c50 });
    m.at(8.8, 0.7, 8.08, Math.PI, () => {
      m.poly([[-1.1, 0, 0], [1.1, 0, 0], [1.1, 1.3, 0], [0.6, 2, 0], [-0.6, 2, 0], [-1.1, 1.3, 0]], { tint: 0xf5943e, glow: 0.9, solid: false });
      for (const e of [-0.7, 0, 0.7]) m.bar([e, 0, 0.08], [e, 1.7, 0.08], 0.06, iron, 4);
      for (const e of [-1, 1]) m.box(e * 1.3, -0.2, 0.05, 0.36, 1.8, 0.36, iron);
      m.box(0, 2, 0.05, 2.4, 0.3, 0.4, iron);
    });
    for (const y of [1.4, 3.8]) m.box(8.8, y, 10.4, 4.7, 0.16, 4.7, iron, 'tb');
    m.lamp(8.8, 1.8, 6.4, 0xffa050, 11, 1.7);
    common.clutter(m, 5.2, 0, 11.6, 0.2, ['bucket', 'crate', 'sack', 'sack'], { n: 4, wide: 2.4 });
    // Boards for turning the shape of a bell out of clay: one a note, with its colour on.
    for (const [i, tint] of NOTE.entries()) {
      const s = 3.6 - i * 0.45,
        z = [-6.2, -1.9, 1.85, 5.05, 7.7][i],
        half: [number, number][] = [[0, 0], [0.5, 0], [0.44, 0.14], [0.33, 0.4], [0.28, 0.72], [0.2, 0.86], [0, 0.9]];
      m.at(-11.75, 4.4, z, Math.PI / 2, () => {
        m.poly([[-0.62 * s, -0.1, 0], [0.62 * s, -0.1, 0], [0.62 * s, 1.05 * s, 0], [-0.62 * s, 1.05 * s, 0]], deco({ ...timber, uv: 3 }));
        m.poly([...half.map(([a, b]): P => [a * s, b * s, 0.03]), ...half.slice(1, -1).reverse().map(([a, b]): P => [-a * s, b * s, 0.03])], deco({ tex: 'greyfelt', tint: 0x5a5250 }));
        m.box(0, -0.42, 0.06, 0.9, 0.24, 0.1, deco({ tex: 'greyfelt', tint }));
      });
    }
    // Its five finished ones, to be tried. There is a string for each to hang from, and a rail for the strings.
    beam(m, [-9.6, 4.3, -13.1], [-1.4, 4.3, -13.1], 0.24, 0.3, timber);
    for (const x of [-9.8, -1.2]) m.box(x, 0, -13.1, 0.4, 4.6, 0.5, { ...timber, cell: 3 }, 'b');
    for (let i = 0; i < 5; i++) r.mark('five', -8.8 + i * 1.65, 4.2, -13);
    // Half a bell, and how one gets at the inside of it.
    k.bell(m, 6.6, 5.1, -4.4, 4.6, { solid: true, tint: 0xb98f5c });
    for (const s of [-1, 1]) m.box(6.6 + s * 1.5, 0, -4.4, 0.5, 0.5, 4.6, { ...timber, cell: 3 }, 'b');
    beam(m, [2.7, 0.1, -4.4], [4.9, 5.3, -4.4], 0.8, 0.14, { ...timber, cell: 3 });
    for (let i = 1; i < 8; i++) m.box(2.72 + i * 0.27, 0.1 + i * 0.64, -4.4, 0.24, 0.1, 1, deco(timber));
    // Wool: sacks of it, by the way down to where it goes.
    common.clutter(m, 7.6, 0, -12.2, 0, ['sack', 'sack', 'sack', 'sack', 'basket'], { n: 5, wide: 3, tint: 0xcfc4b0 });
    // Drawings, on the wall over the bench, of every hat it ever hung in.
    const q = chance(m, 0, 0, 0, 9);
    for (const [x, z, yaw] of [[-3.9, 1.2, 0.2], [-2.8, 2.1, -0.4], [1.2, 2.1, 0.5]]) sheet(m, x, 1.02, z, yaw, 1.1);
    for (let i = 0; i < 6; i++) turned(m, -4.4 + i * 0.36, 1.02, 0.9 + q() * 0.2, [[0, 0.06], [0.12, 0.05], [0.14, 0.02], [0.4 + i * 0.07, 0.018]], 5, deco({ tex: i % 2 ? 'iron' : 'washedoak', tint: 0x9a8a70 }));
    k.nook(m, r, 9.4, 0, 2.4, 'stools', { s: 2.6 });
    lampHung(m, r, -1.6, 15.4, 1.6, 9.6, { reach: 13, power: 1.3 });
  },

  updraft(m, r) {
    // A square pipe of an organ, wood, banded with bell metal. The slot it speaks through is in the east, with the whole valley outside it.
    const pipe = { tex: 'washedoak', tint: 0xc9b088, solid: 'wood', cell: 4 } as const;
    base(m, r, { ...plate, cell: 2 });
    side(m, r, 'n', { coat: pipe, posts: false, rails: [] });
    // Its ears, high up, where the sun gets in.
    for (const s of ['s', 'w'] as const) side(m, r, s, { coat: pipe, posts: false, rails: [], wins: [-5, 5].map((at) => ({ at, y: 48, w: 5, h: 18, power: 0.7 })) });
    side(m, r, 'e', { coat: pipe, posts: false, rails: [], wins: [{ at: 0, y: 3, w: 12, h: 6.5, power: 1.4 }, ...[-6, 6].map((at) => ({ at, y: 24, w: 2, h: 9, power: 0.5 })), { at: 0, y: 44, w: 2.6, h: 10, power: 0.6 }] });
    for (let y = 12; y < 72; y += 12) for (const s of ['n', 's', 'w', 'e'] as const) onWall(m, r, s, () => m.box(0, y, 0.08, 22.8, 0.5, 0.16, deco({ tex: 'bellmetal', tint: k.hue.bell, cell: 6 }), 'n'));
    // The lip that splits the breath.
    m.quad([9.4, 8.4, 6.4], [9.4, 8.4, -6.4], [11.4, 13, -6.4], [11.4, 13, 6.4], { ...pipe, tint: 0xe6d2ac, double: true });
    porches(m, r);
    deck(m, -8.4, 6.9, 3.4, 11.4, 22, { open: 's' });
    deck(m, -11.4, -11.4, -4.2, -6.4, 32, { open: 'nw' });
    for (const [x, y, z] of [[-7.6, 22, 11], [2.6, 22, 11]]) beam(m, [x, y - 0.6, 7.2], [x, y - 4, z], 0.3, 0.4, deco(timber));
    beam(m, [-4.6, 31.4, -6.8], [-4.6, 28, -11.2], 0.3, 0.4, deco(timber));
    r.mark('pea', -2.7, 0, 4.4);
    r.mark('breath', 0, 0, 0);
    // The stopper, pulled up and left so: felt round a plug of wood, on two strings.
    lid(m, r, { coat: pipe });
    m.box(0, 63, 0, 17, 3, 17, { ...k.felt, cell: 4 }, 't');
    m.box(0, 66, 0, 17, 0.5, 17, { ...under, cell: 6 }, 'b');
    for (const x of [-5, 5]) trunk(m, x, 0, 66.5, 71.3, 0.35);
    deck(m, 7, -11.4, 11.4, -5.4, 50, { open: 'ne' });
    spot(r, 'ha-lint-2', 9.4, 50.1, -9);
    for (const p of [[-10.9, 16, 3], [-10.9, 26, 5], [10.9, 36, -2]]) {
      m.box(p[0], p[1] - 0.2, p[2], 1, 0.2, 2.2, timber);
      r.mark('perch', p[0], p[1] + 0.05, p[2]);
    }
    // What it is tuned to, in feet, on the wood; and strips of felt that show which way the breath is going.
    for (const [i, y] of [7, 16, 25.5, 35, 44.5].entries())
      for (const [j, s] of (['n', 's', 'w', 'e'] as const).entries()) {
        if (s === 'e' && y < 13) continue;
        const u = -7.6 + ((i * 5 + j * 3.3) % 9) * 1.8,
          at: P = s === 'n' ? [u, y, -11.3] : s === 's' ? [u, y, 11.3] : s === 'w' ? [-11.3, y, u] : [11.3, y, u];
        if (s === 's' && y > 20 && y < 27) continue;
        r.mark('strip', ...at);
        const [dx, dz] = [s === 'w' ? 0.2 : s === 'e' ? -0.2 : 0, s === 'n' ? 0.2 : s === 's' ? -0.2 : 0];
        m.bar(at, [at[0] + dx, y + 0.1, at[2] + dz], 0.07, deco({ tex: 'bellmetal', tint: k.hue.bell }), 5);
      }
    // The corners of it are pinned with long keys, one above another.
    for (const [x, z] of [[-11.3, -11.3], [11.3, -11.3], [-11.3, 11.3], [11.3, 11.3]]) for (let y = 0; y < 60; y += 23.6) m.box(x, y, z, 0.9, 23.3, 0.9, { ...timber, solid: false, cell: 6 }, 'tb');
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) {
      const y = 28 + i * 2.6;
      turned(m, s * 4.4, y, -11.55, [[0, 0.01], [0.02, 0.34 - i * 0.02], [0.06, 0.34 - i * 0.02]], 9, deco({ tint: 0x3a2f2c }), { turn: 0 });
    }
    m.lamp(0, 14, 0, k.hue.day, 18, 0.5);
    m.lamp(0, 40, 0, k.hue.day, 20, 0.4);
  },
};
export default shapes;
