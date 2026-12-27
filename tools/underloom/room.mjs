// Builds the shapes of rooms without a browser and looks for mistakes: node tools/underloom/room.mjs <region>[.room] ...
//   (nothing named)        every room somebody has built
//   --blank                also those nobody has built yet, as the bare boxes the game shows
//   --brief                only what is wrong
//   --falls                also where the floor stops short behind a wall, or where only a ring or a stitch leads (what one can walk to is told anyway)
//   --map                  how you get from each door to each other door: on foot, by jumping (how high, how far), or not without a stitch
//   --flags '#carder,#row' as the rooms are after those events. Without it, a room that asks what has happened is also made as it is when all of it has,
//                          and all but one thing, and measured against the limits: a town that is within them at first can grow out of them
//   --out a.png            a quick picture of one room, light and tint but no textures, in a second or two and with no queue:
//       --door th-3        from that door, as you come in (or --cam 4,3,8 --look 0,1,0 in the room's own space; --fov 62)
//       --top [y]          straight down instead, cut off at height y; --side n|s|e|w: from that side with its wall cut away
//       --wide 640         pixels
// Red lines are mistakes and make it end with 1. Yellow ones may be meant. What it can't see: the `live` half, textures, water.
import { writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { crc32, deflateSync } from 'node:zlib';
import { createServer } from 'vite';
import * as T from 'three';
import { MeshBVH } from 'three-mesh-bvh';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..'),
  HOME = '/src/prototypes/underloom/';
const args = {},
  names = [];
for (let i = 2; i < process.argv.length; i++) {
  const s = process.argv[i];
  if (!s.startsWith('--')) names.push(s);
  else {
    const flag = ['blank', 'brief', 'map', 'falls'].includes(s.slice(2)),
      next = process.argv[i + 1];
    args[s.slice(2)] = flag || next === undefined || next.startsWith('--') ? true : process.argv[++i];
  }
}
const paint = (code, s) => (process.stdout.isTTY || process.env.FORCE_COLOR ? `\x1b[${code}m${s}\x1b[0m` : s);
const LIMIT = { tris: 60000, draws: 16, ms: 1500 };
// Dreamt of, the town has its wheel, lamps and shutters among the walls, and little else is drawn with it: the whole picture is a quarter of what it is when one stands in the town awake.
if (String(args.flags ?? '').split(',').includes('#dreamt')) Object.assign(LIMIT, { tris: 70000, draws: 17 });

// Vite reads the files as the game does. It listens to nobody, watches nothing and keeps its notes away from the running dev server's.
const vite = await createServer({
  root: ROOT,
  configFile: false,
  logLevel: 'error',
  appType: 'custom',
  cacheDir: join(tmpdir(), 'underloom-room'),
  optimizeDeps: { noDiscovery: true },
  server: { middlewareMode: true, hmr: false, ws: false, watch: null },
});
const load = (p) => vite.ssrLoadModule(HOME + p);
let failed = 0;
try {
  const { makeShape, atlas } = await load('world/shapes.ts'),
    { Solids, makeChunk } = await load('game/solids.ts'),
    { Nav } = await load('fauna/nav.ts'),
    { hull } = await load('world/hull.ts'),
    { solidGeometry } = await load('areas/mason.ts'),
    { textureNames } = await load('look/paint.ts'),
    { DREAMT } = await load('world/bake.ts'),
    // The town brings its own paints with it, once it is built.
    { paintSelvage } = await load('areas/selvage/paint.ts');
  paintSelvage();
  const textures = new Set([...textureNames(), 'plain']);
  const wanted = [...atlas.rooms.keys()].filter((id) => (names.length ? names.some((n) => id === n || id.startsWith(n + '.')) : !id.startsWith('proof.')));
  if (!wanted.length) throw new Error(`No room is called ${names.join(' or ')}. Regions: ${atlas.regions.map((r) => r.id).join(', ')}`);
  const flags = typeof args.flags === 'string' ? args.flags.split(',') : [];
  let bare = 0,
    built = 0;
  for (const id of wanted) {
    const room = atlas.rooms.get(id);
    if (!room.plan.at) continue;
    const cpu = process.cpuUsage(),
      clock = performance.now(),
      it = makeShape(id, flags);
    let step = await it.next();
    while (!step.done) step = await it.next();
    const s = step.value,
      { user, system } = process.cpuUsage(cpu),
      // Time worked, not time waited for a turn on a crowded machine.
      share = Math.min(1, (user + system) / 1000 / (performance.now() - clock));
    for (const k in s.ms) s.ms[k] *= share;
    if (s.bare && !args.blank && !names.includes(id)) {
      bare++;
      continue;
    }
    built++;
    const bad = [],
      odd = [],
      notes = look(id, room, s, bad, odd),
      late = args.flags || s.broken ? [] : await later(id, s, bad);
    failed += bad.length;
    if (!args.brief || bad.length || odd.length) {
      const ms = Math.round(s.ms.shape + s.ms.tree + s.ms.light);
      console.log(`${paint(bad.length ? 31 : odd.length ? 33 : 32, id)}${s.bare ? ' (nobody has built it)' : ''}  ${s.tris} triangles, ${s.meshes.length} draws, ${s.lamps.length} lamps, ${ms} ms`);
      for (const b of bad) console.log('  ' + paint(31, 'wrong: ') + b);
      if (late.length && !args.brief) console.log(`  later: ${late.map((l) => l.tris).sort((a, b) => b - a)[0]} triangles and ${Math.max(...late.map((l) => l.draws))} draws at the most, over ${late.length} stages of the story`);
      for (const b of odd) console.log('  ' + paint(33, 'look at: ') + b);
      if (!args.brief) for (const n of notes) console.log('  ' + n);
    }
    if (args.out) {
      writeFileSync(String(args.out), picture(room, s, atlas.doorways(id)));
      console.log(`  picture: ${args.out}`);
      break;
    }
  }
  console.log(`${built} room${built === 1 ? '' : 's'} looked at${bare ? `, ${bare} not built yet` : ''}. ${failed ? failed + ' things wrong' : 'Nothing wrong'}`);

  /* ---------- the checks ---------- */

  /** The room once everything it asks about has happened, and everything but one thing: is it still within the limits? */
  async function later(id, first, bad) {
    const make = async (flags) => {
        const it = makeShape(id, flags);
        let step = await it.next();
        while (!step.done) step = await it.next();
        return step.value;
      },
      events = (s) => Object.keys(s.asked).filter((f) => f.startsWith('#') && f !== DREAMT),
      all = events(first),
      out = [];
    if (!all.length) return out;
    // Some things are only asked once others have happened.
    let s = await make(all);
    for (let more; (more = events(s).filter((f) => !all.includes(f))).length; s = await make(all)) all.push(...more);
    const stages = [[all, s], ...(all.length > 1 ? all.map((f) => [all.filter((g) => g !== f)]) : [])];
    for (const [flags, made] of stages) {
      const q = made ?? (await make(flags));
      out.push({ flags, tris: q.tris, draws: q.meshes.length });
      if (q.broken) bad.push(`after ${flags.join(' ')} the shape fails: ${q.broken.split('\n')[0]}`);
    }
    // The worst of them says it for all.
    for (const [k, what] of [['tris', 'triangles'], ['draws', 'textures, so as many draws,']]) {
      const over = out.filter((l) => l[k] > LIMIT[k]).sort((a, b) => b[k] - a[k]);
      if (over.length) bad.push(`${over[0][k]} ${what} after ${over[0].flags.join(' ')}; the most is ${LIMIT[k]}, and ${over.length} of ${out.length} later stages are over it`);
    }
    return out;
  }

  function look(id, room, s, bad, odd) {
    const [ox, oy, oz] = room.plan.at,
      [w, h, d] = room.plan.size,
      ways = Object.values(atlas.doorways(id)),
      own = (v) => `${(v.x - ox).toFixed(1)}, ${(v.y - oy).toFixed(1)}, ${(v.z - oz).toFixed(1)}`,
      notes = [];
    if (s.broken) {
      bad.push('the shape fails, so the game shows a bare box. ' + s.broken.split('\n').slice(0, 4).join('\n    '));
      return notes;
    }
    const ms = s.ms.shape + s.ms.tree + s.ms.light;
    if (s.tris > LIMIT.tris) bad.push(`${s.tris} triangles, the most is ${LIMIT.tris}`);
    if (s.meshes.length > LIMIT.draws) bad.push(`${s.meshes.length} textures, so as many draws; the most is ${LIMIT.draws}`);
    if (ms > LIMIT.ms) odd.push(`takes ${Math.round(ms)} ms to make (shape ${Math.round(s.ms.shape)}, light ${Math.round(s.ms.light)}), aim for ${LIMIT.ms}: a door may have to wait for it`);
    for (const m of s.meshes) if (!textures.has(m.tex)) bad.push(`there is no texture called '${m.tex}'`);

    // Anything outside the room's box stands in somebody else's.
    let far = 0.06,
      where = '',
      theirs = false;
    const others = [...atlas.rooms.entries()].filter(([o]) => o !== id).map(([o, q]) => ({ id: o, lo: [q.plan.at[0] - q.plan.size[0] / 2, q.plan.at[1], q.plan.at[2] - q.plan.size[2] / 2], hi: [q.plan.at[0] + q.plan.size[0] / 2, q.plan.at[1] + q.plan.size[1], q.plan.at[2] + q.plan.size[2] / 2] })),
      inside = (x, y, z, e = 0) => others.find(({ lo, hi }) => x > lo[0] + e && x < hi[0] - e && y > lo[1] + e && y < hi[1] - e && z > lo[2] + e && z < hi[2] - e);
    const outside = (pos, what) => {
      for (let i = 0; i < pos.length; i += 3) {
        const o = Math.max(Math.abs(pos[i] - ox) - w / 2, oy - pos[i + 1], pos[i + 1] - oy - h, Math.abs(pos[i + 2] - oz) - d / 2);
        if (o > 0.7 && !theirs) theirs = !!inside(pos[i], pos[i + 1], pos[i + 2], 0.1);
        if (o > far) {
          far = o;
          where = `${what} at ${own({ x: pos[i], y: pos[i + 1], z: pos[i + 2] })}`;
        }
      }
    };
    for (const m of s.meshes) outside(m.pos, m.tex);
    if (s.solid) outside(s.solid.pos, 'something solid');
    if (where) (theirs ? bad : odd).push(`${where} sticks ${far.toFixed(1)} m out of the room's box (${w} x ${h} x ${d})${far > 0.7 && !theirs ? ', into nobody else\'s' : ''}`);

    const solids = new Solids(),
      chunk = s.solid && makeChunk(solidGeometry(s.solid));
    if (!chunk) {
      bad.push('nothing in it is solid');
      return notes;
    }
    solids.addChunk(chunk);
    const down = new T.Vector3(0, -1, 0),
      inward = { n: [0, 1], s: [0, -1], e: [-1, 0], w: [1, 0] };

    // Doorways: a way through as big as the hero, and something to stand on.
    const feet = new Map();
    for (const q of ways) {
      const at = new T.Vector3(q.at[0] + ox, q.at[1] + oy, q.at[2] + oz);
      if (q.face === 'up' || q.face === 'down') {
        const side = q.face === 'down' ? 1.5 : -1.5;
        for (const [i, j] of [[0, 0], [0.4, 0.4], [-0.4, 0.4], [0.4, -0.4], [-0.4, -0.4]]) {
          const from = at.clone().add(new T.Vector3(i * q.wide * 0.8, side, j * q.high * 0.8)),
            hit = solids.ray(from, new T.Vector3(0, -Math.sign(side), 0), 1.45);
          if (hit) {
            bad.push(`the hole of ${q.id} (${q.face}) is blocked at ${own(hit.point)}`);
            break;
          }
        }
        if (q.face === 'up') {
          const g = solids.ray(at.clone().add(new T.Vector3(0, -0.8, 0)), down, h + 5);
          if (!g) bad.push(`whoever falls in through ${q.id} has nothing to land on`);
          else feet.set(q.id, g.point.clone());
        }
        continue;
      }
      const [ix, iz] = inward[q.face],
        spot = (deep) => new T.Vector3(at.x + ix * deep, at.y, at.z + iz * deep);
      for (const deep of [0.3, 0.9, 1.5]) {
        const p = spot(deep),
          g = solids.ray(p.clone().setY(p.y + 1), down, 40),
          drop = g ? p.y - g.point.y : Infinity;
        if (deep === 0.3 && drop > 0.3) bad.push(`${q.id} (${q.face}) has no sill: r.walls(...) lays one`);
        else if (deep === 1.5 && drop > 1.2) odd.push(`${q.id} (${q.face}): 1.5 m inside the door it is ${g ? drop.toFixed(1) + ' m down' : 'a bottomless drop'}. Meant?`);
        const y = g && Math.abs(drop) < 0.6 ? g.point.y : p.y;
        if (!solids.fits(p.clone().setY(y + 0.05), 0.36, 1.5)) {
          bad.push(`${q.id} (${q.face}): the hero does not fit ${deep} m inside the door`);
          break;
        }
        if (g && drop < 1.3) feet.set(q.id, g.point.clone());
      }
    }

    // Ways between doors, for somebody who can only walk and jump.
    const box = new T.Box3(new T.Vector3(ox - w / 2, oy - 1, oz - d / 2), new T.Vector3(ox + w / 2, oy + h, oz + d / 2)),
      nav = new Nav(solids, box, chunk),
      hero = { radius: 0.36, height: 1.5, step: 0.45, up: 2.2, across: 4.5, drop: 14, climb: false, wade: 99 },
      free = (need) => need && need.some((all) => !all.length);
    nav.most = 1e6;
    const lines = [];
    for (const a of ways)
      for (const b of ways) {
        if (a === b || !feet.has(a.id) || b.face === 'up') continue;
        // Out through a hole in the floor: its edge will do.
        const goal = feet.get(b.id) ?? new T.Vector3(b.at[0] + ox + b.wide / 2 + 0.6, b.at[1] + oy, b.at[2] + oz);
        const path = nav.find(feet.get(a.id), goal, hero);
        for (let i = 0; i < 40000 && path.state === 'waiting'; i++) nav.tick();
        const ok = path.whole && path.points.length > 0 && path.points.at(-1).at.distanceTo(goal) < 2.5;
        let hops = 0,
          rise = 0,
          across = 0,
          last = feet.get(a.id);
        for (const p of path.points) {
          if (p.kind === 'hop') {
            hops++;
            rise = Math.max(rise, p.at.y - last.y);
            across = Math.max(across, Math.hypot(p.at.x - last.x, p.at.z - last.z));
          }
          last = p.at;
        }
        lines.push(`${a.id} to ${b.id}: ${!ok ? 'not by walking and jumping' : hops ? `by ${hops} jump${hops > 1 ? 's' : ''}, ${rise > 0.3 ? `up to ${rise.toFixed(1)} m up and ` : ''}${across.toFixed(1)} m across` : 'on foot'}`);
        if (!ok && free(atlas.need(b.plan, id)) && free(atlas.need(a.plan, id)) && b.plan.kind !== 'latch')
          odd.push(`from ${a.id} to ${b.id} there is no way by walking and jumping, though the plan asks for nothing${path.points.length ? `. It ends at ${own(path.points.at(-1).at)}` : ''}`);
      }
    if (args.map) notes.push(...lines);

    // Can you see out of the world? From the doors, the marks and wherever there is ground, in all directions.
    const eyes = [...feet.values()].map((p) => p.clone().setY(p.y + 1.6));
    for (const list of Object.values(s.marks)) for (const m of list.slice(0, 2)) eyes.push(new T.Vector3(m.at[0] + ox, m.at[1] + oy + 1.6, m.at[2] + oz));
    const sure = eyes.length;
    for (let i = 0; i < nav.nodes.length && eyes.length < 24; i += Math.max(1, Math.floor(nav.nodes.length / 14))) {
      const n = nav.nodes[i];
      if (n.head > 1.9) eyes.push(new T.Vector3(n.x, n.y + 1.6, n.z));
    }
    const cast = seen(s),
      holes = [],
      dir = new T.Vector3(),
      side = new T.Vector3(),
      up = new T.Vector3(0, 1, 0),
      lo = [ox - w / 2, oy, oz - d / 2],
      hi = [ox + w / 2, oy + h, oz + d / 2],
      LOOKS = 420,
      over = new Map();
    let rays = 0;
    for (const [n, eye] of eyes.entries()) {
      const e = eye.toArray(),
        before = holes.length;
      if (e.some((v, k) => v < lo[k] || v > hi[k])) continue;
      for (let i = 0; i < LOOKS; i++) {
        const y = 1 - (2 * (i + 0.5)) / LOOKS,
          r = Math.sqrt(1 - y * y),
          a = i * 2.399963;
        dir.set(Math.cos(a) * r, y, Math.sin(a) * r);
        rays++;
        if (cast(eye, dir)) continue;
        // One ray in thousands slips between two triangles. A real gap lets its neighbours through as well.
        if (cast(eye, side.copy(dir).applyAxisAngle(up, 0.004)) && cast(eye, side.copy(dir).setY(dir.y + 0.004).normalize())) continue;
        // Where does the look leave the box?
        const u = dir.toArray(),
          t = Math.min(...u.map((v, k) => (v > 1e-6 ? (hi[k] - e[k]) / v : v < -1e-6 ? (lo[k] - e[k]) / v : Infinity))),
          p = eye.clone().addScaledVector(dir, t);
        if (room.plan.open && p.y > oy + 0.05) continue;
        const through = ways.some((q) => {
          const [x, yy, z] = [p.x - ox - q.at[0], p.y - oy - q.at[1], p.z - oz - q.at[2]],
            level = q.face === 'up' || q.face === 'down',
            side = level || q.face === 'n' || q.face === 's',
            along = side ? x : z,
            off = level ? yy : side ? z : x;
          return Math.abs(off) < 0.7 && Math.abs(along) < q.wide / 2 + 0.05 && (level ? Math.abs(z) < q.high / 2 + 0.05 : yy > -0.05 && yy < q.high + 0.05);
        });
        // Down through a hole in the floor on to a room that lies just under it: that one is drawn, when the live half asks for it with r.show.
        const under = !through && p.y < oy + 0.01 && [1, 3, 5, 7].map((k) => inside(...p.clone().addScaledVector(dir, k / -dir.y).toArray())).find(Boolean);
        if (under) over.set(under.id, (over.get(under.id) ?? 0) + 1);
        else if (!through) holes.push({ eye, p });
      }
      // A ledge that no one can get to and with a wide view of nothing is behind the wall, not in the room.
      if (n >= sure && holes.length - before > LOOKS * 0.04) {
        const foot = eye.clone().setY(eye.y - 1.6);
        const reached = [...feet.values()].some((from) => {
          const path = nav.find(from, foot, hero);
          for (let i = 0; i < 40000 && path.state === 'waiting'; i++) nav.tick();
          return path.whole && path.points.length > 0 && path.points.at(-1).at.distanceTo(foot) < 1.5;
        });
        if (!reached) holes.length = before;
      }
    }
    for (const [o, n] of over) odd.push(`one looks down through the floor into ${o} (${n} looks): r.show it`);
    if (holes.length) {
      const some = [];
      for (const q of holes) if (some.length < 3 && !some.some((o) => o.p.distanceTo(q.p) < 3)) some.push(q);
      // With windows on to the land that is what they are for; without, there is nothing there to see.
      (room.plan.open || s.far ? odd : bad).push(`you can see out through the ${room.plan.open ? 'ground' : 'walls'}${s.far && !room.plan.open ? ', and this room has asked for the view, so are these all windows?' : ''} (${holes.length} of ${rays} looks): ${some.map((q) => `at ${own(q.p)} from ${own(q.eye)}`).join('; ')}`);
    }

    // Two faces in one plane fight over the same pixels.
    const fights = flicker(s);
    if (fights.length) bad.push(`faces lie in one plane and will flicker, ${fights.length} pair${fights.length > 1 ? 's' : ''}: ${fights.slice(0, 3).map((f) => `${f.a} and ${f.b} at ${own(f.at)}`).join('; ')}`);

    // Places with nothing under them.
    let pits = 0,
      pit = null;
    for (let x = -w / 2 + 1; x < w / 2 - 0.9; x += 1)
      for (let z = -d / 2 + 1; z < d / 2 - 0.9; z += 1) {
        if (ways.some((q) => q.face === 'down' && Math.abs(x - q.at[0]) < q.wide / 2 + 0.3 && Math.abs(z - q.at[2]) < q.high / 2 + 0.3)) continue;
        if (solids.ray(new T.Vector3(ox + x, oy + h - 0.7, oz + z), down, h + 1)) continue;
        // Outside a room that is no box there is only rock, and nobody falls there.
        if (!room.plan.open && !solids.ray(new T.Vector3(ox + x, oy - 0.5, oz + z), new T.Vector3(0, 1, 0), h + 1)) continue;
        pits++;
        pit ??= new T.Vector3(ox + x, oy, oz + z);
      }
    if (pits) odd.push(`${pits} square metres have no ground at all, for instance at ${own(pit)}. Whoever falls there is put back; is that meant?`);

    // Where the floor stops short and a body goes through: out from every place one can stand, a hand at a time, as long as there is room for the hero,
    // and there a ball as wide as they are is let fall. The metres above only see what has nothing over it either. What keeps bodies in is up.
    if (!room.plan.open) {
      solids.panes.push(...hull(atlas, room, atlas.doorways(id)));
      const BODY = 0.24,
        gaps = [],
        at = new T.Vector3(),
        // A door is a way out of the box, and a hole in the plan is meant to be fallen through.
        meant = (x, z, y) =>
          ways.some((q) =>
            q.face === 'up' || q.face === 'down'
              ? q.face === 'down' && Math.abs(x - ox - q.at[0]) < q.wide / 2 + 0.3 && Math.abs(z - oz - q.at[2]) < q.high / 2 + 0.3
              : Math.abs(y - oy - q.at[1]) < 1.5 && (inward[q.face][0] ? Math.abs(x - ox - q.at[0]) < 0.5 && Math.abs(z - oz - q.at[2]) < q.wide / 2 : Math.abs(z - oz - q.at[2]) < 0.5 && Math.abs(x - ox - q.at[0]) < q.wide / 2),
          );
      for (const n of nav.nodes) {
        if (n.head < 1.1) continue;
        for (let i = 0; i < 16; i++) {
          const [dx, dz] = [Math.cos((i * Math.PI) / 8), Math.sin((i * Math.PI) / 8)];
          for (let far = 0.2; far < 1.7; far += 0.2) {
            const [x, z] = [n.x + dx * far, n.z + dz * far];
            // Past the box, through a door, it is the next room's floor.
            if (Math.abs(x - ox) > w / 2 || Math.abs(z - oz) > d / 2 || !solids.fits(at.set(x, n.y + 0.06, z), BODY, 1.08)) break;
            if (solids.sweep(at.set(x, n.y + 0.5, z), down, h + 6, BODY) < h + 5.9) continue;
            if (!meant(x, z, n.y)) gaps.push(Object.assign(new T.Vector3(x, n.y, z), { from: new T.Vector3(n.x, n.y, n.z) }));
            break;
          }
        }
      }
      // One line for each hole, however many ways lead to it.
      const heaps = [];
      for (const p of gaps) {
        const near = heaps.filter((l) => l.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < 1.2)),
          all = [p, ...near.flat()];
        for (const l of near) heaps.splice(heaps.indexOf(l), 1);
        heaps.push(all);
      }
      if (heaps.length) {
        const list = heaps
          .map((l) => {
            const b = new T.Box3().setFromPoints(l),
              // Does one come to it by walking and jumping? If not, it may be behind a wall, or somewhere a ring or a stitch goes to.
              near = l.some((q, i) => i % Math.ceil(l.length / 10) === 0 && [...feet.values()].some((foot) => {
                const path = nav.find(foot, q.from, hero);
                for (let i = 0; i < 40000 && path.state === 'waiting'; i++) nav.tick();
                if (!path.whole || !path.points.length || path.points.at(-1).at.distanceTo(q.from) > 0.4) return false;
                // The map takes a step of boards that runs on behind a wall for one floor. So the last of it once more, with a body.
                const last = path.points.slice(-6),
                  body = last[0].at.clone().setY(last[0].at.y + 0.02),
                  step = new T.Vector3(),
                  was = new T.Vector3();
                let round = 0;
                for (const [k, to] of [...last.slice(1).map((p) => [p.kind, p.at]), ['walk', q]]) {
                  if (k === 'hop') body.set(to.x, to.y + 0.02, to.z);
                  for (let i = 0; i < 140; i++) {
                    step.set(to.x - body.x, 0, to.z - body.z);
                    if (step.length() < 0.1) break;
                    // Round a lamp or a crate that is in the way, on the one side and then on the other.
                    if (round) step.applyAxisAngle(up, round > 0 ? 1.4 : -1.4);
                    was.copy(body);
                    solids.move(body, step.setLength(0.08), BODY, 1.08, { step: 0.4, snap: 0.4 });
                    if (round) round -= Math.sign(round);
                    else if (was.distanceTo(body) < 0.03) round = i < 60 ? 9 : -18;
                  }
                  if (Math.hypot(to.x - body.x, to.z - body.z) > 0.6) return false;
                }
                return true;
              }));
            return { l, near, at: l.reduce((p, q) => (q.y < p.y ? q : p)), wide: b.max.x - b.min.x, deep: b.max.z - b.min.z };
          })
          .sort((a, b) => b.near - a.near || b.l.length - a.l.length);
        const say = (l) => l.map((q) => `${own(q.at)}${q.wide > 1 || q.deep > 1 ? ` (along ${q.wide.toFixed(0)} x ${q.deep.toFixed(0)} m)` : ''}`).join('; '),
          [open, shut] = [list.filter((q) => q.near), list.filter((q) => !q.near)];
        if (open.length) bad.push(`one can walk off the edge of the floor and out of the map in ${open.length} place${open.length > 1 ? 's' : ''}: ${say(open)}`);
        // The rest are behind walls, or up where only a ring or a stitch leads: for whoever wants to look.
        if (shut.length && args.falls) odd.push(`the floor stops short of the box, where nobody comes by walking and jumping, in ${shut.length} place${shut.length > 1 ? 's' : ''}: ${say(shut)}`);
      }
      solids.panes.length = 0;
    }

    // Marks the plan asks for, because somebody or something is going to stand there.
    // `staged`: the parts of a first visit (fauna/staging.ts).
    const parts = Object.fromEntries((room.plan.staged ?? []).flatMap((p) => [p.at, p.cue?.[0], ...[...p.does, ...(p.then ?? [])].map((q) => q.to)].filter(Boolean).map((m) => [m, `the first visit: ${p.who}`])));
    for (const p of room.plan.staged ?? []) if (!room.plan.life?.[p.who]) odd.push(`'${p.who}' has a part in the first visit and isn't in \`life\`: it goes when the room is next made`);
    for (const [name, what] of s.bare ? [] : Object.entries({ ...parts, ...room.plan.stands })) {
      const list = s.marks[name];
      if (!list) {
        bad.push(`the plan wants a mark '${name}' (${what}): r.mark('${name}', x, y, z, yaw)`);
        continue;
      }
      for (const m of list) {
        const p = new T.Vector3(m.at[0] + ox, m.at[1] + oy, m.at[2] + oz),
          g = solids.ray(p.clone().setY(p.y + 0.5), down, 3);
        if (!g || Math.abs(g.point.y - p.y) > 0.3) odd.push(`the mark '${name}' at ${own(p)} ${g ? `is ${(p.y - g.point.y).toFixed(1)} m above the ground` : 'has no ground under it'}. Meant?`);
      }
    }

    const used = Object.entries(s.marks).map(([k, l]) => (l.length > 1 ? `${k} x${l.length}` : k));
    if (used.length) notes.push('marks: ' + used.join(', '));
    notes.push(`textures: ${s.meshes.map((m) => `${m.tex} ${Math.round(m.index.length / 3)}`).join(', ')}`);
    return notes;
  }
} finally {
  await vite.close();
}
process.exit(failed ? 1 : 0);

