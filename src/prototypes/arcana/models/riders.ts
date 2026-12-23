/**
 * What the riders of the deck share beyond `horse.ts` and `knight.ts`: an open helm in Smith's own shape (round skull, visor pushed up, a guard over
 * the neck), slimmer plate for the arms with cops and drawn bands, a young face for profile and front, and the way into the saddle.
 *
 *   fitting(k, { 'k.helm': false, 'h.mane': 0.8, 'h.rump': (c) => … })
 *       The same kit; of the models built through it, some parts are left out (false), made coarser (a number = res) or get something more (a function: drawn
 *       after the part, in its own frame; use `c.tint` for harness, streaks, patches). Parts left out must not be moved in `tick`.
 *   STOCK('k')                        The parts of knight() that the ones below replace: spread it into `fitting`.
 *   sallet(k, 'k', { visor, … })      The helm, on `k.skull`. Parts `.dome` and `.beak` (the visor: turn x > 0 to lower it).
 *   plateArm(k, 'k', 'R', { … })      Shoulder, upper arm, cop and forearm for one side: `.pauldron.R`, `.vambrace.R`.
 *   gorget(k, 'k', steel)             Steel collar.
 *   squire({ skin, hair, … })         A face for `knight({ face })`.
 *   inSaddle(w, ride)                 A point of the scene in the units of a rider on `h.seat`, for `reach`: what he holds can stay still while the horse moves.
 *   onNeck(w, ride, carry) · neckSkin(q, d, side)   Points in the frame of `h.neck`: of the scene, and on the skin of the neck. For reins of your own.
 *   locks(k, 'h', { colors, length, neck })         A mane of long heavy locks, light and dark by turns, in place of the horse's own (leave out 'h.mane'). 15–20k triangles.
 *   studio                            Turntable of helm and arms.
 */
import { curve, poly, type Clay, type P2, type V3 } from '../engine/clay';
import { mix, noise } from '../engine/color';
import { defineScene, held, wave, type Kit } from '../engine/kit';
import { knight } from './knight';
import { carve, type Place, type Pose } from './people';

const RAD = Math.PI / 180, DARK = 0x2b2f42;
export const SEAT: Place = { at: [0, 0, 0], rot: [0, 0, 0], seated: true };

export function fitting(k: Kit, parts: Record<string, false | number | ((c: Clay) => void)>): Kit {
  const q: Kit = Object.create(k);
  q.clay = (n, o, draw) => { const p = parts[n]; return p === false ? n : k.clay(n, typeof p === 'number' ? { ...o, res: p } : o, typeof p === 'function' ? (c) => { draw(c); p(c); } : draw); };
  return q;
}
export const STOCK = (n: string): Record<string, false> => Object.fromEntries(['helm', 'visor', 'armL.s', 'armR.s', 'foreL.s', 'foreR.s'].map((s) => [`${n}.${s}`, false as const]));

// ---- the saddle
export interface Ride { /** Of the horse. */ at: V3; horse: number; /** Of the rider, in the saddle. */ size: number; /** Where he sits, from `h.seat`: ahead, up. */ seat?: P2; /** The gait's own movement of the trunk: ahead, up, nose up in degrees. */ move?: readonly [number, number, number] }
const TRUNK: P2 = [4, 84], SEATED: P2 = [2, 104];
export function inSaddle(w: V3, o: Ride): V3 {
  const [bx, by, a] = o.move ?? [0, 0, 0], [sx, sy] = o.seat ?? [0, 0], x = (w[0] - o.at[0]) / o.horse - bx - TRUNK[0], y = (w[1] - o.at[1]) / o.horse - by - TRUNK[1], C = Math.cos(a * RAD), S = Math.sin(a * RAD);
  return [-(w[2] - o.at[2]) / (o.horse * o.size), (y * C - x * S + TRUNK[1] - SEATED[1] - sy) / o.size, (x * C + y * S + TRUNK[0] - SEATED[0] - sx) / o.size];
}
/** How the parade step on the spot moves the trunk (horse.ts, `walk` with step 0) at its own time u. */
export const paced = (u: number): [number, number, number] => [0, 1.6 * wave(u, 2, 0.4), 1.1 * wave(u, 2, 0.3)];

