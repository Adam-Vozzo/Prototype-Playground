import { ground, lay, roadAt, strip } from '../land';
import { Frame, hex, mixHex, type V3 } from '../mesher';
import { bench, disc, kerb, postSign, streetSign } from '../props';
import type { Brush, P2, Part } from '../section';
import { M } from '../shaders';
import { bollard } from './bits';

/** The kerbs, traced from the 6 cm aerial. */
const roads: Part['roads'] = [
  { name: 'Darling Street', p: [
    // north kerb, east to west, stepping out round the corner of Ford Street
    [-298.8, -73], [-302.5, -71.9], [-309, -73.7], [-310.6, -76.8], [-317.3, -78.6], [-328.3, -80.9], [-336.5, -83], [-350, -86], [-356.3, -87.4], [-359, -88.8], [-359.8, -91],
    [-364.6, -92], [-364.4, -89.2], [-366.4, -87.6], [-370.8, -87.6], [-374.4, -88.9], [-376.4, -91.7], [-385.3, -93.4], [-396, -95.5], [-412.7, -99.1], [-416.4, -99.9], [-417.8, -99.3], [-419.6, -99.6], [-419.9, -100.6],
    // and round the zebra
    [-425.6, -101.8], [-426, -100.9], [-429.6, -101.7], [-431, -103.5], [-440, -105.6], [-450.5, -107.8], [-463, -110.8], [-469, -113.2], [-474, -116], [-478.4, -118.7], [-480.4, -120.6], [-482.7, -121.7], [-483.6, -123.4],
    [-488.6, -132.2], [-490.2, -129.4], [-493.1, -129.2], [-509.2, -140.5],
    // south kerb, back again
    [-507.3, -122.5], [-491.2, -110.9], [-485.6, -106.9], [-480.4, -103.2], [-477.2, -101.5], [-472, -100.8], [-468, -100.4], [-464.7, -99.8], [-462.4, -98],
    [-450, -97.7], [-443, -96.2], [-426, -92.8], [-424.6, -92.6], [-422.3, -91.9], [-421.3, -89.2], [-419.6, -87.2], [-412, -85.6], [-395.7, -82.2], [-376.8, -77.6], [-347, -71.2], [-335.2, -69], [-325, -66.7], [-318, -65.2], [-313.8, -64.5], [-313, -66.7], [-310, -67], [-308, -65], [-306.8, -61],
  ] },
  { name: 'Ford Street', p: [[-359.8, -91], [-357.6, -97], [-353, -106.6], [-341, -131.7], [-328, -158.8], [-335.5, -162], [-348, -133.6], [-355.7, -117.6], [-364.6, -99.4], [-365.6, -96], [-364.6, -92]] },
  { name: 'Mort Street', p: [[-483.6, -123.4], [-481.2, -126.4], [-477.2, -131.8], [-472.3, -141.6], [-466.4, -151.3], [-463.6, -157], [-452, -180], [-440, -204], [-450, -209], [-466, -177], [-474, -160.5], [-480.2, -147.5], [-486.2, -137], [-488.6, -132.2]] },
  { name: 'Trivetts Lane', p: [
    [-463.6, -157], [-464.6, -152.8], [-440.3, -140.2], [-434.5, -139.2], [-429.5, -142], [-424.5, -149.6], [-419.3, -161], [-410.5, -180], [-402.6, -177],
    [-413.8, -156.5], [-418.8, -147.8], [-426, -134.5], [-428.6, -131], [-433.4, -132.8], [-449.5, -139.8], [-456.6, -142.9], [-465, -149.9], [-466.4, -151.3],
  ] },
  { name: 'Beattie Street', p: [
    [-462.4, -98], [-461.1, -95.2], [-460.8, -90], [-461.3, -86], [-463, -83.6], [-467.4, -82.4], [-487.5, -77.5], [-500.7, -73.9], [-510.7, -71.5], [-510, -63.6], [-498.6, -66], [-487.5, -68.6], [-479.4, -70.6], [-477.6, -68.7],
    [-466.8, -70.7], [-463.3, -72.4], [-455.6, -75.6], [-452, -79.6], [-450.4, -84], [-449.8, -90], [-450, -97.7],
  ] },
  { name: 'Palmer Street', p: [[-466.8, -70.7], [-468, -65.6], [-474, -58.6], [-475.4, -51], [-473.8, -46], [-452, -38.6], [-430, -30.8], [-404, -20.4], [-401, -27], [-432, -23.6], [-456, -31.6], [-478, -38.6], [-483, -30], [-492, -34], [-486, -50], [-478.6, -64], [-477.6, -68.7]] },
  // The lane behind the shops from 250 to 270.
  { name: 'Booth Lane', p: [[-343, -34], [-349, -27.7], [-354, -29.5], [-375.4, -36.9], [-385.8, -40.6], [-393, -43.2], [-396.8, -38.9], [-404, -31.2], [-399.6, -27.6], [-395, -31.4], [-391.4, -34.3], [-388.6, -35.7], [-382.9, -34.3], [-377, -32], [-367.1, -29.6], [-359.3, -25.7], [-353.6, -22.9], [-346, -15]] },
];

