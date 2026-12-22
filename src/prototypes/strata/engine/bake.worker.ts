// Bakes off the main thread. It is only ever told the newest recipe; it works out for itself what changed.
import { bakeRect, changed, planOf, tiles } from './bake.ts';
import { context } from './context.ts';
import { drawFar } from './far.ts';
import { bestView, blank, compose, plot } from './compose.ts';
import { snapshot, type Shot } from './snapshot.ts';
import { PIECE } from './pieces.ts';
import { PLANT } from './plants.ts';
import type { Item } from './plan.ts';
import { CELL, FULL, GW, MATERIALS, WH, WW, type BiomeId, type Material, type Placed, type Recipe, type Rect } from './world.ts';

export type ToWorker =
  | { type: 'scene'; recipe: Recipe; rev: number; cx: number; cy: number; fresh?: boolean }
  | { type: 'compose'; biome: BiomeId; seed: string; empty?: boolean; ask: number }
  | { type: 'shot'; of: Subject; w: number; h: number; ask: number };

/** What a thumbnail can be of. */
export type Subject =
  | { world: string; biome: BiomeId; empty?: boolean }
  | { recipe: Recipe; rect: Rect }
  | { material: Material; biome: BiomeId }
  | { thing: string; biome: BiomeId };
export type FromWorker =
  | { type: 'items'; items: Item[]; rev: number }
  | { type: 'chunk'; rect: Rect; data: Uint8Array; rev: number; left: number; ms: number }
  | { type: 'far'; data: Uint8Array }
  | { type: 'composed'; recipe: Recipe; ask: number }
  | { type: 'shot'; pixels: Uint8ClampedArray; w: number; h: number; ask: number };

const post = (m: FromWorker, move: Transferable[] = []) => (self as unknown as Worker).postMessage(m, move);

let now: Recipe | null = null;
let items: Item[] = [];
let rev = 0;
let at = [360, 270];
let queue: Rect[] = [];
let farKey = '';
let busy = false;

function step(): void {
  const rect = queue.shift();
  if (!rect || !now) {
    busy = false;
    return;
  }
  const a = performance.now();
  const data = bakeRect(now, items, rect);
  post({ type: 'chunk', rect, data, rev, left: queue.length, ms: performance.now() - a }, [data.buffer]);
  // Yield between chunks so a newer stroke can jump in.
  setTimeout(step, 0);
}

self.onmessage = (e: MessageEvent<ToWorker>) => {
  const m = e.data;
  if (m.type === 'compose') {
    post({ type: 'composed', recipe: m.empty ? plot(m.biome, m.seed) : compose(m.biome, m.seed), ask: m.ask });
    return;
  }
  if (m.type === 'shot') {
    const [recipe, shot] = pose(m.of, m.w, m.h);
    const pixels = snapshot(recipe, shot);
    post({ type: 'shot', pixels, w: m.w, h: m.h, ask: m.ask }, [pixels.buffer]);
    return;
  }
  const key = m.recipe.biome + '/' + m.recipe.seed;
  if (key !== farKey || m.fresh) {
    farKey = key;
    const data = drawFar(m.recipe.biome, m.recipe.seed);
    post({ type: 'far', data }, [data.buffer]);
  }
  const next = planOf(m.recipe, context(m.recipe));
  const dirty = !now || m.fresh ? [FULL] : changed(now, items, m.recipe, next);
  now = m.recipe;
  items = next;
  rev = m.rev;
  at = [m.cx, m.cy];
  post({ type: 'items', items, rev });
  // Anything still waiting is out of date but still needs doing.
  queue = tiles(mergeAll([...queue, ...dirty]), at[0], at[1]);
  if (!queue.length) post({ type: 'chunk', rect: { x: 0, y: 0, w: 0, h: 0 }, data: new Uint8Array(0), rev, left: 0, ms: 0 });
  if (!busy && queue.length) {
    busy = true;
    step();
  }
};

/** Set up the scene and framing for a thumbnail. */
function pose(of: Subject, w: number, h: number): [Recipe, Shot] {
  if ('recipe' in of) return [of.recipe, { rect: of.rect, w, h }];
  if ('world' in of) {
    const r = of.empty ? plot(of.biome, of.world) : compose(of.biome, of.world);
    const hh = 500;
    const ww = Math.round((hh * w) / h);
    const x = Math.max(12, Math.min(WW - ww - 12, bestView(r).x + 120 - ww / 2));
    return [r, { rect: { x, y: WH - hh - 8, w: ww, h: hh }, w, h }];
  }
  // Swatches are shown in the middle distance on a bright day, where colours read best.
  const r = blank(of.biome, 'swatch');
  Object.assign(r.mood, { time: 1, foggy: 0.1, ruined: 0.35, wet: 0.1, overgrown: 0.15, water: 0, sunX: -0.5, sunY: 0.7 });
  if ('material' in of) {
    const v = MATERIALS.indexOf(of.material) + 1;
    for (let y = 22; y < 28; y++) for (let x = 20; x < 28; x++) if (y > 22 || x < 23) r.mass[1][y * GW + x] = v;
    r.mood.overgrown = 0.3;
    return [r, { rect: { x: 197, y: 214, w, h }, w, h, bare: true }];
  }
  const def = PIECE.get(of.thing);
  if (def) {
    const p: Placed = { id: 1, kind: of.thing, band: 1, x: 300, y: 200, w: def.size[0], h: def.size[1], v: 12345 };
    const side = Math.max(p.w, p.h) * CELL * 1.08;
    return [r, { rect: { x: 300 + (p.w * CELL) / 2 - side / 2, y: 200 + (p.h * CELL) / 2 - side / 2, w: side, h: (side * h) / w }, w, h, bare: true, only: p }];
  }
  const plant = PLANT.get(of.thing)!;
  const p: Placed = { id: 1, kind: of.thing, band: 1, x: 300, y: 240, w: plant.w * 1.2, h: plant.h * 1.2, v: 12345 };
  const side = Math.max(p.w, p.h) * 1.25;
  return [r, { rect: { x: 300 - side / 2, y: 242 - side, w: side, h: (side * h) / w }, w, h, bare: true, only: p }];
}

function mergeAll(list: Rect[]): Rect[] {
  const out: Rect[] = [];
  for (const r of list) {
    if (out.some((o) => r.x >= o.x && r.y >= o.y && r.x + r.w <= o.x + o.w && r.y + r.h <= o.y + o.h)) continue;
    out.push(r);
  }
  return out;
}
