/**
 * Five of Wands. Five boys, five staves, five ideas of how it should be done, all at once. Kept from
 * Smith's card: every one in colours of his own (ochre and yellow with a head band, red with a brown hat,
 * black with a fur collar, green over red hose, pale blue spots seen from behind), staves crossed over
 * their heads, legs set wide on the brown hilltop, the empty blue sky. Nobody is hurt; nobody listens.
 */
import type { V3 } from '../../engine/clay';
import { hash, noise } from '../../engine/color';
import { defineScene, ease, held, onCard, wave } from '../../engine/kit';
import { cloud, ridge } from '../../models/nature';
import { level, person, reach, SKIN, spot as joint, strike, type Look, type Place, type Pose } from '../../models/people';
import { stem } from '../../models/plants';
import { gem, rustle, wand } from '../../models/regalia';

const LOOP = 10, DRAWINGS = 120, TILT = 7, HILL = 54, DEG = Math.PI / 180;
const seen = (x: number, y: number, z: number): V3 => onCard(x, y, z, 366, TILT);
const smooth = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/** The top of the hill: a little higher at the back, where it breaks off. */
const hill = (x: number, z: number) => HILL + 9 * smooth(-50, -118, z) - 0.055 * Math.max(0, -z - 128) ** 1.5 - 0.0007 * Math.max(0, Math.abs(x) - 90) ** 1.7 - 0.04 * Math.max(0, z - 60) + 5 * (noise(x / 34 + 3, z / 26) - 0.5) * smooth(-88, -112, z);

