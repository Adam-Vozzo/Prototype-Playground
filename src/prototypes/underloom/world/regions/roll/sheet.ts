/** The sheet the outermost room is in: where its two layers are, for the shape that builds them and for the picture that is woven into them. */

type Q = [x: number, y: number];
/** `pile`: how far east the folds come that it runs out of. `hole`: eaten, where the clock was. `pool`: where the light from there lies, x and z. */
export const OUTER = { deck: 14, pile: -24, top: 31.7, hole: { x: 3, y: 23.4, R: 2 }, pool: [5, -0.8] as Q };

const ease = (t: number) => ((t = Math.max(0, Math.min(1, t))), t * t * (3 - 2 * t)),
  mix = (a: number, b: number, t: number) => a + (b - a) * t;
const curl = (t: number) => 1 - Math.sqrt(Math.max(0, 1 - t * t));
/** The inner faces stand straight to head height and close round the door at the east end. */
export const outerWall = {
  n(x: number, y: number) {
    const w = ease((x + 22) / 12),
      over = Math.max(0, (y - 18) / 13.7),
      z = -11.36 + w * (13.2 * curl(over) + 0.3 * Math.min(1, over * 5) * Math.sin(x * 0.42 + y * 0.25));
    return mix(z, Math.max(z, -4.5), ease((x - 21.5) / 9));
  },
  s(x: number, y: number) {
    const w = ease((x + 28) / 5),
      over = Math.max(0, (y - 19.8) / 11.9),
      z = 11.36 - w * (7.9 * curl(over) + 0.25 * Math.min(1, over * 5) * Math.sin(x * 0.36 + 2));
    return mix(z, Math.min(z, 4.9), ease((x - 21.5) / 9));
  },
};
export const courses = [13, 16, 18, 19.7, OUTER.hole.y - OUTER.hole.R, OUTER.hole.y, OUTER.hole.y + OUTER.hole.R, 27.2, 28.7, 30.2, 31.05, 31.54, OUTER.top];
/** The faces it is made of, each as its four corners the way one sees them from inside. */
export function outerCells(side: 'n' | 's'): [Q, Q, Q, Q][] {
  const { pile, hole } = OUTER,
    { x, y, R } = hole,
    n = side === 'n',
    xs = n ? [pile - 1.4, -21, -18, -16.5, -15, -12, -8.5, -6, -2.5, x - R, x + R, 7, 11.5, 14.7, 18.5, 22.1, 24, 25.5, 27, 28.5, 30, 31.4] : [pile - 1.4, -20, -16.5, -12, -8.5, -4, 0, 4, 7, 12, 14.7, 20, 22.1, 24, 25.5, 27, 28.5, 30, 31.4],
    ys = courses,
    out: [Q, Q, Q, Q][] = [];
  for (let i = 1; i < xs.length; i++)
    for (let j = 1; j < ys.length; j++) {
      const [x0, x1, y0, y1] = [xs[i - 1], xs[i], ys[j - 1], ys[j]];
      if (n && x0 >= x - R && x1 <= x + R && y0 >= y - R && y1 <= y + R) continue;
      out.push(n ? [[x0, y0], [x1, y0], [x1, y1], [x0, y1]] : [[x1, y0], [x0, y0], [x0, y1], [x1, y1]]);
    }
  if (n) {
    // What is left of the square the hole is in.
    const at = (i: number, edge: boolean): Q => {
      const a = (i / 16) * Math.PI * 2,
        [c, s] = [Math.cos(a), Math.sin(a)],
        q = edge ? R / Math.max(Math.abs(c), Math.abs(s)) : R * (0.86 + 0.05 * Math.sin(i * 2.4));
      return [x + c * q, y + s * q];
    };
    for (let i = 0; i < 16; i++) out.push([at(i, true), at(i + 1, true), at(i + 1, false), at(i, false)]);
  }
  return out;
}
