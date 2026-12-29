/** The shelves climb with the drying rails. The bin lids are still the
 * eight footholds, even while the loose lint hides most of the legs. */
import { beam } from '../../kits/line';
import { deco, old, tube, type Mason, type P } from './mill';

const oak = deco({ ...old, tint: 0x673332, glow: 0.19 });
const brass = deco({ tex: 'bellmetal', tint: 0xf49d3e, glow: 0.57 });
const cord = deco({ tex: 'twist', tint: 0xb8653d, glow: 0.31 });

export function drying(m: Mason) {
  const trestles = [[-5.4, 2.8, 12.8, 5.9], [9.2, 3, 15, 7.3], [18.4, 2.8, 8.6, 9.8],
  [8.8, 3.1, -4.6, 11.2], [-9, 2.8, -2.4, 9.1], [-19, 3, -13, 7.5]];
  const rails: P[] = [];
  for (const [x, h, z, y] of trestles) {
    // Use the old flagstaff as the leading edge of each upright.
    const a = x < 0 ? x + 0.37 : x - 0.37, b = z > 0 ? z - 0.33 : z + 0.33;
    m.box(a, h, b, 0.27, y - h, 0.27, oak, 'b');
    for (const t of [h + 0.11, h + 0.46, y - 0.36]) m.box(a, t, b, 0.34, 0.11, 0.34, brass);
    m.box(a, y - 0.07, b, 0.57, 0.16, 1.38, oak);
    rails.push([a, y, b]);
  }
  for (let j = 1; j < rails.length; j++) {
    const [x, y, z] = rails[j - 1], [X, Y, Z] = rails[j];
    const pt = (t: number, lift = 0, off = 0): P => [x + t * (X - x), y + t * (Y - y) + lift, z + t * (Z - z) + off];
    beam(m, pt(0), pt(1), 0.33, 0.38, oak);
    for (const s of [0, 1]) {
      beam(m, pt(s, -1.39), pt(s ? 0.87 : 0.13), 0.18, 0.19, oak);
      tube(m, Array.from({ length: 17 }, (_, i) => pt(i / 16, -0.41 * Math.sin(i * Math.PI / 16), s ? 0.52 : -0.52)), 0.045, cord, { n: 5 });
    }
    // Undyed wool hanging in pairs, thinned where the wind caught it.
    for (let i = 0; i < 9; i++) {
      if (i === 3 || (i + j) % 5 === 1) continue;
      const t = 0.16 + i * 0.088, dip = 0.41 * Math.sin(t * Math.PI);
      const length = 0.58 + 0.48 * Math.sin(i * 2.6 + j) ** 2;
      const skein = Array.from({ length: 19 }, (_, k): P => {
        const a = k * Math.PI / 9;
        return pt(t + 0.013 * Math.sin(a), -dip + 0.05 - length * (1 - Math.cos(a)) / 2, 0.52 + 0.08 * Math.sin(a * 2));
      });
      tube(m, skein, 0.095, deco({ tex: 'roving', tint: i % 3 ? 0xffdfa0 : 0xcf7748, glow: 0.47 }), { n: 5, caps: false });
    }
  }
  // The return is set back into the reveal above the east walk.
  for (let i = 0; i < 5; i++) {
    const z = -18.74 + i * 3.36;
    m.box(21.52, 8.5, z, 0.26, 8.72, 3.23, oak);
    for (let j = 0; j < 3; j++) {
      m.box(21.36, 10.1, z + 0.9 * (j - 1), 0.12, 5.44, 0.77, deco({ tint: j === 1 ? 0xffe5ad : 0xff9852, glow: 0.87 }));
      m.box(21.21, 9.2, z + 0.9 * (j - 1), 0.2, 7.05, 0.067, cord);
    }
    for (const y of [9.84, 12.38, 15.57]) m.box(21.16, y, z, 0.34, 0.18, 3.4, oak);
    m.lamp(20.6, 11.13, z, 0xffb253, 6.5, 2.4);
  }
  beam(m, rails[3], [21.31, 12.46, -5.3], 0.28, 0.38, oak);
  for (const [x, y, z] of [[-3, 5.6, 10.6], [6.6, 5.1, 13], [-6.4, 5.28, -4.6], [14, 6, 6.5]]) m.lamp(x, y, z, 0xffc05a, 10.8, 4.1);
}
