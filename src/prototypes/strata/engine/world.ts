// Sizes and the recipe. A scene is stored as a recipe (what was drawn and chosen); voxels are always rebuilt from it.

/** World size in art pixels, and in 10 px cells. */
export const WW = 720;
export const WH = 540;
export const CELL = 10;
export const GW = WW / CELL;
export const GH = WH / CELL;
/** 30 one-pixel-deep slices, in three bands of ten: 0 front, 1 middle, 2 back. */
export const D = 30;
export const BAND = 10;

export const MATERIALS = ['stone', 'brick', 'plate', 'timber', 'lattice', 'pipes', 'rock', 'glass'] as const;
export type Material = (typeof MATERIALS)[number];
export const GROW = ['moss', 'vines', 'roots', 'rust', 'drips'] as const;
export type Grow = (typeof GROW)[number];
export const BIOMES = ['bells', 'glass', 'kilns'] as const;
export type BiomeId = (typeof BIOMES)[number];
export const WEATHERS = ['clear', 'rain', 'drift', 'storm'] as const;
export type Weather = (typeof WEATHERS)[number];

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** A piece somebody owns: placed by hand, kept, or part of the opening composition. */
export interface Placed {
  id: number;
  kind: string;
  band: number;
  x: number; // px, top left
  y: number;
  w: number; // cells
  h: number;
  v: number; // variant seed
  /** It grew here and was kept, so it still shares its spot with the neighbours it grew beside. */
  grown?: boolean;
}

/** A strung thing between two points. */
export interface Strung {
  id: number;
  kind: string;
  x0: number;
  y0: number;
  z0: number;
  x1: number;
  y1: number;
  z1: number;
  sag: number;
  v: number;
}

export interface Mood {
  overgrown: number;
  ruined: number;
  wet: number;
  foggy: number;
  sunX: number; // -1 left … 1 right
  sunY: number; // 0 low … 1 high
  time: number; // 0 dawn, 1 day, 2 dusk, 3 night (continuous, wraps)
  water: number; // px above the bottom of the world, 0 = none
  weather: Weather;
}

export interface Recipe {
  biome: BiomeId;
  /** The world's name. Any text works; the same name always gives the same world. */
  seed: string;
  /** Rerolls dressing without touching shapes. */
  dress: number;
  mass: [Uint8Array, Uint8Array, Uint8Array]; // per band, per cell: 0 air, else material index + 1
  reroll: [Uint8Array, Uint8Array, Uint8Array]; // per cell local rerolls ("Again: here")
  /** Where pieces have been carved away. Holds the id that was next at the time, so later pieces still show. */
  cut: [Uint16Array, Uint16Array, Uint16Array];
  grow: Int8Array[]; // GROW.length × 3 bands, -15..15 painted on top of the mood sliders
  pieces: Placed[];
  strung: Strung[];
  gone: number[]; // ids of generated things that must not come back
  mood: Mood;
  next: number; // next owned id
}

export const cellIndex = (x: number, y: number) => y * GW + x;
export const grid = () => new Uint8Array(GW * GH);
export const bands = (): [Uint8Array, Uint8Array, Uint8Array] => [grid(), grid(), grid()];
export const cuts = (): Recipe['cut'] => [0, 1, 2].map(() => new Uint16Array(GW * GH)) as Recipe['cut'];
export const growAt = (r: Recipe, kind: number, band: number) => r.grow[kind * 3 + band];

export function cloneRecipe(r: Recipe): Recipe {
  return {
    ...r,
    mass: r.mass.map((g) => g.slice()) as Recipe['mass'],
    reroll: r.reroll.map((g) => g.slice()) as Recipe['reroll'],
    cut: r.cut.map((g) => g.slice()) as Recipe['cut'],
    grow: r.grow.map((g) => g.slice()),
    pieces: r.pieces.map((p) => ({ ...p })),
    strung: r.strung.map((p) => ({ ...p })),
    gone: r.gone.slice(),
    mood: { ...r.mood },
  };
}

export const rectUnion = (a: Rect, b: Rect): Rect => {
  const x = Math.min(a.x, b.x);
  const y = Math.min(a.y, b.y);
  return { x, y, w: Math.max(a.x + a.w, b.x + b.w) - x, h: Math.max(a.y + a.h, b.y + b.h) - y };
};
export const rectHit = (a: Rect, b: Rect) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
export const rectClip = (a: Rect): Rect => {
  const x = Math.max(0, Math.floor(a.x));
  const y = Math.max(0, Math.floor(a.y));
  return { x, y, w: Math.max(0, Math.min(WW, Math.ceil(a.x + a.w)) - x), h: Math.max(0, Math.min(WH, Math.ceil(a.y + a.h)) - y) };
};
export const rectGrow = (a: Rect, l: number, t: number, r: number, b: number): Rect => ({
  x: a.x - l,
  y: a.y - t,
  w: a.w + l + r,
  h: a.h + t + b,
});
export const FULL: Rect = { x: 0, y: 0, w: WW, h: WH };
