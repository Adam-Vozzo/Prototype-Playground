#!/usr/bin/env node
/**
 * node tools/underloom/perches.mjs cards.stormdoor | cards | --all   [--json out/perches.json] [--flags '#reader']
 *
 * Survey, not a proof. One connected walking surface is one perch. Start at door landings, beds,
 * spawns and the ordinary route to each marked item (assumes the room's ways work). Look for the
 * next lip a pin will hold under, and for places to stand on a pin on the way. Breadth first.
 * Coordinates in the report are local metres. The JSON keeps the throw, the pin head, where to
 * stand and the previous perch for each link, plus the individual openings and camera bearings.
 * At flooded doors with no dry start, assume one can swim to the dry rim. For the
 * lower water level run treadles --flags '#treadler'. 'close' means a stand-in within
 * one line length of the aperture. 'back' means only reverse winding beyond the pivot.
 *
 * Static shapes. No movers, rivals for aim, shoulder animation, moving starts, trick releases,
 * wall jumps or swinging. Sampling can miss a thin rail or a narrow shot. A gap is tested with
 * the game's capsule. Outside a room neighbouring geometry depends on what the stream has awake,
 * so landings there are forecasts. A view names what needs looking at, not whether it's ugly.
 */
import { writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'vite';
import * as T from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { root, into } from './browser.mjs';

const args = process.argv.slice(2);
function option(name) {
  const i = args.indexOf(name);
  if (i >= 0) return args.splice(i, 2)[1];
}
const json = option('--json'), flags = (option('--flags') ?? '').split(',').filter(Boolean);
const vite = await createServer({
  root, configFile: false, logLevel: 'error', appType: 'custom', cacheDir: join(tmpdir(), 'underloom-room'),
  optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false, ws: false, watch: null },
});
const load = (path) => vite.ssrLoadModule('/src/prototypes/underloom/' + path + '.ts');
const { makeShape, atlas } = await load('world/shapes'),
  { Solids, makeChunk } = await load('game/solids'),
  { SURFACES } = await load('game/surfaces'),
  { makeTuning } = await load('game/tuning'),
  { STAND, REACH, SIZE } = await load('player/me'),
  { Nav } = await load('fauna/nav'),
  { hull } = await load('world/hull'),
  { Mason, solidGeometry } = await load('areas/mason'),
  { paintSelvage } = await load('areas/selvage/paint');
paintSelvage();
// Geometry only. Keep exactly the triangles that would be drawn, without lighting every vertex.
Mason.prototype.bake = function* () {
  const meshes = [];
  this.dye(b => meshes.push({ pos: b.pos, index: b.index, double: b.double }));
  return meshes;
};
const { line, pin, jump, move, camera } = makeTuning();
const chunks = new Map();
async function adjacent(id) {
  if (!chunks.has(id)) {
    const it = makeShape(id, flags, true);
    let s = await it.next();
    while (!s.done) s = await it.next();
    chunks.set(id, s.value.solid && makeChunk(solidGeometry(s.value.solid)));
  }
  return chunks.get(id);
}
const R = 0.24, CELL = 0.4, STEP = 0.4;
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const up = V(0, 1), down = V(0, -1), higher = (p, h) => p.clone().addScaledVector(up, h);
const compass = ['S', 'SE', 'E', 'NE', 'N', 'NW', 'W', 'SW'];
const directions = Array.from({ length: 16 }, (_, i) => V(Math.sin(i * Math.PI / 8), 0, Math.cos(i * Math.PI / 8)));
const faces = { s: directions[0], e: directions[4], n: directions[8], w: directions[12], up, down };
const rooms = [...atlas.rooms].filter(([id, r]) => r.plan.at && !id.startsWith('proof.')).map(([id, { plan }]) => {
  const at = V(...plan.at), [w, h, d] = plan.size;
  return { id, at, open: !!plan.open, box: new T.Box3(at.clone().sub(V(w / 2, 0, d / 2)), at.clone().add(V(w / 2, h, d / 2))) };
});

// Preserve winding. The inside of a single-sided wall is different from a second sheet of paper.
function paint(meshes) {
  const trees = [];
  for (const double of [true, false]) {
    const pos = [], ix = [];
    for (const m of meshes) {
      if (!!m.double !== double) continue;
      const base = pos.length / 3;
      for (const i of m.index) ix.push(base + i);
      for (const v of m.pos) pos.push(v);
    }
    if (!ix.length) continue;
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setIndex(ix);
    trees.push({ tree: new MeshBVH(g), double });
  }
  return trees;
}

