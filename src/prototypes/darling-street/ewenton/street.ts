import { ground, strip } from '../land';
import { Frame, type Mesher } from '../mesher';
import { bench, disc, kerb, postSign, streetSign } from '../props';
import type { Brush, P2, Part } from '../section';
import { M } from '../shaders';
import { BLACK, COAL, CONCRETE, PIPE, WHITE } from './bits';

/** The kerbs, traced from the 6 cm aerial. */
const roads: Part['roads'] = [
  { name: 'Darling Street', p: [
    // north kerb, west to east
    [103, -35], [113, -35.6], [123, -36.3], [134, -36.9], [137.2, -36.9], [137.8, -35.8], [143.2, -36], [144.3, -37.2], [146, -38.4], [153, -38.2], [154.6, -37.6], [155.2, -36.6], [158.7, -36.8], [159.6, -38.3],
    [173, -39], [185.5, -39.9], [194.6, -40.4], [195.8, -39], [200.4, -39.3], [201.8, -40.8], [212.4, -40.7], [213.7, -41], [214.4, -39.9], [218.2, -40.1], [219.2, -41.2], [235.4, -41.9], [236, -41], [238.5, -41], [238.8, -42.2], [242.4, -42.3], [242.7, -41], [245, -41.1], [246, -42.7],
    [249.5, -43.7], [264.5, -43.8], [268, -44.2], [274.5, -45.4], [286.2, -48.2], [297, -50.3], [310, -52.6], [315.5, -53.8], [329, -56.3], [341.8, -58.8], [356, -61.5], [364.5, -63.1], [380, -65.8], [391, -67.8],
    // south kerb, back again
    [391, -56.6], [375, -53.8], [362.7, -52], [353.3, -50.1], [341, -48], [325.6, -46], [320.4, -45.1], [311.6, -44], [300, -42.2], [290, -39.6], [280, -36.9], [273.8, -35.5], [264.4, -34.4],
    [246, -33.5], [245, -34.7], [242.8, -34.6], [242.4, -33.3], [238.8, -33.1], [238.4, -34.3], [236.9, -34.2], [236, -32.9], [230, -32.5], [201.5, -30.9], [194, -30.3], [181.8, -29.6], [169.5, -29.1], [150, -28], [133.4, -27.1], [124, -26.6], [103, -25.7],
  ] },
  { name: 'St Andrew Street', p: [[144.4, -36.6], [146.2, -38.3], [147.3, -40], [147.6, -42], [148.3, -50], [150.3, -67], [152.2, -80], [153.4, -88], [158.4, -88], [157.3, -80], [155.4, -67], [153.4, -55], [152.7, -49.5], [151.6, -42], [151.8, -39.8], [153, -38], [154.6, -36.8]] },
  { name: 'Cooper Street', p: [[201.4, -40], [203.3, -42.2], [204.3, -44.4], [205.4, -52], [206.6, -56], [207.9, -66], [209, -75], [210.2, -82], [213.3, -82], [212.7, -79], [211.4, -68], [211, -61], [210.4, -52], [209.6, -45], [210.3, -42.4], [212.8, -40.3]] },
  { name: 'Hart Street', p: [[246.6, -42.4], [249.4, -44.2], [250.1, -47.6], [250.4, -52], [250.8, -62], [251.5, -80], [252.6, -94], [254, -112], [263.6, -112], [262.4, -99], [262.7, -89.6], [270, -89.2], [280, -92.4], [293, -98], [303, -102], [304.4, -97.2], [294, -92.9], [281, -87.2], [268.4, -81.9], [262.6, -80.5], [261, -76], [259.6, -62], [259.3, -50], [260.6, -46.6], [264.6, -44], [264.6, -42.4]] },
  { name: 'Ewenton Street', p: [[263, -35], [265.3, -33.4], [266.4, -30], [265.9, -22], [264.4, -16], [262.6, -5], [259.9, 9.5], [257.8, 20], [256.2, 28], [261.6, 28], [263, 20], [265, 9.5], [267.2, -4.4], [268.6, -9.5], [271.2, -21.5], [272.6, -30], [273.3, -34], [275, -36.6]] },
  { name: 'Charles Street', p: [[172, 15.4], [200, 13.1], [250, 10.8], [261, 9.6], [260, 17.2], [220, 19.6], [196, 20.8], [172, 22]] },
  { name: 'Jubilee Place', p: [[309.4, -44.4], [312.2, -41.4], [312.4, -37], [314, -31.2], [318, -24.9], [320.7, -20], [325.6, -12.5], [330, -5.4], [335, 0], [342, 8], [350, 14], [362, 16.4], [374, 15], [374, 6.5], [360, 4.5], [352, 1.5], [347, -1.5], [343, -5], [336.2, -12], [331, -20], [327.3, -25.4], [321.8, -34], [319.6, -39.4], [320.3, -42.4], [322.4, -46.3]] },
  { name: 'Adolphus Street', p: [[123.2, -27.6], [124.6, -25.2], [125.1, -20], [125.2, -14], [126, 4], [127.2, 24], [135, 24], [134.2, 10], [133.4, -4], [132.6, -15], [131.8, -20.5], [131.6, -24.6], [133.2, -27.8]] },
  { name: 'Gladstone Street', p: [[103, 19.1], [127, 17.8], [127.2, 21.2], [103, 22.4]] },
];

