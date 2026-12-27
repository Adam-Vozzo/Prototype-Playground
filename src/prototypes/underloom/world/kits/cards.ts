/**
 * The Card Library: a reading gallery half in rock, where everything the loom ever wove is kept as holes in card. Sepia black, white
 * light in rows of dots, red wax. What bears a floor here: stacks of card, galleries on brackets, panelled piers, the chain.
 *
 *   stack       1-12 m wide, 0.3-30 m tall  cards lying on each other: a block to stand on, a tower, a wall; `slip` pushes layers out as steps
 *   shelves     2-30 m wide, 2-30 m tall    bookcase to the ceiling, every fourth bay with real boxes sticking out; `yaw`
 *   drawers     1-12 m wide, 1-12 m tall    cabinet; `open` lists drawers standing out far enough to climb
 *   gallery     any line, 1.4-3 m wide      balcony on brackets with an iron rail, to go in front of shelves
 *   ladder      3-14 m                      on a rail, on wheels; climbable
 *   chain       any two points, 1-6 m wide  punched cards laced edge to edge, hanging; `walk` makes it a bridge
 *   screen      2-12 m wide                 one card in a frame with a lamp behind it, and its light in dots on the floor in front
 *   reader      2-9 m                       the four-sided drum that reads cards, on two standards
 *   desk        1.8 m                       lamp, open register, stool
 *   seal        0.4-4 m wide                red wax with a stamp in it, on a floor or (`wall`) on a wall
 *   pilaster    0.6-3 m wide, any height    panelled pier with a cap
 *   cardstair   any width and rise          a stair of stacks
 *   nook        2-5 m                       a cluster to scatter: 'returns', 'clerk', 'wax'
 *
 * Coats: `floor` (parquet), `wall` (panelling), `wood`, `edge`, `card`; `bears` for bearers.ts. Textures: cardedge punched punchhole
 * drawers wax register panelled parquet shelved dotlight. See them: tools/underloom/kit-sheet.mjs cards pieces
 */
import { beam, chance, deco, decal, dist, drape, mixP, ring, sag, shade, tau, tilted, tube, turned, type Coat, type Kit, type Mason, type P } from './line';
import type { Bearer } from './bearers';
import { lamp } from './common';
export { deco, shade } from './line';

export const hue = { wood: 0xcab49c, black: 0xc4b4a0, card: 0xe8dcc0, edge: 0xe0d0b0, wax: 0xb4584a, brass: 0xd0b27c, white: 0xfff6e4, iron: 0x8c8074 };
export const floor: Coat = { tex: 'parquet', tint: 0xdcc8ac, solid: 'wood' };
export const wall: Coat = { tex: 'panelled', tint: hue.black, solid: 'wood', foot: 0.2 };
export const wood: Coat = { tex: 'panelled', tint: 0xdccab0, solid: 'wood', foot: 0 };
export const edge: Coat = { tex: 'cardedge', tint: hue.edge, solid: 'wood', foot: 0.25 };
export const card: Coat = { tex: 'punched', tint: hue.card, solid: 'wood' };
export const bears: Bearer = { wood: { tex: 'rack', tint: 0xb09a80, solid: 'wood', foot: 0 }, iron: { tex: 'iron', tint: hue.iron, solid: 'metal' }, rope: { tex: 'twist', tint: 0xc0ac88, solid: false } };
const oak = bears.wood,
  iron = deco(bears.iron),
  brass = deco({ tex: 'brass', tint: hue.brass });

