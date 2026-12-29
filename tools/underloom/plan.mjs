// Plays the plan of the world and says what kind of game it is: node tools/underloom/plan.mjs [--space] [--walk] [--json]
//   --space         check boxes and doors as well (needs `at` and `size`)
//   --walk          print the typical player's whole route
//   --from region.room, --goal '#flag', --with line,dash   override where it starts, what ends it, what the hero begins with
//   --only a,b      just these region files (to look at one before the rest exists); doors out of them are ignored
//   --proof         the engine's proof region instead of the game
//   --json          everything as JSON, for the map or a dashboard
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { ahead, compile, fewest, locks, passes, search, settle } from './plan/solve.mjs';
import { walk } from './plan/walk.mjs';
import { space } from './plan/space.mjs';

process.removeAllListeners('warning'); // "type stripping is experimental", every time
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../../src/prototypes/underloom/world');
const args = process.argv.slice(2);
const flag = (n) => args.includes('--' + n);
const opt = (n) => (args.includes('--' + n) ? args[args.indexOf('--' + n) + 1] : undefined);
const load = (p) => import(pathToFileURL(join(ROOT, p)).href);

const { Atlas } = await load('atlas.ts');
const { flagTerm, termsOf } = await load('need.ts');
const index = existsSync(join(ROOT, 'plan/index.ts')) ? await load('plan/index.ts') : {};
const faults = [],
  notes = [];

/* ---------- read ---------- */

const only = flag('proof') ? ['proof'] : opt('only')?.split(',');
const regions = [];
for (const file of readdirSync(join(ROOT, 'plan')).sort()) {
  const name = file.replace(/\.ts$/, '');
  if (!file.endsWith('.ts') || ['index', 'stitches', 'places'].includes(name) || (only ? !only.includes(name) : name === 'proof')) continue;
  try {
    const mod = await load('plan/' + file);
    const found = Object.values(mod).filter((v) => v && typeof v === 'object' && v.rooms && v.doors);
    if (!found.length) notes.push(`plan/${file} exports no region (an object with rooms and doors)`);
    for (const r of new Set(found)) {
      regions.push(r);
      if (!only && index.regions && !index.regions.includes(r)) notes.push(`${r.id} is not in the list in plan/index.ts, so the game won't have it`);
    }
  } catch (e) {
    faults.push(`plan/${file} doesn't load: ${e.message}`);
  }
}
if (!regions.length) {
  console.error(faults.join('\n') || 'No region files in world/plan yet.');
  process.exit(1);
}
const atlas = new Atlas(regions);
faults.push(...atlas.faults.filter((f) => !(only && /there is no room/.test(f))));

const stitchFile = existsSync(join(ROOT, 'plan/stitches.ts')) ? await load('plan/stitches.ts') : null;
/** Ids listed in stitches.ts, however it is laid out: records by id, or arrays of { id }. */
const listed = new Map();
for (const v of Object.values(stitchFile ?? {}))
  if (v && typeof v === 'object') for (const [k, s] of Array.isArray(v) ? v.map((s) => [s?.id, s]) : Object.entries(v)) if (k && s && typeof s === 'object') listed.set(k, s);

const start = opt('from') ?? (atlas.rooms.has(index.start) ? index.start : (regions.find((r) => r.id === 'selvage') ?? regions[0]).id + '.' + Object.keys((regions.find((r) => r.id === 'selvage') ?? regions[0]).rooms)[0]);
if (!atlas.rooms.has(start)) faults.push(`The start, ${start}, is not a room`);
const starting = opt('with')?.split(',') ?? index.starting ?? [];
const w = compile(atlas, { start, starting });

/* ---------- the plan's own mistakes ---------- */

