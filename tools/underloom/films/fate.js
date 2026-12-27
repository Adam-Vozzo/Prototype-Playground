/**
 * The Thread of Fate from Quillon to Wray, at the hero's own eye: walks the way as the walker does, and every so often stands still, holds up the Lens
 * for a second and a bit, and takes a picture. Nothing is posed.
 *
 *   node tools/underloom/shot.mjs --room selvage.town --script tools/underloom/films/fate.js --film out/fate/film --query "every=6"
 *
 * --query  every=   seconds of walking between two looks;  hold= how long the Lens is up before the picture (1.3)
 *          legs=    room:from:to, with commas between; the way to Wray if left out
 *          grow=1   at the first look of each room a picture every fifth of a second, to see it grow
 */
const q = new URLSearchParams(location.hash.split('?')[1]),
  every = +(q.get('every') ?? 6),
  hold = +(q.get('hold') ?? 1.3),
  legs = (q.get('legs') ?? 'selvage.town:quillon:se-hatch,selvage.undercroft:se-hatch:th-hatch,thrums.ropewalk:th-hatch:th-7,thrums.fringe:th-7:dr-road,drifts.lintgate:dr-road:dr-1,drifts.field:dr-1:dr-2,drifts.fold:dr-2:wray').split(',').map((s) => s.split(':')),
  { giveNotion } = await import('/src/prototypes/underloom/sim/notions.ts'),
  notes = [];
let busy = false,
  walked = every,
  n = 0,
  first = true;
const d = await drive({ stitches: (q.get('knows') ?? 'running').replace(/ /g, '+'), events: ['#snarl', '#arrived'], budget: 1e6, gentle: true, afterFrame: async () => {
    if (busy || !on) return;
    walked += 1 / 30;
    if (walked < every || !p.grounded || p.move !== 'ground' || g.moving || g.director?.on || g.ui.talking) return;
    busy = true;
    await look();
    walked = 0;
    busy = false;
  } }),
  { p, w } = d;
let on = false;
async function snap(what) {
  const name = `${String(n++).padStart(3, '0')}-${w.here.id.replace('.', '-')}-${what}`;
  // The Lens slides in by the browser's clock, not by the game's.
  await new Promise((r) => setTimeout(r, 350));
  g.draw();
  await window.snapshot?.(name);
  const l = g.fate.laid;
  notes.push(`${name}: ${d.at.toArray().map((v) => v.toFixed(1))} ${l ? `${l.how} to ${l.end.door ?? l.end.thing.kind}` : 'nothing yet'}, longest step ${g.fate.worst.toFixed(1)} ms (${g.fate.why})`);
}
async function look(what = 'look') {
  const { x, y } = g.input.virtual,
    keys = ['jump', 'dash', 'crouch', 'aim'].filter((k) => g.input.held(k));
  g.input.virtual.x = g.input.virtual.y = 0;
  for (const k of keys) g.input.press(k, false);
  g.input.press('lens', true);
  // Whoever raises it looks along the thread, once there is one.
  const turn = () => {
    const l = g.fate.laid;
    if (!l) return;
    let far = 0,
      i = 1;
    for (; i < l.feet.length - 1 && far < 5; i++) far += l.feet[i].distanceTo(l.feet[i - 1]);
    const to = l.feet[i],
      want = Math.atan2(to.x - p.pos.x, to.z - p.pos.z);
    g.rigging.yaw += Math.atan2(Math.sin(want - g.rigging.yaw), Math.cos(want - g.rigging.yaw)) * 0.14;
  };
  for (let t = 0; t < hold; t += 1 / 30) {
    turn();
    await d.frame();
    if (q.has('grow') && first && Math.round(t * 30) % 6 === 5) await snap('grow');
  }
  first = false;
  await snap(what);
  g.input.press('lens', false);
  for (let t = 0; t < 0.4; t += 1 / 30) await d.frame();
  g.input.virtual.x = x;
  g.input.virtual.y = y;
}
for (const [room, from, to] of legs) {
  const door = w.atlas.doors.has(from);
  await d.start(room, door ? from : undefined);
  giveNotion(g, 'fate', 1, true);
  const person = (who) => g.things.all.find((e) => e.kind === who && e.tags.has('npc'));
  if (!door) {
    const e = person(from);
    p.place(e.pos.clone().add(new T.Vector3(Math.sin(e.yaw ?? 0) * 1.8, 0.3, Math.cos(e.yaw ?? 0) * 1.8)), e.yaw ?? 0);
    await d.until(() => p.grounded, 3);
  }
  first = true;
  on = true;
  walked = every - 0.5;
  const told = (await import(`/tools/underloom/ways/${room.split('.')[0]}.js`)).default[room]?.['>' + to],
    ok = w.here.doors[to] ? await d.walk(to, from) : told ? await d.go(told) : await d.thing(to);
  if (!ok) notes.push(`${room} ${from} > ${to}: ${d.failed.at(-1)}`);
  d.still();
  busy = true;
  await look('end');
  busy = false;
  on = false;
}
return notes.join('\n');
