/**
 * The Dry Gallery: a street of houses under water, and one of them was tall enough. One comes in over its roof, under a vault as dark as a throat;
 * far off the vault opens on the lake, and that is the only daylight. Under the walk the street goes down by terraces, each with its lamps further
 * away, and the tall house stands with its feet in the last of them and keeps one window lit over the water. That is the way on.
 */
import type { ShapeKit } from '../../types';
import { bench, festoon, pillarBox, sole, tramcar } from './town';
import { after, b, beam, brick, c, dark, deck, deco, flood, g, iron, k, knee, level, light, mix, oak, setts, sheen, slabs, steps, stone, tube, type Coat, type Mason, type P } from './bed';

const W = Math.PI / 2;
/** The walk. */
const Y = 15.6;
/** What is on the way, and nothing else in the region: the blind over the window, what hangs out of it, and a scrap of it where one goes over the rail. */
export const CORAL = 0xff6a48;
const CREAM = 0xf4e8cc;

/* ---------- the vault: low and wide at the lake, high and narrow over the door ---------- */
const smooth = (v: number) => {
  const t = Math.min(1, Math.max(0, v));
  return t * t * (3 - 2 * t);
};
const north = (x: number) => mix(19.5, 29.5, smooth((x + 16) / 22)),
  south = (x: number) => mix(22.5, 32, smooth((x + 8) / 16)),
  crown = (x: number) => mix(30.5, 37.4, (x + 30) / 60);
const HALF = 11.4,
  /** The hole it is fallen through from the Thrums, and boards round it up to the roof. */
  HOLE = [4.1, 2.1, 7.9, 5.9],
  /** As near the roof of the box as can be: whoever is put down beside the hole walks in and isn't stopped by its rim. */
  LID = 39.9,
  ALONG = [-29.4, -26, -22, -18, -14, -10, -6, -2, 2, HOLE[0], HOLE[2], 10, 14, 18, 22, 26, 29.4],
  ACROSS = [-11.4, -11.2, -10.6, -9.4, -7.8, -5.9, -2.1, 2.1, 5.9, 7.8, 9.4, 10.6, 11.2, 11.4],
  RIBS = [-22, -14, -6, 2, 10, 18, 26];
/** Its underside. */
const roof = (x: number, z: number) => {
  const q = Math.min(1, Math.abs(z) / HALF) ** 1.25;
  return mix(z < 0 ? north(x) : south(x), crown(x), Math.sqrt(1 - q * q) ** 0.8);
};
const at = (x: number, z: number): P => [x, roof(x, z), z];
/** How near the mouth: 0 in the dark by the door, 1 at the lake. */
const near = (x: number) => Math.min(1, Math.max(0, (16 - x) / 46));
/** The stone, from the lake's light to none. It shines a little there: that is the haze in front of it. */
const skin = (x: number, up = 0): Coat => {
  const t = near(x) ** 1.5;
  return { tex: 'quaystone', uv: 3.4, solid: 'stone', cell: 4, foot: 0, tint: c.shade(0x9fb8ae, 0.62 + t * 0.38 - up * 0.1), glow: t * 0.2 };
};

function vault(m: Mason, r: ShapeKit) {
  for (let i = 1; i < ALONG.length; i++) {
    const [a, e] = [ALONG[i - 1], ALONG[i]];
    for (let j = 1; j < ACROSS.length; j++) {
      const [p, q] = [ACROSS[j - 1], ACROSS[j]];
      if (a === HOLE[0] && p === HOLE[1]) continue;
      m.quad(at(a, p), at(e, p), at(e, q), at(a, q), skin((a + e) / 2, 1 - Math.abs(p + q) / 22.8));
    }
    // From the head of the wall up to it.
    m.quad([a, 19.4, -HALF], [e, 19.4, -HALF], [e, north(e), -HALF], [a, north(a), -HALF], skin((a + e) / 2));
    const y = e <= 2 ? 22.5 : e <= 10 ? 26.6 : 31.4;
    if (e <= 18) m.quad([e, y, HALF], [a, y, HALF], [a, south(a), HALF], [e, south(e), HALF], skin((a + e) / 2));
  }
  // The planks they boxed the hole in with.
  const [x0, z0, x1, z1] = HOLE,
    box: Coat = { ...oak, tint: 0x6c756c, cell: 4 };
  m.quad(at(x0, z0), at(x1, z0), [x1, LID, z0], [x0, LID, z0], box);
  m.quad(at(x1, z1), at(x0, z1), [x0, LID, z1], [x1, LID, z1], box);
  m.quad(at(x0, z1), at(x0, z0), [x0, LID, z0], [x0, LID, z1], box);
  m.quad(at(x1, z0), at(x1, z1), [x1, LID, z1], [x1, LID, z0], box);
  for (const z of [z0 - 0.24, z1 + 0.24]) beam(m, [x0 - 1.4, roof(x0 - 1.4, z) - 0.1, z], [x1 + 1.4, roof(x1 + 1.4, z) - 0.1, z], 0.4, 0.5, { ...oak, solid: false });
  r.ceiling({ ...oak, tint: 0x5c655c, cell: 12 }, { y: LID });
  // Ribs: a band of dressed stone, proud of the rest, from a corbel or a buttress up and over.
  for (const x of RIBS) {
    const w = 0.5,
      coat: Coat = { ...skin(x - 3), uv: 2.4, tint: c.shade(0xb4c8bc, 0.72 + near(x) * 0.4), cell: 3, solid: false },
      line = ACROSS.map((z): [P, P] => {
        const y = roof(x, z),
          q = 0.55;
        return [[x, y, z], [x, y - q * Math.min(1, 1.2 - Math.abs(z) / 13), z * (1 - q / HALF)]];
      });
    for (let j = 1; j < line.length; j++) {
      const [[a, p], [e, q]] = [line[j - 1], line[j]],
        s = (v: P, d: number): P => [v[0] + d, v[1], v[2]];
      m.quad(s(p, -w), s(p, w), s(q, w), s(q, -w), coat);
      m.quad(s(a, w), s(e, w), s(q, w), s(p, w), coat);
      m.quad(s(e, -w), s(a, -w), s(p, -w), s(q, -w), coat);
    }
  }
}

