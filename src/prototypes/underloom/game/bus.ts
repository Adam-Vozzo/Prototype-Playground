import type { Events } from './types';

type Fn<K extends keyof Events> = (e: Events[K]) => void;

/** Typed events. `on` returns an unsubscribe function; area-scoped listeners go through `scope()`. */
export class Bus {
  private map = new Map<keyof Events, Set<Fn<never>>>();
  on<K extends keyof Events>(name: K, fn: Fn<K>): () => void {
    let set = this.map.get(name);
    if (!set) this.map.set(name, (set = new Set()));
    set.add(fn as Fn<never>);
    return () => set.delete(fn as Fn<never>);
  }
  emit<K extends keyof Events>(name: K, e: Events[K]) {
    const set = this.map.get(name);
    if (set) for (const fn of [...set]) (fn as Fn<K>)(e);
  }
  clear() {
    this.map.clear();
  }
}
