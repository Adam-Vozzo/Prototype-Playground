// Joins the recipe, the bake worker, the renderer and the moving layer. The interface talks only to this.
import type { FromWorker, ToWorker } from '../engine/bake.worker.ts';
import { BIOME } from '../engine/biomes.ts';
import { LUT_H, LUT_W, blendInks, buildLut, inksAt, type Inks } from '../engine/colour.ts';
import type { Item } from '../engine/plan.ts';
import { WH, WW, cloneRecipe, type BiomeId, type Mood, type Recipe, type Weather } from '../engine/world.ts';
import { Life } from './life.ts';
import { Renderer, type Air } from './renderer.ts';

const AIR: Record<Weather, { cloud: number; gust: number; rain: number; dust: number }> = {
  clear: { cloud: 0.48, gust: 0.35, rain: 0, dust: 0.3 },
  drift: { cloud: 0.64, gust: 0.55, rain: 0, dust: 0.45 },
  rain: { cloud: 0.86, gust: 0.75, rain: 0.35, dust: 0 },
  storm: { cloud: 1.05, gust: 1.5, rain: 0.9, dust: 0 },
};
const night = (time: number) => Math.max(0, 1 - Math.abs((((time % 4) + 4) % 4) - 3));
const STEP = 1 / 15;

export class Stage {
  readonly view: Renderer;
  readonly life: Life;
  recipe!: Recipe;
  items: Item[] = [];
  /** Chunks still to come. 0 means the picture is finished. */
  pending = 1;
  ready = false;
  paused = false;
  calm = false; // reduced motion
  time = 0;
  /** Where the camera wants to be, in world px. The renderer gets the whole-pixel part. */
  x = 0;
  y = 0;
  onItems: (items: Item[]) => void = () => {};
  onChunk: (left: number) => void = () => {};
  frameMs = 0;
  private worker: Worker;
  private rev = 0;
  private asks = new Map<number, (r: Recipe) => void>();
  private askNo = 0;
  private inks: Inks | null = null;
  private goal: Inks | null = null;
  private lut = new Uint8Array(LUT_W * LUT_H * 4);
  private air: Air;
  private last = 0;
  private lastLife = -1;
  private raf = 0;
  private far: Uint8Array | null = null;
  private sun = { x: 0.9, y: 1.3 };
  private css = { w: 0, h: 0, dpr: 1 };
  private canvas: HTMLCanvasElement;

  constructor(canvas: HTMLCanvasElement, signal: AbortSignal) {
    this.canvas = canvas;
    this.view = new Renderer(canvas, signal);
    this.life = new Life(this.view);
    this.air = { water: 9999, ...AIR.drift, foggy: 0.4, night: 0, wet: 0, disc: [0, 0, 1, 0] };
    this.worker = new Worker(new URL('../engine/bake.worker.ts', import.meta.url), { type: 'module' });
    this.worker.onmessage = (e: MessageEvent<FromWorker>) => this.hear(e.data);
    this.view.onRestore = () => {
      this.inks = null;
      this.send(true);
    };
    signal.addEventListener('abort', () => this.dispose());
  }

  private hear(m: FromWorker): void {
    if (m.type === 'composed') {
      this.asks.get(m.ask)?.(m.recipe);
      this.asks.delete(m.ask);
    } else if (m.type === 'far') {
      this.far = m.data;
      this.view.backdrop(m.data);
    } else if (m.type === 'items') {
      if (m.rev !== this.rev) return;
      this.items = m.items;
      this.life.load(m.items, this.recipe);
      this.lastLife = -1;
      this.onItems(m.items);
    } else {
      if (m.rect.w) this.view.voxels(m.rect, m.data);
      if (m.rev === this.rev) {
        this.pending = m.left;
        if (!m.left) this.ready = true;
      }
      this.onChunk(m.left);
    }
  }

  compose(biome: BiomeId, seed: string): Promise<Recipe> {
    const ask = ++this.askNo;
    return new Promise((ok) => {
      this.asks.set(ask, ok);
      this.worker.postMessage({ type: 'compose', biome, seed, ask } satisfies ToWorker);
    });
  }

  /** Show a recipe. Only what changed since the last one is rebuilt. */
  show(r: Recipe, fresh = false): void {
    this.recipe = r;
    this.mood(r.mood, r.biome, fresh);
    this.send(fresh);
  }

  private send(fresh = false): void {
    this.rev++;
    this.pending = 1;
    const cx = this.x + this.view.vw / 2;
    const cy = this.y + this.view.vh / 2;
    this.worker.postMessage({ type: 'scene', recipe: cloneRecipe(this.recipe), rev: this.rev, cx, cy, fresh } satisfies ToWorker);
  }

  /** Light and air change at once; colours ease over. Doesn't touch voxels. */
  mood(m: Mood, biome: BiomeId, snap = false): void {
    this.goal = inksAt(BIOME[biome], m.time);
    if (snap || !this.inks) this.inks = this.goal;
    buildLut(this.inks, m, this.lut);
    this.view.palette(this.lut, this.inks);
    this.view.stale = true;
  }

