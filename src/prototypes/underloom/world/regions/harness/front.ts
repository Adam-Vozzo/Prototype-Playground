/** The way in from the town and the way out to the sky: Mooring Head, the Narthex, the Refectory, the Ringing Lock, the Crown Stair. */
import type { Shapes } from '../../types';
import { tilted } from '../../kits/line';
import { sheds } from './eaves';
import { register } from './last';
import { hour, walnut } from './hours';
import { narthex } from './narthex';
import { laced } from '../../../player/holds';
import { NOTE, after, ascent, banner, base, beam, boards, boots, chance, cheer, deck, deco, four, furl, k, lampHung, lid, onWall, pennant, plaster, porch, porches, quilt, rail, row, ruleStone, shade, sheet, shell, side, spot, timber, tube, turned, under, type Coat, type Kit, type Mason, type P } from './office';

/** Timbers of the Crown's stair: on 12 m of the world, from the mooring's stage to the slates. */
const tower = (m: Mason, xs: number[], zs: number[], y0: number, y1: number, o: { skip?: (x: number, z: number) => boolean; ties?: number[]; braces?: boolean } = {}) => {
  const post = { ...timber, tint: 0x926b4a, cell: 5 };
  for (const x of xs) for (const z of zs) if (!o.skip?.(x, z)) m.box(x, y0, z, 1, y1 - y0, 1, post, 'tb');
  for (const y of o.ties ?? []) {
    for (const z of zs) for (let i = 1; i < xs.length; i++) beam(m, [xs[i - 1] + 0.5, y, z], [xs[i] - 0.5, y, z], 0.5, 0.6, post);
    for (const x of xs) for (let i = 1; i < zs.length; i++) beam(m, [x, y, zs[i - 1] + 0.5], [x, y, zs[i] - 0.5], 0.5, 0.6, post);
  }
};

