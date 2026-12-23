/**
 * Animals (wings are in wings.ts). They face +x and stand on y = 0, life-size beside a person of 120 units.
 *
 *   dog(k, name, {kind, pose, coat, mark, …place})     A dog, about 8k triangles.
 *       kind   'grey'  greyhound of pentacles-10 (default)     'fool'  the Fool's little white dog
 *              'moon'  baying dog of the Moon                  'wolf'  its wolf
 *       pose   'stand' 'sit' 'lie' 'leap' (up on the hind legs, forepaws in the air) 'bay' (standing, muzzle to the sky)
 *              'howl' (sitting, head thrown back)
 *   moveDog(r, name, t, {kind, pose, act, calls, phase})   'calm' breathes, looks round, swings the tail; 'bark' springs
 *       and barks `calls` times a loop; 'howl'. The act follows from the pose if you leave it out.
 *   lion(k, name, {pose, coat, mane, curls, …place})   The lion of Strength, 27k triangles (15k of them mane; 46k with curls); rump 59 high, 75 long without the tail.
 *       pose   'held'  major-08: tail between his legs, head thrown up, jaws open, tongue out; the mane in spiral `curls`, as Smith drew it
 *              'stand' 'walk' 'sit' 'lie'
 *   moveLion(r, name, t, {pose, act, steps, phase})    'held' she closes his jaws and he yields; 'walk' `steps` strides a loop
 *       (build with pose 'walk'; the ground passes 45 units a stride); 'calm'. With `held: {press, lean, tongue, lift, shut}` (0–1) the card
 *       leads him in pose 'held'; `lionHead([x, y], held)` then tells where a point of his head is, so that her hands can stay on it.
 *   dogs, lions, lionHeld                              Turntable scenes for the studio.
 *
 * Give the movers a held t and the same kind and pose as the model. Parts for a card's own acting: `.body`, `.nape` (neck),
 * `.poll` (head; hang a collar or a rose garland here), `.jaw`, `.earr/.earl`, `.tailroot`, legs `.fr1–3 .fl… .hr… .hl…`.
 * The small animals, sphinxes and winged creatures are in creatures.ts; it is built with the tools exported here (Strand, body, snout …).
 */
import { poly, type Clay, type Paint, type P2, type V3 } from '../engine/clay';
import { mix } from '../engine/color';
import { defineScene, ease, held, keys, wave, type Kit, type NodeOpts, type Rig } from '../engine/kit';

// ================================================================= sculpting: forms cut along a spine
export type Row = readonly number[];
type Sdf = (x: number, y: number, z: number) => number;
export const RAD = Math.PI / 180, DARK = 0x2b2436;
export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const add = (a: P2, b: P2): P2 => [a[0] + b[0], a[1] + b[1]], sub = (a: P2, b: P2): P2 => [a[0] - b[0], a[1] - b[1]];
export const spin = (p: P2, a: number): P2 => { const c = Math.cos(a * RAD), s = Math.sin(a * RAD); return [p[0] * c - p[1] * s, p[0] * s + p[1] * c]; };
export const polar = (a: number, l: number): P2 => [Math.cos(a * RAD) * l, Math.sin(a * RAD) * l], angle = (p: P2) => Math.atan2(p[1], p[0]) / RAD, size = (p: P2) => Math.hypot(p[0], p[1]);
const turned = (a: number) => ((((a + 180) % 360) + 360) % 360) - 180;

/** The direction from b to a. */
const sub3 = (a: V3, b: V3): V3 => { const d: V3 = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], l = Math.hypot(...d) || 1; return [d[0] / l, d[1] / l, d[2] / l]; };
/**
 * A form seen from the side: rows [x, y, radius on its left, on its right, half width, z of its middle] along a
 * spine. Drawn downward, left is the front; drawn forward (+x), left is the top. The section is an octagon,
 * so it falls into a side, a bevel and an edge. `seg` 1 keeps straight cuts between rows, 3 runs them into curves.
 */
export class Strand {
  readonly P: number[][] = [];
  constructor(rows: readonly Row[], readonly seg = 3) {
    const K = rows.map((k) => [k[0], k[1], k[2], k[3] ?? k[2], k[4] ?? k[2], k[5] ?? 0]), n = (K.length - 1) * seg;
    for (let i = 0; i <= n; i++) {
      const s = Math.min(K.length - 2, Math.floor(i / seg)), f = i / seg - s, g = (o: number) => K[clamp(s + o, 0, K.length - 1)];
      this.P.push(K[0].map((_, j) => { const A = g(-1)[j], b = g(0)[j], c = g(1)[j], D = g(2)[j]; return 0.5 * (2 * b + (c - A) * f + (2 * A - 5 * b + 4 * c - D) * f * f + (3 * b - A - 3 * c + D) * f * f * f); }));
    }
  }
  /** The stretch between two rows, rounded off at its ends (`cap` = how far at the start and the end; 0 = as round as it is wide). */
  form(from = 0, to = 1e9, o: { cut?: number; cap?: P2 } = {}): { box: number[]; d: Sdf } {
    const { cut = 0.8, cap = [0, 0] } = o, P = this.P.slice(from * this.seg, to * this.seg + 1), n = P.length - 1, B = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
    for (const [x, y, l, r, w, z] of P) { const m = Math.max(l, r, w); [x - m, y - m, z - w].forEach((v, i) => { B[i] = Math.min(B[i], v); }); [x + m, y + m, z + w].forEach((v, i) => { B[i + 3] = Math.max(B[i + 3], v); }); }
    const d: Sdf = (x, y, z) => {
      const ox = Math.max(B[0] - x, x - B[3], 0), oy = Math.max(B[1] - y, y - B[4], 0), oz = Math.max(B[2] - z, z - B[5], 0);
      if (ox + oy + oz > 9) return Math.hypot(ox, oy, oz);
      let best = 1e18, bi = 0, bt = 0;
      for (let i = 0; i < n; i++) {
        const a = P[i], b = P[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], X = x - a[0], Y = y - a[1], t = clamp((X * dx + Y * dy) / (dx * dx + dy * dy || 1e-9)), u = X - dx * t, v = Y - dy * t, q = u * u + v * v;
        if (q < best) { best = q; bi = i; bt = t; }
      }
      const a = P[bi], b = P[bi + 1], l = (j: number) => a[j] + (b[j] - a[j]) * bt, dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1e-9, X = x - l(0), Y = y - l(1), s = (dx * Y - dy * X) / L, e = (X * dx + Y * dy) / L;
      const R = s > 0 ? l(2) : l(3), W = l(4), c = cap[bi || bt ? 1 : 0] || Math.min(R, W), U = Math.abs(s) / R, V = Math.abs(z - l(5)) / W, E = (bi === 0 && bt === 0) || (bi === n - 1 && bt === 1) ? Math.abs(e) / c : 0;
      const round = Math.hypot(U, V), flat = Math.max(U, V, (U + V) * 0.7071), N = Math.hypot(round + (flat - round) * cut, E), g = Math.hypot(U / R, V / W, E / c);
      return ((N - 1) * Math.hypot(round, E)) / (g + 1e-6);
    };
    return { box: B, d };
  }
}
export const put = (c: Clay, s: Strand, paint: Paint, from?: number, to?: number, o?: { cut?: number; cap?: P2 }): void => { const f = s.form(from, to, o); c.shape(f.box, f.d, paint); };
/** A lock of hair or fur: thick at the root, bent, ending in a point. */
export const lock = (c: Clay, a: V3, b: V3, r: number, paint: Paint, bend: P2 = [0, 0], flat = 0.7) => c.tube([a, [lerp(a[0], b[0], 0.5) + bend[0], lerp(a[1], b[1], 0.5) + bend[1], lerp(a[2], b[2], 0.5)], b], [r, r * 0.95, 0.15], paint, flat);

