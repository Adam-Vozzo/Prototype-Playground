/**
 * The Reed: an iron comb as big as a cathedral's front, standing on two sword arms, with the glare coming through between its teeth.
 * Iron, light, and one bright thread; nothing else. What bears a floor here: baulks (cast rails), sword arms, the batten.
 *
 *   blade       4-63 m tall                 steel dent, sliding shutter or spare on its rack
 *   treads      between two straps          sun through the working comb on grey oak
 *   tooth       3-60 m tall                 one flat iron tooth, worn bright where the threads went
 *   teeth       any line                    a row of them, `gap` apart, with `miss` for the ones that are gone; a wall you see through
 *   baulk       any line, 0.6-3 m thick     cast rail the teeth stand in, bolted; to walk along
 *   arm         any two points, 1-5 m       a sword arm: oak between two iron plates, pinned
 *   batten      any line, 1-4 m wide        waxed beech with a rounded front: the road through this place
 *   shed        any line, 3-40 m wide       two sheets of warp opening like jaws; the lower one is a floor
 *   thread      any two points              the bright one: climb it, swing on it, walk along the thick ones
 *   guide       0.6-5 m                     china ring in an iron stand that a thread runs through
 *   fell        any line                    where cloth begins: a floor of it, the last rows still loose at its edge
 *   bolt        0.5-3 m wide                a bolt's head to stand on, on a wall or a floor
 *   glare       1-30 m wide                 low sun full in a gap, and its long bars of light on the floor
 *   hook        2-8 m                       the reed-hook somebody left hanging
 *   nook        2-5 m                       a cluster to scatter: 'oiler', 'ends', 'gauge'
 *
 * Coats: `floor` (cast), `iron`, `wood` (batten), `warp`, `net`, `cloth`, `bright`; `bears` for bearers.ts. Textures: reedSteel cradleOak reediron reedcast
 * brightthread warpfloor warpnet fell batten. See them: tools/underloom/kit-sheet.mjs reed pieces
 */
import { beam, chance, deco, decal, dist, ring, sag, shade, spline, tau, tilted, tube, turned, type Coat, type Kit, type Mason, type P } from './line';
import type { Bearer } from './bearers';
import { lamp } from './common';
export { deco, shade } from './line';

export const hue = { iron: 0xdcdedf, cast: 0xdadce0, wood: 0xf0e0c8, warp: 0xf0e8d8, thread: 0xffd890, china: 0xf6f4ec, glare: 0xfff2d8 };
export const iron: Coat = { tex: 'reediron', tint: hue.iron, solid: 'metal', foot: 0 };
export const cast: Coat = { tex: 'reedcast', tint: hue.cast, solid: 'metal', foot: 0 };
export const floor: Coat = cast;
export const wood: Coat = { tex: 'batten', tint: hue.wood, solid: 'wood', foot: 0 };
export const warp: Coat = { tex: 'warpfloor', tint: hue.warp, solid: 'cloth', foot: 0 };
/** Threads let light through, so the side in shadow is never black. */
export const net: Coat = { tex: 'warpnet', tint: hue.warp, solid: false, glow: 0.42, double: true, cell: 6 };
export const cloth: Coat = { tex: 'fell', tint: hue.warp, solid: 'cloth', foot: 0 };
export const bright: Coat = { tex: 'brightthread', tint: hue.thread, solid: false, glow: 0.3 };
export const bears: Bearer = { wood, iron: cast, rope: { tex: 'twist', tint: 0xd8d0c0, solid: false } };

/** A drawn blade, seen end on at the gates, broadside along the row.
 * Each half of the section has a cutting edge, a ground bevel, a dark
 * hollow and the flat that takes the oil. The edge bows with the pull.
 * The narrow pale belts are at the working heights of the warp. */
