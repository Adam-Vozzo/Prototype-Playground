import { type casting, steel, pale } from './casting';
import { finale, finish, track } from './course';
import type { Solid } from './collision';
import type { createFlora } from './flora';

type Point = [number, number, number];
const zinc = 0x9aa9a6;

// The three waterfront structures take their dimensions from the same
// concrete quay. The stair down to the baths needs the east edge clear
// for the first eleven metres. Keep the running surface clear to the mat.
export function shoreLanding(
  forms: ReturnType<typeof casting>,
  plants: ReturnType<typeof createFlora>,
  solids: Solid[],
) {
  const { trim, rock, wood } = forms.at(finish);
  const { y } = track(finish);
  const p = (x: number, h: number, v: number): Point => [x, y + h, -finish - v];
  function contact(x: number, h: number, v: number, width: number, height: number, depth: number) {
    solids.push({ x, y: y + h, d: finish + v - depth / 2, width, height, depth });
  }

  if (finale === 'pier') {
    // Paired saddle-shaped tension roofs. Each low cable foot lands on
    // the same collar as the neighbouring sail, just below the masthead.
    const bay = 7.8,
      edge = 9.51;
    function level(i: number, sign: number) {
      return (i + (sign === 1 ? 1 : 0)) % 2 ? 10.25 : 4.8;
    }
    for (let i = 0; i <= 2; i++) {
      const v = -2.85 + bay * i;
      for (const sign of [-1, 1]) {
        const x = sign * edge,
          top = level(i, sign);
        const at = (h: number) => p(x, h, v);
        contact(x, top + 0.28, v, 0.36, top + 0.28, 0.36);
        trim.pipe(at(0.02), at(top + 0.27), 0.17, 0xc7d1c8, 36);
        for (const [h, r, t, colour] of [
          [0, 0.365, 0.052, steel],
          [0.052, 0.225, 0.29, zinc],
          [top - 0.19, 0.216, 0.3, steel],
          [top + 0.22, 0.184, 0.065, zinc],
        ])
          trim.pipe(at(h), at(h + t), r, colour, 36);
        for (let k = 0; k < 8; k++) {
          const a = (k * Math.PI) / 4;
          const foot = (h: number) => p(x + 0.293 * Math.sin(a), h, v + 0.293 * Math.cos(a));
          trim.pipe(foot(0.05), foot(0.1), 0.031, zinc, 6);
        }
        // A clevis and short shackle connect the corner to the upright.
        for (const dir of [-1, 1]) {
          if ((dir < 0 && i === 0) || (dir > 0 && i === 2)) continue;
          trim.pipe(at(top), p(x - sign * 0.332, top, v + dir * 0.232), 0.061, zinc, 16);
        }
      }
    }
    for (let i = 0; i < 2; i++) {
      const a = level(i, -1),
        b = level(i, 1);
      function point(u: number, v: number): Point {
        const high = (a + (b - a) * u) * (1 - v) + (b + (a - b) * u) * v;
        // Scalloped seams transfer the sheet tension to the edge ropes.
        const x = (2 * u - 1) * (edge - 0.32 - 3.45 * v * (1 - v));
        const z = -2.85 + bay * i + 0.22 + (bay - 0.44) * v + (1 - 2 * v) * 2.74 * u * (1 - u);
        return p(x, high - 2 * (u * (1 - u) + v * (1 - v)), z);
      }
      const n = 32;
      const normal = (u: number, v: number): Point => {
        const a = point(u + 0.001, v),
          b = point(u - 0.001, v),
          c = point(u, v + 0.001),
          d = point(u, v - 0.001);
        const [f, g, h] = a.map((q, k) => q - b[k]),
          [l, m, r] = c.map((q, k) => q - d[k]);
        const x = g * r - h * m,
          y = h * l - f * r,
          z = f * m - g * l,
          t = Math.hypot(x, y, z);
        return [x / t, y / t, z / t];
      };
      for (let k = 0; k < n; k++) {
        const u = k / n,
          end = (k + 1) / n;
        for (const e of [0, 1]) {
          trim.pipe(point(u, e), point(end, e), 0.042, zinc, 10);
          trim.pipe(point(e, u), point(e, end), 0.042, zinc, 10);
        }
        for (let j = 0; j < n / 2; j++) {
          const v = (j * 2) / n,
            next = ((j + 1) * 2) / n;
          const corners = [
            [u, v],
            [end, v],
            [end, next],
            [u, next],
          ];
          const pts = corners.map(([s, t]) => point(s, t));
          const ns = corners.map(([s, t]) => normal(s, t));
          trim.face(pts[0], pts[1], pts[2], pts[3], 0xece8d8, 1, 1, ns);
          trim.face(
            pts[3],
            pts[2],
            pts[1],
            pts[0],
            0xf6eede,
            1,
            1,
            ns.reverse().map(([x, y, z]) => [-x, -y, -z]),
          );
        }
      }
    }
  } else if (finale === 'locks') {
    // A maintenance crossing between two live outlet houses. The pipes
    // are clamped into the bearings below the footway at five stations.
    // The walking slab butts against the roof coping. The lower steel
    // and the mains continue into the bearing, clear of the windows.
    const span = 2 * (18.55 - 12.53 / 2),
      v = 6.8;
    rock.box(...p(0, 8.9, v), span, 0.38, 3.18, pale);
    contact(0, 8.9, v, span, 0.38, 3.18);
    for (const dir of [-1, 1]) {
      const z = v + dir * 1.44;
      trim.box(...p(0, 8.53, z), 25.66, 0.55, 0.17, steel);
      for (const h of [8.53, 8.01]) trim.box(...p(0, h, z), 25.66, 0.065, 0.32, zinc);
      for (const h of [9.39, 9.9]) trim.pipe(p(-12.87, h, z), p(12.87, h, z), 0.044, steel);
      contact(0, 9.944, z, 25.74, 1.044, 0.1);
      for (const sign of [-1, 1]) {
        // Return into the first post of the roof rail.
        trim.pipe(p(sign * 12.87, 9.64, z), p(sign * 12.87, 9.9, z), 0.044, steel);
        trim.pipe(p(sign * 12.87, 9.84, z), p(sign * 12.87, 9.96, z), 0.06, zinc);
        trim.box(...p(sign * 12.51, 7.96, z), 0.55, 0.23, 0.48, steel);
      }
      for (let i = -6; i <= 6; i++) {
        trim.pipe(p(i * 2, 8.89, z), p(i * 2, 9.9, z), 0.04, steel, 16);
        trim.box(...p(i * 2, 8.95, z), 0.18, 0.065, 0.18, zinc);
      }
      const channel = v + dir * 0.65;
      trim.pipe(p(-12.82, 7.61, channel), p(12.82, 7.61, channel), 0.432, 0x557675, 36);
      for (const s of [-1, 1]) {
        trim.pipe(p(s * 12.53, 7.61, channel), p(s * 12.76, 7.61, channel), 0.56, steel, 40);
        trim.pipe(p(s * 12.46, 7.61, channel), p(s * 12.54, 7.61, channel), 0.504, zinc, 40);
      }
      for (let i = -2; i <= 2; i++) {
        const x = i * 5.35;
        trim.pipe(p(x - 0.12, 7.61, channel), p(x + 0.12, 7.61, channel), 0.484, zinc, 36);
        for (const s of [-1, 1])
          trim.pipe(p(x, 7.09, channel + s * 0.48), p(x, 8.55, channel + s * 0.48), 0.034, zinc, 12);
        trim.box(...p(x, 7.15, channel), 0.26, 0.12, 1.16, steel);
      }
    }
  } else if (finale === 'garden') {
    // A shaded walk for the nursery. Twin timber joists sit in steel shoes
    // on precast piers. Planting runs above the edge beam and over its lip.
    for (const sign of [-1, 1]) {
      const x = sign * 8.96;
      for (const v of [-2.6, 3.8, 10.2]) {
        rock.box(...p(x, 5.19, v), 0.63, 5.19, 0.82, pale);
        contact(x, 5.19, v, 0.63, 5.19, 0.82);
        trim.box(...p(x, 5.31, v), 0.87, 0.15, 1.04, steel);
        trim.box(...p(x, 0.25, v), 0.73, 0.25, 0.92, zinc);
        for (const s of [-1, 1]) {
          const z = v + s * 0.27;
          if (sign > 0) {
            wood.box(...p(0, 6.09, z), 19.8, 0.79, 0.22, 0x985e38);
            contact(0, 6.09, z, 19.8, 0.79, 0.22);
          }
          trim.box(...p(x, 5.76, z + s * 0.14), 0.72, 0.46, 0.068, steel);
          for (const a of [-0.24, 0.24])
            trim.pipe(p(x + a, 5.62, z + s * 0.166), p(x + a, 5.62, z + s * 0.2), 0.039, zinc, 6);
        }
      }
      rock.box(...p(x, 6.67, 3.8), 2.32, 0.6, 15.8, pale);
      contact(x, 6.67, 3.8, 2.32, 0.6, 15.8);
      plants.meadow(x, y + 6.67, -finish - 3.8, 2.2, 15.6, 0.63);
      for (let i = 0; i < 12; i++) {
        const v = -3.52 + i * 1.32 + 0.09 * Math.sin(i * 9 + sign);
        plants.shrub(x, y + 6.67, -finish - v, 0.61 + 0.22 * Math.sin(i * 8));
        if ([-2.6, 3.8, 10.2].some((at) => Math.abs(at - v) < 0.8)) continue;
        plants.vine(
          x - sign * 1.17,
          y + 6.69,
          -finish - v,
          1.83 + 0.87 * Math.cos(i * 7),
          (-sign * Math.PI) / 2,
        );
      }
    }
    for (let i = -13; i <= 13; i++) {
      wood.box(...p(i * 0.58, 6.35, 3.8), 0.129, 0.26, 15.62, 0xae764b);
      contact(i * 0.58, 6.35, 3.8, 0.129, 0.26, 15.62);
    }
  }
}