/** Middle of its foot at (x,y,z). */
export function stack(m: Mason, x: number, y: number, z: number, w: number, h: number, d: number, o: { yaw?: number; slip?: number; n?: number; tint?: number; lean?: number } = {}) {
  const r = chance(m, x, y, z, 139),
    n = o.n ?? Math.max(1, Math.round(h / 1.3)),
    slip = o.slip ?? Math.min(0.2, w * 0.06);
  let dx = 0;
  m.at(x, y, z, o.yaw ?? 0, () => {
    for (let i = 0; i < n; i++) {
      const hh = h / n;
      dx += (o.lean ?? 0) * hh;
      m.at(dx + (r() - 0.5) * slip, hh * i, (r() - 0.5) * slip, (r() - 0.5) * slip * 0.3, () => {
        m.box(0, 0, 0, w, hh, d, { ...edge, tint: shade(o.tint ?? hue.edge, 0.86 + r() * 0.26), foot: i ? 0 : 0.3, cell: 3 }, '', card);
        // One card sticking out, a tape round some of them.
        if (r() < 0.4) m.box(w * (r() - 0.5) * 0.5, hh * r() * 0.8, d / 2, w * 0.4, 0.03, 0.3, deco({ tex: 'punched', tint: hue.card }), 'n');
        if (r() < 0.24) for (const [bw, bd] of [[0.09, d + 0.04]]) m.box(w * (r() - 0.5) * 0.5, 0, 0, bw, hh + 0.02, bd, deco({ tex: 'felt', tint: hue.wax }), 'b');
      });
    }
  });
}
/** Back middle of its foot at (x,y,z), facing +z. */
export function shelves(m: Mason, x: number, y: number, z: number, w: number, h: number, o: { yaw?: number; deep?: number; bay?: number; real?: number; gap?: number } = {}) {
  const deep = o.deep ?? 0.7,
    n = Math.max(1, Math.round(w / (o.bay ?? 3))),
    bw = w / n,
    r = chance(m, x, y, z, 149);
  m.at(x, y, z, o.yaw ?? 0, () => {
    m.box(0, 0, deep / 2, w, h, deep - 0.18, { tex: 'shelved', tint: 0xe0ccb0, solid: 'wood', foot: 0, cell: 3 }, 'nt');
    for (let i = 0; i <= n; i++) m.box(-w / 2 + i * bw, 0, deep / 2 + 0.04, 0.16, h - 0.05, deep, { ...oak, cell: 4 }, 'bnt');
    m.box(0, 0, deep / 2 + 0.05, w + 0.1, 0.3, deep + 0.06, { ...oak }, 'bn');
    m.box(0, h - 0.26, deep / 2 + 0.08, w + 0.24, 0.3, deep + 0.2, { ...oak }, 'n');
    for (let i = 0; i < n; i++) {
      if (r() > (o.real ?? 0.55)) continue;
      const row = Math.floor(r() * Math.max(1, Math.floor(h / 0.75) - 1));
      let q = -bw / 2 + 0.2;
      while (q < bw / 2 - 0.4) {
        const s = 0.16 + r() * 0.2;
        if (r() < 0.6) m.box(-w / 2 + (i + 0.5) * bw + q, row * 0.75 + 0.1, deep - 0.06, s, 0.42 + r() * 0.16, 0.24 + r() * 0.14, deco({ tex: r() < 0.24 ? 'wax' : 'cardedge', tint: r() < 0.24 ? hue.wax : shade(hue.edge, 0.7 + r() * 0.4) }), 'bn');
        q += s + 0.03;
      }
    }
  });
}
/** `open`: [column, row from the floor, how far 0..1]. A drawer is 0.5 x 0.34 m; opened past 0.5 it can be stood on. */
export function drawers(m: Mason, x: number, y: number, z: number, w: number, h: number, o: { yaw?: number; deep?: number; open?: [number, number, number?][]; size?: number } = {}) {
  const deep = o.deep ?? 0.9,
    k = o.size ?? 1,
    [dw, dh] = [0.5 * k, (1 / 3) * k],
    r = chance(m, x, y, z, 151),
    front: Coat = { tex: 'drawers', tint: 0xe8d4b8, uv: 2 * k, solid: 'wood', foot: 0, cell: 3 };
  m.at(x, y, z, o.yaw ?? 0, () => {
    m.box(0, 0, deep / 2, w, h, deep, { ...oak, foot: 0.2 }, 'ns', wood);
    m.quad([-w / 2, 0, deep], [w / 2, 0, deep], [w / 2, h, deep], [-w / 2, h, deep], front, [[0, 0], [w / (2 * k), 0], [w / (2 * k), h / (2 * k)], [0, h / (2 * k)]]);
    m.box(0, h, deep / 2 + 0.03, w + 0.16, 0.12, deep + 0.14, { ...oak, cell: 3 }, 'b');
    for (const [c, row, f = 0.8] of o.open ?? Array.from({ length: Math.round((w * h) / (5 * k * k)) }, () => [Math.floor((r() * w) / dw), Math.floor((r() * h) / dh), 0.15 + r() * 0.3] as [number, number, number])) {
      const out = deep * 0.95 * f,
        px = -w / 2 + (c + 0.5) * dw,
        py = row * dh;
      if (px > w / 2 || py + dh > h + 0.01) continue;
      m.box(px, py + 0.02, deep + out / 2, dw - 0.04, dh - 0.05, out, { ...oak, solid: f >= 0.5 ? 'wood' : false, cell: 99 }, 'nt', f >= 0.5 ? edge : undefined);
      m.quad([px - dw / 2 + 0.02, py + 0.02, deep + out + 0.02], [px + dw / 2 - 0.02, py + 0.02, deep + out + 0.02], [px + dw / 2 - 0.02, py + dh - 0.02, deep + out + 0.02], [px - dw / 2 + 0.02, py + dh - 0.02, deep + out + 0.02], deco({ tex: 'drawers', tint: 0xf4e2c8 }), [[0, 0], [0.25, 0], [0.25, 1 / 6], [0, 1 / 6]]);
      if (f < 0.5 || r() < 0.4) m.box(px, py + dh - 0.14, deep + out * 0.5, dw - 0.1, 0.12, out * 0.86, deco(edge), 'nb');
    }
  });
}
/** Through a and b, the middle of the deck; the wall is on the left as you walk from a to b. */
export function gallery(m: Mason, a: P, b: P, w = 1.8, o: { rail?: boolean; brackets?: boolean; each?: number } = {}) {
  const long = dist(a, b),
    n = Math.max(1, Math.round(long / (o.each ?? 3)));
  m.at(a[0], a[1], a[2], Math.atan2(-(b[2] - a[2]), b[0] - a[0]), () => {
    m.box(long / 2, -0.18, 0, long, 0.18, w, { ...oak, cell: 4 }, '', floor);
    m.box(long / 2, -0.4, w / 2 - 0.03, long + 0.03, 0.42, 0.12, { ...oak, tint: shade(0xb09a80, 1.2) }, 'b');
    for (let i = 0; i <= n; i++) {
      const x = Math.min(long - 0.1, Math.max(0.1, (long * i) / n));
      if (o.brackets ?? true) {
        beam(m, [x, -1.3, -w / 2 + 0.05], [x, -0.24, w / 2 - 0.2], 0.12, 0.16, iron);
        tube(m, ring(x, -0.6, -w / 2 + 0.42, 0.2, { up: true, n: 9 }).map(([px, py, pz]): P => [x, py, pz + (px - x)]), 0.03, iron, { n: 4, caps: false });
      }
      if (o.rail ?? true) m.bar([x, 0, w / 2 - 0.06], [x, 1.02, w / 2 - 0.06], 0.035, iron, 6);
    }
    if (o.rail ?? true) {
      m.box(long / 2, 0.98, w / 2 - 0.06, long + 0.06, 0.07, 0.11, deco({ ...oak, tint: 0xd8c0a0 }));
      m.box(long / 2, 0.12, w / 2 - 0.06, long, 0.04, 0.05, iron);
      for (let i = 0; i < long / 0.42; i++) m.bar([0.2 + i * 0.42, 0.14, w / 2 - 0.06], [0.2 + i * 0.42, 0.98, w / 2 - 0.06], 0.014, iron, 3);
      m.clip(long / 2, 0, w / 2 - 0.06, long, 1.02, 0.1, 'metal');
    }
  });
}
/** Its foot at (x,y,z), leaning back towards -z by `lean` metres. */
export function ladder(m: Mason, x: number, y: number, z: number, h: number, o: { yaw?: number; lean?: number } = {}) {
  const lean = o.lean ?? h * 0.12,
    c = deco({ ...oak, tint: 0xe0c8a4 });
  m.at(x, y, z, o.yaw ?? 0, () => {
    for (const s of [-1, 1]) {
      beam(m, [s * 0.32, 0.12, 0], [s * 0.32, h, -lean], 0.07, 0.11, c);
      tilted(m, s * 0.32, 0.1, 0, 0, 0, Math.PI / 2, () => turned(m, 0, -0.03, 0, [[0, 0.1], [0.06, 0.1]], 8, brass));
    }
    for (let i = 1; i < h / 0.34; i++) {
      const t = (i * 0.34) / h;
      m.box(0, h * t - 0.03, -lean * t, 0.62, 0.05, 0.1, c);
    }
    m.hold([0, 0.3, 0.02], [0, h, -lean + 0.02], 'pole', { face: [0, 0, 1], first: 0.04, every: (0.34 * Math.hypot(h, lean)) / h, wide: 0.62 });
    m.bar([-1.2, h - 0.12, -lean - 0.06], [1.2, h - 0.12, -lean - 0.06], 0.03, brass, 6);
  });
}
/** Cards laced into a band from a to b, sagging. */
export function chain(m: Mason, a: P, b: P, w: number, o: { sag?: number; walk?: boolean; holes?: boolean; lace?: boolean } = {}) {
  const long = dist(a, b),
    n = Math.max(3, Math.round(long / 1.5)),
    pts = sag(a, b, o.sag ?? long * 0.12, n),
    yaw = Math.atan2(b[0] - a[0], b[2] - a[2]),
    [sx, sz] = [Math.cos(yaw) * (w / 2), -Math.sin(yaw) * (w / 2)],
    r = chance(m, ...a, 157),
    c: Coat = { tex: (o.holes ?? !o.walk) ? 'punchhole' : 'punched', tint: hue.card, double: true, solid: o.walk ? 'wood' : false, cell: 3 };
  for (let i = 0; i < n; i++) {
    const p = mixP(pts[i], pts[i + 1], 0.03),
      q = mixP(pts[i], pts[i + 1], 0.97),
      k = r() < 0.12 ? 0.06 : 0;
    m.quad([p[0] + sx, p[1], p[2] + sz], [q[0] + sx, q[1] + k, q[2] + sz], [q[0] - sx, q[1], q[2] - sz], [p[0] - sx, p[1] + k, p[2] - sz], { ...c, tint: shade(hue.card, 0.9 + r() * 0.16) }, [[0, 0], [0, 0.5], [w / 3, 0.5], [w / 3, 0]]);
  }
  if (o.lace ?? true) for (const s of [-0.8, 0.8]) tube(m, pts.map(([x, y, z]): P => [x + sx * s, y + 0.02, z + sz * s]), 0.035, deco({ tex: 'twist', tint: hue.wax }), { n: 4, hold: o.walk ? undefined : 'cable' });
}
/** Middle of its foot at (x,y,z), light falling towards +z on a floor at y. */
export function screen(m: Mason, r: Kit | null, x: number, y: number, z: number, w: number, h: number, o: { yaw?: number; up?: number; throw?: number; power?: number; frame?: boolean } = {}) {
  const up = o.up ?? 0.6,
    out = o.throw ?? h * 1.1;
  m.at(x, y, z, o.yaw ?? 0, () => {
    // Light in dots laid over a dark card, not holes with a light behind: far away holes close up, and dots only run together.
    m.quad([-w / 2, up, -0.02], [w / 2, up, -0.02], [w / 2, up + h, -0.02], [-w / 2, up + h, -0.02], deco({ tex: 'cardedge', tint: 0x6e5c46, uv: 6 }));
    m.quad([-w / 2, up, 0.02], [w / 2, up, 0.02], [w / 2, up + h, 0.02], [-w / 2, up + h, 0.02], { tex: 'dotlight', tint: hue.white, glow: 1, solid: false, cell: 99 }, [[0, 0], [w / 3, 0], [w / 3, h / 3], [0, h / 3]]);
    if (o.frame ?? true) {
      for (const s of [-1, 1]) m.box(s * (w / 2 + 0.1), 0, -0.05, 0.2, up + h + 0.24, 0.34, { ...oak, cell: 4 }, 'b');
      for (const q of [up - 0.2, up + h]) m.box(0, q, -0.05, w, 0.2, 0.3, { ...oak, cell: 4 });
      m.box(0, up - 0.2, -0.2, w, h + 0.4, 0.06, { ...oak, tint: 0x54483c }, 's');
    }
    if (out > 0) m.quad([-w * 0.62, 0.03, 0.5 + out], [w * 0.62, 0.03, 0.5 + out], [w / 2, 0.03, 0.4], [-w / 2, 0.03, 0.4], { tex: 'dotlight', tint: hue.white, glow: 0.9, solid: false, cell: 99 }, [[0, 0], [w / 3, 0], [w / 3, h / 3], [0, h / 3]]);
    m.lamp(0, up + h * 0.5, 1.8, hue.white, 9 + h * 1.6, o.power ?? 2);
    r?.mark?.('shaft', 0, up + h * 0.7, 0.1);
  });
}
export function reader(m: Mason, x: number, y: number, z: number, s: number, o: { yaw?: number; h?: number; turn?: number } = {}) {
  const h = o.h ?? s * 0.7,
    q = s * 0.26;
  m.at(x, y, z, o.yaw ?? 0, () => {
    for (const k of [-1, 1]) {
      beam(m, [k * s * 0.58, 0, -q], [k * s * 0.56, h, 0], q * 0.3, q * 0.4, { ...oak, cell: 3 });
      beam(m, [k * s * 0.58, 0, q], [k * s * 0.56, h, 0], q * 0.3, q * 0.4, { ...oak, cell: 3 });
      turned(m, k * s * 0.57, h - q * 0.24, 0, [[0, q * 0.36], [q * 0.5, q * 0.36]], 8, brass);
    }
    m.box(0, 0, 0, s * 1.3, q * 0.3, q * 2.6, { ...oak, cell: 3 }, 'b');
    tube(m, [[-s * 0.62, h, 0], [s * 0.62, h, 0]], q * 0.12, { ...brass, solid: 'metal' }, { n: 8 });
    tilted(m, 0, h, 0, 0, o.turn ?? 0.3, 0, () => {
      m.box(0, -q / 1.4, 0, s, q * 1.43, q * 1.43, { tex: 'punched', tint: 0xb89c78, solid: 'wood', cell: 3 });
      for (const f of [0, 1, 2, 3]) tilted(m, 0, 0, 0, 0, (f * tau) / 4, 0, () => {
        for (let i = 0; i < 6; i++) turned(m, ((i + 0.5) / 6 - 0.5) * s * 0.92, q * 0.7, 0, [[0, q * 0.06], [q * 0.16, q * 0.05]], 6, brass);
      });
    });
  });
}
export function desk(m: Mason, r: Kit | null, x: number, y: number, z: number, o: { yaw?: number; lit?: boolean; stool?: boolean } = {}) {
  m.at(x, y, z, o.yaw ?? 0, () => {
    m.box(0, 0.72, 0, 1.9, 0.1, 0.95, { ...oak, tint: 0xd0b898, cell: 99 });
    for (const s of [-1, 1]) m.box(s * 0.74, 0, 0, 0.36, 0.72, 0.84, { tex: 'drawers', tint: 0xe8d4b8, solid: 'wood', cell: 99, uv: 2 }, 'bt');
    // An open register, somebody's place kept with tape.
    for (const s of [-1, 1]) m.quad([s < 0 ? -0.62 : 0, s < 0 ? 0.84 : 0.88, 0.3], [s < 0 ? 0 : 0.62, s < 0 ? 0.88 : 0.84, 0.3], [s < 0 ? 0 : 0.62, s < 0 ? 0.88 : 0.84, -0.3], [s < 0 ? -0.62 : 0, s < 0 ? 0.84 : 0.88, -0.3], deco({ tex: 'register', tint: 0xf0e6cc }), [[0, 0], [0.32, 0], [0.32, 0.32], [0, 0.32]]);
    decal(m, 0.2, 0.875, 0.1, 0.05, 0.5, 0.1, { tex: 'felt', tint: hue.wax });
    turned(m, 0.76, 0.82, -0.2, [[0, 0.13], [0.03, 0.12], [0.05, 0.03], [0.44, 0.025]], 8, brass);
    turned(m, 0.76, 1.2, -0.2, [[0, 0.19], [0.06, 0.18], [0.17, 0.08]], 9, deco({ tint: hue.white, glow: o.lit === false ? 0.1 : 0.9 }));
    if (o.lit !== false) {
      m.lamp(0.6, 1.3, 0.4, 0xffeac4, 8, 1.5);
      r?.halo?.(0.76, 1.26, -0.2, 0xffeac4, 1.4, 0.4, 0.04);
    }
    if (o.stool ?? true) turned(m, 0.1, 0, 0.95, [[0, 0.2], [0.05, 0.18], [0.1, 0.05], [0.46, 0.05], [0.5, 0.22], [0.57, 0.21]], 9, { ...oak, tint: 0xb89a7a });
  });
}
export function seal(m: Mason, x: number, y: number, z: number, w: number, o: { wall?: boolean; yaw?: number; drips?: number } = {}) {
  const r = chance(m, x, y, z, 163),
    n = 16,
    c: Coat = { tex: 'wax', tint: hue.wax, solid: w > 1 ? 'wood' : false, cell: 99, uv: Math.max(0.6, w * 0.4) },
    rag = Array.from({ length: n }, () => 0.86 + r() * 0.3),
    lay = () => {
      const p = (i: number, k: number, up: number): P => [(Math.sin((i / n) * tau) * w * k * rag[i % n]) / 2, up * w, (Math.cos((i / n) * tau) * w * k * rag[i % n]) / 2],
        rows: [number, number][] = [[1, 0], [0.98, 0.05], [0.84, 0.085], [0.66, 0.08], [0.62, 0.05]];
      for (let j = 1; j < rows.length; j++) for (let i = 0; i < n; i++) m.quad(p(i, ...rows[j - 1]), p(i + 1, ...rows[j - 1]), p(i + 1, ...rows[j]), p(i, ...rows[j]), c);
      m.poly(Array.from({ length: n }, (_, i) => p(i, 0.62, 0.05)), { ...c, tint: shade(hue.wax, 0.9) });
      // The stamp: a shuttle in a ring.
      tube(m, ring(0, w * 0.052, 0, w * 0.22, { n: 14 }), w * 0.014, deco(c), { n: 4, caps: false });
      m.poly([[-w * 0.17, w * 0.06, 0], [0, w * 0.06, w * 0.05], [w * 0.17, w * 0.06, 0], [0, w * 0.06, -w * 0.05]], deco({ ...c, tint: shade(hue.wax, 1.4) }));
    };
  if (o.wall) tilted(m, x, y, z, o.yaw ?? 0, Math.PI / 2, 0, lay);
  else m.at(x, y, z, o.yaw ?? 0, lay);
  if (o.wall) for (let i = 0; i < (o.drips ?? 4); i++) m.at(x, y, z, o.yaw ?? 0, () => {
    const px = (r() - 0.5) * w * 0.7,
      l = w * (0.4 + r() * 0.7);
    tube(m, [[px, -w * 0.4, 0.02], [px, -w * 0.4 - l, 0.03]], (t) => w * (0.03 + t * 0.022), deco(c), { n: 5 });
  });
}
export function pilaster(m: Mason, x: number, y: number, z: number, w: number, h: number, o: { yaw?: number; deep?: number; lampAt?: number; kit?: Kit | null } = {}) {
  const d = o.deep ?? w * 0.8;
  m.at(x, y, z, o.yaw ?? 0, () => {
    m.box(0, 0, 0, w * 1.18, Math.min(0.9, h * 0.1), d * 1.18, { ...wood, foot: 0.3 }, 'b');
    m.box(0, 0, 0, w, h, d, { ...wall, cell: 4 }, 'bt');
    m.box(0, h - w * 0.5, 0, w * 1.3, w * 0.3, d * 1.3, { ...wood });
    m.box(0, h - w * 0.2, 0, w * 1.5, w * 0.2, d * 1.5, { ...wood });
    if (o.lampAt) lamp(m, o.kit ?? null, 0, o.lampAt, d / 2, { kind: 'wall', color: 0xffe2b0, reach: 9 });
  });
}
/** Bottom of the first riser at (x,y,z), going up along -z. */
export function cardstair(m: Mason, x: number, y: number, z: number, w: number, rise: number, run: number, o: { yaw?: number } = {}) {
  const n = Math.max(1, Math.round(rise / 0.36)),
    r = chance(m, x, y, z, 167);
  m.at(x, y, z, o.yaw ?? 0, () => {
    for (let i = 0; i < n; i++) {
      const d = run / n,
        h = (rise * (i + 1)) / n;
      m.box((r() - 0.5) * 0.12, 0, -d * (i + 0.5), w + (r() - 0.5) * 0.2, h, d + 0.02, { ...edge, foot: 0.2, tint: shade(hue.edge, 0.86 + r() * 0.24), cell: 2 }, 'bn', card);
      m.box(0, h, -d * i - 0.05, w * 0.94, 0.012, 0.09, deco({ tex: 'punched', tint: 0xfffaf0 }), 'b');
    }
  });
}
export function nook(m: Mason, r: Kit | null, x: number, y: number, z: number, kind: 'returns' | 'clerk' | 'wax', o: { yaw?: number; s?: number } = {}) {
  const s = o.s ?? 1.6,
    c = chance(m, x, y, z, 173);
  m.hand(x, y, z, o.yaw ?? c() * tau, () => {
    if (kind === 'returns') {
      for (const [px, pz, h] of [[-s * 0.7, 0, 1.5], [0, -s * 0.3, 0.8], [s * 0.6, 0.2, 1.1], [s * 0.1, s * 0.7, 0.35]]) stack(m, px, 0, pz, 0.8, h, 0.6, { yaw: c() * 3, slip: 0.12, n: Math.ceil(h / 0.4) });
      for (let i = 0; i < 5; i++) decal(m, (c() - 0.5) * s * 2.4, i * 0.004, s * 0.6 + (c() - 0.5) * s, 0.9, 0.44, c() * 3, { tex: 'punched', tint: hue.card });
      drape(m, 1, 6, (u, v) => [-s * 0.7 + (u - 0.5) * 0.7, 1.52 - v * v * 1.45, 0.3 + v * 0.7 + Math.sin(v * 9) * 0.05], { tex: 'punchhole', tint: hue.card }, { wide: 0.7, high: 2 });
    } else if (kind === 'clerk') {
      desk(m, r, 0, 0, 0);
      stack(m, -s, 0, 0.1, 0.7, 1, 0.5, { slip: 0.1, n: 4 });
      turned(m, s * 0.95, 0, 0.4, [[0, 0.22], [0.5, 0.28]], 8, { ...oak, tint: 0xa08a70 });
      for (let i = 0; i < 4; i++) tube(m, [[s * 0.95 + (c() - 0.5) * 0.2, 0.2, 0.4 + (c() - 0.5) * 0.2], [s * 0.95 + (c() - 0.5) * 0.4, 0.8 + c() * 0.3, 0.4 + (c() - 0.5) * 0.4]], 0.05, deco({ tex: 'cardedge', tint: hue.card }), { n: 6 });
    } else {
      seal(m, 0, 0, 0, s * 0.9);
      turned(m, s * 0.8, 0, -0.2, [[0, 0.34], [0.4, 0.3], [0.46, 0.34]], 9, { ...iron, solid: 'metal' }, { cap: deco({ tex: 'wax', tint: hue.wax }) });
      for (const [px, pz, h] of [[-s * 0.7, -0.3, 0.5], [-s * 0.9, 0.1, 0.3], [-s * 0.5, 0.4, 0.22]]) {
        turned(m, px, 0, pz, [[0, 0.16], [0.03, 0.09], [h, 0.08]], 7, deco({ tex: 'wax', tint: hue.wax }));
        turned(m, px, h, pz, [[0, 0.02], [0.06, 0.035], [0.16, 0.004]], 5, deco({ tint: 0xffe2a8, glow: 1 }));
      }
      m.lamp(-s * 0.7, 0.9, 0.1, 0xffcf90, 6, 1.4);
      r?.halo?.(-s * 0.7, 0.7, -0.1, 0xffcf90, 1.2, 0.4, 0.1);
    }
  });
}
