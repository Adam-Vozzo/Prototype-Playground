/**
 * The Treadles: a lake with a street under it, landing stages, and pedals as long as roads. Green-black to teal, lamp yellow.
 * What bears a floor here: piles (jetty), quay walls, pedestals under a pedal's hinge, connecting rods.
 *
 *   pedal       2-8 m wide, 8-60 m long   iron tread on ribs, hinged at its far end; pitch it; walk up it
 *   rod         any two points            connecting rod with an eye at both ends, 0.3-1.4 m thick
 *   crank       3-14 m                    shaft in two bearings with a throw between them
 *   chock       1-6 m                     oak wedge with a rope: a step, a stop, a thing to pull out
 *   jetty       any line, 1.4-4 m wide    boards on piles that go `down` into the water, weed on them
 *   bollard     0.5-1.4 m thick           iron, wound with rope
 *   quay        any line, any depth       wall of big blocks with a coping you can grab, rings, weed at the waterline
 *   house       4-8 m wide, 4-12 m tall   one front of the drowned street: door, windows, some lit, gable, moss
 *   streetlamp  3-6 m                     still burning, under water or over it
 *   boat        3-9 m long                half a shuttle, with a thwart; floats at y
 *   sluice      2-8 m wide                iron gate in a frame with a wheel; `open` 0..1
 *   vaultway    any line, 3-9 m wide      a tiled drain to walk through: barrel vault, two ledges, a channel
 *   weeds       any line overhead         ribbon weed and lost thread hanging
 *   nook        2-5 m                     a cluster to scatter: 'landing', 'waiting', 'pump'
 *
 * Coats: `floor` (quay stone), `tile`, `iron`, `oak`, `tread`; `bears` for bearers.ts. Textures: plateiron algaetile drownedoak
 * quaystone treadplate oilcanvas wetrope weed. See them: tools/underloom/kit-sheet.mjs treadles pieces
 */
import { beam, chance, deco, dist, drape, mixP, pick, ring, sag, shade, sign, spline, tau, tilted, tube, turned, type Coat, type Kit, type Mason, type P } from './line';
import type { Bearer } from './bearers';
import { clutter, lamp, ledge, strands } from './common';
export { deco, shade } from './line';

export const hue = { iron: 0xa8b4ac, tile: 0xcfe2d8, oak: 0xb4beb0, stone: 0xc4d0c6, lamp: 0xffd98a, deep: 0x4f6a62, rope: 0xc0bca4, weed: 0xa4ba94, canvas: 0xc8d2c4, water: 0x41655e };
export const floor: Coat = { tex: 'quaystone', tint: hue.stone, solid: 'stone' };
export const tile: Coat = { tex: 'algaetile', tint: hue.tile, solid: 'stone', foot: 0.3 };
export const iron: Coat = { tex: 'plateiron', tint: hue.iron, solid: 'metal', foot: 0 };
export const oak: Coat = { tex: 'drownedoak', tint: hue.oak, solid: 'wood', foot: 0 };
export const tread: Coat = { tex: 'treadplate', tint: 0xc4ccc2, solid: 'metal' };
export const bears: Bearer = { wood: oak, iron: { ...iron, cell: 4 }, rope: { tex: 'twist', tint: hue.rope, solid: false } };

