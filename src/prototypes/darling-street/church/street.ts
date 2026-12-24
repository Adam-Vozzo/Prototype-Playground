import { ground, strip } from '../land';
import { Frame, hex } from '../mesher';
import { kerb, postSign, streetSign } from '../props';
import type { Brush, P2, Part } from '../section';
import { M } from '../shaders';
import { LIE, mid, north, south } from './bits';

/** Kerb to kerb, off the 6 cm aerial. Corners that are built out into Darling Street are left out of it. */
const roads: Part['roads'] = [
  { name: 'Darling Street', p: [
    north(366), north(414), north(436), north(495), north(505), north(571.5),
    [574.6, -100.1], [582, -99.9], [584, -101.3], [584.6, -103.2], [590.6, -104.2], [591.5, -103.4], [593.6, -102.7], [597.4, -103.4], [599.3, -105.2], north(601),
    north(626), south(626), [624, -100.6], [620.4, -101.6], [617.6, -101.9], [616, -100.8], [613, -99.6], [609.4, -99.6], [603, -98], south(602.4),
    south(558.4), [554.4, -87.5], [554, -88.7], [552.8, -89.6], [550.4, -89.5], [548.5, -88.4], south(546.6), south(504), south(497), south(366),
  ] },
  { name: 'The Avenue', p: [
    [414, -71], [417.6, -72.9], [419.9, -74.9], [420.2, -77.3], [417.7, -82.3], [412, -94.4], [410.2, -100.1], [399.3, -125], [388, -150], [383, -162],
    [397.5, -162], [402.5, -150], [413.5, -125], [420.3, -109], [423.2, -102], [425.8, -96], [429, -90], [431.2, -83.2], [432.2, -79.3], [433.6, -77.1], [437, -75.7], [436, -71], [415, -67.5],
  ] },
  { name: 'Stack Street', p: [
    [495, -85.5], [496.6, -88.4], [496.4, -91], [494.3, -103.6], [490.2, -115], [485.7, -125.7], [481, -135], [476.5, -145],
    [482, -146.5], [485.7, -135], [487, -131.4], [492.9, -120], [497.1, -111.4], [500, -100.7], [502.1, -91.5], [503.4, -89.3], [505.4, -87.9], [505, -84],
  ] },
  { name: 'Ternen Street', p: [
    [496.6, -78.6], [497.8, -77.4], [498.6, -75.7], [499.3, -65], [500.8, -55], [502.3, -45], [503.6, -36.4], [505, -28],
    [508.2, -28], [506.8, -36.4], [505.4, -45], [504, -55], [502.8, -65], [502, -75.7], [502.8, -77.8], [504, -79.2], [504, -82], [497, -81],
  ] },
  { name: 'Datchett Street', p: [
    [554.2, -90], [554, -86.6], [554.3, -83], [556.9, -72], [559.6, -60], [561.8, -50], [564, -39], [567, -26],
    [571, -26], [568, -39], [565.5, -50.3], [563.4, -60.9], [561, -72.4], [558.4, -83.6], [558.3, -87.4], [559.2, -90],
  ] },
  { name: 'Duke Street', p: [
    [583.4, -99], [584, -101.3], [584.2, -104.6], [583.6, -108.2], [578.2, -118.6], [570.5, -130.7], [563.9, -140], [557.9, -150.7], [551.4, -161.4],
    [558.2, -161.4], [564.6, -150.7], [571.4, -140], [577.5, -127.9], [583.2, -118.6], [588.5, -109.6], [590.6, -105.9], [591.5, -103.4], [591.5, -99],
  ] },
  { name: 'Union Street', p: [[616.6, -102.5], [616, -100.8], [615.4, -98.4], [615.6, -95.4], [617.9, -85.4], [621.2, -71], [623.4, -61.8], [622.4, -54], [621.4, -58.8], [620.1, -65], [613.2, -94.8], [612.6, -98], [611.5, -99.6], [611.3, -101.5]] },
];

