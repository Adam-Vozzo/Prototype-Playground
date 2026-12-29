/**
 * Whom does one meet on the main road? The road the Thread of Fate leads, room after room and in by the road's own doors, with the rooms next door made ahead as
 * in the game. The hero is moved along the thread at a run. Run by tools/underloom/life-road.mjs.
 *
 * before=1: with animals falling out of the world below the hero's room instead of their own, as it was until 4bf3f28a.
 */
const q = new URLSearchParams(location.hash.split('?')[1]),
  jobs = await (await fetch(q.get('jobs'))).json(),
  load = globalThis.__load ?? ((f) => import(f)),
  { giveNotion } = await load('/src/prototypes/underloom/sim/notions.ts'),
  { Creature } = await load('/src/prototypes/underloom/fauna/creature.ts'),
  { afresh } = await load('/tools/underloom/trace.mjs'),
  { made } = await load('/src/prototypes/underloom/fauna/fauna.ts'),
  before = q.get('before') === '1',
  opts = { stitches: jobs[0].has.join('+'), events: jobs[0].events, budget: 1e7, gentle: true },
  d = await drive(opts),
  { p, w } = d,
  out = [],
  RUN = 6,
  /** How far one makes out what an animal is about, indoors and in the open. */
  SEES = { in: 22, out: 40 };
if (before) Creature.prototype.bottom = function () { return this.game.area.floor; };
g.drawing = false;
// What a step of the game takes, without the pictures.
let ms = [];
const step = g.frame.bind(g);
g.frame = (dt) => {
  const t = performance.now();
  step(dt);
  ms.push(performance.now() - t);
};
/** Fallen out of the world, by the room it was in. */
const fell = {};
const lost = Creature.prototype.lost;
Creature.prototype.lost = function () {
  const r = w.owner.get(this)?.id ?? '?';
  (fell[r] ??= []).push(this.species + (this.rapt !== null ? '*' : ''));
  lost.call(this);
};
/** Crates, jars and whatever else lies loose: gone in the same way, though it stood on its own floor. */
const things = {},
  { Body } = await load('/src/prototypes/underloom/sim/goods/body.ts'),
  move = Body.prototype.step;
Body.prototype.step = function (dt, game) {
  const { e } = this,
    was = e.gone;
  move.call(this, dt, game);
  const r = !was && e.gone && e.pos.y < game.area.floor - 6 && w.owner.get(e);
  if (r && e.pos.y > r.box.min.y - 1) (things[r.id] ??= []).push(e.planned ?? e.kind);
};
const heads = (list) => list.reduce((o, c) => ((o[c.species] = (o[c.species] ?? 0) + 1), o), {});
const eye = new T.Vector3(),
  mid = new T.Vector3();
