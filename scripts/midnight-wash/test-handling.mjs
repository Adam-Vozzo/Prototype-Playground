// How the car answers the wheel, in numbers. No traffic, no goals: node scripts/midnight-wash/test-handling.mjs [--trace]
import { leg, load } from './sim-kit.mjs';
const K = await load(), { Leg, newCar, Rig, drive, neutral, BASE_STATS, DT } = K, trace = process.argv.includes('--trace');
const R = (n, d = 2) => (Math.round(n * 10 ** d) / 10 ** d).toFixed(d).padStart(7);
// The five cars in the garage, as run/save.ts has them. --with '{"raijin":{"mass":1.4}}' tries other multipliers on top.
const extra = process.argv.includes('--with') ? JSON.parse(process.argv[process.argv.indexOf('--with') + 1]) : {};
const NAMES = ['hachi', 'hako', 'kitsune', 'raijin', 'suisei'], CARS = {}, MODS = {};
for (const n of NAMES) {
  const c = K.CAR_STATS[n] ?? {}, by = { ...c.stats, ...extra[n] }; CARS[n] = {}; MODS[n] = neutral();
  for (const [k, v] of Object.entries(by)) CARS[n][k] = BASE_STATS[k] * v;
  for (const [k, v] of Object.entries(c.mods ?? {})) MODS[n][k] = v;
}
/** A straight, endless road, or one long bend of radius r. */
function track(r = 0, wet = 0.35) { const L = new Leg(leg('t', 1, 'coast', 'cruise', { length: 6000, lanes: 6, weather: { rain: 0, wet, fog: 0 } }), { x: 0, y: 0, z: 0, heading: 0 }); for (let i = 0; i < L.count; i++) { L.data[i * 8 + 4] = r && i > 100 ? 1 / r : 0; L.data[i * 8 + 5] = 0; L.data[i * 8 + 6] = 0; } return L; }
function car(name, kmh, road = track()) { const c = newCar(road, { ...BASE_STATS, ...CARS[name] }); c.s = 50; c.vs = c.speed = kmh / 3.6; c.gear = 5; c.nerve = 100; c.heat = 0; return { c, r: new Rig(), t: 0, ev: [], mods: MODS[name] }; }
function go(k, secs, input, each) { for (let n = Math.round(secs / DT); n > 0; n--) { const i = { steer: 0, throttle: 1, brake: 0, slide: false, boost: false, flash: false, lookBack: false, ...(typeof input === 'function' ? input(k) : input) }; drive(k.c, k.r, i, k.mods, (e) => k.ev.push({ ...e, at: k.t })); k.t += DT; if (each?.(k) === false) return; } }
const row = (name, ...v) => console.log(name.padEnd(34), ...v);

console.log('                                    ' + Object.keys(CARS).map((n) => n.padStart(7)).join(' '));
const all = (label, f, d) => row(label, ...Object.keys(CARS).map((n) => R(f(n), d)));
all('0-100 km/h, s', (n) => { const k = car(n, 0); k.c.gear = 1; go(k, 20, {}, (q) => q.c.speed < 27.8); return k.t; });
all('100-200 km/h, s', (n) => { const k = car(n, 100); go(k, 30, {}, (q) => q.c.speed < 55.5); return k.t; });
all('200-250 with boost, s', (n) => { const k = car(n, 200); go(k, 30, { boost: true }, (q) => q.c.speed < 69.4); return k.t; });
all('stop from 200, m', (n) => { const k = car(n, 200); const s = k.c.s; go(k, 20, { throttle: 0, brake: 1 }, (q) => q.c.speed > 0.3); return k.c.s - s; }, 0);
for (const v of [100, 200, 250]) {
  all(`${v}: nose moves 1 deg, s`, (n) => { const k = car(n, v); go(k, 2, { steer: 1 }, (q) => q.c.yaw < Math.PI / 180); return k.t; });
  all(`${v}: 90% of cornering, s`, (n) => { const k = car(n, v); let best = 0; go(k, 0.5, { steer: 1 }, (q) => { best = Math.max(best, q.r.lat); }); const p = car(n, v); go(p, 1, { steer: 1 }, (q) => q.r.lat < best * 0.9); return p.t; });
  all(`${v}: tap 0.1 s moves, m`, (n) => { const k = car(n, v), d = k.c.d; go(k, 0.1, { steer: 1 }); go(k, 1.5, {}); return k.c.d - d; });
  // Hold, let go so that the car lands one lane over: search for the hold time.
  all(`${v}: lane change, s`, (n) => { let lo = 0.05, hi = 1.4; for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2, k = car(n, v); go(k, m, { steer: 1 }); go(k, 2, {}); if (k.c.d < 3.5) lo = m; else hi = m; } const k = car(n, v); let t = 0; go(k, lo, { steer: 1 }); go(k, 2, {}, (q) => { if (q.c.d < 3.5 * 0.93) t = q.t; }); return t; });
  all(`${v}: flick there and back peaks, m`, (n) => { const k = car(n, v); let peak = 0; const see = (q) => { peak = Math.max(peak, q.c.d); }; go(k, 0.3, { steer: 1 }, see); go(k, 0.45, { steer: -1 }, see); go(k, 1, {}, see); return peak; });
}
all('steady radius at 100, m', (n) => { const k = car(n, 100); go(k, 2.5, (q) => ({ steer: 1, throttle: q.c.speed < 27.8 ? 1 : 0 }), (q) => { q.c.d = 0; }); return (k.c.speed ** 2) / k.r.lat; }, 0);
all('steady radius at 200, m', (n) => { const k = car(n, 200); go(k, 2.5, (q) => ({ steer: 1, throttle: q.c.speed < 55.5 ? 1 : 0 }), (q) => { q.c.d = 0; }); return (k.c.speed ** 2) / k.r.lat; }, 0);
all('speed lost, 2 s of full lock at 200', (n) => { const k = car(n, 200); const f = car(n, 200); go(k, 2, { steer: 1 }, (q) => { q.c.d = 0; q.c.yaw = 0; }); go(f, 2, {}); return (f.c.speed - k.c.speed) * 3.6; }, 0);

