/**
 * Four of Wands. The feast has begun without you, come in. Kept from Smith's card: four tall staves with
 * a heavy festoon slung between them and red bows on the outer two; two crowned women, one in white and
 * blue, one in white and wine-red, holding up their bouquets; the grey castle under a clear yellow sky, the
 * humped bridge, and small people dancing behind the edge of the terrace.
 */
import { facet, type Clay, type V3 } from '../../engine/clay';
import { hash, mix, noise } from '../../engine/color';
import { defineScene, ease, held, onCard, wave, type Kit } from '../../engine/kit';
import { cloud, ridge } from '../../models/nature';
import { level, look, person, reach, SKIN, strike, type Place, type Pose } from '../../models/people';
import { at, bloom, bow, bush, garland, leaf, lump, roundTree, SHAPE, spin, spot, stem } from '../../models/plants';
import { wreath } from '../../models/crowns';
import { rustle, wand } from '../../models/regalia';
import { bridge, castle, rampart, tower, WALL } from '../../models/towns';

const LOOP = 12, DRAWINGS = 120, TILT = 6, DEG = Math.PI / 180, WOOD = 0xc94a2c;
const seen = (x: number, y: number, z: number): V3 => onCard(x, y, z, 366, TILT);
const smooth = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const line = (v: number, p: readonly (readonly number[])[]) => { let i = 1; while (i < p.length - 1 && (p[0][0] < p[1][0] ? v > p[i][0] : v < p[i][0])) i++; const [a, b] = [p[i - 1], p[i]], t = Math.max(0, Math.min(1, (v - a[0]) / (b[0] - a[0]))); return a[1] + (b[1] - a[1]) * t; };

// ---- the ground: a terrace, and a garden falling away behind it to the moat and the castle
const FRONT = 6, REAR = -26, FLOOR = seen(0, 24.4, FRONT)[1], EDGE = -112, STEP = FLOOR - 9;
const BRIDGE = -238, CREST = seen(91, 96.5, BRIDGE), KEEP = -430, SPAN = 156;
/** The castle: as wide as on the card, its foot where that leaves it. */
const GROW = 1.7, FOOT = seen(12, 206.6, KEEP - 34)[1] - 120 * GROW;
const garden = (x: number, z: number) => line(z, [[EDGE, STEP], [-146, STEP], [BRIDGE, -21], [-300, -26], [KEEP + 16, FOOT], [KEEP - 90, FOOT - 6], [-900, -330], [-1500, -480]]) - 14 * smooth(34, 14, Math.abs(x - CREST[0] - 6)) * smooth(-150, -180, z) * smooth(-330, -290, z) + 4 * (noise(x / 60, z / 50) - 0.5) * smooth(-150, -200, z);
const ARCH = CREST[1] - garden(-60, BRIDGE) - 3;

// ---- the chain of dancers: over the bridge, down behind the terrace, and off to the left
const GAP = 31, SMALL = 0.33, MANY = 20, KINDS = 4;
const track = (s: number): V3 => { const x = 330 - s, b = Math.abs(x - CREST[0]) / SPAN, z = BRIDGE + 40 * smooth(CREST[0] - SPAN / 2, -70, x), up = b < 0.5 ? garden(-60, BRIDGE) + ARCH * (0.4 + 0.6 * Math.cos(b * Math.PI)) : 0; return [x, b < 0.5 ? up : Math.max(garden(x, z), garden(-60, BRIDGE) + ARCH * 0.4 * smooth(0.72, 0.5, b)), z]; };

