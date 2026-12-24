/**
 * The horse. One continuous skin (trunk, neck and haunches melt together) cut into parts along hidden
 * dives, so joints bend without a seam. Legs are posed by inverse kinematics: a gait is only the path of
 * each fetlock over the ground, the joints follow the way a horse's do (stifle and hock fold together).
 *
 *   horse(k, 'h', { gait: 'charge', harness: 'swords' });   // build with the gait you will ride
 *   rideHorse(r, 'h', t, 'charge', { strides: 6 });
 *
 *   charge   flat gallop, neck thrust forward              walk    parade step: knees high, neck arched; `step: 0` paces on the spot
 *   rear     up on the hind legs, pawing the air           stand   breathes, shifts a hoof
 *   `neck: 'arch'` tucks the chin (Death, Knight of Cups); `mane` falls on both sides unless charging.
 *   `mane: false`, `tail: false`, `saddle: false` leave out what a caparison hides, some 33k triangles.
 *
 * Faces +x, stands on y = 0, 110 at the withers. Hang a rider on `h.seat`, reins end at `h.reins`.
 */
import { defineScene, wave as osc, type Kit, type NodeOpts, type Rig } from '../engine/kit';
import { curve, facet, type Clay, type Paint, type V3 } from '../engine/clay';
import { mix, noise, type Ramp } from '../engine/color';

export type Gait = 'charge' | 'walk' | 'stand' | 'rear';
/** Leather and cloth. `rein` paints a broad scalloped rein: u across, v from bit to hand. */
export interface Tack { strap?: number; saddle?: number; rim?: number; /** Rosette on the bridle; 0 = none. */ heart?: number; rein?: number | ((u: number, v: number) => number); /** Saddle cloth cut round, reaching this far down (default 84; smaller = longer). */ low?: number; /** A strap round the breast. */ breast?: boolean; bridle?: number }
export interface HorseOpts {
  /** Dark → light, index 2 is the coat. */
  coat?: Ramp;
  /** false = cropped short: none is built, only the forelock stays. */
  mane?: Ramp | false;
  /** false = not built, for a horse whose cloth covers it. */
  tail?: false;
  /** false = bridle and reins only, no saddle and girth: where a caparison or a lap hides them. */
  saddle?: false;
  at?: V3;
  rot?: V3;
  scale?: number;
  parent?: string;
  /** The gait it will be ridden in: decides how neck, mane and tail are carried. */
  gait?: Gait;
  /** Whole waves per loop through mane and tail. */
  wind?: number;
  harness?: 'swords' | 'plain' | 'none';
  /** Colours of a plain harness. */
  tack?: Tack;
  neck?: 'proud' | 'arch';
  /** The forelock lies down on the forehead. Blown back (the default), it stands up like a horn once the head hangs. */
  forelock?: 'down';
  /** Lips closed: nothing of the mouth shows between them. */
  lips?: 'closed';
}

export const PEARL: Ramp = [0x94838d, 0xb7a7ad, 0xded4cf, 0xece5de, 0xf7f2ea];

/** Hair a shade under the coat. */
const HAIR: Ramp = [0x7a6c78, 0xa3949d, 0xbfb0b6, 0xcfc3c6, 0xddd3d2];
/** The harness: worn blue-green leather. */
const STRAP = 0x4f7f90;

