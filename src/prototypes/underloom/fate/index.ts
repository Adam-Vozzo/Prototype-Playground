/**
 * The Thread of Fate: a notion that lets whoever holds up the Lens see a thread from their hand to what might be done next. goals.ts says what,
 * choose.ts which of them and by which doors, way.ts how one gets through this room, strand.ts what it looks like.
 *
 * Nothing in the game asks for it. Without it on, this does nothing at all.
 */
import * as T from 'three';
import type { Loom } from '../game/game';
import type { Entity, Game, V3 } from '../game/types';
import { root } from '../game/bus';
import type { Site } from '../world/room';
import { now as told } from '../story/now';
import { back, keep, kept } from './back';
import { courses, type Course } from './choose';
import { coil, drape, HIGH } from './drape';
import { goals, type Goal } from './goals';
import { Strand } from './strand';
import type { Place } from '../world/types';
import { chart, lay, lean, regionOf, type Body3, type End, type Laid, type Work } from './way';

export const FATE = 'fate';
/** Milliseconds a step may take for all of it: while somebody waits for it, and while nobody does. */
const SLICE = 2.6,
  IDLE = 1.2;
/** Which goal was set last: its place in the list, from 1. */
const KEPT = 'fate.goal',
  /** And whom it went back for last (back.ts). */
  BACK = 'fate.back';

/** A way, and the line it hangs along. */
type Hung = Laid & { line: V3[] };

/** For the checks: what it is doing. */
export interface Fate {
  course: Course | null;
  laid: Laid | null;
  /** Is any of it to be seen? */
  shown: boolean;
  /** What of it lies nearest the hero, for whatever would lie over it (ui/lens.ts). */
  near(): V3[];
  /** Its way begins where the Lens isn't looking, and it lies round the hero's feet to say so. */
  lost: boolean;
  /** Milliseconds of its longest step. */
  worst: number;
  why: string;
}

