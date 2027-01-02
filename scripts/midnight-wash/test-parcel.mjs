// A delivery from both ends: the parcel's picked up once whatever lane and speed you come at, thrown out once where the road ends, and paid for by the shape it's in, even if another delivery starts there.
//   node scripts/midnight-wash/test-parcel.mjs      a few seconds
import { PLACES, leg, load } from './sim-kit.mjs';
const K = await load(), { Sim, Run, BASE_STATS } = K, bad = []; let n = 0;
const ok = (is, what) => { n++; if (!is && !bad.includes(what)) bad.push(what); };
const COAST = { steer: 0, throttle: 0, brake: 0, slide: false, boost: false, flash: false, lookBack: false };
for (const place of PLACES) for (const v of [3, 12, 25, 45, 75, 95]) for (let lane = 0; lane < leg('x', 1, place).lanes; lane++) {
  const next = [leg('b', 9, place, 'courier')], at = `${place}, lane ${lane}, ${v} m/s`;
  const sim = new Sim({ first: leg('a', 5, place, 'courier', { length: 700 }), after: (id) => (id === 'a' ? next : []) }, { ...BASE_STATS }, () => null, 3), c = sim.car; sim.cars.fill = () => {}; sim.traffic = []; sim.quiet = true; c.d = c.leg.lane(lane);
  ok(!sim.cargo.on && sim.pickup, `${at}: it's in the car before you've got to it`); const got = []; let where = 0, paid = -1;
  for (let t = 0; t < 400 && !(c.leg.spec.id === 'b' && c.s > 200); t += 1 / 60) {
    c.vs = c.speed = v; c.d = c.leg.lane(Math.min(lane, c.leg.spec.lanes - 1)); c.vd = c.yaw = 0; sim.traffic = []; const spot = sim.pickup; if (c.leg.spec.id === 'a' && c.s > 400 && sim.cargo.on) sim.cargo.health = 40;
    sim.advance(1 / 60, { ...COAST, throttle: 0.5 });
    for (const e of sim.events) if (e.t === 'parcel') { got.push(`${c.leg.spec.id}${e.in ? '+' : '-'}${Math.round(e.health)}`); if (e.in) { where = spot.s - c.s; ok(where > 0 && where < 60 && Math.abs(spot.d) < c.leg.at(spot.s).half - 0.4, `${at}: it jumps from ${where.toFixed(0)} m away`); } else paid = sim.cargo.health; }
  }
  ok(got.join() === 'a+100,b-40,b+100', `${at}: ${got.join()}`); ok(Math.round(paid) === 40, `${at}: paid for the wrong parcel (${paid})`);
}
// Charms: always over a lane you can be in, each taken once and only by driving through it, and not where a boss waits.
let hung = 0, far = 0; for (const place of PLACES) for (const kind of ['cruise', 'duel', 'courier', 'patrol', 'parking', 'boss']) for (let seed = 1; seed < 26; seed++) for (const miss of [0, 1]) {
  const sim = new Sim({ first: leg('a', seed, place, kind), after: () => [] }, { ...BASE_STATS }, () => null, 3), c = sim.car, list = K.charmsOf(c.leg), at = `${place}, ${kind} ${seed}`; sim.traffic = []; sim.quiet = true;
  ok(list.length === (kind === 'boss' ? 0 : kind === 'cruise' ? 3 : 1), `${at}: ${list.length} charms`); if (!list.length) continue; let got = 0;
  for (const q of list) {
    hung++; const half = c.leg.at(q.s).half; far = Math.max(far, Math.abs(q.d) - half); ok(Math.abs(q.d) < half - 1.1 && q.s > 320 && q.s < c.leg.length - 300, `${at}: one hangs at ${q.s.toFixed(0)}, ${q.d.toFixed(1)}`);
    c.s = q.s - 30; sim.advance(1 / 60, COAST); // comes at it from just up the road, in its line or well beside it
    for (let t = 0; t < 1.4; t += 1 / 60) { c.vs = c.speed = 48; c.vd = c.yaw = 0; c.d = miss ? (q.d > 0 ? q.d - 2.2 : q.d + 2.2) : q.d + 1; sim.traffic = []; sim.advance(1 / 60, COAST); for (const e of sim.events) if (e.t === 'charm') { got++; ok(e.n === got, `${at}: counted ${e.n} for ${got}`); } }
  }
  ok(got === (miss ? 0 : list.length), `${at}: took ${got} of ${list.length}${miss ? ' by driving past' : ''}`);
}
console.log(bad.length ? `NO\n  ${bad.slice(0, 12).join('\n  ')}` : `Parcels and ${hung} charms: ${n}/${n} picked up once, thrown out once, paid for as they were`); process.exit(bad.length ? 1 : 0);
