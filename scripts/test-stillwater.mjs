// node scripts/test-stillwater.mjs (Node 22.18+)
import { registerHooks } from 'node:module';
import assert from 'node:assert/strict';
const resolve = registerHooks({
  resolve(name, context, next) {
    return next(['./world', './upgrades', './routes'].includes(name) ? name + '.ts' : name, context);
  },
});
const { Game, lockTime, breachTime, distance } = await import('../src/prototypes/stillwater/game.ts');
const { block, spaSize } = await import('../src/prototypes/stillwater/world.ts');
resolve.deregister();
const idle = { x: 0, y: 0 };
function fresh() {
  const g = new Game();
  g.start();
  g.seed = 981;
  g.sectorKey = '';
  g.explore(0);
  assert.equal(g.enemies.length, 3);
  g.enemies = [];
  g.nextPack = Infinity;
  g.spawn = Infinity;
  return g;
}
function tick(g, n = 1, move = idle) {
  for (let i = 0; i < n; i++) g.step(1 / 60, move, idle);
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
function select(g, index) {
  const before = g.time;
  assert.equal(g.state, 'upgrade');
  for (const role of ['attack', 'motion']) assert.equal(new Set(g.options[role]).size, 3);
  const attack = g.options.attack[index];
  g.choose('attack', attack);
  g.choose('attack', g.options.attack[(index + 1) % 3]);
  tick(g, 60);
  assert.equal(g.picked.attack, attack);
  assert.equal(g.time, before);
  assert.equal(g.state, 'upgrade');
  g.choose('motion', g.options.motion[index]);
  assert.equal(g.state, 'play');
}
const g = fresh();
for (let cycle = 0; cycle < 6; cycle++) {
  assert.equal(g.cycle, cycle);
  for (let i = 0; i < 2; i++) {
    g.spawn = Infinity;
    g.time = g.nextWave;
    tick(g);
    assert(!g.core);
    select(g, i);
  }
  g.time = g.nextWave;
  tick(g);
  assert.equal(g.wave, 3);
  const boss = g.enemies.find((e) => e.kind === 'boss');
  assert(boss);
  g.immune = 999;
  tick(g, 145);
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
assert.equal(g.state, 'lost');
assert.equal(g.hp, 0);
g.start();
assert.equal(g.cycle, 0);
assert.equal(g.time, 0);
assert.deepEqual(g.levels, {});
console.log(
  'Stillwater passed tracking, lock, dodge, glass, auto upgrades, rifle cadence, healing, roller routing, simultaneous progression, six boss cycles, death and restart.',
);
