import { ground, strip } from '../land';
import { Frame, mixHex, type V3 } from '../mesher';
import { bench, disc, hedge, kerb, postSign, streetSign, wheelieBin } from '../props';
import type { Brush, P2, Part } from '../section';
import { M } from '../shaders';

/** Darling Street's kerbs, traced from the 6 cm aerial: the north one from Rowntree Street west, then the south one back. The bumps are the beds built out into the road. */
const NORTH: P2[] = [
  [-740, -225.9], [-743.6, -225.9], [-750.4, -227.5], [-760.7, -232.5], [-775, -238.2], [-781, -240.6], [-781.7, -238.4], [-785.3, -239.6], [-786.4, -242], [-786, -245],
  [-792.7, -246.8], [-792.8, -243.8], [-793.5, -242.2], [-797.2, -243.3], [-799.8, -244.6], [-800.7, -248.2], [-821.6, -256.2], [-833, -260.7], [-838, -262.4], [-850, -264.3], [-866, -266.8],
  [-889.5, -270.6], [-902, -272.3], [-910.6, -273.6], [-911.9, -271.9], [-916.2, -272.5], [-916.4, -274.6], [-920.3, -275.2], [-920.5, -273.2], [-926, -274.2], [-928.8, -277], [-929.6, -281]];
const BEYOND: P2[] = [[-944.9, -283], [-945.6, -280.8], [-950, -279.9], [-958.6, -280.9], [-968.6, -282.4], [-985, -284.6], [-1000, -286.8], [-1018, -289.2]];
const SOUTH: P2[] = [
  [-1018, -275.4], [-1000, -272.9], [-988.6, -271.6], [-965.7, -268.9], [-948.9, -266.2], [-940, -264.9], [-928, -263.2], [-926.6, -265.2], [-921.8, -264.9], [-921.6, -262.4], [-918, -261.9],
  [-917.8, -264.4], [-911.4, -263.3], [-910, -260.9], [-908.9, -258.4], [-900.3, -257], [-898.6, -258.7], [-885, -256.6], [-865, -253.5], [-843.9, -250.3], [-833.6, -247.9], [-821.4, -243.2],
  [-800.7, -235.2], [-782.9, -228.2], [-771.8, -224], [-757.5, -218.2], [-754.3, -216.4], [-747.1, -213.9], [-743.6, -212.5], [-741.4, -209.3], [-740.9, -207.9]];

const roads: Part['roads'] = [
  { name: 'Darling Street', p: [[-711, -218.2], [-719.8, -220.1], [-722.7, -221.4], [-723.8, -223.7], [-723.5, -227.8], [-735.4, -229.3], [-736.6, -228], ...NORTH, ...BEYOND, ...SOUTH, [-730.7, -204.9], [-729.4, -207.3], [-727.7, -208.1], [-726.1, -208], [-711, -204.7]] },
  { name: 'Rowntree Street', p: [[-724.4, -223], [-723.5, -227.8], [-717.6, -252], [-712.5, -275], [-708.6, -291], [-712, -294], [-715.5, -284], [-721.9, -263], [-724.7, -254], [-729.4, -239], [-731, -235.5], [-735.4, -229.3], [-736.6, -227]] },
  { name: 'Montague Street', p: [[-740.9, -209], [-741.6, -205], [-743.2, -198], [-748.4, -170], [-752, -148], [-741.7, -148], [-740.8, -154], [-739.4, -161.3], [-737.6, -169.3], [-735, -182], [-732.1, -201], [-730.7, -204.9], [-729.8, -209]] },
  { name: 'North Street', p: [[-786.4, -241], [-785.7, -245], [-785, -249.3], [-781.8, -259.3], [-778.6, -270.7], [-775, -282.9], [-769, -305], [-775.4, -307], [-780.7, -285], [-785.7, -268.6], [-789.6, -257.9], [-792.5, -249.3], [-792.8, -243]] },
  { name: 'Jacques Street', p: [[-909.4, -260], [-908.9, -258.4], [-908.8, -253], [-910.6, -243], [-913, -226], [-914.6, -208], [-918, -180], [-908, -180], [-905.2, -202], [-904, -222], [-901.6, -242], [-900.3, -257], [-899, -260]] },
  { name: 'Little Arthur Street', p: [[-912.2, -226], [-925, -227.7], [-956, -232.4], [-991, -237.4], [-1015, -240.8], [-1015, -236.4], [-991, -233], [-956, -228], [-925, -223.2], [-912.2, -221.2]] },
  { name: 'Birchgrove Road', p: [[-944.9, -281], [-945, -283], [-947.6, -288.4], [-952.2, -296], [-959, -306.6], [-972, -327.2], [-981, -341.6], [-969.4, -342], [-961, -328.4], [-949.8, -310], [-942, -297.2], [-937.9, -290.4], [-935.2, -290.2], [-928.2, -283.6], [-929.6, -280]] },
  { name: 'King Street', p: [[-938, -290.6], [-935.2, -290.2], [-930, -294.2], [-918, -304.7], [-911.5, -310.2], [-893.5, -327.7], [-878, -339.9], [-866.4, -337.7], [-872, -333.4], [-890.7, -317.7], [-896, -310.1], [-906, -301.7], [-919.4, -290.2], [-928, -283.6], [-931, -281]] },
  // The way in beside the Town Hall.
  { name: 'Town Hall', p: [[-833.6, -249], [-828, -246.6], [-827.6, -245.4], [-833, -247.4]] },
];

