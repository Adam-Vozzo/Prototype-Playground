/**
 * The Harness: offices hung from the roof beams by the heddle strings, with a rule about noise. Bone and pale gold, grey felt; plum
 * for anything a hand holds. What bears a floor here: strings (floorOnStrings, with the beam they hang from), columns, tie beams.
 *
 *   floorOnStrings  any w x d               pale boards with felt on them on four strings from a beam `up` metres above, drawn too: the platform of the place
 *   strings     any length, any height      wires with eyes in them, 0.3-1.2 m apart, from a rail to a rail; every `hold`th can be climbed
 *   tieBeam     any span                    square pale beam with knees at its ends, to walk along under a roof
 *   column      0.8-3 m thick, any height   four shafts bound together, foot and head
 *   vault       any w x d                   ribs from four corners to a boss; stands on columns
 *   lancet      1.4-5 m wide, 4-26 m tall   a tall window: light, sill (a ledge), a pool on the floor, the mark 'shaft'
 *   bell        0.4-6 m tall                bronze; `mute` packs it with wool, `solid` lets you stand on its shoulder, `yoke` gives it a beam
 *   frame       3-9 m                       timber frame with a bell in it and a rope with a plum grip
 *   trip        any length                  a string at ankle height with small bells on it
 *   runner      any line, 1.2-3 m wide      a path of felt: quiet underfoot
 *   pew         2-6 m                       bench with a plum kneeler; the back can be stood on
 *   table       4-14 m                      laid for a meal nobody ate
 *   pipes       2-16 m tall                 a rank of organ pipes, tallest in the middle or to one side
 *   stall       1.8 x 3.4 m                 a canopied niche for one bird or one official
 *   slippers    any w x h                   pigeonholes with felt slippers in
 *   sconce      0.5 m                       a small flame in a shade on a wall
 *   hush        4-24 m wide                 the word, in stone
 *   nook        2-5 m                       a cluster to scatter: 'pews', 'bells', 'books', 'stools'
 *
 * Coats: `floor` (marble), `felt`, `wall`, `wood`; `bears` for world/kits/bearers.ts. Textures: boneplaster greyfelt palemarble
 * strungwall heald bellmetal washedoak lancet hush cubby. See them: tools/underloom/kit-sheet.mjs harness pieces
 */
import { beam, chance, deco, dist, mixP, pick, ring, sag, shade, sign, tau, tilted, tube, turned, type Coat, type Kit, type Mason, type P } from './line';
import type { Bearer } from './bearers';
import { lamp, ledge } from './common';
export { deco, shade } from './line';

export const hue = { bone: 0xe4d9c0, stone: 0xe6dcc6, felt: 0x9a9a9e, wood: 0xf0e0c2, bell: 0xcdb27c, plum: 0x96566f, string: 0xefe3c4, day: 0xfff0c4, lamp: 0xffd694, dark: 0x8f8674 };
export const floor: Coat = { tex: 'palemarble', tint: 0xd8cfbc, solid: 'stone' };
export const felt: Coat = { tex: 'greyfelt', tint: hue.felt, solid: 'cloth' };
export const wall: Coat = { tex: 'boneplaster', tint: hue.bone, solid: 'stone', foot: 0.3 };
export const wood: Coat = { tex: 'washedoak', tint: hue.wood, solid: 'wood', foot: 0.2 };
export const bears: Bearer = { wood: { ...wood, foot: 0 }, iron: { tex: 'iron', tint: 0xa89a78, solid: 'metal' }, rope: { tex: 'twist', tint: hue.string, solid: false } };
const bronze: Coat = { tex: 'bellmetal', tint: hue.bell, solid: 'metal' };

