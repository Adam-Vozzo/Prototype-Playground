/**
 * Small animals. All face +x and stand on y = 0 unless it says otherwise; a person is 120 high. Smith draws them larger than life,
 * and so are they. Every builder takes the usual placement (at, rot, scale, parent, group) next to its own options; turn one to the viewer with
 * rot [0, -90, 0]. Movers want the name it was built with and the loop time t; all of them come back to where they began.
 *
 *   rabbit(k, name, {coat, mark})                  Sits on its long feet, ears up. 32 long, 32 high to the ear tips; 4k triangles.
 *   moveRabbit(r, name, t, {act, u, way, hops})    'sit': breathes, turns an ear. 'bound': u 0 → 1 brings it `way` units in `hops` leaps to its place.
 *   cat(k, name, {coat, eyes})                     The black cat, sitting upright, tail along the ground. 32 high; 4k.
 *   moveCat(r, name, t, {look, paw, blink, …})     Breathes, blinks, glances aside, flicks the end of its tail; or looks, strikes and blinks when told.
 *   falcon(k, name, {plumage, hood, open})         Hooded; the origin is under its feet (put it on the glove), its tail hangs 5 lower. 35 high; 2.5k,
 *                                                  and 2k more for each wing it can open: 'right' (+z), 'left', 'both'.
 *   moveFalcon(r, name, t, {open, from, to})       Shifts on the fist, throws the wing out between `from` and `to`. Same `open` as built.
 *   ibis(k, name, {plumage})                       Wings half raised, sickle bill. 36 high, 37 long; 5k.
 *   moveIbis(r, name, t)                           Lifts its wings, dips its bill.
 *   dove(k, name, {plumage, wafer})                Comes straight down with the wafer; lies in the picture plane, origin = tip of its beak. 56 wide, 55 high; 7k.
 *   moveDove(r, name, t, {beats, amp, lower, way}) Hangs on small wingbeats; lower 0 → 1 brings it down by `way`.
 *   fish(k, name, {colors, bend, jaw})             36 long, origin in its middle, bent like a leaping fish; 1.4k.
 *   moveFish(r, name, t, {act, …})                 'pop' (u, rise) up out of a cup; 'leap' (rise, way, from, to) in a bow over the sea; 'swim'.
 *   crayfish(k, name, {colors})                    Lies flat, 97 long with its claws, 64 across the legs; 7k. Seen from above, climbing the picture: rot [0, 90, 74].
 *   moveCrayfish(r, name, t, {steps, snap})        Works its legs, snaps; slide the whole of it with r.move.
 *   serpent(k, name, {path, span, r, joints, …})   One snake along any path, tail first; 3–5k. SERPENT = its colours: green, gold, black, blue.
 *   moveSerpent(r, name, t, opts, {slide, rear, to})   Glides along the path, lifts its head, flicks its tongue. opts = the object it was built with.
 *   coil({y0, y1, turns, r}) · twine({y0, y1, w, n, side}) · swim(a, b, {w, n})
 *                                                  Paths: round a tree or a waist · one of the two on a caduceus (side 1 and −1) · in waves from a to b.
 *   salamander(k, name, {colors, marks})           48 long with its tail, head up; 1.8k.
 *   moveSalamander(r, name, t, {way, from, to})    Scuttles ahead and back, still in between.
 *   snail(k, name, {colors})                       22 long, 12 high; 1k.
 *   moveSnail(r, name, t, {way})                   Creeps ahead and back, feels about with its horns.
 *   butterflies(k, name, {n, spread, size, …})     A flight of n, scattered over `spread`; 300 triangles each.
 *   flutter(r, name, t, {n, beats, drift})         Quick beats and glides. Same n as built.
 *   showSmall, showHop, showDove, showWater, showSnakes, showCrawl, showFly   Turntable scenes for the studio.
 *
 * Fur, bones and heads come from beasts.ts, feathers from wings.ts. Plumage = {body, covert, long, line, horn}: five colours of a bird.
 */
import { curve, type Clay, type Paint, type P2, type V3 } from '../engine/clay';
import { mix } from '../engine/color';
import { defineScene, ease, held, keys, wave, type Kit, type NodeOpts, type Rig } from '../engine/kit';
import { body, clamp, DARK, lerp, lock, moveBody, polar, put, RAD, snout, Strand, type Frame, type Muzzle, type Pose } from './beasts';
import { feather } from './wings';

// ================================================================= rabbit
export interface RabbitOpts extends NodeOpts { coat?: number; mark?: number }
const HARE: Frame = {
  fore: [15, 15, 7], hind: [19, 22, 17],
  trunk: [[-0.35, -1, 7, 9, 7], [0, 0, 16.5, 12.5, 12], [0.35, 1, 16, 13, 11.6], [0.7, 0, 12.5, 12, 9.6], [1, 0, 10, 11, 8.4], [1.25, 0, 7, 8, 6.2]],
  foreleg: [[0, -0.6, 0, 7, 8, 5.5], [0, 0, 0, 7.4, 8.2, 6], [0, 0.6, 0, 5.5, 6, 5], [1, 0, 0, 4.2, 4.6, 4.2], [1, 0.5, 0, 3.2, 3.2, 3.2], [2, 0, 0, 3, 3, 3.2], [2, 0.5, 0, 2.8, 2.8, 3]],
  hindleg: [[0, -0.4, 0, 11, 11, 8], [0, 0, 0, 14, 14, 8.8], [0, 0.6, 0, 11.5, 12.5, 8.2], [1, 0, 0, 7, 8.6, 7], [1, 0.5, 0, 5, 6, 5.2], [2, 0, 0, 3.9, 4.4, 4.4], [2, 0.5, 0, 3.4, 3.4, 3.9]],
  neck: 9, root: [4, 5], collar: [[-0.4, 0, 9.6, 10.6, 7.6], [0, 0, 9.4, 10.4, 7.6], [0.5, 0, 8.4, 9.2, 7], [1, 0, 7.4, 7.8, 6.8]],
  z: [6, 5.5, 8.4, 8.8], paw: [7, 3, 3.4],
};
const HARE_SIT: Pose = { hip: [-14, 17], shoulder: [11.5, 22], feet: [[17, 3, -84, 0], [20.5, 3, -78, 0], [6, 3, -4, 0], [8, 3, -4, 0]], neck: [50, 40], head: -12, jaw: 0, tail: [150] };
const HARE_HEAD: Muzzle = {
  skull: [[-5, 0.7, 5.6, 6.6, 5.4], [0, 1.6, 7.6, 8.2, 7], [6, 1.6, 7.6, 8, 7.2], [10.5, 0.4, 6.4, 7, 6.2], [14.4, -1.2, 5, 5.4, 5], [16.8, -1.8, 3.4, 3.8, 3.6]],
  jaw: [[4.5, -5.4, 2.4, 3, 4.4], [9.5, -6, 2, 2.6, 3.8], [13.6, -5.8, 1.4, 1.8, 2.8]], hinge: [5, -5.4], cap: 1.4,
  eye: [[5.6, 5.6], [11.4, 3], [7.4, 1.6]], nose: 15.8, ear: [[-2.4, -1], [2.4, -0.5], [4.4, 12], [2.4, 26], [-0.6, 33], [-2.8, 24], [-3.8, 9]], earAt: [-1.6, 6.6, 3.4], earRot: [12, 14, 26],
};
export function rabbit(k: Kit, name: string, o: RabbitOpts = {}): void {
  const { coat = 0xb8502f, mark = 0x7e3126, scale = 1, ...node } = o, n = (q: string) => `${name}.${q}`, base = { group: node.group ?? name, res: 1.5, soft: 0.7 };
  body(k, name, HARE, HARE_SIT, { paint: coat, dark: mark, res: 0.8, loose: true }, { ...node, scale: scale * 0.45 });
  snout(k, name, HARE_HEAD, { coat, dark: mark, ear: mark }, 0, 0, base);
  k.clay(n('tail'), { ...base, parent: n('tailroot') }, (c) => c.limb([-2, 0, 0], [-6, 5, 0], 4.6, 1.6, 0xf0e2cc));
}
/**
 * 'sit': breathes, turns an ear, twitches. 'bound': comes `way` units in `hops` leaps while u runs 0 → 1 and stays seated where it
 * was built, so ease u with keys(); u > 1 leaves again the same distance ahead.
 */
export function moveRabbit(r: Rig, name: string, t: number, o: { act?: 'sit' | 'bound'; u?: number; way?: number; hops?: number; phase?: number } = {}): void {
  const { act = 'sit', u = 1, way = 60, hops = 3, phase = 0 } = o, n = (q: string) => `${name}.${q}`, v = t + phase;
  const [prick, look] = keys(v, [[0, 0, 0], [0.3, 0, 0], [0.36, -20, -9], [0.55, -16, -7], [0.62, 0, 0], [0.8, 0, 3], [0.9, 0, 0]]);
  if (act === 'bound' && u !== 1) {
    // Rise on the hind feet, stretch out over the ground, land on the forepaws, swing the hind legs up under the body.
    const q = (((u * hops) % 1) + 1) % 1, [y, pitch, fx, fy, hx, hy, ha, head] = keys(q, [[0, 0, 0, 0, 0, 0, 0, 0, 0], [0.16, 13, 18, 10, 16, -10, 0, -50, -6], [0.4, 18, 6, 24, 13, -62, 11, -122, 0], [0.62, 7, -11, 9, 0, -52, 21, -128, 8], [0.78, 8, -5, 4, 0, -32, 1, -92, 6], [0.9, 2, 0, 0, 0, 0, 0, 0, 2]]);
    const i = Math.floor(u * hops), across = clamp((q - 0.1) / 0.72), d = ((i + ease(across)) / hops - 1) * way;
    moveBody(r, name, HARE, HARE_SIT, { y, pitch, neck: pitch * 0.3, head: head - pitch * 0.4, feet: [[fx, fy, -fy * 1.4], [fx + 3, fy * 0.8, -fy], [hx, hy, ha], [hx + 3, hy, ha]] });
    r.move(name, d, 0);
    for (const id of ['r', 'l']) r.turn(n(`ear${id}`), 0, 0, 8 + y * 1.6);
    return;
  }
  moveBody(r, name, HARE, HARE_SIT, { y: 0.5 * wave(v, 4), head: look + 0.8 * wave(v, 4, -0.2), neck: 0.4 * look });
  r.turn(n('earr'), prick * 0.6, 0, prick * 0.5); r.turn(n('earl'), 0, 0, prick);
}