  size(w: number, h: number, dpr: number, scale: number): void {
    this.css = { w, h, dpr };
    const vw = Math.min(WW, Math.ceil((w * dpr) / scale));
    const vh = Math.min(WH, Math.ceil((h * dpr) / scale));
    if (vw !== this.view.vw || vh !== this.view.vh || scale !== this.view.scale) this.view.size(vw, vh, scale);
    this.clamp();
    this.lastLife = -1;
  }
  clamp(): void {
    // The deepest slice is seen a little wider than the front one, so stop short of the world's sides.
    const m = Math.ceil(this.view.vw * 0.037);
    this.x = Math.max(m, Math.min(WW - this.view.vw - m, this.x));
    this.y = Math.max(0, Math.min(WH - this.view.vh, this.y));
  }

  /** CSS px to art px on the canvas. */
  toArt(cssX: number, cssY: number): [number, number] {
    const r = this.canvas.getBoundingClientRect();
    return [((cssX - r.left) / r.width) * this.view.vw, ((cssY - r.top) / r.height) * this.view.vh];
  }

  start(): void {
    const loop = (ms: number) => {
      this.raf = requestAnimationFrame(loop);
      const dt = Math.min(0.1, (ms - this.last) / 1000 || 0);
      this.last = ms;
      this.frameMs += (dt * 1000 - this.frameMs) * 0.05;
      if (!this.paused && !this.calm) this.time += dt;
      this.frame(dt);
    };
    this.raf = requestAnimationFrame(loop);
  }

  frame(dt: number): void {
    const { view, recipe: r } = this;
    if (!r || !view.vw) return;
    const m = r.mood;
    const ease = Math.min(1, dt * 7);
    if (this.inks && this.goal && this.inks !== this.goal) {
      const d = Math.abs(this.inks.sky[0] - this.goal.sky[0]) + Math.abs(this.inks.sky[1] - this.goal.sky[1]) + Math.abs(this.inks.sky[2] - this.goal.sky[2]);
      this.inks = d < 0.004 ? this.goal : blendInks(this.inks, this.goal, ease);
      buildLut(this.inks, m, this.lut);
      view.palette(this.lut, this.inks);
    }
    // The light slides to where the sun is.
    const lx = -m.sunX * 1.35;
    const ly = 0.4 + m.sunY * 1.05;
    if (Math.abs(lx - this.sun.x) + Math.abs(ly - this.sun.y) > 0.01) {
      this.sun.x += (lx - this.sun.x) * (this.calm ? 1 : ease);
      this.sun.y += (ly - this.sun.y) * (this.calm ? 1 : ease);
      view.lx = this.sun.x;
      view.ly = this.sun.y;
      view.stale = true;
    }
    const cx = Math.floor(this.x);
    const cy = Math.floor(this.y);
    if (cx !== view.camX || cy !== view.camY) {
      view.camX = cx;
      view.camY = cy;
      view.stale = true;
      this.lastLife = -1;
    }
    const k = view.scale / this.css.dpr;
    this.canvas.style.width = `${view.vw * k}px`;
    this.canvas.style.height = `${view.vh * k}px`;
    const fx = Math.round((this.x - cx) * view.scale) / this.css.dpr;
    const fy = Math.round((this.y - cy) * view.scale) / this.css.dpr;
    this.canvas.style.transform = fx || fy ? `translate3d(${-fx}px,${-fy}px,0)` : '';

    const w = AIR[m.weather];
    const a = this.air;
    const dark = night(m.time);
    const to = { cloud: w.cloud + dark * 0.12, gust: w.gust, rain: w.rain, dust: w.dust, foggy: m.foggy, night: dark, wet: m.wet, water: m.water ? WH - m.water : 9999 };
    for (const q of Object.keys(to) as (keyof typeof to)[]) {
      const far = q === 'water' && (a.water > 600 || to.water > 600);
      a[q] = far || this.calm ? to[q] : a[q] + (to[q] - a[q]) * ease;
    }
    const low = 1 - m.sunY;
    a.disc = [view.vw * (0.5 + m.sunX * 0.36), view.vh * (0.1 + low * 0.3), dark > 0.5 ? 11 : 13 + low * 15, m.weather === 'storm' ? 0 : m.weather === 'rain' ? 0.25 : dark > 0.5 ? 0.9 : 0.35 + low * 0.5];

    // Moving things step at 15 a second, so motion snaps like the art does.
    const tick = Math.floor(this.time / STEP);
    if (tick !== this.lastLife) {
      this.lastLife = tick;
      this.life.draw(tick * STEP, a.gust, dark);
    }
    view.draw(tick * STEP, a, this.life.lights);
  }

  /** The palette's haze colour, for tinting the page around the canvas. */
  get ink(): Inks | null {
    return this.inks;
  }
  get backdrop(): Uint8Array | null {
    return this.far;
  }

  dispose(): void {
    cancelAnimationFrame(this.raf);
    this.worker.terminate();
    this.view.dispose();
  }
}
