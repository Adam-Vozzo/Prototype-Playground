/** The street goes through the slot already printed. In the square it stands up again. */
import { deco, facing, mix, type Coat, type Mason, type P } from './wound';

type Quad = [P, P, P, P];
type Print = { face: Quad; n: number; of?: [number, number, number, number] };
// The last house is cut in half by the room boundary. Its two halves share the same picture.
const sill = (south: boolean, press: boolean): Pick<Print, 'n' | 'of'> => ({
  n: south ? 2 : 0, of: south === press ? [0.5, 0, 1, 1] : [0, 0, 0.5, 1],
});
type Section = [x: number, foot: number, ridge: number, back: number, height: number];

// Along the last deck, pairs of points on the two red edges. The folds at the turns are mitres.
const deck = [
  [-10.2, -2, -3.8, -2], [-9.2, -6.55, -4.8, -2.35],
  [-3.1, -6.55, -3.1, -2.35], [6.9, -6.55, 6.9, -2.35],
  [12.5, -6.55, 7.7, -2.35], [12.5, 0, 7.7, 0],
  [12.5, 1.98, 7.7, 6.62], [12.7, 1.98, 12.7, 6.62], [14, 1.98, 14, 6.62],
];

// Keep a way behind the eaves to the bed, and let the last roofs point into the rings of the pump.
// Keep the flat half exactly in register at the sill, from 29.5% to 3% of the strip.
const flat = (x: number, side: number): Section =>
  [x, -3.7 + side * 2.32 * 0.41, -3.7 + side * 2.32 * 0.94, -3.7 + side * 2.32, 0];
const north: Section[] = [
  flat(-36, -1), flat(-34.7, -1),
  [-32, -5.25, -7.1, -7.85, 0.68], [-29, -3.65, -5.85, -7.3, 1.6],
  [-26, -2.55, -4.85, -7.6, 2.6], [-23, -1.65, -4.15, -7.8, 3.2],
  [-20.6, -1.7, -4.2, -7.4, 2.55],
];
const south: Section[] = [
  flat(-36, 1), flat(-34.7, 1),
  [-32, 0.55, 2.4, 3.35, 0.8], [-29, 2.25, 4.65, 6.5, 1.6],
  [-26, 3.85, 6.15, 8.2, 2.8], [-23, 5.6, 7.7, 8.7, 1.94],
];

const paper = { tex: 'plain', tint: 0xf6e4d0, cell: 99 } satisfies Coat;
/** The live woven fronts and the walkable cloth take their corners from the same cut. */
export function street(press: boolean, m?: Mason) {
  const prints: Print[] = [];
  if (press) {
    for (let j = 1; j < deck.length; j++) {
      const at = (i: number, t: number, up = 0): P => {
        const [x, z, X, Z] = deck[i];
        return [mix(x, X, t), 18.018 + up, mix(z, Z, t)];
      };
      const band = (a: number, b: number, tint: number, up = 0) => {
        if (m) facing(m, [at(j - 1, a, up), at(j - 1, b, up), at(j, b, up), at(j, a, up)], [0, 23, 0], deco({ tex: paper.tex, tint }));
      };
      band(0, 1, paper.tint);
      band(0.305, 0.695, 0xd4b59e, 0.008);
      for (const side of [0, 1]) {
        band(side, mix(side, 0.5, 0.04), 0xc8402c, 0.01);
        // Leave the tight inside of each mitre unprinted.
        const count = (side ? [0, 0, 1, 5, 0, 1, 3, 2, 1] : [0, 2, 3, 5, 3, 3, 1, 0, 1])[j];
        for (let i = 0; i < count; i++) {
          const corner = (u: number, v: number): P => {
            const w = mix(side, 0.5, 0.59 - 0.53 * v), a = at(j - 1, w), b = at(j, w),
              t = (i + (side ? 1 - u : u)) / count;
            return [mix(a[0], b[0], t), 18.018, mix(a[2], b[2], t)];
          };
          const pattern = j === deck.length - 1 ? sill(!!side, true) : { n: (j + i + 3 * side) % 6 };
          prints.push({ ...pattern, face: [corner(0, 0), corner(1, 0), corner(1, 1), corner(0, 1)] });
        }
      }
    }
    return prints;
  }
  if (m) {
    // The last tread loses its warm colour in the night, where the first three stitches begin.
    m.quad([-36, 0.018, -2.795], [-33.4, 0.018, -2.795], [-33.4, 0.018, -4.605], [-36, 0.018, -4.605],
      deco({ tex: 'plain', tint: 0xd4b59e }));
  }
  for (const row of [north, south]) {
    const side = row === north ? -1 : 1;
    for (let j = 1; j < row.length; j++) {
      const [a, b] = side < 0 ? [row[j - 1], row[j]] : [row[j], row[j - 1]];
      const toe = ([x, z]: Section): P => [x, x < -34 ? 0.018 : 0, z],
        peak = ([x, , z, , h]: Section): P => [x, h + 0.018, z],
        // Leave a level fold along the ridge. A sharp crease sheds a runner on the bend.
        fold = ([x, , z, back, h]: Section): P => [x, h + 0.018, z + side * Math.min(0.96, Math.abs(back - z) * 0.68)],
        hem = ([x, , , z]: Section): P => [x, 0, z];
      const face: Quad = [toe(a), toe(b), peak(b), peak(a)];
      prints.push({ ...(j === 1 ? sill(side > 0, false) : { n: (j + (side < 0 ? 0 : 3)) % 6 }), face });
      if (!m) continue;
      // The backing and its print share one diagonal even on the most twisted front.
      const cloth: Coat = { ...paper, solid: 'cloth', tint: j < 3 ? 0xf6e4d0 : 0x9192be };
      m.quad(...face, j === 1 ? deco(paper) : cloth);
      if (j === 1) continue;
      const back = { ...cloth, tint: side < 0 ? 0x665d99 : 0xa45165 };
      m.quad(peak(a), peak(b), fold(b), fold(a), { ...cloth, tint: side < 0 ? 0x8876aa : 0xc47678 });
      m.quad(fold(a), fold(b), hem(b), hem(a), back);
      if (j === row.length - 1) {
        const end = row[j];
        facing(m, [toe(end), peak(end), fold(end), hem(end)], [0, 1, 0], back);
      }
    }
  }
  return prints;
}
