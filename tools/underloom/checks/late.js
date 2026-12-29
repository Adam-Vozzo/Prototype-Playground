/**
 * The side routes in the Roll and the Crown, with what a late visitor has.
 * node tools/underloom/shot.mjs --blind --room crown.field --script tools/underloom/checks/late.js --query budget=900
 */
const d = await drive({ stitches: 'running+ladder+plumb+catch+bell+tacking+bias+weight+unpick+toll', budget: 900 }),
  { p, w } = d,
  at = (...a) => w.here.p(...a),
  expect = (good, why) => good || d.fail(why),
  took = id => !!g.save.taken[id],
  tests = {},
  time = (name, t) => { tests[name] = +(d.time - t).toFixed(2); },
  run = async (room, door, check) => {
    d.still();
    d.tilt = 0.19;
    if (!(await d.start(room, door))) return;
    await d.wait(0.3);
    await check(d.time);
    d.still();
  };
async function aim(target, frames) {
  for (let i = 0; i < frames; i++) {
    d.aim(target);
    await d.frame();
  }
}
async function pull(point) {
  const tilt = d.tilt;
  d.tilt = -1;
  await aim(at(...point), 15);
  const ok = await d.line(point, { hold: false });
  d.tilt = tilt;
  return ok;
}
/** Go on after a pull, or jump off a pin. */
async function across(point, jump = false, hat = true) {
  const to = at(...point);
  for (let i = 0; i < 240; i++) {
    d.lean(to, 1, hat || !jump);
    d.press('jump', p.move === 'ledge' ? i % 4 < 2 : (jump && i < 10) || (hat && p.vel.y < 0));
    await d.frame();
    if (i > 6 && p.grounded) break;
  }
  d.still();
}

// The chick leaves with the parent. Go there while the storm is still on.
await run('crown.field', 'kr-8', async () => {
  await d.walk('kr-9', 'kr-8');
  await d.go([[19.4, 0, 30], [18.1, 0, 24]]);
  const t = d.time, eye = [20.6, 10.3, 16.8];
  if (!(await pull(eye))) return;
  await across([21, 4, -7]);
  if (!expect(d.at.z < 13 && p.grounded, 'missed the roof')) return;
  time('reel to slate', t);
  d.tilt = 0.16;
  await d.go([[20, 6.4, -18], [22.56, 6, -22.6]]);
  await d.wait(2.2);
  expect(took('kr-lint-2') && g.save.flags['kite:chick'], 'no combing or no note at the chick');
  time('reel to the note', t);
  const back = d.time;
  const foot = at(20, 1, 6);
  for (let i = 0; i < 240 && d.at.z < 5; i++) {
    d.lean(foot);
    await d.frame();
  }
  d.still();
  if (!(await pull(eye))) return;
  await across([19, 0, 25]);
  expect(p.grounded && d.at.z > 22.4, 'missed the lead');
  time('nest to reel', back);
});

g.done('#kite');
g.done('#row');
// The coil hangs from the davit at the bend.
await run('crown.arch', 'kr-8', async t => {
  const rings = () => g.things.all.filter(e => e.kind === 'ring' && !e.gone && e.pos.distanceTo(at(13, 32, -6)) < 13).length;
  expect(!rings(), 'the tackle was down before the release');
  await d.go([[19.35, 39.8, -3.3], [12, 39.75, 1.4], [10, 39.95, -5.42]]);
  await d.tap('use', 0.33);
  await d.wait(0.5);
  expect(g.save.rooms[w.here.id]?.paidOut && rings() === 2, 'both eyes should be down');
  time('from the Field to the release', t);
});
for (const [door, approach] of [
  ['kr-storm', [[6.4, 16, -18.6], [8.8, 16, -14.4], [8.6, 16, -9.75]]],
  ['kr-11', [[23.4, 25.9, -13], [23.35, 25.38, -5.34]]],
]) await run('crown.arch', door, async t => {
  await d.go(approach);
  if (!(await pull([13, 28.6, -7])) || !(await pull([13, 41.45, -4.8]))) return;
  await across([11.1, 39.87, -3.85], false, false);
  if (!expect(d.at.y > 39 && p.grounded, 'missed the high tie')) return;
  await d.go([[12, 39.7, 1.6], [18.6, 39.8, -2.4]]);
  await d.walk('kr-8');
  time(door + ' to the Field', t);
});

// A bent hat can turn either way round the compass. The road to the boots
// must still go after the patch has been sewn.
await run('crown.weathercock', [-5, 97.15, -1], async t => {
  await d.go([[-4, 97, 5.36], [-6, 97, 8], [-10.76, 97, 11.18]]);
  await d.wait(0.45);
  await d.until(() => p.move !== 'sit', 4);
  expect(took('kr-patch-cock'), 'no patch on the seat');
  time('last ring to the seat', t);
  await d.go([[-6, 97, 8], [-4, 97, 5.36], [-3, 97, 4], [3, 97, 4], [6, 97, -1]]);
  await d.walk('kr-fall');
  expect(w.here.id === 'selvage.town' || (d.at.x > 15 && d.at.y > 101), 'short of the boots');
});

