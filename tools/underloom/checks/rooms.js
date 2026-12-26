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
const said = [],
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
/** At rest in the first room, with everybody else gone. */
async function census() {
  await to(base);
  for (let t = 0; t < 60 && (w.sites.size > 6 || !w.idle); t++) await frames(30);
  g.draw();
  const { geometries, textures } = g.renderer.info.memory;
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
  for (const [door, d] of Object.entries(s.doors)) {
    if (w.sites.get(id) !== s) break;
    p.place(s.area.spawns[door].pos.clone().add({ x: 0, y: 0.2, z: 0 }), 0);
    const { y } = p.pos;
    await frames(15);
    if (w.here !== s) {
      if (d.face !== 'down') out.push(`${id}: at ${door} (${d.face}) the hero ended up in ${w.here.id}`);
      await to(id);
    } else if (!['up', 'down'].includes(d.face) && p.pos.y < y - 1.2) out.push(`${id}: no floor inside ${door} (${d.face}), fell ${(y - p.pos.y).toFixed(1)} m`);
  }
  if (s.trouble.length) out.push(`${id}: ${s.trouble.map((o) => o.split('\n')[0]).join('; ')}`);
  if (!s.tris) bare++;
}
const after = await census();
console.error = old;
// Pictures once painted are kept, and so are the programs: only things that belong to a room have to go with it.
const left = Object.keys(before).filter((k) => !['textures', 'programs', 'megabytes', 'sites'].includes(k) && after[k] > before[k] * 1.1 + 8);
for (const k of left) out.push(`left behind: ${k} went from ${before[k]} to ${after[k]}`);
return {
  failed: out.length ? out : 'nothing',
  rooms: `${seen} of ${ids.length}${bare ? `, ${bare} without a shape` : ''}`,
  said: [...new Set(said)].slice(0, 12),
  slowest: slow.sort((a, b) => b[0] - a[0]).slice(0, 5).map(([ms, id]) => `${id} ${ms} ms`),
  steps: w.slow.slice(0, 5).map((s) => `${s.room} ${s.step} ${s.ms}`),
  before,
  after,
  seconds: Math.round((performance.now() - t0) / 1000),
};
