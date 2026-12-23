import { ground, strip } from '../land';
import { Frame, mixHex, type V3 } from '../mesher';
import { bench, disc, hedge, kerb, postSign, spill, streetSign, wheelieBin } from '../props';
import type { Brush, P2, Part } from '../section';
import { M } from '../shaders';
import { upward } from './tools';

/** The kerbs, traced from the 6 cm aerial. Darling Street drops 24 metres from here to the turning circle at the wharf. */
const roads: Part['roads'] = [
  { name: 'Darling Street', p: [
    // north kerb, west to east
    [603, -106.3], [613.6, -108.4], [629.7, -111.4], [650.7, -115.4], [668.6, -118.8], [688, -122.2], [697.8, -124], [703.7, -125.1],
    // across the mouth of Nicholson Street
    [717.8, -127.8], [727, -129.2], [745, -132.3], [764, -134.9], [769.4, -136.1],
    // and of Gallimore Avenue
    [788.6, -142], [798.8, -142.6], [804.5, -144], [814.4, -145.9], [819.6, -146.8], [837.3, -149.8], [858, -151.1], [869.6, -153.5], [870.4, -156], [882, -158.2], [892.9, -160.5],
    // the turning circle
    [898.6, -161.1], [902.9, -158.2], [906.4, -152.9], [908.2, -146.4], [909.2, -141.4], [907.6, -140.3], [902.1, -138], [900, -136.4], [896.4, -134.1], [892.7, -132.9], [892, -134.6], [891.1, -138.6], [891.1, -140.2],
    [893.7, -140.8], [894.9, -142.5], [894.9, -144.8], [893.7, -146.4], [889.2, -149.1], [885.5, -149.6], [883.3, -149.2], [881.2, -147.9], [873.7, -146.5], [871.4, -145.2],
    // south kerb, back up the hill
    [866.4, -144.6], [864.9, -145], [858.4, -143.8], [838.4, -139.8], [826.5, -137.9], [805, -133.9], [784.8, -130.4], [777.6, -129], [766.4, -126.9], [754.3, -124.8], [739.4, -122], [727, -119.6], [721.2, -118.7],
    [708.4, -115.8], [705.5, -115.6], [699.4, -114.4], [684, -111.9], [657.9, -106.8], [641.4, -103.7], [624, -100.6], [620.4, -101.6], [617.6, -101.9], [616, -100.8], [613, -99.6], [609.4, -99.6], [603, -98],
  ] },
  { name: 'Union Street', p: [[616.6, -102.5], [616, -100.8], [615.4, -98.4], [615.6, -95.4], [617.9, -85.4], [621.2, -71], [623.4, -61.8], [628, -40], [624.6, -40], [620.1, -65], [613.2, -94.8], [612.6, -98], [611.5, -99.6], [611.3, -101.5]] },
  { name: 'Nicholson Street', p: [[703.4, -123.6], [703.7, -125.1], [704.7, -126.4], [704.9, -127.2], [704.5, -129], [702.1, -132.9], [695, -144.4], [687.5, -156.6], [676, -175.6], [667, -191], [675, -194], [687, -172], [700, -151], [709.6, -136.5], [716.5, -128.9], [717.8, -127.8], [718, -126.4]] },
  { name: 'Johnston Street', p: [[706.6, -117.6], [708.4, -115.8], [709.4, -114.4], [710.3, -112], [710.8, -107], [712.5, -96], [714.9, -85], [719.5, -64], [722, -50], [732, -50], [730.6, -62], [726.8, -81.9], [723, -98.3], [720.4, -110.2], [719.2, -114.7], [718.9, -117], [719.4, -118.2], [721.2, -118.7], [722, -120.4]] },
  { name: 'Gallimore Avenue', p: [[769.2, -134.6], [769.4, -136.1], [771.8, -138], [773.3, -141.4], [773, -146.8], [774.4, -154.5], [774.8, -166], [774.9, -180], [773.2, -192], [772, -204], [788, -206], [789.6, -192], [789.2, -178.8], [785.8, -157], [784, -149.3], [783.8, -146.4], [784.7, -144.3], [786.7, -142.6], [788.6, -142], [789.2, -140.6]] },
  { name: 'James Lane', p: [[814.2, -144.6], [814.4, -145.9], [814.9, -154.2], [812.4, -165.2], [808.9, -172.4], [806.4, -178.4], [812, -176.7], [833.4, -182.8], [838.6, -176.4], [815.6, -170.2], [817.6, -165.2], [819.5, -156.4], [819.6, -146.8], [819.8, -145.4]] },
  { name: 'Weston Street', p: [[866.2, -146], [866.4, -144.6], [867.5, -142.3], [871.6, -122], [874, -110], [878.5, -90], [884.6, -62], [889, -62], [886, -76], [880.4, -97], [874.8, -122.8], [870.8, -142.6], [871.4, -145.2], [871.6, -146.4]] },
];

