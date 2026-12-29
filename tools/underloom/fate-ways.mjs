#!/usr/bin/env node
/**
 * The ways the Thread of Fate lies along: walked by the real hero (drive.js, with ways/<region>.js), in Node, seen and heard by nobody, and stored in
 * src/prototypes/underloom/fate/walked/<region>.json.
 *
 *   node tools/underloom/fate-ways.mjs drifts                 every way of that region the thread can ask for, walked again; or a room: drifts.fold
 *   node tools/underloom/fate-ways.mjs --route 1              what is needed from the town through the first goal (2: through the second ...)
 *   node tools/underloom/fate-ways.mjs drifts --check         walks nothing: which stored ways don't fit their rooms any more? No region: all of them
 *   node tools/underloom/fate-ways.mjs thrums --side         the rooms beside the road as well: from every room one can have strayed to
 *   ... --doors room:from:to,...   by doors that are not the road's own: those fate-each.mjs --doors says it only leans from
 *   ... --back                                                what only "Go back for them" asks for
 *   ... --list                                                only says what it would do;  --only dr-1:dr-2  that one way;  --tell  what it tried;
 *   --own  not by the ways that are written down, but as the walker finds it: often slower and kinder. What is kept goes into ways/fate.js
 *
 * Walk a region again whenever a room of it has changed shape. What can't be walked is listed, and its old way is thrown away: the thread then
 * looks for a way of its own there, and if there is none, only leans towards the door.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { atlas, backs, entries, sides, stages } from './plan/fate-stages.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..'),
  store = join(root, 'src/prototypes/underloom/fate/walked'),
  argv = process.argv.slice(2),
  opt = (k) => (argv.includes('--' + k) ? (argv[argv.indexOf('--' + k) + 1] ?? true) : null),
  where = argv[0] && !argv[0].startsWith('--') ? argv[0] : '',
  file = (region) => join(store, region + '.json'),
  read = (region) => (existsSync(file(region)) ? JSON.parse(readFileSync(file(region), 'utf8')) : {}),
  inside = (room) => !where || room === where || room.startsWith(where + '.');

const odd = argv.find((a) => a.startsWith('--') && !['--route', '--side', '--back', '--doors', '--check', '--list', '--only', '--own', '--tell'].includes(a));
if (odd) {
  console.error(`${odd}? Known are --route N, --check, --list, --only from:to, --own and --tell; see the head of this file.`);
  process.exit(2);
}

/** Runs a script of checks/ in Node for some work, and gives back what it returns. */
function walk(script, room, work) {
  mkdirSync(join(root, 'out/fate'), { recursive: true });
  // A file for each run: two at once read each other's work.
  const mine = `out/fate/jobs-${process.pid}.json`;
  writeFileSync(join(root, mine), JSON.stringify(work));
  const run = spawnSync(process.execPath, [join(root, 'tools/underloom/walk-node.mjs'), '--room', room, '--script', join(root, `tools/underloom/checks/${script}`), '--query', `jobs=/${mine}`], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28 }),
    line = run.stdout.split('\n').find((l) => l.startsWith('@@'));
  if (!line) throw new Error(`${script} said nothing: ${(run.stdout + run.stderr).slice(-1500)}`);
  return JSON.parse(line.slice(2));
}

// The Kite's string and the foot of the pool both need a walk up to the fight.
function approach(leg) {
  const boss = leg.room === 'crown.roost' ? 'kite' : leg.room === 'treadles.foot' ? 'treadler' : null;
  return leg.spot && boss ? { ...leg, spot: false, to: boss } : leg;
}

if (argv.includes('--check')) {
  const legs = [...stages().flatMap((s) => s.legs), ...sides(), ...entries(), ...backs()].map(approach),
    regions = [...new Set(legs.map((l) => l.room.split('.')[0]))].filter((r) => !where || where.split('.')[0] === r);
  let bad = 0;
  for (const region of regions) {
    // By the state each was walked in.
    const work = [];
    for (const [room, ways] of Object.entries(read(region)).filter(([room]) => inside(room)))
      for (const [key, way] of Object.entries(ways)) {
        const { has, events } = legs.find((l) => l.room === room && `${l.from}>${l.to}` === key) ?? { has: ['running'], events: ['#snarl', '#arrived'] },
          same = work.find((o) => o.room === room && o.has.join() === has.join() && o.events.join() === events.join());
        if (same) same.ways[key] = way;
        else work.push({ room, has, events, ways: { [key]: way } });
      }
    if (!work.length) continue;
    for (const o of walk('traces-fit.js', work[0].room, work)) {
      if (o.bad) bad++;
      console.log(`${o.bad ? 'STALE' : 'fits '} ${o.room.padEnd(20)} ${o.way}${o.bad ? ': ' + o.bad : ''}`);
    }
  }
  console.log(bad ? `${bad} to walk again` : 'every stored way fits its room');
  process.exit(bad ? 1 : 0);
}