// From the west of the bed, go clear of the strings before turning along the arm.
await run('crown.swordarm', [-8.65, 32.45, -16.35], async t => {
  const side = at(-11.55, 0, -15.45), shoe = at(-12.3, 0, -1.6), y = d.at.y;
  let turn = -1, open = false;
  for (let i = 0; i < 300; i++) {
    if (turn < 0 && d.at.y < y - 20) turn = i;
    d.lean(turn < 0 ? side : shoe, turn < 0 ? 0.62 : 1);
    g.rigging.pitch = 0.3;
    if (turn >= 0) d.press('jump', i < turn + 5 || (p.vel.y < 0 && i > turn + 10 && d.at.y > 3));
    await d.frame();
    if (p.move === 'glide') open = true;
    if (i > 11 && p.grounded) break;
  }
  d.still();
  expect(turn > 0 && open && p.grounded && p.pos.distanceTo(shoe) < 1.1, 'missed the lift');
  time('ticking to ticking', t);
});

async function unsew(room, id, at, reward) {
  const closed = () => g.things.all.some(e => e.kind === 'pocket-seam' && !e.gone);
  await run(room, at, async () => {
    const purse = g.save.lint ?? 0;
    p.stitches.delete('unpick');
    await d.tap('use', 0.77);
    expect(closed() && !took(id), 'took ' + id + ' without Unpick');
    p.stitches.add('unpick');
    await d.wait(0.25);
    await d.tap('use', 0.8);
    await d.wait(0.8);
    expect(closed() && !took(id), 'one pull emptied ' + id);
    await d.tap('use', 1.75);
    await d.wait(0.5);
    expect(!closed() && took(id) && (g.save.lint ?? 0) === purse + reward, 'wrong contents of ' + id);
  });
}
await unsew('crown.loft', 'kr-page-eaves', [6.4, 0.15, 7.72], 0);
await unsew('roll.before', 'ro-page-before', [1.86, 24.08, -22.68], 0);

const paid = g.save.lint;
for (const [room, point] of [['crown.loft', [6.4, 0.15, 7.72]], ['roll.before', [1.86, 24.08, -22.68]]]) {
  await run(room, point, async () => {
    expect(!g.things.all.some(e => e.kind === 'pocket-seam' && !e.gone), 'the pocket was sewn up again');
    expect(g.save.lint === paid, 'the pocket paid twice');
  });
}

// The drying rail can also be reached from the second street on foot.
await run('roll.presser', 'ro-4', async t => {
  const { default: ways } = await import('/tools/underloom/ways/roll.js');
  await d.go([[10.5, 0, -5.6]]);
  const target = at(7.03, 6.02, -5.6);
  d.tilt = -1;
  d.press('aim');
  await aim(target, 24);
  d.press('aim', false);
  await d.wait(0.58);
  const pin = g.things.all.find(e => e.tags.has('pin') && !e.gone && e.bar && e.bar.a.distanceTo(target) < 1);
  if (!expect(pin, 'missed the drying clamp')) return;
  await pull(d.own(pin.bar.b).toArray());
  await d.wait(0.25);
  expect(p.move === 'pole', 'missed the pin');
  await across([6.1, 7.2, -5.6], true, false);
  await d.wait(0.32);
  await d.until(() => p.move !== 'sit', 4);
  if (!expect(took('ro-patch-press'), 'no patch on the fold')) return;
  d.tilt = 0.14;
  await d.go([[6.1, 7.2, -5.6]]);
  await across([3.3, 9, -6.3], true, false);
  if (!expect(d.at.y > 8, 'missed the second roller')) return;
  d.tilt = 0.14;
  const way = ways['roll.presser']['ro-4>ro-5'];
  await d.go(way.slice(10, -1));
  await d.walk('ro-5');
  expect(d.at.y > 17, 'no way to the town');
  time('press with patch', t);
});
await run('roll.presser', [3.2, 9.25, -6.1], async t => {
  await d.go([[5.88, 7.22, -5.8, 'drop']]);
  expect(Math.abs(d.at.y - 7.21) < 0.2, 'missed the fold coming down');
  await d.go([[10.35, 0, -5.6, 'drop']]);
  await d.walk('ro-4');
  time('second street to the door', t);
});

// A short jump at the chick's reel, and a fall without the second
// jump. A return to the last ledge can look just like a landing.
g.cheats.god = false;
await run('crown.field', [18.2, 0.22, 23.4], async () => {
  const hp = p.hp;
  await across([20, 0, 9], true, false);
  await d.wait(0.5);
  expect(p.grounded && d.at.y < 0 && d.at.z < 22 && p.hp === hp, 'missed the slaters’ sheet');
  await d.go([[20, 0.3, 10.2]]);
  expect(d.at.z < 12 && p.hp === hp, 'stuck on the sheet');
});
await run('crown.swordarm', [-8.65, 32.45, -16.35], async () => {
  const hp = p.hp;
  for (let i = 0; i < 29; i++) {
    d.lean(at(-12, 0, -16.4), 0.65);
    await d.frame();
  }
  d.still();
  await d.wait(3);
  expect(p.grounded && d.at.y < 3 && d.at.z < -14 && p.hp === hp, 'missed the sail');
  await d.go([[-12.3, 0.02, -1.6]]);
  expect(d.at.z > -3 && p.hp === hp, 'stuck below the arm');
});
return d.report({ tests });
