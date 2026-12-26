/** The workshop: hands rooms to the workers in the order they are wanted, and takes back arrays and painted sheets. */
import type * as T from 'three';
import { blind } from '../game/blind';
import { adopt, painted, textureNames } from '../look/paint';
import { bytes, type Shaped } from './bake';
import type { Done, Job } from './worker';

/** Finished rooms are kept after they have been taken down, up to this many bytes, so that turning back costs next to nothing. */
const KEEP = 56e6;
/** A worker that says nothing for this many seconds has lost its way. */
const PATIENCE = 25;

interface Bench {
  worker: Worker;
  room: string | null;
  job: number;
  since: number;
  /** Has it ever answered? One that breaks before that can't run here at all. */
  proven: boolean;
}

export class Works {
  /** Rooms wanted, most urgent first. */
  private wanted: string[] = [];
  private done = new Map<string, Shaped>();
  private benches: Bench[] = [];
  private jobs = 0;
  private closed = false;
  /** No worker to be had: shape rooms here, a little at a time. */
  alone = false;
  private busy = false;
  /** Sheets that have come in and not been sent to the card. */
  fresh: T.Texture[] = [];
  /** How long each room took, for the reports. */
  tally: Record<string, Shaped['ms']> = {};
  private paints: string[] | null = null;

  /** The events that have happened, for shapes that depend on them. */
  private flags: () => string[];

  constructor(flags: () => string[], hands = (navigator.hardwareConcurrency || 2) >= 4 ? 2 : 1) {
    this.flags = flags;
    if (new URLSearchParams(location.hash.split('?')[1] ?? '').get('worker') === '0') this.alone = true;
    else for (let i = 0; i < hands; i++) this.hire();
  }
  private hire() {
    let worker: Worker;
    try {
      worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
    } catch (e) {
      this.solo(e);
      return;
    }
    const b: Bench = { worker, room: null, job: 0, since: 0, proven: false };
    this.benches.push(b);
    worker.onmessage = ({ data }: MessageEvent<Done>) => this.back(b, data);
    worker.onerror = (e) => {
      e.preventDefault();
      if (!b.proven) return this.solo(e.message);
      this.drop(b, `The worker stopped: ${e.message}`);
    };
  }
  /** Old browsers and strict pages have no module workers. Everything still works, only less smoothly. */
  private solo(why: unknown) {
    if (this.closed || this.alone) return;
    console.warn('underloom: no worker, so rooms are made on the main thread.', why);
    this.alone = true;
    for (const b of this.benches.splice(0)) b.worker.terminate();
    this.turn();
  }
  private drop(b: Bench, why: string) {
    const { room } = b;
    b.worker.terminate();
    this.benches = this.benches.filter((o) => o !== b);
    if (room) this.done.set(room, empty(room, why));
    if (!this.closed) this.hire();
  }
  private back(b: Bench, d: Done) {
    b.proven = true;
    if (d.still) return void (b.since = performance.now());
    for (const p of d.paints) {
      const t = adopt(p);
      if (t) this.fresh.push(t);
    }
    const { room } = b;
    b.job = 0;
    b.room = null;
    if (room) this.store(room, d.shaped ?? empty(room, d.error ?? 'The worker had nothing to say'));
    this.turn();
  }
  private store(id: string, s: Shaped) {
    this.tally[id] = s.ms;
    this.done.set(id, s);
    let size = 0;
    for (const [k, v] of [...this.done].reverse()) if ((size += bytes(v)) > KEEP && k !== id && !this.wanted.includes(k)) this.done.delete(k);
  }
  /** What is needed now, in order. Replaces the last list. */
  want(ids: string[]) {
    this.wanted = ids;
    this.turn();
  }
  /** Paint the rest of the sheets when there is nothing better to do, for the parts of rooms that aren't made in the worker. */
  prepare() {
    if (blind) return;
    this.paints = textureNames();
    this.turn();
  }
  get(id: string): Shaped | null {
    const s = this.done.get(id);
    if (!s) return null;
    if (this.stale(s)) {
      // It has been made for a world that is no more.
      this.done.delete(id);
      this.turn();
      return null;
    }
    // Last asked for, last thrown out.
    this.done.delete(id);
    this.done.set(id, s);
    return s;
  }
  /** Would it come out differently now? */
  stale(s: { asked: Shaped['asked'] }) {
    const asked = Object.entries(s.asked);
    if (!asked.length) return false;
    const now = new Set(this.flags());
    return asked.some(([flag, was]) => now.has(flag) !== was);
  }
  private next() {
    return this.wanted.find((id) => !this.done.has(id) && !this.benches.some((b) => b.room === id));
  }
  private turn() {
    if (this.closed) return;
    if (this.alone) return void this.byHand();
    let painting = this.benches.some((b) => b.job && !b.room);
    for (const b of this.benches) {
      if (b.job) continue;
      const room = this.next();
      b.since = performance.now();
      if (room) {
        b.room = room;
        b.job = ++this.jobs;
        b.worker.postMessage({ job: b.job, room, have: painted(), flags: this.flags(), blind } satisfies Job);
      } else if (this.paints && !painting) {
        // One at a time: the other hand stays free for a room.
        painting = true;
        const have = new Set(painted());
        let name: string | undefined;
        while ((name = this.paints.shift()) && have.has(name));
        if (!name) this.paints = null;
        else {
          b.job = ++this.jobs;
          b.worker.postMessage({ job: b.job, paint: name } satisfies Job);
        }
      }
    }
  }
  /** Called now and then. A shape that never ends must not hold a door shut for ever. */
  mind() {
    const now = performance.now();
    for (const b of [...this.benches]) if (b.room && now - b.since > PATIENCE * 1000) this.drop(b, `Nothing was heard of its shape for ${PATIENCE} s, so it was stopped. A loop that never ends?`);
    this.turn();
  }
  private async byHand() {
    if (this.busy) return;
    this.busy = true;
    const { makeShape } = await import('./shapes');
    for (let id; !this.closed && (id = this.next()); ) {
      try {
        const run = makeShape(id, this.flags(), blind);
        let slice = performance.now(),
          step = await run.next();
        while (!step.done) {
          if (performance.now() - slice > 6) {
            await new Promise((r) => setTimeout(r));
            slice = performance.now();
          }
          if (this.closed) return;
          step = await run.next();
        }
        this.store(id, step.value);
      } catch (e) {
        this.store(id, empty(id, e instanceof Error ? (e.stack ?? e.message) : String(e)));
      }
    }
    this.busy = false;
  }
  dispose() {
    this.closed = true;
    for (const b of this.benches.splice(0)) b.worker.terminate();
    this.fresh = [];
    this.done.clear();
  }
}
/** Not even a bare room could be made. The hero is caught by the world's own floor (`rescue` in player.ts). */
const empty = (id: string, broken: string): Shaped => ({
  id, broken, meshes: [], solid: null, lamps: [], zones: [], bars: [], marks: {}, halos: [], waters: [], mists: [], far: true, asked: {}, tris: 0, ms: { shape: 0, tree: 0, light: 0 },
});
