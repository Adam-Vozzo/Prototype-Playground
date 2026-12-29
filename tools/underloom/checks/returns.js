/**
 * The short ways above the warp and beneath the water, in both directions.
 * node tools/underloom/shot.mjs --blind --room reed.shed --script tools/underloom/checks/returns.js --query budget=900
 */
const { default: ways } = await import('/tools/underloom/ways/reed.js');
const { rings } = await import('/tools/underloom/ways/thrums.js');
const { wear } = await import('/src/prototypes/underloom/sim/notions.ts');
const d = await drive({ stitches: 'running+ladder+plumb+catch+bell+tacking+bias+unpick', budget: 900 }),
  p = d.p,
  at = (...a) => d.w.here.p(...a),
  expect = (ok, why) => ok || d.fail(why),
  tests = {},
  time = (name, t) => { tests[name] = +(d.time - t).toFixed(2); };
async function start(room, from) {
  d.still();
  d.tilt = 0.19;
  await d.start(room, from);
  return d.time;
}
async function aim(point, frames) {
  d.tilt = -1;
  for (let i = 0; i < frames; i++) {
    d.aim(point);
    await d.frame();
  }
}
/** Catch the head of a pin, jump from it and pull up over the lip. */
async function tack(point, onto) {
  const target = at(...point);
  d.press('aim');
  await aim(target, 24);
  d.press('aim', false);
  await d.wait(0.46);
  const pin = g.things.all.find(e => e.tags.has('pin') && !e.gone && e.bar?.a.distanceTo(target) < 0.32);
  if (!expect(pin, 'no pin in the wood')) return false;
  await aim(pin.bar.b, 15);
  if (!(await d.line(d.own(pin.bar.b).toArray(), { hold: false }))) return false;
  await d.wait(0.22);
  if (!expect(p.move === 'pole', 'no grip on the pin')) return false;
  const to = at(...onto);
  for (let i = 0; i < 150; i++) {
    d.lean(to, 1, false);
    d.press('jump', p.move === 'ledge' ? i % 4 < 2 : i < 10);
    await d.frame();
    if (i > 6 && p.grounded) break;
  }
  d.still();
  d.tilt = 0.19;
  return expect(d.at.y >= onto[1] - 0.1 && p.grounded, 'short of the lip');
}

// Unbar the Berth in the room itself, then make the return through it.
const lower = [-18.55, 11.42, 9.4], upper = [-20.1, 20.4, -0.42];
await start('reed.shed', 're-4');
await d.walk('re-7', 're-4');
expect(g.save.doors['re-7'], 'no way home from the Shed');
let t = await start('reed.shed', 're-7');
await d.find([at(-10.36, 0, 2.55)], 'the foot of the line');
await rings([lower, upper], [-22.4, 18, -1.72])(d);
expect(d.at.y > 17.9 && p.grounded, 'short of the hooks');
await d.walk('re-4');
time('Berth to Row', t);

// Let go under the first eye and leave the second one alone.
g.cheats.god = false;
await start('reed.shed', [-16.76, 0.12, 18.8]);
const hp = p.hp;
await aim(at(...lower), 22);
await d.line(lower, { hold: false });
expect(d.at.y > 8, 'did not leave the floor');
await d.wait(4);
expect(p.grounded && d.at.y < 1 && p.hp === hp, 'hurt falling out of the line');
g.cheats.god = true;

