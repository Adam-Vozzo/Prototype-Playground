/**
 * Punches, in the Press: they stamp together on the library's clock, walk between holes, never look at you, carry a rider up and throw one
 * who is aboard at the stamp, knock whoever stands against them, and a pin in the works stops one.
 *
 *   node tools/underloom/shot.mjs --room cards.press --script tools/underloom/checks/punch.js
 */
const V = g.player.pos.constructor,
  p = g.player,
  failed = [],
  out = {},
  STEP = 9 / 8,
  flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z),
  round = (n) => +n.toFixed(2);
const expect = (ok, what) => void (ok || failed.push(what));
g.cheats.god = true;
const origin = p.pos.clone();
const rest = () => new Promise((r) => setTimeout(r));
const run = async (sec, f) => {
  for (let t = 0; t < sec; t += 0.25) {
    g.run(0.25, f);
    await rest();
  }
};
const me = () => g.things.all.filter((e) => e.kind === 'punch' && !e.gone && e.home?.containsPoint(origin));
for (let i = 0; i < 40 && me().length < 4; i++) await run(0.25);
const all = me();
out.about = all.length;
if (!all.length) return { ...out, failed: 'none about' };
const away = new V(origin.x, origin.y + 30, origin.z);
const bar = () => (g.time / STEP) % 4;
/** Run until the clock says so. */
const until = (q, f) => {
  for (let i = 0; i < 700 && !(bar() >= q && bar() < q + 0.1); i++) g.run(1 / 60, f);
};

const from = all.map((c) => c.pos.clone());
let spread = 0,
  most = 0;
for (let i = 0; i < 160; i++) {
  g.run(0.25, () => p.place(away, 0));
  const lifts = all.map((c) => c.rig.lift);
  spread = Math.max(spread, Math.max(...lifts) - Math.min(...lifts));
  most = Math.max(most, ...lifts);
  if (i % 8 === 0) await rest();
}
out.dead = all.filter((c) => c.dead).length;
out.step = { apart: round(spread), most: round(most), went: all.map((c, i) => round(flat(c.pos, from[i]))), stuck: all.map((c) => round(c.stuck)), y: all.map((c) => round(c.pos.y - origin.y)) };
expect(spread < 0.05, 'they are not in step');
expect(out.step.went.filter((d) => d > 1).length >= 3, 'they do not get about');
expect(most > 0.95, 'the lid never goes up');

const c = all[0];
/* ---------- the ride ---------- */
until(3.4, () => p.place(away, 0));
const onto = () => p.place(new V(c.pos.x, c.pos.y + 1.0, c.pos.z), 0);
onto();
p.vel.set(0, 0, 0);
let high = 0;
const floor = c.pos.y;
for (let i = 0; i < 130; i++) {
  g.run(1 / 60);
  high = Math.max(high, p.pos.y - floor);
}
out.thrown = { high: round(high), lidTop: 2.7, stands: round(p.pos.y - floor) };
expect(high > 3, 'it does not throw whoever is aboard');
/* Step on low, after the lid has come down, and be taken up. */
until(3.2, () => p.place(away, 0));
onto();
const rose = [];
for (let i = 0; i < 24; i++) {
  g.run(0.25);
  rose.push(round(p.pos.y - floor));
}
out.ride = rose.join(' ');

/* ---------- not looking ---------- */
let noticed = 0;
await run(6, () => {
  const q = new V(c.pos.x + 2.5, c.pos.y, c.pos.z);
  p.place(q, 0);
  noticed += c.known.length + (c.target ? 1 : 0);
});
out.noticed = noticed;
expect(!noticed, 'it notices you');

/* ---------- against it on the beat ---------- */
let hits = 0;
const off = g.bus.on('hit', (e) => void (e.target === p && e.hit.from?.kind === 'punch' && hits++));
until(3.8, () => p.place(away, 0));
p.place(new V(c.pos.x + c.radius + p.radius + 0.05, c.pos.y + 0.02, c.pos.z), 0);
for (let i = 0; i < 40; i++) g.run(1 / 60);
out.knocked = hits;
expect(hits > 0, 'standing against it on the beat costs nothing');
off();

/* ---------- a pin in the works ---------- */
until(0.8, () => p.place(away, 0));
const was = c.hp,
  lift = c.rig.lift;
c.hit({ kind: 'pin', damage: 1, from: p, at: c.pos.clone().setY(c.pos.y + 0.5), dir: new V(0, 0, 1), knock: 0 }, g);
await run(3, () => p.place(away, 0));
out.jam = { lift: round(c.rig.lift), other: round(all[1].rig.lift), hp: round(was - c.hp) };
expect(Math.abs(c.rig.lift - lift) < 0.05 && Math.abs(c.rig.lift - all[1].rig.lift) > 0.05 || Math.abs(c.rig.lift - lift) < 0.05, 'a pin does not stop it');
await run(9, () => p.place(away, 0));
expect(Math.abs(c.rig.lift - all[1].rig.lift) < 0.05, 'it does not get back into step');
return { ...out, failed: failed.join('; ') || 'nothing' };