const patches: Part['patches'] = [
  // Paving where the lots run out under the street: round the turning circle, down the steps, along the water, and on to the brick terrace by the boathouse.
  { k: 'pave', p: [[893, -163.6], [903.6, -170], [905, -171.4], [913.4, -162], [917, -150], [922, -131], [930, -104], [918, -104], [905, -112], [893, -113.6], [888, -114], [891, -129], [885, -145.4], [883, -149.4], [890, -152]] },
  { k: 'pave', p: [[884.6, -219.6], [888.8, -220.2], [902.6, -189], [913.6, -161], [905, -168], [898.2, -187]] },
  // Beds between the kerb and the wall, and below the wall.
  { k: 'grass', p: [[900.4, -161.5], [903.8, -160.8], [910.2, -147.8], [908.3, -146.6], [906.6, -152.8], [903.2, -158]] },
  { k: 'grass', p: [[909, -141], [902, -137.6], [897, -133.6], [892.6, -132.4], [891, -138.6], [889, -138.6], [890.4, -129], [900, -129.6], [902.6, -133.4], [909.4, -139.6]] },
  { k: 'grass', p: [[906.8, -162.6], [909.6, -161.8], [911.6, -154.4], [910.6, -154]] },
  { k: 'grass', p: [[904, -112.6], [913, -114], [920.6, -100], [925, -88], [900, -88]] },
  // Thornton Park: the bitumen path along the bank, the round lookout, the ramp down, and the rose bed.
  { k: 'pave', p: [[870.8, -213.4], [873.4, -213.8], [881.4, -193.6], [885.2, -190], [885.4, -186.6], [889.6, -177], [891.4, -175.4], [896.8, -165.8], [904.4, -167.4], [904.4, -163.4], [893.2, -163], [886.8, -175.6], [881.2, -185.4], [878.6, -188.6], [879.4, -192.4]] },
  { k: 'gravel', p: Array.from({ length: 18 }, (_, i): P2 => [866 + Math.cos(i * 0.349) * 6.2, -181.8 + Math.sin(i * 0.349) * 6.2]) },
  { k: 'pave', p: [[876.4, -158.6], [879.4, -159.2], [872, -174.6], [866.8, -187.8], [865, -188], [869.6, -175]] },
  // Drives and yards.
  { k: 'pave', p: [[709, -139], [716.6, -129], [718, -128], [724.2, -129.4], [723.6, -132.4], [719, -131.4], [713.4, -139.4]] },
  { k: 'pave', p: [[741, -134], [750.6, -135.8], [749.4, -140], [741.6, -139]] },
  { k: 'pave', p: [[874.8, -124], [881, -122.6], [886.6, -98], [880.6, -97]] },
  { k: 'pave', p: [[740.6, -133.6], [742.6, -146], [739, -146], [736.8, -133.2]] },
  { k: 'pave', p: [[766, -144], [772, -145], [770.6, -170], [763, -170]] },
  { k: 'pave', p: [[674.4, -122], [690, -125], [691.6, -129], [685, -139], [677, -139]] },
  { k: 'pave', p: [[684, -108.4], [706.4, -112.4], [707.4, -106], [688, -103]] },
];