export function startFate(game: Game): (dt: number) => void {
  const g = root(game) as Loom,
    p = g.player;
  let strands: Strand[] = [],
    now: Strand | null = null,
    site: Site | null = null,
    course: Course | null = null,
    fresh = false,
    laid: Laid | null = null,
    laying: Work<Hung | null> | null = null,
    charting: Work<unknown> | null = null,
    rest = 0,
    up = false,
    waited = 0,
    begun: V3 = new T.Vector3(),
    /** Laid while nobody was looking. */
    ahead: { laid: Hung; from: V3 } | null = null,
    dirty = '',
    /** Round the feet, when it goes off out of sight. */
    ring: Strand | null = null,
    ringed = { yaw: 0, at: new T.Vector3() },
    lost = false,
    look = 0,
    /** What hangs there is only the direction so far. */
    guess = false,
    /** In the goal's room: which of the places it leads to, of those that are open still. */
    place: Place | null = null,
    /** What was worth a stop, but there is no way to it. */
    passed = new Set<string>(),
    /** There is a fight on: it keeps out of that altogether. */
    quiet = false,
    /** Of several things it could end at, the one it does, and where that was. */
    thing: Entity | null = null,
    thingAt = new T.Vector3(),
    /** Whoever it goes back for, and what is next for each: nobody calls that out. */
    missed = '',
    asked = 0;
  const hand = new T.Vector3(),
    tell: Fate = {
      get course() {
        return course;
      },
      get laid() {
        return laid;
      },
      get shown() {
        return strands.some((s) => s.fade > 0.05);
      },
      near: () => [...(now ? now.near(9) : []), ...(lost && ring ? [...ring.near(9)].map((v) => v.clone().add(p.pos)) : [])],
      get lost() {
        return lost;
      },
      worst: 0,
      why: '',
    };
  g.fate = tell;
  const forget = () => ((fresh = false), (laid = laying = ahead = null));
  g.bus.on('room', forget);
  for (const what of ['flag', 'item', 'notion'] as const) g.bus.on(what, () => (fresh = false));

  function choose() {
    const { atlas } = g.world!,
      f = g.save.flags,
      gone = back(told(g)),
      was = gone ? kept(f[BACK] ?? 0) : goals[(f[KEPT] ?? 0) - 1]?.id;
    course = courses(atlas, { room: site!.id, has: (t) => p.has(t), open: (d) => !!g.save.doors[d] }, was, gone ?? undefined)[0] ?? null;
    if (course && course.goal.id !== was) gone ? (f[BACK] = keep(course.goal.id)) : (f[KEPT] = goals.indexOf(course.goal) + 1);
    missed = names(gone);
    fresh = true;
    asked = 0;
    // Another goal, or the same by another door.
    const key = course ? site!.id + course.goal.id + (course.doors[0] ?? '') : '';
    if (key !== dirty) (dirty = key), (laid = laying = ahead = null);
    if (course) for (const d of course.doors.slice(0, 2)) for (const r of [atlas.doors.get(d)!.a, atlas.doors.get(d)!.b]) regionOf(r);
  }
  const names = (gone: Goal[] | null) => gone?.map((o) => o.id + o.room).join() ?? '';
  /** The place it leads to stays the same until it is done, however near one comes to another on the way; then the nearest. */
  function which(room = site!): Place | null {
    // Once the goal is somewhere else, only what is worth a stop on the way out.
    const aside = room === site && !!course!.doors.length,
      list = room.todos!.flatMap((f) => f() ?? []).filter((o) => !!o.aside === aside && !passed.has(room.id + o.id)),
      far = ({ at }: Place) => Math.hypot(at.x - p.pos.x, at.z - p.pos.z) + Math.abs(at.y - p.pos.y) * 2;
    return list.find((o) => o.id === place?.id) ?? list.sort((a, b) => far(a) - far(b))[0] ?? null;
  }
  /** True if it has to go somewhere else now. */
  function turned() {
    const was = place;
    place = course && site!.todos ? which() : null;
    quiet = !place && (!!site!.todos?.some((f) => !f()) || (site!.held && !!course?.doors.length));
    if (place?.id === was?.id && (!place || place.at.distanceTo(was!.at) < 0.7)) {
      place = was;
      // What lay there is taken, or there is something better in its place now, or it has walked off.
      const old = thing;
      if (place || !course || course.doors.length || !('find' in course.goal.at)) return (thing = null), false;
      thing = thingOf(course.goal);
      if (thing === old && (!thing || thingAt.distanceTo(thing.pos) < 1.5)) return false;
      if (thing) thingAt.copy(thing.pos);
      return !!old;
    }
    if (place) place = { ...place, at: place.at.clone() };
    return true;
  }
  /** What a goal's thread ends at, once one is in its room. */
  function thingOf({ at }: Goal): Entity | null {
    if ('person' in at) return g.things.all.find((e) => e.kind === at.person && e.tags.has('npc') && !e.gone) ?? null;
    if ('item' in at) return g.things.all.find((e) => e.planned === at.item && !e.gone) ?? null;
    if ('find' in at) {
      const there = at.find(g.things.all.filter((e) => !e.gone));
      return there.includes(thing!) ? thing : (there.sort((a, b) => a.pos.distanceToSquared(p.pos) - b.pos.distanceToSquared(p.pos))[0] ?? null);
    }
    if ('thing' in at) {
      const there = g.things.all.filter((e) => !e.gone && (e.name === at.thing || (e.kind === 'prop' && e.scan?.().id === at.thing)));
      return there.sort((a, b) => a.pos.distanceToSquared(p.pos) - b.pos.distanceToSquared(p.pos))[0] ?? null;
    }
    return null;
  }
  const body = ({ id, at, wide = 0, high = 1 }: Place): Body3 => ({ pos: at, radius: wide, height: high, kind: id });
  function end({ doors, goal }: Course): End | null {
    if (quiet) return null;
    if (place) return { thing: body(place), id: place.id };
    if (doors.length) {
      // Not while the room holds its doors: whatever does that is what there is to do.
      if (g.world!.doors.get(doors[0])?.barred(site!.id) === 'held') return null;
      // At the end of the Field stop on the sill. The sleeping Kite fills the middle of the next room.
      if (doors.length === 1 && goal.id === 'kite') return { door: doors[0], stop: true };
      const next = doors.length === 1 && g.world!.sites.get(goal.room),
        there = next && next.ready && next.todos && which(next);
      if (there) return { door: doors[0], then: { thing: body(there), id: there.id } };
      return { door: doors[0], ...(doors[1] ? { then: { door: doors[1] } } : 'spot' in goal.at && goal.at.spot === 'boss' && { stop: true }) };
    }
    const to = thingOf(goal);
    return to && { thing: to, id: 'find' in goal.at ? goal.id : Object.values(goal.at)[0] };
  }
  function* hung(from: V3, to: End): Work<Hung | null> {
    const l = yield* lay(g, site!, from, to);
    return l && { ...l, line: yield* drape(g, site!, l) };
  }
  /** All of it; out of what hangs there already, if that was only the direction. */
  function show(l: Hung) {
    const open = !('thing' in l.end || l.end.stop || (l.end.then && 'thing' in l.end.then));
    if (now && guess) now.hang(l.line, open, hand, true);
    else hang(l.line, open), g.sound.play('fate.catch', null);
    laid = l;
    guess = false;
  }
  /** At once, before anything has been looked for: that way. */
  function point(to: End) {
    const l = lean(g, site!, foot(), to);
    if (!l) return;
    hang(l.feet.map((f, k) => new T.Vector3(f.x, f.y + HIGH + k * 0.12, f.z)), true);
    guess = true;
    g.sound.play('fate.catch', null);
  }
  /** Can one see where it goes, through the Lens as it is held now? */
  function sought() {
    const cam = g.camera,
      { aspect } = cam,
      wide = Math.min(aspect * (aspect > 1 ? 0.36 : 0.47), aspect > 1 ? 0.45 : 0.4) * 2,
      mid = aspect > 1 ? 0 : 0.12,
      v = new T.Vector3(),
      way = new T.Vector3(),
      inside = (q: V3) => {
        v.copy(q).applyMatrix4(cam.matrixWorldInverse);
        const front = v.z < -0.3;
        v.applyMatrix4(cam.projectionMatrix);
        return front && Math.hypot(v.x * aspect, v.y - mid) < wide;
      },
      /** Behind the hero, hat and all, when the camera is close. */
      behind = (q: V3) => {
        way.subVectors(q, cam.position);
        const k = ((p.pos.x - cam.position.x) * way.x + (p.pos.z - cam.position.z) * way.z) / Math.max(1e-6, way.x * way.x + way.z * way.z);
        if (k <= 0 || k >= 1) return false;
        v.copy(cam.position).addScaledVector(way, k);
        return Math.hypot(v.x - p.pos.x, v.z - p.pos.z) < 0.3 && v.y > p.pos.y && v.y < p.pos.y + p.height + 0.1;
      };
    let seen = 0,
      i = 0,
      to: V3 | null = null;
    for (const q of now!.near(5.5)) {
      if (i++ % 4 || i < 8) continue;
      to = q;
      if (inside(q) && !behind(q) && g.solids.sight(cam.position, q)) seen++;
    }
    // Two, three and four metres off. One of them is enough to see which way it goes; two to take back that it can't be seen.
    if (i < 17 && now!.head < now!.end - 0.1) return;
    lost = !!to && seen < (lost && i > 12 ? 2 : 1) && p.grounded;
    if (!lost || !to || !ring) return;
    const yaw = Math.atan2(to.x - p.pos.x, to.z - p.pos.z),
      off = Math.abs(Math.atan2(Math.sin(yaw - ringed.yaw), Math.cos(yaw - ringed.yaw)));
    if (ring.fade > 0.05 && off < 0.35 && ringed.at.distanceTo(p.pos) < 0.7) return;
    const again = ring.fade > 0.05;
    ringed = { yaw, at: p.pos.clone() };
    // Round the feet, or as high as the glass reaches down.
    const high = aspect > 1 && inside(way.copy(p.pos).setY(p.pos.y + 0.1)) ? 0.16 : aspect > 1 ? 0.95 : 0.7;
    ring.hang(coil(g, p.pos, yaw, high), false, new T.Vector3(0, -9, 0), again);
  }
  /** They are where they should be, and there is nothing in it to go to: it opens by itself in a moment, or they are standing on what it takes. */
  const theirs = () => !!course && !quiet && !course.doors.length && !end(course);
  /** So it lies round their feet, and goes nowhere. */
  function here() {
    if (!ring || (lost && ringed.at.distanceTo(p.pos) < 0.7)) return;
    if (!lost) (ringed.yaw = p.yaw), g.sound.play('fate.catch', null);
    ringed.at = p.pos.clone();
    ring.hang(coil(g, p.pos, ringed.yaw, g.camera.aspect > 1 ? 0.16 : 0.7, false), false, new T.Vector3(0, -9, 0), ring.fade > 0.05);
    lost = true;
  }
  function hang(line: V3[], open: boolean) {
    const free = strands.find((s) => s !== now && s.fade < 0.01) ?? strands.find((s) => s !== now)!;
    if (now) now.want = 0;
    now = free;
    now.hang(line, open, hand);
    now.want = 1;
  }
  function feel() {
    const { yaw } = g.rigging,
      line = [0, 0.5, 1, 1.5, 2].map((k) => hand.clone().add(new T.Vector3(Math.sin(yaw) * k, k * k * 0.16, Math.cos(yaw) * k)));
    hang(line, true);
    guess = true;
  }

  return (dt) => {
    const on = (p.notions.get(FATE) ?? 0) > 0 && !!g.world?.here;
    if (!on && !strands.length) return;
    if (!on) {
      for (const s of strands) s.want = 0;
      now = null;
      up = false;
    } else {
      if (!strands.length) (strands = [new Strand(g.scene), new Strand(g.scene)]), (ring = new Strand(g.scene));
      if (g.world!.here !== site) {
        site = g.world!.here!;
        forget();
        charting = null;
      }
      const began = performance.now();
      if (!fresh) choose();
      // Something here is done, or undone, or has another end to it now: on to that.
      if ((asked -= dt) < 0) {
        asked = 0.2;
        if (missed && names(back(told(g))) !== missed) choose();
        if (turned()) {
          laid = laying = ahead = null;
          rest = Math.min(rest, 0);
          if (!place && now) (now.want = 0), (now = null);
        }
      }
      const chosen = performance.now();
      const lens = p.lens && !!course;
      rest -= dt;
      if (lens !== up) {
        up = lens;
        waited = 0;
        if (!lens) {
          if (now) now.want = 0;
          now = laid = null;
        } else {
          const to = end(course!);
          if (ahead && ahead.from.distanceTo(p.pos) < 2.5 && to) show(ahead.laid);
          else if (to) point(to);
        }
      }
      // From where one stands, before anybody asks: on a way it has walked that is nothing, but to find one's way back to it takes a while.
      if (course && !laid && !laying && rest < 0 && (lens || !ahead || ahead.from.distanceTo(p.pos) > 4)) {
        const to = end(course),
          from = foot();
        rest = lens ? 0.6 : 1.5;
        if (to) (laying = hung(from, to)), (begun = from);
      }
      // The map of the room, ahead of time as well.
      charting ??= chart(g, site!);
      const until = began + (lens ? SLICE : IDLE);
      for (const go of [laying, charting])
        while (go && performance.now() < until) {
          const r = go.next();
          if (!r.done) continue;
          if (go === laying) {
            laying = null;
            const l = r.value as Hung | null;
            // Only worth a stop if one can get there.
            if (place?.aside && l?.how === 'leans') passed.add(site!.id + place.id);
            ahead = l && { laid: l, from: begun };
            // Whoever has gone on meanwhile is asked again.
            if (lens && l && begun.distanceTo(p.pos) < 4) l.how === 'leans' && now ? (laid = l) : show(l);
          }
          break;
        }
      // It doesn't know yet: a loose end, feeling about.
      if (lens && !laid && !now && !quiet && !theirs() && (waited += dt) > 0.4) feel();
      // Gone another way: it starts again from here.
      if (now && laid && now.pass(hand) > 3.2 && rest < 0 && p.grounded) laid = null;
      if (lens && now && (look -= dt) < 0) (look = 0.12), sought();
      if (!lens || (!now && !theirs())) lost = false;
      else if (!now) here();
      const t = performance.now() - began;
      if (t > tell.worst) (tell.worst = t), (tell.why = `choosing ${(chosen - began).toFixed(1)}, ${laying ? 'laying' : now ? 'shown' : 'map'}`);
    }
    hand.set(p.pos.x + Math.sin(p.yaw) * 0.22, p.pos.y + p.height * 0.62, p.pos.z + Math.cos(p.yaw) * 0.22);
    for (const s of strands) s.update(dt, hand);
    if (ring) (ring.want = lost ? 1 : 0), ring.update(dt, null, p.pos);
    if (!on && strands.every((s) => s.fade < 0.004) && !(ring!.fade > 0.004)) {
      for (const s of [...strands, ring!]) s.dispose();
      strands = [];
      ring = null;
      site = null;
    }
  };
  /** Where one would come down. */
  function foot(): V3 {
    const hit = p.grounded ? null : g.solids.ray(p.pos.clone().setY(p.pos.y + 0.3), new T.Vector3(0, -1, 0), 4);
    return hit ? p.pos.clone().setY(hit.point.y) : p.pos.clone();
  }
}
