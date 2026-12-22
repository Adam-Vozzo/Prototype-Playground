/**
 * Knight of Swords. A headlong charge into the wind: the idea before the plan. Everything leans or
 * tears to the right while he drives left, his sword past the edge of the picture.
 * Kept from Smith's card: raised sword, visor up on a shouting face, red plume and cape, birds on the
 * surcoat, butterflies on the harness, the straining white horse, torn clouds, bent trees, ochre
 * ground with dark red land behind.
 */
import { hash, loopNoise } from '../../engine/color';
import { defineScene, saw, wave } from '../../engine/kit';
import { horse, rideHorse } from '../../models/horse';
import { CHARGE, knight, strain } from '../../models/knight';
import { birds, cloud, flapBirds, ridge, windTree } from '../../models/nature';

const P = 900, LAPS = 4, STRIDES = 10;
const SAND = [0xb8743c, 0xdc9f50, 0xecbe6c, 0xf4d389, 0xfbe6b0];
/** Belly to crown. */
const CLOUDS = [0x9aa7c4, 0xbcc8da, 0xdde4e8, 0xf4f3ea, 0xffffff];
const rise = (x: number, z: number) => 14 * loopNoise(x, z, P, 150) + 6 - Math.max(0, -z - 90) * 0.16;
/** Where each tree starts along the road, and how deep it stands. */
const TREES = [[2060, -8], [2230, -10]] as const;

export default defineScene({
  loop: 6,
  build(k) {
    k.tilt(15);
    k.sky({ stops: [[-0.5, 0xf6e6c0], [-0.3, 0xe9e6cf], [-0.2, 0xbfdde0], [-0.08, 0x8fc6d8], [0.04, 0x66acc8], [0.4, 0x4a93b6]] });
    k.light({ dir: [-0.5, 0.78, 0.5], tones: 'day', area: { r: 250, at: [20, 90, -20] } });
    k.world({ eye: [-160, 196, 420], at: [6, 162, 0], fit: [236, 330], yaw: 40, pitch: [-10, 34] });

    k.land({
      rect: [-1100 - P, -330, 1300, 320], cell: 12, texel: 1, scroll: { period: P, laps: LAPS }, height: rise,
      color: (x, z) => {
        const n = loopNoise(x, z * 2.2, P, 120), f = loopNoise(x, z * 5, P, 22), base = n > 0.62 ? SAND[4] : n > 0.42 ? SAND[3] : SAND[2];
        // Long quiet patches, and a few flicks of dry grass combed by the wind.
        return f > 0.74 ? SAND[1] : f < 0.2 && hash(Math.floor(x / 9), Math.floor(z / 2)) > 0.72 ? SAND[0] : base;
      },
    });

    ridge(k, 'red', { at: [40, -66, -400], w: 1100, h: 104, d: 70, seed: 4, peaks: 9, kind: 'hills', colors: [0x7a3038, 0xa24a40, 0xc8704a] });

    cloud(k, 'c0', { kind: 'streak', w: 330, seed: 3, at: [-150, 268, -300], rot: [0, 0, 12], flip: true, ink: 'soft', colors: CLOUDS });
    cloud(k, 'c1', { kind: 'streak', w: 300, seed: 5, at: [150, 196, -260], rot: [0, 0, 9], flip: true, ink: 'soft', colors: CLOUDS });
    cloud(k, 'c2', { kind: 'streak', w: 260, seed: 8, at: [-100, 78, -360], rot: [0, 0, 7], flip: true, ink: 'soft', colors: CLOUDS });

    // Two trees going by, bent flat by the same wind; they return once per loop, out of sight.
    windTree(k, 't0', { h: 104, bend: 1.15, flip: true });
    windTree(k, 't1', { h: 88, bend: 1.3, seed: 2, flip: true });
    birds(k, 'b', { at: [78, 306, -150], size: 22, spread: [90, 60, 40], n: 6, seed: 3, heading: 130, rot: [28, 0, 0], ink: false });

    k.pivot('ride', { at: [74, 13, 0], rot: [0, 180, 0], scale: 1.42 });
    horse(k, 'h', { parent: 'ride', gait: 'charge', harness: 'swords' });
    knight(k, 'k', CHARGE, { parent: 'h.seat', rot: [0, 90, 0], seated: true, group: 'k', sword: 1.12 });

    // What the hooves throw up, and the wind made visible.
    for (const [x, y, z, n] of [[70, 18, 22, 16], [170, 20, 6, 20]]) k.particles({ count: n, colors: [0xf7e6bd, 0xf3dcaa, 0xfbeed0], center: [x, y, z], box: [130, 22, 26], velocity: [130, 11, 0], size: 26, puff: true, sway: 3 });
    k.particles({ count: 34, colors: [0x8a5a34, 0xb07840], center: [80, 22, 0], box: [260, 60, 90], velocity: [300, 26, 0], size: 2.2, sway: 4 });
    k.particles({ count: 34, colors: [0xffffff, 0xf4fbfb], center: [0, 190, 20], box: [900, 300, 200], velocity: [620, 0, 0], size: 1, stretch: 16 });
  },
  tick(r, t) {
    rideHorse(r, 'h', t + 0.3 / STRIDES, 'charge', { strides: STRIDES });
    strain(r, 'k', t, STRIDES);
    // Half turned to us, visor thrown up, so his face shows.
    r.turn('k.head', 0, 26, 0);
    r.turn('k.sword', 27 + 3 * wave(t, 2, 0.2), 0, 0);
    r.turn('k.visor', -16 + 2 * wave(t, STRIDES, 0.3), 0, 0);
    flapBirds(r, 'b', t, { n: 6 });
    TREES.forEach(([x, z], i) => { const at = ((saw(t) * P * LAPS + x) % (P * LAPS)) - P * LAPS * 0.6; r.move(`t${i}`, at, 2, -110 + z * 5); });
    ['c0', 'c1', 'c2'].forEach((c, i) => r.move(c, 30 * wave(t, 1, i * 0.3), 3 * wave(t, 1, i * 0.21 + 0.1)));
    r.camera(3 * wave(t, 2, 0.1), 2.2 * wave(t, STRIDES) + 2 * wave(t, 3, 0.4), 0, 0.5 * wave(t, 2));
  },
  audio: {
    root: 'D3', scale: 'phrygian', space: 0.3,
    layers: [{ type: 'gallop', gain: 0.85, rate: 1.2 }, { type: 'gale', gain: 0.6 }, { type: 'cloth', gain: 0.35 }, { type: 'drone', gain: 0.25, tone: 0.3 }],
    events: [{ type: 'swordRing', gain: 0.5, every: 6 }, { type: 'horse', gain: 0.4, every: 9 }, { type: 'crow', gain: 0.25, every: 11 }],
  },
});
