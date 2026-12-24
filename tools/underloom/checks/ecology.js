/**
 * Ten minutes in the Terrarium with nobody interfering, then four questions asked in a bare pen. Before that, the pit's own bells.
 *
 *   node tools/underloom/shot.mjs --area sampler --script tools/underloom/checks/ecology.js
 *
 * Takes about two minutes. The hero is a ghost, held far above it all. `ms.animals` is what the animals cost per step.
 */
const at = (p) => import('/src/prototypes/underloom/' + p + '.ts');
const [{ Mason }, { spawn }, { ecosystem }, { societyOf }, { prop }] = await Promise.all(['areas/mason', 'fauna/fauna', 'fauna/warden', 'fauna/society', 'sim/props'].map(at));
const V = (x, y, z) => g.player.pos.clone().set(x, y, z);
const kinds = ['nib', 'shuttlejaw', 'snips', 'heddle', 'beadle'];
const society = societyOf(g),
  away = V(0, 300, 0),
  failed = [];
const expect = (ok, what) => void (ok || failed.push(what));
/** Run a while with the hero out of it, looking every second. */
const run = async (seconds, look) => {
  for (let t = 0; t < seconds; t++) {
    g.run(1, () => g.player.place(away, 0));
    look?.(t);
    if (t % 20 === 0) await new Promise((r) => setTimeout(r));
  }
};
g.cheats.god = true;

// People can call an animal up at any station, so there has to be a map under all of them.
const map = society.navFor(null),
  offMap = Object.entries(g.area.spawns).filter(([, s]) => map.nearest(s.pos) < 0).map(([name]) => name);
expect(!offMap.length, 'no map for animals at ' + offMap.join(', '));

/* ---------- the pit, by its own bells ---------- */

// What would fight in the wild fights when it is called, and stays where it was called to.
const fighters = new Set(['snips', 'shuttlejaw', 'beadle']),
  blow = (who, kind = 'strike') => {
    const hit = { kind, damage: kind === 'strike' ? 5 : 4, from: g.player, at: who.pos.clone(), dir: V(Math.sin(who.yaw), 0.2, Math.cos(who.yaw)).normalize(), knock: 7 };
    const result = who.hit(hit, g);
    g.bus.emit('hit', { target: who, hit, result });
    return result;
  };
const pit = {};
for (const kind of kinds) {
  const before = new Set(society.creatures),
    bell = g.things.all.find((e) => e.name === 'pit-' + kind);
  blow(bell);
  let c = null;
  for (let t = 0; t < 40 && !c; t++) {
    g.run(0.05);
    await new Promise((r) => setTimeout(r, 20));
    c = society.creatures.find((o) => !before.has(o) && o.species === kind && o.caged);
  }
  if (!c) {
    failed.push('nothing came to the bell for ' + kind);
    continue;
  }
  const floor = c.pos.y,
    here = V(0, floor, 6.5);
  let began = null,
    strayed = 0;
  for (let t = 0; t < 30 && !c.dead; t += 0.05) {
    if (Math.abs(t - 6) < 0.02) blow(c);
    if (kind === 'beadle' && Math.abs((t % 1.5) - 0.7) < 0.02) g.bus.emit('noise', { at: here, radius: 14, source: g.player, kind: 'strike' });
    g.run(0.05, () => g.player.pos.distanceTo(here) > 1.5 && g.player.place(here, Math.PI));
    if (c.target === g.player && /windup|dive/.test(c.act)) began ??= +t.toFixed(1);
    if (Math.hypot(c.pos.x, c.pos.z - 3) > 12 || c.pos.y > floor + 5) strayed += 0.05;
  }
  pit[kind] = { began, strayed: +strayed.toFixed(1) };
  expect((began !== null) === fighters.has(kind), `called by its bell, the ${kind} ${began === null ? 'never fights' : 'picks a fight'}`);
  expect(!strayed, `the ${kind} gets out of the pit`);
  for (const o of society.creatures) if (o.caged) o.gone = true;
  g.run(0.1);
}
g.player.place(away, 0);

/* ---------- ten minutes ---------- */

const MINUTES = 10;
const heads = { low: {}, high: {}, sum: {} },
  doing = {};
let samples = 0,
  worst = 0,
  last = performance.now();
const began = last;
// The Heddle's round: which stops it has stood at, and how long the first full turn took.
const giant = society.creatures.find((c) => c.species === 'heddle'),
  stops = new Set();
