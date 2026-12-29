// What would be said to somebody who is stuck? Goes along with a few of the wanderers (journeys.mjs), stops them now and then, and asks for a
// rumour: is there always one, is it about somewhere they can get to with something left in it, and how often is the same place first?
//   node tools/underloom/story/hearsay.mjs [--n 30] [--show]
import { Atlas } from '../../../src/prototypes/underloom/world/atlas.ts';
import * as plan from '../../../src/prototypes/underloom/world/plan/index.ts';
import { close, load, make } from './load.mjs';
import { journey } from './journeys.mjs';
import { blank } from './load.mjs';

const arg = (k, d) => (process.argv.includes('--' + k) ? Number(process.argv[process.argv.indexOf('--' + k) + 1]) : d);
const { hear, talked } = await load('story/rumours.ts'),
  { heard } = await load('story/heard.ts'),
  { untrue } = await load('story/truth.ts'),
  { now } = await load('story/now.ts'),
  atlas = new Atlas(plan.regions);
let asked = 0,
  none = 0;
const by = {},
  dry = {},
  wrong = new Set(),
  silent = Object.keys(heard).filter((id) => (id.includes('.') ? !atlas.rooms.has(id) : !plan.regions.some((r) => r.id === id)));
for (let i = 0; i < arg('n', 30); i++) {
  const s = blank();
  s.stitches.push(...(plan.starting ?? []));
  let room = plan.start,
    n = 0;
  for (const x of journey(i, 3).journal) {
    if (x.door) ((room = x.to), (s.seen[room] = 1), (s.room = room), (s.doors[x.door] = 1));
    else if (x.kind === 'stitch') s.stitches.push(x.what);
    else if (x.kind === 'key') s.keys.push(x.what);
    else if (x.kind === 'event') s.events[x.what] = 1;
    if (x.id) s.taken[x.id] = 1;
    if (++n % 25 || s.events['#end']) continue;
    const g = Object.assign(make(s, room), { world: { atlas } });
    g.player.has = (t) => (t.startsWith('#') ? !!s.events[t] : s.stitches.includes(t) || s.keys.includes(t));
    asked++;
    const c = talked(g);
    if (!c.length && hear(g, { peek: true })) wrong.add('The shop offered to sell an old lead.');
    const r = hear(g);
    if (r && !(c.length ? c : talked(g, true)).some(({ id }) => id === r.id)) wrong.add('No lead here: ' + r.id);
    if (!r) (none++, (dry[Math.round(x.clock / 3600)] = (dry[Math.round(x.clock / 3600)] ?? 0) + 1));
    else {
      by[r.id] = (by[r.id] ?? 0) + 1;
      const why = untrue(r.text, now(g), { who: 'oakum', room });
      if (why) wrong.add(`${why}: ${r.text}`);
    }
    if (process.argv.includes('--show') && i < 3) console.log(`${(x.clock / 3600).toFixed(1)}h in ${room} (${c.length} to choose from): ${r?.text}`);
  }
}
console.log(`Asked ${asked} times; ${none} times nobody knew anything${none ? ' (by hour: ' + JSON.stringify(dry) + ')' : ''}. ${Object.keys(by).length} of ${Object.keys(heard).length} lines heard.`);
for (const w of wrong) console.log("Not so: " + w);
if (silent.length) console.log('About nowhere: ' + silent.join(', '));
await close();
process.exit(silent.length || wrong.size || none ? 1 : 0);
