import { kerbWall } from '../wharf/tools';
import { ground } from '../land';
import { Frame, mixHex, type V3 } from '../mesher';
import { spill } from '../props';
import type { Brush, P2, Part } from '../section';
import { M } from '../shaders';
import { bar, lid, lights, long, shell, wall } from './bits';

const SEA = -20.9, WALK = -19.93, STONE = '#c9b48e', CAP = '#dccfb0', PLANK = '#b39878', PILE = '#7d7064';

/** The edge of the sea wall, from the sand at its east end round the corner to the shipyard. */
export const EDGE: P2[] = [[231.4, -212.6], [200.6, -243.4], [197.2, -239.5], [185.4, -249]];
/** Where the lawn comes down to the level of the walk along it, west to east. */
const LAWN: P2[] = [[176.4, -252.2], [177.4, -252.1], [179.6, -250], [181.5, -247.6], [183.6, -245.4], [185.8, -243.3], [187.7, -240.9], [190, -239], [193, -237.9], [194, -236.5], [196.3, -234.6], [198.9, -233], [201.5, -231.3], [204, -229.6], [206.7, -228.1], [209.4, -226.6], [212.3, -225.2], [215, -223.7], [217.6, -222.1], [219.5, -219.7], [222.1, -218.1], [224.2, -215.9], [226.7, -214.3], [228.5, -211.8], [229.8, -209.4]];

/** The old timber jetty: along it from the sea wall, then across it towards the city, 3.9 metres wide. */
const JET = new Frame(185.52, 0, -249.27, 0.7051, -0.7091), LEN = 12.3, WIDE = 3.9, DECK = -19.8, FOOT = -20.62, S0 = 9.1, S1 = 11.9, OUT = 2.5;
const on = (x: number, z: number): P2 => { const p = JET.at(x, 0, z); return [p[0], p[2]]; };

function jetty(b: Brush) {
  const m = b.chunks.at(...on(LEN / 2, WIDE / 2)), dark = mixHex(PLANK, '#5e5148', 0.4);
  // Boards across it on long bearers, and round piles down into the water
  const boards = (x0: number, x1: number, z0: number, z1: number, y: number, across = true) => m.poly([JET.at(x0, y, z1), JET.at(x1, y, z1), JET.at(x1, y, z0), JET.at(x0, y, z0)], PLANK, M.BOARD, across ? [z1, x0, z1, x1, z0, x1, z0, x0] : [x0, z1, x1, z1, x1, z0, x0, z0]);
  boards(-0.32, LEN, 0, WIDE, DECK + 0.045);
  m.box(JET, -0.32, DECK - 0.3, 0, LEN, DECK + 0.045, WIDE, dark, M.BOARD, 't');
  for (let x = 1.3; x < LEN; x += 3.55) { for (const z of [0.24, WIDE - 0.24]) m.rod(JET.at(x, SEA - 1.9, z), JET.at(x, DECK - 0.3, z), 0.17, 0.16, PILE, 8); m.box(JET, x - 0.13, DECK - 0.56, -0.12, x + 0.13, DECK - 0.3, WIDE + 0.12, dark, M.PLAIN, 't'); }
  // Kerbs along the edges, and a rail on the side away from the steps
  for (const [x0, x1, z] of [[0.2, LEN, 0.09], [0.2, S0, WIDE - 0.09], [S1, LEN, WIDE - 0.09]]) m.box(JET, x0, DECK + 0.045, z - 0.08, x1, DECK + 0.2, z + 0.08, dark, M.PLAIN, 'd');
  m.box(JET, LEN - 0.17, DECK + 0.045, 0.17, LEN, DECK + 0.2, WIDE - 0.17, dark, M.PLAIN, 'd');
  const post = (x: number, z: number) => m.box(JET, x - 0.07, DECK + 0.2, z - 0.07, x + 0.07, DECK + 1.12, z + 0.07, '#e9e5d8', M.PLAIN, 'd');
  for (let k = 0; k <= 6; k++) post(0.4 + (k * (LEN - 0.5)) / 6, 0.09);
  for (const z of [WIDE / 2, WIDE - 0.09]) post(LEN - 0.1, z);
  for (const h of [1.05, 0.62]) { m.box(JET, 0.3, DECK + h, 0.16, LEN, DECK + h + 0.1, 0.21, '#e9e5d8', M.PLAIN); m.box(JET, LEN - 0.22, DECK + h, 0.21, LEN - 0.17, DECK + h + 0.1, WIDE, '#e9e5d8', M.PLAIN); }
  // Four broad steps down to the water on the city side
  for (let k = 0; k < 4; k++) { const y = DECK + ((FOOT - DECK) * k) / 4 + 0.045, z = WIDE + (OUT * k) / 4; boards(S0, S1, z, z + OUT / 4, y, false); m.box(JET, S0, y - 0.16, z, S1, y, z + OUT / 4, dark, M.BOARD, 'tb'); }
  for (const x of [S0 + 0.1, S1 - 0.1]) { m.rod(JET.at(x, SEA - 1.9, WIDE + OUT - 0.1), JET.at(x, DECK + 0.7, WIDE + OUT - 0.1), 0.13, 0.12, PILE, 8); m.rod(JET.at(x, DECK - 0.2, WIDE), JET.at(x, FOOT, WIDE + OUT), 0.08, 0.08, PILE, 5); }
  bar(b, on(0, 0.05), on(LEN - 0.05, 0.05), on(LEN - 0.05, WIDE), on(S1, WIDE), on(S1, WIDE + OUT), on(S0, WIDE + OUT), on(S0, WIDE), on(0, WIDE));
}

