import { ground, lay } from '../land';
import { Frame, mixHex, type Mesher, type V3 } from '../mesher';
import { bench, hedge } from '../props';
import type { Brush, P2, Part } from '../section';
import { M } from '../shaders';
import { bar, lid, long, mix, rock, shell, skin, wall } from './bits';
import { CAP, SEA, STONE } from './shore';

const LAWN = -19.6, RUST = '#a85b45', DEEP = '#8a4a3c';
/** The sea wall, from the steps up off the sand to the point, bulging round a stone platform. */
const WALL: P2[] = [[261, -186.7], [264, -186.4], [275, -184.95], [275.2, -188.2], [280, -188.2], [280, -187.6], [287, -187.5], [323.7, -205], [337, -219.6], [362.5, -248.8], [372.5, -259.6]];
/** Where the bank behind comes down to the level of the lawn. */
const BANK: P2[] = [
  [257.4, -177.9], [260.1, -176.9], [262.6, -176.2], [266.3, -176], [270.2, -177.4], [277.4, -180.4], [280, -181.6], [283.4, -182.5], [289.4, -182.4], [292.6, -183.1], [295.2, -184.9], [298.1, -186.1], [301.2, -186.8], [304.2, -187.9], [306.8, -189.7], [309.3, -191.5], [312.1, -192.9], [315.3, -193.6], [318.5, -194.1], [321.5, -195.1], [324.2, -196.6], [328.6, -200.5],
  [331.6, -202.2], [334.3, -204.2], [336.5, -206.7], [338.7, -209.1], [341.1, -211.4], [343.4, -214], [345.4, -216.5], [347.4, -219.1], [349.3, -221.7], [351.2, -224.4], [353.2, -226.9], [355.4, -229.2], [358, -231.3], [361.2, -232.8], [364.8, -233.9], [367.7, -235.6], [369.9, -238.1], [371.4, -240.5], [373, -243.1], [374.9, -245.3], [377, -247.4], [378.9, -249.7],
];
/** Feet have worn these through the grass. */
const TRACKS: [number, P2[]][] = [
  [1.5, [[336, -177.4], [336.7, -184], [336.4, -191], [334.6, -198], [331.6, -204.4], [327.4, -204.6], [320, -201], [311, -196.2], [300, -190.8], [289, -185.7], [279, -183.9], [268, -184.3], [262, -185], [259.6, -186.2]]],
  [1.1, [[331.6, -204.4], [332.2, -208.8], [333.5, -212.8], [334.8, -215.2], [337.4, -217.4], [342.4, -219.6], [350.4, -231], [360, -241.6]]],
  [1, [[336.7, -186], [343, -193.4], [350.6, -200.6]]],
];
const track = (w: number, p: P2[]) => p.slice(1).map((q, i) => { const a = p[i], l = long(a, q), u = (q[0] - a[0]) / l, v = (q[1] - a[1]) / l, h = w / 2, e = 0.35, P = (s: number, t: number): P2 => [a[0] + u * s - v * t, a[1] + v * s + u * t]; return { k: 'gravel' as const, p: [P(-e, -h * 0.6), P(0, -h), P(l, -h), P(l + e, -h * 0.6), P(l + e, h * 0.6), P(l, h), P(0, h), P(-e, h * 0.6)] }; });

