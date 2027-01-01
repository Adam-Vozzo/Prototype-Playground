// Drives whole legs with pilots of different skill, headless, and fails if a limit is broken.
//   node scripts/midnight-wash/test-sim.mjs [seeds per cell = 12] [--only cruise|duel|fork|kinds]
import { PLACES as ALL, leg, load } from './sim-kit.mjs';
const K = await load(), { Sim, Driver, Rng, along, BASE_STATS, neutral } = K;
const PLACES = process.env.PLACE ? [process.env.PLACE] : ALL, N = Number(process.argv[2]) || 12, only = process.argv.includes('--only') ? process.argv.at(-1) : '';
export const PILOTS = {
  novice: { brave: 0.74, think: 0.3, room: 0.7, line: 0.2, slides: 0, wander: 0.5, keys: true, sight: 2.3, boost: 0.25 },
  decent: { brave: 0.88, think: 0.18, room: 0.55, line: 0.5, slides: 0.3, wander: 0.25, keys: true, sight: 2.9, boost: 0.6 },
  sharp: { brave: 0.99, think: 0.08, room: 0.35, line: 0.85, slides: 0.7, wander: 0.08, keys: false, sight: 3.4, boost: 1 },
};
const bad = []; const check = (ok, what) => { if (!ok && !bad.includes(what)) bad.push(what); };
const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0), pc = (a, q) => [...a].sort((x, y) => x - y)[Math.floor(a.length * q)] ?? 0;
const table = (rows) => { const keys = Object.keys(rows[0]), w = keys.map((k) => Math.max(k.length, ...rows.map((r) => String(r[k]).length))); console.log(keys.map((k, i) => k.padStart(w[i])).join('  ')); for (const r of rows) console.log(keys.map((k, i) => String(r[k]).padStart(w[i])).join('  ')); console.log(); };

