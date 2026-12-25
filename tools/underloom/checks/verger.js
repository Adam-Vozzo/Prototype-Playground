/**
 * Vergers, in their own cloister: four of them go one way round; they see and do not hear; dark and felt hide you; seen, one tuts, follows
 * and raps; the lamp can be taken from behind, goes with you and is got back.
 *
 *   node tools/underloom/shot.mjs --room harness.vergers --script tools/underloom/checks/verger.js
 */
const V = g.player.pos.constructor,
  p = g.player,
  failed = [],
  out = {},
  flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z),
  round = (n) => +n.toFixed(2);
const expect = (ok, what) => void (ok || failed.push(what));
g.cheats.god = true;
const origin = p.pos.clone();
const me = () => g.things.all.filter((e) => e.kind === 'verger' && !e.gone && e.home?.containsPoint(origin));
const rest = () => new Promise((r) => setTimeout(r));
/** Run, with the hero held where `at` says. */
const hold = async (sec, at, more, each) => {
  for (let t = 0; t < sec; t += 0.25) {
    g.run(0.25, () => {
      if (at) p.place(at(), p.yaw);
      more?.();
    });
    each?.(t);
    await rest();
  }
};
for (let i = 0; i < 40 && me().length < 4; i++) await hold(0.25);
const all = me();
out.about = all.length;
expect(all.length >= 4, 'fewer than four of them');
if (!all.length) return { ...out, failed };
const mid = all[0].haunts.reduce((m, q) => m.add(q), new V()).divideScalar(all[0].haunts.length);
const far = () => new V(mid.x, mid.y + 40, mid.z);

/* ---------- the round ---------- */
const angle = (c) => Math.atan2(c.pos.x - mid.x, c.pos.z - mid.z),
  swept = all.map(() => 0),
  was = all.map(angle),
  doing = new Set();
await hold(70, far, null, () =>
  all.forEach((c, i) => {
    const a = angle(c);
    swept[i] += Math.atan2(Math.sin(a - was[i]), Math.cos(a - was[i]));
    was[i] = a;
    doing.add(c.doing);
  }),
);
out.round = { turns: swept.map((s) => round(s / (Math.PI * 2))), doing: [...doing], stuck: all.map((c) => round(c.stuck)), y: all.map((c) => round(c.pos.y)) };
expect(swept.filter((s) => s > 0.7).length >= 3 && swept.filter((s) => s < -0.7).length === 0, 'they do not go round, all one way');

/* ---------- sight and hearing ---------- */
const c = all[0];
for (const o of all.slice(1)) o.stun(999);
const spot = new V(c.pos.x, c.pos.y, c.pos.z);
const ahead = (d) => () => new V(c.pos.x + Math.sin(c.gaze) * d, c.pos.y + 0.05, c.pos.z + Math.cos(c.gaze) * d);
const behind = (d) => () => new V(c.pos.x - Math.sin(c.yaw) * d, c.pos.y + 0.05, c.pos.z - Math.cos(c.yaw) * d);
const calm = async () => {
  c.opinions.clear();
  await hold(10, far);
};
await calm();
// Shouting behind it.
const b = behind(3)();
await hold(3, () => b, () => g.bus.emit('noise', { at: p.pos.clone(), radius: 20, source: p, kind: 'shout' }));
out.deaf = c.doing;
expect(!/look|point/.test(c.doing), 'it hears you');
// Standing in the light.
await calm();
let seen = -1,
  red = 0,
  front = ahead(4)();
const began = g.time;
await hold(6, () => front, null, () => {
  if (seen < 0 && c.doing === 'pointing at somebody') seen = g.time - began;
  red = Math.max(red, c.rig.lamp ? 1 : 0);
});
out.seen = { after: round(seen), shows: round(p.visibility) };
expect(seen >= 0 && seen < 3, 'it does not see you in its own light');
// Walk off: it gives up.
await hold(14, far);
out.gaveUp = c.doing;
expect(c.doing !== 'pointing at somebody', 'it never gives up');
// Crouched on felt, in front of it.
await calm();
front = ahead(5)();
let worst = 0;
await hold(3, () => front, () => ((p.crouch = true), (p.groundSurface = 'cloth'), (p.grounded = true)), () => (worst = Math.max(worst, c.doing === 'pointing at somebody' ? 1 : 0)));
out.felt = { shows: round(p.visibility), seen: !!worst };
p.crouch = false;

/* ---------- the rap ---------- */
await calm();
let hits = 0;
const off = g.bus.on('hit', (e) => void (e.target === p && e.hit.from === c && hits++));
let spot2 = ahead(3)();
await hold(3, () => spot2);
const near = () => new V(c.pos.x + Math.sin(c.yaw) * 1.1, c.pos.y + 0.05, c.pos.z + Math.cos(c.yaw) * 1.1);
await hold(8, near);
out.rap = hits;
expect(hits > 0, 'it never raps');
off();

/* ---------- the lamp ---------- */
await calm();
const at = behind(1.1)();
await hold(0.5, () => at);
const offered = c.interact.ready();
expect(offered, 'the lamp is not offered from behind: ' + c.doing);
c.interact.use(g);
await hold(1, () => at);
const lamp = c.rig.lamp.getWorldPosition(new V());
out.lamp = { offered, label: c.interact.label, fromHero: round(lamp.distanceTo(p.pos)), doing: c.doing, act: c.act };
expect(lamp.distanceTo(p.pos) < 1.5, 'the lamp does not come with you');
let q = new V(at.x, at.y, at.z);
await hold(2, () => q);
out.lamp.litBy = round(p.visibility);
// Stand and let it find you.
await hold(30, () => q, null, () => {});
out.lamp.back = c.interact.label;
expect(c.interact.label === 'Borrow the lamp', 'it never gets its head back');
return { ...out, failed: failed.join('; ') || 'nothing' };