const patches: Part['patches'] = [
  { k: 'gravel', p: [[-911.6, -273.4], [-912.4, -272.3], [-915.8, -272.8], [-916, -274.2]] }, { k: 'gravel', p: [[-920.8, -275], [-921, -273.6], [-925.6, -274.5], [-926.4, -276]] },
  { k: 'gravel', p: [[-927.2, -263.5], [-926.2, -264.8], [-922.2, -264.5], [-922, -262.9]] }, { k: 'gravel', p: [[-917.5, -262.5], [-917.4, -264], [-911.8, -263], [-911, -261.4]] },
  // Shops, and the footpath round the corners.
  { k: 'pave', p: [[-748, -229], [-735, -229], [-731, -237], [-735.5, -239.4], [-748, -235]] }, { k: 'pave', p: [[-929.6, -277], [-916, -274], [-904, -300], [-907, -302.6], [-930, -283]] },
  { k: 'pave', p: [[-945, -280], [-985, -285], [-985, -291], [-964, -289], [-956, -306], [-944, -286]] }, { k: 'pave', p: [[-907.8, -259], [-912, -258], [-915, -226], [-912, -226]] },
];
const beds: Part['beds'] = [
  { c: 'green', p: [[-782, -238.9], [-785, -239.9], [-786, -242], [-785.6, -243.4], [-781.9, -241.9]] },
  { c: 'green', p: [[-793.4, -243], [-797, -243.8], [-799.4, -244.9], [-800.1, -248], [-797, -247.2], [-793.3, -245.6]] },
];

const trees: Part['trees'] = [
  // Crepe myrtles in the beds either side of North Street, and one outside 397.
  [-783.6, -240.9, 3, 'leafy', -783.8, -241.2], [-797, -245.2, 3.9, 'leafy', -797, -245.4], [-878.3, -270.6, 3.2, 'leafy', -878.3, -270.9],
];

