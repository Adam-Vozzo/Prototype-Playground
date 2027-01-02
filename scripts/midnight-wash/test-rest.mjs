// Pulling into a rest area and out again: the line the car takes past what's parked there, for every car; the film skipped, paused and reloaded at any moment; the road it's handed back on.
//   node scripts/midnight-wash/test-rest.mjs            about half a minute (--sums: without a browser, a few seconds)
import { rolldown } from 'rolldown';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { withPage } from './browser.mjs';

const src = fileURLToPath(new URL('../../src/prototypes/midnight-wash/', import.meta.url)), bad = []; let n = 0;
const ok = (is, what, got) => { n++; if (!is && !bad.includes(what)) { bad.push(what); console.log(`NO  ${what}${got === undefined ? '' : `  (${JSON.stringify(got)})`}`); } };
globalThis.localStorage = { d: {}, getItem(k) { return this.d[k] ?? null; }, setItem(k, v) { this.d[k] = v; }, removeItem(k) { delete this.d[k]; } };
const load = async (names, outside) => {
  const dir = mkdtempSync(join(tmpdir(), 'mw-rest-')), entry = join(dir, 'entry.ts'), file = join(dir, 'rest.mjs'); writeFileSync(entry, names.map((f) => `export * from ${JSON.stringify(join(src, f))};`).join('\n'));
  const b = await rolldown({ input: entry, logLevel: 'silent', external: (id) => { if (!outside && /^three|lib\/dom/.test(id)) throw new Error(`the evening must not import ${id}`); return false; }, ...(outside && { resolve: { modules: [fileURLToPath(new URL('../../node_modules', import.meta.url))] }, plugins: [{ name: 'files', resolveId: (id) => (/\?(url|raw|inline)$/.test(id) ? `\0${id}` : null), load: (id) => (id.startsWith('\0') && /\?(url|raw|inline)$/.test(id) ? 'export default ""' : null) }] }) }); await b.write({ file, format: 'esm' }); return import(pathToFileURL(file).href);
};
const K = await load(['game', 'world/parking/way', 'world/parking/film', 'run/run', 'core/rng', 'core/leg', 'run/night']), SITES = await load(['world/parking/bay', 'world/parking/harbour', 'world/parking/tea', 'world/parking/noodles'], true);

// ── The line ──
/** Half width, nose, tail from the middle, and the axles: everything from the van to the widest, with room for what's bolted on. */
const CARS = { van: [0.74, 1.72, 1.74, -0.93, 0.97], kei: [0.72, 1.66, 1.66, -1.02, 1.02], coupe: [0.84, 2.07, 2.1, -1.2, 1.2], mid: [0.86, 2.08, 2.05, -1.2, 1.1], big: [0.93, 2.2, 2.25, -1.31, 1.31] };
const box = (x, z, h, w, nose, tail) => { const s = Math.sin(h), c = Math.cos(h); return [[nose, w], [nose, -w], [-tail, -w], [-tail, w]].map(([a, b]) => [x + s * a + c * b, z - c * a + s * b]); };
const gap = (A, B) => { let most = -1e9; for (const P of [A, B]) for (let i = 0; i < 4; i++) { const a = P[i], b = P[(i + 1) % 4], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l, on = (Q) => Q.map((q) => q[0] * nx + q[1] * nz), p = on(A), q = on(B); most = Math.max(most, Math.min(...q) - Math.max(...p), Math.min(...p) - Math.max(...q)); } return most; };
let least = 9, lot = ''; const crowd = {};
for (const [place, site] of Object.entries(SITES).filter(([, s]) => s?.friends)) {
  const there = [...site.friends.at.map(([x, z, h], i) => [`parked car ${i}`, box(x, z, h, 0.93, 2.2, 2.25)]), ...site.traffic.map(([kind, x, z, yaw, , l, w]) => [kind, box(x, z, yaw, w / 2, l / 2, l / 2)])], P = new Proxy({}, { get: () => () => P });
  site.people((x, z, _h, o = {}) => { there.push([`somebody at ${x}, ${z}`, box(x, z, 0, 0.3, 0.3, 0.3)]); }, P); crowd[place] = there.length;
  for (const [name, [w, nose, tail, front, rear]] of Object.entries(CARS)) {
    const way = new K.Way({ front, rear });
    for (const [what, end] of [['in', K.ARRIVE.end], ['out', K.LEAVE.end + 0.6]]) {
      let was = null; for (let t = 0; t <= end; t += 1 / 120) {
        const p = { ...way.at(what, t) }, q = box(p.x, p.z, p.heading, w, nose, tail), at = `${name} ${what} at ${place}`;
        for (const [thing, b] of there) { const g = gap(q, b); if (g < least) { least = g; lot = `${at}, ${thing}, ${t.toFixed(2)} s`; } ok(g > 0.12, `${at}: too near the ${thing}`, { g, t }); }
        ok(Math.abs(p.steer) < 0.62, `${at}: wheels turned further than they go`, p.steer);
        if (was) {
          const dx = p.x - was.x, dz = p.z - was.z, dh = p.heading - was.heading, m = (p.heading + was.heading) / 2; ok(Math.hypot(dx, dz) < 0.1 && Math.abs(dh) < 0.03, `${at}: jumps`, { t, dx, dz, dh });
          ok(Math.abs(p.v - was.v) < 0.16 && Math.abs(p.steer - was.steer) < 0.05, `${at}: a jolt`, { t, v: p.v - was.v, steer: p.steer - was.steer });
          // The back axle only ever goes the way it points, as far as the wheels turned.
          const bx = dx - rear * (Math.sin(p.heading) - Math.sin(was.heading)), bz = dz + rear * (Math.cos(p.heading) - Math.cos(was.heading)), along = bx * Math.sin(m) - bz * Math.cos(m), side = bx * Math.cos(m) + bz * Math.sin(m);
          ok(Math.abs(side) < 0.002, `${at}: slides sideways`, { t, side }); ok(Math.abs(along - ((p.v + was.v) / 2) / 120) < 0.002, `${at}: wheels turn at another speed`, { t, along, v: p.v / 120 });
        } was = p;
      }
      const p = way.at(what, what === 'in' ? end : 0); ok(Math.hypot(p.x, p.z) < 0.005 && Math.abs(p.heading - K.PARKED) < 1e-3 && Math.abs(p.v) < 1e-6, `${name} ${what}: not in its bay`, { ...p });
    }
  }
}
ok(Object.keys(crowd).length === 4, 'four rest areas', crowd);