// ---- sculpting helpers ------------------------------------------------------------------------
type P2 = readonly [number, number];
type Sdf = (x: number, y: number, z: number) => number;
const RAD = Math.PI / 180;
const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const smin = (a: number, b: number, k: number) => { const h = k - Math.abs(a - b); return (a < b ? a : b) - (h > 0 ? (h * h) / (4 * k) : 0); };
const egg = (x: number, y: number, z: number, p: number, q: number, s: number) => {
  const X = x / p, Y = y / q, Z = z / s, g = Math.sqrt(X * X + Y * Y + Z * Z) + 1e-6, X2 = X / p, Y2 = Y / q, Z2 = Z / s;
  return ((g - 1) * g) / (Math.sqrt(X2 * X2 + Y2 * Y2 + Z2 * Z2) + 1e-6);
};
const rod = (x: number, y: number, z: number, a: V3, b: V3, r0: number, r1: number) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], X = x - a[0], Y = y - a[1], Z = z - a[2], t = clamp((X * dx + Y * dy + Z * dz) / (dx * dx + dy * dy + dz * dz)), u = X - dx * t, v = Y - dy * t, w = Z - dz * t;
  return Math.sqrt(u * u + v * v + w * w) - r0 - (r1 - r0) * t;
};
/** Smooth curves through rows of keys [at, v0, v1, …]. */
const track = (keys: readonly (readonly number[])[], n = 200) => {
  const m = keys[0].length - 1, a = keys[0][0], b = keys[keys.length - 1][0], T = new Float64Array((n + 2) * m), out = new Float64Array(m);
  const tan = (i: number, j: number) => { const p = keys[Math.max(0, i - 1)], q = keys[Math.min(keys.length - 1, i + 1)]; return (q[j] - p[j]) / (q[0] - p[0]); };
  for (let s = 0, i = 0; s <= n + 1; s++) {
    const x = a + ((b - a) * Math.min(s, n)) / n;
    while (i < keys.length - 2 && x > keys[i + 1][0]) i++;
    const p = keys[i], q = keys[i + 1], h = q[0] - p[0], u = (x - p[0]) / h, u2 = u * u, u3 = u2 * u;
    for (let j = 1; j <= m; j++) T[s * m + j - 1] = (2 * u3 - 3 * u2 + 1) * p[j] + (u3 - 2 * u2 + u) * h * tan(i, j) + (3 * u2 - 2 * u3) * q[j] + (u3 - u2) * h * tan(i + 1, j);
  }
  return { a, b, at: (x: number) => { const u = clamp((x - a) / (b - a)) * n, i = Math.floor(u), f = u - i; for (let j = 0; j < m; j++) out[j] = T[i * m + j] * (1 - f) + T[i * m + m + j] * f; return out; } };
};
/** A body turned along x: keys [x, top, bottom, widest height, half width, top shape, bottom shape]. Shape < 0 = ridged, 0 = oval, > 0 = boxy. */
const barrel = (keys: readonly (readonly number[])[]): Sdf => {
  const t = track(keys);
  return (x, y, z) => {
    const q = t.at(x), up = y > q[2], H = up ? q[0] - q[2] : q[2] - q[1], W = q[3], m = up ? q[4] : q[5], v = Math.abs(y - q[2]) / H, u = Math.abs(z) / W, L = Math.sqrt(u * u + v * v) + 1e-6;
    const g = m > 0 ? L + m * (Math.max(u, v) - L) : L - m * (u + v - L), a = u / W, b = v / H, d = ((g - 1) * L) / (Math.sqrt(a * a + b * b) + 1e-6), e = x < t.a ? t.a - x : x > t.b ? x - t.b : 0;
    return e === 0 ? d : d > 0 ? Math.sqrt(d * d + e * e) : Math.max(d, e);
  };
};
/** A form drawn in side view: keys [x, y, radius on its left, on its right, half width, z of its middle]. Drawn downward, left is the front. `ribs` = [strands, depth] carves it lengthwise like hair. */
const loft = (keys: readonly (readonly number[])[], cap = 0, seg = 4, ribs?: P2): Sdf & { box: number[] } => {
  const n = (keys.length - 1) * seg, P = new Float64Array((n + 1) * 6), B = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
  const key = keys.map((k) => [k[0], k[1], k[2], k[3] ?? k[2], k[4] ?? k[2], k[5] ?? 0]);
  for (let i = 0; i <= n; i++) {
    const s = Math.min(key.length - 2, Math.floor(i / seg)), f = i / seg - s, g = (o: number) => key[clamp(s + o, 0, key.length - 1)];
    for (let j = 0; j < 6; j++) { const A = g(-1)[j], b = g(0)[j], c = g(1)[j], D = g(2)[j]; P[i * 6 + j] = 0.5 * (2 * b + (c - A) * f + (2 * A - 5 * b + 4 * c - D) * f * f + (3 * b - A - 3 * c + D) * f * f * f); }
    const [x, y, l, r, w, z] = P.subarray(i * 6), m = Math.max(l, r);
    B[0] = Math.min(B[0], x - m); B[3] = Math.max(B[3], x + m); B[1] = Math.min(B[1], y - m); B[4] = Math.max(B[4], y + m); B[2] = Math.min(B[2], z - w); B[5] = Math.max(B[5], z + w);
  }
  // Which stretch of the spine is nearest, on a coarse map; only its neighbours are tested exactly.
  const C = 1.5, M = 10, gx = B[0] - M, gy = B[1] - M, nx = Math.ceil((B[3] - gx + M) / C) + 1, ny = Math.ceil((B[4] - gy + M) / C) + 1, map = new Uint8Array(nx * ny);
  const far = (i: number, x: number, y: number) => { const o = i * 6, dx = P[o + 6] - P[o], dy = P[o + 7] - P[o + 1], X = x - P[o], Y = y - P[o + 1], t = clamp((X * dx + Y * dy) / (dx * dx + dy * dy)), u = X - dx * t, v = Y - dy * t; T = t; return u * u + v * v; };
  let T = 0;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { let best = 1e18; for (let q = 0; q < n; q++) { const d = far(q, gx + (i + 0.5) * C, gy + (j + 0.5) * C); if (d < best) { best = d; map[j * nx + i] = q; } } }
  const f = (x: number, y: number, z: number) => {
    const ox = Math.max(B[0] - x, x - B[3], 0), oy = Math.max(B[1] - y, y - B[4], 0), oz = Math.max(B[2] - z, z - B[5], 0);
    if (ox + oy + oz > 9) return Math.sqrt(ox * ox + oy * oy + oz * oz);
    const m = map[Math.floor((y - gy) / C) * nx + Math.floor((x - gx) / C)];
    let best = 1e18, bi = 0, bt = 0;
    for (let i = m > 0 ? m - 1 : 0; i <= m + 1 && i < n; i++) { const d = far(i, x, y); if (d < best) { best = d; bi = i; bt = T; } }
    const o = bi * 6, l = (j: number) => P[o + j] + (P[o + 6 + j] - P[o + j]) * bt, dx = P[o + 6] - P[o], dy = P[o + 7] - P[o + 1], L = Math.sqrt(dx * dx + dy * dy), X = x - l(0), Y = y - l(1);
    const s = (dx * Y - dy * X) / L, w = l(4), a = s > 0 ? l(2) : l(3), e = (X * dx + Y * dy) / L, c = cap || Math.min(a, w), U = s / a, V = (z - l(5)) / w, E = (bi === 0 && bt === 0) || (bi === n - 1 && bt === 1) ? e / c : 0;
    const g = Math.sqrt(U * U + V * V + E * E) + 1e-6, U2 = U / a, V2 = V / w, E2 = E / c;
    let d = ((g - 1) * g) / (Math.sqrt(U2 * U2 + V2 * V2 + E2 * E2) + 1e-6);
    if (ribs && d < 2) { const v = Math.cos(Math.PI * ribs[0] * (U * 0.5 + 0.5)); d += ribs[1] * v * v * v * v * Math.min(1, a / 3); }
    return d;
  };
  return Object.assign(f, { box: B });
};
/** Keep one side of a joint: past the plane through `p` (normal n) the form tucks in, and a ball keeps the bend round. */
const joint = (d: number, x: number, y: number, z: number, p: P2, nx: number, ny: number, r: number, w: number, q = 0.03, cap = 7) => {
  const X = x - p[0], Y = y - p[1], v = X * nx + Y * ny;
  return v <= 0 ? d : Math.min(Math.max(d + q * v * v, v - cap), Math.max(d, egg(X, Y, z, r, r, w)));
};
/** Drop faces of the newest part that always stay inside another one. Coordinates are the part's own. */
const trim = (k: Kit, inside: (x: number, y: number, z: number) => boolean) => {
  const node = k.data.nodes[k.data.nodes.length - 1], m = k.data.meshes[node.mesh], u = node.unit / 16, gone = new Uint8Array(m.pos.length / 4);
  for (let i = 0; i < gone.length; i++) gone[i] = inside(m.pos[i * 4] * u, m.pos[i * 4 + 1] * u, m.pos[i * 4 + 2] * u) ? 1 : 0;
  let n = 0;
  for (let i = 0; i < m.index.length; i += 3) {
    const a = m.index[i], b = m.index[i + 1], c = m.index[i + 2];
    if (gone[a] && gone[b] && gone[c]) continue;
    m.index[n++] = a; m.index[n++] = b; m.index[n++] = c;
  }
  k.data.faces -= m.count - n / 3;
  Object.assign(m, { count: n / 3, index: m.index.slice(0, n) });
};

// ---- the skeleton, in the standing pose ----------------------------------------------------------
// Whole multiples of 4 (trunk) and 2 (legs), so neighbouring parts share one voxel lattice when standing.
const BODY: P2 = [4, 84], LOIN: P2 = [-12, 92];
const S: P2 = [36, 80], E: P2 = [28, 66], K: P2 = [32, 34], F: P2 = [32, 12];
const H: P2 = [-36, 84], Q: P2 = [-28, 66], J: P2 = [-46, 42], G: P2 = [-46, 12];
const LEG = 12;
/** `cut`: where the neck leaves the trunk, at the withers and at the breast; it turns about `nape`. */
interface Carriage { neck: number[][]; cut: [P2, P2]; nape: P2; poll: P2; head: number }
const CARRY: Record<'charge' | 'proud' | 'arch', Carriage> = {
  // Thrust forward and low: a long lever of muscle.
  charge: { neck: [[22, 92, 17, 25, 15], [40, 98.5, 14.5, 20, 12.4], [57, 106.5, 12.5, 13.6, 9.6], [72, 113, 10, 9.6, 7.6], [84, 117.5, 7, 7, 6]], cut: [[27, 114], [58, 87]], nape: [44, 100], poll: [84, 117], head: -19 },
  // Arched and collected.
  proud: { neck: [[22, 92, 16, 25, 15], [35, 103, 15.5, 19.6, 12.6], [46, 118, 14, 13.6, 10], [56, 133, 11.4, 10, 8], [68, 143, 7.4, 7, 6]], cut: [[20, 113], [56, 91]], nape: [40, 100], poll: [69, 142], head: -54 },
  // Chin on the breast.
  arch: { neck: [[22, 92, 16, 25, 15], [35, 104, 16.4, 20, 13], [45, 121, 15.4, 15, 10.8], [53, 137, 13, 12, 8.8], [64, 148, 9.6, 9, 7.2], [74, 150.5, 7, 7, 6]], cut: [[20, 113], [56, 91]], nape: [40, 100], poll: [76, 149], head: -76 },
};

