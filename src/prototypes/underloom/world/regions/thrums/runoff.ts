/**
 * The Runoff: a drain that remembers colours. Yellow year, blue year, red year: each came up the wall as high as it did, ran back down in tongues,
 * and stayed. What is left of all three still goes along the floor side by side and doesn't mix. It is cold and dim where one comes in out of the
 * Long Drop, and warm at the far end, where the wax has come in under the door.
 */
import { feeders, stream } from './soundings';
import { frame } from '../../frame';
import { flat } from './air';
import { blend } from './dress';
import { c, k, type Coat, type Mason, type P, type ShapeKit } from './bits';

const X0 = -23.4,
  X1 = 23.4,
  /** The vault: its feet at 7.2, upright to where the round begins, then over. */
  R = 7.2,
  FOOT = 2.4,
  TOP = 10.4,
  YELLOW = 0xf4b43c,
  BLUE = 0x4c74d4,
  RED = 0xe04c44;
/** A place on the wall: how far up it, 0 at the foot of one side, 1 at the crown. */
const at = (x: number, t: number, side: number, off = 0): P => {
  const up = 0.17;
  if (t < up) return [x, (t / up) * FOOT, side * (R - off)];
  const a = ((t - up) / (1 - up)) * (Math.PI / 2);
  return [x, FOOT + Math.sin(a) * (TOP - FOOT - off), side * Math.cos(a) * (R - off)];
};
/** How high each year came, along the drain: it has never been straight. */
const line = (n: number, x: number, side: number) => [0.2, 0.42, 0.63][n] + Math.sin(x * 0.31 + n * 2.1 + side) * 0.022 + Math.sin(x * 0.83 + n * 4.4 + side * 2) * 0.014;

/** The further in, the warmer: from the damp of the shaft to the light of the wax. */
const warm = (x: number) => Math.min(1, Math.max(0, (x + 16) / 40));
const wall = (tint: number, x: number, glow = 0.3): Coat => ({ tex: 'roving', tint: blend(blend(tint, 0x2c3c50, 0.34), blend(tint, 0xffa45c, 0.22), warm(x)), solid: false, cell: 99, glow: glow + warm(x) * 0.2 });