// ---- the two women
const STAND = -129;
interface Lady { place: Place; hands: Record<'handL' | 'handR', V3>; bend: Record<'handL' | 'handR', V3>; body: V3; head: V3 }
const tall = (seen(0, 134, STAND)[1] - STEP) / 117;
const LADIES: Record<'b' | 'r', Lady> = {
  b: { place: { at: [seen(-17, 0, STAND)[0], STEP, STAND], rot: [0, 6, 0], scale: tall }, hands: { handR: seen(-26, 138, STAND + 4), handL: seen(3.5, 138, STAND + 5) }, bend: { handR: [-1, 0.2, 0.2], handL: [1, 0.3, 0.2] }, body: [2, -4, 3], head: [6, 10, -4] },
  r: { place: { at: [seen(16, 0, STAND - 3)[0], STEP, STAND - 3], rot: [0, -24, 0], scale: tall }, hands: { handR: seen(16.5, 136, STAND + 8), handL: seen(34, 94, STAND + 10) }, bend: { handR: [-1, 0.1, 0.1], handL: [0.4, -1, -0.3] }, body: [0, 0, 0], head: [8, -14, 6] },
};
const solve = (n: 'b' | 'r', v: readonly number[]): Pose => {
  const L = LADIES[n], s = L.place.scale!, P = L.place.at!, o: Place = { ...L.place, at: [P[0] + v[0], P[1] + v[1], P[2]] };
  let p: Pose = { body: [L.body[0] + v[2], L.body[1] + v[3], L.body[2] + v[4]], head: [L.head[0] + v[5], L.head[1] + v[6], L.head[2] + v[7]], legL: [-3, 0, 3], legR: [2, 0, -3] };
  for (const [h, i] of [['handR', 8], ['handL', 11]] as const) { const q = L.hands[h]; p = reach(p, o, h, [q[0] + v[i] * s, q[1] + v[i + 1] * s, q[2] + v[i + 2] * s], { bend: L.bend[h] }); }
  return p;
};
/** When the bouquets meet. */
const MEET = [0.3, 0.8];
const STILL = Array<number>(14).fill(0), POSE = { b: solve('b', STILL), r: solve('r', STILL) };

/** Cloth wound round her: from edge `top` to edge `low` (height over the angle, 0 = in front, 90 = her left), its folds running along it. */
const HALF = [[38, 6], [33, 12.4], [26, 11.6], [14, 10.8], [4, 13.4], [-8, 15.6], [-30, 18.6], [-58, 22]], DEEP = [[38, 6], [32, 8.6], [24, 10.6], [14, 9.2], [4, 11.4], [-8, 13.4], [-30, 16.4], [-58, 19.4]];
const wound = (c: Clay, a0: number, a1: number, top: (a: number) => number, low: (a: number) => number, folds: number, col: number, lining: number, seed = 1) => {
  const n = Math.round(Math.abs(a1 - a0) / 24), m = folds * 2;
  c.sheet(facet((u, v) => {
    const a = a0 + (a1 - a0) * u, i = Math.round(v * m), t = top(a), y = t + (low(a) - t) * (v + (i & 1 ? 0.32 / m : 0)) + (i > 0 && i < m ? 1.6 * (noise(u * 5 + seed, i * 1.7) - 0.5) : 0), r = (i & 1 ? 1.7 : 0.2) + 0.9 * hash(i, seed) + 1.8 * smooth(-4, -20, y) + 2.6 * smooth(-22, -42, y), g = a * DEG;
    return [Math.sin(g) * (line(y, HALF) + r), y, Math.cos(g) * (line(y, DEEP) + r)];
  }, n, m), 1.3, (u, v, s) => { const q = (v * folds + 0.03 * Math.sin(u * 9 + seed)) % 1; return s < 0 ? lining : q > 0.4 && q < 0.4 + 0.5 / folds && v > 0.06 && hash(Math.floor(v * folds), Math.floor(u * 7), seed) > 0.25 ? mix(col, 0x2a1230, 0.45) : col; });
};

// ---- small people, seen from far away: five parts each
const FOLK = [
  { top: 0xd8402e, skirt: 0xe9e2d6, len: 46, hair: 0x5a3426, arm: 0xe9e2d6 }, { top: 0x5f9a48, skirt: 0xd23a2e, len: 24, hair: 0x33242e, arm: 0x5f9a48 },
  { top: 0xf0e2c0, skirt: 0x5b9cbc, len: 46, hair: 0xc88a3c, arm: 0xf0e2c0 }, { top: 0xb8323a, skirt: 0x8c2a34, len: 26, hair: 0x5a3426, arm: 0xe8c060 }];
