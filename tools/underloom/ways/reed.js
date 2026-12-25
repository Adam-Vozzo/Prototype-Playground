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

export default {
  'reed.batten': {
    're-2>re-3': [
      [-34, 28, 10.4],
      ...board(0, -27.4, -14),
      ...board(1, -9.8, 3),
      ...board(2, 7.8, 21),
      [28.6, 28, 9],
      [28.6, 28, 3],
      [25, 28, -0.4],
      [15, 14, -2.5, 'jump'],
      [8, 14, -2.5],
      rings([[-3.6, 21, -3.6]], [-12, 11, -4.5]),
      [-20, 11, -4.5],
      [-28, 0, -10, 'jump'],
      're-3',
    ],
  },
  'reed.rowend': {
    're-3>re-4': [[29.4, 18, 11.4], ...held, [3, 6.4, -8.4], rings([[14.6, 13.6, -5.6]], [29.6, 0, -1]), 're-4'],
  },
};