// ================================================================= the four-legged body
/** Where everything is, in the animal's own plane: x forward, y up. Angles in degrees, 0 = forward, −90 = down. */
export interface Pose {
  hip: P2; shoulder: P2;
  /** How far the back rises between them. */
  arch?: number;
  /** Right fore, left fore, right hind, left hind: where the ball of the foot is, the slope of the bone above it, of the paw. */
  feet: readonly (readonly [number, number, number, number])[];
  /** Slope of the neck at its root and at the head, slope of the head, how far the jaw is open. */
  neck: P2; head: number; jaw: number;
  /** Slopes along the tail from its root. */
  tail: readonly number[];
  /** Swing of the ears. */
  ears?: number;
}
export interface Frame {
  /** Bones: shoulder–elbow, elbow–wrist, wrist–ball of the foot; hip–knee, knee–hock, hock–ball. */
  fore: V3; hind: V3;
  /** Rows [place from hip 0 to shoulder 1, shift up, above, below, half width]. */
  trunk: readonly Row[];
  /** Rows [bone, place along it, shift forward, front, back, half width]; a row at place 0 of bones 1 and 2 makes the joint. */
  foreleg: readonly Row[]; hindleg: readonly Row[];
  /** Length, and rows [place, shift, crest, throat, half width]. */
  neck: number; collar: readonly Row[];
  /** Where the neck starts, from the shoulder. */
  root: P2;
  /** Distance from the middle: at the shoulder, forefoot, hip, hind foot. */
  z: readonly number[];
  /** Paw: length, height, half width. */
  paw: V3;
}
interface Leg { J: P2[]; toe: number; hind: boolean; z: P2 }
interface Solved { legs: Leg[]; mid: P2; nape: P2; poll: P2; tail: P2 }

const LEGS = ['fr', 'fl', 'hr', 'hl'] as const;
/** Middle joint of a leg: knees go forward, elbows back. */
const middle = (top: P2, low: P2, a: number, b: number, hind: boolean): P2 => {
  const v = sub(low, top), d = clamp(size(v), Math.abs(a - b) + 0.01, (a + b) * 0.9995), A = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1)) / RAD;
  return add(top, polar(angle(v) + (hind ? A : -A), a));
};
function solve(f: Frame, p: Pose): Solved {
  const legs = p.feet.map(([x, y, slope, toe], i): Leg => {
    const hind = i > 1, B = hind ? f.hind : f.fore, foot: P2 = [x, y], low = sub(foot, polar(slope, B[2])), top = hind ? p.hip : p.shoulder, s = i % 2 ? -1 : 1;
    return { J: [top, middle(top, low, B[0], B[1], hind), low, foot], toe, hind, z: [f.z[hind ? 2 : 0] * s, f.z[hind ? 3 : 1] * s] };
  });
  const pitch = angle(sub(p.shoulder, p.hip)), nape = add(p.shoulder, spin(f.root, pitch)), poll = add(add(nape, polar(p.neck[0], f.neck * 0.5)), polar(p.neck[1], f.neck * 0.5));
  return { legs, mid: [lerp(p.hip[0], p.shoulder[0], 0.5), lerp(p.hip[1], p.shoulder[1], 0.5)], nape, poll, tail: add(p.hip, spin([-9, 6], pitch)) };
}
/** The rows of a leg in its pose. */
const legRows = (f: Frame, l: Leg): number[][] => {
  const rows = (l.hind ? f.hindleg : f.foreleg).map(([b, t, off, r0, r1, w]) => {
    const a = l.J[b], d = sub(l.J[b + 1], a), L = size(d), n: P2 = [-d[1] / L, d[0] / L];
    return [a[0] + d[0] * t + n[0] * off, a[1] + d[1] * t + n[1] * off, r0, r1, w, lerp(l.z[0], l.z[1], clamp((b + t) / 2))];
  });
  const F = l.J[3], [len, h, w] = f.paw, at = (u: number, up: number): P2 => add(F, spin([len * u, up], l.toe));
  return [...rows, [...F, h * 0.95, h, w * 0.86, l.z[1]], [...at(0.5, 0), h * 0.9, h, w, l.z[1]], [...at(1, -h * 0.25), h * 0.45, h * 0.72, w * 0.72, l.z[1]]];
};
export interface Skin { paint: Paint; legs?: Paint; dark: number; res: number; /** The legs swing far from this pose. */ loose?: boolean; /** More to melt into the trunk, neck, a leg. */ trunk?: (c: Clay, p: Pose, s: Solved) => void; neck?: (c: Clay, p: Pose, s: Solved) => void; leg?: (c: Clay, l: Leg, bone: number, i: number) => void }

/** Trunk, neck and legs. Leaves pivots `.body .nape .poll .tailroot`, and three parts to every leg: `.fr1 .fr2 .fr3 …`. */
export function body(k: Kit, name: string, f: Frame, p: Pose, skin: Skin, node: NodeOpts): Solved {
  const s = solve(f, p), n = (q: string) => `${name}.${q}`, base = { group: node.group ?? name, res: skin.res, soft: 0.9 }, { mid } = s;
  k.pivot(name, node);
  const part = (id: string, up: string, at: P2, from: P2, draw: (c: Clay) => void, o: NodeOpts & { res?: number } = {}) => k.clay(n(id), { ...base, ...o, parent: n(up), at: [at[0] - from[0], at[1] - from[1], 0] }, (c) => c.at([-at[0], -at[1], 0], 0, () => draw(c)));
  const V = sub(p.shoulder, p.hip), pitch = angle(V), up = polar(pitch + 90, 1);
  const spine = new Strand(f.trunk.map(([u, off, a, b, w]) => { const h = off + (p.arch ?? 0) * Math.sin(Math.PI * clamp(u)); return [p.hip[0] + V[0] * u + up[0] * h, p.hip[1] + V[1] * u + up[1] * h, a, b, w]; }));
  const bow = add(s.nape, polar(p.neck[0], f.neck * 0.5)), line = (t: number): P2 => (t < 0.5 ? add(s.nape, polar(p.neck[0], f.neck * t)) : add(bow, polar(p.neck[1], f.neck * (t - 0.5))));
  const neck = new Strand(f.collar.map(([t, off, a, b, w]) => { const q = line(t), d = polar((t < 0.5 ? p.neck[0] : p.neck[1]) + 90, off); return [q[0] + d[0], q[1] + d[1], a, b, w]; }));
  k.clay(n('body'), { ...base, parent: name, at: [mid[0], mid[1], 0] }, (c) => c.at([-mid[0], -mid[1], 0], 0, () => c.soft(2.5, () => {
    put(c, spine, skin.paint);
    // The top of every leg is part of this skin too, so shoulder and haunch have no seam.
    for (const l of s.legs) { const T = l.hind ? f.hindleg : f.foreleg; put(c, new Strand(legRows(f, l)), skin.paint, 0, skin.loose ? T.findIndex((r) => r[1] >= 0) : T.findIndex((r) => r[0] === 1)); }
    put(c, neck, skin.paint, 0, 2);
    skin.trunk?.(c, p, s);
  })));
  part('nape', 'body', s.nape, mid, (c) => c.soft(2, () => { put(c, neck, skin.paint); skin.neck?.(c, p, s); }));
  k.pivot(n('poll'), { parent: n('nape'), at: [s.poll[0] - s.nape[0], s.poll[1] - s.nape[1], 0], rot: [0, 0, p.head] });
  k.pivot(n('tailroot'), { parent: n('body'), at: [s.tail[0] - mid[0], s.tail[1] - mid[1], 0] });
  s.legs.forEach((l, i) => {
    const rows = legRows(f, l), T = l.hind ? f.hindleg : f.foreleg, j1 = T.findIndex((r) => r[0] === 1 && r[1] === 0), j2 = T.findIndex((r) => r[0] === 2 && r[1] === 0), S = new Strand(rows), upper = new Strand(rows.map((r, q) => (T[q]?.[0] === 0 && T[q][1] <= 0 ? [r[0], r[1], r[2] * 0.9, r[3] * 0.9, r[4] * 0.86, r[5]] : r))), paint = skin.legs ?? skin.paint, id = LEGS[i];
    [[0, j1], [j1, j2], [j2, rows.length - 1]].forEach(([a, b], q) => part(`${id}${q + 1}`, q ? `${id}${q}` : 'body', l.J[q], q ? l.J[q - 1] : mid, (c) => {
      if (!q && !skin.loose) return;
      // (a loose thigh starts a little inside the trunk, so that they part without a seam)
      put(c, q ? S : upper, q ? paint : skin.paint, a, b, { cap: [q ? 1.8 : 0, q === 2 ? 1.6 : 0] });
      if (q === 2) {
        // Two dark strokes part the toes.
        const [len, h, w] = f.paw, F = l.J[3];
        c.tint(() => { for (const z of [-0.36, 0.36]) c.at([F[0], F[1], l.z[1] + z * w], [0, 0, l.toe], () => c.box(len * 1.1, 0, 0, len * 0.9, h * 3, w * 0.26, 0, skin.dark)); });
      }
      skin.leg?.(c, l, q, i);
    }, q === 2 ? { res: Math.max(skin.res, 2) } : {}));
  });
  return s;
}