// ================================================================= cat
export interface CatOpts extends NodeOpts { coat?: number; eyes?: number }
const CAT: Frame = {
  fore: [10, 14, 6], hind: [13, 15, 9],
  trunk: [[-0.35, -1, 6, 8, 6], [0, 0, 11, 10, 9.6], [0.35, 0, 10.4, 10, 9.2], [0.7, 0, 9.4, 10.4, 8], [1, 0, 8.4, 10.6, 7.2], [1.25, 0, 6, 8, 5.6]],
  foreleg: [[0, -0.7, 0, 6, 6.6, 4.6], [0, 0, 0, 6.6, 7, 5], [0, 0.6, 0, 5, 5.4, 4.2], [1, 0, 0, 3.8, 4, 3.6], [1, 0.5, 0, 3, 3, 2.9], [2, 0, 0, 2.8, 2.8, 2.8], [2, 0.5, 0, 2.6, 2.6, 2.8]],
  hindleg: [[0, -0.4, 0, 9, 9, 6.6], [0, 0, 0, 11, 11, 7.6], [0, 0.6, 0, 9.4, 10, 7.4], [1, 0, 0, 6, 7, 6.4], [1, 0.5, 0, 4.2, 5, 4.6], [2, 0, 0, 3, 3.6, 3.4], [2, 0.5, 0, 2.8, 2.8, 3.2]],
  neck: 13, root: [1, 5], collar: [[-0.3, 0, 8.4, 9.4, 6.4], [0, 0, 7.4, 8.4, 6.2], [0.5, 0, 6.2, 6.8, 5.6], [1, 0, 5.6, 5.8, 5.4]],
  z: [4.8, 3.6, 7.4, 8], paw: [5.4, 2.6, 2.9],
};
const CAT_SIT: Pose = { hip: [-12, 12.5], shoulder: [2, 30], arch: 2.5, feet: [[7.5, 2.6, -84, 0], [7.5, 2.6, -84, 0], [2, 2.6, -6, 0], [2, 2.6, -6, 0]], neck: [82, 74], head: -6, jaw: 0, tail: [200] };
const CAT_HEAD: Muzzle = {
  skull: [[-5, 0.5, 5, 6, 5.6], [0, 1.2, 7, 7.4, 8], [5, 0.8, 6.4, 7, 8], [8.6, -1, 4.2, 5, 5.4], [11.4, -2.4, 2.4, 3, 3.8], [12.8, -2.6, 1.8, 2.4, 2.8]],
  jaw: [[3, -5.6, 2, 2.4, 4], [8, -6, 1.6, 2, 3.2], [10.6, -5.8, 1, 1.3, 2.2]], hinge: [3.6, -5.6], cap: 0.6,
  gaze: [[[1.3, 1], [2.8, 3], [7.2, 5], [6.2, 2.4], [3.8, 0.9]]],
  nose: 11.8, ear: [[-4, -2], [4.2, -2], [1.4, 5], [0, 9.4], [-2, 5]], earAt: [0, 7, 5.2], earRot: [14, -62, 0],
};
export function cat(k: Kit, name: string, o: CatOpts = {}): void {
  const { coat = 0x2f2a38, eyes = 0xf2cf45, scale = 1, ...node } = o, n = (q: string) => `${name}.${q}`, dark = mix(coat, 0x000000, 0.4), base = { group: node.group ?? name, res: 2, soft: 0.6 };
  body(k, name, CAT, CAT_SIT, {
    paint: coat, dark, res: 0.95,
    // Pointed fur on the breast.
    neck: (c, _p, { nape: [x, y] }) => { for (const [u, v, z] of [[4, 3, 0], [4.5, -4, 1.6], [4.5, -4, -1.6]]) lock(c, [x + u, y + v, z], [x + u + 5.5, y + v - 9, z * 1.4], 3.2, coat); },
  }, { ...node, scale: scale * 0.52 });
  snout(k, name, CAT_HEAD, { coat, dark, ear: coat, eye: eyes, nose: coat }, 0, 0, base);
  k.clay(n('fur'), { ...base, parent: n('poll') }, (c) => c.mirrorZ(() => {
    for (const [y, l, d] of [[-1, 5.4, -1], [-4.4, 4.4, -3]]) c.limb([1, y, 6], [-1.5, y + d, 6 + l], 2.6, 0.1, coat);
    // Whiskers: three straight strokes.
    for (const a of [10, -4, -18]) c.limb([9.6, -2.8, 3], [8.6, -2.8 + Math.sin(a * RAD) * 12, 3 + Math.cos(a * RAD) * 12], 0.36, 0.3, 0x15121c);
  }));
  k.clay(n('nose'), { ...base, parent: n('poll') }, (c) => c.prism([[-1.3, -1.6], [1.3, -1.6], [0.4, -3.4], [0.3, -5.6], [-0.3, -5.6], [-0.4, -3.4]], 'x', 11.4, 14.4, 0xc8482f, 0.3));
  // Her eyelids: the coat drawn over both eyes, and one slanting line where they meet. `moveCat` shows them when she blinks.
  k.clay(n('lids'), { ...base, parent: n('poll') }, (c) => c.mirrorZ(() => { c.prism([[0.2, -0.4], [1.8, 4], [8, 6.2], [7.4, 1.2], [3.8, -0.8]], 'x', 2, 11.4, coat, 0.3); c.tint(() => c.prism([[1.2, 0.8], [4, 0.9], [7.4, 2.7], [7.4, 3.9], [4, 2.3], [1.2, 2]], 'x', 6, 13, mix(coat, eyes, 0.36))); }));
  // The tail lies along the ground and turns up at its end.
  const T: V3[] = [[0, 0, 0], [-9, -7, 5], [-10, -10, 16], [-4, -10.6, 25]];
  k.clay(n('tail'), { ...base, parent: n('tailroot'), res: 1.3 }, (c) => c.tube(T, [4, 3.4, 3, 2.8], coat));
  k.clay(n('tip'), { ...base, parent: n('tail'), at: T[3], res: 1.3 }, (c) => c.tube([[0, 0, 0], [3, 0.6, 6], [5, 6, 11], [5.6, 13, 12.4]], [2.8, 2.7, 2.4, 0.3], coat));
}
export interface CatAct {
  phase?: number;
  /** Eyes shut now? Left out, she blinks by herself, twice a loop. */
  blink?: boolean;
  /** 0–1: her left forepaw up and out, for a blow or a wave; a little over 1 reaches further. `paw` 1 for one or two drawings is a swat. */
  paw?: number;
  /** Where she looks, in degrees: to her left, up. Left out, she glances aside once a loop. */
  look?: P2;
  /** −1…1: the end of the tail thrown to one side. Left out, it flicks by itself. */
  flick?: number;
  /** 0–1: ears turned to what she hears. */
  ears?: number;
}
/** Breathes, blinks, glances aside, flicks the end of her tail; whatever you say in `o` she does instead of her own. */
export function moveCat(r: Rig, name: string, t: number, o: CatAct = {}): void {
  const n = (q: string) => `${name}.${q}`, u = t + (o.phase ?? 0), [tail, side] = keys(u, [[0, 0, 0], [0.12, 0, 0], [0.18, 1, 0], [0.25, -0.5, 0], [0.32, 0.8, 0], [0.42, 0, 0], [0.5, 0, 1], [0.72, 0, 1], [0.8, 0, 0]]);
  const { flick = tail, look, paw = 0 } = o, ears = o.ears ?? (look ? 0 : side), v = ((u % 1) + 1) % 1;
  moveBody(r, name, CAT, CAT_SIT, { y: 0.35 * wave(u, 4), head: 0.8 * wave(u, 4, -0.2) - (look ? 0 : 3 * side), yaw: look ? 0 : 22 * side });
  // The neck takes a third of a look, the head the rest; she leans back a little to strike.
  if (look) { r.turn(n('nape'), 0, look[0] * 0.35, look[1] * 0.25); r.turn(n('poll'), 0, look[0] * 0.65, look[1] * 0.75); }
  if (paw) { r.turn(n('fl1'), 0, 50 * paw, 126 * paw); r.turn(n('fl2'), 0, 0, -14 * paw); r.turn(n('fl3'), 0, 0, -20 * paw); r.turn(n('body'), 0, 0, -3 * paw); r.turn(n('nape'), 0, 0, -5 * paw); }
  r.turn(n('tip'), 0, -34 * flick, 0); r.turn(n('tail'), 0, -4 * flick, 0);
  r.turn(n('earr'), 0, 0, -10 * ears); r.turn(n('earl'), 0, 12 * ears, 0);
  r.show(n('lids'), o.blink ?? (Math.abs(v - 0.46) < 0.012 || Math.abs(v - 0.9) < 0.012));
}

// ================================================================= birds
/** Colours of a bird: body, wing coverts, long feathers, drawn edges, beak and claws. */
export interface Plumage { body: number; covert: number; long: number; line: number; horn: number }
type Part = NodeOpts & { res: number; soft: number };
/** Feathers are flat: sampled coarsely they cost next to nothing. */
const FLAT = { res: 0.17, turn: 0.05 };
/**
 * One open wing in its own plane: from the shoulder up along +y, the feathers trailing toward −x (the bird faces +x). l = its length.
 * Five fingers, four long feathers on the arm, one row of coverts on each side. Parts: `id` (feathers) and `id.arm`.
 */