/** The sea wall, the steps at its east end, and the scrap of sand that has gathered in its corner. */
function* seawall(b: Brush) {
  kerbWall(b, EDGE, { h: 0.075, lo: 3.1, t: 0.56, c: STONE, cap: CAP, kind: M.STONE, level: () => WALK, seg: false }); yield;
  const [A, B, C, D] = EDGE; bar(b, A, B, C, on(0, WIDE)); bar(b, on(0, 0), D);
  // Old mooring timbers, squared off for seats
  for (const [x, z] of [[198.4, -239.8], [200.9, -241.9], [208.8, -234], [213.6, -229.2], [219, -223.8], [225, -217.8], [229.6, -213.2]]) b.chunks.at(x, z).box(new Frame(x, WALK, z, 0.707, 0.707), -0.3, 0, -0.26, 0.3, 0.36, 0.26, '#8a7f70', M.BOARD, 'd');
  // Two low steps of stone where the walk gives out on the beach
  const m = b.chunks.at(...A), z0 = -212.75, z1 = -209.2;
  for (const [x, w, y] of [[230.5, 0.46, -20.07], [230.92, 0.48, -20.22]]) m.box(new Frame(x, 0, z1, 0, -1), 0, -22.4, -w, z1 - z0, y, 0, mixHex(STONE, CAP, 0.5), M.STONE, 'd');
  m.box(new Frame(230.5, 0, z1, 0, -1), 0, -22.4, 0, z1 - z0, WALK - 0.01, 0.02, STONE, M.STONE, 'dtlr');
  yield;
  const I: P2[] = [[189, -246.3], [197.25, -239.7], [200.4, -243.1]], O: P2[] = [[190.3, -247.8], [197.7, -243], [199.9, -244.7]], g = b.chunks.at(195, -243);
  for (const k of [0, 1]) g.poly([[O[k][0], SEA - 0.2, O[k][1]], [O[k + 1][0], SEA - 0.2, O[k + 1][1]], [I[k + 1][0], SEA + 0.36, I[k + 1][1]], [I[k][0], SEA + 0.36, I[k][1]]], '#e2d0a4', M.RENDER);
  for (const [x, z, r] of [[190.7, -246.6, 0.34], [192.4, -245.6, 0.24], [199.3, -243.6, 0.3], [198.4, -242.9, 0.2]]) g.blob([x, SEA + 0.05, z], [r * 1.4, r, r], '#a79a83', Math.round(x * 7), 0.24, 7);
}

