import { type casting, pale, steel } from './casting';
import * as T from 'three';
import type { Solid } from './collision';
import type { createFlora } from './flora';

type Point = [number, number, number];
type Block = (
  x: number,
  y: number,
  d: number,
  width: number,
  h: number,
  depth: number,
  color?: number,
  dx?: number,
  dy?: number,
) => void;

// The sealed upstream end faces down the course, towards negative world Z.
// A small propagation room occupies the depth behind the entrance.
export function headhouse(
  forms: ReturnType<typeof casting>,
  block: Block,
  plants: ReturnType<typeof createFlora>,
  scene: T.Scene,
  solids: Solid[],
) {
  const { trim, wood } = forms.at(-8);
  const cast = 0xcdd1ca,
    iron = 0x243537,
    nickel = 0x9caaa5;
  block(0, 0, -14.8, 7.4, 141.9, 6.8, cast);
  block(0, 0.84, -14.8, 6.58, 0.84, 0.39, cast);
  block(0, 4.1, -14.8, 6.58, 0.72, 0.39, pale);
  block(0, 4.1, -8.49, 6.58, 0.81, 0.49, cast);
  solids.push({ x: 0, d: -8.19, y: 3.29, width: 6.58, height: 3.29, depth: 0.15 });
  solids.push({ x: 0, d: -14.65, y: 3.38, width: 6.58, height: 2.54, depth: 0.1 });
  block(0, 4.68, -14.95, 8.76, 0.58, 8.55, pale);
  block(0, 5.32, -14.5, 6.85, 0.64, 4.62, cast);
  plants.meadow(0, 4.68, 7.84, 8.32, 2.56, 0.65);
  plants.shrub(-2.76, 4.68, 6.96, 0.9);

  // Light passes through both elevations. The bench, shelves and plants
  // have real depth even at grazing angles along the shopfront.
  const glazing = new T.MeshStandardMaterial({
    roughness: 0.16,
    metalness: 0.26,
    transparent: true,
    color: 0x98b5bc,
    opacity: 0.18,
    depthWrite: false,
    side: T.DoubleSide,
  });
  const pane = (z: number, top: number, bottom: number) => {
    const sheet = new T.Mesh(new T.PlaneGeometry(6.58, top - bottom), glazing);
    sheet.position.set(0, (top + bottom) / 2, z);
    scene.add(sheet);
    for (const level of [top - 0.047, 2.35, bottom + 0.055]) {
      trim.box(0, level + 0.043, z, 6.58, 0.086, 0.13, iron);
      trim.box(0, level + 0.02, z - 0.07, 6.58, 0.026, 0.013, nickel);
    }
    for (const x of [-3.26, -2.25, -1.15, -0.05, 1.05, 2.15, 3.26])
      trim.box(x, top, z, 0.059, top - bottom, 0.114, 0x40514c);
  };
  pane(8.11, 3.29, 0);
  pane(14.6, 3.38, 0.84);
  for (const [x, w] of [
    [-1.67, 3.24],
    [2.17, 2.24],
  ]) {
    block(x, 0.48, -8.24, w, 0.48, 0.24, cast);
    trim.box(x, 0.52, 8.109, w, 0.04, 0.31, nickel);
  }
  // One inward-opening leaf with a kick plate and through-glass pull.
  for (const x of [0.027, 0.973]) trim.box(x, 2.307, 8.101, 0.054, 2.213, 0.15, steel);
  trim.box(0.5, 2.306, 8.102, 0.893, 0.058, 0.143, steel);
  trim.box(0.5, 0.238, 8.102, 0.893, 0.144, 0.143, 0x8d918b);
  for (const level of [0.87, 1.33]) {
    trim.pipe([0.155, level, 8.01], [0.155, level, 8.14], 0.014, nickel);
    trim.pipe([0.155, level, 8.08], [0.155, level, 8.115], 0.033, steel);
  }
  trim.pipe([0.155, 0.82, 8.009], [0.155, 1.38, 8.009], 0.018, nickel);
  const beds: Point[] = [];
  for (const [x, w, z] of [
    [-1.46, 2.68, 9.2],
    [2.13, 1.62, 9.56],
    [-0.68, 4.5, 13.72],
  ]) {
    for (const u of [x - w / 2 + 0.07, x + w / 2 - 0.07])
      for (const v of [z - 0.316, z + 0.316]) trim.box(u, 0.928, v, 0.046, 0.928, 0.046, steel);
    for (const level of [0.29, 0.96]) {
      for (const v of [z - 0.316, z + 0.316]) trim.box(x, level - 0.032, v, w, 0.052, 0.046, steel);
      for (let i = 0; i < 5; i++) wood.box(x, level, z + (i - 2) * 0.15, w, 0.032, 0.141, 0xa6815c);
    }
    for (let k = 0; k < Math.floor(w / 0.54); k++) {
      const u = x - w * 0.5 + 0.32 + k * 0.54,
        v = z + 0.12 * Math.sin(k * 4);
      const size = 0.14 + 0.04 * Math.sin(k * 2 + v);
      // A tapered pot has a rolled lip, a soil line and a planted crown.
      const profile = [
        [0.71, 0],
        [0.74, 0.04],
        [0.94, 1.06],
        [1, 1.1],
        [1, 1.26],
        [0.89, 1.26],
        [0.88, 1.07],
      ];
      const pot = new T.LatheGeometry(
        profile.map(([r, h]) => new T.Vector2(r * size, h * size)),
        40,
      );
      pot.translate(u, 0.96, v);
      trim.add(pot, k % 3 ? 0xa55739 : 0xc28a63, 0.92, 0.22);
      const top = 0.96 + size * 1.12;
      trim.pipe([u, top - 0.014, v], [u, top, v], 0.883 * size, 0x433d2f, 40);
      beds.push([u, top, v]);
      if (k % 2 === 0) trim.box(u + size * 0.40, top + 0.09, v - size * 0.38, 0.035, 0.131, 0.003, 0xdcd8b6);
    }
    // Trays stored below the bench leave room for an apron and tools.
    for (let j = 0; j < (z < 9.5 ? 2 : z > 11 ? 5 : 3); j++) {
      trim.box(x - w / 2 + 0.4, 0.382 + 0.047 * j, z, 0.64, 0.091, 0.49, 0x515f53);
      trim.box(x - w / 2 + 0.4, 0.397 + 0.047 * j, z, 0.661, 0.02, 0.511, 0x707965);
    }
    for (const u of [x - w * 0.39, x + w * 0.39]) trim.pipe([u, 2.66, z], [u, 4.11, z], 0.009, steel, 12);
    trim.box(x, 2.676, z, w, 0.095, 0.188, steel);
    trim.box(x, 2.583, z, w - 0.092, 0.045, 0.126, 0xffedcd, 0, 0, 2);
  }

  for (const side of [-1, 1]) {
    // Recessed air intakes sit between the jambs under the planted parapets.
    const wing = side * 7.51;
    block(side * 3.81, 4.1, -14.72, 1.04, 146, 8.23, pale);
    block(wing, 2.84, -14.2, 6.36, 145, 6.51, cast);
    block(wing, 3.23, -14.32, 6.36, 0.39, 7.14, pale);
    block(wing, 0.62, -8, 6.36, 142, 0.66, pale);
    block(side * 10.56, 3.56, -14.53, 0.62, 146, 7.83, cast);
    trim.box(wing, 2.8, 7.695, 5.72, 2.15, 0.09, iron);
    for (let i = 0; i < 11; i++) {
      trim.box(wing, 0.75 + i * 0.19, 7.62, 5.67, 0.061, 0.17, steel, 0, 0.088);
    }
    for (const offset of [-1.42, 0, 1.42]) trim.box(wing + offset, 2.86, 7.555, 0.062, 2.26, 0.12, nickel);
    plants.meadow(wing, 3.23, 10.75, 5.11, 6.78, 0.32);
    plants.shrub(wing - 0.3, 3.23, 7.93, side > 0 ? 1.08 : 0.54);

    // Twin drains return to the pressure shell beneath the canopy.
    const x = side * 3.06;
    block(x, 3.29, -8.105, 0.46, 3.29, 0.245, cast);
    const point = (y: number, z = 7.744): Point => [x, y, z];
    trim.pipe(point(-0.07), point(3.4), 0.105, steel);
    trim.bend(point(3.4), point(3.63), point(3.63, 8.08), 0.105, steel);
    for (const y of [0.17, 1.8, 3.25]) {
      trim.pipe(point(y), point(y + 0.1), 0.129, nickel);
      trim.box(x, y + 0.086, 7.852, 0.36, 0.072, 0.159, steel);
    }
    const lamp = side * 1.42;
    trim.box(lamp, 4.13, 6.92, 1.78, 0.15, 0.28, steel);
    trim.face(
      [lamp - 0.79, 3.986, 6.779],
      [lamp - 0.79, 4.056, 6.779],
      [lamp + 0.79, 4.056, 6.779],
      [lamp + 0.79, 3.986, 6.779],
      0xffdaa3,
      6,
      6,
    );
  }
  // Defer this new planting until the existing neighbourhoods have drawn
  // their variations from the shared seeded source.
  return () => beds.forEach(([u, h, v], i) => plants.shrub(u, h, v, 0.18 + 0.39 * Math.cos(i * 1.79) ** 2));
}