/** Drives one sim to `until(sim)` or the time limit and says what happened. */
function run(sim, who, { until = () => false, max = 240, branch = null, flash = true, late = false, salt = N } = {}) {
  const P = PILOTS[who], rng = new Rng(sim.time * 1e3 + 77 + salt), D = new Driver({ ...P }, rng), c = sim.car, dt = 1 / 60;
  const o = { t: 0, near: 0, bump: 0, wall: 0, slide: 0, hot: 0, dry: 0, kmh: [], pass: 0, win: null, duelT: 0, body: 0, cargo: 100, squeeze: 0, spotted: 0, lost: 0, caught: 0, topKmh: 0, chain: 0, kicks: 0, nerveSpent: 0, maxStep: 0, rounds: 0 };
  let hold = 0, was = null, empty = false, bodyWas = c.body, body = c.body; const slow = new Map();
  while (!sim.over && o.t < max && !until(sim, o)) {
    const a = along(c), foe = sim.rival, gap = foe ? along(foe) - a : 1e9;
    const undecided = late && c.leg.spec.id === 'a' && c.leg.length - c.s > 250;
    D.branch = undecided ? null : branch; D.wish = undecided ? (branch ? -1.4 : 1.4) : null; D.wishWeight = 2; D.cap = 1e9; D.manner.room = P.room;
    // Blue lights behind: everyone tries harder, and saves the boost for when they can use it.
    const chased = sim.law.chasing > 0; D.manner.brave = P.brave * (chased ? 1.06 : 1);
    let doFlash = false;
    if (foe?.waiting && flash) { if (gap < 60 && gap > -90) { doFlash = Math.floor(o.t * 2) !== Math.floor((o.t - dt) * 2); } }
    if (sim.duel.on && gap > 8 && gap < 60 && foe.leg === c.leg && who !== 'novice' && gap > 14) { D.wish = foe.d; D.wishWeight = 0.25; }
    const i = D.step(c, sim.seen(c), dt, sim.rig);
    hold -= dt;
    const room = D.limit - c.speed, want = sim.duel.on || sim.law.chasing ? 1 : 0.35;
    if (hold <= 0 && c.nerve > 25 && c.heat < 70 && room > 8 && rng.chance(P.boost * want * dt * 1.6)) hold = rng.range(0.8, 2.4);
    i.boost = hold > 0 && room > 4 && c.heat < (who === 'novice' ? 101 : 90); i.flash = doFlash;
    sim.advance(dt, i); o.t += dt;
    const b = along(c), step = Math.hypot(b - a, 0); o.maxStep = Math.max(o.maxStep, step);
    const f = c.leg.at(c.s);
    check([c.s, c.d, c.vs, c.vd, c.yaw, c.nerve, c.heat, c.body, c.heave, c.rev].every(Number.isFinite), 'NaN in the car');
    check(Math.abs(c.d) < f.half - 0.55, `left the road (${c.leg.spec.place})`);
    check(step < 90 * dt * 1.2, `jumped ${step.toFixed(1)} m in a frame`);
    if (was) { const p = c.leg.place(c.s, c.d, 0), g = Math.hypot(p[0] - was[0], p[1] - was[1], p[2] - was[2]); check(g < c.speed * dt * 1.6 + 1.2, `jumped sideways or up at a ${c.s < 5 ? 'join' : 'hit'}`); was = [...p]; } else was = [...c.leg.place(c.s, c.d, 0)];
    o.kmh.push(c.speed * 3.6); o.topKmh = Math.max(o.topKmh, c.speed * 3.6);
    if (c.nerve < 5 && !empty) { o.dry++; empty = true; } if (c.nerve > 25) empty = false;
    if (sim.duel.on) { o.duelT += dt; if (Math.abs(gap) < 40) o.close = (o.close ?? 0) + dt; }
    for (const e of sim.events) {
      if (e.t === 'near') { o.near++; if (e.squeeze) o.squeeze++; o.chain = Math.max(o.chain, e.chain); } else if (e.t === 'bump') { o.bump += e.power > 0.12 ? 1 : 0.3; if (!e.id) o.rub = (o.rub ?? 0) + 1; } else if (e.t === 'wall') o.wall++;
      else if (e.t === 'slide' && !e.on) o.slide++; else if (e.t === 'overheat') o.hot++; else if (e.t === 'pass') o.pass++; else if (e.t === 'round') o.rounds++;
      else if (e.t === 'duel' && e.phase !== 'start') o.win = e.phase === 'win'; else if (e.t === 'police') o[e.phase]++; else if (e.t === 'wrecked') o.wrecked = true;
    }
    // Whatever costs you body says so, that very frame. And nobody is left standing in a lane for you to find at 200 km/h.
    check(c.body >= body - 1e-9 || sim.events.some((e) => e.t === 'wall' || e.t === 'bump'), 'body lost without a word'); body = c.body;
    for (const q of sim.cars.list) {
      if (q.speed > 3 || q.leg.twin === c.leg || !q.hurt) { slow.delete(q); continue; } slow.set(q, (slow.get(q) ?? 0) + 1);
      if (slow.get(q) === 45) check(Math.abs(q.d) - q.width / 2 > (q.leg.spec.lanes * 3.5) / 2 - 0.5, `a crashed ${q.kind} stands in the road (${q.leg.spec.place})`);
    }
    if (sim.cargo.on) o.cargo = sim.cargo.health;
    if (Math.round(o.t * 60) % 15 === 0) wall(sim);
  }
  o.body = bodyWas - c.body; return o;
}

const skill = (over = {}) => ({ id: 'r', top: 61, corner: 1, nerve: 0.5, spirit: 100, ...over });
const night = (first, next = []) => ({ first, after: (id) => (id === first.id ? next : id.length < 6 && next.length ? next.map((n, i) => ({ ...n, id: `${id}${i}`, seed: n.seed + id.length * 31 })) : []) });

/**
 * Is there a way through what's ahead without leaving the lanes? Walks a car of real width through where everybody really stands, crashed cars too, moving over one
 * lane in 28 m at most. (There's always the shoulder, but nobody should have to know that.) Says where the road is shut, or 0.
 */
