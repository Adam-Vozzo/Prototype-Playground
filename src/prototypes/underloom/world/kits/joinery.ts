/**
 * Where one thing meets another. A post doesn't go into a floor, it stands in something; a beam doesn't stop, it lies on something; a floor isn't a plate, it is boards on
 * bearers. Taken out of one place that was put right with them (the Eaves' landing, regions/crown/landing.ts); what to ask at a joint, and when to leave it alone:
 * docs/underloom/shapes/joinery.md.
 *
 *   boards      a floor of single boards on any four-cornered or many-cornered outline: gaps, sawn ends, an underside, worn where feet go, dark where something stands on it
 *   dark        that darkness, for anything else laid by hand: how much light is left at a point
 *   socket      the foot of a post on a floor or a plate: a block round it, wedged
 *   outrigger   the foot of a post beside a floor: against the end of a bearer, strapped to it
 *   strap       a flat iron from here to there, with its nails
 *   pocket      the end of a beam in a wall that looks along +z: the stone it lies on, and the dark round it
 *   shore       a great raking timber from what stands to what doesn't, with a shoe at its foot and a cleat at its head
 */
import { beam, chance, deco, dist, mix, mixP, shade, type Coat, type Mason, type P } from './line';

const iron: Coat = { tex: 'iron', tint: 0x6e747c, solid: false, cell: 99 };
type Flat = [x: number, z: number];

/** Something that takes the light from what it stands on: a point or a line, how far that reaches, and how much of it (0..1) right beside it. */
export interface Dark {
  at: Flat;
  to?: Flat;
  r: number;
  k?: number;
}
/** How much light is left there, 1 to 0. */
export function dark(x: number, z: number, list: readonly Dark[]): number {
  let left = 1;
  for (const { at, to = at, r, k = 0.6 } of list) {
    const [dx, dz] = [to[0] - at[0], to[1] - at[1]],
      l = dx * dx + dz * dz,
      t = l ? Math.min(1, Math.max(0, ((x - at[0]) * dx + (z - at[1]) * dz) / l)) : 0,
      d = Math.hypot(x - at[0] - dx * t, z - at[1] - dz * t);
    if (d < r) left *= 1 - k * (1 - d / r) ** 1.5;
  }
  return left;
}

export interface BoardsOpts {
  /** What they are of. Its sheet has its grain up V; `planks` says where in it single boards are (from, to, across). */
  coat: Coat;
  planks: readonly (readonly [number, number])[];
  /** Metres its sheet covers along the grain. */
  size: number;
  under?: Coat;
  wide?: number;
  thick?: number;
  gap?: number;
  /** How unevenly they were sawn off at their far end. */
  ragged?: number;
  darks?: readonly Dark[];
  /** Where feet go: a line, and how far to each side of it. */
  worn?: { line: readonly Flat[]; r: number; tint: number };
  /** Boards that get as far as this z have been dipped in paint from there on: what colour the i-th gets, and on what sheet: paint hides the grain. */
  dipped?: { from: number; coat: Coat; tint: (i: number, n: number) => number };
}
const lerpHex = (a: number, b: number, t: number) => [16, 8, 0].reduce((s, k) => s | (Math.round(mix((a >> k) & 255, (b >> k) & 255, t)) << k), 0),
  dim = (c: number, k: number) => lerpHex(0x0a0a0c, c, k);
/**
 * Boards along z over a convex outline ([x, z] in the frame one is in), their top at y. They end where the outline does, each sawn off by itself.
 */
