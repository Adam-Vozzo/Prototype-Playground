/** Places as they are once something has changed there: the same test rooms in the palettes that come after. No pieces of its own. */
import crown from './crown';
import ground from './ground';
import moth from './moth';
import roll from './roll';
import treadles from './treadles';
import type { Book, Demo } from './stage';

const as = (room: Demo, palette: string, view = 0): Demo => ({ ...room, palette, views: [room.views[view]] });

export default {
  title: 'Later',
  palette: 'selvage',
  pieces: {},
  paints: [],
  rooms: {
    'treadles.dry': as(treadles.rooms.landing, 'treadles.dry'),
    'crown.clear': as(crown.rooms.roofs, 'crown.clear'),
    'moth.glow': as(moth.rooms.grove, 'moth.glow'),
    'roll.out': as(roll.rooms.between, 'roll.out'),
    'selvage.dark': as(ground.rooms.bank, 'selvage.dark'),
    'selvage.tilt': as(ground.rooms.bank, 'selvage.tilt', 2),
  },
} satisfies Book;