/** One blade of a ship's propeller about the axis `n`, twisting from root to tip; `e` points along it and `t` the way it turns. */
function blade(m: Mesher, o: V3, e: V3, t: V3, n: V3, r0: number, R: number, chord: number, c = RUST) {
  const S = [-1, -0.7, -0.35, 0, 0.35, 0.7, 1], rows = 9;
  const put = (side: number) => Array.from({ length: rows + 1 }, (_, i) => {
    const u = i / rows, r = r0 + (R - r0) * u, w = (chord / 2) * Math.sin(Math.PI * Math.min(1, 0.17 + 0.83 * u ** 0.86)) ** 0.62 * (u > 0.99 ? 0.12 : 1), a = Math.atan2(R * 0.9, 6.283 * r * 0.8), k = Math.cos(a), q = Math.sin(a);
    return S.map((s): V3 => { const d = side * (0.055 * (1 - u * 0.7) * (1 - s * s) + 0.012), x = s * w * k - d * q, y = s * w * q + d * k, z = r - s * s * w * 0.12; return [0, 1, 2].map((j) => o[j] + e[j] * z + t[j] * x + n[j] * y) as V3; });
  });
  skin(m, put(1).reverse(), c, M.RENDER); skin(m, put(-1), DEEP, M.RENDER);
}
/** A ship's propeller lying on its back, blades out, leaning a little the way `n` points so that its face can be seen. */
function screw(b: Brush, x: number, y: number, z: number, R: number, spin: number, [nx, nz]: P2) {
  const m = b.chunks.at(x, z), hub = R * 0.2, l = Math.hypot(nx, 1, nz), n: V3 = [nx / l, 1 / l, nz / l], q = Math.hypot(n[1], n[0]), u: V3 = [n[1] / q, -n[0] / q, 0], v: V3 = [u[1] * n[2] - u[2] * n[1], u[2] * n[0] - u[0] * n[2], u[0] * n[1] - u[1] * n[0]];
  const P = (a: number, r: number, h: number): V3 => [0, 1, 2].map((j) => [x, y, z][j] + (u[j] * Math.cos(a) - v[j] * Math.sin(a)) * r + n[j] * h) as V3, dir = (a: number): V3 => [0, 1, 2].map((j) => u[j] * Math.cos(a) - v[j] * Math.sin(a)) as V3;
  for (let i = 0; i < 4; i++) { const a = spin + i * 1.5708; blade(m, P(0, 0, R * 0.14), dir(a), dir(a + 1.5708), n, hub * 0.8, R, R * 0.82); }
  m.rod(P(0, 0, -0.16), P(0, 0, R * 0.3), hub * 1.12, hub * 0.9, DEEP, 14); m.rod(P(0, 0, R * 0.3), P(0, 0, R * 0.36), hub * 0.9, hub * 0.62, RUST, 14);
  const top = (r: number, h: number, c: string) => m.poly(Array.from({ length: 14 }, (_, i) => P(i * 0.4488, r, h)), c, M.PLAIN, undefined, n);
  top(hub * 0.62, R * 0.36, '#b86f52'); top(hub * 0.36, R * 0.366 + 0.008, '#5a3d38');
}
/** A round stone, `r` across its middle. */
function drum(m: Mesher, x: number, z: number, r: number, lo: number, hi: number, c: string, kind: number = M.RENDER) {
  const P = (i: number, h: number, q = r): V3 => [x + Math.cos(-i * 0.3307) * q, h, z + Math.sin(-i * 0.3307) * q];
  m.rod([x, lo, z], [x, hi, z], r, r, c, 19, kind); m.poly(Array.from({ length: 19 }, (_, i) => P(i, hi)), mixHex(c, '#fff3dc', 0.25), M.RENDER, Array.from({ length: 19 }, (_, i) => P(i, hi)).flatMap((v) => [v[0], v[2]]), [0, 1, 0]);
}

