/**
 * Two of Wands. He holds the whole world in one hand and has not taken a step yet. Kept from Smith's card:
 * the man in profile on his battlements, red cap, wine-red mantle, tan coat, red boots; the globe on his
 * palm; one staff held on the wall, the other in an iron ring; roses and lilies crossed on the stone; the
 * bay with its low violet shore, green wooded hills, a blue peak, one red roof, a quiet grey sky.
 */
import { facet, poly, type P2, type V3 } from '../../engine/clay';
import { hash, mix, noise } from '../../engine/color';
import { bump, defineScene, ease, held, keys, onCard, wave } from '../../engine/kit';
import { birds, cloud, flapBirds, ridge, winding } from '../../models/nature';
import { offer, person, reach, SKIN, spot as joint, strike, type Place, type Pose } from '../../models/people';
import { block, STONE } from '../../models/places';
import { bloom, leaf, lump, roundTree, SHAPE, spin, spot, stem } from '../../models/plants';
import { face4, gem, rustle, wand } from '../../models/regalia';
import { house } from '../../models/towns';

const LOOP = 14, DRAWINGS = 112, TILT = 4, WOOD = 0xbf4a2c, DEG = Math.PI / 180;
const seen = (x: number, y: number, z: number): V3 => onCard(x, y, z, 366, TILT);
/** How deep a point of height y lies if it shows at height Y of the card. */
const depth = (Y: number, y: number) => { const c = Math.cos(TILT * DEG), s = Math.sin(TILT * DEG), d = Y - 183; return ((y - 183) * (c + (d * s) / 760) - d) / (s - (d * c) / 760); };
const smooth = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const line = (v: number, p: readonly (readonly number[])[]) => { let i = 1; while (i < p.length - 1 && (p[0][0] < p[1][0] ? v > p[i][0] : v < p[i][0])) i++; const [a, b] = [p[i - 1], p[i]], t = Math.max(0, Math.min(1, (v - a[0]) / (b[0] - a[0]))); return a[1] + (b[1] - a[1]) * t; };

// ---- the terrace, measured from the card
const FLOOR = seen(0, 19.7, -14)[1], PIER = depth(19.4, FLOOR), WALL = depth(37, FLOOR), HIGH = seen(0, 113.7, PIER)[1], LOW = seen(0, 72.7, WALL)[1], HIGH2 = seen(0, 119, WALL)[1], BACK = depth(86, LOW);
const PALE = { base: 0xd9ced0, top: 0xefe6dc, line: 0xa798a6, dark: 0x5a4c60 };

// ---- the country: a plain far below, a bay on the left, hills climbing on the right
const PLAIN = -112, SEA = -136;
const SHORE = [[-3000, -1500], [-900, -1700], [-420, -1880], [-240, -2120], [-90, -2560], [60, -3100], [3000, -3300]] as const;
const inland = (x: number, z: number) => z - line(x, SHORE) + 60 * (noise(x / 130 + 3, z / 130) - 0.5);
const country = (x: number, z: number) => {
  const s = inland(x, z), hill = smooth(60, 480, x) * smooth(-1100, -1900, z) * smooth(-2900, -2400, z) * (1 - 0.6 * smooth(700, 1300, x));
  return SEA - 30 + (PLAIN - SEA + 30) * smooth(-30, 40, s) + hill * (70 + 60 * noise(x / 190 + 6, z / 210)) + 16 * (noise(x / 150, z / 170 + 4) - 0.5) * smooth(60, 260, s);
};

/** Trees [x, z, size]: those of the card first, measured as [card x, z, size]; then the country beyond it. */
const WOODS: [number, number, number][] = [
  ...([[-51, -900, 0.8], [-44, -960, 0.95], [-36, -880, 0.8], [-27, -940, 0.9], [44, -900, 0.8], [47, -1130, 1], [62, -1210, 1.1], [83, -1240, 1.2], [99, -1300, 1.2], [56, -1420, 1.2], [73, -1460, 1.3], [91, -1540, 1.4], [46, -1620, 1.3], [62, -1720, 1.4], [79, -1800, 1.5], [99, -1780, 1.5], [52, -1960, 1.5], [69, -2060, 1.6], [88, -2150, 1.7], [104, -2050, 1.7]] as const).map(([X, z, s]): [number, number, number] => [(X * (760 - z)) / 760, z, s]),
  [-420, -1150, 1], [-466, -1190, 0.8], [-700, -1480, 1.1], [-760, -1450, 0.9], [-900, -1120, 1.1], [-960, -1170, 0.9], [-1010, -1130, 1], [640, -1300, 1.2], [700, -1260, 1], [860, -1700, 1.5], [930, -1760, 1.3], [980, -1690, 1.4], [820, -1040, 1], [1180, -1420, 1.3], [1240, -1480, 1.2]];