const trees: Part['trees'] = [
  // On the footpaths by Union Street, over the parked cars
  [624, -111.6, 3.2, 'leafy', 624.4, -112.6], [635.7, -113.3, 3.1, 'leafy', 635.8, -114.6], [644.8, -115.4, 1.6, 'leafy', 644.8, -116.2],
  [625.8, -101.2, 2.4, 'lime', 626.2, -99.4], [630.4, -102, 2.6, 'lime', 630.4, -100.3], [645.7, -103.8, 2.3, 'autumn', 645.8, -102.2],
  // behind the shops on the north side
  [621, -141, 5, 'leafy'], [632, -146, 5, 'gum'], [641, -139, 4, 'leafy'], [648, -146, 5, 'gum'], [660, -141, 5, 'leafy'], [652.6, -152, 5, 'fig'], [674, -150, 5.6, 'leafy'], [612, -148, 4.4, 'leafy'], [669, -160, 6, 'fig'],
  // Nicholson Street
  [711, -145.6, 4, 'plane', 711.6, -146], [713.4, -156, 3.6, 'leafy'], [696.4, -163.6, 3.4, 'leafy', 697.4, -164],
  // outside 45 and 43, and before the flats
  [731.6, -131.4, 2.2, 'leafy', 731.6, -131.6], [734.4, -132.4, 1.8, 'plum', 734.6, -132.9], [747.7, -133.8, 3.8, 'plane', 748, -134.3], [753.4, -142, 3.6, 'gum', 753, -140.6], [760, -141.4, 4.2, 'jac', 760.6, -140.8], [768.4, -140.4, 4.4, 'leafy', 768.8, -141.2], [764.6, -139.9, 1.6, 'shrub'], [756.4, -139.2, 1.5, 'shrub'],
  [747, -121.8, 1.5, 'plum', 747, -121], [760.4, -124.8, 1.9, 'lime', 760.4, -124], [775.7, -127, 1.7, 'leafy', 775.8, -126.2],
  // the gardens of 42 to 36
  [772.4, -123.4, 1.3, 'shrub'], [779.4, -125, 1.5, 'shrub'], [785, -123.6, 2.3, 'magnolia'], [788.6, -121.2, 1.7, 'leafy'], [792.6, -125.4, 3.9, 'leafy', 792.8, -124.4], [796, -121.6, 1.8, 'shrub'], [783.6, -119.8, 1.1, 'shrub'],
  [798.6, -131.6, 2.4, 'plum', 798.8, -131.2], [807, -133.4, 3, 'lime', 807.2, -132.6],
  // The big leaning one outside 28, and the frangipanis
  [815.7, -138.4, 6.4, 'jac', 816.6, -134.4], [822.6, -131.8, 2.6, 'gum'], [830, -137.2, 2.6, 'leafy', 830.4, -136.6], [838.8, -135, 2.4, 'magnolia', 838.8, -134.4], [853.2, -142.6, 3.6, 'leafy', 853.2, -141.4],
  // north side again: 35 to James Lane, the terraces, then over the wall of the park
  [792.4, -143, 3.4, 'leafy', 792.2, -143.9], [787.4, -149, 3.2, 'leafy'], [788.6, -155, 2.8, 'leafy'], [802.6, -144.4, 1.3, 'leafy', 802.8, -144.9], [807.9, -144.2, 3.2, 'plane', 808, -145.1],
  [824.3, -148.2, 3.1, 'lime', 824.4, -148.4], [832.9, -149, 3.2, 'leafy', 833, -149.9], [841, -150.8, 2, 'leafy', 841.2, -151.3],
  [852, -174, 6.6, 'fig'], [853.4, -159.4, 3.1, 'leafy'], [859.6, -157.8, 2.6, 'leafy'], [864.2, -156.4, 3.2, 'leafy', 864.4, -157.8], [868.8, -165.4, 7.4, 'fig'], [885.6, -166.4, 6.6, 'fig', 884.8, -167.6], [856.8, -165, 3, 'magnolia'], [877, -173.4, 2.5, 'magnolia'],
  [848.6, -186, 5, 'leafy'], [857, -192, 4.4, 'gum'], [862, -204, 4.4, 'leafy'], [871, -199.6, 4.6, 'leafy'], [866, -213, 4, 'leafy'],
  [878.4, -205.6, 2.8, 'palm'], [881.2, -200.8, 2.5, 'palm'], [890.9, -178.8, 2.8, 'palm'], [893.4, -181, 2.1, 'palm'],
  [796, -167, 3.4, 'leafy'], [803, -161.6, 2.6, 'leafy'], [812.4, -169.6, 1.8, 'leafy'], [837.6, -173.6, 2, 'shrub'], [787.6, -172, 3.4, 'gum'],
  // south of the boathouse, Weston Street and the backs
  [866.6, -125.4, 3.2, 'gum'], [861, -124, 2.4, 'leafy'], [883.4, -121, 3, 'leafy'], [885.4, -112, 3.6, 'gum'], [910.4, -133.4, 2.1, 'leafy'], [915, -112.6, 1.7, 'leafy'], [920.4, -97, 3.8, 'gum'],
  [640, -84, 3, 'leafy'], [655, -86, 4.4, 'gum'], [674, -84, 4, 'leafy'], [700, -84, 3.2, 'leafy'], [736, -101, 4, 'leafy'], [756, -98, 4, 'leafy'], [776, -104, 3.2, 'leafy'], [790, -98, 4, 'leafy'], [812, -108, 4, 'leafy'], [832, -112, 4, 'leafy'], [848, -118, 3.4, 'leafy'],
];