async function survey({ id, at, open, box }) {
  const it = makeShape(id, flags);
  let step = await it.next();
  while (!step.done) step = await it.next();
  const shape = step.value;
  if (shape.broken || shape.bare || !shape.solid) throw Error(id + ' ' + (shape.broken ?? 'missing solids'));
  const chunk = makeChunk(solidGeometry(shape.solid)), solids = new Solids();
  solids.addChunk(chunk);
  solids.panes.push(...hull(atlas, atlas.rooms.get(id), atlas.doorways(id)));
  for (const { min, max, ...z } of shape.zones) solids.zones.push({ ...z, box: new T.Box3(V(...min), V(...max)) });
  const own = p => p.clone().sub(at).toArray().map(v => +v.toFixed(2));
  const doors = Object.values(atlas.doorways(id)).map(d => ({ ...d, p: V(...d.at).add(at) }));
  function doorway(p) {
    return doors.some(({ p: q, face, wide, high }) => {
      const { x, y, z } = p.clone().sub(q);
      if (face === 'up' || face === 'down') return Math.abs(y) < 1 && Math.abs(x) < wide / 2 && Math.abs(z) < high / 2;
      const ns = face === 'n' || face === 's';
      return Math.abs(ns ? z : x) < 1 && Math.abs(ns ? x : z) < wide / 2 && y >= -0.15 && y <= high;
    });
  }

  // Flood feet, not a top-down height map. A beam can have a gallery and a floor under it.
  const nav = new Nav(solids, box, chunk, true, CELL), { nodes, columns, nx } = nav;
  const points = nodes.map(n => V(n.x, n.y, n.z));
  const okay = i => {
    const n = nodes[i];
    return n.ok ??= n.head >= STAND && !n.hurts && n.depth < 0.55 && solids.fits(higher(points[i], 0.02), R, STAND);
  };
  const parts = [];
  for (const [i, n] of nodes.entries()) {
    if (n.part || !okay(i)) continue;
    const queue = [i], samples = new Map(), edges = new Map();
    const part = n.part = {};
    for (const j of queue) {
      const a = nodes[j], p = points[j];
      let edge = false;
      for (const offset of [1, -1, nx, -nx]) {
        const k = columns[a.column + offset]?.find(k => Math.abs(nodes[k].y - a.y) <= STEP + 0.001 && Math.abs(nodes[k].x - a.x) < 0.41 && okay(k));
        if (k === undefined) { edge = true; continue; }
        if (!nodes[k].part) {
          nodes[k].part = part;
          queue.push(k);
        }
      }
      const cell = scale => [Math.floor(p.x / scale), Math.floor(p.y / 2), Math.floor(p.z / scale)].join();
      samples.set(cell(3), p);
      if (edge) edges.set(cell(1.6), p);
    }
    part.walk = [...samples.values()];
    part.rim = [...edges.values()];
    parts.push(part);
  }

  const queue = [];
  function reached(part, p, via) {
    part.index = queue.length;
    part.p = p;
    part.via = via;
    part.depth = via ? via.parent.depth + 1 : 0;
    queue.push(part);
  }
  function seed(p, fall = 4) {
    const floor = solids.ray(higher(p, 0.65), down, fall + 0.65);
    if (!floor) return;
    const i = nav.nearest(floor.point, undefined, 1.2);
    const part = nodes[i]?.part;
    if (part && !part.p) reached(part, points[i]);
  }
  for (const d of doors) {
    if (d.face === 'down') seed(d.p.clone().add(V(d.wide / 2 + 0.65)));
    else if (d.face === 'up') seed(higher(d.p, -1), box.max.y - box.min.y);
    else for (const back of [1, 2]) seed(d.p.clone().addScaledVector(faces[d.face], -back));
  }
  for (const [name, marks] of Object.entries(shape.marks)) {
    if (/^(spawn|bed|item)\b/.test(name)) for (const m of marks) seed(V(...m.at).add(at));
  }
  if (!queue.length) seed(at, 10);
  // A flooded doorway need not have a floor. In that case start on dry lips
  // within a pull-up of the water, assuming one can swim over to them.
  if (!queue.length) for (const pool of solids.zones.filter(z => z.kind === 'water')) {
    for (const part of parts) {
      if (part.p) continue;
      const p = part.rim.find(v => Math.abs(v.y - pool.box.max.y) < REACH && pool.box.distanceToPoint(v) < REACH);
      if (p) reached(part, p);
    }
  }
  const starts = queue.length;
  const seeds = queue.map(part => own(part.p));

  // Shoot from standing height. pins.ts compensates drop over the aimed distance, then integrates
  // the tip at each step. Check the *first* surface, the remaining pin, and sight to its head.
  function shoot(p, target) {
    const chest = higher(p, 0.95), aim = target.clone().sub(chest), far = aim.length();
    if (far > line.range + pin.out || far < 1.6 || aim.y / far > Math.sin(1.05)) return;
    if (solids.ray(chest, aim.clone().normalize(), far - 0.05)) return;
    const v = aim.multiplyScalar(pin.speed / far), dt = 1 / 60, a = chest.clone();
    v.y += pin.drop * far / pin.speed / 2;
    let hit;
    for (let t = 0; t <= far / pin.speed; t += dt) {
      v.y -= pin.drop * dt;
      hit = solids.ray(a, v.clone().normalize(), v.length() * dt + 0.05);
      if (hit) break;
      a.addScaledVector(v, dt);
    }
    if (!hit || hit.point.distanceTo(target) > 0.24 || !SURFACES[hit.surface].soft || Math.abs(hit.normal.y) >= 0.6) return;
    const out = hit.normal.clone().setY(0).normalize().multiplyScalar(2.6).sub(v.normalize()).normalize();
    out.setY(T.MathUtils.clamp(out.y, 0, 0.1)).normalize();
    const free = solids.ray(hit.point.clone().addScaledVector(hit.normal, 0.03), out, pin.out + 0.05);
    const len = free ? free.distance - 0.05 : pin.out;
    if (len < 0.45) return;
    const head = hit.point.clone().addScaledVector(out, len), dir = head.clone().sub(chest), d = dir.length();
    if (d > line.range || d < 1.6 || solids.ray(chest, dir.divideScalar(d), d - 0.4)) return;
    // Can aim directly at the bead, or within eyes.ts's vertical tolerance for overhead targets.
    const elevation = Math.asin(dir.y);
    const pitch = T.MathUtils.clamp(elevation, -1.3, 1.05);
    if ((elevation - pitch) * 0.5 > 0.42 || Math.cos(elevation - pitch) < -0.35) return;
    const hang = higher(head, -REACH - 0.13);
    if (!solids.fits(hang, R, STAND)) return;
    const goal = higher(head, -STAND * 0.85);
    const delta = goal.clone().sub(p), body = p.clone();
    solids.move(body, delta.multiplyScalar(1 - 1.02 / delta.length()), R, STAND, { step: STEP });
    if (body.distanceTo(goal) > 1.35) return;
    return { p, head, at: hit.point, surface: hit.surface, range: +d.toFixed(2) };
  }

  // Work in reverse from the lip: the pin has to be high enough to jump onto the ledge
  // out of a hang. Probe the four faces to find the actual edge, including a thin board.
  const buckets = new Map();
  function index(target) {
    const { x, z } = target.at;
    const cell = Math.floor(x / 10) + ',' + Math.floor(z / 10);
    if (!buckets.has(cell)) buckets.set(cell, []);
    buckets.get(cell).push(target);
  }
  const lip = part => {
    for (const p of part.rim) for (const out of [faces.e, faces.w, faces.s, faces.n]) {
      const eye = higher(p, -0.14).addScaledVector(out, 0.9);
      const hit = solids.ray(eye, out.clone().negate(), 0.91);
      if (!hit || !SURFACES[hit.surface].soft || Math.abs(hit.normal.y) >= 0.6) continue;
      const edge = hit.point.clone().addScaledVector(out, -0.27).setY(p.y);
      if (!solids.fits(higher(edge, 0.03), R, STAND)) continue;
      index({ part, at: hit.point, land: p, out });
    }
  };
  for (const part of parts) if (!part.p) lip(part);

  // A blank wooden wall can carry a second throw. Sample pin-only footholds up it too.
  const walls = new Set();
  for (const [axis, across] of [['x', 'z'], ['z', 'x']]) for (const sign of [-1, 1]) {
    const dir = V(); dir[axis] = sign;
    for (let y = box.min.y + 6; y < box.max.y - 1; y += 6) {
      for (let x = box.min[across] + 2; x < box.max[across]; x += 5) {
        const p = V(0, y); p[across] = x;
        p[axis] = (sign > 0 ? box.max : box.min)[axis] - sign * Math.min(8, (box.max[axis] - box.min[axis]) / 2);
        const h = solids.ray(p, dir, 8);
        if (!h || !SURFACES[h.surface].soft || h.normal.dot(dir) > -0.85) continue;
        const key = h.point.toArray().map(v => Math.round(v / 3)).join();
        if (walls.has(key)) continue;
        walls.add(key);
        index({ part: { temporary: true }, at: h.point, out: h.normal });
      }
    }
  }

  // BFS in throws. Once on a beam, the other end is a possible launch site at the same cost.
  for (const parent of queue) {
    for (const p of parent.walk) {
      const x = Math.floor(p.x / 10), z = Math.floor(p.z / 10);
      for (let i = x - 2; i <= x + 2; i++) for (let j = z - 2; j <= z + 2; j++) {
        for (const t of buckets.get(i + ',' + j) ?? []) {
          const { part, land } = t;
          if (part.p || t.at.y < p.y + (part.temporary ? 3 : 0.9) || p.distanceToSquared(t.at) > (line.range + pin.out + 0.95) ** 2) continue;
          const from = p.clone().sub(t.at);
          if (from.dot(t.out) < 1.6 || from.normalize().dot(t.out) < 0.28) continue;
          const shot = shoot(p, t.at);
          if (!shot) continue;
          // moves.findLip checks the hand above the climber, not a full capsule. A row
          // of bars may stop a jump and still let the hands find the roof through it.
          const stand = higher(shot.head, -0.085);
          const reach = higher(shot.head, -REACH - 0.13 + STAND * 0.7);
          if (solids.ray(reach, up, (land ?? stand).y + 0.1 - reach.y)) continue;
          if (part.temporary) {
            if (!solids.fits(stand, R, STAND + 0.55)) continue;
            part.walk = part.rim = [stand];
          } else {
            // Path of the pull-up: rise clear of the lip before pushing forward.
            const top = higher(shot.head, land.y - shot.head.y + 0.16);
            if (!solids.fits(top, R, STAND)) continue;
            const end = top.clone();
            solids.move(end, higher(land, 0.16).sub(top), R, STAND);
            if (end.distanceTo(land) > 0.27) continue;
          }
          reached(part, land ?? stand, { parent, ...shot });
        }
      }
    }
  }

  const drawn = paint(shape.meshes);
  const bounds = box.clone().expandByScalar(0.01);
  const neighbours = rooms.filter(r => r.id !== id && bounds.clone().expandByScalar(9).intersectsBox(r.box));
  const ray = new T.Ray();
  // As in camera.ts, sweep from the chest before extending the boom. Nudging the
  // destination alone can put the camera on the wrong side of thin glazing.
  function shoulders(p) {
    const mid = higher(p, STAND - 0.28);
    solids.nudge(mid, 0.21);
    mid.y += solids.sweep(mid, up, Math.max(0, p.y + camera.up * SIZE - mid.y), 0.18);
    return directions.map((_, i) => {
      const right = directions[(i + 12) % 16];
      const pivot = mid.clone().addScaledVector(right, solids.sweep(mid, right, camera.side * SIZE, 0.18));
      solids.nudge(pivot, 0.21);
      return pivot;
    });
  }
  function view(p, pivot, i, angle) {
    const dir = directions[i].clone().multiplyScalar(Math.cos(angle)).setY(Math.sin(angle));
    ray.set(pivot, dir);
    const edge = ray.intersectBox(bounds, V());
    if (!edge || doorway(edge)) return;
    const distance = edge.distanceTo(ray.origin);
    let kind = '';
    for (const { tree, double } of drawn) {
      const hit = tree.raycastFirst(ray, T.DoubleSide, 0.02, distance + 2);
      if (!hit) continue;
      if (double || hit.face.normal.dot(dir) < 0) return;
      if (tree.raycastFirst(ray, T.FrontSide, hit.distance + 0.001, distance + 2)) return;
      kind = 'back';
    }
    // The same line, extended back to the stopped camera. Most directions hit the room
    // in front of the pivot, so only the surviving rays need a camera sweep.
    const back = solids.sweep(pivot, dir.clone().negate(), camera.back * SIZE, 0.2);
    ray.origin.addScaledVector(dir, -back);
    for (const { tree, double } of drawn) {
      if (tree.raycastFirst(ray, double ? T.DoubleSide : T.FrontSide, 0.02, back)) return;
    }
    if (!kind) kind = angle > 0.32 ? 'sky' : shape.far ? 'far' : 'void';
    return { kind, bearing: compass[Math.round(i / 2) % 8], yaw: i * 22.5, elevation: Math.round(angle * 180 / Math.PI), from: own(p), through: own(edge) };
  }

  // Jump clear of the plan boundary. The opening must pass a whole body, not just a ray.
  // stream.cross gives a landing in another room 40 m, an ordinary fall 8 m.
  // A closed neighbour cannot be entered through its roof or on its upper 2.5 m.
  function escape(p, dir, world = solids) {
    const edge = new T.Ray(p, dir).intersectBox(bounds, V());
    if (!edge || p.distanceTo(edge) > 5.5) return;
    if (!open && p.y + 2.6 < box.max.y && !doors.some(d => d.p.distanceTo(edge) < Math.max(d.wide, d.high) + 2)) return;
    const body = p.clone(), dt = 1 / 30;
    let v = jump.speed, top = p.y, exit, crossed, inside, lid;
    for (let n = 0; n < 100; n++) {
      const before = body.clone();
      const delta = dir.clone().multiplyScalar(move.sprint * dt).setY(v * dt);
      const m = world.move(body, delta, R, STAND);
      if (m.ceiling) v = Math.min(v, 0);
      v -= (v > 0 ? jump.rise : jump.fall) * dt;
      top = Math.max(top, body.y);
      if (!exit) {
        if (body.y < box.min.y) return; // floor holes belong to the walking survey
        if (bounds.distanceToPoint(body) > R) {
          if (doorway(body)) return;
          exit = body.clone();
        } else if (m.grounded || before.distanceToSquared(body) < 0.0001) return;
      }
      if (!exit) continue;
      const next = neighbours.find(r => r.box.containsPoint(body));
      let end;
      if (next && !crossed) crossed = next.id;
      if (inside !== next) {
        inside = next;
        lid = next && !next.open && before.y >= next.box.max.y;
      }
      const roof = next && !next.open && body.y > next.box.max.y - 2.5;
      const drop = top - body.y;
      if (m.grounded) {
        if (bounds.containsPoint(body)) end = 'returns';
        else if (next && !roof && !lid && drop < 40) end = 'lands in ' + next.id;
        else end = next && drop > 1 ? 'rescue' : 'outside ledge';
      } else if (drop > (next && !lid ? 40 : 8)) end = 'rescue';
      if (end === 'returns') return;
      if (end) return { from: own(p), through: own(exit), crossed, end, at: own(body) };
    }
  }

  // Test the same exit with adjacent rooms present. Only load one when a jump can
  // actually reach it. The first pass remains useful if its neighbour is asleep.
  const world = new Solids();
  world.addChunk(chunk);
  world.panes.push(...solids.panes);
  const loaded = new Set();
  async function inspect(part) {
    const { p, via, index, depth, temporary } = part;
    const item = { index, depth, type: temporary ? 'pin' : 'ledge', at: own(p),
      parent: via.parent.index, from: own(via.p), hit: own(via.at), bead: own(via.head), surface: via.surface, range: via.range,
      gaps: [], views: [] };
    const seen = new Set(), eyes = new Set();
    for (const point of new Set([p, ...part.rim, ...part.walk])) {
      const { x, y, z } = point;
      const near = Math.min(x - box.min.x, box.max.x - x, z - box.min.z, box.max.z - z);
      if (near < 5.6 || box.max.y - y < 1.8) {
        for (let i = 0; i < 16; i += 2) {
          const gap = escape(point, directions[i]);
          if (!gap) continue;
          const key = [gap.end, gap.crossed, ...gap.through.map(v => Math.floor(v / 3))].join();
          if (seen.has(key)) continue;
          seen.add(key);
          if (gap.crossed) {
            if (!loaded.has(gap.crossed)) {
              loaded.add(gap.crossed);
              const other = await adjacent(gap.crossed);
              if (other) world.addChunk(other);
            }
            const awake = escape(point, directions[i], world);
            gap.awake = awake ? { end: awake.end, at: awake.at } : { end: 'blocked or back inside' };
          }
          item.gaps.push(gap);
        }
      }
      const cell = point.toArray().map(v => Math.round(v / 3)).join();
      if (eyes.has(cell)) continue;
      eyes.add(cell);
      for (const [i, pivot] of shoulders(point).entries()) for (const angle of [-0.72, -0.34, -0.08, 0.15, 0.47, 0.88]) {
        const sight = view(point, pivot, i, angle);
        if (!sight) continue;
        const key = [sight.kind, sight.bearing, Math.sign(angle)].join();
        if (seen.has(key)) continue;
        seen.add(key);
        item.views.push(sight);
      }
    }
    return item;
  }
  const perches = [];
  for (const part of queue.slice(starts)) perches.push(await inspect(part));
  return { id, open, far: shape.far, flags, starts, seeds, perches };
}

