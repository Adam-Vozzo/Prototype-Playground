import { ground, land, strip } from '../land';
import { Frame, mixHex, type V3 } from '../mesher';
import { bench, disc, hedge, kerb, postSign, streetSign } from '../props';
import type { Brush, P2, Part } from '../section';
import { M } from '../shaders';

/** The roundabout: its middle, the planted part, and the concrete apron round it. */
const RB: P2 = [-175.3, -23.45], PLANTED = 3.9, APRON = 5.9;
const round = (r: number, n: number, from = 0): P2[] => Array.from({ length: n + 1 }, (_, i) => [RB[0] + Math.cos(from + (i / n) * Math.PI * 2) * r, RB[1] + Math.sin(from + (i / n) * Math.PI * 2) * r]);

/** The kerbs, traced from the 6 cm aerial. The islands that lean against the south footpath's wall are left out of the carriageway. */
const roads: Part['roads'] = [
  { name: 'Darling Street', p: [
    // north kerb, east to west
    [-108, -27.5], [-123, -27.7], [-133, -28.1], [-152.4, -28.1], [-153.6, -26.2], [-157, -27.2], [-160.6, -28.4], [-163.4, -30.1], [-165.4, -32.4],
    [-168.6, -36.4], [-183.3, -38.6], [-183.5, -36.6], [-184.6, -33], [-187.2, -30], [-191, -28], [-196, -27.3], [-201.4, -28.9], [-203.9, -28.5], [-206.4, -30.1], [-207.1, -32.1], [-210.9, -34.1], [-211.8, -32.8], [-213.4, -33.6], [-214.7, -36.2],
    [-217.7, -37.9], [-230, -44], [-243.5, -50.9], [-252, -54.7], [-253.8, -52.1], [-258.5, -53.4], [-263, -56.3], [-272, -60.4], [-279, -63], [-284.3, -64.8], [-290.9, -67.7], [-292, -69.8],
    [-298.8, -73], [-302.5, -71.9], [-309, -73.7], [-310.6, -76.8], [-317.3, -78.6], [-328.3, -80.9], [-336.5, -83], [-350, -86], [-376, -91.8],
    // south kerb, back again
    [-376, -78.4], [-347, -71.2], [-335.2, -69], [-325, -66.7], [-318, -65.2], [-313.8, -64.5], [-313, -66.7], [-310, -67], [-308, -65], [-306.8, -61], [-306, -57.3],
    [-297.5, -55.7], [-295, -58], [-292.5, -59], [-289, -57.3], [-285, -55.2], [-280, -52.9], [-270, -48.1], [-260, -44], [-250, -39.6], [-240, -35], [-230, -30.2], [-223.5, -26.9], [-219.5, -27.4], [-215.3, -26.2], [-213.9, -25.6], [-209.6, -23.7], [-208.4, -22],
    [-202.6, -19.7], [-200.5, -19.7], [-186, -11.7],
    // a slit out to the roundabout, so that its middle isn't road
    [-184.5, -10.8], ...round(PLANTED, 24, 2.2), [-184.5, -10.8],
    [-168, -11.6], [-164, -15], [-161.6, -16.6], [-158, -16.4], [-150, -14.5], [-148.6, -13.7], [-148.4, -12.5], [-140, -12.9], [-125, -13.2], [-108, -14.1],
  ] },
  { name: 'Curtis Road', p: [
    [-165.4, -32.4], [-168.6, -36.4], [-172.6, -41.8], [-178.9, -50.2], [-193.6, -69.6], [-194.6, -72.2], [-193.4, -75], [-189, -77.2], [-194, -79.6], [-196.6, -78.2], [-199.2, -78.4], [-201.6, -80.6],
    [-205.2, -85.9], [-209.7, -91.6], [-215.7, -100.9], [-219.8, -108.6], [-226, -119], [-236, -138],
    [-247, -138], [-243, -130], [-234.6, -114.4], [-229.6, -107.2], [-223.5, -96.2], [-215, -83.4], [-206.3, -71.3], [-196.6, -57.4], [-187, -45.4], [-183.6, -41], [-183.5, -36.6],
  ] },
  { name: 'Campbell Street', p: [[-196.6, -78.2], [-195, -79.3], [-186.9, -88.5], [-183.3, -92], [-176.5, -99.1], [-168.6, -107], [-152, -122.6], [-146.4, -117], [-161.6, -103], [-173.8, -91.5], [-181, -84.3], [-187.6, -77.7], [-193.4, -75]] },
  { name: 'Queens Place', p: [[-112.6, -66.2], [-150, -101], [-160.4, -110.4], [-164.6, -105.8], [-154, -96.5], [-116, -61]] },
  { name: 'Jane Street', p: [[-149.8, -3], [-141.7, -3], [-141.4, 0], [-140.9, 10], [-140.3, 28], [-140, 37], [-139, 66], [-147.2, 66], [-148.3, 37], [-148.6, 28], [-149.2, 10]] },
  { name: 'Gladstone Street', p: [[-139, 32.2], [-150, 32.7], [-165, 33.4], [-185, 34.2], [-196, 34.6], [-201, 34.4], [-201, 39.2], [-198, 38.2], [-185, 37.7], [-165, 36.9], [-150, 36.1], [-139, 35.6]] },
  { name: 'Eaton Street', p: [
    [-202.6, -19.7], [-203.6, -17.5], [-203.5, -12], [-202.2, -10], [-201.3, -7.5], [-201, 0], [-200.6, 6], [-200.3, 16], [-200.1, 26], [-199.8, 33], [-199.8, 40], [-199.4, 66],
    [-208, 66], [-208.3, 30], [-208.7, 16], [-209.2, 0], [-209.4, -9], [-209.2, -12], [-208, -12.6], [-208.1, -17], [-208.4, -22],
  ] },
  { name: 'McDonald Street', p: [[-298.8, -73], [-297.7, -77.8], [-293.8, -85.4], [-289, -94], [-280, -110], [-269.6, -110], [-276, -98.3], [-278.9, -93.3], [-284.3, -84.7], [-288.2, -81.4], [-291.8, -76.6], [-292.6, -73], [-292, -69.8]] },
  { name: 'Booth Street', p: [[-306, -57.3], [-308, -54.7], [-312, -54.8], [-318.7, -50.4], [-331.7, -39.8], [-339.4, -32.8], [-352, -22.5], [-368, -9.6], [-361, -3], [-345, -16.6], [-329.3, -29.2], [-321.5, -35.2], [-312.1, -42.7], [-304, -49.4], [-299, -53.6], [-297.5, -55.7]] },
];