const beds: Part['beds'] = [
  // The corner of Ford Street, inside its ring of rocks
  { c: 'green', p: [[-375.4, -91], [-374, -89.7], [-370.6, -88.4], [-367, -88.4], [-365.6, -89.6], [-366, -90.6], [-369, -90.3], [-373, -91.2]] },
  // Either side of the zebra, on the shops' side
  { c: 'green', p: [[-426.6, -101.5], [-429.2, -102.1], [-430, -103], [-426.8, -102.6]] },
  { c: 'green', p: [[-417.4, -99.8], [-419.2, -100], [-419.4, -101], [-417.6, -100.7]] },
  // Mort Street corner
  { c: 'green', p: [[-481.2, -121.6], [-482.7, -122.4], [-483, -123.6], [-481.6, -125.2], [-480.4, -124.4], [-480.4, -122.4]] },
];

const [WHITE, SILVER, GREY, COAL, NAVY, RED, BLUE, SAGE, MILK] = ['#f1efe8', '#c3c7c8', '#8b9196', '#4a4e55', '#46566e', '#b0424c', '#5f84a6', '#b2cd9f', '#b6b2a4'];
const cars: Part['cars'] = [
  // Darling Street, north side
  [-319.8, -77.9, 13, COAL, 'wagon'], [-325.8, -79.2, 13, SAGE, 'hatch'], [-386.8, -92.5, 11, NAVY, 'hatch'], [-399.4, -95, 12, MILK, 'hatch'],
  [-446.6, -105.7, 12, COAL, 'ute'], [-452.6, -107, 13, SILVER, 'wagon'], [-464.6, -110.1, 17, RED, 'hatch'],
  // south side
  [-325, -68, 192, GREY, 'wagon'], [-342.4, -71.5, 192, BLUE, 'hatch'], [-348.4, -72.7, 193, WHITE, 'wagon'], [-372, -77.8, 193, SILVER, 'wagon'], [-389.6, -82, 193, COAL, 'hatch'],
  // Ford, Mort, Beattie and Palmer Streets
  [-356.9, -113, -64, WHITE, 'wagon'], [-346.8, -122, 116, COAL, 'wagon'], [-481.8, -141.3, -62, MILK, 'wagon'], [-474.4, -140, 118, BLUE, 'hatch'], [-480.8, -78, -12, NAVY, 'hatch'], [-485.3, -48.4, -67, WHITE, 'wagon'],
];

const trees: Part['trees'] = [
  // Ford Street: one in the rock bed, one by the bank's brick side, one further down
  [-371.2, -88.6, 4, 'leafy', -371.2, -89.3], [-364.8, -96.2, 3.6, 'leafy', -366.3, -97.4], [-345.4, -121.6, 3.3, 'leafy', -344.4, -121.6],
  [-481.3, -124.2, 4.8, 'leafy', -481.4, -123.2], [-425.6, -136.4, 1.9, 'leafy', -425, -135.4],
  // Beattie and Palmer Streets
  [-488.6, -67.6, 6.4, 'fig', -490.2, -63.6], [-471.2, -59, 3, 'leafy', -470.4, -58.4], [-469.8, -65, 2.4, 'leafy', -468.6, -65],
  // yards
  [-414, -40.4, 5, 'leafy'], [-411, -33.4, 5.4, 'fig'], [-379.6, -33.4, 2.6, 'palm', -379.6, -30.4], [-371, -30, 2.2, 'magnolia', -371, -28.6], [-387, -32.4, 2.2, 'leafy', -387, -31.8],
  [-458, -174, 4.6, 'leafy', -455.6, -175.4], [-434.6, -141.6, 1, 'shrub'], [-430, -152.6, 1.4, 'shrub'], [-440.6, -145.6, 1.6, 'leafy'], [-341.8, -128, 1.9, 'leafy', -339.6, -127.6],
];

