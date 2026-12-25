/** The way in from the town and the way out to the sky: Mooring Head, the Narthex, the Refectory, the Ringing Lock, the Crown Stair. */
import type { Shapes } from '../../types';
import { laced } from '../../../player/holds';
import { NOTE, after, ascent, banner, base, beam, boards, boots, bootRows, chance, cheer, corona, deck, deco, flight, four, furl, k, lampHung, lid, onWall, pennant, plaster, plate, porch, porches, quilt, rail, row, ruleStone, shade, sheet, shell, side, spot, timber, tube, turned, type Kit, type Mason, type P } from './office';

/** Timbers of the Crown's stair: on 12 m of the world, from the mooring's stage to the slates. */
const tower = (m: Mason, xs: number[], zs: number[], y0: number, y1: number, o: { skip?: (x: number, z: number) => boolean; ties?: number[]; braces?: boolean } = {}) => {
  for (const x of xs) for (const z of zs) if (!o.skip?.(x, z)) m.box(x, y0, z, 1, y1 - y0, 1, { ...timber, cell: 5 }, 'tb');
  for (const y of o.ties ?? []) {
    for (const z of zs) for (let i = 1; i < xs.length; i++) beam(m, [xs[i - 1] + 0.5, y, z], [xs[i] - 0.5, y, z], 0.5, 0.6, timber);
    for (const x of xs) for (let i = 1; i < zs.length; i++) beam(m, [x, y, zs[i - 1] + 0.5], [x, y, zs[i] - 0.5], 0.5, 0.6, timber);
  }
};

