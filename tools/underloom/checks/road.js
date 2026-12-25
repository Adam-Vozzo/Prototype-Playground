/**
 * The whole game, on foot, in the order somebody would play it: from the first bed to the end, room after room, with exactly what they would have
 * by then. Ends in a plain list of how much of it can be played today.
 *
 *   node tools/underloom/shot.mjs --room thrums.heap --script tools/underloom/checks/road.js --keep road.json --visits 30 --lines 300 > road.txt
 *
 * The order is the typical player's from plan.mjs --walk; --query "seed=3" takes one of wander.mjs's, who goes where they like.
 * One sitting is 80 seconds. Every other with the same --keep goes on where the last one stopped, in one go with --visits, and each writes the list
 * as it is so far: the last is what counts. Delete the file to begin again.
 *
 * A way through a room is walked once, when it is first needed. After a failure the hero is set down behind the door and goes on. Rooms with no
 * shape yet are counted as missing and not walked. Bosses, scenes and errands count as done as soon as you are there; what lies about is walked up to.
 * --query again=1, once the whole road is done, goes back to the beginning, but walks only what it couldn't the last time: after something has been
 * mended. Its first sitting only gets the new game ready, so it needs two --visits at least.
 * --query from=creel.lowracks begins where the road first comes to that room; budget=80 seconds a sitting.
 */
const KEY = 'underloom:road',
  q = new URLSearchParams(location.hash.split('?')[1]),
  was = JSON.parse(localStorage.getItem(KEY));
if (was ? was.done && (visit || !q.get('again')) : visit) return '';
const d = await drive(),
  { w, p } = d,
  { atlas } = w;

/* ---------- the order of play ---------- */

const [{ compile, passes }, { walk }, plan] = await Promise.all([import('/tools/underloom/plan/solve.mjs'), import('/tools/underloom/plan/walk.mjs'), import('/src/prototypes/underloom/world/plan/index.ts')]);
const c = compile(atlas, { start: plan.start, starting: plan.starting ?? [] }),
  end = c.things.find((t) => t.gives === plan.ending),
  goal = (s) => s.home.has(end.room) && passes(end.alts, s.K),
  seed = q.get('seed');
let a = (seed ?? 1) * 7919;
const rng = () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const { journal } = walk(c, seed ? { style: 'wander', goal, end, rng, roam: 50 } : { style: 'typical', goal, end });

/* ---------- so far ---------- */

const at = q.get('from') ? Math.max(0, journal.findIndex((s) => s.to === q.get('from')) + 1) : 0;
const so = was ?? { i: 0, from: null, walked: {}, missed: [], lost: [], had: 0, trouble: {}, missing: {}, seen: {}, have: { stitches: [], keys: [], events: [] }, game: 0, sittings: 0 };
so.got ??= {};
const anew = !!was?.done && !!q.get('again') && !visit;
if (anew) {
  // From the beginning, but only through what it couldn't do the last time.
  Object.assign(so, { i: 0, from: null, missed: [], lost: [], had: 0, trouble: {}, missing: {}, seen: {}, have: { stitches: [], keys: [], events: [] }, done: false });
  so.walked = Object.fromEntries(Object.entries(so.walked).filter(([, s]) => s >= 0));
}
so.sittings++;
const shapes = {};
/** Has anybody built it? */
async function built(room) {
  const [region, name] = room.split('.'),
    file = `/src/prototypes/underloom/world/regions/${region}/shapes.ts`;
  shapes[region] ??= await fetch(file)
    .then((r) => (r.ok && /javascript/.test(r.headers.get('content-type')) ? import(file) : { default: {} }))
    .then((m) => m.default, () => ({}));
  return name in shapes[region];
}
function gain({ kind, what, id }) {
  const { stitches, keys, events } = so.have;
  if (events.includes(id)) return;
  if (kind === 'stitch') stitches.push(what);
  else if (kind === 'key') keys.push(what);
  else if (kind === 'event') events.push(id);
  have();
  g.save.taken[id] = 1;
}
function have() {
  p.lent = false;
  p.stitches = new Set(so.have.stitches);
  g.save.stitches = [...p.stitches];
  g.save.keys = [...new Set([...(g.save.keys ?? []), ...so.have.keys])];
  for (const e of so.have.events) g.done(e);
}
// Nothing has happened yet.
if (!so.i) Object.assign(g.save, { events: { '#opened': 1 }, keys: [], doors: {}, taken: {} });
const save = () => localStorage.setItem(KEY, JSON.stringify(so));
if (anew) {
  // This page still has the old game's rooms about it, with what was taken gone from them.
  so.sittings = 0;
  save();
  return 'Ready to go again from the beginning';
}
have();

const needs = new Map();
for (const r of atlas.rooms.values()) for (const i of r.plan.items ?? []) needs.set(i.id, [].concat(i.needs ?? []).join());

/* ---------- on foot ---------- */

