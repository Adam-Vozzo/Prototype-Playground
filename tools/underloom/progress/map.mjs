#!/usr/bin/env node
/**
 * The files of the 3-D map on the progress page, made from the plan and from the game's own map: out/progress-map/map/*.
 *
 *   node tools/underloom/progress/map.mjs          writes them, and says what has no plain words yet
 *
 * data.json   a record per line: places, rooms, doors, and the steps of the way through (the order the Thread of Fate would have it)
 * chart.js, lay.js   ui/map/chart.ts and lay.ts with their types taken out, so the page draws rooms with the game's own drawing
 * world.js, world.css   the screen round it, from tools/underloom/progress/map/
 *
 * How they get onto the page: docs/underloom/handover/progress-page.md.
 */
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { stripTypeScriptTypes } from 'node:module';
import { join } from 'node:path';
import { FIND, KIND, makeWords, ROLE } from './words.mjs';
import { atlas, stages } from '../plan/fate-stages.mjs';
import { stitches } from '../../../src/prototypes/underloom/world/plan/stitches.ts';

const root = join(import.meta.dirname, '../../..'),
  here = join(import.meta.dirname, 'map'),
  game = join(root, 'src/prototypes/underloom/ui/map'),
  out = join(root, 'out/progress-map/map');
mkdirSync(out, { recursive: true });

const warn = [],
  say = makeWords(warn);
say.stitches = stitches;
const { bossOf, cap, needs, after, and } = say;

/* ---------- the animals' names, as world.md has them ---------- */
const species = {};
for (const m of readFileSync(join(root, 'docs/underloom/world.md'), 'utf8').matchAll(/^\| \*\*(\w+)\*\* \|/gm)) species[m[1].toLowerCase()] = m[1];