const patches: Part['patches'] = [
  // The church’s car park, and the brick drive that 97 and 99 share
  { k: 'gravel', p: [[519.6, -121.4], [525, -119], [531, -109.4], [536, -107], [535.5, -104], [528.5, -97.4], [524.4, -96], [522, -101], [521, -105]] },
  { k: 'gravel', p: [[463.8, -83.7], [481, -86.9], [478.6, -92.6], [470.4, -94.8], [461.6, -88.4]] },
  { k: 'pave', p: [[568.5, -102.8], [580.8, -105], [580.4, -108.4], [560, -141], [553, -137.5], [564.5, -106.5]] },
  { k: 'pave', p: [[497, -73], [490.4, -71.8], [491.4, -67.6], [497.8, -68.8]] },
  { k: 'pave', p: [[402.6, -55.4], [407.4, -56.2], [408, -52.6], [401.6, -50.4]] },
  // Mown verges down The Avenue
  { k: 'grass', p: [[413, -81.4], [417, -82.6], [411.4, -94.4], [409.4, -100], [405.8, -98.5]] },
  { k: 'grass', p: [[431.8, -83.6], [434, -83], [426.4, -100.6], [424, -101.6], [426.4, -96]] },
  { k: 'grass', p: [[436, -76.2], [442.5, -77.2], [442.5, -78], [436, -77.2]] },
];

/** Planted corners. */
const beds: Part['beds'] = [
  { c: 'green', p: [[548.9, -87.6], [550.6, -89], [552.7, -89], [553.5, -88.2], [553.2, -87.8]] },
  { c: 'green', p: [[575.2, -100.6], [581.8, -100.4], [583.2, -101.6], [582.8, -102.3], [575.4, -101.6]] },
  { c: 'green', p: [[592.6, -103.8], [594, -103.2], [597.2, -103.9], [598.4, -105], [593, -104.8]] },
  { c: 'green', p: [[605, -98.6], [607.3, -99.7], [610.8, -100], [612.4, -99], [612.2, -98.2], [606, -97.9]] },
];

const trees: Part['trees'] = [
  // Along Darling Street, north side
  [397.7, -68.6, 2.5, 'leafy', 397.7, -70.2], [410.2, -72, 3.4, 'leafy', 410.2, -72.6], [445, -77.2, 4.3, 'leafy', 445, -78.4], [467, -81, 4.6, 'plane', 467.8, -82.6], [478, -84.2, 4.2, 'leafy', 478, -85],
  [497, -92, 2.4, 'leafy', 495, -90.6], [507.4, -93.8, 4.6, 'gum', 507.8, -91.4],
  // St Mary’s: a pepper tree, a jacaranda and something darker, then the giant on the kerb
  [532.8, -98.6, 4, 'gum', 533.4, -98.4], [525.2, -100, 2.2, 'fig'], [537.6, -104.6, 3.6, 'jac'], [543, -103.8, 4.8, 'fig', 542, -102.8], [533.6, -107.6, 1.5, 'shrub'],
  [563, -100.4, 9.2, 'leafy', 559, -98.7], [572.6, -107, 4.4, 'fig', 571.4, -104], [580, -108.4, 3.8, 'leafy', 580.4, -106.6],
  // South side, west of Ternen Street
  [388.4, -56, 2.4, 'gum', 388.8, -53.8], [415, -59.6, 5.4, 'fig', 415, -57.4], [421, -61.8, 4.8, 'leafy', 420.6, -60.2], [427.6, -52, 4.4, 'fig'], [431.4, -62.4, 2.3, 'palm', 431.4, -62.8], [437.6, -63, 3.2, 'magnolia', 437.6, -63.6],
  [446.8, -63.2, 4.4, 'lime', 447, -64], [464.8, -69, 5.6, 'gum', 465.4, -68.6], [467.4, -70.8, 4.6, 'gum', 467.6, -69], [475.8, -67.4, 2.1, 'leafy'], [490.7, -74.2, 3.1, 'lime', 490.6, -73.2], [500.2, -62, 0, 'shrub'],
  [512.2, -75, 1.8, 'magnolia'], [506, -74, 1.5, 'palm'], [520.8, -78.2, 1.5, 'leafy'], [533.6, -79.4, 2.6, 'magnolia', 533.6, -79],
  // The grove in front of 86
  [573.4, -93.4, 5.2, 'leafy', 573, -89.8], [582, -93.4, 5.6, 'leafy', 582.4, -91.4], [589.4, -94.4, 5.6, 'leafy', 589.8, -92.6], [577.4, -86, 4.6, 'fig'], [588, -86, 4.2, 'leafy'], [592.4, -84.4, 2.4, 'palm'],
  // Backs, south
  [416.4, -37.6, 4.4, 'jac'], [422.4, -32.4, 6, 'fig'], [402.6, -30.4, 5.6, 'leafy'], [433, -36, 5.6, 'gum'], [438, -27, 6.6, 'gum'], [447.6, -35.6, 3, 'leafy'], [455, -28, 5.6, 'leafy'], [470, -26, 5, 'gum'],
  [500, -28, 5, 'fig', 499, -27], [543.6, -57, 5.4, 'gum'], [554, -58.4, 5, 'fig'], [538.6, -44, 6.4, 'gum'], [526, -36, 5, 'leafy'], [567, -56.6, 2.2, 'leafy', 567.6, -56.6], [610.4, -75.4, 5, 'leafy'], [598, -73, 3.4, 'leafy'],
  // The Avenue
  [416, -87.4, 4.8, 'fig', 413.4, -87.6], [409, -104.4, 6, 'fig', 407, -103.4], [402.6, -115, 5, 'fig', 401.4, -114.6], [396, -130, 5.4, 'fig', 394.6, -129.6], [425, -94, 4.2, 'leafy', 428.4, -94.4], [416.4, -117, 4.8, 'leafy', 418.4, -116.6], [410, -133, 3.6, 'leafy', 411.6, -133],
  [434.6, -99.6, 4, 'leafy'], [445.6, -107.6, 5.8, 'leafy'], [384.8, -88.8, 2.6, 'leafy', 387.4, -89],
  [491.6, -107.8, 2.2, 'leafy', 490.6, -107.8], [474.6, -124, 3.4, 'fig'], [530, -131, 3, 'leafy'], [548, -136, 5.6, 'plum'], [541, -140, 5, 'leafy'], [598, -141, 6, 'fig'],
];

