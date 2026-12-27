/** Numbers both halves of a room need: where a moving thing runs, in the room's own space. No code that draws or plays in here. */
import type { P } from '../../../areas/mason';
import { RED } from '../../kits/creel';

export interface Run {
  a: P;
  b: P;
}
/** Belt Foot: the two flights of the roving belt, along the middle of its top. */
export const BELTS: Run[] = [
  { a: [8.6, 0.12, -13.6], b: [-12, 7.59, -13.6] },
  { a: [-11, 6.4, -8.4], b: [-11, 12.25, 12.2] },
];
export const BELT_WIDE = 2.4;
/** The Low Racks: rolling roads, by the top of their rails, and the bobbins that go on them. */
export const ROLL = 1.1;
export const ROLL_LONG = 3;
export const GAUGE = 1.7;
export const ROADS: (Run & { start: number })[] = [
  { a: [0, 0.16, 27], b: [0, 0.16, 7], start: 0.14 },
  { a: [0, 4.2, -8], b: [0, 4.2, -27], start: 0.03 },
  { a: [0, 10, -30], b: [0, 10, -7.6], start: 0.035 },
];
/** The way of the crab that is late, across the floor of the Low Racks: by the east like everybody, so that whoever goes that way has it before their eyes and whoever stands between the presses sees it go by. */
export const LATE: [number, number][] = [[4.6, 26], [8, 20], [8.4, -5], [7.6, -11], [8.2, -20.4], [13, -25.6], [16.4, -26.7]];
/** The Low Racks: a Snips' nest, on the first press. */
export const NEST: P = [-3.9, 4.2, -5];
/** The Turning Stair: a helix round the upright at (x, z). `turn` radians and `rise` metres a bobbin. */
export const STAIR = { x: 2, z: 4, r: 4.2, turn: 0.5, rise: 0.9, size: 1.8, from: 1.108, low: -1.8, high: 36 };
/** The wheel the stair's belt goes over, beside the foot of it: its middle, its radius. It turns about x. A pin through it holds the stair. */
export const WHEEL = { x: -4.9, y: 2.5, z: 10.6, r: 2.1 };
/** Vacant Possession: the bends of the shelf the crabs queue on, top to bottom. */
export const CRAB: P[] = [[-9.6, 18, 7.6], [0, 15.6, 12.4], [9.6, 13.2, 7.6], [11, 10.8, -4], [4, 8.4, -11.6], [7, 6, -2], [2.6, 3.6, 6.4], [-6, 1.4, 6.4], [-8.4, 0.3, 1]];
/** Where the queue stands, head first: along the floor and round the corner, closer together the smaller they get. `QUEUE_SIZE` is how high each shell is. */
export const QUEUE_SIZE = Array.from({ length: 14 }, (_, i) => 2.1 * 0.9 ** i);
export const QUEUE: [number, number][] = (() => {
  const way: [number, number][] = [[-4.4, -8.6], [8, -8.6], [9.4, -7.2], [9.4, 13]],
    out: [number, number][] = [];
  let k = 0,
    along = 0;
  QUEUE_SIZE.forEach((s, i) => {
    if (i) along += (QUEUE_SIZE[i - 1] + s) * 0.52 + 0.24;
    for (;;) {
      const [a, b] = [way[k], way[k + 1]],
        long = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (along <= long || k === way.length - 2) return void out.push([a[0] + ((b[0] - a[0]) * along) / long, a[1] + ((b[1] - a[1]) * along) / long]);
      along -= long;
      k++;
    }
  });
  return out;
})();
/** Spindle Wood: x, z, height, colour. The first eight carry the web. */
export const SPINDLES: [number, number, number, number?][] = [[13, 9.5, 13], [3.5, 12, 17], [-6, 9, 21], [-13, 2, 17], [11, 2, 16], [11, -14, 15], [3.6, -16, 12], [-8, -13, 11, 2], [17, 1, 9, 1], [7, 6.4, 8, 3], [-1, 15.4, 9], [-16.6, 9, 11], [-9.4, 15.6, 7, 2], [-16, -2, 12], [6, 0, 7], [-3.4, 4.8, 10, 1], [17, -9, 10], [14.4, -17.4, 7, 2], [-3.6, -11, 8], [-15, -17, 13], [7, -9.6, 6, 3]];
/** The Spinner's lines, end to end. The way through goes along the first four, over the frame, and down the last three. */
export const WEB: [P, P][] = [
  [[13, 2.8, 9.5], [3.5, 5.6, 12]],
  [[3.5, 5.6, 12], [-6, 8.4, 9]],
  [[-6, 8.4, 9], [-13, 11, 2]],
  [[-13, 11, 2], [-7, 14.4, -3.2]],
  [[-6, 14.6, 9], [0, 16.2, 2.5]],
  [[3.5, 14.4, 12], [0, 16.2, 2.5]],
  [[11, 13.6, 2], [0.5, 16.2, 2]],
  [[-13, 13.6, 2], [-0.5, 16.2, 2]],
  [[0, 16.2, 1.5], [0, 14.4, -3.2]],
  [[6, 14.4, -6.8], [11, 10.2, -14]],
  [[11, 10.2, -14], [3.6, 6.4, -16]],
  [[3.6, 6.4, -16], [-8, 2.8, -13]],
];
/** Washing Day: sheets that reach the ground. x, from z, to z, colour. */
export const LANES: [number, number, number, number][] = [[20, 2, 15, 0xe6dcc4], [11, -15, 4, 0xd8c6b0], [-3, 1, 15, 0xc98a72], [-16, -15, 6, 0xe6dcc4], [-23, 0, 15, 0xd8c6b0]];
/** The same dye on the reel and both lengths it pays out. Only the middle one is scarlet. */
export const REELS = [0x299fa5, 0xf8b457, 0x704cbd, 0x68d5bc, RED, 0xffcf66, 0x4683ce, 0xb666a1, 0x2eaaa1];
/** The Thread Bridge: nine threads, from the rail they start at, over the tower, to the Dowager's door. `z` of each is (i - 4) * apart. */
export const THREADS = { n: 9, apart: 1.5, one: { a: [8.1, 41.9, 0], b: [-19.8, 27.1, 0] } as Run, two: { a: [-19.8, 21.9, 0], b: [29.2, 4.1, 0] } as Run };
/** The hoist: the cage's middle, its side, and where it stops: the Run, Selvage, the head. */
export const CAGE = { x: 5.3, z: 0.3, size: 3.4, stops: [30, 58, 98] };
/** The landings of the zigzag: height, and which side of the shaft. An eye hangs over the lip of each. */
export const LANDINGS: [number, 1 | -1][] = [[39, 1], [48, -1], [57, 1], [66, -1], [77, 1], [88, -1], [98, 1]];
