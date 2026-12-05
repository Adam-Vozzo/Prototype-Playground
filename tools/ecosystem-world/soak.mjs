#!/usr/bin/env node
// Ebblight ecosystem soak (ENGINE.md 6.2; RULINGS R6, R9). Runs the real sim headless for N tides
// with the player idle at the start, and prints per tide: the population of every species in
// play against its clamp, each room's biomass as a share of its maximum, the abstract world (counts
// and records per room) and the state hash; then the event log (knocks, floods, ebbs, beats,
// deaths, light-falls, sprouts, migrations, releases). The whole run is repeated and must give
// the same hashes.
//
//   node tools/ecosystem-world/soak.mjs [--tides 20] [--seed 1] [--json FILE] [--log FILE] [--once] [--quiet]
//     --json FILE   per-second samples and per-tide rows, for charts
//     --log FILE    the full event log (stdout keeps it too unless --quiet)
//     --once        skip the repeat run (no determinism check)
//
// Fails (exit 1) on: a species over its clamp at any sample, or under its floor at a slack after the
// director's restock (the floor is restored at slack water, CREATURES.md 4.2 item 4),
// a NaN anywhere in biomass, census or records, two runs with different hashes, or any room's
// biomass falling to 30 % of its maximum or below (R6: grazing must not out-eat regrowth).
// Owner: ecosystem (assignment 10).
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..', '..');
const GAME = join(ROOT, 'src', 'prototypes', 'ebblight');
if (!process.execArgv.some((a) => a.includes('ts-loader'))) await import(pathToFileURL(join(HERE, 'lib', 'ts-loader.mjs')).href);

const argv = process.argv.slice(2);
const opt = (name, dflt) => { const i = argv.indexOf(`--${name}`); return i >= 0 && i + 1 < argv.length ? argv[i + 1] : dflt; };
const TIDES = Math.max(1, Number(opt('tides', 20)) | 0);
const SEED = Number(opt('seed', 1)) >>> 0;
const JSON_OUT = opt('json', null);
const LOG_OUT = opt('log', null);
const ONCE = argv.includes('--once');
const QUIET = argv.includes('--quiet');

const mod = (rel) => import(pathToFileURL(join(GAME, rel)).href);
const { createSim } = await mod('core/sim.ts');
const C = await mod('contracts.ts');
const { speciesName } = await mod('eco/director.ts');

const rooms = {};
for (const f of readdirSync(join(GAME, 'world', 'rooms')).sort()) if (f.endsWith('.room')) rooms[f.slice(0, -5)] = readFileSync(join(GAME, 'world', 'rooms', f), 'utf8');
const src = { map: readFileSync(join(GAME, 'world', 'world.map'), 'utf8'), rooms };

const idle = { moveX: 0, moveY: 0, sneak: false, jump: false, jumpPressed: false, eat: false, eatPressed: false, glowUp: false, glowUpPressed: false, glowDown: false, glowDownPressed: false, pause: false };
const PHASES = ['low slack', 'flood', 'high slack', 'ebb'];

