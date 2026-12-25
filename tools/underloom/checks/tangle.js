/**
 * The Tangle, in an empty pen: it passes for rope, winds up before it takes hold, tires, eats, is a ladder when it is full
 * or dead, and lets go for a bell, a bucket and a flame. Under a minute and a half.
 *
 *   node tools/underloom/shot.mjs --area sampler --script tools/underloom/checks/tangle.js
 */
const { pen, run, V, cost } = await import('/tools/underloom/pen.ts');
const { spawn } = await import('/src/prototypes/underloom/fauna/fauna.ts');
const { applyElement } = await import('/src/prototypes/underloom/sim/elements.ts');
const { prop } = await import('/src/prototypes/underloom/sim/props.ts');
const failed = [],
  out = {};
const expect = (ok, what) => void (ok || failed.push(what));
const { player } = g;
const room = () => pen(g, { half: 12, build: (m) => m.box(0, 3.2, 0, 14, 0.5, 14, { tex: 'sm-wall', uv: 8, cell: 9 }) });
const hang = (at, more = {}) => spawn(g, 'tangle', at, { size: 1.1, ...more });

/* A rope until it is leaned on; then half a second of warning; then it holds, hurts a little, and tires. */
let s = await room();
const bars = g.solids.bars.size;
g.cheats.god = false;
player.hp = player.hpMax;
player.place(V(0, 0, 5), Math.PI);
let a = await hang(V(0, 0, 0));
g.run(1);
expect(a.up.y < -0.9, 'it does not hang from the ceiling it was put under');
expect(a.passing && !a.lockable, 'it does not pass for a rope');
let told = 0,
  held = 0,
  worst = player.hp;
for (let t = 0; t < 14; t += 1 / 30) {
  if (t < 1) player.place(V(0, 0, 1.6 - t * 1.5), Math.PI);
  g.run(1 / 30);
  if (a.act === 'windup' && !held) told += 1 / 30;
  if (player.seizedBy === a) held += 1 / 30;
  else if (held) break;
  worst = Math.min(worst, player.hp);
}
out.hero = { warned: +told.toFixed(2), held: +held.toFixed(1), stitches: player.hpMax - worst };
expect(told >= 0.45, 'too little warning');
expect(held > 3 && held < 10, 'it holds on for ' + held.toFixed(1) + ' s');
expect(player.hpMax - worst <= 2, 'standing still in it costs too much');

/* Walk through without stopping and it misses. */
player.place(V(0, 0, 9), Math.PI);
g.run(8);
player.hp = player.hpMax;
let caught = false;
for (let t = 0; t < 4; t += 1 / 30) {
  player.place(V(0.1, 0, 3 - t * 4.4), Math.PI);
  player.vel.set(0, 0, -4.4);
  g.run(1 / 30);
  caught ||= !!player.seizedBy;
}
expect(!caught, 'nobody can run past it');
g.cheats.god = true;

/* A bell, a bucket, a flame: each makes it let go of a Nib. */
const holds = async (nib) => {
  for (let t = 0; t < 8 && a.holding() !== nib; t += 0.1) {
    if (!a.holding() && !nib.carriedBy) nib.pos.set(0, 0, 0), nib.vel.set(0, 0, 0);
    g.run(0.1, () => player.place(V(0, 300, 0), 0));
  }
  return a.holding() === nib;
};
const ways = {
  bell: () => g.bus.emit('bell', { at: V(3, 1, 0), pitch: 0.5, source: null }),
  bucket: () => applyElement(a, 'wet', 1, g, null),
  flame: () => {
    const e = prop(g, 'brazier', V(0.6, 0, 0.6));
    return () => (e.gone = true);
  },
};
for (const [name, act] of Object.entries(ways)) {
  s = await room();
  a = await hang(V(0, 0, 0));
  const nib = await spawn(g, 'nib', V(0, 0, 0));
  nib.hp = nib.hpMax = 400; // so that it outlasts the wringing
  const got = await holds(nib);
  expect(got, `it would not take a Nib (${name})`);
  if (!got) continue;
  act();
  let t = 0;
  for (; t < 4 && a.holding(); t += 0.05) g.run(0.05);
  out[name] = +t.toFixed(2);
  expect(!a.holding(), `it does not let go for a ${name}`);
}

/* Fed, it is a ladder. Hungry again, it is not. */
s = await room();
const shown = () => g.scene.children.filter((o) => o.type !== 'Object3D').length, // the hero keeps bare points of its own there
  children = shown();
a = await hang(V(0, 0, 0));
const nib = await spawn(g, 'nib', V(0, 0, 0));
await holds(nib);
await run(g, 12, () => nib.gone && a.needs.hunger < 0.35 && a.act === 'idle');
out.meal = { eaten: nib.gone, hunger: +a.needs.hunger.toFixed(2), meals: s.tally.meals };
expect(nib.gone, 'it never finished its Nib');
g.run(0.5);
expect(g.solids.bars.size === bars + 1, 'full, it cannot be climbed');
const other = await spawn(g, 'nib', V(0, 0, 0));
await run(g, 2, () => void other.pos.set(0, 0, 0));
expect(!a.holding(), 'full, it goes on hunting');
other.gone = true;
a.needs.hunger = 0.9;
g.run(0.5);
expect(g.solids.bars.size === bars, 'hungry, it can still be climbed');

/* Something as big as a Shuttlejaw is held up, not eaten whole. */
const jaw = await spawn(g, 'shuttlejaw', V(0, 0, 0)),
  was = jaw.hp;
let tied = 0;
for (let t = 0; t < 20; t += 0.1) {
  if (!tied && !jaw.carriedBy) jaw.pos.set(0.1, 0, 0);
  g.run(0.1);
  if (a.holding() === jaw) tied += 0.1;
  else if (tied) break;
}
out.jaw = { heldFor: +tied.toFixed(1), hurt: Math.round(was - jaw.hp), tangle: Math.round(a.hp) };
expect(tied > 3, 'it cannot hold up a Shuttlejaw');
jaw.gone = true;

/* It sleeps, it can be killed when it is pulling, and what is left can be climbed. */
a.needs.hunger = 0.6;
a.needs.tired = 0.95;
s.tally.ms = s.tally.steps = 0;
await run(g, 20);
out.sleeps = s.tally.sleeps;
out.msAStep = cost(g);
expect(s.tally.sleeps > 0, 'it never sleeps');
const hit = (d) => a.hit({ kind: 'strike', damage: d, from: player, at: a.pos.clone(), dir: V(0, 0, 1), knock: 4 }, g);
a.hp = a.hpMax;
hit(10);
out.looseRope = +(a.hpMax - a.hp).toFixed(1);
expect(out.looseRope <= 4, 'loose rope should shrug a blow off');
for (let i = 0; i < 12 && !a.dead; i++) (a.play('windup', 1, true), hit(10), g.run(0.2));
expect(a.dead, 'it cannot be killed');
g.run(1);
expect(g.solids.bars.size === bars + 1, 'dead, it cannot be climbed');
a.gone = true;
g.run(0.2);
for (const c of [...s.creatures]) c.gone = true;
g.run(0.2);
expect(g.solids.bars.size === bars, 'it leaves its bar behind');
out.left = shown() - children;
expect(out.left <= 0, out.left + ' things left in the scene');
expect(out.msAStep < 0.35, 'too dear: ' + out.msAStep + ' ms');
return { ok: !failed.length, failed, ...out };