export function blade(m: Mason, x: number, y: number, z: number, h: number,
  kind: 'dent' | 'shutter' | 'spare' | 'batten', index: number) {
  const shutter = kind === 'shutter', spare = kind === 'spare';
  const w = shutter ? 0.31 : kind === 'batten' ? 0.29 : 0.174, d = shutter ? 0.15 : spare ? 0.31 : 0.7;
  const age = Math.sin(1.89 * index), coat: Coat = { tex: 'reedSteel', solid: shutter ? false : 'metal', cell: 99 };
  // Only the arris is ground back on a sliding blade. Keep its moving
  // contact flat, so a climber cannot snag on one of the bevels.
  if (shutter) m.clip(x, y, z, 2 * w, h, 2 * d, 'metal');
  const half = [[-0.4, 1], [0.05, 1], [1, 0.84], [1, 0.66], [0.81, 0.47], [0.96, -0.72]];
  const section = half.concat(half.map(([a, b]) => [-a, -b]));
  const levels = [0, 0.48, h];
  if (!spare) {
    for (let i = 0; 2 + i * 5.6 < h; i++) {
      const groove = 2 + i * 5.6 + 0.19 * Math.sin(index * 0.34 + i);
      for (const t of [groove - 0.44, groove, groove + 0.42]) if (t < h) levels.push(t);
    }
  } else levels.push(h * 0.46);
  levels.sort((a, b) => a - b);
  const point = (i: number, t: number): P => {
    const [a, b] = section[i % section.length];
    const bend = Math.sin(Math.PI * t / h);
    return [x + a * w + (shutter ? 0 : (0.065 + 0.023 * age) * bend), y + t,
      z + b * d + (shutter ? 0 : spare ? 0.23 * bend : 0.32 * Math.sin(t * Math.PI * 2 / h))];
  };
  const blue = [0xfffbeb, 0x597d9f, 0xb2cbdc, 0x344359, 0x1f293d, 0x48647d];
  const worn = [0xfffffa, 0xdce9f4, 0xf5fbff, 0x8295ac, 0x586a81, 0x9dbdd8];
  for (let j = 1; j < levels.length; j++) {
    const a = levels[j - 1], b = levels[j];
    for (let i = 0; i < section.length; i++) {
      const k = i % half.length;
      const tint = (n: number) => {
        if (!k) return blue[0];
        if (!n || (!spare && n === 1)) return k === 2 ? 0xb39078 : 0x754339;
        const bright = !spare && n < levels.length - 1 && n % 3 === 0;
        return shade((bright ? worn : blue)[k], 0.95 + 0.12 * age + 0.11 * Math.cos(levels[n] * 0.41));
      };
      const l = dist(point(i, a), point(i + 1, a)) / 2.4;
      const v = a / 2.4 + age, u = b / 2.4 + age;
      m.quad(point(i, a), point(i + 1, a), point(i + 1, b), point(i, b),
        { ...coat, glow: k ? 0.44 : 1 }, [[0, v], [l, v], [l, u], [0, u]],
        { tint: [tint(j - 1), tint(j - 1), tint(j), tint(j)] });
    }
  }
  // The hollow makes the tip concave. Fan from the middle of the cut.
  if (spare || shutter) {
    for (let i = 0; i < section.length; i++)
      m.tri([x, y + h, z], point(i, h), point(i + 1, h), coat);
  }
}

export const bone: Coat = { tex: 'twist', uv: 0.46, tint: 0xf5f3ea, glow: 0.83, solid: false };

/** Oak packing on a cast shoe. Cut each plank along the rays coming
 * through the comb. Both sides of a shadow use the same grain and wear.
 * s is the position where a ray crosses the row of teeth. */
