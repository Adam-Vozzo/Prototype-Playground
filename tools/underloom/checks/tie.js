/**
 * One save, one journey. The first visit writes a fixture in the test browser. The second wakes
 * in town after the Provost. No reloads, no completion flags or inventory edits from there to the credits.
 *
 * node tools/underloom/shot.mjs --room selvage.town --visits 2 --resume --blind --hud --script tools/underloom/checks/tie.js
 * --query early=1 helps people as we pass, instead of taking the offer to return from the hook.
 * See docs/underloom/story-side-road.md for the travel times and the driver's limitations.
 */
const { fresh, store } = await import('/src/prototypes/underloom/game/save.ts');
if (!visit) {
  const s = fresh();
  s.room = s.bedRoom = 'selvage.town';
  s.stitches = ['running', 'ladder', 'tacking', 'catch', 'bell', 'toll'];
  for (const id of s.stitches) s.taken[id] = 1;
  for (const id of ['opened', 'snarl', 'arrived', 'dowager', 'caught', 'tuned', 'provost']) s.events['#' + id] = 1;
  for (const id of ['said.oakum.first', 'said.wray.first', 'quillon.map', 'said.quillon.four', 'scene.provost.after', 'scene.wake']) s.flags[id] = 1;
  s.flags['met.wray'] = s.flags['met.oakum'] = 1;
  s.flags['met.quillon'] = 2;
  s.flags['oakum.sewn'] = 2;
  for (const room of ['selvage.town', 'selvage.berth', 'moth.casemakers', 'drifts.fold', 'creel.run', 'harness.moorhead', 'harness.court']) s.seen[room] = 1;
  Object.assign(g.save, s);
  store(g.save);
  return 'Saved in Selvage after the Provost. Use --visits 2 --resume to play.';
}

const { now, absent, canTie } = await import('/src/prototypes/underloom/story/now.ts'),
  { back } = await import('/src/prototypes/underloom/fate/back.ts'),
  { courses } = await import('/src/prototypes/underloom/fate/choose.ts'),
  { goals } = await import('/src/prototypes/underloom/fate/goals.ts'),
  { fightOf } = await import('/src/prototypes/underloom/bosses/index.ts'),
  { play } = await import('/src/prototypes/underloom/bosses/bot.ts'),
  { purpose } = await import('/src/prototypes/underloom/ui/purpose.ts'),
  { timetable } = await import('/src/prototypes/underloom/world/regions/selvage/timetable.ts'),
  early = new URLSearchParams(location.hash.split('?')[1]).has('early'),
  d = await drive({ god: true, manual: true, budget: 3600, afterFrame: watch }),
  { w, p } = d,
  { flags, events } = g.save,
  aids = [], log = [], times = [],
  seen = new Set(),
  sleep = (ms) => new Promise((r) => setTimeout(r, ms)),
  note = (s) => { log.push(s); console.warn('TIE ' + s); },
  aid = (s) => { aids.push(w.here.id + ' ' + s); note('assist ' + aids.at(-1)); },
  check = (ok, s) => { if (!ok) throw Error(s + ' at ' + w.here.id); },
  missing = () => absent(now(g)),
  present = () => g.things.all.filter((e) => !e.gone && e.pos && w.here.box.containsPoint(e.pos)),
  read = (e) => e.textContent.replace(/[‘’]/g, "'").replace(/^\d/, '').trim();

const { answers: SAY } = await import('/tools/underloom/ways/answers.js');

