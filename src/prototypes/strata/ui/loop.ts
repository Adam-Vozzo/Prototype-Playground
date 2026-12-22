// Six seconds of the living scene that repeat without a seam. Every frame is drawn on purpose, so a slow phone only takes longer.
import { STEP, type Shot, type Stage } from '../view/stage';
import { mp4 } from './mp4';

export const SECONDS = 6;
const N = Math.round(SECONDS / STEP); // steps in the loop
const FADE = Math.round(1 / STEP); // steps over which the end melts into the beginning
const TWICE = 2; // each step is held for two video frames, because some apps refuse fewer than 24 a second
const RATE = Math.round(1 / STEP) * TWICE;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

interface Sink {
  /** The frame at full size, and the same one at one pixel per art pixel. */
  add(big: HTMLCanvasElement, small: HTMLCanvasElement, i: number): Promise<void>;
  end(): Promise<Blob>;
  drop(): void;
}
const wait = (ms = 0) => new Promise<void>((ok) => setTimeout(ok, ms));

/** The best way: encode each frame, however long that takes. */
async function encoder(c: HTMLCanvasElement): Promise<Sink | null> {
  if (typeof VideoEncoder === 'undefined') return null;
  const { width, height } = c;
  const bitrate = Math.round(Math.max(5e6, Math.min(14e6, width * height * 6)));
  let config: VideoEncoderConfig | null = null;
  for (const codec of ['avc1.640028', 'avc1.4d0028', 'avc1.42e028']) {
    const want: VideoEncoderConfig = { codec, width, height, bitrate, framerate: RATE, latencyMode: 'quality', avc: { format: 'avc' } };
    const can = await VideoEncoder.isConfigSupported(want).catch(() => null);
    if (can?.supported) {
      config = want;
      break;
    }
  }
  if (!config) return null;
  const frames: { data: Uint8Array; key: boolean }[] = [];
  let setup: Uint8Array | null = null;
  let colour: VideoColorSpaceInit | undefined;
  let bad: Error | null = null;
  let last = -1;
  const enc = new VideoEncoder({
    output: (chunk, meta) => {
      const d = meta?.decoderConfig;
      if (d?.description) {
        const b = d.description;
        setup = ArrayBuffer.isView(b) ? new Uint8Array(b.buffer, b.byteOffset, b.byteLength).slice() : new Uint8Array(b as ArrayBuffer).slice();
        colour = d.colorSpace;
      }
      if (chunk.timestamp <= last) bad = new Error('frames out of order');
      last = chunk.timestamp;
      const data = new Uint8Array(chunk.byteLength);
      chunk.copyTo(data);
      frames.push({ data, key: chunk.type === 'key' });
    },
    error: (e) => (bad = e),
  });
  enc.configure(config);
  return {
    async add(canvas, _, i) {
      while (enc.encodeQueueSize > 4 && !bad) await wait(4);
      if (bad) throw bad;
      for (let k = 0; k < TWICE; k++) {
        const n = i * TWICE + k;
        const f = new VideoFrame(canvas, { timestamp: Math.round((n * 1e6) / RATE), duration: Math.round(1e6 / RATE) });
        enc.encode(f, { keyFrame: n % (RATE * 2) === 0 });
        f.close();
      }
    },
    async end() {
      await enc.flush();
      if (bad) throw bad;
      enc.close();
      if (!setup || frames.length !== N * TWICE) throw new Error('the encoder left frames out');
      return mp4({ width, height, rate: RATE, setup, colour, frames });
    },
    drop: () => enc.state !== 'closed' && enc.close(),
  };
}