/** The south footpath climbs away from the road behind a rendered wall, from outside 226 to the corner of Eaton Street. */
const decks: Part['decks'] = [
  {
    p: [[-112, -14], [-125, -13.2], [-140, -12.9], [-144.1, -12.7], [-144.1, -9.8], [-147.4, -9.8], [-147.4, -12.5], [-148.4, -12.4], [-168, -11.5], [-184.5, -10.7], [-200, -9.9],
      [-201.2, -8.8], [-201, -5], [-199.5, -4.6], [-185, -5.6], [-184.5, -7.2], [-167, -7], [-150.7, -7], [-150.7, -9.5], [-140.6, -9.5], [-140.6, -7.3], [-125.6, -7.4], [-125.3, -10.6], [-112, -11]],
    line: [[-112, -12, 0], [-118, -12, 0.35], [-126, -12, 0.68], [-136, -11.5, 0.93], [-145, -11, 1.05], [-158, -10.5, 1.08], [-172, -10, 0.85], [-186, -9.5, 0.55], [-197, -9, 0.35], [-201, -8.5, 0]],
  },
  // The closed end of Jane Street, which comes down to meet it.
  { p: [[-151.3, -9.5], [-139.9, -9.5], [-139.9, 1.5], [-151.3, 1.5]], line: [[-146, -9.5, 1.05], [-146, -5, 0.8], [-146, -2, 0.45], [-146, 1.5, 0]] },
  // The footpath outside 207 to 215 sits a second kerbstone up.
  { p: [[-130, -28.65], [-154.5, -28.65], [-154.5, -31.2], [-130, -31.2]], line: [[-130, -30, 0], [-133, -30, 0.18], [-151, -30, 0.18], [-154.5, -30, 0]] },
  // Six sandstone steps.
  { p: [[-147.4, -12.5], [-144.1, -12.7], [-144.1, -9.8], [-147.4, -9.8]], line: [[-145.75, -12.6, 0], [-145.75, -9.8, 1.05]] },
];

const patches: Part['patches'] = [
  { k: 'pave', p: [[-112, -14], [-148, -12.4], [-200, -9.9], [-201, -5], [-184.5, -5.8], [-184.5, -7.2], [-151.2, -7], [-151.2, 0], [-139.9, 0], [-139.9, -7.3], [-125.6, -7.4], [-125.3, -10.6], [-112, -11]] },
  { k: 'pave', p: [[-148.4, -12.4], [-148.6, -13.7], [-150, -14.5], [-158, -16.4], [-161.6, -16.6], [-164, -15], [-168, -11.5]] },
  { k: 'pave', p: [[-184.5, -10.7], [-186, -11.7], [-200.5, -19.7], [-202.6, -19.7], [-203.6, -17.5], [-203.5, -12], [-202.2, -10], [-201, -8.8], [-200, -9.9]] },
  { k: 'gravel', p: round(PLANTED, 24).slice(1) },
];

const beds: Part['beds'] = [
  // The crossing by the church: two on the park side, two on the church side.
  { c: 'green', p: [[-220.8, -26.6], [-216.1, -25.8], [-215.8, -24.6], [-220.3, -25.3]] },
  { c: 'green', p: [[-211, -23.7], [-209.6, -23], [-208.9, -21.8], [-208.9, -19.8], [-210.2, -19.8], [-211.6, -22.6]] },
  { c: 'green', p: [[-209.9, -17.1], [-208.8, -17.1], [-208.7, -15.3], [-209.8, -15.3]] },
  { c: 'green', p: [[-209.8, -15.1], [-208.7, -15.1], [-208.6, -13.2], [-209.8, -13.2]] },
  { c: 'green', p: [[-211.5, -33.5], [-212.9, -33.9], [-214.2, -36], [-213, -36.4]] },
  { c: 'green', p: [[-202.4, -29.4], [-206, -30.6], [-206.5, -31.8], [-202.4, -30.5]] },
  // The one at the west end of the park.
  { c: 'green', p: [[-288.3, -58.5], [-287, -58.7], [-284, -56], [-284.6, -55.3], [-288, -57]] },
  { c: 'green', p: [[-293.4, -59.4], [-291.8, -60.1], [-291.4, -58.6], [-292.8, -58.4]] },
  { c: 'green', p: [[-283.6, -65], [-279.4, -63.7], [-279, -64.8], [-283.2, -66.2]] },
  { c: 'green', p: [[-291.3, -69.2], [-291.9, -71], [-292.1, -73.4], [-290.8, -73], [-290, -70]] },
  // The corners where McDonald and Booth Streets come in.
  { c: 'green', p: [[-302.6, -72.3], [-308.4, -74.1], [-308.2, -75.4], [-302.6, -73.9]] },
  { c: 'green', p: [[-307.6, -61.2], [-306.8, -58.3], [-308.2, -57.6], [-309.4, -61]] },
];

const trees: Part['trees'] = [
  [RB[0], RB[1], 2.7, 'leafy'],
  // Slim ones in the footpath outside 226, and a sapling outside 205.
  [-117.7, -14.4, 2, 'leafy', -117.7, -13], [-113.2, -14.2, 2.3, 'leafy', -113.2, -13.4], [-129.4, -28.9, 1.2, 'lime'],
  // Along the fence outside 225 to 239, then round the corners of McDonald and Booth Streets.
  [-258, -56, 4.1, 'plane', -258.4, -55.2], [-266.5, -60, 3.2, 'plane', -266.7, -59.9], [-275, -63.4, 3, 'plane', -275, -63.6], [-282.6, -67, 3, 'plane', -282.6, -66.8],
  [-289.7, -71.2, 3.2, 'leafy', -289.4, -71.6], [-290.4, -78.1, 3.3, 'leafy', -289.4, -78], [-305.8, -75.2, 4.1, 'plane', -305.8, -74.7],
  [-309, -64.4, 3.2, 'plane', -309.4, -64], [-308.9, -57.4, 4, 'plane', -308.6, -58.2],
];

const [WHITE, SILVER, GREY, COAL, NAVY, RED, BLUE, SAND] = ['#f1efe8', '#c3c7c8', '#8b9196', '#4a4e55', '#46566e', '#a8483f', '#5f84a6', '#c9bda4'];
const cars: Part['cars'] = [
  // Darling Street below the roundabout
  [-119.5, -26.6, 1, SILVER, 'wagon'], [-139.3, -26.9, 0, COAL, 'wagon'], [-144.9, -26.9, 1, WHITE, 'hatch'], [-150, -26.9, 0, COAL, 'wagon'],
  [-120.5, -14.7, 178, GREY, 'hatch'], [-125.4, -14.4, 178, RED, 'wagon'], [-135, -14.2, 179, COAL, 'wagon'], [-140.6, -14.1, 179, SILVER, 'wagon'],
  // and above the park
  [-316.8, -77.2, 14, WHITE, 'hatch'], [-322, -78.4, 13, SILVER, 'wagon'], [-328, -79.7, 13, BLUE, 'hatch'],
  [-318.8, -66.6, 193, WHITE, 'van'], [-325, -68, 192, SAND, 'hatch'], [-330, -69, 193, COAL, 'hatch'], [-335.2, -70.2, 192, WHITE, 'wagon'], [-340.8, -71.3, 193, RED, 'hatch'],
  // Eaton Street
  [-208.1, -1, -90, WHITE, 'wagon'], [-207.7, 9.7, -91, COAL, 'wagon'], [-207.3, 25.5, -90, GREY, 'hatch'], [-202.1, -1.6, -89, WHITE, 'hatch'], [-201.9, 4.2, -90, SILVER, 'hatch'], [-201.2, 23.6, -90, RED, 'hatch'],
  // Jane Street
  [-148.4, 1.6, -90, SILVER, 'wagon'], [-148.1, 6.8, -89, RED, 'hatch'], [-147.9, 11.6, -90, WHITE, 'hatch'], [-147.6, 24, -90, WHITE, 'van'],
  [-142.6, 0, 90, COAL, 'wagon'], [-142.2, 5.8, 91, GREY, 'hatch'], [-142, 11.7, 90, WHITE, 'wagon'], [-141.7, 20, 90, NAVY, 'hatch'],
  // Booth Street
  [-304.8, -50, 140, COAL, 'wagon'], [-309, -46.6, 141, WHITE, 'hatch'], [-313.4, -43, 142, SILVER, 'wagon'], [-318.1, -39.2, 142, WHITE, 'wagon'], [-322.6, -35.7, 143, GREY, 'hatch'], [-326.8, -32.5, 142, WHITE, 'hatch'], [-333.4, -36.8, -41, COAL, 'hatch'],
  // McDonald Street
  [-293, -84.4, -63, WHITE, 'hatch'], [-288.6, -92.6, -61, SILVER, 'wagon'], [-285.3, -86, 122, COAL, 'hatch'], [-280, -93.6, 119, GREY, 'hatch'], [-277, -99, 118, RED, 'hatch'],
  // Curtis Road and Campbell Street
  [-204.6, -70.6, -124, BLUE, 'hatch'], [-208.4, -75.8, -126, WHITE, 'hatch'], [-211.8, -81.1, -125, WHITE, 'wagon'], [-219.4, -92, -122, COAL, 'hatch'], [-222.6, -97, -120, WHITE, 'wagon'], [-228.6, -107.6, -119, BLUE, 'hatch'],
  [-206.2, -85, 53, SILVER, 'hatch'], [-210.4, -91, 55, WHITE, 'hatch'], [-213.6, -95.6, 57, COAL, 'hatch'], [-217, -101.4, 60, WHITE, 'wagon'],
  [-187.4, -86.4, -46, RED, 'hatch'], [-179.2, -94.8, -46, BLUE, 'wagon'], [-175.2, -98.9, -46, WHITE, 'hatch'], [-185.4, -81.6, 136, WHITE, 'wagon'], [-181.2, -85.6, 137, COAL, 'hatch'], [-174, -92.8, 137, GREY, 'hatch'],
];