export function boards(m: Mason, outline: readonly Flat[], y: number, o: BoardsOpts) {
  const { coat, planks, size, thick = 0.13, gap = 0.02, darks = [] } = o,
    under: Coat = deco({ ...(o.under ?? coat), tint: (o.under ?? coat).tint }),
    xs = outline.map((p) => p[0]),
    [x0, x1] = [Math.min(...xs), Math.max(...xs)],
    n = Math.max(1, Math.round((x1 - x0) / (o.wide ?? 0.44))),
    r = chance(m, x0, y, outline[0][1], 7),
    // From where to where the outline goes at this x.
    span = (x: number): Flat | null => {
      const hit: number[] = [];
      outline.forEach((p, i) => {
        const q = outline[(i + 1) % outline.length];
        if ((p[0] - x) * (q[0] - x) <= 0 && p[0] !== q[0]) hit.push(mix(p[1], q[1], (x - p[0]) / (q[0] - p[0])));
      });
      return hit.length ? [Math.min(...hit), Math.max(...hit)] : null;
    },
    /** How far from where feet go, 0 to 1. */
    off = (x: number, z: number) => {
      const { line, r: R } = o.worn!;
      return Math.min(...line.slice(1).map((to, i) => 1 - (1 - dark(x, z, [{ at: line[i], to, r: R, k: 1 }])) ** (2 / 3)));
    };
  for (let i = 0; i < n; i++) {
    const [a, e] = [mix(x0, x1, i / n) + gap / 2, mix(x0, x1, (i + 1) / n) - gap / 2],
      [A, E] = [span(a + 0.01), span(e - 0.01)];
    if (!A || !E) continue;
    const saw = (r() - 0.5) * 2 * (o.ragged ?? 0.05),
      lo: Flat = [A[0], E[0]],
      hi: Flat = [A[1] + saw, E[1] + saw],
      long = Math.max(hi[0] - lo[0], hi[1] - lo[1]);
    if (long < 0.35) continue;
    const plank = planks[Math.floor(r() * planks.length)],
      from = r(),
      own = shade(coat.tint ?? 0xffffff, 0.86 + r() * 0.24),
      edge = o.dipped ? (o.dipped.from - (lo[0] + lo[1]) / 2) / ((hi[0] + hi[1] - lo[0] - lo[1]) / 2) : 2,
      cut = edge > 0.05 && edge < 0.98 ? 1 - edge : 0,
      steps = Math.max(1, Math.ceil((long * (1 - cut)) / 0.62)),
      ts = Array.from({ length: steps + 1 }, (_, k) => (k / steps) * (1 - cut));
    if (cut) ts.push(1);
    const at = (t: number, s: 0 | 1, up = 0): P => [s ? e : a, y + up, mix(lo[s], hi[s], t)],
      uv = (t: number, s: 0 | 1): [number, number] => [plank[s], from + mix(lo[s], hi[s], t) / size],
      // Painted, bare, worn, and then what stands there takes its light.
      tone = (t: number, s: 0 | 1, base: number, wear: number) => {
        const p = at(t, s),
          bare = o.worn ? lerpHex(o.worn.tint, base, mix(1, off(p[0], p[2]), wear)) : base;
        return dim(bare, dark(p[0], p[2], darks));
      };
    ts.slice(1).forEach((t1, k) => {
      const t0 = ts[k],
        paint = !!cut && t1 === 1,
        base = paint ? o.dipped!.tint(i, n) : own,
        w = paint ? 0.4 : 1;
      m.quad(at(t1, 0), at(t1, 1), at(t0, 1), at(t0, 0), { ...coat, ...(paint && o.dipped!.coat), cell: 99 }, [uv(t1, 0), uv(t1, 1), uv(t0, 1), uv(t0, 0)], { tint: [tone(t1, 0, base, w), tone(t1, 1, base, w), tone(t0, 1, base, w), tone(t0, 0, base, w)] });
    });
    const side: Coat = { ...under, solid: false },
      end = deco({ ...coat, ...(cut && o.dipped!.coat), solid: false, tint: dim(cut ? o.dipped!.tint(i, n) : own, 0.72) });
    m.quad(at(0, 0, -thick), at(0, 1, -thick), at(1, 1, -thick), at(1, 0, -thick), side, [uv(0, 0), uv(0, 1), uv(1, 1), uv(1, 0)]);
    m.quad(at(1, 0, -thick), at(1, 1, -thick), at(1, 1), at(1, 0), end);
    m.quad(at(0, 1, -thick), at(0, 0, -thick), at(0, 0), at(0, 1), end);
    // The side of a board is seen where there is no next one, or where that is shorter.
    m.quad(at(0, 0, -thick), at(1, 0, -thick), at(1, 0), at(0, 0), deco({ ...coat, tint: dim(own, 0.55) }));
    m.quad(at(1, 1, -thick), at(0, 1, -thick), at(0, 1), at(1, 1), deco({ ...coat, tint: dim(own, 0.55) }));
  }
}

