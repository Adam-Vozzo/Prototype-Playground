import type { Chunks, Label, Solid } from './buildings';
import type { Seg } from './props';
import { REACHES, type Reach } from './reaches';
import type { Signs } from './signs';
import survey from './survey.json';
import * as town from './town';
import type { Block, CarKind, Fence, House, TreeKind } from './town';
import type { Leaves } from './trees';

export type P2 = [x: number, z: number];

/** A footpath held up above the road by a wall: `p` stands above the land by the rise read off the nearest point of `line`. */
export interface Deck {
  p: P2[];
  line: [x: number, z: number, rise: number][];
  /** The third numbers are true heights, not rises: for a deck that's flat whatever the ground does under it. */
  level?: 1;
}

/** Everything a hand-modelled piece needs: geometry, foliage, lettering, and what stops you walking through it. */
export interface Brush {
  chunks: Chunks;
  leaves: Leaves;
  signs: Signs;
  rand: () => number;
  solids: Solid[];
  segs: Seg[];
  discs: [x: number, z: number, r: number][];
}

/** One surveyor's share of a section. The tables mean what they do in town.ts. */
export interface Part {
  houses?: House[];
  blocks?: Block[];
  roads?: { name: string; p: P2[] }[];
  patches?: { k: 'gravel' | 'pave' | 'grass'; p: P2[] }[];
  trees?: [x: number, z: number, r: number, kind: TreeKind, rootX?: number, rootZ?: number][];
  cars?: [x: number, z: number, deg: number, c: string, kind: CarKind][];
  poles?: [x: number, z: number, lamp?: 1][];
  /** Pairs of poles: numbers for this part's own, or where one stands in the stretch next door. */
  wires?: [number | P2, number | P2][];
  lamps?: P2[];
  fences?: Fence[];
  /** Where the lot lines carry no fence. */
  open?: P2[][];
  slabs?: [ax: number, az: number, bx: number, bz: number, w: number, c: string][];
  beds?: { p: P2[]; c: 'plum' | 'green' }[];
  bikes?: [x: number, z: number, way: number][];
  arrows?: [x: number, z: number, way: number][];
  decks?: Deck[];
  /** Street names on the map: text, x, z, angle. */
  names?: [text: string, x: number, z: number, angle: number][];
  /** Names for buildings put up in `build`, at the middle of their fronts. */
  marks?: Label[];
  /** Plans of buildings put up in `build`, in the colour of their roofs, for the map. */
  plans?: { p: P2[]; c: string }[];
  /** Open ground that goes by its own name while you're on it. */
  grounds?: { at: string; p: P2[] }[];
  /** Anything the tables can't say. */
  build?(b: Brush): void | Iterable<unknown>;
}

export interface Survey {
  ground: { x: number; z: number; step: number; nx: number; nz: number; cm: number[] };
  lots: number[][];
  fences: number[][];
  far: number[][];
}

/** A stretch of town and all that's in it. */
export interface Section extends Required<Omit<Part, 'build'>>, Reach {
  /** 0 for the first part of town, then by its place in `REACHES`. Whatever is guessed about a stretch is seeded with it. */
  n: number;
  survey: Survey;
  builds: ((b: Brush) => void | Iterable<unknown>)[];
}

/** The first part of town: a circle about 200 Darling Street, which is where everything starts. */
const FIRST: Reach = { id: 'first', path: [[0, 0], [0, 0]], walk: town.RADIUS, paint: 130, claim: [] };

export function section(id: string, survey: Survey, parts: Part[]): Section {
  const n = REACHES.findIndex((r) => r.id === id) + 1;
  const all = <K extends keyof Omit<Part, 'build'>>(k: K) => parts.flatMap((p) => (p[k] ?? []) as unknown[]) as Required<Part>[K];
  // Each part numbers its own poles from 0.
  let first = 0;
  const wires = parts.flatMap((p) => {
    const from = first, on = (i: number | P2) => (typeof i === 'number' ? i + from : i);
    first += p.poles?.length ?? 0;
    return (p.wires ?? []).map(([a, b]): [number | P2, number | P2] => [on(a), on(b)]);
  });
  return {
    ...(n ? REACHES[n - 1] : FIRST), n, survey,
    houses: all('houses'), blocks: all('blocks'), roads: all('roads'), patches: all('patches'), trees: all('trees'), cars: all('cars'),
    poles: all('poles'), wires, lamps: all('lamps'), fences: all('fences'), open: all('open'), slabs: all('slabs'), beds: all('beds'),
    bikes: all('bikes'), arrows: all('arrows'), decks: all('decks'), names: all('names'), grounds: all('grounds'), marks: all('marks'), plans: all('plans'),
    builds: parts.flatMap((p) => (p.build ? [p.build] : [])),
  };
}

const { half, step, n, cm } = survey.ground;
export const TOWN: Section = section('first', { ...survey, ground: { x: -half, z: -half, step, nx: n, nz: n, cm } }, [{
  houses: town.HOUSES, blocks: town.BLOCKS, roads: town.ROADS, patches: town.PATCHES, trees: town.TREES, cars: town.CARS, poles: town.POLES, wires: town.WIRES,
  lamps: town.LAMPS, fences: town.FENCES, open: town.OPEN, slabs: town.SLABS, beds: town.BEDS, bikes: town.BIKES, arrows: town.ARROWS, names: town.NAMES,
}]);

/** Work that can stop for breath: it yields wherever it could be left until the next frame. */
export type Job<T = void> = Generator<unknown, T>;
/** Does a job all at once. */
export function finish<T>(job: Job<T>): T {
  let r = job.next();
  while (!r.done) r = job.next();
  return r.value;
}