const TYPES = ['video/mp4;codecs=avc1.640028', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'];
const recordable = () => (typeof MediaRecorder === 'undefined' || !HTMLCanvasElement.prototype.captureStream ? undefined : TYPES.find((t) => MediaRecorder.isTypeSupported(t)));
/** Where that's missing: draw everything first, then play it once at the right speed and film that. */
function recorder(c: HTMLCanvasElement, signal: AbortSignal): Sink | null {
  const type = recordable();
  if (!type) return null;
  const stream = c.captureStream(RATE);
  const rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 12e6 });
  const parts: Blob[] = [];
  const frames: ImageBitmap[] = [];
  const stop = () => {
    stream.getTracks().forEach((t) => t.stop());
    for (const f of frames.splice(0)) f.close();
  };
  rec.ondataavailable = (e) => e.data.size && parts.push(e.data);
  return {
    async add(_, small) {
      frames.push(await createImageBitmap(small));
    },
    async end() {
      const g = c.getContext('2d')!;
      const done = new Promise<void>((ok) => (rec.onstop = () => ok()));
      g.drawImage(frames[0], 0, 0, c.width, c.height);
      rec.start();
      const t0 = performance.now();
      for (let i = 0; i < frames.length; i++) {
        if (signal.aborted) throw new DOMException('Stopped', 'AbortError');
        g.drawImage(frames[i], 0, 0, c.width, c.height);
        await wait(Math.max(0, t0 + (i + 1) * STEP * 1000 - performance.now()));
      }
      rec.stop();
      await done;
      stop();
      return new Blob(parts, { type: type.split(';')[0] });
    },
    drop() {
      if (rec.state !== 'inactive') rec.stop();
      stop();
    },
  };
}
export const canLoop = () => typeof VideoEncoder !== 'undefined' || !!recordable();

/** The most whole-number scale that common phones will still play: level 4.0, and no side past 1920. */
function scaleFor(w: number, h: number): number {
  let s = 1;
  const fits = (k: number) => Math.max(w, h) * k <= 1920 && Math.ceil((w * k) / 16) * Math.ceil((h * k) / 16) <= 8192;
  while (fits(s + 1)) s++;
  return s;
}

/** `show` is painted with each frame as it is made, so the wait is worth watching. */
export async function record(stage: Stage, shot: Shot, show: HTMLCanvasElement, signal: AbortSignal, progress: (part: number) => void): Promise<Blob> {
  const { w, h } = shot;
  const s = scaleFor(w, h);
  const big = document.createElement('canvas');
  big.width = w * s;
  big.height = h * s;
  const out = big.getContext('2d', { alpha: false })!;
  out.imageSmoothingEnabled = false;
  const ctx = show.getContext('2d')!;
  const run = async (sink: Sink): Promise<Blob> => {
    const first: ImageData[] = [];
    const t0 = stage.step + 1;
    try {
      // Steps 0 to FADE are only kept, to be mixed into the end. The file then starts where they stop.
      for (let i = 0; i < N + FADE; i++) {
        if (signal.aborted) throw new DOMException('Stopped', 'AbortError');
        stage.shoot(ctx, shot, t0 + i, i / N);
        if (i < FADE) first.push(ctx.getImageData(0, 0, w, h));
        else {
          if (i >= N) {
            // Dissolve in a dot pattern, so no colour appears that isn't already in the picture.
            const now = ctx.getImageData(0, 0, w, h);
            const a = new Uint32Array(now.data.buffer);
            const b = new Uint32Array(first[i - N].data.buffer);
            const part = (i - N + 1) / (FADE + 1);
            for (let y = 0, q = 0; y < h; y++) for (let x = 0; x < w; x++, q++) if ((BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16 < part) a[q] = b[q];
            ctx.putImageData(now, 0, 0);
          }
          out.drawImage(show, 0, 0, big.width, big.height);
          await sink.add(big, show, i - FADE);
        }
        progress((i + 1) / (N + FADE));
        await wait();
      }
      if (signal.aborted) throw new DOMException('Stopped', 'AbortError');
      return await sink.end();
    } catch (e) {
      sink.drop();
      throw e;
    }
  };
  stage.holding = true;
  try {
    const best = await encoder(big);
    if (best) {
      try {
        return await run(best);
      } catch (e) {
        if (signal.aborted) throw e;
      }
    }
    const film = recorder(big, signal);
    if (!film) throw new Error('no-video');
    return await run(film);
  } finally {
    stage.release();
  }
}