/** How a pose changes from one drawing to the next: the body moves, the feet stay where they stand unless told otherwise. */
interface Move { x?: number; y?: number; pitch?: number; neck?: number; head?: number; yaw?: number; feet?: readonly (readonly [number, number, number] | null)[] }
export function moveBody(r: Rig, name: string, f: Frame, p: Pose, m: Move): void {
  const { x = 0, y = 0, pitch = 0, neck = 0, head = 0, yaw = 0 } = m, n = (q: string) => `${name}.${q}`, s = solve(f, p);
  r.move(n('body'), x, y); r.turn(n('body'), 0, 0, pitch);
  r.turn(n('nape'), 0, yaw * 0.4, neck - pitch); r.turn(n('poll'), 0, yaw * 0.6, head - neck);
  s.legs.forEach((l, i) => {
    const [fx, fy, fa] = m.feet?.[i] ?? [0, 0, 0], B = l.hind ? f.hind : f.fore, top = add(add(s.mid, [x, y]), spin(sub(l.J[0], s.mid), pitch)), foot = add(l.J[3], [fx, fy]), low = sub(foot, spin(sub(l.J[3], l.J[2]), fa)), mid = middle(top, low, B[0], B[1], l.hind);
    const a = turned(angle(sub(mid, top)) - angle(sub(l.J[1], l.J[0]))), b = turned(angle(sub(low, mid)) - angle(sub(l.J[2], l.J[1])));
    r.turn(n(`${LEGS[i]}1`), 0, 0, a - pitch); r.turn(n(`${LEGS[i]}2`), 0, 0, turned(b - a)); r.turn(n(`${LEGS[i]}3`), 0, 0, turned(fa - b));
  });
}

/** A walk: where each foot has got to. u counts strides; the ground passes `stride / 0.62` for every one. */
const gait = (u: number, stride: number, lift: number): [number, number, number][] => [0.25, 0.75, 0, 0.5].map((off) => {
  const q = (((u - off) % 1) + 1) % 1, v = (q - 0.62) / 0.38;
  return v < 0 ? [stride * (0.5 - q / 0.62), 0, 0] : [stride * (-0.5 + ease(v)), lift * Math.sin(Math.PI * v), -58 * Math.sin(Math.PI * v) * (1 - v * 0.7)];
});

// ================================================================= dogs and the wolf
export type DogKind = 'fool' | 'grey' | 'moon' | 'wolf';
export type DogPose = 'stand' | 'sit' | 'bay' | 'howl' | 'leap' | 'lie';
export interface DogOpts extends NodeOpts { kind?: DogKind; pose?: DogPose; coat?: number; /** Back, ears, drawn marks. */ mark?: number }

const HOUND: Frame = {
  fore: [10.5, 17, 9.5], hind: [15, 18, 12],
  trunk: [[-0.32, -1, 5, 7, 4], [0, 0, 10.5, 9, 7.2], [0.3, 0, 10, 8, 6.4], [0.6, 0, 10.5, 11, 7.8], [0.9, 0, 12, 13, 8], [1.15, 0, 10, 11, 6.6], [1.32, -1, 5.4, 6, 4]],
  foreleg: [[0, -0.9, -1, 6, 7, 4.4], [0, -0.1, 0, 7.5, 8, 5.4], [0, 0.6, 0, 6, 6.5, 5], [1, 0, 0, 4.2, 4.6, 4.2], [1, 0.35, 0, 3.1, 3.2, 3], [1, 0.85, 0, 2.3, 2.4, 2.3], [2, 0, 0, 2.5, 2.4, 2.5], [2, 0.5, 0, 1.9, 2, 2]],
  hindleg: [[0, -0.5, 0, 8, 8, 5.5], [0, 0, 0, 10, 10, 6.4], [0, 0.6, 0, 8.6, 9, 6], [1, 0, 0, 5.4, 7, 5.6], [1, 0.4, 0, 3.9, 4.6, 4.4], [1, 0.85, 0, 2.3, 2.6, 2.4], [2, 0, 0, 2.4, 2.8, 2.5], [2, 0.4, 0, 1.9, 2.1, 2.1]],
  neck: 22, root: [3, 5], collar: [[-0.25, 0, 10, 11, 6], [0, 0, 9, 10.5, 6], [0.4, 0.6, 6, 7.2, 5], [0.8, 0.6, 4.6, 5.2, 4.2], [1, 0, 4.4, 4.6, 4]],
  z: [6.2, 5.4, 5.6, 6], paw: [6.5, 2.4, 2.9],
};
/** The same bones with more flesh and fur on them. */
const stout = (f: Frame, trunk: number, legs: number, collar: number): Frame => ({ ...f, trunk: f.trunk.map(([u, o, a, b, w]) => [u, o, a * trunk, b * trunk, w * trunk]), foreleg: f.foreleg.map(([b, t, o, x, y, w]) => [b, t, o, x * legs, y * legs, w * legs]), hindleg: f.hindleg.map(([b, t, o, x, y, w]) => [b, t, o, x * legs, y * legs, w * legs]), collar: f.collar.map(([t, o, a, b, w]) => [t, o, a * collar, b * collar, w * collar]) });

