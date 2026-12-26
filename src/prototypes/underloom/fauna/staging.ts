/**
 * The first visit to a room is staged: who is where, doing what, when the hero first lays eyes on it. Afterwards they are animals like any
 * other. The parts are written in the plan (`staged`, world/plan/*.ts) by whoever writes the room's score; this plays them.
 *
 * Nothing here is a cutscene. A part is one more behaviour, wanted more than most: fire, a predator and the Beat still come first, and an
 * animal with a part is only too taken up with it to notice the hero until they are near, loud or rude.
 */
import * as T from 'three';
import type { Species, V3 } from '../game/types';
import { type Behaviour } from './brain';
import type { Creature } from './creature';
import { clamp, forward } from './society';

/** One thing after another: walk there, then do that, for so long. */
export interface Step {
  /** A mark to go to first. */
  to?: string;
  /** Metres a second. Default: its walk. */
  speed?: number;
  /** What it does there: an act of its rig ('graze', 'sleep', 'alert', 'eat', ...). With `to`, and nothing to do there, how it goes. */
  act?: string;
  /** Turned towards a mark, a species or 'hero'. Default: the way the mark looks. */
  at?: string;
  /** Seconds. A last step without it goes on until the scene is over. */
  for?: number;
  /** A sound to begin with, by its name. */
  say?: string;
  /** Let its own brain loose on this kind, hungry, and go on once it has eaten or `for` (25 s) is over. The tells are the real ones: this is how one gets to see them from the gallery. */
  hunts?: Species;
}
export interface Part {
  who: Species;
  /** Mark where it is to begin with, looking the way the mark looks. */
  at: string;
  /** Before the curtain it is already doing the first of these. */
  does: Step[];
  /** The curtain: the hero comes this near to that mark. Default: they can see it, or are close by. */
  cue?: [mark: string, metres: number];
  /** How near they can come in plain sight before it notices, metres; in the dark or on tiptoe nearer. Default 7. */
  minds?: number;
  /** What it does about being noticed, before it is itself again. */
  then?: Step[];
}
/** A part with its marks looked up. */
export interface Cast {
  part: Part;
  at: V3;
  yaw: number;
  mark(name: string): { at: V3; yaw: number };
}
/** Louder than this at its ears, and it looks up. */
const LOUD = 0.45;
const DOING: Record<string, string> = { sleep: 'asleep', eat: 'eating', graze: 'grazing', alert: 'listening', idle: 'standing about' };
const p = new T.Vector3(),
  look = new T.Vector3();