/** An opening in a wall that nobody sees the back of. It faces +z; the wall's face is at z, `W` wide and `H` high, and it is `deep`. */
function opening(m: Mason, x: number, y: number, z: number, W: number, H: number, w: number, h: number, deep: number, coat: Coat, ring: Coat, n = 8) {
  const R = w / 2,
    s0 = y + h - R,
    side = (W - w) / 2,
    p = (i: number, q = R): [number, number] => [x - Math.cos((i / n) * Math.PI) * q, s0 + Math.sin((i / n) * Math.PI) * q],
    top = y + H;
  for (const s of [-1, 1]) {
    const [a, e] = s < 0 ? [x - W / 2, x - R] : [x + R, x + R + side];
    m.quad([a, y, z], [e, y, z], [e, top, z], [a, top, z], coat);
    const [l, k_] = s < 0 ? [0, -deep] : [-deep, 0];
    m.quad([x + s * R, y, z + l], [x + s * R, y, z + k_], [x + s * R, s0, z + k_], [x + s * R, s0, z + l], ring);
  }
  for (let i = 0; i < n; i++) {
    const [a, b_] = p(i),
      [e, f] = p(i + 1);
    m.quad([a, b_, z], [e, f, z], [e, top, z], [a, top, z], coat);
    m.quad([a, b_, z - deep], [e, f, z - deep], [e, f, z], [a, b_, z], ring);
  }
  // Its stones, each a little off its neighbour.
  const stones = Math.max(9, Math.round(w * 1.6) | 1);
  for (let i = 0; i < stones; i++) {
    const t = (v: number, q: number, out: number): P => {
        const u = (v / stones) * Math.PI;
        return [x - Math.cos(u) * q, s0 + Math.sin(u) * q, z + out];
      },
      key = i === (stones - 1) / 2,
      far = R + (key ? 0.7 : 0.4 + ((i * 5) % 3) * 0.06),
      out = key ? 0.16 : 0.1,
      c_: Coat = { ...ring, solid: false, cell: 99, tint: c.shade(ring.tint!, 0.94 + ((i * 7) % 4) * 0.05) };
    m.quad(t(i + 0.04, R - 0.02, out), t(i + 0.96, R - 0.02, out), t(i + 0.96, far, out), t(i + 0.04, far, out), c_);
    m.quad(t(i + 0.04, R - 0.02, 0), t(i + 0.96, R - 0.02, 0), t(i + 0.96, R - 0.02, out), t(i + 0.04, R - 0.02, out), c_);
    m.quad(t(i + 0.04, far, out), t(i + 0.96, far, out), t(i + 0.96, far, 0), t(i + 0.04, far, 0), c_);
  }
}

