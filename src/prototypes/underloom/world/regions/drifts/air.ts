/** What hangs, falls or flies in the air of each room, before the wind stops and after. The wind has no other picture than this and the rags. */
import type * as T from 'three';
import * as V from 'three';
import { shaft } from '../../../look/glow';
import { SUN } from '../../../look/sun';
import { falling, steam, type FallingSort } from '../../../look/weather';
import type { P3, Room } from '../../types';

interface Air {
  lo: P3;
  hi: P3;
  /** Metres a second, along x and z. */
  wind?: [number, number];
  n: number;
  sort?: FallingSort;
  size?: number;
  color?: number;
}
/** Where the sun comes in: from there, how far, how wide, how strong; and what colour and which way, if not the sun's own. */
type Beam = [at: P3, long: number, wide: number, level: number, color?: number, way?: P3];
/** Low sun, and the white day off the lint. */
const low = 0xffd9a4,
  cold = 0xd4deff;

const blows: Record<string, Air[]> = {
  lintgate: [{ lo: [-1.6, 0.2, -1.4], hi: [17.4, 4.4, 9], wind: [-5.4, 0.9], n: 260, size: 0.8 }],
  field: [{ lo: [-42, 1, -43], hi: [43, 26, 43], wind: [-3.8, 0.7], n: 1200, size: 2 }],
  thicket: [{ lo: [-21, 0, -21], hi: [21, 14, 21], wind: [-0.9, 1.1], n: 420, size: 1.7 }],
  // In the lane it goes past you flat; on the way back it comes with you.
  walk: [{ lo: [-17.2, 2, -34], hi: [-5.8, 13, 32], wind: [0, -12], n: 900, size: 1.7 }, { lo: [1.5, 0, -38], hi: [17.2, 12, 36], wind: [0, -3.2], n: 420, size: 1.8 }],
  whiteout: [{ lo: [-23, 0, -23], hi: [23, 9, 23], wind: [3.2, -2.2], n: 900, size: 1.7 }],
  ermineden: [{ lo: [-21, 1, -21], hi: [21, 13, 21], wind: [0.3, 0.2], n: 260 }],
  mill: [{ lo: [-9, 1, -4], hi: [8, 28, 6], n: 200 }],
  drums: [{ lo: [-8.5, 5, -14], hi: [8.5, 18, 14], wind: [0, -0.5], n: 300 }],
  pickerhall: [{ lo: [-14, 1, -14], hi: [14, 44, 14], wind: [-0.4, 0.2], n: 420, size: 1.5 }],
  blowroom: [{ lo: [-22, 1, -22], hi: [22, 26, 22], wind: [1.6, -2], n: 700, size: 1.8 }],
  belt: [{ lo: [-28, 1, -11], hi: [28, 30, 11], wind: [-0.8, 0], n: 320 }],
  sortingloft: [{ lo: [-11, 0.5, -11], hi: [11, 9, 11], n: 90, sort: 'dust' }],
  needleroom: [{ lo: [-11, 0.5, -15], hi: [11, 9, 15], n: 110, sort: 'dust' }],
  fold: [{ lo: [-11, 0.5, -11], hi: [11, 9, 11], n: 90, sort: 'dust' }],
};
/** When it has stopped: what is still up there comes down, for days, a flake at a time, with the sun on it. */
const gold = 0xffeccb,
  settles: Record<string, Air[]> = {
    lintgate: [{ lo: [0.8, 0.2, -1.4], hi: [17.4, 4.4, 9], n: 60, color: gold }],
    field: [{ lo: [-42, 1, -43], hi: [43, 26, 43], wind: [0.12, 0.05], n: 700, size: 2, color: gold }],
    thicket: [{ lo: [-21, 0, -21], hi: [21, 14, 21], n: 160, size: 1.2, color: gold }],
    walk: [{ lo: [-17.2, 0, -38], hi: [17.2, 14, 36], wind: [0, 0.1], n: 460, size: 1.9, color: gold }],
    mill: [{ lo: [-17, 1, -20], hi: [17, 28, 20], n: 260, size: 1.7, color: gold }],
    blowroom: [{ lo: [-22, 1, -22], hi: [22, 26, 22], n: 160, color: gold }],
  };
