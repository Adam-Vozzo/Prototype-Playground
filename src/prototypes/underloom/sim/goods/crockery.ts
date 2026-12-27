/**
 * The best china, as something that can come apart: its paint, its forms, and the pieces each will break into. What it does is in china.ts.
 *
 * Every form is one skin laid over a disc: `a` goes round, `q` goes from the middle (0) to the edge (1). The disc is cut into pieces once, with a
 * star of old cracks through it, so what one sees before the blow is already where it will give.
 */
import * as T from 'three';
import { random, recipe, sheet, type Ink } from '../../look/paint';

export type P = [number, number, number];
const tau = Math.PI * 2;

/* ---------- the paint ---------- */

const GLAZE = '#e6dfd0',
  COBALT = '#274a9c',
  WASH = '#6d8fd0',
  GILT = '#d9a441';
/** Fine brown net in the glaze: how one tells the old china from any that still holds. */
function crazing(c: Ink, w: number, h: number, r: () => number, n: number) {
  c.lineWidth = 1;
  for (let i = 0; i < n; i++) {
    let x = r() * w,
      y = r() * h,
      a = r() * tau;
    c.strokeStyle = `rgba(122,84,48,${0.16 + r() * 0.2})`;
    c.beginPath();
    c.moveTo(x, y);
    for (let k = 0; k < 5; k++) {
      a += (r() - 0.5) * 1.7;
      c.lineTo((x += Math.cos(a) * (6 + r() * 12)), (y += Math.sin(a) * (6 + r() * 12)));
    }
    c.stroke();
  }
  for (let i = 0; i < n / 5; i++) {
    const x = r() * w,
      y = r() * h,
      R = 8 + r() * 22,
      g = c.createRadialGradient(x, y, 0, x, y, R);
    g.addColorStop(0, `rgba(150,104,56,${0.06 + r() * 0.1})`);
    g.addColorStop(1, 'rgba(150,104,56,0)');
    c.fillStyle = g;
    c.fillRect(x - R, y - R, R * 2, R * 2);
  }
}
function flower(c: Ink, x: number, y: number, R: number, n = 7) {
  c.fillStyle = WASH;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * tau;
    c.beginPath();
    c.ellipse(x + Math.cos(a) * R * 0.6, y + Math.sin(a) * R * 0.6, R * 0.46, R * 0.27, a, 0, tau);
    c.fill();
  }
  c.strokeStyle = COBALT;
  c.lineWidth = Math.max(1.4, R * 0.11);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * tau;
    c.beginPath();
    c.ellipse(x + Math.cos(a) * R * 0.6, y + Math.sin(a) * R * 0.6, R * 0.46, R * 0.27, a, 0, tau);
    c.stroke();
  }
  c.fillStyle = COBALT;
  c.beginPath();
  c.arc(x, y, R * 0.24, 0, tau);
  c.fill();
}
function spray(c: Ink, x: number, y: number, a: number, l: number, side: number) {
  c.strokeStyle = COBALT;
  c.lineWidth = 2.4;
  const at = (t: number): [number, number] => [x + Math.cos(a + side * t * 0.9) * l * t, y + Math.sin(a + side * t * 0.9) * l * t];
  c.beginPath();
  c.moveTo(x, y);
  for (let t = 0.1; t <= 1; t += 0.1) c.lineTo(...at(t));
  c.stroke();
  c.fillStyle = COBALT;
  for (let t = 0.25; t < 1; t += 0.17)
    for (const s of [-1, 1]) {
      const [px, py] = at(t),
        b = a + side * t * 1.6 + s * 0.9;
      c.beginPath();
      c.ellipse(px + Math.cos(b) * l * 0.1, py + Math.sin(b) * l * 0.1, l * 0.12, l * 0.045, b, 0, tau);
      c.fill();
    }
}
/** Two moths, a thimble for a house, and a thread between them: what every plate of the service has in the middle. */
function moth(c: Ink, x: number, y: number, s: number, flip: number) {
  for (const [dx, dy, w, h, a] of [[-0.55, -0.3, 0.62, 0.34, 0.5], [0.55, -0.3, 0.62, 0.34, -0.5], [-0.36, 0.3, 0.4, 0.26, -0.5], [0.36, 0.3, 0.4, 0.26, 0.5]]) {
    c.fillStyle = WASH;
    c.strokeStyle = COBALT;
    c.lineWidth = 2.2;
    c.beginPath();
    c.ellipse(x + dx * s, y + dy * s * flip, w * s, h * s, a * flip, 0, tau);
    c.fill();
    c.stroke();
    c.fillStyle = COBALT;
    c.beginPath();
    c.arc(x + dx * s * 1.1, y + dy * s * flip, s * 0.12, 0, tau);
    c.fill();
  }
  c.fillStyle = COBALT;
  c.beginPath();
  c.ellipse(x, y, s * 0.13, s * 0.56, 0, 0, tau);
  c.fill();
}
const band = (c: Ink, S: number, q: number, w: number, ink: string) => {
  // The same rounded square as the platter itself.
  const R = (S / 2) * q;
  c.strokeStyle = ink;
  c.lineWidth = w;
  c.beginPath();
  for (let i = 0; i <= 72; i++) {
    const a = (i / 72) * tau,
      r = R * round(a, 1, 1);
    c.lineTo(S / 2 + Math.sin(a) * r, S / 2 + Math.cos(a) * r);
  }
  c.closePath();
  c.stroke();
};
recipe('china:face', () =>
  sheet(384, 384, (c, r) => {
    const S = 384;
    c.fillStyle = GLAZE;
    c.fillRect(0, 0, S, S);
    band(c, S, 0.88, 38, COBALT);
    band(c, S, 0.985, 7, GILT);
    band(c, S, 0.755, 3, COBALT);
    band(c, S, 0.725, 1.6, GILT);
    // Little white flowers left out of the border, and leaves between them.
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * tau,
        R = (S / 2) * 0.88 * round(a, 1, 1),
        x = S / 2 + Math.sin(a) * R,
        y = S / 2 + Math.cos(a) * R;
      c.fillStyle = i % 2 ? '#a9bfe8' : GLAZE;
      if (i % 2) {
        c.beginPath();
        c.ellipse(x, y, 11, 4.4, -a, 0, tau);
        c.fill();
      } else
        for (let k = 0; k < 5; k++) {
          c.beginPath();
          c.arc(x + Math.cos((k / 5) * tau) * 6, y + Math.sin((k / 5) * tau) * 6, 4.6, 0, tau);
          c.fill();
        }
    }
    for (let i = 0; i < 4; i++) {
      const a = (i / 4 + 0.125) * tau;
      flower(c, S / 2 + Math.cos(a) * 112, S / 2 + Math.sin(a) * 112, 25);
      for (const s of [-1, 1]) spray(c, S / 2 + Math.cos(a) * 100, S / 2 + Math.sin(a) * 100, a + s * 1.5, 58, s * 0.9);
    }
    moth(c, S / 2 - 34, S / 2 - 34, 30, 1);
    moth(c, S / 2 + 38, S / 2 - 18, 24, -1);
    c.fillStyle = WASH;
    c.strokeStyle = COBALT;
    c.lineWidth = 2.6;
    c.beginPath();
    c.moveTo(S / 2 - 24, S / 2 + 58);
    c.lineTo(S / 2 - 17, S / 2 + 20);
    c.quadraticCurveTo(S / 2, S / 2 + 4, S / 2 + 17, S / 2 + 20);
    c.lineTo(S / 2 + 24, S / 2 + 58);
    c.closePath();
    c.fill();
    c.stroke();
    c.fillStyle = GLAZE;
    c.fillRect(S / 2 - 6, S / 2 + 38, 12, 20);
    crazing(c, S, S, r, 150);
  }, 31),
);
recipe('china:body', () =>
  sheet(256, 256, (c, r) => {
    const S = 256;
    c.fillStyle = GLAZE;
    c.fillRect(0, 0, S, S);
    for (const [y, h, ink] of [[34, 9, COBALT], [46, 2, GILT], [204, 5, COBALT], [213, 2, GILT]] as const) (c.fillStyle = ink), c.fillRect(0, y, S, h);
    for (let i = 0; i < 8; i++) {
      c.fillStyle = COBALT;
      c.beginPath();
      c.arc((i + 0.5) * 32, 204, 11, Math.PI, 0);
      c.fill();
    }
    for (const [x, y, R] of [[64, 96, 27], [192, 126, 27], [128, 168, 15], [0, 74, 14], [256, 74, 14], [0, 172, 14], [256, 172, 14]]) flower(c, x, y, R);
    for (const [x, y, a, s] of [[64, 118, 0.7, 1], [192, 148, 2.6, -1], [64, 74, -0.4, -1], [192, 104, 3.6, 1]]) spray(c, x, y, a, 58, s);
    crazing(c, S, S, r, 80);
  }, 37),
);
/** A clean corner of either sheet, for raw edges and metal: their own colours are laid on it. */
const CLEAN: [number, number] = [0.5 / 384, 1 - 0.5 / 384];

