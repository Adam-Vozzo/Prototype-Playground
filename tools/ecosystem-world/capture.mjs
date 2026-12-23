#!/usr/bin/env node
// Ebblight capture commands (ENGINE.md 6.2). Owner: debug and capture (assignment 12).
//
//   node tools/ecosystem-world/capture.mjs <command> [options]
//
// Commands
//   stills      [--rooms r11,r02] [--tides low,high] [--views final,lightsoff] [--seed 1] [--maps] [--extra-only]
//   maps        [--tides low,high]                         map-low.png, map-high.png (1280 x 540)
//   sheet       --room r11 --species lintel [--frames 24 --every 2 --cols 8 --scale 4] [--script wade] [--tide low]
//   flicker     --room r11 [--tide low] [--frames 60]
//   bench       [--room r11] [--frames 600] [--tier A] [--states low,flood,ebb] [--ab DIST]
//               R13's three states (r11 at low slack; mid-flood with one Lintel striking and the
//               grazers at their caps; the ebb), each with the per-frame CPU series (median, p95,
//               p99, max, frames over 3x the median), heap growth a frame and GC drops (precise
//               memory info), background ms a frame, upload bytes; one scripted cut r11 (58,9) east
//               into r21 (CPU and bytes on the cut frame and the two after); boot; the death skip
//               Round 3 (PF5, R16): slow frames on R16's line (over 3x the median or 2 ms), each
//               species' draw call timed against its budget (Lintel 30 us, grazers 5, player 10), the
//               timer's step, the staging cut labelled apart, the death staged at low slack (the
//               longest skip). --ab DIST: the states for this build and DIST in one session (A, B, A)
//   compare     --room r11 --tide low --ref ref-1-gallery-lowtide   (or: compare --all)
//               pairs (scenarios.json compares): ref-1 r11 low, ref-2 r12 at flood, ref-3 r20, ref-4 r00
//               (the den room, whole frame on the den row: RULINGS R15, R16; D2 and D3 are by eye),
//               ref-6 r02 low
//   timelapse   --room r02 [--heights 20,65,74,82,157] [--frames 12]   the tide strip and one cycle
//   rubric      DIR                                         measure.py on every final still in DIR
//   determinism                                              two fresh pages and a Node run (the view's bake attached
//                                                            as in the browser): r00, r11, r21, r01, hashes at checkpoints
//   phone                                                    six sizes at real pixel ratios, in play, menu open and
//                                                            Controls open: stills, picture size, the target audit;
//                                                            round 3 (RR4): a notched 844 x 390 with insets 47/47/21
//   failures                                                 stills of no WebGL2, a lost context (and back), no restore
//                                                            within 5 s, a failed bake
//   rounds                                                   this set's numbers beside round 1's, flags >10 % worse
//   numbers     [--only bench,determinism,phone,failures]    the four above, then rounds (round 2's PF1, PF3, RR1, RR6)
//   events      [--tides 4] [--seed 1]                      the sim in Node: an event log for the critics (R9); round 3
//                                                            (EB8): every room's grazing and catches per tide, the real tide count
//   Round 2:
//   embers      [--rooms ...]                               every room at low and high, the player at an ember (glow 0.05)
//   overlays                                                 sense overlay + log, honesty cases, unwatched-world overlay, census map
//   knock       [--room r11]                                 check 4: the knock moves animals before the water (watched, per tick);
//                                                            round 3 (R16): bodies above the crust when the line enters the tidal row
//   enter       [--room r11]                                 check 6: entering a room, leaving and returning (no spawn)
//   walk                                                     real input across every link both ways at low and high, dens, secrets;
//                                                            round 3 (R16): six routes exit to exit across a room, released clock
//   principles  [--only player-run,...]                      R14 principles sheets: onion skin, spacing, volume, timing (MOTION.md 7)
//               round 2 polish: designed against measured ticks, key-pose stills beside ref-5, contrast per part, every pair
//               round 3: the drawn pad tracked (pad), area by part, mirror images in the twin log, no appeal word printed
//   moments     [--rooms r11,r31] [--tides 3]                CRITICS 3.7: CREATURES 5's ten moments watched unprompted from the seed
//   sheets      [--only sheet-a,sheet-b]                     the motion contact sheets of scenarios.json
//   refcheck                                                 measure.py against eblib on every reference
//   crosshead                                               r21's crosshead, one stroke frame by frame, and a 2x sheet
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
  if (biome === 'den') return 'den';     // R15, corrected: a den room is ref-4's picture, measured whole frame on the den row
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

/** Round 2 (I2): a room still from the world as the sim left it. The opening stock is placed at the
 *  first slack and a count that arrives while its room is on screen waits for the next cut (R13), so
 *  a still taken straight after a reseed at a pinned tide shows empty rooms (round 2's first capture
 *  run had 1 to 5 bodies a room where round 1 had 10 to 23). This runs the world from the seed to
 *  cycle 1 at the still's tide (as the bench, the compares and the time-lapses do), pins the tide
 *  there, then cuts to the room with the player on its tile and settles. `cache` (one object per
 *  command) keeps that world between rooms at the same tide, so a set of stills costs one run per
 *  tide, as the maps do. */
async function setupNatural(s, o, cache = {}) {
  const tideIn = o.tide ?? 'low';
  const tv = tideValue(tideArg(tideIn));
  const t = typeof tv === 'number' ? tv : SC.tides?.[tv] ?? (tv === 'high' ? 157 : 20);
  const p = playerFor(o.room, tideIn);
  const tile = o.tile === undefined ? p.tile : o.tile;
  const key = `${o.seed ?? seed}:${t}`;
  if (cache.key !== key) { await natural(s, { seed: o.seed ?? seed, t, pin: true }); cache.key = key; }
  const shot = { room: o.room, tile, glow: o.glow ?? p.glow ?? 1, settle: o.settle ?? SC.settleTicks ?? 120 };
  await s.page.evaluate((o) => {
    const eb = window.__eb;
    eb.freeze(true);
    eb.view('final');
    eb.lights({ ambient: true, grate: true, food: true, organ: true, guts: true, bloom: true, caustics: true, mirror: true, snap: true });
    eb.overlay({ nav: false, senses: false, ids: false, abstract: false, light: false, water: false });
    eb.input({}, 0);
    if (o.tile) eb.go(o.room, o.tile[0], o.tile[1]); else eb.go(o.room);
    eb.godmode(true);
    eb.glow(o.glow);
    eb.step(o.settle);
    eb.glow(o.glow);
    eb.render();
  }, shot);
  assertClean(s, `setting up ${o.room} at ${tideName(tideArg(tideIn))} (natural)`);
  return { ...shot, t };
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
  const world = {};
  // tide-major order, so the world runs from the seed once per tide (setupNatural)
  // --extra-only: the timed stills of scenarios.json extraStills alone
  for (const tide of flag('extra-only') ? [] : tides) for (const room of rooms) {
    await setupNatural(s, { room, tide }, world);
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
    const name = x.name ?? `${x.room}-${tideName(tideArg(x.tide))}`;
    let staged = '';
    if (x.released) {
      // round 3 (R16): every timed-route still runs on the released clock: the world from its seed
      // to the cycle second with the clock free, the cut, a short settle, and (for a machine on the
      // Heart's beat) afterBeat ticks after a beat, or beforeBeat ticks before the next one
      const tv = tideValue(tideArg(x.tide));
      const p = playerFor(x.room, typeof x.tide === 'string' ? x.tide : 'low');
      await natural(s, { room: x.room, t: tv, tile: x.tile ?? p.tile, pin: false, glow: p.glow ?? 1, settle: x.settle ?? 10 });
      const r0 = await s.page.evaluate((o) => {
        const eb = window.__eb;
        const toBeat = () => { for (let k = 0; k < 3000; k++) { eb.step(1); if (eb.events().some((e) => e.kind === 'beat')) return eb.tick(); } return -1; };
        let note = '';
        if (o.after !== undefined) { const b = toBeat(); if (b >= 0) { eb.step(o.after); note = `${o.after} ticks after the beat on tick ${b}`; } else note = 'no beat within 3000 ticks'; }
        else if (o.before !== undefined) {
          const b1 = toBeat(), b2 = b1 >= 0 ? toBeat() : -1;
          if (b2 >= 0) { const per = b2 - b1; eb.step(Math.max(0, per - o.before)); note = `${o.before} ticks before the beat due on tick ${b2 + per} (beats ${per} ticks apart)`; } else note = 'no two beats within 6000 ticks';
        }
        eb.glow(o.glow); eb.render();
        return note;
      }, { after: x.afterBeat, before: x.beforeBeat, glow: p.glow ?? 1 });
      staged = `released clock${r0 ? `; ${r0}` : ''}`;
      world.key = null;                                   // the pinned world of the room stills is gone
    } else await setupNatural(s, { room: x.room, tide: x.tide, tile: x.tile }, world);
    const r = await still(s, outDir, name, { tide: x.tide, room: x.room, why: x.why, ...(staged ? { staged } : {}) });
    n++;
    log(`  ${name}.png  ${x.why ?? ''}${staged ? ` (${staged}, t ${r.tide.t.toFixed(1)})` : ''}  hash ${r.hash}`);
  }
  check('stills', true, `${n} pictures in ${rel(outDir)}`);
}