// ---- the skin ------------------------------------------------------------------------------------
const trunkBarrel = barrel([
  // x, top, bottom, widest, half width, top shape, bottom shape
  [-49, 100.5, 78, 89, 12, 0, 0], [-40, 105.5, 71, 89, 17, 0.1, 0], [-28, 108.6, 68, 87, 19, 0.1, 0], [-16, 108.4, 65, 85, 20, 0, 0], [-2, 106.6, 61.4, 83, 20.8, -0.12, 0.05],
  [10, 106.6, 59, 81, 20.4, -0.3, 0.05], [18, 108.6, 58.4, 80, 19.6, -0.5, 0], [26, 110.4, 59, 80, 18.8, -0.65, 0], [35, 108, 61, 80, 18, -0.5, 0], [46, 100, 66, 82, 16, -0.1, 0],
]);
/** Croup and buttock, one long muscle each side: from the loin it slopes to the tail set. */
const croup = loft([[-8, 94, 14, 12.5, 9, 9], [-22, 92.5, 17, 15.5, 11.4, 9.5], [-36, 90.4, 17.5, 15, 12, 9.4], [-47, 87.4, 14, 13, 10.6, 8]], 9);
const skinOf = (c: Carriage): Sdf => {
  const neck = loft(c.neck);
  return (x, y, z) => {
    const Z = Math.abs(z);
    let d = trunkBarrel(x, y, z);
    if (d < -12) return d;
    if (x < 0) {
      d = smin(d, croup(x, y, Z), 6);
      d = smin(d, egg(x + 21, y - 98, Z - 12.5, 7, 5.5, 6), 8); // point of the hip
    } else {
      d = smin(d, egg(x - 41, y - 81, Z - 8.5, 15.5, 16.5, 11.5), 7); // shoulder and breast
      d = smin(d, neck(x, y, z), 11);
    }
    return d;
  };
};
// Legs are drawn once, z = 0 through the bone and + to the outside.
const foreBone = loft([[35.5, 80, 11, 12, 9], [32, 71, 10.6, 11, 8.6], [29.4, 63, 9.2, 9.6, 7.8], [29.8, 54, 7.6, 7, 6.4], [31.2, 44, 4.9, 4.6, 4.5], [32, 38, 4.6, 3.9, 4.6], [32.2, 34, 4.9, 4, 5], [32, 29, 3.3, 2.6, 3.7], [32.4, 23, 2.4, 2.2, 2.7], [32.3, 16.5, 2.6, 2.6, 2.9], [32, 12.2, 3.7, 4.2, 4], [34.9, 8, 2.9, 3.2, 3.1], [36.4, 5, 3.3, 3.8, 3.8]]);
const hindBone = loft([[-35, 86, 17, 19, 10.5], [-33.5, 76, 16, 19.6, 10.6], [-30.4, 67, 12.4, 17.6, 9.4], [-32, 59.6, 8.8, 12.4, 7.6], [-37.4, 52, 5.8, 7, 5.6], [-42.8, 46.6, 4.2, 4, 4.4], [-45.8, 41.5, 4.7, 3.6, 4.7], [-46.6, 36, 4, 3, 4.1], [-46, 28, 2.6, 2.4, 2.9], [-45.7, 18, 2.7, 2.7, 3], [-46, 12.2, 3.8, 4.3, 4.1], [-43.3, 8, 3, 3.3, 3.2], [-41.8, 5, 3.4, 3.9, 3.9]]);
// The masses that stay put while a leg swings: round about the joint, crisp at the rim.
const foreLens = (x: number, y: number, z: number) => egg(x - S[0], y - S[1], z + 1, 14, 14, 11);
const hindLens = (x: number, y: number, z: number) => egg(x - H[0], y - H[1], z + 1, 18, 18, 11.5);
const foreSkin: Sdf = (x, y, z) => {
  let d = foreBone(x, y, z);
  if (y > 38) {
    d = smin(d, egg(x - 33.6, y - 60, z - 2, 5.6, 10.5, 5.8), 3); // extensors
    d = smin(d, egg(x - 26.6, y - 75, z - 0.5, 9.4, 9.6, 8.8), 3.5); // triceps
    d = smin(d, foreLens(x, y, z), 4);
  } else {
    d = smin(d, egg(x - 28, y - 35.4, z, 2.2, 2.8, 2.4), 1.8); // back of the knee
    d = smin(d, rod(x, y, z, [28.4, 33, 0], [28.6, 14, 0], 1.7, 1.8), 1); // tendon
  }
  return d;
};
const hindSkin: Sdf = (x, y, z) => {
  let d = hindBone(x, y, z);
  if (y > 34) {
    d = smin(d, egg(x + 25.6, y - 67, z, 8.5, 8.5, 7.8), 4); // stifle
    d = smin(d, egg(x + 31, y - 60, z - 1.6, 6, 9, 6), 3); // gaskin
    d = smin(d, rod(x, y, z, [-45, 61, 0], [-51.6, 47.6, 0], 3.4, 1.8), 2.6); // tendon to the point of the hock
    d = smin(d, rod(x, y, z, [-48, 41, 0], [-51.8, 47.6, 0], 2.8, 2.3), 2);
    d = smin(d, hindLens(x, y, z), 6);
  }
  if (y < 44) d = smin(d, rod(x, y, z, [-50.4, 40, 0], [-49.6, 14, 0], 1.9, 1.8), 1);
  return d;
};