/** Heads are drawn along +x from the joint at the base of the skull; straight cuts, no curves. */
export interface Muzzle { skull: readonly Row[]; jaw: readonly Row[]; hinge: P2; /** One dark slanting stroke. */ eye?: readonly P2[]; /** Eyes that look ahead: outline of the right one as [z, y], and of its pupil. */ gaze?: readonly (readonly P2[])[]; /** Where the nose turns black. */ nose: number; /** A cat's nose: half its width above and below. */ snub?: P2; /** How far the ends of the muzzle round off. */ cap?: number; /** [first, last, count, length] of the upper teeth. */ teeth?: readonly number[]; ear: readonly P2[]; earAt: V3; earRot: V3 }
const MUZZLE: Record<DogKind, Muzzle> = {
  grey: {
    skull: [[-4, 0.5, 3.6, 4.6, 3.2], [0, 1, 4.8, 5.4, 4.4], [5, 1, 5.2, 5, 4.6], [9, 0.4, 4.2, 4.2, 3.9], [11.5, -0.4, 3.2, 3.2, 3], [17, -1.2, 2.6, 2.2, 2.4], [22, -1.6, 2.2, 1.7, 2], [23.6, -1.6, 1.4, 1.1, 1.3]],
    jaw: [[4, -3.4, 1.6, 2.4, 2.8], [11, -3.6, 1.1, 1.7, 2.2], [17, -3.5, 0.9, 1.3, 1.8], [20.6, -3.3, 0.6, 0.9, 1.2]], hinge: [5, -3.6],
    eye: [[6.2, 3.9], [12, 1.1], [8.8, 0.9]], nose: 21.8, ear: [[-2.4, 1.4], [2.4, 1.6], [3.6, -4.6], [2.6, -10], [0.4, -12.6], [-2.2, -8]], earAt: [1, 4, 4.2], earRot: [-10, 0, 0],
  },
  fool: {
    skull: [[-4, 0.5, 4, 5, 3.8], [0, 1.2, 5.2, 6, 5], [5, 1.2, 5.2, 5.4, 5], [8.5, 0.6, 4.2, 4.2, 4], [10.5, -0.4, 2.9, 3.2, 3], [15, -1.2, 2.4, 2, 2.3], [18.6, -1.5, 2, 1.5, 1.8], [20, -1.5, 1.3, 1, 1.1]],
    jaw: [[4, -3.8, 1.8, 2.4, 3], [10, -3.9, 1.1, 1.6, 2.2], [15, -3.6, 0.9, 1.1, 1.6], [17.6, -3.4, 0.6, 0.7, 1]], hinge: [4.6, -3.6],
    eye: [[5.8, 3.9], [10.8, 1.4], [7.6, 0.8]], nose: 18, ear: [[-2.6, -0.6], [2.6, 0.4], [1.4, 4], [-3.4, 9.6], [-3.4, 4]], earAt: [0, 4.6, 3.8], earRot: [16, 0, 34],
  },
  moon: {
    skull: [[-4, 0.5, 4, 5, 3.6], [0, 1, 5, 6, 4.8], [5, 1, 5.4, 5.4, 5], [9, 0.4, 4.6, 4.6, 4.4], [11.5, -0.6, 3.5, 3.6, 3.6], [16, -1, 3.3, 2.8, 3.2], [20.5, -1.2, 3, 2.4, 2.9], [22.2, -1.2, 2, 1.6, 2]],
    jaw: [[4, -3.8, 1.8, 2.6, 3.2], [10, -4, 1.3, 2, 2.8], [16, -3.8, 1.1, 1.5, 2.4], [19.6, -3.6, 0.8, 1, 1.7]], hinge: [4.8, -3.8],
    eye: [[6, 4.4], [11.8, 1.6], [8.6, 1.2]], nose: 20.4, ear: [[-3, 1.4], [2.6, 1.6], [4, -5], [3, -11], [0.2, -14.4], [-3, -9]], earAt: [0.6, 4, 4.6], earRot: [-14, 0, 0],
  },
  wolf: {
    skull: [[-5, 0.5, 4.6, 5.6, 4.4], [0, 1.4, 5.6, 6.6, 6], [5, 1.4, 5.6, 5.8, 6.2], [9.5, 0.4, 4.6, 4.6, 4.8], [12.5, -0.8, 3.4, 3.4, 3.6], [18, -1.6, 2.9, 2.3, 2.9], [24, -2, 2.6, 1.9, 2.5], [26, -2, 1.7, 1.2, 1.6]],
    jaw: [[4, -4, 2, 2.8, 3.8], [11, -4.2, 1.3, 2, 2.8], [18, -4, 1, 1.5, 2.2], [22.6, -3.8, 0.7, 1, 1.4]], hinge: [4.8, -4],
    eye: [[6, 4.8], [12.6, 1.5], [9, 1.3]], nose: 24, teeth: [12, 24, 5, 2.4], ear: [[-3, -1], [3.2, 0.6], [2.2, 5], [-3.8, 13.4], [-4, 5]], earAt: [-1, 5, 4.2], earRot: [18, 0, 46],
  },
};
export function snout(k: Kit, name: string, m: Muzzle, col: { coat: Paint; dark: number; ear: number; mouth?: number; nose?: number; eye?: number }, open: number, ears: number, base: NodeOpts & { res: number; soft: number }): void {
  const n = (q: string) => `${name}.${q}`, mouth = col.mouth ?? 0x8a2632, skull = new Strand(m.skull, 1), last = m.skull[m.skull.length - 1], under = m.skull[m.skull.length - 2], lip = under[1] - under[3] + 0.4;
  k.clay(n('head'), { ...base, parent: n('poll') }, (c) => {
    put(c, skull, col.coat, 0, undefined, { cap: [0, m.cap ?? 0] });
    c.tint(() => {
      if (m.eye) c.prism(m.eye, 'z', -12, 12, col.eye ?? DARK);
      m.gaze?.forEach((g, i) => { for (const s of [1, -1]) c.prism(g.map(([z, y]): P2 => [z * s, y]), 'x', 3, 40, i ? DARK : col.eye ?? DARK); });
      if (m.snub) { const y = last[1] + last[2]; c.prism([[-m.snub[0], y + 2], [m.snub[0], y + 2], [m.snub[0], y - 1.6], [m.snub[1], y - 3.8], [0.5, y - 4.2], [0.5, y - 12], [-0.5, y - 12], [-0.5, y - 4.2], [-m.snub[1], y - 3.8], [-m.snub[0], y - 1.6]], 'x', m.nose, m.nose + 9, col.nose ?? DARK); }
      else c.box(m.nose + 4, last[1] + 1.6, 0, 8, 3.8, 12, 0, col.nose ?? DARK);
      // The dark of the mouth, or the line between the lips.
      if (open > 4) c.box((m.hinge[0] + last[0]) / 2 + 1, lip - 1.4, 0, last[0] - m.hinge[0], 3, 12, 0, mouth);
    });
    if (m.teeth && open > 4) {
      const [a, b, N, l] = m.teeth, zig: P2[] = [[b, lip + 0.5], [a, lip + 0.5]];
      for (let i = 0; i < N; i++) { const u = (b - a) / N; zig.push([a + u * (i + 0.6), lip - l * (i === N - 1 ? 1.5 : 0.9)], [a + u * (i + 1), lip]); }
      c.shape([a - 1, lip - 4, -6, b + 1, lip + 2, 6], (() => { const teeth = poly(zig), f = skull.form(); return (x: number, y: number, z: number) => Math.max(teeth(x, y), f.d(x, Math.max(y, lip + 1.4), z) + 0.3, under[4] * 0.3 - Math.abs(z)); })(), 0xf3ead6);
    }
  });
  k.clay(n('jaw'), { ...base, parent: n('poll'), at: [m.hinge[0], m.hinge[1], 0], rot: [0, 0, -open] }, (c) => c.at([-m.hinge[0], -m.hinge[1], 0], 0, () => {
    put(c, new Strand(m.jaw, 1), col.coat, 0, undefined, { cap: [0, m.cap ?? 0] });
    c.tint(() => c.box(m.hinge[0] + 14, m.jaw[1][1] + m.jaw[1][2] + 1.2, 0, 28, 3, 12, 0, open > 4 ? mouth : DARK));
    if (open > 4) c.limb([m.hinge[0] + 2, m.jaw[1][1] + m.jaw[1][2] - 0.4, 0], [m.jaw[2][0], m.jaw[2][1] + m.jaw[2][2] + 0.5, 0], 1.8, 1.3, 0xc4505a);
  }));
  for (const [id, s] of [['r', 1], ['l', -1]] as const) k.clay(n(`ear${id}`), { ...base, parent: n('poll'), at: [m.earAt[0], m.earAt[1], m.earAt[2] * s], rot: [m.earRot[0] * s, m.earRot[1] * s, m.earRot[2] - ears] }, (c) => c.prism(m.ear, 'z', -0.9, 0.9, col.ear, 0.3));
}

const DOGS: Record<DogKind, { frame: Frame; scale: number; coat: number; mark: number; tail: { len: number; r: readonly number[] } }> = {
  fool: { frame: stout(HOUND, 1.06, 1.08, 1.16), scale: 0.66, coat: 0xf4efe6, mark: 0xc9bec6, tail: { len: 27, r: [2.2, 4.4, 4.8, 0.4] } },
  grey: { frame: HOUND, scale: 1, coat: 0xd9cfcb, mark: 0xb3a6ab, tail: { len: 40, r: [2.8, 2, 1.5, 0.7] } },
  moon: { frame: stout(HOUND, 1.04, 1.1, 1.1), scale: 0.95, coat: 0xd96f35, mark: 0xa5442a, tail: { len: 30, r: [3, 2.6, 2, 0.5] } },
  wolf: { frame: stout(HOUND, 1.08, 1.12, 1.24), scale: 1.05, coat: 0xdcc46c, mark: 0xa98a45, tail: { len: 50, r: [3.6, 7.6, 8, 0.5] } },
};
const SIT: Pose = { hip: [-14, 13], shoulder: [6, 34], arch: 2.5, feet: [[11, 2.4, -82, 0], [14.5, 2.4, -78, 0], [0, 2.4, -6, 0], [3, 2.4, -6, 0]], neck: [74, 62], head: 0, jaw: 0, tail: [214, 186, 170, 150] };
const DOG_POSES: Record<DogPose, Pose> = {
  stand: { hip: [-15, 37], shoulder: [14, 37], arch: 1.5, feet: [[14, 2.4, -82, 0], [18, 2.4, -76, 0], [-21, 2.4, -84, 0], [-14, 2.4, -74, 0]], neck: [62, 46], head: -10, jaw: 0, tail: [212, 238, 222, 190] },
  sit: SIT,
  howl: { ...SIT, neck: [80, 78], head: 26, jaw: 26, tail: [172, 122, 84, 66] },
  bay: { hip: [-15, 34], shoulder: [13.3, 40], arch: 0.5, feet: [[21, 2.4, -64, 0], [12, 2.4, -84, 0], [-25, 2.4, -82, 0], [-13, 2.4, -70, 0]], neck: [80, 88], head: 74, jaw: 24, tail: [140, 108, 84, 70], ears: 62 },
  leap: { hip: [-12, 28], shoulder: [10.2, 46.6], arch: 1, feet: [[41, 54, 12, -30], [38, 34, -22, -46], [-20, 2.4, -80, 0], [-12.5, 2.4, -70, 0]], neck: [80, 66], head: 26, jaw: 22, tail: [118, 86, 40, -10] },
  lie: { hip: [-14, 10.5], shoulder: [14.6, 14.5], arch: 1, feet: [[33, 2.4, -2, 0], [30, 2.4, -2, 0], [3, 2.4, -4, 0], [6, 2.4, -4, 0]], neck: [74, 56], head: -2, jaw: 0, tail: [204, 184, 176, 168] },
};

