// What does a frame leave behind for the browser to sweep up? Drives each place in a real page and counts every byte allocated, by who asked for it, then
// times the browser's own collections. Fails if steady driving makes more than LIMIT or OWN.
//   node scripts/midnight-wash/test-garbage.mjs [place…] [--top 14] [--seconds 20]
// "steady" is everything a frame does except building new road; "building" is that. "drawing" is three.js painting a frame, which nobody but three.js can change.
import { withPage } from './browser.mjs';

/** KB/s in all, and in the parts that were made to reuse everything (the sim, the colours, the view). It was 4500 in all, at worst, before that. */
const LIMIT = 3200, OWN = 900, OURS = ['sim', 'core', 'paint', 'view'], args = process.argv.slice(2), take = (k, d) => { const i = args.indexOf(k); if (i < 0) return d; const [, v] = args.splice(i, 2); return Number(v); };
const top = take('--top', 0), SECONDS = take('--seconds', 12), rain = { rain: 1, wet: 1, fog: 0.5 };
const SCENES = {
  bayshore: { place: 'bayshore', s: 400, speed: 50, rival: 25, traffic: true, seed: 5 }, inner: { place: 'inner', s: 400, speed: 45, traffic: true, seed: 6, kind: 'patrol' },
  touge: { place: 'touge', s: 400, speed: 28, traffic: true, seed: 12, weather: rain }, coast: { place: 'coast', s: 400, speed: 42, traffic: true, seed: 8 },
};
/** One frame, as index.ts has it, but steered by the test pilot. */
function driveForTest(seconds, build, draw) {
  const m = window.__mw, g = m.game, v = m.view, w = v.world, real = w.update; const pilotForTest = (sim) => m.pilot(sim);
  let slice = 0, slices = 0; w.update = build ? (...a) => { const t = performance.now(); real.apply(w, a); const ms = performance.now() - t; slice = Math.max(slice, ms); if (ms > 8) slices++; } : () => {};
  const t0 = performance.now(); let n = 0;
  for (let t = 0; t < seconds - 1e-6; t += 1 / 60, n++) { g.sim.car.body = 100; m.ui.hands.input.poll(1 / 60); const i = pilotForTest(g.sim); g.step(1 / 60, i); m.ui.hands.sound?.drive(g.sim, 1 / 60, g.run.car); m.ui.hud(1 / 60); v.update(1 / 60, false); if (draw) v.draw(); }
  w.update = real; return { ms: (performance.now() - t0) / n, slice, slices };
}
const rows = [], parts = [], bad = [];
await withPage({ viewport: { width: 320, height: 180 } }, async (page, open) => {
  await open(); const cdp = await page.context().newCDPSession(page); await cdp.send('HeapProfiler.enable');
  await page.mouse.click(5, 170); await page.evaluate(() => window.__mw.ui.hands.sound?.start());
  /** KB a second, in all and by function. */
  const count = async (seconds, build, draw) => {
    await cdp.send('HeapProfiler.startSampling', { samplingInterval: 2048, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true });
    await page.evaluate(`(${driveForTest})(${seconds}, ${build}, ${draw})`); const { profile } = await cdp.send('HeapProfiler.stopSampling');
    const sum = { steady: 0, building: 0, drawing: 0 }, by = {}, part = {};
    const walk = (n, who, from) => {
      const f = n.callFrame, file = f.url.split('?')[0].split('midnight-wash/').pop().split('/node_modules/').pop();
      const here = `${f.functionName || '(anonymous)'} ${file}:${f.lineNumber + 1}`; // built-ins have no file: they count for whoever called them
      if (f.functionName === 'pilotForTest') who = 'test'; else if (who === 'steady' && file === 'world/world.ts' && f.functionName === 'update') who = 'building'; else if (who === 'steady' && f.functionName === 'draw') who = 'drawing';
      if (n.selfSize && who in sum) { const kb = n.selfSize / 1024 / seconds; sum[who] += kb; if (who === 'steady') { const k = file ? here : `${f.functionName} < ${from}`, p = (file || from.split(' ').pop()).match(/^(\w+)[/.]/)?.[1] ?? 'other'; by[k] = (by[k] ?? 0) + kb; part[p] = (part[p] ?? 0) + kb; } }
      n.children.forEach((c) => walk(c, who, file ? here : from));
    };
    const start = (n) => { if (n.callFrame.functionName === 'driveForTest') walk(n, 'steady', 'test'); else n.children.forEach(start); }; start(profile.head);
    return { sum, by, part };
  };
  /** The browser's own collections: how many, how long. */
  const sweeps = async (seconds, build) => {
    const got = []; const hear = (e) => got.push(...e.value); cdp.on('Tracing.dataCollected', hear);
    await cdp.send('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { includedCategories: ['devtools.timeline', 'v8', 'disabled-by-default-v8.gc'] } });
    const { slice, slices } = await page.evaluate(`(${driveForTest})(${seconds}, ${build}, false)`);
    const done = new Promise((r) => cdp.once('Tracing.tracingComplete', r)); await cdp.send('Tracing.end'); await done; cdp.off('Tracing.dataCollected', hear);
    const of = (name) => got.filter((e) => e.name === name && e.dur).map((e) => e.dur / 1000), small = of('MinorGC'), big = of('MajorGC');
    return { n: small.length + big.length, worst: Math.max(0, ...small, ...big), small: Math.max(0, ...small), big: Math.max(0, ...big), slice, slices };
  };
  // Until the browser has compiled a function every number in it is garbage, so everything's driven before anything's counted.
  for (const o of Object.values(SCENES)) { await page.evaluate((o) => { window.__mw.stage({ ...o, run: 1 }); }, o); await page.evaluate(`(${driveForTest})(6, true, false)`); }
  await page.evaluate((o) => { window.__mw.stage({ ...o, run: 1 }); }, SCENES.bayshore); await count(6, true, false); // the profiler's own first seconds count everything several times over
  for (const name of args.length ? args : Object.keys(SCENES)) {
    const set = () => page.evaluate((o) => { window.__mw.stage({ ...o, run: 1 }); }, SCENES[name]);
    await set();
    const a = await count(SECONDS, true, false); await set(); const quiet = await sweeps(SECONDS, false); await set(); const full = await sweeps(SECONDS, true); await set(); const d = await count(0.5, false, true);
    rows.push({ place: name, 'steady KB/s': Math.round(a.sum.steady), 'building KB/s': Math.round(a.sum.building), 'drawing KB/frame': Math.round(d.sum.drawing / 60), 'sweeps /min, steady': Math.round((quiet.n * 60) / SECONDS), 'longest ms': +quiet.worst.toFixed(1), 'with building /min': Math.round((full.n * 60) / SECONDS), 'longest small, big ms': `${full.small.toFixed(1)}, ${full.big.toFixed(1)}`, 'longest building slice ms': +full.slice.toFixed(1), 'slices over 8 ms /min': Math.round((full.slices * 60) / SECONDS) });
    parts.push({ place: name, ...Object.fromEntries(Object.entries(a.part).sort(([x], [y]) => (x < y ? -1 : 1)).map(([k, v]) => [k, Math.round(v)])) });
    if (!a.sum.steady) bad.push(`${name}: nothing counted`);
    if (a.sum.steady > LIMIT) bad.push(`${name}: ${Math.round(a.sum.steady)} KB/s of garbage while driving`);
    const own = OURS.reduce((n, k) => n + (a.part[k] ?? 0), 0); if (own > OWN) bad.push(`${name}: ${Math.round(own)} KB/s of that from ${OURS.join(', ')}`);
    if (top) console.log(name + '\n' + Object.entries(a.by).sort((x, y) => y[1] - x[1]).slice(0, top).map(([k, v]) => `  ${v.toFixed(1).padStart(7)} ${k}`).join('\n'));
  }
});
console.table(rows); console.log('Steady KB/s by folder'); console.table(parts);
if (bad.length) { console.error('\nBROKEN\n  ' + bad.join('\n  ')); process.exit(1); }
console.log(`Steady driving stays under ${LIMIT} KB/s.`);
