#!/usr/bin/env node
/**
 * Whom does one meet on the main road, room by room, and how long does one walk and meet nobody? In Node, seen and heard by nobody.
 *
 *   node tools/underloom/life-road.mjs --out out/life/after.json             the whole road (plan/fate-stages.mjs), as it is
 *   node tools/underloom/life-road.mjs --out out/life/before.json --before   with animals falling below the hero's room, as it was until 4bf3f28a
 *   node tools/underloom/life-road.mjs --report out/life/before.json out/life/after.json      both, as tables for docs/underloom/handover/quiet.md
 *   ... --legs 0:20      only these steps of the road
 */
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { stages } from './plan/fate-stages.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..'),
  argv = process.argv.slice(2),
  value = (k) => (argv.includes(k) ? argv[argv.indexOf(k) + 1] : '');
if (value('--out')) {
  let fought = false;
  const [a, b] = (value('--legs') || '0:999').split(':').map(Number),
    jobs = stages().flatMap((s) => s.legs.map((l) => ({ ...l, goal: s.goal.id }))).map((l) => {
      const anew = fought;
      fought = !!l.spot;
      return { ...l, anew };
    }).slice(a, b),
    mine = `out/life/jobs-${process.pid}.json`;
  mkdirSync(join(root, 'out/life'), { recursive: true });
  writeFileSync(join(root, mine), JSON.stringify(jobs));
  const run = spawn(process.execPath, ['tools/underloom/walk-node.mjs', '--room', jobs[0].room, '--script', 'tools/underloom/checks/life-road.js', '--query', `jobs=/${mine}${argv.includes('--before') ? '&before=1' : ''}`], { cwd: root });
  let said = '';
  run.stdout.on('data', (s) => ((said += s), process.stdout.write(String(s).split('\n').filter((l) => l.startsWith('..')).map((l) => l + '\n').join(''))));
  run.stderr.on('data', (s) => (said += s));
  run.on('close', () => {
    const line = said.split('\n').find((l) => l.startsWith('@@'));
    if (!line) return void (console.log('it said nothing: ' + said.slice(-2000)), (process.exitCode = 1));
    writeFileSync(join(root, value('--out')), line.slice(2));
    console.log('written: ' + value('--out'));
  });
}
if (argv.includes('--report')) {
  const [b, a] = argv.slice(argv.indexOf('--report') + 1, argv.indexOf('--report') + 3).map((f) => JSON.parse(readFileSync(join(root, f), 'utf8'))),
    sum = (o) => Object.values(o ?? {}).reduce((x, y) => x + y, 0),
    list = (o) => Object.entries(o ?? {}).filter(([, n]) => n).map(([s, n]) => `${n} ${s}`).join(', ') || '-',
    count = (l) => list(l.reduce((o, s) => ((o[s] = (o[s] ?? 0) + 1), o), {})),
    out = [];
  out.push('### Room by room', '', '| Step | Room | For | Seconds | Living there | Met at something | of them mind the hero | Quiet s |', '|---|---|---|---|---|---|---|---|');
  a.rooms.forEach((r, i) => {
    if (r.spot) return void out.push(`| ${i + 1} | ${r.room} | ${r.goal} | | *fight or riddle* | | | |`);
    const does = r.met.filter((m) => m.does);
    out.push(`| ${i + 1} | ${r.room} | ${r.goal} | ${Math.round(r.secs)} | ${list(r.there)}${r.people.length ? '; ' + r.people.join(', ') : ''} | ${does.length ? count(does.map((m) => m.who)) : '**nobody**'} | ${does.filter((m) => m.minds).length || ''} | ${Math.round(r.line.filter((x) => !x).length / 4)} |`);
  });
  // The longest stretches, across doors. A fight or a riddle ends one.
  const runs = [];
  let run = null;
  const end = () => (run && runs.push(run), (run = null));
  a.rooms.forEach((r, i) => {
    if (r.spot) return end();
    for (const x of r.line) {
      if (x) end();
      else (run ??= { secs: 0, from: i, rooms: [] }), (run.secs += 0.25), run.rooms.at(-1) !== r.room && run.rooms.push(r.room);
    }
  });
  end();
  runs.sort((x, y) => y.secs - x.secs);
  const all = a.rooms.reduce((s, r) => s + (r.line?.length ?? 0) / 4, 0);
  out.push('', '### The longest stretches with nobody', '', `${Math.round(all)} s of running in all, ${Math.round(runs.reduce((s, r) => s + r.secs, 0))} of them with nobody at anything in sight; ${runs.filter((r) => r.secs >= 20).length} stretches of 20 s and more.`, '', '| Seconds | Step | Rooms |', '|---|---|---|');
  for (const r of runs.filter((r) => r.secs >= 20)) out.push(`| ${Math.round(r.secs)} | ${r.from + 1} | ${r.rooms.join(' > ')} |`);
  out.push('', '### Missing until 4bf3f28a', '', '| Room | Lost on the way in | First come to: there before | there now |', '|---|---|---|---|');
  let n = 0;
  for (const [room, l] of Object.entries(b.fell)) {
    const k = b.rooms.findIndex((r) => r.room === room);
    n += l.length;
    out.push(`| ${room}${k < 0 ? ' (beside the road)' : ''} | ${count(l)} | ${k < 0 ? '' : list(b.rooms[k].there)} | ${k < 0 ? '' : list(a.rooms[k]?.there)} |`);
  }
  out.push('', `${n} animals in ${Object.keys(b.fell).length} rooms fell before; ${Object.values(a.fell).flat().length} do now. Met at something: ${b.rooms.flatMap((r) => (r.met?.filter ? r.met : [])).filter((m) => m.does).length} before, ${a.rooms.flatMap((r) => (r.met?.filter ? r.met : [])).filter((m) => m.does).length} now.`);
  out.push('', '### Loose things that vanish the same way', '', ...Object.entries({ ...b.things }).map(([room, l]) => `- ${room}${b.rooms.some((r) => r.room === room) ? '' : ' (beside the road)'}: ${count(l)}`));
  const full = a.rooms.map((r, i) => ({ r, was: b.rooms[i] })).filter(({ r }) => r.ms?.[0]).sort((x, y) => y.r.alive - x.r.alive).filter(({ r }, i, l) => l.findIndex((o) => o.r.room === r.room) === i).slice(0, 5);
  out.push('', '### The five fullest', '', '| Room | Alive, with the rooms next door: before | now | A step without pictures, ms (middle / 95 %): before | now |', '|---|---|---|---|---|', ...full.map(({ r, was }) => `| ${r.room} | ${was?.alive} | ${r.alive} | ${was?.ms?.join(' / ')} | ${r.ms.join(' / ')} |`));
  console.log(out.join('\n'));
}
