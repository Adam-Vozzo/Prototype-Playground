/** Thrums: what the kit looks like and how to call it. */
import * as c from '../../../src/prototypes/underloom/world/kits/common';
import * as k from '../../../src/prototypes/underloom/world/kits/thrums';
import type { Book } from './stage';

export default {
  title: 'The Thrums',
  palette: 'thrums',
  floor: k.floor as { tex: string; tint: number },
  pieces: {
    cord: { size: 'r 0.05-2 m, any length', draw: (m) => (k.cord(m, [-3, 3.4, 0], [3, 2.8, 0], { r: 0.28, sag: 0.9, knots: 1, hold: 'cable' }), k.cord(m, [-1.6, 5, -1], [-1.6, 0.9, -1], { r: 0.12, ends: [false, true] })), aim: 2.4 },
    tassel: { size: '1-14 m long, hangs', draw: (m) => (k.tassel(m, 0, 6.4, 0, 5, { cord: 1.5 }), k.tassel(m, 2.2, 4.2, 0.6, 1.8, { tint: k.hue.rust, band: k.hue.bone, cord: 3.7 })) },
    bob: { size: '1-24 m tall', draw: (m) => k.bob(m, 0, 0.6, 0, 5, { up: 2 }) },
    teacup: { size: '1.2-5 m wide', draw: (m) => (k.teacup(m, 0, 0, 0, 2.6, { saucer: true }), k.teacup(m, 3.2, 1.6, -1, 1.8, { strings: 2.6, tilt: 0.12 })) },
    weights: { size: 'any length', draw: (m) => k.weights(m, [-2.6, 3.6, 0], [2.6, 3.6, 0], 2.8) },
    weave: { size: 'any w x h', draw: (m) => k.weave(m, 0, 0, 0, 7, 5, { holes: 2 }), turn: 12 },
    fascine: { size: 'top w x d, 0.7-1.6 deep', draw: (m) => k.fascine(m, 0, 1.6, 0, 4, 2.4, { hung: 3 }) },
    heap: { size: '2-20 m across', draw: (m) => k.heap(m, 0, 0, 0, 7, 6, 1.7) },
    tread: { size: '2-8 m wide, 1-2 m high', draw: (m) => (k.tread(m, 0, 0, 0, 5, 1.4, 2.4, { post: 1, tall: 5 }), k.tread(m, 0, 1.4, -2.4, 5, 1.4, 2.4)) },
    baluster: { size: '3-14 m tall', draw: (m) => k.baluster(m, 0, 0, 0, 6) },
    braid: { size: 'hole 2-4 m wide', draw: (m) => (m.box(-2.4, 0, -0.5, 2, 4.4, 1, k.wall), m.box(2.4, 0, -0.5, 2, 4.4, 1, k.wall), m.box(0, 3, -0.5, 2.8, 1.4, 1, k.wall), k.braid(m, 0, 0, 0, 2.6, 3)), turn: 10 },
    run: { size: '1.4-1.7 m wide, any height', draw: (m, r) => { for (const s of [-1, 1]) m.box(s * 1.95, 0, -0.3, 2, 6.4, 0.5, k.wall); k.run(m, r, 0, 0, 0, 1.7, 6.4, { tint: () => k.wall.tint! }); }, turn: 12 },
    burrow: { size: '0.6-1.4 m', draw: (m) => (k.heap(m, 0, 0, -1, 5, 4, 1.8), k.burrow(m, 0, 0.2, 0.6, 0.8), k.burrow(m, 1.2, 0.1, 0.4, 0.6, { yaw: 0.5 })) },
    tufts: { size: 'cards, sway', draw: (m) => k.tufts(m, 0, 0, 0, { r: 1.6, n: 9 }) },
    coil: { size: '0.8-3 m', draw: (m) => k.coil(m, 0, 0, 0, 1.8) },
    fallen: { size: '2-8 m', draw: (m) => k.fallen(m, 0, 0, 0, 5) },
    'nook coils': { size: '2-5 m', draw: (m, r) => k.nook(m, r, 0, 0, 0, 'coils') },
    'nook fallen': { size: '2-5 m', draw: (m, r) => k.nook(m, r, 0, 0, 0, 'fallen', { s: 4 }) },
    'nook tea': { size: '2-5 m', draw: (m, r) => k.nook(m, r, 0, 0, 0, 'tea', { s: 3.6 }) },
    'nook clay': { size: '2-5 m', draw: (m, r) => k.nook(m, r, 0, 0, 0, 'clay') },
    clod: { size: '0.5-3 m', draw: (m) => k.clod(m, 0, 0, 0, 2) },
    // Shared pieces, in this region's coats.
    'common ledge': { size: 'any', draw: (m) => c.ledge(m, 0, 0, 0, 3.4, 1.2, 2.4, k.wood, { top: k.floor }) },
    'common brokenEdge': { size: 'any length', draw: (m) => (m.box(0, 1.4, -2, 6, 0.6, 3, k.wood), c.brokenEdge(m, [-3, 2, -0.5], [3, 2, -0.5], k.wood, { reach: 1.1 })), up: 4 },
    'common stair': { size: 'any slope', draw: (m) => c.stair(m, 0, 0, 1.5, 2.6, 2.4, 3.2, k.rock) },
    'common railing': { size: '0.95 m high', draw: (m) => (c.railing(m, [[-3, 0, 0], [0, 0, 0], [2, 0, -2]]), c.railing(m, [[-3, 0, 2], [1, 0, 2]], { style: 'iron', tint: 0x5e665a }), c.railing(m, [[-3, 0, -2], [0, 0, -2]], { style: 'wood' })) },
    'common archway': { size: 'any', draw: (m) => c.archway(m, 0, 0, 0, 6, 5, 2.8, 3.2, 1, k.rock), turn: 14 },
    'common pillar': { size: '0.4-3 m thick', draw: (m) => (c.pillar(m, -1.2, 0, 0, 0.9, 5, k.rock, { bands: 1 }), c.pillar(m, 1.2, 0, 0, 0.7, 5, k.wood, { n: 4 })) },
    'common roots': { size: '0.5-12 m', draw: (m) => (m.box(0, 0, -0.6, 4, 3.4, 1, k.rock), c.roots(m, 0, 3, -0.2, { reach: 3, drop: 2.8, n: 8 })) },
    'common rubble': { size: '0.5-4 m across', draw: (m) => c.rubble(m, 0, 0, 0, 1.8, k.rock) },
    'common clutter': { size: '1-2 m', draw: (m) => c.clutter(m, 0, 0, 0, 0, ['crate', 'jar', 'reel', 'sack', 'basket']) },
    'common lamp': { size: '0.4 m, reach 11', draw: (m, r) => (k.light(m, r, 0, 2.8, 0, { drop: 0.9 }), k.light(m, r, 1.6, 0, 0, { kind: 'post' })), far: 5, aim: 1.4 },
    'common skirting': { size: '0.25-0.6 m', draw: (m) => (m.box(0, 0, -0.5, 5, 2, 1, k.rock), c.skirting(m, [[-2.5, 0, 0], [2.5, 0, 0]], k.wood, { loose: true, out: -1 })), far: 5 },
    'common distant': { size: '10-120 m', draw: (m) => (['comb', 'bobbin', 'hook', 'wheel', 'needle', 'arch'] as const).forEach((q, i) => c.distant(m, q, (i - 2.5) * 11, q === 'hook' ? 10 : q === 'wheel' ? 5 : 0, -6, 9, 0, 0x6d8a68)), far: 44, turn: 0, up: 6 },
  },
  paints: [
    ['twist', k.hue.cord], ['thrum', 0x98a084], ['skein', k.hue.cord], ['weave', 0x8a9a7c], ['mossfelt', 0x9aa886], ['wetwood', 0x9aa088],
    ['lead', k.hue.lead], ['clay', k.hue.clay], ['runoff', 0xc4c4b8], ['china', 0xe2e2cc], ['tuft', k.hue.moss], ['frayed', k.hue.cord],
  ],
  rooms: {
    // A round-ish shaft with a plumb-bob in it, the way the Ropewalk will be.
    hall: {
      size: [34, 26, 40],
      shape(m, r) {
        r.floor?.({ ...k.floor, cell: 2 });
        r.walls?.(k.wall);
        r.ceiling?.({ ...k.wall, tint: 0x5c6c54 });
        c.daylight(m, r, 2, 25.3, -4, 12, 9, { down: 24 });
        k.bob(m, 2, 3.4, -4, 9, { up: 14 });
        for (const [x, y, z, h] of [[-9, 22, -8, 9], [10, 20, 3, 6], [-5, 24, 6, 5], [12, 23, -12, 11], [-13, 20, 8, 7]]) k.tassel(m, x, y, z, h, { cord: 25 - y, tint: h > 8 ? k.hue.old : k.hue.cord });
        k.weave(m, -15.6, 0, 2, 26, 15, { yaw: Math.PI / 2, holes: 3, belly: 0.9 });
        k.weave(m, 0, 0, -18.4, 30, 17, { holes: 2, belly: 0.9, tint: 0x77886c });
        k.heap(m, -8, 0, 6, 11, 9, 2.6);
        k.heap(m, 9, 0, -9, 12, 10, 2);
        k.fascine(m, 9.4, 3.2, 3, 5, 3, { hung: 9, yaw: 0.3 });
        k.fascine(m, -7, 4.8, -9, 5.4, 3, { hung: 12, yaw: -0.4 });
        k.fascine(m, 12, 6.6, -6, 4, 3, { yaw: 1.2, hung: 9 });
        k.cord(m, [-16, 11, 4], [16, 14, -10], { r: 0.42, sag: 3, hold: 'cable', knots: 1 });
        k.cord(m, [-14, 17, -16], [16, 9, 8], { r: 0.22, sag: 2.6, hold: 'cable' });
        c.strands(m, [-16, 24, 0], [16, 24, 2], 5, { tint: 0x8f9a7c });
        k.weights(m, [-3, 9, -17.6], [9, 9, -17.6], 4.4);
        c.skirting(m, [[-16.4, 0, 19.4], [16.4, 0, 19.4]], { tex: 'thrum', tint: k.hue.moss }, { loose: true, h: 0.6, thick: 0.6 });
        c.roots(m, 4, 0, 5, { reach: 5, drop: -0.1, r: 0.16, n: 7 });
        k.tufts(m, 2, 0, 2, { r: 7, n: 12 });
        k.light(m, r, -4, 5, 2, { drop: 1.2 });
        k.light(m, r, 6, 0, 8, { kind: 'post' });
        k.nook(m, r, -3.4, 0, 7.4, 'coils', { s: 3 });
        k.nook(m, r, 5.4, 0, 3, 'tea', { s: 4, yaw: -0.5 });
        k.nook(m, r, -4, 0, -5, 'fallen', { s: 5, yaw: 0.8 });
        k.nook(m, r, 9, 0, 11, 'clay', { s: 3 });
      },
      views: [
        { at: [1, 0, 13], yaw: Math.PI, pitch: 0.02, with: [['nib', [-1.4, 0, 9.4], 0.4, 'graze'], ['nib', [3, 0, 8.6], 2.4]] },
        { at: [-3, 0, 4], yaw: 2.3, pitch: -0.1, with: [['shuttlejaw', [3, 0, -4], -0.6]] },
        { at: [9.4, 3.3, 3], yaw: -2, pitch: 0.28 },
        { at: [-8, 2.6, 6], yaw: 1.2, pitch: 0.1 },
      ],
    },
    // Outside, on a road between tassels: the Toll Road and the Fringe.
    road: {
      size: [50, 30, 70],
      open: true,
      shape(m, r) {
        for (let i = 0; i < 7; i++) {
          const z = 30 - i * 9,
            x = Math.sin(i * 0.9) * 3.4;
          k.fascine(m, x, -i * 0.3, z, 7.4, 6.2, { h: 1.6, yaw: 0.08 * Math.sin(i * 2) });
          if (i % 2) k.light(m, r, x + 3, -i * 0.3, z, { kind: 'post' });
        }
        c.railing(m, [[-3.6, 0, 33], [-2.6, -0.3, 24], [0.6, -0.6, 14]], { tint: 0x8c8c70 });
        for (let i = 0; i < 12; i++) k.tassel(m, (i % 2 ? 1 : -1) * (8 + (i % 5) * 2.6), 14 + (i % 3) * 5, 24 - i * 5, 9 + (i % 4) * 3, { cord: 12, tint: i % 3 ? k.hue.cord : k.hue.old, band: i % 4 ? k.hue.rust : k.hue.bone, solid: false });
        k.cord(m, [-20, 13, 10], [20, 16, 0], { r: 0.9, sag: 3 });
        k.cord(m, [-20, 6, -18], [22, 10, -26], { r: 1.3, sag: 2 });
        c.distant(m, 'comb', 0, -8, -34, 90, 0, 0x7a9672);
        r.mark('x', 0, 0, 0);
      },
      views: [
        { at: [0.4, 0, 30], yaw: Math.PI, pitch: 0.06, with: [['nib', [1.6, 0, 26], 0.4]] },
        { at: [2.6, -0.3, 21], yaw: 2.6, pitch: 0.12, with: [['heddle', [-4, -1.2, 2], 0.6]] },
      ],
    },
  },
} satisfies Book;
