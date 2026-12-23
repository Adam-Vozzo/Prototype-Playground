/**
 * XVIII The Moon. The wolf howls, the dog answers him, and out of the pool climbs the thing without a name; it gets as far as the
 * foot of the path, and slips back. Kept from Smith's card: the sleeping face in a crescent in a disc with its thirty-two rays, the
 * fifteen drops that fall from it, the two towers with one window each, the path that goes between everything, over the blue hills
 * and up into the mountains, the yellow and red stones, the black reeds.
 */
import { curve, type Clay, type P2, type V3 } from '../../engine/clay';
import { hash, mix, noise } from '../../engine/color';
import { defineScene, held, keys, onCard, wave } from '../../engine/kit';
import { dog, moveDog, polar } from '../../models/beasts';
import { crayfish, moveCrayfish } from '../../models/creatures';
import { ridge, winding } from '../../models/nature';
import { kite } from '../../models/places';
import { leaf, lump, SHAPE, spot, tri } from '../../models/plants';
import { twinTower } from '../../models/towns';
import { moon, shine } from '../../models/weather';

const LOOP = 14, DRAWINGS = 112, POOL = 26, TILT = 6;
const at = (x: number, y: number, z: number): V3 => onCard(x, y, z, 341, TILT);
const smooth = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---- the ground: pool, bank, meadow, its crest; behind that everything lies lower and lower, up to the mountains
const RISE: readonly (readonly [number, number])[] = [[-1300, -30], [-980, 12], [-905, 36], [-800, 24], [-640, 30], [-565, 60], [-420, 45], [-330, 50], [-250, 80], [-210, 88], [-140, 79], [-90, 64], [-62, 57], [-48, 51], [-30, 41], [-12, POOL], [14, 4], [60, -8]];
const shore = (x: number) => 7 * Math.sin(x / 34 + 1) + 5 * Math.sin(x / 13) * smooth(30, 60, Math.abs(x + 8)) - 60 * smooth(150, 420, Math.abs(x));
const lie = (z: number) => { let i = 0; while (i < RISE.length - 2 && RISE[i + 1][0] < z) i++; const [a, b] = [RISE[i], RISE[i + 1]], t = Math.max(0, Math.min(1, (z - a[0]) / (b[0] - a[0]))); return a[1] + (b[1] - a[1]) * t; };
/** The path on the card, and where that is in the land: [x, z, half width]. It starts as a tongue of sand in the water. */
const RAMP = winding([[-12, 86, 17], [-11, 50, 17], [-8, 8, 16], [-2, -34, 14]]);
const NEAR = winding([[-12, 86, 17], [-11, 50, 17], [-8, 8, 16], [-2, -34, 14], [20, -90, 12.5], [36, -150, 11], [40, -215, 10]]);
const ROAD: readonly V3[] = [[60, -330, 9], [-6, -405, 9], [-12, -432, 8], [22, -470, 7], [28, -512, 6.5], [6, -548, 6], [4, -600, 6], [14, -800, 6], [-4, -850, 5.5], [-14, -905, 5], [-10, -960, 5]];
const ground = (x: number, z: number) => {
  // Broad swells in the hills, more of them away from the path.
  const far = smooth(-300, -420, z), base = lie(z - shore(x) * smooth(-120, -20, z)) + far * (22 + 40 * smooth(200, 900, Math.abs(x))) * smooth(20, 110, Math.abs(x)) * (noise(x / 120 + 5, z / 400) - 0.32) + 7 * smooth(-150, -210, z) * (1 - far) * Math.sin(x / 48 + 0.6) + (1 - far) * 9 * (noise(x / 90, z / 70 + 3) - 0.5) * smooth(-60, -120, z);
  const ramp = 23 + 38 * smooth(80, -34, z);
  return Math.max(base, z > -60 ? ramp - 14 * smooth(-6, 12, RAMP(x, z)) - 60 * smooth(6, 60, RAMP(x, z)) : -99);
};
const GREEN = 0xa7b45e, DEEP = 0x8ba252, BLADE = 0x5c7440, SAND = 0xf0dc7c, HILL = 0x6aa3c4, HILL2 = 0x558fb4, WOOD = 0x6d9a62;
const skin = (x: number, z: number, h: number): number => {
  if (z > -260) {
    const p = NEAR(x, z);
    if (p < 0) return p > -2 ? 0xc9a24e : hash(Math.floor(x / 5), Math.floor(z / 9)) > 0.93 && ((x % 5) + 5) % 5 < 2.6 && ((z % 9) + 9) % 9 < 4 ? 0xc9a24e : SAND;
    if (h < POOL + 5 + 2 * Math.sin(x / 5)) return 0xc2a65a;
    // Smith's short strokes, a few to a tuft.
    const cx = Math.floor(x / 17), cz = Math.floor(z / 15), u = x - cx * 17 - 3 - 7 * hash(cx, cz), v = z - cz * 15 - 2 - 5 * hash(cz, cx + 4);
    if (hash(cx, cz, 3) < 0.55 && v > 0 && v < 4.4 && u > 0 && u < 7 && u % 2.8 < 1.1) return BLADE;
    return noise(x / 95 + 2, z / 40) > 0.6 ? DEEP : GREEN;
  }
  const n = noise(x / 170 + 9, z / 60);
  return z > -462 + 26 * Math.sin(x / 40 + 2) ? (n > 0.55 ? 0x5f8f5c : WOOD) : n > 0.56 ? HILL2 : HILL;
};

