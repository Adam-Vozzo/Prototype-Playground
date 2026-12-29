/** The Cards, in the middle: the round Index, the copyists' dormitory in the cliff, and the room that isn't in the Index. */
import type { Shapes } from '../../types';
import { around, beam, at, board, c, chance, climb, deco, drum, iron, k, LAMP, leaf, looseCard, stockFloor, mix, oak, pages, panel, paper, porch, proof, ringDeck, ringStair, rock, shade, shell, side, tau, tube, WHITE, type Coat, type Gap, type Mason, type P } from './hall';
import { runner } from './cliffs';
import { cards } from './pattern';

const PI = Math.PI,
  deg = PI / 180;

/* ---------- The Index ---------- */

export const R = 22;
export const FEED = { yaw: 2.04, rise: 20.7, run: 14.55, y: 15.6 };
/** Inner edge of both galleries, and their heights. */
export const RING = { r0: 18.4, one: 22, two: 32 };
/** The great drawers that go in and out, from the floor to the first gallery: angle and top. Eight, to the card on the reader's desk. */
export const DRAWERS = Array.from({ length: 8 }, (_, i) => ({ a: (196 + i * 9.4) * deg, y: 2.4 + i * 2.5 }));
export const DRAWER = { w: 3, h: 0.9, long: 3.3 };

/** The drawers of the round wall as they are painted: twelve across every one of its 24 panels, and as wide as that makes them high. */
const CELL = { n: 12, w: (2 * R * Math.sin(PI / 24)) / 12, h: (2 * R * Math.sin(PI / 24)) / 18, deep: 0.36, edge: 0.022 };
/** Where the river of light runs: the middle of it and half its width, as angles, at a height. A thread at the floor, wide under the roof. */
export const river = (y: number) => ({ mid: (284 - 62 * (y / 39) ** 0.8 + 5 * Math.sin(y * 0.33)) * deg, half: (2 + 10.5 * (y / 39)) * deg });

/**
 * The drawers of what has already happened are out, and light comes through from behind where they were. Every one is a hole with four sides
 * and a back, too small for anybody. Builds the panels of the round wall that have any, and says which pieces of it those are.
 */
function missing(m: Mason, face: Coat, gaps: Gap[]): Gap[] {
  const done: Gap[] = [],
    each = tau / 24,
    { n, w, h, deep, edge } = CELL,
    dice = (i: number, j: number) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5; return s - Math.floor(s); },
    back = { tex: 'plain', solid: false, cell: 99 } as const;
  for (let p = 0; p < 24; p++) {
    const a0 = p * each, mid = a0 + each / 2,
      shut = (y0: number, y1: number) => gaps.some((q) => [-tau, 0, tau].some((s) => a0 < q.a1 + s && a0 + each > q.a0 + s) && y1 > q.y0 - 0.6 && y0 < q.y1 + 0.6);
    const rows: { j: number; open: number[] }[] = [];
    for (let j = 9; j < 121; j++) {
      const y = j * h;
      // Not behind the boards of a gallery, nor in the way of a great drawer.
      if (shut(y, y + h) || [RING.one, RING.two].some((q) => y + h > q - 0.62 && y < q + 0.24)) continue;
      const open = Array.from({ length: n }, (_, i) => i).filter((i) => {
        const x = (i + 0.5 - n / 2) * w, a = mid + Math.atan2(x, R), { mid: c0, half } = river(y + h / 2), k = Math.abs(a - c0) / half, d = dice(p * n + i, j);
        if (DRAWERS.some((q) => Math.abs(a - q.a) * R < DRAWER.w / 2 + 0.7 && Math.abs(y + h / 2 - q.y + DRAWER.h / 2) < 0.95)) return false;
        return k < 0.72 + 0.75 * d * d && d > 0.1;
      });
      if (open.length) rows.push({ j, open });
    }
    if (!rows.length) continue;
    // In pieces, so that whatever is not touched stays one face.
    const runs: (typeof rows)[] = [];
    for (const q of rows) {
      const last = runs[runs.length - 1];
      if (last && q.j - last[last.length - 1].j < 4 && !shut(last[0].j * h, (q.j + 1) * h)) last.push(q);
      else runs.push([q]);
    }
    const [x, , z] = at(mid, R * Math.cos(each / 2)), wide = (n * w) / 2;
    for (const run of runs) {
      const [lo, hi] = [run[0].j, run[run.length - 1].j + 1];
      done.push({ a0, a1: a0 + each, y0: lo * h, y1: hi * h });
      m.at(x, 0, z, mid + PI, () => {
        const wall = (u0: number, u1: number, y0: number, y1: number) => m.quad([u0, y0, 0], [u1, y0, 0], [u1, y1, 0], [u0, y1, 0], { ...face, solid: false, foot: 0 });
        m.clip(0, lo * h, -0.15, wide * 2, (hi - lo) * h, 0.3, 'wood');
        let up = lo * h;
        for (const { j, open } of run) {
          const [y0, y1] = [j * h + edge, (j + 1) * h - edge];
          wall(-wide, wide, up, y0);
          up = y1;
          let u = -wide;
          for (const q of open.map((i) => n - 1 - i).sort((a, b) => a - b)) {
            const u0 = -wide + q * w + edge, u1 = u0 + w - 2 * edge;
            wall(u, u0, y0, y1);
            u = u1;
            const d = dice(p * n + n - 1 - q, j + 200), c0 = river((y0 + y1) / 2), k = Math.abs(mid + Math.atan2(-(u0 + u1) / 2, R) - c0.mid) / c0.half,
              // Warm, never the white of the great card. Paler at its edge, where it was opened last.
              dark = d < 0.1,
              light = dark ? 0x4a2c1a : k > 0.72 ? 0xffc678 : d > 0.55 ? 0xffb862 : 0xf0a24c,
              lit = dark ? 0.35 : 1,
              rim = dark ? 0x2c1a10 : 0x6e4022;
            m.quad([u0, y0, -deep], [u1, y0, -deep], [u1, y1, -deep], [u0, y1, -deep], { ...back, tint: light, glow: lit });
            // Below the first gallery each lit opening sends a lozenge across
            // the boards. Leave the high ones to fall on the stair and desks.
            if (!dark && y0 > 3.6 && y1 < 10.8) {
              // Keep the light parallel across adjoining facets of the drum.
              const a = mid + PI, c = Math.cos(a), s = Math.sin(a);
              const cast = (u: number, y: number): P => [u + y * (1.18 * c - 0.39 * s), 0.017, y * (1.18 * s + 0.39 * c)];
              m.quad(cast(u0, y1), cast(u1, y1), cast(u1, y0), cast(u0, y0),
                { ...back, tint: 0xffdfa9, glow: 1.1 - 0.035 * y0 });
            }
            const side = (a: P, b: P, c: P, e: P) => m.quad(a, b, c, e, back, undefined, { tint: [rim, light, light, rim], glow: [0.24, lit * 0.8, lit * 0.8, 0.24] });
            side([u0, y0, 0], [u0, y0, -deep], [u0, y1, -deep], [u0, y1, 0]);
            side([u1, y1, 0], [u1, y1, -deep], [u1, y0, -deep], [u1, y0, 0]);
            side([u1, y0, 0], [u1, y0, -deep], [u0, y0, -deep], [u0, y0, 0]);
            side([u0, y1, 0], [u0, y1, -deep], [u1, y1, -deep], [u1, y1, 0]);
            // Now and then one card was left behind in it, standing against the light.
            if (!dark && d > 0.9) m.box(mix(u0, u1, d * 4 - 3.5), y0, -deep * 0.55, 0.17, (y1 - y0) * 0.8, 0.012, { ...back, tint: 0x8a5a36, glow: 0.35 }, 'btew');
          }
          wall(u, wide, y0, y1);
        }
        wall(-wide, wide, up, hi * h);
        // Some at the edge are only half out. Never where one could walk into them.
        for (const { j, open } of run) for (const i of [Math.min(...open) - 1, Math.max(...open) + 1]) {
          const y = j * h, q = n - 1 - i, d = dice(p * n + i, j + 77), long = 0.16 + d * 0.9;
          if (i < 1 || i > n - 2 || d > 0.3 || y < 3.4 || [RING.one, RING.two].some((g) => y > g - 1 && y < g + 2.6)) continue;
          m.box(-wide + (q + 0.5) * w, y + edge, long / 2, w - 2 * edge, h - 2 * edge, long, { ...oak, tint: 0xffd9a8, glow: 0.24, solid: false, cell: 99 }, 'nt');
          m.quad(...([[0, long], [1, long], [1, 0], [0, 0]].map(([u, z]) => [-wide + q * w + mix(edge, w - edge, u), y + h * 0.78, z]) as [P, P, P, P]), { ...pages, solid: false, cell: 99, glow: 0.2 });
          m.box(-wide + (q + 0.5) * w, y + h * 0.42, long + 0.012, 0.2, 0.1, 0.02, { ...back, tint: 0xffe6bf, glow: 0.4 }, 'n');
        }
      });
    }
  }
  return done;
}