const beams: Record<string, Beam[]> = {
    mill: [[[-17.2, 24.5, 16], 26, 2.8, 0.2, low], [[-17.2, 24.5, 8], 28, 2.8, 0.22, low], [[-2, 24, -21], 24, 5, 0.1, cold, [0.1, -0.62, 0.78]]],
    drums: [[[-7, 17.6, -25], 24, 3.6, 0.12, cold, [0.12, -0.4, 0.9]], [[2, 17.6, -25], 26, 3.6, 0.14, cold, [0.05, -0.36, 0.93]], [[9, 17.6, -25], 24, 3.6, 0.1, cold, [-0.1, -0.4, 0.9]]],
    blowroom: [[[-3.6, 18, -22.6], 30, 5, 0.13, cold, [-0.16, -0.5, 0.85]], [[3.8, 17, -22.6], 30, 5, 0.13, cold, [0.2, -0.5, 0.84]], [[0, 20.5, -22.6], 34, 4, 0.1, cold, [0.02, -0.42, 0.9]]],
    ermineden: [[[-14, 18.8, -8], 18, 3.6, 0.16], [[7, 18.8, 9], 18, 3.6, 0.13], [[-21.6, 12.4, 10], 25, 3, 0.16], [[-21.6, 12.4, 2], 25, 3, 0.16], [[-21.6, 12.4, 18], 25, 3, 0.12]],
    pickerhall: [[[-15, 41, 6], 32, 2.4, 0.14, low], [[-15, 41, -2], 32, 2.4, 0.12, low], [[-8, 31, 15], 34, 3.4, 0.2, low], [[0, 31, 15], 34, 3.4, 0.2, low], [[-8, 20, 15], 22, 3.2, 0.17, low], [[0, 20, 15], 22, 3.2, 0.17, low]],
    belt: [[[-29, 31, -2], 44, 5, 0.12, cold, [0.88, -0.46, 0.04]], [[-29, 27, 2.4], 40, 4, 0.12, cold, [0.9, -0.42, -0.05]], [[9, 30, -11.2], 26, 3, 0.1, cold, [0.1, -0.7, 0.7]]],
    sortingloft: [[[-1.2, 10.8, 2.7], 11, 3, 0.2, low, [0, -1, 0.02]]],
  },
  clear: Record<string, Beam[]> = {
    walk: [[[-17.4, 20, 10], 36, 3.4, 0.2], [[-17.4, 20, -6], 34, 3.4, 0.17], [[-4, 13, 39], 26, 4, 0.18]],
    thicket: [[[-21, 15, 8], 30, 3, 0.17]],
    mill: [[[-17.2, 24.5, 16], 34, 3, 0.26], [[-17.2, 24.5, 8], 34, 3, 0.26], [[-17.2, 24.5, 0], 30, 3, 0.22], [[-17.2, 14.5, -8], 22, 2.6, 0.2], [[-17.2, 6, 8], 14, 2.6, 0.2]],
    ermineden: [[[-14, 18.8, -8], 18, 3.8, 0.24], [[7, 18.8, 9], 18, 3.8, 0.22]],
    pickerhall: [[[-15, 41, 6], 34, 2.6, 0.2], [[-15, 41, -2], 34, 2.6, 0.17], [[-8, 31, 15], 34, 3.4, 0.24], [[0, 31, 15], 34, 3.4, 0.24], [[0, 20, 15], 22, 3.2, 0.2]],
    drums: [[[-7, 17.6, -25], 24, 3.6, 0.16, 0xfff0dc, [0.08, -0.4, 0.9]], [[2, 17.6, -25], 26, 3.6, 0.18, 0xfff0dc, [0.05, -0.38, 0.92]]],
    blowroom: [[[-3.6, 18, -22.6], 32, 5, 0.17, 0xfff0dc, [-0.16, -0.5, 0.85]], [[3.8, 17, -22.6], 32, 5, 0.17, 0xfff0dc, [0.2, -0.5, 0.84]]],
    belt: [[[-29, 31, -2], 46, 5, 0.16, 0xfff0dc, [0.88, -0.46, 0.04]], [[-29, 27, 2.4], 42, 4, 0.16, 0xfff0dc, [0.9, -0.42, -0.05]]],
  };

export function weather(r: Room) {
  const still = r.flag('#carder'),
    id = r.id.split('.')[1],
    add = (mesh: T.Mesh) => r.m.group.add(mesh),
    down = new V.Vector3(...SUN).negate(),
    // Through a roof it comes down steeper than it did.
    drop = new V.Vector3(0.12, -1, -0.12);
  for (const a of (still ? settles[id] : undefined) ?? blows[id] ?? []) {
    const wind = still ? (settles[id] ? a.wind : undefined) : a.wind;
    add(falling(a.sort ?? 'lint', r.p(...a.lo), r.p(...a.hi), { n: a.n, wind, size: a.size, color: a.color ?? 0xf0ecee }).mesh);
  }
  for (const [at, long, wide, level, color, way] of (still ? clear[id] : beams[id]) ?? [])
    add(shaft(r.p(...at), way ? new V.Vector3(...way).normalize() : id === 'ermineden' && at[1] > 15 ? drop : down, long, wide, color ?? (still || (id === 'ermineden' && at[1] < 15) ? 0xffdfae : 0xdcdcf4), level, 1.5));
  // The mill breathes out here.
  if (id === 'vent') add(steam(r.p(0, 2, 0), { high: 34, wide: 8, color: 0xf0a088, n: 26, amount: 0.55 }).mesh);
}
