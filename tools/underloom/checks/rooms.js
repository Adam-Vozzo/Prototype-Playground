/**
 * Every room of the game once: put down at each of its doors, is there a floor, does anything complain, how long did it take to make. Then back to
 * where it began, to count what the others left behind.
 *
 *   node tools/underloom/shot.mjs --room selvage.undercroft --lines 90 --script tools/underloom/checks/rooms.js --query "part=1/4"
 *   ... --query rooms=creel,thrums.knot      only these regions or rooms
 *
 * A picture is drawn in each, small, because what is only made when it is drawn can be left behind too.
 */
const w = g.world,
  q = new URLSearchParams(location.hash.split('?')[1]),
  [part, parts] = (q.get('part') ?? '1/1').split('/').map(Number),
  only = q.get('rooms')?.split(','),
  budget = +(q.get('budget') ?? 80) * 1000,
  t0 = performance.now(),
  out = [],
  slow = [],
  p = g.player;
g.drawing = false;
g.cheats.god = true;
const later = [],
  said = [],
  old = console.error;
console.error = (...a) => said.push(a.join(' ').split('\n')[0].slice(0, 200));
const pause = (ms = 0) => new Promise((r) => setTimeout(r, ms));
const frames = async (n) => {
  for (let i = 0; i < n; i++) {
    g.frame(1 / 30);
    if (i % 6 === 5) await pause(2);
  }
};
const to = async (room, spot = 'start') => {
  await g.go('world', `${room}:${spot}`, { seconds: 0, quiet: true });
  await frames(6);
};
const base = w.here.id;
/**
 * At rest in the first room, with everybody else gone: rooms stay up for 25 seconds of the real clock after they were last needed, and up to eleven at once, so
 * whoever doesn't take them down counts those, and not what was left behind.
 */
async function census() {
  await to(base);
  w.wish = () => (w.wanted = []);
  // Twice: what was still being made when its room went has to notice first.
  for (let k = 0; k < 2; k++) {
    for (const s of [...w.sites.values()]) if (s !== w.here) w.drop(s);
    await frames(30);
    await pause(900);
  }
  await frames(120);
  g.draw();
  const { geometries, textures } = g.renderer.info.memory;
  delete w.wish;
  w.soon();
  return {
    geometries,
    textures,
    programs: g.renderer.info.programs.length,
    sites: w.sites.size,
    things: g.things.all.length,
    movers: g.solids.movers.length,
    chunks: g.solids.chunks.length,
    zones: g.solids.zones.length,
    bars: g.solids.bars.size,
    lamps: g.light.lamps.length,
    scene: g.scene.children.length,
    megabytes: Math.round((performance.memory?.usedJSHeapSize ?? 0) / 1e6),
  };
}
/**
 * There was no floor inside this door. But nobody can have come in by it if it is still shut from the other side: so once more as it will be then. Open, with
 * what it needs done, the room made anew, and the hero really coming over the sill from the room behind.
 */
async function comingIn(id, door) {
  const plan = w.atlas.rooms.get(id).doors.find((o) => o.id === door),
    other = w.atlas.across(plan, id),
    { doors, events } = g.save;
  if (!w.stands(other)) return 0;
  g.save.doors = { ...doors, [door]: 1 };
  g.save.events = { ...events, ...Object.fromEntries((plan.needs ?? '').split(/[|+]/).map((t) => [t.trim(), 1]).filter(([t]) => t[0] === '#')) };
  const anew = () => w.sites.get(id) && w.sites.get(id) !== w.here && w.drop(w.sites.get(id));
  await to(other, door);
  anew();
  w.soon();
  const open = () => w.sites.get(id)?.awake && w.doors.get(door)?.ajar;
  for (let t = 0; t < 200 && !open(); t++) await frames(6);
  let fell = 99;
  if (open()) {
    const { pos } = w.sites.get(id).area.spawns[door];
    p.place(pos.clone().add({ x: 0, y: 0.2, z: 0 }), 0);
    await frames(20);
    fell = w.here.id === id ? pos.y - p.pos.y : 99;
  }
  Object.assign(g.save, { doors, events });
  await to(base);
  anew();
  await to(id);
  return fell;
}
const ids = [...w.atlas.rooms.keys()].filter((id) => !id.startsWith('proof.') && (!only || only.some((o) => id === o || id.startsWith(o + '.')))).filter((_, i) => i % parts === part - 1);
const before = await census();
let seen = 0,
  bare = 0;
for (const id of ids) {
  if (performance.now() - t0 > budget) {
    out.push(`out of time before ${id}`);
    break;
  }
  const t = performance.now();
  await to(id);
  const s = w.sites.get(id);
  if (!s || w.here !== s) {
    out.push(`${id}: ended up in ${w.here?.id}`);
    continue;
  }
  seen++;
  slow.push([Math.round(performance.now() - t), id]);
  g.draw();
  const none = [];
  for (const [door, d] of Object.entries(s.doors)) {
    if (w.sites.get(id) !== s) break;
    p.place(s.area.spawns[door].pos.clone().add({ x: 0, y: 0.2, z: 0 }), 0);
    const { y } = p.pos;
    await frames(15);
    if (w.here !== s) {
      if (d.face !== 'down') out.push(`${id}: at ${door} (${d.face}) the hero ended up in ${w.here.id}`);
      await to(id);
    } else if (!['up', 'down'].includes(d.face) && p.pos.y < y - 1.2) none.push([door, y - p.pos.y]);
  }
  if (s.trouble.length) out.push(`${id}: ${s.trouble.map((o) => o.split('\n')[0]).join('; ')}`);
  if (!s.tris) bare++;
  for (const [door, fell] of none) {
    const then = await comingIn(id, door);
    if (then > 1.2) out.push(`${id}: no floor inside ${door} (${s.doors[door].face}), fell ${fell.toFixed(1)} m${then > 90 ? ', and it could not be tried from the other side' : ''}`);
    else later.push(`${id}: ${door} (${s.doors[door].face}) has its floor only for those who come in by it`);
  }
}
const after = await census();
// Shapes, notions and models are kept, one of each kind: the first time round there are more of them, and the second time no more. A room that leaves its own behind
// does it every time.
for (const id of ids.slice(0, 12)) {
  await to(id);
  g.draw();
}
const again = await census();
if (again.geometries > after.geometries + 8) out.push(`left behind: geometries went from ${after.geometries} to ${again.geometries} by going into ${Math.min(12, ids.length)} rooms again`);
console.error = old;
// Pictures once painted are kept, and so are the programs: only things that belong to a room have to go with it.
const left = Object.keys(before).filter((k) => !['geometries', 'textures', 'programs', 'megabytes', 'sites'].includes(k) && after[k] > before[k] * 1.1 + 8);
for (const k of left) out.push(`left behind: ${k} went from ${before[k]} to ${after[k]}`);
return {
  failed: out.length ? out : 'nothing',
  later,
  rooms: `${seen} of ${ids.length}${bare ? `, ${bare} without a shape` : ''}`,
  said: [...new Set(said)].slice(0, 12),
  slowest: slow.sort((a, b) => b[0] - a[0]).slice(0, 5).map(([ms, id]) => `${id} ${ms} ms`),
  steps: w.slow.slice(0, 5).map((s) => `${s.room} ${s.step} ${s.ms}`),
  before,
  after,
  again,
  seconds: Math.round((performance.now() - t0) / 1000),
};