const [WHITE, SILVER, GREY, COAL, NAVY, RED, BLUE] = ['#f1efe8', '#c3c7c8', '#8b9196', '#4a4e55', '#46566e', '#a8483f', '#5f84a6'];
const cars: Part['cars'] = [
  // Darling Street, north kerb
  [-804.4, -248.5, 21, SILVER, 'hatch'], [-810, -250.7, 21, NAVY, 'hatch'], [-817.6, -253.5, 21, COAL, 'wagon'], [-851.8, -263.4, 9, WHITE, 'van'], [-866.4, -265.8, 9, SILVER, 'hatch'],
  [-884, -268.7, 9, WHITE, 'hatch'], [-890.2, -269.6, 9, COAL, 'wagon'], [-896.3, -270.4, 8, SILVER, 'wagon'], [-902.4, -271.2, 8, GREY, 'hatch'],
  [-958.6, -279.8, 188, WHITE, 'wagon'], [-968.6, -281.2, 188, SILVER, 'hatch'], [-977.1, -282.4, 188, RED, 'hatch'], [-990, -284.2, 188, COAL, 'wagon'],
  // and the south one
  [-771.4, -225.1, 201, COAL, 'wagon'], [-777.2, -227.3, 201, GREY, 'hatch'], [-806.2, -238.4, 201, SILVER, 'ute'], [-841.9, -251.1, 196, NAVY, 'wagon'], [-884.8, -257.8, 188, WHITE, 'wagon'], [-890.6, -258.7, 188, COAL, 'wagon'],
  [-953.4, -268.1, 188, COAL, 'wagon'], [-959.4, -269.1, 188, SILVER, 'hatch'], [-966, -270.1, 187, WHITE, 'wagon'], [-988.6, -272.9, 187, BLUE, 'hatch'],
  // waiting at the lights
  [-725.9, -230.2, 107, SILVER, 'hatch'], [-723.9, -236.4, 107, COAL, 'hatch'],
  // North Street
  [-788.4, -256.8, 110, WHITE, 'ute'], [-786.1, -263.6, 109, NAVY, 'hatch'], [-782.9, -273.9, 107, COAL, 'hatch'], [-781.2, -279.6, 107, NAVY, 'wagon'], [-778.9, -273.3, 107, WHITE, 'hatch'],
  // Birchgrove Road and King Street
  [-947.2, -290.2, 59, WHITE, 'hatch'], [-950.3, -295.3, 59, WHITE, 'wagon'], [-953.9, -301, 58, COAL, 'hatch'], [-957.2, -306.4, 58, SILVER, 'wagon'], [-942.9, -297.1, 239, RED, 'hatch'], [-946.4, -302.8, 239, GREY, 'wagon'], [-954, -315.2, 238, WHITE, 'hatch'],
  [-927.4, -294.8, -41, WHITE, 'ute'], [-917.2, -303.8, -41, SILVER, 'wagon'], [-911.2, -308.8, -41, COAL, 'hatch'], [-913.4, -296.9, 139, COAL, 'wagon'], [-907.8, -301.7, 139, WHITE, 'hatch'], [-901.6, -306.9, 139, WHITE, 'wagon'],
  // Jacques Street and Montague Street
  [-908.4, -248.6, 98, WHITE, 'wagon'], [-909.4, -242, 98, RED, 'hatch'], [-911.8, -229.4, 97, SILVER, 'hatch'], [-902.8, -240.4, -82, WHITE, 'hatch'], [-903.7, -233.6, -82, GREY, 'wagon'], [-905.4, -214, -84, COAL, 'hatch'],
  [-742.9, -194.4, 101, COAL, 'hatch'], [-744, -188.2, 101, WHITE, 'wagon'], [-736.6, -186.6, -79, NAVY, 'hatch'], [-737.8, -180.4, -79, SILVER, 'hatch'],
];

const poles: Part['poles'] = [
  [-748.8, -229.5, 1], [-775.6, -239.4], [-794, -248.2, 1], [-850, -265, 1], [-871.6, -268.4, 1], [-893, -271.8], [-922.6, -276.2, 1], [-946.5, -284.5, 1], [-911.2, -260.4], [-933.2, -263.2],
  [-863.4, -252.4], [-766, -220.6], [-806.2, -236.5], [-728.4, -250.2, 1], [-787.9, -264.6], [-960, -307.3, 1], [-904.6, -298.9, 1], [-912.8, -238.4, 1], [-745.6, -192, 1], [-976, -284.4], [-1003, -288], [-781.3, -286],
];
const wires: Part['wires'] = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 19], [19, 20], [6, 8], [6, 9], [11, 12], [10, 8], [0, 11], [0, [-722.2, -221.8]], [11, [-693.8, -200]], [18, [-729.8, -166.7]], [0, 13], [2, 14], [14, 21], [7, 15], [6, 16], [8, 17]];

/** The carriageways, what's painted on them, and what stands along the kerbs. */
export const STREET: Part = {
  roads, patches, beds, trees, cars, poles, wires,
  lamps: [[-828.6, -260.2], [-877, -254.6], [-955, -266.4]],
  // Concrete under the parked cars and the buses.
  slabs: [NORTH.slice(2, 6), NORTH.slice(15, 20), NORTH.slice(19, 24), BEYOND.slice(2), SOUTH.slice(0, 7), SOUTH.slice(16, 21), SOUTH.slice(20, 25)].flatMap((p) => beside(p, 1.5).slice(1).map((q, i, all): [number, number, number, number, number, string] => [...(i ? all[i - 1] : beside(p, 1.5)[0]), ...q, 2.8, '#cbc8bf'])),
  bikes: [[-769, -234.4, 0.38], [-812, -246.4, Math.PI + 0.36], [-843, -254.8, Math.PI + 0.2], [-847, -261, 0.16], [-908.4, -270.9, 0.15], [-927.6, -266.9, Math.PI + 0.15], [-933.6, -286.6, 0.8]],
  names: [['Darling St', -778, -232.4, 0.37], ['Darling St', -872, -261.6, 0.15], ['Darling St', -966, -276, 0.13], ['Rowntree St', -719, -252, -1.22], ['Montague St', -741, -184, -1.39], ['North St', -782.6, -264, -1.28],
    ['Jacques St', -907, -236, -1.45], ['Little Arthur St', -944, -228.4, 0.15], ['Birchgrove Rd', -956, -312, 1.01], ['King St', -911, -303, -0.71]],
  *build(b) {
    yield* paint(b); yield;
    yield* crossing(b); yield;
    yield* lights(b); yield;
    yield* furniture(b);
  },
};