/**
 * What the round wall stands on: a case of ledger drawers under every panel, as deep as an arm, on a foot set back from it, with a counter over them.
 * A brass strip to kick runs along the foot and round the blocks that the posts come down on. Cut where a door is.
 */
const CASE = { deep: 0.34, foot: 0.17, high: 1.24 };
function cases(m: Mason, gaps: Gap[]) {
  const holes = gaps.filter((q) => q.y0 < 0.1).flatMap((q) => [-tau, 0, tau].map((s) => ({ x0: q.a0 + s, x1: q.a1 + s, y0: 0, y1: 9 }))),
    { deep, foot, high } = CASE,
    wood: Coat = { ...oak, tint: 0xc08c5c, glow: 0.13, foot: 0, cell: 4 },
    dark: Coat = { ...oak, tint: 0x4a3222, glow: 0.05, foot: 0, cell: 4 },
    front: Coat = deco({ ...oak, tint: 0xe6b480, glow: 0.17, cell: 99 }),
    brass: Coat = { tex: 'brass', tint: 0xffc582, glow: 0.3, solid: false, cell: 99 },
    kick = (i: number): Coat => ({ ...brass, tint: [0xc99a62, 0xb58653, 0xd7a86e][i % 3], glow: 0.16 });
  for (let i = 0; i < 24; i++)
    around((i * tau) / 24, ((i + 1) * tau) / 24, 0, 1, holes, (a, z) => {
      const [p, q] = [at(a, R), at(z, R)], long = Math.hypot(p[0] - q[0], p[2] - q[2]);
      if (long < 0.7) return;
      m.at((p[0] + q[0]) / 2, 0, (p[2] + q[2]) / 2, (i + 0.5) * (tau / 24) + PI, () => {
        m.box(0, 0, (deep - 0.09) / 2, long, foot, deep - 0.09, dark, 'nbt');
        m.box(0, 0.035, deep - 0.09, long, 0.095, 0.014, kick(i), 'nbew');
        m.box(0, foot, deep / 2, long, high - foot, deep, wood, 'nt');
        m.box(0, high, (deep + 0.07) / 2, long, 0.075, deep + 0.07, { ...wood, tint: 0xffd29a, glow: 0.2 }, 'n');
        // Two rows, the lower for what is heavy.
        const n = Math.max(1, Math.round(long / 1.15)), w = (long - 0.36) / n;
        for (let c = 0; c < n; c++) for (const [y, h] of [[foot + 0.05, 0.55], [foot + 0.65, 0.37]]) {
          const x = -long / 2 + 0.18 + (c + 0.5) * w, out = (i * 5 + c * 3) % 17 === 4 && h < 0.5 ? 0.11 : 0.035;
          m.box(x, y, deep + out / 2, w - 0.06, h, out, front, 'n');
          m.box(x, y + h * 0.5, deep + out + 0.02, 0.24, 0.05, 0.04, brass, 'n');
          m.box(x, y + h * 0.5 + 0.09, deep + out + 0.004, 0.3, 0.1, 0.008, deco({ tex: 'plain', tint: 0xe8cfa6, glow: 0.2, cell: 99 }), 'nbtew');
        }
      });
    });
  for (let i = 0; i < 24; i++) {
    const a = (i * tau) / 24;
    if (holes.some((q) => a > q.x0 - 0.02 && a < q.x1 + 0.02)) continue;
    const [x, , z] = at(a, R);
    m.at(x, 0, z, a + PI, () => {
      const [w, d] = [0.74, deep + 0.2];
      m.box(0, 0, d / 2, w, high + 0.15, d, { ...wood, tint: 0xa8764a }, 'nb');
      m.box(0, high + 0.15, d / 2, w - 0.1, 0.07, d - 0.05, deco(wood), 'nb');
      m.box(0, 0.035, d / 2, w + 0.03, 0.095, d + 0.03, kick(i + 1), 'nb');
    });
  }
}

/**
 * What comes out of the lowest holes lies on the gallery under them: the same boards, lit in strips as wide as a drawer, out to the rail, and on
 * its inner edge. `from`, `to`: the gallery's own ends. */
function lain(m: Mason, y: number, from: number, to: number) {
  const { mid, half } = river(y + 1.2), step = CELL.w / R, n = Math.ceil((half * 1.15) / step), far = [R - 0.04, R - 1.1, R - 2.2, RING.r0 + 0.12],
    bay = (to - from) / Math.round((to - from) / 0.26),
    // The rail goes straight from post to post.
    bar = (a: number) => ((RING.r0 + 0.1) * Math.cos(bay / 2)) / Math.cos(((a - from + tau) % bay) - bay / 2);
  for (let i = -n; i < n; i++) {
    const s = Math.sin((i + y) * 91.7) * 4375.5, d = s - Math.floor(s), k = Math.abs(i + 0.5) / n,
      a = mid + i * step + 0.003, z = a + step - 0.006, soft = (q: number) => 0.42 * Math.max(0, 1 - (q / n) ** 2);
    if (z > to - tau && a < from) continue;
    m.quad(at(a - 0.003, bar(a) + 0.064, y + 1.014), at(z + 0.003, bar(z) + 0.064, y + 1.014), at(z + 0.003, bar(z), y + 1.066), at(a - 0.003, bar(a), y + 1.066), deco({ ...oak, tint: 0xffd6a0 }), undefined, { glow: [i, i + 1, i + 1, i].map(soft) });
    if (d < 0.14 + k * k * 0.5) continue;
    const power = (0.5 + 0.35 * d) * (1 - 0.5 * k);
    for (let j = 0; j < 3; j++) {
      const [near, off] = [far[j], far[j + 1]], [g0, g1] = [j, j + 1].map((q) => power * (1 - q / 3) ** 1.4),
        tone = [g1, g0, g0, g1].map((g) => (g > 0 ? 0xffdcae : 0xdcc8ac));
      m.quad(at(a, off, y + 0.014), at(a, near, y + 0.014), at(z, near, y + 0.014), at(z, off, y + 0.014), { ...stockFloor, solid: false, cell: 99 }, undefined, { tint: tone, glow: [g1, g0, g0, g1] });
    }
  }
}

/** The winding floor under the Yard. The two ends of the train below disappear
 * into the mouths of these reels. Above the well, eight sectors of the Index card. */
