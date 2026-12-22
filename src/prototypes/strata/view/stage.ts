// Joins the recipe, the bake worker, the renderer and the moving layer. The interface talks only to this.
import type { FromWorker, ToWorker } from '../engine/bake.worker.ts';
import { BIOME } from '../engine/biomes.ts';
import { LUT_H, LUT_W, blendInks, buildLut, inksAt, type Inks } from '../engine/colour.ts';
import type { Item } from '../engine/plan.ts';
import { BAND, CELL, GH, GW, WH, WW, cloneRecipe, type BiomeId, type Mood, type Recipe, type Weather } from '../engine/world.ts';
import { unit } from '../engine/rng.ts';
import { Life } from './life.ts';
import { Sound } from './sound.ts';
import { Renderer, type Air } from './renderer.ts';

const AIR: Record<Weather, { cloud: number; gust: number; rain: number; dust: number; beam: number }> = {
  clear: { cloud: 0.48, gust: 0.35, rain: 0, dust: 0.55, beam: 0.9 },
  drift: { cloud: 0.64, gust: 0.55, rain: 0, dust: 0.6, beam: 0.8 },
  rain: { cloud: 0.86, gust: 0.75, rain: 0.35, dust: 0, beam: 0.3 },
  storm: { cloud: 1.05, gust: 1.5, rain: 0.9, dust: 0, beam: 0 },
};
const night = (time: number) => Math.max(0, 1 - Math.abs((((time % 4) + 4) % 4) - 3));
/** Moving things step at 15 a second. */
export const STEP = 1 / 15;

/** Part of the world to draw as a picture, in art px. */
export interface Shot {
  x: number;
  y: number;
  w: number;
  h: number;
}

export class Stage {
  readonly view: Renderer;
  readonly life: Life;
  readonly sound = new Sound();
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
  private sinceBed = 1;
  private soft = { x: 0, y: 0 };
  private raf = 0;
  private far: Uint8Array | null = null;
  private sun = { x: 0.9, y: 1.3 };
  private css = { w: 0, h: 0, dpr: 1 };
  private canvas: HTMLCanvasElement;