/** Foot of the row from a to b (both on the floor), going up `h`. `rails` draws what they are tied to at both ends. */
export function strings(m: Mason, a: P, b: P, h: number, o: { each?: number; r?: number; tint?: number; hold?: number; eyes?: boolean; rails?: boolean } = {}) {
  const long = dist(a, b),
    n = Math.max(1, Math.round(long / (o.each ?? 0.6))),
    r = chance(m, ...a),
    gone = 3 + Math.floor(r() * 4),
    yaw = Math.atan2(-(b[2] - a[2]), b[0] - a[0]),
    q = o.r ?? 0.022;
  for (let i = 0; i <= n; i++) {
    if (n > 5 && i % 11 === gone) continue;
    const p = mixP(a, b, i / n),
      held = !!o.hold && i % o.hold === 0,
      tint = shade(o.tint ?? hue.string, 0.82 + r() * 0.3),
      top: P = [p[0], p[1] + h, p[2]];
    m.bar(p, top, held ? q * 1.8 : q, deco({ tint }), held ? 5 : 3);
    if (o.eyes ?? true) {
      // The eye, at a height that alternates.
      const e = mixP(p, top, Math.min(0.8, (i % 2 ? 2.6 : 3.3) / h));
      m.at(e[0], e[1], e[2], yaw, () => m.poly([[0, -0.24, 0], [0.075, 0, 0], [0, 0.24, 0], [-0.075, 0, 0]], deco({ tint: hue.bell, double: true })));
    }
    if (held) m.hold([p[0], p[1] + 0.4, p[2]], [top[0], top[1] - 0.3, top[2]], 'pole');
  }
  if (o.rails ?? true) for (const k of [0.06, h]) beam(m, [a[0], a[1] + k, a[2]], [b[0], b[1] + k, b[2]], 0.2, 0.14, deco({ ...wood, solid: false }));
}
/** Bottom middle of the sill at (x,y,z), the wall behind it, facing +z. */
export function lancet(m: Mason, r: Kit | null, x: number, y: number, z: number, w: number, h: number, o: { yaw?: number; color?: number; power?: number; reach?: number; sill?: boolean; pool?: number; lights?: 1 | 2 | 3 } = {}) {
  const color = o.color ?? hue.day,
    n = o.lights ?? (w > 3 ? 3 : w > 2 ? 2 : 1),
    trim: Coat = { ...wall, foot: 0, tint: shade(hue.bone, 1.15), cell: 3 };
  m.at(x, y, z, o.yaw ?? 0, () => {
    for (let i = 0; i < n; i++) {
      const ww = (w / n) * 0.94,
        px = ((i + 0.5) / n - 0.5) * w,
        hh = n === 3 && i === 1 ? h : n > 1 ? h * 0.9 : h;
      m.quad([px - ww / 2, 0.1, 0.05], [px + ww / 2, 0.1, 0.05], [px + ww / 2, hh, 0.05], [px - ww / 2, hh, 0.05], { tex: 'lancet', tint: color, glow: 0.92, solid: false, cell: 99 }, [[0, 0], [1, 0], [1, 1], [0, 1]]);
      // Reveal: a pointed moulding round it.
      const pts: P[] = [[px - ww / 2, 0, 0.1], [px - ww / 2, hh * 0.79, 0.1], [px - ww * 0.36, hh * 0.92, 0.1], [px, hh + 0.12, 0.1], [px + ww * 0.36, hh * 0.92, 0.1], [px + ww / 2, hh * 0.79, 0.1], [px + ww / 2, 0, 0.1]];
      tube(m, pts, Math.min(0.2, 0.05 + w * 0.03), deco({ ...trim, solid: false }), { n: 5 });
    }
    if (o.sill ?? true) ledge(m, 0, -0.34, 0.36, w + 0.5, 0.34, 0.8, trim, { lip: 0xfff6e0, open: 'n' });
    const reach = o.reach ?? 10 + h * 0.7;
    m.lamp(0, h * 0.62, 2.4, color, reach, o.power ?? 1.5);
    if (o.pool ?? 1) m.lamp(0, Math.max(0.6, h * 0.2), 4.4, color, reach * 0.7, (o.power ?? 1.5) * 0.9);
    r?.mark?.('shaft', 0, h * 0.85, 0.3);
  });
}
export function column(m: Mason, x: number, y: number, z: number, thick: number, h: number, o: { tint?: number; head?: boolean } = {}) {
  const c: Coat = { ...wall, tint: o.tint ?? hue.stone, cell: 3.4 },
    q = thick * 0.27,
    trim = { ...c, foot: 0, tint: shade(o.tint ?? hue.stone, 1.2) };
  m.box(x, y, z, thick * 1.24, Math.min(0.483, thick * 0.4), thick * 1.24, { ...trim, foot: 0.3 }, 'b');
  for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) turned(m, x + a * q, y + 0.4, z + b * q, Array.from({ length: Math.max(2, Math.round(h / 4) + 1) }, (_, i): [number, number] => [((h - 0.8) * i) / Math.max(1, Math.max(2, Math.round(h / 4) + 1) - 1), q * 0.98]), 7, { ...c, solid: false }, { caps: false, turn: 0.3 });
  m.clip(x, y, z, thick * 0.92, h, thick * 0.92, 'stone');
  for (const t of h > 7 ? [0.03, 0.36, 0.94] : [0.05, 0.92]) turned(m, x, y + h * t, z, [[0, thick * 0.54], [thick * 0.1, thick * 0.6], [thick * 0.2, thick * 0.54]], 8, deco({ ...trim, solid: false }), { turn: tau / 16 });
  if (o.head ?? true) turned(m, x, y + h - thick * 0.6, z, [[0, thick * 0.52], [thick * 0.34, thick * 0.8], [thick * 0.6, thick * 0.84]], 8, trim, { turn: tau / 16 });
}
/** Springing height is y; (x,z) the middle; ribs rise `h`. */
export function vault(m: Mason, x: number, y: number, z: number, w: number, d: number, h: number, o: { tint?: number; web?: boolean; r?: number } = {}) {
  const c = deco({ ...wall, solid: false, foot: 0, tint: o.tint ?? shade(hue.stone, 1.1) }),
    r = o.r ?? 0.16,
    // Pointed over both spans at once.
    f = (t: number) => Math.sqrt(Math.max(0, 1 - Math.abs(t) ** 1.8)),
    at = (u: number, v: number): P => [x + (u * w) / 2, y + h * Math.min(1, Math.max(f(u), f(v)) * 0.45 + f(u) * f(v) * 0.6), z + (v * d) / 2],
    rib = (g: (t: number) => P, k = 1) => tube(m, Array.from({ length: 11 }, (_, i) => g((i / 10) * 2 - 1)), r * k, c, { n: 5, caps: false });
  rib((t) => at(t, t));
  rib((t) => at(t, -t));
  for (const s of [-1, 1]) (rib((t) => at(t, s), 1.15), rib((t) => at(s, t), 1.15));
  turned(m, x, y + h * 0.93, z, [[0, r * 0.6], [r * 1.2, r * 3], [r * 2.4, r * 2.4]], 8, deco({ ...bronze, solid: false }));
  if (o.web ?? true) {
    const web = { ...c, tint: shade(hue.bone, 0.9) },
      n = 6,
      p = (a: number, b: number): P => {
        const q = at((a / n) * 2 - 1, (b / n) * 2 - 1);
        return [q[0], q[1] + r * 0.8, q[2]];
      };
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) m.quad(p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1), web, [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => [(a / n) * (w / 4), (b / n) * (d / 4)] as [number, number]));
  }
}
/** Hangs from (x,y,z) (its crown); `h` to the lip. */
export function bell(m: Mason, x: number, y: number, z: number, h: number, o: { mute?: boolean; solid?: boolean; cover?: boolean; tint?: number; yoke?: number; tilt?: number; rod?: number } = {}) {
  const R = h * 0.5,
    n = h > 2.4 ? 16 : h > 1 ? 12 : 8,
    tint = o.tint ?? hue.bell,
    c: Coat = { ...bronze, tint, solid: (o.solid ?? h > 1) ? 'metal' : false, cell: h > 2.4 ? 2 : 99, uv: h > 1.4 ? 2 : 1 },
    iron = deco({ tex: 'iron', tint: 0x6a645c });
  tilted(m, x, y, z, 0, 0, o.tilt ?? 0, () => {
    turned(m, 0, -h, 0, [[0, R], [h * 0.04, R * 1.03], [h * 0.14, R * 0.88], [h * 0.4, R * 0.66], [h * 0.72, R * 0.55], [h * 0.84, R * 0.42], [h * 0.88, R * 0.14]], n, c, { caps: 'top' });
    if (h > 0.3) turned(m, 0, -h, 0, [[0, R], [h * 0.14, R * 0.8], [h * 0.74, R * 0.48]], n, { ...c, solid: false, tint: shade(tint, 0.55) }, { inner: true, caps: false });
    if (h > 0.3) for (const a of [0, 1.05, 2.1]) m.at(0, -h * 0.13, 0, a, () => tube(m, ring(0, 0, 0, h * 0.075, { up: true, n: 8 }), h * 0.022, deco({ ...c, solid: false }), { n: 4, caps: false }));
    if (o.mute) for (let i = 0; i < 7; i++) turned(m, i ? Math.sin(i * 1.05) * R * 0.52 : 0, -h * 1.03 + (i % 3) * 0.018 * h - (i > 3 ? 0.01 * h : 0), i ? Math.cos(i * 1.05) * R * 0.52 : 0, [[0, R * 0.16], [R * 0.12, R * 0.38], [R * 0.4, R * 0.3]], 7, deco({ tex: 'wool', tint: 0xe6dcc8 }));
    else if (!o.cover) {
      m.bar([0, -h * 0.5, 0], [R * 0.05, -h * 0.94, 0], h * 0.022, iron, 4);
      turned(m, R * 0.05, -h * 1.08, 0, [[0, h * 0.02], [h * 0.05, h * 0.07], [h * 0.14, h * 0.06], [h * 0.2, h * 0.02]], 6, iron);
    }
  });
  if (o.rod) m.bar([x, y - 0.02, z], [x, y + o.rod, z], Math.max(0.02, h * 0.02), iron, 5);
  if (o.yoke) m.box(x, y - h * 0.03, z, o.yoke, h * 0.16, h * 0.2, { ...wood, cell: 99 });
}
/* A sally takes the hands. Leave the office's fine strings smooth.
 * The bindings are part of the same hold, even at a change of floor. */
