/**
 * Sphinxes, Anubis under the Wheel, and the four winged ones: whole and reading, or as heads in the corners. A person is 120 high. Every builder
 * takes the usual placement (at, rot, scale, parent, group) next to its own options; movers want the name it was built with and the loop time t,
 * and all of them come back to where they began. Triangles are for scale 1; smaller ones cost less.
 *
 *   sphinx(k, name, {pose, cloth, skin, star, …})      Faces +z, its lion's body going back to one side (`body` in degrees, negative = to its right).
 *                                                      'lie' as before the Chariot, its paws laid to the other side, 27k triangles at scale 2; 'sit' with a sword on
 *                                                      the shoulder, 71 high, 97 with the sword; `round` = radius of the wheel it sits on. 11k.
 *   moveSphinx(r, name, t, {look, turn, phase, arm})   Breathes, blinks, stirs its tail; look −1 / 0 / 1 = its eyes, turn = its head, arm = the sword.
 *   anubis(k, name, {r, skin})                         Lies along the under side of a wheel of radius r; the origin is the WHEEL's centre, so r.turn of
 *                                                      his name carries him along the rim. 6k.
 *   moveAnubis(r, name, t, {heave, phase})             heave 0–1: he lowers his head and braces himself.
 *   guardian(k, name, {who, book, coat})               'man' | 'eagle' | 'lion' | 'bull', all yellow, winged, reading. The man faces +z, the others +x.
 *                                                      130–190 long; the man's bare feet hang 20 above his origin (he sits on a cloud). 20–40k.
 *   moveGuardian(r, name, who, t, {page, amp, aside})  Turns a page at `page` (0–1 of the loop), looks up while it goes over; amp = degrees of the wings;
 *                                                      aside = how far lion and bull turn the head to us (positive when they look left on the card).
 *   tome(k, name, {size, open, cover}), turnPage(…)    Just the open book and its page.
 *   head(k, name, {who})                               The four in natural colours, for the corners. Man, lion and bull face +z, the eagle +x.
 *                                                      Origin in the middle of the head; lion 62 wide, bull 43, eagle 58 long, man 27 high. 3–14k.
 *   moveHead(r, name, who, t, {look, phase})           Breathes, blinks, turns once to the side `look` (±1).
 */
import { curve, facet, poly, type Clay, type Paint, type P2, type V3 } from '../engine/clay';
import { mix } from '../engine/color';
import { defineScene, held, keys, wave, type Kit, type NodeOpts, type Rig } from '../engine/kit';
import { body, DARK, lion, lock, moveBody, polar, put, RAD, snout, Strand, type Frame, type Muzzle, type Pose } from './beasts';
import { person, POSES, reach, type Look, type Pose as Seat } from './people';
import { sword } from './regalia';
import { feather, wings, type WingColors } from './wings';

type Base = NodeOpts & { res: number; soft: number };
const WHITE = 0xf3ede4, NIGHT = 0x2b2532;

// ================================================================= heads: cut from three outlines, like a woodblock
type Solid = (x: number, y: number, z: number) => number;
/** Where side [z, y], front [|x|, y] and plan [|x|, z] all agree. */
interface Block { side: readonly P2[]; front: readonly P2[]; plan: readonly P2[] }
const solid = (b: Block): Solid => {
  const S = poly(b.side), F = poly([[-3, b.front[0][1]], ...b.front, [-3, b.front[b.front.length - 1][1]]]), P = poly([[-3, b.plan[0][1]], ...b.plan, [-3, b.plan[b.plan.length - 1][1]]]);
  return (x, y, z) => Math.max(S(z, y), F(Math.abs(x), y), P(Math.abs(x), z)) * 0.92;
};
const carve = (c: Clay, b: Block, col: Paint, grow = 0): void => {
  const w = Math.min(Math.max(...b.front.map((p) => p[0])), Math.max(...b.plan.map((p) => p[0]))) + grow, y = b.side.map((p) => p[1]), z = b.side.map((p) => p[0]), d = solid(b);
  c.shape([-w, Math.min(...y) - grow, Math.min(...z) - grow, w, Math.max(...y) + grow, Math.max(...z) + grow], (a, e, f) => d(a, e, f) - grow, col);
};
/** Paint seen from the front: outline in [|x|, y], on whatever lies before z0. `odd` = only on one side (1 or −1). */
const mark = (c: Clay, p: readonly P2[], col: number, z0 = 1.5, odd = 0): void => {
  const f = poly(p), x = Math.max(...p.map((q) => q[0])), y = p.map((q) => q[1]);
  c.shape([odd > 0 ? -0.5 : -x, Math.min(...y), z0, odd < 0 ? 0.5 : x, Math.max(...y), 40], (a, b, z) => Math.max(f(odd ? a * odd : Math.abs(a), b), z0 - z), col);
};
/** A grown face of planes, on the scale of people.ts: chin at 0, crown at 18, facing +z. */
const FACE: Block = {
  side: [[4.9, 15], [6.1, 11.9], [5.5, 9.7], [5.8, 6], [6.4, 5.1], [6, 4.2], [6.2, 3.5], [5.5, 2.4], [6.1, 0.9], [4.8, -0.6], [0.2, 1.8], [-2.4, 3], [-7, 7], [-7.7, 12], [-5, 16.6], [0, 18.2], [3.2, 17.2]],
  front: [[0, 18.2], [3.2, 17.6], [5.1, 15], [5.5, 11], [5.2, 7.4], [4.4, 3.8], [2.4, 0.1], [1.1, -0.6], [0, -0.6]],
  plan: [[0, 7.2], [1.9, 6.7], [3.6, 5], [5.1, 2.2], [5.5, -1], [5.1, -5], [2.6, -7.7], [0, -7.8]],
};
const NOSE: Block = { side: [[4.8, 11], [5.9, 10.4], [8.5, 6.9], [8, 6], [4.8, 5.7]], front: [[0.45, 11], [0.7, 8.4], [1.3, 6.5], [1, 5.7]], plan: [[0, 9], [1.5, 9], [1.5, 4], [0, 4]] };
const EYE: readonly P2[] = [[1.1, 8.7], [2, 9.6], [3.6, 9.6], [5, 8.9], [3.7, 7.9], [2, 7.9]];
interface Skin { skin: number; line: number; white: number; lips: number; brow: number }
/** look: −1 to her right, 0 ahead, 1 to her left; 2 = shut. */
function face(c: Clay, s: Skin, look: number): void {
  carve(c, FACE, s.skin); carve(c, NOSE, s.skin);
  c.tint(() => {
    // Brow and lid run out long and level: Egyptian, awake, not unkind.
    mark(c, [[0.8, 10.4], [1.2, 11.3], [3.4, 12.1], [5.6, 11.2], [3.4, 11.2]], s.brow);
    if (look === 2) mark(c, [[1, 8.7], [2.6, 7.9], [5.6, 8.6], [2.6, 8.7]], s.line);
    else {
      mark(c, EYE, s.white);
      for (const q of [1, -1]) { const m = 2.95 + look * q * 0.8; mark(c, [[m - 0.72, 9.6], [m + 0.72, 9.6], [m + 0.62, 7.9], [m - 0.62, 7.9]], DARK, 1.5, q); }
      mark(c, [[0.8, 8.5], [1.8, 9.6], [3.6, 9.9], [5.7, 9.1], [5.7, 8.5], [3.6, 9.1], [2, 9]], s.line);
    }
    mark(c, [[0, 4.9], [0.7, 5], [2, 4.2], [1, 3.3], [0, 3.2]], s.lips);
    mark(c, [[0, 4.4], [1.6, 4.4], [2.3, 4.2], [1.5, 3.9], [0, 4]], mix(s.lips, s.line, 0.6));
  });
}