/** Hinge at (x,y,z), the tread's end away from you; it comes towards +z, falling by `pitch` radians. Its top runs through y at the hinge. */
export function pedal(m: Mason, x: number, y: number, z: number, w: number, long: number, o: { yaw?: number; pitch?: number; foot?: number; ribs?: boolean } = {}) {
  const t = Math.max(0.3, w * 0.08),
    pitch = o.pitch ?? 0.12,
    n = Math.max(2, Math.round(long / 4));
  tilted(m, x, y, z, o.yaw ?? 0, pitch, 0, () => {
    m.box(0, -t, long / 2, w, t, long, { ...iron, cell: 3 }, '', { ...tread, cell: 3 });
    // Flanges either side, bitten by all the shoes that slid off them.
    for (const s of [-1, 1]) m.box(s * (w / 2 + 0.09), -t * 1.5, long / 2, 0.18, t * 1.5 + 0.16, long, { ...iron, tint: shade(hue.iron, 1.1), cell: 4 }, 'b');
    if (o.ribs ?? true) for (let i = 0; i < n; i++) m.box(0, -t * 2.6, (long * (i + 0.5)) / n, w * 0.92, t * 1.7, t * 0.7, { ...iron, cell: 99 }, 't');
    m.box(0, -t * 3, long / 2, t * 1.2, t * 2.2, long * 0.96, { ...iron, cell: 5 }, 't');
    // The name somebody cast in it, worn away: a raised plate.
    m.box(0, 0, long * 0.94, w * 0.5, 0.05, w * 0.2, deco({ ...tread, tint: shade(hue.iron, 1.3) }), 'b');
    tube(m, [[-w * 0.62, -t * 0.6, 0], [w * 0.62, -t * 0.6, 0]], t * 1.1, { ...iron, solid: 'metal' }, { n: 10 });
  });
  const foot = o.foot ?? 0;
  if (foot > 0)
    m.at(x, y, z, o.yaw ?? 0, () => {
      for (const s of [-1, 1]) {
        m.box(s * w * 0.62, -foot, 0, t * 2.2, foot + t * 0.4, t * 4, { ...floor, foot: 0.3 }, 'b');
        m.box(s * w * 0.62, -t * 2.2, 0, t * 2.4, t * 3, t * 3, { ...iron, cell: 99 });
      }
    });
}
/** From a to b with an eye round each. */
export function rod(m: Mason, a: P, b: P, t = 0.5, o: { tint?: number; eyes?: boolean; hold?: boolean } = {}) {
  const c: Coat = { ...iron, tint: o.tint ?? hue.iron, solid: t > 0.3 ? 'metal' : false, cell: 4 };
  beam(m, mixP(a, b, 0.04), mixP(a, b, 0.96), t * 0.62, t, c);
  if (o.hold) m.hold(a, b, 'pole');
  if (o.eyes === false) return;
  const yaw = Math.atan2(b[0] - a[0], b[2] - a[2]);
  for (const p of [a, b]) m.at(p[0], p[1], p[2], yaw, () => {
    tilted(m, 0, 0, 0, 0, 0, Math.PI / 2, () => turned(m, 0, -t * 0.42, 0, [[0, t * 1.15], [t * 0.84, t * 1.15]], 12, { ...c, cell: 99 }));
    tilted(m, 0, 0, 0, 0, 0, Math.PI / 2, () => turned(m, 0, -t * 0.62, 0, [[0, t * 0.5], [t * 1.24, t * 0.5]], 8, { ...c, tint: shade(c.tint!, 1.5), cell: 99, solid: false }));
  });
}
/** Middle of the shaft at (x,y,z), running along x; `s` its length, `turn` where the throw stands. Bearings go down `foot`. */
export function crank(m: Mason, x: number, y: number, z: number, s: number, o: { yaw?: number; turn?: number; foot?: number; thick?: number } = {}) {
  const t = o.thick ?? s * 0.07,
    a = o.turn ?? 0.6,
    throw_ = s * 0.2,
    e: P = [0, Math.cos(a) * throw_, Math.sin(a) * throw_],
    bright = { ...iron, tint: shade(hue.iron, 1.5), solid: 'metal' as const },
    foot = o.foot ?? s * 0.3;
  m.at(x, y, z, o.yaw ?? 0, () => {
    for (const k of [-1, 1]) {
      tube(m, [[k * s * 0.5, 0, 0], [k * s * 0.14, 0, 0]], t, bright, { n: 10 });
      beam(m, [k * s * 0.17, -Math.cos(a) * t * 1.8, -Math.sin(a) * t * 1.8], [k * s * 0.17, e[1] + Math.cos(a) * t * 1.6, e[2] + Math.sin(a) * t * 1.6], t * 1.3, t * 2.8, { ...iron, cell: 99 });
      m.box(k * s * 0.38, -foot, 0, s * 0.1, foot - t * 0.6, t * 5, { ...iron, cell: 99 }, 'b');
      turned(m, k * s * 0.38, -t * 1.5, 0, [[0, t * 2], [t * 2.6, t * 2], [t * 3.4, t * 1.2]], 8, { ...iron, cell: 99 });
    }
    tube(m, [[-s * 0.17, e[1], e[2]], [s * 0.17, e[1], e[2]]], t * 0.9, bright, { n: 10 });
  });
}
/** Thin edge towards +z. */
export function chock(m: Mason, x: number, y: number, z: number, s: number, o: { yaw?: number; h?: number; rope?: boolean } = {}) {
  const h = o.h ?? s * 0.6,
    w = s * 0.7,
    c = { ...oak, cell: 2 };
  m.at(x, y, z, o.yaw ?? 0, () => {
    const l = s / 2;
    m.quad([-w / 2, 0.06, l], [w / 2, 0.06, l], [w / 2, h, -l], [-w / 2, h, -l], c);
    m.quad([w / 2, 0, -l], [-w / 2, 0, -l], [-w / 2, h, -l], [w / 2, h, -l], c);
    m.quad([w / 2, 0, l], [w / 2, 0, -l], [w / 2, h, -l], [w / 2, 0.06, l], c);
    m.quad([-w / 2, 0, -l], [-w / 2, 0, l], [-w / 2, 0.06, l], [-w / 2, h, -l], c);
    m.box(0, h * 0.62, -l - 0.02, w * 1.02, h * 0.16, 0.05, deco({ ...iron }), 's');
    if (o.rope ?? true) tube(m, spline([[-w * 0.2, h * 0.8, -l], [-w * 0.1, h * 0.7, -l - s * 0.2], [w * 0.05, h * 0.16, -l - s * 0.34], [w * 0.4, 0.05, -l - s * 0.7]], 10), Math.min(0.09, s * 0.035), deco({ tex: 'twist', tint: hue.rope }), { n: 5 });
  });
}
/** Deck through a and b (the middle of the walking surface). `rail` 'l', 'r' or both. */
export function jetty(m: Mason, a: P, b: P, w: number, o: { down?: number; rail?: '' | 'l' | 'r' | 'lr'; each?: number; miss?: number; lamp?: Kit | null } = {}) {
  const long = dist(a, b),
    down = o.down ?? 4,
    n = Math.max(1, Math.round(long / (o.each ?? 3.4))),
    r = chance(m, ...a, 109),
    rise = b[1] - a[1],
    yaw = Math.atan2(-(b[2] - a[2]), b[0] - a[0]);
  m.at(a[0], a[1], a[2], yaw, () => {
    const boards_ = Math.max(1, Math.round(long / 0.62));
    for (let i = 0; i < boards_; i++) {
      if (r() < (o.miss ?? 0.05) && i > 1 && i < boards_ - 2) continue;
      const x = (long * (i + 0.5)) / boards_,
        out = (r() - 0.5) * 0.24;
      m.box(x, (rise * x) / long - 0.09 - r() * 0.02, out, long / boards_ - 0.05, 0.09, w + r() * 0.16, { ...oak, tint: shade(hue.oak, 0.95 + r() * 0.35), cell: 99 }, 'b');
    }
    // So that a missing board is a gap to see and not one to fall into.
    m.clip(long / 2, -0.12, 0, long, 0.1, w, 'wood');
    for (const s of [-1, 1]) beam(m, [0, -0.2, s * w * 0.36], [long, rise - 0.2, s * w * 0.36], 0.16, 0.22, { ...oak, solid: false, cell: 4 });
    for (let i = 0; i <= n; i++)
      for (const s of [-1, 1]) {
        const x = (long * i) / n,
          railed = o.rail?.includes(s < 0 ? 'l' : 'r'),
          up = railed ? 1.05 : r() < 0.4 ? 0.5 + r() * 0.5 : 0.1,
          px = x + (r() - 0.5) * 0.1;
        turned(m, px, (rise * i) / n - down, s * (w / 2 + 0.14), [[0, 0.17], [down * 0.6, 0.16], [down + up, 0.14]], 7, { ...oak, cell: 3 });
        if (r() < 0.7) for (const q of [0, 1.5]) m.card(px, (rise * i) / n - 1.9, s * (w / 2 + 0.14), 0.9, 1.5, q, { tex: 'weed', tint: hue.weed, cell: 99 });
        if (railed && i < n) for (const h of [0.95, 0.5]) tube(m, sag([x, (rise * i) / n + h, s * (w / 2 + 0.14)], [x + long / n, (rise * (i + 1)) / n + h, s * (w / 2 + 0.14)], 0.12, 4), 0.035, deco({ tex: 'twist', tint: hue.rope }), { n: 4, caps: false });
      }
    if (o.lamp !== undefined) lamp(m, o.lamp, long - 0.3, rise, w / 2 + 0.1, { kind: 'post', h: 2.3, color: hue.lamp, yaw: Math.PI });
  });
}
export function bollard(m: Mason, x: number, y: number, z: number, t = 0.7, o: { rope?: boolean } = {}) {
  turned(m, x, y, z, [[0, t * 0.62], [t * 0.2, t * 0.5], [t * 1.3, t * 0.42], [t * 1.5, t * 0.62], [t * 1.72, t * 0.56], [t * 1.85, t * 0.24]], 10, { ...iron, tint: shade(hue.iron, 0.9) });
  if (o.rope ?? true) turned(m, x, y + t * 0.34, z, [[0, t * 0.5], [t * 0.1, t * 0.6], [t * 0.6, t * 0.58], [t * 0.7, t * 0.46]], 10, deco({ tex: 'wetrope', uv: 0.6, tint: hue.rope }), { caps: false });
}
/** Along a -> b (left to right seen from the water, at the top). */
export function quay(m: Mason, a: P, b: P, deep: number, o: { thick?: number; water?: number; rings?: boolean; steps?: number } = {}) {
  const long = dist(a, b),
    thick = o.thick ?? 1,
    r = chance(m, ...a, 113),
    yaw = Math.atan2(-(b[2] - a[2]), b[0] - a[0]);
  m.at(a[0], a[1], a[2], yaw, () => {
    m.box(long / 2, -deep, -thick / 2, long, deep - 0.34, thick, { ...floor, foot: 0.2 }, 'bt');
    const n = Math.max(1, Math.round(long / 1.8));
    for (let i = 0; i < n; i++) m.box((long * (i + 0.5)) / n, -0.36, -thick / 2 + 0.07 + (r() - 0.5) * 0.06, long / n - 0.02, 0.36, thick + 0.12, { ...floor, tint: shade(hue.stone, 1.1 + r() * 0.3), cell: 3 }, 'b');
    if (o.rings ?? true) for (let x = 2.4; x < long; x += 6) tube(m, ring(x, -0.95, 0.09, 0.22, { up: true, n: 10 }), 0.035, deco({ ...iron, tint: shade(hue.iron, 0.8) }), { n: 5, caps: false });
    const w = o.water ?? 1.4;
    for (let x = 0.6; x < long; x += 1.1 + r() * 1.6) sign(m, x, -w - 1.5, 0.02, 0.9, 1.6, 0, { tex: 'weed', tint: hue.weed, double: true });
    if (o.steps) for (let i = 0; i < Math.ceil(deep / 0.36); i++) m.box(long - 0.9 - i * 0.5, -0.36 * (i + 1) - 0.36, 0.55, 0.52, 0.36, 1.1, { ...floor, cell: 99 }, 'bn');
  });
}
/** The light in a window `w` wide and `h` high: four panes in front of its painted sash, so that it still shines through ten metres of water. */
export function panes(m: Mason, x: number, y: number, z: number, w: number, h: number, glow = 1, tint = 0xffcf78) {
  for (const a of [-1, 1]) for (const b of [0, 1]) {
    const px = x + a * w * 0.17,
      py = y + h * (0.13 + b * 0.38);
    m.quad([px - w * 0.14, py, z], [px + w * 0.14, py, z], [px + w * 0.14, py + h * 0.33, z], [px - w * 0.14, py + h * 0.33, z], deco({ tint, glow }));
  }
}
/** One front, facing +z, standing at y; `deep` metres of house behind it. */
export function house(m: Mason, r: Kit | null, x: number, y: number, z: number, w: number, h: number, o: { yaw?: number; lit?: number; deep?: number; lean?: number; coat?: Coat; door?: boolean; bright?: number; washed?: boolean; lamp?: number } = {}) {
  const c = chance(m, x, y, z, 127),
    deep = o.deep ?? 5,
    coat = o.coat ?? pick(c, [tile, { ...floor, foot: 0.3 }, { ...tile, tint: 0xd8d0b8 }] as Coat[]),
    roof = w * 0.42,
    body = h - roof;
  tilted(m, x, y, z, o.yaw ?? 0, 0, o.lean ?? (c() - 0.5) * 0.05, () => {
    m.box(0, 0, -deep / 2, w, body, deep, coat, 'bt');
    m.tri([-w / 2, body, 0], [w / 2, body, 0], [0, h, 0], coat);
    m.tri([w / 2, body, -deep], [-w / 2, body, -deep], [0, h, -deep], coat);
    const slate: Coat = { tex: 'slates', tint: 0x9cb0ac, solid: 'stone', cell: 3 };
    m.quad([w / 2 + 0.3, body - 0.26, 0.3], [w / 2 + 0.3, body - 0.26, -deep], [0, h, -deep], [0, h, 0.3], slate);
    m.quad([-w / 2 - 0.3, body - 0.26, -deep], [-w / 2 - 0.3, body - 0.26, 0.3], [0, h, 0.3], [0, h, -deep], slate);
    const trim = deco({ ...oak, tint: 0x8a988e });
    for (const s of [-1, 1]) beam(m, [s * (w / 2 + 0.34), body - 0.3, 0.32], [0, h + 0.06, 0.32], 0.1, 0.26, trim);
    if (o.washed) {
      // Silt collects on the exposed storey beams and the little window sills.
      const wood = deco({ tex: 'drownedoak', tint: 0x796456 }), salt = deco({ tex: 'shoresilt', tint: 0xc2b8a1 });
      for (const s of [-1, 1]) {
        m.box(s * (w / 2 - 0.13), 0, 0.06, 0.22, body, 0.21, wood, 'nb');
        beam(m, [s * (w / 2 - 0.27), body - 0.07, 0.12], [s * w * 0.14, h - roof * 0.32, 0.12], 0.22, 0.24, wood);
        beam(m, [s * (w / 2 + 0.3), body - 0.29, 0.28], [s * (w / 2 + 0.3), body - 0.29, -deep], 0.16, 0.22, wood);
      }
      for (const v of [2.47, body - 0.25]) m.box(0, v, 0.11, w, 0.19, 0.3, wood, 'n', salt);
      m.box(0, body - 0.06, 0.09, 0.2, roof, 0.19, wood, 'nb');
      for (const s of [-1, 1]) weeds(m, [s * w * 0.32, body - 0.17, 0.26], [s * w * 0.51, body - 0.17, 0.26], 1.05 + 0.4 * s);
    }
    const floors = Math.max(1, Math.floor(body / 2.7)),
      across = Math.max(1, Math.floor(w / 2)),
      doorAt = Math.floor(c() * across);
    for (let f = 0; f < floors; f++)
      for (let i = 0; i < across; i++) {
        const px = ((i + 0.5) / across - 0.5) * w * 0.94,
          py = f * 2.7 + 0.95;
        if (!f && i === doorAt && (o.door ?? true)) {
          sign(m, px, 0, 0.02, 1.1, 2.2, 0, { tex: 'door', tint: 0x8fa89a, uv: 1, cell: 99 });
          m.box(px, 0, 0.3, 1.5, 0.18, 0.6, { ...floor, cell: 99 }, 'bn');
          continue;
        }
        const on = c() < (o.lit ?? 0.35);
        sign(m, px, py, 0.03, 0.9, 1.3, 0, { tex: 'window', tint: on ? o.lamp ?? hue.lamp : 0x5a7a74, glow: on ? 0.95 : 0.08, cell: 99 });
        if (on && o.bright) panes(m, px, py, 0.08, 0.9, 1.3, o.lamp ? 1.4 : 1, o.lamp);
        m.box(px, py - 0.12, 0.1, 1.15, 0.12, 0.2, trim, 'bn', o.washed ? deco({ tex: 'shoresilt', tint: 0xd5c6a2 }) : trim);
        if (o.washed) {
          const frame = deco({ tex: 'drownedoak', tint: 0x78604d });
          for (const s of [-1, 1]) m.box(px + s * 0.49, py, 0.07, 0.1, 1.3, 0.16, frame, 'nbt');
          m.box(px, py + 1.3, 0.09, 1.14, 0.11, 0.2, frame, 'n');
        }
        if (on) {
          m.lamp(px, py + 0.5, 1.4, o.lamp ?? hue.lamp, 7, o.bright ?? 1);
          r?.halo?.(px, py + 0.6, 0.4, o.lamp ?? hue.lamp, 1.8, 0.35, 0.05);
        }
      }
    for (let i = 0; i < 3; i++) if (c() < 0.7) sign(m, (c() - 0.5) * w * 0.9, body - 1.9, (o.washed ? 0.27 : 0.16) + i * 0.03, 1, 1.8, 0, { tex: 'weed', tint: hue.weed, double: true });
  });
}
export function streetlamp(m: Mason, r: Kit | null, x: number, y: number, z: number, h = 4, o: { yaw?: number; reach?: number; power?: number; out?: boolean; lean?: number } = {}) {
  tilted(m, x, y, z, o.yaw ?? 0, 0, o.lean ?? 0, () => {
    turned(m, 0, 0, 0, [[0, 0.26], [0.3, 0.22], [0.5, 0.1], [h * 0.55, 0.08], [h * 0.57, 0.13], [h * 0.6, 0.07], [h * 0.84, 0.055]], 8, { ...iron, solid: 'metal' });
    m.bar([-0.35, h * 0.76, 0], [0.35, h * 0.76, 0], 0.03, deco(iron), 4);
    const q = h * 0.05 + 0.12;
    turned(m, 0, h * 0.84, 0, [[0, q * 0.5], [q * 2.2, q]], 6, { tint: o.out ? 0x3a504a : hue.lamp, glow: o.out ? 0.1 : 1, solid: false }, { caps: 'bottom' });
    turned(m, 0, h * 0.84 + q * 2.2, 0, [[0, q * 1.25], [q * 0.8, q * 0.5], [q * 1.1, q * 0.16]], 6, deco(iron));
    if (o.out) return;
    m.lamp(0, h * 0.84 + q, 0, hue.lamp, o.reach ?? 13, o.power ?? 2);
    r?.halo?.(0, h * 0.84 + q, 0, hue.lamp, 2.6, 0.55, 0.05);
  });
}
/** Afloat at y (its deck is a little above). Bow towards +z. */
export function boat(m: Mason, x: number, y: number, z: number, long: number, o: { yaw?: number; tint?: number; awning?: boolean; roll?: number } = {}) {
  const w = long * 0.24,
    d = Math.min(0.9, long * 0.13),
    n = 10,
    c: Coat = { ...oak, tint: o.tint ?? 0xc4b89c, cell: 99, double: true },
    half = (t: number) => (w / 2) * Math.sin(Math.min(1, Math.max(0, t * 0.92 + 0.08)) * Math.PI) ** 0.55,
    at = (i: number, k: number, up: number): P => [k * half(i / n), up * d - d * 0.45 + ((i / n) * 2 - 1) ** 4 * d * 0.5, (i / n - 0.5) * long];
  tilted(m, x, y, z, o.yaw ?? 0, 0, o.roll ?? 0, () => {
    for (let i = 0; i < n; i++) {
      for (const s of [-1, 1]) m.quad(...((s > 0 ? [at(i + 1, s * 0.7, 0), at(i, s * 0.7, 0), at(i, s, 1), at(i + 1, s, 1)] : [at(i, s * 0.7, 0), at(i + 1, s * 0.7, 0), at(i + 1, s, 1), at(i, s, 1)]) as [P, P, P, P]), c);
      m.quad(at(i, 0.7, 0.3), at(i, -0.7, 0.3), at(i + 1, -0.7, 0.3), at(i + 1, 0.7, 0.3), { ...c, tint: shade(c.tint!, 1.15) });
    }
    for (const s of [-1, 1]) tube(m, Array.from({ length: n + 1 }, (_, i) => at(i, s, 1)), 0.05, deco({ ...oak, tint: shade(c.tint!, 1.4) }), { n: 5 });
    for (const t of [0.34, 0.66]) m.box(0, d * 0.22, (t - 0.5) * long, half(t) * 1.9, 0.07, 0.34, { ...oak, tint: shade(c.tint!, 1.3), cell: 99 });
    if (o.awning) {
      const l = long * 0.36;
      for (const e of [-1, 1]) tube(m, ring(0, d * 0.4, (e * l) / 2, w * 0.5, { up: true, from: -Math.PI / 2, turns: 0.5, n: 8 }), 0.03, deco(oak), { n: 4 });
      drape(m, 8, 2, (u, v) => [Math.cos(Math.PI * (1 - u)) * w * 0.52, d * 0.4 + Math.sin(Math.PI * u) * w * 0.52, (v - 0.5) * l], { tex: 'oilcanvas', tint: hue.canvas }, { wide: w * 1.5, high: l });
    }
  });
}
/** Middle of the sill at (x,y,z), across x. */
export function sluice(m: Mason, x: number, y: number, z: number, w: number, h: number, o: { yaw?: number; open?: number; wheel?: boolean } = {}) {
  const t = Math.max(0.3, w * 0.09),
    lift = (o.open ?? 0) * h * 0.9;
  m.at(x, y, z, o.yaw ?? 0, () => {
    for (const s of [-1, 1]) m.box(s * (w / 2 + t / 2), 0, 0, t, h * 1.9, t * 1.6, { ...iron, cell: 3 }, 'b');
    m.box(0, h * 1.9 - 0.02, 0, w + t * 2.6, t, t * 2, { ...iron, cell: 3 });
    m.box(0, lift, 0, w, h, t * 0.5, { ...iron, cell: 2 });
    for (let i = 1; i < 4; i++) m.box(0, lift + (h * i) / 4 - 0.07, 0, w - 0.02, 0.14, t * 0.9, deco(iron));
    m.bar([0, lift + h, 0], [0, h * 1.9 + t * 2.6, 0], t * 0.18, { ...iron, tint: shade(hue.iron, 1.5) }, 6);
    if (o.wheel ?? true) {
      tube(m, ring(0, h * 1.9 + t * 2, 0, w * 0.18, { n: 14 }), t * 0.14, deco({ ...iron, tint: 0xd0b070 }), { n: 5, caps: false });
      for (let i = 0; i < 4; i++) m.bar([0, h * 1.9 + t * 2, 0], [Math.sin((i * tau) / 4) * w * 0.18, h * 1.9 + t * 2, Math.cos((i * tau) / 4) * w * 0.18], t * 0.09, deco({ ...iron, tint: 0xd0b070 }), 4);
    }
  });
}
/** From a to b along the floor's middle. Water in the channel is yours: r.water at y - 0.3. `gaps` leaves the crown open over some bays. */
export function vaultway(m: Mason, a: P, b: P, w: number, h: number, o: { channel?: number; ribs?: number; gaps?: number; coat?: Coat } = {}) {
  const long = dist(a, b),
    n = Math.max(1, Math.round(long / (o.ribs ?? 3.2))),
    ch = o.channel ?? w * 0.4,
    side = (w - ch) / 2,
    k = 8,
    c = o.coat ?? tile,
    r = chance(m, ...a, 131),
    base = h - w / 2 > 0.4 ? h - w / 2 : h * 0.4,
    at = (i: number): [number, number] => {
      const t = Math.PI * (1 - i / k);
      return [Math.cos(t) * (w / 2), base + Math.sin(t) * (h - base)];
    };
  m.at(a[0], a[1], a[2], Math.atan2(b[0] - a[0], b[2] - a[2]), () => {
    for (const s of [-1, 1]) {
      m.box(s * (ch / 2 + side / 2), -1.2, long / 2, side, 1.2, long, { ...c, foot: 0 }, 'b', floor);
      m.box(s * (ch / 2 + 0.08), 0, long / 2, 0.16, 0.05, long, deco({ ...floor, tint: shade(hue.stone, 1.5) }), 'b');
      m.quad(...((s > 0 ? [[w / 2, 0, 0], [w / 2, 0, long], [w / 2, base, long], [w / 2, base, 0]] : [[-w / 2, 0, long], [-w / 2, 0, 0], [-w / 2, base, 0], [-w / 2, base, long]]) as [P, P, P, P]), c);
    }
    m.quad([-ch / 2, -1.2, long], [ch / 2, -1.2, long], [ch / 2, -1.2, 0], [-ch / 2, -1.2, 0], { ...c, tint: 0x7a9488 });
    for (let j = 0; j < n; j++) {
      const z0 = (long * j) / n,
        z1 = (long * (j + 1)) / n,
        open = r() < (o.gaps ?? 0);
      for (let i = 0; i < k; i++) {
        if (open && i > 2 && i < 5) continue;
        const [x0, y0] = at(i),
          [x1, y1] = at(i + 1),
          l = Math.hypot(x1 - x0, y1 - y0) / 2;
        m.quad([x0, y0, z1], [x0, y0, z0], [x1, y1, z0], [x1, y1, z1], { ...c, foot: 0, cell: 3 }, [[z1 / 2, i * l], [z0 / 2, i * l], [z0 / 2, (i + 1) * l], [z1 / 2, (i + 1) * l]]);
      }
      if (j) for (let i = 0; i < k; i++) {
        const [x0, y0] = at(i),
          [x1, y1] = at(i + 1);
        beam(m, [x0 * 0.97, y0 * 0.98, z0], [x1 * 0.97, y1 * 0.98, z0], 0.34, 0.2, deco({ ...floor, tint: shade(hue.stone, 1.1) }));
      }
    }
  });
}
export const weeds = (m: Mason, a: P, b: P, h: number, o: { gaps?: number } = {}) => strands(m, a, b, h, { tex: 'weed', tint: hue.weed, wide: h * 0.6, gaps: o.gaps });
export function nook(m: Mason, r: Kit | null, x: number, y: number, z: number, kind: 'landing' | 'waiting' | 'pump', o: { yaw?: number; s?: number } = {}) {
  const s = o.s ?? 1.6,
    c = chance(m, x, y, z, 137);
  m.hand(x, y, z, o.yaw ?? c() * tau, () => {
    if (kind === 'landing') {
      bollard(m, -s * 0.5, 0, 0.2, 0.55);
      clutter(m, s * 0.4, 0, -0.2, 0.4, ['crate', 'basket', 'bucket'], { n: 4, tint: 0xa0a890 });
      tube(m, spline([[-s * 0.5, 0.5, 0.2], [-s * 0.1, 0.06, 0.8], [s * 0.3, 0.06, 1.1], [s * 0.7, 0.06, 0.6], [s * 0.3, 0.06, 0.5]], 16), 0.05, deco({ tex: 'twist', tint: hue.rope }), { n: 5 });
      drape(m, 5, 3, (u, v) => [s * 0.9 + (u - 0.5) * 1.6, 1.6 * v + Math.sin(u * 9) * 0.05, -0.9 - (1 - v) * 0.4 + Math.sin(u * 7 + v * 3) * 0.09], { tex: 'net', tint: hue.rope }, { wide: 1.6, high: 1.6 });
      m.bar([s * 0.9 - 0.9, 0, -0.95], [s * 0.9 - 0.9, 1.75, -0.95], 0.05, oak, 5);
      m.bar([s * 0.9 + 0.9, 0, -0.95], [s * 0.9 + 0.9, 1.75, -0.95], 0.05, oak, 5);
    } else if (kind === 'waiting') {
      for (const k of [0, 1]) m.at(0, 0, k * -1.5, 0, () => {
        m.box(0, 0.42, 0, s * 1.8, 0.08, 0.5, { ...oak, tint: 0xd0c4a4, cell: 99 });
        m.box(0, 0.5, -0.26, s * 1.8, 0.6, 0.07, { ...oak, tint: 0xd0c4a4, cell: 99 }, 'b');
        for (const e of [-1, 1]) m.box(e * s * 0.8, 0, 0, 0.1, 0.44, 0.5, { ...iron, cell: 99 }, 'bt');
      });
      m.box(s * 0.3, 0.5, 0.05, 0.5, 0.34, 0.24, { tex: 'quilt', tint: 0xa87a5c, solid: false, cell: 99 });
      sign(m, -s * 1.1, 0.9, -1.8, 0.8, 1.1, 0, { tex: 'register', tint: 0xd8d8c0, uv: 1 });
      m.bar([-s * 1.1, 0, -1.8], [-s * 1.1, 2, -1.8], 0.05, iron, 5);
    } else {
      turned(m, 0, 0, 0, [[0, 0.42], [0.16, 0.36], [0.2, 0.22], [1.1, 0.2], [1.16, 0.3], [1.3, 0.3], [1.42, 0.1]], 10, { ...iron, tint: 0x9cb4a4 });
      tube(m, spline([[0, 1, 0.1], [0, 1.06, 0.5], [0, 0.8, 0.62]], 6), 0.07, iron, { n: 6 });
      tube(m, spline([[0, 1.36, -0.05], [0.1, 1.6, -0.5], [0.16, 1.1, -1]], 8), 0.035, deco(iron), { n: 5 });
      turned(m, 0, 0, 0.66, [[0, 0.24], [0.36, 0.3]], 9, { ...oak, tint: 0xc0b496 }, { caps: 'bottom' });
      ledge(m, s * 0.8, 0, -0.3, 1, 0.5, 0.8, { ...floor, cell: 99 }, { lip: false });
      lamp(m, r, s * 0.8, 0.5, -0.3, { kind: 'post', h: 0.5, size: 0.7, reach: 6, color: hue.lamp });
    }
  });
}