const ids = new Map();
const sources = new Map(starting.map((s) => [s, ['the start']]));
for (const t of w.things) {
  if (t.kind === 'latch') continue;
  if (ids.has(t.id) && t.kind !== 'event') faults.push(`Item ${t.id} is in both ${ids.get(t.id)} and ${w.rooms[t.room]}`);
  ids.set(t.id, w.rooms[t.room]);
  if (t.gives) sources.set(t.gives, [...(sources.get(t.gives) ?? []), w.rooms[t.room]]);
  if (t.kind === 'stitch' && !t.what) faults.push(`Stitch ${t.id} in ${w.rooms[t.room]} needs \`what\``);
  if (t.kind === 'stitch' && listed.size && !listed.has(t.gives)) faults.push(`Stitch ${t.gives} in ${w.rooms[t.room]} is not in stitches.ts`);
}
// One of each: a second does nothing. A stall may still sell what somebody has walked past.
for (const t of w.things.filter((t) => t.kind === 'notion')) {
  const first = w.things.find((o) => o.kind === 'notion' && o.what === t.what);
  if (first !== t) faults.push(`The trinket ${t.what} lies twice: ${first.id} in ${w.rooms[first.room]} and ${t.id} in ${w.rooms[t.room]}`);
}
for (const r of atlas.rooms.values()) if (typeof r.plan.mins !== 'number') faults.push(`${r.id} has no \`mins\``);
const where = (term) => [
  ...[...atlas.doors.values()].filter((d) => [...termsOf(d.needs), ...termsOf(d.back)].includes(term)).map((d) => 'door ' + d.id),
  ...w.things.filter((t) => t.kind !== 'latch' && termsOf(t.need).includes(term)).map((t) => (t.kind === 'event' ? 'event ' : 'item ') + t.id),
];
for (const term of w.asked) if (!sources.has(term)) faults.push(`Nothing gives "${term}", but it is needed by ${where(term).slice(0, 4).join(', ')}`);

/* ---------- play ---------- */

const goalTerm = flagTerm(opt('goal') ?? (flag('proof') ? '#proof-end' : (index.ending ?? '#ending')));
// Term numbers are local to a compilation. Resolve the ending again in each world.
function prove(w) {
  const end = w.things.find((t) => t.gives === goalTerm);
  const everything = w.things.filter((t) => t.term >= 0 && t.kind !== 'latch').map((t) => t.term);
  const goal = end ? (s) => s.home.has(end.room) && passes(end.alts, s.K) : (s) => everything.every((t) => s.K.has(t));
  let best = null;
  try {
    best = search(w, w.start, w.have, goal);
  } catch (e) {
    faults.push(e.message);
  }
  const stuck = best && locks(w, goal, 'finish');
  const homeless = best && locks(w, (s) => s.home.has(w.start), 'get home');
  return { best, goal, end, everything, stuck, homeless, ok: !!best && !stuck.locks.length && !homeless.locks.length };
}
const ordinary = prove(w);
const { best, goal, end, everything, stuck, homeless } = ordinary;
const skilled = compile(atlas, { start, starting, skill: true });
const skill = prove(skilled);
const shortcuts = [...atlas.doors.values()].filter((d) => d.orBySkill !== undefined);
for (const d of shortcuts) {
  if (!d.needs || d.kind === 'seal' || d.kind === 'latch' || termsOf(d.needs).some((t) => !listed.has(t)))
    faults.push(`Door ${d.id}: only a movement obstacle can yield to skill`);
  for (const t of termsOf(d.orBySkill)) if (!sources.has(t)) faults.push(`Nothing gives "${t}", needed by skill at ${d.id}`);
}
if (!end) notes.push(`No event sets ${goalTerm}, so "finished" here means every stitch, key and flag that is needed somewhere has been got`);

// What to walk in the game: take only the opening dash, open latches from their own side and try every drop.
function withDash(w) {
  const leave = new Set(w.things.filter((t) => t.kind !== 'latch' && !['#snarl', 'running', '#arrived'].includes(t.gives)).map((t) => t.term));
  return new Set(search(w, w.start, w.have, () => true, { all: true, leave }).flatMap((s) => [...s.home].map((i) => w.rooms[i])));
}
const plain = withDash(w);
const early = [...withDash(skilled)].filter((id) => !plain.has(id)).sort();
const full = settle(w, w.start, w.have);
// Everywhere anybody could ever stand, one-way steps included.
const reachK = new Set(w.have);
let reachR = new Set();
for (let n = -1; n !== reachK.size + reachR.size; ) {
  n = reachK.size + reachR.size;
  reachR = ahead(w, w.start, reachK);
  for (const r of reachR) for (const t of w.lying[r]) if (t.term >= 0 && passes(t.alts, reachK)) reachK.add(t.term);
}
const never = w.rooms.filter((_, i) => !reachR.has(i)),
  neverThings = w.things.filter((t) => t.kind !== 'latch' && (!reachR.has(t.room) || !passes(t.alts, reachK)));

