// The frame loop (ENGINE.md 3.2 steps a, b and f): a requestAnimationFrame accumulator at the
// fixed TICK_HZ, at most MAX_TICKS_PER_FRAME ticks per frame (beyond that the game slows down
// instead of spiralling), no frame drawn when no tick is due, a pause while the tab is hidden,
// and freeze / time-scale hooks for the debug API. Browser only.
// Rest (RULINGS R4, ENGINE.md 5.3): while `burst()` says so (the player is curled in a den), a
// frame that is due runs exactly that many ticks (6) instead of the accumulator's count, so time
// runs six times faster; it drops back as soon as the player uncurls, mid-frame included.
import { DT, MAX_TICKS_PER_FRAME } from '../contracts';

export interface LoopHooks {
  tick(): void;                          // one fixed step and its cosmetic step
  frame(ticks: number, now: number): void;   // draw after `ticks` (>= 1) ticks ran this frame
  idle(frameStart: number): void;        // background work after the frame
  burst(): number;                       // ticks a due frame must run regardless of the accumulator (0 = normal)
}

export interface Loop {
  frozen: boolean;                       // no ticks and no frames; render() and stepTicks() still work
  paused: boolean;                       // the pause menu: like frozen, but idle work continues
  timeScale: number;
  stop(): void;
}

export function startLoop(hooks: LoopHooks, signal: AbortSignal): Loop {
  let raf = 0, last = -1, acc = 0, stopped = false;
  let hidden = document.visibilityState === 'hidden';

  const loop: Loop = {
    frozen: false,
    paused: false,
    timeScale: 1,
    stop() {
      stopped = true;
      cancelAnimationFrame(raf);
    },
  };

  const onFrame = (now: number) => {
    if (stopped) return;
    raf = requestAnimationFrame(onFrame);
    const start = performance.now();
    if (last < 0 || hidden || loop.frozen || loop.paused) {
      last = now;
      acc = 0;
      if (loop.paused && !hidden) hooks.idle(start);
      return;
    }
    acc += (Math.min(250, now - last) / 1000) * loop.timeScale;
    last = now;
    let n = Math.floor(acc / DT + 1e-6);
    if (n === 0) return;                 // no tick due: skip the frame (120 Hz screens draw every second refresh)
    if (n > MAX_TICKS_PER_FRAME) { n = MAX_TICKS_PER_FRAME; acc = 0; }
    else acc = Math.max(0, acc - n * DT);
    let ran = 0;
    for (;;) {
      const b = hooks.burst();
      if (ran >= (b > 0 ? b : n)) break;
      hooks.tick();
      ran++;
    }
    hooks.frame(ran, now);
    hooks.idle(start);
  };

  document.addEventListener('visibilitychange', () => {
    hidden = document.visibilityState === 'hidden';
    last = -1;
  }, { signal });
  signal.addEventListener('abort', () => loop.stop(), { once: true });
  raf = requestAnimationFrame(onFrame);
  return loop;
}
