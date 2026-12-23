#!/usr/bin/env node
// Ebblight ecosystem soak (ENGINE.md 6.2; RULINGS R6, R9, R13). Runs the real sim headless for N
// tides and prints per tide: the population of every species in play against its clamp, what the
// director released and what was born and died of each species in that tide, each room's biomass
// as a share of its maximum (the room file's sites and lit sprouts, the figure R6 is judged on;
// sprouts are also printed apart), where the Lintels stood at high slack, and the state hash; then
// the totals and the event log. The whole run is repeated and must give the same hashes.
//
// The player (R13): god mode, curled in den D1 from the first second, so it never dies, nothing
// runs through skipTo, and 20 tides are 20 real tides. Every tick column is the sim's own tick
// (EB6: one clock for rows and events).
//
//   node tools/ecosystem-world/soak.mjs [--tides 20] [--seed 1] [--json FILE] [--log FILE] [--once] [--quiet]
//     --json FILE   per-second samples and per-tide rows, for charts
//     --log FILE    the full event log (stdout keeps it too unless --quiet)
//     --once        skip the repeat run (no determinism check)
//
// Fails (exit 1) on:
//   - the director releasing more than 8 of any one species in any 20 tides (R13; the opening
//     stock is not a release);
//   - a species outside its clamps at a slack, after that slack's restock (R13), or over its
//     ceiling at any sample;
//   - a room's biomass (R6's figure) at 30 % of its maximum or below at any sample;
//   - a NaN anywhere in biomass, census or records; two runs with different hashes;
//   - the player not curled in a den, or dead, at any sample.
// Owner: ecosystem (lane E).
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
const RELEASE_CAP = 8, CAP_WINDOW = 20;           // R13: at most 8 releases of a species in 20 tides

const mod = (rel) => import(pathToFileURL(join(GAME, rel)).href);
const { createSim } = await mod('core/sim.ts');
const C = await mod('contracts.ts');
const { speciesName } = await mod('eco/director.ts');
const { denWorldPoint } = await mod('player/player.ts');

const rooms = {};
for (const f of readdirSync(join(GAME, 'world', 'rooms')).sort()) if (f.endsWith('.room')) rooms[f.slice(0, -5)] = readFileSync(join(GAME, 'world', 'rooms', f), 'utf8');
const src = { map: readFileSync(join(GAME, 'world', 'world.layout'), 'utf8'), rooms };

const idle = { moveX: 0, moveY: 0, sneak: false, jump: false, jumpPressed: false, eat: false, eatPressed: false, glowUp: false, glowUpPressed: false, glowDown: false, glowDownPressed: false, pause: false };
const down = { ...idle, moveY: 1 };
const PHASES = ['low slack', 'flood', 'high slack', 'ebb'];
const NAMES = ['player', 'float', 'stud', 'turnkey', 'lintel', 'shutter', 'caisson'];
const spOf = (word) => NAMES.indexOf(word);

