/**
 * WEATHER and the lights of heaven. Fire, lightning and yods are in fire.ts, clouds in nature.ts. Everything here is drawn flat and gives
 * its own colour, by day and by night. All face +z about their origin and take `at rot scale parent group`.
 *
 *   sun(k, 's', { r: 50, face, rays, reach })  disc with a calm engraved face, 'open' eyes · 'closed' · 'none'; rays 'both' (major-19) ·
 *                                              'straight' · 'spikes' · 'none', reaching `reach` radii
 *   moon(k, 'm', { r: 50, kind })              'profile' asleep in its crescent, with spikes (major-18) · 'full' over a crescent (cups-08) · 'crescent'
 *   shine(r, 's', t, { rays, open, blink })    rays turn one step a loop and breathe; `rays` 10, or 16 for spikes; `open: true` lets the eyes blink
 *   star(k, 'n', { r, points: 8, colors })     cut like a jewel, light and dark side to every point · twinkle(r, ['n', …], t) in turn, slowly
 *   rainbow(k, 'b', { r, w, tall }) + shimmer(r, 'b', t)   stands on y = 0, r = outer radius
 *   beams(k, 'l', { n, r0, r, from, to }) + glowBeams(r, 'l', t)   a fan of flat pale light
 *
 *   rain(k, 'r', { w, h, d, slant }) + pourRain(r, 'r', t, { falls, h })   bundles of slanting strokes in three depths (swords-03)
 *   snow(k, { at, w, h, d, n, wind })          three depths of flakes; moves by itself (pentacles-05)
 *   flurry(k, 'p', { n, w, d, shape, colors }) + drift(r, 'p', t, { n, h })   petals, leaves or drops coming down; the same n to both
 *
 *   stream(k, 'w', points, { w, end, splash }) + pour(r, 'w', t, { beats })   water poured along a line: jugs (major-17), jets (cups-01),
 *                                              waterfall (major-03, w 14 and more). The rings it makes: `ripples` of k.water
 *   studios: lights fallings; asMajor17 18 19, asCups1 8 10, asSwords3, asPentacles5 beside the scans
 */
import { curve, type Clay, type P2, type V3 } from '../engine/clay';
import { hash, mix } from '../engine/color';
import { defineScene, held, saw, wave, type Kit, type NodeOpts, type Rig } from '../engine/kit';
import { kite } from './places';
import { at, leaf, SHAPE, spin, spot, tri } from './plants';

const RAD = Math.PI / 180, TAU = Math.PI * 2;
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const polar = (a: number, r: number, z = 0): V3 => [Math.sin(a) * r, Math.cos(a) * r, z];

// ================================================================= sun, moon, stars
/** Gold for the lights of heaven: light, middle, dark, and the line they are drawn with. */
export type Gilt = readonly [light: number, mid: number, dark: number, line: number];
export const GILT = {
  sun: [0xffe26a, 0xf2b93a, 0xd08a2a, 0x5a2f28],
  moon: [0xfbe9a0, 0xe6c264, 0xb98f4c, 0x3d2f52],
  silver: [0xf6f4ee, 0xcfd6e4, 0x94a2c2, 0x2f3358],
} satisfies Record<string, Gilt>;
/** A face in low relief on a disc of radius 1: how high it stands at x, y. */
const relief = (x: number, y: number): number => {
  const G = (cx: number, cy: number, sx: number, sy: number) => Math.exp(-(((x - cx) / sx) ** 2) - ((y - cy) / sy) ** 2), X = Math.abs(x), d = Math.sqrt(Math.max(0, 1 - x * x - y * y));
  let z = 0.2 * d ** 0.8;
  z += 0.05 * G(0, 0.52, 0.55, 0.26);                                                         // forehead
  z += 0.055 * Math.exp(-(((X - 0.42) / 0.3) ** 2) - ((y - 0.29 + 0.25 * (X - 0.35) ** 2) / 0.075) ** 2); // brows
  z -= 0.075 * Math.exp(-(((X - 0.42) / 0.24) ** 2) - ((y - 0.08) / 0.12) ** 2);               // sockets
  z += 0.05 * Math.exp(-(((X - 0.42) / 0.15) ** 2) - ((y - 0.07) / 0.075) ** 2);               // eyes
  z += 0.075 * Math.exp(-(((X - 0.52) / 0.2) ** 2) - ((y + 0.26) / 0.17) ** 2);                // cheeks
  const n = clamp((0.26 - y) / 0.56), half = 0.07 + 0.09 * n * n, end = clamp((y + 0.4) / 0.08);  // nose: a wedge, wider and higher to its tip
  z += (0.05 + 0.13 * n) * Math.max(0, 1 - X / half) ** 0.7 * end * clamp((0.4 - y) / 0.14);
  z += 0.035 * Math.exp(-(((X - 0.12) / 0.06) ** 2) - ((y + 0.3) / 0.06) ** 2);                // nostrils
  z += 0.06 * G(0, -0.53, 0.24, 0.05) + 0.055 * G(0, -0.65, 0.17, 0.055) + 0.07 * G(0, -0.85, 0.2, 0.09); // lips, chin
  return z;
};
/** A line cut into a surface: tapered, w broad in the middle, lying `z(x, y)` high. */
function cut(c: Clay, pts: readonly P2[], w: number, z: (x: number, y: number) => number, col: number, o: { steps?: number; taper?: number } = {}): void {
  const { steps = 4, taper = 0.25 } = o, P3 = pts.map(([x, y]): V3 => [x, y, 0]), n = (pts.length - 1) * steps;
  const row = Array.from({ length: n + 1 }, (_, i) => { const u = i / steps, p = curve(P3, u), a = curve(P3, Math.max(0, u - 0.1)), b = curve(P3, Math.min(pts.length - 1, u + 0.1)), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, h = (w / 2) * (taper + (1 - taper) * Math.sin((Math.PI * i) / n)), nx = (-(b[1] - a[1]) / l) * h, ny = ((b[0] - a[0]) / l) * h; return [[p[0] + nx, p[1] + ny], [p[0] - nx, p[1] - ny]] as const; });
  const lift = ([x, y]: readonly [number, number]): V3 => [x, y, z(x, y)];
  for (let i = 0; i < n; i++) kite(c, lift(row[i][0]), lift(row[i][1]), lift(row[i + 1][0]), lift(row[i + 1][1]), col);
}
export interface OrbOpts extends NodeOpts { r?: number; colors?: Gilt; /** Eyes open (the Sun), closed (cups-08), or a plain disc. */ face?: 'open' | 'closed' | 'none'; /** Rays: straight and wavy in turn (major-19), only straight, short spikes (major-18), or none. */ rays?: 'both' | 'straight' | 'spikes' | 'none'; /** How far they reach, in radii. */ reach?: number; /** Pairs of rays. */ n?: number; /** Colour of a disc without a face. */ ground?: number; res?: number }
/**
 * The sun: a disc with a calm human face in low relief, and its rays, facing +z about the origin. r 50.
 * Parts `.disc`, `.face`, `.lids` (hidden; `shine` blinks with them), `.rays0`, `.rays1`.
 */
