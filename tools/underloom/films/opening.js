/**
 * node tools/underloom/shot.mjs --room thrums.combings --door th-1 --script tools/underloom/films/opening.js --film out/opening-film
 * Same walk without pictures: leave out --film. No setting flags, placing the hero, skipping scenes or answering before the line is out.
 */
const { fightOf } = await import('/src/prototypes/underloom/bosses/index.ts'),
  { play } = await import('/src/prototypes/underloom/bosses/bot.ts'),
  { random } = await import('/src/prototypes/underloom/look/paint.ts'),
  { now } = await import('/src/prototypes/underloom/story/index.ts'),
  notes = [], pictures = [], moves = new Set(), hints = new Set(), rooms = [],
  d = await drive({ manual: true, god: false, stitches: '', budget: 420, afterFrame: () => watch(1 / 30) }),
  { p, w } = d,
  label = document.createElement('div');
label.style.cssText = 'position:fixed;top:0;left:50%;transform:translateX(-50%);color:white;background:#000c;padding:3px 7px;font:14px monospace;z-index:9999;pointer-events:none';
if (window.snapshot) document.body.append(label);
let t = 0, last = -10, room, phase, line = '', read = 0, boss, flash = 0, faded = false, caught = false;
const pos = () => d.at.toArray().map((n) => +n.toFixed(1)).join(),
  note = (s) => notes.push(t.toFixed(1) + ' ' + s),
  expect = (ok, what) => { if (!ok) throw Error(what + ' at ' + pos()); },
  snap = async (reason) => {
    last = t;
    const name = String(pictures.length).padStart(3, '0') + '-' + room.split('.')[1] + '-' + reason;
    pictures.push(name);
    if (!window.snapshot) return;
    label.textContent = room + '   ' + t.toFixed(1) + ' s   HP ' + p.hp + '/' + p.hpMax;
    // Let short CSS transitions catch up with the simulated clock.
    if (document.getAnimations().some((a) => a.playState === 'running' && a.effect.getTiming().duration <= 400))
      await new Promise((r) => setTimeout(r, 220));
    g.draw();
    await window.snapshot(name);
  };
async function watch(dt) {
  t += dt;
  let why;
  if (w.here.id !== room) {
    room = w.here.id;
    rooms.push(room);
    note(room + ' ' + pos());
    why = 'in';
  }
  if (phase !== g.cycle.phase) note(phase = g.cycle.phase), why = phase;
  const hint = document.querySelector('.ul-hint.is-in:not(.is-off)')?.textContent;
  if (hint && !hints.has(hint)) hints.add(hint), note(hint);
  if (p.seizedBy?.name === 'Small Bight' && !caught) caught = true, why = 'caught';
  if (!moves.has(p.move)) {
    moves.add(p.move);
    if (['dash', 'slide', 'pole'].includes(p.move)) why = p.move;
  }
  if (boss) {
    const light = boss.body.core.skin?.uniforms.uFlash.value ?? 0;
    if (!flash && light > 0.2) flash = light, why = 'hit';
    if (flash && !faded && light < 0.02) faded = true, why = 'faded';
  }
  if (g.ui.talking) {
    const words = document.querySelector('.ul-talk-text .ul-hear').textContent;
    if (words !== line) line = words, read = 0;
    if (!document.querySelector('.ul-coming').textContent && (read += dt) > 0.8 + words.length / 28) {
      note(words);
      await snap('talk');
      const choices = [...document.querySelectorAll('.ul-answer')];
      (choices.at(-1) ?? document.querySelector('.ul-talk-more')).click();
      read = 0;
      return;
    }
  } else line = '';
  if (why || t - last >= (room === 'thrums.slipway' || room === 'thrums.tollroad' ? 1 : 2.5)) await snap(why ?? p.move);
}
const find = (x, y, z) => d.find([w.here.p(x, y, z)], 'the way to ' + [x, y, z]),
  go = async (...points) => expect(await d.go(points), 'walking to ' + points.at(-1)),
  door = async (id, from) => expect(await d.door(id, from), id);
