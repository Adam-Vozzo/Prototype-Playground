import { ground, roadAt, strip } from '../land';
import { Frame, type Mesher, type V3 } from '../mesher';
import { bench, disc, hedge, kerb, postSign, spill } from '../props';
import type { Brush, P2, Part } from '../section';
import { M } from '../shaders';
import { buoy, circle, kerbWall, lid, long, rail, upward, wall } from './tools';

const SEA = -20.9, STONE = '#d3c3a2', PALE = '#d8d5cc', STEEL = '#c6cdce';
/** The edge of the seawall, north to south, and how high the walk along it stands. */
const EDGE: P2[] = [[887.5, -219.6], [893.4, -208.6], [900, -196.4], [906.4, -181.4], [912.1, -167.9], [913.6, -161], [914.5, -155.6]];
const EDGE2: P2[] = [[914.9, -151.8], [916.8, -150.4], [920.7, -139.3], [925, -122.4], [929.3, -105.7]];
const NORTH = -19.22, LANDING = -18.72;
const WALK: [x: number, z: number, y: number][] = [[884, -218, NORTH], [908.6, -167, NORTH], [911.6, -159, -19], [913.4, -154.6, LANDING], [914, -151, LANDING]];
const SOUTH: [x: number, z: number, y: number][] = [[914, -151, LANDING], [917, -145, -18.8], [928.6, -105.5, -19.1]];
/** How high the walk stands beside a point on the seawall. */
const walk = (_: number, z: number) => { const l = [...WALK, ...SOUTH.slice(1)], i = Math.min(l.length - 2, l.filter((p) => p[1] < z).length - 1), [, a, y] = l[Math.max(0, i)], [, c, w] = l[Math.max(0, i) + 1]; return y + (w - y) * Math.min(1, Math.max(0, (z - a) / (c - a))); };

/** The pontoon: along it from its near corner, then across it towards the ferry. */
const PON = Frame.wall(936.4, -169.2, 941.9, -198, 0), LEN = 29.3, WID = 9.4, DECK = -19.72;
const on = (l: number, s: number): P2 => { const p = PON.at(l, 0, s); return [p[0], p[2]]; };
/** The jetty, seen from the water on its south side, 3.6 metres wide. */
const JET = Frame.wall(914.4, -151.8, 942.2, -149.4, 0), JL = long([914.4, -151.8], [942.2, -149.4]), JW = 3.6, JETTY = -18.62;
const by = (l: number, s: number): P2 => { const p = JET.at(l, 0, s); return [p[0], p[2]]; };
const G0: P2 = [939.7, -153.1], G1: P2 = [941.9, -171.2];
const gang = wall(G0, G1, 0), GL = long(G0, G1), GW = 0.95;
const over = (l: number, s: number): P2 => { const p = gang.at(l, 0, s); return [p[0], p[2]]; };

const FLIGHTS: { p: [P2, P2, P2, P2]; from: number; to: number; n: number }[] = [
  // from the turning circle's landing to the walk along the water, and from the ramp's turn down to the lawn's edge
  { p: [[913.2, -143.2], [913.7, -141.2], [915.9, -141.8], [915.4, -143.8]], from: -18.16, to: -18.82, n: 5 },
  { p: [[902.1, -167.7], [903.8, -163.7], [905.9, -164.6], [904.2, -168.6]], from: -18.96, to: NORTH, n: 2 },
];

/** Thornton Park, its seawall, and the ferry wharf. */
export const HARBOUR: Part = {
  decks: [
    { level: 1, p: [over(-0.1, -GW), over(GL, -GW), over(GL, GW), over(-0.1, GW)], line: [[...G0, JETTY], [...G1, DECK]] },
    { level: 1, p: [on(0, 0), on(LEN, 0), on(LEN, WID), on(0, WID)], line: [[...on(0, 4), DECK], [...on(LEN, 4), DECK]] },
    { level: 1, p: [by(0, 0), by(JL, 0), by(JL, -JW), by(0, -JW)], line: [[...by(0, -1.8), LANDING], [...by(3, -1.8), JETTY], [...by(JL, -1.8), JETTY]] },
    ...FLIGHTS.map(({ p: [a, b, c, d], from, to }) => ({ level: 1 as const, p: [a, b, c, d], line: [[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, from], [(c[0] + d[0]) / 2, (c[1] + d[1]) / 2, to]] as [number, number, number][] })),
    // the walk along the seawall, the landing at the foot of the jetty, and the walk south
    { level: 1, p: [[880, -216.4], ...EDGE, [914.9, -151.8], [913, -150], [912.6, -152.6], [911.4, -156.6], [907.6, -163], [905.3, -168.2], [902.3, -173.7], [898, -181.6], [893.6, -189.4], [888.5, -203]], line: WALK },
    { level: 1, p: [[913, -150], [914.9, -151.8], ...EDGE2.slice(1), [927.9, -105], [923.6, -120.6], [919, -132], [916.6, -138], [915.2, -144], [914.2, -148]], line: SOUTH },
  ],
  fences: [
    { p: [927.9, -105, 923.6, -120.6, 919, -132, 916.6, -138, 915.2, -141.8], h: 0.45, c: '#cfc6b2', k: 'stone' },
  ],
  grounds: [
    { at: 'Thornton Park', p: [[847.5, -154], [894, -163], [903, -165], [908, -166.5], [912.1, -167.9], [900, -196.4], [887.5, -219.6], [846, -219]] },
    { at: 'Balmain East Wharf', p: [[900, -162], [909, -165], [914, -168], [935, -166], [936, -200], [962, -200], [962, -146], [914, -146], [909, -140], [898, -133], [892, -140], [896, -150]] },
  ],
  // The harbour side of the lots has walls and rails of its own.
  open: [[[846, -152], [884, -160], [884.5, -147.5], [888, -128], [896, -113], [900, -98], [960, -98], [960, -240], [846, -240]]],
  marks: [{ x: 905.4, z: -143, at: 'Balmain East Wharf' }],
  *build(b) {
    yield* seawall(b); yield;
    yield* forecourt(b); yield;
    yield* jetty(b); yield;
    yield* pontoon(b); yield;
    ferry(b); yield;
    yield* park(b); yield;
    boats(b);
  },
};