export function sun(k: Kit, name: string, o: OrbOpts = {}): string {
  const { r = 50, colors: C = GILT.sun, face = 'open', rays = 'both', reach = rays === 'spikes' ? 1.7 : 4.4, n = rays === 'spikes' ? 16 : 10, res = clamp(60 / r, 0.8, 1.6), ground = C[0], ...node } = o, group = o.group ?? name, base = { parent: name, group, res, shadow: false } as const;
  k.pivot(name, node);
  const Z = (x: number, y: number) => relief(x / r, y / r) * r, line = (x: number, y: number) => Z(x, y) + r * 0.022, S = (p: readonly (readonly [number, number])[], s: number): P2[] => p.map(([x, y]) => [x * s * r, y * r]);
  k.clay(`${name}.disc`, { ...base, turn: face === 'none' ? -1 : 0.1, soft: 0.5 }, (c) => c.glow(1, () => {
    const m = 40, P = (i: number, q: number, z: number) => polar((i / m) * TAU, r * q, z * r);
    if (face === 'none') for (let i = 0; i < m; i++) tri(c, [0, 0, r * 0.06], P(i, 1, 0.03), P(i + 1, 1, 0.03), ground);
    // A raised rim, and an edge you see from the side.
    for (let i = 0; i < m; i++) { kite(c, P(i, 0.965, 0.045), P(i + 1, 0.965, 0.045), P(i, 1.02, 0.045), P(i + 1, 1.02, 0.045), C[1]); kite(c, P(i, 1.02, 0.045), P(i + 1, 1.02, 0.045), P(i, 1.02, -0.05), P(i + 1, 1.02, -0.05), C[2]); tri(c, [0, 0, -r * 0.05], P(i, 1.02, -0.05), P(i + 1, 1.02, -0.05), C[2]); }
  }));
  if (face !== 'none') {
    // The relief: a square net drawn round, so its meshes are even and its edge is a true circle. Coarse on purpose.
    k.clay(`${name}.mask`, { ...base, turn: 0.4, shade: 0.7, res: 10 / r }, (c) => c.glow(1, () => c.sheet((u: number, v: number): V3 => { const a = u * 2 - 1, b = v * 2 - 1, x = a * Math.sqrt(1 - (b * b) / 2) * 0.985, y = b * Math.sqrt(1 - (a * a) / 2) * 0.985; return [x * r, y * r, relief(x, y) * r]; }, 1e-9, C[0])));
    const lid = (c: Clay, s: number) => { cut(c, S([[0.2, 0.05], [0.32, -0.005], [0.46, -0.015], [0.62, 0.03], [0.72, 0.07]], s), r * 0.035, line, C[3]); for (const [x, y, dx] of [[0.34, -0.02, -0.02], [0.45, -0.03, 0.01], [0.56, -0.01, 0.04]]) cut(c, S([[x, y], [x + dx, y - 0.055]], s), r * 0.018, line, C[3], { steps: 2 }); };
    k.clay(`${name}.face`, { ...base, turn: -1, ink: false }, (c) => c.glow(1, () => {
      // Its shaded planes are painted, so it is the same by day and by night: right edge, right side of the nose, under brows and lip.
      const tone = mix(C[0], C[1], 0.72), plane = (p: readonly P2[], q: readonly P2[], s = 1, up = 0.014) => { const E = ([x, y]: P2): V3 => [x * s * r, y * r, Z(x * r, y * r) + r * up]; for (let i = 0; i < p.length - 1; i++) kite(c, E(p[i]), E(p[i + 1]), E(q[i]), E(q[i + 1]), tone); };
      const arc = (R: number, dx: number, dy: number, a0: number, a1: number, m: number): P2[] => Array.from({ length: m + 1 }, (_, i): P2 => { const a = (a0 + ((a1 - a0) * i) / m) * RAD; return [dx + Math.sin(a) * R, dy + Math.cos(a) * R]; });
      plane(arc(0.965, 0, 0, 38, 218, 20), arc(0.945, -0.03, 0.024, 38, 218, 20), 1, 0.035); plane(arc(0.945, -0.03, 0.024, 38, 218, 20), arc(0.93, -0.075, 0.06, 38, 218, 20), 1, 0.03);
      plane([[0.05, 0.2], [0.035, 0], [0.03, -0.18], [0.035, -0.32]], [[0.1, 0.17], [0.1, -0.02], [0.13, -0.2], [0.16, -0.29]]);
      plane([[-0.12, -0.7], [-0.04, -0.735], [0.05, -0.735], [0.14, -0.69]], [[-0.12, -0.7], [-0.02, -0.79], [0.08, -0.785], [0.14, -0.69]]);
      for (const s of [-1, 1]) plane([[0.15, 0.2], [0.24, 0.285], [0.42, 0.33], [0.6, 0.295]], [[0.19, 0.12], [0.3, 0.17], [0.44, 0.19], [0.6, 0.165]], s);
      for (const s of [-1, 1]) {
        // Brow running into the side of the nose, as the engraver draws it.
        cut(c, S([[0.78, 0.2], [0.62, 0.31], [0.42, 0.345], [0.22, 0.3], [0.13, 0.22], [0.105, 0.08], [0.1, -0.06]], s), r * 0.036, line, C[3]);
        cut(c, S([[0.19, 0.12], [0.34, 0.185], [0.52, 0.185], [0.7, 0.13]], s), r * 0.016, line, C[2]);
        cut(c, S([[0.1, -0.24], [0.17, -0.25], [0.19, -0.31], [0.14, -0.35], [0.09, -0.335]], s), r * 0.026, line, C[3]);
        cut(c, S([[0, -0.56], [0.07, -0.545], [0.17, -0.555], [0.28, -0.54]], s), r * 0.032, line, C[3]);
        cut(c, S([[0, -0.49], [0.06, -0.47], [0.15, -0.5], [0.26, -0.535]], s), r * 0.016, line, C[2]);
      }
      cut(c, S([[-0.05, -0.36], [0, -0.385], [0.05, -0.36]], 1), r * 0.024, line, C[3], { steps: 3 });
      cut(c, S([[-0.13, -0.68], [0, -0.725], [0.13, -0.68]], 1), r * 0.03, line, C[3]);
      if (face === 'closed') for (const s of [-1, 1]) lid(c, s);
    }));
    if (face === 'open') {
      const top: P2[] = [[0.2, 0.05], [0.3, 0.115], [0.42, 0.14], [0.55, 0.12], [0.72, 0.07]], low: P2[] = [[0.2, 0.05], [0.3, 0.01], [0.42, -0.012], [0.56, 0.005], [0.72, 0.07]], E = (p: readonly number[], s: number, dz: number): V3 => { const x = p[0] * s * r, y = p[1] * r; return [x, y, line(x, y) + dz * r]; };
      const almond = (c: Clay, s: number, col: number, dz: number) => { for (let i = 0; i < 4; i++) kite(c, E(low[i], s, dz), E(low[i + 1], s, dz), E(top[i], s, dz), E(top[i + 1], s, dz), col); };
      k.clay(`${name}.eyes`, { ...base, turn: -1, ink: false }, (c) => c.glow(1, () => { for (const s of [-1, 1]) {
        almond(c, s, 0xfff7da, 0);
        const iris = (R: number, col: number, dz: number, dy = 0) => { for (let i = 0; i < 9; i++) { const Q = (j: number): V3 => { const a = (j / 9) * TAU; return E([0.45 * 1 + Math.sin(a) * R, clamp(0.064 + dy + Math.cos(a) * R, 0.0, 0.132)], s, dz); }; tri(c, E([0.45, 0.064 + dy], s, dz), Q(i), Q(i + 1), col); } };
        iris(0.072, C[2], 0.006); iris(0.05, C[3], 0.01); iris(0.016, 0xfff7da, 0.014, 0.022);
        cut(c, S(top, s), r * 0.034, (x, y) => line(x, y) + r * 0.016, C[3], { taper: 0.4 }); cut(c, S(low, s), r * 0.018, (x, y) => line(x, y) + r * 0.012, C[3]);
      } }));
      k.clay(`${name}.lids`, { ...base, turn: -1, ink: false }, (c) => c.glow(1, () => { for (const s of [-1, 1]) { almond(c, s, C[1], 0.018); cut(c, S(low, s), r * 0.036, (x, y) => line(x, y) + r * 0.024, C[3], { taper: 0.4 }); } }));
    }
  }
  if (rays !== 'none') for (const kind of [0, 1]) k.clay(`${name}.rays${kind}`, { ...base, at: [0, 0, -r * 0.06], turn: -1, ink: 'soft' }, (c) => c.glow(1, () => {
    const R = r * reach, r0 = r * 0.96, waves = rays === 'both' && kind === 1;
    for (let i = 0; i < n; i++) {
      const a = ((i + kind * 0.5) / n) * TAU, f = spot([0, 0, 0], polar(a, 1), [0, 0, 1]);
      if (rays === 'spikes') { const l = kind ? r + (R - r) * 0.55 : R, h = r * (kind ? 0.085 : 0.115); tri(c, at(f, 0, r0, r * 0.03), at(f, h, r0, 0), at(f, 0, l, 0), C[1]); tri(c, at(f, 0, r0, r * 0.03), at(f, -h, r0, 0), at(f, 0, l, 0), C[0]); continue; }
      const m = waves ? Math.round(12 * (reach - 0.95)) : 2, h = r * 0.085, P = (j: number, e: number): V3 => { const v = waves ? j / m : [0, 1 - 0.35 / reach, 1][j], y = r0 + (R - r0) * v; return at(f, (waves ? Math.sin(v * (reach - 0.95) * TAU * 1.15) * r * 0.075 * Math.min(1, v * 6) : 0) + e * h * (waves ? 1.15 - 0.35 * v : 1) * Math.min(1, ((1 - v) * reach) / 0.35), y, e ? 0 : r * 0.025); };
      for (let j = 0; j < m; j++) for (const e of [-1, 1]) if (j < m - 1) kite(c, P(j, 0), P(j, e), P(j + 1, 0), P(j + 1, e), e < 0 ? C[0] : C[1]); else tri(c, P(j, 0), P(j, e), P(m, 0), e < 0 ? C[0] : C[1]);
    }
  }));
  return name;
}
export interface MoonOpts extends OrbOpts { /** 'profile' the sleeping face in the crescent (major-18), 'full' a face with the crescent behind it (cups-08), 'crescent' alone. */ kind?: 'profile' | 'full' | 'crescent' }
/** The brow-to-chin line of the moon's profile, looking left, on a disc of radius 1. */
const PROFILE: readonly P2[] = [[-0.62, 0.66], [-0.5, 0.67], [-0.4, 0.58], [-0.3, 0.42], [-0.24, 0.32], [-0.245, 0.24], [-0.24, 0.1], [-0.2, -0.04], [-0.16, -0.13], [-0.09, -0.12], [-0.02, -0.1], [0.0, -0.14], [-0.02, -0.2], [0.03, -0.24], [0.08, -0.235], [0.06, -0.3], [0.13, -0.33], [0.17, -0.38], [0.22, -0.46], [0.3, -0.5], [0.4, -0.46], [0.48, -0.42], [0.57, -0.46], [0.6, -0.56], [0.57, -0.66], [0.5, -0.76]];
export function moon(k: Kit, name: string, o: MoonOpts = {}): string {
  const { kind = 'profile', r = 50, colors: C = GILT.moon, rays = kind === 'profile' ? 'spikes' : 'none', ...rest } = o, group = o.group ?? name, res = o.res ?? clamp(60 / r, 0.8, 1.6);
  const shell = (c: Clay, dx: number, dy: number, R: number, z: number, col: number, n = 40) => { for (let i = 0; i < n; i++) { const a = (i / n) * TAU, b = ((i + 1) / n) * TAU; tri(c, [dx * r, dy * r, z * r], [dx * r + Math.sin(a) * R * r, dy * r + Math.cos(a) * R * r, z * r], [dx * r + Math.sin(b) * R * r, dy * r + Math.cos(b) * R * r, z * r], col); } };
  if (kind === 'full') {
    sun(k, name, { ...rest, r, colors: C, face: o.face ?? 'closed', rays, res });
    k.clay(`${name}.horn`, { parent: name, group, res, shadow: false, turn: -1, at: [0, 0, -r * 0.12] }, (c) => c.glow(1, () => { shell(c, -0.22, -0.14, 1.1, 0, C[1]); shell(c, -0.045, -0.03, 1.05, 0.02, C[3]); }));
    return name;
  }
  if (kind === 'crescent') {
    k.pivot(name, rest);
    k.clay(`${name}.disc`, { parent: name, group, res, shadow: false, turn: 0.1 }, (c) => c.glow(1, () => { const n = 18, P = (i: number, inner: number, z = 0): V3 => { const v = i / n, a = (-0.86 + 1.72 * v) * Math.PI * 0.72 - Math.PI / 2, w = Math.sin(Math.PI * v) * 0.42 * inner; return [Math.sin(a) * r * (1 - w), Math.cos(a) * r * (1 - w), z * r]; }; for (let i = 0; i < n; i++) { kite(c, P(i, 0), P(i + 1, 0), P(i, 0.5, 0.08), P(i + 1, 0.5, 0.08), C[0]); kite(c, P(i, 0.5, 0.08), P(i + 1, 0.5, 0.08), P(i, 1), P(i + 1, 1), C[1]); } }));
    return name;
  }
  sun(k, name, { ...rest, r, colors: C, ground: o.ground ?? mix(C[1], C[2], 0.3), face: 'none', rays, res });
  // The face lies on the disc like a cameo: a thick piece with round edges, and on it the tones an engraver would hatch.
  const arc = (R: number, dx: number, dy: number, a0: number, a1: number, n: number): P2[] => Array.from({ length: n + 1 }, (_, i): P2 => { const a = (a0 + ((a1 - a0) * i) / n) * RAD; return [dx + Math.sin(a) * R, dy + Math.cos(a) * R]; }), U = (p: readonly P2[]): P2[] => p.map(([x, y]) => [x * r, y * r]);
  const top = 0.1 * r, z = () => top + r * 0.05, d = (p: readonly P2[], w: number, col = C[3], steps = 4) => (c: Clay) => cut(c, U(p), r * w, z, col, { steps });
  k.clay(`${name}.cameo`, { parent: name, group, res, shadow: false, turn: -1, soft: 0.7 }, (c) => c.glow(1, () => c.prism(U([...PROFILE, ...arc(0.93, 0, 0, 143, -40, 24)]), 'z', 0, top, C[0], r * 0.012)));
  k.clay(`${name}.face`, { parent: name, group, res, shadow: false, turn: -1, ink: false }, (c) => c.glow(1, () => {
    const flat = (p: readonly P2[], q: readonly P2[], col: number) => { for (let i = 0; i < p.length - 1; i++) kite(c, [p[i][0] * r, p[i][1] * r, top + r * 0.035], [p[i + 1][0] * r, p[i + 1][1] * r, top + r * 0.035], [q[i][0] * r, q[i][1] * r, top + r * 0.035], [q[i + 1][0] * r, q[i + 1][1] * r, top + r * 0.035], col); };
    // The hood: the crescent behind her cheek, parted from the face by a long curve.
    const inner = arc(0.98, -0.2, -0.12, 8, 104, 14), outer = arc(0.92, 0, 0, -8, 132, 14);
    flat(inner, outer, C[1]);
    d(inner, 0.032, C[3], 2)(c); d(PROFILE, 0.055, C[3], 3)(c);
    // One unbroken line round the disc, over the place where rim and rays meet.
    for (let i = 0; i < 48; i++) { const P = (j: number, q: number): V3 => polar((j / 48) * TAU, r * q, r * 0.06); kite(c, P(i, 0.99), P(i + 1, 0.99), P(i, 1.032), P(i + 1, 1.032), C[3]); }
    // Eye closed, brow, wing of the nose, mouth, cheek and jaw.
    flat([[-0.2, 0.3], [-0.1, 0.33], [0.04, 0.27], [0.12, 0.16]], [[-0.2, 0.2], [-0.12, 0.2], [0.02, 0.16], [0.12, 0.13]], C[1]);
    d([[-0.2, 0.32], [-0.1, 0.38], [0.04, 0.33], [0.14, 0.22]], 0.034)(c); d([[-0.17, 0.19], [-0.1, 0.15], [-0.01, 0.13], [0.08, 0.15]], 0.04)(c);
    for (const [x, y] of [[-0.11, 0.15], [-0.04, 0.13], [0.03, 0.125]] as const) d([[x, y], [x - 0.02, y - 0.06]], 0.02, C[3], 2)(c);
    d([[-0.07, -0.03], [0.0, -0.02], [0.03, -0.07], [0.0, -0.11]], 0.028)(c);
    d([[0.06, -0.24], [0.14, -0.225], [0.23, -0.25]], 0.032)(c); d([[0.18, -0.35], [0.24, -0.33], [0.28, -0.35]], 0.02, C[2])(c);
    flat([[0.24, 0.04], [0.36, 0], [0.45, -0.1], [0.48, -0.24]], [[0.24, 0.04], [0.32, -0.08], [0.37, -0.18], [0.48, -0.24]], C[1]);
    flat([[0.32, -0.47], [0.42, -0.42], [0.53, -0.41], [0.63, -0.46]], [[0.32, -0.49], [0.42, -0.46], [0.52, -0.45], [0.6, -0.54]], C[1]);
  }));
  return name;
}
/** Sun and moon alive: their rays turn by one step per loop and draw breath; an open face blinks at the given moments of the loop. */
export function shine(r: Rig, name: string, t: number, o: { rays?: number; /** Steps of one ray per loop, 0 = no turning. */ turn?: number; breath?: number; cycles?: number; blink?: readonly number[]; open?: boolean } = {}): void {
  const { rays = 10, turn = 1, breath = 0.04, cycles = 2, blink = [0.62], open = false } = o;
  for (const i of [0, 1]) { r.turn(`${name}.rays${i}`, 0, 0, (-turn * 360 * t) / rays); r.scale(`${name}.rays${i}`, 1 + breath * wave(t, cycles, i / 2)); }
  if (open) { const shut = blink.some((b) => { const d = (t - b + 1) % 1; return d < 0.022; }); r.show(`${name}.lids`, shut); }
}
/** A star cut like a jewel: every point has a light side and a dark one. `points` 8 for major-17, r to its tips, `inner` how deep it is cut. */
export function star(k: Kit, name: string, o: NodeOpts & { r?: number; points?: number; inner?: number; colors?: readonly [number, number]; long?: number; res?: number } = {}): string {
  const { r = 20, points: n = 8, inner = 0.42, colors: [A, B] = [0xfffdf4, 0xd3dcee], long = 1, res = clamp(30 / r, 0.8, 1.8), ...node } = o;
  return k.clay(name, { shadow: false, group: name, turn: -1, ...node, res }, (c) => c.glow(2, () => {
    for (let i = 0; i < n; i++) {
      const T = polar((i / n) * TAU, r * (i % 2 ? long : 1)), L = polar(((i - 0.5) / n) * TAU, r * inner), R = polar(((i + 0.5) / n) * TAU, r * inner);
      for (const s of [1, -1]) { const O: V3 = [0, 0, s * r * 0.12]; tri(c, O, L, T, A); tri(c, O, R, T, B); }
    }
  }));
}
/** Stars taking turns: each swells and tips a little when its moment comes. Never a flash. */
export function twinkle(r: Rig, names: readonly string[], t: number, o: { amp?: number; cycles?: number } = {}): void {
  const { amp = 0.16, cycles = 1 } = o; names.forEach((n, i) => { const u = (cycles * t - i / names.length + 2) % 1, b = u < 0.3 ? Math.sin((u / 0.3) * Math.PI) ** 2 : 0; r.scale(n, 1 + amp * b); r.turn(n, 0, 0, 14 * b); });
}
/** A rainbow over y = 0: bands of flat colour from outside in that fray out into strokes at both feet, and the short strokes that shine along both edges. Parts `.band0…`, `.glint0…2`. */
export function rainbow(k: Kit, name: string, o: NodeOpts & { /** Outer radius, breadth of all bands. */ r?: number; w?: number; colors?: readonly number[]; res?: number; /** Rise of the arch against its half width. */ tall?: number; /** How many places for a short stroke along each edge. */ strokes?: number } = {}): string {
  const { r = 110, w = r * 0.32, colors = [0xe8716a, 0xf4a860, 0xf9de78, 0x9ccb7c, 0x78b4d8], tall = 1, res = 0.8, strokes = 44, ...node } = o, group = o.group ?? name, n = 26, bw = w / colors.length, P = (a: number, q: number, z: number): V3 => [Math.sin(a) * q, Math.cos(a) * q * tall, z];
  k.pivot(name, node);
  colors.forEach((col, i) => k.clay(`${name}.band${i}`, { parent: name, group, res, shadow: false, ink: false, turn: -1 }, (c) => c.glow(1, () => {
    const q = r - i * bw, z = -i * 0.6, A = 1.36;
    for (let j = 0; j < n; j++) { const a = ((j / n) * 2 - 1) * A, b = (((j + 1) / n) * 2 - 1) * A; kite(c, P(a, q, z), P(b, q, z), P(a, q - bw - (i < colors.length - 1 ? 1.6 : 0), z), P(b, q - bw - (i < colors.length - 1 ? 1.6 : 0), z), col); }
    // Its feet: each band goes out in four strokes, some long, some short, and a loose one after them.
    for (const s of [-1, 1]) for (let j = 0; j < 4; j++) { const u = q - (bw * j) / 4, v = u - bw / 4 - 0.2, m = (u + v) / 2, l = A + 0.09 + 0.2 * hash(i * 4 + j, s + 2, 5); kite(c, P(s * (A - 0.01), u, z), P(s * (A - 0.01), v, z), P(s * l, m + 0.35, z), P(s * l, m - 0.35, z), col); if (hash(i * 4 + j, s + 2, 8) > 0.5) kite(c, P(s * (l + 0.03), m + 0.5, z), P(s * (l + 0.03), m - 0.5, z), P(s * (l + 0.09), m + 0.2, z), P(s * (l + 0.09), m - 0.2, z), col); }
  })));
  for (const s of [0, 1, 2]) k.clay(`${name}.glint${s}`, { parent: name, group, res, shadow: false, ink: false, turn: -1 }, (c) => c.glow(2, () => { for (let j = 0; j < strokes; j++) { if ((j + s) % 3 === 0) continue; const a = (((j + 0.5) / strokes) * 2 - 1) * 1.42, h = Math.min(0.0085, 0.72 / strokes), l = bw * (0.55 + 0.4 * hash(j, s, 3)); for (const [q, d, col] of [[r + bw * 0.25, l, colors[0]], [r - w - bw * 0.25, -l, colors[colors.length - 1]]] as const) kite(c, P(a - h, q, 0.5), P(a + h, q, 0.5), P(a - h * 0.6, q + d, 0.5), P(a + h * 0.6, q + d, 0.5), mix(col, 0x3a2450, 0.6)); } }));
  return name;
}
export function shimmer(r: Rig, name: string, t: number, o: { bands?: number; beats?: number; cycles?: number } = {}): void {
  const { bands = 5, beats = 5, cycles = 2 } = o, now = Math.floor(t * beats * 3 + 1e-6) % 3;
  for (let i = 0; i < 3; i++) r.show(`${name}.glint${i}`, i === now);
  for (let i = 0; i < bands; i++) r.scale(`${name}.band${i}`, 1 + 0.008 * wave(t, cycles, -i / bands));
}
/** A fan of light: flat pale wedges from the origin, spread about straight up (`from`, `to` in degrees, clockwise), between radii r0 and r. */
export function beams(k: Kit, name: string, o: NodeOpts & { n?: number; r0?: number; r?: number; from?: number; to?: number; /** Part of each step that is light. */ share?: number; colors?: readonly [number, number]; glow?: number; res?: number } = {}): string {
  const { n = 24, r0 = 30, r = 160, from = 0, to = 360, share = 0.5, colors = [0xffeaa0, 0xf9d060], glow = 2, res = 0.7, ...node } = o, group = o.group ?? name;
  k.pivot(name, node);
  for (const s of [0, 1]) k.clay(`${name}.${s}`, { parent: name, group, res, shadow: false, ink: false, turn: -1 }, (c) => c.glow(glow, () => { for (let i = s; i < n; i += 2) { const a = (from + ((to - from) * (i + 0.5)) / n) * RAD, h = (((to - from) / n) * RAD * share) / 2, l = r * (s ? 0.82 : 1); kite(c, polar(a - h, r0), polar(a + h, r0), polar(a - h, l), polar(a + h, l), colors[s]); } }));
  return name;
}
/** Long and short beams change places, slowly. */
export const glowBeams = (r: Rig, name: string, t: number, o: { cycles?: number; amp?: number } = {}): void => { const { cycles = 2, amp = 0.06 } = o; r.scale(`${name}.0`, 1 + amp * wave(t, cycles)); r.scale(`${name}.1`, 1 - amp * wave(t, cycles)); };