console.log('\nSlides on a 60 m bend at 95 km/h: into it with the handbrake, hold on the throttle, counter-steer out');
for (const n of Object.keys(CARS)) {
  const k = car(n, 95, track(60)); k.c.s = 195; let on = 0, deg = 0, out = 0, lo = 99, minD = 9, maxD = -9;
  go(k, 0.25, { throttle: 1 }); const v0 = k.c.speed;
  go(k, 0.35, { steer: 1, slide: true }); go(k, 0.5, { steer: 1 }); go(k, 1.3, {}, (q) => { deg = Math.max(deg, q.r.angle * 57.3); lo = Math.min(lo, q.c.speed); minD = Math.min(minD, q.c.d); maxD = Math.max(maxD, q.c.d); if (trace && Math.round(q.t / DT) % 12 === 0) console.log(R(q.t), 'd', R(q.c.d), 'v', R(q.c.speed * 3.6, 0), 'angle', R(q.r.angle * 57.3, 1), 'lat', R(q.r.lat, 1), 'want', R(q.r.want)); });
  const v1 = k.c.speed; const at = k.t; go(k, 1.5, (q) => ({ steer: q.r.way ? -1 : 0 }), (q) => { if (!q.r.way && !out) out = q.t - at; });
  for (const e of k.ev) if (e.t === 'slide') on = e.on ? e.at - 0.25 : on;
  row(`  ${n}`, `starts after ${R(on)} s, deepest ${R(deg, 0)} deg, ${R(v0 * 3.6, 0)} -> ${R(v1 * 3.6, 0)} km/h, wanders ${R(minD, 1)}..${R(maxD, 1)} m, exit takes ${R(out)} s and leaves at ${R(k.c.speed * 3.6, 0)} km/h, angle then ${R(k.r.angle * 57.3, 1)}`);
}
console.log('\nBrake flick, 130 km/h (steer + brake): does the back go?');
for (const n of Object.keys(CARS)) { const k = car(n, 130, track(75)); k.c.s = 198; go(k, 0.5, { steer: 1 }); go(k, 1.2, { steer: 1, brake: 0.8, throttle: 0 }); row(`  ${n}`, k.ev.some((e) => e.t === 'slide') ? `slides at ${R(k.ev.find((e) => e.t === 'slide').at)} s` : 'stays planted', `angle ${R(k.r.angle * 57.3, 0)}`); }
console.log('\nLift, 130 km/h mid-corner');
for (const n of Object.keys(CARS)) { const k = car(n, 130, track(80)); k.c.s = 198; go(k, 0.6, { steer: 1 }); go(k, 1.2, { steer: 1, throttle: 0 }); row(`  ${n}`, k.ev.some((e) => e.t === 'slide') ? `slides at ${R(k.ev.find((e) => e.t === 'slide').at)} s` : 'stays planted', `angle ${R(k.r.angle * 57.3, 0)}`); }
console.log('\nHands off through a bend at 200 km/h: metres it drifts wide in 2 s');
for (const r of [1400, 900, 650, 420]) row(`  radius ${r}`, ...Object.keys(CARS).map((n) => { const k = car(n, 200, track(r)); k.c.s = 195; go(k, 2, (q) => ({ throttle: q.c.speed < 55.5 ? 1 : 0 })); return R(-k.c.d); }));

// They should feel like different cars, not the same one with other numbers on the card.
const feel = (n) => { const turn = car(n, 200); let best = 0; go(turn, 0.5, { steer: 1 }, (q) => { best = Math.max(best, q.r.lat); }); const p = car(n, 200); go(p, 1, { steer: 1 }, (q) => q.r.lat < best * 0.9); const k = car(n, 130, track(75)); k.c.s = 198; go(k, 0.5, { steer: 1 }); go(k, 1.2, { steer: 1, brake: 0.8, throttle: 0 }); return { bite: p.t, slides: k.ev.find((e) => e.t === 'slide')?.at ?? null }; };
const F = Object.fromEntries(NAMES.map((n) => [n, feel(n)])), bites = NAMES.map((n) => F[n].bite), spread = Math.max(...bites) / Math.min(...bites);
console.log(`\nQuickest to slowest to bite: ${spread.toFixed(2)} times. Brake flick slides: ${NAMES.map((n) => `${n} ${F[n].slides ? F[n].slides.toFixed(2) + ' s' : 'no'}`).join(', ')}`);
if (spread < 1.3) { console.error('BROKEN\n  the five cars turn in alike: give them their own mass and loose in run/save.ts'); process.exit(1); }