const BANK: P2[] = [[880, -216.4], [888.5, -203], [893.6, -189.4], [898, -181.6], [902.3, -173.7], [905.3, -168.2], [907.6, -163], [911.4, -156.6], [912.6, -152.6]];
const BANK2: P2[] = [[914.2, -148], [915.2, -144], [916.6, -138], [919, -132], [923.6, -120.6], [927.9, -105]];

/** Treads down a slope, from the edge `a`–`b` to the edge `d`–`c`. */
function flight(b: Brush, [p, q, r, s]: [P2, P2, P2, P2], from: number, to: number, n: number, c = PALE) {
  const m = b.chunks.at(...p), mix = (u: P2, v: P2, t: number): P2 => [u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t];
  for (let k = 0; k < n; k++) {
    const A = mix(p, s, k / n), B = mix(q, r, k / n), C = mix(q, r, (k + 1) / n), D = mix(p, s, (k + 1) / n), y = from + ((to - from) * k) / n + 0.03, z = from + ((to - from) * (k + 1)) / n + 0.03;
    lid(m, upward([A, B, C, D]), y, c);
    for (const [u, v] of [[C, D], [D, C]]) m.poly([[u[0], z - 0.02, u[1]], [v[0], z - 0.02, v[1]], [v[0], y, v[1]], [u[0], y, u[1]]], '#bdb7a9', M.RENDER);
    for (const [u, v] of [[A, D], [B, C]]) for (const [g, h] of [[u, v], [v, u]]) m.poly([[g[0], to - 0.7, g[1]], [h[0], to - 0.7, h[1]], [h[0], y, h[1]], [g[0], y, g[1]]], '#c9c3b4', M.RENDER);
    if (!k) m.poly([[B[0], from - 0.5, B[1]], [A[0], from - 0.5, A[1]], [A[0], y, A[1]], [B[0], y, B[1]]], '#bdb7a9', M.RENDER);
    const e = 0.09 / (long(p, s) / n), E = mix(p, s, (k + 1 - e) / n), F = mix(q, r, (k + 1 - e) / n);
    lid(m, upward([E, F, C, D]), y + 0.012, '#8b8a84', M.PLAIN);
  }
}

function* seawall(b: Brush) {
  // Sandstone down into the water, with a broad coping.
  for (const run of [EDGE, EDGE2]) for (let i = 0; i + 1 < run.length; i++) {
    kerbWall(b, [run[i], run[i + 1]], { h: 0.1, lo: 3.4, t: 0.62, c: i % 2 ? STONE : '#cdbb98', cap: '#e2d8c0', kind: M.STONE, level: walk });
    yield;
  }
  // A stone edge on the landward side, where the bank falls short of the paving.
  kerbWall(b, BANK, { h: 0.03, lo: 0.9, t: 0.34, c: STONE, cap: '#ddd3bd', kind: M.STONE, level: walk, seg: false }); yield;
  kerbWall(b, BANK2, { h: 0.03, lo: 2.8, t: 0.34, c: STONE, cap: '#ddd3bd', kind: M.STONE, level: walk, seg: false }); yield;
  // Squared blocks to sit on, and a ladder for swimmers.
  for (let i = 0; i < 4; i++) {
    const f = wall(EDGE[i + 1], EDGE[i], 0), l = long(EDGE[i], EDGE[i + 1]), m = b.chunks.at(...EDGE[i]);
    for (let x = 1.6; x < l - 1.6; x += 4.6) { const p = f.at(x, 0, 0.9), y = NORTH; m.box(new Frame(p[0], y, p[2], f.ux, f.uz), -0.75, 0, -0.25, 0.75, 0.44, 0.27, '#d9c49c', M.STONE, 'd'); b.discs.push([p[0], p[2], 0.6]); }
    yield;
  }
  { const m = b.chunks.at(909, -175.2); for (const s of [0, 0.5]) { const x = 909.1 + s * 0.4, z = -175.2 + s * 0.92; m.rod([x, NORTH - 2.4, z], [x, NORTH + 0.95, z], 0.03, 0.03, STEEL, 5); m.rod([x, NORTH + 0.95, z], [x - 0.6, NORTH + 0.8, z - 0.25], 0.03, 0.03, STEEL, 5); } for (let k = 0; k < 6; k++) m.rod([909.1, NORTH - 0.3 - k * 0.32, -175.2], [909.3, NORTH - 0.3 - k * 0.32, -174.74], 0.022, 0.022, STEEL, 4); }
  // Two benches back to back, with black legs, every dozen metres.
  for (const [x, z] of [[886.4, -213], [891.4, -201.8], [897.2, -188.4], [902.6, -177]]) for (const s of [0, 1]) bench(b.chunks.at(x, z), x - 0.32 + s * 0.64, z - 0.14 + s * 0.28, -1.98 + s * Math.PI, 2.2, '#b99a72', '#3f4144');
  yield;
  // Pipe rails south of the jetty, where people fish.
  rail(b, [EDGE2[0], ...EDGE2.slice(1)], { h: 1.12, c: STEEL, rails: [1, 0.78, 0.56, 0.34, 0.14], at: (x, z) => ground(x - 0.5, z) + 0.02 });
  yield;
}

