/** A worker of its own for the far world, once: two seconds of work, which between pictures were half a minute of five milliseconds in every one of them. */
import { Atlas } from '../atlas';
import { regions } from '../plan';
import { atlas as everywhere } from '../shapes';
import { buffersOf, draw, type Drawn } from './sketch';

export type Sketched = { drawn: Drawn } | { error: string };
const self = globalThis as unknown as Worker;
self.onmessage = ({ data }: MessageEvent<{ proof: boolean }>) => {
  try {
    const run = draw(data.proof ? everywhere : new Atlas(regions));
    let step = run.next();
    while (!step.done) step = run.next();
    self.postMessage({ drawn: step.value } satisfies Sketched, buffersOf(step.value));
  } catch (e) {
    self.postMessage({ error: e instanceof Error ? (e.stack ?? e.message) : String(e) } satisfies Sketched);
  }
};
