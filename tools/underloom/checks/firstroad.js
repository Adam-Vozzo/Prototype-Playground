/**
 * node tools/underloom/shot.mjs --room thrums.combings --script tools/underloom/checks/firstroad.js
 * Deliberately miss the way. For the uninterrupted trip see films/opening.js.
 */
const d = await drive({ manual: true, god: false, budget: 260 }), { w, p } = d,
  expect = (ok, s) => { if (!ok) d.fail(s); },
  put = (x, y, z, yaw = 0) => { d.still(); p.place(w.here.p(x, y, z), yaw); g.rigging.reset(g); },
  out = [];
p.lent = false;
p.stitches.clear();
g.save.stitches = [];
await d.wait(60);
expect(p.hp === p.hpMax, 'a quiet minute at the foot of the comb');
// Breaking free hits the Tangle. Let it finish one hold before the last escape kills it.
for (const how of ['wait', 'jump', 'strike', 'dash', 'use', 'line', 'aim', 'crouch', 'mend', 'lock', 'stick']) {
  put(12.1, 13.3, 7.1);
  expect(await d.until(() => p.seizedBy?.name === 'Small Bight', 4), 'caught before ' + how);
  const start = p.pos.clone(), hp = p.hp, eye = new T.Vector3();
  let far = 0, tilt = 0, i = 0;
  for (; p.seizedBy && i < 300; i++) {
    if (how === 'stick') g.input.virtual.x = i % 12 < 6 ? 1 : -1;
    else if (how !== 'wait') d.press(how, i % 6 < 2);
    await d.frame();
    far = Math.max(far, p.pos.distanceTo(start));
    tilt = Math.max(tilt, Math.abs(g.camera.getWorldDirection(eye).y));
  }
  d.still();
  expect(!p.seizedBy && p.hp > 0 && (how === 'wait' ? hp - p.hp === 2 : i < 100), 'released by ' + how);
  expect(far < 1.5 && tilt < 0.85, 'stays on the beam and in view during ' + how);
  out.push([how, i / 30, hp - p.hp, far, tilt].map((n) => typeof n === 'number' ? +n.toFixed(2) : n));
  put(12.1, 13.3, 2);
  await d.wait(6);
}
async function jump(x, y, z, dx, dz, below) {
  put(x, y, z, Math.atan2(dx, dz));
  await d.wait(0.3);
  d.press('jump');
  for (let i = 0; i < 23; i++) {
    d.lean(w.here.p(x + dx, y, z + dz));
    await d.frame();
  }
  d.still();
  expect(await d.until(() => p.grounded && d.at.y < below, 5), 'land below ' + below);
  for (let i = 0; g.input.blocked && i < 60; i++) {
    await d.frame();
    await new Promise((r) => setTimeout(r, 20));
  }
  expect(!g.input.blocked, 'control after landing');
  out.push([w.here.id, 'land', d.at.toArray().map((n) => +n.toFixed(1))]);
}
await jump(12.1, 13.3, 4, -8, 0, 5);
// The Stair as somebody walks it who has never been here: out between the boots, up the middle of the runner along the window, over the board somebody laid where a
// tread is gone, round behind the folds, up the bare treads and on. `up` in regions/thrums/well.ts says where each of these is.
// Every leg has a name, and the first one that isn't reached ends the walk: what comes after it would only say so again.
const FOOT = [['out between the boots', [-5, 0, -5]], ['to the foot of the stair', [6.4, 0, 6.6]], ['in front of the first flight', [10, 0, 6.2]], ['up along the window', [10.2, 5.1, -2.3]], ['up the first flight', [7.3, 8.5, -7.5]]],
  ON = [
    ['the first landing', [4.7, 8.5, -8.9]],
    ['the first tread of the second flight', [1.4, 10.2, -8.4]],
    ['the tread before the gap', [-1.2, 11.9, -8.2]],
    ['over the board', [-5.4, 15.3, -6]],
    ['the broad landing', [-8, 17, -4.7]],
    ['behind the folds', [-11.4, 17, -2.4]],
    ['and round them', [-11.2, 17, 2.4]],
    ['the first bare tread', [-7.5, 18.7, 6.2]],
    ['half way round', [-3.1, 22.1, 9.6]],
    ['up the third flight', [4.2, 25.5, 10.2]],
    ['the far landing', [8.2, 25.5, 9.9]],
    ['across the window', [10.2, 30.6, 1]],
    ['up the last flight', [9.6, 34, -6]],
  ];
