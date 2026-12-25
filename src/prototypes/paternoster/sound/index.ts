/** Music and effects, all synthesised. This file only decides when sound may exist; engine.ts makes it. */
import type { App } from '../core/app';
import { createAudio } from '../../../lib/audio';
import { Stock } from './desk';
import { Engine } from './engine';
import { make, needs, type Print } from './prints';

const TICK_MS = 50;

export class Sound {
  private ctx: AudioContext | null = null;
  private engine: Engine | null = null;
  private stock = new Stock();
  private own = new AbortController();
  private worker: Worker | null = null;
  /** Recordings to make here, one at a time, if there's no worker. */
  private chores: string[] = [];
  private choring = 0;
  private timer = 0;
  private hush = 0;
  private dead = false;
  private broken = new Set<string>();
  private off: () => void;

  constructor(
    readonly app: App,
    readonly signal: AbortSignal,
  ) {
    try {
      this.worker = new Worker(new URL('./print.worker.ts', import.meta.url), { type: 'module' });
      this.worker.onmessage = (e: MessageEvent<Print | 'idle' | { failed: string; why: string }>) => {
        const m = e.data;
        if (m === 'idle') return;
        if ('failed' in m) {
          this.broken.add(m.failed);
          console.error('sound:', m.failed, m.why);
        } else this.stock.add(m);
      };
      this.worker.onerror = () => {
        this.worker?.terminate();
        this.worker = null;
        this.order();
      };
    } catch {
      /* no workers here: chores instead */
    }
    this.off = app.sim.bus.on('floor', () => this.order());
    // the first tap or key anywhere, in case nobody calls unlock()
    for (const e of ['pointerup', 'touchend', 'keydown', 'click'] as const) addEventListener(e, () => this.unlock(), { signal: this.own.signal, passive: true });
    if (signal.aborted) this.dispose();
    else signal.addEventListener('abort', () => this.dispose(), { once: true });
  }

  /** Ask for what this floor needs, then what the next one probably will, and let go of the rest. */
  private order(): void {
    if (this.dead) return;
    const { app } = this;
    const here = app.sim.land.floor;
    const next = here === 0 ? Math.max(1, Math.min(3, app.reach)) : 0;
    // the very first ride starts on floor 1, seconds after the title
    const lists = app.mode === 'title' && !app.profile.runs ? [needs(1), needs(0)] : [needs(here), needs(next)];
    const all = new Set(lists.flat());
    this.stock.keep(all);
    const want = [...all].filter((k) => !this.stock.has(k) && !this.broken.has(k));
    if (this.worker) this.worker.postMessage(want);
    else {
      this.chores = want;
      if (!this.choring) this.chore();
    }
  }
  private chore(): void {
    const k = this.chores.shift();
    this.choring = 0;
    if (!k || this.dead) return;
    try {
      this.stock.add(make(k));
    } catch {
      this.broken.add(k);
    }
    this.choring = window.setTimeout(() => this.chore(), 40);
  }

  /** Call from a tap or key press. */
  unlock(): void {
    if (this.dead) return;
    if (!this.ctx) {
      try {
        this.ctx = createAudio(this.own.signal);
      } catch {
        return; // no Web Audio: the game makes sense without it
      }
      this.engine = new Engine(this.app, this.ctx, this.stock);
      this.engine.fade(1, 0.05);
      document.addEventListener('visibilitychange', () => this.seen(), { signal: this.own.signal });
      const root = (this.app as { shell?: HTMLElement }).shell ?? this.app.stage.renderer.domElement.parentElement;
      root?.addEventListener('click', (e) => this.pressed(e), { signal: this.own.signal, capture: true });
      root?.addEventListener('change', () => this.engine?.fx.play('tock', { gap: 0.06 }), { signal: this.own.signal });
    }
    if (this.ctx.state !== 'running' && !document.hidden) this.wake();
    if (!this.timer) this.wake();
  }
  private pressed(e: Event): void {
    const b = (e.target as Element | null)?.closest?.('button, [role="button"], [role="tab"], a, label');
    // the thumb buttons are the fight, and have sounds of their own
    if (!b || b.matches('.pn-thumb, .pn-thumb-use')) return;
    const off = b.getAttribute('aria-disabled') === 'true' || (b as HTMLButtonElement).disabled;
    this.engine?.fx.play(off ? 'denied' : /close|back|cancel/i.test(`${b.getAttribute('aria-label') ?? ''} ${b.textContent ?? ''}`.slice(0, 60)) ? 'tock' : 'click', { gap: 0.03 });
  }
  private wake(): void {
    const { ctx } = this;
    if (!ctx || this.dead) return;
    clearTimeout(this.hush);
    // 'interrupted' is iOS after a phone call; it wants resume() too
    if (ctx.state !== 'running') void ctx.resume().catch(() => {});
    if (!this.timer) this.timer = window.setInterval(() => ctx.state === 'running' && this.engine?.tick(), TICK_MS);
    this.engine?.fade(1, 0.25);
  }
  private seen(): void {
    if (!this.ctx || this.dead) return;
    if (!document.hidden) return this.wake();
    this.engine?.fade(0, 0.12);
    clearTimeout(this.hush);
    // the audio clock stops with the context, so the band waits exactly where it was
    this.hush = window.setTimeout(() => {
      clearInterval(this.timer);
      this.timer = 0;
      void this.ctx?.suspend().catch(() => {});
    }, 160);
  }

  update(dt: number): void {
    const { engine, ctx } = this;
    if (!engine || !ctx || ctx.state !== 'running') return;
    engine.update(dt);
    engine.tick();
  }

  dispose(): void {
    if (this.dead) return;
    this.dead = true;
    this.off();
    this.worker?.terminate();
    this.worker = null;
    clearTimeout(this.choring);
    clearTimeout(this.hush);
    clearInterval(this.timer);
    this.engine?.fade(0, 0.05);
    window.setTimeout(() => {
      this.engine?.stop();
      this.engine = null;
      this.stock.clear();
      this.own.abort(); // closes the context and drops every listener
    }, 90);
  }
}