export function horse(k: Kit, name: string, o: HorseOpts = {}): void {
  const { coat = PEARL, gait = 'stand', at, rot, scale, parent } = o, mane = o.mane || HAIR, n = (s: string) => `${name}.${s}`;
  const carry = CARRY[gait === 'charge' ? 'charge' : o.neck ?? 'proud'], skin = skinOf(carry);
  const dark = mix(coat[0], coat[1], 0.45), hoofC = mix(coat[0], 0x4a3d44, 0.45);
  const sock = mix(coat[2], coat[1], 0.35);
  /** The coat, in standing-pose coordinates so the colour runs on across every joint. */
  const hide = (x: number, y: number, z: number) => {
    // One flat coat, darkening once below the knee along a brushed edge.
    return y < 30 + 5 * noise(x / 3, z / 3) ? sock : coat[3];
  };

  k.pivot(name, { at, rot, scale, parent });
  const where = new Map<string, V3>([[name, [0, 0, 0]]]);
  /** A part drawn in standing-pose coordinates, turning about `p`. */
  const part = (id: string, up: string, p: P2, opt: NodeOpts & { res?: number; soft?: number }, draw: (c: Clay, coat: Paint) => void, z = 0, buried?: (x: number, y: number, z: number) => boolean) => {
    const q = where.get(up)!;
    where.set(n(id), [p[0], p[1], z]);
    k.clay(n(id), { group: name, soft: 3, ...opt, parent: up, at: [p[0] - q[0], p[1] - q[1], z - q[2]] }, (c) => c.at([-p[0], -p[1], -z], 0, () => draw(c, hide)));
    if (buried) trim(k, (x, y, zz) => buried(x + p[0], y + p[1], zz + z));
  };

  // ---- trunk: two halves that dive under each other at the loins, and a neck that dives into the chest
  const [cw, cb] = carry.cut, cl = len(sub(cb, cw)), nx = (cw[1] - cb[1]) / cl, ny = (cb[0] - cw[0]) / cl, nape = carry.nape;
  const along = (x: number, y: number) => (x - (cw[0] + cb[0]) / 2) * nx + (y - (cw[1] + cb[1]) / 2) * ny;
  const dive = (v: number, q = 0.02) => (v > 0 ? v * v * q : 0);
  const under = (x: number, y: number, z: number) => skin(x, y, z) < -1.5 || (x > 0 ? foreLens(x, y, Math.abs(z) - LEG) : hindLens(x, y, Math.abs(z) - LEG)) < -1.2;
  part('body', name, BODY, { res: 1 }, (c, p) => c.soft(5, () => c.shape([-24, 55, -24, 68, 118, 24], (x, y, z) => Math.max(skin(x, y, z) + dive(-12 - x) + dive(along(x, y)), -23 - x, along(x, y) - 12), p)), 0, under);
  part('rump', n('body'), LOIN, { res: 1 }, (c, p) => c.soft(5, () => c.shape([-60, 62, -24, 0, 112, 24], (x, y, z) => Math.max(skin(x, y, z) + dive(x + 12), x + 1), p)), 0, under);
  part('neck', n('body'), nape, { res: 1 }, (c, p) => c.soft(5, () => c.shape(gait === 'charge' ? [16, 76, -20, 94, 130, 20] : [12, 80, -20, 90, 168, 20], (x, y, z) => Math.max(skin(x, y, z) + dive(-along(x, y)), -12 - along(x, y)), p)), 0, under);

  // ---- head
  k.pivot(n('poll'), { group: name, parent: n('neck'), at: [carry.poll[0] - nape[0], carry.poll[1] - nape[1], 0], rot: [0, 0, carry.head] });
  headPart(k, name, coat, mane, dark, o.harness ?? 'none', gait === 'charge' ? { open: 6, ears: 62 } : { open: gait === 'rear' ? 7 : 0, ears: carry === CARRY.arch ? 40 : 12 }, o.tack, o);

  // ---- hair
  const charge = gait === 'charge', wind = o.wind ?? (charge ? 6 : 2), P0 = carry.poll;
  if (o.mane !== false) k.clay(n('mane'), { group: name, parent: n('neck'), res: 1.1, soft: 1, wave: { from: [0, 8, 0], along: [-26, 22, 0], amp: [1.5, 6.5, 2.4], cycles: wind, waves: 0.7 } }, (c) => c.at([-nape[0], -nape[1], 0], 0, () => {
    const N = 7, locks: number[][] = [];
    if (charge) {
      for (let i = 0; i < N; i++) {
        const u = i / (N - 1), x = 30 + (P0[0] - 34) * u, y = 108.5 + (P0[1] - 104) * u ** 0.8;
        locks.push([x, y, 26 + 9 * noise(i * 3.1, 2), 7 + 5 * noise(i * 2.3, 7), (i % 3 - 1) * 4, [3, 1, 2][i % 3]]);
      }
      flames(c, locks, mane);
      return;
    }
    // Standing or pacing: it lies on both sides of the neck in long flat locks, combed back and down from the crest.
    const crest = (u: number): P2 => { const K = carry.neck, q = 0.7 + u * (K.length - 1.75), a = Math.floor(q), f = q - a, A = K[a], B = K[Math.min(K.length - 1, a + 1)], d = sub([B[0], B[1]], [A[0], A[1]]), l = len(d), R = A[2] + (B[2] - A[2]) * f; return [A[0] + d[0] * f - (d[1] / l) * R, A[1] + d[1] * f + (d[0] / l) * R]; };
    const side = (x: number, y: number) => { let z = 17; while (z > 0.5 && skin(x, y, z) > 1.1) z -= 0.4; return z; };
    for (const s of [1, -1]) for (let i = 0; i < 11; i++) {
      const u = i / 10, [x, y] = crest(u), L = 25 + 9 * noise(i * 2.7, s + 4) - 9 * u, lean = 0.5 + 0.25 * noise(i * 1.9, s), p = (d: number, back: number): V3 => { const X = x + 3 - back * L * lean * 0.5 + d * L * 0.2, Y = y - d * L; return [X, Y, s * side(X, Y)]; };
      c.tube([[x + 2, y - 1.4, s * 0.6], p(0.22, 0.1), p(0.6, 0.55), p(0.86, 0.6), [p(1.05, 1.1)[0], p(1.05, 1.1)[1], p(0.95, 0.9)[2]]], [2.6, 3.6, 3.2, 1.9, 0.3], mane[[3, 1, 2, 3, 2][i % 5]], 0.5);
    }
  }));
  if (o.tail !== false) k.clay(n('tail'), { group: name, parent: n('rump'), at: [-50 - LOIN[0], 97 - LOIN[1], 0], res: 1.1, soft: 1, wave: { from: [0, 0, 0], along: charge ? [-62, 4, 0] : [-12, -60, 0], amp: [2, 11, 5], cycles: wind, waves: 0.8 } }, (c) => c.soft(1.5, () => {
    for (const [z, l, lift, tone] of [[0, 66, 0, 2], [-3.4, 56, -7, 1], [3.4, 60, 6, 3], [1.5, 50, -12, 1], [-1.5, 54, 11, 3]]) c.tube(charge
      ? [[3, 1, 0], [-10, 6 + lift * 0.2, z], [-l * 0.5, 6 + lift * 0.7, z * 1.4], [-l * 0.8, 1 + lift, z * 1.5], [-l, 5 + lift * 1.5, z]]
      : [[3, 1, 0], [-8, 1, z * 0.6], [-13 - lift * 0.3, -18, z], [-12 - lift * 0.4, -l * 0.7, z * 1.4], [-15 - lift * 0.4, -l, z]], [3, 4.6, 5, 3.4, 0.4], mane[tone]);
  }));
  if (o.harness && o.harness !== 'none') tack(k, name, skin, carry, o.harness, o.tack, o.saddle !== false);

  // ---- legs
  const hoof = (c: Clay, toe: number, z0: number) => {
    // A cut cone, longer at the toe.
    const s: Sdf = (x, y, z) => { const v = clamp(y / 7), cx = toe - 6.2 - 2.6 * v, rx = 7 - 2.6 * v, rz = 5.6 - 1.5 * v; return Math.max(egg(x - cx, 0, z - z0, rx, 9, rz) * 0.9, -y, y - 7 - (x - cx) * 0.22); };
    c.gloss(() => c.shape([toe - 14, 0, z0 - 6, toe + 1, 9, z0 + 6], s, hoofC));
    c.soft(1.4, () => c.shape([toe - 14, 4, z0 - 6, toe, 9, z0 + 6], (x, y, z) => egg(x - (toe - 8.9), y - 7 - (x - toe + 8.9) * 0.22, z - z0, 5, 1.5, 4.6), dark));
  };
  for (const [side, s] of [['r', 1], ['l', -1]] as const) {
    const zl = LEG * s;
    const leg = (id: string, up: string, p: P2, res: number, box: number[], f: Sdf, hidden: (x: number, y: number, z: number) => boolean, more?: (c: Clay) => void) =>
      part(id + side, n(up), p, { res }, (c, coat) => { c.soft(2, () => c.shape([box[0], box[1], zl - 14, box[2], box[3], zl + 14], (x, y, z) => f(x, y, (z - zl) * s), coat)); more?.(c); }, zl, (x, y, z) => hidden(x, y, (z - zl) * s));
    // Buried in the trunk however the leg swings.
    const buried = (p: P2, x: number, y: number, z: number) => [-40, -15, 15, 40].every((a) => { const q = add(p, spin(sub([x, y], p), a)); return skin(q[0], q[1], (z + LEG) * s) < -1.2; });
    const core = (x: number, y: number, z: number, p: P2, r: number, w: number) => egg(x - p[0], y - p[1], z, r, r, w) < -0.9;
    leg('f1', 'body', S, 1, [16, 55, 54, 98], (x, y, z) => joint(foreSkin(x, y, z), x, y, z, E, 0, -1, 8.4, 7.2), (x, y, z) => core(x, y, z, E, 8.4, 7.2) || buried(S, x, y, z));
    leg('f2', `f1${side}`, E, 1.25, [16, 26, 44, 76], (x, y, z) => joint(joint(foreSkin(x, y, z), x, y, z, E, 0, 1, 8.4, 7.2), x, y, z, K, 0, -1, 4.6, 4.7, 0.06, 5), (x, y, z) => core(x, y, z, E, 8.4, 7.2) || core(x, y, z, K, 4.6, 4.7));
    leg('f3', `f2${side}`, K, 1.25, [24, 5, 40, 42], (x, y, z) => joint(joint(foreSkin(x, y, z), x, y, z, K, 0, 1, 4.6, 4.7, 0.06, 5), x, y, z, F, 0, -1, 3.9, 3.9, 0.08, 4), (x, y, z) => core(x, y, z, K, 4.6, 4.7) || core(x, y, z, F, 3.9, 3.9));
    leg('f4', `f3${side}`, F, 1.25, [24, 0, 48, 18], (x, y, z) => joint(foreSkin(x, y, z), x, y, z, F, 0, 1, 3.9, 3.9, 0.08, 4), (x, y, z) => core(x, y, z, F, 3.9, 3.9), (c) => hoof(c, 44.6, zl));
    leg('h1', 'rump', H, 1, [-60, 50, -10, 108], (x, y, z) => joint(hindSkin(x, y, z), x, y, z, Q, -0.36, -0.93, 9.4, 7.8, 0.02, 9), (x, y, z) => core(x, y, z, Q, 9.4, 7.8) || buried(H, x, y, z));
    leg('h2', `h1${side}`, Q, 1.25, [-56, 34, -14, 78], (x, y, z) => joint(joint(hindSkin(x, y, z), x, y, z, Q, 0.36, 0.93, 9.4, 7.8, 0.02, 9), x, y, z, J, -0.3, -0.95, 4.4, 4.5, 0.06, 5), (x, y, z) => core(x, y, z, Q, 9.4, 7.8) || core(x, y, z, J, 4.4, 4.5));
    leg('h3', `h2${side}`, J, 1.25, [-56, 5, -36, 54], (x, y, z) => joint(joint(hindSkin(x, y, z), x, y, z, J, 0.3, 0.95, 4.4, 4.5, 0.06, 5), x, y, z, G, 0, -1, 4, 4, 0.08, 4), (x, y, z) => core(x, y, z, J, 4.4, 4.5) || core(x, y, z, G, 4, 4));
    leg('h4', `h3${side}`, G, 1.25, [-54, 0, -30, 18], (x, y, z) => joint(hindSkin(x, y, z), x, y, z, G, 0, 1, 4, 4, 0.08, 4), (x, y, z) => core(x, y, z, G, 4, 4), (c) => hoof(c, -33.6, zl));
  }
  k.pivot(n('seat'), { parent: n('body'), at: [2 - BODY[0], 104 - BODY[1], 0] });
}