export interface Role {
  /** The hero has seen it at it. */
  readonly risen: boolean;
  end(): void;
}
/** Give it its part. `over` is told once, when it is an animal like any other again. */
export function stage(c: Creature, cast: Cast, over: () => void = () => {}): Role {
  const { part } = cast,
    { game } = c,
    { player } = game,
    minds = part.minds ?? 7,
    since = game.time,
    face = c.pos.clone();
  let steps = part.does,
    k = 0,
    t = 0,
    there = false,
    fresh = true,
    curtain = false,
    startled = 0,
    done = false,
    meals = 0;
  c.yaw = cast.yaw;
  c.rapt = minds;
  c.tags.add('kept');
  Object.assign(c.needs, { hunger: 0.3, tired: 0.1, fear: 0 });

  const end = () => {
    if (done) return;
    done = true;
    c.rapt = null;
    c.tags.delete('kept');
    // Whoever was left sleeping sleeps on.
    if (steps[k]?.act === 'sleep' && !startled) c.needs.tired = 1;
    c.asleep = false;
    const i = c.behaviours.indexOf(b);
    if (c.current === b) c.current = null;
    if (i >= 0) c.behaviours.splice(i, 1);
    over();
  };
  const seen = () => {
    if (part.cue) return player.pos.distanceTo(cast.mark(part.cue[0]).at) < part.cue[1];
    const d = player.pos.distanceTo(c.pos);
    if (d > 70) return false;
    p.copy(c.pos).setY(c.pos.y + c.height * 0.6);
    if (!game.solids.sight(game.camera.position, p)) return false;
    return d < 9 || look.copy(p).sub(game.camera.position).normalize().dot(game.camera.getWorldDirection(face)) > 0.75;
  };
  /** Rude, loud, or near. */
  const disturbed = () => {
    if ((c.sore && c.sore.when > since) || c.daze > 0) return true;
    const h = c.senses.heard;
    if (h && h.when > since && h.loud > LOUD && (h.source === player || h.kind === 'smash' || h.kind === 'bell')) return true;
    const d = player.pos.distanceTo(c.pos);
    return d < minds * clamp(0.3 + 0.7 * player.visibility) && game.solids.sight(c.eyes(p), look.copy(player.pos).setY(player.pos.y + 1.2));
  };
  const aim = (s: Step): V3 => {
    if (!s.at) return forward(s.to ? cast.mark(s.to).yaw : cast.yaw, face).multiplyScalar(6).add(c.pos);
    if (s.at === 'hero') return player.pos;
    const near = c.society.creatures.filter((o) => o.species === s.at && !o.dead && o !== c).sort((a, b) => a.pos.distanceTo(c.pos) - b.pos.distanceTo(c.pos))[0];
    return near ? near.pos : cast.mark(s.at).at;
  };
  const next = () => {
    k++;
    t = 0;
    there = false;
    fresh = true;
    c.asleep = false;
    c.busy = 0;
    c.halt();
  };
  const hunting = () => !done && !!steps[k]?.hunts && !fresh;

  const b: Behaviour = {
    name: 'busy',
    urgent: true,
    want: () => {
      if (!startled && (curtain || c.sore) && disturbed()) {
        startled = game.time;
        c.rapt = null;
        c.tags.delete('kept');
        c.senses.felt(player);
        steps = part.then ?? [];
        k = -1;
        next();
      }
      return done || hunting() ? 0 : startled ? 0.78 : 0.93;
    },
    run(dt) {
      curtain ||= seen();
      const s = steps[k];
      if (!s) return end();
      c.doing = DOING[s.act ?? 'idle'] ?? (s.hunts ? 'hungry' : 'busy');
      const act = s.act ?? 'idle';
      if (s.to && !there && (curtain || startled)) {
        c.doing = 'on its way';
        const went = c.go(cast.mark(s.to).at, s.speed ?? c.nature.pace.walk, 0.5, s.for === undefined && !s.hunts ? s.act : undefined);
        if (went === 'going' && (t += dt) < 25) return;
        there = true;
        t = 0;
        // It has got there, and there was nothing more to it.
        if (s.for === undefined && !s.hunts && k < steps.length - 1) return next();
      }
      if (fresh && (curtain || startled)) {
        fresh = false;
        if (s.say) c.say(s.say, 14, 'act');
        if (s.hunts) {
          meals = c.meals;
          c.needs.hunger = 1;
          for (const o of c.society.creatures)
            if (o.species === s.hunts && !o.dead && o.pos.distanceTo(c.pos) < 40) {
              o.tags.delete('kept');
              c.senses.felt(o);
            }
          return;
        }
      }
      c.halt();
      c.asleep = s.act === 'sleep';
      if (c.mode !== 'root') c.watch(aim(s), s.at ? 1 : 0.4);
      c.play(s.act === undefined || (s.to && s.for === undefined) ? 'idle' : act);
      if (!curtain && !startled) return;
      t += dt;
      if (s.for !== undefined ? t > s.for : startled) next();
    },
    leave() {
      c.asleep = false;
      c.halt();
    },
  };
  c.behaviours.unshift(b);
  // While its own brain has the stage, somebody has to call it back.
  const own = c.each;
  c.each = (dt) => {
    own?.(dt);
    // Something worse came up, and by now nobody remembers what it was going to do.
    if (startled && !done && game.time - startled > 15) return end();
    if (!hunting()) return;
    if ((t += dt) > (steps[k].for ?? 25) || c.meals > meals) next();
  };
  const died = c.slain;
  c.slain = () => {
    died?.();
    end();
  };
  return {
    get risen() {
      return curtain;
    },
    end,
  };
}