function pinion(k: Kit, id: string, base: Part, l: number, p: Plumage, fan = 0): void {
  const W: P2 = [0.12 * l, 0.36 * l], T: P2 = [0.1 * l, 0.5 * l];
  k.clay(id, { ...base, ...FLAT }, (c) => {
    for (let i = 0; i < 5; i++) { const u = i / 4; feather(c, 1, { p: [lerp(W[0], T[0], u), lerp(W[1], T[1], u)], a: lerp(168, 88 + fan, u), l: l * [0.42, 0.48, 0.53, 0.54, 0.46][i], w: l * 0.075, z: -0.012 * l * i, tone: p.long, line: p.line, bend: 8, tilt: 0.02 * l }); }
    for (let i = 0; i < 4; i++) { const u = i / 3; feather(c, 1, { p: [lerp(-0.01, 0.1, u) * l, lerp(0.05, 0.33, u) * l], a: lerp(194, 172, u), l: l * 0.4, w: l * 0.085, z: 0.02 * l - 0.008 * l * i, tone: p.long, line: p.line, bend: 6, tilt: 0.02 * l }); }
    for (const f of [1, -1]) for (let i = 0; i < 5; i++) { const u = i / 4; feather(c, 1, { p: [lerp(0.02, 0.13, u) * l, lerp(0.06, 0.47, u) * l], a: lerp(192, 128, u), l: l * lerp(0.2, 0.26, u), w: l * 0.08, z: f * 0.035 * l + 0.02 * l * (0.5 - u), tone: p.covert, line: p.line, bend: 6, tilt: 0.02 * l * f }); }
  });
  k.clay(`${id}.arm`, { ...base, res: 1.6, parent: id }, (c) => c.tube([[0, 0, 0], [0.1 * l, 0.17 * l, 0], [0.13 * l, 0.36 * l, 0], [0.11 * l, 0.55 * l, 0]], [0.055 * l, 0.05 * l, 0.045 * l, 0.012 * l], p.body));
}
/** Three toes forward and one back, clenched when `grip`. */
const claw = (c: Clay, x: number, y: number, z: number, l: number, r: number, paint: number, grip = false) => {
  for (const a of [-32, 0, 32, 180]) { const d = polar(a, a === 180 ? l * (grip ? 0.4 : 0.6) : l), sink = grip ? -l * 0.5 : 0; c.tube([[x, y + r, z], [x + d[0] * 0.6, y + r * 1.4, z + d[1] * 0.6], [x + d[0], y + r * 0.4 + sink, z + d[1]]], [r, r * 0.95, 0.15], paint); }
};

const HAWK: Plumage = { body: 0xd0a45e, covert: 0xa8743e, long: 0x84552f, line: 0x4c3026, horn: 0xe0b23c };
export interface FalconOpts extends NodeOpts { plumage?: Partial<Plumage>; hood?: number; /** The wing or wings it can open: +z is its right. Those need `moveFalcon`. */ open?: 'none' | 'right' | 'left' | 'both' }
export function falcon(k: Kit, name: string, o: FalconOpts = {}): void {
  const { plumage, hood = 0xd8452f, open = 'none', ...node } = o, p = { ...HAWK, ...plumage }, n = (q: string) => `${name}.${q}`, base = { group: node.group ?? name, res: 2.6, soft: 0.6 };
  k.pivot(name, node);
  k.clay(n('body'), { ...base, parent: name, res: 1.8 }, (c) => {
    c.soft(1.5, () => {
      put(c, new Strand([[-7, 4.4, 1.6, 1.8, 2.2], [-4, 9, 4, 4.4, 4.6], [-0.4, 14.6, 5.4, 6, 5.9], [2.4, 19.6, 4.8, 5.6, 5.4], [4.2, 23.6, 3, 3.4, 3.5], [4.8, 26.6, 2.6, 2.6, 2.8]]), p.body);
      // Feathered thighs.
      for (const s of [1, -1]) c.limb([-0.6, 10, 2.6 * s], [0.4, 4, 2.6 * s], 3, 1.3, p.body);
    });
    put(c, new Strand([[-4, 8, 1.4, 1.2, 2.6], [-9, 1.6, 0.9, 0.9, 3], [-13, -4, 0.7, 0.7, 3.6]], 1), (_x, y) => (y < -2 && y > -3.2 ? p.line : p.long));
    // Drops of dark on the breast.
    c.tint(() => { for (const [x, y, z] of [[7.4, 20, 1.6], [6.4, 16.6, 3.6], [5.6, 13, 1.4], [3.6, 12, 4.4]]) for (const s of [1, -1]) c.limb([x, y, z * s], [x - 1, y - 2, z * s], 0.55, 1.1, p.long); });
    for (const s of [1, -1]) { c.limb([0.4, 4.6, 2.6 * s], [0.4, 0.6, 2.6 * s], 0.9, 0.8, p.horn); claw(c, 0.6, 0, 2.6 * s, 3.4, 0.8, p.horn, true); }
  });
  k.clay(n('head'), { ...base, parent: n('body'), at: [4.8, 26.6, 0] }, (c) => {
    // The hood: cut leather with a dark seam round the eyes, and its plume.
    put(c, new Strand([[-2.8, 0.2, 2.4, 2.6, 2.6], [-0.4, 1.6, 3.2, 3.4, 3.2], [2.2, 1.4, 2.8, 2.8, 2.7], [4, 0.6, 1.6, 1.8, 1.7]], 1), hood);
    c.tint(() => { c.ball(2.4, 1.6, 0, [1.5, 1.5, 9], mix(hood, DARK, 0.75)); c.box(-3, -1.6, 0, 9, 1.3, 9, 0, mix(hood, DARK, 0.75)); });
    c.tube([[4.4, 1, 0], [6, 0.7, 0], [6.7, -0.9, 0]], [1.25, 0.9, 0.15], 0x54465a, 0.8);
    for (const [a, l, z] of [[112, 5.6, 0], [84, 5, 0.5], [138, 4.6, -0.5]]) { const e = polar(a, l); c.tube([[-0.6, 4, 0], [-0.6 + e[0] * 0.6, 4 + e[1] * 0.6, z * 0.6], [-0.6 + e[0] * 1.1, 4 + e[1], z]], [0.7, 0.9, 0.12], p.line, 0.7); }
  });
  for (const [id, s] of [['r', 1], ['l', -1]] as const) {
    // Closed: a long blade laid along the side, its tips crossing over the tail.
    k.clay(n(`shut${id}`), { ...base, parent: n('body'), at: [2.4, 20, 4.9 * s], rot: [6 * s, 7 * s, 0] }, (c) => {
      c.prism([[2.6, 0.6], [0.6, 2.6], [-3, 0.8], [-7, -5.4], [-11.4, -13], [-14, -20], [-10.4, -16.4], [-5.6, -11.6], [-0.4, -7.6], [2.4, -4]], 'z', -0.9, 0.9, p.long, 0.4);
      c.tint(() => { c.prism([[4, 4], [-4, 4], [-6.4, -4.4], [-2.6, -6.4], [-0.4, -5], [4, -5]], 'z', -4, 4, p.covert); for (const q of [0, 1]) c.prism([[-4.6 - q * 2, -5.4 - q * 4], [-3.9 - q * 2, -5.8 - q * 4], [-10.8, -16.6 + q * 1.6], [-11.8, -17 + q * 1.6]], 'z', -4, 4, p.line); });
    });
    if (open !== 'both' && open !== (s > 0 ? 'right' : 'left')) continue;
    k.pivot(n(`wing${id}`), { parent: n('body'), at: [1, 20, 3.6 * s], rot: [44 * s, 0, 30] });
    pinion(k, n(`open${id}`), { ...base, parent: n(`wing${id}`) }, 30, p);
  }
}
/** Shifts on the fist and, if built with an open wing, throws it out between `from` and `to` (parts of the loop), then shakes and shuts it. */
export function moveFalcon(r: Rig, name: string, t: number, o: { open?: FalconOpts['open']; from?: number; to?: number } = {}): void {
  const { open = 'none', from = 0.35, to = 0.75 } = o, n = (q: string) => `${name}.${q}`, d = to - from;
  const [out, lean] = keys(t, [[0, 0, 0], [from - 0.06, 0, 0], [from, 0.05, 5], [from + d * 0.16, 1.12, -8], [from + d * 0.3, 0.94, -5], [from + d * 0.45, 1.04, -6], [to - d * 0.22, 1, -5], [to, 0.05, 2], [Math.min(0.98, to + 0.06), 0, 0]]);
  r.turn(n('body'), 0, 0, lean + 1.2 * wave(t, 2)); r.turn(n('head'), 0, 16 * wave(t, 1, 0.1), -lean * 1.2);
  for (const [id, s, side] of [['r', 1, 'right'], ['l', -1, 'left']] as const) {
    if (open !== 'both' && open !== side) continue;
    const on = out > 0.12;
    r.show(n(`shut${id}`), !on); r.show(n(`open${id}`), on); r.show(n(`open${id}.arm`), on);
    r.turn(n(`wing${id}`), s * lerp(54, -8, out), 0, lerp(74, 0, out)); r.scale(n(`wing${id}`), lerp(0.62, 1, clamp(out)));
  }
}