// ── The evening round it ──
const still = { steer: 0, throttle: 0, brake: 0, slide: false, boost: false, flash: false, lookBack: false }, rng = new K.Rng(4);
const spec = (id, place, kind, rain) => K.legSpec(id, 31, place, kind, 200, { weather: { rain, wet: rain, fog: 0 }, ...(kind === 'parking' && { length: 1100 }) });
/** One stop: drives up, in, buys, out. `skip`: seconds into each half at which somebody has had enough. */
function stop(place, lane, v, rain, skipIn, skipOut, pauses) {
  const g = new K.Game(); g.films = true; g.save.nights = 3; const run = new K.Run(7, { car: 'hachi' }); run.plan = { first: spec('0.0', place, 'parking', rain), after: (x) => (x === '0.0' ? [spec('0.0.0', 'inner', 'cruise', 0), spec('0.0.1', 'bayshore', 'cruise', 0)] : []) };
  const said = []; g.onPhase = () => said.push(`${g.phase}${g.film ? (g.film.open ? ' open' : ' film') : ''}`); let paint = null; g.turn = (f) => { paint ??= { f, t: 0 }; }; g.use(run); g.go('drive'); run.cash = 60000; said.length = 0;
  const c = g.sim.car, body = c.body, at = `${place}, lane ${lane}, ${v} m/s`; c.s = 330; c.vs = c.speed = v; c.d = c.leg.lane(lane); g.sim.spawn(160); g.sim.spawn(210); const stock = JSON.stringify(run.shop.parts.map((x) => x.part.id)); let t = 0, bang = -9, half = -1, whole = body, was = null, page = 0;
  const tick = () => { const before = { s: c.s, d: c.d, yaw: c.yaw, phase: g.phase, part: g.film?.part }; g.step(1 / 60, g.film ? still : { ...still, throttle: c.speed < v ? 1 : 0, steer: 0 }); t += 1 / 60; if (paint && (paint.t += 1 / 60) > 0.34) { const f = paint.f; paint = null; f(); }
    if (g.sim.events.some((e) => e.t === 'bump' || e.t === 'wall')) bang = t; /* knocked sideways isn't a jump */ if (before.phase === 'drive' && g.phase === 'drive' && before.part && before.part === g.film?.part && t - bang > 1) ok(Math.abs(c.s - before.s) < 1.2 && Math.abs(c.d - before.d) < 0.3 && Math.abs(c.yaw - before.yaw) < 0.08, `${at}: the car jumps on the road`, { ds: c.s - before.s, dd: c.d - before.d, yaw: [before.yaw, c.yaw], film: `${g.film?.what} ${g.film?.t.toFixed(2)}`, events: g.sim.events.map((e) => `${e.t} ${e.phase ?? ''} ${e.power?.toFixed?.(2) ?? ''}`) }); };
  while (!g.film && t < 12) tick(); ok(!!g.film, `${at}: no film`); half = t; whole = c.body;
  while (!(g.phase === 'parking' && (!g.film || g.film.open)) && t < 30) { if (skipIn !== null && t - half >= skipIn) { g.skip(); ok(g.phase === 'parking' && !g.film, `${at}: skipping doesn't get you in`, [g.phase, skipIn]); break; } if (pauses && rng.chance(0.03) && g.phase === 'drive') { g.paused = true; for (let i = 0; i < 30; i++) tick(); ok(g.phase === 'drive', `${at}: goes on while it's paused`); g.paused = false; t -= 0.5; } tick(); }
  const took = t - half; if (skipIn === null && !pauses) ok(took > 2.5 && took < 4.5, `${at}: in takes ${took.toFixed(1)} s`); ok(c.body >= whole - 0.01, `${at}: knocked about on the way in`, whole - c.body);
  ok(said.filter((x) => x === 'parking' || x === 'parking open').length === 1, `${at}: the page opens ${said}`); ok(JSON.stringify(run.shop.parts.map((x) => x.part.id)) === stock, `${at}: other things for sale than before`);
  for (let i = 0; i < 40; i++) tick(); const cash = run.cash, x = run.shop.parts[0], pay = run.toPay(x); g.run.buy(x.part.id, g.sim); ok(run.cash === cash - pay && !run.buy(x.part.id, g.sim), `${at}: bought twice`);
  const left = run.cash, heat = c.heat, parts = run.parts.length; said.length = 0; half = t; g.leave(); g.leave(); ok(!run.shop && run.cash === left, `${at}: the shop's still there`);
  while ((g.film || g.phase !== 'drive') && t < 60) { if (skipOut !== null && t - half >= skipOut) { g.skip(); ok(!g.film && g.phase === 'drive', `${at}: skipping doesn't get you out`, [g.phase, skipOut]); break; } tick(); }
  if (skipOut === null) ok(t - half > 1.8 && t - half < 3.2, `${at}: out takes ${(t - half).toFixed(1)} s`); ok(said.filter((q) => /^drive/.test(q)).length === 1, `${at}: back on the road ${said}`);
  const near = g.sim.traffic.map((q) => [q.s - c.s, q.d - c.d]).filter(([s, d]) => s > -14 && s < 34 && Math.abs(d) < 2); ok(!near.length, `${at}: put down in traffic`, near);
  ok(c.speed > 14 && c.speed < 40 && Math.abs(c.d) < c.leg.half - 0.9 && Math.abs(c.yaw) < 0.12 && c.s > 420 && c.s < 640 && g.pace === 1, `${at}: handed back badly`, { v: c.speed, d: c.d, yaw: c.yaw, s: c.s, pace: g.pace });
  ok(c.stats.fragile > 0, `${at}: nothing hurts any more`); ok(run.parts.length === parts && run.cash >= left, `${at}: money or parts lost`, [run.cash, left]);
  const b = c.body; for (let i = 0; i < 240; i++) tick(); ok(!g.film && g.phase === 'drive' && !run.shop, `${at}: pulls in again`, g.phase); paint?.f(); ok(g.phase === 'drive', `${at}: late paint changes the scene`); void b; void heat; return took;
}
let stops = 0; const times = []; for (const place of ['bayshore', 'inner', 'touge', 'coast']) for (const lane of [0, 1]) for (const v of [22, 44, 62]) for (const rain of [0, 1]) { times.push(stop(place, lane, v, rain, null, null, false)); stop(place, lane, v, rain, rng.range(0, 4), rng.range(0, 2.8), false); stop(place, lane, v, rain, null, null, true); stops += 3; }
// Put down in the middle of it and picked up again: the road starts over, with the money from then.
{ const g = new K.Game(); g.films = true; g.save.nights = 3; g.begin(5); ok(!g.film, 'a film before the night starts'); g.film = new K.Film('in'); g.attract(); ok(!g.film, 'a film left on behind the title'); }
console.log(`The closest anything comes is ${(least * 100).toFixed(0)} cm (${lot}); ${stops} stops, in ${Math.min(...times).toFixed(1)}–${Math.max(...times).toFixed(1)} s`);

