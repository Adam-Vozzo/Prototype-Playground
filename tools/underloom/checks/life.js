/**
 * The head counts, without a browser: hundreds of steps over the whole plan.
 *
 *   node tools/underloom/checks/life.js [--steps 200] [--runs 6] [--room thrums.warrens]
 *
 * Left alone: no kind dies out, none overruns. A room emptied: how much its neighbours feel it, and how many steps until it is itself
 * again. Its hunters killed: how the hunted do. The room in the running game is checks/life-room.js.
 */
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

process.removeAllListeners('warning');
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../../../src/prototypes/underloom'),
  load = (p) => import(pathToFileURL(join(ROOT, p)).href),
  args = process.argv.slice(2),
  opt = (n, or) => (args.includes('--' + n) ? args[args.indexOf('--' + n) + 1] : or);
const { Atlas } = await load('world/atlas.ts');
const { regions } = await load('world/plan/index.ts');
const { beat, meant: belongs, hardness } = await load('world/life.ts');
const { web } = await load('fauna/web.ts');
const atlas = new Atlas(regions),
  STEPS = +opt('steps', opt('beats', 200)),
  RUNS = +opt('runs', 6),
  failed = [];
const expect = (ok, what) => void (ok || failed.push(what));
const dice = (a) => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const ground = (seed, more = {}) => ({ atlas, open: () => true, seen: () => true, kept: () => false, hands: 1, rand: dice(seed), ...more });
const alive = [...atlas.rooms.values()].filter((r) => r.plan.life);
const plan = (id) => atlas.rooms.get(id).plan.life ?? {};
const now = (heads, id) => ({ ...plan(id), ...heads[id] });
const sum = (h) => Object.values(h).reduce((a, n) => a + n, 0);
const all = (heads) => {
  const t = {};
  for (const r of alive) for (const [s, n] of Object.entries(now(heads, r.id))) t[s] = (t[s] ?? 0) + n;
  return t;
};
const meant = all({});
/** The same with all four Hands gone, and halfway between the two, which is what the first part below runs. */
const late = {};
for (const r of alive) for (const [s, n] of Object.entries(belongs(atlas, r.id, 4))) late[s] = (late[s] ?? 0) + n;
const half = (s) => ((meant[s] ?? 0) + (late[s] ?? 0)) / 2;
const round = (n, d = 1) => +n.toFixed(d);
/** Every room takes part, as if the hero had stirred them all up. */
const stir = (heads) => {
  for (const r of alive) heads[r.id] = now(heads, r.id);
};

/* ---- left alone ---- */
const lone = {};
let worst = 0,
  full = ['', 0],
  most = 0;
for (let run = 0; run < RUNS; run++) {
  const heads = {},
    // Half of the time as planned, half with all four Hands gone and strangers about.
    g = ground(run + 1, { hands: run % 2 ? 4 : 1 });
  for (let b = 0; b < STEPS; b++) {
    stir(heads);
    const t = performance.now();
    beat(heads, g);
    worst = Math.max(worst, b > 20 ? performance.now() - t : 0);
    most = Math.max(most, performance.now() - t);
    const t2 = all(heads);
    for (const s of Object.keys(meant)) {
      const l = (lone[s] ??= { meant: meant[s], least: Infinity, most: 0, sum: 0, none: 0, n: 0 });
      const n = t2[s] ?? 0;
      l.least = Math.min(l.least, n);
      l.most = Math.max(l.most, n);
      l.sum += n;
      l.n++;
      if (!n) l.none++;
    }
    for (const r of alive) {
      const h = now(heads, r.id),
        n = sum(h);
      if (n > full[1]) full = [r.id, n, JSON.stringify(h)];
      expect(n <= Math.max(sum(r.plan.life) * 1.7 + 2, 6), `${r.id} fills up to ${n}, meant for ${sum(r.plan.life)}`);
    }
  }
}
const table = Object.entries(lone).map(([s, l]) => ({ kind: s, meant: half(s), least: l.least, average: round(l.sum / l.n), most: l.most, 'gone %': round((100 * l.none) / l.n) }));
if (args.includes('--table')) console.table(table);
for (const l of table) {
  // Strangers live off what is there, and leave when it runs short.
  expect(l.average >= l.meant * (late[l.kind] > meant[l.kind] ? 0.5 : 0.7) && l.average <= l.meant * 1.4 + 0.5, `${l.kind}: ${l.average} on average, meant ${l.meant}`);
  expect(l.meant < 3 || l['gone %'] === 0, `${l.kind} dies out for ${l['gone %']} % of the time`);
  expect(l['gone %'] < 25, `${l.kind} is gone for ${l['gone %']} % of the time`);
}