/* ---------- what is needed to finish ---------- */

const can = (keep) => {
  try {
    return !!search(w, w.start, w.have, goal, { leave: new Set(everything.filter((t) => !keep.has(t))) });
  } catch {
    return false;
  }
};
const must = best ? new Set([...new Set(everything)].filter((t) => !can(new Set(everything.filter((x) => x !== t))))) : new Set();
const least = best ? fewest(everything, can) : new Set();

const runs = best
  ? { rush: walk(w, { style: 'rush', goal, end, wants: least }), typical: walk(w, { style: 'typical', goal, end, wants: least }), all: walk(w, { style: 'all', goal, end, wants: least }) }
  : { typical: walk(w, { style: 'typical', goal, end }) };
const spaceReport = flag('space') || flag('proof') ? space(atlas) : null;

/* ---------- say it ---------- */

const hm = (s) => `${Math.floor(s / 3600)}:${String(Math.round((s % 3600) / 60)).padStart(2, '0')}`;
const nameOf = (t) => (t.startsWith('@') ? `latch ${t.slice(1)}` : t);
const list = (a, n = 8) => (a.length > n ? a.slice(0, n).join(', ') + ` and ${a.length - n} more` : a.join(', ') || 'none');
const lockText = (l) =>
  l.unsure
    ? `? ${l.edge.door.id} (${w.rooms[l.edge.from]} -> ${w.rooms[l.edge.to]}): too many cases to be sure`
    : `${l.edge.door.id} (${w.rooms[l.edge.from]} -> ${w.rooms[l.edge.to]}): go this way without ${l.lacks?.length ? l.lacks.map(nameOf).join(' and ') : 'anything'} and you can't ${l.goal}. ${l.lacks ? '' : 'Nothing saves you. '}Left with ${list(l.rooms, 4)}`;

const ok = ordinary.ok && skill.ok && !faults.length && !never.length && !neverThings.length && !spaceReport?.bad.length;
const bySkill = {
  ok: skill.ok,
  finished: !!skill.best,
  doors: shortcuts.map((d) => d.id),
  early,
  locks: skill.stuck?.locks.map(lockText) ?? [],
  noWayHome: skill.homeless?.locks.map(lockText) ?? [],
};
if (flag('json')) {
  const strip = (r) => r && { style: r.style, seconds: r.clock, explored: r.explored, travelled: r.travelled, byRegion: r.byRegion, order: r.order, gains: r.gains, finished: r.finished, steps: r.steps };
  console.log(
    JSON.stringify({
      ok,
      bySkill,
      faults,
      notes,
      rooms: w.rooms.length,
      doors: atlas.doors.size,
      never,
      neverThings: neverThings.map((t) => t.id),
      locks: stuck?.locks.map(lockText) ?? [],
      noWayHome: homeless?.locks.map(lockText) ?? [],
      must: [...must].map((t) => w.terms[t]),
      runs: Object.fromEntries(Object.entries(runs).map(([k, r]) => [k, strip(r)])),
      space: spaceReport,
    }),
  );
  process.exit(ok ? 0 : 1);
}

const say = (s = '') => console.log(s);
const head = (s) => say(`\n== ${s}`);
const doorKinds = {};
for (const d of atlas.doors.values()) doorKinds[d.kind] = (doorKinds[d.kind] ?? 0) + 1;
const itemKinds = {};
for (const t of w.things) if (t.kind !== 'latch' && t.kind !== 'event') itemKinds[t.kind] = (itemKinds[t.kind] ?? 0) + 1;
const tally = (o) => Object.entries(o).map(([k, n]) => `${n} ${k}`).join(', ');
say(`${regions.length} regions, ${w.rooms.length} rooms, ${atlas.doors.size} doors (${tally(doorKinds)})`);
say(`Items: ${tally(itemKinds) || 'none'}. Loops: ${atlas.doors.size - w.rooms.length + 1}`);
say(`Starts in ${start}${starting.length ? ' with ' + starting.join(', ') : ''}. Ends with ${end ? goalTerm + ' in ' + w.rooms[end.room] : 'everything found'}`);

