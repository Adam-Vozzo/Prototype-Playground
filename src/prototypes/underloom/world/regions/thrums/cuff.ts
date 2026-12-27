/**
 * Where the Warrens' quilt goes over a rib into the Jaw Run (th-12). One piece of cloth in two rooms: both ask here how high it lies and what colour it is, and each draws its own
 * half up to the line between them. In here u runs east from that line, v south from the middle of the opening, and y is up from its sill.
 * North of the middle is the way everybody goes, worn, at the height of the sill. South of it the cloth lies over the first rib, and that is the lip: one looks down from it
 * at whoever lives there, and it can't come up.
 */
import { Vector3 } from 'three';
import { flat } from './air';
import { blend } from './dress';
import { c, type Coat, type Mason, type P } from './bits';

const smooth = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** Slept under for years: the hills and the walls are all honey and rose and dry sage, so that a lamp, a front door and a red hem are what one sees. */
const WORN = [0xf0a838, 0xd89c50, 0xe88860, 0xf4c878, 0xc8a850, 0xe0984c, 0xe4a070, 0xdc8478, 0xeca47c];
/** What colour a piece is, always the same for the same place. */
export const worn = (i: number, j: number) => WORN[((((i * 5 + j * 3 + ((i * j) % 4) * 2) % 9) + 9) % 9)];
/** How high the lip is, and where the worn way runs. */
export const LIP = 2.9,
  TRACK = -1.5;
/** Along the rib: the line of the lip, which goes south as it goes in. */
const crest = (u: number) => 2.35 + 1.5 * smooth(3, 8.4, u);
/** How far into the Jaw Run it reaches. */
const reach = (v: number) => 1.5 + 2.9 * smooth(-3.8, -1.9, v) + 4.4 * smooth(-0.8, 2.4, v) - 4.4 * smooth(6, 8.2, v);
/** The cloth above the sill. */
export function cuffAt(u: number, v: number) {
  // How far in from the foot of it, round its corners.
  const R = 2,
    e = R - Math.hypot(Math.max(0, u - 8 + R), Math.max(0, crest(u) - 1.55 + R - v, v - 7.4 + R));
  // Over the rib: too steep for anybody to climb, and round on top.
  return (
    LIP * smooth(-8.8, -2.2, u) * (0.86 * smooth(0, 1.05, e) + 0.14 * smooth(0.7, 2, e)) +
    // Pushed up against the side of the gap, so that nobody goes through with their shoulder to it: the camera would have no room.
    2.2 * smooth(3.15, 4.1, v) * smooth(7, 5, v) * smooth(2.8, 0.8, Math.abs(u))
  );
}
/** The outline of the gap, from the foot of its north side over the top to the lip on its south side: low over the way, high over whoever stands on the lip. */
const EDGE: [v: number, y: number][] = [[-3.62, -0.1], [-3.6, 1.5], [-3.3, 2.9], [-2.5, 3.9], [-1.4, 4.5], [-0.1, 5], [1.2, 5.7], [2.3, 6.2], [3.3, 6], [3.85, 5.2], [3.97, 3.9], [3.98, 1.6]];
const edge = (t: number): [number, number] => {
  const q = c.spline(EDGE.map(([v, y]): P => [v, y, 0]), 45),
    i = Math.min(q.length - 2, Math.floor(t * (q.length - 1))),
    k = t * (q.length - 1) - i;
  return [c.mix(q[i][0], q[i + 1][0], k), c.mix(q[i][1], q[i + 1][1], k)];
};

export interface Half {
  /** Its own measure for a place in this one. */
  at(u: number, v: number, y: number): P;
  /** What lies under it, above the sill. */
  under(u: number, v: number): number;
  /** What the way is worn to. */
  trodden: number;
  glow: number;
  /** What the wall beside the gap looks like, at a height. */
  wall(y: number): [tint: number, glow: number];
}
/** Half as wide as the hole in the two walls, and how high it is, a little over: th-12 in the plan. */
const HOLE = [4.1, 6.75];
/** The size of a piece, as on the Warrens' hills, and their corner. */
const PIECE = 35 / 18,
  CELL = PIECE / 4,
  I0 = -35.5,
  J0 = -16.8;

