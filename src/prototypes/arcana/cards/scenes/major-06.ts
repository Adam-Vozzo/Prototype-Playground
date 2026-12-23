/**
 * VI The Lovers. The angel opens wings and hands over them; light comes down through the cloud, and the two reach out for each other.
 * Kept from Smith's card: the great sun with its ring of rays, the angel in violet with red wings and a head of flames and
 * leaves, rosy cloud, the tree with the serpent and its fruit behind her, the tree of twelve flames behind him, the red
 * mountain between them; he looks at her, and she looks up. (Here they are dressed.)
 */
import { facet, type Clay, type V3 } from '../../engine/clay';
import { hash, noise } from '../../engine/color';
import { bump, defineScene, ease, held, keys, onCard, saw, wave } from '../../engine/kit';
import { coil, moveSerpent, SERPENT, serpent, type SerpentOpts } from '../../models/creatures';
import { cloud, ridge, tuft, turf } from '../../models/nature';
import { kite } from '../../models/places';
import { blend, idle, person, reach, strike, type Place, type Pose } from '../../models/people';
import { burnTree, flameTree, leaf, meadow, roundTree, SHAPE, spot as facing, tri } from '../../models/plants';
import { beatWings, wings } from '../../models/wings';

const LOOP = 12, DRAWINGS = 96, H = 341;
const on = (x: number, y: number, z: number): V3 => onCard(x, y, z, H);
const mix3 = (a: V3, b: V3, u: number): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
const VIOLET = 0x84739e, LINEN = 0xf6eee2, OAT = 0xe8d3ac, RAYS = 44;

// ---- the angel, risen out of the cloud to the hips
const ANGEL: Place = { at: on(0, 172, -96), scale: 2.24, seated: true };
const BLESS = reach(reach({ body: [-3, 0, 0], head: [9, 0, 0], handL: [0, -80, 10], handR: [0, 80, -10] } as Pose, ANGEL, 'handR', on(-86, 247, -84), { bend: [-0.5, -1, -0.2] }), ANGEL, 'handL', on(91, 252, -84), { bend: [0.5, -1, -0.2] });
/** Hands thrown up and open; the elbows stay under the mantle. */
const WIDE: Pose = { ...BLESS, head: [4, 0, 0], foreL: [BLESS.foreL![0] - 4, BLESS.foreL![1], BLESS.foreL![2] + 20], foreR: [BLESS.foreR![0] - 4, BLESS.foreR![1], BLESS.foreR![2] - 20], handL: [0, -80, 24], handR: [0, 80, -24] };

// ---- the two in the garden
const GROUND = 9, EVE: Place = { at: [-55, GROUND, 4], rot: [0, 14, 0], scale: 1.39, sex: 'woman' }, ADAM: Place = { at: [66, GROUND, 4], rot: [0, -14, 0], scale: 1.44 };
const eve = (u: number): Pose => { const p: Pose = { body: [-2, 2 + 8 * u, 0], head: [-23 + 21 * u, 26 + 34 * u, 3], legL: [0, 0, 3], legR: [0, 0, -3], handL: [0, -50, 0], handR: [0, 40, 0] }; return reach(reach(p, EVE, 'handR', mix3([-93, 88, 8], [-90, 90, 6], u), { bend: [-1, -0.4, -0.6] }), EVE, 'handL', mix3([-20, 103, 18], [-3, 111, 22], u), { bend: [0.2, -1, -0.5] }); };
const adam = (u: number): Pose => { const p: Pose = { body: [0, -2 - 8 * u, 0], head: [2 + 2 * u, -34 - 26 * u, 0], legL: [0, 0, 5], legR: [0, 0, -4], handL: [0, -40, 0], handR: [0, 50, 0] }; return reach(reach(p, ADAM, 'handL', mix3([101, 89, 8], [99, 90, 6], u), { bend: [1, -0.4, -0.6] }), ADAM, 'handR', mix3([32, 93, 16], [18, 108, 22], u), { bend: [-0.2, -1, -0.5] }); };
const [EVE0, EVE1, ADAM0, ADAM1] = [eve(0), eve(1), adam(0), adam(1)];

