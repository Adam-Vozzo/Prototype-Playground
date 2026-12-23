/**
 * II The High Priestess. She keeps what is behind the veil. The moon in her crown brightens; the sea draws one corner of the veil aside,
 * and there, for a breath, stands the moon over its path. Her eyes go to it, and her hand draws the scroll a little further under the
 * mantle. The light runs down her gown and out into the water as a ring. Then the veil falls shut and she looks at you again.
 * Kept from Smith's card: the black pillar B and the white one J with their lotus; the veil with its leaves, palms and split
 * pomegranates; horns with the full disc between them; veil and mantle in one, the folds across the breast under the equal-armed cross;
 * TORA half hidden; the gown that spreads on the ground and turns to water; the crescent at her feet.
 */
import { curve, facet, poly, type Clay, type P2, type V3 } from '../../engine/clay';
import { hash, noise } from '../../engine/color';
import { bump, defineScene, ease, held, keys, onCard, wave } from '../../engine/kit';
import { cloth, pen } from '../../models/cloth';
import { fingers } from '../../models/hands';
import { band, inlay, leaf, oval, split, type Shape } from '../../models/inlay';
import { blend, idle, offer, person, POSES, reach, SKIN, strike, type Place, type Pose } from '../../models/people';

const LOOP = 12, DRAWINGS = 96, H = 341, TILT = 2, BACK = -46, FLOOR = 20, S = 2.2;
const at = (x: number, y: number, z: number): V3 => onCard(x, y, z, H, TILT);
const INK = 0x2b2534, BONE = 0xd6cbcb, SKY = 0x86c8e4, PALE = 0xb9e0ee, WHITE = 0xf3f7f8, DEEP = 0x3f7fae, GOLD = 0xf0d458, SAND = 0xe9cf6a;
/** How deep a point (x, y) of the card lies when it stands on level ground. */
const ground = (x: number, y: number, floor = FLOOR + 0.8): V3 => { let a = -400, b = 300; for (let i = 0; i < 26; i++) { const m = (a + b) / 2; if (at(x, y, m)[1] < floor) a = m; else b = m; } return [x, y, a]; };

// ---- the priestess
const PLACE: Place = { at: at(0, 134, -8), scale: S, seated: true, sex: 'woman' };
const sit = (draw: number): Pose => {
  let p: Pose = { ...POSES.sit, head: [2, 0, 0] };
  p = reach(p, PLACE, 'footL', [12, FLOOR + 26, 34]); p = reach(p, PLACE, 'footR', [-12, FLOOR + 26, 34]);
  p = reach(p, PLACE, 'handR', at(-24 - draw, 124, 30), { grip: [1, 0.1, 0], bend: [-0.7, -1, -0.2] });
  return offer(p, PLACE, 'handL', at(13.5 - 6 * draw, 122 + 0.8 * draw, 46), { fingers: [-0.86, -0.5, 0.05], palm: [-0.2, 0.3, -0.92], bend: [0.9, -1, -0.1] });
};
const POSE = sit(0), DRAWN = sit(1);
const on = { who: 'p', pose: POSE, place: PLACE, at }, hips = { ...on, joint: 'hips' as const }, body = { ...on, joint: 'body' as const };