/** The points of a line moved `o` metres to its left, the way it runs. */
function beside(p: P2[], o: number): P2[] {
  const n = p.slice(1).map(([x, z], i): P2 => { const u = x - p[i][0], v = z - p[i][1], l = Math.hypot(u, v); return [v / l, -u / l]; });
  return p.map(([x, z], i): P2 => { const a = n[Math.max(0, i - 1)], c = n[Math.min(n.length - 1, i)], k = o / (1 + a[0] * c[0] + a[1] * c[1]); return [x + (a[0] + c[0]) * k, z + (a[1] + c[1]) * k]; });
}

const PAINT = '#f3f0e6', CONCRETE = '#d3d2cc', INK = '#33343a', LIME = '#dfe253', IRON = '#40484a';
/** A painted line through some points. */
const line = (b: Brush, p: P2[], w = 0.13, c = PAINT, lift = 0.036) => p.slice(1).forEach((q, i) => strip(b.chunks.at(...p[i]), ...p[i], ...q, w, c, M.MARK, lift));
const twin = (b: Brush, p: P2[]) => { for (const o of [-0.13, 0.13]) line(b, beside(p, o), 0.11); };
function dashes(b: Brush, [ax, az]: P2, [bx, bz]: P2, on: number, off: number, w: number) {
  const l = Math.hypot(bx - ax, bz - az), at = (t: number): P2 => [ax + ((bx - ax) * t) / l, az + ((bz - az) * t) / l];
  for (let t = 0; t < l; t += on + off) line(b, [at(t), at(Math.min(l, t + on))], w);
}
/** Capitals in straight strokes, a unit wide and a unit high. */
const GLYPH: Record<string, number[][]> = {
  K: [[0, 0, 0, 1], [0, 0.42, 1, 1], [0.35, 0.62, 1, 0]], E: [[0, 0, 0, 1], [0, 0, 1, 0], [0, 0.5, 0.8, 0.5], [0, 1, 1, 1]], P: [[0, 0, 0, 1], [0, 1, 1, 1], [1, 1, 1, 0.45], [1, 0.45, 0, 0.45]],
  C: [[1, 0, 0, 0], [0, 0, 0, 1], [0, 1, 1, 1]], L: [[0, 1, 0, 0], [0, 0, 1, 0]], A: [[0, 0, 0.5, 1], [0.5, 1, 1, 0], [0.22, 0.4, 0.78, 0.4]], R: [[0, 0, 0, 1], [0, 1, 1, 1], [1, 1, 1, 0.5], [1, 0.5, 0, 0.5], [0.4, 0.5, 1, 0]],
};
/** A word on the road, read by whoever drives along `a`. */
function word(b: Brush, text: string, x: number, z: number, a: number, w: number, h: number) {
  const u = Math.cos(a), v = Math.sin(a), n = text.length, s = w / n, m = b.chunks.at(x, z);
  const at = (r: number, f: number): P2 => [x + f * u - r * v, z + f * v + r * u];
  [...text].forEach((k, i) => GLYPH[k].forEach(([p, q, r, t]) => { const o = -w / 2 + s * (i + 0.14), g = s * 0.72; strip(m, ...at(o + p * g, (q - 0.5) * h), ...at(o + r * g, (t - 0.5) * h), 0.17, PAINT, M.MARK, 0.04); }));
}

