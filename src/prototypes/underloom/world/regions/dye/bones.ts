/**
 * What the remade rooms of the works are built of: pewter stone, wet timber, and the two big shapes they share. A `barrel` over a whole room, brick at the
 * foot and limewash in the steam overhead; and a `colonnade`, the row of slim arches every way runs along where it runs along a wall.
 */
import { along, beam, brick as raw, mix, shade, type Coat, type Kit, type Mason, type P, type Side } from './cellar';
import { blend, shapes, type Tone } from './steam';

export const stone: Coat = { ...raw, tint: 0xbcc1ba, cell: 2.4, foot: 0.25, glow: 0.12 },
  paving: Coat = { tex: 'slab', tint: 0xa7adaa, solid: 'stone', cell: 2, foot: 0 },
  pale: Coat = { tex: 'slab', tint: 0xc3c6bf, solid: 'stone', cell: 2, foot: 0 },
  timber: Coat = { tex: 'blackoak', tint: 0x86817c, solid: 'wood', cell: 99, glow: 0.05 },
  iron: Coat = { tex: 'iron', tint: 0x5c6264, solid: 'metal', cell: 99 };

/** Where a point of a wall's own measure is in the room. */
const place = (r: Kit, side: Side, u: number): [x: number, z: number] => {
  const deep = (side === 'n' || side === 's' ? r.d : r.w) / 2 - 0.6;
  return side === 'n' ? [u, -deep] : side === 's' ? [-u, deep] : side === 'e' ? [deep, u] : [-deep, -u];
};
export interface Colonnade {
  /** The piers' middles, in the wall's own measure. */
  at: number[];
  /** What it stands on, along the wall: the treads of a stair or the floor. */
  base: (u: number) => number;
  tone: Tone;
  /** From the base to the top of the brick over the arches. */
  high?: number;
  /** What is painted on that wall, if something is already: the rows behind it go in front of that. */
  far?: ReturnType<typeof shapes>;
  /** What colour the stone is up close. */
  tint?: number;
  /** What the rows behind it fade towards: slate, or soot in a dark room. */
  dusk?: number;
  /** Pieces to a painted arch. */
  fine?: number;
}
/**
 * A wall to lean on and slim brick arches that go along with the way, still brick at arm's length and steam by the time they reach overhead; through them the
 * next row of the same, and through that the one behind it.
 */
