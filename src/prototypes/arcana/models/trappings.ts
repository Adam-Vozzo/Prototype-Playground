/**
 * TRAPPINGS: what people hold, hang up and carry before them, besides the four suits (regalia.ts) and crowns (crowns.ts).
 *
 * In body units (a person is 120), ORIGIN IN THE FIST, AXIS ALONG +y, face to +z: mount them like a wand,
 * `{ ...level('p', POSE, PLACE, 'handR') }`, or on a pivot at [0, −4.6, 0] of `p.handR` turned [90, 0, 0].
 *
 *   sceptre(k, n, { kind })   'ankh' Emperor, 45 long, ring and red heart · 'globe' Empress · 'cup' King of Cups · 'mace' King of Pentacles, 30 long
 *   orb(k, n, { r })          the Emperor's, gold with a cross. Origin under it: rests on a palm
 *   papalCross(k, n)          Hierophant's staff with three bars: 34 above the hand, 60 below (`below`)
 *   scales(k, n, { kind })    'justice' (hangs from the fingers by a ring) · 'merchant' (pentacles-06, held by its tongue). Origin in the fingers,
 *                             pans 34 below. Parts `.beam`, `.panL`, `.panR` (+x is L)
 *   weigh(r, n, deg, sway)    tips the beam, + = the left (+x) pan sinks; the pans stay upright and swing by `sway` degrees
 *   settle(u)                 0 → 1 with a few dying swings while u runs 0 → 1: `weigh(r, n, 9 * settle(u))`
 *   book(k, n, { open })      18 × 24; open it lies in two hands. Origin in the middle of its back
 *   scroll(k, n, { length })  a roll 18 wide with its end hanging down. Origin in the fist, inside the roll (axis along x)
 * (The crossed keys of the Hierophant are `crossedKeys` in places.ts.)
 * In scene units, as large as on their cards:
 *   caduceus(k, n, { h })     cups-02: staff, two snakes, and the winged red lion's head on top; 130 high, origin at the staff's foot. Wings: `.wings`
 *                             (wings.ts), so `beatWings(r, 'c.wings', t)`; the head is `.head`
 *   trumpet(k, n, { length }) major-20: from the mouthpiece (origin) down −y to the bell, 118 long; `flag: true` hangs its white flag with the red cross to −x
 *   flag(k, n, { kind, w, h })  cloth from the upper corner of its staff side: +x and down. It waves by itself. 'cross' · 'death' (major-13: white rose on black) ·
 *                             or any `color`. `staff: [above, below]` adds a pole, `flip` hangs it to −x
 *   streamer(k, n, { ... })   the Sun's long red banner, traced from the card: climbs from the fist (origin) in an S to a point 194 above and 48 to +x,
 *                             its train falls to −136 (`train: false` leaves it out)
 */
import { curve, type Clay, type P2, type V3 } from '../engine/clay';
import { mix } from '../engine/color';
import { defineScene, held, wave, type Kit, type NodeOpts, type Rig } from '../engine/kit';
import { bead, crown, cutout, dot } from './crowns';
import { level, person, POSES, reach, SKIN, type Look, type Place, type Pose } from './people';
import { BRONZE, face4, gem, GOLD, polish, stroke } from './regalia';
import { beatWings, wings } from './wings';

const RED = 0xc62f36, WHITE = 0xf4f0ea, HOLLOW = 0x5a2a26, NIGHT = 0x2a2336;
type Made = NodeOpts & { gold?: number; res?: number };
/** A ring facing +z, square in section. */
function hoop(c: Clay, x: number, y: number, R: number, w: number, col: number, n = 12, deep = w * 0.8): void {
  const p = (i: number, r: number, z: number): V3 => { const a = ((i + 0.5) / n) * Math.PI * 2; return [x + Math.cos(a) * r, y + Math.sin(a) * r, z]; };
  for (let i = 0; i < n; i++) { const a = ((i + 1) / n) * Math.PI * 2, u: V3 = [Math.cos(a), Math.sin(a), 0], v: V3 = [-u[0], -u[1], 0]; for (const z of [deep, -deep]) face4(c, p(i, R - w, z), p(i + 1, R - w, z), p(i, R + w, z), p(i + 1, R + w, z), col, [0, 0, z]); face4(c, p(i, R + w, deep), p(i + 1, R + w, deep), p(i, R + w, -deep), p(i + 1, R + w, -deep), col, u); face4(c, p(i, R - w, deep), p(i + 1, R - w, deep), p(i, R - w, -deep), p(i + 1, R - w, -deep), col, v); }
}
/** A bar along x: half length, half height, half depth, a little broader at its ends. */
const bar = (c: Clay, y: number, l: number, h: number, d: number, col: number, end = 1.25) => c.at([0, y, 0], [0, 0, -90], () => gem(c, [[-l, 0], [-l, h * end * 1.414, d * 1.414], [0, h * 1.414, d * 1.414], [l, h * end * 1.414, d * 1.414], [l, 0]], 4, col, 45));

