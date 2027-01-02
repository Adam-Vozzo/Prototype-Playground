import { Rng, clamp, lerp } from './rng';
import type { PlaceId } from './types';

/**
 * The road's line, directed. A leg is three or four chapters; each plays one or two phrases, and a phrase is a run-up and then a bend you can see coming,
 * so there's always somewhere the road seems to be going, and something can stand there (turnsOf() in world/places/touge-bends.ts finds those spots).
 */

/** Metres straight, metres of bend, how tight (1 = the place's tightest), and which way: the phrase's own (1) or back (-1). */
type Beat = readonly [run: number, bend: number, tight: number, way: 1 | -1];
/** What the height does as the first bend begins: over a crest and there it is, or down through a dip with the road standing up in front of you. */
type Swell = 'crest' | 'dip' | null;
interface Phrase { name: string; beats: readonly Beat[]; swell: Swell; /** By the sea: its first bend always goes out towards the water (1), so land lies ahead for a village to stand on, or always back in (-1). */ sea?: 1 | -1 }

/** Tightest corner each place may have, as a radius in metres, and how hilly it is. */
const SHAPE: Record<PlaceId, { radius: number; /** No bend, no crest, nothing new: never for longer than this. About seven seconds. */ patience: number; /** Metres it takes to wind on at most. */ ease: number; /** About how long a chapter is. */ chapter: number; /** A crest's height, and metres from its foot to its top. */ swell: [number, number] }> = {
  bayshore: { radius: 420, patience: 420, ease: 130, chapter: 1150, swell: [7, 290] },
  inner: { radius: 135, patience: 300, ease: 62, chapter: 900, swell: [4.2, 170] },
  touge: { radius: 42, patience: 170, ease: 34, chapter: 700, swell: [6, 130] },
  coast: { radius: 150, patience: 340, ease: 72, chapter: 900, swell: [6.5, 210] },
};
const PHRASES: Record<PlaceId, readonly Phrase[]> = {
  bayshore: [
    { name: 'sweep', beats: [[60, 640, 0.52, 1], [30, 360, 0.58, -1]], swell: null }, // one side closes and the other opens, for as long as it lasts
    { name: 'reveal', beats: [[210, 480, 0.72, 1]], swell: 'crest' },
    { name: 'duel', beats: [[400, 420, 0.8, 1]], swell: null },
    { name: 'thread', beats: [[70, 380, 0.66, 1], [20, 400, 0.66, -1]], swell: 'dip' },
  ],
  inner: [
    { name: 'thread', beats: [[45, 155, 0.7, 1], [15, 155, 0.68, -1]], swell: 'dip' },
    { name: 'curl', beats: [[50, 330, 0.44, 1]], swell: null },
    { name: 'reveal', beats: [[110, 215, 0.67, 1]], swell: 'crest' },
    { name: 'duel', beats: [[240, 185, 0.72, 1]], swell: null },
  ],
  touge: [
    { name: 'hairpins', beats: [[65, 88, 0.8, 1], [40, 88, 0.77, -1]], swell: null },
    { name: 'ledge', beats: [[40, 230, 0.27, 1], [20, 90, 0.62, -1]], swell: 'crest' },
    { name: 'thread', beats: [[35, 80, 0.62, 1], [10, 80, 0.62, -1], [10, 80, 0.62, 1]], swell: 'dip' },
    { name: 'duel', beats: [[150, 94, 0.76, 1]], swell: null },
  ],
  coast: [
    { name: 'sweep', beats: [[50, 460, 0.36, 1]], swell: null, sea: 1 },
    { name: 'headland', beats: [[130, 270, 0.62, 1]], swell: 'crest', sea: -1 },
    { name: 'bay', beats: [[200, 360, 0.42, 1], [40, 170, 0.66, -1]], swell: null, sea: 1 }, // round the back of the bay, the village on its far shore
    { name: 'thread', beats: [[70, 180, 0.74, 1], [25, 190, 0.7, -1]], swell: 'dip' },
    { name: 'duel', beats: [[280, 200, 0.8, 1]], swell: null, sea: 1 },
  ],
};

