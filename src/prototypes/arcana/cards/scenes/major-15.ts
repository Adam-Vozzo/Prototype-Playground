/**
 * XV The Devil. She lifts the chain from her neck: it was never tight. His eyes slide to her, the torch flares, and she lets it fall.
 * Kept from Smith's card: the ram's horns, the pentagram upside down on the brow, bat's wings, the raised hand and the torch held
 * down, the fur and the claws on a black block, the ring and the loose chains; her tail of grapes, his of flame; the dark.
 * The two stand bare, as she drew them, tired and very human. Her hair has grown down over her breast; round their hips hang the leaves
 * of their own tails, vine for her, for him leaves that the fire has been at.
 */
import { poly, type Clay, type P2, type V3 } from '../../engine/clay';
import { hash, noise } from '../../engine/color';
import { bump, defineScene, ease, held, keys, onCard, wave, type Kit, type Rig } from '../../engine/kit';
import { drawnOn, facing, inkOn } from '../../models/drawn';
import { burn, flame } from '../../models/fire';
import { lock } from '../../models/beasts';
import { blend, carve, idle, look, offer, person, reach, spot, strike, type Place, type Pose } from '../../models/people';
import { batWings, beatWings } from '../../models/wings';

const LOOP = 12, DRAWINGS = 96, H = 341;
const on = (x: number, y: number, z: number): V3 => onCard(x, y, z, H);
const mix3 = (a: V3, b: V3, u: number): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
const HIDE = 0xd97a48, LINE = 0x8a3a2e, FACE = 0xe08c84, FUR = 0x3d2328, TUFT = 0x94603c, MID = 0x5f3a30, BASALT = 0x2e2632, IRON = 0xb4aab4;

// ---- he crouches on the block
const DEVIL: Place = { at: [0, 166, -58], scale: 2.8, seated: true };
const loom = (u: number): Pose => {
  const p: Pose = { body: [2 + 5 * u, 0, 0], head: [2 + 6 * u, 0, 0], handR: [0, 92, -8], handL: [0, 0, 0] };
  const arms = reach(offer(p, DEVIL, 'handR', on(-77, 262 + 5 * u, -40), { bend: [-0.3, -1, 0.1], fingers: [-0.16, 1, 0.02], palm: [0.1, 0, 1] }), DEVIL, 'handL', on(86, 146, -18), { bend: [0.9, 0.1, -0.5], grip: [-0.1, 1, 0.05] });
  return reach(reach(arms, DEVIL, 'footR', [-21, 100, -14], { bend: [-0.62, 0.42, 0.66], point: [0, 0, 0] }), DEVIL, 'footL', [21, 100, -14], { bend: [0.62, 0.42, 0.66], point: [0, 0, 0] });
};
const [SITS, LOOMS] = [loom(0), loom(1)];

// ---- the two on their chains
const EVE: Place = { at: [-58, 7, 22], rot: [0, 12, 0], scale: 1.28, sex: 'woman' }, ADAM: Place = { at: [52, 7, 22], rot: [0, -14, 0], scale: 1.31 };
const eve = (u: number): Pose => { const p: Pose = { body: [3 - 2 * u, 0, 0], head: [6 + 8 * u, 4 + 8 * u, 5], legL: [0, 0, 3], legR: [0, 0, -3] }; return reach(reach(p, EVE, 'handR', [-85, 70, 26], { bend: [-1, -0.2, -0.6] }), EVE, 'handL', mix3([-41, 71, 32], [-47, 134, 42], u), { bend: [1, -0.8, 0.1] }); };
const adam = (u: number): Pose => { const p: Pose = { body: [3, 4, 0], head: [14 - 8 * u, -20 - 18 * u, -5], legL: [0, 0, 5], legR: [0, 0, -4], handR: [0, 30, 0] }; return reach(reach(p, ADAM, 'handL', [70, 84, 26], { bend: [1, 0.1, -0.5] }), ADAM, 'handR', [21, 88, 36], { bend: [-0.6, -1, -0.2] }); };
const [EVE0, EVE1, ADAM0, ADAM1] = [eve(0), eve(1), adam(0), adam(1)];
const NECK_E = spot(EVE0, EVE, 'body', [0, 31.5, 1]), NECK_A = spot(ADAM0, ADAM, 'body', [0, 32.5, 1]), RING: V3 = [0, 50, 4];

const EVE_SKIN = 0xeeaa78, ADAM_SKIN = 0xe09a66, HAIR = 0xc2452c, INK = 0x96502f;
/** Her body from in front: height, half the breadth, how far it stands out. */
const FRONT: readonly V3[] = [[4, 7, 6.4], [9, 7.4, 8], [13, 8.4, 9.8], [19, 9.9, 10.8], [23, 10.2, 9.4], [27, 10.2, 7.4], [31, 8.6, 6], [36, 5, 5]];
const girth = (y: number): P2 => { const i = Math.min(FRONT.length - 2, Math.max(0, FRONT.findIndex((q) => q[0] > y) - 1)), [a, b] = [FRONT[i], FRONT[i + 1]], t = Math.max(0, (y - a[0]) / (b[0] - a[0])); return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; };
/** Under the hair the body itself has the colour of hair: whatever the locks leave open, nothing else can show. */
const veiled = (x: number, y: number, z: number): number => (z > -1 && y > 13 && y < 21.5 + 1.15 * Math.abs(x) && y < 28 ? 0x8a2f28 : EVE_SKIN);
/**
 * Long wavy locks over both shoulders, held close by the chain, full below it and hanging free of the waist: longest outside, short where
 * they meet: [sideways at the top, at the end, how far down, thickness, tone]. `s` −1 = behind.
 */
