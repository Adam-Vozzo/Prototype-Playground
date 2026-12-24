import { ground } from '../land';
import { sash, STOREY } from '../kit';
import { Frame, type V3 } from '../mesher';
import { hedge } from '../props';
import type { Brush, P2, Part } from '../section';
import { M } from '../shaders';
import type { House } from '../town';
import { lid, lights, long, rail, shell, skin, spot, wall } from './bits';

const WHITE = '#efebe0', CREAM = '#ece2c9', SOOT = '#565c62', FRAME = '#59615f';

/** The north side, backing on to the park. Plans from the aerial photograph; the fronts are in keeping, not copied. */
const N16: House = { f: [256.9, -130.8, 262.8, -131.2], d: 12, s: 2, roof: 'flat', rc: '#e2ded2', rk: 'flat', wall: 'render', wc: '#ece6d8', trim: '#8d9794', plain: true, dn: '..', up: 'vv', dark: FRAME, blank: true };
const N18: House = { f: [263.7, -135.2, 270.9, -135.8], d: 11.3, s: 2, roof: 'gable', rc: '#e6e6e0', rk: 'iron', wall: 'board', wc: '#dfe3dc', trim: WHITE, plain: true, up: 'ww', dn: '..', solar: true, pitch: 0.35, blank: true };
const N20: House = { f: [275.2, -138, 281.2, -140.6], d: 12.5, s: 2, roof: 'flat', rc: '#e8e6de', rk: 'flat', wall: 'render', wc: '#b9c4b4', trim: WHITE, door: '#a8583f', dn: 'dg', up: 'vv', dark: FRAME, blank: true, at: '20 Hart Street' };
const N22: House = { f: [283.5, -137.4, 290.7, -140.5], d: 17.5, s: 2, roof: 'flat', rc: '#e8e6de', rk: 'flat', wall: 'render', wc: WHITE, trim: '#f6f2e8', door: '#b98a5c', dn: '.dg', up: 'vVv', dark: SOOT, solar: true, blank: true, at: '22 Hart Street' };
const N24: House = { f: [292.3, -142.3, 299.5, -145.4], d: 18.5, s: 2, roof: 'hip', rc: '#e3ddcd', rk: 'iron', wall: 'render', wc: CREAM, trim: WHITE, door: '#54708c', dn: 'wdg', up: 'wfw', dark: '#8d9794', deck: { d: 1.3, c: WHITE, rail: 'bars', railc: '#6c7674' }, blank: true, at: '24 Hart Street' };
const N26: House = { f: [300.1, -145.4, 306.4, -148.6], d: 18, s: 2, roof: 'skillion', rc: '#e9e7e0', rk: 'iron', wall: 'board', wc: '#e3dfd2', trim: '#4f575a', door: '#c98f5c', dn: 'dg', up: 'vv', dark: SOOT, blank: true, at: '26 Hart Street' };
const N28: House = { f: [308.2, -150.9, 315.5, -154.6], d: 15.5, s: 2, roof: 'flat', rc: '#b6bbb8', rk: 'flat', wall: 'render', wc: '#cfd2cb', trim: '#7f8a8a', door: '#d8a24e', dn: 'gd.', up: 'vwv', dark: FRAME, blank: true, at: '28 Hart Street' };
/** The two big modern ones, stepping down the bank to the park. */
const N30: House = { f: [315.6, -158.4, 321.6, -162.2], d: 10.5, s: 2, roof: 'flat', rc: '#d9d8d0', rk: 'flat', wall: 'render', wc: '#e6dfd0', trim: '#f4f0e6', door: '#8a6a4c', dn: 'gd', up: 'Vv', dark: SOOT, solar: true, blank: true, at: '30 Hart Street' };
const N32: House = { f: [321.6, -166.2, 328.4, -170.6], d: 9, s: 2, roof: 'flat', rc: '#e8e6de', rk: 'flat', wall: 'render', wc: '#f1ede2', trim: '#f6f2e8', door: '#b98a5c', dn: 'g.d', up: 'VV', dark: SOOT, blank: true, at: '32 Hart Street' };
const WING: House = { f: [319.8, -176.4, 326.6, -180.8], d: 5.2, s: 1, floor: -16.55, eave: 3, roof: 'flat', rc: '#d8cdb8', rk: 'flat', wall: 'render', wc: '#e8e0cf', plain: true, blank: true };