function walls(m: Mason, r: ShapeKit) {
  const wall: Coat = { ...skin(4), uv: 3.4 };
  r.wall('n', { ...wall, foot: 0.3 }, { to: 19.4, reveal: slabs });
  r.wall('e', { ...skin(14), uv: 3.4 }, { reveal: slabs });
  r.wall('w', wall, { to: 13 });
  r.wall('s', wall, { to: 15.4 });
  // The mouth: one arch, as wide as the lake would have it, and its foot is under water.
  const dressed = (x: number): Coat => ({ ...skin(x), uv: 2, cell: 3, tint: c.shade(0xb4c8bc, 0.74 + near(x) * 0.4) });
  m.at(-29.4, 0, 0, W, () => opening(m, 0, 13, 0, 22.8, 19.6, 15, 14.2, 0.6, { ...skin(-30), cell: 3 }, dressed(-30), 14));
  m.clip(-29.95, 4, 0, 0.1, 28, 24, 'glass');
  // South: low ones along the walk, and two that climb with the stair. East of that there is nothing, and it is dark.
  const plain = (x0: number, x1: number, y0: number, y1: number) => m.quad([x1, y0, HALF], [x0, y0, HALF], [x0, y1, HALF], [x1, y1, HALF], skin((x0 + x1) / 2));
  m.at(0, 0, HALF, Math.PI, () => {
    for (const x of [-26, -18, -10, -2]) {
      opening(m, -x, 15.4, 0, 8, 7.1, 5.2, 6, 0.6, { ...skin(x), cell: 3 }, dressed(x));
      m.box(-x, 15.4, -0.24, 5.2, 0.8, 0.62, dressed(x), 'bwe');
    }
    opening(m, -6, 20.8, 0, 8, 5.8, 4.4, 5.2, 0.6, { ...skin(6), cell: 3 }, dressed(6));
    opening(m, -14, 25.8, 0, 8, 5.6, 3.6, 4.8, 0.6, { ...skin(14), cell: 3 }, dressed(14));
  });
  plain(2, 10, 15.4, 20.8);
  plain(10, 18, 15.4, 25.8);
  plain(18, 29.4, 15.4, 32);
  m.clip(0, 15.4, 11.95, 60, 18, 0.1, 'glass');
  // Buttresses, wider the deeper they stand. The north ones carry the walk.
  for (const x of RIBS) {
    const foot = (s: number, y0: number, y1: number, o0: number, o1: number, w = 0.7) => {
      const f = (y: number, o: number, d: number): P => [x + d, y, s * (HALF - o)],
        g_ = (y: number, d: number): P => [x + d, y, s * HALF],
        coat: Coat = { ...skin(x), uv: 2.4, cell: 3, tint: c.shade(0xb4c8bc, 0.66 + near(x) * 0.36) };
      const [l, h] = s < 0 ? [-w, w] : [w, -w];
      m.quad(f(y0, o0, l), f(y0, o0, h), f(y1, o1, h), f(y1, o1, l), coat);
      m.quad(f(y0, o0, h), g_(y0, h), g_(y1, h), f(y1, o1, h), coat);
      m.quad(g_(y0, l), f(y0, o0, l), f(y1, o1, l), g_(y1, l), coat);
    };
    if (x < 5) foot(-1, 0, 14.6, 2.2, 0.75), foot(-1, 14.6, north(x), 0.75, 0.5);
    else if (x === 10) b.corbel(m, 10, 28.4, -HALF, 0.8, 1, { ...skin(10), solid: false });
    else if (x === 18) foot(-1, 0, north(x), 2, 0.5);
    if (x < 1) foot(1, 0, 14.6, 1.6, 0.2), foot(1, 14.6, south(x), 0.2, 0.3);
    else foot(1, 0, 14.6, 1.6, 0.3), foot(1, 14.6, south(x), 0.24, 0.4, 0.6);
  }
  // On the long north wall, over the walk: blind arches.
  for (const x of [-26, -18, -10, -2]) {
    const top = Math.min(3.1, north(x) - 17.2),
      ring: Coat = { ...skin(x), uv: 2, solid: false, tint: c.shade(0xb4c8bc, 0.8 + near(x) * 0.3) },
      pts = Array.from({ length: 11 }, (_, i): P => [x - Math.cos((i / 10) * Math.PI) * 2.5, 17.6 + Math.sin((i / 10) * Math.PI) * (top - 0.9), -11.34]);
    tube(m, [[x - 2.5, Y, -11.34], ...pts, [x + 2.5, Y, -11.34]], 0.2, ring, { n: 5, caps: false });
    m.poly([[x - 2.5, Y, -11.37], [x + 2.5, Y, -11.37], ...[...pts].reverse().map(([a, y]): P => [a, y, -11.37])], { ...skin(x), uv: 1.8, solid: false, tint: c.shade(0x6f8a80, 0.7 + near(x) * 0.3) });
  }
  // In two of them what the last one down took off: waders, for somebody four times as tall as whoever comes past. And his oars.
  const skinny: Coat = deco({ tint: 0x7c8a5c }),
    X = -18;
  m.box(X, 19, -11.1, 1.5, 0.95, 0.44, skinny);
  m.box(X, 19.95, -11.2, 0.8, 0.6, 0.12, skinny);
  for (const e of [-1, 1]) {
    tube(m, [[X + e * 0.5, 19.2, -11], [X + e * 0.55, 17.6, -10.95], [X + e * 0.6, 16.3, -11]], (t) => mix(0.34, 0.26, t), skinny, { n: 8 });
    tube(m, [[X + e * 0.6, 16.55, -11.1], [X + e * 0.62, 16.1, -10.95], [X + e * 0.72, 15.86, -10.4]], (t) => mix(0.3, 0.2, t), deco({ tint: 0x4c4438 }), { n: 8 });
    tube(m, [[X + e * 0.35, 20.4, -11.15], [X + e * 0.08, 21.1, -11.3]], 0.05, deco({ tint: 0xb89c6c }), { n: 4 });
    beam(m, [-10 - e * 1.4, Y, -10.9], [-10 + e * 0.8, 20, -11.25], 0.1, 0.08, deco(oak));
    beam(m, [-10 - e * 1.4, Y, -10.9], [-10 - e * 1.02, 16.4, -10.96], 0.34, 0.07, deco({ ...oak, tint: 0xe0d8bc }));
    // One goes round them, or steps up on a toe.
    m.clip(X + e * 0.68, Y, -10.65, 0.55, 0.4, 0.75, 'cloth');
  }
  m.clip(X, Y, -11.1, 1.75, 2.6, 0.9, 'cloth');
}

