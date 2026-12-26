/**
 * The Dyeworks: brick cellars under the carding mill, black, lit from the floor by what is in the vats. Red, blue or yellow owns a room
 * (palettes dye.red, dye.blue, dye.yellow; `dyes` has each one's colours) and the other two only turn up as accents. What bears a floor
 * here: brick piers and vaults, iron girders, and duckboards on legs in the wet.
 *
 *   vat         2-16 m wide, 0.8-6 m tall   brick, copper or staves; a rim to walk on, dye that lights the room. Real water: also call r.water; mark 'vat'
 *   vault       any bay, any height         brick piers and flat arches: the roof of a cellar, and the floor of the mill
 *   pier        0.8-3 m thick               a brick pier with a tidemark of whatever got out
 *   bolt        2-4 m wide, any length      a length of cloth hung over a pole, wet; `stiff` is dry and hard as a door (solid)
 *   boltBridge  3-20 m long                 one that has fallen, stiff, across a gap: walk on it
 *   poles       any w x d                   the drying loft: rails and hooks under a roof, to hang bolts on and swing from; `posts` for a yard
 *   gutter      any line                    a channel in the floor with dye running in it; lights its own edges
 *   duckboards  any line                    slats on short legs over the wet
 *   pipe        any line                    copper, flanged; `valve` adds a wheel, `drip` a drop and a stain
 *   kettle      1.5-4 m                     copper still on a brick firebox with a glow in its door
 *   wheel       3-14 m                      undershot wheel on its frame (draw the turning one in `live`)
 *   sluice      1.5-4 m wide                gate in a frame with a rack and a wheel; `open` 0..1
 *   hanks       any length                  skeins in the three colours on a rail
 *   waxCurtain  any w x h                   resist wax run down a wall or a curtain and set; dye won't pass
 *   waxColumn   0.6-3 m thick               the same, all the way down
 *   floorGrate  1-6 m                       iron grating with light coming up through it
 *   crane       3-8 m tall                  chain hoist on a wall arm, hook at the height you say
 *   paddle      2-5 m                       a stirrer standing in its vat, or fallen
 *   jars        1-5 m                       shelf of pigment jars, lids off
 *   bales       2-4 m                       cloth waiting its turn, still white
 *   steps       any                         worn brick stairs with iron nosing
 *   nook        2-5 m                       a cluster to scatter: 'jars', 'barrels', 'hanks', 'tools'
 *
 * Coats: `floor` (wet cobble), `dry`, `wall` (tidemarked), `brick`, `copper`, `wood`, `iron`; `bears` for world/kits/bearers.ts.
 * Textures: vatbrick tidemark wetcobble stainedcopper dyed runwax kermes stave swatches. See them: tools/underloom/kit-sheet.mjs dye pieces
 */
import { beam, chance, deco, dist, drape, mixP, pick, ring, sag, shade, spline, tau, tilted, tube, turned, type Coat, type Kit, type Mason, type P } from './line';
import type { Bearer } from './bearers';
import { lamp, stair } from './common';
export { deco, shade } from './line';

export type Dye = 'red' | 'blue' | 'yellow';
/** `liquid` in the vat, `glow` what it throws up the walls, `cloth` dyed in it, `stain` what it leaves. */
export const dyes: Record<Dye, { liquid: number; glow: number; cloth: number; stain: number }> = {
  red: { liquid: 0xc4442c, glow: 0xff7a4c, cloth: 0xb0503e, stain: 0x7a3a30 },
  blue: { liquid: 0x2f6fae, glow: 0x5aa6ff, cloth: 0x52789e, stain: 0x35506e },
  yellow: { liquid: 0xc99f2c, glow: 0xffd45c, cloth: 0xbca04e, stain: 0x806c38 },
};
export const hue = { brick: 0x9a7f74, soot: 0x6e6260, copper: 0xb08468, iron: 0x6a6664, wood: 0x8a7866, wax: 0xe8dcbc, lamp: 0xffbf80, white: 0xd8d0c4 };
export const floor: Coat = { tex: 'wetcobble', tint: 0x8d8480, solid: 'stone', foot: 0 };
export const dry: Coat = { tex: 'vatbrick', tint: 0x9a8a80, solid: 'stone', foot: 0 };
export const wall: Coat = { tex: 'tidemark', tint: 0xa0948c, solid: 'stone', foot: 0.3 };
export const brick: Coat = { tex: 'vatbrick', tint: hue.brick, solid: 'stone', foot: 0.3 };
export const copper: Coat = { tex: 'stainedcopper', tint: hue.copper, solid: 'metal', foot: 0.2 };
export const wood: Coat = { tex: 'stave', tint: hue.wood, solid: 'wood', foot: 0.2 };
export const iron: Coat = { tex: 'girder', tint: hue.iron, solid: 'metal', foot: 0 };
export const bears: Bearer = { wood: { tex: 'blackoak', tint: 0x8a7c72, solid: 'wood' }, iron, rope: { tex: 'twist', tint: 0x8f8478, solid: false } };
const ironwork: Coat = { tex: 'iron', tint: 0x6a6460, cell: 99, solid: false };

