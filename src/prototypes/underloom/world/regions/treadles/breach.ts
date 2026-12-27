/**
 * Where the last step went down through the mill's wall, and took a piece of the wall with it. First Sump and Crank Hall each build their half of it, from
 * the same stones, so whatever one of them leaves open the other does too.
 *
 * It is a wall as thick as a tram is wide. On either side the courses still stand on the floor, each shorter than the one under it was; across the top
 * lie the two stones that held, and the buttress they were laid for goes on up from there.
 */
import type { ShapeKit } from '../../types';
import { half } from '../../hollow';
import { chance, k, shade, tilted, type Coat, type Mason, type P } from './bed';

/** What the mill is built of: stones so big that a wall of them has no pattern, only joints. */
export const mill: Coat = { ...k.floor, tex: 'boneplaster', tint: 0x74867a, foot: 0, cell: 3 };

/**
 * One stone, its face worn round at the edges. x and y as in a wall one looks at, `front` how far its face stands out towards you, `back` where it ends.
 * It has no back.
 */
export function block(m: Mason, x0: number, x1: number, y0: number, y1: number, back: number, front: number, coat: Coat, worn = 0.22) {
  const c = chance(m, x0, y0, back + front, 7),
    ring = (z: number, k_: number): P[] => [[x0 + k_, y0 + k_, z], [x1 - k_, y0 + k_, z], [x1 - k_, y1 - k_, z], [x0 + k_, y1 - k_, z]],
    [far, near] = [ring(back, 0), ring(front - worn, 0)],
    // No corner is as round as the next.
    face = ring(front, worn).map(([x, y, z], i): P => [x + (i % 3 ? -1 : 1) * c() * worn * 1.6, y + (i < 2 ? 1 : -1) * c() * worn * 1.2, z - c() * worn * 0.4]);
  m.quad(face[0], face[1], face[2], face[3], coat);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    m.quad(far[i], far[j], near[j], near[i], coat);
    m.quad(near[i], near[j], face[j], face[i], { ...coat, tint: shade(coat.tint ?? 0xffffff, i === 2 ? 1.28 : 1.1), cell: 99 });
  }
}

/**
 * The stones beside the opening, as one walks from the Sump into the Hall: from the floor up on the left, and down again on the right. Where each of them ends
 * inside, and how high it is, the plan's `outline` says; here is where it ends in the wall, and how much further out it stands than the rest.
 */
const STONES: [out: number, more: number][] = [
  // The left side stands: it is what the stair in the Hall leans on.
  [-6.3, 0.3],
  [-5.8, 0.05],
  [-6.2, 0.16],
  [-5.7, -0.05],
  // The right side went with the step, and leans in further up.
  [5.5, -0.04],
  [5.95, 0.18],
  [5.6, 0],
  [5.9, 0.24],
];
/** What lies over it: from, to, foot, top. */
const OVER: [number, number, number, number, number][] = [
  [-6.4, 0.7, 8.9, 11.2, 0.22],
  [0.7, 5.9, 8.9, 11.2, 0.08],
  [-3.6, 3.4, 11.2, 12.8, -0.2],
];
/** How far the stones stand out of the face the two rooms share. */
export const PROUD = 2;

/** Its half in this room. `down` is how far below the sill the floor is, `up` where the buttress over it ends, above the sill. */
export function breach(m: Mason, r: ShapeKit, id: string, o: { down?: number; up: number; pier: { wide: number; out: number; coat: Coat; at: number } }) {
  const q = r.doors[id],
    { side } = half(r, id),
    down = o.down ?? 0;
  m.at(q.at[0], q.at[1], q.at[2], q.yaw, () => {
    // In here one looks at the wall from inside the room: z out of it. Left and right change places between the two rooms.
    const lay = ([a, e, y0, y1, more]: (typeof OVER)[number]) => {
      const [x0, x1] = [a, e].map((x) => -x * side).sort((p, n) => p - n);
      block(m, x0, x1, y0, y1, 0, PROUD + more, { ...mill, tint: shade(mill.tint!, 0.94 + ((Math.abs(a * 7 + y1 * 3) % 1) * 0.16)) });
    };
    const line = q.plan.outline!.map(([x, y]) => [(x * q.wide) / 2, y * q.high]);
    STONES.forEach(([e, more], i) => {
      const [[x, a], [, b]] = [line[i * 2], line[i * 2 + 1]];
      lay([x, e, Math.min(a, b) || -0.1, Math.max(a, b), more]);
    });
    // Below the sill the courses go on, down to whatever this room stands on.
    if (down) for (const [a, e] of [[-3.6, -6.5], [3.6, 5.95]]) lay([a, e, -down - 0.1, -0.02, 0.36]);
    for (const s of OVER) lay(s);
    const { wide, out, coat, at } = o.pier;
    m.box(at * -side, 12.8, 0.6 + out / 2, wide, o.up - 12.8, out, coat, 'b');
  });
}

/** One of its stones that came down: half in the silt. */
export function fallen(m: Mason, x: number, y: number, z: number, w: number, h: number, d: number, yaw: number, pitch: number, roll: number) {
  tilted(m, x, y, z, yaw, pitch, roll, () => {
    block(m, -w / 2, w / 2, 0, h, 0, d / 2, mill);
    m.at(0, 0, 0, Math.PI, () => block(m, -w / 2, w / 2, 0, h, 0, d / 2, mill));
  });
}
