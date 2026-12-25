/** What grows and what is left lying: the forest upside down, milestones, moss on the timbers, what walls are packed with and where the day gets in. Nothing here carries anybody. */
import { Matrix4 as Mat } from 'three';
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
  /** Trees on it: how far along (0..1), how far down, how wide. */
  trees?: readonly (readonly [t: number, h: number, R: number])[];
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
    for (const [t, h, R] of q.trees ?? []) {
      const i = Math.min(line.length - 2, Math.floor(t * (line.length - 1))),
        p = c.mixP(line[i], line[i + 1], t * (line.length - 1) - i);
      tree(m, p[0], p[1], p[2], h, R, c.pick(r, [0x5f9440, 0x4c8446, 0x7ea03e, 0x3f7c50]));
    }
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
        m.card(at[0], at[1] - h * 0.55, at[2], w * 1.3, h * 0.55, yaw + 0.8, { tex: 'frayed', tint: c.shade(shade, 0.85), ...lit });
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
  // To look through, not to leave by.
  onWall(r, m, side, () => m.clip((x0 + x1) / 2, y0, -0.45, x1 - x0, y1 - y0, 0.3, 'cloth'));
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
/** Between two colours. */
export const blend = (a: number, b: number, t: number) => [16, 8, 0].reduce((n, s) => n | (Math.round(c.mix((a >> s) & 255, (b >> s) & 255, t)) << s), 0);
/**
 * A tree of the wood that hangs: a rope for a trunk, from (x, top, z) down, and `h` metres below that its crown, `R` across. Lit from the
 * south west, where the day comes in, and dark behind.
 */