/** Foot middle at (x,y,z). The liquid is `down` below the rim. The rim is walkable: its width is `rim`. */
export function vat(m: Mason, r: Kit | null, x: number, y: number, z: number, w: number, h: number, o: { dye?: Dye | number; kind?: 'brick' | 'copper' | 'stave'; down?: number; rim?: number; lit?: number; n?: number; dry?: boolean } = {}) {
  const kind = o.kind ?? 'brick',
    R = w / 2,
    rim = o.rim ?? (kind === 'brick' ? Math.max(0.6, w * 0.07) : 0.24),
    n = o.n ?? (w > 7 ? 20 : w > 3 ? 14 : 10),
    down = o.down ?? Math.min(0.5, h * 0.2),
    c: Coat = kind === 'copper' ? copper : kind === 'stave' ? wood : brick,
    d = typeof o.dye === 'number' ? { liquid: o.dye, glow: o.dye, cloth: o.dye, stain: o.dye } : dyes[o.dye ?? 'red'],
    bulge = kind === 'copper' ? 0.94 : kind === 'stave' ? 0.93 : 1.05,
    cell = w > 4 ? 2.5 : 99;
  // Outside, rim, inside.
  turned(m, x, y, z, [[0, R * bulge], [h * 0.5, kind === 'stave' ? R * 1.02 : R * (1 + bulge) * 0.5], [h - 0.14, R]], n, { ...c, cell }, { caps: false });
  const rc: Coat = kind === 'brick' ? { tex: 'slab', tint: 0xa89a90, solid: 'stone' } : { ...c, tint: shade(c.tint!, 1.25) };
  turned(m, x, y + h - 0.14, z, [[0, R + 0.06], [0.14, R + 0.06], [0.14, R - rim]], n, { ...rc, cell: cell === 99 ? 99 : 2, foot: 0 }, { caps: false });
  turned(m, x, y, z, [[o.dry ? 0.1 : h - down - 0.5, R - rim], [h, R - rim]], n, { ...c, tint: d.stain, foot: 0, cell }, { inner: true, caps: false });
  // A worn wet edge you can see from the floor.
  turned(m, x, y + h, z, [[0.006, R - rim + 0.12], [0.012, R - rim]], n, deco({ tint: shade(d.liquid, 1.3), glow: 0.5 }), { caps: false });
  if (kind !== 'brick') for (const t of [0.16, 0.8]) turned(m, x, y + h * t, z, [[0, R * (t < 0.5 ? (1 + bulge * 1.02) * 0.503 : 1.012) + 0.02], [Math.min(0.2, h * 0.07), R * (t < 0.5 ? (1 + bulge * 1.02) * 0.505 : 1.012) + 0.02]], n, deco({ ...ironwork }), { caps: false });
  else for (let i = 0; i < Math.round(w * 1.2); i++) {
    // Runs down the outside where it was stirred too hard.
    // In the middle of a side and leaning with it; bricks that have drunk dye, so darker than the rest and never lighter.
    const q = chance(m, x, y, z, 121 + i),
      a = ((Math.floor(q() * n) + 0.5) / n) * tau,
      l = h * (0.25 + q() * 0.6),
      ww = 0.1 + q() * 0.2,
      out = R * Math.cos(Math.PI / n) + 0.022 + i * 0.004,
      foot = (R * (bulge - 1) * l) / (h - 0.14);
    m.at(x + Math.sin(a) * out, y + h - 0.14 - l, z + Math.cos(a) * out, a, () =>
      m.poly([[-ww * 0.25, 0, foot], [ww * 0.25, 0, foot], [ww * 0.8, l * 0.55, foot * 0.45], [ww, l, 0], [-ww, l, 0], [-ww * 0.7, l * 0.6, foot * 0.4]], deco({ ...c, tint: shade(d.stain, 0.75 + q() * 0.45), foot: 0, cell: 99 })));
  }
  if (o.dry) return;
  const Y = y + h - down,
    lit = o.lit ?? 1;
  m.poly(Array.from({ length: n }, (_, i): P => [x + Math.sin((i / n) * tau) * (R - rim), Y, z + Math.cos((i / n) * tau) * (R - rim)]), { tint: d.liquid, glow: 0.35 + 0.5 * lit, cell: 3, solid: false });
  // Froth and light patches, going round.
  for (let i = 0; i < 3; i++) {
    const q = (R - rim) * (0.34 + i * 0.24);
    turned(m, x, Y, z, [[0.012 + i * 0.003, q], [0.014 + i * 0.003, q * 0.93]], n, deco({ tint: shade(d.liquid, 1.6), glow: 0.6 * lit }), { caps: false, turn: i });
  }
  if (lit > 0) {
    m.lamp(x, Y + 1.2 + w * 0.08, z, d.glow, 6 + w * 1.5, 1.7 * lit);
    r?.halo?.(x, Y + 0.4, z, d.glow, w * 1.3, 0.24 * lit, 0.1);
  }
  r?.mark?.('vat', x, Y, z, R - rim);
}
/** `cols` by `rows` bays of `bay` metres round (x,z); piers stand on y, the crown is y+h. The two outer rows of piers can be left to walls. */
export function vault(m: Mason, x: number, y: number, z: number, cols: number, rows: number, bay: number, h: number, o: { pier?: number; edge?: boolean; tint?: number; ribs?: boolean } = {}) {
  const t = o.pier ?? Math.max(0.9, bay * 0.16),
    rise = Math.min(h * 0.4, bay * 0.42),
    spring = y + h - rise,
    c: Coat = { ...brick, tint: o.tint ?? shade(hue.brick, 0.84), foot: 0, cell: 3, solid: 'stone' },
    n = 6,
    X = (i: number) => x + (i - cols / 2) * bay,
    Z = (j: number) => z + (j - rows / 2) * bay,
    f = (a: number) => Math.sqrt(Math.max(0, 1 - a * a));
  for (let i = 0; i <= cols; i++) for (let j = 0; j <= rows; j++) {
    const edge = i === 0 || j === 0 || i === cols || j === rows;
    if (edge && !(o.edge ?? false)) continue;
    pier(m, X(i), y, Z(j), t, spring - y);
  }
  // Groined: each cell of a bay is the lower of two barrels.
  const H = (u: number, v: number) => spring + rise * Math.max(f(u), f(v));
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const cx = X(i) + bay / 2,
      cz = Z(j) + bay / 2,
      p = (a: number, b: number): P => {
        const u = (a / n) * 2 - 1,
          v = (b / n) * 2 - 1;
        return [cx + (u * bay) / 2, H(u, v), cz + (v * bay) / 2];
      };
    for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) {
      const q = [p(a, b), p(a + 1, b), p(a + 1, b + 1), p(a, b + 1)] as const;
      m.quad(q[0], q[1], q[2], q[3], { ...c, tint: shade(c.tint!, 0.8 + 0.25 * (((a + b) % 2) * 0.3 + 0.5)) }, [[a, b], [a + 1, b], [a + 1, b + 1], [a, b + 1]].map(([s, w]) => [(s / n) * (bay / 2), (w / n) * (bay / 2)] as [number, number]));
    }
    if (o.ribs ?? true) for (const s of [1, -1]) tube(m, Array.from({ length: 9 }, (_, k): P => {
      const u = (k / 8) * 2 - 1;
      return [cx + (u * bay) / 2, H(u, u) - 0.02, cz + (s * u * bay) / 2];
    }), 0.13, deco({ ...c, tint: shade(c.tint!, 1.35) }), { n: 5, caps: false });
  }
}
export function pier(m: Mason, x: number, y: number, z: number, t: number, h: number, o: { stain?: Dye; high?: number; coat?: Coat } = {}) {
  const c: Coat = { ...brick, cell: 2.5, ...o.coat },
    own = c.tint!;
  m.box(x, y, z, t * 1.24, Math.min(0.7, h * 0.12), t * 1.24, { ...c, tint: shade(own, 0.9) }, 'b');
  m.box(x, y, z, t, h, t, c, 'tb');
  m.box(x, y + h - 0.5, z, t * 1.14, 0.2, t * 1.14, { ...c, foot: 0, tint: shade(own, 1.2) });
  m.box(x, y + h - 0.3, z, t * 1.3, 0.3, t * 1.3, { ...c, foot: 0 });
  if (o.stain) m.box(x, y, z, t + 0.02, o.high ?? h * 0.3, t + 0.02, { ...c, tint: dyes[o.stain].stain, solid: false }, 'tb');
}
/** Hung over a pole whose middle is (x,y,z) and that runs along the yaw's x; it hangs `long` down in front, less behind. */
export function bolt(m: Mason, x: number, y: number, z: number, w: number, long: number, o: { yaw?: number; dye?: Dye | number; stiff?: boolean; pole?: boolean; back?: number; wet?: boolean; tint?: number } = {}) {
  const r = chance(m, x, y, z, 131),
    tint = o.tint ?? (typeof o.dye === 'number' ? o.dye : dyes[o.dye ?? 'red'].cloth),
    back = o.back ?? long * (0.5 + r() * 0.4),
    p1 = r() * 6,
    total = long + back,
    R = 0.14,
    nv = Math.max(6, Math.round(total / 2)),
    // One row of it always lies on the pole, or it hangs under it in the air.
    top = Math.max(1, Math.min(nv - 1, Math.round((nv * long) / total))),
    deep = o.stiff ? 0.1 : 0.2;
  m.at(x, y, z, o.yaw ?? 0, () => {
    drape(m, Math.max(3, Math.round(w / 0.8)), nv, (u, v) => {
      const s = v * nv <= top ? (long * v * nv) / top : long + (back * (v * nv - top)) / (nv - top), // from the front hem up, over, and down behind
        dn = s < long ? long - s : s - long,
        side = s < long ? 1 : -1,
        k = Math.min(1, dn / 3),
        X = (u - 0.5) * w * (1 - 0.06 * k) + Math.sin(dn * 0.7 + p1) * 0.05;
      return [X, R - dn, side * (R + 0.03 + Math.sin(u * 9 + p1 + dn * 0.12) * deep * k)];
    }, { tex: 'dyed', tint, solid: o.stiff ? 'wood' : 'cloth', cell: 3, sway: !o.stiff && !o.wet }, { wide: w, high: total });
    // The hem, darker where it drips.
    m.quad([-w * 0.47, R - long - 0.02, R + 0.06], [w * 0.47, R - long - 0.02, R + 0.06], [w * 0.47, R - long + 0.5, R + 0.06], [-w * 0.47, R - long + 0.5, R + 0.06], deco({ tex: 'dyed', tint: shade(tint, 0.6), double: true }));
    if (o.pole ?? true) (m.bar([-w / 2 - 0.5, 0, 0], [w / 2 + 0.5, 0, 0], R * 0.8, { ...bears.wood, cell: 99 }, 7), m.hold([-w / 2 - 0.5, 0, 0], [w / 2 + 0.5, 0, 0], 'cable'));
  });
}
/** Its top runs a -> b with a wave in it. */
export function boltBridge(m: Mason, a: P, b: P, w: number, o: { dye?: Dye; tint?: number; sag?: number } = {}) {
  const long = dist(a, b),
    n = Math.max(3, Math.round(long / 1.4)),
    tint = o.tint ?? dyes[o.dye ?? 'red'].cloth,
    yaw = Math.atan2(b[0] - a[0], b[2] - a[2]),
    [sx, sz] = [Math.cos(yaw), -Math.sin(yaw)],
    c: Coat = { tex: 'dyed', tint, solid: 'wood', cell: 3, foot: 0 },
    at = (i: number, s: number, dy: number): P => {
      const p = mixP(a, b, i / n);
      return [p[0] + (sx * s * w) / 2, p[1] - (o.sag ?? 0) * Math.sin((i / n) * Math.PI) + Math.sin(i * 1.7) * 0.05 + dy + Math.abs(s) * 0.03, p[2] + (sz * s * w) / 2];
    };
  for (let i = 0; i < n; i++) {
    const v = [(i * long) / n / 3, ((i + 1) * long) / n / 3];
    m.quad(at(i, -1, 0), at(i + 1, -1, 0), at(i + 1, 1, 0), at(i, 1, 0), c, [[w / 3, v[0]], [w / 3, v[1]], [0, v[1]], [0, v[0]]]);
    m.quad(at(i, 1, -0.16), at(i + 1, 1, -0.16), at(i + 1, -1, -0.16), at(i, -1, -0.16), { ...c, tint: shade(tint, 0.7) }, [[0, v[0]], [0, v[1]], [w / 3, v[1]], [w / 3, v[0]]]);
    for (const s of [-1, 1]) m.quad(...((s < 0 ? [at(i, s, -0.16), at(i + 1, s, -0.16), at(i + 1, s, 0), at(i, s, 0)] : [at(i + 1, s, -0.16), at(i, s, -0.16), at(i, s, 0), at(i + 1, s, 0)]) as [P, P, P, P]), { ...c, tint: shade(tint, 1.5) });
  }
}
/** Rails along x at y, every `every` metres of d, hung from hooks that go `up`. Out of doors give `posts`, the height of the ground: a frame to hang from. */
export function poles(m: Mason, x: number, y: number, z: number, w: number, d: number, o: { every?: number; up?: number; hold?: boolean; posts?: number } = {}) {
  const n = Math.max(1, Math.round(d / (o.every ?? 3))),
    top = y + (o.up ?? 2),
    deep = d / 2 + 0.7;
  if (o.posts !== undefined)
    for (const s of [-0.4, 0, 0.4]) {
      const X = x + s * w,
        c: Coat = { ...bears.wood, cell: 4 };
      beam(m, [X, top + 0.12, z - deep], [X, top + 0.12, z + deep], 0.24, 0.3, c);
      for (const e of [-1, 1]) {
        const Z = z + e * (deep - 0.3);
        beam(m, [X, o.posts - 0.3, Z], [X, top, Z], 0.28, 0.28, c);
        // A brace, so it looks as if it would stand up to a wet cloth in a wind.
        beam(m, [X, top - 1.5, Z - e * 0.1], [X, top + 0.02, Z - e * 1.5], 0.16, 0.16, deco(c));
      }
    }
  for (let i = 0; i <= n; i++) {
    const Z = z + (i / n - 0.5) * d;
    m.bar([x - w / 2, y, Z], [x + w / 2, y, Z], 0.11, { ...bears.wood, cell: 4 }, 7);
    if (o.hold ?? true) m.hold([x - w / 2, y, Z], [x + w / 2, y, Z], 'cable');
    for (const s of [-0.4, 0, 0.4]) {
      m.bar([x + s * w, y + 0.12, Z], [x + s * w, y + (o.up ?? 2), Z], 0.035, ironwork, 5);
      m.at(x + s * w, y, Z, Math.PI / 2, () => tube(m, ring(0, 0, 0, 0.17, { up: true, n: 8 }), 0.035, ironwork, { n: 4, caps: false }));
    }
  }
}
/** Channel along floor points: its water lies `down` below them. Leave the floor out under it, or let it stand a hand proud (`kerb`). */
export function gutter(m: Mason, r: Kit | null, pts: P[], w: number, o: { dye?: Dye; kerb?: number; lit?: number; tint?: number; stone?: number } = {}) {
  const own = dyes[o.dye ?? 'red'],
    d = o.tint ? { ...own, liquid: o.tint } : own,
    k = o.kerb ?? 0.12,
    lit = o.lit ?? 1;
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1], pts[i]],
      long = dist(a, b),
      yaw = Math.atan2(b[0] - a[0], b[2] - a[2]);
    // Every other length a hair higher: their ends lie over each other at a corner.
    m.at(a[0], a[1] + (i % 2) * 0.006, a[2], yaw, () => {
      const e: Coat = { tex: 'slab', tint: o.stone ?? 0x8f847c, solid: 'stone', foot: 0, cell: 3 },
        dy = b[1] - a[1];
      for (const s of [-1, 1]) beam(m, [s * (w / 2 + 0.16), k / 2 - 0.1, -0.05], [s * (w / 2 + 0.16), dy + k / 2 - 0.1, long + 0.05], 0.34, k + 0.2, e, 'b');
      m.quad([-w / 2, k * 0.3, 0], [-w / 2, dy + k * 0.3, long], [w / 2, dy + k * 0.3, long], [w / 2, k * 0.3, 0], { tint: d.liquid, glow: o.tint ? 0.95 : 0.3 + 0.5 * lit, solid: 'stone', cell: 3 });
      // Light threads that show which way it runs.
      for (let q = 0; q < long / 1.6; q++) {
        const t = (q + ((q * 7) % 5) * 0.14) * 1.6,
          X = (((q * 13) % 7) / 7 - 0.43) * w * 0.8;
        if (t + 1 < long) m.quad([X - 0.03, k * 0.3 + 0.01 + (dy * t) / long, t], [X - 0.01, k * 0.3 + 0.01 + (dy * (t + 1)) / long, t + 1], [X + 0.02, k * 0.3 + 0.01 + (dy * (t + 1)) / long, t + 1], [X + 0.04, k * 0.3 + 0.01 + (dy * t) / long, t], deco({ tint: shade(d.liquid, o.tint ? 1.25 : 1.7), glow: o.tint ? 1 : 0.6 }));
      }
      if (lit) for (let q = 0; q < Math.max(1, Math.round(long / 7)); q++) m.lamp(0, 0.7 + (dy * (q + 0.5) * 7) / long, Math.min(long * 0.5, 3.5) + q * 7, d.glow, 5 + w, 0.9 * lit);
    });
  }
  if (lit && pts.length) r?.mark?.('gutter', ...pts[0]);
}
export function duckboards(m: Mason, pts: P[], w = 1.6, o: { h?: number; miss?: number } = {}) {
  const h = o.h ?? 0.3,
    c: Coat = { tex: 'plank', tint: 0x9c8c7a, solid: 'wood', cell: 99, foot: 0 };
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1], pts[i]],
      long = dist(a, b),
      n = Math.round(long / 0.32),
      r = chance(m, ...a, 137);
    m.at(a[0], a[1], a[2], Math.atan2(b[0] - a[0], b[2] - a[2]), () => {
      const dy = (b[1] - a[1]) / long;
      for (const s of [-1, 1]) {
        beam(m, [s * w * 0.36, h - 0.14, 0], [s * w * 0.36, h - 0.14 + dy * long, long], 0.1, 0.14, deco(bears.wood));
        for (let t = 0.3; t < long; t += 1.7) m.box(s * w * 0.36, dy * t - 0.05, t, 0.12, h - 0.1, 0.12, deco(bears.wood), 't');
      }
      // One thing to stand on, many slats to look at.
      m.clip(0, h - 0.1, long / 2, w, 0.1, long, 'wood');
      for (let k = 0; k < n; k++) if (r() > (o.miss ?? 0.05)) m.box((r() - 0.5) * 0.08, h - 0.07 + (i % 2) * 0.012 + dy * (k + 0.5) * 0.32, (k + 0.5) * (long / n), w, 0.07, 0.24, { ...c, solid: false, glow: 0.12, tint: shade(c.tint!, 0.84 + r() * 0.4) }, 'b');
    });
  }
}
export function pipe(m: Mason, pts: P[], rad: number, o: { valve?: number; drip?: Dye; tint?: number; solid?: boolean; flange?: number; hang?: number } = {}) {
  const c: Coat = { ...copper, tint: o.tint ?? hue.copper, cell: 3, foot: 0, solid: (o.solid ?? rad > 0.18) ? 'metal' : false };
  tube(m, pts, rad, c, { n: rad > 0.5 ? 12 : 8 });
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i],
      q = pts[i ? i - 1 : 1],
      l = dist(p, q) || 1;
    // Flange at each joint.
    const d: P = [(q[0] - p[0]) / l, (q[1] - p[1]) / l, (q[2] - p[2]) / l],
      s = (k: number): P => [p[0] + d[0] * k, p[1] + d[1] * k, p[2] + d[2] * k];
    m.bar(s(rad * 0.5), s(rad * 0.9), rad * 1.36, deco({ ...c, tint: shade(c.tint!, 1.25) }), rad > 0.5 ? 12 : 8);
  }
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1], pts[i]],
      l = dist(a, b);
    if (o.hang && Math.abs(a[1] - b[1]) < l * 0.3) for (let t = 2; t < l - 1; t += 5) {
      const p = mixP(a, b, t / l);
      m.bar([p[0], p[1] + rad, p[2]], [p[0], p[1] + o.hang, p[2]], 0.03, ironwork, 4);
      m.bar(mixP(a, b, (t - 0.06) / l), mixP(a, b, (t + 0.06) / l), rad * 1.12, ironwork, 8);
    }
  }
  if (o.valve !== undefined) {
    const p = mixP(pts[o.valve], pts[o.valve + 1], 0.5);
    turned(m, p[0], p[1] + rad * 0.8, p[2], [[0, rad * 0.5], [rad * 0.8, rad * 0.4], [rad * 1.5, 0.05], [rad * 2.2, 0.05]], 7, deco({ ...copper, tint: 0xc8a070 }));
    tube(m, ring(p[0], p[1] + rad * 3, p[2], Math.max(0.24, rad * 1.1), { n: 12 }), 0.045, deco({ tex: 'iron', tint: 0xa05040 }), { n: 5, caps: false });
    for (const a of [0, 1.57]) m.bar([p[0] - Math.cos(a) * Math.max(0.24, rad * 1.1), p[1] + rad * 3, p[2] - Math.sin(a) * Math.max(0.24, rad * 1.1)], [p[0] + Math.cos(a) * Math.max(0.24, rad * 1.1), p[1] + rad * 3, p[2] + Math.sin(a) * Math.max(0.24, rad * 1.1)], 0.03, deco({ tex: 'iron', tint: 0xa05040 }), 4);
  }
  if (o.drip) {
    const e = pts[pts.length - 1],
      d = dyes[o.drip];
    turned(m, e[0], e[1] - 0.24, e[2], [[0, 0.01], [0.07, 0.06], [0.2, 0.01]], 6, deco({ tint: d.liquid, glow: 0.6 }));
  }
}
export function kettle(m: Mason, r: Kit | null, x: number, y: number, z: number, w: number, o: { yaw?: number; pipe?: P; lit?: boolean } = {}) {
  const R = w / 2,
    b = w * 0.42;
  m.at(x, y, z, o.yaw ?? 0, () => {
    m.box(0, 0, 0, w * 1.16, b, w * 1.16, { ...brick, cell: 2 }, 'b');
    m.box(0, b, 0, w * 1.24, 0.12, w * 1.24, { tex: 'slab', tint: 0x9a8e84, solid: 'stone', cell: 99 });
    // The fire's door.
    m.quad([-w * 0.22, b * 0.16, w * 0.59], [w * 0.22, b * 0.16, w * 0.59], [w * 0.22, b * 0.72, w * 0.59], [-w * 0.22, b * 0.72, w * 0.59], deco({ tint: (o.lit ?? true) ? 0xff9a4a : 0x1a1412, glow: (o.lit ?? true) ? 0.95 : 0 }));
    for (let i = 0; i < 5; i++) m.bar([(i / 4 - 0.5) * w * 0.42, b * 0.14, w * 0.61], [(i / 4 - 0.5) * w * 0.42, b * 0.74, w * 0.61], 0.03, ironwork, 4);
    if (o.lit ?? true) (m.lamp(0, b * 0.6, w * 0.95, 0xff9a50, 4 + w * 1.6, 1.5), r?.halo?.(0, b * 0.45, w * 0.7, 0xff9a50, w * 0.7, 0.4, 0.5));
    turned(m, 0, b + 0.1, 0, [[0, R * 0.86], [w * 0.2, R], [w * 0.42, R * 0.96], [w * 0.62, R * 0.7], [w * 0.72, R * 0.34], [w * 0.86, R * 0.26], [w * 0.92, R * 0.34]], 14, { ...copper, cell: 2 });
    for (const t of [0.12, 0.42]) turned(m, 0, b + 0.1 + w * t, 0, [[0, R * 1.0], [0.08, R * 1.02]], 14, deco({ ...copper, tint: 0xd0a07c }), { caps: false });
    if (o.pipe) pipe(m, spline([[0, b + w * 1.0, 0], [0, b + w * 1.24, 0], [o.pipe[0] * 0.5, b + w * 1.3, o.pipe[2] * 0.5], o.pipe], 8), w * 0.07, { tint: 0xb88c6c });
  });
}
/** Axle at (x,y,z) along x; `turn` radians. `solid` false for the one that turns in `live`. */
export function wheel(m: Mason, x: number, y: number, z: number, w: number, o: { yaw?: number; turn?: number; wide?: number; solid?: boolean; frame?: boolean; dye?: Dye } = {}) {
  const R = w / 2,
    wide = o.wide ?? w * 0.22,
    n = Math.max(8, Math.round(w * 2)),
    c: Coat = { ...bears.wood, tint: 0x8d7d6e, solid: (o.solid ?? true) ? 'wood' : false, cell: 99 };
  m.at(x, y, z, o.yaw ?? 0, () => {
    tilted(m, 0, 0, 0, 0, o.turn ?? 0, 0, () => {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * tau,
          b = ((i + 1) / n) * tau,
          p = (t: number, q: number, X: number): P => [X, Math.cos(t) * q, Math.sin(t) * q];
        for (const s of [-1, 1]) beam(m, p(a, R * 0.86, (s * wide) / 2), p(b, R * 0.86, (s * wide) / 2), R * 0.1, 0.12, { ...c, solid: false });
        m.quad(p(a, R * 0.8, -wide / 2), p(a, R * 0.8, wide / 2), p(a + 0.12, R, wide / 2), p(a + 0.12, R, -wide / 2), { ...c, double: true, tint: o.dye ? dyes[o.dye].stain : c.tint });
        if (i % 2 === 0) for (const s of [-1, 1]) m.bar([(s * wide) / 2, 0, 0], p(a, R * 0.86, (s * wide) / 2), R * 0.03 + 0.03, { ...c, solid: false }, 5);
      }
      m.bar([-wide * 0.8, 0, 0], [wide * 0.8, 0, 0], R * 0.09 + 0.05, { ...ironwork, solid: (o.solid ?? true) ? 'metal' : false }, 8);
    });
    if (o.frame ?? true) for (const s of [-1, 1]) for (const f of [-1, 1]) beam(m, [s * wide * 0.78, -R - 0.2, f * R * 0.7], [s * wide * 0.78, 0.1, f * 0.1], 0.3, 0.3, { ...bears.wood, cell: 4 });
  });
}
export function sluice(m: Mason, x: number, y: number, z: number, w: number, h: number, o: { yaw?: number; open?: number; dye?: Dye; gate?: boolean } = {}) {
  const up = (o.open ?? 0) * h * 0.86;
  m.at(x, y, z, o.yaw ?? 0, () => {
    for (const s of [-1, 1]) m.box(s * (w / 2 + 0.2), 0, 0, 0.4, h * 2.1, 0.5, { ...bears.wood, cell: 4 });
    m.box(0, h * 2.1, 0, w + 1.1, 0.42, 0.6, { ...bears.wood, cell: 4 });
    if (o.gate ?? true) {
      m.box(0, up, 0, w, h, 0.18, { ...wood, tint: o.dye ? dyes[o.dye].cloth : hue.wood, cell: 2 });
      for (const t of [0.12, 0.8]) m.box(0, up + h * t, 0, w - 0.04, 0.14, 0.26, ironwork);
      for (const s of [-0.24, 0.24]) m.box(s * w, up + h, 0, 0.12, h * 1.1 - up, 0.12, ironwork);
    }
    tube(m, ring(0, h * 1.6, 0.46, 0.5, { up: true, n: 14 }), 0.06, deco({ tex: 'iron', tint: 0xa05040 }), { n: 5, caps: false });
    for (const a of [0, 1.05, 2.1]) m.bar([Math.sin(a) * 0.5, h * 1.6 + Math.cos(a) * 0.5, 0.46], [-Math.sin(a) * 0.5, h * 1.6 - Math.cos(a) * 0.5, 0.46], 0.035, deco({ tex: 'iron', tint: 0xa05040 }), 4);
    m.bar([0, h * 1.6, -0.1], [0, h * 1.6, 0.5], 0.07, ironwork, 6);
    m.box(0, h * 1.44, 0, w + 0.3, 0.3, 0.3, { ...bears.wood, cell: 99, solid: false });
  });
}
/** Skeins over a rail from a to b. */
export function hanks(m: Mason, a: P, b: P, o: { long?: number; each?: number; dyes?: readonly Dye[]; rail?: boolean } = {}) {
  const n = Math.max(1, Math.round(dist(a, b) / (o.each ?? 0.5))),
    r = chance(m, ...a, 139),
    list = o.dyes ?? (['red', 'blue', 'yellow'] as const);
  if (o.rail ?? true) m.bar(a, b, 0.06, { ...bears.wood, cell: 99, solid: false }, 6);
  const yaw = Math.atan2(-(b[2] - a[2]), b[0] - a[0]);
  for (let i = 0; i < n; i++) {
    if (r() < 0.08) continue;
    const p = mixP(a, b, (i + 0.5) / n),
      l = (o.long ?? 1.1) * (0.8 + r() * 0.4),
      tint = shade(dyes[list[Math.floor((i / n) * list.length * 0.999)]].cloth, 0.8 + r() * 0.5);
    m.at(p[0], p[1], p[2], yaw, () => {
      tube(m, [[0, 0.08, 0], [0, -l * 0.3, 0.05], [0, -l * 0.8, 0.04], [0, -l, 0]], (t) => 0.1 + 0.07 * Math.sin(t * Math.PI), deco({ tex: 'skein', uv: 0.6, tint }), { n: 6 });
      tube(m, ring(0, -l * 0.74, 0.04, 0.17, { n: 7 }), 0.02, deco({ tint: shade(tint, 1.7) }), { n: 3, caps: false });
    });
  }
}
/** Against a wall facing +z; its top at y+h. */
export function waxCurtain(m: Mason, x: number, y: number, z: number, w: number, h: number, o: { yaw?: number; solid?: boolean; n?: number; tint?: number } = {}) {
  const r = chance(m, x, y, z, 149),
    n = o.n ?? Math.max(3, Math.round(w / 0.7)),
    c: Coat = { tex: 'runwax', tint: o.tint ?? hue.wax, solid: (o.solid ?? true) ? 'stone' : false, cell: 3 };
  m.at(x, y, z, o.yaw ?? 0, () => {
    for (let i = 0; i < n; i++) {
      const X = ((i + 0.5) / n - 0.5) * w,
        q = (w / n) * (0.55 + r() * 0.35),
        low = i % 3 === 1 ? h * (0.1 + r() * 0.5) : 0;
      tube(m, [[X, h, -0.05], [X + (r() - 0.5) * 0.1, h * 0.6 + low * 0.4, 0.04], [X, low, 0.02]], (t) => q * (0.8 + 0.3 * Math.sin(t * 9 + i) * 0.5 + (low ? 0.25 * t : 0.4 * t * t)), { ...c, tint: shade(c.tint!, 0.86 + r() * 0.24) }, { n: 6 });
    }
    m.quad([-w / 2, h * 0.02, 0.02], [w / 2, h * 0.02, 0.02], [w / 2, h, 0.02], [-w / 2, h, 0.02], { ...c, tint: shade(c.tint!, 0.8) });
  });
}
export function waxColumn(m: Mason, x: number, y: number, z: number, t: number, h: number, o: { tint?: number; broken?: boolean } = {}) {
  const c: Coat = { tex: 'runwax', tint: o.tint ?? hue.wax, solid: 'stone', cell: 3 },
    R = t / 2,
    r = chance(m, x, y, z, 151);
  if (o.broken) {
    turned(m, x, y, z, [[0, R * 1.9], [h * 0.05, R * 1.3], [h * 0.2, R * 0.7], [h * 0.34, R * 0.2]], 9, c);
    turned(m, x, y + h * 0.55, z, [[0, R * 0.12], [h * 0.16, R * 0.6], [h * 0.36, R * 1.1], [h * 0.45, R * 1.9]], 9, c);
  } else turned(m, x, y, z, [[0, R * 1.9], [h * 0.05, R * 1.3], [h * 0.25, R * 0.95], [h * 0.5, R * 0.8], [h * 0.8, R * 1.05], [h * 0.95, R * 1.4], [h, R * 2]], 9, c);
  for (let i = 0; i < 5; i++) {
    const a = r() * tau;
    if (!o.broken) tube(m, [[x + Math.sin(a) * R * 1.3, y + h * 0.96, z + Math.cos(a) * R * 1.3], [x + Math.sin(a) * R * 1.02, y + h * 0.6, z + Math.cos(a) * R * 1.02], [x + Math.sin(a) * R * 0.95, y + h * (0.1 + r() * 0.3), z + Math.cos(a) * R * 0.95]], (q) => R * (0.16 + 0.12 * q), deco({ ...c, tint: shade(c.tint!, 1.12) }), { n: 5 });
  }
}
/** Lying in the floor; the light under it is part of it. */
export function floorGrate(m: Mason, r: Kit | null, x: number, y: number, z: number, w: number, d: number, o: { color?: number; power?: number; yaw?: number; out?: boolean } = {}) {
  const color = o.color ?? dyes.red.glow;
  m.at(x, y, z, o.yaw ?? 0, () => {
    m.quad([-w / 2, 0.015, d / 2], [w / 2, 0.015, d / 2], [w / 2, 0.015, -d / 2], [-w / 2, 0.015, -d / 2], { ...(o.out ? { tint: 0x2c2428, glow: 0.3 } : { tint: color, glow: 0.8 }), cell: 3, solid: 'grate' });
    m.quad([-w / 2, 0.05, d / 2], [w / 2, 0.05, d / 2], [w / 2, 0.05, -d / 2], [-w / 2, 0.05, -d / 2], { tex: 'grate', tint: o.out ? 0x6a6e70 : 0x4a4442, cell: 3, solid: 'grate' });
    for (const [a, b] of [[[-1, 1], [1, 1]], [[1, 1], [1, -1]], [[1, -1], [-1, -1]], [[-1, -1], [-1, 1]]]) beam(m, [(a[0] * w) / 2, 0.04, (a[1] * d) / 2], [(b[0] * w) / 2, 0.04, (b[1] * d) / 2], 0.18, 0.12, deco(ironwork));
    // `out`: whatever shone under it has run off. The same iron, so that a room can go from one to the other in front of one's eyes.
    if (o.out) return;
    m.lamp(0, 1, 0, color, 6 + Math.max(w, d), o.power ?? 1.3);
    r?.halo?.(0, 0.5, 0, color, Math.max(w, d) * 1.1, 0.2, 0.15);
  });
}
/** Foot of its post at (x,y,z), arm out along +z; the hook hangs `drop` below the arm. */
export function crane(m: Mason, x: number, y: number, z: number, h: number, o: { yaw?: number; arm?: number; drop?: number; load?: 'vat' | 'bale' | 'none' } = {}) {
  const arm = o.arm ?? h * 0.7,
    drop = o.drop ?? h * 0.4,
    c: Coat = { ...iron, cell: 3 };
  m.at(x, y, z, o.yaw ?? 0, () => {
    m.box(0, 0, 0, 0.36, h, 0.36, c);
    for (const t of [0.12, 0.86]) m.box(0, h * t, -0.2, 0.7, 0.26, 0.5, { ...c, tint: shade(hue.iron, 1.3) });
    beam(m, [0, h - 0.2, 0], [0, h - 0.2, arm], 0.26, 0.36, c);
    beam(m, [0, h * 0.5, 0.1], [0, h - 0.36, arm * 0.7], 0.16, 0.2, deco(c));
    turned(m, 0, h - 0.66, arm * 0.94, [[0, 0.12], [0.12, 0.3], [0.24, 0.12]], 10, deco(ironwork));
    const n = Math.round(drop / 0.24);
    for (let i = 0; i < n; i++) m.box(0, h - 0.7 - (i + 1) * (drop / n), arm * 0.94, i % 2 ? 0.05 : 0.14, (drop / n) * 1.2, i % 2 ? 0.14 : 0.05, ironwork);
    m.hold([0, h - 0.7, arm * 0.94], [0, h - 0.7 - drop, arm * 0.94], 'pole');
    const Y = h - 0.7 - drop;
    tube(m, spline([[0, Y, arm * 0.94], [0, Y - 0.3, arm * 0.94], [0, Y - 0.5, arm * 0.94 + 0.2], [0, Y - 0.34, arm * 0.94 + 0.34]], 7), 0.055, ironwork, { n: 5 });
    if (o.load === 'bale') (m.box(0, Y - 1.7, arm * 0.94, 1.5, 1.1, 1.1, { tex: 'dyed', tint: hue.white, solid: 'cloth', cell: 99 }), m.bar([-0.7, Y - 0.6, arm * 0.94], [0, Y - 0.36, arm * 0.94 + 0.2], 0.03, ironwork, 4), m.bar([0.7, Y - 0.6, arm * 0.94], [0, Y - 0.36, arm * 0.94 + 0.2], 0.03, ironwork, 4));
    if (o.load === 'vat') (turned(m, 0, Y - 1.5, arm * 0.94, [[0, 0.5], [0.2, 0.66], [1, 0.7]], 10, { ...copper, cell: 99 }, { caps: 'bottom' }), tube(m, [[-0.7, Y - 0.5, arm * 0.94], [0, Y - 0.36, arm * 0.94 + 0.2], [0.7, Y - 0.5, arm * 0.94]], 0.03, ironwork, { n: 4 }));
  });
}
/** Its blade's foot at (x,y,z), leaning by `lean`. */
export const paddle = (m: Mason, x: number, y: number, z: number, long: number, o: { yaw?: number; lean?: number; dye?: Dye } = {}) =>
  tilted(m, x, y, z, o.yaw ?? 0, o.lean ?? 0.3, 0, () => {
    m.box(0, 0, 0, long * 0.16, long * 0.3, 0.1, { ...bears.wood, tint: dyes[o.dye ?? 'red'].stain, cell: 99 });
    // The shaft runs on down the blade, and two irons hold the one to the other: without them it is a board in the air.
    const R = Math.max(0.07, long * 0.0125);
    m.bar([0, long * 0.04, 0], [0, long, 0], R, { ...bears.wood, tint: 0xa08c78, cell: 99 }, 6, R * 0.8);
    if (long > 2) for (const y of [0.1, 0.24]) m.box(0, long * y, 0, long * 0.161, long * 0.018, R * 2 + 0.04, deco({ ...bears.iron, cell: 99 }));
    if (long > 2) m.hold([0, long * 0.4, 0], [0, long, 0], 'pole');
  });