let walls = 0, looks = 0;
function shutAt(L, from, to, cars) {
  const h = L.half - 1.6 - K.CAR_WIDTH / 2 + 0.15, step = 2.5, wide = (step * K.LANE) / 28, m = Math.floor((2 * h) / wide) + 1; let can = new Uint8Array(m).fill(1);
  for (let s = from; s < to; s += step) {
    const near = cars.filter((q) => Math.abs(q.s - s) < (q.length + K.CAR_LENGTH) / 2), next = new Uint8Array(m); let any = false;
    for (let i = 0; i < m; i++) if ((can[i] || can[i - 1] || can[i + 1]) && !near.some((q) => Math.abs(q.d + h - i * wide) < (q.width + K.CAR_WIDTH) / 2 + 0.05)) { next[i] = 1; any = true; }
    if (!any) return s; can = next;
  }
  return 0;
}
{ // It has to see a wall when there is one.
  for (const place of ['bayshore', 'inner']) {
    const L = new Sim(night(leg('a', 3, place)), { ...BASE_STATS }, () => null, 1).car.leg, n = K.forward(L), car = (ds, l, kind, d = L.lane(l)) => ({ s: 1000 + ds, d, length: K.SIZES[kind][0], width: K.SIZES[kind][1] }), row = (gap, kind) => Array.from({ length: n }, (_, l) => car(l * gap, l, kind));
    const shut = [row(0, 'truck'), row(0, 'sedan'), row(8, 'truck'), [...row(0, 'truck').slice(1), car(4, 0, 'truck', L.lane(0) + 0.6)]], open = [row(46, 'truck'), row(0, 'truck').slice(1), [...row(0, 'truck').slice(1), car(0, 0, 'sedan', 1.01 - L.half)]];
    check(shut.every((c) => shutAt(L, 900, 1150, c)) && open.every((c) => !shutAt(L, 900, 1150, c)), 'the check for walls of cars is blind');
  }
}
function wall(sim) {
  const L = sim.leg, c = sim.car, list = sim.cars.list.filter((t) => t.leg === L && t.dir > 0 && !t.siren);
  for (const t of list) if (!t.hurt && t.s < L.length - 250) check(Math.abs(t.d) + t.width / 2 < L.at(t.s).half + 0.05, 'traffic left the road');
  const to = Math.min(c.s + 160, L.length - 5); if (K.forward(L) < 2 || to < c.s + 20) return;
  looks++; const at = shutAt(L, c.s + 8, to, list); if (!at) return;
  walls++; if (process.env.WALLS) console.log('shut', L.spec.place, `${(at - c.s) | 0} m ahead, ${(L.length - at) | 0} m left:`, list.filter((q) => Math.abs(q.s - at) < 50).map((q) => `${q.kind}${q.hurt ? ' (crashed)' : ''} lane ${q.lane} s ${(q.s - at) | 0} d ${q.d.toFixed(1)} v ${q.vs.toFixed(0)}`).join(' | '));
}

if (!only || only === 'cruise') {
  const rows = [];
  for (const place of PLACES) for (const who of Object.keys(PILOTS)) {
    const all = [];
    for (let i = 0; i < N; i++) { const rain = i % 3 === 2 ? 0.9 : 0; const sim = new Sim(night(leg('a', 100 + i * 7, place, 'cruise', { clock: (i * 61) % 460, weather: { rain, wet: rain ? 1 : 0.3, fog: 0 } })), { ...BASE_STATS }, () => skill(), i + 1); all.push(run(sim, who)); }
    const min = all.reduce((t, o) => t + o.t, 0) / 60, sum = (k) => all.reduce((t, o) => t + o[k], 0);
    rows.push({ place, pilot: who, 'leg s': mean(all.map((o) => o.t)).toFixed(0), 'avg km/h': mean(all.flatMap((o) => [mean(o.kmh)])).toFixed(0), top: Math.max(...all.map((o) => o.topKmh)).toFixed(0), 'near/min': (sum('near') / min).toFixed(1), squeeze: (sum('squeeze') / min).toFixed(1), chain: Math.max(...all.map((o) => o.chain)), 'hits/min': (sum('bump') / min).toFixed(2), 'walls/min': (sum('wall') / min).toFixed(2), 'slides/min': (sum('slide') / min).toFixed(1), 'body lost': mean(all.map((o) => o.body)).toFixed(0), wrecked: all.filter((o) => o.wrecked).length, cooked: (sum('hot') / N).toFixed(1), 'nerve dry': (sum('dry') / N).toFixed(1) });
    if (who === 'decent') { const r = rows.at(-1); check(+r['hits/min'] < 2.5, `${place}: a decent driver hits things ${r['hits/min']} times a minute`); check(r.wrecked <= N / 10, `${place}: decent drivers wreck`); check(+r['leg s'] > 38 && +r['leg s'] < 130, `${place}: leg takes ${r['leg s']} s`); }
  }
  console.log('Cruising'); table(rows); console.log(`Traffic: ${looks} looks\n`);
}

