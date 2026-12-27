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
import { courses, type Course } from './choose';
import { goals, type Goal } from './goals';
import { Strand } from './strand';
import { chart, lay, regionOf, type End, type Laid, type Work } from './way';

export const FATE = 'fate';
/** Milliseconds a step may take for all of it: while somebody waits for it, and while nobody does. */
const SLICE = 2.6,
  IDLE = 1.2;
/** How high it hangs over where the feet go. */
const HIGH = 0.6;
/** Which goal was set last: its place in the list, from 1. */
const KEPT = 'fate.goal';

/** For the checks: what it is doing. */
export interface Fate {
  course: Course | null;
  laid: Laid | null;
  /** Is any of it to be seen? */
  shown: boolean;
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
    laying: Work<Laid | null> | null = null,
    charting: Work<unknown> | null = null,
    rest = 0,
    up = false,
    waited = 0,
    begun: V3 = new T.Vector3(),
    /** Laid while nobody was looking. */
    ahead: { laid: Laid; from: V3 } | null = null,
    dirty = '';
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
      worst: 0,
      why: '',
    };
  g.fate = tell;
  const forget = () => ((fresh = false), (laid = laying = ahead = null));
  g.bus.on('room', forget);
  for (const what of ['flag', 'item', 'notion'] as const) g.bus.on(what, () => (fresh = false));

  function choose() {
    const { atlas } = g.world!,
      kept = goals[(g.save.flags[KEPT] ?? 0) - 1]?.id;
    course = courses(atlas, { room: site!.id, has: (t) => p.has(t), open: (d) => !!g.save.doors[d] }, kept)[0] ?? null;
    if (course && course.goal.id !== kept) g.save.flags[KEPT] = goals.indexOf(course.goal) + 1;
    fresh = true;
    // Another goal, or the same by another door.
    const key = course ? site!.id + course.goal.id + (course.doors[0] ?? '') : '';
    if (key !== dirty) (dirty = key), (laid = laying = ahead = null);
    if (course) for (const d of course.doors.slice(0, 2)) for (const r of [atlas.doors.get(d)!.a, atlas.doors.get(d)!.b]) regionOf(r);
  }
  /** What a goal's thread ends at, once one is in its room. */
  function thingOf({ at }: Goal): Entity | null {
    if ('person' in at) return g.things.all.find((e) => e.kind === at.person && e.tags.has('npc') && !e.gone) ?? null;
    if ('item' in at) return g.things.all.find((e) => e.planned === at.item && !e.gone) ?? null;
    return null;
  }
  function end({ doors, goal }: Course): End | null {
    if (doors.length) {
      // Not while the room holds its doors: whatever does that is what there is to do.
      if (g.world!.doors.get(doors[0])?.barred(site!.id) === 'held') return null;
      return { door: doors[0], ...(doors[1] && { then: { door: doors[1] } }) };
    }
    const thing = thingOf(goal);
    return thing && { thing };
  }
  function show(l: Laid) {
    const line = l.feet.map((f) => new T.Vector3(f.x, f.y + HIGH, f.z));
    if ('thing' in l.end) wind(line, l.end.thing);
    hang(line, !('thing' in l.end));
    g.sound.play('fate.catch', null);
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
  }

  return (dt) => {
    const on = (p.notions.get(FATE) ?? 0) > 0 && !!g.world?.here;
    if (!on && !strands.length) return;
    if (!on) {
      for (const s of strands) s.want = 0;
      now = null;
      up = false;
    } else {
      if (!strands.length) strands = [new Strand(g.scene), new Strand(g.scene)];
      if (g.world!.here !== site) {
        site = g.world!.here!;
        forget();
        charting = null;
      }
      const began = performance.now();
      if (!fresh) choose();
      const chosen = performance.now();
      const lens = p.lens && !!course;
      rest -= dt;
      if (lens !== up) {
        up = lens;
        waited = 0;
        if (!lens) {
          if (now) now.want = 0;
          now = laid = null;
        } else if (ahead && ahead.from.distanceTo(p.pos) < 2.5 && end(course!)) show((laid = ahead.laid));
      }
      // From where one stands, before anybody asks: on a way it has walked that is nothing, but to find one's way back to it takes a while.
      if (course && !laid && !laying && rest < 0 && (lens || !ahead || ahead.from.distanceTo(p.pos) > 4)) {
        const to = end(course),
          from = foot();
        rest = lens ? 0.6 : 1.5;
        if (to) (laying = lay(g, site!, from, to)), (begun = from);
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
            const l = r.value as Laid | null;
            ahead = l && { laid: l, from: begun };
            // Whoever has gone on meanwhile is asked again.
            if (lens && l && begun.distanceTo(p.pos) < 4) show((laid = l));
          }
          break;
        }
      // It doesn't know yet: a loose end, feeling about.
      if (lens && !laid && !now && course && (waited += dt) > 0.4) feel();
      // Gone another way: it starts again from here.
      if (now && laid && now.pass(hand) > 3.2 && rest < 0 && p.grounded) laid = null;
      const t = performance.now() - began;
      if (t > tell.worst) (tell.worst = t), (tell.why = `choosing ${(chosen - began).toFixed(1)}, ${laying ? 'laying' : now ? 'shown' : 'map'}`);
    }
    hand.set(p.pos.x + Math.sin(p.yaw) * 0.22, p.pos.y + p.height * 0.62, p.pos.z + Math.cos(p.yaw) * 0.22);
    for (const s of strands) s.update(dt, hand);
    if (!on && strands.every((s) => s.fade < 0.004)) {
      for (const s of strands) s.dispose();
      strands = [];
      site = null;
    }
  };
  /** Where one would come down. */
  function foot(): V3 {
    const hit = p.grounded ? null : g.solids.ray(p.pos.clone().setY(p.pos.y + 0.3), new T.Vector3(0, -1, 0), 4);
    return hit ? p.pos.clone().setY(hit.point.y) : p.pos.clone();
  }
}
/** Round what it was looking for, twice and loosely, from the knee up. */
function wind(line: V3[], e: Entity) {
  const from = line[line.length - 1],
    r = Math.max(0.42, e.radius + 0.24),
    high = Math.max(0.3, e.height),
    a0 = Math.atan2(from.x - e.pos.x, from.z - e.pos.z);
  while (line.length > 2 && Math.hypot(line[line.length - 1].x - e.pos.x, line[line.length - 1].z - e.pos.z) < r + 0.3) line.pop();
  for (let i = 0; i <= 40; i++) {
    const t = i / 40,
      a = a0 + t * Math.PI * 4.4;
    line.push(new T.Vector3(e.pos.x + Math.sin(a) * r * (1.15 - 0.3 * t), e.pos.y + high * (0.22 + 0.72 * t), e.pos.z + Math.cos(a) * r * (1.15 - 0.3 * t)));
  }
}