const TRESS: readonly (readonly number[])[] = [[8.6, 10.2, 5.4, 2, 1], [-8.6, -10, 7.4, 2, 0], [8, 8.4, 2, 2.3, 0], [-8, -8.2, 3.2, 2.3, 1], [7, 6, 5.8, 2.3, 2], [-7, -6.2, 1.6, 2.4, 0], [6, 3.6, 9.4, 2.4, 0], [-6, -3.6, 7.6, 2.3, 2], [4.8, 1.1, 12.4, 2.2, 1], [-4.8, -1.2, 11.6, 2.2, 0]];
const BEHIND: readonly (readonly number[])[] = [[7.6, 7.4, 8, 2.6, 0], [-7.6, -7, 5.6, 2.6, 0], [4, 4.6, 3.4, 3, 1], [-4, -3.6, 7, 3, 2], [0.4, 0.6, 1.6, 3.2, 0]];
/** Strokes between them. */
const PARTED: readonly (readonly number[])[] = [[7.6, 7.4, 9, 0.62, 3], [-7.4, -7.3, 6.6, 0.62, 3], [6.2, 4.6, 13.6, 0.55, 3], [-6.2, -4.7, 15.4, 0.55, 3], [4.6, 0.1, 13, 0.6, 3]];
const tresses = (c: Clay) => { for (const [s, L, proud] of [[-1, BEHIND, 0], [1, TRESS, 0], [1, PARTED, 1.35]] as const) for (const [j, [x0, x1, end, w, tone]] of L.entries()) {
  const P = Array.from({ length: 8 }, (_, i): V3 => { const v = i / 7, y = 33.6 + (end - 33.6) * v, [W, D] = girth(Math.max(15.5, y)), wave = 0.95 * Math.sin((33.6 - y) * 0.36 + (tone === 3 ? 0.8 : j * 1.7)) * Math.min(1, v * 2), q = x0 * (0.62 + 0.38 * Math.min(1, v * 3)) + (x1 - x0) * Math.min(1, v * 1.7) + wave, e = Math.min(0.97, Math.abs(q) / (W + 0.6)); return [q, y, s * ((s > 0 ? D : 6.8) * (1 - e ** 2.4) ** 0.5 + Math.min(0.7, v * 2.4 - 0.5) + proud)]; });
  c.tube(P, [w * 0.6, w * 0.6, w * 0.95, w, w, w * 0.8, w * 0.5, 0.15], [HAIR, 0xa53a2a, 0xd65a34, 0x74231f][tone], 0.72);
} };
/** What joins them to the curls on her head. */
const temples = (c: Clay) => { for (const s of [1, -1]) { c.tube([[6.2 * s, 11, -0.6], [8.2 * s, 5, 0.4], [7.4 * s, -1, 1.2], [6.6 * s, -5, 2]], [2.2, 2.6, 2.4, 1.6], HAIR); c.tube([[4 * s, 9, -7], [5.4 * s, 2, -7.4], [4.6 * s, -5, -6.6]], [3, 3.2, 2.4], s > 0 ? 0xa53a2a : HAIR); } };
/** Leaves, stalk at the top, from the right half of their outline. */
const both = (p: readonly P2[]): P2[] => [...p, ...p.slice(1, -1).reverse().map(([x, y]): P2 => [-x, y])];
const VINE = both([[0, -0.2], [2, 1.9], [5, 1.3], [4.2, -1.2], [6, -4.6], [3.5, -4.9], [2.6, -7.6], [0, -11]]), SCORCHED = both([[0, 0.8], [2.8, 0.2], [4.3, -3], [2.9, -4], [4.3, -6.8], [2.3, -7.6], [2, -9.8], [0, -13]]);
/** [degrees round, height, how far out, how far lifted, roll, size, tone]: seven hang low, six lie over them, a broad one before and behind. */
const LEAVES: readonly (readonly number[])[] = [[26, 0.4, 0.5, 9, -5, 1, 1], [80, 0.8, 0.6, 12, 7, 0.9, 0], [132, 0, 0.5, 9, -8, 1.08, 1], [180, -0.6, 0.4, 7, 3, 1.05, 2], [232, 0.4, 0.5, 11, 9, 0.94, 0], [284, 0.6, 0.6, 12, -6, 1.02, 1], [334, 0.2, 0.5, 8, 6, 1.1, 0],
  [52, 4.8, 0.5, 17, 9, 0.92, 2], [106, 5, 0.5, 19, -8, 0.98, 1], [152, 4.6, 0.5, 15, 7, 0.9, 0], [208, 5, 0.5, 16, -10, 0.96, 1], [258, 4.7, 0.5, 19, 6, 0.9, 2], [310, 5, 0.5, 16, -9, 1, 1], [3, 4.4, 1.5, 11, -4, 1.18, 0], [181, 4.4, 1.5, 11, 5, 1.2, 2]];
const EMBERS = [1, 5, 7, 8, 12, 3];
/** The girdle. A dark hull lies close under the leaves: where two of them part, that is what one sees. */
const girdle = (vine: boolean) => (c: Clay) => {
  const shape = vine ? VINE : SCORCHED, edge = poly(shape), [dark, ...tones] = vine ? [0x23402f, 0x5c9c62, 0x47824f, 0x74ae72] : [0x2c1a1c, 0x80502e, 0x613a28, 0x97653a], X = vine ? 10.6 : 10.9;
  c.plate([[-7.8, X + 0.7, 8.8], [-3, X + 0.6, 8.8], [2.4, X - 0.6, 8], [4.8, 8.8, 7]], dark, { n: 12 });
  // A dark rim, and veins that run dry.
  const veins: readonly (readonly [P2, P2])[] = vine ? [[[0, 0], [0, -9]], [[0, -1.6], [4.4, -4]]] : [[[0, 0], [0, -11]]];
  const paint = (tone: number) => (x: number, y: number): number => { if (edge(x, y) > -0.4) return dark; const a = Math.abs(x); return veins.some(([p, q]) => { const dx = q[0] - p[0], dy = q[1] - p[1], t = Math.max(0, Math.min(1, ((a - p[0]) * dx + (y - p[1]) * dy) / (dx * dx + dy * dy))); return Math.hypot(a - p[0] - dx * t, y - p[1] - dy * t) < 0.46 * (1 - 0.8 * t); }) ? dark : tone; };
  for (const [i, [deg, y, out, lift, roll, s, tone]] of LEAVES.entries()) c.at([Math.sin((deg * Math.PI) / 180) * (X + out), y, Math.cos((deg * Math.PI) / 180) * (8.2 + out)], [-lift, deg, roll], () => {
    c.prism(shape, 'z', -0.8, 0.42, paint(tones[tone]));
    // Here and there, at the sides, the fire is still in it.
    if (!vine && EMBERS.includes(i)) c.glow(3, () => c.prism(i & 1 ? [[-1.7, -9.2], [0, -13.2], [1.6, -9.8], [0.4, -8.8]] : [[2.4, -6], [4.5, -7], [2.6, -8], [1.9, -7]], 'z', -0.9, 0.6, i & 1 ? 0xff9a3c : 0xf0622c));
  }, s);
  c.tube(Array.from({ length: 15 }, (_, i): V3 => { const a = (i / 14) * 2 * Math.PI; return [Math.sin(a) * 9.6, 6 + 0.5 * Math.sin(a * 5), Math.cos(a) * 7.9]; }), 0.8, vine ? 0x6fae7c : 0x5a3626);
};
/** Legs and body end in the colour of the hull, well inside it. */
const hipped = (dark: number) => (c: Clay) => { c.tint(() => c.box(0, 0, 0, 40, 12, 40, 0, dark)); };
/** A few strokes: collar bones, breast, ribs that show; and the knees. */
const chest = (c: Clay) => { const a = facing(ADAM0, ADAM, 'body'); for (const [w, ...p] of [[0.6, 9, 17.4, 32, 16.6, 53, 21.4], [0.55, -10, 17.2, -30, 16.8, -50, 21], [0.45, 10, 27.6, 24, 27.2, 40, 28.8], [0.5, 58, 12.6, 47, 10.8, 40, 11.4], [0.4, 56, 9.6, 49, 8.4, 44, 8.8], [0.45, 1, 9, 2, 8, 1, 7.4]]) inkOn(c, 9, INK, w, [a + p[0], p[1]], [a + p[2], p[3]], [a + p[4], p[5]]); hipped(0x2c1a1c)(c); };
const knee = (side: 1 | -1) => (c: Clay) => { inkOn(c, 3.8, INK, 0.42, [-34 * side, 1.6], [-22 * side, -1.4], [4 * side, -2.4]); inkOn(c, 3.8, INK, 0.34, [30 * side, 0.4], [26 * side, -3], [30 * side, -5.4]); };

