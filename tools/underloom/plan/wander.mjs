// Is the way through the player's own? Many curious players, no two alike, walk the plan; this says how different their journeys were.
//   node tools/underloom/plan/wander.mjs [--n 300] [--seed 1]
import { Atlas } from '../../../src/prototypes/underloom/world/atlas.ts';
import * as plan from '../../../src/prototypes/underloom/world/plan/index.ts';
import { stitches } from '../../../src/prototypes/underloom/world/plan/stitches.ts';
import { compile, passes } from './solve.mjs';
import { walk } from './walk.mjs';

const arg = (k, d) => (process.argv.includes('--' + k) ? Number(process.argv[process.argv.indexOf('--' + k) + 1]) : d);
const N = arg('n', 300);
const random = (a) => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const hm = (s) => `${Math.floor(s / 3600)}:${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}`;
const pc = (n) => String(Math.round((n / N) * 100)).padStart(3) + '%';
const mid = (a, q = 0.5) => a.sort((x, y) => x - y)[Math.floor(a.length * q)];

const regions = plan.regions;
const A = new Atlas(regions);
const w = compile(A, { start: plan.start, starting: plan.starting ?? [] });
const endThing = w.things.find((t) => t.gives === plan.ending);
const goal = (s) => s.home.has(endThing.room) && passes(endThing.alts, s.K);
const runs = [];
for (let i = 0; i < N; i++)
  runs.push(
    walk(w, {
      style: 'wander',
      goal,
      end: endThing,
      rng: random(arg('seed', 1) * 7919 + i),
      roam: 30 + (i % 4) * 20,
    }),
  );

const lost = runs.filter((r) => !r.finished);
console.log(`${N} players. ${N - lost.length} finished${lost.length ? `; the others stopped in ${[...new Set(lost.map((r) => r.at))].join(', ')}` : ''}.`);
const clocks = runs.map((r) => r.clock),
  seen = runs.map((r) => r.known.size);
console.log(
  `Hours: half between ${hm(mid(clocks, 0.25))} and ${hm(mid(clocks, 0.75))}, ${hm(mid(clocks, 0))} to ${hm(clocks.at(-1))}. Rooms seen: ${mid(seen, 0)} to ${seen.at(-1)} of ${w.rooms.length}, half ${mid(seen, 0.25)} to ${mid(seen, 0.75)}.`,
);

const entered = (r) => {
  const o = [];
  for (const s of r.order) if (!o.includes(s.split('.')[0])) o.push(s.split('.')[0]);
  return o;
};
const got = (r, kind) => r.gains.filter((g) => g.kind === kind).map((g) => g.what);
const different = (list) => new Set(list.map((l) => l.join(' '))).size;
console.log(`\nDifferent journeys: ${different(runs.map(entered))} orders of places, ${different(runs.map((r) => got(r, 'stitch')))} orders of stitches.`);
console.log('\nWhen each place is first entered (a tenth of players, half, nine tenths), and how often it comes at each point in the order');
for (const g of regions) {
  const t = [],
    place = [];
  for (const r of runs) {
    const i = entered(r).indexOf(g.id);
    if (i < 0) continue;
    place.push(i + 1);
    t.push(r.steps.find((s) => s.room.startsWith(g.id + '.')).clock);
  }
  const by = {};
  for (const p of place) by[p] = (by[p] ?? 0) + 1;
  console.log(
    `  ${g.id.padEnd(9)} ${pc(t.length)}   ${t.length ? [0.1, 0.5, 0.9].map((q) => hm(mid(t, q))).join('  ') : ''}   ${Object.entries(by)
      .map(([k, v]) => `${k}: ${pc(v).trim()}`)
      .join('  ')}`,
  );
}
console.log('\nStitches and big events: how many players have it by the end, and when (a tenth, half, nine tenths)');
const big = [...Object.keys(stitches), ...new Set(runs.flatMap((r) => got(r, 'event')))];
for (const b of big) {
  const t = runs.map((r) => r.gains.find((g) => g.what === b)?.clock).filter((x) => x !== undefined);
  if (t.length) console.log(`  ${b.padEnd(12)} ${pc(t.length)}   ${[0.1, 0.5, 0.9].map((q) => hm(mid(t, q))).join('  ')}`);
}
console.log('\nHow much choice: places with something new within reach, hour by hour (median, and the unluckiest tenth)');
const hours = [];
for (const r of runs) for (const c of r.choices) (hours[Math.floor(c.clock / 1800)] ??= []).push(c.regions);
console.log(
  '  ' +
    hours
      .map((h, i) => (h && h.length > N / 10 ? `${hm(i * 1800)} ${mid(h)}/${mid(h, 0.1)}` : ''))
      .filter(Boolean)
      .join('   '),
);
const gap = runs.map((r) => {
  let last = 0,
    worst = 0;
  for (const g of r.gains) ((worst = Math.max(worst, g.clock - last)), (last = g.clock));
  return worst;
});
console.log(`\nLongest wait for a new stitch or big event: half of players under ${hm(mid(gap))}, nine tenths under ${hm(mid(gap, 0.9))}.`);

console.log('\nWays into each place from others, and what opens them');
for (const g of regions) {
  const ways = [];
  for (const d of A.doors.values()) {
    const [ra, rb] = [d.a, d.b].map((x) => x.split('.')[0]);
    if (ra === rb) continue;
    const need = (from) =>
      A.need(d, from)
        ?.map((all) => all.join('+') || 'open')
        .join('|');
    if (rb === g.id && need(d.a)) ways.push(`${d.a} (${need(d.a)}${d.kind === 'latch' && d.from !== d.a ? ', from inside first' : ''})`);
    if (ra === g.id && need(d.b)) ways.push(`${d.b} (${need(d.b)}${d.kind === 'latch' && d.from !== d.b ? ', from inside first' : ''})`);
  }
  console.log(`  ${g.id.padEnd(9)} ${ways.length}: ${ways.join(', ')}`);
}