let round = null;
await run(MINUTES * 60, (t) => {
  for (const p of giant.haunts) if (Math.hypot(p.x - giant.pos.x, p.z - giant.pos.z) < 1.8) stops.add(p);
  if (round === null && stops.size === giant.haunts.length) round = +(t / 60).toFixed(1);
  const now = performance.now();
  worst = Math.max(worst, (now - last) / 60);
  last = now;
  samples++;
  for (const k of kinds) {
    const n = society.alive(k);
    heads.low[k] = Math.min(heads.low[k] ?? n, n);
    heads.high[k] = Math.max(heads.high[k] ?? n, n);
    heads.sum[k] = (heads.sum[k] ?? 0) + n;
  }
  for (const c of society.creatures) if (!c.dead) (doing[c.species] ??= {})[c.doing] = (doing[c.species][c.doing] ?? 0) + 1;
});
const { tally } = society,
  steps = MINUTES * 3600,
  lives = Object.values(heads.sum).reduce((a, b) => a + b, 0);
const terrarium = {
  heads: Object.fromEntries(kinds.map((k) => [k, `${heads.low[k]}-${heads.high[k]}, mean ${(heads.sum[k] / samples).toFixed(1)}`])),
  kills: tally.kills,
  drags: tally.drags,
  meals: tally.meals,
  births: tally.births,
  sleeps: tally.sleeps,
  fellOut: tally.falls,
  round: { stops: `${stops.size} of ${giant.haunts.length}`, minutes: round },
  stuck: `${tally.stuck.toFixed(0)} s of ${lives} lived, helped ${tally.nudges} times`,
  ms: { step: +((performance.now() - began) / steps).toFixed(3), animals: +(tally.ms / steps).toFixed(3), worstSecond: +worst.toFixed(2) },
  doing: Object.fromEntries(
    Object.entries(doing).map(([k, d]) => {
      const all = Object.values(d).reduce((a, b) => a + b, 0);
      return [k, Object.entries(d).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([w, n]) => `${w} ${((100 * n) / all).toFixed(0)}%`).join(', ')];
    }),
  ),
};
expect(round !== null, `the Heddle never reaches ${giant.haunts.length - stops.size} of its stops`);
const eaten = tally.kills['nib by shuttlejaw'] ?? 0;
expect(heads.low.nib >= 3, 'the Nibs nearly died out');
expect(heads.high.nib <= 14, 'too many Nibs');
expect(heads.high.shuttlejaw <= 2 && heads.high.snips <= 5 && heads.high.beadle <= 2 && heads.high.heddle <= 1, 'too many of the others');
expect(kinds.every((k) => society.alive(k) || heads.sum[k] > samples * 0.5), 'something died out for good');
expect(eaten >= 2, 'the Shuttlejaw is not hunting');
expect(tally.drags >= 2, 'nothing was dragged home');
expect(tally.births >= 2 && tally.sleeps >= 5, 'no births, or nobody sleeps');
expect(tally.falls === 0, 'something fell out of the world');
expect(tally.stuck < lives * 0.02, 'too much time spent stuck');
expect(tally.ms / steps < 1.5, 'animals cost too much');
const diary = society.diary.map((d) => `${(d.t / 60).toFixed(2)} ${d.text}`);

/* ---------- questions ---------- */

/** A bare floor, 40 by 40, with one roof to be under. Everything else is thrown away. */
async function pen() {
  g.things.clear(g.player);
  g.mason.dispose();
  g.solids.clear();
  g.light.lamps = [];
  const m = (g.mason = new Mason(g.solids, g.light));
  g.scene.add(m.group);
  const coat = { tex: 'sm-wall', uv: 8, cell: 9 };
  m.box(0, -1, 0, 40, 1, 40, coat);
  for (const [x, z, w, d] of [[-20, 0, 1, 40], [20, 0, 1, 40], [0, -20, 40, 1], [0, 20, 40, 1]]) m.box(x, 0, z, w, 6, d, coat);
  for (const [x, z] of [[-4, 6], [5, -3], [-8, -8]]) m.box(x, 0, z, 2.4, 2.6, 2.4, coat);
  for (const x of [12, 18]) m.box(x, 0, 15, 0.5, 2.6, 5, coat);
  m.box(15, 2.6, 15, 6.5, 0.4, 5, coat);
  await m.finish();
  g.area = { ...g.area, sheltered: false, calm: 0, floor: -14, update: undefined, dispose: undefined, bounds: new T.Box3(V(-20, -2, -20), V(20, 12, 20)) };
  g.solids.tick(1 / 60);
  g.bus.emit('area', { id: 'sampler' }); // fires out, bells quiet
}
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// A racket where nobody is brings the Beadle to look, wherever it is.
const visits = [];
for (const [x, z] of [[11, 4], [-12, 12], [14, -12], [0, 14]]) {
  await pen();
  const beadle = await spawn(g, 'beadle', V(-x * 0.9, 0, -z), { name: 'Mr Test' });
  await run(3);
  const racket = V(x, 0, z);
  let nearest = Infinity;
  g.bus.emit('noise', { at: racket.clone(), radius: 60, source: null, kind: 'smash' });
  await run(25, () => (nearest = Math.min(nearest, flat(beadle.pos, racket))));
  visits.push(+nearest.toFixed(1));
}
expect(visits.every((d) => d < 4), 'a Beadle did not come to a noise');