const ROAD = winding([[-1700, -1420, 9], [-980, -1290, 9], [-560, -1420, 9], [-250, -1250, 8], [10, -1130, 8], [180, -1085, 8], [420, -1230, 9], [560, -1500, 11], [760, -1560, 11], [1100, -1300, 10], [1900, -1240, 10]]);

// ---- the man
const PLACE: Place = { at: [10, FLOOR, -14], rot: [0, -90, 0], scale: 2.2 };
const GRIP = seen(-64, 176, -24), BALL = 14, GLOBE = seen(-31, 232, -40);
/** [globe across, up; head down, turned to us; chest forward]. */
const solve = (a: readonly number[]): Pose => {
  let p: Pose = { body: [a[4], 0, 0], head: [a[2], a[3], 0], legL: [-9, 0, 1.5], footL: [9, 10, 0], legR: [3, 0, -2], footR: [-3, -12, 0] };
  p = reach(p, PLACE, 'handL', GRIP, { grip: [0.02, 1, 0], bend: [0.5, -1, 0.5] });
  return offer(p, PLACE, 'handR', [GLOBE[0] + a[0], GLOBE[1] - BALL - 2.8 + a[1], GLOBE[2]], { fingers: [-1, 0.16, 0.2], palm: [0.15, 1, 0], bend: [0.3, -1, -0.4] });
};
const POSE = solve([0, 0, 2, 0, 0]);
/** Fingers of the hand under the globe: how far round to its side, how far up they reach. Little finger first, thumb last. */
const FINGERS = [[-74, 50], [-44, 66], [-12, 78], [22, 74], [100, 62]] as const;
/** Down to the globe, up to the sea, and back. */
const LOOKS = [
  [0, 0, 0, 2, 0, 0], [0.07, 0, 0, 2, 0, 0], [0.13, 2, 3, 15, 4, 1.5], [0.4, 3, 5, 17, 5, 2], [0.47, 0, 0, -3, -4, -1], [0.54, -3, -5, -6, -8, -2], [0.7, -3, -6, -5, -12, -2], [0.77, 2, 3, 13, 3, 1], [0.93, 2, 3, 13, 3, 1]];

// ---- the globe
const LANDS: P2[][] = [
  [[-17, 15], [-10, 28], [-6, 35], [10, 37], [20, 32], [32, 31], [43, 12], [51, 11], [40, -3], [40, -15], [33, -26], [26, -34], [18, -34], [12, -17], [13, -5], [9, 4], [-5, 5], [-12, 8]],
  [[-9, 37], [-9, 43], [0, 46], [-4, 48], [8, 54], [12, 56], [5, 60], [12, 66], [25, 71], [45, 67], [60, 70], [60, 48], [48, 41], [40, 42], [30, 46], [28, 41], [22, 38], [14, 45], [17, 39], [8, 44], [3, 42], [-1, 37]],
  [[60, 70], [100, 77], [140, 73], [180, 69], [178, 63], [162, 58], [155, 52], [143, 58], [135, 54], [140, 46], [128, 40], [126, 35], [121, 38], [121, 30], [110, 21], [106, 11], [103, 2], [99, 9], [94, 17], [88, 22], [80, 9], [77, 8], [73, 18], [67, 25], [57, 26], [50, 29], [59, 22], [52, 16], [44, 12], [35, 28], [35, 36], [27, 37], [28, 41], [48, 41], [60, 48]],
  [[-168, 66], [-150, 71], [-125, 70], [-95, 72], [-82, 68], [-95, 60], [-80, 52], [-78, 62], [-65, 60], [-56, 52], [-66, 45], [-75, 38], [-81, 27], [-90, 30], [-97, 26], [-95, 18], [-88, 21], [-86, 14], [-78, 8], [-92, 14], [-106, 22], [-114, 31], [-124, 41], [-125, 49], [-140, 59], [-158, 57]],
  [[-78, 8], [-62, 10], [-50, 1], [-35, -7], [-40, -22], [-49, -28], [-58, -38], [-66, -46], [-69, -55], [-75, -50], [-72, -30], [-70, -18], [-81, -5]],
  [[114, -22], [131, -12], [137, -16], [142, -11], [153, -26], [149, -38], [138, -35], [130, -32], [115, -34]], [[-55, 82], [-20, 80], [-22, 70], [-43, 60], [-53, 68]],
  [[-6, 50], [2, 51], [-2, 59], [-7, 56]], [[131, 32], [141, 36], [143, 44], [136, 37]], [[44, -25], [50, -15], [47, -25]], [[96, 5], [106, -6], [118, -3], [118, 6], [106, 1]], [[131, -2], [150, -9], [140, -8]]];
