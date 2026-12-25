/**
 * Tatters: they work and sleep, swap what is on the mat, keep a witness's news to themselves until it is told, guard a place, can be hired,
 * run from what eats them, and leave nothing behind.
 *
 *   node tools/underloom/shot.mjs --area sampler --script tools/underloom/checks/tatter.js
 */
const { pen, run, cost, V } = await import('/tools/underloom/pen.ts');
const at = (p) => import('/src/prototypes/underloom/' + p + '.ts');
const [{ spawn }, { stall, ware, standing, noticed, post, hire, hiredBy, bandOf, dealOf }, { bed }, { invent }] = await Promise.all(['fauna/fauna', 'fauna/trade', 'fauna/crop', 'fauna/names'].map(at));
const failed = [],
  out = {},
  hero = g.player,
  flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const expect = (ok, what) => void (ok || failed.push(what));
const make = (p, more = {}) => spawn(g, 'tatter', p, { name: 'T' + Math.random().toFixed(3), ...more });
const calm = { bold: 0.5, nervous: 0.5, greedy: 0.5, sociable: 0.5 };
g.cheats.god = true;

/* ---------- a day's work ---------- */
let s = await pen(g);
const crop = bed(g, [-3, -1, 1, 3].flatMap((x) => [6, 8].map((z) => V(x, 0, z))), () => 0.9);
const hands = [await make(V(-4, 0, 3), { den: V(-8, 0, -8), haunts: [V(0, 0, 7)] }), await make(V(4, 0, 3), { den: V(8, 0, -8), haunts: [V(0, 0, 7)] })];
const did = new Set();
s.tally.ms = s.tally.steps = 0;
await run(g, 90, () => void hands.forEach((c) => did.add(c.act)));
out.day = { acts: [...did].join(' '), picked: crop.filter((e) => e.gone).length, stuck: +s.tally.stuck.toFixed(1), ms: cost(g) };
expect(['walk', 'work', 'pick', 'lay'].every((a) => did.has(a)), 'they do not work');
expect(out.day.picked >= 2, 'nothing is picked and carried home');
expect(s.tally.falls === 0 && s.tally.stuck < 8, 'they get stuck');
expect(out.day.ms < 0.35, 'they cost too much');

/* ---------- a swap ---------- */
s = await pen(g);
const shop = await make(V(0, 0, 0));
let done = 0;
stall(shop, V(0, 0, 0), 0, [
  { gives: ware('oil', 'a jar of oil'), wants: ware('mushroom', 'a mushroom'), done: () => done++ },
  { gives: ware('stitch', 'a bandage'), wants: ware('lint', '4 lint', 4), done: () => done++ },
]);
const you = V(0, 0.1, 2.4),
  near = (t) => run(g, t, null, you);
await near(5);
const first = dealOf(shop, g);
expect(first && !first.have && shop.interact.ready(), 'nothing is laid out for a customer');
shop.interact.use(g);
await near(2);
expect(!done, 'it gives things away');
bed(g, [V(0.6, 0, 1.6)], () => 0.9)[0].rooted = false;
await near(0.5);
expect(dealOf(shop, g).have, 'it does not see the mushroom it asked for');
shop.interact.use(g);
await near(4);
const jar = g.things.all.find((e) => e.kind === 'oil' && !e.gone);
expect(done === 1 && jar && !jar.carriedBy, 'the first swap did not happen');
expect(!g.things.all.some((e) => e.kind === 'mushroom' && !e.gone), 'it did not take the mushroom');
hero.lint = 5;
hero.hp = hero.hpMax - 1;
shop.interact.use(g);
await near(4);
out.shop = { done, lint: hero.lint, mended: hero.hp === hero.hpMax, likes: +standing(shop, hero).toFixed(2) };
expect(done === 2 && hero.lint === 1 && out.shop.mended && out.shop.likes > 0.2, 'the second swap did not happen, or it is not grateful');

/* ---------- only a witness knows, until it has told somebody ---------- */
s = await pen(g, { build: (m) => m.box(4, 0, 0, 0.6, 5, 24, { tex: 'sm-wall', uv: 8, cell: 9 }) });
const saw = await make(V(-3, 0, 0), { self: { ...invent('tatter', Math.random, []), temper: { ...calm, bold: 0.3 } } }),
  far = await make(V(12, 0, 6));