function vault(m: Mason) {
  const rnd = c.chance(m, 4, 8, 2),
    N = 26,
    crown = 0xe4b8ac;
  for (const side of [-1, 1])
    for (let i = 0; i < N; i++) {
      const [a, b] = [c.mix(X0, X1, i / N), c.mix(X0, X1, (i + 1) / N)],
        mid = (a + b) / 2,
        // Plaster, laid on by the bay: no two the same.
        lit = 0.94 + ((i * 5) % 4) * 0.03,
        q = (ta: [number, number], tb: [number, number], coat: Coat) => {
          const [p0, p1, p2, p3] = [at(a, ta[0], side), at(b, tb[0], side), at(b, tb[1], side), at(a, ta[1], side)],
            uv = [[a / 4, ta[0] * 4], [b / 4, tb[0] * 4], [b / 4, tb[1] * 4], [a / 4, ta[1] * 4]] as [number, number][];
          // The one at the north faces south.
          if (side < 0) m.quad(p0, p1, p2, p3, coat, uv);
          else m.quad(p1, p0, p3, p2, coat, [uv[1], uv[0], uv[3], uv[2]]);
        },
        L = [0, 1, 2].map((n): [number, number] => [line(n, a, side), line(n, b, side)]),
        band = (lo: [number, number], hi: [number, number], cuts: number, tint: number) => {
          for (let j = 0; j < cuts; j++) {
            const from = (n: 0 | 1): [number, number] => [c.mix(lo[n], hi[n], j / cuts), c.mix(lo[n], hi[n], (j + 1) / cuts)];
            // Deepest at its upper edge, where it dried last.
            q(from(0), from(1), wall(c.shade(tint, lit * (0.86 + 0.16 * (j / Math.max(1, cuts - 1)))), mid));
          }
        };
      band([0, 0], L[0], 2, YELLOW);
      band(L[0], L[1], 2, BLUE);
      band(L[1], L[2], 2, RED);
      band(L[2], [1, 1], 3, crown);
      // Tongues of it, over the year before.
      for (let n = 1; n < 4; n++) {
        if (rnd() < 0.25) continue;
        const x = a + rnd() * (b - a - 0.7),
          w = 0.3 + rnd() * 0.5,
          top = line(n - 1, x, side) + 0.012,
          low = top - 0.05 - rnd() * 0.11,
          tint = [YELLOW, BLUE, RED, crown][n],
          p = (u: number, t: number) => at(x + u, Math.max(0.01, t), side, 0.035),
          four: [P, P, P, P] = [p(w * 0.36, low), p(w * 0.64, low), p(w, top), p(0, top)];
        m.quad(...((side < 0 ? four : [four[1], four[0], four[3], four[2]]) as [P, P, P, P]), wall(c.shade(tint, 0.95), x), [[0.3, 0], [0.5, 0], [0.6, 0.6], [0, 0.6]]);
      }
    }
  // Ribs: fat rolls of wadding, stuck on where the bays meet. They took less of the dye.
  for (let j = 1; j < 8; j++) {
    const x = c.mix(X0, X1, j / 8),
      over = [...Array.from({ length: 9 }, (_, i) => at(x, i / 8, 1, 0.05)), ...Array.from({ length: 8 }, (_, i) => at(x, (7 - i) / 8, -1, 0.05))];
    c.tube(m, over, 0.46, { ...wall(0xe8c8b0, x, 0.26) }, { n: 8, caps: false });
  }
  // To touch: the vault itself, in broad pieces, far enough behind what is seen that their corners don't cut through it.
  for (const side of [-1, 1])
    for (let j = 0; j < 6; j++) {
      const [p, q] = [j / 6, (j + 1) / 6],
        four: [P, P, P, P] = [at(X0, p, side, -0.18), at(X1, p, side, -0.18), at(X1, q, side, -0.18), at(X0, q, side, -0.18)];
      m.quad(...((side < 0 ? four : [four[1], four[0], four[3], four[2]]) as [P, P, P, P]), { ...flat(0x6c4c50, 0.3), solid: 'stone' });
    }
}

/** The Post that stands in the south wall was dyed with everything else. It drank more of it. */
function post(m: Mason) {
  const y = (n: number, x: number) => at(x, line(n, x, 1), 1)[1] + 0.35,
    N = 8,
    z = 5.96;
  for (let i = 0; i < N; i++) {
    const [a, b] = [c.mix(-4, 8, i / N), c.mix(-4, 8, (i + 1) / N)],
      go = (lo: [number, number], hi: [number, number], tint: number) =>
        m.quad([b, lo[1], z], [a, lo[0], z], [a, hi[0], z], [b, hi[1], z], { ...wall(tint, a, 0.2), tex: 'plank' }, [[lo[1] / 3, b / 3], [lo[0] / 3, a / 3], [hi[0] / 3, a / 3], [hi[1] / 3, b / 3]]);
    go([0.7, 0.7], [y(0, a), y(0, b)], c.shade(YELLOW, 0.8));
    go([y(0, a), y(0, b)], [y(1, a), y(1, b)], c.shade(BLUE, 0.85));
    go([y(1, a), y(1, b)], [TOP, TOP], c.shade(RED, 0.8));
  }
}