/* ---------- the forms ---------- */

/** Radius of a rounded square, `A` by `B`, at the angle `a` (0 is +z). */
export function round(a: number, A: number, B: number, n = 4.4) {
  return 1 / (Math.abs(Math.sin(a) / A) ** n + Math.abs(Math.cos(a) / B) ** n) ** (1 / n);
}
export interface Form {
  tex: 'china:face' | 'china:body';
  at(a: number, q: number): P;
  uv(a: number, q: number, p: P): [number, number];
  thick: number;
  /** How far from the middle each ring of cracks runs. The last is the edge. */
  rings: number[];
  sectors: number;
  /** Does this piece stay in its bed when the rest goes? `a`, `q` of its middle, and where that is. */
  stays(a: number, q: number, p: P, r: number): boolean;
  /** Snouts, ears, knobs: made of round lumps, each going with the piece it sits on. */
  lumps?: { a: number; q: number; balls?: { at: P; r: P; tint?: number }[]; rods?: { from: P; to: P; r: number; r2?: number; tint?: number }[] }[];
  /** Metres of a mend. 0: none. */
  mend: number;
  /** The first so many rings are one piece: a lid that comes off whole. */
  cap?: number;
  /** One can come at it from behind as well: painted on both sides. */
  both?: boolean;
  /** It lies over a hole, and may be looked at from far below. */
  lying?: boolean;
  /** How much of its underside the edge of the hole leaves to be seen, 0 to 1: its border is painted inside that. */
  framed?: number;
  /** What comes off at the first blow already: the pieces at these places. */
  sheds?: [a: number, q: number][];
}
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** A serving dish. Lying (`stand` false) its rim rests on the edge of a hole and the rest hangs in it; standing, it faces +z on its lower edge. */
export function platter(w: number, h: number, stand: boolean, over?: (x: number, z: number) => number): Form {
  const A = w / 2,
    B = h / 2,
    deep = stand ? 0.16 : 0.2;
  return {
    tex: 'china:face',
    lying: !stand,
    thick: Math.min(0.11, 0.035 * Math.min(w, h)),
    rings: [0.24, 0.5, 0.77, 1],
    sectors: 16,
    mend: Math.min(0.36, 0.105 * Math.min(w, h)),
    at(a, q) {
      const r = round(a, A, B) * q,
        x = Math.sin(a) * r,
        z = Math.cos(a) * r,
        y = 0.13 + 0.06 * smooth(0.8, 1, q) - deep * (1 - smooth(0.62, 0.8, q));
      return stand ? [x, B - z, y] : [x, y + (over?.(x, z) ?? 0), z];
    },
    uv: (_a, _q, p) => (stand ? [p[0] / w + 0.5, p[1] / h] : [p[0] / w + 0.5, 0.5 - p[2] / h]),
    // Standing, it hangs together from the top, further down on one side than on the other, and nothing stays that one would trip on.
    stays: (_a, q, p) => {
      const from = Math.atan2(p[0] / A, (p[1] - B) / B);
      return q > 0.8 && (!stand || (from > -2.05 && from < 1.35));
    },
  };
}
/** Anything turned: rows of [height, radius] from the top down. `lay` turns it on its side, top towards -z. */
export function turned(rows: [number, number][], o: { reps?: number; keep?: number; thick?: number; sectors?: number; lay?: number; mend?: number; cap?: number; rings?: number[]; lumps?: Form['lumps']; sheds?: Form['sheds'] } = {}): Form {
  const along = [0];
  for (let i = 1; i < rows.length; i++) along.push(along[i - 1] + Math.hypot(rows[i][0] - rows[i - 1][0], rows[i][1] - rows[i - 1][1]));
  const all = along[along.length - 1];
  return {
    tex: 'china:body',
    thick: o.thick ?? 0.05,
    rings: o.rings ?? [0.2, 0.42, 0.68, 1],
    sectors: o.sectors ?? 12,
    mend: o.mend ?? 0.24,
    at(a, q) {
      const s = q * all;
      let i = 1;
      while (i < rows.length - 1 && along[i] < s) i++;
      const t = (s - along[i - 1]) / (along[i] - along[i - 1] || 1),
        y = rows[i - 1][0] + (rows[i][0] - rows[i - 1][0]) * t,
        r = rows[i - 1][1] + (rows[i][1] - rows[i - 1][1]) * t;
      return o.lay === undefined ? [Math.sin(a) * r, y, Math.cos(a) * r] : [Math.sin(a) * r, o.lay + Math.cos(a) * r, -y];
    },
    uv: (a, q) => [(a / tau) * (o.reps ?? 3), 1 - q],
    stays: (_a, q, p, r) => (o.lay === undefined ? q > (o.keep ?? 0.68) && r < 0.86 : p[1] < o.lay * 0.72),
    lumps: o.lumps,
    cap: o.cap,
    sheds: o.sheds,
  };
}
/** Rows for something egg-shaped, `R` at its widest, from `top` down to a flat foot at 0. */
export const egg = (R: number, top: number, foot = 0.34): [number, number][] =>
  Array.from({ length: 13 }, (_, i) => {
    const b = (i / 12) * (Math.PI - Math.asin(foot)),
      y = Math.cos(b);
    return [((y + Math.cos(Math.asin(foot))) / (1 + Math.cos(Math.asin(foot)))) * top, Math.max(0.001, Math.sin(b) * R * (1 - 0.13 * y))];
  });