// Pin the beech outside the washers. Come down off the end of the same timber.
const batten = ways['reed.batten'], up = batten['re-3>re-2'], down = batten['re-2>re-3'];
t = await start('reed.batten', 're-3');
await d.go(up.slice(0, 5));
await d.go([[15.84, 14, -4.31]]);
const knee = d.time;
if (await tack([23.93, 26.86, -4.17], [25.24, 28, -4.26])) {
  time('beech knee', knee);
  await d.go([[25.35, 28, 0.4], ...up.slice(12, -1)]);
  await d.walk('re-2');
  time('to the Dents', t);
}
t = await start('reed.batten', 're-2');
await d.go([...down.slice(0, 13), [24.58, 28, -4.16]]);
const west = at(-9, 11, -4.12), fall = d.time;
let turn = -1, open = false;
for (let i = 0; i < 240; i++) {
  if (turn < 0 && d.at.y < 16.75) turn = i;
  d.lean(west, 1, false);
  g.rigging.pitch = 0.3;
  if (turn >= 0) d.press('jump', i < turn + 5 || (p.vel.y < 0 && i > turn + 10));
  await d.frame();
  if (p.move === 'glide') open = true;
  if (i > 12 && p.grounded) break;
}
d.still();
if (expect(open && p.grounded && d.at.x < -6 && d.at.y > 10.9, 'missed the far rail')) {
  time('bed to far rail', fall);
  await d.go(down.slice(16, -1));
  await d.walk('re-3');
  time('to End of the Row', t);
}

// Step into the gap from either side. The packing dips below both rails.
g.cheats.god = false;
for (const [x, y] of [[1.95, 14.06], [-6.44, 11.02]]) {
  await start('reed.batten', [x, y, -3.94]);
  const before = p.hp;
  for (let i = 0; i < 38; i++) {
    d.lean(at(-1, 9.6, -4.04), 0.66);
    await d.frame();
    if (i > 10 && p.grounded) break;
  }
  d.still();
  await d.wait(0.46);
  expect(p.grounded && d.at.y < 11 && d.at.y > 9 && p.hp === before, 'missed the slung roll');
  await d.go([[-7.46, 11, -4.04, 'jump']]);
}
g.cheats.god = true;

// The wheel must work before the air has gone out of the lid.
t = await start('treadles.right', 'tr-7');
await d.find([at(8.3, 9.6, -3.5)], 'the pipe');
let x = 6.6;
for (let i = 0; i < 240 && !(d.at.y > 17.35 && p.grounded); i++) {
  const held = p.move === 'cling' || p.move === 'ledge';
  if (held) x = d.at.x < 8.3 ? 9.97 : 6.2;
  d.lean(at(x, 0, -3.51), 1, false);
  if (held || p.grounded) {
    d.press('jump', false);
    await d.frame();
    d.press('jump');
    await d.wait(0.14);
  }
  await d.frame();
}
d.still();
if (expect(d.at.y > 17.35 && p.grounded, 'not up beside the pipe')) {
  await d.go([[4, 17.6, -4.1]]);
  time('door to valve', t);
  await d.use('lever');
  await d.until(() => g.save.events['#right'], 35, 'the right pedal');
}
t = await start('treadles.firstsump', 'tr-4');
await d.thing('tr-spool-sump');
await d.wait(0.5);
expect(g.save.taken['tr-spool-sump'], 'no spool');
await d.walk('tr-5');
time('Sump with spool', t);
t = await start('treadles.eelrace', 'tr-9');
await d.thing('tr-notion-lead');
await d.wait(0.5);
expect(g.save.taken['tr-notion-lead'], 'no lead at the intake');
await d.walk('tr-11');
time('Race via the intake', t);
t = await start('treadles.eelrace', 'tr-11');
wear(g, 'sinker', true);
expect(g.save.kit.worn.includes('sinker'), 'not wearing the lead');
await d.walk('tr-9', 'tr-11');
time('wearing it home', t);

g.done('#left');
g.done('#treadler');
t = await start('treadles.lowroad', 'tr-15');
await d.wait(6);
await d.thing('tr-page-road');
await d.wait(0.5);
expect(g.save.taken['tr-page-road'], 'no flower show results');
await d.find([at(6.66, 0, -2.52)], 'the pavement');
if (await tack([6.69, 5.48, -8.31], [6.63, 6.3, -9.15])) {
  await d.go([[6.63, 6.3, -9.15]]);
  await d.wait(0.5);
  expect(g.save.taken['tr-notion-seed'], 'no seed');
  await d.walk('tr-16');
  expect(g.save.doors['tr-16'], 'the Lamp Room is still barred');
  time('page, seed and latch', t);
}
return d.report({ tests });