function windingFloor(m: Mason) {
  const floor = 39.36, eaves = 43.6, peak = 46.6, step = tau / 24;
  const timber: Coat = { ...oak, tint: 0xbd9172, glow: 0.32 };
  const dark: Coat = { ...panel, tint: 0x59878a, glow: 0.29 };
  const gilt: Coat = { tex: 'brass', tint: 0xffc680, glow: 0.55, cell: 99, solid: false };
  const light: Coat = { tex: 'plain', tint: 0xffe7ad, glow: 1.15, solid: false, cell: 99 };
  const loop = (r: number, y: number, width: number, coat: Coat) =>
    tube(m, Array.from({ length: 25 }, (_, i) => at(i * step, r, y)), width, coat, { n: 6 });

  drum(m, R, floor, eaves, () => dark, []);
  for (let i = 0; i < 24; i++) {
    const a = i * step, b = a + step, mid = a + step / 2;
    // The lip has an inside face too, visible as one pulls up.
    m.quad(at(b, 11.5, 39.04), at(a, 11.5, 39.04), at(a, 11.5, floor), at(b, 11.5, floor), timber);
    m.quad(at(b, R, eaves), at(a, R, eaves), at(a, 10, peak), at(b, 10, peak), { ...oak, glow: 0.26 });
    const [x, , z] = at(a, R - 0.27);
    m.at(x, floor, z, a, () => {
      m.box(0, 0, 0, 0.56, eaves - floor, 0.56, timber, 'tb');
      for (const h of [0, 3.69]) m.box(0, h, 0, 0.73, 0.42, 0.73, timber);
      m.box(0, 3.58, 0, 0.65, 0.12, 0.65, gilt);
      beam(m, [0, 2.22, -0.22], [0, 4.66, -3.4], 0.34, 0.36, timber);
    });
    beam(m, at(a, R, eaves - 0.18), at(a, 10, peak - 0.18), 0.45, 0.48, timber);
    // High, amber transoms in the panelled bays. Two banks of drawers between.
    const [u, , v] = at(mid, R * Math.cos(step / 2));
    m.at(u, floor, v, mid + PI, () => {
      if (i % 3 === 1) {
        m.box(0, 0.86, 0.035, 4.72, 2.53, 0.07, { ...light, glow: 0.92 }, 'n');
        for (const x of [-2.4, -1.2, 0, 1.2, 2.4]) m.box(x, 0.78, 0.1, 0.12, 2.72, 0.19, timber, 'nbt');
        for (const y of [0.68, 3.39]) m.box(0, y, 0.16, 5, 0.16, 0.33, timber, 'n');
        for (const y of [1.23, 3]) m.box(0, y, 0.1, 4.8, 0.07, 0.09, gilt, 'n');
        // The reels throw the two windows behind them into shadow.
        if (i !== 7 && i !== 19) for (const x of [-2.4, -1.2, 0, 1.2]) {
          const pane = (dx: number, z: number): P => [x + dx - z * 0.4, 0.016, z];
          m.quad(pane(0.06, 6.6), pane(1.14, 6.6), pane(1.14, 1.6), pane(0.06, 1.6),
            { ...oak, solid: false, tint: WHITE }, undefined, { glow: [0.21, 0.21, 1.07, 1.07] });
        }
      } else {
        m.box(0, 0.23, 0.09, 4.9, 2.96, 0.18, { tex: 'drawers', solid: 'wood', tint: 0xcb9880, glow: 0.4, uv: 1.64 }, 'n');
        for (const y of [0, 3.19]) m.box(0, y, 0.18, 5, 0.23, 0.36, timber, 'n');
      }
    });

    // An annular strip of green felt, with a brass inlay along each edge.
    for (const [inner, outer, tint] of [[11.5, 11.68, 0xffc578], [11.68, 12.75, 0x217f77], [12.75, 12.81, 0xffc578]]) {
      const p = (a: number, r: number) => at(a, r, floor + 0.012);
      m.quad(p(a, outer), p(b, outer), p(b, inner), p(a, inner), { ...light, tex: tint === 0x217f77 ? 'felt' : 'brass', tint, glow: 0.52 });
    }
  }
  loop(21.7, eaves - 0.3, 0.31, timber);
  loop(10, peak - 0.21, 0.35, timber);
  loop(10, peak - 0.55, 0.08, gilt);
  loop(11.5, floor - 0.045, 0.066, gilt);

  // The lantern. One row of the card on each spoke, read from the hub.
  m.poly(Array.from({ length: 24 }, (_, i) => at(-i * step, 10.02, peak)), { ...dark, solid: 'glass' });
  for (let i = 0; i < 8; i++) {
    const a = i * tau / 8;
    beam(m, at(a, 1.76, peak - 0.1), at(a, 10, peak - 0.1), 0.23, 0.24, gilt);
    for (let j = 0; j < 8; j++) {
      const [x, , z] = at(a + tau / 16, 2.8 + j * 0.86);
      const on = cards.index.rows[i][j] === 'x';
      const disc = (r: number, h: number) => Array.from({ length: 10 }, (_, k): P =>
        [x - Math.sin(k * tau / 10) * r, peak - h, z + Math.cos(k * tau / 10) * r]);
      m.poly(disc(0.38, 0.014), gilt);
      m.poly(disc(0.31, 0.026), on ? light : deco(iron));
    }
  }
  m.lathe(0, peak, 0, [[-1.25, 0.3], [-0.88, 1.6], [-0.25, 1.86], [0, 2.04]], 24, { ...light, tint: WHITE });
  for (const [r, h] of [[0.36, 1.23], [1.6, 0.88], [1.86, 0.25]]) loop(r, peak - h, 0.1, gilt);

  m.at(0, floor, 0, FEED.yaw, () => {
    for (const s of [-1, 1]) {
      const z = s * 14.7;
      m.box(0, 0, z, 7.2, 0.25, 3.9, timber, 'b');
      for (const x of [-3.25, 3.25]) {
        m.box(x, 0.25, z, 0.44, 1.85, 2.6, timber, 'b');
        m.bar([x - 0.27, 1.67, z], [x + 0.27, 1.67, z], 0.55, gilt, 12);
      }
      m.bar([-3.68, 1.67, z], [3.68, 1.67, z], 0.25, iron, 10);
      m.bar([-2.94, 1.67, z], [2.94, 1.67, z], 1.36, { ...paper, tint: 0xffdd9b, glow: 0.58 }, 24);
      for (const x of [-2.87, 2.87]) m.bar([x - 0.1, 1.67, z], [x + 0.1, 1.67, z], 1.43, gilt, 24);
      m.box(0, 0.25, z - s * 1.34, 5.58, 1.42, 0.06, { ...paper, tint: 0xffdd9b, glow: 0.58 }, 'bt');
    }
  });
}

/** The two ends of the chute in the corner. Above, file the next card
 * and ring for a copyist. Below, the only drawer with one name on it. */
function filing(m: Mason, upper: boolean) {
  const oakBlue: Coat = { ...oak, tint: 0x817a89, glow: 0.24, cell: 1 };
  const brass = deco({ tex: 'brass', tint: 0xf8c180, glow: 0.46, cell: 99 });
  const back: Coat = { tex: 'drawers', uv: 2.7, tint: 0xe3d4c9, solid: 'wood', glow: 0.27, cell: 2 };
  m.box(0, 0, -0.76, 4.52, 4.38, 0.9, back, 'nbt');
  for (const s of [-1, 1]) {
    m.box(s * 2.19, 0, -0.56, 0.22, 4.39, 0.84, oakBlue, 'nbt');
    for (const h of [0.18, 3.97]) m.box(s * 2.19, h, -0.54, 0.27, 0.15, 0.89, brass, 'n');
  }
  if (upper) {
    for (const h of [0.8, 3.96]) m.box(0, h, -0.21, 3.33, 0.09, 0.39, brass, 'n');
    proof(m, cards.index.rows, 0.36, 1, 1.57, -0.99, 0.053);
    // The birds stand out against the baize behind the service bell.
    m.box(0, 0.8, -0.08, 3.84, 0.21, 0.16, deco({ tex: 'felt', tint: 0x1a4f56 }), 'nb');
  } else {
    m.box(0, 1.03, -0.21, 4.06, 1.94, 0.21, deco({ tex: 'plain', tint: 0x17152a }));
    m.box(0, 1.06, 0.1, 3.94, 1.62, 0.84, oakBlue, 'n', { ...oakBlue, tint: 0x302939 });
    m.box(0, 1.69, 0.55, 1.64, 0.42, 0.08, brass, 'n');
    m.quad([-0.59, 1.81, 0.60], [0.59, 1.81, 0.60], [0.59, 1.99, 0.60], [-0.59, 1.99, 0.60],
      deco({ tex: 'register', glow: 0.42, tint: WHITE }), [[0.03, 0.56], [0.47, 0.56], [0.47, 0.625], [0.03, 0.625]]);
    for (const x of [-1.52, 1.52]) {
      m.bar([x * 0.46, 1.9, 0.585], [x * 0.46, 1.9, 0.61], 0.043, deco(iron), 6);
      m.bar([x, 1.9, 0.5], [x, 1.9, 0.83], 0.096, brass, 10);
      m.bar([x, 1.71, 0.83], [x, 2.09, 0.83], 0.074, brass, 10);
    }
  }
  m.box(0, 0, -0.02, 4.06, 0.68, 0.68, back, 'nb');
  m.box(0, 0.68, -0.01, 4.26, 0.12, 0.98, oakBlue, 'n', { ...stockFloor, glow: 0.41 });
  m.box(0, 0.7, 0.488, 4.26, 0.044, 0.03, brass, 'n');
}