const IBIS: Plumage = { body: 0xc8623a, covert: 0xb14a30, long: 0x8c3a2c, line: 0x43222a, horn: 0x3a3040 };
export interface IbisOpts extends NodeOpts { plumage?: Partial<Plumage> }
export function ibis(k: Kit, name: string, o: IbisOpts = {}): void {
  const { plumage, ...node } = o, p = { ...IBIS, ...plumage }, n = (q: string) => `${name}.${q}`, base = { group: node.group ?? name, res: 2.6, soft: 0.6 };
  k.pivot(name, node);
  k.clay(n('legs'), { ...base, res: 1.5, parent: name }, (c) => { for (const [s, x] of [[1, 1.5], [-1, -1.5]]) { c.tube([[-0.6, 15, 1.6 * s], [-2.4 + x * 0.3, 8.4, 1.5 * s], [x, 0.6, 1.4 * s]], [1.2, 0.8, 0.65], p.horn); claw(c, x, 0, 1.4 * s, 3.2, 0.6, p.horn); } });
  k.clay(n('body'), { ...base, parent: name, at: [0, 17.5, 0] }, (c) => {
    c.soft(1.2, () => put(c, new Strand([[-10, -2.4, 0.9, 1, 1.6], [-5.4, -0.4, 3.4, 3.8, 3.2], [0, 0.6, 4.6, 5, 4.2], [4.6, 2.6, 3.4, 3.8, 3.2], [6, 4.2, 2, 2.2, 2]]), p.body));
  });
  k.clay(n('fan'), { ...base, ...FLAT, parent: n('body') }, (c) => { for (const a of [174, 183, 192]) feather(c, 1, { p: [-7, -0.8], a, l: 8.4, w: 1.4, z: 0, tone: p.long, line: p.line }); });
  k.clay(n('neck'), { ...base, parent: n('body'), at: [6, 4.6, 0] }, (c) => {
    c.soft(0.8, () => { c.ball(0, 0, 0, [2.3, 2.3, 2.2], p.body); c.tube([[0, 0, 0], [2.6, 3, 0], [1.8, 7.4, 0], [3.4, 11.4, 0]], [2.3, 1.7, 1.35, 1.5], p.body); c.ball(4.6, 12.2, 0, [2.5, 1.9, 1.8], p.body); });
    // The bill: a long sickle.
    c.tube([[6, 12.2, 0], [10.4, 11.2, 0], [13.8, 7.8, 0], [15.2, 3.4, 0]], [1.3, 1, 0.75, 0.2], p.horn, 0.85);
    c.tint(() => c.prism([[4.4, 13.2], [6.4, 12.4], [4.8, 12.2]], 'z', -4, 4, DARK));
  });
  for (const [id, s] of [['r', 1], ['l', -1]] as const) {
    k.pivot(n(`wing${id}`), { parent: n('body'), at: [2.6, 3.4, 2.4 * s], rot: [32 * s, 0, 34] });
    pinion(k, n(`open${id}`), { ...base, parent: n(`wing${id}`) }, 22, p, 20);
  }
}
/** Stands with its wings half raised as on the Star, lifts them once and settles, dips its bill. */
export function moveIbis(r: Rig, name: string, t: number, o: { phase?: number } = {}): void {
  const n = (q: string) => `${name}.${q}`, u = t + (o.phase ?? 0), [lift, dip] = keys(u, [[0, 0, 0], [0.2, 0, 0], [0.26, -0.5, 0], [0.32, 1, 0], [0.4, 0.2, 0], [0.46, 0.7, 0], [0.56, 0, 0], [0.64, 0, 1], [0.78, 0, 0.9], [0.86, 0, 0]]);
  r.turn(n('body'), 0, 0, -5 * dip + 3 * lift + 0.8 * wave(u, 3)); r.turn(n('neck'), 0, 0, -36 * dip + 6 * lift + 1.5 * wave(u, 3, -0.1));
  for (const [id, s] of [['r', 1], ['l', -1]] as const) r.turn(n(`wing${id}`), s * (-22 * lift + 1.5 * wave(u, 3, 0.2)), 0, -20 * lift);
}

const DOVE: Plumage = { body: 0xf7f2ea, covert: 0xebe4e2, long: 0xd8d0da, line: 0x8b82a0, horn: 0xd98a4a };
export interface DoveOpts extends NodeOpts { plumage?: Partial<Plumage>; /** The wafer in its beak. */ wafer?: boolean }
/** Drawn as on the Ace of Cups: it comes straight down, back to us, wings thrown up. The origin is the tip of its beak. */
export function dove(k: Kit, name: string, o: DoveOpts = {}): void {
  const { plumage, wafer = true, ...node } = o, p = { ...DOVE, ...plumage }, n = (q: string) => `${name}.${q}`, base = { group: node.group ?? name, res: 2.6, soft: 0.6, shade: 0.8 };
  k.pivot(name, node);
  k.clay(n('body'), { ...base, parent: name }, (c) => {
    c.soft(1.2, () => put(c, new Strand([[0, 33, 1.8, 1.8, 1.4], [0, 27, 4.2, 4.2, 3.4], [0, 20, 6, 6, 5], [0, 14, 4.8, 4.8, 4.4], [0, 10.4, 2.9, 2.9, 3], [0, 7, 3, 3, 3.1], [0, 4, 1.7, 1.7, 1.9]]), p.body));
    c.limb([0, 4, 0], [0, 0.4, 0], 1.2, 0.25, p.horn);
    c.tint(() => c.mirror(() => c.prism([[1.6, 7.6], [3.4, 8.4], [2.6, 6]], 'z', -9, 9, DARK)));
  });
  // A forked fan of a tail.
  k.clay(n('fan'), { ...base, ...FLAT, parent: n('body') }, (c) => { for (const s of [1, -1] as const) for (const [a, l] of [[84, 9], [70, 12], [56, 13.5]]) feather(c, s, { p: [0.4, 28], a, l, w: 2.2, z: (90 - a) * 0.02, tone: p.covert, line: p.line, tilt: 0.4 }); });
  for (const [id, s] of [['l', 1], ['r', -1]] as const) {
    // Shoulder, wrist far out, and all feathers standing up from the arm.
    const E: P2 = [9, -1], W: P2 = [18, 5], T: P2 = [21, 11], arm = (u: number): P2 => { const q = curve([[2, 0.5, 0], [...E, 0], [...W, 0], [...T, 0]], u * 3); return [q[0], q[1]]; };
    k.clay(n(`wing${id}`), { ...base, ...FLAT, parent: n('body'), at: [3 * s, 16, 0] }, (c) => {
      for (let i = 0; i < 5; i++) { const u = i / 4; feather(c, s, { p: arm(0.68 + 0.32 * u), a: lerp(104, 82, u), l: [21, 24, 27, 29, 26][i], w: 2.4, z: -0.4 * i, tone: p.long, line: p.line, bend: 8, tilt: 0.5 }); }
      for (let i = 0; i < 4; i++) { const u = i / 3; feather(c, s, { p: arm(0.1 + 0.5 * u), a: lerp(102, 101, u), l: lerp(15, 24, u), w: 3, z: 0.6 - 0.3 * i, tone: p.long, line: p.line, bend: 6, tilt: 0.5 }); }
      for (const f of [1, -1]) for (let i = 0; i < 5; i++) { const u = i / 4; feather(c, s, { p: arm(0.06 + 0.9 * u), a: lerp(106, 84, u), l: lerp(8, 13, u), w: 2.9, z: f * 1.1, tone: p.covert, line: p.line, tilt: 0.5 * f }); }
    });
    k.clay(n(`wing${id}.arm`), { ...base, res: 1.8, parent: n(`wing${id}`) }, (c) => c.tube([[-1.5 * s, 1, 0], [E[0] * s, E[1], 0], [W[0] * s, W[1], 0], [(T[0] + 0.8) * s, T[1] + 4, 0]], [2.5, 2.3, 1.9, 0.4], p.body));
  }
  if (wafer) k.clay(n('wafer'), { ...base, parent: name, at: [0, -8.4, 0] }, (c) => {
    c.shape([-8.6, -8.6, -0.9, 8.6, 8.6, 0.9], (x, y, z) => Math.max(Math.hypot(x, y) - 8.6, Math.abs(z) - 0.9), (x, y) => (Math.hypot(x, y) > 7.8 ? 0xcbbfb8 : 0xfbf6ea));
    c.tint(() => { for (const a of [0, 90]) c.at([0, 0, 0], a, () => { c.box(0, 0, 0, 10, 1.3, 9, 0, DARK); c.mirror(() => c.box(5, 0, 0, 1.2, 3.6, 9, 0, DARK)); }); });
  });
}
/** Hangs in the air on small beats; `lower` 0…1 brings bird and wafer down by `way`. */
export function moveDove(r: Rig, name: string, t: number, o: { beats?: number; amp?: number; lower?: number; way?: number } = {}): void {
  const { beats = 4, amp = 10, lower = 0, way = 14 } = o, w = wave(t, beats);
  r.move(name, 0, -way * lower - 1.2 * wave(t, beats, 0.2));
  for (const [id, s] of [['l', 1], ['r', -1]] as const) r.turn(`${name}.wing${id}`, 0, -s * amp * 1.6 * (0.5 + 0.5 * w), -s * amp * w);
}