// ---- the neck
/** How a scene carries the neck beyond what the gait does: turned about the nape, pushed into the shoulders, scaled. The same numbers go to r.turn, r.move and r.scale. */
export interface Carry { turn: number; shift: P2; size: number }
const NAPE: P2 = [40, 100];
const turned = (x: number, y: number, a: number): P2 => { const C = Math.cos(a * RAD), S = Math.sin(a * RAD); return [x * C - y * S, x * S + y * C]; };
export function onNeck(w: V3, o: Ride, c: Carry): V3 {
  const [bx, by, a] = o.move ?? [0, 0, 0], [x, y] = turned((w[0] - o.at[0]) / o.horse - bx - TRUNK[0], (w[1] - o.at[1]) / o.horse - by - TRUNK[1], -a), [p, q] = turned(x + TRUNK[0] - NAPE[0] - c.shift[0], y + TRUNK[1] - NAPE[1] - c.shift[1], -c.turn);
  return [p / c.size, q / c.size, (w[2] - o.at[2]) / (o.horse * c.size)];
}
/** The necks as horse.ts carves them: [x, y, up to the crest, down to the throat, half width]. */
const BONES = {
  arch: [[22, 92, 16, 25, 15], [35, 104, 16.4, 20, 13], [45, 121, 15.4, 15, 10.8], [53, 137, 13, 12, 8.8], [64, 148, 9.6, 9, 7.2], [74, 150.5, 7, 7, 6]],
  proud: [[22, 92, 16, 25, 15], [35, 103, 15.5, 19.6, 12.6], [46, 118, 14, 13.6, 10], [56, 133, 11.4, 10, 8], [68, 143, 7.4, 7, 6]],
};
/** q: 0 at the withers … 1 at the poll. d: 1 on the crest … −1 at the throat. */
export function neckSkin(q: number, d: number, side: 1 | -1, off = 0.8, neck: keyof typeof BONES = 'arch'): V3 {
  const K = BONES[neck], at = (u: number) => curve(K.map((k): V3 => [k[0], k[1], 0]), u), N = K.length - 1, u = Math.max(0, Math.min(0.999, q)) * N, P = at(u), T = at(Math.min(N, u + 0.05)), B = at(Math.max(0, u - 0.05)), R = curve(K.map((k): V3 => [k[2], k[3], k[4]]), u), l = Math.hypot(T[0] - B[0], T[1] - B[1]);
  const r = (d > 0 ? R[0] : R[1]) * d + off * d, e = Math.sqrt(Math.max(0, 1 - d * d));
  return [P[0] - ((T[1] - B[1]) / l) * r - NAPE[0], P[1] + ((T[0] - B[0]) / l) * r - NAPE[1], side * (R[2] * e + off * e)];
}
export function locks(k: Kit, h: string, o: { colors: readonly number[]; /** 1 = as far as the middle of the neck, 2 = to the throat. */ length?: number; neck?: keyof typeof BONES; n?: number; cycles?: number }): void {
  const { colors, length = 1.3, neck, n = 12, cycles = 6 } = o;
  for (const s of [1, -1] as const) k.clay(`${h}.locks${s}`, { parent: `${h}.neck`, group: h, res: s > 0 ? 1.05 : 0.8, wave: { from: [0, 30, 0], along: [-6, -34, 0], amp: [1.6, 0.8, 2], cycles, waves: 0.6 } }, (c) => c.soft(0.6, () => {
    for (let i = 0; i < n; i++) { const q = 0.2 + (i * 0.8) / n, l = length + 0.35 * (noise(i * 2.3, s + 5) - 0.5) - 0.02 * i, p = (v: number, off: number) => neckSkin(q - 0.17 * v * v - 0.03 * Math.sin(v * 5), 1 - l * v, s, off, neck); c.tube([p(0, 0.6), p(0.22, 1.6), p(0.5, 2), p(0.78, 1.8), p(1, 1.2)], [2.5, 3.2, 2.9, 2, 0.3], colors[(i * 5 + (s > 0 ? 0 : 2)) % colors.length], 0.6); }
  }));
}

