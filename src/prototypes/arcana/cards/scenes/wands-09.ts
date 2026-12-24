/**
 * Nine of Wands. Hurt, tired, still on watch: he has one more fight in him and knows it is coming. Kept
 * from Smith's card: the bandaged head turned one way with the eyes gone the same way, both hands on the
 * staff he leans on, red-brown tunic over pushed-up white sleeves, ochre hose and turned-down boots, the
 * bare terrace, and behind its edge eight sprouting staves like a fence, one gap where his own stood.
 */
import { facet, poly, type Clay, type P2, type V3 } from '../../engine/clay';
import { hash, noise } from '../../engine/color';
import { defineScene, held, keys, wave } from '../../engine/kit';
import { cloud } from '../../models/nature';
import { person, reach, strike, type Place, type Pose } from '../../models/people';
import { rustle, wand } from '../../models/regalia';

const LOOP = 10, DRAWINGS = 60, TILT = 5, FLOOR = 12, EDGE = -138, WOOD = 0xab5a35;
/** The point at depth z that shows at (X, Y) on the card. */
const seen = (X: number, Y: number, z: number): V3 => {
  const s = Math.sin((TILT * Math.PI) / 180), c = Math.cos((TILT * Math.PI) / 180), v = Y - 183, u = ((v * (760 - z * c)) / 760 + z * s) / (c + (v * s) / 760);
  return [(X * (760 - z * c - u * s)) / 760, 183 + u, z];
};

/** The fence: [x and height of the head, x at the terrace's edge, thickness, seed, sprigs [how high, side]]. */
const FENCE: [number, number, number, number, number, [number, number][]][] = [
  [-91, 326, -94, 5.4, 3, [[0.76, -1], [0.6, 1]]], [-73, 289, -75, 5.1, 2, [[0.86, -1], [0.74, 1]]], [-43, 302, -46, 4.8, 5, [[0.82, -1], [0.6, 1]]], [-22, 280, -26, 5, 8, [[0.76, -1], [0.6, 1]]],
  [1, 330, 1, 5.6, 7, [[0.86, -1], [0.81, 1]]], [77.5, 318, 77, 5.2, 4, [[0.72, 1]]], [88, 301, 87.5, 5.2, 9, [[0.8, 1], [0.64, 1]]], [99, 303, 100.5, 4.8, 6, [[0.7, 1], [0.56, -1]]]];

const PLACE: Place = { at: [35, FLOOR, 0], rot: [0, -6, 0], scale: 2.13 };
/** His own staff: where it stands, how far it leans sideways and back to him, and where along it his hands are. */
const STAFF = { foot: [19.5, FLOOR, 39] as V3, length: 306, lean: -6.8, back: -5.2, low: 201, high: 229 };
const along = (d: number, lean = STAFF.lean, from = STAFF.foot): V3 => { const a = (-lean * Math.PI) / 180, b = (STAFF.back * Math.PI) / 180; return [from[0] + Math.sin(a) * d, from[1] + Math.cos(a) * Math.cos(b) * d, from[2] + Math.cos(a) * Math.sin(b) * d]; };
const lean = (p: Pose, a = STAFF.lean): Pose => {
  const grip = along(1, a, [0, 0, 0]);
  p = reach(p, PLACE, 'handR', along(STAFF.low, a), { grip, bend: [-0.85, -1, 0.1] });
  return reach(p, PLACE, 'handL', along(STAFF.high, a), { grip, bend: [0.4, -1, 0.2] });
};
const STAND: Pose = { ...reach(reach({ body: [5, 4, 2], head: [1, -36, -3] }, PLACE, 'footR', [17, FLOOR + 11.6, -2]), PLACE, 'footL', [50, FLOOR + 11.6, -4]), footR: [0, -46, 0], footL: [0, 40, 0] };
const POSE = lean(STAND);

const TUNIC = 0xbd4a35, SHIRT = 0xdcd2da, HOSE = 0xd4b96c, HAIR = 0x46292c, INK = 0x35202e;