// ================================================================= falling
export interface RainOpts extends NodeOpts { w?: number; h?: number; d?: number; /** Bundles of strokes in each of the three depths. */ n?: number; /** Degrees off the plumb line, + = feet to the left. */ slant?: number; len?: number; colors?: readonly number[]; res?: number }
/** Rain as the engraver draws it: bundles of thin slanting strokes at three depths. Fills w × h × d about the origin. */
export function rain(k: Kit, name: string, o: RainOpts = {}): string {
  const { w = 460, h = 420, d = 160, n = 24, slant = 20, len = 66, colors = [0x4a4a68, 0x6d6f90, 0x8f93b0], res = 0.8, ...node } = o, group = o.group ?? name;
  k.pivot(name, node); k.pivot(`${name}.sheet`, { parent: name, rot: [0, 0, -slant] });
  for (let l = 0; l < 3; l++) {
    const near = 1 - l * 0.28;
    k.clay(`${name}.${l}`, { parent: `${name}.sheet`, group, res, shadow: false, ink: false, turn: -1, at: [0, 0, d * (0.5 - l * 0.5)] }, (c) => c.glow(1, () => {
      for (let i = 0; i < n; i++) for (let j = 0, m = 2 + Math.floor(3 * hash(i, l, 5)); j < m; j++) {
        const x = ((i + 0.5 + 0.7 * (hash(i, l, 1) - 0.5)) / n - 0.5) * w * 1.3 + j * 6.5 * near, y = (((i * 0.618 + l * 0.31) % 1) - 0.5) * h + (hash(i, j, l + 9) - 0.5) * len * 0.8, L = len * near * (0.7 + 0.6 * hash(i, j, l + 20)), q = 0.85 * near;
        kite(c, [x, y - L / 2, 0], [x + q, y - L * 0.2, 0], [x - q, y + L * 0.2, 0], [x, y + L / 2, 0], colors[l]);
      }
    }));
    k.copy(`${name}.${l}b`, `${name}.${l}`, { parent: `${name}.${l}`, group, at: [0, h, 0] }); k.copy(`${name}.${l}c`, `${name}.${l}`, { parent: `${name}.${l}`, group, at: [0, -h, 0] });
  }
  return name;
}
/** `falls`: how many times per loop the strokes cross their own height. */
export function pourRain(r: Rig, name: string, t: number, o: { falls?: number; h?: number } = {}): void { const { falls = 5, h = 420 } = o; for (let l = 0; l < 3; l++) r.move(`${name}.${l}`, 0, h * (0.5 - saw(t, falls - l)), 0); }
/** Snow: small flakes far away, large soft ones near, wandering as they sink. Nothing to animate. */
export function snow(k: Kit, o: { at?: V3; w?: number; h?: number; d?: number; n?: number; colors?: readonly number[]; speed?: number; wind?: number; glow?: number } = {}): void {
  const { at: [x, y, z] = [0, 170, 0], w = 420, h = 400, d = 300, n = 420, colors = [0xf6f4fa, 0xcfd2e6], speed = 26, wind = -7, glow = 1 } = o;
  k.particles({ count: Math.round(n * 0.62), colors: [colors[1], colors[0]], center: [x, y, z - d * 0.32], box: [w * 1.3, h, d * 0.36], velocity: [wind * 0.7, -speed * 0.7, 0], sway: 3, size: 1.3, glow });
  k.particles({ count: Math.round(n * 0.28), colors: [colors[0]], center: [x, y, z], box: [w, h, d * 0.3], velocity: [wind, -speed, 0], sway: 5, size: 2.1, glow });
  k.particles({ count: Math.round(n * 0.1), colors: [colors[0]], center: [x, y, z + d * 0.3], box: [w * 0.8, h, d * 0.25], velocity: [wind * 1.4, -speed * 1.35, 0], sway: 8, size: 3, glow });
}
export interface FlurryOpts extends NodeOpts { n?: number; w?: number; d?: number; size?: number; colors?: readonly number[]; shape?: 'petal' | 'leaf' | 'oak' | 'drop'; res?: number }
/** Petals or leaves coming down, strewn over w × d; `drift` brings each down from its `h` to y = 0. */
export function flurry(k: Kit, name: string, o: FlurryOpts = {}): string {
  const { n = 14, w = 180, d = 80, size = 7, colors = [0xdc3a32, 0xe8716a, 0xa82a36], shape = 'petal', res = clamp(9 / size, 0.8, 1.8), ...node } = o, group = o.group ?? name;
  k.pivot(name, node);
  for (let i = 0; i < n; i++) {
    const p = { parent: name, group: `${group}.${i % 5}`, shadow: false, at: [((((i * 0.618) % 1) - 0.5) * w), 0, (hash(i, 2, 7) - 0.5) * d] as V3 }, m = i % (colors.length * 2);
    if (i >= colors.length * 2) k.copy(`${name}.${i}`, `${name}.${m}`, p);
    else k.clay(`${name}.${i}`, { ...p, res, turn: -0.2 }, (c) => { const s = size * (i < colors.length ? 1 : 0.8), col = colors[i % colors.length], f = spot([0, -s / 2, 0]); if (shape === 'drop') { leaf(c, f, SHAPE.kite, s, col, { wide: 1.1, fold: 0.1, droop: 0 }); } else { leaf(c, f, SHAPE[shape], s, col, { wide: shape === 'petal' ? 1.15 : 1, fold: 0.25, droop: 0.2, edge: mix(col, 0x2a1430, 0.55), line: 0.45 }); if (shape !== 'petal') leaf(c, spin(f, 180), SHAPE.slim, s * 0.3, mix(col, 0x2a1430, 0.4), { fold: 0 }); } });
  }
  return name;
}
export function drift(r: Rig, name: string, t: number, o: { n?: number; h?: number; falls?: number; sway?: number; wind?: number; spin?: number } = {}): void {
  const { n = 14, h = 260, falls = 1, sway = 14, wind = -18, spin: s = 1 } = o;
  for (let i = 0; i < n; i++) {
    const u = saw(t, falls, (i * 0.7549 + 0.4 * hash(i, 5, 2) + 0.13) % 1), k = 2 + (i % 2), a = wave(u, k, i * 0.3);
    r.move(`${name}.${i}`, wind * (u - 0.5) + sway * a, h * (1 - u) + sway * 0.25 * Math.abs(a), sway * 0.4 * wave(u, k, i * 0.3 + 0.25));
    r.turn(`${name}.${i}`, 50 * wave(u, k, i * 0.3 + 0.1), 60 * a, 40 * a + s * (i % 2 ? 360 : -360) * u + i * 50); r.scale(`${name}.${i}`, Math.min(1, u * 12, (1 - u) * 12));
  }
}