/** Oval iron links along a line that hangs from A to B; every other one stands on edge. */
const links = (k: Kit, n: string, count: number, parent?: string): void => { for (let i = 0; i < count; i++) {
  const o = { parent, group: n };
  if (i > 1) k.copy(`${n}.${i}`, `${n}.${i % 2}`, o);
  else k.clay(`${n}.${i}`, { ...o, res: 1.7, soft: 0.6, shadow: false }, (c) => { const P: P2[] = [[-3.6, 0], [-2.6, 1.9], [0, 2.3], [2.6, 1.9], [3.6, 0], [2.6, -1.9], [0, -2.3], [-2.6, -1.9]]; P.forEach((p, j) => { const q = P[(j + 1) % 8], at = ([x, y]: P2): V3 => (i ? [x, 0.2, y] : [x, y, 0]); c.limb(at(p), at(q), 0.95, 0.95, IRON); }); });
} };
const chainLine = (A: V3, B: V3, sag: number, sway: number) => (u: number): V3 => { const h = 4 * u * (1 - u); return [A[0] + (B[0] - A[0]) * u + sway * h * 0.35, A[1] + (B[1] - A[1]) * u - sag * h, A[2] + (B[2] - A[2]) * u + sway * h]; };
const hang = (r: Rig, n: string, count: number, P: (u: number) => V3): void => {
  const N = 60, pts = Array.from({ length: N + 1 }, (_, i) => P(i / N)), run = [0]; for (let i = 1; i <= N; i++) run.push(run[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]));
  let j = 1; for (let i = 0; i < count; i++) {
    const s = (run[N] * (i + 0.5)) / count; while (j < N && run[j] < s) j++;
    const a = pts[j - 1], b = pts[j], t = (s - run[j - 1]) / (run[j] - run[j - 1] || 1), d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    r.move(`${n}.${i}`, a[0] + d[0] * t, a[1] + d[1] * t, a[2] + d[2] * t); r.turn(`${n}.${i}`, 0, (-Math.atan2(d[2], d[0]) * 180) / Math.PI, (Math.atan2(d[1], Math.hypot(d[0], d[2])) * 180) / Math.PI);
  }
};
/** The same links round a neck, once and for good. */
const collar = (k: Kit, n: string, at: V3, rx: number, rz: number): void => {
  k.pivot(n, { at, group: n }); const N = 9; links(k, `${n}.l`, N, n);
  for (let i = 0; i < N; i++) { const a = ((i + 0.5) / N) * Math.PI * 2, m = k.data.nodes.find((q) => q.name === `${n}.l.${i}`)!; m.at = [Math.sin(a) * rx, -4.5 * Math.cos(a) - 1, Math.cos(a) * rz]; m.rot = [0, (a * 180) / Math.PI, Math.sin(a) * 24]; m.scale = 1; }
};
const AE: V3 = [NECK_E[0] + 5, NECK_E[1] - 7, NECK_E[2] + 13], AA: V3 = [NECK_A[0] - 5, NECK_A[1] - 7, NECK_A[2] + 13], LONG = 15;