function* wallAndRocks(b: Brush) {
  WALL.slice(1).forEach((e, i) => {
    const a = WALL[i], f = wall(e, a), L = long(a, e), n = Math.max(1, Math.round(L / 9));
    for (let k = 0; k < n; k++) {
      const x0 = (L * k) / n, x1 = (L * (k + 1)) / n, p = f.at((x0 + x1) / 2, 0, 0), m = b.chunks.at(p[0], p[2]);
      m.box(f, x0, -21.7, -0.42, x1, LAWN + 0.02, 0, k % 2 ? STONE : '#cbb68e', M.STONE, 'bdlrt'); m.box(f, x0, -21.7, 0, x1, SEA + 0.62, 0.016, '#a8a27c', M.STONE, 'btdlr'); m.box(f, x0 - 0.02, LAWN + 0.02, -0.46, x1 + 0.02, LAWN + 0.17, 0.06, CAP, M.RENDER, 'd');
    }
  });
  bar(b, ...WALL);
  yield;
  // Shelves of sandstone at the foot of it, awash at the top of the tide
  const m = b.chunks.at(300, -198), { rand } = b;
  for (const [i, t0, t1, n] of [[6, 0.04, 0.96, 13], [7, 0.08, 0.92, 6], [8, 0.05, 0.6, 7]]) for (let k = 0; k < n; k++) {
    const [x, z] = mix(WALL[i], WALL[i + 1], t0 + ((t1 - t0) * (k + rand() * 0.5)) / n), a = WALL[i], e = WALL[i + 1], l = long(a, e), nx = (e[1] - a[1]) / l, nz = -(e[0] - a[0]) / l, o = 0.7 + rand() * 1.3, dir = Math.atan2(e[1] - a[1], e[0] - a[0]);
    rock(m, x + nx * o, SEA - 0.25, z + nz * o, 0.9 + rand() * 1, 0.6 + rand() * 0.5, 0.42 + rand() * 0.42, dir + (rand() - 0.5) * 0.5, k % 3 ? '#b8a783' : '#a59a78', k + i);
    if (k % 4 === 3) yield;
  }
}

function* monuments(b: Brush) {
  // The one the park is named for, laid out on a round of stone in the grass
  { const x = 336.4, z = -213, m = b.chunks.at(x, z); drum(m, x, z, 1.02, LAWN - 0.2, LAWN + 0.34, STONE, M.STONE); screw(b, x, LAWN + 0.72, z, 2.25, 0.5, [-0.16, 0.24]); b.discs.push([x, z, 1.95]);
    for (let k = 0; k < 26; k++) { const a = k * 0.2417 + b.rand() * 0.1; b.leaves.clump([x + Math.cos(a) * 1.18, LAWN + 0.08, z + Math.sin(a) * 1.18], [0.16, 0.13, 0.16], 3, 0.2, [[134, 156, 88], [160, 176, 104]], b.rand, 0.7); } }
  yield;
  // A small one on the platform over the water
  screw(b, 277.7, LAWN + 0.34, -186.3, 1.25, 0.2, [0.06, 0.24]); b.discs.push([277.7, -186.3, 1.05]);
  yield;
  // A single blade stood on end, and the ring it was bolted to
  { const x = 317.6, z = -198.2, f = wall([319.6, -199.2], [315.6, -197.2]), m = b.chunks.at(x, z), y = LAWN;
    const q = ([[-1.7, -1.2], [1.7, -1.2], [1.7, 1.2], [-1.7, 1.2]] as P2[]).map(([u, v]): P2 => { const p = f.at(2.236 + u, 0, v); return [p[0], p[2]]; }); shell(m, q, y - 0.3, y + 0.09, '#8d9088'); lid(m, q, y + 0.09, '#9a9d94');
    const at = f.at(2.236 + 0.5, 0, 0), up: V3 = [0.1, 0.995, 0], along: V3 = [f.ux, 0, f.uz], out: V3 = [-f.uz, 0, f.ux]; m.box(f, 2.25, y + 0.09, -0.32, 3.2, y + 0.42, 0.32, DEEP); blade(m, [at[0], y + 0.1, at[2]], up, along, out, 0.25, 2.55, 1.75);
    const c = f.at(1.35, 0, 0.1), ring = (r: number, t: number, h: number): V3 => [c[0] + Math.cos(t) * r, y + h, c[2] + Math.sin(t) * r]; for (let i = 0; i < 14; i++) m.rod(ring(0.45, i * 0.4488, 0.24), ring(0.45, (i + 1) * 0.4488, 0.24), 0.14, 0.14, RUST, 7);
    b.solids.push({ p: q, top: y + 1 }); }
  yield;
  // A round stone out on the point
  { const x = 344.8, z = -222.1, m = b.chunks.at(x, z); drum(m, x, z, 1.35, LAWN - 0.3, LAWN + 0.2, '#c9bfa8'); drum(m, x, z, 1, LAWN + 0.2, LAWN + 0.52, STONE); b.discs.push([x, z, 1.3]); }
  yield;
}