// ---- the helm
export interface Sallet {
  steel?: number; group?: string;
  /** The visor from the side, [ahead, up] from the base of the skull: its outline, its hinge, and slits [from, to] across it. */
  visor: { out: readonly P2[]; hinge: P2; slits?: readonly (readonly [P2, P2, number])[]; /** Half its width at the hinge and at its front. */ wide?: P2 };
  /** The rim: the helm covers all behind and above this line (from the back of the neck to the brow). */
  rim: readonly [P2, P2];
  /** Lowest point behind. */
  guard: P2;
  /** Chin piece: from, to. 0 = none. */
  chin?: P2;
  rivets?: boolean;
}
export function sallet(k: Kit, n: string, o: Sallet): void {
  const { steel = 0xa8c8d8, group = `${n}.helm`, visor: V, rim: [A, B], guard: G, chin = [-1.6, 2], rivets = true } = o, L = Math.hypot(B[0] - A[0], B[1] - A[1]);
  /** How far a point lies behind the rim. */
  const back = (y: number, z: number) => ((y - A[1]) * (B[0] - A[0]) - (z - A[0]) * (B[1] - A[1])) / L, along = (y: number, z: number) => ((z - A[0]) * (B[0] - A[0]) + (y - A[1]) * (B[1] - A[1])) / L;
  k.clay(`${n}.dome`, { parent: `${n}.skull`, group, res: 2.2, soft: 0.6 }, (c) => {
    const paint = (_x: number, y: number, z: number): number => { const d = back(y, z); return rivets && d > 0.9 && d < 2 && ((along(y, z) + 40) % 3.6) < 1.2 ? DARK : steel; };
    c.metal(() => {
      c.plate([[2, 8, 8.6, 0, -4.2], [6, 8.6, 9.4, 0, -3.6], [11, 8.5, 9.4, 0, -3.3], [15, 7, 8, 0, -3.6], [17.8, 4.4, 5.4, 0, -4], [19, 1.4, 2, 0, -4.4]], paint, { n: 14, turn: 90 / 7 });
      c.plate([[G[1], 7.2, 5.4, 0, G[0] + 5.4], [2.4, 7.9, 7.6, 0, -5], [6.5, 8.4, 8.6, 0, -4]], paint, { n: 12, turn: 15 });
    });
    c.cut(() => c.shape([-14, -9, -16, 14, 22, 16], (_x, y, z) => back(y, z), DARK));
  });
  const [hz, hy] = V.hinge, [w0, w1] = V.wide ?? [9.1, 5.4], front = Math.max(...V.out.map((p) => p[0])), wedge = (x: number, z: number) => (Math.abs(x) - w0 + (Math.max(0, z + 2) / (front + 2)) * (w0 - w1)) * 0.9;
  k.clay(`${n}.beak`, { parent: `${n}.skull`, at: [0, hy, hz], group: `${n}.visor`, res: 2.2, soft: 0.5 }, (c) => c.at([0, -hy, -hz], 0, () => {
    c.metal(() => c.profile(V.out, wedge, steel));
    for (const [p, q, w] of V.slits ?? []) { const d = Math.hypot(q[0] - p[0], q[1] - p[1]), e = ((q[1] - p[1]) / d) * w * 0.5, f = (-(q[0] - p[0]) / d) * w * 0.5; c.cut(() => c.profile([[p[0] + e, p[1] + f], [q[0] + e, q[1] + f], [q[0] - e, q[1] - f], [p[0] - e, p[1] - f]], (x, z) => Math.min(wedge(x, z) - 1, 20) , DARK, 0)); c.tint(() => c.profile([[p[0] + e * 1.5, p[1] + f * 1.5], [q[0] + e * 1.5, q[1] + f * 1.5], [q[0] - e * 1.5, q[1] - f * 1.5], [p[0] - e * 1.5, p[1] - f * 1.5]], (x) => Math.abs(x) - 12, DARK, 0)); }
    // The pivot: a boss with a dark ring.
    c.mirror(() => c.at([w0 - 0.4, hy, hz], [0, 0, -90], () => { c.plate([[-1, 2.7, 2.7], [0.9, 2.5, 2.5]], DARK, { n: 10 }); c.metal(() => c.plate([[0, 1.5, 1.5], [1.6, 1.2, 1.2]], steel, { n: 8 })); }));
  }));
  if (chin[1] > chin[0]) k.clay(`${n}.chin`, { parent: `${n}.skull`, group, res: 2.2, soft: 0.5 }, (c) => c.metal(() => c.plate([[chin[0], 5.6, 6.8, 0, 0.2], [chin[1], 6.7, 8.4, 0, 0.2]], (x, y, z) => (y > chin[1] - 0.35 && Math.hypot(x / 6, z / 7.6) < 1 ? DARK : y < chin[1] - 1 && y > chin[1] - 2 && ((Math.atan2(x, z) * 7 + 40) % 3.4) < 1.1 ? DARK : steel), { n: 12, turn: 15 })));
}
export const gorget = (k: Kit, n: string, steel: number, group = n): void => { k.clay(`${n}.gorget`, { parent: `${n}.body`, group, res: 2, soft: 0.5 }, (c) => c.metal(() => c.plate([[29.6, 8, 7.4, 0, -0.6], [32.6, 7, 6.8, 0, -0.4], [35.8, 6.4, 6.2, 0, 0]], steel, { n: 10 }))); };