export function dog(k: Kit, name: string, o: DogOpts = {}): void {
  const { kind = 'grey', pose = 'stand', ...rest } = o, D = DOGS[kind], { coat = D.coat, mark = D.mark, scale = 1, ...node } = rest, f = D.frame, p = DOG_POSES[pose], n = (q: string) => `${name}.${q}`;
  const base = { group: node.group ?? name, res: 2, soft: 0.6 }, pitch = angle(sub(p.shoulder, p.hip)), shaggy = kind === 'fool' || kind === 'wolf';
  /** Place on the trunk: along the back, and height above its middle. */
  const onBack = (x: number, y: number) => spin([x - p.hip[0], y - p.hip[1]], -pitch);
  /** A darker back that ends in a few long points of hair, raked toward the tail. */
  const hair = [-14, -5, 4, 13, 22, 31].map((u, i) => poly([[u - 1, 8], [u + 9, 8], [u - 1 - (i % 2) * 3, -1 - (i % 3) * 2.4]]));
  const paint: Paint = kind !== 'wolf' ? coat : (x, y) => { const [u, h] = onBack(x, y); return h > 7 || hair.some((q) => q(u, h) < 0) ? mark : coat; };
  const S = body(k, name, f, p, {
    paint, legs: coat, dark: mix(coat, DARK, 0.75), res: 1.3, loose: pose === 'leap',
    neck: (c, _p, s) => {
      if (!shaggy) return;
      // A ruff: pointed locks standing off the throat, and off the nape of the wolf.
      for (const [t, side, l] of [[0.84, -1, 9], [0.62, -1, 11], [0.38, -1, 12], ...(kind === 'wolf' ? [[0.74, 1, 9], [0.44, 1, 10]] : [])]) {
        const row = f.collar.reduce((q, r) => (Math.abs(r[0] - t) < Math.abs(q[0] - t) ? r : q)), a = lerp(p.neck[0], p.neck[1], t), at = add(add(s.nape, polar(a, f.neck * t)), polar(a + 90 * side, (side > 0 ? row[2] : row[3]) - 1.5)), e = add(at, polar(a + 180 - side * 38, l));
        c.soft(1, () => c.limb([...at, 0], [...e, 0], 4, 0.1, side > 0 ? mark : coat));
      }
    },
    leg: (c, l, q) => {
      if (!shaggy || q !== 1) return;
      // Feathering down the back of the leg.
      const [a, b] = [l.J[1], l.J[2]], d = sub(b, a), L = size(d), off: P2 = [d[1] / L, -d[0] / L];
      for (const [t, w] of l.hind ? [[0.05, 9], [0.42, 7]] : [[0, 8], [0.36, 8], [0.7, 6]]) c.soft(0.8, () => lock(c, [a[0] + d[0] * t, a[1] + d[1] * t, l.z[1]], [a[0] + d[0] * (t + 0.34) + off[0] * w, a[1] + d[1] * (t + 0.34) + off[1] * w, l.z[1]], 2.2, coat));
    },
  }, { ...node, scale: scale * D.scale });
  snout(k, name, MUZZLE[kind], { coat, dark: mark, ear: mark }, p.jaw, p.ears ?? 0, base);
  k.clay(n('tail'), { ...base, parent: n('tailroot'), res: 1.3, wave: { from: [0, 0, 0], along: [S.tail[0] < -20 ? -30 : -14, 6, 0], amp: [0, 0, 5], cycles: 3, waves: 0.4 } }, (c) => {
    let q: P2 = [0, 0];
    const L = D.tail.len / p.tail.length, rows: number[][] = [[...polar(p.tail[0], -4), D.tail.r[0], D.tail.r[0]]];
    p.tail.forEach((a, i) => { q = add(q, polar(a, L)); const r = D.tail.r[Math.min(3, i)]; rows.push([...q, r, r]); });
    put(c, new Strand(rows), (x, y, z) => (kind === 'wolf' && Math.hypot(x, y) > 30 + Math.abs(z) * 1.4 ? mark : coat));
    // One lock parts from the end of a brush.
    if (shaggy) { const [a, b] = [rows[2], rows[3]], w = polar(p.tail[2] + 90, b[2] * 0.4), e = polar(p.tail[3] + 30, L * 0.6); lock(c, [a[0] + w[0], a[1] + w[1], 0], [b[0] + w[0] + e[0] * 0.8, b[1] + w[1] + e[1] * 0.8, 0], b[2] * 0.62, kind === 'wolf' ? mark : coat, polar(p.tail[2], L * 0.3), 1.1); }
  });
}

/**
 * 'calm' breathes, looks about and swings the tail; 'bark' springs up at you `calls` times a loop; 'howl' keeps the head
 * thrown back, sinks once to draw breath and lifts it again. Give it a held t and the kind and pose the dog was built with.
 */
export function moveDog(r: Rig, name: string, t: number, o: { kind?: DogKind; pose?: DogPose; act?: 'calm' | 'bark' | 'howl'; calls?: number; phase?: number } = {}): void {
  const { kind = 'grey', pose = 'stand', calls = 2, phase = 0 } = o, act = o.act ?? (pose === 'leap' ? 'bark' : pose === 'bay' || pose === 'howl' ? 'howl' : 'calm'), p = DOG_POSES[pose], n = (q: string) => `${name}.${q}`, u = t + phase;
  let ear = 0, jaw = 0, wag = 0;
  if (act === 'bark') {
    // Down, up with a bark, and hang there.
    const [y, pitch, lift, paw, mouth, nod] = keys(u * calls, [[0, 0, 0, 0, 0, 1, 0], [0.34, 0, 0, 0, 0.3, 0.7, 0], [0.5, -4, -8, 0, -1, 0.1, -10], [0.6, 6, 6, 4, 1.2, 1.25, 8], [0.72, 4, 5, 1, 0.6, 1.1, 6], [0.84, -1.5, -2, 0, 0, 0.6, -2], [0.92, 0, 0, 0, 0, 1, 0]]);
    moveBody(r, name, DOGS[kind].frame, p, { y, pitch, neck: pitch * 0.6 + nod * 0.4, head: nod, feet: [[2 * paw, 6 * paw, 16 * paw], [-1 * paw, -4 * paw, -12 * paw], [0, lift, lift * 6], [0, lift, lift * 6]] });
    jaw = mouth; ear = -nod * 1.6; wag = 26 * wave(u, calls * 4);
  } else if (act === 'howl') {
    const [up, mouth] = keys(u, [[0, 0, 1], [0.5, 0, 0.92], [0.62, -1, 0.15], [0.72, -0.9, 0.1], [0.8, 0.22, 1.15], [0.88, 0, 1]]), shake = up > -0.1 ? wave(u, 12) : 0;
    moveBody(r, name, DOGS[kind].frame, p, { y: up * 1.4 + 0.5 * wave(u, 2), pitch: up * 3, neck: up * 16, head: up * (pose === 'bay' ? 52 : 34) + shake, yaw: 0 });
    jaw = mouth + shake * 0.05; ear = up * 26 - shake * 2; wag = 6 * wave(u, 2, 0.2);
  } else {
    const [look, nod] = keys(u, [[0, 0, 0], [0.32, 0, 0], [0.4, -26, -5], [0.62, -24, -3], [0.7, 0, 4], [0.8, 0, 0]]);
    moveBody(r, name, DOGS[kind].frame, p, { y: 0.7 * wave(u, 3), pitch: 0.5 * wave(u, 3), neck: 1.2 * wave(u, 3, -0.1), head: nod + 1.5 * wave(u, 3, -0.2), yaw: look });
    ear = 4 * wave(u, 3, 0.3) + nod; wag = 12 * wave(u, 4);
  }
  if (p.jaw) r.turn(n('jaw'), 0, 0, p.jaw * (1 - jaw)); else r.turn(n('jaw'), 0, 0, act === 'calm' ? 0 : -18 * Math.max(0, jaw));
  for (const id of ['r', 'l']) r.turn(n(`ear${id}`), 0, 0, ear);
  const a = p.tail[0] * RAD;
  r.turn(n('tailroot'), wag * Math.sin(a), -wag * Math.cos(a), 0);
}