/* ---- a room emptied ---- */
const besides = (id) => [...new Set(atlas.rooms.get(id).doors.map((d) => atlas.across(d, id)))].filter((o) => atlas.rooms.get(o)?.plan.life);
function emptied(id, runs = 200) {
  const next = besides(id).filter((o) => Object.keys(plan(o)).some((s) => plan(id)[s])),
    had = sum(plan(id)),
    /** Of the kinds that were killed. */
    same = (h) => Object.keys(plan(id)).reduce((a, s) => a + (h[s] ?? 0), 0),
    hadNext = next.reduce((a, o) => a + same(plan(o)), 0),
    curve = Array(16).fill(0),
    beside = Array(16).fill(0);
  let back = 0;
  for (let run = 0; run < runs; run++) {
    const heads = { [id]: Object.fromEntries(Object.keys(plan(id)).map((s) => [s, 0])) },
      g = ground(1000 + run);
    let done = 0;
    for (let b = 0; b < 40; b++) {
      beat(heads, g);
      const n = sum(now(heads, id));
      if (b < 16) {
        curve[b] += n / runs;
        beside[b] += next.reduce((a, o) => a + same(now(heads, o)), 0) / runs;
      }
      if (!done && n >= had * 0.75) done = b + 1;
    }
    back += (done || 40) / runs;
  }
  return { room: id, had, 'steps till 3/4 back': round(back), back: curve.slice(0, 10).map((n) => round(n)).join(' '), 'next door had': hadNext, 'next door': beside.slice(0, 10).map((n) => round(n)).join(' ') };
}
const empties = (opt('room') ? [opt('room')] : alive.filter((r) => r.plan.role !== 'boss' && sum(r.plan.life) >= 3).map((r) => r.id)).map((id) => emptied(id, opt('room') ? 400 : 60));
const mean = (l) => l.reduce((a, n) => a + n, 0) / l.length;
const slow = empties.map((e) => e['steps till 3/4 back']);
expect(mean(slow) > 2 && mean(slow) < 9, `an emptied room takes ${round(mean(slow))} steps on average`);
for (const e of empties) expect(e['steps till 3/4 back'] < 16, `${e.room} takes ${e['steps till 3/4 back']} steps to come back`);
const felt = empties.filter((e) => e['next door had']).map((e) => Math.min(...e['next door'].split(' ').map(Number)) / e['next door had']);

/* ---- its hunters killed ---- */
const hunts = (s, p) => web[s]?.eats?.[p] ?? 0;
const freed = [];
for (const { id, plan: p } of alive) {
  const hunters = Object.keys(p.life).filter((s) => Object.keys(p.life).some((o) => hunts(s, o) >= 0.3)),
    prey = Object.keys(p.life).filter((o) => hunters.some((s) => hunts(s, o) >= 0.3) && !hunters.includes(o));
  if (!hunters.length || !prey.length || p.role === 'boss') continue;
  const run = (kill, after = [2, 3, 4, 5]) => {
    let n = 0;
    for (let r = 0; r < 200; r++) {
      const heads = { [id]: { ...plan(id) } },
        g = ground(5000 + r);
      for (let b = 0; b < 5; b++) beat(Object.assign(heads, { [id]: now(heads, id) }), g);
      if (kill) for (const s of hunters) heads[id] = { ...now(heads, id), [s]: 0 };
      for (let b = 1; b <= 5; b++) {
        beat(Object.assign(heads, { [id]: now(heads, id) }), g);
        if (after.includes(b)) for (const o of prey) n += now(heads, id)[o] / 200 / after.length;
      }
    }
    return round(n);
  };
  freed.push({ room: id, killed: hunters.join(), hunted: prey.join(), meant: prey.reduce((a, o) => a + p.life[o], 0), 'left alone': run(false), 'hunters killed': run(true) });
}
expect(mean(felt) < 0.9, `next door hardly notices: ${round(mean(felt), 2)} of its own kind are left`);
expect(mean(freed.map((f) => f['hunters killed'] / f['left alone'])) > 1.15, 'killing the hunters makes no difference to the hunted');

