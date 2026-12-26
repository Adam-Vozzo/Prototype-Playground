/** Creel: what the kit looks like and how to call it. */
import * as T from 'three';
import { shaft } from '../../../src/prototypes/underloom/look/glow';
import * as c from '../../../src/prototypes/underloom/world/kits/common';
import * as k from '../../../src/prototypes/underloom/world/kits/creel';
import type { Book } from './stage';

export default {
  title: 'The Creel',
  palette: 'creel',
  floor: k.floor as { tex: string; tint: number },
  pieces: {
    rack: { size: 'any w x h, 1-3 m deep', draw: (m) => k.rack(m, 0, 0, 0, 8, 6.6, { lit: 2 }), turn: 20 },
    'rack flat': { size: 'painted, for far ones', draw: (m) => k.rack(m, 0, 0, 0, 12, 9, { flat: true, shelf: 3, deep: 0.8 }), turn: 14 },
    bobbin: { size: '0.6-9 m tall', draw: (m) => (k.bobbin(m, -1, 0, 0, 3.4), k.bobbin(m, 1.6, 0, 0.6, 1.4, { tint: k.threads[1], loose: true }), k.bobbin(m, 0.6, 0, 2, 1.6, { lie: true, tint: k.threads[2], full: 0.4, yaw: 0.5 })) },
    barrels: { size: 'any length', draw: (m) => k.barrels(m, [-4, 1.6, 0], [4, 1.6, 0], 0.9) },
    spindle: { size: '3-24 m', draw: (m) => (k.spindle(m, -0.8, 0, 0, 7), k.spindle(m, 0.9, 0, -0.6, 6, { tint: k.threads[1] })) },
    sheet: { size: 'any span', draw: (m) => k.sheet(m, [-3, 4, -3], [3, 4, -3], [-3, 1, 3], [3, 1, 3], 22, { hold: 5 }) },
    fan: { size: 'any span', draw: (m) => k.fan(m, [-3, 0.6, 0], [3, 0.6, 0], [0, 5, 0], 18, { tint: k.threads[0] }) },
    bobbinStair: { size: '4-20 m up', draw: (m) => k.bobbinStair(m, 0, 0, 0, 7) },
    shelf: { size: 'any w x d', draw: (m) => (m.box(0, 0, -1.4, 6, 4, 0.4, k.wall), k.shelf(m, 0, 2.4, -0.45, 4.4, 1.5)) },
    swift: { size: '2-7 m', draw: (m) => k.swift(m, 0, 0, 0, 4) },
    pulley: { size: '1-6 m', draw: (m) => k.pulley(m, 0, 3, 0, 2.6, { rope: 2.4, hang: 1.4 }) },
    slats: { size: 'any w x h', draw: (m, r) => k.slats(m, r, 0, 0, 0, 7, 5), turn: 10 },
    lift: { size: '3 x 3 x 3.2 m', draw: (m, r) => k.lift(m, r, 0, 0.2, 0, { shaft: 2 }) },
    quills: { size: '0.4-3 m tall', draw: (m) => (k.quills(m, 0, 0, 0, { row: true, n: 7, wide: 4 }), k.quills(m, 0, 0, 1.8, { n: 6, wide: 2.4 })) },
    roost: { size: 'any length', draw: (m) => k.roost(m, [-3, 3, 0], [3, 3, 0]) },
    vent: { size: '2-6 m', draw: (m) => k.vent(m, 0, 0, 0, 3, 8) },
    'nook bobbins': { size: '2-5 m', draw: (m, r) => k.nook(m, r, 0, 0, 0, 'bobbins') },
    'nook bench': { size: '2-5 m', draw: (m, r) => k.nook(m, r, 0, 0, 0, 'bench') },
    'nook baskets': { size: '2-5 m', draw: (m, r) => k.nook(m, r, 0, 0, 0, 'baskets') },
    'nook winding': { size: '2-5 m', draw: (m, r) => k.nook(m, r, 0, 0, 0, 'winding') },
    gap: { size: '1-3 m', draw: (m) => (m.box(0, 0, -0.2, 6, 5, 0.4, k.wall), k.gap(m, 0, 1, 0, 0.9, 3)), turn: 10 },
  },
  paints: [
    ['beech', k.hue.beech], ['wound', k.threads[0]], ['wound', k.threads[1]], ['wound', k.threads[2]], ['wound', k.threads[3]], ['wound', k.threads[4]],
    ['tally', 0xb8a184], ['dustboard', 0xc8b496], ['rack', k.hue.rack], ['racked', 0xcaa67c], ['strung', k.threads[2]], ['feather', 0x9a8468], ['label', 0xffffff],
  ],
  rooms: {
    aisle: {
      size: [30, 24, 60],
      shape(m, r) {
        r.floor?.(k.floor);
        r.walls?.(k.wall);
        r.ceiling?.({ ...k.wall, tint: 0x64543f });
        for (const s of [-1, 1]) {
          k.rack(m, s * 5.4, 0, 8, 22, 13.4, { yaw: -s * (Math.PI / 2), deep: 2, shelf: 2.7, lit: 2 });
          k.rack(m, s * 5.4, 0, -17, 22, 20, { yaw: -s * (Math.PI / 2), deep: 1.4, shelf: 2.5, flat: true });
        }
        k.slats(m, r, 0, 0, -29.3, 14, 22, { power: 2.4, reach: 24 });
        k.slats(m, r, 14.3, 13, 6, 26, 10, { yaw: -Math.PI / 2, power: 2.4, reach: 20 });
        k.barrels(m, [-5, 6, -4], [5, 6, -4], 0.8);
        k.barrels(m, [-5, 9.4, -12], [5, 9.4, -12], 0.9);
        k.sheet(m, [-5, 14, 10], [-5, 14, -2], [5, 11, 10], [5, 11, -2], 26, { sag: 0.5, hold: 6 });
        k.sheet(m, [-4, 17, -20], [4, 17, -20], [-4, 12, 14], [4, 12, 14], 24, { sag: 0.6, hold: 8, tint: k.threads[0] });
        k.bobbin(m, -2.6, 0, 5.4, 1.8, { loose: true });
        k.bobbin(m, 3, 0, -3, 2.8, { tint: k.threads[1] });
        k.bobbin(m, 1.6, 0, -9, 1.4, { lie: true, yaw: 0.4, tint: k.threads[2] });
        k.nook(m, r, 3, 0, 5.6, 'bench', { s: 2.6, yaw: -1.4 });
        k.nook(m, r, -2.8, 0, -1, 'baskets', { s: 2.8, yaw: 1.2 });
        k.light(m, r, -2.2, 6, 3, { drop: 2.4 });
        k.light(m, r, 2.4, 9, -14, { drop: 3 });
        k.light(m, r, 3.8, 0, 11, { kind: 'post' });
        c.distant(m, 'beams', 0, 12, -24, 14, 0, 0x86704e);
      },
      live(m, s) {
        for (const p of s.marks?.shaft ?? []) m.group.add(shaft(new T.Vector3(p.at[0], p.at[1], p.at[2]), new T.Vector3(p.at[0] > 10 ? -0.8 : 0.1, -0.7, p.at[0] > 10 ? 0.1 : 0.8), 22, 2.2, 0xffe0ac, 0.3));
      },
      views: [
        { at: [0.4, 0, 11], yaw: Math.PI, pitch: 0.02, with: [['nib', [-1.6, 0, 7], 0.4]] },
        { at: [-1, 0, 2], yaw: 2.4, pitch: -0.22, with: [['snips', [1.4, 0, -3], 0.6]] },
        { at: [-4.6, 5.6, 6], yaw: 2.6, pitch: 0.24 },
      ],
    },
    room: {
      size: [12, 7, 14],
      shape(m, r) {
        r.floor?.(k.floor);
        r.walls?.({ ...k.wall, tex: 'tally', tint: 0xb8a184 });
        r.ceiling?.({ ...k.wall, tint: 0x6a5a44 });
        c.joists(m, [-6, 6.4, -7], [6, 6.4, -7], 14, k.wood, { every: 2 });
        k.slats(m, r, -5.3, 0.6, 1, 6, 5, { yaw: Math.PI / 2 });
        k.swift(m, 2.6, 0, -3, 2.4);
        k.shelf(m, 4.6, 2.2, 2, 5, 1.4, { yaw: -Math.PI / 2 });
        k.bobbin(m, 4.4, 2.2, 3, 0.9, { tint: k.threads[3] });
        k.bobbin(m, 4.4, 2.2, 1.7, 0.7);
        k.quills(m, 3.8, 0, 4, { row: true, wide: 2.4, n: 5, size: 0.7 });
        k.pulley(m, 0, 4.9, -6, 1.6, { rope: 3 });
        k.roost(m, [-5.4, 4.4, -5], [5.4, 4.2, -5]);
        c.clutter(m, -2.6, 0, -5.4, 0.1, ['crate', 'book', 'reel', 'jar'], { tint: 0xc09a68 });
        k.light(m, r, 0.6, 6, 0, { drop: 2.6 });
      },
      live(m, s) {
        for (const p of s.marks?.shaft ?? []) m.group.add(shaft(new T.Vector3(...p.at), new T.Vector3(0.8, -0.6, 0.15), 8, 1.6, 0xffe0ac, 0.3));
      },
      views: [{ at: [0, 0, 3.4], yaw: Math.PI, pitch: 0.06, with: [['nib', [-1.2, 0, -0.4], 0.8]] }],
    },
  },
} satisfies Book;
