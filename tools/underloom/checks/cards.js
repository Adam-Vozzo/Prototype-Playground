/**
 * The machines of the Cards, by the real hero: up the drawers of the Index, over the laid light, through the stamps, down the slide; before the
 * Reader and after.
 *
 *   node tools/underloom/shot.mjs --room cards.index --script tools/underloom/checks/cards.js            --query "only=drawers,light" for some of it
 */
const q = new URLSearchParams(location.hash.split('?')[1]),
  only = (q.get('only') ?? '').split(',').filter(Boolean),
  after = !!q.get('after');
const d = await drive({ stitches: 'running', events: after ? ['reader'] : [], tell: !!q.get('tell') }),
  { g, p, w } = d,
  { own, floorAt } = await import('/tools/underloom/ways/cards.js'),
  { SQUARES } = await import('/src/prototypes/underloom/world/regions/cards/works.ts'),
  { DRAWERS } = await import('/src/prototypes/underloom/world/regions/cards/drum.ts'),
  out = {};
const does = (name) => !only.length || only.includes(name),
  spot = () => own(d, p.pos).toArray().map((n) => +n.toFixed(1));
/** One of them by itself: if it breaks, the rest still say what they found. */
const part = async (name, f) => {
  if (does(name)) await f().catch((e) => (out[name] = `broke: ${e.message}`));
};
/** From one moving floor to the next, each when it is there. */
async function hops(points, r, falls = 6) {
  let i = 0;
  const lost = [];
  for (; i < points.length && lost.length < falls; ) {
    const at = points[i],
      goal = w.here.p(...at);
    if (!(await d.until(() => floorAt(d, at, r), 14))) return `no ${i} to stand on`;
    // One that has just come lasts longest.
    if (i === 0) await d.until(() => !floorAt(d, at, r), 12), await d.until(() => floorAt(d, at, r), 14);
    d.press('jump');
    const t0 = d.time;
    const got = await d.until(() => {
      d.lean(goal, 1);
      if (d.time - t0 > 0.45) d.press('jump', p.move === 'ledge' && d.time % 0.4 < 0.2);
      return p.grounded && d.time - t0 > 0.3 && Math.abs(p.pos.y - goal.y) < 0.6 && Math.hypot(goal.x - p.pos.x, goal.z - p.pos.z) < 2;
    }, 2.6);
    d.press('jump', false);
    d.still();
    if (got) {
      await d.until(() => Math.hypot(goal.x - p.pos.x, goal.z - p.pos.z) < 0.5 || (d.lean(goal, 0.8), false), 0.8);
      d.still();
      i++;
    } else return `fell from ${i} of ${points.length}, to ${spot()}`;
  }
  return `all ${points.length}`;
}
/** Strike the card on the wall of the room one is in. */
const strike = async () => {
  const c = g.things.all.find((e) => e.kind === 'card' && w.here.box.containsPoint(e.pos)),
    at = c.pos.clone(),
    hit = { kind: 'strike', damage: 1, from: p, at, dir: d.w.here.p(0, 0, 1).sub(d.w.here.p(0, 0, 0)), knock: 1 };
  c.hit(hit, g);
  g.bus.emit('hit', { target: c, hit, result: 'clink' });
};
await part('drawers', async () => {
  await d.start('cards.index', 'ca-5');
  if (after) await strike();
  const tries = [];
  for (let k = 0; k < 4; k++) {
    const D = DRAWERS.map((e) => [Math.sin(e.a) * 20.4, e.y, Math.cos(e.a) * 20.4]);
    await d.find([w.here.p(Math.sin(DRAWERS[0].a) * 17.6, 0, Math.cos(DRAWERS[0].a) * 17.6)], 'the first drawer');
    tries.push(await hops(D, 0.9));
    if (tries.at(-1).startsWith('all')) break;
  }
  await d.to(...[DRAWERS[7].a + 0.13].map((a) => [Math.sin(a) * 20.2, 22, Math.cos(a) * 20.2])[0], 'jump');
  out.drawers = { tries, then: spot() };
});
await part('light', async () => {
  await d.start('cards.holes', 'ca-5');
  const tries = [];
  for (let k = 0; k < 4; k++) {
    await d.find([w.here.p(16.8, 4, -5)], 'the edge');
    tries.push(await hops([...'abcdefgh'].map((l) => SQUARES[l]), 0.3));
    if (tries.at(-1).startsWith('all')) break;
  }
  await d.to(-18.4, 13.4, -4, 'jump');
  out.light = { tries, then: spot() };
});
await part('press', async () => {
  // Straight through as fast as one can, without reading a thing; and by the card, a wave at a time.
  await d.start('cards.press', 'ca-4');
  let hits = 0;
  g.cheats.god = false;
  g.bus.on('hit', ({ target }) => target === p && hits++);
  const hp = p.hp;
  await d.go([[0, 0, -21], [0, 0, 20]]);
  out.press = { running: spot(), stitches: hp - p.hp, hits };
  // Under the first of them, for a whole card: it comes down twice.
  await d.find([w.here.p(0, 0, -17.4)], 'under the first');
  const was = p.hp;
  for (let k = 0; k < 2; k++) await d.until(() => (Math.abs(own(d, p.pos).z + 17.4) > 0.5 ? d.lean(w.here.p(0, 0, -17.4), 0.5) : d.still(), false), 4.5);
  out.press.under = { stitches: was - p.hp, at: spot() };
  p.hp = hp;
  g.cheats.god = true;
});
await part('slide', async () => {
  await d.start('cards.chute', 'ca-17');
  p.stitches.add('unpick');
  await d.until(() => !!p.chute || (d.lean(w.here.p(-39, 164, -8.7)), false), 4, 'the lip');
  d.still();
  const t0 = d.time, hp = p.hp;
  let top = 0, near = Infinity, wall = Infinity, hat = false;
  await d.until(() => {
    top = Math.max(top, p.vel.length());
    near = Math.min(near, g.camera.position.distanceTo(p.pos));
    wall = Math.min(wall, g.solids.distance(g.camera.position, 1));
    if (p.move === 'glide') hat = true;
    return !p.chute;
  }, 45, 'the sorting apron');
  if (wall < 0.12 || near < 2) d.fail('the camera hit the tin');
  if (hat || p.hp < hp) d.fail('the slide opened the hat or hurt the hero');
  if (w.here.id !== 'dye.ventfoot' || !await d.until(() => p.grounded, 1)) d.fail('missed Vent Foot');
  out.slide = { seconds: +(d.time - t0).toFixed(1), fastest: +top.toFixed(1), nearest: +near.toFixed(1), at: spot() };
});
await part('chain', async () => {
  await d.start('cards.chain', 'ca-10');
  const some = () => own(d, g.solids.movers.find((m) => Math.abs(own(d, m.node.position).z + 4) < 0.1)?.node.position ?? p.pos);
  const go = async () => {
    const a = some();
    await d.wait(1);
    return +some().distanceTo(a).toFixed(1);
  };
  const was = [];
  for (let k = 0; k < 9; k++) was.push(await go());
  await strike();
  await d.wait(1);
  const then = [await go(), await go()];
  await strike();
  await d.wait(1);
  out.chain = { was, struck: then, again: await go() };
});
return { ...out, ...d.report() };
