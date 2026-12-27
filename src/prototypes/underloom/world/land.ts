/**
 * The land the loom stands in, in world metres: x east, y up, z south. A gorge 570 m wide with a lake in it: cliff to the north, brick works on the east bank,
 * the wooded linen on the west slope, and to the south the Downs, which are earlier cloths, rolled up. Data and one function; world/vistas/ground.ts draws it.
 */
type P2 = [number, number];
type P3 = [number, number, number];
/** Height of the lake. */
export const LAKE = -137;
const S = (a: number, b: number, t: number) => {
  const k = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
/** Along a list of [place, height]. */
const along = (line: P2[], t: number) => {
  let i = 1;
  while (i < line.length - 1 && t > line[i][0]) i++;
  const [a, ya] = line[i - 1],
    [b, yb] = line[i];
  return ya + (yb - ya) * Math.min(1, Math.max(0, (t - a) / (b - a)));
};
/** A smooth hum of hills, -1..1. */
export const swell = (x: number, z: number, m: number, n = 0) => (Math.sin(x / m + n) * Math.cos((z / m) * 0.83 + n * 1.7) + Math.sin((x * 0.6 + z) / (m * 1.7) + n * 2.3) * 0.7 + Math.sin((x - z * 0.7) / (m * 0.53) + n) * 0.35) / 2.05;

/** The valley from side to side, between the cliff and the Roll. */
const across: P2[] = [
  [-4200, 120], [-1800, 100], [-800, 84], [-480, 70], [-345, 54], [-300, 10], [-256, -38], [-212, -80], [-176, -95], [-150, -118], [-116, -136], [-100, -144], [-60, -158],
  [40, -160], [80, -152], [94, -132], [190, -104], [230, -74], [272, -44], [312, -4], [350, 40], [470, 58], [800, 76], [1800, 98], [4200, 120],
];
/** Top of the north cliff at each x: highest behind the racks, down to the banks' own height at its two shoulders. */
const top: P2[] = [[-4200, 128], [-900, 92], [-620, 88], [-420, 118], [-280, 146], [-60, 152], [150, 150], [330, 138], [470, 108], [700, 88], [4200, 128]];
export const rim = (x: number) => along(top, x);
/** How far north the cliff's edge lies at each x, and its foot. */
export const edge = (x: number) => -214 - 10 * swell(x, 0, 46, 2) - 60 * S(260, 700, Math.abs(x - 20));
export const foot = (x: number) => -203 - 3 * swell(x, 0, 21, 5) - 30 * S(280, 700, Math.abs(x - 20));
/** The plain the Downs lie on, from the lake's outflow to the horizon. */
const plain: P2[] = [[200, -139], [290, -131], [430, -125], [600, -114], [1000, -84], [1700, -40], [2800, 4], [4200, 30]];
/** The middle of the river, where it leaves between them. */
export const river = (z: number) => 6 + 46 * Math.sin(z / 150) * S(220, 420, z) + 90 * Math.sin(z / 410) * S(400, 900, z);

/** Height of the bare ground, or of the lake's bed. Works, walls and folded cloth stand on it. */
export function ground(x: number, z: number): number {
  if (z < edge(x)) return rim(x) + (edge(x) - z) * 0.018 + swell(x, z, 210, 4) * 9 * S(0, 260, edge(x) - z);
  // The banks bend in a little towards the cliff's foot.
  let y = along(across, x) + (Math.abs(x) > 300 ? swell(x, z, 130) * 14 * S(300, 520, Math.abs(x)) : swell(x, z, 24, 1) * 1.6) + S(-150, -210, z) * 12;
  if (z > 170) {
    const low = along(plain, z) + swell(x, z, 90 + z * 0.12, 3) * (3 + z * 0.006),
      bed = LAKE - 5 + S(16, 60 + z * 0.03, Math.abs(x - river(z))) * (low - LAKE + 5);
    y += (bed - y) * S(170, 330, z);
  }
  return y;
}

/** One of the Downs: a long even roll of ground, half sunk, from a to b (x, z), `r` half its width, `h` its height over the plain. */
export interface Down {
  a: P2;
  b: P2;
  r: number;
  h: number;
  /** Row, from the nearest. */
  row: number;
}
export const downs: Down[] = (() => {
  const rows: [z: number, r: number, h: number][] = [[322, 60, 60], [462, 66, 62], [622, 74, 64], [812, 86, 68], [1046, 104, 72], [1340, 130, 78], [1720, 165, 86], [2220, 215, 96], [2880, 280, 108], [3700, 360, 120]];
  let seed = 11;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
    out: Down[] = [];
  rows.forEach(([z, r, h], row) => {
    const reach = 520 + z * 1.05,
      gap = 34 + z * 0.045;
    // Outwards from the river on both sides, so that it always finds a way through.
    for (const s of [-1, 1]) {
      let x = river(z) + s * (gap + 18 + rand() * r * 0.5);
      while (Math.abs(x) < reach) {
        const len = r * (4.2 + rand() * 3.4),
          tilt = (rand() - 0.5) * r * 0.55,
          off = (rand() - 0.5) * r * 0.24;
        out.push({ a: [x, z + off - tilt], b: [x + s * len, z + off + tilt], r: r * (0.92 + rand() * 0.14), h: h * (0.9 + rand() * 0.16), row });
        x += s * (len + r * (0.35 + rand() * 0.8));
      }
    }
  });
  return out;
})();

/** West of the wooded slope, behind the fields: rolls that lie the other way, north and south, higher the further off (and some to the north), so that whoever stands on the Crown sees hills there and not the end of the land. */
export const west: Down[] = (
  [
    [-1040, -150, -960, 130, 58, 58, 2], [-860, -760, -980, -330, 74, 80, 2],
    [-1240, -520, -1420, 60, 96, 112, 4], [-1500, -1180, -1250, -700, 104, 128, 4],
    [-1760, -420, -1980, 130, 140, 176, 6], [-2160, -1900, -1880, -760, 170, 196, 6],
    [-2700, -1080, -3060, 20, 230, 262, 8], [-3000, -3000, -2900, -1500, 280, 300, 8],
    [-640, -1010, -200, -930, 86, 96, 4], [-980, -1700, -120, -1840, 150, 170, 6], [60, -1420, 780, -1300, 120, 130, 5], [-1900, -3000, -420, -2760, 260, 250, 8],
    [-60, -2500, 1300, -2700, 230, 220, 8],
  ] as const
).map(([x0, z0, x1, z1, r, h, row]) => ({ a: [x0, z0], b: [x1, z1], r, h, row }));

/** Brick: solid masses of the works on the east bank, one above another. `front`: what their walls have in them; `red`: how many have a fire behind. */
export interface Mass {
  name: string;
  lo: P3;
  hi: P3;
  /** What lies on top. */
  top: 'yard' | 'lint' | 'grass';
  front: 'arches' | 'windows' | 'plain';
  red?: number;
}
export const works: Mass[] = [
  { name: 'the quay', lo: [88, -152, -44], hi: [126, -129, 134], top: 'yard', front: 'arches', red: 0.35 },
  { name: 'the vat terrace', lo: [122, -140, -44], hi: [200, -100, 122], top: 'yard', front: 'windows', red: 0.55 },
  { name: 'the great front', lo: [102.4, -131, 44.4], hi: [190, -58.4, 131.6], top: 'lint', front: 'windows', red: 0.12 },
  { name: 'the north wing', lo: [176, -104, -40], hi: [234, -34.4, 56], top: 'lint', front: 'windows' },
  { name: 'the blind hall', lo: [222.4, -104, -38], hi: [272, -24.4, 13], top: 'lint', front: 'windows' },
  { name: 'the mill', lo: [190.4, -104, 56], hi: [262, -51, 104], top: 'lint', front: 'windows' },
  { name: 'the south wing', lo: [190.4, -112, 100], hi: [226, -66.4, 180], top: 'lint', front: 'windows' },
  { name: 'the blow house', lo: [256, -100, -22], hi: [308, -46, 30], top: 'lint', front: 'plain' },
  { name: 'the gatehouse pier', lo: [71, -140, 58], hi: [101, -32.4, 86], top: 'yard', front: 'arches' },
];
/** Chimneys: x, z, foot, top, half their width at the foot, and what comes out. */
export const chimneys: { x: number; z: number; y0: number; y1: number; r: number; out?: 'red' | 'lint' | 'steam'; square?: boolean }[] = [
  // Behind the First Field's south wall, and Wray's own, up through the snow behind its north wall. Neither in the field: only their tops would be left hanging there.
  { x: 124, z: 137.4, y0: -60, y1: -10, r: 1.6, square: true },
  { x: 184, z: 40.6, y0: -52.2, y1: -18, r: 1.3, square: true, out: 'steam' },
  { x: 238, z: 100, y0: -52, y1: 6, r: 2.3, out: 'red' },
  // At the front of the blow house. Farther east the pale bank cuts the shaft above the roof.
  { x: 277, z: 2, y0: -48, y1: 2, r: 2.6, out: 'lint' },
  { x: 116, z: -30, y0: -131, y1: -46, r: 3.4, out: 'red' },
  { x: 168, z: -22, y0: -102, y1: -12, r: 3.6, out: 'steam' },
  // Of works that are only a chimney now.
  { x: 150, z: 236, y0: -120, y1: -34, r: 3.6 },
  { x: 352, z: 150, y0: 20, y1: 92, r: 3.2, out: 'steam' },
];
/** What still stands of the mill round the loom: piers (x, z) from `y0` to `y1`, joined to the next by an arch. */
export const ruins: { at: P2[]; y0: number; y1: number[]; wide: number }[] = [
  // Its south-west corner, in the shallows below the Hem.
  { at: [[-128, 100], [-128, 124], [-128, 148], [-126, 172], [-104, 184]], y0: -150, y1: [-60, -34, -42, -86, -96], wide: 5 },
  // The bays between the works and the Downs.
  { at: [[112, 156], [112, 180], [112, 204], [112, 228]], y0: -150, y1: [-72, -64, -98, -110], wide: 5 },
  // Under the rails' south ends.
  { at: [[-92, 206]], y0: -160, y1: [-32.2], wide: 11 },
  { at: [[62, 206]], y0: -160, y1: [-32.2], wide: 11 },
];
/**
 * The old road down the west bank: a viaduct that bends from the toll beam's end north-west to the slope, two rows of arches where it is high. One span has come down, and somebody has hung a rope bridge in the gap.
 * Between its first pier and the Post there is nothing at all. `path`: the deck over each pier, as x, y, z; `half` its width; `gone` the span that fell; `house` the pier with the toll house.
 */
export const viaduct = {
  path: [[-116, -21, -8], [-133, -22, -23], [-149, -23.5, -40], [-163, -25, -59], [-176, -27, -79], [-190, -29, -99], [-206, -31.5, -118], [-225, -34.5, -134], [-247, -37, -147]] as P3[],
  half: 2.7,
  gone: 1,
  house: 4,
};
/** Walls of the mill's lower storeys, with holes where the windows were: from (x, z) to (x, z), on `y`, and how high each bay still is. */
export const walls: { a: P2; b: P2; y: number; up: number[] }[] = [
  { a: [-142, 26], b: [-142, 58], y: -58, up: [6, 13, 19, 17, 8] },
  { a: [-142, 58], b: [-108, 58], y: -58, up: [8, 11, 5, 3] },
  { a: [-190, -66], b: [-150, -66], y: -101, up: [9, 24, 31, 22, 12] },
  { a: [96, 150], b: [142, 150], y: -128, up: [30, 42, 26, 14, 9] },
];
/** The north wall behind the racks: a bay every so many metres from x[0] on, and how high each pier still is. */
export const northWall = { z: -201.4, x: [-76, 140] as const, y0: -152, bay: 12, top: [96, 118, 138, 150, 154, 154, 156, 154, 154, 152, 154, 150, 146, 150, 139, 120, 128, 92, 70] };
