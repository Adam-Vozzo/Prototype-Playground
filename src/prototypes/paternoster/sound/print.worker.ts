/** Draws recordings off the main thread. Send it names, most urgent first; a new list replaces what's left of the old one. */
import { make } from './prints';

let queue: string[] = [];
let going = false;
const send = self.postMessage.bind(self) as (m: unknown, t?: Transferable[]) => void;

function next(): void {
  const key = queue.shift();
  if (key === undefined) {
    going = false;
    send('idle');
    return;
  }
  try {
    const p = make(key);
    send(p, p.chs.map((c) => c.buffer));
  } catch (e) {
    send({ failed: key, why: String(e) });
  }
  // let a newer list in between recordings
  setTimeout(next, 0);
}
self.onmessage = (e: MessageEvent<string[]>) => {
  queue = e.data;
  if (!going) {
    going = true;
    next();
  }
};