function lamp(b: Brush, x: number, z: number, h = 6.6) {
  const m = b.chunks.at(x, z), y = ground(x, z), DARK = '#a3abae';
  m.rod([x, y - 0.2, z], [x, y + 0.5, z], 0.11, 0.1, DARK, 8); m.rod([x, y + 0.5, z], [x, y + h, z], 0.065, 0.05, DARK, 7);
  m.rod([x, y + h, z], [x, y + h + 0.12, z], 0.3, 0.3, DARK, 10); m.rod([x, y + h - 0.16, z], [x, y + h, z], 0.16, 0.24, '#f5ecc8', 10);
  b.discs.push([x, z, 0.14]);
}

function* forecourt(b: Brush) {
  // A pale concrete wall round the outside of the turning circle, a pipe along its top, and black and yellow stripes where a bus might meet it.
  const walls: P2[][] = [[[899.4, -162.4], [903.9, -161.4], [907, -154.6], [911.2, -146.6], [912.4, -146.3], [913.2, -143.3]], [[913.6, -141.1], [911, -140.6], [905, -136.6], [900, -132], [891.6, -129.4]]];
  for (const w of walls) {
    kerbWall(b, w, { h: 0.86, lo: 0.7, t: 0.26, c: PALE, cap: '#e8e4d8' });
    rail(b, w, { h: 1.24, c: STEEL, rails: [1], seg: false, every: 1.9 });
    yield;
    for (let i = 0; i + 1 < w.length; i++) {
      const l = long(w[i], w[i + 1]), inner = wall(w[i], w[i + 1], 0), m = b.chunks.at(...w[i]);
      if (w[i][0] < 906) continue;
      for (let x = 0.5; x < l - 0.6; x += 2.6) for (let k = 0; k < 6; k++) {
        const P = (u: number, h: number): V3 => { const p = inner.at(x + u, 0, 0.14); return [p[0], ground(p[0], p[2]) + h, p[2]]; }, u = k * 0.1;
        m.poly([P(u, 0.56), P(u + 0.1, 0.56), P(u + 0.22, 0.76), P(u + 0.12, 0.76)], k % 2 ? '#3a3a3d' : '#f0bd35', M.PLAIN);
      }
    }
    yield;
  }
  for (const f of FLIGHTS) flight(b, f.p, f.from, f.to, f.n);
  for (const [p, q] of [[[913.2, -143.2], [915.4, -143.8]], [[913.7, -141.2], [915.9, -141.8]], [[902.1, -167.7], [904.2, -168.6]]] as [P2, P2][]) rail(b, [p, q], { h: 0.95, c: STEEL, rails: [1, 0.55], every: 1.2 });
  yield;
  // The ramp: down the bank from the park, round by the hedge, then beside the wall to the jetty.
  rail(b, [[888.6, -176.3], [896.2, -167.2], [902.1, -167.7]], { h: 1, c: STEEL, mesh: '#b9c0c0', every: 1.7 });
  rail(b, [[887.2, -175.1], [895.2, -165.6], [899.8, -165]], { h: 1, c: STEEL, mesh: '#b9c0c0', every: 1.7 });
  yield;
  rail(b, [[905.7, -164.2], [908.2, -160.4], [911.2, -154.6]], { h: 1, c: STEEL, mesh: '#b9c0c0', every: 1.7 });
  hedge(b, 890.6, -177.2, 896, -168.6, 0.9, ['#a9b74f', '#bcc65e', '#93a648']); hedge(b, 896, -168.6, 903, -170, 0.9, ['#a9b74f', '#bcc65e', '#93a648']);
  yield;
  // Strappy planting in the beds on both sides of the wall.
  for (const [x, z] of [[901.6, -160.7], [903.6, -159.4], [905, -157], [906.2, -154.6], [907.4, -152], [908.6, -149.6], [908, -162], [909.4, -159.4], [905.8, -138.4], [902.8, -136], [900.2, -133.4], [896.6, -131.6], [893.4, -131]]) {
    if (kerb(x, z, 0.5)[0] !== x) continue;
    spill(b, x, z, 0.32, [0.8, 0.42, 0.8], ['#7f9c56', '#94ad62', '#a9b76a', '#6d8a4e'], 26, 0.4);
  }
  yield;
  // The green disc that means ferries, and the board under it.
  { const [x, z] = kerb(897.4, -162.4, 0.5), m = b.chunks.at(x, z), y = postSign(m, x, z, 4, '#8c9296'), f = disc(m, x, z, 0.2, y + 3.6, 0.46, '#3f8a5a', '#f4f1e6', 22), g = new Frame(f.ox, f.oy, f.oz, -f.ux, -f.uz); for (const h of [f, g]) { b.signs.add(h, 0, -0.24, 0.06, 0.4, 0.48, 'F', '#3f8a5a', '#f6f3ea'); b.signs.add(h, 0, -0.84, 0.06, 1.5, 0.3, 'Balmain East Wharf', '#3f8a5a', '#f6f3ea', true); } m.box(f, -0.76, -0.86, -0.05, 0.76, -0.52, 0.05, '#3f8a5a'); b.discs.push([x, z, 0.1]); }
  lamp(b, 912.6, -157.6); lamp(b, 912.4, -139.6); lamp(b, 919.6, -134); lamp(b, 926, -112);
  yield;
  // Bricks underfoot, and the bus shelter, on the island.
  for (let v = 0; v < 6; v++) for (let u = 0; u < 20; u++) {
    const x = 885.6 + u * 0.447 - (v + 0.5) * 0.447, z = -149.3 + u * 0.224 + (v + 0.5) * 0.894;
    if (x > 886.6 && !roadAt(x, z) && !roadAt(x + 0.5, z - 0.5) && !roadAt(x + 0.6, z + 0.2)) strip(b.chunks.at(x, z), x - 0.23, z - 0.115, x + 0.23, z + 0.115, 1, u % 7 === 3 ? '#8d8580' : '#b58a7c', M.BRICK, 0.02);
  }
  yield;
  const s: P2 = [887.5, -145.8], e: P2 = [888.6, -140.9], f = wall(e, s, ground(889, -143.4) + 0.06), l = long(s, e), m = b.chunks.at(...s), G = '#3f6b57';
  for (const x of [0.04, l / 2, l - 0.04]) for (const z of [0.05, 1.35]) m.rod(f.at(x, -0.3, z), f.at(x, 2.35, z), 0.045, 0.045, G, 5);
  m.box(f, -0.25, 2.35, -0.25, l + 0.25, 2.5, 1.75, G); m.box(f, -0.2, 2.5, -0.2, l + 0.2, 2.56, 1.7, '#dfe2dc');
  m.box(f, 0, 0.35, 0.02, l, 2.1, 0.05, '#a9c0c4', M.GLASS); for (const y of [0.35, 1.2, 2.1]) m.box(f, 0, y - 0.03, 0, l, y + 0.03, 0.08, G);
  m.box(f, 0.3, 0.42, 0.25, l - 0.3, 0.48, 0.65, '#b7814d'); for (const x of [0.6, l - 0.6]) m.box(f, x, 0, 0.35, x + 0.06, 0.42, 0.55, G);
  b.signs.add(f, l / 2, 2.36, 1.76, 1.6, 0.13, 'Balmain East Wharf', G, '#f4f1e6', true);
  { const p = f.at(0, 0, 0), q = f.at(l, 0, 0); b.segs.push([p[0], p[2], q[0], q[2]]); }
}