head('Ordinary route: can it be finished?');
for (const f of faults) say('  ✗ ' + f);
if (!best) {
  say('  ✗ NO. The furthest anybody gets without a one-way step:');
  say(`    ${full.home.size} rooms, holding ${list([...full.K].map((t) => nameOf(w.terms[t])), 30)}`);
  const shut = new Map();
  for (const e of w.edges) if (full.home.has(e.from) && !full.home.has(e.to) && !passes(e.alts, full.K)) shut.set(e.door.id, `${e.door.id} to ${w.rooms[e.to]} needs ${e.alts.map((a) => a.filter((t) => !full.K.has(t)).map((t) => nameOf(w.terms[t])).join('+')).join(' or ')}`);
  for (const s of shut.values()) say('    shut: ' + s);
} else say(`  ✓ yes. Can't be done without: ${list([...must].map((t) => w.terms[t]), 40)}`);
if (best && least.size !== must.size) say(`    One smallest set that does it: ${list([...least].map((t) => w.terms[t]), 40)}`);
if (never.length) say(`  ✗ Rooms nobody can ever reach: ${list(never, 20)}`);
if (neverThings.length) say(`  ✗ Things nobody can ever get: ${list(neverThings.map((t) => t.id), 20)}`);

head('Can you get stuck?');
if (!stuck) say('  not checked: it can\'t be finished yet');
else {
  say(`  ${stuck.oneWay.length} steps can't be taken back at once; each was tried by a player who had missed all they could`);
  for (const l of stuck.locks) say('  ✗ ' + lockText(l));
  if (!stuck.locks.length) say('  ✓ never');
  const only = homeless.locks.filter((l) => !stuck.locks.some((s) => s.edge === l.edge));
  for (const l of only) say('  ✗ ' + lockText(l) + ` (still finishable)`);
}

head('Or by skill: ' + list(bySkill.doors));
say(skill.best ? '  ✓ can finish' : '  ✗ cannot finish');
if (skill.stuck) {
  say(`  ${skill.stuck.oneWay.length} steps cannot be taken back at once`);
  for (const l of new Set([...bySkill.locks, ...bySkill.noWayHome])) say('  ✗ ' + l);
  if (skill.ok) say('  ✓ nobody stuck, always a way home');
}
say('  Earlier with just the dash: ' + list(early, Infinity));

const per = Object.fromEntries(regions.map((r) => [r.id, r]));
head('How long on the ordinary route?');
for (const [k, r] of Object.entries(runs)) {
  const what = { rush: 'Straight through, knowing the way', typical: 'Typical first time', all: 'Everything' }[k];
  say(`  ${what.padEnd(34)} ${hm(r.clock)}   rooms ${String(r.known.size).padStart(3)}/${w.rooms.length}   walking known ground ${Math.round((r.travelled / r.clock) * 100 || 0)}%${r.finished ? '' : '   ✗ never finishes, ends in ' + r.at}`);
}
say('  By region, typical (and everything):');
for (const id of Object.keys(per)) {
  const a = runs.typical.byRegion[id],
    b = runs.all?.byRegion[id],
    n = Object.keys(per[id].rooms).length;
  const t = (x) => (x ? hm(x.new + x.back) : '0:00');
  say(`    ${id.padEnd(14)} ${t(a)}  (${t(b)})   ${a?.rooms ?? 0}/${n} rooms, new ${hm(a?.new ?? 0)}, back through ${hm(a?.back ?? 0)}`);
}

head('Pacing, typical player');
const T = runs.typical;
say(`  0:00  start. Can be had next: ${list(T.first)}`);
let last = 0;
for (const g of T.gains) {
  if (g.kind === 'event' && !g.doors.length && !g.things.length && !w.asked.has(g.what)) continue;
  const gap = g.clock - last;
  last = g.clock;
  say(`  ${hm(g.clock)}  ${g.what} in ${g.room} (${Math.round(gap / 60)} min on, ${g.rooms} rooms seen)`);
  const regs = [...new Set(g.doors.map((d) => d.room.split('.')[0]))];
  say(`          opens ${g.doors.length} doors already passed${regs.length ? ` in ${regs.join(', ')}` : ''}, ${g.things.length} things already seen. Ways on: ${g.next.length} (${list(g.next, 6)})`);
}
const gaps = T.gains.filter((g) => g.kind === 'stitch').map((g) => g.clock);
if (gaps.length) {
  const all = [0, ...gaps, T.clock].map((c, i, a) => (i ? c - a[i - 1] : 0));
  say(`  Longest stretch without a new stitch: ${Math.round(Math.max(...all) / 60)} min`);
}