/** Clipped plants in the kerbs built out at the corners and the crossing. */
const beds: Part['beds'] = ([
  [[137.9, -36.9], [138.3, -36.1], [143, -36.3], [143.6, -37]], [[155.4, -37.8], [155.6, -36.9], [158.5, -37.1], [159, -38]], [[196, -40.2], [196.3, -39.3], [200.1, -39.6], [200.8, -40.6]], [[214.4, -41], [214.8, -40.2], [217.9, -40.4], [218.5, -41.1]],
  [[236, -42], [236.4, -41.3], [238.2, -41.3], [238.3, -42.1]], [[243, -42.2], [243, -41.3], [244.8, -41.4], [245.4, -42.4]], [[242.8, -33.4], [243, -34.3], [244.7, -34.4], [245.6, -33.6]], [[236.5, -33.1], [237.1, -33.9], [238.2, -34], [238.4, -33.3]],
] as P2[][]).map((p) => ({ p, c: 'green' as const }));

const trees: Part['trees'] = [
  // South footpath, outside the terraces, then the saplings by the club and its greens.
  [140.2, -27, 3.1, 'leafy', 140.2, -26], [147.7, -27.4, 2.5, 'leafy', 147.7, -26.6], [156, -27.6, 2.9, 'leafy', 156, -27], [163, -28, 2.3, 'leafy', 163, -27.6], [178.8, -28.6, 1.7, 'lime'], [186.4, -29, 1.8, 'lime'], [224.6, -31, 1.8, 'lime'], [231.4, -31.4, 1.9, 'lime'],
  // North footpath.
  [119, -37.2, 1.7, 'leafy'], [128.6, -37.6, 1.9, 'leafy'], [162.6, -39.4, 2.1, 'leafy'], [171.4, -40, 2, 'leafy'], [228.4, -42.8, 2.2, 'leafy'], [247.4, -45, 3.2, 'leafy', 247.6, -44.2],
  // Behind the shops at the corner of St Andrew Street.
  [141, -62, 5.2, 'gum'], [135.4, -61, 4.4, 'gum'], [146.2, -58.6, 4.4, 'fig', 145.4, -58.6], [146.4, -69.4, 4.4, 'fig', 146, -69.4], [128.4, -58.6, 2.4, 'palm'], [173.6, -64, 2.4, 'leafy'], [180.4, -62.6, 2.2, 'leafy'],
  // The overgrown garden of 143, and the yards behind it.
  [218.6, -53.4, 5.1, 'leafy'], [214.6, -57.6, 2.4, 'magnolia'], [213.6, -47.4, 3.2, 'leafy'], [221.6, -66.4, 2, 'lime'], [214.8, -51.6, 2.4, 'magnolia'], [232.8, -65, 2.6, 'leafy'], [245.8, -47.6, 1.2, 'shrub'],
  // Fronts and backs of 127 to 135.
  [295.4, -56.6, 5.3, 'gum', 296.4, -52.2], [304.4, -53.4, 4, 'gum', 303.8, -53.6], [305.8, -59.4, 2.7, 'leafy'], [317.2, -60.2, 3.5, 'leafy'], [324.6, -59.6, 2.9, 'leafy'], [329, -66.4, 2.5, 'leafy'], [286.6, -53.2, 1.9, 'palm'],
  [266.6, -76, 4.4, 'gum'], [272.6, -80.2, 3.6, 'leafy'], [281, -75, 4.2, 'fig'], [273.4, -69.6, 2.4, 'leafy'], [292.6, -76.4, 4, 'leafy'], [298, -81.4, 3.6, 'leafy'], [304, -85, 5, 'gum'], [311.6, -86, 4.6, 'gum'], [320.6, -87, 5, 'jac'],
  // The big gum on 125, and what stands behind it.
  [351.4, -67.6, 7.4, 'gum', 352.8, -63.6], [359, -66.8, 3, 'leafy'], [345.8, -92, 5, 'leafy'], [328.4, -93.6, 6, 'fig'], [336.4, -97.4, 4.8, 'leafy'], [353.4, -92, 4.4, 'gum'], [366, -88, 2.6, 'leafy'], [371, -96.6, 4, 'leafy'],
  // Ewenton Street: the corner thicket, the courtyards, the street trees.
  [277.6, -35, 4, 'gum', 277.8, -33.8], [283.4, -36.2, 3, 'leafy', 283.4, -35.4], [291, -37, 2.4, 'leafy', 291, -36.6], [295, -21.6, 4, 'leafy'], [306.4, -36.8, 4.4, 'gum', 307, -38], [312.4, -27.6, 2.6, 'leafy', 311.8, -27.6], [316.4, -22, 3, 'leafy', 315.8, -22],
  [303.6, -12.6, 4.4, 'gum'], [297, -3, 4.4, 'leafy'], [285.4, 2.6, 4.2, 'leafy'], [270.9, -14.6, 2, 'leafy', 271.6, -14.6], [268.2, 1, 2.1, 'leafy', 268.8, 1], [327, -9, 5, 'gum', 326, -7.6], [331.4, 1, 5.6, 'gum', 330.6, 1.6], [338, -11, 3.4, 'leafy', 339, -11.6], [324, 6, 4.6, 'fig'],
  // Jubilee Place to 136.
  [325.6, -32.4, 2.2, 'leafy'], [331, -41.6, 2.8, 'gum', 331, -42.4], [343.4, -47, 1.9, 'lime'], [349, -46.4, 2.1, 'palm'], [354.6, -46.6, 2, 'leafy'], [367.6, -50.4, 2.1, 'leafy'], [372.6, -47, 3.4, 'leafy'], [375.6, -40.6, 3, 'leafy'], [361.6, -27, 2, 'leafy'], [371, -27.4, 2.2, 'leafy'],
  // The far side of the greens.
  [187, 10.2, 3.2, 'leafy'], [195.4, 9.8, 2.4, 'leafy'], [205, 9.6, 2.3, 'leafy'], [213, 9, 2, 'leafy'], [219.4, 8.6, 1.2, 'gold'], [141, -2, 2.6, 'leafy'], [136.4, -2.6, 2.8, 'leafy'], [151, 1.4, 2.4, 'leafy'], [167, 2, 2.6, 'leafy'], [165.4, 9, 2.8, 'plum'],
];