/* ---------- under water: three terraces, down to where the tall house has its door ---------- */
const [HIGH, MID] = [6.5, 3.2];
function street(m: Mason, r: ShapeKit) {
  r.floor(setts);
  const bank: Coat = { ...dark, uv: 3.4 };
  m.box(-21.7, 0, 0, 15.4, HIGH, 22.8, bank, 'bwns', setts);
  m.box(-6, 0, 0, 16, MID, 22.8, bank, 'bwns', setts);
  steps(m, -9.4, MID, 0, 4.6, HIGH, -W, { run: 0.5, base: MID });
  steps(m, 6.5, 0, 0, 4.6, MID, -W, { run: 0.5, base: 0 });
  g.road(m, [[4, 0.02, 1], [16, 0.02, 0.4], [28, 0.02, 1.6]], 5, { coat: setts, kerb: false });
  for (const s of [-1, 1]) c.railing(m, [[-14.2, HIGH, s * 2.7], [-14.2, HIGH, s * 6]], { style: 'iron', tint: 0x6c7c74, solid: false });
  const washes = [0xe6d8b4, 0xb4d0c4, 0xd8b898, 0xc4c8d0, 0xd4dcc0],
    look = (i: number) => ({ coat: { tex: 'quaystone', uv: 1.8, tint: washes[i % 5], solid: 'stone', foot: 0.3, cell: 4 } as Coat, bright: 1.7 });
  for (const [i, [x, y, w, h]] of [[-26.6, HIGH, 5, 7.4], [-20.4, HIGH, 6, 8.1], [-11, MID, 5.8, 10.4], [-4.4, MID, 6.4, 11.6], [4, 0, 5.6, 12.4], [10.7, 0, 6, 14.6], [16.8, 0, 4.8, 11]].entries()) k.house(m, r, x, y, -6, w, h, { deep: 4.6, lit: 0.42, ...look(i) });
  for (const [i, [x, w, h]] of [[5.4, 5.8, 12], [12.2, 6, 14.2], [18.8, 6, 10.4], [25.2, 5.4, 13]].entries()) k.house(m, r, x, 0, 7, w, h, { yaw: Math.PI, deep: 3.8, lit: 0.3, ...look(i + 2) });
  // One that nearly was tall enough as well: its attic is awake at the water's edge.
  const nx = -20.2,
    nz = 4.8;
  k.house(m, r, nx, HIGH, nz, 4.4, 10, { yaw: W, deep: 4, lit: 0.6, lean: 0.03, ...look(0) });
  c.sign(m, nx + 0.05, HIGH + 7.7, nz, 1, 1.4, W, { tex: 'window', tint: k.hue.lamp, glow: 1, cell: 99 });
  m.at(nx + 0.05, HIGH + 7.7, nz, W, () => k.panes(m, 0, 0, 0.05, 1, 1.4, 1.2));
  m.lamp(nx + 1.4, 15.6, nz, k.hue.lamp, 10, 1.6);
  r.halo(nx + 0.7, 15.5, nz, k.hue.lamp, 2, 0.45);
  g.chimney(m, nx - 2.8, 14.4, nz - 1.1, 0.8, 3.2);
  // Their chimneys stand out of the lake, a street of them, going away along the tall house's foot; and in some there is still a fire.
  for (const [x, y, z, top, lit] of [[16.7, 9, -4.9, 16.3, 1], [13.2, 12.6, 5.9, 17.3, 1], [19.2, 8.6, 6, 16.4, 1]]) {
    const pot: Coat = { ...brick, tint: 0xc88a68, cell: 99, solid: 'stone' };
    m.box(x, y, z, 1.15, top - y, 0.8, { ...brick, tint: 0x9c8674, cell: 3 }, 'b');
    m.box(x, top - 0.12, z, 1.4, 0.24, 1.04, { ...stone, tint: 0xb4c0b0, cell: 99 });
    for (const [i, e] of [-0.3, 0.3].entries()) c.turned(m, x + e, top + 0.12, z, [[0, 0.22], [0.6 + i * 0.25, 0.16]], 7, pot);
    if (!lit) continue;
    m.lamp(x + 0.3, top + 1.4, z, 0xff9a50, 6, 1.6);
    r.halo(x + 0.3, top + 1.1, z, 0xffa860, 1.3, 0.6, 0.3);
  }
  // Lamps along it. The third stands in a gap between two houses, off the line home: swum past close to, its shade was all one saw.
  for (const [x, y, z, p] of [[-16.6, HIGH, -3.2, 2.4], [-1.4, MID, 3, 2.2], [8.75, 0, 6.5, 2.2], [19.4, 0, 3.4, 2]]) light(m, r, x, y, z, 4.6, { reach: 14, power: p });
  tramcar(m, r, -4.6, MID + 0.1, 0.4, { yaw: Math.PI + 0.05, lit: true, long: 8.4 });
  for (const [x, h, e] of [[-18.4, 12.6, 1.6], [-7.4, 10.8, 2], [13.4, 9.4, 2.4]]) festoon(m, r, [x, h, -6], [x + e, h - 0.4, 6.8], 6, { sag: 1.1 });
  pillarBox(m, 1, MID, 3.6);
  bench(m, -9.4, MID, -4.9, 0);
  bench(m, 15, 0.1, 5.6, Math.PI);
  k.boat(m, 23, 0.7, -0.6, 5, { yaw: 0.5, roll: 0.5, tint: 0x9c8a68 });
  if (!after(r)) return;
  // Low water: the top of the street stands out of it, wet, and in the middle of the road is what their children were doing when it came. Each square is two of you.
  sheen(r, [[-29.2, -3.2, -14.2, 3.2, HIGH]]);
  const chalk = deco({ tint: 0xf6ecd0, glow: 0.42 }),
    line = (x0: number, z0: number, x1: number, z1: number) => m.quad([x0, HIGH + 0.06, z1], [x1, HIGH + 0.06, z1], [x1, HIGH + 0.06, z0], [x0, HIGH + 0.06, z0], chalk),
    S = 1.7;
  let x = -16.4,
    n = 1;
  for (const two of [0, 0, 1, 0, 1, 0]) {
    for (const z of two ? [-S / 2, S / 2] : [0]) {
      for (const e of [-1, 1]) line(x - S, z + (e * S) / 2 - 0.05, x, z + (e * S) / 2 + 0.05);
      for (const e of [x - S, x]) line(e - 0.05, z - S / 2, e + 0.05, z + S / 2);
      c.tilted(m, x - S / 2 + 0.4, HIGH + 0.06, z, W, -W, 0, () => b.numerals(m, 0, 0, 0, 0, n++, 0.9, 0xf6ecd0));
    }
    x -= S + 0.12;
  }
  sole(m, -16, HIGH + 0.05, 1.9, -W, 1, 1, { tint: 0xf6ecd0, glow: 0.3 });
}

