/**
 * The Roll's own rules, tried out: whoever is woven moves only while nobody looks, and through the Lens; the dance can be danced to its end by
 * somebody who turns away at the right place; the press flattens nobody who waits for it.
 *
 *   node tools/underloom/shot.mjs --room roll.outer --script tools/underloom/checks/roll.js
 */
const d = await drive({ stitches: 'running+unpick', events: ['tinea'] }),
  { w, p } = d,
  out = { wrong: [] },
  say = (ok, what) => ok || out.wrong.push(what),
  { crowds } = await import('/src/prototypes/underloom/world/regions/roll/woven.ts');
/** Turn the camera, as a hand would. */
const look = async (yaw, s = 0.5) => {
  for (let i = 0; i < s * 30; i++) {
    g.rigging.yaw = yaw;
    g.rigging.pitch = 0.1;
    await d.frame();
  }
};
const crowd = (kind) => [...crowds].reverse().find((c) => c.room === w.here.id && c.all.some((o) => o.act === kind)),
  spot = (o) => o.x;

// A crowd holds still in view, comes nearer out of it.
await d.start('roll.outer', [0, 14.05, -4]);
let c = crowd('crowd');
const those = c.all.filter((o) => o.act === 'crowd' && o.at.y > w.here.p(0, 13, 0).y);
await look(Math.PI, 1);
const seen = those.filter((o) => c.seen(o));
out.crowd = { all: those.length, seen: seen.length };
say(seen.length > 1, 'nobody of the crowd is in view from the platform');
let was = seen.map(spot);
await look(Math.PI, 2);
say(seen.every((o, i) => Math.abs(spot(o) - was[i]) < 0.01), 'somebody in view moved');
p.place(w.here.p(16, 14.05, -4), 0);
await look(0, 0.5);
was = those.map(spot);
await look(0, 4);
const moved = those.filter((o, i) => Math.abs(spot(o) - was[i]) > 0.5).length;
out.crowd.moved = moved;
say(moved > 4, `only ${moved} came along behind her back`);
// Through the Lens.
await look(Math.PI, 0.5);
p.place(w.here.p(4, 14.05, -4), Math.PI);
d.press('lens');
await look(Math.PI, 0.3);
was = those.map(spot);
await look(Math.PI, 3);
say(p.lens, 'the Lens is not up');
say(those.some((o, i) => c.seen(o) && Math.abs(spot(o) - was[i]) > 0.3), 'nobody went on through the Lens');
d.press('lens', false);

// The dance: stand in the empty place, turn your back on them all.
await d.start('roll.rubbings', 'ro-2');
c = [...crowds].find((q) => q.room === w.here.id && q.gap);
out.dance = { turns: 0 };
for (let n = 0; n < 24 && !c.won(); n++) {
  const at = c.gap();
  if (p.pos.distanceTo(at) > 1) await d.reach(at.clone(), '', null, { quiet: true, most: 8, near: 0.7 });
  d.still();
  // Her back to the set, which bends: whichever way has the fewest of them in it.
  const before = (yaw) => c.all.filter((o) => ((a) => Math.cos(a) > 0.5)(Math.atan2(o.at.x - at.x, o.at.z - at.z) - yaw)).length,
    ways = Array.from({ length: 8 }, (_, i) => (i * Math.PI) / 4);
  await look(ways.sort((a, b) => before(a) - before(b))[0], 1.4);
  out.dance.turns++;
}
say(c.won(), `the dance was not won in ${out.dance.turns} turns`);
await d.wait(0.5);
say([...g.things.all].some((e) => e.planned === 'ro-notion-partner'), 'the partner is not there');

// The press: stand well clear, then under it when it is up, for a whole stroke: once flattened, and alive.
await d.start('roll.presser', 'ro-4');
const hp = p.hp;
g.cheats.god = false;
p.place(w.here.p(-7, 5.2, 0.6), 0);
await d.wait(6);
g.cheats.god = true;
out.press = { was: hp, is: p.hp, at: d.at.toArray().map((v) => +v.toFixed(1)) };
say(p.hp < hp && p.hp > 0, 'the press did nothing, or too much');

// What the loom does when the thread is let go.
await d.start('roll.core', 'ro-8');
g.done('#row');
await d.wait(6);
out.wrong.push(...(w.here.trouble ?? []));
return out;