const [SILVER, GREY, SOOT, NAVY, RED] = ['#c3c7c8', '#8b9196', '#43474e', '#46566e', '#a8483f'];
const cars: Part['cars'] = [
  // Darling Street, facing up the hill on the north side
  [123, -35.2, -3, WHITE, 'hatch'], [129, -35.6, -3, WHITE, 'wagon'], [134.2, -35.9, -3, SOOT, 'hatch'], [166.4, -37.6, -3, WHITE, 'van'], [173.3, -38, -3, WHITE, 'hatch'], [179.8, -38.4, -3, SILVER, 'hatch'], [185.6, -38.9, -3, SOOT, 'hatch'], [191.6, -39.2, -3, SOOT, 'wagon'], [224.4, -40.4, -3, GREY, 'wagon'],
  [289.4, -47.8, -11, RED, 'hatch'], [309.8, -51.4, -11, GREY, 'wagon'], [315.6, -52.6, -11, WHITE, 'hatch'], [341.8, -57.6, -11, WHITE, 'hatch'], [348, -58.9, -11, SOOT, 'wagon'], [367.4, -62.4, -10, NAVY, 'hatch'], [373.2, -63.4, -10, '#4b5a86', 'hatch'],
  // and down it on the south
  [143.8, -28.9, 177, SOOT, 'hatch'], [150.6, -29.2, 177, GREY, 'wagon'], [158.4, -29.6, 177, WHITE, 'ute'], [169.4, -30.2, 177, SILVER, 'hatch'], [181.8, -30.7, 177, WHITE, 'ute'], [188, -31, 177, COAL, 'wagon'], [193.8, -31.4, 177, SOOT, 'wagon'], [217.6, -32.9, 177, '#b9c8d8', 'wagon'], [229.8, -33.6, 177, WHITE, 'hatch'],
  [336, -48.5, 169, WHITE, 'hatch'], [349.8, -51, 169, COAL, 'wagon'], [365, -53.9, 170, '#4660a0', 'wagon'],
  // St Andrew and Adolphus Streets
  [151.6, -49.8, -83, SOOT, 'wagon'], [154.3, -67, -83, WHITE, 'hatch'], [126.2, -17.4, 88, SOOT, 'hatch'], [126.8, -7.6, 88, RED, 'hatch'], [127.2, 4, 88, WHITE, 'hatch'], [131.5, -14, -91, '#7a3f42', 'hatch'], [132.2, -4.2, -91, RED, 'hatch'], [132.4, 2.6, -91, WHITE, 'wagon'],
  // Cooper Street
  [209.8, -57.2, 98, GREY, 'hatch'], [211.2, -65, 97, SILVER, 'hatch'],
  // Hart Street
  [251.6, -56, 91, '#8d3f48', 'hatch'], [258.4, -56.6, -88, WHITE, 'hatch'], [252.2, -65.4, 92, SILVER, 'wagon'], [259, -66.6, -88, WHITE, 'ute'], [252.8, -74, 92, WHITE, 'hatch'], [253.4, -83.4, 93, COAL, 'hatch'],
  // Ewenton Street
  [270.1, -22, -99, RED, 'hatch'], [268, -14.6, -100, COAL, 'wagon'], [267, -8.4, -102, WHITE, 'wagon'], [265.9, -3.6, -102, SOOT, 'hatch'],
  // Jubilee Place
  [315.2, -30.7, 57, SOOT, 'wagon'], [319.3, -24.6, 57, '#c9d0d2', 'ute'], [319.9, -34, -121, WHITE, 'hatch'], [325.8, -25.3, -120, WHITE, 'hatch'], [329.3, -20.6, -120, '#4660a0', 'hatch'], [334.3, -13, -122, SOOT, 'wagon'], [340.4, 5.6, 40, WHITE, 'hatch'],
  // Charles Street
  [204, 12.5 + 1.4, 178, WHITE, 'hatch'], [245, 12.2, 178, SOOT, 'wagon'], [233.4, 17.6, -2, WHITE, 'ute'],
];