async function stair(legs) {
  for (const [name, at] of legs)
    if (!(await d.go([at]))) return d.fail(`the Stair, ${name}: not reached, came as far as ${d.at.toArray().map((n) => n.toFixed(1)).join(', ')}`);
  return true;
}
for (const how of ['turn back', 'straight on', 'sleep']) {
  await d.start('thrums.stair', 'th-2');
  if (!(await stair(FOOT))) continue;
  const t = d.time, hp = p.hp;
  if (how === 'turn back') {
    await jump(4, 8.6, -6.6, -4, 9, 5);
    await d.door('th-2');
    expect(w.here.id === 'thrums.combings', 'back through the arch');
  } else {
    if (!(await stair(ON))) continue;
    if (how === 'straight on') {
      await d.door('th-3');
      expect(w.here.id === 'thrums.knot', 'into Knot');
    } else {
      await d.go([[2.6, 34, -10.6]]);
      await d.tap('use');
      // The fade runs on the page clock. Don't set out again in the middle of it.
      for (let n = 0; !g.save.flags.nights && n < 120; n++) {
        await d.frame();
        await new Promise((r) => setTimeout(r, 25));
      }
      expect(g.save.flags.nights && g.save.bedRoom === 'thrums.stair' && p.hp === p.hpMax, 'rest and mend');
    }
  }
  expect(p.hp >= hp, how);
  out.push([how, +(d.time - t).toFixed(1), p.hp, w.here.id]);
}
p.stitches.add('running');
g.done('#snarl');
await d.start('thrums.knot', 'th-4');
await jump(-19.5, 18.1, 15.5, 8, -4, 3);
await d.start('thrums.slipway', 'th-4');
await d.go([[26, 0, 0.6]]);
expect(p.using?.interact.label === 'Go up', 'use the cage from the middle');
await d.tap('use');
const cage = w.here.rides[0];
expect(await d.until(() => d.at.y > 12, 9), 'ride halfway');
d.press('jump');
for (let i = 0; i < 30; i++) { d.lean(w.here.p(15, 0, 9)); await d.frame(); }
d.still();
expect(await d.until(() => p.grounded && d.at.y < 10, 5), 'off the moving cage');
await d.until(() => !cage.moving, 15);
expect(await d.find([w.here.p(28.6, 0, 3.4)], 'call the cage'), 'back to the handle');
await d.tap('use');
expect(await d.until(() => cage.stop === 0 && !cage.moving, 16), 'call it back');
await d.go([[26, 0, 0.6]]);
await d.tap('use');
expect(await d.until(() => cage.stop === 1 && !cage.moving, 16) && d.at.y >= 31.9, 'ride up without moving');
await d.wait(0.4);
expect(p.using?.interact.label === 'Go down', 'down at the top');
await d.tap('use');
expect(await d.until(() => cage.stop === 0 && !cage.moving, 16) && d.at.y < 1 && d.at.x > 25, 'ride back down');
await jump(-14.6, 31, -6.6, 7, 0, 29);
expect(d.at.y > 25 && await d.go([[-13.2, 32, -5, 'climb'], [-16, 30.9, -6.6]]), 'out of the first net');
await jump(4.2, 28, 6.6, -7, 2, 26);
expect(d.at.y > 22 && await d.go([[2.8, 29.5, 5, 'climb'], [5, 28, 6.6]]), 'out of the second net');
await d.start('thrums.tollroad', 'th-5');
const landing = p.hp;
// Over the rail: between the landing and the beam there is no way down any more.
await jump(19.4, 0.1, -14.6, 8, 0, 1);
expect(p.hp === landing - 1 && d.at.z < -12, 'back on the landing after a fall');
const before = p.hp;
await jump(18, 4.6, 0, 0, 7, 5);
expect(p.hp < before && p.hp > 0 && d.at.y > 4, 'back on the beam after a fall');
await d.start('selvage.town', 'th-gate');
await jump(0, 5.3, -15, 0, 8, 3);
return d.report({ out });