/** A flat iron from a to b on a face that looks along `out`, held by a nail at each end. */
export function strap(m: Mason, a: P, b: P, out: P, w = 0.09, tint = iron.tint!) {
  const lift = (p: P, k: number): P => [p[0] + out[0] * k, p[1] + out[1] * k, p[2] + out[2] * k],
    d = mixP([0, 0, 0], [b[0] - a[0], b[1] - a[1], b[2] - a[2]], 1 / (dist(a, b) || 1)),
    s: P = [(d[1] * out[2] - d[2] * out[1]) * w * 0.5, (d[2] * out[0] - d[0] * out[2]) * w * 0.5, (d[0] * out[1] - d[1] * out[0]) * w * 0.5],
    to = (p: P, k: number, up: number): P => lift([p[0] + s[0] * k, p[1] + s[1] * k, p[2] + s[2] * k], up),
    c: Coat = { ...iron, tint },
    t = 0.03;
  m.quad(to(a, 1, t), to(b, 1, t), to(b, -1, t), to(a, -1, t), c);
  m.quad(to(a, 1, 0), to(b, 1, 0), to(b, 1, t), to(a, 1, t), c);
  m.quad(to(a, -1, t), to(b, -1, t), to(b, -1, 0), to(a, -1, 0), c);
  for (const [p, q] of [[a, b], [b, a]]) {
    const n = mixP(p, q, Math.min(0.3, 0.09 / dist(a, b)));
    m.bar(lift(n, t), lift(n, t + 0.025), w * 0.26, { ...c, tint: shade(tint, 1.5) }, 5, w * 0.16);
  }
}

/** Round the foot of a post `w` thick that stands at (x, y, z): a block with a chamfer, and two wedges driven in beside the post. */
export function socket(m: Mason, x: number, y: number, z: number, w: number, coat: Coat, o: { yaw?: number; h?: number; out?: number } = {}) {
  const h = o.h ?? w * 0.62,
    W = w / 2 + (o.out ?? w * 0.42),
    c: Coat = { ...coat, solid: false, cell: 99 };
  m.at(x, y, z, o.yaw ?? 0, () => {
    const low = h * 0.62,
      In = W - h * 0.3,
      ring = (r: number, up: number): P[] => [[-r, up, r], [r, up, r], [r, up, -r], [-r, up, -r]],
      [A, B, C] = [ring(W, 0), ring(W, low), ring(In, h)];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      m.quad(A[i], A[j], B[j], B[i], { ...c, foot: 0.5 });
      m.quad(B[i], B[j], C[j], C[i], { ...c, tint: shade(c.tint ?? 0xffffff, 1.15) });
    }
    m.quad(C[0], C[1], C[2], C[3], { ...c, tint: shade(c.tint ?? 0xffffff, 0.5) });
    for (const s of [-1, 1]) beam(m, [s * (w * 0.5 + 0.03), h * 0.6, w * 0.16], [s * (w * 0.5 + 0.055), h * 1.5, w * 0.16], w * 0.36, 0.05, { ...c, tint: 0xe0c8a0 });
  });
}