const poles: Part['poles'] = [
  [134.4, -26.2], [151.4, -27.2, 1], [175.8, -28.4], [204, -30.2, 1], [235, -32], [264.4, -33.4, 1], [277.4, -35.7], [303, -41.9], [328.4, -45.6, 1], [367.4, -52],
  [112.6, -37], [195.6, -41.3], [233.4, -42.7, 1], [267.6, -45.2, 1], [298.6, -51.4], [329.6, -57.2, 1], [149, -84], [272.6, -22], [311.7, -36.2],
];
const wires: Part['wires'] = [[[98.4, -24.4], 0], [0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [10, 0], [3, 11], [5, 13], [13, 14], [14, 15], [6, 17], [7, 18]];

const PAINT = '#f3f0e6', LIME = '#dfe253', AMBER = '#f0bd35';
/** A painted line through some points. */
function line(b: Brush, p: P2[], w = 0.13, c = PAINT, lift = 0.034) {
  for (let i = 0; i + 1 < p.length; i++) strip(b.chunks.at(...p[i]), ...p[i], ...p[i + 1], w, c, M.MARK, lift);
}
/** The middle of the road, west to east. */
const CENTRE: P2[] = [[104, -30.6], [139.5, -32.4], [174.2, -34.2], [222, -36.7], [246, -38], [264, -39.2], [283, -42.6], [308.3, -47.3], [342.7, -53.6], [377.4, -59.9], [390, -62.2]];
const middle = (x: number): P2 => { const i = Math.max(0, CENTRE.findIndex(([u]) => u > x) - 1), [a, e] = [CENTRE[i], CENTRE[i + 1]], t = (x - a[0]) / (e[0] - a[0]); return [x, a[1] + (e[1] - a[1]) * t]; };

function* paint(b: Brush) {
  for (let x = 106.4; x < 378; x += 11.6) if (x < 214 || x > 268) line(b, [middle(x), middle(x + 3)]);
  yield;
  // Twin lines on the way in to the crossing, broken into short lengths.
  for (const [x0, x1] of [[221, 236], [246.6, 263]]) for (let x = x0; x < x1; x += 3.4) for (const o of [-0.13, 0.13]) { const p = middle(x), q = middle(Math.min(x1, x + 2.7)); line(b, [[p[0], p[1] + o], [q[0], q[1] + o]], 0.1); }
  // Give-way lines where the side streets come in.
  const dashes = ([ax, az]: P2, [bx, bz]: P2, n: number, w = 0.3) => { for (let k = 0; k < n; k++) { const s = (k + 0.2) / n, t = (k + 0.75) / n; line(b, [[ax + (bx - ax) * s, az + (bz - az) * s], [ax + (bx - ax) * t, az + (bz - az) * t]], w); } };
  dashes([250.2, -43.9], [263.6, -43.9], 9); dashes([266, -34.7], [273.2, -35.6], 6); dashes([146.8, -38.9], [152.3, -38.9], 5); dashes([125.4, -26.9], [132, -27.2], 5);
  yield;
  // Keys either side of the mouth of Cooper Street, and its own centre line.
  for (const x of [204.8, 209.2]) for (let k = 0; k < 6; k++) line(b, [[x - 0.35, -41.9 - k * 0.55], [x + 0.35, -41.9 - k * 0.55]], 0.26);
  line(b, [[207, -44.6], [207.3, -47.6]]); line(b, [[208.8, -57.6], [209.2, -60.6]]);
  line(b, [[257, -58], [257.2, -61]]);
  yield;
  // The raised crossing at Hart Street: seven bars, on a pale platform with keys up both ramps.
  const m = b.chunks.at(240, -38);
  strip(m, 238.7, -38, 242.5, -38.2, 7.9, '#b9b6ae', M.RENDER, 0.03);
  for (const x of [237.6, 243.6]) { strip(m, x - 0.95, -37.9, x + 0.95, -38, 6.4, '#a9a69f', M.RENDER, 0.026); for (let k = 0; k < 7; k++) strip(m, x - 0.5, -35.1 - k * 0.95, x + 0.5, -35.1 - k * 0.95, 0.4, PAINT, M.MARK, 0.05); }
  for (let k = 0; k < 7; k++) strip(m, 238.9, -34.2 - k * 1.26, 242.4, -34.3 - k * 1.26, 0.72, PAINT, M.MARK, 0.05);
}

/** The crossing's lime disc with a pair of legs on it. `way` is +1 to face the traffic coming from the west. */
function legs(b: Brush, x: number, z: number, way: 1 | -1) {
  const m = b.chunks.at(x, z), y = postSign(m, x, z, 2.7), f = disc(m, x, z, (way * -Math.PI) / 2, y + 2.35, 0.44, LIME, '#3a3a34', 18);
  for (const s of [1, -1]) for (const e of [-1, 1]) {
    const q: P2[] = [[e * 0.03, 0.22], [e * 0.15, 0.22], [e * 0.25, -0.18], [e * 0.13, -0.2]], p = (e * s > 0 ? q : [...q].reverse()).map(([u, v]) => f.at(u, v, s * 0.05));
    m.poly(p, '#34343a', M.PLAIN, undefined, f.at(0, 0, s).map((v, i) => v - f.at(0, 0, 0)[i]) as [number, number, number]);
    m.box(f, e * 0.2 - 0.09 + e * 0.05, -0.26, Math.min(s * 0.03, s * 0.055), e * 0.2 + 0.09 + e * 0.05, -0.19, Math.max(s * 0.03, s * 0.055), '#34343a', M.PLAIN);
  }
  b.discs.push([x, z, 0.12]);
}
/** A yellow board with a black arrowhead, low down on the nose of a planter. */
function chevron(b: Brush, x: number, z: number) {
  const m = b.chunks.at(x, z), y = postSign(m, x, z, 1), f = new Frame(x, y, z, 0, 1);
  m.box(f, -0.27, 0.5, -0.02, 0.27, 1.05, 0.02, AMBER, M.PLAIN);
  for (const s of [1, -1]) for (const e of [1, -1]) { const u = s * 0.03, p = [f.at(-0.14, 0.775 + e * 0.2, u), f.at(0, 0.775 + e * 0.2, u), f.at(0.15, 0.775, u), f.at(0.01, 0.775, u)]; m.poly(e * s > 0 ? p.reverse() : p, BLACK, M.PLAIN); }
}
const plateOn = (m: Mesher, x: number, y: number, z: number, a: number, w: number, h: number, c: string) => m.box(new Frame(x, y, z, Math.cos(a), Math.sin(a)), -w / 2, 0, -0.025, w / 2, h, 0.045, c, M.PLAIN);

function* signs(b: Brush) {
  const on = (x: number, z: number) => b.chunks.at(x, z);
  legs(b, 237, -41.9, 1); legs(b, 243.8, -33.7, -1); legs(b, 243.9, -42.1, -1); legs(b, 237.4, -33.4, 1);
  chevron(b, 196.4, -39.8); chevron(b, 214.7, -40.7); chevron(b, 236.4, -41.6); chevron(b, 138.3, -36.6);
  yield;
  { // crossing ahead, on the corner of 143
    const x = 213.2, z = -41.9, m = on(x, z), y = postSign(m, x, z, 2.7), f = disc(m, x, z, -Math.PI / 2, y + 2.35, 0.52, AMBER, '#3a3a34', 4);
    for (const s of [1, -1]) for (const e of [-1, 1]) m.box(f, e * 0.1 - 0.035, -0.2, Math.min(s * 0.03, s * 0.055), e * 0.1 + 0.035, 0.06, Math.max(s * 0.03, s * 0.055), '#34343a', M.PLAIN);
    m.poly([f.at(-0.1, 0.12, 0.05), f.at(0.1, 0.12, 0.05), f.at(0, 0.28, 0.05)], '#34343a');
  }
  streetSign(on(203, -42.6), b.signs, ...kerb(203, -42.8, 0.35), [['Cooper St', -1.45], ['Darling St', -0.05]]);
  streetSign(on(248.8, -45.4), b.signs, ...kerb(248.6, -46, 0.35), [['Hart St', -1.5], ['Darling St', -0.08]]);
  streetSign(on(153.2, -39.6), b.signs, ...kerb(153.4, -39.4, 0.35), [['St Andrew St', -1.44], ['Darling St', -0.05]]);
  streetSign(on(264.4, -33), b.signs, 264.4, -32.8, [['Ewenton St', 1.76], ['Darling St', Math.PI - 0.1]], false);
  streetSign(on(124, -25.4), b.signs, ...kerb(123.6, -25.6, 0.35), [['Adolphus St', 1.53], ['Darling St', Math.PI - 0.05]]);
  streetSign(on(322, -43.6), b.signs, ...kerb(322.2, -43.8, 0.35), [['Jubilee Pl', 1], ['Darling St', -0.15]]);
  yield;
  // Parking plates: red over green on grey posts.
  for (const [x, z, c] of [[190, -41, '#b9493f'], [176, -28.6, '#5f8a6d'], [221.6, -31.4, '#5f8a6d'], [259, -33.4, '#b9493f'], [287.6, -49.4, '#b9493f'], [321.6, -56, '#5f8a6d'], [345.6, -60.6, '#5f8a6d'], [264.6, -8, '#b9493f'], [272.6, -26, '#b9493f'], [205, -49, '#b9493f']] as [number, number, string][]) {
    const [u, v] = kerb(x, z, 0.35), y = postSign(on(u, v), u, v, 2.4); plateOn(on(u, v), u, y + 1.95, v, 1.5, 0.24, 0.4, c); b.discs.push([u, v, 0.1]);
  }
  { // City, by bike: on the pole at the corner of Ewenton Street
    const m = on(264.4, -33.4), y = ground(264.4, -33.4); plateOn(m, 264.4, y + 2.2, -33.62, 0, 0.62, 0.5, WHITE); plateOn(m, 264.4, y + 1.5, -33.62, 0, 0.5, 0.62, WHITE);
  }
}

/** A blue flag on a pole and a yellow pad for the front door of the bus. */
function busStop(b: Brush, x: number, z: number, a: number) {
  const m = b.chunks.at(x, z), y = postSign(m, x, z, 2.9), f = new Frame(x, y, z, Math.cos(a), Math.sin(a));
  m.box(f, 0.03, 2.3, -0.02, 0.5, 2.9, 0.02, '#5fa9d6', M.PLAIN); b.signs.add(f, 0.27, 2.6, 0.03, 0.4, 0.22, 'B', '#5fa9d6', WHITE, true); m.box(f, 0.03, 2.12, -0.02, 0.5, 2.28, 0.02, WHITE, M.PLAIN);
  m.box(f, -0.12, 1.1, -0.03, 0.12, 1.7, 0.05, '#cfe3ee', M.PLAIN);
  strip(m, x - 0.9, z + (z < -42 ? 0.7 : -0.7), x + 0.9, z + (z < -42 ? 0.36 : -1.02), 0.6, '#d9b84c', M.RENDER, 0.04);
  b.discs.push([x, z, 0.12]);
}

function* furniture(b: Brush) {
  busStop(b, 279.4, -47.8, -0.18); bench(b.chunks.at(283.4, -49.2), 283.4, -49.2, 1.38, 1.8, '#5d5a55', BLACK); b.segs.push([282.5, -49, 284.3, -49.4]);
  busStop(b, 287.6, -37.8, -0.24); bench(b.chunks.at(281.4, -35.6), 281.4, -35.6, -1.8, 1.9, '#9c5145', BLACK); b.segs.push([280.5, -35.4, 282.3, -35.8]);
  { // a ribbed steel litter bin beside it
    const x = 278.8, z = -35, m = b.chunks.at(x, z), y = ground(x, z);
    m.rod([x, y, z], [x, y + 1, z], 0.31, 0.33, '#8d8a80', 12); m.rod([x, y + 1, z], [x, y + 1.08, z], 0.36, 0.3, '#a9a69b', 12); b.discs.push([x, z, 0.38]);
  }
  yield;
  // Hoops for bicycles outside the club, a letterbox-grey cabinet at the corner of Ewenton Street, two white bollards.
  for (const x of [219.6, 220.6]) {
    const z = -30.4, m = b.chunks.at(x, z), y = ground(x, z), c = '#b9c0bf';
    for (const e of [-0.28, 0.28]) m.rod([x, y, z + e], [x, y + 0.62, z + e], 0.026, 0.026, c, 5);
    m.rod([x, y + 0.62, z - 0.28], [x, y + 0.86, z - 0.12], 0.026, 0.026, c, 5); m.rod([x, y + 0.86, z - 0.12], [x, y + 0.86, z + 0.12], 0.026, 0.026, c, 5); m.rod([x, y + 0.86, z + 0.12], [x, y + 0.62, z + 0.28], 0.026, 0.026, c, 5); b.discs.push([x, z, 0.35]);
  }
  { const x = 263.2, z = -32, y = ground(x, z), f = new Frame(x, y, z, 1, 0); b.chunks.at(x, z).box(f, -0.36, 0, -0.22, 0.36, 1.05, 0.22, '#b7bfb2', M.PLAIN); b.discs.push([x, z, 0.4]); }
  for (const [x, z] of [[202.4, -42], [211.6, -42.2], [270, -46.2]]) { const [u, v] = kerb(x, z, 0.3), y = ground(u, v), m = b.chunks.at(u, v); m.rod([u, y, v], [u, y + 0.95, v], 0.075, 0.075, WHITE, 8); m.rod([u, y + 0.7, v], [u, y + 0.8, v], 0.079, 0.079, '#d9b84c', 8); b.discs.push([u, v, 0.14]); }
  yield;
  { // The white rail round the trunk at the corner of Hart Street.
    const m = b.chunks.at(247.4, -44.2), R = 0.95, at = (k: number, h: number): [number, number, number] => { const a = k * 1.05 + 0.4, x = 247.6 + Math.cos(a) * R, z = -44.7 + Math.sin(a) * R * 0.8; return [x, ground(x, z) + h, z]; };
    for (let k = 0; k < 4; k++) { m.rod(at(k, 0), at(k, 0.95), 0.03, 0.03, '#e6e5df', 5); if (k < 3) for (const h of [0.4, 0.68, 0.94]) m.rod(at(k, h), at(k + 1, h), 0.022, 0.022, '#e6e5df', 4); }
  }
  // Steel posts to tie bicycles to, along the climb.
  for (const [x, z] of [[222.8, -31.4], [337.2, -46.6]]) { const m = b.chunks.at(x, z), y = ground(x, z); m.rod([x, y, z], [x, y + 0.9, z], 0.03, 0.03, PIPE, 5); }
}

/** The carriageways and everything that stands beside them. */
export const STREET: Part = {
  roads, beds, trees, cars, poles, wires,
  lamps: [],
  patches: [
    { k: 'pave', p: [[172, -29], [217.8, -31.2], [217.8, -26], [172, -24]] }, { k: 'pave', p: [[183.9, -41], [204, -42], [205, -47], [184, -44.6]] }, { k: 'pave', p: [[230.8, -43.6], [250, -44], [250, -50.4], [230.8, -46]] },
    { k: 'pave', p: [[255.6, -30.4], [265, -31], [262.8, -17], [255.6, -17]] }, { k: 'pave', p: [[358.4, -63], [386, -68.4], [385.6, -72], [360, -70]] }, { k: 'pave', p: [[171.8, -16], [184, -16], [184.6, 11], [172.6, 12]] },
    { k: 'gravel', p: [[213.6, -68.4], [214.8, -76], [226, -76], [226, -68.4]] }, { k: 'pave', p: [[329.6, -57.6], [336.6, -59], [336.6, -67], [330, -67]] },
  ],
  // Pale concrete across the mouths of the side streets, and the brick lane beside 123.
  slabs: [
    [250, -45, 263.8, -45, 1.6, CONCRETE], [146.6, -39.8, 152.6, -39.8, 1.3, CONCRETE], [124.2, -26, 132.6, -26.2, 1.2, CONCRETE], [311.4, -42.9, 320.6, -44, 1.7, CONCRETE],
    [386.3, -68.6, 380.7, -87, 3.4, '#c9a184'], [380.7, -87, 372.6, -106, 3, '#c9a184'], [113.6, -36.6, 119.6, -37, 2, CONCRETE], [330.4, -57.6, 336.4, -58.7, 2, CONCRETE], [340, -45.6, 352, -47.8, 3.4, '#c9c6bc'],
  ],
  bikes: [[149, -34.4, -0.05], [205.6, -37.6, -0.05], [205.6, -34.4, Math.PI - 0.05], [260.9, -40.5, -0.08], [266.8, -38, Math.PI - 0.12], [270.2, -29.6, 1.75], [310.2, -49.3, -0.19], [310.6, -46.2, Math.PI - 0.19]],
  arrows: [],
  names: [['Darling St', 226, -37, -0.05], ['Darling St', 158, -33.4, -0.05], ['Darling St', 334, -52, -0.18], ['Cooper St', 208.8, -58, -1.46], ['St Andrew St', 152.4, -58, -1.44], ['Hart St', 255.4, -64, -1.53], ['Ewenton St', 265.6, -10, -1.33], ['Jubilee Pl', 326.4, -17.6, 1.02], ['Charles St', 226, 15, -0.05], ['Adolphus St', 129.6, -4, 1.53]],
  *build(b) {
    yield* paint(b); yield;
    yield* signs(b); yield;
    yield* furniture(b);
  },
};