head('What each stitch and key is for');
const gives = [...new Set(w.things.filter((t) => t.kind === 'stitch' || t.kind === 'key').map((t) => t.gives))];
for (const g of gives) {
  const uses = where(g),
    regs = new Set([...atlas.doors.values()].filter((d) => [...termsOf(d.needs), ...termsOf(d.back)].includes(g)).map((d) => d.a.split('.')[0]));
  say(`  ${g.padEnd(14)} ${uses.filter((u) => u.startsWith('door')).length} doors in ${regs.size} regions, ${uses.filter((u) => !u.startsWith('door')).length} items or events${uses.length ? '' : '   ! opens nothing'}`);
}

head('Beds');
const beds = w.rooms.map((id, i) => [id, i]).filter(([id]) => atlas.rooms.get(id).plan.bed);
const far = [];
for (const [id, i] of w.rooms.map((id, i) => [id, i])) {
  const plan = atlas.rooms.get(id).plan;
  if (!['boss', 'fight', 'test'].includes(plan.role)) continue;
  // How long the walk back is after dying here, with everything in hand.
  let bestD = Infinity,
    bestBed = '';
  for (const [bid, b] of beds) {
    const dist = new Map([[b, 0]]),
      todo = [b];
    while (todo.length) {
      const r = todo.shift();
      for (const e of w.out[r]) {
        const d = dist.get(r) + (atlas.rooms.get(w.rooms[r]).plan.secs ?? 20);
        if (passes(e.alts, reachK) && d < (dist.get(e.to) ?? Infinity)) dist.set(e.to, d), todo.push(e.to);
      }
    }
    if ((dist.get(i) ?? Infinity) < bestD) (bestD = dist.get(i)), (bestBed = bid);
  }
  far.push({ id, d: bestD, bestBed });
}
say(`  ${beds.length}: ${list(beds.map((b) => b[0]), 30)}`);
far.sort((a, b) => b.d - a.d);
for (const x of far.slice(0, 4)) say(`  ${x.id} is ${x.d === Infinity ? 'nowhere near a bed' : `${Math.round(x.d)} s from the bed in ${x.bestBed}`}`);

// Which trinkets lie where one can have them without the stitch they work by. The label says so then (ui/requirements.ts), but a find one can put on is better.
{
  const text = readFileSync(join(ROOT, '../sim/notions.ts'), 'utf8'),
    wants = new Map([...text.matchAll(/^  '?([\w-]+)'?: \{\r?\n([\s\S]*?)^  \},/gm)].flatMap(([, id, body]) => (/^    needs: '(\w+)'/m.test(body) ? [[id, /^    needs: '(\w+)'/m.exec(body)[1]]] : []))),
    soon = w.things.filter((t) => {
      const want = t.kind === 'notion' && wants.get(t.what);
      if (!want || !w.terms.includes(want)) return false;
      const leave = new Set([w.terms.indexOf(want)]);
      return search(w, w.start, w.have, (s) => s.home.has(t.room) && passes(t.alts, s.K), { leave });
    });
  head('Trinkets');
  for (const t of soon) say(`  ${t.what} (${t.id}, ${w.rooms[t.room]}) can be found before ${wants.get(t.what)}`);
  if (!soon.length) say(`  ✓ all ${wants.size} that wait for a stitch lie behind it`);
}
if (spaceReport) {
  head('Space');
  if (spaceReport.homeless) say(`  ${spaceReport.homeless} rooms have no \`at\` and \`size\` yet`);
  for (const b of spaceReport.bad) say('  ✗ ' + b);
  if (!spaceReport.bad.length) say(`  ✓ ${spaceReport.placed} rooms stand clear of each other and every door is on its faces`);
}
if (flag('walk')) {
  head('The typical route');
  for (const s of T.steps) say(`  ${hm(s.clock)}  ${s.room}`);
}
if (notes.length) {
  head('Notes');
  for (const n of notes) say('  - ' + n);
}
say(!ok ? '\nPROBLEMS above, marked ✗' : '\nOK');
process.exit(ok ? 0 : 1);
