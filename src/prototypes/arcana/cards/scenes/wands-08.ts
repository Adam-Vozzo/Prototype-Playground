/**
 * Eight of Wands. Eight budding staves hang slantwise in an empty sky and hum. They draw back, shoot away over the river one after the
 * other, and the next eight are already there: they come out of the upper left at full speed, brake at the last moment, quiver and hang.
 * Below, everything answers: light runs through the combed grass, the river is streaked, the trees bow, birds go up. Kept from Smith's
 * card: nobody anywhere, the very low horizon, the hill with the little house on it, the river, the yellow banks.
 */
import { type Clay, type V3 } from '../../engine/clay';
import { hash, noise } from '../../engine/color';
import { defineScene, held, keys, onCard, wave } from '../../engine/kit';
import { birds, cloud, turf, tuft, winding } from '../../models/nature';
import { kite } from '../../models/places';
import { roundTree } from '../../models/plants';
import { rustle, wand } from '../../models/regalia';
import { castle } from '../../models/towns';

const LOOP = 8, DRAWINGS = 64, TILT = -11, RAD = Math.PI / 180;
const at = (x: number, y: number, z: number): V3 => onCard(x, y, z, 366, TILT);
const clamp = (v: number) => Math.max(0, Math.min(1, v)), smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

// ---- the land, read off the picture: a plain, the river across it, and hills rising to a low horizon
const PLAIN = -22;
const RISE = [[-1200, 11.2], [-1500, 17], [-1900, 23], [-2500, 29], [-3400, 33]].map(([z, y]) => [z, at(0, y, z)[1]]);
const river = winding([[-2400, -1120, 150], [-1200, -1040, 150], [-300, -1010, 140], [60, -1010, 130], [230, -1080, 118], [330, -1300, 105], [420, -1560, 95], [700, -1800, 110], [1500, -2000, 150], [2600, -2300, 180]]);
/** Hills: where their top shows in the picture, how far off, and their breadth and depth. */
const HILLS = ([[-80, 58, -1720, 76, 130], [-92, 49, -1760, 300, 190], [-34, 41, -1900, 230, 200], [78, 38, -2700, 130, 150], [100, 38.5, -2700, 150, 160], [-190, 50, -2000, 300, 220], [220, 47, -2500, 380, 240]] as const).map(([x, y, z, w, d]) => { const p = at(x, y, z); return { x: p[0], z, h: p[1], w, d }; });
const plain = (z: number): number => { if (z > -1200) return PLAIN; let i = 0; while (i < RISE.length - 2 && z < RISE[i + 1][0]) i++; const [a, b] = [RISE[i], RISE[i + 1]], t = clamp((z - a[0]) / (b[0] - a[0])); return a[1] + (b[1] - a[1]) * t; };
const land = (x: number, z: number): number => {
  const y = plain(z); if (z > -1150) return y + 5 * (noise(x / 120 + 3, z / 90) - 0.5);
  let m = y; for (const h of HILLS) m = Math.max(m, y + (h.h - y) * Math.exp(-(((x - h.x) / h.w) ** 2) - ((z - h.z) / h.d) ** 2));
  return m;
};
/** The ground that shows at a point of the picture; just above a crest, the nearest place on it. */
const spot = (x: number, y: number): V3 => { let best: V3 = [0, 0, 0], gap = 1e9; for (let z = -560; z > -2900; z -= 12) { const p = at(x, y, z), h = land(p[0], z), g = (p[1] - h) / (760 - z); if (g < gap) { gap = g; best = [p[0], h, z]; } if (g <= 0) break; } return best; };

