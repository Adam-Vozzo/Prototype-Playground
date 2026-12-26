/** Harness: what the kit looks like and how to call it. */
import * as T from 'three';
import { shaft } from '../../../src/prototypes/underloom/look/glow';
import * as c from '../../../src/prototypes/underloom/world/kits/common';
import * as k from '../../../src/prototypes/underloom/world/kits/harness';
import type { Book } from './stage';

export default {
  title: 'The Harness',
  palette: 'harness',
  floor: k.floor as { tex: string; tint: number },
  pieces: {
    strings: { size: 'any length and height', draw: (m) => k.strings(m, [-3, 0, 0], [3, 0, 0], 7, { hold: 4 }), aim: 3 },
    lancet: { size: '1.4-5 m wide, 4-26 m tall', draw: (m, r) => (m.box(0, 0, -0.5, 7, 9, 1, k.wall), k.lancet(m, r, 0, 1.4, 0, 3.4, 7)), turn: 14 },
    column: { size: '0.8-3 m thick', draw: (m) => k.column(m, 0, 0, 0, 1.3, 8) },
    vault: { size: 'any w x d', draw: (m) => (k.vault(m, 0, 5, 0, 7, 7, 3), [-1, 1].forEach((a) => [-1, 1].forEach((b) => k.column(m, a * 3.5, 0, b * 3.5, 0.8, 5.1)))), up: 2, turn: 34 },
    bell: { size: '0.4-6 m', draw: (m) => (k.bell(m, 0, 3.6, 0, 2.8), k.bell(m, 2.4, 1.6, 0.6, 1.2, { mute: true }), k.bell(m, 3.5, 1, 1, 0.5)) },
    frame: { size: '3-9 m', draw: (m) => k.frame(m, 0, 0, 0, 5) },
    trip: { size: 'any length', draw: (m) => k.trip(m, [-2, 0.45, 0], [2, 0.45, 0]), far: 4 },
    floorOnStrings: { size: 'any w x d', draw: (m) => k.floorOnStrings(m, 0, 1.6, 0, 3.6, 2.4, { up: 3 }) },
    pew: { size: '2-6 m', draw: (m) => k.pew(m, 0, 0, 0, 3) },
    table: { size: '4-14 m', draw: (m) => k.table(m, 0, 0, 0, 6) },
    pipes: { size: '2-16 m tall', draw: (m) => k.pipes(m, 0, 0, 0, 4.4, 8), turn: 14 },
    stall: { size: '1.8 x 3.4 m', draw: (m) => (k.stall(m, -1, 0, 0, { perch: true }), k.stall(m, 1, 0, 0)), turn: 16 },
    slippers: { size: 'any w x h', draw: (m) => k.slippers(m, 0, 0, 0, 3.2, 2.4), turn: 14 },
    sconce: { size: '0.5 m', draw: (m, r) => (m.box(0, 0, -0.2, 3, 3.4, 0.4, k.wall), k.sconce(m, r, 0, 2, 0, 0)), turn: 20, far: 5 },
    hush: { size: '4-24 m wide', draw: (m) => k.hush(m, 0, 0.4, 0, 6), turn: 10 },
    tieBeam: { size: 'any span', draw: (m) => (m.box(-3.4, 0, 0, 0.6, 5, 2, k.wall), m.box(3.4, 0, 0, 0.6, 5, 2, k.wall), k.tieBeam(m, [-3.1, 4, 0], [3.1, 4, 0])) },
    runner: { size: 'any line', draw: (m) => k.runner(m, [[-3, 0, 2], [0, 0, 0], [3, 0, -2]], 1.8), up: 30 },
    'nook pews': { size: '2-5 m', draw: (m, r) => k.nook(m, r, 0, 0, 0, 'pews') },
    'nook bells': { size: '2-5 m', draw: (m, r) => k.nook(m, r, 0, 0, 0, 'bells') },
    'nook books': { size: '2-5 m', draw: (m, r) => k.nook(m, r, 0, 0, 0, 'books') },
    'nook stools': { size: '2-5 m', draw: (m, r) => k.nook(m, r, 0, 0, 0, 'stools') },
  },
  paints: [
    ['boneplaster', k.hue.bone], ['greyfelt', k.hue.felt], ['palemarble', 0xd8cfbc], ['strungwall', k.hue.bone], ['heald', k.hue.string], ['bellmetal', k.hue.bell],
    ['limewood', k.hue.wood], ['lancet', k.hue.day], ['hush', k.hue.bone], ['cubby', 0xe2d6bc],
  ],
  rooms: {
    nave: {
      size: [30, 26, 60],
      shape(m, r) {
        r.floor?.(k.floor);
        r.walls?.(k.wall);
        r.ceiling?.({ ...k.wall, tint: 0xb8ae98 });
        k.runner(m, [[0, 0, 29], [0, 0, -29]], 2.6);
        for (let i = 0; i < 4; i++) {
          const z = 20 - i * 13;
          for (const s of [-1, 1]) {
            k.column(m, s * 8, 0, z, 1.5, 17);
            k.strings(m, [s * 6.4, 0, z - 1.6], [s * 6.4, 0, z - 11], 25, { each: 0.8, hold: 5 });
          }
          k.vault(m, 0, 17, z - 6.5, 16, 13, 7, { web: i < 3 });
          k.lancet(m, r, -14.3, 3, z - 6.5, 4.4, 17, { yaw: Math.PI / 2, power: i < 3 ? 2 : 1.4, reach: 26 });
        }
        k.pipes(m, 0, 0, -28, 9, 18);
        for (const z of [10, 6, -4, -8]) for (const s of [-1, 1]) if (z !== 6 || s < 0) k.pew(m, s * 3.8, 0, z, 3.6, { yaw: Math.PI });
        k.bell(m, 3.4, 13, -12, 3, { mute: true });
        k.bell(m, -3, 16, -2, 2);
        k.bell(m, 1, 18, 8, 1.4);
        k.floorOnStrings(m, -4.6, 5.4, -14, 3.6, 2.6, { up: 20 });
        k.floorOnStrings(m, 4, 8, -18, 3.6, 2.6, { up: 17 });
        k.nook(m, r, 4.8, 0, 16, 'books', { yaw: -0.8 });
        k.stall(m, 13.6, 0, 6, { yaw: -Math.PI / 2 });
        k.stall(m, 13.6, 0, 3.8, { yaw: -Math.PI / 2 });
        k.sconce(m, r, 7.4, 3, 7, -Math.PI / 2);
      },
      live(m, s) {
        for (const p of s.marks?.shaft ?? []) m.group.add(shaft(new T.Vector3(...p.at), new T.Vector3(0.82, -0.62, 0.1), 24, 4.4, 0xfff0c4, 0.22));
      },
      views: [
        { at: [0.6, 0, 21], yaw: Math.PI, pitch: 0, with: [['heddle', [2.4, 0, 1], 0.4]] },
        { at: [-2, 0, 0], yaw: 2.3, pitch: -0.2, with: [['nib', [0.6, 0, -4], 0.4]] },
        { at: [4, 0, 12], yaw: -1.9, pitch: 0.06, with: [['beadle', [-1, 0, 8], 1]] },
      ],
    },
    porch: {
      size: [24, 14, 20],
      shape(m, r) {
        r.floor?.(k.floor);
        r.walls?.({ ...k.wall, tex: 'strungwall' });
        r.ceiling?.({ ...k.wood, tint: 0xa8997e });
        k.hush(m, 0, 6.6, -9.1, 12);
        c.archway(m, 0, 0, -9, 7, 6.4, 3.4, 5, 0.8, k.wall);
        m.box(0, 0, -9.4, 3.6, 5.2, 0.2, { tint: 0x5a5244, solid: 'stone' });
        k.slippers(m, -7.4, 0, -9.3, 4.8, 2.4);
        k.lancet(m, r, 11.3, 1.6, -1, 2.6, 9, { yaw: -Math.PI / 2, power: 2 });
        k.runner(m, [[0, 0, 9], [0, 0, -8]], 2.4);
        k.pew(m, 6.6, 0, -8.2, 4);
        k.frame(m, -8, 0, 1, 5, { yaw: Math.PI / 2 });
        k.nook(m, r, 6.4, 0, 3, 'bells', { yaw: 0.5 });
        k.nook(m, r, -5.6, 0, -4.4, 'stools', { s: 2.4 });
        for (const x of [-7, 0, 7]) k.tieBeam(m, [x, 12, -9.4], [x, 12, 9.4]);
        k.sconce(m, r, -3.3, 3, -8.6, 0);
        k.sconce(m, r, 3.3, 3, -8.6, 0);
      },
      views: [{ at: [0.6, 0, 4.4], yaw: Math.PI, pitch: -0.04, with: [['nib', [-1.8, 0, 0], 0.4]] }],
    },
  },
} satisfies Book;
