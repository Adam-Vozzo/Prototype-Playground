/** The Mothwood: how its pieces look and how to call them. */
import * as k from '../../../src/prototypes/underloom/world/kits/moth';
import * as c from '../../../src/prototypes/underloom/world/kits/common';
import * as g from '../../../src/prototypes/underloom/world/kits/ground';
import { falling } from '../../../src/prototypes/underloom/look/weather';
import { Vector3 as V } from 'three';
import type { Book } from './stage';

export default {
  title: 'Mothwood',
  palette: 'moth',
  floor: { tex: 'damask', tint: 0x9aa7bf },
  pieces: {
    rack: { size: '3-40 m wide, any height', draw: (m) => k.rack(m, 0, 0, -2, 12, 11, { lift: 5 }), far: 17 },
    stack: { size: '2-20 m wide, 0.4-6 m tall', draw: (m) => (k.stack(m, -2.4, 0, 1, 4.4, 2, 3), k.stack(m, 3, 0, 2.6, 4.4, 2.4, 6, { step: 1.1 })) },
    trunk: { size: '0.6-6 m thick, any height', draw: (m) => (k.trunk(m, -2, 0, 0, 2.4, 10, { hook: true }), k.trunk(m, 2.4, 0, 0.6, 1, 8, { hook: true })), far: 13 },
    fold: { size: 'any length and height', draw: (m) => k.fold(m, [-4, 6.4, 0], [4, 6.4, 0], 6.4, { rail: true }) },
    'fold eaten': { size: '`eaten` 0..1', draw: (m) => k.fold(m, [-4, 6.4, 0], [4, 6.4, 0], 6.4, { rail: true, eaten: 0.7, solid: false }) },
    canopy: { size: 'any w x d', draw: (m, r) => k.canopy(m, r, 0, 4.4, 0, 12, 10), up: -12, far: 11 },
    mushroom: { size: '0.2-8 m wide', draw: (m, r) => (k.mushroom(m, r, -1, 0, 0, 3.2), k.mushroom(m, r, 1.8, 0, 0.8, 1.2), k.mushroom(m, r, 0.9, 0, 1.6, 0.5)) },
    bracketCap: { size: '0.5-4 m out', draw: (m, r) => (m.box(0, 0, -0.5, 7, 6, 1, k.wall), k.bracketCap(m, r, -1.8, 1.8, 0, 1.4), k.bracketCap(m, r, 1.2, 3.6, 0, 1.8), k.bracketCap(m, r, 2.4, 1.2, 0, 0.7)), turn: 24 },
    button: { size: '0.5-8 m wide', draw: (m) => (k.button(m, -1.6, 0, 0, 3), k.button(m, 1.8, 0, -0.2, 2.4, { tilt: 1.2, tint: 0x9aa4b4, thread: 0xc8d6e2 }), k.button(m, 0.6, 0, 1.6, 0.8, { holes: 2, tint: 0xb98a7c })) },
    grubCase: { size: '0.4-5 m long', draw: (m, r) => (k.grubCase(m, r, -1.4, 0, 0, 3.4, { lit: true }), k.grubCase(m, r, 1, 0, 0.6, 2, { lie: true, yaw: 0.8 }), k.grubCase(m, r, 2.4, 4.4, 0, 1.6, { hang: true })) },
    'silk cocoon': { size: 'any span / 0.4-5 m', draw: (m, r) => (k.silk(m, [-3.4, 4.6, 0], [1.4, 4, 0], 2.6), k.cocoon(m, r, 2.6, 5.4, 0, 2.2, { lit: true }), k.cocoon(m, r, 1.7, 5, 0.6, 0.8)) },
    'stitches sewnDoor': { size: '2-5 m wide', draw: (m) => (m.box(0, 3.4, -0.1, 5.4, 0.3, 0.3, k.wood), k.sewnDoor(m, -1, 0, 0, 2.6, 3.4), k.stitches(m, [1.7, 0.3, 0], [1.7, 3.3, 0], 0, { tint: 0xc8d6e2 })) },
    moonHole: { size: '2-14 m wide', draw: (m, r) => (k.fold(m, [-4.5, 6.8, -0.5], [4.5, 6.8, -0.5], 6.8, { deep: 0.2 }), k.moonHole(m, r, 0, 3.4, 0, 4)) },
    bellGlass: { size: '1.5-8 m tall', draw: (m, r) => k.bellGlass(m, r, 0, 0, 0, 4) },
    'lanternPost, cold': { size: '2-5 m', draw: (m, r) => (k.lanternPost(m, r, -1.2, 0, 0), k.lanternPost(m, r, 1.4, 0, 0, { cold: true }), k.eyes(m, r, 0, 1.6, -1, { n: 3 })) },
    stallTable: { size: '2-3 m', draw: (m, r) => k.stallTable(m, r, 0, 0, 0), far: 6, up: 26 },
    scallop: { size: 'any line', draw: (m) => (c.ledge(m, 0, 0, -1, 7, 2, 2, k.linen), k.scallop(m, [-3.5, 2, 0], [3.5, 2, 0])) },
    'nook mushrooms': { size: '2-5 m', draw: (m, r) => k.nook(m, r, 0, 0, 0, 'mushrooms') },
    'nook buttons': { size: '2-5 m', draw: (m, r) => k.nook(m, r, 0, 0, 0, 'buttons') },
    'nook cases': { size: '2-5 m', draw: (m, r) => k.nook(m, r, 0, 0, 0, 'cases') },
    'nook linen': { size: '2-5 m', draw: (m, r) => k.nook(m, r, 0, 0, 0, 'linen') },
  },
  paints: [
    ['damask', 0x8a9ab8], ['eaten', 0x8a9ab8], ['silk', 0xc8d6e2], ['gill', 0xffa765], ['capskin', 0xc77a44], ['buttonhorn', 0xcabfa6], ['scraps', 0x8794ac], ['grubcase', 0xa9b4c4], ['wing', 0xc8d6e2],
  ],
  rooms: {
    // A shelf of the store that has become a wood.
    grove: {
      size: [34, 24, 46],
      open: true,
      spot: [-180, -100, 0],
      shape(m, r) {
        r.floor(k.floor);
        k.rack(m, -17, 0, 0, 46, 23, { yaw: Math.PI / 2, deep: 5, lift: 7.5, bay: 7.6, cloth: 0.8 });
        k.rack(m, 17, 0, 0, 46, 23, { yaw: -Math.PI / 2, deep: 4, lift: 7.5, bay: 7.6, cloth: 0.9 });
        k.fold(m, [-15, 23, -21], [15, 23, -21], 23, { deep: 1.4, every: 3, rail: true, tint: k.hue.deep });
        k.moonHole(m, r, 2, 12, -19.6, 7);
        for (const [x, z, t] of [[-6, -9, 3.4], [6.4, -4, 2.6], [-4.4, 6, 1.8], [8.6, 10, 3], [1.4, -14, 2.2]]) k.trunk(m, x, 0, z, t, 23.3, { hook: true });
        k.canopy(m, r, 0, 17, 2, 22, 22, { rise: 5 });
        k.stack(m, 9, 0, 0, 7, 1.9, 6, { step: 1.2 });
        k.mushroom(m, r, 3.4, 0, 3, 2.8);
        k.mushroom(m, r, -2, 0, -4, 4.4);
        k.bracketCap(m, r, -5.4, 3.6, -7.2, 1.8);
        k.bracketCap(m, r, -7, 5.6, -7.4, 1.6);
        k.nook(m, r, -7, 0, 12, 'mushrooms', { s: 4 });
        k.nook(m, r, 4.6, 0, 13, 'buttons', { s: 4 });
        k.nook(m, r, 8, 0, -12, 'cases', { s: 5 });
        k.silk(m, [-5, 9, -9], [5.4, 8, -4], 4);
        k.cocoon(m, r, 0, 16, -6, 3, { thread: 5, lit: true });
        k.lanternPost(m, r, -1, 0, 15);
        k.lanternPost(m, r, -3, 0, -15, { cold: true });
        g.suncoins(m, 0, 0.02, 4, 18, 24, 34, { size: 1.1, power: 0.5 });
        k.eyes(m, r, -10, 9, -3, { n: 5 });
        k.eyes(m, r, 11, 9.4, -6, { n: 4 });
      },
      live: (m) => void m.group.add(falling('spores', new V(-14, 0, -16), new V(14, 10, 18)).mesh, falling('lint', new V(-14, 0, -16), new V(14, 18, 18)).mesh),
      views: [
        { at: [0.4, 0, 18], yaw: Math.PI, pitch: 0.02, with: [['nib', [2.4, 0, 14], 0.4, 'graze']] },
        { at: [-5, 0, 10], yaw: 2.6, pitch: -0.12 },
        { at: [6, 0, -8], yaw: -0.7, pitch: 0.1 },
        { at: [9, 1.9, -2.6], yaw: -2.3, pitch: 0.22 },
      ],
    },
  },
} satisfies Book;