if (!only || only === 'fork') {
  let n = 0, ok = 0, met = 0; const hits = [];
  // The last few went wrong once: a driver of ours stuck to its lane too long and was carried off down the other road.
  const cases = []; for (const a of PLACES) for (const b of PLACES) for (const way of [0, 1]) for (let i = 0; i < Math.max(6, N / 2); i++) cases.push([a, b, way, i, N]);
  cases.push(['inner', 'coast', 1, 4, 12], ['inner', 'coast', 1, 1, 12]);
  for (const [a, b, way, i, salt] of cases) {
    const other = PLACES[(PLACES.indexOf(b) + 1 + i) % 4], two = way ? [leg('l', 5 + i, other), leg('r', 9 + i, b)] : [leg('l', 5 + i, b), leg('r', 9 + i, other)];
    const sim = new Sim(night(leg('a', 40 + i * 13, a, 'cruise', { length: 1000 }), two), { ...BASE_STATS }, () => skill(), i + 3);
    // Half of them sit on the wrong side and only make up their minds at the 250 m sign.
    let faced = false; const who = ['novice', 'decent', 'sharp'][i % 3], late = i % 4 >= 2;
    const o = run(sim, who, { branch: way, late, salt, max: 120, until: (s) => { const c = s.car; if (s.cars.list.some((t) => t.dir < 0 && t.s > c.s - 3 && t.leg === c.leg && (c.leg.spec.id === 'a' ? t.s > c.leg.length - K.ONE_WAY.before : t.s < K.ONE_WAY.after))) faced = true; return s.leg.spec.id !== 'a' && s.car.s > 250; } }); n++; if (faced) met++;
    if (sim.leg.spec.id === (way ? 'r' : 'l')) ok++; else console.log('  missed:', a, '->', b, way ? 'right' : 'left', 'seed', i, who, late ? 'late' : '', o.wrecked ? 'wrecked' : `at ${sim.leg.spec.id} ${sim.car.s.toFixed(0)}`); hits.push(o.wall + o.bump);
  }
  console.log(`Forks: ${ok}/${n} went the way they meant to, ${mean(hits).toFixed(2)} knocks each, ${met} met someone head on around the split\n`); check(ok === n, 'a fork took someone the wrong way'); check(!met, 'oncoming traffic at a fork');
  // Let go of the wheel in any lane before any exit, or any join where the right lane closes: the road leads you into your own side before anyone can come the other way.
  { const wrong = {}; let runs = 0, own = 0;
    for (const a of PLACES) for (const b of PLACES) for (const way of [-1, 1, 0]) for (let i = 0; i < 3; i++) for (const v of [22, 36, 45, 55]) for (let lane = 0; lane < leg('x', 1, a).lanes; lane++) {
      const other = PLACES[(PLACES.indexOf(b) + 1 + i) % 4], first = leg('a', 60 + i * 7, a, 'cruise', { length: 1000 }), two = way < 0 ? [leg('l', 3 + i, b), leg('r', 4 + i, other)] : way ? [leg('l', 3 + i, other), leg('r', 4 + i, b)] : [leg('l', 3 + i, b)];
      if (!way && (first.twoWay || !two[0].twoWay)) continue;
      const sim = new Sim(night(first, two), { ...BASE_STATS }, () => skill(), i), c = sim.car; sim.cars.fill = () => {}; sim.traffic = []; c.s = 1000 - 280; c.d = c.leg.lane(lane); if (way && c.d * way <= 0.1) continue; // that lane doesn't lead there
      c.vs = c.speed = v; c.vd = 0; let hit = 0, most = -9;
      for (let t = 0; t < 60 && !(c.leg.spec.id !== 'a' && c.s > K.ONE_WAY.after + 40); t += 1 / 60) { sim.traffic = []; sim.advance(1 / 60, { steer: 0, throttle: c.speed < v ? 0.7 : 0, brake: 0, slide: false, boost: false, flash: false, lookBack: false }); hit += sim.events.filter((e) => e.t === 'wall').length; if (c.leg.spec.id !== 'a' && c.s > K.ONE_WAY.after - 10) most = Math.max(most, c.d); }
      runs++; if (c.leg.spec.id === (way > 0 ? 'r' : 'l') && c.s > K.ONE_WAY.after && (!c.leg.spec.twoWay || (!hit && most < -K.CAR_WIDTH / 2))) own++; else (wrong[`${a} -> ${b} ${way < 0 ? 'left' : way ? 'right' : 'join'}`] ??= []).push(`lane ${lane} at ${v} m/s: d ${most.toFixed(1)}${hit ? ', wall' : ''}`);
    }
    for (const [k, l] of Object.entries(wrong)) console.log('  hands off,', k, l.length, l.slice(0, 3).join('; ')); console.log(`Hands off from any lane, every exit and closing join: ${own}/${runs} ended in their own lane\n`); check(own === runs, 'a road leads you into oncoming traffic'); }
  // Minds made up late, from every lane on the wrong side: 420 m is enough to cross, on every pair of roads. 
  { let went = 0, tried = 0; for (const a of PLACES) for (const b of PLACES) for (const way of [0, 1]) for (const v of [30, 45, 58]) for (let lane = 0; lane < leg('x', 1, a).lanes; lane++) {
    const sim = new Sim(night(leg('a', 60 + v, a, 'cruise', { length: 1000 }), [leg('l', 5, b), leg('r', 9, b)]), { ...BASE_STATS }, () => null, 3), c = sim.car, D = new Driver(K.DECENT, new Rng(3)); if (c.leg.lane(lane) * (way ? 1 : -1) > 0) continue;
    sim.quiet = true; sim.traffic = []; c.s = 580; c.d = c.leg.lane(lane); c.vs = c.speed = v; D.branch = way; for (let t = 0; t < 60 && c.leg.spec.id === 'a'; t += 1 / 60) sim.advance(1 / 60, D.step(c, [], 1 / 60)); tried++; if (c.leg.spec.id === (way ? 'r' : 'l')) went++; else console.log('  late and missed:', a, '->', b, way ? 'right' : 'left', 'lane', lane, v); }
    console.log(`Across the road in the last 420 m: ${went}/${tried} made it\n`); check(went === tried, 'too late to change your mind at a fork'); }
  // The nose eases a car over, straight or sideways, wherever it's met: nobody is put down somewhere else between one step and the next, nor over the join.
  // Measured on top of the car's own sideways speed, which at full lock is far more than the 8 m/s the nose may add.
  { let worst = 0, at = ''; for (const a of PLACES) for (const v of [16, 30, 45, 60]) for (const to of [95, 70, 40]) for (const d of [-0.6, -0.1, 0, 0.1, 0.6]) for (const yaw of [0, 0.6, -0.6]) for (const steer of [-1, 0, 1]) {
    const sim = new Sim(night(leg('a', 64, a, 'cruise', { length: 1000 }), [leg('l', 5, a), leg('r', 9, a)]), { ...BASE_STATS }, () => null, 3), c = sim.car; sim.quiet = true; sim.traffic = []; c.s = 1000 - to; c.d = d; c.vs = c.speed = v; c.yaw = yaw;
    let d0 = c.d, L = c.leg; for (let t = 0; t < 4 && !(c.leg !== L && c.s > 20); t += K.DT) { const on = c.leg, own = Math.abs(c.vd); sim.advance(K.DT, { steer, throttle: 0.5, brake: 0, slide: false, boost: false, flash: false, lookBack: false }); const now = c.d + (c.leg === on ? 0 : c.leg.offset), hop = Math.abs(now - d0) / K.DT - Math.max(own, Math.abs(c.vd)); d0 = c.d; if (hop > worst) { worst = hop; at = `${a} at ${v} m/s, ${to} m before it, d ${d}, yaw ${yaw}, steer ${steer}: ${c.leg.spec.id} ${c.s.toFixed(1)} d ${c.d.toFixed(2)}`; } } }
    console.log(`Most the nose adds to anyone's own sideways speed: ${worst.toFixed(1)} m/s (${at})\n`); check(worst < 8.5, 'the nose of a fork throws cars sideways'); }
  // Nobody steering at all, straight at the nose.
  let calm = 0; for (let i = 0; i < 8; i++) { const sim = new Sim(night(leg('a', 60 + i, 'bayshore', 'cruise', { length: 900 }), [leg('l', 3, 'inner'), leg('r', 4, 'coast')]), { ...BASE_STATS }, () => skill(), i); sim.quiet = true; sim.traffic = []; let w = 0; const D = new Driver(K.DECENT, new Rng(3)); for (let t = 0; t < 40 && sim.leg.spec.id === 'a'; t += 1 / 60) { D.wish = 0; D.wishWeight = 9; const go = D.step(sim.car, [], 1 / 60); sim.advance(1 / 60, sim.car.s > 640 ? { ...go, steer: 0, brake: 0, throttle: 1 } : go); w += sim.events.filter((e) => e.t === 'wall').length; } if (!w && sim.leg.spec.id !== 'a') calm++; }
  console.log(`Hands off at the split: ${calm}/8 slipped by untouched\n`); check(calm === 8, 'the nose of a fork hurts');
}

