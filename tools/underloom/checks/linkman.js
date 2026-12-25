/**
 * Linkmen: one lights you to its larder at the speed you walk and lays no hand on you on the way, strikes when you are there after a warning you can
 * step out of, is nothing but washing under any other light, fetches its own supper, and leaves nothing behind.
 *
 *   node tools/underloom/shot.mjs --area sampler --script tools/underloom/checks/linkman.js
 */
const { pen, run, cost, V } = await import('/tools/underloom/pen.ts');
const { spawn } = await import('/src/prototypes/underloom/fauna/fauna.ts');
const failed = [],
  out = {},
  hero = g.player,
  flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const expect = (ok, what) => void (ok || failed.push(what));
const make = async (p, more = {}) => {
  const c = await spawn(g, 'linkman', p, { den: V(0, 0, -12), name: 'L' + Math.random().toFixed(3), ...more });
  c.needs.tired = 0;
  c.needs.hunger = 0.2;
  return c;
};
g.cheats.god = true;
let hits = 0;
const off = g.bus.on('hit', (e) => void (e.target === hero && hits++));
/** Walk the hero for a while, keeping it to a real clock. */
const you = V(0, 0.1, 10);
let clock = -1;
const walk = async (sec, vz = 0, each) => {
  clock = g.time;
  g.run(sec, () => {
    const dt = Math.min(0.1, g.time - clock);
    clock = g.time;
    you.z += vz * dt;
    hero.place(you, Math.PI);
    hero.vel.set(0, 0, vz);
    each?.(dt);
  });
  if (sec > 1) await new Promise((r) => setTimeout(r));
};

/* ---------- lighting somebody the way ---------- */
let s = await pen(g, { half: 18 });
let c = await make(V(2, 0, 3));
await walk(7);
expect(c.target === hero && c.doing === 'waiting for somebody', 'it does not come and offer');
expect(flat(c.pos, you) > 3 && flat(c.pos, you) < 7, 'it stands in the wrong place');
const gaps = [],
  costs = [];
// The same work ten times over, and the quickest of them: whatever else this machine is busy with can only add to it.
for (let i = 0; i < 10; i++) {
  s.tally.ms = s.tally.steps = 0;
  await walk(0.5, -1.6, () => gaps.push(flat(c.pos, you)));
  costs.push(cost(g));
}
out.lead = { near: +Math.min(...gaps).toFixed(1), far: +Math.max(...gaps).toFixed(1), ms: Math.min(...costs), worst: Math.max(...costs), hits };
expect(out.lead.near > 2.2 && out.lead.far < 6.5, 'it does not keep its distance');
expect(!hits && c.pos.z < you.z, 'it is not on the way, or not civil');
await walk(4);
expect(Math.hypot(c.vel.x, c.vel.z) < 0.2, 'it does not stop when you stop');
expect(out.lead.ms < 0.35, 'it costs too much');

/* ---------- where the others are ---------- */
await walk(8, -1.6, () => void (you.z = Math.max(you.z, -10.4)));
let tell = 0,
  struck = -1;
for (let i = 0; i < 60 && struck < 0; i++)
  await walk(0.1, 0, (dt) => {
    if (c.act === 'windup') tell += dt;
    if (c.act === 'reap' || c.act === 'recover') struck = hits;
  });
await walk(0.4);
out.reap = { tell: +tell.toFixed(2), hits };
expect(struck >= 0, 'it never strikes where it wanted you');
expect(hits === 1, 'a blow at somebody who stands still does not land once');
await walk(3);
expect(c.doing === 'gone, for the moment', 'it does not go off into the dark afterwards');
// The same, and this time you step aside when all of it has gone up.
for (let i = 0; i < 260 && c.act !== 'windup'; i++) await walk(0.1);
const before = hits;
tell = 0;
await walk(0.62, 0, (dt) => void (tell += dt));
you.x += 2;
await walk(0.7);
expect(c.act === 'recover' && hits === before, 'you cannot step out of the way of it');
you.x = 0;

/* ---------- a second light ---------- */
s = await pen(g, { half: 18 });
you.set(0, 0.1, 6);
c = await make(V(1, 0, 0));
await walk(5);
const blow = () => {
  const was = c.hp;
  c.hit({ kind: 'strike', damage: 2, from: null, at: c.pos.clone().setY(0.2), dir: V(0, 0, -1), knock: 0 }, g);
  return was - c.hp;
};
const up = blow(),
  lamp = Object.assign(g.light.lamp(V(c.pos.x + 2, 1.2, c.pos.z + 1), 0xff9446, 7, 1), { live: true });
await walk(1);
expect(c.act === 'undone' && c.menace === 0, 'a second light does not undo it');
const down = blow();
out.light = { up: +up.toFixed(2), down: +down.toFixed(2) };
expect(down > up * 3, 'it is no easier to break when it is folded up');
await walk(3);
expect(c.act === 'undone', 'it gets up while it can be seen');
g.light.lamps.splice(g.light.lamps.indexOf(lamp), 1);
await walk(6);
expect(c.act !== 'undone' && c.act !== 'rise', 'it does not get up again in the dark');

/* ---------- supper, and the end of it ---------- */
s = await pen(g, { half: 12 });
hero.place(V(0, 0, 400));
const lamps = g.light.lamps.length,
  things = g.things.all.length;
c = await make(V(0, 0, 4), { den: V(0, 0, -8) });
c.needs.hunger = 0.95;
const nib = await spawn(g, 'nib', V(2, 0, 7), { mood: 'asleep' });
const did = new Set();
await run(g, 40, () => void did.add(c.act));
out.supper = { acts: [...did].join(' '), eaten: nib.gone };
expect(did.has('sneak') && did.has('haul') && nib.gone, 'it does not fetch its supper home');
c.hit({ kind: 'strike', damage: 999, from: null, at: c.pos.clone().setY(0.5), dir: V(0, 0, -1), knock: 2 }, g);
await run(g, 1);
expect(c.dead && c.act === 'dead', 'it does not die');
expect(s.tally.falls === 0 && s.tally.stuck < 8, 'it gets stuck');
c.gone = true;
await run(g, 0.5);
expect(g.light.lamps.length === lamps, 'its lamp is still there');
out.left = g.things.all.slice(things).map((e) => e.kind + (e.gone ? ' gone' : ''));
off();
hero.place(V(0, 0.1, 0));
return { ...out, failed: failed.join('; ') || 'nothing' };
