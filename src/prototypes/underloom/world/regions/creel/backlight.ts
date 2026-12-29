/** Things seen against the light at the west end of the Creel. */
import type { Mason, P } from '../../../areas/mason';
import { beam, deco, drape, tau, tube } from '../../kits/common';
import { post } from './scaffold';

const oak = deco({ ...post, cell: 5, tint: 0x392634 });
const gold = deco({ tex: 'iron', cell: 5, tint: 0xfcc479, glow: 0.66 });
const cloth = (tint: number, glow: number) => deco({ tex: 'cloth', cell: 6, tint, glow, double: true });

/** The payout wheel below the balcony. Seen from across the threads the light
 * behind the wheel shows through the spokes. The trestle bears on the
 * brackets which come out of the back of the wash-house. */
export function payWheel(m: Mason) {
  for (const z of [-6.65, 6.65]) {
    m.box(9.78, 29.44, z, 0.62, 12.14, 0.69, oak);
    beam(m, [9.78, 29.76, z], [9.78, 41.54, z * 0.52], 0.37, 0.33, oak);
    beam(m, [9.84, 30.08, z], [9.78, 25, -11.16], 0.46, 0.42, oak);
  }
  m.box(9.75, 34.32, 0, 0.54, 0.7, 14.27, oak);
  const pt = (r: number, a: number, x: number): P => [x, 34.65 + Math.sin(a) * r, Math.cos(a) * r];
  for (const r of [2.48, 5.56, 6.41]) {
    const rim = Array.from({ length: 57 }, (_, i) => pt(r, i * tau / 56, 9.31));
    tube(m, rim, 0.21, oak, { n: 8, caps: false });
    tube(m, rim.map(([, y, z]) => [9.1, y, z] as P), 0.058, gold, { n: 6, caps: false });
  }
  for (let i = 0; i < 36; i++) {
    const a = i * tau / 36, b = a + tau / 36;
    for (const [l, h, c] of [[0.68, 2.48, 0xd44935], [2.48, 5.54, 0xffaa56], [5.54, 6.41, 0x993238]]) {
      m.quad(pt(l, a, 9.51), pt(l, b, 9.51), pt(h, b, 9.51), pt(h, a, 9.51), cloth(c, h === 5.54 ? 1.12 : 0.55));
    }
    if (i % 3 === 0) {
      beam(m, pt(0.4, a, 9.22), pt(6.42, a + 0.28, 9.22), 0.32, 0.4, oak);
      beam(m, pt(2.47, a + 0.51, 9.24), pt(5.49, a + 0.26, 9.24), 0.19, 0.2, oak);
    }
    m.bar(pt(6, a, 9.56), pt(6, a, 9.06), 0.102, gold, 7);
  }
  m.bar([9.95, 34.65, 0], [8.75, 34.65, 0], 0.89, oak, 16);
  m.bar([8.85, 34.65, 0], [8.57, 34.65, 0], 0.56, gold, 14);
  m.lamp(7.4, 37.2, 0.26, 0xffa15c, 14, 3.8);
  // A rain cover laced to the exposed stock at the back of the Run. Its
  // hems stop above the net. The whole open stretch to the west stays clear.
  beam(m, [8.2, 47, 10.3], [35.74, 47, 10.3], 0.34, 0.38, oak);
  for (const x of [8.34, 21.36, 35.52]) beam(m, [x, 46.96, 10.28], [x, 46.96, 12.01], 0.6, 0.57, gold);
  for (let j = 0; j < 5; j++) {
    for (const [a, b, c] of [[0, 0.052, 0xe39e58], [0.052, 0.11, 0x5e3946], [0.11, 0.98, j % 2 ? 0x174863 : 0x262647], [0.98, 1, 0xcd8b54]]) {
      drape(m, 12, b - a > 0.2 ? 8 : 2, (u, v) => {
        const t = a + (b - a) * v;
        return [8.5 + 5.39 * j + 5.31 * u, 46.91 - (1 - t) * (20.2 + 2.12 * Math.sin(Math.PI * u) + Math.cos(j * 4) * 4.5),
          10.32 - (1 - t) * (0.28 + 0.12 * Math.sin(Math.PI * u) + 0.74 * Math.sin(t * Math.PI))];
      }, cloth(c, 0.24), { wide: 5.31, high: 21 * (b - a) });
    }
  }
}

/** A lamp set into the western shutter, level with the bent head. */
export function westLight(m: Mason) {
  const point = (r: number, a: number, x: number): P => [x, 4.31 + r * Math.sin(a), -6 + r * Math.cos(a)];
  for (let i = 0; i < 40; i++) {
    const a = i * tau / 40, b = a + tau / 40;
    for (const [lo, hi, tint] of [[0.03, 1.96, 0xffdc9a], [1.96, 2.12, 0xd86b36], [2.12, 2.5, 0xf0a363]]) {
      m.quad(point(lo, a, -9.1), point(lo, b, -9.1), point(hi, b, -9.1), point(hi, a, -9.1), cloth(tint, 1.62));
    }
    if (i % 4 === 0) beam(m, point(1.99, a, -8.86), point(2.6, a, -8.86), 0.13, 0.15, oak);
  }
  for (const r of [2, 2.61]) tube(m, Array.from({ length: 49 }, (_, k) => point(r, k * tau / 48, -8.92)), 0.12, oak, { n: 8, caps: false });
  for (const z of [-7.2, -6, -4.8]) m.box(-8.89, 2.3, z, 0.1, 4.04, 0.12, oak);
  m.lamp(-7.77, 3.5, -5.2, 0xffac61, 9, 5);
  m.lamp(1.6, 3.9, -3.1, 0x8cabef, 6.8, 2.6);
}