// ================================================================= sceptres, orb, cross
export function sceptre(k: Kit, n: string, o: Made & { kind?: 'ankh' | 'globe' | 'cup' | 'mace' } = {}): string {
  const { kind = 'ankh', gold: g = GOLD, res = 2.6, ...node } = o, brown = mix(g, 0x7a4a20, 0.55);
  return k.clay(n, { turn: -0.05, ...node, res }, (c) => {
    if (kind === 'ankh') {
      polish(() => { gem(c, [[-12, 0], [-12, 1.9], [0, 1.5], [27, 1.9], [27, 0]], 4, g, 45); bar(c, 28, 6, 0.95, 1.1, g, 1.35); hoop(c, 0, 33, 3.0, 0.95, g); });
      for (const z of [0.5, -0.5]) dot(c, 0, 33, z, 1.75, 0xd8452c, 8);
      for (const z of [1.45, -1.45]) stroke(c, [0, 4], [0, 25], 0.35, 0.35, z, BRONZE);
    }
    if (kind === 'globe') {
      gem(c, [[-9, 0], [-9, 1.4], [1, 1.6], [3.4, 1.78], [5.8, 1.96], [8.2, 2.14], [10.4, 2.4], [10.4, 0]], 8, (i, j) => ((i + j) & 1 ? brown : g), 22.5);
      polish(() => { gem(c, [[9.8, 2.6], [10.8, 3.5], [12, 3.5], [12.8, 2.2]], 8, g, 22.5); gem(c, [[12, 0], [12.6, 2.6], [14.6, 4.5], [17.4, 4.9], [20.2, 3.9], [21.8, 1.9], [22, 0]], 10, g, 18); });
    }
    if (kind === 'cup') {
      polish(() => {
        gem(c, [[-10, 0], [-10, 2.2], [-8.6, 2.2], [-8.6, 1.7], [9, 1.9], [9, 2.7], [10.6, 2.7], [10.6, 1.8]], 8, g, 22.5);
        gem(c, [[10.4, 1.8], [12, 1.7], [16.6, 3.3], [18, 4.9], [19.2, 4.9], [19.2, 3.9]], 8, g, 22.5);
      });
      gem(c, [[17.6, 0], [17.6, 2.6], [19.2, 3.9]], 8, HOLLOW, 22.5);
      for (const s of [-1, 0, 1]) c.at([s * 0.95, 12.2, 1.75 - Math.abs(s) * 0.25], [18, s * 24, -s * 14], () => stroke(c, [0, 0], [0, 3.6], 0.2, 0.42, 0.25, BRONZE));
      for (const y of [3.4, 5.4]) stroke(c, [-1.6, y], [1.6, y], 0.32, 0.32, 1.95, BRONZE);
    }
    if (kind === 'mace') {
      gem(c, [[-13, 0], [-13, 1.3], [0, 1.6], [14, 2.4], [14, 0]], 6, (i) => (i % 3 === 0 ? g : brown), 0);
      polish(() => { gem(c, [[13.4, 2.5], [14.2, 3.2], [15.2, 3.2], [15.8, 2]], 8, g, 22.5); gem(c, [[15, 0], [15.6, 2.8], [17.8, 4.9], [20.6, 5.2], [23.2, 4.1], [24.8, 2], [25, 0]], 10, g, 18); });
    }
  });
}
export function orb(k: Kit, n: string, o: Made & { r?: number } = {}): string {
  const { r = 5.4, gold: g = GOLD, res = 2.6, ...node } = o;
  return k.clay(n, { turn: -0.05, ...node, res }, (c) => c.at([0, r, 0], 0, () => {
    polish(() => { gem(c, [[-r, 0], [-r * 0.92, r * 0.4], [-r * 0.6, r * 0.8], [-r * 0.1, r], [r * 0.6, r * 0.8], [r * 0.93, r * 0.38], [r, 0]], 12, g, 15); gem(c, [[r * -0.02, r * 0.98], [r * -0.02, r * 1.1], [r * 0.2, r * 1.09], [r * 0.2, r * 0.95]], 12, g, 15); });
    polish(() => { gem(c, [[r * 0.94, r * 0.3], [r * 1.12, r * 0.3], [r * 1.12, r * 0.14], [r * 1.9, r * 0.16], [r * 1.9, 0]], 4, g, 45); bar(c, r * 1.52, r * 0.42, r * 0.12, r * 0.12, g); });
  }));
}
export function papalCross(k: Kit, n: string, o: Made & { below?: number } = {}): string {
  const { below = 60, gold: g = GOLD, res = 2.4, ...node } = o;
  return k.clay(n, { turn: -0.05, ...node, res }, (c) => polish(() => {
    gem(c, [[-below, 0], [-below, 1.1], [0, 1.15], [30, 1.15], [31, 1.9], [33, 1.6], [34, 0]], 6, g, 0);
    for (const [y, l] of [[19, 7.6], [23.4, 5.8], [27.6, 4]]) { bar(c, y, l, 0.72, 0.8, g, 1.2); for (const s of [-1, 1]) c.at([s * l, y, 0], [0, 0, 90], () => gem(c, [[-1.3, 0], [0, 1.25], [1.3, 0]], 4, g, 45)); }
  }));
}
// ================================================================= scales
export function scales(k: Kit, n: string, o: Made & { kind?: 'justice' | 'merchant'; /** Half the beam, and how far the pans hang. */ arm?: number; drop?: number } = {}): string {
  const { kind = 'merchant', arm = kind === 'justice' ? 12.5 : 13, drop = kind === 'justice' ? 21 : 20, gold: g = GOLD, res = 2.6, group = n, ...node } = o, low = kind === 'justice' ? -14 : -13, base = { group, res, turn: -0.05 };
  k.clay(n, { ...node, ...base }, (c) => polish(() => {
    if (kind === 'justice') { hoop(c, 0, -0.6, 1.6, 0.5, g, 8); gem(c, [[-20, 0], [-18.6, 1], [-17, 0.8], [low - 1.8, 1.9], [low + 1, 1.9], [low + 2, 1.1], [-7, 1.3], [-6.4, 2.3], [-5.2, 2.3], [-4.6, 1.3], [-2.6, 1.6], [-2, 0]], 6, g); }
    else gem(c, [[low - 1.6, 0], [low - 1, 1.6], [low + 1, 1.6], [low + 2.2, 1.1], [1, 0.8], [2.2, 1.5], [3.4, 0]], 6, g);
  }));
  k.pivot(`${n}.beam`, { parent: n, at: [0, low, 0.2], group });
  k.clay(`${n}.rod`, { ...base, parent: `${n}.beam` }, (c) => polish(() => { bar(c, 0, arm, 0.62, 0.7, g, 1); for (const s of [-1, 1]) bead(c, s * arm, 0, 0, 1.25, g); for (const z of [1.7, -1.7]) dot(c, 0, 0, z, 1, BRONZE); }));
  for (const [id, s] of [['L', 1], ['R', -1]] as const) k.clay(`${n}.pan${id}`, { ...base, parent: `${n}.beam`, at: [s * arm, -0.6, 0] }, (c) => {
    // Three cords, then a shallow bowl.
    for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + Math.PI / 2, x = Math.cos(a) * 4.9, z = Math.sin(a) * 4.9, w = 0.24; face4(c, [-w, 0, 0], [w, 0, 0], [x - w, -drop, z], [x + w, -drop, z], BRONZE); }
    polish(() => { gem(c, [[-drop - 2.6, 0], [-drop - 2.6, 2], [-drop - 1.2, 4.6], [-drop, 5.3]], 10, g, 18); gem(c, [[-drop, 5.3], [-drop, 4.7]], 10, g, 18); });
    gem(c, [[-drop - 1.6, 0], [-drop - 1.6, 2.6], [-drop, 4.7]], 10, HOLLOW, 18);
  });
  return n;
}
/** Tips the beam; the pans keep hanging straight down. Give it a held value. */
export function weigh(r: Rig, n: string, deg: number, sway = 0): void { r.turn(`${n}.beam`, 0, 0, -deg); r.turn(`${n}.panL`, 0, 0, deg + sway); r.turn(`${n}.panR`, 0, 0, deg + sway * 0.8); }
/** From 0 to 1 the way a balance comes to rest: it overshoots, swings back, and dies down. */
export const settle = (u: number, swings = 2.5): number => (u <= 0 ? 0 : u >= 1 ? 1 : 1 - (1 - u) ** 2 * Math.exp(-2.2 * u) * Math.cos(u * swings * Math.PI * 2));

