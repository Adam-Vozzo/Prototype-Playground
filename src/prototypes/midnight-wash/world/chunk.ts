import type { Leg } from '../core/leg';
import type { Rng } from '../core/rng';
import type { Glows, Mesher } from '../paint/mesher';

/** Metres of road built at a time. */
export const CHUNK = 160;

/** What a builder gets: a stretch of one leg, [from, to), and somewhere to put things. */
export interface ChunkCtx {
  leg: Leg; from: number; to: number;
  /** Seeded by leg and chunk: the same stretch always comes out the same. */
  rng: Rng;
  /** Painted, opaque scenery. One draw call per chunk. */
  solid: Mesher;
  /** Lamps, windows seen from afar, tail lights of parked cars: soft lights with a wet-road streak. */
  glows: Glows;
  /** For a branch at a fork: the side its twin is on (-1 left, 1 right) so scenery stays out of the way, else 0. */
  twin: -1 | 0 | 1;
}
/**
 * Dresses one stretch. Room taken by the road itself (opposite carriageway, sea wall, retaining walls, ramps crossing, tunnels) is in
 * road/layout.ts: verge(), hillSide(), seaSide(), wallHeight(), crossings(), roadTakes(). Must only add to the ctx, never touch the scene.
 * Long ones can be generators: every `yield` is a place where the rest may wait for the next frame (aim for under 3 ms between them). */
export type Dresser = (c: ChunkCtx) => void | Generator<void, void>;