let state = '';
for (const j of jobs) {
  opts.stitches = j.has.join('+');
  opts.events = j.events;
  const cut = j.room === 'treadles.left' && j.from === 'tr-rope' && j.to === 'tr-rope.2',
    now = JSON.stringify([j.has, j.events, cut]);
  if (j.room === 'treadles.left') (g.save.rooms[j.room] ??= {}).ropes = cut ? 1 : 0;
  // A stitch given by the check does not announce itself as one picked up would.
  if (j.anew || (j.start && state !== now)) await afresh(g, d, j.room, now);
  state = now;
  if (!(await d.start(j.room, w.atlas.doors.has(j.from) ? j.from : j.start))) {
    out.push({ ...j, why: d.failed.at(-1) });
    d.failed.length = 0;
    continue;
  }
  const here = w.here,
    plan = here.placed.plan,
    beasts = here.creatures().filter((c) => !c.dead),
    r = {
      room: j.room, from: j.from, to: j.to, goal: j.goal, spot: !!j.spot, role: plan.role,
      y: Math.round(here.box.min.y),
      want: Object.fromEntries(Object.entries(plan.life ?? {}).filter(([s]) => made(s))),
      swarm: Object.keys(plan.life ?? {}).filter((s) => !made(s)),
      staged: (plan.staged ?? []).map((s) => s.who),
      there: heads(beasts),
      onCue: beasts.filter((c) => c.rapt !== null).length,
      people: g.things.all.filter((e) => e.tags.has('npc') && !e.gone && here.box.containsPoint(e.pos)).map((e) => e.kind),
      // Rooms that stand by now, lie lower by more than five metres, and are awake.
      lower: [...w.sites.values()].filter((s) => s !== here && s.awake && s.box.min.y < here.box.min.y - 5).map((s) => s.id),
      alive: g.things.all.filter((e) => e.tags.has('creature') && !e.dead && !e.gone).length,
      met: {}, line: [], points: [], finds: [],
    };
  out.push(r);
  if (!g.save.notions.fate) giveNotion(g, 'fate', 1, true);
  for (let i = 0; i < 20 && g.director?.on; i++) g.director.skip(), await d.frame();
  if (j.spot) {
    console.log('.. ' + out.length + ' ' + j.room + ' ' + j.to);
    continue;
  }
  ms = [];
  g.input.press('lens', true);
  const raised = d.time;
  await d.until(() => g.fate.laid && g.fate.laid.how !== 'leans', 8);
  r.wait = +(d.time - raised).toFixed(2);
  const laid = g.fate.laid;
  let feet = laid?.how === 'leans' ? null : laid?.feet.slice(0, laid.sill ?? undefined).map((v) => v.clone());
  r.end = laid?.end.id ?? laid?.end.door;
  r.how = g.fate.laid?.how ?? 'nothing';
  r.trouble = here.trouble;
  if (g.fate.course?.doors[0] !== j.to && w.atlas.doors.has(j.to)) r.other = g.fate.course?.doors[0] ?? g.fate.course?.goal.id ?? 'nothing';
  g.input.press('lens', false);
  await d.frame();
  if (!feet) {
    const to = here.doors[j.to];
    feet = [p.pos.clone(), to ? here.p(...to.at) : p.pos.clone()];
    r.straight = true;
  }
  const were = new Map();
  const found = g.bus.on('pickup', ({ kind, count }) => r.finds.push([r.line.length, kind, count]));
  let t = 0,
    since = 0;
  /** Who is in sight, and what are they about? */
  const look = () => {
    eye.copy(p.pos).y += 1.4;
    let acting = false;
    for (const e of g.things.all) {
      const beast = e.tags.has('creature');
      if ((!beast && !e.tags.has('npc')) || e.gone || e.dead) continue;
      const was = were.get(e.id),
        far = e.pos.distanceTo(p.pos),
        moved = was ? e.pos.distanceTo(was) : 0;
      if (was) was.copy(e.pos);
      else were.set(e.id, e.pos.clone());
      if (far > (plan.open ? SEES.out : SEES.in) || !g.solids.sight(eye, mid.copy(e.pos).setY(e.pos.y + e.height * 0.6))) continue;
      const m = (r.met[e.id] ??= { who: e.species ?? e.kind, near: 99, secs: 0, doing: {}, minds: false, does: false });
      m.near = Math.min(m.near, +far.toFixed(1));
      m.secs = +(m.secs + 0.25).toFixed(2);
      if (!beast) {
        // Somebody to talk to is something, near enough to hail.
        if (far < 14) acting = m.does = true;
        continue;
      }
      m.doing[e.doing] = (m.doing[e.doing] ?? 0) + 1;
      if ((e.senses.ghosts.get(p.id)?.certainty ?? 0) > 0.4) m.minds = true;
      const dead = e.asleep || /^(asleep|waking|standing about|hanging)$/.test(e.doing);
      if (moved > 0.2 || (!dead && far < 14)) acting = m.does = true;
    }
    return acting;
  };
  look();
  for (let i = 1; i < feet.length; i++) {
    const a = feet[i - 1],
      b = feet[i],
      long = a.distanceTo(b),
      secs = long / RUN,
      n = Math.max(1, Math.round(secs * 30));
    for (let k = 1; k <= n; k++) {
      if (w.here !== here || g.director?.on) break;
      p.pos.lerpVectors(a, b, k / n);
      p.vel.copy(b).sub(a).divideScalar(Math.max(secs, 1 / 30));
      if (long > 0.05) p.yaw = Math.atan2(b.x - a.x, b.z - a.z);
      await d.frame();
      t += secs / n;
      if ((since += secs / n) >= 0.25) {
        since -= 0.25;
        r.points.push(d.at.toArray().map((x) => +x.toFixed(1)));
        r.line.push(look() ? 1 : 0);
      }
    }
    if (g.director?.on) for (let k = 0; k < 40 && g.director?.on; k++) g.director.skip(), await d.frame();
  }
  found();
  r.secs = +t.toFixed(1);
  ms.sort((a, b) => a - b);
  r.ms = [ms[ms.length >> 1], ms[Math.floor(ms.length * 0.95)]].map((v) => +v?.toFixed(2));
  r.met = Object.values(r.met);
  console.log('STEP ' + JSON.stringify({ step: out.length, ...r }));
  d.failed.length = 0;
  // For what a look round would take, and for the next room to be made.
  await d.wait(1);
  console.log(`.. ${out.length} ${j.room} ${JSON.stringify(r.there)} of ${JSON.stringify(r.want)}, met ${r.met.length}, ${r.secs} s, ${r.how} ${r.wait} s${r.other ? ' instead ' + r.other : ''}`);
}
w.settle();
console.log('@@' + JSON.stringify({ rooms: out, fell, things, heads: g.save.heads }));
return out.length;