const poles: Part['poles'] = [
  [-123, -12.6, 1], [-149.3, -11.2, 1], [-175.5, -10.5], [-196, -9.4, 1], [-209.5, -19.1], [-230.6, -29.1, 1], [-252.3, -39.7, 1], [-281, -52.3], [-292.8, -56.8], [-300.6, -73.4], [-184.3, -37.6], [-290.9, -92.4, 1], [-280.6, -111.4], [-112.9, -28.4],
];
const wires: Part['wires'] = [[-5, 0], [0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [2, 10], [9, 11], [11, 12], [13, 0]];

/** The carriageways, the roundabout, and everything that stands on the footpath. */
export const STREET: Part = {
  roads, decks, patches, beds, trees, cars, poles, wires,
  lamps: [[-164, -31.4], [-217.6, -38.9]],
  fences: [{ p: [-255.6, -54, -258.4, -54.4, -262.7, -57.1, -271.7, -61.2, -278.8, -63.9, -283.2, -65.4], h: 0.85, c: '#4f8272', k: 'bars', base: [0.22, '#cbb78f', 'stone'] }],
  // The concrete lanes where the buses pull in, and under the parked cars further up.
  slabs: ([[[-281, -55.1], [-279.3, -54.3], [-269.3, -49.5], [-259.3, -45.4], [-249.3, -41], [-239.3, -36.4], [-229.4, -31.6], [-224, -29]], [[-252.2, -53.1], [-244.2, -49.5], [-230.7, -42.6], [-218.6, -36.6]],
    [[-283.4, -62.9], [-271.4, -58.6], [-262.6, -54.8], [-255, -51.6]], [[-311.4, -75.8], [-328.7, -79.7], [-350, -84.7]], [[-318.6, -66.7], [-335.4, -70.4], [-350, -73.2]]] as P2[][])
    .flatMap((p) => p.slice(1).map((q, i): [number, number, number, number, number, string] => [...p[i], ...q, 2.9, '#cfccc3'])),
  bikes: [[-152, -23.8, 0.05], [-160.4, -18.3, Math.PI + 0.12], [-169.7, -40.3, 0.9], [-181.4, -38.3, -2], [-203, -73.5, -2.2], [-124, -17.6, Math.PI]],
  places: [{ name: 'The roundabout', note: 'Where Curtis Road meets Darling Street', x: -159, z: -13.6, look: [-176, -24] }],
  names: [['Darling St', -132, -20.6, 0], ['Darling St', -246, -45.6, 0.44], ['Darling St', -338, -76.6, 0.22], ['Curtis Rd', -192, -61, 0.93], ['Eaton St', -204.6, 14, Math.PI / 2], ['Jane St', -144.8, 16, Math.PI / 2], ['McDonald St', -286.4, -90, -1.09], ['Booth St', -322, -41.4, -0.68], ['Campbell St', -181, -90.6, -0.78]],
  *build(b) {
    wall(b); yield;
    steps(b); roundabout(b); yield;
    splitters(b); chains(b); yield;
    yield* paint(b); yield;
    yield* crossings(b); yield;
    yield* signs(b); yield;
    yield* furniture(b); yield;
    bus(b);
  },
};

const PAINT = '#f3f0e6', CONCRETE = '#d3d2cc', PIPE = '#b3b8b6', TAN = '#c6bba1', LIME = '#dfe253', AMBER = '#f0bd35';

/** The points of a shape in the order that faces it upwards. */
const upward = (p: P2[]) => (p.reduce((s, [x, z], i) => { const [u, v] = p[(i + 1) % p.length]; return s + x * v - u * z; }, 0) < 0 ? p : [...p].reverse());
/** A slab standing `h` above the ground, which may slope under it. `p` is convex. */
function slab(b: Brush, p: P2[], h: number, c: string, kind: number = M.RENDER) {
  const q = upward(p), m = b.chunks.at(...q[0]), hi = q.map(([x, z]): V3 => [x, ground(x, z) + h, z]), lo = q.map(([x, z]): V3 => [x, ground(x, z) - 0.05, z]);
  m.poly(hi, c, kind);
  if (h > 0.06) q.forEach((_, i) => { const k = (i + 1) % q.length; m.poly([lo[i], lo[k], hi[k], hi[i]], mixHex(c, '#8d8272', 0.25), kind); });
}
/** A painted line through some points. */
function line(b: Brush, p: P2[], w = 0.13, c = PAINT, lift = 0.036) {
  for (let i = 0; i + 1 < p.length; i++) strip(b.chunks.at(...p[i]), ...p[i], ...p[i + 1], w, c, M.MARK, lift);
}
function dashes(b: Brush, [ax, az]: P2, [bx, bz]: P2, on: number, off: number, w: number, c = PAINT) {
  const l = Math.hypot(bx - ax, bz - az), at = (t: number): P2 => [ax + ((bx - ax) * t) / l, az + ((bz - az) * t) / l];
  for (let t = 0; t < l; t += on + off) line(b, [at(t), at(Math.min(l, t + on))], w, c);
}
const along = (p: P2[], step: number, each: (a: P2, b: P2, k: number) => void) => {
  let k = 0;
  for (let i = 0; i + 1 < p.length; i++) {
    const [[ax, az], [bx, bz]] = [p[i], p[i + 1]], n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / step)), at = (t: number): P2 => [ax + (bx - ax) * t, az + (bz - az) * t];
    for (let j = 0; j < n; j++) each(at(j / n), at((j + 1) / n), k++);
  }
};

