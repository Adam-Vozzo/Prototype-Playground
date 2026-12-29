import { type casting, pale, steel } from './casting';
import type { Solid } from './collision';
import { finish, slabs } from './course';
import type { createFlora } from './flora';

type Point = [number, number, number];
type Batch = ReturnType<ReturnType<typeof casting>['at']>;
const limestone = 0xd3d4c9,
  shadow = 0x667878,
  iron = 0x24383b,
  zinc = 0x98aaa8,
  oxide = 0xd36739;

// Open spandrels let the headlands show through the high races. The arch
// thickens towards the springings and seats inside each pier at both ends.
function span({ rock }: Batch, x: number, y: number, d: number, length: number) {
  const rise = length * 0.32;
  const curve = (u: number) => y - 3.2 - rise * (2 * u - 1) ** 2;
  const edge = (u: number, side: number, under: boolean): Point => [
    x + side * 3.2,
    curve(u) - (under ? 2.45 + 3.6 * (2 * u - 1) ** 2 : 0),
    -d - length * u,
  ];
  for (let i = 0; i < 24; i++) {
    const a = i / 24,
      b = (i + 1) / 24;
    const upper = edge(a, 1, false),
      lower = edge(a, 1, true);
    const farUpper = edge(b, 1, false),
      farLower = edge(b, 1, true);
    const left = edge(a, -1, false),
      bottom = edge(a, -1, true);
    const farLeft = edge(b, -1, false),
      farBottom = edge(b, -1, true);
    rock.face(lower, farLower, farUpper, upper, pale, 0.74, 1);
    rock.face(farBottom, bottom, left, farLeft, pale, 0.74, 1);
    rock.face(left, upper, farUpper, farLeft, limestone, 0.64, 0.64);
    rock.face(lower, bottom, farBottom, farLower, shadow, 0.46, 0.46);
  }
  for (const i of [1, 2, 3, 7, 8, 9]) {
    const u = i / 10;
    rock.box(x, y - 2.7, -d - u * length, 5.3, y - 1.9 - curve(u), 1.15, limestone);
  }
}

// Paired hoists above the intake slots. The long vertical recess is in
// permanent shade beneath the two projecting maintenance galleries.
function intake({ rock, trim }: Batch, x: number, y: number, d: number, lift: number) {
  const top = y + lift;
  rock.box(x, top - 7, -d, 12, top + 133, 16, shadow, 0, 0, 0.23);
  for (const s of [-1, 1]) {
    rock.box(x, top, -d + 7.1 * s, 16, top + 140, 3, pale, 0, 0, 0.29);
    trim.box(x, top + 0.45, -d + 7.1 * s, 16.6, 0.45, 3.4, zinc);
    for (const f of [-1, 1]) {
      const ax = x + f * 6.4;
      trim.box(ax, top - 3, -d + 4.3 * s, 0.69, lift, 0.9, iron);
      trim.box(ax, top - 3, -d + 4.3 * s, 0.81, 5.1, 0.99, oxide);
    }
  }
  for (const h of [top - 1.2, top - 7.5]) {
    rock.box(x, h, -d, 14.7, 1.14, 11.8, pale);
    trim.box(x, h - 1.14, -d, 13.2, 0.63, 11.6, iron);
  }
  trim.box(x, top + 1.6, -d, 8, 2.8, 5.9, steel);
  trim.box(x, top + 2, -d, 9, 0.4, 6.8, zinc);
}