// ================================================================= book and scroll
export function book(k: Kit, n: string, o: NodeOpts & { open?: boolean; cover?: number; page?: number; res?: number } = {}): string {
  const { open = true, cover = 0x8a2f38, page = 0xf3e8d2, res = 2.2, ...node } = o, ink = mix(page, 0x5a3a48, 0.7);
  return k.clay(n, { ...node, res }, (c) => {
    if (!open) { c.box(0, 0, 0, 18, 24, 5, 0.3, cover); c.box(0.9, 0, 0, 17.6, 22.6, 3.6, 0, page); polish(() => { for (const y of [-10.4, 10.4]) for (const x of [-7.4, 7.4]) cutout(c, [[y - 1.4, x - 1.4, x + 1.4], [y + 1.4, x - 1.4, x + 1.4]], 2.6, GOLD); }); return; }
    for (const s of [1, -1]) {
      face4(c, [0, -12.6, -1.4], [s * 18.6, -12.6, 2.2], [0, 12.6, -1.4], [s * 18.6, 12.6, 2.2], cover);
      // Two leaves arch up from the fold.
      const P: P2[] = [[0, 0.6], [1.3, 2], [9, 3], [17.4, 2.9]];
      for (let i = 0; i < 3; i++) { const [x, z] = P[i], [X, Z] = P[i + 1]; face4(c, [s * x, -11.6, z], [s * X, -11.6, Z], [s * x, 11.6, z], [s * X, 11.6, Z], page); }
      face4(c, [0, -11.6, -1.2], [s * 17.4, -11.6, 2.1], [s * 1.3, -11.6, 2], [s * 17.4, -11.6, 2.9], mix(page, ink, 0.25), [0, -1, 0]);
      for (let i = 0; i < 5; i++) { const y = 7.6 - i * 3.6; face4(c, [s * 9, y, 3.2], [s * (i === 4 ? 12 : 15.4), y, 3.15], [s * 9, y + 0.7, 3.2], [s * (i === 4 ? 12 : 15.4), y + 0.7, 3.15], ink); face4(c, [s * 3, y, 2.42], [s * 9, y, 3.2], [s * 3, y + 0.7, 2.42], [s * 9, y + 0.7, 3.2], ink); }
    }
  });
}
export function scroll(k: Kit, n: string, o: NodeOpts & { /** How far the open end hangs down. */ length?: number; width?: number; paper?: number; res?: number } = {}): string {
  const { length: L = 20, width: W = 18, paper = 0xeadfca, res = 2.2, ...node } = o, dark = mix(paper, 0x7a5a50, 0.4), ink = mix(paper, 0x4a3040, 0.75);
  return k.clay(n, { ...node, res }, (c) => {
    c.at([0, 0, 0], [0, 0, 90], () => gem(c, [[-W / 2 - 0.6, 0], [-W / 2 - 0.6, 3.2], [W / 2 + 0.6, 3.2], [W / 2 + 0.6, 0]], 10, (_i, j) => (j === 1 ? paper : dark), 18));
    for (const s of [-1, 1]) c.at([s * (W / 2 + 0.7), 0, 0], [0, s * 90, 0], () => hoop(c, 0, 0, 1.7, 0.3, ink, 8, 0.05));
    stroke(c, [-W / 2, -3.3], [W / 2, -3.3], 0.42, 0.42, 1.9, ink);
    const P: P2[] = [[0, 1.4], [-L * 0.35, 2.6], [-L * 0.75, 2.6], [-L, 3.4], [-L - 1, 4.8], [-L + 0.4, 5.4]];
    for (let i = 0; i < 5; i++) { const [y, z] = P[i], [Y, Z] = P[i + 1]; face4(c, [-W / 2, Y, Z], [W / 2, Y, Z], [-W / 2, y, z], [W / 2, y, z], paper, [0, 0, 1], dark); }
    for (let i = 0; i < 4; i++) { const y = -L * (0.2 + i * 0.17), q = Math.min(1, -y / (L * 0.35)); stroke(c, [-W * 0.36, y], [W * (i === 3 ? 0.05 : 0.36), y], 0.55, 0.55, 1.4 + 1.2 * q + 0.2, ink); }
  });
}

