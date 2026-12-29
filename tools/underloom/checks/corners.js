/**
 * "Go back for them": from the last row with everything beaten to the one where it can be tied off, led by the Thread of Fate alone. Can each of the seven still
 * be brought, does the thread know of them once one has asked and not before, and is there a thread in every room on the way? Between rooms the hero is set down
 * at the door it went to (fate-ways.mjs walks those); in the last one they walk up to it, pick it up, ring, lift, and say it by clicking the answers. Needs a page
 * for the talks, so shot.mjs and not walk-node.mjs.
 *
 *   node tools/underloom/shot.mjs --room selvage.town --script tools/underloom/checks/corners.js [--query "after=1&off=1"]
 *
 * after=1: an ending has been seen. off=1: every talk with a Hand is broken off once at its first question, and begun again. with=running+catch: only these
 * stitches. there=pim+sixth: these are there already.
 */
const q = new URLSearchParams(location.hash.split('?')[1]),
  words = (k) => (q.get(k) ?? '').split(/[ +]/).filter(Boolean),
  { now, canTie, absent } = await import('/src/prototypes/underloom/story/now.ts'),
  { giveNotion } = await import('/src/prototypes/underloom/sim/notions.ts'),
  opts = {
    stitches: words('with').join('+') || 'running+tacking+ladder+catch+bell+toll+wick+plumb+unpick',
    events: ['snarl', 'arrived', 'dowager', 'caught', 'tuned', 'provost', 'pumps', 'dyer', 'left', 'right', 'treadler', 'reader', 'truth', 'row', 'finisher', ...(q.get('after') ? ['end'] : [])].map((e) => '#' + e),
    budget: 1e6,
    gentle: true,
    manual: true,
  },
  d = await drive(opts),
  { p, w } = d,
  f = g.save.flags,
  list = [];
g.cheats.god = true;
giveNotion(g, 'fate', 1, true);
if (q.get('after')) f['end.hold'] = 1;
for (const c of words('there')) c === 'farthing' ? g.done('#farthing') : (f[c === 'pim' ? 'pim.down' : c === 'sixth' ? 'sixth.home' : 'forgiven.' + c] = 1);
const want = (ok, what) => (list.push(`${ok ? 'ok  ' : 'NOT '} ${what}`), ok || d.fail(what), ok);
const n = () => now(g);

/* What to say, if it is on offer; else what leaves. */
const { answers: SAY } = await import('/tools/underloom/ways/answers.js');
let say = [],
  said = [],
  off = false,
  watching = false,
  k = 0;