// An expansion chamber at the head of the penstocks, with a deep ring
// gallery and raking struts carrying the oversailing outer drum.
function surge({ rock, trim }: Batch, x: number, y: number, d: number, lift: number) {
  const top = y + lift;
  rock.box(x, y + 3, -d, 14, y + 143, 16, shadow, 0, 0, 0.25);
  for (const s of [-1, 1]) {
    rock.box(x, y + 3, -d + s * 5.85, 16.4, y + 143, 3.25, pale, 0, 0, 0.27);
    const ax = x - Math.sign(x) * 7.25;
    trim.box(ax, y + 3, -d + s * 1.9, 0.95, y + 135, 1.1, iron);
    trim.box(ax, y + 1, -d + s * 1.9, 1.06, 6, 1.23, oxide);
  }
  for (let j = 0; j < 4; j++) {
    const h = y - 8 - j * 17;
    rock.box(x, h, -d, 18, 1.15, 8.6, limestone);
    trim.box(x, h - 1.15, -d, 16.6, 0.65, 8.55, iron);
  }
  rock.box(x, y + 4, -d, 17.6, 1, 17, pale);
  const drum = (a: number, b: number, r: number, color: number) =>
    trim.pipe([x, a, -d], [x, b, -d], r, color, 32);
  drum(y + 4, top - 10, 4.7, shadow);
  drum(top - 10, top - 8.7, 9.8, steel);
  drum(top - 8.7, top - 3.3, 9.5, limestone);
  drum(top - 3.3, top - 1, 8.7, iron);
  drum(top - 1, top, 10.1, pale);
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    const p = (r: number, h: number): Point => [x + r * Math.cos(a), h, -d + r * Math.sin(a)];
    trim.pipe(p(9.1, top - 3.45), p(9.1, top - 0.8), 0.24, zinc, 6);
    if (i % 2) continue;
    trim.pipe(p(4.55, y + 3.8), p(4.55, top - 9.6), 0.72, limestone, 8);
    trim.pipe(p(4.55, top - 16), p(8.6, top - 9.8), 0.65, limestone, 8);
  }
  drum(top, top + 1.8, 3.8, zinc);
  drum(top + 1.8, top + 2.25, 4.1, steel);
  trim.box(x, top + 10, -d, 0.37, 8, 0.37, iron);
  trim.box(x, top + 6.2, -d, 0.51, 4, 0.51, oxide);
  trim.box(x, top + 7.5, -d, 3.6, 0.24, 0.28, steel);
  trim.box(x, top + 8.7, -d, 2.3, 0.24, 0.28, steel);
}

function penstocks({ rock, trim }: Batch, x: number, y: number, d: number) {
  const run = 58,
    drop = 65;
  for (const s of [-1, 1]) {
    const p = (u: number): Point => [x + s * 3.35, y - 2 - drop * u, -d - 4 - run * u];
    trim.pipe(p(0), p(1), 2.67, zinc, 16);
    for (let i = 1; i <= 7; i++) trim.pipe(p(i / 8 - 0.005), p(i / 8 + 0.005), 2.97, steel, 16);
  }
  for (const u of [0.25, 0.5, 0.75]) {
    const h = y - drop * u - 5.7,
      z = -d - 4 - run * u;
    const slope = (3.2 * drop) / run;
    rock.box(x, h + slope / 2, z, 13.7, 2.2, 3.2, pale, 0, -slope);
    rock.box(x, h - 0.6, z, 8.4, h + 138, 2.6, limestone, 0, 0, 0.28);
  }
  const z = -d - 69,
    h = y - drop + 8;
  rock.box(x, h, z, 19, h + 140, 19, shadow, 0, 0, 0.27);
  for (let i = -2; i <= 2; i++) rock.box(x, h, z + i * 4, 21, h + 140, 1.55, pale, 0, 0, 0.28);
  trim.box(x, h + 1.9, z, 18.95, 1.9, 18.95, iron);
  rock.box(x, h + 3, z, 22, 1.1, 20, pale);
  for (const s of [-1, 1]) {
    trim.box(x + s * 5.7, h + 3.85, z, 2.6, 0.85, 17, steel);
    trim.box(x + s * 5.7, h + 4.25, z, 3.1, 0.4, 17.5, zinc);
  }
}