const poles: Part['poles'] = [[-319.6, -79.8, 1], [-339.4, -84.1], [-366.6, -90.4, 1], [-403.8, -97.8, 1], [-432.6, -104.4, 1], [-461.6, -111.1, 1], [-480, -120.7], [-485, -140.6], [-385.9, -78.9, 1], [-484.7, -105.4, 1], [-340.2, -131.8]];
const wires: Part['wires'] = [[[-300.6, -73.4], 0], [0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [3, 8], [6, 9], [2, 10], [6, [-503.7, -136.6]], [9, [-504.6, -120.1]]];

const concrete = (p: P2[], w = 2.7): [number, number, number, number, number, string][] => p.slice(1).map((q, i) => [...p[i], ...q, w, '#cfccc3']);

/** The carriageways, what's painted on them, and what stands along the kerb. */
export const STREET: Part = {
  roads, beds, trees, cars, poles, wires,
  // Shops stand straight on the footpath, so the lot lines along these streets carry no fence.
  open: [[[-305, -83], [-325, -87.5], [-349, -93], [-341, -110], [-330, -133], [-347, -137], [-360, -117], [-372, -101], [-388, -102], [-424, -110], [-457, -117.5], [-466, -121], [-452, -146], [-470, -153], [-486, -137], [-500, -140],
    [-512, -112], [-497, -103], [-500, -74], [-480, -58], [-474, -46], [-466, -62], [-461, -67], [-435.5, -72], [-424.2, -74.5], [-433.6, -32.5], [-430, -31.5], [-420.6, -72], [-409, -74], [-380, -69], [-340, -60.5], [-336, -44], [-346, -33], [-340, -30], [-300, -60]]],
  patches: [{ k: 'pave', p: [[-311, -59.9], [-314.4, -61], [-316, -57], [-341, -37], [-343.6, -33.4], [-334.9, -40.2]] }, { k: 'pave', p: [[-359.3, -90.1], [-355.6, -89], [-348, -106], [-350.6, -108.4]] }, { k: 'pave', p: [[-420.6, -77.6], [-409, -77], [-405, -66], [-407, -52], [-424, -48]] }],
  lamps: [[-336.2, -68], [-404.4, -83.2], [-447.6, -96.2]],
  slabs: [
    [[-311.4, -75.5], [-328.7, -79.4], [-350, -84.3], [-358, -86]], [[-378, -90.4], [-396, -94.1], [-416, -98.3]], [[-432, -102.3], [-450.5, -106.4], [-463, -109.4], [-469.4, -112], [-477.6, -116.8]],
    [[-318.6, -66.7], [-335.4, -70.4], [-347, -72.6], [-376.8, -79], [-395.7, -83.6], [-411, -86.8]], [[-481, -104.9], [-491, -112], [-498, -117]],
  ].flatMap((p) => concrete(p as P2[])),
  bikes: [[-412.6, -90.6, 0.21], [-433.6, -99, 0.21], [-466.4, -103.4, 0.24], [-482, -114.8, Math.PI + 0.6], [-482.6, -134.6, 2.05], [-479.6, -133, -1.1], [-484, -73.6, -0.22], [-472.6, -64.4, 2]],
  names: [['Darling St', -338, -76.6, 0.22], ['Darling St', -398, -90, 0.21], ['Darling St', -468, -106, 0.35], ['Ford St', -356, -106, -1.11], ['Mort St', -473, -152, -1.1], ['Beattie St', -484, -74, -0.22], ['Palmer St', -480, -57, -1.15], ['Trivetts La', -446, -141.6, 0.43]],
  *build(b) {
    yield* paint(b); yield;
    yield* crossings(b); yield;
    yield* furniture(b);
  },
};

const PAINT = '#f3f0e6', LIME = '#dfe253', AMBER = '#f0bd35', INK = '#2f3034';
const line = (b: Brush, p: P2[], w = 0.12, c = PAINT, lift = 0.036) => { for (let i = 0; i + 1 < p.length; i++) strip(b.chunks.at(...p[i]), ...p[i], ...p[i + 1], w, c, M.MARK, lift); };
const between = ([ax, az]: P2, [bx, bz]: P2, t: number): P2 => [ax + (bx - ax) * t, az + (bz - az) * t];
function dashes(b: Brush, p: P2, q: P2, on: number, off: number, w: number) {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
  for (let t = 0; t < l; t += on + off) line(b, [between(p, q, t / l), between(p, q, Math.min(1, (t + on) / l))], w);
}
const double = (b: Brush, p: P2[]) => { for (const s of [-0.14, 0.14]) line(b, p.map(([x, z], i): P2 => { const [u, v] = p[Math.max(0, i - 1)], [r, t] = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(r - u, t - v); return [x - ((t - v) / l) * s, z + ((r - u) / l) * s]; }), 0.1); };

/** The middle of Darling Street, from Booth Street to the crossing, and on past the hotel. */
const MIDDLE: P2[][] = [[[-317.2, -71.2], [-367, -82.6], [-370.5, -83.4], [-396.7, -89], [-418.2, -93.7]], [[-428.6, -96.2], [-446.7, -100.2], [-466.6, -104.6], [-480, -112.2]]];
/** The part of a line from `x0` to `x1`, a point every `step` metres. */
function along(p: P2[], x0: number, x1: number, step = 99): P2[] {
  const at = (x: number): P2 => { const i = Math.max(1, p.findIndex((q) => q[0] <= x)), [a, c] = [p[i - 1], p[i]]; return [x, a[1] + ((c[1] - a[1]) * (x - a[0])) / (c[0] - a[0])]; };
  const n = Math.max(1, Math.round(Math.abs(x1 - x0) / step)); return Array.from({ length: n + 1 }, (_, i) => at(x0 + ((x1 - x0) * i) / n));
}
/** A zigzag down the middle of a lane, `off` metres to the south of the centre line. */
const zigzag = (b: Brush, p: P2[], off: number) => line(b, p.map(([x, z], i): P2 => [x, z + off + (i % 2 ? 0.42 : -0.42)]), 0.12);

function* paint(b: Brush) {
  // Zigzags warn of the crossings, one to a lane and well clear of the line down the middle.
  zigzag(b, along(MIDDLE[0], -324, -352, 3.5), -1.75); zigzag(b, along(MIDDLE[0], -371, -399, 3.5), 1.75); zigzag(b, along(MIDDLE[1], -450, -471, 3.5), -1.75);
  line(b, [[-507.8, -71], [-503.7, -70.8], [-497.8, -72.7], [-494, -72.3], [-490.5, -74], [-487, -73.7]], 0.12);
  yield;
  const [east, west] = MIDDLE;
  double(b, along(east, -371, -418.2, 24)); double(b, along(west, -428.6, -446.7)); double(b, [[-454.6, -86], [-456.2, -83.6], [-458.9, -81.6], [-463.5, -79.4], [-466.4, -78.4]]);
  dashes(b, east[0], east[1], 2.9, 8.4, 0.12); dashes(b, west[2], west[3], 2.9, 6, 0.12); dashes(b, [-480.6, -126.8], [-466, -156], 2.8, 5, 0.12); dashes(b, [-360, -98.6], [-344, -132], 2.8, 5, 0.12);
  yield;
  // Give way: the broken lines across the mouths of the side streets, and one behind each parking lane.
  for (const [p, q] of [[[-359.8, -90.7], [-364.4, -91.6]], [[-483.9, -123.4], [-488.8, -131.6]], [[-477.6, -68.2], [-470, -69.6]]] as [P2, P2][]) dashes(b, p, q, 0.6, 0.6, 0.28);
  // Bays along the parked cars.
  const bays = (p: P2, q: P2, n: number, nx: number, nz: number) => { for (let i = 0; i <= n; i++) { const [x, z] = between(p, q, i / n); line(b, [[x, z], [x + nx, z + nz]], 0.1); } };
  bays([-345.5, -72.4], [-392.5, -83], 8, -0.44, -1.94); bays([-378, -90.9], [-413.9, -98], 6, 0.42, 1.9); bays([-432.2, -102.8], [-461.4, -109.4], 5, 0.44, 1.9);
  yield;
  // 40, by the crossings and on the bend.
  const forty = (x: number, z: number, a: number) => {
    const m = b.chunks.at(x, z), u = Math.cos(a), v = Math.sin(a), at = (r: number, f: number): P2 => [x + f * u - r * v, z + f * v + r * u], bar = (p: P2, q: P2) => strip(m, ...at(...p), ...at(...q), 0.19, PAINT, M.MARK, 0.05);
    bar([-0.35, -1], [-0.35, 1]); bar([-0.35, 1], [-1, -0.35]); bar([-1.05, -0.35], [-0.1, -0.35]); bar([0.25, -0.9], [0.25, 0.9]); bar([0.95, -0.9], [0.95, 0.9]); bar([0.17, 0.95], [1.03, 0.95]); bar([0.17, -0.95], [1.03, -0.95]);
  };
  forty(-483.8, -111.8, -2.5); forty(-310.6, -71.8, 0.2);
}

/** Zebra bars from `n` to `s`, with piano keys on the ramps before and after. `a` is the way the street runs. */
function zebra(b: Brush, n: P2, s: P2, a: number, bars: number) {
  const u = Math.cos(a), v = Math.sin(a), l = Math.hypot(s[0] - n[0], s[1] - n[1]), at = (t: number, o: number): P2 => { const [x, z] = between(n, s, t); return [x + u * o, z + v * o]; }, m = b.chunks.at(...n);
  for (let i = 0; i < bars; i++) { const t = (i + 0.5) / bars; strip(m, ...at(t, -1.65), ...at(t, 1.65), 0.56, PAINT, M.MARK, 0.034); }
  for (const w of [-1, 1]) {
    strip(m, ...at(0.01, w * 3.55), ...at(0.99, w * 3.55), 0.18, PAINT, M.MARK, 0.036);
    for (let n = Math.round(l / 0.84), k = 0; k < n; k++) strip(m, ...at((k + 0.5) / n, w * 3.46), ...at((k + 0.5) / n, w * (k % 2 ? 2.85 : 2.25)), 0.3, PAINT, M.MARK, 0.036);
  }
}
/** The yellow disc with a pair of legs. `a` is the way its face runs. */
function walk(b: Brush, x: number, z: number, a: number, h = 2.35, hump = false) {
  const m = b.chunks.at(x, z), y = postSign(m, x, z, h + 0.4, '#5d6263'), f = disc(m, x, z, a, y + h, 0.38, LIME, INK, 20);
  for (const s of [1, -1]) for (const e of [-0.14, 0.15]) m.rod(f.at(0.02, 0.18, 0.045 * s), f.at(e, -0.2, 0.045 * s), 0.05, 0.04, INK, 4);
  if (hump) { const g = disc(m, x, z, a, y + h - 0.82, 0.4, LIME, INK, 4); for (const s of [1, -1]) { m.rod(g.at(-0.2, -0.06, 0.045 * s), g.at(0.2, -0.06, 0.045 * s), 0.02, 0.02, INK, 4); m.blob(g.at(0, -0.02, 0.03 * s), [0.12, 0.08, 0.03], INK, 1, 0, 6); } }
  b.discs.push([x, z, 0.1]);
}
/** A black-on-yellow arrowhead low down on a bed. */
function chevron(b: Brush, x: number, z: number, a: number, way: 1 | -1) {
  const m = b.chunks.at(x, z), y = postSign(m, x, z, 1.05), f = new Frame(x, y + 0.55, z, Math.cos(a), Math.sin(a));
  m.box(f, -0.24, 0, 0.05, 0.24, 0.5, 0.075, AMBER);
  for (const [p, q] of [[0.42, 0.25], [0.08, 0.25]]) m.rod(f.at(-0.1 * way, p, 0.085), f.at(0.1 * way, q, 0.085), 0.04, 0.04, INK, 4);
}
function* crossings(b: Brush) {
  const A = 0.215, F = A + Math.PI / 2;
  zebra(b, [-421.8, -100.7], [-423.7, -92.3], A, 8); zebra(b, [-476.2, -68.6], [-468, -70.2], 1.98, 7);
  walk(b, -418.4, -100.4, F, 2.35, true); walk(b, -427.4, -102.1, F, 2.35, true); walk(b, -420.6, -88.4, F, 2.35); walk(b, -425.4, -91.8, F, 2.35); chevron(b, -429.4, -102.4, F + Math.PI, -1); chevron(b, -373.6, -90, F, 1);
  yield;
  // The mouth of Beattie Street: a red table with white bars between two concrete ramps, each cut to the kerbs.
  const m = b.chunks.at(-456, -96), E: P2 = [-450.1, -94.2], W: P2 = [-461.1, -96], l = Math.hypot(W[0] - E[0], W[1] - E[1]), n: P2 = [(W[1] - E[1]) / l, -(W[0] - E[0]) / l]; // n points south
  const at = (t: number, o: number): P2 => { const [x, z] = between(E, W, t); return [x + n[0] * o, z + n[1] * o]; };
  /** How far a line across the street runs before it meets a kerb, or as far as the crossing goes where the road opens out. */
  const reach = (o: number, way: 1 | -1) => { let t = 0.5; while (t > -0.02 && t < 1.05 && roadAt(...at(t + way * 0.014, o))) t += way * 0.006; return t; };
  const carpet = (o0: number, o1: number, c: string, lift: number) => { const k = 3; for (let i = 0; i < k; i++) { const p = o0 + ((o1 - o0) * i) / k, q = o0 + ((o1 - o0) * (i + 1)) / k; lay(m, [at(reach(p, -1), p), at(reach(p, 1), p), at(reach(q, 1), q), at(reach(q, -1), q)], c, M.RENDER, lift); } };
  carpet(-4.5, -2.35, '#d2cdc0', 0.026); carpet(-2.35, 2.35, '#bd675f', 0.03); carpet(2.35, 4.5, '#d2cdc0', 0.026);
  const bar = (t: number, o0: number, o1: number, w: number) => { const e = (w / 2 + 0.12) / l; if ([o0, o1].every((o) => t - e > reach(o, -1) && t + e < reach(o, 1))) strip(m, ...at(t, o0), ...at(t, o1), w, PAINT, M.MARK, 0.045); };
  for (let i = 0; i < 9; i++) bar((i + 0.5) / 9, -1.75, 1.75, 0.6);
  for (let i = 0; i < 13; i++) for (const s of [-1, 1]) bar((i + 0.5) / 13, s * 4.3, s * (i % 2 ? 3.55 : 2.95), 0.3);
  yield;
  walk(b, -449.2, -92, 0.17, 2.3); walk(b, -463.2, -95.9, 0.17, 2.3); walk(b, -449.4, -98.6 + 1.4, 0.17, 2.3);
  walk(b, -465.3, -70.5, 1.98 + 1.57, 2.3); walk(b, -478.9, -69.2, 1.98 + 1.57, 2.3);
}

/** A rectangular plate on a pole, lettered both sides. */
function plate(b: Brush, u: number, v: number, a: number, h: number, w: number, t: number, text: string, bg: string, fg: string) {
  const [x, z] = kerb(u, v, 0.35), m = b.chunks.at(x, z), y = postSign(m, x, z, h + t);
  m.box(new Frame(x, y + h, z, Math.cos(a), Math.sin(a)), -w / 2, 0, -0.055, w / 2, t, 0.055, bg);
  for (const s of [1, -1]) b.signs.add(new Frame(x, y + h, z, Math.cos(a) * s, Math.sin(a) * s), 0, 0.02, 0.075, w - 0.03, t - 0.04, text, bg, fg);
}
const at2 = (f: Frame, x: number, z: number): P2 => { const p = f.at(x, 0, z); return [p[0], p[2]]; };

function* furniture(b: Brush) {
  const street = (u: number, v: number, names: [string, number][]) => { const [p, q] = kerb(u, v, 0.45); streetSign(b.chunks.at(p, q), b.signs, p, q, names); };
  street(-358.4, -90.4, [['Ford St', -1.12], ['Darling St', 0.21]]); street(-481.6, -126.2, [['Mort St', -1.1], ['Darling St', 0.55]]); street(-464.4, -97.4, [['Beattie St', 2.75], ['Darling St', 0.4]]); street(-466.2, -73.6, [['Palmer St', 2], ['Beattie St', -0.22]]);
  yield;
  for (const [u, v] of [[-333, -83.2], [-383, -94], [-408, -99.2], [-437, -106], [-455, -110], [-352, -71.4], [-381, -77.6], [-401, -82.4]]) plate(b, u, v, 0.21 + 1.57, 1.95, 0.32, 0.42, '2P', '#f1efe6', '#3f7d58');
  // The bus stops outside 251 and above the bend.
  plate(b, -345.6, -86, 1.78, 2.1, 0.4, 0.7, 'BUS', '#3f78ae', '#f4f1e6'); plate(b, -331.6, -82.9, 1.78, 2.1, 0.32, 0.42, 'BUS ZONE', '#f1efe6', '#b8453f'); plate(b, -483, -103.6, 2.2, 2.1, 0.32, 0.42, 'BUS ZONE', '#f1efe6', '#b8453f');
  bench(b.chunks.at(-342.6, -85.1), -342.6, -85.1, 1.787, 2.6, '#a5673f', '#3b3e42'); b.segs.push([-343.8, -85.4, -341.4, -84.8]);
  yield;
  // Concrete tubs outside the sports shop.
  for (const [x, z] of [[-322, -80.9], [-326.4, -81.9]]) { const m = b.chunks.at(x, z), y = ground(x, z); m.rod([x, y, z], [x, y + 0.62, z], 0.56, 0.66, '#d3ccbd', 14, M.RENDER); m.poly(Array.from({ length: 14 }, (_, i): V3 => [x + Math.cos(-i * 0.4488) * 0.6, y + 0.6, z + Math.sin(-i * 0.4488) * 0.6]), '#8a7460', M.RENDER); b.leaves.clump([x, y + 0.72, z], [0.5, 0.2, 0.5], 16, 0.3, ['#7f9c5c', '#93ab62', '#c7a05c'].map(hex), b.rand, 0.2); b.discs.push([x, z, 0.62]); }
  yield;
  for (const [u, v, a] of [[-362, -73.4, 0.21], [-399.6, -82.6, 0.21], [-444, -107.2, 0.21], [-472.6, -115.9, 0.5]]) bin(b, u, v, a);
  // Old lamps with a glass dish on a green post.
  for (const [u, v] of [[-329.6, -67], [-352.6, -72], [-368.6, -75.4], [-391.6, -80.6], [-437.4, -106], [-466.6, -113]]) {
    const [x, z] = kerb(u, v, 0.45), m = b.chunks.at(x, z), y = ground(x, z);
    m.rod([x, y, z], [x, y + 0.7, z], 0.09, 0.08, '#7f9490', 8); m.rod([x, y + 0.7, z], [x, y + 3.3, z], 0.05, 0.045, '#7f9490', 6);
    m.rod([x, y + 3.3, z], [x, y + 3.62, z], 0.08, 0.46, '#dfe3dc', 12); m.rod([x, y + 3.62, z], [x, y + 3.7, z], 0.48, 0.42, '#8fa29d', 12); m.poly(Array.from({ length: 12 }, (_, i): V3 => [x + Math.cos(-i * 0.5236) * 0.42, y + 3.7, z + Math.sin(-i * 0.5236) * 0.42]), '#8fa29d', M.PLAIN);
    b.discs.push([x, z, 0.14]);
  }
  yield;
  // Rocks round the bed at Ford Street.
  for (const [i, [x, z]] of ([[-376, -91.3], [-375.3, -90.2], [-374.4, -89.4], [-373.2, -88.8], [-371.9, -88.3], [-370.5, -88], [-369, -87.9], [-367.5, -87.9], [-366.2, -88.1], [-365.2, -88.9], [-364.9, -90.1], [-365, -91.3]] as P2[]).entries()) b.chunks.at(x, z).blob([x, ground(x, z) + 0.16, z], [0.62, 0.26, 0.34], mixHex('#cdbfa4', '#a59a86', (i % 3) / 3), i, 0.35, 7, M.STONE);
  for (const [x, z] of [[-418.4, -101.6], [-429.6, -103.9]]) bollard(b, x, z, '#b9bcb8', 1, 0.07);
}
/** A pair of council bins in slatted surrounds: green for rubbish, bronze for recycling. */
export function bin(b: Brush, u: number, v: number, a: number, c = '#48695c') {
  const [x, z] = kerb(u, v, 0.55), f = new Frame(x, ground(x, z), z, Math.cos(a), Math.sin(a)), m = b.chunks.at(x, z);
  m.rod(f.at(0, 0, 0), f.at(0, 0.95, 0), 0.29, 0.29, c, 10); m.rod(f.at(0, 0.95, 0), f.at(0, 1.02, 0), 0.32, 0.3, mixHex(c, '#ffffff', 0.15), 10); m.rod(f.at(0, 1.18, 0), f.at(0, 1.24, 0), 0.3, 0.12, c, 10);
  for (const e of [-0.26, 0.26]) m.rod(f.at(e, 1, 0), f.at(e, 1.2, 0), 0.02, 0.02, c, 4);
  b.discs.push([...at2(f, 0, 0), 0.34]);
}