d.each.push(() => {
  if (g.director?.on && !watching) g.director.skip();
  if (!g.ui.talking || k++ % 10) return;
  const all = [...document.querySelectorAll('.ul-talk .ul-answer')],
    text = (e) => e.textContent.replace(/[\u2018\u2019]/g, "'").replace(/^\d/, '').trim();
  if (!all.length) return void document.querySelector('.ul-talk .ul-talk-label')?.click();
  const e = all.find((e) => say.some((o) => text(e).includes(o))),
    e2 = e ?? (all.length > 1 && said.length && all.length < 3 ? all[0] : all.at(-1));
  if (off && e && said.length === 1) {
    off = false;
    said.push('(breaks it off)');
    for (const how of ['keydown', 'keyup']) window.dispatchEvent(new KeyboardEvent(how, { code: 'Escape', key: 'Escape', bubbles: true }));
    return;
  }
  said.push(text(e2));
  e2.click();
});
async function talk(e, kind) {
  say = SAY[kind];
  const r = kind === 'treadler' ? 7.5 : e.radius + 1.1,
    near = [0, 0.8, -0.8, 1.6, -1.6, 2.4, -2.4, 3.1].map((a) => e.pos.clone().add({ x: Math.sin(e.yaw + a) * r, y: 0, z: Math.cos(e.yaw + a) * r }));
  const reached = await d.find(near, kind, 1);
  if (kind === 'treadler') {
    await d.wait(0.3);
    list.push('       distance ' + p.pos.distanceTo(e.pos).toFixed(2) + ', offered ' + p.using?.kind);
    if (!want(reached && p.using === e, 'Treadler in range of the real Talk button')) return;
  } else want(reached && Math.hypot(e.pos.x - p.pos.x, e.pos.z - p.pos.z) < e.interact.radius + 0.5, `${kind} in ${w.here.id}: walked up to`);
  const got = () => !absent(n()).includes(kind);
  off = !!q.get('off') && kind !== 'pim';
  for (let i = 0; i < 4 && !got(); i++) {
    said = [];
    await d.until(() => e.interact?.ready?.() !== false, 20);
    if (kind === 'treadler') await d.tap('use');
    else e.interact.use(g);
    await d.wait(0.5);
    await d.until(() => !g.ui.talking && !g.ui.busy, 60);
    list.push(`       said: ${said.join(' / ')}`);
  }
  want(got(), `${kind} will hold a corner`);
}
async function pick(e, id) {
  if (id === 'dy-page-tide' && from === 'dy-18') await d.go((await import('/tools/underloom/ways/dye.js')).default[w.here.id][from + '>' + id]);
  else await d.find([e.pos.clone()], id, 1);
  for (let i = 0; i < 30 && !e.gone; i++) d.lean(e.pos, 0.5), await d.wait(0.1);
  d.still();
  await d.wait(1);
  for (let i = 0; i < 5 && g.ui.busy; i++) g.ui.close?.(), await d.wait(0.5);
  want(e.gone, `picked up on foot: ${id}`);
}
/** Do in this room what the thread ends at. */
async function act({ goal }, e) {
  if ('person' in goal.at) return talk(e, goal.at.person);
  if ('item' in goal.at || e.planned?.startsWith('ha-page')) return pick(e, e.planned);
  if (e.planned?.startsWith('wool')) {
    await d.find([e.pos.clone()], 'the bell', 1.2);
    want(Math.hypot(e.pos.x - p.pos.x, e.pos.z - p.pos.z) < e.interact.radius, 'walked under a bell');
    e.interact.use(g);
    return void (await d.wait(1.5));
  }
  if (e.kind === 'cup') {
    want(await d.find([e.pos.clone()], 'the cup', 1.4), 'walked up to the cup');
    for (let i = 0; i < 60 && !g.save.events['#farthing']; i++) {
      if (e.interact && Math.hypot(e.pos.x - p.pos.x, e.pos.z - p.pos.z) < 2.4) e.interact.use(g);
      else if (e.interact) d.lean(e.pos, 1);
      await d.wait(0.5);
      d.still();
    }
    return void want(!!g.save.events['#farthing'], 'Farthing is out');
  }
  const near = [0, 1.6, -1.6, 3.1].map((a) => e.pos.clone().add({ x: Math.sin(a) * 4, y: 0, z: Math.cos(a) * 4 }));
  // From the field that is up the lane against the wind, which has a way of its own.
  const lane = (await import('/tools/underloom/ways/fate.js')).default['drifts.walk'][`${d.came}>back.sixth`];
  want(lane ? await d.go(lane) : await d.find(near, 'the sixth', 1.5), 'walked up to the sixth');
  d.still();
  await d.wait(1);
  await d.tap('toll', 0.1);
  await d.wait(1.5);
  want(!!f['sixth.home'], 'it goes home at the bell');
}
/** What the thread says, the Lens up. */
async function ask() {
  g.input.press('lens', true);
  await d.until(() => p.lens && (!g.fate.course || (g.fate.laid && g.fate.laid.how !== 'leans')), 6);
  const { course, laid, shown } = g.fate;
  await d.wait(0.6);
  const seen = shown || g.fate.shown || g.fate.lost;
  g.input.press('lens', false);
  await d.wait(0.3);
  return { course, laid, seen };
}
/** At the last thread: what it offers. */
async function row(what) {
  watching = true;
  const e = g.things.all.find((o) => o.name === 'edge');
  await d.find([e.pos.clone()], 'the last row', 2);
  e.interact.use(g);
  await d.until(() => document.querySelector('.ul-choose'), 20);
  const rows = [...document.querySelectorAll('.ul-choose .ul-row')];
  list.push(`       the panel: ${rows.map((r) => r.textContent).join(' | ')}`);
  const e2 = rows.find((r) => r.textContent.includes(what));
  want(e2 && e2.getAttribute('aria-disabled') !== 'true', `offers '${what}'`);
  return e2;
}