/** His eyes, open, laid over the painted ones so that they can slide: `to` = −1 to his right … 1 to his left. */
const LID: P2[] = [[0.9, 8.4], [1.6, 9.5], [3.4, 9.85], [5, 8.8], [4.1, 7.9], [3, 7.6], [1.8, 7.8]], WHITE: P2[] = [[1.5, 8.95], [3.4, 9.15], [4.3, 8.7], [3.8, 7.95], [1.8, 7.95]];
const BROWLINE = poly([[-9, 15], [4.9, 15], [6.2, 11.8], [5.5, 9.7], [5.9, 6], [-9, 6]]), PLAN = poly([[-2, 7.4], [0, 7.4], [1.9, 6.9], [3.7, 5], [5.2, 2.2], [5.7, -1], [-2, -1]]);
const eyes = (c: Clay, to: number): void => {
  const lid = poly(LID), white = poly(WHITE);
  c.shape([-5.2, 7.4, 1.4, 5.2, 10, 7.4], (x, y, z) => { const skin = Math.max(BROWLINE(z, y), PLAN(Math.abs(x), z)); return Math.max(lid(Math.abs(x), y), skin - 0.16, -skin - 0.5) * 0.9; }, (x, y) => (white(Math.abs(x), y) > 0 ? INK : Math.abs(x - Math.sign(x) * 2.65 - to * 0.55) < 0.74 ? 0x2a1822 : 0xf7ead8));
};
/** The skirt of his tunic: pleats, each a broad face to the light and a narrow one turned away. */
const PLEATS = [0, 34, 62, 95, 121, 150, 181, 214, 240, 266, 292, 318, 340, 360];
const skirt = facet((u, v) => {
  const n = PLEATS.length - 1, w = Math.min(u * n, n - 1e-6), i = Math.floor(w), p = (w - i) * 2, back = p < 1, q = back ? p : p - 1, c = PLEATS[i], g = 8 * (0.1 + 0.9 * v), a = ((back ? c + g * q : c + g + (PLEATS[i + 1] - c - g) * q) * Math.PI) / 180;
  const r = (back ? 0.5 - q : q - 0.5) * (0.4 + 3.4 * v) * (0.7 + 0.6 * hash(i, 5)), y = 4.4 - 25 * v - 1.8 * v * hash(back && q < 0.5 ? i : i + 1, 9), W = v < 1 / 3 ? 10.6 + 10.2 * v : 14 + 4.4 * (v - 1 / 3);
  // A little square across the hips, so his thighs stay inside.
  const sq = (Math.abs(Math.sin(a)) ** 2.8 + Math.abs(Math.cos(a)) ** 2.8) ** (-1 / 2.8);
  return [-Math.sin(a) * (W * sq + r), y, Math.cos(a) * (Math.max(W * 0.76, 9.8) * sq + r) - 1];
}, (PLEATS.length - 1) * 2, 3);

