/**
 * The way through one room, for the Thread of Fate: along what the real hero has walked there (walked/<region>.json, made by
 * tools/underloom/fate-ways.mjs), joined to wherever the player stands. The joining is walked straight if that is plain floor, else looked for
 * with the animals' map and a body like the hero's. Where neither knows a way it says so, and the thread only leans.
 *
 * Everything here is a generator: it stops every few rays, and whoever runs it decides how long a frame may take.
 */
import * as T from 'three';
import { Nav, type Body } from '../fauna/nav';
import { societyOf } from '../fauna/society';
import type { Chunk, Solids } from '../game/solids';
import type { Loom } from '../game/game';
import type { Entity, V3 } from '../game/types';
import type { Site } from '../world/room';
import { met } from '../world/need';

export interface Walked {
  /** Stitches it was walked with, and can't be walked without. */
  has: string;
  /** x, y, z in decimetres of the room, one after another. */
  pts: number[];
  /** A letter a point: g with a foot on the ground, r on something that moves, a in the air. */
  foot: string;
  knots?: number[];
}
type Region = Record<string, Record<string, Walked>>;
export type Work<R> = Generator<void, R>;
/** What it ends at. `door`: goes on through it, and on to `then` if the next room is there; `stop`: no further than the threshold. `id`: what a way to it is called. */
export type End = { door: string; then?: { door: string } | { thing: Body3; id: string }; stop?: boolean } | { thing: Body3; id: string };
/** What it goes round when it is there: somebody, something, or only a place where one does something. */
export type Body3 = Pick<Entity, 'pos' | 'radius' | 'height'> & { kind?: string; gone?: boolean };
export interface Laid {
  /** Where feet would go, in the world. */
  feet: V3[];
  /** 'walked' all the way, 'found' by the map, or only 'leans'. */
  how: 'walked' | 'found' | 'leans';
  end: End;
  /** Which of `feet` stands on the sill of the door it ends at. */
  sill?: number;
}

const files = import.meta.glob<{ default: Region }>('./walked/*.json');
/** Null: on its way. */
const regions = new Map<string, Region | null>();
/** The ways of a region, if they have come; asks for them if not. */
export function regionOf(room: string): Region | null {
  const id = room.split('.')[0],
    known = regions.get(id),
    file = files[`./walked/${id}.json`];
  if (known !== undefined) return known;
  if (!(`./walked/${id}.json` in files)) return regions.set(id, {}), {};
  regions.set(id, null);
  void file().then(
    (m) => regions.set(id, m.default),
    () => regions.set(id, {}),
  );
  return null;
}
/** Safe for anybody: less than the hero can do. */
const body: Body = { radius: 0.34, height: 1.1, step: 0.45, up: 1.7, across: 3.2, drop: 5, climb: false, wade: 1.1 };
const DOWN = new T.Vector3(0, -1, 0);
const at = new T.Vector3(),
  side = new T.Vector3(),
  dir = new T.Vector3();

/** Ways that were tried against the room as it stands, and don't fit it. Forgotten with the room. */
const stale = new WeakMap<Site, Set<string>>();
const navs = new WeakMap<Site, Nav>();

