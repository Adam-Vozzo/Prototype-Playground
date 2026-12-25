/** Rounded cloth and people: rings joined into a skin, with a colour per ring, a tint per panel and proper soft normals. */
import { rgb } from '../core/math';
import type { Shape } from '../look/mesh';
import { tileIndex, type Tile } from '../look/tiles';

export interface Ring {
  y: number;
  x?: number;
  z?: number;
  /** Half width, then depth in front of and behind the centre (`b` defaults to `f`, `f` to `rx`). */
  rx: number;
  f?: number;
  b?: number;
  /** Squareness: 1 is an ellipse, towards 0 is a box. */
  sq?: number;
  /** Lifts the back of the ring and lowers the front (metres at the extremes), for hems and collars. */
  tilt?: number;
  /** Lifts the sides. */
  side?: number;
  color: number;
}
export interface Skin {
  sides?: number;
  tile?: Tile;
  /** Whole texture repeats around, and repeats per metre along. */
  round?: number;
  along?: number;
  smooth?: boolean;
  glow?: number;
  sway?: number;
  /** Multiplies the colour of a column of faces; column 0 starts at the front and they run to the model's left. */
  panel?: (side: number, row: number) => number;
  /** Scales the ring around its edge (1 = as given): scallops, dents, folds. */
  shape?: (angle: number, row: number) => number;
  /** Only part of the way round, radians; 0 is the front, + is the model's left. */
  from?: number;
  to?: number;
  /** Close the first or last ring. */
  capStart?: boolean;
  capEnd?: boolean;
  /** The row of faces that is surely outside, for skins that fold back in on themselves (default: the middle one). */
  outer?: number;
  /** Turn the skin inside out. */
  inside?: boolean;
}

const TAU = Math.PI * 2;
type P = [number, number, number];

export function loft(s: Shape, rings: readonly Ring[], o: Skin = {}): Shape {
  const N = o.sides ?? 10;
  const from = o.from ?? 0;
  const to = o.to ?? TAU;
  const whole = to - from > TAU - 1e-4;
  const at: P[][] = rings.map((r, j) => {
    const f = r.f ?? r.rx;
    const b = r.b ?? f;
    const e = r.sq ?? 1;
    return Array.from({ length: N + 1 }, (_, i): P => {
      // the last column of a closed skin is exactly the first, or a crack shows
      const a = from + ((to - from) * (whole ? i % N : i)) / N;
      const sx = Math.sin(a);
      const cz = Math.cos(a);
      const k = o.shape ? o.shape(a, j) : 1;
      const px = Math.sign(sx) * Math.abs(sx) ** e * r.rx * k;
      const pz = Math.sign(cz) * Math.abs(cz) ** e * (cz >= 0 ? f : b) * k;
      return [(r.x ?? 0) + px, r.y - (r.tilt ?? 0) * cz + (r.side ?? 0) * sx * sx, (r.z ?? 0) + pz];
    });
  });
  // area-weighted normals on the shared grid
  const nor: P[][] = at.map((r) => r.map((): P => [0, 0, 0]));
  const faceN = (a: P, b: P, c: P): P => {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    return [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  };
  const add = (n: P, d: P) => {
    n[0] += d[0];
    n[1] += d[1];
    n[2] += d[2];
  };
  const flat: P[][] = [];
  for (let j = 0; j < at.length - 1; j++) {
    flat.push([]);
    for (let i = 0; i < N; i++) {
      const [a, b, c, d] = [at[j][i], at[j][i + 1], at[j + 1][i + 1], at[j + 1][i]];
      const n1 = faceN(a, b, c);
      const n2 = faceN(a, c, d);
      const n: P = [n1[0] + n2[0], n1[1] + n2[1], n1[2] + n2[2]];
      flat[j].push(n);
      for (const v of [nor[j][i], nor[j][i + 1], nor[j + 1][i + 1], nor[j + 1][i]]) add(v, n);
    }
  }
  if (whole) for (const r of nor) {
    const sum: P = [r[0][0] + r[N][0], r[0][1] + r[N][1], r[0][2] + r[N][2]];
    r[0] = [...sum];
    r[N] = [...sum];
  }
  // rings may run up or down: make the outside the outside
  const mid = o.outer ?? Math.floor((at.length - 1) / 2);
  let out = 0;
  for (let i = 0; i < N; i++) {
    const c = rings[mid];
    const p = at[mid][i];
    const n = flat[Math.min(mid, flat.length - 1)][i];
    out += n[0] * (p[0] - (c.x ?? 0)) + n[2] * (p[2] - (c.z ?? 0));
  }
  const turn = out < 0 !== !!o.inside;
  const sg = turn ? -1 : 1;
  const tile = tileIndex(o.tile ?? 'quilt');
  const cols = rings.map((r) => rgb(r.color));
  const round = o.round ?? 1;
  const along = o.along ?? 1;
  let v = 0;
  const vs = rings.map((r, j) => (j ? (v += Math.hypot(r.y - rings[j - 1].y, (r.rx - rings[j - 1].rx) * 0.7) * along) : 0));
  const put = (p: P, n: P, c: readonly number[], k: number, uu: number, vv: number) => {
    const l = (Math.hypot(...n) || 1) * sg;
    s.pos.push(...p);
    s.nor.push(n[0] / l, n[1] / l, n[2] / l);
    s.col.push(Math.min(1, c[0] * k), Math.min(1, c[1] * k), Math.min(1, c[2] * k));
    s.uvs.push(uu, vv);
    s.dat.push(tile, o.sway ?? 0, o.glow ?? 0, 0);
  };
  const tri = (a: () => void, b: () => void, c: () => void) => (turn ? (a(), c(), b()) : (a(), b(), c()));
  for (let j = 0; j < at.length - 1; j++)
    for (let i = 0; i < N; i++) {
      const k = o.panel?.(i, j) ?? 1;
      const V = (jj: number, ii: number) => () => put(at[jj][ii], o.smooth === false ? flat[j][i] : nor[jj][ii], cols[jj], k, (ii / N) * round, vs[jj]);
      tri(V(j, i), V(j, i + 1), V(j + 1, i + 1));
      tri(V(j, i), V(j + 1, i + 1), V(j + 1, i));
    }
  const cap = (j: number, up: number) => {
    const r = rings[j];
    const y = at[j].slice(0, N).reduce((q, p) => q + p[1], 0) / N;
    const c: P = [r.x ?? 0, y, r.z ?? 0];
    for (let i = 0; i < N; i++) {
      const a = at[j][i];
      const b = at[j][i + 1];
      const n = faceN(c, a, b);
      const flip = n[1] * up < 0;
      const w: P = flip ? [-n[0] * sg, -n[1] * sg, -n[2] * sg] : [n[0] * sg, n[1] * sg, n[2] * sg];
      const V = (p: P, uu: number) => put(p, w, cols[j], 1, uu, p[2] * along);
      V(c, 0);
      if (flip) (V(b, 0.5), V(a, 0));
      else (V(a, 0), V(b, 0.5));
    }
  };
  if (o.capStart) cap(0, rings[0].y < rings[1].y ? -1 : 1);
  if (o.capEnd) cap(rings.length - 1, rings[rings.length - 1].y > rings[rings.length - 2].y ? 1 : -1);
  return s;
}