export function colonnade(m: Mason, r: Kit, side: Side, o: Colonnade) {
  const { at, base } = o,
    k = (o.high ?? 3.75) / 3.75,
    far = o.far ?? shapes(m, r, side),
    [T_, Z, N] = [0.3, 0.12, 6],
    fine = o.fine ?? 8,
    tone = (u: number, y: number) => {
      const [x, z] = place(r, side, u);
      return o.tone(x, y, z);
    },
    row = (off: number, thick: number, spring: number, top: number): [number, number, number][] => {
      const out: [number, number, number][] = [];
      for (let i = 0; i < at.length - 1; i++) {
        const s = at[i + 1] - at[i],
          [a, b] = [at[i] + off * s + thick / 2, at[i] + (off + 1) * s - thick / 2];
        if (b > at[at.length - 1]) break;
        out.push([a - thick, base(a - thick) - 0.2, base(a - thick) + top], [a - 0.001, base(a) - 0.2, base(a) + top]);
        for (let j = 0; j <= fine; j++) {
          const t = j / fine,
            x = mix(a, b, t);
          out.push([x, base(x) + spring + Math.sqrt(1 - (2 * t - 1) ** 2) * Math.min(top - spring - 0.1, (b - a) / 2), base(x) + top]);
        }
        out.push([b + 0.001, base(b) - 0.2, base(b) + top]);
      }
      return out;
    },
    dim = (q: number) => (u: number, y: number) => blend(tone(u, y), o.dusk ?? 0x4a5a60, q);
  far.band(row(0.57, 0.3, 1.5 * k, 2.9 * k), dim(0.2));
  far.band(row(0.32, 0.42, 1.75 * k, 3.3 * k), dim(0.38));
  along(m, r, side, () => {
    const bit = (u: number, up: number): Coat => ({ ...stone, tint: blend(o.tint ?? 0xa2a8a2, tone(u, base(u) + up), Math.min(1, Math.max(0, (up - 0.4) / 3.6)) * 0.8), glow: 0.12 + Math.min(0.6, up * 0.17), solid: false, cell: 99, foot: 0 }),
      [spring, top] = [2.1 * k, 3.75 * k];
    at.forEach((x, i) => {
      const y = base(x);
      for (const [lo, hi] of [[-0.6, 1.1 * k], [1.1 * k, spring]] as const) m.box(x, Math.max(0, y + lo), Z / 2, T_ * 2, y + hi - Math.max(0, y + lo), Z, bit(x, (lo + hi) / 2), 'nbt');
      m.box(x, y + spring, 0.09, T_ * 2 + 0.16, 0.16, 0.18, { ...bit(x, 1.6), tex: 'slab' }, 'n');
      m.quad([x - T_, y + spring + 0.16, Z], [x + T_, y + spring + 0.16, Z], [x + T_, base(x + T_) + top, Z], [x - T_, base(x - T_) + top, Z], bit(x, 3.1));
      if (i === at.length - 1) return;
      const [a, b] = [x + T_, at[i + 1] - T_],
        up = (j: number): [number, number] => {
          const t = j / N,
            q = mix(a, b, t);
          return [q, base(q) + spring + 0.16 + Math.sqrt(1 - (2 * t - 1) ** 2) * Math.min((b - a) / 2, top - spring - 0.34)];
        };
      for (let j = 0; j < N; j++) {
        const [[p, yp], [q, yq]] = [up(j), up(j + 1)];
        m.quad([p, yp, Z], [q, yq, Z], [q, base(q) + top, Z], [p, base(p) + top, Z], bit(p, 3.1));
        m.quad([p, yp, 0], [q, yq, 0], [q, yq, Z], [p, yp, Z], bit(p, 1.4));
      }
      // The wall one leans on, with its coping.
      m.quad([a, Math.max(0, base(a) - 0.6), 0.08], [b, Math.max(0, base(b) - 0.6), 0.08], [b, base(b) + 0.85, 0.08], [a, base(a) + 0.85, 0.08], bit(x, 0.4));
      beam(m, [a, base(a) + 0.9, 0.08], [b, base(b) + 0.9, 0.08], 0.16, 0.12, { ...bit(x, 0.7), tex: 'slab' }, 'ns');
    });
  });
}

/**
 * The wall a high door is in: brick from pier to pier, as far as one sees of it with one's back to the rail, with a relieving arch over the lintel and a
 * course of stone along the top. Without it the frame stands in white air and the lamp hangs on nothing. `to`: from where to where, in the wall's measure;
 * where a colonnade goes on, its last pier covers the edge, and on the sides named in `ends` it gets a pier of its own. `wing`: it goes on past its right end
 * over whatever is there, its top coming down in a slope to the height `high` at the next pier; heights in the room's.
 */
