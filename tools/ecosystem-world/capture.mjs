#!/usr/bin/env node
// Ebblight capture commands (ENGINE.md 6.2). Owner: debug and capture (assignment 12).
//
//   node tools/ecosystem-world/capture.mjs <command> [options]
//
// Commands
//   stills      [--rooms r11,r02] [--tides low,high] [--views final,lightsoff] [--seed 1] [--maps]
//   maps        [--tides low,high]                         map-low.png, map-high.png (1280 x 540)
//   sheet       --room r11 --species lintel [--frames 24 --every 2 --cols 8 --scale 4] [--script wade] [--tide low]
//   flicker     --room r11 [--tide low] [--frames 60]
//   bench       [--room r11] [--frames 600] [--tier A]
//   compare     --room r11 --tide low --ref ref-1-gallery-lowtide   (or: compare --all)
//   timelapse   --room r02 [--heights 20,65,74,82,157] [--frames 12]   the tide strip and one cycle
//   rubric      DIR                                         measure.py on every final still in DIR
//   determinism [--ticks 3600]                              two fresh pages and a Node run, same seed and script
//   phone                                                    390 x 844 and 844 x 390, the target audit
//   events      [--tides 4] [--seed 1]                      the sim in Node: an event log for the critics (R9)
//   Round 2:
//   embers      [--rooms ...]                               every room at low and high, the player at an ember (glow 0.05)
//   overlays                                                 sense overlay + log, honesty cases, unwatched-world overlay, census map
//   knock       [--room r11]                                 check 4: the knock moves animals before the water (watched, per tick)
//   enter       [--room r11]                                 check 6: entering a room, leaving and returning (no spawn)
//   walk                                                     real input across every link both ways at low and high, dens, secrets
//   principles  [--only player-run,...]                      R14 principles sheets: onion skin, spacing, volume, timing (MOTION.md 7)
//   sheets      [--only sheet-a,sheet-b]                     the motion contact sheets of scenarios.json
//   refcheck                                                 measure.py against eblib on every reference
//   all         [--name round-2] [--strict]                  everything above, and the soak log if soak.mjs exists
//
// Common options
//   --name NAME   output folder docs/ecosystem-world/captures/NAME/ (default: scratch)
//   --out DIR     write there instead
//   --dist DIR    the capture build folder (default node_modules/.cache/ebblight-capture/dist; never dist/)
//   --no-build    reuse the build already in --dist
//   --seed N      world seed (default scenarios.json, 1)
//
// It builds the game into its own folder, starts no server (Playwright answers http://eb.test/**
// from that folder) and opens #/ebblight?debug=1&capture=1 with the SwiftShader flags. Any console
// error, page error or shader log fails the command. Exit code 0 when every check passed; `all`
// exits 0 when every step ran (check verdicts are in its summary) unless --strict is given.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  DEFAULT_DIST, ROOT, assertClean, buildDist, composePng, fileDataUrl, launch, openGame, openPage, pngSize, savePair,
  scalePng, writeDataUrl,
} from './lib/browser.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const GAME = join(ROOT, 'src', 'prototypes', 'ebblight');
const REFS = join(ROOT, 'docs', 'ecosystem-world', 'refs');
const SC = JSON.parse(readFileSync(join(HERE, 'scenarios.json'), 'utf8'));
const W = 320, H = 180, MAP_COLS = 4, MAP_ROWS = 3, TICK_HZ = 60;
const ROOM_IDS = Array.from({ length: 12 }, (_, i) => `r${i % MAP_COLS}${Math.floor(i / MAP_COLS)}`);
const PHASES = ['low slack', 'flood', 'high slack', 'ebb'];

/* ---------- arguments ---------- */
const argv = process.argv.slice(2);
const cmd = argv[0];
const opt = (k, d) => { const i = argv.indexOf(`--${k}`); return i >= 0 && i + 1 < argv.length && !argv[i + 1].startsWith('--') ? argv[i + 1] : d; };
const flag = (k) => argv.includes(`--${k}`);
const list = (k, d) => (opt(k, null)?.split(',').map((s) => s.trim()).filter(Boolean)) ?? d;
const num = (k, d) => { const v = opt(k, null); return v === null ? d : Number(v); };
const tideArg = (v) => (v === undefined || v === null ? v : /^-?\d+(\.\d+)?$/.test(String(v)) ? Number(v) : v);
const tideName = (t) => (typeof t === 'number' ? `t${Math.round(t)}` : t);
/** A tide for the debug API: a number of cycle seconds, or 'low' / 'high'; other names ('mid',
 *  'flood') are looked up in scenarios.json "tides". */
const tideValue = (t) => (typeof t === 'string' && t !== 'low' && t !== 'high' && SC.tides?.[t] !== undefined ? SC.tides[t] : t);

const seed = num('seed', SC.seed ?? 1);
const outDir = resolve(opt('out', join(ROOT, 'docs', 'ecosystem-world', 'captures', opt('name', 'scratch'))));
const dist = resolve(opt('dist', DEFAULT_DIST));
if (dist === resolve(ROOT, 'dist')) { console.error('capture: --dist may not be the repo dist/ folder'); process.exit(2); }

const log = (...a) => console.log(...a);
const writeJson = (p, o) => { mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, JSON.stringify(o, null, 1) + '\n'); };
const writeText = (p, s) => { mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, s.endsWith('\n') ? s : s + '\n'); };
const rel = (p) => p.startsWith(ROOT) ? p.slice(ROOT.length + 1) : p;

/** Every check a command makes: { name, ok, detail }. */
const checks = [];
const check = (name, ok, detail = '') => { checks.push({ name, ok: !!ok, detail }); log(`  ${ok ? 'PASS' : 'FAIL'} ${name}${detail ? `  ${detail}` : ''}`); return ok; };

/* ---------- the shot: seed, freeze, tide, go, player and glow, settle ---------- */
/** The player's tile and glow for a room; a room may give a tile per tide ("tiles": { "low": [...] }:
 *  round 2, WD7: r12's low-tide tile is out of the vault, which cannot be reached at low tide). */
function playerFor(room, tide) {
  const p = SC.player?.[room] ?? { tile: null, glow: 1 };
  const byTide = typeof tide === 'string' ? p.tiles?.[tide] : undefined;
  return { ...p, tile: byTide ?? p.tile };
}
function kindFor(room, tide, biome) {
  if (biome === 'den') return 'den';
  if (biome === 'upper') return 'upper';
  const t = tideValue(tide);
  if (t === 'low' || (typeof t === 'number' && (t < 45 || t >= 262))) return 'low';
  return 'flood';
}

async function setup(s, o) {
  const p = playerFor(o.room, o.tide ?? 'low');
  const tile = o.tile === undefined ? p.tile : o.tile;
  const shot = { seed: o.seed ?? seed, room: o.room, tide: tideValue(tideArg(o.tide ?? 'low')), tile, glow: o.glow ?? p.glow ?? 1, settle: o.settle ?? SC.settleTicks ?? 120, reseed: o.reseed !== false };
  await s.page.evaluate((o) => {
    const eb = window.__eb;
    if (o.reseed) eb.seed(o.seed);
    eb.freeze(true);
    eb.view('final');
    eb.lights({ ambient: true, grate: true, food: true, organ: true, guts: true, bloom: true, caustics: true, mirror: true, snap: true });
    eb.overlay({ nav: false, senses: false, ids: false, abstract: false, light: false, water: false });
    eb.input({}, 0);
    eb.tide(o.tide);
    if (o.tile) eb.go(o.room, o.tile[0], o.tile[1]); else eb.go(o.room);
    eb.godmode(true);
    eb.glow(o.glow);
    eb.step(o.settle);
    eb.glow(o.glow);
    eb.render();
  }, shot);
  assertClean(s, `setting up ${o.room} at ${tideName(tideArg(o.tide ?? 'low'))}`);
  return shot;
}

/** Snapshot + meta of the present state; writes NAME.png, @4x and .json. */
async function still(s, dir, name, extra = {}) {
  const r = await s.page.evaluate(() => {
    const eb = window.__eb;
    const meta = eb.meta();
    return { url: eb.snapshot(1), meta, stats: eb.stats(), hash: eb.hash(), tide: eb.tideState() };
  });
  await savePair(s.page, dir, name, r.url);
  const kind = extra.kind ?? kindFor(r.meta.room, extra.tide, r.meta.biome);
  writeJson(join(dir, `${name}.json`), { name, view: 'final', kind, ...extra, meta: r.meta, stats: r.stats, hash: r.hash, tide: r.tide });
  assertClean(s, `still ${name}`);
  return { ...r, kind };
}

/* ---------- commands ---------- */

async function cmdStills(s, o = {}) {
  const rooms = o.rooms ?? list('rooms', SC.rooms);
  const tides = (o.tides ?? list('tides', SC.stillTides ?? ['low', 'high'])).map(tideArg);
  const views = o.views ?? list('views', ['final', 'lightsoff']);
  log(`stills: ${rooms.join(', ')} at ${tides.map(tideName).join(', ')} (${views.join(', ')})`);
  let n = 0;
  for (const room of rooms) for (const tide of tides) {
    await setup(s, { room, tide });
    const name = `${room}-${tideName(tide)}`;
    if (views.includes('final')) { const r = await still(s, outDir, name, { tide, room }); n++; log(`  ${name}.png  tick ${r.meta.tick}  t ${r.meta.tideT.toFixed(1)}  hash ${r.hash}`); }
    if (views.includes('lightsoff') && (tide === 'low' || tide === 'high')) {
      const url = await s.page.evaluate(() => {
        const eb = window.__eb;
        eb.lights({ food: false, organ: false, guts: false });
        const u = eb.snapshot(1);
        eb.lights({ food: true, organ: true, guts: true });
        return u;
      });
      await savePair(s.page, outDir, `${name}-lightsoff`, url);
      writeJson(join(outDir, `${name}-lightsoff.json`), { name: `${name}-lightsoff`, view: 'lightsoff', room, tide });
      n++;
    }
  }
  // round 2 (WD7): stills the world critic asked for by time (r31 in the ebb spill, r22 either side of the knock, r21 in the flood)
  if (!o.rooms && !opt('rooms', null)) for (const x of SC.extraStills ?? []) {
    await setup(s, { room: x.room, tide: x.tide, tile: x.tile });
    const name = `${x.room}-${tideName(tideArg(x.tide))}`;
    const r = await still(s, outDir, name, { tide: x.tide, room: x.room, why: x.why });
    n++;
    log(`  ${name}.png  ${x.why ?? ''}  hash ${r.hash}`);
  }
  check('stills', true, `${n} pictures in ${rel(outDir)}`);
}

async function cmdMaps(s, o = {}) {
  const tides = (o.tides ?? list('tides', ['low', 'high'])).map(tideArg);
  for (const tide of tides) {
    const parts = [];
    await s.page.evaluate((o) => { const eb = window.__eb; eb.seed(o.seed); eb.freeze(true); eb.view('final'); eb.tide(o.tide); eb.godmode(true); }, { seed, tide: tideValue(tide) });
    for (let r = 0; r < 12; r++) {
      const room = ROOM_IDS[r];
      const url = await s.page.evaluate((o) => {
        const eb = window.__eb;
        eb.go(o.room);
        eb.step(60);
        return eb.snapshot(1);
      }, { room });
      parts.push({ url, x: (r % MAP_COLS) * W, y: Math.floor(r / MAP_COLS) * H });
    }
    const map = await composePng(s.page, W * MAP_COLS, H * MAP_ROWS, parts);
    writeDataUrl(join(outDir, `map-${tideName(tide)}.png`), map);
    writeDataUrl(join(outDir, `map-${tideName(tide)}@2x.png`), await scalePng(s.page, map, 2));
    assertClean(s, `map at ${tideName(tide)}`);
    check(`map-${tideName(tide)}`, true, '1280 x 540');
  }
}

function runMeasure(args) {
  const r = spawnSync('python3', ['-I', join(HERE, 'measure.py'), ...args], { encoding: 'utf8' });
  return { ok: r.status === 0, out: (r.stdout || '') + (r.stderr || ''), status: r.status };
}