// ================================================================= caduceus
/** The lion's mask, half a unit wide: a broad bridge, slanting eyes, square muzzle. Points of the right half; the left is its mirror image. */
function lionMask(c: Clay, S: number, coat: number, dark: number): void {
  const p = (x: number, y: number, z: number): V3 => [x * S, y * S, z * S], deep = mix(coat, dark, 0.45), pale = mix(coat, 0xf6b080, 0.35);
  c.mirror(() => {
    const f = (A: V3, B: V3, C: V3, D: V3, col = coat) => face4(c, p(...A), p(...B), p(...C), p(...D), col);
    f([0, 0.4, 0.52], [0.24, 0.34, 0.5], [0, 0.98, 0.16], [0.56, 0.84, 0.04]); f([0.24, 0.34, 0.5], [0.9, 0.3, -0.1], [0.56, 0.84, 0.04], [0.9, 0.3, -0.1], deep);
    f([0, -0.26, 0.92], [0.2, -0.24, 0.86], [0, 0.4, 0.52], [0.24, 0.34, 0.5], pale); f([0.2, -0.24, 0.86], [0.52, -0.34, 0.5], [0.24, 0.34, 0.5], [0.34, 0.04, 0.4], deep);
    f([0.52, -0.34, 0.5], [0.86, -0.3, -0.05], [0.34, 0.04, 0.4], [0.9, 0.3, -0.1]); f([0.34, 0.04, 0.4], [0.9, 0.3, -0.1], [0.24, 0.34, 0.5], [0.24, 0.34, 0.5]);
    f([0, -0.6, 0.84], [0.44, -0.6, 0.62], [0, -0.3, 0.94], [0.2, -0.24, 0.87], pale); f([0.44, -0.6, 0.62], [0.52, -0.34, 0.5], [0.2, -0.24, 0.87], [0.2, -0.24, 0.87], pale);
    f([0.44, -0.6, 0.62], [0.64, -0.78, 0.04], [0.52, -0.34, 0.5], [0.86, -0.3, -0.05]);
    f([0, -0.98, 0.52], [0.26, -0.92, 0.42], [0, -0.66, 0.74], [0.4, -0.66, 0.56]); f([0.26, -0.92, 0.42], [0.44, -1.02, 0], [0.4, -0.66, 0.56], [0.64, -0.78, 0.04], deep);
    // Nose, mouth, the slit of the eye under a heavy brow.
    f([0, -0.46, 0.94], [0.05, -0.42, 0.93], [0, -0.24, 0.97], [0.19, -0.23, 0.9], dark); f([0, -0.68, 0.8], [0.42, -0.67, 0.61], [0, -0.6, 0.86], [0.45, -0.6, 0.64], dark); f([0, -0.6, 0.87], [0.03, -0.6, 0.87], [0, -0.44, 0.95], [0.03, -0.44, 0.95], dark);
    f([0.27, 0.12, 0.5], [0.6, 0.27, 0.28], [0.27, 0.26, 0.54], [0.66, 0.36, 0.24], dark); f([0.34, 0.17, 0.5], [0.5, 0.25, 0.38], [0.34, 0.25, 0.51], [0.5, 0.3, 0.38], 0xf6d458);
    f([0.6, 0.72, 0.1], [0.86, 0.62, 0], [0.72, 1.14, -0.02], [0.94, 1.0, -0.06], deep);
  });
}
/** One lock of the mane, from the origin up +y: a light and a dark half that meet on a ridge, and a tip that leans over. */
function tuft(c: Clay, l: number, w: number, lit: number, dark: number): void {
  const q: V3[] = [[0, 0, 0], [w * 0.1, l * 0.45, w * 0.55], [w * 0.55, l, 0]];
  face4(c, [-w * 0.7, 0, -w * 0.2], q[0], [-w * 0.8, l * 0.42, -w * 0.1], q[1], lit); face4(c, [-w * 0.8, l * 0.42, -w * 0.1], q[1], q[2], q[2], lit);
  face4(c, q[0], [w * 0.7, 0, -w * 0.2], q[1], [w * 0.9, l * 0.4, -w * 0.1], mix(lit, dark, 0.5)); face4(c, q[1], [w * 0.9, l * 0.4, -w * 0.1], q[2], q[2], mix(lit, dark, 0.5));
}
export function caduceus(k: Kit, n: string, o: NodeOpts & { h?: number; lion?: number; rod?: number; snake?: number; /** Leave out head and wings. */ bare?: boolean; res?: number } = {}): string {
  const { h = 130, lion = 0xdc5a34, rod = 0x3f5f78, snake = 0x2f4152, bare, res = 1.8, ...node } = o, u = h / 130, group = node.group ?? n, S = (v: number) => v * u, mane = mix(lion, 0x6a1a24, 0.62);
  k.clay(n, { ...node, group, res, soft: 0.4 }, (c) => {
    gem(c, [[0, 0], [S(4), S(2)], [S(9), S(0.9)], [S(80), S(1.4)], [S(80), 0]], 6, rod);
    // Two snakes: they cross three times, wider and wider, and turn their heads out and down.
    c.mirror(() => c.tube(([[0.3, 9, 1.6], [3.6, 13, 0.6], [3.8, 18, 0], [0.3, 23, -1.6], [-6, 27, -0.6], [-9.4, 35, 0], [-6, 43, 0.8], [0, 48, 1.8], [9, 54, 0.6], [16, 61, 0], [19, 68, 0], [17, 74, 0], [11, 74.5, 1], [8.4, 69.5, 1.4]] as V3[]).map((p) => p.map(S) as unknown as V3), [0.6, 1, 1.2, 1.4, 1.5, 1.6, 1.7, 1.8, 1.8, 1.8, 1.8, 1.7, 2.4, 0.7].map(S), snake));
  });
  if (bare) return n;
  k.pivot(`${n}.head`, { parent: n, at: [0, S(100), 0], group: `${group}.lion` });
  // Three rings of heavy locks, the darkest behind.
  for (const [q, N, l, r0, z, col] of [[0, 15, 19, 13, -6, mane], [1, 13, 15, 11.5, -2, mix(lion, mane, 0.5)], [2, 11, 10, 11, 2, lion]] as const) k.clay(`${n}.mane${q}`, { parent: `${n}.head`, group: `${group}.lion${q}`, res: res * 0.9, turn: -0.1 }, (c) => { for (let i = 0; i < N; i++) { const a = ((i + 0.5 * (q & 1)) / N) * 360 - 90, A = (a * Math.PI) / 180, L = l * (0.9 + 0.22 * ((i * 7 + q * 3) % 5) / 4) * (Math.sin(A) < -0.5 ? 1.25 : 1); c.at([S(Math.cos(A) * r0 * 0.94), S(Math.sin(A) * r0), S(z)], [0, 0, a - 90 + (i % 2 ? 10 : -10)], () => tuft(c, S(L), S(L * 0.33), i % 3 ? col : mix(col, mane, 0.35), mane)); } });
  k.clay(`${n}.face`, { parent: `${n}.head`, at: [0, 0, S(2)], group: `${group}.lion`, res, turn: 0.05 }, (c) => lionMask(c, S(17), lion, 0x4a1622));
  wings(k, `${n}.wings`, { parent: `${n}.head`, at: [0, S(-3), S(-9)], span: S(196), fold: 0.12, sweep: 4, group: `${group}.wings`, colors: { edge: mix(lion, 0xf07a40, 0.3), covert: mix(lion, mane, 0.3), long: [mix(lion, mane, 0.65), mix(lion, mane, 0.8), mix(lion, mane, 0.55)], line: 0x4a1622 } });
  return n;
}

