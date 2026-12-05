// The per-tick event list. Double-buffered: during tick N, `emit` collects tick N's events and
// `now` holds tick N-1's, so every listener in a tick hears the same list whatever its index.
// `flip()` (step 0 of Sim.tick) makes the collected events `now` and starts a new list.
// Node-safe. The two arrays are reused; only the event objects themselves are new.
import type { EventBus, SimEvent } from '../contracts';

export function createEvents(): EventBus {
  let now: SimEvent[] = [];
  let next: SimEvent[] = [];
  return {
    get now() { return now; },
    emit(e: SimEvent) { next.push(e); },
    flip() {
      const t = now;
      now = next;
      next = t;
      next.length = 0;
    },
  };
}
