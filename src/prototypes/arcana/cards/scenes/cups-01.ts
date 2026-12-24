/**
 * Ace of Cups. The hand from the cloud holds out a cup that runs over; the dove brings the wafer to it, and five streams fall into the
 * lily pond. Every loop the bird climbs, stoops, and dips the wafer into the cup: water leaps, drops fly, and it hangs there again.
 * Kept from Smith's card: the open palm, the great gold cup with its letter, the dove head down with wings thrown up, the marked wafer,
 * five thin blue streams, blue drops, the curled cloud at the right, green pads and red lilies, the green spit of land at the left.
 */
import type { P2, V3 } from '../../engine/clay';
import { hash, noise } from '../../engine/color';
import { bump, defineScene, ease, held, keys, onCard, saw, wave } from '../../engine/kit';
import { aceCloud, traced, type Billow } from '../../models/aces';
import { dove, moveDove } from '../../models/creatures';
import { cloud, turf } from '../../models/nature';
import { bush, waterLily } from '../../models/plants';
import { cloudHand, cup, radiate } from '../../models/regalia';
import { pour, stream } from '../../models/weather';

const LOOP = 8, DRAWINGS = 64, H = 341, TILT = 6, PX = 0.2984, px = traced(386, 1165, PX);
/** Smith's cloud, billow by billow: [x, y, radius, depth, turns of its curl, where that starts]. Past the right edge it is mine. */
const CLOUD: readonly Billow[] = ([
  [700, 419, 60, -10, 0, 60], [641, 449, 51, 0, -1, 100], [618, 531, 28, 10, 1.3, 100], [690, 528, 38, 6, -1.4, 200],
  [676, 592, 50, -4, 0, 120], [704, 640, 70, 14, 0, 150], [664, 664, 46, 19, 0, -150], [612, 714, 17, 26, null],
  [592, 768, 51, 8, 0, 130], [652, 757, 41, 20, 1.5, 150], [556, 827, 37, -8, 0, 180], [648, 830, 69, 0, 0, 200], [722, 756, 38, 12, 0, 230],
  [770, 480, 62, -4, 0.9, 40], [790, 580, 60, 4, null], [800, 690, 66, 12, 1.1, 60], [775, 800, 60, 6, 0, 280], [850, 520, 50, -12, null], [880, 610, 66, -4, 1.2, 150], [870, 740, 62, 2, 0, -40], [840, 850, 44, -8, 0.9, -60],
] as const).map(([x, y, r, z, turns, from = 0]) => [...px(x, y), r * PX, z, turns, from]);

/** The long strands that sweep down round the wrist. */
const STRANDS = [[[618, 566], [622, 590], [640, 622], [647, 650], [640, 688], [626, 706]], [[640, 566], [654, 604], [668, 640], [664, 680], [640, 712]], [[662, 566], [686, 586], [702, 612], [706, 650], [690, 692], [660, 716]], [[704, 580], [722, 604], [728, 650], [716, 690], [684, 718]], [[742, 600], [756, 640], [750, 690], [720, 726]]].map((l) => l.map(([x, y]): P2 => px(x, y)));

const POND = 20;
/** The spot on the pond that shows at x, y of the card. */
const afloat = (x: number, y: number): V3 => { let a = -400, b = 400; for (let i = 0; i < 40; i++) { const z = (a + b) / 2; if (onCard(x, y, z, H, TILT)[1] > POND) b = z; else a = z; } const p = onCard(x, y, a, H, TILT); return [p[0], POND, p[2]]; };
const on = (x: number, y: number): V3 => afloat(...px(x, y));