// ================================================================= cloth on a staff
export interface FlagOpts extends NodeOpts {
  /** cross: red on white. death: the white rose on black. plain: `color`. */
  kind?: 'cross' | 'death' | 'plain';
  w?: number; h?: number; color?: number;
  /** Pole along the hoist: how far it stands above the cloth and reaches below it. */
  staff?: readonly [number, number]; pole?: number;
  /** Cloth to −x instead. */
  flip?: boolean;
  /** Depth of its waves, 1 = a breeze; whole waves per loop. */
  wind?: number; beats?: number;
  res?: number;
}
/** A flag: stiff folds that run down it, and a wave that travels out from the staff. Mount it by the upper corner at the staff. */
export function flag(k: Kit, n: string, o: FlagOpts = {}): string {
  const { kind = 'cross', w = kind === 'death' ? 98 : 60, h = kind === 'death' ? 94 : 60, color = kind === 'death' ? NIGHT : kind === 'cross' ? WHITE : RED, staff, pole = 0xd9b04a, flip, wind = 1, beats = 3, res = 1.6, ...node } = o, s = flip ? -1 : 1, group = node.group ?? n;
  // Resting shape: two folds, deeper toward the free end, whose lower corner drags.
  const lie = (x: number, y: number, z = 0): V3 => { const u = x / w; return [s * x * 0.97, -y - h * 0.05 * u * u * (y / h), Math.sin(u * 8.4 + (y / h) * 1.4) * u * w * 0.045 * wind + z]; };
  if (staff) k.clay(`${n}.staff`, { ...node, group, res: 2 }, (c) => c.at([0, 0, 0], 0, () => { gem(c, [[-h - staff[1], 0], [-h - staff[1], 1.5], [staff[0], 1.5], [staff[0], 0]], 6, pole); polish(() => gem(c, [[staff[0], 0], [staff[0] + 1.5, 2.4], [staff[0] + 7, 0]], 6, GOLD)); }));
  return k.clay(n, { ...node, group: `${group}.cloth`, res, turn: 0.12, shade: kind === 'death' ? 0.7 : 0.85, wave: { from: [0, 0, 0], along: [s * w, 0, 0], amp: [0, w * 0.012 * wind, w * 0.075 * wind], cycles: beats, waves: 1.1 } }, (c) => {
    const X = kind === 'cross' ? [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1] : Array.from({ length: 13 }, (_, i) => i / 12), Y = kind === 'cross' ? [0, 0.2, 0.4, 0.6, 0.8, 1] : [0, 0.25, 0.5, 0.75, 1];
    for (let i = 0; i < X.length - 1; i++) for (let j = 0; j < Y.length - 1; j++) { const red = kind === 'cross' && ((i > 3 && i < 6) || j === 2); face4(c, lie(X[i] * w, Y[j + 1] * h), lie(X[i + 1] * w, Y[j + 1] * h), lie(X[i] * w, Y[j] * h), lie(X[i + 1] * w, Y[j] * h), red ? 0xd8452c : color); }
    if (kind === 'death') for (const z of [1, -1]) heraldicRose(c, (x, y, up) => lie(w * 0.51 + x * h * 0.39, h * 0.5 - y * h * 0.39, z * (0.7 + up * 0.6)), z);
  });
}
/** The rose of Death's banner: five broad petals, five more inside them, a studded heart, thorns between. Radius 1. */
function heraldicRose(c: Clay, at: (x: number, y: number, up: number) => V3, face: number): void {
  let up = 0;
  const q = (a: number, r: number): V3 => at(Math.cos(a) * r, Math.sin(a) * r, up), quad = (a: number, r: number, b: number, t: number, A: number, R: number, B: number, T: number, col: number) => face4(c, q(a, r), q(b, t), q(A, R), q(B, T), col, [0, 0, face]), line = 0x54485e, h = Math.PI / 5;
  for (let i = 0; i < 5; i++) {
    const m = Math.PI / 2 + (i * Math.PI * 2) / 5, p = m + h, each = (f: (a: (v: number) => number) => void, from = m) => { for (const s of [-1, 1]) f((v) => from + s * h * v); };
    // Outer petal: heart-shaped, its edge rolled over. Inner petal, outlined. A thorn-leaf in the gap.
    up = 0; each((a) => { quad(m, 0.3, a(0.86), 0.36, m, 0.6, a(0.9), 0.62, WHITE); quad(m, 0.6, a(0.9), 0.62, m, 0.82, a(0.6), 0.95, WHITE); quad(a(0.9), 0.62, a(0.9), 0.62, a(0.6), 0.95, a(0.88), 0.82, WHITE); });
    quad(p - 0.06, 0.76, p + 0.06, 0.76, p - 0.1, 0.9, p + 0.1, 0.9, WHITE); quad(p - 0.1, 0.9, p + 0.1, 0.9, p, 1.12, p, 1.12, WHITE);
    up = 1; each((a) => quad(a(0.2), 0.7, a(0.66), 0.79, a(0.18), 0.76, a(0.7), 0.85, line)); each((a) => quad(p, 0.1, a(0.8), 0.1, p, 0.56, a(0.8), 0.5, line), p);
    up = 2; each((a) => quad(p, 0.1, a(0.62), 0.1, p, 0.49, a(0.64), 0.44, WHITE), p);
  }
  for (const [r, col, u] of [[0.27, line, 3], [0.2, 0xe8c25a, 4]] as const) { up = u; for (let i = 0; i < 3; i++) { const a = (v: number) => (v / 8 + 1 / 16) * Math.PI * 2; quad(a(i), r, a(7 - i), r, a(i + 1), r, a(6 - i), r, col); } }
}
/** Its two edges from the fist to the tip, measured on the Sun; and the train that falls behind the horse. */
const RISE: readonly (readonly P2[])[] = [[[-4, -6], [-30, -2], [-42, 20], [-34, 52], [-4, 76], [17, 90], [18, 116], [30, 146], [42, 172], [48, 194]], [[8, 2], [8, 12], [26, 16], [50, 28], [63, 54], [65, 86], [63, 118], [57, 146], [51, 172], [49, 194]]];
const TRAIN: readonly (readonly P2[])[] = [[[-4, 4], [8, -24], [14, -56], [8, -98], [-10, -134]], [[8, 6], [34, -30], [46, -60], [38, -100], [20, -136]]];
/** The Sun's banner: one great cloth that climbs from the fist in an S and ends in a point; three broad folds, each with a thin dark side. */
export function streamer(k: Kit, n: string, o: NodeOpts & { /** Left and right edge, from the fist (origin) outward. */ edges?: readonly (readonly P2[])[]; /** Hang the train below the fist too. */ train?: boolean; color?: number; wind?: number; beats?: number; res?: number } = {}): string {
  const { edges, train = !edges, color = 0xdd5230, wind = 1, beats = 2, res = 1.3, ...node } = o, group = node.group ?? n, dark = mix(color, 0x5a1430, 0.6);
  const U = [0, 0.3, 0.36, 0.68, 0.74, 1], Z = [-0.1, 0.12, -0.12, 0.14, -0.1, 0.1];
  const cloth = (id: string, E: readonly (readonly P2[])[], rows: number, place: NodeOpts) => {
    const side = (e: readonly P2[], v: number) => curve(e.map(([x, y]) => [x, y, 0] as V3), v * (e.length - 1));
    const P = (i: number, j: number, lift = 0): V3 => { const v = i / rows, a = side(E[0], v), b = side(E[1], v), w = Math.hypot(b[0] - a[0], b[1] - a[1]); return [a[0] + (b[0] - a[0]) * U[j], a[1] + (b[1] - a[1]) * U[j], Z[j] * w + 6 * Math.sin(v * 5) + lift]; };
    const [ex, ey] = E[0][E[0].length - 1], ahead = P(1, 2)[0] >= P(1, 0)[0] ? 1 : -1;
    k.clay(id, { ...place, group, res, turn: 0.1, wave: { from: [0, 0, 0], along: [ex, ey, 0], amp: [8 * wind, 2 * wind, 7 * wind], cycles: beats, waves: 0.8 } }, (c) => { for (let i = 0; i < rows; i++) for (let j = 0; j < 5; j++) face4(c, P(i, j), P(i, j + 1), P(i + 1, j), P(i + 1, j + 1), j & 1 ? dark : color, [0, 0, ahead], dark); });
  };
  cloth(n, edges ?? RISE, 26, node);
  if (train) cloth(`${n}.train`, TRAIN, 12, { parent: n, at: [0, 0, -3] });
  return n;
}