// ---- Smith's pen
const BREAST = pen([
  { p: [[-13, 200], [-8, 196], [0, 193.4]] }, { p: [[4, 193.4], [10, 195.4], [14, 200]] }, { p: [[-14, 196], [-11, 190], [-6, 187]] }, { p: [[5, 189], [12, 191], [17, 198]] }, { p: [[-14, 189], [-9, 183.4], [-5, 181.4]] }, { p: [[4, 182], [11, 185], [17, 193]] },
  { p: [[-18, 190], [-17, 172], [-13, 162], [-7, 156], [0, 154.4], [6, 155]], w: 0.9 }, { p: [[-21, 182], [-20, 165], [-14, 152], [-4, 143]], w: 0.9 }, { p: [[-8, 162], [-3, 158.8], [2, 158], [10, 160], [17, 167], [20, 178]], w: 0.9 }, { p: [[-23, 170], [-21, 156], [-17, 144]] },
  { p: [[-3, 147], [2, 146.4], [9, 149], [16, 156], [22, 171]], w: 0.9 }, { p: [[-2, 141], [4, 139], [10, 140.6], [17, 147], [22.6, 158]] }, { p: [[-25, 158], [-22.6, 144]] }, { p: [[12, 138], [17, 140.4], [22, 147]] }, { p: [[7, 164], [12, 167], [16, 174]] },
  { p: [[-13, 172], [-9, 168], [-6, 165]] },
]);
const HOLLOWS = pen([
  { p: [[-12, 197], [-4, 190.6], [4, 190.8], [12, 194]], w: 1.4 }, { p: [[-12, 187], [-6, 183.6]], w: 1.4 }, { p: [[6, 185], [14, 189]], w: 1.4 }, { p: [[-16, 180], [-14, 168], [-8, 160], [0, 156.6]], w: 1.7 }, { p: [[-18, 168], [-13, 156], [-6, 148]], w: 1.6 }, { p: [[4, 156], [12, 158], [18, 166], [21, 178]], w: 1.6 },
  { p: [[0, 149.4], [8, 151.6], [15, 159]], w: 1.4 }, { p: [[2, 142], [10, 144], [19, 153], [25, 168]], w: 1.6 }, { p: [[-22, 156], [-19.6, 146]], w: 1.5 }, { p: [[-16, 141], [-6, 139], [0, 137]], w: 1.8 }, { p: [[14, 143], [22, 152], [26, 164]], w: 1.2 },
]);
const MANTLE = pen([
  { p: [[-13.4, 233], [-16.6, 219], [-19.6, 208]] }, { p: [[-20, 204], [-24, 199], [-24.6, 193], [-30, 190], [-32.4, 185], [-36, 181.6]], w: 0.9 }, { p: [[-40, 128], [-38, 118], [-34, 109], [-28, 103.4], [-20, 102]], w: 1 }, { p: [[-42.4, 118], [-40, 110], [-37, 106.4]] },
  { p: [[14, 233], [19, 219], [24, 208]] }, { p: [[20, 224], [25, 212]] }, { p: [[20, 203], [26, 200], [30, 196.6], [31, 192], [34.6, 190.4], [36, 186], [38, 184]], w: 0.9 }, { p: [[24, 196], [27, 189]] }, { p: [[31.6, 150], [33.6, 130], [34, 112]], w: 0.5 }, { p: [[44, 70], [46, 58], [50, 46]], w: 0.6 }, { p: [[45, 100], [46, 80]] },
]);
const GOWN = pen([
  { p: [[-34, 78], [-35.6, 65], [-35.6, 46], [-40, 33], [-46, 20]], w: 0.9 }, { p: [[-29, 60], [-25, 50], [-20.6, 39], [-18.6, 32]], w: 0.6 }, { p: [[-25, 74], [-20, 62], [-14, 48], [-8, 36], [-3, 28]], w: 0.8 },
  { p: [[-31, 50], [-30, 42], [-29, 36], [-33, 30], [-40, 26], [-40, 18], [-34, 13]], w: 0.8 }, { p: [[-24, 34], [-26, 29], [-34, 27], [-37, 22], [-34, 18]], w: 0.55 },
  { p: [[-20, 105], [-12, 102], [-6, 96], [0, 86], [4.6, 76]], w: 0.9 }, { p: [[7, 71], [8, 66], [12, 62.6], [17, 63.4]], w: 0.6 }, { p: [[22, 62], [20.6, 56], [15, 52], [13, 47]], w: 0.6 },
  { p: [[-10, 108], [0, 104], [8, 97], [12, 86], [18, 75]] }, { p: [[9, 100], [17, 90], [22, 80], [26, 70], [30, 58], [29, 45]] }, { p: [[13, 108], [20, 104], [26, 92], [30, 75], [32, 55], [36, 38], [41, 30], [47, 27]], w: 1 }, { p: [[30, 110], [35, 102], [38, 88], [40, 70], [42, 55], [48, 44]], w: 0.9 },
  { p: [[6, 28], [8, 34], [16, 35], [19, 42], [24, 45]], w: 0.6 }, { p: [[29, 38], [33, 32], [36, 24], [42, 22]], w: 0.9 }, { p: [[2, 109], [9, 110]] },
  // where it lies on the ground
  { p: [[-43, 47], [-47, 36], [-49, 29], [-56, 24]], w: 0.9 }, { p: [[-45, 18], [-52, 14], [-58, 8]], w: 0.8 }, { p: [[-59, 9], [-52, 11], [-46, 9.6], [-50, 6]] }, { p: [[-44, 12], [-37, 8], [-22, 6], [-12, 8.6]] }, { p: [[-30, 11], [-25, 14], [-20, 11.6], [-26, 9.6]] }, { p: [[-31, 17], [-18, 16], [-10, 12]] }, { p: [[-10, 26], [-11, 15]] }, { p: [[-5, 16], [-2, 11], [8, 7], [18, 8]] },
  { p: [[20, 18], [24, 10], [32, 7]] }, { p: [[30, 20], [36, 14], [46, 12]] }, { p: [[44, 7], [52, 10], [58, 6.6]] }, { p: [[50, 20], [56, 16], [52, 12], [60, 10]] }, { p: [[58, 24], [64, 21], [70, 19], [74, 15]], w: 0.8 }, { p: [[64, 14], [72, 11], [78, 12]] },
]);
const WHITES = ([
  [[-37.4, 91], [-34, 87], [-31, 90], [-28, 86], [-24, 89], [-20, 86], [-16, 88], [-11, 85], [-8, 88], [-5, 84], [-3, 76], [0, 62], [4, 51], [12, 47], [24, 49], [28, 42], [20, 36], [10, 33], [4, 30], [-3, 24], [-9, 21], [-10, 40], [-20, 54], [-27, 72], [-31, 55], [-33, 46], [-36, 60]],
  [[-36, 21], [-32, 27], [-22, 31], [-17, 31], [-14, 22], [-12, 14], [-28, 15.6]], [[-52, 16], [-45, 19], [-42, 12], [-28, 7], [-12, 5], [-10, 10], [-24, 12], [-34, 13], [-42, 8], [-54, 11]], [[-8, 8], [0, 9.6], [12, 6], [8, 3.4], [-4, 3]], [[14, 24], [22, 26], [30, 24], [26, 16], [18, 14]], [[60, 21], [68, 19], [64, 16], [57, 18]],
] as P2[][]).map((p) => poly(p));
const gown = (from: number) => (x: number, y: number, u: number): number => { if (u > from && GOWN(x, y)) return INK; let d = 99; for (const f of WHITES) d = Math.min(d, f(x, y)); return d < 0 ? (d > -1.6 && y < 84 ? PALE : WHITE) : SKY; };

// ---- the veil hangs from its two upper corners; its right side can roll back on three creases that run down from the corner
const TOP = 330, LOW = FLOOR + 6, WIDE = 61, sag = (x: number): number => TOP - 2 + 7 * (Math.abs(x) / WIDE) ** 2;
const CREASE = [0.27, 0.185, 0.09, 0], crease = (i: number, y: number): number => WIDE - (TOP + 5 - y) * CREASE[i];

// ---- what is woven into it, in units of the card: palms and split pomegranates, bright; behind them sprays of small leaves, hardly lighter than the plum
const PLUM = 0x4c3f5e, SPRAY = 0x6a5a7c, LINING = 0x5f5072, NIGHT = 0x2c1f38, LEAF = 0x78a85c, UNDER = 0x4d7a4a, SEED = 0xcf3b38, HOLLOW = 0x3a1420;
const PALMS: readonly P2[] = [[-38.6, 292], [36, 290], [-38.6, 229], [36, 230], [-50, 150], [51, 152]], POMES: readonly (readonly [number, number, number, number, number, number, number])[] = [
  [0, 287, 17.6, 13.4, -0.6, 285, 8.8], [-44.6, 260, 13, 13, -46, 260, 8.8], [49, 258, 13, 12.6, 49.6, 257, 8.2], [-46, 193, 11, 11.6, -44.6, 192, 7.4], [49, 193, 10.6, 12, 48.4, 192, 7.4], [-52, 113, 9, 11.6, -53, 112, 6.8], [52, 112, 8, 11, 52, 111, 6]];