// ================================================================= the lion
export type LionPose = 'stand' | 'walk' | 'held' | 'lie' | 'sit';
export interface LionOpts extends NodeOpts { pose?: LionPose; /** Smith's mane of spiral curls (always for 'held'). */ curls?: boolean; coat?: number; /** The dark between the locks, and the locks. */ mane?: readonly [number, number] }
const LION: Frame = {
  fore: [14, 19, 10], hind: [17, 19, 13],
  trunk: [[-0.28, -2, 6, 9, 6], [0, 0, 13, 12, 9.5], [0.3, 0, 11, 11, 8.6], [0.6, 0, 12, 15, 10.4], [0.9, 0, 14, 17, 11.5], [1.15, 0, 13, 15, 10], [1.35, 0, 8, 9, 6.5]],
  foreleg: [[0, -0.9, -1, 8, 9, 6], [0, -0.1, 0, 10.5, 11, 7.6], [0, 0.6, 0, 8.5, 9, 7], [1, 0, 0, 6.6, 7, 6.2], [1, 0.4, 0, 5.2, 5.4, 5], [1, 0.85, 0, 4.2, 4.4, 4.3], [2, 0, 0, 4.4, 4.4, 4.6], [2, 0.5, 0, 3.8, 4, 4.2]],
  hindleg: [[0, -0.5, 0, 11, 11, 7.5], [0, 0, 0, 13.5, 13.5, 8.6], [0, 0.6, 0, 11.6, 12.4, 8.2], [1, 0, 0, 7.4, 9.6, 7.2], [1, 0.4, 0, 5.4, 6.6, 6], [1, 0.85, 0, 3.6, 4.4, 4.1], [2, 0, 0, 3.6, 4.8, 4.2], [2, 0.5, 0, 3.4, 3.6, 3.8]],
  neck: 22, root: [4, 8], collar: [[-0.25, 0, 13, 16, 10], [0, 0, 12, 15, 10], [0.4, 0.6, 10, 12, 9], [0.8, 0.6, 8.6, 10, 8], [1, 0, 8, 8.6, 7.6]],
  z: [9, 8.4, 8, 8.6], paw: [10, 4, 5.4],
};
const PROWL: Pose = { hip: [-21, 44], shoulder: [18, 42], arch: -1, feet: [[17, 4, -82, 0], [24, 4, -76, 0], [-29, 4, -84, 0], [-20, 4, -78, 0]], neck: [44, 34], head: -14, jaw: 0, tail: [236, 262, 250, 200, 150] };
const LION_POSES: Record<LionPose, Pose> = {
  stand: PROWL, walk: { ...PROWL, feet: [[19, 4, -80, 0], [19, 4, -80, 0], [-25, 4, -82, 0], [-25, 4, -82, 0]] },
  held: { hip: [-19, 50], shoulder: [17, 40], arch: -1, feet: [[33, 4, -64, 0], [16, 4, -84, 0], [-15, 4, -70, 0], [-28, 4, -86, 0]], neck: [62, 72], head: 32, jaw: 27, tail: [236, 270, 296, 330, 16], ears: 26 },
  sit: { hip: [-18, 18], shoulder: [11, 44], arch: 3, feet: [[16, 4, -84, 0], [21, 4, -78, 0], [2, 4, -8, 0], [6, 4, -8, 0]], neck: [66, 50], head: -4, jaw: 0, tail: [214, 184, 170, 160, 120] },
  lie: { hip: [-20, 15], shoulder: [18.6, 20], arch: 1.5, feet: [[42, 4, -2, 0], [38, 4, -2, 0], [2, 4, -4, 0], [6, 4, -4, 0]], neck: [66, 44], head: -4, jaw: 0, tail: [210, 186, 178, 172, 130] },
};
const LION_HEAD: Muzzle = {
  // A straight broad bridge, a square muzzle, a deep chin.
  skull: [[-5, 1, 6.5, 8, 7.4], [1, 2.4, 7.6, 9.4, 9.2], [6.5, 2.4, 7.4, 9, 9.4], [10.5, 1.4, 6.6, 8, 8.4], [13, 0, 5.6, 6.6, 6.6], [17.5, -1, 5, 5.4, 6], [21.6, -1.7, 4.7, 4.9, 5.8], [23.4, -1.8, 4, 4.4, 4.8]],
  jaw: [[4, -6.6, 2.6, 4.4, 6.2], [12, -7, 2, 4.2, 5.6], [18, -6.8, 1.8, 4.6, 5.2], [21.8, -6.4, 1.4, 4.2, 4.4]], hinge: [5, -6], cap: 1.2,
  eye: [[7.8, 6.2], [15.4, 1.8], [10.4, 1.8]], nose: 21.4, snub: [3.2, 1.4], teeth: [14, 23.4, 3, 3.4], ear: [[-3.4, -2], [3, -2], [4.2, 2], [2.4, 5.6], [-1, 6.2], [-3.8, 3]], earAt: [-1, 7.6, 7], earRot: [36, 0, 8],
};
/** Per tier, from the shoulders to the face: place on the neck, then for every lock degrees round from the crest, length, thickness, sideways sweep, curl. */
const MANE: readonly (readonly [number, readonly (readonly [number, number, number, number, number])[]])[] = [
  [0.04, [[4, 17, 4.8, 0.05, 0.8], [44, 21, 5.4, 0.1, 0], [82, 25, 5.8, 0.02, 0.7], [118, 18, 5, 0.12, 0], [150, 20, 5.4, 0, 1], [180, 15, 4.6, 0, 0.8]]],
  [0.52, [[22, 19, 4.8, 0.1, 0.9], [62, 23, 5.4, 0.16, 0], [98, 17, 5, 0.04, 0.8], [134, 23, 5.4, 0.1, 0], [168, 18, 4.8, 0, 1]]],
  [1.06, [[0, 13, 4, 0, 0.8], [38, 18, 4.6, 0.14, 0], [76, 22, 5, 0.1, 0.6], [112, 16, 4.6, 0.16, 0], [148, 19, 4.8, 0.04, 1], [180, 12, 4, 0, 0]]],
];
export function lion(k: Kit, name: string, o: LionOpts = {}): void {
  const { pose = 'stand', coat = 0xe05a32, mane = [0x7a1f24, 0xc43c28], curls = pose === 'held', ...node } = o, p = LION_POSES[pose], f = LION, n = (q: string) => `${name}.${q}`, base = { group: node.group ?? name, res: 2, soft: 0.7 };
  const S = body(k, name, f, p, { paint: coat, dark: mix(coat, DARK, 0.7), res: 1.1, loose: pose === 'walk' }, node);
  const gentle = pose === 'held';
  snout(k, name, gentle ? { ...LION_HEAD, eye: undefined, teeth: [15, 23, 4, 1.7] } : LION_HEAD, { coat, dark: mane[0], ear: coat }, p.jaw, p.ears ?? 0, base);
  if (gentle) {
    // An eye that looks up at her, and can close; a tongue.
    const f = new Strand(LION_HEAD.skull, 1).form(), shell = (c: Clay, out: readonly P2[], col: number, d = 0.25) => { const g = poly(out), x = out.map((q) => q[0]), y = out.map((q) => q[1]); c.shape([Math.min(...x), Math.min(...y), -11, Math.max(...x), Math.max(...y), 11], (a, b, z) => Math.max(g(a, b), f.d(a, b, z) - d, -f.d(a, b, z) - 0.7), col); };
    k.clay(n('eye'), { ...base, res: 2.6, parent: n('poll') }, (c) => { shell(c, [[6.2, 3.4], [8.2, 6], [11.4, 5.9], [15.4, 2.6], [11, 1.8], [8, 2]], mane[0]); shell(c, [[8, 3.4], [9, 4.5], [11.2, 4.4], [13.2, 3], [10.8, 2.5], [8.9, 2.6]], 0xfff4e0, 0.4); shell(c, [[9.9, 4.7], [11.7, 4.5], [11.8, 3.5], [10.9, 2.9], [10, 3.3]], DARK, 0.5); });
    // Shut: the lid is one dark bow with its lashes at the outer end, and the closed mouth a line from the lip back into the cheek.
    k.clay(n('lid'), { ...base, res: 3, parent: n('poll') }, (c) => {
      shell(c, [[6.4, 3.6], [8.4, 6.2], [11.6, 6], [14.6, 3], [11, 1.6], [8, 1.8]], coat);
      shell(c, [[5.2, 4.6], [6.6, 3.1], [9, 2.2], [12, 2.3], [15.4, 3.6], [15.2, 2.6], [12.2, 1.1], [8.8, 0.9], [5.8, 2.2], [4, 4.2]], DARK, 0.6);
      shell(c, [[7, 7], [9.6, 7.6], [12.6, 6.6], [15, 4.9], [12.4, 5.8], [9.4, 6.6]], mane[0], 0.45);
    });
    k.clay(n('shut'), { ...base, res: 3, parent: n('poll') }, (c) => { shell(c, [[23.6, -4.2], [17, -5], [11, -5.3], [6.6, -4.6], [3.6, -2.4], [3, -3.2], [6, -6.2], [11, -7], [17, -6.8], [23.6, -6.2]], DARK, 0.7); });
    k.clay(n('tongue'), { ...base, res: 2, parent: n('jaw'), at: [6, 2, 0] }, (c) => c.tube([[0, -0.6, 0], [7, 0, 0], [13.6, 0.4, 0], [18.4, 2.2, 0], [20.4, 6.4, 0]], [2.6, 3.2, 3.2, 2.9, 0.9], 0xe8737a, 0.45));
  }
  // The mane: a dark mass, and over it three tiers of heavy locks swept back from the face. No two are alike, and those that reach the outline curl.
  const line = (t: number): P2 => (t < 0.5 ? polar(p.neck[0], f.neck * t) : add(polar(p.neck[0], f.neck * 0.5), polar(p.neck[1], f.neck * (t - 0.5)))), way = (t: number) => lerp(p.neck[0], p.neck[1], clamp(t));
  const high = (t: number) => lerp(13.5, 10, t), low = (t: number) => lerp(17.5, 10.5, t), wide = (t: number) => lerp(16, 9.6, Math.min(1, t * 1.2));
  k.clay(n('mane'), { ...base, parent: n('nape'), res: 1.2 }, (c) => put(c, new Strand([-0.45, -0.1, 0.25, 0.6, 1.05].map((t) => [...line(t), high(t) + 1.6, low(Math.max(0, t)), Math.min(16, wide(t)) + 0.8])), mane[0]));
  // Neighbours belong to different parts, so that ink runs between them; every third is a shade deeper.
  if (curls) {
    // Curl beside curl, from the cheeks down to the breast: round lobes, on each one stroke that winds inward. No two alike.
    const place = (t: number, w0: number, s: number, o: number): V3 => {
      const at = line(t), q = clamp(t), w = w0 * RAD, C = Math.cos(w), up = polar(way(t) + 90, 1), d = (C > 0 ? high(q) : low(q)) + 1.6 + o;
      return [at[0] + up[0] * C * d, at[1] + up[1] * C * d, s * Math.sin(w) * (Math.min(16, wide(q)) + 0.8 + o)];
    };
    for (let part = 0; part < 3; part++) k.clay(n(`mane${part + 1}`), { ...base, group: `${base.group}.mane${part}`, parent: n('mane'), res: 1.25, turn: 0.1 }, (c) => [-1.12, -0.72, -0.32, 0.08, 0.48, 0.84, 1.12].forEach((t, j) => {
      for (const s of [1, -1]) for (let i = 0; i < 6; i++) {
        const w0 = 12 + (i + (j % 2) / 2) * 33 + ((i * 7 + j * 3) % 5) * 1.6, R = (j > 4 ? 4.3 : 5.2) + ((i * 5 + j * 3) % 4) * 0.42;
        // Only the breast hangs that low; the shoulder stays bare.
        if (w0 > 184 || (t < -0.6 && w0 < 84) || (t < -0.2 && w0 < 40) || (i + j * 2) % 3 !== part) continue;
        const m = place(t, w0, s, -R * 0.42), a = place(t + 0.1, w0, s, -R * 0.42), b = place(t, w0 + 6, s, -R * 0.42), A = sub3(a, m), B = sub3(b, m), turn = (i + j) % 2 ? 1 : -1, red = (i * 2 + j) % 5 < 2 ? mix(mane[1], coat, 0.45) : mane[1], start = i * 1.9 + j;
        c.ball(m[0], m[1], m[2], R, (x, y, z) => {
          const q: V3 = [x - m[0], y - m[1], z - m[2]], u = q[0] * A[0] + q[1] * A[1] + q[2] * A[2], v = q[0] * B[0] + q[1] * B[1] + q[2] * B[2], r = Math.hypot(u, v) / R, k1 = r / 0.46 - (turn * Math.atan2(v, u) + start) / (2 * Math.PI);
          return r < 0.94 && r > 0.1 && Math.abs(k1 - Math.floor(k1) - 0.5) < 0.17 ? mane[0] : red;
        });
      }
    }));
  } else for (let part = 0; part < 3; part++) k.clay(n(`mane${part + 1}`), { ...base, parent: n('mane'), res: 0.66 }, (c) => MANE.forEach(([t, locks], j) => {
    for (const s of [1, -1]) locks.forEach(([w0, L, r, sweep, curl], i) => {
      const mid = w0 < 10 || w0 > 175;
      if ((mid && s < 0) || (i + j * 2) % 3 !== part) return;
      // The two halves differ a little; a lock on the middle line is made once.
      const w = (w0 + (mid || s > 0 ? 0 : [9, -8, 7][j])) * RAD, C = Math.cos(w), Z = Math.sin(w) * s, up = polar(way(t) + 90, 1), ahead = polar(way(t), 1), at = line(t), side = Z < 0 ? -1 : 1, lift = (i % 2) * 1.8 + j * 0.6;
      // back along the neck, round it (downward), out from it
      const q = (b: number, d: number, o: number): V3 => {
        const u = t - (b * L) / f.neck, R = (C > 0 ? high(u) : low(u)) + o + lift, x = C * R - Math.abs(Z) * d * L, z = Z * (wide(u) + o + lift) + side * Math.max(0, C) * d * L;
        return [at[0] - ahead[0] * b * L + up[0] * x, Math.max(3 + r * 0.6 - S.nape[1], at[1] - ahead[1] * b * L + up[1] * x), z];
      };
      // A curled tip turns up and over like a breaking wave.
      const h = curl * 0.26 * L, Q = [q(-0.1, 0, -2.5), q(0.3, sweep * 0.2, 1), q(0.68, sweep * 0.7, 1.6), ...(curl ? [q(0.98, sweep, 2.4), q(1.16, sweep, 2.4 + h * 0.6), q(1.12, sweep, 2.4 + h * 1.3), q(0.92, sweep, 2.4 + h * 1.5)] : [q(1, sweep * 1.3, 1.6), q(1.28, sweep * 2.2, 1)])];
      c.tube(Q, curl ? [r * 0.6, r, r * 0.86, r * 0.62, r * 0.48, r * 0.3, 0.05] : [r * 0.6, r, r * 0.86, r * 0.5, 0.05], part === 1 ? mix(mane[1], mane[0], 0.42) : mane[1]);
    });
  }));
  k.clay(n('tail'), { ...base, parent: n('tailroot'), res: 1.2 }, (c) => {
    let q: P2 = [0, 0];
    const rows: number[][] = [[...polar(p.tail[0], -5), 3.6, 3.6]];
    p.tail.forEach((a, i) => { q = add(q, polar(a, 14)); const r = [3, 2.4, 2, 1.8, 1.6][i]; rows.push([...q, r, r]); });
    put(c, new Strand(rows), coat);
    // The tuft: one flame that curls over, with a short lick beside it.
    const flame = (turn: readonly number[], l: number, r: readonly number[], w: number) => { let g = q; const Q: V3[] = [[q[0], q[1], 0]]; for (const d of turn) { g = add(g, polar(p.tail[4] + d, l)); Q.push([g[0], g[1], 0]); } c.tube(Q, r, mane[w], 0.85); };
    flame([-40, 0, 62, 138, 214], 5.4, [1.8, 4, 4.4, 3.2, 1.8, 0.1], 1);
    flame([-70, -30, 14], 5, [1.6, 2.8, 2, 0.1], 1);
  });
}

