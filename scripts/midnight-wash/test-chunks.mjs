// Does building the road ahead ever hold a frame up? Drives into each place and to the end of its leg, drawing every frame, and times each building step,
// everything sent to the graphics card, and every shader that has to be made on the way. Fails if a warm step or a warm frame's sending passes LIMIT, or a shader is made while driving.
//   node scripts/midnight-wash/test-chunks.mjs [place…] [--pages 3] [--again 2]
// "cold": the first time a fresh browser meets the place, coming from another one. "warm": driving the same road again. A drive builds the same things
// each time, so each step's figure is its fastest of several drives: that leaves out whatever else the machine was busy with.
import { withPage } from './browser.mjs';

const LIMIT = 3, args = process.argv.slice(2), take = (k, d) => { const i = args.indexOf(k); return i < 0 ? d : Number(args.splice(i, 2)[1]); };
const PAGES = take('--pages', 3), AGAIN = take('--again', 2), FROM = { bayshore: 'touge', inner: 'bayshore', touge: 'bayshore', coast: 'bayshore' };

function drive({ place, from }) {
  const q = window.__mw, w = q.view.world, now = () => performance.now();
  if (!window.__sent) { // one watch on the graphics calls that can stall, for good
    const S = (window.__sent = { bytes: 0, ms: 0, list: [], shaders: 0, making: 0, pictures: 0 }), P = WebGL2RenderingContext.prototype;
    const wrap = (names, note) => { for (const n of names) { const real = P[n]; P[n] = function (...a) { const t = now(), r = real.apply(this, a); note(now() - t, a); return r; }; } };
    wrap(['bufferData', 'bufferSubData'], (ms, a) => { const size = a.find((x) => ArrayBuffer.isView(x))?.byteLength ?? 0; S.ms += ms; S.bytes += size; if (size > 8192) S.list.push([size, ms]); });
    wrap(['linkProgram'], (ms) => { S.shaders++; S.making += ms; }); wrap(['compileShader', 'getProgramParameter', 'getProgramInfoLog', 'getShaderInfoLog', 'getActiveUniform'], (ms) => { S.making += ms; });
    for (const n of ['drawElements', 'drawElementsInstanced', 'drawArrays', 'drawArraysInstanced']) P[n] = () => {}; // nobody looks at these pictures, and without a graphics card they'd take an hour
    wrap(['texImage2D', 'texSubImage2D', 'texStorage2D', 'generateMipmap'], (ms) => { S.pictures = Math.max(S.pictures, ms); });
  }
  q.stage({ place: from, next: [place], seed: 21, s: 200, length: 1500, speed: 50, traffic: true, bare: true, run: 0.1 }); // too far back to see the next place yet
  const S = window.__sent, steps = [], frames = []; S.list.length = S.shaders = S.making = S.pictures = 0; let spent = 0;
  const own = Object.prototype.hasOwnProperty.call(w, 'start'), start = w.start; w.start = (...a) => {
    const job = start.apply(w, a), names = new Map(), last = job.steps.length - 1; job.steps.forEach((f, i) => names.set(f, i === last ? 'finish' : i === last - 1 ? 'scenery' : 'road')); let name = '', k = 0; const list = job.steps, shift = list.shift;
    list.shift = () => { const f = shift.call(list); if (names.has(f)) { name = names.get(f); k = 0; } const id = `${job.key.replace('stage.', '')} ${name}#${k++}`; return () => { const t = now(); f(); const ms = now() - t; spent += ms; steps.push([id, ms]); }; };
    return job;
  };
  let frame = 0;
  try {
    while (frame++ < 9000) {
      const sim = q.game.sim; q.game.sim.car.body = 100; q.game.sim.over = null; for (let i = 0; i < 2; i++) q.game.step(1 / 60, q.pilot(sim));
      spent = 0; S.ms = S.bytes = 0; q.view.update(1 / 30, false); const built = spent; q.view.draw();
      frames.push([built, S.ms, S.bytes]); const c = q.game.sim.car; if (c.leg.spec.id !== 'stage' && c.s > c.leg.length - 120) break;
    }
  } finally { if (own) w.start = start; else delete w.start; }
  return { steps, big: frames.filter((f) => f[2] > 65536).map((f) => f[1]), bytesMost: Math.max(...frames.map((f) => f[2])), frames: frames.length, shaders: S.shaders, making: S.making, pictures: S.pictures, end: q.game.sim.car.leg.spec.place + ' ' + Math.round(q.game.sim.car.s) };
}

/** The fastest of several drives, step by step. */
const best = (runs) => { const m = new Map(); for (const r of runs) for (const [k, ms] of r.steps) m.set(k, Math.min(m.get(k) ?? Infinity, ms)); return m; };
/** The slowest frame's sending. The same frames send much in every drive, in the same order: each counts at its fastest. */
const sending = (runs) => { const big = runs.map((r) => r.big), n = Math.min(...big.map((l) => l.length)); return Math.max(0, ...Array.from({ length: n }, (_, i) => Math.min(...big.map((l) => l[i])))); };
const least = (runs, k) => Math.min(...runs.map((r) => r[k]));
const say = (name, runs) => {
  const m = [...best(runs)].sort((a, b) => b[1] - a[1]), of = (w) => m.filter(([k]) => k.includes(` ${w}#`)), over = (l) => l.filter(([, v]) => v > LIMIT).length;
  console.log(`  ${name.padEnd(5)} ${m.length} steps, ${over(m)} over ${LIMIT} ms  |  ` + ['road', 'scenery', 'finish'].map((w) => { const l = of(w); return `${w} ${l[0]?.[1].toFixed(1)} ms (${over(l)} over)`; }).join('  ')
    + `  |  sent in one frame ${sending(runs).toFixed(1)} ms, ${Math.round(least(runs, 'bytesMost') / 1024)} KB  |  shaders ${runs.map((r) => r.shaders).join('/')} (${least(runs, 'making').toFixed(0)} ms)  pictures ${least(runs, 'pictures').toFixed(1)} ms`);
  for (const [k, v] of m.slice(0, 4)) console.log(`          ${v.toFixed(1)} ms  ${k}`);
  return { step: m[0][1], sent: sending(runs), shaders: Math.max(...runs.map((r) => r.shaders)) };
};
const bad = [];
for (const place of args.length ? args : Object.keys(FROM)) {
  const cold = [], warm = []; let end = '';
  for (let p = 0; p < PAGES; p++) await withPage({ viewport: { width: 160, height: 90 } }, async (page, open) => {
    page.setDefaultTimeout(0); await open(); const go = () => page.evaluate(drive, { place, from: FROM[place] }); const r = await go(); cold.push(r); end = `${r.frames} frames, to ${r.end}`; if (p === 0) for (let i = 0; i < AGAIN; i++) warm.push(await go());
  });
  console.log(`${place} (from ${FROM[place]}, ${end})`); const c = say('cold', cold), h = say('warm', warm);
  if (h.step > LIMIT) bad.push(`${place}: a warm step takes ${h.step.toFixed(1)} ms`); if (h.sent > LIMIT) bad.push(`${place}: ${h.sent.toFixed(1)} ms of sending in one warm frame`); if (c.shaders) bad.push(`${place}: ${c.shaders} shaders made while driving`);
}
console.log(bad.length ? `\n${bad.length} problems\n  ${bad.join('\n  ')}` : '\n0 problems'); process.exitCode = bad.length ? 1 : 0;