const weave = (): Shape[] => {
  const L: Shape[] = [], put = (c: number, z: number, ...p: P2[][]) => { for (const q of p) L.push({ p: q, c, z }); };
  for (const [cx, cy, rx, ry, sx, sy, sr] of POMES) {
    const big = cx === 0, tall = big ? 1.36 : 1, D = big ? 4.7 : 4.4, dot = big ? 1.86 : 1.7;
    put(NIGHT, 3, oval(cx, cy, rx + 0.9, ry + 0.9, 20)); put(GOLD, 4, oval(cx, cy, rx, ry, 20)); for (const d of [-2.6, 0, 2.6]) put(GOLD, 4, [[cx + d - 1.3, cy - ry + 1], [cx + d + 1.3, cy - ry + 1], [cx + d * 1.4, cy - ry - 3]]);
    put(HOLLOW, 5, oval(sx, sy, sr, sr, 20).map(([x, y]): P2 => [x, y > sy ? sy + (y - sy) * tall : y]));
    for (let j = -4; j < 5; j++) for (let i = -4; i < 5; i++) { const x = sx + (i + (j & 1 ? 0.5 : 0)) * D, y = sy + (big ? 0.8 : 0) + j * D * 0.87, Y = y - sy; if (Math.hypot(x - sx, Y > 0 ? Y / tall : Y) > sr - dot + 0.3) continue; put(SEED, 6, oval(x, y, dot, dot, 8, 0.5)); if (big) put(0xffc2a8, 7, [[x - 1, y + 0.2], [x - 0.1, y + 0.2], [x - 0.1, y + 1.1], [x - 1, y + 1.1]]); }
  }
  for (const [cx, cy] of PALMS) {
    const on = (s: number, [x, y]: P2): P2 => [cx + s * x, cy + y], w = (t: number) => 1.9 * Math.sin(Math.PI * Math.min(1, 0.22 + 0.78 * t)) + 0.05;
    for (const s of [1, -1] as const) for (const [a, b, d] of [[[0.6, 4], [10, 14], [18.6, 3.4]], [[0.6, 0], [12, 7.6], [19, -5]], [[0.6, -4], [9.6, 0.4], [15.6, -12]]] as P2[][]) { put(LEAF, 1, ...band(on(s, a), on(s, b), on(s, d), w, 5, s)); put(UNDER, 1, ...band(on(s, a), on(s, b), on(s, d), w, 5, s === 1 ? -1 : 1)); }
    put(LEAF, 1, leaf(cx, cy + 13.4, 90, 6.4, 1.6), leaf(cx - 3, cy + 11.4, 118, 4.4, 1.2), leaf(cx + 3, cy + 11.4, 62, 4.4, 1.2));
    put(0xc7a052, 1, [[cx - 1.9, cy - 8], [cx - 1.9, cy - 27], [cx + 1.9, cy - 27], [cx + 1.9, cy - 8]]); for (let i = 0; i < 5; i++) put(NIGHT, 2, oval(cx + (i & 1 ? 0.5 : -0.5), cy - 11.4 - i * 3.5, 0.95, 0.95, 4));
    put(NIGHT, 2, leaf(cx, cy + 0.6, 90, 11.4, 3.2)); put(GOLD, 3, leaf(cx, cy + 0.6, 90, 9.6, 2.2));
  }
  // Sprays of five, four and three leaves on a bent stem, strewn wherever there is room left.
  const taken: P2[] = [], free = (x: number, y: number): boolean => Math.abs(x) < 55 && y < 317 && y > 6 && POMES.every(([a, b, rx, ry]) => Math.hypot((x - a) / (rx + 3), (y - b) / (ry + 3.4)) > 1) && PALMS.every(([a, b]) => { const X = Math.abs(x - a), Y = y - b; return !(X < 21 && Y > -14 + (X < 14 ? 4 : 0) && Y < 12 + 9 * Math.max(0, 1 - X / 7)) && !(X < 5 && Y < 0 && Y > -30); }) && taken.every(([a, b]) => Math.hypot(a - x, b - y) > 4.9);
  for (let i = 0; i < 2600; i++) {
    const n = i < 900 ? 5 : i < 1700 ? 4 : 3, X = (hash(i, 1) - 0.5) * 116, Y = hash(i, 2) * 318, a0 = 90 + (hash(i, 3) - 0.5) * 230, bow = (hash(i, 4) - 0.5) * 50, stem: P2[] = [[X, Y]], tips: [number, number, number][] = [];
    for (let j = 1; j <= n; j++) { const a = ((a0 + bow * j * 0.4) * Math.PI) / 180, [x, y] = stem[j - 1], q: P2 = [x + 3.3 * Math.cos(a), y + 3.3 * Math.sin(a)], s = j & 1 ? 1 : -1, b = j === n ? a : a + s * 0.95; stem.push(q); tips.push([q[0] + 3.5 * Math.cos(b), q[1] + 3.5 * Math.sin(b), (b * 180) / Math.PI]); }
    if (!tips.every(([x, y]) => free(x, y)) || !free(X, Y)) continue;
    for (const [x, y, b] of tips) { taken.push([x, y]); put(SPRAY, 0, leaf(x, y, b, 3.3, 1.45)); }
    for (let j = 0; j < n; j++) { const [a, b] = [stem[j], stem[j + 1]], nx = (-(b[1] - a[1]) / 3.3) * 0.32, ny = ((b[0] - a[0]) / 3.3) * 0.32; put(SPRAY, 0, [[a[0] - nx, a[1] - ny], [b[0] - nx, b[1] - ny], [b[0] + nx, b[1] + ny], [a[0] + nx, a[1] + ny]]); }
  }
  // From the card back to where the veil hangs.
  const NEAR = 760 / (760 - BACK); return L.map((l) => ({ ...l, p: l.p.map(([x, y]): P2 => [x / NEAR, 170.5 + (y - 170.5) / NEAR]) }));
};
/** What lies between two creases (0 = left of them all). */
const piece = (L: readonly Shape[], i: number): Shape[] => L.map((l) => { let p = split(l.p, (x, y) => crease(i, y) - x + 0.3); if (i) p = split(p, (x, y) => x - crease(i - 1, y)); else p = split(p, (x) => x + WIDE); return { ...l, p }; }).filter((l) => l.p.length > 2);

