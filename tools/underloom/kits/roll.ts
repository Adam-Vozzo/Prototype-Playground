/** The Roll: how its pieces look and how to call them. */
import * as k from '../../../src/prototypes/underloom/world/kits/roll';
import { falling } from '../../../src/prototypes/underloom/look/weather';
import { Vector3 as V } from 'three';
import type { Book } from './stage';

export default {
  title: 'Roll',
  palette: 'roll',
  floor: k.floor,
  pieces: {
    turns: { size: 'any size', draw: (m) => k.turns(m, 0, 4, -1, 4), far: 12 },
    layers: { size: 'any line, any height', draw: (m) => k.layers(m, [-4, 0, 2], [4, 0, 2], 7, 0.5, 0.6), far: 10 },
    burrow: { size: 'any line, 2.4-8 m wide', bare: true, draw: (m) => k.burrow(m, [0, 0, -9], [0, 0, 5], 4.4, 3.8), far: 9, turn: 0, up: 1.6, aim: 1.8 },
    hanging: { size: 'any line, 2-14 m tall', draw: (m) => (k.hanging(m, [-4.4, 6, 0], [1.6, 6, 0], 5), k.hanging(m, [2.4, 6, 0], [5, 6, 0], 5, { back: true })), far: 11 },
    stairs: { size: '2-7 m wide, any rise', draw: (m) => k.stairs(m, 0, 0, 3, 4, 3.2, 5.5, { sides: true }), far: 9 },
    cord: { size: 'any two points', draw: (m) => (k.cord(m, [-4, 5, 0], [3, 5, 0]), k.cord(m, [4, 6, 0], [4, 0.4, 0], { sag: 0, tassels: false })), far: 9 },
    tassel: { size: '0.4-5 m', draw: (m) => (k.tassel(m, -1.6, 6, 0, 3), k.tassel(m, 1.6, 5, 0, 1.2, { drop: 1.4 })), far: 9 },
    pin: { size: '4-30 m', draw: (m) => (k.pin(m, -1, 0, 0, 7), k.pin(m, 2, 0, 0, 4, { lean: -0.2, tint: 0xb86a62 })), far: 10 },
    seam: { size: 'any line', draw: (m) => (k.seam(m, [-3, 0, 3], [3, 0, 0.6], 1), m.box(0, 0, -1.2, 5, 5, 0.6, k.wall), k.seam(m, [0, 0, -0.88], [0, 5, -0.88], 1.2, { climb: true, yaw: 0 })), far: 9 },
    portrait: { size: '1-6 m', draw: (m) => (m.box(0, 0, -0.5, 8, 5, 0.4, k.wall), k.portrait(m, -2.2, 1, -0.3, 2.2, 2), k.portrait(m, 1.6, 0.6, -0.3, 2.8, 7, { tilt: 0.05 })), far: 9 },
    cushion: { size: '0.6-5 m wide', draw: (m) => (k.cushion(m, -1.2, 0, 0, 3), k.cushion(m, 1.8, 0, 0.6, 1.2, { yaw: 0.6, tint: k.hue.green })), far: 7 },
    candelabra: { size: '1.4-4 m', draw: (m, r) => (k.candelabra(m, r, -1.4, 0, 0, 2.2), k.candelabra(m, r, 1.8, 6, 0, 2.4, { hang: 2, arms: 7 })), far: 8 },
    'nook mender': { size: '2-5 m', draw: (m, r) => k.nook(m, r, 0, 0, 0, 'mender', { yaw: 0 }), far: 5 },
    'nook cushions': { size: '2-5 m', draw: (m, r) => k.nook(m, r, 0, 0, 0, 'cushions', { yaw: 0 }), far: 5 },
    'nook frames': { size: '2-5 m', draw: (m, r) => k.nook(m, r, 0, 0, 0, 'frames', { yaw: 0 }), far: 6 },
  },
  paints: [['tapestry', k.hue.rose], ['clothback', k.hue.back], ['giltthread', k.hue.gilt], ['staircarpet', k.hue.velvet], ['rolledge', k.hue.edge], ['velvet', k.hue.velvet], ['finished', k.hue.cloth]],
  rooms: {
    between: {
      size: [24, 14, 40],
      shape(m, r) {
        r.floor(k.floor);
        r.walls(k.wall);
        r.ceiling({ ...k.edge, foot: 0 });
        k.layers(m, [-12, 0, 6], [-12, 0, -18], 8, 0.5, 0.7);
        m.at(0, 0, 0, Math.PI, () => k.layers(m, [-12, 0, 10], [-12, 0, -4], 4, 0.5, 0.8));
        k.stairs(m, 0, 0, -8, 5, 4.2, 7, { sides: true });
        m.box(0, 0, -17.5, 24, 4.2, 5, k.cloth, 'b', k.floor);
        k.turns(m, 0, 9, -19.6, 4.4);
        k.hanging(m, [-10.6, 12, 14], [-10.6, 12, 7], 8, { solid: true });
        k.hanging(m, [6, 13, -13], [11, 13, -13], 7, { back: true });
        k.cord(m, [-9, 11, -4], [9, 11, 2]);
        k.tassel(m, 4, 13, 6, 3);
        k.pin(m, 8, 0, 4, 9, { lean: 0.2 });
        k.candelabra(m, r, 0, 14, 4, 3, { hang: 5, arms: 7, power: 2.2 });
        k.candelabra(m, r, -3.4, 0, -7.4, 2);
        k.candelabra(m, r, 3.4, 0, -7.4, 2);
        for (let i = 0; i < 4; i++) k.portrait(m, 11.9, 3, -9 + i * 3.4, 2.2, i * 3, { yaw: -Math.PI / 2 });
        k.nook(m, r, -5, 0, 11, 'mender', { yaw: 0.8 });
        k.nook(m, r, 5, 0, 12, 'cushions');
        k.seam(m, [0, 0, 18], [0, 0, -7.6], 1);
      },
      live: (m) => void m.group.add(falling('dust', new V(-10, 0, -8), new V(10, 12, 16)).mesh),
      views: [
        { at: [1.4, 0, 13], yaw: Math.PI, pitch: 0.1 },
        { at: [2, 4.2, -16.4], yaw: 0.1, pitch: 0.18 },
        { at: [-4, 0, 3], yaw: 2, pitch: 0.08 },
      ],
    },
    burrow: {
      size: [8, 6, 34],
      shape(m, r) {
        k.burrow(m, [0, 0, -17], [0, 0, 17], 5, 4.4);
        for (const [x, z] of [[-1.9, -9], [1.9, 1], [-1.9, 10]]) k.candelabra(m, r, x, 0, z, 1.5, { arms: 3 });
        k.nook(m, r, 1.2, 0, -3, 'cushions', { s: 1 });
      },
      views: [{ at: [0.4, 0, 13], yaw: Math.PI, pitch: 0.1 }],
    },
  },
} satisfies Book;