// ================================================================= fish
export interface FishOpts extends NodeOpts { /** Back, flanks, belly. */ colors?: readonly [number, number, number]; /** Degrees its body is bent: + = belly inward, as in a leap. */ bend?: number; /** Mouth open, degrees. */ jaw?: number }
/** 36 long, facing +x, origin in its middle. Parts `.body`, `.stern` (back half with the tail), `.jaw`. */
export function fish(k: Kit, name: string, o: FishOpts = {}): void {
  const { colors: [back, side, belly] = [0x4b7f9e, 0x86b6cc, 0xe4e8e0], bend = 30, jaw = 16, ...node } = o, n = (q: string) => `${name}.${q}`, base = { group: node.group ?? name, res: 2, soft: 0.6 };
  /** Along the bent spine, u = 0 at the middle, + toward the head: place and slope. */
  const at = (u: number): [P2, number] => { const a = (-bend * u) / 34; return [bend ? [Math.sin((a * RAD) / 2) * (u / ((a * RAD) / 2 || 1e-9)) * Math.cos((a * RAD) / 2), (u * Math.sin((a * RAD) / 2) ** 2 * 1) / ((a * RAD) / 2 || 1e-9)] : [u, 0], a]; };
  const rows = [[-13, 1.8, 1.8, 1.1], [-9, 3, 3, 2], [-3, 5.8, 6, 3.6], [3, 7, 7.2, 4.4], [8, 6.2, 6.4, 4.4], [12, 4.4, 4.8, 3.6], [15, 2.2, 2.6, 2.2]].map(([u, a, b, w]) => { const [q] = at(u); return [...q, a, b, w]; }), S = new Strand(rows);
  const paint: Paint = (x, y) => {
    // Which side of the spine: dark back, pale belly.
    let h = 0, best = 1e9;
    for (let u = -16; u <= 16; u += 1) { const [q, a] = at(u), dx = x - q[0], dy = y - q[1], d = dx * dx + dy * dy; if (d < best) { best = d; h = -dx * Math.sin(a * RAD) + dy * Math.cos(a * RAD); } }
    return h > 3 ? back : h < -3 ? belly : side;
  };
  const fin = (c: Clay, u: number, h: number, pts: readonly P2[], z: number, col: number) => { const [q, a] = at(u); c.at([q[0], q[1], z], [0, 0, a], () => c.at([0, h, 0], 0, () => c.prism(pts, 'z', -0.45, 0.45, col, 0.2))); };
  k.pivot(name, node);
  k.clay(n('body'), { ...base, parent: name }, (c) => {
    put(c, S, paint, 2);
    const [g, ga] = at(6.4), [e, ea] = at(11.2);
    c.tint(() => {
      // The gill's edge, a few scales, a stern eye.
      c.at([g[0], g[1], 0], [0, 0, ga], () => c.prism([[0.2, 5], [1.4, 4.6], [-0.2, 0], [0.8, -4.6], [-0.6, -4.8], [-1.6, 0]], 'z', -9, 9, back));
      for (const [u, h] of [[2.2, 1.4], [2.2, -1.6], [-0.8, 0]]) { const [q, a] = at(u); c.at([q[0], q[1], 0], [0, 0, a], () => c.prism([[0.2, h + 1.7], [1.2, h + 1.5], [0.2, h], [1.2, h - 1.5], [0.2, h - 1.7], [-1, h]], 'z', -9, 9, back)); }
      c.at([e[0], e[1], 0], [0, 0, ea], () => { c.prism([[-1.6, 2.2], [1.2, 1.7], [1.4, 0.4], [-1.2, 0.5]], 'z', -9, 9, 0xf3e9cf); c.prism([[-0.7, 2.1], [0.7, 1.9], [0.6, 0.6], [-0.4, 0.6]], 'z', -9, 9, DARK); });
    });
    // Spines: a long low fin with a notched edge.
    fin(c, 2, 5.6, [[4.4, -0.4], [2.6, 3], [1.2, 2.2], [-0.8, 3.6], [-2.2, 2.4], [-4.4, 3.2], [-6, -0.6]], 0, back);
  });
  for (const s of [1, -1]) k.clay(n(s > 0 ? 'finr' : 'finl'), { ...base, parent: n('body'), at: [at(4.4)[0][0], at(4.4)[0][1] - 2.8, 4 * s], rot: [-26 * s, 14 * s, 0] }, (c) => c.prism([[1, 0.8], [-1.4, 1.2], [-6.4, -3], [-3.4, -4.4], [0.4, -1.4]], 'z', -0.4, 0.4, back, 0.2));
  const [m] = at(-3);
  k.clay(n('stern'), { ...base, parent: n('body'), at: [m[0], m[1], 0] }, (c) => c.at([-m[0], -m[1], 0], 0, () => {
    put(c, S, paint, 0, 2);
    fin(c, -12, 0, [[1.5, 1.4], [-3, 4.4], [-6.6, 6.6], [-6, 2.6], [-5, 0], [-6, -2.6], [-6.6, -6.6], [-3, -4.4], [1.5, -1.4]], 0, back);
    fin(c, -6, -3, [[1.4, 0], [-3.4, -3.2], [-3.4, 0]], 0, back);
  }));
  const [j, ja] = at(11.6);
  k.clay(n('jaw'), { ...base, parent: n('body'), at: [j[0], j[1] - 2.6, 0], rot: [0, 0, ja - jaw] }, (c) => put(c, new Strand([[-1, -0.6, 1, 1.5, 2.2], [2, -0.2, 0.7, 1.3, 1.8], [3.8, 0.2, 0.5, 0.8, 1]], 1), belly));
}
/**
 * 'pop': comes up out of a cup by `rise` while u = 0 → 1 → 0, looks round and gapes. 'leap': springs over the sea, `way` along and `rise`
 * up, once a loop between `from` and `to`; hidden the rest of the time. Build it with the slope it has at the top.
 */
export function moveFish(r: Rig, name: string, t: number, o: { act?: 'pop' | 'leap' | 'swim'; u?: number; rise?: number; way?: number; from?: number; to?: number } = {}): void {
  const { act = 'swim', u = 1, rise = 12, way = 60, from = 0.3, to = 0.62 } = o, n = (q: string) => `${name}.${q}`;
  const swish = (a: number, c: number) => { r.turn(n('stern'), 0, a * wave(t, c), 0); for (const s of ['r', 'l']) r.turn(n(`fin${s}`), 0, 0, 16 * wave(t, c, 0.2)); };
  if (act === 'pop') { r.move(name, 0, (u - 1) * rise); r.turn(n('jaw'), 0, 0, -8 * wave(t, 6) * u); r.turn(n('body'), 0, 10 * wave(t, 2) * u, 0); swish(14, 6); }
  else if (act === 'leap') {
    const q = clamp((t - from) / (to - from)), on = q > 0 && q < 1, v = 2 * q - 1;
    r.show(n('body'), on); for (const p of ['stern', 'jaw', 'finr', 'finl']) r.show(n(p), on);
    r.move(name, (v * way) / 2, -rise * v * v); r.turn(name, 0, 0, -v * Math.atan2(4 * rise, way) / RAD); swish(20, 9);
  } else { swish(16, 3); r.turn(n('body'), 0, -4 * wave(t, 3, 0.1), 0); r.turn(n('jaw'), 0, 0, 5 * wave(t, 3)); }
}