function* furniture(b: Brush) {
  const { chunks, signs, rand } = b;
  // Seats facing the bay
  for (const [x, z, a] of [[268.6, -182.2, -1.7], [284.4, -182.9, -1.45], [298.2, -190.9, -2.01], [326, -203.4, -2.3], [341.2, -219, -2.42], [353.4, -233.2, -2.42], [330.2, -186.6, -1.75]]) { const m = chunks.at(x, z), s = Math.sin(a), c = Math.cos(a), y = ground(x, z); lay(m, ([[-1, -0.5], [1, -0.5], [1, 0.75], [-1, 0.75]] as P2[]).map(([u, v]): P2 => [x + s * u + c * v, z - c * u + s * v]), '#cfc4ae', M.RENDER, 0.03); bench(m, x, z, a, 1.7, '#b98a5c', '#5c6a66'); b.solids.push({ p: ([[-0.9, -0.35], [0.9, -0.35], [0.9, 0.3], [-0.9, 0.3]] as P2[]).map(([u, v]): P2 => [x + s * u + c * v, z - c * u + s * v]), top: y + 0.8 }); }
  yield;
  // A picnic table under the trees
  { const f = new Frame(307.4, LAWN, -193.2, 0.9, -0.43), m = chunks.at(307, -193), W = '#c39a6c';
    for (let k = 0; k < 5; k++) m.box(f, -0.95, 0.72, -0.4 + k * 0.165, 0.95, 0.77, -0.255 + k * 0.165, k % 2 ? W : mixHex(W, '#fff3dc', 0.18)); for (const s of [-0.86, 0.6]) m.box(f, -0.95, 0.42, s, 0.95, 0.47, s + 0.26, W); for (const x of [-0.65, 0.65]) { m.rod(f.at(x, 0, -0.72), f.at(x, 0.72, -0.2), 0.045, 0.045, '#9a7b58', 5); m.rod(f.at(x, 0, 0.72), f.at(x, 0.72, 0.2), 0.045, 0.045, '#9a7b58', 5); m.rod(f.at(x, 0.4, -0.75), f.at(x, 0.4, 0.75), 0.04, 0.04, '#9a7b58', 5); }
    b.solids.push({ p: ([[-1, -0.95], [1, -0.95], [1, 0.95], [-1, 0.95]] as P2[]).map(([u, v]): P2 => { const p = f.at(u, 0, v); return [p[0], p[2]]; }), top: LAWN + 0.8 }); }
  // A white goal somebody has put up on the grass
  { const m = chunks.at(284.5, -181), A: V3 = [288.4, LAWN, -186.2], y = ground(290.6, -184.2), B: V3 = [290.6, Math.max(LAWN, y), -184.2]; for (const p of [A, B]) { m.rod(p, [p[0], p[1] + 1.2, p[2]], 0.04, 0.04, '#f1eee4', 6); b.discs.push([p[0], p[2], 0.06]); } m.rod([A[0], A[1] + 1.2, A[2]], [B[0], B[1] + 1.2, B[2]], 0.04, 0.04, '#f1eee4', 6); for (const p of [A, B]) m.rod([p[0], p[1] + 1.2, p[2]], [p[0] + 0.75, p[1], p[2] + 0.75], 0.025, 0.025, '#dcd9cf', 5); }
  yield;
  // Down from the circle: slabs of sandstone let into the bank, with a rope of timber posts either side
  { const A: P2 = [334.4, -170.9], E: P2 = [336, -177.6], n = 11, dx = (E[0] - A[0]) / 6.888, dz = (E[1] - A[1]) / 6.888, m = chunks.at(335, -174);
    for (let k = 0; k < n; k++) { const [x, z] = mix(A, E, (k + 0.5) / n), g = new Frame(x, ground(x + dx * 0.1, z + dz * 0.1), z, -dz, dx); m.box(g, -1 - (k % 3) * 0.06, -0.34, -0.31, 1 + ((k + 1) % 3) * 0.06, 0.055, 0.31, k % 2 ? STONE : '#dccba8', M.RENDER, 'd'); }
    for (const s of [-1.45, 1.45]) { let last: V3 | undefined; for (let k = 0; k <= 4; k++) { const [x, z] = mix(A, E, k / 4), px = x - dz * s, pz = z + dx * s, y = ground(px, pz); m.rod([px, y - 0.2, pz], [px, y + 0.95, pz], 0.06, 0.055, '#a5865f', 6); b.discs.push([px, pz, 0.08]); const t: V3 = [px, y + 0.84, pz]; if (last) { const mid: V3 = [(last[0] + px) / 2, (last[1] + t[1]) / 2 - 0.12, (last[2] + pz) / 2]; m.rod(last, mid, 0.02, 0.02, '#d9c69a', 5); m.rod(mid, t, 0.02, 0.02, '#d9c69a', 5); } last = t; } } }
  yield;
  // The kerb of the turning circle, bollards along it, and the park's name
  { const m = chunks.at(333, -171), K: P2[] = [[327, -170.4], [330.3, -171], [333, -170.9]], J: P2[] = [[335.9, -170.8], [340, -170.6], [342.6, -167.6]]; for (const L of [K, J]) L.slice(1).forEach((e, i) => { const a = L[i], n = Math.max(1, Math.round(long(a, e) / 1.2)); for (let k = 0; k < n; k++) { const [x, z] = mix(a, e, (k + 0.5) / n), u = (e[0] - a[0]) / long(a, e), v = (e[1] - a[1]) / long(a, e), g = new Frame(x, ground(x, z), z, u, v); m.box(g, -0.57, -0.3, -0.17 + (k % 2) * 0.014, 0.57, 0.3 + (k % 2) * 0.015, 0.17 + (k % 2) * 0.014, k % 2 ? STONE : '#dccba8', M.STONE, 'd'); } bar(b, a, e); });
    const x = 331.6, z = -171.5, f = new Frame(x, ground(x, z), z, 0.97, 0.24); for (const s of [-0.85, 0.85]) m.rod(f.at(s, -0.2, 0), f.at(s, 1.5, 0), 0.06, 0.06, '#8a6a4c', 6); m.box(f, -0.98, 0.72, -0.03, 0.98, 1.42, 0.03, '#4d6b5c', M.PLAIN); signs.add(f, 0, 1.07, 0.045, 1.8, 0.56, 'PROPELLER PARK', '#4d6b5c', '#f5f1e6'); b.discs.push([x, z, 0.9]); }
  yield;
  // A stone-edged bed of cannas and agapanthus on the bank, and planting along the foot of it
  { const p: P2[] = [[344.2, -187.4], [349.8, -187.6], [350, -183.4], [345.6, -183]], y = -15.2, m = chunks.at(347, -185); shell(m, p, -17.6, y, STONE, M.STONE); lid(m, p, y, '#a98d6a'); b.solids.push({ p, top: y });
    for (let k = 0; k < 16; k++) { const x = 345.4 + (k % 4) * 1.2 + rand() * 0.4, z = -186.8 + Math.floor(k / 4) * 1 + rand() * 0.3; b.leaves.clump([x, y + 0.42, z], [0.42, 0.45, 0.42], 11, 0.42, [[112, 142, 82], [138, 162, 92], [96, 126, 78]], rand, 0.5); b.leaves.clump([x, y + 0.92, z], [0.28, 0.16, 0.28], 4, 0.24, k % 3 ? [[222, 122, 84], [232, 168, 92]] : [[150, 158, 214]], rand, 0); } }
  yield;
  BANK.forEach(([x, z], i) => {
    if (i < 2 || (x > 326 && x < 335) || i > 38) return;
    const o = 0.5 + (i % 3) * 0.35, y = ground(x, z + o);
    b.leaves.clump([x, y + 0.24, z + o], [0.7, 0.32, 0.5], 13, 0.36, i % 2 ? [[126, 152, 88], [152, 172, 100], [106, 134, 78]] : [[118, 148, 104], [144, 168, 116]], rand, 0.6);
    if (i % 3 === 0) for (let k = 0; k < 4; k++) b.leaves.clump([x + (rand() - 0.5) * 1.1, y + 0.72 + rand() * 0.14, z + o + (rand() - 0.5) * 0.6], [0.11, 0.1, 0.11], 3, 0.16, [[142, 150, 216], [172, 176, 230]], rand, 0);
  });
  hedge(b, 352.6, -189.4, 364, -194.6, 1.1);
  yield;
}