/** A post beside a floor: it stands against the end of a bearer that reaches out for it (its underside at y - `down`), and an iron holds it there. `out`: which way that end looks. */
export function outrigger(m: Mason, x: number, y: number, z: number, h: number, w: number, coat: Coat, out: Flat, o: { down?: number; cap?: number } = {}) {
  const down = o.down ?? 0.5,
    c: Coat = { ...coat, solid: false, cell: 99 },
    yaw = Math.atan2(out[0], out[1]);
  m.at(x, y, z, yaw, () => {
    m.box(0, -down, 0, w, down + h - 0.05, w, c, 't');
    // Its head is bevelled, so that the water leaves it; and painted, if somebody should see it.
    const cap = o.cap ? { ...c, tint: o.cap } : c,
      [r, R, t0, t1] = [w * 0.3, w / 2, h - 0.05, h];
    if (o.cap) m.box(0, h - 0.21, 0, w + 0.012, 0.16, w + 0.012, cap, 'tb');
    const [A, B]: P[][] = [[R, t0], [r, t1]].map(([q, up]) => [[-q, up, q], [q, up, q], [q, up, -q], [-q, up, -q]]);
    for (let i = 0; i < 4; i++) m.quad(A[i], A[(i + 1) % 4], B[(i + 1) % 4], B[i], cap);
    m.quad(B[0], B[1], B[2], B[3], cap);
    // The iron goes round it and back along both sides of the bearer.
    for (const s of [-1, 1]) strap(m, [s * (w / 2 + 0.004), -down * 0.52, w / 2], [s * (w / 2 + 0.004), -down * 0.52, -w * 1.9], [s, 0, 0], 0.085);
    m.box(0, -down * 0.52 - 0.0425, w / 2 + 0.015, w + 0.06, 0.085, 0.03, iron);
  });
}

/** Where a beam w x h, its middle at (x, y, z), goes into a wall that looks along +z: a stone under it that sticks out, and the dark that is left round it. */
export function pocket(m: Mason, x: number, y: number, z: number, w: number, h: number, stone: Coat, o: { yaw?: number } = {}) {
  m.at(x, y, z, o.yaw ?? 0, () => {
    m.box(0, -h / 2 - 0.05, 0.012, w + 0.16, h + 0.13, 0.024, deco({ tex: 'plain', tint: 0x14130f }));
    m.box(0, -h / 2 - 0.3, 0.13, w + 0.34, 0.27, 0.26, { ...stone, solid: false, cell: 99 });
    m.box(0, -h / 2 - 0.46, 0.07, w + 0.14, 0.17, 0.14, { ...stone, solid: false, cell: 99 });
  });
}

/** From `foot` on something that stands, up to `head` under something that doesn't. The shoe is level, the cleat keeps its head from sliding; both along x or z, whichever it leans along. */
export function shore(m: Mason, foot: P, head: P, w: number, coat: Coat, o: { shoe?: Coat } = {}) {
  const c: Coat = { ...coat, solid: false, cell: 5 },
    lean = Math.abs(head[0] - foot[0]) >= Math.abs(head[2] - foot[2]),
    s = Math.sign(lean ? head[0] - foot[0] : head[2] - foot[2]) || 1,
    box = (p: P, up: number, long: number, h: number, wide: number, k: Coat) => m.box(p[0], p[1] + up, p[2], lean ? long : wide, h, lean ? wide : long, k);
  beam(m, mixP(foot, head, -0.01), head, w, w * 1.1, c);
  // At its foot a sole of oak across what it stands on, a heel behind it, and iron over both.
  box(foot, -w * 0.62, w * 3, w * 0.34, w * 1.7, { ...c, tint: shade(c.tint ?? 0xffffff, 0.8), cell: 99 });
  box(lean ? [foot[0] - s * w * 0.98, foot[1], foot[2]] : [foot[0], foot[1], foot[2] - s * w * 0.98], -w * 0.28, w * 0.5, w * 0.5, w * 1.3, { ...c, cell: 99 });
  const at = mixP(foot, head, (w * 1.1) / dist(foot, head)),
    up = mixP(foot, head, (w * 1.42) / dist(foot, head));
  beam(m, at, up, w * 1.08, w * 1.18, { ...(o.shoe ?? iron) });
  // At its head a cleat on the side it would slide to.
  box(lean ? [head[0] + s * w * 0.92, head[1], head[2]] : [head[0], head[1], head[2] + s * w * 0.92], -w * 0.4, w * 0.7, w * 0.42, w * 0.9, { ...c, cell: 99 });
}
