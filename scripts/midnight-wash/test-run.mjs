// Drives whole nights headless with pilots of different skill, through the real Game, and fails if a limit is broken.
//   node scripts/midnight-wash/test-run.mjs [players = 24] [nights each = 5]
//   node scripts/midnight-wash/test-run.mjs --patrols [players] [nights]   everyone takes the road with the police on it
//   node scripts/midnight-wash/test-run.mjs --parts [nights per part = 24] [part ids]   what each part is worth, fitted from the start
import { rolldown } from 'rolldown';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { cpus, tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';

const src = fileURLToPath(new URL('../../src/prototypes/midnight-wash/', import.meta.url));
async function bundle() {
  const dir = mkdtempSync(join(tmpdir(), 'mw-run-')), entry = join(dir, 'entry.ts'), file = join(dir, 'run.mjs');
  writeFileSync(entry, ['game', 'sim/sim', 'sim/driver', 'sim/road', 'core/leg', 'core/rng', 'run/parts', 'run/rivals', 'run/night', 'run/run'].map((f) => `export * from ${JSON.stringify(join(src, f))};`).join('\n'));
  const b = await rolldown({ input: entry, logLevel: 'silent', external: (id) => { if (/^three|lib\/dom/.test(id)) throw new Error(`the run must not import ${id}`); return false; } });
  await b.write({ file, format: 'esm' }); return file;
}
// The same three people as test-sim.mjs. `taste`: do they build towards habits, or grab anything?
const PILOTS = {
  novice: { brave: 0.74, think: 0.3, room: 0.7, line: 0.2, slides: 0, wander: 0.5, keys: true, sight: 2.3, boost: 0.25, taste: 0 },
  decent: { brave: 0.88, think: 0.18, room: 0.55, line: 0.5, slides: 0.3, wander: 0.25, keys: true, sight: 2.9, boost: 0.6, taste: 0.6 },
  sharp: { brave: 0.99, think: 0.08, room: 0.35, line: 0.85, slides: 0.7, wander: 0.08, keys: false, sight: 3.4, boost: 1, taste: 1 },
};

/** Drives the night that's loaded in `game` to its end and says how it went. */
function drive(K, game, who, rng, only) {
  const P = PILOTS[who], D = new K.Driver({ ...P }, rng), dt = 1 / 60, { run } = game, o = { t: 0, menus: 0, wins: 0, losses: 0, bossWin: [0, 0, 0], bossTry: [0, 0, 0], legT: [], duels: 0, picks: [], spent: 0, broke: 0, stuck: '', roads: [], law: [] };
  let hold = 0, branch = 0, legAt = 0, legId = '', same = 0, lastS = 0, lastPlace = '', lastKind = '';
  const value = (p) => p.tier + P.taste * p.tags.reduce((t, g) => t + Math.min(2, run.tags().get(g) ?? 0) * 0.7, 0) + rng.range(0, 1);
  while (game.phase !== 'over' && game.phase !== 'dawn') {
    const { sim } = game, c = sim.car;
    if (game.phase === 'reward') { const three = run.reward.theirs; if (three.length !== 3) o.stuck = 'a reward without three parts'; const p = only ? null : [...three].sort((a, b) => value(b) - value(a))[0]; if (p) o.picks.push(p.id); game.choose(p); o.menus += 9; continue; }
    if (game.phase === 'parking') {
      const had = run.cash, shop = run.shop; if (!shop.parts.length) o.stuck = 'an empty shop'; if (!shop.parts.some((x) => x.price <= had) && !shop.items.some((x) => x.price <= had)) o.broke++;
      if (c.body < c.stats.bodyMax * 0.55) run.buy('full', sim) || run.buy('patch', sim); else if (c.body < c.stats.bodyMax * 0.8) run.buy('patch', sim);
      if (!only) for (const x of [...shop.parts].sort((a, b) => value(b.part) - value(a.part))) if (x.price <= run.cash) { const off = run.comesOff(x.part); if (!off || off.tier < x.part.tier) run.buy(x.part.id, sim); }
      if (!only && run.cash > 16000 && run.buy('more', sim)) for (const x of [...shop.parts].sort((a, b) => value(b.part) - value(a.part))) if (x.price <= run.cash) { const off = run.comesOff(x.part); if (!off || off.tier < x.part.tier) run.buy(x.part.id, sim); }
      for (const x of shop.items) if (!['patch', 'full', 'more'].includes(x.id) && x.price <= run.cash - 6000) run.buy(x.id, sim);
      o.spent += had - run.cash; game.leave(); o.menus += 25; continue;
    }
    if (c.leg.spec.id !== legId) { if (legId) { o.legT.push(o.t - legAt); if (lastKind !== 'parking') o.roads.push([lastPlace, o.t - legAt]); } lastPlace = c.leg.spec.place; lastKind = c.leg.spec.kind; if (lastKind === 'patrol') o.law.push({ place: lastPlace, act: Math.ceil(K.legNo(c.leg.spec.id) / 4), chased: 0, caught: 0 }); legAt = o.t; legId = c.leg.spec.id; const two = run.plan.after(legId); if (!two.length && K.legNo(legId) <= K.LEGS) o.stuck = `no road after ${legId}`; const rest = two.findIndex((l) => l.kind === 'parking'), duel = two.findIndex((l) => l.kind === 'duel'); const cops = two.findIndex((l) => l.kind === 'patrol'); branch = workerData.patrols && cops >= 0 ? cops : rest >= 0 && (c.body < c.stats.bodyMax * 0.55 || run.cash > 13000) ? rest : duel >= 0 && rng.chance(0.65) ? duel : rng.int(0, 1); }
    const a = K.along(c), foe = sim.rival, gap = foe ? K.along(foe) - a : 1e9;
    D.branch = branch; D.wish = null; D.cap = 1e9; D.manner.room = P.room; let flash = false;
    if (foe?.waiting && gap < 60 && gap > -90) flash = Math.floor(o.t * 2) !== Math.floor((o.t - dt) * 2);
    if (sim.duel.on && gap > 14 && gap < 60 && foe.leg === c.leg && who !== 'novice') { D.wish = foe.d; D.wishWeight = 0.25; }
    const i = D.step(c, sim.seen(c), dt, sim.rig); hold -= dt;
    const room = D.limit - c.speed; if (hold <= 0 && c.nerve > 25 && c.heat < 70 && room > 8 && rng.chance(P.boost * (sim.duel.on ? 1 : 0.35) * dt * 1.6)) hold = rng.range(0.8, 2.4);
    if (sim.law.chasing && c.nerve > 10 && c.heat < 75 && room > 4) hold = Math.max(hold, 0.3); // a siren behind you: anyone puts their foot down
    i.boost = hold > 0 && room > 4 && c.heat < (who === 'novice' ? 101 : 90); i.flash = flash;
    game.step(dt, i); o.t += dt; run.said.length = 0;
    for (const e of game.sim.events) if (e.t === 'duel') { const b = K.rivalById(e.rival)?.boss; if (e.phase === 'start') { o.duels++; if (b) o.bossTry[b - 1]++; } if (e.phase === 'win') { o.wins++; if (b) o.bossWin[b - 1]++; } if (e.phase === 'lose') o.losses++; } else if (e.t === 'police' && o.law.length) { const l = o.law[o.law.length - 1]; if (e.phase === 'spotted') l.chased = 1; if (e.phase === 'caught') l.caught = 1; }
    if (Math.abs(c.s - lastS) < 1 && game.phase === 'drive') { if ((same += dt) > 12) { o.stuck = `stood still on ${c.leg.spec.place}`; break; } } else { same = 0; lastS = c.s; }
    if (o.t > 2400) { o.stuck = 'a night without an end'; break; }
  }
  const left = game.sim.car.body; return { ...o, who, how: run.ended?.how ?? 'none', by: run.ended?.by?.id, legs: run.legsDone, near: run.near, earned: run.earned, cash: run.cash, parts: [...run.parts], habits: run.habits(), hits: run.hits, body: left, km: run.km };
}

if (!isMainThread) {
  const K = await import(pathToFileURL(workerData.file).href), out = [];
  globalThis.localStorage = { d: {}, getItem(k) { return this.d[k] ?? null; }, setItem(k, v) { this.d[k] = v; }, removeItem(k) { delete this.d[k]; } };
  parentPort.on('message', (job) => {
    if (!job) { parentPort.close(); return; }
    localStorage.d = {}; const rng = new K.Rng(job.seed * 77 + 5);
    if (job.part !== undefined) { const g = new K.Game(); g.save.nights = 3; g.use(new K.Run(job.seed, { car: 'hachi', glove: job.part || undefined })); g.go('drive'); parentPort.postMessage({ job, nights: [drive(K, g, 'decent', rng, true)] }); return; }
    const g = new K.Game(), nights = [];
    for (let n = 0; n < job.nights; n++) { g.save.car = rng.pick(g.save.cars); const glove = g.save.found.map(K.partById).filter((p) => p?.tier === 1); if (glove.length) g.save.glove = rng.pick(glove).id; g.begin(job.seed * 100 + n); nights.push({ ...drive(K, g, job.who, rng), car: g.save.car, cars: g.save.cars.length }); }
    parentPort.postMessage({ job, nights });
  });
} else {
  const args = process.argv.slice(2), parts = args.includes('--parts'), num = args.filter((a) => /^\d+$/.test(a)).map(Number), file = await bundle(), K = await import(pathToFileURL(file).href);
  const jobs = [], results = [], only = args.filter((a) => /^[a-z]+$/.test(a));
  if (parts) for (const id of ['', ...K.PARTS.map((p) => p.id).filter((id) => !only.length || only.includes(id))]) for (let i = 0; i < (num[0] ?? 24) * (id ? 1 : 3); i++) jobs.push({ part: id, seed: 500 + i });
  else for (const who of Object.keys(PILOTS)) for (let i = 0; i < (num[0] ?? 24); i++) jobs.push({ who, seed: 1 + i, nights: num[1] ?? 5 });
  const t0 = Date.now();
  await Promise.all(Array.from({ length: Math.max(1, Math.min(3, cpus().length - 1)) }, () => new Promise((done, fail) => { const w = new Worker(new URL(import.meta.url), { workerData: { file, patrols: args.includes('--patrols') } }); const go = () => w.postMessage(jobs.shift() ?? null); w.on('message', (m) => { results.push(m); go(); }); w.on('error', fail); w.on('exit', done); go(); })));
  const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0), pct = (a, f) => `${Math.round((100 * a.filter(f).length) / Math.max(1, a.length))}%`, bad = [], check = (ok, what) => { if (!ok) bad.push(what); };
  const all = results.flatMap((r) => r.nights); for (const n of all) if (n.stuck) check(false, `dead end: ${n.stuck}`);
  if (parts) {
    // Legs reached, plus a bit for body left and duels won: finer than win or lose.
    const score = (n) => n.legs + (n.how === 'dawn' ? 2 : 0) + n.wins * 0.5, by = new Map(); for (const r of results) by.set(r.job.part, [...(by.get(r.job.part) ?? []), ...r.nights]);
    const base = mean(by.get('').map(score)); console.log(`Nothing fitted: ${base.toFixed(2)}\n`);
    const rows = K.PARTS.filter((p) => by.has(p.id)).map((p) => { const a = by.get(p.id).map(score), m = mean(a), sd = Math.sqrt(mean(a.map((x) => (x - m) ** 2)) / a.length); return { p, d: m - base, sd }; }).sort((a, b) => b.d - a.d);
    for (const { p, d, sd } of rows) console.log(`${(d >= 0 ? '+' : '') + d.toFixed(2)} ±${sd.toFixed(2)}  ${p.tier} ${p.slot.padEnd(7)} ${p.name}`);
    if (!only.length) for (const t of [1, 2, 3]) console.log(`tier ${t}: ${mean(rows.filter((r) => r.p.tier === t).map((r) => r.d)).toFixed(2)}`);
  } else {
    for (const who of Object.keys(PILOTS)) {
      const rs = results.filter((r) => r.job.who === who); console.log(`\n${who}`);
      const nights = rs[0].nights.length; for (let n = 0; n < nights; n++) { const a = rs.map((r) => r.nights[n]); console.log(`  night ${n + 1}: sunrise ${pct(a, (x) => x.how === 'dawn').padStart(4)}  wrecked ${pct(a, (x) => x.how === 'wrecked').padStart(4)}  boss 1/2/3 ${[1, 2, 3].map((b) => a.filter((x) => x.how === 'boss' && K.rivalById(x.by).boss === b).length).join('/')}  legs ${mean(a.map((x) => x.legs)).toFixed(1)}  min ${mean(a.map((x) => (x.t + x.menus) / 60)).toFixed(1)}  duels ${mean(a.map((x) => x.wins)).toFixed(1)}/${mean(a.map((x) => x.wins + x.losses)).toFixed(1)}  near ${mean(a.map((x) => x.near)).toFixed(0)}  hits ${mean(a.map((x) => x.hits)).toFixed(0)}  earned ${mean(a.map((x) => x.earned)).toFixed(0)}  left ${mean(a.map((x) => x.cash)).toFixed(0)}  parts ${mean(a.map((x) => x.parts.length)).toFixed(1)}  habits ${mean(a.map((x) => x.habits.length)).toFixed(1)}  cars ${mean(a.map((x) => x.cars)).toFixed(1)}`); }
      const a = rs.flatMap((r) => r.nights), won = a.filter((x) => x.how === 'dawn'); console.log(`  bosses won ${[0, 1, 2].map((b) => `${a.reduce((t, x) => t + x.bossWin[b], 0)}/${a.reduce((t, x) => t + x.bossTry[b], 0)}`).join(' ')}  leg ${mean(a.flatMap((x) => x.legT)).toFixed(0)} s  whole night ${won.length ? (mean(won.map((x) => x.t + x.menus)) / 60).toFixed(1) : '-'} min  couldn't afford a thing ${mean(a.map((x) => x.broke)).toFixed(2)}`);
      const L = a.flatMap((x) => x.law), R = a.flatMap((x) => x.roads); console.log(`  seconds a leg: ${['bayshore', 'inner', 'coast', 'touge'].map((p) => `${p} ${mean(R.filter((x) => x[0] === p).map((x) => x[1])).toFixed(0)}`).join('  ')}\n  patrols, chased/caught of driven: ${['bayshore', 'inner', 'coast', 'touge'].map((p) => { const l = L.filter((x) => x.place === p); return `${p} ${l.filter((x) => x.chased).length}/${l.filter((x) => x.caught).length} of ${l.length}`; }).join('  ')}  (touge in act 1: ${L.filter((x) => x.place === 'touge' && x.act === 1).length})\n  first nights to the sun ${pct(rs.map((r) => r.nights[0]), (x) => x.how === 'dawn')}, later ones ${pct(rs.flatMap((r) => r.nights.slice(1)), (x) => x.how === 'dawn')}`);
    }
    const first = results.filter((r) => r.job.who === 'decent').map((r) => r.nights[0]), rate = first.filter((x) => x.how === 'dawn').length / first.length, later = results.filter((r) => r.job.who === 'decent').flatMap((r) => r.nights.slice(1)), won = all.filter((x) => x.how === 'dawn'), len = mean(won.map((x) => x.t + x.menus)) / 60;
    check(rate >= 0.06 && rate <= 0.32, `a decent driver sees the sun on ${Math.round(rate * 100)}% of first nights`); check(later.filter((x) => x.how === 'dawn').length / Math.max(1, later.length) > rate * 0.8, 'nights don’t get easier with practice'); check(!won.length || (len > 11 && len < 16.5), `a whole night takes ${len.toFixed(1)} minutes`);
    for (const how of ['dawn', 'wrecked', 'boss']) check(all.some((x) => x.how === how), `nobody's night ends '${how}'`);
  }
  console.log(`\n${all.length} nights in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  if (bad.length) { console.error('BROKEN\n  ' + [...new Set(bad)].join('\n  ')); process.exit(1); } console.log('All limits hold.');
}