// The west hall lifts turbine parts directly out of barges. Keep the bay
// between the two cantilevers open all the way back over the service roof.
function gantry({ rock, trim }: Batch, x: number, y: number, z: number) {
  for (const s of [-1, 1]) {
    const a = x + s * 6.65;
    rock.box(a, y, z, 5, y + 140, 8, pale, 0, 0, 0.27);
    rock.box(a, y - 4, z, 5.65, y + 134, 1.62, limestone, 0, 0, 0.31);
    trim.box(a, y + 2.6, z, 5.3, 2.6, 8.3, steel);
    trim.box(a, y + 3.9, z, 6, 1.3, 9, pale);
    for (const face of [-1, 1]) {
      trim.box(a, y - 1, z + face * 4, 2.55, 14, 0.75, oxide);
      const reach = face === 1 ? 13 : 23;
      trim.pipe([a, y - 22, z + face * 3], [a, y - 4.6, z + face * reach], 0.85, steel, 8);
    }
    trim.box(a, y - 3, z - 12, 2.1, 2.1, 54, steel);
    trim.box(a, y - 2.6, z - 12, 2.4, 0.4, 54, oxide);
  }
  for (const h of [y - 36, y - 77]) rock.box(x, h, z, 13, 2.5, 7, limestone);
  for (const end of [14, -38]) trim.box(x, y - 2.8, z + end, 15.8, 2.4, 1.78, steel);
  const hoist = z - 31;
  trim.box(x, y - 1.3, hoist, 15.9, 1.4, 4, steel);
  trim.box(x, y + 0.25, hoist, 8, 1.6, 3, oxide);
  for (const s of [-1, 1]) trim.box(x + s * 2, y - 2.6, hoist, 0.34, 14.6, 0.34, steel);
  trim.box(x, y - 17, hoist, 6.4, 1.68, 1.5, oxide);
  trim.box(x, y - 18.65, hoist, 8.6, 0.55, 1.83, iron);
}

export function horizon(
  forms: ReturnType<typeof casting>,
  plants: ReturnType<typeof createFlora>,
  solids: Solid[],
) {
  // The outer retaining walls can project 125 m from the course centre
  // (70 m to the reservoirs, another 42 m to the wall, 13 m half-width).
  // Reserve their full reach even if they haven't been cast yet.
  function race(side: number, start: number, end: number, y: number, count: number) {
    let bank = 125 + Math.max(...slabs.map((s) => side * s.x));
    for (const s of solids) {
      if (s.d + s.depth < start - 9 || s.d > end + (side < 0 ? 123 : 79)) continue;
      bank = Math.max(bank, side * s.x + Math.max(0, side * (s.dx ?? 0) * s.depth) + s.width / 2);
    }
    const x = side * (bank + 14);
    // Separate upstream batches keep these distant spans out of the much
    // denser street meshes' culling bounds.
    const batch = forms.at(side < 0 ? -90 : -135);
    const { rock, trim } = batch;
    const step = (end - start) / count,
      mid = -(start + end) / 2;
    rock.box(x, y, mid, 8.7, 3.25, end - start, limestone, 0, 0, 0.43);
    trim.box(x, y + 0.67, mid, 9.05, 0.67, end - start, iron);
    rock.box(x, y + 1.64, mid, 9.6, 0.97, end - start, pale);
    const rail = x - side * 4.43;
    trim.box(rail, y + 3, mid, 0.19, 0.21, end - start, steel);
    for (let i = 0; i < count; i++) {
      const d = start + step * i;
      span(batch, x, y, d, step);
      for (let j = 0; j < 12; j++) trim.box(rail, y + 2.92, -d - (j * step) / 12, 0.18, 1.3, 0.21, steel);
      if (!i) continue;
      rock.box(x, y - 3, -d, 8.4, y + 137, 6.6, limestone, 0, 0, 0.24);
      rock.box(x, y - 3.6, -d, 9.3, y + 136, 2.1, pale, 0, 0, 0.33);
      rock.box(x, y - 0.92, -d, 10.8, 2.9, 8.3, pale);
      if (i % 2) {
        rock.box(x, y + 2.6, -d, 12.1, 1.14, 7.4, pale);
        plants.shrub(x - side * 3.9, y + 2.6, -d + 1.55, 3.25);
        plants.shrub(x - side * 3.3, y + 2.6, -d - 1.2, 2.15);
        plants.vine(x - side * 4.9, y + 2.6, -d + 3.7, 4.3);
      }
    }
    intake(batch, x, y, start, side < 0 ? 19 : 31);
    surge(batch, x, y, end, side < 0 ? 33 : 35);
    penstocks(batch, x, y, end);
    if (side < 0) gantry(batch, x, y - 19, -end - 84);
  }
  race(-1, -31, 281, 13, 4);
  race(1, 47, finish - 109, -16, 5);
}