export function bay(m: Mason, r: Kit, id: string, tone: Tone, o: { to: [number, number]; ends?: '' | 'l' | 'r' | 'lr'; tint?: number; high?: number; haze?: number; arch?: boolean; wing?: { to: number; low: (u: number) => number; high: number } }) {
  const q = r.doors[id],
    side = q.face as Side,
    u = side === 'n' ? q.at[0] : side === 's' ? -q.at[0] : side === 'e' ? q.at[2] : -q.at[2],
    y0 = q.at[1],
    top = Math.min(r.h - 0.66 - y0, o.high ?? 5.7),
    Z = 0.1,
    near = o.tint ?? 0xa2a8a2,
    haze = o.haze ?? 0.62;
  along(m, r, side, (half) => {
    const [a, b] = [Math.max(-half, o.to[0]), Math.min(half, o.to[1])],
      [p, e, over] = [u - q.wide / 2, u + q.wide / 2, q.high + 0.06],
      tint = (x: number, y: number) => {
        const [X, Zz] = place(r, side, x);
        return blend(near, tone(X, y0 + y, Zz), smooth01((y - 1) / (top - 1)) * haze);
      },
      glow = (y: number) => 0.12 + 0.36 * smooth01((y - 1) / (top - 1)),
      face = (x0: number, x1: number, lo: number, hi: number) => {
        if (x1 - x0 < 0.05) return;
        m.quad([x0, y0 + lo, Z], [x1, y0 + lo, Z], [x1, y0 + hi, Z], [x0, y0 + hi, Z], { ...stone, solid: false, foot: 0, cell: 3 }, undefined, { tint: [tint(x0, lo), tint(x1, lo), tint(x1, hi), tint(x0, hi)], glow: [glow(lo), glow(lo), glow(hi), glow(hi)] });
      };
    for (const [x0, x1] of [[a, p], [e, b]]) (face(x0, x1, y0 > 0.7 ? -0.7 : 0.01, 1), face(x0, x1, 1, over));
    face(a, b, over, top);
    // It carries the wall over the door, so that the lintel doesn't have to.
    const R = q.wide / 2 + 0.75,
      n = 9,
      up = q.high + 0.62,
      on = (i: number, k: number, z: number): P => {
        const t = Math.PI * (0.14 + (0.72 * i) / n);
        return [u - Math.cos(t) * k, y0 + up + (Math.sin(t) - Math.sin(Math.PI * 0.14)) * k * 0.82, z];
      };
    if ((o.arch ?? true) && up + R * 0.62 + 0.4 < top)
      for (let i = 0; i < n; i++) {
        const c: Coat = { ...raw, tex: 'slab', tint: blend(shade(near, 1.02 + (i % 3) * 0.07), tint(u, up + 1), 0.4), solid: false, cell: 99, foot: 0, glow: 0.2 };
        m.quad(on(i, R, Z + 0.09), on(i + 0.94, R, Z + 0.09), on(i + 0.94, R + 0.42, Z + 0.09), on(i, R + 0.42, Z + 0.09), c);
        m.quad(on(i, R, Z), on(i + 0.94, R, Z), on(i + 0.94, R, Z + 0.09), on(i, R, Z + 0.09), { ...c, tint: shade(c.tint!, 0.7) });
      }
    const cap = (x: number, y: number, w: number, h: number, deep: number) => m.box(x, y0 + y, deep / 2, w, h, deep, { ...stone, tex: 'slab', tint: tint(x, y), glow: glow(y), solid: false, cell: 99, foot: 0 }, 'n');
    cap((a + b) / 2, top - 0.26, b - a, 0.24, 0.26);
    if (o.wing) {
      const { to, low, high } = o.wing,
        n = 6,
        crest = (x: number) => mix(top, high - y0, (x - b) / (to - b));
      for (let i = 0; i < n; i++) {
        const [x0, x1] = [mix(b, to, i / n), mix(b, to, (i + 1) / n)],
          f = [[x0, Math.min(low(x0) - y0, crest(x0))], [x1, Math.min(low(x1) - y0, crest(x1))], [x1, crest(x1)], [x0, crest(x0)]];
        m.quad(...(f.map(([x, y]) => [x, y0 + y, Z]) as [P, P, P, P]), { ...stone, solid: false, foot: 0, cell: 3 }, undefined, { tint: f.map(([x, y]) => tint(x, y)), glow: f.map(([, y]) => glow(y)) });
      }
      beam(m, [b, y0 + top - 0.14, 0.13], [to, high - 0.14, 0.13], 0.26, 0.24, { ...stone, tex: 'slab', tint: tint((b + to) / 2, top / 2), glow: glow(top / 2), solid: false, cell: 99, foot: 0 }, 'ns');
    }
    for (const [k, x] of [['l', a + 0.3], ['r', b - 0.3]] as const) {
      if (!o.ends?.includes(k)) continue;
      const lo = y0 > 0.7 ? -0.7 : 0;
      for (const [s, t] of [[lo, 1.6], [1.6, 3.5], [3.5, top - 0.26]] as const) m.box(x, y0 + s, 0.13, 0.6, t - s, 0.26, { ...stone, tint: tint(x, (s + t) / 2), glow: glow((s + t) / 2), solid: false, cell: 99, foot: 0 }, 'nbt');
      cap(x, 3.4, 0.76, 0.18, 0.34);
    }
  });
}
/**
 * A strip of wall from `y1` down to `y0`, under something that sticks out of the wall up there: brick at its head, and paler all the way down to what it stands on.
 * x, z: its middle, on the wall's face. Without one a bracket is let into steam.
 */
