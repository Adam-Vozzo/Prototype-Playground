/**
 * THRONES: a seat for every court card and enthroned trump. Stone, walls and columns are in places.ts.
 *
 * Figure units (person 120 tall). Give throne and sitter the same `scale`, about 2.2. All face +z, stand on y = 0, and are
 * called (k, name, opts); opts are ThroneOpts, so any of them can be made wider, lower or of another stone.
 * Mounts: `<name>.seat`  hips of the sitter, 6 above the seat, on whatever platform there is (person: seated, parent this)
 *         `<name>.floor` top of the platform: footstools, things laid at the feet
 *         `<name>.handL .handR` front end of the arms, on top
 *
 *   throne            the plain one: seat 36 high, back 107, arms 52, `base: [w, h, d]` for a platform, `outline` for the back
 *   emperorThrone     major-04  back 107 high, four rams' heads on shoulders and arms
 *   empressCouch      major-03  cushions and red cloth, 97 wide; she reclines at x = 6, the heart leans at x = −32
 *   hierophantThrone  major-05  stepped back 111 high with two dark corners; stand it between column({ kind: 'cushion' })
 *   justiceSeat       major-11  low, no back; hang places' hanging behind it
 *   lionThrone        wands-13  terracotta panel 154 high, gold lions under the arms
 *   salamanderThrone  wands-14  terracotta panel 154 high, black lions and salamanders, no arms
 *   shellThrone       cups-13   rose stone, 137 high, shell and merchildren; seen from the side
 *   seaThrone         cups-14   fan back 98, arms are lotus cups, own slab 86 × 72 to float on the sea
 *   butterflyThrone   swords-13 scrolled chair, winged head and butterfly on the flank; seen from the side
 *   swordThrone       swords-14 slab 150 high, crescents and butterflies
 *   orchardThrone     pentacles-13 mauve stone, 112 high, fruit, goats' heads on the arms; seen from the side
 *   bullThrone        pentacles-14 black stone, 95 high, four bulls
 * Thrones seen from the side: turn the whole throne with `rot`, and say which flank shows with `near` (1 her left, −1 her right).
 * Major-02 sits on places' bench({ kind: 'block' }).
 */
import { curve, facet, poly, type Clay, type P2, type Paint, type V3 } from '../engine/clay';
import { mix } from '../engine/color';
import { defineScene, type Kit, type NodeOpts } from '../engine/kit';
import { person, POSES } from './people';
import { arc, block, bloom, carve, disc, E, flat, kite, minus, node, petals, put, slab, STONE, stroke, union, type Flat, type Stone } from './places';
import { leaf, SHAPE, spot as grow, stem } from './plants';

export interface ThroneOpts extends NodeOpts {
  stone?: Stone;
  /** Width over the arms, height of the seat, depth of the seat. */
  w?: number; seat?: number; d?: number;
  /** Width of the seat itself, if it is not all that is left between the arms. */
  seatW?: number;
  /** The back: its width, height above the floor (0 = none, and none of its picture or cap: for a scene that draws its own), thickness, width of its raised border (0 = plain), depth and paint of the field inside it. */
  backW?: number; back?: number; thick?: number; rim?: number; sink?: number; ground?: Paint;
  outline?: 'square' | 'round' | 'gable' | readonly P2[];
  /** Height of the arms above the floor, 0 = none, and their thickness. */
  arms?: number; armW?: number;
  /** Platform: [width, height, depth]. Its front edge is `step` in front of the seat. */
  base?: readonly [number, number, number]; step?: number; plinth?: Stone;
  /** Colour of the hollow under the seat, where the card shows one. */
  under?: number;
  res?: number;
  /** For thrones seen from the side: 1 = her left flank is the one in view, −1 her right. The other is left uncarved, which saves a third of the triangles. */
  near?: 1 | -1;
}
const OUTLINES = {
  square: (w: number, h: number): P2[] => [[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]],
  round: (w: number, h: number): P2[] => [[-w / 2, 0], [w / 2, 0], ...arc(0, h - w * 0.5, w / 2, w / 2, 0, 180, 16)],
  gable: (w: number, h: number): P2[] => [[-w / 2, 0], [w / 2, 0], [w / 2, h - w * 0.28], [0, h], [-w / 2, h - w * 0.28]],
};

/** A plain stone throne that fits a seated person (hips on `<name>.seat`). Everything else here is this one, dressed. */
export function throne(k: Kit, name: string, o: ThroneOpts = {}): string {
  const { stone: S = STONE.grey, w = 68, seat = 36, d = 32, backW = 51, back = 107, thick = 9, rim = 6.5, sink = 2, ground, arms = 52, armW = 11, step = 22, res = 2 } = o, sw = o.seatW ?? (arms ? w - armW : w), y0 = o.base?.[1] ?? 0;
  k.pivot(name, node(o));
  k.pivot(`${name}.floor`, { parent: name, at: [0, y0, 0] });
  const part = (n: string, draw: (c: Clay) => void) => k.clay(`${name}.${n}.s`, { parent: `${name}.floor`, res, soft: 0.5 }, draw);
  if (back) part('back', (c) => slab(c, typeof o.outline === 'object' ? o.outline : OUTLINES[o.outline ?? 'square'](backW, back), -d / 2 - thick, -d / 2, S, { rim, sink, ground, foot: seat }));
  part('seat', (c) => { block(c, 0, 0, -1.5, sw - 3, seat - 5, d - 3, o.under === undefined ? S : { base: o.under, top: o.under, line: o.under, dark: o.under }); block(c, 0, seat - 5, 0, sw, 5, d, S); });
  for (const [q, s] of [['L', 1], ['R', -1]] as const) {
    const x = s * (w / 2 - armW / 2);
    if (arms) part(`arm${q}`, (c) => block(c, x, 0, 3, armW, arms, d + 6, S));
    k.pivot(`${name}.hand${q}`, { parent: `${name}.floor`, at: [x, arms || seat, d / 2] });
  }
  if (o.base) { const [bw, bh, bd] = o.base; k.clay(`${name}.base`, { parent: name, res, soft: 0.5 }, (c) => block(c, 0, 0, d / 2 + step - bd / 2, bw, bh, bd, o.plinth ?? S)); }
  k.pivot(`${name}.seat`, { parent: `${name}.floor`, at: [0, seat + 6, -d / 2 + 9] });
  return name;
}
const extra = (k: Kit, name: string, n: string, res: number, draw: (c: Clay) => void, o: NodeOpts = {}) => k.clay(`${name}.${n}`, { parent: `${name}.floor`, res, soft: 0.5, ...o }, draw);

// ================================================================= what is carved on them
/** Smith's own beasts from the King of Wands' throne, traced: the lion is 20 × 16 (facing +x), the salamander biting its tail 16 × 14. */
const LION = minus(poly(flat([10, 7.1, 9.6, 7.5, 9.3, 7.4, 8.8, 6.4, 7.3, 7, 8.4, 7.5, 7.4, 9.5, 7.5, 10.8, 7.1, 11.3, 5.6, 11.2, 5.1, 11.7, 4.1, 10.8, 3.4, 11.7, 2.1, 10.7, 1.8, 11.8, 1.9, 12.8, 1.2, 12.8, 0.4, 13.4, 0.9, 14.1, 0.1, 14.4, 0.7, 15.9, 0.4, 16.3, -0.5, 15, -2.1, 14.4, -2.7, 12.7, -2.2, 11.9, -1.1, 11.5, -0.9, 10.9, 0.3, 10.8, 0.3, 10.4, -0.6, 9.8, -1.4, 9.8, -2.8, 10.7, -4.5, 11.4, -7.5, 11.4, -9.3, 10.2, -9.8, 9.2, -9.5, 7.9, -7.8, 7, -9.1, 4.4, -8.2, 3.6, -9.1, 3.2, -9.3, 4, -10, 3.7, -10, 2, -9.1, 2.5, -8.5, 2, -7.6, 3, -7.1, 2.2, -7.7, 1.1, -6.8, 0, -6.1, 0, -5.3, 1.3, -3.9, 1.1, -3.3, 0.1, -2.3, 0.2, -1.1, 0.4, -0.9, 0.9, -1.2, 1.5, -3.1, 1.7, -4.2, 2.1, -2.9, 3.8, -3.5, 4.5, -4.7, 5, -5, 5.8, -4.6, 6.8, -3, 6.8, -0.6, 5.2, 2.4, 4, 2.2, 3.5, 3, 2.2, 3.8, 2, 4.9, 0.4, 6.2, 0, 6.7, 0.7, 5.5, 1.4, 5.2, 2.2, 7.3, 3.6, 8.4, 2.3, 9.2, 2.7, 8.8, 5.1, 6.7, 5.4, 5.3, 6.7, 6.3, 6, 8.5, 5.9, 9.6, 6.4])),
  poly(flat([-8.9, 9.4, -8.1, 10.3, -6, 10.6, -1.3, 8.9, 0.5, 9, 2, 10.1, 2.4, 9.1, 1.2, 8.1, -1.8, 8.9, -3.5, 8.8, -5.6, 9.2, -7.8, 7.9])));
const SALAMANDER = minus(poly(flat([-7.4, 12.3, -7.3, 11.7, -8, 11.4, -8, 10.5, -7.4, 10.2, -6.9, 10.6, -5.4, 9.3, -3.9, 9.2, -4.5, 8.8, -4.5, 7.2, -3.5, 5.1, -2.5, 4.3, -3.3, 3.4, -2.2, 2.1, 0.4, 1.7, -0.3, 0.8, 0.5, 0, 1.5, 0.4, 1, 2.4, 3.3, 2.2, 4.6, 2.5, 6.8, 3.8, 7.6, 5.3, 8, 7.3, 7.2, 10.7, 5.6, 12.7, 4.2, 13.7, 1.5, 14.1, 0.1, 13.7, -0.4, 13, -1.7, 13.2, -3.3, 11.9, -4.3, 11.9, -5.5, 10.7, -6.3, 11.4, -6.4, 12.7])),
  poly(flat([0.4, 12.8, 3, 12.9, 4.8, 11.7, 5.4, 11.7, 5.2, 11.1, 6, 7, 5.6, 6, 3.8, 4.7, 2, 4.4, 0.8, 5.3, 0.9, 5.5, 2.5, 5.5, 3.8, 6.2, 4.1, 6.8, 3.3, 7.7, 2.8, 7.5, 2, 8, 1.9, 6.4, -0.6, 7.1, -1, 6.1, -1.4, 6.4, -1.8, 8.4, -0.5, 7.7, 0.8, 9.2, 2.3, 9.6, 1.8, 10.1, 2, 10.5, 1.4, 10.8, 1.2, 11.3, 0.4, 10.6, -0.4, 10.8, 0, 10.2, -0.4, 9, -0.8, 8.8, -1.9, 9.6, -1.7, 10.8, -0.5, 11.5])));