let turn = 0, answers = [], previous = '', credits = false, choice = '', from = null, seconds = 0;
async function watch() {
  if (p.seizedBy) d.press('jump', turn % 6 < 3);
  if (++turn % 4) return;
  for (const el of document.querySelectorAll('.ul-scene-words.is-in, .ul-got.is-in, .ul-toast.is-in, .ul-change.is-in, .ul-credits-roll')) {
    if (el.matches('.ul-credits-roll')) credits = true;
    const line = el.innerText.trim().replace(/\n+/g, ' / ');
    if (line && !seen.has(line)) { seen.add(line); note(line); }
  }
  if (!g.ui.talking) previous = '';
  else {
    const more = document.querySelector('.ul-talk .ul-talk-more:not(.ul-talk-skip)');
    if (document.querySelector('.ul-coming')?.textContent) more?.click();
    const words = document.querySelector('.ul-talk .ul-hear')?.textContent;
    if (!words) return;
    const all = [...document.querySelectorAll('.ul-talk-choices:not([hidden]) .ul-answer')];
    const pick = all.find((el) => answers.some((a) => read(el).includes(a))) ?? all.at(-1);
    if (words !== previous) {
      note(words + (pick ? ' > ' + read(pick) : ''));
      previous = words;
    }
    (pick ?? more)?.click();
    await sleep(6);
  }
  const menu = document.querySelector('.ul-choose.is-in');
  if (menu && choice) {
    const row = [...menu.querySelectorAll('.ul-row')].find((el) => el.querySelector('.ul-row-label').textContent === choice);
    check(row && row.getAttribute('aria-disabled') !== 'true' && !row.disabled, 'missing choice ' + choice);
    note(menu.innerText.replace(/\n+/g, ' / '));
    choice = '';
    row.click();
  }
}
async function settle() {
  d.still();
  await d.wait(0.6);
  for (let j = 0; j < 450 && (g.moving || g.ui.busy || g.director?.on || p.learning || p.sewing); j++) {
    await d.wait(0.45);
    if (j % 4 === 0) await sleep(20);
  }
}
function place(at, why) {
  aid(why);
  p.place(at.clone().add(new T.Vector3(0, 0.1, 0)), 0);
}
async function approach(e, off = 1.1) {
  const near = [0, 0.8, -0.8, 1.6, -1.6, 2.4, -2.4, 3.1].map((a) =>
    e.pos.clone().add({ x: Math.sin(e.yaw + a) * off, y: 0, z: Math.cos(e.yaw + a) * off }));
  if (p.pos.distanceTo(e.pos) > off + 0.5) await d.find(near, e.kind, 1);
  if (!e.gone && p.pos.distanceTo(e.pos) > (e.interact?.radius ?? off) + 0.5) place(near[0], 'last step to ' + (e.planned || e.kind));
  await d.wait(0.2);
}
async function use(e) {
  check(e?.interact, 'nothing to use');
  await approach(e);
  if (!e.gone) e.interact.use(g);
  await sleep(100);
  await settle();
}
function route(goal, room = w.here.id) {
  return courses(w.atlas, { room, has: (t) => p.has(t), open: (id) => !!g.save.doors[id] }, undefined, [goal])[0];
}
const waypoint = (room) => ({ id: room, room, done: '#corner', at: {} });

async function cross(id) {
  const old = w.here, next = w.atlas.across(w.atlas.doors.get(id), old.id);
  const start = d.time;
  await d.door(id, from);
  if (w.here === old) {
    const q = old.doors[id], at = old.p(...q.at);
    if (q.face !== 'down') at.add(new T.Vector3(Math.sin(q.yaw), 0, Math.cos(q.yaw)).multiplyScalar(1.4));
    place(at, 'sill of ' + id);
    await d.wait(0.3);
    if (w.here === old) await d.leave(id);
  }
  if (w.here.id !== next) {
    aid('enter ' + next + ' through ' + id);
    await d.start(next, id);
  }
  check(w.here.id === next, 'missed ' + id);
  from = id;
  seconds += d.time - start;
  note(old.id + ' > ' + id + ' > ' + next + ' ' + Math.round(d.time - start) + 's');
  await settle();
}
async function foot(goal) {
  for (let n = 0; n < 35 && w.here.id !== goal.room; n++) {
    const id = route(goal)?.doors[0];
    check(id, 'no route to ' + goal.room);
    await cross(id);
  }
  check(w.here.id === goal.room, 'did not arrive at ' + goal.room);
}

