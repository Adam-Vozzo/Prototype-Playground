// Only so many browsers that draw at once, whoever starts them, first come first served: `await take()` before you open one, `drop()` when it is closed.
// As many more for blind ones (shot.mjs --blind), with a queue of their own, `take(true)`: a short walk doesn't wait behind an album.
// How many: half the cores, or UNDERLOOM_BROWSERS (browser.mjs).
import { closeSync, openSync, readdirSync, readFileSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import { uptime } from 'node:os';
import { places as many, scratch } from './browser.mjs';

const PLACES = Array.from({ length: many }, (_, i) => `draw${i}`),
  BLIND = PLACES.map((_, i) => `eyeless${i}`),
  dir = scratch('queue');
let mine = null,
  ticket = null;
const away = (f) => {
  try {
    unlinkSync(`${dir}/${f}`);
  } catch {
    /* somebody else was quicker */
  }
};
const alive = (pid) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch (e) {
    return e.code !== 'ESRCH';
  }
};
/** From before the machine was last started: its number may be somebody else's by now. */
const old = (f) => {
  try {
    return statSync(`${dir}/${f}`).mtimeMs < Date.now() - uptime() * 1000 - 5000;
  } catch {
    return false;
  }
};
export async function take(blind = false) {
  const wait = blind ? 'blind-' : 'wait-',
    places = blind ? BLIND : PLACES;
  ticket = `${wait}${Date.now()}-${process.pid}`;
  writeFileSync(`${dir}/${ticket}`, '');
  for (;;) {
    // Whoever is longest here goes first. Tickets of the dead don't count.
    const first = readdirSync(dir)
      .filter((f) => f.startsWith(wait) && ((alive(+f.split('-')[2]) && !old(f)) || away(f)))
      .sort()[0];
    for (const i of first === ticket ? places : [])
      try {
        const fd = openSync(`${dir}/${i}`, 'wx');
        writeFileSync(fd, String(process.pid));
        closeSync(fd);
        mine = i;
        away(ticket);
        ticket = null;
        return;
      } catch {
        const pid = +(() => {
          try {
            return readFileSync(`${dir}/${i}`, 'utf8');
          } catch {
            return 0;
          }
        })();
        if ((pid && !alive(pid)) || old(i)) away(i);
      }
    await new Promise((r) => setTimeout(r, 250 + Math.random() * 250));
  }
}
export function drop() {
  for (const f of [mine, ticket]) if (f) away(f);
  mine = ticket = null;
}
process.on('exit', drop);
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => process.exit(1));