// ---- the brook her gown becomes: over the terrace, down to the right, over the edge and into the sea
const COURSE: readonly (readonly [number, number, number])[] = [[-30, 62, 2], [-6, 62, 9], [20, 62, 16], [50, 63, 25], [80, 60, 32], [130, 76, 30], [200, 96, 27], [270, 112, 30], [340, 122, 31]];
const run = (z: number): P2 => { let i = 0; while (i < COURSE.length - 2 && z > COURSE[i + 1][0]) i++; const [a, b] = [COURSE[i], COURSE[i + 1]], u = Math.max(0, Math.min(1, (z - a[0]) / (b[0] - a[0]))), s = u * u * (3 - 2 * u); return [a[1] + (b[1] - a[1]) * s, a[2] + (b[2] - a[2]) * s]; };
/** Less than 0 in the brook. */
const bank = (x: number, z: number): number => { if (z < -30 || x < 10 || x > 190) return 60; const [c, w] = run(z); return Math.abs(x - c) - w + 9 * (noise(x / 30, z / 44) - 0.5); };
const BROOK = FLOOR - 1.2;
/** Where her gown ends in the water, and how the rings run out from there: u along the hem, d outward. */
const RIM: readonly V3[] = [[18, 0, 84], [34, 0, 82], [50, 0, 70], [62, 0, 48], [68, 0, 22], [66, 0, -12]];
const out = (u: number, d: number): P2 => { const p = curve(RIM, u * 5), a = curve(RIM, Math.max(0, u * 5 - 0.2)), b = curve(RIM, Math.min(5, u * 5 + 0.2)), l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, w = d * (1 + 0.1 * Math.sin(u * 9 + d * 0.06)); return [p[0] - ((b[2] - a[2]) / l) * w + d * 0.12, p[2] + ((b[0] - a[0]) / l) * w + d * 0.1]; };
const RINGS = 6, PULSE = 7;

/** A letter from straight strokes on a 2 × 3 grid, `h` high. */
const stroke = (c: Clay, x: number, y: number, z: number, h: number, w: number, color: number, lines: readonly (readonly [number, number, number, number])[]) => { const u = h / 3; for (const [a, b, d, e] of lines) c.limb([x + a * u, y + b * u, z], [x + d * u, y + e * u, z], w, w, color); };
const T = [[0, 3, 2, 3], [1, 0, 1, 3]] as const, O = [[0.4, 0, 1.6, 0], [0.4, 3, 1.6, 3], [0, 0.5, 0, 2.5], [2, 0.5, 2, 2.5]] as const, R = [[0, 0, 0, 3], [0, 3, 1.5, 3], [1.9, 2.6, 1.9, 1.9], [0, 1.5, 1.6, 1.5], [1, 1.5, 2, 0]] as const, A = [[0, 0, 1, 3], [1, 3, 2, 0], [0.4, 1, 1.6, 1]] as const;

/** Lotus pillar: drum base, shaft, a ring of petals, then the bell opening upward. */
const LOTUS = ([[13.6, 38], [6.6, 21]] as const).map(([w, h]) => poly([[-w, -2], [-w * 0.94, h * 0.34], [0, h], [w * 0.94, h * 0.34], [w, -2]]));
const pillar = (c: Clay, stone: number): void => {
  c.plate([[FLOOR, 29, 29], [FLOOR + 14, 29, 29], [FLOOR + 18, 25, 25], [FLOOR + 25, 25, 25], [FLOOR + 28, 21, 21]], stone, { n: 16, r: 0.5 });
  c.plate([[FLOOR + 24, 19.5, 19.5], [272, 18, 18]], stone, { n: 16 });
  c.plate([[268, 20, 20], [276, 22, 22], [300, 24.4, 24.4], [324, 35, 35], [344, 50, 50], [350, 54, 54], [354, 54, 54]], stone, { n: 16 });
};
const lotus = (c: Clay, stone: number, line: number): void => {
  const petal = (x: number, y: number, z: number): number => { const n = 5, r = 23; for (const [o, dy] of [[0, 270], [0.5, 270]] as const) { const X = ((((Math.atan2(x, z) / 6.2832) * n + o + 9.5) % 1) - 0.5) * ((6.2832 * r) / n); for (const f of LOTUS) { const d = f(X, y - dy); if (d < 0) { if (d > -1.7) return line; if (f === LOTUS[1]) return stone; } else if (f === LOTUS[0]) break; } } return stone; };
  c.plate([[268, 21, 21], [276, 23, 23], [300, 25.4, 25.4], [312, 30, 30]], petal, { n: 16 });
};