function run(record) {
  const sim = createSim(src, SEED);
  const env = sim.env, eco = env.eco, dir = eco.director, store = env.store, def = env.world.def;
  const species = [];
  const sample = [], tides = [], log = [], fails = [];
  const minSeen = {}, maxSeen = {}, bioMin = {};
  const totals = () => {
    const out = {};
    for (const s of species) out[speciesName(s)] = dir.total(env, eco, s);
    return out;
  };
  const roomBio = () => {
    const out = {};
    for (const r of def.rooms) { const b = eco.roomBiomass(r.index); if (b === b) out[r.id] = b; }
    return out;
  };
  const census = () => {
    const rows = [];
    for (const r of def.rooms) {
      if (!eco.table.gridded[r.index]) continue;
      const parts = [];
      for (const s of species) {
        const n = dir.roomTotal(env, eco, r.index, s);
        if (n) parts.push(`${speciesName(s)} ${n}`);
      }
      const b = eco.roomBiomass(r.index);
      rows.push(`    ${r.id} ${r.name.padEnd(15)} biomass ${b === b ? (b * 100).toFixed(0).padStart(3) + '%' : '  - '}  ${parts.join(', ') || '(empty)'}`);
    }
    return rows;
  };
  const hasNaN = () => {
    for (const v of eco.biomass) if (v !== v) return 'biomass';
    for (const v of eco.counts) if (v !== v) return 'census count';
    for (const v of eco.reserves) if (v !== v) return 'census reserve';
    for (let i = 0; i < store.high; i++) if (store.alive[i] && (store.x[i] !== store.x[i] || store.y[i] !== store.y[i] || store.hunger[i] !== store.hunger[i])) return `record ${i}`;
    return null;
  };
  const drain = () => {
    const buf = [];
    eco.log.drain(buf);
    for (const line of buf) {
      const sp = line.indexOf(' ');
      const tick = Number(line.slice(0, sp));
      log.push({ tick, text: line.slice(sp + 1) });
    }
  };

  const startCycle = sim.clock.tide.cycle;
  const endCycle = startCycle + TIDES;
  let tick = 0, seeded = false, lastPhase = sim.clock.tide.phase, slackChecks = 0;
  const below = {};
  const hashes = [];
  while (sim.clock.tide.cycle < endCycle) {
    sim.tick(idle);
    tick++;
    if (!seeded && dir.seeded) {
      seeded = true;
      for (let s = 1; s < C.SPECIES_COUNT; s++) if (dir.inPlay[s]) species.push(s);
    }
    // a tide ends on the tick its cycle's low slack begins; the first row is the opening stock
    if (seeded && (tides.length === 0 || sim.clock.tide.cycle !== tides[tides.length - 1].cycle)) {
      const h = sim.hash();
      hashes.push(h);
      tides.push({ cycle: sim.clock.tide.cycle, tick, hash: h, totals: totals(), biomass: roomBio(), census: census() });
    }
    // the clamp's floor is enforced at slack water (CREATURES.md 4.2 item 4): checked on the tick
    // a slack begins, after the director has restocked; its ceiling holds at every sample
    const ph = sim.clock.tide.phase;
    if (ph !== lastPhase) {
      lastPhase = ph;
      if (seeded && (ph === C.PHASE.LOW_SLACK || ph === C.PHASE.HIGH_SLACK)) {
        slackChecks++;
        for (const s of species) {
          const n = dir.total(env, eco, s);
          if (n < dir.clampMin[s]) fails.push(`tick ${tick}: ${speciesName(s)} ${n} under its clamp ${dir.clampMin[s]}-${dir.clampMax[s]} after the slack's restock`);
        }
      }
    }
    if (tick % 60 !== 0) continue;
    drain();
    const t = totals(), b = roomBio(), tide = sim.clock.tide;
    for (const s of species) {
      const name = speciesName(s), n = t[name];
      minSeen[name] = Math.min(minSeen[name] ?? Infinity, n);
      maxSeen[name] = Math.max(maxSeen[name] ?? -Infinity, n);
      if (n < dir.clampMin[s]) below[name] = (below[name] ?? 0) + 1;
      if (n > dir.clampMax[s]) fails.push(`tick ${tick}: ${name} ${n} over its clamp ${dir.clampMin[s]}-${dir.clampMax[s]}`);
    }
    for (const [id, v] of Object.entries(b)) {
      bioMin[id] = Math.min(bioMin[id] ?? Infinity, v);
      if (v <= 0.3) fails.push(`tick ${tick}: ${id} biomass ${(v * 100).toFixed(1)} % of its maximum`);
    }
    const nan = hasNaN();
    if (nan) fails.push(`tick ${tick}: NaN in ${nan}`);
    if (record) sample.push({ tick, cycle: tide.cycle, t: tide.t, phase: tide.phase, level: tide.level, totals: t, biomass: b });
  }
  drain();
  const final = sim.hash();
  return { sim, dir, species, sample, tides, log, fails, minSeen, maxSeen, bioMin, hashes, final, ticks: tick, below, slackChecks };
}