function* jetty(b: Brush) {
  // Two beams and a slab on round piles.
  const m = b.chunks.at(...by(JL / 2, 0));
  m.box(JET, 0, JETTY - 0.42, -JW - 0.08, JL + 0.06, JETTY - 0.02, 0.08, PALE, M.RENDER, 'dt');
  for (const z of [0.09, -JW - 0.12]) m.box(JET, 0, JETTY - 0.14, z - 0.02, JL + 0.06, JETTY + 0.12, z + 0.05, '#c9c5ba', M.RENDER);
  for (let x = 4; x < JL; x += 5.6) { for (const z of [-0.5, -JW + 0.5]) m.rod(JET.at(x, SEA - 1.6, z), JET.at(x, JETTY - 0.4, z), 0.26, 0.26, '#b7b2a6', 9); m.box(JET, x - 0.34, JETTY - 0.86, -JW - 0.05, x + 0.34, JETTY - 0.4, 0.05, '#cbc6bb', M.RENDER, 't'); }
  yield;
  const flat = () => JETTY + 0.08, R = { h: 1.12, c: STEEL, rails: [1, 0.8, 0.62, 0.44, 0.26, 0.1], at: flat, every: 2 };
  rail(b, [by(0, 0.02), by(JL, 0.02), by(JL, -JW - 0.02), over(-0.3, GW + 0.1)], R); yield;
  rail(b, [over(-0.3, -GW - 0.1), by(0, -JW - 0.02)], R); yield;
  // The gangway: a white truss each side, stepping down to the pontoon.
  const lvl = (l: number) => JETTY + (DECK - JETTY) * (l / GL), n = 9;
  for (const s of [-GW - 0.06, GW + 0.06]) {
    const P = (l: number, h: number): V3 => gang.at(l, lvl(l) + h, s);
    for (const h of [-0.12, 0.2, 1.32]) m.rod(P(-0.2, h), P(GL, h), h > 1 ? 0.07 : 0.055, h > 1 ? 0.07 : 0.055, '#eceae2', 4);
    for (let k = 0; k <= n; k++) { const x = (GL * k) / n; m.rod(P(x, -0.12), P(x, 1.32), 0.045, 0.045, '#eceae2', 4); if (k < n) m.rod(P(x, k % 2 ? 1.32 : 0), P(x + GL / n, k % 2 ? 0 : 1.32), 0.035, 0.035, '#e3e1d8', 4); }
    m.rod(P(0, 0.92), P(GL, 0.92), 0.03, 0.03, STEEL, 5);
    const p = over(-0.2, s), q = over(GL, s); b.segs.push([...p, ...q]);
  }
  { const q = [[0, -GW], [GL, -GW], [GL, GW], [0, GW]].map(([l, s]): V3 => gang.at(l, lvl(l) - 0.1, s)); m.poly(q, '#b9bab4'); for (let k = 1; k < 34; k++) { const x = (GL * k) / 34; m.poly([gang.at(x, lvl(x) + 0.035, GW), gang.at(x + 0.05, lvl(x) + 0.035, GW), gang.at(x + 0.05, lvl(x) + 0.035, -GW), gang.at(x, lvl(x) + 0.035, -GW)], '#a9aca8'); } }
  yield;
  // What is left of an older jetty.
  for (const [ax, az, bx, bz] of [[925.6, -161.2, 928.8, -160.4], [931.6, -160.4, 934.8, -159.6]]) {
    for (const [x, z] of [[ax, az], [bx, bz]]) m.rod([x, SEA - 1.4, z], [x, SEA + 1.75, z], 0.2, 0.17, '#83796c', 8);
    m.rod([ax - 0.5, SEA + 1.35, az - 0.12], [bx + 0.5, SEA + 1.35, bz + 0.12], 0.14, 0.14, '#8d8274', 6);
  }
}