/** The lion in her hands, all 0–1: jaws closed, head leaned into her palm, tongue out, the tip of it raised; `breath` −1…1. */
export interface Held { press?: number; lean?: number; tongue?: number; lift?: number; shut?: boolean; breath?: number }
const yielding = ({ press = 0, lean = 0, breath = 0 }: Held): Move => ({ x: 1.4 * lean, y: 0.6 * breath - 1.6 * lean, pitch: -1.4 * lean, neck: -5 * lean + 0.6 * breath, head: -9 * press + 5 * lean + breath });
/** Where a point of his head is now (x forward from the base of the skull, y up) in the lion's own plane: for the hands that hold him. */
export function lionHead(p: P2, m: Held = {}): P2 {
  const P = LION_POSES.held, s = solve(LION, P), q = yielding(m), mid = add(s.mid, [q.x ?? 0, q.y ?? 0]);
  return add(add(add(mid, spin(sub(s.nape, s.mid), q.pitch ?? 0)), spin(sub(s.poll, s.nape), q.neck ?? 0)), spin(p, P.head + (q.head ?? 0)));
}
/**
 * 'walk' (build with pose 'walk'), 'calm', or 'held': she presses his jaws, he yields and leans into her hands. `steps` = strides
 * per loop; the ground should pass 45 units a stride. Give it a held t and the pose the lion was built with.
 */