const folk = (k: Kit, n: string, i: number) => {
  const F = FOLK[i], S = SKIN.fair, o = { parent: n, group: n, res: 0.95, soft: 0.5, shadow: false };
  k.pivot(n, { scale: SMALL });
  k.clay(`${n}.up`, { ...o, at: [0, 62, 0] }, (c) => {
    c.plate([[-3, 8, 6.4], [12, 8.4, 6.4], [24, 11, 7.4], [30, 9.4, 6.4], [33, 3.6, 3.6], [38, 3.4, 3.4]], (_x, y) => (y > 31 ? S : F.top), { n: 8 });
    lump(c, [0, 43.6, 0.6], [6.4, 8, 7], S, 8, 5); lump(c, [0, 46.6, -1.8], [7.6, 7.4, 7.4], F.hair, 8, 4); if (F.len > 30) lump(c, [0, 38, -5], [6.4, 7.6, 3.6], F.hair, 7, 3);
    if (i !== 1) c.plate([[49, 7.6, 7.6, 0, -1], [51.4, 7, 7, 0, -1]], i === 0 ? 0x6c9a40 : 0xe8c060, { n: 9 });
  });
  k.clay(`${n}.skirt`, { ...o, at: [0, 62, 0] }, (c) => c.sheet(facet((u, v) => { const a = u * 2 * Math.PI, z = Math.round(u * 14) & 1, r = 7.6 + (F.len > 30 ? 13 : 9) * v * (z ? 1 : 0.74); return [Math.sin(a) * r, 3 - (F.len + 3) * v, Math.cos(a) * r * 0.86]; }, 14, 2), 1.6, (_u, v, s) => (s > 0 ? mix(F.skirt, 0x2c1830, 0.45) : v > 0.88 ? mix(F.skirt, 0xffffff, 0.35) : F.skirt)));
  for (const s of [1, -1]) {
    k.clay(`${n}.arm${s > 0 ? 'L' : 'R'}`, { ...o, at: [10 * s, 91, 0] }, (c) => { stem(c, [[0, 0, 0], [17 * s, -1.6, 0.6], [32 * s, 0, 1.4]], [3.6, 3.2, 2.6], F.arm, { n: 6, steps: 1 }); lump(c, [35 * s, 0.4, 1.6], [3.4, 2.8, 2.6], S, 6, 3); });
    k.clay(`${n}.leg${s > 0 ? 'L' : 'R'}`, { ...o, at: [4.6 * s, 60, 0] }, (c) => { stem(c, [[0, 0, 0], [0, -30, 1.4], [0, -57, 0]], [4.4, 3.8, 2.6], i & 1 ? 0xe8d8b0 : S, { n: 6, steps: 1 }); c.plate([[-60, 2.6, 6, 0, 2.6], [-56, 2.4, 3.4, 0, 0.6]], 0x7c3a2c, { n: 6 }); });
  }
};

const GREEN = [0x6aa85a, 0x468a50, 0x306a4a, 0x1f4440] as const, FLOWERS = [0xdc3a32, 0xf4a6a0, 0xfffaf0, 0xf0bc3c];