/** The rendered wall that holds up the south footpath, patched in paler cement, with a pipe rail along the top. */
const EAST: P2[] = [[-112, -14], [-125, -13.2], [-140, -12.9], [-144.1, -12.7]], WEST: P2[] = [[-147.4, -12.5], [-148.4, -12.4], [-168, -11.5], [-184.5, -10.7], [-200, -9.9], [-201.1, -8.9]];
function wall(b: Brush) {
  for (const p of [EAST, WEST]) {
    along(p, 1.8, ([ax, az], [bx, bz], k) => {
      const l = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / l, nz = (bx - ax) / l, m = b.chunks.at(ax, az); // n points out to the road
      const deck = (x: number, z: number) => ground(x - nx * 0.3, z - nz * 0.3), low = (x: number, z: number) => land(x, z) - 0.12;
      const P = (x: number, z: number, o: number, y: number): V3 => [x + nx * o, y, z + nz * o], ya = deck(ax, az) + 0.13, yb = deck(bx, bz) + 0.13;
      m.poly([P(ax, az, 0.02, low(ax, az)), P(bx, bz, 0.02, low(bx, bz)), P(bx, bz, 0.02, yb), P(ax, az, 0.02, ya)], k % 5 === 2 ? mixHex(TAN, '#8b8676', 0.25) : TAN, M.RENDER);
      m.poly([P(ax, az, 0.02, ya), P(bx, bz, 0.02, yb), P(bx, bz, -0.24, yb), P(ax, az, -0.24, ya)], '#d8cfb8', M.RENDER);
      m.poly([P(bx, bz, -0.24, yb - 0.3), P(ax, az, -0.24, ya - 0.3), P(ax, az, -0.24, ya), P(bx, bz, -0.24, yb)], TAN, M.RENDER);
      if (k % 4 === 1 && ya - land(ax, az) > 0.4) {
        const s = (t: number): P2 => [ax + (bx - ax) * t, az + (bz - az) * t], [cx, cz] = s(0.2), [dx, dz] = s(0.62 + (k % 3) * 0.1);
        m.poly([P(cx, cz, 0.035, land(cx, cz)), P(dx, dz, 0.035, land(dx, dz)), P(dx, dz, 0.035, deck(dx, dz) + 0.1), P(cx, cz, 0.035, deck(cx, cz) + 0.1)], '#e9e8e2', M.RENDER);
      }
      // A concrete gutter runs along its foot.
      if (ax < -148) strip(m, ax + nx * 0.2, az + nz * 0.2, bx + nx * 0.2, bz + nz * 0.2, 0.32, CONCRETE, M.RENDER, 0.05);
    });
    for (let i = 0; i + 1 < p.length; i++) b.segs.push([...p[i], ...p[i + 1]]);
    rail(b, p === EAST ? [[-113, -13.8], ...p.slice(1)] : p.slice(0, -1));
  }
}
/** Two galvanised pipes on posts, just inside a line of points. */
function rail(b: Brush, p: P2[]) {
  along(p, 2.2, ([ax, az], [bx, bz], k) => {
    const l = Math.hypot(bx - ax, bz - az), ox = ((bz - az) / l) * 0.12, oz = (-(bx - ax) / l) * 0.12, m = b.chunks.at(ax, az);
    const at = (x: number, z: number, h: number): V3 => [x + ox, ground(x + ox * 2.5, z + oz * 2.5) + h, z + oz];
    if (!k) m.rod(at(ax, az, 0), at(ax, az, 1.04), 0.035, 0.035, PIPE, 6);
    m.rod(at(bx, bz, 0), at(bx, bz, 1.04), 0.035, 0.035, PIPE, 6);
    for (const h of [0.56, 1.03]) m.rod(at(ax, az, h), at(bx, bz, h), 0.028, 0.028, PIPE, 5);
  });
}

/** The sandstone steps from the road up to the end of Jane Street. */
function steps(b: Brush) {
  const m = b.chunks.at(-146, -12), n = 6;
  // Each tread sits just over the ramp you really walk on, which leans with the street.
  const edge = (x: number, z0: number) => Array.from({ length: n + 1 }, (_, k) => { const z = z0 + ((-9.8 - z0) * k) / n; return { x, z, y: ground(x + (x < -146 ? 0.08 : -0.08), Math.min(z, -9.86)) + 0.04 }; });
  const L = edge(-144.1, -12.72), R = edge(-147.4, -12.52);
  for (let k = 0; k < n; k++) {
    const [l0, l1, r0, r1] = [L[k], L[k + 1], R[k], R[k + 1]], c = k % 2 ? '#d9ccac' : '#cfc09d';
    m.poly([[l0.x, l1.y, l0.z], [r0.x, r1.y, r0.z], [r1.x, r1.y, r1.z], [l1.x, l1.y, l1.z]], c, M.RENDER);
    m.poly([[l0.x, l0.y - 0.15, l0.z], [r0.x, r0.y - 0.15, r0.z], [r0.x, r1.y, r0.z], [l0.x, l1.y, l0.z]], mixHex(c, '#8d8272', 0.3), M.RENDER);
  }
  for (const [x, s] of [[-144.1, 0], [-147.4, 1]]) {
    const z = s ? -12.5 : -12.7, foot = land(x, z), top = ground(x + (s ? -0.3 : 0.3), -10.2);
    // Cheeks either side, and a handrail down each.
    const g = Frame.wall(x, z, x, -9.8, 0);
    m.box(g, 0, foot - 0.2, -0.12, 2.8, top + 0.08, 0.12, TAN, M.RENDER, 'd');
    m.rod([x, top, z + 0.1], [x, top + 1.04, z + 0.1], 0.035, 0.035, PIPE, 6); m.rod([x, top, -9.9], [x, top + 1.04, -9.9], 0.035, 0.035, PIPE, 6);
    for (const h of [0.56, 1.03]) m.rod([x, top + h, z + 0.1], [x, top + h, -9.9], 0.028, 0.028, PIPE, 5);
    m.rod([x + (s ? 0.25 : -0.25), foot + 0.9, z + 0.1], [x + (s ? 0.25 : -0.25), top + 0.95, -10], 0.026, 0.026, PIPE, 5);
    b.segs.push([x, z, x, -9.8]);
  }
  // The white post at the head of the steps, and the two ribbed bins beside the railing.
  const [px, pz] = [-146, -8.9], py = ground(px, pz);
  m.rod([px, py, pz], [px, py + 1, pz], 0.08, 0.08, '#f2efe6', 9); m.rod([px, py + 0.74, pz], [px, py + 0.84, pz], 0.084, 0.084, '#b8453f', 9);
  b.discs.push([px, pz, 0.15]);
  bin(b, -141.6, -11.9, '#4d7663'); bin(b, -142.8, -11.85, '#aaa395');
}
/** A ribbed cylinder of a litter bin. */
function bin(b: Brush, x: number, z: number, c: string) {
  const m = b.chunks.at(x, z), y = ground(x, z);
  m.rod([x, y, z], [x, y + 1.02, z], 0.32, 0.34, c, 12); m.rod([x, y + 1.02, z], [x, y + 1.1, z], 0.37, 0.3, mixHex(c, '#ffffff', 0.25), 12);
  for (let k = 0; k < 12; k++) { const a = k * 0.5236, u = Math.cos(a) * 0.345, v = Math.sin(a) * 0.345; m.rod([x + u, y + 0.05, z + v], [x + u, y + 0.98, z + v], 0.018, 0.018, mixHex(c, '#2e3a36', 0.35), 3); }
  b.discs.push([x, z, 0.4]);
}

