// Does the world glide on every screen? Plays the real sim, frame clock and chase camera at 60 to 240 Hz with the jitter browsers put on their clocks,
// and fails if anything drawn moves more than 2% further or less in a frame than its speed says, or if drawing changes the sim.
//   node scripts/midnight-wash/test-motion.mjs [seconds = 14] [--old]   (--old: steps drawn as they are and times taken as given, to see what it catches)
import { rolldown } from 'rolldown';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { leg, load, PLACES } from './sim-kit.mjs';

const K = await load(), { Sim, Driver, Rng, BASE_STATS } = K, src = fileURLToPath(new URL('../../src/prototypes/midnight-wash/', import.meta.url)), old = process.argv.includes('--old'), SECONDS = Number(process.argv[2]) || 14;
// The camera needs three.js, which runs fine without a screen.
const entry = join(mkdtempSync(join(tmpdir(), 'mw-motion-')), 'entry.ts');
writeFileSync(entry, ['fx/camera', 'core/clock'].map((f) => `export * from ${JSON.stringify(join(src, f))};`).join('\n'));
const bundle = await rolldown({ input: entry, logLevel: 'silent', resolve: { modules: [fileURLToPath(new URL('../../node_modules', import.meta.url))] } }), file = join(entry, '..', 'motion.mjs'); await bundle.write({ file, format: 'esm' });
const { ChaseCamera, FrameClock } = await import(pathToFileURL(file).href);

const MANNER = { brave: 0.9, think: 0.15, room: 0.6, line: 0.6, slides: 0.3, wander: 0.15, keys: true, sight: 3 };
const skill = { id: 'r', top: 61, corner: 1, nerve: 0.5, spirit: 100 };
const world = (seed, place, kind) => { // a road, a join and another road; every other one forks
  const over = { length: 1000 }, first = leg('a', seed, place, kind, { ...over, ...(kind === 'duel' && { rival: 'r' }) }), kids = [leg('b', seed + 3, place), leg('c', seed + 9, PLACES[(PLACES.indexOf(place) + 1) % 4])];
  const s = new Sim({ first, after: (id) => (id === 'a' ? kids.slice(0, seed % 2 ? 2 : 1) : []) }, { ...BASE_STATS }, () => skill, seed);
  s.car.s = 330; s.car.vs = s.car.speed = place === 'touge' ? 30 : 50; return s;
};
/** Browsers' clocks: Chrome's wander a little, Safari's come in whole milliseconds. One frame in 150 is late and stays up twice as long. */
const CLOCKS = { wander: (t, r) => t + (r.next() - 0.5) * 0.0006, 'whole ms': (t) => Math.round(t * 1000) / 1000 };
const bad = [], rows = [];
for (const hz of [60, 75, 90, 120, 144, 165, 240]) for (const [name, stamp] of Object.entries(CLOCKS)) {
  const off = { you: [], cars: [], rival: [], camera: [] }; let still = 0, frames = 0;
  for (const place of PLACES) for (const seed of [4, 5]) {
    const sim = world(seed * 11 + hz, place, seed === 5 ? 'duel' : 'cruise'), D = new Driver({ ...MANNER }, new Rng(2)), r = new Rng(hz + seed), clock = new FrameClock(), cam = new ChaseCamera(); cam.camera.aspect = 16 / 9;
    let real = 0, was = stamp(0, r), n = 0, calm = 0; const last = new Map(), eye = []; let input = { steer: 0, throttle: 1, brake: 0, slide: false, boost: false, flash: false, lookBack: false };
    while (real < SECONDS && !sim.over) {
      const beat = (r.next() < 1 / 150 ? 2 : 1) / hz, now = stamp(real += beat, r), raw = now - was; was = now;
      const dt = old ? raw : clock.step(raw);
      input = D.step(sim.car, sim.seen(sim.car), dt, sim.rig); sim.advance(dt, input);
      // Being shoved about is a real jump: leaning on a wall, or door to door with somebody (only the start of that is an event).
      calm = sim.events.some((e) => e.t === 'wall' || e.t === 'bump' || e.t === 'kick') || sim.rig.touched < 0.6 || sim.rig.bumped < 0.6 || sim.rig.grace < 0.3 ? 0 : calm + beat;
      if (!old) sim.show();
      cam.events(sim.events); cam.update(sim, dt, false);
      const warm = ++n > 60, seen = new Set();
      const look = (key, b, into, ok) => {
        const p = b.leg.place(b.s, b.d, 0), v = Math.hypot(b.vs, b.vd), q = last.get(key); seen.add(key);
        if (q && warm && ok && v > 8 && Math.abs(q.v - v) < 25 * beat + 0.4) {
          // If the speed changed during the frame, anything between the two is right.
          const gone = Math.hypot(p[0] - q.p[0], p[2] - q.p[2]), low = Math.min(v, q.v) * beat, high = Math.max(v, q.v) * beat, want = Math.min(high, Math.max(low, gone)), e = gone / want - 1; into.push(Math.abs(e));
          if (process.env.WHY && Math.abs(e) > 0.02) console.log(hz, name, place, key, b.leg.spec.id, 's', b.s.toFixed(1), 'd', b.d.toFixed(2), 'v', v.toFixed(1), 'vd', b.vd.toFixed(2), 'off', (e * 100).toFixed(1) + '%', 'was', q.v.toFixed(1), 'siren', !!b.siren, 'hurt', !!b.hurt);
          if (key === 0) { frames++; if (gone < want * 0.1) still++; }
        }
        last.set(key, { p, v });
      };
      look(0, sim.car, off.you, calm > 0.3);
      if (sim.rival) look(-1, sim.rival, off.rival, sim.rig.bumped > 0.3); // rubbing along traffic it still has to glide
      for (const t of sim.traffic) if (Math.abs(t.leg.start + t.s - sim.car.leg.start - sim.car.s) < 300) look(t.id, t, off.cars, !t.hurt && calm > 0.3);
      for (const k of last.keys()) if (!seen.has(k)) last.delete(k);
      // The camera has no speed of its own: its pace in one frame should sit between the frames either side.
      const c = cam.camera.position; eye.push([c.x, c.z, beat, calm > 1.2 && warm]); if (eye.length > 4) eye.shift();
      if (eye.length === 4 && eye.every((e) => e[3])) { const v = [1, 2, 3].map((i) => Math.hypot(eye[i][0] - eye[i - 1][0], eye[i][1] - eye[i - 1][1]) / eye[i][2]); off.camera.push(Math.abs(v[1] / ((v[0] + v[2]) / 2) - 1)); }
      sim.real?.();
    }
  }
  const most = (l) => l.reduce((m, x) => Math.max(m, x), 0), row = { hz, clock: name, frames, 'stood still': still };
  for (const [k, l] of Object.entries(off)) { row[k] = `${(most(l) * 100).toFixed(2)}%`; if (l.length && most(l) > 0.02) bad.push(`${hz} Hz, ${name}: ${k} off by ${(most(l) * 100).toFixed(1)}% in ${l.filter((x) => x > 0.02).length} of ${l.length} frames`); }
  for (const [k, l] of Object.entries(off)) if (l.length < 50) bad.push(`${hz} Hz, ${name}: hardly saw ${k} at all`); rows.push(row);
}
console.table(rows);

