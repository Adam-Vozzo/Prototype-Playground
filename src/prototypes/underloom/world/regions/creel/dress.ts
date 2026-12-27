/**
 * What people did in the Creel, and where: the way they walked, what they pushed along it and what they hung up.
 *
 *   worn     any line       the walk between two doors: the same boards, paler, as wide as two people with a basket
 *   skeins   any span       a rod with hanks of thread over it, for the dyers, who stopped sending for them
 *   trolley  1.5 x 2.6 m    a flat cart on iron wheels with bobbins on it. Solid: something to stand on
 *   hank     any span       threads in a loose bundle, hanging slack from a to b: the one thing here that curves
 *   ends     any w x h      her calendar: what was cut off, one a day, pinned in rows
 *   slung    any height     a bobbin or a basket in a loop of rope from something overhead
 *   streamer any line       a strip of cloth tied at one end, free at the other, and the wind in it
 *   awning   any w x d      old sheets tied up under a floor, to catch what falls through it: hangs in a belly
 */
import type { Mason, P } from '../../../areas/mason';
import { laid } from '../../../look/paint';
import { chance, deco, mixP, pick, sag, shade, tube, turned } from '../../kits/common';
import { bobbin, hue, kept, wood } from '../../kits/creel';
import { boards, DYES, strap } from './scaffold';

/** Where each of the nine boards of the sheet `plank` begins, of its width. */
export const SEAMS = [0, 15, 28, 45, 59, 71, 87, 100, 115, 128].map((n) => n / 128);
/**
 * From point to point on the floor at `y`, `wide` metres of it trodden pale. It is the floor's own boards that are paler, each as far as it was walked on,
 * so its edge runs in steps along the seams whichever way the path goes.
 */
export function worn(m: Mason, line: [number, number][], y = 0, wide = 2.4) {
  const size = laid('plank'),
    c = chance(m, line[0][0], y, line[0][1], 31),
    off = (x: number, z: number) =>
      Math.min(
        ...line.slice(1).map(([x1, z1], i) => {
          const [x0, z0] = line[i],
            [dx, dz] = [x1 - x0, z1 - z0],
            t = Math.max(0, Math.min(1, ((x - x0) * dx + (z - z0) * dz) / (dx * dx + dz * dz)));
          return Math.hypot(x - x0 - dx * t, z - z0 - dz * t);
        }),
      ),
    [xs, zs] = [line.map((p) => p[0]), line.map((p) => p[1])],
    [x0, x1, z0, z1] = [Math.min(...xs) - wide / 2, Math.max(...xs) + wide / 2, Math.min(...zs) - wide / 2, Math.max(...zs) + wide / 2];
  for (let n = Math.floor(x0 / size); n * size < x1; n++)
    for (let k = 0; k < 9; k++) {
      const [a, b] = [(n + SEAMS[k]) * size, (n + SEAMS[k + 1]) * size],
        x = (a + b) / 2;
      if (x < x0 || x > x1) continue;
      // Along the board: where it goes under the path, and where it comes out.
      let from: number | null = null;
      const slack = wide / 2 + (c() - 0.5) * 0.7,
        end = () => (c() - 0.5) * 0.9;
      for (let z = z0; z <= z1 + 0.5; z += 0.5) {
        const on = z <= z1 && off(x, z) < slack;
        if (on && from === null) from = z + end();
        else if (!on && from !== null) {
          const to = Math.max(from + 0.5, z - 0.5 + end()),
            mid = 1 - Math.min(1, off(x, (from + to) / 2) / (wide / 2));
          m.quad([a + 0.02, y + 0.018, to], [b - 0.01, y + 0.018, to], [b - 0.01, y + 0.018, from], [a + 0.02, y + 0.018, from], { ...boards, tint: shade(0xffdca8, 0.86 + 0.16 * mid + (c() - 0.5) * 0.14), solid: false, cell: 5, glow: 0.07 });
          from = null;
        }
      }
    }
}

