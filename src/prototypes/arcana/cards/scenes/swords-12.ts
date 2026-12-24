/**
 * Knight of Swords. A headlong charge into the wind: the idea before the plan. Everything leans or
 * tears to the right while he drives left, his sword past the edge of the picture.
 * Kept from Smith's card: raised sword, visor up over a hard face, one red plume, red cape, birds on the
 * surcoat, butterflies on the harness, a red heart on the bridle, the straining horse, torn storm clouds,
 * black trees bent flat, ochre ground with dark red land behind.
 */
import { poly, type Clay } from '../../engine/clay';
import { hash, loopNoise } from '../../engine/color';
import { defineScene, held, keys, wave } from '../../engine/kit';
import { drawnOn } from '../../models/drawn';
import { horse, rideHorse } from '../../models/horse';
import { CHARGE, cry, knight, strain } from '../../models/knight';
import { birds, cloud, flapBirds, tuft, windTree } from '../../models/nature';

const P = 900, LAPS = 5, STRIDES = 8, DRAWINGS = STRIDES * 6;
const ROAD = P * LAPS, FAR = 1500;
const smooth = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** The crest of a hill: level where he rides, with low swells behind, then it drops away and leaves him against the sky. */
const moor = (x: number, z: number) => 5 + 5 * loopNoise(x, z, P, 190) + smooth(-50, -190, z) * (40 * loopNoise(x, z * 0.8, P, 230) - 16) - Math.max(0, -z - 170) * 0.42;
const redLand = (x: number, z: number) => -190 + 190 * loopNoise(x, z * 0.7, FAR, 330) * smooth(-560, -900, z);
/** What goes by: [name, where along the road at the start of the loop, depth, size]. Each passes once per loop. */
const TREES = [['t0', -96, -120, 1.1], ['t1', -64, -190, 0.95], ['t2', -1250, -230, 0.9], ['t3', -1340, -160, 1.05], ['t4', -2200, -210, 1], ['t5', -3150, -140, 1.1], ['t6', -3230, -240, 0.85]] as const;
/** Clumps of dry grass along the near side of the road. */
const TUFTS = [[-60, 96, 1], [150, -70, 1.1], [310, 80, 0.8], [620, -90, 1.3], [900, 120, 1.2], [1130, -60, 1], [1350, 84, 0.9], [1620, -100, 1.3], [1900, 130, 1.1], [2240, -76, 1.2], [2600, 88, 1], [2860, -96, 1.3], [3100, 118, 1.2], [3420, -64, 1], [3700, 82, 0.8], [4120, -88, 1.2]] as const;
const CLOUDS = [[-150, 268, -420, 430, 3], [190, 196, -520, 470, 6], [-250, 128, -640, 420, 11], [470, 236, -720, 420, 14]] as const;
const RED = 0xb8323a;
/** A small grey-blue bird on the wing, seen from above so that it is plain at any size, as they are strewn on his surcoat: at [z, y, size, climb in degrees] on both sides. */
const BIRD = poly([[4.8, 0], [3.4, 1.1], [2, 1.2], [0.6, 3.4], [-2.6, 5.6], [-1.2, 2.6], [-1, 1], [-2.6, 0.8], [-5, 1.9], [-3.6, 0], [-5, -1.9], [-2.6, -0.8], [-1, -1], [-1.2, -2.6], [-2.6, -5.6], [0.6, -3.4], [2, -1.2], [3.4, -1.1]]);
const flock = (...at: readonly (readonly number[])[]) => (c: Clay): void => at.forEach(([a, b, s, climb]) => {
  const C = Math.cos(climb / 57.3), S = Math.sin(climb / 57.3), f = (x: number, y: number, z: number) => Math.max(BIRD(((z - a) * C + (y - b) * S) / s, ((y - b) * C - (z - a) * S) / s) * s, 3 - Math.abs(x));
  c.tint(() => c.shape([-14, b - 7, a - 7, 14, b + 7, a + 7], f, 0x8fb0bc));
});
/** [time, arm, side, blade, lean] added to the raised pose. */
const SWORD = [[0, 0, 0, 27, 0], [0.42, 0, 0, 27, 0], [0.5, -30, 0, -6, -10], [0.541, -34, 0, -14, -13], [0.583, 34, 0, 60, 14], [0.625, 6, 0, 44, 9], [0.8, 8, 0, 46, 8], [0.93, 0, 0, 27, 0]];
/** The blow, as seen from his shoulder: where the tip comes from, where it gets to, how much of the blade leaves a mark. */
const CUTS = [[[108, 76], [-21, 180], 0.34], [[-21, 180], [-180, 87], 0.3], [[-58, 186], [-149, 111], 0.07]] as const;
/** Where something has got to on a stretch of `length`, given where it began. */
const pass = (t: number, from: number, length: number) => ((((from + t * length) + length * 0.62) % length) + length) % length - length * 0.62;

