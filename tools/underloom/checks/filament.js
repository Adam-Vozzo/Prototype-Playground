/**
 * Filaments go from metal to metal, say so 0.45 s before, hit whoever is still there and nobody who has walked off, go to earth down a planted pin,
 * run up whatever they are struck with, go where they are sent if that is done just as they pull in, and leave nothing, not even their light.
 *   node tools/underloom/shot.mjs --area sampler --script tools/underloom/checks/filament.js     (`failed` should say 'nothing')
 */
const { pen, run, V, cost, leftover } = await import('/tools/underloom/pen.ts');
const { spawn } = await import('/src/prototypes/underloom/fauna/fauna.ts');
const failed = [],
  out = {},
  expect = (ok, what) => void (ok || failed.push(what));
const s = await pen(g, { high: 14, half: 18 }),
  bare = new Set(g.scene.children),
  lamps = g.light.lamps.length,
  p = g.player,
  far = V(15, 0, 15);
const metal = (at, tags = []) => {
  const e = { id: Math.random(), kind: 'pole', pos: at.clone(), vel: V(0, 0, 0), yaw: 0, radius: 0.2, height: 1.4, tags: new Set(tags), node: new p.node.constructor(), matter: { wet: 0, heat: 0, charge: 0, snared: 0 }, traits: { conductive: true }, shocks: 0, update() {}, hit(h) { if (h.kind === 'shock') this.shocks++; return 'hurt'; }, dispose() {} };
  return g.things.add(e);
};
const one = metal(V(-6, 0, 0)),
  two = metal(V(3, 0, -5));
const a = await spawn(g, 'filament', V(-2, 2, 0));
p.place(far, 0);
let tell = 0,
  longest = 0;
s.tally.ms = s.tally.steps = 0;
for (let k = 0; k < 1200; k++) {
  g.run(1 / 20);
  if (p.pos.distanceTo(far) > 0.4) p.place(far, 0);
  tell = a.act === 'windup' ? tell + 0.05 : 0;
  longest = Math.max(longest, tell);
}
Object.assign(out, { one: one.shocks, two: two.shocks, tell: +longest.toFixed(2), cost: cost(g) });
expect(one.shocks && two.shocks, 'does not go from one bit of metal to the other');
expect(longest >= 0.45, `only ${longest.toFixed(2)} s of warning`);
expect(out.cost < 0.35, `costs ${out.cost} ms`);
one.gone = two.gone = true;

// Somebody. Standing there costs a stitch; walking off when it pulls in does not.
const meet = async (walks) => {
  let hurt = 0,
    jumps = 0;
  for (let n = 0; n < 3; n++) {
    p.hp = p.hpMax;
    const f = await spawn(g, 'filament', V(-1.5 + n, 1.4, 4.2)),
      at = V(0, 0, 0);
    p.place(at, 0);
    let was = '';
    for (let k = 0; k < 500; k++) {
      g.run(1 / 30, () => {
        if (walks && f.act === 'windup') p.pos.x += 3.4 / 60;
        else if (!walks && p.pos.distanceTo(at) > 0.3) p.place(at, 0);
      });
      if (f.act === 'strike' && was !== 'strike') jumps++;
      was = f.act;
      if (jumps > n && was !== 'strike') break;
    }
    hurt += p.hpMax - p.hp;
    f.gone = true;
    g.run(0.1);
  }
  return { hurt, jumps };
};
a.gone = true;
g.run(0.2);
out.stands = await meet(false);
out.walks = await meet(true);
expect(out.stands.jumps >= 3 && out.stands.hurt === out.stands.jumps, 'does not cost one stitch a time');
expect(out.walks.jumps >= 2 && !out.walks.hurt, 'hits somebody who has walked away');

// A pin in the ground.
p.place(far, 0);
p.hp = p.hpMax;
const pin = metal(V(0, 0, 0), ['pin', 'anchor']),
  b = await spawn(g, 'filament', V(-6, 2, 3));
let took = 0;
for (; took < 25 && !b.dead; took += 0.1) (g.run(0.1), p.pos.distanceTo(far) > 0.4 && p.place(far, 0));
out.earth = { took: +took.toFixed(1), dead: b.dead, charge: pin.shocks };
expect(b.dead && took < 20, 'does not go to earth');
pin.gone = true;
// The other end of the Crook.
const c = await spawn(g, 'filament', V(15, 1, 13.6));
g.run(0.1);
c.hit({ kind: 'strike', damage: 2, from: p, at: c.pos.clone(), dir: V(0, 0, -1), knock: 2 }, g);
g.run(0.6);
out.struck = { dead: c.dead, cost: p.hpMax - p.hp };
expect(c.dead && out.struck.cost === 1, 'can be hit for nothing');
// Unless it is hit as it pulls in: then somebody else gets it.
p.hp = p.hpMax;
p.place(V(0, 0, 0), 0);
g.run(1);
const d = await spawn(g, 'filament', V(0, 1.2, 3)),
  foe = await spawn(g, 'snips', V(0, 0, 9), { mood: 'asleep' }),
  whole = foe.hp;
for (let k = 0; k < 400 && !(d.act === 'windup' && d.actTime > 0.3); k++) g.run(1 / 30, () => p.pos.length() > 0.3 && p.place(V(0, 0, 0), 0));
foe.pos.set(d.pos.x * 2.4, 0, d.pos.z * 2.4 + 1);
const way = foe.pos.clone().sub(d.pos).setY(0).normalize();
out.pulled = d.act;
d.hit({ kind: 'strike', damage: 5, from: p, at: d.pos.clone(), dir: way, knock: 3 }, g);
g.run(1.2);
out.sent = { alive: !d.dead, foe: whole - foe.hp, hero: p.hpMax - p.hp };
expect(out.sent.foe > 0 && !out.sent.hero && !d.dead, 'does not go where it is sent');
d.gone = foe.gone = true;

await run(g, 12, () => !leftover(g, bare).length, far);
out.left = leftover(g, bare);
expect(!out.left.length, 'something of them is left');
expect(g.light.lamps.length === lamps, 'its light is still on');
out.failed = failed.length ? failed : 'nothing';
return out;