export default defineScene({
  loop: LOOP,
  build(k) {
    k.tilt(TILT);
    k.hold(DRAWINGS);
    k.sky({ stops: [[-0.4, 0xf8efb4], [-0.05, 0xf7ec9a], [0.16, 0xf5e46e], [0.5, 0xf0d64a], [1, 0xe6bf3c]] });
    k.light({ dir: [-0.65, 0.62, 0.52], tones: 'day', ink: 0.55, area: { r: 250, at: [0, 130, -60] }, fog: { color: 0xf6eaa8, near: 900, far: 3600, max: 0.55 } });
    k.world({ eye: [0, 190, 560], at: [0, 172, -40], fit: [232, 340], yaw: 40, pitch: [-12, 32] });

    // The terrace: smooth sandy flags, petals already on them. Its kerb hides the garden's foot.
    k.land({ rect: [-620, EDGE, 620, 420], cell: 40, texel: 1, height: () => FLOOR, color: (x, z) => {
      const j = Math.floor(z / 70), b = Math.abs(z - Math.round(z / 70) * 70), u = x + j * 52, v = Math.abs(u - Math.round(u / 110) * 110), cx = Math.floor(x / 13), cz = Math.floor(z / 9), px = (cx + 0.2 + 0.6 * hash(cx, cz)) * 13, pz = (cz + 0.2 + 0.6 * hash(cz, cx, 3)) * 9;
      if (hash(cx, cz, 5) < 0.1 && Math.hypot((x - px) * 0.8, z - pz) < 1.3) return FLOWERS[Math.floor(hash(cx, cz, 8) * 3)];
      return b < 0.9 || (v < 0.9 && hash(j, Math.round(u / 110)) > 0.3) ? 0xb0904c : hash(j, Math.floor(u / 110 + 0.5)) > 0.66 ? 0xd2b368 : 0xd9bc72;
    } });
    k.clay('kerb', { res: 0.6, soft: 0.5 }, (c) => { c.box(0, FLOOR - 4, EDGE - 5, 1240, 13, 10, 0, 0xe2c884); c.box(0, FLOOR - 9.5, EDGE - 11, 1240, 4, 8, 0, 0xc6a860); });
    // The garden and the country below.
    k.land({ rect: [-1500, -1500, 1500, EDGE - 8], cell: 14, texel: 2, shade: 0.8, height: garden, color: (x, z) => { const n = noise(x / 90 + 2, z / 34 + 5); return n > 0.62 ? 0x9cb24e : n < 0.34 ? 0xb9b65a : 0xaab552; } });
    k.water({ y: garden(-60, BRIDGE) - 7, rect: [CREST[0] - 60, -340, CREST[0] + 70, -150], colors: [0x3f7f94, 0x5fa3b0, 0xd8eee4], scale: 9 });
    const FAR = -2700, y0 = seen(0, 70, FAR)[1];
    k.land({ rect: [-3200, FAR, 3200, -1400], cell: 44, texel: 6, shade: 0.7, height: (x, z) => y0 + 50 * noise(x / 260 + 4, z / 220), color: (x, z) => { const n = noise(x / 210, z / 130 + 3); return n > 0.62 ? 0xc6bf5c : n < 0.34 ? 0x98a858 : 0xb2b45c; } });
    for (const [i, x, w, s] of [[0, -1500, 2600, 3], [1, 1300, 2900, 6]] as const) ridge(k, `far${i}`, { kind: 'fells', w, h: 95, seed: s, at: [x, y0 - 10, FAR + 60 - 60 * i], colors: [0xc0b08c, 0xa89a8c] });

    // The castle on the far bank, the bridge before it.
        castle(k, 'castle', 'wands-04', { at: [seen(12, 200, KEEP - 34)[0] - 14 * GROW, FOOT, KEEP], scale: GROW, shade: 0.55 });
    // Beyond the picture its wall turns a corner.
    k.clay('east', { at: [seen(12, 200, KEEP - 34)[0] - 14 * GROW, FOOT, KEEP], scale: GROW, shade: 0.55, res: 0.8, soft: 0.5 }, (c) => { rampart(c, [[104, -8, 56], [150, -30, 56], [150, -90, 56]], WALL.grey, 5); tower(c, 102, -8, 15, 68, { n: 8 }); tower(c, 150, -34, 13, 60, { top: 'cone', roof: 15, eave: 1.3, pole: 4 }); });
    bridge(k, 'bridge', { at: [CREST[0], garden(-60, BRIDGE) - 0.5, BRIDGE], w: SPAN, h: ARCH, d: 30, shade: 0.6 });
    const hedge = (i: number, X: number, z: number, w: number, h: number, deck: number) => { const x = seen(X, 60, z)[0]; bush(k, `hedge${i}`, { at: [x, garden(x, z) - 3, z], w, h, d: 24, seed: i + 2, leaf: 11, greens: GREEN, far: true, deck: deck ? [['star', deck, 3.6, i & 1 ? 0x8cc4d8 : 0xe8606a]] : [], shadow: false } as never); };
    hedge(0, 42, -170, 34, 36, 4); hedge(1, 63, -176, 34, 29, 4); hedge(2, 104, -176, 36, 82, 9); hedge(3, -40, -160, 34, 20, 3); hedge(4, -112, -182, 44, 34, 4); hedge(5, 82, -172, 26, 20, 2);

    // Four staves, the festoon slung round behind the inner two, red bows on the outer.
    ([[-73.4, 326, 24.4, FRONT, 4.7], [-45.7, 307, 24.4, REAR, 4.1], [49.2, 306, 24.4, REAR, 4.5], [79.8, 320, 25.4, FRONT, 4.7]] as const).forEach(([X, Y1, , z, thick], i) => {
      const A = seen(X, Y1, z), B = seen(X, 30, z);
      wand(k, `w${i}`, { at: [(A[0] + B[0]) / 2, FLOOR, z], length: A[1] - FLOOR, thick, seed: i * 3 + 2, grip: 0, leaves: i ? 0 : 1, wood: WOOD });
      if (i) k.copy(`w${i}.leaf0`, 'w0.leaf0', { parent: `w${i}`, at: [0, A[1] - FLOOR, 0], rot: [4, i * 70, i & 1 ? 8 : -8], scale: 1.05 });
    });
    const T = seen(0, 300, FRONT), P = ([[-73, 300, FRONT - 3], [-61, 277, -26], [-46, 263, -49], [-20, 254, -53], [3, 250, -53], [27, 253, -53], [49, 262, -49], [67, 280, -26], [80, 296, FRONT - 3]] as const).map(([x, y, z]): V3 => { const q = seen(x, y, z); return [q[0], q[1] - T[1], q[2] - T[2]]; });
    garland(k, 'g', P, { at: T, r: 17, shade: 0.55, leaf: 17, shape: 'leaf', greens: GREEN, wind: 0.6, seed: 4, deck: [['rose', [0.5, 0.5], 10], ['rose', [0.52, -0.55], 11], ['rose', [0.63, 0.1], 7.5], ['rose', [0.26, 0.2], 7], ['rose', [0.72, -0.5], 7, 0xf0a09a], ['rose', [0.42, -0.7], 7, 0xf0a09a], ['orange', [0.34, 0.6], 8], ['orange', [0.77, 0.2], 6], ['star', [0.44, 0.1], 5], ['star', [0.58, 0.7], 5], ['star', [0.68, 0.6], 5], ['grapes', [0.4, -1], 18], ['grapes', [0.78, -0.72], 19]] });
    // Smith's broad vine leaves lying over it.
    k.clay('broad', { parent: 'g', group: 'g', res: 1.2, turn: -0.3, shadow: false }, (c) => { for (const [x, y, a, l] of [[-27, -40, 124, 21], [28, -33, -74, 20], [44, -52, 192, 17], [-15, -61, 170, 15]] as const) {
      const f = spin(spot([x * 1.07, y * 1.07, -FRONT - 53 + 19], [0, 1, 0], [0.1, 0.2, 1]), a);
      leaf(c, f, SHAPE.vine, l, GREEN[0], { edge: GREEN[3], line: 1.1, droop: 0.12, fold: 0.3 });
      for (const [vx, vy] of [[0, 0.82], [0.3, 0.56], [-0.3, 0.56], [0.3, 0.2], [-0.3, 0.2]]) stem(c, [at(f, 0, vy > 0.3 ? l * 0.08 : l * 0.04, 0.9), at(f, vx * l, vy * l, 0.7 + (vx ? 1.4 : 0))], [0.7, 0.45], GREEN[2], { n: 4, steps: 1 });
    } });
    for (const [i, X, Y] of [[0, -73.4, 302], [1, 80, 298]] as const) bow(k, `bow${i}`, { at: seen(X, Y, FRONT + 6.4), w: 22, h: 42, color: 0xd6382e, wind: 1.6 });

    // The dancers.
    for (let i = 0; i < KINDS; i++) folk(k, `d${i}`, i);
    for (let i = KINDS; i < MANY; i++) k.again(`d${i}`, `d${i % KINDS}`, { scale: SMALL });

    // The two women.
    const WHITE = 0xf6f0e6, base = { sex: 'woman' as const, skin: SKIN.fair, face: { mood: 'glad' as const, gaze: true }, hands: { L: 'fist' as const, R: 'fist' as const } };
    const robe = { color: WHITE, len: 60, pleats: 12, lining: 0xb8a8b8 };
    // Her bodice is smooth below the breast: no lone fold in the white.
    const own = Object.create(k) as Kit; own.clay = (n, o, draw) => k.clay(n, o, n === 'b.body.s' ? (c) => { draw(c); c.soft(3, () => c.limb([0, 17, 6.6], [0, 7, 4.8], 2.6, 2.4, WHITE)); } : draw);
    person(own, 'b', POSE.b, { ...LADIES.b.place, ...base, hair: { style: 'curls', color: 0x4a2c26 }, top: { color: WHITE, sleeves: 'none', neck: 'round' }, skirt: robe });
    person(k, 'r', POSE.r, { ...LADIES.r.place, ...base, hair: { style: 'bun', color: 0x6c3424 }, top: { color: WHITE, sleeves: 'none', neck: 'round' }, skirt: robe, hands: { L: 'open', R: 'fist' } });
    const BLUE = 0x62aad0, WINE = 0xa02c36;
    k.clay('b.wrap', { parent: 'b.body', group: 'b.wrap', res: 1.5, turn: 0.3, soft: 0.5 }, (c) => {
      wound(c, 96, -264, (a) => 9 + 25 * Math.sin(a * DEG), (a) => -21 + 26 * Math.sin(a * DEG), 5, BLUE, 0x3a6a94);
      // Its end, thrown over the raised arm and hanging in long pleats.
      c.sheet(facet((u, v) => { const i = Math.round(u * 8), x = 8 + 15 * u; return [x + (i & 1 ? 0.8 : -0.8) * v, 33 + 13 * u - (42 + 20 * u - 5 * (i & 3)) * v, 5.6 + (i & 1 ? 2.4 : -0.6) - 1.2 * u + 0.8 * v]; }, 8, 3), 1.3, (_u, _v, s) => (s > 0 ? 0x3f74a0 : BLUE));
    });
    k.clay('r.wrap', { parent: 'r.body', group: 'r.wrap', res: 1.5, turn: 0.3, soft: 0.5 }, (c) => wound(c, 104, -256, (a) => 25 + 8 * Math.sin(a * DEG), (a) => -30 + 8 * Math.sin((a + 40) * DEG) - 14 * Math.max(0, 1 - Math.abs(a - 12) / 74), 6, WINE, 0x4c1828, 3));
    wreath(k, 'b.crown', { parent: 'b.skull', leaf: 0x4f8a45, flower: 0xf0b8a0 }); wreath(k, 'r.crown', { parent: 'r.skull', leaf: 0x4f8a45, flower: 0xe2563c });
    // Bouquets.
    ([['b', 'handR', 0], ['b', 'handL', 1], ['r', 'handR', 2]] as const).forEach(([n, h, i]) => k.clay(`posy${i}`, { ...level(n, POSE[n], LADIES[n].place, h, [0, -5, 0], [180, 0, [-16, 14, -24][i]]), group: `posy${i}`, scale: 0.82, shade: 0.55, res: 1.5, turn: -0.2, soft: 0.5 }, (c) => {
      for (let j = 0; j < 5; j++) stem(c, [[0, 3, 0], [2.4 * Math.sin(j * 1.3), -7, 2.4 * Math.cos(j * 1.3)]], [0.9, 0.7], GREEN[2], { n: 3, steps: 1 });
      lump(c, [0, -13, 0], [8, 6.6, 8], GREEN[3], 8, 4);
      for (let j = 0; j < 13; j++) { const a = j * 2.4, e = Math.acos(1 - (j + 0.5) / 7.4), d: V3 = [Math.sin(a) * Math.sin(e), -Math.cos(e) * 0.9, Math.cos(a) * Math.sin(e)]; leaf(c, spin(spot([d[0] * 7, -13 + d[1] * 6, d[2] * 7], [d[0], d[1] - 0.2, d[2]], [-d[1], d[0], d[2] + 0.2]), j * 40), SHAPE.leaf, 9.5, GREEN[j % 3], { edge: GREEN[3], line: 0.6, droop: 0.2 }); }
      const kinds = i === 1 ? ['rose', 'rose', 'rose', 'star'] as const : ['star', 'daisy', 'star', 'rose'] as const;
      for (let j = 0; j < 8; j++) { const a = j * 2.4 + i, e = Math.acos(1 - (j + 0.4) / 6), d: V3 = [Math.sin(a) * Math.sin(e), -Math.cos(e), Math.cos(a) * Math.sin(e)]; bloom(c, spot([d[0] * 9.4, -13.4 + d[1] * 8, d[2] * 9.4], [0.2, 1, 0.1], d), kinds[j & 3], j & 1 ? 4.4 : 5.4, { color: j === 5 ? 0xf0a09a : i === 0 && j % 3 === 1 ? 0xf09a4a : i === 2 && j % 3 === 0 ? 0xf2c0c8 : undefined }); }
    }));

    for (let i = 0; i < 10; i++) k.clay(`petal${i}`, { res: 1.6, soft: 0.5, shadow: false, shade: 0.5 }, (c) => c.plate([[-0.4, 2.4, 1.6], [0.4, 2.1, 1.4]], FLOWERS[i % 3], { n: 6 }));

    // Trees beside the castle, a wisp or two of cloud, petals.
    for (const v of [0, 1]) roundTree(k, `tree${v}`, { h: 62, w: v ? 56 : 48, far: true, seed: 3 + v * 4, wind: 0, greens: v ? [0xa3b04a, 0x7f9a44, 0x5a7f44, 0x35553f] : [0x8fa848, 0x6a8f44, 0x4a7442, 0x2c4e3c], group: 'woods', shadow: false, at: v ? [-250, garden(-250, -400) - 14, -400] : [-296, garden(-296, -440) - 14, -440], scale: 1.4 });
    ([[1, 300, -330, 1.3], [0, 352, -370, 1.5], [1, 420, -300, 1.4], [0, -390, -380, 1.5], [1, -470, -340, 1.3], [0, 520, -420, 1.6], [0, -340, -300, 1]] as const).forEach(([v, x, z, s], i) => k.again(`wood${i}`, `tree${v}`, { at: [x, garden(x, z) - 14 * s, z], rot: [0, (i % 5) * 8 - 16, 0], scale: s, group: 'woods' }));
    cloud(k, 'c0', { kind: 'wisp', colors: [0xfffbe8, 0xf3e2a8], at: [-300, 720, -900], w: 520, seed: 3, res: 0.3 }); cloud(k, 'c1', { kind: 'wisp', colors: [0xfffbe8, 0xf3e2a8], at: [420, 980, -1000], w: 640, seed: 7, res: 0.3 });
    k.particles({ count: 54, colors: [0xdc3a32, 0xf4a6a0, 0xfffaf0], center: [0, 170, -40], box: [360, 330, 260], velocity: [5, -21, 0], sway: 13, size: 1.5 });
  },
  tick(r, time) {
    const t = held(time, DRAWINGS);
    // The chain steps on by one set of colours a loop, sixteen skips long.
    const place = (i: number) => track(-60 + (i + t * KINDS) * GAP);
    for (let i = 0; i < MANY; i++) {
      const n = `d${i}`, s = i + t * KINDS, p = place(i), skip = t * 16 + i * 0.5, side = Math.floor(skip) & 1 ? 1 : -1, u = skip - Math.floor(skip), hop = Math.sin(Math.PI * u);
      r.move(n, p[0], p[1] + 5 * SMALL * hop, p[2]); r.turn(n, 0, -16 + 10 * side * hop, 3 * side * hop);
      r.turn(`${n}.skirt`, 4 * hop, 8 * side * hop, -6 * side * hop);
      for (const [q, e] of [['L', 1], ['R', -1]] as const) {
        r.turn(`${n}.leg${q}`, e === side ? -46 * hop : 10 * hop, 0, e === side ? 14 * e * hop : 0);
        const o = place(i - e), dx = Math.abs(o[0] - p[0]) / 2 / SMALL - 10, dy = (o[1] - p[1]) / 2 / SMALL - 9 + 5 * hop;
        r.turn(`${n}.arm${q}`, 0, 0, (e * Math.atan2(dy, dx)) / DEG);
      }
      r.show(n, s * GAP < 700);
    }
    // They sway from foot to foot, each to her own side; twice a loop the bouquets meet and shed petals.
    const B = [...STILL], R = [...STILL], sw = wave(t, 4), late = wave(t, 4, -0.06), beat = 0.5 - 0.5 * Math.cos(16 * Math.PI * t), near = MEET.reduce((q, m) => Math.max(q, 1 - Math.abs(t - m) / 0.07), 0), meet = ease(near), far = 1 - 0.7 * meet;
    B[0] = 3 * sw * far + 1.5 * meet; B[1] = 2 * beat; B[2] = 1.5 * beat; B[3] = 7 * wave(t, 2) * far; B[4] = -6 * sw * far - 3 * meet; B[5] = -4 * meet; B[6] = 8 * wave(t, 2, 0.1) + 14 * meet; B[7] = 6 * late;
    B[8] = 11 * late; B[9] = 3 * beat; B[11] = 4 * late * far + 4 * meet; B[12] = 3.4 * beat + 3 * meet;
    R[0] = -2.8 * sw * far - 1.5 * meet; R[1] = 2 * (1 - beat); R[3] = 6 * wave(t, 2, 0.3) * far; R[4] = 6 * sw * far + 3 * meet; R[5] = -5 * meet; R[6] = -8 * meet; R[7] = -6 * late;
    R[8] = 4 * late * far - 4 * meet; R[9] = 4 * (1 - beat) + 3 * meet; R[11] = -5 * late; R[12] = 7 * (1 - beat);
    for (const [n, v] of [['b', B], ['r', R]] as const) { strike(r, n, POSE[n], solve(n, v)); r.move(n, v[0], v[1], 0); }
    for (const [n, i] of [['b', 0], ['r', 1]] as const) { const shut = [0.17, 0.62, 0.9].some((q) => Math.abs(((t + i * 0.08) % 1) - q) < 0.01); r.show(`${n}.blink`, shut); r.show(`${n}.face`, !shut); look(r, n, meet > 0.3 ? (i ? -1 : 1) : 0, shut); }
    r.turn('b.wrap', 0, 1.5 * late, -0.4 * B[4]); r.turn('b.skirt', 0, 0, 2.4 * late); r.turn('r.skirt', 0, 0, -2.4 * late);
    const age = Math.min(...MEET.map((m) => (((t - m) % 1) + 1) % 1)) * LOOP, O = seen(11, 151, STAND + 12);
    for (let i = 0; i < 10; i++) { const n = `petal${i}`, on = age < 2.6, x = hash(i, 1) - 0.5, y = hash(i, 2), q = 1 - Math.exp(-3 * age); r.show(n, on); if (on) { r.move(n, O[0] + x * 60 * q + 5 * Math.sin(age * 4 + i), O[1] + (14 + 16 * y) * q - 24 * age - 3 * age * age, O[2] + 14 * q * hash(i, 3)); r.turn(n, 160 * age * x + 40 * Math.sin(age * 5 + i), 90 * i, 200 * age * (y - 0.5)); r.scale(n, 1 - ease((age - 2.1) / 0.5)); } }
    for (let i = 0; i < 4; i++) rustle(r, `w${i}`, t, { leaves: 1, beats: 4 + i, amp: 8 });
    r.turn('g', 4.5 * wave(t, 2), 0, 0.9 * wave(t, 3, 0.2));
    r.move('c0', 14 * wave(time, 1), 0); r.move('c1', 18 * wave(time, 1, 0.3), 0);
    r.camera(4 * wave(time, 1), 2 * wave(time, 1, 0.3), 0);
  },
  audio: { root: 'G3', scale: 'major', space: 0.3, layers: [{ type: 'crowd', gain: 0.3 }, { type: 'birdsong', gain: 0.2 }, { type: 'breeze', gain: 0.2 }, { type: 'harp', gain: 0.25 }], events: [{ type: 'bell', gain: 0.2, at: [0.05, 0.55] }, { type: 'laugh', gain: 0.3, at: MEET.map((m) => m + 0.02) }, { type: 'sparkle', gain: 0.25, at: MEET }, { type: 'laugh', gain: 0.42, every: 13 }] },
});