/** The floor from a to b, if there is some all the way, with no step too high and nothing to walk into. */
function* plain(g: Loom, a: V3, b: V3): Work<V3[] | null> {
  const out: V3[] = [a.clone()];
  const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.3));
  let y = a.y;
  for (let k = 1; k <= n; k++) {
    if (k % 3 === 0) yield;
    dir.set(b.x - a.x, 0, b.z - a.z).normalize();
    side.set(dir.z, 0, -dir.x).multiplyScalar(0.28);
    let floor = y;
    for (const s of [-1, 1]) {
      at.lerpVectors(a, b, k / n).addScaledVector(side, s).setY(y + 0.7);
      const hit = g.solids.ray(at, DOWN, 1.2);
      if (!hit || hit.normal.y < 0.65) return null;
      floor = hit.point.y;
      for (const h of [0.5, 0.95]) if (g.solids.ray(at.setY(floor + h).addScaledVector(dir, -0.3), dir, 0.35)) return null;
    }
    // A post that goes between the shoulders.
    if (g.solids.ray(at.lerpVectors(a, b, k / n).setY(floor + 0.95).addScaledVector(dir, -0.3), dir, 0.35)) return null;
    y = floor;
    if (k < n) out.push(a.clone().lerp(b, k / n).setY(y));
  }
  return Math.abs(y - b.y) < 0.6 ? out : null;
}
/** Through the water from a to b, with the room a swimmer needs. */
function afloat(g: Loom, a: V3, b: V3) {
  if (!g.solids.zone('water', at.copy(b).setY(b.y + 0.55))) return null;
  const far = dir.subVectors(b, a).length();
  if (far < 0.1) return [a.clone()];
  dir.divideScalar(far);
  side.set(dir.z, 0, -dir.x).normalize().multiplyScalar(0.3);
  if (!side.lengthSq()) side.set(0.3, 0, 0);
  // A clear shaft between two pools isn't water. The lead only helps where one can sink.
  for (let k = 1; k < far; k++) {
    at.copy(a).addScaledVector(dir, k);
    at.y += 0.55;
    if (!g.solids.zone('water', at)) return null;
  }
  for (const s of [-1, 1]) for (const h of [0.35, 1]) if (g.solids.ray(at.copy(a).addScaledVector(side, s).setY(a.y + h + side.y * s), dir, far)) return null;
  return [a.clone()];
}
/** Under the middle of the foot, and round it: one can stand on an edge. */
const ROUND = [[0, 0], [0.26, 0], [-0.26, 0], [0, 0.26], [0, -0.26]];
/** The first point where there is no ground any more though the hero had some, or something across the way after it; -1 if it all fits still. */
export function* misfit(g: Loom, pts: V3[], foot: string, from = 0): Work<number> {
  let gone = 0;
  for (let k = from; k < pts.length; k++) {
    if (k % 6 === 0) yield;
    if (foot[k] !== 'g') continue;
    // A taut line is ground as well, for as long as it hangs there.
    const under = ROUND.some(([x, z]) => g.solids.ray(at.set(pts[k].x + x, pts[k].y + 0.6, pts[k].z + z), DOWN, 1.3)) || g.solids.nearBar(pts[k], 0.35);
    gone = under ? 0 : gone + 1;
    if (gone > 1) return k;
    if (foot[k + 1] !== 'g') continue;
    dir.subVectors(pts[k + 1], pts[k]);
    const far = dir.length();
    const hit = far > 0.6 ? g.solids.ray(at.copy(pts[k]).setY(pts[k].y + 1), dir.divideScalar(far), far) : null;
    if (hit && !hit.mover && Math.abs(hit.normal.y) < 0.5) return k;
  }
  return -1;
}
/** The room's own map, for a body like the hero's. Drawn once, a little at a time. */
export function* chart(g: Loom, site: Site): Work<Nav | null> {
  const known = navs.get(site);
  if (known) return known;
  const ground = societyOf(g).grounds.get(site.box);
  if (!ground) return null;
  let work = drawing.get(site);
  if (!work) drawing.set(site, (work = draw(site, ground)));
  // Two may want it at once: whoever asks draws on where the other stopped.
  while (!work.next().done) yield;
  return navs.get(site) ?? null;
}
const drawing = new WeakMap<Site, Work<void>>();
function* draw(site: Site, ground: { chunk: Chunk; solids: Solids }): Work<void> {
  const nav = new Nav(ground.solids, site.box.clone().expandByScalar(1), ground.chunk, false, 0.75);
  yield* nav.build();
  nav.most = 6000;
  navs.set(site, nav);
}
function* find(g: Loom, site: Site, from: V3, to: V3): Work<V3[] | null> {
  const nav = yield* chart(g, site);
  if (!nav) return null;
  yield;
  // The map is of the bed, not the surface. From a side door sink first, if there is room all the way down.
  const below = g.player.has('plumb') && g.solids.zone('water', at.copy(from).setY(from.y + 0.55))
    ? g.solids.ray(from, DOWN, 40)?.point.clone() : null,
    start = below && from.y - below.y > 2 && afloat(g, from, below) ? below : from,
    path = nav.find(start, to, body);
  while (path.state === 'waiting') {
    // One place at a time: looking round from one can take milliseconds in a big room.
    nav.tick(0, 1);
    yield;
  }
  if (path.state !== 'ready' || !path.whole) return null;
  const out = [from.clone()];
  if (start !== from) out.push(start);
  for (const w of path.points) {
    const was = out[out.length - 1];
    // Over the ground as it is, not as the crow flies.
    if (w.kind === 'walk') {
      const n = Math.floor(was.distanceTo(w.at) / 0.8);
      for (let k = 1; k < n; k++) {
        const p = was.clone().lerp(w.at, k / n),
          hit = g.solids.ray(at.copy(p).setY(p.y + 1), DOWN, 2.5);
        out.push(hit ? p.setY(hit.point.y) : p);
      }
      yield;
    }
    // A hop goes up before it goes along.
    if (w.kind === 'hop') {
      out.push(was.clone().lerp(w.at, 0.5).setY(Math.max(was.y, w.at.y) + 0.8));
    }
    out.push(w.at.clone());
  }
  return out;
}
/** A stored way in the world, with a point at least every metre: only its corners are written down, and one can join it anywhere. */
export function spread(w: Walked, site: Site) {
  const pts: V3[] = [];
  let foot = '';
  for (let i = 0; i < w.foot.length; i++) {
    const p = site.p(w.pts[i * 3] / 10, w.pts[i * 3 + 1] / 10, w.pts[i * 3 + 2] / 10),
      was = pts[pts.length - 1],
      n = was ? Math.ceil(was.distanceTo(p)) : 1;
    for (let k = 1; k <= n; k++) {
      pts.push(k < n ? was.clone().lerp(p, k / n) : p);
      foot += k < n && (w.foot[i - 1] !== 'g' || w.foot[i] !== 'g') ? 'a' : w.foot[i];
    }
  }
  return { pts, foot };
}
const away = (a: V3, b: V3) => Math.hypot(a.x - b.x, a.z - b.z) + Math.abs(a.y - b.y) * 2;