// ================================================================= water that falls
export interface StreamOpts extends NodeOpts { /** Breadth at the top and at the foot. */ w?: number; end?: number; /** [body, light strokes, shade, foam]. */ colors?: readonly [number, number, number, number]; /** How many threads of light run down it. */ threads?: number; splash?: number; res?: number }
/**
 * Water poured along a line of points: jug, spout, fountain, waterfall. A solid band with three planes, and light strokes that run down
 * it in four drawings; `splash` = size of the foam where it lands. Rings on a pool: `ripples` of `k.water`. Animate with `pour`.
 */
export function stream(k: Kit, name: string, path: readonly V3[], o: StreamOpts = {}): string {
  const { w = 8, end = w * 0.8, colors: C = [0x63b0cf, 0xd8f1f4, 0x3f8cb4, 0xf4fbfa], threads = Math.max(2, Math.round(w > 14 ? w / 4.4 : w / 3.2)), splash = 0, res = clamp(12 / w, 0.8, 1.5), ...node } = o, group = o.group ?? name;
  const raw = Array.from({ length: (path.length - 1) * 10 + 1 }, (_, i) => curve(path, i / 10)), run = [0]; for (let i = 1; i < raw.length; i++) run.push(run[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1], raw[i][2] - raw[i - 1][2]));
  const L = run[run.length - 1], P = (u: number): V3 => { const q = clamp(u) * L; let i = 1; while (i < run.length - 1 && run[i] < q) i++; const v = (q - run[i - 1]) / (run[i] - run[i - 1] || 1), a = raw[i - 1], b = raw[i]; return [a[0] + (b[0] - a[0]) * v, a[1] + (b[1] - a[1]) * v, a[2] + (b[2] - a[2]) * v]; };
  const F = (u: number) => { const a = P(u - 0.02), b = P(u + 0.02); return spot(P(u), [a[0] - b[0], a[1] - b[1], a[2] - b[2]], [0, 0.2, 1]); }, half = (u: number) => (w + (end - w) * u) / 2, on = (u: number, x: number, lift = 0): V3 => at(F(u), x * half(u), 0, (1 - x * x) * half(u) * 0.55 + lift);
  k.pivot(name, node);
  k.clay(`${name}.body`, { parent: name, group, res, turn: -1, shadow: false }, (c) => c.glow(1, () => { const n = Math.max(4, Math.round(L / 8)), X = [-1, -0.62, 0.55, 1]; for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) kite(c, on(i / n, X[j]), on(i / n, X[j + 1]), on((i + 1) / n, X[j]), on((i + 1) / n, X[j + 1]), [mix(C[0], C[1], 0.45), C[0], mix(C[0], C[2], 0.75)][j]); for (let i = 0; i < n; i++) kite(c, at(F(i / n), half(i / n), 0, 0), at(F(i / n), -half(i / n), 0, 0), at(F((i + 1) / n), half((i + 1) / n), 0, 0), at(F((i + 1) / n), -half((i + 1) / n), 0, 0), C[2]); }));
  const beat = clamp(w * 3.2, 16, 60), m = Math.max(1, Math.round(L / beat));
  for (let s = 0; s < 4; s++) {
    k.clay(`${name}.run${s}`, { parent: name, group, res, turn: -1, shadow: false, ink: false }, (c) => c.glow(1, () => {
      for (let j = 0; j < threads; j++) { const x = threads > 1 ? (j / (threads - 1)) * 1.4 - 0.75 : -0.1; for (let i = -1; i < m; i++) {
        const u0 = (i + ((s / 4 + j * 0.37) % 1)) / m, l = (0.5 + 0.25 * hash(j, 3, 1)) / m, q = Math.min(0.24, (w > 14 ? 1.7 : 1) / half(0.5)), a = clamp(u0), b = clamp(u0 + l); if (b - a < 0.02 / m) continue;
        const cuts = Math.max(1, Math.round(((b - a) * L) / 12)); for (let g = 0; g < cuts; g++) { const v0 = a + ((b - a) * g) / cuts, v1 = a + ((b - a) * (g + 1)) / cuts, T = (v: number) => q * (0.3 + 0.7 * Math.sin(Math.PI * clamp((v - u0) / l))); kite(c, on(v0, x - T(v0), 0.3), on(v0, x + T(v0), 0.3), on(v1, x - T(v1), 0.3), on(v1, x + T(v1), 0.3), C[1]); }
      } }
      // Foam: a ragged crown, a different one in each drawing.
      if (splash) { const f = P(1); for (let i = 0; i < 9; i++) { const a = ((i + s * 0.31) / 9) * TAU, up = 0.35 + 0.65 * hash(i, s, 4), d: V3 = [Math.sin(a), 0, Math.cos(a) * 0.55], b: V3 = [f[0] + d[0] * splash * 0.3, f[1], f[2] + d[2] * splash * 0.3]; leaf(c, spot(b, [d[0] * 0.8, up * 1.3, d[2] * 0.8], [0, 0.3, 1]), SHAPE.kite, splash * (0.35 + 0.4 * up), i % 3 ? C[3] : C[1], { wide: 1.2 }); if (i % 3 === 0) leaf(c, spot([f[0] + d[0] * splash * (0.6 + 0.25 * up), f[1] + splash * (0.3 + 0.5 * up), f[2] + d[2] * splash * 0.6]), SHAPE.kite, splash * 0.16, C[3], { wide: 1.6 }); } }
    }));
  }
  return name;
}
/** Runs the four drawings; `beats` = how many whole rounds per loop. */
export function pour(r: Rig, name: string, t: number, o: { beats?: number; phase?: number } = {}): void { const { beats = 6, phase = 0 } = o, now = Math.floor((((t * beats + phase) % 1) + 1) * 4 + 1e-6) % 4; for (let i = 0; i < 4; i++) r.show(`${name}.run${i}`, i === now); }