export default defineScene({
  loop: LOOP,
  build(k) {
    k.hold(DRAWINGS);
    k.sky({ stops: [[-0.3, 0x2c1a26], [-0.02, 0x5a2426], [0.05, 0x3c1a22], [0.16, 0x21131c], [0.4, 0x150e18], [1, 0x100b14]] });
    k.light({ dir: [0.5, 0.62, 0.6], tones: 'hall', ink: 0.6, area: { r: 210, at: [0, 140, 0] }, fog: { color: 0x1c121c, near: 640, far: 1500, max: 0.92 } });
    k.world({ eye: [0, 104, 560], at: [0, 172, 0], fit: [262, 346], yaw: 38, pitch: [-6, 34] });
    k.lamp({ at: [92, 116, 26], color: 0xff8a3c, radius: 120, power: 0.5 }); k.lamp({ at: [-240, 30, -260], color: 0xff5a2c, radius: 230, power: 0.45 }); k.lamp({ at: [270, 30, -320], color: 0xff5a2c, radius: 250, power: 0.45 });

    // The floor of the cavern: cold stone, and far off the cracks glow.
    const height = (x: number, z: number): number => 6 * noise(x / 60, z / 60) * ease(Math.min(1, Math.max(0, (Math.hypot(x, z * 1.2) - 120) / 160))) + 40 * ease(Math.min(1, Math.max(0, (Math.abs(x) - 300) / 260)));
    k.land({ rect: [-900, -900, 900, 560], cell: 18, height, color: (x, z) => {
      const crack = Math.abs(noise(x / 70 + 0.6 * noise(x / 22, z / 22), z / 46) - 0.5), far = Math.min(1, Math.max(0, (Math.hypot(x, z) - 190) / 240)) * Math.min(1, Math.max(0, (60 - z) / 120));
      if (crack < 0.012 * far) return [0xffa24a, 1]; if (crack < 0.03 * far) return [0xd8442a, 1];
      return Math.abs(noise(x / 40, z / 11) - 0.5) < 0.03 ? 0x6a5566 : noise(x / 60, z / 26 + 7) > 0.56 ? 0x3c2c3a : 0x2f2230;
    } });
    // Pillars, and teeth of rock from the roof. Upwards they fade into the dark, so that nothing seems to end or hang in the air.
    const gone = (c: Clay, from: number, to: number): void => {
      const v = (x: number, y: number): number => (y - from) / (to - from) + 0.5 * (noise(x / 7, y / 24) - 0.5), L = to - from;
      c.tint(() => c.shape([-200, from - L, -200, 200, to + 400, 200], (x, y) => -v(x, y) * L, 0x2b202b));
      // Without the light the dark is the dark of the cave on every side of the rock.
      c.tint(() => c.glow(1, () => { c.shape([-200, from - L, -200, 200, to + 400, 200], (x, y) => (0.35 - v(x, y)) * L, 0x1c131d); c.shape([-200, from - L, -200, 200, to + 400, 200], (x, y) => (0.7 - v(x, y)) * L, 0x150e18); }));
    };
    const rock = (c: Clay, h: number, w: number, s: number, down = false): void => { const R: [number, number, number, number, number][] = [[0, 1, 0.85], [0.16, 0.7, 0.62], [0.42, 0.44, 0.42], [0.7, 0.24, 0.22], [1, 0.03, 0.03]].map(([v, a, b], i) => [v * h, a * w * (0.85 + 0.3 * hash(i, s)), b * w * (0.85 + 0.3 * hash(i, s, 2)), (hash(i, s, 3) - 0.5) * w * 0.3, 0]); c.plate(down ? R.map(([y, a, b, x, z]) => [h - y, a, b, x, z] as typeof R[0]).reverse() : R, (x, y) => (noise(x / 9 + s, y / 26) > 0.6 ? 0x54404f : 0x43323f), { n: 7, turn: s * 23 }); };
    for (let i = 0; i < 3; i++) { k.clay(`up${i}`, { at: [0, -900, 0], res: 0.2, soft: 0.4 }, (c) => rock(c, 120, 30, i + 1)); k.clay(`tooth${i}`, { at: [0, -900, 0], res: 0.18, soft: 0.4, shadow: false }, (c) => { rock(c, 190, 36, i + 5, true); gone(c, 70, 150); }); k.clay(`pillar${i}`, { at: [0, -900, 0], res: 0.13, soft: 0.4 }, (c) => { c.plate([[0, 62, 54], [40, 38, 34, 4], [140, 26, 24, -5], [260, 24, 22, 3], [380, 36, 32, -2], [470, 70, 60]], (x, y) => (noise(x / 9 + i, y / 30) > 0.62 ? 0x54404f : 0x3f2f3c), { n: 8, turn: 20 * i }); gone(c, 240, 390); }); }
    const set = (n: string, of: string, at: V3, s: number, turn: number) => k.copy(n, of, { at, scale: s, rot: [0, turn, 0], group: n });
    for (const [i, [x, z, s]] of [[-200, -240, 1], [205, -270, 1.05], [-330, -80, 1.1], [345, -100, 1.1], [-120, -520, 1.1], [130, -560, 1.15], [-430, -430, 1.3], [440, -460, 1.3]].entries()) set(`p${i}`, `pillar${i % 3}`, [x, -4, z], s, i * 50);
    for (const [i, [x, z, s]] of [[-150, -150, 0.5], [158, -170, 0.6], [-250, -60, 0.7], [260, -40, 0.62], [-232, 60, 0.42], [300, 70, 0.5], [-60, -420, 0.8], [70, -400, 0.6], [240, -430, 1]].entries()) set(`u${i}`, `up${i % 3}`, [x, -2, z], s, i * 70);
    for (const [i, [x, y, z, s]] of [[-160, 360, -180, 0.8], [-60, 400, -240, 0.7], [60, 385, -210, 0.62], [170, 350, -160, 0.85], [0, 430, -330, 1], [-250, 330, -90, 0.9], [270, 330, -80, 0.95], [-110, 440, -60, 0.8], [120, 450, -40, 0.8], [-20, 470, -100, 0.9]].entries()) set(`t${i}`, `tooth${i % 3}`, [x, y, z], s, i * 40);

    // The block, its ring, and the seat behind it that nobody sees at first.
    k.clay('block', { at: [0, 0, -32], group: 'block', res: 1.2, soft: 0.3 }, (c) => { c.box(0, 43, 0, 58, 88, 62, 1, (x, y, z) => (y > 84.5 ? 0x6b5a68 : z > 29 && (Math.abs(x) > 26 || Math.abs(noise(x / 9, y / 5) - 0.5) < 0.05) ? 0x6b5a68 : BASALT)); c.box(0, 3, 0, 72, 8, 76, 1, 0x4c3f4e); });
    k.clay('ring', { at: RING, group: 'ring', res: 1.7, soft: 0.5 }, (c) => { for (let i = 0; i < 12; i++) { const at = (j: number): V3 => [Math.sin((j / 6) * Math.PI) * 9.4, -5 + Math.cos((j / 6) * Math.PI) * 8.4, 1.6]; c.limb(at(i), at(i + 1), 1.8, 1.8, IRON); } c.plate([[4, 6, 3], [9, 5.4, 3], [12, 3.4, 2.6]], IRON, { n: 8 }); c.ball(0, 3, 2.4, 3.2, 0x8b7f8c); });

    // The Devil: bones and hands from the people, all the rest his own.
    person(k, 'd', SITS, { ...DEVIL, skin: HIDE, hands: { L: 'fist', R: 'open' }, legs: { shoe: 'none' } });
    for (const n of k.data.nodes) if (n.name.startsWith('d.')) { if (!/^d\.hand/.test(n.name)) n.mesh = -1; else if (n.mesh >= 0) n.scale = /R/.test(n.name) ? 1.42 : 1.3; }
    const BODY = { group: 'd', res: 2.4, soft: 0.7 };
    k.clay('d.trunk', { ...BODY, parent: 'd.body', res: 2, soft: 1 }, (c) => {
      c.plate([[-6, 11, 8.6, 0, 1], [1, 12.4, 10.4, 0, 1.6], [8, 11.8, 10.2, 0, 1.4], [15, 12.6, 8.8, 0, 0.6], [22, 14.6, 8.4], [28, 13.4, 6.8, 0, -0.8], [32, 8.6, 5.6, 0, -1.2], [36, 5.2, 5, 0, -0.6]], (x, y, z) => (z > 2 && y < 3.2 + 1.4 * Math.sin(x * 1.7) + 0.04 * x * x ? FUR : HIDE), { n: 12, turn: 15 });
      // Breast and belly in a few strokes, short hairs along the flanks.
      const ink = (w: number, ...pts: P2[]) => c.tint(() => c.mirror(() => { for (let i = 1; i < pts.length; i++) { const [p, q] = [pts[i - 1], pts[i]], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, n: P2 = [(-(q[1] - p[1]) / l) * w, ((q[0] - p[0]) / l) * w], e = (j: number) => 0.35 + 0.65 * Math.sin((Math.PI * j) / (pts.length - 1)); c.prism([[p[0] + n[0] * e(i - 1), p[1] + n[1] * e(i - 1)], [q[0] + n[0] * e(i), q[1] + n[1] * e(i)], [q[0] - n[0] * e(i), q[1] - n[1] * e(i)], [p[0] - n[0] * e(i - 1), p[1] - n[1] * e(i - 1)]], 'z', 2, 15, LINE); } }));
      ink(0.42, [10.6, 19.6], [8.8, 16.4], [4.6, 15.2], [1.2, 15.8], [0.4, 17.6]); ink(0.34, [9, 26.8], [5, 25.6], [1.6, 26.6]); ink(0.4, [9.4, 11.8], [10, 8], [8.4, 4.8], [5.6, 3.6]); ink(0.3, [2.4, 12.6], [3, 10.6], [2.6, 8.8]); ink(0.42, [0, 7.4], [0.7, 6.6], [0, 5.9]);
      for (let i = 0; i < 6; i++) ink(0.3, [12.2, 2.6 + i * 2.8], [10.4 + 0.8 * hash(i, 4), 1.6 + i * 2.8]);
    });
    for (const [q, s] of [['L', 1], ['R', -1]] as const) {
      k.clay(`d.up${q}`, { ...BODY, parent: `d.arm${q}` }, (c) => { c.plate([[-22, 3.4, 3.6], [-15, 4.6, 5], [-8, 5, 5.4], [-1, 5.8, 6], [3.4, 4.2, 4.6]], HIDE, { n: 8 }); for (const [e, z] of [[s, -0.4], [-s, 0.8]]) for (let i = 0; i < 5; i++) lock(c, [e * 4.2, -3 - i * 3.6, z], [e * 6.6, -7.2 - i * 3.6, z - 0.6], 1.15, i % 2 ? 0xa65236 : HIDE, [e * 0.7, 0], 0.6); });
      k.clay(`d.low${q}`, { ...BODY, parent: `d.fore${q}` }, (c) => { c.plate([[-21, 2.5, 3], [-13, 3.4, 3.8], [-5, 4.4, 4.7], [1.6, 3.6, 3.8]], HIDE, { n: 8 }); for (const [e, z] of [[s, -1.4], [-s, 0.4]]) for (let i = 0; i < 5; i++) lock(c, [e * 2.8, -2 - i * 3.4, z], [e * 5, -5.8 - i * 3.4, z - 0.8], 1, i % 2 ? 0xa65236 : HIDE, [e * 0.5, 0], 0.6); });
      // Goat to the knee, bird from there down.
      const shag = (c: Clay, y0: number, y1: number, r0: number, r1: number, rows: number, n: number): void => { for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const v = (j + 0.5) / rows, a = ((i + (j % 2) * 0.5) / n) * Math.PI * 2, y = y0 + (y1 - y0) * v, r = r0 + (r1 - r0) * v, l = 6 + 2.6 * hash(i, j, s + 3); lock(c, [Math.sin(a) * r, y + 1.4, Math.cos(a) * r], [Math.sin(a + 0.2) * (r + 1.7), y - l, Math.cos(a + 0.2) * (r + 1.7)], 1.7, (i * 2 + j) % 3 ? (Math.cos(a) > 0.2 && i % 2 ? TUFT : MID) : FUR, [0, 0], 0.55); } };
      k.clay(`d.thigh${q}`, { ...BODY, parent: `d.leg${q}`, res: 1.8, turn: 0.15 }, (c) => { c.plate([[-31, 5, 5.4], [-22, 7, 7.6], [-10, 8.6, 9], [3, 7.6, 8]], FUR, { n: 9 }); shag(c, -4, -26, 8, 5.6, 4, 9); });
      k.clay(`d.calf${q}`, { ...BODY, parent: `d.shin${q}`, res: 1.8, turn: 0.1 }, (c) => { c.plate([[-28, 2.2, 2.6], [-20, 2.6, 3.2], [-10, 4.2, 5, 0, -0.6], [1, 5.2, 5.6]], (x, y) => (y > -8 + 1.6 * Math.sin(x * 2) ? FUR : 0xb25a34), { n: 8 }); shag(c, 0, -9, 5, 4.4, 2, 8); });
      // Three talons over the edge of the block, one behind.
      k.clay(`claw${q}`, { at: [21 * s, 88, -14], group: 'd', res: 1.5, soft: 0.5 }, (c) => { c.limb([0, 14, 0], [0, 4, 3], 5.6, 6, 0xb25a34); for (const x of [-9, 0, 9]) { c.tube([[x * 0.3, 5, 3], [x * 0.8, 5.4, 10], [x, 1.6, 16.6]], [4.4, 3.8, 3], 0xb25a34); c.tube([[x, 2.4, 16.6], [x * 1.04, -1, 20], [x * 1.06, -7, 20.4]], [2.6, 2, 0.3], 0x2b2130); } });
    }
    // A long apron of fur, lock over lock.
    k.clay('d.apron', { ...BODY, parent: 'd.hips', res: 1.7, turn: 0.15 }, (c) => { for (let j = 6; j >= 0; j--) for (let i = 0; i < 7 - (j >> 1); i++) { const w = 10.5 - j * 0.9, m = 6 - (j >> 1), x = m ? ((i / m) * 2 - 1) * w : 0, y = 3 - j * 4.2; lock(c, [x, y, 8 + 1.2 * Math.cos(x / 6) - j * 0.2], [x * 0.86 + 1.4 * (hash(i, j) - 0.5), y - 9.5 - 2 * hash(i, j, 2), 9.2 - j * 0.35], 2.5, (i + j) % 3 === 0 ? TUFT : (i * 2 + j) % 3 ? MID : FUR, [i % 2 ? 0.9 : -0.9, 0], 0.5); } });
    batWings(k, 'w', { parent: 'd.body', at: [0, 27, -8], span: 128, fold: 0.16, group: 'w', shadow: false, colors: { skin: 0xc9bac2, back: 0x7c6a7c, bone: 0xe4d8dc } });

    // His head.
    const HEAD = { parent: 'd.skull', group: 'd.head', res: 3, soft: 0.6 };
    k.clay('d.mask', HEAD, (c) => {
      carve(c, [[5.4, 16.8], [7.4, 13.4], [6.9, 11], [8.6, 7.4], [10.2, 3.4], [10.2, 0.8], [8.4, -0.8], [4, -1.6], [-2, 0.4], [-6.4, 6], [-7, 12], [-4, 17], [1, 18.4]], [[0, 18.4], [4, 17.8], [7.4, 14.6], [7.6, 11], [5.6, 7.6], [3.2, 4.2], [2.7, 1.6], [2.3, -0.6], [0.9, -1.6], [0, -1.6]], [[0, 10.4], [1.9, 10], [2.9, 7.8], [6.6, 5], [7.6, 0], [5.8, -5], [0, -7]], FACE);
      for (const s of [1, -1]) {
        // Brows that meet in a V, a broad nose, the ears long and shaggy.
        c.tube([[0.5 * s, 11, 8.6], [3 * s, 12.3, 8.4], [6.8 * s, 15, 5.8]], [1.1, 1.25, 0.5], 0xb85a5e);
        c.limb([1.5 * s, 2.1, 9.4], [1.1 * s, 3.4, 9.5], 1.05, 0.7, FACE);
        c.tube([[6 * s, 10.4, 0], [11 * s, 12.6, 0.8], [16.6 * s, 17, -0.2]], [2.6, 3.1, 0.3], 0xc47a5a, 0.5); c.tube([[7 * s, 10.4, 1.4], [11 * s, 12.6, 2.2], [14.4 * s, 15.4, 1.4]], [1, 1.6, 0.2], 0x7e3a40, 0.5);
        for (let i = 0; i < 5; i++) lock(c, [(6.8 + i * 1.7) * s, 9.6 + i * 1.1, 0.8], [(8.6 + i * 1.9) * s, 5.6 + i * 1.5, 1.2], 1.25, i % 2 ? TUFT : MID, [0.6 * s, 0], 0.6);
        for (let i = 0; i < 3; i++) lock(c, [(6.6 - i * 0.9) * s, 8.6 - i * 2.2, 3 + i], [(7.2 - i * 1.1) * s, 4 - i * 2, 3.6 + i], 1.3, i % 2 ? 0xe8cf8c : TUFT, [0.5 * s, 0], 0.6);
      }
      c.tint(() => { const D = 0x6e2432; for (const s of [1, -1]) { c.tube([[2 * s, 2.7, 10], [1.3 * s, 1.7, 10.6], [0.7 * s, 1.9, 10.8]], [0.3, 0.5, 0.25], D); c.tube([[0, 0.4, 10.6], [1.6 * s, 0.1, 9.8], [2.6 * s, -0.9, 8]], [0.4, 0.42, 0.2], D); c.tube([[1.3 * s, 9.2, 8.6], [1.5 * s, 6, 9.6], [2.1 * s, 3.8, 9.8]], [0.22, 0.34, 0.2], 0xa84c54); c.tube([[2 * s, 7.6, 8.2], [4 * s, 7.2, 7.4], [5.6 * s, 8.4, 6.4]], [0.2, 0.34, 0.2], 0xa84c54); c.limb([0.8 * s, 12.8, 8.2], [0.5 * s, 15.2, 7.6], 0.34, 0.2, 0xa84c54); } });
    });
    for (const s of [1, -1]) k.clay(s > 0 ? 'd.eyeL' : 'd.eyeR', { ...HEAD, turn: -1 }, (c) => c.glow(1, () => c.ball(3.3 * s, 9.6, 6.9, [2, 1.6, 1.4], 0xfff6e0)));
    for (const s of [1, -1]) k.clay(s > 0 ? 'd.pupL' : 'd.pupR', { ...HEAD, turn: -1, ink: false }, (c) => { c.ball(3 * s, 9.5, 8.1, [0.95, 1, 0.55], 0x1c1016); });
    k.clay('d.beard', { ...HEAD, turn: 0.2 }, (c) => { for (let i = 0; i < 9; i++) { const u = i / 4 - 1, l = 17 - 7 * u * u + 2 * hash(i, 2), x = u * 4; c.tube([[x, 1.6 - Math.abs(u) * 0.4, 8 - 2.4 * u * u], [x * 1.25 + 0.7, -l * 0.35, 9 - 2 * u * u], [x * 0.95 - 0.7, -l * 0.7, 8.6 - u * u], [x * 0.7, -l, 8]], [1.3, 1.7, 1.4, 0.2], i % 3 === 1 ? 0xf8efd0 : i % 2 ? 0xc99a4c : 0xe9cf86, 0.7); } });
    k.clay('d.horns', { ...HEAD, group: 'd.horns', res: 2.4 }, (c) => { for (const s of [1, -1]) c.tube([[3.6 * s, 14.6, 2], [6.6 * s, 20.2, 1], [13 * s, 22.4, -0.6], [18.6 * s, 18, -1], [20 * s, 9.4, 0.4], [17.4 * s, 1.6, 2.4]], [2.7, 2.9, 2.7, 2.4, 1.8, 0.4], (x, y) => { const a = (Math.atan2(y - 11, Math.abs(x) - 12) * 180) / Math.PI; return (((a % 17) + 17) % 17) < 4.4 ? 0x7c6c7a : 0xddd2d2; }); });
    // The star upside down.
    k.clay('d.star', { ...HEAD, group: 'd.star', at: [0, 18.6, 8.4], rot: [-8, 0, 0], res: 2.6, shadow: false, ink: false, turn: -1 }, (c) => c.glow(4, () => { const p = (i: number): V3 => { const a = Math.PI + (i * 4 * Math.PI) / 5; return [Math.sin(a) * 8, Math.cos(a) * 8, 0]; }; for (let i = 0; i < 5; i++) c.limb(p(i), p(i + 1), 0.52, 0.52, 0xfffaf0); }));

    // The torch, held down in a fist with every finger drawn.
    k.data.nodes.find((n) => n.name === 'd.handL.s')!.mesh = -1;
    k.clay('d.fist', { parent: 'd.handL', group: 'd', res: 2.8, soft: 0.5 }, (c) => {
      c.plate([[-6, 1.6, 3.7, -1.6], [-2.6, 2, 3.9, -0.8], [1, 2.1, 2.7]], HIDE, { n: 8 });
      for (let i = 0; i < 4; i++) { const z = 3.4 - i * 2.2, arc = [200, 250, 300, 350, 400].map((a): V3 => [Math.cos((a * Math.PI) / 180) * 2.9, -5.8 + Math.sin((a * Math.PI) / 180) * 2.9, z]); c.tube(arc, [1.15, 1.25, 1.2, 1.1, 0.8], i % 2 ? 0xc9683c : HIDE); }
      c.tube([[-0.6, -1.6, 3.6], [2.2, -3.4, 4.6], [3, -6, 3.8]], [1.2, 1.25, 0.8], HIDE); c.tint(() => { for (let i = 0; i < 3; i++) c.box(0, -7, 2.3 - i * 2.2, 14, 6, 0.42, 0, LINE); });
    });
    const T = on(88, 94, -4);
    k.clay('stick', { parent: 'd.handL', at: [0, -5.6, 0], rot: [90, 0, 0], group: 'stick', res: 2, soft: 0.5 }, (c) => { c.plate([[-17, 0.9, 0.9], [-4, 1.4, 1.4], [16, 2.1, 2.1]], (_x, y) => (Math.floor(y / 1.6) & 1 ? 0xb99c80 : 0x8a6a56), { n: 6 }); });
    k.clay('ember', { at: T, group: 'fire', res: 1.3, shadow: false, turn: -1, ink: 'soft' }, (c) => c.glow(1, () => { c.ball(0, 2, 0, [13, 11, 9], 0xe0482a); c.ball(1, 1, 3, [9.6, 8, 8], 0xf58a34); c.ball(2, 0, 6, [5.6, 5, 6], 0xffd36a); }));
    flame(k, 'fire0', { at: [T[0] - 1, T[1] - 4, T[2] - 3], w: 30, h: 46, group: 'fire' }); flame(k, 'fire1', { at: [T[0] - 9, T[1] - 2, T[2] + 3], w: 14, h: 24, group: 'fire', like: 'fire0' }); flame(k, 'fire2', { at: [T[0] + 9, T[1] - 2, T[2] + 4], w: 14, h: 28, group: 'fire', like: 'fire0' });

    // The two: horns are growing on them.
    const bare = { neck: 'none', sleeves: 'none' } as const;
    person(drawnOn(k, { '+e.hair': temples, '+e.body.s': hipped(0x23402f), '+e.legL.s': hipped(0x23402f), '+e.legR.s': hipped(0x23402f), '+e.shinL.s': knee(1), '+e.shinR.s': knee(-1) }), 'e', EVE0, { ...EVE, skin: EVE_SKIN, face: { mood: 'sad', brow: 0x8a3a24, gaze: true }, hair: { style: 'curls', color: HAIR }, top: { ...bare, color: EVE_SKIN, paint: veiled }, hands: { L: 'open', R: 'open' }, legs: { shoe: 'bare' } });
    person(drawnOn(k, { '+m.body.s': chest, '+m.legL.s': hipped(0x2c1a1c), '+m.legR.s': hipped(0x2c1a1c), '+m.shinL.s': knee(1), '+m.shinR.s': knee(-1) }, { 'm.body.s': { res: 2.2 } }), 'm', ADAM0, { ...ADAM, skin: ADAM_SKIN, face: { mood: 'sad', brow: 0x8a3a24, gaze: true }, hair: { style: 'curls', color: HAIR }, hands: { L: 'fist', R: 'open' }, legs: { shoe: 'bare' } });
    k.clay('e.tress', { parent: 'e.body', group: 'e.hair', res: 1.9, soft: 0.4, turn: 0.2 }, tresses);
    k.clay('e.leaves', { parent: 'e.hips', group: 'e.leaves', res: 1.7, turn: 0.1 }, girdle(true)); k.clay('m.leaves', { parent: 'm.hips', group: 'm.leaves', res: 1.7, turn: 0.1 }, girdle(false));
    for (const q of ['e', 'm']) k.clay(`${q}.horns`, { parent: `${q}.skull`, group: `${q}.horns`, res: 2.2 }, (c) => { for (const s of [1, -1]) c.tube([[3.6 * s, 16.4, 2], [5.4 * s, 20.6, 1.6], [4.6 * s, 25, 3]], [1.5, 1.2, 0.2], 0xf2e2c0); });
    k.pivot('tailE', { at: [-62, 60, 12], group: 'tailE' });
    k.clay('vine', { parent: 'tailE', group: 'tailE', res: 1.5, soft: 0.6 }, (c) => { c.tube([[4, 20, 3], [0, 10, -3], [-4, -6, -1], [-8, -18, 3], [-14, -25, 4], [-22, -24, 5], [-26, -14, 5], [-26, -8, 5]], [1.8, 2.3, 2.3, 2.1, 2, 1.8, 1.7, 1.4], 0x6fae7c); for (const a of [-70, -35, 0, 35, 70]) c.tube([[-26, -9, 5], [-26 + 6 * Math.sin(a / 57), -6 + 3 * Math.cos(a / 57), 6], [-26 + 11 * Math.sin(a / 57), -7 + 6 * Math.cos(a / 57), 6]], [1.6, 2.2, 0.2], 0x57916a, 0.5); for (let i = 0; i < 14; i++) { const v = Math.floor(i / 4), n = [4, 4, 3, 3][v]; c.ball(-26 + ((i % 4) - (n - 1) / 2) * 3.6, -1.6 + v * 3.3, 6 + (i % 2) * 1.6, 2, i % 3 ? 0xb02c4c : 0x7e2044); } });
    k.pivot('tailM', { at: [58, 58, 12], group: 'tailM' });
    k.clay('cord', { parent: 'tailM', group: 'tailM', res: 1.5, soft: 0.6 }, (c) => c.tube([[-6, 22, 3], [-2, 11, -3], [3, -4, -1], [7, -15, 3], [13, -23, 5], [21, -22, 6], [24, -10, 6], [22, -2, 6]], [1.8, 2.3, 2.3, 2.1, 2, 1.8, 1.6, 1.2], 0xe08a3a));
    flame(k, 'tip', { parent: 'tailM', at: [22, -5, 7], w: 15, h: 30, group: 'tailM' });

    collar(k, 'loopE', NECK_E, 11.2, 12); collar(k, 'loopA', NECK_A, 11.4, 10.6); links(k, 'chE', LONG); links(k, 'chA', LONG);
    k.particles({ count: 46, colors: [0xffb45a, 0xf0582c], center: [20, 150, -40], box: [420, 300, 320], velocity: [3, 17, 0], sway: 8, size: 1.7, glow: 1 });
  },
  tick(r, time) {
    const t = held(time, DRAWINGS), [lift] = keys(t, [[0, 0], [0.1, 0], [0.26, 0.86], [0.34, 1], [0.54, 1], [0.58, 0.55], [0.74, 0]]), [slack] = keys(t, [[0, 0], [0.28, 0], [0.4, 1], [0.54, 1], [0.585, 0], [1, 0]]), [heed] = keys(t, [[0, 0], [0.4, 0], [0.45, 1], [0.66, 1], [0.82, 0]]), [anger] = keys(t, [[0, 0], [0.45, 0], [0.55, 1], [0.64, 0.9], [0.9, 0]]);
    idle(r, 'd', t, { calm: 1.1 }); strike(r, 'd', SITS, blend(SITS, LOOMS, anger)); r.turn('d.head', 6 * anger, -16 * heed, 0);
    const see = -0.68 * heed + (heed < 0.02 ? 0.55 * bump(t, 0.02, 0.2) : 0); for (const q of ['L', 'R']) { r.move(`d.pup${q}`, see, -0.35 * heed, -0.12 * Math.abs(see)); r.scale(`d.eye${q}`, 1); }
    r.scale('d.star', 1 + 0.05 * wave(t, 4) + 0.08 * anger);
    beatWings(r, 'w', t, { beats: 1, amp: 4 + 8 * anger });
    idle(r, 'e', t, { calm: 0.5, gaze: lift > 0.5 ? 1 : 0, blinks: [0.08, 0.6] }); strike(r, 'e', EVE0, blend(EVE0, EVE1, lift));
    idle(r, 'm', t, { calm: 0.5, phase: 0.4, gaze: slack > 0.4 ? -1 : 0, blinks: [0.3, 0.74] }); strike(r, 'm', ADAM0, blend(ADAM0, ADAM1, slack));
    // Let go, the chain drops and swings out.
    const fall = t > 0.585 ? Math.exp(-(t - 0.585) * 9) * (1 - ease(Math.max(0, (t - 0.8) / 0.2))) : 0, sway = 1.6 * wave(t, 3) + 13 * fall * Math.sin((t - 0.585) * 52);
    r.move('loopE', 2 * slack, 8 * slack, 5 * slack); r.turn('loopE', -16 * slack, 0, 8 * slack + 4 * fall * Math.sin((t - 0.585) * 60)); r.turn('loopA', 0, 0, 1.5 * wave(t, 3, 0.4));
    hang(r, 'chE', LONG, chainLine([AE[0] + 1.6 * slack, AE[1] + 10 * slack, AE[2] + 6 * slack], [RING[0] - 8.6, RING[1] - 3, RING[2] + 3], 27 - 10 * slack, sway)); hang(r, 'chA', LONG, chainLine(AA, [RING[0] + 8.6, RING[1] - 3, RING[2] + 3], 25, 1.8 * wave(t, 3, 0.3) + 0.3 * sway));
    for (const [i, s] of [1.0, 1, 1].entries()) burn(r, `fire${i}`, t, { beats: 24, phase: i * 0.37, size: s * (1 + 0.42 * anger) }); burn(r, 'tip', t, { beats: 18, phase: 0.2 }); r.scale('ember', 1 + 0.05 * wave(t, 12) + 0.16 * anger);
    r.lamp(0, 0.42 + 0.05 * wave(t, 24) + 0.05 * wave(t, 17, 0.3) + 0.3 * anger); for (const i of [1, 2]) r.lamp(i, 0.42 + 0.06 * wave(t, 5, i * 0.4));
    r.turn('tailE', 0, 0, 5 * wave(t, 2)); r.turn('tailM', 0, 0, 5 * wave(t, 2, 0.35)); look(r, 'e', lift > 0.5 ? 1 : 0);
    r.camera(4 * wave(time, 1), 3 * wave(time, 1, 0.25) + 5 * anger, 0);
  },
  audio: { root: 'C2', scale: 'phrygian', space: 0.85, layers: [{ type: 'drone', gain: 0.5, tone: 0.3 }, { type: 'fire', gain: 0.45 }, { type: 'rumble', gain: 0.3 }, { type: 'drip', gain: 0.2 }, { type: 'heartbeat', gain: 0.22 }], events: [{ type: 'chain', gain: 0.35, at: 0.3 }, { type: 'whoosh', gain: 0.6, at: 0.46 }, { type: 'chain', gain: 0.7, at: 0.585 }, { type: 'laugh', gain: 0.25, at: 0.66 }] },
});