function roundabout(b: Brush) {
  const n = 28, out = round(APRON, n), lip = round(APRON - 0.35, n), inn = round(PLANTED, n);
  for (let i = 0; i < n; i++) {
    const m = b.chunks.at(...RB), P = ([x, z]: P2, h: number): V3 => [x, ground(x, z) + h, z], c = i % 7 === 3 ? '#c8c7c0' : CONCRETE;
    m.poly([P(out[i + 1], 0.02), P(out[i], 0.02), P(lip[i], 0.09), P(lip[i + 1], 0.09)], '#ecebe5', M.RENDER);
    m.poly([P(lip[i + 1], 0.09), P(lip[i], 0.09), P(inn[i], 0.12), P(inn[i + 1], 0.12)], c, M.RENDER);
  }
  const tones = ['#c2c545', '#d6d85a', '#aab743', '#cfcf4c'];
  for (const [r, h, k] of [[3.05, 0.62, 12], [2.4, 0.56, 9]]) { const p = round(r, k); for (let i = 0; i < k; i++) hedge(b, ...p[i], ...p[i + 1], h, tones); }
  b.discs.push([...RB, PLANTED - 0.2]);
}

/** The raised islands that split the lanes at the roundabout, each with a painted edge and a Give Way sign. */
function splitters(b: Brush) {
  const nose: [P2, P2][] = [[[-161.3, -22.2], [-161.1, -21.7]], [[-156, -20.9], [-155.9, -20]], [[-150, -20], [-150, -19.1]], [[-144, -20], [-144, -19.1]], [[-139, -20], [-139, -19.3]]];
  for (let i = 0; i + 1 < nose.length; i++) slab(b, [nose[i][0], nose[i + 1][0], nose[i + 1][1], nose[i][1]], 0.14, CONCRETE);
  line(b, [[-162.3, -23], [-155.9, -21.4], [-150, -20.5], [-143.6, -20.5], [-137.2, -20.1]]); line(b, [[-162.1, -21.2], [-155.7, -19.5], [-150, -18.65], [-143.6, -18.7], [-137.2, -19.6]]);
  const west: P2[] = [[-195.5, -22], [-188.9, -22.6], [-188.2, -18.9]], curtis: P2[] = [[-180.2, -44.1], [-174.5, -36.9], [-178.9, -36.3]];
  slab(b, west, 0.14, CONCRETE); slab(b, curtis, 0.14, CONCRETE);
  line(b, [[-202.4, -24.7], [-188.4, -23.3], [-187.5, -17.9], [-202.4, -24.7]]); line(b, [[-180.8, -45], [-173.8, -36.6], [-179.3, -35.9], [-180.8, -45]]);
  line(b, [[-182.9, -47.2], [-181.9, -47.9], [-180.4, -45.7], [-181.3, -45], [-182.9, -47.2]]);
  for (const [x, z, a] of [[-160.2, -21.6, 1.75], [-189.4, -21.4, 1.35], [-177, -37.2, 0.3]]) giveWay(b, x, z, a);
  dashes(b, [-187, -28.9], [-188.4, -24.1], 0.6, 0.6, 0.3); dashes(b, [-164.1, -16.4], [-162.5, -21.6], 0.6, 0.6, 0.3); dashes(b, [-173.6, -36.6], [-166.4, -33.9], 0.6, 0.6, 0.3);
}
/** Red and white, with the roundabout's ring of arrows. `a` is the way its face runs. */
function giveWay(b: Brush, x: number, z: number, a: number) {
  const m = b.chunks.at(x, z), y = postSign(m, x, z, 2.15), f = disc(m, x, z, a, y + 2.2, 0.5, '#c0443d', '#f4f1e6', 3, -Math.PI / 2);
  for (const s of [1, -1]) {
    const q = [-1, 1 / 3, 5 / 3].map((t) => f.at(Math.cos(t * Math.PI / 2) * 0.33 * s, Math.sin(t * Math.PI / 2) * 0.33, 0.045 * s));
    m.poly(q, '#f4f1e6');
  }
  for (const s of [1, -1]) for (let k = 0; k < 3; k++) {
    const p = (t: number, r: number): V3 => f.at(Math.cos(t) * r, 0.02 + Math.sin(t) * r, 0.055 * s), t0 = k * 2.094 + 0.4, q: V3[] = [];
    for (let i = 0; i <= 4; i++) q.push(p(t0 + i * 0.36, 0.115));
    for (let i = 0; i < 4; i++) m.rod(q[i], q[i + 1], 0.02, 0.02, '#3a3a3d', 4);
  }
}

/** Black bollards joined by chains round the two paved corners. */
function chains(b: Brush) {
  const C = '#33343a';
  for (const p of [
    [[-150.6, -13.7], [-154, -14.7], [-157.5, -15.6], [-160.8, -16], [-163.3, -14.8], [-165.6, -12.9]],
    [[-188.5, -12.4], [-192, -14.3], [-195.5, -16.2], [-199, -18.1], [-202, -18.8], [-202.9, -16], [-202.8, -12.6], [-201.7, -10.2]],
  ] as P2[][]) p.forEach(([x, z], i) => {
    const m = b.chunks.at(x, z), y = ground(x, z);
    m.rod([x, y, z], [x, y + 0.12, z], 0.12, 0.12, C, 8); m.rod([x, y + 0.12, z], [x, y + 0.86, z], 0.085, 0.075, C, 8); m.rod([x, y + 0.86, z], [x, y + 0.91, z], 0.11, 0.11, C, 8); m.blob([x, y + 0.98, z], [0.08, 0.09, 0.08], C, 1, 0, 7);
    if (i % 3 === 1) m.rod([x, y + 0.68, z], [x, y + 0.75, z], 0.088, 0.088, '#e8c64a', 8);
    b.discs.push([x, z, 0.16]);
    const o = p[i + 1];
    if (!o) return;
    b.segs.push([x, z, ...o]);
    const y1 = ground(...o), at = (t: number): V3 => [x + (o[0] - x) * t, y + (y1 - y) * t + 0.74 - 1.1 * t * (1 - t), z + (o[1] - z) * t];
    for (let k = 0; k < 7; k++) m.rod(at(k / 7), at((k + 1) / 7), 0.022, 0.022, C, 4);
  });
}