function* pontoon(b: Brush) {
  const m = b.chunks.at(...on(LEN * 0.4, WID / 2)), f = PON, d = DECK;
  m.box(f, 0, SEA - 0.5, 0, LEN, d - 0.05, WID, '#59606a', M.PLAIN, 'dt'); m.box(f, -0.08, d - 0.34, -0.08, LEN + 0.08, d + 0.03, 0.06, '#d9d6cb'); m.box(f, -0.08, d - 0.34, WID - 0.06, LEN + 0.08, d + 0.03, WID + 0.08, '#d9d6cb');
  for (const x of [-0.08, LEN - 0.06]) m.box(f, x, d - 0.34, 0.06, x + 0.14, d + 0.03, WID - 0.06, '#d9d6cb');
  for (let x = 1.6; x < LEN; x += 2.4) m.box(f, x, SEA - 0.4, WID + 0.06, x + 0.3, d - 0.02, WID + 0.26, '#3c4046');
  // Black piles with white caps, through collars at its edges.
  for (const [x, z] of [[2.2, -0.75], [LEN - 2.2, -0.75], [LEN / 2, -0.75], [-0.8, WID - 1.6], [LEN + 0.8, WID - 1.6]]) {
    m.rod(f.at(x, SEA - 2, z), f.at(x, d + 3.1, z), 0.38, 0.38, '#3d4147', 12); m.rod(f.at(x, d + 3.1, z), f.at(x, d + 3.75, z), 0.42, 0.04, '#f1efe8', 12);
    m.box(f, x - 0.6, d - 0.3, Math.min(z, z < 0 ? 0 : z) - 0.55, x + 0.6, d - 0.02, z < 0 ? 0 : z + 0.55, '#a7abab');
  }
  yield;
  // Tactile yellow along the boarding side, and bollards.
  m.box(f, 0.5, d, WID - 0.95, LEN - 0.5, d + 0.035, WID - 0.65, '#e9bf45');
  for (const x of [3, 10, 20, 26.6]) { m.rod(f.at(x, d, WID - 0.32), f.at(x, d + 0.42, WID - 0.32), 0.11, 0.09, '#3f4348', 8); m.rod(f.at(x - 0.24, d + 0.34, WID - 0.32), f.at(x + 0.24, d + 0.34, WID - 0.32), 0.05, 0.05, '#3f4348', 5); }
  // The long roof: one gentle slope, silver over a white soffit, on steel posts.
  const x0 = 4.8, x1 = LEN - 1, z0 = 0.5, z1 = WID - 1.1, lo = d + 3.05, hi = d + 3.85, y = (z: number) => lo + ((hi - lo) * (z - z0)) / (z1 - z0), P = (x: number, z: number, o = 0) => f.at(x, y(z) + o, z);
  m.poly([P(x0, z1, 0.16), P(x1, z1, 0.16), P(x1, z0, 0.16), P(x0, z0, 0.16)], '#c3cbcc', M.IRON); m.poly([P(x0, z0, -0.02), P(x1, z0, -0.02), P(x1, z1, -0.02), P(x0, z1, -0.02)], '#efece2', M.BOARD);
  for (const [a, c] of [[[x0, z0], [x1, z0]], [[x1, z0], [x1, z1]], [[x1, z1], [x0, z1]], [[x0, z1], [x0, z0]]] as [P2, P2][]) for (const w of [0, 1]) { const q = [P(...a, -0.1), P(...c, -0.1), P(...c, 0.2), P(...a, 0.2)]; m.poly(w ? q.reverse() : q, '#eceae1'); }
  for (let k = 0; k <= 6; k++) {
    const x = x0 + 0.7 + ((x1 - x0 - 1.4) * k) / 6;
    for (const z of [1.5, 5.4]) { m.rod(f.at(x, d, z), f.at(x, y(z) - 0.2, z), 0.085, 0.085, '#e4e2da', 8); const p = on(x, z); b.discs.push([...p, 0.14]); }
    m.rod(P(x, z0 + 0.1, -0.12), P(x, z1 - 0.1, -0.12), 0.09, 0.09, '#dcdad1', 4);
  }
  yield;
  // Glass at the back and between the seats, with a white line at eye height.
  for (let k = 0; k < 6; k++) {
    const u = x0 + 0.7 + ((x1 - x0 - 1.4) * k) / 6 + 0.12, v = u + (x1 - x0 - 1.4) / 6 - 0.24;
    if (k === 2) continue;
    for (const w of [0, 1]) { const q = [f.at(u, d + 0.15, 1.5), f.at(v, d + 0.15, 1.5), f.at(v, d + 2.2, 1.5), f.at(u, d + 2.2, 1.5)]; m.poly(w ? q.reverse() : q, '#a4bcc2', M.GLASS, [0, 0, 1, 0, 1, 1, 0, 1]); }
    for (const h of [0.12, 2.2]) m.rod(f.at(u, d + h, 1.5), f.at(v, d + h, 1.5), 0.03, 0.03, '#dfe2de', 4); m.box(f, u, d + 1.25, 1.48, v, d + 1.3, 1.52, '#f4f2ea');
    m.box(f, u + 0.4, d + 0.42, 1.75, v - 0.4, d + 0.48, 2.2, '#b98a5c'); for (const x of [u + 0.7, v - 0.75]) m.box(f, x, d, 1.85, x + 0.05, d + 0.42, 2.1, '#6d7276');
  }
  { const p = on(x0 + 0.7, 1.7), q = on(x1 - 0.7, 1.7); b.segs.push([...p, ...q]); b.solids.push({ p: [p, q, on(x1 - 0.7, 1.4), on(x0 + 0.7, 1.4)], top: d + 4 }); }
  // Its name along the fascia, both sides, and the green panels by the gangway.
  const W = f, E = new Frame(...f.at(LEN, 0, 0), -f.ux, -f.uz);
  m.box(f, 14.4, y(z1) - 0.16, z1 + 0.01, 19.4, y(z1) + 0.3, z1 + 0.07, '#3f8a5a'); b.signs.add(W, 16.9, y(z1) - 0.12, z1 + 0.085, 4.6, 0.38, 'Balmain East', '#3f8a5a', '#f6f3ea');
  m.box(f, 7, lo - 0.16, z0 - 0.07, 12, lo + 0.3, z0 - 0.01, '#3f8a5a'); b.signs.add(E, LEN - 9.5, lo - 0.12, -z0 + 0.085, 4.6, 0.38, 'Balmain East', '#3f8a5a', '#f6f3ea');
  for (const [x, t] of [[6.4, 'Balmain East'], [24, 'Ferries']] as [number, string][]) { m.box(f, x, d, 6.2, x + 0.1, d + 2.3, 7.1, '#3f8a5a'); const s = new Frame(...f.at(x - 0.02, 0, 6.65), -f.uz, f.ux), q = new Frame(...f.at(x + 0.12, 0, 6.65), f.uz, -f.ux); for (const h of [s, q]) { b.signs.add(h, 0, d + 1.75, 0.02, 0.84, 0.3, t, '#3f8a5a', '#f6f3ea', true); b.signs.add(h, 0, d + 0.85, 0.02, 0.6, 0.8, 'F', '#f4f1e6', '#3f8a5a'); } const p = on(x, 6.2), r = on(x, 7.1); b.segs.push([...p, ...r]); }
  yield;
  for (const [x, z] of [[5.6, 4.4], [5.6, 5.2]]) { m.rod(f.at(x, d, z), f.at(x, d + 1.05, z), 0.05, 0.05, '#5a6066', 6); m.box(f, x - 0.1, d + 1.02, z - 0.1, x + 0.1, d + 1.32, z + 0.1, '#e8e6df'); m.box(f, x - 0.08, d + 1.14, z + 0.1, x + 0.08, d + 1.26, z + 0.11, '#e2873c'); }
  // Rails all round, but for the gangway and the side the ferries come to.
  const R = { h: 1.12, c: STEEL, rails: [1, 0.8, 0.6, 0.4, 0.2], at: () => DECK, every: 2 };
  rail(b, [on(0.1, 3), on(0.1, 0.12), on(LEN - 0.1, 0.12), on(LEN - 0.1, WID - 0.2)], R); yield;
  rail(b, [on(0.1, 6.1), on(0.1, WID - 0.2)], R);
  b.segs.push([...on(0, WID - 0.3), ...on(LEN, WID - 0.3)]);
  // A lifebuoy.
  buoy(m, f.at(LEN - 0.3, d + 1.1, 5.4), f.uz, -f.ux);
}

