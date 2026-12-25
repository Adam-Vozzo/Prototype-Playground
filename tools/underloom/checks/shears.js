/**
 * The Shears, in an empty pen: it hunts from above and can be ridden, it stops for bells and for the dead, it dies, and
 * nothing of it is left. Under a minute.
 *
 *   node tools/underloom/shot.mjs --area sampler --script tools/underloom/checks/shears.js
 */
const { pen, run, V, cost } = await import('/tools/underloom/pen.ts');
const { spawn } = await import('/src/prototypes/underloom/fauna/fauna.ts');
const failed = [],
  out = {};
const expect = (ok, what) => void (ok || failed.push(what));
const { player } = g;
const draws = () => g.scene.children.length;

// Left alone it circles, stands about, and never touches the ground by accident.
let s = await pen(g, { high: 16 });
const bare = draws();
let a = await spawn(g, 'shears', V(-8, 9, -6));
a.needs.hunger = 0.1;
const seen = new Set();
let high = 0,
  n = 0;
s.tally.ms = s.tally.steps = 0;
await run(g, 50, () => {
  seen.add(a.doing);
  high += a.pos.y;
  n++;
});
out.alone = { doing: [...seen], meanHeight: +(high / n).toFixed(1), msAStep: cost(g) };
expect(seen.size > 1, 'it only ever does one thing');
expect(high / n > 3, 'it flies too low');

// Hungry, with somebody standing in the open: shadow, then warning, then feet. Whoever keeps still goes up with it.
s = await pen(g, { high: 16 });
g.cheats.god = false;
player.hp = player.hpMax;
player.place(V(0, 0, 0), 0);
a = await spawn(g, 'shears', V(-8, 9, -6));
a.needs.hunger = 0.8;
let told = 0,
  shade = 0,
  took = 0,
  top = 0,
  low = 0;
for (let t = 0; t < 45 && !(took && !a.holding()); t += 1 / 30) {
  g.run(1 / 30);
  if (Math.hypot(a.pos.x - player.pos.x, a.pos.z - player.pos.z) < 3 && !a.holding()) shade += 1 / 30;
  if (a.act === 'loom') told += 1 / 30;
  if (a.holding()) {
    took ||= t;
    low = Math.min(low, player.pos.y);
  }
  top = Math.max(top, player.pos.y);
}
out.hunt = { shadowFor: +shade.toFixed(1), warnedFor: +told.toFixed(2), took: +took.toFixed(1), liftedTo: +top.toFixed(1), below: +low.toFixed(2), hp: player.hp };
expect(took, 'it never picked up somebody standing in the open');
expect(told >= 0.45, 'it gives too little warning');
expect(top > 6, 'it does not take you anywhere');
expect(low > -0.35, 'it pushes you through the floor');
expect(player.hp >= player.hpMax - 1, 'it costs more than a stitch');

// The same, but a bell rings while it has you.
player.place(V(0, 0, 0), 0);
a.needs.hunger = 0.9;
a.wary = 0;
let rang = false,
  bowed = false,
  letGo = 0;
for (let t = 0; t < 60 && !bowed; t += 1 / 30) {
  g.run(1 / 30);
  if (a.holding() && !rang && player.pos.y > 2) {
    rang = true;
    g.bus.emit('bell', { at: V(4, 1, 4), pitch: 0.4, source: null });
    g.run(0.1);
    letGo = !a.holding();
  }
  if (rang && a.act === 'bow') bowed = true;
}
out.bell = { rang, letGo, bowed };
expect(rang && letGo, 'a bell does not make it let go');
expect(bowed, 'it does not bow to a bell');

// A death brings them both down; afterwards they eat.
s = await pen(g, { high: 16 });
player.place(V(0, 300, 0), 0);
a = await spawn(g, 'shears', V(-8, 9, -6));
const b = await spawn(g, 'shears', V(8, 9, 6));
const nib = await spawn(g, 'nib', V(2, 0, 2));
a.needs.hunger = b.needs.hunger = 0.8;
nib.hit({ kind: 'strike', damage: 99, from: null, at: nib.pos.clone(), dir: V(0, 1, 0), knock: 0 }, g);
let both = false,
  ate = false;
await run(g, 45, () => {
  both ||= a.act === 'bow' && b.act === 'bow';
  ate ||= a.meals + b.meals > 0;
  return both && ate;
});
out.wake = { both, ate };
expect(both, 'they do not come down together for the dead');
expect(ate, 'they do not eat afterwards');

// Put down asleep it stays asleep, wakes to a clatter, and goes back when it has seen what it was.
const c = await spawn(g, 'shears', V(-12, 1, 12), { mood: 'asleep', perches: [V(-12, 0, 12)] });
c.needs.hunger = 0;
let woke = 0,
  back = 0;
await run(g, 60);
const slept = c.asleep;
g.bus.emit('noise', { at: c.pos.clone(), radius: 30, source: null, kind: 'clatter' });
await run(g, 150, (t) => {
  if (!c.asleep) woke ||= t + 0.1;
  else if (woke) back ||= t;
  return back;
});
out.sleep = { slept, woke, back };
expect(slept && woke && back, 'it does not sleep, wake and go back');
c.gone = true;

// It dies, falls, and takes everything with it when it goes.
a.hit({ kind: 'strike', damage: 99, from: null, at: a.pos.clone(), dir: V(0, 1, 0), knock: 0 }, g);
await run(g, 4);
out.dead = { dead: a.dead, y: +a.pos.y.toFixed(2) };
expect(a.dead && a.pos.y < 1, 'it does not fall when it dies');
for (const c of [...s.creatures]) c.gone = true;
g.run(0.2);
out.left = { creatures: s.creatures.length, inScene: draws() - bare };
expect(!s.creatures.length, 'it is still on the books');
expect(!g.scene.children.some((o) => o.name === 'shade'), 'its shadow outlived it');
return JSON.stringify({ ...out, failed: failed.length ? failed : 'nothing' }, null, 1);