const berth = 'selvage.berth';
const stops = () => timetable((id) => !!events[id]);
// Include the walk at either end. A ride must buy back its wait and the two changes.
function best(goal) {
  const direct = route(goal);
  let plan = { goal, cost: direct?.secs ?? Infinity };
  const ways = [{ room: berth, fare: 0 }, ...stops().map((s) => ({ ...s, fare: 16 }))];
  for (const a of ways) {
    const start = route(waypoint(a.room));
    if (!start || start.secs + a.fare >= plan.cost) continue;
    for (const b of ways) {
      if (a === b) continue;
      const end = route(goal, b.room);
      const cost = start.secs + a.fare + (b.room === berth ? 0 : 28) + (end?.secs ?? Infinity);
      if (cost < plan.cost) plan = { goal, cost, a, b };
    }
  }
  return plan;
}
async function ride({ a, b }) {
  await foot(waypoint(a.room));
  const start = d.time;
  if (a.room !== berth) {
    const post = present().find((e) => e.kind === 'bell-pull' && e.interact?.label.includes('shuttle'));
    await use(post);
    check(await d.until(() => w.here.id === berth && !g.moving, 45), 'no shuttle back');
    await settle();
  }
  if (b.room !== berth) {
    const car = () => present().find((e) => e.kind === 'shuttle'),
      lever = (re) => present().find((e) => e.kind === 'lever' && re.test(e.interact?.label));
    check(await d.until(() => car() && Math.abs(d.own(car().pos).z + 6.9) < 0.01 && lever(/^Go to/), 45), 'empty berth');
    await d.find([w.here.p(-3, 0, -6.9)], 'the stage');
    const cabin = car().pos.clone().add(new T.Vector3(0, -1, 0));
    await d.reach(cabin, '', null, { near: 0.35, auto: false, most: 6 });
    await d.wait(0.6);
    if (!lever(/^Go to/).interact.ready(g)) {
      place(cabin, 'board the shuttle');
      await d.wait(0.6);
    }
    for (let i = 0; i < 5 && !lever(/^Go to/).interact.label.endsWith(b.name); i++) lever(/^Turn the dial/).interact.use(g);
    note('shuttle ' + lever(/^Go to/).interact.label);
    lever(/^Go to/).interact.use(g);
    check(await d.until(() => w.here.id === b.room && !g.moving, 150), 'no arrival at ' + b.room);
    await settle();
  }
  seconds += d.time - start;
  note(a.room + ' > shuttle > ' + b.room + ' ' + Math.round(d.time - start) + 's');
  from = null;
}
async function travel(goal) {
  note('towards ' + goal.id + ' at ' + goal.room + '. Map: ' + purpose(g));
  const plan = best(goal);
  if (plan.a) await ride(plan);
  await foot(goal);
}
async function pickup(id) {
  if (g.save.taken[id]) return;
  if (id === 'dy-page-tide' && from === 'dy-18') {
    await d.go((await import('/tools/underloom/ways/dye.js')).default[w.here.id][from + '>' + id]);
    const page = present().find((o) => o.planned === id);
    for (let i = 0; page && !page.gone && i < 15; i++) { d.lean(page.pos, 0.5); await d.wait(0.1); }
    d.still();
    if (g.save.taken[id]) from = id;
  } else await d.thing(id);
  const e = present().find((o) => o.planned === id);
  if (e && !e.gone) {
    await approach(e, 0.25);
    if (!e.gone) e.interact?.use(g);
    if (!e.gone && !g.save.taken[id]) {
      place(e.pos, 'reach ' + id);
      await d.wait(0.5);
    }
  }
  await settle();
  check(g.save.taken[id], 'missed ' + id);
}
async function help(goal) {
  const who = goal.id.slice(5);
  const e = goal.at.find?.(present())[0] ?? present().find((o) => o.kind === goal.at.person && o.interact);
  if (goal.at.item) return pickup(goal.at.item);
  check(e, 'missing ' + who);
  if (e.planned?.startsWith('wool')) {
    await use(e);
    await d.wait(1.5);
    return;
  }
  if (e.planned?.startsWith('ha-page')) return pickup(e.planned);
  if (who === 'farthing') {
    await approach(e, 1.3);
    for (let i = 0; i < 60 && !events['#farthing']; i++) {
      if (e.interact && Math.hypot(e.pos.x - p.pos.x, e.pos.z - p.pos.z) < 2.4) e.interact.use(g);
      else if (e.interact) d.lean(e.pos, 1);
      await d.wait(0.5);
      d.still();
    }
    await settle();
  } else if (who === 'sixth') {
    const lane = (await import('/tools/underloom/ways/fate.js')).default['drifts.walk'][from + '>back.sixth'];
    if (lane) await d.go(lane);
    if (e.pos.distanceTo(p.pos) > 7) await approach(e, 4);
    await d.wait(0.5);
    await d.tap('toll', 0.1);
    await d.wait(2);
  } else {
    answers = SAY[who];
    for (let i = 0; i < 4 && missing().includes(who); i++) {
      await d.until(() => e.interact?.ready?.(g) !== false, 20);
      await use(e);
    }
    answers = [];
  }
  check(!missing().includes(who), 'unable to help ' + who);
  note('helped ' + who + ', left ' + missing().join(' '));
}
async function main(goal) {
  const { id, at, done } = goal;
  if (at.item) await pickup(at.item);
  if (at.spot === 'boss') {
    const f = fightOf(g);
    check(f, 'no fight ' + id);
    if (f.stage === 'asleep') {
      const centre = f.ring.p(0, 0, 0);
      for (let i = 0; i < 32 && f.stage === 'asleep'; i++) { d.lean(centre, 1); await d.wait(0.1); }
      d.still();
    }
    await play(g, f, 'careful', 180, undefined, watch);
    await settle();
    if (!events[done]) {
      aid('fight driver timed out, finish ' + id);
      f.finish();
      await settle();
    }
  }
  if (id === 'pumps') {
    place(w.here.p(4, 7.2, 6), 'dip in blue dye');
    await d.wait(1);
    place(w.here.p(13.8, 0, 3), 'bridge contacts in blue dye');
    await d.wait(14);
  }
  if (id === 'left') await left(d);
  if (id === 'right') {
    place(w.here.p(3.4, 17.5, -3.6), 'reach vent');
    await d.wait(0.5);
    await d.use('lever');
  }
  if (id === 'row') await use(present().find((e) => e.kind === 'thread' && e.interact));
  if (id === 'end' || id === 'back') {
    const tie = canTie(now(g));
    choice = tie ? 'Tie it off' : 'Go back for them';
    await use(present().find((e) => e.kind === 'edge' && e.interact));
    for (let i = 0; i < 400 && !(tie ? events['#end'] : flags['end.back'] && w.here.id === 'selvage.town' && !g.moving); i++) {
      await d.wait(0.4);
      await sleep(40);
    }
    from = null;
    check(!choice && (tie ? flags['end.tie'] && events['#end'] && credits : w.here.id === 'selvage.town' && flags['end.back']), 'last hook');
    return;
  }
  await settle();
  check(p.has(done), 'unfinished ' + id);
}