/** One long shed: iron walls over a rendered base, windows high up between its posts, and a low roof with strips of light let into it. */
function* shed(b: Brush, l: P2, r: P2, d: number, eave: number, rise: number, o: { wall: string; roof: string; doors?: number[]; bare?: boolean; strips?: boolean }) {
  const f = wall(l, r), L = long(l, r), n = Math.max(1, Math.round(L / 5.1)), bay = L / n, lo = -22, over = 0.3, trim = '#8f9a9b';
  for (let i = 0; i < n; i++) {
    const x0 = bay * i, x1 = x0 + bay, x = (x0 + x1) / 2, p = f.at(x, 0, 0.8), m = b.chunks.at(p[0], p[2]), y = ground(p[0], p[2]), a = i ? x0 : x0 - over, e = i < n - 1 ? x1 : x1 + over;
    m.box(f, x0, lo, -0.02, x1, eave, 0, o.wall, M.IRON, 'btdlr'); m.box(f, x0, lo, -d, x1, eave, -d + 0.02, o.wall, M.IRON, 'ftdlr');
    m.box(f, x0, lo, 0, x1, y + 0.7, 0.09, '#c4bcab', M.RENDER, 'bdlr');
    m.poly([f.at(a, eave - 0.03, over), f.at(e, eave - 0.03, over), f.at(e, eave + rise, -d / 2), f.at(a, eave + rise, -d / 2)], o.roof, M.IRON); m.poly([f.at(e, eave - 0.03, -d - over), f.at(a, eave - 0.03, -d - over), f.at(a, eave + rise, -d / 2), f.at(e, eave + rise, -d / 2)], o.roof, M.IRON);
    m.box(f, a, eave - 0.22, over - 0.02, e, eave, over + 0.1, trim, M.PLAIN, 'b');
    const slope = (z: number) => eave - 0.03 + ((rise + 0.03) * (over - z)) / (d / 2 + over) + 0.045;
    if (o.strips) for (const q of [0.3, 0.8]) { const u = x0 + bay * q; m.poly([f.at(u - 0.45, slope(-0.9), -0.9), f.at(u + 0.45, slope(-0.9), -0.9), f.at(u + 0.45, slope(-d * 0.42), -d * 0.42), f.at(u - 0.45, slope(-d * 0.42), -d * 0.42)], '#a9b3b1', M.PLAIN); }
    if (o.bare) { yield; continue; }
    m.box(f, x0 - 0.05, y - 0.3, 0, x0 + 0.05, eave - 0.22, 0.13, trim, M.PLAIN, 'btd');
    const h = eave - y;
    if (o.doors?.includes(i)) { // a sliding door on its rail
      const t = Math.min(h - 0.7, 3.5);
      m.box(f, x - 1.9, y - 0.3, 0.09, x + 1.9, y + t, 0.17, '#7f8f92', M.PALING, 'bd'); m.box(f, x - 2.1, y + t, 0, x + 2.3, y + t + 0.16, 0.24, trim, M.PLAIN, 'b'); m.box(f, x - 0.03, y, 0.17, x + 0.03, y + t, 0.2, '#66757a', M.PLAIN, 'btd');
    } else if (h > 3) lights(m, f, x, eave - 1.75, bay - 1.5, 1.1, 5, '#e6e6df', 0, 0.5);
    yield;
  }
  const m = b.chunks.at(...l), P = (x: number, y: number, z: number): V3 => f.at(x, y, z);
  m.poly([P(0, lo, -d), P(0, lo, 0), P(0, eave, 0), P(0, eave + rise, -d / 2), P(0, eave, -d)], o.wall, M.IRON); b.chunks.at(...r).poly([P(L, lo, 0), P(L, lo, -d), P(L, eave, -d), P(L, eave + rise, -d / 2), P(L, eave, 0)], o.wall, M.IRON);
  b.solids.push({ p: [P(0, 0, 0), P(L, 0, 0), P(L, 0, -d), P(0, 0, -d)].map((v): P2 => [v[0], v[2]]), top: eave });
}

