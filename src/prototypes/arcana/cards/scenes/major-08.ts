/**
 * VIII Strength. She bends over the lion and closes his jaws with her bare hands, without effort; he gives in, shuts his eyes, leans into
 * her palm, and when she holds out her hand he licks it. Kept from Smith's card: the figure of eight over her head, the crown of leaves,
 * the white gown, the chain of roses that binds them both, the red lion with his tail between his legs, the blue mountain, the yellow sky.
 */
import { facet, type P2, type V3 } from '../../engine/clay';
import { defineScene, ease, held, keys, onCard, wave } from '../../engine/kit';
import { lion, lionHead, moveLion, type Held } from '../../models/beasts';
import { cloud, turf } from '../../models/nature';
import { carve, idle, lay, level, person, POSES, reach, spot, strike, type Place, type Pose } from '../../models/people';
import { garland, roundTree, type Deck } from '../../models/plants';

const LOOP = 12, DRAWINGS = 96, H = 341, TILT = 7;
const on = (x: number, y: number, z: number): V3 => onCard(x, y, z, H, TILT);
const FLOOR = on(0, 27, 14)[1], WHITE = 0xf8f3ec, FOLD = 0xc9bfd0, RED = 0xd8342c;
const LION = 1.74, BEAST: V3 = [39, FLOOR, 14], YAW = 186;
/** A point of the lion's own drawing (x forward, y up, z to his right) in the scene. */
const beast = ([x, y]: P2, z = 0): V3 => { const a = (YAW * Math.PI) / 180; return [BEAST[0] + LION * (x * Math.cos(a) + z * Math.sin(a)), BEAST[1] + LION * y, BEAST[2] + LION * (z * Math.cos(a) - x * Math.sin(a))]; };

const S = 2.1, HIPS = on(8, 180, -24), PLACE: Place = { at: [HIPS[0], FLOOR, HIPS[2]], rot: [0, -14, 0], scale: S, sex: 'woman' };
type Hand = 'handL' | 'handR';
/** Lay a hand on something: `palm` = the spot under it, `fingers` = the way they run, `away` = from the thing out through the back of the hand. */
const rest = (p: Pose, id: Hand, palm: V3, fingers: V3, away: V3, bend: V3): Pose => {
  const s = id === 'handL' ? 1 : -1, l = Math.hypot(...fingers), F = fingers.map((v) => v / l) as unknown as V3, d = away[0] * F[0] + away[1] * F[1] + away[2] * F[2], u = away.map((v, i) => v - F[i] * d), m = Math.hypot(...u), U = u.map((v) => v / m) as unknown as V3;
  const x: V3 = [U[0] * s, U[1] * s, U[2] * s], y: V3 = [-F[0], -F[1], -F[2]], z: V3 = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]];
  const q = reach(p, PLACE, id, [0, 1, 2].map((i) => palm[i] - F[i] * 5 * S + U[i] * 1.6 * S) as unknown as V3, { bend, point: [0, 0, 0] });
  return { ...q, [id]: level('w', q, PLACE, id === 'handL' ? 'foreL' : 'foreR', [0, 0, 0], lay(y, z)).rot };
};
/** Her hands go where his head goes. `near` = she bends closer; `give` = her right hand leaves his chin and is held out to him. */
const tend = (m: Held, near: number, give: number): Pose => {
  const p: Pose = { ...POSES.stand, body: [13 + 3 * near, 0, 30 + 2 * near], head: [6 + 2 * near, -8, 4 + 4 * near] }, at = (x: number, y: number, z: number) => beast(lionHead([x, y], m), z);
  const a = at(0, 0, 0), b = at(20, 0, 0), D: V3 = [b[0] - a[0], b[1] - a[1], 8], up: V3 = [-D[1], -D[0], 0].map((v) => -v) as unknown as V3;
  const chin = at(18, -16.5, -2), out = at(33, -7, -2), R = chin.map((v, i) => v + (out[i] - v) * give) as unknown as V3;
  return rest(rest(p, 'handL', at(14, 7.6, -2.5), D, [up[0], up[1], 18], [1, 0.1, 0.4]), 'handR', R, [0.8, -0.5, 0.35], [-0.5, -0.8, 0.35], [-0.8, -0.5, 0.5]);
};
const REST: Held = { press: 0, lean: 0, tongue: 0.85, lift: 0.5 }, POSE = tend(REST, 0, 0);
/** What he does, what she does: [time, jaws closed, leaning, tongue out, its tip up, she bends closer, hand held out]. */
const ACT = [[0, 0, 0, 0.85, 0.5, 0, 0], [0.2, 0, 0, 0.85, 0.5, 0, 0], [0.27, -0.14, 0, 0.5, 0, 0.3, 0], [0.33, 0.2, 0, 0, 0, 0.7, 0], [0.45, 1, 0.3, 0, 0, 1, 0], [0.54, 1, 1, 0, 0, 1, 0], [0.62, 1, 1, 0, 0, 0.9, 0.1], [0.67, 0.6, 0.8, 0.5, -0.8, 0.8, 1], [0.705, 0.42, 0.7, 1.1, 0.7, 0.8, 1], [0.74, 0.5, 0.8, 0.7, -0.8, 0.8, 1], [0.78, 0.42, 0.7, 1.1, 0.7, 0.7, 1], [0.82, 0.5, 0.6, 0.8, 0, 0.5, 0.8], [0.92, 0, 0, 0.85, 0.5, 0, 0], [1, 0, 0, 0.85, 0.5, 0, 0]];

