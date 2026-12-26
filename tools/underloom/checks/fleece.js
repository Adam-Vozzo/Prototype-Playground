/**
 * Fleeces: they graze and shed, walk together with their calves, stand in a ring that keeps the Beat off whoever is inside,
 * can be combed, stood on and slept against, see off what comes for a calf, run from fire, and leave nothing behind.
 *
 *   node tools/underloom/shot.mjs --area sampler --script tools/underloom/checks/fleece.js
 */
const { pen, run, cost, V } = await import('/tools/underloom/pen.ts');
const at = (p) => import('/src/prototypes/underloom/' + p + '.ts');
const [{ spawn }, { prop }, { ignite }] = await Promise.all(['fauna/fauna', 'sim/props', 'sim/elements'].map(at));
const failed = [],
  out = {},
  hero = g.player,
  flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z),
  round = (n) => +n.toFixed(2);
const expect = (ok, what) => void (ok || failed.push(what));
const flock = async (n, x = -5) => {
  const all = [];
  for (let i = 0; i < n; i++) all.push(await spawn(g, 'fleece', V(x + i * 3.6, 0.05, (i % 2) * 5 - 2), {}));
  return all;
};
const cows = (all) => all.filter((c) => c.height > 2.2),
  calves = (all) => all.filter((c) => c.height <= 2.2);
g.cheats.god = true;

/* ---------- a day ---------- */
let s = await pen(g, { half: 24 });
for (const [x, z] of [[4, 5], [-6, 8], [9, -7], [-9, -4], [0, 11]]) prop(g, 'lint', V(x, 0.1, z));
let herd = await flock(5);
for (const c of herd) c.needs.hunger = 0.7;
const did = new Set(),
  went = herd.map((c) => c.pos.clone());
let far = 0,
  apart = 0,
  looks = 0;
await run(g, 80, () => {
  herd.forEach((c, i) => {
    did.add(c.doing);
    far = Math.max(far, flat(c.pos, went[i]));
  });
  apart += Math.max(...calves(herd).map((c) => Math.min(...cows(herd).map((m) => flat(m.pos, c.pos)))));
  looks++;
});
out.day = { calves: calves(herd).length, meals: s.tally.meals, far: round(far), calfToCow: round(apart / looks), stuck: round(s.tally.stuck), ms: cost(g) };
expect(out.day.calves === 2, 'a herd of five has two calves');
expect(out.day.meals >= 3, 'they do not eat');
expect(far > 5, 'they never go anywhere');
expect(out.day.calfToCow < 7, 'the calves are left behind');
expect(s.tally.falls === 0 && s.tally.stuck < 14, 'they get stuck');
expect(out.day.ms < 0.35, 'they cost too much');

/* ---------- a back to stand on, wool to comb ---------- */
const cow = cows(herd)[0];
expect(g.solids.movers.filter((m) => m.owner && herd.includes(m.owner)).length === cows(herd).length, 'a grown one is something to stand on');
const top = g.solids.ray(cow.pos.clone().setY(8), V(0, -1, 0), 8);
out.back = top && round(top.point.y);
expect(top?.mover?.owner === cow && top.point.y > 2 && top.surface === 'cloth', 'its back is not there');
await run(g, 30, () => cow.interact.ready(g) && /^Comb/.test(cow.interact.label), V(0, 0.1, 18));
const before = hero.lint,
  beside = cow.pos.clone().add(V(2.4, 0, 0));
hero.place(beside, 0);
expect(cow.interact.ready(g), 'it will not be combed');
cow.interact.use(g);
await run(g, 4, null, beside);
out.comb = hero.lint - before;
expect(out.comb >= 1, 'combing gives no lint');
expect(!cow.interact.ready(g), 'it can be combed for ever');

