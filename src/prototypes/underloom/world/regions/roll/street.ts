/** The street goes through the slot already printed. In the square it stands up again. */
import { deco, dist, facing, mix, tube, type Coat, type Mason, type P } from './wound';

type Quad = [P, P, P, P];
type Print = { face: Quad; n: number; reverse?: number; of?: [number, number, number, number] };
// The last house is cut in half by the room boundary. Its two halves share the same picture.
const sill = (south: boolean, press: boolean): Pick<Print, 'n' | 'of'> => ({
  n: south ? 5 : 4, of: south === press ? [0.5, 0, 1, 1] : [0, 0, 0.5, 1],
});
type Section = [x: number, foot: number, ridge: number, back: number, height: number];

// Along the last deck, pairs of points on the two red edges. The folds at the turns are mitres.
const deck = [
  [-10.2, -2, -3.8, -2], [-9.2, -6.55, -3.65, -2.35],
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
const red = 0xba483e;
const thread = deco({ tex: 'plain', tint: 0xffdaa2, glow: 0.19 });
const between = (a: P, b: P, t: number): P => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

/** Red binding on the edge, the same running stitch as the roads, only closer together. */
function binding(m: Mason, a: P, b: P, width = 0.065) {
  tube(m, [a, b], width, { tex: 'plain', tint: red, glow: 0.12 }, { n: 6 });
  const count = Math.ceil(dist(a, b) / 0.44);
  for (let i = 0; i < count; i++) {
    const point = (t: number): P => {
      const p = between(a, b, (i + t) / count);
      p[1] += width;
      return p;
    };
    m.bar(point(0.16), point(0.72), 0.022, thread, 4);
  }
}

/** A flat pattern between two cuts. Never warp a house to make it fit a corner. */
function deckPrint(prints: Print[], x: number, z: number, dx: number, dz: number, n: number[]) {
  const depth = 1.08 / Math.hypot(dx, dz);
  const p = (t: number, v: number): P => [x + t * dx + v * dz * depth, 18.018, z + t * dz - v * dx * depth];
  n.forEach((house, i) => prints.push({ n: house, face: [p(i, 0), p(i + 1, 0), p(i + 1, 1), p(i, 1)] }));
}

/** A feathered edge on the same felt as the paving. It follows the foot of the folded cloth. */
function shadow(m: Mason, a: P, b: P, dx: number, dz: number) {
  const p = (x: P, k: number): P => [x[0] + dx * k, 0.006, x[2] + dz * k];
  if ((b[0] - a[0]) * dz > (b[2] - a[2]) * dx) [a, b] = [b, a];
  const shade = [0x525478, 0x7884bf, 0x8490d0];
  for (const [j, u, v] of [[0, 0, 0.34], [1, 0.34, 1]]) {
    m.quad(p(a, u), p(b, u), p(b, v), p(a, v), deco({ tex: 'felt', foot: 0 }), undefined,
      { tint: [shade[j], shade[j], shade[j + 1], shade[j + 1]] });
  }
}

/** The live woven fronts and the walkable cloth take their corners from the same cut. */
export function street(press: boolean, m?: Mason) {
  const prints: Print[] = [];
  if (press) {
    for (let j = 1; j < deck.length; j++) {
      const at = (i: number, t: number, up = 0): P => {
        const [x, z, X, Z] = deck[i];
        return [mix(x, X, t), 18.018 + up, mix(z, Z, t)];
      };
      // The press and the square have different light. Cool the cloth under the iron, while it still has the press's lamps.
      const band = (a: number, b: number, tint: number, up = 0, shade = tint) => {
        if (!m) return;
        const face: Quad = [at(j - 1, a, up), at(j - 1, b, up), at(j, b, up), at(j, a, up)];
        if (j === deck.length - 1 && a < b) m.quad(...face, deco(paper), undefined, { tint: [tint, tint, shade, shade] });
        else facing(m, face, [0, 23, 0], deco({ tex: paper.tex, tint }));
      };
      band(0, 1, paper.tint, 0, 0xb9a9cc);
      band(0.305, 0.695, 0xd4b59e, 0.008, 0xa58996);
      for (const side of [0, 1]) band(side, mix(side, 0.5, 0.04), red, 0.01);
      if (m && [1, 4, 6].includes(j)) binding(m, at(j, 0), at(j, 1), 0.036);
    }
    deckPrint(prints, -7.35, -5.36, 1.5, 0, [0, 3, 1, 4, 5, 2, 0, 3, 2, 5, 4, 1]);
    deckPrint(prints, 7.4, -3.55, -1.55, 0, [2, 1, 0, 3, 2, 4, 5]);
    deckPrint(prints, 11.25, -4.82, 0, 1.64, [0, 3, 5, 4]);
    deckPrint(prints, 9, 4.95, 0, -1.4, [5, 3, 1, 0, 4]);
    deckPrint(prints, 12.6, 5.4, -1.47, 0, [5, 1]);
    for (const south of [false, true]) {
      const p = (u: number, v: number): P => [14 - 1.3 * (south ? u : 1 - u), 18.018, 4.3 + (south ? 1 : -1) * 2.32 * (0.41 + 0.53 * v)];
      prints.push({ ...sill(south, true), face: [p(0, 0), p(1, 0), p(1, 1), p(0, 1)] });
    }
    return prints;
  }
  if (m) {
    // The last tread loses its warm colour in the night, where the first three stitches begin.
    const road = (i: number, row: Section[]): P => [row[i][0], [0.026, 0.018, 0.006][i], row[i][1]];
    m.quad(road(0, south), road(1, south), road(1, north), road(0, north),
      deco({ tex: 'plain' }), undefined, { tint: [0xe1c6ac, 0x94866e, 0x94866e, 0xe1c6ac] });
    m.quad(road(1, south), road(2, south), road(2, north), road(1, north),
      deco({ tex: 'felt', foot: 0 }), undefined, { tint: [0xd4b59e, 0x8490d0, 0x8490d0, 0xd4b59e] });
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
      const pattern = j === 1 ? sill(side > 0, false) : { n: (side < 0 ? [1, 4, 0, 2, 3] : [3, 5, 2, 4])[j - 2] };
      prints.push({ ...pattern, face });
      if (j > 2) prints.push({ n: pattern.n, reverse: side, face: [fold(a), fold(b), hem(b), hem(a)], of: [0, 1, 1, 0] });
      if (!m) continue;
      // The backing and its print share one diagonal even on the most twisted front.
      const cloth = { ...paper, solid: 'cloth', tint: 0x9192be } satisfies Coat;
      const edge = ([x]: Section) => x < -34 ? paper.tint : x === -32 ? 0xbab2c8 : cloth.tint;
      m.quad(...face, j === 1 ? deco(paper) : cloth, undefined, { tint: [edge(a), edge(b), edge(b), edge(a)] });
      binding(m, fold(a), fold(b));
      if (j === 1) continue;
      shadow(m, toe(a), toe(b), 0, -side * 0.52);
      shadow(m, hem(a), hem(b), 0, side * 0.58);
      const back = { ...cloth, tex: 'felt', tint: side < 0 ? 0x777ca9 : 0xa16a7d, foot: 0.34 };
      m.quad(peak(a), peak(b), fold(b), fold(a), { ...cloth, tint: side < 0 ? 0x8876aa : 0xc47678 });
      m.quad(fold(a), fold(b), hem(b), hem(a), { ...back, foot: 0 }, undefined,
        { tint: [back.tint, back.tint, 0x584563, 0x584563] });
      if (j === row.length - 1) {
        const end = row[j];
        facing(m, [toe(end), peak(end), fold(end), hem(end)], [0, 1, 0], back);
        shadow(m, toe(end), hem(end), 0.54, 0);
        binding(m, fold(end), peak(end));
        binding(m, peak(end), toe(end));
        // The end is tucked under, in two laps. The cut cloth is held shut across the diagonal.
        const tip = (p: P, out: number): P => [p[0] + out, p[1], p[2]];
        const lap = tip(between(toe(end), hem(end), 0.33), 0.012);
        const top = tip(fold(end), 0.012);
        facing(m, [lap, top, tip(hem(end), 0.012), lap], [0, 1, 0], { ...back, tint: side < 0 ? 0x9991c3 : 0xcb8a86, solid: false });
        const n = Math.ceil(dist(lap, top) / 0.35);
        for (let i = 0; i < n; i++) {
          const at = (s: number, across: number): P => {
            const p = tip(between(lap, top, (i + s) / n), 0.012);
            p[2] += side * across;
            return p;
          };
          m.bar(at(0.23, -0.08), at(0.6, 0.08), 0.024, thread, 5);
        }
      }
    }
  }
  return prints;
}
