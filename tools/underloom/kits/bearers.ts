/** What holds things up: how the pieces look and how to call them. Sheets of the Frame, the Warp and the hall's walls are here too. */
import * as k from '../../../src/prototypes/underloom/world/kits/bearers';
import type { Book } from './stage';

const wall = { tex: 'brick', tint: 0x8a7a6c, solid: 'stone' } as const;
export default {
  title: 'Bearers',
  palette: 'selvage',
  floor: { tex: 'plank', tint: 0x9a8c7a },
  pieces: {
    upright: { size: '0.3-3 m thick, any height', draw: (m) => k.upright(m, 0, 0, 0, 1.2, 9, { level: 4 }) },
    cable: { size: 'any span', draw: (m) => (m.box(-4.5, 0, 0, 1, 6, 1.4, k.oak), m.box(4.5, 0, 0, 1, 6, 1.4, k.oak), k.cable(m, [-4, 5, 0], [4, 4.2, 0], { r: 0.12, sag: 0.9 }), k.cable(m, [-4, 2.4, 0], [4, 2.8, 0], { r: 0.07 })) },
    slung: { size: 'any w x d', draw: (m) => (m.box(0, 8, 0, 6, 0.6, 0.6, k.oak), k.slung(m, 0, 1.8, 0, 4, 2.6, [0, 8, 0])) },
    hanger: { size: 'any length', draw: (m) => (m.box(0, 5, 0, 6, 0.5, 0.4, k.oak), k.hanger(m, [-1, 5, 0], [-1, 1.4, 0]), k.hanger(m, [1, 5, 0], [1, 1.4, 0]), m.box(0, 1.1, 0, 3, 0.3, 1, k.oak)) },
    'bracket corbel': { size: '0.3-3 m out', draw: (m) => (m.box(0, 0, -0.5, 7, 4, 1, wall), k.bracket(m, -2.2, 3, 0, 1.2), k.bracket(m, 0, 3, 0, 1.2, { iron: true }), k.corbel(m, 2.2, 3, 0, 0.9, 0.8, { tex: 'slab', tint: 0xb0a490, solid: 'stone' })), turn: 24 },
    joistFloor: { size: 'any w x d, 0.6 deep', draw: (m) => k.joistFloor(m, 0, 3.4, 0, 6, 4), up: -14 },
    'joistFloor cracks': { size: 'lit from above', draw: (m) => k.joistFloor(m, 0, 3.4, 0, 6, 4, { cracks: 0xffd08a }), up: -22 },
    trestle: { size: 'any height', draw: (m) => (k.trestle(m, 0, 0, 0, 3, 2.4, 6), k.joistFloor(m, 0, 6.6, 0, 3.6, 3)) },
    truss: { size: '4-40 m span', draw: (m) => k.truss(m, 0, 1, 0, 12, 4), turn: 14 },
    'truss iron': { size: '4-40 m span', draw: (m) => k.truss(m, 0, 1, 0, 12, 4, { iron: true }), turn: 14 },
    girderBeam: { size: 'any span', draw: (m) => (m.box(-3.6, 0, 0, 1, 2.4, 1.4, wall), m.box(3.6, 0, 0, 1, 2.4, 1.4, wall), k.girderBeam(m, [-3.6, 3.3, 0], [3.6, 3.3, 0], 0.7)) },
    castPost: { size: '0.2-0.8 m thick', draw: (m) => (k.castPost(m, 0, 0, 0, 0.4, 5), k.girderBeam(m, [-3, 5.6, 0], [3, 5.6, 0], 0.6, { seats: false })) },
    lashing: { size: 'round 0.1-2 m', draw: (m) => (m.bar([0, 0, 0], [0, 3, 0], 0.16, k.oak, 7), m.bar([-1.6, 1.8, 0.3], [1.6, 1.8, 0.3], 0.13, k.oak, 7), k.lashing(m, [0, 1.8, 0.14], 0.62, 0.06, [0, 1, 0.2]), k.lashing(m, [0, 1.8, 0.14], 0.62, 0.06, [1, 0.1, 0])), far: 5 },
    scaffold: { size: 'any w x h', draw: (m) => k.scaffold(m, 0, 0, 0, 7, 6.6) },
    net: { size: 'any w x d', draw: (m) => k.net(m, 0, 3, 0, 6, 5), up: 10 },
    underside: { size: 'any w x d', draw: (m, r) => k.underside(m, r, 0, 4.4, 0, 10, 8, { light: 0xffcf8a, washing: true, pipes: 2 }), up: -12, far: 10 },
  },
  paints: [
    ['blackoak', 0x9c8c7c], ['oakstrap', 0x9c8c7c], ['numeral', 0xe9e2cf], ['underboards', 0x7a6e60], ['crackboards', 0x7a6e60], ['warp', 0xd8ccb0], ['warpfar', 0xcfc6b2], ['millwall', 0xa89a88],
    ['roofiron', 0x8a8078], ['girder', 0x7a7068],
  ],
  rooms: {
    // Nothing but a floor at four true places in the hall, to judge what is painted behind everything (look/sky.ts).
    hall: {
      size: [40, 20, 40],
      open: true,
      palette: 'thrums',
      shape(m, r) {
        for (const [x, y, z] of [[-20, -40, 70], [20, -96, 20]]) k.joistFloor(m, x, y, z, 12, 12);
        r.mark('x', 0, 0, 0);
      },
      views: [
        { at: [-20, -40, 70], yaw: Math.PI, pitch: 0.02 },
        { at: [-20, -40, 70], yaw: Math.PI, pitch: -0.62 },
        { at: [-20, -40, 66], yaw: 2.4, pitch: 0.55 },
        { at: [20, -96, 20], yaw: 1.5, pitch: 0.16 },
      ],
    },
  },
} satisfies Book;