export default defineScene({
  loop: LOOP,
  build(k) {
    k.tilt(TILT); k.hold(DRAWINGS);
    k.sky({ stops: [[-0.3, 0xc8e6ea], [0, 0xb4dfe9], [0.16, 0x86cae4], [0.4, 0x4d9bcb], [0.7, 0x2f6da6], [1, 0x204b82]], stars: 0.4, starColor: 0xfaf3d4 });
    k.light({ dir: [-0.5, 0.62, 0.7], tones: [[0.32, 0.30, 0.50], [0.58, 0.55, 0.76], [1, 1, 1]], ink: 0.6, area: { r: 210, at: [0, 150, 0] }, fog: { color: 0xb4dfe9, near: 900, far: 4200, max: 0.5 } });
    k.world({ eye: [0, 150, 560], at: [0, 176, 0], fit: [262, 372], yaw: 40, pitch: [-10, 36] });
    k.lamp({ at: [20, 72, 96], color: 0xffe9a0, radius: 50, power: 0.26 });
    k.pivot('light', { at: at(0, 254, 26) }); k.lamp({ at: [0, 0, 0], parent: 'light', color: 0xfff0b4, radius: 50, power: 0.8 });
    k.lamp({ at: [44, 214, -58], color: 0xfff2cc, radius: 48, power: 0.22 });
    // Down at the hem a small one takes over: neither reaches the sand.
    k.pivot('gleam', { at: [16, 48, 92] }); k.lamp({ at: [0, 0, 0], parent: 'gleam', color: 0xfff0b4, radius: 27, power: 1 });

    // ---- the terrace, a brook across it, and the sea on every side
    k.land({ rect: [-420, -150, 420, 330], cell: 6, texel: 1.2, height: (x, z) => FLOOR - 7 * ease(0.5 - bank(x, z) / 13), color: (x, z) => { const d = bank(x, z); return d < 6 ? (d < 3 ? 0x8fb7b8 : 0xc2a45c) : Math.abs(x) > 400 || z < -134 || z > 312 ? 0xb99f86 : (Math.floor((x + 1200) / 60) + Math.floor((z + 1200) / 60)) % 2 ? SAND : 0xdfc05a; } });
    k.water({ y: BROOK, rect: [12, -30, 186, 331], colors: [0x7cc2de, 0xc4e6f0, 0x2f6c98], scale: 3.6, flow: [0.5, 1], shine: 0.55, swell: 0 });
    k.water({ y: FLOOR - 46, rect: [-3400, -4400, 3400, 900], colors: [0x4c9cc0, 0x79bfd6, 0xecf6f0], scale: 9, swell: 1.4, shine: 0.3 });
    k.clay('steps', { group: 'terrace', res: 0.25 }, (c) => {
      const [x0, x1] = [122 - 30, 122 + 32], block = (a: number, y0: number, z0: number, b: number, y1: number, z1: number, col: number) => c.slab([a, FLOOR + y0, z0], [b, FLOOR + y1, z1], [1, 1, 1], () => col);
      block(-420, -41, -150, 420, -9, 330, 0xc2b0b0); block(-420, -9, 320, x0, -1, 330, 0xc2b0b0); block(x1, -9, 320, 420, -1, 330, 0xc2b0b0); block(-420, -9, -150, -410, -1, 330, 0xc2b0b0); block(410, -9, -150, 420, -1, 330, 0xc2b0b0); block(-420, -9, -150, 420, -1, -140, 0xc2b0b0);
      block(-455, -67, -185, 455, -37, 365, 0xb3a2a8); block(-495, -104, -225, 495, -64, 405, 0xa5949f);
    });
    k.clay('fall', { ink: false, shadow: false, res: 1, wave: { from: [122, FLOOR, 330], along: [0, -40, 40], amp: [0.8, 0, 0.8], cycles: 4, waves: 2 } }, (c) => c.sheet(Object.assign(facet((u, v) => {
      const z = [325, 331.4, 332.4, 336, 352, 367], y = [BROOK + 0.2, BROOK - 0.4, FLOOR - 20, FLOOR - 35, FLOOR - 36, FLOOR - 47], i = Math.round(v * 5); return [122 + (u - 0.5) * (54 + 8 * v) + 2 * Math.sin(u * 40), y[i], z[i]];
    }, 18, 5), { exact: true }), 0.4, (u, v) => [0x7cc2de, 0xecf6f6, 0x7cc2de, 0xa8d8ea, 0x5fa6c8][Math.floor(u * 18 + (v > 0.5 ? 2 : 0)) % 5]));

    // ---- what is behind the veil: the moon, low over the sea, and its path
    const FAR = -1500, M = at(50, 228, FAR); k.clay('luna', { at: M, res: 0.5, shadow: false }, (c) => c.glow(3, () => c.plate([[-22, 6, 3], [-18.4, 13.6, 3], [-12, 19, 3], [0, 22.6, 3], [12, 19, 3], [18.4, 13.6, 3], [22, 6, 3]], (x, y) => (Math.hypot(x + 8, y - 7) < 7.6 || Math.hypot(x - 9, y + 5) < 6 || Math.hypot(x - 6, y - 14) < 3.6 ? 0xf4d888 : 0xfff6cc), { n: 14 })));
    for (let s = 0; s < 3; s++) k.clay(`path${s}`, { ink: false, shadow: false, res: 1, scale: 40 }, (c) => c.glow(3, () => { for (let i = 0; i < 46; i++) { const q = i / 45, z = -190 - 2900 * q ** 2.2, near = (760 - z) / 760, x = (53.5 - 3.5 * q) * near + (hash(i, s, 1) - 0.5) * 9 * near, w = (4 + 9 * hash(i, s, 2)) * near * 0.5, d = 5 + 34 * q; c.slab([(x - w) / 40, (FLOOR - 45) / 40, (z - d) / 40], [(x + w) / 40, (FLOOR - 43.6) / 40, (z + d) / 40], [1, 1, 1], () => 0xfff6d2); } }));

    // ---- Severity and mercy, then the rest of the colonnade
    k.clay('boaz', { at: [-87, 0, BACK], res: 0.42, soft: 0.4 }, (c) => pillar(c, INK)); k.clay('boaz.lotus', { parent: 'boaz', group: 'boaz', res: 1.1, soft: 0.4 }, (c) => lotus(c, INK, 0xb9b0c8)); k.clay('boaz.b', { parent: 'boaz', group: 'boaz', res: 1, soft: 0.4 }, (c) => { c.at([0, 170, 0], 0, () => { c.prism([[-9, 0], [-9, 31], [4, 31], [8, 28], [8, 19], [5, 16.4], [9, 13], [9, 3], [5, 0]], 'z', 14, 20.6, BONE); c.cut(() => c.prism([[-4, 18], [-4, 27], [2, 27], [3.6, 25], [3.6, 20], [2, 18]], 'z', 10, 30, INK).prism([[-4, 4], [-4, 14], [2.4, 14], [4.4, 12], [4.4, 6], [2.4, 4]], 'z', 10, 30, INK)); c.box(-1, 15, 16.6, 13, 27, 4, 0, INK); }); });
    k.clay('jachin', { at: [87, 0, BACK], res: 0.42, soft: 0.4 }, (c) => pillar(c, BONE)); k.clay('jachin.lotus', { parent: 'jachin', group: 'jachin', res: 1.1, soft: 0.4 }, (c) => lotus(c, BONE, 0x574c60)); k.clay('jachin.j', { parent: 'jachin', group: 'jachin', res: 1, soft: 0.4 }, (c) => { c.prism([[-3, 201], [10, 201], [10, 197], [6.6, 197], [6.6, 177], [3, 171], [-5, 171], [-9, 176], [-9, 181], [-5, 181], [-4, 177.4], [-2, 176], [1, 176], [2.4, 178], [2.4, 197], [-3, 197]], 'z', 14, 20.8, INK); });
    k.clay('b', { at: [-222, 0, -112], res: 0.42 }, (c) => pillar(c, INK)); k.clay('b.lotus', { parent: 'b', group: 'b', res: 0.7 }, (c) => lotus(c, INK, 0x8d84a0)); k.clay('j', { at: [222, 0, -112], res: 0.42 }, (c) => pillar(c, BONE)); k.clay('j.lotus', { parent: 'j', group: 'j', res: 0.7 }, (c) => lotus(c, BONE, 0x74697e));
    for (const [i, [x, z]] of [[-384, -60], [-384, 150], [-384, 330]].entries()) { k.copy(`b${i}`, i % 2 ? 'b' : 'j', { at: [x, 0, z] }); k.copy(`j${i}`, i % 2 ? 'j' : 'b', { at: [-x, 0, z] }); }

    // ---- the veil
    const L = weave(), flat = { group: 'cloth', ink: false, shadow: false, res: 1 };
    k.pivot('veil', { at: [0, TOP, BACK] });
    k.clay('rod', { parent: 'veil', group: 'rod', res: 1 }, (c) => c.limb([-72, 6, 0], [72, 6, 0], 1.5, 1.5, 0xc79a3c));
    k.clay('cloth', { parent: 'veil', group: 'cloth', res: 1 }, (c) => c.sheet(Object.assign(facet((u, v) => { const x = -WIDE + u * (crease(0, v ? LOW : sag(WIDE)) + 0.5 + WIDE); return [x, (v ? LOW : sag(x)) - TOP, -0.2]; }, 10, 1), { exact: true }), 1e-7, (_u, _v, side) => (side < 0 ? PLUM : LINING)));
    k.clay('cloth.woven', { parent: 'veil', ...flat }, (c) => inlay(c, piece(L, 0), (x, y, z) => [x, y - TOP, 0.3 + z]));
    for (let i = 0, up = 'veil', turned = 0; i < 3; i++) {
      const a = Math.atan(CREASE[i]), C: V3 = [WIDE, TOP + 5, 0], local = (x: number, y: number, z = 0): V3 => { const X = x - C[0], Y = y - C[1]; return [X * Math.cos(a) - Y * Math.sin(a), X * Math.sin(a) + Y * Math.cos(a), z]; };
      k.pivot(`crease${i}`, { parent: up, at: i ? [0, 0, 0] : [C[0], 5, 0], rot: [0, 0, -((a - turned) * 180) / Math.PI], group: 'cloth' }); k.pivot(`roll${i}`, { parent: `crease${i}`, group: 'cloth' }); up = `roll${i}`; turned = a;
      k.clay(`flap${i}`, { parent: up, group: 'cloth', res: 1 }, (c) => c.sheet(Object.assign(facet((u, v) => { const y = v ? LOW : TOP + 3; return local(crease(i, y) + u * (crease(i + 1, y) + (i < 2 ? 0.3 : 0) - crease(i, y)), y, i * 0.1 - 0.2); }, 1, 1), { exact: true }), 1e-7, (_u, _v, side) => (side < 0 ? PLUM : LINING)));
      k.clay(`flap${i}.woven`, { parent: up, ...flat }, (c) => inlay(c, piece(L, i + 1), (x, y, z) => local(x, y, 0.3 + z)));
    }

    // ---- she
    k.clay('seat', { at: [-3, FLOOR, -14], res: 0.6 }, (c) => c.box(0, 41, 0, 98, 82, 56, 0.6, 0xc6bac0).box(0, 80, 0, 101, 6, 59, 0.5, 0xd0c5ca).box(0, 3, 2, 106, 6, 62, 0.5, 0xa79ca8));
    person(k, 'p', POSE, { ...PLACE, skin: SKIN.warm, face: { mood: 'glad', gaze: true, lips: 0xb0554a }, hair: { style: 'long', color: 0x2c2230 }, top: { color: WHITE, sleeves: 'tight', neck: 'none' }, hands: { L: 'flat', R: 'fist' }, legs: { color: SKY, shoe: 'none' } });
    fingers(k, 'p', 'L', 'flat', { skin: SKIN.warm, woman: true });
    // Crown: horns wide apart, and the full disc between them. Blue linen over the crown of her head.
    k.clay('linen', { parent: 'p.skull', group: 'p', res: 2, soft: 0.5 }, (c) => c.plate([[12.6, 7, 8.4, 0, -0.6], [15, 6.8, 8, 0, -0.8], [18, 5, 6, 0, -1], [19.4, 2, 2.6, 0, -1]], SKY, { n: 12 }));
    k.clay('horns', { parent: 'p.skull', group: 'crown', res: 2, soft: 0.5 }, (c) => {
      c.plate([[12.4, 7.4, 8.9, 0, -0.8], [14.4, 7.5, 9, 0, -0.8]], 0xe4eef3, { n: 14 });
      c.mirror(() => { c.tube([[3, 13.8, 7.4], [6, 14.8, 6.6], [8, 18.4, 5.6], [9.6, 22, 5], [12.6, 24.8, 4.6], [16.2, 26, 4.4], [19.6, 26.2, 4.4]], [1.5, 2, 2.1, 1.9, 1.4, 0.85, 0.2], 0xf0f6f8); c.tint(() => c.tube([[7.2, 15.4, 8], [9.4, 18.4, 7.2], [11.2, 22, 6.4], [14, 24, 5.8]], [0.5, 0.7, 0.6, 0.3], PALE)); });
    });
    for (const [i, col, rim, g] of [[0, 0xf4fafb, 0xa9d6ea, 0], [1, 0xfffdf2, 0xd2ebf2, 3], [2, 0xfffef4, 0xfff6d0, 6]] as const) k.clay(`disc${i}`, { parent: 'p.skull', group: 'disc', res: 2.4 }, (c) => c.glow(g, () => c.at([0, 21, 5.4], [90, 0, 0], () => c.plate([[-1.4, 5.4, 5.4], [-0.6, 6.4, 6.4], [0.8, 6.4, 6.4], [1.5, 5.6, 5.6]], (x, _y, z) => (Math.hypot(x + 0.5, z + 0.7) > 4.7 ? rim : col), { n: 20 }))));

    // The folds across her breast lie in bows from shoulder to shoulder.
    const N = 11, bows = Array.from({ length: N + 1 }, (_, i): V3[] => { const t = i / N, w = 15 + 15 * t ** 0.6, y = 203 - 71 * t, d = 6 + 17 * Math.sin(Math.PI * Math.min(1, t * 1.04)), z = 14 + 26 * t ** 0.8 + (i & 1 ? 1.5 : -1.5); return ([[-1, -14], [-0.62, -2], [0, 0], [0.62, 3], [1, -2]] as const).map(([q, b]): V3 => [1 + q * w, y - d * (1 - q * q) ** 0.8, z + b]); });
    cloth(k, 'breast', body, bows, (x, y) => (BREAST(x, y) ? INK : HOLLOWS(x, y) ? PALE : WHITE), { nu: 12, nv: N, fold: 0, back: PALE, res: 2.6 });
    k.clay('cross', { parent: 'breast', group: 'cross', at: [0.4, 19, 16.2], res: 2 }, (c) => c.box(0, 0, 0, 2.2, 12, 1.6, 0, 0xfffdf6).box(0, 0.6, 0, 10.4, 2.2, 1.6, 0, 0xfffdf6));
    // Scroll: read from her side, so upside down for us; its end goes under the mantle.
    k.clay('tora', { at: at(-5.4, 134, 46), rot: [-6, 0, -9], group: 'tora', res: 1.6 }, (c) => {
      c.limb([-21, 0, 0], [17, 0, 0], 5.6, 5.6, 0xe6dccf); c.prism([[-23, -2], [13, -2], [5.6, -21.4], [-23, -14]], 'z', 2.6, 4.2, 0xe6dccf); c.tint(() => c.prism([[-23, -5], [12.6, -5], [11, -8.4], [-23, -8.4]], 'z', 0, 9, 0xc9b9b6));
      c.ring(17.2, 0, 0, 3.7, 0.9, 'x', 0xc9a24c); c.ring(17.4, 0, 0, 1.6, 0.6, 'x', 0x7b6b70);
      c.at([0, 0, 0], [0, 0, 180], () => [T, O, R, A].forEach((l, i) => stroke(c, -13.4 + i * 9.4, -3.8, 5, 7.6, 0.8, INK, l)));
    });

    // The gown: over her knees, and out over the ground.
    const G = (x: number, y: number) => ground(x, y);
    cloth(k, 'gown', hips, [
      [[-38, 104, -8], [-30, 112, 20], [-14, 115, 32], [4, 116, 36], [20, 117, 32], [38, 114, 10]], [[-40, 97, 4], [-37, 99, 30], [-18, 103, 52], [4, 107, 54], [22, 107, 48], [41, 103, 26]], [[-40, 80, 6], [-38, 80, 32], [-18, 80, 59], [2, 82, 61], [22, 84, 55], [44, 84, 30]],
      [[-42, 55, 8], [-40, 54, 34], [-20, 52, 62], [4, 52, 65], [26, 54, 59], [48, 56, 34]], [[-49, 34, 8], [-43, 29, 46], [-24, 25, 67], [4, 25, 71], [30, 27, 64], [55, 33, 38]],
    ], gown(0.17), { nu: 18, nv: 8, fold: 2.4, back: DEEP, res: 1.7 });
    cloth(k, 'hem', hips, [
      [[-46, 38, 0], [-42, 32, 44], [-28, 29, 63], [-12, 27, 68], [4, 27, 69], [18, 28, 67], [32, 30, 60], [46, 34, 46], [55, 40, 20]], [[-58, 24, 6], [-53, 17, 44], [-37, 13, 66], [-16, 12, 74], [4, 11.6, 76], [22, 12, 74], [40, 13, 67], [56, 17, 50], [66, 24, 8]],
      [G(-68, 14), G(-76, 4.4), G(-50, 2.6), G(-24, 5.6), G(2, 2.6), G(24, 1.4), G(46, 3), G(66, 8), G(76, 17)],
    ], gown(0.08), { nu: 26, nv: 7, fold: 1.5, back: DEEP, res: 1.6, hem: 2 });

    // A tongue of it lies over the crescent.
    cloth(k, 'tongue', hips, [[[12, 27, 72], [19, 27, 72], [27, 28, 71]], [[12.4, 20, 104], [18, 20, 105], [25, 21, 104]], [[13, 12, 107], [19, 11, 108], [27, 13, 107]], [G(10, -4), G(24, -6), G(38, -5)]], gown(-1), { nu: 7, nv: 6, fold: 1.4, back: DEEP, res: 1.6 });

    // Veil and mantle are one cloth, from the crown to her lap on one side and to the ground on the other.
    const drape = (x: number, y: number, u: number): number => ((u < 0.42 && MANTLE(x, y)) || (u < 0.045 && x > 30 && y < 109) ? INK : SKY), M0 = { back: 0x5f9fc6, fold: 1.1, res: 1.6, round: true };
    cloth(k, 'mantL', body, [
      [[-9.4, 241, 14], [-13, 241, 10], [-16, 241, 0], [-13, 242, -15], [0, 243, -23]], [[-12, 214, 14], [-17, 214, 11], [-21.6, 214, -2], [-17, 214, -20], [0, 214, -27]], [[-17, 201, 15], [-25, 200, 14], [-32.6, 196, -2], [-24, 198, -26], [0, 200, -32]], [[-22, 181, 24], [-31, 181, 23], [-39.6, 180, 2], [-30, 180, -28], [0, 180, -34]],
      [[-26, 155, 46], [-35, 155, 45], [-45.6, 155, 12], [-36, 154, -28], [0, 154, -35]], [[-26.4, 129, 60], [-36, 127, 61], [-47, 126, 24], [-40, 126, -28], [0, 126, -35]], [[-18, 105, 60], [-30, 98.6, 58], [-43, 101, 26], [-42, 102, -24], [0, 102, -35]],
    ], drape, { ...M0, nu: 14, nv: 9 });
    cloth(k, 'mantR', body, [
      [[9.4, 241, 14], [13.4, 241, 10], [16, 241, 0], [13, 242, -15], [0, 243, -23]], [[12, 214, 14], [18, 214, 11], [22.6, 214, -2], [17, 214, -20], [0, 214, -27]], [[19, 201, 15], [27, 199, 14], [34.6, 194, -2], [25, 198, -26], [0, 200, -32]], [[24, 181, 24], [33, 181, 23], [41.6, 180, 2], [31, 180, -28], [0, 180, -34]],
      [[29, 155, 38], [38, 155, 36], [47.4, 155, 8], [37, 154, -28], [0, 154, -35]], [[32, 130, 50], [41, 128, 46], [49, 126, 16], [42, 126, -28], [0, 126, -35]], [[32, 104, 56], [42, 102, 50], [50, 100, 20], [46, 102, -20], [24, 102, -34]], [[39, 66, 62], [46, 64, 54], [51, 62, 26], [52, 64, -10], [50, 66, -40]], [[47, 36, 58], [53, 34, 50], [57, 35, 28], [57, 40, -8], [54, 44, -40]],
    ], drape, { ...M0, nu: 14, nv: 11 });

    // ---- where cloth becomes water: rings of ripples that run out from the hem, and one of light
    const strip = (name: string, V: readonly number[], paint: (i: number) => number, glow = 0) => k.clay(name, { ink: false, shadow: false, res: 1 }, (c) => c.glow(glow, () => c.sheet(Object.assign(facet((u, v) => { const i = Math.round(v * (V.length - 1)), d = V[i] + (i & 1 ? 1 : -1) * 0.5 * Math.sin(u * 31 + V[i] * 0.4), [x, z] = out(u, d); return [x, bank(x, z) < 4 ? BROOK + 0.5 + (glow ? 0.3 : 0) : FLOOR - 9, z]; }, 30, V.length - 1), { exact: true }), 0.2, (_u, v) => paint(Math.min(V.length - 2, Math.floor(v * (V.length - 1)))))));
    for (let s = 0; s < RINGS; s++) for (let i = 0; i < 6; i++) { const d = (i + s / RINGS) * 11 - 3, w = 1.7 * Math.sin(Math.PI * Math.min(1, (i + s / RINGS + 0.35) / 6.2)); strip(`ring${s}.${i}`, [d, d + w, d + w + 2.4, d + w + 2.4 + w * 0.9], (j) => [0x2f6c98, 0x7cc2de, 0xe6f4f8][j]); }
    for (let s = 0; s < PULSE; s++) { const d = 2 + s * 10; strip(`pulse${s}`, [d, d + 2, d + 5.4 - s * 0.3, d + 7 - s * 0.5], (j) => [0xfff3c4, 0xfffdf0, 0xfff3c4][j], 4); }

    k.clay('moon', { at: [20, 67, 98], rot: [0, 0, 37], group: 'moon', res: 1.2, pop: true, shadow: false }, (c) => c.glow(4, () => c.shape([-36, -37, -3, 36, 36, 3], (x, y, z) => Math.max(Math.hypot(x, y) - 35, 31.8 - Math.hypot(x, y - 6.4), Math.abs(z) - 2.4), 0xf8dc62)));
  },
  tick(r, time) {
    const t = held(time, DRAWINGS), n = Math.floor(time * DRAWINGS + 1e-6) % DRAWINGS;
    // The disc wakes first, and is the last to sleep.
    const wake = ease((t - 0.07) / 0.1) * ease((0.86 - t) / 0.12), full = wake > 0.75 ? 2 : wake > 0.2 ? 1 : 0; for (let i = 0; i < 3; i++) r.show(`disc${i}`, i === full);
    // The veil: a tremble, then the corner rolls back, and falls shut with one more flutter.
    const [open] = keys(t, [[0, 0], [0.14, 0], [0.19, 0.12], [0.23, 0.06], [0.34, 1], [0.44, 0.92], [0.53, 1], [0.66, 0.1], [0.7, 0], [0.74, 0.09], [0.8, 0]]);
    for (let i = 0; i < 3; i++) r.turn(`roll${i}`, 0, open * [54, 48, 40][i] + 0.8 * wave(t, 3, i * 0.16), 0); r.turn('veil', 0.5 * wave(t, 2), 0, 0); r.lamp(2, open);
    for (let i = 0; i < 3; i++) r.show(`path${i}`, Math.floor(n / 3) % 3 === i);
    // Her eyes go to it, and come back to you when it is over.
    const aside = t > 0.26 && t < 0.74; idle(r, 'p', t, { calm: 0.4, beats: 3, blinks: [0.26, 0.74, 0.93], gaze: aside ? 1 : 0 });
    const [draw] = keys(t, [[0, 0], [0.4, 0], [0.5, 1], [0.8, 1], [0.92, 0]]); strike(r, 'p', POSE, blend(POSE, DRAWN, draw)); r.move('tora', -6 * draw, 0.6 * draw, -4 * draw);
    // Light runs down the gown and out over the water.
    const fall = ease((t - 0.16) / 0.06) * ease((0.56 - t) / 0.06), [x, y, z] = keys(t, [[0, 0, 0, 0], [0.18, 0, 0, 0], [0.3, 2, -70, 26], [0.4, -8, -130, 54], [0.5, 8, -178, 54], [0.8, 8, -178, 54], [1, 0, 0, 0]]); r.move('light', x, y, z); r.lamp(1, fall);
    r.move('gleam', 40 * ease((t - 0.47) / 0.12), 0, -26 * ease((t - 0.49) / 0.1)); r.lamp(3, ease((t - 0.44) / 0.05) * ease((0.62 - t) / 0.06));
    for (let i = 0; i < RINGS; i++) for (let j = 0; j < 6; j++) r.show(`ring${i}.${j}`, Math.floor(n / 2) % RINGS === i);
    const p = Math.floor(((t - 0.52) / 0.2) * PULSE); for (let i = 0; i < PULSE; i++) r.show(`pulse${i}`, i === p);
    r.move('moon', 0, 1.2 * wave(t, 2), 0); r.lamp(0, 1 + 0.3 * wave(time, 2) + bump(t, 0.4, 0.62));
    r.camera(5 * wave(time, 1) + 7 * bump(t, 0.24, 0.72), 2 * wave(time, 1, 0.3), -14 * bump(t, 0.22, 0.76));
  },
  audio: { root: 'A2', scale: 'minor', space: 0.85, layers: [{ type: 'sea', gain: 0.4, rate: 0.6 }, { type: 'choir', gain: 0.28, tone: 0.4 }, { type: 'pad', gain: 0.2, tone: 0.3 }, { type: 'stream', gain: 0.16, tone: 0.2 }], events: [{ type: 'chime', gain: 0.36, at: 0.1 }, { type: 'whoosh', gain: 0.24, at: [0.252, 0.562] }, { type: 'page', gain: 0.2, at: 0.42 }, { type: 'sparkle', gain: 0.2, at: 0.53 }] },
});
