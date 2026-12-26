/**
 * Teasels: they eat and sleep and wander, wind up where you can see it and roll at what startles them, bounce and run downhill,
 * can be struck and thrown like a ball, hook on to anything woolly and are shaken off by a dodge, pay back whoever bites
 * their seat, and leave nothing behind.
 *
 *   node tools/underloom/shot.mjs --area sampler --script tools/underloom/checks/teasel.js
 */
const { pen, run, cost, V } = await import('/tools/underloom/pen.ts');
const at = (p) => import('/src/prototypes/underloom/' + p + '.ts');
const [{ spawn }, { prop }, { ignite }] = await Promise.all(['fauna/fauna', 'sim/props', 'sim/elements'].map(at));
const failed = [],
  out = {},
  hero = g.player,
  i = g.input,
  flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z),
  round = (n) => +n.toFixed(2);
const expect = (ok, what) => void (ok || failed.push(what));
const make = (p, more = {}) => spawn(g, 'teasel', p, { size: 1, ...more });
const blow = (from, e, dir, knock = 6, damage = 1) => e.hit({ kind: 'strike', damage, from, at: e.pos.clone(), dir: dir.normalize(), knock }, g);
g.cheats.god = true;

/* ---------- a day ---------- */
let s = await pen(g);
for (const [x, z] of [[4, 5], [-6, 3], [2, -7]]) prop(g, 'lint', V(x, 0.1, z));
const all = [];
for (let k = 0; k < 4; k++) all.push(await make(V(-5 + k * 3, 0.05, 0), { size: undefined }));
for (const c of all) c.needs.hunger = 0.8;
let far = 0;
const from = all.map((c) => c.pos.clone());
await run(g, 45, () => all.forEach((c, k) => (far = Math.max(far, flat(c.pos, from[k])))));
for (const c of all) Object.assign(c.needs, { tired: 1, hunger: 0, fear: 0 });
await run(g, 12, () => all.some((c) => c.asleep));
out.day = { meals: s.tally.meals, far: round(far), asleep: all.filter((c) => c.asleep).length, stuck: round(s.tally.stuck), ms: cost(g) };
expect(out.day.meals > 0, 'they do not eat');
expect(far > 2, 'they never go anywhere');
expect(out.day.asleep > 0, 'they do not sleep');
expect(s.tally.falls === 0 && s.tally.stuck < 4, 'they get stuck');
expect(out.day.ms < 0.35, 'they cost too much');

/* ---------- it rolls at you, with a warning, and hooks on; a dodge shakes it off ---------- */
s = await pen(g);
let c = await make(V(0, 0.05, 0));
const you = V(0, 0.05, 5);
let tell = 0;
hero.place(you, Math.PI);
const rode = await run(g, 30, () => {
  if (c.act === 'windup') tell = Math.max(tell, c.actTime);
  return c.act === 'stuck';
}, you);
out.lift = { tell: round(tell), rode, off: round(flat(c.pos, hero.pos)) };
expect(tell > 0.45, 'it rolls without a warning');
expect(rode && out.lift.off < 1.3, 'it does not hook on');
g.run(1);
i.press('dash');
g.run(0.05);
i.release('dash');
g.run(0.5);
out.shaken = c.act;
expect(c.act !== 'stuck', 'nothing gets it off you');

/* ---------- a ball ---------- */
s = await pen(g, {
  build: (m) => {
    for (let k = 0; k < 40; k++) m.box(-14 + k * 0.25, 0, -12, 0.25, 4 - k * 0.1, 5, { tex: 'sm-wall', uv: 8, cell: 9 });
  },
});
c = await make(V(0, 0.05, 6));
hero.place(V(-1.2, 0.05, 6), Math.PI / 2);
const hp = c.hp;
blow(hero, c, V(1, 0, 0));
const start = c.pos.clone();
await run(g, 0.5, null, V(-1.2, 0.05, 6));
expect(c.act === 'roll', 'struck, it does not roll');
await run(g, 2.5, null, V(-1.2, 0.05, 6));
out.ball = { went: round(flat(c.pos, start)), hurt: round(hp - c.hp) };
expect(out.ball.went > 7, 'struck, it does not go far');
const once = c.hp;
for (let k = 0; k < 4; k++) {
  blow(hero, c, V(k % 2 ? 1 : -1, 0, 0.3));
  await run(g, 0.5, null, V(-1.2, 0.05, 6));
}
expect(c.hp >= once, 'shut, it is still hurt by the stick');
expect(Math.abs(c.pos.x) < 20 && Math.abs(c.pos.z) < 20 && c.pos.y > -0.5, 'it left the room');
// Sent into somebody.
const nib = await spawn(g, 'nib', V(6, 0.05, 0), {});
c.pos.set(3, 0.05, 0);
blow(hero, c, V(1, 0, 0));
await run(g, 1, () => (nib.dead || nib.hp < nib.hpMax));
out.hitNib = nib.dead || nib.hp < nib.hpMax;
expect(out.hitNib, 'sent into something, it does it no harm');
c.gone = true;

/* ---------- on a Fleece, and what happens to whoever bites the Fleece ---------- */
s = await pen(g);
const fleece = await spawn(g, 'fleece', V(0, 0.05, 0), { size: 1 });
c = await make(V(3.8, 0.05, 0));
const up = await run(g, 60, () => c.act === 'stuck');
const seat = c.pos.clone().sub(fleece.pos).length();
await run(g, 5);
out.fleece = { rides: up && c.act === 'stuck', seat: round(seat), ms: cost(g) };
expect(up, 'it never gets a lift from a Fleece');
expect(seat < 2.8, 'it is not sitting on its seat');
const foe = await spawn(g, 'shuttlejaw', fleece.pos.clone().add(V(-3.4, 0.05, 0)), {});
if (c.act === 'stuck') {
  foe.strike(fleece, 'bite', 1, 1);
  g.run(0.35);
  out.fleece.paid = c.act;
  expect(c.act !== 'stuck', 'it lets its seat be bitten');
}

/* ---------- fire, death, and what is left ---------- */
s = await pen(g);
c = await make(V(0, 0.05, 0));
ignite(g, c);
await run(g, 6);
out.fire = round(c.hp / c.hpMax);
expect(c.hp < c.hpMax, 'fire does it no harm');
const d = await make(V(5, 0.05, 0));
for (let k = 0; k < 20 && !d.dead; k++) d.hit({ kind: 'burn', damage: 4, from: null, at: d.pos.clone(), dir: V(0, 1, 0), knock: 0 }, g);
await run(g, 0.5);
expect(d.dead && d.act === 'dead', 'it cannot die');
c.gone = d.gone = true;
await run(g, 0.5);
out.left = { creatures: s.creatures.length, movers: g.solids.movers.length };
expect(s.creatures.length === 0, 'something is left behind');
return { failed, ...out };
