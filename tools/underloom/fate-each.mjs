#!/usr/bin/env node
/**
 * Every room of the road, in every state the road is walked in: does the Thread of Fate show within two seconds, and does it stay? One table.
 *
 *   node tools/underloom/fate-each.mjs [dye | dye.steamlift]     no name: the whole road
 *   ... --side                the rooms beside the road as well
 *   ... --along               also while one walks on to the door, with the Lens up all the way
 *   ... --add room:from:has+has:#event+#event     a case of one's own
 *
 * NONE is a room in which nothing hangs there for more than a second, LOOSE one where a loose end only feels about, LATE more than two seconds.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { atlas, sides, stages } from './plan/fate-stages.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..'),
  argv = process.argv.slice(2),
  where = argv[0] && !argv[0].startsWith('--') ? argv[0] : '',
  walked = (region) => {
    const f = join(root, `src/prototypes/underloom/fate/walked/${region}.json`);
    return existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : {};
  },
  legs = [...stages().flatMap((s) => s.legs), ...(argv.includes('--side') ? sides() : [])].filter((l) => !where || l.room === where || l.room.startsWith(where + '.'));
argv.forEach((a, i) => {
  if (a !== '--add') return;
  const [room, from, has, events = ''] = argv[i + 1].split(':');
  legs.push({ room, from, to: '?', has: has.split('+'), events: events.split('+').filter(Boolean) });
});
const jobs = legs.map(({ room, from, to, has, events }) => {
  const ways = walked(room.split('.')[0])[room] ?? {},
    came = Object.entries(ways).find(([k]) => k.endsWith('>' + from))?.[1],
    way = ways[`${from}>${to}`],
    points = way && way.pts.length / 3,
    // Half way along, where one stands.
    k = way && [...Array(points).keys()].filter((i) => (way.foot[i] ?? 'g') === 'g').sort((a, b) => Math.abs(a - points / 2) - Math.abs(b - points / 2))[0],
    at = (pts, i) => pts.slice(i * 3, i * 3 + 3).map((n) => n / 10);
  return { room, from, to, has, events, ...(!atlas.doors.has(from) && came && { start: at(came.pts, came.pts.length / 3 - 1) }), ...(k > 0 && { mid: at(way.pts, k) }) };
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
      const wrong = a.none > 1 ? 'NONE' : a.first === null || a.loose > 1.5 ? 'LOOSE' : a.first > 2 ? 'LATE' : '';
      asks++;
      if (wrong) bad++;
      line([r.room, r.from, `${a.goal} > ${a.asked ?? 'here'}`, a.where, a.how || '-', a.to ?? '-', a.first ?? 'never', Math.max(a.none, a.loose).toFixed(1), wrong || 'ok']);
    }
  }
}
console.log(`${asks} times asked, ${bad} not as it should be`);
process.exit(bad ? 1 : 0);