// ================================================================= the trumpet of Judgement
export function trumpet(k: Kit, n: string, o: NodeOpts & { length?: number; gold?: number; flag?: boolean; res?: number } = {}): string {
  const { length: L = 118, gold: g = GOLD, flag: cloth = true, res = 1.8, ...node } = o, u = L / 118, S = (r: readonly number[][]) => r.map((p) => p.map((v) => v * u)), group = node.group ?? n;
  k.clay(n, { ...node, group, res, turn: -0.1 }, (c) => {
    polish(() => {
      gem(c, S([[-118, 14.5], [-116.5, 14.5], [-112, 10.5], [-104, 6.4], [-92, 4.8], [-60, 3.6], [-6, 2.2], [-6, 0]]), 10, g, 18);
      for (const [y, r] of [[-92, 6.2], [-60, 5], [-28, 4]]) gem(c, S([[y - 1.6, r * 0.8], [y - 0.8, r], [y + 0.8, r], [y + 1.6, r * 0.8]]), 8, g, 22.5);
      gem(c, S([[-8, 2], [-6, 3], [-1, 3.6], [0, 3.6], [0, 0]]), 8, g, 22.5);
    });
    gem(c, S([[-118, 14.5], [-117, 11.5], [-110, 5], [-110, 0]]), 10, HOLLOW, 18);
  });
  if (cloth) {
    flag(k, `${n}.flag`, { parent: n, at: [-4.4 * u, -34 * u, 0], w: 58 * u, h: 60 * u, flip: true, group: `${group}.flag` });
    k.clay(`${n}.ties`, { parent: n, group, res }, (c) => { for (const y of [-35, -64, -92]) c.box(-3.4 * u, y * u, 0, 6 * u, 1.4 * u, 1.4 * u, 0, RED); });
  }
  return n;
}