// ---- the five, from the scan
type Limb = 'handL' | 'handR';
interface Youth {
  place: Place;
  /** Ankles [card x, depth, way the toes point]. */
  L: V3; R: V3;
  /** His staff on the card: head [x, y, depth], foot [x, y, depth]; height on the card of the hand it turns in; thickness. */
  head: V3; foot: V3; hold: number; thick: number;
  /** Hands on it: which, how far up from there, elbow. The other hand: a point on his body or in the scene. */
  grip: readonly (readonly [Limb, number, V3])[]; free?: readonly [Limb, V3, V3, boolean];
  /** Hips [x, y, z] off his place, body [bend, turn, sway], head [down, turn, tip]. */
  stance: readonly number[];
}
const YOUTHS: Record<string, Youth> = {
  a: { place: { at: [seen(-73, 0, -76)[0], HILL + 1, -76], rot: [0, 112, 0], scale: 1.4 }, R: [-90, -62, 100], L: [-28, -88, 95], head: [-73.8, 338, -36], foot: [-42, 160, -92], hold: 227, thick: 4.6,
    grip: [['handR', 0, [0.4, -1, 0.6]]], free: ['handL', [14, 3, -3], [-1, 0, -0.4], true], stance: [0, 0, 0, -10, 12, 9, -6, -36, 0] },
  b: { place: { at: [seen(-22, 0, -52)[0], HILL, -52], rot: [0, 24, 0], scale: 1.37 }, R: [-46, -44, 24], L: [1, -80, 20], head: [96.5, 279, -10], foot: [-45.6, 134, -36], hold: 177, thick: 4.6,
    grip: [['handR', 0, [-0.6, -1, 0.5]], ['handL', 17, [0.8, -0.8, 0.4]]], stance: [0, 0, 0, 9, 6, 13, 0, 16, -10] },
  c: { place: { at: [seen(3, 0, -102)[0], HILL + 12, -102], rot: [0, -22, 0], scale: 1.48 }, R: [-13, -100, -80], L: [10, -112, -24], head: [75, 262, -152], foot: [-73, 202, -96], hold: 233, thick: 4.3,
    grip: [['handR', 0, [-0.2, -0.6, 1]], ['handL', 15, [1, -0.6, 0.6]]], stance: [0, 0, 0, 4, -4, 12, 0, -36, -8] },
  d: { place: { at: [seen(58, 0, -70)[0], HILL + 10, -70], rot: [0, -8, 0], scale: 1.4 }, R: [29, -46, -46], L: [90, -80, 56], head: [55, 309, -42], foot: [-20, 104, -76], hold: 218.6, thick: 4.3,
    grip: [['handR', 0, [-0.8, -1, 0.3]]], free: ['handL', [108, 203, -60], [0.2, -1, -0.4], false], stance: [0, 0, 0, -4, 0, 6, -16, -14, 6] },
  e: { place: { at: [seen(52, 0, 18)[0], HILL - 6, 18], rot: [0, 174, 0], scale: 1.29 }, L: [-2, 30, -96], R: [76, 26, 98], head: [74, 326, -21], foot: [99, 123, 33], hold: 209.6, thick: 4.6,
    grip: [['handR', 0, [0.7, -1, 0.4]]], free: ['handL', [14, 3, 3], [-1, 0.1, 0.4], true], stance: [0, 0, 0, 0, 0, -5, 0, 14, 0] },
};
const NAMES = Object.keys(YOUTHS);
/** A staff as a line in space: where it is held, its lean [toward us, sideways] in degrees, lengths to foot and head. */
const line3 = (y: Youth) => {
  const A = seen(...y.head), B = seen(...y.foot), l = Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]), d = [0, 1, 2].map((i) => (A[i] - B[i]) / l), u = (seen(0, y.hold, (y.head[2] + y.foot[2]) / 2)[1] - B[1]) / (A[1] - B[1]);
  return { at: [0, 1, 2].map((i) => B[i] + (A[i] - B[i]) * u) as unknown as V3, psi: Math.atan2(d[2], d[1]) / DEG, phi: -Math.asin(d[0]) / DEG, low: l * u, l };
};
const STAFF = Object.fromEntries(NAMES.map((n) => [n, line3(YOUTHS[n])]));
/** What moves: staff [x, y, z, sideways, toward us], hips [x, y, z], body (3), head (3), step of the left foot, of the right one. */
const REST = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
const along = (n: string, v: readonly number[]): V3 => { const f = (STAFF[n].phi + v[3]) * DEG, p = (STAFF[n].psi + v[4]) * DEG; return [-Math.sin(f), Math.cos(f) * Math.cos(p), Math.cos(f) * Math.sin(p)]; };
const solve = (n: string, v: readonly number[]): Pose => {
  const y = YOUTHS[n], S = STAFF[n], P = y.place.at!, q = y.stance, s = y.place.scale!, o: Place = { ...y.place, at: [P[0] + v[5] + q[0], P[1] + v[6] + q[1], P[2] + v[7] + q[2]] };
  const d = along(n, v), at = (h: number): V3 => [S.at[0] + v[0] + d[0] * h, S.at[1] + v[1] + d[1] * h, S.at[2] + v[2] + d[2] * h];
  let r: Pose = { body: [q[3] + v[8], q[4] + v[9], q[5] + v[10]], head: [q[6] + v[11], q[7] + v[12], q[8] + v[13]] };
  for (const [side, up] of [['L', v[14]], ['R', v[15]]] as const) {
    const [X, z, toe] = y[side], x = seen(X, 70, z)[0], face = (y.place.rot![1] + (side === 'L' ? 10 : -10)) * DEG, w = Math.sin(toe * DEG);
    r = reach(r, o, `foot${side}`, [x + 9 * up * w, hill(x, z) + 5.4 * s + 7 * up, z + 3 * up * Math.cos(toe * DEG)], { bend: [Math.sin(face) + 0.5 * w, 0.2, Math.cos(face) + 0.3 * Math.cos(toe * DEG)] });
    r = { ...r, [`foot${side}`]: level(n, r, o, `shin${side}`, [0, 0, 0], [12 * up, toe, 0]).rot };
  }
  for (const [hand, h, bend] of y.grip) r = reach(r, o, hand, at(h), { grip: d, bend });
  if (y.free) { const [hand, to, bend, own] = y.free; r = reach(r, o, hand, own ? joint(r, o, 'body', to) : seen(...to), { bend }); }
  return r;
};
/** Where his staff goes with that: a staff in one hand follows the hand to the last inch, so the grip never slips. */
const carried = (n: string, v: readonly number[], pose: Pose): V3 => {
  const y = YOUTHS[n], S = STAFF[n], P = y.place.at!, q = y.stance;
  if (y.grip.length > 1) return [v[0], v[1], v[2]];
  const h = joint(pose, { ...y.place, at: [P[0] + v[5] + q[0], P[1] + v[6] + q[1], P[2] + v[7] + q[2]] }, y.grip[0][0], [0, -4.6, 0]);
  return [h[0] - S.at[0], h[1] - S.at[1], h[2] - S.at[2]];
};
const HOME = Object.fromEntries(NAMES.map((n) => [n, solve(n, REST)]));