// ---- the arms
export function plateArm(k: Kit, n: string, side: 'L' | 'R', o: { steel?: number; line?: number; group?: string; /** 'dome': one round shell over the shoulder; 'lames': shells one under the other to the elbow; none: under a coat. */ shoulder?: 'dome' | 'lames' | 'none'; /** Drawn bands on the forearm, from the elbow down. */ bands?: readonly number[] } = {}): void {
  const { steel = 0xa8c8d8, line = DARK, group = n, shoulder = 'dome', bands = [-5, -7.4, -9.8] } = o, s = side === 'L' ? 1 : -1;
  const ring = (c: Clay, ys: readonly number[]) => c.tint(() => { for (const y of ys) c.box(0, y, 0, 20, 0.8, 20, 0, line); });
  k.clay(`${n}.pauldron.${side}`, { parent: `${n}.arm${side}`, group, res: 2, soft: 0.6 }, (c) => {
    c.metal(() => c.plate([[-19, 3.7, 4], [-9, 4.5, 4.8], [0, 4.6, 4.8]], steel, { n: 8, turn: 22.5 }));
    ring(c, shoulder === 'lames' ? [] : [-11.4, -13.4, -15.4]);
    if (shoulder === 'dome') {
      c.metal(() => c.plate([[-9.6, 6.4, 7.4, 1.2 * s], [-8.4, 7, 8, 1.2 * s], [-4, 7.2, 8.2, 1 * s], [0, 6.3, 7.2, 0.5 * s], [2.8, 4, 4.6, 0], [3.8, 1.4, 1.8, -0.4 * s]], steel, { n: 14, turn: 90 / 7 }));
      c.tint(() => c.box(0, -7.4, 0, 30, 0.8, 30, 0, line));
    } else if (shoulder === 'lames') c.metal(() => { for (const [i, y] of [-12.6, -8.6, -4.4].entries()) c.plate([[y - 2.6, 5 + i * 0.7, 5.5 + i * 0.7, s * 0.6], [y + 2.4, 4.4 + i * 0.7, 4.9 + i * 0.7, s * 0.4]], (_x, v) => (v < y - 1.7 ? line : steel), { n: 12, turn: 15 }); c.plate([[-3, 6.8, 7.4, s], [1, 5.9, 6.6, 0.5 * s], [3.4, 3.2, 3.8]], steel, { n: 12, turn: 15 }); });
  });
  k.clay(`${n}.vambrace.${side}`, { parent: `${n}.fore${side}`, group, res: 2, soft: 0.6 }, (c) => {
    c.metal(() => { c.plate([[-16.4, 3.1, 3.3], [-15.6, 3.7, 3.9], [-14.6, 3.7, 3.9], [-14, 3, 3.2], [-7, 3.7, 3.9], [0, 3.9, 4.1]], steel, { n: 8, turn: 22.5 }); });
    ring(c, bands);
    // The cop: a boss over the elbow, and a fan on its outer side.
    c.metal(() => { c.at([0, 0.2, -1.2], [90, 0, 0], () => c.plate([[-3.6, 5, 5], [1.2, 5, 5], [5.4, 1, 1]], steel, { n: 8, turn: 22.5 })); c.at([4.2 * s, 0, 0], [0, 0, -90 * s], () => c.plate([[-1, 4.6, 5.4], [0.8, 4.2, 5], [1.8, 1.4, 1.6]], steel, { n: 8 })); });
  });
}

