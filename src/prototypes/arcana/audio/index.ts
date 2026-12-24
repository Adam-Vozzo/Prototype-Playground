/**
 * Arcana's sound: createSound(signal) → a `Sound`. Everything is synthesised with Web Audio.
 *
 * Nothing exists until unlock() runs inside a gesture; calls before that are harmless, and the
 * cosmos level, mute state and any world entered are picked up once it does.
 */
import { createAudio } from '../../../lib/audio';
import type { Sound, SoundscapeRecipe } from '../contracts';
import { Engine, type World } from './engine';
import type { Print } from './kit';

const TICK_MS = 110;

export function createSound(signal: AbortSignal): Sound {
  const own = new AbortController();
  let ctx: AudioContext | null = null;
  let engine: Engine | null = null;
  let timer = 0;
  let hush = 0;
  let muted = false;
  let level = 0;
  let dead = false;
  // Everything is recorded in the background from the first moment, so that no touch has to wait for its sound.
  const stock = new Map<string, Print>(), prepared = new Set<SoundscapeRecipe>();
  let studio: Worker | null = null;
  let recording = false;
  const release = (): void => {
    recording = false;
    if (engine) engine.kit.hold = false;
  };
  if (!signal.aborted) {
    try {
      studio = new Worker(new URL('./print.worker.ts', import.meta.url), { type: 'module' });
      recording = true;
      studio.onmessage = (e: MessageEvent<Print | 'ready'>) => (e.data === 'ready' ? release() : stock.set(e.data.key, e.data));
      studio.onerror = () => {
        studio = null; // no recordings from there: they are made here, in idle moments
        release();
      };
    } catch {
      /* the same */
    }
  }
  const waiting = new Set<{ recipe: SoundscapeRecipe; world: World | null }>();

  /** The one place output level is decided: silent when muted or when nobody is looking. */
  const settle = (seconds: number): void => engine?.kit.master.to(muted || document.hidden ? 0 : 1, seconds);

  const run = (on: boolean): void => {
    clearInterval(timer);
    timer = on ? window.setInterval(() => engine?.tick(), TICK_MS) : 0;
  };
  const wake = (): void => {
    if (!ctx || dead) return;
    clearTimeout(hush);
    // 'interrupted' is iOS after a call or Siri; both it and 'suspended' want resume().
    if (ctx.state !== 'running') void ctx.resume().catch(() => {});
    if (!timer) run(true);
    settle(0.25);
  };

  const onVisibility = (): void => {
    if (!ctx || dead) return;
    if (!document.hidden) return wake();
    settle(0.12);
    clearTimeout(hush);
    // The audio clock stops with the context, so every schedule simply waits where it was.
    hush = window.setTimeout(() => {
      run(false);
      void ctx?.suspend().catch(() => {});
    }, 180);
  };

  /** Prints buffers one at a time between frames, so no single frame pays for them. */
  const prewarm = (): void => {
    if (!dead && engine?.kit.idle()) window.setTimeout(prewarm, 24);
  };

  const dispose = (): void => {
    if (dead) return;
    dead = true;
    studio?.terminate();
    stock.clear();
    run(false);
    clearTimeout(hush);
    signal.removeEventListener('abort', dispose);
    waiting.clear();
    if (!ctx) return own.abort();
    engine?.kit.master.to(0, 0.05);
    window.setTimeout(() => {
      engine?.stop();
      engine = null;
      own.abort(); // closes the context
    }, 80);
  };
  if (signal.aborted) dead = true;
  else signal.addEventListener('abort', dispose, { once: true });

  const live = (): Engine | null => (dead ? null : engine);

  return {
    unlock() {
      if (dead) return;
      if (!ctx) {
        try {
          ctx = createAudio(own.signal);
        } catch {
          return; // no Web Audio here; stay silent
        }
        engine = new Engine(ctx, undefined, stock);
        engine.kit.hold = recording;
        engine.kit.master.to(muted ? 0 : 1, 0.01);
        document.addEventListener('visibilitychange', onVisibility, { signal: own.signal });
        if (level) engine.cosmos(level);
        for (const w of waiting) w.world = engine.enterWorld(w.recipe);
        waiting.clear();
        window.setTimeout(prewarm, 60);
      }
      wake();
    },
    get muted() {
      return muted;
    },
    set muted(m) {
      this.setMuted(m);
    },
    setMuted(m) {
      muted = m;
      settle(0.18);
    },
    cosmos(v) {
      level = v;
      live()?.cosmos(v);
    },
    sfx: {
      riffle: (index, speed) => live()?.sfx.riffle(index, speed),
      packLift: () => live()?.sfx.packLift(),
      packWhoosh: () => live()?.sfx.packWhoosh(),
      packLand: () => live()?.sfx.packLand(),
      tear: (progress, velocity) => live()?.sfx.tear(progress, velocity),
      tearDone: () => live()?.sfx.tearDone(),
      slide: (progress, velocity) => live()?.sfx.slide(progress, velocity),
      cardOut: (kind) => live()?.sfx.cardOut(kind),
      flip: () => live()?.sfx.flip(),
      reveal: (kind, reversed, suit, mood) => live()?.sfx.reveal(kind, reversed, suit, mood),
      turn: (reversed) => live()?.sfx.turn(reversed),
      note: (index) => live()?.sfx.note(index),
      cardDown: () => live()?.sfx.cardDown(),
      dive: () => live()?.sfx.dive(),
      surface: () => live()?.sfx.surface(),
      ui: () => live()?.sfx.ui(),
    },
    enterWorld(recipe) {
      if (dead) return { cue() {}, stop() {} };
      if (engine) return engine.enterWorld(recipe);
      const slot = { recipe, world: null as World | null };
      waiting.add(slot);
      return {
        cue: (phase) => slot.world?.cue(phase),
        stop() {
          waiting.delete(slot);
          slot.world?.stop();
        },
      };
    },
    prepare(recipe) {
      if (dead || prepared.has(recipe)) return;
      prepared.add(recipe);
      if (studio) studio.postMessage(recipe);
      else live()?.prepare(recipe);
    },
    dispose,
  };
}
