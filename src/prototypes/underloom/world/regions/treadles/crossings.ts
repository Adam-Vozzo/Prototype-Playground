/** Things a swimmer sees on the way down. */
import { beam, bubbles, deco, iron, oak, spline, tube, turned, type Kit, type Mason, type P } from './bed';

const gold = deco({ ...iron, tint: 0xffc56e, glow: 0.57, cell: 99 }),
  pale = deco({ tint: 0xffdf98, glow: 0.99 }),
  tar = deco({ ...iron, tint: 0x434352, glow: 0.15, cell: 99 });

/** The near corner has worn through to brass. One long return goes
 * under the break to the last surviving baluster on the lower shelf. */
export function brokenRail(m: Mason, r: Kit) {
  const post = (x: number, y: number, z: number) => {
    turned(m, x, y, z, [[0, 0.27], [0.17, 0.27], [0.26, 0.15], [1.17, 0.116], [1.26, 0.21], [1.38, 0.21]], 8, tar, { caps: 'top' });
    turned(m, x, y + 1.35, z, [[0, 0.14], [0.13, 0.24], [0.32, 0.18], [0.4, 0.067]], 8, gold);
  };
  for (const x of [0.6, 2.65]) post(x, 24, -10.43);
  post(11.7, 18, -11.7);
  post(14.6, 18, -11.7);
  tube(m, spline([[0.6, 25.24, -10.43], [2.65, 25.24, -10.43], [3.17, 25.1, -10.32], [3.59, 24.45, -10.02], [3.52, 23.98, -9.73]]), 0.13, gold, { n: 8 });
  tube(m, spline([[4.17, 23.08, -9.88], [6.1, 20.9, -10.24], [9.3, 19.44, -10.84], [11.7, 19.24, -11.7], [14.6, 19.24, -11.7]]), 0.105, gold, { n: 7 });
  m.bar([3.57, 24.2, -9.87], [3.52, 23.98, -9.73], 0.19, pale, 8);
  m.lamp(3.15, 25.8, -10.54, 0xffc579, 8, 2.9);
  m.lamp(11.86, 20, -11.4, 0xffdb90, 9, 3.2);
  bubbles(m, r, 11.93, 18.015, -12.21, 7);
}

/** Two planks carry the overhang. The ledges on the west wall stay
 * clear, and there's timber from the low tread to the head for Ladder. */
export function cheeks(m: Mason, head: number) {
  for (const x of [-22.72, -22.06]) {
    m.box(x, 23.95, 16.1, 0.63, head - 24.95, 0.53, { ...oak, tint: 0xce7d49 }, 't');
    for (const h of [24.58, 27.16, head - 1.35]) m.box(x, h, 16.1, 0.68, 0.21, 0.61, gold);
    beam(m, [x, 26.6, 16.1], [x, head - 1, 18.62], 0.35, 0.4, deco(oak));
  }
  for (const [z, h] of [[17.5, 24.9], [15.1, 26.8], [12.6, 28.6]]) {
    m.box(-22.97, h - 0.28, z, 0.16, 0.22, 2.22, gold);
    m.box(-24.13, h - 0.27, z - 1.11, 2.28, 0.21, 0.098, gold);
  }
  for (let i = 0; i < 6; i++) m.box(-21.13 + 0.02 * i, head + 0.02, 15.81 + i * 0.61, 1.27 - i * 0.16, 0.03, 0.2, gold, 'b');
}


/** Current from the west. The traveller's weight has gone from the
 * first socket. A tight line streaming round the corner goes slack in
 * the lee, where one can stand and look for the next pier. */
export function cutwater(m: Mason, x: number, h: number, z: number, first: boolean) {
  const side = -Math.sign(z), corner = z + side * 1.59, high = 13.76;
  for (const end of [-1, 1]) {
    const at = z + end * 1.39;
    turned(m, x - 0.67, h, at, [[0, 0.51], [0.74, 0.51], [1.07, 0.34], [high - h, 0.34], [14.28 - h, 0.49], [14.86 - h, 0.49]], 8, tar, { caps: false });
    for (const y of [h + 0.64, high, 14.58]) turned(m, x - 0.67, y, at, [[0, 0.53], [0.24, 0.53]], 8, gold);
  }
  for (const y of [h + 0.67, high + 0.03, 14.61]) m.box(x - 0.82, y, z, 0.24, 0.14, 2.9, gold);
  const edge = z + side * 1.82;
  tube(m, spline([[x - 0.87, h + 4.27, z], [x - 1.1, h + 4.33, corner], [x - 0.64, h + 4.3, edge], [x + 0.8, h + 4.26, edge],
    [x + 1.25, h + 3.92, corner], [x + 1.41, h + 1.65, z + side * 0.76], [x + 1.33, h + 1.51, z + side * 0.1], [x + 0.86, h + 3.9, z - side * 0.78]], 32), 0.077, gold, { n: 6 });
  if (first) {
    const rim: P[] = [[0, 5.3], [0.63, 4.22], [0.68, 3.77], [0.45, 3.34], [0, 3.21], [-0.45, 3.34], [-0.68, 3.77], [-0.63, 4.22]].map(([a, b]) => [x - 0.85, h + b, z + a]);
    m.poly(rim, { tint: 0x202536, double: true, solid: false });
    tube(m, [...rim, rim[0]], 0.09, gold, { n: 6, caps: false });
  }
  m.lamp(x - 1.94, high - 0.51, z, 0xffcd78, 7, 2.72);
}

/** The lantern at the top of a drowned stair is always just below
 * the roof. Successively shorter collars pick out the way down. */
export function stairLight(m: Mason, r: Kit, x: number, h: number, z: number, top: number) {
  const length = top - h;
  turned(m, x, h, z, [[0, 0.42], [0.36, 0.42], [0.61, 0.19], [length - 1.7, 0.19], [length - 1.3, 0.43], [length - 1.2, 0.43]], 9, tar, { caps: 'top' });
  turned(m, x, top - 1.21, z, [[0, 0.32], [0.22, 0.44], [0.74, 0.39], [0.94, 0.18]], 10, pale);
  turned(m, x, top - 0.44, z, [[0, 0.57], [0.12, 0.54], [0.39, 0.16], [0.67, 0.08]], 10, gold);
  for (let i = 0; i < 4; i++) {
    const a = Math.PI * 0.5 * i;
    const u = x + 0.39 * Math.cos(a), v = z + 0.39 * Math.sin(a);
    m.bar([u, top - 1.27, v], [u, top - 0.35, v], 0.038, tar, 5);
  }
  for (let i = 0; i < 3; i++) {
    const l = top - 1.65 - i * 0.63;
    m.bar([x, l, z], [x, l - 0.34 + 0.088 * i, z], 0.24, gold, 9);
  }
  r.halo(x, top - 0.79, z, 0xffbc5d, 2.31, 0.38);
  m.lamp(x, top - 0.93, z, 0xffba62, 9, 4.7);
}