/** The south side, up the hill from the road, and what shows over the park from The Avenue. */
const SOUTH: House[] = [
  // 1 Hart Street lies along the corner, under one long brown roof.
  { f: [266.3, -112.9, 269.3, -98.6], d: 5.8, s: 2, eave: 5.4, roof: 'gable', rc: '#7d6455', rk: 'iron', wall: 'render', wc: '#e8d9bd', trim: WHITE, door: '#4a5a58', dn: 'wfdfw', up: 'wffw', ver: { d: 1.6, c: '#8a7263', bal: true, lace: true, iron: '#f1ebdc' }, at: '1 Hart Street', chim: [[0.1, 0.5]] },
  { f: [269.3, -98.6, 271.2, -89.7], d: 8, s: 2, eave: 5.4, roof: 'gable', rc: '#7d6455', rk: 'iron', wall: 'render', wc: '#e8d9bd', trim: WHITE, door: '#4a5a58', dn: 'wfw', up: 'www', solar: true, pitch: 0.42, chim: [[0.92, 0.5]], at: '1 Hart Street' },
  { f: [281, -114, 273.4, -111.4], d: 11.2, s: 2, roof: 'gableF', rc: '#ebe9e2', rk: 'iron', wall: 'render', wc: '#f1ede2', trim: '#8d9794', door: '#54708c', dn: '.V.', up: 'vVv', dark: FRAME, pitch: 0.3, at: '3 Hart Street' },
  { f: [280.9, -117.2, 272.9, -114.6], d: 2.6, s: 1, eave: 0.55, floor: -15.1, roof: 'flat', rc: '#e6e0d2', rk: 'flat', wall: 'render', wc: '#f1ede2', plain: true, blank: true },
  { f: [280.6, -93.2, 286.8, -95.8], d: 2.8, s: 1, eave: 2.5, roof: 'flat', rc: SOOT, rk: 'flat', wall: 'brick', wc: '#b0705a', plain: true, dn: 'gg', dark: '#6d7884', blank: true },
  { f: [286.3, -120.2, 280.1, -117.7], d: 11.9, s: 1, eave: 3.7, roof: 'hip', rc: '#6e8094', rk: 'iron', wall: 'board', wc: '#e6e0cc', trim: WHITE, door: '#a8463c', dn: 'wdw', ver: { d: 1.5, c: '#7f93a6', lace: true, iron: '#f1ebdc' }, chim: [[0.8, 0.4]], at: '5 Hart Street' },
  { f: [287, -97.7, 293.9, -99.7], d: 5, s: 1, roof: 'hip', rc: '#7f93a6', rk: 'iron', wall: 'board', wc: '#e6e0cc', plain: true, dn: 'g.w', dark: WHITE },
  { f: [296.8, -122.6, 290, -120.2], d: 15.6, s: 2, roof: 'hip', rc: '#e9e7e0', rk: 'iron', wall: 'render', wc: '#d9dedb', trim: WHITE, door: '#3f6470', dn: 'wdg', up: 'wfw', dark: '#7f8a8a', deck: { d: 1.2, c: WHITE, rail: 'bars', railc: '#59615f', roof: '#a9b1b3', foot: true }, at: '7 Hart Street' },
  { f: [302.6, -126.4, 295.8, -123.6], d: 18.5, s: 2, roof: 'hip', rc: '#c4714c', rk: 'tile', wall: 'brick', wc: '#b5654e', trim: CREAM, door: '#3f5a4c', dn: 'Wda', up: 'WwW', solar: true, chim: [[0.15, 0.3]], at: '9 Hart Street' },
  { f: [310.9, -131.6, 304.3, -128.9], d: 9.6, s: 2, roof: 'hip', rc: '#565c66', rk: 'slate', wall: 'stone', wc: '#d6b988', trim: WHITE, door: '#6e3f3a', dn: 'wdw', up: 'www', chim: [[0.05, 0.6], [0.95, 0.6]], at: '11 Hart Street' },
  { f: [314.4, -122.6, 308.4, -120.1], d: 7.4, s: 2, roof: 'flat', rc: '#e8e6de', rk: 'flat', wall: 'render', wc: WHITE, plain: true },
  { f: [318.2, -136.6, 311.6, -133.2], d: 10, s: 2, roof: 'hip', rc: '#a9b1b3', rk: 'iron', wall: 'board', wc: '#cfdad6', trim: WHITE, door: '#d8a24e', dn: 'wdw', up: 'wfw', ver: { d: 1.4, c: '#a9b1b3', bal: true, lace: true, iron: '#f1ebdc' }, chim: [[0.9, 0.5]], at: '13 Hart Street' },
  { f: [325.9, -141, 319, -136.8], d: 14, s: 2, roof: 'hip', rc: '#9aa3a6', rk: 'iron', wall: 'render', wc: '#e4cfae', trim: WHITE, door: '#4a5873', dn: 'Wdw', up: 'ww.', solar: true, at: '15 Hart Street' },
  { f: [333, -146, 326.4, -141.6], d: 19, s: 2, roof: 'flat', rc: '#e8e6de', rk: 'flat', wall: 'render', wc: '#f1ede2', trim: '#f6f2e8', door: '#c98f5c', dn: 'gd', up: 'VV', dark: SOOT, at: '17 Hart Street' },
  { f: [346.4, -147.8, 339.4, -143.6], d: 9, s: 2, roof: 'skillion', rc: '#e9e7e0', rk: 'iron', wall: 'render', wc: WHITE, trim: '#8d9794', door: '#54708c', dn: '..', up: 'VV', dark: FRAME, at: '19 Hart Street' },
  { f: [344.4, -153, 337.9, -149.3], d: 5.6, s: 1, eave: 2.7, roof: 'flat', rc: '#d8cdb8', rk: 'flat', wall: 'render', wc: '#e4ddcd', plain: true, dn: 'gd', dark: '#8d9794', door: '#54708c', blank: true, at: '19 Hart Street' },
  { f: [347.6, -162.2, 343.4, -155], d: 10, s: 2, roof: 'hip', rc: '#c3c8c6', rk: 'iron', wall: 'render', wc: '#e6e2d6', trim: WHITE, door: '#a8463c', dn: 'wdw', up: 'wfw', deck: { d: 1.4, c: WHITE, rail: 'bars', railc: '#6c7674' }, at: '21 Hart Street' },
  { f: [364, -188, 356.5, -184.5], d: 6.4, s: 2, roof: 'flat', rc: '#e8e6de', rk: 'flat', wall: 'render', wc: WHITE, plain: true, dn: 'VV', up: 'VV', dark: SOOT },
  { f: [371.4, -180.4, 359.4, -175.4], d: 6.6, s: 2, eave: 6.4, roof: 'hip', rc: '#c3c8c6', rk: 'iron', wall: 'render', wc: '#ece6d8', plain: true, up: 'wfw', dn: 'www' },
  { f: [371, -171.4, 358.6, -167.6], d: 7, s: 2, roof: 'hip', rc: '#b06a4c', rk: 'tile', wall: 'brick', wc: '#b5705a', plain: true, up: 'www', dn: 'www' },
];
const FRONTS: House[] = [
  { f: [256.4, -125.1, 262, -127.3], d: 5.4, s: 1, eave: 2.8, roof: 'flat', rc: '#d9d4c6', rk: 'flat', wall: 'render', wc: '#e4ddcd', trim: WHITE, door: '#54708c', plain: true, dn: 'gd', dark: '#8d9794', blank: true, at: '16 Hart Street' },
  { f: [264.2, -130.1, 270, -130.6], d: 5, s: 1, roof: 'gable', rc: '#dfe2dd', rk: 'iron', wall: 'board', wc: '#dfe3dc', trim: WHITE, door: '#3f6470', dn: 'wdw', ver: { d: 1.2, c: '#b9c3c3', lace: true, iron: WHITE }, blank: true, at: '18 Hart Street' },
  { f: [306.7, -172.9, 301.9, -170.7], d: 3, s: 1, eave: 2.2, roof: 'skillion', rc: '#a9b1b3', rk: 'iron', wall: 'board', wc: '#b9bdb4', plain: true, dn: 'd', door: '#7d6455', blank: true },
];

