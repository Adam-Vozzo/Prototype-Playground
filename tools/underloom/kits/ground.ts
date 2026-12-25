/** Out of doors: how its pieces look and how to call them. */
import * as k from '../../../src/prototypes/underloom/world/kits/ground';
import type { Book, Demo } from './stage';

const bank: Demo = {
  size: [60, 40, 70],
  open: true,
  spot: [170, 151, -262],
  shape(m, r) {
    k.turf(m, 0, 0, 8, 60, 50, { deep: 14 });
    k.meadow(m, 0, 0.02, 14, 56, 34, { rough: 0.8 });
    k.road(m, [[2, 0.1, 33], [0, 0.1, 22], [-3, 0.1, 10], [0, 0.1, -4], [0, 0.1, -17]], 3.6);
    k.viaduct(m, [0, 0.1, -17], [0, 0.1, -48], 3.6, 16);
    k.ruin(m, [6, 0, 20], [8, 0, -12], 8, { end: 2.6, holes: 5 });
    k.ruin(m, [-9, 0, 4], [-24, 0, 0], 3.4);
    k.pier(m, -12, 0, -8, 2.4, 12, { deep: 14 });
    k.pier(m, -22, 0, -10, 2.4, 7, { deep: 14 });
    k.chimney(m, 20, 0, -2, 5, 38, { deep: 4 });
    k.tufts(m, -6, 0.2, 14, 14, 20, 40);
    k.tufts(m, 4, 0.2, 6, 4, 20, 14);
    k.milestone(m, r, -3.4, 0, 18, 50, { yaw: 0.3 });
  },
  views: [
    { at: [0, 0.4, 24], yaw: Math.PI, pitch: 0.1 },
    { at: [-16, 0.2, 30], yaw: -0.5, pitch: 0.1 },
    { at: [0, 0.2, -14], yaw: 0, pitch: 0.1 },
    { at: [0, 0.2, -30], yaw: -Math.PI / 2 - 0.3, pitch: 0.06 },
  ],
};

export default {
  title: 'Out of doors',
  palette: 'selvage',
  floor: { tex: 'turf', tint: k.hue.grass },
  pieces: {
    'turf tufts': { size: 'any w x d x deep', bare: true, draw: (m) => (k.turf(m, 0, 0, 0, 7, 5, { deep: 3 }), k.tufts(m, 1, 0, -0.6, 4, 3, 9)), far: 10 },
    meadow: { size: 'any w x d', draw: (m) => (k.meadow(m, 0, 0.1, 0, 14, 12, { rough: 1.1 }), k.tufts(m, 0, 0.2, -2, 9, 4, 14)), far: 11 },
    brink: { size: 'any line and depth', bare: true, draw: (m) => (k.turf(m, 0, 0, -3, 10, 6, { join: 's', deep: 6 }), k.brink(m, [-5, 0, 0], [5, 0, 0], 6)), far: 12, aim: -2 },
    slope: { size: 'any two points', draw: (m) => k.slope(m, [-4, 0, 0], [4, 2.4, 0], 3) },
    road: { size: 'any line, any width', draw: (m) => k.road(m, [[-6, 0, 2], [-1, 0, 1], [2, 0, -2], [3, 0, -8]], 3), far: 11, up: 22 },
    'road rough': { size: 'any line, any width', draw: (m) => k.road(m, [[-6, 0, 1], [0, 0, 0.4], [6, 0, -2]], 2.6, { coat: k.rough }), far: 11, up: 22 },
    terrace: { size: 'any line, steps', draw: (m) => k.terrace(m, [-6, 0, 2], [6, 0, 2], 4, 1.4, 2.6), far: 14 },
    ruin: { size: 'any line, 1-14 m high', draw: (m) => k.ruin(m, [-7, 0, 0], [7, 0, -1], 6), far: 14 },
    'ruin holes': { size: '`holes` windows', draw: (m) => k.ruin(m, [-7, 0, 0], [7, 0, 0], 7, { end: 4.6, holes: 3 }), far: 14 },
    pier: { size: '1.4-6 m thick', draw: (m) => (k.pier(m, -2, 0, 0, 2.4, 12), k.pier(m, 2.6, 0, 0, 1.6, 6)), far: 16 },
    chimney: { size: '2-9 m thick', draw: (m) => k.chimney(m, 0, 0, 0, 5, 30), far: 34 },
    viaduct: { size: 'any length', bare: true, draw: (m) => k.viaduct(m, [-14, 0, 0], [14, 1.4, 0], 3.4, 9), far: 24, aim: -3 },
    shore: { size: 'any line', draw: (m, r) => (r.water(0, 0.6, 4, 16, 10, 1, 0x5f7a70), k.shore(m, [-7, 0.6, 0], [7, 0.6, 0], 5, 0.9, { up: 0.7 })), far: 12, up: 24 },
    suncoins: { size: 'any w x d', draw: (m) => k.suncoins(m, 0, 0, 0, 8, 6, 16), up: 34 },
    milestone: { size: '1.2 m', draw: (m, r) => k.milestone(m, r, 0, 0, 0, 40), far: 4 },
  },
  paints: [['turf', k.hue.grass], ['setts', 0xcfc4b2], ['ruinbrick', k.hue.brick], ['bankearth', k.hue.earth], ['shoresilt', 0xc0b49e], ['folded', k.hue.linen], ['roughway', 0xccc0ae], ['lapping', 0xf4eee0], ['suncoin', k.hue.sun], ['meadowstalk', k.hue.grass], ['overhang', k.hue.grass]],
  rooms: {
    // On the clifftop in the north, looking down the valley: first as it has always been, then after the Row, when the sun has gone on.
    bank,
    after: { ...bank, after: true, views: [bank.views[0], bank.views[2]] },
  },
} satisfies Book;
