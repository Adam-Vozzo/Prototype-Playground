/** What grows and what is left lying: the forest upside down, milestones, moss on the timbers. Nothing here carries anybody. */
import { c, k, type Coat, type Mason, type P } from './bits';

/** Hangs what the wood is made of from a cable: hanks, loose ends, a tassel, a knotted cord, here and there a clay ring. */
export interface Hung {
  a: P;
  b: P;
  /** How far the cable itself hangs through. */
  sag?: number;
  /** Lengths of what hangs, from and to; or by how far along it is (0..1). */
  long?: [number, number] | ((t: number) => number);
  /** Metres between one thing and the next. */
  each?: number;
  /** How much of it is empty, 0..1. */
  gaps?: number;
  tint?: number;
  r?: number;
  /** How much daylight comes through them. */
  glow?: number;
  /** Nothing reaches below this. */
  low?: number;
  /** Which kinds, by first letter: s(trands), h(ank), t(assel), c(ord), w(eight). */
  kinds?: string;
}
export function thicket(m: Mason, list: Hung[]) {
  for (const q of list) {
    const r = c.chance(m, ...q.a, 77),
      n = Math.max(1, Math.round(c.dist(q.a, q.b) / (q.each ?? 3.2))),
      line = c.sag(q.a, q.b, q.sag ?? 2, Math.max(6, n)),
      tint = q.tint ?? k.hue.old,
      kinds = q.kinds ?? 'sshscsshctw',
      yaw = Math.atan2(-(q.b[2] - q.a[2]), q.b[0] - q.a[0]);
    c.tube(m, line, q.r ?? 0.22, c.deco({ tex: 'twist', tint, cell: 4 }), { n: 6 });
    for (let i = 0; i < n; i++) {
      const t = (i + 0.3 + r() * 0.4) / n,
        p = line[Math.min(line.length - 1, Math.round(t * (line.length - 1)))],
        at: P = [c.mix(q.a[0], q.b[0], t), p[1], c.mix(q.a[2], q.b[2], t)],
        h = Math.min(at[1] - (q.low ?? 0.6), typeof q.long === 'function' ? q.long(t) * (0.75 + r() * 0.5) : c.mix(q.long?.[0] ?? 4, q.long?.[1] ?? 12, r() * r())),
        what = kinds[Math.floor(r() * kinds.length)],
        shade = c.shade(c.pick(r, [k.hue.cord, k.hue.moss, k.hue.moss, k.hue.old]), 0.8 + r() * 0.35);
      if (r() < (q.gaps ?? 0.12) || h < 1) continue;
      // Daylight comes in from the sides and through them, so they shine a little.
      const lit = { cell: 3, glow: q.glow ?? 0.3 };
      if (what === 's') for (const s of [0, 1, 2]) m.card(at[0] + (s - 1) * 0.7, at[1] - h * (1 - s * 0.24), at[2] + (r() - 0.5) * 0.7, (q.each ?? 3.2) * (0.95 - s * 0.14), h * (1 - s * 0.24), yaw + (r() - 0.5) * 1.1, { tex: 'threads', tint: c.shade(shade, 1.05 - s * 0.16), ...lit });
      else if (what === 'h') {
        const w = 0.5 + h * 0.07;
        for (const s of [0, 1.57]) m.card(at[0], at[1] - h, at[2], w * 2, h, yaw + s + r() * 0.5, { tex: 'threads', tint: shade, ...lit });
        m.card(at[0], at[1] - h * 0.55, at[2], w * 1.3, h * 0.55, yaw + 0.8, { tex: 'skein', tint: c.shade(shade, 0.85), ...lit });
        k.knot(m, at[0], at[1] - 0.2, at[2], 0.3 + h * 0.012, c.shade(k.hue.rust, 0.8 + r() * 0.3));
      } else if (what === 't') k.tassel(m, at[0], at[1] - 0.8, at[2], Math.min(h * 0.7, 6), { tint: c.shade(shade, 1.15), cord: 0.8, n: 7, solid: false });
      else if (what === 'c') k.cord(m, [at[0], at[1] - h, at[2]], at, { r: 0.06 + r() * 0.05, tint: shade, knots: 2, ends: [true, false] });
      else k.weights(m, [at[0] - 0.4, at[1] - 0.2, at[2]], [at[0] + 0.5, at[1] - 0.2, at[2]], Math.min(h, 5), { size: 0.7, each: 0.9, pole: false, solid: false });
    }
  }
}
const white: Coat = { tex: 'numeral', tint: 0xf2eddf, solid: false, cell: 3 };
/** A figure or two brushed on something, facing +z of the frame. */
export function figures(m: Mason, n: string, x: number, y: number, z: number, h: number, yaw = 0, tint = 0xf2eddf) {
  const w = h * 0.6;
  m.at(x, y, z, yaw, () =>
    [...n].forEach((q, i) => {
      const d = +q / 10,
        X = (i - (n.length - 1) / 2) * w,
        e = w * 0.46;
      m.quad([X - e, 0, 0.02], [X + e, 0, 0.02], [X + e, h, 0.02], [X - e, h, 0.02], { ...white, tint }, [[d, 0], [d + 0.1, 0], [d + 0.1, 1], [d, 1]]);
    }),
  );
}
/** A milestone: an old spool on end with a number on it, and a lamp bracket nobody lights. */
export function milestone(m: Mason, x: number, y: number, z: number, n: string, yaw: number) {
  c.turned(m, x, y, z, [[0, 0.52], [0.16, 0.52], [0.24, 0.34], [1.3, 0.34], [1.38, 0.52], [1.54, 0.5]], 10, { tex: 'wetwood', tint: 0xb3ad92, solid: 'wood', cell: 2, uv: 2 }, { cap: { ...k.floor, solid: 'wood' }, caps: 'top' });
  m.at(x, y, z, yaw, () => figures(m, n, 0, 0.36, 0.34, 0.84, 0, 0x3c3a30));
  k.tufts(m, x, y, z, { r: 0.7, n: 4, h: 0.35 });
}
/** The outside of a neighbouring hall: weatherboards on posts, moss, and loose ends down it. In the frame it is built in: x along, +z out of it. */
export function outside(m: Mason, w: number, y0: number, y1: number, holes: [x: number, y: number, w: number, h: number][] = [], tint = 0x77785f) {
  const n = Math.max(2, Math.round(w / 4.4)),
    coat: Coat = { tex: 'wetwood', tint, solid: false, cell: 3 };
  for (let y = y0; y < y1 - 0.4; y += 1.5) {
    const q = c.shade(tint, 0.82 + ((Math.round(y * 7) % 5) + 5) % 5 * 0.06);
    let a = -w / 2;
    for (const [hx, hy, hw, hh] of [...holes.filter((o) => y + 1.5 > o[1] && y < o[1] + o[3]), [w / 2 + 50, 0, 100, 0] as const]) {
      const b = Math.min(w / 2, hx - hw / 2);
      if (b - a > 0.3) m.quad([a, y, 0.34], [b, y, 0.34], [b, Math.min(y1, y + 1.56), 0.12], [a, Math.min(y1, y + 1.56), 0.12], { ...coat, tint: q });
      a = hx + hw / 2;
      void hh, hy;
    }
  }
  for (let i = 0; i <= n; i++) {
    const x = -w / 2 + 0.4 + ((w - 0.8) * i) / n;
    if (holes.some((o) => Math.abs(x - o[0]) < o[2] / 2 + 0.4)) continue;
    m.box(x, y0, 0.25, 0.62, y1 - y0, 0.5, { ...coat, tint: c.shade(tint, 0.62) }, 'b');
  }
  m.box(0, y1 - 0.1, 0.3, w, 0.7, 0.9, { ...coat, tint: c.shade(tint, 0.7) }, 'b', { ...k.floor, solid: false });
}
/** Growth along an edge a -> b: tufts on top, and loose ends over the side. `out`: which way the side is, a yaw. */
export function verge(m: Mason, a: P, b: P, o: { each?: number; h?: number; hang?: number; out?: number } = {}) {
  const r = c.chance(m, ...a, 31),
    n = Math.max(1, Math.round(c.dist(a, b) / (o.each ?? 1.3))),
    yaw = o.out ?? Math.atan2(-(b[2] - a[2]), b[0] - a[0]);
  for (let i = 0; i < n; i++) {
    const p = c.mixP(a, b, (i + r()) / n),
      h = (o.h ?? 0.5) * (0.6 + r() * 0.8);
    if (r() < 0.72) m.card(p[0], p[1] - 0.05, p[2], h * 1.8, h, r() * 3.1, { tex: 'tuft', tint: c.pick(r, [k.hue.cord, k.hue.moss, 0xa39a7a]), cell: 99, sway: true });
    const q = (o.hang ?? 1.6) * (0.4 + r());
    if (o.hang !== 0 && r() < 0.6) m.card(p[0] + Math.sin(yaw) * 0.12, p[1] - q, p[2] + Math.cos(yaw) * 0.12, 0.9 + r() * 1.1, q, yaw + (r() - 0.5) * 0.3, { tex: 'threads', tint: c.pick(r, [k.hue.moss, k.hue.old, k.hue.cord]), cell: 99 });
  }
}
