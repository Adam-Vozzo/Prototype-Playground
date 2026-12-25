/**
 * A first visit, staged (fauna/staging.ts). A Shuttlejaw hunts a Nib in front of a hero it hasn't noticed; a Nib sleeps until he is too near,
 * looks up, and runs where its part says; then both are animals like any other, and nobody plays anything twice.
 *
 *   node tools/underloom/shot.mjs --area sampler --script tools/underloom/checks/staged.js
 */
const { pen, V } = await import('/tools/underloom/pen.ts');
const { ecosystem } = await import('/src/prototypes/underloom/fauna/warden.ts');
const failed = [],
  out = {},
  p = g.player,
  DT = 1 / 30;
const expect = (ok, what) => void (ok || failed.push(what));
const marks = { jaw: [V(0, 0.05, -10), 0], nib: [V(4, 0.05, -4), 1], bed: [V(-10, 0.05, 6), 2], hole: [V(-12, 0.05, -12), 0], door: [V(0, 0.05, 15), Math.PI] };
const mark = (n) => ({ at: marks[n][0], yaw: marks[n][1] });
const cast = (part) => ({ part, ...mark(part.at), mark });
const parts = [
  { who: 'shuttlejaw', at: 'jaw', does: [{ act: 'idle', for: 1.5 }, { hunts: 'nib', for: 20 }, { to: 'jaw' }, { act: 'idle', for: 2 }] },
  { who: 'nib', at: 'nib', does: [{ act: 'eat' }] },
  { who: 'nib', at: 'bed', does: [{ act: 'sleep' }], minds: 3.5, then: [{ act: 'alert', at: 'hero', for: 0.7 }, { to: 'hole', speed: 4, act: 'flee' }] },
];
const s = await pen(g, { half: 18 });
g.cheats.god = true;
p.place(V(0, 0.05, 300), Math.PI);
const played = [];
const w = await ecosystem(g, { counts: { nib: 0 }, bounds: g.area.bounds, dens: { nib: [V(12, 0.05, 12)] }, still: true, staged: parts.map(cast), played: (c) => played.push(c.part.at) });
const who = (at) => s.creatures.find((c) => c.trailhead.distanceTo(marks[at][0]) < 0.3);
const [jaw, food, bed] = ['jaw', 'nib', 'bed'].map(who);
expect(jaw && food && bed, 'not everybody is where their part begins');

/* Nobody has come yet: they are at it already, and it doesn't move on. */
g.run(8, () => p.pos.z < 200 && p.place(V(0, 0.05, 300), 0));
out.waiting = [jaw, food, bed].map((c) => c.act + ' ' + c.doing);
expect(jaw.pos.distanceTo(marks.jaw[0]) < 0.6 && bed.act === 'sleep' && bed.asleep, 'they began without the hero');

/* He stands in the door. */
p.place(marks.door[0].clone(), Math.PI);
let t = 0,
  told = false,
  eaten = 0,
  noticed = false;
for (; t < 30 && !jaw.meals; t += DT) {
  g.run(DT);
  told ||= jaw.menace > 0.5 && jaw.target === food;
  noticed ||= jaw.target === p || jaw.known.some((k) => k.who === p && k.ghost.visible);
}
eaten = t;
out.hunt = { eaten: +eaten.toFixed(1), told, noticed, bed: bed.act };
expect(jaw.meals, 'the hunt in front of him comes to nothing');
expect(!noticed, 'the hunter noticed him from the door');
expect(bed.act === 'sleep', 'the sleeper woke of it');

// Its part over it is a Shuttlejaw again, and would have the sleeper for afters.
const jawAfter = (g.run(6), { played: played.includes('jaw'), rapt: jaw.rapt, kept: jaw.tags.has('kept') });
out.jawAfter = jawAfter;
expect(jawAfter.played && jawAfter.rapt === null && !jawAfter.kept, 'the hunter still has a part');
jaw.gone = true;

/* Up to the one asleep: at five metres nothing, at two it looks up and goes where it was told. */
p.place(V(-10, 0.05, 11), Math.PI);
g.run(2);
expect(bed.act === 'sleep', 'it wakes at five metres and was told three and a half');
p.place(V(-10, 0.05, 7.6), Math.PI);
const acts = [];
for (t = 0; t < 16 && !played.includes('bed'); t += DT) {
  g.run(DT);
  if (acts.at(-1) !== bed.act) acts.push(bed.act);
}
out.woken = { acts, after: +t.toFixed(1), hole: +bed.pos.distanceTo(marks.hole[0]).toFixed(1) };
expect(acts.includes('alert') && bed.pos.distanceTo(marks.hole[0]) < 1.2, 'woken, it does not do what its part says');

/* Over: their own again, and safe from nobody. */
p.place(V(0, 0.05, 300), 0);
g.run(12, () => p.pos.z < 200 && p.place(V(0, 0.05, 300), 0));
w.curtain();
out.after = { played, doing: [bed].map((c) => c.doing), rapt: [bed].map((c) => c.rapt), kept: [bed].map((c) => c.tags.has('kept')) };
expect(played.includes('jaw') && played.includes('nib') && played.includes('bed'), 'somebody still has a part: ' + played);
expect([bed].every((c) => c.rapt === null && !c.tags.has('kept') && c.behaviours.every((b) => b.name !== 'busy')), 'a part leaves something behind');
return { ok: !failed.length, failed, ...out };