// ---- the staves: butt and tip in the picture (the butt lies outside it), and how far from us
const THICK = 4.9, LONG = 262;
const STAVES = ([[-103, 328, 85, 255, -40], [-103, 300, 91, 227, 12], [-103, 276, 77, 208, -52], [-103, 245, -3, 204, 26], [-103, 192, 64, 132, 14], [-103, 171, 80, 101, 20], [-103, 114, 71, 50, 50], [-103, 82, 64, 17, 66]] as const).map(([x0, y0, x1, y1, z]) => {
  const a = at(x0, y0, z), b = at(x1, y1, z), l = Math.hypot(b[0] - a[0], b[1] - a[1]), size = (760 - z) / 760;
  return { tip: b, pitch: Math.atan2(b[1] - a[1], b[0] - a[0]) / RAD, size, l };
});
/** Its whole way, at every 20 units from where it hangs: aside, up, back, pitch, yaw. It comes in straight and leaves levelling out over the land. */
const STEP = 20, BACK = 90, ON = 170;
const WAY = STAVES.map(({ tip, pitch }) => {
  const level = Math.max(110, Math.min(900, (tip[1] - PLAIN - 16) * 5)), dir = (d: number): [number, number] => [pitch + (3 - pitch) * smooth(0, level, d), d < 0 ? 16 * smooth(-150, -1300, d) : 56 * smooth(80, 1300, d)];
  const out: number[][] = []; for (const s of [-1, 1]) { let p: V3 = [0, 0, 0]; for (let i = 0; i <= (s < 0 ? BACK : ON); i++) { const [a, y] = dir(s * i * STEP); if (s > 0 || i) out[BACK + s * i] = [...p, a - pitch, y]; else out[BACK] = [0, 0, 0, 0, 0]; const c = Math.cos(a * RAD) * STEP * s; p = [p[0] + c * Math.cos(y * RAD), p[1] + Math.sin(a * RAD) * STEP * s, p[2] - c * Math.sin(y * RAD)]; } }
  return out;
});
const along = (i: number, d: number): number[] => { const q = Math.max(0, Math.min(BACK + ON - 1e-6, d / STEP + BACK)), j = Math.floor(q), f = q - j, a = WAY[i][j], b = WAY[i][j + 1] ?? a; return a.map((v, n) => v + (b[n] - v) * f); };
/** Who goes first, and who comes first. */
const GO = [3, 0, 5, 2, 6, 1, 4, 7], COME = [1, 4, 0, 5, 2, 6, 3, 7];
const leave = (i: number) => 0.36 + 0.011 * GO[i], come = (i: number) => 0.515 + 0.014 * COME[i], BRAKE = 0.17;

// ---- the wind they make: it runs over the land from left to right, twice in a loop
const gust = (x: number, t: number): number => { let g = 0; for (const t0 of [0.4, 0.555]) { const u = (t - t0 - (x + 700) / 11000) / 0.13; if (u > 0 && u < 1) g = Math.max(g, Math.sin(Math.PI * u ** 0.6)); } return g; };
const BANDS = 14, band = (j: number) => -1300 + 200 * j;

