/** The Treadles: how its pieces look and how to call them. */
import * as k from '../../../src/prototypes/underloom/world/kits/treadles';
import * as g from '../../../src/prototypes/underloom/world/kits/ground';
import { falling, ripples } from '../../../src/prototypes/underloom/look/weather';
import { Vector3 as V } from 'three';
import type { Book } from './stage';

export default {
  title: 'Treadles',
  palette: 'treadles',
  floor: { tex: 'quaystone', tint: k.hue.stone },
  pieces: {
    pedal: { size: '2-8 m wide, 8-60 m long', draw: (m) => k.pedal(m, 0, 3.4, -8, 4, 16, { pitch: 0.18, foot: 3.4 }), far: 15 },
    rod: { size: 'any two points', draw: (m) => k.rod(m, [-3, 0.8, 0], [3, 5, 0], 0.7) },
    crank: { size: '3-14 m', draw: (m) => k.crank(m, 0, 2.2, 0, 7, { foot: 2.2 }) },
    chock: { size: '1-6 m', draw: (m) => (k.chock(m, -1.6, 0, 0, 3, { yaw: 0.6 }), k.chock(m, 2, 0, 0.4, 1.4, { yaw: -0.6 })) },
    jetty: { size: 'any line, 1.4-4 m', bare: true, draw: (m, r) => k.jetty(m, [-5, 0, 0], [5, 0, 0], 2.2, { rail: 'l', down: 4, lamp: r }), far: 11, aim: -0.6 },
    bollard: { size: '0.5-1.4 m', draw: (m) => (k.bollard(m, -1, 0, 0, 0.7), k.bollard(m, 1, 0, 0, 1, { rope: false })), far: 6 },
    quay: { size: 'any line, any depth', bare: true, draw: (m) => k.quay(m, [-6, 0, 0], [6, 0, 0], 5, { steps: 1 }), far: 12, aim: -2.4 },
    house: { size: '4-8 m wide, 4-12 m tall', draw: (m, r) => (k.house(m, r, -3, 0, 0, 5, 8.5, { lit: 0.6 }), k.house(m, r, 2.6, 0, -0.4, 5.6, 7, { lit: 0.3 })), far: 13 },
    streetlamp: { size: '3-6 m', draw: (m, r) => (k.streetlamp(m, r, -1, 0, 0, 4.4), k.streetlamp(m, r, 1.6, 0, 0, 3.4, { out: true, lean: -0.2 })) },
    boat: { size: '3-9 m long', draw: (m) => k.boat(m, 0, 0.5, 0, 6, { yaw: 1, awning: true }), far: 8 },
    sluice: { size: '2-8 m wide', draw: (m) => k.sluice(m, 0, 0, 0, 4, 3, { open: 0.3 }), far: 11 },
    vaultway: { size: 'any line, 3-9 m wide', bare: true, draw: (m) => k.vaultway(m, [0, 0, -7], [0, 0, 5], 5, 4.4), far: 10, turn: 0, up: 4, aim: 1.6 },
    weeds: { size: 'any line', draw: (m) => (m.box(0, 5, 0, 7, 0.4, 1, k.oak), k.weeds(m, [-3.4, 5, 0], [3.4, 5, 0], 2.6)) },
    'nook landing': { size: '2-5 m', draw: (m, r) => k.nook(m, r, 0, 0, 0, 'landing', { yaw: 0 }), far: 6 },
    'nook waiting': { size: '2-5 m', draw: (m, r) => k.nook(m, r, 0, 0, 0, 'waiting', { yaw: 0 }), far: 6 },
    'nook pump': { size: '2-5 m', draw: (m, r) => k.nook(m, r, 0, 0, 0, 'pump', { yaw: 0 }), far: 5 },
  },
  paints: [['plateiron', k.hue.iron], ['algaetile', k.hue.tile], ['drownedoak', k.hue.oak], ['quaystone', k.hue.stone], ['treadplate', 0xc4ccc2], ['oilcanvas', k.hue.canvas], ['wetrope', k.hue.rope], ['weed', k.hue.weed]],
  rooms: {
    // The landing: a pedal comes down into the lake like a slipway.
    landing: {
      size: [70, 40, 70],
      open: true,
      spot: [30, -136, 10],
      shape(m, r) {
        r.water(0, -0.8, 0, 70, 70, 6, k.hue.water, { mirror: 0.6 } as never);
        m.box(0, -7, 0, 70, 0.6, 70, g.silt);
        m.box(-22, -7, 0, 14, 7, 70, { ...k.floor, foot: 0.2 }, 'b', k.floor);
        k.quay(m, [-14.6, 0, -34], [-14.6, 0, 34], 7, { water: 0.8, thick: 1.2 });
        k.pedal(m, 6, 10, -30, 6, 46, { pitch: 0.26, foot: 16 });
        k.rod(m, [6, 7, -14], [6, 34, -20], 1.1);
        k.jetty(m, [-14.4, 0, 12], [2, 0, 12], 2.6, { rail: 'r', down: 6, lamp: r });
        k.boat(m, -3, -0.7, 16.6, 6.4, { yaw: 1.3, awning: true });
        k.house(m, r, 20, -6.6, -4, 6, 12, { yaw: -0.5, lit: 0.6, lean: 0.05 });
        k.house(m, r, 27, -6.6, 4, 5, 10, { yaw: -0.7, lit: 0.5 });
        k.house(m, r, 24, -6.6, 18, 6, 11.4, { yaw: -1.6, lit: 0.4 });
        for (const [x, z] of [[14, 2], [15, 14], [2, 22]]) k.streetlamp(m, r, x, -6.4, z, 4.6);
        k.streetlamp(m, r, -16.4, 0, 2, 4);
        k.house(m, r, -26, 0, 8, 6, 9, { yaw: Math.PI / 2, lit: 0.5 });
        k.house(m, r, -26, 0, 1, 7, 8, { yaw: Math.PI / 2, lit: 0.4 });
        k.nook(m, r, -18.6, 0, 15, 'landing', { yaw: 1 });
        k.nook(m, r, -20.4, 0, -6, 'waiting', { yaw: 1.4 });
        k.nook(m, r, -17, 0, -3, 'pump', { yaw: 1.2 });
      },
      views: [
        { at: [-18, 0, 21], yaw: 2.5, pitch: 0.14 },
        { at: [-4, 0, 12], yaw: 1.9, pitch: 0.1 },
        { at: [6, 4.6, -8], yaw: 0.1, pitch: 0.12 },
        { at: [-16.6, 0, -8], yaw: 0.35, pitch: 0.12 },
      ],
    },
    drain: {
      size: [12, 9, 44],
      palette: 'treadles.deep',
      shape(m, r) {
        k.vaultway(m, [0, 0, -22], [0, 0, 22], 8, 6, { gaps: 0.12 });
        r.water(0, -0.35, 0, 3.2, 44, 0.8, 0x2f5a52);
        for (const z of [-14, -2, 11]) k.streetlamp(m, r, z % 4 ? 2.9 : -2.9, 0, z, 3);
        k.sluice(m, 0, -1.2, -17, 3.2, 2.6, { open: 0.5 });
        k.nook(m, r, 2.9, 0, 4, 'pump', { yaw: -1.4 });
        k.weeds(m, [-3, 4.6, 2], [3, 4.6, 2], 1.6);
      },
      live: (m) => void m.group.add(falling('silt', new V(-4, 0, -20), new V(4, 5, 20)).mesh, ripples(new V(0, 0.02, 0), 8, 40).mesh),
      views: [
        { at: [-2.8, 0, 16], yaw: Math.PI - 0.1, pitch: 0.12 },
        { at: [2.8, 0, -8], yaw: 0.3, pitch: 0.12 },
      ],
    },
  },
} satisfies Book;
