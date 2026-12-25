/**
 * The Chorister, in an empty pen: startled, it gives fair warning and rings its own note, once; five of them have the
 * whole scale; a bird in the hand holds its breath until it is let go; with '#provost' done they sing the tune in time;
 * it can be killed, and nothing of it is left. Under a minute.
 *
 *   node tools/underloom/shot.mjs --area sampler --script tools/underloom/checks/chorister.js
 */
const { pen, run, V, cost } = await import('/tools/underloom/pen.ts');
const { spawn } = await import('/src/prototypes/underloom/fauna/fauna.ts');
const failed = [],
  out = {};
const expect = (ok, what) => void (ok || failed.push(what));
const { player, save } = g;
delete save.flags['#provost'];
const rung = [];
const deaf = g.bus.on('bell', (b) => rung.push({ t: g.time, pitch: +b.pitch.toFixed(2), who: b.source }));

let s = await pen(g, { high: 8, half: 12, build: (m) => m.box(0, 0, 0, 5, 1, 0.8, { tex: 'sm-wall', uv: 8, cell: 9 }) });
const bare = new Set(g.scene.children);
const perches = [0, 1, 2, 3, 4, 5, 6, 7, 8].map((k) => V(-1.8 + k * 0.45, 1, 0));
const flock = [];
for (let k = 0; k < 5; k++) flock.push(await spawn(g, 'chorister', V(-4 + k * 2, 2.5, 3), { perches }));
const seen = new Set();
let sat = 0;
s.tally.ms = s.tally.steps = 0;
await run(g, 60, (t) => {
  flock.forEach((c) => seen.add(c.doing));
  if (t > 8) sat += flock.filter((c) => c.grounded).length / 5 / (52 * 4);
});
out.quiet = { rang: rung.length, sat: +sat.toFixed(2), doing: [...seen], msAStep: cost(g) };
expect(!rung.length, 'they sing without being startled');
expect(sat > 0.6, 'they do not sit still');
expect(seen.size >= 3, 'they only ever do one thing');
expect(cost(g) < 0.1, 'too dear');

// A bang. Each says its note once, low to high.
await run(g, 20, () => flock.every((c) => c.grounded && c.act !== 'swell'));
const t0 = g.time;
let first = 0;
g.bus.emit('noise', { at: V(0, 1, 0), radius: 40, source: null, kind: 'thud' });
g.run(4, () => (first ||= rung.length ? g.time : 0));
out.bang = { notes: rung.map((r) => r.pitch), warning: +(first - t0).toFixed(2) };
expect(new Set(rung.map((r) => r.pitch)).size === 5, 'five birds are not the whole scale');
expect(rung.length === 5, 'somebody sang twice, or not at all');
expect(out.bang.notes.every((p, i, a) => !i || p >= a[i - 1]), 'it does not go up the scale');
expect(first - t0 > 0.45, 'it gives too little warning');

// Picked up, it keeps it in; put down, it doesn't.
await run(g, 12);
rung.length = 0;
const bird = flock[2];
player.place(bird.pos.clone().add(V(0, 0, 0.8)), Math.PI);
for (let t = 0; t < 4; t += 0.1) {
  bird.carriedBy = player;
  bird.pos.copy(player.pos).setY(player.pos.y + 1);
  g.run(0.1);
}
const kept = rung.filter((r) => r.who === bird).length;
bird.carriedBy = null;
g.run(2.5);
out.hand = { kept, after: rung.filter((r) => r.who === bird).length };
expect(!kept, 'it sings while it is held');
expect(out.hand.after === 1, 'it does not sing when it is let go');

// The rule is lifted.
rung.length = 0;
save.flags['#provost'] = 1;
await run(g, 60);
const gaps = rung.slice(1).map((r, i) => (r.t - rung[i].t) / 0.42);
out.choir = { notes: rung.length, kinds: new Set(rung.map((r) => r.pitch)).size, offBeat: +(gaps.reduce((a, b) => a + Math.abs(b - Math.round(b)), 0) / gaps.length).toFixed(2) };
delete save.flags['#provost'];
expect(rung.length > 25 && out.choir.kinds === 5, 'they do not sing together');
expect(out.choir.offBeat < 0.1, 'they do not keep time');

// It dies like anything else, and goes.
const c = flock[0];
c.hit({ kind: 'strike', damage: 99, from: null, at: c.pos.clone(), dir: V(0, 1, 0), knock: 0 }, g);
await run(g, 3);
out.dead = { dead: c.dead, y: +c.pos.y.toFixed(2), food: c.nourish };
expect(c.dead && c.grounded, 'it does not fall when it dies');
for (const o of [...s.creatures]) o.gone = true;
g.run(0.2);
out.left = { creatures: s.creatures.length, inScene: g.scene.children.filter((o) => !bare.has(o) && o.type !== 'Object3D').map((o) => o.name || o.type + ' ' + (o.children.length || o.geometry?.type)) };
expect(!s.creatures.length && !out.left.inScene.length, 'something of them is left');
deaf?.();
return JSON.stringify({ ...out, failed: failed.length ? failed : 'nothing' }, null, 1);