function* paint(b: Brush) {
  // Twin lines down the middle, from the first part of town to the islands, then between the park and the church.
  for (const o of [-0.12, 0.12]) { line(b, [[-118.6, -20.42 + o], [-128, -20.1 + o], [-137.2, -19.85 + o]], 0.11); line(b, [[-284.6, -61.6 + o], [-262, -51.3 + o], [-240, -41.2 + o], [-215.8, -30.1 + o]], 0.11); }
  // Zigzags either side of them.
  const S: P2 = [0.419, -0.908], mid = (x: number): P2 => [x, -61.6 + (x + 284.6) * 0.458];
  for (const [off, x0, x1] of [[-2.1, -272, -226], [2.1, -266, -223]]) {
    const p: P2[] = [];
    for (let x = x0, k = 0; x <= x1; x += k % 2 ? 1.6 : 3.2, k++) { const [u, v] = mid(x), w = off + (k % 4 === 1 || k % 4 === 2 ? 0.42 : -0.42); p.push([u + S[0] * w, v + S[1] * w]); }
    line(b, p, 0.11);
  }
  yield;
  // Dashes above the park.
  for (const [ax, az, bx, bz] of [[-328.9, -74.1, -326, -73.5], [-317.2, -71.4, -314.3, -70.9], [-305.6, -68.7, -302.5, -67.8], [-296.8, -66, -294, -65], [-340.6, -76.7, -337.7, -76.1], [-324.9, -35, -322.6, -36.9], [-333.6, -28, -331.4, -29.9]]) line(b, [[ax, az], [bx, bz]], 0.13);
  // Eaton Street comes out one way: teeth down both sides, and a broken line across its mouth.
  for (const x of [-207.4, -204.6]) for (let z = -19.4; z < -9; z += 1.9) { const q = upward([[x - 0.17, z + 0.5], [x + 0.17, z + 0.5], [x, z]]); b.chunks.at(x, z).poly(q.map(([u, v]): V3 => [u, ground(u, v) + 0.036, v]), PAINT, M.MARK); }
  dashes(b, [-202.8, -20], [-208, -22.4], 0.6, 0.6, 0.3); dashes(b, [-292.2, -69.4], [-298.6, -72.6], 0.6, 0.6, 0.26); dashes(b, [-298, -56], [-305.6, -57.6], 0.6, 0.6, 0.3);
  dashes(b, [-194.2, -73], [-199.6, -79.6], 0.6, 0.6, 0.3); dashes(b, [-139.6, 32.4], [-139.4, 35.4], 0.6, 0.6, 0.26);
  yield;
  // School zone patches.
  for (const [x, z, a, c] of [[-195.8, -20.2, -2.7, AMBER], [-205.4, -8.2, -1.57, AMBER], [-306, -70.2, 0.2, AMBER], [-312.4, -51, 2.45, AMBER], [-191.4, -57, -2.2, ''], [-186, -57.4, 0.93, '']] as [number, number, number, string][]) forty(b, x, z, a, c);
}
/** A big 40 on the road, read by whoever drives along `a`; on a yellow patch if `c` says so. */
function forty(b: Brush, x: number, z: number, a: number, c: string) {
  const m = b.chunks.at(x, z), u = Math.cos(a), v = Math.sin(a), at = (r: number, f: number): P2 => [x + f * u - r * v, z + f * v + r * u];
  if (c) { for (const o of [-1.5, 1.5]) { strip(m, ...at(o, -1.55), ...at(o, 1.55), 0.12, PAINT, M.MARK, 0.045); strip(m, ...at(-1.55, o), ...at(1.55, o), 0.12, PAINT, M.MARK, 0.045); } for (const o of [-0.97, 0, 0.97]) strip(m, ...at(o, -1.45), ...at(o, 1.45), 0.98, c, M.MARK, 0.042); }
  const ink = c ? '#6a5a3c' : PAINT, bar = (p: P2, q: P2) => strip(m, ...at(...p), ...at(...q), 0.19, ink, M.MARK, 0.07);
  bar([-0.35, -1], [-0.35, 1]); bar([-0.35, 1], [-1, -0.35]); bar([-1.05, -0.35], [-0.1, -0.35]);
  bar([0.25, -0.9], [0.25, 0.9]); bar([0.95, -0.9], [0.95, 0.9]); bar([0.17, 0.95], [1.03, 0.95]); bar([0.17, -0.95], [1.03, -0.95]);
}

/** Zebra bars from `n` to `s`, with piano keys on the ramps before and after. `a` is the way the street runs. */
function zebra(b: Brush, n: P2, s: P2, a: number, bars: number) {
  const u = Math.cos(a), v = Math.sin(a), l = Math.hypot(s[0] - n[0], s[1] - n[1]), at = (t: number, o: number): P2 => [n[0] + (s[0] - n[0]) * t + u * o, n[1] + (s[1] - n[1]) * t + v * o], m = b.chunks.at(...n);
  for (let i = 0; i < bars; i++) { const t = (i + 0.5) / bars; strip(m, ...at(t, -1.65), ...at(t, 1.65), 0.56, PAINT, M.MARK, 0.034); }
  for (const w of [-1, 1]) {
    strip(m, ...at(0, w * 3.55), ...at(1, w * 3.55), 0.18, PAINT, M.MARK, 0.036);
    for (let t = 0.25 / l, k = 0; t < 1; t += 0.5 / l, k++) strip(m, ...at(t, w * 3.5), ...at(t, w * (k % 2 ? 2.8 : 2.1)), 0.22, PAINT, M.MARK, 0.036);
  }
}
/** The yellow disc with a pair of legs, for a crossing, and the yellow diamond for a hump. `a` is the way the face runs. */
function walk(b: Brush, x: number, z: number, a: number, h = 2.4) {
  const m = b.chunks.at(x, z), y = ground(x, z), f = disc(m, x, z, a, y + h, 0.38, LIME, '#2f3034', 20);
  for (const s of [1, -1]) for (const [p, q, r] of [[[0.02, 0.18], [-0.14, -0.2], 0.05], [[0.02, 0.18], [0.15, -0.2], 0.05]] as [P2, P2, number][]) m.rod(f.at(p[0], p[1], 0.045 * s), f.at(q[0], q[1], 0.045 * s), r, r * 0.8, '#2f3034', 4);
}
function hump(b: Brush, x: number, z: number, a: number, h = 1.75) {
  const m = b.chunks.at(x, z), y = ground(x, z), f = disc(m, x, z, a, y + h, 0.4, AMBER, '#2f3034', 4);
  for (const s of [1, -1]) { m.rod(f.at(-0.2, -0.06, 0.045 * s), f.at(0.2, -0.06, 0.045 * s), 0.02, 0.02, '#2f3034', 4); const q: V3[] = [f.at(-0.13, -0.05, 0.05 * s), f.at(0.13, -0.05, 0.05 * s), f.at(0.06, 0.07, 0.05 * s), f.at(-0.06, 0.07, 0.05 * s)]; m.poly(s > 0 ? q : q.reverse(), '#2f3034'); }
}
/** A black-on-yellow arrowhead low down on a bed. */
function chevron(b: Brush, x: number, z: number, a: number, way: 1 | -1) {
  const m = b.chunks.at(x, z), y = postSign(m, x, z, 1.05), f = new Frame(x, y + 0.55, z, Math.cos(a), Math.sin(a));
  m.box(f, -0.24, 0, 0.05, 0.24, 0.5, 0.075, AMBER);
  for (const [p, q] of [[[-0.1, 0.42], [0.1, 0.25]], [[0.1, 0.25], [-0.1, 0.08]]] as [P2, P2][]) m.rod(f.at(p[0] * way, p[1], 0.085), f.at(q[0] * way, q[1], 0.085), 0.04, 0.04, '#2f3034', 4);
}
function* crossings(b: Brush) {
  zebra(b, [-209.2, -31.6], [-212.2, -24.9], 0.437, 8); zebra(b, [-287.4, -65.4], [-290.4, -58.7], 0.414, 8);
  const P = 0.437 + Math.PI / 2; // faces run across the street
  const post = (x: number, z: number, h: number) => postSign(b.chunks.at(x, z), x, z, h, '#5d6263');
  yield;
  post(-210.7, -22.9, 2.8); walk(b, -210.7, -22.9, P); post(-209.4, -21.4, 2.3); hump(b, -209.4, -21.4, P, 2);
  post(-216.3, -25.4, 3); walk(b, -216.3, -25.4, P, 2.6); hump(b, -216.3, -25.4, P, 1.85); chevron(b, -217.4, -25.7, P + Math.PI, 1);
  yield;
  post(-212.8, -34.8, 2.8); walk(b, -212.8, -34.8, P); post(-205.8, -31.1, 3); walk(b, -205.8, -31.1, P, 2.6); hump(b, -205.8, -31.1, P, 1.85);
  yield;
  post(-286.6, -57.4, 3); walk(b, -286.6, -57.4, P, 2.6); hump(b, -286.6, -57.4, P, 1.85); post(-283, -65.6, 2.8); walk(b, -283, -65.6, P);
  post(-291.4, -70.6, 2.8); walk(b, -291.4, -70.6, P); chevron(b, -291.6, -71.8, P + Math.PI, 1);
}

