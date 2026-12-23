import type { Chunks, Label, Solid } from './buildings';
import type { Seg } from './props';
import type { Signs } from './signs';
import survey from './survey.json';
import * as town from './town';
import type { Block, CarKind, Fence, House, Place, TreeKind } from './town';
import type { Leaves } from './trees';

export type P2 = [x: number, z: number];

/** A footpath held up above the road by a wall: `p` stands above the land by the rise read off the nearest point of `line`. */
export interface Deck { p: P2[]; line: [x: number, z: number, rise: number][] }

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
  /** Pairs of poles in this part; -1 - k is pole k of the first part of town. */
  wires?: [number, number][];
  lamps?: P2[];
  fences?: Fence[];
  /** Where the lot lines carry no fence. */
  open?: P2[][];
  slabs?: [ax: number, az: number, bx: number, bz: number, w: number, c: string][];
  beds?: { p: P2[]; c: 'plum' | 'green' }[];
  bikes?: [x: number, z: number, way: number][];
  arrows?: [x: number, z: number, way: number][];
  decks?: Deck[];
  places?: Place[];
  /** Street names on the map: text, x, z, angle. */
  names?: [text: string, x: number, z: number, angle: number][];
  /** Names for buildings put up in `build`, at the middle of their fronts. */
  marks?: Label[];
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

/** A stretch of town that loads as you come near: a band `walk` metres either side of `path`, painted out to `paint`. */
export interface Section extends Required<Omit<Part, 'build'>> {
  id: string;
  path: P2[];
  walk: number;
  paint: number;
  survey: Survey;
  builds: ((b: Brush) => void | Iterable<unknown>)[];
}

export function section(id: string, path: P2[], walk: number, paint: number, survey: Survey, parts: Part[]): Section {
  const all = <K extends keyof Omit<Part, 'build'>>(k: K) => parts.flatMap((p) => (p[k] ?? []) as unknown[]) as Required<Part>[K];
  // Each part numbers its own poles from 0.
  let first = 0;
  const wires = parts.flatMap((p) => {
    const from = first, on = (i: number) => (i < 0 ? i : i + from);
    first += p.poles?.length ?? 0;
    return (p.wires ?? []).map(([a, b]): [number, number] => [on(a), on(b)]);
  });
  return {
    id, path, walk, paint, survey,
    houses: all('houses'), blocks: all('blocks'), roads: all('roads'), patches: all('patches'), trees: all('trees'), cars: all('cars'),
    poles: all('poles'), wires, lamps: all('lamps'), fences: all('fences'), open: all('open'), slabs: all('slabs'), beds: all('beds'),
    bikes: all('bikes'), arrows: all('arrows'), decks: all('decks'), places: all('places'), names: all('names'), grounds: all('grounds'), marks: all('marks'),
    builds: parts.flatMap((p) => (p.build ? [p.build] : [])),
  };
}

const { half, step, n, cm } = survey.ground;
/** The first part of town: a circle about 200 Darling Street, which is where everything starts. */
export const TOWN: Section = section('first', [[0, 0], [0, 0]], town.RADIUS, 130, { ...survey, ground: { x: -half, z: -half, step, nx: n, nz: n, cm } }, [{
  houses: town.HOUSES, blocks: town.BLOCKS, roads: town.ROADS, patches: town.PATCHES, trees: town.TREES, cars: town.CARS, poles: town.POLES, wires: town.WIRES,
  lamps: town.LAMPS, fences: town.FENCES, open: town.OPEN, slabs: town.SLABS, beds: town.BEDS, bikes: town.BIKES, arrows: town.ARROWS, places: town.PLACES, names: town.NAMES,
}]);
/** Where the first part of town gives way to the section west of it. It falls on a line of the ground mesh. */
export const SEAM = -152 + 24 * 1.45;
/** The stretch west to Gladstone Park, which loads as you come near it. */
export const WEST: Pick<Section, 'path' | 'walk' | 'paint'> = { path: [[-100, -24], [-178, -22], [-290, -62]], walk: 34, paint: 60 };

/** Work that can stop for breath: it yields wherever it could be left until the next frame. */
export type Job<T = void> = Generator<unknown, T>;
/** Does a job all at once. */
export function finish<T>(job: Job<T>): T {
  let r = job.next();
  while (!r.done) r = job.next();
  return r.value;
}