if (!only || only === 'duel') {
  const rows = [], FOES = { easy: skill({ top: 58, corner: 0.88, nerve: 0.3, cool: 0.3 }), even: skill({ top: 61.5, corner: 1, nerve: 0.5 }), hard: skill({ top: 65, corner: 1.08, nerve: 0.8, cool: 0.85, blocks: 0.6, aggression: 0.6, stats: { accel: 11.8 } }) };
  for (const place of PLACES) for (const [name, foe] of Object.entries(FOES)) for (const who of Object.keys(PILOTS)) {
    const all = [];
    for (let i = 0; i < N; i++) { const next = [leg('l', 5 + i, place), leg('r', 9 + i, place)]; const sim = new Sim(night(leg('a', 200 + i * 17, place, 'duel', { rival: 'r', clock: 120 }), next), { ...BASE_STATS }, () => ({ ...foe }), i + 1); all.push(run(sim, who, { max: 260, branch: i % 2, until: (s, o) => o.win !== null })); }
    const T = all.filter((o) => o.win !== null);
    rows.push({ place, rival: name, pilot: who, won: `${Math.round((100 * T.filter((o) => o.win).length) / N)}%`, undecided: N - T.length, 'median s': pc(T.map((o) => o.duelT), 0.5).toFixed(0), '10%': pc(T.map((o) => o.duelT), 0.1).toFixed(0), '90%': pc(T.map((o) => o.duelT), 0.9).toFixed(0), passes: mean(T.map((o) => o.pass)).toFixed(1), 'within 40 m': `${Math.round((100 * mean(T.map((o) => o.close ?? 0))) / Math.max(1, mean(T.map((o) => o.duelT))))}%`, 'body lost': mean(all.map((o) => o.body)).toFixed(0), hits: mean(all.map((o) => o.bump)).toFixed(1), rubs: mean(all.map((o) => o.rub ?? 0)).toFixed(1), walls: mean(all.map((o) => o.wall)).toFixed(1), cooked: mean(all.map((o) => o.hot)).toFixed(1) });
  }
  console.log('Duels'); table(rows);
  const even = rows.filter((r) => r.rival === 'even' && r.pilot === 'decent'); for (const r of even) { check(+r['median s'] > 25 && +r['median s'] < 95, `${r.place}: an even duel takes ${r['median s']} s`); }
  // Somebody to race, not somebody to leave behind or chase: the lead changes hands, and you can nearly always see each other.
  const near = mean(even.map((r) => parseInt(r['within 40 m']))), swaps = mean(even.map((r) => +r.passes)); console.log(`An even duel, a decent driver: the lead changes ${swaps.toFixed(1)} times, ${near.toFixed(0)}% of it within 40 m`);
  check(swaps >= 2.5, `the lead changes ${swaps.toFixed(1)} times in an even duel`); check(near >= 70, `even rivals are out of sight: ${near.toFixed(0)}% within 40 m`);
  const w = (p, f) => mean(rows.filter((r) => r.pilot === p && r.rival === f).map((r) => parseInt(r.won)));
  console.log(`Wins   easy: ${['novice', 'decent', 'sharp'].map((p) => w(p, 'easy').toFixed(0)).join(' / ')}   even: ${['novice', 'decent', 'sharp'].map((p) => w(p, 'even').toFixed(0)).join(' / ')}   hard: ${['novice', 'decent', 'sharp'].map((p) => w(p, 'hard').toFixed(0)).join(' / ')}   (novice / decent / sharp)\n`);
  check(w('sharp', 'even') > w('novice', 'even'), 'skill does not win duels'); check(w('decent', 'easy') > 60, 'easy rivals are not easy');
}