/** They stand on the brow of a hill; behind it the land falls to a valley. */
const height = (x: number, z: number): number => {
  const back = ease(Math.max(0, Math.min(1, (-46 - z + 10 * Math.sin(x / 40)) / 110))), front = ease(Math.max(0, Math.min(1, (z - 24) / 90)));
  return GROUND - 78 * back - 12 * front + (1 - back) * (3 * Math.sin(x / 23 + 1.2) * Math.sin(z / 19) + 5 * noise(x / 40, z / 40) - 2);
};
const TREE: V3 = [-93, GROUND - 3, -44];
const SNAKE: SerpentOpts = { path: [...coil({ y0: 20, y1: 118, turns: 2.25, r: [9, 8.5], phase: 200, x: TREE[0], z: TREE[2] }), [-90, 134, -20], [-104, 146, -8], [-104, 163, -4], [-93, 170, 0], [-82, 164, 4]], r: 3, joints: 34, colors: SERPENT.green };

export default defineScene({
  loop: LOOP,
  build(k) {
    k.hold(DRAWINGS);
    k.sky({ stops: [[-0.2, 0xd6ecee], [0.03, 0xbfe2ea], [0.16, 0x93cde0], [0.5, 0x6db4d4], [1, 0x4a94c2]] });
    k.light({ dir: [-0.3, 0.72, 0.62], tones: 'day', ink: 0.6, area: { r: 230, at: [0, 150, 0] }, fog: { color: 0xc3e0ea, near: 700, far: 2400, max: 0.5 } });
    k.world({ eye: [0, 118, 560], at: [0, 172, 0], fit: [262, 346], yaw: 40, pitch: [-8, 34] });

    // The sun fills the top of heaven: a disc, a ring of air, and rays of two lengths.
    const Z = -900, F = 1 - Z / 760, R = 61 * F;
    k.pivot('sun', { at: on(0, 330, Z) });
    k.clay('disc', { parent: 'sun', group: 'sun', res: 0.1, ink: false, shadow: false }, (c) => c.glow(1, () => {
      const at = (r: number, a: number, z: number): V3 => [Math.sin(a) * r, Math.cos(a) * r, z], N = 72;
      for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2, b = ((i + 1) / N) * Math.PI * 2, m = (a + b) / 2; tri(c, at(0, 0, 6), at(R, a, 6), at(R, b, 6), 0xfdf2b0); kite(c, at(R * 1.0, a, 0), at(R * 1.0, b, 0), at(R * 1.9, a, 0), at(R * 1.9, b, 0), 0xf2cb50); tri(c, at(R * 1.9, a, 0), at(R * (1.98 + 0.1 * (i & 1)), m, 0), at(R * 1.9, b, 0), 0xf2cb50); }
    }));
    for (const j of [0, 1]) k.clay(`rays${j}`, { parent: 'sun', group: 'sun', at: [0, 0, 3 + j], res: 0.1, ink: false, shadow: false }, (c) => c.glow(1, () => {
      const len = j ? 2.2 : 2.8, col = j ? 0xf9dd78 : 0xfbe894;
      for (let i = j; i < RAYS; i += 2) { const a = (i / RAYS) * Math.PI * 2, w = (Math.PI / RAYS) * 0.62, q = (r: number, b: number): V3 => [Math.sin(b) * r, Math.cos(b) * r, 0]; kite(c, q(R * 1.1, a - w), q(R * 1.1, a + w), q(R * len, a - w), q(R * len, a + w), col); tri(c, q(R * len, a - w), q(R * (len + 0.18), a), q(R * len, a + w), col); }
    }));

    // Far below, the red mountain and its valley.
    const grass = turf([0xa6bd58, 0x86a148, 0x68863f], { size: 40 }), low = turf([0x9cc08a, 0x86ae80, 0x74a07c], { size: 90 });
    k.land({ rect: [-1200, -1000, 1200, 560], cell: 18, height, color: (x, z, h) => (h < -30 ? low(x, z, h) : noise(x / 34, z / 6 + 40) > 0.66 && z > -40 && z < 60 ? 0x8a6a42 : grass(x, z, h)) });
    const top = on(-10, 85, -430), foot = -70, tall = top[1] - foot;
    k.clay('mountain', { at: [top[0], foot, -430], group: 'mountain', res: 0.42, soft: 0.4, back: false, shadow: false }, (c) => c.plate([[0, 176, 90], [tall * 0.16, 128, 70], [tall * 0.4, 78, 46], [tall * 0.68, 40, 26], [tall * 0.9, 17, 12], [tall, 7, 6]], (x, y, z) => {
      const hatch = Math.abs(((x * 0.8 + y * 1.3 + 6 * noise(x / 20, y / 20)) / 15) % 1) < 0.16 && noise(x / 30, y / 18 + 9) > 0.44; return y > tall * (0.8 + 0.1 * Math.sin(x / 5 + z)) ? 0xec7a66 : hatch ? 0x9a3350 : 0xc64a5c;
    }, { n: 11, turn: 9 }));
    ridge(k, 'red0', { at: [-330, foot - 4, -560], w: 620, h: 92, d: 100, kind: 'fells', peaks: 4, seed: 3, colors: [0xb85a70, 0x9a4a68] }); ridge(k, 'red1', { at: [330, foot - 4, -540], w: 620, h: 84, d: 100, kind: 'fells', peaks: 4, seed: 8, colors: [0xb85a70, 0x9a4a68] });
    ridge(k, 'far', { at: [0, foot - 4, -900], w: 2400, h: 128, d: 120, peaks: 13, seed: 5, colors: [0xa78ab4, 0x8a78a8] });
    for (const [i, [x, y, z, w]] of [[-190, -44, -330, 300], [210, -50, -350, 320], [20, -56, -300, 260]].entries()) cloud(k, `mist${i}`, { at: [x, y, z], w, h: 20, kind: 'wisp', res: 0.3, seed: 5 + i, colors: [0xe6f0ee, 0xcfe0e4, 0xb8d0da] });

    // The angel: arms bare to the elbow, a great mantle over them that falls into the cloud.
    person(k, 'a', BLESS, { ...ANGEL, skin: 0xf6cf9a, face: { mood: 'sleep', brow: 0xa8602c, lips: 0xc4604c }, hair: { style: 'bun', color: 0xd8622e }, top: { color: VIOLET, sleeves: 'tight', neck: 'round', cuff: 0xf6cf9a }, hands: { L: 'open', R: 'open' }, legs: { shoe: 'none' } });
    for (const n of k.data.nodes) if (/^a\.(leg|shin|foot|hips)/.test(n.name)) n.mesh = -1;
    const FOLDS = 30, mantle = (dark: number, light: number) => (u: number, v: number, side: 1 | -1): number => (side > 0 ? 0x4c3d68 : v < 0.05 ? 0xb6a8c8 : (u * FOLDS) % 1 < 0.5 ? light : dark);
    k.clay('mantle', { parent: 'a.body', group: 'a.mantle', res: 1.1, turn: 0.3, shadow: false }, (c) => c.sheet(facet((u, v) => {
      const i = Math.round(u * FOLDS), a = (i / FOLDS) * Math.PI * 2, sx = Math.sin(a), sz = Math.cos(a), wide = 33 - 7 * v, X = Math.sign(sx) * Math.abs(sx) ** 0.8, ridge = 33.6 - 1.2 * Math.abs(X) - 6.6 * Math.abs(X) ** 2.4, deep = 2.4 + 8 * Math.sin(Math.min(1, v * 2.2) * 1.57) + 5 * v, fold = (i & 1 ? 1 : -1) * 2.1 * Math.min(1, v * 3) * (0.6 + 0.4 * Math.sin(i * 1.9));
      // The folds start at the shoulders and run together toward the hips.
      return [X * wide + fold * 0.5, ridge * (1 - v) - 9 * v - 3 * Math.max(0, sz) * Math.sin(Math.PI * v) * (1 - Math.abs(X)), sz * deep + fold + (sz < 0 ? 3 : 0)];
    }, FOLDS, 5), 1.1, mantle(0x6c5b88, VIOLET)));
    // Thrown across the breast in deep swags, each lying over the one below.
    for (const [i, [x0, y0, x1, y1, sag, z]] of [[-21, 14, 21, -8, 9, 13.6], [-21, 21, 22, 0, 9, 13], [-19, 27, 21, 8, 8, 12], [-14, 31, 19, 16, 7, 10.6]].entries()) k.clay(`swag${i}`, { parent: 'a.body', group: 'a.swag', res: 1.3, turn: 0.35, shadow: false }, (c) => c.sheet(facet((u, v) => {
      const a = u - 0.5, e = Math.max(0, 1 - 4 * a * a) ** 0.7, w = (v - 0.5) * (2 + 11 * e);
      return [x0 + (x1 - x0) * u + w * 0.42, y0 + (y1 - y0) * u - sag * (0.25 - a * a) * 2.6 + w * 0.9, z - 24 * a * a + 2.4 * e * Math.sin(Math.PI * v) - 0.5];
    }, 9, 4), 0.9, (_u, v) => (v < 0.12 ? 0x5a4a78 : v > 0.72 ? 0xb3a4c8 : i & 1 ? 0x9b8bb4 : 0x8b7ba8)));
    wings(k, 'w', { parent: 'a.body', at: [0, 27, -8], span: 226, fold: 0.42, colors: 'crimson', group: 'w', shadow: false });
    // A head of flames and leaves that sweep upward, in two sets that flicker by turns.
    for (let j = 0; j < 2; j++) k.clay(`flames${j}`, { parent: 'a.skull', group: 'a.flames', res: 2.4, soft: 0.5, turn: -0.4, shadow: false }, (c: Clay) => {
      for (let i = j; i < 13; i += 2) {
        const u = i / 6 - 1, a = u * 2.05, S = Math.sin(a), C = Math.cos(a), l = [8, 11, 9, 13, 10.5, 15, 12, 14, 10, 13.5, 9.5, 11, 7.5][i], green = i % 3 === 1, base: V3 = [S * 5.6, 10.6 + C * 6, i & 1 ? -1.4 : 1.6];
        const lean = (q: number): V3 => { const x = S * (1 - 0.25 * q), y = C * 0.9 + 0.35 + 0.5 * q, m = Math.hypot(x, y); return [x / m, y / m, i & 1 ? -0.15 : 0.12]; };
        leaf(c, facing(base, lean(0), [0, 0, 1]), SHAPE.oak, l, green ? 0x7fae6c : 0xe2502c, { wide: 1.15, fold: 0.22, line: 0.55, edge: green ? 0x3f7050 : 0x9a2a2c });
        leaf(c, facing([base[0], base[1], base[2] + 0.9], lean(0.4), [0, 0, 1]), SHAPE.leaf, l * 0.66, green ? 0xa9cc84 : 0xf58a3c, { wide: 0.95, fold: 0.1 });
        if (!green) leaf(c, facing([base[0], base[1], base[2] + 1.6], lean(0.6), [0, 0, 1]), SHAPE.leaf, l * 0.38, 0xfdd06a, { wide: 0.9, fold: 0 });
      }
    });

    // Rosy cloud, billow before billow; the angel's robe goes down into it.
    const ROSE = [0xf7f0ee, 0xdcc6d2, 0xc9788c] as const;
    cloud(k, 'c0', { at: on(-6, 150, -70), w: 150, h: 62, kind: 'heap', base: 'round', layers: 3, curls: 6, seed: 4, colors: ROSE }); cloud(k, 'c1', { at: on(-4, 122, -52), w: 96, h: 58, kind: 'heap', base: 'round', layers: 2, curls: 5, seed: 9, colors: ROSE });
    cloud(k, 'c2', { at: on(11, 103, -46), w: 36, h: 24, kind: 'heap', base: 'round', layers: 1, curls: 2, seed: 2, colors: ROSE }); cloud(k, 'c3', { at: on(-66, 160, -84), w: 80, h: 34, kind: 'heap', base: 'round', layers: 2, curls: 3, seed: 7, colors: ROSE }); cloud(k, 'c4', { at: on(62, 162, -84), w: 80, h: 34, kind: 'heap', base: 'round', layers: 2, curls: 3, seed: 12, colors: ROSE });

    // Two trees.
    roundTree(k, 'apple', { at: TREE, h: 204, w: 70, trunk: 0.66, seed: 5, fruit: [7, 0xf08a3c, 7], greens: [0x86ab4a, 0x5f8a40, 0x44693c, 0x263c30] }); serpent(k, 'snake', SNAKE);
    flameTree(k, 'fire', { at: [101, GROUND - 3, -42], rot: [0, 180, 0], h: 230, w: 72, size: 21, seed: 3, bark: 0x5a4636 });

    person(k, 'e', EVE0, { ...EVE, skin: 0xf4bf94, face: { mood: 'calm', brow: 0xb07a34, gaze: true }, hair: { style: 'long', color: 0xe8b04c }, top: { color: LINEN, sleeves: 'none', neck: 'round', belt: 0xe0b04a, trim: 0xe0b04a }, skirt: { color: LINEN, len: 56, pleats: 10, flare: 0.45, lining: 0xb7a9bf }, hands: { L: 'open', R: 'open' }, legs: { shoe: 'bare' } });
    person(k, 'm', ADAM0, { ...ADAM, skin: 0xe8a878, face: { mood: 'calm', brow: 0x8a4a2c, gaze: true }, hair: { style: 'curls', color: 0xb0592c }, top: { color: OAT, sleeves: 'none', neck: 'v', belt: 0x9a5c34 }, skirt: { color: OAT, len: 36, pleats: 10, flare: 0.35, lining: 0x9c7f6a }, hands: { L: 'open', R: 'open' }, legs: { shoe: 'bare' } });

    // The garden goes on to both sides.
    for (const [i, [x, z, s, m]] of [[-236, -30, 0.86, 1], [250, -36, 0.9, 0], [-350, -20, 1, 0], [372, -10, 0.95, 1], [-470, 60, 0.9, 1], [500, 70, 0.95, 0]].entries()) { if (m) k.again(`apple${i}`, 'apple', { at: [x, height(x, z) - 4, z], scale: s, rot: [0, 40 * i, 0] }); else roundTree(k, `tree${i}`, { at: [x, height(x, z) - 4, z], h: 176 * s, w: 92 * s, seed: 20 + i, greens: [0x9cb84e, 0x74974a, 0x527443, 0x2f4a34] }); }
    meadow(k, 'flowers', { rect: [-330, 14, 330, 210], n: 34, blades: 90, size: 9, colors: [0xf6f1e4, 0xe8584a, 0xf4cc58, 0xc98ad0], ground: height, keep: (x, z) => z > 36 || Math.abs(x) > 110 });
    for (let i = 0; i < 7; i++) { const x = -98 + i * 33 + 8 * hash(i, 1), z = -26 - 18 * hash(i, 2); tuft(k, `tuft${i}`, { at: [x, height(x, z), z], h: 15, seed: i, color: 0x7d9a44, flip: i % 2 > 0 }); }

    // Light, when it comes: three broad shafts from the cloud to the ground between them.
    for (const [i, bars] of [[[-27, 1.6], [-20, 0.7]], [[-4, 2.4], [3, 0.8]], [[17, 0.8], [24, 1.8]]].entries()) k.clay(`shaft${i}`, { at: [0, 14, -96], group: 'shaft', res: 0.5, ink: false, shadow: false }, (c) => c.glow(1, () => { for (const [x, w] of bars) kite(c, [x * 1.5 - w * 1.3, -40, 0], [x * 1.5 + w * 1.3, -40, 0], [x - w * 0.6, 130, 0], [x + w * 0.6, 130, 0], w > 1 ? 0xfdf4cc : 0xfbe6ac); }));
    k.particles({ count: 26, colors: [0xfff2b0, 0xf6b9a4], center: [2, 74, 6], box: [120, 130, 60], velocity: [0, -9, 0], sway: 6, size: 1.7, glow: 1 });
  },
  tick(r, time) {
    const t = held(time, DRAWINGS), [open] = keys(t, [[0, 0], [0.12, 0], [0.34, 1], [0.66, 1], [0.92, 0]]), [near] = keys(t, [[0, 0], [0.26, 0], [0.46, 1], [0.7, 1], [0.94, 0]]);
    idle(r, 'a', t, { calm: 0.5, mood: 'sleep' }); strike(r, 'a', BLESS, blend(BLESS, WIDE, open)); beatWings(r, 'w', t, { beats: 1, amp: 5 });
    for (let j = 0; j < 2; j++) { r.turn(`flames${j}`, 0, 0, 3.5 * wave(t, 8, j * 0.5)); r.scale(`flames${j}`, 1 + 0.05 * wave(t, 12, j * 0.5)); }
    idle(r, 'e', t, { calm: 0.7, gaze: near > 0.5 ? 0 : 1, blinks: [0.2, 0.62] }); strike(r, 'e', EVE0, blend(EVE0, EVE1, near));
    idle(r, 'm', t, { calm: 0.7, phase: 0.4, gaze: near > 0.5 ? 0 : -1, blinks: [0.36, 0.86] }); strike(r, 'm', ADAM0, blend(ADAM0, ADAM1, near));
    burnTree(r, 'fire', t); moveSerpent(r, 'snake', t, SNAKE, { slide: -16 * bump(t, 0.3, 0.98), rear: 5 * wave(t, 2) });
    r.turn('rays0', 0, 0, saw(t, 2) * (720 / RAYS)); r.turn('rays1', 0, 0, saw(t, 2) * (720 / RAYS)); r.scale('rays0', 1 + 0.05 * wave(t, 3)); r.scale('rays1', 1 - 0.06 * wave(t, 3)); r.scale('disc', 1 + 0.025 * open);
    for (let i = 0; i < 5; i++) r.move(`c${i}`, 2.5 * wave(time, 1, i * 0.23), 1.8 * wave(time, 2, i * 0.31), 0);
    for (let i = 0; i < 3; i++) { r.move(`mist${i}`, 24 * wave(time, 1, i * 0.33), 0, 0); r.show(`shaft${i}`, open > 0.35 + i * 0.2); }
    r.camera(4 * wave(time, 1), 3 * wave(time, 1, 0.25) + 4 * open, 0);
  },
  audio: { root: 'D3', scale: 'lydian', space: 0.7, layers: [{ type: 'choir', gain: 0.4 }, { type: 'birdsong', gain: 0.35 }, { type: 'breeze', gain: 0.35 }, { type: 'fire', gain: 0.16 }, { type: 'harp', gain: 0.18 }], events: [{ type: 'whoosh', gain: 0.3, at: 0.197 }, { type: 'chime', gain: 0.35, at: 0.34 }, { type: 'dove', gain: 0.4, every: 14 }] },
});
