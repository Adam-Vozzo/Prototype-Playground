// Drives whole nights headless with pilots of different skill, through the real Game, and fails if a limit is broken.
//   node scripts/midnight-wash/test-run.mjs [players = 24] [nights each = 5] [novice | decent | sharp]
//   node scripts/midnight-wash/test-run.mjs --cars [nights = 48]   every car against the others, nothing else different
//   node scripts/midnight-wash/test-run.mjs --patrols [players] [nights]   everyone takes the road with the police on it
//   node scripts/midnight-wash/test-run.mjs --fog | --clear …   everyone always takes the foggy road, or never does
//   node scripts/midnight-wash/test-run.mjs --roads [nights = 60000]   only the check below that every run starts with: random nights, no driving
//   node scripts/midnight-wash/test-run.mjs --parts [nights per part = 24] [part ids]   what each part is worth, fitted from the start
import { rolldown } from 'rolldown';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { cpus, tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';

const src = fileURLToPath(new URL('../../src/prototypes/midnight-wash/', import.meta.url));
async function bundle() {
  const dir = mkdtempSync(join(tmpdir(), 'mw-run-')), entry = join(dir, 'entry.ts'), file = join(dir, 'run.mjs');
  writeFileSync(entry, ['game', 'sim/sim', 'sim/mods', 'sim/driver', 'sim/road', 'core/loose', 'core/leg', 'core/rng', 'run/parts', 'run/change', 'run/rivals', 'run/night', 'run/run', 'run/save', 'run/upgrades', 'run/charms'].map((f) => `export * from ${JSON.stringify(join(src, f))};`).join('\n'));
  const b = await rolldown({ input: entry, logLevel: 'silent', external: (id) => { if (/^three|lib\/dom/.test(id)) throw new Error(`the run must not import ${id}`); return false; } });
  await b.write({ file, format: 'esm' }); return file;
}
// The same three people as test-sim.mjs. `taste`: do they build towards habits, or grab anything?
const PILOTS = {
  novice: { brave: 0.74, think: 0.3, room: 0.7, line: 0.2, slides: 0, wander: 0.5, keys: true, sight: 2.3, boost: 0.25, taste: 0 },
  decent: { brave: 0.88, think: 0.18, room: 0.55, line: 0.5, slides: 0.3, wander: 0.25, keys: true, sight: 2.9, boost: 0.6, taste: 0.6 },
  sharp: { brave: 0.99, think: 0.08, room: 0.35, line: 0.85, slides: 0.7, wander: 0.08, keys: false, sight: 3.4, boost: 1, taste: 1 },
};

/** Random turnings through random nights, with random parts on the car, at every fork, shop and duel. Nothing may throw, come up empty or offer the same thing twice. */
function wander(K, nights) {
  const bad = new Map(), say = (w, id, seed) => bad.set(w, bad.get(w) ?? `${w} (seed ${seed}, road ${id})`), rng = new K.Rng(77); let forks = 0;
  for (let i = 0; i < nights; i++) {
    const seed = (i * 2654435761 + 12345) >>> 0, first = i % 3 === 0; let id = '0';
    try {
      const run = new K.Run(seed, { car: 'hachi', first }), N = run.night;
      for (;;) {
        const two = N.after(id); if (!two.length) break; forks++;
        if (two.length === 2 && K.legNo(id) % 4 !== 3 && two[0].place === two[1].place) say('a fork with the same place twice', id, seed);
        for (const l of two) { if (['duel', 'boss'].includes(l.kind) !== !!l.rival) say(`a ${l.kind} with ${l.rival ? 'somebody' : 'nobody'} in it`, l.id, seed); if (!(l.length > 500) || !run.worth(l).what) say('a road that makes no sense', l.id, seed); }
        const l = two[rng.int(0, two.length - 1)]; id = l.id;
        if (i % 4 === 0) {
          const p = rng.pick(K.PARTS); if (!run.parts.includes(p.id)) { const off = run.comesOff(p); if (off) run.parts.splice(run.parts.indexOf(off.id), 1); run.parts.push(p.id); }
          if (l.rival) { const three = run.offer(K.rivalById(l.rival), K.actOf(Math.min(K.LEGS, K.legNo(id)))); if (three.length !== 3 || three.some((x) => !x) || new Set(three).size < 3) say('a reward without three different parts', id, seed); }
          if (l.kind === 'parking') { const shop = run.open(l); if (!shop.parts.length || shop.parts.some((x) => !x.part)) say('an empty shop', id, seed); if (!run.stock(seed, K.actOf(K.legNo(id)), shop.parts.map((x) => x.part.id)).length) say('nothing behind the spare wheel', id, seed); }
        }
      }
      if (K.legNo(id) !== K.LEGS + 1) say('a night that ends early', id, seed);
    } catch (e) { say(`threw: ${e.message}`, id, seed); }
  }
  return { forks, bad: [...bad.values()] };
}

/** What a swap card says against what the swap does. Every pair of parts for the same place (so every grade against every grade), in every car, next to several sets of other parts, every part lost to a rival, and what the shop asks against what it takes. */
const SPARED = new Set(['fragile', 'slideScrub', 'draftHeat', 'boostHeat', 'wallDamage', 'hitDamage', 'wallScrub', 'notice', 'jolt', 'price']), LASTS = new Set(['boostCost', 'cookedTime']);
const SCALE = { nearReach: 100, mend: 60, rainGrip: 20 }, PLAIN = new Set(['heatLimit', 'guard', 'kmCash', 'hitCash', 'nerveDrip', 'nearCool', 'nearHeal', 'nearSpirit', 'nearFree', 'slideFree', 'slideCool', 'slideHeal', 'passFree', 'passSpirit', 'flashSpirit', 'wallNerve', 'rainNerve', 'tunnelNerve', 'oncomingNerve', 'behindNerve', 'aheadNerve', 'hotNerve', 'hitNerve']);
function swaps(K) {
  const bad = new Map(), rng = new K.Rng(5), CARS = ['hachi', 'hako', 'kitsune', 'raijin', 'suisei']; let n = 0, rows = 0, sales = 0; const names = new Map(), plain = new K.Run(1, { car: 'hachi' }).stats(), say = (w, x) => bad.set(w, bad.get(w) ?? `${w}: ${x}`);
  for (const k of K.wordless([...K.PARTS, ...Object.values(K.HABITS)])) say('a number there are no words for', k);
  const car = (run) => { const S = run.stats(), out = { ...run.mods(), ...run.perks() }; for (const k in S) out[k] = S[k] / plain[k]; return out; };
  const Run_ = (c, parts, o = {}) => { const r = new K.Run(1, { car: c, ...o }); r.parts = [...parts]; return r; };
  const check = (run, on, off) => {
    const c = K.change(run, on, off), was = car(run), parts = [...run.parts], x = `${off?.name ?? 'nothing'} → ${on?.name ?? 'nothing'} in ${run.car} with ${parts.join(', ')}`; n++;
    if (on) run.fit(on, off); else run.parts = run.parts.filter((p) => p !== off.id);
    const is = car(run), seen = new Map();
    for (const l of c.rows) {
      const { key: k } = l; rows++; if (seen.has(k)) say(`two rows for ${k}`, x); seen.set(k, l); if ((names.get(l.name) ?? k) !== k) say(`“${l.name}” is two different things`, x); names.set(l.name, k);
      // What the driver gets, worked out here from the two cars and nothing else.
      const real = SPARED.has(k) ? was[k] - is[k] : LASTS.has(k) ? was[k] / is[k] - 1 : is[k] - was[k], mul = SCALE[k] ?? (PLAIN.has(k) ? 1 : 100), num = Number(l.value.replace(/[,¥]/g, '').replace('–', '-').match(/^[+-][\d.]+/)?.[0] ?? NaN);
      if (!(Math.abs(num - real * mul) <= (mul === 1 || mul === 60 ? 0.051 : 0.51))) say(`“${l.name} ${l.value}” is really ${(real * mul).toFixed(2)}`, x);
      if (Math.sign(num) !== Math.sign(real) || l.tone !== Math.sign(real)) say(`“${l.name} ${l.value}” has the wrong sign or colour`, x);
      if (l.name.split(' ').length > 6) say(`“${l.name}” is a sentence`, x);
    }
    for (const k in is) if (Math.abs(is[k] - was[k]) > 1e-9 && !seen.has(k)) say(`${k} changes and the card keeps quiet`, x);
    if (c.rows.some((l, i) => i && l.tone > c.rows[i - 1].tone)) say('a gain after a loss', x);
    const had = Run_(run.car, parts).habits(), has = run.habits(); if (had.filter((t) => !has.includes(t)).join() !== c.broke.join() || has.filter((t) => !had.includes(t)).sort().join() !== [...c.made].sort().join()) say('a set comes or goes unsaid', x);
    for (const t of [...c.broke, ...c.made]) for (const k of Object.keys({ ...K.HABITS[t].stats, ...K.HABITS[t].mods, ...K.HABITS[t].perks })) if (seen.has(k) && !seen.get(k).tag) say(`${k} isn’t put down to the ${t} set`, x);
  };
  const sim = { fit() {}, grant() {} };
  /** The tag at the shop, and the till. */
  const sell = (c, parts, on, price) => {
    const open = (cash) => { const r = Run_(c, parts); r.cash = cash; r.shop = { parts: [{ part: on, price, sold: false }], items: [], seed: 1 }; return r; }, pay = open(0).toPay({ part: on, price }), x = `${on.name} at ${price} onto ${parts.join(', ')}`, had = Math.max(pay, 0) + 1234; sales++;
    const rich = open(had); if (!rich.buy(on.id, sim) || had - rich.cash !== pay) say('the tag isn’t what the till takes', `${x}: ${pay}, ${had - rich.cash}`);
    const just = open(Math.max(pay, 0)); if (!just.buy(on.id, sim) || just.cash < 0) say('enough for the tag and still refused', x);
    if (pay > 0) { const r = open(pay - 1); if (r.buy(on.id, sim) || r.cash !== pay - 1) say('sold for less than the tag', x); }
  };
  for (const off of K.PARTS) for (const on of K.PARTS.filter((p) => p.slot === off.slot && p !== off)) for (let i = 0; i < 12; i++) {
    // Others that share a tag with one of the two, so sets come and go; the first time round, nothing else on the car.
    const tag = rng.pick([...off.tags, ...on.tags]), pool = K.PARTS.filter((p) => p !== on && p !== off && (rng.chance(0.3) || p.tags.includes(tag))), rest = []; for (const p of rng.shuffle ? rng.shuffle([...pool]) : pool.sort(() => rng.next() - 0.5)) if (i && rest.length < 7 && rest.filter((q) => q.slot === p.slot).length < K.SLOTS[p.slot].room - (p.slot === off.slot ? 1 : 0)) rest.push(p);
    const all = [...rest.map((p) => p.id), off.id]; check(Run_(CARS[i % 5], all), on, off); check(Run_(CARS[i % 5], all), null, off); if (i < 5) check(Run_(CARS[i], rest.map((p) => p.id)), on, null);
    if (i < 4) sell(CARS[i], i === 3 ? rest.map((p) => p.id) : all, on, Math.round(K.PRICE[on.tier] * [1, 0.9, 1.2, 1][i]));
  }
  console.log(`${n} swaps shown and then made, ${rows} rows checked, ${names.size} names; ${sales} sales`); return [...bad.values()];
}

/** Between nights, in the garage: a novice buys whatever catches their eye, the others what's cheapest of what helps. Then the best part they're allowed. */
function shopping(K, s, who, rng) {
  for (;;) {
    const can = K.UPGRADES.filter((u) => { const c = K.cost(u, s.ups[u.id] ?? 0); return c !== null && c <= s.cred; }); if (!can.length) break;
    K.buy(s, (who === 'novice' ? rng.pick(can) : can.sort((a, b) => K.cost(a, s.ups[a.id] ?? 0) - K.cost(b, s.ups[b.id] ?? 0))[0]).id);
  }
  const box = K.starters(s), top = box[0]?.tier; s.glove = box.length ? rng.pick(who === 'novice' ? box : box.filter((p) => p.tier === top)).id : '';
}

/** The garage's sums: nothing's ever lost or made, every level does what it says, old saves keep what they had, and rivals only ever get better. */
function garage(K) {
  const bad = [], ok = (is, what) => { if (!is) bad.push(what); }, rng = new K.Rng(9);
  for (let i = 0; i < 400; i++) { const s = K.tidy(null), purse = rng.int(0, 4000); s.cred = purse; for (let j = 0; j < 60; j++) K.buy(s, rng.pick(K.UPGRADES).id); ok(s.cred >= 0 && s.cred + s.spent === purse, 'street cred lost or made in the shop'); ok(K.UPGRADES.every((u) => (s.ups[u.id] ?? 0) <= u.levels), 'a level too many'); ok(((t) => K.UPGRADES.every((u) => t.ups[u.id] === s.ups[u.id]) && t.cred === s.cred && t.spent === s.spent)(K.tidy(JSON.parse(JSON.stringify(s)))), 'upgrades lost on the way to the disk'); K.refund(s); ok(s.cred === purse && !Object.keys(s.ups).length, 'a refund that isn’t one'); }
  const plain = new K.Run(1, { car: 'hachi' }), P = { ...plain.stats(), ...plain.mods(), cash: plain.cash };
  for (const u of K.UPGRADES) for (let n = 1, last = null; n <= u.levels; n++) { const r = new K.Run(1, { car: 'hachi', ups: { [u.id]: n } }), R = { ...r.stats(), ...r.mods(), cash: r.cash, lives: r.lives, n: 0 }, now = JSON.stringify(R); if (!['fix', 'part'].includes(u.id)) ok(now !== last && now !== JSON.stringify({ ...P, lives: 0, n: 0 }), `${u.name}, level ${n}, does nothing`); last = now; }
  const old = K.tidy({ v: 1, nights: 6, dawns: 0, welds: 3, found: ['dice'], met: { yagi: { met: 1, beaten: 0, lost: 1 } } }); ok(old.ups.body === 3 && old.ups.part === 2 && old.cred === 120, `an old save comes out as ${JSON.stringify([old.ups, old.cred])}`); ok(!K.tidy(null).cred && !K.tidy(null).charms, 'street cred or charms for nothing');
  { const v1 = K.tidy({ v: 1, nights: 9, dawns: 1, points: 186, ups: { body: 2, tank: 1 } }); ok(v1.cred === 186 && v1.spent === 160 && v1.charms === 24, `a save from before street cred comes out as ${JSON.stringify([v1.cred, v1.spent, v1.charms])}`); const again = K.tidy(JSON.parse(JSON.stringify(v1))); ok(JSON.stringify(again) === JSON.stringify(v1), 'an old save pays out twice'); }
  // The shrine: never one you have, each as likely as the next, and it runs out. Graphics are bought once and stay bought.
  { const first = {}; for (let i = 0; i < 9000; i++) { const s = K.tidy(null); s.charms = 10; const c = K.openBox(s, rng.next()); first[c.id] = (first[c.id] ?? 0) + 1; } const n = Object.values(first); ok(n.length === K.inBox(K.tidy(null)).length && Math.min(...n) > 285 && Math.max(...n) < 435, `the box isn't fair: ${JSON.stringify(first)}`);
    const s = K.tidy(null); s.charms = 9; ok(!K.openBox(s) && s.charms === 9, 'a box for nine charms'); s.charms = 1000; let was = 0, paid = 0; for (let c; (c = K.boxCost(s)) !== null;) { ok(c >= was && c <= 20, 'a box that gets cheaper, or dearer than it should'); was = c; paid += c; const had = s.cars.length; K.openBox(s, rng.next()); ok(new Set(s.cars).size === had + 1, 'a car you already had'); } ok(s.charms === 1000 - paid && !K.openBox(s), 'the sums of the box');
    ok(K.buySkin(s, 'hachi', 6) && !K.buySkin(s, 'hachi', 6) && !K.ownsSkin(s, 'hachi', 7) && K.ownsSkin(s, 'hachi', 2), 'graphics bought wrong'); s.paint.hachi = 6; s.paint.hako = 7; const b = K.tidy(JSON.parse(JSON.stringify(s))); ok(b.paint.hachi === 6 && !b.paint.hako && K.ownsSkin(b, 'hachi', 6) && b.cars.length === K.CARS.filter((c) => c.box).length + 1, 'graphics lost on the way to the disk, or worn without paying'); }
  for (const c of K.CARS) { ok(c.paints.length >= 8 && c.paints.slice(0, 6).every((p) => !p.charms && !p.rival) && c.paints.slice(6).every((p) => !p.charms !== !p.rival && p.livery), `${c.name}'s skins are out of order`); ok(c.id === 'hachi' || K.CAR_STATS[c.id], `${c.name} drives like nothing in particular`); }
  for (const r of K.RIVALS) { let was = -1; for (let n = 0; n < 12; n++) { const run = new K.Run(1, { car: 'hachi', calm: true, bested: { [r.id]: n }, dawns: n >> 2 }), s = run.rival(r.id); ok(s.spirit >= was, `${r.name} gets weaker`); was = s.spirit; } }
  // Charms: on a road with a rest area, all of them after you're back on it.
  for (let seed = 1; seed < 400; seed++) { const leg = new K.Leg(K.legSpec('0.0', seed * 7919, seed % 2 ? 'bayshore' : 'coast', 'parking', 90, { length: 1100 }), { x: 0, z: 0, y: 0, heading: 0 }), q = K.charmsOf(leg); ok(q.length === 1 && q[0].s > 640 && q[0].s < 900, `a charm at ${q[0]?.s} m on the way into a rest area`); }
  // Blank invoices: whatever you run into, it pays less than it costs to put right.
  { const p = K.partById('invoice'); ok(p.perks.hitCash * 100 > 1000 && p.perks.hitCash * 100 < 11000 * 0.6 && p.perks.hitCash * 35 < 4000 * 0.6, 'money in crashing'); }
  // One wreck a night, and no more.
  { const g = new K.Game(); g.save.nights = 2; g.use(new K.Run(3, { car: 'hachi', ups: { life: 1 } })); g.go('drive'); const still = { steer: 0, throttle: 0, brake: 0, slide: false, boost: false, flash: false, lookBack: false }; const go = () => { for (let i = 0; i < 30; i++) g.step(1 / 60, still); };  const ram = () => { const c = g.sim.car; c.body = 1; c.vs = 50; c.d = c.leg.lane(1); g.sim.traffic.length = 0; g.sim.put(16, 1, 'truck'); for (let i = 0; i < 40 && c.body <= 1 && !g.run.ended; i++) g.step(1 / 60, still); }; go(); go(); go(); ram(); ok(!g.run.ended && g.sim.car.body > 20, 'no second chance'); const w = g.run.pack(g.sim); ok(w.saved && K.Run.unpack(w)?.lives === 0, 'a second chance that comes back after a break'); go(); go(); ram(); ok(g.run.ended?.how === 'wrecked', 'a third chance'); }
  return [...new Set(bad)];
}

let K_ = null;
/** Notes who or what just cost you body, and, if that was the end of the car, whether it was fair. */
function blame(sim, c, before, spec, o, D) {
  let cause = c.scrape ? 'barrier, leaning' : sim.duel.on && sim.rival && Math.abs(K_.along(sim.rival) - K_.along(c)) < 7 ? 'rival’s bumper, silent' : 'traffic, silent', moving = false, kind = '', rel = 0; const e = sim.events.find((x) => (x.t === 'bump' || x.t === 'wall') && x.power > 0.02);
  if (e?.t === 'wall') cause = 'barrier';
  if (e?.t === 'bump') {
    const t = sim.cars.list.find((x) => x.id === e.id), nose = e.s > c.s + 1.2;
    cause = !e.id ? 'rival' : !t ? 'traffic, side' : t.siren ? 'police' : t.dir < 0 ? 'oncoming' : nose ? 'traffic, into the back' : 'traffic, side'; kind = t?.kind ?? '';
    moving = !!t && t.dir > 0 && t.move > 0 && t.move < 1; rel = t ? c.vs - t.vs * t.dir : 0;
  }
  const n = before - c.body, last = o.blows[o.blows.length - 1]; o.hurt[cause] = (o.hurt[cause] ?? 0) + n;
  if (last && last.cause === cause && o.t - last.t < 0.2 && n < 1) { last.n += n; last.t = o.t; } else o.blows.push({ n, cause, kind, moving, t: o.t, before, place: spec.place, leg: spec.kind, act: Math.min(3, Math.ceil(o.legT.length / 4 + 0.01)), duel: sim.duel.on, boost: c.boosting ?? false, speed: c.speed, over: c.speed - D.limit, rain: spec.weather.rain > 0.3 });
  if (c.body > 0) return;
  // The last five seconds decide it.
  const end = o.blows.filter((b) => o.t - b.t < 5), big = [...end].sort((a, b) => b.n - a.n)[0], had = end[0].before, knock = end.slice(1).filter((b, i) => b.t - end[i].t < 1.2).reduce((t, b) => t + b.n, 0) / end.reduce((t, b) => t + b.n, 0);
  o.death = { ...big, had, blows: end.length, cheap: /silent/.test(big.cause) ? 'worn away by a touch you can’t hear or see' : had > 55 ? 'healthy car gone in five seconds' : big.moving ? 'a car changed lane into you' : knock > 0.5 ? 'one hit bounced you into the rest' : big.cause === 'rival' || big.cause === 'police' ? `the ${big.cause} pushed you` : '' };
}

/** Drives the night that's loaded in `game` to its end and says how it went. */
function drive(K, game, who, rng, only) {
  K_ = K; const P = PILOTS[who], D = new K.Driver({ ...P }, rng), dt = 1 / 60, { run } = game, o = { t: 0, menus: 0, wins: 0, losses: 0, bossWin: [0, 0, 0], bossTry: [0, 0, 0], legT: [], duels: 0, picks: [], spent: 0, broke: 0, stuck: '', fog: 0, met: [], roads: [], law: [], blows: [], hurt: {}, death: null };
  let hold = 0, branch = 0, legAt = 0, legId = '', same = 0, lastS = 0, lastPlace = '', lastKind = '';
  const value = (p) => p.tier + P.taste * p.tags.reduce((t, g) => t + Math.min(2, run.tags().get(g) ?? 0) * 0.7, 0) + rng.range(0, 1);
  while (game.phase !== 'over' && game.phase !== 'dawn') {
    const { sim } = game, c = sim.car;
    if (game.phase === 'reward') { const three = run.reward.theirs; if (three.length !== 3) o.stuck = 'a reward without three parts'; const p = only ? null : [...three].sort((a, b) => value(b) - value(a))[0]; if (p) o.picks.push(p.id); game.choose(p); o.menus += 9; continue; }
    if (game.phase === 'parking') {
      const had = run.cash, shop = run.shop; if (!shop.parts.length) o.stuck = 'an empty shop'; if (!shop.parts.some((x) => run.toPay(x) <= had) && !shop.items.some((x) => x.price <= had)) o.broke++;
      if (c.body < c.stats.bodyMax * 0.55) run.buy('full', sim) || run.buy('patch', sim); else if (c.body < c.stats.bodyMax * 0.8) run.buy('patch', sim);
      if (!only) for (const x of [...shop.parts].sort((a, b) => value(b.part) - value(a.part))) if (run.toPay(x) <= run.cash) { const off = run.comesOff(x.part); if (!off || off.tier < x.part.tier) run.buy(x.part.id, sim); }
      if (!only && run.cash > 16000 && run.buy('more', sim)) for (const x of [...shop.parts].sort((a, b) => value(b.part) - value(a.part))) if (run.toPay(x) <= run.cash) { const off = run.comesOff(x.part); if (!off || off.tier < x.part.tier) run.buy(x.part.id, sim); }
      for (const x of shop.items) if (!['patch', 'full', 'more'].includes(x.id) && x.price <= run.cash - 6000) run.buy(x.id, sim);
      o.spent += had - run.cash; game.leave(); o.menus += 25; continue;
    }
    if (c.leg.spec.id !== legId) { if (legId) { o.legT.push(o.t - legAt); if (lastKind !== 'parking') o.roads.push([lastPlace, o.t - legAt]); } lastPlace = c.leg.spec.place; lastKind = c.leg.spec.kind; if (lastKind === 'patrol') o.law.push({ place: lastPlace, act: Math.ceil(K.legNo(c.leg.spec.id) / 4), chased: 0, caught: 0 }); legAt = o.t; legId = c.leg.spec.id; const two = run.plan.after(legId); if (!two.length && K.legNo(legId) <= K.LEGS) o.stuck = `no road after ${legId}`; const rest = two.findIndex((l) => l.kind === 'parking'), duel = two.findIndex((l) => l.kind === 'duel'); const cops = two.findIndex((l) => l.kind === 'patrol'), mist = two.findIndex((l) => K.inFog(l)); if (K.inFog(c.leg.spec)) o.fog++; branch = workerData.patrols && cops >= 0 ? cops : workerData.fog && mist >= 0 ? (workerData.fog > 0 ? mist : 1 - mist) : rest >= 0 && (c.body < c.stats.bodyMax * 0.55 || run.cash > 13000) ? rest : duel >= 0 && rng.chance(0.65) ? duel : rng.int(0, 1); }
    const a = K.along(c), foe = sim.rival, gap = foe ? K.along(foe) - a : 1e9;
    D.branch = branch; D.wish = null; D.cap = 1e9; D.manner.room = P.room; D.manner.sight = P.sight * (K.inFog(c.leg.spec) ? 0.6 : 1); /* it sees less in fog, like anyone */ let flash = false;
    if (foe?.waiting && gap < 60 && gap > -90) flash = Math.floor(o.t * 2) !== Math.floor((o.t - dt) * 2);
    if (sim.duel.on && gap > 14 && gap < 60 && foe.leg === c.leg && who !== 'novice') { D.wish = foe.d; D.wishWeight = 0.25; }
    const i = D.step(c, sim.seen(c), dt, sim.rig); hold -= dt;
    const room = D.limit - c.speed; if (hold <= 0 && c.nerve > 25 && c.heat < 70 && room > 8 && rng.chance(P.boost * (sim.duel.on ? 1 : 0.35) * dt * 1.6)) hold = rng.range(0.8, 2.4);
    if (sim.law.chasing && c.nerve > 10 && c.heat < 75 && room > 4) hold = Math.max(hold, 0.3); // a siren behind you: anyone puts their foot down
    i.boost = hold > 0 && room > 4 && c.heat < (who === 'novice' ? 101 : 90); i.flash = flash;
    const body = c.body, spec = c.leg.spec; game.step(dt, i); o.t += dt; run.said.length = 0;
    if (game.sim.car === c && c.body < body) blame(game.sim, c, body, spec, o, D);
    for (const e of game.sim.events) if (e.t === 'duel') { const b = K.rivalById(e.rival)?.boss; if (e.phase === 'start') { o.duels++; if (b) o.bossTry[b - 1]++; } if (e.phase === 'win') { o.wins++; if (b) { o.bossWin[b - 1]++; o.met.push([b, 1]); } } if (e.phase === 'lose') { o.losses++; if (b) o.met.push([b, 0]); } } else if (e.t === 'police' && o.law.length) { const l = o.law[o.law.length - 1]; if (e.phase === 'spotted') l.chased = 1; if (e.phase === 'caught') l.caught = 1; }
    if (Math.abs(c.s - lastS) < 1 && game.phase === 'drive') { if ((same += dt) > 12) { o.stuck = `${run.car} stood still on ${c.leg.spec.place} (${JSON.stringify({ kind: spec.kind, s: c.s, d: c.d, yaw: c.yaw, v: c.vs, body: c.body, heat: c.heat, gas: i.throttle, brake: i.brake, steer: i.steer, film: game.film?.what, near: game.sim.traffic.filter((t) => Math.abs(t.s - c.s) < 14).map((t) => [t.kind, +(t.s - c.s).toFixed(1), +(t.d - c.d).toFixed(1), +t.v?.toFixed(1)]) }, (k, v) => (typeof v === 'number' ? Math.round(v * 100) / 100 : v))})`; break; } } else { same = 0; lastS = c.s; }
    if (o.t > 2400) { o.stuck = 'a night without an end'; break; }
  }
  const left = game.sim.car.body; return { ...o, who, how: run.ended?.how ?? 'none', by: run.ended?.by?.id, legs: run.legsDone, near: run.near, earned: run.earned, cash: run.cash, parts: [...run.parts], habits: run.habits(), hits: run.hits, body: left, km: run.km };
}

if (!isMainThread) {
  const K = await import(pathToFileURL(workerData.file).href), out = [];
  globalThis.localStorage = { d: {}, getItem(k) { return this.d[k] ?? null; }, setItem(k, v) { this.d[k] = v; }, removeItem(k) { delete this.d[k]; } };
  parentPort.on('message', (job) => {
    if (!job) { parentPort.close(); return; }
    localStorage.d = {}; const rng = new K.Rng(job.seed * 77 + 5);
    if (job.car) { const g = new K.Game(); g.save.nights = 3; g.use(new K.Run(job.seed, { car: job.car })); g.go('drive'); parentPort.postMessage({ job, nights: [drive(K, g, job.who, rng)] }); return; }
    if (job.part !== undefined) { const g = new K.Game(); g.save.nights = 3; g.use(new K.Run(job.seed, { car: 'hachi', glove: job.part || undefined })); g.go('drive'); parentPort.postMessage({ job, nights: [drive(K, g, 'decent', rng, true)] }); return; }
    const g = new K.Game(), nights = [];
    for (let n = 0; n < job.nights; n++) { g.save.car = rng.pick(g.save.cars); shopping(K, g.save, job.who, rng); const had = g.save.cred, ups = g.save.spent; g.begin(job.seed * 100 + n); nights.push({ ...drive(K, g, job.who, rng), car: g.save.car, cars: g.save.cars.length, points: g.save.cred - had, ups, charms: g.run.charms, picked: g.run.picked }); }
    parentPort.postMessage({ job, nights });
  });
} else {
  const args = process.argv.slice(2), parts = args.includes('--parts'), num = args.filter((a) => /^\d+$/.test(a)).map(Number), file = await bundle(), K = await import(pathToFileURL(file).href);
  const S = swaps(K); if (S.length) { console.error('BROKEN\n  ' + S.slice(0, 20).join('\n  ')); process.exit(1); }
  const G = garage(K); if (G.length) { console.error('BROKEN\n  ' + G.join('\n  ')); process.exit(1); } console.log('The garage adds up');
  const t1 = Date.now(), W = wander(K, args.includes('--roads') ? num[0] ?? 60000 : 20000); console.log(`${W.forks} random forks in ${((Date.now() - t1) / 1000).toFixed(0)} s: ${W.bad.length ? 'BROKEN' : 'all fine'}`);
  if (W.bad.length) { console.error('  ' + W.bad.join('\n  ')); process.exit(1); } if (args.includes('--roads')) process.exit(0);
  const jobs = [], results = [], only = args.filter((a) => /^[a-z]+$/.test(a) && !K.CARS.some((c) => c.id === a));
  const carsToo = args.includes('--cars'), CAR = K.CARS.map((c) => c.id).filter((c, _, all) => !all.some((x) => args.includes(x)) || args.includes(c));
  if (carsToo) { for (const car of CAR) for (const who of Object.keys(PILOTS)) if (!only.length || only.includes(who)) for (let i = 0; i < (num[0] ?? 48); i++) jobs.push({ car, who, seed: 900 + i }); }
  else if (parts) for (const id of ['', ...K.PARTS.map((p) => p.id).filter((id) => !only.length || only.includes(id))]) for (let i = 0; i < (num[0] ?? 24) * (id ? 1 : 3); i++) jobs.push({ part: id, seed: 500 + i });
  else for (const who of Object.keys(PILOTS)) if (!only.length || only.includes(who)) for (let i = 0; i < (num[0] ?? 24); i++) jobs.push({ who, seed: 1 + i, nights: num[1] ?? 5 });
  const t0 = Date.now();
  await Promise.all(Array.from({ length: Math.max(1, Math.min(3, cpus().length - 1)) }, () => new Promise((done, fail) => { const w = new Worker(new URL(import.meta.url), { workerData: { file, patrols: args.includes('--patrols'), fog: args.includes('--fog') ? 1 : args.includes('--clear') ? -1 : 0 } }); const go = () => w.postMessage(jobs.shift() ?? null); w.on('message', (m) => { results.push(m); go(); }); w.on('error', fail); w.on('exit', done); go(); })));
  const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0), pct = (a, f) => `${Math.round((100 * a.filter(f).length) / Math.max(1, a.length))}%`, bad = [], check = (ok, what) => { if (!ok) bad.push(what); };
  const all = results.flatMap((r) => r.nights); for (const n of all) if (n.stuck) check(false, `dead end: ${n.stuck}`);
  if (carsToo) {
    // Legs reached, plus the sun and duels won, as for parts.
    const score = (n) => n.legs + (n.how === 'dawn' ? 2 : 0) + n.wins * 0.5;
    for (const who of Object.keys(PILOTS)) if (!only.length || only.includes(who)) { console.log(`\n${who}`); for (const car of CAR) { const a = results.filter((r) => r.job.car === car && r.job.who === who).flatMap((r) => r.nights), v = a.map(score), m = mean(v); console.log(`  ${car.padEnd(8)} score ${m.toFixed(2)} ±${Math.sqrt(mean(v.map((x) => (x - m) ** 2)) / v.length).toFixed(2)}  sunrise ${pct(a, (x) => x.how === 'dawn').padStart(4)}  wrecked ${pct(a, (x) => x.how === 'wrecked').padStart(4)}  duels ${mean(a.map((x) => x.wins)).toFixed(1)}/${mean(a.map((x) => x.wins + x.losses)).toFixed(1)}  near ${mean(a.map((x) => x.near)).toFixed(0)}  leg ${mean(a.flatMap((x) => x.legT)).toFixed(0)} s`); } }
  } else if (parts) {
    // Legs reached, plus a bit for body left and duels won: finer than win or lose.
    const score = (n) => n.legs + (n.how === 'dawn' ? 2 : 0) + n.wins * 0.5, by = new Map(); for (const r of results) by.set(r.job.part, [...(by.get(r.job.part) ?? []), ...r.nights]);
    const base = mean(by.get('').map(score)); console.log(`Nothing fitted: ${base.toFixed(2)}\n`);
    const rows = K.PARTS.filter((p) => by.has(p.id)).map((p) => { const a = by.get(p.id).map(score), m = mean(a), sd = Math.sqrt(mean(a.map((x) => (x - m) ** 2)) / a.length); return { p, d: m - base, sd }; }).sort((a, b) => b.d - a.d);
    for (const { p, d, sd } of rows) console.log(`${(d >= 0 ? '+' : '') + d.toFixed(2)} ±${sd.toFixed(2)}  ${p.tier} ${p.slot.padEnd(7)} ${p.name}`);
    if (!only.length) for (const t of [1, 2, 3]) console.log(`tier ${t}: ${mean(rows.filter((r) => r.p.tier === t).map((r) => r.d)).toFixed(2)}`);
  } else {
    for (const who of Object.keys(PILOTS)) if (!only.length || only.includes(who)) {
      const rs = results.filter((r) => r.job.who === who); console.log(`\n${who}`);
      const nights = rs[0].nights.length; for (let n = 0; n < nights; n++) { const a = rs.map((r) => r.nights[n]); console.log(`  night ${n + 1}: sunrise ${pct(a, (x) => x.how === 'dawn').padStart(4)}  wrecked ${pct(a, (x) => x.how === 'wrecked').padStart(4)}  boss 1/2/3 ${[1, 2, 3].map((b) => a.filter((x) => x.how === 'boss' && K.rivalById(x.by).boss === b).length).join('/')}  legs ${mean(a.map((x) => x.legs)).toFixed(1)}  min ${mean(a.map((x) => (x.t + x.menus) / 60)).toFixed(1)}  duels ${mean(a.map((x) => x.wins)).toFixed(1)}/${mean(a.map((x) => x.wins + x.losses)).toFixed(1)}  near ${mean(a.map((x) => x.near)).toFixed(0)}  hits ${mean(a.map((x) => x.hits)).toFixed(0)}  earned ${mean(a.map((x) => x.earned)).toFixed(0)}  left ${mean(a.map((x) => x.cash)).toFixed(0)}  parts ${mean(a.map((x) => x.parts.length)).toFixed(1)}  habits ${mean(a.map((x) => x.habits.length)).toFixed(1)}  street cred ${mean(a.map((x) => x.points)).toFixed(0)}  charms ${mean(a.map((x) => x.charms)).toFixed(1)} (${mean(a.map((x) => x.picked)).toFixed(1)} off the road)  upgrades ${mean(a.map((x) => x.ups)).toFixed(0)}`); }
      const a = rs.flatMap((r) => r.nights), won = a.filter((x) => x.how === 'dawn'); console.log(`  bosses won ${[0, 1, 2].map((b) => `${a.reduce((t, x) => t + x.bossWin[b], 0)}/${a.reduce((t, x) => t + x.bossTry[b], 0)}`).join(' ')}  leg ${mean(a.flatMap((x) => x.legT)).toFixed(0)} s  whole night ${won.length ? (mean(won.map((x) => x.t + x.menus)) / 60).toFixed(1) : '-'} min  couldn't afford a thing ${mean(a.map((x) => x.broke)).toFixed(2)}`);
      // By how many times they'd met: what a loss teaches has to show here.
      for (const b of [1, 2, 3]) { const m = [], first = []; for (const r of rs) { const all = r.nights.flatMap((x) => x.met.filter((y) => y[0] === b).map((y) => y[1])); all.forEach((w, i) => (m[i] ??= []).push(w)); if (all.length) first.push(all.indexOf(1) < 0 ? Infinity : all.indexOf(1) + 1); } console.log(`  boss ${b} by meeting: ${m.slice(0, 7).map((x) => `${pct(x, (w) => w)} of ${x.length}`).join('  ')}   first win within 1/2/3/4: ${[1, 2, 3, 4].map((k) => pct(first, (f) => f <= k)).join(' ')}`); }
      const sun = rs.map((r) => r.nights.findIndex((x) => x.how === 'dawn')); console.log(`  seen the sun by night: ${Array.from({ length: nights }, (_, n) => pct(sun, (s) => s >= 0 && s <= n)).join(' ')}   foggy roads a night ${mean(a.map((x) => x.fog)).toFixed(1)}`);
      const L = a.flatMap((x) => x.law), R = a.flatMap((x) => x.roads); console.log(`  seconds a leg: ${['bayshore', 'inner', 'coast', 'touge'].map((p) => `${p} ${mean(R.filter((x) => x[0] === p).map((x) => x[1])).toFixed(0)}`).join('  ')}\n  patrols, chased/caught of driven: ${['bayshore', 'inner', 'coast', 'touge'].map((p) => { const l = L.filter((x) => x.place === p); return `${p} ${l.filter((x) => x.chased).length}/${l.filter((x) => x.caught).length} of ${l.length}`; }).join('  ')}  (touge in act 1: ${L.filter((x) => x.place === 'touge' && x.act === 1).length})\n  first nights to the sun ${pct(rs.map((r) => r.nights[0]), (x) => x.how === 'dawn')}, later ones ${pct(rs.flatMap((r) => r.nights.slice(1)), (x) => x.how === 'dawn')}`);
      const D = a.filter((x) => x.death).map((x) => x.death), tally = (f, l = D) => { const m = new Map(); for (const d of l) { const k = f(d); m.set(k, (m.get(k) ?? 0) + 1); } return [...m].sort((x, y) => y[1] - x[1]).map(([k, n]) => `${k} ${n}`).join(', '); }, hurt = {}; for (const x of a) for (const [k, n] of Object.entries(x.hurt)) hurt[k] = (hurt[k] ?? 0) + n / a.length;
      console.log(`  body lost a night: ${Object.entries(hurt).sort((x, y) => y[1] - x[1]).map(([k, n]) => `${k} ${n.toFixed(0)}`).join(', ')}`);
      if (D.length) console.log(`  ${D.length} wrecks in ${a.length} nights, by blow: ${tally((d) => d.cause)}\n    road: ${tally((d) => d.place)}   leg: ${tally((d) => d.leg)}   act: ${tally((d) => d.act)}   in a duel ${D.filter((d) => d.duel).length}, in rain ${D.filter((d) => d.rain).length}\n    fair ${D.filter((d) => !d.cheap).length}, cheap ${D.filter((d) => d.cheap).length}: ${tally((d) => d.cheap, D.filter((d) => d.cheap)) || 'none'}\n    five seconds before: ${mean(D.map((d) => d.had)).toFixed(0)} body; ${mean(D.map((d) => d.blows)).toFixed(1)} blows; biggest cost ${mean(D.map((d) => d.n)).toFixed(0)} at ${(mean(D.map((d) => d.speed)) * 3.6).toFixed(0)} km/h`);
    }
    // What each sort of driver should get out of it. 24 players mislead by 15 points either way, so this only counts from 96.
    const of = (who) => results.filter((r) => r.job.who === who), share = (a, f) => a.filter(f).length / Math.max(1, a.length), sunBy = (rs, n) => share(rs, (r) => r.nights.slice(0, n).some((x) => x.how === 'dawn')), within = (what, v, lo, hi) => check(v >= lo && v <= hi, `${what}: ${Math.round(v * 100)}%, wanted ${lo * 100} to ${hi * 100}%`);
    if (of('sharp').length >= 96) within('sharp drivers see the sun on a first night', sunBy(of('sharp'), 1), 0.38, 0.57);
    if (of('decent').length >= 96) within('decent drivers see the sun on a first night', sunBy(of('decent'), 1), 0.16, 0.32);
    if (of('novice').length >= 96 && of('novice')[0].nights.length >= 8) {
      within('novices see the sun within eight nights', sunBy(of('novice'), 8), 0.45, 0.85);
      const tries = of('novice').map((r) => r.nights.flatMap((x) => x.met.filter((y) => y[0] === 2).map((y) => y[1]))).filter((x) => x.length); /* 0.65 until round 6, when bosses still weakened after beating you; they don't any more, so this takes longer. */ within('novices beat boss two within three meetings', share(tries, (x) => x.slice(0, 3).includes(1)), 0.4, 0.95);
    }
    const first = results.filter((r) => r.job.who === 'decent').map((r) => r.nights[0]), rate = first.filter((x) => x.how === 'dawn').length / first.length, later = results.filter((r) => r.job.who === 'decent').flatMap((r) => r.nights.slice(1)), won = all.filter((x) => x.how === 'dawn'), len = mean(won.map((x) => x.t + x.menus)) / 60;
    if (!only.length) { check(rate >= 0.06 && rate <= 0.32, `a decent driver sees the sun on ${Math.round(rate * 100)}% of first nights`); check(later.filter((x) => x.how === 'dawn').length / Math.max(1, later.length) > rate * 0.8, 'nights don’t get easier with practice'); check(!won.length || (len > 11 && len < 16.5), `a whole night takes ${len.toFixed(1)} minutes`);
    for (const how of ['dawn', 'wrecked', 'boss']) check(all.some((x) => x.how === how), `nobody's night ends '${how}'`); }
  }
  console.log(`\n${all.length} nights in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  if (bad.length) { console.error('BROKEN\n  ' + [...new Set(bad)].join('\n  ')); process.exit(1); } console.log('All limits hold.');
}