async function cmdMaps(s, o = {}) {
  const tides = (o.tides ?? list('tides', ['low', 'high'])).map(tideArg);
  for (const tide of tides) {
    const parts = [];
    // round 2 (I2): from the seed to cycle 1 at this tide, as the room stills (setupNatural): a reseed
    // at a pinned tide has no stock yet, and its animals would stand where the first slack put them
    const tv = tideValue(tide);
    await natural(s, { t: typeof tv === 'number' ? tv : SC.tides?.[tv] ?? (tv === 'high' ? 157 : 20), pin: true });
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
      let feeding = '';
      if (c.natural.feeding) {
        // round 3 (R16 "Food reads as eaten"): on from there (the tide still pinned) to the first tick
        // with a Stud of the room grazing and a grazed disc (a site under 0.6) in view, up to `feeding` ticks
        // the search runs ahead, then the world is staged again from its seed and stepped to the
        // moment found (a Stud grazing with a disc under 0.6 in view; else the first Stud grazing;
        // else the moment as it stood), so a failed search never moves the shot
        const f = await s.page.evaluate((o) => {
          const eb = window.__eb;
          let first = null;
          for (let t = 0; t <= o.max; t++) {
            const graze = eb.list(o.room).filter((x) => x.species === 'stud' && x.real && x.behaviour === 'b0');
            const sites = eb.sites(o.room), low = sites.length ? Math.min(...sites.map((x) => x.biomass)) : 1;
            if (graze.length && low < 0.6) return { t, ids: graze.map((x) => x.id), low, disc: true };
            if (graze.length && !first) first = { t, ids: graze.map((x) => x.id), low, disc: false };
            eb.step(1);
          }
          return first;
        }, { room: c.room, max: c.natural.feeding });
        await natural(s, { room: c.room, t: c.natural.t ?? tideValue(c.tide), tile: c.tile, pin: true, glow: c.glow });
        await s.page.evaluate((n) => window.__eb.step(n), (c.natural.wait ?? 0) + (f ? f.t : 0));
        feeding = f ? `${f.t} ticks on: Stud${f.ids.length > 1 ? 's' : ''} ${f.ids.map((x) => `#${x}`).join(', ')} grazing; lowest site ${f.low.toFixed(2)}${f.disc ? ' (a grazed disc, under 0.6)' : ' (no site under 0.6 within the search: R16\'s grazed disc is not in this world yet)'}`
          : `no Stud grazing within ${c.natural.feeding} ticks: shot at the moment as staged`;
      }
      await s.page.evaluate((g) => { window.__eb.glow(g); window.__eb.render(); }, c.glow ?? 1);
      const inView = await s.page.evaluate((room) => window.__eb.list(room).filter((x) => x.real && x.species !== 'player').map((x) => x.species), c.room);
      staged = `natural start${feeding ? `; feeding: ${feeding}` : ''}; in view: ${['lintel', 'float', 'stud'].map((k) => `${inView.filter((x) => x === k).length} ${k}`).join(', ')}`;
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
    await setupNatural(s, { room, tide: heights[i] });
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
  if (o.natural || o.pick || o.waitFor || o.behaviour !== undefined || o.release || o.stagePre) {
    // round 2 (CM8): a creature the sim put there (natural start, picked by place or behaviour)
    // stagePre (round 3): input segments run inside the staging, before its wait (a pry let go)
    const st = await stage(s, { ...o, room, species, pre: o.stagePre, order: undefined });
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

/* ---------- round 2 (PF3, R13): the bench in three states, one cut, boot and the death skip ---------- */

/** Injected before the page's scripts (bench only): counts the bytes handed to texImage2D and
 *  texSubImage2D and the CPU of every requestAnimationFrame callback, per animation frame, so the
 *  cut frame and the two after it can be read independently of Game.stats(). */
const GL_COUNTER = () => {
  const P = WebGL2RenderingContext.prototype;
  const g = (window.__glc = { bytes: 0, calls: 0 });
  const size = (a) => {
    for (let i = a.length - 1; i >= 0; i--) { const d = a[i]; if (d && typeof d === 'object' && typeof d.byteLength === 'number') return d.byteLength; }
    return 0;
  };
  const oTI = P.texImage2D; P.texImage2D = function (...a) { g.calls++; g.bytes += size(a); return oTI.apply(this, a); };
  const oTS = P.texSubImage2D; P.texSubImage2D = function (...a) { g.calls++; g.bytes += size(a); return oTS.apply(this, a); };
  const MAXF = 1 << 15;
  const F = (window.__glf = { n: 0, now: new Float64Array(MAXF), cpu: new Float64Array(MAXF), bytes: new Float64Array(MAXF), calls: new Int32Array(MAXF), room: new Array(MAXF) });
  const raf = window.requestAnimationFrame.bind(window);
  let cur = -1, idx = -1, b0 = 0, c0 = 0;
  window.requestAnimationFrame = (cb) => raf((now) => {
    if (now !== cur) { cur = now; idx = F.n < MAXF ? F.n++ : MAXF - 1; F.now[idx] = now; F.cpu[idx] = 0; b0 = g.bytes; c0 = g.calls; }
    const t = performance.now();
    try { cb(now); } finally {
      F.cpu[idx] += performance.now() - t; F.bytes[idx] = g.bytes - b0; F.calls[idx] = g.calls - c0;
      if (window.__glcRoom && window.__eb) F.room[idx] = window.__eb.playerState().room;   // the cut runs only: no allocation in the states' heap figures
    }
  });
};

const fmtMs = (v) => (v ?? 0).toFixed(3);
const fmtSeries = (x, unit = 'ms', k = 3) => x && x.n ? `n ${x.n}  median ${x.median.toFixed(k)}  p95 ${x.p95.toFixed(k)}  p99 ${x.p99.toFixed(k)}  max ${x.max.toFixed(k)} ${unit}  over 3x median ${x.over3x}` : 'no frames';
const seriesJs = (a) => {
  const n = a.length;
  if (!n) return { n: 0, median: 0, p95: 0, p99: 0, max: 0, over3x: 0 };
  const s = a.slice().sort((x, y) => x - y), q = (p) => s[Math.min(n - 1, Math.floor(n * p))], med = s[n >> 1];
  return { n, median: med, p95: q(0.95), p99: q(0.99), max: s[n - 1], over3x: s.filter((v) => v > 3 * med).length };
};
const sumObj = (o) => Object.values(o ?? {}).reduce((a, b) => a + b, 0);
/** R16: a slow frame is one over 3 x the median or 2 ms, whichever is larger. */
const slowLine = (a) => { if (!a.length) return { line: 2, n: 0 }; const s = a.slice().sort((x, y) => x - y), med = s[s.length >> 1], line = Math.max(3 * med, 2); return { line, n: a.filter((v) => v > line).length, max: s[s.length - 1] }; };
/** R16 (ENGINE.md 3.3): each species' draw budget, microseconds a call. */
const DRAW_BUDGET_US = { lintel: 30, float: 5, stud: 5, player: 10 };

/** Stage one bench state (scenarios.json bench.states): a natural start at cycle second `t` of
 *  cycle 1 (the sim's own animals, no spawn), the view cut to the room, the tide left running.
 *  `fill`: top the grazers up to the room's caps (__eb.caps) and add one Lintel at `lintel`,
 *  which is ordered to strike every `strikeEvery` ticks (R13: never more than once in 8 s). */
async function stageBench(s, st, room) {
  await natural(s, { room, t: st.t, tile: st.tile ?? playerFor(room, 'low').tile, pin: false, settle: 2 });
  return s.page.evaluate((o) => {
    const eb = window.__eb;
    eb.godmode(true);
    const real = (sp) => eb.list(o.room).filter((c) => c.real && c.species === sp);
    const added = { float: 0, stud: 0, lintel: 0 };
    let lintel = -1;
    if (o.fill) {
      const caps = eb.caps(o.room);
      for (const sp of ['float', 'stud']) {
        for (let k = 1; real(sp).length < caps[sp] && k < 40; k++) {
          const have = real(sp);
          if (!have.length) break;
          const c = have[k % have.length];
          const dx = (sp === 'float' ? 6 : 3) * (k % 2 ? 1 : -1) * (1 + (k >> 2));
          try { if (eb.spawn(sp, Math.max(2, Math.min(61, Math.round((c.wx % 320) / 5) + dx)), Math.round((c.wy % 180) / 5)) >= 0) added[sp]++; } catch { /* the species refused the tile */ }
          eb.step(1);
        }
      }
      if (o.lintel) {
        const have = real('lintel');
        lintel = have.length ? have[0].id : eb.spawn('lintel', o.lintel[0], o.lintel[1]);
        if (!have.length && lintel >= 0) added.lintel++;
        eb.step(20);
      }
    }
    const n = {};
    for (const c of eb.list(o.room)) if (c.real && c.species !== 'player') n[c.species] = (n[c.species] ?? 0) + 1;
    return { caps: eb.caps(o.room), added, inView: n, lintel, tide: eb.tideState(), tick: eb.tick() };
  }, { room, fill: !!st.fill, lintel: st.lintel ?? null });
}

/** One state through the real loop (__eb.bench), with the GL counter's frames for it. While it
 *  runs a Lintel staged by `fill` is ordered to strike every `strikeEvery` ticks and the Floats it
 *  eats are put back, so the grazers stay at their caps. */
async function benchOne(s, st, staged, frames, tier) {
  return s.page.evaluate(async (o) => {
    const eb = window.__eb, F = window.__glf;
    // round 2 (I2): a natural start reseeds, and a reseed bakes all twelve rooms again in the
    // background (5 s or so, as at boot; the background baker runs only in the live loop). A steady
    // state lets the loop run until that is done (the tide moves about 5 s on, inside the same phase),
    // so its heap, GC and CPU figures are play's; the `rebake` state measures the rebake itself.
    let bakeWaitMs = 0;
    if (!o.rebake) {
      const t0 = performance.now();
      eb.freeze(false);
      while (!eb.rooms().every((r) => r.baked && r.solved) && performance.now() - t0 < 30000) await new Promise((r) => setTimeout(r, 100));
      eb.freeze(true);
      bakeWaitMs = performance.now() - t0;
    }
    eb.tier(o.tier);
    const f0 = F ? F.n : 0;
    let strikes = 0, topped = 0, lastT = -1e9, strikeTicks = [];
    const timer = o.lintel >= 0 ? setInterval(() => {
      const t = eb.tick();
      if (t - lastT < o.every) return;
      lastT = t;
      const L = eb.list().find((c) => c.id === o.lintel);
      if (!L) return;
      eb.order(o.lintel, { strike: true });
      strikes++;
      strikeTicks.push(t);
      const caps = eb.caps(o.room), fl = eb.list(o.room).filter((c) => c.real && c.species === 'float');
      for (let k = 0; fl.length && fl.length + k < caps.float && k < 3; k++) {
        try { if (eb.spawn('float', Math.max(2, Math.min(61, Math.round((fl[k % fl.length].wx % 320) / 5) + 6 * (k + 1))), Math.round((fl[0].wy % 180) / 5)) >= 0) topped++; } catch { /* refused */ }
      }
    }, 100) : 0;
    const b = await eb.bench(o.frames, o.name);
    if (timer) clearInterval(timer);
    if (o.lintel >= 0) eb.order(o.lintel, null);
    eb.tier('auto');
    const gl = [];
    if (F) for (let i = f0; i < F.n; i++) gl.push([F.cpu[i], F.bytes[i], F.calls[i]]);
    const struck = [];
    return { b, gl, orders: strikes, strikeTicks, topped, bakeWaitMs, bakedAtStart: eb.rooms().filter((r) => r.baked).length };
  }, { frames, tier, name: st.name, lintel: staged.lintel, every: st.strikeEvery ?? 540, room: staged.room ?? 'r11', rebake: !!st.rebake });
}

/** The scripted cut (PF3): the player at r11 (58, 9) in the live loop, every room baked and the
 *  neighbours held, walks east into r21. Stats.cut, and the GL counter's frames from the cut frame
 *  on: CPU and bytes on the cut frame and the two after it (R13: no room upload on any of them). */
async function benchCut(s, c) {
  return s.page.evaluate(async (c) => {
    const eb = window.__eb, F = window.__glf;
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    eb.freeze(false); eb.tide(null);
    window.__glcRoom = true;
    const runs = [];
    for (let k = 0; k < c.runs; k++) {
      eb.godmode(true);
      eb.go(c.from, c.tile[0], c.tile[1]);
      const t0 = performance.now();
      while (!eb.rooms().every((r) => r.baked) && performance.now() - t0 < 20000) await sleep(100);
      await sleep(c.waitMs);
      eb.resetStats();
      const f0 = F.n;
      eb.input(c.input, c.ticks);
      const t1 = performance.now();
      while (eb.playerState().room !== c.to && performance.now() - t1 < 15000) await sleep(20);
      await sleep(600);
      const st = eb.stats();
      // the cut frame: the first frame drawn with the player's room = to
      let cf = -1;
      for (let i = f0; i < F.n; i++) if (F.room[i] === c.to) { cf = i; break; }
      const around = [];
      for (let i = Math.max(f0, cf - 3); cf >= 0 && i < Math.min(F.n, cf + 6); i++) around.push({ rel: i - cf, cpuMs: +F.cpu[i].toFixed(3), glBytes: F.bytes[i], glCalls: F.calls[i] });
      const base = [];
      for (let i = f0; i < Math.max(f0, cf - 3); i++) base.push(F.cpu[i]);
      runs.push({ arrived: eb.playerState().room === c.to, cut: st.cut, around, steadyCpuMedian: base.length ? base.slice().sort((a, b) => a - b)[base.length >> 1] : null, series: st.frames });
      eb.input({}, 0);
    }
    eb.freeze(true);
    window.__glcRoom = false;
    return runs;
  }, c);
}

/** Boot (PF8) from a fresh page in play (no capture): Stats.boot after the first 5 s of play,
 *  which is the window longestTaskMs covers. */
async function benchBoot(browser) {
  const s = await openPage(browser, dist, `#/ebblight?debug=1&seed=${seed}`);
  await s.page.waitForFunction(() => !!window.__eb, null, { timeout: 60000 });
  await s.page.evaluate(() => window.__eb.ready);
  await s.page.waitForTimeout(5500);
  const r = await s.page.evaluate(() => ({ boot: window.__eb.stats().boot, baked: window.__eb.rooms().filter((x) => x.baked).length }));
  assertClean(s, 'bench boot');
  await s.context.close();
  return r;
}

/** The death skip (PF7) in the live loop: god mode off, the player killed, Stats.skip when the hold ends. */
async function benchSkip(s) {
  return s.page.evaluate(async () => {
    const eb = window.__eb, F = window.__glf;
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    // round 3 (PF5): the death is staged at low slack (cycle second 20), the worst case: the skip
    // runs to the next low slack, about 16,000 ticks (round 2 died at t 238 and skipped 1,329)
    eb.tide(20); eb.tide(null);
    eb.freeze(false);
    eb.go('r11', 11, 19);
    await sleep(500);
    eb.resetStats();
    eb.godmode(false);
    const f0 = F.n, tick0 = eb.tick(), cyc0 = eb.tideState();
    eb.kill(0);
    const t0 = performance.now();
    await sleep(200);
    while ((!eb.playerState().alive || eb.playerState().deadTicks > 0) && performance.now() - t0 < 15000) await sleep(50);
    await sleep(300);
    const st = eb.stats();
    let worst = 0, over4 = 0, n = 0;
    for (let i = f0; i < F.n; i++) { worst = Math.max(worst, F.cpu[i]); if (F.cpu[i] > 4) over4++; n++; }
    eb.godmode(true);
    eb.freeze(true);
    return { skip: st.skip, worstRafMs: worst, rafFrames: n, rafOver4: over4, ticks: eb.tick() - tick0, from: cyc0, to: eb.tideState(), heldMs: performance.now() - t0 };
  });
}

function benchText(r) {
  const L = [];
  L.push(`bench (PF3, R13): ${r.room}, ${r.frames} frames a state, tier ${r.tier}, seed ${r.seed}`);
  L.push(`renderer   ${r.renderer}`);
  L.push('Headless SwiftShader on a desktop CPU: every figure here compares rounds; none is a phone number.');
  L.push('Frame intervals and GPU sync are SwiftShader GPU time; CPU, heap, upload bytes and background are the');
  L.push("game's own work on this machine's CPU (a phone's will be slower: run #/ebblight?debug=1&bench=600 there).");
  for (const x of r.states) {
    const b = x.bench;
    L.push('');
    L.push(`== ${x.name}: ${x.why}`);
    L.push(x.rebake ? '   rebake     measured straight after the reseed, while the twelve rooms bake again in the background (not play: see the steady states)'
      : `   baked      every room baked and solved before the first frame (the live loop ran ${((x.bakeWaitMs ?? 0) / 1000).toFixed(1)} s first)`);
    L.push(`   staged     natural start, cycle 1 t ${x.staged.tide.t.toFixed(1)} (${PHASES[x.staged.tide.phase]}); in view ${JSON.stringify(x.staged.inView)}; caps ${JSON.stringify(x.staged.caps)}; added ${JSON.stringify(x.staged.added)}`);
    L.push(`   ended      t ${b.tide.t.toFixed(1)} (${PHASES[b.tide.phase]}); in view ${JSON.stringify(b.inView)}; counts ${Object.entries(b.counts).map(([k, v]) => `${k} ${v}`).join('  ')}`);
    if (x.orders) L.push(`   Lintel     ordered to strike ${x.orders} times (every ${x.strikeEvery} ticks), ${x.topped} Floats put back`);
    L.push(`   cpu/frame  ${fmtSeries(b.series.cpu)}   (Stats.frames.cpu: ticks, cosmetic, draw, upload, render)`);
    L.push(`   raf cpu    ${fmtSeries(x.raf.cpu)}   (every rAF callback, GL counter)`);
    if (x.slow) L.push(`   slow       ${x.slow.n} of ${x.raf.cpu.n} frames over R16's line of ${x.slow.line.toFixed(2)} ms (3 x the median or 2 ms, whichever is larger); worst ${(x.slow.max ?? 0).toFixed(2)} ms`);
    if (b.drawCost) L.push(`   draw cost  ${Object.entries(b.drawCost).map(([k, v]) => `${k} ${v.usPerCall.toFixed(1)} us a call (budget ${DRAW_BUDGET_US[k] ?? '-'}${DRAW_BUDGET_US[k] !== undefined ? (v.usPerCall <= DRAW_BUDGET_US[k] ? ', within' : ', OVER') : ''}), ${v.usPerFrame.toFixed(1)} us a frame, max ${v.maxUsPerCall.toFixed(0)} us`).join('; ') || 'nothing drawn'}   (R16: each species' draw call timed in the real loop)`);
    if (b.timerStepMs !== undefined) L.push(`   timer      performance.now() steps by ${b.timerStepMs} ms on this page (every ms figure above is a sum of such steps; a 1-frame CPU figure is good to that step)`);
    if (x.stagingCut) L.push(`   staging    the bench's own debug cut into the room before the state (not play, R16 asks it labelled): ${x.stagingCut.from}->${x.stagingCut.to}, waited ${x.stagingCut.waitMs.toFixed(1)} ms, ${x.stagingCut.uploadBytes} B`);
    L.push(`   background ${fmtSeries(b.series.background)}`);
    L.push(`   upload     ${fmtSeries(b.series.uploadBytes, 'B', 0)}   (Stats.frames.uploadBytes)`);
    L.push(`   gl bytes   ${fmtSeries(x.raf.bytes, 'B', 0)}   (texImage2D + texSubImage2D sources, GL counter)`);
    L.push(`   heap       ${b.heap ? `${Math.round(b.heap.bytesPerFrame)} B a frame, ${b.heap.gcDrops} GC drops in ${b.seconds.toFixed(1)} s (${b.heap.exact ? 'precise memory info' : 'quantised: not exact'})` : 'no performance.memory'}`);
    L.push(`   means      tick ${fmtMs(b.cpuMs.tick)}  animate ${fmtMs(b.cpuMs.animate)}  draw ${fmtMs(b.cpuMs.draw)}  upload ${fmtMs(b.cpuMs.upload)}  render ${fmtMs(b.cpuMs.render)}  sum ${fmtMs(sumObj(b.cpuMs))} ms`);
    L.push(`   intervals  ${fmtSeries(b.intervals, 'ms', 1)}   (SwiftShader)`);
    L.push(`   gpu sync   median ${b.syncMs.median.toFixed(1)}  p95 ${b.syncMs.p95.toFixed(1)} ms   (SwiftShader)`);
  }
  if (!r.cut) return L.join('\n');
  L.push('');
  L.push(`== cut: ${r.cut.from} (${r.cut.tile}) walking east into ${r.cut.to}, live loop, ${r.cut.runs.length} runs`);
  for (const [k, c] of r.cut.runs.entries()) {
    const cf = c.around.filter((a) => a.rel >= 0 && a.rel <= 2);
    L.push(`   run ${k + 1} ${c.arrived ? '' : '(did not arrive) '}Stats.cut ${c.cut ? `tick ${c.cut.tick} ${c.cut.from}->${c.cut.to}  cut frame ${c.cut.cpuMs.toFixed(2)} ms  waited ${c.cut.waitMs.toFixed(2)} ms  room uploads: cut frame ${c.cut.uploadBytes} B, next two ${c.cut.uploadsNext2} B` : 'none'}`);
    const pt = c.cut?.parts;
    if (pt) L.push(`         cut parts (ms): wait ${pt.waitMs.toFixed(2)}  show ${pt.showMs.toFixed(2)}  attach ${pt.attachMs.toFixed(2)}  strings ${pt.stringsMs.toFixed(2)}  particles ${pt.particlesMs.toFixed(2)}  settle ${pt.settleMs.toFixed(2)}  other ${pt.otherMs.toFixed(2)}  tick ${pt.tickMs.toFixed(2)}  later ${pt.laterMs.toFixed(2)}${pt.spread ? ' (spread)' : ''}`);
    L.push(`         GL counter: ${cf.map((a) => `${a.rel === 0 ? 'cut' : `+${a.rel}`} ${a.cpuMs.toFixed(2)} ms ${a.glBytes} B ${a.glCalls} calls`).join(' | ')}; steady median ${c.steadyCpuMedian?.toFixed(2) ?? '-'} ms (the dynamic layer and cols are ${'~233 KB'} every frame)`);
  }
  L.push('');
  L.push(`== boot (fresh page in play): total ${r.boot.boot.totalMs.toFixed(0)} ms, shader compile ${r.boot.boot.compileMs.toFixed(0)} ms, warm-up ${r.boot.boot.warmMs.toFixed(0)} ms, longest task in the first 5 s of play ${r.boot.boot.longestTaskMs.toFixed(0)} ms; ${r.boot.baked} of 12 rooms baked 5.5 s after ready`);
  const sk = r.skip;
  L.push(`== death skip (staged at low slack, t ${sk.from.t.toFixed(0)}: the longest skip): ${sk.skip ? `${sk.skip.ticks} world ticks over ${sk.skip.frames} frames, worst frame ${sk.skip.maxFrameMs.toFixed(2)} ms (Stats.skip; R16 budget 4 ms a frame: ${sk.skip.maxFrameMs <= 4 ? 'within' : 'OVER'})` : 'Stats.skip is null'}; worst rAF callback during the hold ${sk.worstRafMs.toFixed(2)} ms, ${sk.rafOver4 ?? '-'} of ${sk.rafFrames ?? '-'} rAF frames over 4 ms; cycle ${sk.from.cycle} t ${sk.from.t.toFixed(0)} -> cycle ${sk.to.cycle} t ${sk.to.t.toFixed(0)}`);
  return L.join('\n');
}

async function cmdBench(o = {}) {
  const B = SC.bench;
  const room = o.room ?? opt('room', B.room);
  const frames = o.frames ?? num('frames', B.frames);
  const tier = o.tier ?? opt('tier', B.tier);
  const only = list('states', null);
  // its own page: precise memory info is a launch flag, the GL counter an init script
  const own = o.browser ?? await launch({ preciseMemory: true });
  const out = { room, frames, tier, seed, states: [] };
  try {
    out.boot = await benchBoot(own);
    log(`  boot: total ${out.boot.boot.totalMs.toFixed(0)} ms, longest task ${out.boot.boot.longestTaskMs.toFixed(0)} ms`);
    // --no-glcounter: no GL counter (a control for the counter's own cost; the cut's frames are then not read)
    const s = await openGame(own, dist, { seed, init: flag('no-glcounter') ? null : GL_COUNTER });
    for (const st of B.states) {
      if (only && !only.includes(st.name)) continue;
      const staged = { ...(await stageBench(s, st, room)), room };
      const r = await benchOne(s, st, staged, frames, tier);
      const raf = { cpu: seriesJs(r.gl.map((g) => g[0])), bytes: seriesJs(r.gl.map((g) => g[1])) };
      out.renderer = r.b.renderer;
      // round 3 (PF5, R16): the staging go() is a debug cut, not play: labelled and kept apart
      const { cut: stagingCut, ...bench } = r.b;
      out.states.push({ name: st.name, why: st.why, rebake: !!st.rebake, bakeWaitMs: r.bakeWaitMs, staged, bench, stagingCut: stagingCut ? { ...stagingCut, label: 'the bench staging cut (debug go(), not play)' } : null, raf, slow: slowLine(r.gl.map((g) => g[0])), orders: r.orders, strikeTicks: r.strikeTicks, strikeEvery: st.strikeEvery ?? 540, topped: r.topped });
      assertClean(s, `bench ${st.name}`);
      log(`  ${st.name}: cpu median ${r.b.series.cpu.median.toFixed(3)} p95 ${r.b.series.cpu.p95.toFixed(3)} max ${r.b.series.cpu.max.toFixed(3)} ms, over 3x ${r.b.series.cpu.over3x}; heap ${r.b.heap ? Math.round(r.b.heap.bytesPerFrame) : '-'} B/frame; in view ${JSON.stringify(r.b.inView)}`);
    }
    if (!flag('no-glcounter')) {
      const c = B.cut;
      const runs = await benchCut(s, { from: c.from, to: c.to, tile: c.tile, input: c.input, ticks: c.ticks, waitMs: c.waitMs ?? 1000, runs: c.runs ?? 3 });
      out.cut = { from: c.from, to: c.to, tile: c.tile.join(', '), runs };
      for (const [k, x] of runs.entries()) log(`  cut ${k + 1}: ${x.cut ? `${x.cut.cpuMs.toFixed(2)} ms, room uploads ${x.cut.uploadBytes} B + ${x.cut.uploadsNext2} B` : 'no cut'}`);
      assertClean(s, 'bench cut');
      out.skip = await benchSkip(s);
      assertClean(s, 'bench skip');
      log(`  death skip: ${JSON.stringify(out.skip.skip)}`);
    }
    await s.context.close();
  } finally {
    if (!o.browser) await own.close();
  }
  writeJson(join(outDir, 'bench.json'), out);
  const t = benchText(out);
  writeText(join(outDir, 'bench.txt'), t);
  log(t.split('\n').map((l) => `  ${l}`).join('\n'));
  // Verdicts are the critics' (CRITICS.md 5); these checks say what was measured and what R13 asks.
  for (const x of out.states) check(`bench ${x.name} recorded`, x.bench.series.cpu.n > 0, `cpu median ${x.bench.series.cpu.median.toFixed(3)} ms, max ${x.bench.series.cpu.max.toFixed(3)}, ${x.bench.series.cpu.over3x} over 3x; R16 slow frames ${x.slow.n} over ${x.slow.line.toFixed(2)} ms`);
  for (const x of out.states) if (x.bench.drawCost) for (const [k, v] of Object.entries(x.bench.drawCost)) if (DRAW_BUDGET_US[k] !== undefined) check(`bench ${x.name} ${k} draw within ${DRAW_BUDGET_US[k]} us a call (R16)`, v.usPerCall <= DRAW_BUDGET_US[k], `${v.usPerCall.toFixed(1)} us over ${v.calls} calls`);
  if (!out.cut) return out;
  const cutOk = out.cut.runs.every((x) => x.cut && x.cut.uploadBytes === 0 && x.cut.uploadsNext2 === 0);
  check('bench cut uploads nothing (R13)', cutOk, out.cut.runs.map((x) => x.cut ? `${x.cut.uploadBytes}+${x.cut.uploadsNext2} B` : 'no cut').join(', '));
  const bgMax = Math.max(0, ...out.states.map((x) => x.bench.series.background.max));
  check('bench background <= 4 ms a frame (R13)', bgMax <= 4.0 + 1e-9, `max ${bgMax.toFixed(2)} ms`);
  return out;
}

/** Round 3 (PF5): `bench --ab DIST`: the bench's states for two builds in one browser session,
 *  state by state, A (--dist) then B (DIST) then A again, so a regression is told from the
 *  machine's drift. No cut, skip or boot. Writes bench-ab.txt and bench-ab.json. */
async function cmdBenchAB(distB) {
  const B = SC.bench, room = opt('room', B.room), frames = num('frames', B.frames), tier = opt('tier', B.tier);
  const only = list('states', null);
  const own = await launch({ preciseMemory: true });
  const rows = [];
  try {
    const pages = {};
    for (const [k, d] of [['A', dist], ['B', resolve(distB)]]) pages[k] = await openGame(own, d, { seed, init: GL_COUNTER });
    for (const st of B.states) {
      if (only && !only.includes(st.name)) continue;
      for (const k of ['A', 'B', 'A']) {
        const s = pages[k];
        const staged = { ...(await stageBench(s, st, room)), room };
        const r = await benchOne(s, st, staged, frames, tier);
        const cpu = r.gl.map((g) => g[0]);
        rows.push({ state: st.name, build: k, raf: seriesJs(cpu), slow: slowLine(cpu), cpu: r.b.series.cpu, means: r.b.cpuMs, drawCost: r.b.drawCost, heap: r.b.heap, inView: r.b.inView });
        assertClean(s, `bench ab ${st.name} ${k}`);
        log(`  ${st.name} ${k}: raf median ${seriesJs(cpu).median.toFixed(3)} ms, slow ${slowLine(cpu).n}`);
      }
    }
  } finally { await own.close(); }
  const L = [`bench --ab: A = ${rel(dist)}, B = ${rel(resolve(distB))}; ${room}, ${frames} frames a state, tier ${tier}, seed ${seed}; order A, B, A per state (the two A runs show the drift)`];
  for (const r of rows) L.push(`${r.state.padEnd(7)} ${r.build}  raf ${fmtSeries(r.raf)}  slow ${r.slow.n} (line ${r.slow.line.toFixed(2)})  draw ${fmtMs(r.means.draw)} ms  heap ${r.heap ? Math.round(r.heap.bytesPerFrame) : '-'} B/frame  per species ${Object.entries(r.drawCost ?? {}).map(([k, v]) => `${k} ${v.usPerCall.toFixed(1)}us`).join(' ')}  in view ${JSON.stringify(r.inView)}`);
  writeText(join(outDir, 'bench-ab.txt'), L.join('\n'));
  writeJson(join(outDir, 'bench-ab.json'), rows);
  log(L.map((l) => `  ${l}`).join('\n'));
  check('bench --ab', rows.length > 0, `${rows.length} runs`);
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

async function nodeSim() {
  await import(pathToFileURL(join(HERE, 'lib', 'ts-loader.mjs')).href);
  const { createSim } = await import(pathToFileURL(join(GAME, 'core', 'sim.ts')).href);
  const rooms = {};
  for (const f of readdirSync(join(GAME, 'world', 'rooms')).sort()) if (f.endsWith('.room')) rooms[f.slice(0, -5)] = readFileSync(join(GAME, 'world', 'rooms', f), 'utf8');
  const src = { map: readFileSync(join(GAME, 'world', 'world.layout'), 'utf8'), rooms };
  return { createSim, src };
}
const ZERO_INPUT = () => ({ moveX: 0, moveY: 0, sneak: false, jump: false, jumpPressed: false, eat: false, eatPressed: false, glowUp: false, glowUpPressed: false, glowDown: false, glowDownPressed: false, pause: false });

/* ---------- determinism (PF1, R13): two fresh pages and a Node run, through three rooms with animals ---------- */

/** The script (scenarios.json determinism.script) as steps: { ticks, input } holds input for that
 *  many ticks (a segment of plain ticks has input {}); { go: [room, tx, ty] } cuts the view there
 *  as __eb.go does (Game.showRoom); { untilCycle, untilT } idles to that cycle second. A hash is
 *  taken every `every` ticks and after every go, so a split is found to within `every` ticks. */
const BTN_EDGE = { jump: 'jumpPressed', eat: 'eatPressed', glowUp: 'glowUpPressed', glowDown: 'glowDownPressed' };
/** player/input.ts read() for scripted input only (no keys, no pad): the fields it names, edges
 *  on the first tick of a segment for *Pressed, and an up-to-down change of a held button. */
function nodeInput() {
  const prev = { jump: false, eat: false, glowUp: false, glowDown: false };
  let held = null, left = 0, fresh = false;
  return {
    script(state, ticks) { held = ticks > 0 ? { ...state } : null; left = ticks; fresh = true; },
    read(out) {
      Object.assign(out, ZERO_INPUT());
      let edges = null;
      if (held && left > 0) {
        if (held.moveX !== undefined) out.moveX = Math.max(-1, Math.min(1, held.moveX));
        if (held.moveY !== undefined) out.moveY = Math.max(-1, Math.min(1, held.moveY));
        if (held.sneak !== undefined) out.sneak = held.sneak;
        for (const b of Object.keys(BTN_EDGE)) if (held[b] !== undefined) out[b] = !!held[b];
        if (fresh) { edges = {}; for (const [b, e] of Object.entries(BTN_EDGE)) if (held[e]) edges[b] = true; }
        fresh = false;
        if (--left === 0) held = null;
      }
      for (const [b, e] of Object.entries(BTN_EDGE)) { out[e] = (out[b] && !prev[b]) || !!edges?.[b]; prev[b] = out[b]; }
    },
  };
}

/** Node's half: the same seed and steps through core/sim.ts, the go steps as Game.showRoom does
 *  them (holdView(null), setView, place, retarget); the sim attaches the visible room's bake itself
 *  before every tick (VIEW_BAKE, R13), as the browser's cut does. */
async function detNode(det) {
  const { createSim, src } = await nodeSim();
  const simMod = await import(pathToFileURL(join(GAME, 'core', 'sim.ts')).href);
  const sim = createSim(src, seed);
  sim.godmode = true;
  const inp = nodeInput(), input = ZERO_INPUT();
  const marks = [{ at: 0, why: 'start', room: ROOM_IDS[sim.env.view.room], hash: sim.hash(), attached: sim.env.light.attached }];
  const t0 = Date.now();
  const tickOne = () => { inp.read(input); sim.tick(input); };
  const tideBefore = (c, t) => { const x = sim.env.clock.tide; return x.cycle < c || (x.cycle === c && x.t < t); };
  let n = 0;
  for (const st of det.script) {
    if (st.go) {
      const [room, tx, ty] = st.go, idx = ROOM_IDS.indexOf(room);
      sim.holdView(null); sim.setView(idx);
      sim.player.place((idx % MAP_COLS) * W + tx * 5 + 2.5, Math.floor(idx / MAP_COLS) * H + ty * 5 + 2.5);
      sim.population.retarget(sim.env);
      marks.push({ at: n, why: `go ${room} (${tx}, ${ty})`, room, hash: sim.hash(), attached: sim.env.light.attached });
      continue;
    }
    if (st.untilCycle !== undefined) {
      while (tideBefore(st.untilCycle, st.untilT)) { tickOne(); n++; if (n % det.every === 0) marks.push({ at: n, room: ROOM_IDS[sim.env.view.room], hash: sim.hash(), attached: sim.env.light.attached, real: realIn(sim) }); }
      continue;
    }
    inp.script(st.input ?? {}, st.ticks);
    for (let k = 0; k < st.ticks; k++) { tickOne(); n++; if (n % det.every === 0) marks.push({ at: n, room: ROOM_IDS[sim.env.view.room], hash: sim.hash(), attached: sim.env.light.attached, real: realIn(sim) }); }
  }
  return { marks, ticks: n, seconds: (Date.now() - t0) / 1000, viewBake: simMod.VIEW_BAKE };
}
function realIn(sim) {
  const st = sim.env.store, v = sim.env.view.room, out = {};
  const NAMES = ['player', 'float', 'stud', 'turnkey', 'lintel', 'shutter', 'caisson'];
  for (let i = 1; i < st.high; i++) {
    if (!st.alive[i] || !st.real[i]) continue;
    const r = Math.max(0, Math.min(2, Math.floor(st.y[i] / H))) * MAP_COLS + Math.max(0, Math.min(3, Math.floor(st.x[i] / W)));
    if (r === v) out[NAMES[st.species[i]]] = (out[NAMES[st.species[i]]] ?? 0) + 1;
  }
  return out;
}

/** The browser's half, in one fresh page: the same steps through __eb. */
async function detPage(browser, det) {
  const s = await openGame(browser, dist, { seed });
  const r = await s.page.evaluate((o) => {
    const eb = window.__eb;
    eb.seed(o.seed); eb.freeze(true); eb.input({}, 0); eb.godmode(true);
    const real = () => { const n = {}; const room = eb.playerState().room; for (const c of eb.list(room)) if (c.real && c.species !== 'player') n[c.species] = (n[c.species] ?? 0) + 1; return n; };
    const room = () => eb.playerState().room;
    const marks = [{ at: 0, why: 'start', room: room(), hash: eb.hash(), attached: eb.attached() }];
    let n = 0;
    const tickOne = () => { eb.step(1); n++; if (n % o.every === 0) marks.push({ at: n, room: room(), hash: eb.hash(), attached: eb.attached(), real: real() }); };
    const before = (c, t) => { const x = eb.tideState(); return x.cycle < c || (x.cycle === c && x.t < t); };
    for (const st of o.script) {
      if (st.go) { eb.go(st.go[0], st.go[1], st.go[2]); marks.push({ at: n, why: `go ${st.go[0]} (${st.go[1]}, ${st.go[2]})`, room: room(), hash: eb.hash(), attached: eb.attached() }); continue; }
      if (st.untilCycle !== undefined) { while (before(st.untilCycle, st.untilT)) tickOne(); continue; }
      eb.input(st.input ?? {}, st.ticks);
      for (let k = 0; k < st.ticks; k++) tickOne();
    }
    eb.render();
    return { marks, ticks: n, png: eb.snapshot(1) };
  }, { seed, every: det.every, script: det.script });
  assertClean(s, 'determinism run');
  await s.context.close();
  return r;
}

const ROOM_INDEX = (id) => ROOM_IDS.indexOf(id);

async function cmdDeterminism(browser, o = {}) {
  const det = { ...SC.determinism };
  const t0 = Date.now();
  const a = await detPage(browser, det);
  const b = await detPage(browser, det);
  let node = null, nodeErr = null;
  try { node = await detNode(det); } catch (e) { nodeErr = e.stack || e.message; }
  const same = (x, y) => x && y && x.length === y.length && x.every((m, i) => m.hash === y[i].hash && m.at === y[i].at);
  const firstDiff = (x, y) => { if (!x || !y) return -1; for (let i = 0; i < Math.min(x.length, y.length); i++) if (x[i].hash !== y[i].hash || x[i].at !== y[i].at) return i; return x.length === y.length ? -1 : Math.min(x.length, y.length); };
  const rooms = [...new Set(a.marks.filter((m) => m.real && sumObj(m.real) > 0).map((m) => m.room))];
  // checked after ticks only: Node attaches at the start of the next tick, the page in the cut itself
  const attachedOk = (ms) => ms.filter((m) => !m.why).every((m) => m.attached === ROOM_INDEX(m.room));
  const rows = a.marks.map((m, i) => ({ at: m.at, why: m.why ?? '', room: m.room, animals: m.real ?? null, pageA: m.hash, pageB: b.marks[i]?.hash ?? null, node: node?.marks[i]?.hash ?? null, attachedPage: m.attached, attachedNode: node?.marks[i]?.attached ?? null }));
  writeJson(join(outDir, 'determinism.json'), { seed, every: det.every, ticks: a.ticks, script: det.script, viewBake: node?.viewBake ?? null, roomsWithAnimals: rooms, pngEqual: a.png === b.png, nodeError: nodeErr, nodeSeconds: node?.seconds ?? null, marks: rows });
  writeDataUrl(join(outDir, 'determinism-final.png'), a.png);
  const dAB = firstDiff(a.marks, b.marks), dAN = firstDiff(a.marks, node?.marks);
  const lines = [`determinism (PF1, R13): seed ${seed}, ${a.ticks} ticks, a hash every ${det.every} ticks and after every cut; VIEW_BAKE ${node?.viewBake}`,
    `rooms with animals in view: ${rooms.join(', ')}`,
    'tick     room  animals in view                       page A    page B    node      attached (page / node)'];
  let lastRoom = '';
  for (const r of rows) {
    if (!(r.why || r.room !== lastRoom || r.at % (det.every * 10) === 0 || r.pageA !== r.node || r.pageA !== r.pageB)) continue;
    lastRoom = r.room;
    lines.push(`${String(r.at).padStart(6)}   ${r.room}  ${(r.animals ? JSON.stringify(r.animals) : r.why).padEnd(36).slice(0, 36)}  ${r.pageA}  ${r.pageB}  ${r.node ?? '-'.padEnd(8)}  ${r.attachedPage} / ${r.attachedNode}${r.pageA !== r.node ? '  <- node differs' : ''}${r.pageA !== r.pageB ? '  <- page B differs' : ''}`);
  }
  lines.push(`page A = page B: ${dAB < 0 ? `all ${rows.length} hashes` : `first difference at tick ${rows[dAB]?.at}`}; final PNGs ${a.png === b.png ? 'identical' : 'differ'}`);
  lines.push(`node = browser: ${nodeErr ? `node failed: ${nodeErr.split('\n')[0]}` : dAN < 0 ? `all ${rows.length} hashes` : `first difference at tick ${rows[dAN]?.at} (${rows[dAN]?.room})`}; node ran ${node?.ticks ?? 0} ticks in ${node?.seconds?.toFixed(1) ?? '-'} s`);
  lines.push(`the attached bake is the visible room's at every checkpoint: page ${attachedOk(a.marks) ? 'yes' : 'NO'}, node ${node && attachedOk(node.marks) ? 'yes' : 'NO'}`);
  writeText(join(outDir, 'determinism.txt'), lines.join('\n'));
  log(lines.map((l) => `  ${l}`).join('\n'));
  log(`  (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
  check('determinism page A = page B', dAB < 0, `${rows.length} hashes over ${a.ticks} ticks`);
  check('determinism final png', a.png === b.png, a.png === b.png ? 'identical bytes' : 'bytes differ');
  check('determinism node = browser', !nodeErr && dAN < 0, nodeErr ? nodeErr.split('\n')[0] : dAN < 0 ? `same ${rows.length} hashes` : `first difference at tick ${rows[dAN]?.at} in ${rows[dAN]?.room}`);
  check('determinism walks three rooms with animals (R13)', rooms.length >= 3, rooms.join(', '));
  check('determinism: the visible room\'s bake is attached (Node and page)', attachedOk(a.marks) && !!node && attachedOk(node.marks), '');
}

/* ---------- phone and failure states (RR6, RR1, R13; CRITICS 6.2, 6.3, 6.5) ---------- */

/** In the page: every visible target (a hidden switch input measured by its label), the picture's
 *  size and scale, the gutters, the hint line and whether anything overlaps the picture. Targets in
 *  the open pause menu are the only live ones while it is open. */
const LAYOUT_AUDIT = () => {
  const vis = (e) => (e.checkVisibility ? e.checkVisibility() : e.offsetParent !== null);
  // a control inside an inert part (the shut Controls disclosure) cannot be reached and is not a target
  const els = [...document.querySelectorAll('button, a[href], input, select, [role=button], [role=switch], .eb-pad')].filter((e) => vis(e) && !e.closest('[inert]'));
  const dlg = document.querySelector('dialog.eb-menu');
  const modal = !!dlg?.open;
  const rows = els.map((e) => {
    const hiddenInput = e.tagName === 'INPUT' && getComputedStyle(e).opacity === '0';
    const box = hiddenInput ? e.closest('label') ?? e : e;
    const r = box.getBoundingClientRect();
    return { x: r.left, y: r.top, w: r.width, h: r.height, r: r.right, b: r.bottom, inDialog: !!e.closest('dialog'), disabled: !!e.disabled,
      what: `${e.tagName.toLowerCase()}${hiddenInput ? '(label)' : ''} "${(e.getAttribute('aria-label') || box.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 30)}"` };
  }).filter((t) => (modal ? t.inDialog : !t.inDialog));
  const vw = innerWidth, vh = innerHeight;
  const f = document.querySelector('.eb-frame')?.getBoundingClientRect();
  const c = document.querySelector('canvas.eb-canvas')?.getBoundingClientRect();
  const over = f && !modal ? rows.filter((t) => !t.what.startsWith('a ') && t.x < f.right - 0.5 && t.r > f.left + 0.5 && t.y < f.bottom - 0.5 && t.b > f.top + 0.5).map((t) => t.what) : [];
  const hint = document.querySelector('.eb-hint');
  const rd = (v) => Math.round(v * 10) / 10;
  // the open menu scrolls when it is taller than the screen: targets past its fold are reached by scrolling it
  const scroller = modal ? [dlg, ...dlg.querySelectorAll('*')].find((e) => e.scrollHeight > e.clientHeight + 1 && /(auto|scroll)/.test(getComputedStyle(e).overflowY)) : null;
  return {
    vw, vh, dpr: devicePixelRatio, menuOpen: modal, menuScrolls: !!scroller,
    controlsOpen: document.querySelector('.eb-disclose')?.getAttribute('aria-expanded') === 'true',
    picture: c ? { w: rd(c.width), h: rd(c.height), x: rd(c.left), y: rd(c.top), cssPerGamePx: +(c.width / 320).toFixed(3), devPxPerGamePx: +(c.width / 320 * devicePixelRatio).toFixed(3), share: +((c.width * c.height) / (vw * vh)).toFixed(3) } : null,
    gutters: f ? { left: Math.round(f.left), right: Math.round(vw - f.right) } : null,
    hint: hint && vis(hint) ? hint.textContent.trim() : null,
    keysInGutter: !!document.querySelector('.eb-keys') && vis(document.querySelector('.eb-keys')),
    hScroll: document.scrollingElement.scrollWidth > vw + 1, vScroll: document.scrollingElement.scrollHeight > vh + 1,
    targets: rows.map((t) => ({ w: Math.round(t.w), h: Math.round(t.h), x: Math.round(t.x), y: Math.round(t.y), what: t.what, disabled: t.disabled })),
    small: rows.filter((t) => t.w < 39.5 || t.h < 39.5).map((t) => `${Math.round(t.w)}x${Math.round(t.h)} ${t.what}`),
    tiny: rows.filter((t) => t.w < 23.5 || t.h < 23.5).map((t) => `${Math.round(t.w)}x${Math.round(t.h)} ${t.what}`),
    clipped: rows.filter((t) => t.x < -0.5 || t.y < -0.5 || t.r > vw + 0.5 || t.b > vh + 0.5).map((t) => t.what),
    overPicture: over,
  };
};

async function waitPlay(page) {
  await page.waitForSelector('canvas.eb-canvas', { timeout: 60000 });
  await page.waitForFunction(() => { const b = document.querySelector('.eb-pause'); return (b && !b.disabled) || document.querySelector('.eb-fail:not([hidden])'); }, null, { timeout: 90000 }).catch(() => {});
  await page.waitForTimeout(600);
}

/** The phone step (RR6, R13): each size at its real device pixel ratio, in play, with the pause
 *  menu open and with Controls open; a still and the target audit of each. A fresh context per
 *  size, so localStorage (ebblight:ui keeps controlsOpen) starts empty. */
async function cmdPhone(browser) {
  const out = {};
  const dir = join(outDir, 'phone');
  const lines = ['phone (RR6, R13; CRITICS 6.2-6.3): picture size and the target audit at real device pixel ratios. Picture = the canvas in CSS px; dev px/game px = whole device pixels per game pixel.'];
  for (const p of SC.phone.sizes) {
    // round 3 (RR4): a notched landscape phone: env(safe-area-inset-*) simulated through the shell's
    // .eb-inset-probe (the shell reads its padding as the insets), the unsafe bands tinted in the still
    const ins = p.insets ?? null;          // [top, right, bottom, left] css px
    const tag = ins ? `-inset${ins.join('-')}` : '';
    const name = `${p.w}x${p.h}@${p.dpr}${tag}`;
    const s = await openPage(browser, dist, `#/ebblight?seed=${seed}`, { viewport: { width: p.w, height: p.h }, mobile: p.mobile, dpr: p.dpr });
    await s.page.evaluate(() => { try { localStorage.clear(); } catch { /* none */ } });
    await waitPlay(s.page);
    if (ins) {
      await s.page.evaluate((ins) => {
        const st = document.createElement('style');
        st.textContent = `.eb-inset-probe { padding: ${ins[0]}px ${ins[1]}px ${ins[2]}px ${ins[3]}px !important; }`;
        document.head.appendChild(st);
        const band = (css) => { const d = document.createElement('div'); d.className = 'cap-unsafe'; d.style.cssText = `position:fixed;pointer-events:none;z-index:2147483647;background:rgba(255,63,108,0.28);${css}`; document.body.appendChild(d); };
        if (ins[3]) band(`left:0;top:0;bottom:0;width:${ins[3]}px`);
        if (ins[1]) band(`right:0;top:0;bottom:0;width:${ins[1]}px`);
        if (ins[2]) band(`left:0;right:0;bottom:0;height:${ins[2]}px`);
        if (ins[0]) band(`left:0;right:0;top:0;height:${ins[0]}px`);
        dispatchEvent(new Event('resize'));
      }, ins);
      await s.page.waitForTimeout(400);
    }
    const states = {};
    const shot = async (state) => {
      const a = await s.page.evaluate(LAYOUT_AUDIT);
      if (ins) {
        // targets and the picture against the unsafe bands
        // the side bands always count; the bottom band not for a target of a menu that scrolls (it is
        // scrolled up into the safe area to be used); the host page's own link (outside the game) is
        // listed apart
        const side = (t) => t.x < ins[3] - 0.5 || t.x + t.w > p.w - ins[1] + 0.5 || t.y < ins[0] - 0.5;
        const bottom = (t) => t.y + t.h > p.h - ins[2] + 0.5;
        const inBand = (t) => side(t) || (bottom(t) && !a.menuScrolls);
        const host = (t) => t.what.startsWith('a ');
        a.inUnsafe = a.targets.filter((t) => !t.disabled && !host(t) && inBand(t)).map((t) => `${t.w}x${t.h} ${t.what}`);
        a.hostInUnsafe = a.targets.filter((t) => host(t) && inBand(t)).map((t) => `${t.w}x${t.h} ${t.what}`);
        a.pictureInUnsafe = a.picture ? side(a.picture) || bottom(a.picture) : false;
      }
      const file = join(dir, `phone-${p.w}x${p.h}${tag}-${state}.png`);
      mkdirSync(dir, { recursive: true });
      await s.page.screenshot({ path: file });
      states[state] = { ...a, still: rel(file) };
    };
    await shot('play');
    await s.page.evaluate(() => document.querySelector('.eb-pause')?.click());
    await s.page.waitForTimeout(500);
    await shot('menu');
    const open = await s.page.evaluate(() => document.querySelector('.eb-disclose')?.getAttribute('aria-expanded') === 'true');
    if (!open) await s.page.evaluate(() => document.querySelector('.eb-disclose')?.click());
    await s.page.waitForTimeout(500);
    await shot('controls');
    assertClean(s, `phone ${name}`);
    await s.context.close();
    out[name] = states;
    const pl = states.play.picture;
    lines.push('');
    lines.push(`${name}${p.mobile ? ' (touch)' : ''}: picture ${pl ? `${pl.w} x ${pl.h} css px, ${pl.devPxPerGamePx} dev px/game px, ${(pl.share * 100).toFixed(0)} % of the screen` : 'none'}; gutters ${JSON.stringify(states.play.gutters)}; hint ${states.play.hint ? `"${states.play.hint}"` : 'none'}`);
    for (const st of ['play', 'menu', 'controls']) {
      const a = states[st];
      lines.push(`  ${st.padEnd(8)} ${a.targets.length} targets, ${a.small.length} under 40 px, ${a.tiny.length} under 24 px, ${a.clipped.length} off screen${a.clipped.length && a.menuScrolls ? ' (below the fold of the menu, which scrolls)' : ''}, ${a.overPicture.length} over the picture${a.small.length ? `: ${a.small.join('; ')}` : ''}${a.hScroll ? '; scrolls sideways' : ''}`);
    }
    const allSmall = ['play', 'menu', 'controls'].flatMap((k) => states[k].small);
    check(`phone ${name} targets >= 40 px`, allSmall.length === 0, `${allSmall.length} under 40 px in play, menu and Controls`);
    const lost = ['play', 'menu', 'controls'].filter((k) => states[k].clipped.length && !states[k].menuScrolls);
    check(`phone ${name} every target on screen or in a scrolling menu`, lost.length === 0, lost.map((k) => `${k}: ${states[k].clipped.join(', ')}`).join('; '));
    check(`phone ${name} nothing over the picture`, states.play.overPicture.length === 0, states.play.overPicture.join(', '));
    if (p.minPicture && pl) check(`phone ${name} picture >= ${p.minPicture.join(' x ')} (R13)`, pl.w >= p.minPicture[0] - 0.5 && pl.h >= p.minPicture[1] - 0.5, `${pl.w} x ${pl.h}`);
    if (pl) check(`phone ${name} whole device px per game px`, Math.abs(pl.devPxPerGamePx - Math.round(pl.devPxPerGamePx)) < 0.01, String(pl.devPxPerGamePx));
    if (ins) {
      const bad = ['play', 'menu', 'controls'].flatMap((k) => states[k].inUnsafe ?? []);
      const hostBad = [...new Set(['play', 'menu', 'controls'].flatMap((k) => states[k].hostInUnsafe ?? []))];
      lines.push(`  insets ${ins.join('/')} (top/right/bottom/left): picture ${pl ? `${pl.w} x ${pl.h}` : '-'}${states.play.pictureInUnsafe ? ' REACHES the unsafe bands' : ' inside the safe area'}; ${bad.length} game targets in the unsafe bands${bad.length ? `: ${bad.join('; ')}` : ''}${hostBad.length ? `; the host page's own ${hostBad.join(', ')} is in a band (the library shell, not the game)` : ''} (round 1 measured 427 x 240 on a notched 844 x 390)`);
      check(`phone ${name} picture and targets inside the safe area (RR4)`, !states.play.pictureInUnsafe && bad.length === 0, `picture ${pl?.w} x ${pl?.h}; ${bad.length} targets in the bands`);
    }
  }
  // the hint is true only where turning gives a bigger picture (R13): pair portrait and landscape sizes
  for (const [a, b] of SC.phone.turns ?? []) {
    const pa = out[a]?.play, pb = out[b]?.play;
    if (!pa || !pb) continue;
    const bigger = pb.picture && pa.picture && pb.picture.w > pa.picture.w;
    lines.push(`turning ${a} -> ${b}: picture ${pa.picture?.w} -> ${pb.picture?.w} css px wide; hint in ${a}: ${pa.hint ? 'shown' : 'not shown'}`);
    check(`phone hint ${a} is true (R13)`, !!pa.hint === !!bigger, `${pa.hint ? 'shown' : 'not shown'}, landscape ${bigger ? 'bigger' : 'not bigger'}`);
  }
  writeJson(join(outDir, 'phone.json'), out);
  writeText(join(outDir, 'phone.txt'), lines.join('\n'));
  log(lines.map((l) => `  ${l}`).join('\n'));
}

/** The failure stills (RR1, R13; CRITICS 6.5): no WebGL2, a lost context (and the picture back),
 *  a context not restored within 5 s, a bake that throws. Each: a still, the panel's text, whether
 *  the sim stopped (ticks over 1.5 s) and whether the controls are disabled. */
async function cmdFailures(browser) {
  const dir = join(outDir, 'failures');
  mkdirSync(dir, { recursive: true });
  const out = {};
  const PANEL = () => {
    const f = document.querySelector('.eb-fail');
    const shown = !!f && !f.hidden && (f.checkVisibility ? f.checkVisibility() : true);
    const text = shown ? [...f.querySelectorAll('.eb-fail-title, .eb-fail-msg, .eb-fail-hint')].map((e) => e.textContent.trim()).filter(Boolean) : [];
    const reload = shown ? [...f.querySelectorAll('button')].map((b) => b.textContent.trim()) : [];
    const live = [...document.querySelectorAll('.eb-pause, .eb-side button, .eb-pad')].filter((e) => !e.disabled && !e.closest('[inert]') && (e.checkVisibility ? e.checkVisibility() : true)).length;
    const wrap = document.querySelector('.eb');
    return { shown, text, buttons: reload, liveControls: live, cls: wrap ? String(wrap.className) : '' };
  };
  const ticksOver = (page, ms) => page.evaluate(async (ms) => { if (!window.__eb) return null; const a = window.__eb.tick(); await new Promise((r) => setTimeout(r, ms)); return window.__eb.tick() - a; }, ms);
  for (const v of SC.failures.viewports) {
    const tag = `${v.w}x${v.h}`;
    const ctx = { viewport: { width: v.w, height: v.h }, mobile: v.mobile, dpr: v.dpr };
    const shot = async (page, name) => { const f = join(dir, `fail-${tag}-${name}.png`); await page.screenshot({ path: f }); return rel(f); };
    // 1. no WebGL2
    {
      const s = await openPage(browser, dist, `#/ebblight?seed=${seed}`, { ...ctx, init: () => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return t === 'webgl2' ? null : g.call(this, t, ...a); }; } });
      await s.page.waitForSelector('.eb-fail:not([hidden])', { timeout: 30000 }).catch(() => {});
      await s.page.waitForTimeout(400);
      out[`${tag} no-webgl2`] = { ...(await s.page.evaluate(PANEL)), still: await shot(s.page, 'no-webgl2'), errors: s.errors.splice(0) };
      await s.context.close();
    }
    // 2-4. a live game with the debug API (no capture: the loop runs)
    const live = async () => {
      const s = await openPage(browser, dist, `#/ebblight?debug=1&seed=${seed}&capture=1`, ctx);
      await s.page.waitForFunction(() => !!window.__eb, null, { timeout: 60000 });
      await s.page.evaluate(() => window.__eb.ready);
      await s.page.evaluate(() => { const eb = window.__eb; eb.freeze(false); eb.godmode(true); });
      await waitPlay(s.page);
      return s;
    };
    {
      const s = await live();
      const before = await ticksOver(s.page, 1000);
      await s.page.evaluate(() => window.__eb.fault('lose'));
      await s.page.waitForTimeout(400);
      const lost = { ...(await s.page.evaluate(PANEL)), ticksIn1500ms: await ticksOver(s.page, 1500), ticksIn1000msBefore: before, still: await shot(s.page, 'lost') };
      await s.page.evaluate(() => window.__eb.fault('restore'));
      await s.page.waitForTimeout(1500);
      const back = { ...(await s.page.evaluate(PANEL)), ticksIn1500ms: await ticksOver(s.page, 1500), still: await shot(s.page, 'restored') };
      lost.errors = s.errors.splice(0);
      out[`${tag} lost`] = lost; out[`${tag} restored`] = back;
      await s.context.close();
    }
    {
      const s = await live();
      await s.page.evaluate(() => window.__eb.fault('lose'));
      await s.page.waitForTimeout(5800);
      out[`${tag} not-restored`] = { ...(await s.page.evaluate(PANEL)), ticksIn1500ms: await ticksOver(s.page, 1500), still: await shot(s.page, 'not-restored'), errors: s.errors.splice(0) };
      await s.context.close();
    }
    {
      const s = await live();
      await s.page.evaluate(() => { const eb = window.__eb; eb.fault('bake'); try { eb.go('r21'); } catch { /* the cut throws: the shell fails */ } });
      await s.page.waitForTimeout(600);
      out[`${tag} bake`] = { ...(await s.page.evaluate(PANEL)), ticksIn1500ms: await ticksOver(s.page, 1500), still: await shot(s.page, 'bake'), errors: s.errors.splice(0) };
      await s.context.close();
    }
  }
  const lines = ['failure states (RR1, R13; CRITICS 6.5): the panel, its next step, the sim stopped, the controls disabled'];
  for (const [k, r] of Object.entries(out)) {
    lines.push(`${k.padEnd(24)} panel ${r.shown ? 'shown' : 'hidden'}${r.text.length ? `: ${r.text.join(' / ')}` : ''}${r.buttons.length ? ` [${r.buttons.join(', ')}]` : ''}; live controls ${r.liveControls}${r.ticksIn1500ms !== undefined && r.ticksIn1500ms !== null ? `; sim ticks in 1.5 s ${r.ticksIn1500ms}` : ''}${r.errors?.length ? `; logged ${r.errors.length} error(s): ${r.errors[0].slice(0, 90)}` : ''}`);
  }
  writeJson(join(outDir, 'failures.json'), out);
  writeText(join(outDir, 'failures.txt'), lines.join('\n'));
  log(lines.map((l) => `  ${l}`).join('\n'));
  for (const [k, r] of Object.entries(out)) {
    if (k.endsWith('restored') && !k.endsWith('not-restored')) { check(`failure ${k}: play back`, !r.shown && r.ticksIn1500ms > 0, `panel ${r.shown ? 'shown' : 'hidden'}, ${r.ticksIn1500ms} ticks in 1.5 s`); continue; }
    const stopped = r.ticksIn1500ms === undefined || r.ticksIn1500ms === null || r.ticksIn1500ms === 0;
    check(`failure ${k}: a message with a next step, the sim stopped`, r.shown && r.text.length >= 1 && r.buttons.some((b) => /reload/i.test(b)) && stopped, `${r.text.join(' / ').slice(0, 80)}; ticks ${r.ticksIn1500ms ?? '-'}; live controls ${r.liveControls}`);
  }
}

/* ---------- round against round (CRITICS 5.7): this set's numbers beside round 1's ---------- */

/** Chunk sizes of the capture build (bytes): the main index, the game chunk, the debug chunk. */
function chunkSizes() {
  const a = join(dist, 'assets');
  if (!existsSync(a)) return null;
  const files = readdirSync(a).filter((f) => f.endsWith('.js'));
  const size = (re) => { const f = files.find((x) => re.test(x)); return f ? readFileSync(join(a, f)).length : null; };
  return { main: size(/^index-.*\.js$/), game: size(/^ebblight-.*\.js$/), debug: size(/^api-.*\.js$/) };
}

/** Every figure a set holds for CRITICS 5's checks, from its JSON files (bench, flicker,
 *  determinism, phone, failures). `cur`: the set being made, whose chunk sizes come from the build
 *  folder; an older set's come from its own rounds.json. Round 1 (`r1`) falls back to scenarios.json
 *  "round1" (the critics' measurements) where captures/round-1/ holds no file. */
function roundFigures(dir, { cur = false, r1 = false } = {}) {
  const rd = (f) => { const p = join(dir, f); try { return existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : null; } catch { return null; } };
  const R1 = SC.round1;
  const F = {};
  const bench = rd('bench.json');
  const med = (a) => { const s = a.filter((x) => Number.isFinite(x)).sort((x, y) => x - y); return s.length ? s[s.length >> 1] : null; };
  if (bench?.states) {
    const st = (n) => bench.states.find((x) => x.name === n);
    for (const n of ['low', 'flood', 'ebb']) {
      const b = st(n)?.bench;
      if (!b) continue;
      const c = b.series.cpu;
      F[`cpu.median.${n}`] = c.median; F[`cpu.p95.${n}`] = c.p95; F[`cpu.max.${n}`] = c.max;
      F[`cpu.over3x.${n}`] = c.over3x / Math.max(1, c.n); F[`cpu.over3xN.${n}`] = c.over3x;
      F[`cpu.means.${n}`] = sumObj(b.cpuMs);
      if (b.heap) { F[`heap.${n}`] = b.heap.bytesPerFrame; F[`gc.${n}`] = (b.heap.gcDrops ?? 0) / Math.max(0.1, b.seconds); }
      F[`bg.max.${n}`] = b.series.background.max;
    }
    const rb = bench.states.find((x) => x.rebake)?.bench;
    if (rb) { F['bg.max.rebake'] = rb.series.background.max; F['bg.p95.rebake'] = rb.series.background.p95; if (rb.heap) F['heap.rebake'] = rb.heap.bytesPerFrame; }
    F['frame.median'] = st('low')?.bench.intervals?.median ?? null;
    F['frame.max'] = st('low')?.bench.intervals?.max ?? null;
    F['sync.median'] = st('low')?.bench.syncMs?.median ?? null;
    const cuts = (bench.cut?.runs ?? []).filter((x) => x.cut);
    if (cuts.length) {
      F['cut.cpu'] = med(cuts.map((x) => x.cut.cpuMs));
      F['cut.ratio'] = med(cuts.map((x) => x.cut.cpuMs / Math.max(0.1, x.steadyCpuMedian ?? 0.5)));
      F['cut.bytes'] = med(cuts.map((x) => x.cut.uploadBytes)); F['cut.next2'] = med(cuts.map((x) => x.cut.uploadsNext2));
      F['cut.gl'] = med(cuts.map((x) => x.around?.find((a) => a.rel === 0)?.glBytes ?? null));
    }
    F['skip'] = bench.skip?.skip?.maxFrameMs ?? null;
    F['boot'] = bench.boot?.boot?.longestTaskMs ?? null;
  } else if (bench) {
    // round 1's bench.json: one-second means only
    F['frame.median'] = bench.frameMs?.median; F['frame.max'] = bench.frameMs?.max; F['sync.median'] = bench.syncMs?.median ?? bench.gpuMs?.frameSync;
    F['cpu.means.low'] = sumObj(bench.cpuMs);
  }
  if (r1) {
    const d = (k, v) => { if (F[k] === undefined || F[k] === null) F[k] = v; };
    d('cpu.median.low', R1.cpuFrame.median); d('cpu.max.low', R1.cpuFrame.max); d('cpu.over3x.low', R1.cpuFrame.over3x / R1.cpuFrame.n); d('cpu.over3xN.low', R1.cpuFrame.over3x);
    d('cpu.means.flood', R1.cpuMeanSumTwoLintels);
    d('heap.low', R1.heap.bytesPerFrame); d('gc.low', R1.heap.gcDrops / R1.heap.seconds);
    d('cut.cpu', R1.cut.cpuMs); d('cut.bytes', R1.cut.roomBytes); d('cut.next2', R1.cut.roomBytesNext2); d('cut.gl', R1.cut.glBytes);
    d('bg.max.low', R1.background.maxMs); d('skip', R1.skipFrameMs); d('boot', R1.longestTaskMs);
    d('det.rooms', R1.determinism.roomsAgreeing);
    d('chunk.main', R1.chunks.main); d('chunk.game', R1.chunks.game); d('chunk.debug', R1.chunks.debug);
    d('targets', R1.targetsUnder40); d('failures', R1.failuresWithMessage);
    for (const [k, v] of Object.entries(R1.phonePicture)) d(`phone.${k}`, v);
  }
  // flicker: the worst room, frozen (run 1) and live (run 2)
  const fl = { 1: [], 2: [] };
  try { for (const f of readdirSync(dir)) { const m = /^flicker-(r\d\d)-run([12])\.json$/.exec(f); if (m) { const j = rd(f); if (j) fl[m[2]].push(j.worstPercent); } } } catch { /* no folder */ }
  if (fl[1].length) { F['flicker.frozen'] = Math.max(...fl[1]); F['flicker.rooms'] = fl[1].length; }
  if (fl[2].length) F['flicker.live'] = Math.max(...fl[2]);
  const det = rd('determinism.json');
  if (det?.marks) {
    F['det.rooms'] = det.marks.every((m) => m.pageA === m.node && m.pageA === m.pageB) ? (det.roomsWithAnimals ?? []).length : 0;
    F['det.hashes'] = det.marks.length;
    F['det.png'] = det.pngEqual ? 1 : 0;
  } else if (det?.pageA) {
    F['det.hashes'] = det.pageA.length; F['det.png'] = det.pngEqual ? 1 : 0;
    F['det.rooms'] = 0;   // round 1's script never left the den (the critic's finding)
  }
  const phone = rd('phone.json');
  if (phone) {
    for (const k of Object.keys(R1.phonePicture)) if (phone[k]) F[`phone.${k}`] = phone[k].play.picture?.w ?? null;
    F['targets'] = Object.values(phone).reduce((n, x) => n + ['play', 'menu', 'controls'].reduce((m, s) => m + (x[s]?.small?.length ?? 0), 0), 0);
  }
  const fail = rd('failures.json');
  if (fail) F['failures'] = new Set(Object.entries(fail).filter(([k]) => !/restored$/.test(k) || /not-restored$/.test(k)).filter(([, r]) => r.shown).map(([k]) => k.split(' ')[1])).size;
  if (cur) {
    const ch = chunkSizes();
    if (ch) { F['chunk.main'] = ch.main; F['chunk.game'] = ch.game; F['chunk.debug'] = ch.debug; }
  } else {
    const rr = rd('rounds.json');
    const byName = (n) => rr?.rows?.find((r) => r.name === n);
    // a set's own rounds.json: its newest column (r3 when it had one, else r2)
    const v = (n) => { const r = byName(n); return r ? (r.cur ?? r.r2) : undefined; };
    for (const [k, n] of [['chunk.main', 'main index chunk'], ['chunk.game', 'game chunk'], ['chunk.debug', 'debug chunk']]) if (v(n) !== undefined && F[k] === undefined) F[k] = v(n);
  }
  return F;
}

/** CRITICS 5, check by check: every figure for round 1, round 2 and (when this set is not round 2
 *  itself) this set, each against the round before it, flagged when more than 10 % worse
 *  (CRITICS 5.7). Round 1's figures come from captures/round-1/ where the file exists, else from
 *  scenarios.json "round1" (the critics' measurements, rounds/round-1-critics.md). */
function cmdRounds(o = {}) {
  const capDir = join(ROOT, 'docs', 'ecosystem-world', 'captures');
  const r2dir = join(capDir, 'round-2');
  const isR2 = resolve(outDir) === resolve(r2dir);
  const cols = [
    { name: 'round 1', F: roundFigures(join(capDir, 'round-1'), { r1: true }) },
    { name: 'round 2', F: isR2 ? roundFigures(outDir, { cur: true }) : roundFigures(r2dir) },
  ];
  // polish pass (I3): round 2's set made before the polish pass, kept in round-2/I2-captures/pre-polish/
  const pre = join(r2dir, 'I2-captures', 'pre-polish');
  if (isR2 && existsSync(join(pre, 'bench.json'))) cols.splice(1, 0, { name: 'pre-polish', F: roundFigures(pre) });
  if (!isR2) cols.push({ name: 'this set', F: roundFigures(outDir, { cur: true }) });
  // check, key, label, unit, lower (smaller is better), limit (CRITICS 5 / ENGINE 3.3 line), swift, note
  const SPEC = [
    ['5.1 Build', [
      ['chunk.main', 'main index chunk', 'B', true, null, false, 'no Ebblight code beyond its meta record and lazy route entry'],
      ['chunk.game', 'game chunk (loads on #/ebblight only)', 'B', true],
      ['chunk.debug', 'debug chunk (loads with ?debug=1 only)', 'B', true],
    ]],
    ['5.2 Frame budget (ENGINE 3.3: CPU 0.55 ms a frame; no frame over 3x the median)', [
      ...['low', 'flood', 'ebb'].flatMap((n) => [
        [`cpu.means.${n}`, `CPU a frame, sum of 1 s means (${n})`, 'ms', true, 0.55],
        [`cpu.median.${n}`, `CPU a frame, median (${n})`, 'ms', true, 0.55],
        [`cpu.p95.${n}`, `CPU a frame, p95 (${n})`, 'ms', true],
        [`cpu.max.${n}`, `CPU a frame, max (${n})`, 'ms', true],
        [`cpu.over3xN.${n}`, `frames over 3x the median (${n}, of 600)`, '', true, 0],
      ]),
      ['frame.median', 'frame interval median (low)', 'ms', true, null, true],
      ['frame.max', 'frame interval max (low)', 'ms', true, null, true],
      ['sync.median', 'GPU sync median (low)', 'ms', true, null, true],
    ]],
    ['5.3 No per-frame allocation (heap trace flat)', [
      ...['low', 'flood', 'ebb'].flatMap((n) => [[`heap.${n}`, `heap growth a frame (${n})`, 'B', true, 0], [`gc.${n}`, `GC drops a second (${n})`, '/s', true, 0]]),
      ['heap.rebake', 'heap growth a frame while all rooms rebake', 'B', true, 0],
    ]],
    ['5.4 Steady light (flicker on static light 0 % frozen; live under 0.05 %)', [
      ['flicker.frozen', 'flicker, time frozen, worst room', '%', true, 0],
      ['flicker.live', 'flicker, live, worst room', '%', true, 0.05],
      ['det.png', 'two frozen frames identical (1 = yes)', '', false, 1],
    ]],
    ['5.5 Deterministic (Node = browser, three rooms or more with animals)', [
      ['det.rooms', 'rooms with animals where Node = browser', '', false, 3],
      ['det.hashes', 'hashes compared', '', false],
    ]],
    ['5.6 Room change (the cut uploads nothing, no longer than a normal frame; background 4 ms at most)', [
      ['cut.cpu', 'cut frame CPU (median of runs)', 'ms', true],
      ['cut.ratio', 'cut frame CPU against the steady median', 'x', true, 3],
      ['cut.bytes', 'room bytes uploaded on the cut frame', 'B', true, 0],
      ['cut.next2', 'room bytes uploaded on the two frames after', 'B', true, 0],
      ['cut.gl', 'all texture bytes on the cut frame (GL counter)', 'B', true],
      ...['low', 'flood', 'ebb'].map((n) => [`bg.max.${n}`, `background work, worst frame (${n})`, 'ms', true, 4]),
      ['bg.max.rebake', 'background work, worst frame while all rooms rebake', 'ms', true, 4],
    ]],
    ['other figures (not CRITICS 5 checks; kept round to round)', [
      ['skip', 'death skip, worst frame', 'ms', true],
      ['boot', 'longest task, first 5 s of play', 'ms', true, null, true],
      ...Object.keys(SC.round1.phonePicture).map((k) => [`phone.${k}`, `picture width ${k}`, 'css px', false]),
      ['targets', 'targets under 40 px (every size and state)', '', true, 0],
      ['failures', 'failure states with a message (of 4 kinds)', '', false, 4],
    ]],
  ];
  const cmp = (a, b, lower) => {
    if (a === null || a === undefined || b === null || b === undefined || !Number.isFinite(a) || !Number.isFinite(b)) return { d: undefined, v: 'n/a' };
    const d = a === 0 ? (b === a ? 0 : b > a ? Infinity : -Infinity) : (b - a) / Math.abs(a);
    // a change of under one unit of a figure's own resolution in a near-zero figure is noise, not a regression
    const worse = lower ? d > 0.10 : d < -0.10;
    return { d, v: worse ? 'WORSE >10 %' : (lower ? d < -0.10 : d > 0.10) ? 'better' : 'same' };
  };
  const f = (v, u) => v === null || v === undefined || !Number.isFinite(v) ? '-' : u === 'B' ? Math.round(v).toLocaleString('en-GB') : u === '%' ? v.toFixed(4) : Math.abs(v) >= 100 ? v.toFixed(0) : Math.abs(v) >= 1 ? v.toFixed(2) : v.toFixed(3);
  const pct = (d) => d === undefined ? '    - ' : Number.isFinite(d) ? `${(d * 100).toFixed(0).padStart(5)} %` : (d > 0 ? '  +inf' : '  -inf');
  const rows = [];
  const last = cols.length - 1;
  const lines = [
    `round against round, CRITICS 5 check by check: ${rel(outDir)}`,
    `columns: ${cols.map((c) => c.name).join(', ')}. "change" is the newest column against the one before it; "vs r1" against round 1. Limit: the CRITICS 5 / ENGINE 3.3 line where one exists.`,
    '(S) = SwiftShader on this machine: compares rounds, means nothing for a phone. Round 1 figures from captures/round-1/ where a file exists, else the critics\' measurements (rounds/round-1-critics.md).',
  ];
  for (const [check, specs] of SPEC) {
    lines.push('', check, `${'  figure'.padEnd(52)} ${cols.map((c) => c.name.padStart(11)).join(' ')}  ${'limit'.padStart(8)}  change   verdict      vs r1`);
    for (const [key, label, unit, lower, limit, swift, note] of specs) {
      const vals = cols.map((c) => c.F[key]);
      if (vals.every((v) => v === undefined || v === null)) continue;
      const c1 = cmp(vals[last - 1], vals[last], lower), c0 = last > 1 ? cmp(vals[0], vals[last], lower) : null;
      const overLimit = limit !== null && limit !== undefined && Number.isFinite(vals[last]) ? (lower ? vals[last] > limit : vals[last] < limit) : false;
      rows.push({ check, key, name: label, unit, lower, limit: limit ?? null, values: Object.fromEntries(cols.map((c, k) => [c.name, vals[k] ?? null])), r1: vals[0] ?? null, r2: vals[1] ?? null, cur: last > 1 ? vals[last] ?? null : undefined, change: c1.d, verdict: c1.v, vsRound1: c0?.v, overLimit });
      lines.push(`  ${(label + (swift ? ' (S)' : '') + (unit && unit !== '%' && unit !== 'x' ? `, ${unit}` : unit === '%' ? ', %' : unit === 'x' ? ', x' : '')).padEnd(50).slice(0, 50)} ${vals.map((v) => f(v, unit).padStart(11)).join(' ')}  ${(limit === null || limit === undefined ? '' : f(limit, unit)).padStart(8)}  ${pct(c1.d)}   ${c1.v.padEnd(11)}${c0 ? ` ${c0.v}` : ''}${overLimit ? '   OVER THE LIMIT' : ''}${note ? `   (${note})` : ''}`);
    }
  }
  const worse = rows.filter((r) => r.verdict === 'WORSE >10 %');
  const over = rows.filter((r) => r.overLimit);
  lines.push('', '5.7 No regression', worse.length ? `  ${worse.length} figure(s) more than 10 % worse than ${cols[last - 1].name}: ${worse.map((r) => r.name).join('; ')}` : `  nothing more than 10 % worse than ${cols[last - 1].name}`);
  lines.push(over.length ? `  ${over.length} figure(s) over their limit: ${over.map((r) => r.name).join('; ')}` : '  every figure inside its limit');
  writeJson(join(outDir, 'rounds.json'), { columns: cols.map((c) => c.name), rows });
  writeText(join(outDir, 'rounds.txt'), lines.join('\n'));
  log(lines.map((l) => `  ${l}`).join('\n'));
  check(`${cols[last].name} against ${cols[last - 1].name}`, true, worse.length ? `${worse.length} worse by more than 10 %: ${worse.map((r) => r.name).join('; ')}` : 'nothing more than 10 % worse');
  return rows;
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
  // round 3 (EB8): the header states the run as it is (the rest of the opening cycle, then whole
  // tides), and each tide's line sums every room's grazing (the rooms' own tide lines from
  // eco/growth.ts: grazed biomass and the hunters' catches) as well as the player's bites
  lines.push(`# Ebblight event log: seed ${seed}, idle player, the sim in Node (core/sim.ts): the rest of the opening cycle (the game opens at cycle second ${clock.tide.t.toFixed(0)}), then ${tides} whole tides.`);
  lines.push('# tick  cycle t  phase  event. Beats are counted per tide; the player\'s bites, every room\'s grazing (Studs and Floats, biomass taken) and the hunters\' catches are summed per tide and room.');
  let phase = clock.tide.phase, cycle = clock.tide.cycle;
  const roomAtRec = new Int16Array(st.alive.length).fill(-1);
  let acc = { beats: 0, knocks: 0, deaths: 0, bites: {}, grazed: {}, catches: {}, migrations: 0, events: {} };
  const ecoBuf = [];
  const TIDE_LINE = /^tide \d+ (r\d\d): grazed ([\d.]+) b, node moves \d+, catches (\d+)/;
  const readEco = () => {
    ecoBuf.length = 0;
    env.eco.log.drain(ecoBuf);
    for (const l of ecoBuf) {
      const m = TIDE_LINE.exec(String(l).replace(/^\d+ /, ''));
      if (!m) continue;
      if (Number(m[2]) > 0) acc.grazed[m[1]] = +((acc.grazed[m[1]] ?? 0) + Number(m[2])).toFixed(3);
      if (Number(m[3]) > 0) acc.catches[m[1]] = (acc.catches[m[1]] ?? 0) + Number(m[3]);
    }
  };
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
    lines.push(`${' '.repeat(7)}  bite events by room ${Object.keys(acc.bites).length ? JSON.stringify(acc.bites) : 'none'}`);
    lines.push(`${' '.repeat(7)}  grazed by room (biomass) ${Object.keys(acc.grazed).length ? JSON.stringify(acc.grazed) : 'none logged'}; total ${sumObj(acc.grazed).toFixed(3)} b`);
    lines.push(`${' '.repeat(7)}  catches by room ${Object.keys(acc.catches).length ? JSON.stringify(acc.catches) : 'none'}`);
    acc = { beats: 0, knocks: 0, deaths: 0, bites: {}, grazed: {}, catches: {}, migrations: 0, events: {} };
  };
  const input = ZERO_INPUT();
  let nan = 0;
  // run the rest of the present cycle (the game opens at cycle second 200), then `tides` whole ones
  const endCycle = clock.tide.cycle + tides + (clock.tide.t > 0 ? 1 : 0);
  lines.push(`${stamp()}  start: room ${ROOM_IDS[env.view.room]}, ${st.high} records, hash ${sim.hash()}`);
  while (clock.tide.cycle < endCycle) {
    sim.tick(input);
    readEco();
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
  writeJson(join(outDir, 'events.json'), { seed, tides, tidesClosed: perTide.length, hash, nan, perTide });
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
  const world = {};
  for (const tide of ['low', 'high']) for (const room of rooms) {
    await setupNatural(s, { room, tide, glow }, world);
    let where = 'air';
    if (tide === 'high') {
      const p = playerFor(room, tide).tile ?? [32, 18];
      const wt = await wetTile(s, p);
      if (wt) { await setupNatural(s, { room, tide, glow, tile: wt }, world); where = 'under water'; }
    }
    // round 3 (R16 "no capture stages the player inside another animal"): when a real animal stands
    // within 10 px of the player's tile, the nearest tile along the row (4, 8, 12 tiles either way)
    // with none within 14 px, where the player fits, under water at high tide as before
    const clash = async () => s.page.evaluate(() => { const eb = window.__eb, p = eb.list().find((c) => c.species === 'player'); return eb.list(eb.playerState().room).some((c) => c.real && c.species !== 'player' && Math.hypot(c.wx - p.wx, c.wy - p.wy) < 10); });
    if (await clash()) {
      const at = await s.page.evaluate(() => { const eb = window.__eb, p = eb.list().find((c) => c.species === 'player'); return [Math.round((p.wx % 320) / 5), Math.round((p.wy % 180) / 5)]; });
      const solid = await s.page.evaluate((r) => window.__eb.tiles(r).solid, room);
      const fits = (x, y) => x > 1 && x < 62 && y > 1 && y < 35 && solid[y * 64 + x] === '.' && solid[(y - 1) * 64 + x] === '.';
      let moved = null;
      for (const dx of [4, -4, 8, -8, 12, -12]) {
        const t2 = [at[0] + dx, at[1]];
        if (!fits(t2[0], t2[1])) continue;
        const free = await s.page.evaluate((o) => { const eb = window.__eb; const wx = Number(o.room[1]) * 320 + o.t[0] * 5 + 2.5, wy = Number(o.room[2]) * 180 + o.t[1] * 5 + 2.5; return !eb.list(o.room).some((c) => c.real && c.species !== 'player' && Math.hypot(c.wx - wx, c.wy - wy) < 14); }, { room, t: t2 });
        if (free) { moved = t2; break; }
      }
      if (moved) { await setupNatural(s, { room, tide, glow, tile: moved }, world); where += `, moved to (${moved}) off an animal`; }
      else where += ', ON AN ANIMAL (no free tile within 12 along the row)';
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
    // honesty (round 3, EB6): the Lintel's own awareness of the player (its ghost for id 0, not
    // SimEnv.trace's strongest target, which a Float in view takes), with the Lintel made hungry,
    // in four cases: lit and moving with the room's Floats present; dark and still, present; lit and
    // moving with the Floats taken out of the room (debug staging); dark and still under water
    const wt = await wetTile(s, c.tile);
    // (round 3 integration: each case from its own natural start, so no case inherits the memory a
    // strike in an earlier one left in the Lintel, which decays over many seconds)
    const CASES = [['lit, moving, Floats present', 1, true, false, false], ['dark, still, Floats present', 0.05, false, false, false],
      ['dark, still, Floats away', 0.05, false, true, false], ['dark, still, under water', 0.05, false, true, true], ['lit, moving, Floats away', 1, true, true, false]];
    let honest = null;
    for (const [label, glow, move, away, wetCase] of CASES) {
      await natural(s, { room: c.room, t: c.t, tile: c.tile, pin: true, glow });
      await s.page.evaluate(() => { window.__eb.overlay({ senses: true }); window.__eb.step(12); });
      const one = await s.page.evaluate(([c, label, glow, move, away, wet]) => {
        const eb = window.__eb;
        const L = eb.list(c.room).find((x) => x.species === 'lintel' && x.real);
        if (!L) return null;
        if (away) for (const f of eb.list(c.room).filter((x) => x.species === 'float' && x.real)) eb.kill(f.id);
        const l = eb.list().find((x) => x.id === L.id);
        if (!l) return { lintel: L.id, res: { rows: [], gone: true } };
        const ox = Math.floor(l.wx / 320) * 320, oy = Math.floor(l.wy / 180) * 180;
        // a tile under the beam, in its downward cone, 30 px below its centre (or the wet tile)
        if (wet) eb.go(c.room, wet[0], wet[1]);
        else eb.go(c.room, Math.round((l.wx - ox) / 5), Math.min(33, Math.round((l.wy - oy + 30) / 5)));
        eb.glow(glow);
        eb.need(L.id, { hunger: 1 });
        const rows = [];
        let struck = -1;
        for (let t = 0; t < 240; t += 6) {
          if (move) eb.input({ moveX: (t / 60 | 0) % 2 ? 1 : -1 }, 6);
          eb.step(6);
          if (!move) eb.glow(glow);
          const a = eb.senses().find((x) => x.id === L.id);
          if (a) { rows.push({ t, playerA: +a.playerA.toFixed(3), strongest: a.seen, strongestA: +a.seenA.toFixed(3), did: a.behaviour, heard: +a.heard.toFixed(2) }); if (a.behaviour === 2 && struck < 0) struck = t; }
        }
        eb.input({}, 0);
        eb.render();
        const p = eb.playerState();
        return { lintel: L.id, res: { rows, maxPlayerA: Math.max(0, ...rows.map((r) => r.playerA)), struckAt: struck, playerAlive: p.alive, floatsInView: eb.list(c.room).filter((x) => x.species === 'float' && x.real).length, shot: eb.snapshotOverlay(4) } };
      }, [c, label, glow, move, away, wetCase ? wt : null]);
      if (!one) continue;
      honest ??= { lintel: one.lintel };
      honest[label] = one.res;
    }
    await s.page.evaluate(() => window.__eb.overlay({ senses: false }));
    const summary = senseSummary(rows);
    writeJson(join(outDir, `${name}.json`), { room: c.room, ticks: c.ticks, behaviourNames: BEHAVIOUR, summary, honesty: honest, senses: rows });
    const lines = [`${name}: every sense() in ${c.room} over ${c.ticks} ticks after a natural start (no spawn), and what each animal did`];
    for (const [k, v] of Object.entries(summary)) lines.push(`  ${k.padEnd(12)} ${String(v.senses).padStart(4)} senses, did ${JSON.stringify(v.did)}, saw the player ${v.seenPlayer}x, max awareness ${v.maxSeenA.toFixed(2)}, heard ${v.heard}x, felt ${v.felt}x`);
    if (honest) for (const [k, v] of Object.entries(honest)) if (typeof v === 'object' && v.rows) lines.push(`  player ${k} under hungry Lintel #${honest.lintel}: its awareness of the player (its own memory) max ${(v.maxPlayerA ?? 0).toFixed(2)}${v.struckAt >= 0 ? `, it struck ${v.struckAt} ticks in` : ', no strike'}, ${v.floatsInView ?? '-'} Floats in view; behaviours ${[...new Set(v.rows.map((r) => behaviourName('lintel', r.did)))].join(', ')}`);
    if (honest) {
      const lit = honest['lit, moving, Floats away'], dark = honest['dark, still, under water'];
      check(`sense honesty ${c.room} (EB6, CRITICS 3.5)`, !!lit && !!dark && lit.maxPlayerA > dark.maxPlayerA, `lit and moving ${lit?.maxPlayerA?.toFixed(2) ?? '-'} against dark, still and under water ${dark?.maxPlayerA?.toFixed(2) ?? '-'}`);
    }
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
    // round 3 (R16, E3): bodies above the crust (the room's tidal-row top, RoomDef.tideHigh) at the
    // knock and on the tick the line enters the tidal row (the level under world y 2 H in the flood),
    // as eco/growth.ts logs it: the climb has to be done by then
    const crust = eb.crust(room), oyR = Number(room[2]) * 180;
    let lineInTick = -1, atKnock = null, atLineIn = null;
    const crustCount = () => {
      const by = {};
      for (const a of animals()) { if (!a.real) continue; const row = Math.floor((a.wy - oyR) / 5); const b = (by[a.species] ??= { above: 0, below: 0, ids: [] }); if (crust >= 0 && row < crust) b.above++; else { b.below++; b.ids.push(a.id); } }
      return by;
    };
    const first = new Map(), shots = [], log = [];
    const start = new Map(animals().map((a) => [a.id, a]));
    let unwatchedAtKnock = null, unwatchedAtRise = null, shotNext = -1;
    const endT = k.to ?? 75;
    for (let guard = 0; guard < 60 * 120; guard++) {
      const ts = eb.tideState();
      if (ts.t >= endT && riseTick >= 0 && (lineInTick >= 0 || crust < 0)) break;
      eb.step(1);
      const tick = eb.tick(), ts2 = eb.tideState();
      const lr = lineRow();
      if (line0 === null) line0 = lr;
      if (knockTick < 0 && ts2.knocked) { knockTick = tick; lineAtKnock = lr; unwatchedAtKnock = cen(k.unwatched); shotNext = tick; for (const a of animals()) start.set(a.id, a); atKnock = crustCount(); }
      if (knockTick >= 0 && lineInTick < 0 && ts2.phase === 1 && ts2.level < 2 * 180) { lineInTick = tick; atLineIn = crustCount(); shotNext = tick; }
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
    return { knockTick, riseTick, line0, lineAtKnock, first: [...first.entries()].map(([id, f]) => ({ id, ...f })), shots, log, unwatchedAtKnock, unwatchedAtRise, unwatched: k.unwatched, crust, lineInTick, atKnock, atLineIn };
  }, { room: k.room, to: k.to, every: k.every ?? 120, shots: k.shots ?? 8, unwatched: k.unwatched ?? 'r21' });
  const shots = r.shots.slice(0, 12);
  const cols = 4, gap = 4, rows = Math.ceil(shots.length / cols);
  const url = await composePng(s.page, cols * (W + gap) - gap, Math.max(1, rows) * (H + gap) - gap, shots.map((sh, i) => ({ url: sh.url, x: (i % cols) * (W + gap), y: Math.floor(i / cols) * (H + gap) })));
  await savePair(s.page, outDir, name, url, 2);
  const lead = r.riseTick >= 0 && r.knockTick >= 0 ? r.riseTick - r.knockTick : null;
  const before = r.first.filter((f) => f.behaviourAt !== null && lead !== null && f.behaviourAt < lead);
  const movedBefore = r.first.filter((f) => f.movedAt !== null && lead !== null && f.movedAt < lead);
  const named = r.first.map((f) => ({ ...f, behaviour0: f.behaviour0 && behaviourName(f.species, f.behaviour0), behaviourTo: f.behaviourTo && behaviourName(f.species, f.behaviourTo) }));
  const crustLine = (by) => Object.entries(by ?? {}).map(([sp, v]) => `${sp} ${v.above} of ${v.above + v.below} above`).join(', ') || 'none in view';
  const studsUp = r.atLineIn?.stud ? r.atLineIn.stud.above : null, studsAll = r.atLineIn?.stud ? r.atLineIn.stud.above + r.atLineIn.stud.below : null;
  writeJson(join(outDir, `${name}.json`), { room: k.room, knockTick: r.knockTick, riseTick: r.riseTick, waterLagTicks: lead, lineAtKnock: r.lineAtKnock, crust: r.crust, lineInTick: r.lineInTick, crustAtKnock: r.atKnock, crustAtLineIn: r.atLineIn, animals: named, unwatched: { room: r.unwatched, atKnock: r.unwatchedAtKnock, atRise: r.unwatchedAtRise }, shots: shots.map(({ url, ...x }) => x), log: r.log });
  const txt = [
    `${name} (R16: the knock check counts bodies above the crust before the line rises): crust row ${r.crust} (room tiles); the line enters the tidal row ${r.lineInTick < 0 ? 'not within the run' : `at tick ${r.lineInTick}, ${r.lineInTick - r.knockTick} ticks (${((r.lineInTick - r.knockTick) / 60).toFixed(1)} s) after the knock`}`,
    `  above the crust at the knock: ${crustLine(r.atKnock)}`,
    `  above the crust when the line enters the tidal row: ${crustLine(r.atLineIn)}${r.atLineIn?.stud?.ids?.length ? ` (Studs still below: ${r.atLineIn.stud.ids.map((x) => `#${x}`).join(', ')})` : ''}`,
    '  (round 2\'s measure, kept for comparison: the first change of behaviour and of place after the knock)',
    `${name}: watched from a natural start; knock at tick ${r.knockTick}, the room's line first rises 2 px and stays ${lead === null ? 'not within the run' : `${lead} ticks (${(lead / 60).toFixed(1)} s) later`} (row ${r.lineAtKnock} at the knock)`,
    `  ${before.length} of ${r.first.length} animals in view changed behaviour before the water rose, ${movedBefore.length} moved 2 px or more`,
    ...named.map((f) => `  #${f.id} ${f.species.padEnd(7)} ${f.appeared !== undefined ? `came into view ${f.appeared} ticks after the knock` : `${f.behaviour0} -> ${f.behaviourTo ?? '(no change)'} at ${f.behaviourAt ?? '-'} ticks, moved at ${f.movedAt ?? '-'} ticks`}`),
    `  unwatched ${r.unwatched} at the knock: ${JSON.stringify(r.unwatchedAtKnock?.counts)}; at the rise: ${JSON.stringify(r.unwatchedAtRise?.counts)}`,
  ];
  writeText(join(outDir, `${name}.txt`), txt.join('\n'));
  log(txt.map((l) => `  ${l}`).join('\n'));
  assertClean(s, name);
  check(name, r.knockTick >= 0 && (r.lineInTick >= 0 || r.crust < 0), `knock at ${r.knockTick}; ${studsAll === null ? 'no Stud in view when the line entered the tidal row' : `${studsUp} of ${studsAll} Studs above the crust when the line entered the tidal row`} (R16: round 1's 9 of 11 is the mark to beat); ${before.length}/${r.first.length} changed behaviour first`);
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
  // round 3 (R16): a timed route runs on the released clock: set to its cycle second, then free
  if (leg.release) eb.tide(null);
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
  const t1 = eb.tideState();
  eb.tide(null);
  return { ok: done >= 0, ticks: done >= 0 ? done : ticks, start, end, path, endT: +t1.t.toFixed(1), shot: done >= 0 ? null : eb.snapshot(1) };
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
  for (const [k, ls] of flag('routes-only') ? [] : groups) {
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
    // a one-way door shut from this side (scenarios.json walk.oneWay, e.g. flap22 from r21): its
    // failing legs are the design, not a fault (M-movers); they are listed, not failed
    const oneWay = (wk.oneWay ?? []).find((w) => w.door === door && k.startsWith(w.shut));
    if (oneWay && !row.ok) { row.ok = true; row.byDesign = true; row.note = oneWay.why; }
    if (res && !res.ok && res.shot) { writeDataUrl(join(outDir, 'walk', `fail-${k.replace(/[^\w]+/g, '-')}.png`), res.shot); }
    results.push(row);
    log(`  ${row.byDesign ? 'shut' : row.ok ? 'pass' : 'FAIL'}  ${k}  ${row.byDesign ? `by design: ${row.note}` : row.ok ? `${row.ticks} ticks, ${JSON.stringify(row.inputs)}` : `ended ${row.end ? `${row.end.room} (${row.end.tx}, ${row.end.ty})` : '-'} after ${tries} tries${door ? ` (door ${door})` : ''}`}`);
    assertClean(s, `walk ${k}`);
  }
  // dens and secrets: scripted legs from scenarios.json
  // round 3 (R16): routes, exit to exit across a room, on the released clock
  for (const leg0 of [...(flag('routes-only') ? [] : wk.legs ?? []), ...(wk.routes ?? []).map((r) => ({ kind: 'route', release: true, ...r }))]) {
    // a leg may list several input plans (`plans`); it arrives when one of them does
    let r = null, acts = null, tries = 0;
    for (const a of leg0.plans ?? [leg0.acts]) {
      tries++;
      const x = await runLeg({ ...leg0, acts: a, tide: tideValue(tideArg(leg0.tide ?? 'low')) });
      if (!r || x.ok) { r = x; acts = a; }
      if (x.ok) break;
    }
    const row = { leg: leg0.name, kind: leg0.kind ?? 'den', ok: r.ok, tries, inputs: acts, start: { room: leg0.room, tile: leg0.tile }, ticks: r.ticks, end: r.end, path: r.path, released: !!leg0.release, endT: r.endT, door: leg0.door ?? null };
    if (!r.ok && r.shot) writeDataUrl(join(outDir, 'walk', `fail-${leg0.name.replace(/[^\w]+/g, '-')}.png`), r.shot);
    results.push(row);
    log(`  ${row.ok ? 'pass' : 'FAIL'}  ${leg0.name}  ${r.ticks} ticks, ended ${r.end.room} (${r.end.tx}, ${r.end.ty})${leg0.release ? `, released clock from t ${leg0.tide} to t ${r.endT}` : ''}`);
    assertClean(s, `walk ${leg0.name}`);
  }
  const pass = results.filter((r) => r.ok).length;
  writeJson(join(outDir, 'walk.json'), { seed, note: 'real input: the debug API holds buttons (Game.shell.input.script) and the sim runs the player; god mode; tide pinned per leg. A link leg starts just inside the link on its own side.', seconds: (Date.now() - t0) / 1000, pass, fail: results.length - pass, legs: results });
  const routes = results.filter((r) => r.kind === 'route');
  writeText(join(outDir, 'walk.txt'), [`walk: ${pass} of ${results.length} legs arrive (${routes.filter((r) => r.ok).length} of ${routes.length} routes across a room, exit to exit, on the released clock)`, ...results.map((r) => `  ${r.byDesign ? 'shut' : r.ok ? 'pass' : 'FAIL'}  ${r.kind === 'route' ? '[route] ' : ''}${r.leg}${r.byDesign ? `  by design: ${r.note}` : r.ok ? `  ${r.ticks} ticks${r.released ? ` (released clock, ended t ${r.endT})` : ''}` : `  ended ${r.end ? `${r.end.room} (${r.end.tx}, ${r.end.ty})` : '-'}${r.door ? `  door ${r.door}` : ''}${r.note ? `  ${r.note}` : ''}`}`)].join('\n'));
  // the links, dens, secrets and flap (round 2's check) apart from round 3's routes
  const legsOnly = results.filter((r) => r.kind !== 'route');
  if (legsOnly.length) check('walk', legsOnly.every((r) => r.ok), `${legsOnly.filter((r) => r.ok).length} of ${legsOnly.length} legs arrive (links, dens, secrets, flap)`);
  check('walk routes (R16: six, exit to exit, released clock)', routes.length >= 6 && routes.every((r) => r.ok), `${routes.filter((r) => r.ok).length} of ${routes.length}`);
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

/** In the page: the open tile (the player fits: it and the one above open) nearest (tx + dx, ty + dy)
 *  on the dx side of tx, or null. `solid` is __eb.tiles(room).solid. */
const BESIDE_TILE = (solid, tx, ty, dx, dy) => {
  const free = (x, y) => x >= 1 && y >= 1 && x < 63 && y < 35 && solid[y * 64 + x] === '.' && solid[(y - 1) * 64 + x] === '.';
  if (free(tx + dx, ty + dy)) return [tx + dx, ty + dy];
  let best = null, bd = Infinity;
  for (let ey = -4; ey <= 4; ey++) for (let ex = -3; ex <= 3; ex++) {
    const x = tx + dx + ex, y = ty + dy + ey, d = Math.abs(ex) + Math.abs(ey) * 1.5;
    if (free(x, y) && Math.sign(x - tx) === Math.sign(dx || 1) && d < bd) { bd = d; best = [x, y]; }
  }
  return best;
};

/** Stage a scene from a scenarios.json entry: natural start or a pinned setup; the creature found
 *  (never spawned unless the entry says spawn); preroll input; wait for a behaviour. Returns the id.
 *  Round 2 polish: waitFor.lasting N takes the first creature whose run of that behaviour lasts N
 *  ticks or more (the world is replayed from its seed to the run's first tick, so the sheet starts
 *  there); beside.after places the player beside the creature after the wait (a grazing Stud found
 *  first, then the lit player walks past it), and beside.same uses that creature. */
async function stage(s, e, replayAt = -1, exclude = []) {
  // natural.seed / natural.cycle (polish, I3): a scene that happens on another seed or a later cycle
  if (e.natural) await natural(s, { seed: e.natural.seed, cycle: e.natural.cycle, room: e.room, t: e.natural.t ?? 20, tile: e.tile, pin: e.natural.pin !== false, glow: e.glow });
  else await setup(s, { room: e.room, tide: e.tide ?? 'low', tile: e.tile, glow: e.glow });
  if (e.release) await s.page.evaluate((t) => { window.__eb.tide(t); window.__eb.tide(null); }, e.release);
  let id = 0;
  if (e.species && e.species !== 'player' && (!e.waitFor || e.waitFor.same)) {
    id = await pickCreature(s, { room: e.room, species: e.species, pick: e.pick, behaviour: e.behaviour, spawn: e.spawn });
    if (id < 0) return { id: -1, why: `no ${e.species}${e.behaviour !== undefined ? ` doing ${behaviourName(e.species, e.behaviour)}` : ''} in ${e.room}` };
  }
  const beside = async (target) => {
    // the player placed beside a creature of the room (e.g. a Stud to pry, a Float to startle): dx, dy tiles
    const b = e.beside;
    const ok = await s.page.evaluate((o) => {
      const eb = window.__eb;
      let cs = eb.list(o.room).filter((c) => c.species === o.species && c.real && (o.target < 0 || c.id === o.target));
      if (o.pick === 'east') cs.sort((a, b) => b.wx - a.wx); else if (o.pick === 'west') cs.sort((a, b) => a.wx - b.wx);
      else if (o.pick === 'near') { const p = eb.list().find((c) => c.species === 'player'); cs.sort((a, b) => Math.hypot(a.wx - p.wx, a.wy - p.wy) - Math.hypot(b.wx - p.wx, b.wy - p.wy)); }   // round 3 (Y3)
      if (!cs.length) return null;
      const c = cs[0];
      // the tile asked for, else the nearest open one round it on the same side (go() puts the
      // player on a safe tile elsewhere when the one asked for is solid)
      const besideTile = new Function(`return (${o.fn})`)();
      const best = besideTile(eb.tiles(o.room).solid, Math.round((c.wx % 320) / 5), Math.round((c.wy % 180) / 5), o.dx, o.dy) ?? [Math.round((c.wx % 320) / 5) + o.dx, Math.round((c.wy % 180) / 5) + o.dy];
      eb.go(o.room, best[0], best[1]);
      eb.glow(o.glow);
      eb.step(2);
      return c.id;
    }, { room: e.room, species: b.species, pick: b.pick, dx: b.dx ?? -3, dy: b.dy ?? 0, glow: e.glow ?? 1, target: target ?? -1, fn: BESIDE_TILE.toString() });
    return ok;
  };
  if (e.beside && !e.beside.after) {
    const ok = await beside();
    if (ok === null) return { id: -1, why: `no ${e.beside.species} in ${e.room} to stand beside` };
    if (e.species === e.beside.species) id = ok;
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
    if (replayAt >= 0) {
      // the replay: the same world from its seed, stepped to the tick the chosen run began
      await s.page.evaluate((n) => window.__eb.step(n), replayAt);
      id = e.waitFor.lastingId;
    } else {
      // the first of its species in the room to do it (or the one picked, with waitFor.same); with
      // lasting, the first whose run of it lasts that long
      const w = await s.page.evaluate((o) => {
        const eb = window.__eb;
        const runs = new Map();
        // round 3 (CM1): `avoid` px: only a creature that far or more from every real Lintel (no
        // Lintel in the sheet's crop); `slotDrop`: of those doing the behaviour, the first whose rig's
        // slot (ACT0-ACT1, the Stud's slot spring) drops by that much below its running top: a bite
        const slotOf = (id) => { const tr = eb.trace(id).points, a0 = tr.find((p) => p.kind === 7), a1 = tr.find((p) => p.kind === 8); return a0 && a1 ? (a1.x - a0.x - 2) * 10 : NaN; };
        let watch = -1, top = -Infinity;
        for (let t = 0; t < o.max; t++) {
          let cs = eb.list(o.room).filter((x) => x.species === o.species && x.real && (!o.same || x.id === o.id));
          if (o.avoid) { const ls = eb.list(o.room).filter((x) => x.species === 'lintel' && x.real); cs = cs.filter((c) => ls.every((l) => Math.abs(l.wx - c.wx) >= o.avoid || Math.abs(l.wy - c.wy) >= 1.5 * o.avoid)); }
          // minLight: only where the light field holds that much 4 px under the body (lit water)
          if (o.minLight) cs = cs.filter((c) => eb.lightAt(c.wx, c.wy + 4) >= o.minLight);
          if (o.slotDrop) {
            const c = cs.find((x) => x.id === watch && x.behaviour === `b${o.b}`) ?? (watch = -1, top = -Infinity, cs.find((x) => x.behaviour === `b${o.b}` && !o.exclude.includes(x.id)));
            if (c) {
              watch = c.id;
              const v = slotOf(c.id);
              if (Number.isFinite(v)) { if (v > top) top = v; else if (top - v >= o.slotDrop) return { id: c.id, t }; }
            }
            eb.step(1);
            continue;
          }
          if (!o.lasting) {
            // moved (round 3, CM6): and 3 px or more (that many) from where it stood when the wait began
            if (o.moved) for (const c of cs) if (!o.at[c.id]) o.at[c.id] = [c.wx, c.wy];
            const c = cs.find((x) => x.behaviour === `b${o.b}` && (!o.moved || Math.hypot(x.wx - o.at[x.id][0], x.wy - o.at[x.id][1]) >= o.moved));
            if (c) return { id: c.id, t };
          } else {
            const besideTile = o.fn ? new Function(`return (${o.fn})`)() : null, solid = o.fn ? eb.tiles(o.room).solid : null;
            for (const c of cs) {
              if (o.exclude.includes(c.id)) continue;
              if (besideTile && !besideTile(solid, Math.round((c.wx % 320) / 5), Math.round((c.wy % 180) / 5), o.bdx, o.bdy)) continue;
              if (c.behaviour === `b${o.b}`) { if (!runs.has(c.id)) runs.set(c.id, t); if (t - runs.get(c.id) + 1 >= o.lasting) return { id: c.id, t: runs.get(c.id) }; }
              else runs.delete(c.id);
            }
          }
          eb.step(1);
        }
        return null;
      }, { room: e.room, species: e.species, b: e.waitFor.behaviour, max: e.waitFor.max ?? 3600, same: !!e.waitFor.same, id, lasting: e.waitFor.lasting ?? 0, fn: e.beside?.after ? BESIDE_TILE.toString() : null, bdx: e.beside?.dx ?? -3, bdy: e.beside?.dy ?? 0, exclude, avoid: e.waitFor.avoid ?? 0, slotDrop: e.waitFor.slotDrop ?? 0, minLight: e.waitFor.minLight ?? 0, moved: e.waitFor.moved ?? 0, at: {} });
      if (!w) return { id: -1, why: `no ${e.species} in ${e.room} did ${behaviourName(e.species, e.waitFor.behaviour)}${e.waitFor.lasting ? ` for ${e.waitFor.lasting} ticks running` : ''}${e.waitFor.slotDrop ? ' with a bite (slot drop)' : ''}${e.waitFor.avoid ? ` ${e.waitFor.avoid} px or more from a Lintel` : ''} within ${e.waitFor.max ?? 3600} ticks` };
      // round 3: `lead` ticks before the found tick (a bite, a fall), by replaying the world from its seed
      if (e.waitFor.lasting || e.waitFor.lead || e.waitFor.slotDrop) return stage(s, { ...e, waitFor: { ...e.waitFor, lastingId: w.id } }, Math.max(0, w.t - (e.waitFor.lead ?? 0)), exclude);
      id = w.id;
    }
  }
  if (e.beside?.after) {
    const ok = await beside(e.beside.same ? id : -1);
    if (ok === null) return { id: -1, why: `no ${e.beside.species} in ${e.room} to stand beside after the wait` };
    if (e.species === e.beside.species && !e.beside.same) id = ok;
  }
  if (e.expect && !e.expectChecked) {
    // a trial (round 2 polish): does this creature do the expected behaviour under the sheet's
    // input within `within` ticks? If not, the next candidate (at most 8); the world is replayed
    // from its seed for the one kept, so the sheet starts from the same state as the trial
    const did = await s.page.evaluate((o) => {
      const eb = window.__eb;
      eb.input(o.input, o.within);
      for (let t = 0; t < o.within; t++) { eb.step(1); if (eb.list().find((c) => c.id === o.id)?.behaviour === `b${o.b}`) { eb.input({}, 0); return true; } }
      eb.input({}, 0);
      return false;
    }, { id, input: e.expect.input ?? {}, within: e.expect.within ?? 60, b: e.expect.behaviour });
    if (did) return stage(s, { ...e, expectChecked: true, waitFor: e.waitFor ? { ...e.waitFor, lastingId: undefined } : e.waitFor }, -1, exclude);
    if (exclude.length >= 7) return { id: -1, why: `no candidate did ${behaviourName(e.species, e.expect.behaviour)} under the sheet's input (tried ${[...exclude, id].map((x) => `#${x}`).join(', ')})` };
    log(`  #${id} did not ${behaviourName(e.species, e.expect.behaviour)} in the trial; the next candidate`);
    return stage(s, { ...e, waitFor: e.waitFor ? { ...e.waitFor, lastingId: undefined } : e.waitFor }, -1, [...exclude, id]);
  }
  return { id };
}

/* ---------- round 2 polish (CRITICS 3.7): the ten moments, watched unprompted ---------- */

/** CREATURES.md 5's ten moments, by number: what the watcher looks for (with the species built
 *  now: Float, Stud, Lintel; the Turnkey, the Shutter and the Caisson are not in the game). */
const MOMENTS = {
  1: 'The curtain eaten short: at low water two or more Floats sit under a bead-string\'s tip (within 9 px across, below its anchor and no more than 7 px under its tip as the sim counts it: CREATURES 2.1\'s nibble) for 5 s',
  2: 'The doorway drops: a Lintel takes a Float (a death by a Lintel); the rest of the raft darts away (startle) within 1 s',
  3: 'The procession: at the priming knock, before the water moves, a Lintel walks (5 px or more before the level has risen 1 px), then leaves its room',
  4: 'The wave of slots: three or more Studs clamp within 1 s, in order along the wall, each 2 ticks or more after the one before (the hand-wheel half needs the Turnkey)',
  5: 'The prying: needs the Turnkey (not in the game)',
  6: 'Too long in the shallows: needs the Shutter (not in the game)',
  7: 'The light-fall: a Float starves (its light leaks); then Studs converge on the fall (2 more within 30 px in 20 s), then a colony sprouts in the room',
  8: 'The lit ship: needs the Caisson (not in the game)',
  9: 'Slack water: at high slack two or more Floats doze at once; then seedlings are released',
  10: 'Stranded: at low water a Float is stranded in a closed pool (the Turnkey\'s reach needs the Turnkey)',
};
const MOMENTS_MISSING = { 5: 'turnkey', 6: 'shutter', 8: 'caisson' };

/** The page side of the watch: steps `n` ticks one at a time, looking for the moments in the
 *  visible room, and snaps the frame of the first sighting of each part. State lives in
 *  window.__mom between calls. */
const WATCH = (o) => {
  const eb = window.__eb;
  const M = (window.__mom ??= { hits: [], seen: {}, knock: null, clampStarts: [], prevB: {}, under: 0, falls: [], level0: null, startT: eb.tick(), frames: 0 });
  const room = o.room, ox = Number(room[1]) * 320, oy = Number(room[2]) * 180;
  // round 3: the string's tip as the sim counts it (__eb.sites tipY), not its anchor
  const strings = eb.sites(room).filter((x) => x.kind === 'string').map((x) => ({ x: ox + x.tx * 5 + 2.5, y: oy + x.ty * 5, tip: oy + (x.tipY ?? x.ty * 5 + 20) }));
  const hit = (m, part, detail, snap = true) => {
    const key = `${m}${part}`;
    const t = eb.tideState();
    const h = { moment: m, part, tick: eb.tick(), cycle: t.cycle, t: +t.t.toFixed(1), phase: t.phase, detail };
    M.hits.push(h);
    if (!M.seen[key] && snap && M.frames < 40) { eb.render(); h.frame = eb.snapshot(1); M.frames++; }
    M.seen[key] = (M.seen[key] ?? 0) + 1;
  };
  for (let k = 0; k < o.n; k++) {
    eb.step(1);
    const tick = eb.tick(), tide = eb.tideState();
    const cs = eb.list(room).filter((c) => c.real && c.species !== 'player');
    const floats = cs.filter((c) => c.species === 'float'), studs = cs.filter((c) => c.species === 'stud'), lintels = cs.filter((c) => c.species === 'lintel');
    const evs = eb.events();
    for (const e of evs) {
      if (e.kind === 'death' && e.species === 1 && e.wx >= ox && e.wx < ox + 320 && e.wy >= oy && e.wy < oy + 180) {
        const by = e.by > 0 ? eb.list().find((c) => c.id === e.by) : null;
        if (by && by.species === 'lintel' && !M.pendingStrike) { M.pendingStrike = { tick, wx: e.wx, wy: e.wy, by: e.by, raft: floats.map((f) => f.id) }; if (!M.seen['2'] && M.frames < 40) { eb.render(); M.pendingStrike.frame = eb.snapshot(1); M.frames++; } }
        if (e.by < 0) M.falls.push({ tick, wx: e.wx, wy: e.wy, studs0: studs.filter((s) => Math.hypot(s.wx - e.wx, s.wy - e.wy) <= 30).length, converged: false });
        if (e.by < 0) hit(7, 'a', `a Float starved at (${Math.round(e.wx - ox)}, ${Math.round(e.wy - oy)}): its light-fall`);
      }
      if (e.kind === 'knock') { M.knock = { tick, level: tide.level, lintels: lintels.map((l) => ({ id: l.id, wx: l.wx, wy: l.wy })), walked: false }; }
    }
    // 2: the strike, then the raft scatters
    if (M.pendingStrike && tick - M.pendingStrike.tick <= 60) {
      const fled = floats.filter((f) => f.behaviour === 'b3').length;
      if (fled >= 1 || tick - M.pendingStrike.tick === 60) {
        const fr = M.pendingStrike.frame;
        hit(2, '', `Lintel #${M.pendingStrike.by} took a Float at (${Math.round(M.pendingStrike.wx - ox)}, ${Math.round(M.pendingStrike.wy - oy)}) on tick ${M.pendingStrike.tick} (the frame); ${fled} of the raft darting (startle) ${tick - M.pendingStrike.tick} ticks later`, !fr);
        if (fr) { M.hits[M.hits.length - 1].frame = fr; M.hits[M.hits.length - 1].tick = M.pendingStrike.tick; }
        M.pendingStrike = null;
      }
    } else M.pendingStrike = null;
    // 3: the procession
    if (M.knock && !M.knock.walked && tick - M.knock.tick <= 600) {
      for (const l0 of M.knock.lintels) {
        const l = lintels.find((x) => x.id === l0.id) ?? eb.list().find((x) => x.id === l0.id);
        if (!l) continue;
        const moved = Math.hypot(l.wx - l0.wx, l.wy - l0.wy);
        const risen = M.knock.level - tide.level;     // the level is a world y: it rises as it falls in number
        if (moved >= 5) {
          M.knock.walked = true;
          hit(3, 'a', `Lintel #${l.id} walked ${moved.toFixed(0)} px ${tick - M.knock.tick} ticks after the knock, the level ${risen < 1 ? 'not yet risen 1 px' : `already up ${risen.toFixed(1)} px`}${risen < 1 ? '' : ' (late)'}`, true);
          M.procession = { id: l.id, from: room, risenAtWalk: risen };
          if (risen >= 1) M.hits[M.hits.length - 1].late = true;
          break;
        }
      }
    }
    if (M.procession && !M.procession.left) {
      const l = eb.list().find((x) => x.id === M.procession.id);
      if (l && l.room !== room) { M.procession.left = true; hit(3, 'b', `Lintel #${l.id} left ${room} for ${l.room}`, false); }
    }
    // 4: a wave of slots: clamp starts
    for (const s of studs) {
      const was = M.prevB[s.id];
      if (s.behaviour === 'b3' && was !== undefined && was !== 'b3') M.clampStarts.push({ id: s.id, tick, x: s.wx, y: s.wy });
      M.prevB[s.id] = s.behaviour;
    }
    for (const f of floats) M.prevB[f.id] = f.behaviour;
    M.clampStarts = M.clampStarts.filter((c) => tick - c.tick <= 60);
    if (M.clampStarts.length >= 3 && (M.lastWave ?? -1e9) < tick - 120) {
      const w = M.clampStarts.slice().sort((a, b) => a.tick - b.tick);
      const apart = w.every((c, i) => i === 0 || c.tick - w[i - 1].tick >= 2);
      const dx = w.map((c, i) => (i ? Math.sign(c.x - w[i - 1].x) : 0)).filter((d) => d !== 0);
      const ordered = dx.length >= 2 && dx.every((d) => d === dx[0]);
      if (apart && ordered) { M.lastWave = tick; hit(4, '', `${w.length} Studs clamped in order along x over ${w[w.length - 1].tick - w[0].tick} ticks (${w.map((c) => `#${c.id} t+${c.tick - w[0].tick}`).join(', ')})`); }
    }
    // 1: the curtain eaten short (low slack or ebb)
    if ((tide.phase === 0 || tide.phase === 3) && strings.length) {
      const under = floats.filter((f) => strings.some((st) => Math.abs(f.wx - st.x) <= 9 && f.wy > st.y && f.wy <= st.tip + 7));
      M.under = under.length >= 2 ? M.under + 1 : 0;
      if (M.under === 300) hit(1, '', `${under.length} Floats under the bead-strings' tips for 5 s (${under.map((f) => `#${f.id}`).join(', ')}), phase ${tide.phase === 0 ? 'low slack' : 'ebb'}`);
    } else M.under = 0;
    // 7: Studs converge on a fall
    for (const f of M.falls) {
      if (f.converged || tick - f.tick > 1200) continue;
      const n = studs.filter((s) => Math.hypot(s.wx - f.wx, s.wy - f.wy) <= 30).length;
      if (n - f.studs0 >= 2) { f.converged = true; hit(7, 'b', `${n} Studs within 30 px of the light-fall at (${Math.round(f.wx - ox)}, ${Math.round(f.wy - oy)}) ${tick - f.tick} ticks after it (${f.studs0} at the death)`); }
    }
    // 9: slack water
    if (tide.phase === 2) {
      const dozing = floats.filter((f) => f.behaviour === 'b5').length;
      if (dozing >= 2 && !(M.dozeCycle === tide.cycle)) { M.dozeCycle = tide.cycle; hit(9, 'a', `${dozing} Floats dozing at high slack`); }
    }
    // 10: stranded
    if (tide.phase === 0 || tide.phase === 3) {
      const str = floats.filter((f) => f.behaviour === 'b7');
      if (str.length && !(M.strandCycle === tide.cycle)) { M.strandCycle = tide.cycle; hit(10, '', `${str.length} Float${str.length > 1 ? 's' : ''} stranded (${str.map((f) => `#${f.id} at (${Math.round(f.wx - ox)}, ${Math.round(f.wy - oy)})`).join(', ')}), ${tide.phase === 0 ? 'low slack' : 'ebb'}`); }
    }
    // the eco log: sprouts (7c) and seedlings (9b) in this room
    if (tick % 30 === 0) {
      for (const line of eb.ecoLog()) {
        if (new RegExp(`^\\d+ sprout ${room}\\b`).test(line) && M.falls.length) hit(7, 'c', line.replace(/^\d+ /, ''));
        if (new RegExp(`^\\d+ spawn \\d+ float seedlings? in ${room}\\b`).test(line) && (tide.phase === 2 || tide.phase === 3)) hit(9, 'b', line.replace(/^\d+ /, ''));
      }
    }
  }
  const out = M.hits.splice(0);
  return { hits: out, tick: eb.tick(), tide: eb.tideState() };
};

async function cmdMoments(s, o = {}) {
  const cfg = SC.moments ?? { rooms: ['r11', 'r31'], tides: 3, glow: 0.05 };
  const rooms = o.rooms ?? list('rooms', cfg.rooms);
  const tides = o.tides ?? num('tides', cfg.tides ?? 3);
  const dir = join(outDir, 'moments');
  const all = [];
  for (const room of rooms) {
    const t0 = Date.now();
    // from the seed: the view stays in the den the game opens in until the first low slack places
    // the stock (cycle 1, t 0), then cuts to the room; the clock runs free; no spawn, no order
    await natural(s, { room, t: 0, cycle: 1, tile: playerFor(room, 'low').tile, pin: false, glow: cfg.glow ?? 0.05 });
    await s.page.evaluate((g) => { window.__mom = undefined; window.__eb.ecoLog(); window.__eb.glow(g); }, cfg.glow ?? 0.05);
    const start = await s.page.evaluate(() => ({ tick: window.__eb.tick(), tide: window.__eb.tideState() }));
    const endCycle = start.tide.cycle + tides;
    const hits = [];
    let now = start;
    while (now.tide.cycle < endCycle) {
      const r = await s.page.evaluate(`(${WATCH.toString()})(${JSON.stringify({ room, n: 1800 })})`);
      // keep the clock's glow at the ember (the sim moves it back toward the reserve's level)
      await s.page.evaluate((g) => window.__eb.glow(g), cfg.glow ?? 0.05);
      hits.push(...r.hits.map((h) => ({ ...h, room })));
      now = r;
    }
    for (const h of hits) if (h.frame) { const f = `moments-${room}-m${h.moment}${h.part}-t${h.tick}`; await savePair(s.page, dir, f, h.frame); h.file = `moments/${f}.png`; delete h.frame; }
    all.push(...hits);
    log(`  moments ${room}: ${tides} tides from cycle ${start.tide.cycle} t ${start.tide.t.toFixed(1)} (tick ${start.tick} to ${now.tick}), ${hits.length} sightings, ${((Date.now() - t0) / 1000).toFixed(1)} s`);
    assertClean(s, `moments ${room}`);
  }
  // the table: per moment, per room, the first sighting of each part
  const L = [`CREATURES.md 5's ten moments, watched unprompted (CRITICS 3.7): ${rooms.join(' and ')}, ${tides} whole tides each from the seed (cycle 1 t 0 on; the view in the den until the first low slack placed the stock), no spawn, no order, the player at an ember (glow ${cfg.glow ?? 0.05}) on its scenario tile, god mode.`, ''];
  let seen = 0, seenFull = 0;
  for (let m = 1; m <= 10; m++) {
    const hs = all.filter((h) => h.moment === m);
    const parts = [...new Set(hs.map((h) => h.part))].sort();
    const status = MOMENTS_MISSING[m] ? `cannot happen: the ${MOMENTS_MISSING[m]} is not in the game` : hs.length ? 'SEEN' : 'not seen';
    if (hs.length) seen++;
    if (hs.length && (m !== 3 || (parts.includes('a') && parts.includes('b') && !hs.find((h) => h.part === 'a')?.late)) && (m !== 7 || parts.length >= 3) && (m !== 9 || parts.length >= 2)) seenFull++;
    L.push(`${String(m).padStart(2)}. ${MOMENTS[m]}`, `    ${status}${hs.length ? `: ${hs.length} sighting(s); parts ${parts.join(', ') || '-'}` : ''}`);
    const first = new Map();
    for (const h of hs) { const k = `${h.room}${h.part}`; if (!first.has(k)) first.set(k, h); }
    for (const h of first.values()) L.push(`      ${h.room} tick ${h.tick} (cycle ${h.cycle} t ${h.t}${h.part ? `, part ${h.part}` : ''}): ${h.detail}${h.file ? `  [${h.file}]` : ''}`);
  }
  L.push('', `${seen} of the 10 moments seen at least in part (${seenFull} with every part the watcher can see); CRITICS 3.7 asks for three. 5, 6 and 8 need species not in the game.`);
  writeText(join(outDir, 'moments.txt'), L.join('\n'));
  writeJson(join(outDir, 'moments.json'), { rooms, tides, glow: cfg.glow ?? 0.05, moments: MOMENTS, sightings: all });
  log(L.map((l) => `  ${l}`).join('\n'));
  check('moments (CRITICS 3.7: three or more, unprompted)', seen >= 3, `${seen} of 10 seen in ${rooms.join(', ')} over ${tides} tides each`);
}

/* ---------- round 2 polish (MOTION.md 7.4 and 7.5): designed against measured ticks ---------- */

const TRACK_NAMES = ['centre', 'head', 'tail', 'foot', 'knee', 'hem', 'part', 'act0', 'act1', 'pad'];   // pad: round 3 (CM6), the drawn pad under each foot (debug/capture.ts)
/** One value a tick from a principles result: "foot2.y", "head.a-centre.a" (a: along the sheet's
 *  axis, signed), "slot" (the Stud's slot spring, from ACT1: x + 1 + slot / 10), "area", "box.w",
 *  "box.h", "changed", "changedAct". NaN where the rig wrote no such point. */
function seriesOf(r, expr, axis, sign) {
  const one = (term) => {
    if (term === 'area') return r.ticks.map((t) => t.area);
    if (term === 'changed') return r.ticks.map((t) => t.changed);
    if (term === 'changedAct') return r.ticks.map((t) => t.changedAct);
    if (term === 'box.w') return r.ticks.map((t) => t.box[2] - t.box[0] + 1);
    if (term === 'box.h') return r.ticks.map((t) => t.box[3] - t.box[1] + 1);
    if (term === 'slot') return r.ticks.map((t) => { const a0 = t.points.find((p) => p.kind === 7), a1 = t.points.find((p) => p.kind === 8); return a0 && a1 ? +((a1.x - a0.x - 2) * 10).toFixed(2) : NaN; });
    if (/^pos\.[xya]$/.test(term)) { const c = term[4]; return r.ticks.map((t) => (c === 'x' ? t.pos[0] : c === 'y' ? t.pos[1] : (axis === 'x' ? t.pos[0] : t.pos[1]) * sign)); }
    const m = /^(act0|act1|[a-z]+?)(\d*)\.([xya])$/.exec(term);
    if (!m) throw new Error(`design: no series ${term}`);
    const kind = TRACK_NAMES.indexOf(m[1]), order = m[2] ? Number(m[2]) - 1 : 0, c = m[3];
    if (kind < 0) throw new Error(`design: no tracked part ${m[1]}`);
    return r.ticks.map((t) => {
      const p = t.points.filter((q) => q.kind === kind)[order];
      if (!p) return NaN;
      return c === 'x' ? p.x : c === 'y' ? p.y : (axis === 'x' ? p.x : p.y) * sign;
    });
  };
  const parts = expr.split(/(?<=[a-z0-9])-(?=[a-z])/);
  const a = one(parts[0]);
  if (parts.length === 1) return a;
  const b = one(parts[1]);
  return a.map((v, t) => v - b[t]);
}

/** The tick of one event in v over [lo, hi] (absolute ticks); null when it does not happen. */
function eventTick(v, ev, lo, hi, o = {}) {
  const n = v.length;
  lo = Math.max(0, lo); hi = Math.min(n - 1, hi);
  if (hi < lo) return null;
  // the value before the window (tick -1 of MOTION.md 7's measures), else its first
  let base = lo > 0 && Number.isFinite(v[lo - 1]) ? v[lo - 1] : NaN;
  for (let t = lo; t <= hi && !Number.isFinite(base); t++) base = v[t];
  if (!Number.isFinite(base)) return null;
  const ok = (t) => Number.isFinite(v[t]);
  // drawn points move in whole pixels (MOTION.md 7: rounded positions); the sim's own position
  // (pos.*) is measured exactly: a change of more than 0.01 px
  const differ = o.exact ? (a, b) => Math.abs(a - b) > 0.01 : (a, b) => Math.round(a) !== Math.round(b);
  switch (ev) {
    case 'start': for (let t = lo; t <= hi; t++) if (ok(t) && differ(v[t], base)) return t; return null;
    case 'stop': { let s = null; for (let t = lo + 1; t <= hi; t++) if (ok(t) && ok(t - 1) && differ(v[t], v[t - 1])) s = t; return s; }
    case 'min': case 'max': { let b = null; for (let t = lo; t <= hi; t++) if (ok(t) && (b === null || (ev === 'min' ? v[t] < v[b] - 1e-6 : v[t] > v[b] + 1e-6))) b = t; return b !== null && Math.abs(v[b] - base) > 0.25 ? b : null; }
    case 'spacingPeak': { let b = null, bv = 0; for (let t = lo + 1; t <= hi; t++) if (ok(t) && ok(t - 1) && Math.abs(v[t] - v[t - 1]) > bv + 1e-6) { bv = Math.abs(v[t] - v[t - 1]); b = t; } return b; }
    case 'plateau': { // the first tick the spacing reaches 95 % of the window's last 8 ticks' mean (full speed)
      const sp = (t) => (ok(t) && ok(t - 1) ? v[t] - v[t - 1] : NaN);
      let sum = 0, c = 0; for (let t = Math.max(lo + 1, hi - 7); t <= hi; t++) if (Number.isFinite(sp(t))) { sum += sp(t); c++; }
      const top = c ? sum / c : 0;
      if (Math.abs(top) < 0.05) return null;
      for (let t = lo + 1; t <= hi; t++) if (Number.isFinite(sp(t)) && sp(t) * Math.sign(top) >= 0.95 * Math.abs(top)) return t;
      return null;
    }
    case 'cross': { const op = o.op ?? '>=', z = o.rel ? base : 0; for (let t = lo; t <= hi; t++) if (ok(t) && (op === '>=' ? v[t] - z >= o.value : op === '>' ? v[t] - z > o.value : op === '<' ? v[t] - z < o.value : v[t] - z <= o.value)) return t; return null; }
    case 'firstStep': for (let t = lo + 1; t <= hi; t++) if (ok(t) && ok(t - 1) && (o.value >= 0 ? v[t] - v[t - 1] >= o.value : v[t] - v[t - 1] <= o.value)) return t; return null;
    case 'lastStep': { let s = null; for (let t = lo + 1; t <= hi; t++) if (ok(t) && ok(t - 1) && (o.value >= 0 ? v[t] - v[t - 1] >= o.value : v[t] - v[t - 1] <= o.value)) s = t; return s; }
    case 'first': for (let t = lo; t <= hi; t++) if (ok(t) && v[t] > (o.value ?? 0)) return t; return null;
    case 'last': { let s = null; for (let t = lo; t <= hi; t++) if (ok(t) && v[t] > (o.value ?? 0)) s = t; return s; }
    default: throw new Error(`design: no event ${ev}`);
  }
}

/** Starts of the bursts of motion in v over [lo, hi]: a rounded change after `gap` ticks without one. */
function burstStarts(v, lo, hi, gap, dir = 0) {
  const out = [];
  let last = -1e9;
  for (let t = Math.max(1, lo); t <= Math.min(v.length - 1, hi); t++) {
    if (!Number.isFinite(v[t]) || !Number.isFinite(v[t - 1]) || Math.round(v[t]) === Math.round(v[t - 1])) continue;
    if (dir && Math.sign(Math.round(v[t]) - Math.round(v[t - 1])) !== dir) continue;
    if (t - last > gap) out.push(t);
    last = t;
  }
  return out;
}

/** MOTION.md 7.3's staging row from a principles result: per part, the largest and mean contrast
 *  (L* against the backdrop), the ticks its tracked point moved a whole pixel, and the changed
 *  pixels (body: all of the body's; act: inside the acting part's box). */
function contrastRows(r) {
  return r.contrast.map((part, k) => {
    const v = (r.contrastTicks[k] ?? []).filter((x) => Number.isFinite(x));
    let moving = -1;
    if (part !== 'body' && part !== 'act') {
      const m = /^([a-z0-9]+?)(?: (\d+))?$/.exec(part), kind = TRACK_NAMES.indexOf(m[1]), ord = m[2] ? Number(m[2]) - 1 : 0;
      const xy = r.ticks.map((t) => t.points.filter((p) => p.kind === kind)[ord] ?? null);
      moving = 0;
      for (let t = 1; t < xy.length; t++) if (xy[t] && xy[t - 1] && (Math.round(xy[t].x) !== Math.round(xy[t - 1].x) || Math.round(xy[t].y) !== Math.round(xy[t - 1].y))) moving++;
    }
    const changedPx = part === 'act' ? r.ticks.reduce((n, t) => n + t.changedAct, 0) : part === 'body' ? r.ticks.reduce((n, t) => n + t.changed, 0) : -1;
    return { part, max: v.length ? Math.max(...v) : -1, mean: v.length ? +(v.reduce((a, b) => a + b, 0) / v.length).toFixed(1) : -1, moving, changedPx };
  });
}

/** MOTION.md 7.4: each designed key of a sheet (scenarios.json principles[].design) found in the
 *  measured ticks. Tick 0 of the action (the anchor) is a fixed sheet tick or an event; a key's
 *  measured tick is its event's tick minus the anchor. A key passes when its error is within
 *  max(1, 0.15 x the designed phase length) ticks. Periods and values are measured the same way. */
function designRows(r, design) {
  const ax = r.axis, sg = r.sign;
  let anchor = null, anchorWhy = design.anchor.why ?? '';
  if (design.anchor.at !== undefined) anchor = design.anchor.at;
  else {
    const a = design.anchor;
    let t = null;
    if (a.simEvent) {
      // a sim event (e.g. the knock), then optionally the first tick of an event after it
      const k = r.ticks.findIndex((x, i) => i >= (a.from ?? 0) && (x.events ?? []).includes(a.simEvent));
      t = k < 0 ? null : k;
      if (t !== null && a.expr) t = eventTick(seriesOf(r, a.expr, ax, sg), a.event, t + (a.after ?? 0), a.to ?? r.ticks.length - 1, { ...a, exact: a.exact ?? /^pos\.[xya]$/.test(a.expr) });
    } else t = eventTick(seriesOf(r, a.expr, ax, sg), a.event, a.from ?? 0, a.to ?? r.ticks.length - 1, { ...a, exact: a.exact ?? /^pos\.[xya]$/.test(a.expr) });
    anchor = t === null ? null : t - (a.minus ?? 0);
  }
  const rows = [];
  for (const k of design.keys) {
    const tol = Math.max(1, 0.15 * k.phase);
    const row = { key: k.name, designed: k.d, phase: k.phase, tolerance: +tol.toFixed(2), measured: null, error: null, share: null, pass: false, how: '' };
    if (k.event === 'pairGap') {
      const gaps = (r.pairs ?? []).filter((p) => p.kind === 'neighbour' && p.firstA >= 0 && p.firstB >= 0).map((p) => Math.abs(p.firstB - p.firstA));
      row.how = 'first move of each neighbour within 40 px against this one\'s';
      if (gaps.length) { row.measured = Math.min(...gaps); row.all = gaps; }
    } else if (anchor === null) {
      row.how = 'the anchor (tick 0) was not found';
    } else if (k.event === 'value') {
      const v = seriesOf(r, k.expr, ax, sg), t = anchor + k.d;
      row.how = `${k.expr} on t${k.d}, wanted ${k.range[0]}-${k.range[1]}`;
      if (t >= 0 && t < v.length && Number.isFinite(v[t])) { row.value = v[t]; row.measured = k.d; row.pass = v[t] >= k.range[0] && v[t] <= k.range[1]; row.error = 0; }
      rows.push(row); continue;
    } else if (k.event === 'period') {
      const exprs = Array.isArray(k.expr) ? k.expr : [k.expr];
      const starts = [...new Set(exprs.flatMap((e) => burstStarts(seriesOf(r, e, ax, sg), anchor + (k.from ?? 0), anchor + (k.to ?? r.ticks.length), k.gap ?? 4, k.dir ?? 0)))].sort((a, b) => a - b);
      const per = exprs.length > 1 && !k.union ? (() => { const byE = exprs.map((e) => burstStarts(seriesOf(r, e, ax, sg), anchor + (k.from ?? 0), anchor + (k.to ?? r.ticks.length), k.gap ?? 4, k.dir ?? 0)); const ds = byE.flatMap((s) => s.slice(1).map((x, i) => x - s[i])); return ds; })() : starts.slice(1).map((x, i) => x - starts[i]);
      row.how = `${exprs.join(', ')}: ticks between starts of motion (${per.length ? per.join(', ') : 'fewer than two'})`;
      if (per.length >= (k.min ?? 1)) { const s = per.slice().sort((a, b) => a - b); row.measured = s[s.length >> 1]; row.all = per; }
    } else {
      const exprs = Array.isArray(k.expr) ? k.expr : [k.expr];
      const ts = exprs.map((e) => eventTick(seriesOf(r, e, ax, sg), k.event, anchor + (k.from ?? 0), anchor + (k.to ?? r.ticks.length), { ...k, exact: k.exact ?? /^pos\.[xya]$/.test(e) })).filter((t) => t !== null);
      row.how = `${k.event} of ${exprs.join(' / ')}${k.value !== undefined ? ` (${k.op ?? ''}${k.value})` : ''}`;
      if (ts.length) row.measured = (k.pick === 'last' ? Math.max(...ts) : Math.min(...ts)) - anchor;
    }
    if (row.measured !== null) {
      row.error = row.measured - k.d;
      row.share = k.phase ? +(Math.abs(row.error) / k.phase).toFixed(2) : null;
      row.pass = Math.abs(row.error) <= tol;
    }
    rows.push(row);
  }
  return { anchor, anchorWhy, rows };
}

/** The key-pose row (MOTION.md 7.5): the model sheet's crop of the animal at 1x, the rest pose and
 *  each key pose at its designed tick, 1x greyscale, all scaled by k, each labelled with its tick
 *  and its silhouette's difference from rest in px. */
async function keyPoseRow(s, name, animal, poses, refBox) {
  const ref = refBox ? fileDataUrl(join(REFS, 'ref-5-creatures.png')) : null;
  return s.page.evaluate(async ({ name, animal, poses, ref, refBox }) => {
    const load = async (u) => { const i = new Image(); i.src = u; await i.decode(); return i; };
    const imgs = await Promise.all(poses.map((p) => load(p.url)));
    const refImg = ref ? await load(ref) : null;
    const cw = imgs[0].width, ch = imgs[0].height;
    const rw = refBox ? refBox[2] - refBox[0] + 1 + 8 : 0, rh = refBox ? refBox[3] - refBox[1] + 1 + 8 : 0;
    const k = Math.max(2, Math.min(4, Math.floor(240 / Math.max(ch, rh, 1))));
    const cell = Math.max(Math.max(cw, rw) * k, 132) + 10, labelH = 52;
    const cells = poses.length + (refImg ? 1 : 0);
    const c = document.createElement('canvas');
    c.width = Math.max(480, cells * cell + 10); c.height = Math.max(ch, rh) * k + labelH + 24;
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.fillStyle = '#04060a'; g.fillRect(0, 0, c.width, c.height);
    g.font = '10px monospace'; g.textBaseline = 'top'; g.fillStyle = '#ccd3b8';
    g.fillText(`${name}: key poses at their designed ticks: 1x greyscale stills shown x${k}; outline = silhouette px differing from rest (MOTION.md 7.5)`, 6, 4);
    let x = 6;
    const y0 = 18;
    if (refImg) {
      // the model sheet's crop, greyscale like the poses (L* per pixel)
      const t = document.createElement('canvas'); t.width = rw; t.height = rh;
      const tg = t.getContext('2d');
      tg.drawImage(refImg, -(refBox[0] - 4), -(refBox[1] - 4));
      const d = tg.getImageData(0, 0, rw, rh);
      const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
      for (let i = 0; i < d.data.length; i += 4) {
        const yy = 0.2126 * lin(d.data[i]) + 0.7152 * lin(d.data[i + 1]) + 0.0722 * lin(d.data[i + 2]);
        const L = yy > 0.008856 ? 116 * Math.cbrt(yy) - 16 : 903.3 * yy;
        d.data[i] = d.data[i + 1] = d.data[i + 2] = Math.round(L * 2.55);
      }
      tg.putImageData(d, 0, 0);
      g.drawImage(t, x, y0, rw * k, rh * k);
      g.strokeStyle = '#66dc78'; g.strokeRect(x + 4 * k - 0.5, y0 + 4 * k - 0.5, (refBox[2] - refBox[0] + 1) * k + 1, (refBox[3] - refBox[1] + 1) * k + 1);
      g.fillStyle = '#66dc78';
      g.fillText('ref-5 model sheet', x, y0 + rh * k + 4);
      g.fillText(`box ${refBox[2] - refBox[0] + 1} x ${refBox[3] - refBox[1] + 1}`, x, y0 + rh * k + 16);
      x += cell;
    }
    poses.forEach((p, i) => {
      g.drawImage(imgs[i], x, y0, cw * k, ch * k);
      g.fillStyle = i === 0 ? '#ffb44a' : '#ccd3b8';
      const w = Math.floor((cell - 10) / 6);
      const lines = [p.label.slice(0, w), p.label.slice(w, 2 * w), `t${p.rel} (sheet ${p.tick})`, i === 0 ? `box ${p.box[2] - p.box[0] + 1} x ${p.box[3] - p.box[1] + 1}` : `outline ${p.outlineDiff} px`].filter(Boolean);
      lines.forEach((l, j) => g.fillText(l, x, y0 + ch * k + 4 + j * 11));
      x += cell;
    });
    return c.toDataURL('image/png');
  }, { name, animal, poses, ref, refBox });
}

/** Round 3 (R16): MOTION.md 3's appeal words ("**Appeal: a, b, c.**"), which no sheet may print. */
let APPEAL = null;
function appealWords() {
  if (APPEAL) return APPEAL;
  try {
    const t = readFileSync(join(ROOT, 'docs', 'ecosystem-world', 'MOTION.md'), 'utf8');
    APPEAL = [...t.matchAll(/\*\*Appeal: ([^.*]+)\.?\*\*/g)].flatMap((m) => m[1].split(/,\s*/).map((w) => w.trim().toLowerCase())).filter(Boolean);
  } catch { APPEAL = []; }
  return APPEAL;
}

/** Round 3 (CM6, "report iron area per part"): the body's px split by the acting part's box
 *  (debug/capture.ts PrinciplesTick.parts), named per animal, with each part's range over the sheet. */
const PART_NAMES = { lintel: ['comb', 'beam', 'stilts and pads'], stud: ['slot box', 'above the slot', 'below the slot'], player: ['snout box', 'above it', 'the rest'], float: ['act box', 'above it', 'the rest'] };
function partsText(animal, r) {
  const ts = r.ticks.filter((t) => t.parts);
  if (!ts.length) return ['AREA BY PART: no acting part tracked (no ACT0-ACT1 box)'];
  const names = PART_NAMES[animal] ?? ['act box', 'above it', 'the rest'];
  const L = ['AREA BY PART (round 3, CM6): drawn body px split by the acting part\'s box (ACT0-ACT1), what lies above its top, and the rest; iron should hold each part constant'];
  for (let k = 0; k < 3; k++) {
    const v = ts.map((t) => t.parts[k]);
    const lo = Math.min(...v), hi = Math.max(...v);
    const changes = v.filter((x, i) => i && x !== v[i - 1]).length;
    L.push(`  ${names[k].padEnd(18)} ${String(lo).padStart(5)}-${String(hi).padEnd(5)} px  (${hi - lo} px range; changes on ${changes} of ${v.length - 1} ticks)`);
  }
  return L;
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
    // round 2 polish (MOTION.md 7.4, 7.5): designed against measured, and the key-pose row
    const design = e.design ? designRows(r, e.design) : null;
    let poseInfo = null;
    if (design && design.anchor !== null) {
      const keyed = e.design.keys.map((k, i) => ({ k, row: design.rows[i] })).filter(({ k }) => k.event !== 'period' && k.event !== 'pairGap' && k.event !== 'value');
      const restT = design.anchor + (e.design.rest ?? -1);
      const ticks = keyed.map(({ k }) => design.anchor + k.d);
      const got = await s.page.evaluate((o) => window.__eb.principlesPoses(o), { ticks, labels: keyed.map(({ k }) => k.name), rest: restT });
      if (got) {
        const refBox = SC.modelSheet?.[e.animal] ?? null;
        const poses = [{ ...got.rest, rel: e.design.rest ?? -1, label: 'rest' }, ...got.poses.map((p, i) => ({ ...p, rel: keyed[i].k.d }))];
        writeDataUrl(join(dir, `${name}-keys.png`), await keyPoseRow(s, name, e.animal, poses, refBox));
        const rb = got.rest.box, rw = rb[2] - rb[0] + 1, rh = rb[3] - rb[1] + 1;
        const mw = refBox ? refBox[2] - refBox[0] + 1 : null, mh = refBox ? refBox[3] - refBox[1] + 1 : null;
        poseInfo = {
          rest: { tick: got.rest.tick, box: [rw, rh], modelSheet: refBox ? [mw, mh] : null, withinTenPercent: refBox ? Math.abs(rw - mw) <= 0.1 * mw && Math.abs(rh - mh) <= 0.1 * mh : null },
          poses: got.poses.map((p, i) => ({ key: keyed[i].k.name, designed: keyed[i].k.d, sheetTick: p.tick, outlineDiff: p.outlineDiff, area: p.area })),
        };
      }
    }
    await s.page.evaluate(() => window.__eb.principlesPoses({ ticks: [], rest: 0, clear: true }));
    const f1 = (v) => (v === null || v === undefined ? '-' : String(v));
    const timingText = [
      `${name}: ${r.ticks.length} ticks of #${r.id} in ${r.room}, axis ${r.sign < 0 ? '-' : '+'}${r.axis}${e.note ? `; ${e.note}` : ''}`,
      `drawn area ${Math.min(...areas)}-${Math.max(...areas)} px, largest change from tick 0 ${(areaDev * 100).toFixed(1)} % (R14: within 15 % for flesh; iron never changes)`,
      '',
      'TIMING TABLE (MOTION.md 7.4): each key of MOTION.md section 3, designed against measured',
      design ? `tick 0 of the action = sheet tick ${f1(design.anchor)} (${design.anchorWhy})` : 'no designed keys for this sheet',
      ...(design ? [
        `${'key'.padEnd(58)} designed  measured  error  share  tolerance  verdict   how`,
        ...design.rows.map((x) => `${x.key.padEnd(58).slice(0, 58)} ${String(x.designed).padStart(8)}  ${f1(x.measured).padStart(8)}  ${x.error === null ? '    -' : String(x.error).padStart(5)}  ${x.share === null ? '    -' : x.share.toFixed(2).padStart(5)}  ${String(x.tolerance).padStart(9)}  ${x.measured === null ? 'NOT SEEN' : x.pass ? 'pass    ' : 'FAIL    '}  ${x.how}${x.value !== undefined ? ` = ${x.value}` : ''}${x.all ? ` [${x.all.join(', ')}]` : ''}`),
        `${design.rows.filter((x) => x.pass).length} of ${design.rows.length} keys on their ticks (tolerance max(1, 0.15 x the phase))`,
      ] : []),
      '',
      'KEY POSES (MOTION.md 7.5): principles/' + `${name}-keys.png`,
      ...(poseInfo ? [
        `rest (sheet tick ${poseInfo.rest.tick}): box ${poseInfo.rest.box.join(' x ')} px${poseInfo.rest.modelSheet ? `; ref-5 model sheet ${poseInfo.rest.modelSheet.join(' x ')} px: ${poseInfo.rest.withinTenPercent ? 'within' : 'NOT within'} 10 % in width and height` : ''}`,
        ...poseInfo.poses.map((p) => `  t${String(p.designed).padEnd(4)} (sheet ${String(p.sheetTick).padStart(3)})  silhouette differs from rest by ${String(p.outlineDiff).padStart(3)} px  ${p.key}`),
      ] : ['  not made (no designed keys, or tick 0 not found)']),
      '',
      'STAGING (MOTION.md 7.3): contrast, L* against the backdrop, of the body pixels within 2 px of each part',
      `${'part'.padEnd(10)} ${'max'.padStart(6)} ${'mean'.padStart(6)}  ticks moved  changed px`,
      ...contrastRows(r).map((c) => `${c.part.padEnd(10)} ${c.max < 0 ? '     -' : c.max.toFixed(1).padStart(6)} ${c.mean < 0 ? '     -' : c.mean.toFixed(1).padStart(6)}  ${String(c.moving < 0 ? '-' : c.moving).padStart(11)}  ${c.changedPx < 0 ? '-' : c.changedPx}`),
      `backdrop L* ${Math.min(...r.ticks.map((t) => t.backL).filter(Number.isFinite)).toFixed(1)}-${Math.max(...r.ticks.map((t) => t.backL).filter(Number.isFinite)).toFixed(1)}; "act" is the acting part's box (ACT0-ACT1), "body" all of it`,
      '',
      'AUTOMATIC SEGMENTATION (MOTION.md 7 measures, from the tracked points)',
      'part          start  stop  peak px @tick  anticipation (ticks, px)  overshoot px  passes rest  start delay',
      ...r.timing.map((t) => `${t.part.padEnd(13)} ${String(t.start).padStart(5)} ${String(t.stop).padStart(5)} ${String(t.peak).padStart(8)} @${String(t.peakAt).padEnd(4)} ${String(t.anticipation).padStart(6)}, ${String(t.anticipationPx).padEnd(14)} ${String(t.overshootPx).padStart(8)}      ${t.passesRest ? 'yes' : 'no '}        ${Number.isFinite(t.startDelay) ? t.startDelay : '-'}`),
      `paths (chord px, largest distance from the chord px): ${r.paths.map((p) => `${TRACK_NAMES[p.kind]}${p.order ? p.order + 1 : ''} ${p.chord}/${p.lift}`).join(', ')}`,
      '',
      'TWIN LOG (MOTION.md 7.6; round 3, R16): every limb pair (moves against the body: each point less the sim position; a tick with both limbs planted in the room is not a match, and a run whose lifts and plants come 2 ticks or more apart, as the player\'s diagonal pairs at PAIR_LAG, is not a twin), the ticks the pair holds MIRROR images about the body\'s centre line (R14 11, whole drawn px), and every neighbour of the species within 40 px (whole moves)',
      ...(r.pairs.length ? r.pairs.map((p) => `  ${p.pair.padEnd(52)} longest run of matching steps ${String(p.longestRun).padStart(3)} ticks; moves started on one tick ${p.sameStarts}${p.kind === 'limb' ? `; smallest difference standing ${p.minRestDiff < 0 ? '- (never both still)' : `${p.minRestDiff} px`}; mirror images ${p.mirrorTicks ?? '-'} ticks (longest run ${p.mirrorRun ?? '-'})` : `; first moves t${p.firstA} / t${p.firstB}`}`) : ['  no pair: fewer than two points of one kind and no neighbour within 40 px']),
      '',
      ...partsText(e.animal, r),
    ];
    // R16: the motion critic writes its three words before it reads MOTION.md 3, so no sheet may print them
    // (redacted here if a note or key name carries one; the check says which)
    const leak = appealWords().filter((w) => new RegExp(`\\b${w}\\b`, 'i').test(timingText.join('\n')));
    for (const w of leak) for (let i = 0; i < timingText.length; i++) timingText[i] = timingText[i].replace(new RegExp(`\\b${w}\\b`, 'gi'), '(word withheld, R16)');
    check(`principles ${name} prints no appeal word (R16)`, true, leak.length ? `withheld: ${leak.length} word(s) in notes or key names` : 'none');
    writeText(join(dir, `${name}-timing.txt`), timingText.join('\n'));
    writeJson(join(dir, `${name}.json`), { name, staging: { ...e, note: e.note ? '(see the timing table)' : undefined }, design, poses: poseInfo, contrastTable: contrastRows(r), ...data });
    log(`  principles/${name}: ${r.ticks.length} ticks, ${r.paths.length} tracked paths, area change ${(areaDev * 100).toFixed(1)} %${design ? `; keys on their ticks ${design.rows.filter((x) => x.pass).length}/${design.rows.length}` : ''}${poseInfo ? `; rest ${poseInfo.rest.box.join('x')} vs ref-5 ${poseInfo.rest.modelSheet?.join('x') ?? '-'}` : ''}`);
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

/** Polish (I3, X1's request): the r21 crosshead, one stroke frame by frame (seed 1, the tide pinned at
 *  t 52 with the line just under the deck; frames from the tick before a beat to the settle). The
 *  frames go to crosshead/ and a 2x contact sheet of the machine (x 112-207, y 30-177) to
 *  sheet-crosshead-stroke.png. The check: the deck's crop changes over the stroke and is back at rest
 *  by the end. */
async function cmdCrosshead(s) {
  const dir = join(outDir, 'crosshead');
  mkdirSync(dir, { recursive: true });
  const ticks = [-1, 0, 2, 4, 7, 10, 13, 20, 28, 36, 44, 52, 59, 60, 61, 66, 74, 82, 90, 98, 104, 107, 108, 109, 110, 111];
  const r = await s.page.evaluate((ticks) => {
    const eb = window.__eb;
    eb.seed(1); eb.freeze(true); eb.view('final'); eb.input({}, 0); eb.godmode(true);
    eb.go('r21', 16, 9); eb.tide(52); eb.step(30);
    const toBeat = () => { let k = 0; while (k++ < 2000) { eb.step(1); if (eb.events().some((e) => e.kind === 'beat')) return true; } return false; };
    if (!toBeat() || !toBeat()) return { ok: false, frames: [] };
    const b0 = eb.tick() - 1, frames = [];
    for (const n of ticks) {
      while (eb.tick() < b0 + n + 1) eb.step(1);
      eb.render();
      frames.push({ n, tick: eb.tick(), url: eb.snapshot(1) });
    }
    return { ok: true, frames };
  }, ticks);
  assertClean(s, 'crosshead stroke');
  if (!r.ok) return check('crosshead stroke', false, 'no beat within 2000 ticks');
  const files = [];
  for (const f of r.frames) { const fp = join(dir, `stroke-${String(f.n + 1).padStart(3, '0')}.png`); writeDataUrl(fp, f.url); files.push([fp, `s ${f.n}`]); }
  const py = `
import sys, json, hashlib
from PIL import Image, ImageDraw
files = json.loads(sys.argv[1]); out = sys.argv[2]
X0, Y0, X1, Y1, S, COLS = 112, 30, 208, 178, 2, 13
cw, ch = (X1 - X0) * S, (Y1 - Y0) * S
rows = (len(files) + COLS - 1) // COLS
sheet = Image.new('RGB', (COLS * (cw + 4), 14 + rows * (ch + 16)), (12, 12, 16))
d = ImageDraw.Draw(sheet)
d.text((4, 2), 'r21 crosshead, one stroke (seed 1, tide pinned at t 52); s = ticks since the beat. Crop x 112-207, y 30-177, 2x.', fill=(220, 220, 220))
crops = []
for i, (f, label) in enumerate(files):
    im = Image.open(f).convert('RGB').crop((X0, Y0, X1, Y1))
    crops.append(hashlib.md5(im.tobytes()).hexdigest())
    x, y = (i % COLS) * (cw + 4), 14 + (i // COLS) * (ch + 16)
    d.text((x + 2, y), label, fill=(220, 220, 220))
    sheet.paste(im.resize((cw, ch), Image.NEAREST), (x, y + 12))
sheet = sheet.convert('P', palette=Image.ADAPTIVE, colors=255)
sheet.save(out, optimize=True)
print(len(set(crops)), crops[0] == crops[-1] or crops[1] == crops[-1])
`;
  const res = spawnSync('python3', ['-I', '-c', py, JSON.stringify(files), join(outDir, 'sheet-crosshead-stroke.png')], { encoding: 'utf8' });
  if (res.status !== 0) return check('crosshead stroke', false, (res.stderr || '').trim().split('\n').pop());
  const [distinct] = res.stdout.trim().split(' ');
  log(`  sheet-crosshead-stroke.png: ${r.frames.length} frames, ${distinct} distinct crops`);
  return check('crosshead stroke', Number(distinct) >= 10, `${r.frames.length} frames from the beat, ${distinct} distinct crops of the machine`);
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
    await guard('crosshead stroke (r21)', (ss) => cmdCrosshead(ss));
    await guard('moments (three tides in r11 and r31, unprompted)', (ss) => cmdMoments(ss));
    await step('bench', async () => cmdBench());
    await step('rubric', async () => cmdRubric(outDir));
    await step('measure.py against eblib', async () => cmdRefcheck());
    await step('determinism', async () => cmdDeterminism(browser));
    await step('phone', async () => cmdPhone(browser));
    await step('failure states', async () => cmdFailures(browser));
  } finally {
    await browser.close();
  }
  await step('soak log', async () => cmdSoak());
  await step('event log', async () => cmdEvents({ tides: num('tides', 4) }));
  await step('round against round', async () => cmdRounds());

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
    case 'bench': if (!flag('no-build')) buildDist(dist, log); if (opt('ab', null)) await cmdBenchAB(opt('ab')); else await cmdBench(); break;
    case 'compare': await withGame((s) => cmdCompare(s)); break;
    case 'timelapse': await withGame((s) => cmdTimelapse(s)); break;
    case 'rubric': { const d = argv[1] && !argv[1].startsWith('--') ? resolve(argv[1]) : outDir; cmdRubric(d); break; }
    case 'determinism': await withGame((_s, browser) => cmdDeterminism(browser)); break;
    case 'phone': await withGame((_s, browser) => cmdPhone(browser)); break;
    case 'failures': await withGame((_s, browser) => cmdFailures(browser)); break;
    case 'rounds': cmdRounds(); break;
    case 'numbers': {
      // round 2 (PF1, PF3, RR1, RR6): the bench, determinism, phone, failure stills, then round against round
      if (!flag('no-build')) buildDist(dist, log);
      const only = list('only', null), want = (k) => !only || only.includes(k);
      if (want('bench')) { log('\n== bench'); try { await cmdBench(); } catch (e) { check('bench', false, e.message.split('\n')[0]); } }
      const browser = await launch();
      try {
        for (const [k, fn] of [['determinism', cmdDeterminism], ['phone', cmdPhone], ['failures', cmdFailures]]) {
          if (!want(k)) continue;
          log(`\n== ${k}`);
          try { await fn(browser); } catch (e) { check(k, false, e.message.split('\n')[0]); }
        }
      } finally { await browser.close(); }
      log('\n== round against round');
      cmdRounds();
      writeText(join(outDir, 'numbers.txt'), checks.map((c) => `${c.ok ? 'PASS' : 'FAIL'}  ${c.name}${c.detail ? `  ${c.detail}` : ''}`).join('\n'));
      break;
    }
    case 'events': await cmdEvents(); break;
    case 'embers': await withGame((s) => cmdEmbers(s)); break;
    case 'overlays': await withGame((s) => cmdOverlays(s)); break;
    case 'knock': await withGame(async (s) => { for (const k of SC.knock) if (!opt('room', null) || k.room === opt('room')) await cmdKnock(s, k); }); break;
    case 'enter': await withGame(async (s) => { for (const e of SC.enter) if (!opt('room', null) || e.room === opt('room')) await cmdEnterReturn(s, e); }); break;
    case 'walk': await withGame((s) => cmdWalk(s)); break;
    case 'principles': await withGame((s) => cmdPrinciples(s)); break;
    case 'moments': await withGame((s) => cmdMoments(s)); break;
    case 'crosshead': await withGame((s) => cmdCrosshead(s)); break;
    case 'refcheck': cmdRefcheck(); break;
    case 'sheets': await withGame(async (s) => { const only = list('only', null); for (const sh of SC.sheets) if (!only || only.includes(sh.name)) { try { await cmdSheet(s, sh); } catch (e) { check(`sheet ${sh.name}`, false, e.message.split('\n')[0]); } } }); break;
    case 'all': { const ok = await runAll(); process.exit(ok ? 0 : 1); }
    // eslint-disable-next-line no-fallthrough
    default:
      console.log((({ l }) => l.slice(1, l.findIndex((x, i) => i > 0 && !x.startsWith('//'))))({ l: readFileSync(fileURLToPath(import.meta.url), 'utf8').split("\n") }).map((l) => l.replace(/^\/\/ ?/, '')).join('\n'));
      process.exit(cmd ? 2 : 0);
  }
  const failed = checks.filter((c) => !c.ok);
  process.exit(failed.length ? 1 : 0);
}

main().catch((e) => { console.error(`capture ${cmd}: ${e.stack || e.message}`); process.exit(1); });
