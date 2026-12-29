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
 *   ... --road --out out/fate/road.json    in order, from the gift or the door, and halfway along. Check where it goes as well.
 *   ... --road --doors        include other entrances to the next door or task, except where one is already there
 *   ... --add room:from:has+has:#event+#event     a case of one's own
 *
 * LEANS is a way it doesn't know: only the direction. NONE is a room in which nothing hangs there for more than a second, LOOSE one where a loose end only feels about, LATE one where it points the way for more than two
 * seconds before it knows it.
 */
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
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
  together = argv.includes('--road'),
  doors = argv.includes('--doors') ? entries() : [],
  road = argv.includes('--back') ? backs().map((l) => ({ ...l, stage: 0, own: true })) : doors.length && !together ? doors : stages().flatMap((s, stage) => s.legs.flatMap((l, step) => [
    { ...l, goal: s.goal.id, stage, own: true },
    ...doors.filter((d) => d.stage === stage && d.step === step && !d.own && d.from !== d.to),
  ])),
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
const jobs = legs.map(({ room, from, to, has, events, own, flags, goal, spot }) => {
  const ways = walked(room.split('.')[0])[room] ?? {},
    came = Object.entries(ways).find(([k]) => k.endsWith('>' + from))?.[1],
    way = ways[`${from}>${to}`],
    at = (pts, i) => pts.slice(i * 3, i * 3 + 3).map((n) => n / 10),
    start = came ? at(came.pts, came.pts.length / 3 - 1) : way && at(way.pts, 0);
  // On a straight run the only two recorded points are the ends. Standing on the second can take a gift and switch goals.
  const points = way?.foot.length ?? 0;
  let mid;
  if (points === 2 && way.foot === 'gg') mid = at(way.pts, 0).map((n, i) => (n + way.pts[3 + i] / 10) / 2);
  else if (way) {
    const k = [...Array(points).keys()].filter((i) => i > 0 && i < points - 1 && way.foot[i] === 'g').sort((a, b) => Math.abs(a - points / 2) - Math.abs(b - points / 2))[0];
    if (k) mid = at(way.pts, k);
  }
  return { room, from, to, has, events, own, flags, goal, spot, mid, ...(!atlas.doors.has(from) && start && { start }) };
});
let bad = 0,
  asks = 0;
const line = (o) => console.log(o.map((s, i) => String(s).padEnd([22, 12, 14, 7, 11, 15, 8, 8][i] ?? 0)).join(' '));
line(['room', 'from', 'goal > to', 'where', 'how', 'to', 'after s', 'gone s', '']);
mkdirSync(join(root, 'out/fate'), { recursive: true });
const all = [];
for (const region of together ? ['road'] : [...new Set(jobs.map((j) => j.room.split('.')[0]))]) {
  const mine = `out/fate/each-${process.pid}.json`,
    some = together ? jobs : jobs.filter((j) => j.room.startsWith(region + '.'));
  if (!some.length) continue;
  writeFileSync(join(root, mine), JSON.stringify(some));
  const run = spawn(process.execPath, ['tools/underloom/walk-node.mjs', '--room', some[0].room, '--script', 'tools/underloom/checks/fate-each.js', '--query', `blind=1&jobs=/${mine}${argv.includes('--along') ? '&along=1' : ''}${together ? '&road=1' : ''}`], { cwd: root });
  let said = '', tail = '';
  run.stderr.on('data', (s) => tail = (tail + s).slice(-900));
  for await (const row of createInterface({ input: run.stdout })) {
    if (row.startsWith('@@')) said = row;
    else if (together && row.startsWith('.. ')) console.error(row);
    else tail = (tail + row).slice(-900);
  }
  if (!said) {
    console.log(`${region}: it said nothing: ${tail}`);
    bad++;
    continue;
  }
  for (const r of JSON.parse(said.slice(2))) {
    all.push(r);
    if (r.why) bad++, line([r.room, r.from, r.to, r.why]);
    for (const a of r.asks) {
      const wrong = a.turned ? 'TURN' : a.none > 1 ? 'NONE' : a.first === null ? 'LOOSE' : a.first > 2 ? 'LATE' : a.loose > 1.5 ? 'LOOSE' : a.how === 'leans' ? 'LEANS' : '';
      a.fault = wrong;
      asks++;
      if (wrong) bad++;
      line([r.room, r.from + (r.own ? '' : ' *'), `${a.goal} > ${a.asked ?? 'here'}`, a.where, a.how || '-', a.to ?? '-', a.first ?? 'never', Math.max(a.none, a.loose).toFixed(1), wrong || 'ok']);
    }
  }
}
if (value('--out')) writeFileSync(value('--out'), JSON.stringify(all));
console.log(`${asks} times asked, ${bad} not as it should be`);
process.exit(bad ? 1 : 0);