/** A rectangular plate on a pole, lettered both sides. */
function plate(b: Brush, x: number, z: number, a: number, h: number, w: number, t: number, text: string, bg: string, fg: string, pole = true) {
  const m = b.chunks.at(x, z), y = ground(x, z), f = new Frame(x, y + h, z, Math.cos(a), Math.sin(a)), g = new Frame(x, y + h, z, -Math.cos(a), -Math.sin(a));
  if (pole) postSign(m, x, z, h + t);
  const o = pole ? 0.055 : 0.14;
  m.box(f, -w / 2, 0, pole ? -o : o - 0.012, w / 2, t, pole ? o : o + 0.012, bg);
  b.signs.add(f, 0, 0.02, o + 0.02, w - 0.03, t - 0.04, text, bg, fg); b.signs.add(g, 0, 0.02, pole ? o + 0.02 : 0.02 - o + 0.012, w - 0.03, t - 0.04, text, bg, fg);
}
function* signs(b: Brush) {
  // The pole on the corner of Eaton Street carries most of them.
  const [x, z] = poles![4], m = b.chunks.at(x, z), y = ground(x, z), a = -1.2, f = new Frame(x, y, z, Math.cos(a), Math.sin(a));
  streetSign(m, b.signs, x + 0.1, z, [['Balmain Public School', -0.1], ['Eaton St', -1.75]], false);
  plate(b, x, z, 0.1, 2.75, 0.5, 0.36, 'ONE WAY', '#f4f1e6', '#2f3034', false);
  const stop = disc(m, ...at2(f, 0, 0.2), a, y + 2.05, 0.36, '#c0443d', '#f4f1e6', 8, Math.PI / 8);
  b.signs.add(stop, 0, -0.1, 0.05, 0.56, 0.2, 'STOP', '#c0443d', '#f4f1e6');
  const no = disc(m, ...at2(new Frame(x, y, z, 1, 0.1), 0.05, -0.2), 0.1, y + 1.85, 0.26, '#c0443d', '#f4f1e6', 16);
  for (const s of [1, -1]) m.box(no, -0.17, -0.045, s > 0 ? 0.04 : -0.055, 0.17, 0.045, s > 0 ? 0.055 : -0.04, '#f4f1e6');

  const street = (u: number, v: number, names: [string, number][]) => { const [p, q] = kerb(u, v, 0.45); streetSign(b.chunks.at(p, q), b.signs, p, q, names); };
  yield;
  street(-166.6, -33, [['Curtis Rd', -2.25], ['Darling St', 0.05]]);
  street(-150.4, -8.8, [['Jane St', 1.57]]);
  street(-292.6, -71.4, [['McDonald St', -1.1], ['Darling St', 0.42]]);
  street(-296, -56.4, [['Booth St', 2.45], ['Darling St', 0.42]]);
  street(-193, -78.2, [['Campbell St', -0.75], ['Curtis Rd', 0.9]]);
  yield;
  // Parking and school zone plates.
  for (const [u, v, r] of [[-139.4, -28.8, 0.02], [-151.4, -28.8, 0.02], [-122, -28.7, 0.02], [-143.8, -12.05, 0.02], [-247, -53.4, 0.45], [-324, -80.6, 0.22], [-332, -67.6, 0.22]] as number[][]) { const [p, q] = kerb(u, v, 0.35); plate(b, p, q, r + 1.57, 1.9, 0.32, 0.42, '2P', '#f1efe6', '#3f7d58'); }
  for (const [u, v, r] of [[-191.4, -27.2, 0.1], [-298.6, -74.6, 0.42]]) { const [p, q] = kerb(u, v, 0.4); plate(b, p, q, r + 1.57, 1.75, 0.6, 0.7, '40', '#f4f1e6', '#c0443d'); }
  // Keep left on the west island: a white arrow on blue.
  { const u = -194, v = -21.9, g = b.chunks.at(u, v), h = postSign(g, u, v, 1.5), k = disc(g, u, v, 1.95, h + 1.3, 0.27, '#3f6da0', '#f4f1e6', 16); for (const s of [1, -1]) { g.rod(k.at(0.11 * s, 0.11, 0.05 * s), k.at(-0.09 * s, -0.09, 0.05 * s), 0.025, 0.025, '#f4f1e6', 4); g.rod(k.at(-0.12 * s, 0.03, 0.05 * s), k.at(-0.11 * s, -0.12, 0.05 * s), 0.025, 0.025, '#f4f1e6', 4); g.rod(k.at(0.03 * s, -0.12, 0.05 * s), k.at(-0.11 * s, -0.12, 0.05 * s), 0.025, 0.025, '#f4f1e6', 4); } }
}
const at2 = (f: Frame, x: number, z: number): P2 => { const p = f.at(x, 0, z); return [p[0], p[2]]; };