export default defineScene({
  loop: LOOP,
  build(k) {
    k.tilt(TILT);
    k.hold(DRAWINGS);
    k.sky({ stops: [[-0.3, 0xc4e6ea], [0, 0xabdce7], [0.2, 0x8dcce0], [0.55, 0x6bb5d5], [1, 0x4f9cc6]] });
    k.light({ dir: [-0.5, 0.64, 0.68], tones: 'day', ink: 0.55, area: { r: 230, at: [0, 130, -40] }, fog: { color: 0xb4e0e8, near: 900, far: 3000, max: 0.5 } });
    k.world({ eye: [-30, 178, 560], at: [4, 178, 0], fit: [240, 350], yaw: 40, pitch: [-12, 34] });

    // The terrace: bare, with a few long joints.
    k.land({ rect: [-760, EDGE, 760, 560], cell: 40, height: () => FLOOR, color: (x, z) => {
      const row = Math.floor((z - EDGE - 10) / 116), a = (((z - EDGE - 10) % 116) + 116) % 116, b = (((x + 118 + row * 97) % 260) + 260) % 260;
      return z > EDGE + 14 && (a < 2 || b < 2) ? 0xc4b6b8 : 0xdcd0cc;
    } });
    k.clay('edge', { res: 0.4 }, (c) => c.box(0, FLOOR - 25, EDGE - 6, 1520, 62, 14, 0, 0xe9dfd9));

    // Grass below it, and two lines of low hills: their crests are laid out on the card.
    for (const [z, Y, up, s, a, b] of [[-560, 73, 12, 120, 0xa3a64c, 0xb7b558], [-1250, 77, 22, 190, 0x7f9656, 0x90a35c]] as const) {
      const y = seen(0, Y, z)[1], half = z === -560 ? 420 : 300;
      k.land({ rect: [-2300, z - half, 2300, z + half], cell: 20, texel: 2.4, shade: 0.8, height: (x, w) => { const d = Math.abs(w - z) / half; return y - 90 * d ** 1.6 + (-z / 760 + 1) * up * (1.7 * Math.abs(2 * noise(x / s + 3.3, 1.5) - 1) ** 0.8 + 0.6 * noise(x / 70, w / 90)) * (1 - d); }, color: (x, w) => (noise(x / 170 + 4, w / 60) > 0.6 ? b : a) });
    }
    cloud(k, 'c0', { kind: 'wisp', at: [-190, 640, -900], w: 520, seed: 3 }); cloud(k, 'c1', { kind: 'wisp', at: [330, 860, -1000], w: 640, seed: 7 }); cloud(k, 'c2', { kind: 'wisp', at: [900, 420, -1100], w: 520, seed: 4 });

    for (const [i, [X, Y, foot, thick, seed, sprigs]] of FENCE.entries()) {
      const z = EDGE - 26 - 7 * (i % 2), top = seen(X, Y, z), low = seen(foot, 50, z), a = Math.atan2(top[0] - low[0], top[1] - low[1]), length = Math.hypot(top[0] - low[0], top[1] - low[1]) + 70, n = `w${i}`;
      wand(k, n, { at: [top[0] - Math.sin(a) * length, top[1] - Math.cos(a) * length, z], rot: [0, 0, (-a * 180) / Math.PI], length, thick, seed, grip: 0, leaves: 1, wood: WOOD });
      sprigs.forEach(([h, s], j) => k.copy(`${n}.leaf${j + 1}`, `${n}.leaf0`, { parent: n, at: [s * thick * 0.9, length * h, 2], rot: [6, s * 12, -50 * s], scale: 0.92 - 0.06 * j }));
    }

    person(k, 'm', POSE, {
      ...PLACE, age: 'old', skin: 0xdd9464, face: { mood: 'stern', brow: 0x3a2228 }, hair: { style: 'short', color: HAIR },
      top: { color: TUNIC, sleeves: 'rolled', sleeve: SHIRT, belt: 0x33242e, neck: 'none' },
      legs: { color: HOSE, shoe: 'cuffed', shoeColor: 0xc39f55, sole: 0xe0c983 }, hands: { L: 'fist', R: 'fist' },
    });
    for (const [n, to] of [['eyesR', -1], ['eyesL', 1]] as const) k.clay(n, { parent: 'm.skull', group: 'm', res: 4, soft: 0.5 }, (c) => eyes(c, to));
    // The bandage, slipped down on one side, with his hair standing up out of it and hanging below.
    k.clay('bandage', { parent: 'm.skull', group: 'm.band', res: 3, soft: 0.5 }, (c) => c.at([0, 13.4, -0.4], [-4, 0, 9], () => { c.plate([[-1.7, 7.5, 9], [1.5, 7.3, 8.9]], 0xf0eaee, { n: 12, turn: 15 }); c.tint(() => c.at([-2, 0.2, 8], [0, 0, -14], () => c.box(0, 0, 0, 7, 0.45, 5, 0, 0x9a8fa6))); }));
    k.clay('tufts', { parent: 'm.skull', group: 'm.hair', res: 2.6, soft: 0.5, turn: 0.2 }, (c) => {
      const lock = (x: number, y: number, z: number, ax: number, az: number, l: number, w = 1.5) => c.at([x, y, z], [ax, 0, az], () => c.plate([[-1.4, w * 1.15, w], [l * 0.45, w * 0.85, w * 0.7], [l, 0.2, 0.2]], HAIR, { n: 5 }));
      for (const [x, z, a, l] of [[-5, 0, 58, 4.4], [-3.6, 3.4, 30, 4], [-1, 4, 16, 4.8], [1.6, 3, -12, 3.6], [4, 1.6, -40, 4.6], [0.4, -2, 4, 5], [-2.8, -4, 34, 4.4], [3, -4, -26, 4.8]] as const) lock(x, 17 - Math.abs(x) * 0.26, z, -10 - z * 3, a, l, 1.8);
      for (const [x, y, z, a, l] of [[3.6, 12, 5.6, 170, 1.8], [5, 11.8, 4, 186, 3.4], [5.8, 10.6, 1.6, 194, 5], [-5.9, 10, 0.6, 166, 4.6], [-6.2, 9, -2, 158, 4.4], [6.2, 9.4, -2, 200, 5]] as const) lock(x, y, z, 0, a, l, 1.25);
    });
    // Tunic: the skirt, a yoke over each shoulder, three drawn folds; and the shirt pushed up in rolls above his elbows.
    k.clay('skirt', { parent: 'm.hips', group: 'm', res: 1.5, turn: 0.3 }, (c) => c.sheet(skirt, 1.3, (u, _v, s) => (s < 0 ? 0x6a2630 : (u * (PLEATS.length - 1)) % 1 < 0.5 ? 0x9a382f : TUNIC)));
    for (const [s, x] of [['L', 1], ['R', -1]] as const) k.clay(`cap${s}`, { parent: `m.arm${s}`, group: 'm', res: 1.8, soft: 0.5 }, (c) => {
      c.plate([[-6.4, 6.1, 6.4, x * 0.5], [-1, 5.5, 5.9], [2.6, 3.6, 4.4], [4.4, 1.4, 2.4]], TUNIC, { n: 7 });
    });
    for (const s of ['L', 'R']) k.clay(`roll${s}`, { parent: `m.arm${s}`, group: 'm', res: 1.8, soft: 0.5 }, (c) => c.plate([[-20, 4.4, 4.8], [-17, 6, 6.4], [-13.6, 4.9, 5.3], [-10.6, 5.7, 6.1], [-6, 4.6, 5]], SHIRT, { n: 7, turn: 12 }));
    // Knuckles: his fingers are closed hard.
    for (const [s, x] of [['L', 1], ['R', -1]] as const) k.clay(`knuckles${s}`, { parent: `m.hand${s}`, group: 'm', res: 4, soft: 0.5 }, (c) => { for (const z of [-1.7, 0, 1.6]) c.tube([[2.5 * x, -3.4, z], [2.95 * x, -5.2, z], [2.55 * x, -7, z]], [0.25, 0.36, 0.3], 0x8f4a38); });
    wand(k, 'staff', { at: STAFF.foot, rot: [STAFF.back, 0, STAFF.lean], length: STAFF.length, thick: 4.4, seed: 11, grip: 0, leaves: 1, wood: 0xa94b2c, pop: true });
  },
  tick(r, time) {
    const t = held(time, DRAWINGS);
    // A stave behind his shoulder creaks and leans: his eyes go to it, his grip closes and his shoulders come up; nothing; he lets his breath out against the staff.
    const [give, glance, grip, sag] = keys(t, [[0, 0, 0, 0, 0], [0.034, 0, 0, 0, 0], [0.067, 0.7, 0, 0, 0], [0.1, 1, 1, 0.2, 0], [0.134, 0.9, 1, 1, 0], [0.217, 0.9, 1, 1, 0], [0.267, 0.7, 0, 0.1, 0.8], [0.3, 0.4, 0, 0, 1], [0.384, 0, 0, 0, 0]]);
    // Then the fence on the other side: he sinks a little and keeps his eyes on it, and all of him comes round and up.
    const [turn, twist, up] = keys(t, [[0, 0, 0, 0], [0.4, 0, 0, 0], [0.434, 9, 4, -0.4], [0.467, 9, 4, -0.4], [0.5, -30, -21, 1], [0.534, -27, -19, 0.9], [0.667, -31, -21, 1], [0.8, -3, -2, -0.15], [0.867, 0, 0, 0]]);
    const breath = wave(t, 3), tilt = 3 * up + 0.9 * grip - 0.8 * sag;
    strike(r, 'm', POSE, lean({ ...STAND, body: [5 + 1.2 * breath - 7 * up - 3.5 * grip + 4 * sag, 4 + twist + 3 * glance, 2], head: [1 - 1.4 * breath - 3 * up + 5 * grip + 7 * sag, -36 + turn - twist * 0.5 + 13 * glance, -3 + 3 * up + 3 * glance] }, STAFF.lean + tilt));
    r.turn('staff', 0, 0, tilt); r.move('m.head', 0, -0.9 * grip, 0); for (const c of ['capL', 'capR']) r.move(c, 0, 0.9 * grip, 0);
    const shut = [0.225, 0.31, 0.41, 0.9].some((a) => Math.abs(t - a) < 0.01), aside = t > 0.08 && t < 0.225;
    r.show('m.blink', shut); r.show('m.face', !shut); r.show('eyesR', !shut && !aside); r.show('eyesL', !shut && aside);
    r.turn('w5', 0, 0, 3 * give);
    for (let i = 0; i < 3; i++) r.move(`c${i}`, 16 * wave(time, 1, i * 0.3), 0);
    FENCE.forEach(([, , , , , s], i) => rustle(r, `w${i}`, t, { leaves: s.length + 1, beats: 2 + (i % 3) }));
    rustle(r, 'staff', t, { leaves: 1 });
    r.camera(4 * wave(time, 1), 2 * wave(time, 1, 0.3), 0);
  },
  audio: { root: 'D3', scale: 'dorian', space: 0.35, layers: [{ type: 'wind', gain: 0.45, tone: 0.4 }, { type: 'drone', gain: 0.25, tone: 0.3 }, { type: 'cloth', gain: 0.12 }], events: [{ type: 'creak', gain: 0.26, at: 0.045 }, { type: 'sigh', gain: 0.26, at: 0.205 }, { type: 'crack', gain: 0.14, at: 0.4 }, { type: 'creak', gain: 0.3, at: 0.467 }, { type: 'crow', gain: 0.25, every: 12 }] },
});