// ================================================================= studio
const field = (draw: (k: Kit) => void, tick?: (r: Rig, t: number) => void, top = 0xc6bbbb) => defineScene({ loop: 6, build(k) {
  k.sky({ stops: [[-1, mix(top, 0xffffff, 0.2)], [1, top]] });
  k.light({ dir: [-0.66, 0.66, 0.36], tones: 'day', ink: 0.55, area: { r: 200, at: [0, 0, 0] } });
  draw(k);
}, tick, audio: { layers: [] } });
/** Small things at twice their size, as they appear beside a figure of scale 2. */
export const hands = field((k) => {
  (['ankh', 'globe', 'cup', 'mace'] as const).forEach((kind, i) => sceptre(k, kind, { kind, at: [-122 + i * 34, 0, 0], scale: 2 }));
  papalCross(k, 'cross', { at: [16, 0, 0], scale: 2, below: 14 }); orb(k, 'orb', { at: [52, 28, 0], scale: 2 });
  scales(k, 'just', { kind: 'justice', at: [104, 70, 0], scale: 2 }); scales(k, 'merch', { at: [104, -20, 0], scale: 2 });
  book(k, 'book', { at: [-100, -76, 0], rot: [-30, 0, 0], scale: 1.8 }); book(k, 'shut', { open: false, at: [-40, -76, 0], rot: [0, -25, 0], scale: 1.6 }); scroll(k, 'scroll', { at: [16, -60, 0], scale: 2 });
}, (r, t) => { const u = held(t, 48); weigh(r, 'just', 10 * settle(u * 1.6), 2 * wave(u, 2)); weigh(r, 'merch', -10 * settle(u * 1.6), 0); });
export const lionStaff = field((k) => caduceus(k, 'c', { at: [0, -60, 0] }), (r, t) => beatWings(r, 'c.wings', held(t, 48), { beats: 2, amp: 5 }), 0x9fd0e2);
export const flags = field((k) => { trumpet(k, 't', { at: [-96, 80, 0], rot: [0, 0, 12] }); flag(k, 'd', { kind: 'death', at: [-44, 90, 0], staff: [8, 60] }); streamer(k, 's', { at: [102, -30, 0], scale: 0.72 }); }, undefined, 0x9fd0e2);
/** In a fist, as on the cards. */
export const inHands = field((k) => {
  const make = (n: string, x: number, R: V3, L: V3 | undefined, look: Look): [Pose, Place] => {
    const place: Place = { at: [x, -110, 0], scale: 1.5, sex: look.sex };
    let pose: Pose = reach(POSES.stand, place, 'handR', [x + R[0], R[1], R[2]], { grip: [0, 1, 0] });
    if (L) pose = reach(pose, place, 'handL', [x + L[0], L[1], L[2]], { grip: [0, 0, 1] });
    person(k, n, pose, { ...place, ...look, hands: { R: 'fist', L: L ? 'fist' : 'flat' } });
    return [pose, place];
  };
  const [a, A] = make('a', -100, [-34, -8, 24], undefined, { skin: SKIN.warm, beard: { style: 'long', color: 0xe6e2dc }, hair: { style: 'long', color: 0xe6e2dc }, top: { color: 0xb8323a }, skirt: { color: 0x5a4660, len: 56 } });
  crown(k, 'ac', { kind: 'emperor', parent: 'a.skull' }); sceptre(k, 'as', { kind: 'ankh', ...level('a', a, A, 'handR') });
  const [b, B] = make('b', 0, [-34, -4, 24], [36, 10, 22], { skin: SKIN.fair, hair: { style: 'bob', color: 0xe0b860 }, top: { color: 0xb8323a }, skirt: { color: 0x5a4660, len: 56 } });
  crown(k, 'bc', { kind: 'justice', parent: 'b.skull' }); scales(k, 'bs', { kind: 'justice', ...level('b', b, B, 'handL') }); papalCross(k, 'bp', { ...level('b', b, B, 'handR') });
  const [c, C] = make('c', 112, [-34, -8, 24], undefined, { skin: SKIN.warm, hair: { style: 'bob', color: 0x4a2c20 }, top: { color: 0x4a5a86 }, skirt: { color: 0x5a4660, len: 56 } });
  crown(k, 'cc', { kind: 'kingPentacles', parent: 'c.skull' }); sceptre(k, 'cs', { kind: 'mace', ...level('c', c, C, 'handR') });
}, (r, t) => { for (const n of ['a', 'b', 'c']) r.show(`${n}.blink`, false); weigh(r, 'bs', 7 * wave(held(t, 48), 1)); });
export const studio = hands;