const t0 = process.hrtime.bigint();
const a = run(true);
if (a.tides.length !== TIDES + 1) a.fails.push(`expected ${TIDES + 1} tide rows, got ${a.tides.length}`);
const ms = Number(process.hrtime.bigint() - t0) / 1e6;
const out = [];
const p = (s = '') => out.push(s);
const def = a.sim.env.world.def;
p(`Ebblight soak: seed ${SEED}, ${TIDES} tides, ${a.ticks} ticks (${(a.ticks / 60 / 60).toFixed(1)} min of world time) in ${(ms / 1000).toFixed(1)} s`);
const gridded = def.rooms.filter((r) => a.sim.env.eco.table.gridded[r.index]).map((r) => r.id);
p(`Rooms with grids: ${gridded.join(' ')} (${gridded.length} of 12); the others are solid placeholders`);
p('Species in play, clamps (map totals of CREATURES.md 4.2 scaled by the gridded rooms\' share of each species\' room capacity, 4.1):');
for (const s of a.species) p(`  ${speciesName(s).padEnd(8)} clamp ${a.dir.clampMin[s]}-${a.dir.clampMax[s]}  opening stock ${a.dir.stock[s]}${a.dir.share[s] < 1 ? `  (share ${a.dir.share[s].toFixed(2)})` : ''}`);
const notIn = [];
for (let s = 1; s < C.SPECIES_COUNT; s++) if (!a.dir.inPlay[s]) notIn.push(speciesName(s));
if (notIn.length) p(`  not in play: ${notIn.join(', ')} (no def and not a round-1 species, or no lair in a gridded room)`);
p();
for (let k = 0; k < a.tides.length; k++) {
  const t = a.tides[k];
  const label = k === 0 ? 'opening stock' : `after tide ${k}`;
  const pops = a.species.map((s) => `${speciesName(s)} ${t.totals[speciesName(s)]}`).join(', ');
  const bios = Object.entries(t.biomass).map(([id, v]) => `${id} ${(v * 100).toFixed(0)}%`).join(' ');
  p(`${label.padEnd(15)} tick ${String(t.tick).padStart(7)}  hash ${t.hash}  ${pops}  |  biomass ${bios}`);
  if (k % 5 === 0) for (const row of t.census) p(row);
}
p();
p('Range over the run (sampled every second):');
for (const s of a.species) {
  const n = speciesName(s);
  const under = a.below[n] ? `; under the floor for ${a.below[n]} s between a death and the next slack's restock` : '';
  p(`  ${n.padEnd(8)} ${a.minSeen[n]}-${a.maxSeen[n]} (clamp ${a.dir.clampMin[s]}-${a.dir.clampMax[s]}${under})`);
}
p(`  clamp floors checked at ${a.slackChecks} slacks, after each restock`);
p(`  lowest biomass: ${Object.entries(a.bioMin).map(([id, v]) => `${id} ${(v * 100).toFixed(1)}%`).join(', ')} (must stay above 30%)`);

// event log: one line per entry, with tide time
const counts = {};
for (const e of a.log) { const k = e.text.split(/[ ,]/)[0]; counts[k] = (counts[k] ?? 0) + 1; }
const logLines = a.log.map((e) => {
  const s = e.tick / 60;
  return `  ${String(e.tick).padStart(7)}  ${(s / 60).toFixed(1).padStart(5)} min  ${e.text}`;
});
p();
p(`Event log: ${a.log.length} entries (${Object.entries(counts).map(([k, v]) => `${k} ${v}`).join(', ')})`);
if (!QUIET) for (const l of logLines) p(l);
if (LOG_OUT) { mkdirSync(dirname(LOG_OUT), { recursive: true }); writeFileSync(LOG_OUT, logLines.join('\n') + '\n'); }

let ok = a.fails.length === 0;
p();
if (!ONCE) {
  const b = run(false);
  const same = b.hashes.length === a.hashes.length && b.hashes.every((h, i) => h === a.hashes[i]);
  p(`Determinism: second run ${same ? 'gives the same' : 'DIFFERS in its'} ${a.hashes.length} hashes (final ${a.final} / ${b.final})`);
  if (!same) ok = false;
}
if (a.fails.length) {
  p(`FAIL: ${a.fails.length} breaches; the first ten:`);
  for (const f of a.fails.slice(0, 10)) p(`  ${f}`);
}
p(ok ? 'PASS: every species inside its clamp at every slack, never over it, every room above 30% biomass, no NaN, same hashes' : 'FAIL');
console.log(out.join('\n'));
if (JSON_OUT) {
  mkdirSync(dirname(JSON_OUT), { recursive: true });
  writeFileSync(JSON_OUT, JSON.stringify({
    seed: SEED, tides: TIDES, species: a.species.map(speciesName),
    clamps: Object.fromEntries(a.species.map((s) => [speciesName(s), [a.dir.clampMin[s], a.dir.clampMax[s]]])),
    samples: a.sample, tideRows: a.tides.map(({ census, ...r }) => r), phases: PHASES,
  }));
}
process.exit(ok ? 0 : 1);
