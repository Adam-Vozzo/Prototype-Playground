// node scripts/test-stillwater.mjs (Node 22.18+)
import { registerHooks } from 'node:module';
import assert from 'node:assert/strict';
const resolve = registerHooks({
  resolve(name, context, next) {
    return next(
      ['./world', './upgrades', './routes', './experience'].includes(name) ? name + '.ts' : name,
      context,
    );
  },
});
const { Game, lockTime, breachTime, distance } = await import('../src/prototypes/stillwater/game.ts');
const { block, spaSize } = await import('../src/prototypes/stillwater/world.ts');
const { Experience, threshold, moteLimit } = await import('../src/prototypes/stillwater/experience.ts');
resolve.deregister();
const idle = { x: 0, y: 0 };
function fresh() {
  const g = new Game();
  g.start();
  g.seed = 981;
  g.sectorKey = '';
  g.explore(0);
  assert.equal(g.enemies.length, 0);
  g.enemies = [];
  g.nextPack = Infinity;
  g.spawn = Infinity;
  return g;
}
function tick(g, n = 1, move = idle) {
  for (let i = 0; i < n; i++) g.step(1 / 60, move, idle);
}
{
  const g = new Game();
  g.start();
  tick(g, 179);
  assert.equal(g.enemies.length, 0);
  tick(g, 3);
  assert.equal(g.enemies.length, 1);
}
const colors = new Set();
for (let cycle = 0; cycle < 5; cycle++) {
  const g = fresh();
  g.cycle = cycle;
  colors.add(g.theme.light);
  g.spawnBoss();
  const boss = g.enemies[0];
  g.bossAttack(boss, 1.3);
  g.bossAttack(boss, 0.85);
  if (cycle === 3) assert.equal(g.hostile.length, 12);
  if (cycle === 4) assert.equal(g.hostile.length, 22);
}
assert.equal(colors.size, 5);
for (const hz of [20, 60, 120]) {
  const g = fresh();
  g.damage(1, 1, 0);
  g.damage(1, -1, 0);
  for (let i = 0; i < hz; i++) g.step(1 / hz, idle, idle);
  assert.equal(g.hp, 7);
  assert(Math.abs(g.bot.x - 315) < 0.01);
  assert.equal(g.bot.y, 400);
}
{
  const g = fresh();
  g.levels = { aegis: 1 };
  g.damage(1, 1, 0);
  tick(g, 30);
  assert.equal(g.bot.x, 300);
}
// Walk and fire along the glass beside the starting timber gallery.
for (const hz of [20, 60, 120]) {
  const g = fresh();
  g.bot.y = 320;
  assert(g.add(g.bot.x, g.bot.y, 'manta'));
  const m = g.enemies[0];
  const left = { x: -0.65, y: 0 };
  const fire = { x: 1, y: 0 };
  for (let i = 0; i < Math.ceil(lockTime * hz) + 1; i++) g.step(1 / hz, left, fire);
  assert(g.enemies.includes(m) && m.age >= lockTime);
  assert(!g.onTimber(m) && !g.clearGlass(m));
  const anchor = { x: m.x, y: m.y };
  for (let i = 0; i < 1.2 * hz; i++) g.step(1 / hz, left, fire);
  assert(g.onTimber(g.bot));
  assert.equal(g.fractures.length, 1);
  assert.equal(distance(anchor, g.fractures[0]), 0);
  assert.equal(g.hp, 8);
}
{
  const g = fresh();
  g.bot.y = 320;
  assert(g.add(g.bot.x, g.bot.y, 'manta'));
  for (let i = 0; i < 165; i++) g.step(1 / 60, { x: -1, y: 0 }, { x: 1, y: 0 });
  assert(g.onTimber(g.bot));
  const manta = g.enemies[0];
  tick(g, 300);
  assert.equal(g.enemies[0], manta);
  assert(distance(manta, g.bot) < 3 && manta.age < lockTime);
  assert(!g.sounds.includes('rise') && !g.sounds.includes('breach'));
  assert.equal(g.fractures.length, 0);
  for (let i = 0; i < 150 && g.onTimber(g.bot); i++) tick(g, 1, { x: 1, y: 0 });
  assert(!g.onTimber(g.bot) && !g.onTimber(manta));
  assert(manta.age >= lockTime && g.sounds.includes('rise'));
  tick(g, 60);
  assert.equal(g.fractures.length, 0);
  tick(g, 5);
  assert.equal(g.fractures.length, 1);
  assert.equal(g.hp, 7);
}
{
  // The wall on the same approach at y=400 keeps the bot on glass.
  const g = fresh();
  assert(g.add(g.bot.x, g.bot.y, 'manta'));
  for (let i = 0; i < 275; i++) g.step(1 / 60, { x: -1, y: 0 }, { x: 1, y: 0 });
  assert(!g.onTimber(g.bot));
  assert.equal(g.fractures.length, 1);
  assert.equal(g.hp, 7);
}
for (const evade of [true, false]) {
  const g = fresh();
  assert(g.add(g.bot.x, g.bot.y, 'manta'));
  const m = g.enemies[0];
  assert(distance(m, g.bot) > 300);
  tick(g, 120);
  tick(g, Math.ceil(lockTime * 60) - 118, { x: -1, y: 0 });
  assert(distance(m, g.bot) < 6);
  assert(m.age >= lockTime);
  const anchor = { x: m.x, y: m.y };
  tick(g, Math.floor((breachTime - lockTime) * 60) - 4, evade ? { x: 1, y: 0 } : idle);
  assert.equal(distance(anchor, m), 0);
  assert.equal(g.fractures.length, 0);
  tick(g, 6);
  assert.equal(g.fractures.length, 1);
  assert.equal(g.hp, evade ? 8 : 7);
  assert.equal(g.wake?.enemy, m);
  tick(g, 66);
  assert.equal(g.wake, null);
  assert.equal(g.enemies.length, 0);
}
{
  const g = fresh();
  const floor = g.floors.find((f) => f.w > 400);
  const wood = { x: floor.x + 150, y: floor.y + 100 };
  assert(!g.add(wood.x, wood.y, 'manta'));
  const site = g.destination;
  assert(!g.add(site.x, site.y, 'manta'));
  g.bot = { x: site.x - 103.5, y: site.y };
  tick(g, 36);
  assert.equal(g.state, 'play');
  assert.equal(g.relays, 1);
  assert.equal(Object.keys(g.levels).length, 2);
  tick(g, 60);
  assert.equal(Object.keys(g.levels).length, 2);
}
{
  const g = fresh();
  for (let i = 0; i < 240; i++) g.fire(1 / 60, { x: 1, y: 0 });
  assert.equal(g.sounds.filter((c) => c === 'shot').length, 16);
}
{
  const g = fresh();
  g.add(300, 180, 'boss');
  const boss = g.enemies[0];
  boss.age = 2;
  boss.pattern = 3;
  boss.wind = 0.01;
  tick(g);
  assert(
    g.enemies.some((e) => e.kind === 'manta'),
    'boss summons survive enemy cleanup',
  );
  g.enemies = [];
  g.add(300, 200, 'sniper');
  g.add(100, 400, 'dart');
  g.immune = 999;
  tick(g, 120);
  assert(g.hostile.length);
  assert(g.enemies.some((e) => e.rush > 0));
  g.levels = { jet: 1, seeker: 1, halo: 1, lance: 1, twin: 2, split: 1, aegis: 1 };
  g.ability(true);
  g.ability(false);
  g.step(1 / 60, idle, { x: 1, y: 0 });
  assert(g.trail.length);
  assert(g.bolts.some((b) => b.pierce === 3));
  assert(g.pods > 0 && g.nova > 0);
  g.immune = 0;
  g.damage(1);
  assert.equal(g.hp, 8);
  assert(g.shield > 0);
}
{
  const g = fresh();
  const spa = g.sites.find((s) => s.kind === 'cache');
  g.bot = { x: spa.x, y: spa.y };
  g.explore(0);
  assert(
    g.floors.some(
      (f) =>
        Math.abs(f.x + f.w / 2 - spa.x) <= (f.w - spaSize.w) / 2 &&
        Math.abs(f.y + f.h / 2 - spa.y) <= (f.h - spaSize.h) / 2,
    ),
  );
  assert(!g.claimed.has(spa.id));
  g.hp = 4;
  tick(g);
  assert.equal(g.hp, 8);
  g.hp = 5;
  tick(g);
  assert.equal(g.hp, 5);
}
{
  const g = fresh();
  g.bot = { x: 272, y: 178 };
  g.explore(0);
  assert(!g.add(382, 169, 'roller'));
  assert(g.add(504, 172, 'roller'));
  const roller = g.enemies[0];
  g.immune = 10;
  let rounded = false;
  for (let i = 0; i < 270; i++) {
    tick(g);
    assert(!g.walls.some((w) => block(roller, w, 13.99)));
    if (roller.y > 250 || roller.y < 72) rounded = true;
    if (distance(g.bot, roller) < 35) break;
  }
  assert(rounded && roller.roll > 0 && distance(g.bot, roller) < 35);
}
// A submerged attacker stays untargetable even in the last, stationary second.
{
  const g = fresh();
  assert(g.add(300, 400, 'manta'));
  const m = g.enemies[0];
  m.age = lockTime;
  m.x = 353;
  m.y = 400;
  g.add(377, 400, 'wing');
  g.levels = { arc: 1, blast: 2, seeker: 1 };
  g.specialFire(1 / 60);
  g.fire(0.05, { x: 1, y: 0 });
  g.fire(0.05, { x: 1, y: 0 });
  assert.equal(m.hp, m.max);
  assert(g.enemies[1].hp < g.enemies[1].max);
  g.levels = { tempo: 4, blast: 1, surge: 2 };
  g.ability(false);
  g.fire(0.05, { x: 1, y: 0 });
  assert.equal(m.hp, m.max);
  assert(g.beams[0].length > 60);
  tick(g, 70);
  assert.equal(g.fractures.length, 1);
}
{
  const g = fresh();
  g.add(390, 400, 'wing');
  g.add(412, 400, 'wing');
  g.ability(false);
  assert.equal(g.rings[0].r, 98);
  assert.equal(g.enemies[0].hp, 5);
  assert.equal(g.enemies[1].hp, 10);
}
for (const twin of [0, 1, 2]) {
  const g = fresh();
  g.levels = { tempo: 3, twin };
  g.fire(0.01, { x: 1, y: 0 });
  assert.equal(g.beams.length, 0);
  assert.equal(g.bolts.length, twin + 1);
  g.bolts = [];
  g.levels.tempo = 4;
  g.walls = [{ x: 410, y: 345, w: 42, h: 100 }];
  g.add(464, 400, 'wing');
  g.fire(0.05, { x: 1, y: 0 });
  assert.equal(g.beams.length, twin + 1);
  assert(g.beams.every((b) => b.length === 110));
  assert.equal(g.enemies[0].hp, 10);
  g.walls = [];
  g.fire(0.05, { x: 1, y: 0 });
  assert(Math.abs(g.enemies[0].hp - (10 - 2.25 * (twin + 1))) < 0.001);
  g.ability(true);
  g.fire(0.01, { x: 1, y: 0 });
  assert.equal(g.beams.length, (twin + 1) * 3);
  g.fire(0.01, idle);
  assert.equal(g.beams.length, 0);
}
for (const hz of [20, 30, 60, 120]) {
  const g = fresh();
  g.add(420, 400, 'boss');
  const boss = g.enemies[0];
  g.levels = { tempo: 4 };
  g.fire(1 / hz, { x: 1, y: 0 });
  assert.equal(boss.hp, boss.max);
  boss.age = 2;
  for (let i = 0; i < hz; i++) g.fire(1 / hz, { x: 1, y: 0 });
  assert(Math.abs(boss.hp - (boss.max - 45)) < 0.001);
}
for (const accept of [true, false]) {
  const g = fresh();
  const site = g.sites.find((s) => s.black);
  assert(site);
  g.bot = { x: site.x, y: site.y + 98 };
  g.explore(0);
  const key = g.pact.key;
  g.vote('attack', true);
  assert.equal(g.pact.ready, 'attack');
  g.vote('attack', true);
  assert.equal(g.pact.ready, null);
  g.vote('motion', true);
  assert.equal(g.mutations.size, 0);
  g.vote('attack', accept);
  assert.equal(g.mutations.has(key), accept);
  assert.equal(g.handoff.declined, !accept);
  assert(g.claimed.has(site.id));
  g.explore(0);
  assert.equal(g.pact, null);
  g.start();
  assert.equal(g.mutations.size, 0);
}
{
  const g = fresh();
  g.deployWedge(450, 400);
  const guard = g.enemies[0];
  assert.equal(g.enemies[2].escort.lead, guard);
  g.levels = { tempo: 4 };
  g.fire(0.05, { x: 1, y: 0 });
  assert.equal(guard.hp, guard.max);
  guard.heading = 0;
  g.fire(0.05, { x: 1, y: 0 });
  assert(guard.hp < guard.max);
}
for (const cancel of [true, false]) {
  const g = fresh();
  g.add(455, 400, 'weaver');
  g.enemies[0].cool = 0;
  tick(g);
  assert(g.enemies[0].field);
  tick(g, 74);
  assert.equal(g.hp, 8);
  if (cancel) g.enemies = [];
  tick(g, 10);
  assert.equal(g.hp, cancel ? 8 : 7);
}
function select(g, index) {
  const before = g.time;
  assert.equal(g.state, 'upgrade');
  for (const role of ['attack', 'motion']) assert.equal(new Set(g.options[role]).size, 3);
  const attack = g.options.attack[index];
  assert.equal(g.choose('attack', attack), true);
  assert.equal(g.deselect('attack', g.options.attack[(index + 1) % 3]), false);
  assert.equal(g.deselect('attack', attack), true);
  assert.deepEqual(g.picked, {});
  assert.equal(g.choose('motion', g.options.motion[0]), true);
  assert.equal(g.deselect('motion', g.options.motion[0]), true);
  assert.equal(g.choose('attack', attack), true);
  for (const option of g.options.attack) assert.equal(g.choose('attack', option), false);
  tick(g, 60);
  assert.equal(g.picked.attack, attack);
  assert.equal(g.time, before);
  assert.equal(g.state, 'upgrade');
  assert.equal(g.choose('motion', g.options.motion[index]), true);
  assert.equal(g.deselect('attack', attack), false);
  assert.equal(g.choose('motion', g.options.motion[index]), false);
  assert.equal(g.state, 'play');
}
{
  const g = fresh();
  for (let i = 0; i < 4; i++) {
    g.add(450, 400, 'wing');
    g.enemies[i].hp = 0;
  }
  tick(g, 60);
  assert.equal(g.experience.xp, 0);
  assert.equal(g.experience.motes.length, 1);
  g.bot.x = 378;
  tick(g, 8);
  assert(g.experience.motes[0].flight > 0);
  tick(g, 28, { x: -1, y: 0 });
  assert.equal(g.experience.xp, 1);
  assert.equal(g.experience.motes.length, 0);
}
{
  const g = fresh();
  g.experience.drop(g.bot, 5, g.time);
  tick(g, 34);
  assert(g.surgeTime > 0);
  assert.equal(g.experience.xp, 0);
  assert.equal(g.experience.level, 2);
  tick(g, 22);
  select(g, 0);
  g.immune = 0;
  g.damage(5);
  assert(g.limp > 0);
  g.applyPair('tempo', 'mend');
  assert.equal(g.limp, 0);
  g.start();
  assert.equal(g.hp, 8);
  assert.equal(g.experience.level, 1);
}
{
  const xp = new Experience();
  for (let j = 0; j < 100; j++)
    assert.equal(Array.from({ length: 4 }, () => xp.drops()).filter(Boolean).length, 1);
  for (let i = 0; i < 25; i++) xp.drop(idle, 1, 0);
  assert.deepEqual(
    xp.motes.map((g) => g.value),
    [25],
  );
  for (let i = 0; i < 35; i++) xp.update(idle, 1 / 60, i / 60);
  assert(xp.levelUp() && xp.levelUp() && !xp.levelUp());
  assert.equal(xp.xp, 5);
  assert.deepEqual([1, 2, 20, 21, 40, 41].map(threshold), [5, 15, 795, 266, 2913, 648]);
  for (let i = 0; i < moteLimit + 5; i++) xp.drop({ x: i * 200, y: 0 }, 1, 0);
  assert.equal(xp.motes.length, moteLimit);
  assert.equal(
    xp.motes.reduce((n, g) => n + g.value, 0),
    moteLimit + 5,
  );
}
const g = fresh();
for (let cycle = 0; cycle < 6; cycle++) {
  assert.equal(g.cycle, cycle);
  const start = g.time;
  for (let i = 0; i < 2; i++) {
    g.spawn = Infinity;
    g.time = g.nextWave;
    tick(g);
    assert.equal(g.state, 'play');
    g.experience.xp = g.experience.cost;
    tick(g);
    assert(!g.core);
    select(g, i);
  }
  g.time = start + 90 - 2 / 60;
  tick(g);
  assert(!g.enemies.some((e) => e.kind === 'boss'));
  tick(g);
  assert.equal(g.wave, 3);
  const boss = g.enemies.find((e) => e.kind === 'boss');
  assert(boss);
  g.immune = 999;
  tick(g, 241);
  assert(boss.turn > 0);
  assert(g.hostile.length > 0 || boss.rush > 0);
  boss.hp = 0;
  tick(g);
  assert(g.drop);
  tick(g, 85);
  assert(g.core);
  select(g, cycle % 3);
  assert.equal(g.wave, 0);
}
for (const k of ['lance', 'seeker', 'halo', 'jet', 'blades', 'aegis']) assert.equal(g.rank(k), 2);
g.immune = 0;
g.shield = 1;
g.damage(8);
assert.equal(g.state, 'collapsing');
const survived = g.time;
tick(g, 65, { x: 1, y: 0 });
assert.equal(g.state, 'collapsing');
assert.equal(g.sounds.filter((c) => c === 'lost').length, 1);
tick(g, 40);
assert.equal(g.time, survived);
assert.equal(g.state, 'lost');
assert.equal(g.hp, 0);
g.returnToTitle();
assert.equal(g.state, 'intro');
assert.equal(g.hp, 8);
assert.equal(g.collapse, 0);
g.start();
assert.equal(g.cycle, 0);
assert.equal(g.collapse, 0);
assert.equal(g.time, 0);
assert.deepEqual(g.levels, {});
for (const hz of [20, 60, 120]) {
  const g = fresh();
  g.hp = 1;
  g.hostile.push({ ...g.bot, dx: 1, dy: 0, life: 1 });
  tick(g);
  const time = g.time;
  assert.equal(g.state, 'collapsing');
  g.ability(false);
  assert.equal(g.dashPulse, 0);
  for (let i = 0; i < 1.5 * hz; i++) g.step(1 / hz, idle, idle);
  assert.equal(g.state, 'collapsing');
  for (let i = 0; i < 0.1 * hz; i++) g.step(1 / hz, idle, idle);
  assert.equal(g.state, 'lost');
  assert.equal(g.time, time);
}
console.log(
  'Stillwater passed XP, merging, timber pursuit, tracking, lock, dodge, glass, auto upgrades, rifle cadence, laser lanes, dash radius, manta immunity, healing, roller routing, simultaneous progression, six boss cycles, death and restart.',
);