/** The dew: fifteen drops, where they hang on the card. They fall in the band between the moon and the meadow. */
const DEW = [[-64, 222], [-37, 203], [-54, 189], [-31, 178], [-63, 172], [-44, 160], [-11, 194], [-5, 173], [22, 193], [22, 176], [16, 161], [45, 193], [54, 175], [64, 197], [68, 222]] as const, TOP = 232, FOOT = 138;

const DOG = { at: [-46, ground(-46, -60) - 1, -60] as V3, rot: [6, 26, 5] as V3, scale: 1.16 }, WOLF = { at: [57, ground(57, -64) - 1, -64] as V3, rot: [-4, 198, 0] as V3, scale: 1.13 };
/** Up the tongue of sand: middle of its body, and the slope. */
const CRAWL: V3 = [-11, 34.5, 42], SLOPE = 23;

export default defineScene({
  loop: LOOP,
  build(k) {
    k.tilt(TILT);
    k.hold(DRAWINGS);
    k.sky({ stops: [[-0.2, 0xb4dce8], [0.03, 0x9ed0e4], [0.2, 0x7ab9d9], [0.32, 0x4c8fc0], [0.48, 0x2f5f9c], [0.8, 0x1f3468]], stars: 0.7, starColor: 0xfdf6d4 });
    k.light({ dir: [-0.45, 0.72, 0.55], tones: [[0.26, 0.23, 0.46], [0.50, 0.47, 0.70], [0.98, 0.99, 1]], ink: 0.6, area: { r: 230, at: [0, 110, -40] }, fog: { color: 0x9ed0e4, near: 1050, far: 2700, max: 0.6 } });
    k.world({ eye: [-6, 206, 590], at: [0, 176, 0], fit: [216, 345], yaw: 38, pitch: [-14, 30] });

    k.water({ y: POOL, rect: [-1100, -160, 1100, 700], colors: [0x56a3c8, 0x79bcd6, 0x2d6189], scale: 4.5, flow: [1.4, 0.4], shine: 0.6, swell: 0.6, ripples: [[-12, 66]] });
    k.land({ rect: [-900, -262, 900, 130], cell: 6, texel: 0.8, height: ground, color: skin });
    k.land({ rect: [-2000, -1200, 2000, -240], cell: 18, texel: 2, shade: 0.6, height: ground, color: skin });
    // Over there the path is a ribbon laid on the hills, so that its edges stay clean.
    k.clay('road', { res: 0.5, ink: false, shadow: false, turn: -1 }, (c) => { const n = 72, P = (i: number, e: number): V3 => { const [x, z, w] = curve(ROAD, (i / n) * (ROAD.length - 1)), X = x + e * w * 1.15; return [X, Math.max(ground(X, z), ground(x, z)) + 1.4, z]; }; for (let i = 0; i < n; i++) kite(c, P(i, -1), P(i, 1), P(i + 1, -1), P(i + 1, 1), ROAD[0][1] - i * 9 < -560 ? 0xf2e6a4 : SAND); });
    ridge(k, 'peaks0', { at: [-20, 4, -1130], w: 760, h: 64, d: 90, peaks: 7, seed: 4, colors: [0x8fc6de, 0x5f9fc6], shade: 0.7 });
    ridge(k, 'peaks1', { at: [-820, 0, -1180], w: 900, h: 84, d: 90, peaks: 7, seed: 9, colors: [0x8fc6de, 0x5f9fc6], shade: 0.7 }); ridge(k, 'peaks2', { at: [780, 0, -1180], w: 900, h: 90, d: 90, peaks: 7, seed: 12, colors: [0x8fc6de, 0x5f9fc6], shade: 0.7 });

    // The two towers, turned to each other.
    const stone = { base: 0xc3b3b8, top: 0xe0d6d8, line: 0x8a7684, dark: 0x3a3048 };
    for (const [n, f] of [['left', -1], ['right', 1]] as const) twinTower(k, n, { at: [f * 152, 46, -585], rot: [0, f * 26, 0], h: 148, w: 58, stone, shade: 0.45 });

    moon(k, 'moon', { at: at(8, 267, -420), r: 78, kind: 'profile', ground: 0xfae080, colors: [0xfff0a6, 0xf9de72, 0xd8a94a, 0x4a3448] });
    // The drops are little flames, thin at both ends.
    const FLAME: P2[] = [[-7, 6.4], [-2.4, 5.6], [2.2, 3], [3.4, -0.8], [4, -3.4], [7, -6.4], [1.6, -5.4], [-2.4, -2.8], [-3.6, 1], [-4.2, 3.8]];
    DEW.forEach(([x], i) => { const o = { at: at(x, 0, -150 - (i % 3) * 30), rot: [0, 0, hash(i, 2) * 50 - 30] as V3, scale: 1.05, shadow: false }; if (i > 1) k.copy(`dew${i}`, `dew${i % 2}`, { ...o, group: `dew${i}` }); else k.clay(`dew${i}`, { ...o, res: 1.6, turn: -1 }, (c) => c.glow(1, () => c.prism(FLAME, 'z', -1.4, 1.4, i ? 0xffeb94 : 0xfadc62))); });

    dog(k, 'dog', { kind: 'moon', pose: 'bay', coat: 0xd2603a, mark: 0x9c3b2c, ...DOG });
    dog(k, 'wolf', { kind: 'wolf', pose: 'howl', coat: 0xe2c86e, mark: 0xb7984c, ...WOLF });
    // Smith's wolf bristles: a brush of loose locks for a tail, narrow at the root, hackles on neck and back, short strokes over them.
    const FUR = [0xe2c86e, 0xb7984c, 0xefdc94] as const, STROKE = 0x6e5638, BRUSH: V3[] = [[2, -1, 2.2], [-6, 1, 3], [-11.5, 9, 5], [-12.5, 20, 6.4], [-9, 31, 5.6], [-3, 40, 2.6]];
    /** A point of the tail's axis, which way it runs there, how thick it is. */
    const along = (u: number) => { const f = (v: number) => curve(BRUSH, Math.max(0, Math.min(1, v)) * (BRUSH.length - 1)), [x, y, r] = f(u), a = f(u - 0.02), b = f(u + 0.02); return [x, y, r, Math.atan2(b[1] - a[1], b[0] - a[0]) * 57.3] as const; };
    const mark = (c: Clay, x: number, y: number, z: number, a: number, l: number) => { const d = polar(a, l), w = polar(a + 90, 0.62); kite(c, [x - w[0], y - w[1], z], [x + w[0], y + w[1], z], [x + d[0] - w[0] * 0.3, y + d[1] - w[1] * 0.3, z], [x + d[0] + w[0] * 0.3, y + d[1] + w[1] * 0.3, z], STROKE); };
    const blow = { wave: { from: [0, 0, 0] as V3, along: [-10, 40, 0] as V3, amp: [0, 0, 5] as V3, cycles: 3, waves: 0.4 } }, tail = { parent: 'wolf.tailroot', group: 'wolf', ...blow };
    k.clay('wolf.brush', { ...tail, res: 1.2, soft: 0.5, turn: 0.2 }, (c) => { c.tube(BRUSH.map(([x, y]): V3 => [x, y, 0]), BRUSH.map((q) => q[2]), FUR[0], 0.8); });
    k.clay('wolf.locks', { ...tail, res: 1.6, turn: 0.1 }, (c) => { for (const s of [-1, 1]) for (let i = 0; i < 24; i++) {
      const u = 0.24 + 0.74 * (i / 23), side = [1, -1, 0][i % 3], [x, y, r, a] = along(u), l = 11 + 6 * hash(i, 1) - 4 * Math.abs(u - 0.5), o = polar(a + 90 * side, r * 0.5 * Math.abs(side)), e = polar(a + side * (24 + 22 * hash(i, 2)) + (side ? 0 : 30 * (hash(i, 3) - 0.5)), 1);
      leaf(c, spot([x + o[0], y + o[1], s * (r * (side ? 0.5 : 0.86) + 0.4)], [e[0], e[1], -s * 0.05], [0, 0, s]), SHAPE.leaf, l, FUR[side > 0 ? 1 : i % 4 ? 0 : 2], { wide: 0.85, fold: 0.1, droop: 0 });
    } });
    k.clay('wolf.tailmarks', { ...tail, res: 1.6, ink: false, shadow: false, turn: -1 }, (c) => { for (const s of [-1, 1]) for (let i = 0; i < 20; i++) { const u = 0.24 + 0.66 * ((i * 0.7549) % 1), [x, y, r, a] = along(u), e = (((i * 0.5698) % 1) - 0.5) * 1.7, o = polar(a + 90, e * r); mark(c, x + o[0], y + o[1], s * (r + 1.8), a + e * 30, 3.6 + 1.6 * hash(i, 8)); } });
    const back = polar(136.4, 1);
    /** Where her skin is: on the trunk from hip to shoulder 0–1 at a height over its middle, thighs and shoulders standing out; on the neck from root to head, toward the crest. */
    const trunk = (u: number, h: number): V3 => { let z = 8.4 * Math.min(1, 1.414 - h / 12.4); for (const [u0, r, w, c] of [[0, 11.4, 7.2, 5.6], [1, 9.2, 6.2, 6.2]]) { const q = Math.hypot((u - u0) * 29, h) / r; if (q < 1) z = Math.max(z, c + w * Math.min(1, 1.414 - q)); } return [20 * u + back[0] * h - 10, 21 * u + back[1] * h - 10.5, z]; };
    const neck = (u: number, h: number): V3 => { const a = polar(79, 22 * u), b = polar(169, h * (11 - 5.4 * u)); return [a[0] + b[0], a[1] + b[1], (7.4 - 2.4 * u) * Math.min(1, 1.414 - h)]; };
    k.clay('wolf.hackles', { parent: 'wolf.nape', group: 'wolf', res: 1.6, turn: 0.1 }, (c) => { for (let i = 0; i < 7; i++) { const [x, y] = neck(-0.1 + 0.14 * i, 0.8), e = polar(216 - 14 * hash(i, 2), 1); for (const s of [-1, 1]) leaf(c, spot([x, y, s * 1.2], [e[0], e[1], 0], [0, 0, s]), SHAPE.leaf, 6 + 2.4 * hash(i, 1), FUR[1], { wide: 0.9, fold: 0, droop: 0 }); } });
    k.clay('wolf.ruff', { parent: 'wolf.nape', group: 'wolf', res: 1.6, ink: false, shadow: false, turn: -1 }, (c) => { for (const s of [-1, 1]) for (let i = 0; i < 16; i++) { const u = -0.06 + 0.86 * ((i * 0.7549) % 1), h = 0.1 + 0.72 * ((i * 0.5698 + 0.2) % 1), [x, y, z] = neck(u, h); mark(c, x, y, s * (z + 0.9), 246 + 16 * hash(i, 5), 3.4 + 1.2 * hash(i, 6)); } });
    k.clay('wolf.strokes', { parent: 'wolf.body', group: 'wolf', res: 1.6, ink: false, shadow: false, turn: -1 }, (c) => { for (const s of [-1, 1]) for (let i = 0; i < 22; i++) { const u = 0.04 + 0.92 * ((i * 0.7549) % 1), h = 5 + 6 * ((i * 0.5698) % 1), [x, y, z] = trunk(u, h); mark(c, x, y, s * (z + 0.9), 222 + 14 * hash(i, 5), 3.4 + 1.2 * hash(i, 6)); } });
    crayfish(k, 'cray', { at: CRAWL, rot: [0, 94, SLOPE], scale: 0.86, colors: [0x7e2836, 0x451528] });

    // Stones at the water's edge, yellow and red, smooth as eggs.
    const egg = (name: string, list: readonly (readonly [number, number, number, number, number])[]) => k.clay(name, { res: 1, turn: 0.2 }, (c) => list.forEach(([x, z, r, up, col], i) => lump(c, [x, ground(x, z) + r * 0.45 + up, z], [r * 1.25, r * 0.78, r], (j) => (j > 2 ? mix(col, 0xfff2c0, 0.4) : col), 9, 5, i)));
    egg('stones', [[40, -10, 9, 0, 0xe6cf74], [58, -14, 10.5, 2, 0xefdc88], [53, -19, 9, 6.5, 0xe6cf74], [73, -10, 8, 0, 0xefdc88], [28, -9, 4.4, 0, 0xd8603a], [60, -3, 4.6, 0, 0xd8603a], [51, 0, 4.4, 0, 0xc9482f], [71, -20, 7.5, 3, 0xe6cf74]]);
    egg('stones2', [[-96, -12, 8, 0, 0xefdc88], [-84, -9, 5.6, 0, 0xe6cf74], [-112, -14, 9, 0, 0xe6cf74]]);
    egg('stones3', [[-210, -34, 13, 0, 0xe6cf74], [-190, -22, 8, 0, 0xd8603a], [196, -30, 12, 0, 0xefdc88], [216, -40, 9, 0, 0xe6cf74], [180, -18, 6, 0, 0xd8603a]]);

    // Reeds, black against the light: a few long blades that lean together, and shorter ones at their foot.
    const reeds = (name: string, x: number, z: number, h: number, n: number, seed: number) => k.clay(name, { at: [x, ground(x, z) - 3, z], res: 1.2, turn: 0.3, wave: { from: [0, 0, 0], along: [0, h, 0], amp: [h * 0.07, 0, 2], cycles: 4, waves: 0.3, phase: hash(seed, 1) } }, (c) => {
      const way = hash(seed, 8) < 0.5 ? -1 : 1;
      for (let i = 0; i < n; i++) {
        const u = i / Math.max(1, n - 1) - 0.5, l = h * (i % 2 ? 0.4 + 0.25 * hash(i, seed) : 0.75 + 0.3 * hash(i, seed)), w = 1.5 + l * 0.032, bend = l * (u * 0.5 + way * (0.12 + 0.3 * hash(i, seed + 3))), z0 = (hash(i, seed + 2) - 0.5) * 8, x0 = u * h * 0.34;
        const P = (v: number, e: number): V3 => [x0 + bend * v * v + e * w * (1 - v) ** 0.7, l * v * (1 - 0.12 * v * Math.abs(bend / l)), z0 - Math.abs(e) * w * 0.7 * (1 - v)];
        for (let j = 0; j < 5; j++) for (const e of [-1, 1]) if (j < 4) kite(c, P(j / 5, 0), P(j / 5, e), P((j + 1) / 5, 0), P((j + 1) / 5, e), e < 0 ? 0x35544a : 0x22383a); else tri(c, P(0.8, 0), P(0.8, e), P(1, 0), e < 0 ? 0x35544a : 0x22383a);
      }
    });
    ([[-86, -20, 36, 5, 1], [-60, -16, 17, 4, 2], [94, -20, 54, 6, 4], [84, -14, 24, 4, 5], [-32, -20, 12, 3, 7], [-150, -30, 46, 6, 8], [168, -34, 58, 6, 9], [250, -52, 50, 6, 10], [-262, -56, 56, 6, 11], [-176, -30, 24, 4, 12]] as const).forEach(([x, z, h, n, seed], i) => reeds(`reed${i}`, x, z, h, n, seed));
    // The moon lies broken on the water.
    for (let i = 0; i < 9; i++) { const z = 96 + i * 34 + i * i * 2, w = (16 + 30 * hash(i, 4)) * (1 + i * 0.12); k.clay(`glint${i}`, { at: [2 + (hash(i, 6) - 0.5) * 34, POOL + 1.6, z], res: 0.8, ink: false, shadow: false, turn: -1 }, (c) => c.glow(1, () => leaf(c, spot([-w, 0, 0], [1, 0, 0.02], [0, 1, 0]), SHAPE.slim, w * 2, i % 3 ? 0xf6df86 : 0xdce9c8, { wide: 26 / w * 0.5, fold: 0, droop: 0 }))); }
  },
  tick(r, time) {
    const t = held(time, DRAWINGS);
    // Twice in the loop: the wolf draws breath and howls, and before he is done the dog falls in.
    moveDog(r, 'wolf', t * 2 + 0.3, { kind: 'wolf', pose: 'howl' }); r.show('wolf.tail', false); moveDog(r, 'dog', t * 2 + 0.05, { kind: 'moon', pose: 'bay' });
    // It hauls itself up the sand, pull after pull, stands there, and slides back the whole way.
    const [up] = keys(t, [[0, 0.42], [0.06, 0.42], [0.12, 0.5], [0.17, 0.48], [0.24, 0.56], [0.29, 0.54], [0.36, 0.62], [0.56, 0.62], [0.585, 0.58], [0.66, 0], [0.74, 0], [0.8, 0.2], [0.86, 0.18], [0.94, 0.42]]), way = (up - 0.42) * 44, a = SLOPE / 57.3;
    moveCrayfish(r, 'cray', t, { steps: 14 }); r.move('cray', 1.4 * wave(t, 7), way * Math.sin(a), -way * Math.cos(a)); r.turn('cray', 0, 3 * wave(t, 7, 0.1), 0);
    // The moon breathes light; the dew falls from it without end.
    shine(r, 'moon', time, { rays: 16, breath: 0.06, cycles: 2 });
    DEW.forEach(([, y], i) => { const u = (((TOP - y) / (TOP - FOOT) + 2 * t) % 1 + 1) % 1, z = -150 - (i % 3) * 30, p = at(0, TOP + (FOOT - TOP) * u, z), o = at(0, 0, z); r.move(`dew${i}`, 2 * wave(t, 2, i * 0.3), p[1] - o[1], 0); r.turn(`dew${i}`, 0, 0, 12 * wave(t, 4, i * 0.37)); const s = Math.min(1, u * 9, (1 - u) * 9); r.scale(`dew${i}`, s); r.show(`dew${i}`, s > 0.3); });
    for (let i = 0; i < 9; i++) { r.move(`glint${i}`, 7 * wave(t, 2, i * 0.31), 0, 0); r.scale(`glint${i}`, 0.85 + 0.3 * wave(t, 3, i * 0.43)); }
    r.camera(4 * wave(time, 1), 2.5 * wave(time, 1, 0.3), 0);
  },
  audio: { root: 'D3', scale: 'phrygian', space: 0.75, layers: [{ type: 'night', gain: 0.5 }, { type: 'pad', gain: 0.22 }, { type: 'stream', gain: 0.12 }, { type: 'wind', gain: 0.18 }], events: [{ type: 'wolf', gain: 0.5, at: [0.235, 0.735] }, { type: 'wolf', gain: 0.3, at: [0.365, 0.865] }, { type: 'splash', gain: 0.3, at: 0.645 }, { type: 'sparkle', gain: 0.14, every: 11 }] },
});
