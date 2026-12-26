/** Scenery of the upper Creel: the Turning Stair, Spindle Wood, the High Racks, the Wind Gap, Washing Day and the Rising Room. */
import type { P } from '../../../areas/mason';
import type { Shapes } from '../../types';
import { beam, chance, deco, drape, ledge, railing, sag, tau, tube, turned } from '../../kits/common';
import { bobbin, bobbinStair, hue, kept, nook, pulley, quills, RED, sheet, shelf, slats, spindle, threads, turnedWood, vent, wood } from '../../kits/creel';
import { bleached, cracks, day, doorways, drift, DYES, ground, racked, gapped, rafters, boards, brace, darker, deck, dusty, lampHung, lampOn, lines, post, press, spot, stack, tie, uprights, walling, warp } from './scaffold';
import { litter, skeins, stub, trolley, worn } from './dress';
import { laced } from '../../../player/holds';
import { LANES, SPINDLES, STAIR, WEB, WHEEL } from './sites';

const W = Math.PI / 2,
  rail = { style: 'wood', tint: 0x9a7e58 } as const;

const shapes: Shapes = {
  turning(m, r) {
    doorways(m, r);
    r.floor(boards);
    // The higher one gets, the more of the afternoon comes in.
    for (const s of ['n', 's', 'e'] as const) r.wall(s, { ...walling, cell: 4 }, { reveal: boards });
    gapped(m, r, 'w', { ...walling, cell: 4 }, -1, 13.2, 17, 45);
    cracks(m, r, 's', -13, 13, 3, 24, 10, { power: 0.9 });
    r.outlook();
    r.daylight();
    r.ceiling({ ...darker(walling), cell: 5 });
    const { x, z, r: R, high } = STAIR;
    uprights(m, r, { skip: (a, b) => a === x && b === z });
    // The upright in the middle is a turned one: everything hangs on it.
    turned(m, x, 0, z, Array.from({ length: 9 }, (_, i): [number, number] => [(47.4 * i) / 8, 0.75 - i * 0.02]), 10, { ...turnedWood, tint: 0xb89468, cell: 5 }, { caps: false });
    for (const y of [16, 28, 40]) turned(m, x, y, z, [[0, 0.78], [0.15, 1], [0.45, 1], [0.6, 0.78]], 10, deco({ tex: 'brass', tint: hue.brass }), { caps: false });
    // Where the thread comes up out of the boards and where it goes over.
    turned(m, x, 0, z, [[0, R + 1.35], [0.3, R + 1.3], [0.3, R + 1.1], [0.02, R + 1.05]], 28, { ...wood, cell: 99 }, { caps: false });
    // The stair returns under the boards. A slotted iron cover sits flush on the solid floor.
    const iron = deco({ tex: 'iron', tint: 0x695444 }), bronze = deco({ tex: 'brass', tint: 0xad7d43 });
    turned(m, x, 0.01, z, [[0, R + 1.09], [0.03, R + 1.09]], 28, deco({ tint: 0x271917 }), { caps: 'top' });
    for (let i = 0; i < 36; i++) {
      const at = (u: number, h: number, r: number): P => [x + Math.sin((i + u) * tau / 36) * r, h, z + Math.cos((i + u) * tau / 36) * r];
      const cap = (a: number, b: number, h: number) => m.quad(at(a, h, 1.4), at(a, h, 5.24), at(b, h, 5.24), at(b, h, 1.4), iron);
      cap(0.08, 0.92, 0.107);
      m.quad(at(0.08, 0.107, 1.4), at(0.08, 0.044, 1.4), at(0.08, 0.044, 5.24), at(0.08, 0.107, 5.24), { ...iron, double: true });
      if (i % 3 === 0) m.quad(at(-0.06, 0.048, 2), at(-0.06, 0.048, 4.8), at(0.06, 0.048, 4.8), at(0.06, 0.048, 2), deco({ tint: 0xde873e, glow: 0.46 }));
    }
    for (const radius of [3.4, 5.16]) turned(m, x, 0.055, z, [[0, radius + 0.08], [0.095, radius + 0.08], [0.095, radius - 0.08], [0, radius - 0.08]], 36, bronze, { caps: false });
    turned(m, x, 0.04, z, [[0, 1.65], [0.16, 1.65], [0.24, 1.32], [0.62, 1.11], [0.7, 1.11], [0.78, 0.72]], 14, iron, { caps: false });
    m.lamp(x, 1.1, z - 1.9, 0xff994a, 9, 1.3);
    tie(m, [-13.4, high + 6.4, z], [13.4, high + 6.4, z], 0.8);
    beam(m, [x, high + 6, z], [x, high + 4, z + 2.6], 0.78, 0.74, { ...post, solid: false });
    pulley(m, x, high + 4, z + 2.6, 4.4, { yaw: 0 });
    // Storeys: one passes three of them, each with a use, and sees the last one from the next.
    deck(m, -13.4, -13.4, -3.3, 7.8, 30, { open: 'wn' });
    for (const q of [-8, 4]) tie(m, [-13.4, 29.6, q], [-3.4, 29.6, q]);
    railing(m, [[-3.5, 30, -12.8], [-3.5, 30, -1.6]], rail);
    deck(m, -13.4, -13.4, 8, -2.6, 6, { open: 'wn' });
    for (const x of [-10, 2]) tie(m, [x, 5.6, -13.4], [x, 5.6, -2.8]);
    for (const x of [-9, -2, 7]) brace(m, [x, 5.6, -2.9], [x, 2.4, -6]);
    for (const x of [-9, -2, 7]) {
      m.box(x, 0, -6.1, 0.5, 5.4, 0.5, post, 'tb');
      m.box(x, 5.17, -6.1, 0.72, 0.55, 1.4, { ...post, solid: false });
    }
    deck(m, -13.4, -13.4, -9.42, 13.4, 18, { open: 'wns' });
    for (const q of [-8, 4]) tie(m, [-13.4, 17.6, q], [-9.75, 17.6, q]);
    railing(m, [[-9.8, 18, -7], [-9.8, 18, 3]], rail);
    railing(m, [[-9.8, 18, 5], [-9.8, 18, 13]], rail);
    railing(m, [[-9, 6, -2.8], [-3.4, 6, -2.8]], rail);
    railing(m, [[3.4, 6, -2.8], [7.8, 6, -2.8]], rail);
    // What drives it: a wheel at the foot, and a belt from there up a chimney of boards to the top storey. The chimney is as wide as somebody
    // who can hold on to one side would like it to be.
    const [c0, c1, cz] = [-9.3, -6.2, 8.2],
      flank = { ...walling, cell: 4, double: true };
    for (const x of [c0, c1]) m.box(x, 0, (cz + 13.4) / 2, 0.24, 31.2, 13.4 - cz, flank, 'b');
    m.box((c0 + c1) / 2, 3.4, cz, c1 - c0, 26.6, 0.24, flank, 'b');
    for (let y = 8; y < 30; y += 7) m.box((c0 + c1) / 2, y, cz - 0.02, c1 - c0 + 0.5, 0.4, 0.4, post);
    for (const s of [-0.5, 0.5]) m.quad([-7.75 + s - 0.3, 0.6, 13.3], [-7.75 + s + 0.3, 0.6, 13.3], [-7.75 + s + 0.3, 33, 13.3], [-7.75 + s - 0.3, 33, 13.3], deco({ tex: 'cloth', tint: 0xd8c6a0, double: true }));
    for (const x of [c0, c1]) m.box(x, 31.12, 13, 0.46, 2.42, 0.79, { ...post, solid: false });
    tube(m, [[-9, 33, 13], [-6.4, 33, 13]], 0.5, { ...turnedWood, solid: 'wood' }, { n: 9 });
    laced(m, c0 + 0.13, 0.4, 10.8, 29.4, { yaw: W });
    laced(m, c1 - 0.13, 0.4, 10.8, 29.4, { yaw: -W });
    m.lamp(-7.75, 5, 11, hue.lamp, 12, 1.3);
    m.lamp(-7.75, 20, 11, hue.lamp, 14, 1.2);
    r.mark('wheel', WHEEL.x, WHEEL.y, WHEEL.z);
    m.box(WHEEL.x, 0, WHEEL.z, 1.5, 0.5, 3.4, post, 'b');
    for (const s of [-1, 1]) m.box(WHEEL.x + s * 0.62, 0.5, WHEEL.z, 0.2, 2.4, 0.7, post, 'b');
    // One pin holds the stair. From a step that holds still there is a jump to the shelf with the patch on it.
    deck(m, 9.8, 5, 13.4, 11.4, 26.6, { open: 'e' });
    for (const q of [5.6, 10.8]) brace(m, [10.1, 26.2, q], [13.2, 21.8, q]);
    shelf(m, 11.2, 24.2, 3, 3.6, 4.4, { yaw: -W, brackets: 2 });
    spot(r, 'cr-patch-stair', 12.2, 26.6, 8.4, -W);
    lampOn(m, r, 13.3, 29.6, 8.2, -W, { reach: 9, power: 1.2 });
    stack(m, -11.6, 6, 0, 12, 3, { yaw: W, deep: 1.6 });
    stack(m, 4, 0, -11.8, 16, 1, { deep: 1.4, shelf: 5, each: 1.5, flat: false, stand: 1 });
    stack(m, 0, 6, -11.8, 14, 7, { deep: 1.4 });
    slats(m, r, 5, 7, 13.1, 9, 30, { yaw: Math.PI, reach: 20, power: 1.2, gap: 0.24 });
    lampOn(m, r, 13.3, 4.2, 4, -W, { reach: 11, power: 1.3 });
    lampOn(m, r, -13.3, 33.6, -4, W, { reach: 13, power: 1.4 });
    lampHung(m, r, -6, 47.4, -5, 4, { reach: 15, power: 0.9 });
    warp(m, r, -12, 12, 45.6, 45.6, { n: 20 });
    nook(m, r, 10, 0, 9.8, 'winding', { s: 4 });
    for (const [a, y, b] of [[-11, 18, 9], [-6, 6, -10.6]]) r.mark('den', a, y, b);
    r.mark('perch', -13, 42, 8);
    racked(m, r, 'n', -13, 13, 29, 45);
    racked(m, r, 'e', 3, 13, 0, 24);
    racked(m, r, 'e', -13, -3, 0, 40);
    worn(m, [[12.7, 0.3], [5.6, 0.3]]);
    skeins(m, [-3.2, 29.1, -12.4], [-3.2, 29.1, -2], 7, { long: 3.2 });
    trolley(m, 9.6, 0, -8.8, 0.3, { load: [DYES[4], DYES[0]] });
  },

  spindles(m, r) {
    bleached(m, 0.7);
    doorways(m, r);
    r.floor(boards);
    // Low sun through a wood: the whole west side is off, from the height of a door up.
    for (const s of ['n', 's', 'e'] as const) r.wall(s, { ...walling, cell: 4 }, { reveal: boards });
    gapped(m, r, 'w', { ...walling, cell: 4 }, -20, 20, 5, 33);
    cracks(m, r, 's', -18, 18, 4, 32, 9);
    r.outlook();
    r.daylight();
    r.ceiling({ ...darker(walling), cell: 5 });
    // None where a spindle that carries the web stands: one has to get round those.
    uprights(m, r, { skip: (x, z) => SPINDLES.slice(0, 8).some(([a, b]) => Math.hypot(a - x, b - z) < 2.2) });
    // The spinning frame: wall to wall, fourteen metres high, and no shelf on it to climb by.
    press(m, 0, 0, -5, 38.4, 14, 4, { open: 'ew' });
    // The working spindles stand on the floor. Keep the faces of the frame clear behind them.
    for (const [x, z, h, k] of SPINDLES) spindle(m, x, 0, z, h, { tint: threads[k ?? 0], thick: 0.16 + h * 0.012 });
    for (const [a, b] of WEB) {
      r.mark('web', ...a);
      r.mark('web', ...b);
    }
    // Where the way changes lines there is a collar on the spindle, as wide as a cartwheel: a Reacher's idea of a rest.
    for (const [x, z, y] of [[13, 9.5, 2.5], [3.5, 12, 5.3], [-6, 9, 8.1], [-13, 2, 10.7], [11, -14, 9.9], [3.6, -16, 6.1], [-8, -13, 2.5]]) {
      turned(m, x, y - 0.6, z, [[0, 0.5], [0.1, 0.62], [0.32, 1.3], [0.6, 1.34]], 12, { ...turnedWood, tint: 0xb89468 });
      turned(m, x, y - 0.02, z, [[0, 1.34], [0.03, 1.28]], 12, deco({ tint: 0xf4dcae }), { caps: false });
    }
    r.mark('spinner', 0, 16.2, 2.8);
    r.mark('larder', 8.4, 17, 6);
    // Up to the first line from the floor, on either side.
    bobbin(m, 15, 0, 7.6, 2.4, { tint: threads[0], wide: 0.5 });
    bobbin(m, 16.6, 0, 9.4, 1.2, { tint: threads[2], wide: 0.7 });
    bobbin(m, -10.4, 0, -12, 2.4, { tint: threads[0], wide: 0.5 });
    bobbin(m, -11.6, 0, -14, 1.2, { tint: threads[2], wide: 0.7 });
    // A loft beside the web, for whoever climbs a spindle to its end.
    deck(m, -14, 10, -8.7, 14.6, 17);
    for (const x of [-13.6, -10]) {
      m.box(x, 0, 14.15, 0.56, 16.58, 0.56, { ...post, solid: false }, 'b');
      beam(m, [x, 16.63, 10.9], [x, 13.4, 14.15], 0.38, 0.39, { ...post, solid: false });
    }
    spot(r, 'cr-notion-bobbin', -11.8, 17, 11.6);
    lampHung(m, r, -11.8, 35.4, 12.4, 14.4, { reach: 9, power: 1 });
    // The upper sheet runs between rollers seated in the side walls.
    for (const [y, z] of [[34.6, -18], [23.1, 16]]) m.bar([-19.48, y, z], [19.48, y, z], 0.37, { ...turnedWood, solid: false }, 10);
    sheet(m, [-18, 34.6, -18], [18, 34.6, -18], [-18, 23.1, 16], [18, 23.1, 16], 26, { bars: false, tint: threads[2], r: 0.055 });
    lampOn(m, r, 19.3, 4.2, 10.4, -W, { reach: 12, power: 1.3 });
    lampOn(m, r, -19.3, 6, 6, W, { reach: 13, power: 1 });
    lampHung(m, r, 0, 35.4, 6, 12, { reach: 18, power: 1.2, size: 1.3 });
    lampHung(m, r, 4, 35.4, -13, 20, { reach: 17, power: 1.2 });
    lampOn(m, r, 4, 4.4, -19.3, 0, { reach: 10, power: 1.2 });
    nook(m, r, -14, 0, 15, 'bobbins', { s: 4 });
    for (const [x, z] of [[14, -14], [-15, -9], [9, -17]]) r.mark('den', x, 0, z);
    racked(m, r, 'n', 3.4, 19, 0, 32);
    racked(m, r, 'n', -19, -3, 0, 32);
    racked(m, r, 'e', -19, 11, 0, 32);
    worn(m, [[18.6, 13.8], [15.4, 11.6]]);
    worn(m, [[-0.4, -18.6], [-3.4, -16.6], [-10, -15]]);
  },

  highracks(m, r) {
    bleached(m, 0.55);
    r.floor({ ...ground, cell: 4 });
    doorways(m, r);
    for (const s of ['n', 's', 'e'] as const) r.wall(s, { ...walling, cell: 5 }, { reveal: boards });
    // The wind comes in where the boards went: at the west end, and through the roof.
    gapped(m, r, 'w', { ...walling, cell: 5 }, -3, 17, 15, r.h, { planks: 5 });
    r.outlook();
    r.daylight();
    rafters(m, r, { ...darker(walling), cell: 6 }, 0);
    // The southern row of uprights ends in the racks it holds up, which is as well, for the doors are there.
    uprights(m, r, { skip: (x, z) => z === 16 || (x === -24 && z === 4) });
    // Three rows of racks, tall as streets. One goes along the tops of them.
    const top = (x: number, z: number, w: number, h: number) => press(m, x, 0, z, w, h, 2.8, { open: z > 12 ? 's' : '' });
    top(-10.6, 15.8, 13, 28);
    top(2.2, 15.8, 5.6, 27);
    top(11.4, 15.8, 5.6, 26.4);
    top(20.6, 15.8, 6, 26);
    // Over the bottom door the row is a bridge, so that one can come out under it.
    deck(m, 23.8, 14.1, 30.4, 17.4, 26, { open: 'sw' });
    for (const z of [14.4, 17]) m.box(30.1, 0, z, 0.44, 25.3, 0.44, post, 'tb');
    top(11, 4, 18, 26.4);
    top(4, -8, 24, 26);
    beam(m, [12, 26.2, 14.2], [12, 26.2, 5.6], 1, 0.6, boards);
    beam(m, [6, 26.1, 2.4], [6, 25.9, -2], 1, 0.6, boards);
    // The end of the last one sticks out over nothing, and so does Pim.
    beam(m, [-8, 25.7, -8], [-15.4, 25.7, -8], 1.2, 0.6, boards);
    beam(m, [-13, 25.8, -8], [-8.2, 21.6, -8], 0.26, 0.3, deco(post));
    r.mark('pim', -14.4, 26, -8, -W);
    // From the west end of the first row a stair of bobbins somebody has pinned for good.
    deck(m, -27.6, 7.8, -17.4, 17.4, 28, { open: 's' });
    for (const x of [-27, -18]) brace(m, [x, 27.6, 8.2], [x, 21, 17.2]);
    for (const x of [-27.2, -17.8]) m.box(x, 0, 17, 0.5, 27.7, 0.5, post, 'tb');
    bobbinStair(m, -24, 6, 4, 21.7, { r: 2.6, rise: 0.9, from: -0.55 });
    deck(m, -35.4, -15, -20.4, 1, 6, { open: 'w' });
    m.box(-24, 0, 4, 1.2, 6, 1.2, post, 'tb');
    for (const x of [-34.6, -28, -21.2]) for (const z of [-14.4, 0.4]) m.box(x, 0, z, 0.5, 5.7, 0.5, post, 'tb');
    ledge(m, -24, 5.6, 2.6, 5, 0.42, 3.4, wood, { top: boards, lip: false });
    railing(m, [[-20.6, 6, -14.6], [-20.6, 6, -5]], rail);
    // Up from the floor to that landing.
    for (let i = 0; i < 3; i++) bobbin(m, -18.4 + i * 0.2, 0, -8.6 + i * 2.6, 1.6 * (3 - i), { tint: threads[i % 2 ? 2 : 0], wide: [0.24, 0.36, 0.7][i], n: 10 });
    // The bed is on a shelf, between two bobbins, out of the wind.
    for (const s of [-1, 1]) bobbin(m, -22.6 + s * 2.6, 28, 15.6, 2.6, { tint: threads[0] });
    r.mark('bed', -22.6, 28, 15.4, Math.PI);
    lampHung(m, r, -22.6, 39.4, 14, 8.4, { reach: 13, power: 1.4 });
    // Hoist rope by the bottom door: eight seconds to the top.
    tie(m, [18.3, 31.6, 12], [30.7, 31.6, 12], 0.5);
    // Two gallows on the tops of the row carry it out over the drop.
    for (const x of [18.8, 30.1]) {
      m.box(x, 26, 15.2, 0.4, 5.7, 0.4, post, 'b');
      beam(m, [x, 31.24, 15.46], [x, 31.22, 11.6], 0.3, 0.36, post);
      beam(m, [x, 28.8, 15.1], [x, 31.1, 12.8], 0.22, 0.26, deco(post));
    }
    tube(m, [[22, 31, 12.4], [22, 0.3, 12.4]], 0.07, deco({ tex: 'twist', uv: 0.5, tint: hue.dust }), { n: 6, hold: 'pole' });
    // Out of the Cards, down three shelves.
    deck(m, 29.6, -17.4, 35.4, -10, 20, { open: 'en' });
    for (const z of [-16.6, -10.6]) brace(m, [30, 19.6, z], [35.2, 14, z]);
    shelf(m, 26.6, 13.4, -15.4, 4.4, 4, { brackets: 2, thick: 0.6 });
    shelf(m, 31, 7, -15.4, 4.4, 4, { brackets: 2, thick: 0.6 });
    // The wind comes in where the boards are gone.
    for (const x of [-18, 6, 26]) slats(m, r, x, 14, -17.1, 9, 22, { reach: 22, power: 1.1, gap: 0.5, every: 1.5 });
    m.zone('wind', 0, 24, 0, 70, 12, 34, { id: 'gust', way: [0, 0, 5.5] });
    for (const [x, z] of [[-30, 10], [31, 0], [-6, 0], [24, -4]]) bobbin(m, x, 0, z, 3 + (x & 1), { tint: threads[0] });
    nook(m, r, 27, 0, 8, 'bobbins', { s: 4.4 });
    lampOn(m, r, -11.7, 33, 17.3, Math.PI, { reach: 13, power: 1.3 });
    lampOn(m, r, 22, 30.8, 17.3, Math.PI, { reach: 12, power: 1.2 });
    lampOn(m, r, -35.3, 10.4, -7, W, { reach: 13, power: 1.3 });
    lampOn(m, r, 29, 3.8, 17.3, Math.PI, { reach: 11, power: 1.3 });
    lampHung(m, r, -2, 39.4, -2, 8, { reach: 20, power: 0.8 });
    warp(m, r, -30, 34, 37.6, 37.6, { n: 34 });
    for (const [x, z] of [[8, 10], [-8, -13]]) r.mark('den', x, 0, z);
    for (const [x, y, z] of [[2, 26, -8], [-34, 30, 6], [33, 27, 6]]) r.mark('perch', x, y, z);
    racked(m, r, 'n', -35, 28, 0, 12);
    racked(m, r, 'e', -8, 17, 0, 36);
    worn(m, [[25.6, 16.6], [21.6, 9.6], [-4, 9.6], [-15.4, 6.6], [-16.4, -2]]);
    // What gets in over the boarding at the west end comes down here, behind the first stair.
    day(m, r, -11.4, 0, -12, 6.4, { from: 41 });
    for (const [a, b] of [[[2, 5.4], [20, 5.4]], [[-8, -6.6], [16, -6.6]], [[17, 14.4], [-17, 14.4]], [[20, 2.6], [2, 2.6]]] as [[number, number], [number, number]][]) drift(m, a, b, 0.46);
    litter(m, 14, 0, 9.6, 3.6, 9);
    litter(m, -10, 0, 8, 3, 7);
    trolley(m, -6.6, 0, 12, 1.4, { load: [DYES[1], DYES[5], DYES[3]] });
    trolley(m, 25, 0, 0, 0.4, { load: [DYES[4]] });
    skeins(m, [-12, 12, 3.6], [-12, 12, -7.6], 7, { long: 3 });
  },

  windgap(m, r) {
    doorways(m, r);
    // The gallery is as high as the room allows: the view of the town starts only where one looks over the roller.
    const top = r.h - 11.6;
    r.floor(boards);
    for (const s of ['n', 'w', 'e'] as const) r.wall(s, { ...walling, cell: 4 }, { reveal: boards });
    r.wall('s', { ...walling, cell: 4 }, { to: top });
    // The one by the window stops under its sill.
    uprights(m, r, { skip: (x, z) => x === 10 && z === 8 });
    m.box(10, 0, 8, 0.8, r.doors['cr-wind'].at[1] - 0.3, 0.8, post, 'tb');
    // Up the inside of the back wall, to and fro, with nothing to see but boards.
    const ring: [number, number, number, number][] = [[8, -11.4, 5.8, 3.6], [0.6, -11.4, 5.8, 3.6], [-6.6, -11.4, 5.8, 3.6], [-11.6, -7.1, 3.6, 5], [-11.95, 0, 2.9, 6.4], [-11.95, 7, 2.9, 4.8]],
      n = Math.ceil((top - 1) / 2.3);
    for (let i = 0; i < n; i++) {
      // Counted so that the last one is the one under the gallery's end.
      const k = (i + 8) % (ring.length * 2 - 2),
        [x, z, w, d] = ring[k < ring.length ? k : ring.length * 2 - 2 - k],
        side = w < d;
      const y = ((i + 1) * top) / (n + 0.6);
      if (y < 3) press(m, x, 0, z, w, y, d);
      else {
        shelf(m, x, y, z, side ? d : w, side ? w : d, { yaw: side ? W : 0, brackets: 2, thick: 0.5 });
        // A strip of new wood along the front of each, or from below it is brown on brown.
        m.at(x, y, z, side ? W : 0, () => m.box(0, -0.4, (side ? w : d) / 2 + 0.04, (side ? d : w) - 0.2, 0.26, 0.06, deco({ tex: 'plank', tint: 0xf6dfae, glow: 0.35 })));
      }
      if (i % 2 === 1) stub(m, x + (side ? -1 : w / 2 - 0.5), y, z + (side ? d / 2 - 0.5 : -1.2), 9);
    }
    // The gallery under the missing plank, and what is left of the wall round it.
    deck(m, -9, 5.6, 13.4, 13.4, top, { open: 'es' });
    deck(m, -13.4, 9.6, -9, 13.4, top, { open: 'wes' });
    for (const x of lines(r, 0)) tie(m, [x, top - 0.4, 5.8], [x, top - 0.4, 13.4]);
    for (const x of [-8, 12.6]) brace(m, [x, top - 0.4, 6], [x, top - 5.6, 13.2]);
    railing(m, [[-5, top, 5.8], [13, top, 5.8]], rail);
    for (const [x, w] of [[-12.4, 2], [9.6, 7.6]]) m.box(x, top, 13.2, w, 11.4, 0.3, { ...walling, cell: 3 }, 'b');
    m.box(-2.6, top + 10.2, 13.22, 17.6, 1.19, 0.24, walling);
    railing(m, [[-11.2, top, 13], [-4, top, 13]], rail);
    // A window in the side wall, eight metres under the gallery, left open over nothing. Boards keep it from the well; a ring hangs before it.
    const sill = r.doors['cr-wind'].at[1];
    deck(m, 8, 5.9, 13.4, 13.4, sill, { open: 'es' });
    for (const z of [6.6, 12.6]) brace(m, [8.3, sill - 0.4, z], [13.2, sill - 3.8, z]);
    // Hung from the gallery's beams, so that nobody drops in from up there: the way is along underneath, from the shelves.
    m.box(7.4, sill - 1, 5.86, 11.8, top - sill + 0.2, 0.2, { ...walling, cell: 3 }, 't');
    for (const x of [1.6, 7.4]) m.box(x, sill - 1, 6.06, 0.3, top - sill + 0.2, 0.2, post, 't');
    tube(m, [[4.6, top - 0.7, 7.7], [4.6, sill + 6.7, 7.7]], 0.06, deco({ tex: 'twist', uv: 0.5, tint: hue.dust }), { n: 5 });
    r.mark('ring', 4.6, sill + 6.4, 7.7);
    lampOn(m, r, 13.3, sill + 3.6, 10.4, -W, { reach: 12, power: 1.4 });
    spot(r, 'cr-page-gap', -7, top, 10.8);
    // It's bright out there, and has been the whole way up.
    cracks(m, r, 's', -13, 13, 3, 20, 9, { power: 1 });
    cracks(m, r, 's', -13, 13, 18, top - 2, 9, { power: 1 });
    cracks(m, r, 'w', -12, 12, 6, top - 4, 8, { power: 0.9 });
    spot(r, 'cr-lint-gap', 11.6, top + 8.4, 8.6);
    shelf(m, 11.6, top + 8.4, 8.6, 3, 3, { yaw: -W, brackets: 2 });
    lampOn(m, r, 1.2, 3.6, -13.3, 0, { reach: 11, power: 1.2 });
    lampOn(m, r, 13.3, 4, -3.6, -W, { reach: 10, power: 1.1 });
    lampOn(m, r, 10, top + 3, 12.9, Math.PI, { reach: 9, power: 1 });
    bobbin(m, 9.4, 0, 9, 4.4, { tint: threads[0], loose: true });
    quills(m, 2, 0, 9, { n: 6, wide: 3, size: 1 });
    r.mark('perch', 5, top + 11.4, 13.2);
    r.mark('perch', -3, r.h - 2, -12);
    racked(m, r, 'e', -13, 5, 6, 30);
  },

  washing(m, r) {
    bleached(m, 0.5);
    doorways(m, r);
    r.floor(boards);
    // A drying floor: no roof to speak of, and the south side off from the height of a man on a ladder.
    for (const s of ['n', 'e', 'w'] as const) r.wall(s, { ...walling, cell: 4 }, { reveal: boards });
    gapped(m, r, 's', { ...walling, cell: 4 }, -32, 32, 7, r.h, { planks: 9 });
    r.outlook();
    r.daylight();
    rafters(m, r, { ...darker(walling), cell: 6 }, 7);
    uprights(m, r);
    for (const z of lines(r, 2)) tie(m, [-31.4, 22, z], [31.4, 22, z], 0.6);
    for (const x of lines(r, 0)) tie(m, [x, 10, -15.4], [x, 10, 15.4], 0.5);
    // The lines: from one end of the room to the other, at three heights. `live` hangs the sleepers on them.
    for (const [y, z, name] of [[4.4, -8, 'low'], [4.4, 5, 'low'], [8.6, -10.6, 'mid'], [8.6, 1.4, 'mid'], [8.6, 10.6, 'mid'], [14, -5, 'top'], [14, 6, 'top']] as const) {
      const pts = sag([-31.2, y, z], [31.2, y, z], 0.9, 16);
      tube(m, pts, 0.05, deco({ tex: 'twist', uv: 0.5, tint: threads[2] }), { n: 5, hold: 'cable' });
      for (const p of pts) r.mark(`line-${name}`, ...p);
    }
    // Sheets hung out to dry since the Reachers: they make the lanes. A slalom for whoever keeps to the ground.
    for (const [x, z0, z1, tint] of LANES) {
      tube(m, [[x, 5.2, z0], [x, 5.2, z1]], 0.05, deco({ tex: 'twist', tint: threads[2] }), { n: 4, hold: 'cable' });
      for (const z of [z0, z1]) m.box(x, 0, z, 0.24, 5.3, 0.24, post, 'b');
      // Whole households of them, pegged edge over edge: each sags from its pegs, none is quite as long as the next, and every other one has a border.
      const n = Math.round(Math.abs(z1 - z0) / 3.4),
        c = chance(m, x, 5, z0);
      for (let i = 0; i < n; i++) {
        const low = 0.08 + c() * 0.4,
          own = dusty([tint, 0xf0dcc0, 0xe8b8a0, 0xf4d69a, 0xc8b0c0][i ? Math.floor(c() * 5) : 0], 0.2),
          put = (u: number, v: number, out = 0): P => {
            const t = Math.max(0, Math.min(1, (i + u * 1.06 - 0.03) / n));
            return [x + Math.sin(t * 9 + v * 2) * 0.22 * (1.2 - v) + (i % 2 ? 0.03 : -0.03) + out, low + v * (5.17 - low - Math.sin(u * Math.PI) * 0.2), z0 + (z1 - z0) * t];
          },
          size = { wide: 3.4, high: 5 };
        drape(m, 4, 3, put, { tex: 'cloth', tint: own, solid: 'cloth' }, size);
        if (i % 2 === 0) for (const [v0, high, k] of [[0.05, 0.07, 1], [0.16, 0.025, 1], [0.84, 0.04, 0]]) for (const s of [-1, 1]) drape(m, 4, 1, (u, v) => put(u, v0 + v * high, s * 0.06), deco({ tex: 'cloth', tint: k ? 0x9a6284 : 0x7c88a4, double: true }), size);
      }
    }
    // In the middle of it all, a prop for the lines with a flat top, and somebody asleep on it.
    m.box(2, 0, -2, 1.3, 7, 1.3, post, 'tb');
    ledge(m, 2, 7, -2, 2.6, 0.24, 2.6, wood, { top: boards });
    r.mark('sleeper', 2, 7.24, -2);
    spot(r, 'cr-pin-wash', -2, 7.2, 1.4);
    // Whoever pegged it stood on something, and has left it there.
    bobbin(m, -6.2, 0, -3.2, 1.7, { tint: RED, wide: 0.55 });
    bobbin(m, -4.7, 0, -4.9, 3.4, { tint: kept(-4.7, 3, -4.9), wide: 0.36 });
    bobbin(m, -2.4, 0, -2.6, 5.1, { tint: kept(-2.4, 4, -2.6), wide: 0.3 });
    ledge(m, 26, 0, -11, 7, 2.2, 6, { ...wood, cell: 3 }, { top: boards });
    nook(m, r, -26, 0, -10, 'baskets', { s: 5 });
    bobbin(m, 27, 2.2, -11.6, 2, { tint: threads[0] });
    lampOn(m, r, 31.3, 4.4, 5, -W, { reach: 12, power: 1.4 });
    lampOn(m, r, -9.7, 5.2, 15.3, Math.PI, { reach: 13, power: 1.3 });
    lampHung(m, r, 14, 31.4, 0, 9, { reach: 20, power: 1, size: 1.3 });
    lampHung(m, r, -18, 31.4, 0, 9, { reach: 20, power: 1, size: 1.3 });
    slats(m, r, -31.1, 6, 0, 18, 18, { yaw: W, reach: 22, power: 1.2, gap: 0.3 });
    warp(m, r, -28, 28, 29.6, 29.6, { n: 30 });
    racked(m, r, 'n', -31, 31, 0, 28);
    racked(m, r, 'e', -15, 5, 0, 28);
    // The long tie of the west racks comes through at head height. It has been a clothes rail since the first wet day.
    skeins(m, [7, 3, -14], [7, 3, 14], 13, { long: 1.6, rod: false });
    worn(m, [[31.4, 9.3], [24, 9]]);
    worn(m, [[-9.7, 15.4], [-9.7, 8]]);
  },

  flue(m, r) {
    doorways(m, r);
    r.floor(boards);
    // Eight-sided inside, so that the air goes up it whole. The doors are in the four flat bays.
    const cell = { ...walling, cell: 6 };
    r.walls(cell, { reveal: boards });
    r.ceiling({ ...darker(walling), cell: 6 });
    uprights(m, r, { skip: (x, z) => Math.hypot(x, z) < 8 });
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const a: P = [sx * 11.4, 0, sz * 8.4],
        b: P = [sx * 8.4, 0, sz * 11.4],
        [p, q] = sx * sz > 0 ? [b, a] : [a, b];
      m.quad([p[0], 0, p[2]], [q[0], 0, q[2]], [q[0], r.h - 0.6, q[2]], [p[0], r.h - 0.6, p[2]], { ...cell, double: true });
    }
    // A ledge every storey or so, on a different side each time. Which are ways and which only shelves is for the air to say.
    for (const [y, x0, z0, x1, z1] of [[20, -11.4, 0.6, -5, 8], [50, -4, 5, 5, 11.4], [34, 5, -4, 11.4, 4], [66, -11.4, -4, -5.4, 4], [80, -4, -11.4, 4, -5.4], [92, 5.4, -4, 11.4, 4]] as const) deck(m, x0, z0, x1, z1, y, { open: x0 < -11 ? 'w' : x1 > 11 ? 'e' : z1 > 11 ? 's' : 'n' });
    for (let y = 10; y < r.h - 4; y += 12)
      for (const s of [-1, 1]) {
        beam(m, [s * 11.3, y, -8.4], [s * 11.3, y, 8.4], 0.24, 0.5, deco(post));
        beam(m, [-8.4, y, s * 11.3], [8.4, y, s * 11.3], 0.24, 0.5, deco(post));
      }
    // The grating, and over it our own air: enough to take somebody with a hat all the way.
    vent(m, 0, 0, -1, 9, 0.02);
    m.zone('updraft', 0, 0.1, -1, 9, 96, 9, { force: 34 });
    spot(r, 'cr-notion-kite', 0, 80, -9);
    for (const [y, x, z, yaw] of [[4, 4, 11.3, Math.PI], [24, -11.3, 2, W], [38, 11.3, 0, -W], [54, 4, 11.3, Math.PI], [70, -11.3, 0, W], [84, 3, -11.3, 0], [96, 11.3, 0, -W]] as const) lampOn(m, r, x, y, z, yaw, { reach: 17, power: 1.3 });
    for (let i = 0; i < 6; i++) r.mark('feather', Math.sin(i * 2.1) * 5, 4 + i * 14, Math.cos(i * 2.1) * 5);
    for (const [x, y, z] of [[-8, 66, 0], [8, 92, 0]]) r.mark('perch', x, y, z);
    racked(m, r, 'n', -8, 8, 4, 100);
    racked(m, r, 'e', -8, 8, 4, 100);
  },
};
export default shapes;
