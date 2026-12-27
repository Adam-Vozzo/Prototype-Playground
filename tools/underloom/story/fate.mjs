// What the town says at every stage of the road the Thread of Fate recommends, beside where the thread goes then. To be read: do the two pull the
// same way? Everything Oakum, Quillon, the Three and Hob say that names a place, somebody to be found, or a thing to be done.
//   node tools/underloom/story/fate.mjs [--all]          --all: every line, not only those that point somewhere
import { stages } from '../plan/fate-stages.mjs';
import { atlas } from '../plan/fate-stages.mjs';
import { blank, close, load, make } from './load.mjs';

const { converse } = await load('people/lines.ts'),
  all = process.argv.includes('--all'),
  POINTS = /drift|snow|wray|creel|dowager|harness|bell|provost|dye|madder|murrey|vat|lamp|treadle|snell|flood|water|card|reader|roll|reed|moth|farthing|crown|thrums|mooring|hatch|hook|stitch|north|south|east|west|\bup\b|down there|below|above|somebody ought|if you/i,
  save = blank(),
  heard = new Set();
let done = new Set();
for (const st of stages()) {
  const first = st.legs[0];
  for (const l of st.legs) {
    // Their rooms count as seen from then on.
    save.seen[l.room] = 1;
  }
  if (first) {
    save.stitches = [...first.has];
    for (const e of first.events) save.events[e] = 1;
  }
  console.log(`\n=== ${st.goal.id}: the thread goes to ${st.goal.room}`);
  for (const who of ['oakum', 'quillon', 'threes', 'hob'])
    for (let n = 0; n < 5; n++) {
      const g = make(save, 'selvage.town');
      g.world = { atlas };
      g.player.has = (t) => (t.startsWith('#') ? !!save.events[t] : save.stitches.includes(t));
      let lines, parting;
      try {
        ({ lines, parting } = converse(g, who));
      } catch (e) {
        console.log(`  ${who} broke: ${String(e).slice(0, 120)}`);
        break;
      }
      const go = (list, deep = 0) => {
        for (const l of list ?? []) {
          const key = who + l.text;
          if (l.text && !heard.has(key) && (all || POINTS.test(l.text))) console.log(`  ${who.padEnd(7)} ${l.text}`);
          heard.add(key);
          l.do?.(g);
          if (deep < 3) for (const c of l.choices ?? []) go(typeof c.then === 'function' ? c.then(g) : c.then, deep + 1);
        }
      };
      go(lines);
      go(parting());
    }
}
await close();