export const PARK: Part = {
  decks: [{ level: 1, p: [[258.2, -186.8], [261, -186.7], ...WALL.slice(1), [378.9, -262], ...[...BANK].reverse(), [257.8, -180]], line: [[258, -186, LAWN], [372, -256, LAWN]] }],
  patches: [
    { k: 'grass', p: [[257.9, -186.9], [261, -186.8], ...WALL.slice(1), [386, -262], [386, -196], [366, -194], [354, -189], [342.6, -168], [341.4, -169], [336, -170.6], [331.4, -170.8], [326, -190.4], [312.4, -183], [289.4, -168.4], [260.8, -156.4], [253.8, -153.6], [254.2, -183]] },
    { k: 'pave', p: [[275, -185], [275.2, -188.2], [280, -188.2], [280, -184.2]] },
    ...TRACKS.flatMap(([w, p]) => track(w, p)),
  ],
  trees: [
    // figs and gums on the bank by the boatyard
    [261, -181.6, 5, 'fig', 260.4, -179.8], [267.4, -174.8, 5.6, 'leafy', 267.6, -173.6], [259.5, -170.4, 5.6, 'fig', 260, -169.6], [264.5, -163.6, 5, 'gum'], [283.6, -177.4, 3.4, 'gum'],
    // the middle of the park
    [294, -177.6, 3, 'jac'], [330.6, -188.4, 5.6, 'jac', 330.4, -189.6], [333.8, -207, 6.6, 'fig', 338.4, -205.4], [325.4, -196.8, 4.4, 'leafy', 324.6, -193.8], [314.6, -190.2, 3, 'jac', 314.4, -189.6], [340.8, -174.4, 3.6, 'jac', 341.2, -175], [345.4, -178.4, 4, 'gum', 346.4, -179.4],
    // and the thick end
    [350, -197, 5, 'leafy'], [357.5, -203.5, 6, 'fig'], [366, -200, 5.4, 'leafy'], [361, -195.6, 3.6, 'jac'], [371.6, -207, 6, 'fig'], [368, -217.5, 5.6, 'leafy'], [379, -199, 4.4, 'gum'], [357, -219, 4.2, 'jac', 356.6, -217.6], [366, -230, 4, 'leafy', 366.4, -228.6], [376.4, -244, 6, 'fig', 377, -242],
  ],
  grounds: [{ at: 'Propeller Park', p: [[258, -186.6], [275, -185], [287, -187.4], [323.7, -205], [337, -219.6], [372.5, -259.6], [384, -250], [384, -200], [354, -190], [342, -169], [331, -171], [325, -191.4], [296, -173], [254, -154.4], [254.4, -183]] }],
  // Its name, all along the walk, so that a house over the fence doesn't claim you
  marks: ([[262, -183.5], [270, -184], [279, -184], [288, -185.6], [297, -189.5], [306, -194], [315, -198.5], [324, -203.4], [331, -206], [336.4, -213], [344, -220], [352, -231], [336.6, -198], [336.6, -190], [336, -182], [334.8, -175]] as P2[]).map(([x, z]) => ({ x, z, at: 'Propeller Park' })),
  *build(b) {
    yield* wallAndRocks(b);
    yield* monuments(b);
    yield* furniture(b);
  },
};
