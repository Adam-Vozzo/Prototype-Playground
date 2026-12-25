/** The Reed: how its pieces look and how to call them. */
import * as k from '../../../src/prototypes/underloom/world/kits/reed';
import { falling } from '../../../src/prototypes/underloom/look/weather';
import { Vector3 as V } from 'three';
import type { Book } from './stage';

export default {
  title: 'Reed',
  palette: 'reed',
  floor: k.floor,
  pieces: {
    tooth: { size: '3-60 m tall', draw: (m) => (k.tooth(m, -1, 0, 0, 7, { yaw: 0.4 }), k.tooth(m, 1.4, 0, 0, 2.6, { yaw: 0.4, broken: true })), far: 9 },
    teeth: { size: 'any line', draw: (m) => k.teeth(m, [-4, 0.4, 0], [4, 0.4, 0], 7, { miss: [6], broken: 0.1 }), far: 12 },
    baulk: { size: 'any line, 0.6-3 m thick', draw: (m) => k.baulk(m, [-4.4, 2, 0], [4.4, 2, 0], 1.4), far: 9 },
    arm: { size: 'any two points, 1-5 m', draw: (m) => k.arm(m, [-3.4, 1.4, 0], [3, 7, 0], 1.8), far: 11 },
    batten: { size: 'any line, 1-4 m wide', draw: (m) => k.batten(m, [-5, 2, 0], [5, 2, 0], 2.4), far: 9 },
    shed: { size: 'any line, 3-40 m wide', draw: (m) => k.shed(m, [0, 1, -7], [0, 1, 7], 7, { lift: 3 }), far: 13, up: 4 },
    thread: { size: 'any two points', draw: (m) => (k.thread(m, [-4, 5, 0], [4, 4, 0]), k.thread(m, [-4, 1, 1], [4, 1.6, 1], { r: 0.4, walk: true })), far: 9 },
    guide: { size: '0.6-5 m', draw: (m) => (k.guide(m, 0, 0, 0, 3), k.thread(m, [-2, 2.6, -4], [1, 3, 4], { sag: 0 })), far: 8 },
    fell: { size: 'any line', draw: (m) => k.fell(m, [-4, 1, 0], [4, 1, 0], 5), far: 9, up: 3 },
    bolt: { size: '0.5-3 m wide', draw: (m) => (k.bolt(m, 1.4, 0, 0, 1.8), m.box(-1.6, 0, -1, 3, 4, 0.5, k.cast), k.bolt(m, -1.6, 2.4, -0.75, 1.6, { wall: true })), far: 8 },
    glare: { size: '1-30 m wide', draw: (m, r) => (k.teeth(m, [-3, 0, -2], [3, 0, -2], 6), k.glare(m, r, 0, 0, -3, 6, 6)), far: 11 },
    hook: { size: '2-8 m', draw: (m) => k.hook(m, 0, 6, 0, 5.6), far: 9 },
    'nook oiler': { size: '2-5 m', draw: (m, r) => k.nook(m, r, 0, 0, 0, 'oiler', { yaw: 0 }), far: 4.5 },
    'nook ends': { size: '2-5 m', draw: (m, r) => k.nook(m, r, 0, 0, 0, 'ends', { yaw: 0 }), far: 5 },
    'nook gauge': { size: '2-5 m', draw: (m, r) => k.nook(m, r, 0, 0, 0, 'gauge', { yaw: 0 }), far: 5 },
  },
  paints: [['reediron', k.hue.iron], ['reedcast', k.hue.cast], ['brightthread', k.hue.thread], ['warpfloor', k.hue.warp], ['warpnet', k.hue.warp], ['fell', k.hue.warp], ['batten', k.hue.wood]],
  rooms: {
    comb: {
      size: [60, 44, 40],
      open: true,
      spot: [0, 40, 130],
      shape(m, r) {
        k.baulk(m, [-30, 0, 0], [30, 0, 0], 4, { h: 3 });
        k.teeth(m, [-29, 0, -1], [29, 0, -1], 38, { gap: 1.1, w: 0.4, d: 1.6, rails: false, miss: [19, 20, 31], broken: 0.06 });
        k.baulk(m, [-30, 40, -1], [30, 40, -1], 4, { h: 3 });
        k.batten(m, [-30, -1.4, 5], [30, -1.4, 5], 3.4);
        for (const s of [-1, 1]) k.arm(m, [s * 27, -14, 1], [s * 27, 38, 1], 4);
        k.shed(m, [0, -1.6, 7], [0, -2.4, 24], 40, { lift: 7, bright: 2 });
        k.fell(m, [20, -2.4, 26], [-20, -2.4, 26], 8);
        k.thread(m, [3, 0.2, -1], [9, 20, 6]);
        k.guide(m, 11, 0, 0.6, 2.4);
        k.hook(m, -12, 18, 1.4, 6);
        k.nook(m, r, -7, -1.4, 4.6, 'oiler');
        k.nook(m, r, 14, -1.4, 4.6, 'gauge', { yaw: 0 });
      },
      live: (m) => void m.group.add(falling('threads', new V(-24, -2, -4), new V(24, 20, 24)).mesh, falling('lint', new V(-24, -2, 0), new V(24, 16, 20)).mesh),
      views: [
        { at: [-18, -1.4, 5], yaw: Math.PI / 2 + 0.2, pitch: -0.04 },
        { at: [2, -1.4, 5.4], yaw: Math.PI, pitch: 0 },
        { at: [6, 0, 1.2], yaw: 0.5, pitch: 0.1 },
        { at: [0, -2, 16], yaw: Math.PI + 0.3, pitch: 0.02 },
      ],
    },
  },
} satisfies Book;