export function treads(m: Mason, a: number, b: number, y: number, lo: number, hi: number,
  gap: number, rack = false) {
  const count = Math.round((b - a) / 0.43), width = (b - a) / count;
  const pitch = rack ? 1.09 : 2.1, slope = rack ? 0.37 : 0.64, source = rack ? 14.3 : -9;
  const coat = deco({ tex: 'cradleOak', tint: 0x4b4144, cell: 99 });
  const sat = (n: number) => Math.max(0, Math.min(n, 1));
  const mid = (lo + hi) / 2;
  for (let i = 0; i < count; i++) {
    const l = a + i * width + 0.008, r = l + width - 0.016;
    const fresh = (i + Math.floor(y)) % 13 === 4;
    const age = fresh ? 1.075 : 0.92 + 0.105 * Math.sin(i * 13.6 + y);
    const u = (i * 5 % 8) * 18 + 1.5, v = Math.sin(14.3 * i);
    const end = hi - 0.014 * (1 + v), start = lo + 0.018 * (1 - v);
    m.box((l + r) / 2, y - 0.15, (end + start) / 2, r - l, 0.15, end - start, coat, 'bt');
    const cuts = [l + slope * (start - source), r + slope * (start - source),
      l + slope * (end - source), r + slope * (end - source)];
    const from = cuts[0], to = cuts[3];
    for (let j = Math.ceil((from - gap) / pitch - 0.5); j <= (to - gap) / pitch + 0.5; j++) {
      for (const ds of [-0.5, -0.22, -0.16, 0.16, 0.22]) {
        const s = gap + (j + ds) * pitch;
        if (s > from && s < to) cuts.push(s);
      }
    }
    cuts.sort((p, q) => p - q);
    const corner = (s: number, right: boolean): P => {
      const x = right ? Math.min(r, s - slope * (start - source)) : Math.max(l, s - slope * (end - source));
      return [x, y, source + (s - x) / slope];
    };
    const stain = ([x, , z]: P) => {
      const s = (x + slope * (z - source) - gap) / pitch;
      const slit = Math.round(s);
      const ray = sat((0.22 - Math.abs(s - slit)) / 0.06);
      const path = rack ? Math.min(Math.abs(x - 0.3), Math.abs(z - 0.4)) :
        Math.min(Math.abs(z - mid), Math.abs(x - gap));
      const wear = sat(1 - path / 1.69);
      const oil = 0.58 + 0.42 * sat(Math.min(z - start, end - z) / 0.81);
      const fall = rack ? (slit <= 0 && slit >= -7 ? sat((z + 0.2) / 11) : 0) :
        sat(1.2 - Math.abs(z - source) / 12) * (slit ? 0.72 + 0.12 * Math.cos(2.5 * slit + y) : 1);
      const sun = ray * fall;
      const colour = (base: number, bright: number) => Math.min(255,
        Math.round((base + wear * 37 + bright * sun) * oil * age));
      return (colour(fresh ? 133 : 122, 146) << 16) | (colour(125, 100) << 8) | colour(137, 47);
    };
    for (let j = 1; j < cuts.length; j++) {
      const p = cuts[j - 1], q = cuts[j];
      if (q - p < 0.00001) continue;
      const points: [P, P, P, P] = [corner(q, false), corner(q, true), corner(p, true), corner(p, false)];
      m.quad(...points, { ...coat, glow: 0.43 },
        points.map(([x, , z]) => [(u + 15 * (x - l) / (r - l)) / 144, z / 3.8 + v]),
        { tint: points.map(stain) });
    }
  }
}

/** Grey oak on the back of a bearer. Each loose-laid piece has a dark
 * end under the binding and a band worn pale where people pass. */
export function packing(m: Mason, a: number, b: number, top: number, z: number, width: number, quiet = false) {
  const n = Math.round((b - a) / 0.425), pitch = (b - a) / n;
  const board = deco({ tex: 'cradleOak', tint: 0x564954, cell: 99 });
  for (let i = 0; i < n; i++) {
    const l = a + pitch * i + 0.008, r = l + pitch - 0.016;
    const u = ((i * 3) % 8 * 18 + 1.5) / 144, v = Math.cos(i * 4.71 + top);
    const tone = 0.93 + Math.sin(i * 3.97 + z) * 0.085;
    const colours = quiet ? [0x594759, 0x897185, 0xc6a99e] : [0x514556, 0x9c9297, 0xdac5af];
    const stops = [-0.5, -0.41, -0.12, 0.12, 0.41, 0.5];
    m.box((l + r) / 2, top - 0.14, z, r - l, 0.14, width, board, 'tb');
    for (let j = 1; j < stops.length; j++) {
      const p = z + stops[j - 1] * width, q = z + stops[j] * width;
      const start = shade(colours[Math.min(j - 1, 6 - j)], tone), end = shade(colours[Math.min(j, 5 - j)], tone);
      m.quad([l, top, q], [r, top, q], [r, top, p], [l, top, p], { ...board, glow: quiet ? 0.38 : 0.34 },
        [[u, v + q / 3.8], [u + 15 / 144, v + q / 3.8], [u + 15 / 144, v + p / 3.8], [u, v + p / 3.8]],
        { tint: [end, end, start, start] });
    }
  }
}

/** The first pressed twill. A paired guard of dark and cream picks
 * keeps the coloured edge from unravelling. Along the middle the nap
 * catches the light across the whole width at once. */
