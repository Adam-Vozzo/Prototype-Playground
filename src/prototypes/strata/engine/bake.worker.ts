// Bakes off the main thread. It is only ever told the newest recipe; it works out for itself what changed.
import { bakeRect, changed, planOf, tiles } from './bake.ts';
import { context } from './context.ts';
import { drawFar } from './far.ts';
import { compose } from './compose.ts';
import type { Item } from './plan.ts';
import { FULL, type BiomeId, type Recipe, type Rect } from './world.ts';

export type ToWorker =
  | { type: 'scene'; recipe: Recipe; rev: number; cx: number; cy: number; fresh?: boolean }
  | { type: 'compose'; biome: BiomeId; seed: string; ask: number };
export type FromWorker =
  | { type: 'items'; items: Item[]; rev: number }
  | { type: 'chunk'; rect: Rect; data: Uint8Array; rev: number; left: number; ms: number }
  | { type: 'far'; data: Uint8Array }
  | { type: 'composed'; recipe: Recipe; ask: number };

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
    post({ type: 'composed', recipe: compose(m.biome, m.seed), ask: m.ask });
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

function mergeAll(list: Rect[]): Rect[] {
  const out: Rect[] = [];
  for (const r of list) {
    if (out.some((o) => r.x >= o.x && r.y >= o.y && r.x + r.w <= o.x + o.w && r.y + r.h <= o.y + o.h)) continue;
    out.push(r);
  }
  return out;
}