export default defineScene({
  loop: 6,
  build(k) {
    k.tilt(2);
    k.hold(DRAWINGS);
    k.sky({ stops: [[-0.4, 0xe9efe4], [-0.14, 0xc9e4e6], [0.04, 0x9ad2e4], [0.3, 0x6fbbd9], [0.7, 0x55a5cb]] });
    k.light({ dir: [-0.66, 0.66, 0.36], tones: 'day', ink: 0.55, area: { r: 270, at: [40, 90, -20] }, fog: { color: 0xc4dbe2, near: 700, far: 2600, max: 0.5 } });
    k.world({ eye: [-150, 92, 454], at: [14, 178, 34], fit: [268, 344], yaw: 40, pitch: [-4, 34] });

    // Ochre moor: broad flat patches of dry grass, and a few strokes combed by the wind.
    k.land({
      rect: [-1100 - P, -460, 1300, 330], cell: 12, texel: 1, scroll: { period: P, laps: LAPS }, height: moor,
      color: (x, z) => {
        const X = ((x % P) + P) % P, cx = Math.floor(X / 30), cz = Math.floor(z / 14), a = hash(cx, cz), u = X - cx * 30 - 3 - 8 * hash(cz, cx + 3), v = z - cz * 14 - 3 - 6 * hash(cx + 5, cz);
        if (a > 0.8 && u > 0 && u < 3 + 8 * hash(cx, cz + 9) && v > 0 && v < 1.3) return 0x8a4c2c;
        const n = loopNoise(x, z * 2.4, P, 210);
        return n > 0.7 ? 0xefc95e : n > 0.44 ? 0xd9973f : 0xb8703a;
      },
    });
    // Dark red land beyond.
    k.land({ rect: [-1900 - FAR, -1200, 1900, -430], cell: 24, texel: 2, scroll: { period: FAR, laps: 1 }, height: redLand, color: (x, z) => (loopNoise(x, z * 2, FAR, 260) > 0.56 ? 0x9c3f40 : 0x812f3c) });

    for (const [i, [x, y, z, w, seed]] of CLOUDS.entries()) cloud(k, `c${i}`, { kind: 'torn', at: [x, y, z], w, seed, rot: [0, 0, 13] });

    // One more, high up: seen on tall screens and when looking up.
    k.copy('c4', 'c1', { at: [170, 560, -600], rot: [0, 0, 13] });

    // Thin black trees going by, bent flat by the same wind.
    windTree(k, 't0', { h: 118, bend: 0.75, flip: true });
    windTree(k, 't1', { h: 104, bend: 0.95, seed: 2, flip: true });
    TREES.forEach(([n, , , s], i) => { if (i > 1) k.copy(n, i % 2 ? 't1' : 't0', { scale: s, group: n }); });
    TUFTS.forEach(([, , s], i) => { if (i) k.copy(`g${i}`, 'g0', { scale: s, group: 'g0' }); else tuft(k, 'g0', { h: 26, flip: true }); });
    birds(k, 'b', { at: [118, 322, -150], size: 22, spread: [90, 60, 40], n: 6, seed: 3, heading: 130, rot: [28, 0, 0], ink: false });

    // Far enough forward that his sword is always in front of the frame it breaks.
    k.pivot('ride', { at: [74, 13, 34], rot: [0, 180, 0], scale: 1.42 });
    horse(k, 'h', { parent: 'ride', gait: 'charge', harness: 'swords', wind: STRIDES });
    knight(drawnOn(k, { '+k.body.s': flock([-4.6, 7.4, 0.85, 60], [-4, 18, 0.85, 35], [4.6, 21, 0.85, 50], [4.4, 9, 0.85, 30]), '+k.legL.s': flock([-3.4, -9.4, 0.9, 50], [5.4, -5.5, 0.8, 70]) }), 'k', CHARGE, { parent: 'h.seat', rot: [0, 90, 0], seated: true, group: 'k', cloth: RED, charge: RED, sword: 1.22, beats: STRIDES });

    // The cut of the blade through the air, along the path its tip takes from one drawing to the next.
    CUTS.forEach(([[ax, ay], [bx, by], wide], i) => {
      const [A, B] = [[ax, ay], [bx, by]].map(([x, y]) => [Math.atan2(y, x), Math.hypot(x, y)]);
      k.clay(`cut${i}`, { at: [56, 215, -12], ink: false, shadow: false, res: 0.4 }, (c) => c.glow(7, () => c.sheet((u, v) => {
        const a = A[0] + (B[0] - A[0]) * v, R = (A[1] + (B[1] - A[1]) * v) * (1 - u * wide * (i === 2 ? Math.sin(Math.PI * v) : v ** 1.3));
        return [Math.cos(a) * R, Math.sin(a) * R, 0];
      }, 1, 0xffffff)));
    });

    // What the hooves throw up, and the wind made visible.
    for (const [x, z, at] of [[70, 52, 0.55], [180, 26, 0.1]]) k.trail({ from: [x, 6, z], velocity: [250, 6, 0], count: 24, life: 0.75, pulse: [1, at], size: 13, spread: [4, 2, 9], shade: 0.7, colors: [0xc98f58] });
    k.particles({ count: 14, colors: [0x6e4630, 0xb98a44], center: [150, 26, 4], box: [260, 60, 70], velocity: [330, 0, 0], size: 2.4, sway: 6 });
    k.particles({ count: 12, colors: [0xffffff], center: [0, 190, 40], box: [1100, 300, 220], velocity: [900, 0, 0], size: 0.9, stretch: 60 });
  },
  tick(r, time) {
    // He is drawn in held poses, six to a stride; the land, sky and dust stream past smoothly.
    const t = held(time, DRAWINGS);
    rideHorse(r, 'h', t + 0.3 / STRIDES, 'charge', { strides: STRIDES });
    strain(r, 'k', t, STRIDES);
    // Turned a little to us, so his face shows.
    r.turn('k.head', 0, 12, 0);
    // Sword high; then once a loop he winds it back and hurls it forward, and holds it on them.
    const [arm, side, blade, lean] = keys(t, SWORD);
    r.turn('k.armR', arm + 6 * wave(t, STRIDES, 0.2), 0, side); r.turn('k.sword', blade, 0, 0); r.turn('k.body', lean + 6 * wave(t, STRIDES, 0.1), 2 * wave(t, STRIDES, 0.35), 0);
    ['cut0', 'cut1', 'cut2'].forEach((n, i) => r.show(n, Math.floor(t * DRAWINGS + 0.01) === 27 + i));
    cry(r, 'k', t > 0.53 && t < 0.72);
    r.turn('k.visor', 3 * wave(t, STRIDES, 0.3), 0, 0);
    flapBirds(r, 'b', t, { n: 6 });
    for (const [n, x, z] of TREES) r.move(n, pass(time, x, ROAD), moor(x, z) - 4, z);
    TUFTS.forEach(([x, z], i) => r.move(`g${i}`, pass(time, x, ROAD), moor(x, z) - 1, z));
    CLOUDS.forEach((_, i) => r.move(`c${i}`, 40 * wave(time, 1, i * 0.3), 3 * wave(time, 1, i * 0.21 + 0.1)));
    // The camera rides along, and is pulled in behind the blow.
    const [push] = keys(time, [[0, 0], [0.53, 0], [0.62, 1], [0.76, 0.8], [0.95, 0]]);
    r.camera(3 * wave(time, 2, 0.1) - 22 * push, 2.6 * wave(time, STRIDES) + 2 * wave(time, 3, 0.4), -46 * push, 0.5 * wave(time, 2) + 1.5 * push);
  },
  audio: {
    root: 'D3', scale: 'phrygian', space: 0.3,
    layers: [{ type: 'gale', gain: 0.6 }, { type: 'cloth', gain: 0.35 }, { type: 'drone', gain: 0.25, tone: 0.3 }],
    events: [{ type: 'stride', gain: 0.75, at: Array.from({ length: STRIDES }, (_, i) => (i + 0.77) / STRIDES), pace: 6 / STRIDES }, { type: 'whoosh', gain: 0.5, at: 0.495 }, { type: 'swordRing', gain: 0.4, at: 0.537 }, { type: 'horse', gain: 0.75, every: 9 }, { type: 'crow', gain: 0.4, every: 11 }],
  },
});