export function web(m: Mason, x: number, y: number, z: number, w: number, d: number, ink: number, edge: number) {
  const textile: Coat = { tex: 'rowTwill', tint: ink, cell: 3, solid: false, glow: 0.43 };
  m.clip(x, y - 0.35, z, w, 0.35, d, 'cloth');
  m.box(x, y - 0.35, z, w, 0.35, d, { ...textile, tint: shade(ink, 0.62) }, 't');
  const a = z - d / 2, b = z + d / 2;
  const half = w / 2, rim = Math.min(0.82, half * 0.32);
  const stops = [0, 0.07, 0.22, 0.285, 0.7, 0.79, 0.93, 1];
  const colours = [0x382641, 0xcf9869, 0xffead0, edge, 0xffddbe, 0x44314d, edge];
  for (const s of [-1, 1]) {
    const side = x + half * s;
    for (let j = 0; j < colours.length; j++) {
      const l = side - s * rim * stops[j], r = side - s * rim * stops[j + 1];
      const p = Math.min(l, r), q = Math.max(l, r);
      m.quad([p, y, b], [q, y, b], [q, y, a], [p, y, a], { ...textile, tint: colours[j] });
    }
    // Round the ply back under the cloth.
    for (let j = 0; j < 6; j++) {
      const at = (t: number, v: number): P => [side + s * Math.sin(t * Math.PI / 6) * 0.13, y - 0.17 * (1 - Math.cos(t * Math.PI / 6)), v];
      m.quad(at(j, a), at(j, b), at(j + 1, b), at(j + 1, a), { ...textile, double: true, tint: j % 3 ? edge : 0x573149 });
    }
    const count = Math.round(d / (rim * 0.85));
    for (let j = 0; j < count; j++) {
      const at = a + (j + 0.5) * d / count, u = side - s * rim * 0.495;
      const q = rim * 0.14, h = d / count * 0.32;
      m.quad([u - q, y + 0.012, at], [u, y + 0.012, at + h], [u + q, y + 0.012, at], [u, y + 0.012, at - h],
        { ...textile, tint: j % 4 ? 0xffddbb : 0x563556, glow: 0.65 });
    }
  }
  const n = Math.ceil(d / 1.45);
  for (let i = 0; i < n; i++) {
    const l = x - half + rim, r = x + half - rim;
    const p = a + d * i / n, q = a + d * (i + 1) / n;
    const tint = (j: number) => shade(ink, 0.98 + Math.sin(j * 2.1) * 0.036);
    m.quad([l, y, q], [r, y, q], [r, y, p], [l, y, p], textile, undefined,
      { tint: [tint(i + 1), tint(i + 1), tint(i), tint(i)] });
  }
}