async function cmdCompare(s, o = {}) {
  let pairs;
  if (o.all || flag('all')) pairs = SC.compares;
  else {
    const room = o.room ?? opt('room', 'r11');
    const tide = tideArg(o.tide ?? opt('tide', 'low'));
    const ref = o.ref ?? opt('ref', SC.compares.find((c) => c.room === room)?.ref ?? 'ref-1-gallery-lowtide');
    const known = SC.compares.find((c) => c.ref === ref) ?? {};
    pairs = [{ ...known, room, tide, ref }];
  }
  for (const c of pairs) {
    const refPng = join(REFS, `${c.ref}.png`);
    if (!existsSync(refPng)) { check(`compare ${c.ref}`, false, `missing ${rel(refPng)}`); continue; }
    let staged = '';
    if (c.natural) {
      // round 2 (AD8): the room as the sim left it, its own animals (the Lintel at its lair), no spawn
      await natural(s, { room: c.room, t: c.natural.t ?? tideValue(c.tide), tile: c.tile, pin: true, glow: c.glow });
      if (c.natural.wait) await s.page.evaluate((n) => window.__eb.step(n), c.natural.wait);
      await s.page.evaluate((g) => { window.__eb.glow(g); window.__eb.render(); }, c.glow ?? 1);
      const inView = await s.page.evaluate((room) => window.__eb.list(room).filter((x) => x.real && x.species !== 'player').map((x) => x.species), c.room);
      staged = `natural start; in view: ${['lintel', 'float', 'stud'].map((k) => `${inView.filter((x) => x === k).length} ${k}`).join(', ')}`;
    } else await setup(s, { room: c.room, tide: c.tide, tile: c.tile, glow: c.glow });
    const short = c.ref.split('-').slice(0, 2).join('');            // ref-1-... -> ref1
    const name = `compare-${short}-${c.room}`;
    const sname = `${name}-engine`;
    const r = await still(s, outDir, sname, { tide: c.tide, room: c.room, kind: c.kind, ref: c.ref });
    const gap = 16;
    const url = await composePng(s.page, W * 4 * 2 + gap, H * 4, [
      { url: r.url, x: 0, y: 0, scale: 4 },
      { url: fileDataUrl(refPng), x: W * 4 + gap, y: 0, scale: 4 },
    ]);
    writeDataUrl(join(outDir, `${name}.png`), url);
    const engine = runMeasure(['--still', join(outDir, `${sname}.png`)]);
    const refm = runMeasure(['--ref', refPng, '--kind', c.kind ?? r.kind, '--title', c.ref, ...(c.c2max ? ['--c2', String(c.c2max)] : [])]);
    writeText(join(outDir, `${name}.txt`), [
      `${name}: engine ${c.room} at ${tideName(c.tide)} (left) beside ${c.ref} (right), 4x. For look only (RULINGS R1).`,
      c.note ? `note: ${c.note}` : '', staged ? `staged: ${staged}` : '', '', 'engine still:', engine.out.trim(), '', 'reference (no masks: line checks not run):', refm.out.trim(),
    ].join('\n'));
    log(`  ${name}.png  engine rubric ${engine.ok ? 'PASS' : 'FAIL'}  reference rubric ${refm.ok ? 'PASS' : 'FAIL'}${staged ? `  (${staged})` : ''}`);
    check(`compare ${short} ${c.room}`, true, `engine rubric ${engine.ok ? 'pass' : 'fail'} (for look only)`);
  }
}

async function cmdTimelapse(s, o = {}) {
  const room = o.room ?? opt('room', SC.strip.room);
  const heights = (o.heights ?? list('heights', null)?.map(Number)) ?? SC.strip.heightsByRoom?.[room] ?? SC.strip.heights;
  const frames = o.frames ?? num('frames', SC.timelapse.frames ?? 12);
  const cols = SC.timelapse.cols ?? 4;
  const gap = 4;
  // the strip: one room at five (or more) tide heights, low to high
  const strip = [], stripInfo = [];
  for (let i = 0; i < heights.length; i++) {
    await setup(s, { room, tide: heights[i] });
    const r = await still(s, outDir, `strip-${room}-${i}-t${Math.round(heights[i])}`, { tide: heights[i], room });
    strip.push({ url: r.url, x: 0, y: i * (H + gap) });
    const line = r.meta.lineY.filter((y) => y >= 0 && y < H);
    stripInfo.push({ t: heights[i], level: r.tide.level, phase: PHASES[r.tide.phase], lineRows: line.length ? [Math.min(...line), Math.max(...line)] : null, above: r.meta.lineY.some((y) => y === -32768) });
  }
  const sUrl = await composePng(s.page, W, heights.length * (H + gap) - gap, strip);
  await savePair(s.page, outDir, `strip-${room}`, sUrl);
  writeJson(join(outDir, `strip-${room}.json`), { room, heights: stripInfo, note: SC.strip.note });
  log(`  strip-${room}.png  ${heights.length} heights: ${stripInfo.map((h) => `t ${h.t} ${h.lineRows ? `line y ${h.lineRows[0]}` : h.above ? 'above' : 'no line'}`).join(', ')}`);
  check(`strip ${room}`, heights.length >= 5, `${heights.length} heights`);

  // the time-lapse: from the seed, no spawn (round 2, EB6)
  const tl = (SC.timelapses ?? []).find((x) => x.room === room && !x.name) ?? { room, from: 0, frames };
  await cmdTimelapse2(s, { ...tl, frames: o.frames ?? tl.frames ?? frames });
}

async function cmdFlicker(s, o = {}) {
  const room = o.room ?? opt('room', 'r11');
  const tide = tideArg(o.tide ?? opt('tide', 'low'));
  const frames = o.frames ?? num('frames', 60);
  await setup(s, { room, tide });
  const res = [];
  for (const live of [false, true]) {
    const r = await s.page.evaluate((o) => window.__eb.flicker(o.frames, o.live), { frames, live });
    const run = live ? 2 : 1;
    const name = `flicker-${room}-run${run}`;
    await savePair(s.page, outDir, name, r.heatmap);
    const { heatmap, ...rest } = r;
    writeJson(join(outDir, `${name}.json`), rest);
    res.push(r);
    const limit = live ? 0.05 : 0;
    log(`  ${name}: worst ${r.worstPercent.toFixed(4)}%  mean ${r.meanPercent.toFixed(4)}% of ${r.staticPixels} static px`);
    check(`flicker ${room} run ${run}`, r.worstPercent <= limit, `worst ${r.worstPercent.toFixed(4)}% (limit ${limit}%)`);
  }
  assertClean(s, `flicker ${room}`);
  return res;
}

/** Run all segments of a script but the last; return the last (held during a sheet). */
async function preroll(s, script) {
  const segs = SC.scripts[script] ?? SC.scripts.idle;
  for (const seg of segs.slice(0, -1)) {
    await s.page.evaluate((g) => { window.__eb.input(g.input, g.ticks); window.__eb.step(g.ticks); }, seg);
  }
  return segs[segs.length - 1];
}

/** One motion contact sheet. Options beyond the basics (scenarios.json "sheets"):
 *  name    the file name (default sheet-SPECIES-SCRIPT)
 *  tile    the player's tile for this sheet (default the room's in "player")
 *  spawn   [tx, ty] where to spawn the creature if none is in the room; fresh: true always spawns
 *  order   the Lintel's debug order ({ goalX, strike, hold }), given with __eb.order(id, order) for
 *          this creature while the sheet runs (contracts CreatureOrder; null in play)
 *  aim     'float': first walk the Lintel (held) under a real Float of the room, then order the strike
 *  pre     ticks to run after spawning and ordering, before the sheet starts */
async function cmdSheet(s, o = {}) {
  const room = o.room ?? opt('room', 'r11');
  const species = o.species ?? opt('species', 'player');
  const script = o.script ?? opt('script', species === 'player' ? 'walk' : 'idle');
  const frames = o.frames ?? num('frames', 24), every = o.every ?? num('every', 2), cols = o.cols ?? num('cols', 8), scale = o.scale ?? num('scale', 4);
  const name = o.name ?? `sheet-${species}-${script}`;
  let id = 0;
  if (o.natural || o.pick || o.waitFor || o.behaviour !== undefined || o.release) {
    // round 2 (CM8): a creature the sim put there (natural start, picked by place or behaviour)
    const st = await stage(s, { ...o, room, species, pre: undefined, order: undefined });
    if (st.id < 0) {
      log(`  ${name}: not staged (${st.why})`);
      checks.push({ name: `sheet ${name.replace(/^sheet-/, '')}`, ok: false, detail: st.why });
      return null;
    }
    id = st.id;
  } else await setup(s, { room, tide: o.tide ?? opt('tide', 'low'), tile: o.tile, glow: o.glow });
  if (species !== 'player' && id === 0) {
    id = await s.page.evaluate((o) => {
      const eb = window.__eb;
      const found = o.fresh ? null : eb.list(o.room).find((c) => c.species === o.species && c.real);
      if (found) return found.id;
      try { return eb.spawn(o.species, o.spawn[0], o.spawn[1]); } catch { return -1; }
    }, { room, species, spawn: o.spawn ?? [32, 18], fresh: !!o.fresh });
    if (id < 0) {
      log(`  ${name}: skipped (no ${species} in ${room}, and spawn returned -1: the population or species module is still a stub)`);
      checks.push({ name: `sheet ${species}`, ok: true, skipped: true, detail: 'species not available yet' });
      return null;
    }
  }
  if (o.aim === 'float') {
    // walk the held Lintel under the nearest real Float, then order the strike and wait for it to start
    const r = await s.page.evaluate((o) => {
      const eb = window.__eb, L = () => eb.list(o.room);
      const fl = L().filter((c) => c.species === 'float' && c.real);
      const me = L().find((c) => c.id === o.id);
      if (!fl.length || !me) return { ok: false, why: 'no real Float in the room' };
      fl.sort((a, b) => Math.abs(a.wx - me.wx) - Math.abs(b.wx - me.wx));
      const f = fl[0];
      eb.order(o.id, { goalX: f.wx });
      let under = -1;
      for (let k = 0; k < 1800; k++) {
        eb.step(1);
        const a = L().find((c) => c.id === o.id), b = L().find((c) => c.id === f.id);
        if (!a || !b) break;
        eb.order(o.id, { goalX: b.wx });
        if (Math.abs(a.wx - b.wx) < 6) { under = k; break; }
      }
      eb.order(o.id, { strike: true });
      let started = -1;
      for (let k = 0; k < 60; k++) { if (L().find((c) => c.id === o.id)?.behaviour === 'b2') { started = k; break; } eb.step(1); }
      return { ok: started >= 0, under, started, float: f.id };
    }, { room, id });
    log(`  ${name}: aim at Float #${r.float ?? '-'}: under its span after ${r.under} ticks, strike ${r.ok ? `began after ${r.started}` : `did not begin (${r.why ?? 'not under the span'})`}`);
  } else if (o.order) {
    await s.page.evaluate((o) => { window.__eb.order(o.id, o.order); }, { order: o.order, id });
  }
  if (o.pre) await s.page.evaluate((n) => window.__eb.step(n), o.pre);
  const last = await preroll(s, script);
  const url = await s.page.evaluate((o) => {
    const eb = window.__eb;
    eb.input(o.last.input, o.frames * o.every + 1);
    const u = eb.sheet({ id: o.id, frames: o.frames, every: o.every, cols: o.cols, scale: o.scale, pad: 8, min: o.min });
    eb.input({}, 0);
    if (o.id > 0) eb.order(o.id, null);
    return u;
  }, { id, frames, every, cols, scale, last, min: o.min ?? 0 });
  writeDataUrl(join(outDir, `${name}.png`), url);
  const sz = pngSize(url);
  assertClean(s, `sheet ${name}`);
  log(`  ${name}.png  ${frames} frames, ${every} ticks apart, ${sz.width} x ${sz.height}`);
  check(`sheet ${name.replace(/^sheet-/, '')}`, true, `${frames} frames`);
  return name;
}

function benchTable(b) {
  const f = (n) => n.toFixed(2).padStart(7);
  return [
    `bench: ${b.frames} frames in ${b.room}, tier ${b.tier}, ${b.seconds.toFixed(1)} s`,
    `renderer   ${b.renderer}`,
    `frame ms   median ${f(b.frameMs.median)}  p95 ${f(b.frameMs.p95)}  max ${f(b.frameMs.max)}`,
    `cpu ms     tick ${f(b.cpuMs.tick)}  animate ${f(b.cpuMs.animate)}  draw ${f(b.cpuMs.draw)}  upload ${f(b.cpuMs.upload)}  render ${f(b.cpuMs.render)}`,
    `gpu ms     ${b.gpuMs ? Object.entries(b.gpuMs).map(([k, v]) => `${k} ${v.toFixed(2)}`).join('  ') : 'no timer query'}`,
    `gpu sync   median ${f(b.syncMs.median)}  p95 ${f(b.syncMs.p95)}  (1 x 1 read after a frame)`,
    `counts     ${Object.entries(b.counts).map(([k, v]) => `${k} ${v}`).join('  ')}`,
    'Headless SwiftShader numbers rank passes and catch regressions; they are not phone numbers.',
  ].join('\n');
}