// ---- the face
/** Young and resolute, for under a visor. `side` = the eyes look this way (−1 to his right … 1). */
export const squire = (o: { skin?: number; hair?: number; brow?: number; lips?: number; side?: number; curls?: boolean; /** Features drawn for the side view: one eye, the corner of the mouth. */ profile?: boolean } = {}) => (c: Clay): void => {
  const { skin = 0xf0bd90, hair = 0xb04a26, brow = mix(hair, 0x2a1420, 0.5), lips = 0xb8504a, side = 0, curls = true, profile } = o, line = 0x3a1c26, e = side * 0.7;
  carve(c, [[4.9, 15], [6.1, 11.8], [5.5, 9.7], [5.8, 6], [6.4, 5], [6, 4.2], [6.2, 3.4], [5.5, 2.4], [6.1, 0.8], [4.8, -0.7], [0.2, 1.8], [-2.4, 3], [-6, 7], [-6, 14], [0, 16.4]], [[0, 16.4], [4.4, 15], [5.5, 11], [5.2, 7.4], [4.4, 3.4], [2.4, -0.1], [0, -0.7]], [[0, 7.3], [1.9, 6.8], [3.6, 5], [5.1, 2.2], [5.4, -1], [4.8, -5], [0, -6.6]], skin);
  carve(c, [[4.8, 10.8], [6, 10.4], [8.5, 6.9], [8, 5.9], [4.8, 5.6]], [[0.45, 10.8], [0.7, 8.4], [1.35, 6.4], [1, 5.6]], [[0, 9], [1.5, 9], [1.5, 4], [0, 4]], skin);
  const mark = (p: P2[], col: number, one = false): void => { const f = poly(p), x = p.map((q) => q[0]), y = p.map((q) => q[1]), m = Math.max(...x.map(Math.abs)); c.shape([-m, Math.min(...y), 1.4, m, Math.max(...y), 12], (a, b, z) => Math.max(f(one ? a : Math.abs(a), b), 1.4 - z), col); };
  c.tint(() => {
    mark([[1, 10.5], [1.2, 11.6], [3.2, 12.1], [5.4, 11.2], [3.2, 11.2]], brow);
    mark([[1.4, 9.2], [2.6, 9.9], [4.4, 9.4], [4.2, 8.2], [2.4, 7.8]], 0xfff4e6);
    mark([[1.2, 9], [1.6, 9.9], [3.3, 10.3], [4.9, 9.4], [3.3, 9.7], [1.8, 9.3]], line);
    for (const s of [1, -1]) mark([[2.7 * s - 0.5 + e, 7.9], [2.7 * s + 0.6 + e, 8.1], [2.7 * s + 0.7 + e, 9.6], [2.7 * s - 0.7 + e, 9.8], [2.7 * s - 0.7 + e, 8.2]], line, true);
    if (profile) for (const [p, col] of [[[[2.4, 10.6], [6.8, 10], [6.6, 10.9], [2.6, 11.6]], brow], [[[2.6, 8.2], [5.2, 7.7], [5.3, 9.3], [3, 9.6]], 0xfff4e6], [[[4, 7.7], [5.5, 7.6], [5.5, 9.4], [4, 9.5]], line], [[[1.8, 9.2], [5.6, 9.3], [5.5, 10], [2.2, 9.9]], line], [[[3.6, 3.9], [7, 4], [7, 4.6], [3.6, 4.4]], line]] as [P2[], number][]) c.profile(p, (x) => 3 - Math.abs(x), col, 0);
    mark([[0, 4.7], [1, 4.8], [2.3, 4.3], [1, 3.5], [0, 3.4]], lips); mark([[0, 4.3], [2.5, 4.2], [1.4, 3.95], [0, 3.95]], line);
  });
  c.mirror(() => { for (const [x, y, z, r] of curls ? [[5.4, 12.6, 3, 1.8], [6, 10, 2.4, 1.7], [5.8, 7.4, 1.8, 1.8], [5.5, 4.8, 1.2, 1.6], [3, 14.4, 4.4, 1.7]] : [[5.2, 12.8, 2.4, 1.6], [5.4, 10.4, 1.2, 1.6], [5.3, 7.8, 0, 1.7], [4.8, 5.2, -0.8, 1.6]]) c.ball(x, y, z, r, hair); });
};

const POSE: Pose = { armR: [-40, 0, -14], foreR: [-60, 0, 0], armL: [-20, 0, 14], foreL: [-80, 0, 0], legL: [-60, 0, 20], shinL: [70, 0, 0], legR: [-60, 0, -20], shinR: [70, 0, 0] };
export const studio = defineScene({ loop: 6, build(k) {
  k.sky({ stops: [[-0.2, 0xd8e8e4], [0.3, 0x9fd0e2], [1, 0x5aa6cc]] }); k.light({ dir: [-0.5, 0.66, 0.56], tones: 'day', area: { r: 120, at: [0, 60, 0] } }); k.land({ rect: [-160, -120, 160, 120], color: 0xe0a84c });
  knight(fitting(k, STOCK('k')), 'k', POSE, { at: [0, 60, 0], rot: [0, 90, 0], seated: true, without: ['sword', 'cape', 'plume'], face: squire(), cloth: 0x8f3a40, charge: 0x8f3a40 });
  sallet(k, 'k', { visor: { out: [[-6.4, 12], [1.7, 22.6], [8.6, 16.6], [10, 12.6], [-1.6, 4.4], [-5.6, 6]], hinge: [-3.6, 8.6], slits: [[[1.4, 16], [6, 21.6], 1]] }, rim: [[-13, -2.4], [9.6, 12.8]], guard: [-14, -2] });
  plateArm(k, 'k', 'R'); plateArm(k, 'k', 'L', { shoulder: 'lames' }); gorget(k, 'k', 0xa8c8d8);
}, tick: (r, t) => r.turn('k.beak', 14 + 14 * wave(held(t, 48), 1), 0, 0), audio: { layers: [] } });
