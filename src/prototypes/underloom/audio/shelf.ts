/** Sounds that have been made, on the side that plays them. Asks the oven for what is missing, the urgent first, and lets go of what is stale. */
import type { List, Order, Tray } from './oven.ts';
import type { Space } from './space.ts';

interface Jar {
  tapes: Float32Array[];
  sr: number;
  buffer: AudioBuffer | null;
  bytes: number;
  used: number;
}
/** About ten minutes of sound. A region needs a third of it. */
const ROOM = 56e6;

export class Shelf {
  list: List | null = null;
  /** Told once, when it is known what there is. */
  opened: ((list: List) => void) | null = null;
  private jars = new Map<string, Jar>();
  private queue = new Map<string, { order: Order; rank: number }>();
  private baking = 0;
  private bytes = 0;
  private clock = 0;
  private oven: { send(o: Order): void; stop(): void } | null = null;
  /** For the checks. */
  made = 0;
  constructor() {
    const take = (t: Tray) => {
      if ('list' in t) this.opened?.((this.list = t.list));
      else {
        this.baking--;
        this.made++;
        const bytes = t.tapes.reduce((s, v) => s + v.byteLength, 0);
        this.jars.set(t.key, { tapes: t.tapes, sr: t.sr, buffer: null, bytes, used: ++this.clock });
        this.bytes += bytes;
        this.tidy();
      }
      this.next();
    };
    const byHand = () =>
      void import('./oven.ts').then(({ bake, list }) => {
        // No workers here: one at a time, between frames.
        this.oven = { send: (o) => void setTimeout(() => take(bake(o)), 8), stop() {} };
        this.baking = 0;
        take({ list: list() });
      });
    try {
      const w = new Worker(new URL('./oven.ts', import.meta.url), { type: 'module' });
      w.onmessage = ({ data }: MessageEvent<Tray>) => take(data);
      w.onerror = () => {
        if (this.list) return;
        w.terminate();
        byHand();
      };
      this.oven = { send: (o) => w.postMessage(o), stop: () => w.terminate() };
    } catch {
      byHand();
    }
  }
  private next() {
    // Two at a time, so that something urgent never waits for more than one.
    while (this.list && this.oven && this.baking < 2 && this.queue.size) {
      let best: [string, { order: Order; rank: number }] | null = null;
      for (const e of this.queue) if (!best || e[1].rank > best[1].rank) best = e;
      this.queue.delete(best![0]);
      this.baking++;
      this.oven.send(best![1].order);
    }
  }
  /** Have it made. Higher `rank` first. */
  want(order: Order, rank = 0) {
    if (this.jars.has(order.key)) return;
    const q = this.queue.get(order.key);
    if (q) q.rank = Math.max(q.rank, rank);
    else this.queue.set(order.key, { order, rank });
    this.next();
  }
  /** Any version of it that could be played now. */
  any(name: string, takes: number, first: number, gap = '#') {
    for (let i = 0; i < takes; i++) if (this.jars.has(`${name}${gap}${(first + i) % takes}`)) return (first + i) % takes;
    return -1;
  }
  /** Seconds of the version of it that comes nearest to `long`; 0 if there is none. Keys are 'name#take@milliseconds'. */
  nearest(name: string, long: number) {
    let best = 0;
    for (const k of this.jars.keys())
      if (k.startsWith(name + '#0@')) {
        const n = +k.slice(name.length + 3) / 1000;
        if (!best || Math.abs(n - long) < Math.abs(best - long)) best = n;
      }
    return best;
  }
  /** What must not be let go of, however long nobody asks for it: the warnings of a fight that is on. */
  keep = new Set<string>();
  has(key: string) {
    return this.jars.has(key);
  }
  /** Ready to play, or null; and then it is on its way. */
  get(ctx: BaseAudioContext, order: Order, rank = 5): AudioBuffer | null {
    const j = this.jars.get(order.key);
    if (!j) return this.want(order, rank), null;
    j.used = ++this.clock;
    if (!j.buffer) {
      if (!j.tapes.length) return null;
      j.buffer = ctx.createBuffer(j.tapes.length, j.tapes[0].length, j.sr);
      j.tapes.forEach((t, c) => j.buffer!.copyToChannel(t as Float32Array<ArrayBuffer>, c));
      j.tapes = [];
    }
    return j.buffer;
  }
  room(ctx: BaseAudioContext, name: Space) {
    return this.get(ctx, { key: `~${name}@${ctx.sampleRate}`, sort: 'space', name, sr: ctx.sampleRate }, 9);
  }
  private tidy() {
    if (this.bytes < ROOM) return;
    const old = [...this.jars].sort((a, b) => a[1].used - b[1].used);
    for (const [k, j] of old) {
      if (this.bytes < ROOM * 0.85) break;
      if (k[0] === '~' || this.keep.has(k) || j.used > this.clock - 24) continue;
      this.jars.delete(k);
      this.bytes -= j.bytes;
    }
  }
  /** Nothing asked for and not begun is needed after all: the hero went another way. */
  forget(under: number) {
    for (const [k, q] of this.queue) if (q.rank < under) this.queue.delete(k);
  }
  get size() {
    return { jars: this.jars.size, bytes: this.bytes, waiting: this.queue.size + this.baking };
  }
  stop() {
    this.oven?.stop();
    this.queue.clear();
    this.jars.clear();
    this.bytes = 0;
  }
}