// ================================================================= crayfish
export interface CrayfishOpts extends NodeOpts { colors?: readonly [number, number] }
/** Flat on the ground, facing +x, 70 long and the claws 27 more; origin under its middle. As on the Moon (seen from above, climbing the picture): rot [0, 90, 74]. */
export function crayfish(k: Kit, name: string, o: CrayfishOpts = {}): void {
  const { colors: [shell, dark] = [0x9a3340, 0x5c2234], ...node } = o, n = (q: string) => `${name}.${q}`, base = { group: node.group ?? name, res: 1.5, soft: 0.6 };
  k.pivot(name, node);
  k.clay(n('body'), { ...base, parent: name }, (c) => {
    put(c, new Strand([[-1, 7, 5, 4, 8.6], [5, 7.6, 6.4, 5, 9.8], [12, 7.8, 6.2, 5, 9], [18, 7.4, 4.8, 4, 6], [22, 7.6, 3, 2.4, 2.8], [27, 8.6, 0.4, 0.4, 0.4]], 1), shell);
    // The groove across the back, a line down it, the eyes.
    c.tint(() => { c.prism([[11, -12], [9.6, -12], [6.4, 0], [9.6, 12], [11, 12], [8, 0]], 'y', 6, 20, dark); c.box(1.5, 14, 0, 9, 10, 1, 0, dark); });
    for (const s of [1, -1]) { c.limb([19, 10, 3 * s], [21, 12.4, 4.2 * s], 1, 1.3, 0x241a26); c.tube([[21, 8.6, 1.6 * s], [30, 14, 6 * s], [36, 13, 15 * s], [38, 8, 25 * s]], [0.7, 0.55, 0.45, 0.2], dark); }
  });
  // Tail: overlapping rings in two parts, then the fan.
  const ring = (c: Clay, i: number) => { const x = -4 - i * 5, w = 8.8 - i * 0.8; c.at([0, 0, 0], 0, () => put(c, new Strand([[x + 3, 6.6 - i * 0.3, 3.4, 3, w - 1.2], [x - 2.4, 6.8 - i * 0.3, 5 - i * 0.35, 3.6, w]], 1), (px) => (px < x - 2.6 ? dark : shell), 0, undefined, { cap: [1.6, 1.2] })); };
  k.clay(n('tail1'), { ...base, parent: n('body') }, (c) => { for (const i of [2, 1, 0]) ring(c, i); });
  k.clay(n('tail2'), { ...base, parent: n('tail1'), at: [-16.5, 6, 0] }, (c) => c.at([16.5, -6, 0], 0, () => {
    for (const i of [4, 3]) ring(c, i);
    for (const a of [0, 1, -1, 2, -2]) c.at([-26, 4.6 - Math.abs(a) * 0.5, a * 1.6], [0, -a * 33, 0], () => c.prism([[1, -1.4], [-6, -2.5], [-11, -2.4], [-12.4, 0], [-11, 2.4], [-6, 2.5], [1, 1.4]], 'y', -0.8, 0.8, (px) => (px < -9.6 ? dark : shell), 0.3));
  }));
  // Four pairs of legs, every other one together.
  for (const q of [0, 1]) k.clay(n(`legs${q}`), { ...base, res: 0.7, parent: n('body') }, (c) => { for (let i = 0; i < 4; i++) for (const s of [1, -1]) { if ((i + (s > 0 ? 0 : 1)) % 2 !== q) continue; const x = 14 - i * 4.6, d = [9, 1, -7, -13][i]; c.tube([[x, 5, 5 * s], [x + d * 0.3, 13, 16 * s], [x + d * 0.9, 8, 26 * s], [x + d * 1.7, 0.4, 32 * s]], [1.9, 1.5, 1.1, 0.3], (_x, _y, z) => (Math.abs(z) > 25 ? dark : shell)); } });
  for (const [id, s] of [['r', 1], ['l', -1]] as const) {
    k.clay(n(`arm${id}`), { ...base, parent: n('body'), at: [17, 6.4, 5 * s] }, (c) => { c.tube([[-1, 0, 0], [4, 2, 8 * s], [12, 4, 14 * s]], [2.4, 2.4, 2.7], shell); c.ball(12, 4, 14 * s, 3, dark); });
    // The hand: a long wedge, a fixed finger and a thumb that shuts on it.
    k.clay(n(`hand${id}`), { ...base, parent: n(`arm${id}`), at: [13, 4, 14 * s], rot: [0, 9 * s, 8] }, (c) => c.prism([[-1, -2], [5, -5.2], [12, -5], [21, -2.4], [28, 1.6], [28.4, 3], [19, 1.6], [14, 1.8], [12, 4.4], [5, 4.6], [-1, 2]].map(([x, z]): P2 => [x, -z * s]), 'y', -2.6, 2.6, (x) => (x > 23 ? dark : shell), 1.1));
    k.clay(n(`thumb${id}`), { ...base, parent: n(`hand${id}`), at: [12, 0, -3.4 * s], rot: [0, 18 * s, 0] }, (c) => c.prism([[-2, -1.6], [3, -2], [10, -0.6], [15.4, 1.6], [14.6, -1.8], [8, -4.4], [1, -4.2]].map(([x, z]): P2 => [x, z * s]), 'y', -2, 2, (x) => (x > 11 ? dark : shell), 0.8));
  }
}
/** Works its legs and snaps now and then. To let it climb and slip back (the Moon), slide the whole of it with r.move(name, …) and keys(). */
export function moveCrayfish(r: Rig, name: string, t: number, o: { steps?: number; snap?: number } = {}): void {
  const { steps = 6, snap = 1 } = o, n = (q: string) => `${name}.${q}`, w = wave(t, steps), [a, b] = keys(t, [[0, 0, 0], [0.2, 0, 0], [0.26, 1, 0], [0.3, -0.3, 0], [0.4, 0, 0], [0.6, 0, 0], [0.66, 0, 1], [0.7, 0, -0.3], [0.8, 0, 0]]);
  for (const [q, s] of [[0, 1], [1, -1]]) r.turn(n(`legs${q}`), s * 3 * w, s * 5 * wave(t, steps, 0.25), 0);
  for (const [id, s, v] of [['r', 1, a], ['l', -1, b]] as const) { r.turn(n(`arm${id}`), 0, s * (5 * v + 2 * wave(t, 2, s * 0.1)), 6 * v); r.turn(n(`hand${id}`), 0, -s * 8 * v, 0); r.turn(n(`thumb${id}`), 0, s * snap * (12 * v + 3 * wave(t, 3, s * 0.2)), 0); }
  r.turn(n('tail1'), 0, 2 * wave(t, 2), -2 + 2 * wave(t, 2, 0.1)); r.turn(n('tail2'), 0, 3 * wave(t, 2, -0.1), 4 * wave(t, 2, 0));
}

// ================================================================= serpent
export interface SerpentOpts extends NodeOpts {
  /** Points it lies along, tail first (Catmull-Rom). It may reach past both ends of the snake: that is where it can slide. */
  path: readonly V3[];
  /** The part of the path it covers at rest, 0–1. Default all of it. */
  span?: readonly [number, number];
  /** Thickness (radius) at its middle, and number of joints. */
  r?: number; joints?: number;
  /** false for one that bites its tail (the Magician's belt). */
  tongue?: boolean;
  /** Body, marks, tongue. */
  colors?: readonly [number, number, number];
}
export const SERPENT = { green: [0x8fae4a, 0x4f7434, 0xc8482f], gold: [0xe6c24a, 0xb07a2c, 0xc8482f], black: [0x3a3444, 0x1f1a26, 0xc8482f], blue: [0x4f8fae, 0x2f5f80, 0xc8482f] } as const satisfies Record<string, readonly [number, number, number]>;
/** Points round an upright trunk or rod: `turns` from height y0 to y1 at distance r (a pair for bottom and top), starting at `phase` degrees. */
export const coil = (o: { y0: number; y1: number; turns: number; r: number | P2; phase?: number; x?: number; z?: number }): V3[] => {
  const { y0, y1, turns, r, phase = 0, x = 0, z = 0 } = o, N = Math.max(4, Math.ceil(Math.abs(turns) * 8)), [r0, r1] = typeof r === 'number' ? [r, r] : r;
  return Array.from({ length: N + 1 }, (_, i) => { const u = i / N, a = (phase + 360 * turns * u) * RAD, R = lerp(r0, r1, u); return [x + Math.cos(a) * R, lerp(y0, y1, u), z + Math.sin(a) * R]; });
};
/** One of the two snakes of a caduceus: weaves across the rod `n` times from y0 up to y1, `w` wide at the top, closing below; at the top the heads part. side = 1 or −1. */
export const twine = (o: { y0: number; y1: number; w: number; n?: number; side?: 1 | -1 }): V3[] => {
  const { y0, y1, w, n = 3, side = 1 } = o, N = n * 6, end = side * (n % 2 ? -1 : 1), h = (y1 - y0) / n;
  const P = Array.from({ length: N + 1 }, (_, i): V3 => { const u = i / N, a = Math.PI * n * u; return [side * Math.sin(a) * w * (0.35 + 0.65 * u), lerp(y0, y1, u), side * Math.cos(a) * w * 0.28]; });
  return [...P, [end * w * 0.5, y1 + h * 0.2, end * w * 0.1], [end * w * 0.86, y1 + h * 0.46, 0], [end * w * 1.25, y1 + h * 0.5, 0], [end * w * 1.6, y1 + h * 0.36, 0]];
};
/** A snake that swims in waves from a to b, `w` to each side, `n` whole waves (Wheel of Fortune). In the picture plane. */
export const swim = (a: P2, b: P2, o: { w?: number; n?: number; z?: number } = {}): V3[] => {
  const { w = 7, n = 3.5, z = 0 } = o, N = Math.ceil(n * 12), d = [b[0] - a[0], b[1] - a[1]], L = Math.hypot(d[0], d[1]);
  return Array.from({ length: N + 1 }, (_, i) => { const u = i / N, f = w * Math.min(1, 0.4 + 2 * u, 0.3 + 3 * (1 - u)), h = Math.sin(2 * Math.PI * n * u) * f, v = u - (Math.sin(4 * Math.PI * n * u) * f * 0.3) / L; return [a[0] + d[0] * v - (d[1] / L) * h, a[1] + d[1] * v + (d[0] / L) * h, z]; });
};
/** The path measured out evenly: place and direction at u = 0–1. */
const track = (path: readonly V3[]) => {
  const M = (path.length - 1) * 12, P = Array.from({ length: M + 1 }, (_, i) => curve(path, (i / M) * (path.length - 1))), L = [0];
  for (let i = 1; i <= M; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1], P[i][2] - P[i - 1][2]));
  const at = (u: number): V3 => { const s = clamp(u) * L[M]; let i = 1; while (i < M && L[i] < s) i++; const f = clamp((s - L[i - 1]) / (L[i] - L[i - 1] || 1)); return [0, 1, 2].map((a) => lerp(P[i - 1][a], P[i][a], f)) as unknown as V3; };
  return { len: L[M], at };
};
const lay = (o: SerpentOpts) => {
  const { path, span: [a, b] = [0, 1], joints = 30 } = o, T = track(path), e = 0.4 / joints;
  /** Joint i after sliding by `slide` units: place, and the turn that lays +x along the path. */
  return { T, step: ((b - a) * T.len) / joints, joint: (i: number, slide = 0): { p: V3; rot: V3 } => {
    const u = lerp(a, b, i / joints) + slide / T.len, p = T.at(u), A = T.at(Math.max(0, u - e)), B = T.at(Math.min(1, u + e)), d = [B[0] - A[0], B[1] - A[1], B[2] - A[2]];
    return { p, rot: [0, Math.atan2(-d[2], d[0]) / RAD, Math.atan2(d[1], Math.hypot(d[0], d[2])) / RAD] };
  } };
};
/** A snake on a path: Lovers (round the tree), Wheel (down its side), Magician (a belt), caduceus. Each joint keeps its place in the body, so it can glide. */
export function serpent(k: Kit, name: string, o: SerpentOpts): void {
  const { path: _p, span: _s, r = 2, joints = 30, colors: [skin, mark, red] = SERPENT.green, tongue = true, ...node } = o, n = (q: string | number) => `${name}.${q}`, W = lay(o), base = { group: node.group ?? name, soft: 0.8, res: 3 / r };
  k.pivot(name, node);
  const girth = (i: number) => { const u = i / joints; return Math.min(1, 0.22 + u * 2.4, 0.72 + (1 - u) * 3); };
  const first: (string | undefined)[] = [];
  for (let i = 0; i < joints; i++) {
    const { p, rot } = W.joint(i + 0.5), kind = i % 3 === 1 ? 1 : 0, o1 = { parent: name, group: base.group, at: p, rot, scale: girth(i) }, L = (W.step * 0.62) / Math.max(0.5, girth(i));
    if (first[kind] && L === (W.step * 0.62)) k.copy(n(i), first[kind]!, o1);
    else { const made = k.clay(n(i), { ...base, ...o1 }, (c) => c.limb([-L, 0, 0], [L, 0, 0], r, r, kind ? (x) => (Math.abs(x) < W.step * 0.42 ? mark : skin) : skin)); if (L === W.step * 0.62) first[kind] ??= made; }
  }
  const { p, rot } = W.joint(joints);
  // A flat wedge of a head, a slanting eye, the forked tongue.
  k.clay(n('head'), { ...base, parent: name, at: p, rot, res: 4 / r }, (c) => {
    put(c, new Strand([[-1.4, 0, 0.72, 0.72, 0.8], [0.4, 0.1, 0.95, 0.8, 1.35], [1.7, 0.1, 0.9, 0.7, 1.25], [3.2, -0.1, 0.5, 0.5, 0.6]].map((q) => q.map((v) => v * r)), 1), skin);
    c.tint(() => c.prism([[1 * r, 0.55 * r], [2.3 * r, 0.3 * r], [1.5 * r, 0.02 * r]], 'z', -3 * r, 3 * r, DARK));
  });
  if (tongue) k.clay(n('tongue'), { ...base, parent: n('head'), at: [3 * r, -0.2 * r, 0], res: 5 / r, ink: false }, (c) => { for (const s of [1, -1]) c.tube([[0, 0, 0], [1.2 * r, 0, 0], [2.2 * r, 0.1 * r, 0.6 * r * s]], [0.17 * r, 0.16 * r, 0.12 * r], red); });
}
/** Glides `slide` units along its path (+ = headfirst) and lifts its head by `rear` degrees; the tongue flickers. `to` = the path it lies on now, if that moves too. Pass the options it was built with. */
export function moveSerpent(r: Rig, name: string, t: number, o: SerpentOpts, m: { slide?: number; rear?: number; to?: readonly V3[] } = {}): void {
  const { slide = 0, rear = 0, to } = m, { joints = 30 } = o, W = lay(o), N = to ? lay({ ...o, path: to }) : W;
  for (let i = 0; i <= joints; i++) {
    const u = i === joints ? i : i + 0.5, A = W.joint(u), B = N.joint(u, slide), id = i === joints ? `${name}.head` : `${name}.${i}`;
    r.move(id, B.p[0] - A.p[0], B.p[1] - A.p[1], B.p[2] - A.p[2]);
    r.turn(id, 0, B.rot[1] - A.rot[1] + (i === joints ? 6 * wave(t, 2) : 0), B.rot[2] - A.rot[2] + (i === joints ? rear : 0));
  }
  if (o.tongue !== false) r.show(`${name}.tongue`, wave(t, 2) > 0.3 && wave(t, 12) > -0.4);
}