const LEAN = 10, TALL = 106, PALM = onCard(1, 156, 0, H, TILT), RIM = 1;
/** A point of the cup, `u` up its height, in the world: the hand holds it out to us, leaning. */
const inCup = (x: number, u: number, z: number): V3 => { const c = Math.cos(LEAN / 57.2958), s = Math.sin(LEAN / 57.2958), y = TALL * u; return [PALM[0] + x, PALM[1] + y * c - z * s, PALM[2] + y * s + z * c]; };
/** Five streams: where each leaves the water in the cup, how high it leaps, where it meets the pond (on the card). */
const STREAMS = [[-20, 12, 293, -36, 14], [-15, 20, 283, -25.5, 9], [10, -16, 292, 14, 36.5], [19, -12, 292, 29, 35.5], [23, 12, 280, 40, 11.5]] as const;
const FEET = STREAMS.map(([, , , x, y]) => afloat(x, y));

/** Smith's drops, in pixels of the scan: they well over the rim and fall in slow arcs. */
const DROPS = [[247, 449], [222, 493], [246, 553], [325, 467], [327, 517], [534, 478], [562, 507], [543, 549], [233, 706], [233, 794], [212, 826], [248, 881], [407, 762], [365, 803], [463, 834], [463, 877], [563, 884], [333, 947], [331, 989], [372, 993], [462, 1003], [543, 934], [545, 983], [583, 1006], [239, 1002]] as const;
const TOP = 286, FALL = TOP - POND;
/** Where in its fall a drop is when the loop begins. */
const phase = (y: number) => ((TOP - y) / FALL) ** (1 / 1.35);

const smooth = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** The far shore, and the ground behind it: flat meadow at both sides, but straight behind the hand it drops into a valley full of mist. */
const shore = (x: number) => -66 + 0.0011 * Math.max(0, Math.abs(x) - 110) ** 2 + 22 * (noise(x / 60 + 9, 3) - 0.5) * smooth(90, 200, Math.abs(x));
const ground = (x: number, z: number): number => {
  const back = shore(x) - z, side = Math.max(back, Math.abs(x) - 400 + 40 * noise(z / 90, 7)), gap = 1 - smooth(150 + 0.35 * Math.max(0, -z), 330 + 0.6 * Math.max(0, -z), Math.abs(x + 20));
  const bank = POND + 1.5 + (2 + 8 * smooth(100, 200, Math.abs(x))) * smooth(0, 40, side) + 9 * Math.exp(-(((x + 126) / 44) ** 2) - ((z + 88) / 26) ** 2);
  return side < 0 ? POND - 12 * smooth(0, 14, -side) + 1.5 : bank - gap * 0.34 * Math.max(0, back - 9) + 16 * (noise(x / 130, z / 130) - 0.4) * smooth(60, 260, side);
};
const PEARL = [0xe9dfdc, 0xd6cad0, 0xb4a8bb];