/* ---------- looking ---------- */

/** What can be seen: the first face turned this way, as the card draws it. */
function seen(s) {
  const sets = [false, true].map((double) => {
    const list = s.meshes.filter((m) => m.double === double);
    if (!list.length) return null;
    const count = list.reduce((n, m) => n + m.pos.length / 3, 0),
      pos = new Float32Array(count * 3),
      rgb = new Float32Array(count * 3),
      index = [];
    let base = 0;
    for (const m of list) {
      pos.set(m.pos, base * 3);
      rgb.set(m.rgb, base * 3);
      for (const i of m.index) index.push(i + base);
      base += m.pos.length / 3;
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(pos, 3));
    g.setIndex(new T.BufferAttribute(new Uint32Array(index), 1));
    return { bvh: new MeshBVH(g), g, rgb, side: double ? T.DoubleSide : T.FrontSide };
  });
  const ray = new T.Ray();
  return (from, dir) => {
    let best = null;
    for (const o of sets) {
      if (!o) continue;
      ray.origin.copy(from);
      ray.direction.copy(dir);
      const hit = o.bvh.raycastFirst(ray, o.side, 0, best ? best.distance : Infinity);
      if (hit && (!best || hit.distance < best.distance)) best = { distance: hit.distance, point: hit.point, face: hit.face, set: o };
    }
    return best;
  };
}

