/**
 * Page of Swords. Up on the hill in a high wind, sword ready in both hands, looking back over his
 * shoulder: quick, watchful, all nerves. Kept from Smith's card: plum tunic with a white collar, yellow
 * sleeves and hose, red cuffed boots, hair streaming, the crowd of heavy clouds, a flight of birds,
 * wind-bent trees, green and yellow hilltop, blue hills beyond.
 */
import { hash, noise } from '../../engine/color';
import { defineScene, held, keys, wave } from '../../engine/kit';
import { birds, cloud, flapBirds, tuft, windTree } from '../../models/nature';
import { person, reach, SKIN, strike, type Place, type Pose } from '../../models/people';
import { sword } from '../../models/regalia';

const LOOP = 8, DRAWINGS = 64;
const smooth = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const PLACE: Place = { at: [2, 26, 0], rot: [0, 24, 0], scale: 2.17 };
/** Two hands on the grip: [middle of the grip, direction of the blade]. */
const guard = (p: Pose, [x, y, z]: number[], [a, b, c]: number[]): Pose => {
  const l = Math.hypot(a, b, c), d = [a / l, b / l, c / l], g = [d[0], d[1], d[2]] as const;
  p = reach(p, PLACE, 'handL', [x + d[0] * 9, y + d[1] * 9, z + d[2] * 9], { grip: g, bend: [1, -0.7, -0.4] });
  return reach(p, PLACE, 'handR', [x - d[0] * 9, y - d[1] * 9, z - d[2] * 9 + 3], { grip: g, bend: [-1, -0.8, 0.3] });
};
const STAND = reach(reach({ body: [-3, 0, -7], head: [4, -78, 4], hips: [0, 0, 2] }, PLACE, 'footR', [-64, 52, -2]), PLACE, 'footL', [13, 53, 8]);
const POSE = guard({ ...STAND, footR: [0, -34, -6], footL: [0, 8, 0] }, [48, 232, 40], [0.2, 0.96, 0.1]);
const hill = (x: number, z: number) => {
  const r = Math.hypot((x + 14) / 1.5, z + 6);
  return 41 - smooth(14, 230, r) * 130 + 5 * (noise(x / 34 + 4, z / 30) - 0.5) - 0.1 * Math.max(0, x);
};