/** Meadow near us, then land that sinks as it recedes, so that it stays low on the card. */
const ground = (x: number, z: number): number => {
  if (z > -40) return FLOOR;
  const u = ease(Math.min(1, (-40 - z) / 160)), hill = (cx: number, cz: number, w: number, d: number, h: number) => h * Math.exp(-(((x - cx) / w) ** 2) - ((z - cz) / d) ** 2);
  return FLOOR + (on(0, 46, z)[1] - FLOOR) * u + hill(-112, -210, 70, 60, 22) + hill(96, -230, 80, 60, 26) + hill(-330, -260, 120, 80, 34) + hill(340, -280, 130, 80, 38);
};

export default defineScene({
  loop: LOOP,
  build(k) {
    k.tilt(TILT);
    k.hold(DRAWINGS);
    k.sky({ stops: [[-0.3, 0xf9f0a0], [0, 0xf9ee8c], [0.2, 0xf7e966], [0.6, 0xf4df4a], [1, 0xeccb3c]] });
    k.light({ dir: [-0.42, 0.62, 0.68], tones: 'day', ink: 0.6, area: { r: 200, at: [0, 130, 0] }, fog: { color: 0xf7ec8c, near: 900, far: 2600, max: 0.5 } });
    k.world({ eye: [0, 150, 560], at: [0, 172, 0], fit: [230, 345], yaw: 40, pitch: [-8, 34] });

    k.land({ rect: [-1500, -1100, 1500, 460], cell: 20, height: ground, color: turf([0x6f9a4a, 0x86ab50, 0xc2b85a], { size: 64 }) });
    // The blue mountain: a few flat planes, lit from the left.
    const PEAK = 0x6cb4dc, DIM = 0x4a90c4, peak = (n: string, x: number, z: number, w: number, h: number) => { const at = on(x, 44, z); k.clay(n, { at, group: n, res: 0.25, shadow: false, back: false, ink: 'soft' }, (c) => {
      c.prism([[-w, 0], [-w * 0.62, h * 0.4], [-w * 0.3, h * 0.72], [-w * 0.1, h], [w * 0.04, h * 0.98], [w * 0.1, h * 0.5], [-w * 0.02, 0]], 'z', -20, 0, PEAK);
      c.prism([[-w * 0.06, 0], [w * 0.08, h * 0.5], [w * 0.03, h * 0.98], [w * 0.2, h * 0.74], [w * 0.5, h * 0.44], [w * 0.8, h * 0.34], [w * 1.2, 0]], 'z', -20, 1, DIM);
    }); };
    peak('mount', -86, -450, 92, 108); peak('mount2', 150, -700, 150, 74); peak('mount3', -330, -760, 210, 120); peak('mount4', 380, -760, 230, 130);
    // Round bushes and trees in the hollows.
    const GREENS = [0x7aa552, 0x55843f, 0x3c6638, 0x274a34] as const, tree = (n: string, x: number, z: number, scale: number) => { const at: V3 = [x, ground(x, z) - 9 * scale, z]; if (n === 'tree') roundTree(k, n, { at, scale, h: 46, w: 58, trunk: 0.12, seed: 3, greens: GREENS, far: true }); else k.again(n, 'tree', { at, scale, rot: [0, x * 3, 0] }); };
    tree('tree', -72, -150, 0.66); for (const [i, [x, z, q]] of [[-112, -140, 0.74], [-92, -120, 0.54], [-46, -170, 0.56], [-160, -170, 0.9], [56, -170, 0.66], [84, -150, 0.8], [118, -180, 1], [-230, -200, 1.2], [-290, -150, 1.1], [210, -180, 1.2], [300, -220, 1.4], [-420, -260, 1.5], [420, -240, 1.5]].entries()) tree(`tree${i}`, x, z, q);

    // She.
    person(k, 'w', POSE, {
      ...PLACE, skin: 0xf0be92, face: { mood: 'glad', lips: 0xd8383a, brow: 0x9a5a34 }, hair: { style: 'bun', color: 0xd88c40 },
      top: { color: WHITE, sleeves: 'tight', neck: 'round' }, legs: { color: WHITE, shoe: 'none' }, hands: { L: 'flat', R: 'open' },
    });
    // Bent this low, the nape shows between hair and shoulders.
    k.clay('nape', { parent: 'w.head', group: 'w', res: 2.4, soft: 0.8 }, (c) => c.limb([0, 0.6, -0.5], [0, 7.6, -1.6], 2.7, 3.6, 0xf0be92));
    // Her own mouth over the drawn one: level, the corners just lifted. Bent this low, a plain smile reads as a frown.
    k.clay('smile', { parent: 'w.skull', group: 'w', res: 3.4, shadow: false }, (c) => carve(c, [[6.1, 5.5], [6.3, 5.2], [6, 4.4], [6.2, 3.7], [5.4, 2.7], [5.5, 2.2], [2, 2.2], [2, 5.5]], [[0, 5.5], [3.1, 5.5], [3.1, 2.2], [0, 2.2]], [[0, 7], [1.9, 6.5], [3.6, 4.9], [3.6, 2], [0, 2]], (x, y) => {
      const a = Math.abs(x), v = y - 4.35 - 0.13 * a * a;
      return a > 2.5 ? 0xf0be92 : Math.abs(v) < 0.2 ? 0x8a2a34 : a < 2 && v > 0 && v < 0.85 - 0.36 * a ? 0xd8383a : a < 1.7 && v < 0 && v > -0.95 + 0.4 * a ? 0xe05a50 : 0xf0be92;
    }, 0.3));
    for (const s of ['L', 'R'] as const) {
      k.clay(`puff${s}`, { parent: `w.arm${s}`, group: `puff${s}`, res: 1.5, turn: 0.25 }, (c) => { c.plate([[-18, 4.2, 4.6], [-14, 6.4, 6.8], [-7, 6.4, 6.9], [0, 5.2, 5.8], [3.4, 3, 3.4]], WHITE, { n: 9 }); c.tint(() => { for (const a of [-1, 0.2, 1.3]) c.tube([[5.4 * Math.sin(a), 1, 6 * Math.cos(a)], [6.4 * Math.sin(a), -7, 6.9 * Math.cos(a)], [6 * Math.sin(a), -15, 6.4 * Math.cos(a)]], [0.4, 0.9, 0.4], FOLD); }); });
      k.clay(`cuff${s}`, { parent: `w.fore${s}`, group: `cuff${s}`, res: 1.6 }, (c) => { c.plate([[-3, 5.2, 5.6], [0.6, 6.4, 6.8], [3, 4, 4.4]], WHITE, { n: 8 }); c.plate([[-17.4, 4.6, 4.9], [-14, 3.4, 3.7]], WHITE, { n: 8 }); });
    }
    k.clay('gather', { parent: 'w.body', group: 'w', res: 1.6 }, (c) => c.tint(() => { for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.3; c.tube([[8 * Math.sin(a), 31, 8], [10 * Math.sin(a), 20 - (i % 3) * 3, 9]], [1, 0.4], FOLD); } }));
    // The gown falls straight behind the lion and trails to the left; every pleat has its line.
    k.clay('gown', { group: 'w', res: 0.5, turn: 0.2, wave: { from: HIPS, along: [0, -140, 0], amp: [2.4, 0, 1.6], cycles: 3, waves: 0.6 } }, (c) => c.sheet(facet((u, v) => {
      const a = u * 2 * Math.PI, f = 1 + 0.07 * Math.min(1, v * 2) * Math.cos(12 * a), w = 23 + 17 * v ** 0.8, top = HIPS[1] + 12 - 9 * Math.cos(a), y = top + (FLOOR + 0.6 - top) * v;
      return [HIPS[0] - 13 * (1 - v) ** 5 - Math.max(0, 0.3 - Math.cos(a)) * (18 * v ** 2 + 15 * v ** 6) + Math.cos(a) * w * f, y, HIPS[2] - 2 + Math.sin(a) * w * 0.7 * f];
    }, 48, 7), 1.3, (u, v, side) => (side < 0 ? 0x9a8cac : Math.cos(12 * u * 2 * Math.PI) < -0.62 && v > 0.04 ? 0xa99db8 : WHITE)));
    // Her crown of leaves, with sprigs that stand up out of it.
    k.pivot('crown', { parent: 'w.skull', at: [0, 16.6, -2.6], rot: [-20, 0, 0] });
    garland(k, 'leaves', Array.from({ length: 9 }, (_, i): V3 => { const a = (i / 8) * 2 * Math.PI; return [6.6 * Math.sin(a), 0, 7.6 * Math.cos(a)]; }), { parent: 'crown', group: 'crown', shadow: false, r: 1.5, leaf: 3.4, deck: [['rose', 9, 1.6, RED]], seed: 5, wind: 0, res: 2 });
    // Each sprig twice, the second a quarter turn round its own stem, so that it has leaves from every side.
    for (const [i, [a, l]] of [[-1.3, 5], [-0.4, 6.5], [0.5, 3.5], [1.5, 6], [2.8, 4], [4, 5]].entries()) {
      const at: V3 = [6 * Math.sin(a), 1, 7 * Math.cos(a)], up: V3 = [5 * Math.sin(a), l, 5 * Math.cos(a)], n = Math.hypot(...up);
      garland(k, `sprig${i}`, [[0, 0, 0], [0.4, n / 2, 0], [0, n, 0]], { parent: 'crown', at, rot: lay(up, [0, 0, 1]), group: 'crown', shadow: false, thin: true, loose: 0.7, leaf: 2.6, seed: i + 2, wind: 0, res: 2 });
      k.again(`sprig${i}b`, `sprig${i}`, { parent: 'crown', at, rot: lay(up, [1, 0, 0]) });
    }
    // Hair in waves from the parting down over the temples, gathered behind.
    k.clay('waves', { parent: 'w.skull', group: 'w.hair', res: 2.6, soft: 0.5, turn: 0.15, shadow: false }, (c) => c.mirror(() => { for (const [z, len, w, out, col] of [[6.2, 9.5, 1.3, 0, 0xe9a658], [4, 13, 1.7, 0.5, 0xd88c40], [1.2, 14, 1.8, 0.9, 0xe2994c], [-2, 13, 1.9, 0.9, 0xc77a34]] as const)
      c.tube(Array.from({ length: 9 }, (_, q): V3 => { const v = q / 8, sway = Math.sin(v * 7.5 + z) * 0.75; return [0.8 + (5.9 + out) * Math.min(1, v * 2.2) ** 0.7 + sway * 0.5, 17.6 - len * v ** 1.3, z * (1 - 0.35 * v) + sway - 2.4 * v]; }), [w * 0.8, w, w * 1.05, w * 0.9, 0.5], col); }));

    // Endless.
    k.pivot('ever', { at: on(-71, 271, 0), rot: [0, 0, 27] });
    k.clay('loop8', { parent: 'ever', group: 'loop8', res: 1.6, ink: false }, (c) => { const at = (i: number): V3 => { const a = (i / 40) * 2 * Math.PI; return [20 * Math.sin(a), 6.4 * Math.sin(2 * a), 2.4 * Math.cos(a)]; }; for (let i = 0; i < 40; i++) { const w = 1.05 + 0.75 * Math.abs(Math.sin((i / 40) * 2 * Math.PI)); c.limb(at(i), at(i + 1), w, w, 0x2b2230); } });

    lion(k, 'lion', { at: BEAST, rot: [0, YAW, 0], scale: LION, pose: 'held' });

    // The chain of roses: all the way round her, down from her hip, and into his mane.
    const back = ([[8.6, 22, -6.4], [1, 20.5, -9.2], [-6.6, 20, -7.4], [-9.6, 20.8, -1.5], [-8.6, 22.6, 5], [-5.6, 24.2, 11]] as const).map((v) => spot(POSE, PLACE, 'body', v));
    const roses = (n: number, r: number): Deck[] => [['rose', n, r, RED]];
    garland(k, 'belt', [on(-34, 190, 0), on(-22, 184, 8), on(-8, 180, 10), on(8, 186, 2), on(19, 196, -12)], { r: 4.2, leaf: 8.5, deck: roses(5, 4), seed: 4, wind: 0.3 });
    garland(k, 'belt2', back, { r: 3.4, leaf: 6.5, loose: 0.3, seed: 6, wind: 0.3 });
    garland(k, 'chain', [on(0, 208, -22), on(19, 210, -12), on(27, 196, -4), on(17, 180, 8), on(14, 162, 14), on(6, 143, 24), on(-7, 126, 36)], { r: 5, leaf: 9, deck: roses(5, 4.6), seed: 7, wind: 0.6 });

    const wisp = (n: string, x: number, y: number, z: number, w: number, seed: number) => cloud(k, n, { kind: 'wisp', at: [x, y, z], w, seed, colors: [0xfdf6c4, 0xf3e08c, 0xe0bf5c] });
    wisp('c0', -120, 470, -420, 260, 3); wisp('c1', 150, 560, -460, 300, 5); wisp('c2', 420, 400, -500, 300, 8); wisp('c3', -430, 420, -500, 320, 9);
  },
  tick(r, time) {
    const t = held(time, DRAWINGS), [press, lean, tongue, lift, near, give] = keys(t, ACT), m: Held = { press, lean, tongue, lift, breath: wave(t, 4), shut: (t > 0.44 && t < 0.69) || Math.abs(t - 0.12) < 0.012 };
    idle(r, 'w', t, { calm: 0 }); strike(r, 'w', POSE, tend({ ...m, breath: 0.6 * wave(t, 4) }, near + 0.12 * wave(t, 2), give));
    // Her eyes stay on him, lids lowered; only when he licks her hand does she look.
    const look = t > 0.7 && t < 0.83; r.show('w.blink', !look); r.show('w.face', look);
    moveLion(r, 'lion', t, { pose: 'held', held: m });
    r.turn('ever', 26 * wave(t, 1), 0, 3 * wave(t, 1, 0.25)); r.move('ever', 0, 2 * wave(t, 2), 0);
    for (let i = 0; i < 4; i++) r.move(`c${i}`, 20 * wave(time, 1, i * 0.3), 0, 0);
  },
  audio: { root: 'D4', scale: 'major', space: 0.5, layers: [{ type: 'strings', gain: 0.3 }, { type: 'breeze', gain: 0.3 }, { type: 'birdsong', gain: 0.14 }], events: [{ type: 'lion', gain: 0.5, at: 0.24 }, { type: 'sigh', gain: 0.5, at: 0.5 }, { type: 'sparkle', gain: 0.1, at: 0.72 }] },
});