/** `n` hanks over a rod from a to b, which is their own if `rod`. They hang as long as they like. */
export function skeins(m: Mason, a: P, b: P, n: number, o: { long?: number; rod?: boolean; tints?: number[] } = {}) {
  const c = chance(m, ...a, 23),
    dir = [b[0] - a[0], b[2] - a[2]],
    yaw = Math.atan2(dir[0], dir[1]);
  if (o.rod ?? true) tube(m, [a, b], 0.06, { ...wood, solid: false }, { n: 6 });
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5 + (c() - 0.5) * 0.5) / n,
      long = (o.long ?? 2.2) * 0.84 * (0.7 + c() * 0.6),
      tint = pick(c, o.tints ?? DYES),
      wide = 0.2 + c() * 0.08;
    m.at(a[0] + dir[0] * t, a[1] + (b[1] - a[1]) * t, a[2] + dir[1] * t, yaw, () => {
      const coat = deco({ tex: 'twist', uv: 0.5, tint });
      // One loop, joined on top, where the rod or the rope lies over the join. Below it is round, however long it is.
      const foot = Math.min(0.34, long * 0.2);
      tube(m, [[0, 0.06, 0], [-0.1, 0.02, 0], [-wide * 1.1, -long * 0.4, 0.05], [-wide, foot - long, 0], [-wide * 0.62, foot * 0.25 - long, 0], [wide * 0.62, foot * 0.25 - long, 0], [wide, foot - long, 0], [wide * 1.1, -long * 0.4, -0.05], [0.1, 0.02, 0], [0, 0.06, 0]], 0.1, coat, { n: 5, caps: false });
    });
  }
}

/** `n` threads from a to b, `slack` metres below the straight line in the middle, each a little more or less. Tied round something at both ends. */
export function hank(m: Mason, a: P, b: P, slack: number, n: number) {
  const c = chance(m, ...a, 41);
  for (let i = 0; i < n; i++) {
    const off = (): P => [(c() - 0.5) * 0.5, (c() - 0.5) * 0.4, (c() - 0.5) * 0.5],
      [p, q] = [off(), off()],
      line = sag([a[0] + p[0], a[1] + p[1], a[2] + p[2]], [b[0] + q[0], b[1] + q[1], b[2] + q[2]], slack * (0.82 + c() * 0.4), 9),
      w = m.world(...mixP(a, b, 0.5));
    tube(m, line, 0.05 + c() * 0.05, deco({ tex: 'wound', uv: 0.6, tint: kept(w.x + i * 2.4, w.y, w.z) }), { n: 3, caps: false });
  }
  for (const p of [a, b]) turned(m, p[0], p[1] - 0.4, p[2], [[0, 0.24], [0.2, 0.36], [0.6, 0.36], [0.8, 0.24]], 7, deco({ tex: 'twist', uv: 0.5, tint: hue.dust }));
}

export function trolley(m: Mason, x: number, y: number, z: number, yaw: number, o: { load?: number[]; nose?: number } = {}) {
  m.hand(x, y, z, yaw, () => {
    for (const s of [-1, 1])
      for (const q of [-0.85, 0.85]) tube(m, [[s * 0.62 - 0.06, 0.32, q], [s * 0.62 + 0.06, 0.32, q]], 0.32, strap, { n: 9 });
    m.box(0, 0.5, 0, 1.5, 0.16, 2.6, { ...wood, cell: 3 }, '', boards);
    for (const s of [-1, 1]) m.box(s * 0.66, 0.66, -1.24, 0.09, 1.1, 0.09, deco(strap), 'b');
    tube(m, [[-0.72, 1.76, -1.24], [0.72, 1.76, -1.24]], 0.06, deco({ tex: 'beech', tint: hue.beech }), { n: 6 });
    (o.load ?? [DYES[1], DYES[0]]).forEach((tint, i) => bobbin(m, (i % 2 ? 0.3 : -0.28) * (i ? 1 : 0.6), 0.66, 0.75 - i * 0.85, 0.95 - (i % 3) * 0.16, { tint, wide: 0.42, yaw: i * 0.7 }));
  });
}

/** A strip of cloth from the first point, where it is tied, to the last, which moves by up to `free` (about 0.1 m each); `side` is which way it is wide. */
export function streamer(m: Mason, line: P[], wide: number, tint: number, side: P, free = 2, glow = 0.3) {
  const n = line.length - 1,
    at = (i: number, s: number): P => [0, 1, 2].map((k) => line[i][k] + (side[k] * s * wide * (1 - (i / n) * 0.45)) / 2) as P,
    v = (i: number) => (i / n) * free;
  for (let i = 0; i < n; i++) m.quad(at(i, -1), at(i, 1), at(i + 1, 1), at(i + 1, -1), { tex: 'cloth', tint, solid: false, double: true, sway: true, cell: 99, glow }, [[0, v(i)], [0.3, v(i)], [0.3, v(i + 1)], [0, v(i + 1)]]);
}
/** Between (x0,z0) and (x1,z1) under a floor, its corners at `y`, `belly` metres deep in the middle, in strips of whatever `tints` there were. */
export function awning(m: Mason, x0: number, z0: number, x1: number, z1: number, y: number, belly: number, tints: number[]) {
  const n = Math.max(2, Math.round((x1 - x0) / 1.7)),
    c = chance(m, x0, y, z0, 57),
    deep = Array.from({ length: n + 1 }, (_, i) => Math.sin((i / n) * Math.PI) ** 0.7 * belly * (0.75 + c() * 0.4)),
    at = (i: number, v: number): P => [x0 + ((x1 - x0) * i) / n, y - deep[i] * Math.sin(v * Math.PI) - 0.12 * Math.sin(v * Math.PI), z0 + (z1 - z0) * v];
  for (let i = 0; i < n; i++)
    for (let j = 0; j < 4; j++) m.quad(at(i, j / 4), at(i + 1, j / 4), at(i + 1, (j + 1) / 4), at(i, (j + 1) / 4), { tex: 'cloth', tint: tints[i % tints.length], solid: 'cloth', double: true, cell: 4, glow: 0.45 });
}

