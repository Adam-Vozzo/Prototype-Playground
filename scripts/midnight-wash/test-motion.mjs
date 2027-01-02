// Does the world glide on every screen? Plays the real sim, frame clock and chase camera at 60 to 240 Hz with the jitter browsers put on their clocks,
// and fails if anything drawn moves more than 2% (and a centimetre) further or less in a frame than its speed says, or if drawing changes the sim.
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
  const over = { length: 1000 }, first = leg('a', seed, place, kind, { ...over, ...(kind === 'duel' && { rival: 'r' }) }), rain = { weather: { rain: 0.9, wet: 1, fog: 0.2 } }, kids = [leg('b', seed + 3, place, 'cruise', rain), leg('c', seed + 9, PLACES[(PLACES.indexOf(place) + 1) % 4], 'cruise', rain)];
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
      // Being shoved about is a real jump: leaning on a wall, sending a post flying, or door to door with somebody (only the start of that is an event).
      calm = sim.events.some((e) => e.t === 'wall' || e.t === 'bump' || e.t === 'kick' || (e.t === 'knock' && e.you)) || sim.rig.touched < 0.6 || sim.rig.bumped < 0.6 || sim.rig.grace < 0.3 ? 0 : calm + beat;
      if (!old) sim.show();
      cam.events(sim.events); cam.update(sim, dt, false);
      const warm = ++n > 60, seen = new Set();
      const look = (key, b, into, ok) => {
        const p = b.leg.place(b.s, b.d, 0), v = Math.hypot(b.vs, b.vd), q = last.get(key); seen.add(key);
        if (q && warm && ok && v > 8 && Math.abs(q.v - v) < 25 * beat + 0.4) {
          // If the speed changed during the frame, anything between the two is right.
          const gone = Math.hypot(p[0] - q.p[0], p[2] - q.p[2]), low = Math.min(v, q.v) * beat, high = Math.max(v, q.v) * beat, want = Math.min(high, Math.max(low, gone)), e = gone / want - 1; into.push(Math.abs(gone - want) < 0.01 ? Math.min(0.02, Math.abs(e)) : Math.abs(e)); // under a centimetre nobody sees: braking hard at walking pace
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

// Nothing twitches: how much the camera's turning changes from one frame to the next, how far it dips in a second, and how fast a body comes round after a knock.
// Over a join, past a fork, through every sort of bend. Crashes don't count for the camera: those are meant to shove it.
{ const DEG = 180 / Math.PI, HZ = 60, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), LIMIT = { normal: { twitch: 6, dip: 15 }, calm: { twitch: 3, dip: 12 } }, SWING = 500, turns = [];
  for (const mode of ['normal', 'calm']) for (const place of PLACES) {
    const top = { twitch: 0, dip: 0, body: 0 }, where = {}; const worst = (k, v, at) => { if (v > top[k]) { top[k] = v; where[k] = at; } };
    for (let seed = 1; seed <= 4; seed++) {
      const kids = [leg('b', seed + 3, place), leg('c', seed + 9, PLACES[(PLACES.indexOf(place) + 1) % 4])], sim = new Sim({ first: leg('a', seed * 7, place, 'cruise', { length: 1500 }), after: (id) => (id === 'a' ? kids : []) }, { ...BASE_STATS }, () => skill, seed);
      const D = new Driver({ ...K.DECENT, slides: 0.4 }, new Rng(seed)), cam = new ChaseCamera(), tilts = []; cam.shakeOn = mode === 'normal'; cam.camera.aspect = 16 / 9; sim.car.s = 100; sim.car.vs = sim.car.speed = 40; let was = null, turn = null, calm = 0;
      for (let i = 0; i < 70 * HZ && !sim.over; i++) {
        sim.advance(1 / HZ, D.step(sim.car, sim.seen(sim.car), 1 / HZ, sim.rig)); sim.show(); cam.events(sim.events); cam.update(sim, 1 / HZ, false);
        calm = sim.events.some((e) => e.t === 'wall' || e.t === 'bump' || e.t === 'kick') || sim.rig.touched < 0.6 || sim.rig.bumped < 0.6 ? 0 : calm + 1 / HZ;
        const c = sim.car, now = { y: cam.camera.rotation.y, x: cam.camera.rotation.x * DEG, body: c.leg.at(c.s).heading + c.yaw }, at = `${c.leg.spec.id} ${c.s.toFixed(0)} of ${c.leg.length}, seed ${seed}`;
        if (was && i > HZ) { const t = wrap(now.y - was.y) * HZ * DEG; if (calm > 0.8 && turn !== null) worst('twitch', Math.abs(t - turn), at); turn = t; tilts.push(now.x); if (tilts.length > HZ) tilts.shift(); worst('dip', Math.abs(tilts[0] - now.x), at); worst('body', Math.abs(wrap(now.body - was.body)) * HZ * DEG, at); }
        was = now; sim.real();
      }
    }
    turns.push({ mode, place, 'turn, °/s in a frame': top.twitch.toFixed(1), 'dip, ° in 1 s': top.dip.toFixed(1), 'body, °/s': top.body.toFixed(0) });
    for (const k of ['twitch', 'dip']) if (top[k] > LIMIT[mode][k]) bad.push(`${mode} camera, ${place}: ${k} ${top[k].toFixed(1)}, at most ${LIMIT[mode][k]} (${where[k]})`);
    if (top.body > SWING) bad.push(`${place}: a car snaps round at ${top.body.toFixed(0)}° a second (${where.body})`);
  }
  console.table(turns); 
  // Pause in the middle of a bend: the picture settles, it doesn't carry on turning.
  let on = 0; for (const mode of ['normal', 'calm']) for (const place of PLACES) for (let seed = 1; seed <= 8; seed++) {
    const sim = new Sim({ first: leg('a', seed * 7, place, 'cruise', { length: 2600 }), after: () => [] }, { ...BASE_STATS }, () => null, seed), D = new Driver({ ...K.DECENT, slides: 0 }, new Rng(seed)), cam = new ChaseCamera(); cam.shakeOn = mode === 'normal'; cam.camera.aspect = 16 / 9; sim.car.s = 400; sim.car.vs = sim.car.speed = place === 'touge' ? 28 : 45;
    for (let i = 0; i < 3 * HZ; i++) { sim.advance(1 / HZ, D.step(sim.car, sim.seen(sim.car), 1 / HZ, sim.rig)); sim.show(); cam.update(sim, 1 / HZ, false); sim.real(); }
    sim.show(); cam.update(sim, 1 / HZ, false); let y = cam.camera.rotation.y; for (let i = 0; i < HZ; i++) { cam.update(sim, 1 / HZ, false); on = Math.max(on, Math.abs(wrap(cam.camera.rotation.y - y)) * DEG); y = cam.camera.rotation.y; } sim.real();
  }
  console.log(`Paused in a bend: the picture turns at most ${on.toFixed(2)}° in a frame while it settles`); if (on > 0.27) bad.push(`the picture carries on turning after a pause: ${on.toFixed(2)}° in a frame`);
  // A wreck stays as it slewed: it neither spins like a top nor straightens itself out while the words are up.
  let spun = 0, straight = 0, crept = 0; for (const place of PLACES) for (const v of [15, 30, 50]) for (const kick of [0.5, -1.1]) {
    const sim = new Sim({ first: leg('a', 7, place, 'cruise', {}), after: () => [] }, { ...BASE_STATS }, () => null, 3), c = sim.car; sim.quiet = true; sim.traffic = []; c.s = 300; c.vs = c.speed = v; c.vd = kick * 4; c.yaw = kick; c.body = 0; let was = null, slewed = 0;
    for (let i = 0; i < 6 * HZ; i++) { sim.over = false; sim.advance(1 / HZ, { steer: Math.sign(c.yaw || 1) * 0.9, throttle: 0, brake: 0.35, slide: true, boost: false, flash: false, lookBack: false }); sim.show(); const now = c.leg.at(c.s).heading + c.yaw; if (was !== null) spun = Math.max(spun, Math.abs(wrap(now - was)) * HZ * DEG); was = now; if (c.speed > 7) slewed = Math.abs(c.yaw); sim.real(); }
    // Then the end page comes up and the autopilot has the wheel: it mustn't drive the wreck away behind it.
    const at = c.s; for (let i = 0; i < 6 * HZ; i++) { sim.over = false; sim.advance(1 / HZ, { steer: 0, throttle: 1, brake: 0, slide: false, boost: false, flash: false, lookBack: false }); } crept = Math.max(crept, Math.abs(c.s - at));
    if (Math.abs(c.yaw) < slewed * 0.6) straight++; // from where it pointed when it had nearly stopped
  }
  console.log(`Wrecks: turned at most ${spun.toFixed(0)}° a second, ${straight} of 24 straightened themselves out, driven off afterwards ${crept.toFixed(1)} m\n`); if (crept > 6) bad.push(`a wreck drives off again: ${crept.toFixed(1)} m`); if (spun > 700) bad.push(`a wreck snaps round at ${spun.toFixed(0)}° a second`); if (straight) bad.push('a wreck straightens itself out'); }

// Rain that hasn't arrived yet can't be slippery. Onto a wet road and off it again, you and a rival have the same weather under you as the pictures show, and it never jumps.
{ const HZ = 60; let jump = 0, off = 0, came = 0, went = 0; for (const [from, to] of [[0.35, 1], [1, 0.35]]) {
    const w = (wet) => ({ weather: { rain: wet > 0.9 ? 0.9 : 0, wet, fog: 0 } }), sim = new Sim({ first: leg('a', 4, 'bayshore', 'duel', { length: 1500, rival: 'r', ...w(from) }), after: (id) => (id === 'a' ? [leg('b', 5, 'bayshore', 'cruise', w(to))] : []) }, { ...BASE_STATS }, () => skill, 4), D = new Driver({ ...MANNER }, new Rng(2));
    let was = null, at = 0; for (let i = 0; i < 60 * HZ && !sim.over && at < 8; i++) { sim.car.body = 100; sim.advance(1 / HZ, D.step(sim.car, sim.seen(sim.car), 1 / HZ, sim.rig)); const wet = sim.car.sky.wet; if (was !== null) jump = Math.max(jump, Math.abs(wet - was)); was = wet; off = Math.max(off, Math.abs(wet - K.weatherNow(sim).wet), sim.rival ? Math.abs(sim.rival.sky.wet - wet) : 0); if (sim.leg.spec.id === 'b') { at += 1 / HZ; if (Math.abs(at - 4) < 0.6 / HZ) { if (to > from) came = (wet - from) / (to - from); else went = (wet - from) / (to - from); } } }
  }
  console.log(`Weather over a join: wet moves at most ${jump.toFixed(4)} a step; after 4 s ${(came * 100).toFixed(0)}% of the way to soaked, ${(went * 100).toFixed(0)}% of the way to dry\n`);
  if (jump > 0.02) bad.push('the road turns slippery in one step'); if (off > 1e-9) bad.push('grip goes by other weather than the pictures'); if (came < 0.6 || went > 0.4) bad.push('rain should soak a road in seconds and dry slowly'); }

// Drawing must leave no trace: the same night with and without pictures ends in exactly the same place.
let differ = 0, past = 0;
for (const place of PLACES) for (const seed of [1, 2, 3]) {
  const night = (draw) => { const sim = world(seed, place, 'cruise'), D = new Driver({ ...MANNER }, new Rng(2)), r = new Rng(9), out = []; for (let i = 0; i < 4000 && !sim.over; i++) {
    const dt = (1 + r.next() * 0.1) / 144; sim.advance(dt, D.step(sim.car, sim.seen(sim.car), dt, sim.rig));
    if (draw) { K.weatherNow(sim); sim.show(); if (i % 7 === 0) K.weatherNow(sim); const c = sim.car, room = c.leg.at(c.s).half - K.reach(c); if (Math.abs(c.d) > room + 1e-6) past++; sim.show(); sim.real(); sim.real(); if (i % 3 === 0) sim.show(); }
    if (i % 50 === 49) { sim.real(); out.push(sim.car.s, sim.car.d, sim.car.yaw, sim.car.heave, sim.car.nerve, ...sim.traffic.flatMap((t) => [t.id, t.s, t.d])); } if (i % 3 === 0) sim.real(); }
    return JSON.stringify(out); };
  if (night(true) !== night(false)) differ++;
}
console.log(`Drawing changed the sim in ${differ} of 12 nights; drawn past a barrier in ${past} frames`);
if (differ) bad.push('drawing changes the sim'); if (past) bad.push('drawn through a barrier');
if (bad.length) { console.error('\nBROKEN\n  ' + bad.join('\n  ')); process.exit(1); }
console.log('Everything moves as far as its speed says, on every screen.');