/** Its back to a wall facing +z. */
export function jars(m: Mason, r: Kit | null, x: number, y: number, z: number, w: number, o: { yaw?: number; rows?: number; dyes?: readonly Dye[]; lit?: boolean } = {}) {
  const rows = o.rows ?? 3,
    c = chance(m, x, y, z, 157),
    list = o.dyes ?? (['red', 'yellow', 'blue'] as const),
    d = 0.5;
  m.at(x, y, z, o.yaw ?? 0, () => {
    for (const s of [-1, 1]) m.box((s * w) / 2, 0, d / 2, 0.1, rows * 0.72 + 0.3, d, { ...bears.wood, cell: 99 }, 'b');
    for (let j = 0; j < rows; j++) {
      m.box(0, 0.2 + j * 0.72, d / 2, w, 0.07, d, { ...bears.wood, cell: 99 });
      const n = Math.round(w / 0.36);
      for (let i = 0; i < n; i++) {
        if (c() < 0.16) continue;
        const k = list[Math.min(list.length - 1, Math.floor((i / n) * list.length + (c() - 0.5) * 0.3))] ?? 'red',
          R = 0.1 + c() * 0.05,
          h = 0.2 + c() * 0.22,
          X = ((i + 0.5) / n - 0.5) * (w - 0.2);
        turned(m, X, 0.27 + j * 0.72, d / 2 + (c() - 0.5) * 0.14, [[0, R * 0.8], [h * 0.3, R], [h * 0.8, R * 0.9], [h, R * 0.7]], 7, deco({ tex: 'plaster', uv: 1, tint: 0xb8aca0, glow: 0.1 }), { cap: deco({ tint: shade(dyes[k].liquid, 1.1), glow: 0.35 }) });
        // The run down its side says what it is.
        m.at(X, 0.27 + j * 0.72, d / 2 + R + 0.05, 0, () => m.quad([-0.02, h * 0.3, 0], [0.03, h * 0.3, 0], [0.04, h, -0.02], [-0.03, h, -0.02], deco({ tint: dyes[k].liquid, glow: 0.2 })));
      }
    }
    if (o.lit) lamp(m, r, 0, rows * 0.72 + 0.9, 0.1, { kind: 'wall', color: hue.lamp, tint: 0x6a5c50, reach: 8 });
  });
}
export function bales(m: Mason, x: number, y: number, z: number, s: number, o: { yaw?: number; tint?: number } = {}) {
  const r = chance(m, x, y, z, 163);
  m.at(x, y, z, o.yaw ?? 0, () => {
    for (const [X, Y, Z, k] of [[-0.3, 0, 0, 1], [0.34, 0, 0.06, 0.9], [0, 0.32, 0.02, 0.95]]) {
      const w = s * 0.58 * k,
        h = s * 0.32,
        d = s * 0.46;
      m.at(X * s, Y * s, Z * s, (r() - 0.5) * 0.2, () => {
        m.box(0, 0, 0, w, h, d, { tex: 'dyed', tint: shade(o.tint ?? hue.white, 0.86 + r() * 0.2), solid: 'cloth', cell: 99 }, 'b');
        for (const q of [-0.28, 0.28]) m.box(q * w, -0.01, 0, 0.07, h + 0.03, d + 0.04, deco({ tex: 'twist', uv: 0.5, tint: 0x8a7a68 }));
      });
    }
  });
}
export const steps = (m: Mason, x: number, y: number, z: number, w: number, rise: number, run: number) => stair(m, x, y, z, w, rise, run, { ...brick, foot: 0 }, { nose: 0xb0a498 });
export function nook(m: Mason, r: Kit | null, x: number, y: number, z: number, kind: 'jars' | 'barrels' | 'hanks' | 'tools', o: { s?: number; yaw?: number; dye?: Dye } = {}) {
  const s = o.s ?? 3,
    c = chance(m, x, y, z, 167),
    dye = o.dye ?? 'red';
  m.hand(x, y, z, o.yaw ?? 0, () => {
    if (kind === 'jars') {
      jars(m, r, 0, 0, -s * 0.3, s * 0.8, { rows: 2, dyes: o.dye ? [dye] : undefined });
      for (let i = 0; i < 4; i++) turned(m, (c() - 0.5) * s, 0, s * (0.1 + c() * 0.3), [[0, 0.16], [0.18, 0.22], [0.44, 0.18], [0.5, 0.2]], 9, { tex: 'plaster', uv: 1, tint: 0xa89c90, cell: 99, solid: false }, { cap: deco({ tint: dyes[dye].liquid, glow: 0.5 }) });
      m.lamp(0, 1.6, s * 0.4, hue.lamp, 6, 0.8);
    } else if (kind === 'barrels') {
      vat(m, r, -s * 0.2, 0, 0, s * 0.42, s * 0.38, { kind: 'stave', dye, down: 0.12, lit: 0.6 });
      vat(m, null, s * 0.24, 0, s * 0.16, s * 0.34, s * 0.3, { kind: 'stave', dry: true });
      tilted(m, s * 0.3, s * 0.15, -s * 0.3, 0.4, Math.PI / 2, 0, () => vat(m, null, 0, -s * 0.2, 0, s * 0.3, s * 0.42, { kind: 'stave', dry: true }));
      paddle(m, -s * 0.24, s * 0.12, 0.1, s * 0.7, { lean: 0.24, dye });
    } else if (kind === 'hanks') {
      for (const q of [-1, 1]) {
        beam(m, [q * s * 0.44, 0, -0.4], [q * s * 0.44, 2.1, 0], 0.1, 0.1, { ...bears.wood, cell: 99 });
        beam(m, [q * s * 0.44, 0, 0.4], [q * s * 0.44, 2.1, 0], 0.1, 0.1, { ...bears.wood, cell: 99 });
      }
      hanks(m, [-s * 0.5, 2.06, 0], [s * 0.5, 2.06, 0], { dyes: o.dye ? [dye] : undefined, long: 1.3 });
      vat(m, r, 0, 0, 0.1, 1.1, 0.36, { kind: 'copper', dye, down: 0.1, lit: 0.5 });
    } else {
      m.box(0, 0, 0, s * 0.7, 0.86, 0.7, { ...bears.wood, cell: 99 }, 'b');
      m.box(0, 0.86, 0, s * 0.78, 0.09, 0.84, { tex: 'plank', tint: 0x9c8876, solid: 'wood', cell: 99 });
      for (let i = 0; i < 5; i++) m.at((i / 4 - 0.5) * s * 0.6, 0.95, (c() - 0.5) * 0.4, c() * 6, () => turned(m, 0, 0, 0, [[0, 0.1], [0.12, 0.13], [0.2, 0.09]], 7, deco({ tex: 'plaster', uv: 1, tint: 0xb8aca0 }), { cap: deco({ tint: dyes[pick(c, ['red', 'blue', 'yellow'] as const)].liquid, glow: 0.4 }) }));
      paddle(m, s * 0.46, 0, 0.1, 2.2, { lean: -0.2, dye });
      tube(m, sag([-s * 0.4, 1.9, -0.4], [s * 0.4, 1.9, -0.4], 0.2, 6), 0.02, ironwork, { n: 3 });
      for (let i = 0; i < 3; i++) m.card((i - 1) * s * 0.24, 1.1, -0.4, 0.5, 0.7, 0, { tex: 'dyed', tint: dyes[(['red', 'blue', 'yellow'] as const)[i]].cloth, cell: 99, double: true, solid: false });
      lamp(m, r, -s * 0.46, 0, 0.1, { kind: 'post', h: 2, yaw: 1.2, color: hue.lamp, tint: 0x6a5c50, reach: 8 });
    }
  });
}
export const light = (m: Mason, r: Kit | null, x: number, y: number, z: number, o: Parameters<typeof lamp>[5] = {}) => lamp(m, r, x, y, z, { color: hue.lamp, tint: 0x6a5c50, ...o });