function* furniture(b: Brush) {
  for (const [x, z] of [[-270.6, -46.7], [-259.4, -41.9]]) shelter(b, x, z, 0.43);
  yield;
  // Bus stop flags.
  for (const [u, v, a] of [[-222.4, -41.2, 0.45], [-266.2, -46, 0.43], [-284.6, -53.4, 0.43]]) { const [x, z] = kerb(u, v, 0.45); plate(b, x, z, a + 1.57, 2.2, 0.36, 0.62, 'BUS', '#3f78ae', '#f4f1e6'); }
  bin(b, -228.6, -27, '#4d7663'); bin(b, -229.9, -27.6, '#5f6663'); bin(b, -264.4, -44, '#4d7663'); bin(b, -205.4, -32.8, '#4d7663');
  bench(b.chunks.at(-234.7, -49.4), -234.7, -49.4, 2.01, 2, '#a8835a', '#3b3e42'); b.segs.push([-235.6, -49.8, -233.8, -49]);
  // Dish-topped lamps along the fence outside the terraces.
  for (const [x, z] of [[-262.6, -58.2], [-271.6, -62.4], [-280.2, -65.8]]) {
    const m = b.chunks.at(x, z), y = ground(x, z);
    m.rod([x, y, z], [x, y + 0.7, z], 0.09, 0.08, '#465750', 8); m.rod([x, y + 0.7, z], [x, y + 3.7, z], 0.05, 0.045, '#465750', 7);
    m.blob([x, y + 3.75, z], [0.15, 0.13, 0.15], '#f5ecc8', 1, 0, 7); m.rod([x, y + 3.86, z], [x, y + 3.98, z], 0.42, 0.1, '#465750', 12); m.rod([x, y + 3.86, z], [x, y + 3.85, z], 0.42, 0.05, '#e9e4d2', 12);
    b.discs.push([x, z, 0.14]);
  }
  yield;
  // Clipped plants between the green fence and the footpath.
  for (const [ax, az, bx, bz] of [[-256.4, -54.9, -262.2, -57.9], [-263.4, -58.4, -271.2, -62], [-272.6, -62.4, -278.6, -64.8]]) hedge(b, ax, az, bx, bz, 0.5, ['#7da052', '#97b860', '#688a48']);
  { const x = -254.9, z = -53.8, m = b.chunks.at(x, z), y = ground(x, z); m.rod([x, y, z], [x, y + 1.05, z], 0.07, 0.07, '#e8c64a', 8); b.discs.push([x, z, 0.12]); }
  // The green cabinet on the corner of Eaton Street.
  { const f = new Frame(-209.4, ground(-209.4, -18), -18, 0, 1), m = b.chunks.at(-209.4, -18); m.box(f, -0.35, 0, -0.28, 0.6, 1.25, 0.28, '#33574a'); m.box(f, -0.4, 1.25, -0.32, 0.65, 1.31, 0.32, '#48705f'); b.discs.push([-209.4, -17.9, 0.5]); }
}
/** A bus shelter: dark posts, a thin roof, a slatted seat and a plain panel at one end. The road is on its far side from the park. */
function shelter(b: Brush, x: number, z: number, a: number) {
  const f = new Frame(x, ground(x, z), z, -Math.cos(a), -Math.sin(a)), m = b.chunks.at(x, z), C = '#38463f', L = 2.1; // facing the road
  for (const u of [-L, 0, L]) { m.rod(f.at(u, -0.1, -0.65), f.at(u, 2.35, -0.65), 0.04, 0.04, C, 6); if (u) m.rod(f.at(u, -0.1, 0.5), f.at(u, 2.42, 0.5), 0.04, 0.04, C, 6); }
  m.box(f, -L - 0.2, 2.36, -0.85, L + 0.2, 2.43, 0.8, '#c9d2ce'); m.box(f, -L - 0.2, 2.3, 0.74, L + 0.2, 2.45, 0.82, C);
  // A rail and a low glass back.
  m.rod(f.at(-L, 0.5, -0.65), f.at(L, 0.5, -0.65), 0.025, 0.025, C, 5); m.rod(f.at(-L, 1.9, -0.65), f.at(L, 1.9, -0.65), 0.025, 0.025, C, 5);
  m.box(f, -L - 0.09, 0.25, -0.6, -L + 0.03, 2.1, 0.45, '#40524a'); m.box(f, -L - 0.11, 0.38, -0.5, -L + 0.05, 1.98, 0.35, '#e3c98d'); m.box(f, 0.5, 1, -0.66, 1.2, 1.85, -0.6, '#eef0ea');
  bench(m, ...at2(f, 0.2, -0.3), Math.atan2(-Math.sin(a), -Math.cos(a)) + Math.PI / 2, 2.6, '#a8835a', C, false);
  const q = (u: number, v: number) => at2(f, u, v);
  b.segs.push([...q(-L, -0.65), ...q(L, -0.65)], [...q(-L, -0.65), ...q(-L, 0.5)]);
}

/** One pulled in beside the church: blue and white, with nobody's name on it. */
function bus(b: Brush) {
  const a = (27.1 * Math.PI) / 180, [x, z] = [-236.7, -45.6], m = b.chunks.at(x, z), u = Math.cos(a), v = Math.sin(a), L = 5.9, W = 1.24;
  const end = (s: number) => ground(x + u * s * L, z + v * s * L), y = (end(1) + end(-1)) / 2, pitch = (end(1) - end(-1)) / (2 * L);
  // A frame that leans with the hill.
  const f = { at: (p: number, h: number, q: number): V3 => [x + u * p - v * q, y + h + pitch * p, z + v * p + u * q] };
  const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, c: string, kind: number = M.PLAIN) => {
    const P = f.at;
    for (const q of [[P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)], [P(x1, y0, z0), P(x0, y0, z0), P(x0, y1, z0), P(x1, y1, z0)], [P(x1, y0, z1), P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z1)], [P(x0, y0, z0), P(x0, y0, z1), P(x0, y1, z1), P(x0, y1, z0)], [P(x0, y1, z1), P(x1, y1, z1), P(x1, y1, z0), P(x0, y1, z0)]]) m.poly(q, c, kind);
  };
  const SKY = '#8fbcd4', GLASS = '#4c5c6a';
  box(-L, 0.32, -W, L, 1.2, W, SKY); box(-L, 1.2, -W, L, 2.3, W, '#f0efe8'); box(-L, 2.3, -W, L, 2.85, W, '#f0efe8'); box(-L + 0.5, 2.85, -W + 0.2, L - 1.6, 3.05, W - 0.2, '#dcdfdd');
  for (let k = 0; k < 7; k++) { const p = -5.4 + k * 1.52; box(p, 1.25, -W - 0.015, p + 1.4, 2.25, W + 0.015, GLASS); }
  box(L - 0.02, 1.05, -W + 0.12, L + 0.02, 2.4, W - 0.12, GLASS); box(-L - 0.02, 1.4, -W + 0.25, -L + 0.02, 2.3, W - 0.25, GLASS); box(L - 0.01, 2.48, -0.8, L + 0.03, 2.75, 0.8, '#3a3f45');
  for (const p of [4.35, 1.1]) box(p, 0.42, -W - 0.025, p + 1.15, 2.28, -W + 0.02, '#5b6d7b'); // the doors, on the kerb side
  box(-L, 0.32, -W - 0.01, L, 0.44, W + 0.01, '#5c6f7c');
  for (const p of [-3.6, 3.1]) for (const s of [1, -1]) { m.rod(f.at(p, 0.48, s * (W - 0.2)), f.at(p, 0.48, s * (W + 0.03)), 0.48, 0.48, '#3a3b41', 12); m.rod(f.at(p, 0.48, s * (W + 0.03)), f.at(p, 0.48, s * (W + 0.045)), 0.26, 0.2, '#b9bcbd', 10); m.poly((s > 0 ? [0, 1, 2, 3, 4, 5, 6, 7] : [7, 6, 5, 4, 3, 2, 1, 0]).map((k) => f.at(p + Math.cos(k * 0.785) * 0.46, 0.48 + Math.sin(k * 0.785) * 0.46, s * (W + 0.035))), '#3a3b41'); }
  for (const s of [0.85, -0.85]) { m.blob(f.at(L + 0.02, 0.72, s), [0.06, 0.1, 0.16], '#f7efcf', 1, 0, 6); m.blob(f.at(-L - 0.02, 0.9, s), [0.05, 0.14, 0.08], '#b8453f', 1, 0, 6); }
  const q = (p: number, r: number): P2 => { const k = f.at(p, 0, r); return [k[0], k[2]]; };
  b.solids.push({ p: [q(-L, -W), q(L, -W), q(L, W), q(-L, W)], top: y + 3 });
}