/** The shipyard west of the lawn: pale sheds round three sides of a slip, with a ferry up out of the water between them. */
function* shipyard(b: Brush) {
  const IRON = '#d5dad7', PALE = '#e3e6e3';
  // Towards the lawn, in two lengths and a darker lean-to by the water; then along the lane; then up Waterview Street
  yield* shed(b, [134.8, -211], [155.9, -233], 11.2, -13.7, 1.15, { wall: IRON, roof: PALE, doors: [1], strips: true });
  yield* shed(b, [156.3, -232.6], [175.9, -253.9], 10.7, -13.2, 0.7, { wall: '#dfe1db', roof: '#edeee9', doors: [3] });
  yield* shed(b, [176, -254], [179.3, -257.4], 9, -14.6, 0.5, { wall: '#aeb5b4', roof: '#8f9694' });
  yield* shed(b, [112.5, -229.5], [126.6, -218.2], 9.7, -12.3, 1, { wall: IRON, roof: PALE, strips: true });
  yield* shed(b, [146, -275], [106.5, -234.4], 8, -10.7, 0.9, { wall: IRON, roof: PALE, bare: true, strips: true });
  // The concrete at the water's edge
  const I: P2[] = [[176.6, -253.7], [179.4, -257], [173.2, -263.4], [160, -276], [152, -284]], O: P2[] = [[185.4, -249.05], [185.1, -263.6], [180.4, -270], [169, -280.5], [158, -290]], y = -19.4;
  for (let k = 0; k < 4; k++) lid(b.chunks.at(...O[k]), [I[k], O[k], O[k + 1], I[k + 1]], y, '#cbc7bb');
  kerbWall(b, O, { h: 0.06, lo: 4, t: 0.5, c: '#b9b3a4', cap: '#d6d1c4', level: () => y }); kerbWall(b, [I[0], O[0]], { h: 0.06, lo: 1.6, t: 0.3, c: '#b9b3a4', cap: '#d6d1c4', level: () => y });
  yield;
  // The ferry, bow to the lane
  const h = new Frame(135, 0, -248, 0.697, -0.717), m = b.chunks.at(146, -258), rib = (s: number, w: number, lo: number): P2[] => [[s, -w], [s, w]].map(([x, z]): P2 => { const p = h.at(x, 0, z * lo); return [p[0], p[2]]; });
  const ribs = [[-2.6, 0.2], [0.6, 2.4], [5, 3.9], [21, 4], [27, 3]];
  for (let k = 0; k + 1 < ribs.length; k++) for (const s of [1, -1]) {
    const [u, v] = [ribs[k], ribs[k + 1]], q = (t: number[], y: number, w: number): V3 => h.at(t[0], y, t[1] * w * s), hull: V3[] = [q(u, -19, 0.7), q(v, -19, 0.7), q(v, -16.4, 1), q(u, -16.4, 1)], band: V3[] = [q(u, -16.4, 1), q(v, -16.4, 1), q(v, -15.6, 1), q(u, -15.6, 1)];
    m.poly(s > 0 ? hull : hull.reverse(), '#4f7a66'); m.poly(s > 0 ? band : band.reverse(), '#e9dfc0');
  }
  m.poly([...ribs.map(([x, w]) => h.at(x, -15.6, w)), ...[...ribs].reverse().map(([x, w]) => h.at(x, -15.6, -w))].reverse(), '#a5614f', M.BOARD, undefined, [0, 1, 0]);
  { const p = rib(27, 3, 1); shell(m, [p[1], p[0]], -18.6, -15.6, '#4f7a66'); }
  for (const [x0, x1, w, lo, hi, c] of [[4, 25, 3.3, -15.6, -13.2, '#efe6cb'], [6.5, 22, 2.8, -13.05, -11, '#efe6cb'], [7.4, 10.4, 1.6, -10.85, -9.2, '#efe6cb']] as const) {
    m.box(h, x0, lo, -w, x1, hi, w, c, M.PLAIN, 'td'); m.box(h, x0 - 0.7, hi, -w - 0.5, x1 + 0.7, hi + 0.15, w + 0.5, x0 > 7 ? '#5d7f70' : '#e8e5da', M.PLAIN);
    for (const s of [w + 0.02, -w - 0.04]) m.box(h, x0 + 0.6, lo + 0.9, s, x1 - 0.6, hi - 0.45, s + 0.02, '#66757e', M.PLAIN, 'tdlr');
  }
  for (let x = 3; x < 26; x += 4.4) for (const s of [-2.6, 2.6]) m.rod(h.at(x, -20, s * 1.25), h.at(x, -17.8, s), 0.12, 0.12, '#8a7a68', 5);
  yield;
}

/** Shrubs along the foot of the sheds, and the houses above the lane. */
function* slope(b: Brush) {
  for (let k = 0; k < 17; k++) { const t = (k + 0.5) / 17, x = 136.8 + 38.6 * t + 1.1 + (k % 3) * 0.35, z = -211.4 - 40.6 * t + 1 + (k % 2) * 0.4; if (k === 2 || k === 3 || k === 15) continue; spill(b, x, z, 0.75, [1.25, 0.85 + (k % 3) * 0.25, 1.2], k % 4 ? ['#7a9660', '#93a86c', '#667f58'] : ['#9fae78', '#b4bd8a', '#86976a'], 34, 0.46); if (k % 6 === 5) yield; }
  const home = (p: P2[], hi: number, wc: string, rc: string, rows: number[]) => {
    const c: P2 = [(p[0][0] + p[2][0]) / 2, (p[0][1] + p[2][1]) / 2], m = b.chunks.at(...c); shell(m, p, -18, hi, wc); lid(m, p, hi - 0.25, rc, M.IRON);
    p.forEach((a, i) => { const e = p[(i + 1) % 4], f = wall(a, e), w = long(a, e), n = Math.round(w / 3.4); m.box(f, 0, hi - 0.02, -0.2, w, hi + 0.12, 0.08, '#efece2', M.PLAIN); for (const y of rows) for (let k = 0; k < n; k++) lights(m, f, (w * (k + 0.5)) / n, y, 1.3 + (k % 2) * 0.6, 1.4, 2, '#5d666b'); });
    b.solids.push({ p, top: hi });
  };
  home([[104.8, -229.2], [94.4, -217.9], [109.3, -204.2], [119.7, -215.5]], -6.6, '#e3ded0', '#a9b1b4', [-12.4, -9.4]); yield;
  home([[95.9, -215.3], [84.9, -203.8], [92.6, -196.5], [103.6, -208]], -3.6, '#d9cdb8', '#b3babd', [-9.2, -6.2]); yield;
}