/* ---------- the walk, and the stair up to the door ---------- */
const boards: Coat = { ...oak, tint: 0xd0d6c4 };
function walk(m: Mason, r: ShapeKit) {
  const jetty = (a: P, e: P, w = 2.5) => k.jetty(m, a, e, w, { down: 2.2, miss: 0.08 });
  deck(m, -6, 4.6, 0.2, 11.4, Y, 0.5, oak, '', boards);
  for (const x of [-5.4, -0.4]) m.box(x, MID, 5.2, 0.5, Y - 0.5 - MID, 0.5, oak, 'tb');
  steps(m, -18.6, HIGH, 7, 2.6, Y, W, { run: 0.5, coat: stone });
  jetty([-6, Y, 10.1], [-24.6, Y, 10.1]);
  deck(m, -29.4, -11.4, -24.6, 11.4, Y, 0.5, oak, 'wns', boards);
  jetty([-24.6, Y, -10.1], [3, Y, -10.1]);
  for (const x of [-19.6, -11.6, -3.6]) for (const s of [-1, 1]) if (s < 0 || x < -6) knee(m, x, Y - 0.32, s * HALF, 2.2, s < 0 ? 0 : Math.PI);
  // Home: in sight from anywhere in the water, a lamp at the bottom of it, one halfway and one at the top.
  steps(m, 0.2, Y, 10.1, 2.6, 28, W, { run: 0.5, coat: oak });
  // Its string, so that from the water it is one line going up and not a row of ends.
  for (const z of [8.86, 11.3]) beam(m, [0.2, Y - 0.5, z], [17.4, 27.4, z], 0.16, 0.7, { ...oak, tint: 0x9aa494, solid: false, cell: 4 });
  c.railing(m, [[0.4, Y + 0.3, 8.9], [17.4, 28, 8.9]], { style: 'wood', tint: 0xa8b09c, tex: 'drownedoak' });
  deck(m, 23, 0, 29.4, 8.6, 28, 0.7, oak, 'es', boards);
  deck(m, 17.3, 8.6, 29.4, 11.4, 28, 0.7, oak, 'es', boards);
  for (const x of [23.6, 28.4]) knee(m, x, 27.3, HALF, 9.6, Math.PI, 0.44);
  knee(m, 18.6, 27.3, HALF, 2.4, Math.PI, 0.3);
  for (const x of [4.6, 10.6]) knee(m, x, Y + (x - 0.2) * 0.72 - 0.9, HALF, 2.2, Math.PI);
  // Over the roof somebody has gone, and more than once: no rail, the boards worn pale, a rag on the post so that one finds it again.
  const rail = { style: 'wood', tint: 0xa8b09c, solid: true, tex: 'drownedoak' } as const;
  c.railing(m, [[17.4, 28, 8.7], [23.1, 28, 8.7], [23.1, 28, 0.2]], rail);
  c.railing(m, [[26, 28, 0.2], [29, 28, 0.2]], rail);
  striped(m, 5, 2, (u, v) => [26.1 + u * 1.1, 28.8 - v * 0.75 - Math.sin(u * 7) * 0.05 * v, 0.1 - v * 0.05]);
  // The piece that went first still lies on the slates.
  for (const [a, e] of [[[20.6, 26.62, -8.2], [22.6, 26.6, -8]], [[21, 26.3, -7], [21.5, 26.7, -8.3]]] as [P, P][]) beam(m, a, e, 0.09, 0.07, deco({ ...oak, tint: 0xa8b09c }));
  light(m, r, -0.6, Y, 5.6, 3, { reach: 18, power: 2.4 });
  light(m, r, 9, 21.9, 11, 2.6, { reach: 12, power: 1.6 });
  light(m, r, 26.48, 28, 0.47, 2.36, { reach: 12, power: 1.7 });
  // Across the gap the slates are scrubbed light where people have climbed
  // to the broken corner. Each patch follows the pitch of the actual roof.
  for (let i = 0; i < 9; i++) {
    const x = 24.48 - 0.46 * i + 0.17 * Math.sin(i * 3), z = -3.09 - 0.77 * i;
    const on = (u: number, v: number): P => [x + u, 25.018 - (z + v + 2.6) * 2.4 / 8.8, z + v];
    m.quad(on(-0.53, 0.37), on(0.54, 0.37), on(0.47, -0.34), on(-0.6, -0.34), deco({ tex: 'slates', tint: i % 3 ? 0xe4dfbf : 0xbbc8bb, glow: 0.18 }));
  }
  striped(m, 5, 2, (u, v) => [19.58 + v * 0.04, 26.8 + u * 0.29 - v * 1.05, -9.27 - u * 1.08]);
  k.boat(m, -8.4, level(r) + 0.1, 8.2, 4.4, { yaw: W + 0.1, tint: 0xc8a878 });
  m.small(() => bench(m, -27.6, Y, 10.6, Math.PI));
  // The lake end's own light: a crane for nets, black against whatever is behind it, and a lantern on its hook for whoever is still out.
  // It stands south of the way along the wall, so that from there one has the lantern and not the post.
  const crane = deco({ ...oak, tint: 0x5c665c, cell: 4 }),
    [jx, jz]: [number, number] = [-24.95, 2.2],
    arm = (t: number, d = 0): P => [jx - 0.8 + t * 7.4, Y + 5.5 + t * 2 - d, jz + 0.9 - t * 7.4];
  m.box(jx, Y - 3, jz, 0.36, 9.2, 0.36, { ...oak, tint: 0x5c665c, cell: 4 }, '');
  beam(m, arm(0), arm(1), 0.34, 0.42, crane);
  beam(m, [jx, Y + 3, jz], arm(0.42, 0.2), 0.24, 0.3, crane);
  m.bar(arm(0.02), [jx - 0.1, Y + 0.7, jz + 0.1], 0.04, deco({ tint: 0xa89c78 }), 4);
  {
    const [x, y_, z] = arm(0.97, 0.2);
    c.lamp(m, r, x, y_, z, { kind: 'hang', drop: 3.4, size: 2.1, color: k.hue.lamp, reach: 15, power: 3 });
  }
  // The bottom line of the net sags. All three runs of mesh
  // share knots with the seven drops, including the short ends.
  const net = deco({ tint: 0x839475 }),
    knot = (i: number, j: number) => {
      const v = j / 3;
      return arm(0.4 + i * 0.075 + v * (i % 2 ? 0.02 : -0.015), 0.16 + v * (2.54 - Math.abs(i - 3) * 0.26));
    };
  for (let i = 0; i < 7; i++) {
    if (i % 3 === 0) {
      const u = 0.4 + i * 0.075;
      beam(m, arm(u - 0.007), arm(u + 0.007), 0.4, 0.48, deco({ ...iron, tint: 0xd7af75 }));
      m.bar(knot(i, 0), knot(i, 3), 0.045, deco({ tex: 'twist', tint: 0xd5bf94 }), 5);
    } else m.bar(knot(i, 0), knot(i, 3), 0.025, net, 3);
    if (i) for (let j = 1; j <= 3; j++) m.bar(knot(i - 1, j), knot(i, j), 0.02, net, 3);
  }
  // The two wick brackets at the open end fasten to the mooring
  // posts. The slack guard line marks where the covered walk ends.
  const tar = deco({ ...oak, tint: 0x94816a }), hemp = deco({ tex: 'twist', tint: 0xc7ad79 });
  for (const z of [-8, 6]) {
    const top = z < 0 ? Y + 2.98 : Y + 3.38;
    m.box(-29.28, Y - 0.12, z, 0.42, top - Y + 0.12, 0.44, tar, 'b');
    for (const h of [0.06, 2.36, top - Y - 0.25]) m.box(-29.28, Y + h, z, 0.48, 0.15, 0.5, deco(iron));
    for (let j = 0; j < 3; j++) m.box(-29.28, Y + 1.05 + j * 0.094, z, 0.5, 0.09, 0.52, hemp);
  }
  tube(m, Array.from({ length: 13 }, (_, i): P => [-29.08, Y + 1.2 - 0.48 * Math.sin(i * Math.PI / 12), -8 + 14 * i / 12]), 0.054, hemp, { n: 5, caps: false });
  tube(m, [[-29.08, Y + 1.2, 6], [-29.2, Y + 1.14, 6.83], [-29.46, Y + 1.26, 7.64]], 0.054, hemp, { n: 5, caps: false });
  // Somebody rows home to the tall house. There is a light in the boat.
  const by = level(r) + 0.1;
  if (by > 6) {
    k.boat(m, 18.3, by, -1.5, 4.2, { yaw: 2.5, tint: 0xd8b888 });
    m.bar([19.2, by + 0.4, -2.8], [20.3, by + 1.4, -3.7], 0.03, deco({ tint: 0xc8bc98 }), 3);
    m.bar([17.83, by, -0.4], [17.83, by + 1.95, -0.4], 0.05, deco(oak), 5);
    m.bar([17.83, by + 1.9, -0.4], [17.34, by + 1.9, -0.4], 0.04, deco(iron), 5);
    c.lamp(m, r, 17.4, by + 1.9, -0.4, { kind: 'hang', drop: 0.5, size: 1.3, color: k.hue.lamp, reach: 9, power: 2.2 });
    // What the water makes of it.
    r.halo(17.2, by + 0.02, -0.2, k.hue.lamp, 2.4, 0.3, 0.3);
  }

  // Under the landing: a boat somebody hung up out of the way, and the lantern he did it by.
  k.boat(m, 25, 20.4, 5.4, 6.4, { yaw: 0.14, roll: 0.05, tint: 0xb8a080 });
  for (const e of [-1, 1]) for (const q of [-0.5, 0.5]) m.bar([25 + e * 0.3 + q, 20.6, 5.4 + e * 2], [25 + e * 0.3 + q * 0.4, 27.3, 5.4 + e * 2], 0.035, deco({ tint: 0xa89c78 }), 4);
  c.lamp(m, r, 22, 21.4, HALF - 0.05, { kind: 'wall', yaw: Math.PI, color: k.hue.lamp, reach: 13, power: 2.2 });

  /* where it stops: two piers near enough to go up between, a piece of a higher walk that held, rings */
  deck(m, 3, -11.4, 10.7, -6.6, Y, 0.5, oak, 'n', boards);
  m.box(6.9, 0, -10, 1, 24.6, 2.8, { ...stone, uv: 2 }, 'b', slabs);
  m.box(10.3, 0, -10, 1, 23.2, 2.8, { ...stone, uv: 2 }, 'b', slabs);
  for (const x of [7.42, 9.78]) for (let i = 0; i < 5; i++) beam(m, [x, 16.4 + i * 1.3, -10.9], [x, 17.4 + i * 1.3, -9], 0.05, 0.07, deco({ tint: 0xe8b04a, glow: 0.3 }));
  k.jetty(m, [10.8, 23.2, -10.2], [16, 23.2, -10.2], 2.3, { down: 1, miss: 0 });
  for (const x of [12.4, 15.2]) knee(m, x, 22.8, -HALF, 2.2);
  c.lamp(m, r, 15.8, 23.2, -11.1, { kind: 'post', h: 2.1, color: k.hue.lamp, reach: 9, power: 2 });
  // His washing: over the piece that held, from the piers to the house. From the landing it is the one thing that points anywhere.
  const from: P = [9.6, 26.6, -11],
    to: P = [19.7, 27, -10.6],
    on = (u: number, d = 0): P => [mix(from[0], to[0], u), mix(from[1], to[1], u) - Math.sin(u * Math.PI) * 0.9 - d, mix(from[2], to[2], u)];
  m.bar([9.9, 24, -11], [9.6, 26.8, -11], 0.08, deco(oak), 5);
  for (let i = 0; i < 8; i++) m.bar(on(i / 8), on((i + 1) / 8), 0.025, deco({ tint: 0xc8bc98 }), 3);
  for (const [i, u] of [0.1, 0.24, 0.4, 0.55, 0.7, 0.85].entries()) striped(m, 3 + (i % 3), 2, (a, v) => {
    const p = on(u + a * (0.07 + (i % 3) * 0.018), v * (0.9 + (i % 2) * 0.35));
    return [p[0], p[1], p[2] + Math.sin(v * 2 + i) * 0.16 * v];
  }, 0.2);
}