/** The same two for a scene that paints its own panel. */
export const WANDS_LION: Flat = LION, WANDS_SALAMANDER: Flat = SALAMANDER;
/** The Queen of Wands' lion, up on its hind legs, 13 × 25, facing −x. Its tail is a line with a red flame on the end. */
const RAMPANT = poly(flat([0.6, 24.6, -1.4, 24.8, -3.4, 23.6, -5, 23.2, -5.2, 22.2, -3.2, 21.8, -4.4, 20.6, -3.6, 19.8, -1.6, 20, -2, 18, -4.4, 18.4, -6.6, 19, -7.2, 17.4, -6.4, 16.4, -4, 16.4, -5.6, 14.6, -5.2, 13.4, -4, 13.6, -1.8, 15, -1, 12.4, -1.2, 9.6, -3.8, 9.2, -5.6, 7.4, -5.2, 6.2, -3.6, 6.8, -1.8, 6.4, -1.4, 3.6, -2.8, 1.4, -2.6, 0, 0.2, 0, 1, 1.4, 1.2, 4.4, 2.6, 6.2, 4.6, 3.4, 3.2, 1.4, 3.6, 0.2, 6.2, 0.6, 7, 3, 5.4, 5.8, 4.2, 8.6, 4, 12, 3.2, 15.6, 3.8, 19, 3.6, 22]));
const RAMPANT_TAIL: P2[] = [[4, 9.4], [6.6, 9.2], [7.6, 11.6], [6.2, 16], [6.6, 20], [8.2, 21.4]];
const FLAME = poly([[7.6, 20.6], [9.8, 21.6], [10.6, 18.4], [9.8, 13.8], [8.6, 15.8], [7.8, 18]]);
const BUTTERFLY = union(disc(-3.9, 2.4, 3.3, 3), disc(3.9, 2.4, 3.3, 3), disc(-2.5, -2.4, 2.3), disc(2.5, -2.4, 2.3), disc(0, 0, 0.8, 4.2));
/** The dark eye on each wing. */
const BUTTERFLY_EYES = union(...[-1, 1].flatMap((s) => [stroke(arc(s * 4.2, 2, 1.3, 1.3, 160, 20, 5), 0.7), disc(s * 2.6, -2.6, 0.6), stroke([[s * 0.8, 3.4], [s * 0.8, -4]], 0.45)]));
const CRESCENT = minus(disc(0, 0, 6.4), disc(3, 0.6, 5.2));
const SPRIG = union(stroke([[0, 0], [0, 17]], 1), ...[4, 8, 12].flatMap((y) => [-1, 1].map((s) => put(disc(0, 0, 2.6, 1), s * 2.6, y + 1, 1, s * 28))), disc(0, 17.6, 1.3, 1.9));

// ================================================================= heads that carry the arms (facing +z, origin at the back of the neck)
function bullHead(c: Clay, S: Stone, horn = S.top): void {
  // A long wedge with a flat pale face, as if split with one blow from brow to muzzle.
  c.plate([[-9.6, 3, 2.3, 0, 7.2], [-6.4, 3.5, 3, 0, 6.2], [-1, 3.7, 3.6, 0, 4.2], [3.4, 5.9, 4.4, 0, 2.2], [6.8, 5, 3.6, 0, 1.4]], (x, _y, z) => (Math.abs(x) < 2.6 && z > 3 ? S.top : S.base), { n: 8, turn: 22.5 });
  c.mirror(() => {
    c.tube([[3.4, 5.4, 2.4], [8, 5.6, 3], [11, 8.2, 3.6], [11.6, 12, 3.4]], [1.9, 1.7, 1.1, 0.35], horn);
    c.at([4.6, 2.6, 1.6], [0, 0, -18], () => c.plate([[-1.2, 0.6, 0.8, 5], [0, 4.2, 1.2, 2.6], [1.4, 0.8, 0.8, 0.6]], S.base, { n: 4 }));
    c.tint(() => { c.prism([[1.7, -1.4], [5.6, 1.2], [5.6, 3], [2.4, 0.9]], 'z', 3, 14, S.dark); c.ball(1.6, -8.2, 10, [0.8, 0.9, 1.8], S.dark); });
  });
  // The curly poll: three hanging locks.
  for (const x of [-3, 0, 3]) c.plate([[2.4 + Math.abs(x) * 0.3, 0.4, 0.8, x, 6.6 - Math.abs(x) * 0.4], [7.4, 1.6, 2.2, x, 4]], S.base, { n: 6 });
}
/**
 * A lion for an arm: a broad square muzzle under a heavy brow, small round ears, and a mane that stands round the whole face like the
 * rays of a sun, long at the throat. Locks in two parts, so that ink runs between them. 21 wide, 21 high and 20 below.
 */
