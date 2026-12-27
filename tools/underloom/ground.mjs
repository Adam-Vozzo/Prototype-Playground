// Where is the ground one sees not the ground one stands on? No browser: node tools/underloom/ground.mjs [<region>[.room] ...]
//   (nothing named)     every room
//   --flags '#carder'   as the rooms are after those events
//   --why               also: what is to blame, added up over all rooms looked at, and what was let off and how often
//   --all               every patch, not only the three worst of each kind in a room
//   --json out.json     the patches, for other tools
//   --deep 0.06         what counts as sinking, metres (0.2: the hero's knees). A small animal is gone at a hand's breadth; ankles show at less
//   --probe x,z         one place (the room's own space): its floors, what is drawn there, and how the hero got there
//
// Every quarter of a metre that the hero can walk, drop or jump to from a door is asked two things:
//   sinking   something drawn and opaque that carries nothing lies more than 0.2 m over the feet and under the top of the head (1.08 m)
//   hovering  nothing is drawn within 0.2 m of the feet, there or a quarter of a metre beside, and nothing above them either
// Only patches that hold a square of 0.5 m count. `feet` is where the game would set the hero down: the highest of its nine
// probes under the body (Solids.ground), so a slot or an edge that the body bridges is no fault. What is waded through is let off
// by what it is (LET_OFF below, and water), and floors that only the live half draws are named one by one (LIVE). Listed first: rooms most players get to first, and patches on the way
// between two doors.
// What it can't see: what the `live` half draws or moves (lifts, water, r.m.part), ledges reached only by a rope, a ride or a
// swim, a wall or post that is drawn and not solid with its top over the head, and a hollow one walks into under ground that is
// drawn higher than the head.
import { writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import * as T from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { compile, passes } from './plan/solve.mjs';
import { walk } from './plan/walk.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..'),
  HOME = '/src/prototypes/underloom/';
const args = {},
  names = [];
for (let i = 2; i < process.argv.length; i++) {
  const s = process.argv[i];
  if (!s.startsWith('--')) names.push(s);
  else args[s.slice(2)] = ['why', 'all'].includes(s.slice(2)) ? true : process.argv[++i];
}

/** Metres. RADIUS is the hero's (player/player.ts), STEP what they walk up (player/moves.ts); their height is read from the game. */
const GRID = 0.25,
  SUNK = Number(args.deep ?? 0.2),
  AIR = 0.2,
  STEP = 0.4,
  RADIUS = 0.24,
  WADE = 0.6;

/**
 * What one may go into up to the knees or walk under with no harm done, judged by what it is. `is` gets the face: `tex` its paint,
 * `by` the functions that made it (nearest first), `solid` whether it also carries, `holes` whether its paint is cut out,
 * `sway` whether it moves in the wind.
 */
const LET_OFF = [
  { why: 'cut-out paint: a card of grass, leaves, thread, lace or net is mostly holes', is: (f) => f.holes },
  { why: 'it moves in the wind: grass, hung cloth and leaves part for a body', is: (f) => f.sway },
  { why: 'loose lint or wool heaped up that carries nothing, to the thighs at most: one wades it', is: (f, deep) => /^(lint|wisps)$/.test(f.tex) && deep <= WADE },
  { why: 'hung ribbons, which trail across the floor where they end', is: (f) => /^ribbon\b/.test(f.by) },
  { why: "poppies, and the great moth's fur: stalks and locks one walks through like long grass", is: (f) => /^(poppy|fur)\b/.test(f.by) },
];
const letOff = (f, deep) => LET_OFF.find((e) => e.is(f, deep));

/**
 * Floors the live half draws, which this can't see: each was stood on in the game and looked at. By room and by whose clip
 * carries one.
 */
const LIVE = {
  'thrums.ropewalk ground': 'a net of rope over the pit',
  'thrums.stair stairwell': 'a tape stitched zigzag over the drop',
  'dye.steamlift steamlift': 'hoops of rope over the vat',
  'treadles.underbeam underbeam': 'an iron grate',
  'selvage.town kitchen': 'the kettle on the stove',
};