// ---- the scuffle
type Move = Partial<Record<'x' | 'y' | 'z' | 'side' | 'lean' | 'hx' | 'hy' | 'hz' | 'bend' | 'turn' | 'sway' | 'nod' | 'look' | 'tip' | 'left' | 'right', number>>;
const KEYS = ['x', 'y', 'z', 'side', 'lean', 'hx', 'hy', 'hz', 'bend', 'turn', 'sway', 'nod', 'look', 'tip', 'left', 'right'] as const;
/** How each of them winds up, how he strikes through, and how a blow on his staff throws him. `side` turns the head of the staff to the left, `lean` toward us. */
const WAYS: Record<string, { wind: Move; through: Move; thrown: Move }> = {
  a: { wind: { x: -15, y: 8, z: 6, side: 24, lean: 6, hx: -7, hy: -3, bend: -7, turn: 8, sway: 5, nod: -4, left: 1 }, through: { x: 6, y: -4, z: -12, side: -9, lean: 4, hx: 7, hy: -3, bend: 10, turn: -8, nod: 6 }, thrown: { x: -8, y: 2, side: 15, hx: -7, bend: -10, sway: 4, nod: -8, look: 14 } },
  b: { wind: { x: -8, y: -11, side: -17, lean: 4, hx: -5, hy: -2, bend: 10, turn: -10, nod: 4 }, through: { x: 4, y: 9, side: 9, hx: 4, hy: 3, bend: -9, turn: 8, nod: -8, right: 0.5 }, thrown: { x: -7, y: -5, side: 9, lean: -6, hx: -6, hy: -3, bend: -4, sway: 5, nod: -8, tip: 6 } },
  c: { wind: { x: 15, y: 6, z: -4, hx: 5, bend: -5, turn: 14, sway: -5, nod: -6 }, through: { x: -17, y: -6, z: 14, hx: -5, hy: -2, bend: 7, turn: -12, sway: 4, nod: 4 }, thrown: { x: 5, y: -8, side: 11, hx: 5, hy: -4, bend: 5, nod: 12, tip: -8 } },
  d: { wind: { x: 3, y: 15, z: 4, side: -24, lean: -8, hy: 2, bend: -6, turn: -10, sway: -4, nod: -4, right: 0.8 }, through: { x: -5, y: -7, z: 24, side: 9, lean: 8, hx: -4, hy: -4, hz: 6, bend: 12, turn: 10, nod: 12 }, thrown: { x: 5, y: 4, side: -8, hx: 5, bend: -7, nod: -8, tip: 6 } },
  e: { wind: { x: 9, y: 6, z: 6, side: -23, lean: 8, hx: 8, hy: -2, bend: -5, turn: -10, sway: -5, right: 1 }, through: { x: -7, y: -5, z: -4, side: 9, lean: -5, hx: -6, hy: -4, bend: 8, turn: 9, sway: 5, nod: 6 }, thrown: { x: 9, y: 3, side: -16, hx: 7, bend: -5, turn: -8, sway: -5, tip: -6 } },
};
/** Who strikes whom, when (in drawings), how hard. No two blows are the same time apart. */
const BLOWS: [at: number, from: string, on: string, force: number][] = [
  [21, 'a', 'c', 1], [36, 'e', 'b', 1], [48, 'c', 'a', 0.9], [63, 'd', 'b', 1],
  [77, 'b', 'e', 1.1], [92, 'a', 'c', 1.15], [104, 'e', 'b', 0.7], [110, 'b', 'e', 0.6]];
/** Seconds since a blow (or until it), the short way round the loop. */
const since = (t: number, at: number) => ((((t - at / DRAWINGS + 0.5) % 1) + 1) % 1 - 0.5) * LOOP;
const moves = (n: string, t: number): number[] => {
  const v = [...REST], add = (m: Move, w: number) => { if (w) KEYS.forEach((key, i) => { v[i] += (m[key] ?? 0) * w; }); };
  for (const [at, from, on, force] of BLOWS) {
    const d = since(t, at), W = WAYS[n];
    if (from === n) {
      const short = force < 0.8 ? 0.42 : 1; // the last two come quick, one on the other
      add(W.wind, force * ease((d / short + 1.15) / 0.75) * (1 - ease((d + 0.22) / 0.2)));
      add(W.through, force * ease((d + 0.18) / 0.2) * (1 - ease((d - 0.12) / 0.75)));
      add(W.thrown, 0.35 * force * (d > 0 ? Math.sin(Math.min(Math.PI, d * 5.2)) : 0)); // his own arm feels it too
    }
    if (on === n && d > -0.01) { const s = Math.min(1, 0.15 + d / 0.09); add(W.thrown, force * s * (d < 0.15 ? 1 : Math.exp(-(d - 0.15) * 3.2) * Math.cos((d - 0.15) * 4.2)) * (1 - ease((d - 0.9) / 0.4))); }
  }
  // Never quite still: weight from foot to foot, breath.
  const i = NAMES.indexOf(n), c = 3 + (i % 3);
  add({ hx: 1.6, x: 1.4, sway: -1.2, side: 1.6 }, wave(t, c, i * 0.31)); add({ hy: -1.2, y: -0.8, bend: 1.4 }, 0.5 + 0.5 * wave(t, c * 2, i * 0.17));
  return v;
};