export function moveLion(r: Rig, name: string, t: number, o: { pose?: LionPose; act?: 'walk' | 'calm' | 'held'; steps?: number; phase?: number; /** 'held': what he does now; leave it out and he does it by himself. */ held?: Held } = {}): void {
  const { pose = 'stand', steps = 3, phase = 0 } = o, act = o.act ?? (pose === 'walk' || pose === 'held' ? pose : 'calm'), p = LION_POSES[pose], n = (q: string) => `${name}.${q}`, u = t + phase;
  let swish = 10 * wave(u, 2), jaw = 0, lag = 0;
  if (act === 'walk') {
    const s = u * steps;
    moveBody(r, name, LION, p, { y: -1.2 + 1.1 * wave(s, 2, 0.1), pitch: 1.2 * wave(s, 2, 0.3), neck: 2.4 * wave(s, 2, 0.05), head: 2 * wave(s, 2, -0.08), yaw: 3 * wave(s), feet: gait(s, 28, 8) });
    lag = -2.4 * wave(s, 2, -0.12); swish = 14 * wave(s, 1, 0.2);
  } else if (act === 'held') {
    const [a, b] = keys(u, [[0, 0, 0], [0.36, 0, 0], [0.52, 1, 1], [0.72, 0.9, 0.8], [0.88, -0.12, 0], [0.95, 0, 0]]), h = o.held ?? { press: a, lean: b, breath: wave(u, 3) }, { press = 0, lean = 0, tongue = 1 - press, lift = 0, shut = press > 0.7 } = h;
    moveBody(r, name, LION, p, yielding(h));
    jaw = press * 0.97; lag = 3 * lean;
    r.move(n('tongue'), -13 * (1 - tongue), 0, 0); r.turn(n('tongue'), 0, 0, 16 * lift - 8 * (1 - tongue)); r.show(n('tongue'), tongue > 0.05);
    r.show(n('eye'), !shut); r.show(n('lid'), shut); r.show(n('shut'), press > 0.86 && tongue <= 0.05);
  } else {
    const [look, nod] = keys(u, [[0, 0, 0], [0.4, 0, 0], [0.5, -20, -4], [0.7, -18, -2], [0.8, 0, 0]]);
    moveBody(r, name, LION, p, { y: 0.8 * wave(u, 3), pitch: 0.4 * wave(u, 3), neck: 1.2 * wave(u, 3, -0.1), head: nod + 1.4 * wave(u, 3, -0.2), yaw: look });
    lag = 1.4 * wave(u, 3, -0.25);
  }
  r.turn(n('jaw'), 0, 0, p.jaw * jaw); r.turn(n('mane'), 0, 0, lag);
  // The locks follow one after the other.
  for (const i of [1, 2, 3]) r.turn(n(`mane${i}`), 0, 0, lag * 0.25 * i + 0.8 * wave(u, 2, i * 0.13));
  for (const id of ['r', 'l']) r.turn(n(`ear${id}`), 0, 0, -lag * 3);
  const a = p.tail[1] * RAD;
  r.turn(n('tailroot'), swish * Math.sin(a), -swish * Math.cos(a), 0);
}

// ---- studio ------------------------------------------------------------------------------------------
const stage = (k: Kit, ground = 0xd9b468, sky = 0x9ad2e4) => {
  k.hold(48);
  k.sky({ stops: [[-0.2, mix(sky, 0xffffff, 0.5)], [0.3, sky]] });
  k.light({ dir: [-0.5, 0.7, 0.5], tones: 'day', ink: 0.55, area: { r: 170, at: [0, 40, 0] } });
  k.land({ rect: [-260, -200, 260, 200], color: ground });
};
export const dogs = defineScene({ loop: 6, build(k) {
  stage(k, 0x8fa24e);
  dog(k, 'g', { at: [-205, 0, 0] }); dog(k, 's', { at: [-118, 0, 0], pose: 'sit' }); dog(k, 'l', { at: [-45, 0, 30], pose: 'lie' });
  dog(k, 'f', { at: [28, 0, 0], kind: 'fool', pose: 'leap' }); dog(k, 'm', { at: [98, 0, 0], kind: 'moon', pose: 'bay' }); dog(k, 'w', { at: [196, 0, 0], kind: 'wolf', pose: 'howl' });
}, tick: (r, t) => { const u = held(t, 48); moveDog(r, 'g', u); moveDog(r, 's', u, { pose: 'sit', phase: 0.3 }); moveDog(r, 'l', u, { pose: 'lie', phase: 0.6 }); moveDog(r, 'f', u, { kind: 'fool', pose: 'leap' }); moveDog(r, 'm', u, { kind: 'moon', pose: 'bay' }); moveDog(r, 'w', u, { kind: 'wolf', pose: 'howl', phase: 0.4 }); }, audio: { layers: [] } });
export const lions = defineScene({ loop: 6, build(k) { stage(k, 0x8fa24e, 0xf0d85a); lion(k, 'a', { at: [-190, 0, 0], pose: 'held' }); lion(k, 'b', { at: [-60, 0, 0], pose: 'walk' }); lion(k, 'c', { at: [70, 0, 0], pose: 'lie' }); lion(k, 'd', { at: [190, 0, 0], pose: 'sit' }); },
  tick: (r, t) => { const u = held(t, 48); moveLion(r, 'a', u, { pose: 'held' }); moveLion(r, 'b', u, { pose: 'walk' }); moveLion(r, 'c', u, { pose: 'lie' }); moveLion(r, 'd', u, { pose: 'sit' }); }, audio: { layers: [] } });
export const lionHeld = defineScene({ loop: 6, build(k) { stage(k, 0x8fa24e, 0xf0d85a); lion(k, 'a', { pose: 'held', rot: [0, 180, 0] }); }, tick: (r, t) => moveLion(r, 'a', held(t, 48), { pose: 'held' }), audio: { layers: [] } });
