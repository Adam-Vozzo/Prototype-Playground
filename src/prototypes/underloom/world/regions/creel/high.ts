import { damask, draught, rinse } from './piecework';
import { bow, gale, pull } from './draught';
import { greatWheel, sail } from './broadcloth';
/** Scenery of the upper Creel: the Turning Stair, Spindle Wood, the High Racks, the Wind Gap, Washing Day and the Rising Room. */
import type { Coat, P } from '../../../areas/mason';
import type { Shapes } from '../../types';
import { beam, chance, deco, drape, ledge, railing, sag, shade, sign, tau, tilted, tube, turned } from '../../kits/common';
import { bobbin, bobbinStair, hue, kept, nook, pulley, quills, RED, sheet, shelf, slats, threads, turnedWood, vent, wood } from '../../kits/creel';
import { bleached, cracks, curvedRunner, day, doorways, drift, DYES, ground, racked, gapped, rafters, boards, brace, darker, deck, lampHung, lampOn, lines, payBoard, post, press, spot, stack, strap, tie, uprights, walling, runner, gangway, panel, panels, warp } from './scaffold';
import { hank, lit, litter, skeins, streamer, stub, trolley, worn } from './dress';
import { laced } from '../../../player/holds';
import { LANES, SPINDLES, STAIR, WEB, WHEEL } from './sites';
import { cops } from './cops';
import { fallenLine, returnBelt, topBearing } from './landings';
import { hem } from './hem';
import { bays, spinningFrame } from './bays';
import { lookout } from './windward';

const W = Math.PI / 2,
  rail = { style: 'wood', tint: 0x9a7e58 } as const,
  /** What was in the rack that fell. */
  SPILT = [0xf0b0a0, 0xe8ae50, 0x74aca4, 0xb088b8, 0x7c9cc4, 0xf0dcb0];