function* paint(b: Brush) {
  // The double line down the middle, broken at the side streets.
  for (const p of [[[-745.6, -220.4], [-760, -226], [-778, -233]], [[-795.4, -239.8], [-810, -245.5], [-824.3, -251.1]], [[-838.9, -256.4], [-860, -259.8], [-880, -262.8], [-897, -265.3]], [[-905.6, -266.7], [-912.4, -267.8]],
    [[-924, -269.7], [-931, -270.6]], [[-946.8, -272.8], [-966, -275.5], [-986, -278], [-1014, -281.8]]] as P2[][]) twin(b, p);
  yield;
  // The lights: two lines for each crossing, and a bar to stop at.
  for (const [ax, az, bx, bz] of [[-735, -229.2, -724.2, -226.1], [-739.2, -226, -723.5, -221.8], [-739.4, -225.9, -743.8, -212.8], [-742.9, -225.8, -746.8, -214.1], [-740.8, -207.8, -730, -207.5], [-741.7, -204.2, -731.9, -204]]) line(b, [[ax, az], [bx, bz]], 0.16);
  for (const [ax, az, bx, bz] of [[-728.6, -228.2, -724.4, -227], [-743.7, -226, -745.6, -220.4], [-742.2, -203, -736.8, -202.8]]) line(b, [[ax, az], [bx, bz]], 0.34);
  line(b, [[-728.6, -228.4], [-718.4, -256.6], [-711, -280]]); line(b, [[-736.8, -202.6], [-741.6, -176], [-744, -162]]);
  dashes(b, [-748.8, -218.3], [-766, -225.2], 2.6, 3.4, 0.12); dashes(b, [-748.6, -224.4], [-764, -230.4], 2.6, 3.4, 0.12);
  yield;
  // Keep clear, outside the Fire Station.
  line(b, [[-822.3, -256.2], [-826.4, -245.4]], 0.3); line(b, [[-836.6, -261.6], [-840.2, -249.6]], 0.3);
  const W = Math.PI + 0.34;
  word(b, 'KEEP', -827.4, -249.2, W, 4, 2.5); word(b, 'CLEAR', -833.6, -251.6, W, 4.6, 2.5); word(b, 'KEEP', -835.4, -257.8, W - Math.PI, 4, 2.5); word(b, 'CLEAR', -829, -255.4, W - Math.PI, 4.6, 2.5);
  yield;
  // Zigzags on the way to the zebra.
  zigzag(b, [-858, -257.6], [-896, -263.4]); zigzag(b, [-950, -275], [-1000, -282]);
  // Bays along the kerbs.
  for (const [p, from, to] of [[NORTH.slice(15, 17), 1, 20], [NORTH.slice(18, 23), 6, 60], [SOUTH.slice(16, 21), 6, 58], [SOUTH.slice(20, 25), 14, 62], [BEYOND.slice(3), 4, 44], [SOUTH.slice(1, 6), 4, 50]] as [P2[], number, number][]) {
    const inner = beside(p, 0.15), outer = beside(p, 2.35);
    let run = 0;
    for (let i = 0; i + 1 < p.length; i++) {
      const l = Math.hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]);
      for (let t = Math.ceil(run / 5.9) * 5.9; t < run + l; t += 5.9) { if (t < from || t > to) continue; const k = (t - run) / l, at = (q: P2[]): P2 => [q[i][0] + (q[i + 1][0] - q[i][0]) * k, q[i][1] + (q[i + 1][1] - q[i][1]) * k]; line(b, [at(inner), at(outer)], 0.1); }
      run += l;
    }
    yield;
  }
  // North Street comes out over red brick, with piano keys either side.
  const m = b.chunks.at(-789, -247.5);
  for (const t of [0.17, 0.5, 0.83]) strip(m, -791.9 + t, -246.4 - t * 3.6, -786.3 + t, -244.6 - t * 3.6, 1.3, '#b0705f', M.BRICK, 0.028);
  for (const [ax, az, bx, bz, s] of [[-792.5, -246, -786.7, -244.1, 1], [-791.3, -251.2, -785.2, -249.2, -1]]) {
    line(b, [[ax, az], [bx, bz]], 0.14);
    const l = Math.hypot(bx - ax, bz - az), u = (bx - ax) / l, v = (bz - az) / l;
    for (let t = 0.3, k = 0; t < l; t += 0.55, k++) { const h = (k % 2 ? 0.95 : 0.55) * s; line(b, [[ax + u * t, az + v * t], [ax + u * t - v * h, az + v * t + u * h]], 0.22); }
  }
  yield;
  // Give way: Birchgrove Road and King Street, Jacques Street, and the lane behind the shops.
  dashes(b, [-944.4, -282.2], [-930, -279.9], 0.6, 0.6, 0.3); dashes(b, [-944, -283], [-936.4, -289.4], 0.6, 0.6, 0.3); dashes(b, [-908.6, -259.2], [-900.4, -258], 0.6, 0.6, 0.28); dashes(b, [-912.6, -225.6], [-912.4, -221.6], 0.6, 0.6, 0.26);
  // A painted island round the corner of 413, and the lanes of the two side streets.
  line(b, [[-922.4, -290], [-928.6, -285.8], [-932, -282.6], [-932.2, -280], [-930.8, -278.2]], 0.14);
  twin(b, [[-941.4, -287.4], [-945.4, -294.6], [-953, -307]]); line(b, [[-925.6, -291.6], [-915, -300.8], [-900, -314]], 0.1);
  line(b, [[-904.6, -256.4], [-906, -245]], 0.13);
  // Yellow along the kerb at the bus stop west of the bakery.
  line(b, beside([[-950.6, -266.5], [-944.6, -265.6]], 0.25), 0.14, '#e8c64a');
}
function zigzag(b: Brush, [ax, az]: P2, [bx, bz]: P2) {
  const l = Math.hypot(bx - ax, bz - az), u = (bx - ax) / l, v = (bz - az) / l, p: P2[] = [];
  for (let t = 0, k = 0; t <= l; t += k % 2 ? 1.1 : 3.4, k++) { const w = k % 4 === 1 || k % 4 === 2 ? 0.55 : -0.55; p.push([ax + u * t - v * w, az + v * t + u * w]); }
  line(b, p, 0.12);
}