const sees = (c) => c.senses.ghosts.get(hero.id)?.visible;
await run(g, 30, () => (saw.pos.x > 3 && saw.pos.set(-3, 0, 0), sees(saw)), V(-3, 0.1, 5));
const seen = noticed(g, hero, V(-3, 0, 4), -0.5);
await run(g, 0.5, null, V(-3, 0.1, 5));
out.news = { seen, witness: +standing(saw, hero).toFixed(2), other: +standing(far, hero).toFixed(2) };
expect(seen === 1 && standing(saw, hero) < -0.4 && standing(far, hero) > -0.05, 'the wrong ones know about it');
const posture = new Set();
let when = 0;
await run(g, 60, (t) => {
  posture.add(saw.act);
  if (standing(far, hero) > -0.2) return false;
  when = t;
  return true;
}, V(-3, 0.1, 5));
out.news.toldAfter = when;
out.news.postures = [...posture].join(' ');
expect(when > 1 && bandOf(far).told.get(hero.id) < -0.2, 'the news never got round');
// One born after that knows already; and there is a limit to how fast a name can be lost.
for (let k = 0; k < 4; k++) (noticed(g, hero, V(0, 0, 0), -0.6, 60), await run(g, 14, null, V(-3, 0.1, 5)));
out.news.band = +(bandOf(far).told.get(hero.id) ?? 0).toFixed(2);
expect(out.news.band >= -0.501, 'a name can be lost altogether in a day');
expect(standing(await make(V(0, 0, 8)), hero) < -0.2, 'a newcomer has not been told');

/* ---------- needles, in order ---------- */
s = await pen(g);
g.cheats.god = false;
hero.hp = hero.hpMax;
const sentry = await make(V(0, 0, 0), { self: { ...invent('tatter', Math.random, []), temper: calm } });
post(sentry, { at: V(0, 0, 0), radius: 3 });
const seq = [];
let struck = 0,
  tell = 0;
const off = g.bus.on('hit', ({ target, hit }) => target === hero && hit.from === sentry && struck++);
const mark = () => {
  if (seq.at(-1) !== sentry.act) seq.push(sentry.act);
  if (sentry.act === 'windup') tell = Math.max(tell, sentry.actTime);
};
for (let t = 0; t < 14 && !struck; t += 0.05) (g.run(0.05, () => flat(hero.pos, V(0, 0, 2.4)) > 0.6 && hero.place(V(0, 0.1, 2.4), 0)), mark());
out.guard = { seq: seq.join(' '), tell: +tell.toFixed(2), struck, hp: hero.hp - hero.hpMax };
expect(seq.includes('warn') && seq.indexOf('warn') < seq.indexOf('windup'), 'it does not warn first');
expect(tell >= 0.45, 'too little warning');
expect(struck === 1 && hero.hp === hero.hpMax - 1, 'its needle does not cost one stitch');
if (typeof off === 'function') off();
g.cheats.god = true;

/* ---------- hired ---------- */
s = await pen(g);
hero.lint = 20;
const pal = await make(V(2, 0, 2));
await run(g, 2, null, V(0, 0.1, 0));
expect(pal.interact.ready(), 'it cannot be hired');
pal.interact.use(g);
const walk = V(0, 0.1, 0);
let worst = 0;
for (let t = 0; t < 12; t += 0.1) {
  walk.set(Math.sin(t * 0.35) * 9, 0.1, Math.cos(t * 0.35) * 9 - 9);
  g.run(0.1, () => hero.place(walk, t));
  if (t > 4) worst = Math.max(worst, flat(pal.pos, hero.pos));
}
out.hired = { paid: 20 - hero.lint, farthest: +worst.toFixed(1) };
expect(hiredBy(pal, g.time) && worst < 6, 'it does not keep up');
hire(pal, hero, 0, g.time);

/* ---------- what eats it ---------- */
s = await pen(g);
const prey = await make(V(0, 0, 0), { den: V(-14, 0, -14) }),
  jaw = await spawn(g, 'shuttlejaw', V(7, 0, 0));
jaw.needs.hunger = 0.9;
await run(g, 6);
out.fled = +flat(prey.pos, V(0, 0, 0)).toFixed(1);
expect(prey.dead || out.fled > 5, 'it does not run from a Shuttlejaw');

/* ---------- gone ---------- */
s = await pen(g);
const lamps = g.light.lamps.length,
  nodes = g.scene.children.length;
const lone = await make(V(0, 0, 0));
stall(lone, V(0, 0, 0), 0, [{ gives: ware('stitch', 'a bandage'), wants: ware('lint', '9 lint', 9) }]);
await run(g, 5, null, V(0, 0.1, 3));
lone.hit({ kind: 'strike', damage: 99, from: hero, at: lone.pos.clone(), dir: V(0, 0, 1), knock: 3 }, g);
await run(g, 2, null, V(0, 0.1, 9));
expect(lone.dead && lone.act === 'dead', 'it does not die');
lone.gone = true;
await run(g, 1);
out.left = { creatures: s.creatures.length, things: g.things.all.filter((e) => e !== hero).length, lamps: g.light.lamps.length - lamps, nodes: g.scene.children.length - nodes };
expect(!out.left.creatures && !out.left.things && !out.left.lamps, 'something is left behind');
out.failed = failed.length ? failed : 'nothing';
return out;
