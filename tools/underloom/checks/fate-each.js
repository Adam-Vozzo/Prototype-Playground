/**
 * Is there a thread? In each room it is given the hero holds up the Lens for six seconds where they come in, and again half way along the stored way, and it
 * writes down how long it takes until something hangs there that goes somewhere, and for how long nothing did after that. Run by tools/underloom/fate-each.mjs
 * ([{ room, from, to, has, events, start, mid }]).
 */
const q = new URLSearchParams(location.hash.split('?')[1]),
  jobs = await (await fetch(q.get('jobs'))).json(),
  { giveNotion } = await __load('/src/prototypes/underloom/sim/notions.ts'),
  { afresh } = await __load('/tools/underloom/trace.mjs'),
  along = q.get('along') === '1',
  road = q.get('road') === '1',
  out = [];
let had = [];
g.drawing = false;
for (const j of jobs) {
  // At the last rope the pedal is still down. Ride it up, as the recorded way does.
  const release = road && j.from === 'tr-rope.2' && j.to === 'tr-6',
    events = release ? j.events.filter((e) => e !== '#left') : j.events,
    d = await drive({ stitches: j.has.join('+'), events, budget: 1e6, gentle: true }),
    { p, w } = d,
    r = { ...j, asks: [] };
  out.push(r);
  // Nothing of the one before.
  for (const k of had) delete g.save.flags[k];
  had = Object.keys(j.flags ?? {});
  Object.assign(g.save.flags, j.flags);
  // There is no Lens during Mr Snell's visit. Test the first moment one can use it after learning Catch.
  if (road && j.room === 'creel.run' && j.from === 'catch') g.save.flags['scene.snell.hat'] = 1;
  for (const e of Object.keys(g.save.events)) if (j.flags && !j.events.includes(e)) delete g.save.events[e];
  // Start where the last cut left us. Otherwise both ropes are there every time.
  // From the sluice, over the second rope, the first can still need cutting.
  if (release) delete g.save.events['#left'];
  const cut = release || j.to === 'tr-rope.2' ? 1 : j.from === 'dy-sluice' && j.to === 'tr-rope' ? 2 : 0;
  if (j.room === 'treadles.left') (g.save.rooms[j.room] ??= {}).ropes = cut;
  await afresh(g, d, j.room, JSON.stringify([j.has, events, j.flags, cut, release]));
  if (!(await d.start(j.room, w.atlas.doors.has(j.from) ? j.from : undefined))) {
    r.why = 'could not get in: ' + d.failed[0];
    continue;
  }
  giveNotion(g, 'fate', 1, true);
  const here = w.here;
  if (road && j.to === 'boss' && !here.todos?.length) {
    r.fight = true;
    continue;
  }
  /** Lens up while `during` lasts, looking at what hangs there in every frame. */
  const watch = async (where, during) => {
    const seen = { where, first: null, none: 0, loose: 0, how: '', to: null };
    let none = 0,
      loose = 0,
      up = 0,
      last = d.time;
    const look = () => {
      const dt = d.time - last,
        f = g.fate,
        shown = f.shown || f.lost,
        sure = shown && (road ? f.laid && f.laid.how !== 'leans' : !!f.laid || f.lost);
      last = d.time;
      // Picking something up, or hurt: the Lens is down, and it isn't the thread's fault.
      if (!p.lens) {
        // A lesson can swallow the press. Raise the Lens again when the player has control back.
        if (road && !g.director?.on && !g.ui.talking && !p.learning) g.input.press('lens', true);
        none = loose = up = 0;
        return;
      }
      if (road && w.here === here && f.laid && f.laid.how !== 'leans') {
        const want = w.atlas.doors.has(j.to) && j.to;
        if ((want && f.course?.doors[0] !== want) || (j.goal && f.course?.goal.id !== j.goal))
          seen.turned ??= [f.course?.goal.id, f.course?.doors[0]];
        if (f.laid.end.door && want && f.laid.end.door !== want) seen.turned ??= f.laid.end.door;
        if (j.to.startsWith('tr-rope') && f.laid.end.id !== j.to) seen.turned ??= f.laid.end.id;
      }
      up += dt;
      if (sure && seen.first === null) seen.first = +up.toFixed(2);
      if (f.laid) (seen.how = f.laid.how), (seen.to = f.laid.end.id ?? f.laid.end.door);
      else if (f.lost && !seen.how) seen.how = 'round the feet';
      // The first half second it takes to come up at all.
      if (up < 0.5) return;
      none = shown ? 0 : none + dt;
      loose = sure ? 0 : loose + dt;
      seen.none = Math.max(seen.none, none);
      seen.loose = Math.max(seen.loose, loose);
    };
    d.still();
    g.input.press('lens', true);
    d.each.push(look);
    try {
      if (road && where !== 'along') {
        await d.until(() => seen.first !== null, 6);
        await d.wait(0.4);
      } else if (!(await during()) && where === 'along') r.why = d.failed.at(-1) ?? 'did not reach the door';
    } finally {
      d.each.splice(d.each.indexOf(look), 1);
      g.input.press('lens', false);
    }
    seen.lens = p.lens;
    seen.goal = g.fate.course?.goal.id ?? null;
    seen.asked = g.fate.course?.doors[0] ?? null;
    r.asks.push(seen);
    await d.wait(0.3);
  };
  const stand = async (at) => {
    p.place(w.here.p(at[0], at[1] + 0.2, at[2]), 0);
    await d.until(() => p.grounded, 1.5);
  };
  if (release && j.start) {
    const [x, y, z] = j.start;
    p.place(here.p(x, y + 0.2, z), 0);
    await d.frame();
    if (p.move === 'swim') await d.tap('crouch');
    await d.until(() => p.grounded, 3);
    for (const e of g.things.all) if (!e.gone && e.scan?.().id === 'tr-rope' && here.box.containsPoint(e.pos)) e.cut(g, null);
    await d.frame();
    p.breath = undefined;
  } else if (j.start) await stand(j.start);
  // The room link for a shaft puts the hero beside the opening, on top of the ceiling. In play the
  // boards in the Weights break and the hero is already falling through it (ways/treadles.js).
  if (road && j.from === 'tr-hole') {
    const [x, y, z] = here.doors[j.from].at;
    p.place(here.p(x, y - 2.6, z), 0);
    p.vel.y = -10;
  }
  if (road) {
    // A Hand may offer one word after the fight. The road resumes as soon as the player answers.
    for (const place of here.todos?.flatMap((f) => f() ?? []) ?? []) if (place.aside) (g.save.rooms[j.room] ??= {})['heard.' + place.id] = 1;
  }
  await watch('in', () => d.wait(6));
  if (along && j.to !== j.from && w.atlas.doors.has(j.to)) {
    // The walker needs the lead for the bed, and the same stops for air as the recorded walk.
    const ways = road && (await __load('/tools/underloom/ways/fate.js')).default[j.room],
      path = ways && (ways[j.from + '>' + j.to] ?? ways['>' + j.to]);
    if (road && p.move === 'swim' && p.has('plumb') && j.room.startsWith('treadles.') && here.doors[j.from]) {
      const spawn = here.area.spawns[j.from];
      if (spawn) p.place(spawn.pos.clone(), spawn.yaw);
      await d.frame();
      await d.tap('crouch');
      await d.until(() => p.grounded, 6);
      p.breath = undefined;
    }
    await watch('along', async () => {
      if (release) await d.wait(12);
      return path ? d.go(path) : d.walk(j.to, w.atlas.doors.has(j.from) ? j.from : undefined);
    });
  } else if (j.mid && (!road || j.own)) await stand(j.mid), await watch('mid', () => d.wait(6));
  console.log('.. ' + j.room + ' ' + j.from + ' ' + j.to + ' ' + JSON.stringify(r.asks));
}
console.log('@@' + JSON.stringify(out));
return out.length;
