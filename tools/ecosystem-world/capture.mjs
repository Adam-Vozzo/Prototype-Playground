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
//   all         [--name round-1] [--strict]                  everything above, and the soak log if soak.mjs exists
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
function playerFor(room) { return SC.player?.[room] ?? { tile: null, glow: 1 }; }
function kindFor(room, tide, biome) {
  if (biome === 'den') return 'den';
  if (biome === 'upper') return 'upper';
  if (tide === 'low' || (typeof tide === 'number' && (tide < 45 || tide >= 262))) return 'low';
  return 'flood';
}

async function setup(s, o) {
  const p = playerFor(o.room);
  const tile = o.tile === undefined ? p.tile : o.tile;
  const shot = { seed: o.seed ?? seed, room: o.room, tide: tideArg(o.tide ?? 'low'), tile, glow: o.glow ?? p.glow ?? 1, settle: o.settle ?? SC.settleTicks ?? 120, reseed: o.reseed !== false };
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
  assertClean(s, `setting up ${o.room} at ${tideName(shot.tide)}`);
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
  const tides = (o.tides ?? list('tides', ['low', 'high'])).map(tideArg);
  const views = o.views ?? list('views', ['final', 'lightsoff']);
  log(`stills: ${rooms.join(', ')} at ${tides.map(tideName).join(', ')} (${views.join(', ')})`);
  let n = 0;
  for (const room of rooms) for (const tide of tides) {
    await setup(s, { room, tide });
    const name = `${room}-${tideName(tide)}`;
    if (views.includes('final')) { const r = await still(s, outDir, name, { tide, room }); n++; log(`  ${name}.png  tick ${r.meta.tick}  t ${r.meta.tideT.toFixed(1)}  hash ${r.hash}`); }
    if (views.includes('lightsoff')) {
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
  check('stills', true, `${n} pictures in ${rel(outDir)}`);
}

async function cmdMaps(s, o = {}) {
  const tides = (o.tides ?? list('tides', ['low', 'high'])).map(tideArg);
  for (const tide of tides) {
    const parts = [];
    await s.page.evaluate((o) => { const eb = window.__eb; eb.seed(o.seed); eb.freeze(true); eb.view('final'); eb.tide(o.tide); eb.godmode(true); }, { seed, tide });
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
    await setup(s, { room: c.room, tide: c.tide, tile: c.tile, glow: c.glow });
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
    const refm = runMeasure(['--ref', refPng, '--kind', c.kind ?? r.kind, '--title', c.ref]);
    writeText(join(outDir, `${name}.txt`), [
      `${name}: engine ${c.room} at ${tideName(c.tide)} (left) beside ${c.ref} (right), 4x. For look only (RULINGS R1).`,
      c.note ? `note: ${c.note}` : '', '', 'engine still:', engine.out.trim(), '', 'reference (no masks: line checks not run):', refm.out.trim(),
    ].join('\n'));
    log(`  ${name}.png  engine rubric ${engine.ok ? 'PASS' : 'FAIL'}  reference rubric ${refm.ok ? 'PASS' : 'FAIL'}`);
    check(`compare ${short} ${c.room}`, true, `engine rubric ${engine.ok ? 'pass' : 'fail'} (for look only)`);
  }
}

async function cmdTimelapse(s, o = {}) {
  const room = o.room ?? opt('room', SC.strip.room);
  const heights = (o.heights ?? list('heights', null)?.map(Number)) ?? SC.strip.heights;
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

  // the time-lapse: one cycle, the sim live, `frames` pictures evenly through it
  await setup(s, { room, tide: 0, settle: 1 });
  await s.page.evaluate(() => window.__eb.tide(null));          // released at cycle second 0: the clock runs on from there
  const every = Math.round((270 * TICK_HZ) / frames);           // the nominal cycle (cycle 0 has no slack jitter)
  const shots = await s.page.evaluate((o) => {
    const eb = window.__eb, out = [];
    for (let f = 0; f < o.frames; f++) {
      if (f > 0) eb.step(o.every);
      const ts = eb.tideState();
      const creatures = eb.list();
      const bySpecies = {};
      for (const c of creatures) bySpecies[c.species] = (bySpecies[c.species] ?? 0) + 1;
      out.push({ url: eb.snapshot(1), tick: eb.tick(), t: ts.t, phase: ts.phase, level: ts.level, room: eb.stats().room, hash: eb.hash(), bySpecies });
    }
    return out;
  }, { frames, every });
  const rows = Math.ceil(frames / cols);
  const tUrl = await composePng(s.page, cols * (W + gap) - gap, rows * (H + gap) - gap,
    shots.map((sh, i) => ({ url: sh.url, x: (i % cols) * (W + gap), y: Math.floor(i / cols) * (H + gap) })));
  await savePair(s.page, outDir, `timelapse-${room}`, tUrl, 2);
  writeJson(join(outDir, `timelapse-${room}.json`), {
    room, frames, everyTicks: every, cols,
    shots: shots.map(({ url, ...rest }) => ({ ...rest, phase: PHASES[rest.phase] })),
  });
  assertClean(s, `time-lapse ${room}`);
  log(`  timelapse-${room}.png  ${frames} frames, ${every} ticks apart: ${shots.map((x) => x.t.toFixed(0)).join(' ')}`);
  check(`timelapse ${room}`, true, `${frames} frames over one cycle`);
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
 *  order   the Lintel's debug order ({ goalX, strike, hold }), set as globalThis.__ebLintel for
 *          this creature while the sheet runs (species/lintel.ts reads it; absent in play)
 *  aim     'float': first walk the Lintel (held) under a real Float of the room, then order the strike
 *  pre     ticks to run after spawning and ordering, before the sheet starts */
async function cmdSheet(s, o = {}) {
  const room = o.room ?? opt('room', 'r11');
  const species = o.species ?? opt('species', 'player');
  const script = o.script ?? opt('script', species === 'player' ? 'walk' : 'idle');
  const frames = o.frames ?? num('frames', 24), every = o.every ?? num('every', 2), cols = o.cols ?? num('cols', 8), scale = o.scale ?? num('scale', 4);
  const name = o.name ?? `sheet-${species}-${script}`;
  await setup(s, { room, tide: o.tide ?? opt('tide', 'low'), tile: o.tile });
  let id = 0;
  if (species !== 'player') {
    id = await s.page.evaluate((o) => {
      const eb = window.__eb;
      window.__ebLintel = undefined;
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
      window.__ebLintel = { id: o.id, goalX: f.wx };
      let under = -1;
      for (let k = 0; k < 1800; k++) {
        eb.step(1);
        const a = L().find((c) => c.id === o.id), b = L().find((c) => c.id === f.id);
        if (!a || !b) break;
        window.__ebLintel = { id: o.id, goalX: b.wx };
        if (Math.abs(a.wx - b.wx) < 6) { under = k; break; }
      }
      window.__ebLintel = { id: o.id, strike: true };
      let started = -1;
      for (let k = 0; k < 60; k++) { if (L().find((c) => c.id === o.id)?.behaviour === 'b2') { started = k; break; } eb.step(1); }
      return { ok: started >= 0, under, started, float: f.id };
    }, { room, id });
    log(`  ${name}: aim at Float #${r.float ?? '-'}: under its span after ${r.under} ticks, strike ${r.ok ? `began after ${r.started}` : `did not begin (${r.why ?? 'not under the span'})`}`);
  } else if (o.order) {
    await s.page.evaluate((o) => { window.__ebLintel = { ...o.order, id: o.id }; }, { order: o.order, id });
  }
  if (o.pre) await s.page.evaluate((n) => window.__eb.step(n), o.pre);
  const last = await preroll(s, script);
  const url = await s.page.evaluate((o) => {
    const eb = window.__eb;
    eb.input(o.last.input, o.frames * o.every + 1);
    const u = eb.sheet({ id: o.id, frames: o.frames, every: o.every, cols: o.cols, scale: o.scale, pad: 8 });
    eb.input({}, 0);
    window.__ebLintel = undefined;
    return u;
  }, { id, frames, every, cols, scale, last });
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
    await guard('maps', (ss) => cmdMaps(ss));
    await guard('compares', (ss) => cmdCompare(ss, { all: true }));
    for (const room of SC.timelapse.rooms) await guard(`tide strip and time-lapse ${room}`, (ss) => cmdTimelapse(ss, { room }));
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
    await guard('bench', (ss) => cmdBench(ss));
    await step('rubric', async () => cmdRubric(outDir));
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
    case 'all': { const ok = await runAll(); process.exit(ok ? 0 : 1); }
    // eslint-disable-next-line no-fallthrough
    default:
      console.log(readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(1, 30).map((l) => l.replace(/^\/\/ ?/, '')).join('\n'));
      process.exit(cmd ? 2 : 0);
  }
  const failed = checks.filter((c) => !c.ok);
  process.exit(failed.length ? 1 : 0);
}

main().catch((e) => { console.error(`capture ${cmd}: ${e.stack || e.message}`); process.exit(1); });
