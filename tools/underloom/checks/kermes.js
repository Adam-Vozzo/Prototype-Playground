/**
 * Kermes sit still for as long as they are watched and move along when they are not; knocked or thrown, they swell, pop, leave dinner, wet what is
 * near and call by smell; and nothing of them is left.
 *   node tools/underloom/shot.mjs --area sampler --script tools/underloom/checks/kermes.js     (`failed` should say 'nothing')
 */
const { pen, run, V, cost, leftover } = await import('/tools/underloom/pen.ts');
const { spawn } = await import('/src/prototypes/underloom/fauna/fauna.ts');
const failed = [],
  out = {},
  expect = (ok, what) => void (ok || failed.push(what));
const s = await pen(g, { high: 9, half: 14 }),
  bare = new Set(g.scene.children),
  p = g.player,
  smells = [];
g.bus.on('noise', (n) => n.kind === 'smell' && smells.push(+n.radius));
const all = [];
for (let k = 0; k < 6; k++) all.push(await spawn(g, 'kermes', V(-4 + k * 1.6, 0.05, -4)));
g.run(1);
const at = () => all.map((c) => c.pos.clone()),
  moved = (was) => all.reduce((n, c, i) => n + (c.pos.distanceTo(was[i]) > 0.25), 0);
// The camera is what looks.
const { camera } = g,
  look = (to) => (camera.position.copy(p.pos).add(V(0, 2, 0)), camera.lookAt(to), camera.updateMatrixWorld());
s.tally.ms = s.tally.steps = 0;
p.place(V(0, 0, 5), Math.PI);
const seen = at();
for (let k = 0; k < 400; k++) (look(V(0, 0, -4)), g.run(1 / 20, () => look(V(0, 0, -4))));
out.watched = moved(seen);
p.place(V(0, 0, 5), 0);
const unseen = at();
for (let k = 0; k < 900; k++) g.run(1 / 20, () => look(V(0, 1, 40)));
out.unwatched = moved(unseen);
out.cost = cost(g);
expect(out.watched <= 1, `${out.watched} moved while they were being watched`);
expect(out.unwatched >= 3, `only ${out.unwatched} of 6 moved while nobody looked`);
expect(out.cost < 0.1, `costs ${out.cost} ms`);

// Knocked.
const [a, b, c] = all;
a.hit({ kind: 'strike', damage: 1, from: p, at: a.pos.clone(), dir: V(1, 0, 0), knock: 2 }, g);
g.run(0.2);
expect(!a.dead && a.act === 'swell', 'does not swell first');
g.run(0.7);
out.popped = { dead: a.dead, food: a.nourish, eat: a.interact?.label, smells: [...smells] };
expect(a.dead && a.nourish === 1 && !!a.interact, 'leaves no dinner');
expect(smells.length === 1 && smells[0] >= 25, 'smells of nothing');
// Thrown: at somebody who eats them, for choice.
const gone = V(0, 0, 9);
b.hands = { who: p, when: g.time };
b.pos.set(0, 1.2, 0);
b.wasHeld = true;
b.vel.set(9, 4, 0);
let where = null;
for (let k = 0; k < 60 && !b.dead; k++) (g.run(1 / 20), (where = b.pos.clone()));
out.thrown = { dead: b.dead, far: +where.x.toFixed(1) };
expect(b.dead && where.x > 3, 'can be thrown without popping');
// Put down gently it is as it was.
c.hands = { who: p, when: g.time };
c.pos.set(4, 0.3, 4);
c.wasHeld = true;
c.vel.set(0.5, 0, 0);
g.run(2);
expect(!c.dead, 'pops when it is put down');
const before = p.hp;
a.interact.use(g);
out.fed = p.hp - before;
for (const k of all) k.gone = true;
await run(g, 12, () => !leftover(g, bare).length, gone);
out.left = leftover(g, bare);
expect(!out.left.length, 'something of them is left');
out.failed = failed.length ? failed : 'nothing';
return out;