// ================================================================= studios
const scene = (build: (k: Kit) => void, sky: number, tick?: (r: Rig, t: number) => void, h = 341, tones: 'day' | 'night' | 'storm' = 'day') => defineScene({ loop: 8, build(k) { k.sky({ stops: [[0, sky]] }); k.light({ dir: [-0.5, 0.6, 0.65], tones, area: { r: 240, at: [0, 150, 0] } }); k.world({ eye: [0, h / 2, 760], at: [0, h / 2, 0], fit: [208, h] }); k.hold(96); build(k); }, tick: tick && ((r, t) => tick(r, held(t, 96))), audio: { layers: [] } });
export const lights = scene((k) => { sun(k, 'a', { at: [-150, 170, 0] , reach: 2.2 }); moon(k, 'b', { at: [30, 170, 0] }); moon(k, 'c', { at: [160, 170, 0], kind: 'full', r: 34 }); moon(k, 'd', { at: [220, 230, 0], kind: 'crescent', r: 24 }); star(k, 'e', { at: [225, 130, 0], r: 24 }); }, 0x86bfdc, (r, t) => { shine(r, 'a', t, { open: true }); shine(r, 'b', t, { rays: 16 }); });
export const asMajor19 = scene((k) => { sun(k, 'a', { at: [-3, 278, 0] }); }, 0x86c5dd, (r, t) => shine(r, 'a', t, { open: true }));
export const asMajor18 = scene((k) => { moon(k, 'a', { at: [6, 262, 0], r: 48 }); }, 0x86c5dd, (r, t) => shine(r, 'a', t, { rays: 16 }));
export const asCups8 = scene((k) => { moon(k, 'a', { at: [-52, 286, 0], r: 23, kind: 'full' }); }, 0x5f8f9a, undefined, 366);
export const asMajor17 = scene((k) => {
  star(k, 'big', { at: [3, 268, 0], r: 54, colors: [0xffe26a, 0xeeb23a], inner: 0.45 });
  [[-74, 312], [74, 312], [-74, 266], [74, 266], [-50, 220], [50, 220], [-74, 186]].forEach(([x, y], i) => star(k, `s${i}`, { at: [x, y, -20 - i], r: 21 }));
  k.land({ rect: [-400, -300, 400, 60], cell: 20, color: 0x7f9f56, height: () => 20 }); k.water({ y: 21, rect: [-160, -60, 20, 60], colors: [0x4f9ab8, 0x79bccb, 0xe6f2ee], scale: 4, ripples: [[-50, 0]] });
  stream(k, 'w', [[-58, 108, 0], [-52, 104, 0], [-50, 84, 0], [-50, 21, 0]], { w: 11, end: 13, splash: 12 }); stream(k, 'v', [[70, 118, 0], [77, 112, 0], [79, 90, 0], [79, 22, 0]], { w: 6, end: 5, splash: 6 });
}, 0x86c5dd, (r, t) => { twinkle(r, ['s0', 's1', 's2', 's3', 's4', 's5', 's6'], t); pour(r, 'w', t, { beats: 12 }); pour(r, 'v', t, { beats: 12, phase: 0.3 }); });
export const asCups10 = scene((k) => { rainbow(k, 'a', { at: [0, 200, -60], r: 112, w: 40 }); }, 0x9fd2e4, (r, t) => shimmer(r, 'a', t), 366);
export const asSwords3 = scene((k) => { rain(k, 'a', { at: [0, 180, 0], d: 120 }); }, 0xb8b0b8, (r, t) => pourRain(r, 'a', t), 366);
export const asPentacles5 = scene((k) => { snow(k); }, 0x1f1c30, undefined, 366, 'night');
export const fallings = scene((k) => { flurry(k, 'a', { at: [-50, 20, 0], w: 100 }); flurry(k, 'b', { at: [55, 20, 0], w: 90, shape: 'oak', size: 12, colors: [0xf0a83c, 0xd8642c, 0x9ab04a] }); }, 0xd8e2e0, (r, t) => { drift(r, 'a', t); drift(r, 'b', t); });
export const asCups1 = scene((k) => { ([[-34, 1, 0], [-22, 0.9, 1], [26, 0.95, 0], [38, 1, 1]] as const).forEach(([x, s, b], i) => stream(k, `j${i}`, [[x * 0.62, 258, b * 8], [x * 0.64, 284 * s, b * 8], [x * 0.8, 299 * s, b * 8], [x * 1.05, 297 * s, b * 8], [x * 1.18, 280 * s, b * 8], [x * 1.2, 240, b * 8], [x * 1.2, 30, b * 8]], { w: 6, end: 5, splash: 7 })); beams(k, 'l', { at: [0, 150, -30], r0: 46, r: 100 }); }, 0xb8aab2, (r, t) => { for (let i = 0; i < 4; i++) pour(r, `j${i}`, t, { beats: 12, phase: i * 0.23 }); glowBeams(r, 'l', t); });
export const studio = lights;
