/** The Card Library: how its pieces look and how to call them. */
import * as k from '../../../src/prototypes/underloom/world/kits/cards';
import type { Book } from './stage';

export default {
  title: 'Cards',
  palette: 'cards',
  floor: k.floor,
  pieces: {
    stack: { size: '1-12 m wide, 0.3-30 m tall', draw: (m) => (k.stack(m, -1.6, 0, 0, 2.4, 4, 1.6), k.stack(m, 1.4, 0, 0.6, 1.4, 1.2, 1, { yaw: 0.4 })) },
    shelves: { size: '2-30 m wide, 2-30 m tall', draw: (m) => k.shelves(m, 0, 0, -1, 8, 6), far: 10 },
    drawers: { size: '1-12 m wide, 1-12 m tall', draw: (m) => k.drawers(m, 0, 0, -1, 4, 4, { open: [[2, 1, 1], [4, 4, 0.9], [2, 7, 0.8], [6, 6, 0.3], [5, 9, 0.2]] }), far: 8 },
    gallery: { size: 'any line, 1.4-3 m wide', draw: (m) => (k.shelves(m, 0, 0, -1.7, 9, 6), k.gallery(m, [-4.5, 3, 0.05], [4.5, 3, 0.05], 2)), far: 10 },
    ladder: { size: '3-14 m', draw: (m) => (k.shelves(m, 0, 0, -1.8, 5, 5.4), k.ladder(m, 0, 0, 0.2, 5)), far: 8 },
    chain: { size: 'any two points, 1-6 m wide', draw: (m) => (k.chain(m, [-5, 5, -1], [5, 4.4, -1], 2), k.chain(m, [-4, 1.4, 2], [4, 1.4, 2], 1.6, { walk: true, sag: 0.7 })), far: 10 },
    screen: { size: '2-12 m wide', draw: (m, r) => k.screen(m, r, 0, 0, -1.5, 4, 3.4), far: 10 },
    reader: { size: '2-9 m', draw: (m) => k.reader(m, 0, 0, 0, 4.4), far: 8 },
    desk: { size: '1.8 m', draw: (m, r) => k.desk(m, r, 0, 0, 0), far: 5 },
    seal: { size: '0.4-4 m wide', draw: (m) => (k.seal(m, 1.2, 0, 1, 2), m.box(-1.6, 0, -1, 3, 4, 0.4, k.wall), k.seal(m, -1.6, 2.6, -0.8, 1.4, { wall: true })), far: 7 },
    pilaster: { size: '0.6-3 m wide', draw: (m, r) => k.pilaster(m, 0, 0, 0, 1.4, 6, { lampAt: 2.4, kit: r }), far: 9 },
    cardstair: { size: 'any width and rise', draw: (m) => k.cardstair(m, 0, 0, 2, 3, 2.9, 4.4), far: 9 },
    'nook returns': { size: '2-5 m', draw: (m, r) => k.nook(m, r, 0, 0, 0, 'returns', { yaw: 0 }), far: 6 },
    'nook clerk': { size: '2-5 m', draw: (m, r) => k.nook(m, r, 0, 0, 0, 'clerk', { yaw: 0 }), far: 6 },
    'nook wax': { size: '2-5 m', draw: (m, r) => k.nook(m, r, 0, 0, 0, 'wax', { yaw: 0 }), far: 5 },
  },
  paints: [['cardedge', k.hue.edge], ['punched', k.hue.card], ['punchhole', k.hue.card], ['drawers', 0xe8d4b8], ['wax', k.hue.wax], ['register', 0xf0e6cc], ['panelled', k.hue.black], ['parquet', 0xdcc8ac], ['shelved', 0xe0ccb0], ['dotlight', k.hue.white]],
  rooms: {
    reading: {
      size: [26, 16, 36],
      shape(m, r) {
        r.floor(k.floor);
        r.walls(k.wall);
        r.ceiling(k.wood);
        for (const s of [-1, 1]) {
          for (const z of [-12, -2, 8]) k.shelves(m, s * 13, 0, z, 8.4, 13, { yaw: (-s * Math.PI) / 2 });
          k.gallery(m, s > 0 ? [11.3, 5.4, -17] : [-11.3, 5.4, 17], s > 0 ? [11.3, 5.4, 17] : [-11.3, 5.4, -17], 2);
          for (const z of [-7, 3]) k.pilaster(m, s * 12.4, 0, z, 1.4, 16, { yaw: (-s * Math.PI) / 2, lampAt: 2.6, kit: r });
        }
        k.screen(m, r, 0, 0, -16, 7, 6, { throw: 11 });
        k.chain(m, [-9, 13, -14], [8, 9, 15], 2.6, { sag: 3 });
        k.reader(m, 7, 0, 13, 4, { yaw: 2.6 });
        k.desk(m, r, -2.5, 0, 6, { yaw: 0.3 });
        k.stack(m, -7, 0, -6, 2.4, 3.4, 1.8, { yaw: 0.2 });
        k.stack(m, -7.4, 0, -3.6, 1.8, 1.5, 1.6, { yaw: -0.2 });
        k.cardstair(m, 8, 0, 4, 2.6, 5.4, 8);
        k.ladder(m, -10.4, 0, 11, 5, { yaw: Math.PI / 2 });
        k.nook(m, r, 4, 0, -5, 'wax');
        k.nook(m, r, -7, 0, 12, 'returns');
        k.seal(m, 0.5, 0, 0.6, 2.2);
      },
      views: [
        { at: [1.5, 0, 12], yaw: Math.PI, pitch: 0.12 },
        { at: [11.3, 5.4, 10], yaw: Math.PI + 0.5, pitch: 0.2 },
        { at: [-5, 0, 2], yaw: 2.6, pitch: 0.08 },
        { at: [2, 0, -9], yaw: 0.5, pitch: 0.12 },
      ],
    },
  },
} satisfies Book;
