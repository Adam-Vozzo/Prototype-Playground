/**
 * The Tuning Room by the Thread of Fate: does it lead to each of the four that hum, to what quiets it, and on to the door when all four have stopped? The hero
 * goes only where it ends, and does there what anybody would: puts a hand on it or stands on it.
 *
 *   node tools/underloom/walk-node.mjs --room harness.tuning --script tools/underloom/checks/fate-tuning.js
 *   node tools/underloom/shot.mjs --room harness.tuning --script tools/underloom/checks/fate-tuning.js --film out/fate/tuning --size 960x540 --hud
 *
 * --query smashed=1  an old save on the stair before the screen was fitted, both crates broken and the Beadle gone.
 */
const q = new URLSearchParams(location.hash.split('?')[1]),
  { giveNotion } = await import('/src/prototypes/underloom/sim/notions.ts'),
  opts = { stitches: 'running+tacking+ladder+catch+bell', events: ['#snarl', '#arrived', '#dowager', '#caught'], budget: 1e6 },
  d = await drive(opts),
  { p, w } = d,
  list = [],
  own = (v) => d.own(v).toArray().map((n) => +n.toFixed(1)).join(', '),
  say = (s) => (list.push(s), console.log(s)),
  /** (The Lens slides in by the browser's clock, not by the game's.) */
  shoot = async (name) => typeof snapshot === 'function' && (await new Promise((r) => setTimeout(r, 350)), g.draw(), await snapshot(name));
const smashed = q.get('smashed') === '1';
if (smashed) await d.start('harness.penitents', 'ha-11');
else await d.start('harness.tuning', 'ha-9');
opts.stitches = undefined;
giveNotion(g, 'fate', 1, true);
if (smashed) await d.until(() => w.sites.get('harness.tuning')?.ready, 12, 'the room behind the stair');
const here = w.sites.get('harness.tuning');
if (smashed) {
  for (const e of g.things.all) if (here.box.containsPoint(e.pos) && ['crate', 'beadle'].includes(e.kind)) e.gone = true;
  await d.wait(0.5);
  say(`starting on ${w.here.id}`);
}
let shots = 0,
  last = '';
/** Holds up the Lens, looks along it, and gives back where it ends. */
async function ask(what) {
  d.still();
  g.input.press('lens', true);
  await d.until(() => g.fate.laid && g.fate.laid.how !== 'leans', 5);
  await d.wait(0.6);
  const l = g.fate.laid;
  if (l) {
    const to = l.feet[Math.min(l.feet.length - 1, 6)];
    g.rigging.yaw = Math.atan2(to.x - p.pos.x, to.z - p.pos.z);
    g.rigging.pitch = 0.25;
    await d.wait(1);
  }
  await shoot(String(++shots).padStart(2, '0') + '-' + what);
  const at = l && ('thing' in l.end ? l.end.thing.pos.clone() : null),
    id = l ? (l.end.id ?? l.end.door) : null;
  say(`${what.padEnd(14)} hero ${own(p.pos).padEnd(18)} ${l ? `${l.how} to ${id}${at ? ' at ' + own(at) : ''}` : g.fate.lost ? 'round the feet' : `NOTHING (lens ${p.lens}, goal ${g.fate.course?.goal.id}, held ${p.move} ${g.ui.busy})`}  ${d.time.toFixed(0)} s`);
  g.input.press('lens', false);
  await d.wait(0.2);
  return { l, at, id };
}
for (let n = 0; n < 16 && !p.has('#tuned'); n++) {
  const { l, at, id } = await ask(last || 'in');
  // The last of them stopped while one was looking: that is all.
  if (p.has('#tuned')) break;
  if (l && l.end.door) {
    const { then } = l.end,
      ends = l.feet.at(-1);
    say(`               back by ${l.end.door}, and there to ${then?.id ?? then?.door ?? 'nothing'}; its last step ${then?.thing ? then.thing.pos.distanceTo(ends).toFixed(1) + ' m from it' : ''}`);
    if (!then?.thing || then.thing.pos.distanceTo(ends) > 3) d.fail('it turns one round, and does not say for what');
    if (!(await d.leave(l.end.door))) break;
    last = 'back-in';
    continue;
  }
  if (!l || !at) { d.fail('it leads nowhere, and the room still hums'); break; }
  if (l.how === 'leans') d.fail(`only leans to ${id}`);
  const hand = g.things.near(at, 1.2).find((e) => e.planned?.startsWith('hush') && e.interact?.ready?.() !== false);
  // To arm's length of it; or on it, if there is nothing there to put a hand on.
  const round = [0, 1.6, -1.6, 3.1].map((a) => at.clone().add({ x: Math.sin(a) * 1.3, y: 0, z: Math.cos(a) * 1.3 }));
  if (!(await d.find(hand ? round : [at, at.clone().setY(here.p(0, 0.1, 0).y)], id, 1))) break;
  if (hand) {
    await d.use();
    last = `hand-on-${id}`;
  } else {
    await d.wait(0.8);
    last = `stands-on-${id}`;
  }
}
await d.wait(2);
say(`tuned ${p.has('#tuned')} after ${d.time.toFixed(0)} s`);
const after = await ask('after');
if (!p.has('#tuned')) d.fail('the chord still holds');
else if (after.id !== 'ha-11') d.fail('the thread did not lead on to the stair');
else if (await d.door('ha-11', d.came)) await d.door('ha-12', 'ha-11');
say(`longest step of the thread ${g.fate.worst.toFixed(1)} ms (${g.fate.why})`);
return { part: 'fate-tuning', failed: d.failed.length ? d.failed : 'nothing', log: list };
