/** What the Treaders left in their streets when the water came: a tram, lanterns on wires, benches, and the iron that carries the shaft. */
import { beam, deco, HUE, iron, k, oak, shade, stone, tilted, tube, turned, type Coat, type Kit, type Mason, type P } from './bed';

/** A tramcar standing on its rails, along x, `lit` if somebody is still waiting for it to go. */
export function tramcar(m: Mason, r: Kit, x: number, y: number, z: number, o: { yaw?: number; long?: number; roll?: number; lit?: boolean } = {}) {
  const L = o.long ?? 9,
    w = 2.3,
    red: Coat = { ...oak, tint: 0xb0705c, solid: 'wood', cell: 99 },
    cream: Coat = { ...oak, tint: 0xe2dcc0, solid: 'wood', cell: 99 };
  tilted(m, x, y, z, o.yaw ?? 0, 0, o.roll ?? 0, () => {
    m.box(0, 0.45, 0, L * 0.86, 0.3, w - 0.3, { ...iron, cell: 99 });
    for (const s of [-1, 1]) for (const e of [-0.66, 0.66]) m.at(s * L * 0.26, 0.42, e, 0, () => tilted(m, 0, 0, 0, 0, Math.PI / 2, 0, () => turned(m, 0, -0.08, 0, [[0, 0.42], [0.16, 0.42]], 10, deco({ ...iron, cell: 99 }))));
    m.box(0, 0.75, 0, L, 1, w, red, 'b');
    m.box(0, 1.62, 0, L + 0.06, 0.12, w + 0.06, deco(cream));
    m.box(0, 2.78, 0, L, 0.34, w, cream, '');
    m.box(0, 3.12, 0, L * 0.96, 0.24, w * 0.86, cream, 'b', { ...iron, cell: 99 });
    m.box(0, 3.36, 0, L * 0.7, 0.24, w * 0.4, cream, 'b', { ...iron, cell: 99 });
    const n = Math.round(L / 1.5);
    for (let i = 0; i <= n; i++) for (const s of [-1, 1]) m.box((i / n - 0.5) * (L - 0.16), 1.74, (s * (w - 0.12)) / 2, 0.14, 1.06, 0.12, cream, 'tb');
    // Its windows are shut: there is nothing in there for a hero or a camera but the backs of the panes.
    m.clip(0, 1.74, 0, L - 0.16, 1.04, w - 0.16, 'glass');
    for (const s of [-1, 1]) for (const e of [-0.36, 0.36]) m.box(s * (L / 2 - 0.01), 1.74, e, 0.1, 1.06, 0.1, deco(cream), 'tb');
    for (const s of [-1, 1]) {
      const tint = o.lit ? k.hue.lamp : 0x3c6a64;
      m.quad([(-L / 2) * s, 1.74, (s * w) / 2 - s * 0.08], [(L / 2) * s, 1.74, (s * w) / 2 - s * 0.08], [(L / 2) * s, 2.78, (s * w) / 2 - s * 0.08], [(-L / 2) * s, 2.78, (s * w) / 2 - s * 0.08], { tint, glow: o.lit ? 0.62 : 0.12, solid: false });
      m.quad([(s * L) / 2 - s * 0.04, 1.74, (s * w) / 2], [(s * L) / 2 - s * 0.04, 1.74, (-s * w) / 2], [(s * L) / 2 - s * 0.04, 2.78, (-s * w) / 2], [(s * L) / 2 - s * 0.04, 2.78, (s * w) / 2], { tint, glow: o.lit ? 0.62 : 0.12, solid: false });
      m.box(s * (L / 2 + 0.2), 0.5, 0, 0.4, 0.2, w * 0.7, deco({ ...iron, cell: 99 }));
      if (o.lit) m.lamp(s * L * 0.25, 2.2, w, k.hue.lamp, 9, 1.4);
    }
    if (o.lit) r.halo(0, 2.2, w * 0.6, k.hue.lamp, 4, 0.3);
    // Its arm up to a wire that isn't there.
    m.bar([0.6, 3.6, 0], [-1.6, 5.2, 0], 0.05, deco(iron), 4);
  });
}
/** A wire from a to b with lanterns on it, sagging. Every other one still burns. */
export function festoon(m: Mason, r: Kit, a: P, b: P, n: number, o: { sag?: number; lamps?: number } = {}) {
  const at = (u: number): P => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - Math.sin(u * Math.PI) * (o.sag ?? 1.2), a[2] + (b[2] - a[2]) * u],
    cord = deco({ ...iron, tint: 0x4a5a56, cell: 99 }),
    q = 8;
  for (let i = 0; i < q; i++) m.bar(at(i / q), at((i + 1) / q), 0.035, cord, 3);
  for (let i = 0; i < n; i++) {
    const [x, y, z] = at((i + 0.5) / n),
      lit = (i * 7 + Math.round(a[2])) % 3 !== 0;
    m.bar([x, y + 0.04, z], [x, y - 0.15, z], 0.052, cord, 4);
    turned(m, x, y - 0.62, z, [[0, 0.1], [0.08, 0.2], [0.38, 0.22], [0.5, 0.06]], 6, { tint: lit ? k.hue.lamp : 0x3a504a, glow: lit ? 1 : 0.06, solid: false });
    if (!lit) continue;
    r.halo(x, y - 0.4, z, k.hue.lamp, 1.5, 0.4, 0.05);
    if (i % Math.max(1, Math.round(n / (o.lamps ?? 1))) === 1) m.lamp(x, y - 1.1, z, k.hue.lamp, 11, 1.4);
  }
}
/** Legs, a crosspiece and a ring that a shaft as thick as a doorway lies in. Its line goes along z at height `h`. */
export function cradle(m: Mason, x: number, z: number, h: number, ring: number) {
  const c: Coat = { ...iron, tint: 0xa3bab0, glow: 0.12, solid: 'metal', cell: 3 },
    dark: Coat = { ...c, tint: shade(k.hue.iron, 0.8) };
  m.box(x, 0, z, 7.4, 1.1, 3.6, { ...stone, cell: 3 }, 'b');
  m.box(x, 1.1, z, 6.2, 0.5, 2.8, dark, 'b');
  for (const s of [-1, 1]) {
    for (const e of [-0.9, 0.9]) beam(m, [x + s * 2.6, 1.5, z + e], [x + s * ring * 0.72, h - ring * 0.6, z + e * 0.8], 0.6, 0.8, c);
    beam(m, [x + s * 2.15, 2.7, z - 0.9], [x + s * 2.15, 2.7, z + 0.9], 0.3, 0.4, dark);
  }
  beam(m, [x - 2.3, 3.9, z], [x + 2.3, 3.9, z], 0.4, 1.4, dark);
  // The ring it lies in, bolted in two halves.
  m.at(x, h, z, 0, () =>
    tilted(m, 0, 0, 0, 0, Math.PI / 2, 0, () => {
      turned(m, 0, -0.9, 0, [[0, ring * 1.02], [0, ring * 1.3], [1.8, ring * 1.3], [1.8, ring * 1.02]], 14, c, { caps: false });
    }),
  );
  for (const s of [-1, 1]) m.box(x + s * ring * 1.42, h - 0.3, z, 0.7, 0.6, 1.5, dark);
}
/** Somewhere to sit and look at the water: planks on two iron ends. */
export function bench(m: Mason, x: number, y: number, z: number, yaw: number, w = 2.4) {
  m.at(x, y, z, yaw, () => {
    m.box(0, 0.44, 0, w, 0.08, 0.52, { ...oak, tint: 0xd0c4a4, cell: 99 });
    m.box(0, 0.54, -0.28, w, 0.56, 0.07, { ...oak, tint: 0xd0c4a4, cell: 99 }, 'b');
    for (const e of [-1, 1]) m.box(e * w * 0.42, 0, 0, 0.1, 0.44, 0.5, { ...iron, cell: 99 }, 'bt');
  });
}
/** A pillar with a slot in it, and a clock over it that stopped. */
export function pillarBox(m: Mason, x: number, y: number, z: number) {
  turned(m, x, y, z, [[0, 0.44], [0.2, 0.44], [0.24, 0.36], [1.5, 0.36], [1.54, 0.46], [1.66, 0.42], [1.86, 0.1]], 12, { ...iron, tint: 0xb05a48, solid: 'metal', cell: 99 });
}
/** A diver's line from place to place, with corks on it, so that you can find your way back with the lamps out. */
export function guide(m: Mason, pts: P[]) {
  const cord = deco({ tint: 0xc8b48a, solid: false }),
    cork = deco({ tint: 0xb0603c, solid: false });
  pts.forEach((b, i) => {
    turned(m, b[0], b[1] - 0.9, b[2], [[0, 0.09], [0.96, 0.05]], 6, deco({ ...iron, cell: 99 }));
    if (!i) return;
    const a = pts[i - 1],
      far = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
      n = Math.max(3, Math.round(far / 1.6)),
      at = (u: number): P => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u + Math.sin(u * Math.PI) * far * 0.07, a[2] + (b[2] - a[2]) * u];
    for (let q = 0; q < n; q++) {
      m.bar(at(q / n), at((q + 1) / n), 0.03, cord, 3);
      if (q) turned(m, at(q / n)[0], at(q / n)[1] - 0.09, at(q / n)[2], [[0, 0.05], [0.09, 0.12], [0.18, 0.05]], 6, cork);
    }
  });
}
/** A diver's hat on a peg: copper, three round windows, and nobody. */
export function helmet(m: Mason, x: number, y: number, z: number, s: number, yaw: number, lit = false) {
  const copper: Coat = deco({ ...iron, tint: 0xc88a5c, cell: 99 });
  m.at(x, y, z, yaw, () => {
    turned(m, 0, 0, 0, [[0, s * 0.62], [s * 0.12, s * 0.62], [s * 0.2, s * 0.42], [s * 0.5, s * 0.5], [s * 0.85, s * 0.42], [s * 1.05, s * 0.16]], 12, copper);
    for (const a of [-1.15, 0, 1.15]) m.at(0, s * 0.56, 0, a, () => tilted(m, 0, 0, s * 0.4, 0, Math.PI / 2, 0, () => {
      turned(m, 0, 0, 0, [[0, s * 0.24], [s * 0.14, s * 0.22]], 10, copper);
      turned(m, 0, s * 0.141, 0, [[0, s * 0.17], [0.005, s * 0.17]], 10, deco({ tint: lit ? k.hue.lamp : 0x2c4a48, glow: lit ? 0.9 : 0.12 }));
    }));
  });
}
/** A round window with a foot in it, coming down on small waves. It faces +z; its middle is at y. */
export function rose(m: Mason, r: Kit, x: number, y: number, z: number, size: number) {
  const lead = deco({ ...iron, tint: 0x5a665e, cell: 99 }),
    n = 16,
    at = (i: number, q: number, out = 0): P => [x + Math.cos((i / n) * Math.PI * 2) * q, y + Math.sin((i / n) * Math.PI * 2) * q, z + out],
    pane = (pts: [P, P, P, P], tint: number, glow = 0.8) => m.quad(...pts, { tint, glow, solid: false });
  for (let i = 0; i < n; i++) {
    const low = i >= n / 2;
    pane([at(i, size * 0.72), at(i, size), at(i + 1, size), at(i + 1, size * 0.72)], i % 2 ? 0xc8884c : 0x7a5a86, 0.7);
    pane([at(i, 0), at(i, size * 0.72), at(i + 1, size * 0.72), at(i + 1, 0)], low ? (i % 2 ? 0x2f7a78 : 0x3c948a) : i % 2 ? 0x8fc0a4 : 0xa8d0b0, low ? 0.6 : 0.75);
    m.bar(at(i, size * 0.72, 0.04), at(i, size * 1.02, 0.04), 0.05, lead, 4);
    for (const q of [0.72, 1.02]) m.bar(at(i, size * q, 0.05), at(i + 1, size * q, 0.05), q > 1 ? 0.16 : 0.07, lead, 5);
  }
  // The foot: a shin from the top, a heel, and five toes.
  const skin = 0xf0c890,
    u = size * 0.72;
  pane([[x - u * 0.34, y - u * 0.02, z + 0.06], [x + u * 0.02, y - u * 0.02, z + 0.06], [x + u * 0.06, y + u * 0.92, z + 0.06], [x - u * 0.32, y + u * 0.9, z + 0.06]], skin, 0.9);
  pane([[x - u * 0.4, y - u * 0.26, z + 0.07], [x + u * 0.62, y - u * 0.26, z + 0.07], [x + u * 0.5, y - u * 0.08, z + 0.07], [x - u * 0.36, y + u * 0.08, z + 0.07]], skin, 0.9);
  for (let i = 0; i < 5; i++) tilted(m, x + u * (0.36 + i * 0.075), y - u * 0.2 + (4 - i) * u * 0.012, z + 0.09, 0, Math.PI / 2, 0, () => turned(m, 0, 0, 0, [[0, u * (0.045 + i * 0.008)], [0.02, u * (0.045 + i * 0.008)]], 8, { tint: 0xffdca8, glow: 0.95, solid: false }));
  m.lamp(x, y, z + 2.4, 0xd8c08c, size * 5, 1.6);
  r.halo(x, y, z + 0.6, 0xc8d0a0, size * 2.6, 0.22);
}
/** A cotton reel as tall as a stool or a hut, wound with whatever was left. */
export function reel(m: Mason, x: number, y: number, z: number, s: number, tint: number) {
  turned(m, x, y, z, [[0, s * 0.5], [s * 0.14, s * 0.5], [s * 0.2, s * 0.3]], 14, { ...oak, tint: 0xd8c49c, cell: 99 });
  turned(m, x, y + s * 0.2, z, [[0, s * 0.36], [s * 0.12, s * 0.42], [s * 0.5, s * 0.42], [s * 0.62, s * 0.36]], 14, { tex: 'twist', tint, solid: 'cloth', cell: s });
  turned(m, x, y + s * 0.82, z, [[0, s * 0.3], [s * 0.06, s * 0.5], [s * 0.2, s * 0.5]], 14, { ...oak, tint: 0xd8c49c, cell: 99 });
}
/**
 * The print of a shoe, `L` long, for a floor or a wall: a heel and a sole, flat. It lies at (x,y,z) with its toe towards `yaw`; `up` stands it against
 * a wall that faces `yaw`, toe up. `side` 1 is a left one, -1 a right one.
 */