export function tree(m: Mason, x: number, top: number, z: number, h: number, R: number, tint: number, o: { gold?: number } = {}) {
  const r = c.chance(m, x, top, z, 5),
    H = R * 1.5,
    y0 = top - h,
    bark = c.deco({ tex: 'twist', tint: c.shade(0x8a7a58, 0.8 + r() * 0.3), cell: 3 }),
    lean = (r() - 0.5) * 0.8;
  c.tube(m, [[x, top + 0.6, z], [x + lean * 0.5, top - (h - H) * 0.5, z], [x + lean, y0 + H * 0.55, z]], (t) => 0.13 + R * 0.05 * (1 - Math.abs(t - 0.6)), bark, { n: 6 });
  // What makes it dark inside.
  c.turned(m, x + lean, y0 + H * 0.12, z, [[0, R * 0.16], [H * 0.2, R * 0.5], [H * 0.5, R * 0.6], [H * 0.8, R * 0.3], [H * 0.95, R * 0.08]], 6, c.deco({ tex: 'twist', tint: c.shade(tint, 0.34), cell: 4 }), { caps: false });
  // Four rings of tufts, the widest just under the middle, each hanging over the next.
  for (const [i, [up, out, n]] of ([[0.62, 0.32, 4], [0.36, 0.62, 6], [0.12, 0.66, 6], [-0.1, 0.34, 4]] as const).entries()) {
    const turn = r() * 6;
    for (let j = 0; j < n; j++) {
      const a = turn + (j / n) * Math.PI * 2 + (r() - 0.5) * 0.3,
        [sx, sz] = [Math.sin(a), Math.cos(a)],
        // The sun stands at west and south.
        sun = Math.max(0, (-sx * 0.68 + sz * 0.73) * 0.5 + 0.5),
        leaf: Coat = { tex: 'frayed', tint: c.shade(blend(tint, o.gold ?? 0xe0c25a, sun * sun * 0.75), 0.8 + sun * 0.42 - i * 0.03 + r() * 0.1), cell: 99, glow: 0.16 + sun * 0.3 };
      c.tilted(m, x + lean + sx * R * out, y0 + H * up, z + sz * R * out, a, -0.34 + i * 0.12, (r() - 0.5) * 0.3, () => m.card(0, 0, 0, R * (0.95 + r() * 0.25), H * 0.46, 0, leaf));
    }
  }
}
/** Scraps that have come down: `n` of them along a -> b, `wide` across. */
export function litter(m: Mason, a: P, b: P, n: number, wide: number, tints: number[]) {
  const r = c.chance(m, ...a, 41),
    yaw = Math.atan2(b[0] - a[0], b[2] - a[2]);
  for (let i = 0; i < n; i++) {
    const p = c.mixP(a, b, r()),
      // More of them lie along the sides, where nobody walks.
      q = (r() < 0.5 ? -1 : 1) * (1 - r() * r()) * wide * 0.5,
      s = 0.12 + r() * 0.26,
      t = r() * 6;
    m.at(p[0] + Math.cos(yaw) * q, p[1] + 0.03 + r() * 0.05, p[2] - Math.sin(yaw) * q, t, () => m.quad([-s, 0, s * 0.6], [s, r() * 0.12, s * 0.7], [s * 0.8, 0.02, -s * 0.6], [-s * 0.9, r() * 0.14, -s * 0.5], { tex: 'plain', tint: c.shade(c.pick(r, tints), 0.75 + r() * 0.4), solid: false, double: true, cell: 99 }));
  }
}
/** What a pair of beaks makes of a length of wallpaper: people hand in hand, along a line from a to b, `h` high. One in seven has been cut off. */
export function dolls(m: Mason, a: P, b: P, tint: number, o: { h?: number; sag?: number } = {}) {
  const h = o.h ?? 1.3,
    n = Math.max(3, Math.round(c.dist(a, b) / (h * 0.72))),
    line = c.sag(a, b, o.sag ?? 1.6, n);
  c.tube(m, line.map(([x, y, z]): P => [x, y + h * 0.02, z]), 0.03, c.deco({ tex: 'twist', tint: 0x4a3c34 }), { n: 3, caps: false });
  for (let i = 0; i < n; i++) {
    const p = line[i],
      q = line[i + 1],
      yaw = Math.atan2(-(q[2] - p[2]), Math.hypot(q[0] - p[0], 0.001) * Math.sign(q[0] - p[0] || 1)),
      w = Math.hypot(q[0] - p[0], q[2] - p[2]) / 2,
      paper: Coat = { tex: 'plain', tint: c.shade(tint, i % 2 ? 0.86 : 1), solid: false, double: true, cell: 99 };
    m.at((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2, yaw, () => {
      const d = (q[1] - p[1]) / 2;
      // Hands, then a coat, then a head, unless somebody was in a hurry.
      m.quad([-w, -h * 0.5 - d, 0.03], [w, -h * 0.5 + d, 0.03], [w, -h * 0.4 + d, 0.03], [-w, -h * 0.4 - d, 0.03], paper);
      m.quad([-w * 0.74, -h * 1.02, 0], [w * 0.74, -h * 1.02, 0], [w * 0.2, -h * 0.36, 0], [-w * 0.2, -h * 0.36, 0], paper);
      if (i % 7 !== 4) m.quad([0, -h * 0.38, 0], [w * 0.34, -h * 0.2, 0], [0, -h * 0.02, 0.02], [-w * 0.34, -h * 0.2, 0], paper);
    });
  }
}
/** A ball of wool, `R` round, and the end of it, which has got away along the floor. */
export function ball(m: Mason, x: number, y: number, z: number, R: number, tint: number, to?: P) {
  const wool: Coat = { tex: 'wound', tint, solid: false, cell: 2.4 };
  c.tilted(m, x, y + R, z, x + z, 0.5, 0.3, () => c.turned(m, 0, -R, 0, Array.from({ length: 8 }, (_, i): [number, number] => [R * (1 - Math.cos((i / 7) * Math.PI)), R * Math.sin((i / 7) * Math.PI) + 0.02]), 11, wool, { caps: false }));
  for (const [yaw, k] of [[0.4, 0.7], [1.7, 0.66], [2.8, 0.72]] as const)
    c.tilted(m, x, y + R, z, yaw, k, 0, () => c.tube(m, c.ring(0, 0, 0, R * 1.01, { n: 16 }), R * 0.06, c.deco({ tex: 'twist', tint: c.shade(tint, 0.8) }), { n: 4, caps: false }));
  m.clip(x, y, z, R * 1.4, R * 1.8, R * 1.4, 'cloth');
  if (!to) return;
  const d = c.dist([x, y, z], to),
    n = Math.max(4, Math.round(d / 1.1));
  c.tube(m, Array.from({ length: n + 1 }, (_, i): P => {
    const t = i / n,
      s = Math.sin(t * 9 + x) * Math.sin(t * Math.PI) * d * 0.1;
    return [c.mix(x, to[0], t) + ((to[2] - z) / d) * s, c.mix(y, to[1], t) + 0.05, c.mix(z, to[2], t) - ((to[0] - x) / d) * s];
  }), 0.05, c.deco({ tex: 'twist', tint }), { n: 4 });
}
/** A picture on a wall, (x, y) the middle of its foot in the wall's own measure; never quite straight. No `tex`: only the pale place where one hung. */
export function picture(m: Mason, r: ShapeKit, side: Side, x: number, y: number, w: number, h: number, tex?: string, tint = 0xffffff) {
  onWall(r, m, side, () => {
    const lean = Math.sin(x * 7 + y) * 0.05;
    m.with(new Mat().makeRotationZ(lean).setPosition(x, y, 0.06), () => {
      if (!tex) return void m.quad([-w / 2, 0, 0], [w / 2, 0, 0], [w / 2, h, 0], [-w / 2, h, 0], { tex: 'plain', tint: 0xdcd8c4, solid: false, cell: 99 });
      m.quad([-w / 2, 0, 0.1], [w / 2, 0, 0.1], [w / 2, h, 0.06], [-w / 2, h, 0.06], { tex, tint, solid: false, cell: 99, uv: 1 });
      const gilt = c.deco({ tex: 'wetwood', tint: 0xc8a050 });
      for (const s of [-1, 1]) {
        m.box((s * (w + 0.26)) / 2, -0.26, 0.1, 0.28, h + 0.52, 0.26, gilt);
        m.box(0, s < 0 ? -0.26 : h, 0.1, w, 0.26, 0.24, gilt, 'ew');
      }
      for (const s of [-1, 1]) m.bar([s * w * 0.36, h + 0.2, 0.1], [0, h + 0.9, 0.04], 0.025, c.deco({ tex: 'twist', tint: 0x4a3c34 }), 3);
    });
  });
}
/** A shirt button, for somebody a good deal bigger, standing on its edge and leaning back towards `yaw` + half a turn. */
export function button(m: Mason, x: number, y: number, z: number, R: number, yaw: number, tint = 0xe0c8a0) {
  c.tilted(m, x, y + R * 0.97, z, yaw, Math.PI / 2 - 0.24, 0, () => {
    c.turned(m, 0, 0, 0, [[0, R * 0.8], [R * 0.08, R], [R * 0.2, R], [R * 0.24, R * 0.86], [R * 0.14, R * 0.72], [R * 0.14, 0.01]], 16, { tex: 'plain', tint, solid: false, cell: 99 });
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) c.turned(m, a * R * 0.22, R * 0.15, b * R * 0.22, [[0, R * 0.13], [0.02, 0.01]], 8, c.deco({ tex: 'plain', tint: 0x1c1814 }), { caps: false });
  });
  m.clip(x, y, z, R * 1.5, R * 1.8, R * 0.7, 'wood');
}
/** Small lamps on a line from a to b, `each` metres; every third is out. */
export function festoon(m: Mason, r: ShapeKit, a: P, b: P, sag = 1.2, each = 1.9) {
  const n = Math.max(2, Math.round(c.dist(a, b) / each)),
    line = c.sag(a, b, sag, n),
    rnd = c.chance(m, ...a, 9);
  c.tube(m, line, 0.04, c.deco({ tex: 'twist', tint: 0x6a5c46 }), { n: 4, caps: false });
  for (let i = 1; i < n; i++) {
    const [x, y, z] = line[i],
      lit = n < 4 || i % 3 !== 1,
      tint = c.pick(rnd, [0xffc46a, 0xffd58a, 0xff9e52]);
    c.turned(m, x, y - 0.42, z, [[0, 0.07], [0.08, 0.17], [0.26, 0.17], [0.36, 0.05]], 6, { tex: 'plain', tint: lit ? tint : 0x8a7a5c, glow: lit ? 0.85 : 0, solid: false, cell: 99 }, { caps: false });
    if (lit) r.halo(x, y - 0.24, z, tint, 1.7, 0.36, 0.2);
  }
}
/** A hut on brackets against something that goes straight up: (x, y, z) the middle of its floor at the back, its front towards +z. */
export function perched(m: Mason, r: ShapeKit, x: number, y: number, z: number, yaw: number, o: { w?: number; h?: number; d?: number; tint?: number; roof?: number; lit?: boolean; pipe?: boolean; stands?: boolean } = {}) {
  const w = o.w ?? 4.4,
    h = o.h ?? 3.4,
    d = o.d ?? 3.6,
    wall: Coat = { tex: 'wetwood', tint: o.tint ?? 0xb59a6c, solid: 'wood', cell: 2 },
    trim: Coat = { tex: 'wetwood', tint: 0x4a3c2a, solid: false, cell: 2 },
    glow = o.lit === false ? 0 : 0.95;
  m.at(x, y, z, yaw, () => {
    m.box(0, 0, d / 2, w, h, d, wall);
    // Floor and brackets.
    m.box(0, -0.32, d / 2 + 0.2, w + 0.7, 0.32, d + 0.9, { ...trim, solid: 'wood' });
    if (!o.stands) for (const s of [-1, 1]) c.beam(m, [s * w * 0.36, -0.3, d * 0.92], [s * w * 0.36, -d * 0.9, 0.05], 0.3, 0.34, trim);
    for (const s of [-1, 1]) m.box(s * (w / 2 - 0.08), 0, d - 0.1, 0.26, h, 0.26, trim, 'bt');
    // Roof: one pitch, away from the wall, and its shingles' edge.
    c.beam(m, [0, h + 1.1, -0.1], [0, h - 0.1, d + 0.7], w + 0.9, 0.22, { tex: 'wetwood', tint: o.roof ?? 0x9a4f38, solid: 'wood', cell: 1.6 });
    for (const s of [-1, 1]) m.quad(...((s > 0 ? [[w / 2, h, d], [w / 2, h, 0], [w / 2, h + 1.05, 0], [w / 2, h + 0.1, d]] : [[-w / 2, h, 0], [-w / 2, h, d], [-w / 2, h + 0.1, d], [-w / 2, h + 1.05, 0]]) as [P, P, P, P]), { ...wall, solid: false });
    // A window, a door to a rail nobody would lean on, and a window round the side.
    const pane = (a: P, b: P, e: P, f: P) => m.quad(a, b, e, f, { tex: 'plain', tint: glow ? 0xffc468 : 0x2a2a24, glow, solid: false, cell: 99 }),
      Z = d + 0.03;
    pane([-w * 0.36, h * 0.36, Z], [-w * 0.04, h * 0.36, Z], [-w * 0.04, h * 0.76, Z], [-w * 0.36, h * 0.76, Z]);
    m.box(-w * 0.2, h * 0.36, Z, 0.09, h * 0.4, 0.06, trim);
    m.box(-w * 0.2, h * 0.54, Z, w * 0.34, 0.09, 0.06, trim);
    m.quad([w * 0.12, 0.02, Z], [w * 0.36, 0.02, Z], [w * 0.36, h * 0.66, Z], [w * 0.12, h * 0.66, Z], { ...trim, tint: 0x3c5a56 });
    for (const s of [-1, 1]) {
      const X = s * (w / 2 + 0.03),
        [p, q] = s > 0 ? [d * 0.68, d * 0.3] : [d * 0.3, d * 0.68];
      pane([X, h * 0.4, p], [X, h * 0.4, q], [X, h * 0.74, q], [X, h * 0.74, p]);
    }
    if (glow) for (const s of [-1, 1]) r.halo(s * (w / 2 + 0.2), h * 0.56, d * 0.6, 0xffc468, 4, 0.34, 0.1);
    if (o.pipe !== false) c.tube(m, [[w * 0.28, h + 0.2, d * 0.35], [w * 0.28, h + 1.9, d * 0.35], [w * 0.36, h + 2.2, d * 0.35]], 0.14, c.deco({ tex: 'iron', tint: 0x6a5c50 }), { n: 6 });
  });
}
/** A handcart, its shafts on the ground, facing -x: bales on it and one off. */
export function cart(m: Mason, x: number, y: number, z: number, yaw: number) {
  const wood: Coat = { tex: 'wetwood', tint: 0xa98a5c, solid: 'wood', cell: 1.6 },
    iron = c.deco({ tex: 'iron', tint: 0x7a6858 });
  m.at(x, y, z, yaw, () => {
    c.beam(m, [1.7, 1.12, 0], [-1.2, 0.86, 0], 2, 0.16, wood);
    for (const s of [-1, 1]) {
      c.beam(m, [1.7, 1, s * 0.86], [-3, 0.1, s * 0.62], 0.13, 0.15, { ...wood, solid: false });
      m.at(0.6, 0.82, s * 1.24, 0, () => {
        c.tube(m, c.ring(0, 0, 0, 0.74, { up: true, n: 14 }), 0.09, iron, { n: 5, caps: false });
        for (const a of [0, 1, 2]) m.bar([Math.cos(a * 1.047) * 0.7, Math.sin(a * 1.047) * 0.7, 0], [-Math.cos(a * 1.047) * 0.7, -Math.sin(a * 1.047) * 0.7, 0], 0.04, { ...wood, solid: false }, 4);
      });
    }
    for (const [bx, by, bz, w, h, d, tint, t] of [[0.9, 1.14, -0.4, 1.3, 0.72, 1.1, 0xc05a48, 0.1], [0.8, 1.14, 0.62, 1.2, 0.6, 0.9, 0xd9c08a, -0.12], [-0.4, 1.04, 0.1, 1.1, 0.7, 1.5, 0x5f80a6, 0.06], [0.7, 1.84, 0.1, 1.2, 0.6, 1.2, 0xc9893e, 0.4], [-1.3, 0, 1.9, 1.3, 0.7, 1, 0xc05a48, 0.7]] as const)
      m.at(bx, by, bz, t, () => {
        m.box(0, 0, 0, w, h, d, { tex: 'weave', tint, solid: 'cloth', cell: 1.2, uv: 0.8 });
        for (const s of [-0.28, 0.28]) m.box(w * s, -0.02, 0, 0.07, h + 0.04, d + 0.04, c.deco({ tex: 'plain', tint: 0x6a5238 }));
      });
  });
}