export const HARBOUR: Part = {
  decks: [
    { level: 1, p: [on(-0.32, 0), on(LEN, 0), on(LEN, WIDE), on(-0.32, WIDE)], line: [[...on(0, 2), DECK], [...on(LEN, 2), DECK]] },
    { level: 1, p: [on(S0, WIDE), on(S1, WIDE), on(S1, WIDE + OUT), on(S0, WIDE + OUT)], line: [[...on(10.5, WIDE), DECK], [...on(10.5, WIDE + OUT), FOOT]] },
    // Level all along the sea wall, whatever the shore does behind it, and running in under the edge of the lawn
    { level: 1, p: [EDGE[3], EDGE[2], EDGE[1], [230.5, -213.5], [230.5, -209.2], ...[...LAWN].reverse()], line: [[178, -252, WALK], [232, -210, WALK]] },
  ],
  patches: [
    { k: 'grass', p: [[134.8, -211], [176, -254], [178, -252.2], [186, -243.8], [193, -238.2], [204, -230], [196, -219.6], [192.8, -218.6], [177.6, -232.6], [154, -206.6], [146, -205]] },
    { k: 'gravel', p: [[178, -253.4], [185.4, -249.2], [197.2, -239.7], [200.6, -243.6], [231.6, -212.6], [231, -207.6], [227.4, -200], [226.4, -188], [224.6, -176], [223, -165], [221, -165.4], [222.4, -177], [224, -190], [224.6, -204], [220.7, -214], [214.5, -221.4], [204.6, -230.2], [193.4, -237.6], [186, -243.4], [177.4, -251.8]] },
    // the lane down to the works, and the yard inside the sheds
    { k: 'pave', p: [[114, -184], [121, -191], [127, -200], [131, -212.5], [134.6, -211], [137.6, -208], [146, -201.6], [140.4, -196], [131.4, -196.6], [124.4, -187.6], [118.6, -181.6]] },
    { k: 'pave', p: [[121.3, -237], [131.9, -224.4], [172, -264], [160, -286], [146, -272]] },
  ],
  blocks: [
    // A big white-roofed square round a courtyard
    { p: [[83.1, -192.8], [102, -175], [84.5, -156.5], [65.7, -174.3]], h: 6.6, wall: 'render', rc: '#e9e9e4', wc: '#d9cdb8', trim: '#b9ae9c', storeys: 2, at: '1 Caroline Street' },
  ],
  fences: [{ p: [176.1, -253.7, 176.9, -251.9, 185.2, -248.85], h: 1.5, c: '#7f8a88', k: 'bars' }],
  trees: [
    [177.4, -246.4, 6.2, 'fig'], [169.8, -239.4, 4.4, 'leafy'], [161, -231.6, 4.2, 'leafy'], [155.6, -224.6, 4.8, 'fig'], [145.6, -213.4, 3.6, 'leafy'],
    // over the lane
    [118, -203.4, 6.4, 'fig'], [124.4, -209.6, 3.4, 'leafy'], [110.6, -199, 4, 'gum'], [128.6, -190.4, 3, 'leafy'], [100.6, -199.6, 3.6, 'leafy'],
  ],
  grounds: [{ at: 'Colgate foreshore', p: [on(-0.5, 0), on(LEN, 0), on(LEN, WIDE + OUT), on(S0, WIDE + OUT), on(-0.5, WIDE)] }],
  plans: [
    { p: [[134.8, -211], [179.3, -257.4], [172.4, -263.4], [126.7, -218.7]], c: '#e3e6e3' }, { p: [[112.5, -229.5], [126.6, -218.2], [132.6, -225.9], [118.6, -237]], c: '#e3e6e3' }, { p: [[146, -275], [106.5, -234.4], [112.2, -228.8], [151.7, -269.4]], c: '#e3e6e3' },
    { p: [on(-0.3, 0), on(LEN, 0), on(LEN, WIDE), on(-0.3, WIDE)], c: '#b39878' },
  ],
  *build(b) {
    yield* seawall(b); jetty(b); yield;
    yield* shipyard(b); yield* slope(b);
  },
};