/** Wood does not pass through wood: [in front, behind, which of them gives way]. */
const PAIRS = [['a', 'c', 'a'], ['e', 'b', 'e'], ['b', 'd', 'd']] as const, APART = 9.6;
/** Where two staves cross as we see them: the point, and how far the front one is ahead. */
const crossing = (a: string, va: readonly number[], b: string, vb: readonly number[]): [V3, number] | undefined => {
  const A = STAFF[a], B = STAFF[b], d = along(a, va), e = along(b, vb), P = [0, 1, 2].map((i) => A.at[i] + va[i]), Q = [0, 1, 2].map((i) => B.at[i] + vb[i]), k = d[0] * e[1] - d[1] * e[0], X = Q[0] - P[0], Y = Q[1] - P[1], s = (X * e[1] - Y * e[0]) / k, u = (X * d[1] - Y * d[0]) / k;
  return s < -A.low || s > A.l - A.low || u < -B.low || u > B.l - B.low ? undefined : [[P[0] + d[0] * s, P[1] + d[1] * s, P[2] + d[2] * s], P[2] + d[2] * s - Q[2] - e[2] * u];
};
const scuffle = (t: number): Record<string, number[]> => {
  const all = Object.fromEntries(NAMES.map((n) => [n, moves(n, t)]));
  for (const [a, b, soft] of PAIRS) { const c = crossing(a, all[a], b, all[b]); if (c && c[1] < APART) all[soft][2] += (APART - c[1]) * (soft === a ? 1 : -1); }
  return all;
};
const MEET = BLOWS.map(([at, from, on]) => { const all = scuffle(at / DRAWINGS); const S = STAFF[from], d = along(from, all[from]), tip = S.l - S.low - 8; return crossing(from, all[from], on, all[on])?.[0] ?? ([0, 1, 2].map((i) => S.at[i] + all[from][i] + d[i] * tip) as unknown as V3); });