const [WHITE, SILVER, GREY, COAL, NAVY, RED, BLUE, SAND] = ['#f1efe8', '#c3c7c8', '#8b9196', '#4a4e55', '#46566e', '#a8483f', '#5f84a6', '#c9bda4'];
/** Which way the cars point: down the hill on the north side, up it on the south. */
const E = -10.4, W = 169.6;
const cars: Part['cars'] = [
  [619.2, -108.3, E, WHITE, 'hatch'], [629.7, -110.3, E, COAL, 'wagon'], [635.4, -111.3, E, GREY, 'wagon'], [641.9, -112.6, E, WHITE, 'wagon'], [650.7, -114.2, E, COAL, 'hatch'], [658, -115.6, E, WHITE, 'hatch'], [663.3, -116.6, E, COAL, 'hatch'],
  [635.2, -103.8, W, WHITE, 'hatch'], [641.2, -105, W, SILVER, 'wagon'], [647.4, -106, W, WHITE, 'wagon'], [657.8, -108, W, COAL, 'wagon'], [671.6, -110.6, W, WHITE, 'wagon'], [679.3, -112.1, W, GREY, 'hatch'],
  // below Johnston Street
  [727.6, -121, W, WHITE, 'van'], [733.8, -122.1, W, '#c07a45', 'hatch'], [739.4, -123.1, W, WHITE, 'ute'], [747, -124.6, W, COAL, 'ute'], [754.2, -126, W, GREY, 'hatch'], [759.9, -127, W, WHITE, 'wagon'], [766.4, -128.1, W, COAL, 'hatch'], [772.3, -129.2, W, COAL, 'hatch'], [777.6, -130.1, W, WHITE, 'hatch'], [784.8, -131.5, W, SILVER, 'hatch'],
  [729.4, -128.5, E, COAL, 'wagon'], [752.5, -132.5, E, BLUE, 'hatch'], [757.9, -133.5, E, WHITE, 'wagon'],
  [798.7, -141.5, E, BLUE, 'wagon'], [804.3, -142.8, E, COAL, 'hatch'], [800.7, -134.4, W, RED, 'hatch'], [795.2, -133.4, W, COAL, 'hatch'], [812, -136.4, W, COAL, 'wagon'],
  [837.3, -148.6, E, COAL, 'wagon'], [843.2, -148.9, E, SILVER, 'hatch'], [829.4, -139.7, W, GREY, 'wagon'], [837, -141, W, RED, 'hatch'], [848, -143.1, W, WHITE, 'hatch'], [857.8, -145, W, RED, 'wagon'],
  // Nicholson and Johnston Streets
  [706.6, -139, 57, RED, 'hatch'], [702, -146, 57, WHITE, 'van'], [697.6, -153, 57, WHITE, 'ute'], [693.4, -159.7, 57, GREY, 'hatch'], [698.8, -140, -123, WHITE, 'wagon'], [695.4, -145.8, -123, WHITE, 'hatch'], [691, -152.9, -123, COAL, 'hatch'],
  [711.9, -106.6, -101, WHITE, 'ute'], [713, -101, -101, COAL, 'hatch'], [714, -95.6, -101, WHITE, 'hatch'], [717.9, -110.6, 79, SILVER, 'hatch'], [721.6, -98.6, 79, WHITE, 'hatch'], [724.4, -85.6, 79, BLUE, 'wagon'],
  // Gallimore Avenue, James Lane, Weston Street
  [776, -157.4, -92, WHITE, 'hatch'], [776.4, -165, -91, COAL, 'hatch'], [784.6, -153.4, 80, WHITE, 'van'], [786.6, -164, 80, RED, 'hatch'], [813.8, -164, -105, WHITE, 'hatch'], [816, -154.2, -100, SAND, 'hatch'], [878.2, -116.6, 77, WHITE, 'hatch'], [880.6, -106.4, 77, NAVY, 'wagon'],
];