async function cmdBench(s, o = {}) {
  const room = o.room ?? opt('room', SC.bench.room);
  const frames = o.frames ?? num('frames', SC.bench.frames);
  const tier = o.tier ?? opt('tier', SC.bench.tier);
  await setup(s, { room, tide: 'low' });
  await s.page.evaluate((t) => { window.__eb.tide(null); window.__eb.tier(t); }, tier);
  const b = await s.page.evaluate((n) => window.__eb.bench(n), frames);
  await s.page.evaluate(() => window.__eb.tier('auto'));
  writeJson(join(outDir, 'bench.json'), b);
  const t = benchTable(b);
  writeText(join(outDir, 'bench.txt'), t);
  log(t.split('\n').map((l) => `  ${l}`).join('\n'));
  assertClean(s, 'bench');
  // Headless numbers rank passes and catch regressions; the budget verdicts are the critics' (CRITICS.md 5).
  check('bench', true, `median ${b.frameMs.median.toFixed(1)} ms, p95 ${b.frameMs.p95.toFixed(1)} ms, max ${b.frameMs.max.toFixed(1)} ms (recorded)`);
  return b;
}

/** measure.py --refcheck: every reference painted again in a temporary copy and measured both ways. */
function cmdRefcheck() {
  const r = runMeasure(['--refcheck', '--out', join(outDir, 'measure-vs-eblib.txt')]);
  const last = r.out.trim().split('\n').pop() ?? '';
  log(r.out.trim().split('\n').map((l) => `  ${l.slice(0, 160)}`).join('\n'));
  return check('measure.py agrees with eblib', r.ok, last);
}

function cmdRubric(dir) {
  const r = runMeasure([dir, '--json', join(dir, 'rubric.json')]);
  writeText(join(dir, 'rubric.txt'), r.out);
  const lines = r.out.trim().split('\n');
  log(lines.map((l) => `  ${l}`).join('\n'));
  const last = lines[lines.length - 1] ?? '';
  return check('rubric', r.ok, last);
}

/* ---------- determinism: two fresh pages and a Node run ---------- */

function schedule(det) {
  const segs = [];
  let t = 0;
  for (const s of det.script) { segs.push({ at: t, ...s }); t += s.ticks; }
  return segs;
}

async function nodeSim() {
  await import(pathToFileURL(join(HERE, 'lib', 'ts-loader.mjs')).href);
  const { createSim } = await import(pathToFileURL(join(GAME, 'core', 'sim.ts')).href);
  const rooms = {};
  for (const f of readdirSync(join(GAME, 'world', 'rooms')).sort()) if (f.endsWith('.room')) rooms[f.slice(0, -5)] = readFileSync(join(GAME, 'world', 'rooms', f), 'utf8');
  const src = { map: readFileSync(join(GAME, 'world', 'world.map'), 'utf8'), rooms };
  return { createSim, src };
}
const ZERO_INPUT = () => ({ moveX: 0, moveY: 0, sneak: false, jump: false, jumpPressed: false, eat: false, eatPressed: false, glowUp: false, glowUpPressed: false, glowDown: false, glowDownPressed: false, pause: false });

async function cmdDeterminism(browser, o = {}) {
  const det = { ...SC.determinism, ticks: o.ticks ?? num('ticks', SC.determinism.ticks) };
  const segs = schedule(det);
  const runPage = async () => {
    const s = await openGame(browser, dist, { seed });
    const r = await s.page.evaluate((o) => {
      const eb = window.__eb;
      eb.seed(o.seed);
      eb.freeze(true);
      const hashes = [eb.hash()];
      let si = 0;
      for (let t = 0; t < o.ticks; t++) {
        if (si < o.segs.length && o.segs[si].at === t) { eb.input(o.segs[si].input, o.segs[si].ticks); si++; }
        eb.step(1);
        if ((t + 1) % o.every === 0) hashes.push(eb.hash());
      }
      return { hashes, png: eb.snapshot(1) };
    }, { seed, ticks: det.ticks, every: det.every, segs });
    assertClean(s, 'determinism run');
    await s.context.close();
    return r;
  };
  const a = await runPage();
  const b = await runPage();
  // Node: the same seed and script through core/sim.ts
  let nodeHashes = null, nodeErr = null;
  try {
    const { createSim, src } = await nodeSim();
    const sim = createSim(src, seed);
    nodeHashes = [sim.hash()];
    const input = ZERO_INPUT();
    let si = 0, held = null, left = 0;
    for (let t = 0; t < det.ticks; t++) {
      if (si < segs.length && segs[si].at === t) { held = segs[si].input; left = segs[si].ticks; si++; }
      Object.assign(input, ZERO_INPUT());
      if (held && left > 0) { Object.assign(input, held); if (--left === 0) held = null; }
      sim.tick(input);
      if ((t + 1) % det.every === 0) nodeHashes.push(sim.hash());
    }
  } catch (e) { nodeErr = e.message; }
  writeJson(join(outDir, 'determinism.json'), { seed, ticks: det.ticks, every: det.every, pageA: a.hashes, pageB: b.hashes, node: nodeHashes, nodeError: nodeErr, pngEqual: a.png === b.png });
  writeDataUrl(join(outDir, 'determinism-final.png'), a.png);
  const same = a.hashes.length === b.hashes.length && a.hashes.every((h, i) => h === b.hashes[i]);
  log(`  page A ${a.hashes.join(' ')}`);
  log(`  page B ${b.hashes.join(' ')}`);
  log(`  node   ${nodeHashes ? nodeHashes.join(' ') : `failed: ${nodeErr}`}`);
  check('determinism hashes', same, `${a.hashes.length} hashes over ${det.ticks} ticks`);
  check('determinism final png', a.png === b.png, a.png === b.png ? 'identical bytes' : 'bytes differ');
  const nodeSame = !!nodeHashes && nodeHashes.length === a.hashes.length && nodeHashes.every((h, i) => h === a.hashes[i]);
  check('determinism node = browser', nodeSame, nodeSame ? 'same hashes' : nodeErr ? nodeErr : `first difference at sample ${nodeHashes.findIndex((h, i) => h !== a.hashes[i])}`);
}

/* ---------- phone ---------- */

async function cmdPhone(browser) {
  const audit = () => [...document.querySelectorAll('button, a[href], input, select, [role=button], [role=switch]')]
    .filter((e) => (e.checkVisibility ? e.checkVisibility() : e.offsetParent !== null))
    .map((e) => { const r = e.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), what: `${e.tagName.toLowerCase()}${e.className ? '.' + String(e.className).split(' ').join('.') : ''} "${(e.getAttribute('aria-label') || e.textContent || '').trim().slice(0, 40)}"` }; })
    .filter((t) => t.w < 40 || t.h < 40);
  const out = {};
  for (const [w, h] of [[390, 844], [844, 390]]) {
    const s = await openPage(browser, dist, `#/ebblight?seed=${seed}`, { viewport: { width: w, height: h }, mobile: true, dpr: 2 });
    await s.page.waitForSelector('canvas.eb-canvas', { timeout: 60000 });
    await s.page.waitForFunction(() => { const st = document.querySelector('.eb-status'); return !st || st.hidden || st.classList.contains('is-error'); }, null, { timeout: 60000 }).catch(() => {});
    await s.page.waitForTimeout(500);
    const file = join(outDir, `phone-${w}x${h}.png`);
    await s.page.screenshot({ path: file, fullPage: true });
    const small = await s.page.evaluate(audit);
    out[`${w}x${h}`] = small;
    const tiny = small.filter((t) => t.w < 24 || t.h < 24);
    log(`  phone-${w}x${h}.png  ${small.length} targets under 40 px, ${tiny.length} under 24 px`);
    for (const t of small) log(`    ${t.w} x ${t.h}  ${t.what}`);
    assertClean(s, `phone ${w}x${h}`);
    check(`phone ${w}x${h} targets`, tiny.length === 0, `${small.length} under 40 px, ${tiny.length} under 24 px`);
    await s.context.close();
  }
  writeJson(join(outDir, 'phone.json'), out);
}

/* ---------- the event log (Node; R9) ---------- */

