/** The tapered winding on a working spindle. The cartwheel between two windings
 * is where a Reacher could rest, with room for feet either side of the axle. */
import type { Mason, P } from '../../../areas/mason';
import { deco, shade, tau, tube, turned } from '../../kits/common';
import { turnedWood } from '../../kits/creel';
import { SPINDLES, WEB } from './sites';

const stops = [2.5, 5.3, 8.1, 10.7, 0, 9.9, 6.1, 2.5];

/** The web marks are the pin centres. Stop the ride at the knot, outside the wood.
 * Leave the cross threads together at the Spinner's own junctions. */
export function knot(a: P, b: P): P {
  if (!SPINDLES.some(([x, z]) => a[0] === x && a[2] === z)) return a;
  const f = (a[1] > 13 ? 0.55 : 0.74) / Math.hypot(b[0] - a[0], b[2] - a[2]);
  return [a[0] + f * (b[0] - a[0]), a[1] + f * (b[1] - a[1]), a[2] + f * (b[2] - a[2])];
}

export function cops(m: Mason) {
  SPINDLES.forEach(([x, z, h, k], i) => {
    const stop = stops[i], radius = 0.64 + h * 0.032,
      tint = k ? [0xe0a040, 0xc8743c, 0xd8b84c][k - 1] : [0x3f8a7c, 0x6fa468, 0x2f7484, 0x8cb060][i % 4],
      wood = { ...turnedWood, tint: 0xbb8456, cell: 4 },
      ring = (y: number, r: number) => turned(m, x, y, z, [[0, r * 0.89], [0.05, r], [0.14, r], [0.2, r * 0.88]], 16, wood),
      wind = (lo: number, hi: number, r: number, dye: number) => {
        const l = hi - lo;
        if (l < 0.6) return;
        turned(m, x, lo, z, [[0, 0.26], [0.12, r * 0.86], [0.25, r], [l * 0.55, r * 0.94], [l * 0.86, r * 0.68], [l - 0.06, 0.35], [l, 0.21]], 14,
          { tex: 'wound', tint: dye, solid: 'cloth', cell: 3, uv: 2.4 }, { caps: false });
        for (const t of [0.29, 0.32]) {
          const y = lo + l * t;
          turned(m, x, y, z, [[0, r * 1.01], [0.042, r * 1.01]], 14, deco({ tex: 'wound', tint: shade(dye, 1.18), uv: 2.4 }), { caps: false });
        }
      };
    // A single continuous pin through the winding, narrow where one changes lines.
    turned(m, x, 0, z, [[0, radius * 1.1], [0.14, radius * 1.16], [0.34, radius * 1.1], [0.46, 0.24], [h * 0.61, 0.15], [h * 0.62, 0.085], [h - 0.2, 0.068], [h, 0.04]], 12, wood, { caps: false });
    m.hold([x, h * 0.62, z], [x, h - 0.6, z], 'pole');
    if (stop) {
      wind(0.31, stop - 0.43, radius, tint);
      turned(m, x, stop - 0.58, z, [[0, 0.34], [0.14, 0.62], [0.33, 1.29], [0.47, 1.36], [0.58, 1.34]], 18, { ...wood, tint: 0xd09a64 });
      turned(m, x, stop - 0.19, z, [[0, 1.365], [0.105, 1.37]], 18, deco({ tex: 'iron', tint: 0xffce88, glow: 0.45 }), { caps: false });
      // A jump off the thread needs clear air above the collar.
      if (stop + 4.6 < h * 0.61) {
        // The winding sits on a flared brass chuck. Turn the bare section
        // beside the landing into a dark steel spindle with a narrow neck.
        const shoulder = 0.9 * radius;
        const gunmetal = deco({ tex: 'iron', tint: 0x372a36, glow: 0.08 });
        const gold = deco({ tex: 'brass', tint: 0xffb44e, glow: 0.69 });
        turned(m, x, stop + 0.01, z, [[0, 0.27], [0.14, 0.27], [0.31, 0.224], [2.51, 0.189],
          [2.66, 0.29], [2.78, 0.33], [3.26, shoulder * 0.91], [3.39, shoulder]], 18, gunmetal);
        for (const y of [2.53, 2.69]) turned(m, x, stop + y, z, [[0, 0.34], [0.08, 0.34]], 16, gold, { caps: false });
        for (let k = 0; k < 12; k++) {
          const a = tau * k / 12;
          const at = (r: number, y: number): P => [x + r * Math.cos(a), stop + y, z + r * Math.sin(a)];
          m.bar(at(0.29, 2.71), at(shoulder, 3.37), 0.045, gold, 6);
        }
        ring(stop + 3.35, radius * 0.9);
        wind(stop + 3.54, h * 0.61, radius * 0.85, shade(tint, 1.12));
      }
    } else wind(0.32, h * 0.61, radius, tint);
  });
  for (const [a, b] of WEB) for (const [from, to] of [[a, b], [b, a]]) {
    const end = knot(from, to);
    if (end === from) continue;
    tube(m, [from, end], 0.061, deco({ tex: 'twist', tint: 0xffefc6, glow: 0.3, uv: 0.5 }), { n: 6, caps: false });
    turned(m, end[0], end[1] - 0.085, end[2], [[0, 0.055], [0.08, 0.11], [0.17, 0.055]], 7, deco({ tex: 'iron', tint: 0xffd67c, glow: 0.4 }));
  }
}