/** Where a house stands: its front, how wide it is, the level of its floor and the frame of its back wall. */
function site(h: House) {
  const [ax, az, bx, bz] = h.f, f = wall([ax, az], [bx, bz]), w = long([ax, az], [bx, bz]);
  const y = h.floor ?? Math.max(...[0, 0.25, 0.5, 0.75, 1].map((t) => ground(...spot(f, w * t, 0.4)))) + (h.plain ? 0.1 : 0.28);
  return { f, w, y, back: wall(spot(f, w, -h.d), spot(f, 0, -h.d)) };
}

interface Rear { out: number; rail?: string; trim?: string; pergola?: string; up?: boolean; low?: boolean; terrace?: string }
/** The side that looks at the harbour: walls of glass and decks on posts, with a room beneath where the bank falls away. */
function rear(b: Brush, h: House, o: Rear) {
  const { w, y, back: F } = site(h), m = b.chunks.at(...spot(F, w / 2, 0)), c = o.trim ?? FRAME, g = Math.min(ground(...spot(F, 0.3, 0.6)), ground(...spot(F, w - 0.3, 0.6)));
  const storeys = h.s, white = '#eeeae0';
  for (let s = 0; s < storeys; s++) { lights(m, F, w * 0.32, y + s * STOREY + 0.06, w * 0.46, 2.35, 3, c); lights(m, F, w * 0.78, y + s * STOREY + (s ? 0.7 : 0.06), w * 0.22, s ? 1.6 : 2.35, 1, c); }
  if (o.low !== false && y - g > 2.4) { lights(m, F, w * 0.35, y - 2.75, w * 0.4, 2.1, 3, c); lights(m, F, w * 0.78, y - 1.9, w * 0.2, 1.2, 1, c); }
  const deck = (q: number, out: number, x0: number, x1: number) => {
    m.box(F, x0, q - 0.26, 0, x1, q - 0.03, out, white, M.RENDER);
    for (const x of [x0 + 0.14, x1 - 0.14]) { const [px, pz] = spot(F, x, out - 0.14); m.rod([px, ground(px, pz) - 0.2, pz], [px, q - 0.2, pz], 0.075, 0.075, white, 6); b.discs.push([px, pz, 0.12]); }
    rail(b, [F.at(x0 + 0.05, q, 0), F.at(x0 + 0.05, q, out - 0.05), F.at(x1 - 0.05, q, out - 0.05), F.at(x1 - 0.05, q, 0)], { h: 1, c: o.rail ?? '#aeb8b6', rails: [1], bars: o.rail ?? '#aeb8b6', every: 2.2, seg: false, r: 0.022 });
  };
  if (o.out) deck(y, o.out, 0.15, w - 0.15);
  if (o.up) deck(y + STOREY, Math.max(1.3, o.out - 1.1), 0.15, w * 0.62);
  if (o.pergola) for (let x = 0.2; x <= w - 0.1; x += (w - 0.4) / 8) m.box(F, x - 0.04, y + 2.62, 0, x + 0.04, y + 2.76, o.out + 0.2, o.pergola);
  if (o.pergola) { m.box(F, 0.1, y + 2.5, o.out - 0.2, w - 0.1, y + 2.62, o.out - 0.08, o.pergola); for (const x of [0.2, w - 0.2]) m.rod(F.at(x, y, o.out - 0.14), F.at(x, y + 2.5, o.out - 0.14), 0.06, 0.06, o.pergola, 5); }
  // A window or two down each side, seen across the gardens
  for (const [f, k] of [[wall(spot(F, w, 0), spot(F, w, -h.d)), 0], [wall(spot(F, 0, -h.d), spot(F, 0, 0)), h.d]] as [Frame, number][]) for (let s = 0; s < storeys; s++) for (const t of [2.4, 6.2]) sash(m, f, Math.abs(k - t), y + s * STOREY + 0.9, 0.9, 1.4, 0, h.trim ?? WHITE);
}