export function pilaster(m: Mason, x: number, z: number, yaw: number, o: { y0: number; y1: number; w: number; deep?: number; tone: Tone; tint?: number }) {
  const { y0, y1, w, deep = 0.3 } = o,
    n = Math.max(1, Math.round((y1 - y0) / 2)),
    at = (j: number): [y: number, tint: number, glow: number] => {
      const k = 1 - j / n,
        y = mix(y0, y1, j / n);
      return [y, blend(o.tint ?? 0xa2a8a2, o.tone(x, y, z), smooth01(k * 1.2) * 0.72), 0.12 + 0.4 * smooth01(k * 1.2)];
    };
  if (y1 - y0 < 0.1) return;
  m.at(x, 0, z, yaw, () => {
    for (let j = 0; j < n; j++) {
      const [[a, ta, ga], [b, tb, gb]] = [at(j), at(j + 1)],
        face = (p: P, q: P) => m.quad([p[0], a, p[2]], [q[0], a, q[2]], [q[0], b, q[2]], [p[0], b, p[2]], { ...stone, solid: false, foot: 0, cell: 99 }, undefined, { tint: [ta, ta, tb, tb], glow: [ga, ga, gb, gb] });
      (face([-w / 2, 0, deep], [w / 2, 0, deep]), face([w / 2, 0, deep], [w / 2, 0, 0]), face([-w / 2, 0, 0], [-w / 2, 0, deep]));
    }
  });
}
/** One of those under every bracket of a `shelf` that is held by the wall beside it: the same a, e, w and side as that has. Down to `y0`. */
export function seats(m: Mason, a: P, e: P, w: number, hold: 'l' | 'r', y0: number, tone: Tone, thick = 0.7) {
  const run = Math.hypot(e[0] - a[0], e[2] - a[2]),
    yaw = Math.atan2(a[0] - e[0], a[2] - e[2]),
    s = hold === 'r' ? 1 : -1,
    n = Math.max(1, Math.round(run / 4));
  for (let i = 0; i < n; i++) {
    const [X, Z] = [(s * w) / 2, -((i + 0.5) * run) / n];
    pilaster(m, a[0] + X * Math.cos(yaw) + Z * Math.sin(yaw), a[2] - X * Math.sin(yaw) + Z * Math.cos(yaw), yaw - (s * Math.PI) / 2, { y0, y1: a[1] - thick - w * 0.8 * 1.26, w: 0.74, tone });
  }
}
const smooth01 = (t: number) => {
  const k = Math.min(1, Math.max(0, t));
  return k * k * (3 - 2 * k);
};

/** Arches in a wall with nothing behind them, `[middle, half its width, where it springs]`, on a face at `z` in the frame one is in: so that no wall is only a wall. */
export function blind(m: Mason, at: readonly (readonly [x: number, R: number, y: number])[], z: number, o: { tint?: number; dark?: number } = {}) {
  const k: Coat = { ...raw, tint: o.tint ?? 0xb4b9b4, solid: false, cell: 99, foot: 0, glow: 0.05 },
    deep: Coat = { ...k, tint: o.dark ?? 0x6b6f72 };
  for (const [x, R, y] of at) {
    const p = (a: number, q: number, out: number): P => [x - Math.cos(a) * q, y + Math.sin(a) * q, z + out];
    m.quad([x - R, 0, z + 0.01], [x + R, 0, z + 0.01], [x + R, y, z + 0.01], [x - R, y, z + 0.01], deep);
    m.poly(Array.from({ length: 9 }, (_, i) => p(Math.PI - (i / 8) * Math.PI, R, 0.01)), deep);
    for (const s of [-1, 1]) m.box(x + s * (R + 0.15), 0, z + 0.06, 0.3, y, 0.14, k, 'bnt');
    for (let i = 0; i < 8; i++) {
      const [a, e] = [(i / 8) * Math.PI, ((i + 1) / 8) * Math.PI];
      m.quad(p(e, R, 0.13), p(e, R + 0.3, 0.13), p(a, R + 0.3, 0.13), p(a, R, 0.13), { ...k, tint: shade(k.tint!, 0.94 + (i % 3) * 0.05) });
    }
  }
}