function lionHead(k: Kit, name: string, S: Stone, o: NodeOpts): void {
  const deep = mix(S.base, S.line, 0.42);
  k.pivot(name, o);
  k.clay(`${name}.face`, { parent: name, res: 1.8, soft: 0.5 }, (c) => {
    // The mask, then the muzzle: as wide as it is deep, cut off square, and the jaw dropped open under it.
    c.profile([[-2, 8.4], [3, 8.6], [5.4, 7], [5.8, 4.6], [4.6, -3], [3, -6.6], [-2, -6.4]], (x, z) => Math.abs(x) - 6.2 + Math.max(0, z - 2) * 0.3, S.base);
    c.box(0, -4, 3.6, 6, 4.4, 6.4, 0.4, S.dark);
    c.at([0, 0, 0], [90, 0, 0], () => {
      c.plate([[1, 5.4, 4.4, 0, -0.6], [6.4, 4.9, 4, 0, -0.5], [9.4, 4.3, 3.2, 0, -0.3], [10.6, 3.2, 2.2, 0, -0.1]], S.base, { n: 8, turn: 22.5 });
      c.plate([[0, 4, 1.9, 0, 6.6], [6, 3.6, 1.8, 0, 6.6], [8.8, 2.6, 1.3, 0, 6.5]], S.base, { n: 8, turn: 22.5 });
    });
    c.limb([0, -7.6, 6], [0, -12.4, 3.6], 2.2, 0.3, S.base);
    // The brow hangs over the eyes.
    c.mirror(() => c.limb([1.4, 6, 5.4], [5, 7.3, 3.4], 1.35, 1, S.top));
    c.tint(() => {
      c.profile([[4, 9], [6.6, 4.4], [10, 2.8], [9.6, 1.8], [6, 3.4]], (x) => Math.abs(x) - 1.6, S.top, 0);
      c.mirror(() => { c.prism([[1.7, 4], [4.9, 5.3], [5, 3.9], [2.6, 3.1]], 'z', 2, 9, S.dark); });
      c.prism([[-2.7, 3.4], [2.7, 3.4], [1.6, 0.6], [0.5, 0], [0.4, -4], [-0.4, -4], [-0.5, 0], [-1.6, 0.6]], 'z', 8.6, 13, S.dark);
    });
  });
  k.clay(`${name}.ears`, { parent: name, res: 1.8, soft: 0.5 }, (c) => c.mirror(() => { c.at([6.6, 9.6, 1.2], [0, 24, -34], () => { c.plate([[-1.4, 1.7, 1], [0.6, 2.4, 1.1], [2.6, 1.3, 0.7]], S.base, { n: 8 }); c.tint(() => c.ball(0, 0.7, 1.2, [1.2, 1.4, 1], S.dark)); }); }));
  k.clay(`${name}.mane`, { parent: name, res: 0.8, soft: 0.5 }, (c) => { c.at([0, 0.4, -3], [90, 0, 0], () => c.plate([[-6, 6, 6], [-2, 9, 9.2], [3.4, 7.4, 7.6]], mix(S.line, S.dark, 0.5), { n: 12 })); });
  // Round the face: [degrees from the crown, length, thickness]; the two halves differ a little.
  const ray: readonly P2[] = [[0, 5.4], [26, 6.2], [50, 6.8], [74, 7.4], [98, 8.4], [122, 11], [146, 14.4], [170, 17]];
  for (const q of [0, 1]) k.clay(`${name}.locks${q}`, { parent: name, res: 1, soft: 0.5 }, (c) => {
    for (const s of [1, -1]) ray.forEach(([a, l], i) => {
      if ((i & 1) !== q || (!i && s < 0)) return;
      const w = ((a + (s < 0 ? 4 : 0)) * Math.PI) / 180, X = Math.sin(w) * s, Y = Math.cos(w), hang = Math.max(0, -Y), p = (r: number, z: number, d = 0): V3 => [X * r * (1 - 0.34 * hang * d), 0.4 + Y * r - d * 1.6, z];
      c.tube([p(5.4, 3.2), p(8, 1.8), p(8.4 + l * 0.34, -1.6, 0.4), p(6.4 + l, -3.4 + 2.4 * hang, 1)], [1.2, 2.05, 1.9, 0.25], q ? S.base : deep);
      // A second row behind, in the gaps.
      if (i < 6) c.tube([p(6, -2.4), p(9.4, -4.6), p(8.6 + l * 0.4, -8, 0.4)], [1.4, 1.9, 0.3], q ? deep : S.line);
    });
  });
}
/** Straight long face between two heavy horns that curl once round the ears. About 19 wide, 18 high. */
function ramHead(c: Clay, S: Stone): void {
  c.plate([[-11, 1.7, 1.5, 0, 6], [-8.6, 2.6, 2.4, 0, 5.6], [-2, 3, 3.2, 0, 4.2], [3, 4.4, 4, 0, 2.2], [6.4, 3.4, 3, 0, 0.6]], (x, _y, z) => (Math.abs(x) < 1.7 && z > 3.4 ? S.top : S.base), { n: 8, turn: 22.5 });
  c.mirror(() => {
    c.tube([[1.8, 5.4, 1], [5, 7.6, -0.6], [8.4, 5.4, -1.2], [9, 0.4, 0.2], [6.2, -2.6, 2.4], [3.9, 0, 3.8]], [2.4, 2.6, 2.4, 2, 1.5, 0.5], S.top);
    c.at([5.4, 1.4, 2.4], [30, 30, -40], () => c.plate([[-3, 0.4, 0.4], [-1, 1.5, 0.8], [1.6, 0.8, 0.6]], S.dark, { n: 5 }));
    c.tint(() => { c.prism([[1.6, 0.6], [4.4, 2], [4.2, 0], [2.6, -0.8]], 'z', 3, 12, S.dark); c.ball(1.1, -9.8, 8, [0.6, 0.9, 1.4], S.dark); });
  });
}
/** Long face, horns swept back and down. */
function goatHead(c: Clay, S: Stone): void {
  c.plate([[-9.6, 1.8, 1.7, 0, 7.2], [-6.4, 2.5, 2.3, 0, 6.4], [0, 3, 3, 0, 4], [4.4, 3.8, 3.6, 0, 1.6], [7, 2.6, 2.8, 0, 0.6]], (x, _y, z) => (Math.abs(x) < 1.5 && z > 2 ? S.top : S.base), { n: 8, turn: 22.5 });
  c.limb([0, -10, 6.4], [0, -14, 5.6], 1.3, 0.3, S.base);
  c.mirror(() => {
    c.tube([[1.8, 6.4, 2.4], [3.8, 10, 0], [6, 9.4, -4.6], [7.4, 5, -6.4]], [1.6, 1.5, 1.1, 0.35], S.top);
    c.at([2.8, 3, 1.4], [0, 0, -12], () => c.plate([[-1, 0.5, 0.6, 5.4], [0, 3.6, 1, 2.6], [1.2, 0.6, 0.6, 0.6]], S.base, { n: 4 }));
    c.tint(() => { c.prism([[1.3, 0.2], [4, 1.6], [4, 3], [1.7, 1.8]], 'z', 2, 12, S.dark); c.ball(1.1, -8.4, 9, [0.6, 0.8, 1.6], S.dark); });
  });
}
/** A sea child, 26 long: curls, a grave face, one arm to lean on, scales and a split tail. Lies along −y from its chin at the origin; +x is where it leans. */
function merchild(c: Clay, S: Stone, look: V3 = [0, 0, 0]): void {
  // A round child's head: full cheeks, wide eyes, a small smile, curls blown back from the brow.
  const skin = mix(S.base, S.top, 0.45), hair = mix(S.base, S.line, 0.4);
  c.at([0, -2, 0], look, () => c.at([0, 2, 0], 0, () => {
  c.plate([[-3.2, 1.8, 1.8, 0, 0.8], [-1.4, 3.6, 3.4, 0, 0.4], [1.4, 4.1, 3.8], [4.2, 3.7, 3.7], [6.4, 2.4, 2.8]], skin, { n: 10, turn: 18 }); c.ball(0, 0.6, 3.8, 0.8, skin);
  for (const [x, y, z, r] of [[-3.9, 2.6, -0.6, 1.8], [3.9, 2.6, -0.6, 1.8], [-3.4, 5.4, 0.6, 2], [3.4, 5.4, 0.6, 2], [-1.4, 7, 1.8, 1.9], [1.8, 6.9, 1.6, 2], [0, 5.4, -2.6, 3.8], [-2.6, 0.4, -2, 2], [2.6, 0.4, -2, 2]]) c.plate([[y - r, r * 0.6, r * 0.6, x, z], [y, r, r, x, z], [y + r, r * 0.5, r * 0.5, x, z]], hair, { n: 7 });
  c.tint(() => { c.mirror(() => { c.prism([[1, 1.5], [2.3, 1.5], [2.1, 2.6], [1.2, 2.6]], 'z', 1, 6, S.dark); c.prism([[0.8, 3.6], [2.6, 3.4], [2.5, 3.9], [0.9, 4.2]], 'z', 1, 6, S.line); }); c.prism([[-1.1, -0.9], [0, -1.4], [1.1, -0.9], [0, -1.9]], 'z', 1, 6, S.dark); });
  }));
  c.plate([[-14, 2.6, 2.2, -1, -2], [-8, 3, 2.4, -0.6, -1.6], [-4.2, 4.6, 2.6, 0, -1.4], [-2.6, 2.2, 1.8, 0, -0.8]], S.base, { n: 8, turn: 22.5 });
  // A cloth round the hips, one end over the shoulder.
  const cloth = mix(S.top, 0xffffff, 0.12); c.plate([[-15, 3.4, 3, -1, -2], [-11.6, 3.6, 3, -0.8, -1.8], [-9.4, 3.3, 2.8, -0.7, -1.7]], cloth, { n: 8, turn: 22.5 }); c.tube([[-3, -10, 0.8], [0.4, -7, 1.4], [3.4, -4.4, 0.6], [4, -4, -2]], [1.3, 1.2, 1.3, 1.1], cloth);
  c.limb([3.6, -5, -0.6], [7.6, -8.4, 2], 1.7, 1.4, S.base); c.limb([7.6, -8.4, 2], [3, -4.4, 3.6], 1.3, 1.2, S.base);
  c.limb([-3.8, -5, -0.6], [-5.4, -10, 1], 1.6, 1.3, S.base);
  c.tube([[-1, -13, -2], [-2, -17.6, -1.6], [0.4, -21, -0.6], [4.4, -20, 0.4], [5.6, -16.6, 0.8]], [2.9, 2.6, 2, 1.4, 0.9], (x, y) => ((((y + Math.abs(((x / 2.4) % 1 + 1) % 1 - 0.5) * 2) / 2.6) % 1 + 1) % 1 < 0.28 ? S.line : S.base));
  c.at([5.6, -16.6, 0.8], [0, 0, 84], () => c.prism([[-0.6, -0.8], [3.2, -3.6], [2.6, -0.4], [4, 2.8], [0, 1]], 'z', -0.8, 0.8, S.top));
}