/** One log line -> what it counts for: [kind, species, n] with kind release | birth | death | cross. */
function classify(text, def) {
  let m;
  // round 3 (EB5): a hunter of the opening stock that waited for a lair with prey is still the
  // opening stock ('(opening stock' with or without a reason after it)
  if ((m = /^release (\w+)/.exec(text))) return text.includes('(opening stock') ? null : ['release', spOf(m[1]), 1];
  if ((m = /^bud (\w+)/.exec(text))) return ['birth', spOf(m[1]), 1];
  if ((m = /^spawn (\d+) (\w+)/.exec(text))) return ['birth', spOf(m[2]), Number(m[1])];
  if ((m = /^death (\w+)(?: #\d+)?(?: in (r\d\d))?.* by (\S+)/.exec(text))) return ['death', spOf(m[1]), 1, m[3], m[2] ?? '?'];
  if ((m = /^migrate (\w+)(?: #\d+)? (r\d\d) -> (r\d\d)/.exec(text))) {
    const row = (id) => Number(id[2]);
    return [row(m[2]) !== row(m[3]) ? 'cross' : 'move', spOf(m[1]), 1, text.includes('(the tide)') ? 'tide' : text.includes('(to food)') ? 'food' : 'walk', `${m[2]}>${m[3]}`];
  }
  void def;
  return null;
}

function run(record) {
  const sim = createSim(src, SEED);
  const env = sim.env, eco = env.eco, dir = eco.director, store = env.store, def = env.world.def;
  // R13: the idle player cannot die. God mode, placed in den D1 and holding Down until it curls.
  sim.godmode = true;
  const [dx, dy] = denWorldPoint(def, 0);
  sim.player.place(dx, dy);
  const species = [];
  const sample = [], tides = [], log = [], fails = [];
  const minSeen = {}, maxSeen = {}, bioMin = {}, sproutMin = {};
  const tally = () => ({ release: new Array(7).fill(0), birth: new Array(7).fill(0), death: new Array(7).fill(0), starve: new Array(7).fill(0), eaten: new Array(7).fill(0), cross: new Array(7).fill(0), move: new Array(7).fill(0) });
  let cur = tally();
  const all = tally();
  // per species: deaths by room and cause, and moves by link in each direction (the tide's apart)
  const byRoom = {}, byLink = {};
  const bump = (o, s, k, n) => { const t = (o[s] ??= {}); t[k] = (t[k] ?? 0) + n; };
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
  const sproutBio = () => {
    const out = {};
    for (const r of def.rooms) { const b = eco.sproutBiomass(r.index); if (b === b) out[r.id] = b; }
    return out;
  };
  const roomOf = (wx, wy) => Math.floor(wy / C.H) * C.MAP_COLS + Math.floor(wx / C.W);
  const lintelRooms = () => {
    const out = [];
    for (let i = 1; i < store.high; i++) if (store.alive[i] && store.species[i] === C.SPECIES.LINTEL) out.push(def.rooms[roomOf(store.x[i], store.y[i])]?.id ?? '?');
    return out.sort().join(' ') || '-';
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
      const b = eco.roomBiomass(r.index), sb = eco.sproutBiomass(r.index);
      rows.push(`    ${r.id} ${r.name.padEnd(15)} biomass ${b === b ? (b * 100).toFixed(0).padStart(3) + '%' : '  - '}${sb === sb ? ` (sprouts ${(sb * 100).toFixed(0)}%)` : ''}  ${parts.join(', ') || '(empty)'}`);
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
  // round 3 (EB8): each room's own tide line (eco/growth.ts) read into the tide's row: catches,
  // node moves, sites under 0.6 and the lowest site, and the Studs below the crust at the knock and
  // when the line enters the tidal row (R16: the climb is judged there)
  let roomTide = {};
  const TIDE_LINE = /^tide \d+ (r\d\d): grazed ([\d.]+) b, node moves (\d+), catches (\d+)(?:, studs below the crust at knock\/flood\/line\/high ([\d-]+)\/([\d-]+)\/([\d-]+)\/([\d-]+))?(?:, sites under 0\.6 (\d+), lowest site ([\d.]+))?/;
  const drain = () => {
    const buf = [];
    eco.log.drain(buf);
    for (const line of buf) {
      const sp = line.indexOf(' ');
      const tick = Number(line.slice(0, sp));
      const text = line.slice(sp + 1);
      log.push({ tick, text });
      const tm = TIDE_LINE.exec(text);
      if (tm) {
        const n = (v) => (v === undefined || v === '-' ? null : Number(v));
        roomTide[tm[1]] = { grazed: Number(tm[2]), moves: Number(tm[3]), catches: Number(tm[4]), knock: n(tm[5]), line: n(tm[7]), high: n(tm[8]), under: n(tm[9]), lowest: n(tm[10]) };
        continue;
      }
      const c = classify(text, def);
      if (!c || c[1] < 0) continue;
      const [kind, s, n, by, where] = c;
      cur[kind][s] += n; all[kind][s] += n;
      if (kind === 'death') {
        const k = by === 'starvation' ? 'starve' : 'eaten';
        cur[k][s] += n; all[k][s] += n;
        bump(byRoom, s, `${where} ${k}`, n);
      } else if (kind === 'cross' || kind === 'move') bump(byLink, s, `${where} ${by}`, n);
    }
  };

  const startCycle = sim.clock.tide.cycle;
  const endCycle = startCycle + TIDES;
  let tick = 0, seeded = false, lastPhase = sim.clock.tide.phase, slackChecks = 0, curledAt = -1, highLintels = '-';
  const below = {};
  const hashes = [];
  while (sim.clock.tide.cycle < endCycle) {
    sim.tick(curledAt < 0 && tick < 600 ? down : idle);
    tick++;
    if (curledAt < 0 && env.player.curled) curledAt = env.tick;
    if (!seeded && dir.seeded) {
      seeded = true;
      for (let s = 1; s < C.SPECIES_COUNT; s++) if (dir.inPlay[s]) species.push(s);
    }
    // a tide ends on the tick its cycle's low slack begins; the first row is the opening stock
    if (seeded && (tides.length === 0 || sim.clock.tide.cycle !== tides[tides.length - 1].cycle)) {
      drain();
      const h = sim.hash();
      hashes.push(h);
      tides.push({ cycle: sim.clock.tide.cycle, tick: env.tick, hash: h, totals: totals(), biomass: roomBio(), sprouts: sproutBio(), census: census(), tally: cur, highLintels, rooms: roomTide });
      cur = tally();
      roomTide = {};
    }
    const ph = sim.clock.tide.phase;
    if (ph !== lastPhase) {
      lastPhase = ph;
      // R13: inside the clamps at each slack, after that slack's restock (the director ran this tick)
      if (seeded && (ph === C.PHASE.LOW_SLACK || ph === C.PHASE.HIGH_SLACK)) {
        slackChecks++;
        for (const s of species) {
          const n = dir.total(env, eco, s);
          if (n < dir.clampMin[s] || n > dir.clampMax[s]) fails.push(`tick ${env.tick}: ${speciesName(s)} ${n} outside its clamp ${dir.clampMin[s]}-${dir.clampMax[s]} after the ${PHASES[ph]}'s restock`);
        }
      }
    }
    if (ph === C.PHASE.HIGH_SLACK && sim.clock.tide.t > 0 && tick % 60 === 30) highLintels = lintelRooms();
    if (tick % 60 !== 0) continue;
    drain();
    const t = totals(), b = roomBio(), sb = sproutBio(), tide = sim.clock.tide;
    for (const s of species) {
      const name = speciesName(s), n = t[name];
      minSeen[name] = Math.min(minSeen[name] ?? Infinity, n);
      maxSeen[name] = Math.max(maxSeen[name] ?? -Infinity, n);
      if (n < dir.clampMin[s]) below[name] = (below[name] ?? 0) + 1;
      if (n > dir.clampMax[s]) fails.push(`tick ${env.tick}: ${name} ${n} over its clamp ${dir.clampMin[s]}-${dir.clampMax[s]}`);
    }
    for (const [id, v] of Object.entries(b)) {
      bioMin[id] = Math.min(bioMin[id] ?? Infinity, v);
      if (v <= 0.3) fails.push(`tick ${env.tick}: ${id} biomass ${(v * 100).toFixed(1)} % of its maximum`);
    }
    for (const [id, v] of Object.entries(sb)) sproutMin[id] = Math.min(sproutMin[id] ?? Infinity, v);
    const nan = hasNaN();
    if (nan) fails.push(`tick ${env.tick}: NaN in ${nan}`);
    if (tick > 600 && (!env.player.curled || !env.player.alive)) fails.push(`tick ${env.tick}: the idle player is not curled in its den`);
    if (record) sample.push({ tick: env.tick, cycle: tide.cycle, t: tide.t, phase: tide.phase, level: tide.level, totals: t, biomass: b });
  }
  drain();
  // R13's cap: releases of each species in any CAP_WINDOW consecutive tides (rows 1..N)
  const rows = tides.slice(1);
  for (const s of species) {
    let worst = 0, at = 0;
    for (let k = 0; k < rows.length; k++) {
      let n = 0;
      for (let j = k; j < Math.min(rows.length, k + CAP_WINDOW); j++) n += rows[j].tally.release[s];
      if (n > worst) { worst = n; at = k + 1; }
    }
    if (worst > RELEASE_CAP) fails.push(`the director released ${worst} ${speciesName(s)}s in the ${Math.min(CAP_WINDOW, rows.length)} tides from tide ${at} (cap ${RELEASE_CAP}, R13)`);
  }
  if (curledAt < 0) fails.push('the idle player never curled in den D1');
  const final = sim.hash();
  return { sim, dir, species, sample, tides, log, fails, minSeen, maxSeen, bioMin, sproutMin, hashes, final, ticks: env.tick, below, slackChecks, all, curledAt, byRoom, byLink };
}

const t0 = process.hrtime.bigint();
const a = run(true);
if (a.tides.length !== TIDES + 1) a.fails.push(`expected ${TIDES + 1} tide rows, got ${a.tides.length}`);
const ms = Number(process.hrtime.bigint() - t0) / 1e6;
const out = [];
const p = (s = '') => out.push(s);
const def = a.sim.env.world.def;
p(`Ebblight soak: seed ${SEED}, ${TIDES} tides, ${a.ticks} ticks (${(a.ticks / 60 / 60).toFixed(1)} min of world time) in ${(ms / 1000).toFixed(1)} s`);
p(`The player: god mode, curled in den D1 from tick ${a.curledAt}; nothing ran through skipTo`);
const gridded = def.rooms.filter((r) => a.sim.env.eco.table.gridded[r.index]).map((r) => r.id);
p(`Rooms with grids: ${gridded.join(' ')} (${gridded.length} of 12)`);
p('Species in play, clamps (map totals of CREATURES.md 4.2):');
for (const s of a.species) p(`  ${speciesName(s).padEnd(8)} clamp ${a.dir.clampMin[s]}-${a.dir.clampMax[s]}  opening stock ${a.dir.stock[s]}${a.dir.share[s] < 1 ? `  (share ${a.dir.share[s].toFixed(2)})` : ''}`);
const notIn = [];
for (let s = 1; s < C.SPECIES_COUNT; s++) if (!a.dir.inPlay[s]) notIn.push(speciesName(s));
if (notIn.length) p(`  not in play: ${notIn.join(', ')}`);
p();
p('Per tide: totals at the tide\'s end; r/b/d = released by the director / born / died during the tide; Lintels at high slack');
for (let k = 0; k < a.tides.length; k++) {
  const t = a.tides[k];
  const label = k === 0 ? 'opening stock' : `after tide ${k}`;
  const pops = a.species.map((s) => {
    const n = speciesName(s);
    return k === 0 ? `${n} ${t.totals[n]}` : `${n} ${String(t.totals[n]).padStart(3)} (r${t.tally.release[s]} b${t.tally.birth[s]} d${t.tally.death[s]})`;
  }).join(', ');
  const bios = Object.entries(t.biomass).map(([id, v]) => `${id} ${(v * 100).toFixed(0)}%`).join(' ');
  p(`${label.padEnd(15)} tick ${String(t.tick).padStart(7)}  hash ${t.hash}  ${pops}${k ? `  lintels@high ${t.highLintels}` : ''}`);
  p(`${''.padEnd(15)} biomass ${bios}${Object.keys(t.sprouts).length ? `  | sprouts apart: ${Object.entries(t.sprouts).map(([id, v]) => `${id} ${(v * 100).toFixed(0)}%`).join(' ')}` : ''}`);
  if (k > 0 && Object.keys(t.rooms ?? {}).length) {
    const R = t.rooms, ids = Object.keys(R).sort();
    const catches = ids.filter((id) => R[id].catches > 0).map((id) => `${id} ${R[id].catches}`).join(' ') || 'none';
    const moves = ids.map((id) => `${id} ${R[id].moves}`).join(' ');
    const tidal = ids.filter((id) => R[id].knock !== null);
    p(`${''.padEnd(15)} catches ${catches}  | node moves ${moves}`);
    p(`${''.padEnd(15)} tidal rooms (sites under 0.6, lowest site; Studs below the crust at the knock > when the line enters the row): ${tidal.map((id) => `${id} ${R[id].under ?? '-'}, ${R[id].lowest ?? '-'}; ${R[id].knock}>${R[id].line ?? '-'}`).join('  ')}`);
  }
  if (k % 5 === 0) for (const row of t.census) p(row);
}
p();
p(`Over ${TIDES} tides (R13's table):`);
p('  species   released  born  died (starved, eaten)  crossed rows');
for (const s of a.species) {
  const A = a.all;
  p(`  ${speciesName(s).padEnd(8)}  ${String(A.release[s]).padStart(8)}  ${String(A.birth[s]).padStart(4)}  ${String(A.death[s]).padStart(4)} (${A.starve[s]}, ${A.eaten[s]})${String(A.cross[s]).padStart(14)}`);
}
p();
p('Deaths by room (starved / eaten), and moves by link in each direction (tide = carried by the tide, food = a hungry raft riding the water to food, walk = its own legs):');
for (const s of a.species) {
  const rooms = {};
  for (const [k, n] of Object.entries(a.byRoom[s] ?? {})) { const [id, why] = k.split(' '); (rooms[id] ??= { starve: 0, eaten: 0 })[why] += n; }
  const ids = Object.keys(rooms).sort();
  const starvedAll = ids.reduce((t, id) => t + rooms[id].starve, 0);
  const worst = ids.reduce((w, id) => (rooms[id].starve > (rooms[w]?.starve ?? -1) ? id : w), '');
  p(`  ${speciesName(s)} deaths: ${ids.map((id) => `${id} ${rooms[id].starve}/${rooms[id].eaten}`).join(', ') || 'none'}${starvedAll ? `  (most starvations: ${worst}, ${(100 * rooms[worst].starve / starvedAll).toFixed(0)} % of ${starvedAll})` : ''}`);
  const links = {};
  for (const [k, n] of Object.entries(a.byLink[s] ?? {})) {
    const [ab, how] = k.split(' ');
    const [x, y] = ab.split('>');
    const key = `${x < y ? x : y}-${x < y ? y : x} ${how}`;
    const l = (links[key] ??= { fwd: 0, back: 0, a: x < y ? x : y, b: x < y ? y : x });
    if (x < y) l.fwd += n; else l.back += n;
  }
  const keys = Object.keys(links).sort();
  if (keys.length) p(`  ${speciesName(s)} moves: ${keys.map((k) => { const l = links[k]; return `${l.a}>${l.b} ${l.fwd} / ${l.b}>${l.a} ${l.back} (${k.split(' ')[1]})`; }).join('; ')}`);
}

// round 3 (R16, EB4, EB1): the tidal rooms over the run
{
  const rows = a.tides.slice(1).filter((t) => t.rooms && Object.keys(t.rooms).length);
  const ids = [...new Set(rows.flatMap((t) => Object.keys(t.rooms).filter((id) => t.rooms[id].knock !== null)))].sort();
  p();
  p('Tidal rooms over the run (R16): tides with a site under 0.6; Studs below the crust at the knock that were above it when the line entered the tidal row');
  let kb = 0, ka = 0;
  for (const id of ids) {
    let under = 0, n = 0, b = 0, up = 0;
    for (const t of rows) {
      const R = t.rooms[id];
      if (!R) continue;
      n++;
      if (R.under > 0) under++;
      if (R.knock > 0 && R.line !== null) { b += R.knock; up += Math.max(0, R.knock - R.line); }
    }
    kb += b; ka += up;
    p(`  ${id}: a site under 0.6 in ${under} of ${n} tides; climbed ${up} of ${b} (${b ? ((100 * up) / b).toFixed(0) : '-'} %)`);
  }
  p(`  all tidal rooms: climbed ${ka} of ${kb} (${kb ? ((100 * ka) / kb).toFixed(0) : '-'} %)`);
  const catches = {};
  for (const t of rows) for (const [id, R] of Object.entries(t.rooms)) if (R.catches) catches[id] = (catches[id] ?? 0) + R.catches;
  p(`  catches by room (the hunters' kills, from the rooms' tide lines): ${Object.entries(catches).map(([id, n]) => `${id} ${n}`).join(', ') || 'none'}`);
}

p();
p('Range over the run (sampled every second):');
for (const s of a.species) {
  const n = speciesName(s);
  const under = a.below[n] ? `; under the floor for ${a.below[n]} s between a death and the next slack's restock` : '';
  p(`  ${n.padEnd(8)} ${a.minSeen[n]}-${a.maxSeen[n]} (clamp ${a.dir.clampMin[s]}-${a.dir.clampMax[s]}${under})`);
}
p(`  clamps checked at ${a.slackChecks} slacks, after each restock`);
p(`  lowest biomass (the room file's sites and lit sprouts, R6): ${Object.entries(a.bioMin).map(([id, v]) => `${id} ${(v * 100).toFixed(1)}%`).join(', ')} (must stay above 30%)`);
if (Object.keys(a.sproutMin).length) p(`  lowest sprout biomass, apart: ${Object.entries(a.sproutMin).map(([id, v]) => `${id} ${(v * 100).toFixed(1)}%`).join(', ')}`);

// event log: one line per entry, with the sim's tick and world time
const counts = {};
for (const e of a.log) { const k = e.text.split(/[ ,]/)[0]; counts[k] = (counts[k] ?? 0) + 1; }
const logLines = a.log.map((e) => `  ${String(e.tick).padStart(7)}  ${(e.tick / 3600).toFixed(1).padStart(5)} min  ${e.text}`);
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
p(ok ? `PASS: at most ${RELEASE_CAP} releases of a species in ${CAP_WINDOW} tides, every species inside its clamps at every slack, never over its ceiling, every room above 30% biomass, no NaN, same hashes` : 'FAIL');
console.log(out.join('\n'));
if (JSON_OUT) {
  mkdirSync(dirname(JSON_OUT), { recursive: true });
  writeFileSync(JSON_OUT, JSON.stringify({
    seed: SEED, tides: TIDES, species: a.species.map(speciesName),
    clamps: Object.fromEntries(a.species.map((s) => [speciesName(s), [a.dir.clampMin[s], a.dir.clampMax[s]]])),
    samples: a.sample, tideRows: a.tides.map(({ census, ...r }) => r), phases: PHASES, totals: a.all, deathsByRoom: a.byRoom, movesByLink: a.byLink,
  }));
}
process.exit(ok ? 0 : 1);