/** An end of the drain: plaster in rings about the door, the nearer the warmer. */
function end(m: Mason, x: number, side: 1 | -1, door: { z: number; y: number; wide: number; high: number }, tints: number[], glow: number) {
  const N = 16,
    [w, h] = [door.wide / 2 + 0.02, door.high + 0.02],
    // Round the door from one foot to the other, corners and all; and round the vault beside it.
    near = Array.from({ length: N + 1 }, (_, i): [number, number] => (i < 5 ? [w, (i / 5) * h] : i > 11 ? [-w, ((16 - i) / 5) * h] : [c.mix(w, -w, (i - 5) / 6), h])),
    far = Array.from({ length: N + 1 }, (_, i): [number, number] => {
      const p = i <= 8 ? at(0, i / 8, 1, -0.2) : at(0, (16 - i) / 8, -1, -0.2);
      return [p[2], p[1]];
    }),
    p = (i: number, t: number): P => {
      const wave = t > 0 && t < 1 ? Math.sin(i * 1.7 + t * 9) * 0.05 : 0;
      return [x, Math.max(door.y, c.mix(near[i][1] + door.y, Math.max(far[i][1], door.y), t + wave)), c.mix(near[i][0] + door.z, far[i][0], t + wave)];
    },
    K = tints.length;
  for (let i = 0; i < N; i++)
    for (let j = 0; j < K; j++) {
      const [t, u] = [j / K, (j + 1) / K],
        four: [P, P, P, P] = [p(i, u), p(i + 1, u), p(i + 1, t), p(i, t)];
      m.quad(...((side > 0 ? four : [four[1], four[0], four[3], four[2]]) as [P, P, P, P]), { tex: 'roving', tint: tints[j], solid: false, cell: 99, glow: glow * (1.2 - 0.5 * t) }, [[i / 4, u], [(i + 1) / 4, u], [(i + 1) / 4, t], [i / 4, t]]);
    }
}

