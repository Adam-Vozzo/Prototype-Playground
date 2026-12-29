/** The first three rooms: where the hero wakes, the comb she climbs, and somebody else's stair. */
import type { Shapes } from '../../types';
import { bagged } from './bag';
import { combed } from './comb';
import { stairwell } from './well';
import type { Hole } from './dress';
import { c, k, onWall, type Mason, type P, type ShapeKit } from './bits';

/** Over the hollow, higher than anybody jumps from any edge of it, and beside the hole, where there is something dark behind it. */
const REEL: P = [-5.7, 12.4, 3.8];
const LITTER = [[3.4, 0.6], [4.6, 2.6], [2.6, -7], [5.2, -5.8], [8.4, 4.2], [6.2, 4.4], [9.6, -4.4], [3.2, 3.6], [10, 3], [7.6, -5.4], [2, 1.8], [10.4, -2.8]];
/** Out of the hollow one wakes in and round to the top, the way the boot goes: x, how high, z. */
const wound: P[] = [[-4.5, 3.2, 2.4], [-7.4, 3.9, 2.2], [-9, 4.8, -0.6], [-8.6, 5.7, -4.2], [-6.9, 6.3, -7.1], [-3.9, 7.1, -6.4], [-1.4, 8.5, -5.4], [0.4, 9.4, -4.7]],
  /** What stands between that way and the cut, so that one comes upon it: a ridge on the inside of the bend, over a head high. */
  ridge: P[] = [[-5.2, 8.4, 0], [-5.9, 9.8, -2.4], [-4.4, 10.9, -3.8], [-2.2, 10.4, -3.2]],
  /** And down from the top to the door, trodden in by whoever comes to look. */
  down: P[] = [[2.2, 8.5, -3.9], [5.6, 4.9, -1.8], [8.8, 1.3, 0], [10.4, -0.1, 0.3], [12, -0.1, 0.3]];
/** Nearest point of a line to (x, z): how far off it is and how high the line is there. */
function beside(line: P[], x: number, z: number) {
  let near = 1e9,
    at = 0;
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]],
      vx = b[0] - a[0],
      vz = b[2] - a[2],
      t = Math.min(1, Math.max(0, ((x - a[0]) * vx + (z - a[2]) * vz) / (vx * vx + vz * vz))),
      q = Math.hypot(x - a[0] - vx * t, z - a[2] - vz * t);
    if (q < near) (near = q), (at = a[1] + (b[1] - a[1]) * t);
  }
  return [near, at];
}
const ease = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** Height of the great heap at a point of its room: a mound, the hollow she wakes in, and a trench that winds up out of it. */
export function heapAt(x: number, z: number) {
  const d = Math.hypot(x + 2.5, z * 0.94),
    bump = (Math.sin(x * 1.7 + z * 0.9) + Math.sin(z * 2.3 - x * 0.6)) * 0.12;
  let y = 8 - Math.max(0, d - 4.4) * 0.97 + bump * Math.min(1, Math.max(0, 11 - d) / 3);
  // A cap on the north side, to look round from.
  y = Math.max(y, Math.min(9.4, 9.4 - (Math.hypot(x - 0.4, z + 4.7) - 1.6) * 0.95));
  const [rn, ry] = beside(ridge, x, z);
  y = Math.max(y, ry - Math.max(0, rn - 0.5) * 1.9);
  const [tn, ty] = beside(wound, x, z);
  // Low in the south east, so that from the door one looks past the top and over the hollow, into the light.
  y += Math.min(0, 6.3 - Math.max(0, x - 1) * 0.62 + bump - y) * ease(-2.8, -0.8, z) * ease(-0.6, 1.4, x);
  // It leans on the cloth all the way round the outside of the bend.
  y = Math.max(y, ty + 0.9 - Math.max(0, tn - 3) * 0.6 - 9 * ease(-0.5, 1.5, x));
  // Out of the sides of the hollow, steep; longer towards the east, so that one can be looked at from behind.
  const cr = Math.hypot((x + 2.9) / 1.55, z - 2.5);
  y = Math.min(y, 3.2 + Math.max(0, cr - 2) * 2.7);
  const [dn, dy] = beside(down, x, z);
  y += (dy - y) * (1 - ease(1.2, 2.8, dn));
  y = ty + (y - ty) * ease(1.25, 2.35, tn);
  // South of the door it slid down against the cloth and stopped there: no ditch between the two.
  y = Math.max(-0.12, y) + 1.15 * ease(8.7, 10.6, Math.hypot(x, z)) * ease(2.2, 4.4, z) * ease(-5, -1, x) * (1 + bump);
  return Math.max(-0.12, y);
}

