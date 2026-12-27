/**
 * What the Thread of Fate leads to inside the rooms where something is to be done: the pumps, the two treadles, the names, the last rooms and every fight on
 * its road. In each the hero comes in by the door the road comes by and asks; then part of it is done for them and they ask again. Stands for itself:
 * whether one gets there on foot is fate-follow.js's to say.
 *
 *   node tools/underloom/walk-node.mjs --room dye.woad --script tools/underloom/checks/fate-rooms.js [--query only=pumps+truth]
 */
const q = new URLSearchParams(location.hash.split('?')[1]),
  only = (q.get('only') ?? '').split(/[ +]/).filter(Boolean),
  { giveNotion } = await import('/src/prototypes/underloom/sim/notions.ts'),
  { fightOf } = await import('/src/prototypes/underloom/bosses/index.ts'),
  all = 'running+tacking+ladder+catch+bell',
  list = [];
const opts = { stitches: all, events: [], budget: 1e6, gentle: true },
  d = await drive(opts),
  { p, w } = d;
giveNotion(g, 'fate', 1, true);
const want = (ok, what) => (list.push(`${ok ? 'ok  ' : 'NOT '} ${what}`), console.log(list.at(-1)), ok || d.fail(what), ok),
  put = async (at, secs = 0.3) => (p.place(at.clone(), p.yaw), p.vel.set(0, 0, 0), await d.wait(secs));