const shapes: Shapes = {
  turning(m, r) {
    doorways(m, r, { long: { 'cr-5': 0, 'cr-3': 0 } });
    r.floor(ground);
    // The higher one gets, the more of the afternoon comes in.
    for (const s of ['n', 's', 'e'] as const) r.wall(s, { ...walling, cell: 4 }, { reveal: boards });
    gapped(m, r, 'w', { ...walling, cell: 4 }, -1, 13.2, 17, 45);
    cracks(m, r, 's', -13, 13, 3, 24, 10, { power: 0.9 });
    r.outlook();
    r.daylight();
    r.ceiling({ ...darker(walling), cell: 5 });
    const { x, z, r: R, high } = STAIR;
    uprights(m, r, { skip: (a, b) => (a === x && b === z) || (a === -10 && b === -8) });
    // Carry the last storey's post over the way in from Spindle Wood.
    m.box(-10, 0, -8, 0.8, 29.7, 0.8, post, 'tb');
    m.box(-10, 33.4, -4.7, 0.84, 0.86, 17.4, post);
    m.box(-10, 34.26, -8, 0.8, r.h - 34.26, 0.8, post, 'tb');
    for (const y of [4, 14, 24, 44]) m.box(-10, y - 0.2, -8, 0.92, 0.4, 0.92, strap);
    curvedRunner(m, [[-13.97, -7.7], [-11.6, -7.7], [-9, -7.1], [-6.5, -5], [-5.4, -1], [-5.6, 4.6]], 30, 0x9e343c, 1.3);
    greatWheel(m);
    topBearing(m, x, z);
    returnBelt(m);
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
    turned(m, x, 0.04, z, [[0, 1.65], [0.16, 1.65], [0.24, 1.32], [0.62, 1.11], [0.7, 1.11], [0.78, 0.72]], 14, { ...iron, solid: 'metal' }, { caps: false });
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
    // A strip of patchwork left to air over the edge. Its selvage is
    // visible from two turns down the screw, between the red bobbins.
    shelf(m, 10.8, 24.2, 3, 3.8, 5.2, { yaw: -W, brackets: 2 });
    const edge = (u: number, v: number): P => [
      9.69 + Math.max(0, v - 0.75) * 4.6 - Math.sin(u * 11 + v) * 0.055,
      26.63 - Math.max(0, 0.75 - v) * (2.36 + 0.16 * Math.sin(u * 4)), 5.53 + u * 1.72,
    ];
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++)
      drape(m, 2, 1, (u, v) => edge((u + i) / 4, (v + j) / 4), deco({ tex: 'cloth', double: true, tint: (i + j) % 2 ? 0x379589 : 0xffd986, glow: 0.24 }), { wide: 0.46, high: 0.62 });
    spot(r, 'cr-patch-stair', 10.46, 26.6, 6.53, -W);
    lampOn(m, r, 13.3, 29.6, 8.2, -W, { reach: 9, power: 1.2 });
    stack(m, -11.6, 6, 0, 12, 3, { yaw: W, deep: 1.6 });
    // The rack along the north side stands clear of the pay hatch, and what is over it goes across on a beam.
    for (const [x, w] of [[-0.2, 7.6], [9.7, 4.6]]) stack(m, x, 0, -11.8, w, 1, { deep: 1.4, shelf: 5, each: 1.5, flat: false, stand: 1 });
    m.box(5.5, 5, -12.5, 3.8, 0.3, 1.5, post, '');
    payBoard(m, 5.5, 3.72, -13.4);
    stack(m, 0, 6, -11.8, 14, 7, { deep: 1.4 });
    slats(m, r, 5, 7, 13.1, 9, 30, { yaw: Math.PI, reach: 20, power: 1.2, gap: 0.24 });
    lampOn(m, r, 13.3, 4.2, 4, -W, { reach: 11, power: 1.3 });
    lampOn(m, r, -13.3, 33.6, -4, W, { reach: 13, power: 1.4 });
    lampHung(m, r, -6, 47.4, -5, 4, { reach: 15, power: 0.9 });

    nook(m, r, 10, 0, 9.8, 'winding', { s: 4 });
    for (const [a, y, b] of [[-11, 18, 9], [-6, 6, -10.6]]) r.mark('den', a, y, b);
    r.mark('perch', -13, 42, 8);
    racked(m, r, 'n', -13, 13, 29, 45);
    racked(m, r, 'e', 3, 13, 0, 24);
    racked(m, r, 'e', -13, -3, 0, 40);
    worn(m, [[12.7, 0.3], [5.6, 0.3]]);
    // They stood in line here on Saturdays.
    worn(m, [[5.5, -13], [5.5, -6.6], [9.6, -1.6]]);
    // The first storey was where they sat and waited for it to stop: a long cloth, and what they dropped.
    runner(m, [[-12.4, -8.4], [-4, -8], [6.8, -8.6]], 1.7, 0x7e66b4, 6);
    runner(m, [[-11.6, -5.4], [-11.4, 6.6]], 1.4, 0x4cb0ac, 18);

    drift(m, [13.2, -12.6], [13.2, -2], 0.45);
    drift(m, [-5.4, 13.2], [-1, 13.2], 0.4);
    skeins(m, [-3.2, 29.1, -12.4], [-3.2, 29.1, -2], 7, { long: 3.2 });
    trolley(m, 9.6, 0, -8.8, 0.3, { load: [DYES[4], DYES[0]] });
    // The handcart's bobbins are dressing. Let the two wound tops carry feet.
    m.hand(9.6, 0, -8.8, 0.3, () => {
      m.clip(-0.168, 0.66, 0.75, 0.68, 0.95, 0.68, 'wood');
      m.clip(0.3, 0.66, -0.1, 0.56, 0.79, 0.56, 'wood');
    });
  },

  spindles(m, r) {
    bleached(m, 0.7);
    doorways(m, r);
    r.floor(ground);
    // Low sun through a wood: the whole west side is off, from the height of a door up.
    for (const s of ['n', 'e'] as const) r.wall(s, { ...walling, cell: 4 }, { reveal: boards });
    gapped(m, r, 'w', { ...walling, cell: 4 }, -20, 20, 5, 33, { sun: [-20, 6] });
    // And round the corner by the loft: from up there one looks straight down at the town, from its bow to its stern.
    gapped(m, r, 's', { ...walling, cell: 4 }, -20, -4.6, 5, 33, { posts: false, sun: false });
    cracks(m, r, 's', -2, 18, 4, 32, 6);
    r.outlook();
    r.daylight();
    r.ceiling({ ...darker(walling), cell: 5 });
    // None where a spindle that carries the web stands: one has to get round those.
    uprights(m, r, { skip: (x, z) => (x === -12 && z === 14) || SPINDLES.slice(0, 8).some(([a, b]) => Math.hypot(a - x, b - z) < 2.2) });
    // The one in the corner goes up to the loft and no further: it would stand in the middle of the view.
    uprights(m, r, { skip: (x, z) => x !== -12 || z !== 14, to: 16.4 });
    // The spinning frame: wall to wall, fourteen metres high, and no shelf on it to climb by.
    spinningFrame(m);
    // The working spindles stand on the floor. Keep the faces of the frame clear behind them.
    // It is a wood, and it is in leaf: greens for the tall ones, and here and there one that has turned.
    cops(m);
    for (const [a, b] of WEB) {
      r.mark('web', ...a);
      r.mark('web', ...b);
    }
    r.mark('spawn.cr-5', 17.5, 0.04, 14.25, -2.07);
    r.mark('spawn.cr-6', 0.3, 0.04, -17.7, -0.91);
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
    railing(m, [[-13.8, 17, 10.3], [-13.8, 17, 14.4], [-9, 17, 14.4]], { style: 'wood', h: 0.88 });
    runner(m, [[-9.1, 11.7], [-11.7, 11.6], [-13.4, 12.6]], 1.2, 0x548a82, 17);
    spot(r, 'cr-notion-bobbin', -11.8, 17, 11.6);
    lampHung(m, r, -11.8, 35.4, 12.4, 14.4, { reach: 9, power: 1 });
    // A lit rest among the trees. The cross threads stand out against the shaded frame.
    m.lamp(12, 5.4, 11.7, 0xffdc98, 9, 1.66);
    m.lamp(-5, 10.6, 10.1, 0xffdb96, 10, 1.6);
    m.lamp(-7.5, 5.3, -11.8, 0xffe9bf, 9, 1.8);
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
    bays(m, r, 'n', 3.4, 19, 32);
    bays(m, r, 'n', -19, -3, 32);
    bays(m, r, 'e', -18.65, 11, 32);
    worn(m, [[18.6, 13.8], [15.4, 11.6], [9, 9], [-1, 7.4], [-10, 5.4], [-14.6, -0.6]]);
    worn(m, [[-0.4, -18.6], [-3.4, -16.6], [-10, -15], [-13.6, -11.4]]);
    // The afternoon on the forest floor, and what the trees have dropped.
    day(m, r, -10.4, 0, 6.4, 5.6, { from: 16 });
    day(m, r, 5.4, 0, 3.6, 5, { from: 40 });
    day(m, r, 13.4, 0, 13.4, 3.6, { from: 50, seen: false });
    drift(m, [-18, -2.9], [18, -2.9], 0.55);
    drift(m, [18, -7.1], [-18, -7.1], 0.5);
    for (const [x, z] of [[4, 12.4], [-6, 9.6], [11, 2.6], [3.8, -15.4], [-8, -13]]) litter(m, x, 0, z, 2.6, 6);
  },

  highracks(m, r) {
    bleached(m, 0.55);
    r.floor({ ...ground, cell: 4 });
    doorways(m, r, { long: { 'cr-8': 0, 'cr-6': 0 } });
    for (const s of ['n', 's', 'e'] as const) r.wall(s, { ...walling, cell: 5 }, { reveal: boards });
    // The wind comes in where the boards went: at the west end, and through the roof.
    gapped(m, r, 'w', { ...walling, cell: 5 }, -3, 17, 15, r.h, { planks: 5 });
    r.outlook();
    r.daylight();
    rafters(m, r, { ...darker(walling), cell: 6 }, 0);
    // The southern row of uprights ends in the racks it holds up, which is as well, for the doors are there.
    uprights(m, r, { skip: (x, z) => z === 16 || x === -12 || x === 24 || (x === -24 && z === 4) });
    fallenLine(m);
    sail(m);
    // Three rows of racks, tall as streets. One goes along the tops of them.
    const top = (x: number, z: number, w: number, h: number) => press(m, x, 0, z, w, h, 2.8, { open: z > 12 ? 's' : '' });
    top(-10.6, 15.8, 13, 28);
    // The one between these two has come down. It leans over the street with its head against the next row, and what was in it lies where it rolled. So
    // along the tops one crosses on what somebody laid over it, and down below one goes underneath.
    tilted(m, 2.2, 0, 14.4, 0, -0.343, 0, () => {
      press(m, 0, 0, 1.4, 5.6, 27, 2.8);
      // Its foot, come up off the floor: a shelf at the height of a knee, not one to walk through.
      m.box(0, -0.16, 1.4, 5.9, 0.24, 3.1, post);
    });
    gangway(m, [-4.6, 27.96, 14.7], [3, 26.42, 5], 2.2, { cloth: 0xd8745c, hung: false });
    {
      // A line on the side the wind blows to. It holds.
      const post_ = (t: number): P => [-4.6 + 7.6 * t + 0.8, 28 - 1.54 * t, 14.7 - 9.7 * t + 0.62];
      for (const t of [0.05, 0.33, 0.61, 0.89]) {
        const [x, y, z] = post_(t);
        m.box(x, y - 0.3, z, 0.14, 1.36, 0.14, deco({ ...wood, tint: 0xe8c898, foot: 0 }));
        if (t > 0.1) tube(m, sag([post_(t - 0.28)[0], post_(t - 0.28)[1] + 0.98, post_(t - 0.28)[2]], [x, y + 0.98, z], 0.2, 5), 0.06, { tex: 'twist', uv: 0.5, tint: 0xf0d090, glow: 0.2, solid: 'cloth' }, { n: 4 });
      }
    }
    for (const [x, z, s, yaw, k] of [[-1.6, 7.2, 2.5, 0.5, 1], [5.4, 11.7, 2, 2.2, 4], [7.2, 6.8, 1.5, 1.2, 0], [0.8, 11.9, 1.5, 2.7, 5], [-3.4, 12.4, 1.2, 0.2, 3]]) bobbin(m, x, 0, z, s, { tint: SPILT[k], lie: true, yaw, n: 9, full: 1 });
    for (const [x, z, x1, z1, k] of [[-1.6, 6, -9, 12.4, 1], [5.4, 10.8, 16, 7, 4], [7.2, 6.2, -5, 6, 0], [0.8, 11, 9, 13, 5]])
      tube(m, Array.from({ length: 13 }, (_, i): P => [x + ((x1 - x) * i) / 12, 0.07, z + ((z1 - z) * i) / 12 + Math.sin(i * 1.1 + k) * 0.6 * Math.min(1, i / 3)]), 0.07, deco({ tex: 'twist', uv: 0.5, tint: SPILT[k], glow: 0.2 }), { n: 4 });
    top(11.4, 15.8, 5.6, 26.4);
    top(20.6, 15.8, 6, 26);
    // Over the bottom door the row is a bridge, so that one can come out under it.
    deck(m, 23.8, 14.1, 30.4, 17.4, 26, { open: 'sw' });
    for (const z of [14.4, 17]) m.box(30.1, 0, z, 0.44, 25.3, 0.44, post, 'tb');
    top(11, 4, 18, 26.4);
    top(4, -8, 24, 26);
    beam(m, [12, 26.2, 14.2], [12, 26.2, 5.6], 1, 0.6, boards);
    beam(m, [6, 26.1, 2.4], [6, 25.9, -2], 1, 0.6, boards);
    // Beside the beam somebody has laced a sail from row to row, drum tight. One can walk across. Or not.
    for (let i = 0; i < 5; i++)
      drape(m, 2, 6, (u, v) => {
        const [s, x] = [(i + u) / 5, 13.4 + (i + u) * 0.86];
        return [x, 26.22 - Math.sin(s * Math.PI) ** 0.6 * Math.sin(v * Math.PI) * 0.55, 14.1 - v * 8.6];
      }, { tex: 'cloth', tint: i % 2 ? 0xf6dca8 : 0xf08a3c, solid: 'drum', cell: 9, glow: 0.3 }, { wide: 0.86, high: 8.6 });
    // Between the two racks on that side it is laced to a plank, which one can step onto as well.
    beam(m, [14.1, 26.4, 14.45], [17.9, 26.03, 14.45], 0.8, 0.26, boards);
    for (const x of [13.4, 17.7]) tube(m, [[x, 26.23, 14.15], [x, 26.23, 5.45]], 0.07, deco({ tex: 'twist', uv: 0.5, tint: 0xf0dcb0 }), { n: 5 });
    for (let i = 0; i < 9; i++) for (const [z, d] of [[14.06, 0.42], [5.54, -0.42]]) beam(m, [13.5 + i * 0.52, 26.22, z], [13.6 + i * 0.52, 26.44, z + d], 0.05, 0.04, deco({ tex: 'twist', uv: 0.5, tint: 0xf0dcb0 }));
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
    // The same red as the bobbins. Bend before the upright so the turn shows from Washing Day.
    curvedRunner(m, [[-35.97, -10.7], [-34.1, -10.7], [-30.8, -9], [-27.3, -4.8], [-25.8, -0.6], [-25.5, 3.8]], 6, 0xbc3822, 1.55, 1.28);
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
    tube(m, [[22, 31, 12.4], [22, 0.3, 12.4]], 0.07, deco({ tex: 'twist', uv: 0.5, tint: 0xffe2a1, glow: 0.56 }), { n: 6, hold: 'pole' });
    // The eye sits on the near cheek of the gallows. Keep the rope itself plumb.
    m.box(22, 31.03, 12, 0.39, 0.66, 0.5, strap);
    tube(m, [[22, 30.91, 12.4], [22, 31.29, 12.4], [22, 31.37, 12.12]], 0.11, strap, { n: 6 });
    // Bound in the red of the bobbin stair where hands take hold.
    m.lathe(22, 0.26, 12.4, [[0, 0.085], [0.09, 0.14], [0.21, 0.105], [1.16, 0.105], [1.21, 0.08]], 8, deco({ tex: 'twist', uv: 0.4, tint: RED, glow: 0.5 }));
    // Out of the Cards, down three shelves.
    deck(m, 29.6, -17.4, 35.4, -10, 20, { open: 'en' });
    for (const z of [-16.6, -10.6]) brace(m, [30, 19.6, z], [35.2, 14, z]);
    shelf(m, 26.6, 13.4, -15.4, 4.4, 4, { brackets: 2, thick: 0.6 });
    shelf(m, 31, 7, -15.4, 4.4, 4, { brackets: 2, thick: 0.6 });
    // The wind comes in where the boards are gone.
    for (const x of [-14, 3, 31]) slats(m, r, x, 14, -17.1, x === 31 ? 6 : 11, 22, { reach: 22, power: 1.1, gap: 0.56, every: 1.5 });
    m.zone('wind', 0, 24, 0, 70, 12, 34, { id: 'gust', way: [0, 0, 5.5] });
    for (const [x, z] of [[-30, 10], [31, 0], [-6, 0], [24, -4]]) bobbin(m, x, 0, z, 3 + (x & 1), { tint: threads[0] });
    nook(m, r, 27, 0, 8, 'bobbins', { s: 4.4 });
    lampOn(m, r, -11.7, 33, 17.3, Math.PI, { reach: 13, power: 1.3 });
    lampOn(m, r, 22, 30.8, 17.3, Math.PI, { reach: 12, power: 1.2 });
    lampOn(m, r, -35.3, 10.4, -7, W, { reach: 13, power: 1.3 });
    lampOn(m, r, 22, 3.3, 14.4, Math.PI, { reach: 16, power: 6, color: 0xffdf9d });
    lampHung(m, r, -2, 39.4, -2, 8, { reach: 20, power: 0.8 });
    warp(m, r, -30, 34, 37.6, 37.6, { n: 34 });
    // On the right hand of whoever comes along the tops: more of the same, up to where nobody can reach, and two people who live in it all the same.
    racked(m, r, 's', -17, -5.4, 31.4, 39);
    racked(m, r, 's', 5.4, 17, 29.6, 38);
    for (const [x, y, k] of [[-2.8, 29.6, 1], [2.6, 27.4, 5], [1.2, 19, 2]]) lit(m, x, y, 17.4, Math.PI, DYES[k]);
    skeins(m, [5.6, 33, 5.2], [18.4, 33, 5.2], 8, { long: 2.8, tints: SPILT });
    lampHung(m, r, 3.6, 39.4, 3.4, 8.6, { reach: 13, power: 1.7 });
    // The watch light on the corner of the standing rack catches the loose ends under the fallen one.
    lampOn(m, r, 2.1, 3.45, 5.48, 0, { reach: 14, power: 5.2, color: 0xffce84 });
    lampOn(m, r, -7.9, 3.65, -6.52, 0, { reach: 16, power: 4, color: 0xffdfa6 });
    // Below the narrow plank between the other two rows, clear of the through walk.
    lampHung(m, r, 6, 25.9, -1.1, 22.3, { reach: 16, power: 4.4, size: 1.4, color: 0xffdda4 });
    // One comes out of the gap behind the fallen one, the snips sit where the plank goes over.
    for (const [x, z] of [[-2.4, 15.8], [-8, -13]]) r.mark('den', x, 0, z);
    for (const [x, y, z] of [[7, 26.4, 3.4], [-34, 30, 6], [33, 27, 6]]) r.mark('perch', x, y, z);
    racked(m, r, 'n', -35, 28, 0, 12);
    racked(m, r, 'e', -8, 17, 0, 36);
    // Two bays in the bottom row look into the same house, one at the end of each aisle.
    for (const z of [-2, 9.6]) lit(m, 35.29, 0.48, z, -W, DYES[4], { w: 4.4, h: 3.34, reach: 18 });
    worn(m, [[25.6, 16.6], [21.6, 9.6], [9.4, 9.4], [3.2, 7.4], [-3.6, 9.8], [-15.4, 6.6], [-16.4, -2]]);
    // What gets in over the boarding at the west end comes down here, behind the first stair.
    day(m, r, -11.4, 0, -12, 6.4, { from: 41 });
    for (const [a, b] of [[[2, 5.4], [20, 5.4]], [[-8, -6.6], [16, -6.6]], [[17, 14.4], [-17, 14.4]], [[20, 2.6], [2, 2.6]]] as [[number, number], [number, number]][]) drift(m, a, b, 0.46);
    trolley(m, -6.6, 0, 12, 1.4, { load: [DYES[1], DYES[5], DYES[3]] });
    trolley(m, 25, 0, 0, 0.4, { load: [DYES[4]] });
    skeins(m, [-12, 12, 3.6], [-12, 12, -7.6], 7, { long: 3 });
  },

  windgap(m, r) {
    doorways(m, r, { long: { 'cr-7': 0, 'cr-15': 0 } });
    r.mark('spawn.cr-7', -1.7, 0.03, -9.3, -1.43);
    r.mark('spawn.cr-15', 11.6, 0.04, -6.7, -1.87);
    r.mark('spawn.cr-wind', 11.85, 32.03, 7.5, -1.24);
    // The gallery is as high as the room allows: the view of the town starts only where one looks over the roller.
    const top = r.h - 11.6;
    r.floor(ground);
    for (const s of ['n', 'w', 'e'] as const) r.wall(s, { ...walling, cell: 4 }, { reveal: boards });
    // Under the gallery's edge a piece of it is out, as wide as the boards that are out up there.
    const [gone, low] = [[-5.6, 0.75], top - 4.6];
    r.wall('s', { ...walling, cell: 4 }, { to: low });
    for (const [a, b] of [[-14, -13.2], [gone[1], 14]]) panel(m, r, 's', a, b, low, top, { ...walling, cell: 4 });
    // The one by the window stops under its sill.
    uprights(m, r, { skip: (x, z) => x === 10 && z === 8 });
    m.box(10, 0, 8, 0.8, r.doors['cr-wind'].at[1] - 0.3, 0.8, post, 'tb');
    // The back wall and the side of it are one chest of drawers, as high as a church. Somebody has pulled some of them out, to and fro, all the way up,
    // and tied a rag to every handle on the way.
    const ring: [number, number, number, number][] = [[8, -11.4, 5.8, 3.6], [0.6, -11.4, 5.8, 3.6], [-6.6, -11.4, 5.8, 3.6], [-11.6, -7.1, 3.6, 5], [-11.95, 0, 2.9, 6.4], [-11.95, 7, 2.9, 4.8]],
      n = Math.ceil((top - 1) / 2.3),
      each = top / (n + 0.6),
      pale: Coat = { ...wood, tint: 0xf4d8a4, foot: 0, cell: 3, glow: 0.42 },
      brass = deco({ tex: 'brass', tint: hue.brass }),
      out = new Set<string>();
    for (let i = 0; i < n; i++) {
      // Counted so that the last one is the one under the gallery's end.
      const j = (i + 8) % (ring.length * 2 - 2),
        k = j < ring.length ? j : ring.length * 2 - 2 - j,
        [x, z, w, d] = ring[k],
        side = w < d,
        y = (i + 1) * each,
        [long, deep] = side ? [d, w] : [w, d],
        high = Math.min(y, 1.15);
      out.add(`${k}/${i}`);
      m.at(x, y, z, side ? W : 0, () => {
        ledge(m, 0, -high, 0, long, high, deep, { ...wood, foot: 0, tint: 0xb48c70, cell: 3 }, { top: boards, lip: 0xffe6bc });
        // Its face: a little wider than the box, as they are, with a handle and somebody's writing.
        m.box(0, -high - 0.06, deep / 2 + 0.05, long + 0.24, high - 0.02, 0.1, deco(pale));
        for (const v of [-high + 0.1, -0.24]) m.box(0, v, deep / 2 + 0.12, long - 0.3, 0.07, 0.05, deco({ ...wood, tint: 0xa87c58, foot: 0 }), 'n');
        for (const s of [-1, 1]) m.box(s * 0.62, -high * 0.62, deep / 2 + 0.17, 0.12, 0.12, 0.16, brass, 'ns');
        m.box(0, -high * 0.62 - 0.03, deep / 2 + 0.26, 1.46, 0.15, 0.12, brass);
        // One dark socket behind every open drawer. The runners slide out
        // with the box, but the oak knees are housed in the cupboard.
        const back = side ? -13.4 - x : -13.4 - z,
          oak = { ...post, tint: 0x936049, solid: false as const };
        m.box(0, -high - 0.39, back + 0.04, long + 0.34, high + 0.66, 0.16, { ...oak, tint: 0x473034 }, 'n');
        m.box(0, -high - 0.33, back + 0.17, long + 0.46, 0.29, 0.32, oak, 'n');
        for (const s of [-1, 1]) {
          const u = s * (long / 2 - 0.5);
          m.box(u, -high - 0.24, back + deep / 2 - 0.03, 0.27, 0.25, deep + 0.12, oak, 'nt');
          // Rebates and dovetails along the side, visible from the next drawer.
          for (const v of [-high + 0.16, -0.2])
            m.box(s * long / 2, v, 0, 0.14, 0.11, deep + 0.04, oak);
          for (const v of [-0.82, -0.56, -0.3])
            m.box(s * long / 2, v, deep / 2 - 0.13, 0.09, 0.12, 0.26, { ...oak, tint: 0xe9b079 });
          // Over the door itself the sill already bears on the lintel.
          if (i !== 1) beam(m, [u, -high - 0.94, back], [u, -high - 0.17, back + deep * 0.51], 0.19, 0.22, oak);
        }
        // The rag round the end is the first one seen from below, before the pull comes into view.
        if (!i) streamer(m, [[long / 2 - 0.4, 0.04, 1], [long / 2 + 0.1, 0.02, 1], [long / 2 + 0.14, -0.68, 1.08], [long / 2 + 0.2, -1.56, 1.19]], 0.45, 0x199f94, [0, 0, 1], 1.2, 0.68);
        const c = chance(m, 0, 0, 0, 5);
        for (const s of [-0.5, 0.42]) {
          const far = 1.3 + c() * 1.1;
          streamer(m, Array.from({ length: 4 }, (_, q): P => [s + q * far * 0.23, -high * 0.62 - q * far * 0.23, deep / 2 + 0.34 + Math.sin(q * 1.4 + s) * 0.1]), 0.36, s < 0 ? 0x17b0a0 : 0x0f8f94, [0.6, 0.6, 0], 1.8, 0.5);
        }
      });
      if (i % 2 === 1) stub(m, x + (side ? -1 : w / 2 - 0.5), y, z + (side ? d / 2 - 0.5 : -1.2), 9);
    }
    // All the others are shut, and painted, each the colour of what is kept in it, by somebody who did not have to dust them.
    const shut = (side: 'n' | 'w', k: number, mid: number, wide: number) => {
      for (let i = 0; i < n; i++) {
        if (out.has(`${k}/${i}`)) continue;
        const y = i * each + 0.07,
          h = each - 0.14;
        if (Object.values(r.doors).some((q) => q.face === side && Math.abs((side === 'n' ? q.at[0] : q.at[2]) - mid) < (q.wide + wide) / 2 + 0.3 && q.at[1] < y + h && q.at[1] + q.high + 0.4 > y)) continue;
        m.at(side === 'n' ? mid : -13.4, y, side === 'n' ? -13.4 : mid, side === 'n' ? 0 : W, () => {
          const q = m.world(0, 0, 0);
          m.box(0, 0, 0.06, wide - 0.14, h, 0.12, { tex: 'beech', tint: shade(kept(q.x, q.y, q.z), 0.92), solid: 'wood', cell: 6, foot: 0, glow: 0.42 }, 'ntb');
          if (i < 5) pull(m, wide, h);
          else m.box(0, h * 0.5, 0.2, 1.3, 0.14, 0.14, brass, 'n');
          if ((i * 3 + k) % 4 === 0) sign(m, wide * 0.3, h * 0.55, 0.14, 0.9, 0.5, 0, { tex: 'label', tint: 0xf0dcb0 });
        });
      }
    };
    for (const [k, x, w] of [[0, 8, 7.3], [1, 0.6, 7.2], [2, -6.6, 7]]) shut('n', k, x, w);
    for (const [k, z, w] of [[3, -6.9, 6.6], [4, 0, 6.8], [5, 6.6, 6]]) shut('w', k, z, w);
    // The gallery under the missing plank, and what is left of the wall round it.
    // Some of its boards went the same way: beside the seat one looks past one's own feet at the roofs.
    deck(m, -9, 5.6, 13.4, 10.4, top, { open: 'es' });
    deck(m, gone[1], 10.4, 13.4, 13.4, top, { open: 'ens' });
    m.box((gone[0] + gone[1]) / 2, top - 0.66, 10.42, gone[1] - gone[0], 0.65, 0.08, deco({ ...post, foot: 0 }), 'n', deco({ ...wood, tint: 0xffe6bc, foot: 0 }));
    deck(m, -13.4, 9.6, -9, 10.4, top, { open: 'wes', joist: false });
    // Where one comes up it is a net that goes on from the boards, as over a hold: one stands on it, and the town is under one's shoes.
    lookout(m, top);
    bow(m, top);
    gale(m);
    const cord = deco({ tex: 'twist', uv: 0.5, tint: 0xd8b888 });
    for (const [a, b] of [[[-13.4, 13.3], [gone[0], 13.3]], [[gone[0], 13.3], [gone[0], 10.4]]]) beam(m, [a[0], top - 0.2, a[1]], [b[0], top - 0.2, b[1]], 0.22, 0.24, { ...post, foot: 0 });
    for (let i = 0; i < 8; i++) for (const z of [10.42, 13.2]) turned(m, -12.8 + i, top - 0.2, z, [[0, 0.09], [0.26, 0.09]], 5, cord, { caps: false });
    for (const x of lines(r, 0)) tie(m, [x, top - 0.4, 5.8], [x, top - 0.4, x < gone[1] ? 10.2 : 13.4]);
    for (const x of [-8, 12.6]) brace(m, [x, top - 0.4, 6], [x, top - 5.6, 13.2]);
    railing(m, [[-5, top, 5.8], [13, top, 5.8]], rail);
    for (const [x, w] of [[-12.4, 2], [9.6, 7.6]]) m.box(x, top, 13.2, w, 11.4, 0.3, { ...walling, cell: 3 }, 'b');
    m.box(-2.6, top + 10.2, 13.22, 17.6, 1.19, 0.24, walling);
    railing(m, [[-11.2, top, 13], [-5.9, top, 13], [-5.9, top, 10.1], [0.4, top, 10.1]], rail);
    // The best seat in the house: drawers somebody carried up and stood one on another at the edge, no wider than one person, to see over the roller. From the top one the town is all there is.
    [[4.95, 1.6, 1.05], [3.32, 1.74, 2.1], [1.6, 1.82, 3.15]].forEach(([x, w, h], i) => {
      const q = m.world(x, top, 12),
        coat: Coat = { ...pale, tint: shade(kept(q.x + i * 9, q.y + i * 7, q.z), 0.9), glow: 0.2 };
      // Side by side and one on another without a crack: the sun is right behind them.
      for (let k = 0; k <= i; k++) m.box(x, top + k * 1.05, 12.5, w - k * 0.02 - (i - k) * 0.03, k < i ? 1.05 : 1, 1.5 - (i - k) * 0.04, k % 2 ? { ...wood, foot: 0, tint: 0x9a7458, cell: 3 } : { ...wood, foot: 0, tint: 0xb48c70, cell: 3 }, 'b');
      ledge(m, x, top + h - 0.07, 12.5, w + 0.06, 0.07, 1.56, { ...wood, foot: 0, tint: 0xb48c70, cell: 3 }, { top: boards, lip: 0xffe6bc });
      m.box(x, top + h - 0.97, 11.71, w - 0.1, 0.84, 0.07, deco(coat), 's');
      m.box(x, top + h - 0.6, 11.63, 0.9, 0.11, 0.09, brass);
      const c = chance(m, x, 3, 1, 5);
      for (const s of [-0.34, 0.26]) streamer(m, Array.from({ length: 4 }, (_, k): P => [x + s + k * 0.1, top + h - 0.56 - k * (0.2 + c() * 0.09), 11.56 - Math.sin(k + s) * 0.06]), 0.24, s < 0 ? 0x17b0a0 : 0x0f8f94, [1, 0, 0], 1.5, 0.5);
    });
    // Whoever it was came every evening: the boards say so, and the candle.
    worn(m, [[-8.2, 8.7], [-4.6, 8.2], [1.6, 8.2], [7.2, 9.6], [6.2, 12]], top, 1.9);
    stub(m, 3.9, top + 2.1, 12.9, 6);
    trolley(m, 11, top, 7.6, 0.5, { load: [DYES[1], DYES[4], DYES[3]] });
    bobbin(m, 9.2, top, 11.8, 1, { tint: threads[1], wide: 0.42 });
    litter(m, 7.4, top, 10.6, 2.2, 6);
    // Rags on a line over the gap, for the wind: they are the first thing here that moves.
    tube(m, sag([-11.2, top + 7.4, 12.9], [5.8, top + 8.6, 12.9], 1.5, 10), 0.035, deco({ tex: 'twist', uv: 0.5, tint: hue.dust }), { n: 4, caps: false });
    for (let i = 0; i < 9; i++) {
      const u = (i + 0.6) / 9.6,
        [x, y, long] = [-11.2 + 17 * u, top + 7.4 + 1.2 * u - 6 * u * (1 - u), 0.8 + ((i * 0.618) % 1) * 0.9];
      streamer(m, [[x, y, 12.9], [x + 0.06, y - long * 0.4, 12.95], [x + 0.2, y - long, 13.05]], 0.5, [0x17b0a0, 0xe9c46a, 0xd8694c][i % 3], [1, 0, 0], 2.4, 0.5);
    }
    // The town is in the middle of its evening. Lamps over its streets, one to a crossing, and what all of them make of the smoke of its stoves.
    const [ox, oy, oz] = r.plan.at!,
      lights = chance(m, 1, top, 1, 9);
    for (let i = 0; i < 22; i++) {
      const [x, z] = [((i % 3) - 1) * 12 + lights() * 5 - 2.5, -44 + i * 3.8];
      r.halo(x * (1 - Math.abs(z + 4) / 90) - ox, 2 + lights() * 9 - oy, z - oz, i % 5 ? 0xffb050 : 0xff7a3c, 3 + lights() * 4, 0.86, 0.1);
    }
    for (const z of [-30, -6, 20]) r.halo(-ox, 14 - oy, z - oz, 0xff8a38, 28, 0.26, 0.04);
    // And some of it hangs higher, half way up to whoever is looking.
    for (const [x, y, z] of [[-26, 18, 46], [-14, 12, 40]]) r.halo(x, y, z, 0xff8a38, 27, 0.22, 0.05);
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
    cracks(m, r, 's', -13, 13, 12, 22, 9, { power: 1 });
    bays(m, r, 's', -13, 13, 12);
    cracks(m, r, 's', -13, 13, 18, top - 2, 9, { power: 1 });
    // What comes in by the gap goes over everybody's head and lands on the racks across from it, near the top. That is where one is going.
    // One beam, to the west of the seat: from there nothing may stand before the town.
    r.mark('day', -9.6, top + 8, 12.8);
    m.lamp(8.6, top - 6, -3.4, hue.day, 17, 2.6);
    spot(r, 'cr-lint-gap', 7.3, top + 0.05, 8.6);
    // A running end to hold, high enough to see all the way across
    // to the ninth spindle. Clear of Kit's seat and the gap to town.
    shelf(m, -12.5, top + 4.3, 8, 4.4, 1.82, { yaw: W, brackets: 2 });
    m.lamp(-11.25, top + 5.65, 9.8, 0xffc073, 5.5, 3.3);
    for (let i = 0; i < 9; i++) bobbin(m, -12.4, top + 4.3, 6.2 + i * 0.45, 0.96, { tint: i < 8 ? hue.dust : 0xf34523, wide: 0.21 });
    bobbin(m, 11.6, top + 4.3, 9.8, 0.96, { tint: 0xf34523, wide: 0.29 });
    shelf(m, 11.6, top + 4.3, 8.6, 3, 3, { yaw: -W, brackets: 2 });
    lampOn(m, r, 1.2, 3.6, -13.3, 0, { reach: 11, power: 1.2 });
    lampOn(m, r, 13.3, 4, -3.6, -W, { reach: 10, power: 1.1 });
    lampOn(m, r, 10, top + 3, 12.9, Math.PI, { reach: 9, power: 1 });
    bobbin(m, 9.4, 0, 9, 4.4, { tint: threads[0], loose: true });
    quills(m, 2, 0, 9, { n: 6, wide: 3, size: 1 });
    r.mark('perch', 5, top + 11.4, 13.2);
    r.mark('perch', -3, r.h - 2, -12);
    bays(m, r, 'e', -13, 5, 38, 6);
    m.lamp(-5.5, 4.6, -9.2, 0xffdb9e, 9, 2.1);
    worn(m, [[-2, -12.4], [-3.4, -8.4], [2, -6], [7.6, -8.6]]);
    drift(m, [13.2, -4.5], [13.2, 6], 0.5);
    drift(m, [6, 13.2], [-12, 13.2], 0.55);
    // The hanks on the ties go up with one.
    for (const [a, b] of [[[-12.8, 17, 12.6], [13, 24, -2]], [[13, 30, 3], [-9, 38, 12.8]]] as [P, P][]) hank(m, a, b, 4.6, 3);
  },

  washing(m, r) {
    bleached(m, 0.5);
    rinse(m);
    doorways(m, r, { skip: ['cr-9'] });
    r.floor(ground);
    // A drying floor: no roof to speak of, and the south side off from the height of a man on a ladder.
    for (const s of ['n', 'e', 'w'] as const) r.wall(s, { ...walling, cell: 4 }, { reveal: boards });
    gapped(m, r, 's', { ...walling, cell: 4 }, -32, 32, 7, r.h, { planks: 9 });
    r.outlook();
    r.daylight();
    rafters(m, r, { ...darker(walling), cell: 6 }, 7);
    // Carry the post over the last turn on the tie. Its old foot was in the bend of the walk.
    uprights(m, r, { skip: (x, z) => x === -4 && z === 0 });
    m.box(-4, 10, 0, 0.8, r.h - 10, 0.8, post, 'tb');
    tie(m, [-16, 9.5, 0], [8, 9.5, 0], 0.72);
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
        const low = 0.25 + c() * 0.51,
          // Whites and colours, turn about: every lane is somebody's whole week.
          dyed = (i + Math.round(x)) % 2 === 0,
          own = dyed ? [0x2f8c88, 0xe0a044, 0xc8604c, 0x4a78a4, 0x8a5a94][(i + Math.abs(Math.round(x))) % 5] : tint,
          put = (u: number, v: number, out = 0): P => {
            const t = Math.max(0, Math.min(1, (i + u * 1.06 - 0.03) / n));
            return [x + Math.sin(t * 9 + v * 2) * 0.22 * (1.2 - v) + (i % 2 ? 0.03 : -0.03) + out, low + (1-v) * (0.26 * Math.sin(5*u+i) + 0.21) + v * (5.17 - low - Math.sin(u * Math.PI) * 0.2), z0 + (z1 - z0) * t];
          },
          // Woven small: a sheet is looked at from a step away here.
          size = { wide: 6.8, high: 10 };
        if (x === 20) {
          drape(m, 12, 6, put, { tex: 'cloth', tint: 0xdf2756, solid: 'cloth', glow: 0.55 }, size);
          if (i < 3) damask(m, i, put);
          continue;
        }
        drape(m, 6, 4, put, { tex: 'cloth', tint: x === -3 && i < 2 ? [0x575174, 0x69566e][i] : own, solid: 'cloth', glow: x === -3 ? 0.06 : dyed ? 0.14 : 0.5 }, size);
        if (!dyed) for (const [v0, high, k] of [[0.05, 0.07, 1], [0.16, 0.025, 1], [0.84, 0.04, 0]]) for (const s of [-1, 1]) drape(m, 4, 1, (u, v) => put(u, v0 + v * high, s * 0.06), deco({ tex: 'cloth', tint: k ? 0x9a6284 : 0x7c88a4, double: true }), size);
      }
    }
    // From lane to lane the line has nothing under it but the way through, and hangs there as low as it likes, with whoever sleeps on it. One goes softly.
    for (const [a, b, low] of [[[31.35, 5.2, -1.4], [20, 5.2, 2], 2.2], [[20, 5.2, 2], [11, 5.2, 4], 2.3], [[11, 5.2, 4], [-3, 5.2, 1], 2.15], [[-3, 5.2, 1], [-16, 5.2, 6], 2.25]] as [P, P, number][]) {
      const pts = sag(a, b, 5.2 - low, 16);
      tube(m, pts, 0.05, deco({ tex: 'twist', uv: 0.5, tint: threads[2] }), { n: 5 });
      for (const p of pts) r.mark('line-near', ...p);
      // Somebody's rags, to see it by.
      for (const t of [2, 14]) drape(m, 1, 2, (u, v) => [pts[t][0] + (u - 0.5) * 0.7, pts[t][1] - 1.1 * (1 - v), pts[t][2] + (0.5 - u) * 0.2], deco({ tex: 'cloth', tint: t > 8 ? 0xe0a044 : 0xc8604c, double: true, glow: 0.2 }), { wide: 0.7, high: 1.1 });
    }
    // To the lines above the lanes it is a long stretch from here, so there is something to put a foot on.
    ledge(m, -15.9, 6.4, -10.9, 1.5, 0.2, 1.3, wood, { top: boards });
    beam(m, [-15.9, 6.4, -10.4], [-15.9, 5.4, -11.7], 0.18, 0.2, deco(post));
    // In the middle of it all, a prop for the lines with a flat top, and somebody asleep on it.
    m.box(2, 0, -2, 1.3, 7, 1.3, post, 'tb');
    // Dark washing behind the prop closes out the bright racks before the last turn.
    const washingLine = sag([2, 5.4, -2], [8, 5.4, 0], 0.32, 12);
    tube(m, washingLine, 0.05, deco({ tex: 'twist', tint: threads[2] }), { n: 5 });
    for (let i = 0; i < 2; i++) {
      const panel = (u: number, v: number): P => {
        const t = (i + u) / 3, fold = Math.sin(15 * u + v) * 0.09;
        return [2 + t * 6, 5.4 - 1.28 * t * (1 - t) - v * (4.45 - i * 0.16 + 0.11 * Math.sin(u * Math.PI)), -2 + 2 * t + fold * v];
      };
      drape(m, 8, 4, panel, { tex: 'cloth', tint: i ? 0x67516c : 0x504669, solid: 'cloth' }, { wide: 2.1, high: 4.5 });
    }
    ledge(m, 2, 7, -2, 2.6, 0.24, 2.6, wood, { top: boards });
    r.mark('sleeper', 2, 7.24, -2);
    spot(r, 'cr-pin-wash', -2, 7.2, 1.4);
    // A sleeve, inside out. Two pegs hold it to the middle line beside
    // the spare pin. The cuff hangs open over the low line of sleeping scissors.
    const sleeve = (u: number, v: number): P => {
      const a = u * tau, w = 0.43 + 0.36 * v;
      return [-3.78 + Math.cos(a) * w - 0.56 * (1 - v), 4.74 + 2.99 * v + 0.1 * Math.sin(3 * a) * (1 - v),
        1.4 + Math.sin(a) * (0.34 - v * 0.32) + 0.22 * Math.sin(v * 4) * (1 - v)];
    };
    for (const [lo, hi, tint] of [[0, 0.09, 0x348982], [0.09, 0.13, 0xf6c875], [0.13, 0.17, 0x348982], [0.17, 1, 0xf6dbaf]]) {
      drape(m, 12, hi === 1 ? 5 : 1, (u, v) => sleeve(u, lo + v * (hi - lo)), deco({ tex: 'cloth', double: true, tint, glow: 0.16 }), { wide: 3.3, high: (hi - lo) * 3 });
    }
    for (const x of [-4.45, -3.13]) {
      m.box(x, 7.43, 1.4, 0.11, 0.45, 0.17, deco(turnedWood));
      m.bar([x - 0.07, 7.62, 1.4], [x + 0.07, 7.62, 1.4], 0.065, strap, 7);
    }
    // Whoever pegged it stood on something, and has left it there.
    bobbin(m, -6.2, 0, -4.3, 1.7, { tint: RED, wide: 0.55 });
    bobbin(m, -4.7, 0, -6, 3.4, { tint: kept(-4.7, 3, -4.9), wide: 0.36 });
    // Nearly unwound. The rim still gives a foothold for the pin, the waist leaves the camera room to turn.
    bobbin(m, -2.4, 0, -3.2, 5.1, { tint: kept(-2.4, 4, -2.6), wide: 0.28, full: 0.08 });
    ledge(m, 26, 0, -11, 7, 2.2, 6, { ...wood, cell: 3 }, { top: boards });
    nook(m, r, -26, 0, -10, 'baskets', { s: 5 });
    bobbin(m, 27, 2.2, -11.6, 2, { tint: threads[0] });
    lampOn(m, r, 31.3, 4.4, 5, -W, { reach: 12, power: 1.4 });
    hem(m, r.doors['cr-9']);
    lampOn(m, r, -17.4, 4.2, 15.3, Math.PI, { reach: 13, power: 1.3 });
    lampHung(m, r, 14, 31.4, 0, 9, { reach: 20, power: 1, size: 1.3 });
    lampHung(m, r, -18, 31.4, 0, 9, { reach: 20, power: 1, size: 1.3 });
    slats(m, r, -31.1, 6, 0, 18, 18, { yaw: W, reach: 22, power: 1.2, gap: 0.3 });
    racked(m, r, 'n', -31, 31, 0, 28);
    racked(m, r, 'e', -15, 5, 0, 28);
    // The long tie of the west racks comes through at head height. It has been a clothes rail since the first wet day.
    skeins(m, [7, 3, -14], [7, 3, 14], 13, { long: 1.6, rod: false });
    // Round the end of every lane, never under: that is how one wakes nobody.
    worn(m, [[31.4, 9.3], [25, 7], [21, -0.6], [15.6, 1], [11.6, 6.4], [4, 6.6], [-2, -0.6], [-5, -0.4], [-6.7, 7]]);
    for (const [x, z, w] of [[26.6, -2, 4.4], [15.4, -7, 5], [-9.4, -6, 5], [-19.4, 0, 3.6]]) day(m, r, x, 0, z, w, { from: 34 });
    drift(m, [31, -15.2], [-31, -15.2], 0.4);
  },

  flue(m, r) {
    doorways(m, r, { long: { 'cr-15': 0, 'cr-harness': 0 } });
    r.floor(ground);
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
      // Where the air slows down in the corners it was warm enough to dry thread.
      const k = 0.992;
      panels(m, 4, () => m.quad([q[0] * k, 6, q[2] * k], [p[0] * k, 6, p[2] * k], [p[0] * k, 98, p[2] * k], [q[0] * k, 98, q[2] * k], { tex: 'spools', solid: false, cell: 6, glow: 0.24 }));
    }
    // A ledge every storey or so, on a different side each time. Which are ways and which only shelves is for the air to say.
    for (const [y, x0, z0, x1, z1] of [[20, -11.4, 0.6, -5, 8], [50, -4, 5, 5, 11.4], [34, 5, -4, 11.4, 4], [66, -11.4, -4, -5.4, 4], [80, -6, -11.4, 6, -5.6], [92, 5.4, -4, 11.4, 4]] as const) {
      const wall = x0 < -11 ? 'w' : x1 > 11 ? 'e' : z1 > 11 ? 's' : 'n';
      deck(m, x0, z0, x1, z1, y, { open: wall });
      // A pair of knees under each landing. The wall end is let into
      // the boarding and the nose catches the outer joist.
      const turn = wall === 'w' || wall === 'e',
        sign = wall === 'w' || wall === 'n' ? -1 : 1,
        edge = sign < 0 ? (turn ? x1 : z1) : (turn ? x0 : z0);
      for (const u of turn ? [z0 + 0.86, z1 - 0.86] : [x0 + 0.86, x1 - 0.86]) {
        const at = (d: number, drop: number): P => turn ? [d, y - drop, u] : [u, y - drop, d];
        beam(m, at(edge + sign * 0.2, 0.48), at(sign * 11.4, 4.2), 0.33, 0.4, { ...post, solid: false });
        beam(m, at(sign * 11.26, 0.3), at(sign * 11.26, 4.6), 0.42, 0.45, { ...post, solid: false });
      }
    }
    for (let y = 10; y < r.h - 4; y += 12)
      for (const s of [-1, 1]) {
        // Not across a doorway.
        const free = (face: string) => !Object.values(r.doors).some((q) => q.face === face && q.at[1] < y + 0.6 && q.at[1] + q.high > y - 0.6);
        if (free(s < 0 ? 'w' : 'e')) beam(m, [s * 11.3, y, -8.4], [s * 11.3, y, 8.4], 0.24, 0.5, deco(post));
        if (free(s < 0 ? 'n' : 's')) beam(m, [-8.4, y, s * 11.3], [8.4, y, s * 11.3], 0.24, 0.5, deco(post));
      }
    // The grating, and over it our own air: enough to take somebody with a hat all the way.
    vent(m, 0, 0, -1, 9, 0.02);
    draught(m);
    // Somebody has tied ribbons to the grating, all round, to see the air by. They have been standing straight up ever since.
    for (let i = 0; i < 8; i++) {
      const c = chance(m, i, 0, 0, 19),
        a = (i / 8) * tau,
        long = 3 + c() * 7,
        go = c() * 6;
      streamer(m, Array.from({ length: 10 }, (_, j): P => {
        const t = j / 9;
        return [4.25 * Math.sin(a + t * 1.42) + 0.34 * Math.sin(go + t * 7), 0.1 + long * t, 4.25 * Math.cos(a + t * 1.42) - 1];
      }), 0.42, i % 3 ? 0xf0a23c : 0xffd67c, [Math.cos(a), 0, -Math.sin(a)], 3, 0.6);
    }
    // Fire colours at the bottom, day at the top, and brown nowhere for long: hoops all the way up, wound in what glows, a lamp at each quarter and ribbons
    // on them that stand in the air as well. One rides through them.
    m.lamp(0, 2.4, -1, 0xff8a3a, 24, 2.6);
    for (const [i, [y, tint, pale]] of ([[15, 0xff8a3c, 0xffc070], [28, 0xf06a64, 0xffb09a], [42, 0xd0589c, 0xf4a8cc], [57, 0x8468d8, 0xc0b0f4], [73, 0x44a0c8, 0xa4dcec], [87, 0xf0c060, 0xfff0c0]] as const).entries()) {
      const c = chance(m, i, y, 0, 23),
        R = 4.25,
        round = (a: number, r = R, up = 0): P => [Math.sin(a) * r, y + up, Math.cos(a) * r - 1];
      tube(m, Array.from({ length: 19 }, (_, j) => round((j / 18) * tau, R, Math.sin((j / 18) * tau + i) * 0.35)), 0.17, deco({ tex: 'wound', uv: 0.8, tint, glow: 0.7 }), { n: 5, caps: false });
      for (let j = 0; j < 4; j++) {
        const a = (j + 0.5) * (tau / 4),
          up = Math.sin(a + i) * 0.35;
        tube(m, [round(a, R, up), [Math.sign(Math.sin(a)) * 9.9, y + 3.4, Math.sign(Math.cos(a)) * 9.9]], 0.045, deco({ tex: 'twist', uv: 0.5, tint: hue.dust }), { n: 3, caps: false });
        const l = round(a, R, up - 0.62);
        turned(m, l[0], l[1], l[2], [[0, 0.1], [0.12, 0.2], [0.42, 0.2], [0.5, 0.08]], 6, deco({ tint: 0xffe2a8, glow: 1 }));
      }
      for (let j = 0; j < 9; j++) {
        const a = ((j + c() * 0.6) / 9) * tau,
          long = 4 + c() * 6,
          go = c() * 6;
        streamer(m, Array.from({ length: 7 }, (_, k): P => {
          const t = k / 6,
            p = round(a, R * (1 - 0.22 * t), Math.sin(a + i) * 0.35 + long * t);
          return [p[0] + Math.sin(go + t * 6) * 0.5 * t, p[1], p[2] + Math.cos(go * 2 + t * 5) * 0.5 * t];
        }), 0.44, j % 3 ? tint : pale, [Math.cos(a), 0, -Math.sin(a)], 3, 0.7);
      }
      m.lamp(0, y, -1, pale, 17, 2.2);
      r.halo(0, y, -1, tint, 7, 0.2);
    }
    m.lamp(0, 98, 0, hue.day, 28, 2.4);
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
