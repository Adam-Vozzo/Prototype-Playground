// At most two browsers that draw at once, whoever starts them, first come first served: `await take()` before you open one, `drop()` when it is closed.
// Two more for blind ones (shot.mjs --blind), with a queue of their own, `take(true)`: a short walk doesn't wait behind an album.
import { closeSync, mkdirSync, openSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';

const PLACES = ['0', '1'],
  BLIND = ['b', 'c'],
  dir = '/tmp/underloom-locks';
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
export async function take(blind = false) {
  const wait = blind ? 'blind-' : 'wait-',
    places = blind ? BLIND : PLACES;
  mkdirSync(dir, { recursive: true });
  ticket = `${wait}${Date.now()}-${process.pid}`;
  writeFileSync(`${dir}/${ticket}`, '');
  for (;;) {
    // Whoever is longest here goes first. Tickets of the dead don't count.
    const first = readdirSync(dir)
      .filter((f) => f.startsWith(wait) && (alive(+f.split('-')[2]) || away(f)))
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
        if (pid && !alive(pid)) away(i);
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