/** The yellow disc with a pair of legs. */
function walk(b: Brush, x: number, z: number, a: number, h: number) {
  const m = b.chunks.at(x, z), y = postSign(m, x, z, h + 0.35, '#8d9294'), f = disc(m, x, z, a, y + h, 0.42, LIME, '#2f3034', 20);
  for (const s of [1, -1]) for (const e of [-0.15, 0.15]) m.rod(f.at(0.02 * Math.sign(e), 0.2, 0.045 * s), f.at(e, -0.22, 0.045 * s), 0.05, 0.04, '#2f3034', 4);
}
/** A white arrowhead on a black plate, low down. */
function chevron(b: Brush, x: number, z: number, a: number, way: number) {
  const m = b.chunks.at(x, z), y = ground(x, z), f = new Frame(x, y + 0.62, z, Math.cos(a), Math.sin(a));
  m.box(f, -0.24, 0, 0.05, 0.24, 0.5, 0.075, '#33343a');
  for (const [p, q] of [[[-0.1, 0.42], [0.1, 0.25]], [[0.1, 0.25], [-0.1, 0.08]]] as [P2, P2][]) m.rod(f.at(p[0] * way, p[1], 0.085), f.at(q[0] * way, q[1], 0.085), 0.045, 0.045, PAINT, 4);
}
/** The zebra outside 411, on its own low hump between four clipped hedges. */
function* crossing(b: Brush) {
  const n: P2 = [-918.3, -274.7], s: P2 = [-919.8, -262.4], a = 0.13, u = Math.cos(a), v = Math.sin(a), l = Math.hypot(s[0] - n[0], s[1] - n[1]), at = (t: number, o: number): P2 => [n[0] + (s[0] - n[0]) * t + u * o, n[1] + (s[1] - n[1]) * t + v * o], m = b.chunks.at(...n);
  for (let i = 0; i < 13; i++) { const t = (i + 0.5) / 13; if (i !== 6) strip(m, ...at(t, -1.75), ...at(t, 1.75), 0.52, PAINT, M.MARK, 0.034); }
  for (const w of [-1, 1]) {
    line(b, [at(0.16, w * 4.1), at(0.84, w * 4.1)], 0.16);
    for (let t = 0.18, k = 0; t < 0.84; t += 0.5 / l, k++) if (Math.abs(t - 0.5) > 0.06) line(b, [at(t, w * 4.05), at(t, w * (k % 2 ? 3.4 : 2.8))], 0.2);
  }
  yield;
  // The islands in the middle, east and west of it.
  for (const w of [-1, 1]) {
    const q = [at(0.44, w * 2.3), at(0.56, w * 2.3), at(0.565, w * 4.6), at(0.52, w * 5.7), at(0.48, w * 5.7), at(0.435, w * 4.6)], r = w > 0 ? [...q].reverse() : q, hi = r.map(([x, z]): V3 => [x, ground(x, z) + 0.15, z]);
    m.poly(hi, CONCRETE, M.RENDER);
    r.forEach(([x, z], i) => { const k = (i + 1) % r.length, [p, g] = r[k]; m.poly([[x, ground(x, z), z], [p, ground(p, g), g], hi[k], hi[i]], mixHex(CONCRETE, '#8d8272', 0.2), M.RENDER); });
    const [x, z] = at(0.5, w * 4.9), face = a + Math.PI / 2 + (w > 0 ? Math.PI : 0);
    walk(b, x, z, face, 2.5); chevron(b, x, z, face, -1); b.discs.push([x, z, 0.3]);
  }
  yield;
  const tones = ['#7da052', '#97b860', '#688a48'];
  for (const [ax, az, bx, bz] of [[-912.6, -272.9, -915.6, -273.3], [-921.4, -274.2, -925.4, -275], [-926.2, -264.2, -922.6, -263.9], [-917, -263.3, -911.9, -262.4]]) {
    const L = Math.hypot(bx - ax, bz - az), px = -(bz - az) / L, pz = (bx - ax) / L;
    for (const o of [-0.26, 0.26]) hedge(b, ax + px * o, az + pz * o, bx + px * o, bz + pz * o, 0.74, tones);
    b.segs.push([ax, az, bx, bz]);
  }
  walk(b, -912, -261.7, a - Math.PI / 2, 2.4); chevron(b, -912, -261.7, a - Math.PI / 2, 1); walk(b, -925.9, -275.6, a + Math.PI / 2, 2.4); chevron(b, -925.9, -275.6, a + Math.PI / 2, 1);
}