const [WHITE, SILVER, GREY, COAL, NAVY, RED, BLUE, SKY] = ['#f1efe8', '#c3c7c8', '#8b9196', '#4a4e55', '#46566e', '#a8483f', '#4f78ab', '#5fa3cc'];
type Car = NonNullable<Part['cars']>[number];
const n = (x: number, c: string, kind: Car[4] = 'wagon'): Car => [...north(x, -1.2), -10.4, c, kind];
const s = (x: number, c: string, kind: Car[4] = 'wagon'): Car => [...south(x, -1.2), 169.6, c, kind];
const cars: Car[] = [
  n(401.6, GREY), n(407.6, NAVY), n(453.8, WHITE), n(472.2, COAL), n(563.4, COAL),
  s(378.2, WHITE), s(435, BLUE, 'hatch'), s(441, COAL), s(487.8, COAL), s(516.6, SKY), s(523, NAVY, 'hatch'), s(541, WHITE, 'hatch'), s(571.6, COAL, 'hatch'), s(577.4, SILVER),
  // Nose-in down The Avenue, and along its west side
  [427.2, -85.6, -32, COAL, 'hatch'], [421.8, -97.2, -34, WHITE, 'van'], [418, -106.2, -34, RED, 'hatch'], [413.6, -94, 66, SILVER, 'wagon'], [404.4, -116, 66, COAL, 'wagon'],
  // The church's car park, and two lanes
  [522.6, -112.2, -5, COAL, 'wagon'], [562.6, -60.6, 78, GREY, 'hatch'], [574.6, -129.9, 58, COAL, 'wagon'], [566.2, -143.8, 60, SILVER, 'hatch'],
];

