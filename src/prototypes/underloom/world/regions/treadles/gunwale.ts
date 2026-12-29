/** A boat drawn up on sleepers above the high water. The wage packet
 * fits behind the forward thwart. Its red thread belongs to sewnIn. */
import { deco, k, oak, tau, tube, type Kit, type Mason, type P } from './bed';

const rim = deco({ tint: 0xf4bf62, glow: 0.55, cell: 99 });
const shade = deco({ tint: 0x4b1c29, glow: 0.18, cell: 99 });

export function payBoat(m: Mason, r: Kit) {
  const x = -8.6, y = 7.49, z = 6.95;
  for (const h of [5.35, 8.53]) {
    m.box(x, 5.68, h, 2.17, 1.49, 0.35, { ...oak, tint: 0x685045 }, 'b');
    for (const side of [-1, 1])
      m.bar([x + side * 0.92, 6.88, h], [x + side * 0.54, 7.56, h], 0.12, deco(oak), 6);
  }
  k.boat(m, x, y, z, 6, { tint: 0x4a918d });
  m.box(x, y - 0.15, 5.97, 1.18, 0.65, 0.2, { ...oak, tint: 0x6a4329 }, 'b');
  m.box(x, y + 0.5, 5.97, 1.2, 0.04, 0.23, rim);
  // Two corners of buff paper rolling back, in front of the wood.
  for (const s of [-1, 1]) {
    const p = (t: number, h: number): P => [x + s * (0.39 + t * 0.18), 7.97 + h * (0.37 - t * 0.13), 5.815 - t * t * 0.16];
    for (let j = 0; j < 4; j++) m.quad(p(j / 4, 0), p(j / 4, 1), p((j + 1) / 4, 1), p((j + 1) / 4, 0), { ...rim, tint: 0xffe2b3, double: true });
  }
  m.lamp(x, 8.72, 4.93, 0xffcf73, 6, 3.6);
  r.mark('tr-lint-2', x, 7.02, 4.77);
}

/** A needle-sized opening and its bound edge. The thread comes up from
 * behind the cloth, touches the lip, then goes through the next hole. */
export function puncture(m: Mason, [x, y, z]: P, floor: boolean) {
  const at = (i: number, radius: number): P => {
    const a = i * tau / 12, dx = Math.cos(a) * radius, u = Math.sin(a) * radius * 0.86;
    return floor ? [x + dx, y + 0.023, z + u] : [x + dx, y + u, z + 0.054];
  };
  const eye = Array.from({ length: 13 }, (_, j) => at(j, 0.157));
  m.poly(eye.slice(0, -1), { ...shade, double: true });
  tube(m, eye, 0.039, rim, { n: 5, caps: false });
}