/** Traffic lights: a post with a three-eyed head looking each way asked for. `ways` are the directions they look, as angles. */
function light(b: Brush, x: number, z: number, ways: number[], red: boolean) {
  const m = b.chunks.at(x, z), y = postSign(m, x, z, 3.5, '#8d9698');
  m.rod([x, y, z], [x, y + 0.5, z], 0.1, 0.09, '#8d9698', 7);
  ways.forEach((a, k) => {
    const c = Math.cos(a), s = Math.sin(a), f = new Frame(x + c * 0.16, y, z + s * 0.16, s, -c), go = red !== k > 0;
    m.box(f, -0.23, 2.42, -0.06, 0.23, 3.5, 0, INK); m.box(f, -0.15, 2.5, 0, 0.15, 3.42, 0.14, '#3d3f45');
    [go ? '#5b4040' : '#e0533f', '#5a4d38', go ? '#59c08a' : '#3d5247'].forEach((q, i) => { const h = 3.24 - i * 0.29; m.rod(f.at(0, h, 0.14), f.at(0, h, 0.17), 0.105, 0.1, q, 9); m.poly(Array.from({ length: 9 }, (_, j) => f.at(Math.cos(j * 0.698) * 0.1, h + Math.sin(j * 0.698) * 0.1, 0.171)), q); m.box(f, -0.12, h + 0.1, 0.14, 0.12, h + 0.12, 0.27, INK); });
  });
  m.box(new Frame(x, y, z, 1, 0), -0.07, 1, -0.1, 0.07, 1.25, 0.1, '#e8c64a');
  b.discs.push([x, z, 0.16]);
}
function* lights(b: Brush) {
  const E = -0.22, W = Math.PI + 0.38, N = -1.22, S = Math.PI / 2 + 0.16; // looking up each street, at whoever drives in from it
  for (const [x, z, ways, red] of [[-744.6, -227.2, [E, W], false], [-736.8, -230.4, [S, N], true], [-743, -209.6, [S, N], true], [-748, -212.8, [W, E], false]] as [number, number, number[], boolean][]) {
    const [u, v] = kerb(x, z, 0.4); light(b, u, v, ways, red); yield;
  }
  const tones = ['#7da052', '#97b860', '#688a48'];
  for (const [ax, az, bx, bz] of [[-748, -227.8, -743.8, -226.9], [-736.4, -231.2, -733.5, -235.1], [-722.6, -228.4, -723.4, -225.8]]) { const [p, q] = kerb(ax, az, 0.55), [r, s] = kerb(bx, bz, 0.55); hedge(b, p, q, r, s, 0.78, tones); b.segs.push([p, q, r, s]); }
}