/* ---------- the pieces ---------- */

export interface Piece {
  /** Its middle when nothing has happened, and its share of the arrays. */
  home: T.Vector3;
  from: number;
  to: number;
  /** Half its width, and its height off the ground when it lies flat. */
  size: number;
  /** Out of the skin at its middle, and how far it reaches that way and the other. */
  out: T.Vector3;
  over: number;
  under: number;
  stays: boolean;
  sheds: boolean;
}
export interface Pieces {
  mesh: T.BufferGeometry;
  /** Every corner relative to the middle of its piece. */
  own: Float32Array;
  nor: Float32Array;
  list: Piece[];
  /** The cracks: the star that was always there, and (from `few` corners on) all the others. */
  cracks: T.BufferGeometry;
  few: number;
  /** What one stands on or walks into, of the pieces asked for. */
  solid(which: (p: Piece) => boolean, surface: number): T.BufferGeometry;
}

/** Cut a form up. The same seed always gives the same cracks. */
export function cut(f: Form, seed: number): Pieces {
  const r = random(seed),
    SUB = 2,
    N = f.sectors,
    K = f.rings.length,
    I = N * SUB,
    J = K * SUB;
  const qs = [0, ...f.rings];
  /* where each corner of the net is: nudged off the straight, the same for all that share it */
  const outer: T.Vector3[][] = [],
    inner: T.Vector3[][] = [],
    skin: T.Vector3[][] = [],
    aq: [number, number][][] = [];
  const off = Array.from({ length: N }, () => Array.from({ length: K + 1 }, () => [r() - 0.5, r() - 0.5])),
    v = (p: P) => new T.Vector3(...p);
  for (let i = 0; i < I; i++) {
    outer.push([]);
    inner.push([]);
    skin.push([]);
    aq.push([]);
    for (let j = 0; j <= J; j++) {
      const i0 = Math.floor(i / SUB),
        k0 = Math.min(K - 1, Math.floor(j / SUB)),
        u = (i % SUB) / SUB,
        w = j / SUB - k0,
        mixed = (n: number) => {
          const g = (ii: number, kk: number) => off[ii % N][kk][n];
          return (g(i0, k0) * (1 - u) + g(i0 + 1, k0) * u) * (1 - w) + (g(i0, k0 + 1) * (1 - u) + g(i0 + 1, k0 + 1) * u) * w;
        },
        fine = i % SUB || j % SUB ? 0.3 : 0,
        end = j === 0 || j === J ? 0 : 1,
        a = ((i + (mixed(0) * 0.9 + (r() - 0.5) * fine) * SUB) / I) * tau,
        q0 = qs[k0] + (qs[k0 + 1] - qs[k0]) * w,
        q = q0 + end * (mixed(1) * 0.9 + (r() - 0.5) * fine * 1.2) * (qs[k0 + 1] - qs[k0]),
        o = v(f.at(a, q)),
        e = 0.01,
        qn = Math.min(1 - e, Math.max(e * 2, q)),
        n = v(f.at(a + e, qn)).sub(v(f.at(a - e, qn))).cross(v(f.at(a, qn + e)).sub(v(f.at(a, qn - e))));
      if (n.lengthSq() < 1e-12) n.set(0, -1, 0);
      n.normalize().negate();
      outer[i].push(o);
      inner[i].push(o.clone().addScaledVector(n, -f.thick));
      skin[i].push(n);
      aq[i].push([a, q]);
    }
  }
  /* which piece each patch belongs to: runs round every ring, and the star cuts through all of them */
  const star = new Set<number>(),
    rays = N > 13 ? 6 : 5;
  for (let i = 0; i < rays; i++) star.add((Math.round(((i + (r() - 0.5) * 0.5) / rays) * N) + N) % N);
  const label: number[][] = Array.from({ length: N }, () => new Array(K).fill(-1));
  let count = 0;
  const first = [...star][0];
  if (f.cap) count++;
  for (let k = 0; k < K; k++) {
    if (k < (f.cap ?? 0)) {
      for (const l of label) l[k] = 0;
      continue;
    }
    let left = 0;
    for (let n = 0; n < N; n++) {
      const i = (first + n) % N;
      if (left <= 0 || (star.has(i) && (k > 0 || n === 0 || r() < 0.75))) {
        count++;
        left = k === 0 ? 5 : k === K - 1 ? 1 + Math.floor(r() * 2.4) : 1 + Math.floor(r() * 2.2);
      }
      label[i][k] = count - 1;
      left--;
    }
  }
  // One small piece has been gone for years, beside a crack: one can look in there.
  const gap = [[...star][1], Math.max(1, f.cap ?? 0)] as const,
    lost = label[gap[0]][gap[1]];

  const pos: number[] = [],
    nor: number[] = [],
    uv: number[] = [],
    rgb: number[] = [],
    list: Piece[] = [];
  const ink = new T.Color(),
    n1 = new T.Vector3(),
    n2 = new T.Vector3();
  const face = (ps: T.Vector3[], ns: T.Vector3[], us: [number, number][], tint: number) => {
    ink.setHex(tint);
    for (const i of [0, 1, 2, 0, 2, 3]) {
      if (ps.length < 4 && i > 2) break;
      pos.push(ps[i].x, ps[i].y, ps[i].z);
      nor.push(ns[i].x, ns[i].y, ns[i].z);
      uv.push(...us[i]);
      rgb.push(ink.r, ink.g, ink.b);
    }
  };
  const flat = (p: T.Vector3[], tint: number, toward: T.Vector3) => {
    n1.subVectors(p[1], p[0]).cross(n2.subVectors(p[2], p[0])).normalize();
    if (n1.dot(toward) < 0) n1.negate();
    const n = n1.clone();
    face(p, [n, n, n, n], [CLEAN, CLEAN, CLEAN, CLEAN], tint);
  };
  const cell = (i: number, j: number) => (j < 0 || j >= J ? -2 : label[Math.floor((((i % I) + I) % I) / SUB)][Math.floor(j / SUB)]);
  const net = (g: T.Vector3[][], i: number, j: number) => g[((i % I) + I) % I][j];
  const RAW = 0xf0dcc0,
    inside = (v: number) => Math.min(0.995, Math.max(0.005, 0.5 + (v - 0.5) / (f.framed ?? 1)));
  interface Edge { a: T.Vector3; b: T.Vector3; na: T.Vector3; nb: T.Vector3; ia: T.Vector3; ib: T.Vector3; star: boolean; rim: boolean; tip: boolean }
  const edges: Edge[] = [];
  const parts: { i: number; j: number }[][] = Array.from({ length: count }, () => []);
  for (let i = 0; i < I; i++) for (let j = 0; j < J; j++) parts[cell(i, j)].push({ i, j });

  // The mends, each on the piece at one side of its crack.
  const mends = parts.map(() => [] as { at: T.Vector3; along: T.Vector3; out: T.Vector3 }[]);
  if (f.mend)
    for (const s of star)
      for (const j of [3, 5, 6].filter((x) => x < J)) {
        if (r() < 0.4) continue;
        const i = s * SUB,
          a = net(outer, i, j).clone().lerp(net(outer, i, j + 1), 0.5);
        mends[cell(i, j)].push({ at: a, along: net(outer, i + 1, j).clone().sub(net(outer, i - 1, j)).normalize(), out: net(skin, i, j).clone() });
      }

  parts.forEach((quads, id) => {
    const from = pos.length / 3,
      home = new T.Vector3(),
      out = new T.Vector3();
    let a0 = 0,
      q0 = 0,
      big = 0;
    for (const { i, j } of quads) {
      const o = [net(outer, i, j), net(outer, i, j + 1), net(outer, i + 1, j + 1), net(outer, i + 1, j)],
        b = [net(inner, i, j), net(inner, i, j + 1), net(inner, i + 1, j + 1), net(inner, i + 1, j)],
        n = [net(skin, i, j), net(skin, i, j + 1), net(skin, i + 1, j + 1), net(skin, i + 1, j)];
      for (const p of o) home.addScaledVector(p, 0.25);
      out.add(n[0]);
      a0 += aq[i][j][0];
      q0 += (aq[i][j][1] + aq[i][j + 1][1]) / 2;
      if (id === lost) continue;
      const at = (ii: number, jj: number): [number, number] => {
          const [a, q] = aq[ii % I][jj];
          // Once round, the pattern goes on and doesn't jump back.
          return f.uv(ii >= I && a < Math.PI ? a + tau : a, q, net(outer, ii, jj).toArray() as P);
        },
        u = [at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)];
      face(o, n, u, 0xffffff);
      face(b, n.map((x) => x.clone().negate()), f.both ? (f.framed ? u.map((q): [number, number] => [inside(q[0]), inside(q[1])]) : u) : [CLEAN, CLEAN, CLEAN, CLEAN], f.both ? 0xffffff : 0xe6e0d6);
      // Raw where it is broken, and glazed round the edge it was made with.
      for (const [di, dj, p, q] of [[-1, 0, 0, 1], [1, 0, 3, 2], [0, -1, 0, 3], [0, 1, 1, 2]] as const) {
        const next = cell(i + di, j + dj);
        if (next === id || (j === 0 && dj < 0)) continue;
        flat([o[p], o[q], b[q], b[p]], next === -2 ? 0xe4b45c : RAW, n1.set(0, 0, 0).add(o[p]).add(o[q]).sub(o[(p + 2) % 4]).sub(o[(q + 2) % 4]).clone());
        if (next !== -2 && (di + dj > 0 || next === lost)) {
          const old = di !== 0 && star.has(Math.floor(((di > 0 ? i + 1 : i) % I) / SUB)) && ((di > 0 ? i + 1 : i) % I) % SUB === 0;
          edges.push({ a: o[p], b: o[q], na: n[p], nb: n[q], ia: b[p], ib: b[q], star: old || next === lost, rim: j >= J - SUB, tip: di !== 0 && j === J - 1 });
        }
      }
    }
    home.divideScalar(quads.length);
    out.normalize();
    a0 /= quads.length;
    q0 /= quads.length;
    if (id !== lost) {
      const L = f.mend;
      for (const m of mends[id]) {
        const up = m.along.clone().cross(m.out).normalize(),
          p = (x: number, y: number, z: number) => m.at.clone().addScaledVector(m.along, x * L).addScaledVector(up, y * L).addScaledVector(m.out, z * L);
        const box = (x0: number, x1: number, y0: number, z0: number, z1: number, tint: number) => {
          const c = [p(x0, -y0, z1), p(x1, -y0, z1), p(x1, y0, z1), p(x0, y0, z1), p(x0, -y0, z0), p(x1, -y0, z0), p(x1, y0, z0), p(x0, y0, z0)];
          flat([c[0], c[1], c[2], c[3]], tint, m.out);
          for (const [a, b, s] of [[0, 1, -1], [2, 3, 1]] as const) flat([c[a], c[b], c[b + 4], c[a + 4]], shadeOf(tint, 0.7), up.clone().multiplyScalar(s));
          for (const [a, b, s] of [[0, 3, -1], [1, 2, 1]] as const) flat([c[a], c[b], c[b + 4], c[a + 4]], shadeOf(tint, 0.7), m.along.clone().multiplyScalar(s));
        };
        box(-0.5, 0.5, 0.085, 0.02, 0.17, 0xb98a3c);
        for (const s of [-1, 1]) box(s * 0.5 - 0.13, s * 0.5 + 0.13, 0.15, -0.02, 0.12, 0x8c6428);
      }
      for (const l of f.lumps ?? []) {
        if (nearest(l.a, l.q) !== id) continue;
        for (const b of l.balls ?? []) ball(b.at, b.r, b.tint ?? 0xffffff);
        for (const b of l.rods ?? []) rod(b.from, b.to, b.r, b.r2 ?? b.r, b.tint ?? 0xffffff);
      }
    }
    const to = pos.length / 3;
    let over = 0,
      under = 0;
    for (let k = from; k < to; k++) {
      const [x, y, z] = [pos[k * 3] - home.x, pos[k * 3 + 1] - home.y, pos[k * 3 + 2] - home.z],
        h = x * out.x + y * out.y + z * out.z;
      big = Math.max(big, Math.hypot(x, y, z));
      over = Math.max(over, h);
      under = Math.max(under, -h);
    }
    list.push({ home, from, to, size: big, out, over, under, stays: id !== lost && f.stays(a0, q0, home.toArray() as P, r()), sheds: !!f.sheds?.some(([a, q]) => nearest(a, q) === id) });
  });
  function nearest(a: number, q: number) {
    return cell(Math.floor(((((a % tau) + tau) % tau) / tau) * I), Math.min(J - 1, Math.floor(qs.findIndex((x) => x > q) * SUB - 1)));
  }
  function ball(at: P, R: P, tint: number) {
    const c = v(at),
      p = (a: number, b: number) => new T.Vector3(Math.sin(b) * Math.sin(a), Math.cos(b), Math.sin(b) * Math.cos(a));
    for (let i = 0; i < 9; i++)
      for (let k = 0; k < 6; k++) {
        const ns = [p((i / 9) * tau, (k / 6) * Math.PI), p((i / 9) * tau, ((k + 1) / 6) * Math.PI), p(((i + 1) / 9) * tau, ((k + 1) / 6) * Math.PI), p(((i + 1) / 9) * tau, (k / 6) * Math.PI)];
        face(ns.map((n) => new T.Vector3(n.x * R[0], n.y * R[1], n.z * R[2]).add(c)), ns, [CLEAN, CLEAN, CLEAN, CLEAN], tint);
      }
  }
  function rod(from: P, to: P, r1: number, r2: number, tint: number) {
    const a = v(from),
      b = v(to),
      d = b.clone().sub(a).normalize(),
      x = new T.Vector3(d.y, d.z, d.x).cross(d).normalize(),
      y = d.clone().cross(x),
      n = (i: number) => x.clone().multiplyScalar(Math.cos((i / 9) * tau)).addScaledVector(y, Math.sin((i / 9) * tau));
    for (let i = 0; i < 9; i++) {
      const [p, q] = [n(i), n(i + 1)];
      face([a.clone().addScaledVector(p, r1), a.clone().addScaledVector(q, r1), b.clone().addScaledVector(q, r2), b.clone().addScaledVector(p, r2)], [p, q, q, p], [CLEAN, CLEAN, CLEAN, CLEAN], tint);
      face([b, b.clone().addScaledVector(p, r2), b.clone().addScaledVector(q, r2)], [d, d, d], [CLEAN, CLEAN, CLEAN], tint);
    }
  }

  const own = new Float32Array(pos);
  for (const p of list)
    for (let k = p.from; k < p.to; k++) {
      own[k * 3] -= p.home.x;
      own[k * 3 + 1] -= p.home.y;
      own[k * 3 + 2] -= p.home.z;
    }
  const mesh = new T.BufferGeometry();
  mesh.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3).setUsage(T.DynamicDrawUsage));
  mesh.setAttribute('normal', new T.BufferAttribute(new Float32Array(nor), 3).setUsage(T.DynamicDrawUsage));
  mesh.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  mesh.setAttribute('color', new T.Float32BufferAttribute(rgb, 3));

  /* the cracks: dark at the lips, and what light there is behind it down the middle */
  const cp: number[] = [],
    cc: number[] = [],
    cn: number[] = [];
  let few = 0;
  const lip = new T.Color(0x1c100c),
    core = new T.Color(0xffb860),
    dull = new T.Color(0x6a4428),
    side = new T.Vector3();
  for (const old of [true, false]) {
    for (const e of edges) {
      if (e.star !== old) continue;
      const thin = (old ? 0.05 : 0.03) * Math.min(1.25, f.mend * 3.4 || 1);
      for (const [p0, p1, s] of [[e.a, e.b, 1], [e.ia, e.ib, -1]] as const) {
        // Under a lid one stands twenty metres down: there the old ones are broad and dark, and hardly any light gets out.
        const under = s < 0 && !!f.lying,
          w = thin * (under && old ? 1.15 : 1),
          mid = under ? dull : core;
        // Behind the rim of a dish nobody looks, and from the side one would see them stick out.
        if (s < 0 && e.rim && f.tex === 'china:face' && !f.both) continue;
        const over = p1.clone().sub(p0).setLength(w * 0.45),
          a = p0.clone().sub(over),
          b = e.tip ? p1.clone() : p1.clone().add(over);
        const put = (p: T.Vector3, n: T.Vector3, x: number, c: T.Color) => {
          side.subVectors(b, a).cross(n).normalize();
          cp.push(p.x + side.x * x + n.x * s * 0.012, p.y + side.y * x + n.y * s * 0.012, p.z + side.z * x + n.z * s * 0.012);
          cc.push(c.r, c.g, c.b);
          cn.push(n.x * s, n.y * s, n.z * s);
        };
        // A little longer than it is, so that the next one begins inside it.
        const strip = (x0: number, x1: number, c0: T.Color, c1: T.Color) => {
          put(a, e.na, x0, c0), put(b, e.nb, x0, c0), put(b, e.nb, x1, c1);
          put(a, e.na, x0, c0), put(b, e.nb, x1, c1), put(a, e.na, x1, c1);
        };
        strip(-w, -w * 0.4, lip, lip);
        strip(w * 0.4, w, lip, lip);
        strip(-w * 0.4, 0, lip, mid);
        strip(0, w * 0.4, mid, lip);
      }
    }
    if (old) few = cp.length / 3;
  }
  const cracks = new T.BufferGeometry();
  cracks.setAttribute('position', new T.Float32BufferAttribute(cp, 3));
  cracks.setAttribute('normal', new T.Float32BufferAttribute(cn, 3));
  cracks.setAttribute('color', new T.Float32BufferAttribute(cc, 3));
  cracks.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array((cp.length / 3) * 2), 2));

  return {
    mesh,
    own,
    nor: new Float32Array(nor),
    list,
    cracks,
    few,
    solid(which, surface) {
      const p: number[] = [];
      list.forEach((x, id) => {
        if (!which(x)) return;
        for (const { i, j } of parts[id])
          for (const g of [outer, inner]) {
            const c = [net(g, i, j), net(g, i, j + 1), net(g, i + 1, j + 1), net(g, i + 1, j)];
            for (const k of g === outer ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) p.push(c[k].x, c[k].y, c[k].z);
          }
      });
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
      g.setAttribute('surf', new T.BufferAttribute(new Uint8Array(p.length / 3).fill(surface), 1));
      return g;
    },
  };
}
const shadeOf = (hex: number, k: number) => new T.Color(hex).multiplyScalar(k).getHex();