// As in pink.mjs, look past this room's own stand-in. A neighbouring facade at arm's
// length is worth seeing in game. Streaming and mist can still hide that facade.
async function outlook() {
  const { sketch } = await load('world/vistas/sketch');
  const it = sketch(atlas);
  let s = it.next();
  while (!s.done) s = it.next();
  const { brush, ids } = s.value;
  const misc = brush.misc.done(), names = new Map([...ids].map(([id, n]) => [n, id]));
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(brush.pos.done(), 3));
  g.setIndex(new T.BufferAttribute(brush.index.done(), 1));
  const tree = new MeshBVH(g);
  const owner = h => names.get(misc[h.face.a * 4]);
  return ({ id, at }, report) => {
    const omit = new Set([id, id + '+', id + '!', id + '?!', id.split('.')[0] + '!']);
    for (const p of report.perches) for (const v of p.views) {
      if (v.kind !== 'far') continue;
      const origin = V(...v.through).add(at);
      const dir = directions[v.yaw / 22.5].clone().setY(Math.tan(v.elevation * Math.PI / 180)).normalize();
      const ray = new T.Ray(origin, dir);
      let h = tree.raycastFirst(ray, T.FrontSide, 0.01, 6000);
      if (h && omit.has(owner(h))) {
        h = tree.raycast(ray, T.FrontSide, 0.01, 6000).filter(i => !omit.has(owner(i))).sort((a, b) => a.distance - b.distance)[0];
      }
      const water = (-137 - origin.y) / dir.y, f = ray.at(water, V());
      if (water > 0 && water < (h?.distance ?? 6000) &&
        ((f.z >= -226 && f.z <= 420 && Math.abs(f.x) <= 190) || (f.z >= 420 && f.z <= 2400 && Math.abs(f.x) <= 420))) {
        v.beyond = 'lake';
      } else if (!h) {
        v.kind = v.elevation < 0 ? 'void' : 'sky';
      } else {
        v.beyond = owner(h) ?? 'land';
        v.distance = +h.distance.toFixed(1);
        if (owner(h) && h.distance < line.range) v.kind = 'close';
      }
    }
  };
}

