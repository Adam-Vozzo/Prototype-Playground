#!/usr/bin/env node
/**
 * The ways the Thread of Fate lies along: walked by the real hero (drive.js, with ways/<region>.js), in Node, seen and heard by nobody, and stored in
 * src/prototypes/underloom/fate/walked/<region>.json.
 *
 *   node tools/underloom/fate-ways.mjs drifts                 every way of that region the thread can ask for, walked again; or a room: drifts.fold
 *   node tools/underloom/fate-ways.mjs --route 1              what is needed from the town through the first goal (2: through the second ...)
 *   node tools/underloom/fate-ways.mjs drifts --check         walks nothing: which stored ways don't fit their rooms any more? No region: all of them
 *   ... --list                                                only says what it would do;  --only dr-1:dr-2  that one way;  --tell  what it tried
 *
 * Walk a region again whenever a room of it has changed shape. What can't be walked is listed, and its old way is thrown away: the thread then
 * looks for a way of its own there, and if there is none, only leans towards the door.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { stages } from './plan/fate-stages.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..'),
  store = join(root, 'src/prototypes/underloom/fate/walked'),
  argv = process.argv.slice(2),
  opt = (k) => (argv.includes('--' + k) ? (argv[argv.indexOf('--' + k) + 1] ?? true) : null),
  where = argv[0] && !argv[0].startsWith('--') ? argv[0] : '',
  file = (region) => join(store, region + '.json'),
  read = (region) => (existsSync(file(region)) ? JSON.parse(readFileSync(file(region), 'utf8')) : {}),
  inside = (room) => !where || room === where || room.startsWith(where + '.');

const odd = argv.find((a) => a.startsWith('--') && !['--route', '--check', '--list', '--only', '--tell'].includes(a));
if (odd) {
  console.error(`${odd}? Known are --route N, --check, --list, --only from:to and --tell; see the head of this file.`);
  process.exit(2);
}

/** Runs a script of checks/ in Node for some work, and gives back what it returns. */
function walk(script, room, work) {
  mkdirSync(join(root, 'out/fate'), { recursive: true });
  writeFileSync(join(root, 'out/fate/jobs.json'), JSON.stringify(work));
  const run = spawnSync(process.execPath, [join(root, 'tools/underloom/walk-node.mjs'), '--room', room, '--script', join(root, `tools/underloom/checks/${script}`)], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28 }),
    line = run.stdout.split('\n').find((l) => l.startsWith('@@'));
  if (!line) throw new Error(`${script} said nothing: ${(run.stdout + run.stderr).slice(-1500)}`);
  return JSON.parse(line.slice(2));
}

if (argv.includes('--check')) {
  const regions = [...new Set(stages().flatMap((s) => s.legs.map((l) => l.room.split('.')[0])))].filter((r) => !where || where.split('.')[0] === r);
  let bad = 0;
  for (const region of regions) {
    const work = Object.entries(read(region)).filter(([room]) => inside(room)).map(([room, ways]) => ({ room, ways }));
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
for (const s of stages().slice(0, route ? +route : undefined))
  for (const l of s.legs) {
    const key = [l.room, l.from, l.to].join();
    if (asked.has(key) || !inside(l.room) || (only && only !== `${l.from}:${l.to}`)) continue;
    asked.add(key);
    jobs.push(l);
  }
for (const j of jobs) if (argv.includes('--list')) console.log(`${j.room.padEnd(20)} ${j.from} > ${j.to} [${j.has.join('+')}] ${j.events.join(' ')}`);
if (argv.includes('--list')) process.exit(0);
if (!jobs.length) throw new Error('nothing to walk there');

let missed = 0;
mkdirSync(store, { recursive: true });
for (const region of [...new Set(jobs.map((j) => j.room.split('.')[0]))]) {
  const mine = jobs.filter((j) => j.room.startsWith(region + '.')),
    all = read(region);
  for (const r of walk('traces.js', mine[0].room, mine)) {
    const ways = (all[r.room] ??= {}),
      key = `${r.from}>${r.to}`;
    console.log(`${r.ok ? 'ok  ' : 'FAIL'} ${r.room.padEnd(20)} ${key.padEnd(24)} ${r.ok ? `${r.secs} s, ${r.foot.length} points${r.used.length ? ', with ' + r.used.join('+') : ''}` : r.why}`);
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