export interface Line {
  /** `ease`: the part of its length it takes to wind on, and again to wind off. */
  bends: { s: number; len: number; k: number; ease: number }[];
  /** Hills on top of the lie of the land: height at the middle, and metres from there to where it's level again. */
  swells: { s: number; h: number; reach: number }[];
  /** Three or four. `side` is the one its longest bend turns to: the inside, which closes in on you, while the other one opens. */
  chapters: { from: number; to: number; side: -1 | 1; name: string }[];
}

/** How far along a branch has to keep to its own side of the fork, and by how much (radians) at least. */
const APART = { until: 1250, by: 0.1, most: 1.9 };
/** From `from` to `to`, starting out already turned by `turned` radians. `last` is the way the road bent before; `sea` the side the water is on, for a coast.
 * A branch never turns back towards its twin while that can still be seen: they'd cross, one in the other's air. */
export function compose(rng: Rng, place: PlaceId, twist: number, from: number, to: number, turned: number, last: number, sea: -1 | 1 = 1, /** For a branch at a fork: which way the other one isn't. */ away = 0): Line {
  const P = SHAPE[place], out: Line = { bends: [], swells: [], chapters: [] }, order = rng.shuffle([...PHRASES[place]]);
  // Never two long straights in a row, and a leg doesn't open on one: there's already one at the join.
  if (order[0]!.name === 'duel') order.push(order.shift()!);
  let s = from, n = 0; const share = (to - from) / Math.round(clamp((to - from) / P.chapter, 1, 4)); let longest = 0;
  while (s < to - 60) {
    const phrase = order[n % order.length]!, begin = s; let side = (rng.chance(0.75) ? -last : last) as -1 | 1; if (phrase.sea) side = (sea * phrase.sea) as -1 | 1;
    // Don't let the road curl back over itself.
    const swing = (w: number): number => phrase.beats.reduce((a, [, len, t, way]) => a + (w * way * (len - Math.min(len * 0.36, P.ease)) * t) / P.radius, turned);
    if (Math.abs(swing(side)) > 1.2 && Math.abs(swing(-side)) < Math.abs(swing(side))) side = -side as -1 | 1;
    if (away && begin < APART.until) {
      const least = (w: number): number => { let a = turned, m = 9; for (const [, len, t, way] of phrase.beats) m = Math.min(m, (a += (w * way * (len - Math.min(len * 0.36, P.ease)) * t) / P.radius) * away); return m; };
      if (least(side) < APART.by && least(-side) > least(side)) side = -side as -1 | 1;
    }
    if (!n || begin - out.chapters.at(-1)!.from > share * 0.85 && to - begin > share * 0.5) { if (n) out.chapters.at(-1)!.to = begin; out.chapters.push({ from: n ? begin : 0, to: Infinity, side, name: phrase.name }); longest = 0; }
    phrase.beats.forEach(([run, bend, tight, way], i) => {
      if (s >= to - 60) return;
      const straight = Math.min(P.patience, run * lerp(1.25, 0.75, twist) * rng.range(0.85, 1.15)) * (n || i ? 1 : 0.4); s += straight;
      const len = Math.min(bend * rng.range(0.88, 1.12), to - s); if (len < 45) { s = to; return; }
      let k = (side * way * clamp(tight * lerp(0.86, 1.12, twist) * rng.range(0.9, 1.1), 0.2, 1)) / P.radius, room = Math.min(len, 1.9 / Math.abs(k));
      if (!i && phrase.swell) { const [h, reach] = P.swell; out.swells.push({ s: phrase.swell === 'crest' ? s - reach * 0.25 : s - reach * 0.1, h: h * rng.range(0.8, 1.15) * (phrase.swell === 'crest' ? 1 : -0.8), reach }); }
      const ease = Math.min(0.36, P.ease / room), by = k * room * (1 - ease);
      if (away && s < APART.until && (turned + by) * away < APART.by) k *= (turned - by) * away < APART.most ? -1 : Math.min(1, Math.max(0.05, (turned * away - APART.by) / Math.abs(by)));
      out.bends.push({ s, len: room, k, ease }); turned += k * room * (1 - ease); last = Math.sign(k); s += room;
      const now = out.chapters.at(-1); if (now && room > longest) { longest = room; now.side = last as -1 | 1; }
    });
    n++;
  }
  // The last one runs on to the leg's end, wherever that is.
  if (out.chapters.length) out.chapters.at(-1)!.to = Infinity;
  return out;
}
