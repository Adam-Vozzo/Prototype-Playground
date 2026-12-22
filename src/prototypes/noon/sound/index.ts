/**
 * Sound. The score is laid out on the land (score.ts), so it only moves when you
 * walk east or west; each moment found gives its hour a part and a bell.
 *
 * Names for `b.sound(name, x, y, z, gain?, pitch?)`. Pitch is a speed (1 = as made).
 *   stone     5.6 s  huge slow grind that ends in a thud
 *   thud      0.9 s  something heavy landing
 *   step      0.7 s  one slow heavy footstep
 *   rise      3.2 s  a rush of air going up        fall      1.5 s  and coming down
 *   shatter   3.0 s  glass or glazed clay breaking
 *   creak     1.9 s  old wood under load
 *   cloth     1.6 s  a few flaps of heavy cloth     curtain   4.6 s  a long one, drawn on rings
 *   splash    1.8 s  water                          wind      5.0 s  one long gust
 *   whisper   2.6 s  voices without words           breath    5.2 s  something very large, breathing
 *   tick      0.2 s  one tick of a clock            clap      0.4 s  a folding seat dropping shut
 *   applause  6.5 s  hundreds of them               lamp      2.6 s  a lamp coming on
 *   switch           a thunk and three small notes (the core plays it when any switch ball is touched)
 *   bloom            a swell and an opening run of notes, in the harmony of the hour
 *   chime            three glass notes, likewise    chord            a held one    bell   one big bell
 *   rod:<n> rung:<n> the nth note of the hour's scale, plucked: the Harp, the Level Stair
 *   of:<id>          a moment's own phrase (of:dial, of:well …), used at the end
 * Anything else is ignored. The giants and the things yesterday started sound by
 * themselves, from where they stand: things.ts.
 */
import { createAudio } from '../../../lib/audio';
import type { Day } from '../time';
import { Engine } from './engine';

export interface SoundFrame {
  hour: number;
  /** Signed change in hour since last frame. */
  dHour: number;
  day: Day;
  x: number;
  y: number;
  z: number;
  yaw: number;
  /** 0 standing, 1 walking, about 1.8 running. */
  pace: number;
  /** What is underfoot: land, solid, shadow, sea or air. */
  on: string;
  dt: number;
  time: number;
  /** Ids of the moments found so far, in the order found. */
  found: string[];
  /** What yesterday has started: boat, buoy, egg … */
  flags?: string[];
  /** Untouched red balls near the player. heat: 0–1, how nearly your shadow reaches it. */
  orbs: { x: number; y: number; z: number; heat: number; moment: boolean }[];
}
export interface Sound {
  /** Call from a tap or key handler. Safe to call again. */
  start(): void;
  setOn(on: boolean): void;
  setPaused(paused: boolean): void;
  update(f: SoundFrame): void;
  /** Point sounds by name; unknown names are ignored. */
  play(name: string, x: number, y: number, z: number, gain?: number, pitch?: number): void;
  /** One of the thirteen was just found. */
  moment(id: string): void;
  /** Crossing midnight into another day. */
  cross(day: Day): void;
}

export function createSound(signal: AbortSignal): Sound {
  let ctx: AudioContext | null = null, engine: Engine | null = null;
  let on = true, paused = false, timer = 0, warmer = 0;

  const audible = () => on && !paused && !document.hidden;
  /** Fade, and stop the clock once silent so nothing runs in the background. */
  function settle() {
    if (!ctx || !engine || signal.aborted) return;
    clearTimeout(timer);
    if (audible()) {
      void ctx.resume();
      engine.level(1, 0.5);
    } else {
      engine.level(0, 0.2);
      const c = ctx;
      timer = window.setTimeout(() => !audible() && c.state === 'running' && void c.suspend().catch(() => {}), 360);
    }
  }
  const ready = () => (engine && ctx && ctx.state === 'running' && audible() ? engine : null);
  document.addEventListener('visibilitychange', settle, { signal });
  signal.addEventListener('abort', () => {
    clearTimeout(timer);
    clearTimeout(warmer);
    engine = null;
    ctx = null;
  }, { once: true });

  return {
    start() {
      if (signal.aborted) return;
      if (!ctx) {
        try {
          ctx = createAudio(signal);
          engine = new Engine(ctx);
        } catch {
          ctx = engine = null; // no audio here: the world still works
          return;
        }
        const warm = () => {
          if (engine?.warm()) warmer = window.setTimeout(warm, 24);
        };
        warm();
      }
      settle();
    },
    setOn(v) {
      on = v;
      settle();
    },
    setPaused(v) {
      paused = v;
      settle();
    },
    update: (f) => ready()?.update(f),
    play: (name, x, y, z, gain, pitch) => ready()?.play(name, x, y, z, gain, pitch),
    moment: (id) => ready()?.moment(id),
    cross: (day) => ready()?.cross(day),
  };
}