// Drawn along +x from the poll, brow up. A deep wedge: the cheek is twice the muzzle.
const skull = barrel([
  // x, brow, mouth line, widest, half width, top shape, bottom shape
  [-5, 5.6, -5, 1, 4.4, 0, 0], [0, 8.4, -7, 2, 6.2, 0, 0], [6, 9.7, -7, 3, 7.4, 0.15, 0], [11.5, 9.5, -6.6, 3, 7.7, 0.25, 0], [17, 8.1, -5.8, 2, 6, 0.3, 0.1],
  [23, 6.4, -5, 1, 4.7, 0.3, 0.2], [29, 6.2, -5, 0.4, 4.8, 0.2, 0.2], [34, 6.2, -5.4, 0.2, 5.4, 0.2, 0.2], [38, 5.4, -5.6, -0.2, 5.4, 0.2, 0.2], [41, 3.4, -4.8, -0.6, 4.4, 0.1, 0.1],
]);
const mandible = barrel([[12, -4, -13.6, -8.6, 4.2, 0, 0], [18, -4, -11.2, -7.4, 3.6, 0, 0], [24, -4, -10.8, -6.6, 4, 0, 0], [30, -4, -10.6, -6.4, 4, 0, 0.1], [34.5, -4, -11.2, -6.8, 4.2, 0, 0], [37.4, -4.6, -10.2, -6.8, 3.4, 0, 0]]);
const HINGE: P2 = [6, -5];
const headSkin = (open: number): Sdf => {
  const c = Math.cos(open * RAD), s = Math.sin(open * RAD);
  return (x, y, z) => {
    const Z = Math.abs(z), X = x - HINGE[0], Y = y - HINGE[1];
    let d = skull(x, y, z);
    d = smin(d, egg(x - 12.6, y - 4.4, Z - 5.8, 4.8, 3.4, 2.5), 2); // orbit
    d = smin(d, rod(x, y, Z, [9, 7.4, 6], [16.6, 6.4, 5.8], 1.5, 1), 1.6); // brow bone
    d = smin(d, rod(x, y, Z, [13, -0.4, 6.2], [24, -1.6, 4.2], 1.3, 0.7), 1.8); // cheek crest
    d = smin(d, egg(x - 37.2, y - 1, Z - 3.4, 3.7, 3, 2.2), 1.6); // nostril
    const jaw = smin(mandible(X * c - Y * s + HINGE[0], X * s + Y * c + HINGE[1], z), egg(x - 6.6, y + 4.6, Z - 3.9, 10.4, 10.6, 3.6), 2);
    return smin(d, jaw, x > 24 ? 0.6 : 1.8);
  };
};