const RED = 0xd83a2c, OCHRE = 0xc09c44, YELLOW = 0xf0da78, TAN = 0xdcbc7c, GREEN = 0x5f9140, LILAC = 0xcfc6da, BLUE = 0x6fa8cc, BLACK = 0x35303f, DARK = 0x33242e;
const dots = (u: number, v: number) => { const j = Math.floor(v / 7), x = u / 9.4 + (j & 1) * 0.5, i = Math.floor(x); return Math.hypot((x - i - 0.5) * 1.34, v / 7 - j - 0.5) < 0.36 ? BLUE : LILAC; };
const LOOKS: Record<string, Look> = {
  a: { skin: SKIN.fair, face: { mood: 'stern' }, hair: { style: 'curls', color: DARK }, top: { color: OCHRE, sleeve: YELLOW, sleeves: 'tight', belt: 0x6a4a2a }, skirt: { color: OCHRE, len: 14.5, pleats: 11, flare: 2.1, lining: 0x5e4526, paint: (u, v) => { const q = (((u * 11) % 1) - 0.5) * 2; return q > 0.24 && q < 0.7 && v > 0.42 && v < 0.93 ? 0x5a4030 : OCHRE; } }, legs: { color: RED, shoe: 'boot', shoeColor: 0xdcba62 }, hands: { L: 'fist', R: 'fist' } },
  b: { skin: SKIN.fair, face: { mood: 'stern' }, hair: { style: 'short', color: 0x4a2c26 }, top: { color: RED, sleeves: 'tight', cuff: 0xb02a26 }, skirt: { color: RED, len: 21, pleats: 10, flare: 1.4, lining: 0x7c1f24 }, legs: { color: TAN, shoe: 'shoe', shoeColor: 0x4f9060 }, hands: { L: 'fist', R: 'fist' } },
  c: { skin: SKIN.warm, face: { mood: 'stern' }, hair: { style: 'curls', color: DARK }, top: { color: BLACK, sleeve: YELLOW, sleeves: 'tight' }, skirt: { color: BLACK, len: 23, pleats: 9, flare: 1.5, lining: 0x1f1a28 }, legs: { color: TAN, shoe: 'boot', shoeColor: 0xc8362c }, hands: { L: 'fist', R: 'fist' } },
  d: { skin: SKIN.fair, face: { mood: 'stern' }, hair: { style: 'bob', color: 0xa8702f }, top: { color: GREEN, sleeve: LILAC, sleeves: 'tight', neck: 'round', trim: 0xe0c060 }, skirt: { color: GREEN, len: 23, pleats: 11, flare: 1.6, lining: 0x33502c }, legs: { color: RED, shoe: 'shoe', shoeColor: 0xe6c868 }, hands: { L: 'open', R: 'fist' } },
  e: { skin: SKIN.fair, face: { mood: 'calm' }, hair: { style: 'curls', color: DARK }, top: { color: LILAC, sleeve: YELLOW, sleeves: 'tight', paint: (x, y, z) => dots(Math.atan2(x, z) * 9, y) }, skirt: { color: LILAC, len: 13, pleats: 10, flare: 1.7, lining: 0x7d7290, paint: (u, v) => { const p = u * 10, q = ((p % 1) - 0.5) * 2, o = Math.floor(p) & 1; return q > 0 && Math.hypot((q - 0.5) * 10, (v - (o ? 0.5 : 0.76)) * 18) < 2.5 ? BLUE : LILAC; } }, legs: { color: 0xd0a850, shoe: 'shoe', shoeColor: 0xb8402c }, hands: { L: 'fist', R: 'fist' } },
};