const index: Shapes['index'] = (m, r) => {
  r.floor({ ...stockFloor, cell: 2.5, tint: 0xb1a8a1, glow: 0.16 });
  r.mist(0, -1, 0, 54, 49, 54, 0xbfc7dc, 0.0032);
  // The short angled passage opens onto the whole reader.
  r.mark('spawn.ca-2', 19.7, 22.03, 20.8, -2.34);
  r.mark('spawn.ca-16', -19.1, 32.03, -2.3, 1.77);
  const plain = { piers: false, sill: stockFloor, coat: { ...panel, glow: 0.16, cell: 6 } };
  for (const s of 'nsew') side(m, r, s as 'n', s === 's' ? { ...plain, wins: [{ at: 0, y: 24, w: 4.4, h: 6.4 }, { at: 0, y: 34, w: 4.4, h: 4.2 }] } : plain);
  // The corner with two doors in it, one over the other.
  const nook: Gap[] = [];
  for (const [y, high] of [[0, 4.4], [RING.one, 4.4]]) {
    const [p, q, e] = [13.2, 17.6, 23.4];
    nook.push({ a0: Math.atan2(p, q), a1: Math.atan2(q, p), y0: y, y1: y + high });
    if (y) for (const f of [[[p, q], [p, e], [q, e], [q, p]], [[q, p], [q, e], [e, e], [e, p]]]) m.quad(...(f.map(([x, z]) => [x, y + 0.004, z]) as [P, P, P, P]), { ...stockFloor, cell: 1.2, tint: 0xbfb5ac, glow: 0.18 });
    for (const f of [[[p, q], [q, p], [q, e], [p, e]], [[q, p], [e, p], [e, e], [q, e]]]) m.quad(...(f.map(([x, z]) => [x, y + high, z]) as [P, P, P, P]), { ...oak, foot: 0 });
    m.quad([p, y, e], [p, y, q], [p, y + high, q], [p, y + high, e], panel);
    m.quad([q, y, p], [e, y, p], [e, y + high, p], [q, y + high, p], panel);
    runner(m, [[20.2, y + 0.026, 20.25], [18.3, y + 0.026, 18.4], [16.4, y + 0.026, 16.32], [13.7, y + 0.026, 13.66]], 1.48,
      { tex: 'felt', tint: 0x167d77, glow: 0.34 }, { tex: 'felt', tint: 0xe9c89e, glow: 0.42 });
    looseCard(m, 15.7, y + 0.002, 19.85, 0.24, 2.66, 1.49);
    m.at(20.58, y, 14.42, 0, () => filing(m, y > 0));
    k.stack(m, 14.14, y, 21.4, 1.55, 1.65, 2.1, { n: 4, lean: 0.16, tint: 0xffddb3 });
    c.lamp(m, r, 19.3, y + 4.4, 16.2, { kind: 'hang', drop: 1.05, color: WHITE, reach: 10, power: y ? 4.4 : 4.6 });
  }
  r.mark('call', 19.54, 22.8, 14.51);
  r.mark('alto', 20.33, 22.81, 14.58, -0.26);
  r.mark('bass', 21.03, 22.81, 14.58, -0.57);
  for (const x of [19.16, 20.33, 21.03]) r.mark('perch', x, 22.81, 14.58);
  // Out over the Harness, south: one window over the other.
  for (const [y, high] of [[23.6, 7.3], [33.6, 5]]) nook.push(porch(m, r, { face: 's', at: [0, y, 24] }, R, { half: 2.7, high, sill: stockFloor }));
  const lining = { ...panel, tint: 0x949eb6, glow: 0.28, cell: 1.6 };
  const up = porch(m, r, 'ca-4', R, { y: RING.two, high: 5.4, floor: false }),
    gaps = [...nook, porch(m, r, 'ca-3', R, { sill: stockFloor, coat: lining }), up, porch(m, r, 'ca-5', R, { half: 1.8, coat: lining }), porch(m, r, 'ca-16', R, { half: 1.7, sill: stockFloor, coat: lining })];
  climb(m, [-10.7, RING.two, 19.3], [-10.7, RING.two + 2, 22.2], 3.7);
  m.box(-10.7, RING.two, 22.8, 3.7, 2, 1.2, pages, '', paper);
  // Millions of drawers. The tile is exactly a panel wide.
  const face: Coat = { tex: 'drawers', tint: 0xe8d4b8, uv: (2 * R * Math.sin(PI / 24)) / 3, solid: 'wood', foot: 0, cell: 3 };
  const coat = { ...face, tint: 0xd5d8e9, glow: 0.17 }, out = missing(m, coat, gaps);
  drum(m, R, 0, 39.4, () => coat, [...gaps, ...out]);
  for (let i = 0; i < 24; i++) {
    const a = (i * tau) / 24;
    if (gaps.some((q) => [-tau, 0, tau].some((s) => a > q.a0 + s - 0.02 && a < q.a1 + s + 0.02))) continue;
    const [x, , z] = at(a, R - 0.12);
    m.at(x, 0, z, a + PI, () => {
      m.box(0, 0, 0, 0.5, 39.4, 0.34, deco({ ...oak, tint: 0x665765 }), 'nbt');
      // The collars are just below the two gallery joists. No fitting
      // projects into the bank where the eight drawers slide past.
      for (const y of [20.64, 30.64]) {
        m.box(0, y, 0.09, 0.79, 0.62, 0.52, deco({ ...oak, tint: 0xc99b74 }), 'nt');
        m.box(0, y + 0.07, 0.1, 0.81, 0.11, 0.56, deco({ tex: 'brass', tint: 0xffc787, glow: 0.48 }), 'n');
      }
    });
  }
  cases(m, gaps);
  // Mark the levels with binding boards and brass, leaving the drawers dark
  // between them. The winding floor opens over the machine.
  for (const y of [21.4, 31.4, 39.1]) {
    tube(m, Array.from({ length: 25 }, (_, i) => at((i * tau) / 24, R - 0.3, y)), 0.21, deco({ ...oak, tint: 0xffcb84, glow: 0.25 }), { n: 4 });
  }
  // Two galleries. The first has a piece out of it, over the last of the great drawers.
  const last = DRAWERS[7].a;
  ringDeck(m, last + 5 * deg, last - 5 * deg + tau, RING.r0, R, RING.one, { top: { ...stockFloor, cell: 2.5, tint: 0xbdb3ae, glow: 0.17 }, open: [[38 * deg + tau, 51 * deg + tau], [PI - 0.16 + tau, PI + 0.16 + tau], [90 * deg + tau, 106 * deg + tau], [last, last + 12 * deg]] });
  // The low brass rail gives a clear view over the feed rollers.
  const span = tau - 10 * deg, bay = span / Math.round(span / 0.26);
  for (let i = 0; i < 10; i++) {
    const a = last + 5 * deg + (8 + i / 5) * bay, b = a + bay / 5;
    const trim: Coat = { tex: 'brass', tint: 0xffc582, glow: 0.36, solid: 'metal', cell: 99 };
    if (!(i % 2)) m.bar(at(a, 18.55, 22), at(a, 18.55, 22.73), 0.048, trim, 5);
    if (i === 9) m.bar(at(b, 18.55, 22), at(b, 18.55, 22.73), 0.048, trim, 5);
    m.bar(at(a, 18.55, 22.72), at(b, 18.55, 22.72), 0.07, trim, 5);
  }
  ringDeck(m, 0, tau, RING.r0, R, RING.two, { top: { ...stockFloor, cell: 2.5, tint: 0xbdb3ae, glow: 0.17 }, open: [[PI - 0.16, PI + 0.16], [46 * deg, 60 * deg]] });
  ringStair(m, 104 * deg, 52 * deg, 15.4, 18.35, RING.one, RING.two);
  // Seen from below first. Two bent oak strings carry the paper treads.
  // A brass shoe under each string sits on the four suspended bearers.
  const string = deco({ ...oak, tint: 0x885338, glow: 0.26, solid: false, double: true }),
    brass = deco({ tex: 'brass', tint: 0xffbe68, glow: 0.51, double: true });
  const soffit = (i: number, radius: number, drop: number) =>
    at(mix(104, 52, i / 16) * deg, radius, mix(RING.one, RING.two, i / 16) - drop);
  for (let i = 0; i < 16; i++) {
    const strip = (r0: number, h0: number, r1: number, h1: number, coat: Coat) =>
      m.quad(soffit(i, r0, h0), soffit(i + 1, r0, h0), soffit(i + 1, r1, h1), soffit(i, r1, h1), coat);
    strip(15.66, 0.62, 18.05, 0.62, { ...string, tex: 'pasteboard', tint: 0xe5ac71 });
    for (const r of [15.66, 18.05]) {
      for (const s of [-0.17, 0.17]) strip(r + s, 0.2, r + s, 0.91, string);
      strip(r - 0.17, 0.91, r + 0.17, 0.91, brass);
      if (!i) for (const j of [0, 16]) m.quad(soffit(j, r - 0.17, 0.2), soffit(j, r + 0.17, 0.2), soffit(j, r + 0.17, 0.91), soffit(j, r - 0.17, 0.91), brass);
    }
  }
  // The copyists' lamps are rolled cards with two bands of the same green as the runner.
  // One under a bearer where the stair crosses the way, the others just inside the three open passages.
  const pendant = (x: number, top: number, z: number, drop: number) => {
    const y = top - drop;
    m.bar([x, top, z], [x, y + 0.34, z], 0.038, { ...iron, solid: false }, 5);
    m.lathe(x, y, z, [[-0.36, 0.29], [0.36, 0.29]], 10, deco({ tex: 'punched', tint: WHITE, glow: 1.65 }));
    for (const h of [-0.37, 0.27]) m.lathe(x, y + h, z, [[0, 0.28], [0.018, 0.31], [0.082, 0.31], [0.1, 0.28]], 10, deco({ tex: 'brass', tint: 0x31b4a4, glow: 0.82 }), false);
    m.lamp(x, y - 0.44, z, 0xffbe73, 12, 6.4);
    r.halo(x, y, z, LAMP, 2.5, 0.52);
  };
  for (const t of [0.15, 0.4, 0.65, 0.9]) {
    const a = mix(104, 52, t) * deg,
      y = mix(RING.one, RING.two, t);
    m.bar(at(a, 15.6, y - 1.16), at(a, 15.6, 39), 0.06, iron, 4);
    m.bar(at(a, 18.23, y - 1.16), at(a, 18.23, 39), 0.06, { ...iron, solid: false }, 4);
    beam(m, at(a, 15.22, y - 1), at(a, 18.32, y - 1), 0.24, 0.24, string);
    for (const radius of [15.66, 18.05]) m.bar(at(a, radius, y - 1.21), at(a, radius, y - 1.1), 0.115, brass, 8);
    if (t === 0.65) pendant(...at(a, 17.8, y - 1.05), 2.2);
  }
  pendant(15.9, 26, -16, 1.16);
  pendant(-11.8, 37.4, 19, 1.65);
  pendant(-21.3, 4, 9.3, 1.04);
  // The river lies on both galleries, and shines on their rails. Its two lamps are of those there were, off the wall.
  for (const y of [RING.one, RING.two]) {
    if (y === RING.one) lain(m, y, last + 5 * deg, last - 5 * deg + tau);
    else lain(m, y, 0, tau);
    m.lamp(...at(river(y + 1.5).mid, 20.3, y + 1.5), 0xffd09c, 8, 2.6);
  }
  // Somebody has been at it, with a ladder for people three times your size: on a brass rail, its foot on the gallery.
  const by = 247.5 * deg, foot = 20.6, head = R - 0.72, high = 30.4,
    rung = (s: number, t: number) => at(by + (s * mix(0.52, 0.42, t)) / R, mix(foot, head, t), mix(RING.one, high + 0.25, t)),
    ladder: Coat = { ...oak, tint: 0xffd09a, glow: 0.2, cell: 3 };
  tube(m, Array.from({ length: 13 }, (_, i) => at((225 + i * 3.75) * deg, R - 0.7, high)), 0.06, deco({ tex: 'brass', tint: 0xffc582, glow: 0.4 }), { n: 6 });
  for (const a of [225, 240, 255, 270]) m.bar(at(a * deg, R - 0.2, high), at(a * deg, R - 0.7, high), 0.05, deco(iron), 5);
  for (const s of [-1, 1]) {
    m.bar(rung(s, 0), rung(s, 1), 0.07, ladder, 6);
    m.bar(rung(s * 1.12, 0.985), rung(s * 0.88, 0.985), 0.13, deco({ tex: 'brass', tint: 0xffc582, glow: 0.4 }), 8);
  }
  for (let i = 1; i < 12; i++) m.bar(rung(-1, i / 12), rung(1, i / 12), 0.045, ladder, 5);
  // The last ones they had out, put down where they stood.
  for (const [i, [a, d, y, yaw]] of ([[251.6, 21.2, 0, 0.2], [253.2, 21.3, 0, -0.1], [251.8, 21.25, 0.27, -0.16], [250.7, 20.3, 0, 0.9]] as const).entries()) {
    const [x, , z] = at(a * deg, d);
    m.at(x, RING.one + y, z, a * deg + yaw, () => {
      m.box(0, 0, 0, 0.44, 0.27, 0.72, { ...oak, tint: 0xffd9a8, glow: 0.16, cell: 99 }, 'b', { ...pages, cell: 99 });
      m.box(0, 0.1, -0.365, 0.2, 0.1, 0.012, deco({ tex: 'plain', tint: 0xffe6bf, glow: 0.3 }), 's');
      if (i > 1) m.box(0.05, 0.262, 0.1, 0.34, 0.012, 0.24, deco(paper), 'b');
    });
  }
  // Slots for the great drawers.
  for (const d of DRAWERS) {
    const [x, , z] = at(d.a, R - 0.05);
    m.at(x, d.y - DRAWER.h, z, d.a + PI, () => {
      m.box(0, -0.12, 0, DRAWER.w + 0.5, DRAWER.h + 0.24, 0.12, deco({ tex: 'plain', tint: 0x2c2218 }), 'n');
      for (const s of [-1, 1]) m.box(s * (DRAWER.w / 2 + 0.2), -0.2, 0.05, 0.22, DRAWER.h + 0.4, 0.22, deco(oak), 'n');
    });
  }
  for (let i = 0; i < 24; i++) {
    const a = i * tau / 24, b = (i + 1) * tau / 24;
    m.quad(at(a, 22, 39.36), at(b, 22, 39.36), at(b, 11.5, 39.36), at(a, 11.5, 39.36), { ...oak, double: true });
    if (i % 2 === 0) beam(m, at(a, 22, 38.7), at(a, 11.44, 38.7), 0.62, 0.9, oak);
  }
  tube(m, Array.from({ length: 25 }, (_, i) => at((i * tau) / 24, 11.5, 38.65)), 0.5, deco(oak), { n: 6 });
  windingFloor(m);
  r.mark('shaft', 0, 39, 0);
  // The hoist, for whoever has a trolley.
  r.mark('hoist', 0, 0, -16.5);
  m.bar([2.3, 0, -14.8], [2.3, 1.1, -14.8], 0.07, iron, 6);
  m.bar([2.3, 1.05, -14.8], [2.3, 1.35, -14.5], 0.05, deco(iron), 5);
  m.box(2.3, 1.32, -14.46, 0.16, 0.16, 0.16, { tex: 'plain', tint: k.hue.wax, solid: false, cell: 99 });
  for (const s of [-1, 1]) m.box(s * 1.9, 0, -17.9, 0.26, 39.3, 0.26, { ...oak, cell: 6 }, 'tb');
  for (const y of [22, 32]) {
    m.box(-2.8, y, -19.1, 0.17, 0.96, 0.17, deco(oak), 'b');
    m.bar([-2.8, y + 0.8, -19.1], [-2.48, y + 0.8, -19.1], 0.056, deco(iron), 6);
    m.box(-2.44, y + 0.72, -19.1, 0.11, 0.18, 0.11, deco({ tex: 'plain', tint: k.hue.wax, glow: 0.42 }));
  }
  // The track under the catalogue. Eight divisions for each feeding of
  // the machine. Its inner edge is polished by the feet of the copyists.
  for (let i = 0; i < 64; i++) {
    const a = i * tau / 64, b = a + tau / 64;
    const band = (r: number, w: number, t: number, tint: number, glow: number) =>
      m.quad(at(a, r, 0.011), at(a, r + w, 0.011), at(t, r + w, 0.011), at(t, r, 0.011),
        { tex: 'brass', solid: false, tint, glow, cell: 99 });
    band(7.23, 0.09, b, 0xffcd8c, 0.49);
    band(7.32, i % 8 ? 0.22 : 0.55, a + (i % 8 ? 0.009 : 0.027), 0xffd594, 0.55);
    band(7.87, 0.05, b, 0x624643, 0.22);
  }
  // The catalogue winds up around a core of drawers to the feed rollers.
  const cabinet = { tex: 'drawers', tint: 0xefbd8f, glow: 0.36, uv: 3, cell: 3, solid: 'wood' } as const;
  const binding = { ...oak, tint: 0xe5aa69, glow: 0.33 };
  m.lathe(0, 0, 0, [[0, 4.9], [0.56, 4.9], [0.7, 4.4]], 20, binding, false);
  m.lathe(0, 0.7, 0, [[0, 4.4], [10.86, 4.4]], 20, cabinet, false);
  m.lathe(0, 11.56, 0, [[0, 4.4], [0.2, 5.25]], 20, binding, false);
  // More drawers than the wall can hold, with leaves caught in their mouths.
  for (let i = 0; i < 20; i++) {
    const a = i * tau / 20;
    m.at(...at(a, 4.39), a, () => {
      m.box(0, 0.64, 0, 0.12, 10.92, 0.12, { ...binding, solid: false }, 'nbt');
      // How high the stair is where it goes past this stack of drawers.
      const stair = 0.26 + ((((a + 0.45) % tau) + tau) % tau) / tau * 11.94;
      for (const j of [0, 1, 2]) {
        const y = 0.92 + (j * 7 + (i * 3 + 2 * j) % 6) * 0.51;
        // Where somebody has to get past, it is pushed to.
        const inTheWay = [stair - 11.94, stair, stair + 11.94].some((s) => y + 0.42 > s - 0.6 && y - 0.04 < s + 1.7),
          depth = inTheWay ? 0.12 : 0.32 + 0.11 * ((i + j) % 4);
        m.at(0.36 + 0.66 * (j % 2), y, -0.04, PI / 20, () => {
          m.box(0, 0, depth / 2, 0.61, 0.36, depth, { ...binding, solid: false, cell: 99 }, 'n', { ...paper, glow: 0.32, solid: false });
          m.box(0, -0.04, depth, 0.66, 0.46, 0.078, { ...oak, glow: 0.22, solid: false });
          m.box(0, 0.12, depth + 0.045, 0.28, 0.12, 0.04, { tex: 'brass', glow: 0.68, tint: LAMP, solid: false });
        });
      }
    });
  }
  m.lathe(0, 11.76, 0, [[0, 5.25], [0.41, 5.25]], 20, oak);
  ringStair(m, -0.45, tau - 0.45, 4.27, 6.5, 0.26, 12.2);
  for (let i = 0; i < 12; i++) {
    const a = (i + 0.5) * tau / 12 - 0.45, y = (i + 0.5) * 12.2 / 12;
    if (i > 1) beam(m, at(a, 4.2, y - 2.3), at(a, 6.1, y - 0.37), 0.28, 0.23, deco(oak));
    if (i % 3 === 0) {
      const [x, , z] = at(a, 4.43);
      c.lamp(m, r, x, y + 2.6, z, { kind: 'wall', yaw: a, color: LAMP, reach: 10, power: 2.6 });
    }
  }
  k.reader(m, 0, 12.2, 0, 6.2, { yaw: FEED.yaw, h: 3.4 });
  m.at(0, 0, 0, FEED.yaw, () => {
    for (const s of [-1, 1]) {
      m.box(0, 36, s * 14.7, 7.2, 3.4, 3.9, { ...oak, glow: 0.14 }, 't');
      m.box(0, 35.7, s * 14.55, 6.8, 0.35, 3.5, { ...iron, glow: 0.18 });
      for (const u of [-1, 1]) {
        beam(m, [3.18 * u, 15.5, 0], [3.18 * u, 36.3, s * 14.6], 0.28, 0.38, deco({ ...oak, tint: 0xffcb8f, glow: 0.34 }));
        m.bar([u * 2.97, 15.5, 0], [u * 2.97, 36.5, s * 14.6], 0.08, deco(iron), 5);
      }
    }
    m.bar([-4.1, 15.6, 0], [4.1, 15.6, 0], 1.02, { tex: 'brass', glow: 0.35, tint: 0xf7b461, solid: false }, 12);
  });
  m.lamp(0, 19.2, 0, WHITE, 27, 6.1);
  m.lamp(4.1, 16.7, 5, 0xffce85, 12, 3.2);
  r.halo(3.54, 15.6, 1.84, LAMP, 3.1, 0.5);
  c.lamp(m, r, 1.9, 3.7, -17.77, { kind: 'wall', color: LAMP, reach: 16, power: 4 });
  // The two barred windows face the afternoon. Stop the spill just short of the rail on each gallery.
  for (const y of [RING.one, RING.two]) {
    m.lamp(3.8, y + 2.4, 20.3, WHITE, 16, 4.6);
    for (let i = 0; i < 8; i++) {
      const x = -2.2 + i * 0.55, pane = (u: number, d: number): P => [x + u + 0.94 * d, y + 0.016, 23.7 - d];
      m.quad(pane(0.04, 3.15), pane(0.51, 3.15), pane(0.51, 5.2), pane(0.04, 5.2), { ...stockFloor, solid: false, tint: WHITE }, undefined, { glow: [1.5, 1.5, 0.48, 0.48] });
    }
  }
  board(m, r, cards.index, ...(at(222 * deg, 13, 0.7) as P), 222 * deg + PI, 5.2, { h: 4.4 });
  for (const [a, d] of [[20, 12], [70, 15], [150, 13], [330, 14]]) {
    const [x, , z] = at(a * deg, d);
    k.desk(m, r, x, 0, z, { yaw: a * deg + 2.6 });
  }
  for (const [a, d, h] of [[45, 9, 3.2], [120, 17, 2.2], [262, 16, 3], [340, 18.6, 4.2], [318, 9, 1.4]]) {
    const [x, , z] = at(a * deg, d);
    k.stack(m, x, 0, z, 2.2, h, 1.8, { yaw: a });
  }
  k.nook(m, r, ...(at(100 * deg, 11, 0) as P), 'returns');
  // The stall's place, under the gallery on the south side.
  r.mark('stall', ...at(2 * deg, 19.4, 0), PI);
  // A case with no handle on the upper gallery, and the drawer that is very slightly open.
  const [gx, , gz] = at(300 * deg, 20.7);
  m.at(gx, RING.two, gz, 300 * deg + PI, () => {
    // A projecting cornice marks the glass from the stall below.
    m.box(0, 2.82, -0.13, 2.93, 0.16, 2.06, deco({ tex: 'brass', tint: 0xfbc17a, glow: 0.61 }), 'b');
    m.box(0, 0.93, -1.11, 2.24, 1.68, 0.08, deco({ tex: 'felt', tint: 0x135f60, glow: 0.42 }), 'n');
    m.lamp(0, 2.36, 0.19, WHITE, 6.5, 2.5);
    m.box(0, 0, -0.5, 2.6, 0.9, 1.3, oak, 'b');
    for (const s of [-1, 1]) m.box(s * 1.2, 0.9, -0.5, 0.2, 1.7, 1.28, oak, 'bt');
    m.box(0, 2.6, -0.5, 2.6, 0.2, 1.3, oak);
    r.mark('glass', 0, 0.9, 0.1);
    r.mark('item:ca-patch-index', 0, 0.95, -0.5);
  });
  // Bound in red along the return rim. The seal itself belongs to the door.
  for (const s of [-1, 1]) {
    const binding = deco({ tex: 'felt', tint: 0xcf5537, glow: 0.45, cell: 2 });
    const z = -1.7 + s * 1.82;
    m.box(-21.78, 32, z, 0.45, 4.18, 0.28, binding, 'b');
    for (const h of [0.24, 2.08, 3.92]) m.box(-21.72, 32 + h, z, 0.47, 0.1, 0.34, deco({ tex: 'brass', tint: 0xffda9c, glow: 0.64 }));
  }
  m.lamp(-20.35, 34.8, -1.7, 0xffb473, 7, 2.8);
  r.mark('name', 20.58, 1.9, 15.12);
  for (const [a, y] of [[130, 3.4], [102, 25.2]]) {
    const [x, , z] = at(a * deg, R - 0.02);
    c.lamp(m, r, x, y, z, { kind: 'wall', yaw: a * deg + PI, color: LAMP, reach: 14, power: y > 22 ? 4.8 : 2.2 });
  }
  for (const a of [30, 110, 290]) r.mark('den', ...at(a * deg, 14, 0));
  for (const a of [0, 60, 130, 210, 300]) r.mark('haunt', ...at(a * deg, 10, 0));
  m.zone('shelter', 0, 0, 0, 40, 4, 40);
};

