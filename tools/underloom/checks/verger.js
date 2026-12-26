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

/* ---------- the first sight of one ---------- */
// Each is busy with its glass until somebody has had a good look: stand by each in turn, behind it, and see that out.
const near0 = (c) => () => new V(c.pos.x - Math.sin(c.yaw) * 6, c.pos.y + 0.05, c.pos.z - Math.cos(c.yaw) * 6);
await hold(1, near0(all[0]));
out.first = all[0].act;
expect(out.first === 'polish', 'the first sight of one is not from behind, busy: ' + out.first);
for (const c of all) await hold(8, near0(c));

/* ---------- the round ---------- */
const angle = (c) => Math.atan2(c.pos.x - mid.x, c.pos.z - mid.z),
  swept = all.map(() => 0),
  was = all.map(angle),
  doing = new Set();
await hold(30, far, null, () =>
  all.forEach((c, i) => {
    const a = angle(c);
    swept[i] += Math.atan2(Math.sin(a - was[i]), Math.cos(a - was[i]));
    was[i] = a;
    doing.add(c.doing);
  }),
);
out.round = { turns: swept.map((s) => round(s / (Math.PI * 2))), doing: [...doing], stuck: all.map((c) => round(c.stuck)), y: all.map((c) => round(c.pos.y)) };
expect(swept.filter((s) => s > 0.5).length >= 3 && swept.filter((s) => s < -0.5).length === 0, 'they do not go round, all one way');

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

/* Seen or not. One Verger is held still, looking along the west runner, and the hero is put on the room's own floor and left to the game. */
const { shows } = await import('/src/prototypes/underloom/fauna/verger.ts');
const room = g.world.here;
/** Stand it at (x, z) looking south, the hero `d` metres in front and `aside` to one side; crouched or not; three seconds. */
const trial = async (x, z, d, aside, low) => {
  await calm();
  const post = room.p(x, 0.05, z),
    stand = room.p(x + aside, 0.1, z + d),
    pin = () => {
      c.pos.copy(post);
      c.vel.set(0, 0, 0);
      c.yaw = 0;
      c.look = null;
    };
  pin();
  p.place(stand, Math.PI);
  g.input.press('crouch', low);
  let seen = false;
  const most = [];
  await hold(3, null, pin, () => {
    seen ||= c.doing === 'pointing at somebody';
    most.push(shows(p));
  });
  const got = { seen, shows: round(Math.max(...most)), floor: p.groundSurface, crouch: p.crouch };
  g.input.press('crouch', false);
  await hold(14, far);
  return got;
};
// On the felt of the runner at the west side (x -16.7, z 4 to 13.4), and the same spot standing up.
out.felt = await trial(-16.7, 6, 4.5, 0, true);
out.standing = await trial(-16.7, 6, 4.5, 0, false);
expect(out.felt.floor === 'cloth' && out.felt.crouch, 'the runner is not felt underfoot: ' + out.felt.floor);
expect(!out.felt.seen, 'crouched on felt and seen all the same');
expect(out.standing.seen, 'standing on the runner in its light and not seen');
// Dark: the same distance, but to one side of the beam.
out.dark = await trial(-16.7, 6, 3, 4, false);
out.lit = await trial(-16.7, 6, 5, 0, false);
expect(!out.dark.seen, 'seen out of its light');
expect(out.lit.seen, 'not seen in its light');
// It gives up once you are gone.
out.gaveUp = c.doing;
expect(c.doing !== 'pointing at somebody', 'it never gives up');

/* ---------- it fetches a Beadle ---------- */
const { spawn } = await import('/src/prototypes/underloom/fauna/fauna.ts');
const beadle = await spawn(g, 'beadle', room.p(14, 0.1, 6), {});
beadle.stun(999);
await calm();
const lit = room.p(-16.7, 0.1, 11);
const post = room.p(-16.7, 0.05, 6);
await hold(4, () => lit, () => (c.pos.copy(post), (c.yaw = 0)));
out.beadle = { thinks: round(beadle.opinions.get(p.id) ?? 0), told: beadle.senses.ghosts.has(p.id) };
expect(out.beadle.told && out.beadle.thinks < -0.3, 'no Beadle hears of it');
beadle.gone = true;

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
expect(c.interact.label === 'Give the lamp back', 'it is not on loan');
expect(p.visibility > 0.55, 'carrying a light does not make you plain to see');
// Stand and let it find you.
await hold(30, () => q, null, () => {});
out.lamp.back = c.interact.label;
expect(c.interact.label === 'Borrow the lamp', 'it never gets its head back');
return { ...out, failed: failed.join('; ') || 'nothing' };
