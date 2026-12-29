import { type casting, pale, steel } from './casting';
import type { createFlora } from './flora';
import type { Solid } from './collision';
import type { Terrace } from './neighbourhood';
import { districts, walls } from './course';
import { deck } from './apron';

type Point = [number, number, number];
const slate = 0x617579,
  iron = 0x253638,
  zinc = 0xb3bdb3;

// The clerestory usually follows the running surface. Beside a wall run
// it stays level with the pump gantry as the lower route drops away.
export function gallery(
  t: Terrace,
  forms: ReturnType<typeof casting>,
  plants: ReturnType<typeof createFlora>,
  solids: Solid[],
) {
  const { x, d, depth, width, dx, side } = t;
  const wall = walls.find((w) => d === w.lip - 3);
  const y = wall ? wall.y + 4.83 - 5.67 : t.y;
  const dy = wall ? 0 : t.dy;
  const { rock, trim } = forms.at(d);
  const half = width / 2,
    axis = half - 0.58;
  const count = Math.max(2, Math.round(depth / 5));
  const pitch = (depth - 1.62) / count;
  const district = districts.find((z) => d >= z.start && d < z.end);
  const screen = district?.kind === 'intake' ? side > 0 : Math.abs(t.dy) > 0.21;
  const opening = Math.min(half - 3.1, screen ? 2.75 : 1.68);
  const roof = deck(forms, { ...t, y: y + 5.67, dy, start: d, end: d + depth, step: false });
  const pt = (u: number, h: number, f: number): Point => [x + u + dx * f, y + h + dy * f, -d - f];
  const grade = (f: number) => t.y - y + (t.dy - dy) * f;
  const foot = (u: number, h: number, f: number): Point => pt(u, h + grade(f), f);
  const touch = (u: number, h: number, f: number, w: number, rise: number, n: number) => {
    const [px, py, z] = pt(u, h, f);
    solids.push({ x: px, y: py, d: -z, width: w, height: rise, depth: n, dx, dy });
  };
  function part(
    u: number,
    h: number,
    f: number,
    w: number,
    rise: number,
    n: number,
    color: number,
    concrete = false,
  ) {
    const [px, py, z] = pt(u, h, f);
    (concrete ? rock : trim).box(px, py, z - n / 2, w, rise, n, color, n * dx, n * dy);
  }

  // Quarter-ellipse haunches spring from the inside arrises of the two
  // piers. Unroll the underside by arc length, with normals corrected for
  // the street's shear so the sunlight never breaks across a rib.
  function beam(f: number) {
    const spring = axis - 0.395;
    const radius = screen ? 2.1 : 1.6,
      rise = wall ? 1.02 : screen ? 1.37 : 1.11;
    const cap = 5.15,
      soffit = 4.65;
    const path = [];
    for (const e of [-1, 1]) {
      for (let j = 0; j <= 24; j++) {
        const a = (Math.PI / 48) * (e < 0 ? j : 24 - j);
        const u = e * (spring - radius * (1 - Math.cos(a)));
        const v = soffit - rise * (1 - Math.sin(a));
        const nx = (-e * Math.cos(a)) / radius,
          ny = -Math.sin(a) / rise;
        const nz = dx * nx + dy * ny,
          r = Math.hypot(nx, ny, nz);
        const normal: Point = [nx / r, ny / r, nz / r];
        path.push({ u, v, normal });
      }
    }
    let length = 0;
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1],
        b = path[i];
      const next = length + Math.hypot(a.u - b.u, a.v - b.v);
      const far = f + 0.84;
      rock.face(
        pt(a.u, a.v, f),
        pt(b.u, b.v, f),
        pt(b.u, cap, f),
        pt(a.u, cap, f),
        pale,
        1,
        1,
        undefined,
        [a.u, a.v, b.u, b.v, b.u, cap, a.u, cap].map((v) => v / 3.15),
      );
      rock.face(
        pt(b.u, b.v, far),
        pt(a.u, a.v, far),
        pt(a.u, cap, far),
        pt(b.u, cap, far),
        pale,
        1,
        1,
        undefined,
        [b.u, b.v, a.u, a.v, a.u, cap, b.u, cap].map((v) => v / 3.15),
      );
      rock.face(
        pt(a.u, a.v, far),
        pt(b.u, b.v, far),
        pt(b.u, b.v, f),
        pt(a.u, a.v, f),
        pale,
        1,
        1,
        [a.normal, b.normal, b.normal, a.normal],
        [length, 0, next, 0, next, 0.84, length, 0.84].map((v) => v / 3.15),
      );
      if (i === 25 || i % 4 === (i < 25 ? 0 : 1)) {
        const left = path[i === 25 ? i - 1 : i - 4];
        touch((left.u + b.u) / 2, cap, f, b.u - left.u, cap - Math.min(left.v, b.v), 0.84);
      }
      length = next;
    }
    // The complete upper face is covered by the deck and cross walk.
  }

  function pier(u: number, f: number, light: boolean) {
    // The top meets the beam while the bottom meets the pitched shoe.
    // Keep these two planes independent, including on the tall end piers.
    function upright(a: number, z: number, width: number, length: number, color: number, metal = false) {
      const path = [
        [a - width / 2, z],
        [a + width / 2, z],
        [a + width / 2, z + length],
        [a - width / 2, z + length],
      ];
      for (let i = 0; i < 4; i++) {
        const [b, g] = path[i],
          [c, h] = path[(i + 1) % 4];
        (metal ? trim : rock).face(
          foot(b, 0.184, g),
          foot(c, 0.184, h),
          pt(c, 5.15, h),
          pt(b, 5.15, g),
          color,
          metal ? 0.73 : 1,
        );
      }
    }
    function fitting(
      h: number,
      z: number,
      w: number,
      height: number,
      length: number,
      color: number,
      stone = false,
    ) {
      const [px, py, pz] = foot(u, h, z);
      (stone ? rock : trim).box(px, py, pz - length / 2, w, height, length, color, length * dx, length * t.dy);
    }
    // Side cheeks wrap a recessed, powder-coated vertical insert. Feet
    // step out twice around a compression joint, below the running line.
    fitting(0.154, f - 0.049, 0.9, 0.165, 0.938, slate, true);
    fitting(0.184, f - 0.017, 0.81, 0.03, 0.874, iron);
    upright(u, f + 0.071, 0.79, 0.698, pale);
    for (const sign of [-1, 1]) {
      const start = sign < 0 ? f : f + 0.769;
      for (const edge of [-1, 1]) upright(u + edge * 0.245, start, 0.3, 0.071, pale);
      upright(u, start + 0.019, 0.19, 0.033, steel, true);
      if (light) {
        const front = sign < 0 ? f - 0.012 : f + 0.788;
        fitting(2.69, front, 0.159, 1.07, 0.064, iron);
        const q = (a: number, h: number): Point => foot(u - sign * a, h, sign < 0 ? f - 0.013 : f + 0.853);
        trim.face(q(-0.041, 1.69), q(0.041, 1.69), q(0.041, 2.62), q(-0.041, 2.62), 0xffdcad, 4.4, 4.4);
        for (const h of [1.67, 2.671]) fitting(h, front - 0.006, 0.129, 0.035, 0.076, zinc);
      }
    }
    const [px, py, z] = foot(u, 0.184, f - 0.049);
    solids.push({ x: px, y: py, d: -z, width: 0.9, height: 0.19, depth: 0.938, dx, dy: t.dy });
    touch(u, 5.15, f, 0.79, 4.966 - Math.min(grade(f), grade(f + 0.84)), 0.84);
  }

  for (let i = 0; i <= count; i++) {
    const f = 0.39 + i * pitch;
    for (const e of [-1, 1]) pier(e * axis, f, i === 0 || i === count || e === side);
    beam(f);
    // Cast the first and last walks right to the drip edge. Intermediate
    // walks cross the slot immediately above their supporting beams.
    const start = i === 0 ? 0 : f;
    const length = i === count || i === 0 ? 1.23 : 0.84;
    part(0, 5.62, start, 2 * opening, 0.47, length, pale, true);
    touch(0, 5.62, start, 2 * opening, 0.47, length);
    if (i === count) continue;
    const clear = pitch - 0.84;
    // In a walking line the clear span never exceeds the foot diameter,
    // even when a different seed lengthens the final bay.
    const n = Math.ceil(clear / (screen ? 0.42 : 0.61)) - 1;
    const spacing = clear / (n + 1);
    const lip = screen ? 0.116 : 0.155;
    const drop = screen ? 0.24 : 0.175;
    // The side rails sit in a ledge beneath the folded steel sun blades.
    for (const edge of [-1, 1]) {
      part(edge * (opening - 0.021), 5.64, f + 0.84 + 0.012, 0.042, 0.477, clear - 0.024, iron);
      part(edge * (opening - 0.077), 5.543 - drop, f + 0.84 + 0.012, 0.112, 0.05, clear - 0.024, slate);
    }
    for (let j = 1; j <= n; j++) {
      const z = f + 0.84 + j * spacing;
      const span = 2 * opening - 0.084;
      part(0, 5.595, z - lip / 2, span, 0.036, lip, screen ? zinc : slate);
      part(0, 5.559, z - 0.019, span, drop, 0.038, steel);
      part(0, 5.559 - drop, z - 0.041, span, 0.016, 0.082, slate);
      touch(0, 5.595, z - lip / 2, 2 * opening, drop + 0.052, lip);
    }
  }
  for (const e of [-1, 1]) {
    const w = half - opening;
    const plate = e * (opening + w / 2);
    part(plate, 5.67, 0, w, 0.52, depth, pale, true);
    touch(plate, 5.67, 0, w, 0.52, depth);
    // Flush steel reveals stop at the ends of the concrete opening.
    const edge = e * (opening + 0.067);
    part(edge, 5.72, 0, 0.134, 0.05, depth, steel);
    touch(edge, 5.72, 0, 0.134, 0.05, depth);
    // Downstand and coping share a recessed joint along the full edge.
    const rim = e * (half - 0.128);
    const segments =
      e !== side && district?.kind === 'wall'
        ? [
            [0, 0.59],
            [2.5, depth],
          ]
        : [[0, depth]];
    for (const [a, b] of segments) {
      part(rim, 5.82, a, 0.256, 0.15, b - a, pale, true);
      part(rim, 5.865, a + 0.016, 0.22, 0.045, b - a - 0.032, slate);
      touch(rim, 5.865, a, 0.256, 0.195, b - a);
    }
    roof.grate(e * (half - 0.62), d + depth - 2.43, 1.84, 0.29);
    for (let i = 0; i < count; i++) {
      const f = 1.23 + i * pitch;
      const span = pitch - 0.84;
      part(e * axis, 5.15, f, 0.46, 0.29, span, steel);
      part(e * axis, 4.86, f, 0.51, 0.064, span, zinc);
    }
    // Keep the stair and bridge clear on the inward-facing landings.
    // Shorten the front bed as the route turns across the fall line.
    if (e !== side && (district?.kind === 'wall' || district?.kind === 'arcade')) continue;
    const bedWidth = 1.25,
      length = Math.min(2.8, 0.7 / Math.max(0.01, Math.abs(dx)));
    const u = e * (half - 0.97);
    part(u, 5.8, 0.04, bedWidth, 0.13, length, pale, true);
    touch(u, 5.8, 0.04, bedWidth, 0.13, length);
    plants.meadow(
      ...pt(u, 5.8, 0.04 + length * 0.5),
      bedWidth - 0.15 - length * Math.abs(dx),
      length - 0.16,
      0.6,
      dy,
    );
    for (let j = -1; j <= 1; j++)
      plants.vine(...pt(u + 0.22 * j, 5.8, 0.04), 1.09 + 0.83 * Math.cos(j * 4 + d + e));
  }
}