function headPart(k: Kit, name: string, coat: Ramp, mane: Ramp, dark: number, harness: NonNullable<HorseOpts['harness']>, o: { open: number; ears: number }, tk: Tack = {}, look: Pick<HorseOpts, 'forelock' | 'lips'> = {}): void {
  const f = headSkin(o.open), n = (s: string) => `${name}.${s}`, base = { group: name };
  const c0 = (x: number) => (x > 34 ? mix(coat[2], dark, 0.45) : coat[3]);
  k.clay(n('head'), { ...base, parent: n('poll'), res: 1.6, soft: 2 }, (c) => {
    c.soft(3, () => c.shape([-8, -17, -10, 43, 13, 10], f, c0));
    c.soft(0.8, () => c.cut(() => { for (const s of [1, -1]) c.at([37.8, 1, 5.6 * s], [0, 0, 24], () => c.ball(0, 0, 0, [2.3, 1.3, 1.7], 0)); }));
    c.tint(() => { for (const s of [1, -1]) c.at([37.8, 1, 5.2 * s], [0, 0, 24], () => c.ball(0, 0, 0, [2.6, 1.6, 2], 0x3a1a2a)); });
    // Between the lips: the dark of the mouth and a row of teeth.
    c.ball(29, -5.6, 0, [8, 2.4, 3.6], (_x, y) => (y > -4.6 ? 0xf6ecd4 : 0x7c2434));
    if (look.lips) c.tint(() => c.ball(29, -5.6, 0, [8.7, 3.1, 4.3], c0));
    if (harness !== 'none') {
      const strap = tk.bridle ?? tk.strap ?? STRAP, wide = tk.bridle ? 1.9 : 1.3;
      // Straps are a second skin a little proud of the head.
      const belt = (box: number[], on: (x: number, y: number, z: number) => number, paint: Paint) => c.shape([box[0], box[1], -11, box[2], box[3], 11], (x, y, z) => Math.max(f(x, y, z) - 1.3, on(x, y, z)), paint);
      belt([21, -14, 27, 10], (x) => Math.abs(x - 24) - wide, strap);
      belt([-2, -14, 6, 13], (x, y) => Math.abs(x - 2 - (y + 4) * -0.12) - wide, strap);
      belt([2, 2, 26, 8], (x, y) => Math.abs(y - 2.4 + (x - 3) * 0.12) - 1.1, strap);
      // A red heart where the straps cross, and the ring of the bit.
      c.mirrorZ(() => { if (tk.heart !== 0) c.at([3, 2.6, 7.4], [0, 0, 20], () => c.prism([[0, -3.8], [3.2, 0.2], [2.6, 2.6], [1, 2.8], [0, 1.6], [-1, 2.8], [-2.6, 2.6], [-3.2, 0.2]], 'z', -1.6, 1.2, tk.heart ?? 0xc4283a, 0.3)); c.ring(33.6, -5.6, 5.6, 2, 0.6, 'z', strap); });
    }
    // Eye: an almond under a dark lash, a sliver of white at the back.
    for (const s of [1, -1]) c.at([12.8, 4, 8 * s], [0, 6 * s, -12], () => {
      c.gloss(() => c.ball(1.1, 0.5, 1.35 * s, 0.75, 0xffffff));
      c.tint(() => c.shape([-3.6, -1.6, -2, 3.4, 2.4, 2], (x, y, z) => Math.max(Math.hypot(x / 3.2, y / 1.5, z / 1.8) - 1, -0.4), (x, y) => (y > 0.75 - Math.abs(x) * 0.12 ? 0x2c1a2a : x < -1.5 ? 0xffffff : 0x2c1a2a)));
    });
  });
  for (const [side, s] of [['r', 1], ['l', -1]] as const) k.clay(n(`ear${side}`), { ...base, parent: n('poll'), at: [0.6, 7.6, 3.9 * s], rot: [18 * s, -14 * s, o.ears], res: 1.5, soft: 1 }, (c) => {
    // A curled leaf, open to the front and outside.
    const leaf: Sdf = (x, y, z) => { const u = clamp(y / 10.5), r = 2.5 * Math.sqrt(Math.sin(Math.PI * Math.min(1, 0.2 + u * 0.8))) * (1 - u * 0.35); return Math.max(Math.sqrt(x * x + z * z) - r, y - 10.5, -1 - y) * 0.75; };
    c.shape([-3.2, -1, -3.2, 3.2, 10.6, 3.2], (x, y, z) => Math.max(leaf(x, y, z), -(leaf((x - 1) * 1.35, y * 1.05 - 0.6, z * 1.35) + 0.2)), (x, _y, z) => (Math.hypot(x - 0.9, z) < 2 && x > -0.6 ? mix(coat[1], 0xb98a8c, 0.4) : coat[2]));
  });
  // Forelock, blown back between the ears, or lying on the forehead.
  const locks: [number, V3[]][] = look.forelock
    ? [[-2, 15], [0, 19], [2, 13]].map(([z, l]) => [z, [[-2, 9, z * 0.8], [4, 10.6, z * 1.2], [l * 0.62, 10.4, z * 1.5], [l, 7.4 + (19 - l) * 0.25, z * 1.2]]])
    : [[-2, 14], [0, 19], [2, 12]].map(([z, l]) => [z, [[8, 9, z], [1, 10.6, z * 1.3], [-l * 0.5, 10, z * 1.6], [-l * 0.9, 7 + l * 0.12, z * 1.2]]]);
  k.clay(n('lock'), { ...base, parent: n('poll'), res: 1.5, soft: 1 }, (c) => c.soft(1, () => { for (const [z, line] of locks) c.tube(line, [look.forelock ? 1.4 : 1.6, 2.2, 1.8, 0.3], z ? mane[1] : mane[3]); }));
}

/** Hair in flame-shaped locks that stream toward −x. Each: root, length, lift, z, tone. */
const flames = (c: Clay, locks: readonly (readonly number[])[], ramp: Ramp) => c.soft(0.8, () => {
  for (const [x, y, l, up, z, tone] of locks) c.tube([[x, y, z * 0.4], [x - l * 0.28, y + up * 0.7, z * 0.8], [x - l * 0.62, y + up * 0.72, z], [x - l, y + up * 1.5, z * 1.1]], [3.4, 4.8, 3.4, 0.3], ramp[tone]);
});


function tack(k: Kit, name: string, skin: Sdf, carry: Carriage, style: 'swords' | 'plain', tk: Tack = {}, saddle = true): void {
  const { nape, poll } = carry;
  const n = (s: string) => `${name}.${s}`, base = { group: name, soft: 0.8, res: 1.3 }, rich = style === 'swords';
  const cloth = tk.rim ?? 0x8fcbe0, strap = tk.strap ?? (rich ? STRAP : 0x5a3424), red = 0xc4283a, dark = tk.saddle ?? 0x2b2f42, low = tk.low ?? 84;
  // The shoulder swells out past the trunk; cloth has to lie over both.
  const over: Sdf = (x, y, z) => Math.min(skin(x, y, z), x > 0 ? foreLens(x, y, Math.abs(z) - LEG) : 99);
  const body = (id: string, draw: (c: Clay) => void) => { k.clay(n(id), { ...base, parent: n('body') }, (c) => c.at([-BODY[0], -BODY[1], 0], 0, () => draw(c))); trim(k, (x, y, z) => over(x + BODY[0], y + BODY[1], z) < 0.4); };
  if (rich) body('breast', (c) => {
    // A pale blue band across the breast, sewn with butterflies, red tongues of cloth hanging from it.
    const mid = (x: number) => 78 + (x - 40) * 0.1 + ((x - 40) / 22) ** 2 * 5;
    c.shape([12, 56, -28, 64, 104, 28], (x, y, z) => Math.max(over(x, y, z) - 2.4, Math.abs(y - mid(x)) - 7, 14 - x), cloth);
    const out = (x: number, y: number) => { let z = 30; while (z > 2 && over(x, y, z) > 2.2) z -= 0.4; return z; };
    for (const s of [1, -1]) {
      for (const x of [53, 40, 27]) {
        const y = mid(x), z = out(x, y), turn = Math.atan2(over(x + 1, y, z) - over(x - 1, y, z), over(x, y, z + 1) - over(x, y, z - 1)) / RAD;
        // Two pairs of wings and a dark body, cut flat.
        c.at([x, y, z * s], [0, turn * s, 0], () => {
          for (const e of [1, -1]) c.prism([[0.4 * e, 0.6], [4.6 * e, 4.8], [5.4 * e, 1.2], [2 * e, -0.4], [4 * e, -4.2], [0.6 * e, -2.6]], 'z', -1.4, 1.4, 0xf4d23c, 0.2);
          c.limb([0, -3.2, 0.7 * s], [0, 3.4, 0.7 * s], 0.7, 0.7, dark);
        });
      }
      for (const x of [46.5, 33.5]) { const y = mid(x) - 6.6, z = out(x, y) - 0.4; c.at([x, y, z * s], 0, () => c.prism([[-3.4, 1], [3.4, 1], [2.4, -5], [-1.6, -9.5]], 'z', -1, 1.2, red, 0.2)); }
    }
  });
  if (saddle) body('saddle', (c) => {
    // A plain dark saddle with a pale rim, and a triple girth.
    const edge = (x: number, y: number) => Math.max(Math.abs(x + 2) - 15 + Math.max(0, 92 - y) * 0.45 - (tk.low ? 5 : 0), low - y + (tk.low ? ((x + 2) / 15) ** 2 * 9 : 0));
    c.shape([-24, 60, -28, 22, 116, 28], (x, y, z) => Math.max(over(x, y, z) - 2.2, edge(x, y)), (x, y) => (edge(x, y) > -2.4 && y < 104 ? cloth : dark));
    c.soft(1.5, () => { c.plate([[104, 5, 8], [113, 3, 6]], dark, { n: 6 }); c.at([-17, 104, 0], [0, 0, 14], () => c.plate([[0, 4, 9], [10, 2, 7]], dark, { n: 6 })); });
    if (tk.breast) c.shape([12, 60, -28, 66, 104, 28], (x, y, z) => Math.max(over(x, y, z) - 1.4, Math.abs(y - 84 + (x - 14) * 0.12) - 1.7, 13 - x), strap);
    for (const x of tk.low ? [2] : [-9, -2, 5]) c.shape([x - 2, 54, -28, x + 2, 92, 28], (a, y, z) => Math.max(over(a, y, z) - 1, Math.abs(a - x) - 1.5), strap);
  });
  // Reins: one plain, one broad and scalloped, from the bit along the neck to the rider's hand.
  k.clay(n('reins'), { ...base, parent: n('neck') }, (c) => c.at([-nape[0], -nape[1], 0], 0, () => {
    for (const s of [1, -1]) {
      const bit = add(poll, spin([33.6, -5.6], carry.head)), under = add(poll, spin([12, -17], carry.head)), high = carry !== CARRY.charge;
      const way = (d: number, w: number): V3[] => (high ? [[bit[0] - 1, bit[1] - d * 0.5, (5.4 + w * 0.3) * s], [(bit[0] + 58) / 2, 106 - d, (8 + w) * s], [48, 104 - d, (14.5 + w) * s], [34, 110 - d * 0.6, (12.5 + w) * s], [22, 117, 5 * s]] : [[bit[0], bit[1] - d * 0.4, (6 + w * 0.3) * s], [under[0] - 6, under[1] - d, (9.5 + w) * s], [54, 101 - d, (13.5 + w) * s], [32, 110 - d * 0.7, (12 + w) * s], [22, 117 - d * 0.3, 6 * s]]);
      c.tube(way(0, 0), 1, strap);
      if (tk.rein) {
        // A broad band round the root of the neck, from the breast up to the rider's hand; its two halves meet in front.
        const R = tk.rein, band = facet((u, v) => { const x = 62 - 46 * v, y = 98 + 14 * v ** 0.8 - (u - 0.5) * 11; let z = 24; while (z > 0.2 && over(x, y, z) > 1.3) z -= 0.3; return [x, y, z * s]; }, 1, 9);
        c.sheet(band, 1.3, typeof R === 'number' ? R : (u, v) => R(u, v));
        continue;
      }
      if (!rich) continue;
      const P = way(7, 2.4);
      c.sheet((u, v) => { const q = curve(P, v * 4); return [q[0] - (u - 0.5) * 2, q[1] + (u - 0.5) * 6.5, q[2]]; }, (u, v) => (u < 0.42 - 0.42 * Math.abs(Math.sin(v * 31)) ? 0 : 1.2), strap);
    }
  }));
}