await d.start('reed.hook');
await d.wait(1);
let a = await ask();
want(!a.course?.goal.id.startsWith('back'), `before anybody has asked it leads ${a.course ? 'to ' + a.course.goal.id : 'nowhere'}`);
const back = await row('Go back for them');
want(document.querySelectorAll('.ul-choose .ul-row-line').length === absent(n()).length, `names all who are missing: ${absent(n()).length}`);
back.click();
// The town may have to be built yet, and that takes real time.
for (let i = 0; i < 300 && (w.here?.id !== 'selvage.town' || g.moving || g.director?.on); i++) await d.wait(0.2), await new Promise((r) => setTimeout(r, 50));
watching = false;
want(w.here.id === 'selvage.town' && f['end.back'] === 1, 'back in the town, and it has been kept');
let from = null,
  last = '';
for (let i = 0; i < 200; i++) {
  a = await ask();
  if (!a.course) {
    want(false, `${w.here.id}: the thread knows nothing`);
    break;
  }
  const { goal, doors } = a.course;
  if (goal.id !== last) list.push(`---- ${goal.id}, ${doors.length} doors, ${Math.round(a.course.secs)} s`);
  if (last && last !== 'back' && goal.id !== last && absent(n()).includes(last.slice(5))) want(false, `${w.here.id}: leaves off ${last} for ${goal.id}`);
  last = goal.id;
  const how = a.laid?.how ?? 'nothing';
  if (!a.seen || how === 'leans' || how === 'nothing') want(false, `${w.here.id} from ${from}: ${how} to ${doors[0] ?? goal.id}${g.ui.busy ? `, behind ${[...document.querySelectorAll('.ul [role=dialog], .ul .is-in')].map((o) => o.className + ' ' + o.textContent.slice(0, 40)).join(' | ')}` : ''}`);
  if (doors.length) {
    const next = w.atlas.across(w.atlas.doors.get(doors[0]), w.here.id);
    list.push(`       ${w.here.id} > ${doors[0]} (${how})`);
    from = doors[0];
    // With whatever has been picked up since.
    opts.stitches = [...p.stitches].join('+');
    await d.start(next, from);
    continue;
  }
  if (goal.id === 'back') {
    if (w.here.id !== 'reed.hook') {
      const bell = a.laid?.end.thing;
      if (!want(bell?.kind === 'bell-pull', 'the thread ends at a return bell')) break;
      bell.interact.use(g);
      await d.wait(0.5);
      const go = [...document.querySelectorAll('.ul-choose.is-in .ul-row')].find((el) => el.textContent.includes('To the last hook'));
      if (!want(go, 'the seven open the direct ride')) break;
      go.click();
      await d.until(() => w.here.id === 'reed.hook' && !g.moving, 90);
      await d.wait(1);
    }
    break;
  }
  const e = a.laid?.end.thing;
  list.push(`       ${w.here.id}: ${how} to ${e?.planned ?? e?.name ?? e?.kind}`);
  if (!want(!!e, `${w.here.id}: something to go to for ${goal.id}`)) break;
  await act(a.course, e);
  if (d.failed.length > 12) break;
}
want(canTie(n()) && w.here.id === 'reed.hook', `everybody is there, and it leads back to the last row (${w.here.id})`);
if (w.here.id === 'reed.hook') await row('Tie it off');
return { part: 'corners', failed: d.failed.length ? d.failed : 'nothing', log: list };
