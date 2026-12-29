import { type casting, pale, steel } from './casting';
import type { createFlora } from './flora';
import type { Solid } from './collision';
import { districts } from './course';
import { neighbourhood } from './neighbourhood';

type Point = [number, number, number];

// The old ferry landing still shelters passengers
// under the preserved timber eaves. Everything is dimensioned from the west gallery itself.
export function outfallWalk(
  forms: ReturnType<typeof casting>,
  plants: ReturnType<typeof createFlora>,
  solids: Solid[],
) {
  const entry = districts[districts.length - 1].start;
  const walk = neighbourhood().find((t) => t.d >= entry && t.use === 'loggia')!;
  const { x, y, dx, dy, d, width, depth } = walk;
  const { rock, trim } = forms.at(d);
  const half = width * 0.5;
  const pt = (u: number, h: number, f: number): Point => [x + u + dx * f, y + h + dy * f, -d - f];
  const teal = 0x3f575a,
    brass = 0x8d8776,
    iron = 0x213133,
    ivory = 0xeeece0,
    cedar = 0xb37441;
  function part(
    u: number,
    h: number,
    f: number,
    w: number,
    rise: number,
    len: number,
    color: number,
    stone = false,
    contact = false,
  ) {
    const [px, py, z] = pt(u, h, f);
    (stone ? rock : trim).box(px, py, z - len / 2, w, rise, len, color, dx * len, dy * len);
    if (contact) solids.push({ x: px, y: py, d: -z, width: w, height: rise, depth: len, dx, dy });
  }

  // A narrow planted trough above the walk drains over the two end piers.
  for (const side of [-1, 1]) {
    const u = side * (half - 1.46);
    part(u, 6.07, depth - 1.13, 2.26, 0.4, 1.29, pale, true, true);
    part(u, 5.92, depth + 0.152, 2.28, 0.057, 0.031, teal);
    plants.meadow(...pt(u, 6.07, depth - 0.47), 1.96, 1.02, 0.75, dy);
    for (const offset of [-0.67, 0.13, 0.61])
      plants.shrub(...pt(u + offset, 6.07, depth - 0.16), offset < 0 ? 0.82 : 1.15);
    for (const [j, l] of [1.36, 2.16, 1.87, 0.96, 1.16].entries())
      plants.vine(...pt(u + side * (j - 1.8) * 0.36, 6.09, depth + 0.16), side === 1 ? l : l * 0.67, Math.PI);
  }
  // The eaves are bolted through the end beam. Two ceramic shades sit
  // within the warm cedar baffles under the seaward brow.
  const extent = half - 2.64;
  part(0, 5.56, depth - 0.04, extent * 2, 0.12, 0.94, teal);
  part(0, 5.6, depth - 0.04, extent * 2 + 0.02, 0.04, 0.97, brass);
  const [edgeX, edgeY, edgeZ] = pt(0, 5.6, depth);
  solids.push({ x: edgeX, y: edgeY, d: -edgeZ, dx, dy, width: 2 * extent + 0.02, height: 0.24, depth: 0.93 });
  for (let i = 0; i < 6; i++) part(0, 5.44, depth + 0.015 + i * 0.14, extent * 2 - 0.12, 0.079, 0.114, cedar);
  for (const side of [-1, 1]) {
    for (const u of [side * (extent - 0.25), side * 0.85]) {
      part(u, 5.364, depth - 0.02, 0.083, 0.129, 0.903, steel);
      trim.pipe(pt(u, 4.92, depth), pt(u, 5.32, depth + 0.82), 0.046, teal);
      part(u, 5.35, depth - 0.02, 0.162, 0.51, 0.068, teal);
    }
    const pin = side * (extent - 0.78),
      f = depth + 0.46;
    const [cx, cy, cz] = pt(pin, 4.69, f);
    const axis = (height: number): Point => [cx, cy + height, cz];
    trim.pipe(axis(0.04), axis(0.76), 0.035, steel);
    trim.pipe(axis(0.62), axis(0.69), 0.127, brass);
    trim.pipe(axis(0.046), axis(0.19), 0.095, teal);
    trim.pipe(axis(-0.034), axis(0.053), 0.261, ivory, 48);
    trim.pipe(axis(-0.05), axis(-0.03), 0.272, brass, 48);
    // Frosted diffuser behind a spun brass retaining ring.
    for (let i = 0; i < 32; i++) {
      const edge = (j: number, r: number): Point => [
        cx + r * Math.cos((j * Math.PI) / 16),
        cy - 0.054,
        cz + r * Math.sin((j * Math.PI) / 16),
      ];
      trim.face(edge(i, 0.001), edge(i, 0.222), edge(i + 1, 0.222), edge(i + 1, 0.001), 0xffe4b1, 4.3, 4.3);
    }
  }
  // Narrow timber seats on the seaward side stand level on unequal piers.
  // Leave both cross aisle openings and the wide running lane clear.
  const pitch = (depth - 1.62) / 3;
  for (const bay of [0, 2]) {
    const v = 0.81 + pitch * (bay + 0.5),
      u = -half + 0.88;
    // Each half of a bench follows a separate step. The wood faces remain
    // horizontal even on the steepest section and the feet bed into the ramp.
    for (const seat of [-1, 1]) {
      const [bx, by, bz] = pt(u, 0.515, v + seat * 0.585);
      for (const sign of [-1, 1]) {
        const offset = sign * 0.395;
        const height = 0.407 + dy * offset;
        rock.box(bx, by - 0.108, bz + offset, 0.55, height + 0.04, 0.214, pale);
        trim.box(bx, by - 0.066, bz + offset, 0.7, 0.042, 0.246, iron);
        trim.box(bx - 0.38, by + 0.392, bz + offset, 0.064, 0.5, 0.082, teal);
        solids.push({
          x: bx,
          y: by - 0.067,
          d: -bz - offset - 0.122,
          width: 0.69,
          height: height + 0.075,
          depth: 0.244,
        });
      }
      for (let j = -2; j <= 2; j++)
        trim.box(bx + j * 0.134, by, bz, 0.119, 0.067, 1.138, j % 2 ? 0xc38b54 : cedar);
      for (let j = 0; j < 3; j++)
        trim.box(bx - 0.33, by + 0.165 + j * 0.13, bz, 0.041, 0.105, 1.138, j === 2 ? cedar : teal);
      solids.push({ x: bx, y: by, d: -bz - 0.569, width: 0.66, height: 0.067, depth: 1.138 });
      solids.push({ x: bx - 0.36, y: by + 0.425, d: -bz - 0.569, width: 0.102, height: 0.5, depth: 1.138 });
    }
    for (const offset of [-1.55, 1.55]) {
      part(u, 0.56, v + offset - 0.33, 0.71, 0.58, 0.66, pale, true, true);
      plants.shrub(...pt(u, 0.56, v + offset), 0.72);
      plants.meadow(...pt(u, 0.56, v + offset), 0.56, 0.54, 1.12, dy);
    }
  }
}
