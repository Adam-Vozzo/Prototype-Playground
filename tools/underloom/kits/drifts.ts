/** Drifts: what the kit looks like and how to call it. */
import * as c from '../../../src/prototypes/underloom/world/kits/common';
import * as k from '../../../src/prototypes/underloom/world/kits/drifts';
import type { Book } from './stage';

export default {
  title: 'The Drifts',
  palette: 'drifts',
  floor: k.floor as { tex: string; tint: number },
  pieces: {
    dune: { size: '3-60 m, walkable', draw: (m) => k.dune(m, 0, 0, 0, 14, 11, 2.6) },
    'dune cut': { size: 'one side sheer', draw: (m) => k.dune(m, 0, 0, 0, 12, 10, 3, { cut: true }) },
    chimney: { size: '3-16 m tall', draw: (m) => k.chimney(m, 0, 0, 0, 2.4, 6, { lean: 0.05 }) },
    dormer: { size: '2.4-4 m wide', draw: (m, r) => k.dormer(m, r, 0, 0, 0, 3), far: 8 },
    roof: { size: 'any', draw: (m) => k.roof(m, 0, 0.4, 0, 9, 7, 3.4) },
    hackle: { size: '3-14 m wide, 2-6 m tall', draw: (m) => k.hackle(m, 0, 0, 0, 7, 3.4) },
    roller: { size: '1.6-7 m thick', draw: (m) => k.roller(m, 0, 2, 0, 2.8, 5) },
    hooks: { size: 'any length', draw: (m) => (m.box(0, 0, -0.2, 7, 3.4, 0.4, k.wood), k.hooks(m, [-3.4, 2.7, 0], [3.4, 2.7, 0])), turn: 14 },
    bale: { size: '1-4 m', draw: (m) => (k.bale(m, 0, 0, 0, 2.6, 1.4, 1.8), k.bale(m, 0.3, 1.45, 0, 1.6, 0.9, 1.4, { tint: k.hue.lint, yaw: 0.4 })) },
    lapRoll: { size: '1-3 m thick', draw: (m) => k.lapRoll(m, 0, 0, 0, 1.8, 3.6) },
    burr: { size: '0.5-5 m', draw: (m) => (k.burr(m, 0, 0, 0, 2.8), k.burr(m, 2.4, 0, 0.6, 0.9)) },
    corkPillar: { size: '1.5-5 m thick', draw: (m) => k.corkPillar(m, 0, 0, 0, 2.4, 8, { shelves: 2 }) },
    marker: { size: '2-5 m', draw: (m, r) => (k.marker(m, r, -1, 0, 0, 3), k.marker(m, r, 1.4, 0, 0, 3, { lit: true })), far: 6 },
    belt: { size: '3-9 m wide', draw: (m) => k.belt(m, [[0, 1, 5], [0, 1.4, 2], [0, 2.4, -1], [0, 4.2, -4]], 3.4) },
    stove: { size: '1.1 m', draw: (m, r) => k.stove(m, r, 0, 0, 0), far: 4, aim: 1 },
    finds: { size: '2.4 x 2 m', draw: (m) => k.finds(m, 0, 0, 0), turn: 10, far: 4 },
    footbridge: { size: '3-12 m', draw: (m) => k.footbridge(m, [-4, 1.6, 0], [4, 1.6, 0]) },
    'nook wool': { size: '2-5 m', draw: (m, r) => k.nook(m, r, 0, 0, 0, 'wool') },
    'nook camp': { size: '2-5 m', draw: (m, r) => k.nook(m, r, 0, 0, 0, 'camp') },
    'nook scrap': { size: '2-5 m', draw: (m, r) => k.nook(m, r, 0, 0, 0, 'scrap') },
    'nook burrs': { size: '2-5 m', draw: (m, r) => k.nook(m, r, 0, 0, 0, 'burrs') },
    cornice: { size: 'any length', draw: (m) => (m.box(0, 2, -0.5, 6, 0.4, 1, k.wood), k.cornice(m, [-3, 2.2, 0.05], [3, 2.2, 0.05])), turn: 10 },
  },
  paints: [
    ['lint', 0xf0eef4], ['trodden', 0xe4dfe6], ['rime', k.hue.brick], ['wool', k.hue.wool], ['lap', k.hue.wool], ['wire', 0x9c98a8],
    ['snowroof', 0xb4a6a8], ['frostpane', 0xffffff], ['coat', 0x7d7890], ['wisps', k.hue.lint],
  ],
  rooms: {
    pasture: {
      size: [90, 40, 90],
      open: true,
      shape(m, r) {
        m.quad([-45, 0, 45], [45, 0, 45], [45, 0, -45], [-45, 0, -45], { ...k.floor, cell: 4 });
        for (const [x, z, w, d, h, yaw] of [[-12, 8, 26, 18, 3.4, 0.3], [16, -4, 30, 20, 4.4, -0.4], [-18, -22, 34, 20, 5, 0.1], [6, 20, 18, 12, 1.8, 1], [10, -34, 40, 18, 6, 0.2]] as const) k.dune(m, x, 0, z, w, d, h, { yaw, ridge: 0.2 });
        k.chimney(m, -7, 0, -6, 2.6, 7, { lean: 0.04, smoke: r });
        k.chimney(m, 9, 1, -17, 3, 9, { pots: 3, lean: -0.05 });
        k.chimney(m, -20, 2, -30, 3.2, 12);
        k.chimney(m, 26, 2, -34, 3, 11, { pots: 1 });
        k.roof(m, -13, 0.2, -10, 10, 8, 3, { yaw: 0.5 });
        k.dormer(m, r, -2.4, 0, -1.4, 2.8, { yaw: 0.5, sunk: 0.3 });
        k.hackle(m, 14, 0.2, 6, 8, 4, { yaw: -0.8 });
        for (let i = 0; i < 6; i++) k.marker(m, r, 1.4 + Math.sin(i) * 2, 0, 16 - i * 7, 3, { lit: i % 3 === 1 });
        k.nook(m, r, 4.8, 0, 9, 'camp', { s: 3.4, yaw: 0.6 });
        k.burr(m, 5.4, 0.1, 5, 1.6);
        k.burr(m, 7.2, 0.4, 3.4, 0.8);
        k.bale(m, -4.6, 0, 9, 2.4, 1.3, 1.6, { cap: true, yaw: 0.4 });
        c.distant(m, 'comb', 0, -6, -44, 70, 0, 0xc4c0d2);
      },
      views: [
        { at: [1, 0, 18], yaw: Math.PI, pitch: 0.06, with: [['nib', [2.6, 0, 14], 0.4], ['heddle', [9, 0, 4], -0.6]] },
        { at: [-1, 0, 6], yaw: 2.5, pitch: 0.12, with: [['nib', [-3, 0, 2], 0.4, 'graze']] },
      ],
    },
    mill: {
      size: [22, 9, 34],
      shape(m, r) {
        r.floor?.({ tex: 'plank', tint: 0x9d8f88, solid: 'wood' });
        r.walls?.({ ...k.brick, tint: 0xb79f94 });
        r.ceiling?.({ tex: 'plank', tint: 0x7d7478 });
        c.joists(m, [-11, 8.4, -17], [11, 8.4, -17], 34, k.wood, { every: 3.6 });
        k.roller(m, -4.5, 2.2, -8, 3, 6);
        k.roller(m, 4.6, 2.2, -8, 3, 6, { wool: true });
        k.belt(m, [[4.6, 3.9, -8], [4.6, 4.4, -12], [4.6, 5.4, -16]], 4, { rollers: false });
        for (const s of [-1, 1]) for (const z of [-12, -2, 8]) c.pillar(m, s * 3.2, 0, z, 0.5, 8.4, { ...k.wood, tint: 0x8d8290 }, { n: 4 });
        k.dune(m, -9, 0, 8, 9, 14, 2.6, { ridge: 0.3 });
        k.dune(m, 9, 0, 2, 7, 12, 1.8);
        k.hooks(m, [-10.2, 2.7, -5.6], [-10.2, 2.7, -16], { hold: true });
        k.finds(m, 10.3, 0, -3, { yaw: -Math.PI / 2 });
        k.bale(m, 6, 0, 9, 2.4, 1.3, 1.8, { yaw: 0.2 });
        k.bale(m, 6.2, 1.34, 9, 1.8, 1, 1.5, { yaw: -0.2, tint: k.hue.lint });
        k.lapRoll(m, 1.6, 0, 3, 1.3, 2.4, { yaw: 1.1 });
        for (const z of [-6, 4]) {
          c.sign(m, -10.35, 2.4, z + 4, 2.4, 3.2, Math.PI / 2, { tex: 'frostpane', tint: 0xdcd8ee, glow: 0.9 });
          m.lamp(-8.6, 3.6, z + 4, 0xdcd8f2, 12, 2);
        }
        k.stove(m, r, 0, 0, -3, { pipe: 6 });
        k.light(m, r, -3.2, 6, 8, { drop: 1.6 });
        k.light(m, r, 3.2, 6, -12, { drop: 1.6 });
      },
      views: [
        { at: [0.6, 0, 9], yaw: Math.PI, pitch: 0.06, with: [['nib', [-1.4, 0, 4], 0.5]] },
        { at: [-1, 0, -2], yaw: 3.6, pitch: 0.12 },
      ],
    },
  },
} satisfies Book;