// Dinner by a lit brazier is safer than dinner in the dark. Four evenings of a minute each way.
const vigil = async (lit) => {
  let taken = 0,
    near = 0;
  for (let k = 0; k < 4; k++) {
    await pen();
    const spot = V(k - 1.5, 0, 0);
    if (lit) prop(g, 'brazier', V(spot.x + 1.2, 0, 0));
    const nib = await spawn(g, 'nib', spot, { mood: 'caged' });
    // Out cold, so that it can't run out of the light and spoil the question.
    nib.stun(999);
    const jaw = await spawn(g, 'shuttlejaw', V(14, 0, -14), { den: V(15, 0, -15) });
    jaw.needs.hunger = 0.9;
    let got = false;
    await run(60, () => {
      got ||= nib.dead || nib.gone || nib.carriedBy === jaw;
      if (!got && flat(jaw.pos, spot) < 5) near++;
    });
    taken += +got;
  }
  return { taken, secondsWithin5m: near };
};
const dark = await vigil(false),
  fire = await vigil(true);
expect(dark.taken >= 3, 'Shuttlejaws in the dark leave their dinner');
expect(fire.taken <= 1, 'a lit brazier does not keep Shuttlejaws off');

// A blow from the hero does a neighbour no harm, and is remembered. Wild ones are not so lucky.
const struck = {};
for (const resident of [true, false]) {
  await pen();
  const c = await spawn(g, 'nib', V(0, 0, 0), { mood: 'tame' });
  c.resident = resident;
  g.player.place(V(0, 0.1, -1), 0);
  g.run(0.5);
  blow(c);
  blow(c, 'pin');
  g.run(2);
  struck[resident ? 'resident' : 'wild'] = { dead: c.dead, hp: +c.hp.toFixed(1), away: +flat(c.pos, g.player.pos).toFixed(1), opinion: +(c.opinions.get(g.player.id) ?? 0).toFixed(2) };
}
expect(!struck.resident.dead && struck.resident.hp >= 4 && struck.resident.away > 4 && struck.resident.opinion < 0, 'a neighbour is hurt by a strike, or does not mind one');
expect(struck.wild.dead, 'wild Nibs have become indestructible');

// Everything that can get under cover does, before the reed lands.
await pen();
await ecosystem(g, { counts: { nib: 6, shuttlejaw: 1, beadle: 1 }, dens: { nib: [V(14, 0, 15), V(16, 0, 14)], shuttlejaw: [V(15, 0, 16)], beadle: [V(13.5, 0, 16)] }, bounds: g.area.bounds.clone() });
await run(8);
g.cycle.call();
let were = 0,
  under = 0;
await run(150, () => {
  if (g.cycle.phase !== 'beat' || were) return;
  const alive = society.creatures.filter((c) => !c.dead);
  were = alive.length;
  under = alive.filter((c) => g.cycle.covered(c.pos)).length;
});
const beaten = Object.entries(society.tally.kills).filter(([k]) => /beat/.test(k)).reduce((n, [, v]) => n + v, 0);
expect(were > 0 && under >= were - 2, 'too many were caught in the open by the Beat');

return JSON.stringify(
  { terrarium, beadleCameWithin: visits, brazier: { dark, fire }, pit, struck, toll: { were, under, beaten }, failed: failed.length ? failed : 'nothing' },
  null,
  1,
) + '\n' + diary.join('\n');