/* ---------- The Copyists' Dormitory ---------- */

const copyists: Shapes['copyists'] = (m, r) => {
  const chalk = { ...rock, tint: 0x954f45, glow: 0.17 };
  shell(m, r, { lid: false, piers: false, floor: { ...stockFloor, tint: 0xb68e77, glow: 0.18 }, north: { coat: chalk }, south: { coat: chalk }, east: { coat: chalk, wins: [{ at: 0, y: 1.6, w: 7, h: 6.4, open: true }] } });
  r.mist(0, -1, 0, 40, 13, 32, 0xf3ae7c, 0.0032);
  // Shallow vault of stretched linen above the beds.
  const roof = (x: number, j: number): P => [x, 4.2 + 4.5 * Math.sin(j * PI / 10), 11.4 * (j / 5 - 1)];
  for (let j = 0; j < 10; j++) {
    m.quad(roof(-17.4, j), roof(17.4, j), roof(17.4, j + 1), roof(-17.4, j + 1), { tex: 'felt', tint: 0xffdcb9, glow: 0.18, solid: 'cloth', double: true, cell: 4 });
    for (const x of [-14, -8.5, -2.5, 3.5, 9.5, 15.5]) beam(m, roof(x, j), roof(x, j + 1), 0.22, 0.27, deco(oak), 'ns');
  }
  for (const s of [-1, 1]) m.box(0, 4, s * 11.16, 34.8, 0.42, 0.52, oak);
  runner(m, [[-15.7, 0.028, 2.8], [-12.5, 0.028, 1.1], [-9.4, 0.028, 0], [-4, 0.028, -0.24], [5, 0.028, 0.14], [10.46, 0.028, 0]], 3.24,
    { tex: 'felt', tint: 0x20796f, glow: 0.4 }, { tex: 'felt', tint: 0xf9bb77, glow: 0.53 });
  // A valance on each rib. Bundles of blankets have been stuffed
  // between the hoops, making small, warm rooms down either side.
  const fabric = { tex: 'felt', tint: 0xa35244, glow: 0.26, double: true, solid: false, cell: 99 } as const;
  for (const s of [-1, 1]) {
    const z = s * 4.26;
    m.bar([-17.4, 4.86, z], [17.4, 4.86, z], 0.067, deco(iron), 7);
    for (let j = 0; j < 5; j++) {
      const x = -11.5 + j * 6;
      for (let i = 0; i < 18; i++) {
        const p = (u: number, v: number): P => [x + 6 * (u - 0.5), 4.84 - v * (1.29 + 0.31 * Math.cos(6 * PI * u) + 0.04 * j), z + s * 0.14 * Math.sin(8 * PI * u)];
        for (const [a, b, tint] of [[0, 0.89, j % 2 ? 0x853f47 : 0xa25148], [0.89, 1, 0xfbc876]])
          m.quad(p(i / 18, a), p((i + 1) / 18, a), p((i + 1) / 18, b), p(i / 18, b), { ...fabric, glow: a > 0 ? 0.75 : 0.48, tint });
      }
      m.bar([x + 3, 4.86, z], [x + 3, 7.82, z], 0.052, deco(oak), 6);
      if (j && j < 4) {
        // Linen drawn aside between neighbouring bunks.
        const curtain = (u: number, v: number): P => [x - 3 + 0.13 * Math.sin(24 * u) + 0.18 * v, 0.47 + 3.76 * v, s * (10.93 - u * (5.75 - 1.76 * Math.sin(v * PI)))];
        m.bar([x - 3, 4.23, s * 11.16], [x - 3, 4.23, s * 5.18], 0.058, deco(oak), 6);
        for (let i = 0; i < 20; i++) for (let k = 0; k < 5; k++) m.quad(curtain(i / 20, k / 5), curtain((i + 1) / 20, k / 5),
          curtain((i + 1) / 20, (k + 1) / 5), curtain(i / 20, (k + 1) / 5), { ...fabric, tint: i % 5 ? 0xdc9d6d : 0xeecca1, glow: 0.18 });
      }
    }
  }
  m.clip(17.52, 1.6, 0, 0.18, 6.4, 7);
  for (const z of [-2.4, 0, 2.4]) m.box(17.38, 1.6, z, 0.22, 6.4, 0.14, oak, 'bt');
  m.box(17.38, 6.2, 0, 0.24, 0.12, 7, oak);
  m.lamp(14, 4, 0, WHITE, 10, 1.81);
  r.halo(16.8, 4.7, 0, WHITE, 4.6, 0.23);
  // Beds for people three times your size: a floor of its own at the height of a mattress, and room to live underneath.
  const bunk = (x: number, z: number, s: number, tint = 0xffe2bd) =>
    m.at(x, 0, z, s > 0 ? PI : 0, () => {
      m.box(0, 1, 0, 3, 0.3, 5.6, { ...oak, cell: 3 });
      for (const a of [-1, 1]) for (const q of [-1, 1]) m.box(a * 1.36, 0, q * 2.66, 0.26, q < 0 ? 3 : 1.9, 0.26, { ...oak, cell: 6 }, 'b');
      m.box(0, 1.6, -2.7, 2.6, 1.1, 0.14, deco(oak));
      m.box(0, 1.3, 0.1, 2.8, 0.34, 5.2, { tex: 'felt', tint, solid: 'cloth', cell: 3 }, 'b');
      m.box(0, 1.64, -1.8, 1.9, 0.26, 0.9, { tex: 'felt', tint: 0xf2ead8, solid: 'cloth', cell: 99 }, 'b');
      const quilt = { ...fabric, glow: 0.48, tint: x < 0 ? 0x577b76 : s > 0 ? 0xc86e52 : 0x8f4554 };
      m.box(0, 1.64, 1.14, 2.84, 0.15, 3.16, { ...quilt, double: false, solid: 'cloth' }, 'b');
      for (let i = 0; i < 12; i++) {
        const edge = (u: number, v: number): P => [(u - 0.5) * 2.84, 1.79 - v * (0.87 + 0.16 * Math.sin(u * 7 + x)), 2.72 + 0.13 * Math.sin(v * PI) + 0.04 * Math.sin(19 * u) * v];
        for (const [a, b] of [[0, 0.46], [0.46, 0.7], [0.7, 0.78], [0.78, 1]]) m.quad(edge(i / 12, a), edge((i + 1) / 12, a), edge((i + 1) / 12, b), edge(i / 12, b), a === 0.7 ? { ...quilt, tint: 0xffdea3 } : quilt);
      }
      m.bar([-1.41, 1.82, -0.35], [1.41, 1.82, -0.35], 0.15, { ...quilt, double: false }, 10);
    });
  for (const [i, x] of [-11.5, -5.5, 0.5, 6.5, 12.5].entries()) for (const s of [-1, 1]) if (!(i === 0 && s > 0)) bunk(x, s * 7.43, s);
  // Ten gowns on ten hooks, the same length to the finger. An eleventh hook.
  const z1 = r.d / 2 - 0.6;
  m.box(1.4, 3.3, z1 - 0.1, 27, 0.24, 0.2, deco(oak), 's');
  for (let i = 0; i < 11; i++) {
    const x = -11 + i * 2.5;
    m.bar([x, 3.4, z1 - 0.2], [x, 3.5, z1 - 0.5], 0.05, deco(iron), 4);
    if (i === 8) continue;
    m.at(x, 0.9, z1 - 0.42, 0, () => {
      m.lathe(0, 0, 0, [[0, 0.62], [0.9, 0.44], [1.9, 0.36], [2.3, 0.2], [2.5, 0.05]], 7, { tex: 'felt', tint: 0x8c8296, solid: false, cell: 99 }, false);
      for (const s of [-1, 1]) m.bar([s * 0.2, 2.1, 0], [s * 0.62, 0.9, 0.05], 0.13, { tex: 'felt', tint: 0x7c7286, solid: false, cell: 99 }, 5);
    });
  }
  // A glove laid open beside the ledger at each writing stand. The lamps
  // have all been pulled down to the same height by the last shift.
  for (const x of [-8.5, -2.5, 3.5, 9.5]) for (const s of [-1, 1]) {
    const z = s * 4.48;
    m.box(x, 0, z, 1.22, 0.79, 0.92, { tex: 'drawers', tint: 0xffcd94, glow: 0.21, solid: 'wood', cell: 99 }, 'b');
    m.box(x, 0.79, z, 1.46, 0.09, 1.03, oak, 'b');
    m.box(x - 0.19, 0.88, z, 0.74, 0.048, 0.52, { tex: 'register', glow: 0.44, tint: WHITE, solid: false }, 'b');
    const glove = { tex: 'plain', tint: 0xb57652, solid: false, glow: 0.23 } as const;
    m.box(x - 0.17, 0.93, z, 0.17, 0.025, 0.19, glove, 'b');
    for (let j = 0; j < 5; j++) {
      const u = j - 2, a = x - 0.17 + u * 0.038;
      m.bar([a, 0.94, z], [a + 0.018 * u, 0.94, z + s * (0.24 - 0.022 * u * u)], 0.022, glove, 3);
    }
    m.bar([x + 0.44, 0.88, z], [x + 0.44, 1.64, z], 0.04, deco(iron), 5);
    const awake = (x < 0) !== (s < 0);
    m.lathe(x + 0.44, 1.46, z, [[0, 0.34], [0.34, 0.16]], 8, { tex: 'plain', tint: awake ? 0xffc989 : 0xd5957d, glow: awake ? 1 : 0.33, solid: false });
    m.lamp(x + 0.24, 1.91, z - s * 0.46, 0xffac57, awake ? 8.5 : 4.2, awake ? 6.9 : 1.2);
    if (awake) r.halo(x + 0.38, 1.48, z, LAMP, 2.5, 0.8, 0.05);
  }
  // Somebody's stove, still in, and your place beside it.
  c.pillar(m, -13, 0, 9.4, 1.4, 2.2, iron, { n: 8 });
  m.bar([-13, 2.24, 9.4], [-13, 6.5, 9.4], 0.24, deco(iron), 7);
  for (const y of [0.31, 1.78, 2.19]) m.lathe(-13, y, 9.4, [[0, 0.74], [0.11, 0.79]], 16, deco({ ...iron, tint: 0xffb475, glow: 0.39 }));
  for (let j = -2; j <= 2; j++) {
    const x = -13 + j * 0.18;
    m.box(x, 0.76, 8.68 + j * j * 0.021, 0.093, 0.71, 0.11, deco({ tex: 'plain', tint: 0xffae54, glow: 1.23 }));
  }
  m.lamp(-12.2, 1.4, 7.8, 0xff9943, 11, 4.2);
  // Two left slippers at the foot, two right ones beside the head.
  for (const [x, z, side] of [[-6.1, -4.04, -1], [-5.55, -3.8, -1], [-3.65, -8.22, 1], [-3.16, -8.1, 1]]) m.at(x, 0.01, z, (x + 6) % 0.8, () => {
    m.box(0, 0, 0, 0.36, 0.12, 0.76, deco({ ...oak, tint: 0x512e3a }), 'b');
    m.box(0, 0.12, -0.13, 0.38, 0.14, 0.47, { ...fabric, double: false });
    m.box(side * 0.17, 0.23, -0.13, 0.12, 0.07, 0.18, deco({ tex: 'brass', tint: LAMP, glow: 0.68 }));
  });
  r.mark('slippers', -5.87, 0.32, -4);
  r.halo(-12.5, 1, 8.5, 0xffb060, 1.4, 0.6, 0.2);
  r.mark('bed', -9.6, 0, 7.6, PI);
  r.mark('quillon', 14.6, 0, 1.4, PI / 2 + 0.4);
  r.mark('window', 16.8, 1.6, 0);
  r.mark('item:ca-page-copy', 12.5, 1.48, -4.55);
  k.desk(m, r, 15.6, 0, -3.4, { yaw: -PI / 2 });
  climb(m, [10.4, 0, 0], [13, 1.2, 0], 0.01 + 1.6);
  m.box(14.6, 0, 0, 3.2, 1.2, 1.7, pages, 'b', paper);
  m.lamp(-9, 2.6, 6.3, 0xffb874, 9, 2.5);
  m.zone('shelter', 0, 0, 0, r.w - 2, 8, r.d - 2);
};