/** Where it goes from here: an id, 'here' for the ring round the feet, 'nothing'. */
async function ask() {
  d.still();
  g.input.press('lens', true);
  await d.until(() => g.fate.laid && g.fate.laid.how !== 'leans', 4);
  await d.wait(0.8);
  const l = g.fate.laid,
    how = l ? l.how : '',
    id = l ? (l.end.id ?? l.end.door) : g.fate.lost ? 'here' : g.fate.shown ? 'feels about' : 'nothing';
  g.input.press('lens', false);
  await d.wait(0.4);
  return { id, how, l, says: `${id}${how ? ` (${how})` : ''}${l?.end.then ? `, then ${l.end.then.id ?? l.end.then.door}` : ''}` };
}
/** Only with shot.mjs. */
const shoot = async (name) => {
  if (typeof snapshot !== 'function') return;
  const l = g.fate.laid;
  g.input.press('lens', true);
  await d.wait(0.8);
  const to = l?.feet[Math.min(l.feet.length - 1, 6)];
  if (to) (g.rigging.yaw = Math.atan2(to.x - p.pos.x, to.z - p.pos.z)), (g.rigging.pitch = 0.25);
  await d.wait(1);
  await new Promise((r) => setTimeout(r, 350));
  g.draw();
  await snapshot(name);
  g.input.press('lens', false);
  await d.wait(0.2);
};
const leads = async (to, when) => {
  const a = await ask();
  want(a.id === to && a.how !== 'leans', `${w.here.id}, ${when}: to ${a.says}${a.id === to ? '' : `, and not to ${to} (goal ${g.fate.course?.goal.id})`}`);
  return a.l;
};
/** On foot to a door and through it. */
const out = async (door, from) => {
  const room = w.here;
  if (!(await d.walk(door, from))) return false;
  return w.here !== room || (await d.leave(door), w.here !== room);
};
/** A room as it is when the road gets there: with these stitches, after these events. */
async function begin(room, door, stitches, events) {
  opts.stitches = stitches;
  opts.events = events.map((e) => '#' + e);
  await d.start(room, door);
  giveNotion(g, 'fate', 1, true);
  await d.wait(0.5);
}
const early = ['snarl', 'arrived', 'dowager', 'caught'],
  parts = {
    /** Played, by the thread alone: to the posts, to the jar when it has fallen short, back to the posts with it. */
    async pumps() {
      await begin('dye.woad', 'dy-5', all + '+toll', [...early, 'tuned', 'provost']);
      const t0 = d.time,
        go = async (l, name) => {
          const at = l.end.thing.pos.clone();
          return d.find([0, 1.6, -1.6, 3.1].map((a) => at.clone().add({ x: Math.sin(a) * 0.9, y: 0, z: Math.cos(a) * 0.9 })), name, 1);
        },
        jars = () => g.things.all.filter((e) => e.name?.startsWith('woad-jar') && !e.gone);
      let l = await leads('gap', 'coming in');
      await shoot('01-in');
      if (!l || !(await go(l, 'the posts'))) return;
      await shoot('02-between-the-posts');
      d.still();
      await d.wait(11);
      want(!p.has('#pumps'), 'dry, it falls short');
      const near = jars().sort((a, b) => a.pos.distanceTo(p.pos) - b.pos.distanceTo(p.pos))[0].name;
      l = await leads(near, 'it has fallen short twice');
      await shoot('03-to-the-jar');
      if (!l || !(await go(l, 'the jar'))) return;
      const at = l.end.thing.pos;
      for (let i = 0; i < 20 && Math.hypot(at.x - p.pos.x, at.z - p.pos.z) > 0.8; i++) d.lean(at, 0.5), await d.wait(0.05);
      d.still();
      p.yaw = Math.atan2(at.x - p.pos.x, at.z - p.pos.z);
      await d.tap('use');
      await d.wait(0.6);
      if (!want(!!p.carrying, `the jar is in their arms (${p.carrying?.name}; ${at.toArray().map((n) => n.toFixed(1))}, hero ${p.pos.toArray().map((n) => n.toFixed(1))}, prompt ${g.ui.prompt ?? ''})`)) return;
      l = await leads('gap', 'with the jar');
      await shoot('04-back-with-it');
      if (!l || !(await go(l, 'the posts, with the jar'))) return;
      d.still();
      p.yaw = Math.atan2(l.end.thing.pos.x - p.pos.x, l.end.thing.pos.z - p.pos.z);
      await d.tap('use');
      await d.wait(0.6);
      // Set down whole between them it carries nothing: so it is broken there.
      const set = jars().find((e) => e.name === near);
      for (let n = 0; n < 6 && !set.gone; n++) {
        for (let i = 0; i < 20 && Math.hypot(set.pos.x - p.pos.x, set.pos.z - p.pos.z) > 0.9; i++) d.lean(set.pos, 0.5), await d.wait(0.05);
        d.still();
        p.yaw = Math.atan2(set.pos.x - p.pos.x, set.pos.z - p.pos.z);
        await d.tap('strike');
        await d.wait(0.5);
      }
      want(set.gone, 'and it is broken between the posts');
      await d.until(() => p.has('#pumps'), 14);
      want(p.has('#pumps'), `the pumps run, ${(d.time - t0).toFixed(0)} s after coming in`);
      await d.wait(1);
      l = await leads('dy-9', 'with the pumps running');
      await shoot('05-on');
      if (!l || !want(await out('dy-9', 'dy-5'), 'and out by that door')) return;
      await d.wait(0.5);
      l = await leads('dy-10', 'in the lift');
      await shoot('06-lift');
      if (!want(await out('dy-10', 'dy-9'), 'down it')) return;
      await d.wait(0.5);
      await leads('wick', 'in the boiler');
      await shoot('07-boiler');
    },
    /** Every jar broken on the way: through the pool of it, and blue back to the posts. */
    async pool() {
      await begin('dye.woad', 'dy-5', all + '+toll', [...early, 'tuned', 'provost']);
      if (p.has('#pumps')) return want(true, 'the pumps ran already: ask for this one by itself');
      const jars = g.things.all.filter((e) => e.name?.startsWith('woad-jar')),
        one = g.things.all.find((e) => e.name === 'contact-1').pos;
      await put(one.clone().add({ x: -1.4, y: 0, z: 1.5 }), 12);
      for (const e of jars) e.hit({ kind: 'strike', damage: 9, from: p, dir: p.vel.clone().set(0, -1, 0), at: e.pos.clone(), knock: 0 }, g);
      await d.wait(1);
      want(jars.every((e) => e.gone), 'the jars are broken');
      const l = await leads('pool', 'after that');
      if (!l) return;
      await put(l.end.thing.pos, 1.5);
      want(!!p.traits?.conductive, 'blue');
      await leads('gap', 'and blue');
    },
    async left() {
      // The default spawn is the sluice, beside the other mooring. Come by the Crank Hall.
      await begin('treadles.left', 'tr-6', all + '+toll+wick+plumb', [...early, 'tuned', 'provost', 'pumps', 'dyer']);
      const l = await leads('tr-rope', 'coming in');
      const ropes = g.things.all.filter((e) => !e.gone && (e.name === 'tr-rope' || e.scan?.().id === 'tr-rope'));
      want(ropes.length === 2, `${ropes.length} moorings`);
      const first = ropes.sort((a, b) => a.pos.distanceTo(l?.end.thing.pos ?? p.pos) - b.pos.distanceTo(l?.end.thing.pos ?? p.pos))[0];
      first.cut(g, null);
      await d.wait(0.5);
      await leads('tr-rope.2', 'one of them cut');
    },
    async right() {
      await begin('treadles.right', undefined, all + '+toll+wick+plumb', [...early, 'tuned', 'provost', 'pumps', 'dyer', 'left']);
      await leads('tr-vent', 'coming in');
    },
    async truth() {
      await begin('roll.names', undefined, all + '+toll+wick+plumb+unpick', [...early, 'tuned', 'provost', 'pumps', 'dyer', 'left', 'right', 'treadler', 'reader']);
      const l = await leads('ro-page-names', 'coming in'),
        page = l && g.things.all.find((e) => e.planned === 'ro-page-names');
      if (!page) return;
      await put(page.pos);
      await d.until(() => page.gone, 3);
      await d.until(() => !g.ui.busy, 20);
      if (!p.has('#truth')) await leads('list', 'with the page read');
    },
    async row() {
      await begin('roll.core', undefined, all + '+toll+wick+plumb+unpick', [...early, 'tuned', 'provost', 'pumps', 'dyer', 'left', 'right', 'treadler', 'reader', 'truth']);
      await leads('ro-core-thread', 'coming in');
    },
    async end() {
      await begin('reed.hook', undefined, all + '+toll+wick+plumb+unpick', [...early, 'tuned', 'provost', 'pumps', 'dyer', 'left', 'right', 'treadler', 'reader', 'truth', 'row', 'finisher']);
      await leads('edge', 'coming in');
    },
    dowager: () => fight('creel.dowager', 'dowager', 'running+tacking+ladder', ['snarl', 'arrived']),
    async provost() {
      await fight('harness.court', 'provost', all, [...early, 'tuned']);
      // It is over: the clapper first, then the one who gave it, until somebody has spoken with them.
      const f = fightOf(g);
      await d.until(() => f.stage === 'over', 60);
      if (!want(p.has('#provost'), 'the Provost is done')) return;
      await leads('toll', 'when it is over');
      const toll = g.things.all.find((e) => e.planned === 'toll');
      if (!toll) return;
      await put(toll.pos, 2);
      await d.until(() => p.has('toll') && !g.ui.busy, 20);
      await leads('provost', 'with the clapper');
      const him = g.things.all.find((e) => e.kind === 'provost');
      him.interact.use(g);
      await d.wait(1);
      await d.until(() => !g.ui.busy, 60);
      const a = await ask();
      want(!!a.l?.end.door, `and after a word with them on, to ${a.says}`);
    },
    dyer: () => fight('dye.redroom', 'murrey', all + '+toll+wick', [...early, 'tuned', 'provost', 'pumps']),
    treadler: () => fight('treadles.foot', 'treadler', all + '+toll+wick+plumb', [...early, 'tuned', 'provost', 'pumps', 'dyer', 'left', 'right']),
    reader: () => fight('cards.reading', 'reader', all + '+toll+wick+plumb', [...early, 'tuned', 'provost', 'pumps', 'dyer', 'left', 'right', 'treadler']),
    finisher: () => fight('reed.fell', 'snell', all + '+toll+wick+plumb+unpick', [...early, 'tuned', 'provost', 'pumps', 'dyer', 'left', 'right', 'treadler', 'reader', 'truth', 'row']),
  };