type Outline = [l: number, s: number][];
/** The sides of a shape between two heights, drawn in at the foot by `k`. */
function sides(m: Mesher, P: (l: number, h: number, s: number) => V3, o: Outline, h0: number, h1: number, c: string, kind: number = M.PLAIN, k = 1) {
  o.forEach(([l, s], i) => { const [l1, s1] = o[(i + 1) % o.length]; m.poly([P(l * k, h0, s * k), P(l1 * k, h0, s1 * k), P(l1, h1, s1), P(l, h1, s)], c, kind); });
}
const flat = (m: Mesher, P: (l: number, h: number, s: number) => V3, o: Outline, h: number, c: string) => m.poly([...o].reverse().map(([l, s]) => P(l, h, s)), c, M.PLAIN, undefined, [0, 1, 0]);
/** Both ends alike, as wide as `w` amidships and `e` at the very ends. */
const spindle = (L: number, w: number, e: number, t = 0.72): Outline => [[-L, -e], [-L * t, -w * 0.95], [-L * 0.45, -w], [L * 0.45, -w], [L * t, -w * 0.95], [L, -e], [L, e], [L * t, w * 0.95], [L * 0.45, w], [-L * 0.45, w], [-L * t, w * 0.95], [-L, e]];

/** One of the green and cream harbour ferries, the same at both ends, lying at the pontoon. */
function ferry(b: Brush) {
  const at = PON.at(14.8, 0, WID + 4.75), m = b.chunks.at(at[0], at[2]), { ux, uz } = PON;
  const P = (l: number, h: number, s: number): V3 => [at[0] + ux * l - uz * s, SEA + h, at[2] + uz * l + ux * s];
  const G = '#3f7a56', DEEP = '#2f6147', CREAM = '#f0e3ae', PALER = '#f6eecb', L = 12.7, W = 4.15;
  const hull = spindle(L, W, 2.1);
  sides(m, P, hull, -0.4, 1.35, G, M.PLAIN, 0.95); sides(m, P, spindle(L + 0.1, W + 0.1, 2.15), 1.3, 1.5, '#e9c44c'); sides(m, P, hull, 1.5, 2.15, DEEP); flat(m, P, hull, 1.62, '#a9aeac');
  // The main deck's cabin, with a band of windows and doors amidships.
  const cabin = spindle(9.7, W - 0.12, 3.2, 0.86), deck2 = spindle(L - 0.5, W + 0.05, 2.3);
  sides(m, P, cabin, 1.6, 3.95, CREAM); sides(m, P, deck2, 3.9, 4.2, G); flat(m, P, deck2, 4.2, '#c9cbc4'); m.poly(deck2.map(([l, s]) => P(l, 3.9, s)), PALER);
  const pane = (l0: number, l1: number, h0: number, h1: number, s: number, c = '#5f7078') => { for (const e of [1, -1]) { const q = [P(l0, h0, e * s), P(l1, h0, e * s), P(l1, h1, e * s), P(l0, h1, e * s)]; m.poly(e > 0 ? q : q.reverse(), c, M.GLASS, e > 0 ? [0, 0, 1, 0, 1, 1, 0, 1] : [0, 1, 1, 1, 1, 0, 0, 0]); } };
  const w = W - 0.1;
  for (const [l0, l1] of [[-4.2, -2.7], [-2.5, -1], [1, 2.5], [2.7, 4.2]]) pane(l0, l1, 2.55, 3.55, w);
  for (const e of [1, -1]) { const q = [P(-0.75, 1.62, e * w), P(0.75, 1.62, e * w), P(0.75, 3.6, e * w), P(-0.75, 3.6, e * w)]; m.poly(e > 0 ? q : q.reverse(), '#4d5a5c'); }
  // Posts at the open ends, and the rail round them.
  const ends = (o: Outline, h: number, up: number, c: string, bars: number[]) => { for (const e of [1, -1]) { const run: Outline = [[L * 0.5 * e, o[3][1]], [o[4][0] * e, o[4][1]], [o[5][0] * e, o[5][1]], [o[6][0] * e, o[6][1]], [o[7][0] * e, o[7][1]], [L * 0.5 * e, o[8][1]]]; for (let i = 0; i + 1 < run.length; i++) { const [p, q] = [run[i], run[i + 1]], n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 1.3)); for (const t of bars) m.rod(P(p[0], h + up * t, p[1]), P(q[0], h + up * t, q[1]), 0.03, 0.03, c, 4); for (let k = 0; k < n; k++) { const l = p[0] + ((q[0] - p[0]) * k) / n, s = p[1] + ((q[1] - p[1]) * k) / n; m.rod(P(l, h, s), P(l, h + up, s), 0.032, 0.032, c, 4); } } } };
  ends(spindle(L - 0.25, W - 0.15, 1.95), 2.1, 0.5, '#e9e5d2', [1]);
  for (const e of [1, -1]) for (const s of [1, -1]) m.rod(P(e * 11, 1.6, s * 2.9), P(e * 11, 3.9, s * 2.9), 0.06, 0.06, PALER, 6);
  // The upper deck: a long saloon, open at both ends under the roof, then the wheelhouses.
  const saloon = spindle(6.6, W - 0.75, W - 0.95, 0.9), roof = spindle(9.4, W - 0.35, 2.6, 0.86);
  sides(m, P, saloon, 4.2, 6.35, PALER); sides(m, P, roof, 6.35, 6.6, CREAM); flat(m, P, roof, 6.6, '#e6dcb4'); m.poly(roof.map(([l, s]) => P(l, 6.35, s)), PALER);
  for (let k = 0; k < 6; k++) pane(-5.6 + k * 1.9, -3.95 + k * 1.9, 4.95, 5.95, W - 0.72);
  for (const e of [1, -1]) for (const s of [1, -1]) m.rod(P(e * 8.6, 4.2, s * 2.9), P(e * 8.6, 6.35, s * 2.9), 0.05, 0.05, PALER, 6);
  ends(spindle(L - 0.75, W - 0.12, 2.1), 4.2, 1.05, '#efe9cf', [1, 0.75, 0.5, 0.25]);
  for (const e of [1, -1]) {
    const o: Outline = ([[5, -1.5], [7.6, -1.35], [8.1, -0.7], [8.1, 0.7], [7.6, 1.35], [5, 1.5]] as Outline).map(([l, s]) => [l * e, s * e]);
    sides(m, P, o, 6.6, 7.4, CREAM); sides(m, P, o.map(([l, s]): [number, number] => [l * 1.004, s * 1.01]), 7.4, 8.3, '#5f7078', M.GLASS); const cap = o.map(([l, s]): [number, number] => [l * 1.03, s * 1.14]); sides(m, P, cap, 8.3, 8.48, G); flat(m, P, cap, 8.48, PALER);
    for (let i = 0; i < o.length; i++) m.rod(P(o[i][0], 7.4, o[i][1]), P(o[i][0], 8.3, o[i][1]), 0.05, 0.05, CREAM, 4);
  }
  m.box(new Frame(...P(-1.1, 0, -0.9), ux, uz), 0, 6.6, 0, 2.2, 8.1, 1.8, G); m.box(new Frame(...P(-1.15, 0, -0.95), ux, uz), 0, 7.55, 0, 2.3, 7.85, 1.9, '#e9c44c');
  m.rod(P(0, 8.1, 0), P(0, 11.2, 0), 0.05, 0.03, '#eceae2', 6); m.rod(P(0, 10, -0.9), P(0, 10, 0.9), 0.025, 0.025, '#eceae2', 4);
  // Its name, on both sides of both ends.
  for (const [e, l] of [[1, 6.6], [1, -6.6], [-1, 6.6], [-1, -6.6]]) { const p = P(l, 0, e * (W - 0.04)); b.signs.add(new Frame(p[0], SEA, p[2], e * ux, e * uz), 0, 3.35, 0.05, 2, 0.34, 'FISHBURN', CREAM, DEEP); }
  for (const l of [-3.6, 3.6]) for (const e of [1, -1]) { buoy(m, P(l, 4.75, e * (W - 0.02)), ux, uz); m.rod(P(l, 4.2, e * (W - 0.02)), P(l, 4.5, e * (W - 0.02)), 0.02, 0.02, CREAM, 4); }
}