/* ---------- the house that was tall enough ---------- */
/** Red and cream, `n` stripes from a to b, hanging as `f` says (u along, v down). */
function striped(m: Mason, n: number, nv: number, f: (u: number, v: number) => P, glow = 0.16) {
  for (let i = 0; i < n; i++)
    for (let j = 0; j < nv; j++) {
      const [u, w] = [i / n, (i + 1) / n],
        [s, t] = [j / nv, (j + 1) / nv];
      m.quad(f(u, t), f(w, t), f(w, s), f(u, s), { tint: i % 2 ? CREAM : CORAL, glow, solid: false, double: true, cell: 1.5 });
    }
}
function tall(m: Mason, r: ShapeKit) {
  const front: Coat = { ...stone, uv: 2.2, tint: 0xb9c8bc, solid: 'glass', foot: 0.2, cell: 3 },
    inner: Coat = { ...brick, tint: 0xd8b48c, cell: 3 },
    trim = deco({ ...oak, tint: 0x9aa894 });
  for (const [x0, z0, x1, z1, y0, y1] of [[20.4, -11.4, 21.2, -9.2, 0, 25.4], [20.4, -5.8, 21.2, -3.6, 0, 25.1], [20.4, -9.2, 21.2, -5.8, 0, 21.2], [20.4, -9.2, 21.2, -5.8, 24.4, 25.4], [21.2, -4.4, 29.4, -3.6, 0, 25.1]]) m.box((x0 + x1) / 2, y0, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, front, z0 < -11 ? 'bn' : 'b');
  m.quad([19.6, 25, -2.6], [29.4, 25, -2.6], [29.4, 27.4, -11.4], [19.6, 27.4, -11.4], { tex: 'slates', tint: 0x9cb0ac, solid: 'glass', cell: 2 });
  m.quad([19.6, 24.7, -11.4], [29.4, 24.7, -11.4], [29.4, 24.7, -2.6], [19.6, 24.7, -2.6], { ...oak, cell: 4 });
  m.quad([21.2, 24.6, -11.38], [29.38, 24.6, -11.38], [29.38, 24.6, -4.42], [21.2, 24.6, -4.42], { tint: 0xf4b060, solid: false, cell: 3, glow: 0.55 });
  for (const x of [22.4, 24.6, 26.8]) m.box(x, 24.3, -7.9, 0.24, 0.3, 6.9, deco({ ...oak, tint: 0xc89868 }), 't');
  m.quad([19.6, 24.7, -2.6], [29.4, 24.7, -2.6], [29.4, 25, -2.6], [19.6, 25, -2.6], oak);
  m.quad([19.6, 24.7, -11.4], [19.6, 24.7, -2.6], [19.6, 25, -2.6], [19.6, 27.4, -11.4], oak);
  // Its corners, a string course to a storey, and its windows, down and down. Those under water are still lit.
  for (const [x, z] of [[20.36, -11.1]]) m.box(x, 0, z, 0.36, 24.7, 0.6, deco({ ...stone, uv: 2.2, tint: 0xd4dccc, cell: 4 }), 'tb');
  // On the corner one can see from everywhere, how deep it is: a band to a metre, all the way down.
  for (let i = 0; i < 24; i++) {
    const band = deco({ tint: i % 2 ? 0x26302e : 0xe8ecd8, glow: i % 2 ? 0 : 0.1 });
    m.quad([20.1, i, -4.1], [20.1, i, -3.3], [20.1, i + 1, -3.3], [20.1, i + 1, -4.1], band);
    m.quad([20.1, i, -3.3], [20.9, i, -3.3], [20.9, i + 1, -3.3], [20.1, i + 1, -3.3], band);
  }
  const pane = (x: number, y: number, z: number, yaw: number, on: number) => {
    c.sign(m, x, y, z, 1.25, 1.8, yaw, { tex: 'window', tint: on ? k.hue.lamp : 0x5a7a74, glow: on || 0.06, cell: 99 });
    m.at(x, y, z, yaw, () => {
      if (on) k.panes(m, 0, 0, 0.05, 1.25, 1.8, on * 1.2);
      m.box(0, -0.16, 0.1, 1.6, 0.16, 0.22, trim, 'n');
      m.box(0, 1.84, 0.08, 1.5, 0.2, 0.16, trim, 'n');
    });
  };
  for (let i = 0; i < 6; i++) {
    const y = 1 + i * 3.3,
      dry = y > 14;
    m.box(20.34, y - 0.7, -7.4, 0.14, 0.18, 7.4, trim, 'e');
    m.box(25, y - 0.7, -3.54, 8.8, 0.18, 0.14, trim, 'n');
    [-10, -7.5, -5].forEach((z, j) => pane(20.36, y, z, -W, !dry && (i + j) % 3 !== 1 ? 0.95 : 0));
    [22.8, 25.4, 28].forEach((x, j) => pane(x, y, -3.56, 0, !dry && (i * 2 + j) % 3 === 0 ? 0.95 : 0));
    if (!dry) m.lamp(19, y + 1, -7.4, k.hue.lamp, 8, 1.5);
  }
  for (const i of [1, 3]) m.lamp(25, 2 + i * 3.3, -2.2, k.hue.lamp, 8, 1.3);
  k.weeds(m, [20.3, 15.2, -11], [20.3, 15.2, -4], 1.6, { gaps: 0.3 });
  k.weeds(m, [20.6, 15.2, -3.5], [29, 15.2, -3.5], 1.6, { gaps: 0.3 });
  // A chimney somebody still uses.
  m.box(28, 24.8, -9.4, 1.3, 5, 1.5, { ...brick, solid: 'glass', cell: 3 }, 'b');
  m.box(28, 29.6, -9.4, 1.6, 0.3, 1.8, { ...stone, solid: 'glass', cell: 9 });
  for (const z of [-9.8, -9]) c.turned(m, 28, 29.9, z, [[0, 0.24], [0.7, 0.18]], 7, deco({ ...brick, tint: 0xc88a68, cell: 99 }));

  // The window. All the red there is in this room is here.
  for (const z of [-9.3, -5.7]) m.box(20.3, 21.22, z, 0.3, 3.3, 0.26, trim, 'b');
  m.box(20.24, 21, -7.5, 0.5, 0.22, 4.2, deco({ ...stone, tint: 0xe4e4d0, cell: 99 }));
  striped(m, 9, 2, (u, v) => [20.38 - v * 1.5, 25.1 - v * 0.75 - v * v * 0.12, -9.7 + u * 4.4]);
  striped(m, 9, 1, (u, v) => [18.88 - v * 0.03, 24.23 - v * (0.34 + Math.abs(Math.sin(u * 9 * Math.PI)) * 0.1), -9.7 + u * 4.4], 0.24);
  for (const z of [-9.66, -5.34]) m.bar([20.3, 23.5, z], [18.9, 24.2, z], 0.035, deco(iron), 4);
  striped(m, 7, 6, (u, v) => [20.2 - Math.sin(Math.min(1, v * 6) * W) * 0.16 - Math.sin(v * 7 + u * 2) * 0.03 * v, 21.26 - v * 4.4 + Math.max(0, 0.05 - v), -8.6 + u * 2.3]);
  m.lamp(19.4, 23, -7.5, 0xffc678, 13, 3);
  r.halo(20.2, 22.9, -7.5, 0xffc678, 3.4, 0.5);

  // Inside: a room at last. A shelf under the sill, a stair down, a lamp; and the door to the pumps.
  deck(m, 21.2, -11.4, 29.4, -4.4, 16, 0.6, inner, 'nesw', { ...oak, tint: 0xe0c8a0, cell: 3 });
  deck(m, 21.2, -9.6, 23.4, -4.4, 21.2, 5.2, inner, 'swb', { ...oak, tint: 0xe0c8a0, cell: 3 });
  // The sill cloth turns in under the pay. Its far edge is frayed.
  striped(m, 7, 3, (u, v) => [20.46 + v * (2.66 + 0.08 * Math.sin(u * 19)), 21.222 + 0.018 * Math.sin(v * Math.PI), -8.6 + u * 2.3], 0.12);
  for (let i = 0; i < 19; i++) {
    const z = -8.56 + i * 0.12;
    m.bar([23.02, 21.224, z], [23.26 + 0.09 * Math.cos(i * 41), 21.217, z + 0.03], 0.016, deco({ tint: CREAM }), 4);
  }
  const flight = steps(m, 29.2, 16, -5.3, 1.8, 21.2, -W, { run: 0.4, base: 16, coat: inner });
  // Coming back from the pumps the stair is brick against the same
  // brick. Show the edge of each flag and put the handrail on the wall.
  const flag = deco({ ...slabs, tint: 0xc4bc9c }), count = Math.round(flight / 0.4);
  for (let i = 0; i < count; i++)
    m.box(29 - i * 0.4, 16 + 5.2 * (i + 1) / count - 0.14, -6.24, 0.398, 0.14, 0.08, flag, 's');
  const grip = (u: number): P => [29.2 - u * flight, 17.05 + u * 5.2, -4.63];
  for (const u of [0.04, 0.5, 0.96]) m.bar(grip(u), [grip(u)[0], grip(u)[1] - 0.1, -4.4], 0.055, deco(iron), 5);
  m.bar(grip(0), grip(1), 0.077, trim, 7);
  // The walls' inner faces, warm.
  m.quad([29.38, 16, -4.42], [21.2, 16, -4.42], [21.2, 24.7, -4.42], [29.38, 24.7, -4.42], { ...inner, solid: false });
  // A shallow dresser next to the door. The same lamp oil as the
  // lamp on the stage, in a row of crocks waiting to be carried down.
  m.box(23.8, 16, -10.99, 3.54, 0.2, 0.8, oak, 'bn');
  for (const x of [22.21, 23.78, 25.41]) m.box(x, 16.18, -10.99, 0.16, 0.8, 0.78, oak, 'tbn');
  m.box(23.8, 16.94, -10.98, 3.54, 0.12, 0.86, oak, 'n');
  for (const [i, x] of [22.46, 23.04, 24.78].entries()) {
    c.turned(m, x, 17.06, -10.94, [[0, 0.19], [0.36, 0.24], [0.46, 0.16], [0.53, 0.08], [0.62, 0.09]], 9, deco({ tint: i === 2 ? 0xecaf58 : 0x64a390, glow: 0.14 }));
    m.clip(x, 17.06, -10.94, 0.38, 0.57, 0.38, 'glass');
  }
  m.lamp(26, 20.4, -8, k.hue.lamp, 14, 4);
  m.lamp(23, 23.2, -7.4, k.hue.lamp, 7, 3);
  c.lamp(m, r, 24.6, 24.6, -8, { kind: 'hang', drop: 1.6, color: k.hue.lamp });
}

