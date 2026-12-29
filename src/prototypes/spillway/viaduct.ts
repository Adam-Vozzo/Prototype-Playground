import * as T from 'three';
import { type casting, pale, steel } from './casting';
import { center, forks, height } from './course';
import type { createFlora } from './flora';
import type { Solid } from './collision';

type Point = [number, number, number];
const zinc = 0xa8b2ac;

// The old footway links the inside kerbs of the two spillways. Run up
// from the shutter side and drop onto the short roofs before their first gap.
export function viaduct(
  forms: ReturnType<typeof casting>,
  plants: ReturnType<typeof createFlora>,
  solids: Solid[],
) {
  for (const { run, side, shortcut } of forks) {
    const cut = shortcut[0];
    const { rock, trim } = forms.at(run.start);
    const a = run.start + 3.8,
      b = run.end - 8.5,
      span = b - a;
    const x0 = center(run, a) - side * 4.32,
      x1 = center(cut, b) + side * 4.32;
    const lift = 1.67,
      half = 2.24,
      toe = run.start + 1.1;
    const rise = (height(run, a) + lift - height(run, toe)) / 6;
    const tread = (a - toe) / 5;
    function block(
      x: number,
      y: number,
      d: number,
      width: number,
      h: number,
      depth: number,
      dx: number,
      dy: number,
      metal = false,
    ) {
      solids.push({ x, y, d, width, height: h, depth, dx, dy });
      (metal ? trim : rock).box(
        x,
        y,
        -d - depth / 2,
        width,
        h,
        depth,
        metal ? steel : pale,
        dx * depth,
        dy * depth,
      );
    }
    // Vary the riser with the grade so both kerbs can use a level bearing
    // relative to the roof. The near side of the stair sits inside the kerb.
    for (let i = 0; i < 5; i++) {
      const d = toe + i * tread,
        x = center(run, d) - side * 3.34;
      const y = height(run, toe) + rise * (i + 1);
      block(x, y, d, 2.05, y - height(run, d + tread) + 0.025, tread, run.dx, 0);
      for (const offset of [0.026, 0.079, 0.116]) {
        const w = offset < 0.05 ? 0.05 : 0.018;
        trim.box(
          x + run.dx * (offset - w / 2),
          y + 0.004,
          -d - offset,
          1.96,
          0.016,
          w,
          offset < 0.05 ? zinc : steel,
          run.dx * w,
        );
      }
    }
    // Narrow neoprene seat between the slab and its cast abutment. Both
    // ends lie wholly on the solid roofs and under the widened haunches.
    for (const start of [true, false]) {
      const road = start ? run : cut;
      const d = start ? a + 0.065 : b - 0.725;
      const x = center(road, d) + (start ? -side : side) * 3.84;
      const y = height(road, d);
      block(x, y + 0.74, d, 1.18, 0.77, 0.66, road.dx, road.dy);
      block(x + 0.04 * road.dx, y + 0.83 + 0.04 * road.dy, d + 0.04, 1.06, 0.09, 0.58, road.dx, road.dy, true);
    }
    const tau = 2 * Math.PI;
    const curve = (t: number) => x0 + (x1 - x0) * (t - 0.091 * Math.sin(tau * t));
    const tangent = (t: number) => ((x1 - x0) * (1 - 0.091 * tau * Math.cos(tau * t))) / span;
    const point = (t: number, u: number, v: number): Point => [
      curve(t) + u,
      height(run, a + t * span) + lift + v,
      -a - t * span,
    ];
    const depth = (t: number) => {
      const u = Math.max(0, (0.5 - Math.abs(t - 0.5) - 0.125) / 0.375);
      return 0.84 - 0.48 * u * u * (3 - 2 * u);
    };
    // Continuous plan and arched soffit. Keep the side texture on a single
    // arc-length projection through the two changes of curvature.
    const n = 40;
    let arc = 0;
    for (let i = 0; i < n; i++) {
      const t = i / n,
        q = (i + 1) / n,
        len = span / n,
        dx = (curve(q) - curve(t)) / len;
      const next = arc + len * Math.hypot(1, dx),
        h = depth(t),
        k = depth(q);
      const top = point(t, 0, 0);
      // Mark the deck strips as roof surfaces. This makes a foot on a
      // seam follow the grade under its centre instead of the previous
      // strip's higher back edge under the runner's heel.
      const roof = {
        x: top[0],
        y: top[1],
        start: -top[2],
        end: a + q * span,
        width: half * 2,
        dx,
        dy: run.dy,
        step: false,
      };
      const surface = { ...roof, roof, d: roof.start, height: Math.max(h, k), depth: len };
      solids.push(surface);
      rock.face(point(t, -half, 0), point(t, half, 0), point(q, half, 0), point(q, -half, 0), pale);
      rock.face(
        point(q, -half, -k),
        point(q, half, -k),
        point(t, half, -h),
        point(t, -half, -h),
        pale,
        0.65,
        0.65,
      );
      for (const sign of [-1, 1]) {
        const u = sign * half;
        const normal = (s: number): Point => {
          const scale = sign / Math.hypot(1, tangent(s));
          return [scale, 0, scale * tangent(s)];
        };
        const first = sign > 0 ? t : q,
          last = sign > 0 ? q : t;
        const v0 = depth(first),
          v1 = depth(last),
          r0 = (sign > 0 ? arc : next) / 3.15,
          r1 = (sign > 0 ? next : arc) / 3.15;
        rock.face(
          point(first, u, -v0),
          point(last, u, -v1),
          point(last, u, 0),
          point(first, u, 0),
          pale,
          0.69,
          1,
          [normal(first), normal(last), normal(last), normal(first)],
          [r0, -v0 / 3.15, r1, -v1 / 3.15, r1, 0, r0, 0],
        );
        if (i < 5 || i >= n - 5) continue;
        const rail = point(t, sign * 2.04, 1.04);
        solids.push({
          x: rail[0],
          y: rail[1],
          d: -rail[2],
          width: 0.084,
          depth: len,
          height: 1.05,
          dx,
          dy: run.dy,
        });
        // A rain garden sits on the outer flange. Return the lip under
        // the deck so the soil is supported all the way around the bend.
        if (sign !== -side || i < 10 || i >= 28) continue;
        const bed = point(t, u + sign * 0.4, 0.32);
        solids.push({ x: bed[0], y: bed[1], d: -bed[2], height: 0.59, depth: len, width: 0.8, dx, dy: run.dy });
        const outer = u + sign * 0.8,
          left = Math.min(u, outer),
          right = Math.max(u, outer);
        const layer = (l: number, r: number, v: number, color: number) =>
          rock.face(point(t, l, v), point(t, r, v), point(q, r, v), point(q, l, v), color);
        layer(left + 0.08, right - 0.08, 0.266, 0x544f37);
        layer(left, left + 0.08, 0.32, pale);
        layer(right - 0.08, right, 0.32, pale);
        layer(right, left, -0.27, pale);
        for (const [off, start, finish, base] of [
          [outer, first, last, -0.27],
          [u, last, first, 0],
          [u + sign * 0.08, first, last, 0.266],
          [outer - sign * 0.08, last, first, 0.266],
        ]) {
          rock.face(
            point(start, off, base),
            point(finish, off, base),
            point(finish, off, 0.32),
            point(start, off, 0.32),
            pale,
            0.77,
          );
        }
        if (i === 10 || i === 27) {
          const s = i === 10 ? t : q,
            l = i === 10 ? left : right,
            r = i === 10 ? right : left;
          rock.face(point(s, l, -0.27), point(s, r, -0.27), point(s, r, 0.32), point(s, l, 0.32), pale, 0.71);
        }
        const [x, y, z] = point((t + q) / 2, u + sign * 0.4, 0.25);
        plants.shrub(x, y, z, 0.43 + 0.14 * Math.cos(i * 1.33));
        if (i % 4 === 0) {
          const [x, y, z] = point(t, outer, 0.31);
          plants.vine(x, y, z, 1.08 + 0.63 * Math.cos(i * 2), Math.atan2(sign, sign * tangent(t)));
        }
      }
      arc = next;
    }
    for (const t of [0, 1]) {
      const u = t ? half : -half;
      rock.face(point(t, u, -0.84), point(t, -u, -0.84), point(t, -u, 0), point(t, u, 0), pale, 0.74);
    }
    for (const sign of [-1, 1]) {
      const rail = (t: number, y: number) => point(t, sign * 2.04, y);
      const lo = 0.125,
        hi = 0.875;
      // Sweep the span through the post sockets. Use separate high resolution
      // bends for the short returns, where the curvature is much tighter.
      for (const h of [0.48, 1]) {
        const rod = 0.48 === h ? 0.019 : 0.039;
        const path: T.Vector3[] = [];
        const pad = h === 1 ? 0.15 / span : 0;
        for (let j = 0; j <= 32; j++) {
          path.push(new T.Vector3(...rail(lo + pad + ((hi - lo - 2 * pad) * j) / 32, h)));
        }
        const line = new T.CatmullRomCurve3(path);
        trim.add(new T.TubeGeometry(line, 56, rod, 16, false), steel, line.getLength(), tau * rod);
        if (h === 1)
          for (const [t, dir] of [
            [lo, 1],
            [hi, -1],
          ]) {
            trim.bend(rail(t, 0.8), rail(t, 1), rail(t + dir * pad, 1), rod, steel);
            trim.pipe(
              rail(t + dir * (pad - 0.027 / span), 1),
              rail(t + dir * (pad + 0.027 / span), 1),
              rod + 0.004,
              steel,
              24,
            );
          }
      }
      const count = Math.ceil((arc * 0.75) / 1.55);
      for (let j = 0; j <= count; j++) {
        const t = lo + ((hi - lo) * j) / count;
        const end = j === 0 || j === count;
        // The shoe is bored vertically but cast to the inclined surface.
        // A level base would either float or sink on the steeper courses.
        const [x, y, z] = rail(t, 0);
        const shoe = new T.CylinderGeometry(0.087, 0.098, 0.08, 24);
        const pos = shoe.getAttribute('position');
        for (let i = 0; i < pos.count; i++) {
          if (pos.getY(i) < 0) pos.setY(i, -0.04 - pos.getZ(i) * run.dy);
        }
        shoe.computeVertexNormals();
        shoe.translate(x, y + 0.036, z);
        trim.add(shoe, steel, tau * 0.098, 0.08);
        trim.pipe(rail(t, 0.07), rail(t, 0.135), 0.059, zinc, 20);
        trim.pipe(rail(t, 0.1), rail(t, end ? 0.82 : 0.987), end ? 0.039 : 0.032, steel, 20);
        if (end) trim.pipe(rail(t, 0.76), rail(t, 0.84), 0.047, zinc, 20);
      }
    }
  }
}