// ---- motion ----------------------------------------------------------------------------------------
const spin = (p: P2, a: number): P2 => { const c = Math.cos(a * RAD), s = Math.sin(a * RAD); return [p[0] * c - p[1] * s, p[0] * s + p[1] * c]; };
const sub = (a: P2, b: P2): P2 => [a[0] - b[0], a[1] - b[1]], add = (a: P2, b: P2): P2 => [a[0] + b[0], a[1] + b[1]];
const ang = (p: P2) => Math.atan2(p[1], p[0]) / RAD, len = (p: P2) => Math.hypot(p[0], p[1]);
const wrap = (a: number) => ((((a + 180) % 360) + 360) % 360) - 180;
/** A closed curve through keys [phase, …values]. */
const cycle = (keys: readonly (readonly number[])[]) => {
  const n = keys.length, m = keys[0].length - 1, at = (i: number) => { const q = Math.floor(i / n), k = keys[i - q * n]; return { t: k[0] + q, k }; };
  return (t: number): number[] => {
    const u = ((t % 1) + 1) % 1;
    let i = n - 1;
    while (i >= 0 && keys[i][0] > u) i--;
    const [A, B, C, D] = [at(i - 1 + 0), at(i), at(i + 1), at(i + 2)], h = C.t - B.t, f = (u - B.t) / h;
    return Array.from({ length: m }, (_, j) => {
      const a = B.k[j + 1], b = C.k[j + 1], ta = (b - A.k[j + 1]) / (C.t - A.t), tb = (D.k[j + 1] - a) / (D.t - B.t), f2 = f * f, f3 = f2 * f;
      return (2 * f3 - 3 * f2 + 1) * a + (f3 - 2 * f2 + f) * h * ta + (3 * f2 - 2 * f3) * b + (f3 - f2) * h * tb;
    });
  };
};
/** Shoulder, elbow and knee that bring the front fetlock to `T` (in the trunk's standing frame). `reach` slides the shoulder blade. */
const foreleg = (T: P2): { a: number[]; reach: number } => {
  const lean = clamp((T[0] - F[0]) / 60, -1, 1), reach = 5 * lean, s: P2 = [S[0] + reach, S[1] + Math.abs(lean) * 1];
  const a1 = clamp(lean * 34 + clamp((T[1] - 12) / 40) * 10, -26, 42), e = add(s, spin(sub(E, S), a1));
  const L1 = len(sub(K, E)), L2 = len(sub(F, K)), v = sub(T, e), d = Math.min(len(v), (L1 + L2) * 0.997), dir = ang(v);
  const A = Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1)) / RAD, kn = add(e, spin([L1, 0], dir + A)), f = add(e, spin([d, 0], dir));
  const g1 = wrap(ang(sub(kn, e)) - ang(sub(K, E))), g2 = wrap(ang(sub(f, kn)) - ang(sub(F, K)));
  return { a: [a1, g1 - a1, g2 - g1], reach };
};
/** Hip, stifle and hock for the hind fetlock at `T` (in the pelvis' standing frame). Stifle and hock fold as one. */
const hindleg = (T: P2): number[] => {
  const t = sub(Q, H), g = sub(J, Q), c = sub(G, J), v = sub(T, H), d = len(v);
  const end = (f: number) => add(add(t, spin(g, -f)), spin(c, 0.05 * f));
  let lo = -34, hi = 95;
  for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; if (len(end(m)) > d) lo = m; else hi = m; }
  const f = (lo + hi) / 2, a = wrap(ang(v) - ang(end(f)));
  return [a, -f, 1.05 * f];
};

// Fetlock paths over the ground: phase from touchdown, x from where it stands, height, hoof angle.
const GALLOP_F = cycle([[0, 50, 13, 6], [0.06, 28, 11.5, 0], [0.12, 2, 11, 0], [0.18, -22, 12.5, -10], [0.235, -42, 19, -52], [0.3, -52, 33, -95], [0.4, -34, 50, -128], [0.52, 2, 58, -120], [0.64, 40, 58, -70], [0.76, 66, 50, -20], [0.87, 74, 36, 4], [0.95, 64, 21, 10]]);
const GALLOP_H = cycle([[0, 40, 14, 6], [0.06, 20, 12, 0], [0.12, -4, 11.5, 0], [0.18, -28, 14, -18], [0.24, -48, 22, -52], [0.31, -58, 36, -88], [0.42, -44, 50, -105], [0.55, -4, 48, -80], [0.68, 32, 38, -42], [0.8, 54, 30, -8], [0.92, 54, 20, 10]]);