export default defineScene({
  loop: LOOP,
  build(k) {
    k.tilt(TILT); k.hold(DRAWINGS);
    k.sky({ stops: [[-0.5, 0xe6dcd8], [-0.1, 0xdfd4d1], [0.1, 0xd6cbcc], [0.35, 0xc6bfc8], [0.7, 0xaeb0c4], [1, 0x98a2bf]] });
    k.light({ dir: [-0.6, 0.62, 0.5], tones: 'day', ink: 0.6, area: { r: 200, at: [0, 160, 0] }, fog: { color: 0xdfd4d1, near: 780, far: 1300, max: 0.97 } });
    k.world({ eye: [-14, 232, 560], at: [0, 172, 0], fit: [216, 350], yaw: 40, pitch: [-24, 34] });

    // ---- the pond
    k.water({ y: POND, rect: [-460, -74, 460, 460], colors: [0x4f93b4, 0x6bb0c8, 0xe4f3f2], scale: 3.4, swell: 0.3, flow: [0.6, 0.1], shine: 0.14, ripples: [[(FEET[0][0] + FEET[1][0]) / 2, (FEET[0][2] + FEET[1][2]) / 2], [FEET[2][0], FEET[2][2]], [FEET[3][0], FEET[3][2]], [FEET[4][0], FEET[4][2]]] });
    k.land({ rect: [-900, -760, 900, 460], cell: 13, texel: 3, height: ground, shade: 0.8, color: turf([0x86ab58, 0x739a50, 0xa2bd68], { size: 120, marks: 0.14, mark: 0x4d7a48, seed: 4 }) });
    waterLily(k, 'a', { at: on(256, 1146), n: 1, flowers: 1, w: 0, pad: 12.5, r: 6.6, color: 0xe2453c, seed: 3 });
    // Pads: [x, y in the scan, breadth, turn]; the rest of the pond is strewn by hash.
    const PADS = [[68, 1066, 50, 40], [104, 1096, 70, 200], [70, 1142, 66, 110], [204, 1062, 52, 300], [186, 1084, 88, 20], [212, 1116, 58, 150], [424, 1143, 68, 250], [448, 1098, 80, 70], [482, 1116, 78, 190], [606, 1111, 84, 330], [640, 1140, 56, 90], [698, 1144, 68, 220], [336, 1088, 40, 10], [540, 1072, 44, 160]] as const;
    PADS.forEach(([x, y, w, turn], i) => { const p = on(x, y); k.copy(`p${i}`, 'a.pads', { at: p, rot: [0, turn, 0], scale: ((w / 68) * (760 - p[2])) / 760, group: `p${i}` }); });
    for (const [i, [x, y, s]] of ([[334, 1086, 0.92], [540, 1070, 0.95], [608, 1100, 0.8]] as const).entries()) { const p = on(x, y); k.copy(`f${i}`, 'a.bloom0', { at: p, rot: [0, 50 + i * 70, 0], scale: s, group: `f${i}` }); }
    k.clay('b0', { at: on(124, 1146), group: 'b0', res: 1.7, turn: 0 }, (c) => { c.limb([0, -4, 0], [0.4, 2, 0], 0.7, 0.8, 0x6f8f4a); c.at([0.4, 1.6, 0], [0, 0, 6], () => { c.plate([[0, 0.6, 0.6], [1.8, 1.9, 1.9], [4, 1.7, 1.7], [7, 0.2, 0.2]], 0xc83a38, { n: 6 }); c.mirror(() => c.plate([[0, 0.8, 0.5], [2.4, 1.1, 0.8], [4.6, 0.2, 0.2]], 0x8fae54, { n: 4 })); }); });
    for (const [i, [x, y, s]] of ([[386, 1140, 1], [616, 1068, 0.85], [138, 1064, 0.8], [446, 1078, 0.85]] as const).entries()) k.copy(`b${i + 1}`, 'b0', { at: on(x, y), rot: [0, 70 * i, 0], scale: s, group: `b${i + 1}` });
    for (let i = 0; i < 90; i++) {
      const x = (hash(i, 1, 5) - 0.5) * 1000, z = 400 - hash(i, 2, 5) * 500; if ((Math.abs(x) < 128 && z < 110) || z < shore(x) + 24 || (Math.abs(x) < 90 && z < 150)) continue;
      k.copy(`q${i}`, 'a.pads', { at: [x, POND, z], rot: [0, hash(i, 3, 5) * 360, 0], scale: 0.8 + 0.7 * hash(i, 4, 5), group: `q${i}` }); if (i % 3 === 0) k.copy(`qf${i}`, 'a.bloom0', { at: [x + 3, POND, z + 2], rot: [0, i * 50, 0], scale: 0.9 + 0.5 * hash(i, 5, 5), group: `q${i}` });
    }
    // The near water, which only the eye inside the scene looks down on.
    for (const [i, [x, z, s]] of ([[-62, 128, 1.1], [-30, 168, 1.3], [30, 132, 1.0], [66, 176, 1.25], [4, 214, 1.15], [-74, 226, 1.4], [44, 250, 1.35], [-24, 286, 1.3], [96, 118, 1.2], [-112, 160, 1.3], [84, 300, 1.4], [-6, 340, 1.4]] as const).entries()) { k.copy(`n${i}`, 'a.pads', { at: [x, POND, z], rot: [0, i * 77, 0], scale: s, group: `n${i}` }); if (i % 3 === 0) k.copy(`nf${i}`, 'a.bloom0', { at: [x + 4, POND, z - 3], rot: [0, i * 40, 0], scale: s, group: `n${i}` }); }
    // Reeds and willows on the banks, outside the picture.
    for (const [i, [x, z, h]] of ([[-250, -96, 96], [262, -110, 110], [-430, 20, 150], [450, -20, 140], [-420, -380, 190], [470, -420, 200]] as const).entries()) bush(k, `w${i}`, { at: [x, ground(x, z) - 4, z], h: h * 0.62, w: h, seed: i + 2 });

    // ---- the hand, the cup, the water
    k.pivot('arm', { at: PALM, rot: [LEAN, 0, 0] });
    cloudHand(k, 'hand', { parent: 'arm', group: 'hand', pose: 'palm', shadow: false });
    cup(k, 'cup', { parent: 'arm', group: 'cup', kind: 'ace', h: TALL, stand: true, water: 0.86, liquid: 0x63aeca, shadow: false });
    STREAMS.forEach(([x, z, top, X, Y], i) => {
      const a = inCup(x, RIM - 0.05, z), f = afloat(X, Y), t = onCard(0, top, 0, H, TILT)[1];
      stream(k, `s${i}`, [a, [a[0] + (f[0] - a[0]) * 0.16, t - 9, a[2] + (f[2] - a[2]) * 0.14], [(a[0] + f[0]) / 2, t, (a[2] + f[2]) / 2], [f[0] - (f[0] - a[0]) * 0.08, t - 11, f[2] - (f[2] - a[2]) * 0.1], [f[0], t - 34, f[2]], [f[0], POND + 90, f[2]], [f[0], POND, f[2]]], { w: 4.6, end: 5, threads: 1, splash: 7, colors: [0x55a5c6, 0xd2eef2, 0x337a9e, 0xf6fbfa], group: `s${i}` });
    });
    const tear = (s: number): P2[] => Array.from({ length: 7 }, (_, i) => { const v = i / 6; return [s * 2.5 * Math.sin(Math.PI * v ** 1.5) - 1.1 * (1 - v) ** 2, 4.2 - 7.8 * v]; });
    k.clay('d0', { group: 'd0', res: 2, soft: 0.4, shadow: false }, (c) => { c.prism([...tear(1), ...tear(-1).slice(1, -1).reverse()], 'z', -1.1, 1.1, 0x58acca); c.tint(() => c.prism([[-0.9, -0.4], [0.1, 0.2], [0.1, -1.8], [-0.7, -1.9]], 'z', -3, 3, 0xe2f5f6)); });
    for (let i = 1; i < DROPS.length; i++) k.copy(`d${i}`, 'd0', { group: `d${i}`, shadow: false });
    for (let i = 0; i < 14; i++) k.copy(`e${i}`, 'd0', { group: `e${i}`, shadow: false, pop: i % 3 === 0 });

    aceCloud(k, 'cloud', CLOUD, { strands: STRANDS });
    dove(k, 'dove', { at: onCard(0.5, 284, 12, H, TILT), scale: 1.08, group: 'dove', shadow: false });

    cloud(k, 'c0', { kind: 'heap', at: [-420, 360, -900], w: 300, seed: 3, colors: PEARL }); cloud(k, 'c1', { kind: 'heap', at: [470, 420, -900], w: 360, seed: 5, colors: PEARL });
    cloud(k, 'c2', { kind: 'wisp', at: [120, 560, -760], w: 460, seed: 4, colors: PEARL });
  },
  tick(r, time) {
    const t = held(time, DRAWINGS);
    // The bird climbs, stoops, dips the wafer at 0.66, and beats back to its place.
    const [low, amp] = keys(t, [[0, 0, 9], [0.12, 0, 9], [0.24, -0.3, 26], [0.42, -1.8, 24], [0.52, -1.9, 14], [0.57, -2.1, 4], [0.64, 1, -8], [0.7, 1, 12], [0.8, -0.4, 24], [0.9, 0, 12], [1, 0, 9]]);
    moveDove(r, 'dove', t, { beats: 8, amp, lower: low, way: 13 });
    const dip = bump(t, 0.63, 0.76);
    r.move('arm', 0, -1.6 * dip + 0.8 * wave(t, 1)); r.move('cloud', 0.8 * wave(time, 1, 0.1), 1.4 * wave(time, 1, 0.05)); radiate(r, 'hand', time, 8);
    STREAMS.forEach((_, i) => pour(r, `s${i}`, time, { beats: 14, phase: i * 0.27 }));
    // Drops well over the rim and fall in slow arcs; at the dip a crown of them flies.
    DROPS.forEach(([x, y], i) => {
      const [X, Y] = px(x, y), u0 = phase(Y), u = saw(time, 2, u0), s = Math.sign(X - 1), q = (v: number) => 10 + (Math.abs(X - 1) - 10) * (v / u0) ** 0.7;
      const p = onCard(1 + s * q(u), TOP - FALL * u ** 1.35, 26 * Math.cos(i * 2.4), H, TILT); r.move(`d${i}`, ...p); r.turn(`d${i}`, 0, 0, 14 * wave(time, 2, i * 0.3) + s * 10 * (1 - u)); r.scale(`d${i}`, Math.min(1, u * 9, (1 - u) * 14));
    });
    for (let i = 0; i < 14; i++) {
      const u = (time - 0.645 - 0.004 * (i % 4)) / 0.2, a = i * 2.4, o = u > 0 && u < 1, m = 0.7 + 0.6 * hash(i, 3, 1); r.show(`e${i}`, o); if (!o) continue;
      const c = inCup(0, RIM, 0), v = 62 * m; r.move(`e${i}`, c[0] + Math.sin(a) * (14 + 95 * u * m), c[1] + v * 3.2 * u - 300 * u * u, c[2] + Math.cos(a) * (10 + 60 * u)); r.turn(`e${i}`, 0, 0, -Math.sin(a) * 60 * (0.3 + u)); r.scale(`e${i}`, Math.min(1.15, (1 - u) * 5));
    }
    for (let i = 0; i < 14; i++) { r.move(`p${i}`, 0.6 * wave(time, 2, i * 0.31), 0.25 * wave(time, 4, i * 0.2)); r.turn(`p${i}`, 1.6 * wave(time, 4, i * 0.23), 4 * wave(time, 1, i * 0.37), 1.2 * wave(time, 4, i * 0.41)); }
    for (let i = 0; i < 5; i++) r.turn(`b${i}`, 0, 0, 5 * wave(time, 2, i * 0.3));
    r.turn('a.bloom0', 0, 0, 2 * wave(time, 2)); for (let i = 0; i < 3; i++) r.turn(`f${i}`, 0, 0, 2.5 * wave(time, 2, i * 0.3 + 0.2));
    r.move('c0', 16 * wave(time, 1), 0); r.move('c1', 16 * wave(time, 1, 0.4), 0); r.move('c2', 20 * wave(time, 1, 0.2), 0);
    r.camera(4 * wave(time, 1), 3 * wave(time, 1, 0.3), 0); void ease;
  },
  audio: { root: 'F3', scale: 'lydian', space: 0.45, layers: [{ type: 'fountain', gain: 0.4 }, { type: 'birdsong', gain: 0.18 }, { type: 'choir', gain: 0.16 }, { type: 'shimmer', gain: 0.12 }], events: [{ type: 'dove', gain: 0.22, at: 0.15 }, { type: 'whoosh', gain: 0.32, at: 0.56 }, { type: 'splash', gain: 0.32, at: 0.643 }, { type: 'chime', gain: 0.24, at: 0.655 }] },
});