/* ---------- sleep, and somebody against it ---------- */
await run(g, 6);
for (const c of herd) Object.assign(c.needs, { tired: 1, hunger: 0, fear: 0 });
await run(g, 25, () => herd.filter((c) => c.asleep).length >= 4);
out.asleep = herd.filter((c) => c.asleep).length;
expect(out.asleep >= 4, 'they do not sleep');
const bed = cows(herd).find((c) => c.asleep);
await run(g, 1);
expect(bed && /^Sleep/.test(bed.interact.label) && bed.interact.ready(g), 'nobody can sleep against it');

/* ---------- the ring ---------- */
s = await pen(g, { half: 24 });
herd = await flock(6, -8);
g.cheats.god = false;
g.area = { ...g.area, sheltered: false };
hero.hp = hero.hpMax;
g.cycle.call();
await run(g, 34);
const mid = calves(herd)[0].pos.clone(),
  hp = herd.map((c) => c.hp);
out.ring = { placed: cows(herd).filter((c) => c.act === 'brace').length, inside: calves(herd).map((c) => g.cycle.covered(c.pos)), you: g.cycle.covered(mid) };
expect(out.ring.placed === cows(herd).length, 'they do not make the ring in time');
expect(out.ring.inside.every(Boolean) && out.ring.you, 'the ring is not shelter');
await run(g, 28, () => g.cycle.phase === 'hush', mid);
out.beat = { you: hero.hp, herd: herd.map((c, i) => round(c.hp - hp[i])), phase: g.cycle.phase };
expect(hero.hp === hero.hpMax, 'you are hurt inside the ring');
expect(herd.every((c, i) => !c.dead && c.hp >= hp[i] - 1), 'the Beat hurts them');
g.cheats.god = true;
await run(g, 12);
expect(cows(herd).every((c) => c.act !== 'brace'), 'they never get up again');
expect(!g.solids.zones.some((z) => z.id === 'fleece' && z.on), 'the shelter is still there when they have gone');

/* ---------- something after a calf ---------- */
s = await pen(g, { half: 24 });
herd = await flock(3, -4);
const calf = calves(herd)[0],
  foe = await spawn(g, 'shuttlejaw', V(calf.pos.x + 7, 0.05, calf.pos.z + 3), {}),
  acts = new Set();
let tell = 0;
await run(g, 40, () => {
  for (const c of herd) {
    acts.add(c.current?.name);
    if (c.act === 'windup') tell = Math.max(tell, c.actTime);
  }
  return acts.has('running to its mother') && foe.hp < foe.hpMax;
});
out.guard = { tell: round(tell), foe: round(foe.hp / foe.hpMax), calf: calf.hp };
expect(acts.has('running to its mother'), 'a calf in trouble does not run to its mother');
expect(acts.has('seeing something off') && foe.hp < foe.hpMax, 'nobody sees it off');
expect(tell > 0.45, 'its shove comes without a warning');
foe.gone = true;

/* ---------- fire ---------- */
await run(g, 6);
const from = herd[0].pos.clone().add(V(3.4, 0, 0)),
  tuft = prop(g, 'lint', from);
ignite(g, tuft);
const start = flat(herd[0].pos, from);
let ran = false;
await run(g, 8, () => void (ran ||= herd.some((c) => c.current?.name === 'stampeding')));
out.fire = { ran, off: round(flat(herd[0].pos, from) - start) };
expect(ran, 'fire does not frighten them');

/* ---------- what is left ---------- */
const [one] = cows(herd);
one.hit({ kind: 'strike', damage: 999, from: hero, at: one.pos.clone(), dir: V(1, 0, 0), knock: 0 }, g);
await run(g, 1);
expect(one.dead, 'it cannot be killed');
expect(!cows(herd).some((c) => c !== one && c.dead), 'one dies and so do the rest');
const kept = { movers: g.solids.movers.length, zones: g.solids.zones.length };
for (const c of herd) c.gone = true;
await run(g, 0.5);
out.left = { before: kept, movers: g.solids.movers.length, zones: g.solids.zones.length, creatures: s.creatures.filter((c) => c.species === 'fleece').length };
expect(out.left.movers === 0 && out.left.zones === 0 && out.left.creatures === 0, 'something is left behind');
return { failed, ...out };