/** 48 x 12 x 16. In at the west, y 2; stopped with wax at the east, y 0. */
export function runoff(m: Mason, r: ShapeKit) {
  frame(m, r);
  const w = r.doors['th-18'].at,
    stone: Coat = { tex: 'quaystone', tint: 0xc09c98, solid: 'stone', cell: 3.4, glow: 0.24 };
  r.floor({ ...stone, tint: 0xb08c98 });
  r.wall('e', { ...flat(0xf0a868, 0.5), solid: 'stone' }, { reveal: stone });
  r.wall('w', { ...flat(0x4c5468, 0.4), solid: 'stone' }, { reveal: stone });
  vault(m);
  post(m);
  const e = r.doors['dy-14'];
  end(m, X1 - 0.06, 1, { z: e.at[2], y: e.at[1], wide: e.wide, high: e.high }, [0xffc468, 0xf0a860, 0xdc8c68, 0xc07874], 0.62);
  end(m, X0 + 0.06, -1, { z: w[2], y: w[1], wide: r.doors['th-18'].wide, high: r.doors['th-18'].high }, [0x8cf0dc, 0x58b8c4, 0x4c84b4, 0x5c5c94], 0.62);
  m.box(w[0] + 3, 0, w[2], 5, 2, 5, stone, 'bw');
  m.at(w[0] + 5.5, 0, w[2], Math.PI / 2, () => c.stair(m, 0, 0, 2.4, 3, 2, 2.4, stone));
  // Set in it, small stones and wet, each with the colour of whichever stream ran over it last: the nearer the water, the more.
  const rnd = c.chance(m, 7, 7, 3),
    pave = (x0: number, x1: number, z0: number, z1: number, y: number, by: (x: number, z: number) => [number, number]) => {
      const rows = Math.round((z1 - z0) / 0.62);
      for (let j = 0; j < rows; j++)
        for (let x = x0 - rnd() * 0.7; x < x1; ) {
          const long = 0.62 + rnd() * 0.5,
            [a, b] = [Math.max(x0, x) + 0.03, Math.min(x1, x + long) - 0.03],
            [p, q] = [c.mix(z0, z1, j / rows) + 0.03, c.mix(z0, z1, (j + 1) / rows) - 0.03];
          x += long;
          if (b - a < 0.15) continue;
          const [t, much] = by((a + b) / 2, (p + q) / 2),
            h = y + 0.025 + rnd() * 0.03,
            wet = rnd() < 0.3;
          m.quad([a, h, q], [b, h + 0.01, q], [b, h, p], [a, h + 0.012, p], { tex: 'roving', tint: c.shade(blend(blend(0xa88c98, 0xf0c8a8, warm((a + b) / 2)), t, much), wet ? 1.12 : 0.8 + rnd() * 0.24), solid: false, cell: 99, glow: (wet ? 0.5 : 0.26) + warm(a) * 0.16 }, [[a / 2, q / 2], [b / 2, q / 2], [b / 2, p / 2], [a / 2, p / 2]]);
        }
    },
    // Along the wall the yellow has run down on to it; along the stream, whichever comes by that side.
    side = (s: number) => (x: number, z: number): [number, number] => {
      const from = Math.abs(z) - 3.4,
        near = Math.max(0, 1 - from / 1.7),
        far = Math.max(0, (from - 1.9) / 1.6) * (0.5 + 0.5 * Math.sin(x * 0.9 + s)),
        run = Math.sin(x * 0.37 + s * 2) + Math.sin(x * 0.9 + s) * 0.5;
      return near > far ? [run > 0.7 ? BLUE : s < 0 ? YELLOW : RED, near * 0.62 * (0.6 + 0.4 * Math.sin(x * 1.7 + z * 2))] : [YELLOW, far * 0.5];
    };
  for (const s of [-1, 1]) pave(-16.9, 22.9, s < 0 ? -7.1 : 3.5, s < 0 ? -3.5 : 7.1, 0.7, side(s));
  // In front of the steps, where the three run out over the floor and get lost.
  pave(-17.2, -16.9, -3.2, 3.2, 0, () => [BLUE, 0.3]);
  // A walk on either side, worn round, and between them what still comes down.
  for (const s of [-1, 1]) {
    m.box(3, 0, s * 5.35, 40, 0.7, 4.1, { ...stone, tint: 0xf0ccb8 }, 'b');
    c.tube(m, [[X0 + 6.4, 0.6, s * 3.3], [3, 0.62, s * 3.32], [X1, 0.6, s * 3.3]], 0.2, { tex: 'roving', tint: 0xf4d8b8, solid: false, cell: 99, glow: 0.3 }, { n: 6 });
    // The roll along the lip bulges out over the stream, and holds.
    m.clip((X0 + 6.4 + X1) / 2, 0.42, s * 3.2, X1 - X0 - 6.4, 0.34, 0.22, 'cloth');
  }
  r.water(3, 0.4, 0, 40, 6.6, 0.4, 0x8c4c6c, { shallow: true, flow: [-0.4, 0], mirror: 0xd08c94 });
  // Three colours on it, side by side, that will not mix; each finds its own way along.
  for (const [n, z, wide, tint] of [[0, -1.7, 1.1, YELLOW], [1, 0.1, 0.9, BLUE], [2, 1.8, 1, RED]] as const) stream(m, n, z, wide, tint);
  feeders(m);
  r.mark('spawn.dy-14', 17.7, 0.04, e.at[2], -Math.PI / 2);
  for (const [x, z] of [[-6, 0], [8, 0]]) k.light(m, r, x, 9.8, z, { drop: 2.2, size: 1.5, power: 3.4, reach: 14 });
  m.lamp(-19.6, 4.6, 0, 0x64e0d0, 17, 5);
  r.halo(-22.6, 3.8, w[2], 0x60e4d0, 11, 0.55, 0.1);
  // The door fits inside the old iron flange. Wax has run down over
  // the rivets and cooled in folds, paler on the last run.
  const radius = Math.hypot(e.wide / 2, e.high / 2) + 0.39,
    iron: Coat = { tex: 'iron', tint: 0x653743, glow: 0.13, solid: false, cell: 99 },
    arc = (a: number, r: number, x: number): P => [x, e.high / 2 + Math.cos(a) * r, e.at[2] + r * Math.sin(a)],
    sweep = Math.acos(-e.high / (2 * radius));
  for (const [r0, size, tint] of [[radius, 0.32, 0x663844], [radius + 0.39, 0.12, 0xad6c48], [radius - 0.25, 0.077, 0xffbb62]]) {
    const angle = Math.acos(-e.high / (2 * r0));
    c.tube(m, Array.from({ length: 39 }, (_, i) => arc(angle * (i / 19 - 1), r0, X1 - 0.32)), size, { ...iron, tint }, { n: 9 });
  }
  for (let i = -7; i <= 7; i++) {
    const a = sweep * i / 8;
    m.bar(arc(a, radius, X1 - 0.56), arc(a, radius, X1 - 0.72), 0.105, { ...iron, tint: 0xd19a78 }, 6);
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const z = s * (e.wide / 2 + 0.25 + 0.16 * i), h = 1.46 + 0.68 * Math.cos(4.2 * i + s);
      c.tube(m, [[23.09, h + 0.96, z], [22.97, h + 0.6, z], [22.79, h, z - 0.11], [22.72, 0.54, z], [22.69, 0.11, z + s * 0.16]], t => 0.09 + t * 0.16, { ...iron, tex: 'plain', glow: 0.31, tint: i % 2 ? 0xf5ae65 : 0xc96b43 }, { n: 8 });
    }
  }
  // Wax, which has come under the door and made itself comfortable. It is still warm, and that is the light in here.
  const wax = (x: number, z: number, y: number, R: number, h: number) => {
    // The old collision profile, beneath a rounded skin that has slumped
    // downstream. At each mouth of the mould a different amount ran out.
    const layers = [[0, R * 1.25], [h * 0.06, R * 1.02], [h * 0.3, R * 0.84], [h * 0.62, R * 0.62], [h * 0.86, R * 0.36], [h, R * 0.08]] as const;
    c.turned(m, x, y, z, layers.map(([a, b]) => [a, b]), 10, { tex: 'plain', tint: 0xd87a48, solid: 'cloth', cell: 99, glow: 0.32 }, { caps: false });
    const point = (i: number, j: number): P => {
      const a = Math.PI * i / 10, [up, r] = layers[j], w = Math.sin(a * 3 + z) + Math.cos(5 * a + x + j * 0.6),
        size = r * (1.1 + 0.06 * w) + 0.022;
      return [x + size * Math.cos(a), y + up * (1 + 0.04 * w), z + size * Math.sin(a)];
    };
    for (let i = 0; i < 20; i++) for (let j = 1; j < layers.length; j++)
      m.quad(point(i, j - 1), point(i, j), point(i + 1, j), point(i + 1, j - 1), { tex: 'plain', tint: blend(0xac5030, 0xffcf86, j / 5), double: true, solid: false, cell: 99, glow: 0.32 });
    m.poly(Array.from({ length: 20 }, (_, i) => point(i, 5)), { tex: 'plain', tint: 0xffd48c, double: true, solid: false, cell: 99, glow: 0.56 });
  };
  for (const [x, z, y, R, h] of [[22.3, -3.4, 0.7, 1.3, 1.9], [21.2, -5, 0.7, 0.8, 0.9], [22.2, 4.4, 0.7, 1.4, 2.6], [20.4, 5.6, 0.7, 0.6, 0.6], [22.9, -1.7, 0, 0.7, 2.6], [22.9, 2.3, 0, 0.6, 2.2], [19.4, -5.8, 0.7, 0.45, 0.4], [19, 4.2, 0.7, 0.5, 0.35]] as const) wax(x, z, y, R, h);
  // A tongue of it, down off either walk into the stream.
  for (const s of [-1, 1]) {
    const e = s < 0 ? 19.6 : 18.6;
    c.tube(m, c.spline([[22.8, 0.78, s * 4], [e + 1.4, 0.76, s * 3.8], [e, 0.72, s * 3.4], [e - 0.4, 0.42, s * 2.9]], 8), (t) => 0.5 * (1 - t * 0.6), { tex: 'plain', tint: 0xffb450, glow: 0.75, solid: 'cloth', cell: 99 }, { n: 7 });
  }
  m.lamp(20, 3.6, 0, 0xffa048, 18, 3.1);
  r.halo(22.6, 2.2, 0, 0xffa448, 10, 0.38, 0.1);
  r.mark('tangle', 6, 0.7, 5);
  r.mark('mordant', -8, 0.7, -5);
  r.mark('page', 14, 0.7, 5);
}