try {
  let beyond;
  const selected = rooms.filter(r => !args.length || args.some(a => a === '--all' || a === r.id || r.id.endsWith('.' + a) || r.id.startsWith(a + '.')));
  if (!selected.length) throw Error('Name a region or region.room, or --all');
  const results = [];
  for (const room of selected) {
    const report = await survey(room);
    if (report.far) (beyond ??= await outlook())(room, report);
    results.push(report);
    const ledges = report.perches.filter(p => p.type === 'ledge');
    const gaps = report.perches.filter(p => p.gaps.length);
    console.log(room.id, report.starts + ' starts,', ledges.length + ' ledges,', report.perches.length - ledges.length + ' pins,', gaps.length + ' perches with exits' + (report.starts ? '' : ' (no dry start found)'));
    const shown = new Set();
    for (const p of report.perches) {
      if (selected.length > 1) {
        const keys = [...p.gaps.map(g => g.awake?.end ?? g.end), ...p.views.map(v => v.kind).filter(k => k !== 'far' && k !== 'sky')];
        if (keys.every(k => shown.has(k))) continue;
        keys.forEach(k => shown.add(k));
      }
      const views = ['void', 'back', 'close', 'far', 'sky'].map(k => {
        const ways = [...new Set(p.views.filter(v => v.kind === k).map(v => v.bearing))];
        return ways.length ? k + ' ' + ways.join('/') : '';
      }).filter(Boolean);
      console.log(' ', p.index, p.type, p.at.join(), 'in', p.depth, 'from', p.from.join(), 'via', p.hit.join(), ...views,
        ...new Set(p.gaps.map(g => 'OUT ' + (g.awake?.end ?? g.end))));
    }
  }
  if (json) writeFileSync(into(json), JSON.stringify(results));
  console.log(results.length, 'rooms surveyed');
} finally {
  await vite.close();
}
