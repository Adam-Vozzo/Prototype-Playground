// Rules of matter, the Beat, sleep, death and jobs, measured on a bare stage.
//   node tools/underloom/shot.mjs --area sampler --script tools/underloom/checks/systems.js
const at = '/src/prototypes/underloom/';
const { prop, pickup, shelter } = await import(at + 'sim/props.ts');
const sim = await import(at + 'sim/elements.ts');
const jobs = await import(at + 'sim/commissions.ts');
const { rest } = await import(at + 'sim/rest.ts');
const { giveNotion } = await import(at + 'sim/notions.ts');
const { openShop } = await import(at + 'sim/shop.ts');
const { spawn } = await import(at + 'fauna/fauna.ts');
const V = (x, y, z) => new T.Vector3(x, y, z);
const p = g.player;
const out = [];
const check = (name, ok, facts = '') => out.push(`${ok ? 'ok  ' : 'FAIL'} ${name}${facts === '' ? '' : ': ' + (typeof facts === 'string' ? facts : JSON.stringify(facts))}`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/** Run the game and the page's own timers together until something is true. */
async function until(f, seconds = 12) {
  for (let t = 0; t < seconds; t += 0.1) {
    g.run(0.1);
    if (f()) return true;
    await sleep(8);
  }
  return false;
}
async function stage(build) {
  g.things.clear(p);
  g.mason.dispose();
  g.solids.clear();
  g.light.lamps = [];
  g.area = { ...g.area, id: 'sampler', stations: undefined, sheltered: false, calm: 0, floor: -14, update: undefined, dispose: undefined, bounds: new T.Box3(V(-20, -1, -20), V(20, 10, 20)) };
  const m = (g.mason = new g.mason.constructor(g.solids, g.light));
  g.scene.add(m.group);
  m.box(0, -1, 0, 40, 1, 40, { tex: 'plank' });
  build?.(m);
  await m.finish();
  g.solids.tick(1 / 60);
  p.place(V(0, 0.1, 15), Math.PI);
  p.heal(9);
  g.run(0.2);
}
const things = (kind) => g.things.all.filter((e) => e.kind === kind && !e.gone);
const hit = (kind, dir, damage = 5) => ({ kind, damage, from: p, at: V(0, 0, 0), dir, knock: 6 });
g.save.flags = {};
g.save.commissions = {};
g.cheats.god = false;
// Fades run on the page's clock. Here only what happens behind them matters.
g.ui.fade = async (mid) => void (await mid());

/* fire and water */
await stage(() => {
  for (let i = 0; i < 6; i++) prop(g, 'gauze', V(-6 + i * 1.45, 2.6, 0));
});
{
  const row = things('gauze'),
    caught = [],
    t0 = g.time,
    off = g.bus.on('ignite', ({ what }) => caught.push([row.indexOf(what), +(g.time - t0).toFixed(1)]));
  sim.applyElement(row[3], 'wet', 1, g);
  sim.applyElement(row[0], 'heat', 1, g);
  g.run(16);
  off();
  check('fire goes along the gauze and stops at the wet one', caught.map((c) => c[0]).join() === '0,1,2' && things('gauze').length === 3, caught);
}

/* water and charge */
await stage(() => {
  sim.puddle(g, V(0, 0, 0), 1.6, 'water', { lasting: true });
});
{
  const nibs = [await spawn(g, 'nib', V(0.5, 0.1, 0.2)), await spawn(g, 'nib', V(-0.6, 0.1, -0.3)), await spawn(g, 'nib', V(6, 0.1, 0))];
  const hurt = new Map(),
    off = g.bus.on('hit', ({ target, hit }) => hit.kind === 'shock' && hurt.set(target, (hurt.get(target) ?? 0) + hit.damage));
  const bulb = prop(g, 'spark', V(1.2, 3, 0));
  g.run(0.05);
  const spots = [V(0.5, 0, 0.2), V(-0.6, 0, -0.3), V(6, 0, 0)];
  p.place(V(-1, 0.02, 0.6), 0);
  const hp = p.hp;
  for (let i = 0; i < 90 && !bulb.gone; i++) (nibs.forEach((n, k) => (n.pos.copy(spots[k]), n.vel.set(0, 0, 0))), g.run(1 / 60));
  g.run(0.3);
  off();
  check('a spark in a puddle shocks all who stand in it', hurt.has(nibs[0]) && hurt.has(nibs[1]) && p.hp === hp - 1, { nibs: nibs.map((n) => hurt.get(n) ?? 0), hero: hp - p.hp });
  check('and nobody who stands outside', !hurt.has(nibs[2]));
}

/* a thrown jar */
await stage(() => {
  prop(g, 'brazier', V(3, 0, 0));
  prop(g, 'oil', V(0, 0, 0));
});
{
  const jar = things('oil')[0];
  jar.carriedBy = p;
  g.run(0.1);
  jar.pos.set(-1, 1.2, 0);
  jar.carriedBy = null;
  jar.vel.set(9, 3, 0);
  const t0 = g.time;
  let broke = 0,
    lit = 0;
  for (let i = 0; i < 400 && !lit; i++) {
    g.run(1 / 60);
    if (!broke && jar.gone) broke = g.time - t0;
    const s = things('slick')[0];
    if (s && sim.burning(s)) lit = g.time - t0;
  }
  check('a thrown jar breaks', broke > 0 && things('slick').length === 1, broke.toFixed(2) + ' s');
  check('its oil lights from a brazier', lit > 0, lit.toFixed(2) + ' s');
  const w = prop(g, 'water', V(things('slick')[0].pos.x, 2.5, 0.3));
  g.run(1.2);
  check('water puts it out and makes steam', w.gone && !things('slick').some(sim.burning) && things('steam').length > 0, things('steam').length + ' cloud');
  const c = things('steam')[0]?.pos;
  check('steam blocks sight', !!c && sim.veiled(g, V(c.x - 5, 0.8, c.z), V(c.x + 5, 0.8, c.z)) && !sim.veiled(g, V(c.x - 5, 0.8, c.z + 6), V(c.x + 5, 0.8, c.z + 6)));
}

/* a jar over a fire, a pool by a kerb */
await stage((m) => {
  prop(g, 'brazier', V(0, 0, 0));
  prop(g, 'water', V(-6, 0, 0));
  m.box(6.7, 0, 0, 1, 0.4, 4, { tex: 'plank' });
  sim.puddle(g, V(6, 0, 0), 1.6, 'oil', { lasting: true });
  prop(g, 'brazier', V(0, 0, 8));
});
{
  const jar = things('water')[0],
    [near, far] = things('brazier');
  jar.carriedBy = p;
  g.run(0.1);
  // Level with the flames, clear of the bowl.
  jar.pos.set(-1.2, 1.25, 0);
  jar.carriedBy = null;
  jar.vel.set(8, 1, 0);
  g.run(0.4);
  check('a water jar through the flames breaks and puts the brazier out', jar.gone && !sim.burning(near) && sim.burning(far));
  const y = things('slick')[0].node.geometry.attributes.position,
    tops = Array.from({ length: y.count }, (_, i) => y.getY(i));
  check('a pool stays off a 0.4 m kerb', Math.max(...tops) < 0.13, Math.max(...tops).toFixed(3) + ' m');
}

/* the dummy tells the truth */
await stage(() => {
  sim.puddle(g, V(0, 0, 0), 1.6, 'water', { lasting: true });
  prop(g, 'target', V(0.6, 0, 0));
});
{
  const nib = await spawn(g, 'nib', V(-0.6, 0.1, 0)),
    read = [],
    word = g.fx.word;
  let took = 0;
  const off = g.bus.on('hit', ({ target, hit }) => target === nib && hit.kind === 'shock' && (took = hit.damage));
  g.fx.word = (text, ...rest) => (read.push(text), word.call(g.fx, text, ...rest));
  g.run(0.1);
  nib.pos.set(-0.6, 0, 0);
  sim.applyElement(things('puddle')[0], 'charge', 1, g);
  g.run(0.3);
  off();
  g.fx.word = word;
  check('a practice dummy shows the shock an animal gets', took > 1 && read.includes(String(took)), { nib: took, dummy: read });
}

/* a cut lamp */
await stage(() => {
  prop(g, 'lamp', V(0, 4.5, 0), { drop: 1.5 });
});
{
  const l = things('lamp')[0],
    y = l.pos.y;
  g.run(1);
  const hung = Math.abs(l.pos.y - y) < 0.1;
  l.hit(hit('strike', V(1, 0, 0)), g);
  g.run(1.4);
  check('a cut lamp falls and spills fire', hung && l.gone && things('slick').some(sim.burning));
}

/* solid things */
await stage(() => {
  prop(g, 'crate', V(0, 0, 0));
  prop(g, 'crate', V(0.1, 1.2, 0));
  prop(g, 'drum', V(4, 0, 0));
});
{
  g.run(1.5);
  const [a, b] = things('crate');
  check('crates stack', Math.abs(Math.max(a.pos.y, b.pos.y) - a.height) < 0.08, [a.pos.y, b.pos.y].map((v) => v.toFixed(2)));
  const g1 = g.solids.ground(V(0, 1.6, 0), 0.25, 0.1, 0.4);
  check('a crate can be stood on', !!g1 && Math.abs(g1.y - a.height * 2) < 0.1);
  check('a drum is a drum on top', g.solids.ray(V(4, 3, 0), V(0, -1, 0), 5)?.surface === 'drum');
}

/* the Beat */
await stage((m) => {
  m.box(6, 3, 0, 5, 0.5, 5, { tex: 'concrete' });
  shelter(g, V(-7, 0, 0), 0);
});
{
  const open = await spawn(g, 'nib', V(0, 0.1, 0)),
    roofed = await spawn(g, 'nib', V(6, 0.1, 0));
  g.run(0.1);
  check('cover is a roof or a bell', !g.cycle.covered(V(0, 0, 0)) && g.cycle.covered(V(6, 0, 0)) && g.cycle.covered(V(-7, 0.1, 0)));
  p.place(V(-7, 0.1, 0), 0);
  const phases = [],
    off = g.bus.on('cycle', ({ phase }) => phases.push([phase, +g.time.toFixed(0)]));
  Object.assign(g.tuning.toll, { warn: 6, beat: 11, hush: 4 });
  g.cycle.call();
  let top = 0,
    died = 0;
  const t0 = g.time,
    hp = p.hp;
  for (let i = 0; i < 60 * 22; i++) {
    if (!open.gone && (open.hp ?? 1) > 0) (open.pos.set(0, 0, 0), open.vel.set(0, 0, 0));
    else died ||= g.time - t0;
    roofed.pos.set(6, 0, 0);
    p.pos.set(-7, 0.1, 0);
    g.run(1 / 60);
    top = Math.max(top, g.cycle.force);
  }
  off();
  check('the Beat kills a Nib in the open', died > 6 && died < 14, died.toFixed(1) + ' s after the first bell');
  check('and spares one under a slab, and the hero in the bell', !roofed.gone && (roofed.hp ?? 1) > 0 && p.hp === hp);
  check('toll, beat, hush, calm', phases.map((f) => f[0]).join() === 'toll,beat,hush,calm', { phases, force: +top.toFixed(2) });
  check('new lint lies about afterwards', things('lint').length > 6, things('lint').length);
  Object.assign(g.tuning.toll, { warn: 40, beat: 22, hush: 12 });
}

/* sleep */
await stage(() => {
  shelter(g, V(0, 0, 0), 0, 'den');
});
{
  const choose = g.ui.choose;
  let asked = 0;
  g.ui.choose = async () => (asked++, 'sleep');
  jobs.takeCommission(g, 'sleep-beat');
  p.food = 6;
  p.hurt(hit('strike', V(0, 0, 1), 2), g);
  p.pins = 1;
  const hp = p.hp;
  let done = null;
  void rest(g, V(0, 0.1, 0), { id: 'den', out: V(0, 0.1, 2.5) }).then((ok) => (done = ok));
  await until(() => done !== null);
  check('a night costs 4 food, mends and brings the pins home', done === true && p.food === 2 && p.hp === p.hpMax && p.pins === p.pinsMax && hp < p.hpMax, { food: p.food, hp: [hp, p.hp], pins: p.pins });
  g.run(1.5);
  p.hurt(hit('strike', V(0, 0, 1), 2), g);
  const low = p.hp;
  done = null;
  void rest(g, V(0, 0.1, 0), { id: 'den', out: V(0, 0.1, 2.5) }).then((ok) => (done = ok));
  await until(() => done !== null);
  check('sleeping hungry asks first and mends nothing', done === false && asked === 1 && p.hp === low && p.food === 2, { hp: p.hp, food: p.food });
  g.ui.choose = choose;
}

/* death */
{
  // The Beat left lint lying about, and some of it could be right here.
  for (const e of g.things.all) if (e.kind === 'lint') e.gone = true;
  p.lint = 21;
  p.place(V(9, 0.1, 9), 0);
  g.run(1.5);
  for (let i = 0; i < 8 && p.hp > 0; i++) (p.hurt(hit('strike', V(0, 0, 1), 5), g), g.run(1.3));
  const back = await until(() => p.hp > 0, 20);
  g.run(0.5);
  const knot = g.things.all.find((e) => e.name === 'knot');
  check('dying leaves half the lint where you fell', back && p.lint === 11 && !!knot && Math.hypot(knot.pos.x - 9, knot.pos.z - 9) < 3, { lint: p.lint, bed: p.pos.toArray().map((v) => +v.toFixed(1)) });
  check('and with no stations you wake at the last bed', p.pos.distanceTo(V(0, 0, 2.5)) < 1.5 && p.hp === p.hpMax);
  if (knot) p.place(knot.pos.clone(), 0);
  g.run(1.5);
  check('the knot can be picked up again', p.lint === 21, p.lint);
  // With stations about, it's the nearest of those instead.
  g.area = { ...g.area, stations: [{ id: 'far' }, { id: 'close' }], spawns: { ...g.area.spawns, far: { pos: V(-15, 0.1, 0), yaw: 0 }, close: { pos: V(12, 0.1, 0), yaw: 0 } } };
  p.place(V(9, 0.1, -9), 0);
  g.run(1.5);
  for (let i = 0; i < 8 && p.hp > 0; i++) (p.hurt(hit('strike', V(0, 0, 1), 5), g), g.run(1.3));
  await until(() => p.hp > 0, 20);
  check('where there are stations, you wake at the nearest', p.hp > 0 && p.pos.distanceTo(V(12, 0, 0)) < 1.5, p.pos.toArray().map((v) => +v.toFixed(1)));
}

/* jobs and money */
{
  const seen = [];
  g.bus.on('commission', (e) => seen.push(e.id + ':' + e.state));
  check('sleeping in the Sampler finished a job', jobs.commissionState(g, 'sleep-beat') === 'done');
  const lint = p.lint,
    job = jobs.commission('sleep-beat'),
    had = !!g.save.notions[job.notion],
    paid = jobs.payCommission(g, 'sleep-beat'),
    got = p.lint - lint;
  check('a finished job pays: lint, a notion, and a mend in Selvage', paid && seen.at(-1) === 'sleep-beat:paid' && (had || (got === job.lint && !!g.save.notions[job.notion])) && g.save.flags[job.mends] === 1, [got, job.notion, seen]);
  check('and only once', !jobs.payCommission(g, 'sleep-beat') && p.lint === lint + got);
  giveNotion(g, 'bodkin', 1);
  check('a bodkin is one more pin', p.pinsMax === 4 && p.pins === 4);
  p.lint = 100;
  const choose = g.ui.choose;
  let n = 0;
  // Whatever is on the tray in this room; the stock is sim/shop.ts's business.
  let ware = null;
  g.ui.choose = async (_t, list) => (n++ ? null : (ware = list.find((o) => !o.disabled && !o.id.startsWith(':') && o.cost))?.id ?? null);
  const bought = await openShop(g);
  g.ui.choose = choose;
  check('the Three sell things, at the price on the label', bought && p.lint === 100 - parseInt(ware.cost) && p.notions.get(ware.id) === 1, [ware?.id, ware?.cost, p.lint]);
}
return out.join('\n');