/* ---------- places, rooms, doors ---------- */
const rows = [];
for (const r of atlas.regions) rows.push({ t: 'place', id: r.id, name: r.title, sub: r.subtitle, tint: r.tint });
for (const { id, plan } of atlas.rooms.values()) {
  if (!plan.at) continue;
  const items = plan.items ?? [],
    n = {};
  for (const i of items) if (FIND[i.kind]) n[i.kind] = (n[i.kind] ?? 0) + 1;
  const evs = (plan.events ?? []).filter((e) => !e.flag.endsWith('-again'));
  const row = { t: 'room', id, name: plan.name, at: plan.at, size: plan.size, idea: plan.idea };
  if (plan.open) row.open = 1;
  if (ROLE[plan.role]) row.role = ROLE[plan.role];
  if (plan.bed) row.bed = 1;
  const boss = evs.map((e) => bossOf(e.what)).filter(Boolean),
    gives = items.filter((i) => i.kind === 'stitch').map((i) => stitches[i.what ?? i.id].name),
    what = evs.filter((e) => !bossOf(e.what)).map((e) => e.what),
    life = Object.entries(plan.life ?? {}).map(([s, k]) => `${species[s] ?? cap(s)}${k > 1 ? ' ' + k : ''}`),
    finds = Object.entries(n).map(([f, c]) => (c > 1 ? `${c} ${FIND[f][1]}` : FIND[f][0]));
  if (boss.length) row.boss = boss;
  if (gives.length) row.gives = gives;
  if (what.length) row.what = what;
  if (life.length) row.life = life.join(', ');
  if (finds.length) row.finds = cap(and(finds));
  rows.push(row);
}
for (const d of atlas.doors.values()) {
  if (!d.at) continue;
  const row = { t: 'door', id: d.id, a: d.a, b: d.b, kind: d.kind, at: d.at, how: KIND[d.kind] };
  if (d.atB) row.atB = d.atB;
  const go = needs(d.needs),
    back = d.back === undefined ? go : needs(d.back);
  if (go) row.go = go;
  if (back) row.back = back;
  if (d.kind === 'latch') row.from = d.from;
  rows.push(row);
}
/* ---------- the way through ---------- */
{
  // Before the town there is no thread: the first road, as plan.mjs's typical newcomer walks it.
  const run = spawnSync(process.execPath, [join(root, 'tools/underloom/plan.mjs'), '--json'], { encoding: 'utf8', maxBuffer: 1e8 }),
    { steps } = JSON.parse(run.stdout).runs.typical,
    rooms = [];
  for (const { room } of steps) {
    if (room !== rooms.at(-1)) rooms.push(room);
    if (room === 'selvage.town') break;
  }
  const doors = rooms.slice(1).map((to, i) => atlas.rooms.get(rooms[i]).doors.find((d) => atlas.across(d, rooms[i]) === to)?.id);
  if (doors.includes(undefined)) warn.push('the first road jumps: ' + rooms.join(' '));
  rows.push({ t: 'step', name: 'Wake up, and find the town', room: 'selvage.town', from: rooms[0], doors });
}
// Which stitches the doors of a step ask for, and at which step one got them.
const got = new Map();
stages().forEach((s, i) => {
  const word = s.goal.done.split('+')[0],
    stitch = stitches[word],
    row = { t: 'step', name: stitch ? `Get ${stitch.name.replace(/^The /, 'the ')}` : cap(word === '#end' ? 'The end' : after(word)), room: s.goal.room, from: s.legs[0]?.room ?? s.goal.room, doors: s.doors },
    use = new Set();
  let here = row.from;
  for (const id of s.doors) {
    const d = atlas.doors.get(id),
      ask = d.a === here || d.back === undefined ? d.needs : d.back,
      ways = (ask ?? '').split('|').map((w) => w.split('+').filter((x) => stitches[x])),
      way = ways.find((w) => w.every((x) => got.has(x))) ?? [];
    for (const x of way) use.add(x);
    here = atlas.across(d, here);
  }
  const has = [...use].filter((x) => got.get(x)).sort((a, b) => got.get(a) - got.get(b));
  if (has.length) row.use = has.map((x) => `${stitches[x].name.replace(/^The /, 'the ')} (step ${got.get(x)})`);
  rows.push(row);
  if (stitch) got.set(word, i + 2);
});
writeFileSync(join(out, 'data.json'), '[\n' + rows.map((r) => JSON.stringify(r)).join(',\n') + '\n]\n');

/* ---------- the game's drawing ---------- */
const { version } = JSON.parse(readFileSync(join(root, 'node_modules/three/package.json'), 'utf8')),
  three = `https://cdn.jsdelivr.net/npm/three@${version}/build/three.module.min.js`;
for (const f of ['chart', 'lay']) {
  const js = stripTypeScriptTypes(readFileSync(join(game, f + '.ts'), 'utf8').replaceAll('\r\n', '\n'))
    .replace("from 'three'", `from '${three}'`)
    .replace(/[ \t]+$/gm, '')
    .replace(/\n{3,}/g, '\n\n');
  writeFileSync(join(out, f + '.js'), `// Made from the game's own map by tools/underloom/progress/map.mjs. Change it there.\n${js}`);
}
writeFileSync(join(out, 'world.js'), readFileSync(join(here, 'world.js'), 'utf8').replaceAll('\r\n', '\n').replace("from 'three'", `from '${three}'`));
copyFileSync(join(here, 'world.css'), join(out, 'world.css'));

const kb = (f) => Math.round(readFileSync(join(out, f)).length / 1024);
console.log(`${rows.filter((r) => r.t === 'room').length} rooms, ${rows.filter((r) => r.t === 'door').length} doors, ${rows.filter((r) => r.t === 'step').length} steps in ${out}`);
for (const f of ['data.json', 'chart.js', 'lay.js', 'world.js', 'world.css']) console.log(`  map/${f}  ${kb(f)} KB`);
for (const w of new Set(warn)) console.log('LOOK  ' + w);