/** Colours of an old printed globe: a red Africa and Asia, a yellow Europe, as on the card. */
const INKS = [0xd8452e, 0xeec050, 0xcf5a36, 0xe2a544, 0xc8502f, 0xeec050, 0xf4ecd8, 0xeec050, 0xcf5a36, 0xd8452e, 0xe2a544, 0xe2a544], OCEAN = 0x2f8f86, SHALLOW = 0x5bb8a4;

// ---- his mantle: one draped column, open in front of his left arm. Heights from the hip, half breadth, half depth before and behind
const BREADTH = [[37, 6], [34, 10.5], [31, 15.8], [25, 18.4], [0, 18.5], [-57, 19.5]], FORE = [[37, 6], [33, 9.6], [28, 12], [10, 13.5], [-57, 12.5]], AFT = [[37, 6.4], [33, 10], [26, 13], [0, 13.6], [-57, 14.6]];
const CUTS = [62, 84, 100, 122, 140, 163, 182, 204, 230, 252, 276, 300, 322, 338], PLEAT = 6;
const drape = (deg: number, y: number, out: number): V3 => {
  let i = 0;
  while (i < CUTS.length - 2 && deg >= CUTS[i + 1] - 1e-6) i++;
  const c = CUTS[i], w = CUTS[i + 1] - c, k = 0.02 + 1.05 * smooth(30 - 16 * hash(i, 8), -20, y) ** 0.6, g = PLEAT * k, back = deg - c < PLEAT, p = back ? (deg - c) / PLEAT : (deg - c - PLEAT) / (w - PLEAT);
  const a = ((back ? c + g * p : c + g + (w - g) * p) * Math.PI) / 180, s = Math.sin(a), q = Math.cos(a), r = out + ((back ? 1 - p : p) - 0.5) * 3 * (0.2 + 1.2 * smooth(26, -40, y)) * (0.75 + 0.5 * hash(i, 3));
  return [s * (line(y, BREADTH) + r), y, q * (line(y, q > 0 ? FORE : AFT) + r) - 0.6 + 6.5 * smooth(290, 330, deg) * smooth(26, -20, y)];
};
const strip = (from: number, to: number, top: (d: number) => number, end: (d: number) => number, out: number, rows: readonly number[]) => {
  const at = [from, ...CUTS.flatMap((c) => [c, c + PLEAT]).filter((c) => c > from + 1 && c < to - 1), to], n = at.length - 1, m = rows.length + 1;
  return facet((u, v) => {
    const i = Math.min(n - 1, Math.floor(u * n + 1e-6)), d = at[i] + (at[i + 1] - at[i]) * (u * n - i), T = top(d), E = end(d), j = Math.min(m - 1, Math.floor(v * m + 1e-6)), y = (q: number) => (q === 0 ? T : q === m ? E : T - rows[q - 1]);
    return drape(d, y(j) + (y(j + 1) - y(j)) * (v * m - j), out);
  }, n, m);
};
const NAPE = 34, MANTLE = 0x9c2433, LINING = 0x5e1a30, SCARF = 0x7c2036, COAT = 0xe09a58;

