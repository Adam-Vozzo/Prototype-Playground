/**
 * The real hero, with real input, through the Treadles: in by every way in, with the least that gets one that far.
 *
 *   node tools/underloom/shot.mjs --room treadles.drygallery --script tools/underloom/checks/treadles.js --query part=hole
 *
 * Parts are listed below; several with commas. `failed` should say 'nothing'. Ways that aren't walking or swimming are in ways/treadles.js.
 */
const q = new URLSearchParams(location.hash.split('?')[1]),
  asked = (q.get('part') ?? 'hole').split(',');
const PEDALS = ['#left', '#right'],
  ALL = [...PEDALS, '#treadler'];
/** What somebody has with them, where they come in, and where they go: doors, or something to do. Then what has happened. */
const parts = {
  // Fell through some boards in the first hour: nothing but a needle, in the dark. Home by the stairs.
  hole: ['running', 'drygallery', 'tr-hole', [fall, 'tr-door']],
  // As far as the bell, by a ladder or by a line, and back out again without the soles.
  ladder: ['running+ladder', 'drygallery', 'tr-door', ['tr-1', 'tr-2', 'tr-2', 'tr-1', 'tr-door']],
  catch: ['running+catch', 'drygallery', 'tr-door', ['tr-1', 'tr-3', 'tr-3', 'tr-1', 'tr-door']],
  // Over the broken rail with no more than the dash, down the tall house's roof and in at its window; on to the bell, and home with nothing new.
  over: ['running', 'drygallery', 'tr-door', ['tr-1', 'tr-2', 'tr-2', 'tr-3', 'tr-3', 'tr-1', 'tr-door']],
  overlow: ['running', 'drygallery', 'tr-door', ['tr-1', 'tr-2', 'tr-2', 'tr-3', 'tr-3', 'tr-1', 'tr-door'], ALL],
  bell: ['running+ladder', 'divingbell', 'tr-3', [bell, 'tr-4', 'tr-5']],
  stairs: ['running+plumb', 'divingbell', 'tr-3', ['tr-4', 'tr-5', 'tr-9', 'tr-10', 'tr-4', 'tr-3']],
  kelp: ['running+plumb', 'eelrace', 'tr-9', ['tr-11', 'tr-12', 'mo-root']],
  root: ['running+plumb', 'kelp', 'mo-root', ['tr-12', 'tr-11', 'tr-9', 'tr-5', 'tr-4']],
  left: ['running+plumb', 'left', 'tr-6', [left, 'dy-sluice']],
  sluice: ['running+plumb', 'left', 'dy-sluice', ['tr-6']],
  right: ['running+plumb', 'right', 'tr-7', [right, 'tr-17']],
  rightway: ['running+plumb', 'right', 'tr-7', ['tr-17', 'tr-17', 'tr-7']],
  chapel: ['running+plumb', 'chapel', 'tr-8', ['tr-13'], PEDALS],
  // Afterwards.
  home: ['running+plumb', 'foot', 'tr-13', ['tr-14', 'tr-climb'], ALL],
  low: ['running+plumb', 'crankhall', 'tr-5', ['tr-15', 'tr-16', 'tr-2'], ALL],
  dry: ['running+plumb', 'divingbell', 'tr-3', ['tr-4', 'tr-5', 'tr-5', 'tr-4', 'tr-3'], ALL],
  hall: ['running+plumb', 'crankhall', 'tr-5', ['tr-6', 'dy-sluice'], ALL],
  roll: ['running+plumb', 'right', 'tr-7', ['tr-17', 'ro-treadles'], ALL],
  back: ['running+plumb', 'chapel', 'tr-13', ['tr-8', 'tr-15'], ALL],
};
/** Water over a point of this room, in the room's own metres. */
const tide = (d, x = 0, y = 0.3, z = 0) => {
  const at = d.g.solids.zone('water', d.w.here.p(x, y, z));
  return at ? +(at.box.max.y - d.w.here.p(0, 0, 0).y).toFixed(1) : 0;
};
/** Through the hole in the ceiling, into the water, and up again. */
async function fall(d) {
  const { g, w, p } = d;
  // Where the game puts one for a link to that door is on the boards next to the hole. What people do is come through it.
  p.place(w.here.p(6, 37.4, 4), 0);
  if (!(await d.until(() => p.move === 'swim', 8, 'the water'))) return false;
  await d.wait(1.5);
  // The bottom of the stairs home, from where one comes up: how far, and is anything in the way?
  const foot = w.here.p(-0.4, 16.4, 7.6),
    eye = p.pos.clone().setY(p.pos.y + p.height),
    way = foot.clone().sub(eye),
    hit = g.solids.ray(eye, way.clone().normalize(), way.length() - 0.4);
  d.log.push(`came up at ${d.at.toArray().map((n) => +n.toFixed(1))} with ${p.hp} of ${p.hpMax}, ${way.length().toFixed(1)} m from the stage, ${hit ? 'which is hidden' : 'in plain view'}`);
  return !hit || d.fail('the stairs home cannot be seen');
}
/** Take the soles, ride down with the air there is, and step out through the floor. */
async function bell(d) {
  const { g, w, p } = d;
  // Out along the tongue and in at its door. The walker finds no floors of its own on a thing that moves.
  if (!(await d.to(5, 12, 0)) || !(await d.to(-0.4, 12, 0)) || !(await d.to(-5.2, 12, 0))) return false;
  if (!(await d.until(() => p.has('plumb'), 3))) await d.use('item');
  if (!(await d.until(() => p.has('plumb'), 8, 'the soles'))) return false;
  if (!(await d.to(-4.6, 12, 1.4))) return false;
  if (!(await d.use('lever'))) return false;
  if (!(await d.until(() => d.at.y < 3.2, 20, 'the bell to go down'))) return false;
  if (p.breath !== undefined) return d.fail('there is no air in the bell');
  await d.to(-3, 2.2, 0, 'swim');
  d.log.push(`water in the bell's hole at ${tide(d, -3, 0.3, 0)}, outside at ${tide(d, 8, 0.3, 8)}`);
  g.persist();
  return true;
}
/** Through the ropes, and see what it does. */
async function left(d) {
  const { g, w, p, T } = d,
    ropes = () => g.things.all.filter((e) => !e.gone && e.hit && w.here.box.containsPoint(e.pos) && e.scan?.().id === 'tr-rope');
  if (ropes().length !== 2) return d.fail(`there are ${ropes().length} ropes`);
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
    if (!(await d.until(() => p.grounded, 12, 'the pedal'))) return false;
    for (let i = 0; i < 12 && !e.gone; i++) {
      d.lean(e.pos, 0.3);
      await d.tap('strike', 0.05);
      d.still();
      await d.wait(0.45);
    }
    if (!e.gone) return d.fail('it did not go through the rope');
  }
  const y = d.at.y;
  await d.until(() => !!g.save.events['#left'], 2, 'the event');
  await d.wait(13);
  d.log.push(`stood at ${y.toFixed(1)}, and now at ${d.at.y.toFixed(1)}, breath ${p.breath?.toFixed(2)}`);
  return true;
}
/** Air into the tub, and out before the ceiling comes down to meet it. */
async function right(d) {
  const { g, w } = d;
  if (!(await d.find([w.here.p(3.4, 17.6, -3.6)], 'the vent'))) return false;
  d.log.push(`water under the lid at ${tide(d, 10, 0.3, 8)}`);
  if (!(await d.use('lever'))) return false;
  await d.wait(34);
  d.log.push(`and then at ${tide(d, 10, 0.3, 8)}, hero at ${d.at.toArray().map((n) => +n.toFixed(1))}, ${g.player.move}`);
  return true;
}

const name = asked[visit ?? 0];
if (!name) return 'that was all of them';
const [knows, room, door, todo, events = []] = parts[name],
  d = await drive({ stitches: knows, events, tell: !!q.get('tell') });
await d.start('treadles.' + room, door);
for (const step of todo) {
  const ok = typeof step === 'string' ? await d.through([step]) : await step(d);
  d.log.push(`${typeof step === 'string' ? step : step.name}: ${ok === false ? 'no' : 'yes'}, ${d.time.toFixed(0)} s`);
  if (ok === false || d.late()) break;
}
return { part: name, ...d.report(), trouble: [...d.w.sites.values()].flatMap((s) => s.trouble).map((t) => t.slice(0, 300)) };
