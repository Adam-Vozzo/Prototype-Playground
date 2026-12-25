/** Weather and air: every sort of it in look/weather.ts, each in the same plain yard, against a dark wall and the sky over it. Nothing here is a place. */
import { falling, heat, ripples, splashes, steam, storm, type FallingSort } from '../../../src/prototypes/underloom/look/weather';
import * as g from '../../../src/prototypes/underloom/world/kits/ground';
import { Vector3 as V } from 'three';
import type { Book, Demo } from './stage';

const yard = (live: Demo['live']): Demo => ({
  size: [40, 20, 36],
  open: true,
  shape(m) {
    m.box(0, -1, 0, 40, 1, 36, { ...g.setts, tint: 0xa8a098, cell: 3 }, 'b');
    m.box(0, 0, -7, 40, 5.5, 1, { ...g.brick, tint: 0x8a7e76, cell: 3 }, 'b');
  },
  live,
  views: [{ at: [1.4, 0, 0], yaw: Math.PI, pitch: 0.06, back: 6 }],
});
const sorts: FallingSort[] = ['lint', 'wool', 'dust', 'spores', 'embers', 'silt', 'threads', 'drops'],
  box = [new V(-12, 0, -6.4), new V(12, 12, 8)] as const;

export default {
  title: 'Air',
  palette: 'crown',
  pieces: {},
  paints: [],
  rooms: {
    ...Object.fromEntries(sorts.map((s) => [s, yard((m) => void m.group.add(falling(s, ...box).mesh))])),
    rain: yard((m) => void m.group.add(falling('rain', ...box).mesh, splashes(new V(0, 0, 0), 24, 13).mesh)),
    steam: yard((m) => void m.group.add(steam(new V(-1.5, 0, -4), { high: 7, wide: 3 }).mesh)),
    ripples: yard((m) => void m.group.add(ripples(new V(0, 0.02, 0), 12, 10).mesh, ripples(new V(0, 2.6, -6.47), 14, 5, { wall: 0 }).mesh)),
    storm: yard((_m, _s, every) => every(storm({ every: [0.02, 0.03] }))),
    kiln: yard((_m, _s, every) => every(() => heat(1))),
  },
} satisfies Book;