/** One room's half of it: `side` -1 the Warrens, 1 the Jaw Run. */
export function cuff(m: Mason, side: 1 | -1, h: Half) {
  const wide = side < 0 ? [-9.2, 0] : [0, 9],
    span = side < 0 ? [-4.6, 4.7] : [-4.3, 7.6],
    grid = (a: number, b: number, o: number) => {
      const list = [a];
      for (let k = Math.ceil((a - o) / CELL + 0.2); o + k * CELL < b - 0.1; k++) list.push(o + k * CELL);
      return [...list, b];
    },
    U = grid(wide[0], wide[1], I0),
    V = grid(span[0], span[1], J0),
    end = (v: number) => (side < 0 ? 0 : reach(v)),
    // Stuffed between its seams, and thin at its hem.
    puff = (u: number, v: number) => Math.sqrt(Math.abs(Math.sin(((u - I0) / PIECE) * Math.PI) * Math.sin(((v - J0) / PIECE) * Math.PI))),
    hem = (u: number, v: number) => Math.min(side < 0 ? smooth(-9.2, -8.5, u) : smooth(end(v), end(v) - 0.7, u), smooth(-4.6, -4, v), side < 0 ? 1 : smooth(7.6, 6.9, v)),
    way = (u: number, v: number) => smooth(1.5, 0.9, Math.abs(v - TRACK)) * smooth(-8.6, -5, u),
    high = (u: number, v: number) => Math.max(h.under(u, v) + 0.03, cuffAt(u, v) + hem(u, v) * (0.1 + 0.13 * puff(u, v) * (1 - way(u, v) * 0.7))),
    nor = (u: number, v: number): P => new Vector3(high(u - 0.12, v) - high(u + 0.12, v), 0.24, high(u, v - 0.12) - high(u, v + 0.12)).normalize().toArray() as P,
    put = (u: number, v: number, o = 0): P => h.at(u, v, high(u, v) + o),
    look = (u: number, v: number, tint: number): [number, number] => {
      const p = puff(u, v),
        w = way(u, v);
      return [c.shade(blend(tint, h.trodden, w * 0.72), 0.74 + p * 0.34), h.glow + Math.min(0.14, cuffAt(u, v) * 0.05) - w * 0.05];
    };
  for (let i = 1; i < U.length; i++)
    for (let j = 1; j < V.length; j++) {
      const cut = (u: number, v: number): [number, number] => [side < 0 ? u : Math.min(u, end(v)), v],
        four = [cut(U[i - 1], V[j]), cut(U[i], V[j]), cut(U[i], V[j - 1]), cut(U[i - 1], V[j - 1])];
      if (four[1][0] - four[0][0] < 0.02 && four[2][0] - four[3][0] < 0.02) continue;
      const tint = worn(Math.floor(((U[i - 1] + U[i]) / 2 - I0) / PIECE), Math.floor(((V[j - 1] + V[j]) / 2 - J0) / PIECE)),
        looks = four.map(([u, v]) => look(u, v, tint));
      m.quad(...(four.map(([u, v]) => put(u, v)) as [P, P, P, P]), { tex: 'roving', solid: 'cloth', cell: 99 }, four.map(([u, v]): [number, number] => [u / 3, -v / 3]), { nor: four.map(([u, v]) => nor(u, v)), tint: looks.map((l) => l[0]), glow: looks.map((l) => l[1]) });
    }
  // The same big stitches across its seams as on the hills.
  const thread = (tint: number): Coat => flat(c.shade(blend(tint, 0xffd8a0, 0.3), 0.92), h.glow - 0.06),
    inside = (u: number, v: number) => u > wide[0] + 0.5 && u < (side < 0 ? -0.2 : end(v) - 0.4) && v > span[0] + 0.5 && v < span[1] - 0.6;
  for (let i = Math.ceil((wide[0] - I0) / PIECE); I0 + i * PIECE < wide[1]; i++)
    for (let k = 0; k < 9; k++) {
      const [u, v] = [I0 + i * PIECE, span[0] + 0.8 + k * 1.24];
      if (!inside(u, v) || !inside(u + 0.2, v)) continue;
      m.quad(put(u - 0.2, v + 0.1, 0.03), put(u + 0.2, v, 0.03), put(u + 0.2, v - 0.1, 0.03), put(u - 0.2, v, 0.03), { ...thread(worn(i, k)), double: true });
    }
  for (let j = Math.ceil((span[0] - J0) / PIECE); J0 + j * PIECE < span[1]; j++)
    for (let u = wide[0] + 0.7; u < wide[1]; u += 1.24) {
      const v = J0 + j * PIECE;
      if (!inside(u, v)) continue;
      m.quad(put(u, v + 0.2, 0.03), put(u + 0.1, v + 0.2, 0.03), put(u, v - 0.2, 0.03), put(u - 0.1, v - 0.2, 0.03), { ...thread(worn(u | 0, j)), double: true });
    }
  // Bound at its end, like any quilt.
  const bound: P[] = Array.from({ length: 27 }, (_, i) => {
    const v = c.mix(span[0], span[1], i / 26);
    return put(side < 0 ? wide[0] + 0.06 : end(v) - 0.05, v, 0.04);
  });
  c.tube(m, bound, 0.13, { tex: 'roving', tint: 0xf0c49c, solid: false, cell: 99, glow: h.glow }, { n: 6 });

  /* The gap: the tent comes in from one side, turns over, and is rolled back on the other. No post and no lintel. */
  const N = 30,
    out = [0, 0.3, 0.6, 0.85, 1],
    ring = (t: number, o: number): P => {
      const [v, y] = edge(t),
        // From its middle outwards, more the farther from the line.
        k = side < 0 ? 2 * o ** 2.6 : 0.62 * (o / 0.85) ** 2.2,
        [dv, dy] = [v - 0.1, Math.max(0.2, y - 2.2) * 0.9],
        l = Math.hypot(dv, dy),
        // The tent is drawn into the gap from all round, so that nothing says where its wall ends.
        into = side < 0 ? 0.68 * (1 - (1 - o) ** 2.4) : o,
        sag = 0.16 * Math.abs(Math.sin(t * Math.PI * 7)) * smooth(0.12, 0.3, t) * smooth(0.95, 0.8, t);
      return h.at(side * into, v + (dv / l) * k, y + (dy / l) * k - sag * (1 - o * 0.5));
    };
  for (let i = 0; i < N; i++)
    for (let j = 1; j < out.length; j++) {
      const [a, b] = [i / N, (i + 1) / N],
        tint = side < 0 ? blend(worn(Math.floor(i / 4) + 3, 4), 0xdc9460, 0.35) : worn(Math.floor(i / 4) + 5, 4),
        seam = (n: number) => (n % 4 ? 1.02 : 0.76),
        pts = [ring(a, out[j - 1]), ring(b, out[j - 1]), ring(b, out[j]), ring(a, out[j])] as [P, P, P, P];
      m.quad(...pts, { tex: 'roving', solid: 'cloth', cell: 99, double: true, glow: h.glow + 0.04 }, [[a * 5, out[j - 1] / 3], [b * 5, out[j - 1] / 3], [b * 5, out[j] / 3], [a * 5, out[j] / 3]], { tint: [seam(i), seam(i + 1), seam(i + 1), seam(i)].map((s, n) => c.shade(tint, s * (n < 2 ? 0.8 + out[j - 1] * 0.2 : 0.8 + out[j] * 0.2))) });
    }
  // The hole behind it has corners. Whatever each wall is made of fills them.
  const rim = (t: number): P => {
      const [v, y] = edge(t),
        [dv, dy] = [v - 0.1, y - 2.2],
        k = Math.min(...[dv ? (Math.sign(dv) * HOLE[0] - 0.1) / dv : 99, dy > 0 ? (HOLE[1] - 2.2) / dy : 99].filter((q) => q > 0));
      return h.at(side * 0.67, 0.1 + dv * Math.max(1, k), 2.2 + dy * Math.max(1, k));
    },
    near = (t: number): P => {
      // On the far side it would show inside the gap: there it begins behind the cloth.
      if (side > 0) return ring(t, 0.62);
      const [v, y] = edge(t);
      return h.at(side * 0.67, v, y - 0.2);
    };
  for (let i = 0; i < N; i++) {
    const pts = [near(i / N), near((i + 1) / N), rim((i + 1) / N), rim(i / N)] as [P, P, P, P],
      looks = pts.map((p) => h.wall(p[1] - h.at(0, 0, 0)[1]));
    m.quad(...pts, { tex: 'roving', solid: 'cloth', cell: 99, double: true }, undefined, { tint: looks.map((l) => l[0]), glow: looks.map((l) => l[1]) });
  }
  if (side < 0) return;
  // What is rolled back lies thick, and is tied down where the pieces meet.
  const roll = Array.from({ length: N + 1 }, (_, i) => ring(i / N, 0.98)),
    R = 0.46;
  for (let i = 0; i < N; i += 4) c.tube(m, roll.slice(i, Math.min(N, i + 4) + 1), (t) => R * (0.78 + 0.26 * Math.sin(t * Math.PI)), { tex: 'roving', tint: worn(i / 4 + 1, 6), solid: false, cell: 99, glow: h.glow + 0.06 }, { n: 8 });
}
