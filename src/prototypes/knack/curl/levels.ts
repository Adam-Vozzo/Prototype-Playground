/** Curl's places. y points down, and one body length is 2.8 units. No runtime imports. */
import type { Place, Point } from './sim';

export interface CurlLevel extends Place {
  name: string;
  /** Shown once at the start. */
  hint: string;
  goal: Point;
}

const DEEP = 14;

/** Ground under a line of points, left to right. */
const ground = (line: Point[], depth = DEEP): Point[] => {
  const floor = Math.max(...line.map((p) => p[1])) + depth;
  return [...line, [line[line.length - 1][0], floor], [line[0][0], floor]];
};
const block = (x: number, y: number, w: number, h = 0.4): Point[] => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
const peg = (x: number, y: number, r = 0.15): Point[] =>
  Array.from({ length: 14 }, (_, i) => [x + r * Math.cos((i / 14) * 2 * Math.PI), y + r * Math.sin((i / 14) * 2 * Math.PI)] as const);

/** Solid ground to start on, with a chute underneath that catches every fall and leads to a burrow. */
const overChute = (right: number, slope: number, wallTop: number): Pick<CurlLevel, 'solids' | 'slick' | 'burrow'> => ({
  solids: [
    [[-9, -14], [-4, -14], [-4, 0], [2.4, 0], [2.4, 1.1], [-2.6, 1.1], [-2.6, 5], [-9, 5]],
    [[right, wallTop - 12], [right + 6, wallTop - 12], [right + 6, 18], [right, 18]],
  ],
  slick: [[[-9, 4.4], [-1, 4.4], [right + 0.2, 4.4 - (right + 1.2) * slope], [right + 0.2, 18], [-9, 18]]],
  burrow: [-1.8, 3.8],
});

const withPieces = <T extends { solids: CurlLevel['solids'] }>(base: T, pieces: Point[][]): T => ({ ...base, solids: [...base.solids, ...pieces] });

export const levels: CurlLevel[] = [
  {
    name: 'Wriggle',
    hint: 'Drag either end. The other end holds on.',
    start: [0, -0.3],
    goal: [13, -1.5],
    solids: [ground([[-6, -9], [-4, -9], [-3.4, -1], [-2.6, 0], [2.4, 0], [5, -0.6], [7, -0.1], [9, -0.1], [9, -0.7], [15, -0.7], [15.4, -9], [19, -9]])],
  },
  {
    name: 'Stairs',
    hint: 'It sticks to walls and ceilings too.',
    start: [0, -0.3],
    goal: [14.4, -6.6],
    solids: [
      ground([[-6, -14], [-3, -14], [-3, 0], [3.2, 0], [3.2, -1.2], [6, -1.2], [6, -3.2], [9, -3.2], [9, -5.7], [16.4, -5.7], [16.4, -16], [20, -16]]),
    ],
  },
  {
    name: 'Pegs',
    hint: 'Hang from one end and reach with the other.',
    start: [-0.6, -0.3],
    goal: [15.4, -2.6],
    ...withPieces(overChute(18.6, 0.17, 0), [peg(4.4, -1), peg(6.7, -1.5), peg(9, -0.9), peg(11.2, -1.9), block(13.2, -1.6, 5.6)]),
  },
  {
    name: 'Leaps',
    hint: 'Too far to reach? Flick an end and let go to leap.',
    start: [-0.6, -0.3],
    goal: [27.6, -2.2],
    ...withPieces(overChute(30.6, 0.14, -1), [block(5.6, 0, 3.4), block(12.2, -0.4, 3.2), block(18.8, -0.8, 3), block(25.2, -1.2, 5.6)]),
  },
  {
    name: 'The climb',
    hint: 'The walls are polished. Only wood and stone hold.',
    start: [0, -0.3],
    goal: [4.4, -21.5],
    solids: [
      ground([[-5, 0], [7, 0]]),
      block(1.5, -2, 2.2), peg(-0.4, -3.6), peg(-2.2, -5.2), block(-4.2, -7.2, 2.6),
      peg(0.4, -8.2), peg(2.6, -9), block(3.6, -10.8, 2.6), block(-0.6, -13.6, 2),
      peg(-2.6, -15), peg(-1, -17), peg(1.4, -18.2), block(2.6, -20.4, 3.6),
    ],
    slick: [[[-10, -40], [-4, -40], [-4, 0.2], [-10, 0.2]], [[6, -40], [12, -40], [12, 0.2], [6, 0.2]]],
  },
];