function* park(b: Brush) {
  // A low dark rendered wall in panels along the street, open where the paths come out.
  const a: P2 = [847.7, -153.8], z: P2 = [893, -162.6], f = wall(a, z, 0), l = long(a, z), c = '#8f9088';
  for (const [x0, x1] of [[0, 28], [31.2, l - 1.8]]) {
    const n = Math.round((x1 - x0) / 3.1), P = (x: number): P2 => { const p = f.at(x, 0, 0); return [p[0], p[2]]; };
    kerbWall(b, [P(x0), P(x1)], { h: 0.84, lo: 0.5, t: 0.24, c, cap: '#a5a69f' });
    for (let k = 0; k <= n; k++) { const [x, w] = P(x0 + ((x1 - x0) * k) / n), y = ground(x, w), m = b.chunks.at(x, w), g = new Frame(x, y, w, f.ux, f.uz); m.box(g, -0.2, -0.4, -0.2, 0.2, 0.98, 0.2, '#86877f', M.RENDER, 'd'); m.box(g, -0.25, 0.98, -0.25, 0.25, 1.05, 0.25, '#a9aaa2', M.RENDER, 'd'); }
    yield;
  }
  { const [x, w] = [878.4, -160.6], m = b.chunks.at(x, w), g = new Frame(x + 2.2, ground(x, w), w + 0.3, f.ux, f.uz); for (const s of [-0.85, 0.85]) m.box(g, s - 0.05, -0.2, -0.05, s + 0.05, 1.5, 0.05, '#6b5d4e'); m.box(g, -1, 0.75, 0.05, 1, 1.4, 0.1, '#5a7a5c'); b.signs.add(g, 0, 0.8, 0.115, 1.9, 0.52, 'Thornton Park', '#5a7a5c', '#f4f1e6'); b.discs.push([g.ox, g.oz, 0.9]); }
  // The rose bed: a clipped ring, then roses.
  for (const [r, n] of [[5, 22], [3, 12]]) for (const [i, [x, w]] of circle(866, -181.8, r, n).entries()) { spill(b, x, w, 0.42, [0.62, 0.46, 0.62], i % 2 ? ['#d88a94', '#e7aeb0', '#6f8f52'] : ['#e9d9c4', '#d3667a', '#7f9c5c'], 20, 0.3); if (i % 8 === 7) yield; }
  hedge(b, 865.4, -181.8, 866.8, -181.8, 1.1);
  b.discs.push([866, -181.8, 5.7]);
  yield;
  // A round lookout with a table, and seats that watch the water.
  const [x, w] = [882, -189.3], m = b.chunks.at(x, w), y = ground(x, w);
  { const ring = circle(x, w, 3.5, 14); for (let i = 0; i < 9; i++) kerbWall(b, [ring[(i + 10) % 14], ring[(i + 11) % 14]], { h: 0.42, t: 0.42, c: STONE, cap: '#e2d8c0', kind: M.STONE }); }
  m.rod([x, y, w], [x, y + 0.7, w], 0.16, 0.16, '#a9a498', 8); m.rod([x, y + 0.7, w], [x, y + 0.78, w], 0.75, 0.75, '#c9c1b0', 14); b.discs.push([x, w, 0.8]);
  for (const k of [0, 1, 2]) { const u = x + Math.cos(k * 2.09 + 0.5) * 1.25, v = w + Math.sin(k * 2.09 + 0.5) * 1.25; m.rod([u, y, v], [u, y + 0.44, v], 0.2, 0.22, '#c9c1b0', 9); b.discs.push([u, v, 0.25]); }
  yield;
  for (const [u, v, q] of [[872.6, -164.8, -2.7], [880, -178, 1.2], [874.6, -196.6, 1.2], [858, -170, 1.6], [889.4, -169, 1.1], [873.4, -207.4, 1.2]]) bench(b.chunks.at(u, v), u, v, q, 1.9, '#b7814d', '#4a5a50');
  hedge(b, 875.4, -209.6, 875, -214, 0.9, ['#a9b74f', '#bcc65e', '#93a648']); hedge(b, 875, -214.4, 883.6, -217.8, 0.9, ['#a9b74f', '#bcc65e', '#93a648']);
  lamp(b, 874.2, -170.8, 4.6); lamp(b, 886.6, -183.4, 4.6); lamp(b, 893.8, -164.2);
  yield;
  // Leaves and strappy tufts along the foot of the bank.
  for (const [u, v] of [[899.6, -177], [896, -183.6], [892, -191], [889, -198], [886.4, -204.6], [893.6, -172.4], [897.6, -171.4]]) { spill(b, u, v, 0.4, [1.2, 0.5, 1.2], ['#7f9c56', '#94ad62', '#a9b76a', '#c2b877'], 28, 0.42); }
}