/** Where else one looks for a floor under the feet: a quarter metre all round, close enough that no grate is missed between its bars. */
const BESIDE = [0.13, 0.25].flatMap((r) => Array.from({ length: 8 }, (_, i) => [Math.sin((i * Math.PI) / 4) * r, Math.cos((i * Math.PI) / 4) * r]));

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
try {
  const { makeShape, atlas } = await load('world/shapes.ts'),
    { Solids, makeChunk } = await load('game/solids.ts'),
    { Nav } = await load('fauna/nav.ts'),
    { Mason, solidGeometry } = await load('areas/mason.ts'),
    { cutouts } = await load('look/paint.ts'),
    { STAND: HEAD } = await load('player/me.ts'),
    { paintSelvage } = await load('areas/selvage/paint.ts');
  paintSelvage();

  const named = labels(Mason);
  const flags = typeof args.flags === 'string' ? args.flags.split(',') : [];
  const wanted = [...atlas.rooms.keys()].filter((id) => atlas.rooms.get(id).plan.at && (names.length ? names.some((n) => id === n || id.startsWith(n + '.')) : !id.startsWith('proof.')));
  if (!wanted.length) throw new Error(`No room is called ${names.join(' or ')}. Regions: ${atlas.regions.map((r) => r.id).join(', ')}`);
  const when = await arrivals();

  /** A room's shape, its solids and what of it is drawn, made once. */
  const made = new Map();
  async function room(id) {
    if (made.has(id)) return made.get(id);
    const it = makeShape(id, flags);
    let step = await it.next();
    while (!step.done) step = await it.next();
    const s = step.value,
      chunk = s.solid && makeChunk(solidGeometry(s.solid)),
      drawn = [];
    s.meshes.forEach((m, i) => {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.BufferAttribute(m.pos, 3));
      // The tree sorts the index, so it gets a copy of its own.
      g.setIndex(new T.BufferAttribute(m.index.slice(), 1));
      drawn.push({ bvh: new MeshBVH(g), g, side: m.double ? T.DoubleSide : T.FrontSide, faces: named.drawn[i] });
    });
    const out = { s, chunk, drawn, solid: named.solid };
    made.set(id, out);
    return out;
  }
  const bounds = (id, grow = 0) => {
    const [x, y, z] = atlas.rooms.get(id).plan.at,
      [w, h, d] = atlas.rooms.get(id).plan.size;
    return new T.Box3(new T.Vector3(x - w / 2 - grow, y - grow, z - d / 2 - grow), new T.Vector3(x + w / 2 + grow, y + h + grow, z + d / 2 + grow));
  };

  const all = [],
    blame = new Map(),
    let_ = new Map();
  let looked = 0;
  for (const id of wanted) {
    const mine = await room(id);
    if (mine.s.broken || mine.s.bare || !mine.chunk) {
      console.log(`${id}: ${mine.s.broken ? 'the shape fails' : mine.s.bare ? 'nobody has built it' : 'nothing is solid'}, not looked at`);
      continue;
    }
    looked++;
    // What stands over the fence is there as well, in the game.
    const box = bounds(id, 1),
      others = [...atlas.rooms.keys()].filter((o) => o !== id && atlas.rooms.get(o).plan.at && !o.startsWith('proof.') && box.intersectsBox(bounds(o))),
      near = [];
    for (const o of others) near.push(await room(o));
    const found = look(id, mine, near, others);
    all.push(...found);
    if (found.length) report(id, found);
  }
  all.sort(order);
  console.log(`\n${looked} rooms looked at. ${all.length} patches: ${all.filter((p) => p.kind === 'sinking').length} sinking, ${all.filter((p) => p.kind === 'hovering').length} hovering, in ${new Set(all.map((p) => p.room)).size} rooms.`);
  if (args.why) {
    for (const [title, map] of [['to blame', blame], ['let off', let_]]) {
      console.log(`\n${title} (square metres, rooms, what):`);
      for (const [k, v] of [...map].sort((a, b) => b[1].area - a[1].area).slice(0, 60)) console.log(`  ${(v.area).toFixed(1).padStart(7)}  ${String(v.rooms.size).padStart(3)}  ${k}`);
    }
  }
  if (args.json) writeFileSync(args.json, JSON.stringify(all, null, 1));

  function report(id, found) {
    const w = when.get(id);
    console.log(`${id}  (${w ? `most players' first visit ${hm(w.clock)}` : 'seldom visited'})`);
    for (const kind of ['sinking', 'hovering']) {
      const list = found.filter((p) => p.kind === kind).sort(order);
      for (const p of args.all ? list : list.slice(0, 3))
        console.log(`  ${kind.padEnd(8)} ${p.area.toFixed(1)} m² at ${p.at.map((v) => v.toFixed(1)).join(', ')}, ${kind === 'sinking' ? `${p.typical.toFixed(2)} m deep (most ${p.most.toFixed(2)})` : `nearest drawn ${p.typical.toFixed(2)} m under`}, ${p.way < 1.5 ? 'on the way' : `${p.way.toFixed(0)} m off the way`}. ${p.what}`);
      if (!args.all && list.length > 3) console.log(`  and ${list.length - 3} more ${kind}`);
    }
  }

  function look(id, mine, near, others) {
    const plan = atlas.rooms.get(id).plan,
      [ox, oy, oz] = plan.at,
      [w, h, d] = plan.size,
      solids = new Solids(),
      rooms = [mine, ...near],
      down = new T.Vector3(0, -1, 0),
      v = new T.Vector3();
    for (const o of rooms) {
      if (o.chunk) solids.addChunk(o.chunk);
      // Nobody stands in a hurting bath, and deep water is swum.
      solids.zones.push(...o.s.zones.map(({ min, max, ...z }) => ({ ...z, box: new T.Box3(new T.Vector3(...min), new T.Vector3(...max)) })));
    }
    const water = solids.zones.filter((z) => z.kind === 'water' && z.on !== false).map((z) => z.box),
      // Every surface of water, shallow ones too: [from x, to x, from z, to z, its height].
      pools = [id, ...others].flatMap((o, i) => {
        const [x, y, z] = atlas.rooms.get(o).plan.at;
        return rooms[i].s.waters.map(([px, py, pz, pw, pd]) => [x + px - pw / 2, x + px + pw / 2, z + pz - pd / 2, z + pz + pd / 2, y + py]);
      });
    const area = bounds(id);
    area.min.y -= 1;

    // Where the game would set the hero down on this floor, and whether there is room for them there.
    const feet = (n) => Math.max(n.y, solids.ground(v.set(n.x, n.y, n.z), RADIUS, STEP, 0.1)?.y ?? n.y);
    const fine = new Nav(solids, area, mine.chunk, true, GRID),
      stand = new Array(fine.nodes.length);
    const standing = (i) => {
      if (stand[i] !== undefined) return stand[i];
      const n = fine.nodes[i];
      if (n.head < 0.9 || n.hurts) return (stand[i] = null);
      const y = feet(n);
      // A little slimmer than the hero, so that a place beside a wall isn't lost between two points of the grid.
      return (stand[i] = solids.fits(new T.Vector3(n.x, y + 0.05, n.z), RADIUS - 0.04, HEAD - 0.05) ? y : null);
    };

    // Doors, as room.mjs finds them.
    const inward = { n: [0, 1], s: [0, -1], e: [-1, 0], w: [1, 0] },
      doors = [];
    for (const q of Object.values(atlas.doorways(id))) {
      const at = new T.Vector3(q.at[0] + ox, q.at[1] + oy, q.at[2] + oz);
      if (q.face === 'up') {
        const g = solids.ray(at.clone().add(new T.Vector3(0, -0.8, 0)), down, h + 5);
        if (g) doors.push(g.point.clone());
      } else if (q.face === 'down') doors.push(at.clone().add(new T.Vector3(q.wide / 2 + 0.6, 0.1, 0)));
      else {
        const [ix, iz] = inward[q.face];
        for (const deep of [0.9, 1.5]) {
          const g = solids.ray(new T.Vector3(at.x + ix * deep, at.y + 1, at.z + iz * deep), down, 4);
          if (g) {
            doors.push(g.point.clone());
            break;
          }
        }
      }
    }
    const marks = Object.values(mine.s.marks).flatMap((l) => l.map((m) => new T.Vector3(m.at[0] + ox, m.at[1] + oy, m.at[2] + oz)));

    // Far reaches: what walking and jumping gets to, on the game's own coarse net.
    const coarse = new Nav(solids, area, mine.chunk),
      hero = { radius: RADIUS, height: HEAD, step: STEP, up: 2.2, across: 4.5, drop: 14, climb: false, wade: 99 },
      got = new Set();
    for (const p of doors.length ? doors : marks) {
      const i = coarse.nearest(p, undefined, 6);
      if (i >= 0) got.add(i);
    }
    for (const i of got) {
      if (!coarse.nodes[i].links) coarse.expand(i);
      for (const l of coarse.nodes[i].links) {
        if (l.kind === 'walk' ? l.rise > STEP : l.rise > hero.up || -l.rise > hero.drop || l.across > hero.across) continue;
        const m = coarse.nodes[l.to];
        if (m.head >= hero.height && !m.hurts) got.add(l.to);
      }
    }
    // Then every quarter metre that one walks or drops to from there.
    const reached = new Set(),
      from = new Map();
    const column = (x, z) => {
      const i = Math.round((x - (area.min.x + GRID * 0.5 + 0.013)) / GRID),
        j = Math.round((z - (area.min.z + GRID * 0.5 + 0.017)) / GRID);
      return i < 0 || j < 0 || i >= fine.nx || j >= fine.nz ? -1 : j * fine.nx + i;
    };
    const seed = (x, y, z) => {
      const c = column(x, z);
      if (c < 0) return;
      for (const i of fine.columns[c]) if (Math.abs(fine.nodes[i].y - y) < 0.3 && standing(i) !== null) reached.add(i);
    };
    for (const i of got) {
      const n = coarse.nodes[i];
      // Beside it too, where the two nets don't share a point; but not through a wall.
      for (const [dx, dz] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]])
        if (!(dx || dz) || !solids.ray(new T.Vector3(n.x, n.y + 0.5, n.z), new T.Vector3(dx, 0, dz), 0.4)) seed(n.x + dx * 0.4, n.y, n.z + dz * 0.4);
    }
    for (const p of doors) seed(p.x, p.y, p.z);
    for (const i of reached) {
      const n = fine.nodes[i],
        y = standing(i),
        cx = n.column % fine.nx,
        cz = (n.column / fine.nx) | 0;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        if (cx + dx < 0 || cz + dz < 0 || cx + dx >= fine.nx || cz + dz >= fine.nz) continue;
        let best = -1;
        for (const j of fine.columns[(cz + dz) * fine.nx + cx + dx]) {
          const m = standing(j),
            over = fine.nodes[j];
          if (m === null || m > y + STEP || y - m > 14 || (best >= 0 && m <= standing(best))) continue;
          // And nothing in the way down to it, or the walk goes through boards into whatever hollow is under them.
          if (y + STEP - m > 0.1 && solids.ray(new T.Vector3(over.x, y + STEP, over.z), down, y + STEP - m - 0.1)) continue;
          best = j;
        }
        if (best >= 0 && !reached.has(best)) (reached.add(best), from.set(best, i));
      }
    }

    // What is drawn over and under each of those places.
    const ray = new T.Ray(new T.Vector3(), down),
      sets = rooms.flatMap((o) => o.drawn);
    const hits = (x, y, z, far) => {
      const out = [];
      ray.origin.set(x, y, z);
      for (const o of sets) for (const q of o.bvh.raycast(ray, o.side, 0, far)) out.push({ y: q.point.y, face: o.faces[q.face.a] });
      return out;
    };
    const faults = { sinking: new Map(), hovering: new Map() };
    const inside = bounds(id);
    for (const i of reached) {
      const n = fine.nodes[i],
        y = standing(i),
        p = new T.Vector3(n.x, y + 0.05, n.z);
      if (n.x < inside.min.x || n.x > inside.max.x || n.z < inside.min.z || n.z > inside.max.z || water.some((b) => b.containsPoint(p))) continue;
      const list = hits(n.x, y + HEAD, n.z, HEAD + AIR);
      let worst = null;
      for (const q of list) {
        q.f = { ...q.face, holes: cutouts.has(q.face.tex) };
        // A face that carries where it is drawn stops a body: one can't be in it. (In the band it is a ceiling just over the head.)
        if (q.y <= y + SUNK || q.f.solid) continue;
        const wet = pools.some(([x0, x1, z0, z1, top]) => n.x >= x0 && n.x <= x1 && n.z >= z0 && n.z <= z1 && q.y <= top + 0.08);
        const e = wet ? { why: 'in water or floating on it: one wades it' } : letOff(q.f, q.y - y);
        if (e) add(let_, `${e.why}: ${q.f.by} [${q.f.tex}]`, GRID * GRID, id);
        else if (!worst || q.y > worst.y) worst = q;
      }
      const key = n.column + ':' + i;
      if (worst) faults.sinking.set(key, { x: n.x, y, z: n.z, column: n.column, depth: worst.y - y, what: `${worst.f.by} [${worst.f.tex}]` });
      else if (!list.length && !BESIDE.some(([dx, dz]) => hits(n.x + dx, y + AIR, n.z + dz, AIR * 2).length)) {
        const under = hits(n.x, y - AIR, n.z, 40).reduce((m, q) => Math.max(m, q.y), -Infinity);
        const by = carrier(rooms, n.x, y, n.z),
          live = LIVE[`${id} ${by.replace('clip by clip < ', '')}`];
        if (live) add(let_, `${live}, drawn by the live half: ${id}`, GRID * GRID, id);
        else faults.hovering.set(key, { x: n.x, y, z: n.z, column: n.column, depth: Math.min(40, y - under), what: 'what carries: ' + by });
      }
    }

    if (args.probe) {
      const [x, z] = args.probe.split(',').map(Number),
        col = column(x + ox, z + oz);
      for (const i of fine.columns[col] ?? []) {
        const n = fine.nodes[i];
        console.log('floor', (n.y - oy).toFixed(2), 'head', n.head.toFixed(2), 'stands', standing(i) === null ? 'no' : (standing(i) - oy).toFixed(2), 'reached', reached.has(i));
      }
      for (const q of hits(x + ox, oy + h, z + oz, h + 2).sort((a, b) => b.y - a.y)) console.log('drawn', (q.y - oy).toFixed(2), q.face.by, q.face.tex, q.face.solid);
      for (const i of fine.columns[col] ?? [])
        if (reached.has(i)) {
          // Back the way it was reached.
          let at = i;
          const seen = new Set([at]), trail = [];
          for (let k = 0; k < 4000 && at !== undefined; k++) {
            const m = fine.nodes[at];
            if (k % 8 === 0) trail.push([m.x - ox, m.y - oy, m.z - oz].map((v) => v.toFixed(1)).join(','));
            at = from.get(at);
          }
          console.log('from', trail.join(' <- '));
        }
    }

    // The way between the doors, to tell how much one is in the way.
    coarse.most = 1e6;
    const route = [];
    for (const a of doors)
      for (const b of doors) {
        if (a === b) continue;
        const path = coarse.find(a, b, hero);
        for (let i = 0; i < 40000 && path.state === 'waiting'; i++) coarse.tick();
        let last = a;
        for (const p of path.points) {
          for (let k = 0; k <= 1; k += 0.5 / Math.max(0.5, last.distanceTo(p.at))) route.push(new T.Vector3().lerpVectors(last, p.at, k));
          last = p.at;
        }
      }

    // Faults that touch are one patch, if it holds a square of half a metre.
    const out = [];
    for (const kind of ['sinking', 'hovering']) {
      const byColumn = new Map();
      for (const f of faults[kind].values()) (byColumn.get(f.column) ?? byColumn.set(f.column, []).get(f.column)).push(f);
      const at = (c, y) => byColumn.get(c)?.find((f) => Math.abs(f.y - y) < STEP);
      for (const start of faults[kind].values()) {
        if (start.seen) continue;
        const patch = [start];
        start.seen = true;
        let square = false;
        for (const f of patch) {
          const x = f.column % fine.nx;
          if (x + 1 < fine.nx && at(f.column + 1, f.y) && at(f.column + fine.nx, f.y) && at(f.column + fine.nx + 1, f.y)) square = true;
          for (let dx = -1; dx <= 1; dx++)
            for (let dz = -1; dz <= 1; dz++) {
              if (x + dx < 0 || x + dx >= fine.nx) continue;
              const g = at(f.column + dz * fine.nx + dx, f.y);
              if (g && !g.seen) {
                g.seen = true;
                patch.push(g);
              }
            }
        }
        if (!square) continue;
        const depths = patch.map((f) => f.depth).sort((a, b) => a - b),
          typical = depths[depths.length >> 1],
          counts = new Map();
        for (const f of patch) counts.set(f.what, (counts.get(f.what) ?? 0) + 1);
        const what = [...counts].sort((a, b) => b[1] - a[1])[0][0];
        // The place in the patch nearest its middle, so that whoever goes to look stands on it.
        const mid = patch.reduce((m, f) => m.add(v.set(f.x, f.y, f.z)), new T.Vector3()).divideScalar(patch.length),
          spot = patch.reduce((best, f) => (Math.hypot(f.x - mid.x, f.z - mid.z, f.y - mid.y) < Math.hypot(best.x - mid.x, best.z - mid.z, best.y - mid.y) ? f : best));
        let way = 99;
        for (const f of patch) for (const q of route) way = Math.min(way, Math.hypot(f.x - q.x, f.z - q.z, (f.y - q.y) * 1.5));
        const found = {
          room: id,
          kind,
          at: [spot.x - ox, spot.y - oy, spot.z - oz],
          area: patch.length * GRID * GRID,
          typical,
          most: depths.at(-1),
          way,
          what,
          clock: when.get(id)?.clock ?? 1e9,
          share: when.get(id)?.share ?? 0,
        };
        add(blame, `${kind}: ${what}`, found.area, id);
        out.push(found);
      }
    }
    return out;
  }

  /** What made the solid face the feet are on. */
  function carrier(rooms, x, y, z) {
    const ray = new T.Ray(new T.Vector3(), new T.Vector3(0, -1, 0));
    let best = null;
    for (const [dx, dz] of [[0, 0], [0.19, 0], [-0.19, 0], [0, 0.19], [0, -0.19]]) {
      ray.origin.set(x + dx, y + 0.05, z + dz);
      for (const o of rooms) {
        const q = o.chunk?.bvh.raycastFirst(ray, T.DoubleSide, 0, 0.15);
        if (q && (!best || q.point.y > best.y)) best = { y: q.point.y, face: o.solid[o.chunk.geometry.index.getX(q.faceIndex * 3)] };
      }
      if (best) break;
    }
    return best ? `${best.face.by}${best.face.tex ? ` [${best.face.tex}]` : ''}` : 'an edge beside';
  }
  function add(map, key, area, id) {
    let o = map.get(key);
    if (!o) map.set(key, (o = { area: 0, rooms: new Set() }));
    o.area += area;
    o.rooms.add(id);
  }

  /** When players get to each room: a hundred of them walk the plan as wander.mjs has them. */
  async function arrivals() {
    const plan = await load('world/plan/index.ts'),
      { Atlas } = await load('world/atlas.ts'),
      w = compile(new Atlas(plan.regions), { start: plan.start, starting: plan.starting ?? [] }),
      end = w.things.find((t) => t.gives === plan.ending),
      random = (a) => () => {
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    const clocks = new Map();
    for (let i = 0; i < 100; i++) {
      const run = walk(w, { style: 'wander', goal: (s) => s.home.has(end.room) && passes(end.alts, s.K), end, rng: random(7919 + i), roam: 30 + (i % 4) * 20 }),
        first = new Map();
      for (const s of run.steps) if (!first.has(s.room)) first.set(s.room, s.clock);
      for (const [r, c] of first) (clocks.get(r) ?? clocks.set(r, []).get(r)).push(c);
    }
    return new Map([...clocks].map(([r, l]) => [r, { clock: l.sort((a, b) => a - b)[l.length >> 1], share: l.length / 100 }]));
  }
} finally {
  await vite.close();
}

