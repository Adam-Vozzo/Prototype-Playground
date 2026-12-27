/** What tools/underloom/drive.js can't think of in the Reed: when. Everything there goes by one count, the game's clock; see world/regions/reed/stroke.ts. */
import { rings } from './thrums.js';

/** Wait for a moment of the stroke, `long` seconds of it, `late` of a stroke behind the rest. */
const beat = (long, from, till, late = 0) => (d) =>
  d.until(() => {
    const u = (d.g.time / long + 1 - late) % 1;
    return u >= from && u < till;
  }, long * 2, 'the stroke');
/** Over one of the three boards while it is down. */
const board = (i, from, to) => [[from, 28, 10.4], beat(7.2, 0.02, 0.12, i * 0.1), [to, 28, 10.4]];
const frames = [[17, 18.6, 11], [4.6, 20, 11], [-8, 21, 10], [-20, 19.6, 6.6], [-24, 15.6, -6.4], [-12, 10.8, -10], [1.4, 6.4, -10]],
  starts = [[29, 18, 11.4], ...frames];
const held = frames.flatMap(([x, y, z], i) => {
  const [a, b, c] = i ? starts[i] : [30, 18, 11.4];
  return [beat(6.2, 0.1, 0.17, i * 0.5), [(a + x) / 2, (b + y) / 2, (c + z) / 2, 'jump'], [x, y, z, 'jump']];
});
/** The same seven, going home. */
const back = [6, 5, 4, 3, 2, 1, 0].flatMap((i) => {
  const [x, y, z] = frames[i],
    [a, b, c] = i ? starts[i] : [30, 18, 11.4];
  // Walk to the lip before jumping up. Jumping from the middle
  // carries the player straight into the face of the next tread.
  const how = i >= 4 ? '' : 'jump';
  return [beat(6.2, 0.04, 0.08, i * 0.5), [(a + x) / 2, (b + y) / 2, (c + z) / 2, how], [a, b, c, how]];
});

/** The Dents' cradles from the top: from x to x, how high, and on which side of the comb (world/regions/reed/shapes.ts, `steps`). */
const cradles = [[-13, -2, 40, -1], [-13, 2, 38, 1], [-24, -10, 33, -1], [-28, -17, 27.6, 1], [-19.6, -7, 22, -1], [-9, 8, 16.6, 1], [5.8, 14, 11.2, -1], [11, 18.4, 5.6, 1]];
/** Through the comb from one to the next: up to the gap, wait until the gate stands back, and step through. */
const gates = cradles.slice(1).map(([x0, x1, y, side], i) => async (d) => {
  const [p0, p1, up] = cradles[i],
    ox = d.w.here.p(0, 0, 0).x,
    // The gap between two teeth, as index.ts `gate` has it.
    x = (Math.floor(((Math.max(x0, p0) + Math.min(x1, p1)) / 2 + ox) / 2.1) + 0.5) * 2.1 - ox;
  // The second lies under the landing: round the end of that, where there is room for a hat.
  if (i === 1) return d.find([d.w.here.p(-18, 33, -12.5)], 'the second cradle');
  return d.go([[x, up, -9 - side * 2.4], beat(8.4, 0.02, 0.14), [x, up, -9 - side * 1.2], [x, y, -9 + side * 2.6, 'drop']]);
});

export default {
  // The two ends of the gold stripe line up in the first half of
  // the stroke. Stand on fixed iron until the shoe has come back.
  'reed.armfoot': {
    're-arm>re-1': [[10, 0, 0.4], beat(10, 0, 0.23), [0.3, 0, 0.4], [0.3, 0, 14.4], 're-1'],
    're-1>re-arm': [[0.3, 0, 0.4], beat(10, 0, 0.23), [10, 0, 0.4], [14.4, 0, -1], 're-arm'],
  },
  // Down the cradles, west and back again, through the seven gates; and off the last one on to the landing.
  'reed.dents': { 're-1>re-2': [...gates, [17.6, 5.6, -5.5], [22.4, 0, -5.5, 'jump'], 're-2'] },
  'reed.batten': {
    're-2>re-3': [
      [-30, 28, 10.4],
      ...board(0, -27.4, -14),
      ...board(1, -9.8, 3),
      ...board(2, 7.8, 21),
      [28.6, 28, 9],
      [28.6, 28, 3],
      [25, 28, -0.4],
      [15, 14, -2.5, 'jump'],
      [8, 14, -2.5],
      rings([[-1.2, 21, -3.6]], [-12, 11, -4.5]),
      [-20, 11, -4.5],
      [-28, 0, -10, 'jump'],
      're-3',
    ],
    're-3>re-2': [
      [-28, 0, -11],
      [-26.7, 13, -9.7, 'climb'],
      [-22.6, 11, -5],
      [-8.8, 11, -4.5],
      rings([[-1.2, 21, -3.6]], [8.6, 14, -2.5]),
      [19.6, 14, -2.5],
      ...[4, 3, 2, 1, 0].map((i) => [21.6, 25.4 - i * 2.6, 0.6 - (i % 2) * 2.6, 'jump']),
      [25.4, 28, 0.6, 'jump'],
      [28.6, 28, 3],
      [28.6, 28, 9],
      ...board(2, 21, 7.8),
      ...board(1, 3, -9.8),
      ...board(0, -14, -27.4),
      're-2',
    ],
  },
  'reed.rowend': {
    're-3>re-4': [[29.4, 18, 11.4], ...held, [3, 6.4, -8.4], rings([[9, 13, -8], [16.2, 12.4, -5]], [29.6, 0, -1]), [30, 0, -1], 're-4'],
    're-4>re-3': [[27.6, 0, -1], rings([[16.2, 12.4, -5], [9, 13, -8]], [1.4, 6.4, -10]), [1.4, 6.4, -10], ...back, 're-3'],
  },
};
