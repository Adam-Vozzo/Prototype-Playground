/** The lower storeys: the Vergers' Walk, the Gallery of Stopped Bells, the Bell-Maker's and the Breath. */
import type { Shapes } from '../../types';
import { base, beam, boards, chance, deck, deco, flight, four, k, lampHung, lid, onWall, plaster, plate, porches, row, shade, shell, side, spot, timber, trunk, under, type P } from './office';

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
      k.bell(m, x, y, z, h, { mute: true, solid: true, yoke: h * 1.3, rod: 23 - y, tint: shade(k.hue.bell, 0.85 + q() * 0.3) });
      r.mark('bell', x, y - h, z);
      // An end of it hangs out, for whoever has the face to pull.
      m.bar([x, y - h, z], [x, 1.5, z], 0.05, deco({ tex: 'wool', tint: 0xe6dcc8 }), 5);
      m.bar([x, 1.9, z], [x, 1.2, z], 0.12, deco({ tex: 'wool', tint: 0xe6dcc8 }), 6, 0.03);
    }
    for (const p of [[-8, 9.3, -5.8], [1, 9.3, -9.2], [-3, 11, 0], [3.4, 10.5, 10.6]]) r.mark('perch', p[0], p[1], p[2]);
    // Whose rule it is.
    k.hush(m, 0, 3.4, 25.2, 9, Math.PI);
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
    m.box(8.8, 0, 10.4, 4.6, 5.2, 4.6, plaster, 'b');
    m.box(8.8, 5.2, 10.8, 2, 10, 2, plaster, 'b');
    m.lamp(8.8, 1.6, 7.4, 0xffb066, 9, 1.2);
    k.nook(m, r, 8.6, 0, -9.6, 'bells', { s: 3.4 });
    k.slippers;
    lampHung(m, r, -1.6, 15.4, 1.6, 9.6, { reach: 13, power: 1.3 });
  },

  updraft(m, r) {
    // A square pipe of an organ, wood, banded with bell metal. The slot it speaks through is in the east, with the whole valley outside it.
    const pipe = { tex: 'limewood', tint: 0xc9b088, solid: 'wood', cell: 4 } as const;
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
    m.lamp(0, 14, 0, k.hue.day, 18, 0.5);
    m.lamp(0, 40, 0, k.hue.day, 20, 0.4);
  },
};
export default shapes;
