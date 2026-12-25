/**
 * A Scald goes up while it is hot, comes down, rains and fills itself again; bears somebody for two seconds and then throws them; puts out
 * what burns under it; and leaves nothing.
 *   node tools/underloom/shot.mjs --area sampler --script tools/underloom/checks/scald.js     (`failed` should say 'nothing')
 */
const { pen, run, V, cost, leftover } = await import('/tools/underloom/pen.ts');
const { spawn } = await import('/src/prototypes/underloom/fauna/fauna.ts');
const { prop } = await import('/src/prototypes/underloom/sim/props.ts');
const failed = [],
  out = {},
  expect = (ok, what) => void (ok || failed.push(what));

let s = await pen(g, { high: 14, half: 12 });
let bare = new Set(g.scene.children);
const movers = g.solids.movers.length;
const a = await spawn(g, 'scald', V(3, 1, 1));
s.tally.ms = s.tally.steps = 0;
let high = 0,
  rained = 0,
  flat = 0,
  again = 0;
await run(g, 130, (t) => {
  high = Math.max(high, a.pos.y);
  if (a.act === 'rain') rained ||= t;
  if (rained && a.grounded && a.rig.air < 0.1) flat ||= t;
  if (flat && a.pos.y > 1.5) again ||= t;
  return again > 0;
});
Object.assign(out, { high: +high.toFixed(1), rained, flat, again, cost: cost(g) });
expect(high > 2.5, 'does not rise');
expect(rained, 'never rains');
expect(flat, 'never comes down');
expect(again, 'does not fill itself again');
expect(out.cost < 0.35, `costs ${out.cost} ms`);

// Two seconds, and then up.
const p = g.player;
const ride = async (stay) => {
  const c = await spawn(g, 'scald', V(-5, 3, 0));
  g.run(0.1);
  c.rig.air = 1;
  p.hp = p.hpMax;
  p.place(c.rig.rider.getWorldPosition(V(0, 0, 0)).add(V(0, 0.12, 0)), 0);
  let t = 0,
    top = 0;
  while (t < stay && !c.gone) (g.run(0.05), (t += 0.05));
  if (!c.gone) p.place(V(9, 0, 9), 0);
  for (let k = 0; k < 40; k++) (g.run(0.05), (top = Math.max(top, p.pos.y)));
  return { t: +t.toFixed(2), burst: c.gone, lost: p.hpMax - p.hp, top: +top.toFixed(1), c };
};
const brave = await ride(4),
  quick = await ride(1.2);
Object.assign(out, { brave: { ...brave, c: 0 }, quick: { ...quick, c: 0 } });
expect(brave.burst && brave.t > 1.7 && brave.t < 2.6, `bore somebody for ${brave.t} s`);
expect(brave.lost === 1, `cost ${brave.lost} stitches`);
expect(brave.top > 4.5, `threw them only to ${brave.top} m`);
expect(!quick.burst && !quick.lost, 'does not get over it when they get off in time');
quick.c.gone = true;

// In a draught it is a lift.
const blow = g.mason.zone('updraft', 6, 0.3, 0, 4, 11, 4, { force: 40 });
const up = await spawn(g, 'scald', V(6, 1, 0));
g.run(0.1);
up.rig.air = 1;
p.hp = p.hpMax;
p.place(up.rig.rider.getWorldPosition(V(0, 0, 0)).add(V(0, 0.12, 0)), 0);
let lift = 0;
for (let k = 0; k < 44 && !up.gone; k++) (g.run(0.05), (lift = Math.max(lift, p.pos.y)));
out.lift = +lift.toFixed(1);
expect(lift > 7, `lifts somebody only to ${lift.toFixed(1)} m in a draught`);
blow.on = false;
up.gone = true;
p.place(V(9, 0, 9), 0);
g.run(2);

// Over a fire.
const b = prop(g, 'brazier', V(0, 0, 0), {}),
  over = await spawn(g, 'scald', V(0, 2.6, 0));
g.run(0.4);
expect(b.matter.heat === 1, 'the brazier was not lit');
over.hit({ kind: 'pin', damage: 1, from: p, at: over.pos.clone(), dir: V(0, 0, -1), knock: 1 }, g);
g.run(0.35);
expect(!over.gone, 'no warning');
g.run(1);
expect(over.gone, 'does not burst when pinned');
expect(b.matter.heat < 1, 'the fire is still going');

// Nothing left of any of them.
b.gone = a.gone = true;
g.run(1);
await run(g, 150, () => !leftover(g, bare).length); // its puddles take a while
out.left = leftover(g, bare);
expect(!out.left.length, 'something of it is left');
expect(g.solids.movers.length === movers, 'its top is still there');
out.failed = failed.length ? failed : 'nothing';
return out;
