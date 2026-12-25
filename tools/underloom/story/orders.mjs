// Does everybody only say what is so? Two hundred players go two hundred different ways (journeys.mjs) and every line they hear is held
// against what was true when it was said.
//   node tools/underloom/story/orders.mjs [--n 200] [--seed 1] [--facts who]
// `--facts oakum` prints everything Oakum says with what was true every single time it was said: to be read, with an eye out for a line
// that leans on something that isn't in its list.
import { close, load } from './load.mjs';
import { play } from './journeys.mjs';
import { more } from './lexicon.mjs';

const arg = (k, d) => (process.argv.includes('--' + k) ? process.argv[process.argv.indexOf('--' + k) + 1] : d);
const N = Number(arg('n', 200)),
  facts = arg('facts', ''),
  { untrue } = await load('story/truth.ts'),
  { now } = await load('story/now.ts'),
  { hands } = await load('story/now.ts');

const lines = new Map(),
  wrong = new Map(),
  faults = new Map(),
  tally = { talks: 0, ends: {}, first: {}, hand: {}, last: {}, early: 0, orders: new Set() };
const add = (m, k, v = 1) => (m[k] = (m[k] ?? 0) + v);
/** Everything that is so, as short words. */
const truths = (s) => {
  const o = new Set([...Object.keys(s.events), ...s.stitches]);
  for (const r in s.seen) (o.add('been ' + r.split('.')[0]), o.add('in ' + r));
  for (const f in s.flags) if (s.flags[f] && !/^(idle|hit|forgave|knot|neat|death|gate|seen)|^nights$/.test(f)) o.add(f.startsWith('page:') ? 'page ' + f.slice(5) : f);
  for (const c in s.commissions) o.add(`${c} ${s.commissions[c]}`);
  return o;
};
let memo = null,
  memoKey = '';
for (let i = 0; i < N; i++) {
  const r = await play(i, {
    seed: Number(arg('seed', 1)),
    hear(l, c, a) {
      const text = l ? l.text : c.label,
        who = l ? l.who || 'caption' : 'YOU to ' + a.who,
        key = `${who}|${text}`,
        // To hold it is to have it be a quarter to again, for good.
        why = a.scene === 'end.hold' ? null : untrue(text, a.n, { who, room: a.room, label: !!c }) ?? more(text, a.n, { who, room: a.room, label: !!c, speaker: a.who, scene: a.scene });
      if (why) {
        const k = `${why}: ${who}: ${text}`,
          e = wrong.get(k) ?? wrong.set(k, { n: 0, in: new Set() }).get(k);
        (e.n++, e.in.add(a.room));
      }
      const e = lines.get(key) ?? lines.set(key, { who, about: a.who, text, n: 0, rooms: new Set(), by: new Set(), always: null, scene: a.scene }).get(key);
      (e.n++, e.rooms.add(a.room), e.by.add(i));
      if (!facts) return;
      const k = `${i}|${Object.keys(a.save.seen).length}|${Object.keys(a.save.flags).length}|${Object.keys(a.save.events).length}|${JSON.stringify(a.save.commissions)}`;
      if (k !== memoKey) ((memo = truths(a.save)), (memoKey = k));
      e.always = e.always ? new Set([...e.always].filter((x) => memo.has(x))) : new Set(memo);
    },
  });
  tally.talks += r.talks;
  for (const e of r.ended) add(tally.ends, e);
  for (const f of r.faults) add(faults, f) && faults.set(f.replace(/player \d+/, 'a player'), 1);
  // Where they went first after the town, and in what order the Hands let go.
  const ev = r.journal.filter((x) => x.kind === 'event').map((x) => x.what),
    order = ev.filter((e) => Object.values(hands).includes(e));
  const from = r.journal.findIndex((x) => x.what === '#arrived'),
    place = r.journal.slice(from).find((x) => x.to && !/^(selvage|thrums)\./.test(x.to))?.to.split('.')[0];
  (add(tally.first, place), add(tally.hand, order[0]), add(tally.last, order.at(-1)), tally.orders.add(order.join()));
  if (ev.indexOf(order[0]) < ev.indexOf('#caught')) tally.early++;
}
const show = (o) => Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', ');
console.log(`${N} players, ${tally.talks} conversations, ${lines.size} different lines and answers.`);
console.log(`After the town: ${show(tally.first)}. First Hand: ${show(tally.hand)}. Last: ${show(tally.last)}. ${tally.orders.size} orders of the four; ${tally.early} let one go before catching the stitch.`);
console.log(`Endings taken: ${show(tally.ends)}.`);
console.log(`Conversations that broke or never ended: ${faults.size}`);
for (const [f] of [...faults].slice(0, 20)) console.log('  ' + f);
console.log(`Lines said when they weren't so: ${wrong.size}`);
for (const [k, e] of [...wrong].sort((a, b) => b[1].n - a[1].n).slice(0, Number(arg('most', 60)))) console.log(`  ${e.n}x in ${[...e.in].slice(0, 3).join(', ')}. ${k}`);
if (facts) {
  const list = [...lines.values()].filter((e) => facts === 'all' || e.about === facts || e.scene?.startsWith(facts)),
    // What is so for anybody who has walked as far as the town isn't worth saying.
    base = lines.get('Mother Oakum|' + [...lines.values()].find((e) => e.who === 'Mother Oakum').text)?.always ?? new Set();
  let last = '';
  for (const e of list.sort((a, b) => (a.about < b.about ? -1 : a.about > b.about ? 1 : 0))) {
    const only = [...e.always].filter((f) => !base.has(f) && !/^(in (thrums|selvage)|said|scene)\./.test(f) && f !== 'met.' + e.about && !(e.rooms.size === 1 && f.endsWith([...e.rooms][0]))),
      rooms = [...e.rooms].map((r) => r.split('.')[1]),
      head = `${rooms.slice(0, 3).join(' ')}${rooms.length > 3 ? '+' : ''}${only.length ? ' | ' + only.slice(0, 10).join(', ') : ''}`;
    if (head !== last) console.log(`[${head}]`);
    last = head;
    console.log(`${e.who.startsWith('YOU') ? '>' : `${e.who.split(' ').at(-1)}:`} ${e.text}${e.by.size < 20 ? ` (${e.by.size})` : ''}`);
  }
}
await close();
process.exit(faults.size || wrong.size ? 1 : 0);
