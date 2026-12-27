#!/usr/bin/env node
/**
 * Every room of the road, in every state the road is walked in: does the Thread of Fate show within two seconds, and does it stay? One table.
 *
 *   node tools/underloom/fate-each.mjs [dye | dye.steamlift]     no name: the whole road
 *   ... --doors               by every door one can really have come in by, and not only the road's own (marked *)
 *   ... --route 1:8           only what is walked for the first to the eighth goal;  --not treadles,thrums.landing
 *   ... --side                the rooms beside the road as well
 *   ... --back                only what "Go back for them" asks for, and the road doesn't
 *   ... --along               also while one walks on to the door, with the Lens up all the way
 *   ... --add room:from:has+has:#event+#event     a case of one's own
 *
 * LEANS is a way it doesn't know: only the direction. NONE is a room in which nothing hangs there for more than a second, LOOSE one where a loose end only feels about, LATE one where it points the way for more than two
 * seconds before it knows it.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { atlas, backs, entries, sides, stages } from './plan/fate-stages.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..'),
  argv = process.argv.slice(2),
  where = argv[0] && !argv[0].startsWith('--') ? argv[0] : '',
  walked = (region) => {
    const f = join(root, `src/prototypes/underloom/fate/walked/${region}.json`);
    return existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : {};
  },
  value = (k) => (argv.includes(k) ? argv[argv.indexOf(k) + 1] : ''),
  [first, last] = (value('--route') || '1:99').split(':').map(Number),
  not = value('--not').split(',').filter(Boolean),
  within = (room, name) => room === name || room.startsWith(name + '.'),
  road = argv.includes('--back') ? backs().map((l) => ({ ...l, stage: 0, own: true })) : argv.includes('--doors') ? entries() : stages().flatMap((s, stage) => s.legs.map((l) => ({ ...l, stage, own: true }))),
  legs = [...road.filter((l) => l.stage + 1 >= first && l.stage < last), ...(argv.includes('--side') ? sides() : [])].filter((l) => (!where || within(l.room, where)) && !not.some((n) => within(l.room, n)));
if (argv.includes('--list')) {
  for (const l of legs) console.log(`${l.room.padEnd(22)} ${l.own ? ' ' : '*'} ${l.from} > ${l.to}`);
  console.log(legs.length);
  process.exit(0);
}
argv.forEach((a, i) => {
  if (a !== '--add') return;
  const [room, from, has, events = ''] = argv[i + 1].split(':');
  legs.push({ room, from, to: '?', has: has.split('+'), events: events.split('+').filter(Boolean) });
});
const jobs = legs.map(({ room, from, to, has, events, own, flags }) => {
  const ways = walked(room.split('.')[0])[room] ?? {},
    came = Object.entries(ways).find(([k]) => k.endsWith('>' + from))?.[1],
    way = ways[`${from}>${to}`],
    points = way && way.pts.length / 3,
    // Half way along, where one stands.
    k = way && [...Array(points).keys()].filter((i) => (way.foot[i] ?? 'g') === 'g').sort((a, b) => Math.abs(a - points / 2) - Math.abs(b - points / 2))[0],
    at = (pts, i) => pts.slice(i * 3, i * 3 + 3).map((n) => n / 10);
  return { room, from, to, has, events, own, flags, ...(!atlas.doors.has(from) && came && { start: at(came.pts, came.pts.length / 3 - 1) }), ...(k > 0 && { mid: at(way.pts, k) }) };
});
let bad = 0,
  asks = 0;
const line = (o) => console.log(o.map((s, i) => String(s).padEnd([22, 12, 14, 7, 11, 15, 8, 8][i] ?? 0)).join(' '));
line(['room', 'from', 'goal > to', 'where', 'how', 'to', 'after s', 'gone s', '']);
mkdirSync(join(root, 'out/fate'), { recursive: true });
for (const region of [...new Set(jobs.map((j) => j.room.split('.')[0]))]) {
  const mine = `out/fate/each-${process.pid}.json`,
    some = jobs.filter((j) => j.room.startsWith(region + '.'));
  writeFileSync(join(root, mine), JSON.stringify(some));
  const run = spawnSync(process.execPath, ['tools/underloom/walk-node.mjs', '--room', some[0].room, '--script', 'tools/underloom/checks/fate-each.js', '--query', `jobs=/${mine}${argv.includes('--along') ? '&along=1' : ''}`], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28 }),
    said = run.stdout.split('\n').find((l) => l.startsWith('@@'));
  if (!said) {
    console.log(`${region}: it said nothing: ${(run.stdout + run.stderr).slice(-900)}`);
    bad++;
    continue;
  }
  for (const r of JSON.parse(said.slice(2))) {
    if (r.why) bad++, line([r.room, r.from, r.to, r.why]);
    for (const a of r.asks) {
      const wrong = a.none > 1 ? 'NONE' : a.first === null ? 'LOOSE' : a.first > 2 ? 'LATE' : a.loose > 1.5 ? 'LOOSE' : a.how === 'leans' ? 'LEANS' : '';
      asks++;
      if (wrong) bad++;
      line([r.room, r.from + (r.own ? '' : ' *'), `${a.goal} > ${a.asked ?? 'here'}`, a.where, a.how || '-', a.to ?? '-', a.first ?? 'never', Math.max(a.none, a.loose).toFixed(1), wrong || 'ok']);
    }
  }
}
console.log(`${asks} times asked, ${bad} not as it should be`);
process.exit(bad ? 1 : 0);