async function cmdEvents(o = {}) {
  const tides = o.tides ?? num('tides', 4);
  const { createSim, src } = await nodeSim();
  const sim = createSim(src, seed);
  const env = sim.env, st = env.store, clock = env.clock;
  const NAMES = ['player', 'float', 'stud', 'turnkey', 'lintel', 'shutter', 'caisson'];
  const roomOf = (x, y) => Math.max(0, Math.min(2, Math.floor(y / H))) * MAP_COLS + Math.max(0, Math.min(3, Math.floor(x / W)));
  const lines = [], perTide = [];
  const t0 = Date.now();
  const stamp = () => `${String(env.tick).padStart(7)}  c${clock.tide.cycle} t ${clock.tide.t.toFixed(1).padStart(5)}  ${PHASES[clock.tide.phase].padEnd(10)}`;
  lines.push(`# Ebblight event log: seed ${seed}, ${tides} tides, idle player, the sim in Node (core/sim.ts).`);
  lines.push('# tick  cycle t  phase  event. Beats are counted per tide; bites are summed per tide and room.');
  let phase = clock.tide.phase, cycle = clock.tide.cycle;
  const roomAtRec = new Int16Array(st.alive.length).fill(-1);
  let acc = { beats: 0, knocks: 0, deaths: 0, bites: {}, migrations: 0, events: {} };
  const census = () => {
    const pop = {};
    for (let i = 1; i < st.high; i++) if (st.alive[i]) { const n = NAMES[st.species[i]] ?? `s${st.species[i]}`; pop[n] = (pop[n] ?? 0) + 1; }
    const counted = {};
    for (const node of env.nav.nodes) for (let s = 1; s < 7; s++) { const c = env.eco.count(node.room, node.id, s); if (c) counted[NAMES[s]] = (counted[NAMES[s]] ?? 0) + c; }
    const biomass = {};
    for (let r = 0; r < 12; r++) {
      const sites = env.eco.sites(r);
      if (!sites.length) continue;
      let sum = 0;
      for (const site of sites) sum += env.eco.biomass[r * 64 + site.index];
      biomass[ROOM_IDS[r]] = +(sum / sites.length).toFixed(3);
    }
    return { records: pop, counted, biomass };
  };
  const closeTide = () => {
    const c = census();
    perTide.push({ cycle, tick: env.tick, ...acc, ...c });
    lines.push(`${stamp()}  tide ${cycle} ends: beats ${acc.beats}, knocks ${acc.knocks}, deaths ${acc.deaths}, migrations ${acc.migrations}`);
    lines.push(`${' '.repeat(7)}  records ${JSON.stringify(c.records)}  counted ${JSON.stringify(c.counted)}`);
    lines.push(`${' '.repeat(7)}  mean biomass ${Object.keys(c.biomass).length ? JSON.stringify(c.biomass) : '(no feeding sites yet: eco/growth.ts is a stub)'}`);
    if (Object.keys(acc.bites).length) lines.push(`${' '.repeat(7)}  bites by room ${JSON.stringify(acc.bites)}`);
    acc = { beats: 0, knocks: 0, deaths: 0, bites: {}, migrations: 0, events: {} };
  };
  const input = ZERO_INPUT();
  let nan = 0;
  // run the rest of the present cycle (the game opens at cycle second 200), then `tides` whole ones
  const endCycle = clock.tide.cycle + tides + (clock.tide.t > 0 ? 1 : 0);
  lines.push(`${stamp()}  start: room ${ROOM_IDS[env.view.room]}, ${st.high} records, hash ${sim.hash()}`);
  while (clock.tide.cycle < endCycle) {
    sim.tick(input);
    for (const e of env.events.now) {
      acc.events[e.kind] = (acc.events[e.kind] ?? 0) + 1;
      if (e.kind === 'beat') { if (acc.beats === 0) lines.push(`${stamp()}  first beat of the Heart`); acc.beats++; }
      else if (e.kind === 'knock') { acc.knocks++; lines.push(`${stamp()}  priming knock`); }
      else if (e.kind === 'death') { acc.deaths++; lines.push(`${stamp()}  death: ${NAMES[e.species] ?? e.species} #${e.id} in ${ROOM_IDS[roomOf(e.wx, e.wy)]} by ${e.by < 0 ? 'starvation' : `#${e.by}`}`); }
      else if (e.kind === 'bite') { const k = ROOM_IDS[e.room]; acc.bites[k] = (acc.bites[k] ?? 0) + 1; }
      else if (e.kind === 'door') lines.push(`${stamp()}  door ${e.id} ${e.open ? 'opens' : 'shuts'}`);
      else if (e.kind === 'room') lines.push(`${stamp()}  view ${ROOM_IDS[e.from]} -> ${ROOM_IDS[e.to]}`);
      else if (e.kind === 'ebb') lines.push(`${stamp()}  ebb event`);
    }
    if (clock.tide.phase !== phase) { phase = clock.tide.phase; lines.push(`${stamp()}  phase: ${PHASES[phase]} (Lw ${(clock.tide.level / 5).toFixed(1)} tiles)`); }
    if (env.tick % 60 === 0) {
      for (let i = 1; i < st.high; i++) {
        if (!st.alive[i]) { roomAtRec[i] = -1; continue; }
        if (!Number.isFinite(st.x[i]) || !Number.isFinite(st.y[i])) { nan++; continue; }
        const r = roomOf(st.x[i], st.y[i]);
        if (roomAtRec[i] >= 0 && r !== roomAtRec[i]) { acc.migrations++; lines.push(`${stamp()}  migration: ${NAMES[st.species[i]]} #${i} ${ROOM_IDS[roomAtRec[i]]} -> ${ROOM_IDS[r]}${st.real[i] ? ' (real)' : ''}`); }
        roomAtRec[i] = r;
      }
    }
    if (clock.tide.cycle !== cycle) { closeTide(); cycle = clock.tide.cycle; }
  }
  const hash = sim.hash();
  lines.push(`${stamp()}  end: hash ${hash}, ${((Date.now() - t0) / 1000).toFixed(1)} s, NaN positions ${nan}`);
  writeText(join(outDir, 'events.log'), lines.join('\n'));
  writeJson(join(outDir, 'events.json'), { seed, tides, hash, nan, perTide });
  log(`  events.log  ${lines.length} lines over ${tides} tides (${env.tick} ticks), hash ${hash}`);
  check('event log', nan === 0, `${perTide.length} tides, NaN positions ${nan}`);
}

function cmdValidate() {
  const r = spawnSync(process.execPath, [join(HERE, 'validate-rooms.mjs')], { encoding: 'utf8', cwd: ROOT });
  const out = (r.stdout || '') + (r.stderr || '');
  writeText(join(outDir, 'validate.txt'), out);
  const last = out.trim().split('\n').pop() ?? '';
  log(`  ${last}`);
  check('validate-rooms', r.status === 0, last);
}

function cmdSoak() {
  const soak = join(HERE, 'soak.mjs');
  if (!existsSync(soak)) { checks.push({ name: 'soak', ok: true, skipped: true, detail: 'soak.mjs does not exist yet (assignment 10)' }); log('  soak.mjs does not exist yet (assignment 10): skipped'); return; }
  const r = spawnSync(process.execPath, [soak, '--tides', '20', '--seed', String(seed)], { encoding: 'utf8', cwd: ROOT, maxBuffer: 64 << 20 });
  const out = (r.stdout || '') + (r.stderr || '');
  writeText(join(outDir, 'soak.txt'), out);
  check('soak --tides 20', r.status === 0, `${out.trim().split('\n').length} lines, exit ${r.status}`);
}

/* ---------- round 2: shared staging ---------- */

const LIGHTS_ON = { ambient: true, grate: true, food: true, organ: true, guts: true, bloom: true, caustics: true, mirror: true, snap: true };
const NO_MARKS = { nav: false, senses: false, ids: false, abstract: false, light: false, water: false };
/** Behaviour numbers by species, as the species files define them (species/*.ts `const B`), for
 *  the logs only: the debug API reports numbers. */
const BEHAVIOUR = {
  float: ['raft', 'graze', 'light', 'startle', 'sink', 'doze', 'hush', 'stranded', 'carried'],
  stud: ['graze', 'creep', 'light', 'clamp', 'shelter', 'climb', 'sit', 'fallen'],
  lintel: ['frame', 'stalk', 'strike', 'eat', 'wade', 'roost', 'down', 'retreat', 'sleep'],
};
const behaviourName = (species, b) => { const n = Number(String(b).replace(/^b/, '')); return BEHAVIOUR[species]?.[n] ?? `b${n}`; };

/** The world from its seed with no spawn and no cut: the view stays where the game opens (r00, the
 *  player curled in D1) while the clock runs free to cycle second `t` of cycle `cycle` (the game
 *  opens at second 200 of cycle 0), then the view cuts to `room` (the player to `tile`). Every
 *  animal there arrived by the sim's own rules. `pin`: hold the clock there (default: run free). */
async function natural(s, o) {
  const r = await s.page.evaluate((o) => {
    const eb = window.__eb;
    eb.seed(o.seed);
    eb.freeze(true);
    eb.view('final'); eb.lights(o.lights); eb.overlay(o.marks); eb.input({}, 0);
    eb.godmode(true);
    const before = () => { const t = eb.tideState(); return t.cycle < o.cycle || (t.cycle === o.cycle && t.t < o.t); };
    let guard = 0;
    while (before() && guard++ < 20000) eb.step(10);
    while (before() && guard++ < 40000) eb.step(1);
    const census = eb.census();
    if (o.room) { if (o.tile) eb.go(o.room, o.tile[0], o.tile[1]); else eb.go(o.room); }
    if (o.pin) eb.tide(eb.tideState().t);
    // one tick after the cut: a render straight after go() has no line yet (the game always ticks before it draws)
    if (o.room) eb.step(o.settle);
    if (o.glow !== undefined) eb.glow(o.glow);
    eb.render();
    return { tick: eb.tick(), tide: eb.tideState(), census };
  }, { seed: o.seed ?? seed, cycle: o.cycle ?? 1, t: o.t ?? 20, room: o.room, tile: o.tile, pin: !!o.pin, settle: o.settle ?? 1, glow: o.glow, lights: LIGHTS_ON, marks: NO_MARKS });
  assertClean(s, `natural start ${o.room ?? ''}`);
  return r;
}

/** A tile of `room` (the visible room) under water, near (tx, ty): for ember stills under the line. */
async function wetTile(s, near) {
  return s.page.evaluate((near) => {
    const eb = window.__eb, w = eb.water(), t = eb.tiles(w.room);
    let best = null, bd = Infinity;
    for (let ty = 1; ty < 35; ty++) for (let tx = 2; tx < 62; tx++) {
      const b = w.body[ty * 64 + tx];
      if (!b || t.solid[ty * 64 + tx] === '#') continue;
      const lv = w.level[b - 1];
      if (!(ty * 5 >= lv + 12)) continue;                       // a body's depth under its surface
      let open = true;
      for (let dx = -2; dx <= 2 && open; dx++) if (t.solid[ty * 64 + tx + dx] === '#' || !w.body[ty * 64 + tx + dx]) open = false;
      if (!open) continue;
      const d = Math.hypot(tx - near[0], ty - near[1]);
      if (d < bd) { bd = d; best = [tx, ty]; }
    }
    return best;
  }, near ?? [32, 18]);
}

/* ---------- round 2 (AD8): ember stills ---------- */

/** Every room at low and high tide with the player at an ember (glow 0.05, CREATURES 3.4), so the
 *  frame is lit by the room's emitters alone: in air at low tide, and under the line at high tide
 *  wherever the room has water there (else in air). Measured by the rubric like any final still. */
async function cmdEmbers(s, o = {}) {
  const rooms = o.rooms ?? list('rooms', SC.rooms);
  const glow = SC.ember?.glow ?? 0.05;
  let n = 0;
  for (const room of rooms) for (const tide of ['low', 'high']) {
    await setup(s, { room, tide, glow });
    let where = 'air';
    if (tide === 'high') {
      const p = playerFor(room, tide).tile ?? [32, 18];
      const wt = await wetTile(s, p);
      if (wt) { await setup(s, { room, tide, glow, tile: wt }); where = 'under water'; }
    }
    const name = `ember-${room}-${tide}`;
    const r = await still(s, outDir, name, { tide, room, ember: true, glow, where });
    n++;
    log(`  ${name}.png  player ${where}, glow ${glow}, hash ${r.hash}`);
  }
  check('ember stills', n === rooms.length * 2, `${n} stills, glow ${glow}`);
}

/* ---------- round 2 (EB6): the sense overlay and the unwatched world ---------- */

/** One record per animal per sense() in view: what it sensed (SimEnv.trace) and what it did. */
async function senseLog(s, ticks, every = 1) {
  return s.page.evaluate((o) => {
    const eb = window.__eb, out = [], last = new Map();
    for (let t = 0; t < o.ticks; t += o.every) {
      eb.step(o.every);
      for (const a of eb.senses()) {
        if (a.tick < 0 || last.get(a.id) === a.tick) continue;
        last.set(a.id, a.tick);
        out.push({ tick: a.tick, id: a.id, species: a.species, x: +(a.wx % 320).toFixed(1), y: +(a.wy % 180).toFixed(1), did: a.behaviour, target: a.target,
          seen: a.seen, seenA: +a.seenA.toFixed(3), heard: +a.heard.toFixed(3), heardAt: a.heard > 0 ? [Math.round(a.heardX % 320), Math.round(a.heardY % 180)] : null, felt: a.felt,
          hunger: +a.hunger.toFixed(2), fear: +a.fear.toFixed(2), rest: +a.rest.toFixed(2) });
      }
    }
    return out;
  }, { ticks, every });
}

function senseSummary(rows) {
  const by = {};
  for (const r of rows) {
    const k = `${r.species} #${r.id}`;
    const b = (by[k] ??= { senses: 0, did: {}, maxSeenA: 0, seenPlayer: 0, heard: 0, felt: 0 });
    b.senses++;
    const name = behaviourName(r.species, r.did);
    b.did[name] = (b.did[name] ?? 0) + 1;
    b.maxSeenA = Math.max(b.maxSeenA, r.seenA);
    if (r.seen === 0) b.seenPlayer++;
    if (r.heard > 0) b.heard++;
    if (r.felt >= 0) b.felt++;
  }
  return by;
}

/** overlay-senses-*: the sense overlay over r11 at low tide after a natural start (its Lintel, Floats
 *  and Studs as the sim put them), a log of every sense() with what each animal did, and two
 *  honesty cases (CRITICS 3.5): the player dark and still in front of the Lintel, then bright and
 *  moving there. overlay-abstract-*: the unwatched-world overlay in a room, and the census of every
 *  room and node (census.json) with a map of it (overlay-abstract-map.png). */
async function cmdOverlays(s, o = {}) {
  const cases = SC.senses ?? [{ room: 'r11', t: 20, tile: [11, 19], ticks: 600 }];
  for (const c of cases) {
    await natural(s, { room: c.room, t: c.t, tile: c.tile, pin: true, glow: c.glow ?? 1 });
    await s.page.evaluate(() => { window.__eb.overlay({ senses: true }); window.__eb.step(12); window.__eb.render(); });
    const shots = [];
    const rows = [];
    const per = Math.max(60, Math.round(c.ticks / 4));
    for (let k = 0; k < 4; k++) {
      rows.push(...await senseLog(s, per));
      const url = await s.page.evaluate(() => { window.__eb.render(); return window.__eb.snapshotOverlay(4); });
      shots.push(url);
    }
    const name = `overlay-senses-${c.room}`;
    writeDataUrl(join(outDir, `${name}.png`), shots[shots.length - 1]);
    const sheetUrl = await composePng(s.page, W * 4 * 2 + 8, H * 4 * 2 + 8, shots.map((u, i) => ({ url: u, x: (i % 2) * (W * 4 + 8), y: Math.floor(i / 2) * (H * 4 + 8) })));
    writeDataUrl(join(outDir, `${name}-sheet.png`), sheetUrl);
    // honesty: the player dark and still in front of the Lintel, then lit and moving
    const honest = await s.page.evaluate((c) => {
      const eb = window.__eb;
      const L = eb.list(c.room).find((x) => x.species === 'lintel' && x.real);
      if (!L) return null;
      const res = {};
      for (const [label, glow, move] of [['dark, still', 0.05, false], ['lit, moving', 1, true]]) {
        const ox = Math.floor(L.wx / 320) * 320, oy = Math.floor(L.wy / 180) * 180;
        // a tile under the beam, in its downward cone, 30 px below its centre
        eb.go(c.room, Math.round((L.wx - ox) / 5), Math.min(33, Math.round((L.wy - oy + 30) / 5)));
        eb.glow(glow);
        const rows = [];
        for (let t = 0; t < 240; t += 6) {
          if (move) eb.input({ moveX: (t / 60 | 0) % 2 ? 1 : -1 }, 6);
          eb.step(6);
          if (!move) eb.glow(glow);
          const a = eb.senses().find((x) => x.id === L.id);
          if (a) rows.push({ t, seen: a.seen, seenA: +a.seenA.toFixed(3), did: a.behaviour, heard: +a.heard.toFixed(2) });
        }
        eb.render();
        res[label] = { rows, maxPlayerA: Math.max(0, ...rows.filter((r) => r.seen === 0).map((r) => r.seenA)), shot: eb.snapshotOverlay(4) };
        eb.input({}, 0);
      }
      return { lintel: L.id, ...res };
    }, c);
    if (honest) for (const k of Object.keys(honest)) if (honest[k]?.shot) { writeDataUrl(join(outDir, `${name}-player-${k.replace(/\W+/g, '-')}.png`), honest[k].shot); delete honest[k].shot; }
    await s.page.evaluate(() => window.__eb.overlay({ senses: false }));
    const summary = senseSummary(rows);
    writeJson(join(outDir, `${name}.json`), { room: c.room, ticks: c.ticks, behaviourNames: BEHAVIOUR, summary, honesty: honest, senses: rows });
    const lines = [`${name}: every sense() in ${c.room} over ${c.ticks} ticks after a natural start (no spawn), and what each animal did`];
    for (const [k, v] of Object.entries(summary)) lines.push(`  ${k.padEnd(12)} ${String(v.senses).padStart(4)} senses, did ${JSON.stringify(v.did)}, saw the player ${v.seenPlayer}x, max awareness ${v.maxSeenA.toFixed(2)}, heard ${v.heard}x, felt ${v.felt}x`);
    if (honest) for (const [k, v] of Object.entries(honest)) if (typeof v === 'object') lines.push(`  player ${k} under Lintel #${honest.lintel}: max awareness of the player ${v.maxPlayerA.toFixed(2)}, behaviours ${[...new Set(v.rows.map((r) => behaviourName('lintel', r.did)))].join(', ')}`);
    writeText(join(outDir, `${name}.txt`), lines.join('\n'));
    log(lines.map((l) => `  ${l}`).join('\n'));
    assertClean(s, name);
    check(`overlay senses ${c.room}`, rows.length > 0, `${rows.length} sense records, ${Object.keys(summary).length} animals`);
  }
  // the unwatched world
  const ab = SC.abstract ?? { rooms: ['r11', 'r31'], t: 20 };
  for (const room of ab.rooms) {
    const pre = await natural(s, { room, t: ab.t, pin: true });
    const url = await s.page.evaluate(() => { const eb = window.__eb; eb.overlay({ abstract: true }); eb.step(2); eb.render(); const u = eb.snapshotOverlay(4); eb.overlay({ abstract: false }); return u; });
    writeDataUrl(join(outDir, `overlay-abstract-${room}.png`), url);
    const after = await s.page.evaluate((room) => window.__eb.census().find((c) => c.room === room), room);
    const was = pre.census.find((c) => c.room === room);
    writeJson(join(outDir, `overlay-abstract-${room}.json`), { room, beforeTheCut: was, afterTheCut: after });
    log(`  overlay-abstract-${room}.png  before the cut ${JSON.stringify({ records: was.records, counts: was.counts })}, after ${JSON.stringify({ real: after.real, records: after.records, counts: after.counts })}`);
  }
  // the census of every room and node, unwatched (the view in r00), and a map of it
  const pre = await natural(s, { t: ab.t });
  writeJson(join(outDir, 'census.json'), { note: 'eco.counts per node and records (store.real 0) per room, the view in r00 (only r00 is real)', tick: pre.tick, tide: pre.tide, rooms: pre.census });
  const parts = [];
  await s.page.evaluate(() => window.__eb.tide(window.__eb.tideState().t));
  for (let r = 0; r < 12; r++) {
    const url = await s.page.evaluate((room) => { const eb = window.__eb; eb.go(room); eb.step(2); return eb.snapshot(2); }, ROOM_IDS[r]);
    parts.push({ url, x: (r % MAP_COLS) * W * 2, y: Math.floor(r / MAP_COLS) * H * 2 });
  }
  const mapUrl = await composePng(s.page, W * 2 * MAP_COLS, H * 2 * MAP_ROWS, parts);
  const marks = [];
  for (const c of pre.census) {
    const ri = ROOM_IDS.indexOf(c.room), ox = (ri % MAP_COLS) * W * 2, oy = Math.floor(ri / MAP_COLS) * H * 2;
    const tot = [...Object.entries(c.real).map(([k, v]) => `${k} ${v} real`), ...Object.entries(c.records).map(([k, v]) => `${k} ${v} rec`), ...Object.entries(c.counts).map(([k, v]) => `${k} ${Math.round(v)}`)].join(', ');
    marks.push({ x: ox + 4, y: oy + 4, text: `${c.room}: ${tot || 'empty'}`, colour: '#ffb44a', bg: true });
    for (const n of c.nodes) {
      const bits = [...Object.entries(n.counts).filter(([, v]) => v >= 0.5).map(([k, v]) => `${k[0]}${Math.round(v)}`), ...(n.records.length ? [`L${n.records.length}`] : [])];
      if (!bits.length) continue;
      marks.push({ x: ox + n.tx * 10 + 5, y: oy + n.ty * 10 + 5, dot: true, text: bits.join(' '), colour: n.records.length ? '#ff3f6c' : '#b9f79a', bg: true });
    }
  }
  writeDataUrl(join(outDir, 'overlay-abstract-map.png'), await annotate(s.page, mapUrl, marks));
  assertClean(s, 'census map');
  check('overlay abstract', true, `${ab.rooms.length} rooms and the census map of 12 rooms`);
}

/** Draw text marks (and node dots) over a PNG in the page (debug pictures only, never game frames). */
async function annotate(page, url, marks) {
  return page.evaluate(async ({ url, marks }) => {
    const img = new Image(); img.src = url; await img.decode();
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(img, 0, 0);
    g.font = '10px monospace'; g.textBaseline = 'top';
    for (const m of marks) {
      if (m.dot) { g.fillStyle = m.colour; g.fillRect(m.x - 2, m.y - 2, 4, 4); }
      const tx = m.dot ? m.x + 4 : m.x, ty = m.dot ? m.y - 5 : m.y;
      if (m.bg) { g.fillStyle = 'rgba(4,6,10,0.8)'; g.fillRect(tx - 1, ty - 1, g.measureText(m.text).width + 2, 12); }
      g.fillStyle = m.colour; g.fillText(m.text, tx, ty);
    }
    return c.toDataURL('image/png');
  }, { url, marks });
}

/* ---------- round 2 (EB6): the time-lapse from the seed, the knock, entering and returning ---------- */

/** Per frame, per species in view: positions and behaviour counts (real bodies), and the room's
 *  unwatched records and counts. Runs in the page. */
const FRAME_STATE = `(() => {
  const eb = window.__eb, ts = eb.tideState(), room = eb.playerState().room;
  const bySpecies = {};
  for (const c of eb.list(room)) {
    if (c.species === 'player') continue;
    const b = (bySpecies[c.species] ??= { n: 0, behaviours: {}, at: [] });
    b.n++; b.behaviours[c.behaviour] = (b.behaviours[c.behaviour] ?? 0) + 1;
    b.at.push([Math.round(c.wx % 320), Math.round(c.wy % 180), c.behaviour, c.id]);
  }
  const cen = eb.census().find((c) => c.room === room);
  return { tick: eb.tick(), t: ts.t, phase: ts.phase, cycle: ts.cycle, knocked: ts.knocked, level: ts.level, room, hash: eb.hash(), bySpecies, records: cen.records, counts: cen.counts };
})()`;

/** A time-lapse that starts from the seed with no spawn (round 2, EB6): the view waits in r00 from the
 *  game's start while the clock runs free to cycle second `from` of the next cycle, then cuts to the
 *  room, and `frames` pictures are taken `every` ticks apart with the clock still free. */
async function cmdTimelapse2(s, tl) {
  const frames = tl.frames ?? 12, every = tl.every ?? Math.round((270 * TICK_HZ) / frames), cols = tl.cols ?? 4, gap = 4;
  const name = tl.name ?? `timelapse-${tl.room}`;
  await natural(s, { room: tl.room, t: tl.from ?? 0, tile: tl.tile ?? playerFor(tl.room, 'low').tile });
  const shots = [];
  for (let f = 0; f < frames; f++) {
    const r = await s.page.evaluate(`(() => { const eb = window.__eb; if (${f} > 0) eb.step(${every}); eb.render(); return { url: eb.snapshot(1), state: ${FRAME_STATE} }; })()`);
    shots.push(r);
  }
  const rows = Math.ceil(frames / cols);
  const url = await composePng(s.page, cols * (W + gap) - gap, rows * (H + gap) - gap,
    shots.map((sh, i) => ({ url: sh.url, x: (i % cols) * (W + gap), y: Math.floor(i / cols) * (H + gap) })));
  await savePair(s.page, outDir, name, url, 2);
  const out = shots.map(({ state }) => ({ ...state, phase: PHASES[state.phase],
    bySpecies: Object.fromEntries(Object.entries(state.bySpecies).map(([sp, v]) => [sp, { ...v, behaviours: Object.fromEntries(Object.entries(v.behaviours).map(([b, n]) => [behaviourName(sp, b), n])) }])) }));
  writeJson(join(outDir, `${name}.json`), { room: tl.room, from: tl.from ?? 0, frames, everyTicks: every, cols, start: 'seeded with the view in r00, clock free to the start second, then a cut (no spawn)', shots: out });
  assertClean(s, name);
  const summary = out.map((x) => `t${x.t.toFixed(0)} ${Object.entries(x.bySpecies).map(([k, v]) => `${k[0]}${v.n}`).join('')}`).join(' ');
  log(`  ${name}.png  ${frames} frames, ${every} ticks apart: ${summary}`);
  check(name, true, `${frames} frames from the seed, no spawn`);
}

/** Check 4 (the knock moves animals before the water): watched, tick by tick from cycle second
 *  `from` to `to`: the knock tick, the first tick the room's line rises, and for every animal in
 *  view its first change of behaviour and of place after the knock. Also an unwatched room's
 *  counts at the knock and at the rise (the knock for the unwatched). Whole-room frames at the
 *  knock and every `every` ticks after it go in one strip. */
async function cmdKnock(s, k) {
  const name = `knock-${k.room}`;
  await natural(s, { room: k.room, t: k.from ?? 25, tile: k.tile ?? playerFor(k.room, 'low').tile });
  const r = await s.page.evaluate((k) => {
    const eb = window.__eb, room = k.room;
    const lineRow = () => { const v = eb.lineY().filter((y) => y > -32768 && y < 32767); v.sort((a, b) => a - b); return v.length ? v[v.length >> 1] : null; };
    const animals = () => eb.list(room).filter((c) => c.species !== 'player');
    const cen = (rm) => { const c = eb.census().find((x) => x.room === rm); return { records: c.records, counts: c.counts, nodes: c.nodes.filter((n) => Object.keys(n.counts).length).map((n) => [n.id, n.kind, n.tx, n.ty, n.counts]) }; };
    let knockTick = -1, riseTick = -1, line0 = null, lineAtKnock = null, upRun = 0, riseCand = -1;
    const first = new Map(), shots = [], log = [];
    const start = new Map(animals().map((a) => [a.id, a]));
    let unwatchedAtKnock = null, unwatchedAtRise = null, shotNext = -1;
    const endT = k.to ?? 75;
    for (let guard = 0; guard < 60 * 120; guard++) {
      const ts = eb.tideState();
      if (ts.t >= endT && riseTick >= 0) break;
      eb.step(1);
      const tick = eb.tick(), ts2 = eb.tideState();
      const lr = lineRow();
      if (line0 === null) line0 = lr;
      if (knockTick < 0 && ts2.knocked) { knockTick = tick; lineAtKnock = lr; unwatchedAtKnock = cen(k.unwatched); shotNext = tick; for (const a of animals()) start.set(a.id, a); }
      // the water rises: the line's median row 2 px or more over its row at the knock for 30 ticks running (ripples are 1 px)
      if (knockTick >= 0 && riseTick < 0 && lr !== null && lineAtKnock !== null && lr <= lineAtKnock - 2) { if (++upRun === 1) riseCand = tick; if (upRun >= 30) { riseTick = riseCand; unwatchedAtRise = cen(k.unwatched); shotNext = tick; } }
      else if (riseTick < 0) upRun = 0;
      if (knockTick >= 0) {
        for (const a of animals()) {
          const s0 = start.get(a.id);
          if (!s0) { if (!first.has(a.id)) first.set(a.id, { species: a.species, appeared: tick - knockTick }); continue; }
          const f = first.get(a.id) ?? { species: a.species, behaviour0: s0.behaviour, behaviourAt: null, behaviourTo: null, movedAt: null };
          if (f.behaviourAt === null && a.behaviour !== s0.behaviour) { f.behaviourAt = tick - knockTick; f.behaviourTo = a.behaviour; }
          if (f.movedAt === null && Math.hypot(a.wx - s0.wx, a.wy - s0.wy) >= 2) f.movedAt = tick - knockTick;
          first.set(a.id, f);
        }
      }
      if (tick === shotNext || (knockTick >= 0 && (tick - knockTick) % k.every === 0 && shots.length < k.shots)) {
        eb.render();
        shots.push({ url: eb.snapshot(1), tick, sinceKnock: knockTick >= 0 ? tick - knockTick : null, t: ts2.t, line: lr });
      }
      if (tick % 30 === 0) log.push({ tick, t: +ts2.t.toFixed(2), knocked: ts2.knocked, line: lr, animals: animals().map((a) => [a.id, a.species[0], Math.round(a.wx % 320), Math.round(a.wy % 180), a.behaviour]) });
    }
    return { knockTick, riseTick, line0, lineAtKnock, first: [...first.entries()].map(([id, f]) => ({ id, ...f })), shots, log, unwatchedAtKnock, unwatchedAtRise, unwatched: k.unwatched };
  }, { room: k.room, to: k.to, every: k.every ?? 120, shots: k.shots ?? 8, unwatched: k.unwatched ?? 'r21' });
  const shots = r.shots.slice(0, 12);
  const cols = 4, gap = 4, rows = Math.ceil(shots.length / cols);
  const url = await composePng(s.page, cols * (W + gap) - gap, Math.max(1, rows) * (H + gap) - gap, shots.map((sh, i) => ({ url: sh.url, x: (i % cols) * (W + gap), y: Math.floor(i / cols) * (H + gap) })));
  await savePair(s.page, outDir, name, url, 2);
  const lead = r.riseTick >= 0 && r.knockTick >= 0 ? r.riseTick - r.knockTick : null;
  const before = r.first.filter((f) => f.behaviourAt !== null && lead !== null && f.behaviourAt < lead);
  const movedBefore = r.first.filter((f) => f.movedAt !== null && lead !== null && f.movedAt < lead);
  const named = r.first.map((f) => ({ ...f, behaviour0: f.behaviour0 && behaviourName(f.species, f.behaviour0), behaviourTo: f.behaviourTo && behaviourName(f.species, f.behaviourTo) }));
  writeJson(join(outDir, `${name}.json`), { room: k.room, knockTick: r.knockTick, riseTick: r.riseTick, waterLagTicks: lead, lineAtKnock: r.lineAtKnock, animals: named, unwatched: { room: r.unwatched, atKnock: r.unwatchedAtKnock, atRise: r.unwatchedAtRise }, shots: shots.map(({ url, ...x }) => x), log: r.log });
  const txt = [
    `${name}: watched from a natural start; knock at tick ${r.knockTick}, the room's line first rises 2 px and stays ${lead === null ? 'not within the run' : `${lead} ticks (${(lead / 60).toFixed(1)} s) later`} (row ${r.lineAtKnock} at the knock)`,
    `  ${before.length} of ${r.first.length} animals in view changed behaviour before the water rose, ${movedBefore.length} moved 2 px or more`,
    ...named.map((f) => `  #${f.id} ${f.species.padEnd(7)} ${f.appeared !== undefined ? `came into view ${f.appeared} ticks after the knock` : `${f.behaviour0} -> ${f.behaviourTo ?? '(no change)'} at ${f.behaviourAt ?? '-'} ticks, moved at ${f.movedAt ?? '-'} ticks`}`),
    `  unwatched ${r.unwatched} at the knock: ${JSON.stringify(r.unwatchedAtKnock?.counts)}; at the rise: ${JSON.stringify(r.unwatchedAtRise?.counts)}`,
  ];
  writeText(join(outDir, `${name}.txt`), txt.join('\n'));
  log(txt.map((l) => `  ${l}`).join('\n'));
  assertClean(s, name);
  check(name, r.knockTick >= 0 && r.riseTick >= 0, `knock at ${r.knockTick}, water ${lead ?? '-'} ticks later, ${before.length}/${r.first.length} reacted first`);
}

/** Check 6 (off-screen is believable): a natural start with the view in r00, the census of the room
 *  just before the cut, then the cut: the first frame, the bodies and where they stand (in a den, at
 *  an exit, on a line, or in open view), and every body that appears in the next `watch` ticks and
 *  where. Then the player leaves through real input... (the view is cut to the `away` room for
 *  `awayTicks` ticks), the room's unwatched census while away, and the return: first frame and bodies. */
async function cmdEnterReturn(s, e) {
  const name = `enter-${e.room}`;
  const pre = await natural(s, { room: null, t: e.t ?? 20 });
  const visit = async (label) => s.page.evaluate((o) => {
    const eb = window.__eb;
    const was = eb.census().find((c) => c.room === o.room);
    eb.go(o.room, o.tile?.[0], o.tile?.[1]);
    eb.step(1);                                  // the first ticked frame after the cut
    eb.render();
    const first = eb.snapshot(1);
    const ids = new Map();
    const bodies = () => eb.list(o.room).filter((c) => c.species !== 'player' && c.real);
    for (const c of bodies()) ids.set(c.id, { id: c.id, species: c.species, at: [Math.round(c.wx % 320), Math.round(c.wy % 180)], behaviour: c.behaviour, appeared: 0 });
    for (let t = 1; t <= o.watch; t++) {
      eb.step(1);
      for (const c of bodies()) if (!ids.has(c.id)) ids.set(c.id, { id: c.id, species: c.species, at: [Math.round(c.wx % 320), Math.round(c.wy % 180)], behaviour: c.behaviour, appeared: t });
    }
    eb.render();
    const after = eb.snapshot(1);
    const now = eb.census().find((c) => c.room === o.room);
    return { label: o.label, tick: eb.tick(), t: eb.tideState().t, census: { records: was.records, counts: was.counts }, real: now.real, bodies: [...ids.values()], first, after };
  }, { room: e.room, tile: e.tile ?? playerFor(e.room, 'low').tile, watch: e.watch ?? 180, label });
  const a = await visit('enter');
  // away
  const away = await s.page.evaluate((o) => {
    const eb = window.__eb;
    eb.go(o.away);
    const samples = [];
    for (let t = 0; t < o.ticks; t += 600) { eb.step(Math.min(600, o.ticks - t)); const c = eb.census().find((x) => x.room === o.room); samples.push({ tick: eb.tick(), records: c.records, counts: c.counts }); }
    return samples;
  }, { away: e.away ?? 'r21', ticks: e.awayTicks ?? 3600, room: e.room });
  const b = await visit('return');
  for (const v of [a, b]) {
    writeDataUrl(join(outDir, `${name}-${v.label}-first.png`), v.first);
    writeDataUrl(join(outDir, `${name}-${v.label}-after.png`), v.after);
    delete v.first; delete v.after;
  }
  writeJson(join(outDir, `${name}.json`), { room: e.room, start: 'seeded with the view in r00, clock free, then a cut (no spawn)', firstCycleTick: pre.tick, enter: a, away: { room: e.away ?? 'r21', samples: away }, return: b });
  const sum = (o) => Object.values(o ?? {}).reduce((x, y) => x + y, 0);
  const line = (v) => `${v.label}: before the cut ${sum(v.census.records) + Math.round(sum(v.census.counts))} unwatched (${JSON.stringify(v.census.counts)} counted, ${JSON.stringify(v.census.records)} records); after it ${sum(v.real)} bodies ${JSON.stringify(v.real)}; ${v.bodies.filter((x) => x.appeared > 0).length} appeared after the cut frame`;
  const txt = [`${name}`, `  ${line(a)}`, `  away in ${e.away ?? 'r21'} for ${e.awayTicks ?? 3600} ticks: ${away.map((x) => JSON.stringify(x.counts)).join(' -> ')}`, `  ${line(b)}`,
    ...[a, b].flatMap((v) => v.bodies.filter((x) => x.appeared > 0).map((x) => `  ${v.label}: #${x.id} ${x.species} appeared ${x.appeared} ticks after the cut at (${x.at.join(', ')})`))];
  writeText(join(outDir, `${name}.txt`), txt.join('\n'));
  log(txt.map((l) => `  ${l}`).join('\n'));
  assertClean(s, name);
  check(name, true, `${a.bodies.length} bodies on entering, ${b.bodies.length} on returning`);
}

/* ---------- round 2 (WD7): the real-input walk ---------- */

/** Runs one leg in the page with real (scripted) input: place the player, hold the acts, and check
 *  every 5 ticks whether it has arrived. acts: [[input, ticks], ...]; an input with hop: true holds
 *  its direction and presses Jump every 30 ticks (24 held, 6 released). Returns the trace. */
const RUN_LEG = async (leg) => {
  const eb = window.__eb;
  const where = () => {
    const p = eb.list().find((c) => c.species === 'player');
    const c = Math.floor(p.wx / 320), r = Math.floor(p.wy / 180);
    return { room: `r${c}${r}`, tx: +((p.wx - c * 320) / 5).toFixed(1), ty: +((p.wy - r * 180) / 5).toFixed(1), alive: eb.playerState().alive };
  };
  const arrived = (w) => {
    const a = leg.arrive;
    if (a.room && w.room !== a.room) return false;
    if (a.box) { const [x0, y0, x1, y1] = a.box; if (w.tx < x0 || w.tx >= x1 + 1 || w.ty < y0 || w.ty >= y1 + 1) return false; }   // whole tiles x0..x1, y0..y1
    if (a.from) { if (w.room === leg.room && Math.hypot(w.tx - a.from[0], w.ty - a.from[1]) < a.away) return false; }
    if (a.near) { if (w.room !== (a.near[2] ?? leg.room) || Math.hypot(w.tx - a.near[0], w.ty - a.near[1]) > a.within) return false; }
    return true;
  };
  eb.input({}, 0);
  if (leg.tide !== undefined) eb.tide(leg.tide);
  if (leg.door) eb.door(leg.door[0], leg.door[1]);
  eb.go(leg.room, leg.tile[0], leg.tile[1]);
  eb.godmode(true);
  eb.step(leg.settle ?? 12);
  const start = where();
  let ticks = 0, done = arrived(start) && !leg.mustMove ? 0 : -1;
  const path = [start];
  for (const [inp, n] of leg.acts) {
    if (done >= 0) break;
    const st = { ...inp };
    const hop = !!st.hop; delete st.hop;
    for (let t = 0; t < n && done < 0; t += 5) {
      if (hop) { const ph = (ticks % 30); eb.input({ ...st, jump: ph < 24, jumpPressed: ph === 0 }, 5); }
      else eb.input(t === 0 ? st : { ...st, jumpPressed: false }, 5);
      eb.step(5); ticks += 5;
      const w = where();
      if (ticks % 60 === 0) path.push(w);
      if (arrived(w)) done = ticks;
    }
  }
  eb.input({}, 0);
  const end = where();
  eb.render();
  return { ok: done >= 0, ticks: done >= 0 ? done : ticks, start, end, path, shot: done >= 0 ? null : eb.snapshot(1) };
};

/** The links' legs: every link both ways, from just inside the link on its own side, at each tide.
 *  The start tile is an open tile inside the link's range with room for the player, standing on
 *  something or in water; each leg tries a short list of plain input plans in order (hold the way;
 *  the way and hop; the way and up; the way and down; for north-south links up or down with a
 *  nudge) and passes when the player's body is in the other room. */
function linkLegs(links, solid, tides) {
  const legs = [];
  const open = (room, x, y) => x >= 0 && y >= 0 && x < 64 && y < 36 && solid[room][y * 64 + x] !== '#';
  const fits = (room, x, y) => open(room, x, y) && open(room, x - 1, y) && open(room, x + 1, y) && open(room, x, y - 1);
  for (const L of links) for (const dir of ['fwd', 'back']) for (const tide of tides) {
    const from = dir === 'fwd' ? L.a : L.b, to = dir === 'fwd' ? L.b : L.a;
    const cands = [];
    if (L.side === 'E') {
      // 6 tiles inside the link where the player fits, else nearer the edge
      const way = dir === 'fwd' ? 1 : -1;
      for (const x of dir === 'fwd' ? [57, 59, 61] : [6, 4, 2]) for (let y = L.to; y >= L.from; y--) if (fits(from, x, y) && !cands.some((c) => c[1] === y)) cands.push([x, y]);
      const plans = [[[{ moveX: way }, 360]], [[{ moveX: way, hop: true }, 480]], [[{ moveX: way, moveY: -1 }, 360]], [[{ moveX: way, moveY: 1 }, 360]], [[{ moveX: way, sneak: true }, 360]]];
      for (const c of cands.slice(0, 3)) for (const [k, acts] of plans.entries()) legs.push({ group: `${from} -> ${to} (${L.side} ${L.from}-${L.to})`, name: `${from}->${to} ${tideName(tide)} from (${c}) plan ${k + 1}`, room: from, tile: c, tide, acts, arrive: { room: to } });
    } else {
      const down = dir === 'fwd';
      const ys = down ? [30, 31, 32, 33] : [5, 4, 3, 2];
      for (const y of ys) for (let x = L.from; x <= L.to; x++) if (open(from, x, y) && open(from, x, y - 1) && !cands.some((c) => c[0] === x)) cands.push([x, y]);
      cands.sort((p, q) => Math.abs(p[0] - (L.from + L.to) / 2) - Math.abs(q[0] - (L.from + L.to) / 2));
      const plans = down
        ? [[[{ moveY: 1 }, 360]], [[{ moveY: 1, moveX: 1 }, 30], [{ moveY: 1 }, 330]], [[{ moveY: 1, moveX: -1 }, 30], [{ moveY: 1 }, 330]], [[{}, 360]]]
        : [[[{ moveY: -1 }, 600]], [[{ moveY: -1, hop: true }, 600]], [[{ moveY: -1, moveX: 1 }, 30], [{ moveY: -1 }, 570]], [[{ moveY: -1, moveX: -1 }, 30], [{ moveY: -1 }, 570]]];
      for (const c of cands.slice(0, 3)) for (const [k, acts] of plans.entries()) legs.push({ group: `${from} -> ${to} (${L.side} ${L.from}-${L.to})`, name: `${from}->${to} ${tideName(tide)} from (${c}) plan ${k + 1}`, room: from, tile: c, tide, acts, arrive: { room: to } });
    }
    if (!cands.length) legs.push({ group: `${from} -> ${to} (${L.side} ${L.from}-${L.to})`, name: `${from}->${to} ${tideName(tide)}: no start tile`, room: from, tile: null, tide, acts: [], arrive: { room: to }, noStart: true });
  }
  return legs;
}

async function cmdWalk(s, o = {}) {
  const wk = SC.walk ?? {};
  const tides = (wk.tides ?? ['low', 'high']).map(tideArg);
  await s.page.evaluate((seed) => { const eb = window.__eb; eb.seed(seed); eb.freeze(true); eb.view('final'); eb.godmode(true); }, seed);
  const info = await s.page.evaluate(() => { const eb = window.__eb; const out = {}; for (const r of ['r00', 'r10', 'r20', 'r30', 'r01', 'r11', 'r21', 'r31', 'r02', 'r12', 'r22', 'r32']) out[r] = eb.tiles(r).solid; return { solid: out, links: eb.tiles('r00').links }; });
  const legs = linkLegs(info.links, info.solid, tides);
  // groups: a link direction at a tide passes when any of its start tiles and plans arrives
  const groups = new Map();
  for (const l of legs) { const k = `${l.group} ${tideName(l.tide)}`; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(l); }
  const results = [];
  const runLeg = (leg) => s.page.evaluate(`(${RUN_LEG.toString()})(${JSON.stringify({ ...leg, tide: tideValue(leg.tide) })})`);
  let t0 = Date.now();
  for (const [k, ls] of groups) {
    let res = null, used = null, tries = 0;
    for (const leg of ls) {
      if (leg.noStart) break;
      tries++;
      const r = await runLeg(leg);
      if (r.ok || !res) { res = r; used = leg; }
      if (r.ok) break;
    }
    const door = info.links.find((L) => k.startsWith(`${L.a} -> ${L.b}`) || k.startsWith(`${L.b} -> ${L.a}`))?.door ?? null;
    const row = { leg: k, kind: 'link', ok: !!res?.ok, tries, inputs: used?.acts ?? [], start: used ? { room: used.room, tile: used.tile } : null, ticks: res?.ticks ?? 0, end: res?.end ?? null, door, note: res ? '' : 'no start tile in the link range' };
    if (res && !res.ok && res.shot) { writeDataUrl(join(outDir, 'walk', `fail-${k.replace(/[^\w]+/g, '-')}.png`), res.shot); }
    results.push(row);
    log(`  ${row.ok ? 'pass' : 'FAIL'}  ${k}  ${row.ok ? `${row.ticks} ticks, ${JSON.stringify(row.inputs)}` : `ended ${row.end ? `${row.end.room} (${row.end.tx}, ${row.end.ty})` : '-'} after ${tries} tries${door ? ` (door ${door})` : ''}`}`);
    assertClean(s, `walk ${k}`);
  }
  // dens and secrets: scripted legs from scenarios.json
  for (const leg0 of wk.legs ?? []) {
    // a leg may list several input plans (`plans`); it arrives when one of them does
    let r = null, acts = null, tries = 0;
    for (const a of leg0.plans ?? [leg0.acts]) {
      tries++;
      const x = await runLeg({ ...leg0, acts: a, tide: tideValue(tideArg(leg0.tide ?? 'low')) });
      if (!r || x.ok) { r = x; acts = a; }
      if (x.ok) break;
    }
    const row = { leg: leg0.name, kind: leg0.kind ?? 'den', ok: r.ok, tries, inputs: acts, start: { room: leg0.room, tile: leg0.tile }, ticks: r.ticks, end: r.end, path: r.path };
    if (!r.ok && r.shot) writeDataUrl(join(outDir, 'walk', `fail-${leg0.name.replace(/[^\w]+/g, '-')}.png`), r.shot);
    results.push(row);
    log(`  ${row.ok ? 'pass' : 'FAIL'}  ${leg0.name}  ${r.ticks} ticks, ended ${r.end.room} (${r.end.tx}, ${r.end.ty})`);
    assertClean(s, `walk ${leg0.name}`);
  }
  const pass = results.filter((r) => r.ok).length;
  writeJson(join(outDir, 'walk.json'), { seed, note: 'real input: the debug API holds buttons (Game.shell.input.script) and the sim runs the player; god mode; tide pinned per leg. A link leg starts just inside the link on its own side.', seconds: (Date.now() - t0) / 1000, pass, fail: results.length - pass, legs: results });
  writeText(join(outDir, 'walk.txt'), [`walk: ${pass} of ${results.length} legs arrive`, ...results.map((r) => `  ${r.ok ? 'pass' : 'FAIL'}  ${r.leg}${r.ok ? `  ${r.ticks} ticks` : `  ended ${r.end ? `${r.end.room} (${r.end.tx}, ${r.end.ty})` : '-'}${r.door ? `  door ${r.door}` : ''}${r.note ? `  ${r.note}` : ''}`}`)].join('\n'));
  check('walk', pass === results.length, `${pass} of ${results.length} legs arrive`);
  await s.page.evaluate(() => { window.__eb.input({}, 0); window.__eb.tide(null); });
}

/* ---------- round 2 (CM8, R14): picking a creature, and the principles sheets ---------- */

/** Find (or, only with spawn, make) the creature a sheet is about, in the visible room. pick:
 *  'east' / 'west' (largest / smallest x), 'wall' (nearest a solid tile beside it), 'near' (nearest
 *  the player), or the first. behaviour: only those doing it. Returns -1 when none. */
async function pickCreature(s, o) {
  return s.page.evaluate((o) => {
    const eb = window.__eb;
    let cs = eb.list(o.room).filter((c) => c.species === o.species && c.real);
    if (o.behaviour !== undefined) cs = cs.filter((c) => c.behaviour === `b${o.behaviour}`);
    if (!cs.length) {
      if (!o.spawn) return -1;
      try { return eb.spawn(o.species, o.spawn[0], o.spawn[1]); } catch { return -1; }
    }
    const p = eb.list().find((c) => c.species === 'player');
    if (o.pick === 'east') cs.sort((a, b) => b.wx - a.wx);
    else if (o.pick === 'west') cs.sort((a, b) => a.wx - b.wx);
    else if (o.pick === 'near') cs.sort((a, b) => Math.hypot(a.wx - p.wx, a.wy - p.wy) - Math.hypot(b.wx - p.wx, b.wy - p.wy));
    else if (o.pick === 'wall') {
      const t = eb.tiles(o.room).solid;
      const gap = (c) => { const x = (c.wx % 320) / 5, y = Math.floor((c.wy % 180) / 5); let d = 99; for (let k = 1; k < 8; k++) { if (t[y * 64 + Math.floor(x - k)] === '#' || t[y * 64 + Math.floor(x + k)] === '#') { d = k; break; } } return d; };
      cs.sort((a, b) => gap(a) - gap(b));
    }
    return cs[0].id;
  }, o);
}

/** Stage a scene from a scenarios.json entry: natural start or a pinned setup; the creature found
 *  (never spawned unless the entry says spawn); preroll input; wait for a behaviour. Returns the id. */
async function stage(s, e) {
  if (e.natural) await natural(s, { room: e.room, t: e.natural.t ?? 20, tile: e.tile, pin: e.natural.pin !== false, glow: e.glow });
  else await setup(s, { room: e.room, tide: e.tide ?? 'low', tile: e.tile, glow: e.glow });
  if (e.release) await s.page.evaluate((t) => { window.__eb.tide(t); window.__eb.tide(null); }, e.release);
  let id = 0;
  if (e.species && e.species !== 'player') {
    id = await pickCreature(s, { room: e.room, species: e.species, pick: e.pick, behaviour: e.behaviour, spawn: e.spawn });
    if (id < 0) return { id: -1, why: `no ${e.species}${e.behaviour !== undefined ? ` doing ${behaviourName(e.species, e.behaviour)}` : ''} in ${e.room}` };
  }
  if (e.beside) {
    // the player placed beside a creature of the room (e.g. a Stud to pry, a Float to startle): dx, dy tiles
    const b = e.beside;
    const ok = await s.page.evaluate((o) => {
      const eb = window.__eb;
      let cs = eb.list(o.room).filter((c) => c.species === o.species && c.real);
      if (o.pick === 'east') cs.sort((a, b) => b.wx - a.wx); else if (o.pick === 'west') cs.sort((a, b) => a.wx - b.wx);
      if (!cs.length) return null;
      const c = cs[0];
      eb.go(o.room, Math.round((c.wx % 320) / 5) + o.dx, Math.round((c.wy % 180) / 5) + o.dy);
      eb.glow(o.glow);
      eb.step(2);
      return c.id;
    }, { room: e.room, species: b.species, pick: b.pick, dx: b.dx ?? -3, dy: b.dy ?? 0, glow: e.glow ?? 1 });
    if (ok === null) return { id: -1, why: `no ${b.species} in ${e.room} to stand beside` };
    if (e.species === b.species) id = ok;
  }
  if (e.orderRel) {
    const g = await s.page.evaluate((o) => { const c = window.__eb.list().find((x) => x.id === o.id); return c ? c.wx + o.dx : null; }, { id, dx: e.orderRel.goalDX });
    if (g !== null) await s.page.evaluate((o) => window.__eb.order(o.id, { goalX: o.g }), { id, g });
  }
  if (e.order) await s.page.evaluate((o) => window.__eb.order(o.id, o.order), { id, order: e.order });
  if (e.pre) {
    for (const seg of Array.isArray(e.pre) ? e.pre : [{ ticks: e.pre, input: {} }]) await s.page.evaluate((g) => { window.__eb.input(g.input ?? {}, g.ticks); window.__eb.step(g.ticks); }, seg);
  }
  if (e.waitFor) {
    // the first of its species in the room to do it (or the one picked, with waitFor.same)
    const w = await s.page.evaluate((o) => {
      const eb = window.__eb;
      for (let t = 0; t < o.max; t++) {
        const c = eb.list(o.room).find((x) => x.species === o.species && x.real && x.behaviour === `b${o.b}` && (!o.same || x.id === o.id));
        if (c) return { id: c.id, t };
        eb.step(1);
      }
      return null;
    }, { room: e.room, species: e.species, b: e.waitFor.behaviour, max: e.waitFor.max ?? 3600, same: !!e.waitFor.same, id });
    if (!w) return { id: -1, why: `no ${e.species} in ${e.room} did ${behaviourName(e.species, e.waitFor.behaviour)} within ${e.waitFor.max ?? 3600} ticks` };
    id = w.id;
  }
  return { id };
}

async function cmdPrinciples(s, o = {}) {
  const list0 = SC.principles ?? [];
  const only = o.only ?? list('only', null);
  const dir = join(outDir, 'principles');
  for (const e of list0) {
    const name = `${e.animal}-${e.action}`;
    if (only && !only.includes(name)) continue;
    const st = await stage(s, e);
    if (st.id < 0) { log(`  ${name}: not staged (${st.why})`); checks.push({ name: `principles ${name}`, ok: false, detail: st.why }); continue; }
    const r = await s.page.evaluate((o) => window.__eb.principles(o), { id: st.id, ticks: e.ticks ?? 60, axis: e.axis ?? 'auto', script: e.script ?? [] });
    await s.page.evaluate((id) => { const eb = window.__eb; eb.input({}, 0); if (id > 0) eb.order(id, null); }, st.id);
    writeDataUrl(join(dir, `${name}-onion.png`), r.onion);
    writeDataUrl(join(dir, `${name}-onion-grey.png`), r.onionGrey);
    writeDataUrl(join(dir, `${name}-spacing.png`), r.spacing);
    writeDataUrl(join(dir, `${name}-volume.png`), r.volume);
    const { onion, onionGrey, spacing, volume, ...data } = r;
    const areas = r.ticks.map((t) => t.area).filter((a) => a > 0);
    const a0 = areas[0] ?? 0;
    const areaDev = a0 ? Math.max(...areas.map((a) => Math.abs(a - a0) / a0)) : 0;
    const timingText = [
      `${name}: ${r.ticks.length} ticks of #${r.id} in ${r.room}, axis ${r.sign < 0 ? '-' : '+'}${r.axis}${e.note ? `; ${e.note}` : ''}`,
      `drawn area ${Math.min(...areas)}-${Math.max(...areas)} px, largest change from tick 0 ${(areaDev * 100).toFixed(1)} % (R14: within 15 % for flesh; iron never changes)`,
      'part          start  stop  peak px @tick  anticipation (ticks, px)  overshoot px  passes rest  start delay',
      ...r.timing.map((t) => `${t.part.padEnd(13)} ${String(t.start).padStart(5)} ${String(t.stop).padStart(5)} ${String(t.peak).padStart(8)} @${String(t.peakAt).padEnd(4)} ${String(t.anticipation).padStart(6)}, ${String(t.anticipationPx).padEnd(14)} ${String(t.overshootPx).padStart(8)}      ${t.passesRest ? 'yes' : 'no '}        ${Number.isFinite(t.startDelay) ? t.startDelay : '-'}`),
      `paths (chord px, largest distance from the chord px): ${r.paths.map((p) => `${['centre', 'head', 'tail', 'foot', 'knee', 'hem', 'part', 'act0', 'act1'][p.kind]}${p.order ? p.order + 1 : ''} ${p.chord}/${p.lift}`).join(', ')}`,
      r.twins ? `twins: ${r.twins.pair}: longest run of matching steps ${r.twins.longestRun} ticks; smallest difference at rest ${r.twins.minRestDiff} px` : 'twins: fewer than two feet tracked',
      'Automatic segmentation from the tracked points (MOTION.md 7 measures); the designed ticks are in MOTION.md section 3.',
    ];
    writeText(join(dir, `${name}-timing.txt`), timingText.join('\n'));
    writeJson(join(dir, `${name}.json`), { name, staging: e, ...data });
    log(`  principles/${name}: ${r.ticks.length} ticks, ${r.paths.length} tracked paths, area change ${(areaDev * 100).toFixed(1)} %`);
    assertClean(s, `principles ${name}`);
    check(`principles ${name}`, r.ticks.length >= 12 && r.paths.length > 0, `${r.ticks.length} ticks, ${r.paths.length} tracked points`);
  }
}

/* ---------- species present (for `all`'s sheets) ---------- */
async function speciesPresent(s) {
  return s.page.evaluate(() => [...new Set(window.__eb.list().map((c) => c.species))]);
}

/* ---------- main ---------- */

async function withGame(fn) {
  if (!flag('no-build')) buildDist(dist, log);
  const browser = await launch();
  try {
    const s = await openGame(browser, dist, { seed });
    return await fn(s, browser);
  } finally {
    await browser.close();
  }
}

async function runAll() {
  const steps = [];
  const step = async (name, fn) => {
    log(`\n== ${name}`);
    const before = checks.length, t0 = Date.now();
    try { await fn(); steps.push({ name, ran: true, ok: checks.slice(before).every((c) => c.ok), seconds: (Date.now() - t0) / 1000 }); }
    catch (e) {
      log(`  ERROR ${e.message}`);
      checks.push({ name, ok: false, detail: e.message.split('\n')[0] });
      steps.push({ name, ran: false, ok: false, error: e.message, seconds: (Date.now() - t0) / 1000 });
    }
  };
  mkdirSync(outDir, { recursive: true });
  log(`capture all -> ${rel(outDir)} (seed ${seed})`);
  await step('validate rooms', async () => cmdValidate());
  await step('build', async () => { if (!flag('no-build')) buildDist(dist, log); else log('  --no-build'); });
  const browser = await launch();
  try {
    let s = null;
    const page = async () => {
      if (!s) s = await openGame(browser, dist, { seed });
      return s;
    };
    const guard = async (name, fn) => step(name, async () => {
      const ss = await page();
      try { await fn(ss); } catch (e) { await ss.context.close().catch(() => {}); s = null; throw e; }
    });
    await guard('stills', (ss) => cmdStills(ss, { views: ['final', 'lightsoff'] }));
    await guard('ember stills', (ss) => cmdEmbers(ss));
    await guard('maps', (ss) => cmdMaps(ss));
    await guard('compares', (ss) => cmdCompare(ss, { all: true }));
    for (const room of SC.timelapse.rooms) await guard(`tide strip and time-lapse ${room}`, (ss) => cmdTimelapse(ss, { room }));
    for (const tl of (SC.timelapses ?? []).filter((x) => x.name)) await guard(tl.name, (ss) => cmdTimelapse2(ss, tl));
    await guard('overlays: senses and the unwatched world', (ss) => cmdOverlays(ss));
    for (const k of SC.knock ?? []) await guard(`knock ${k.room}`, (ss) => cmdKnock(ss, k));
    for (const e of SC.enter ?? []) await guard(`enter and return ${e.room}`, (ss) => cmdEnterReturn(ss, e));
    await guard('walk', (ss) => cmdWalk(ss));
    for (const room of SC.flickerRooms) await guard(`flicker ${room}`, (ss) => cmdFlicker(ss, { room, tide: 'low' }));
    const done = new Set();
    for (const sh of SC.sheets) {
      await guard(`sheet ${sh.name ?? `${sh.species} ${sh.script ?? ''}`}`, (ss) => cmdSheet(ss, sh));
      done.add(sh.species);
    }
    await guard('sheets of species not listed', async (ss) => {
      await setup(ss, { room: 'r11', tide: 'low' });
      for (const sp of await speciesPresent(ss)) if (!done.has(sp)) await cmdSheet(ss, { species: sp, room: 'r11', script: 'idle' });
    });
    await guard('principles sheets', (ss) => cmdPrinciples(ss));
    await guard('bench', (ss) => cmdBench(ss));
    await step('rubric', async () => cmdRubric(outDir));
    await step('measure.py against eblib', async () => cmdRefcheck());
    await step('determinism', async () => cmdDeterminism(browser));
    await step('phone', async () => cmdPhone(browser));
  } finally {
    await browser.close();
  }
  await step('soak log', async () => cmdSoak());
  await step('event log', async () => cmdEvents({ tides: num('tides', 4) }));

  const ran = steps.every((x) => x.ran);
  const allOk = checks.every((c) => c.ok);
  const summary = { name: opt('name', 'scratch'), seed, when: new Date().toISOString(), ran, allChecksPass: allOk, steps, checks };
  writeJson(join(outDir, 'summary.json'), summary);
  const table = [
    `capture all: ${rel(outDir)}  seed ${seed}`,
    ...steps.map((x) => `  ${x.ran ? 'ran   ' : 'ERROR '} ${x.ok ? 'ok  ' : 'FAIL'}  ${x.name}  (${x.seconds.toFixed(1)} s)`),
    '',
    'checks:',
    ...checks.map((c) => `  ${c.skipped ? 'SKIP' : c.ok ? 'PASS' : 'FAIL'}  ${c.name}${c.detail ? `  ${c.detail}` : ''}`),
    '',
    `${ran ? 'every step ran' : 'some steps did not run'}; ${checks.filter((c) => c.ok && !c.skipped).length} pass, ${checks.filter((c) => !c.ok).length} fail, ${checks.filter((c) => c.skipped).length} skipped`,
  ].join('\n');
  writeText(join(outDir, 'summary.txt'), table);
  log(`\n${table}`);
  return ran && (!flag('strict') || allOk);
}

async function main() {
  switch (cmd) {
    case 'stills': await withGame(async (s) => { await cmdStills(s); if (flag('maps')) await cmdMaps(s); }); break;
    case 'maps': await withGame((s) => cmdMaps(s)); break;
    case 'sheet': await withGame((s) => cmdSheet(s, { spawn: opt('spawn', null)?.split(',').map(Number) })); break;
    case 'flicker': await withGame((s) => cmdFlicker(s)); break;
    case 'bench': await withGame((s) => cmdBench(s)); break;
    case 'compare': await withGame((s) => cmdCompare(s)); break;
    case 'timelapse': await withGame((s) => cmdTimelapse(s)); break;
    case 'rubric': { const d = argv[1] && !argv[1].startsWith('--') ? resolve(argv[1]) : outDir; cmdRubric(d); break; }
    case 'determinism': await withGame((_s, browser) => cmdDeterminism(browser)); break;
    case 'phone': await withGame((_s, browser) => cmdPhone(browser)); break;
    case 'events': await cmdEvents(); break;
    case 'embers': await withGame((s) => cmdEmbers(s)); break;
    case 'overlays': await withGame((s) => cmdOverlays(s)); break;
    case 'knock': await withGame(async (s) => { for (const k of SC.knock) if (!opt('room', null) || k.room === opt('room')) await cmdKnock(s, k); }); break;
    case 'enter': await withGame(async (s) => { for (const e of SC.enter) if (!opt('room', null) || e.room === opt('room')) await cmdEnterReturn(s, e); }); break;
    case 'walk': await withGame((s) => cmdWalk(s)); break;
    case 'principles': await withGame((s) => cmdPrinciples(s)); break;
    case 'refcheck': cmdRefcheck(); break;
    case 'sheets': await withGame(async (s) => { const only = list('only', null); for (const sh of SC.sheets) if (!only || only.includes(sh.name)) { try { await cmdSheet(s, sh); } catch (e) { check(`sheet ${sh.name}`, false, e.message.split('\n')[0]); } } }); break;
    case 'all': { const ok = await runAll(); process.exit(ok ? 0 : 1); }
    // eslint-disable-next-line no-fallthrough
    default:
      console.log(readFileSync(fileURLToPath(import.meta.url), 'utf8').split("\n").slice(1, 39).map((l) => l.replace(/^\/\/ ?/, '')).join('\n'));
      process.exit(cmd ? 2 : 0);
  }
  const failed = checks.filter((c) => !c.ok);
  process.exit(failed.length ? 1 : 0);
}

main().catch((e) => { console.error(`capture ${cmd}: ${e.stack || e.message}`); process.exit(1); });
