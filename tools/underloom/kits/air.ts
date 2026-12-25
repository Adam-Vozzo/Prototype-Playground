/** Weather and air: every sort of it in look/weather.ts, one to a bay, against a dark wall below and the sky above. Nothing here is a place. */
import { falling, heat, ripples, splashes, steam, storm, type FallingSort } from '../../../src/prototypes/underloom/look/weather';
import * as g from '../../../src/prototypes/underloom/world/kits/ground';
import { Vector3 as V } from 'three';
import type { Book, Demo } from './stage';

const sorts: FallingSort[] = ['lint', 'wool', 'dust', 'spores', 'embers', 'silt', 'threads', 'drops', 'rain'],
  bays = [...sorts, 'steam', 'ripples'],
  X = (i: number) => (i - (bays.length - 1) / 2) * 12;
const bay = (dark: boolean): Demo => ({
  size: [140, 20, 30],
  open: true,
  shape(m) {
    m.box(0, -1, 0, 140, 1, 30, g.setts, 'b', { cell: 3 });
    m.box(0, 0, -6, 140, dark ? 9 : 3, 1, { ...g.brick, tint: dark ? 0x57504c : 0xe8dccc, cell: 4 }, 'b');
  },
  live(m) {
    bays.forEach((b, i) => {
      const x = X(i);
      if (b === 'steam') m.group.add(steam(new V(x, 0, -2), { high: 7, wide: 3 }).mesh);
      else if (b === 'ripples') m.group.add(ripples(new V(x, 0.02, 0), 10, 9).mesh, ripples(new V(x, 0.5, -5.47), 10, 5, { wall: 0 }).mesh);
      else m.group.add(falling(b as FallingSort, new V(x - 5.5, 0, -5.4), new V(x + 5.5, 12, 6)).mesh);
      if (b === 'rain') m.group.add(splashes(new V(x, 0, 0), 11, 10).mesh);
    });
  },
  views: bays.map((_, i) => ({ at: [X(i), 0, 0.5], pitch: 0.06, back: 7 })),
});

export default {
  title: 'Air',
  palette: 'crown',
  pieces: {},
  paints: [],
  rooms: {
    [bays.join(' ')]: bay(true),
    storm: { ...bay(true), live: (_m, _s, every) => every(storm({ every: [0.02, 0.03] })), views: [{ at: [0, 0, 0.5], pitch: 0.06, back: 7 }] },
    kiln: { ...bay(false), live: (_m, _s, every) => every(() => heat(1)), views: [{ at: [0, 0, 0.5], pitch: 0.06, back: 7 }] },
  },
} satisfies Book;