/* ---------- Misfiled ---------- */

const misfile: Shapes['misfile'] = (m, r) => {
  // Two walls that belong to other rooms, and what was left between them.
  shell(m, r, {
    sill: stockFloor, floor: { ...stockFloor, tint: 0xae8770, glow: 0.18 }, coat: { ...panel, tint: 0x6a4449, glow: 0.21 },
    north: { coat: { ...rock, tint: 0xf1bd9d, glow: 0.3 } }, west: { coat: { ...iron, tint: 0x967c6c, glow: 0.26 } }, piers: false,
  });
  r.mist(0, 0, 0, 22, 13, 22, 0xbda490, 0.0024);
  r.mark('spawn.ca-16', 4.81, 0.02, 0.18, -1.54);
  for (const [x, z, h, w] of [[-7.4, -7.4, 8, 3], [-3.6, -8, 5.6, 3], [0.4, -8, 8.4, 3], [4.6, -8, 4.2, 3], [-8, -3, 6, 2.4]]) {
    k.stack(m, x, 0, z, w, h, 2.4, { slip: 0.37, lean: 0.056, tint: 0xffdbab });
  }
  // One corner turned over with a thumb. Against the soft green backing
  // even the bottom row stands out, between the backs of the packets.
  const pin = deco({ tex: 'brass', tint: 0xffb454, glow: 0.68, cell: 99 });
  m.box(0, 0.34, 9.25, 18.3, 10.26, 0.22, { tex: 'felt', tint: 0x546858, solid: 'cloth', glow: 0.31 }, 's');
  for (let row = 0; row < 8; row++) {
    for (let i = 0; i < 12; i++) {
      const rnd = chance(m, i, row, 0, 7);
      const x = -8.25 + i * 1.5 + rnd() * 0.08, y = 0.72 + row * 1.22 + rnd() * 0.17;
      const face: Coat = { tex: 'punched', tint: shade(0xffe6bf, 0.85 + rnd() * 0.24), glow: 0.35, solid: false, cell: 99, double: true };
      m.at(x, y, 9.06, PI, () => {
        const f = 0.38 + 0.2 * rnd(), bow = rnd() * 0.2;
        m.poly([[-0.63, 0, bow], [0.63, 0, bow], [0.63, 0.89 - f, 0.04], [0.63 - f, 0.89, 0], [-0.63, 0.89, 0]], face);
        m.poly([[0.63, 0.89 - f, 0.04], [0.63 - f, 0.89, 0], [0.63 - f, 0.89 - f, 0.22]], { ...face, tex: 'plain', tint: 0xffcc78, glow: 0.83 });
        m.quad([-0.06, 0.7, 0.07], [0.06, 0.7, 0.07], [0.06, 0.82, 0.07], [-0.06, 0.82, 0.07], { ...pin, double: true });
      });
    }
  }
  for (const [x, z, h, a] of [[2.1, 5.5, 2.04, 0.14], [-1.04, 6.53, 3.9, -0.18], [-4.3, 5.85, 5.7, 0.14], [-7.6, 6, 7.4, 0]]) {
    k.stack(m, x, 0, z, 2.73, h, 2.88, { yaw: a, n: 4, slip: 0.19, tint: 0xffdda9 });
    looseCard(m, x + 0.07, h, z, a + 0.05, 2.18, 2.32, 0.44);
    m.box(x, h - 0.68, z - 1.51, 0.72, 0.46, 0.08, deco({ tex: 'register', tint: 0xffe3b2, glow: 0.71 }));
  }
  // The last batch is still on the wire. The loose corners have lifted
  // off the paper, showing the gold inside the fold.
  // The drawer has a rebated top, runners on both long sides, and
  // a turned-up lining. The green baize ends where the pin stands.
  for (const s of [-1, 1]) {
    m.box(0, 10.12, s * 8.96, 18.86, 0.7, 0.87, oak, s > 0 ? 's' : 'n');
    for (const y of [0.28, 9.84]) {
      m.box(0, y, s * 9.04, 18.78, 0.17, 0.43, { ...pin, solid: 'metal' });
      for (let j = -4; j <= 4; j++) m.bar([2 * j, y + 0.08, s * 8.85], [2 * j, y + 0.08, s * 8.74], 0.082, deco(iron), 6);
    }
    m.box(s * 9.02, 10.12, 0, 0.75, 0.68, 17.04, oak);
    for (const z of [-8.29, 8.29]) m.box(s * 9, 0, z, 0.76, 10.12, 0.48, oak, 'bt');
  }
  const wire = (t: number): P => [t * 18.82 - 9.41, 8.95 - 2.8 * Math.sin(t * PI), 2.08 + 3.71 * (1 - t) ** 3];
  tube(m, Array.from({ length: 17 }, (_, i) => wire(i / 16)), 0.033, pin, { n: 4 });
  for (let i = 1; i < 16; i++) {
    const [x, y, z] = wire(i / 16);
    const face: Coat = { tex: 'punched', tint: 0xffe6c0, glow: 0.56, solid: false, double: true, cell: 99 };
    m.at(x, y, z, 0.48 * Math.sin(i * 7), () => {
      const a = 0.19 * Math.sin(i * 4.2);
      m.poly([[-0.48, 0, 0], [0.48, 0, 0], [0.48, -0.8, a], [0.04, -1.24, a], [-0.48, -1.24, a]], face);
      m.poly([[0.48, -0.8, a], [0.04, -1.24, a], [0.04, -0.8, a - 0.21]], { ...face, tex: 'plain', tint: 0xffc372, glow: 0.86 });
      m.box(0, -0.18, 0, 0.067, 0.27, 0.13, pin);
    });
  }
  // A scatter of the small copies left at the reader's feet.
  for (let i = 0; i < 21; i++) {
    const x = 0.34 + Math.sin(i * 1.6) * 2.28, z = 1.3 + Math.cos(i * 0.86) * 1.6;
    m.at(x, 0.009 + i * 0.004, z, i * 0.68, () => {
      // Some have a corner up, as those on the wire have.
      leaf(m, 0.74, 0.44, { tex: 'register', tint: 0xffdbb1, glow: 0.41 }, { y: 0.004, wide: 0.07, yaw: i * 0.68, dark: 0x6c5238, floor: 0xb8946c, turn: 0.19 + 0.05 * (i % 3), up: i % 5 < 3 ? [i % 4] : [], back: { tex: 'plain', tint: 0xffc372, glow: 0.7 } });
    });
  }
  // The lamp hangs directly above the open register.
  k.desk(m, r, -3.2, 0, 0.86, { yaw: 1.48, lit: false });
  m.bar([-3.2, 4, 0.86], [-3.2, 11.42, 0.86], 0.04, pin, 5);
  m.lathe(-3.2, 3.36, 0.86, [[0, 1.26], [0.14, 1.27], [0.64, 0.69], [0.82, 0.22]], 16, deco({ tex: 'felt', tint: 0x266655, glow: 0.35 }));
  m.bar([-3.2, 3.32, 0.86], [-3.2, 3.41, 0.86], 1.29, pin, 16);
  m.bar([-3.2, 3.26, 0.86], [-3.2, 3.32, 0.86], 1.18, deco({ tex: 'plain', tint: LAMP, glow: 0.69 }), 16);
  r.halo(-3.2, 3.2, 0.86, LAMP, 3, 0.5);
  m.lamp(-3.2, 2.65, 0.86, LAMP, 10, 3.3);
  m.lamp(3, 5, 6.8, LAMP, 12, 2.4);
  m.lamp(-7.4, 8.82, 5.62, 0xffe09b, 7.8, 4.22);
  r.halo(-7.6, 8.2, 6, LAMP, 2.4, 0.33);
  m.lamp(-2.4, 1.8, -4.4, LAMP, 6, 3.8);
  looseCard(m, -2.4, 0, -4.4, 0.31, 1.83, 1.25);
  r.mark('drawer', -3.6, 0, -6);
  m.zone('shelter', 0, 0, 0, r.w - 2, 8, r.d - 2);
  r.mark('item:ca-page-misfile', -2.4, 0, -4.4);
  r.mark('item:ca-pin-misfile', -7.6, 7.5, 6);
  k.nook(m, r, 4.6, 0, -3.4, 'returns');
};

const round: Shapes = { index, copyists, misfile };
export default round;