/** The wires keep to the south footpath as far as Datchett Street, then cross. */
const poles: Part['poles'] = [
  [...south(398, 0.7), 1], south(430, 0.6), [...south(462, 0.6), 1], south(486.4, 0.6), [...south(510.4, 0.6), 1], south(531.6, 0.6), [553.2, -86.4, 1], [...north(606.7, 0.6), 1],
  [419.2, -78.6], [408, -101.8, 1], [398, -125], [576.6, -118.4], [567.6, -131.8, 1],
];
const wires: Part['wires'] = [[[367.4, -52], 0], [0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [0, 8], [8, 1], [8, 9], [9, 10], [6, 11], [11, 12]];

const PAINT = '#f3f0e6';
const line = (b: Brush, a: P2, e: P2, w = 0.13) => strip(b.chunks.at(...a), ...a, ...e, w, PAINT, M.MARK, 0.034);

function* marks(b: Brush) {
  // Broken line down the middle: three metres in every twelve
  for (let x = 375.3; x < 612; x += 12.1) line(b, [x, mid(x)], [x + 2.95, mid(x + 2.95)], 0.12);
  yield;
  // The edge of the parking under the big tree
  line(b, [545, mid(545, -2.9)], [573, mid(573, -2.9)], 0.11);
  // Give way at the side streets
  for (const [a, e] of [[[418.4, -72.4], [433.8, -75.3]], [[584.8, -102], [590.8, -103.1]], [[554.8, -87.4], [558.2, -87.9]], [[498.4, -77.7], [502.4, -78.4]]] as [P2, P2][]) {
    const l = Math.hypot(e[0] - a[0], e[1] - a[1]), k = Math.round(l / 1.2);
    for (let i = 0; i < k; i++) line(b, [a[0] + ((e[0] - a[0]) * i) / k, a[1] + ((e[1] - a[1]) * i) / k], [a[0] + ((e[0] - a[0]) * (i + 0.6)) / k, a[1] + ((e[1] - a[1]) * (i + 0.6)) / k], 0.3);
  }
}

function* furniture(b: Brush) {
  const { chunks, signs, leaves, rand } = b, on = (x: number, z: number) => chunks.at(x, z);
  // Street names
  for (const [x, z, names] of [
    [416.6, -74.5, [['Darling St', LIE], ['The Avenue', -1.98]]], [495.4, -88.2, [['Darling St', LIE], ['Stack St', -1.95]]], [504.2, -77.4, [['Darling St', LIE], ['Ternen St', 1.42]]],
    [559.4, -86.9, [['Darling St', LIE], ['Datchett St', 1.36]]], [582.6, -103.2, [['Darling St', LIE], ['Duke St', -2.1]]],
  ] as [number, number, [string, number][]][]) streetSign(on(x, z), signs, ...kerb(x, z), names);
  yield;
  // The bus stop outside 106, the no-through-road plate at Datchett Street, and parking signs
  {
    const [x, z] = south(479.4, 0.5), m = on(x, z), y = postSign(m, x, z, 2.75, '#7f8b93'), f = new Frame(x, y, z, -Math.cos(LIE), -Math.sin(LIE)), g = new Frame(x, y, z, f.uz, -f.ux);
    for (const q of [g, new Frame(x, y, z, -g.ux, -g.uz)]) { m.box(q, -0.25, 2.05, 0, 0.25, 2.8, 0.03, '#3a78b4'); signs.add(q, 0, 2.38, 0.04, 0.42, 0.34, 'B', '#3a78b4', '#f4f1e6', true); m.box(q, -0.2, 1.15, 0, 0.2, 1.75, 0.03, '#a9cfd6'); }
  }
  {
    const y = ground(553.2, -86.4), f = Frame.wall(553.9, -86.62, 552.5, -86.36, y), m = on(553.2, -86.4);
    m.box(f, 0.4, 2.45, 0.16, 1.02, 3.02, 0.19, '#e6df5c'); signs.add(f, 0.71, 2.6, 0.2, 0.56, 0.26, 'No Through Road', '#e6df5c', '#3a3a34');
    m.box(f, 0.45, 1.85, 0.16, 0.97, 2.38, 0.19, '#f1efe6'); signs.add(f, 0.71, 2, 0.2, 0.48, 0.22, 'No Turning Area', '#f1efe6', '#3a3a34');
  }
  for (const x of [404.5, 451, 470.6, 520, 545, 604.8]) { const [px, pz] = north(x, 0.45); const m = on(px, pz), y = postSign(m, px, pz, 2.35), f = new Frame(px, y, pz, Math.sin(-LIE), Math.cos(LIE)); m.box(f, -0.13, 1.85, -0.015, 0.13, 2.3, 0.015, '#eceae0'); m.box(f, -0.09, 2.1, -0.02, 0.09, 2.24, 0.02, '#5d9a6a'); }
  for (const x of [437, 470.4, 525.4, 575]) { const [px, pz] = south(x, 0.45); const m = on(px, pz), y = postSign(m, px, pz, 2.35), f = new Frame(px, y, pz, Math.sin(-LIE), Math.cos(LIE)); m.box(f, -0.13, 1.85, -0.015, 0.13, 2.3, 0.015, '#eceae0'); m.box(f, -0.09, 2.1, -0.02, 0.09, 2.24, 0.02, '#b8544a'); }
  yield;
  { // The street library: a little red house hung on 108's pickets, its door over the footpath
    const x = 472.6, z = -52.5 - 0.1845 * (x - 387.2) + 0.03, y = ground(x, z), f = new Frame(x, y, z, -Math.cos(LIE), -Math.sin(LIE)), m = on(x, z), RED = '#a8483f', DARK = '#6a3a36';
    for (const u of [-0.24, 0.24]) m.box(f, u - 0.03, 0.42, 0.012, u + 0.03, 1.1, 0.06, '#f3f0e6', M.PLAIN);
    m.box(f, -0.32, 0.86, 0.06, 0.32, 1.42, 0.36, RED, M.BOARD); m.box(f, -0.36, 0.82, 0.06, 0.36, 0.86, 0.4, DARK, M.PLAIN);
    m.box(f, -0.25, 0.92, 0.36, 0.25, 1.36, 0.375, '#f1ebdd', M.PLAIN, 'b'); m.box(f, -0.2, 0.97, 0.375, 0.2, 1.31, 0.39, '#6b5148', M.PLAIN, 'b');
    ['#d9b45c', '#5f8a8f', '#c8685a', '#e9dfc6', '#7a8f5c', '#4f6b8f', '#d99a6a'].forEach((c, k) => m.box(f, -0.185 + k * 0.053, 0.97, 0.39, -0.14 + k * 0.053, 1.19 + (k % 3) * 0.035, 0.403, c, M.PLAIN, 'b'));
    m.box(f, 0.215, 1.1, 0.375, 0.235, 1.18, 0.405, DARK, M.PLAIN);
    // its roof falls both ways, a gable to the street
    for (const e of [-1, 1]) { const v = [f.at(0, 1.66, 0.46), f.at(0, 1.66, 0), f.at(e * 0.42, 1.38, 0), f.at(e * 0.42, 1.38, 0.46)]; m.poly(e > 0 ? v.reverse() : v, DARK, M.SLATE); m.poly(e > 0 ? [...v].reverse().map(([a, h, c]) => [a, h - 0.025, c] as [number, number, number]) : [...v].reverse().map(([a, h, c]) => [a, h - 0.025, c] as [number, number, number]), DARK, M.PLAIN); }
    m.poly([f.at(-0.32, 1.42, 0.355), f.at(0.32, 1.42, 0.355), f.at(0, 1.63, 0.355)], RED, M.PLAIN);
    signs.add(f, 0, 1.4, 0.37, 0.34, 0.1, 'BOOKS', RED, '#f1ebdd', true);
  }
  // Rushes in the garden, leaning through the pickets either side of it
  for (const [x, back] of [[469.8, 0.5], [471.3, 0.45], [474.2, 0.5], [475.8, 0.45]] as P2[]) { const pz = -52.5 - 0.1845 * (x - 387.2) + back; leaves.clump([x, ground(x, pz) + 0.5, pz], [0.5, 0.6, 0.3], 18, 0.36, ['#8ea05e', '#a5b06c', '#7b8f55'].map(hex), rand, 0.4); }
}

export const STREET: Part = {
  roads, patches, beds, trees: trees.filter((t) => t[2] > 0), cars, poles, wires,
  lamps: [north(436.5, 0.8), north(576, 0.9)],
  slabs: [
    [394.9, -58.5, 394.2, -54.2, 4.6, '#d6d2c8'], [481.4, -74, 480.8, -65.4, 4.7, '#d3cfc4'], [525.8, -94.6, 525.2, -97, 4.4, '#d3cfc4'], [494.9, -76.4, 494.4, -72.4, 4.2, '#d3cfc4'], [474.6, -83.6, 474.2, -86, 5, '#d8cdb6'], [482.9, -92.9, 483.5, -87.1, 4.6, '#d3cfc4'],
  ],
  bikes: [[425.9, mid(425.9, -1.6), LIE], [595.2, mid(595.2, -1.3), LIE], [426.4, mid(426.4, 1.5), LIE + Math.PI], [595.8, mid(595.8, 1.3), LIE + Math.PI], [382.7, mid(382.7, -1.5), LIE], [383, mid(383, 1.5), LIE + Math.PI]],
  names: [['Darling St', 452, mid(452), LIE], ['Darling St', 530, mid(530), LIE], ['The Avenue', 410, -109, 1.16], ['Stack St', 494.4, -108, 1.24], ['Ternen St', 501.8, -58, 1.42], ['Datchett St', 559.4, -70, 1.34], ['Duke St', 577.4, -123.4, 1.03]],
  *build(b) { yield* marks(b); yield; yield* furniture(b); },
};