async function fight(room, id, stitches, events) {
  await begin(room, undefined, stitches, events);
  const f = fightOf(g);
  want(f?.stage === 'asleep', `${id} is ${f?.stage}`);
  const l = await leads(id, 'coming in');
  if (!l) return;
  // On to its end, and wait for what comes.
  await put(l.feet.at(-1).clone().setY(l.feet.at(-1).y + 0.05), 0.5);
  await d.until(() => f.on || f.stage === 'waits', 60);
  want(f.on || f.stage === 'waits', `at its end it begins (${f.stage})`);
  const a = await ask();
  want(a.id === 'nothing', `while it is on: ${a.says}`);
  if (id !== 'provost') return;
  while (f.on && f.stage !== 'over' && d.time < 400) {
    f.parts.forEach((o) => o.e.hit({ kind: 'strike', damage: 50, from: p, dir: p.vel.clone().set(0, 0, 1), at: o.e.pos.clone(), knock: 0 }, g));
    await d.wait(0.5);
    if (!f.on) await d.until(() => f.on || f.stage === 'over', 30);
  }
}
for (const [name, go] of Object.entries(parts)) {
  if (only.length && !only.includes(name)) continue;
  try {
    await go();
  } catch (e) {
    want(false, `${name}: ${e.stack.split('\n').slice(0, 3).join(' ')}`);
  }
}
list.push(`longest step of the thread ${g.fate.worst.toFixed(1)} ms (${g.fate.why})`);
return { part: 'fate-rooms', failed: d.failed.length ? d.failed : 'nothing', log: list };
