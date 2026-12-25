/** The Crown: how its pieces look and how to call them. */
import * as k from '../../../src/prototypes/underloom/world/kits/crown';
import { falling, splashes } from '../../../src/prototypes/underloom/look/weather';
import { Vector3 as V } from 'three';
import type { Book } from './stage';

export default {
  title: 'Crown',
  palette: 'crown',
  floor: k.floor,
  pieces: {
    roof: { size: 'any w x run x rise', draw: (m) => k.roof(m, 0, 0.4, 3, 9, 6, 4, { holes: 0.08 }), far: 12 },
    'roof (under)': { size: 'the same from below', bare: true, draw: (m) => k.roof(m, 0, 0, 3, 9, 6, 4, { holes: 0.12 }), far: 9, up: -2, aim: 2 },
    gutter: { size: 'any line, 1.2-2.4 m wide', draw: (m) => k.gutter(m, [-5, 1.6, 0], [5, 1.3, 0], 1.6), far: 9 },
    ridge: { size: 'any line', draw: (m) => k.ridge(m, [-4, 2.4, 0], [4, 2.4, 0], 0.7), far: 8 },
    gable: { size: '5-24 m wide', draw: (m) => k.gable(m, 0, 0, 0, 10, 10, { glow: true }), far: 15 },
    mast: { size: '6-40 m tall', draw: (m) => k.mast(m, 0, 0, 0, 14), far: 17 },
    conductor: { size: '3-16 m tall', draw: (m, r) => k.conductor(m, r, 0, 0, 0, 6), far: 9 },
    weathercock: { size: '1.5-8 m', draw: (m) => k.weathercock(m, 0, 0, 0, 4, { yaw: 0.5 }), far: 8 },
    dormer: { size: '2.4-4 m wide', draw: (m, r) => (k.dormer(m, r, -2, 1, 1, 3), k.dormer(m, r, 2.4, 1, 1, 3, { door: true, lit: false })), far: 10 },
    skylight: { size: '1.5-8 m', draw: (m, r) => k.skylight(m, r, 0, 1.5, 0, 5, 4, { pitch: 0.5 }), far: 8 },
    stackpots: { size: '2-7 m tall', draw: (m) => k.stackpots(m, 0, 0, 0, 4.4), far: 8 },
    sail: { size: 'any two rails', draw: (m) => k.sail(m, [-4, 5, -3], [4, 5.4, -3], [-4, 2, 3], [4, 1.6, 3], { walk: true }), far: 11 },
    nest: { size: '3-14 m wide', draw: (m) => k.nest(m, 0, 0, 0, 5, { eggs: 3 }), far: 9, up: 4 },
    'nook slater': { size: '2-5 m', draw: (m, r) => k.nook(m, r, 0, 0, 0, 'slater', { yaw: 0 }), far: 5 },
    'nook rope': { size: '2-5 m', draw: (m, r) => k.nook(m, r, 0, 0, 0, 'rope', { yaw: 0 }), far: 5 },
    'nook bell': { size: '2-5 m', draw: (m, r) => k.nook(m, r, 0, 0, 0, 'bell', { yaw: 0 }), far: 6 },
  },
  paints: [['slates', k.hue.slate], ['copperroof', k.hue.copper], ['rainwood', k.hue.wood], ['leadsheet', k.hue.lead], ['stormcloth', k.hue.cloth], ['gablestone', k.hue.stone], ['nesting', k.hue.straw]],
  rooms: {
    roofs: {
      size: [60, 40, 60],
      open: true,
      spot: [20, 196, 10],
      shape(m, r) {
        // Two pitches with a gutter in the valley between them.
        k.roof(m, -13, 0.6, 0, 56, 16, 9, { yaw: Math.PI / 2, holes: 0.04 });
        k.roof(m, 1.6, 0.6, 0, 56, 16, 9, { yaw: -Math.PI / 2, holes: 0.03 });
        m.box(-5.7, -1, 0, 13, 0.8, 56, k.duck, 'b');
        k.gutter(m, [-1.4, 0.3, 28], [-1.4, 0.3, -28], 2.2);
        k.gutter(m, [-10, 0.3, 28], [-10, 0.3, -28], 2.2);
        k.ridge(m, [17.6, 9.8, -27], [17.6, 9.8, 27], 0.7);
        k.ridge(m, [-29, 9.8, -27], [-29, 9.8, 27], 0.7);
        k.gable(m, 17.6, -1, -28, 34, 14, { body: 1, glow: true });
        k.mast(m, -5.7, -0.2, -14, 26, { yaw: 0.3 });
        k.conductor(m, r, 17.6, 9.8, -6, 7);
        k.weathercock(m, -29, 9.8, 4, 4);
        k.dormer(m, r, 6.4, 2.8, 4, 3, { yaw: -Math.PI / 2, deep: 4 });
        k.dormer(m, r, 6.4, 2.8, -9, 3, { yaw: -Math.PI / 2, deep: 4 });
        k.stackpots(m, 13, 6.4, 13, 5, { deep: 2, yaw: 0.2 });
        k.nest(m, -5.7, -0.2, -5, 5, { eggs: 2 });
        k.sail(m, [-9, 9, 8], [-9, 9, 0], [2.6, 6.4, 8], [2.6, 6.4, 0], { walk: true });
        k.nook(m, r, -6, -0.2, 16, 'rope');
        k.nook(m, r, -5, -0.2, 9, 'slater');
      },
      live: (m) => void m.group.add(falling('rain', new V(-30, 0, -30), new V(30, 24, 30)).mesh, splashes(new V(-5.7, 0, 0), 13, 56).mesh),
      views: [
        { at: [-5, 0, 23], yaw: Math.PI, pitch: 0.06 },
        { at: [17.6, 9.8, 14], yaw: Math.PI + 0.3, pitch: 0.12 },
        { at: [-4, -0.2, 3], yaw: 2.4, pitch: 0.02 },
        { at: [-5, 0, -8], yaw: 0.6, pitch: 0.08 },
      ],
    },
  },
} satisfies Book;