export function sole(m: Mason, x: number, y: number, z: number, yaw: number, L: number, side: 1 | -1, coat: Coat, up = false) {
  const c = deco(coat),
    n = 12,
    // Heel, then the sole: how far along, how far over, and half how wide and long.
    parts: [number, number, number, number][] = [[-0.36, 0.02, 0.115, 0.14], [0.14, -0.03, 0.17, 0.33]],
    build = () => {
      for (const [t, over, w, l] of parts) {
        const at = (i: number): P => {
          const a = (i / n) * Math.PI * 2,
            v = Math.sin(a);
          // Narrower towards the heel, and leaning in at the toe.
          return [side * L * (over + Math.cos(a) * w * (t > 0 ? 1 + v * 0.24 : 1) - (t > 0 ? v * 0.05 : 0)), 0, -L * (t + v * l)];
        };
        const mid: P = [side * L * over, 0, -L * t];
        for (let i = 0; i < n; i++) side > 0 ? m.tri(mid, at(i), at(i + 1), c) : m.tri(mid, at(i + 1), at(i), c);
      }
    };
  if (up) tilted(m, x, y, z, yaw, Math.PI / 2, 0, build);
  else tilted(m, x, y, z, yaw + Math.PI, 0, 0, build);
}
/** Pink wool, as thick as a leg. It has come off a slipper, and goes from the First Sump to whoever is at the end of it. */
export const wool = (m: Mason, pts: P[], thick = 0.15) => tube(m, pts, thick, deco({ tex: 'twist', tint: HUE.wool, glow: 0.55, cell: 99 }), { n: 5 });