/** A lamp on a slim dark post, its shade opening upwards like a flower. */
export function lily(b: Brush, x: number, z: number) {
  const m = b.chunks.at(x, z), y = ground(x, z);
  m.rod([x, y, z], [x, y + 0.7, z], 0.1, 0.085, IRON, 8); m.rod([x, y + 0.7, z], [x, y + 3.45, z], 0.05, 0.045, IRON, 6);
  m.rod([x, y + 3.45, z], [x, y + 3.85, z], 0.08, 0.42, '#efe6c8', 10); m.rod([x, y + 3.85, z], [x, y + 3.9, z], 0.44, 0.44, IRON, 10); m.rod([x, y + 3.9, z], [x, y + 3.98, z], 0.44, 0.08, mixHex(IRON, '#ffffff', 0.2), 10);
  b.discs.push([x, z, 0.14]);
}
/** A ribbed litter bin in its drum. */
export function bin(b: Brush, x: number, z: number, c: string) {
  const m = b.chunks.at(x, z), y = ground(x, z);
  m.rod([x, y, z], [x, y + 1.02, z], 0.32, 0.34, c, 12); m.rod([x, y + 1.02, z], [x, y + 1.1, z], 0.37, 0.3, mixHex(c, '#ffffff', 0.25), 12);
  b.discs.push([x, z, 0.4]);
}
/** A small plate on a post by the kerb, lettered both sides. */
function plate(b: Brush, u: number, v: number, a: number, h: number, w: number, t: number, text: string, bg: string, fg: string) {
  const [x, z] = kerb(u, v, 0.4), m = b.chunks.at(x, z), y = postSign(m, x, z, h + t);
  for (const s of [1, -1]) { const f = new Frame(x, y + h, z, s * Math.cos(a), s * Math.sin(a)); m.box(f, -w / 2, 0, 0.04, w / 2, t, 0.06, bg); b.signs.add(f, 0, 0.02, 0.07, w - 0.03, t - 0.04, text, bg, fg); }
}
function* furniture(b: Brush) {
  // Lamps outside the shops, the Post Office and the Court House.
  for (const [x, z] of [[-745.6, -229.6], [-768.8, -236.8], [-758.4, -216.4], [-787.6, -228.2], [-800.4, -233.4], [-813.4, -238.6], [-838.6, -247.4]]) lily(b, x, z);
  yield;
  const name = (u: number, v: number, names: [string, number][]) => { const [x, z] = kerb(u, v, 0.4); streetSign(b.chunks.at(x, z), b.signs, x, z, names); };
  name(-721.6, -224, [['Rowntree St', -1.2], ['Darling St', 0.3]]); name(-744, -210.8, [['Montague St', 1.7], ['Darling St', 3.5]]); name(-794.4, -250.4, [['North St', -1.24]]); name(-911.2, -258.8, [['Jacques St', 1.6]]); name(-946.8, -282.4, [['Birchgrove Rd', -2.1], ['Darling St', 3.28]]); name(-928.6, -285, [['King St', -0.71]]);
  yield;
  for (const [x, z, r] of [[-764.4, -234.6, 0.38], [-775, -238.8, 0.38], [-815, -254.6, 0.37], [-855.6, -265.8, 0.16], [-882.6, -270.2, 0.16], [-907, -273.6, 0.15], [-899.4, -272.5, 0.15], [-964, -268, 0.14], [-985, -285.4, 0.14], [-846.6, -250, 0.16]]) plate(b, x, z, r + 1.57, 1.95, 0.3, 0.42, '2P', '#f1efe6', '#3f7d58');
  for (const [x, z, r] of [[-762.4, -233.8, 0.38], [-944.4, -264.8, 0.15]]) plate(b, x, z, r + 1.57, 2.2, 0.36, 0.6, 'BUS', '#3f78ae', '#f4f1e6');
  yield;
  // Seats: `look` is where whoever sits there looks.
  for (const [x, z, look] of [[-772.6, -238.6, 1.95], [-947.6, -265.2, -1.42], [-818.4, -256.2, 1.94], [-896.8, -273, 1.72]]) { bench(b.chunks.at(x, z), x, z, look, 2, '#a8835a', '#3b3e42'); const u = Math.sin(look), v = -Math.cos(look); b.segs.push([x - u, z - v, x + u, z + v]); }
  bin(b, -894.4, -257.4, '#4d7663'); bin(b, -892.9, -257.2, '#8b8a80'); bin(b, -751.2, -229.4, '#4d7663'); bin(b, -930.4, -262.6, '#4d7663');
  for (const [x, z, c] of [[-749.9, -229, '#c0443d'], [-786.6, -249.6, '#c0443d'], [-786.4, -250.4, '#c0443d']] as [number, number, string][]) { const [p, q] = kerb(x, z, 0.45); wheelieBin(b.chunks.at(p, q), p, q, c, 0.4); }
}