/** One curve over the whole room, along x or along z, from `spring` on both walls to `crown`, with ribs under it. */
export function barrel(m: Mason, r: Kit, tone: Tone, o: { along: 'x' | 'z'; spring: number; crown: number; ribs: number[]; each?: number; n?: number; far?: number; tint?: number }) {
  const [long, half] = o.along === 'x' ? [r.w / 2 - 0.6, r.d / 2 - 0.6] : [r.d / 2 - 0.6, r.w / 2 - 0.6],
    n = o.n ?? 10,
    H = (v: number) => o.spring + (o.crown - o.spring) * Math.sqrt(Math.max(0, 1 - (v / half) ** 2)),
    vs = Array.from({ length: n + 1 }, (_, i) => -Math.cos((i / n) * Math.PI) * half),
    at = (u: number, y: number, v: number): P => (o.along === 'x' ? [u, y, v] : [v, y, u]),
    k = Math.max(1, Math.round((2 * long) / (o.each ?? 4))),
    haze = o.far ?? 0.7;
  let run = 0;
  for (let j = 1; j < vs.length; j++) {
    const [a, b] = [vs[j - 1], vs[j]],
      l = Math.hypot(b - a, H(b) - H(a));
    for (let i = 0; i < k; i++) {
      const [p, q] = [-long + (2 * long * i) / k, -long + (2 * long * (i + 1)) / k],
        [x, y, z] = at((p + q) / 2, (H(a) + H(b)) / 2, (a + b) / 2),
        up = Math.min(1, Math.max(0, (y - o.spring) / (o.crown - o.spring) + 0.35)) * haze,
        c: Coat = { ...stone, tex: 'plaster', tint: blend(shade(o.tint ?? 0xb0b6b0, 0.94 + ((i * 7 + j * 5) % 4) * 0.03), tone(x, y - 2, z), up), glow: up * 0.75, cell: 4, foot: 0, solid: false },
        uv = [[p / 2, run / 2], [q / 2, run / 2], [q / 2, (run + l) / 2], [p / 2, (run + l) / 2]] as [number, number][];
      // Seen from below: west to east along the far edge first.
      if (o.along === 'x') m.quad(at(p, H(a), a), at(q, H(a), a), at(q, H(b), b), at(p, H(b), b), c, uv);
      else m.quad(at(p, H(b), b), at(q, H(b), b), at(q, H(a), a), at(p, H(a), a), c, [uv[3], uv[2], uv[1], uv[0]]);
    }
    run += l;
  }
  o.ribs.forEach((u, i) => {
    const [w, deep] = i % 2 ? [0.34, 0.36] : [0.55, 0.6],
      pts = vs.map((v, j): [P, P, number] => {
        const [a, b] = [vs[Math.max(0, j - 1)], vs[Math.min(n, j + 1)]],
          l = Math.hypot(b - a, H(b) - H(a));
        return [at(0, H(v), v), at(0, H(v) - ((b - a) / l) * deep, v + ((H(b) - H(a)) / l) * deep), H(v)];
      }),
      go = (p: P, s: number): P => (o.along === 'x' ? [u + s * w, p[1], p[2]] : [p[0], p[1], u + s * w]);
    for (let j = 1; j < pts.length; j++) {
      const [[a, A, y], [e, E]] = [pts[j - 1], pts[j]],
        up = Math.min(1, Math.max(0, (y - o.spring) / (o.crown - o.spring) + 0.2)) * haze * 0.7,
        [x, , z] = go(a, 0),
        c: Coat = { ...stone, tint: blend(i % 2 ? 0xa2a8a2 : 0x929894, tone(x, y - 2, z), up), glow: up * 0.6, cell: 4, foot: 0, solid: false, double: true };
      m.quad(go(A, -1), go(A, 1), go(E, 1), go(E, -1), c);
      m.quad(go(a, 1), go(e, 1), go(E, 1), go(A, 1), c);
      m.quad(go(e, -1), go(a, -1), go(A, -1), go(E, -1), c);
    }
  });
  return H;
}
