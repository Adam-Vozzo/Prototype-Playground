// Live thumbnails. A second worker draws them, so they never hold up the scene you're working on.
import type { FromWorker, Subject, ToWorker } from '../engine/bake.worker.ts';
import { BIOME } from '../engine/biomes.ts';
import { LUT_H, LUT_W, buildLut, inksAt } from '../engine/colour.ts';
import type { BiomeId, Strung } from '../engine/world.ts';
import { Life } from '../view/life.ts';
import type { Renderer } from '../view/renderer.ts';

export class Thumbs {
  private worker: Worker | null = null;
  private no = 0;
  private asks = new Map<number, (m: Extract<FromWorker, { type: 'shot' }>) => void>();
  private queue: { c: HTMLCanvasElement; ask: number; go: () => void; drop: () => void }[] = [];
  private busy = false;
  private signal: AbortSignal;
  constructor(signal: AbortSignal) {
    this.signal = signal;
    signal.addEventListener('abort', () => this.worker?.terminate());
  }

  /** Draw a subject into a canvas. Resolves false if something newer was asked of the same canvas. */
  draw(c: HTMLCanvasElement, of: Subject): Promise<boolean> {
    if (this.signal.aborted) return Promise.resolve(false);
    this.worker ??= this.start();
    const ask = ++this.no;
    c.dataset.ask = String(ask);
    c.classList.add('is-waiting');
    const { width: w, height: h } = c;
    return new Promise((ok) => {
      this.asks.set(ask, (m) => {
        if (c.dataset.ask !== String(ask)) return ok(false);
        c.getContext('2d')!.putImageData(new ImageData(m.pixels as Uint8ClampedArray<ArrayBuffer>, m.w, m.h), 0, 0);
        c.classList.remove('is-waiting');
        ok(true);
      });
      this.queue.push({
        c, ask,
        go: () => this.worker!.postMessage({ type: 'shot', of, w, h, ask } satisfies ToWorker),
        drop: () => {
          this.asks.delete(ask);
          ok(false);
        },
      });
      queueMicrotask(() => this.next());
    });
  }

  /** One at a time, skipping pictures nobody is waiting for any more, so typing never builds up a backlog. */
  private next(): void {
    if (this.busy) return;
    for (let q = this.queue.shift(); q; q = this.queue.shift()) {
      if (q.c.dataset.ask === String(q.ask) && q.c.isConnected) {
        this.busy = true;
        q.go();
        return;
      }
      q.drop();
    }
  }

  private start(): Worker {
    const w = new Worker(new URL('../engine/bake.worker.ts', import.meta.url), { type: 'module' });
    w.onmessage = (e: MessageEvent<FromWorker>) => {
      if (e.data.type !== 'shot') return;
      this.asks.get(e.data.ask)?.(e.data);
      this.asks.delete(e.data.ask);
      this.busy = false;
      this.next();
    };
    return w;
  }

  /** Strung things are drawn by the moving layer, so their pictures are too. */
  strung(c: HTMLCanvasElement, kind: string, biome: BiomeId): void {
    const { width: w, height: h } = c;
    let buf: Uint8Array = new Uint8Array(0);
    const flat = { vw: w, vh: h, project: (x: number, y: number) => [x, y], unproject: (x: number, y: number) => [x, y], strands: (b: Uint8Array) => (buf = b) } as unknown as Renderer;
    const life = new Life(flat);
    const free = kind === 'cord' || kind === 'vine' || kind === 'cloth';
    const s: Strung = { id: 1, kind, x0: free ? w / 2 : 2, y0: free ? 2 : h * 0.24, z0: 14, x1: free ? w / 2 : w - 3, y1: free ? h - 12 : h * 0.34, z1: 14, sag: free ? -1 : h * 0.42, v: 20 };
    life.strung = [s];
    life.draw(3, 0.4, 0, true);
    const mood = { ...BIOME[biome].mood, foggy: 0.1, time: 1 };
    const lut = new Uint8Array(LUT_W * LUT_H * 4);
    buildLut(inksAt(BIOME[biome], 1), mood, lut);
    const img = new ImageData(w, h);
    for (let i = 0; i < w * h; i++) {
      const a = buf[i * 4];
      const z = buf[i * 4 + 2];
      if (!z) continue;
      const slot = (a >> 2) & 3;
      const q = a >> 4;
      const row = slot === 3 ? 216 + q : ((a & 3) - 1) * 2 + 1 + (slot === 0 ? buf[i * 4 + 1] * 6 : slot === 1 ? 24 + q * 6 : 120 + q * 6);
      img.data.set(lut.subarray((row * LUT_W + 14) * 4, (row * LUT_W + 14) * 4 + 4), i * 4);
    }
    c.getContext('2d')!.putImageData(img, 0, 0);
  }
}