if (!only || only === 'kinds') {
  const rows = [], pct = (p, k) => `${Math.round((100 * p.filter((o) => o[k]).length) / Math.max(1, p.filter((o) => o.spotted).length))}%`;
  for (const place of PLACES) for (const who of Object.keys(PILOTS)) {
    const c = []; for (let i = 0; i < N; i++) c.push(run(new Sim(night(leg('a', 300 + i, place, 'courier')), { ...BASE_STATS }, () => skill(), i), who));
    const row = { place, pilot: who, 'cargo left': mean(c.map((o) => o.cargo)).toFixed(0), worst: Math.min(...c.map((o) => o.cargo)).toFixed(0) };
    // The first act (22:10) and the last (04:00). Nobody meets a patrol on the pass in the first.
    for (const [when, clock] of [['early', 70], ['late', 420]]) {
      if (when === 'early' && place === 'touge') { for (const k of ['chased', 'away', 'caught']) row[`early: ${k}`] = '-'; continue; } const p = [], at = { clock };
      for (let i = 0; i < N * 3; i++) p.push(run(new Sim(night(leg('a', 400 + i, place, 'patrol', at), [leg('l', 3, place, 'cruise', at), leg('r', 4, place, 'cruise', at)]), { ...BASE_STATS }, () => skill(), i), who, { max: 190, branch: i % 2, until: (s, o) => o.lost + o.caught > 0 }));
      row[`${when}: chased`] = p.filter((o) => o.spotted).length; row[`${when}: away`] = pct(p, 'lost'); row[`${when}: caught`] = pct(p, 'caught');
    }
    rows.push(row);
  }
  console.log('Courier and patrol (one chase each, everybody running for it)'); table(rows);
  const away = (who, when) => mean(rows.filter((r) => r.pilot === who && r[`${when}: away`] !== '-').map((r) => parseInt(r[`${when}: away`]))), all = (when) => ['novice', 'decent', 'sharp'].map((w) => away(w, when).toFixed(0)).join(' / ');
  console.log(`Got away, first act: ${all('early')}   last act: ${all('late')}   (novice / decent / sharp; meant to be about 50 / 80 / 90, then 30 / 60 / 75)\n`);
  check(away('novice', 'early') > 40 && away('novice', 'early') < 65, 'novices and the police, first act: ' + away('novice', 'early')); check(away('decent', 'early') > 65, 'decent drivers and the police, first act: ' + away('decent', 'early'));
  check(away('novice', 'late') > 15 && away('novice', 'late') < away('novice', 'early') - 5, 'novices and the police, last act: ' + away('novice', 'late')); check(away('decent', 'late') > 48 && away('decent', 'late') < 78, 'decent drivers and the police, last act: ' + away('decent', 'late'));
  // Somebody you went by wants a race. Say nothing and it asks once more, from your mirrors; never a third time, never with the fork coming up, and not if you've left it behind.
  { let met = 0, twice = 0, more = 0, late = 0, chance = 0, pest = 0;
    for (const place of ALL) for (const who of ['novice', 'decent', 'sharp']) for (let i = 0; i < 6; i++) for (const leave of [false, true]) {
      const sim = new Sim(night(leg('a', 300 + i * 7, place, 'duel', { rival: 'r', length: 5000 }), [leg('l', 4, place), leg('r', 5, place)]), { ...BASE_STATS }, () => skill({}), i), D = new Driver({ ...PILOTS[who] }, new Rng(i)), c = sim.car; let asks = 0;
      for (let t = 0; t < 150 && !sim.over && c.leg.spec.id === 'a'; t += 1 / 60) {
        c.body = 100; sim.advance(1 / 60, D.step(c, sim.seen(c), 1 / 60, sim.rig)); const r = sim.rival; if (r && asks && !leave && Math.abs(along(c) - along(r)) < 70) chance += 1 / 60;
        for (const e of sim.events) if (e.t === 'challenge') { asks++; if (c.s > c.leg.length - 700) late++; if (leave) { if (asks === 1) c.s += 170; else pest++; } }
      }
      if (!leave) { if (asks) met++; if (asks > 1) twice++; if (asks > 2) more++; }
    }
    console.log(`Waiting rivals: ${met} of 72 asked, ${twice} asked again, the chance stays ${(chance / Math.max(1, met)).toFixed(0)} s\n`);
    check(met >= 70, `only ${met} of 72 waiting rivals asked for a race`); check(twice >= 48, `only ${twice} of 72 asked a second time`); check(!more, `${more} asked a third time`); check(!late, `${late} asked with the fork coming up`); check(!pest, `${pest} asked again after being left behind`); check(chance / Math.max(1, met) > 15, 'the chance to race is gone too soon'); }
  // Always 96: with a dozen, bosses once went from 8 wins to 2 over three versions and it passed for luck.
  const rounds = [], FIGHTS = 96; for (let i = 0; i < FIGHTS; i++) { const sim = new Sim(night(leg('a', 500 + i, 'bayshore', 'boss', { rival: 'r', length: 4200 }), [leg('l', 3, 'inner'), leg('r', 4, 'coast')]), { ...BASE_STATS }, () => skill({ rounds: 2, top: 62 }), i); rounds.push(run(sim, i % 2 ? 'sharp' : 'decent', { max: 300, salt: 12, until: (s, o) => o.win !== null })); }
  console.log(`Bosses (2 rounds): won ${rounds.filter((o) => o.win).length}/${FIGHTS}, ${mean(rounds.map((o) => o.duelT)).toFixed(0)} s, ${mean(rounds.map((o) => o.rounds)).toFixed(1)} rounds lost by the boss before the end\n`); { const won = rounds.filter((o) => o.win).length; check(won >= 32, `bosses are too strong: ${won} of ${FIGHTS} won, at least 32`); check(won <= 70, `bosses are pushovers: ${won} of ${FIGHTS} won`); }
}
void neutral;
if (looks) { console.log(`Walls of cars, every drive above: ${looks} looks, shut ${walls} times\n`); check(!walls, 'traffic shuts the road'); }
if (bad.length) { console.error('BROKEN\n  ' + bad.join('\n  ')); process.exit(1); }
console.log('All limits hold.');