/** Most likely stood on first: by the half hour in which players get there, the way before the corners, then how much of the body is in it. */
function order(a, b) {
  const half = (p) => (p.share < 0.5 ? 99 : Math.floor(p.clock / 1800)),
    off = (p) => (p.way < 1.5 ? 0 : p.way < 4 ? 1 : 2),
    big = (p) => Math.min(p.area, 8) * (p.kind === 'sinking' ? Math.min(p.typical, 1.2) : 0.5);
  return half(a) - half(b) || off(a) - off(b) || big(b) - big(a);
}
function hm(s) {
  return `${Math.floor(s / 3600)}:${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}`;
}

/**
 * Has Mason note who made every corner of a face, and what it is to look at and to touch. Returns the notes of whatever was
 * baked last: `drawn` by mesh and corner, `solid` by corner of the solids.
 */
function labels(Mason) {
  const M = Mason.prototype,
    own = new Set(['quad', 'tri', 'poly', 'box', 'card', 'geo', 'ledge', 'lathe', 'bar', 'cable', 'prism', 'arch', 'stairs', 'with', 'at', 'hand', 'small', 'batch', 'collide', 'Mason', 'build', 'eval', 'Array', 'Map', 'Object', 'new', 'makeShape', 'shapeRoom', 'next']),
    out = { drawn: [], solid: [] },
    notes = new WeakMap(),
    solids = new WeakMap();
  let now = null,
    batch = null;
  const maker = () => {
    const was = Error.stackTraceLimit;
    Error.stackTraceLimit = 14;
    const stack = new Error().stack;
    Error.stackTraceLimit = was;
    const list = [];
    for (const line of stack.split('\n').slice(1)) {
      const m = line.match(/at (?:async )?(?:new )?(?:[\w$]+\.)*([\w$]+) \((.*?):\d+:\d+\)?$/);
      if (!m || own.has(m[1]) || /node_modules|ground\.mjs|^node:/.test(m[2])) continue;
      if (/world\/bake\.ts$/.test(m[2])) break;
      if (list.at(-1) !== m[1]) list.push(m[1]);
      if (list.length === 2) break;
    }
    return list.join(' < ') || 'the room';
  };
  const wrap = (name, make) => {
    const f = M[name];
    M[name] = make(f);
  };
  wrap('batch', (f) => function (coat) {
    return (batch = f.call(this, coat));
  });
  wrap('collide', (f) => function (pts, surface) {
    let list = solids.get(this);
    if (!list) solids.set(this, (list = []));
    if (!this.capture) for (let i = 0; i < pts.length; i++) list.push(now ?? { by: 'clip', tex: '' });
    return f.call(this, pts, surface);
  });
  for (const name of ['quad', 'geo'])
    wrap(name, (f) => function (...a) {
      const coat = a[name === 'quad' ? 4 : 2],
        outer = now;
      const solid = coat.solid !== false && this.surfaceOf(coat) !== null;
      // A clip is a box nobody sees: say so, and who asked for it.
      const clip = coat.cell === 999;
      now = { by: (clip ? 'clip by ' : '') + maker(), tex: clip ? '' : (coat.tex ?? 'plain'), solid, sway: !!coat.sway };
      const r = f.apply(this, a),
        b = batch;
      let list = notes.get(b);
      if (!list) notes.set(b, (list = []));
      while (list.length < b.pos.length / 3) list.push(now);
      now = outer;
      return r;
    });
  wrap('bake', (f) => function* () {
    out.drawn = [...this.batches.values()].map((b) => notes.get(b) ?? []);
    out.solid = solids.get(this) ?? [];
    return yield* f.call(this);
  });
  return out;
}