// ================================================================= sphinxes
export interface SphinxOpts extends NodeOpts {
  /** 'lie' as the Chariot's pair, 'sit' as on top of the Wheel, sword on the shoulder. */
  pose?: 'lie' | 'sit';
  skin?: number;
  /** Dark and light stripes of the headcloth. */
  cloth?: readonly [number, number];
  /** Where its lion's body goes: degrees from straight back toward its left (+x). */
  body?: number;
  /** false = no sword in the hand of a seated one. */
  armed?: boolean;
  /** A star on the breast of a seated one, in this colour. */
  star?: number;
  /** Radius of the wheel a seated one sits on: haunches and tail follow its curve. */
  round?: number;
}
/** The striped headcloth: a cap, two wings beside the face, two lappets on the breast. */
function nemes(c: Clay, [dark, pale]: readonly [number, number]): void {
  const HOOD: Block = {
    side: [[7.2, 14], [6.9, 16.6], [4.4, 19.4], [-0.6, 20.8], [-6, 19], [-9.4, 13], [-10, 4], [-8.6, -6], [-3, -9], [1, -8], [3.4, -2], [3.2, 6], [5.4, 12.6]],
    front: [[0, 20.8], [4.4, 20.2], [7.6, 17.4], [9.4, 11], [11.2, 3], [12.9, -3], [11, -6], [9, -9], [0, -9]],
    plan: [[0, 8], [3, 7.7], [5.8, 5.8], [7.6, 3.8], [12.9, 0.8], [13, -3], [9, -8.6], [3, -10.4], [0, -10.4]],
  };
  // Upright stripes over the brow, level ones down the sides.
  const stripes: Paint = (x, y, z) => { const a = Math.abs(x); return y > 14.2 - Math.max(0, 6 - z) * 0.18 + Math.max(0, a - 6) * 9 ? (Math.floor((x * (20 - y * 0.35)) / 13 / 2.55 + 40.5) % 2 ? pale : dark) : Math.floor((y + a * 0.16 + 40) / 2.7) % 2 ? pale : dark; };
  carve(c, HOOD, stripes);
  c.cut(() => carve(c, { side: [[20, 13.8], [0.6, 13.4], [0.6, -20], [20, -20]], front: [[0, 13.8], [5.1, 13.4], [5.7, 9], [5.2, 4], [4.2, -20], [0, -20]], plan: [[0, 20], [6, 20], [6, 0], [0, 0]] }, dark));
  // The band along the brow.
  c.at([0, 0, 0], 0, () => carve(c, { side: [[7.8, 13], [7.6, 14.6], [-2, 14.8], [-2, 13.2]], front: [[0, 14.8], [6.6, 14.8], [6.9, 13], [0, 13]], plan: [[0, 8], [3, 7.7], [5.8, 5.8], [6.9, 3], [6.9, 0], [0, 0]] }, pale));
  for (const s of [1, -1]) c.at([0, -1, 2.4], [-17, 0, 0], () => c.prism(([[4.3, 3], [11.4, 1], [10.7, -5], [8.4, -11], [4.2, -15.6], [1.7, -15], [2.2, -9], [3.6, -3]] as const).map(([x, y]): P2 => [x * s, y]), 'z', -1.6, 1.4, (x, y) => (Math.floor((y + Math.abs(x) * 0.3 + 40.6) / 2.7) % 2 ? pale : dark), 0.3));
}
// ---- the lying one's body
/** A pen stroke through `p`, pointed at both ends and `w` wide between: colours whatever lies behind it. */
const pen = (c: Clay, p: readonly P2[], w: number, col: number, from = -60, to = 60): void => {
  const n = (p.length - 1) * 4, q = Array.from({ length: n + 1 }, (_, i) => curve(p.map(([x, y]): V3 => [x, y, 0]), i / 4)), side = (i: number, s: number): P2 => {
    const a = q[Math.max(0, i - 1)], b = q[Math.min(n, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, h = (s * w * Math.sin((Math.PI * (i + 0.6)) / (n + 1.2)) ** 0.6) / 2;
    return [q[i][0] - ((b[1] - a[1]) / l) * h, q[i][1] + ((b[0] - a[0]) / l) * h];
  };
  c.tint(() => c.prism([...q.map((_, i) => side(i, 1)), ...q.map((_, i) => side(n - i, -1))], 'z', from, to, col));
};
/** A line along a limb, on its skin: `a` degrees round from the front, ±90 being its two edges as we see them. */
const along = (c: Clay, p: readonly V3[], r: readonly number[], a: number, w: number, col: number): void => {
  const q = p.map((v, i): V3 => { const A = p[Math.max(0, i - 1)], B = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, s = Math.sin(a * RAD) * r[i], f = Math.cos(a * RAD) * r[i]; return [v[0] - ((B[1] - A[1]) / l) * s, v[1] + ((B[0] - A[0]) / l) * s, v[2] + f]; });
  c.tint(() => c.tube(q, [w * 0.4, w, w, w * 0.3], col));
};
/** A paw toward +z, its middle at the origin: the back of it, four toes with a line between each two, claws. */
function toes(c: Clay, w: number, skin: number, line: number, claw: number): void {
  c.soft(1.5, () => c.ball(0, 3, -0.6, [w, 3.1, 4.6], skin));
  const x = (i: number) => (i - 1.5) * w * 0.54, z = (i: number) => 5 - Math.abs(i - 1.5) * 0.9;
  for (let i = 0; i < 4; i++) { c.limb([x(i) * 0.82, 3.7, 0.6], [x(i), 1.8, z(i)], w * 0.31, w * 0.3, skin); c.limb([x(i), 1.5, z(i) + 1], [x(i) * 1.04, 0.2, z(i) + 2.1], 0.55, 0.2, claw); }
  for (let i = 0; i < 3; i++) { const g = (i - 1) * w * 0.54; c.tint(() => c.prism([[g * 0.8 - 0.1, 0.4], [g * 0.8 + 0.1, 0.4], [g + 0.4, 4], [g + 0.4, 9], [g - 0.4, 9], [g - 0.4, 4]], 'y', -1, 9, line)); }
}
/**
 * Couched, as the card draws the Chariot's pair: below the headcloth all lion. One foreleg lies along the ground, the other paw beside it on the side
 * away from the rump, haunch and hind paw behind. Few lines: dark on a light skin, light on a dark one, where dark would be lost.
 */
function couch(k: Kit, name: string, o: { skin: number; line: number; night: boolean; body: number; cloth: readonly [number, number] }, base: Base): void {
  const { skin, line, night, body, cloth } = o, n = (q: string) => `${name}.${q}`, m = body > 0 ? -1 : 1, fine = { ...base, res: 2.1, soft: 0.6 }, draw = night ? 0x8d8fb0 : line, plane = night ? mix(skin, 0x8d8fb0, 0.2) : mix(skin, 0x8a7898, 0.34), claw = night ? 0xb9bace : line;
  // --- the lion behind: trunk, haunches, hind paws
  k.clay(n('trunk'), { ...base, res: 1.8, parent: n('lion') }, (c) => {
    c.soft(3, () => put(c, new Strand([[-5, 13, 9, 11, 7.6], [-11, 14, 9.6, 13, 9.2], [-19, 13, 8.6, 11, 8.8], [-30, 14, 11, 13, 10], [-39, 13, 11, 12, 9], [-45, 10.6, 6, 8, 5.6]]), skin));
    for (const [x, h] of [[-6, 17], [-10.4, 16], [-14.8, 14.6]]) pen(c, [[x, h], [x - 2.2, h - 5.6], [x - 0.6, h - 11]], 1.2, draw);
  });
  for (const s of [1, -1]) k.clay(n(s > 0 ? 'hipL' : 'hipR'), { ...base, res: 2, parent: n('lion'), group: `${base.group}.hip${s}` }, (c) => {
    c.soft(2, () => { put(c, new Strand([[-44, 13, 6, 7, 4.6, 6.6 * s], [-37, 15, 11.4, 12, 5.8, 9 * s], [-28, 12.6, 10.4, 10, 6, 11 * s], [-20.6, 8.6, 5, 5.4, 4.4, 12 * s]]), skin); c.limb([-22, 5, 12.4 * s], [-36, 3.2, 13 * s], 3.4, 2.6, skin); });
    pen(c, [[-38, 23.4], [-28.4, 21.6], [-21, 15], [-18.4, 8.4]], night ? 1.2 : 1, draw); pen(c, [[-37, 17], [-30.4, 14], [-27.4, 8]], 0.8, draw);
  });
  // The hind paw that shows turns to us.
  for (const s of [1, -1]) { const out = s * m > 0; k.clay(n(s > 0 ? 'pawL' : 'pawR'), { ...fine, res: 2.6, parent: n('lion'), group: `${base.group}.hip${s}`, at: [out ? -30 : -33, 0, (out ? 16.4 : 14) * s], rot: [0, out ? 90 + body : 90, 0] }, (c) => toes(c, 4.4, skin, draw, claw)); }
  k.pivot(n('tail'), { parent: n('lion'), at: [-43, 8, 0] });
  k.clay(n('tail.s'), { ...base, group: `${base.group}.tail`, parent: n('tail'), res: 1.8 }, (c) => {
    const P: V3[] = [[1, -1, 0], [-7, -3, 5], [-4, 0, 14], [6, 5, 18.4], [13, 14, 18.6], [12, 23, 18], [5, 24, 17.6], [3.4, 18, 18]], r = [2.6, 2.4, 2.2, 2.1, 2, 2.1, 2.8, 0.6];
    c.tube(P, r, skin);
    // On both sides of the loop's outer edge, so that one of them shows however it is turned.
    if (night) for (const a of [-45, -135]) along(c, P.slice(2, 7), r.slice(2, 7), a, 0.5, draw);
  });
  // --- before it a lion's chest: one deep keel from the throat to the ground, a few strokes of fur down its middle
  k.pivot(n('bust'), { parent: name });
  /** Its rings; `g` = how much thicker. The edge in front is the keel. */
  const keel = (g: number) => [[-2, 7.4, 6.4, 0, 1.6], [6, 8.8, 8.4, 0, 1.4], [14, 10, 9, 0, 0.6], [20.6, 10.4, 7.8, 0, 0], [25.4, 8, 5.8, 0, -0.6], [29, 4.2, 4.4, 0, -0.6]].map(([y, w, d, x, z]) => [y, w + g, d + g, x, z]);
  k.clay(n('chest'), { ...fine, parent: n('bust') }, (c) => {
    c.soft(2, () => { c.plate(keel(0), skin, { n: 10, turn: 0 }); c.plate([[24, 4, 4, 0, -0.8], [35, 3.3, 3.5, 0, -0.2]], skin, { n: 8 }); });
    for (const [x, y, l] of [[-7.6, 14.8, 3.2], [-5.2, 11.2, 3.2], [-2.7, 8.4, 2.6], [5, 11.6, 3.4], [7.6, 15, 3]]) pen(c, [[x, y], [x * 0.9, y - l * 0.5], [x * 0.72, y - l]], 0.8, draw, 0);
  });
  // The headcloth meets below the throat and runs on down it: three bars that narrow to a point.
  k.clay(n('bib'), { ...fine, parent: n('bust'), group: `${base.group}.cloth` }, (c) => {
    c.plate(keel(0.7), (_x, y) => (y < 19.6 && (19.6 - y) % 4.2 > 1.8 ? cloth[1] : cloth[0]), { n: 10, turn: 0 });
    c.cut(() => { c.prism([[0, 21.6], [4.6, 29], [4.6, 40], [-4.6, 40], [-4.6, 29]], 'z', -30, 30, cloth[0]); c.mirror(() => c.prism([[0, 7], [5.6, 18.6], [6.4, 27], [6.4, 40], [30, 40], [30, -9], [0, -9]], 'z', -30, 30, cloth[0])); c.box(0, 10, -15, 60, 60, 30, 0, cloth[0]); });
  });
  for (const s of [1, -1] as const) {
    const id = s > 0 ? 'L' : 'R', near = s !== m;
    k.pivot(n(`arm${id}`), { parent: n('bust'), at: [10.6 * s, 21, 0] });
    k.clay(n(`arm${id}.s`), { ...fine, group: `${base.group}.arm${id}`, parent: n(`arm${id}`) }, (c) => c.at([-10.6 * s, -21, 0], 0, () => {
      // Heavy at the shoulder, down to an elbow just off the ground; from there the foreleg lies along it, the near one across, the other toward us.
      const side = (p: readonly V3[]) => p.map(([x, y, z]): V3 => [x * s, y, z]), U = side([[8.6, 21.4, -1.4], [10.8, 15.8, 0], [11.2, 9, 0.4], [11.8, 5, 0.6]]), u = [4, 5.6, 3.7, 2.8], F = side(near ? [[12, 3.6, 1.4], [8.4, 3.2, 8.6], [2.4, 3, 14], [-3.4, 2.8, 17]] : [[12, 3.6, 1.4], [11.8, 3.4, 6.4], [11.2, 3.2, 11]]), f = near ? [2.8, 3.1, 2.8, 2.5] : [2.8, 3.1, 3];
      c.soft(1.6, () => { c.tube(U, u, skin); c.tube(F, f, skin); }); c.soft(2.4, () => c.limb([11.8 * s, 4.6, 0.6], [14.4 * s, 4.7, -0.8], 2.7, 1.9, skin));
      if (near) c.at([-4.6 * s, 0, 18], [0, -40 * s, 0], () => toes(c, 4.1, skin, draw, claw));
      else c.at([11 * s, 0.4, 13.4], [8, -8 * s, 0], () => toes(c, 4.8, skin, draw, claw), 1.1);
      if (night) { along(c, U, u, -60 * s, 0.5, draw); if (near) along(c, F, f, -62 * s, 0.6, draw); }
      // The plane under it; on the near one the line of the shoulder's muscle and the crease of the elbow.
      along(c, U, u, 78 * s, 1.9, plane);
      if (near) { along(c, F, f, 78 * s, 1.7, plane); pen(c, [[14.8 * s, 18.4], [12.4 * s, 15.4], [11.8 * s, 11.6]], 0.7, draw); pen(c, [[13.8 * s, 7.8], [11.6 * s, 6.4], [11.8 * s, 3.6]], 0.8, draw); }
    }));
  }
}
export function sphinx(k: Kit, name: string, o: SphinxOpts = {}): void {
  const { pose = 'lie', skin = WHITE, cloth = [NIGHT, WHITE], body = pose === 'lie' ? 42 : 78, armed = true, star, round = 0, ...node } = o, n = (q: string) => `${name}.${q}`, base: Base = { group: node.group ?? name, res: 1.2, soft: 0.8 };
  const lie = pose === 'lie', up = lie ? 0 : 19, night = ((skin >> 8) & 255) < 0x60, line = night ? 0x17121e : mix(skin, 0x3a2440, 0.8), dim = night ? 0x6a5f78 : mix(skin, 0x4a3450, 0.55);
  k.pivot(name, node);
  // --- the lion: haunches and tail, facing +x in its own frame
  k.pivot(n('lion'), { parent: name, rot: [0, -90 - body, round ? 7 : 0] });
  const at = (y: number) => y + up;
  if (lie) couch(k, name, { skin, line, night, body, cloth }, base);
  else {
    /** How far the wheel falls away at x. */
    const fall = (x: number) => (round ? round - Math.sqrt(Math.max(0, round * round - x * x)) : 0);
    const foot = (c: Clay, x: number, y: number, z: number, l: number) => { put(c, new Strand([[x, y + 2.7, 2.6, 2.7, 3.2, z], [x + l * 0.6, y + 3, 3, 3, 4.3, z], [x + l, y + 2.2, 1.8, 2.2, 3.5, z]], 1), skin, 0, undefined, { cap: [2, 2.4] }); c.tint(() => { for (const q of [-1.3, 1.3]) c.box(x + l + 0.4, y + 1.6, z + q, 4, 4, 0.7, 0, line); }); };
    k.clay(n('trunk'), { ...base, parent: n('lion') }, (c) => {
      c.soft(3, () => {
        put(c, new Strand([[3, 35, 8, 7, 8], [-3, 27, 10, 10, 10.4], [-10, 19, 10.4, 11, 10], [-18, 12.4, 10, 11.6, 11], [-26, 8, 8, 8, 7.4]]), skin);
        for (const s of [1, -1]) put(c, new Strand([[-26, 9, 6, 7, 5, 6 * s], [-19, 13, 12, 12, 6, 9 * s], [-10, 14, 11, 12, 5.8, 11 * s], [-2, 12, 6, 7, 4.6, 12 * s]]), skin);
      });
      for (const s of [1, -1]) { c.limb([-20, 3.4, 11 * s], [-4, 3, 12.4 * s], 3.4, 3, skin); foot(c, -4, 0, 12.6 * s, 11); }
      // One drawn stroke parts haunch from flank.
      c.tint(() => { for (const s of [1, -1]) c.tube([[-1, 8, 16 * s], [-1.6, 16, 16 * s], [-7, 23, 16 * s]], [0.3, 0.6, 0.25], dim); });
    });
    // The tail runs on round its feet and ends in a tuft.
    k.pivot(n('tail'), { parent: n('lion'), at: [-29, 5, 0] });
    k.clay(n('tail.s'), { ...base, parent: n('tail'), res: 1.4 }, (c) => c.tube([[2, 1, 0], [-7, 1, 3], [-13, 7, 5], [-9, 13, 7], [-3, 9, 9], [-2.6, 1, 13]], [2.6, 2.4, 2.2, 2.1, 2.1, 2], skin));
    k.clay(n('tuft'), { ...base, parent: n('lion'), res: 1.4 }, (c) => {
      const g = (x: number, y: number, z: number): V3 => [x, y - fall(x) - (round ? x * 0.12 : 0), z];
      c.tube([g(-30, 4, 13), g(-18, 2.6, 18.4), g(0, 2.4, 19.4), g(16, 2.6, 17), g(26, 3, 15)], [2, 2, 2, 2, 1.8], skin);
      for (const [a, l] of [[28, 11], [4, 14], [-20, 10]]) { const e = polar(a, l); c.tube([g(25, 3, 15), g(25 + e[0] * 0.5, 3 + e[1] * 0.7, 15), g(25 + e[0], 3 + e[1], 14.6)], [2, 2.6, 0.2], skin); }
    });
    // --- the human half: breast, arms that end in paws
    k.pivot(n('bust'), { parent: name });
    k.clay(n('chest'), { ...base, parent: n('bust'), res: 1.4 }, (c) => {
      c.soft(2, () => {
        c.plate([[at(-4), 9.4, 7, 0, -2], [at(8), 10.4, 8.4], [at(16), 11.4, 8.6, 0, 0.4], [at(22.6), 11.4, 7.2, 0, -0.2], [at(26.4), 8, 5.8, 0, -0.6], [at(29), 4.2, 4.4, 0, -0.6]], skin, { n: 10, turn: 18 });
        c.mirror(() => c.at([4.8, at(13.4), 6.2], [14, 12, 0], () => c.plate([[-4.6, 2.8, 2.6], [-1.2, 4.6, 4.2], [5, 2.4, 1.4]], skin, { n: 8 })));
      });
      if (star !== undefined) c.at([0, at(13.6), 8], [-8, 0, 0], () => c.tint(() => c.prism(Array.from({ length: 16 }, (_, i): P2 => polar(i * 22.5 + 90, i % 2 ? 1.5 : i % 4 ? 3 : 4.6)), 'z', -2, 6, star)));
      c.plate([[at(24), 4, 4, 0, -0.8], [at(35), 3.3, 3.5, 0, -0.2]], skin, { n: 8 });
    });
    const paw = (c: Clay, x: number, y: number, z: number, turn: number) => c.at([x, y, z], [0, turn, 0], () => {
      c.plate([[-2.7, 3.4, 4.4, 0, 1], [0, 3.8, 5, 0, 1], [2, 2.6, 3.6, 0, 0.4]], skin, { n: 8, turn: 22.5 });
      c.tint(() => { for (const q of [-1.3, 1.3]) c.box(q, -0.6, 6, 0.7, 4.4, 4.6, 0, line); });
    });
    for (const s of [1, -1] as const) {
      const id = s > 0 ? 'L' : 'R', bent = s > 0;
      k.pivot(n(`arm${id}`), { parent: n('bust'), at: [10.6 * s, at(21), 0] });
      k.clay(n(`arm${id}.s`), { ...base, parent: n(`arm${id}`), res: 1.4 }, (c) => c.at([-10.6 * s, -at(21), 0], 0, () => {
        if (bent) c.soft(1.5, () => c.tube([[10.4, at(21.4), -0.4], [16, at(12), 2.6], [15.6, at(7), 5.6]], [4, 4.2, 3.6], skin));
        else { c.soft(1.5, () => c.tube([[-10, at(21), -0.4], [-10.4, at(9), 3.4], [-8, 15, 5], [-7, 4.4, 6.6]], [4, 4.3, 3.7, 3], skin)); paw(c, -7, 2.7, 8, -8); }
      }));
    }
    // The hand before the breast, and the sword laid back against the shoulder.
    k.pivot(n('fore'), { parent: n('armL'), at: [5, -14, 5.6] });
    k.clay(n('fore.s'), { ...base, group: `${base.group}.fore`, parent: n('fore'), res: 1.5 }, (c) => c.tube([[0, 0, 0], [-6, 1.8, 5], [-13.6, 5, 8.4]], [3.5, 3.3, 2.6], skin));
    k.pivot(n('hand'), { parent: n('fore'), at: [-15.6, 6, 9.2], rot: [0, 0, -31] });
    k.clay(n('hand.s'), { ...base, group: `${base.group}.fore`, parent: n('hand'), res: 2 }, (c) => {
      c.plate([[-3.4, 2.8, 2.6], [0, 3.2, 3], [3.2, 2.4, 2.4]], skin, { n: 8, turn: 22.5 });
      c.tint(() => { for (const y of [-1.7, 0, 1.7]) c.limb([-2.4, y, 4], [1.6, y + 0.4, 4], 0.32, 0.32, line); });
    });
    if (armed) sword(k, n('sword'), { parent: n('hand'), group: n('sword'), kind: 'plain', size: 0.74 });
  }
  // --- the head
  k.pivot(n('skull'), { parent: n('bust'), at: [0, at(31.4), 0.6] });
  const S: Skin = { skin, line, white: night ? 0xf6efe2 : 0xfffaf0, lips: 0xc23b34, brow: night ? dim : line }, F: Base = { ...base, res: 2.4, soft: 0.5 };
  for (const [id, v] of [['face', 0], ['gazeR', -1], ['gazeL', 1], ['shut', 2]] as const) k.clay(n(id), { ...F, parent: n('skull') }, (c) => face(c, S, v));
  k.clay(n('cloth'), { ...F, parent: n('skull'), group: `${base.group}.cloth`, res: 2, turn: 0.15 }, (c) => nemes(c, cloth));
}
/** Breathes; its eyes go to one side now and then, its tail stirs. `look` −1 its right, 0 ahead, 1 its left; it blinks by itself. */
export function moveSphinx(r: Rig, name: string, t: number, o: { look?: -1 | 0 | 1; turn?: number; phase?: number; arm?: number } = {}): void {
  const { look = 0, turn = 0, phase = 0, arm = 0 } = o, n = (q: string) => `${name}.${q}`, u = t + phase, b = wave(u, 2), shut = [0.27, 0.71].some((a) => Math.abs((((u % 1) + 1) % 1) - a) < 0.012);
  r.move(n('bust'), 0, 0.35 * b, 0); r.turn(n('bust'), 0.8 * b, 0, 0); r.turn(n('skull'), -0.8 * wave(u, 2, -0.12), turn, 0);
  r.turn(n('tail'), 0, 5 * wave(u, 2, 0.3), 3 * wave(u, 2, 0.1));
  if (arm) r.turn(n('hand'), 0, 0, arm);
  for (const [id, on] of [['face', !look], ['gazeR', look < 0], ['gazeL', look > 0]] as const) r.show(n(id), on && !shut);
  r.show(n('shut'), shut);
}

// ================================================================= Anubis
export interface AnubisOpts extends NodeOpts { /** Radius of the wheel. */ r?: number; skin?: number }
/** Origin = the wheel's centre, so that turning him carries him along the rim. Drawn for a wheel of radius 72. */
export function anubis(k: Kit, name: string, o: AnubisOpts = {}): void {
  const { r = 72, skin = 0xda4030, scale = 1, ...node } = o, n = (q: string) => `${name}.${q}`, base: Base = { group: node.group ?? name, res: 1.4, soft: 0.8 }, line = mix(skin, 0x3a1024, 0.72), z = 1;
  k.pivot(name, { ...node, scale: scale * (r / 72) });
  // Legs: one stretched along the rim, the other bent below it; both feet pointed.
  const leg = (id: string, rows: readonly (readonly number[])[], group: string) => k.clay(n(id), { ...base, group, parent: name }, (c) => put(c, new Strand(rows), skin, 0, undefined, { cap: [0, 6] }));
  leg('legR', [[36, -82, 8, 9, 7.6, z - 5], [20, -87, 8, 8.4, 7, z - 5], [4, -87.6, 6, 6.4, 5.6, z - 5], [-10, -82.4, 4.4, 5.6, 4.6, z - 5], [-22, -77, 3, 3.4, 3.4, z - 5], [-31, -77.6, 2.2, 2.6, 2.8, z - 5], [-38, -79, 1.2, 1.2, 1.8, z - 5]], `${base.group}.far`);
  leg('legL', [[38, -80, 9, 9, 7.6, z + 5], [22, -81, 8, 7.4, 7, z + 5], [6, -78.8, 5.6, 6, 5.6, z + 5], [-8, -78.6, 4, 5.4, 4.8, z + 5], [-24, -76, 2.6, 3.2, 3.4, z + 5], [-31, -73, 3.6, 3, 3.2, z + 5], [-39, -75, 2, 2.2, 3, z + 5], [-49, -78, 0.9, 0.9, 1.6, z + 5]], base.group ?? name);
  k.clay(n('trunk'), { ...base, parent: name }, (c) => c.soft(2, () => {
    put(c, new Strand([[29, -84, 8, 11, 10, z], [38, -78, 9, 13, 11.4, z], [50, -67, 8.4, 11.4, 9.6, z], [60, -57, 8.6, 10.4, 10, z], [70, -45, 10, 11, 12.4, z], [78, -32, 10.4, 10.4, 13, z], [83, -21, 6.6, 7.4, 8.6, z]]), skin);
    put(c, new Strand([[79, -28, 6, 7, 8, z], [84, -16, 5, 5.4, 5, z], [86, -4, 4.6, 5, 4.4, z]]), skin);
  }));
  for (const [id, s] of [['armR', -1], ['armL', 1]] as const) k.clay(n(id), { ...base, group: `${base.group}.${id}`, parent: name, res: 1.8 }, (c) => {
    const q = z + s * 14;
    put(c, new Strand([[81.6, -25, 5, 5, 4.4, q - s * 2], [76, -37, 4.6, 4.6, 4.2, q], [66, -52, 3.6, 3.8, 3.6, q], [55, -61.6, 3.6, 3.6, 3.4, q], [46, -67.4, 2.6, 2.7, 2.6, q - s]]), skin, 0, undefined, { cap: [4, 2.4] });
    put(c, new Strand([[47, -67, 2.7, 2.7, 2.2, q - s], [41, -69.4, 3.4, 3.4, 2.2, q - s * 1.6], [34, -71, 2, 2, 1.5, q - s * 2.4]], 1), skin, 0, undefined, { cap: [2, 2.4] });
    c.tint(() => { for (const y of [-1.1, 0.7]) c.at([36, -70.6, q], [0, 0, 14], () => c.box(0, y, 0, 6, 0.5, 9, 0, line)); });
  });
  // --- the jackal's head: a long wedge, ears like horns
  k.pivot(n('nape'), { parent: name, at: [86, -4, z] }); k.pivot(n('poll'), { parent: n('nape'), rot: [0, -30, -45] });
  snout(k, name, {
    skull: [[-5, 0, 4.4, 5, 4], [0, 1, 5.6, 6, 5.2], [6, 1, 5.4, 5.6, 5], [10, 0.2, 4.2, 4.4, 4], [17, -1, 3, 3, 2.8], [25, -2, 2.2, 2, 2], [27, -2.2, 1.4, 1.2, 1.3]],
    jaw: [[4, -4, 1.4, 2.6, 3.4], [12, -4.2, 1.1, 2, 2.6], [20, -4, 0.8, 1.4, 1.8], [24, -3.8, 0.6, 0.8, 1.1]], hinge: [4, -4], eye: [[5, 3.6], [10.4, 2.8], [11.4, 1.2], [6.4, 1.4]], nose: 25,
    ear: [[-3, -2], [3, -1], [3.4, 6], [0.4, 21], [-2.6, 7]], earAt: [-0.6, 4, 3.6], earRot: [36, 0, 45],
  }, { coat: skin, dark: line, ear: mix(skin, line, 0.18), eye: 0xf6e8cc }, 0, 0, { ...base, res: 2 });
  k.clay(n('pupil'), { ...base, parent: n('poll'), res: 2.4 }, (c) => { for (const s of [1, -1]) c.box(8.8, 2.2, s * 4.6, 1.5, 1.7, 1.4, 0.2, DARK); });
}
/** Breathes under his load, pricks an ear; `heave` 0–1 = he braces himself and pushes. */
export function moveAnubis(r: Rig, name: string, t: number, o: { heave?: number; phase?: number } = {}): void {
  const { heave = 0, phase = 0 } = o, n = (q: string) => `${name}.${q}`, u = t + phase, tick = keys(u, [[0, 0], [0.44, 0], [0.47, 1], [0.53, 1], [0.56, 0], [0.6, 0.7], [0.64, 0]])[0];
  r.turn(n('nape'), 0, 0, 1.6 * wave(u, 2) - 7 * heave); r.turn(n('poll'), 0, 0, 1.5 * wave(u, 2, -0.15) + 12 * heave);
  r.turn(n('earr'), 0, 0, -14 * tick - 10 * heave); r.turn(n('earl'), 0, 0, -6 * tick - 10 * heave);
}

// ================================================================= the four winged ones
export type Who = 'man' | 'eagle' | 'lion' | 'bull';
const SUN: WingColors = { edge: 0xf8e476, covert: 0xf0d458, long: [0xe4bf44, 0xeccb50], line: 0x7a5420 };
const YELLOW = 0xf2dc62, SHADE = 0xb98a2c;

export interface TomeOpts extends NodeOpts { /** Page: across the spine × along it. */ size?: P2; /** Angle between the two halves. */ open?: number; cover?: number }
/**
 * An open white book, its spine along x at the origin: one half lies toward us (+z), the other leans up behind.
 * `.leaf` is a page that turns (see `turnPage`).
 */
export function tome(k: Kit, name: string, o: TomeOpts = {}): void {
  const { size: [w, l] = [17, 24], open = 118, cover = 0xd9cfc6, ...node } = o, n = (q: string) => `${name}.${q}`, ink = 0x9a8f92, page = 0xfaf5ea, base = { group: node.group ?? name, res: 1.6, turn: 0.2 };
  k.pivot(name, node);
  const half = (c: Clay, m: number) => {
    c.box(0, m * 0.8, w / 2, l, 1.6, w, 0.2, cover); c.box(0, m * 2.4, w / 2 - 0.5, l - 1.4, 2, w - 1.2, 0.2, page);
    c.tint(() => { for (let i = 0; i < 3; i++) for (const s of [1, -1]) c.box(s * l * 0.23 - (i === 2 && m < 0 ? l * 0.06 : 0), m * 3.4, w * (0.26 + i * 0.24), l * (i === 2 ? 0.2 : 0.33), 1.4, 1.3, 0, ink); });
  };
  k.clay(n('low'), { ...base, parent: name }, (c) => half(c, 1));
  k.clay(n('high'), { ...base, group: `${base.group}.high`, parent: name, rot: [-open, 0, 0] }, (c) => half(c, -1));
  k.clay(n('leaf'), { ...base, group: `${base.group}.leaf`, parent: name, at: [0, 3.5, 0], res: 1 }, (c) =>
    // A sheet, for a box this thin falls between the cells. It bellies as it goes over; grey enough to tell from the pages under it.
    c.sheet(facet((u, v) => [(u - 0.5) * (l - 1.8), 2.2 * Math.sin(Math.PI * v), 0.4 + v * (w - 1.4)], 2, 5), 0.6, (u, v) => (Math.abs(u - 0.5) < 0.38 && v > 0.16 && v < 0.9 && (v * 4.4) % 1 < 0.3 ? ink : 0xe4dacb)));
}
/** `u` 0 → 1: the page lifts from the near half and falls against the far one. */
export function turnPage(r: Rig, name: string, u: number, open = 118): void {
  const on = u > 0.01 && u < 0.99, e = u * u * (3 - 2 * u);
  r.show(`${name}.leaf`, on); if (on) r.turn(`${name}.leaf`, -(open - 14) * e, 0, 5 * Math.sin(Math.PI * u));
}

// ---- the bull
const BULL: Frame = {
  fore: [14, 17, 9], hind: [17, 18, 12],
  trunk: [[-0.3, -1, 7, 10, 7], [0, 0.6, 13.4, 13, 10.6], [0.3, 0, 12, 14, 11.6], [0.6, 0, 12.6, 16, 12], [0.9, 1, 15, 17, 11.6], [1.15, 1, 14, 16, 10], [1.35, 0, 9, 11, 7]],
  foreleg: [[0, -0.9, -1, 9, 9, 6], [0, -0.1, 0, 10, 10, 7.4], [0, 0.6, 0, 7.6, 8, 6.4], [1, 0, 0, 5, 5.4, 5], [1, 0.4, 0, 4, 4.2, 4], [1, 0.85, 0, 3.4, 3.6, 3.4], [2, 0, 0, 3.8, 3.8, 3.8], [2, 0.5, 0, 3, 3.2, 3.2]],
  hindleg: [[0, -0.5, 0, 11, 11, 7.5], [0, 0, 0, 13.5, 13.5, 8.8], [0, 0.6, 0, 11, 12, 8.4], [1, 0, 0, 6.8, 8.8, 7], [1, 0.4, 0, 5, 6, 5.4], [1, 0.85, 0, 3.4, 4, 3.8], [2, 0, 0, 3.4, 4.4, 4], [2, 0.5, 0, 3, 3.2, 3.4]],
  neck: 25, root: [4, 8], collar: [[-0.25, 1, 14, 18, 10], [0, 1, 13.4, 18, 10], [0.4, 1.4, 11.4, 15, 8.6], [0.8, 0.6, 9, 11, 7.6], [1, 0, 7.6, 8.6, 7]],
  z: [9, 8.4, 8, 9], paw: [6.4, 3.6, 3.8],
};
const COUCH: Pose = { hip: [-22, 16], shoulder: [18, 21], arch: 0, feet: [[42, 4, 0, 0], [38, 4, -2, 0], [6, 4, -4, 0], [9, 4, -4, 0]], neck: [58, 40], head: -22, jaw: 0, tail: [] };
export interface HeadOpts extends NodeOpts { coat?: number; dark?: number; horn?: number; res?: number }
const BULL_HEAD: Muzzle = {
  skull: [[-5, 1, 7, 8, 7], [0, 1.6, 8.6, 9.6, 9], [6, 1.6, 8, 9.4, 9.2], [11, 0.4, 6.8, 8, 7.4], [17, -1.4, 5.6, 6.2, 5.6], [21.6, -2.4, 5.2, 5.4, 6], [25.6, -3, 5, 5.2, 6.6], [27.8, -3.2, 3.8, 4.2, 5.2]],
  jaw: [[4, -7.6, 2, 3.8, 5.4], [12, -7.8, 1.8, 3, 4.6], [19.6, -8, 1.4, 2.8, 4.6], [24.8, -8.2, 1.1, 2.4, 4.2]], hinge: [5, -7.4], cap: 1.4,
  eye: [[6.4, 4.8], [12, 4.2], [12.8, 1.8], [8, 1.4]], nose: 40, ear: [[-2.4, 0], [2.4, 0], [4, 6], [2.4, 12], [-0.6, 15], [-3.6, 9], [-3.8, 4]], earAt: [-1.4, 4.4, 7.4], earRot: [0, 68, 100],
};
/** Bull's head: drawn along +x from `up` (a pivot at the base of its skull). */
function bullHead(k: Kit, name: string, o: { coat: number; dark: number; horn: number; res: number; group: string; big?: boolean; /** Their size. */ horns?: number }): void {
  const { coat, dark, horn, res, group, big, horns: h = 1 } = o, n = (q: string) => `${name}.${q}`, base: Base = { group, res, soft: 0.7 };
  const nose = mix(coat, dark, 0.42);
  snout(k, name, BULL_HEAD, { coat: (x, y) => (x > 22.6 + (y + 3) * 0.12 ? nose : coat), dark, ear: coat, eye: big ? 0x6a3420 : DARK }, 0, 0, base);
  k.clay(n('crown'), { ...base, parent: n('poll') }, (c) => {
    for (const s of [1, -1]) {
      // Horns go out, then up and in.
      c.at([-2, 7, 5 * s], 0, () => c.tube([[0, 0, 0], [-1, 2.6, 6 * s], [0.4, 8, 10 * s], [3, 14.6, 8.4 * s]], [3, 2.7, 1.9, 0.3], horn), h);
      c.limb([26.4, -0.4, 3 * s], [28.4, -1.6, 4.2 * s], 1.2, 1, dark);
      if (big) { c.tint(() => c.prism([[9, 4.6], [11.4, 4.4], [11.4, 1.6], [9, 1.6]], 'z', s > 0 ? 2 : -14, s > 0 ? 14 : -2, DARK)); c.tint(() => c.prism([[7.4, 3.9], [8.6, 3.9], [8.6, 2.9], [7.4, 2.9]], 'z', s > 0 ? 2 : -14, s > 0 ? 14 : -2, 0xf7ecd8)); c.limb([4.6, 6, 7.8 * s], [13, 5.2, 6.8 * s], 1.4, 0.8, mix(coat, dark, 0.4)); c.tint(() => c.prism([[-1.6, 1], [1.6, 1], [2.2, 6], [-0.4, 12], [-2, 6]], 'z', -30, 30, dark)); }
    }
    c.limb([27.2, -6.4, -4], [27.2, -6.4, 4], 0.6, 0.6, dark);
    // The shock of hair between the horns.
    for (const [z, l, y] of big ? [[-7, 8, 6.2], [-4.6, 13, 7.4], [-1.8, 11, 8.4], [1.4, 15, 8.4], [4.4, 11.4, 7.6], [7, 9, 6.2]] : [[-3.6, 8, 7.6], [0, 10, 8.4], [3.6, 8, 7.6]]) lock(c, [-3, y + 1, z * 0.9], [l - 1, y - 1.4, z * 1.1], 2.5, big ? dark : mix(coat, dark, 0.5), [0, 1.6], 1);
  });
}

// ---- the eagle
/** Along +x from the pivot `.poll`: a flat brow over the eye, a hooked bill. */
function eagleHead(k: Kit, name: string, o: { coat: number; dark: number; bill: number; res: number; group: string; big?: boolean }): void {
  const { coat, dark, bill, res, group, big } = o, n = (q: string) => `${name}.${q}`, base: Base = { group, res, soft: 0.6 };
  k.clay(n('head'), { ...base, parent: n('poll') }, (c) => {
    c.soft(1, () => put(c, new Strand([[-8, -2.4, 6, 7, 5.6], [-3, 0.6, 6.4, 7.4, 6.2], [3, 1.6, 5.8, 6.8, 6], [8, 1.2, 4.6, 5, 4.6], [10.4, 0.8, 3.6, 4, 3.6]]), coat, 0, undefined, { cap: [0, 2] }));
    c.tint(() => { for (const s of [1, -1]) { const side = (p: readonly P2[], col: number) => c.prism(p, 'z', s > 0 ? 2 : -12, s > 0 ? 12 : -2, col); side([[2.4, 2.8], [8.6, 3.2], [8, 0.6], [4.6, 0.2]], big ? 0xf8edc8 : DARK); if (big) side([[5.6, 3], [7.8, 3.1], [7.6, 0.9], [5.6, 0.8]], DARK); } });
    // The brow juts over the eye: that is what makes it an eagle.
    for (const s of [1, -1]) c.limb([-1, 5.2, 5 * s], [10.8, 3.2, 3.7 * s], 1.7, 1.1, mix(coat, dark, big ? 0.42 : 0.15));
  });
  k.clay(n('bill'), { ...base, parent: n('poll') }, (c) => c.at([0, 0, 0], [0, 90, 0], () => {
    const wide = (x: number, z: number) => Math.abs(x) - Math.max(0.5, 3.5 - Math.max(0, z - 7) * 0.22);
    c.profile([[7, 4], [11, 5.2], [15.6, 4.4], [19.4, 1.4], [21, -3], [20.4, -7], [18.6, -4.2], [16.4, -2.2], [12, -1.8], [5.4, -2.4]], wide, bill, 0.4);
    c.at([5, -3, 0], [big ? 9 : 0, 0, 0], () => c.profile([[0, 0.1], [7, 0.6], [10.8, 0.2], [11.6, -1], [8, -2.2], [0.6, -2.4]], (x, z) => wide(x, z + 5) + 0.8, mix(bill, dark, 0.35), 0.3)); if (big) c.limb([5, -3, 0], [13.4, -3.4, 0], 0.9, 0.7, 0x8c2f34);
    c.tint(() => { for (const s of [1, -1]) c.box(3 * s, 2.2, 11.4, 2, 1, 2, 0.2, dark); });
  }));
}

export interface GuardianOpts extends NodeOpts { who: Who; /** Leave the book out. */ book?: boolean; /** Yellow of the coat. */ coat?: number }
const ANGEL: Look = {
  sex: 'woman', skin: 0xf3dc86, hair: { style: 'curls', color: SHADE }, face: { mood: 'calm', lips: 0xb8603a },
  top: { color: YELLOW, sleeves: 'wide', drop: 0.3, neck: 'round', cuff: 0xf3dc86 }, legs: { shoe: 'bare' }, hands: { L: 'flat', R: 'flat' },
};
/** He sits with the book on his knees, one hand to each side of it. */
const reader = (lift = 0): Seat => {
  let p: Seat = { ...POSES.sit, body: [6, 0, 0], head: [5 - lift, -26, 0], legL: [-66, 0, 9], shinL: [40, 0, -5], legR: [-72, 0, -8], shinR: [58, 0, 6], footL: [26, 0, 0], footR: [18, 0, 0] };
  p = reach(p, { sex: 'woman' }, 'handR', [-12, 62, 25], { bend: [-1, -0.4, -0.2] });
  return reach(p, { sex: 'woman' }, 'handL', [13, 62, 30], { bend: [1, -0.4, -0.2] });
};
/** One of the four, whole, all in yellow, reading. Each looks along +x except the man, who faces +z. */
export function guardian(k: Kit, name: string, o: GuardianOpts): void {
  const { who, book = true, coat = YELLOW, ...node } = o, n = (q: string) => `${name}.${q}`, group = node.group ?? name, base: Base = { group, res: 1.3, soft: 0.8 };
  const leaf = (at: V3, rot: V3, size: P2, open: number, up = name) => { if (book) tome(k, n('book'), { parent: up, at, rot, size, open, group: n('book') }); };
  if (who === 'man') {
    k.pivot(name, node);
    person(k, n('f'), reader(), { ...ANGEL, parent: name, at: [0, 0, 0], group });
    // The robe: over the thighs, off the knees, slanting to the ankles; a few folds drawn on it.
    k.clay(n('robe'), { ...base, parent: name, res: 1.2 }, (c) => c.at([0, 0, 0], [0, -90, 0], () => {
      const fold = mix(coat, SHADE, 0.75), creases = [-9.6, -4.4, 1.6, 7.6, 11.6];
      put(c, new Strand([[-7, 63, 7, 9, 10], [2, 62, 9, 11, 13], [14, 58, 8.4, 10, 13.6], [25, 53.6, 8, 9, 13.4], [31, 44, 7, 8.6, 13.6], [35.6, 32, 7, 9, 14.6], [39, 21, 6.4, 9, 15.8]]), (_x, y, z) => (y < 50 - Math.abs(z) * 0.3 && creases.some((q, i) => Math.abs(z - q * (1 + (50 - y) * 0.005)) < 0.75 + (i % 2) * 0.35) ? fold : coat), 0, undefined, { cap: [4, 1.6] });
    }));
    wings(k, n('w'), { parent: n('f.body'), at: [0, 26, -7], rot: [0, -44, 0], span: 190, fold: 0.16, sweep: 4, colors: SUN, group: n('w') });
    leaf([1, 62, 33], [26, -100, 0], [20, 26], 108);
    return;
  }
  if (who === 'lion') {
    lion(k, name, { ...node, pose: 'lie', coat, mane: [0x7c4e1c, 0xdca438] });
    wings(k, n('w'), { parent: n('body'), at: [14, 12, 0], rot: [0, 90, 0], span: 166, fold: 0.16, sweep: 58, colors: SUN, group: n('w') });
    leaf([67, 2.4, 0], [6, -142, 0], [20, 30], 122);
    return;
  }
  if (who === 'bull') {
    const dark = 0x7d5526;
    body(k, name, BULL, COUCH, { paint: coat, dark: coat, res: 1.1, leg: (c, l, q) => { if (q === 2) { const F = l.J[3]; c.limb([F[0] + 4.4, F[1] - 0.6, l.z[1]], [F[0] + 8, F[1] - 1, l.z[1]], 3.9, 3.4, dark); } } }, node);
    bullHead(k, name, { coat, dark, horn: 0xfff4c4, res: 1.8, group, horns: 1.35 });
    k.clay(n('tail'), { ...base, parent: n('tailroot') }, (c) => { c.tube([[2, 0, 0], [-6, -6, 3], [-3, -15, 9], [8, -18, 14], [18, -17.6, 16]], [2.6, 2, 1.7, 1.6, 1.8], coat); lock(c, [17, -17.4, 16], [30, -18, 15], 3, SHADE, [0, 1.6]); });
    wings(k, n('w'), { parent: n('body'), at: [15, 14, 0], rot: [0, 90, 0], span: 178, fold: 0.14, sweep: 58, colors: SUN, group: n('w') });
    leaf([66, 2.4, 2], [6, -46, 0], [19, 28], 110);
    return;
  }
  // The eagle, on its book: upright, breast forward, legs in feather trousers.
  k.pivot(name, node); k.pivot(n('body'), { parent: name, at: [0, 18, 0] });
  const down = (y: number) => y - 18;
  k.clay(n('trunk'), { ...base, parent: n('body') }, (c) => c.soft(2, () => {
    put(c, new Strand([[5, 50, 5.4, 5.6, 5.2], [2, 43, 6.4, 6.4, 6], [2, 35, 9.6, 8.4, 8.6], [0, 26, 12.4, 10, 11], [-3, 17, 11.4, 9.6, 10.4], [-9, 9, 7, 7, 7], [-14, 5, 4, 4, 5]].map(([x, y, a, b, w]) => [x, down(y), a, b, w])), coat);
    for (const s of [1, -1]) c.limb([-1, down(15), 5.4 * s], [4, down(6.6), 6.6 * s], 6.4, 3.2, coat);
  }));
  k.clay(n('feet'), { ...base, parent: name, res: 1.8 }, (c) => { for (const s of [1, -1]) {
    c.limb([4, 8, 6.6 * s], [4.6, 2.4, 6.8 * s], 1.7, 1.7, SHADE);
    for (const a of [-32, 0, 32, 180]) { const e = polar(a, a === 180 ? 4 : 7.6); c.tube([[4.6, 2.4, 6.8 * s], [4.6 + e[0] * 0.6, 2.4, 6.8 * s + e[1] * 0.6], [4.6 + e[0], 0.8, 6.8 * s + e[1]], [4.6 + e[0] * 1.3, -0.4, 6.8 * s + e[1] * 1.3]], [1.6, 1.4, 1.1, 0.2], SHADE); }
  } });
  k.pivot(n('tail'), { parent: n('body'), at: [-12, down(7), 0], rot: [0, 0, 14] });
  k.clay(n('tail.s'), { ...base, group: n('tail'), parent: n('tail'), res: 0.4, turn: 0.05 }, (c) => c.at([0, 0, 0], [58, 0, 0], () => { for (const [i, a] of [205, 193, 180, 167, 155].entries()) feather(c, 1, { p: [2, 0], a, l: 36 - Math.abs(i - 2) * 2.4, w: 4.4, z: -Math.abs(i - 2) * 0.9, tone: SUN.long[i % 2], line: SUN.line }); }));
  k.pivot(n('nape'), { parent: n('body'), at: [4, down(49), 0] }); k.pivot(n('poll'), { parent: n('nape'), at: [2.4, 9.4, 0], rot: [0, 0, -6], scale: 0.88 });
  k.clay(n('neck'), { ...base, parent: n('nape') }, (c) => c.tube([[0, -4, 0], [-1, 3, 0], [1.6, 9, 0]], [5.8, 4.8, 5], coat));
  eagleHead(k, name, { coat, dark: 0x8c5f22, bill: 0xe3b23a, res: 2, group });
  wings(k, n('w'), { parent: n('body'), at: [-4, down(37), 0], rot: [0, 122, 0], span: 176, fold: 0, sweep: 4, colors: SUN, group: n('w') });
  leaf([11, -4.4, 11], [24, 172, 0], [22, 28], 104);
}
/** They read: a page turns at `page` (0–1 of the loop), the head follows the line, wings stir. */
export function moveGuardian(r: Rig, name: string, who: Who, t: number, o: { page?: number; phase?: number; amp?: number; /** Lion and bull: how far they turn the head to us. The sign depends on which flank we see. */ aside?: number } = {}): void {
  const { page = 0.5, phase = 0, amp = 3, aside = -30 } = o, n = (q: string) => `${name}.${q}`, u = t + phase, d = (((t - page) % 1) + 1) % 1, open = { man: 108, eagle: 104, lion: 122, bull: 110 }[who];
  turnPage(r, n('book'), Math.min(1, d / 0.14), open);
  // The head lifts as the page goes over, then sinks to the first line of the new one.
  const [nod] = keys(d, [[0, 0], [0.06, 1], [0.12, 0.7], [0.2, -0.5], [0.4, 0], [1, 0]]);
  if (who === 'man') { r.turn(n('f.skull'), -6 * nod + 1.2 * wave(u, 2), 0, 0); r.turn(n('f.body'), 0.7 * wave(u, 2), 0, 0); }
  else if (who === 'eagle') { r.turn(n('nape'), 0, 0, 5 * nod + wave(u, 2)); r.turn(n('poll'), 0, 8 * nod, 8 * nod); r.turn(n('tail'), 0, 0, 2 * wave(u, 2, 0.2)); }
  else if (who === 'lion') { r.turn(n('nape'), 0, 0, -9 + 3 * nod + 0.7 * wave(u, 2)); r.turn(n('poll'), 0, aside, -9 + 5 * nod); }
  else { moveBody(r, name, BULL, COUCH, { y: 0.5 * wave(u, 2), neck: -6 + 3 * nod + 0.7 * wave(u, 2, -0.1), head: -12 + 7 * nod, yaw: aside }); r.turn(n('earr'), 0, 0, 14 * nod); r.turn(n('earl'), 0, 0, -9 * nod); }
  // Lifted from the shoulder, the hands trailing behind the arms.
  const up = { man: 38, eagle: 30, lion: 24, bull: 24 }[who];
  for (const [id, s] of [['L', 1], ['R', -1]] as const) { r.turn(n(`w.arm${id}`), 0, -s * amp * 0.5 * wave(u, 2, 0.2), s * (up + amp * wave(u, 2))); r.turn(n(`w.hand${id}`), 0, 0, s * amp * 0.9 * wave(u, 2, -0.17)); }
}

// ---- the four heads in natural colours
export interface HeadsOpts extends NodeOpts { who: Who }
export function head(k: Kit, name: string, o: HeadsOpts): void {
  const { who, ...node } = o, n = (q: string) => `${name}.${q}`, group = node.group ?? name;
  k.pivot(name, node);
  if (who === 'bull') {
    const coat = 0xd08f4a, dark = 0x4f3024;
    k.pivot(n('poll'), { parent: name, rot: [0, -90, 0] });
    bullHead(k, name, { coat, dark, horn: 0xf0dc9a, res: 2, group, big: true });
    k.clay(n('neck'), { group, res: 1.2, soft: 0.8, parent: n('poll') }, (c) => { put(c, new Strand([[-1, 0, 9, 11, 9], [-12, -3, 12, 15, 11], [-22, -8, 13, 17, 12]]), coat); });
    // Shaggy cheeks and chin: a few heavy points of hair that break the outline. [root x, y, z; tip x, y, z; thickness]
    const TUFT = [[-3, 3, 8.6, -9, -4, 12.4, 3], [0, -3, 8.8, -5, -11, 11.6, 3.2], [5, -6, 8, 2, -14.4, 9.6, 3.2], [10, -8.4, 6.4, 8.4, -16, 7.4, 3], [15.4, -9.4, 4.6, 15.4, -16, 5.2, 2.6], [20.6, -9.8, 3, 22.6, -15.6, 3, 2.4]];
    for (const p of [0, 1]) k.clay(n(`fur${p}`), { group: `${group}.fur`, res: 1.6, soft: 0.6, parent: n('poll') }, (c) => { for (const s of [1, -1]) TUFT.forEach(([x, y, z, X, Y, Z, w], i) => { if (i % 2 === p) lock(c, [x, y, z * s], [X, Y, Z * s], w, p ? mix(coat, dark, 0.3) : mix(coat, dark, 0.08), [-0.8, 0], 1); }); });
    return;
  }
  if (who === 'eagle') {
    const coat = 0xe2bd62, dark = 0x7a4e26, tones = [coat, mix(coat, 0xfff0c0, 0.25), mix(coat, dark, 0.2), coat];
    k.pivot(n('poll'), { parent: name });
    eagleHead(k, name, { coat, dark, bill: 0xe2893e, res: 2.2, group, big: true });
    // Hackles: pointed feathers in rows, swept back and standing off the nape; the rows are of three parts, so that ink runs between them.
    k.clay(n('neck'), { group, res: 1.4, soft: 0.6, parent: n('poll') }, (c) => put(c, new Strand([[-1, 0, 6.6, 8, 6.4], [-9, -2.4, 9, 11, 8], [-18, -6, 10, 13, 9], [-26, -11, 9, 13, 9]]), mix(coat, dark, 0.5)));
    for (const p of [0, 1, 2]) k.clay(n(`fur${p}`), { group: `${group}.fur${p}`, res: 1.7, soft: 0.4, parent: n('poll') }, (c) => {
      for (let j = 0; j < 5; j++) for (let i = 0; i < 10; i++) if ((i + j) % 3 === p) {
        const a = (i + (j % 2) / 2) * 36, up = Math.cos(a * RAD), q = 1.6 - j * 5, R = 6.4 + j * 1.15, y = 0.4 - j * 1.7, l = 11 + ((i * 5 + j) % 3) * 2, at = (b: number, m: number): V3 => [q - b, y + up * R * (up < 0 ? 1.16 : 1) * m - b * 0.3, Math.sin(a * RAD) * R * 0.92 * m];
        c.tube([at(-1, 0.74), at(l * 0.45, 1.08), at(l, 1.34)], [1.9, 2.3, 0.15], tones[(i + j * 2) % 4], 1);
      }
    });
    return;
  }
  if (who === 'man') {
    const skin = 0xf0c07c, hair = 0xe9c04c, light = 0xf4d670, deep = 0xd79c3c, S: Skin = { skin, line: 0x5a2f28, white: 0xfff6e4, lips: 0xc4623c, brow: 0x9a6428 };
    k.pivot(n('skull'), { parent: name });
    for (const [id, v] of [['face', 0], ['gazeL', 1], ['shut', 2]] as const) k.clay(n(id), { group, res: 2.6, soft: 0.5, parent: n('skull') }, (c) => { face(c, S, v); c.limb([0, 4, -2], [0, -3, -4], 3.2, 3.4, skin); });
    // A smooth crown swept back off the face, and out of it loose waves, light where the sun is; every one ends in a curl.
    k.clay(n('hair'), { group: `${group}.hair`, res: 2, soft: 0.6, parent: n('skull') }, (c) => {
      carve(c, { side: [[5.8, 12.4], [7.4, 14.6], [5.4, 18.6], [1, 21], [-5, 20.6], [-10, 17.4], [-11.6, 11.6], [-10.6, 5], [-8, 1], [-3, 1], [0, 3], [0.6, 8], [2.6, 13]], front: [[0, 21], [4, 20.2], [7, 17], [7.8, 11], [7.4, 4], [6, 1], [0, 1]], plan: [[0, 7.8], [4, 6.6], [6.8, 3], [7.8, -1], [7.4, -7], [4, -10.6], [0, -11.8]] }, hair);
      c.cut(() => carve(c, { side: [[20, 14], [1.4, 13], [0.2, 6], [0.4, -9], [20, -9]], front: [[0, 14], [4.6, 13], [5.7, 9], [5, 3], [4, -9], [0, -9]], plan: [[0, 20], [6, 20], [6, -1], [0, -1]] }, hair));
      for (const s of [1, -1]) c.soft(0.6, () => c.tube([[1 * s, 17.4, 6.6], [4.4 * s, 14.4, 6.4], [6 * s, 11, 4.6], [6.6 * s, 8.4, 2.4], [6.8 * s, 9.4, 1]], [1.2, 1.5, 1.2, 0.9, 0.4], light));
    });
    // [height and depth of the root; its end; how wide it swings; thickness; tone]
    const WAVES = [[13.4, 0.8, 1.6, -5.4, 1.1, 1.8, 0], [16, -1.4, -3.2, -4.6, 1.7, 2.2, 1], [14.6, -6, -2.2, -9.4, 1.8, 2.3, 2], [12.6, -9.4, 0.6, -13.2, 1.5, 2.1, 0]] as const;
    for (const q of [0, 1]) k.clay(n(`wave${q}`), { group: `${group}.wave${q}`, res: 2, soft: 0.5, turn: 0.15, shadow: false, parent: n('skull') }, (c) => { for (const s of [1, -1]) WAVES.forEach(([y0, z0, y1, z1, a, w, tone], i) => {
      if (i % 2 !== q) return;
      const p: V3[] = [], x = i === 3 ? 5.4 : 7.4, short = s > 0 && i < 2 ? 5 : 0;
      for (let m = 0; m <= 5; m++) { const u = m / 5; p.push([s * (x - 1.6 + 2 * Math.sin(u * 2)), y0 + (y1 + short - y0) * u, z0 + (z1 - z0) * u + (m & 1 ? 1 : -1) * a * (0.3 + 0.8 * u) * (m ? 1 : 0)]); }
      // The curl: up and round, forward. The front lock's is small, and on the far side both stay behind the jaw, or they show under the chin like a beard.
      const [, y, z] = p[5]; for (const [dy, dz] of [[-1.6, 1.6], [-1, 3.4], [0.8, 3.6], [1.2, 2.2]]) p.push([s * (x + 0.4), y + dy * (i ? 1 : 0.6), z + dz * (i ? 1 : 0.45)]);
      c.tube(p, [0.5, w * 0.8, w, w, w * 0.95, w * 0.85, w * 0.7, w * 0.6, w * 0.45, 0.3], [hair, light, deep][tone]);
    }); });
    return;
  }
  // The lion looks at us: broad bridge, pale muzzle, and the mane blown up round it like fire.
  const coat = 0xe8954a, red = 0xd8502c, deep = 0x8a2a22, line = 0x4a1e1c;
  const L: Block = {
    side: [[7, 31], [11, 26.6], [11.4, 23], [13.6, 18], [17, 13], [18, 10.6], [17, 7.4], [17, 3.6], [13.6, 1.6], [13.4, -3.4], [8, -5.4], [-6, -2], [-10, 12], [-7, 27], [0, 32]],
    front: [[0, 32], [6.4, 31], [11.4, 27], [13.4, 21], [12.6, 13], [10.4, 6], [8.4, 0], [5, -4.6], [0, -5.4]],
    plan: [[0, 18.4], [4, 17.8], [7.4, 14.6], [10.4, 10.6], [13.2, 4], [13.4, -6], [0, -10]],
  };
  k.pivot(n('skull'), { parent: name });
  for (const [id, shut] of [['face', false], ['shut', true]] as const) k.clay(n(id), { group, res: 1.8, soft: 0.6, parent: n('skull') }, (c) => {
    carve(c, L, coat);
    c.soft(1, () => { for (const s of [1, -1]) { c.ball(4 * s, 7, 14.4, [4.8, 4.4, 4.2], mix(coat, 0xffe6b8, 0.35)); c.limb([3.4 * s, 23.4, 11], [9.4 * s, 24.4, 8.4], 2.1, 1.7, coat); } c.limb([0, 23, 10.4], [0, 14.4, 14.6], 3.6, 3.2, coat); c.ball(0, 0, 13, [4, 3.2, 3], mix(coat, 0xffe6b8, 0.35)); });
    c.prism([[-4, 14.4], [4, 14.4], [3.2, 11.6], [0.8, 9.6], [-0.8, 9.6], [-3.2, 11.6]], 'z', 12, 19.4, line, 0.5);
    c.tint(() => {
      mark(c, [[0, 10], [0.55, 10], [0.55, 5], [0, 5]], line, 6); mark(c, [[0, 4], [3.6, 2.2], [7.4, 3.6], [7.4, 4.8], [3.6, 3.5], [0, 5.4]], line, 6);
      if (shut) mark(c, [[3.6, 19.6], [6.4, 18.2], [9.6, 20], [9.6, 21], [6.4, 19.4], [3.6, 20.8]], line, 2);
      else { mark(c, [[3, 19], [4.6, 21.8], [8.4, 22.4], [10.6, 20.8], [8, 18.2], [5, 18]], line, 2); mark(c, [[4.8, 19.2], [5.4, 21.2], [8, 21.4], [9, 20.2], [7.4, 18.9]], 0xf6e2a4, 2); mark(c, [[6.1, 18.9], [6.1, 21.6], [7.9, 21.6], [7.9, 18.9]], DARK, 2); }
      // The stroke from the eye down the bridge, and the roots of the whiskers.
      mark(c, [[3.2, 19], [4.2, 19], [4.6, 13.4], [3.8, 12]], mix(coat, line, 0.55), 6);
      for (const [x, y] of [[3.6, 8.6], [6, 8.8], [4.8, 6.6], [7, 6.8]]) mark(c, [[x - 0.45, y + 0.45], [x + 0.45, y + 0.45], [x + 0.45, y - 0.45], [x - 0.45, y - 0.45]], line, 6);
    });
  });
  for (const s of [1, -1]) k.clay(n(s > 0 ? 'earL' : 'earR'), { group, res: 1.6, soft: 0.5, parent: n('skull'), at: [11 * s, 28, 2], rot: [0, 0, -34 * s] }, (c) => { c.ball(0, 3, 0, [4.6, 5, 2.4], coat); c.tint(() => c.ball(0, 2.6, 2, [2.6, 3.2, 1.6], deep)); });
  k.pivot(n('mane'), { parent: n('skull'), at: [0, 14, 0] });
  k.clay(n('mane.b'), { group, res: 1, soft: 1, parent: n('mane') }, (c) => c.shape([-22, -26, -18, 22, 24, 6], (x, y, z) => (Math.hypot(x / 20, y / (y > 0 ? 21 : 24), (z + 6) / 11) - 1) * 10, deep));
  for (let p = 0; p < 3; p++) k.clay(n(`mane${p}`), { group: `${group}.m${p}`, res: 1.1, soft: 0.7, parent: n('mane') }, (c) => {
    // [degrees from straight up, start, length, thickness, bend, tier]
    FLAMES.forEach(([a, R, l, w, b, z], i) => { if (i % 3 === p) for (const s of [1, -1]) {
      const at = (d: number, turn: number, q: number): V3 => { const e = polar(90 - a, R), f = polar(90 - a - turn, d); return [(e[0] + f[0]) * s, e[1] + f[1], q]; };
      c.tube([at(-3, 0, z), at(l * 0.35, b * 0.2, z + 2), at(l * 0.72, b * 0.7, z), at(l, b, z - 3)], [w * 0.8, w, w * 0.72, 0.15], p === 1 ? mix(red, deep, 0.3) : p ? 0xe8683a : red, 1);
    } });
  });
}
const FLAMES: readonly (readonly number[])[] = [
  [8, 15, 17, 4.6, 46, 6], [28, 15, 20, 4.8, 50, 3], [50, 15, 20, 4.8, 44, 5], [72, 14, 19, 4.6, 46, 1], [94, 14, 20, 4.8, 40, 5], [116, 14, 21, 5, 36, 2], [138, 15, 21, 5, 26, 5], [160, 16, 17, 4.8, 14, 4],
  [18, 11, 13, 3.8, 52, 10], [62, 13, 14, 4, 46, 9], [106, 13, 15, 4.2, 42, 9], [146, 15, 14, 4.2, 22, 9],
];
/** They look on: a breath, a blink, now and then a turn of the head. */
export function moveHead(r: Rig, name: string, who: Who, t: number, o: { phase?: number; look?: number } = {}): void {
  const { phase = 0, look = 1 } = o, n = (q: string) => `${name}.${q}`, u = t + phase, b = wave(u, 2), [turn, nod] = keys(u, [[0, 0, 0], [0.34, 0, 0], [0.42, 1, 0.6], [0.66, 1, 0.8], [0.75, 0, 0]]), shut = [0.22, 0.4, 0.8].some((a) => Math.abs((((u % 1) + 1) % 1) - a) < 0.012);
  const joint = who === 'bull' || who === 'eagle' ? n('poll') : n('skull');
  if (who === 'bull' || who === 'eagle') r.turn(joint, 0, 7 * turn * look, (who === 'eagle' ? 5 : -4) * nod + 0.8 * b); else r.turn(joint, -3 * nod + 0.8 * b, 7 * turn * look, 0);
  if (who === 'bull') { r.turn(n('earr'), 0, 0, 10 * turn); r.turn(n('earl'), 0, 0, -12 * nod); }
  if (who === 'man') { const g = turn > 0.5; r.show(n('face'), !g && !shut); r.show(n('gazeL'), g && !shut); r.show(n('shut'), shut); }
  if (who === 'lion') { r.show(n('face'), !shut); r.show(n('shut'), shut); r.scale(n('mane'), 1 + 0.015 * b); r.turn(n('earL'), 0, 0, -12 * turn); r.turn(n('earR'), 0, 0, 8 * nod); }
}

// ---- studio ------------------------------------------------------------------------------------------
const show = (draw: (k: Kit) => void, tick?: (r: Rig, t: number) => void, ground = 0x8fa24e, sky = 0x9ad2e4) => defineScene({
  loop: 6, build(k) {
    k.hold(48);
    k.sky({ stops: [[-0.2, mix(sky, 0xffffff, 0.5)], [0.3, sky]] });
    k.light({ dir: [-0.42, 0.6, 0.7], tones: 'day', ink: 0.55, area: { r: 170, at: [0, 40, 0] } });
    if (ground >= 0) k.land({ rect: [-260, -200, 260, 200], color: ground });
    draw(k);
  }, tick: (r, t) => tick?.(r, held(t, 48)), audio: { layers: [] },
});
export const showSphinxes = show((k) => {
  sphinx(k, 'black', { at: [-130, 0, 0], skin: 0x3b3446, scale: 2 }); sphinx(k, 'white', { at: [30, 0, 0], body: -42, scale: 2 }); sphinx(k, 'blue', { at: [120, 0, 0], pose: 'sit', skin: 0x74bfdc, scale: 1.7 });
}, (r, t) => { for (const [i, n] of ['black', 'white', 'blue'].entries()) moveSphinx(r, n, t, { look: ([0, -1, 0, 1] as const)[Math.floor(t * 4)], phase: i * 0.1 }); });
export const showWheel = show((k) => {
  k.clay('rim', { at: [0, 100, 0], res: 0.5 }, (c) => c.at([0, 0, 0], [90, 0, 0], () => c.lathe(0, 0, 0, [[-4.5, 0], [-4.5, 72], [4.5, 72], [4.5, 0]], 0xe58a34)));
  anubis(k, 'a', { at: [0, 100, 0] }); sphinx(k, 's', { at: [0, 172, -5], pose: 'sit', skin: 0x74bfdc, scale: 1.15, round: 62 });
}, (r, t) => { const [h] = keys(t, [[0, 0], [0.5, 0], [0.6, 1], [0.7, 0], [1, 0]]); moveAnubis(r, 'a', t, { heave: h }); r.turn('a', 0, 0, 8 * h); moveSphinx(r, 's', t); }, -1);
export const showFour = show((k) => { ([['man', 0, 0], ['eagle', 0, 0], ['lion', 0, 0], ['bull', 0, 0]] as const).forEach(([who], i) => guardian(k, who, { who, at: [-170 + i * 112, 0, 0], rot: [0, who === 'man' ? 40 : -24, 0], scale: 0.8 })); }, (r, t) => { for (const who of ['man', 'eagle', 'lion', 'bull'] as const) moveGuardian(r, who, who, t); });
export const showHeads = show((k) => { (['man', 'eagle', 'bull', 'lion'] as const).forEach((who, i) => head(k, who, { who, at: [-125 + i * 82, who === 'bull' ? 45 : 30, 0], rot: [0, { man: 62, eagle: 180, bull: 24, lion: -8 }[who], 0], scale: 1.9 })); }, (r, t) => { for (const who of ['man', 'eagle', 'lion', 'bull'] as const) moveHead(r, who, who, t); }, -1);