try {
  p.lent = false;
  p.stitches.clear();
  g.save.stitches = [];
  expect(w.here.id === 'thrums.combings' && !g.cheats.god, 'start in Combings');
  await watch(0);
  expect(await find(12.1, 13.2, 7.1), 'up to the beam');
  await go([12.1, 13.2, 7.1]);
  d.still();
  expect(await d.until(() => p.seizedBy, 3), 'Small Bight');
  await d.wait(0.6);
  await snap('held');
  for (let i = 0; p.seizedBy && i < 14; i++) await d.tap('jump');
  expect(caught && !p.seizedBy && p.hp > 0, 'struggling free');
  await d.wait(0.7);
  await door('th-2');
  await go([-5, 0, -10], [-5, 0, 9.5], [-10, 0, 9.5], [-10, 8.5, -10]);
  expect(g.cycle.phase === 'toll', 'first Toll');
  await go([10, 17, -10], [10, 25.5, 10]);
  // Look back through the east window while the reed falls.
  for (let i = 0; i < 24; i++) {
    const a = g.rigging.yaw - 2.8;
    g.input.virtual.lookX = Math.max(-0.15, Math.min(0.15, Math.atan2(Math.sin(a), Math.cos(a))));
    g.input.virtual.lookY = (-0.18 - g.rigging.pitch) * 0.2;
    await d.frame();
  }
  expect(await d.until(() => g.save.events['#firsttoll'], 58), 'first Beat');
  g.input.virtual.lookY = 0.42;
  await d.frame();
  await go([4, 25.5, 10], [4, 34, -10], [2.6, 34, -10.6]);
  await snap('bed');
  await d.tap('use');
  await snap('sleep');
  const hungry = [...document.querySelectorAll('button')].find((b) => b.textContent.includes('Sleep anyway'));
  hungry?.click();
  for (let i = 0; i < 100 && !g.save.flags.nights; i++) {
    await d.frame();
    await new Promise((r) => setTimeout(r, 25));
  }
  expect(g.save.bedRoom === room && g.save.flags.nights, 'sleep ' + document.body.innerText.slice(-300));
  note('slept ' + p.hp + ' hp, ' + p.food + ' food');
  await d.wait(1);
  await door('th-3');
  expect(await d.until(() => fightOf(g)?.plan.id === 'snarl', 5), 'Snarl');
  boss = fightOf(g);
  boss.rand = random(9);
  const result = await play(g, boss, 'careful', 240, undefined, () => watch(1 / 60));
  note(JSON.stringify(result));
  expect(result.won && flash && faded && g.save.events['#snarl'], 'won and flash faded');
  boss = null;
  expect(await d.thing('running'), 'stitch');
  await d.wait(4);
  expect(p.has('running') && g.save.taken.running, 'learned dash');
  await snap('lesson');
  await door('th-4', 'th-3');
  await go([26.7, 0, 1]);
  await snap('handle');
  expect(p.using?.interact.label === 'Go up', 'lift handle');
  await d.tap('use');
  expect(await d.until(() => d.at.y > 31.98, 16), 'lift');
  await snap('top');
  await d.wait(0.6);
  await go([-29.5, 32, 0], [-29.5, 32, -6.6], [-26.6, 32, -6.6]);
  await race();
  expect(moves.has('dash') && moves.has('slide') && g.save.rooms[room]['burst:end'] && g.save.rooms[room]['burst:more'], 'both lint walls');
  await door('th-5');
  await go([12.4, 1.4, -13.2], [12, 2.7, -10.6], [12, 4.5, -6]);
  await snap('spools');
  await door('th-gate');
  await d.wait(1);
  for (const who of ['oakum', 'quillon', 'threes']) {
    const e = g.things.all.find((e) => e.kind === who && !e.gone);
    expect(e, who + ' here ' + g.things.all.filter((e) => e.interact).map((e) => e.kind));
    // Stay on the street in front of the stall. Walking to the seller's feet climbs the awning.
    const to = who === 'threes' ? [w.here.p(6.3, 0, 11.65), w.here.p(6.3, 0, 12.3)] : [e.pos.clone()];
    expect(await d.find(to, who), 'way to ' + who);
    await d.tap('use');
    expect(await d.until(() => g.ui.talking === e, 3), 'talk to ' + who);
    expect(await d.until(() => !g.ui.talking, 120) && now(g).met(who), 'heard ' + who);
    await d.wait(1);
  }
  expect(g.save.events['#arrived'] && !g.cheats.god, 'arrival');
  await snap('end');
} catch (e) {
  d.fail(e.message);
  await snap('stopped');
}
label.remove();
return d.report({ doors: rooms.length - 1, game: t.toFixed(1) + ' s', notes, pictures: window.snapshot ? pictures.length : 0, events: g.save.events, moves: [...moves] });

async function race() {
  const course = [[-14, -6.6], [8, -6.6], [10.6, -3], [10.6, 4], [8.4, 6.6], [3.6, 6.6], [-9, 6.6], [-17, 7]],
    v = g.input.virtual;
  let n = 0, act = 0, release = 0;
  d.press('dash');
  for (let i = 0; i < 480 && n < course.length; i++) {
    const { x, z } = d.at, dx = course[n][0] - x, dz = course[n][1] - z;
    if (Math.hypot(dx, dz) < 0.9) { n++; continue; }
    const a = Math.atan2(dx, dz) - g.rigging.yaw;
    v.x = -Math.sin(a);
    v.y = Math.cos(a);
    if (i === release) d.press('jump', false), d.press('crouch', false);
    if (act >= 6 && p.grounded && Math.abs(p.vel.x) < 0.2 && i % 22 === 0) {
      d.press('dash', false);
      await d.frame();
      d.press('dash');
    } else if ((act === 0 && x > -14.9) || (act === 3 && z > 4 && x < 4.7)) {
      d.press('jump');
      release = i + 12;
      act++;
    } else if ((act === 1 && x > -12.6) || (act === 4 && x < 2.6) || (act === 5 && x < -2) || (act === 6 && x < -12.5)) {
      d.press('dash', false);
      await d.frame();
      d.press('dash');
      act++;
    } else if (act === 2 && x > -5) {
      d.press('crouch');
      release = i + 21;
      act++;
    }
    await d.frame();
  }
  d.still();
  expect(n === course.length, 'race, point ' + n);
}