const poles: Part['poles'] = [
  [617.4, -98.6], [640.8, -102.7], [661, -106.4, 1], [684.6, -111], [719.8, -117.6], [752.1, -122.8], [782.1, -128.8, 1], [821.3, -136.4], [861.4, -142.8, 1], [866.4, -155.4], // the south side, then at the park wall
  [682.7, -122.3, 1], [695.8, -124.9, 1], [706.6, -145], [690, -171], [814, -147.2], [622, -113, 1], [713.6, -84],
];
const wires: Part['wires'] = [[[606.7, -107.7], 0], [0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [10, 3], [10, 11], [11, 4], [4, 12], [12, 13], [6, 14], [15, 1], [4, 16]];

/** The carriageways, and everything that stands on the footpath. */
export const STREET: Part = {
  roads, patches, trees, cars, poles, wires,
  bikes: [[685.4, -118.6, Math.PI - 0.18], [685, -115.6, -0.18], [722.3, -124.4, Math.PI - 0.18], [722.6, -122.2, -0.18], [791.8, -137.4, Math.PI - 0.18], [792.2, -135.4, -0.18], [851.8, -148.6, Math.PI - 0.18], [852.2, -146.4, -0.18]],
  // The footpath carries on across the mouth of James Lane.
  slabs: [[814.6, -146.8, 819.5, -147.7, 2, '#cfcac0']],
  beds: [{ c: 'green', p: [[616.9, -101.4], [620.2, -101.3], [621.4, -100.2], [619.8, -99], [617, -99.4]] }, { c: 'green', p: [[772.4, -141.6], [773, -146.6], [772, -146.8], [771, -143.4], [771.2, -141.4]] }],
  names: [['Darling St', 650, -110.6, -0.18], ['Darling St', 748, -128.6, -0.18], ['Darling St', 846, -146.6, -0.18], ['Union St', 617.6, -83, 1.34], ['Nicholson St', 690, -160, 1.02], ['Johnston St', 716.8, -94, 1.35], ['Gallimore Ave', 780, -166, 1.5], ['James Ln', 816.4, -161, 1.35], ['Weston St', 876, -106, 1.35]],
  *build(b) {
    yield* paint(b); yield;
    crossings(b); yield;
    yield* furniture(b); yield;
    buses(b);
  },
};

const PAINT = '#f3f0e6', LIME = '#dfe253';
/** The middle of the road at `x`, and `o` metres south of it. */
const mid = (x: number, o = 0): P2 => [x + 0.181 * o, -107.9 - (x - 637.5) * 0.1846 + 0.983 * o];
function line(b: Brush, p: P2[], w = 0.13, c = PAINT, lift = 0.036) {
  for (let i = 0; i + 1 < p.length; i++) strip(b.chunks.at(...p[i]), ...p[i], ...p[i + 1], w, c, M.MARK, lift);
}
function dashes(b: Brush, [ax, az]: P2, [bx, bz]: P2, on: number, off: number, w: number, c = PAINT) {
  const l = Math.hypot(bx - ax, bz - az), at = (t: number): P2 => [ax + ((bx - ax) * t) / l, az + ((bz - az) * t) / l];
  for (let t = 0; t < l; t += on + off) line(b, [at(t), at(Math.min(l, t + on))], w, c);
}
function* paint(b: Brush) {
  for (const x of [615.4, 624.6, 636, 648, 662, 672, 682, 709, 730, 743.6, 756.4, 768, 779, 791.6, 803, 814.6, 826.4, 838, 850, 861.6, 870]) line(b, [mid(x), mid(x + 2.9)]);
  // Zigzags before the crossing, on the side that drives towards it.
  for (const [off, x0, x1, step] of [[-2.7, 618, 666, 3.6], [1.9, 728, 776, 3.9]]) {
    const p: P2[] = [];
    for (let x = x0, k = 0; x <= x1; x += k % 2 ? step * 0.7 : step, k++) p.push(mid(x, off + (k % 2 ? 0.5 : -0.5)));
    line(b, p, 0.12);
  }
  yield;
  // Give-way lines across the side streets.
  dashes(b, [705.4, -125.6], [711, -126.8], 0.6, 0.6, 0.26); line(b, [[711, -126.7], [717.6, -127.9]], 0.26);
  dashes(b, [709, -115.9], [719.4, -117.9], 0.6, 0.6, 0.2); dashes(b, [771.4, -136.9], [787.6, -140.6], 0.6, 0.6, 0.26);
  // Parking bays marked off above the crossing.
  for (const [x, z] of [[651.4, -115.2], [660.6, -116.9]]) line(b, [[x, z], [x + 0.36, z + 2.1]], 0.1);
  for (let k = 0; k < 4; k++) line(b, [[665.4 + k * 0.9, -109.8 - k * 0.2], [666.6 + k * 0.9, -108.6 - k * 0.2]], 0.2);
  yield;
}
/** The zebra on its hump, and the brick-red table across the end of Nicholson Street. */
function crossings(b: Brush) {
  const n: P2 = [700.8, -124.4], s: P2 = [702.6, -115.2], m = b.chunks.at(...n), at = (t: number, o: number): P2 => [n[0] + (s[0] - n[0]) * t + o * 0.983, n[1] + (s[1] - n[1]) * t - o * 0.181];
  for (let i = 0; i < 8; i++) strip(m, ...at((i + 0.5) / 8, -1.7), ...at((i + 0.5) / 8, 1.7), 0.56, PAINT, M.MARK, 0.034);
  for (const w of [-1, 1]) { strip(m, ...at(0, w * 3), ...at(1, w * 3), 0.16, PAINT, M.MARK, 0.036); for (let t = 0.03, k = 0; t < 1; t += 0.052, k++) strip(m, ...at(t, w * 3), ...at(t, w * (k % 2 ? 2.5 : 2.1)), 0.2, PAINT, M.MARK, 0.036); }
  const T: P2[] = [[702.6, -132.4], [708.6, -136.6], [713.7, -131.2], [705.4, -128.2]], mix = (p: P2, q: P2, t: number): P2 => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  for (let k = 0; k < 5; k++) strip(m, ...mix(T[0], T[3], (k + 0.5) / 5), ...mix(T[1], T[2], (k + 0.5) / 5), 1.32, '#a98378', M.BRICK, 0.03);
  for (const [p, q, d] of [[T[0], T[1], [-0.55, -0.86]], [T[3], T[2], [0.4, 0.92]]] as [P2, P2, P2][]) {
    strip(m, ...p, ...q, 0.16, PAINT, M.MARK, 0.04);
    for (let t = 0.03, k = 0; t < 1; t += 0.07, k++) { const [x, z] = mix(p, q, t), l = k % 2 ? 0.5 : 0.95; strip(m, x, z, x + d[0] * l, z + d[1] * l, 0.2, PAINT, M.MARK, 0.04); }
  }
  // Yellow discs with a pair of legs.
  for (const [x, z] of [[697, -126.2], [706.2, -113.2], [699.2, -112.8]]) {
    const y = postSign(m, x, z, 2.7, '#8c9296'), a = -0.18 + Math.PI / 2, f = disc(m, x, z, a, y + 2.4, 0.38, LIME, '#2f3034', 20);
    for (const e of [1, -1]) for (const u of [-0.14, 0.15]) m.rod(f.at(0.02, 0.18, 0.045 * e), f.at(u, -0.2, 0.045 * e), 0.05, 0.04, '#2f3034', 4);
    b.discs.push([x, z, 0.1]);
  }
}

/** A rectangular plate on a pole, lettered both sides. `a` is the way its face runs. */
function plate(b: Brush, x: number, z: number, a: number, h: number, w: number, t: number, text: string, bg: string, fg: string) {
  const m = b.chunks.at(x, z), y = postSign(m, x, z, h + t), f = new Frame(x, y + h, z, Math.cos(a), Math.sin(a)), g = new Frame(x, y + h, z, -Math.cos(a), -Math.sin(a));
  m.box(f, -w / 2, 0, -0.055, w / 2, t, 0.055, bg);
  b.signs.add(f, 0, 0.02, 0.075, w - 0.03, t - 0.04, text, bg, fg); b.signs.add(g, 0, 0.02, 0.075, w - 0.03, t - 0.04, text, bg, fg);
  b.discs.push([x, z, 0.08]);
}
function* furniture(b: Brush) {
  const at = (u: number, v: number): P2 => kerb(u, v, 0.4), across = -0.18 + Math.PI / 2;
  for (const [u, v, names] of [[614.6, -97.4, [['Union St', 1.4], ['Darling St', -0.18]]], [718.7, -119, [['Johnston St', 1.36], ['Darling St', -0.18]]], [703, -127.6, [['Nicholson St', -2.1], ['Darling St', -0.18]]], [782.6, -127.6, [['Gallimore Ave', -0.18]]], [813.4, -147.4, [['James Ln', -1.7], ['Darling St', -0.18]]], [866, -143, [['Weston St', 1.36], ['Darling St', -0.18]]]] as [number, number, [string, number][]][]) {
    const [x, z] = at(u, v); streetSign(b.chunks.at(x, z), b.signs, x, z, names);
  }
  yield;
  for (const [u, v, t, bg, fg] of [[655, -118, '2P', '#f1efe6', '#3f7d58'], [668, -105.6, '2P', '#f1efe6', '#3f7d58'], [797, -143.8, 'P', '#f1efe6', '#3f6da0'], [826.4, -149.2, '2P', '#f1efe6', '#3f7d58'], [840, -138.2, '2P', '#f1efe6', '#3f7d58'], [757, -136, '2P', '#f1efe6', '#3f7d58']] as [number, number, string, string, string][]) plate(b, ...at(u, v), across, 1.95, 0.32, 0.44, t, bg, fg);
  for (const [u, v] of [[690.4, -109.8], [686.4, -124], [893.2, -148]]) plate(b, ...at(u, v), across, 2.2, 0.36, 0.62, 'BUS', '#3f78ae', '#f4f1e6');
  plate(b, ...at(725.4, -129.6), across, 1.9, 0.6, 0.5, 'NO THROUGH ROAD', '#f4f1e6', '#2f3034');
  { const [x, z] = at(813.4, -147.6), m = b.chunks.at(x, z), y = ground(x, z), f = new Frame(x, y + 2.05, z, Math.cos(-1.7), Math.sin(-1.7)); m.box(f, 0.06, 0, -0.02, 0.7, 0.36, 0.02, LIME); }
  yield;
  // Benches under the wall of the corner café, litter bins, and somewhere to telephone.
  for (const [x, z] of [[699.2, -111.9], [696.6, -111.4]]) { bench(b.chunks.at(x, z), x, z, -1.75, 2.1, '#b7814d', '#4a4a4c'); b.segs.push([x - 1, z - 0.2, x + 1, z + 0.2]); }
  for (const [u, v, c] of [[691, -123.6, '#55605c'], [692.2, -123.9, '#7c746c'], [688.6, -110.2, '#6d7a72'], [883.4, -147.6, '#4d7663']] as [number, number, string][]) {
    const [x, z] = at(u, v), m = b.chunks.at(x, z), y = ground(x, z);
    m.rod([x, y, z], [x, y + 1.02, z], 0.31, 0.33, c, 10); m.rod([x, y + 1.02, z], [x, y + 1.1, z], 0.36, 0.3, mixHex(c, '#ffffff', 0.25), 10); b.discs.push([x, z, 0.36]);
  }
  for (const [x, z, lid] of [[874.4, -145.4, '#5f8fc0'], [875.3, -145.5, '#5f8fc0'], [878, -146.3, '#4f5f54'], [764, -124.4, '#e8c64a'], [765, -124.6, '#b9534a'], [622.6, -112.6, '#e8c64a']] as [number, number, string][]) { const [u, v] = at(x, z); wheelieBin(b.chunks.at(u, v), u, v, lid, across, lid === '#5f8fc0' ? '#5f8fc0' : undefined); b.discs.push([u, v, 0.35]); }
  { const x = 622.4, z = -98.4, m = b.chunks.at(x, z), f = new Frame(x, ground(x, z), z, Math.cos(-0.18), Math.sin(-0.18)); m.box(f, -0.4, 0, -0.35, 0.4, 2.1, -0.28, '#8b9294'); for (const s of [-0.42, 0.36]) m.box(f, s, 0.7, -0.35, s + 0.06, 2.1, 0.35, '#8b9294'); m.box(f, -0.46, 2.1, -0.42, 0.46, 2.3, 0.42, '#c98a4e'); m.box(f, -0.18, 1, -0.28, 0.18, 1.55, -0.12, '#d98a4e'); b.discs.push([x, z, 0.5]); }
  yield;
  // The round bed on the corner of Union Street, the green arrow of planting on Gallimore Avenue, and the greenery the walls hold back.
  for (const [ax, az, bx, bz, h] of [[617.4, -100.8, 620.6, -100.4, 0.75], [617.6, -99.9, 620, -99.6, 0.75], [771.8, -142, 772.4, -146.4, 0.5]]) hedge(b, ax, az, bx, bz, h);
  for (const [ax, az, bx, bz, h] of [[752.6, -137.6, 758.6, -138.8, 0.8], [759.4, -139.2, 766.6, -140.6, 0.7], [719, -128.9, 723, -129.6, 0.6]]) hedge(b, ax, az, bx, bz, h, ['#6f9152', '#86a85c', '#5d7f4b']);
  yield;
  for (const [x, z, y] of [[784, -126.2, 0.9], [787.6, -126.9, 1], [791, -127.6, 1], [795, -128.4, 0.9], [776.6, -124.4, 0.7]]) spill(b, x, z, y, [1.3, 0.8, 0.7], ['#6f9152', '#86a85c', '#a3bd6a'], 26);
  spill(b, 797, -128.6, 2, [0.7, 1, 0.6], ['#d3527e', '#e0709a', '#7f9c5c'], 24, 0.32);
}

/** Two of the blue and white buses that turn round at the wharf, waiting along the park wall. */
function buses(b: Brush) {
  for (const [x, z, deg] of [[876.3, -155.5, -10.6], [889, -158, -11]]) {
    const a = (deg * Math.PI) / 180, m = b.chunks.at(x, z), L = 6.05, W = 1.25, y = ground(x, z) + 0.05, slope = (ground(x + Math.cos(a) * 4, z + Math.sin(a) * 4) - ground(x - Math.cos(a) * 4, z - Math.sin(a) * 4)) / 8;
    const P = (l: number, h: number, s: number): V3 => [x + Math.cos(a) * l - Math.sin(a) * s, y + h + l * slope, z + Math.sin(a) * l + Math.cos(a) * s];
    const skin = (l0: number, l1: number, h0: number, h1: number, c: string, o = 0, kind: number = M.PLAIN) => {
      m.poly([P(l0, h0, W + o), P(l1, h0, W + o), P(l1, h1, W + o), P(l0, h1, W + o)], c, kind, [0, 0, 1, 0, 1, 1, 0, 1]);
      m.poly([P(l1, h0, -W - o), P(l0, h0, -W - o), P(l0, h1, -W - o), P(l1, h1, -W - o)], c, kind, [0, 0, 1, 0, 1, 1, 0, 1]);
    };
    skin(-L, L, 0.95, 2.85, '#f0efe9'); skin(-L, L, 0.32, 0.95, '#3f78b4'); skin(-L, -L + 1.6, 0.95, 2.85, '#3f86c8', 0.005);
    for (const [e, c] of [[-1, '#3f86c8'], [1, '#e9ebea']] as [number, string][]) {
      const q: V3[] = [P(e * L, 0.32, e * W), P(e * L, 0.32, -e * W), P(e * L, 2.85, -e * W), P(e * L, 2.85, e * W)]; m.poly(q, c);
      m.poly([P(e * (L + 0.02), 1.25, e * 1.1), P(e * (L + 0.02), 1.25, -e * 1.1), P(e * (L + 0.02), 2.3, -e * 1.1), P(e * (L + 0.02), 2.3, e * 1.1)], '#5d6a78', M.GLASS, [0, 0, 1, 0, 1, 1, 0, 1]);
      m.poly([P(e * (L + 0.02), 2.42, e * 0.8), P(e * (L + 0.02), 2.42, -e * 0.8), P(e * (L + 0.02), 2.72, -e * 0.8), P(e * (L + 0.02), 2.72, e * 0.8)], '#33363c');
      for (const s of [-0.95, 0.95]) m.poly([P(e * (L + 0.03), 0.7, s + e * 0.14), P(e * (L + 0.03), 0.7, s - e * 0.14), P(e * (L + 0.03), 1.05, s - e * 0.14), P(e * (L + 0.03), 1.05, s + e * 0.14)], e > 0 ? '#fff3c9' : '#c8493d');
      const n = new Frame(...P(e * (L + 0.02), 0, 0), Math.cos(a + (e * -Math.PI) / 2), Math.sin(a + (e * -Math.PI) / 2)); b.signs.add(n, 0, 2.44, 0.02, 0.9, 0.24, '442', '#33363c', '#f0bd35');
    }
    m.poly([P(-L, 2.85, W), P(L, 2.85, W), P(L, 2.85, -W), P(-L, 2.85, -W)], '#f4f2ec');
    for (const [l0, l1, h] of [[-4.6, -1.2, 0.3], [1.4, 3.6, 0.22]]) { skin(l0, l1, 2.85, 2.85 + h, '#e4e4de', -0.35); m.poly([P(l0, 2.85 + h, W - 0.35), P(l1, 2.85 + h, W - 0.35), P(l1, 2.85 + h, 0.35 - W), P(l0, 2.85 + h, 0.35 - W)], '#ecebe5'); m.poly([P(l0, 2.85, W - 0.35), P(l0, 2.85 + h, W - 0.35), P(l0, 2.85 + h, 0.35 - W), P(l0, 2.85, 0.35 - W)], '#dcdcd6'); }
    for (let k = 0; k < 6; k++) skin(-4.3 + k * 1.72, -2.72 + k * 1.72, 1.32, 2.42, '#5d6a78', 0.012, M.GLASS);
    skin(-4.4, 5.9, 1.24, 2.5, '#3c4149', 0.006);
    for (const l of [-3.1, 3.5]) for (const s of [-1, 1]) { m.rod(P(l, 0.45, s * (W - 0.25)), P(l, 0.45, s * (W + 0.03)), 0.47, 0.47, '#38383c', 12); const hub = Array.from({ length: 8 }, (_, i): V3 => P(l + Math.cos(i * 0.785) * 0.24, 0.45 + Math.sin(i * 0.785) * 0.24, s * (W + 0.04))), tyre = Array.from({ length: 12 }, (_, i): V3 => P(l + Math.cos(i * 0.5236) * 0.47, 0.45 + Math.sin(i * 0.5236) * 0.47, s * (W + 0.03))); m.poly(s > 0 ? tyre : tyre.reverse(), '#38383c'); m.poly(s > 0 ? hub : hub.reverse(), '#c9c6be'); }
    const q = upward(([[-L, -W], [L, -W], [L, W], [-L, W]] as P2[]).map(([l, s]): P2 => { const p = P(l, 0, s); return [p[0], p[2]]; }));
    b.solids.push({ p: q, top: y + 2.9 });
  }
}