// ================================================================= one for each card
type Seat = (k: Kit, name: string, o?: ThroneOpts) => string;
/** The Emperor (major-04): four rams' heads, on the shoulders of the back looking out to the sides and on the ends of the arms. */
export const emperorThrone: Seat = (k, name, o = {}) => {
  const { base = [112, 9, 82], w = 68, arms = 52, back = 107, backW = 51 } = o;
  throne(k, name, { ...o, base });
  extra(k, name, 'foot', 2, (c) => c.prism([[-23, 14], [23, 14], ...arc(0, 22, 23, 15, 0, 180, 14)], 'y', 0, 3, (_x, y) => (y > 3 - E ? STONE.grey.top : STONE.grey.base)));
  const S = o.stone ?? STONE.grey, ram = (q: number, at: V3, rot: V3, scale: number) => extra(k, name, `ram${q}`, 1.5, (c) => ramHead(c, S), { at, rot, scale });
  for (const s of [-1, 1]) { ram(s > 0 ? 1 : 0, [s * (backW / 2 - 0.1), back - 3, -19.4], [6, s * 62, 0], 1.16); ram(s > 0 ? 3 : 2, [s * (w / 2 - 5.5), arms - 4.6, 20.6], [4, 0, 0], 1); }
  return name;
};
/** Queen of Wands: a tall terracotta panel with red lions and sunflowers; two gold lions carry the arms. */
export const lionThrone: Seat = (k, name, o = {}) => {
  const S = o.stone ?? STONE.clay, red = 0xc93a26, ink = 0x3a2030, G = STONE.gold, L = 1.16;
  const each = (f: (s: 1 | -1) => Flat): Flat => union(f(1), f(-1)), suns = [[-11.6, 80], [11.6, 80], [0, 133]] as const;
  const reds = union(each((s) => put(RAMPANT, s * 9.4, 94, L, 0, s)), each((s) => put(FLAME, s * 9.4, 94, L, 0, s)), ...suns.map(([x, y]) => disc(x, y, 3.6)));
  const petals = union(...suns.map(([x, y]) => put(bloom(7.6, 11, 0.42), x, y))), lines = union(put(SPRIG, 0, 98, 1.1), each((s) => put(stroke(RAMPANT_TAIL, 1), s * 9.4, 94, L, 0, s)));
  const back = o.back ?? 150, backW = o.backW ?? 46;
  throne(k, name, { w: 70, rim: 2.6, sink: 1.2, arms: 0, base: [100, 9, 74], plinth: STONE.grey, ...o, back, backW, stone: S, ground: (x, y) => (reds(x, y) < 0 ? red : lines(x, y) < 0 ? ink : petals(x, y) < 0 ? 0xf8c860 : petals(x, y) < 0.9 ? ink : 0xe89a62) });
  if (back) extra(k, name, 'cap', 2, (c) => block(c, 0, back, -20.5, backW + 4, 4, 13, S));
  for (const [q, s] of [['L', 1], ['R', -1]] as const) extra(k, name, `lion${q}`, 2.2, (c) => {
    block(c, s * 27, 0, -3, 9, 45, 26, S);
    block(c, s * 28, 45, 3, 14, 7, 38, G, (u) => ((u % 3) + 3) % 3 < 0.7);
    // One leg, and a broad paw turned out like the head.
    c.plate([[2, 3.6, 4.2, s * 28, 14], [12, 3, 3.6, s * 27.4, 12.6], [26, 4.4, 5, s * 27.4, 13]], G.base, { n: 8, turn: 22.5 });
    c.at([s * 28, 0, 15], [0, s * 38, 0], () => { c.plate([[0, 5, 7.4, 0, 3], [2.6, 4.8, 6.6, 0, 2.6], [5, 3.4, 3.6, 0, 0]], G.base, { n: 8, turn: 22.5 }); c.tint(() => { for (const x of [-1.8, 1.8]) c.box(x, 1.4, 9, 0.7, 3.6, 7, 0, G.line); }); });
  });
  for (const [q, s] of [['L', 1], ['R', -1]] as const) lionHead(k, `${name}.head${q}`, G, { parent: `${name}.floor`, at: [s * 26.4, 33.8, 15], rot: [0, s * 54, 0], scale: 0.98 });
  return name;
};
/** King of Wands: a tall orange panel with black lions and salamanders biting their tails. */
export const salamanderThrone: Seat = (k, name, o = {}) => {
  const S = o.stone ?? STONE.clay, ink = 0x2f2232;
  const beasts = union(put(SALAMANDER, -8, 131, 0.8), put(SALAMANDER, 8, 131, 0.8, 0, -1), put(LION, 0, 110, 1.24), put(SALAMANDER, 0, 90, 1.25), put(LION, 0, 67, 1.24, 0, -1), put(SALAMANDER, 0, 47, 1.25, 0, -1));
  const back = o.back ?? 150, backW = o.backW ?? 44;
  throne(k, name, { w: 58, rim: 4, sink: 1.2, arms: 0, base: [100, 9, 80], plinth: STONE.grey, ...o, back, backW, stone: S, ground: (x, y) => (beasts(x, y) < 0 ? ink : 0xf0a04a) });
  if (back) extra(k, name, 'cap', 2, (c) => block(c, 0, back, -20.5, backW + 4, 4, 13, S));
  return name;
};
/** A wall beside the seat, drawn in z, y and facing out to one side (s = 1 her left). `inside` = how far its face is from the middle. */
function flank(c: Clay, s: 1 | -1, x0: number, x1: number, out: readonly P2[], S: Stone, o: Parameters<typeof slab>[5], motif?: Flat, marks?: Flat, M = S): void {
  c.at([0, 0, 0], [0, s * 90, 0], () => {
    const side = (p: P2): P2 => [-s * p[0], p[1]];
    slab(c, out.map(side), x0, x1, S, { ...o, panel: o?.panel?.map(side) });
    if (motif) { const wall = poly(o?.panel ?? out), rim = (o?.panel ? 0 : o?.rim ?? 0) + 0.8, f: Flat = (x, y) => Math.max(motif(-s * x, y), wall(-s * x, y) + rim), m = marks && ((x: number, y: number) => marks(-s * x, y)), zs = out.map((p) => p[0]), top = Math.max(...out.map((p) => p[1])), a = Math.min(...zs), b = Math.max(...zs); carve(c, f, [s > 0 ? -b : a, 0, s > 0 ? -a : b, top], x1 - (o?.sink ?? 2) - 0.6, x1 - 0.2, M, m); }
  });
}
const far = (o: ThroneOpts, s: number) => !!o.near && o.near !== s;
/** Couched and calm, a carved face with wings: 13 wide without them, 32 with. Marks are the features. */
const FACE = union(disc(0, 0.4, 4.6, 5.8), disc(0, -4.4, 2.6), ...[-1, 1].flatMap((s) => [disc(s * 4.8, 3.6, 2.4), disc(s * 5.4, 0.2, 1.8), disc(s * 2.2, 6.2, 2.4)]));
const FEATURES = union(...[-1, 1].flatMap((s) => [stroke([[s * 0.9, 2.3], [s * 3.6, 2]], 0.6), stroke([[s * 1, 0.2], [s * 2, -0.2], [s * 3.2, 0.3]], 0.7), stroke(arc(s * 5, 2, 1.8, 2, 40, 140, 4), 0.6)]), stroke([[0.5, 1.4], [0.7, -1.6], [-0.4, -1.7]], 0.6), stroke([[-1.4, -3.6], [1.4, -3.6]], 0.8));
const WINGS = union(...[-1, 1].flatMap((s) => [0, 1, 2, 3].map((i) => put(poly([[0, -1.3], [9, -1.5], [11.4, 0.6], [8, 1.5], [0, 1.3]]), s * 5, -3 + i * 2.7, 1 + i * 0.13, s * (-6 + i * 17), s))));
/** Queen of Swords: a scrolled chair whose sides are carved with a winged head, crescents and a butterfly. She is seen from the side. */
export const butterflyThrone: Seat = (k, name, o = {}) => {
  const S = o.stone ?? STONE.grey, w = o.w ?? 52, t = 5.4, h = w / 2;
  throne(k, name, { w, seat: 38, d: 34, arms: 0, back: 0, seatW: w - t * 2 + 1, base: [w + 20, 7, 64], step: 10, plinth: STONE.gold, ...o, stone: S });
  const stile: P2[] = [[-28, 84], [-19.4, 84], [-20, 67], [-19, 53], [-15.7, 42], [-10, 33], [-15, 30], [-19.4, 35], [-23.4, 43.4], [-25.2, 54], [-25.6, 67], [-26, 75]];
  const bowl: P2[] = [[-21, 52.4], [24.6, 52.4], [24.6, 48.6], [21, 48], [18.6, 41], [13, 34.4], [9, 31.5], [-9, 31.5], [-13, 33.4], [-18, 42], [-19, 48]];
  const lyre: P2[] = [[-13, 32.5], [13, 32.5], [16, 27], [17.2, 21], [15.6, 15], [14.4, 11], [17, 6.4], [24, 3], [24, 0], [-24, 0], [-24, 3], [-17, 6.4], [-14.4, 11], [-15.6, 15], [-17.2, 21], [-16, 27]];
  for (const [q, s] of [['L', 1], ['R', -1]] as const) extra(k, name, `side${q}`, 1.6, (c) => {
    flank(c, s, h - t, h, bowl, S, { rim: 2.4, sink: 1.6, ground: S.dark }, far(o, s) ? undefined : union(put(FACE, 0.8, 41.2), minus(put(WINGS, 0.8, 41.6, 0.9), put((x, y) => FACE(x, y) - 1.3, 0.8, 41.2))), put(FEATURES, 0.8, 41.2));
    flank(c, s, h - t, h, lyre, S, { rim: 2.4, sink: 1.6, ground: S.dark }, far(o, s) ? undefined : union(put(CRESCENT, -6.6, 21.6, 0.96, 0, -1), put(CRESCENT, 6.6, 21.6, 0.96), put(BUTTERFLY, 0, 7.4, 0.92)), put(BUTTERFLY_EYES, 0, 7.4, 0.92));
    flank(c, s, h - t, h, stile, S, {});
    // The scrolls: at the head of the back, under the arm, and where bowl meets foot.
    for (const [z, y, r] of [[-28.4, 79.4, 4.8], [23.4, 47.6, 2.6], [-15, 31.6, 2.9], [15, 31.6, 2.9]]) c.at([s * (h - t / 2 + 0.3), y, z], [0, 0, 90], () => { const spiral = stroke(arc(0, 0, 1, 1, 0, 540, 26).map(([a, b], i) => [a * r * (0.2 + (0.56 * i) / 26), b * r * (0.2 + (0.56 * i) / 26)]), 0.6); c.plate([[-t / 2 - 0.4, r, r], [t / 2 + 0.4, r, r]], (a, b, e) => (Math.abs(b) > t / 2 - 0.3 && (r > 4 ? spiral(a, e) < 0 : Math.abs(Math.hypot(a, e) - r * 0.45) < 0.35) ? S.line : S.base), { n: r > 4 ? 12 : 8 }); });
  });
  extra(k, name, 'back', 2, (c) => {
    c.prism([[-26, 80], [-20.6, 80], [-21, 67], [-20, 53], [-17, 42], [-14, 36], [-19, 36], [-23, 44], [-25, 54], [-25.4, 67]], 'x', -h + t - 0.5, h - t + 0.5, S.base);
    c.at([0, 79.4, -28.4], [0, 0, 90], () => c.plate([[-h + t, 4.4, 4.4], [h - t, 4.4, 4.4]], S.base, { n: 12 }));
    block(c, 0, 80, -23.8, w - t * 2 + 1, 4, 8.4, S);
  });
  return name;
};
/** King of Swords: a tall slab, dark behind its carving: crescents and a butterfly over a row of butterflies. */
export const swordThrone: Seat = (k, name, o = {}) => {
  const S = o.stone ?? STONE.grey, zf = -(o.d ?? 32) / 2 - 1.6;
  throne(k, name, { w: 58, backW: 46, back: 146, rim: 2.6, sink: 1.6, arms: 0, ...o, stone: S, ground: (_x, y) => (y % 5 < 0.6 ? mix(S.dark, S.base, 0.22) : S.dark) });
  extra(k, name, 'carving', 1.6, (c) => {
    const row = [-10.2, 10.2], f = union(put(BUTTERFLY, 0, 129, 1.4), put(CRESCENT, -11.6, 130, 1.5), put(CRESCENT, 11.6, 130, 1.5, 0, -1), ...row.map((x) => put(BUTTERFLY, x, 107, 1.36)), ...[-1, 1].flatMap((s) => [put(BUTTERFLY, s * 12.8, 88, 0.9), put(CRESCENT, s * 13, 70, 0.96, 0, s)]));
    const m = union(put(BUTTERFLY_EYES, 0, 129, 1.4), ...row.map((x) => put(BUTTERFLY_EYES, x, 107, 1.36)), ...[-1, 1].map((s) => put(BUTTERFLY_EYES, s * 12.8, 88, 0.9)));
    carve(c, f, [-22, 60, 22, 141], zf - 0.6, zf + 1.4, S, m);
  });
  extra(k, name, 'cap', 2, (c) => block(c, 0, 146, -20.5, 50, 4, 13, S));
  return name;
};
/** The Hierophant (major-05): a stepped back with an arched head and two dark corners. */
export const hierophantThrone: Seat = (k, name, o = {}) => {
  const S = o.stone ?? STONE.grey, line: P2[] = [[-25, 0], [25, 0], [25, 92], [20.4, 92], ...arc(20.4, 101, 7.4, 7.4, 270, 180, 6), ...arc(0, 101, 13, 10, 0, 180, 12), ...arc(-20.4, 101, 7.4, 7.4, 0, -90, 6), [-25, 92]];
  const inner: P2[] = [[-13, 0], [13, 0], [13, 82], ...arc(0, 90, 13, 11, 0, 180, 12), [-13, 82]], f = poly(inner);
  throne(k, name, { w: 66, back: 111, rim: 0, arms: 50, armW: 10, base: [96, 8, 70], ...o, stone: S, outline: line });
  extra(k, name, 'carving', 2, (c) => {
    c.shape([-16, 30, -16.4, 16, 104, -14.6], (x, y, z) => Math.max(Math.abs(f(x, y) - 1) - 1, 30 - y, -16.4 - z, z + 14.6), (x, y) => (Math.abs(f(x, y) - 1) > 0.5 ? S.top : S.base));
    c.mirror(() => { c.box(19.6, 82.5, -16, 7.6, 10, 1, 0, S.dark); c.at([19.6, 82.5, -15.6], [90, 0, 0], () => c.plate([[-0.6, 2.4, 2.4], [1.6, 1.8, 1.8]], S.top, { n: 10 })); });
  });
  return name;
};
/** Justice (major-11): a low seat with solid arms, checkered in front. It stands before the hanging. */
export const justiceSeat: Seat = (k, name, o = {}) => {
  const S = o.stone ?? STONE.grey, w = o.w ?? 66, H = o.arms ?? 47, A = 11;
  throne(k, name, { w, back: 0, arms: H - 4, armW: A, base: [150, 10, 74], ...o, stone: S });
  for (const s of [-1, 1]) extra(k, name, `cap${s > 0 ? 'L' : 'R'}`, 2, (c) => {
    block(c, s * (w / 2 - A / 2), H - 4, 3, A + 3, 4, 41, S);
    // Four rows of dark squares under the arm.
    carve(c, (x, y) => Math.max(Math.abs(x - s * (w / 2 - A / 2)) - 4.2, Math.abs(y - (H - 10)) - 4.2), [s * (w / 2 - A / 2) - 5, H - 15, s * (w / 2 - A / 2) + 5, H - 5], 21, 22.4, S, (x, y) => ((Math.floor((x + 99) / 1.7) + Math.floor(y / 1.7)) & 1 ? -1 : 1));
  });
  return name;
};
/** Queen of Cups: rose stone, a scallop shell in an arched head with a merchild leaning on each side, another carved on the flank. Seen half from the side. */
export const shellThrone: Seat = (k, name, o = {}) => {
  const S = o.stone ?? STONE.rose, w = o.w ?? 66, h = w / 2, H = 106, R = h - 2.4, zb = -16, A = (o.arms ?? 46) - 46;
  throne(k, name, { w, back: 0, d: 34, seatW: w - 13, ...o, arms: 0, stone: S });
  extra(k, name, 'head', 1.7, (c) => {
    // Back wall, dark, and the hood with its shell.
    c.box(0, H / 2, zb - 5, w - 10, H, 5, 0, (_x, _y, z) => (z > zb - 3.4 ? S.dark : S.base));
    slab(c, [[-R, H], [R, H], ...arc(0, H, R, R, 0, 180, 22)], zb - 8, zb + 3, S, { rim: 6, sink: 4, ground: S.dark, foot: H - 6 });
    c.shape([-R + 4, H, zb - 2, R - 4, H + R - 4, zb + 5], (x, y, z) => {
      const X = x / (R - 8), Y = (y - H) / (R - 7), q = Math.hypot(X, Y), a = Math.atan2(X, Y + 0.05), rib = 0.5 + 0.5 * Math.cos(a * 14);
      return Math.max((q - 0.93 - 0.07 * rib) * R * 0.7, z - (zb - 0.8 + 3.4 * q * q * (0.55 + 0.45 * rib)), zb - 2 - z, H - y) * 0.6;
    }, (x, y) => { const a = Math.atan2(x / (R - 8), (y - H) / (R - 7) + 0.05), rib = 0.5 + 0.5 * Math.cos(a * 14); return rib < 0.16 ? S.dark : rib > 0.93 ? S.top : mix(S.dark, S.line, 0.3); });
    block(c, 0, H - 6, zb + 0.5, w - 14, 6, 8, S);
  });
  // Flank: a dark panel under the sweep of the arm, then the plain post.
  const up = (p: readonly P2[]): P2[] => p.map(([x, y]) => [x, y > 30 && y < 90 ? y + A : y]), wall = up([[-21, 0], [18, 0], [18, 40], [21, 42], [21, 46], [12, 48], [2, 53], [-6, 61], [-10, 68], [-12, 78], [-12, H - 5], [-21, H - 5]]), panel = up([[-18, 3], [15, 3], [15, 42.4], [11, 45], [0.6, 50.4], [-7.6, 58.6], [-12, 65], [-18, 65]]);
  const tail = ([[-3, 13, 3.4], [-4.4, 9.6, 3], [-3, 6.4, 2.6], [0, 4.8, 2.2], [3.4, 5.6, 1.8], [6, 8, 1.4], [7.4, 10.6, 1.1]] as const).map(([x, y, r]) => disc(x, y, r));
  const child = union(disc(0, 31, 3.5, 4.1), disc(-2.4, 33.8, 2.2), disc(1, 35, 2.4), disc(3, 32.6, 1.7), poly([[-1.4, 28], [1.4, 28], [1.8, 26], [5.4, 24.6], [3, 19], [0.4, 14], [-6, 13], [-5.4, 19], [-6.4, 24.4], [-1.8, 26]]), stroke([[4.4, 24], [9, 28], [9.4, 36]], 2.4), disc(9.6, 37.6, 1.7), stroke([[-5.2, 23.6], [-7.6, 18.6], [-1, 17.4]], 2), ...tail, poly([[6.6, 10], [4.6, 15.4], [8, 13.6], [11.6, 15.8], [9, 10]]));
  const marks = union(stroke([[-2.4, 31.2], [-0.8, 31.3]], 0.6), stroke([[0.8, 31.3], [2.4, 31.2]], 0.6), stroke([[-0.7, 28.9], [0.8, 28.9]], 0.5), stroke([[-6, 18.4], [-1, 19.4], [2.4, 18.6], [3.6, 20.6]], 0.6), ...[0, 1, 2].map((i) => stroke(arc(-4 + i * 1.6, 11 - i * 2.4, 2, 1.6, 200, 340, 4), 0.55)));
  // She wears a cloth over one shoulder, knotted at the hip.
  const wrap = put(union(poly([[-6.4, 12.4], [1.2, 13.6], [2, 17], [-1.6, 18.4], [-6, 17]]), poly([[-3.4, 17], [0.6, 17], [5.4, 24.4], [2.4, 26.4]]), poly([[0.4, 13.8], [3.4, 15.4], [5.6, 10.8], [3.4, 11.6], [2.4, 9.6]])), -5, 2, 1.04), WEAR: Stone = { base: mix(S.top, 0xffffff, 0.3), top: mix(S.top, 0xffffff, 0.6), line: S.line, dark: S.dark };
  for (const [q, s] of [['L', 1], ['R', -1]] as const) {
    extra(k, name, `side${q}`, 1.7, (c) => {
      if (!far(o, s)) c.at([0, 0, 0], [0, s * 90, 0], () => carve(c, (x, y) => wrap(-s * x, y), s > 0 ? [-8, 12, 14, 40] : [-14, 12, 8, 40], h - 2, h + 0.9, WEAR));
      flank(c, s, h - 7, h, wall, S, { panel, sink: 1.8, ground: S.dark }, far(o, s) ? undefined : put(child, -5, 2, 1.04), put(marks, -5, 2, 1.04));
      block(c, s * (h - 4), H - 5, zb - 1, 12, 5, 13, S);
    });
  }
  // Two more lean on the rim of the shell, chin on arm.
  extra(k, name, 'children', 1.4, (c) => { let i = 0; c.mirror(() => c.at([-R + 7.4, H + 17.2, zb + 6], [0, 16, -20], () => merchild(c, S, i++ ? [8, -4, 6] : [2, 30, -10]))); });
  return name;
};
/** King of Cups: a plain shell-like fan with rolled ends, arms like lotus pillars, on a slab the sea runs round. */
export const seaThrone: Seat = (k, name, o = {}) => {
  const S = o.stone ?? STONE.grey, w = o.w ?? 66;
  const fan: P2[] = [[-20, 0], [20, 0], [20, 58], [21.4, 68], [24, 74], [31, 79], ...arc(0, 78, 33, 20, 0, 180, 24).slice(1, -1), [-31, 79], [-24, 74], [-21.4, 68], [-20, 58]];
  throne(k, name, { w: w - 22, back: 98, rim: 0, arms: 0, thick: 7, base: [86, 9, 72], ...o, stone: S, outline: fan });
  extra(k, name, 'rolls', 1.6, (c) => {
    for (const s of [-1, 1]) {
      const sp = stroke(arc(0, 0, 1, 1, 90, 560, 26).map(([a, b], i) => [s * a * (1 + (4.6 * i) / 26), b * (1 + (4.6 * i) / 26)]), 0.7);
      c.at([s * 28.6, 77, -19], [90, 0, 0], () => c.plate([[-5, 6.4, 6.4], [5, 6.4, 6.4]], (x, y, z) => (y > 5 - E && sp(x, -z) < 0 ? S.line : Math.abs(y) > 5 - E ? S.base : S.top), { n: 14 }));
      c.at([s * (w / 2 - 6), 0, 11], 0, () => {
        block(c, 0, 0, 0, 13, 4, 13, S);
        c.plate([[4, 4.6, 4.6], [8, 3.4, 3.4], [30, 3.2, 3.2]], S.base, { n: 8, turn: 22.5 });
        // The cup, standing in a ring of petals.
        c.plate([[29, 3.4, 3.4], [33, 4.6, 4.6], [40, 6.2, 6.2], [45, 9, 9], [47, 9.2, 9.2]], (_x, y) => (y > 47 - E ? S.top : S.base), { n: 10, turn: 18 });
        petals(c, 30, 4, 12, 6, S, 6, 1);
      });
    }
  });
  return name;
};
/** Vine leaf, 9 wide, its stalk up; a bunch of grapes 8 tall. */
const LEAF = union(poly([[0, 2.4], [1.6, 4], [4.6, 3.4], [3.8, 1.2], [5, -1.2], [2.4, -1.6], [0, -5], [-2.4, -1.6], [-5, -1.2], [-3.8, 1.2], [-4.6, 3.4], [-1.6, 4]]), stroke([[0, 2], [0.6, 5.6]], 0.8));
const LEAF_VEINS = union(stroke([[0, 2.2], [0, -3]], 0.55), stroke([[0, 1.6], [2.8, 2.4]], 0.5), stroke([[0, 1.6], [-2.8, 2.4]], 0.5));
const GRAPES = union(...[[-3.5, 3], [0, 3.4], [3.5, 3], [-1.8, 0], [1.8, 0], [0, -3]].map(([x, y]) => disc(x, y, 1.5)), stroke([[0, 4.6], [0, 7]], 0.8), stroke([[-3.5, 4.8], [3.5, 4.8]], 0.7));
// The orchard of the Queen of Pentacles. All flat stone is cut from planes; cells are spent on the child's head alone.
/** Fruit turned from rows of [height, radius] that stands half out of the wall, its stalk up. */
const FRUIT = {
  pear: [[-5.2, 1], [-4.6, 3], [-2.6, 4.2], [-0.2, 3.9], [2, 2.7], [4.2, 1.9], [5.8, 1.6], [6.5, 0.5]], apple: [[-3.9, 1.1], [-3.2, 3.1], [-1, 4.4], [1.4, 4.5], [3.1, 3.3], [3.5, 1.2]], cherry: [[-1.9, 0.5], [-1.2, 1.7], [0.3, 2], [1.6, 1.3], [2, 0.3]],
} satisfies Record<string, P2[]>;
type Growth = readonly [kind: keyof typeof FRUIT | 'leaf' | 'vine' | 'grapes' | 'rose', x: number, y: number, z: number, turn: number, size: number];
/** The third tone, for leaves and hair: behind the fruit, before the ground. */
const deep = (T: Stone): number => mix(T.base, T.line, 0.36);
/** Draws them on a wall that faces +z. `T` = its tones; every piece has a dark line behind it, so that what overlaps stays apart. */
const growth = (c: Clay, all: readonly Growth[], T: Stone): void => {
  const half = (rows: readonly P2[], n: number, grow: number, round: number, z: number, col: number) => { const P = (i: number, j: number): V3 => { const a = (i / n - 0.5) * Math.PI, y = rows[j][0]; return [Math.sin(a) * (rows[j][1] + grow), y + (grow && Math.sign(y) * grow * (j === 0 || j === rows.length - 1 ? 1 : 0.4)), z + Math.cos(a) * rows[j][1] * round]; }; for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n; i++) kite(c, P(i, j), P(i + 1, j), P(i, j + 1), P(i + 1, j + 1), col); };
  const berry = (r: number, col: number) => half([[-r, 0.2], [-r * 0.5, r * 0.88], [r * 0.5, r * 0.88], [r, 0.2]] as const, 4, 0, 0.8, 0, col);
  for (const [kind, x, y, z, turn, size] of all) c.at([x, y, kind === 'leaf' || kind === 'vine' ? z : z + 1.1], [0, 0, -turn], () => {
    if (kind === 'leaf' || kind === 'vine') { const v = kind === 'vine'; leaf(c, grow([0, 0, 0.6], [0, 1, 0.07], [0, 0, 1]), SHAPE[kind], 9, deep(T), { edge: T.dark, line: 0.8, vein: T.line, wide: v ? 0.95 : 1.15, fold: v ? 0.07 : 0.24, droop: 0.12 }); return; }
    if (kind === 'grapes') { for (const [i, w] of [3, 4, 3, 2, 1].entries()) for (let m = 0; m < w; m++) c.at([(m - (w - 1) / 2) * 2.5, 4.4 - i * 2.2, 1 + (m % 2) * 0.4 - i * 0.1], 0, () => { berry(1.55, (i + m) % 3 ? T.base : T.top); }); return; }
    if (kind === 'rose') { for (const [n, r, lift, col] of [[5, 4.4, 0.4, T.base], [5, 2.8, 1.2, T.top], [3, 1.5, 1.8, T.base]] as const) for (let i = 0; i < n; i++) { const a = (i / n) * 360 + r * 20; c.at([0, 0, lift], [0, 0, a], () => leaf(c, grow([0, 0, 0], [0, 1, 0.16], [0, 0, 1]), SHAPE.petal, r, col, { edge: T.dark, line: 0.5, wide: 1.35, fold: 0.1, droop: 0.05 })); } return; }
    half(FRUIT[kind], 6, 0.8, 0, -0.2, T.dark); half(FRUIT[kind], 6, 0, 0.8, 0, T.base);
    if (kind !== 'cherry') { const top = FRUIT[kind][FRUIT[kind].length - 1][0]; kite(c, [-0.5, top - 0.6, 1.4], [0.5, top - 0.6, 1.4], [0.9, top + 2.6, 1.6], [1.8, top + 2.4, 1.6], T.line); }
    // One light plane, where the cutter let the stone shine.
    if (kind === 'pear') kite(c, [-2.6, -3.2, 2.85], [-1.1, -3.4, 3.35], [-2.3, -0.4, 2.8], [-1.2, 0.2, 3.15], T.top); if (kind === 'apple') kite(c, [-2.9, -0.6, 2.9], [-1.2, -0.8, 3.55], [-2.4, 1.6, 3.05], [-1.2, 1.8, 3.45], T.top);
  }, size);
};
/** The child that looks after it: round cheeks, eyes shut, curls all round. 14 wide, 15 high, its middle at the origin. */
const cherub = (c: Clay, T: Stone): void => {
  const skin = mix(T.base, T.top, 0.75), hair = deep(T), line = (p: readonly V3[], r: number, col: number) => c.tube(p, r, col);
  c.plate([[-5.8, 1.3, 1.6, 0, 1.6], [-4.6, 3, 2.8, 0, 1], [-1.8, 5, 4], [1.4, 5, 4.4], [4.6, 3.9, 3.8], [6, 2.2, 2.6]], skin, { n: 16 });
  c.soft(1.4, () => { c.mirror(() => c.ball(2.9, -1.9, 2.4, [2, 1.8, 1.8], skin)); c.ball(0, -0.6, 4.4, [0.95, 0.9, 1], skin); });
  // A thick wreath of curls, each with its own turn cut in.
  const curl = (x: number, y: number, z: number, q: number) => { c.ball(x, y, z, [q, q, q * 0.95], hair); c.tint(() => c.tube([[x - q * 0.42, y - q * 0.1, z + q], [x, y + q * 0.42, z + q], [x + q * 0.42, y, z + q], [x + q * 0.05, y - q * 0.3, z + q]], 0.36, T.line)); };
  for (let i = 0; i < 10; i++) { const a = ((i / 9 - 0.5) * 226 * Math.PI) / 180; curl(Math.sin(a) * 5.7, 1 + Math.cos(a) * 5.4, 1.4, i % 2 ? 1.9 : 2.15); }
  for (const [x, y, q] of [[-2.4, 5, 1.7], [0.6, 5.2, 1.8], [3.1, 4.4, 1.5]] as const) curl(x, y, 3, q);
  c.mirror(() => { line([[1.1, 0.8, 4.3], [2, 0.2, 4.25], [3, 0.3, 3.75], [3.8, 1, 3.1]], 0.42, T.dark); line([[1.2, 2.5, 4.1], [2.5, 2.9, 3.7], [3.7, 2.5, 3.1]], 0.3, T.line); });
  line([[-1, -2.7, 3.7], [0, -3.05, 3.8], [1, -2.7, 3.7]], 0.4, T.dark);
};
/** Its wings, folded under the chin: long feathers behind, short ones over them. */
const wings = (c: Clay, T: Stone): void => { for (const s of [1, -1]) for (const [row, n, l, col] of [[0, 4, 12.6, T.base], [1, 3, 7.6, T.top]] as const) for (let i = 0; i < n; i++) { const a = (12 - i * 19) / 57.3; leaf(c, grow([s * (0.8 + i * 0.3), -6.2 - i * 0.5, 1 + row * 1.6 - i * 0.5], [s * Math.cos(a), Math.sin(a), 0.08], [0, 0, 1]), SHAPE.petal, l - i * 1.5, col, { edge: T.dark, line: 0.6, wide: 0.66, fold: 0.12, droop: 0.06 }); } };
/** Queen of Pentacles: a round-headed back, 52 wide and 112 high, full of fruit about a sleeping cherub; sweeping arms that end in goats' heads, a pear on each flank. Takes w, d, seat, seatW, base, stone, near. */
export const orchardThrone: Seat = (k, name, o = {}) => {
  const S = o.stone ?? STONE.mauve, w = o.w ?? 64, h = w / 2, d = o.d ?? 32, seat = o.seat ?? 36, sw = o.seatW ?? w - 17, zf = -d / 2, zb = zf - 10, W = 26, Y0 = 84, R = 28;
  // On the relief the stone is a little nearer to its shadow: it must not outshine who sits before it.
  const T: Stone = { base: mix(S.base, S.line, 0.12), top: mix(S.base, S.top, 0.55), line: S.line, dark: S.dark }, field = mix(S.dark, S.line, 0.18);
  k.pivot(name, node(o)); k.pivot(`${name}.floor`, { parent: name, at: [0, o.base?.[1] ?? 0, 0] }); k.pivot(`${name}.seat`, { parent: `${name}.floor`, at: [0, seat + 6, zf + 9] });
  for (const [q, s] of [['L', 1], ['R', -1]] as const) k.pivot(`${name}.hand${q}`, { parent: `${name}.floor`, at: [s * (h - 5.5), seat, d / 2] });
  /** The outline of the back, `e` inside its edge: up her right, over the arch, down her left. */
  const line = (e: number): P2[] => [[-W + e, 0], ...arc(0, Y0, W - e, R - e, 180, 0, 24), [W - e, 0]];
  const strip = (c: Clay, a: readonly P2[], za: number, b: readonly P2[], z: number, col: number) => { for (let i = 0; i < a.length - 1; i++) kite(c, [a[i][0], a[i][1], za], [a[i + 1][0], a[i + 1][1], za], [b[i][0], b[i][1], z], [b[i + 1][0], b[i + 1][1], z], col); };
  const fill = (c: Clay, a: readonly P2[], z: number, col: number) => { for (let i = 0, j = a.length - 1; i < j - 1; i++, j--) kite(c, [a[i][0], a[i][1], z], [a[j][0], a[j][1], z], [a[i + 1][0], a[i + 1][1], z], [a[j - 1][0], a[j - 1][1], z], col); };
  const sunk = zf - 1.8;
  extra(k, name, 'back', 2, (c) => {
    strip(c, line(0), zb, line(0), zf, S.base); fill(c, line(0), zb, S.base);
    // Its frame: a light edge, a broad band, a groove, a thin bead.
    for (const [a, b, col] of [[0, 0.8, S.top], [0.8, 2.5, S.base], [2.5, 3, S.line], [3, 3.9, S.top]] as const) strip(c, line(a), zf, line(b), zf, col);
    strip(c, line(3.9), zf, line(4.3), sunk, S.line); fill(c, line(4.3), sunk, field);
    // The rail between the arch and the field, with a row of beads.
    const X = W - 4; for (const [y0, y1, z0, z1, col] of [[79.4, 80, sunk, zf, S.line], [80, 81, zf, zf, S.top], [81, 84, zf, zf - 0.6, field], [84, 85, zf, zf, S.top], [85, 85.6, zf, sunk, S.base]] as const) kite(c, [-X, y0, z0], [X, y0, z0], [-X, y1, z1], [X, y1, z1], col);
    for (let i = 0; i < 15; i++) { const x = (i - 7) * 2.9; kite(c, [x - 0.8, 82.5, zf], [x, 81.6, zf], [x, 83.4, zf], [x + 0.8, 82.5, zf], S.top); }
  });
  const both = (all: readonly Growth[]): Growth[] => all.flatMap((q) => [q, [q[0], -q[1], q[2], q[3], -q[4], q[5]] as Growth]);
  extra(k, name, 'fruit', 2, (c) => {
    c.at([0, 0, sunk + 0.4], 0, () => growth(c, both([
      ['leaf', 5.6, 102, 0, 34, 0.8], ['leaf', 9.6, 99.6, 0.3, 62, 0.86], ['leaf', 5, 90.4, 0, 100, 0.72], ['vine', 17.4, 91.4, 0.2, 10, 0.8], ['pear', 13.8, 94.8, 0.6, -14, 0.74], ['cherry', 8.6, 104.4, 0.4, 0, 0.8], ['cherry', 19.8, 88, 0.6, 0, 0.9], ['apple', 14.6, 88.6, 0.6, -10, 0.56], ['cherry', 10.4, 87.4, 0.8, 0, 0.8],
      // Down the field: two vines heavy with it.
      ['vine', 8, 75, 0, -50, 0.95], ['vine', 17.4, 72.6, 0, 130, 0.9], ['leaf', 5, 66, 0, 200, 0.9], ['apple', 14.6, 72.4, 0.6, 12, 1.02], ['cherry', 7.6, 72.6, 0.6, 0, 1], ['cherry', 19.6, 65, 0.6, 0, 0.9],
      ['leaf', 18.6, 59.6, 0, 20, 0.9], ['vine', 5.6, 57, 0, -70, 0.9], ['pear', 13, 57.6, 0.6, -24, 1.05], ['leaf', 8, 49.6, 0, 215, 0.9], ['cherry', 19.4, 51.6, 0.6, 0, 1], ['vine', 18, 46, 0, 120, 0.8], ['grapes', 13.8, 43.6, 0.6, 0, 0.94],
    ]), T));
    c.at([0, 0, sunk + 0.5], 0, () => { for (const s of [1, -1]) stem(c, [[s * 3, 38, 0], [s * 8.6, 47, 0.3], [s * 6.4, 60, 0], [s * 9.4, 70, 0.3], [s * 6, 78, 0]], [0.9, 0.8, 0.8, 0.7, 0.5], T.line, { n: 4, steps: 2 }); growth(c, [['vine', 0, 72, 0, 0, 1], ['rose', 0, 64, 0.4, 0, 1.1], ['vine', 0, 54, 0, 180, 1], ['grapes', 0, 50, 0.5, 0, 0.9]], T); });
    c.at([0, 98, sunk], 0, () => wings(c, T));
  }, { turn: -0.1 });
  extra(k, name, 'child', 2.3, (c) => cherub(c, T), { at: [0, 99.6, sunk + 1.6], rot: [5, 0, -5] });
  extra(k, name, 'bench', 2, (c) => {
    const F = d / 2; c.slab([-sw / 2 + 1.5, 0, zf], [sw / 2 - 1.5, seat - 5, F - 3], [1, 1, 1], () => S.base); c.slab([-sw / 2, seat - 5, zf], [sw / 2, seat, F], [1, 1, 1], (_x, y) => (y > seat - 0.1 ? S.top : S.base));
    kite(c, [-sw / 2, seat - 0.8, F + 0.1], [sw / 2, seat - 0.8, F + 0.1], [-sw / 2, seat, F + 0.1], [sw / 2, seat, F + 0.1], S.top);
    c.at([0, 0, F - 2.7], 0, () => { for (const s of [1, -1]) { const X = (a: number) => s * a; kite(c, [X(4), 4, 0], [X(20.6), 4, 0], [X(4), seat - 8, 0], [X(20.6), seat - 8, 0], field); } growth(c, both([['vine', 9, 20, 0.2, -60, 0.8], ['leaf', 17, 9, 0.2, 150, 0.8], ['apple', 15.4, 21.4, 0.4, 14, 0.86], ['pear', 11.6, 11.4, 0.4, -20, 0.86]]), T); });
    if (o.base) { const [bw, bh, bd] = o.base, P = o.plinth ?? S, z = d / 2 + (o.step ?? 22); c.slab([-bw / 2, -bh, z - bd], [bw / 2, 0, z], [1, 1, 1], (_x, y) => (y > -0.1 ? P.top : P.base)); }
  });
  // The flanks: a panel under the sweep of the arm, the edge of which is fluted, and a grooved post before it.
  const sweep: P2[] = [[-17, 72], [-15, 69.4], [-13, 66], [-10.6, 60], [-8, 55], [-3.4, 50.4], [2, 47], [7, 44.6], [12, 43], [18, 41]], over = (z: number) => { let i = 0; while (i < sweep.length - 2 && z > sweep[i + 1][0]) i++; const [a, b] = [sweep[i], sweep[i + 1]]; return a[1] + ((b[1] - a[1]) * (z - a[0])) / (b[0] - a[0]); };
  for (const [q, s] of [['L', 1], ['R', -1]] as const) extra(k, name, `side${q}`, 1.8, (c) => {
    // Drawn in z, y; x runs outward.
    const P = (z: number, y: number, x: number): V3 => [s * x, y, z], quad = (z0: number, z1: number, a0: number, a1: number, b0: number, b1: number, x: number, col: number) => kite(c, P(z0, a0, x), P(z1, a1, x), P(z0, b0, x), P(z1, b1, x), col), i0 = h - 9, y1 = 33.4;
    for (let i = 0; i < sweep.length - 1; i++) { const [a, b] = [sweep[i], sweep[i + 1]]; quad(a[0], b[0], y1, y1, a[1], b[1], h, S.base); quad(a[0], b[0], 0, 0, a[1], b[1], i0, S.base); kite(c, P(a[0], a[1], i0), P(b[0], b[1], i0), P(a[0], a[1], h), P(b[0], b[1], h), S.top); quad(a[0], b[0], a[1] - 2.2, b[1] - 2.2, a[1], b[1], h + 0.15, S.top); }
    quad(-17, -12, 0, 0, y1, y1, h, S.base); quad(13, 18, 0, 0, y1, y1, h, S.base); quad(-12, 13, 0, 0, 5, 5, h, S.base); quad(-12, 13, 5, 5, y1, y1, h - 1.8, field);
    for (const [z0, z1, a, b] of [[-12, -11.6, 5, y1], [13, 12.6, 5, y1]] as const) kite(c, P(z0, a, h), P(z1, a, h - 1.8), P(z0, b, h), P(z1, b, h - 1.8), S.line); kite(c, P(-12, 5, h), P(13, 5, h), P(-12, 5.5, h - 1.8), P(13, 5.5, h - 1.8), S.top); kite(c, P(-12, y1, h), P(13, y1, h), P(-12, y1, h - 1.8), P(13, y1, h - 1.8), S.line);
    for (const [z0, z1, a, b] of [[-13.4, -12.7, 4, y1 + 1], [13.7, 14.4, 4, y1 + 1], [-13.4, 14.4, 3.6, 4.3], [-13.4, 14.4, y1 + 0.7, y1 + 1.4]] as const) quad(z0, z1, a, a, b, b, h + 0.15, S.top);
    for (let i = 0; i < 17; i++) { const z = -14.4 + i * 1.75, t = over(z) - 3.2, l = Math.min(3.2 + 5 * Math.max(0, (3 - i) / 3), t - y1 - 2.6); if (l > 1) kite(c, P(z - 0.9, t - l, h + 0.15), P(z - 0.3, t - l, h + 0.15), P(z, t, h + 0.15), P(z + 0.75, t, h + 0.15), S.line); }
    const N = 18; kite(c, P(N, 0, i0), P(N, 0, h), P(N, 41, i0), P(N, 41, h), S.base); kite(c, P(-17, 0, i0), P(-17, 0, h), P(-17, 72, i0), P(-17, 72, h), S.base); kite(c, P(N + 0.1, 0, h - 0.7), P(N + 0.1, 0, h), P(N + 0.1, 41, h - 0.7), P(N + 0.1, 41, h), S.top);
    for (let i = 0; i < 9; i++) kite(c, P(N + 0.1, 3 + i * 2.7, i0 + 1), P(N + 0.1, 2.6 + i * 2.7, h - 1.4), P(N + 0.1, 3.7 + i * 2.7, i0 + 1), P(N + 0.1, 3.3 + i * 2.7, h - 1.4), S.line);
    if (!far(o, s)) c.at([s * (h - 1.6), 0, 0], [0, s * 90, 0], () => growth(c, ([['vine', 1.6, 20.4, 0, 44, 1.5], ['vine', -4, 14, 0, -118, 1.15], ['leaf', -2.6, 25, 0.1, -8, 0.9], ['leaf', 4.6, 8.4, 0, 98, 0.9], ['grapes', -7.4, 11.4, 0.3, -8, 0.98], ['apple', -7, 26.4, 0.5, -16, 0.92], ['cherry', 9.6, 20, 0.5, 0, 1.05], ['cherry', 10, 15.6, 0.3, 0, 0.9], ['pear', 2.4, 13.8, 0.9, -48, 1.36]] as const).map(([n, x, y, z, a, m]): Growth => [n, -s * x, y, z, -s * a, m]), T));
    c.at([s * (h - 4.5), 40, 15.6], [16, 0, 0], () => goatHead(c, S), 1.05);
  });
  return name;
};
/** King of Pentacles: black stone; two bulls on the shoulders of the back, two more carved on the arm posts. */
export const bullThrone: Seat = (k, name, o = {}) => {
  const S = o.stone ?? STONE.black, tan = { base: 0xb58d58, top: 0xd6b27a, line: 0x6e4c3a, dark: 0x33283c }, grey = STONE.grey, w = o.w ?? 74;
  const line: P2[] = [[-29, 0], [29, 0], [29, 95], [16, 95], ...arc(0, 95, 15, 8, 0, -180, 12), [-16, 95], [-29, 95]];
  throne(k, name, { w: w - 22, backW: 58, back: 95, rim: 2.4, sink: 1.4, thick: 11, arms: 0, ...o, stone: S, outline: line });
  extra(k, name, 'vines', 1.6, (c) => carve(c, union(...[-1, 1].flatMap((s) => [put(GRAPES, s * 21.4, 76, 1.3), put(LEAF, s * 12, 80, 0.9, s * 30), put(LEAF, s * 21.4, 58, 1, s * -20)])), [-28, 40, 28, 92], -18, -16.2, { ...tan, top: tan.base }, union(...[-1, 1].flatMap((s) => [put(LEAF_VEINS, s * 12, 80, 0.9, s * 30), put(LEAF_VEINS, s * 21.4, 58, 1, s * -20)]))));
  for (const [q, s] of [['L', 1], ['R', -1]] as const) {
    extra(k, name, `bull${q}`, 2.2, (c) => c.at([s * 21.8, 101, -17.4], [8, s * 10, 0], () => bullHead(c, tan), 1.12));
    extra(k, name, `post${q}`, 2.2, (c) => c.at([s * (w / 2 - 8.5), 0, 5], 0, () => {
      c.plate([[0, 7, 13], [41, 8.6, 15]], S.base, { n: 4, turn: 0, r: 0 });
      block(c, 0, 41, 0, 20, 4, 33, S);
      const mask0 = union(poly([[-4.4, 5], [4.4, 5], [5, 1], [2.4, -2], [1.6, -8], [-1.6, -8], [-2.4, -2], [-5, 1]]), ...[-1, 1].flatMap((t) => [stroke([[t * 3.6, 4.6], [t * 7, 5.4], [t * 7.4, 9.6]], 1.8), stroke([[t * 4.6, 2.6], [t * 7.6, 1.4]], 1.7)]));
      const mask = put(mask0, 0, 0, 0.9);
      c.at([0, 26, 13.6], [-2.4, 0, 0], () => carve(c, mask, [-9, -9, 9, 12], -1, 1.6, grey, put(union(...[-1, 1].flatMap((t) => [stroke([[t * 1.6, 0.4], [t * 3.6, 1.6]], 1.1), disc(t * 0.9, -6.4, 0.6)])), 0, 0, 0.9)));
    }));
  }
  return name;
};
/** The Empress (major-03): a stone couch heaped with cushions, a red cloth thrown over it, and the heart with the sign of Venus leaning at its foot. */
export const empressCouch: Seat = (k, name, o = {}) => {
  const S = o.stone ?? STONE.grey, red = 0xe0522c, deep = 0xb23326, Y = { base: 0x7a6a34, top: 0xe6c94e, line: 0x3c3226, dark: 0x3c3226 };
  k.pivot(name, node(o)); k.pivot(`${name}.floor`, { parent: name });
  extra(k, name, 'stone', 2, (c) => { block(c, -18, 0, 0, 92, 24, 38, S); block(c, -18, 24, 0, 97, 6, 43, S); });
  extra(k, name, 'pad', 2, (c) => c.box(-12, 33, 0, 82, 7, 40, 2.6, deep));
  // A great square cushion in yellow net, a plain red one at her back, and a bolster with a tassel.
  const pillow = (w: number, h: number, d: number, col: Paint) => (c: Clay) => c.shape([-w, -h, -d, w, h, d], (x, y, z) => { const e = Math.max(Math.abs(x) / w, Math.abs(y) / h); return Math.max((e - 1) * Math.min(w, h), Math.abs(z) - 0.8 - (d - 0.8) * Math.sqrt(Math.max(0, 1 - e * e))) * 0.6; }, col);
  extra(k, name, 'net', 1.5, (c) => pillow(18, 19, 7, (x, y, z) => { if (z < 0) return Y.base; const u = (((x + y) / 11) % 1 + 1) % 1, v = (((x - y) / 11) % 1 + 1) % 1; return Math.min(u, v) < 0.11 || Math.hypot(u - 0.55, v - 0.55) < 0.17 ? Y.top : Y.base; })(c), { at: [-47, 53, -7], rot: [-14, 8, 13] });
  extra(k, name, 'back', 1.4, (c) => pillow(25, 24, 8, deep)(c), { at: [-22, 57, -16], rot: [-14, 6, 6] });
  extra(k, name, 'bolster', 2, (c) => c.at([-49, 42.4, 9], [90, 0, 0], () => { c.plate([[-14, 5.6, 5.6], [-12, 7, 7], [12, 7, 7], [14, 5.6, 5.6]], (x, y, z) => (y > 11 && Math.abs((((Math.atan2(x, z) / 6.2832) * 8) % 1 + 1) % 1 - 0.5) < 0.07 && Math.hypot(x, z) > 2.4 ? 0x7e2030 : red), { n: 14 }); c.at([0, 14, 0], 0, () => { c.plate([[0, 1.6, 1.6], [1.4, 1, 1]], 0x7e2030, { n: 8 }); }); }));
  extra(k, name, 'tassel', 2, (c) => { c.limb([-49, 42, 24], [-49, 35, 24.4], 0.6, 0.6, 0x7e2030); c.plate([[25, 2.2, 1.6, -49, 24.6], [32, 1.4, 1.2, -49, 24.4], [35, 1.8, 1.6, -49, 24.4]], 0x7e2030, { n: 6 }); });
  // The cloth: up over the cushions behind her, down across the seat and over the edge to the ground, in one long S.
  const spine: V3[] = [[-50, 58, -26], [-43, 85, -18], [-34, 75, -5.4], [-29, 58, 1], [-22, 43.4, 5], [-17, 38, 12], [-13, 36.6, 22], [-9, 27, 24], [-6, 2, 26]];
  extra(k, name, 'cloth', 0.8, (c) => c.sheet(facet((u, v) => {
    const P = curve(spine, v * 8), a = u - 0.5, down = Math.max(0, (v - 0.74) / 0.26), lie = 1 - down;
    return [P[0] + a * (30 - 14 * Math.min(1, v * 1.5)) + a * 5 * Math.sin(v * 3), P[1] + a * 13 * lie * Math.min(1, v * 5), P[2] - a * 4 * lie + (0.7 + 1.1 * down) * (Math.round(u * 8) & 1 ? 1 : -1)];
  }, 8, 10), 1.6, (u, v, side) => (side > 0 ? deep : u < 0.05 || u > 0.95 ? 0x8c2430 : (u > 0.16 && u < 0.3) || (u > 0.72 && u < 0.86) ? (Math.floor(v * 34) & 1 ? 0x8c2430 : 0x6e2030) : 0xd8462c)), { turn: 0.35 });
  // The heart.
  const V = 0.98, heart = poly([[0, -14], [6.6, -5.6], [10.6, 2], [11, 7], [8.6, 11.4], [4.4, 12.6], [0.6, 10], [-0.6, 10], [-4.4, 12.6], [-8.6, 11.4], [-11, 7], [-10.6, 2], [-6.6, -5.6]]), sign = union(stroke([[0, 0], [0, -8.6]], 1), stroke([[-3.2, -5], [3.2, -5]], 1)), ring = disc(0, 3.6, 4.4), green = disc(0, 3.6, 3.4);
  extra(k, name, 'heart', 2.4, (c) => c.at([-24, 14.4, 32], [-14, 0, 5], () => c.shape([-12 * V, -15 * V, -1.8, 12 * V, 13.4 * V, 1.8], (X, Y, z) => { const d = heart(X / V, Y / V) * V; return Math.max(d, Math.abs(z) - 1.8 - Math.min(0, d + 2) * 0.12) * 0.9; }, (X, Y, z) => ((x, y) => (z > 0 && green(x, y) < 0 ? 0x9ccc5a : z > 0 && (ring(x, y) < 0 || sign(x, y) < 0) ? S.dark : heart(x, y) > -0.9 ? S.top : S.base))(X / V, Y / V))));
  k.pivot(`${name}.seat`, { parent: `${name}.floor`, at: [6, 42.5, -6] });
  return name;
};