/** 60 x 40 x 24. In from the Thrums at the east, y 28, or through the roof into the water at (6, 4). To the Windlass at the north-east, y 16, inside the
 * tall house: from the end of the walk up between two piers, or from ring to ring, or over the broken rail, down its roof and in at the window. */
export function drygallery(m: Mason, r: ShapeKit) {
  const y = level(r);
  r.outlook();
  r.daylight();
  vault(m, r);
  walls(m, r);
  street(m, r);
  walk(m, r);
  tall(m, r);
  flood(m, r, y, { color: 0x14302f, murk: 0.02, sheet: false });
  r.water(-0.3, y, 0, 59.4, 22.9, 0.1, 0x14302f, { shallow: true, murk: 0.04, mirror: 0x17352f, flow: [0.05, 0.03] });
  // What water does to a light: the further down, the less of it.
  if (y > 6) r.mist(0, -6, 0, 70, y + 5.6, 34, 0x0b2422, 0.055);
  // The mouth, where the light comes in with the damp.
  r.mark('mouth', -29.24, 21.7, -1.8);
  m.lamp(-26, 21, 0, 0x8afad8, 26, 3.9);
  m.lamp(1.8, 11, 1.1, 0x4fb697, 15, 3.4);
  r.mist(-33.5, 13, 0, 15, 20, 40, 0x9cc0b0, 0.01);

  r.mark('ring', 14, 24.6, -6.4);
  r.mark('ring', 17.6, 23.2, -7.5);
  r.mark('gap', 9.4, Y, -7.6);
  r.mark('spawn.water', 6, 15, 4, Math.PI);
  r.mark('stall', -27.2, Y, -3, W);
  r.mark('tr-lint-1', 22.16, 21.31, -7.78);
  r.mark('spinner', -20, Y + 3, -10);
  for (const [x, u, z] of [[-17, 9.5, 0], [-8, 7.4, 2.6], [4, 6, -1], [16, 6, 2], [24, 5, 0]]) r.mark('glim', x, u, z);
  r.mark('shadow', 0, 9.4, 0);
  for (const [x, z] of [[-14, 10.9], [-28.8, 6], [-28.8, -8], [-16, -10.9], [-4, -10.9]]) r.mark('wick', x, Y + 2.1, z, z > 10 ? Math.PI : z < -10 ? 0 : W);
}