// ================================================================= salamander
export interface SalamanderOpts extends NodeOpts { /** Skin, eye. */ colors?: readonly [number, number]; /** Flame marks down the back. */ marks?: number }
/** 48 long with its tail, facing +x, head up. */
export function salamander(k: Kit, name: string, o: SalamanderOpts = {}): void {
  const { colors: [skin, eye] = [0x322c3a, 0xeaa93c], marks, ...node } = o, n = (q: string) => `${name}.${q}`, base = { group: node.group ?? name, res: 2, soft: 0.6 };
  k.pivot(name, node);
  k.clay(n('body'), { ...base, parent: name }, (c) => {
    put(c, new Strand([[-10, 4, 1.7, 1.7, 1.9], [-6, 4.6, 2.4, 2.4, 2.9], [0, 4.8, 2.5, 2.7, 3.2], [6, 5.6, 2.3, 2.5, 2.8], [9.4, 8, 1.8, 2, 2], [11.6, 10.6, 1.8, 1.8, 2.3], [14, 11.4, 1.7, 1.6, 2.3], [17.6, 11.6, 0.8, 0.8, 1]]), skin);
    // The slit of an eye.
    c.tint(() => { if (marks !== undefined) for (const x of [-7, -1.6, 3.8]) c.prism([[x - 1.8, 9], [x + 1.8, 9], [x + 0.6, 4.6], [x - 1.4, 3.6]], 'z', -9, 9, marks); c.prism([[13.4, 12.7], [15.4, 12.2], [14, 11.7]], 'z', -9, 9, eye); });
  });
  for (const q of [0, 1]) k.clay(n(`legs${q}`), { ...base, parent: n('body') }, (c) => { for (const [x, d, s] of q ? [[5.4, 3, 1], [-6, -2, -1]] : [[5.4, 1, -1], [-6, -4, 1]]) { c.tube([[x, 5, 2 * s], [x + d * 0.3 - 1.4, 4.6, 6.4 * s], [x + d, 0.7, 7.4 * s]], [1.4, 1.1, 0.8], skin); for (const a of [-30, 10, 50]) { const e = polar(a, 3); c.limb([x + d, 0.6, 7.4 * s], [x + d + e[0], 0.4, (7.4 + e[1]) * s], 0.7, 0.25, skin); } } });
  k.clay(n('tail'), { ...base, parent: n('body'), at: [-9, 4, 0], wave: { from: [0, 0, 0], along: [-18, 0, 0], amp: [0, 0, 3.4], cycles: 6, waves: 0.8 } }, (c) => c.tube([[0.6, 0, 0], [-7, -1.4, 0], [-14, -1.6, 0], [-19, 1.2, 0], [-20.4, 5.4, 0]], [1.7, 1.4, 1, 0.7, 0.15], skin));
}
/** Scuttles `way` units ahead and back once a loop, between `from` and `to`; still for the rest, but for its throat. */
export function moveSalamander(r: Rig, name: string, t: number, o: { way?: number; from?: number; to?: number } = {}): void {
  const { way = 14, from = 0.3, to = 0.75 } = o, n = (q: string) => `${name}.${q}`, [x] = keys(t, [[0, 0], [from, 0], [from + 0.1, way], [to - 0.12, way], [to, 0], [0.99, 0]]), [back] = keys(t + 0.02, [[0, 0], [from, 0], [from + 0.1, way], [to - 0.12, way], [to, 0], [0.99, 0]]), run = clamp(Math.abs(back - x) / (way * 0.08)), w = wave(t, 24) * run;
  r.move(name, x, 0); r.turn(n('body'), 0, 7 * w, 0.8 * wave(t, 6));
  for (const [q, s] of [[0, 1], [1, -1]]) r.turn(n(`legs${q}`), 0, s * 14 * w, 0);
}

// ================================================================= snail
export interface SnailOpts extends NodeOpts { colors?: readonly [number, number, number] }
/** 22 long, 12 high (much larger than life; so is Smith's), facing +x. */
export function snail(k: Kit, name: string, o: SnailOpts = {}): void {
  const { colors: [shell, line, flesh] = [0x9a5a36, 0x4a2c2c, 0x6b5a55], ...node } = o, n = (q: string) => `${name}.${q}`, base = { group: node.group ?? name, res: 2.6, soft: 0.6 };
  k.pivot(name, node);
  k.clay(n('foot'), { ...base, parent: name }, (c) => put(c, new Strand([[-10, 0.7, 0.4, 0.6, 0.6], [-5, 1.5, 1.4, 1.4, 2], [3, 1.8, 1.7, 1.7, 2.3], [7, 3.4, 1.7, 1.8, 1.9], [9.4, 5.2, 1.4, 1.5, 1.5]]), flesh));
  k.clay(n('horns'), { ...base, parent: n('foot'), at: [9.2, 5.8, 0] }, (c) => { for (const s of [1, -1]) { c.limb([0, 0, 0.7 * s], [2.4, 4, 1.6 * s], 0.55, 0.4, flesh); c.ball(2.4, 4.1, 1.6 * s, 0.75, line); } });
  // The shell winds up to a point on either side; one dark line follows the turns.
  k.clay(n('shell'), { ...base, parent: n('foot'), at: [-1.6, 7.4, 0] }, (c) => {
    const S = Array.from({ length: 22 }, (_, i): V3 => { const a = (-70 + i * 40) * RAD, R = 4.2 * 0.905 ** i; return [Math.cos(a) * R, Math.sin(a) * R, 0]; });
    for (const s of [1, -1]) c.tube(S.map(([x, y], i): V3 => [x, y, s * (0.3 + i * 0.1)]), S.map((_, i) => 2.7 * 0.93 ** i), shell);
    c.tint(() => c.shape([-9, -9, -9, 9, 9, 9], (x, y) => { let d = 9; for (let i = 0; i < 21; i++) { const [a, b] = [S[i], S[i + 1]], w = 1.32, A = [a[0] * w, a[1] * w], D = [b[0] * w - A[0], b[1] * w - A[1]], u = clamp(((x - A[0]) * D[0] + (y - A[1]) * D[1]) / (D[0] ** 2 + D[1] ** 2)); d = Math.min(d, Math.hypot(x - A[0] - D[0] * u, y - A[1] - D[1] * u) - 0.42); } return d; }, line));
  });
}
/** Creeps `way` units ahead and back again over the loop; its horns feel about. */
export function moveSnail(r: Rig, name: string, t: number, o: { way?: number } = {}): void {
  const n = (q: string) => `${name}.${q}`, w = wave(t, 5);
  r.move(name, ((o.way ?? 6) * (1 - Math.cos(2 * Math.PI * t))) / 2, 0); r.turn(n('shell'), 0, 0, 2.4 * w); r.turn(n('horns'), 0, 12 * wave(t, 3), 8 * wave(t, 2));
}