// ================================================================= studios
const room = (sky: number, land: number, build: (k: Kit) => void) => defineScene({ loop: 4, build(k) {
  k.sky({ stops: [[-0.2, mix(sky, 0xffffff, 0.4)], [0.05, mix(sky, 0xffffff, 0.25)], [0.5, sky]] });
  k.light({ dir: [-0.6, 0.66, 0.46], tones: 'day', ink: 0.55, area: { r: 280, at: [0, 130, 0] } });
  k.land({ rect: [-500, -400, 500, 400], color: land });
  // As big as they stand on the cards.
  k.pivot('card', { scale: 2.2 });
  build(k);
}, audio: { layers: [] } });
const show = (f: Seat, sky: number, land: number, o: ThroneOpts = {}) => room(sky, land, (k) => { f(k, 't', { parent: 'card', ...o }); });
const sit = (f: Seat, sky: number, land: number, o: ThroneOpts = {}) => room(sky, land, (k) => { f(k, 't', { parent: 'card', ...o }); person(k, 'p', POSES.sit, { parent: 't.seat', seated: true, top: { color: 0x9c3350 }, skirt: { color: 0x9c3350, len: 56 } }); });
export const heads = room(0x9fd0e2, 0xc9b06a, (k) => { [bullHead, ramHead, goatHead, merchild].forEach((f, i) => k.clay(`h${i}`, { parent: 'card', at: [-42 + i * 28, 26, 0], res: 2.2, soft: 0.5 }, (c) => f(c, [{ base: 0xb58d58, top: 0xd6b27a, line: 0x6e4c3a, dark: 0x33283c }, STONE.grey, STONE.rose, STONE.rose][i]))); });
export const studio = show(throne, 0xe88a50, 0xd9a860, { base: [96, 9, 78] });
export const major04 = show(emperorThrone, 0xe88a50, 0xd9a860);
export const major04b = sit(emperorThrone, 0xe88a50, 0xd9a860);
export const major05b = sit(hierophantThrone, 0xc9c0c0, 0xa84038);
export const cups13b = sit(shellThrone, 0x9ed2e6, 0xead06a, { near: -1 });
export const wands13 = show(lionThrone, 0x9fd0e2, 0xead06a);
export const wands14 = show(salamanderThrone, 0x9fd0e2, 0xd58a50);
export const swords13 = show(butterflyThrone, 0x86c4e4, 0xd98a4c, { near: -1 });
export const swords14 = show(swordThrone, 0x9ed2e6, 0x9aa85a);
export const major05 = show(hierophantThrone, 0xc9c0c0, 0xa84038);
export const major11 = show(justiceSeat, 0xf0dc58, 0xbdb0b2);
export const cups13 = show(shellThrone, 0x9ed2e6, 0xead06a, { near: -1 });
export const cups14 = show(seaThrone, 0xd8cec8, 0x6ba6bc);
export const pentacles13 = show(orchardThrone, 0xf2dc54, 0xd98a4c, { near: -1 });
export const pentacles14 = show(bullThrone, 0xf2dc54, 0x7a9a50);
export const major03 = show(empressCouch, 0xf2dc54, 0xe2c04e);