// The parade step: long on the ground, then the knee comes up to the breast and hangs there.
const STEP_F = cycle([[0, 21, 12, 4], [0.15, 9, 11.6, 0], [0.3, -3, 11.6, 0], [0.45, -15, 12, -6], [0.55, -21, 16, -34], [0.63, -14, 31, -88], [0.71, 3, 46, -112], [0.8, 14, 50, -100], [0.9, 25, 32, -30]]);
const STEP_H = cycle([[0, 20, 12, 0], [0.15, 9, 11.8, 0], [0.3, -4, 11.8, 0], [0.45, -17, 12, -6], [0.56, -25, 18, -34], [0.67, -14, 30, -56], [0.79, 5, 30, -40], [0.9, 19, 20, -8]]);

/** Animate the horse. Call from tick(). `strides` = whole strides per loop. */
export function rideHorse(r: Rig, name: string, t: number, gait: Gait, o: { strides?: number; /** How far each step of a walk goes: 1 whole, 0 on the spot. */ step?: number } = {}): void {
  const n = (s: string) => `${name}.${s}`, st = o.strides ?? (gait === 'charge' ? 6 : 3), u = t * st;
  let by = 0, bx = 0, pitch = 0, loin = 0, feet: { T: P2; a: number }[]; // r fore, l fore, r hind, l hind
  if (gait === 'charge') {
    by = 3 + 6.5 * osc(u, 1, 0.25 - 0.82) - 1 * osc(u, 2, 0.1);
    pitch = 7.5 * osc(u, 1, 0.25 - 0.14);
    loin = 12 * osc(u, 1, 0.25 - 0.86);
    const f = (c: (t: number) => number[], p: number, b: P2) => { const [x, y, a] = c(u - p); return { T: [b[0] + x, y] as P2, a }; };
    feet = [f(GALLOP_F, 0.47, F), f(GALLOP_F, 0.38, F), f(GALLOP_H, 0.07, G), f(GALLOP_H, 0, G)];
    r.turn(n('neck'), 0, 0, -0.75 * pitch - 6.5 * osc(u, 1, 0.25 - 0.4));
    r.turn(n('poll'), 0, 0, -0.2 * pitch + 6 * osc(u, 1, 0.25 - 0.32));
  } else if (gait === 'walk') {
    // On the spot the legs work in diagonal pairs, as in a school of riding; going forward, one after the other.
    const step = o.step ?? 1, spot = step < 0.3, f = (c: (t: number) => number[], p: number, b: P2) => { const [x, y, a] = c(u - p); return { T: [b[0] + x * step + (1 - step) * clamp((y - 12) / 38) * 7, y] as P2, a }; };
    feet = [f(STEP_F, spot ? 0 : 0.75, F), f(STEP_F, spot ? 0.5 : 0.25, F), f(STEP_H, spot ? 0.52 : 0.5, G), f(STEP_H, spot ? 0.02 : 0, G)];
    by = 1.6 * osc(u, 2, spot ? 0.4 : 0.1); pitch = 1.1 * osc(u, 2, 0.3); loin = 1.6 * osc(u, 2, 0.05);
    r.turn(n('neck'), 0, 0, 2.4 * osc(u, 2, 0.2) - pitch); r.turn(n('poll'), 0, 0, 3 * osc(u, 2, 0.05));
  } else if (gait === 'rear') {
    pitch = 36 + 4 * osc(u, 1); loin = -12 - 3 * osc(u, 1, 0.1); bx = -13 - 1.5 * osc(u, 1); by = 21 + 1.6 * osc(u, 1);
    const paw = (p: number) => { const q = 0.5 + 0.5 * osc(u, 2, p), T: P2 = [44 + 12 * q, 36 + 14 * q]; return { T: add([bx, by], add(BODY, spin(sub(T, BODY), pitch))), a: pitch - 62 - 26 * q }; };
    feet = [paw(0), paw(0.42), { T: add(G, [15, 0]), a: 0 }, { T: add(G, [3, 0]), a: 0 }];
    r.turn(n('neck'), 0, 0, -16 + 4 * osc(u, 1, 0.3)); r.turn(n('poll'), 0, 0, -10 + 5 * osc(u, 2, 0.2));
  } else {
    feet = [{ T: F, a: 0 }, { T: F, a: 0 }, { T: G, a: 0 }, { T: G, a: 0 }];
  }
  r.move(n('body'), bx, by); r.turn(n('body'), 0, 0, pitch); r.turn(n('rump'), 0, 0, loin);
  const inBody = (p: P2) => add(BODY, spin(sub(sub(p, [bx, by]), BODY), -pitch)), inRump = (p: P2) => add(LOIN, spin(sub(inBody(p), LOIN), -loin));
  feet.forEach(({ T, a }, i) => {
    const side = i % 2 ? 'l' : 'r';
    if (i < 2) {
      const { a: q, reach } = foreleg(inBody(T));
      r.move(n(`f1${side}`), reach, Math.abs(reach) * 0.2);
      q.forEach((v, j) => r.turn(n(`f${j + 1}${side}`), 0, 0, v)); r.turn(n(`f4${side}`), 0, 0, a - pitch - q[0] - q[1] - q[2]);
    } else {
      const q = hindleg(inRump(T));
      q.forEach((v, j) => r.turn(n(`h${j + 1}${side}`), 0, 0, v)); r.turn(n(`h4${side}`), 0, 0, a - pitch - loin - q[0] - q[1] - q[2]);
    }
  });
}

// ---- studio ------------------------------------------------------------------------------------------
const stage = (k: Kit) => {
  k.world({ eye: [120, 100, 520], at: [6, 74, 0], fit: [220, 180] });
  k.sky({ stops: [[-0.2, 0xb9c4c4], [0.02, 0xe4dcc8], [0.14, 0xb9ccd0], [0.34, 0x7fa9bf], [0.7, 0x44789a], [1, 0x2c5a80]] });
  k.light({ dir: [-0.35, 0.75, 0.6], tones: 'day', area: { r: 170, at: [0, 60, 0] }, fog: { color: 0xe4dcc8, near: 1000, far: 1900, max: 0.8 } });
  k.land({ rect: [-420, -420, 420, 420], cell: 10, texel: 1.5, color: (x, z) => mix(0xb89a6c, 0xd2b684, Math.round(noise(x / 34, z / 20) * 6) / 6) });
};
export const studio = defineScene({ loop: 6, build(k) { stage(k); horse(k, 'h', { gait: 'stand' }); }, tick: (r, t) => rideHorse(r, 'h', t, 'stand'), audio: { layers: [] } });
export const charging = defineScene({ loop: 6, build(k) { stage(k); horse(k, 'h', { gait: 'charge', harness: 'swords' }); }, tick: (r, t) => rideHorse(r, 'h', t, 'charge', { strides: 1 }), audio: { layers: [] } });
const DEATH: Tack = { strap: 0x2a2632, bridle: 0x2a2632, saddle: 0xc0606c, rim: 0x2a2632, heart: 0, low: 72, breast: true, rein: 0x2a2632 };
export const walking = defineScene({ loop: 4, build(k) { stage(k); horse(k, 'h', { gait: 'walk', harness: 'plain', neck: 'arch', tack: DEATH }); }, tick: (r, t) => rideHorse(r, 'h', t + 0.78, 'walk', { strides: 1, step: 0 }), audio: { layers: [] } });
export const rearing = defineScene({ loop: 4, build(k) { stage(k); horse(k, 'h', { gait: 'rear', harness: 'plain' }); }, tick: (r, t) => rideHorse(r, 'h', t, 'rear', { strides: 1 }), audio: { layers: [] } });
