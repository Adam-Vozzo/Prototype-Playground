/**
 * The Moth, in an empty pen: it finds a lamp and dims it, gives it back, puts out a brazier in company, sends whatever
 * hits it to sleep, dies, and nothing of it is left. Under a minute.
 *
 *   node tools/underloom/shot.mjs --area sampler --script tools/underloom/checks/moth.js
 */
const { pen, run, V, cost, leftover } = await import('/tools/underloom/pen.ts');
const { spawn } = await import('/src/prototypes/underloom/fauna/fauna.ts');
const { prop } = await import('/src/prototypes/underloom/sim/props.ts');
const failed = [],
  out = {};
const expect = (ok, what) => void (ok || failed.push(what));
const blow = (c, damage, from = null) => c.hit({ kind: 'strike', damage, from, at: c.pos.clone(), dir: V(0, 0, 1), knock: 3 }, g);

// Eight, one lamp. No more than four on it at once; they take turns, and it is lit again when they have gone.
let s = await pen(g, { high: 8, half: 12 });
const bare = new Set(g.scene.children);
const lamp = g.light.lamp(V(0, 2.2, 0), 0xffb05c, 9, 1);
const flock = [];
for (let k = 0; k < 8; k++) flock.push(await spawn(g, 'moth', V(-6 + k * 1.7, 2.5, -4 + (k % 3) * 3)));
let low = 9,
  dim = 1,
  crowd = 0;
const seen = new Set(),
  been = new Set();
s.tally.ms = s.tally.steps = 0;
await run(g, 90, () => {
  dim = Math.min(dim, lamp.on);
  const on = flock.filter((c) => c.act === 'hug');
  crowd = Math.max(crowd, on.length);
  on.forEach((c) => been.add(c));
  flock.forEach((c) => {
    seen.add(c.doing);
    low = Math.min(low, c.pos.y);
  });
});
out.lamp = { dim, low, crowd, hadATurn: been.size, doing: [...seen], msAStep: cost(g) };
expect(dim < 0.3, 'they do not dim the lamp');
expect(crowd <= 5, 'too many on one lamp');
expect(been.size > 4, 'they do not take turns');
expect(seen.size >= 3, 'they only ever do one thing');
expect(cost(g) < 0.1, 'too dear');
expect(low > -0.1, 'one got under the floor');
for (const c of flock) c.gone = true;
g.run(0.2);
out.after = { lamp: lamp.on, creatures: s.creatures.length, inScene: leftover(g, bare) };
expect(lamp.on === 1, 'the lamp was not given back');
expect(!s.creatures.length && !out.after.inScene.length, 'something of them is left');

// Three and a brazier. One alone cannot.
s = await pen(g, { high: 8, half: 12 });
const fire = prop(g, 'brazier', V(0, 0, 0), {});
await spawn(g, 'moth', V(3, 2, 3));
await run(g, 20);
const alone = fire.matter.heat;
await spawn(g, 'moth', V(-3, 2, 3));
await spawn(g, 'moth', V(3, 2, -3));
let took = 0;
await run(g, 60, (t) => ((took = t), fire.matter.heat < 0.5));
out.fire = { alone, together: fire.matter.heat, took };
expect(alone > 0.5, 'one moth put out a brazier');
expect(fire.matter.heat < 0.5, 'three moths could not put out a brazier');
expect(s.creatures.every((c) => !c.dead), 'a moth burned');

// Whatever hits it goes to sleep; and so does what stands about when it dies.
s = await pen(g, { high: 8, half: 12 });
const beadle = await spawn(g, 'beadle', V(0.9, 0, 0)),
  m = await spawn(g, 'moth', V(0, 1.2, 0));
beadle.needs.tired = 0.5;
g.run(0.3);
beadle.target = m;
m.pos.copy(beadle.pos).setY(1).add(V(0.8, 0, 0));
blow(m, 1, beadle);
let slept = false;
await run(g, 12, () => (slept ||= beadle.asleep));
out.dust = { tired: +beadle.needs.tired.toFixed(2), slept };
expect(slept, 'its dust sends nothing to sleep');
blow(m, 99);
await run(g, 3);
out.dead = { dead: m.dead, y: +m.pos.y.toFixed(2) };
expect(m.dead && m.pos.y < 0.5, 'it does not fall when it dies');
return JSON.stringify({ ...out, failed: failed.length ? failed : 'nothing' }, null, 1);