const shapes: Shapes = {
  moorhead(m, r) {
    const Y = 1;
    // The stage, round the eye of the still heddle: through it, a very long way down, is home.
    deck(m, -15.4, -15.4, -12.6, -12.6, Y, { open: 'ns' });
    deck(m, -8.8, -15.4, 15.4, -12.6, Y, { open: 'nse' });
    deck(m, -15.4, -12.6, 15.4, -5.4, Y, { open: 'nse' });
    deck(m, -15.4, -5.4, -9.4, 5.4, Y, { open: 'ns' });
    deck(m, -1, -5.4, 13.2, 6.2, Y, { open: 'nse' });
    deck(m, 13.2, -5.4, 15.4, 2.4, Y, { open: 'nw' });
    deck(m, 13.2, 6.2, 15.4, 11, Y, { open: 'ws' });
    deck(m, -15.4, 5.4, -1, 6.2, Y, { open: 'nse', joist: false });
    deck(m, -15.4, 6.2, 13.2, 11, Y, { open: 'ne' });
    rail(m, [[-9.4, Y, -5.2], [-9.4, Y, 5.2]]);
    rail(m, [[-9.4, Y, 5.6], [-1, Y, 5.6]]);
    rail(m, [[-1, Y, 5.2], [-1, Y, -5.2]]);
    rail(m, [[-1, Y, -5.6], [-9.4, Y, -5.6]]);
    rail(m, [[-15.2, Y, 10.8], [15, Y, 10.8]]);
    rail(m, [[-15.2, Y, -14], [-15.2, Y, 10.8]]);
    side(m, r, 'n', { to: 4.6, coat: boards, rails: [4.4], posts: false });
    porch(m, r, 'ha-moor');
    for (const q of [r.doors['ha-moor'], r.doors['ha-1']]) {
      // Doorsteps, let into the stage.
      const flat = q.face === 'n',
        put = (from: number, to: number, y: number) => {
          const mid = (from + to) / 2;
          m.box(flat ? q.at[0] : 16 - mid, y - 0.34, flat ? -16 + mid : q.at[2], flat ? 3.74 : to - from, 0.34, flat ? to - from : 3.74, boards, 'b');
        };
      if (flat) deck(m, -12.6, -15.4, -8.8, -12.6, 0.001, { open: 'nsew', joist: false, lip: false });
      else deck(m, 13.2, 2.4, 15.4, 6.2, 0.001, { open: 'nsew', joist: false, lip: false });
      put(0.62, 2.4, 0.02);
      put(2.4, flat ? 2.9 : 2.6, 0.35);
      put(flat ? 2.9 : 2.6, flat ? 3.4 : 2.8, 0.68);
    }
    // Its two staves come up through the stage, and end in a beam, and a string of the office is tied to that.
    for (const x of [-14.2, -7.2]) m.box(x, 0, -14.55, 1.4, 13, 1.4, { ...timber, cell: 4 }, 'b');
    beam(m, [-15.2, 13.4, -14.4], [15, 13.4, -14.4], 1.2, 1.3, timber);
    k.strings(m, [-6, Y, -14.4], [0.6, Y, -14.4], 11.6, { each: 1.1, r: 0.03, rails: false });
    // The front of the building: a gable, a door, and the rule.
    side(m, r, 'e', { to: 17, posts: false, rails: [] });
    porch(m, r, 'ha-1');
    onWall(m, r, 'e', () => {
      m.poly([[-15.4, 17, 0], [15.4, 17, 0], [4.3, 25.4, 0]], { ...plaster, cell: 4 });
      for (const [a, b] of [[[-15.4, 17, 0.2], [4.3, 25.6, 0.2]], [[4.3, 25.6, 0.2], [15.4, 17, 0.2]]] as [P, P][]) beam(m, a, b, 0.6, 0.6, timber);
      for (const x of [-3, 11.6]) m.box(x, 0, 0.3, 1, 17, 0.6, { ...timber, cell: 5 }, 'nb');
      k.lancet(m, null, 7.9, 9.6, 0.04, 2, 6, { sill: true, pool: 0, power: 0.6 });
      k.lancet(m, null, 0.7, 9.6, 0.04, 2, 6, { sill: true, pool: 0, power: 0.6 });
    });
    ruleStone(m, r, 14.9, 6, 4.3, 8, -Math.PI / 2);
    // The feet of the Crown's stair, and a way up it that nobody recommends.
    tower(m, [2, 14], [-14, -2], Y, 28, { ties: [11.4, 21, 27.6], skip: (x, z) => x === 14 && z === -2 });
    m.box(14.6, Y, -2, 1.4, 27, 1, { ...timber, cell: 5 }, 'tb');
    ascent(m, r, 8, -8, [Y, 11, 18.4, 24], laced, { rope: true });
    k.sally(m, 8, 27.95, -8, 5.4);
    r.mark('rope', 8, 23, -8);
    spot(r, 'ha-lint-1', -12.4, Y + 0.05, 8.4);
    for (const p of [[-11, 14.3, -14.4], [4, 14.3, -14.4]]) r.mark('perch', p[0], p[1], p[2]);
    m.lamp(-10, 5, -8, k.hue.day, 12, 0.4);
    // It has been a landing stage: posts to tie up to, in mittens, and what people were asked to leave outside.
    for (const [x, z] of [[-14.2, -8], [-14.2, 0], [-14.2, 7], [-6, 9.6], [4, 9.6], [11, 9.6]]) {
      turned(m, x, Y, z, [[0, 0.42], [0.2, 0.32], [0.9, 0.28], [1.05, 0.46], [1.25, 0.44], [1.35, 0.2]], 9, { ...timber, solid: 'wood', cell: 2 });
      turned(m, x, Y + 0.42, z, [[0, 0.36], [0.3, 0.38], [0.36, 0.3]], 9, deco({ tex: 'greyfelt', tint: k.hue.plum }));
    }
    for (let j = 0; j < 4; j++) tube(m, Array.from({ length: 13 }, (_, i): P => [-12.2 + Math.sin(i * 0.5236) * (0.85 - j * 0.06), Y + 0.08 + j * 0.13, 1.6 + Math.cos(i * 0.5236) * (0.85 - j * 0.06)]), 0.075, deco({ tex: 'twist', tint: k.hue.string }), { n: 5, caps: false });
    for (const [i, [x, z, w, h]] of ([[3.6, 8.4, 1.5, 0.8], [5.2, 8.7, 1.1, 0.7], [4.2, 8.5, 1, 0.55]] as const).entries()) m.box(x, i === 2 ? Y + 0.8 : Y, z, w, h, 0.8, { tex: 'crate', tint: [0xb0805c, 0x9a8a70, 0xa86a6a][i], solid: 'wood', cell: 2 }, 'b');
    bell(m, -7.4, Y, 8.6, after(r));
    k.pew(m, 9, Y, 9.9, 4.6, { yaw: Math.PI });
    boots(m, 12.2, Y, 0.9, 1.6, 1, 0xc79a6c, 1);
    boots(m, 12.4, Y, 7.6, 1.5, 0.8, 0x9a8078);
    // In the wind that hasn't come: flags of all five notes, from the beam to the gable.
    const line = (t: number): P => [-7 + t * 22.4, 14.6 + t * 5.4 - Math.sin(t * Math.PI) * 2.6, -14.2 + t * 6];
    tube(m, Array.from({ length: 13 }, (_, i) => line(i / 12)), 0.035, deco({ tint: k.hue.string }), { n: 4, caps: false });
    for (let i = 1; i < 14; i++) {
      const [x, y, z] = line(i / 14);
      m.tri([x - 0.4, y - 0.02, z], [x, y - 1.05, z + 0.12], [x + 0.4, y + 0.06, z], { ...deco({ tex: 'greyfelt', tint: NOTE[i % 5], uv: 1, double: true }), sway: true });
    }
  },

  narthex(m, r) {
    base(m, r);
    const low = { y: 3, w: 3.4, h: 15, power: 0.9 },
      high = { y: 22.9, w: 2.2, h: 3.9, power: 0.5 };
    shell(m, r, { w: row(r, 'w', low), s: [...row(r, 's', low), ...row(r, 's', high)] }, { rails: [1.15, 23.15] });
    lid(m, r);
    porches(m, r);
    four(m, r);
    const Y = 22,
      top = 27.3;
    // Up here: where one takes one's boots off.
    deck(m, -17.4, -15.4, -9, 2, Y, { open: 'nws', hung: 'e', to: top });
    deck(m, -17.4, 2, -8, 15.4, Y, { open: 'nsew' });
    // A floor cast like a bell, right across the way. In slippers, or by the beam.
    deck(m, -8, 2, 13.4, 15.4, Y, { open: 'sew', coat: plate, hung: 'n', to: top });
    deck(m, 13.4, -10.4, 17.4, 15.4, Y, { open: 'se', hung: 'n', to: top });
    m.box(2.2, Y - 0.45, -7.4, 22.6, 0.6, 0.6, timber);
    for (const x of [-3, 2.2, 7.4]) hang(m, x, Y + 0.1, -7.4, top);
    k.slippers(m, -17.4, Y, 5.4, 5.6, 3.6, { yaw: Math.PI / 2 });
    k.slippers(m, -13, Y, 15.4, 7, 3.6, { yaw: Math.PI });
    r.mark('slippers', -16, Y, 5.4);
    r.mark('slippers', -13, Y, 14);
    r.mark('stall', -12.6, Y, -12.6, Math.PI / 4);
    k.runner(m, [[-15, Y, -3.7], [-12.2, Y, -3.7]], 2.4);
    k.runner(m, [[-11, Y, -4.9], [-11, Y, 9]], 2.4);
    rail(m, [[-9.1, Y, 1.4], [-9.1, Y, -6.6]]);
    // Down, along the north wall, to where the boots are.
    flight(m, 13.4, 2, -13.4, 3.6, 20, Math.PI / 2, { pitch: 0.4, foot: 0 });
    m.box(13.7, 0, -4.7, 7.4, 2, 21.4, { ...plaster, foot: 0.3 }, 'nb', { ...boards });
    flight(m, 7.3, 0, 1.3, 4, 2, -Math.PI / 2, { foot: 0 });
    k.strings(m, [-7, 0, 2.3], [8, 0, 2.3], 21, { each: 1.25, hold: 4, r: 0.03 });
    r.mark('string', 0.5, 0, 2.3);
    // There are more boots than slippers. They are all down here, in pairs, by people who meant to be back.
    // Since: some of them are.
    const gone = after(r) ? 0.86 : 0.18;
    bootRows(m, -9.3, 0, 14.6, 14.4, 4, Math.PI, 1, gone);
    bootRows(m, 8.7, 0, 14.6, 15, 3, Math.PI, 2, gone);
    bootRows(m, -3, 0, 5.6, 20, 2, 0, 3, after(r) ? 0.95 : 0.4);
    boots(m, -14.6, Y, -2.2, -1.4, 1.1, 0xc79a6c, 1);
    boots(m, -13.7, Y, -1.8, 2.2, 0.8, 0x9a8078);
    for (const [i, x] of [-8.4, 7.6].entries()) banner(m, x, 19.6, 14.7, 2.6, 11, Math.PI, cheer(r, i * 2, k.hue.plum));
    // Its slabs, ringed like targets for a boot.
    for (let i = 0; i < 4; i++) for (const z of [5.2, 10.8]) for (const [R, w] of [[2.2, 0.12], [1.3, 0.1]]) {
      const n = 14,
        at = (a: number, q: number): P => [-5.2 + i * 5.3 + Math.sin(a) * q, Y + 0.02, z + Math.cos(a) * q];
      for (let j = 0; j < n; j++) m.quad(at((j / n) * 6.2832, R), at(((j + 1) / n) * 6.2832, R), at(((j + 1) / n) * 6.2832, R - w), at((j / n) * 6.2832, R - w), deco({ tex: 'bellmetal', tint: 0x7c6a44, cell: 99 }));
    }
    // A desk for whoever minded them.
    m.box(-11, 0, -3, 4.6, 1.1, 1.8, { ...timber, cell: 2 }, 'b');
    spot(r, 'ha-page-narthex', -11.6, 1.15, -3);
    for (const p of [[-4, 0, 10], [-13, 0, 10], [-13, 0, -9], [3, 0, -8]]) r.mark('low', p[0], p[1], p[2]);
    for (const p of [[-12, Y, 6], [-4, Y, 9], [9, Y, 9], [-4, Y, 9]]) r.mark('walk', p[0], p[1], p[2]);
    lampHung(m, r, -13, 27.4, -4, 2.2, { reach: 12, power: 1.1 });
    lampHung(m, r, 14, 21.2, -4, 12, { reach: 14, power: 1 });
  },

  refectory(m, r) {
    base(m, r, { ...boards, cell: 1.6 });
    shell(m, r, { w: row(r, 'w', { y: 2.4, w: 3.2, h: 11, power: 1 }), n: row(r, 'n', { y: 4, w: 2.6, h: 8, power: 0.6 }) });
    lid(m, r);
    porches(m, r);
    four(m, r);
    // Two tables, laid. One of the Four goes up through the first, and has been set a place.
    k.table(m, -4.2, 0, 2, 18);
    k.table(m, -2, 0, -5.4, 20);
    // Dishes under covers. The covers are bells, with their tongues out.
    const q = chance(m, 0, 0, 0, 31);
    for (const [x0, z, n] of [[-11, 2, 6], [-9.8, -5.4, 7]]) for (let i = 0; i < n; i++) {
      const s = 0.42 + q() * 0.3;
      const [X, Z, tint] = [x0 + i * 2.5 + q() * 0.6, z + (q() - 0.5) * 0.14, shade(k.hue.bell, 0.85 + q() * 0.3)];
      if (i === 3) continue;
      if (!after(r)) k.bell(m, X, 0.9 + s, Z, s, { solid: false, tint });
      else {
        // It was pie. It has kept.
        turned(m, X, 0.92, Z, [[0, s * 0.5], [0.1, s * 0.6], [0.14, s * 0.56], [0.2, s * 0.3], [0.22, 0.02]], 9, deco({ tex: 'plaster', tint: 0xd99a4e }));
        m.lamp(X, 1.6, Z, 0xffc070, 2.4, 0.25);
      }
    }
    corona(m, r, -8.4, 7, -1.7, 2.1, 8.4, { reach: 14, power: 1.2 });
    corona(m, r, 4.4, 7, -1.7, 2.1, 8.4, { reach: 14, power: 1.2 });
    // Somebody used to read aloud from here while the others ate.
    k.column(m, 14, 0, 6.4, 1, 2.2, { head: false });
    turned(m, 14, 2, 6.4, [[0, 0.6], [0.5, 1.5], [0.7, 1.55]], 8, { ...timber, solid: 'wood', cell: 3 }, { caps: 'top', turn: Math.PI / 8 });
    for (let i = 0; i < 6; i++) {
      const [a, b] = [0, 1].map((j): [number, number] => [(i + j) * (Math.PI / 4) + Math.PI / 8 + 0.4, 1.5]).map(([t, R]): P => [14 - Math.sin(t) * R, 2.7, 6.4 + Math.cos(t) * R]);
      m.quad(a, b, [b[0], 3.7, b[2]], [a[0], 3.7, a[2]], { ...timber, double: true, cell: 2 });
    }
    beam(m, [14, 0.2, 9.2], [14, 2.6, 7.8], 1, 0.16, timber);
    m.quad([12.7, 3.6, 6.9], [12.7, 3.6, 5.9], [13.2, 4, 5.9], [13.2, 4, 6.9], { ...timber, double: true, solid: false });
    sheet(m, 12.95, 3.83, 6.4, Math.PI / 2, 0.9);
    turned(m, 14, 6.3, 6.4, [[0, 1.9], [0.2, 1.95], [0.9, 0.7], [1.6, 0.1]], 8, { ...timber, cell: 3 }, { turn: Math.PI / 8 });
    m.box(15.4, 2.7, 6.4, 0.3, 3.7, 1.6, { ...timber, cell: 3 }, 'b');
    m.box(16.8, 6.4, 6.4, 2.4, 0.3, 0.4, deco(timber));
    // The hatch: an oven that is kept warm because nobody has said not to.
    m.box(-15.2, 0, 10.2, 4.4, 5.6, 3, { ...plaster, cell: 3 }, 'b');
    m.box(-15.2, 5.6, 10.6, 2, 10, 2, { ...plaster, cell: 4 }, 'b');
    m.at(-15.2, 0.9, 8.68, Math.PI, () => {
      m.poly([[-0.9, 0, 0], [0.9, 0, 0], [0.9, 1, 0], [0.5, 1.6, 0], [-0.5, 1.6, 0], [-0.9, 1, 0]], { tint: 0xf08a3c, glow: 0.85, solid: false });
      for (const e of [-1, 1]) m.box(e * 1.05, -0.2, 0.05, 0.3, 1.4, 0.3, deco({ tex: 'iron', tint: 0x6a5c50 }));
      m.box(0, 1.6, 0.05, 1.8, 0.24, 0.34, deco({ tex: 'iron', tint: 0x6a5c50 }));
      m.box(0, -0.3, 0.3, 2.6, 0.2, 0.7, { ...timber, cell: 9 });
    });
    m.lamp(-15.2, 1.6, 7.2, 0xffa050, 8, 1.3);
    // Every spoon in the place, each in its sock.
    m.box(-8.4, 5.4, 11.3, 9, 0.24, 0.4, timber);
    for (let i = 0; i < 17; i++) {
      const X = -12.5 + i * 0.51,
        L = 0.7 + q() * 0.5;
      m.bar([X, 5.4, 11], [X, 5.4 - L, 11], 0.03, deco({ tex: 'bellmetal', tint: k.hue.bell }), 4);
      turned(m, X, 5.4 - L - 0.36, 11, [[0, 0.05], [0.1, 0.15], [0.3, 0.13], [0.4, 0.05]], 6, deco({ tex: 'greyfelt', tint: i % 5 ? k.hue.felt : k.hue.plum }));
    }
    for (const [i, x] of [-11.4, -9.6, -7.6].entries()) k.bell(m, x, 1.2 + 0.9 + i * 0.14, 10.8, 0.9 + i * 0.14, { mute: false, solid: false, tint: 0xb98f5c });
    k.runner(m, [[6.3, 0, 9.4], [6.3, 0, -1.7]], 2);
    k.runner(m, [[5.3, 0, -2.7], [15.4, 0, -2.7]], 2);
    // Where it is allowed to lie down: a rail with felt on it all round.
    tube(m, [[10.8, 4.6, -6], [14.4, 4.6, -5.8], [17.6, 4.6, -6]], 0.06, deco({ tex: 'bellmetal', tint: k.hue.bell }), { n: 5 });
    for (let i = 0; i < 4; i++) m.quad([15.4 + i * 0.5, 0.3, -6 + (i % 2) * 0.22], [15.9 + i * 0.5, 0.3, -6 + ((i + 1) % 2) * 0.22], [15.9 + i * 0.5, 4.6, -6 + ((i + 1) % 2) * 0.1], [15.4 + i * 0.5, 4.6, -6 + (i % 2) * 0.1], deco({ tex: 'greyfelt', tint: k.hue.plum, double: true, uv: 2 }));
    banner(m, 17.7, 13.6, 3, 2.4, 7, -Math.PI / 2, cheer(r, 1, k.hue.plum));
    banner(m, 17.7, 13.6, -8.6, 2.4, 5.4, -Math.PI / 2, cheer(r, 3, 0xb09a78));
    r.mark('hob', 5.4, 0, 2.6, -Math.PI / 2);
    spot(r, 'ha-page-refectory', 3.6, 0.95, -5.4);
    r.mark('bed', 14.4, 0, -9.4, 0);
    m.box(10.8, 0, -8.8, 0.3, 4.4, 5.6, { ...timber, cell: 2 }, 'b');
    lampHung(m, r, 14.2, 15.4, -8.6, 11, { reach: 9, power: 1.3 });
    m.box(-9, 0, 10.6, 10, 1.2, 1.4, { ...timber, cell: 2 }, 'b');
    lampHung(m, r, -4, 15.4, -2, 9.6, { reach: 13, power: 1.1, size: 1.6 });
    r.mark('kettle', -6, 1.2, 10.6);
  },

  cardlock(m, r) {
    base(m, r, { ...boards, cell: 1.6 });
    shell(m, r, { w: row(r, 'w', { y: 1.4, w: 3.6, h: 10, power: 1 }), e: [{ at: -4, y: 1.4, w: 3.6, h: 10, power: 0.6 }] });
    lid(m, r);
    porches(m, r, ['ca-lock']);
    // A door with no handle, and a bell for an ear.
    porch(m, r, 'ca-lock', { mat: 3 });
    k.bell(m, -2.4, 4.6, -11, 1.1, { solid: false, rod: 1 });
    r.mark('ear', -2.4, 3.6, -11);
    r.mark('bed', 7.2, 0, -8.6, -Math.PI / 2);
    lampHung(m, r, 6.6, 15.4, -8.4, 11.4, { reach: 9, power: 1.2 });
    // Nobody is to make a noise at the ear by accident.
    quilt(m, -7, 11, -11.7, 5, furl(r, 6.6), 0, undefined, 1);
    quilt(m, 6.2, 13.4, -11.7, 6, furl(r, 6), 0, undefined, 2);
    quilt(m, 9.7, 11.4, -9.4, 3.8, furl(r, 6), -Math.PI / 2, 0xa8a0a4, 3);
    // What the ear pulls: over two wheels, to a weight that is the bolt.
    for (const [a, b] of [[[-2.4, 5.6, -11], [-2.4, 13, -11]], [[-2.4, 13, -11], [4, 13, -11]], [[4, 13, -11], [4, 7.4, -11]]] as [P, P][]) m.bar(a, b, 0.045, deco({ tint: k.hue.string }), 4);
    for (const x of [-2.4, 4]) {
      m.at(x, 13, -11.1, 0, () => m.poly(Array.from({ length: 12 }, (_, i): P => [Math.sin(-i * 0.5236) * 0.5, Math.cos(-i * 0.5236) * 0.5, 0.06]), deco({ tex: 'bellmetal', tint: k.hue.bell })));
      m.box(x, 12.8, -11.5, 0.3, 0.4, 0.8, deco(timber));
    }
    turned(m, 4, 6.2, -11, [[0, 0.3], [0.1, 0.42], [0.9, 0.42], [1.1, 0.1]], 9, deco({ tex: 'iron', tint: 0x8c8068 }));
    m.box(1.3, 4.9, -11.6, 7, 0.4, 0.3, deco({ tex: 'iron', tint: 0x8c8068 }));
    // Whoever kept it had a shelf, a stool, and one cup.
    m.box(9.2, 1.1, 0.6, 1.2, 0.14, 4, { ...timber, cell: 2 });
    for (const z of [-1, 2.2]) m.box(9.3, 0, z, 0.9, 1.1, 0.14, { ...timber, cell: 2 }, 'b');
    turned(m, 9.1, 1.24, 1.6, [[0, 0.1], [0.2, 0.14]], 7, deco({ tex: 'plaster', tint: 0xf2ead6 }), { caps: false });
    for (let i = 0; i < 3; i++) sheet(m, 9.1, 1.25, -0.9 + i * 0.75, Math.PI / 2 + i * 0.2, 0.7);
    k.nook(m, r, 6.4, 0, 1.6, 'stools', { s: 1.7 });
    k.runner(m, [[8, 0, 9.3], [-4.7, 0, 9.3]], 2.2);
    // It is a bridge: its two rails go on into the card at the north end.
    for (const x of [-8.6, 8.6]) m.box(x, 0, x < 0 ? 0 : -2.4, 0.5, 0.3, x < 0 ? 22.7 : 17.8, timber, 'b');
  },

  crownstair(m, r) {
    r.outlook();
    r.daylight();
    r.floor({ ...boards, cell: 2 });
    const xs = [-12, 0, 12];
    tower(m, xs, xs, 0, 79.8, { skip: (x, z) => !x && !z, ties: [12, 44, 56, 68, 78] });
    // Boards where there still are boards: the north side whole, and of the others what the wind has left.
    side(m, r, 'n', { posts: false, rails: [], coat: { ...boards, cell: 4 } });
    porches(m, r);
    for (const s of ['s', 'w', 'e'] as const)
      onWall(m, r, s, () => {
        const q = chance(m, 0, 0, 0, s.charCodeAt(0));
        m.box(0, 0, 0.1, 26.8, 1.3, 0.2, boards, 'nb');
        for (let i = 0; i < 9; i++)
          for (const u of [-6.7, 6.7]) {
            if (q() < 0.45) continue;
            const y = 3 + i * 8.6 + q() * 2;
            m.box(u, y, 0, 13, 2.6 + q() * 3.6, 0.16, { ...boards, tint: shade(boards.tint!, 0.8 + q() * 0.3), cell: 5 });
          }
      });
    // What is left of the slates it goes up through.
    for (const [x0, z0, x1, z1] of [[-13.4, -13.4, 13.4, -4], [-13.4, -4, -3, 13.4], [6, -4, 13.4, 13.4]]) deck(m, x0, z0, x1, z1, 79.9, { lip: false, joist: false });
    // The hole out of the window, and the rope in it.
    beam(m, [-11.6, 8, 6], [-0.4, 8, 6], 0.4, 0.5, timber);
    beam(m, [-6, 8, 0], [-6, 8, 12], 0.3, 0.4, timber);
    k.sally(m, -6, 7.8, 6, 7.7);
    rail(m, [[-7.8, 0, 4], [-7.8, 0, 8]], false);
    // Out of the wind of the one on to the wind of the other.
    ascent(m, r, 6, -6, [0, 8, 16, 24], laced, { north: 7.4 });
    deck(m, -13.4, -13.4, 0.46, 0.4, 24, { open: 'nw' });
    ascent(m, r, -6, -6, [24, 28.7, 33.4, 38], laced, { north: 7.4 });
    deck(m, 8, 9, 13.4, 13.4, 34, { open: 'es' });
    spot(r, 'ha-lint-3', 11.6, 34.1, 11.4);
    deck(m, 1.6, -13.4, 6, -9.8, 40.4, { open: 'n', hung: 's', to: 55.6 });
    r.mark('pim', 4, 40.4, -11.6, -Math.PI / 2);
    for (const p of [[0, 52.4, 6], [0, 65.4, -6], [12, 52.4, 4]]) r.mark('perch', p[0], p[1], p[2]);
    // Where the wind would show, if there were any: strips on every corner that sticks out.
    for (const [i, [x, y, z]] of ([[-12.6, 43, -12.6], [12, 55, 12.6], [-12.6, 62, 12.6], [12.6, 36, 12.6], [0.6, 24.6, 12.6], [-12.6, 16, 12.6], [12.6, 70, -12.6], [-12.6, 76, -12.6]] as P[]).entries()) {
      m.bar([x * 0.96, y, z * 0.96], [x, y, z], 0.05, deco(timber), 4);
      pennant(m, x * 0.98, y, z * 0.98, 2.2 + (i % 3) * 0.6, x > 0 ? Math.PI - 0.5 : 0.5, NOTE[i % 5]);
    }
    // Pim's: a seat, a box to put one's feet on, and tea for nobody else.
    k.pew(m, 5.2, 40.4, -12.6, 1.7, { kneeler: false });
    m.box(2.6, 40.4, -12.8, 0.8, 0.5, 0.6, { tex: 'crate', tint: 0xa89070, solid: 'wood', cell: 2 }, 'b');
    turned(m, 2.6, 40.9, -12.8, [[0, 0.13], [0.16, 0.16], [0.26, 0.07]], 7, deco({ tex: 'bellmetal', tint: k.hue.bell }));
    k.light(m, r, 5.6, 44.4, -13, { drop: 1.2, reach: 9, power: 1.2, size: 0.9 });
    // Arrows, in chalk, by somebody who went first.
    for (const [x, y, z, up] of [[3.2, 1.6, -13.24, 1], [-7.6, 25.6, -13.24, 1]] as const) {
      const chalk = deco({ tint: 0xf4eee0 });
      m.quad([x - 0.07, y, z], [x + 0.07, y, z], [x + 0.07, y + 0.9, z], [x - 0.07, y + 0.9, z], chalk);
      m.tri([x - 0.32, y + 0.8 * up, z], [x + 0.32, y + 0.8 * up, z], [x, y + 1.25 * up, z], chalk);
    }
    for (const [y, n] of [[10, 1], [30, 0.7], [50, 0.6]]) m.lamp(0, y, 0, 0xd8dccf, 20, n * 0.5);
  },
};
/** The one thing out here that may be rung, and what it wears. */
const bell = (m: Mason, x: number, y: number, z: number, bare: boolean) => {
  for (const s of [-1, 1]) m.box(x + s * 0.8, y, z, 0.24, 2.6, 0.3, { ...timber, cell: 2 }, 'b');
  m.box(x, y + 2.5, z, 2.2, 0.26, 0.36, { ...timber, cell: 2 });
  k.bell(m, x, y + 2.4, z, 0.9, { mute: !bare, solid: false });
  // Its muffler; and since, that hangs on the post.
  if (bare) return void m.bar([x + 0.8, y + 2.2, z + 0.2], [x + 0.85, y + 0.9, z + 0.24], 0.13, deco({ tex: 'wool', tint: 0xc87f86 }), 6);
  turned(m, x, y + 1.42, z, [[0, 0.5], [0.5, 0.44], [0.8, 0.3]], 9, deco({ tex: 'wool', tint: 0xc87f86 }), { caps: false });
};
const hang = (m: Mason, x: number, y: number, z: number, to: number) => {
  m.bar([x, y - 0.6, z], [x, to, z], 0.045, deco({ tint: k.hue.string }), 4);
  m.hold([x, y + 0.4, z], [x, to - 0.5, z], 'pole');
};
export default shapes;
export type { Kit };