export function sally(m: Mason, x: number, y: number, z: number, h: number) {
  const line = deco({ tex: 'twist', uv: 0.42, tint: 0xffcc72, glow: 0.37 });
  const wool = deco({ tex: 'wool', uv: 0.5, tint: hue.plum, glow: 0.37 });
  tube(m, [[x, y, z], [x, y - h, z]], 0.081, line, { n: 6, hold: 'pole' });
  const grip = y - h * 0.72;
  turned(m, x, grip, z, [[0, 0.08], [0.12, 0.137], [0.87, 0.137], [1, 0.08]], 7, wool, { caps: false });
  for (let i = y - h + 0.17; i < y - 0.12; i += 1.12) {
    if (i > grip - 0.14 && i < grip + 1.14) continue;
    turned(m, x, i - 0.14, z, [[0, 0.076], [0.09, 0.167], [0.18, 0.168], [0.29, 0.076]], 6, line, { caps: false });
    turned(m, x, i - 0.045, z, [[0, 0.172], [0.07, 0.173]], 6, wool, { caps: false });
  }
}
export function frame(m: Mason, x: number, y: number, z: number, h: number, o: { yaw?: number; mute?: boolean; w?: number } = {}) {
  const w = o.w ?? h * 0.9,
    t = Math.max(0.2, h * 0.055),
    thin = { ...wood, solid: false as const };
  m.at(x, y, z, o.yaw ?? 0, () => {
    for (const s of [-1, 1]) {
      for (const f of [-1, 1]) beam(m, [s * w * 0.5, 0, f * w * 0.28], [s * w * 0.42, h, f * t * 0.5], t, t, wood);
      beam(m, [s * w * 0.5, t / 2, -w * 0.36], [s * w * 0.5, t / 2, w * 0.36], t, t, wood);
      beam(m, [s * w * 0.47, h * 0.4, -w * 0.18], [s * w * 0.47, h * 0.4, w * 0.18], t * 0.8, t * 0.8, wood);
      beam(m, [s * w * 0.42, h * 0.66, 0], [s * w * 0.2, h * 0.97, 0.02], t * 0.7, t * 0.7, thin);
    }
    beam(m, [-w * 0.52, h, 0], [w * 0.52, h, 0], t * 1.4, t * 1.3, { ...wood, tint: shade(hue.wood, 1.15) });
    bell(m, 0, h - t, 0, h * 0.5, { mute: o.mute });
    sally(m, w * 0.2, h - t, w * 0.1, h * 0.82);
  });
}
/** Bells on a string from a to b, near the floor. Give the line your own rule; this only draws it. */
export function trip(m: Mason, a: P, b: P, o: { each?: number; posts?: boolean } = {}) {
  const n = Math.max(1, Math.round(dist(a, b) / (o.each ?? 0.7)));
  tube(m, sag(a, b, 0.05, 6), 0.014, deco({ tint: hue.string }), { n: 3, caps: false });
  for (let i = 0; i < n; i++) {
    const p = mixP(a, b, (i + 0.5) / n);
    bell(m, p[0], p[1] - 0.03, p[2], 0.17, { solid: false });
  }
  if (o.posts ?? true) for (const p of [a, b]) m.bar([p[0], p[1] - 0.5, p[2]], [p[0], p[1] + 0.1, p[2]], 0.04, deco({ ...wood, solid: false }), 5);
}
/** Strip of felt along floor points. */
export function runner(m: Mason, pts: P[], w: number, o: { tint?: number } = {}) {
  let v = 0;
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1], pts[i]],
      long = dist(a, b),
      nx = (-(b[2] - a[2]) / long) * (w / 2),
      nz = ((b[0] - a[0]) / long) * (w / 2),
      s = (p: P, k: number): P => [p[0] + nx * k, p[1] + 0.03, p[2] + nz * k];
    m.quad(s(a, 1), s(b, 1), s(b, -1), s(a, -1), { ...felt, tint: o.tint ?? felt.tint, cell: 2, double: true }, [[0, v / 3], [0, (v + long) / 3], [w / 3, (v + long) / 3], [w / 3, v / 3]]);
    v += long;
  }
}
/** Top middle at (x,y,z); the strings go `up` to a beam, which is drawn unless you have one (`beam: false`). */
export function floorOnStrings(m: Mason, x: number, y: number, z: number, w: number, d: number, o: { yaw?: number; up?: number; felt?: boolean; hold?: boolean; beam?: boolean | number } = {}) {
  const up = o.up ?? 8,
    thin = deco({ ...wood, solid: false });
  m.at(x, y, z, o.yaw ?? 0, () => {
    ledge(m, 0, -0.26, 0, w, 0.26, d, { ...wood, foot: 0 }, { top: { ...wood, foot: 0 }, lip: 0xfff2d2 });
    if (o.felt ?? true) m.quad([-w * 0.4, 0.02, d * 0.4], [w * 0.4, 0.02, d * 0.4], [w * 0.4, 0.02, -d * 0.4], [-w * 0.4, 0.02, -d * 0.4], { ...felt, cell: 3 });
    for (const s of [-1, 1]) {
      m.box(s * w * 0.36, -0.44, 0, 0.16, 0.18, d + 0.3, thin);
      for (const f of [-1, 1]) {
        const Z = f * (d / 2 + 0.08);
        m.bar([s * w * 0.36, -0.42, Z], [s * w * 0.36, up, f * (o.beam === false ? d / 2 + 0.08 : Math.min(d / 2, 0.16))], 0.032, deco({ tint: hue.string }), 4);
        // A knot under the bearer, a bronze eye where hands go.
        turned(m, s * w * 0.36, -0.56, Z, [[0, 0.03], [0.05, 0.09], [0.12, 0.03]], 6, deco({ ...bronze, solid: false }));
        if (o.hold ?? true) m.hold([s * w * 0.36, 0.3, Z], [s * w * 0.36, up - 0.3, f * Math.min(d / 2, 0.3)], 'pole');
      }
    }
    if (o.beam !== false) {
      const l = typeof o.beam === 'number' ? o.beam : w + 2;
      m.box(0, up, 0, l, 0.5, 0.42, { ...wood, foot: 0 });
      for (const s of [-1, 1]) m.box(s * w * 0.36, up - 0.03, 0, 0.14, 0.58, 0.48, deco({ ...bronze, solid: false }));
    }
  });
}
/** Seat faces +z. */
export function pew(m: Mason, x: number, y: number, z: number, w: number, o: { yaw?: number; kneeler?: boolean } = {}) {
  m.at(x, y, z, o.yaw ?? 0, () => {
    m.box(0, 0.4, 0.05, w, 0.09, 0.5, wood);
    m.box(0, 0.45, -0.24, w, 0.72, 0.09, wood);
    m.box(0, 1.14, -0.24, w + 0.06, 0.1, 0.22, { ...wood, tint: shade(hue.wood, 1.2) });
    for (const s of [-1, 1]) m.box((s * w) / 2, 0, 0, 0.12, 1.3, 0.72, wood, 'b');
    if (o.kneeler ?? true) m.box(0, 0, 0.62, w * 0.86, 0.16, 0.26, deco({ tex: 'wool', uv: 1, tint: hue.plum }), 'b');
  });
}
export function table(m: Mason, x: number, y: number, z: number, long: number, o: { yaw?: number; laid?: number } = {}) {
  const w = 1.4,
    h = 0.86,
    r = chance(m, x, y, z),
    linen = { tex: 'greyfelt', tint: 0xf8daab, cell: 0.65, glow: 0.14 },
    oak = { ...wood, tint: 0x81503b, cell: 1.2 },
    china = deco({ tex: 'plaster', tint: 0xffefdc, glow: 0.25 }),
    edge = deco({ ...bronze, tint: 0xfbd79a, glow: 0.24 });
  m.at(x, y, z, o.yaw ?? 0, () => {
    m.box(0, h - 0.13, 0, long, 0.13, w, oak, '', { ...oak, tint: 0xcb8e59 });
    const n = Math.max(2, Math.round(long / 3) + 1);
    for (let i = 0; i < n; i++) {
      const X = (i / (n - 1) - 0.5) * (long - 0.9);
      m.box(X, 0, 0, 0.19, h - 0.13, 0.62, oak, 'tb');
      m.box(X, 0, 0, 0.22, 0.12, 1.12, oak, 'b');
      m.box(X, 0.58, 0, 0.21, 0.15, 1.21, oak, 't');
    }
    const u = long / 2 - 0.14;
    m.quad([-u, h + 0.01, 0.36], [u, h + 0.01, 0.36], [u, h + 0.01, -0.36], [-u, h + 0.01, -0.36], deco(linen));
    const seats = o.laid ?? Math.round(long / 1.5);
    for (const s of [-1, 1]) {
      m.box(0, 0.417, s * 1.12, long * 0.96, 0.074, 0.36, oak, '', { ...oak, tint: 0xe8ad76 });
      m.box(0, 0.29, s * 1.12, long * 0.94, 0.127, 0.13, oak, 't');
      for (let i = 0; i < n; i++)
        m.box(((i / (n - 1)) - 0.5) * long * 0.9, 0, s * 1.12, 0.14, 0.42, 0.29, oak, 'tb');
      // A plate, an upturned cup and an empty spoon loop. The spoons are still on the wall.
      for (let i = 0; i < seats; i++) {
        const X = ((i + 0.5) / seats - 0.5) * (long - 1.12) + 0.09 * (r() - 0.5);
        const Z = s * (0.49 + 0.06 * (r() - 0.5));
        turned(m, X, h, Z, [[0, 0.09], [0.025, 0.14], [0.058, 0.165], [0.064, 0.148], [0.034, 0.105]], 12, china, { caps: 'top' });
        turned(m, X + s * 0.32, h, Z, [[0, 0.092], [0.026, 0.096], [0.164, 0.068], [0.184, 0.072]], 10, edge, { caps: 'top' });
        m.box(X - s * 0.3, h, Z, 0.11, 0.035, 0.048, edge, 'b');
      }
    }
  });
}
/** Rank along x, standing on y. 'tower' is tallest in the middle, 'wing' at -x. */
export function pipes(m: Mason, x: number, y: number, z: number, w: number, h: number, o: { yaw?: number; shape?: 'tower' | 'wing'; n?: number; case?: boolean } = {}) {
  const n = o.n ?? Math.max(5, Math.round(w / Math.max(0.28, h * 0.075)) | 1),
    r = chance(m, x, y, z);
  m.at(x, y, z, o.yaw ?? 0, () => {
    const base = Math.min(2.4, h * 0.2);
    if (o.case ?? true) {
      m.box(0, 0, -0.1, w + 0.3, base, 0.9, wood, 'b');
      m.box(0, base, 0.3, w + 0.4, 0.14, 0.2, deco({ ...wood, solid: false, tint: shade(hue.wood, 1.2) }));
    }
    for (let i = 0; i < n; i++) {
      if (n > 7 && i === 4) continue;
      const u = ((i + 0.5) / n) * 2 - 1,
        k = (o.shape ?? 'tower') === 'tower' ? 1 - Math.abs(u) * 0.55 : 1 - ((u + 1) / 2) * 0.7,
        H = (h - base) * k * (0.97 + r() * 0.05),
        q = (w / n) * 0.46 * (0.8 + k * 0.2),
        X = (u * w) / 2;
      turned(m, X, base, 0, [[0, q * 0.3], [H * 0.12, q], [H, q]], 8, deco({ tex: 'bellmetal', uv: 1.6, tint: 0xd8cba8 }), { caps: 'top', cap: deco({ tint: 0x3a342a }) });
      m.quad([X - q * 0.44, base + H * 0.14, q], [X + q * 0.44, base + H * 0.14, q], [X + q * 0.44, base + H * 0.14 + q * 0.8, q], [X - q * 0.44, base + H * 0.14 + q * 0.8, q], deco({ tint: 0x2c261e }));
    }
    m.clip(0, 0, 0, w, h * 0.6, 0.6, 'metal');
  });
}
export function stall(m: Mason, x: number, y: number, z: number, o: { yaw?: number; w?: number; h?: number; perch?: boolean } = {}) {
  const w = o.w ?? 1.8,
    h = o.h ?? 3.4,
    d = 0.9;
  m.at(x, y, z, o.yaw ?? 0, () => {
    m.box(0, 0, -d + 0.05, w, h * 0.82, 0.1, { ...wood, tint: shade(hue.wood, 0.78) }, 'nb');
    for (const s of [-1, 1]) m.box((s * w) / 2, 0, -d / 2, 0.12, h * 0.8, d, wood, 'b');
    m.box(0, 0, -d / 2, w - 0.12, 0.5, d - 0.03, wood, 'b', { ...felt, tint: hue.plum });
    m.tri([-w * 0.56, h * 0.8, 0.12], [w * 0.56, h * 0.8, 0.12], [0, h, 0.12], { ...wood, cell: 99 });
    for (const s of [-1, 1]) beam(m, [s * w * 0.58, h * 0.79, -d / 2 + 0.1], [0, h + 0.04, -d / 2 + 0.1], d + 0.3, 0.07, deco({ ...wood, solid: false }));
    bell(m, 0, h * 0.95, 0.2, 0.22, { solid: false });
    if (o.perch) m.bar([-w * 0.46, 1.1, -0.14], [w * 0.46, 1.1, -0.14], 0.045, deco({ ...wood, solid: false }), 6);
  });
}
export function slippers(m: Mason, x: number, y: number, z: number, w: number, h: number, o: { yaw?: number } = {}) {
  m.at(x, y, z, o.yaw ?? 0, () => {
    m.box(0, 0, 0.17, w, h, 0.34, { ...wood, cell: 99 }, 'nsb');
    const u = Math.round(w / 0.8),
      v = Math.round(h / 0.6),
      r = chance(m, 0, 0, 0);
    m.quad([-w / 2, 0, 0.34], [w / 2, 0, 0.34], [w / 2, h, 0.34], [-w / 2, h, 0.34], { tex: 'cubby', tint: 0xe2d6bc, solid: 'wood', cell: 2.4 }, [[0, 0], [u, 0], [u, v], [0, v]]);
    for (let i = 0; i < Math.round(w); i++)
      m.at((r() - 0.5) * w, 0, 0.7 + r() * 0.5, (r() - 0.5) * 1.4, () => {
        for (const s of [-1, 1]) (m.box(s * 0.09, 0, 0, 0.12, 0.05, 0.3, deco({ tex: 'felt', tint: hue.felt }), 'b'), m.box(s * 0.09, 0.05, 0.07, 0.12, 0.06, 0.15, deco({ tex: 'felt', tint: hue.plum }), 'b'));
      });
  });
}
export const sconce = (m: Mason, r: Kit | null, x: number, y: number, z: number, yaw: number, o: { reach?: number; power?: number } = {}) =>
  lamp(m, r, x, y, z, { kind: 'wall', yaw, color: hue.lamp, tint: 0x9a8a68, size: 0.8, reach: o.reach ?? 9, power: o.power ?? 1.5 });