/** Foot middle at (x,y,z), its flat sides facing along z. Rounded edges, so that it catches one line of light. */
export function tooth(m: Mason, x: number, y: number, z: number, h: number, o: { yaw?: number; w?: number; d?: number; bend?: number; broken?: boolean; tint?: number } = {}) {
  const w = o.w ?? 0.3,
    d = o.d ?? 1.2,
    n = Math.max(1, Math.round(h / 7)),
    c: Coat = { ...iron, tint: o.tint ?? hue.iron, cell: 7 },
    out = (t: number) => (o.bend ?? 0) * Math.sin(t * Math.PI);
  m.at(x, y, z, o.yaw ?? 0, () => {
    for (let i = 0; i < n; i++) {
      const [t0, t1] = [i / n, (i + 1) / n],
        [y0, y1] = [h * t0, h * t1],
        [x0, x1] = [out(t0), out(t1)],
        ledge: [number, number][] = [[-w / 2, d / 2 - w / 2], [0, d / 2], [w / 2, d / 2 - w / 2], [w / 2, -d / 2 + w / 2], [0, -d / 2], [-w / 2, -d / 2 + w / 2]];
      let u = 0;
      for (let k = 0; k < 6; k++) {
        const [a, b] = [ledge[k], ledge[(k + 1) % 6]],
          l = Math.hypot(b[0] - a[0], b[1] - a[1]) / 2;
        m.quad([a[0] + x0, y0, a[1]], [b[0] + x0, y0, b[1]], [b[0] + x1, y1, b[1]], [a[0] + x1, y1, a[1]], c, [[u, y0 / 2], [u + l, y0 / 2], [u + l, y1 / 2], [u, y1 / 2]]);
        u += l;
      }
    }
    if (o.broken) m.poly([[-w / 2, h, d / 2], [w / 2, h, d / 2], [w / 2, h, -d / 2], [-w / 2, h, -d / 2]], { ...c, tint: shade(hue.iron, 1.4) });
  });
}
/** Along a -> b on the ground. Between two teeth there is `gap` of air: 0.5 nothing gets through, 1.2 the hero does. */
export function teeth(m: Mason, a: P, b: P, h: number, o: { gap?: number; w?: number; d?: number; miss?: number[]; broken?: number; rails?: boolean; bend?: number } = {}) {
  const long = dist(a, b),
    w = o.w ?? 0.3,
    n = Math.max(1, Math.round(long / ((o.gap ?? 0.5) + w))),
    r = chance(m, ...a, 239),
    d = o.d ?? 1.2;
  m.at(a[0], a[1], a[2], Math.atan2(-(b[2] - a[2]), b[0] - a[0]), () => {
    for (let i = 0; i <= n; i++) {
      if (o.miss?.includes(i)) continue;
      const short = r() < (o.broken ?? 0.05);
      tooth(m, (long * i) / n, 0, 0, short ? h * (0.1 + r() * 0.4) : h, { w, d, broken: short, bend: r() < 0.08 ? (r() - 0.5) * 0.4 : o.bend, tint: shade(hue.iron, 0.86 + r() * 0.24) });
    }
    if (o.rails ?? true) {
      m.box(long / 2, h, 0, long + w * 2, d * 0.8, d * 1.5, { ...cast, cell: 4 });
      m.box(long / 2, -d * 0.3, 0, long + w * 2, d * 0.34, d * 1.5, { ...cast, cell: 4 });
    }
  });
}
/** Through a and b, the middle of its top. */
export function baulk(m: Mason, a: P, b: P, t = 1.2, o: { h?: number; bolts?: number; coat?: Coat } = {}) {
  const long = dist(a, b),
    h = o.h ?? t * 1.1;
  beam(m, [a[0], a[1] - h / 2, a[2]], [b[0], b[1] - h / 2, b[2]], t, h, { cell: 4, ...cast, ...o.coat });
  m.at(a[0], a[1], a[2], Math.atan2(-(b[2] - a[2]), b[0] - a[0]), () => tilted(m, 0, 0, 0, 0, 0, Math.atan2(b[1] - a[1], Math.hypot(b[0] - a[0], b[2] - a[2])), () => {
    for (const s of [-1, 1]) {
      m.box(long / 2, -0.12, s * (t / 2 + 0.06), long, 0.14, 0.12, deco({ ...cast, tint: shade(hue.cast, 1.3) }));
      m.box(long / 2, -h, s * (t / 2 + 0.06), long, 0.16, 0.12, deco(cast));
      const n = Math.max(1, Math.round(long / (o.bolts ?? 3)));
      for (let i = 0; i < n; i++) m.at((long * (i + 0.5)) / n, -h * 0.5, s * (t / 2), s > 0 ? 0 : Math.PI, () => tilted(m, 0, 0, 0, 0, Math.PI / 2, 0, () => turned(m, 0, 0, 0, [[0, t * 0.12], [t * 0.08, t * 0.12], [t * 0.12, t * 0.07]], 6, deco({ ...iron, uv: 1 }))));
    }
  }));
}
export function arm(m: Mason, a: P, b: P, t = 2.4, o: { pin?: number; yaw?: number } = {}) {
  beam(m, a, b, t * 0.5, t, { ...wood, cell: 4 });
  const flat = Math.hypot(b[0] - a[0], b[2] - a[2]),
    yaw = o.yaw ?? Math.atan2(b[0] - a[0], b[2] - a[2]),
    pitch = -Math.atan2(b[1] - a[1], flat),
    long = dist(a, b);
  tilted(m, a[0], a[1], a[2], yaw, pitch, 0, () => {
    for (const s of [-1, 1]) for (const [z0, z1] of [[0, 0.34], [0.8, 1]]) m.box(s * t * 0.3, -t * 0.56, (long * (z0 + z1)) / 2, t * 0.12, t * 1.12, long * (z1 - z0), { ...cast, cell: 4 });
    for (const z of [0.1, 0.28, 0.9]) for (const s of [-1, 1]) m.at(s * t * 0.36, 0, long * z, (s * Math.PI) / 2, () => tilted(m, 0, 0, 0, 0, Math.PI / 2, 0, () => turned(m, 0, 0, 0, [[0, t * 0.16], [t * 0.08, t * 0.16], [t * 0.12, t * 0.08]], 8, deco({ ...iron, uv: 1 }))));
    if (o.pin ?? 1) tube(m, [[-t * 0.9, 0, 0], [t * 0.9, 0, 0]], t * 0.34, { ...iron, solid: 'metal' }, { n: 12 });
  });
}
/** Through a and b, the middle of the walking surface; its rounded front is on the right as you walk. */
export function batten(m: Mason, a: P, b: P, w = 2, o: { h?: number; cap?: boolean } = {}) {
  const long = dist(a, b),
    h = o.h ?? w * 0.7,
    n = Math.max(1, Math.round(long / 6));
  m.at(a[0], a[1], a[2], Math.atan2(-(b[2] - a[2]), b[0] - a[0]), () => tilted(m, 0, 0, 0, 0, 0, Math.atan2(b[1] - a[1], Math.hypot(b[0] - a[0], b[2] - a[2])), () => {
    m.box(long / 2, -h, -w * 0.06, long, h - 0.14, w * 0.88, { ...wood, tint: 0x8e6c68, cell: 4 }, 's');
    m.clip(long / 2, -0.14, -w * 0.06, long, 0.14, w * 0.88, 'wood');
    packing(m, 0, long, 0, -w * 0.06, w * 0.88);
    // Quarter-round.
    const row = Array.from({ length: 5 }, (_, i): [number, number] => [-h * 0.5 + Math.cos((i / 4) * Math.PI) * h * 0.5, w * 0.38 + Math.sin((i / 4) * Math.PI) * w * 0.16]);
    for (let k = 0; k < n; k++) for (let i = 1; i < 5; i++) {
      const [x0, x1] = [(long * k) / n, (long * (k + 1)) / n];
      m.quad([x0, row[i][0], row[i][1]], [x1, row[i][0], row[i][1]], [x1, row[i - 1][0], row[i - 1][1]], [x0, row[i - 1][0], row[i - 1][1]], { ...wood, tint: shade(hue.wood, 1.1), cell: 6 }, [[x0 / 3, i * 0.12], [x1 / 3, i * 0.12], [x1 / 3, (i - 1) * 0.12], [x0 / 3, (i - 1) * 0.12]]);
    }
    if (o.cap ?? true) for (const x of [0.17, long - 0.17]) m.box(x, -h - 0.05, 0, 0.4, h + 0.1, w * 1.1, { ...cast, cell: 99 });
    for (let k = 1; k < n; k++) m.box((long * k) / n, 0, -w * 0.3, 0.3, 0.02, 0.3, deco({ ...iron }), 'b');
  }));
}
/** Between the lines a and b (where the warp runs from and to, middles), `w` wide. The upper sheet rises to `lift` halfway. */
export function shed(m: Mason, a: P, b: P, w: number, o: { lift?: number; floor?: boolean; bright?: number } = {}) {
  const lift = o.lift ?? w * 0.3,
    long = dist(a, b),
    r = chance(m, ...a, 241),
    n = Math.max(1, Math.round(long / 6)),
    y = (z: number, up: number) => (b[1] - a[1]) * (z / long) + up * (1 - Math.abs((z / long) * 2 - 1));
  m.at(a[0], a[1], a[2], Math.atan2(b[0] - a[0], b[2] - a[2]), () => {
    for (let i = 0; i < n * 2; i++) {
      const [z0, z1] = [(long * i) / (n * 2), (long * (i + 1)) / (n * 2)],
        uv = [[0, z0 / 2], [w / 2, z0 / 2], [w / 2, z1 / 2], [0, z1 / 2]] as [number, number][];
      m.quad([w / 2, y(z0, lift), z0], [-w / 2, y(z0, lift), z0], [-w / 2, y(z1, lift), z1], [w / 2, y(z1, lift), z1], { ...net }, uv);
      if (o.floor ?? true) m.quad([w / 2, y(z0, 0), z0], [-w / 2, y(z0, 0), z0], [-w / 2, y(z1, 0), z1], [w / 2, y(z1, 0), z1], { ...warp, double: true, cell: 4 }, uv);
      else m.quad([w / 2, y(z0, -lift), z0], [-w / 2, y(z0, -lift), z0], [-w / 2, y(z1, -lift), z1], [w / 2, y(z1, -lift), z1], { ...net }, uv);
    }
    for (let i = 0; i < (o.bright ?? 1); i++) {
      const x = (r() - 0.5) * w * 0.8;
      thread(m, [x, y(0, 0) + 0.05, 0], [x, y(long, 0) + 0.05, long], { r: 0.09, hold: false, sag: 0 });
    }
  });
}
export function thread(m: Mason, a: P, b: P, o: { r?: number; sag?: number; hold?: 'cable' | 'pole' | false; walk?: boolean; coat?: Coat } = {}) {
  const r = o.r ?? 0.07,
    steep = Math.abs(a[1] - b[1]) > Math.hypot(a[0] - b[0], a[2] - b[2]),
    hold = o.hold ?? (steep ? 'pole' : 'cable');
  tube(m, sag(a, b, o.sag ?? dist(a, b) * 0.02, 8), r, { ...(o.coat ?? bright), solid: o.walk ? 'cloth' : false }, { n: r > 0.2 ? 10 : 6, hold: hold || undefined });
}
export function guide(m: Mason, x: number, y: number, z: number, s: number, o: { yaw?: number; foot?: number } = {}) {
  m.at(x, y, z, o.yaw ?? 0, () => {
    const h = o.foot ?? s * 0.7;
    m.box(0, 0, 0, s * 0.7, s * 0.1, s * 0.5, { ...cast, cell: 99 }, 'b');
    m.box(0, 0, 0, s * 0.14, h, s * 0.12, { ...cast, cell: 3 }, 'b');
    tube(m, ring(0, h + s * 0.42, 0, s * 0.36, { up: true, n: 18 }), s * 0.09, { tint: hue.china, solid: 'stone', cell: 99 }, { n: 8, caps: false });
    tube(m, ring(0, h + s * 0.42, 0, s * 0.45, { up: true, n: 18 }), s * 0.03, deco(cast), { n: 4, caps: false });
  });
}
/** Cloth from the line a -> b (its loose edge, left to right seen from the warp's side) going back `deep`. */
export function fell(m: Mason, a: P, b: P, deep: number, o: { loose?: number; thick?: number } = {}) {
  const long = dist(a, b),
    t = o.thick ?? 0.4,
    n = o.loose ?? 5;
  m.at(a[0], a[1], a[2], Math.atan2(-(b[2] - a[2]), b[0] - a[0]), () => {
    m.box(long / 2, -t, -deep / 2, long, t, deep, { ...cloth, cell: 4 }, 's');
    m.quad([0, -t, -0.1], [long, -t, -0.1], [long, 0, 0], [0, 0, 0], { ...cloth, tint: shade(hue.warp, 0.9), cell: 4 });
    const c = chance(m, 0, 0, 0, 251),
      k = Math.max(6, Math.round(long / 1.4));
    // Rows that have not been beaten up yet, each further from the last and more astray.
    for (let i = 0; i < n; i++) {
      const z = 0.3 + i * i * 0.16 + i * 0.24;
      tube(m, Array.from({ length: k + 1 }, (_, j): P => [(long * j) / k, -0.06 + (j % 2 ? 0.05 : -0.05), z + (c() - 0.5) * 0.05 * (i + 1)]), 0.05, deco({ ...bright, tint: i ? hue.warp : hue.thread, glow: i ? 0 : 0.3 }), { n: 5, caps: false });
    }
  });
}
export function bolt(m: Mason, x: number, y: number, z: number, w: number, o: { yaw?: number; wall?: boolean; out?: number } = {}) {
  const out = o.out ?? w * 0.4;
  tilted(m, x, y, z, o.yaw ?? 0, o.wall ? Math.PI / 2 : 0, 0, () => {
    turned(m, 0, 0, 0, [[0, w * 0.62], [out * 0.2, w * 0.62], [out * 0.24, w * 0.5]], 16, { ...cast, cell: 99 });
    turned(m, 0, out * 0.2, 0, [[0, w * 0.48], [out * 0.7, w * 0.48], [out * 0.8, w * 0.4]], 6, { ...iron, uv: 1 }, { turn: o.wall ? 0 : tau / 12 });
  });
}
/** Middle of its foot at (x,y,z), the light coming out along +z; the bars it lays on the floor are `long` metres. */
export function glare(m: Mason, r: Kit | null, x: number, y: number, z: number, w: number, h: number, o: { yaw?: number; long?: number; bars?: number; power?: number; card?: boolean } = {}) {
  const long = o.long ?? h * 1.2,
    n = o.bars ?? Math.max(1, Math.round(w / 0.8));
  m.at(x, y, z, o.yaw ?? 0, () => {
    if (o.card ?? true) m.quad([-w / 2, 0, 0], [w / 2, 0, 0], [w / 2, h, 0], [-w / 2, h, 0], { tint: hue.glare, glow: 1, solid: false, cell: 99, double: true });
    for (let i = 0; i < n; i++) {
      const p = ((i + 0.5) / n - 0.5) * w,
        q = (w / n) * 0.27;
      m.quad([p * 1.12 - q * 0.7, 0.025, long], [p * 1.12 + q * 0.7, 0.025, long], [p + q, 0.025, 0.4], [p - q, 0.025, 0.4], { tex: 'suncoin', tint: hue.glare, glow: 0.75, solid: false, cell: 99 }, [[0.4, 0.4], [0.6, 0.4], [0.6, 0.6], [0.4, 0.6]]);
    }
    m.lamp(0, h * 0.45, 2, hue.glare, 8 + h, o.power ?? 2);
    r?.mark?.('shaft', 0, h * 0.8, 0.2);
    r?.halo?.(0, h * 0.5, 0.4, hue.glare, h * 1.1, 0.2, 0);
  });
}
/** Hangs from (x,y,z) by its handle. */
export function hook(m: Mason, x: number, y: number, z: number, s: number, o: { yaw?: number; swing?: number } = {}) {
  tilted(m, x, y, z, o.yaw ?? 0, 0, o.swing ?? 0.06, () => {
    tube(m, ring(0, -s * 0.06, 0, s * 0.06, { up: true, n: 10 }), s * 0.012, deco(iron), { n: 5, caps: false });
    turned(m, 0, -s * 0.44, 0, [[0, s * 0.03], [s * 0.06, s * 0.045], [s * 0.26, s * 0.036], [s * 0.32, s * 0.02]], 9, { ...wood, cell: 99 });
    m.box(0, -s * 0.94, 0, s * 0.05, s * 0.5, s * 0.012, { ...iron, cell: 99 });
    tube(m, spline([[0, -s * 0.92, 0], [s * 0.01, -s, 0], [s * 0.06, -s * 1.01, 0], [s * 0.075, -s * 0.94, 0]], 8), s * 0.014, { ...iron, solid: false }, { n: 5 });
    m.hold([0, -s * 0.94, 0], [0, -s * 0.1, 0], 'pole');
  });
}
export function nook(m: Mason, r: Kit | null, x: number, y: number, z: number, kind: 'oiler' | 'ends' | 'gauge', o: { yaw?: number; s?: number } = {}) {
  const s = o.s ?? 1.5,
    c = chance(m, x, y, z, 257);
  m.hand(x, y, z, o.yaw ?? c() * tau, () => {
    if (kind === 'oiler') {
      for (const [px, pz, q] of [[-s * 0.5, 0, 1], [-s * 0.1, -0.4, 0.7]]) {
        turned(m, px, 0, pz, [[0, 0.2 * q], [0.3 * q, 0.2 * q], [0.42 * q, 0.06 * q], [0.5 * q, 0.05 * q]], 9, { ...iron, uv: 1 });
        tube(m, spline([[px, 0.44 * q, pz], [px + 0.14 * q, 0.6 * q, pz + 0.1], [px + 0.36 * q, 0.66 * q, pz + 0.24]], 6), 0.02 * q, deco(iron), { n: 5 });
      }
      m.box(s * 0.5, 0, 0, 0.7, 0.4, 0.5, { ...wood, cell: 99 }, 'b');
      m.box(s * 0.5, 0.4, 0.04, 0.4, 0.05, 0.34, deco({ tex: 'cloth', tint: 0xe8e4dc }), 'b');
      decal(m, -s * 0.34, 0, -0.12, 1.3, 1, 0.4, { tex: 'stain', tint: 0x7a7670 }); // under the cans: beside them it looks like the shadow of one that floats
      lamp(m, r, s * 0.7, 0.4, -0.1, { kind: 'post', h: 0.55, size: 0.6, reach: 6, color: 0xfff0d0 });
    } else if (kind === 'ends') {
      // Ends of warp tied off in bundles, each on its peg.
      m.box(0, 0.9, -0.2, s * 2, 0.16, 0.16, { ...wood, cell: 99 });
      for (const k of [-1, 1]) m.box(k * s * 0.92, 0, -0.2, 0.14, 1.3, 0.14, { ...cast, cell: 99 }, 'b');
      for (let i = 0; i < 6; i++) {
        const px = ((i + 0.5) / 6 - 0.5) * s * 1.7,
          t: Coat = deco(i === 3 ? bright : { tex: 'warpfloor', uv: 0.5, tint: hue.warp });
        tube(m, spline([[px, 1.02, 0], [px, 0.8, 0.06], [px + (c() - 0.5) * 0.1, 0.3, 0.1], [px + (c() - 0.5) * 0.3, 0.03, 0.3 + c() * 0.4]], 8), (q) => 0.07 + 0.05 * Math.sin(q * 5), t, { n: 6 });
      }
    } else {
      m.box(0, 0, 0, 0.5, 1.1, 0.4, { ...cast, cell: 99 }, 'b');
      tilted(m, 0, 1.3, 0.1, 0, Math.PI / 2, 0, () => {
        turned(m, 0, 0, 0, [[0, 0.4], [0.1, 0.42], [0.14, 0.36]], 16, { ...iron, uv: 1 });
        turned(m, 0, 0.14, 0, [[0, 0.35], [0.01, 0.35]], 16, deco({ tint: hue.china }));
      });
      m.bar([0, 1.3, 0.27], [0.18, 1.5, 0.27], 0.02, deco({ tint: 0x3a3a40 }), 4);
      for (let i = 0; i < 9; i++) m.box(Math.sin((i / 8 - 0.5) * 4) * 0.28, 1.3 + Math.cos((i / 8 - 0.5) * 4) * 0.28 - 0.02, 0.265, 0.03, 0.05, 0.01, deco({ tint: 0x3a3a40 }));
    }
  });
}