/** What a way to this end is called in walked/. */
const named = (end: End) => ('door' in end ? end.door : end.id);
/** Where it ends: the sill, or at arm's length of the thing. */
function goal(site: Site, end: End) {
  if ('thing' in end) return end.thing.pos.clone();
  const q = site.doors[end.door];
  return q ? site.p(q.at[0] + Math.sin(q.yaw) * 0.5, q.at[1], q.at[2] + Math.cos(q.yaw) * 0.5) : null;
}

/** From `from` to the end. Null only if there is no such door or thing. */
export function* lay(g: Loom, site: Site, from: V3, end: End): Work<Laid | null> {
  const last = goal(site, end);
  if (!last) return null;
  const done = function* (feet: V3[], how: Laid['how']): Work<Laid> {
    if (how === 'leans' || !('door' in end)) return { feet, how, end };
    const sill = feet.length;
    if (end.stop) feet.push(site.p(...site.doors[end.door].at));
    else yield* beyond(g, site, end, feet);
    return { feet, how, end, sill };
  };
  while (!regionOf(site.id)) yield;
  const mine = regionOf(site.id)![site.id] ?? {},
    bad = stale.get(site) ?? new Set<string>(),
    // The ways that end there, whichever door they come from, by the points one could join them at.
    joints: { pts: V3[]; foot: string; key: string; k: number; cost: number }[] = [];
  stale.set(site, bad);
  for (const [key, w] of Object.entries(mine)) {
    if (!key.endsWith('>' + named(end)) || bad.has(key) || !met(w.has, (t) => g.player.has(t))) continue;
    const { pts, foot } = spread(w, site);
    let rest = 0;
    for (let k = pts.length - 1; k >= 0; k--) {
      if (k < pts.length - 1) rest += pts[k].distanceTo(pts[k + 1]);
      joints.push({ pts, foot, key, k, cost: away(from, pts[k]) * 4 + rest * 0.25 });
    }
  }
  joints.sort((a, b) => a.cost - b.cost);
  yield;
  /** Along the way from there, cutting off what one can plainly walk past. */
  const join = function* (j: (typeof joints)[number], lead: V3[], short = false): Work<Laid | null> {
    if ((yield* misfit(g, j.pts, j.foot, j.k)) >= 0) return bad.add(j.key), null;
    let k = j.k;
    if (short)
      for (let n = Math.min(j.pts.length - 1, j.k + 9); n > j.k; n -= 2)
        if (j.foot[n] === 'g' && /^g+$/.test(j.foot.slice(j.k, n + 1)) && away(from, j.pts[n]) < 14) {
          const straight = yield* plain(g, from, j.pts[n]);
          if (!straight) continue;
          lead = straight;
          k = n;
          break;
        }
    return yield* done([...lead, ...j.pts.slice(k)], 'walked');
  };
  const tried = new Set<string>(),
    wet = !!g.solids.zone('water', at.copy(from).setY(from.y + 0.55));
  for (const j of joints.slice(0, 40)) {
    if (bad.has(j.key) || tried.size > 7 || tried.has(j.key + (j.k >> 1))) continue;
    const near = away(from, j.pts[j.k]);
    let lead: V3[] | null = [from.clone()];
    // On it already, in the air or not.
    if (near > 1.1) {
      const point = j.pts[j.k],
        // In Crank Hall the same door is reached with or without lead. The walked line may be thirty metres straight below.
        swim = wet && (near <= 12 || (g.player.has('plumb') && Math.hypot(from.x - point.x, from.z - point.z) < 10));
      if (!swim && (near > 12 || j.foot[j.k] !== 'g')) continue;
      tried.add(j.key + (j.k >> 1));
      lead = swim ? afloat(g, from, point) : null;
      if (!lead && j.foot[j.k] === 'g' && near <= 12) lead = yield* plain(g, from, point);
      if (!lead) continue;
    }
    const laid = yield* join(j, lead, true);
    if (laid) return laid;
  }
  let asked = 0;
  const spots: V3[] = [];
  for (const j of joints) {
    if (asked >= 3) break;
    if (bad.has(j.key) || j.foot[j.k] !== 'g' || spots.some((s) => s.distanceTo(j.pts[j.k]) < 7)) continue;
    spots.push(j.pts[j.k]);
    asked++;
    const lead = yield* find(g, site, from, j.pts[j.k]);
    const laid = lead && (yield* join(j, lead));
    if (laid) return laid;
  }
  let own = yield* find(g, site, from, last);
  // Nobody can stand where a crate stands: beside it, on this side first.
  if (!own && 'thing' in end) {
    const to = Math.atan2(from.x - last.x, from.z - last.z),
      r = end.thing.radius + 0.6;
    for (const a of [0, 1.2, -1.2, 2.2, -2.2, Math.PI]) {
      const beside = last.clone().add(at.set(Math.sin(to + a) * r, 0, Math.cos(to + a) * r));
      if ((own = yield* find(g, site, from, beside))) break;
    }
  }
  if (own) return yield* done(own, 'found');
  // Honest: that way, and no more than that.
  return lean(g, site, from, end);
}
/** What can be said at once: that way, as far as one sees, and four metres at the most. */
export function lean(g: Loom, site: Site, from: V3, end: End): Laid | null {
  const last = goal(site, end);
  if (!last) return null;
  dir.subVectors(last, from);
  const flat = Math.hypot(dir.x, dir.z),
    steep = Math.max(-0.35, Math.min(0.6, dir.y / Math.max(flat, 0.01)));
  // Right over or under it: up or down is all there is to say.
  if (flat < 1.2) return { feet: [from.clone(), from.clone().setY(from.y + Math.max(-1, Math.min(2.2, dir.y)))], how: 'leans', end };
  dir.setY(0).normalize();
  const wall = g.solids.ray(at.copy(from).setY(from.y + 0.7), dir, 4.4)?.distance ?? 4.4,
    far = Math.min(4, flat * 0.8, Math.max(0.9, wall - 0.4)),
    feet = [from.clone()];
  for (let k = 1; k <= 4; k++) {
    const p = from.clone().addScaledVector(dir, (far * k) / 4),
      floor = g.solids.ray(at.copy(p).setY(feet[k - 1].y + 0.9), DOWN, 2.2);
    p.y = Math.max(from.y + steep * ((far * k) / 4), floor ? floor.point.y : feet[k - 1].y);
    feet.push(p);
  }
  return { feet, how: 'leans', end };
}
/** Out over the sill, and a little of what comes after it, if the next room stands. */
function* beyond(g: Loom, site: Site, end: Extract<End, { door: string }>, feet: V3[]): Work<void> {
  const q = site.doors[end.door],
    out = (d: number) => site.p(q.at[0] - Math.sin(q.yaw) * d, q.at[1], q.at[2] - Math.cos(q.yaw) * d);
  if (q.face === 'up' || q.face === 'down') return void feet.push(site.p(q.at[0], q.at[1] + (q.face === 'up' ? 1.5 : -2.5), q.at[2]));
  feet.push(site.p(...q.at), out(1.2));
  const next = g.world!.sites.get(q.to),
    then = end.then;
  yield;
  // For the treadles in particular the next thing is often not a door. Follow the swim to the right rope
  // instead of making the whole of Crank Hall wait for a walking map of the room beyond it.
  if (q.plan.kind !== 'lift' && next?.ready && then) {
    const w = regionOf(q.to)?.[q.to]?.[`${end.door}>${'door' in then ? then.door : then.id}`];
    if (w && met(w.has, (t) => g.player.has(t))) {
      const { pts, foot } = spread(w, next);
      if ((yield* misfit(g, pts, foot)) >= 0) return void feet.push(out(2));
      let far = 0;
      for (const p of pts) {
        const was = feet[feet.length - 1],
          step = was.distanceTo(p);
        if (far + step > 14) return void feet.push(was.clone().lerp(p, (14 - far) / step));
        far += step;
        feet.push(p);
      }
      return;
    }
    if ('thing' in then) {
      const inside = out(1.9);
      feet.push(inside);
      if (inside.distanceTo(then.thing.pos) < 12) {
        const way = yield* plain(g, inside, then.thing.pos);
        if (way) feet.push(...way);
      }
      return;
    }
  }
  feet.push(out(q.plan.kind === 'lift' ? 1.8 : 3));
}