/** Yachts on moorings off the wharf, and a tender tied up by the steps. */
function boats(b: Brush) {
  for (const [x, z, a, L, c] of [[974, -134, 0.5, 9.6, '#f1efe8'], [986, -208, 0.8, 8.4, '#4f6785'], [962, -232, 0.4, 7.6, '#f1efe8'], [935, -118, 0.7, 5.2, '#e9e4d4'], [1004, -168, 0.6, 10.4, '#f1efe8']] as [number, number, number, number, string][]) {
    const m = b.chunks.at(x, z), ux = Math.cos(a), uz = Math.sin(a), P = (l: number, h: number, s: number): V3 => [x + ux * l - uz * s, SEA + h, z + uz * l + ux * s], w = L * 0.16;
    const o: Outline = [[-L / 2, -w * 0.72], [0, -w], [L * 0.3, -w * 0.62], [L / 2, 0], [L * 0.3, w * 0.62], [0, w], [-L / 2, w * 0.72]];
    sides(m, P, o, -0.3, 0.85, c, M.PLAIN, 0.86); sides(m, P, o, 0.85, 0.95, '#c9a468'); flat(m, P, o, 0.92, '#e6dcc6');
    const cab: Outline = [[-L * 0.12, -w * 0.6], [L * 0.18, -w * 0.5], [L * 0.26, 0], [L * 0.18, w * 0.5], [-L * 0.12, w * 0.6]]; sides(m, P, cab, 0.92, 1.4, '#f4f2ea'); sides(m, P, cab.map(([l, s]): [number, number] => [l * 1.01, s * 1.02]), 1.06, 1.26, '#5f7078', M.GLASS); flat(m, P, cab, 1.4, '#f4f2ea');
    if (L < 6) continue;
    m.rod(P(L * 0.12, 0.9, 0), P(L * 0.12, L * 1.25, 0), 0.07, 0.04, '#e4e6e4', 6); m.rod(P(L * 0.12, 1.9, 0), P(-L * 0.36, 1.85, 0), 0.05, 0.05, '#e4e6e4', 5); m.rod(P(L * 0.1, 2.02, 0), P(-L * 0.34, 1.97, 0), 0.13, 0.1, '#4f6f95', 6);
    for (const [l, s] of [[L / 2, 0], [-L / 2, 0], [L * 0.1, w * 0.9], [L * 0.1, -w * 0.9]]) m.rod(P(l, 0.9, s), P(L * 0.12, L * 1.24, 0), 0.012, 0.012, '#b9bcbb', 3);
  }
}