  constructor(canvas: HTMLCanvasElement, signal: AbortSignal) {
    this.canvas = canvas;
    this.view = new Renderer(canvas, signal);
    this.life = new Life(this.view);
    this.life.wild.hear = (what, side, seed) => {
      if (!this.holding && !this.paused) this.sound.play(what, side, seed);
    };
    this.air = { water: 9999, ...AIR.drift, foggy: 0.4, night: 0, wet: 0, flash: 0, disc: [0, 0, 1, 0] };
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
    } else if (m.type === 'chunk') {
      if (m.rect.w) this.view.voxels(m.rect, m.data);
      if (m.rev === this.rev) {
        this.pending = m.left;
        if (!m.left) {
          this.ready = true;
          this.fresh = [];
          if (this.waiting) this.push();
        }
      }
      // This chunk may be older than the finger. Put back anything drawn since it was asked for.
      if (m.rev < this.rev || this.waiting) for (const f of this.fresh) if (f.rev > m.rev) this.slab(f.band, f.cells);
      this.onChunk(m.left);
    }
  }

  compose(biome: BiomeId, seed: string, empty = false): Promise<Recipe> {
    const ask = ++this.askNo;
    return new Promise((ok) => {
      this.asks.set(ask, ok);
      this.worker.postMessage({ type: 'compose', biome, seed, empty, ask } satisfies ToWorker);
    });
  }

  // ---- Drawing in the same frame as the finger

  private fresh: { rev: number; band: number; cells: readonly { x: number; y: number }[] }[] = [];
  private waiting: Recipe | null = null;

  /** Show cells as plain lit blocks straight away. The worker dresses them a moment later. */
  stamp(r: Recipe, band: number, cells: readonly { x: number; y: number }[]): void {
    this.recipe = r;
    this.fresh.push({ rev: this.rev + 1, band, cells });
    this.slab(band, cells);
  }
  private block = new Uint8Array(CELL * CELL * BAND * 2);
  private slab(band: number, cells: readonly { x: number; y: number }[]): void {
    const g = this.recipe.mass[band];
    const { block } = this;
    const has = (x: number, y: number) => x < 0 || y < 0 || x >= GW || y >= GH || g[y * GW + x] > 0;
    for (const c of cells) {
      block.fill(0);
      if (has(c.x, c.y)) {
        const up = !has(c.x, c.y - 1);
        const left = !has(c.x - 1, c.y);
        const right = !has(c.x + 1, c.y);
        const down = !has(c.x, c.y + 1);
        for (let z = 2; z < BAND; z++)
          for (let y = 0; y < CELL; y++)
            for (let x = 0; x < CELL; x++)
              block[((z * CELL + y) * CELL + x) * 2] = (up && y === 0) || (left && x === 0) ? 3 : (down && y === CELL - 1) || (right && x === CELL - 1) ? 1 : 2;
      }
      this.view.slices({ x: c.x * CELL, y: c.y * CELL, w: CELL, h: CELL }, band * BAND, BAND, block);
    }
  }
  /** Send the newest recipe once the worker has caught up. Strokes call this as often as they like. */
  later(r: Recipe): void {
    this.recipe = r;
    this.waiting = r;
    if (!this.pending) this.push();
  }
  private push(): void {
    this.waiting = null;
    this.send();
  }

  /** Show a recipe. Only what changed since the last one is rebuilt. */
  show(r: Recipe, fresh = false): void {
    this.recipe = r;
    this.waiting = null;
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

  /** Art px hidden behind the controls. The camera may go this far past the world's edges. */
  inset = { top: 0, bottom: 0, right: 0 };
  insetTo = { top: 0, bottom: 0, right: 0 };
  looking = false;
  private leanTo = { x: 0, y: 0 };
  /** Drag in Look mode: the layers slide a little further apart, then settle. */
  lean(dx: number, dy: number): void {
    this.leanTo.x = Math.max(-16, Math.min(16, this.leanTo.x - dx * 0.35));
    this.leanTo.y = Math.max(-7, Math.min(7, this.leanTo.y - dy * 0.2));
  }
  /** The smallest and largest zoom that still fills the view with world. */
  range(w: number, h: number, dpr: number): [number, number, number] {
    const lo = Math.max(1, Math.ceil(Math.max((h * dpr) / WH, (w * dpr) / (WW * 0.92))));
    const short = Math.min(w, h) * dpr;
    return [lo, Math.max(lo, Math.round(short / 240)), Math.max(lo + 1, Math.round(short / 84))];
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
    this.x = Math.max(m, Math.min(WW - this.view.vw - m + this.inset.right, this.x));
    this.y = Math.max(-this.inset.top, Math.min(WH - this.view.vh + this.inset.bottom, this.y));
  }
  /** Change zoom, keeping the world under one point of the screen still. */
  zoom(scale: number, cssX: number, cssY: number): void {
    const { w, h, dpr } = this.css;
    const [lo, , hi] = this.range(w, h, dpr);
    scale = Math.max(lo, Math.min(hi, Math.round(scale)));
    if (scale === this.view.scale) return;
    const wx = this.x + (cssX * dpr) / this.view.scale;
    const wy = this.y + (cssY * dpr) / this.view.scale;
    this.x = wx - (cssX * dpr) / scale;
    this.y = wy - (cssY * dpr) / scale;
    this.size(w, h, dpr, scale);
  }
  get scale(): number {
    return this.view.scale;
  }
  /** Art px per CSS px. */
  get k(): number {
    return this.css.dpr / this.view.scale;
  }

  /** A touch the wildlife notices, in CSS px on the canvas. */
  startle(cssX: number, cssY: number): void {
    const [x, y] = this.toArt(cssX, cssY);
    const [wx, wy] = this.view.unproject(x, y, 12);
    this.life.wild.poke(wx, wy, this.time);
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
      if (this.holding) return;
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
    if (Math.abs(this.inset.top - this.insetTo.top) + Math.abs(this.inset.bottom - this.insetTo.bottom) + Math.abs(this.inset.right - this.insetTo.right) > 0.1) {
      const q = this.calm ? 1 : ease;
      this.inset.top += (this.insetTo.top - this.inset.top) * q;
      this.inset.bottom += (this.insetTo.bottom - this.inset.bottom) * q;
      this.inset.right += (this.insetTo.right - this.inset.right) * q;
      this.clamp();
    }
    // Looking around, the view sways very slightly by itself. Steps are whole half-pixels so the cache can rest.
    const drift = this.looking && !this.calm && !this.paused ? Math.sin(this.time * 0.35) * 5 : 0;
    this.leanTo.x += (0 - this.leanTo.x) * Math.min(1, dt * 1.4);
    this.leanTo.y += (0 - this.leanTo.y) * Math.min(1, dt * 1.4);
    this.soft.x += (this.leanTo.x + drift - this.soft.x) * ease;
    this.soft.y += (this.leanTo.y - this.soft.y) * ease;
    const px = Math.round(this.soft.x * 2) / 2;
    const py = Math.round(this.soft.y * 2) / 2;
    if (px !== view.parX || py !== view.parY) {
      view.parX = px;
      view.parY = py;
      view.stale = true;
      this.lastLife = -1;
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
    const to = { cloud: w.cloud + dark * 0.12, gust: w.gust, rain: w.rain, dust: w.dust, foggy: m.foggy, night: dark, wet: m.wet, water: m.water ? WH - m.water : 9999, beam: w.beam * (0.55 + m.foggy * 0.7) * (1.25 - m.sunY * 0.45) * (1 - dark * 0.6) };
    for (const q of Object.keys(to) as (keyof typeof to)[]) {
      const far = q === 'water' && (a.water > 600 || to.water > 600);
      a[q] = far || this.calm ? to[q] : a[q] + (to[q] - a[q]) * ease;
    }
    a.disc = this.disc(m, dark);

    // Far lightning: one soft swell at a time, never a flicker, and none at all for people who asked for less motion.
    const was = a.flash;
    const beat = (this.time % 11) - unit(Math.floor(this.time / 11), 61) * 7;
    a.flash = m.weather === 'storm' && !this.calm && beat > 0 && beat < 0.9 ? (beat < 0.12 ? beat / 0.12 : 1 - (beat - 0.12) / 0.78) ** 2 * 0.42 : 0;

    if (a.flash && !was && !this.holding) this.sound.play('thunder', m.sunX * 0.5);
    if (this.sound.on && (this.sinceBed += dt) > 0.2) {
      this.sinceBed = 0;
      const surface = m.water ? view.project(0, WH - m.water, 0)[1] : view.vh;
      this.sound.bed({ biome: r.biome, gust: a.gust, rain: a.rain, night: dark, water: Math.max(0, Math.min(1, 1 - surface / view.vh)) * 2 });
    }

    // Moving things step at 15 a second, so motion snaps like the art does.
    const tick = Math.floor(this.time / STEP);
    if (tick !== this.lastLife) {
      this.lastLife = tick;
      this.life.draw(tick * STEP, a.gust, dark);
    }
    view.draw(tick * STEP, a, this.life.lights);
  }

  private disc(m: Mood, dark: number): Air['disc'] {
    const low = 1 - m.sunY;
    return [this.view.vw * (0.5 + m.sunX * 0.36), this.view.vh * (0.1 + low * 0.3), dark > 0.5 ? 11 : 13 + low * 15, m.weather === 'storm' ? 0 : m.weather === 'rain' ? 0.25 : dark > 0.5 ? 0.9 : 0.35 + low * 0.5];
  }

  // ---- Pictures and loops

  /** While frames are being drawn on request, the live scene waits. */
  holding = false;
  release(): void {
    this.holding = false;
    this.view.stale = true;
    this.lastLife = -1;
  }
  get step(): number {
    return Math.floor(this.time / STEP);
  }
  /** What a picture takes in: what Look mode would show, or the whole world. Sizes are even, which video needs. */
  frameOf(whole: boolean): Shot {
    const w = (whole ? Math.floor(WW * 0.93) : this.view.vw) & ~1;
    const h = (whole ? WH : this.view.vh) & ~1;
    const m = Math.ceil(w * 0.037);
    return { x: whole ? m : Math.floor(Math.max(m, Math.min(WW - w - m, this.x))), y: whole ? 0 : Math.floor(Math.max(0, Math.min(WH - h, this.y))), w, h };
  }
  /** Draw one exact step, one canvas pixel per art pixel, and put the screen back. `round` (0 to 1) is how far through a loop it is. */
  shoot(into: CanvasRenderingContext2D, f: Shot, step: number, round = 0): void {
    const { view } = this;
    const { vw, vh, scale, camX, camY, parX, parY, focus } = view;
    const resize = f.w !== vw || f.h !== vh;
    if (resize) view.size(f.w, f.h, 1);
    this.time = Math.max(this.time, (step + 0.5) * STEP);
    view.camX = f.x;
    view.camY = f.y;
    view.parX = Math.round(Math.sin(round * Math.PI * 2) * 5 * 2) / 2;
    view.parY = 0;
    view.focus = -1;
    view.stale = true;
    const dark = night(this.recipe.mood.time);
    this.life.draw(step * STEP, this.air.gust, dark);
    view.draw(step * STEP, { ...this.air, disc: this.disc(this.recipe.mood, dark), flash: 0 }, this.life.lights);
    into.drawImage(this.canvas, 0, 0, f.w, f.h, 0, 0, f.w, f.h);
    if (resize) view.size(vw, vh, scale);
    Object.assign(view, { camX, camY, parX, parY, focus, stale: true });
    this.lastLife = -1;
    this.frame(0);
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
    this.sound.dispose();
    this.view.dispose();
  }
}
