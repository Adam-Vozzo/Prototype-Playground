import { render, type InstrumentId } from './synth';

addEventListener('message', (e: MessageEvent<{ id: InstrumentId; root: number }>) => {
  const { id, root } = e.data, clip = render(id, root);
  (postMessage as unknown as (m: unknown, t: Transferable[]) => void)({ id, root, clip }, clip.ch.map((c) => c.buffer));
});