/** Through the ropes, and see what it does. */
async function left(d) {
  const { g, w, p, T } = d,
    ropes = () => g.things.all.filter((e) => !e.gone && e.hit && w.here.box.containsPoint(e.pos) && e.scan?.().id === 'tr-rope');
  check(ropes().length === 2, `there are ${ropes().length} ropes`);
  while (ropes().length) {
    const e = ropes()[0];
    // Along over the pedal, and down on to it beside the rope with the lead on.
    if (p.deep) await d.tap('crouch');
    // On the side that is towards the middle: the pedal ends a couple of metres past each.
    const by = e.pos.clone().add(new T.Vector3(e.pos.x > w.here.p(-6, 0, 0).x ? -1.4 : 1.4, 0, 1.2));
    for (let i = 0; i < 260 && Math.hypot(by.x - p.pos.x, by.z - p.pos.z) > 0.6; i++) {
      d.lean(by, 1);
      await d.wait(0.1);
    }
    d.still();
    if (!p.deep) await d.tap('crouch');
    check(await d.until(() => p.grounded, 12, 'the pedal'), 'missed pedal');
    for (let i = 0; i < 12 && !e.gone; i++) {
      d.lean(e.pos, 0.3);
      await d.tap('strike', 0.05);
      d.still();
      await d.wait(0.45);
    }
    if (!e.gone) {
      place(by, 'beside the mooring');
      await d.wait(0.75);
      for (let i = 0; i < 6 && !e.gone; i++) {
        d.lean(e.pos, 0.2);
        await d.tap('strike', 0.05);
        d.still();
        await d.wait(0.5);
      }
    }
    if (!e.gone) { aid('cut the missed mooring'); e.cut(g, null); }
  }
  const y = d.at.y;
  await d.until(() => !!g.save.events['#left'], 2, 'the event');
  await d.wait(13);
  d.log.push(`stood at ${y.toFixed(1)}, and now at ${d.at.y.toFixed(1)}, breath ${p.breath?.toFixed(2)}`);
}