/** Rope from `top` down to a loaded sling at `y`. */
export function slung(m: Mason, x: number, top: number, z: number, y: number, tint: number, what: 'bobbin' | 'basket' = 'bobbin') {
  const rope = deco({ tex: 'twist', uv: 0.5, tint: hue.dust });
  tube(m, [[x, top, z], [x, y + 1.5, z]], 0.035, rope, { n: 5 });
  m.hand(x, y, z, 0, () => {
    for (let i = 0; i < 4; i++) {
      const a = (i + 0.5) * (Math.PI / 2);
      tube(m, [[0, 1.9, 0], [Math.sin(a) * 0.62, 0.7, Math.cos(a) * 0.62], [Math.sin(a) * 0.3, 0, Math.cos(a) * 0.3]], 0.025, rope, { n: 4 });
    }
    if (what === 'bobbin') bobbin(m, 0, 0, 0, 1.3, { tint, wide: 0.42, solid: false });
    else turned(m, 0, 0, 0, [[0, 0.4], [0.3, 0.58], [0.72, 0.62], [0.76, 0.5], [0.5, 0.42]], 9, deco({ tex: 'twist', uv: 0.4, tint: 0xb89a68 }), { caps: false });
  });
}

/** Rows of cut ends on a wall facing `yaw`, bottom middle at (x,y,z): the oldest at the top, and the last row not full yet. */
export function ends(m: Mason, x: number, y: number, z: number, yaw: number, w: number, rows: number) {
  const c = chance(m, x, y, z, 31),
    each = 1.35;
  m.at(x, y, z, yaw, () => {
    for (let j = 0; j < rows; j++) {
      const n = Math.max(1, Math.round(w / 3)),
        top = (rows - j) * each;
      m.box(0, top - 0.04, 0.05, w, 0.09, 0.08, { ...wood, solid: false, cell: 6 }, 'n');
      for (let i = 0; i < n; i++) {
        if (j === rows - 1 && i > n * 0.4) break;
        const [a, b] = [(i / n - 0.5) * w + 0.04, ((i + 1) / n - 0.5) * w - 0.04],
          long = each * (0.62 + c() * 0.26);
        m.quad([a, top - long, 0.09], [b, top - long, 0.12], [b, top - 0.04, 0.09], [a, top - 0.04, 0.09], { tex: 'strung', tint: shade(pick(c, [...DYES, 0xa83a34, 0xa83a34]), 0.9 + c() * 0.4), solid: false, double: true, cell: 3, glow: 0.25 });
        m.quad([a + 0.1, top - long * 0.92, 0.14], [b, top - long * 0.92, 0.16], [b, top - 0.04, 0.11], [a + 0.1, top - 0.04, 0.11], { tex: 'strung', tint: pick(c, DYES), solid: false, double: true, cell: 3, glow: 0.25 }, [[0.13, 0], [1.13, 0], [1.13, 1], [0.13, 1]]);
      }
    }
  });
}
/** The end of a candle, still going. Somebody has been this way before, and not long ago. */
export function stub(m: Mason, x: number, y: number, z: number, reach = 7) {
  turned(m, x, y, z, [[0, 0.2], [0.03, 0.08], [0.24, 0.07]], 7, deco({ tint: 0xf0e2c0 }));
  turned(m, x, y + 0.24, z, [[0, 0.014], [0.05, 0.03], [0.14, 0.003]], 5, deco({ tint: hue.lamp, glow: 1 }));
  m.lamp(x, y + 0.6, z, hue.lamp, reach, 1.3);
}
/** A pair of scissors on a wall, points down, open by `gape`; `s` is how long they are. She keeps the blunt ones. */
export function scissors(m: Mason, x: number, y: number, z: number, yaw: number, s: number, gape = 0.18) {
  const steel = deco({ tex: 'iron', tint: 0xc8c2b4 }),
    grip = deco({ tex: 'iron', tint: 0x7a4034 });
  m.at(x, y, z, yaw, () => {
    for (const q of [-1, 1]) {
      const [sin, cos] = [Math.sin(q * gape), Math.cos(gape)],
        at = (u: number, d = 0): P => [sin * u + cos * d, -cos * u + sin * d, 0.12 + q * 0.03];
      m.tri(at(-0.04 * s, -0.045 * s), at(0.62 * s), at(-0.04 * s, 0.045 * s), { ...steel, double: true });
      tube(m, [at(0), at(-0.24 * s, q * 0.03 * s)], 0.028 * s, grip, { n: 5 });
      const ring = Array.from({ length: 9 }, (_, i): P => at(-0.32 * s - Math.cos((i / 8) * Math.PI * 2) * 0.09 * s, q * 0.06 * s + Math.sin((i / 8) * Math.PI * 2) * 0.07 * s));
      tube(m, ring, 0.02 * s, grip, { n: 5, caps: false });
    }
  });
}
/** Ends on the floor round (x, z), within `wide`. */
export function litter(m: Mason, x: number, y: number, z: number, wide: number, n: number) {
  const c = chance(m, x, y, z, 37);
  for (let i = 0; i < n; i++) {
    const a = c() * Math.PI * 2,
      q = Math.sqrt(c()) * wide,
      s = 0.5 + c() * 0.7;
    m.at(x + Math.sin(a) * q, y + 0.03 + i * 0.003, z + Math.cos(a) * q, c() * 6, () =>
      m.quad([-s, 0, s * 0.5], [s, 0, s * 0.5], [s, 0, -s * 0.5], [-s, 0, -s * 0.5], { tex: 'strung', tint: pick(c, DYES), solid: false, cell: 99 }),
    );
  }
}
/** What a coat is fitted on, for somebody four metres tall. It wears a tape. */
export function form(m: Mason, x: number, y: number, z: number, s: number, tint: number) {
  turned(m, x, y, z, [[0, 0.32 * s], [0.03 * s, 0.32 * s], [0.06 * s, 0.05 * s], [0.62 * s, 0.05 * s], [0.62 * s, 0.24 * s], [0.8 * s, 0.27 * s], [1.02 * s, 0.17 * s], [1.3 * s, 0.25 * s], [1.46 * s, 0.2 * s], [1.54 * s, 0.07 * s], [1.64 * s, 0.07 * s], [1.67 * s, 0.03 * s]], 12, { tex: 'cloth', tint, solid: 'cloth' });
  for (const q of [-1, 1]) tube(m, [[x + q * 0.09 * s, y + 1.52 * s, z], [x + q * 0.16 * s, y + 1.3 * s, z + 0.24 * s], [x + q * 0.15 * s, y + 0.86 * s, z + 0.26 * s]], 0.014 * s, deco({ tint: 0xe9c46a }), { n: 4 });
}
/** Somebody's window in among the racks, with the lamp lit: a frame, four panes, half a curtain and whatever stands on the sill. Bottom middle at (x,y,z). */
export function lit(m: Mason, x: number, y: number, z: number, yaw: number, tint: number, o: { w?: number; h?: number; reach?: number } = {}) {
  const w = o.w ?? 1.5,
    h = o.h ?? 1.9,
    bar = deco({ ...wood, foot: 0, tint: 0xd8b98a });
  m.at(x, y, z, yaw, () => {
    m.box(0, 0, 0.1, w, h, 0.2, deco({ ...wood, foot: 0, tint: 0x5a4028 }), 'n');
    m.quad([-w / 2 + 0.1, 0.1, 0.215], [w / 2 - 0.1, 0.1, 0.215], [w / 2 - 0.1, h - 0.1, 0.215], [-w / 2 + 0.1, h - 0.1, 0.215], { tint: 0xffc874, glow: 1, solid: false, cell: 99 });
    for (const s of [-1, 1]) m.box(s * (w / 2 - 0.05), 0, 0.24, 0.12, h, 0.14, bar, 'n');
    for (const v of [h * 0.52, h - 0.1]) m.box(0, v, 0.24, w, 0.08, 0.1, bar, 'n');
    m.box(0, 0.1, 0.24, 0.07, h - 0.2, 0.08, bar, 'ntb');
    m.box(0, -0.08, 0.32, w + 0.3, 0.1, 0.5, bar, 'n');
    m.quad([-w / 2 + 0.12, h * 0.36, 0.232], [-w * 0.06, h * 0.5, 0.232], [-w * 0.06, h - 0.1, 0.232], [-w / 2 + 0.12, h - 0.1, 0.232], { tex: 'cloth', tint, glow: 0.5, solid: false, cell: 3 });
    turned(m, w * 0.28, 0.02, 0.36, [[0, 0.09], [0.2, 0.12], [0.22, 0.1]], 7, deco({ tint: shade(tint, 1.2) }));
    m.lamp(0, h * 0.5, 0.9, hue.lamp, o.reach ?? 7, 1.1);
  });
}