/** Rope wound round a hall, coil on coil: the inside of a knot. Flat to touch. */
export function windings(m: Mason, r: ShapeKit, sides: string, o: { thick?: number; from?: number; to?: number; tint?: number; every?: number; holes?: Hole[] } = {}) {
  const t = o.thick ?? 1.6,
    from = o.from ?? 0,
    to = o.to ?? r.h - 0.6;
  for (const side of sides as unknown as Iterable<'n' | 's' | 'e' | 'w'>)
    onWall(r, m, side, (long, doors) => {
      const n = Math.round((to - from) / t),
        z = Math.max(-0.1, t * 0.52 - 0.5);
      for (let i = 0; i < n; i++) {
        if (o.every && i % o.every) continue;
        const y = from + ((i + 0.5) * (to - from)) / n,
          tint = c.shade(o.tint ?? k.hue.old, 0.72 + ((i * 7) % 5) * 0.09);
        let a = -long;
        const gaps = (o.holes ?? []).filter((q) => q[0] === side).map((q) => ({ x: (q[1] + q[2]) / 2, w: q[2] - q[1] + 0.8, y: q[3] - 0.3, h: q[4] - q[3] + 0.3 }));
        for (const q of [...[...doors, ...gaps].filter((q) => y + t * 0.6 > q.y - 0.1 && y - t * 0.6 < q.y + q.h + 0.3).sort((p, q) => p.x - q.x), { x: 1e3, w: 1.6e3 }]) {
          const b = Math.min(long, q.x - q.w / 2 - 0.35);
          if (b - a > 1) c.tube(m, [[a, y, z], [c.mix(a, b, 0.3), y + 0.12, z + 0.1], [c.mix(a, b, 0.7), y - 0.08, z + 0.06], [b, y + 0.04, z]], t * 0.52, c.deco({ tex: 'twist', tint, cell: 4 }), { n: 8, caps: b < long || a > -long });
          if (b - a > 1 && z > 0.2 && y < from + 5) m.clip((a + b) / 2, y - t / 2, (z + t * 0.35) / 2, b - a, t, z + t * 0.35, 'cloth');
          a = q.x + q.w / 2 + 0.35;
        }
      }
    });
}

const shapes: Shapes = {
  /* 24 x 28 x 24. The bag under the hole in Selvage where the sweepings go: bag.ts. Out through the cut in it, east. */
  heap(m, r) {
    bagged(m, r);
    r.mark('wake', -4.5, 3.3, 2.6, -1.67);
    r.mark('ahead', -7.4, 4.1, 2.2);
    r.mark('crook', -5.6, 3.3, 1, 0.4);
    r.mark('wake-cam', -1.5, 4.7, 3.4, 2.6);
    r.mark('lookup', -4.2, 27, 1.6);
    // Hung from the gathers of the bag, so as to be in the first picture there is: a ring, and a reel on it.
    r.mark('ring', ...REEL);
    r.mark('reel', REEL[0], REEL[1] - 0.8, REEL[2]);
    r.mark('summit', 0.4, 9.4, -4.7, Math.PI * 0.36);
    for (const [x, z] of [[-9, -1], [-6.7, -6.9], [0.4, -4.7], [4, -2.7], [10.6, 0.3]]) r.mark('farthing', x, heapAt(x, z), z);
    r.mark('nib', 8.6, heapAt(8.6, 4), 4);
    // Half way down to the door, and lint on the slopes round it: near enough to come when one has the pin, too far to be had in passing.
    r.mark('magpie', 6.6, heapAt(6.6, -1.2), -1.2);
    for (const [x, z] of LITTER) r.mark('litter', x, heapAt(x, z) + 0.15, z);
    // Where the boot goes: along the trench to the top, and a little way down towards the door.
    for (const [x, , z] of [...wound, [2.4, 0, -3.9]] as P[]) r.mark('boot', x, heapAt(x, z), z, Math.PI / 2);
  },

  /* 28 x 24 x 40. A comb that broke in two: comb.ts. In at the west, z 6.3, y 0. Out at the south, y 12. */
  combings: combed,

  /* 28 x 40 x 28. A stairwell in a house for somebody twenty times her size: well.ts. In at the bottom, north west; out at the top, north east. */
  stair: stairwell,
};
export default shapes;