// Drawing must leave no trace: the same night with and without pictures ends in exactly the same place.
let differ = 0, past = 0;
for (const place of PLACES) for (const seed of [1, 2, 3]) {
  const night = (draw) => { const sim = world(seed, place, 'cruise'), D = new Driver({ ...MANNER }, new Rng(2)), r = new Rng(9), out = []; for (let i = 0; i < 4000 && !sim.over; i++) {
    const dt = (1 + r.next() * 0.1) / 144; sim.advance(dt, D.step(sim.car, sim.seen(sim.car), dt, sim.rig));
    if (draw) { sim.show(); const c = sim.car, room = c.leg.at(c.s).half - K.reach(c); if (Math.abs(c.d) > room + 1e-6) past++; sim.show(); sim.real(); sim.real(); if (i % 3 === 0) sim.show(); }
    if (i % 50 === 49) { sim.real(); out.push(sim.car.s, sim.car.d, sim.car.yaw, sim.car.heave, sim.car.nerve, ...sim.traffic.flatMap((t) => [t.id, t.s, t.d])); } if (i % 3 === 0) sim.real(); }
    return JSON.stringify(out); };
  if (night(true) !== night(false)) differ++;
}
console.log(`Drawing changed the sim in ${differ} of 12 nights; drawn past a barrier in ${past} frames`);
if (differ) bad.push('drawing changes the sim'); if (past) bad.push('drawn through a barrier');
if (bad.length) { console.error('\nBROKEN\n  ' + bad.join('\n  ')); process.exit(1); }
console.log('Everything moves as far as its speed says, on every screen.');