function* build(b: Brush) {
  rear(b, N16, { out: 2.4 }); yield; rear(b, N18, { out: 2.8, rail: WHITE, up: true }); yield; rear(b, N20, { out: 2.2, trim: WHITE }); yield;
  rear(b, N22, { out: 0, low: false, trim: SOOT }); yield; rear(b, N24, { out: 2.6, rail: '#6c7674', up: true, trim: WHITE }); yield; rear(b, N26, { out: 3, pergola: '#b98a5c' }); yield; rear(b, N28, { out: 2.4, up: true }); yield;
  rear(b, N30, { out: 1.6, low: false, trim: SOOT }); yield; rear(b, N32, { out: 0, low: false, trim: SOOT }); yield; rear(b, WING, { out: 0, low: false, trim: SOOT }); yield;
  // 20: a white vault over the top floor
  { const { f, w, y } = site(N20), top = y + 2 * STOREY + 0.5, n = 10, P = (i: number, z: number): V3 => { const t = Math.PI * (i / n); return f.at(w / 2 - Math.cos(t) * (w / 2 + 0.25), top + Math.sin(t) * 1.25, z); }, m = b.chunks.at(...spot(f, w / 2, -6)), row = (z: number) => Array.from({ length: n + 1 }, (_, i) => P(i, z));
    skin(m, [row(0.35), row(-6), row(-N20.d - 0.35)].reverse(), '#eceae2', M.IRON);
    for (const z of [0.05, -N20.d - 0.05]) { const v = row(z); m.poly(z > 0 ? [...v].reverse() : v, '#c9d3c6', M.RENDER); } }
  yield;
  // 22: a pool on a white terrace above the park
  { const p: P2[] = [[276.8, -153.9], [283.7, -156.9], [281, -163.5], [273.6, -160.2]], y = site(N22).y - 0.45, m = b.chunks.at(279, -158.6), q: P2[] = [[276.6, -157.2], [282, -159.6], [280.9, -162.3], [275.4, -159.8]];
    shell(m, p, -18.6, y, '#f1ede2'); lid(m, p, y, '#e6ddca'); lid(m, q, y + 0.02, '#f3efe6'); lid(m, q.map(([x, z]): P2 => [x + (278.7 - x) * 0.09, z + (-159.7 - z) * 0.09]), y + 0.035, '#9fd0d4', M.WATER);
    rail(b, ([[p[1][0], y, p[1][1]], [p[2][0], y, p[2][1]], [p[3][0], y, p[3][1]], [p[0][0], y, p[0][1]]]) as V3[], { h: 1.05, c: '#b9c6c4', rails: [1], bars: '#c3d0ce', every: 2 }); b.solids.push({ p, top: y });
    for (const [x, z] of [[277.4, -155.4], [279.2, -156.2]] as P2[]) { const f = new Frame(x, y, z, 0.92, 0.4); m.box(f, -0.3, 0.22, -0.9, 0.3, 0.32, 0.5, '#d9e3e2'); m.poly([f.at(-0.3, 0.32, -0.5), f.at(0.3, 0.32, -0.5), f.at(0.3, 0.75, -0.95), f.at(-0.3, 0.75, -0.95)], '#d9e3e2'); } }
  yield;
  // 30: a round white terrace; 32: its lower wing's roof is a terrace too
  { const x = 312.6, z = -172.6, r = 3, y = -15.95, m = b.chunks.at(x, z), n = 20, ring = (q: number, h: number) => Array.from({ length: n + 1 }, (_, i): V3 => [x + Math.cos((-i / n) * 6.2832) * q, h, z + Math.sin((-i / n) * 6.2832) * q]);
    skin(m, ring(r, 0).map((_, i, v) => [[v[i][0], -17.6, v[i][2]], [v[i][0], y, v[i][2]]] as V3[]), '#f1ede2', M.RENDER); m.poly(ring(r, y).slice(0, n), '#e4d9c2', M.RENDER, ring(r, y).slice(0, n).flatMap((v) => [v[0], v[2]]), [0, 1, 0]);
    rail(b, ring(r - 0.08, y).slice(3, 16), { h: 1, c: '#b9c6c4', rails: [1, 0.5], every: 1.4, seg: false }); b.solids.push({ p: ring(r, y).slice(0, n).map((v): P2 => [v[0], v[2]]), top: y });
    m.rod([x, y, z], [x, y + 0.72, z], 0.05, 0.05, '#8d9794', 6); m.rod([x, y + 0.7, z], [x, y + 0.75, z], 0.6, 0.6, '#c98f5c', 14); m.poly(ring(0.6, y + 0.755).slice(0, n), '#dba974'); }
  { const { f, w, y } = site(WING), t = y + 3.3; rail(b, [f.at(w - 0.1, t, 0.1), f.at(w - 0.1, t, -WING.d + 0.1), f.at(0.1, t, -WING.d + 0.1), f.at(0.1, t, 0)], { h: 0.95, c: '#b9c6c4', rails: [1], bars: '#c3d0ce', every: 2, seg: false }); }
  yield;
  // 19: the terrace over its garage. 17: a lap pool along its garden
  { const [ax, az, bx, bz] = [344.4, -153, 337.9, -149.3], f = wall([ax, az], [bx, bz]), w = long([ax, az], [bx, bz]), y = Math.max(...[0, 0.25, 0.5, 0.75, 1].map((t) => ground(...spot(f, w * t, 0.4)))) + 0.1 + 2.98; rail(b, [f.at(0.1, y, -4.9), f.at(0.1, y, -0.1), f.at(w - 0.1, y, -0.1), f.at(w - 0.1, y, -4.9)], { h: 0.95, c: '#8d9794', rails: [1], bars: '#a9b3b1', every: 2, seg: false }); }
  { const p: P2[] = [[336.2, -146.6], [339, -144.2], [336.8, -135.2], [334, -136]], y = Math.max(...p.map(([x, z]) => ground(x, z))) + 0.12, m = b.chunks.at(337, -140); shell(m, p, y - 2.6, y, '#ece6d8'); b.solids.push({ p, top: y }); lid(m, p, y, '#e6ddca'); lid(m, p.map(([x, z]): P2 => [x + (336.5 - x) * 0.22, z + (-140.5 - z) * 0.1]), y + 0.02, '#9fd0d4', M.WATER); }
  yield;
  // The hedge round the corner at number 1, and smaller ones up the hill
  const DARK = ['#5f7d4a', '#74925a', '#4f6b41'];
  for (const [ax, az, bx, bz, h] of [[266, -115.2, 268.8, -116.9, 1.15], [268.8, -116.9, 277, -120.4, 1.15], [264.7, -112, 265.3, -114.4, 1.15], [294.2, -126.6, 301, -129.6, 1], [326.4, -144.1, 332.6, -148.2, 1.1], [264.4, -129.2, 268, -130.8, 0.7], [276, -154.2, 273.2, -159.8, 1.1], [283.6, -164.6, 288.6, -166.8, 1.2], [290.4, -167.4, 296, -171, 1.3], [305.4, -177.2, 311.6, -181.2, 1.3], [314, -182.8, 324, -189, 1.2]]) { hedge(b, ax, az, bx, bz, h, DARK); yield; }
}

export const HOUSES: Part = { houses: [N16, N18, N20, N22, N24, N26, N28, N30, N32, WING, ...FRONTS, ...SOUTH], build };