/** Pairs of faces that lie in one plane, look the same way and overlap. */
function flicker(s) {
  const groups = new Map(),
    [a, b, c, n, u] = [0, 0, 0, 0, 0].map(() => new T.Vector3());
  for (const m of s.meshes)
    for (let i = 0; i < m.index.length; i += 3) {
      a.fromArray(m.pos, m.index[i] * 3);
      b.fromArray(m.pos, m.index[i + 1] * 3);
      c.fromArray(m.pos, m.index[i + 2] * 3);
      n.subVectors(b, a).cross(u.subVectors(c, a));
      const area = n.length() / 2;
      if (area < 0.02) continue;
      n.divideScalar(area * 2);
      const key = [n.x, n.y, n.z].map((v) => Math.round(v * 200) + 0).join() + ',' + Math.round(n.dot(a) / 0.003),
        // Flat, along the two axes the plane is widest in.
        k = Math.abs(n.y) > 0.6 ? [0, 2] : Math.abs(n.x) > 0.6 ? [1, 2] : [0, 1],
        p = [a, b, c].map((v) => [v.getComponent(k[0]), v.getComponent(k[1])]),
        us = p.map((q) => q[0]);
      let list = groups.get(key);
      if (!list) groups.set(key, (list = []));
      list.push({ p, tex: m.tex, area, k, at: a.clone().add(b).add(c).divideScalar(3), from: Math.min(...us), to: Math.max(...us) });
    }
  const within = (p, x, y) => {
    let sign = 0;
    for (let i = 0; i < 3; i++) {
      const [ax, ay] = p[i],
        [bx, by] = p[(i + 1) % 3],
        e = ((bx - ax) * (y - ay) - (by - ay) * (x - ax)) / Math.hypot(bx - ax, by - ay);
      if (Math.abs(e) < 0.015 || (sign && Math.sign(e) !== sign)) return false;
      sign = Math.sign(e);
    }
    return true;
  };
  const out = [];
  for (const list of groups.values()) {
    if (list.length < 2) continue;
    list.sort((p, q) => p.from - q.from);
    for (let i = 0; i < list.length; i++)
      for (let j = i + 1; j < list.length && list[j].from < list[i].to - 0.02; j++) {
        const [small, big] = list[i].area < list[j].area ? [list[i], list[j]] : [list[j], list[i]];
        let hit = null;
        for (let g = 1; g < 7 && !hit; g++)
          for (let f = 1; f < 7 - g && !hit; f++) {
            const [p, q, r] = small.p,
              x = p[0] + ((q[0] - p[0]) * g + (r[0] - p[0]) * f) / 7,
              y = p[1] + ((q[1] - p[1]) * g + (r[1] - p[1]) * f) / 7;
            if (within(big.p, x, y) && within(small.p, x, y)) hit = [x, y];
          }
        if (!hit) continue;
        const at = small.at.clone();
        at.setComponent(small.k[0], hit[0]);
        at.setComponent(small.k[1], hit[1]);
        out.push({ a: small.tex, b: big.tex, at });
        if (out.length > 400) return out;
      }
  }
  return out;
}