/** Where the hero really stands: null when they have to be set down first. */
let stands = null;
const be = async (room) => {
  if (stands === room && w.here.id === room && !w.here.stale) return true;
  const n = d.failed.length,
    ok = await d.start(room, so.from ?? undefined);
  for (const f of d.failed.splice(n)) so.trouble[room] = f;
  stands = ok ? room : null;
  return ok;
};
/** What went wrong since, in one line. */
const why = (n) => d.failed.splice(n).join('; ') || 'gave up';
const play = async () => {
  for (; so.i < journal.length && !d.late(); so.i++) {
    const s = journal[so.i];
    if (so.i < at) {
      if (s.door) so.from = s.door;
      else gain(s);
      continue;
    }
    so.seen[s.room] = 1;
    const there = await built(s.room);
    if (!there) so.missing[s.room] = 1;
    if (!s.door) {
      if (so.got[s.id]) so.had++;
      else if (there && s.kind !== 'event' && (await be(s.room))) {
        const n = d.failed.length,
          lies = g.things.all.some((o) => o.planned === s.id && !o.gone);
        // What a fight or a scene hands over comes with it, and those are skipped.
        if ((!lies && /#/.test(needs.get(s.id) ?? '')) || (await d.thing(s.id))) so.had += so.got[s.id] = 1;
        else if (!d.late()) so.lost.push(why(n));
      }
      if (d.late()) break;
      gain(s);
      // The room may be another one now.
      if (w.here?.stale) stands = null;
      continue;
    }
    // What happens as soon as you come in has happened by then. A fight must be over before its room is so much as made, or it keeps the doors.
    for (let k = so.i + 1, doors = 0; journal[k] && doors < 4; k++) {
      if (journal[k].door) doors++;
      else if (journal[k].kind === 'event' && (!doors || atlas.rooms.get(journal[k].room).plan.role === 'boss')) gain(journal[k]);
    }
    const way = `${s.room} ${so.from ?? 'start'} > ${s.door}`,
      { kind, from } = atlas.doors.get(s.door) ?? {};
    // The plan lifts a latch in passing, as soon as one is on its side of it, and doesn't say so.
    if (kind === 'latch' && from !== s.room && journal.slice(0, so.i).some((e) => e.room === from || e.to === from)) g.save.doors[s.door] = 1;
    if (there && !(way in so.walked)) {
      if (!(await be(s.room))) so.missed.push(`${way}: cannot get into the room`);
      else {
        const n = d.failed.length,
          t = d.time,
          ok = await d.door(s.door, so.from);
        if (d.late() && !ok) {
          d.failed.splice(n);
          break;
        }
        so.walked[way] = ok ? Math.round(d.time - t) : -1;
        if (!ok) so.missed.push(`${way} (${so.have.stitches.join('+') || 'nothing yet'}): ${why(n)}`);
        stands = ok ? w.here.id : null;
        for (const site of w.sites.values()) if (site.trouble.length) so.trouble[site.id] = site.trouble[0].split('\n')[0];
      }
    } else stands = null;
    // What the player undid on the way stays undone, whether this one could or not.
    if (/latch|seal/.test(atlas.doors.get(s.door)?.kind)) g.save.doors[s.door] = 1;
    so.from = s.door;
  }
};
/** Nothing has moved for over a minute: something waits for what never comes. That is worth knowing too, and no reason to lose the rest. */
const asleep = new Promise((done) => {
  let was = -1;
  const look = setInterval(() => {
    const n = d.time;
    if (n === was) {
      clearInterval(look);
      const s = journal[so.i];
      so.trouble[s.room] = `everything stopped on the way to ${s.door ?? s.id}, at ${d.report().here}`;
      if (s.door) so.missed.push(`${s.room} ${so.from ?? 'start'} > ${s.door}: stopped dead`), (so.from = s.door);
      else gain(s);
      so.i++;
      done();
    }
    was = n;
  }, 80000);
});
let over = false;
await Promise.race([play(), asleep]);
over = true;
so.game += Math.round(d.time);
const done = so.i >= journal.length;
so.done = done;
save();
const ways = Object.entries(so.walked),
  good = ways.filter(([, s]) => s >= 0),
  rooms = Object.keys(so.seen),
  missing = Object.keys(so.missing),
  clock = journal[Math.min(so.i, journal.length - 1)].clock,
  lines = [
    `${done ? 'THE WHOLE ROAD' : 'SO FAR'} (${seed ? `somebody curious, seed ${seed}` : 'the typical player'}; sitting ${so.sittings})`,
    `Step ${so.i} of ${journal.length}, ${Math.floor(clock / 3600)}:${String(Math.floor((clock % 3600) / 60)).padStart(2, '0')} on the plan's clock. ${rooms.length} rooms come to, ${missing.length} of them not built yet.`,
    `${good.length} of ${ways.length} ways through built rooms walked, ${Math.round(good.reduce((n, [, s]) => n + s, 0) / 60)} minutes on foot. ${so.had} of ${so.had + so.lost.length} things reached.`,
    '',
    `WAYS IT COULD NOT GO (${so.missed.length})`,
    ...so.missed.map((s) => '  ' + s),
    '',
    `THINGS OUT OF REACH (${so.lost.length})`,
    ...so.lost.map((s) => '  ' + s),
    '',
    `ROOMS WITH TROUBLE (${Object.keys(so.trouble).length})`,
    ...Object.entries(so.trouble).map(([k, s]) => `  ${k}: ${s}`),
    '',
    `NOT BUILT YET (${missing.length})`,
    '  ' + missing.join(', '),
  ];
return lines.join('\n');