/* ---- too early, and very late ---- */
const bites = (s) => (web[s]?.eats?.hero ?? 0) >= 0.5,
  biters = (h) => Object.entries(h).reduce((a, [s, n]) => a + (bites(s) ? n : 0), 0),
  hours = {};
for (const r of alive) {
  if (r.plan.role === 'boss') continue;
  const by = [0, 1, 2, 3, 4].map((n) => belongs(atlas, r.id, n)),
    row = (hours[r.region.id] ??= { place: r.region.id, hard: hardness(r.id, 0), hands0: 0, hands1: 0, hands2: 0, hands3: 0, hands4: 0, worst: '' });
  by.forEach((h, n) => (row['hands' + n] += biters(h)));
  if (!hardness(r.id, 0)) expect(Object.entries(by[0]).every(([s, n]) => !bites(s) || n <= 1 || r.plan.kept?.includes(s)), `${r.id} is meant to be kind, and has ${JSON.stringify(by[0])}`);
  expect(JSON.stringify(by[1]) === JSON.stringify(plan(r.id)), `${r.id} with one Hand gone is not as planned`);
  const late = Object.keys(by[4]).filter((s) => bites(s) && !(s in plan(r.id)));
  if (r.plan.bed || r.doors.some((d) => atlas.across(d, r.id).split('.')[0] !== r.region.id)) expect(!late.length, `strangers (${late}) by a bed or in the way out: ${r.id}`);
  expect(late.length < 3, `${r.id} gets ${late}`);
  if (late.length) row.worst += `${r.id.split('.')[1]}: ${late} `;
}
expect(['thrums', 'drifts', 'creel', 'moth'].every((p) => hours[p].hands4 > hours[p].hands0), 'time makes no difference to a kind place');
if (args.includes('--table')) console.table(Object.values(hours));

/* ---- one player ---- */
{
  // Forty rooms seen, one of them emptied every other step.
  const heads = {},
    seen = new Set(alive.slice(0, 40).map((r) => r.id)),
    g = ground(77, { seen: (id) => seen.has(id) }),
    list = [...seen];
  let strange = 0,
    spent = 0;
  for (let b = 0; b < STEPS; b++) {
    if (b % 2) heads[list[(g.rand() * list.length) | 0]] = {};
    for (const id of list) if (b % 2 && heads[id] && !Object.keys(heads[id]).length) heads[id] = Object.fromEntries(Object.keys(plan(id)).map((s) => [s, 0]));
    const t = performance.now();
    beat(heads, g);
    spent = Math.max(spent, performance.now() - t);
    for (const id of Object.keys(heads)) if (!seen.has(id)) for (const s of Object.keys(heads[id])) if (!(s in plan(id))) strange++;
  }
  expect(!strange, 'strangers in rooms nobody has looked at yet');
  console.log(JSON.stringify({ failed: failed.length ? [...new Set(failed)] : 'nothing', 'ms a step, all rooms': round(worst, 2), 'the first': round(most, 2), 'for one player': round(spent, 2), 'fullest room': full, 'emptied: steps till 3/4 back': { average: round(mean(slow)), least: Math.min(...slow), most: Math.max(...slow) }, 'next door, at the lowest': round(mean(felt), 2), 'save, bytes': JSON.stringify(heads).length, 'rooms in it': Object.keys(heads).length }, null, 1));
}
if (args.includes('--table') || opt('room')) {
  console.table(empties);
  console.table(freed);
}