export default defineScene({
  loop: LOOP,
  build(k) {
    k.tilt(TILT);
    k.hold(DRAWINGS);
    k.sky({ stops: [[-0.4, 0xe9ddd2], [-0.05, 0xe6d9d2], [0.12, 0xd9ccce], [0.4, 0xc9bcc6], [1, 0xa99db6]] });
    k.light({ dir: [-0.36, 0.7, 0.62], tones: 'day', ink: 0.55, area: { r: 230, at: [0, 120, -20] }, fog: { color: 0xdccfd4, near: 1500, far: 4600, max: 0.5 } });
    k.world({ eye: [-10, 186, 560], at: [-4, 172, 0], fit: [240, 350], yaw: 40, pitch: [-14, 32] });

    // The country.
    k.water({ y: SEA, rect: [-3400, -3500, 700, -1300], colors: [0x5fb4cc, 0x7cc6d8, 0xd8eef0], scale: 15, shine: 0.25 });
    k.land({ rect: [-3400, -3500, 3400, WALL - 100], cell: 28, texel: 4.6, shade: 0.8, height: country, color: (x, z, h) => {
      const s = inland(x, z), n = noise(x / 170 + 2, z / 60 + 5), f = noise(x / 90 + 7, z / 40);
      if (s < 24 || h < SEA + 5) return 0xf0e2b4;
      if (ROAD(x, z) < 0) return 0xe8dcae;
      if (x > -300 && x < -40 && z > -1400 - 0.3 * x && z < -1160 - 0.3 * x) return Math.floor((x * 0.5 + z) / 16) & 1 ? 0xa8553c : 0xc67048; // the ploughed field
      return f > 0.72 ? 0x6f9440 : n > 0.58 ? 0xbcc458 : n < 0.36 ? 0x8fae48 : 0xa6ba4e;
    } });
    ridge(k, 'shore', { kind: 'fells', w: 3400, h: 118, peaks: 9, seed: 4, at: [-1250, SEA - 6, -3330], colors: [0x9a86a4, 0x7a688c] });
    ridge(k, 'far', { kind: 'peaks', w: 3000, h: 330, peaks: 7, seed: 3, top: (u) => 0.55 + 0.45 * Math.max(0, 1 - Math.abs(u - 0.13) * 9) + 0.35 * smooth(0.3, 0.7, u), at: [1290, SEA, -3100], colors: [0x8d7c9c, 0x6a5a80] });
    ridge(k, 'blue', { kind: 'peaks', w: 760, h: 235, peaks: 3, seed: 6, at: [430, SEA + 20, -2700], colors: [0x74bcd8, 0x4c90b8] });
    // Woods: round trees with a clean outline, two kinds, set down again and again.
    for (const v of [0, 1]) roundTree(k, `tree${v}`, { h: 62, w: v ? 58 : 48, far: true, seed: 3 + v * 4, wind: 0, greens: v ? [0x8fae44, 0x6c9440, 0x4d7a40, 0x2f5340] : [0x7da044, 0x5a8640, 0x3f6d3e, 0x2a4c3c], group: 'woods', shadow: false });
    const crowns = [0, 1].map((v) => k.data.nodes.filter((n) => n.name.startsWith(`tree${v}.`)).map((n) => n.name.slice(6)));
    WOODS.forEach(([x, z, s], i) => { const n = `t${i}`; k.pivot(n, { at: [x, country(x, z) - 19 * s, z], rot: [0, (i % 5) * 9 - 18, 0], scale: s, group: 'woods' }); for (const p of crowns[i & 1]) k.copy(`${n}.${p}`, `tree${i & 1}.${p}`, { parent: n, group: 'woods', at: k.data.nodes.find((q) => q.name === `tree${i & 1}.${p}`)!.at }); });
    k.clay('house', { at: [54 * 2.35, country(54 * 2.35, -1020) - 3, -1020], rot: [0, 24, 0], res: 0.8, soft: 0.5, shadow: false }, (c) => house(c, 0, 0, 34, 26, 20, 20, { S: STONE.white, color: 0xd2452e, chimney: 0.5, win: [[-0.4, 0.5], [0.4, 0.5]] }));

    // The battlements: a broad low wall to lean on, high blocks between, one of them standing forward on the left.
    k.land({ rect: [-520, WALL - 4, 620, 420], cell: 40, texel: 1, height: () => FLOOR, color: (x, z) => { const a = z + 0.05 * x, j = Math.floor(a / 62), b = Math.abs(a - Math.round(a / 62) * 62), u = x + j * 47, v = Math.abs(u - Math.round(u / 96) * 96); return b < 1 || (v < 1 && hash(j, Math.round(u / 96)) > 0.25) ? 0xa796a0 : hash(j, Math.floor(u / 96 + 0.5)) > 0.7 ? 0xd3c5c2 : 0xdbcecb; } });
    const tier = (n: string, x0: number, x1: number, top: number, z0: number, z1: number, seed: number) => k.clay(n, { res: 0.8, soft: 0.5 }, (c) => {
      const w = x1 - x0, x = (x0 + x1) / 2, z = (z0 + z1) / 2, d = z0 - z1;
      block(c, x, FLOOR - 1, z, w, top - 5 - FLOOR + 1, d, PALE, undefined, 0.9); block(c, x, top - 5, z, w + 3, 5, d + 3, PALE, undefined, 0.9);
      // Smith's hatching, sparse: a fringe of shade under the lid, some pits in the stone.
      for (let i = 0; i < w / 7; i++) { const X = x0 + 3 + (w - 6) * ((i + 0.5 * hash(i, seed)) / (w / 7)), l = 4 + 9 * hash(i, seed, 2); if (hash(i, seed, 3) < 0.75) face4(c, [X, top - 5.4, z0 + 0.25], [X + 1.3, top - 5.4, z0 + 0.25], [X + 0.2, top - 5.4 - l, z0 + 0.25], [X + 1.1, top - 5.4 - l, z0 + 0.25], PALE.line); }
    });
    tier('low', -500, 600, LOW, WALL, BACK, 3);
    const face = 81 * ((760 - WALL) / 760);
    tier('right', face, face + 74, HIGH2, WALL, BACK, 5); tier('right2', face + 260, face + 334, HIGH2, WALL, BACK, 7); tier('left2', -330, -256, HIGH2, WALL, BACK, 9);
    const P0 = -112, P1 = -53, cx = -82, cy = 72;
    k.clay('pier', { res: 1.6, soft: 0.5, shade: 0.75 }, (c) => {
      const z = (PIER + BACK) / 2, d = PIER - BACK, S = PALE;
      block(c, (P0 + P1) / 2, FLOOR - 1, z, P1 - P0, HIGH - 5 - FLOOR + 1, d, S, undefined, 0.8); block(c, (P0 + P1) / 2, HIGH - 5, z, P1 - P0 + 3, 5, d + 3, S, undefined, 0.8);
      c.cut(() => c.box(cx, cy, PIER, 46, 56, 5, 0, S.base));
      c.tint(() => c.box(cx, cy, PIER, 48.4, 58.4, 1.6, 0, S.line)); c.tint(() => c.box(cx, cy, PIER - 2.5, 46, 56, 2, 0, 0xcabcc4));
      for (let i = 0; i < 9; i++) { const X = P0 + 4 + i * 6 + 2 * hash(i, 4), l = 3 + 5 * hash(i, 5); for (const [y0, on] of [[HIGH - 5.4, 0.2], [FLOOR + 22, 0.45]]) if (hash(i, y0) > on) face4(c, [X, y0, PIER + 0.2], [X + 1.1, y0, PIER + 0.2], [X + 0.2, y0 - l, PIER + 0.2], [X + 0.9, y0 - l, PIER + 0.2], S.line); }
    });
    // Two stems crossed; a rose on one, a lily on the other, at both ends.
    k.clay('cross', { at: [cx, cy, PIER - 2.2], res: 2, soft: 0.5, turn: -0.2, shadow: false }, (c) => {
      const G = [0x4f8a4c, 0x3a6d4a, 0x2c5442];
      for (const s of [1, -1]) {
        stem(c, [[-13 * s, -16, 0.8], [0, 0, 1.6 + s * 0.4], [13 * s, 16, 0.8]], [1.1, 1.2, 1.1], G[2], { n: 4, steps: 2 });
        for (const e of [1, -1]) for (const [q, a, l] of [[0.32, 58, 7], [0.42, -52, 8], [0.62, 64, 9], [0.7, -66, 8.4]]) leaf(c, spin(spot([13 * s * q * e, 16 * q * e, 1.6], [0.62 * s * e, 0.78 * e, 0], [0, 0, 1]), a), SHAPE.leaf, l, G[a > 0 ? 0 : 1], { edge: 0x24403a, line: 0.6, droop: 0.08, wide: 1.2 });
      }
      for (const e of [1, -1]) {
        bloom(c, spot([13.5 * e, 16.5 * e, 1.6], [0, 1, 0], [0.12, 0.1, 1]), 'rose', 8.6);
        bloom(c, spot([-13 * e, 16 * e, 1.6], [-0.4 * e, 0.9 * e, 0.1], [0.1, 0.12, 1]), 'lily', 10.5);
      }
    });

    // Two staves: one stands on the block in his hand, the other in its iron ring.
    const w0 = seen(-64, 114.6, -24), w1 = seen(73.5, 32.5, WALL + 9), h1 = seen(73.5, 279, WALL + 9);
    wand(k, 'w0', { at: [w0[0], HIGH, w0[2]], length: seen(-64, 331, -24)[1] - HIGH, thick: 4.4, seed: 3, grip: 0, leaves: 1, wood: WOOD });
    wand(k, 'w1', { at: [w1[0], FLOOR, w1[2]], length: h1[1] - FLOOR, thick: 4.7, seed: 6, grip: 0, leaves: 0, wood: WOOD });
    const L0 = seen(-64, 331, -24)[1] - HIGH, L1 = h1[1] - FLOOR;
    k.copy('w1.leaf0', 'w0.leaf0', { parent: 'w1', at: [0, L1, 0], rot: [4, 0, -10], scale: 1.05 });
    for (const [n, i, y, s, L] of [['w0', 1, 0.655, -1, L0], ['w0', 2, 0.605, 1, L0], ['w1', 1, 0.86, -1, L1], ['w1', 2, 0.72, 1, L1]] as const) k.copy(`${n}.leaf${i}`, 'w0.leaf0', { parent: n, at: [s * 4, L * y, 1.6], rot: [6, s * 12, -54 * s], scale: 0.95 });
    k.clay('ring', { at: [w1[0], seen(0, 61, WALL + 9)[1], w1[2]], res: 1.8 }, (c) => { gem(c, [[-3, 6.6], [3, 6.6]], 10, 0x4a3f55, 18); gem(c, [[3, 6.6], [3, 0]], 10, 0x6d6078, 18); c.box(0, 0, -7, 9, 7, 8, 0.4, 0x4a3f55); for (const s of [-1, 1]) c.box(s * 8.4, 0, -4.4, 5, 5, 4, 0.6, 0x5a4d66); });

    // Him.
    person(k, 'm', POSE, {
      ...PLACE, skin: SKIN.fair, face: { mood: 'calm' }, hair: { style: 'short', color: 0x33242e },
      top: { color: COAT, sleeves: 'tight', cuff: mix(COAT, 0x8a3a24, 0.3), belt: 0x4a2a34 }, skirt: { color: COAT, len: 31, pleats: 11, flare: 0.55 },
      hands: { L: 'fist', R: 'palm' }, legs: { color: 0xe8b478, shoe: 'boot', shoeColor: 0xd04a2e },
    });
    // The cap: a drum of red cloth sitting back on his head, its brim turned up and notched.
    k.clay('cap', { parent: 'm.skull', at: [0, 11.6, -0.8], rot: [-13, 0, 0], res: 2.4, soft: 0.5, turn: 0.2, shadow: false }, (c) => {
      const R = 0xd83426;
      c.plate([[-0.6, 7.9, 9.2], [3, 8.4, 9.8], [7.2, 8.3, 9.6, 0, -0.3], [9, 6.4, 7.6, 0, -0.5], [9.5, 2, 3, 0, -0.6]], R, { n: 11 });
      c.sheet(facet((u, v) => { const a = u * 2 * Math.PI, d = Math.abs(((u - 0.29 + 1.5) % 1) - 0.5), y = v * (d < 0.03 ? 2.6 : d < 0.06 ? 5 : 5.6 + 0.5 * Math.sin(a * 3)) - 1, r = 0.9 + 0.5 * v; return [Math.sin(a) * (8.1 + r + 0.05 * y), y, Math.cos(a) * (9.4 + r + 0.06 * y)]; }, 24, 1), 1, (_u, v) => (v > 0.88 ? 0xb02420 : 0xe23c2a));
    });
    const cloth = { parent: 'm.body', group: 'm', turn: 0.3, soft: 0.5 };
    k.clay('mantle', { ...cloth, at: [0, NAPE, 0], res: 1.1 }, (c) => {
      const f = strip(CUTS[0], CUTS[CUTS.length - 1], () => 36.5, (d) => -56 - 1.6 * hash(Math.round(d / 20), 4) + 6 * smooth(290, 338, d), 0, [2.4, 5, 10, 34, 58]);
      c.at([0, -NAPE, 0], 0, () => c.sheet(f, 1.3, (_u, _v, s) => (s > 0 ? LINING : MANTLE)));
    });
    k.clay('scarf', { ...cloth, res: 1.6 }, (c) => {
      c.at([0, 31, -0.4], [1, 0, 0], () => c.plate([[-4, 13.4, 11.4, 0, 0.2], [0.4, 11.8, 10.8, 0, -0.1], [3.2, 9.6, 9.6, 0, -0.5], [5.2, 9.2, 9.2, 0, -0.9], [6.4, 7.4, 7.6, 0, -1.2]], (x, y, z) => { const a = Math.atan2(x, z) * 2.6 + y * 0.24, q = a - Math.floor(a); return y > -3 + 3 * hash(Math.floor(a), 3) && y < 5.2 && q < 0.13 ? 0x561830 : SCARF; }, { n: 10, turn: 18 }));
      // Its end, thrown over the shoulder.
      c.sheet(facet((u, v) => drape(104 + 26 * u - 14 * v, 33 - 21 * v - (v > 0.8 ? 3 * Math.sin(u * Math.PI) : 0), 2.4), 4, 5), 1.4, (u, v) => (v > 0.3 && Math.abs(u - 0.5) < 0.05 ? 0x5c1a30 : SCARF));
    });
    // Curls under the cap, over the ear and down the nape.
    k.clay('curls', { parent: 'm.skull', group: 'm.hair', res: 2.4, soft: 0.5 }, (c) => { for (const s of [1, -1]) for (const [x, y, z, r] of [[5.6, 9.4, 2, 2.1], [6.3, 7.6, -0.6, 2.5], [6.1, 9.6, -3.4, 2.6], [5.6, 5.6, -3.6, 2.7], [4.4, 7.6, -6.2, 3], [3, 4.4, -6.6, 2.8], [1.2, 7, -8, 2.9]]) lump(c, [x * s, y, z], [r, r * 0.95, r], (j, i) => ((i + j) % 4 === 1 ? 0x4a3440 : 0x33242e), 6, 4, x + z); });

    // His right hand, its fingers curled up round the globe: they do the turning.
    const R = BALL / 2.2, C: V3 = [R + 1.3, -4.8, 0];
    k.clay('palm', { parent: 'm.handR', group: 'palm', res: 3, soft: 0.5 }, (c) => c.plate([[-6.4, 1.1, 3], [-4.6, 1.3, 3.2], [-1.6, 1.5, 3], [1.4, 1.6, 2.2]], SKIN.fair, { n: 8, turn: 22.5 }));
    const round = (a: number, side: number, r: number): V3 => { const s = Math.sin(a * DEG); return [-Math.cos(a * DEG) * r, -s * Math.cos(side * DEG) * r, s * Math.sin(side * DEG) * r]; };
    FINGERS.forEach(([side, to], j) => k.clay(`finger${j}`, { parent: 'm.handR', group: `finger${j}`, at: C, res: 3, soft: 0.5 }, (c) => stem(c, [0, 0.36, 0.7, 1].map((q, i) => round(6 + (to - 6) * q, side, R + 0.9 - (i > 2 ? 0.25 : 0))), [1.15, 1.05, 0.95, 0.55], SKIN.fair, { n: 6, steps: 1 })));

    // The world.
    k.pivot('globe', { at: GLOBE, rot: [0, 0, -23] });
    k.clay('ball', { parent: 'globe', group: 'globe', res: 3, soft: 0.5 }, (c) => {
      const maps = LANDS.map((p) => poly(p));
      c.shape([-BALL - 1, -BALL - 1, -BALL - 1, BALL + 1, BALL + 1, BALL + 1], (x, y, z) => Math.hypot(x, y, z) - BALL, (x, y, z) => {
        const lat = Math.asin(Math.max(-1, Math.min(1, y / Math.hypot(x, y, z)))) / DEG, lon = Math.atan2(x, z) / DEG, q = Math.max(0.3, Math.cos(lat * DEG));
        if (lat < -72 || lat > 84) return 0xf4ecd8;
        let near = 99, col = 0;
        maps.forEach((f, i) => { const d = f(lon, lat) * (0.5 + 0.5 * q); if (d < near) { near = d; col = INKS[i]; } });
        return near < 0 ? col : near < 5 ? SHALLOW : OCEAN;
      });
    });

    // Ships crossing the bay, seen from very far off.
    k.clay('hull', { shadow: false, res: 0.7, group: 'fleet' }, (c) => c.profile([[-23, 13], [-20, 2], [-12, -3], [13, -3], [22, 4], [27, 14], [17, 8], [-14, 8]], (x) => Math.abs(x) - 7, 0x6a3a44));
    k.clay('sail', { shadow: false, res: 0.7, group: 'fleet', turn: 0.2 }, (c) => c.sheet((u, v) => [(u - 0.5) * 4, 11 + 40 * v, -14 + 28 * u + 9 * Math.sin(Math.PI * v) * (0.4 + u * 0.6) - 5 * v], 1.8, 0xfdf6e6));
    k.clay('wake', { ink: false, shadow: false, res: 0.5 }, (c) => { c.box(0, 0.4, -58, 3, 1.4, 62, 0.4, 0xeaf6f4); c.box(9, 0.4, -44, 3, 1.4, 30, 0.4, 0xeaf6f4); });
    for (let i = 0; i < SHIPS.length; i++) { k.pivot(`s${i}`, { rot: [0, 90 * SHIPS[i][3], 0], group: `s${i}` }); for (const p of ['hull', 'sail', 'wake']) k.copy(`s${i}.${p}`, p, { parent: `s${i}`, group: `s${i}` }); }

    // Light on the water, where the wind goes over it.
    k.particles({ count: 46, colors: [0xffffff, 0xf4fbf4], center: [-900, SEA + 3, -2500], box: [1700, 2, 900], velocity: [14, 0, 0], size: 9, twinkle: true, glow: 0.4 });
    cloud(k, 'c0', { kind: 'wisp', at: [-420, 560, -1500], w: 760, seed: 2, res: 0.25, colors: [0xefe6e2, 0xddd0d4, 0xc4b6c4] });
    cloud(k, 'c1', { kind: 'wisp', at: [420, 800, -1500], w: 900, seed: 5, res: 0.25, colors: [0xefe6e2, 0xddd0d4, 0xc4b6c4] });
    birds(k, 'b', { at: [-230, 210, -900], n: 5, size: 24, spread: [170, 60, 80], heading: 100 });
  },
  tick(r, time) {
    const t = held(time, DRAWINGS), a = keys(t, LOOKS), breath = wave(t, 4), p = solve([a[0], a[1] + 0.5 * breath, a[2] + 0.6 * breath, a[3], a[4] + 0.5 * breath]);
    strike(r, 'm', POSE, p);
    const shut = [0.1, 0.44, 0.66, 0.74].some((b) => Math.abs(t - b) < 0.009); r.show('m.blink', shut); r.show('m.face', !shut);
    // The globe lies on his palm wherever it goes, and he rolls it round with his fingers: one push, another, and once more later.
    const A = joint(POSE, PLACE, 'handR', [0, -4.6, 0]), B = joint(p, PLACE, 'handR', [0, -4.6, 0]);
    r.move('globe', B[0] - A[0], B[1] - A[1], B[2] - A[2]);
    r.turn('ball', 0, -16 - 95 * ease((t - 0.15) / 0.1) - 165 * ease((t - 0.27) / 0.12) - 100 * ease((t - 0.79) / 0.13), 0);
    // Fingers open to let it slip, then draw it round.
    const push = (at: number, d: number, u: number) => bump(u, at, at + d) - 0.8 * bump(u, at - 0.035, at + 0.01);
    FINGERS.forEach((_f, j) => { const u = t - 0.006 * j; r.turn(`finger${j}`, -17 * (push(0.15, 0.1, u) + push(0.27, 0.12, u) + push(0.79, 0.13, u)), 0, 0); }); r.show('m.handR.s', false);
    const gust = bump(t, 0.5, 0.78);
    r.turn('mantle', 0.6 + 4 * gust + 0.8 * wave(t, 4, 0.2), 0, 0);
    rustle(r, 'w0', t, { beats: 5, amp: 7 + 5 * gust }); rustle(r, 'w1', t, { beats: 6, amp: 7 + 5 * gust });
    SHIPS.forEach(([x, z, gap, way, s, from], i) => {
      const u = (time + from) % 1;
      r.move(`s${i}`, x + way * (u - 0.5) * gap, SEA + 1.5 * wave(time, 4, i * 0.37), z); r.turn(`s${i}`, 0, 0, 3 * wave(time, 3, i * 0.29)); r.scale(`s${i}`, s * smooth(0, 0.07, u) * smooth(1, 0.93, u));
    });
    for (const n of ['hull', 'sail', 'wake', 'tree0', 'tree1']) r.show(n, false);
    flapBirds(r, 'b', t, { n: 5, beats: 16 }); r.move('b', 120 * wave(time, 1), 20 * wave(time, 1, 0.25), 0);
    r.move('c0', 14 * wave(time, 1), 0); r.move('c1', 18 * wave(time, 1, 0.3), 0);
    r.camera(4 * wave(time, 1), 2 * wave(time, 1, 0.3), 0);
  },
  audio: { root: 'D3', scale: 'lydian', space: 0.45, layers: [{ type: 'sea', gain: 0.35, rate: 0.6 }, { type: 'breeze', gain: 0.4 }, { type: 'drone', gain: 0.22, tone: 0.45 }, { type: 'birdsong', gain: 0.1 }], events: [{ type: 'bell', gain: 0.08, every: 16 }, { type: 'whoosh', gain: 0.16, at: 0.5 }] },
});
/** Sails on the bay: [x, z, how far in a loop, way, size, how far along it is at the start]. The first comes out from behind his staff as he looks up. */
const SHIPS = [[-300, -2150, 300, -1, 1.15, 0], [-250, -2560, 190, 1, 1, 0.42], [-620, -2700, 260, -1, 1.1, 0.3], [-1050, -2350, 300, 1, 1.3, 0.55], [-1500, -2600, 300, 1, 1.2, 0.8]] as const;