const route = opt('route'),
  only = opt('only'),
  jobs = [],
  asked = new Set();
const doors = opt('doors')?.split(','),
  road = doors ? [...entries(), ...backs()].filter((l) => doors.includes(`${l.room}:${l.from}:${l.to}`)) : argv.includes('--back') ? backs() : stages().slice(0, route ? +route : undefined).flatMap((s) => s.legs);
for (const leg of argv.includes('--side') ? [...road, ...sides()] : road) {
  const l = approach(leg),
    key = [l.room, l.from, l.to].join();
    // Out again by the door one came in by, after a fight behind it: one stands there already.
    if (asked.has(key) || l.spot || l.from === l.to || !inside(l.room) || (only && only !== `${l.from}:${l.to}`)) continue;
    asked.add(key);
    // From a thing: where the way to it ended.
    const to = Object.entries(read(l.room.split('.')[0])[l.room] ?? {}).find(([k]) => k.endsWith('>' + l.from))?.[1];
    jobs.push({ ...l, own: argv.includes('--own'), ...(!atlas.doors.has(l.from) && to && { start: to.pts.slice(-3).map((n) => n / 10) }) });
}
for (const j of jobs) if (argv.includes('--list')) console.log(`${j.room.padEnd(20)} ${j.from} > ${j.to} [${j.has.join('+')}] ${j.events.join(' ')}`);
if (argv.includes('--list')) process.exit(0);
if (!jobs.length) throw new Error('nothing to walk there');

/** What somebody who has just learnt to walk wouldn't enjoy. */
function unkind({ fall, leap, dashes, walls, hurt, spots }) {
  const o = [hurt && `HURT ${hurt} times`, fall > 4 && `falls ${fall} m`, leap > 4.2 && `leaps ${leap} m`, dashes && `${dashes} dashes`, walls > 2 && `${walls} times at a wall`].filter(Boolean);
  return o.length ? '   ! ' + o.join(', ') + (spots.length ? ': ' + spots.slice(0, 4).join('; ') : '') : '';
}
let missed = 0;
mkdirSync(store, { recursive: true });
for (const region of [...new Set(jobs.map((j) => j.room.split('.')[0]))]) {
  const mine = jobs.filter((j) => j.room.startsWith(region + '.')),
    all = read(region);
  for (const r of walk('traces.js', mine[0].room, mine)) {
    const ways = (all[r.room] ??= {}),
      key = `${r.from}>${r.to}`;
    console.log(`${r.ok ? 'ok  ' : 'FAIL'} ${r.room.padEnd(20)} ${key.padEnd(24)} ${r.ok ? `${r.secs} s, ${r.foot.length} points${r.used.length ? ', with ' + r.used.join('+') : ''}${unkind(r.hard)}${r.misfit ? '   ! does not fit its own room' : ''}` : r.why}`);
    if (!r.ok && argv.includes('--tell')) for (const l of r.log ?? []) console.log('     ' + l.trim());
    if (r.ok) ways[key] = { has: r.used.join('+'), pts: r.pts, foot: r.foot, ...(r.knots ? { knots: r.knots } : {}) };
    else missed++, delete ways[key];
  }
  // One way to a line: a changed way is a changed line.
  const text = Object.entries(all)
    .filter(([, ways]) => Object.keys(ways).length)
    .map(([room, ways]) => ` ${JSON.stringify(room)}: {\n${Object.entries(ways).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n')}\n }`);
  writeFileSync(file(region), `{\n${text.join(',\n')}\n}\n`);
}
console.log(missed ? `${missed} of ${jobs.length} could not be walked` : `all ${jobs.length} walked`);
process.exit(missed ? 1 : 0);
