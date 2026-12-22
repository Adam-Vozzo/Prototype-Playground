/**
 * Knight of Swords. A headlong charge into the wind: the idea before the plan. Everything leans or
 * tears to the right while he drives left, his sword past the edge of the picture.
 * Kept from Smith's card: raised sword, visor up on a shouting face, red plume and cape, teal birds on
 * the surcoat, butterflies on the harness, the straining white horse, torn clouds, bent trees, ochre
 * ground with dark red land behind.
 */
import { R, loopNoise, mix, pick } from '../../engine/color';
import { defineScene, saw, wave } from '../../engine/kit';
import { CHARGE, knight, strain } from '../../models/knight';
import { horse, rideHorse } from '../../models/horse';
import { birds, cloud, flapBirds, ridge, windTree } from '../../models/nature';

const P = 900, LAPS = 4, STRIDES = 10;
/** Where each tree starts along the road, and how deep it is planted. */
const TREES = [[2060, -14, 0], [2230, -14, 0]] as const;
const rise = (x: number, z: number) => 26 * loopNoise(x, z, P, 130) + 5 * loopNoise(x, z, P, 34) - 18 - Math.max(0, z - 40) * 0.06;

export default defineScene({
  loop: 6,
  build(k) {
    k.sky({
      stops: [[-0.2, 0xd8c8a4], [0.0, 0xeadfc0], [0.1, 0xb9cfd2], [0.28, 0x74a9c0], [0.6, 0x3d7ba0], [1, 0x245a82]],
      clouds: { cover: 0.42, light: 0xf2e9dc, dark: 0x8792ad, scale: 3.4, drift: 2.4, from: 0.02, to: 0.9 },
    });
    k.light({
      dir: [-0.55, 0.72, 0.62], tones: 'day', sun: 0xfff0cc, ground: 0xb8854a, rim: { color: 0xffe2b4, power: 0.55, dir: [0.7, 0.5, -0.6] },
      area: { r: 260, at: [20, 120, -10] }, fog: { color: 0xe6d9ba, near: 700, far: 2300, max: 0.85 },
    });
    k.world({ eye: [-190, 96, 330], at: [18, 158, 0], fit: [215, 330], yaw: 34, pitch: [-5, 22], focus: { sharp: 190, fade: 700, strength: 0.8 } });
    k.bloom(0.4);

    k.land({
      rect: [-1500 - P, -1700, 2200, 340], cell: 12, texel: 1.7, scroll: { period: P, laps: LAPS }, height: rise,
      color: (x, z) => {
        const n = loopNoise(x, z, P, 90), f = loopNoise(x * 1.0, z * 3.2, P, 16);
        const base = mix(pick(R.tan, 0.35 + f * 0.5), n > 0.5 ? 0xd2a45c : 0xa9623a, Math.min(0.7, Math.abs(n - 0.5) * 6));
        return z < -420 ? mix(base, 0x7a3030, Math.min(0.75, (-420 - z) / 600)) : f > 0.62 ? mix(base, 0x5a3a1c, 0.3) : base;
      },
    });

    ridge(k, 'far', { at: [0, -40, -1450], w: 2000, h: 150, seed: 4, colors: [0x5f7a92, 0x7b96a8, 0xa0b4bb] });
    ridge(k, 'red', { at: [60, -34, -1120], w: 1800, h: 80, seed: 7, kind: 'hills', colors: [0x4a2630, 0x7a3436, 0xa8523e] });

    // Torn cloud banks streaming the other way.
    cloud(k, 'c0', { kind: 'streak', w: 420, seed: 3, at: [-150, 330, -520], rot: [0, 0, 12], flip: true, res: 0.34 });
    cloud(k, 'c1', { kind: 'streak', w: 380, seed: 5, at: [190, 236, -470], rot: [0, 0, 9], flip: true, res: 0.34 });
    cloud(k, 'c2', { kind: 'streak', w: 340, seed: 8, at: [-90, 130, -620], rot: [0, 0, 7], flip: true, res: 0.34 });

    // Two trees going by, bent flat by the same wind; they return once per loop, out of sight.
    windTree(k, 't0', { at: [0, 0, -210], h: 112, bend: 1.15, flip: true });
    windTree(k, 't1', { at: [0, 0, -300], h: 96, bend: 1.3, seed: 2, flip: true });
    birds(k, 'b', { at: [70, 318, -260], n: 7, seed: 3, heading: 180 });

    k.pivot('ride', { at: [44, 2, 0], rot: [0, 180, 0], scale: 1.34 });
    horse(k, 'h', { parent: 'ride', gait: 'charge', harness: 'swords' });
    knight(k, 'k', CHARGE, { parent: 'h.seat', rot: [0, 90, 0], seated: true });

    // What the hooves throw up, and the wind made visible.
    k.particles({ count: 60, colors: [0xe6cfa2, 0xd4b080, 0xf0e0bc, 0xc79a68], center: [170, 24, 0], box: [330, 44, 70], velocity: [240, 16, 0], size: 52, puff: 0.42, stretch: 0.5, sway: 5 });
    k.particles({ count: 60, colors: [0x8a5a34, 0xc08a4a, 0x6e4428], center: [80, 24, 0], box: [260, 60, 90], velocity: [300, 26, 0], size: 1.5, sway: 4 });
    k.particles({ count: 60, colors: [0xfff4dc, 0xe8dcc4], center: [0, 170, 40], box: [900, 360, 420], velocity: [620, -20, 0], size: 0.8, stretch: 9 });
  },
  tick(r, t) {
    rideHorse(r, 'h', t, 'charge', { strides: STRIDES });
    strain(r, 'k', t, STRIDES);
    flapBirds(r, 'b', t);
    // The visor rattles, the banks slide past at their own speeds.
    r.turn('k.visor', 2.2 * wave(t, STRIDES, 0.3), 0, 0);
    ['c0', 'c1', 'c2'].forEach((c, i) => r.move(c, 60 * wave(t, 1, i * 0.3), 5 * wave(t, 1, i * 0.21 + 0.1)));
    TREES.forEach(([x, y, z], i) => r.move(`t${i}`, ((saw(t, 1) * P * LAPS + x) % (P * LAPS)) - P * LAPS * 0.6, y, z * 0));
    r.camera(3 * wave(t, 2, 0.1) , 2.6 * wave(t, STRIDES) + 2 * wave(t, 3, 0.4), 0, 0.5 * wave(t, 2));
  },
  audio: {
    root: 'D3', scale: 'phrygian', space: 0.3,
    layers: [{ type: 'gallop', gain: 0.85, rate: 1.2 }, { type: 'gale', gain: 0.6 }, { type: 'cloth', gain: 0.35 }, { type: 'drone', gain: 0.25, tone: 0.3 }],
    events: [{ type: 'swordRing', gain: 0.5, every: 6 }, { type: 'horse', gain: 0.4, every: 9 }, { type: 'crow', gain: 0.25, every: 11 }],
  },
});