const shapes: Shapes = {
  moorhead(m, r) {
    const Y = 1;
    sheds(m);
    r.mark('spawn.ha-moor', -10.63, 1.04, -12.02, 0.94);
    r.mark('spawn.ha-1', 12.64, 1.04, 4.29, -1.92);
    r.mist(0, 12, 0, 32, 28, 32, 0x70535a, 0.003);
    // A red towline comes off the bitt, takes a turn round the eye
    // and leads a traveller from the town to the padded door.
    const tow = deco({ tex: 'twist', tint: 0xf05426, glow: 0.71 });
    const path: P[] = [[-12.68, 1.68, -14.4], [-12.6, 1.09, -12.4], [-11.8, 1.09, -10.6], [-10, 1.09, -8.8], [-7.25, 1.09, -7.36], [-2, 1.09, -7.02], [0.25, 1.09, -5.8], [0.94, 1.09, -4.6], [1.78, 1.09, 1], [2.92, 1.09, 3.7], [4.4, 1.09, 4.96], [9.9, 1.09, 5.3], [11.3, 1.09, 6.2], [11.56, 1.14, 8.21], [11.58, 2.36, 9.6]];
    tube(m, path, 0.097, tow, { n: 8 });
    for (let i = 3; i < 13; i += 2) {
      const [x, y, z] = path[i];
      turned(m, x, y - 0.082, z, [[0, 0.24], [0.14, 0.22], [0.19, 0.13]], 10, deco({ tex: 'bellmetal', tint: 0xfabf56 }));
    }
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
    // A rubbing strake round the drop. The rail pins sit on the
    // polished inner edge and the corner straps bind both lengths.
    const rim = deco({ ...boards, tint: 0x87634c, uv: 2.4 });
    const strap = deco({ tex: 'bellmetal', tint: 0x915738, glow: 0.23 });
    for (const s of [-1, 1]) {
      m.box(-5.2, Y, s * 5.84, 9.6, 0.056, 0.88, rim, 'b');
      m.box(-5.2, Y + 0.05, s * 5.55, 8.14, 0.064, 0.19, strap, 'b');
      const x = -5.2 + 4.2 * s;
      m.box(x + 0.28 * s, Y, 0, 0.64, 0.056, 10.8, rim, 'b');
      m.box(x + 0.04 * s, Y + 0.05, 0, 0.21, 0.065, 10.4, strap, 'b');
      for (const t of [-1, 1]) {
        m.box(x + s * 0.21, Y + 0.053, t * 5.5, 0.78, 0.088, 0.94, strap, 'b');
        for (const z of [5.22, 5.78]) turned(m, x + 0.43 * s, Y + 0.14, z * t, [[0, 0.084], [0.052, 0.057]], 6, deco(under));
      }
    }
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
      // A closed well below each deck. Keep the treads and their
      // walking surfaces, with a dark liner lapped behind every riser.
      m.at(...q.at, q.yaw, () => {
        const end = flat ? 3.4 : 2.8;
        const liner = deco({ ...timber, tint: 0x966947 });
        for (const s of [-1, 1]) m.box(s * 1.89, -0.11, (0.6 + end) / 2, 0.1, 1.085, end - 0.56, liner, 'b');
        m.box(0, -0.11, end + 0.008, 3.78, 1.08, 0.084, liner, 'b');
        m.box(0, 0.922, end + 0.028, 3.79, 0.099, 0.15, deco(boards), 'b');
      });
      put(0.62, 2.4, 0.02);
      put(2.4, flat ? 2.9 : 2.6, 0.35);
      put(flat ? 2.9 : 2.6, flat ? 3.4 : 2.8, 0.68);
    }
    // Its two staves come up through the stage, and end in a beam, and a string of the office is tied to that.
    for (const x of [-14.2, -7.2]) m.box(x, 0, -14.55, 1.4, 13, 1.4, { ...timber, cell: 4 }, 'b');
    beam(m, [-15.2, 13.4, -14.4], [15, 13.4, -14.4], 1.2, 1.3, timber);
    k.strings(m, [-6, Y, -14.4], [0.6, Y, -14.4], 11.6, { each: 1.1, r: 0.03, rails: false });
    // The front of the building: a gable, a door, and the rule.
    side(m, r, 'e', { to: 17, posts: false, rails: [], coat: { ...plaster, tint: 0x88758f, glow: 0.26 } });
    porch(m, r, 'ha-1');
    onWall(m, r, 'e', () => {
      m.poly([[-15.4, 17, 0], [15.4, 17, 0], [4.3, 25.4, 0]], { ...plaster, cell: 4 });
      for (const [a, b] of [[[-15.4, 17, 0.2], [4.3, 25.6, 0.2]], [[4.3, 25.6, 0.2], [15.4, 17, 0.2]]] as [P, P][]) beam(m, a, b, 0.6, 0.6, timber);
      for (const x of [-3, 11.6]) m.box(x, 0, 0.3, 1, 17, 0.6, { ...timber, cell: 5 }, 'nb');
      k.lancet(m, null, 7.9, 9.6, 0.04, 2, 6, { sill: true, pool: 0, power: 0.6 });
      k.lancet(m, null, 0.7, 9.6, 0.04, 2, 6, { sill: true, pool: 0, power: 0.6 });
    });
    ruleStone(m, r, 14.9, 6, 4.3, 8, -Math.PI / 2);
    // One vermilion line keeps the porch fast. Two turns around the
    // eye, and the free end winds down the post to the mooring cleat.
    const braid = deco({ tex: 'twist', tint: 0xef3820, glow: 0.67 });
    const ferrule = deco({ tex: 'bellmetal', tint: 0xd1a468, glow: 0.38 });
    m.at(14.28, 12.52, 4.3, -Math.PI / 2, () => {
      const hoop = Array.from({ length: 41 }, (_, i): P => [2.14 * Math.sin(i * Math.PI / 20), 2.14 * Math.cos(i * Math.PI / 20), 0]);
      tube(m, hoop, 0.34, ferrule, { n: 8, caps: false });
      m.bar([0, 0, -1.16], [0, 0, 0.14], 0.48, ferrule, 10);
      for (const s of [-1, 1]) {
        const cord = Array.from({ length: 49 }, (_, i): P => {
          const t = i * Math.PI / 24;
          return [s * (1.95 + 2.69 * Math.cos(t)), 1.38 * Math.sin(t), 0.38 + s * 0.31 * Math.sin(t * 2)];
        });
        tube(m, cord, 0.265, braid, { n: 6 });
      }
    });
    const mooring = Array.from({ length: 25 }, (_, i): P => {
      const t = i / 24;
      return [13.9 - 2.24 * t, 12.5 - 15 * t + 4.82 * t * t, 4.3 + 5.3 * t];
    });
    tube(m, mooring, 0.22, braid, { n: 7 });
    // The last bitt takes the load of the porch. Both turns sit between its brass cheeks.
    turned(m, 11, Y, 9.6, [[0, 0.76], [0.19, 0.76], [0.27, 0.48], [1.58, 0.48], [1.72, 0.71], [1.94, 0.71], [2.04, 0.47]], 12, timber);
    for (const y of [Y + 0.03, Y + 1.73]) turned(m, 11, y, 9.6, [[0, 0.69], [0.03, 0.79], [0.13, 0.79], [0.16, 0.69]], 12, ferrule, { caps: false });
    tube(m, Array.from({ length: 33 }, (_, i): P => [11 + 0.66 * Math.cos(i * Math.PI / 8), 2.32 - i * 0.028, 9.6 + 0.66 * Math.sin(i * Math.PI / 8)]), 0.21, braid, { n: 6 });
    m.lamp(12.5, 8.4, 4.3, 0xffac70, 14, 2.1);
    // The feet of the Crown's stair, and a way up it that nobody recommends.
    tower(m, [2, 14], [-14, -2], Y, 28, { ties: [11.4, 21, 27.6], skip: (x, z) => x === 14 && z === -2 });
    m.box(14.6, Y, -2, 1.4, 27, 1, { ...timber, tint: 0x926b4a, cell: 5 }, 'tb');
    // Sills let into the stage, with a pair of wedges at each post.
    const shoe = deco({ ...under, tint: 0x7c513e });
    for (const z of [-14, -2]) {
      m.box(8, Y, z, 13.94, 0.046, 1.48, shoe, 'b');
      for (const x of [2, z === -2 ? 14.6 : 14]) {
        const width = x > 14 ? 1.72 : 1.36;
        m.box(x, Y + 0.036, z, width, 0.19, 1.35, shoe, 'b');
        m.box(x, Y + 0.226, z, width - 0.14, 0.17, 1.18, ferrule, 'b');
        for (const s of [-1, 1]) beam(m, [x, Y + 0.69, z + s * 0.47], [x, Y + 0.13, z + s * 0.83], 0.46, 0.15, shoe);
      }
    }
    // Both sides of the jumping chimney are tenoned through the
    // deck too. Keep the inside of the slot clear of the climb.
    for (const s of [-1, 1]) {
      const x = 11 + 1.6 * s;
      m.box(x, Y, -8.15, 0.62, 0.12, 3.26, shoe, 'b');
      for (const z of [-9.46, -6.84]) {
        m.box(x, Y + 0.12, z, 0.49, 0.38, 0.58, shoe, 'b');
        m.box(x, Y + 0.5, z, 0.52, 0.08, 0.61, ferrule, 'b');
      }
    }
    ascent(m, r, 8, -8, [Y, 11, 18.4, 24], laced, { rope: true });
    k.sally(m, 8, 27.95, -8, 5.4);
    r.mark('rope', 8, 23, -8);
    // The day falls down the stair and in at the hatch: on the rope, the timbers round it and the last ties.
    m.lamp(8, 23.1, -8, k.hue.day, 8, 2.6);
    m.lamp(8, 17.6, -8, k.hue.day, 9, 1.5);
    m.lamp(8, 11.4, -8, k.hue.day, 9, 0.8);
    r.halo(8, 23.6, -8, k.hue.day, 7, 0.34, 0);
    // A deep, open brass throat with the bright edge on the *inside*.
    // The scarf comes down one corner. Nothing is laid across the mouth.
    const hatch = r.doors['ha-19'];
    const rimOf = (i: number, grow: number, y: number): P => {
      const a = i * Math.PI / 16, u = Math.sin(a), v = Math.cos(a), d = (u ** 8 + v ** 8) ** (-1 / 8);
      return [8 + u * (hatch.wide / 2 + grow) * d, y, -8 + v * (hatch.high / 2 + grow) * d];
    };
    for (let j = 0; j < 32; j++) {
      const edge = deco({ tex: 'bellmetal', tint: j % 4 ? 0xffb325 : 0xffe89c, glow: 0.89, double: true });
      m.quad(rimOf(j, 0.02, 27.62), rimOf(j + 1, 0.02, 27.62), rimOf(j + 1, 0.24, 27.39), rimOf(j, 0.24, 27.39), edge);
      m.quad(rimOf(j, 0.24, 27.39), rimOf(j + 1, 0.24, 27.39), rimOf(j + 1, 0.35, 27.51), rimOf(j, 0.35, 27.51), { ...edge, tint: 0xf28b12 });
    }
    r.mark('hatch', 8, 27.6, -8);
    r.mark('tie', 8 - hatch.wide / 2 + 0.17, 27.98, -8);
    m.lamp(7.8, 26.92, -8.37, 0xffb849, 8.4, 4.3);
    // A direct start at the hatch belongs on the timber below it.
    // At the sill height one stands on the floor of the room above.
    r.mark('spawn.ha-19', 10.68, 24.03, -11.85, -0.58);
    spot(r, 'ha-lint-1', -12.4, Y + 0.05, 8.4);
    for (const p of [[-11, 14.3, -14.4], [4, 14.3, -14.4]]) r.mark('perch', p[0], p[1], p[2]);
    m.lamp(-10, 5, -8, k.hue.day, 12, 0.4);
    // It has been a landing stage: posts to tie up to, in mittens, and what people were asked to leave outside.
    for (const [x, z] of [[-14.2, -8], [-14.2, 0], [-14.2, 7], [-6, 9.6], [4, 9.6]]) {
      turned(m, x, Y, z, [[0, 0.42], [0.2, 0.32], [0.9, 0.28], [1.05, 0.46], [1.25, 0.44], [1.35, 0.2]], 9, { ...timber, solid: 'wood', cell: 2 });
      turned(m, x, Y + 0.42, z, [[0, 0.36], [0.3, 0.38], [0.36, 0.3]], 9, deco({ tex: 'greyfelt', tint: k.hue.plum }));
    }
    for (let j = 0; j < 4; j++) tube(m, Array.from({ length: 13 }, (_, i): P => [-12.2 + Math.sin(i * 0.5236) * (0.85 - j * 0.06), Y + 0.08 + j * 0.13, 1.6 + Math.cos(i * 0.5236) * (0.85 - j * 0.06)]), 0.075, deco({ tex: 'twist', tint: k.hue.string }), { n: 5, caps: false });
    for (const [i, [x, z, w, h]] of ([[3.6, 8.4, 1.5, 0.8], [5.2, 8.7, 1.1, 0.7], [4.2, 8.5, 1, 0.55]] as const).entries()) m.box(x, i === 2 ? Y + 0.8 : Y, z, w, h, 0.8, { tex: 'crate', tint: [0xb0805c, 0x9a8a70, 0xa86a6a][i], solid: 'wood', cell: 2 }, 'b');
    bell(m, -7.4, Y, 8.6, after(r));
    k.pew(m, 8.4, Y, 9.9, 3.4, { yaw: Math.PI });
    boots(m, 12.2, Y, 0.9, 1.6, 1, 0xc79a6c, 1);
    boots(m, 12.4, Y, 7.6, 1.5, 0.8, 0x9a8078);
    // A tarpaulin over the bollards. Its high seam is hauled up to
    // the tower and the low scallops are tied to the mooring posts.
    const canvas = deco({ tex: 'greyfelt', tint: 0x263956, glow: 0.18, double: true });
    const stay = deco({ tex: 'twist', tint: 0xe7b982, glow: 0.49 });
    const bays = [-14.4, -8, 0, 7, 9.6];
    for (const z of bays) {
      const high: P = [-4, 13.35, z];
      if (z > -14) m.bar([-14.2, 2.2, Math.min(z, 7)], [-14.2, 9, z], 0.095, stay, 6);
      if (z === 9.6) {
        m.bar([-6, 2, z], high, 0.15, stay, 6);
        m.bar(high, [2, 21, -2], 0.11, stay, 6);
      }
    }
    m.bar([-4, 13.35, -14.4], [-4, 13.35, 9.6], 0.13, stay, 6);
    for (let j = 1; j < bays.length; j++) {
      const panel = (i: number, t: number): P => [-14.2 + t * 10.2,
        9 + 4.35 * t - 0.8 * Math.sin(t * Math.PI) - (1 - t) * 0.91 * Math.sin(i * Math.PI / 8),
        bays[j - 1] + (bays[j] - bays[j - 1]) * i / 8];
      for (let i = 0; i < 8; i++) {
        m.bar(panel(i, 0), panel(i + 1, 0), 0.088, stay, 5);
        for (let f = 0; f < 4; f++) {
          const a = f / 4, b = (f + 1) / 4;
          m.quad(panel(i, a), panel(i + 1, a), panel(i + 1, b), panel(i, b), i === 0 ? { ...canvas, tint: 0x98494a } : canvas);
          if (!i) m.bar(panel(i, a), panel(i, b), 0.07, stay, 5);
        }
      }
    }
  },

  narthex,

  refectory(m, r) {
    base(m, r, { ...boards, tint: 0x8d5851 }, 0.73);
    shell(m, r, {
      w: row(r, 'w', { y: 1.6, w: 4.8, h: 11, power: 1.6 }),
      n: row(r, 'n', { y: 4, w: 2.6, h: 8, power: 0.32 }),
      s: [{ at: -5.15, y: 5.86, w: 6.2, h: 8.9, power: 3.1 }],
    }, { coat: { ...plaster, tint: 0x985446, glow: 0.06 }, posts: false });
    lid(m, r, { coat: { tint: 0x683341 } });
    r.mist(0, 0, 0, 37, 17, 25, 0x985353, 0.004);
    r.mark('spawn.ha-5', 6.3, 0.02, 9.35, -2.44);
    porches(m, r);
    four(m, r);
    // Old panels from a wind chest, cut down to line the walls.
    for (const face of ['n', 'w', 's', 'e'] as const) onWall(m, r, face, () => {
      const end = face === 'w' || face === 'e' ? 11.38 : 17.38;
      const spans = face === 's' ? [[-end, -8.4], [-4.2, end]] : face === 'e' ? [[-end, -4.8], [-0.6, end]] : [[-end, end]];
      for (const [a, b] of spans) {
        const n = Math.ceil((b - a) / 1.45), step = (b - a) / n;
        for (let j = 0; j < n; j++) {
          const x = a + step * (j + 0.5);
          m.box(x, 0, 0.042, step - 0.02, 1.36, 0.082, { ...walnut, tint: j % 3 ? 0x59333a : 0x683c3c }, 'bn');
          m.box(x, 0.15, 0.088, step - 0.22, 1.04, 0.048, deco({ ...walnut, tint: 0x77423a }), 'n');
        }
        m.box((a + b) / 2, 1.31, 0.105, b - a, 0.12, 0.22, deco({ ...timber, tint: 0xc17a48 }));
      }
    });
    // The ribs land on the posts below the roof beams.
    for (const x of [-16, -8, 0, 8, 16]) {
      for (const s of [-1, 1]) {
        m.box(x, 0, s * 11.02, 0.56, 7.5, 0.6, walnut, 'b');
        m.box(x, 6.86, s * 11.02, 0.72, 0.32, 0.72, deco({ tex: 'bellmetal', tint: 0xf3b05d }));
        const rib: P[] = [[x, 7.2, s * 11], [x, 9.8, s * 10.2], [x, 11.4, s * 8.2], [x, 13.4, s * 5.2], [x, 14.6, 0]];
        for (let i = 1; i < rib.length; i++) beam(m, rib[i - 1], rib[i], 0.5, 0.62, walnut);
      }
    }
    // The first table butts against a brass collar on one of the Four.
    turned(m, -12, 0.53, 2, [[0, 0.87], [0.09, 1.1], [0.31, 1.1], [0.42, 0.87]], 20,
      { tex: 'bellmetal', tint: 0xffc27a, solid: 'metal' }, { caps: false });
    k.table(m, -3.05, 0, 2, 15.7, { laid: 9 });
    k.table(m, -2, 0, -5.4, 20, { laid: 11 });
    // Dishes under covers. The covers are bells, with their tongues out.
    const q = chance(m, 0, 0, 0, 31);
    for (const [x0, z, n] of [[-9.8, 2, 6], [-9.8, -5.4, 7]]) for (let i = 0; i < n; i++) {
      const s = 0.46 + q() * 0.15;
      const [X, Z, tint] = [x0 + i * 2.45 + q() * 0.46, z + (q() - 0.5) * 0.05, shade(k.hue.bell, 0.85 + q() * 0.3)];
      if (i === 3) continue;
      if (!after(r)) k.bell(m, X, 0.87 + s, Z, s, { solid: false, cover: true, tint });
      else {
        // It was pie. It has kept.
        turned(m, X, 0.87, Z, [[0, s * 0.5], [0.1, s * 0.6], [0.14, s * 0.56], [0.2, s * 0.3], [0.22, 0.02]], 9, deco({ tex: 'plaster', tint: 0xd99a4e }));
        m.lamp(X, 1.6, Z, 0xffc070, 2.4, 0.25);
      }
    }
    // Every board is laid, but only the bowl beside Hob is uncovered.
    // The cloth hangs over his end and folds back on itself.
    const linen = deco({ tex: 'greyfelt', tint: 0xd8173e, double: true, glow: 0.54 });
    for (let i = 0; i < 10; i++) {
      const fold = (a: number, b: number): P => [4.85 + 0.035 * Math.cos(a * 2) + b * 0.04, 0.89 - b * (0.71 + 0.1 * Math.cos(a)), 1.48 + a * 0.108];
      m.quad([3.6, 0.895, 1.48 + i * 0.108], [3.6, 0.895, 1.48 + (i + 1) * 0.108], fold(i + 1, 0), fold(i, 0), linen);
      m.quad(fold(i, 0), fold(i + 1, 0), fold(i + 1, 1), fold(i, 1), linen);
    }
    turned(m, 4.19, 0.9, 2, [[0, 0.16], [0.05, 0.22], [0.23, 0.33], [0.27, 0.36]], 14, deco({ tex: 'plaster', tint: 0xffefe2, glow: 0.77 }),
      { cap: { tint: 0xd67236, glow: 0.6, solid: 'stone' }, caps: 'top' });
    for (const [x, z, length] of [[-3.05, 2, 15.7], [-2, -5.4, 20]]) {
      // Over the long tables, warm linen sags between the lamp cords.
      const point = (u: number, side: number): P =>
        [x + u * length, 5.75 + side * 0.47 - 1.17 * Math.abs(Math.sin(4 * Math.PI * u)) - 0.26 * Math.cos(side * Math.PI), z + side * 1.74];
      for (let j = 0; j < 40; j++) for (let k = 0; k < 6; k++) {
        const u = j / 40 - 0.5, a = k / 3 - 1;
        m.quad(point(u, a), point(u + 0.025, a), point(u + 0.025, a + 1 / 3), point(u, a + 1 / 3),
          deco({ tex: 'felt', tint: j % 10 ? 0xf7c590 : 0x9f5436, glow: 0.21, double: true }),
          [[j / 6, k / 6], [(j + 1) / 6, k / 6], [(j + 1) / 6, (k + 1) / 6], [j / 6, (k + 1) / 6]]);
      }
      for (const s of [-1, 1]) {
        const hem = Array.from({ length: 41 }, (_, j) => point(j / 40 - 0.5, s));
        tube(m, hem, 0.046, deco({ tint: 0xdba065, glow: 0.56 }), { n: 3, caps: false });
      }
      for (let i = -2; i <= 2; i++) {
        const X = x + i * length / 4;
        for (const s of [-1, 1]) m.bar(point(i / 4, s), [X, 15.4, z + 1.74 * s], 0.027, deco({ tint: 0xffe6bc }), 4);
        if (i === 2 && z === 2) hour(m, r, 4.19, 3.04, z, 1.82, 15.4, 4.15);
        else lampHung(m, r, X, 15.4, z, 12.57 + Math.cos(i * 4) * 0.26, { reach: 5.8, power: 1.28, size: 1.24 });
      }
    }
    // Somebody used to read aloud from here while the others ate.
    k.column(m, 14, 0, 6.4, 1, 2.2, { head: false });
    turned(m, 14, 2, 6.4, [[0, 0.6], [0.5, 1.5], [0.7, 1.55]], 8, { ...timber, solid: 'wood', cell: 3 }, { caps: 'top', turn: Math.PI / 8 });
    for (let i = 0; i < 6; i++) {
      const [a, b] = [0, 1].map((j): [number, number] => [(i + j) * (Math.PI / 4) + Math.PI / 8 + 0.4, 1.5]).map(([t, R]): P => [14 - Math.sin(t) * R, 2.7, 6.4 + Math.cos(t) * R]);
      m.quad(a, b, [b[0], 3.7, b[2]], [a[0], 3.7, a[2]], { ...timber, double: true, cell: 2 });
    }
    beam(m, [14, 0.2, 9.2], [14, 2.6, 7.8], 1, 0.16, timber);
    // The reader can see the page over the rail. The two boards of the book sit on the sloping desk.
    tilted(m, 12.95, 3.77, 6.4, Math.PI / 2, -0.49, 0, () => {
      m.box(0, -0.105, 0, 1.32, 0.1, 0.83, walnut);
      m.box(0, -0.01, 0.38, 1.31, 0.08, 0.072, deco({ tex: 'bellmetal', tint: 0xce9c68 }));
      for (const s of [-1, 1]) {
        m.box(s * 0.29, 0, 0, 0.576, 0.047, 0.68, deco({ ...k.felt, tint: 0xd8ae76 }));
        sheet(m, s * 0.29, 0.033, 0, 0, 0.81);
      }
    });
    turned(m, 14, 6.3, 6.4, [[0, 1.9], [0.2, 1.95], [0.9, 0.7], [1.6, 0.1]], 16, { ...walnut, cell: 3 }, { turn: Math.PI / 8 });
    turned(m, 14, 6.42, 6.4, [[0, 1.96], [0.09, 1.965]], 16, deco({ tex: 'bellmetal', tint: 0xecbb77 }), { caps: false });
    m.box(15.4, 2.7, 6.4, 0.3, 3.7, 1.6, walnut, 'b');
    m.box(16.48, 6.4, 6.4, 1.84, 0.3, 0.4, deco(walnut));
    lampHung(m, r, 13.16, 6.3, 6.4, 1.37, { reach: 5.2, power: 1.65 });
    // The hatch: an oven that is kept warm because nobody has said not to.
    m.box(-15.2, 0, 10.2, 4.4, 5.6, 3, { ...plaster, tint: 0x9c5940, cell: 1.2 }, 'b');
    m.box(-15.2, 5.6, 10.6, 2, 10, 2, { ...plaster, tint: 0x744038, cell: 4 }, 'b');
    m.at(-15.2, 0.9, 8.68, Math.PI, () => {
      m.poly([[-0.9, 0, 0], [0.9, 0, 0], [0.9, 1, 0], [0.5, 1.6, 0], [-0.5, 1.6, 0], [-0.9, 1, 0]], { tint: 0xf08a3c, glow: 0.85, solid: false });
      for (const e of [-1, 1]) m.box(e * 1.05, -0.2, 0.05, 0.3, 1.4, 0.3, deco({ tex: 'iron', tint: 0x6a5c50 }));
      m.box(0, 1.6, 0.05, 1.8, 0.24, 0.34, deco({ tex: 'iron', tint: 0x6a5c50 }));
      m.box(0, -0.3, 0.3, 2.6, 0.2, 0.7, { ...timber, cell: 9 });
    });
    m.lamp(-15.2, 1.6, 7.2, 0xff7926, 9, 4.8);
    // Every spoon in the place, each in its sock.
    m.box(-8.4, 5.4, 11.11, 9, 0.24, 0.52, walnut);
    for (let i = 0; i < 17; i++) {
      const X = -12.5 + i * 0.51,
        L = 0.7 + q() * 0.5;
      m.bar([X, 5.4, 11], [X, 5.4 - L, 11], 0.03, deco({ tex: 'bellmetal', tint: k.hue.bell }), 4);
      turned(m, X, 5.4 - L - 0.36, 11, [[0, 0.05], [0.1, 0.15], [0.3, 0.13], [0.4, 0.05]], 6, deco({ tex: 'greyfelt', tint: i % 5 ? k.hue.felt : k.hue.plum }));
    }
    for (const [i, x] of [-11.4, -9.6, -7.6].entries()) k.bell(m, x, 1.2 + 0.9 + i * 0.14, 10.8, 0.9 + i * 0.14, { cover: true, solid: true, tint: 0xb98f5c });
    k.runner(m, [[6.3, 0, 9], [6.3, 0, -1.7]], 2, { tint: 0xa45252 });
    k.runner(m, [[5.3, 0, -2.7], [15, 0, -2.7]], 2, { tint: 0xa45252 });
    // A shelf of nightcaps on the back of the sleeping stall, slots worn bright where hands take them down.
    for (const h of [1.12, 2.37, 3.62]) {
      m.box(10.34, h, -8.71, 0.64, 0.16, 5.23, walnut);
      m.box(10.015, h + 0.035, -8.71, 0.064, 0.09, 5.26, deco({ ...timber, tint: 0xc99668 }));
      for (let i = 0; i < 7; i++) {
        if (h === 1.12 && i > 1 && i < 6) continue;
        const z = -10.9 + i * 0.72;
        const cap = deco({ tex: 'greyfelt', tint: [0x725070, 0xcc9e74, 0x998593][(i + Math.floor(h)) % 3] });
        turned(m, 10.36, h + 0.16, z, [[0, 0.29], [0.14, 0.3], [0.17, 0.25], [0.27, 0.235], [0.43 + q() * 0.15, 0.05]], 10, cap, { caps: 'top' });
      }
    }
    for (const s of [-1, 1]) m.box(10.37, 0, -8.71 + s * 2.61, 0.66, 4.4, 0.14, walnut, 'b');
    m.box(10.44, 4.4, -8.71, 1.06, 0.2, 5.51, walnut);
    k.sconce(m, r, 10.64, 1.96, -8.35, -Math.PI / 2, { power: 2.4, reach: 5 });
    // Where it is allowed to lie down: a rail with felt on it all round.
    tube(m, [[10.8, 4.6, -6], [14.4, 4.6, -5.8], [17.6, 4.6, -6]], 0.06, deco({ tex: 'bellmetal', tint: k.hue.bell }), { n: 5 });
    for (let i = 0; i < 4; i++) m.quad([15.4 + i * 0.5, 0.3, -6 + (i % 2) * 0.22], [15.9 + i * 0.5, 0.3, -6 + ((i + 1) % 2) * 0.22], [15.9 + i * 0.5, 4.6, -6 + ((i + 1) % 2) * 0.1], [15.4 + i * 0.5, 4.6, -6 + (i % 2) * 0.1], deco({ tex: 'greyfelt', tint: k.hue.plum, double: true, uv: 2 }));
    banner(m, 17.7, 13.6, 3, 2.4, 7, -Math.PI / 2, cheer(r, 1, k.hue.plum));
    banner(m, 17.7, 13.6, -8.6, 2.4, 5.4, -Math.PI / 2, cheer(r, 3, 0xb09a78));
    r.mark('hob', 5.4, 0, 2.6, -Math.PI / 2);
    // One place for the great string. The paper is sewn between four folds.
    for (let i = 0; i < 4; i++)
      m.box(-10.54 + i * 0.013, 0.881 + i * 0.039, 2.03, 0.65, 0.04, 0.73 - 0.04 * i,
        deco({ tex: 'greyfelt', tint: i % 2 ? 0xffe6b5 : 0xedbf91, glow: 0.58 }), 'b');
    r.mark('napkin', -10.52, 1.06, 2.18);
    m.lamp(-10.45, 1.95, 2.29, 0xffcd72, 3.2, 2.8);
    // The brass edging on the dumb waiter matches the one at the other end.
    const brass = deco({ tex: 'bellmetal', tint: 0xebac54, glow: 0.61 });
    for (const s of [-1, 1]) m.box(17.23, 0, -2.7 + 2.05 * s, 0.43, 4.8, 0.25, brass, 'b');
    m.box(17.25, 4.73, -2.7, 0.54, 0.32, 4.63, walnut);
    for (let i = -5; i <= 5; i++) m.box(17.18, 5.05, -2.7 + i * 0.34, 0.28, 1.18, 0.096, brass, 'tb');
    m.box(17.25, 6.19, -2.7, 0.57, 0.21, 4.62, walnut);
    lampHung(m, r, 16.72, 15.4, -2.7, 9.73, { reach: 5, power: 1.9 });
    r.mark('bed', 14.4, 0, -9.4, 0);
    m.box(10.8, 0, -8.8, 0.3, 4.4, 5.6, { ...walnut, cell: 2 }, 'b');
    lampHung(m, r, 14.2, 15.4, -8.6, 11, { reach: 9, power: 1.3 });
    m.box(-9, 0, 10.6, 10, 1.2, 1.4, { ...timber, cell: 2 }, 'b');
    lampHung(m, r, -4, 15.4, -2, 9.6, { reach: 13, power: 1.1, size: 1.6 });
    r.mark('kettle', -6, 1.2, 10.6);
  },

  cardlock(m, r) {
    base(m, r, { ...boards, tint: 0x543541, cell: 1.6 });
    shell(m, r, { w: row(r, 'w', { y: 1.4, w: 3.6, h: 10, power: 0.36 }), e: [{ at: -4, y: 1.4, w: 3.6, h: 10, power: 0.4 }] },
      { coat: { ...plaster, tint: 0x2f2636, glow: 0.092 } });
    lid(m, r);
    porches(m, r, ['ca-lock']);
    register(m, r);
    // A door with no handle, and a bell for an ear.
    porch(m, r, 'ca-lock', { mat: 3 });
    k.bell(m, -2.4, 4.6, -11, 1.1, { solid: false, rod: 1 });
    r.mark('ear', -2.4, 3.6, -11);
    r.mark('bed', 7.2, 0, -8.6, -Math.PI / 2);
    lampHung(m, r, 6.6, 15.4, -8.4, 11.4, { reach: 9, power: 1.2 });
    // An ear of copper pipe. Follow it from the little bell round
    // the locked card and into the alcove over the bed.
    const copper = deco({ tex: 'bellmetal', tint: 0xff8f43, glow: 0.79 });
    r.mark('spawn.ha-15', 7.4, 0.04, 9.3, -2.82);
    // Carry one cross-section round the ear and flare it towards
    // the listener. Adjacent curves share the tangent at each join.
    const pipe: P[] = [[-2.4, 4.65, -10.83]];
    function bend(b: P, c: P, end: P, count: number) {
      const a = pipe[pipe.length - 1];
      for (let i = 1; i <= count; i++) {
        const t = i / count, u = 1 - t;
        const at = (j: number) => a[j] * u ** 3 + 3 * b[j] * t * u * u + 3 * c[j] * t * t * u + end[j] * t ** 3;
        pipe.push([at(0), at(1), at(2)]);
      }
    }
    bend([-3.6, 8.3, -10.72], [-2.2, 11.2, -10.5], [1, 11.2, -10.5], 12);
    bend([4.2, 11.2, -10.5], [4.38, 8.1, -10.86], [4.72, 5.94, -10.65], 12);
    bend([5.06, 3.78, -10.44], [6.4, 3.06, -10.4], [7.84, 3.48, -9], 9);
    bend([9.28, 3.9, -7.6], [8.38, 6.78, -7.2], [6.98, 6.14, -6.16], 10);
    bend([6.28, 5.82, -5.64], [6.16, 5.31, -4.68], [5.92, 4.86, -3.68], 6);
    tube(m, pipe, t => 0.21 + 1.07 * Math.max(0, (t * 49 - 43) / 6) ** 2, copper, { n: 10, caps: false });
    // Curl the lip back inside the trumpet. Leave the throat in shadow.
    const [X, Y, Z] = pipe[pipe.length - 1];
    const mouth = (d: number): P => [X - d * 0.24, Y - d * 0.45, Z + d];
    tube(m, [mouth(-0.08), mouth(0), mouth(0.085), mouth(0.12)], t => [1.24, 1.37, 1.33, 1.15][Math.round(t * 3)],
      deco({ tex: 'bellmetal', tint: 0xffbb60, glow: 0.68, double: true }), { n: 10, caps: false });
    tube(m, [mouth(0.12), mouth(-0.25), mouth(-0.64), mouth(-1.06)], t => 0.22 + 0.93 * (1 - t) ** 2,
      deco({ tex: 'bellmetal', tint: 0x7e321d, glow: 0.12, double: true }), { n: 10, caps: false });
    m.bar(mouth(-1.07), mouth(-1.01), 0.24, deco({ tint: 0x381b21 }), 10);
    for (const j of [4, 12, 21]) {
      const [x, y, z] = pipe[j];
      m.bar([x, y, z], [x, y, -11.47], 0.15, deco(timber), 5);
      m.lamp(x, y - 0.42, z + 0.3, 0xff9247, 8, 2.24);
    }
    k.runner(m, [[1.3, 0, -8.4], [1.3, 0, 8.2]], 2.35, { tint: 0xac3935 });
    k.runner(m, [[2.475, 0, -7.4], [7.3, 0, -7.4]], 1.97, { tint: 0xa0553b });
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
    // A turned stop between the keeper's rail and the door post.
    const stop: Coat = { ...timber, tint: 0x9c6849, solid: 'wood' };
    m.box(8.56, 0, 6.81, 0.61, 0.38, 0.72, stop, 'b');
    m.box(8.93, 0, 7.02, 0.97, 0.46, 0.51, stop, 'b');
    turned(m, 8.61, 0.35, 6.95, [[0, 0.29], [0.18, 0.31], [0.25, 0.2]], 8, { ...deco({ tex: 'bellmetal', tint: 0xca9366 }), solid: 'wood' });
    // It is a bridge: its two rails go on into the card at the north end.
    for (const x of [-8.6, 8.6]) m.box(x, 0, x < 0 ? 0 : -2.4, 0.5, 0.3, x < 0 ? 22.7 : 17.8, timber, 'b');
  },

  crownstair(m, r) {
    r.outlook();
    r.daylight();
    r.floor({ ...boards, tint: 0x625766, cell: 2 });
    r.mist(0, 34, 0, 30, 80, 30, 0x61768b, 0.0021);
    r.mark('spawn.ha-19', -3.64, 0.03, 6.36, 2.59);
    r.mark('spawn.ha-18', 8.88, 24.03, -11.02, -1.07);
    r.mark('spawn.kr-stair', -8.12, 38.03, -10.64, -1.19);
    const xs = [-12, 0, 12];
    tower(m, xs, xs, 0, 79.8, { skip: (x, z) => !x && !z, ties: [12, 44, 56, 68, 78] });
    // Boards where there still are boards: the north side whole, and of the others what the wind has left.
    side(m, r, 'n', { posts: false, rails: [], coat: { ...boards, tint: 0x494359, cell: 4 } });
    porches(m, r);
    for (const s of ['s', 'w', 'e'] as const)
      onWall(m, r, s, () => {
        const q = chance(m, 0, 0, 0, s.charCodeAt(0));
        m.box(0, 0, 0.1, 26.8, 1.3, 0.2, boards, 'nb');
        for (let i = 0; i < 9; i++)
          for (const u of [-6.7, 6.7]) {
            if (q() < 0.45) continue;
            const y = 3 + i * 8.6 + q() * 2;
            const h = 2.6 + q() * 3.6;
            // From the upper turn the hen is high to the west, through the missing boards.
            if ((s === 'w' && y < 54 && y + h > 36) || (s === 's' && y < 8)) continue;
            const coat = { ...boards, tint: shade(0x554a60, 0.8 + q() * 0.3), cell: 6 };
            // On the posts, whose faces are 0.9 in from the wall's line.
            m.box(u, y, 0.82, 13, h, 0.16, coat);
            // The back of the shutter is outside the uprights. Its
            // diagonal and bottom rail are on the side we climb past.
            const batten = deco({ ...timber, tint: 0x957154, glow: 0.27 });
            const mid = Math.sign(u) * 6;
            m.box(mid, y + 0.06, 1.03, 11.16, 0.3, 0.32, batten);
            beam(m, [mid - 5.5, y + 0.32, 1.04], [mid + 5.5, y + h - 0.24, 1.04], 0.27, 0.3, batten);
          }
      });
    // What is left of the slates it goes up through.
    for (const [x0, z0, x1, z1] of [[-13.4, -13.4, 13.4, -4], [-13.4, -4, -3, 13.4], [6, -4, 13.4, 13.4]]) deck(m, x0, z0, x1, z1, 79.9, { lip: false, joist: false });
    // The hole out of the window, and the rope in it.
    for (const x of [-12, 0]) beam(m, [x, 7.6, 0], [x, 7.6, 12], 0.4, 0.4, timber);
    beam(m, [-12, 8, 6], [0, 8, 6], 0.4, 0.5, timber);
    beam(m, [-6, 8, 4.4], [-6, 8, 7.6], 0.3, 0.4, timber);
    k.sally(m, -6, 7.8, 6, 7.7);
    // A hawse lined in turned oak. The grain runs round the mouth,
    // with a brass wear strip where the line rubs as it swings.
    const hole = r.doors['ha-19'];
    const lining = deco({ ...boards, tint: 0xa4673a, glow: 0.28, double: true });
    const wear = deco({ tex: 'bellmetal', tint: 0xe79437, glow: 0.6, double: true });
    const lip = (i: number, d: number, y: number): P => {
      const a = i * Math.PI / 16;
      const c = Math.cos(a), s = Math.sin(a);
      const q = (c ** 8 + s ** 8) ** (-1 / 8);
      return [-6 + (hole.wide / 2 + d) * q * c, y, 6 + (hole.high / 2 + d) * q * s];
    };
    const profile = [[0, -0.35], [-0.04, 0.01], [0.05, 0.083], [0.16, 0.082], [0.21, 0.05], [0.48, 0.047], [0.55, -0.01]];
    for (let j = 1; j < profile.length; j++) {
      const [a, h] = profile[j - 1], [b, k] = profile[j];
      for (let i = 0; i < 32; i++)
        m.quad(lip(i, a, h), lip(i + 1, a, h), lip(i + 1, b, k), lip(i, b, k), j >= 2 && j <= 4 ? wear : lining);
    }
    for (let i = 2; i < 32; i += 4) {
      const [x, y, z] = lip(i, 0.34, 0.044);
      turned(m, x, y, z, [[0, 0.074], [0.048, 0.053]], 6, wear);
    }
    tube(m, [[-6, -0.11, 6], [-6, 0.19, 6]], 0.093, wear, { n: 7, caps: false });
    rail(m, [[-7.8, 0, 4], [-7.8, 0, 8]], false);
    // A return sheave brings the climbing line down into the shaft of light.
    const wheel = deco({ tex: 'iron', tint: 0x593645, glow: 0.26 });
    for (const z of [-10.82, -11.21]) m.bar([4.17, 4.32, z], [4.17, 4.32, z + 0.16], 1.37, wheel, 20);
    m.bar([4.17, 4.32, -10.94], [4.17, 4.32, -10.58], 1.11, wear, 18);
    m.bar([4.17, 4.32, -13.54], [4.17, 4.32, -10.39], 0.37, wheel, 12);
    const reeved: P[] = [[2.94, 7.68, -10.92]];
    for (let i = 0; i <= 12; i++) reeved.push([4.17 - 1.23 * Math.cos(i * Math.PI / 12), 4.32 - 1.23 * Math.sin(i * Math.PI / 12), -10.92]);
    reeved.push([5.4, 7.84, -10.92]);
    tube(m, reeved, 0.118, deco({ tex: 'twist', tint: 0xffc362, glow: 0.62 }), { n: 7 });
    m.lamp(3.8, 4.56, -8.64, 0xff9024, 9.4, 4.2);
    // The same brass wind rose as the one over the exit, seen through
    // the southern timbers on turning back. One long saffron storm tie.
    const brass = deco({ tex: 'bellmetal', tint: 0xffc57c, glow: 0.35, double: true });
    const tie = deco({ tex: 'greyfelt', tint: 0xff8d05, glow: 0.89, double: true });
    const rose = (x: number, y: number, z: number, size: number) => {
      const p = (i: number, r: number, d = 0): P => [x + size * r * Math.sin(i * Math.PI / 16), y + size * r * Math.cos(i * Math.PI / 16), z + d];
      for (let i = 0; i < 32; i++) {
        m.bar(p(i, 1), p(i + 1, 1), size * 0.047, brass, 5);
        if (i % 4) continue;
        const h = i % 8 ? 0.83 : 1.19;
        m.tri(p(i - 2, 0.22), p(i, h), [x, y, z + size * 0.2], brass);
        m.tri(p(i + 2, 0.22), p(i, h), [x, y, z + size * 0.2], tie);
      }
      m.bar([x, y, z - 0.2], [x, y, z + size * 0.28], size * 0.19, brass, 10);
    };
    rose(9.3, 28.6, -12.68, 1.17);
    m.bar([9.3, 28.6, -13.46], [9.3, 28.6, -12.27], 0.22, brass, 8);
    beam(m, [0, 27.8, 11.5], [12, 27.8, 11.5], 0.18, 0.22, deco(timber));
    rose(4.5, 27.8, 11.26, 1.93);
    // The tower keeper has cut the silhouette on the mast out of a
    // piece of copper for the little vane on the last turn.
    const hen = deco({ tex: 'bellmetal', tint: 0xef7626, glow: 0.72, double: true });
    m.at(-11.48, 38, -10.28, Math.PI / 2, () => {
      m.bar([0, 0, 0], [0, 2.34, 0], 0.096, brass, 8);
      turned(m, 0, 0, 0, [[0, 0.32], [0.24, 0.25], [0.46, 0.13]], 12, brass);
      const skin = (p: P[], depth = 0) => {
        for (const v of p) v[2] = depth;
        for (let i = 1; i < p.length - 1; i++) m.tri(p[0], p[i], p[i + 1], hen);
      };
      skin([[0, 2.67, 0], [-1.32, 3.52, 0], [-0.6, 2.98, 0], [0.11, 3.08, 0], [0.52, 3.44, 0], [0.91, 3.22, 0], [0.89, 2.56, 0], [0.44, 2.22, 0], [-0.22, 2.21, 0], [-0.77, 2.49, 0], [-1.28, 2.93, 0]]);
      skin([[0.44, 3.17, 0], [0.4, 3.62, 0], [0.56, 3.74, 0], [0.96, 3.65, 0], [1.07, 3.38, 0], [0.94, 3.15, 0]], 0.031);
      for (let i = 0; i < 3; i++) skin([[0.48 + i * 0.15, 3.62, 0], [0.51 + i * 0.15, 3.92, 0], [0.73 + i * 0.15, 3.68, 0]], 0.047 + i * 0.014);
      m.tri([1, 3.56, 0], [1.36, 3.42, 0], [0.99, 3.36, 0], brass);
      m.bar([0.79, 3.48, -0.06], [0.79, 3.48, 0.06], 0.06, deco(under), 8);
      for (let j = 0; j < 4; j++) m.bar([-0.48, 2.89, 0.02], [0.38 - j * 0.1, 2.73 - j * 0.12, 0.02], 0.028, brass, 4);
    });
    // One continuous saffron tie is nailed flat at each turn, ending down the eye.
    const route: P[] = [[-6 - hole.wide / 2 + 0.17, 0, 6], [-6 - hole.wide / 2 - 0.29, 0.11, 6], [-8.23, 0.079, 6], [-8.48, 0.059, 3], [-7.64, 0.053, 1.26], [-5.86, 0.044, 0.85], [3.8, 0.041, 0.89], [6.33, 0.036, -1.15], [9.07, 0.037, -3.11]];
    for (let i = 1; i < route.length; i++) {
      const corner = (j: number, s: number): P => {
        const [x, y, z] = route[j], [a, , b] = route[Math.max(0, j - 1)], [c, , d] = route[Math.min(j + 1, route.length - 1)];
        const w = s * 0.23 / Math.hypot(c - a, d - b);
        return [x - w * (d - b), y, z + w * (c - a)];
      };
      m.quad(corner(i - 1, 1), corner(i, 1), corner(i, -1), corner(i - 1, -1), tie);
      const [x, y, z] = route[i];
      turned(m, x, y, z, [[0, 0.108], [0.063, 0.093]], 8, brass);
    }
    m.lamp(-6, 2.29, 6, 0xffbe48, 7.1, 3.9);
    for (const s of [-1, 1]) {
      // Wind the silk off the spindle, over the front of the lintel
      // and into the shoes. The east post leaves less room on that side.
      const span = s < 0 ? 3.32 : 1.9;
      const edge = (t: number, w: number): P => [
        9.3 + s * (span * Math.sin(t * 1.63) + w * (0.11 + t * 0.15 - 0.13 * t ** 5)),
        28.6 - 4.52 * t + Math.sin(t * 6.28) * 0.43 + w * 0.048,
        -12.38 + 0.13 * Math.sin(16 * t + w) * (1 - t) - 0.41 * t ** 6,
      ];
      for (let i = 0; i < 20; i++) m.quad(edge(i / 20, -1), edge(i / 20, 1), edge((i + 1) / 20, 1), edge((i + 1) / 20, -1), tie);
      m.box(9.3 + s * span, 24, -12.79, 0.55, 0.095, 0.39, deco(under), 'b');
      m.box(9.3 + s * span, 24.08, -12.79, 0.58, 0.08, 0.43, brass, 'b');
    }
    m.lamp(9.3, 27, -11.9, 0xffbe60, 9, 1.9);
    // Out of the wind of the one on to the wind of the other.
    ascent(m, r, 6, -6, [0, 8, 16, 24], laced, { north: 7.4 });
    deck(m, -13.4, -13.4, 0.46, 0.4, 24, { open: 'nw' });
    ascent(m, r, -6, -6, [24, 28.7, 33.4, 38], laced, { north: 7.4 });
    // Ease the square corner of the porch. From the east chimney
    // a shoulder used to catch between the doorpost and the wall.
    beam(m, [-5.2, 38.41, -12.11], [-7.37, 38.41, -12.57], 0.22, 0.82, timber);
    beam(m, [-5.2, 38.86, -12.11], [-7.37, 38.86, -12.57], 0.25, 0.09, brass);
    deck(m, 8, 9, 13.4, 13.4, 34, { open: 'es' });
    // The exposed landings span the bays of the tower. Carry each
    // edge on a transom with knees back to the post, clear of the slots.
    const oak = deco({ ...timber, tint: 0x977054, glow: 0.22 });
    for (const [x, y, z] of [[6, 8, -12], [6, 16, 0], [6, 24, -12], [-6, 28.7, -12], [-6, 33.4, 0], [-6, 38, -12]]) {
      const h = y - 0.87, dir = z ? 1 : -1;
      if (y === 16) {
        // Run the middle transom back to the sill at the hatch, outside the falling line.
        beam(m, [0.55, h, -0.62], [12, h, -0.62], 0.46, 0.51, oak);
      } else beam(m, [z ? x - 6 : -12, h, z], [z ? x + 6 : 12, h, z], 0.56, 0.65, oak);
      m.box(x, h, z + dir * 3.85, 10.57, 0.35, 0.48, oak);
      for (const s of [-1, 1]) {
        const a = x + s * 5.36;
        beam(m, [a, h, z], [a, h, z + 4.32 * dir], 0.38, 0.58, oak);
        if (z || x * s > 0) beam(m, [x + s * 5.8, h - 3, z], [a, h, z + 3.7 * dir], 0.38, 0.43, oak);
      }
    }
    for (const s of [-1, 1]) beam(m, [12, 30.8, 12], [10.25, 33.5, 11.5 + s * 1.7], 0.48, 0.56, oak);
    spot(r, 'ha-lint-3', 3.6, 24.1, -11.4);
    deck(m, 1.6, -13.4, 6, -9.8, 40.4, { open: 'n', hung: 's', to: 55.6 });
    r.mark('pim', 4, 40.4, -11.6, -Math.PI / 2);
    // A belaying pin each side of the lip. The bight can go right
    // down to the porch, between the two chimneys.
    for (const x of [3.1, 4.1]) {
      m.box(x, 40.18, -9.77, 0.14, 0.42, 0.8, brass);
      m.bar([x, 40.52, -9.42], [x, 40.52, -10], 0.12, brass, 6);
    }
    for (const p of [[0, 52.4, 6], [0, 65.4, -6], [12, 52.4, 4]]) r.mark('perch', p[0], p[1], p[2]);
    // Where the wind would show, if there were any: strips on every corner that sticks out.
    for (const [i, [x, y, z]] of ([[-12.6, 43, -12.6], [12, 55, 12.6], [-12.6, 62, 12.6], [12.6, 36, 12.6], [0.6, 24.6, 12.6], [-12.6, 16, 12.6], [12.6, 70, -12.6], [-12.6, 76, -12.6]] as P[]).entries()) {
      m.bar([x * 0.96, y, z * 0.96], [x, y, z], 0.05, deco(timber), 4);
      pennant(m, x * 0.98, y, z * 0.98, 2.2 + (i % 3) * 0.6, x > 0 ? Math.PI - 0.5 : 0.5, NOTE[i % 5]);
    }
    // Higher up, the mooring ties have frayed into long streaming
    // ends. Each is still hitched round a cross timber.
    for (const [x, y, z, side] of [[-12, 44, 0, 1], [0, 44, 12, -1], [12, 56, 12, -1], [12, 68, 0, -1], [-12, 56, -12, 1]]) {
      for (let j = 0; j < 3; j++) {
        const tie = deco({ tex: 'greyfelt', tint: j === 0 ? 0xffa500 : 0xffde90, glow: j === 0 ? 0.87 : 0.52, double: true });
        const at = (t: number, e: number): P => [
          x + side * (0.44 + 0.87 * j + t * (3.7 + 2 * j) + 1.16 * Math.sin(t * Math.PI * 2) + e * 0.32 * (1 - 0.78 * t)),
          y - t * (11 + 2.2 * j) + 0.34 * e * t,
          z + (z > 0 ? -1 : 1) * (t + Math.sin(t * 11 + j) * t * 0.85),
        ];
        for (let i = 0; i < 19; i++) m.quad(at(i / 19, -1), at(i / 19, 1), at((i + 1) / 19, 1), at((i + 1) / 19, -1), tie);
      }
    }
    // From the porch look across the shadow to the two lit cheeks
    // of the chimney. Bind the next lip and the catch in the same silk.
    const silk = deco({ tex: 'wool', tint: 0xffac1c, glow: 0.98 });
    for (const [x, y, h] of [[9, 0, 8], [9, 12.8, 24], [-3, 24, 28.7], [-3, 30.2, 38]]) {
      for (const s of [-1, 1]) {
        if (y === 24) {
          const iron = deco({ tex: 'iron', tint: 0x665143, glow: 0.22 });
          const a = x + s * 1.6;
          m.box(a, y, -6.15, 0.59, 0.13, 3.43, iron, 'b');
          for (const z of [-7.48, -4.82]) {
            m.box(a, y + 0.12, z, 0.44, 0.43, 0.54, iron, 'b');
            m.box(a, y + 0.55, z, 0.48, 0.08, 0.58, brass, 'b');
          }
        }
        for (const z of [-7.24, -5.06]) m.box(x + s * 1.61, y, z, 0.26, h + 0.22 - y, 0.46, silk, 'tb');
        for (let v = y + 0.48; v < h - 0.57; v += 1.2) for (const dir of [-1, 1]) {
          const a = x + s * 1.72;
          const z = -6.15 + dir * 0.98;
          m.quad([a, v, z], [a, v + 0.21, z], [a, v + 0.71, -6.15], [a, v + 0.5, -6.15], { ...silk, double: true });
        }
        for (const z of [-7.5, -4.8]) m.box(x + s * 1.6, y, z, 0.29, h + 0.26 - y, 0.12, brass, 'tb');
      }
      m.lamp(x, h - 1.6, -6.34, 0xffb343, 9, 3.8);
    }
    for (const [x, y] of [[6, 8], [-6, 28.7]]) {
      for (const [z, level] of [[-7.48, y], [-4.52, y === 8 ? 16 : 33.4]]) {
        m.box(x, level - 0.36, z, 10.88, 0.29, 0.19, silk);
        m.lamp(x - 3, level + 1.1, z, 0xffd081, 7, 2.7);
      }
    }
    // Leave the windward landings bare. Only the light picks out Pim's place.
    m.lamp(3.8, 42.5, -10.4, 0xffc976, 12, 2.1);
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
export default shapes;
export type { Kit };