export default defineScene({
  loop: LOOP,
  build(k) {
    k.tilt(TILT);
    k.hold(DRAWINGS);
    k.sky({ stops: [[-0.4, 0xc2e6ea], [-0.02, 0xaedcea], [0.2, 0x8ccde4], [0.55, 0x68b8d8], [1, 0x4c9ec8]] });
    k.light({ dir: [-0.36, 0.64, 0.68], tones: 'day', ink: 0.55, area: { r: 230, at: [0, 130, -40] }, fog: { color: 0xb8e0ea, near: 800, far: 3200, max: 0.6 } });
    k.world({ eye: [6, 186, 560], at: [4, 176, -30], fit: [250, 350], yaw: 40, pitch: [-12, 32] });

    // The hilltop: trodden brown earth under their feet, thin grass toward us.
    k.land({ rect: [-620, -330, 620, 420], cell: 6, texel: 1, height: hill, color: (x, z) => {
      const u = x * 0.96 + z * 0.3, v = z + 13 * noise(x / 60, z / 40) - 0.04 * x, j = Math.floor(v / 7), a = hash(j, Math.floor((u + 41 * hash(j, 3)) / 38)), f = (u + 41 * hash(j, 3)) / 38 % 1, earth = z + 46 * (noise(x / 110 + 4, z / 50) - 0.5) + 74 * (noise(x / 80 + 2, z / 12) - 0.5) < 52;
      if (earth && a > 0.62 && Math.abs(f) > 0.12 && Math.abs(f) < 0.86 && v / 7 - j < 0.17) return 0x5c3a3a;
      const n = noise(x / 44 + 8, z / 15), g = noise(x / 90 + 1, z / 34 + 3);
      // A few pen strokes of dry grass, three blades together, thinning out toward us.
      if (!earth) { const cx = Math.floor(x / 17), cz = Math.floor(z / 11), dx = x - (cx + 0.3 + 0.4 * hash(cx, cz)) * 17, dz = (cz + 0.8) * 11 - z; if (hash(cx, cz, 7) < 0.34 - 0.0011 * z && dz > 0 && dz < 5.4 && [-2.6, 0, 2.4].some((b, i) => Math.abs(dx - b * (0.5 + dz * 0.2)) < 0.55 && dz < 5.4 - 1.5 * (i & 1))) return g > 0.52 ? 0x6c8a40 : 0x9c8440; }
      return earth ? (n > 0.62 ? 0xa65a3c : n < 0.3 ? 0x7e6460 : 0xbb7048) : g > 0.52 ? 0x9cae54 : 0xc8b25a;
    } });
    const FAR = -2700, y0 = seen(0, 62, FAR)[1];
    k.land({ rect: [-3000, FAR, 3000, 100], cell: 40, texel: 5, shade: 0.7, height: (x, z) => y0 + 50 * noise(x / 260 + 4, z / 220), color: (x, z) => { const n = noise(x / 210, z / 130 + 3); return n > 0.62 ? 0xb4bf74 : n < 0.34 ? 0x86a068 : 0x9cb06a; } });
    for (const [i, x, w, s] of [[0, -1500, 2600, 3], [1, 1300, 2900, 6]] as const) ridge(k, `far${i}`, { kind: 'fells', w, h: 95, seed: s, at: [x, y0 - 10, FAR + 60 - 60 * i], colors: [0x8fb0b8, 0x7ba2b0] });

    // The staves: one sprig, copied.
    NAMES.forEach((n, i) => {
      const S = STAFF[n], w = `w${n}`;
      wand(k, w, { at: S.at, rot: [S.psi, 0, S.phi], length: S.l, thick: YOUTHS[n].thick, seed: i + 3, grip: S.low, leaves: i ? 0 : 1, wood: [0xa94a2c, 0x9c4028, 0x8f3c2a, 0xa5482f, 0xb2512f][i] });
      ([[0, 0], [0.13, -1], [n === 'e' ? 0.35 : 0.27, 1], [0.38, -1]] as const).slice(0, n === 'b' ? 1 : 4).forEach(([h, s], j) => { if (i || j) k.copy(`${w}.leaf${j}`, 'wa.leaf0', { parent: w, at: [s * 4, S.l - S.low - S.l * h, s ? 1.6 : 0], rot: [6, s * 12, s ? -56 * s : 8], scale: s ? 0.62 : 0.8, shadow: false }); });
    });
    for (const n of NAMES) person(k, n, HOME[n], { ...YOUTHS[n].place, ...LOOKS[n] });
    // Fingers closed round the staves: they are as thick as a fist.
    for (const n of NAMES) YOUTHS[n].grip.forEach(([hand, h], g) => k.clay(`hold${n}${g}`, { parent: `w${n}`, group: `hold${n}${g}`, res: 2, soft: 0.5 }, (c) => {
      const s = n === 'c' || n === 'd' ? 1 : -1, R = YOUTHS[n].thick * 0.98 + 0.9, col = LOOKS[n].skin!;
      for (let j = 0; j < 4; j++) { const y = h + (j - 1.5) * 2.75, P = (a: number, r: number): V3 => [Math.sin(a * DEG) * r * s, y + (hand === 'handL' ? 1 : -1) * a * 0.008, Math.cos(a * DEG) * r]; stem(c, [P(118, R + 0.7), P(62, R + 0.7), P(8, R + 0.3), P(-44 + 8 * Math.abs(j - 1.2), R)], [1.5, 1.6, 1.45, 1], col, { n: 6, steps: 1 }); }
    }));
    // Head band, hat, fur collar, slashed sleeve: what tells one from the other.
    const on = (n: string, j: string) => ({ parent: `${n}.${j}`, group: n, soft: 0.5 });
    k.clay('band', { parent: 'a.skull', group: 'a.hair', res: 2.6, soft: 0.5 }, (c) => c.at([0, 11.6, -0.6], [-10, 0, 0], () => c.plate([[-1.3, 8.5, 9.6], [1.3, 8.5, 9.6]], 0xfaf2e2, { n: 12, turn: 15 })));
    k.clay('hat', { parent: 'b.skull', group: 'hat', at: [0, 11.4, -0.6], rot: [-9, 0, 5], res: 2.2, soft: 0.5, turn: 0.2, shadow: false }, (c) => {
      const H = 0x9a5a38;
      c.plate([[0, 8, 9.2], [4, 7.8, 8.8], [7.6, 6.6, 7.4, 0, -0.4], [9, 3.4, 4.2, 0, -0.6]], (_x, y) => (y < 2 ? 0x5a3028 : H), { n: 10 });
      c.sheet((u, v) => { const a = u * 2 * Math.PI, r = 7 + 7.2 * v; return [Math.sin(a) * r * 0.96, 0.6 + (v * v) * (2.4 * Math.sin(a) ** 2 - 1.6), Math.cos(a) * (r + 1.4)]; }, 1.1, (_u, _v, s) => (s > 0 ? H : 0x6c3a2c));
    });
    k.clay('collar', { ...on('c', 'body'), res: 1.8, turn: 0.2 }, (c) => { for (let i = 0; i < 13; i++) { const a = (i / 13) * 2 * Math.PI, s = Math.sin(a), z = Math.cos(a); c.at([s * 9.4, 31 - 2.2 * z, z * 7.4], [z * 28, 0, -s * 28], () => c.plate([[-6.4, 0.3, 0.3], [-2, 2.4, 1.6], [2.6, 3, 2.2], [4.4, 1.6, 1.4]], i % 3 ? 0xc09a58 : 0x9a7642, { n: 6 })); } });
    for (const s of ['L', 'R']) {
      k.clay(`cape${s}`, { ...on('c', `arm${s}`), res: 1.7 }, (c) => c.plate([[-10, 6.2, 6.4], [-5, 5.8, 6.2], [1, 5, 5.4], [4.4, 2.4, 3.2]], BLACK, { n: 7 }));
      k.clay(`wing${s}`, { ...on('d', `arm${s}`), res: 1.7 }, (c) => c.plate([[-4.6, 5.4, 5.6], [0, 5, 5.4], [3.8, 2.6, 3.4]], (_x, y) => (y < -3.2 ? 0x2f4a2a : GREEN), { n: 7 }));
      k.clay(`cuff${s}`, { ...on('e', `arm${s}`), res: 1.7 }, (c) => c.plate([[-3.6, 5.2, 5.4], [0, 4.9, 5.3], [3.6, 2.6, 3.4]], LILAC, { n: 7 }));
    }
    const slashed = (_x: number, y: number, z: number) => (((y + z * 0.9) / 4.6) % 1 + 1) % 1 < 0.42 ? 0xd2b060 : BLACK;
    k.clay('slashA', { ...on('d', 'armL'), res: 1.8 }, (c) => c.plate([[-19, 3.8, 4.2], [-12, 4.6, 5], [-5, 4.8, 5]], slashed, { n: 7 })); k.clay('slashB', { ...on('d', 'foreL'), res: 1.8 }, (c) => c.plate([[-16, 2.8, 3.1], [-8, 3.9, 4.2], [1, 4.1, 4.5]], slashed, { n: 7 }));
    // Green half boots, turned down at the top.
    for (const s of ['L', 'R']) k.clay(`boot${s}`, { ...on('b', `shin${s}`), res: 1.8 }, (c) => { c.plate([[-28.6, 3.4, 4], [-21, 3.7, 4.3, 0, -0.4], [-17, 4.2, 4.8, 0, -0.5]], 0x4f9060, { n: 8 }); c.plate([[-19.4, 5, 5.6, 0, -0.5], [-15.6, 4.7, 5.3, 0, -0.5]], 0x3a7050, { n: 7, turn: 10 }); });
    // Under the skirts of his jacket: breeches of the same stuff.
    for (const s of ['L', 'R']) k.clay(`breech${s}`, { ...on('e', `leg${s}`), res: 1.6 }, (c) => c.plate([[-8, 7.9, 7.9], [-3, 8.9, 8.8], [2, 8.9, 8.9], [6, 6.4, 6.6]], (x, y, z) => dots(Math.atan2(x, z) * 9 + 2, y + 2), { n: 9 }));
    k.clay('belt', { ...on('e', 'body'), res: 1.6 }, (c) => c.plate([[2.4, 10.7, 9], [4.8, 10.3, 8.7]], 0x8a7fa4, { n: 10, turn: 18 }));
    for (let i = 0; i < 6; i++) k.clay(`chip${i}`, { res: 1.4, soft: 0.5, shadow: false }, (c) => { if (i < 4) c.box(0, 0, 0, 2, 5 + 3.4 * hash(i, 3), 1.6, 0, i % 2 ? 0xf0c890 : 0xd8925c); else c.plate([[-4, 0.3, 0.3], [-1, 2.4, 0.5], [1.4, 2, 0.5], [4.4, 0.2, 0.2]], i & 1 ? 0x5f9a3c : 0x7cb24c, { n: 6 }); });
    for (const i of [0, 1, 2]) k.clay(`dust${i}`, { res: 1.2, soft: 1, ink: 'soft', shadow: false, shade: 0.5 }, (c) => { for (const [x, y, z, q] of [[0, 0, 0, 1], [4.6, -0.4, 1, 0.66], [-4.2, -0.6, 0.6, 0.55]]) c.at([x, y, z], [0, 40 * i, 0], () => gem(c, [[-1.4 * q, 2.4 * q, 2.2 * q], [0.4 * q, 4.4 * q, 3.6 * q], [2.4 * q, 3.4 * q, 2.8 * q], [3.8 * q, 0]], 8, 0xd4a482)); });
    cloud(k, 'c0', { kind: 'wisp', at: [-260, 700, -900], w: 520, seed: 3, res: 0.3 }); cloud(k, 'c1', { kind: 'wisp', at: [420, 980, -1000], w: 640, seed: 7, res: 0.3 });
  },
  tick(r, time) {
    const t = held(time, DRAWINGS);
    const all = scuffle(t);
    NAMES.forEach((n, i) => {
      const v = all[n];
      const pose = solve(n, v);
      strike(r, n, HOME[n], pose); r.move(n, v[5], v[6], v[7]);
      r.move(`w${n}`, ...carried(n, v, pose)); r.turn(`w${n}`, v[4], 0, v[3]);
      r.scale(`${n}.skirt`, 1 + 0.012 * Math.hypot(v[5], v[7]) + 0.04 * Math.max(v[14], v[15]));
      rustle(r, `w${n}`, t, { leaves: n === 'b' ? 1 : 4, beats: 5 + (i % 3), amp: 9 });
      if (n !== 'e') { const shut = [0.13, 0.61].some((b) => Math.abs(((t + i * 0.19) % 1) - b) < 0.01); r.show(`${n}.blink`, shut); r.show(`${n}.face`, !shut); }
    });
    // Splinters fly from the last blow; dust from the foot that was set down with it.
    let last = 0, age = 9;
    BLOWS.forEach((b, i) => { const d = since(t, b[0]), s = d < -0.001 ? d + LOOP : d; if (s < age) { age = s; last = i; } });
    const p = MEET[last], who = BLOWS[last][1];
    for (let i = 0; i < 6; i++) { // four splinters, two torn leaves that take their time
      const leaf = i > 3, n = `chip${i}`, on = age > 0.02 && age < (leaf ? 1.3 : 0.75), x = hash(i, last, 1) - 0.5, y = hash(i, last, 2);
      r.show(n, on); if (!on) continue;
      if (leaf) r.move(n, p[0] + x * 60 * age + 9 * Math.sin(age * 6 + i), p[1] + 22 * age - 52 * age * age, p[2] + 10 + 12 * age); else r.move(n, p[0] + x * 150 * age, p[1] + (45 + 60 * y) * age - 200 * age * age, p[2] + 8 + 50 * y * age);
      r.turn(n, 500 * age * x, 0, (leaf ? 260 : 700) * age * (y - 0.4) + 60 * i); r.scale(n, leaf ? 1.25 * (1 - ease((age - 0.9) / 0.4)) : 1.2);
    }
    const foot = YOUTHS[who], [X, z] = who === 'a' ? foot.L : foot.R, x = seen(X, 70, z)[0];
    for (const i of [0, 1, 2]) { const n = `dust${i}`, on = age < 0.75 - 0.1 * i; r.show(n, on); if (on) { r.move(n, x + [15, -13, 5][i] * (1 + age * 0.9), hill(x, z) + 1 + 13 * age, z + [1, 4, 9][i]); r.scale(n, (0.8 + 3 * age) * (1 - 1.1 * age * age) * [1.1, 0.85, 0.65][i]); } }
    r.move('c0', 14 * wave(time, 1), 0); r.move('c1', 18 * wave(time, 1, 0.3), 0);
    r.camera(4 * wave(time, 1), 2 * wave(time, 1, 0.3), 0);
  },
  audio: { root: 'E3', scale: 'dorian', space: 0.25, layers: [{ type: 'breeze', gain: 0.35 }, { type: 'crowd', gain: 0.25 }, { type: 'drone', gain: 0.15, tone: 0.4 }], events: [{ type: 'knock', gain: 0.7, at: BLOWS.map(([at]) => at / DRAWINGS) }, { type: 'whoosh', gain: 0.2, at: BLOWS.slice(0, 6).map(([at]) => at / DRAWINGS - 0.045) }, { type: 'footstep', gain: 0.28, at: BLOWS.filter((b) => b[3] >= 1).map(([at]) => at / DRAWINGS + 0.008) }] },
});
