/** What grows and what is left lying: the forest upside down, milestones, moss on the timbers, what walls are packed with and where the day gets in. Nothing here carries anybody. */
import { c, k, onWall, windowed, type Coat, type Mason, type P, type ShapeKit } from './bits';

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
type Side = 'n' | 's' | 'e' | 'w';
/** A hole in a wall, in the wall's own measure: x from left to right as seen from inside. */
export type Hole = [side: Side, x0: number, x1: number, y0: number, y1: number];
/**
 * A wall with a stretch of it torn out, high up, and the day coming in. Loose ends hang into it from above and a few cords still hold it
 * together. The sun stands low in the south west, so only a hole in the west or the south throws light on anything. Leaves marks 'sun' for
 * the bars of light `live` hangs in it, `yaw` how wide each is.
 */
export function torn(m: Mason, r: ShapeKit, [side, x0, x1, y0, y1]: Hole, coat: Coat, o: { edge?: Coat; cords?: number; hang?: number; posts?: number; tint?: number; from?: number } = {}) {
  r.outlook();
  r.daylight();
  windowed(m, r, side, coat, x0, x1, y0, y1, { from: o.from, frame: o.edge ?? { tex: 'folded', tint: 0x8d7a5c, solid: 'cloth', cell: 2 } });
  const tint = o.tint ?? k.hue.cord,
    rnd = c.chance(m, x0, y0, x1, 63),
    n = o.cords ?? Math.round((x1 - x0) / 2.2);
  onWall(r, m, side, () => {
    for (let i = 0; i < (o.posts ?? 0); i++) m.box(x0 + ((x1 - x0) * (i + 1)) / (o.posts! + 1), y0, -0.2, 0.7, y1 - y0, 0.6, { tex: 'wetwood', tint: 0x75644c, solid: 'wood', cell: 3 }, 'tb');
    for (let i = 0; i < n; i++) {
      const a = c.mix(x0 + 0.4, x1 - 0.4, (i + rnd()) / n);
      k.cord(m, [a, y0, -0.2 - rnd() * 0.3], [a + (rnd() - 0.5) * 2.4, y1, -0.2], { r: 0.05 + rnd() * 0.06, tint: c.shade(tint, 0.7 + rnd() * 0.4), sag: 0.2 });
    }
    c.strands(m, [x0 + 0.3, y1 + 0.1, 0.24], [x1 - 0.3, y1 + 0.1, 0.24], o.hang ?? Math.min(2.6, (y1 - y0) * 0.4), { tint: c.shade(tint, 1.1), wide: 1.8 });
    c.strands(m, [x0 - 1, y0 + 0.1, 0.26], [x1 + 1, y0 + 0.1, 0.26], 1.8, { tint: c.shade(tint, 0.9), wide: 1.9, gaps: 0.3 });
  });
  const bars = Math.max(1, Math.round((x1 - x0) / 4)),
    y = (y0 + y1) / 2;
  for (let i = 0; i < bars; i++) {
    const x = c.mix(x0, x1, (i + 0.5) / bars),
      at: P = side === 'w' ? [-r.w / 2, y, -x] : side === 'e' ? [r.w / 2, y, x] : side === 's' ? [-x, y, r.d / 2] : [x, y, -r.d / 2];
    r.mark('sun', ...at, Math.min((x1 - x0) / bars, y1 - y0) * 0.8);
  }
}
/** What a pit in a rag heap has for walls: bales, course on course, each tied and pressed on its own and none quite flush with the next. */
export function bales(m: Mason, r: ShapeKit, sides: string, tints: number[], o: { h?: number; long?: number; from?: number; to?: number; deep?: number; tex?: string; holes?: Hole[]; tie?: number } = {}) {
  const h = o.h ?? 2,
    from = o.from ?? 0,
    to = o.to ?? r.h - 0.6,
    rows = Math.round((to - from) / h),
    H = (to - from) / rows,
    long = o.long ?? 4.4;
  for (const side of sides as unknown as Iterable<Side>)
    onWall(r, m, side, (full, doors) => {
      const half = full - (side === 'n' || side === 's' ? 0.03 : 0.3),
        rnd = c.chance(m, half, from, 0, side.charCodeAt(0)),
        cuts = [...doors.map((q) => [q.x - q.w / 2 - 0.3, q.x + q.w / 2 + 0.3, q.y - 0.1, q.y + q.h + 0.3]), ...(o.holes ?? []).filter((q) => q[0] === side).map((q) => [q[1] - 0.3, q[2] + 0.3, q[3] - 0.4, q[4] + 0.4])];
      for (let j = 0; j < rows; j++) {
        const y = from + j * H;
        for (let x = -half - rnd() * long * 0.6; x < half; ) {
          const w = long * (0.6 + rnd() * 0.8),
            deep = 0.04 + rnd() * (o.deep ?? 0.18),
            tint = c.shade(c.pick(rnd, tints), 0.78 + rnd() * 0.34);
          // Cut away what is in a door's way or a hole's.
          let parts: [number, number][] = [[Math.max(-half, x), Math.min(half, x + w)]];
          for (const [a, b, lo, hi] of cuts) if (y + H > lo && y < hi) parts = parts.flatMap(([p, q]): [number, number][] => (q <= a || p >= b ? [[p, q]] : [[p, a], [b, q]]));
          for (const [p, q] of parts) {
            if (q - p < 0.35) continue;
            m.box((p + q) / 2, y + 0.03, deep / 2, q - p - 0.05, H - 0.05, deep, { tex: o.tex ?? 'folded', tint, solid: false, cell: 3.4 }, j ? 'nb' : 'nbt');
            if (o.tie !== 0 && q - p > 2.4 && rnd() < 0.55) m.box((p + q) / 2 + (rnd() - 0.5) * 0.93, y + 0.02, deep / 2 + 0.02, 0.09, H - 0.03, deep + 0.03, c.deco({ tex: 'twist', tint: o.tie ?? 0x8a7a5a }), 'nbt');
          }
          x += w;
        }
      }
    });
}
/** Things hung from the rafters out of the way: hanks, coils, sacks. `y` what they hang from; nothing comes lower than `low`. */
export function bundles(m: Mason, r: ShapeKit, n: number, tints: number[], o: { y?: number; low?: number; long?: [number, number]; tex?: string; keep?: (x: number, z: number) => boolean } = {}) {
  const rnd = c.chance(m, n, 0, 0, 91),
    y = o.y ?? r.h - 1.3,
    [a, b] = o.long ?? [2, 5];
  for (let i = 0; i < n; i++) {
    const u = ((i * 0.618) % 1) * 2 - 1,
      v = ((i + 0.5) / n) * 2 - 1,
      x = u * (r.w / 2 - 2.4),
      z = v * (r.d / 2 - 2.4),
      cord = 0.5 + rnd() * 1.6,
      h = Math.min(a + rnd() * (b - a), y - cord - (o.low ?? y * 0.6)),
      tint = c.shade(c.pick(rnd, tints), 0.8 + rnd() * 0.35),
      top = y - cord;
    if (h < 0.9 || o.keep?.(x, z)) continue;
    m.bar([x, top, z], [x, y + 0.5, z], 0.05, c.deco({ tex: 'twist', tint: 0x6a5c46 }), 4);
    if (i % 3 === 0) {
      const R = Math.min(1.1, h * 0.4);
      for (const s of [-0.13, 0.13]) c.tube(m, c.ring(x, top - R, z + s, R, { up: true, n: 14 }), 0.16, c.deco({ tex: 'twist', tint }), { n: 6, caps: false });
    } else if (i % 3 === 1) c.turned(m, x, top - h, z, [[0, 0.2], [h * 0.12, 0.62], [h * 0.55, 0.5], [h * 0.92, 0.22], [h, 0.3]], 8, c.deco({ tex: o.tex ?? 'skein', tint, uv: 2 }), { caps: 'bottom' });
    else for (const s of [0, 1.57]) m.card(x, top - h, z, 1.5, h, rnd() + s, { tex: 'threads', tint, cell: 99 });
  }
}
/** A shuttle on the stocks: a hull `long` metres from tip to tip along x, `R` its half breadth, open on top where the bobbin goes. Its middle at (x, y, z). */
export function hull(m: Mason, x: number, y: number, z: number, long: number, R: number) {
  const n = 18,
    red: Coat = { tex: 'plank', tint: 0xc24a34, solid: 'wood', cell: 3 },
    tar: Coat = { tex: 'plank', tint: 0x4a4038, solid: 'wood', cell: 3 },
    at = (t: number, a: number): P => {
      const q = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t * 2 - 1), 2.6)), 0.8);
      return [x + (t - 0.5) * long, y + Math.sin(a) * R * 0.92 * q + (1 - q) * R * 0.4, z + Math.cos(a) * R * q];
    },
    // Round from the deck's edge, under the keel, to the other edge.
    rings: [number, Coat][] = [[0.3, tar], [-0.1, tar], [-0.5, red], [-1.05, red], [-Math.PI / 2, red], [-Math.PI + 1.05, red], [-Math.PI + 0.5, red], [-Math.PI + 0.1, tar], [-Math.PI - 0.3, tar]];
  for (let i = 0; i < n; i++) {
    const [a, b] = [0.02 + (i / n) * 0.96, 0.02 + ((i + 1) / n) * 0.96];
    for (let j = 1; j < rings.length; j++) m.quad(at(a, rings[j - 1][0]), at(a, rings[j][0]), at(b, rings[j][0]), at(b, rings[j - 1][0]), rings[j][1]);
    // The deck, sunk in the middle third for what it carries.
    const [p, q] = [at(a, 0.3), at(b, 0.3)],
      [s, t] = [at(a, -Math.PI - 0.3), at(b, -Math.PI - 0.3)],
      low = i > 4 && i < 13 ? 1.5 : 0.05,
      dip = (v: P): P => [v[0], v[1] - low, z + (v[2] - z) * (low > 1 ? 0.72 : 1)];
    m.quad(dip(p), dip(q), dip(t), dip(s), { ...tar, tint: 0x9a7f5a });
    if (low > 1) {
      m.quad(p, q, dip(q), dip(p), { ...tar, tint: 0x7a6448 });
      m.quad(dip(s), dip(t), t, s, { ...tar, tint: 0x7a6448 });
    }
  }
  // White line, iron tips, and what it was to carry.
  for (const s of [-1, 1]) {
    c.tube(m, Array.from({ length: 13 }, (_, i) => at(0.06 + (i / 12) * 0.88, s > 0 ? -0.46 : -Math.PI + 0.46)), 0.09, c.deco({ tex: 'plain', tint: 0xe6dcc0 }), { n: 5, caps: false });
    const e = at(s > 0 ? 0.975 : 0.025, 0);
    c.tube(m, [[e[0] - s * 1.6, e[1] - 0.05, z], [e[0], e[1], z], [e[0] + s * 0.9, e[1] + 0.05, z]], (t) => c.mix(0.95, 0.06, t), { tex: 'iron', tint: 0xb0a698, solid: false, cell: 2 }, { n: 8 });
  }
  c.tube(m, [[x - long * 0.17, y + R * 0.3, z], [x, y + R * 0.3, z], [x + long * 0.17, y + R * 0.3, z]], (t) => R * (0.34 + Math.sin(t * Math.PI) * 0.18), { tex: 'wound', tint: 0xd8c088, solid: 'cloth', cell: 3 }, { n: 10 });
}
