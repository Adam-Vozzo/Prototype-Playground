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
  out = [];
let had = [];
g.drawing = false;
for (const j of jobs) {
  const d = await drive({ stitches: j.has.join('+'), events: j.events, budget: 1e6, gentle: true }),
    { p, w } = d,
    r = { ...j, asks: [] };
  out.push(r);
  // Nothing of the one before.
  for (const k of had) delete g.save.flags[k];
  had = Object.keys(j.flags ?? {});
  Object.assign(g.save.flags, j.flags);
  for (const e of Object.keys(g.save.events)) if (j.flags && !j.events.includes(e)) delete g.save.events[e];
  await afresh(g, d, j.room, JSON.stringify([j.has, j.events, j.flags]));
  if (!(await d.start(j.room, w.atlas.doors.has(j.from) ? j.from : undefined))) {
    r.why = 'could not get in: ' + d.failed[0];
    continue;
  }
  giveNotion(g, 'fate', 1, true);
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
        sure = shown && (!!f.laid || f.lost);
      last = d.time;
      // Picking something up, or hurt: the Lens is down, and it isn't the thread's fault.
      if (!p.lens) return void (none = loose = up = 0);
      up += dt;
      if (sure && seen.first === null) seen.first = +up.toFixed(1);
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
      await during();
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
  if (j.start) await stand(j.start);
  await watch('in', () => d.wait(6));
  if (along && j.to !== j.from && w.atlas.doors.has(j.to)) await watch('along', () => d.walk(j.to, w.atlas.doors.has(j.from) ? j.from : undefined));
  else if (j.mid) await stand(j.mid), await watch('mid', () => d.wait(6));
  console.log('.. ' + j.room + ' ' + JSON.stringify(r.asks));
}
console.log('@@' + JSON.stringify(out));
return out.length;