export default defineScene({
  loop: LOOP,
  build(k) {
    k.tilt(TILT); k.low(0); k.hold(DRAWINGS);
    k.sky({ stops: [[-0.2, 0xc4e4ea], [0.02, 0xbfe2ec], [0.18, 0xa9d9ea], [0.5, 0x8fcbe4], [1, 0x5aa6d0]] });
    k.light({ dir: [-0.42, 0.78, 0.5], tones: 'day', ink: 0.7, area: { r: 300, at: [0, 60, -60] }, fog: { color: 0xb8dce4, near: 1500, far: 4200, max: 0.5 } });
    k.world({ eye: [0, 84, 600], at: [0, 186, 0], fit: [250, 376], yaw: 40, pitch: [-12, 30] });

    // ---- meadow, river, hills
    const green = turf([0x8fb24e, 0x7a9f46, 0xa6c25a], { size: 170, marks: 0.24, mark: 0x5a7f3e }), LOW = PLAIN - 4;
    const paint = (x: number, z: number, h: number): number => { const w = river(x, z) + 10 * noise(x / 60, z / 30); return w < 10 ? 0x5d7a44 : w < 34 ? 0xe6dc6e : w < 62 ? 0xc3cf62 : green(x, z, h); };
    const bed = (x: number, z: number) => { const w = river(x, z); return w > 14 ? land(x, z) : LOW - 10 + (land(x, z) - LOW + 10) * smooth(-10, 14, w); };
    k.land({ rect: [-1500, -900, 1500, 430], cell: 16, texel: 2.4, height: bed, color: paint });
    k.land({ rect: [-2600, -3400, 2600, -896], cell: 26, texel: 4, height: bed, color: paint });
    k.water({ y: LOW, rect: [-2400, -2400, 2400, -780], colors: [0x9fd2e6, 0xbfe4ee, 0x6fb2d0], scale: 26, flow: [2.4, 0], shine: 0.2, swell: 0 });

    // Trees like blots on the hills and along the bank, and the little house on top.
    ([[-81, 57, 9], [-73, 57.5, 8], [-71, 53, 9], [-66, 50.5, 7], [-99, 44, 8], [-48, 43, 11], [-60, 47, 6], [-55, 37, 8], [-46, 36, 7], [-40, 35, 6], [-99, 23, 8], [-93, 21, 10], [-86, 21, 6], [-74, 26, 8], [-68, 25, 8], [-53, 26, 8], [-46, 28, 6], [-49, 22, 5], [-31, 30, 6], [-18, 32, 5], [78, 34, 8], [95, 33, 9], [100, 33, 9], [64, 27, 4], [-97, 3.5, 9], [-91, 2.5, 6], [-60, 0.5, 11], [-38, 4, 8], [-25, 4.4, 7], [-18, 3.2, 6], [-160, 5, 12], [150, 4, 11], [190, 30, 10], [-150, 40, 10]] as const).forEach(([x, y, s], i) => {
      const p = spot(x, y), size = (s * 1.25 * (760 - p[2])) / 760 / 40; if (i > 2) k.again(`t${i}`, `t${i % 3}`, { at: [p[0], p[1] - 1.5, p[2]], scale: size, rot: [0, 90 * (i % 4), 0] }); else roundTree(k, `t${i}`, { at: [p[0], p[1] - 1.5, p[2]], h: 40, w: 42, scale: size, trunk: 0.12, seed: i + 3, far: true, greens: [0x44694a, 0x33533f, 0x5c8450, 0x22382f] });
    });
    const home = spot(-89.5, 49.5); castle(k, 'house', 'wands-10', { at: [home[0], home[1] - 4, home[2]], scale: 0.62 });

    // ---- what the wind draws on them, by bands from left to right: combed strokes in the grass, streaks on the river
    const strip = (c: Clay, x: number, z: number, len: number, w: number, fall: number, y: (x: number, z: number) => number, col: number, rise: number) => { for (let q = 0; q < 3; q++) { const P = (u: number, s: number): V3 => { const X = x + len * u, Z = z + fall * u, W = w * Math.sin(Math.PI * Math.min(0.94, 0.06 + u * 0.9)); return [X, y(X, Z) + 1.8 + s * W * rise, Z + s * W]; }; kite(c, P(q / 3, -1), P(q / 3, 1), P((q + 1) / 3, -1), P((q + 1) / 3, 1), col); } };
    for (let j = 0; j < BANDS; j++) {
      const X = band(j), o = { ink: false, shadow: false, turn: -1 } as const;
      k.clay(`comb${j}`, { ...o, res: 0.5 }, (c) => c.glow(1, () => { for (let i = 0; i < 72; i++) { const near = i < 26, z = near ? 120 - 930 * hash(i, j, 3) : -1230 - 900 * hash(i, j, 4), x = X + 240 * hash(i, j, 5), l = near ? 46 + 50 * hash(i, j, 6) : 90 + 90 * hash(i, j, 6), q = near ? (820 - z) / 1100 : (760 - z) / 1300; if (river(x, z) > 60 && river(x + l, z) > 60) strip(c, x, z, l, 1.9 * q, near ? 6 : 10, land, i % 3 ? 0xe3ee98 : 0x557f3c, near ? 0.12 : 0.7); } }));
      k.clay(`run${j}`, { ...o, res: 0.5 }, (c) => c.glow(1, () => { for (let i = 0; i < 16; i++) { const x = X + 260 * hash(i, j, 7), z = -880 - 280 * hash(i, j, 8), l = 90 + 130 * hash(i, j, 9); if (river(x, z) < -16 && river(x + l, z + 4) < -16) strip(c, x, z, l, 3, 3, () => LOW, i % 3 ? 0xf4fbfc : 0x5a9fc4, 0.3); } }));
    }
    for (let i = 0; i < 40; i++) { const x = -420 + 840 * hash(i, 1, 9), z = i < 26 ? -420 + 560 * hash(i, 2, 9) : -800 + 200 * hash(i, 2, 9), o = { at: [x, land(x, z) - 0.5, z] as V3, rot: [0, 30 * (hash(i, 3) - 0.5), 0] as V3, scale: 0.8 + 0.6 * hash(i, 4) }; if (i > 1) k.copy(`g${i}`, `g${i % 2}`, o); else tuft(k, `g${i}`, { ...o, h: 15, seed: i + 1, color: i ? 0x6f9743 : 0x5d873d, ink: false, shadow: false }); }

    // ---- eight staves: the engraver's short strokes along the lower side, and behind them, in flight, the air they tear
    STAVES.forEach(({ tip, pitch, size }, i) => {
      wand(k, `w${i}`, { at: tip, rot: [0, 0, pitch - 90], scale: size, length: LONG, thick: THICK, grip: LONG, seed: i + 1, leaves: 3, bend: 0, wood: [0xd9713a, 0xdf8a44, 0xe0954c, 0xd87a3e][(i * 3) % 4], leaf: 0x6fa544, group: `w${i}` });
      if (i) { k.copy(`w${i}.nick`, 'w0.nick', { parent: `w${i}`, group: `w${i}` }); for (const m of [0, 1]) k.copy(`w${i}.rush${m}`, `w0.rush${m}`, { parent: `w${i}`, group: `w${i}.rush` }); return; }
      k.clay('w0.nick', { parent: 'w0', group: 'w0', ink: false, shadow: false, res: 2, turn: -1 }, (c) => c.glow(1, () => { for (let q = 0; q < 58; q++) { const y = -9 - q * 4.3 - 1.4 * hash(q, 1), a = -0.12 + 0.2 * hash(q, 2), R = THICK * 1.1, z = (x: number) => Math.sqrt(Math.max(0.2, R * R - x * x)), l = 0.7; kite(c, [R * a, y, z(R * a)], [R * a, y - 0.7, z(R * a)], [R * l, y - 0.7, z(R * l)], [R * l, y - 2, z(R * l)], 0x6e2a26); } }));
      for (const m of [0, 1]) k.clay(`w0.rush${m}`, { parent: 'w0', group: 'w0.rush', ink: false, shadow: false, res: 0.6, turn: -1 }, (c) => c.glow(1, () => { for (let q = 0; q < 6; q++) { const x = (q - 2.5) * 5.4 + 3 * (hash(q, m, 3) - 0.5), y0 = -30 - 230 * hash(q, m, 4), l = 210 + 260 * hash(q, m, 5), w = 0.7 + 0.9 * hash(q, m, 6); kite(c, [x, y0, -6], [x - w, y0 - l * 0.12, -6], [x + w, y0 - l * 0.12, -6], [x * 1.1, y0 - l, -6], q % 3 === 1 ? 0x7fb9d4 : 0xf6fbfc); } }));
    });
    // Long strokes left hanging in the air, that slide after them.
    for (let i = 0; i < 14; i++) k.clay(`air${i}`, { at: at(-190 + 380 * hash(i, 1, 2), 40 + 300 * ((i + 0.5) / 14), -110 + 130 * hash(i, 3, 2)), rot: [0, 0, -20], ink: false, shadow: false, res: 0.6, turn: -1 }, (c) => c.glow(1, () => { const l = 70 + 70 * hash(i, 4, 2), w = 0.7, y = (x: number) => 7 * (x / l) ** 2; for (let q = 0; q < 6; q++) { const X = (v: number) => (v / 6 - 0.5) * 2 * l, W = (v: number) => w * Math.sin((Math.PI * (v + 0.15)) / 6.3); kite(c, [X(q), y(X(q)) - W(q), 0], [X(q), y(X(q)) + W(q), 0], [X(q + 1), y(X(q + 1)) - W(q + 1), 0], [X(q + 1), y(X(q + 1)) + W(q + 1), 0], i % 4 === 1 ? 0x86bfd8 : 0xeef8fb); } }));

    // Birds that go up out of the trees by the water; a few thin clouds, high up and far to the sides.
    birds(k, 'flock', { at: [0, 0, 0], n: 16, size: 38, color: 0x2f3440, tips: 0x1c1e28, spread: [1, 1, 1], heading: 20, seed: 4 });
    for (const [i, [x, y, z, w]] of ([[-560, 330, -1500, 420], [640, 420, -1700, 520], [-1150, 780, -1500, 460]] as const).entries()) cloud(k, `sky${i}`, { kind: 'wisp', at: [x, y, z], w, h: w * 0.12, seed: i + 2 });
  },
  tick(r, time) {
    const t = held(time, DRAWINGS), d = Math.floor(time * DRAWINGS + 0.01), odd = d % 2 ? 1 : -1;
    STAVES.forEach(({ pitch, size }, i) => {
      const n = `w${i}`, go = (time - leave(i)) / 0.12, on = (time - come(i)) / BRAKE, away = go >= 1 && on <= 0; r.show(n, !away); if (away) { for (const m of [0, 1]) r.show(`${n}.rush${m}`, false); return; }
      // It hangs, creeping on a little; draws back; is gone. Then out of the distance, braking hard.
      const [pull] = keys(time, [[0, 0], [0.29, 0], [0.35, -15], [leave(i) + 0.0001, -15], [0.999, 0]]), flying = on > 0 && on < 1;
      const way = flying ? -1760 * (1 - on) ** 4 : go > 0 && go < 1 ? -15 + 3300 * go ** 2.1 : on >= 1 || time < 0.29 ? 2.2 * wave(time, 2, i * 0.13) - 2.2 * wave(on >= 1 ? 1 : 0, 2, i * 0.13) : pull;
      const [x, y, z, a, yaw] = along(i, way), since = on >= 1 ? time - come(i) - BRAKE : 1, shake = Math.exp(-since * 17), hum = go > 0 && go < 1 ? 0 : flying ? 0 : 0.45 + 1.5 * shake, nx = -Math.sin(pitch * RAD), ny = Math.cos(pitch * RAD), s = hum * odd * (i % 2 ? 1 : -1) * size;
      r.move(n, x + nx * s, y + ny * s, z); r.turn(n, 0, yaw, a + 1.5 * shake * odd * (on >= 1 ? 1 : 0));
      const quick = (flying && on < 0.62) || (go > 0.2 && go < 1); for (const m of [0, 1]) r.show(`${n}.rush${m}`, quick && (d + i) % 2 === m);
      for (const l of [0, 1, 2]) r.scale(`${n}.leaf${l}`, l ? 0.66 : 0.8); rustle(r, n, t, { leaves: 3, beats: quick ? 32 : 16, amp: 5 + 22 * shake + (quick ? 20 : 0) }); if (quick) for (const l of [1, 2]) r.turn(`${n}.leaf${l}`, 0, 0, (l === 1 ? 1 : -1) * 34);
    });
    for (let i = 0; i < 14; i++) { const t0 = (i % 2 ? 0.4 : 0.53) + 0.13 * hash(i, 5, 2), u = (time - t0) / 0.075; r.show(`air${i}`, u > 0 && u < 1); if (u > 0 && u < 1) { r.move(`air${i}`, 190 * u, -70 * u, 0); r.scale(`air${i}`, 0.3 + 0.9 * Math.sin(Math.PI * u)); } }
    for (let j = 0; j < BANDS; j++) { const g = gust(band(j) + 100, t), up = g > 0.35; r.show(`comb${j}`, up); r.show(`run${j}`, up); if (up) { r.move(`comb${j}`, 26 * (g - 0.35), 0, 0); r.move(`run${j}`, 60 * (g - 0.35), 0, 0); } }
    for (let i = 0; i < 40; i++) { const x = -420 + 840 * hash(i, 1, 9), g = gust(x, t); r.turn(`g${i}`, 0, 0, -58 * g + (g > 0.1 ? 7 * odd : 0)); }
    for (let i = 0; i < 34; i++) r.turn(`t${i}`, 0, 0, -13 * gust(0, t - 0.0006 * i) + 1.2 * wave(time, 3, i * 0.2));
    // Birds: up and apart, each its own way, and away.
    for (let i = 0; i < 16; i++) {
      const left = i % 3 === 0, u = (t - 0.585 - 0.007 * i) / (0.3 + 0.08 * hash(i, 1)), b = `flock.${i}`, on = u > 0 && u < 1; r.show(b, on); if (!on) continue;
      const S = spotOf[i % spotOf.length], e = 1 - (1 - u) ** 1.7, side = (left ? -1 : 1) * (0.35 + 0.8 * hash(i, 2)); r.move(b, S[0] + side * 330 * e, S[1] + 10 + (150 + 210 * hash(i, 3)) * e, S[2] - 140 * u + 60 * hash(i, 4)); r.turn(b, 0, left ? 150 : 0, 14 * (1 - u)); r.scale(b, 1.1 * Math.min(1, u * 8, (1 - u) * 5));
      const f = wave(t, 32 + 8 * (i % 3), hash(i, 6)); r.turn(`${b}.r`, -14 - 44 * f, 0, 0); r.turn(`${b}.l`, 14 + 44 * f, 0, 0);
    }
    const [hit] = keys(time, [[0, 0], [0.36, 0], [0.4, 1], [0.5, 0.1], [0.56, 0.4], [0.64, 1], [0.8, 0], [0.999, 0]]); r.camera(5 * hit + 3 * wave(time, 1), 2 * wave(time, 1, 0.3) - 2 * hit, 0);
  },
  audio: { root: 'A3', scale: 'major', space: 0.4, layers: [{ type: 'wind', gain: 0.34 }, { type: 'pad', gain: 0.14 }, { type: 'stream', gain: 0.08 }], events: [{ type: 'whoosh', gain: 0.3, at: [0.37, 0.41, 0.445, 0.495, 0.54, 0.58] }] },
});
const spotOf = ([[-60, 1], [-38, 4.4], [-22, 4.4], [70, 6], [-94, 4]] as const).map(([x, y]) => spot(x, y));