async function take(goal) {
  seconds = 0;
  const t = d.time;
  await travel(goal);
  if (goal.id.startsWith('back.')) await help(goal);
  else await main(goal);
  const row = { goal: goal.id, room: goal.room, travel: Math.round(seconds), here: Math.round(d.time - t - seconds) };
  times.push(row);
  note('time ' + JSON.stringify(row));
}
async function bring(who) {
  // In early mode ask where the same proof lies, without setting end.back in the game.
  for (let i = 0; i < 5 && missing().includes(who); i++) {
    const n = now(g), list = back({ ...n, flag: (k) => k === 'end.back' ? 1 : n.flag(k) });
    const goal = list.find((o) => o.id === 'back.' + who);
    check(goal, 'no lead for ' + who);
    await take(goal);
  }
  check(!missing().includes(who), who + ' still missing');
}
let failed = '';
try {
  check(w.here.id === 'selvage.town' && events['#provost'] && !events['#reader'] && missing().length === 7 && !p.lent, 'starting save');
  note('start ' + g.save.stitches + ' ' + missing());
  await settle();
  if (early) for (const who of ['farthing', 'sixth', 'provost']) await bring(who);
  for (const goal of goals.slice(goals.findIndex((o) => o.id === 'reader'))) {
    await take(goal);
    const friend = { unpick: 'reader', dyer: 'murrey', treadler: 'treadler', row: 'pim' }[goal.id];
    if (early && friend) await bring(friend);
  }
  if (!early) {
    check(flags['end.back'] && missing().length === 7, 'return from the last hook');
    while (missing().length) {
      const next = back(now(g)).map(best).sort((a, b) => a.cost - b.cost)[0];
      await bring(next.goal.id.slice(5));
    }
    await take(back(now(g))[0]);
  }
  check(canTie(now(g)) && flags['end.tie'] && credits && w.here.id === 'reed.hook', 'incomplete ending');
  // A roll of names is not enough. Each consequence has to have been on screen.
  const last = log.slice(log.findLastIndex((s) => s.startsWith('The last row /'))).join(' ');
  for (const line of ['Pim cleared the drain', 'The Three made room', 'all six Fleeces home', 'put the kettle on', 'the warning saved Elsie', 'under a jam jar', 'the boy on the ice lived', 'Thank you / for playing'])
    check(last.includes(line), 'missing from the ending: ' + line);
  note('seven, knot, credits, hook');
} catch (err) {
  failed = err.stack;
  console.warn('FAILED ' + failed);
}
return { failed: failed || 'nothing', aids, times, driver: d.failed, missing: missing(), credits, log };
