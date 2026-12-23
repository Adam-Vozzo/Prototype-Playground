/** Curl's places. y points down, and one body length is 2.8 units. No runtime imports. */
import type { Place, Point } from './sim';

export interface CurlLevel extends Place {
  name: string;
  /** Shown once at the start. */
  hint: string;
  goal: Point;
  /** A rough route for the tests, never shown. */
  route: Point[];
}

const DEEP = 14;

/** Ground under a line of points, left to right. */
const ground = (line: Point[], depth = DEEP): Point[] => {
  const floor = Math.max(...line.map((p) => p[1])) + depth;
  return [...line, [line[line.length - 1][0], floor], [line[0][0], floor]];
};
const block = (x: number, y: number, w: number, h: number): Point[] => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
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
    hint: 'Flick sideways to hop.',
    start: [0, -0.3],
    goal: [23, -1.6],
    solids: [
      ground([
        [-6, -9], [-4, -9], [-3.4, -1], [-2.6, 0], [2.4, 0], [6, -0.55], [9.4, 0.1], [12, 0.1], [16, -0.25],
        [18, -0.25], [21.5, -0.8], [25, -0.8], [25.4, -9], [29, -9],
      ]),
    ],
    route: [[0, -0.3], [23, -2]],
  },
  {
    name: 'Stairs',
    hint: 'Curl up tight, then snap straight.',
    start: [0, -0.3],
    goal: [17.4, -5],
    solids: [
      ground([
        [-6, -14], [-3, -14], [-3, 0], [3.2, 0], [3.2, -0.55], [6.8, -0.55], [6.8, -1.4], [10.4, -1.4], [10.4, -2.55], [14, -2.55],
        [14, -4.1], [19.4, -4.1], [19.4, -14], [23, -14],
      ]),
    ],
    route: [[0, -0.3], [2.8, -0.5], [4.4, -0.9], [6.4, -1.1], [8, -1.8], [10, -2.1], [11.6, -2.9], [13.6, -3.4], [15, -4.6], [17.4, -4.6]],
  },
  {
    name: 'Pegs',
    hint: 'Curl around a peg to hang on.',
    start: [-0.6, -0.3],
    goal: [12.6, -1.9],
    ...withPieces(overChute(15.4, 0.2, 0), [
      peg(3.7, -1), peg(5.4, -1.15), peg(7.1, -1), peg(8.7, -1.25),
      block(10, -0.9, 5.6, 0.5),
    ]),
    route: [[0, -0.3], [2.4, -0.8], [3.7, -1], [5.4, -1.15], [7.1, -1], [8.7, -1.3], [10.4, -1.4], [12.6, -1.3]],
  },
  {
    name: 'Gaps',
    hint: 'The chute takes you back to the start.',
    start: [-0.6, -0.3],
    goal: [22.2, -2.6],
    ...withPieces(overChute(25, 0.17, -1), [
      block(3.2, 0, 3.2, 0.4),
      block(7.4, -0.4, 3, 0.4),
      block(11.4, -0.8, 3, 0.4),
      block(15.8, -0.8, 3, 0.4),
      block(19.8, -1.5, 5.4, 0.4),
    ]),
    route: [[0, -0.3], [2.4, -0.4], [4.8, -0.3], [6.4, -0.6], [8.9, -0.7], [10.4, -1], [12.9, -1.1], [14.4, -1.3], [17.3, -1.1], [18.8, -1.6], [22.2, -1.8]],
  },
  {
    name: 'The climb',
    hint: 'One long go. Take your time.',
    start: [-0.6, -0.3],
    goal: [37.2, -6.6],
    ...withPieces(overChute(39.4, 0.17, -5), [
      block(3.2, -0.3, 3, 0.4),
      block(6, -1.1, 2.6, 1.2),
      peg(9.9, -2.1), peg(11.6, -2.25),
      block(12.9, -2, 2.9, 0.4),
      block(16.8, -2.4, 3, 0.4),
      block(19.6, -3.2, 2.4, 1.2),
      block(23.3, -3.2, 2.7, 0.4),
      peg(27.3, -4.2), peg(29, -4.35), peg(30.7, -4.45),
      block(32, -4.2, 3, 0.4),
      block(34.8, -5.3, 4.8, 1.5),
    ]),
    route: [
      [0, -0.3], [2.4, -0.6], [4.6, -0.6], [6, -1], [7.3, -1.4], [9.9, -2.2], [11.6, -2.35], [14.4, -2.3], [15.8, -2.6], [18, -2.7], [19.6, -3.2], [20.8, -3.5],
      [22.4, -3.7], [24.6, -3.5], [27.3, -4.3], [29, -4.45], [30.7, -4.6], [33.4, -4.5], [34.8, -5.2], [37.2, -5.7],
    ],
  },
];
