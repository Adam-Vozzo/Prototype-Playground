// Does anything stop the picture? Drives a night the way index.ts does, skipping the dull middle of every road, through rivals, joins, forks, rest areas and police, and looks at what each single frame has to do.
//   node scripts/midnight-wash/test-hitch.mjs [seed] [--seconds 50] [--all]
// Fails if a shader is made once the night has begun (on a real graphics card that's the longest wait there is), or if one frame sends more than SEND to the card. How long our own sums took is only listed (--all: every one over 6 ms):
// it depends on the machine, and on what else it's doing.
import { withPage } from './browser.mjs';
const args = process.argv.slice(2), take = (k, d) => { const i = args.indexOf(k); return i < 0 ? d : args.splice(i, 2)[1]; }, flag = (k) => { const i = args.indexOf(k); return i >= 0 && !!args.splice(i, 1); };
const SECONDS = +take('--seconds', 50), ALL = flag('--all'), seed = +(args[0] ?? 5), SEND = 4e6;
await withPage({ viewport: { width: 160, height: 90 } }, async (page, open) => {
  await open();
  const r = await page.evaluate(async ({ seed, SECONDS, SEND }) => {
    const m = window.__mw, g = m.game, v = m.view, R = v.painter.renderer, gl = R.getContext(), proto = Object.getPrototypeOf(gl), sent = { buf: 0, tex: 0 }, rest = (ms) => new Promise((f) => setTimeout(f, ms));
    const watch = (name, size) => { gl[name] = function (...a) { size(a); return proto[name].apply(gl, a); }; };
    watch('bufferData', (a) => { sent.buf += typeof a[1] === 'number' ? 0 : a[1].byteLength; }); watch('bufferSubData', (a) => { sent.buf += a[4] ? a[4] * a[2].BYTES_PER_ELEMENT : a[2].byteLength; });
    for (const n of ['texImage2D', 'texSubImage2D']) watch(n, (a) => { const i = a.at(-1); if (i) sent.tex += i.byteLength ?? (i.width ?? 0) * (i.height ?? 0) * 4; });
    // What took the time, by name: every method of the parts that run each frame, the innermost one that's slow.
    const slow = [], spy = (o, name) => { for (let p = o; p && p !== Object.prototype; p = Object.getPrototypeOf(p)) for (const k of Object.getOwnPropertyNames(p)) { const f = Object.getOwnPropertyDescriptor(p, k).value; if (k === 'constructor' || typeof f !== 'function' || Object.hasOwn(o, k) && p !== o || /^class/.test(String(f))) continue; o[k] = function (...a) { const t = performance.now(), n = slow.length, x = f.apply(this, a), d = performance.now() - t; if (d > 3 && slow.length === n) slow.push(`${name}.${k} ${d.toFixed(1)}`); return x; }; } };
    // In the menus first, where there's time to get things ready: the shrine behind the title too.
    g.attract(); for (let i = 0; i < 400 && !v.stage; i++) { m.tick(1 / 60); if (i % 20 === 0) await rest(0); } m.draw(); await rest(300);
    g.films = true; v.patient = true; for (let i = 0; i < 40; i++) { m.ui.menu(0.25); if (i % 8 === 0) await rest(0); }
    g.begin(seed); v.fill(); m.tick(1 / 60); m.draw(); for (let i = 0; i < 80; i++) { m.tick(1 / 60); v.painter.before(); await rest(4); } m.draw(); // whoever's on the first road is fetched as it begins
    for (const [n, o] of Object.entries({ hud: m.ui.hudBox, view: v, world: v.world, fx: v.fx, traffic: v.traffic, charms: v.charms, parcels: v.parcels, run: g.run, painter: v.painter })) spy(o, n);
    const had = new Set(R.info.programs), bad = [], long = [], joins = [], places = new Set(), t0 = performance.now(); let frames = 0, roads = 0, was = '', since = 0, leg = g.sim.leg, draws = 0, night = seed;
    while (performance.now() - t0 < SECONDS * 1000) {
      if (g.phase === 'over' || g.phase === 'dawn' || g.phase === 'title') { g.begin(++night); v.fill(); leg = g.sim.leg; }
      if (g.phase === 'reward') g.choose(g.run.reward?.[0] ?? g.run.reward?.cards?.[0] ?? null); if (g.phase === 'parking' && !g.film) g.leave();
      const sim = g.sim, c = sim.car; c.body = c.stats.bodyMax;
      const now = `${g.phase} ${g.film ? `${g.film.what} ${g.film.part}` : ''}|${sim.leg.spec.id}|${sim.leg.spec.place} ${sim.leg.spec.kind}|${sim.rival?.id ?? ''}|${sim.duel.on ? 'duel' : ''}|${sim.law?.on ? 'law' : ''}`; if (now !== was) { was = now; since = 0; } since++;
      if (sim.duel.on && since > 90) sim.duel.them = Math.min(sim.duel.them, 1);
      if (g.phase === 'drive' && !g.film && !sim.duel.on && since > 90 && c.s > 330 && c.s < c.leg.length - 460 && !(sim.leg.spec.kind === 'parking' && g.run.shop)) { c.s = c.leg.length - 440; v.world.update(sim.leg, c.s, sim.previous, Infinity); v.world.update(sim.leg, c.s, sim.previous, Infinity); }
      sent.buf = sent.tex = 0; slow.length = 0; m.ui.hands.input.poll(1 / 60); const i = m.pilot(sim); i.throttle = 1; i.flash = sim.rival?.waiting && since % 40 === 0;
      const phase = g.phase, a = performance.now(); g.step(1 / 60, i); const b = performance.now(); m.ui.hud(1 / 60); const d = performance.now(); v.update(1 / 60, false); v.painter.before(); const ms = performance.now() - a; frames++;
      const crossed = g.sim.leg !== leg; if (crossed) { leg = g.sim.leg; roads++; joins.push(ms); } places.add(`${leg.spec.place} ${leg.spec.kind}`);
      if (ms > 6 && g.phase === phase) long.push([ms, `${was}${crossed ? ' JOIN' : ''} s${c.s | 0}: step ${(b - a).toFixed(1)}, hud ${(d - b).toFixed(1)}, view ${(ms - d + a).toFixed(1)}  ${slow.join(', ')}`]);
      // Painting is slow without a graphics card, so only now and then, and whenever something has changed.
      if (since === 2 || since === 20 || frames % 90 === 0) { v.draw(); draws++; }
      for (const p of R.info.programs) if (!had.has(p)) { had.add(p); bad.push(`a new shader (${p.name || 'no name'}; ${Object.keys(p.getUniforms().map).filter((k) => /^u(Limb|Art|Bone|Bash|Feet|At|Lid|Sign)|^t/.test(k)).slice(0, 6)}) at ${was} s${c.s | 0}`); }
      if (sent.tex > SEND) bad.push(`${(sent.tex / 1e6).toFixed(1)} MB of pictures in one frame at ${was} s${c.s | 0}`); if (sent.buf > SEND) bad.push(`${(sent.buf / 1e6).toFixed(1)} MB of shapes in one frame at ${was} s${c.s | 0}`);
      if (frames % 12 === 0) await rest(0);
    }
    return { frames, draws, roads, bad, long, joins: joins.sort((x, y) => x - y), places: [...places] };
  }, { seed, SECONDS, SEND });
  console.log(`seed ${seed}: ${r.frames} frames, ${r.roads} roads, ${r.draws} pictures. ${r.places.join(', ')}`);
  console.log(`crossing onto a new road: ${r.joins.map((x) => x.toFixed(1)).join(' ')} ms; ${r.long.length} frames over 6 ms (${((100 * r.long.length) / r.frames).toFixed(1)}%)`);
  for (const [ms, what] of r.long.sort((a, b) => b[0] - a[0]).slice(0, ALL ? 1e9 : 8)) console.log(`  ${ms.toFixed(1)} ms  ${what}`);
  for (const b of r.bad) console.log(`BAD ${b}`); if (r.bad.length) process.exitCode = 1; else console.log('Nothing stops the picture');
});