/** The room by its light alone, one ray for each pixel. */
function picture(room, s, ways) {
  const [ox, oy, oz] = room.plan.at,
    [w, h, d] = room.plan.size,
    wide = +(args.wide ?? 640),
    flat = args.top !== undefined || args.side !== undefined,
    span = args.top !== undefined ? [w, d] : ['e', 'w'].includes(args.side) ? [d, h] : [w, h],
    high = flat ? Math.round((wide * span[1]) / span[0]) : Math.round((wide * 9) / 16),
    cast = seen(s),
    px = Buffer.alloc((wide * 3 + 1) * high),
    from = new T.Vector3(),
    dir = new T.Vector3(),
    corner = [0, 0, 0, 0].map(() => new T.Vector3()),
    num = (t) => new T.Vector3(...t.replace('~', '').split(',').map(Number)),
    cam = new T.PerspectiveCamera(+(args.fov ?? 62), 16 / 9, 0.1, 500);
  if (!flat) {
    const q = ways[args.door] ?? Object.values(ways)[0],
      sx = Math.sin(q.yaw),
      sz = Math.cos(q.yaw);
    if (args.cam) cam.position.copy(num(args.cam));
    else cam.position.set(q.at[0] + sx * 0.5, q.at[1] + 2.4, q.at[2] + sz * 0.5);
    const at = args.look ? num(args.look) : args.cam ? new T.Vector3(0, h * 0.25, 0) : new T.Vector3(q.at[0] + sx * 10, q.at[1] + 1.4, q.at[2] + sz * 10),
      o = new T.Vector3(ox, oy, oz);
    cam.position.add(o);
    cam.lookAt(at.add(o));
    cam.updateMatrixWorld();
  }
  const cut = args.top === true || args.top === undefined ? h - 0.7 : +args.top;
  for (let j = 0; j < high; j++)
    for (let i = 0; i < wide; i++) {
      const u = (i + 0.5) / wide - 0.5,
        v = (j + 0.5) / high - 0.5;
      if (args.top !== undefined) {
        from.set(ox + u * w, oy + cut, oz + v * d);
        dir.set(0, -1, 0);
      } else if (flat) {
        // One metre in, so that the wall on this side is behind the eye.
        const y = oy + (0.5 - v) * h;
        if (args.side === 's') (from.set(ox + u * w, y, oz + d / 2 - 1), dir.set(0, 0, -1));
        else if (args.side === 'n') (from.set(ox - u * w, y, oz - d / 2 + 1), dir.set(0, 0, 1));
        else if (args.side === 'e') (from.set(ox + w / 2 - 1, y, oz - u * d), dir.set(-1, 0, 0));
        else (from.set(ox - w / 2 + 1, y, oz + u * d), dir.set(1, 0, 0));
      } else {
        from.copy(cam.position);
        dir.set(u * 2, -v * 2, 0.5).unproject(cam).sub(from).normalize();
      }
      const hit = cast(from, dir),
        o = j * (wide * 3 + 1) + 1 + i * 3;
      let c = [0.32, 0.38, 0.46];
      if (hit) {
        const three = [hit.face.a, hit.face.b, hit.face.c],
          P = hit.set.g.attributes.position;
        three.forEach((n, k) => corner[k].fromBufferAttribute(P, n));
        const bar = T.Triangle.getBarycoord(hit.point, corner[0], corner[1], corner[2], corner[3]) ?? corner[3].set(1, 0, 0),
          share = bar.toArray(),
          mist = flat ? 0 : 1 - Math.exp(-hit.distance / 90);
        c = c.map((sky, k) => three.reduce((n, at, q) => n + hit.set.rgb[at * 3 + k] * share[q], 0) * 0.6 * (1 - mist) + sky * mist);
      }
      for (let k = 0; k < 3; k++) px[o + k] = Math.min(255, 255 * Math.pow(Math.max(0, c[k] / (1 + c[k] * 0.25)), 1 / 2.2));
    }
  const part = (type, data) => {
    const out = Buffer.alloc(data.length + 12);
    out.writeUInt32BE(data.length, 0);
    out.write(type, 4, 'latin1');
    data.copy(out, 8);
    out.writeUInt32BE(crc32(out.subarray(4, data.length + 8)), data.length + 8);
    return out;
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(wide, 0);
  head.writeUInt32BE(high, 4);
  head.set([8, 2, 0, 0, 0], 8);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), part('IHDR', head), part('IDAT', deflateSync(px)), part('IEND', Buffer.alloc(0))]);
}