export const hush = (m: Mason, x: number, y: number, z: number, w: number, yaw = 0) => m.at(x, y, z, yaw, () => (m.box(0, 0, -0.2, w, w * 0.375, 0.4, { ...wall, cell: 4 }, ''), sign(m, 0, 0, 0.02, w, w * 0.375, 0, { tex: 'hush', tint: hue.bone })));
/** Its top along a -> b; the knees go down whatever stands at its ends. */
export function tieBeam(m: Mason, a: P, b: P, o: { t?: number; knee?: number } = {}) {
  const t = o.t ?? 0.5,
    k = o.knee ?? 1.6;
  beam(m, [a[0], a[1] - t / 2, a[2]], [b[0], b[1] - t / 2, b[2]], t, t, { ...wood, foot: 0 });
  if (k) for (const [p, q] of [[a, b], [b, a]] as const) {
    const e = mixP([p[0], p[1] - t, p[2]], [q[0], q[1] - t, q[2]], Math.min(0.4, k / dist(a, b))),
      f = mixP(p, q, 0.02 / dist(a, b) + 0.01);
    beam(m, [f[0], p[1] - t - k, f[2]], e, t * 0.5, t * 0.6, deco({ ...wood, solid: false }));
    m.box(f[0], p[1] - t - k - 0.3, f[2], t * 0.7, k + 0.3, t * 0.7, deco({ ...wood, solid: false }));
  }
}
export function nook(m: Mason, r: Kit | null, x: number, y: number, z: number, kind: 'pews' | 'bells' | 'books' | 'stools', o: { s?: number; yaw?: number } = {}) {
  const s = o.s ?? 3,
    c = chance(m, x, y, z, 51),
    book = (tint: number) => deco({ tex: 'plaster', tint });
  m.hand(x, y, z, o.yaw ?? 0, () => {
    if (kind === 'pews') {
      pew(m, 0, 0, -s * 0.22, s * 0.8);
      pew(m, 0.1, 0, s * 0.26, s * 0.74, { yaw: 0.06 });
    } else if (kind === 'bells') {
      bell(m, -s * 0.2, s * 0.42, 0, s * 0.4, { mute: true });
      bell(m, s * 0.24, s * 0.2, s * 0.12, s * 0.28, { tilt: 1.2, solid: true });
      bell(m, s * 0.12, s * 0.17, -s * 0.28, s * 0.17, { solid: false });
      m.box(-s * 0.2, s * 0.4, 0, s * 0.54, 0.12, 0.16, { ...wood, cell: 99 });
      for (const q of [-1, 1]) m.box(-s * 0.2 + q * s * 0.24, 0, 0, 0.12, s * 0.42, 0.14, { ...wood, cell: 99 }, 'b');
    } else if (kind === 'books') {
      m.box(0, 0, 0, s * 0.3, 1.05, 0.4, { ...wood, cell: 99 }, 'b');
      tilted(m, 0, 1.1, 0, 0, 0.42, 0, () => {
        m.box(0, 0, 0, s * 0.42, 0.06, 0.62, deco({ ...wood, solid: false }));
        for (const q of [-1, 1]) m.box(q * 0.16, 0.06, 0.02, 0.3, 0.05, 0.4, book(0xf4ecd8));
      });
      for (let i = 0; i < 3; i++) m.at(s * 0.3, 0, (i - 1) * 0.5, c(), () => {
        for (let b = 0; b < 2 + i; b++) m.box((c() - 0.5) * 0.08, b * 0.1, 0, 0.42, 0.1, 0.3, book(pick(c, [hue.plum, 0x8e8c86, 0xd8c69c])));
      });
      lamp(m, r, -s * 0.34, 0, -0.1, { kind: 'post', h: 2, yaw: 1.4, color: hue.lamp, tint: 0x9a8a68, size: 0.8, reach: 8 });
    } else for (let i = 0; i < 5; i++) turned(m, Math.sin(i * 1.26) * s * 0.32, 0, Math.cos(i * 1.26) * s * 0.32, [[0, 0.2], [0.06, 0.07], [0.42, 0.06], [0.48, 0.24], [0.54, 0.24]], 8, { ...wood, cell: 99 }, { cap: deco({ tex: 'felt', tint: i % 3 ? hue.felt : hue.plum }) });
  });
}
export const light = (m: Mason, r: Kit | null, x: number, y: number, z: number, o: Parameters<typeof lamp>[5] = {}) => lamp(m, r, x, y, z, { color: hue.lamp, tint: 0x9a8a68, ...o });