// ── In the browser: taps, keys, the page ──
if (!process.argv.includes('--sums')) {
  const size = { width: 480, height: 340 }, start = (page) => page.evaluate(() => { const M = __mw; M.stage({ place: 'bayshore', s: 380, speed: 44, kind: 'parking', length: 1100, car: 'hachi' }); M.game.films = true; M.ui.still = false; M.game.phase = 'parking'; M.game.go('drive'); for (let i = 0; i < 90 && !M.game.film; i++) M.tick(1 / 60); window.step = (s) => { for (let i = 0; i < s * 60; i++) M.tick(1 / 60); }; });
  const how = (page) => page.evaluate(() => ({ phase: __mw.game.phase, film: __mw.game.film ? `${__mw.game.film.what} ${__mw.game.film.part}` : '', page: document.querySelectorAll('.mw-parking:not(.leaving)').length, at: document.querySelector('.mw-ui').dataset.at, cash: __mw.game.run.cash, parts: __mw.game.run.parts.length }));
  await withPage({ viewport: size }, async (page, open) => {
    await open(); await start(page); let h = await how(page); ok(h.film === 'in road', 'browser: no film', h);
    await page.keyboard.press('ArrowLeft'); ok((await how(page)).film === 'in road', 'browser: a last touch of the wheel skips it'); await page.keyboard.press('KeyP'); ok(await page.evaluate(() => __mw.game.paused), 'browser: can’t pause'); await page.keyboard.press('KeyP');
    await page.evaluate(() => step(0.8)); await page.waitForTimeout(600); h = await how(page); ok(h.film === 'in lot' && !h.page && h.at === 'film', 'browser: the paint doesn’t change the scene', h);
    // Hands that were driving a moment ago go on pressing: that's no wish to miss it.
    await page.evaluate(() => step(0.5)); await page.mouse.click(400, 260); for (const k of ['ArrowLeft', 'Space', 'KeyD']) await page.keyboard.press(k); h = await how(page); ok(h.film === 'in lot', 'browser: a thumb still driving skips the way in', h);
    await page.waitForTimeout(300); await page.getByRole('button', { name: 'Skip' }).click(); h = await how(page); ok(!h.film && h.page === 1 && h.phase === 'parking', 'browser: Skip doesn’t skip', h);
    const was = h; await page.mouse.click(120, 200); h = await how(page); ok(h.cash === was.cash && h.parts === was.parts, 'browser: the tap after it buys something', h);
    await page.waitForTimeout(600); await page.evaluate(() => { const b = [...document.querySelectorAll('.mw-parking .mw-foot button')][0]; b.click(); step(0.3); }); h = await how(page); ok(h.film === 'out lot' && !h.page && h.phase === 'parking', 'browser: Drive on doesn’t drive', h);
    await page.keyboard.press('Enter'); h = await how(page); ok(!h.film && h.phase === 'drive', 'browser: a key doesn’t skip leaving', h); await page.evaluate(() => step(0.2)); ok(await page.evaluate(() => !document.querySelector('.mw-hud').classList.contains('away')), 'browser: no dials after it');
    // The picture painted again from nothing half way in.
    await start(page); await page.evaluate(() => { __mw.ui.still = true; step(1.6); }); h = await how(page); ok(h.film === 'in lot', 'browser: not in the lot', h); await page.setViewportSize({ width: 300, height: 520 }); await page.evaluate(() => { __mw.size(); step(0.5); __mw.view.draw(); }); await page.evaluate(() => step(3)); h = await how(page); ok(h.page === 1 && !h.film, 'browser: turned on its side, it never arrives', h);
  });
  await withPage({ viewport: size, reducedMotion: 'reduce' }, async (page, open) => { 
    await open(); await start(page); let h = await page.evaluate(() => { const M = __mw; M.game.films = false; M.game.film = null; M.game.sim.car.s = 425; step(0.1); return M.game.phase; }); ok(h === 'drive', 'reduced motion: no fade', h); await page.waitForTimeout(700); h = await how(page); ok(h.phase === 'parking' && !h.film && h.page === 1, 'reduced motion: doesn’t get in', h);
    await page.evaluate(() => { document.querySelector('.mw-parking .mw-foot button').click(); }); await page.waitForTimeout(700); h = await how(page); ok(h.phase === 'drive' && !h.film && !h.page, 'reduced motion: doesn’t get out', h); ok(await page.evaluate(() => getComputedStyle(document.querySelector('.mw-wipe')).visibility === 'hidden'), 'reduced motion: stays dark');
  });
}
if (bad.length) { console.error(`${bad.length} of ${n} wrong`); process.exit(1); } console.log(`All ${n} right`);
