/**
 * Off the main thread: runs shapes, bakes their light, builds their search trees and paints the textures they use. One job at a
 * time; stream.ts decides what is next.
 */
import { buffers, type Shaped } from './bake';
import { makeShape } from './shapes';
import { known, pixels, type Paint } from '../look/paint';

export type Job = { job: number; room: string; have: string[]; flags: string[]; blind: boolean } | { job: number; paint: string };
export interface Done {
  job: number;
  shaped?: Shaped;
  paints: Paint[];
  error?: string;
}
const self = globalThis as unknown as Worker;
const send = (d: Done, hand: ArrayBuffer[] = []) => self.postMessage(d, hand);

self.onmessage = async ({ data }: MessageEvent<Job>) => {
  const paints: Paint[] = [];
  try {
    if ('paint' in data) {
      if (known(data.paint)) paints.push(pixels(data.paint));
    }
    else {
      const run = makeShape(data.room, data.flags, data.blind);
      let step = await run.next();
      while (!step.done) step = await run.next();
      const shaped = step.value,
        have = new Set(data.have);
      for (const { tex } of shaped.meshes)
        if (!data.blind && !have.has(tex) && known(tex)) {
          have.add(tex);
          paints.push(pixels(tex));
        }
      return send({ job: data.job, shaped, paints }, [...buffers(shaped), ...paints.map((p) => p.data.buffer as ArrayBuffer)]);
    }
    send({ job: data.job, paints }, paints.map((p) => p.data.buffer as ArrayBuffer));
  } catch (e) {
    send({ job: data.job, paints: [], error: e instanceof Error ? (e.stack ?? e.message) : String(e) });
  }
};
