import { type casting, pale, steel } from './casting';
import type { Solid } from './collision';
import { finish, track } from './course';
import type { createFlora } from './flora';

// A bathing quay beside the finish. The flights descend across the course,
// so a visit and the climb back never cross the timing mat.
export function baths(
  forms: ReturnType<typeof casting>,
  plants: ReturnType<typeof createFlora>,
  solids: Solid[],
) {
  const apron = track(finish);
  const d = finish - 8.4,
    z = -d;
  const { rock, trim } = forms.at(d);
  const rise = 0.18,
    going = 0.44,
    flight = 9 * going;
  const top = apron.y,
    low = top - 18 * rise;
  const entry = apron.x + apron.width / 2;
  const first = entry + 1.9,
    second = first + flight + 1.9;
  const toe = second + flight,
    edge = toe + 4.5;
  const nickel = 0xbac8c5,
    tile = 0x317375,
    sand = 0xe4dfd3;

  function contact(x: number, y: number, at: number, width: number, height: number, depth: number) {
    solids.push({ x, y, d: -at - depth / 2, width, height, depth });
  }
  function pour(a: number, b: number, y: number, at: number, depth: number, color = sand) {
    const h = y + 135;
    rock.box((a + b) / 2, y, at, b - a, h, depth, color);
    contact((a + b) / 2, y, at, b - a, h, depth);
  }
  function socket(x: number, y: number, at: number, radius: number) {
    trim.pipe([x, y, at], [x, y + 0.023, at], radius, steel);
    trim.pipe([x, y + 0.023, at], [x, y + 0.071, at], 0.56 * radius, nickel);
    for (let i = 0; i < 3; i++) {
      const a = (i * 2 * Math.PI) / 3;
      const bx = x + radius * 0.79 * Math.cos(a),
        bz = at + radius * 0.79 * Math.sin(a);
      trim.pipe([bx, y + 0.023, bz], [bx, y + 0.03, bz], 0.009, nickel, 6);
    }
  }

  pour(entry, first, top, z, 6, pale);
  pour(first + flight, second, top - rise * 9, z, 6, pale);
  pour(toe, edge, low, z, 10.8, pale);
  for (const [start, y] of [
    [first, top],
    [second, top - 9 * rise],
  ]) {
    for (let i = 0; i < 9; i++) {
      const x = start + i * going,
        tread = y - (i + 1) * rise;
      pour(x, x + going, tread, z, 6, i % 3 ? sand : 0xe9e5db);
    }
    // Inlaid nonslip strips follow the lip, including the upper landing.
    for (let i = 0; i < 9; i++) {
      const x = start + i * going,
        tread = y - i * rise;
      trim.box(x - 0.05, tread + 0.004, z, 0.05, 0.005, 5.96, i ? 0x88908b : tile);
      trim.box(x - 0.096, tread + 0.004, z, 0.014, 0.005, 5.96, 0x88908b);
    }
    // A continuous handrail on the breakwater side. Each contact follows
    // the height of the rail above its own tread, including the returns.
    const at = z - 2.85;
    const rail = (i: number, h = 0): [number, number, number] => [
      start + i * going,
      y + 0.89 - i * rise + h,
      at,
    ];
    const last = y - 9 * rise;
    const a: [number, number, number] = [start - 0.2, y + 0.78, at];
    const b: [number, number, number] = [start + flight + 0.2, last + 0.68, at];
    trim.bend(a, rail(-0.2 / going), rail(0), 0.027, nickel);
    trim.pipe(rail(0), rail(9), 0.027, nickel);
    trim.bend(rail(9), rail(9 + 0.2 / going), b, 0.027, nickel);
    for (const [p, floor] of [
      [a, y],
      [rail(4.5), y - 5 * rise],
      [b, last],
    ] as const) {
      socket(p[0], floor, at, 0.075);
      trim.pipe([p[0], floor + 0.06, at], p, 0.027, nickel);
    }
    for (let i = 0; i < 9; i++)
      contact(start + going * (i + 0.5), rail(i + 0.5)[1] + 0.027, at, going, 1.03, 0.054);
    contact(start - 0.11, y + 0.93, at, 0.22, 0.93, 0.054);
    contact(start + flight + 0.11, last + 0.88, at, 0.22, 0.88, 0.054);

    for (const sign of [-1, 1]) {
      // Stepped cheek walls retain the dune grass. Keep the planting below
      // the sight line from the upper landing to the water.
      const at = z + sign * 4.2;
      for (let i = 0; i < 3; i++) {
        const a = start + 3 * going * i - (i ? 0 : 1.9);
        const b = start + 3 * going * (i + 1);
        const h = y + 0.34 - i * 3 * rise,
          x = (a + b) / 2;
        pour(a, b, h, at, 2.4);
        plants.meadow(x, h, at, b - a - 0.27, 2.07, 0.72);
        plants.shrub(x, h, at + sign * 0.25, i === 0 ? 0.69 : 0.42);
        if (!i && start === first && sign === 1) {
          plants.pine(x, h, at, 5.3);
          contact(x, h + 2.7, at, 0.35, 2.7, 0.35);
        }
      }
    }
  }

  // Salt-resistant timber sitting ledges recessed against the last planter.
  for (const sign of [-1, 1]) {
    const at = z + sign * 4.2;
    rock.box(toe + 0.32, low + 0.36, at, 0.64, 0.36, 2.13, sand);
    for (let j = -1; j <= 1; j++) trim.box(toe + 0.35, low + 0.403, at + 0.88 * j, 0.66, 0.047, 0.065, steel);
    for (let i = 0; i < 6; i++)
      trim.box(toe + 0.11 + i * 0.108, low + 0.45, at, 0.098, 0.047, 2.23, i % 2 ? 0xb78053 : 0xc28d5e);
    contact(toe + 0.35, low + 0.45, at, 0.64, 0.45, 2.23);
  }

  // Glazed coping tiles and a stainless-steel ladder with rolled returns.
  // Keep the central view open. Both handholds have a walkable upper rail.
  for (let i = -18; i < 18; i++)
    rock.box(edge - 0.18, low + 0.005, z + (i + 0.5) * 0.3, 0.22, 0.006, 0.292, i % 3 ? tile : 0x397f80);
  const ladder = z + 2.8;
  for (const sign of [-1, 1]) {
    const at = ladder + sign * 0.32;
    const p = (x: number, y: number): [number, number, number] => [edge + x, low + y, at];
    socket(edge - 0.58, low, at, 0.094);
    trim.pipe(p(-0.58, 0.06), p(-0.58, 0.59), 0.032, nickel);
    trim.bend(p(-0.58, 0.59), p(-0.58, 0.87), p(-0.3, 0.87), 0.032, nickel);
    trim.pipe(p(-0.3, 0.87), p(-0.06, 0.87), 0.032, nickel);
    trim.bend(p(-0.06, 0.87), p(0.22, 0.87), p(0.22, 0.59), 0.032, nickel);
    trim.pipe(p(0.22, 0.59), p(0.22, -2.65), 0.032, nickel);
    contact(edge - 0.18, low + 0.9, at, 0.84, 0.9, 0.064);
    for (const h of [-0.28, -1.52]) trim.pipe(p(0, h), p(0.22, h), 0.025, steel);
  }
  for (let i = 1; i <= 8; i++) trim.box(edge + 0.22, low - 0.29 * i, ladder, 0.098, 0.033, 0.64, nickel);
}