// ================================================================= butterflies
export interface ButterflyOpts extends NodeOpts { n?: number; /** Width, height and depth they are scattered over. */ spread?: V3; /** Wing, edge. */ colors?: readonly [number, number]; /** Wingspan. */ size?: number; seed?: number }
const chance = (i: number, j: number) => { const x = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return x - Math.floor(x); };
/** Pale butterflies with dark tips, 300 triangles each. Fly them with `flutter`, same n. */
export function butterflies(k: Kit, name: string, o: ButterflyOpts = {}): void {
  const { n = 5, spread = [90, 60, 40], colors: [wing, edge] = [0xf6f1f0, 0x4b4a72], size = 12, seed = 1, ...node } = o, S = size / 12;
  k.pivot(name, node);
  for (let i = 0; i < n; i++) {
    const b = `${name}.${i}`, q = (j: number) => chance(i + seed * 13, j) - 0.5, base = { group: `${node.group ?? name}.${i}`, res: 3 / S, soft: 0.6 };
    k.pivot(b, { parent: name, group: base.group, at: n > 1 ? [q(1) * spread[0], q(2) * spread[1], q(3) * spread[2]] : [0, 0, 0], rot: [18, q(4) * 140 + (i % 2 ? 180 : 0), 20] });
    if (i) { for (const p of ['b', 'r', 'l']) k.copy(`${b}.${p}`, `${name}.0.${p}`, { parent: b, group: base.group, ...(p === 'b' ? {} : { rot: [p === 'r' ? -32 : 32, 0, 0] as V3 }) }); continue; }
    k.clay(`${b}.b`, { ...base, parent: b }, (c) => { c.limb([-2.6 * S, 0, 0], [2 * S, 0, 0], 0.4 * S, 0.6 * S, edge); for (const s of [1, -1]) c.limb([2 * S, 0, 0], [4.4 * S, 1.2 * S, 1.4 * s * S], 0.24 * S, 0.24 * S, edge); });
    for (const [p, s] of [['r', 1], ['l', -1]] as const) k.clay(`${b}.${p}`, { ...base, parent: b, rot: [-32 * s, 0, 0] }, (c) => {
      // A long pointed forewing over a round hind one; one dark tip, one dark eye.
      const f = (g: P2[]): P2[] => g.map(([x, z]) => [x * S, z * S * s]);
      c.prism(f([[0.4, 0.2], [0.2, 3], [-1.6, 4.9], [-3.8, 4.6], [-4.8, 2.9], [-3.6, 0.9], [-1.4, 0.2]]), 'y', -0.32 * S, 0.12 * S, (x, _y, z) => (Math.hypot(x + 2.7 * S, z - 3.1 * S * s) < 0.75 * S ? edge : wing), 0.1 * S);
      c.prism(f([[1.8, 0.2], [4.9, 5.2], [4.5, 6.7], [2.6, 6.5], [0, 3.6], [-0.8, 0.2]]), 'y', -0.12 * S, 0.32 * S, (_x, _y, z) => (Math.abs(z) > 5.2 * S ? edge : wing), 0.1 * S);
    });
  }
}
export function flutter(r: Rig, name: string, t: number, o: { n?: number; beats?: number; drift?: number } = {}): void {
  const { n = 5, beats = 12, drift = 14 } = o;
  for (let i = 0; i < n; i++) {
    // Two or three quick beats, then a glide.
    const b = `${name}.${i}`, p = chance(i, 7), go = 0.4 + 0.6 * ease(0.5 + wave(t, 2, p)), a = 34 * go * wave(t, beats + (i % 3), p);
    r.turn(`${b}.r`, -a, 0, 0); r.turn(`${b}.l`, a, 0, 0);
    r.move(b, drift * wave(t, 1, p), drift * 0.7 * wave(t, 2, p * 3) + 0.06 * a, drift * 0.6 * wave(t, 1, p + 0.25)); r.turn(b, 0, 26 * wave(t, 1, p + 0.3), 10 * wave(t, 2, p));
  }
}

// ---- studio ------------------------------------------------------------------------------------------
const show = (draw: (k: Kit) => void, tick?: (r: Rig, t: number) => void, ground = 0x8fa24e, sky = 0x9ad2e4) => defineScene({
  loop: 6, build(k) {
    k.hold(48);
    k.sky({ stops: [[-0.2, mix(sky, 0xffffff, 0.5)], [0.3, sky]] });
    k.light({ dir: [-0.5, 0.7, 0.5], tones: 'day', ink: 0.55, area: { r: 150, at: [0, 40, 0] } });
    if (ground >= 0) k.land({ rect: [-260, -200, 260, 200], color: ground });
    draw(k);
  }, tick: (r, t) => tick?.(r, held(t, 48)), audio: { layers: [] },
});
export const showSmall = show((k) => {
  rabbit(k, 'rabbit', { at: [-150, 0, 0], scale: 2.2 });
  cat(k, 'cat', { at: [-70, 0, 0], rot: [0, -78, 0], scale: 2.2 });
  falcon(k, 'falcon', { at: [-8, 14, 0], scale: 2.2 });
  falcon(k, 'falcon2', { at: [70, 14, 0], scale: 2.2, open: 'right' });
  ibis(k, 'ibis', { at: [140, 0, 0], scale: 2.2 });
}, (r, t) => { moveRabbit(r, 'rabbit', t, { act: 'bound', u: keys(t, [[0, 1], [0.9, 1], [0.92, 0]])[0] }); moveCat(r, 'cat', t); moveFalcon(r, 'falcon', t); moveFalcon(r, 'falcon2', t, { open: 'right' }); moveIbis(r, 'ibis', t); });
export const showDove = show((k) => dove(k, 'dove', { at: [0, 40, 0], scale: 2.2 }), (r, t) => moveDove(r, 'dove', t), 0xb9b0b4, 0xb9b0b4);
const TREE: SerpentOpts = { path: [...coil({ y0: 6, y1: 78, turns: 2.6, r: [10.6, 8.6], phase: 40 }), [2, 88, 12], [12, 92, 16]], span: [0.12, 1], r: 2.8, joints: 46 };
const WAVY: SerpentOpts = { path: swim([-6, 108], [10, 2], { w: 8, n: 3 }), span: [0, 0.9], r: 2.4, joints: 44, colors: SERPENT.gold };
const ROD = ([1, -1] as const).map((side): SerpentOpts => ({ path: twine({ y0: 14, y1: 74, w: 13, side }), span: [0, 0.96], r: 1.9, joints: 44, colors: SERPENT.gold }));
const BELT: SerpentOpts = { path: Array.from({ length: 13 }, (_, i): V3 => { const a = (-90 - 12 + i * 28.6) * RAD; return [Math.cos(a) * 16, 40, -Math.sin(a) * 12]; }), r: 2.6, joints: 30, colors: SERPENT.blue, tongue: false };
export const showSnakes = show((k) => {
  k.clay('trunk', { at: [-100, 0, 0], res: 0.6 }, (c) => c.limb([0, -4, 0], [0, 110, 0], 9, 6, 0x7a4a34)); serpent(k, 'eve', { ...TREE, at: [-100, 0, 0] });
  serpent(k, 'wheel', { ...WAVY, at: [-30, 0, 0] });
  k.clay('rod', { at: [40, 0, 0], res: 1 }, (c) => { c.limb([0, 4, 0], [0, 100, 0], 1.6, 1.6, 0xe8c04a); c.ball(0, 102, 0, 4, 0xe8c04a); }); ROD.forEach((o, i) => serpent(k, `rod${i}`, { ...o, at: [40, 0, 0] }));
  k.clay('waist', { at: [105, 0, 0], res: 0.6 }, (c) => c.limb([0, 0, 0], [0, 76, 0], 13, 11, 0xf1ece4, 0.75)); serpent(k, 'belt', { ...BELT, at: [105, 0, 0] });
}, (r, t) => { const [g] = keys(t, [[0, 0], [0.3, 0], [0.5, 1], [0.75, 1], [0.95, 0]]); moveSerpent(r, 'eve', t, TREE, { slide: -20 * g, rear: 8 * wave(t, 2) }); moveSerpent(r, 'wheel', t, WAVY, { slide: 14 * g }); ROD.forEach((o, i) => moveSerpent(r, `rod${i}`, t, o, { slide: -6 * g })); });
export const showWater = show((k) => {
  crayfish(k, 'cray', { at: [-100, 0, 30], rot: [0, 90, 0], scale: 1.1 }); crayfish(k, 'climb', { at: [-20, 36, 0], rot: [0, 90, 74], scale: 1 });
  fish(k, 'pop', { at: [50, 34, 0], rot: [0, 0, 56], scale: 1.6 }); fish(k, 'leap', { at: [125, 50, 0], scale: 1.6, bend: 60 });
}, (r, t) => { moveCrayfish(r, 'cray', t); moveCrayfish(r, 'climb', t); moveFish(r, 'pop', t, { act: 'pop', rise: 60, u: keys(t, [[0, 1], [0.5, 1], [0.6, 0], [0.75, 0], [0.85, 1]])[0] }); moveFish(r, 'leap', t, { act: 'leap', way: 90, rise: 60, from: -0.3, to: 0.3 }); }, 0x4f94b8);
export const showCrawl = show((k) => {
  salamander(k, 'newt', { at: [-60, 0, 0], scale: 2.2 }); snail(k, 'snail', { at: [30, 0, 0], scale: 2.2 }); butterflies(k, 'fly', { at: [105, 46, 0], n: 5, size: 18, spread: [80, 60, 40] });
}, (r, t) => { moveSalamander(r, 'newt', t); moveSnail(r, 'snail', t); flutter(r, 'fly', t); }, 0xd9b468);
export const showFly = show((k) => butterflies(k, 'fly', { at: [0, 34, 0], n: 6, size: 26, spread: [140, 40, 30] }), (r, t) => flutter(r, 'fly', t, { n: 6 }));
export const showHop = show((k) => rabbit(k, 'rabbit', { at: [50, 0, 0], scale: 2.2 }), (r, t) => moveRabbit(r, 'rabbit', t, { act: 'bound', u: Math.min(1, t * 1.2), hops: 2, way: 110 }));