export default defineScene({
  loop: LOOP,
  build(k) {
    k.tilt(2);
    k.hold(DRAWINGS);
    k.sky({ stops: [[-0.3, 0xd6ecea], [0, 0xbfe3ea], [0.25, 0x8fcfe4], [0.6, 0x62b0d4], [1, 0x468fbd]] });
    k.light({ dir: [-0.6, 0.7, 0.42], tones: 'day', ink: 0.55, area: { r: 220, at: [0, 130, 0] }, fog: { color: 0xbfdfe8, near: 700, far: 2600, max: 0.6 } });
    k.world({ eye: [-46, 116, 520], at: [6, 182, 0], fit: [250, 350], yaw: 40, pitch: [-8, 36] });

    // The hilltop: bands of green and yellow grass combed by the wind, as Smith drew them.
    k.land({ rect: [-420, -330, 420, 260], cell: 9, height: hill, color: (x, z, h) => {
      const v = (z * 0.62 + x * 0.16 + h * 0.3 + 34 * noise(x / 74, z / 90)) / 12, b = Math.floor(v), f = v - b;
      return f < 0.09 && hash(Math.floor(x / 46), b) > 0.35 ? 0x3e5c3a : [0x7fa657, 0xb9c067, 0x6c9652, 0xd2bf62, 0x8bb060][((b % 5) + 5) % 5];
    } });
    k.land({ rect: [-1500, -1100, 1500, -500], cell: 22, texel: 2, shade: 0.7, height: (x, z) => -190 + 70 * noise(x / 210, z / 300) + 120 * noise(x / 90 + 5, z / 160) * smooth(-520, -800, z), color: (x, z) => (noise(x / 120, z / 60) > 0.55 ? 0x6d9cb4 : 0x537f9f) });

    // Clouds piling up behind him, and one behind his head.
    cloud(k, 'c0', { kind: 'heap', at: [-66, 262, -260], w: 130, h: 96, seed: 2, colors: 'grey', curls: 0 });
    cloud(k, 'c1', { kind: 'heap', at: [118, 208, -300], w: 170, h: 150, seed: 5, colors: 'grey', curls: 0 });
    cloud(k, 'c2', { kind: 'heap', at: [-92, 78, -380], w: 210, h: 150, seed: 8, colors: 'grey', curls: 0 });
    cloud(k, 'c3', { kind: 'heap', at: [108, 52, -430], w: 270, h: 150, seed: 11, colors: 'grey', curls: 0 });
    cloud(k, 'c4', { kind: 'heap', at: [430, 250, -560], w: 330, h: 190, seed: 14, colors: 'grey', curls: 0 });
    cloud(k, 'c5', { kind: 'heap', at: [-460, 180, -620], w: 360, h: 210, seed: 17, colors: 'grey', curls: 0 });
    cloud(k, 'c6', { kind: 'heap', at: [90, 620, -640], w: 330, h: 180, seed: 20, colors: 'grey', curls: 0 });

    windTree(k, 't0', { at: [-104, -6, -120], h: 62, bend: 0.6 }); windTree(k, 't1', { at: [-128, -14, -150], h: 70, bend: 0.7 }); windTree(k, 't2', { at: [236, -80, -160], h: 90, bend: 0.65 });
    for (const [i, [x, z, h]] of [[-92, 60, 1], [70, 46, 0.8], [118, -40, 1.1], [-40, 96, 0.9], [36, 110, 1]].entries()) tuft(k, `g${i}`, { at: [x, hill(x, z) - 1, z], scale: h, color: 0x5d8244 });
    birds(k, 'b', { at: [-28, 338, -140], n: 9, spread: [66, 22, 40], size: 9 });

    person(k, 'p', POSE, {
      ...PLACE, age: 'young', skin: SKIN.warm, face: { mood: 'stern' }, hair: { style: 'swept', color: 0xb06a30 },
      top: { color: 0x9a4660, sleeves: 'tight', sleeve: 0xe9cf5c, trim: 0xf0ebe2, belt: 0x2c2434 }, skirt: { color: 0x9a4660, len: 19, flare: 1.5, folds: 8, sway: [3, 0, 2] },
      legs: { color: 0xe0c468, shoe: 'cuffed', shoeColor: 0xc2392e, sole: 0xd8523f }, hands: { L: 'fist', R: 'fist' },
    });
    k.pivot('grip', { parent: 'p.handL', at: [0, -4.6, -4], rot: [90, 0, 0] });
    sword(k, 'blade', { parent: 'grip', rot: [0, 158, 0], size: 1.16, gold: 0xc4d2dc, group: 'blade', pop: true });
  },
  tick(r, time) {
    const t = held(time, DRAWINGS), gust = wave(t, 4), breath = wave(t, 3);
    // Something moves behind him. He swings the blade round to it, holds, and comes back on guard.
    const [turn, x, y, a, dip] = keys(t, [[0, 0, 0, 0, 0, 0], [0.34, 0, 0, 0, 0, 0], [0.42, 0.25, 4, 8, 0.16, -1], [0.48, -0.5, -44, -16, -0.86, 3], [0.53, -0.42, -40, -12, -0.7, 2], [0.72, -0.42, -40, -12, -0.72, 2], [0.84, 0, 0, 0, 0, 0]]);
    const now = guard({ ...STAND, footR: POSE.footR, footL: POSE.footL, body: [-3 + 1.3 * breath + dip, 30 * turn, -7 + 1.2 * gust], head: [4 - breath, -78 - 26 * turn + 3 * wave(t, 2, 0.2), 4] }, [48 + x, 232 + y + 1.6 * breath, 40 + 8 * Math.abs(turn)], [0.2 + a + 0.015 * gust, 0.96, 0.1]);
    strike(r, 'p', POSE, now);
    r.turn('p.hair', 3 * gust, 5 * wave(t, 4, 0.2), 0); r.show('p.blink', Math.abs(t - 0.2) < 0.01 || Math.abs(t - 0.9) < 0.01); r.show('p.face', !(Math.abs(t - 0.2) < 0.01 || Math.abs(t - 0.9) < 0.01));
    flapBirds(r, 'b', t, { n: 9 });
    for (let i = 0; i < 7; i++) r.move(`c${i}`, (12 + i * 3) * wave(time, 1, i * 0.17), 3 * wave(time, 1, i * 0.29), 0);
    r.camera(4 * wave(time, 1) + 14 * turn, 2 * wave(time, 2, 0.2), -20 * Math.abs(turn));
  },
  audio: { root: 'D3', scale: 'dorian', space: 0.3, layers: [{ type: 'gale', gain: 0.6 }, { type: 'cloth', gain: 0.3 }, { type: 'drone', gain: 0.15, tone: 0.5 }], events: [{ type: 'whoosh', gain: 0.4, every: 8 }, { type: 'crow', gain: 0.25, every: 9 }, { type: 'swordRing', gain: 0.2, every: 12 }] },
});
