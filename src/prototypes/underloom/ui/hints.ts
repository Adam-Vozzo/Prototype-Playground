/**
 * Teaching prompts. Each waits for the moment it first helps, shows once ever, one at a time, and leaves as soon as you've done it.
 * Talking, taking, throwing and putting down aren't here: the prompt on the thing and the line about what you carry teach those.
 */
import * as T from 'three';
import { h } from '../../../lib/dom';
import type { Action } from '../game/input';
import type { Entity, Game, Player } from '../game/types';
import type { Loom } from '../game/game';
import { SURFACES } from '../game/surfaces';
import { focusOf } from '../game/registry';
import { cap } from './parts';

/** Seconds before a prompt can be said to have been read. */
const READ = 1.6;
/** A queued hint from elsewhere is about its moment; after this long the moment has gone. */
const STALE = 8;
/** Seconds somebody is held before they are told what to do about it. */
const SEEN = 0.9;
/** Seconds of play before somebody who never did what a prompt said is told once more. */
const AGAIN = 240;

interface Lesson {
  id: string;
  text: string | (() => string);
  action?: Action;
  /** Words for the key when it isn't one action. */
  keys?: () => (Node | string)[];
  when(g: Game, p: Player): boolean;
  /** Learned: the prompt goes. Without this, it's learned once `did` has its id. */
  done?(g: Game, p: Player): boolean;
  /** The moment has passed, learned or not: the prompt goes at once. */
  over?(g: Game, p: Player): boolean;
  /** Can't wait its turn: takes the place of whatever is up. */
  rush?(g: Game, p: Player): boolean;
  /** Worth saying while something is attacking. Everything else holds its tongue. */
  fight?: boolean;
  /** Show for at least the time it takes to read, at most this long. */
  stay?: number;
}
type Beast = Entity & { target?: Entity | null; menace?: number; asleep?: boolean };

export function makeHints(host: HTMLElement, game: Game) {
  let last = '',
    walked = 0,
    ran = 0,
    jumps = 0,
    age = 0,
    look = 0,
    gap = 3,
    left = 0,
    shownFor = 0,
    /** Seconds left of being hunted; lingers so a prompt doesn't pop up between two bites. */
    hunted = 0,
    /** Seconds they have been held. */
    gripped = 0,
    /** Seconds awake: the dream before the waking doesn't count. */
    awake = 0,
    /** Seconds an animal nobody has read yet has been in plain view. */
    met = 0,
    /** How far the last mending had come. */
    sewn = 0,
    /** One of the great ones is up. They aren't animals, and hunt nobody that `survey` can see. */
    bout = false;
  let now: Lesson | null = null,
    was = 0;
  const queue: { l: Lesson; left: number }[] = [];
  const offs: (() => void)[] = [];
  const did = new Set<string>();
  /** When each was last shown, by `age`. */
  const since = new Map<string, number>();
  const near = { stray: false, shelter: false, soft: false, unread: false, hit: false, threat: false, prowler: false, bounce: false, drop: false };
  const at = new T.Vector3(),
    way = new T.Vector3(),
    spot = new T.Vector3(),
    down = new T.Vector3(0, -1, 0);
  const device = () => game.input.device;
  const word = (w: string) => h('kbd', { class: 'ul-cap' }, w);

  const torn = (g: Game, p: Player) => p.hp > 0 && p.hp <= p.hpMax - 2 && p.thread >= g.tuning.combat.mendCost;

  // Only while the Fleece is within earshot. A queued hint can outlive the rescue.
  const stray = (g: Game) => near.stray && !g.save.flags['sixth.home'] && g.area?.room === 'drifts.walk';
  const call = (g: Game, p: Player) => stray(g) && p.has('toll') && !bout && hunted <= 0;
  const across = (g: Game, p: Player) => g.area?.room === 'harness.court' && !!g.save.events['#provost'] && !g.save.flags['sixth.home'] && p.has('toll') && !p.learning && !bout;
  const listen = (g: Game, p: Player) => stray(g) && !p.has('toll') && !bout && hunted <= 0;

  // The order is who goes first when two would do.
  const lessons: Lesson[] = [
    {
      id: 'struggle',
      // Any button counts, and so does throwing the stick from one side to the other, whatever feeds it.
      text: () =>
        device() === 'pad'
          ? 'Caught. Mash any button and shake the left stick until it lets go'
          : device() === 'touch'
            ? 'Caught. Tap any button and shake your left thumb until it lets go'
            : 'Caught. Press anything, again and again, until it lets go',
      // First one sees what has one, then one is told.
      when: (_g, p) => !!p.seizedBy && gripped > SEEN,
      over: (_g, p) => !p.seizedBy,
      rush: (_g, p) => !!p.seizedBy && gripped > SEEN,
      fight: true,
      stay: Infinity,
    },
    {
      // In the middle of the fight that makes it needful, and only while there is the thread for it.
      id: 'mend',
      text: () => `Stand still and keep it held to mend: ${game.tuning.combat.mendCost} thread sews up ${game.tuning.combat.mendHeal} stitches`,
      action: 'mend',
      when: torn,
      done: () => did.has('mend'),
      over: (g, p) => !torn(g, p) && !p.mending,
      rush: torn,
      fight: true,
      stay: 9,
    },
    {
      id: 'harness:stray',
      text: 'Hear that Fleece? Ring Small Toll here. The court carries the sound home.',
      action: 'toll',
      when: across, rush: across, over: (g, p) => !across(g, p),
    },
    {
      id: 'drifts:stray-bell',
      text: 'The stray is listening for a little bell.',
      when: listen, rush: listen, over: (g, p) => !listen(g, p),
    },
    {
      id: 'drifts:stray',
      text: 'Ring Small Toll to call the stray home.',
      action: 'toll',
      when: call, rush: call, over: (g, p) => !call(g, p),
    },
    {
      id: 'move',
      text: 'to walk',
      keys: () => (device() === 'keys' ? ['W', 'A', 'S', 'D'].map(word) : [device() === 'pad' ? word('Left stick') : 'Left thumb, anywhere,']),
      when: () => age > 1.2,
      done: () => walked > 3,
      stay: 6,
    },
    {
      id: 'look',
      text: 'to look round',
      keys: () => [device() === 'keys' ? word('Mouse') : device() === 'pad' ? word('Right stick') : 'Right thumb'],
      // Until the mouse has been caught it turns nothing, and the line that says so comes first (ui.ts).
      when: () => walked > 2 && (device() !== 'keys' || game.input.locked || game.input.loose),
      done: () => look > 1.2,
    },
    { id: 'jump', text: 'Jump. Hold it to go higher', action: 'jump', when: () => walked > 7, done: () => jumps > 1 },
    { id: 'strike', text: 'Strike. Quick blows run together. Landing them on animals winds you some thread', action: 'strike', when: () => near.hit, rush: () => hunted > 0 && near.threat, fight: true, stay: 9 },
    { id: 'wall', text: 'Jump again off the wall', action: 'jump', when: (_g, p) => p.move === 'cling' },
    { id: 'ledge', text: 'Jump to climb up. Crouch lets go', action: 'jump', when: (_g, p) => p.move === 'ledge' && p.moveTime > 0.6, done: (_g, p) => p.move !== 'ledge' },
    { id: 'pole', text: 'Crouch to hang from it and swing. Jump leaves', action: 'crouch', when: (_g, p) => p.move === 'pole' && p.pole?.stance === 'stand' && p.moveTime > 0.5, done: (_g, p) => p.move !== 'pole' || p.pole?.stance === 'hang' },
    { id: 'swim', text: 'Crouch to dive. Jump brings you up, and out', action: 'crouch', when: (_g, p) => p.move === 'swim' && p.moveTime > 0.8, done: (_g, p) => p.move !== 'swim' },
    { id: 'plunge', text: 'Strike on the way down, over something, to plunge. It bounces', action: 'strike', when: (_g, p) => !p.grounded && near.bounce && !p.line, fight: true, stay: 8 },
    { id: 'glide', text: 'Keep Jump held as you fall, and the hat will carry you', action: 'jump', when: (_g, p) => p.has('bell') && p.move === 'air' && p.vel.y < -3 && near.drop, stay: 8 },
    // `reach` is what the line would take this instant: near enough, faced, and with nothing in the way. A cable has no entity.
    { id: 'line', text: () => `Throw your line at the ${game.player.reach?.target ? 'ring' : 'cable'}. Tap to be pulled, hold to swing`, action: 'line', when: (_g, p) => p.thread >= 1 && p.reach?.kind === 'anchor' && inView(p.reach.at), stay: 9 },
    { id: 'line-pin', text: 'The line takes hold of a pin too, and pulls you to it', action: 'line', when: (_g, p) => p.thread >= 1 && p.reach?.kind === 'pin' },
    { id: 'line-pull', text: 'The line brings light things to you, and takes you to heavy ones', action: 'line', when: (_g, p) => p.thread >= 1 && did.has('line') && (p.reach?.kind === 'thing' || p.reach?.kind === 'creature'), stay: 8 },
    { id: 'pin', text: 'Hold to aim a pin, let go to throw. In anything soft it makes a step', action: 'aim', when: (_g, p) => p.pins > 0 && p.has('tacking') && near.soft && walked > 30, stay: 10 },
    {
      id: 'recall',
      // the touch button does the holding for you, and says Recall
      text: () => (device() === 'touch' ? 'That was the last pin. This calls them all back' : 'That was the last pin. Hold to call them all back'),
      action: 'use',
      when: (_g, p) => p.pins === 0 && p.has('tacking') && !p.using && !p.carrying,
      stay: 8,
    },
    { id: 'lock', text: 'Face it, and circle it', action: 'lock', when: () => near.threat && did.has('strike'), fight: true },
    { id: 'crouch', text: 'Crouch to be quiet and small. Shade and gauze will hide you', action: 'crouch', when: () => near.prowler, stay: 8 },
    { id: 'lens', text: 'Hold up the Lens and keep one thing in the middle', action: 'lens', when: () => met > 1.2 && awake > 40 && taught('jump'), done: () => did.has('scan'), stay: 9 },
    { id: 'sleep', text: 'Sleep under the bell to mend and to put your pins back', action: 'use', when: (_g, p) => near.shelter && p.hp < p.hpMax, stay: 8 },
    { id: 'dash', text: 'Dash. You get one in the air, too', action: 'dash', when: (_g, p) => p.has('running') && jumps > 1 && walked > 22 },
    { id: 'run', text: 'Hold to sprint', action: 'dash', when: () => walked > 45 },
    { id: 'slide', text: 'Crouch at a run to slide. A jump out of it goes far', action: 'crouch', when: (_g, p) => p.has('running') && !!p.sprint && ran > 1.5 },
  ];
  const key = new Map(lessons.map((l) => [l.id, 'hint:' + l.id]));
  /** 1: learned. 2: shown, and not seen done yet, so it may come round once more. 3: shown twice, which is enough. */
  const stage = (id: string) => game.save.flags[key.get(id) ?? 'hint:' + id] ?? 0;
  const taught = (id: string) => ((n) => n > 0 && !(n === 2 && age > (since.get(id) ?? 0) + AGAIN))(stage(id));
  const learned = (l: Lesson) => (l.done ? l.done(game, game.player) : did.has(l.id));

  offs.push(
    game.bus.on('jump', (e) => {
      if (game.area?.ambience === 'opening') return;
      jumps++;
      if (e.kind === 'wall') did.add('wall');
    }),
    game.bus.on('dash', () => did.add('dash')),
    game.bus.on('line', (e) => {
      if (e.kind !== 'latch' || game.area?.ambience === 'opening') return;
      did.add('line');
      const to = game.player.line?.target;
      if (to?.tags.has('pin')) did.add('line-pin');
      else if (to && !to.tags.has('anchor')) did.add('line-pull');
    }),
    game.bus.on('pin', (e) => {
      if (e.kind === 'throw') did.add('pin');
      if (e.kind === 'recall') did.add('recall');
    }),
    game.bus.on('boss', (e) => void (bout = e.state !== 'beaten' && e.state !== 'settled' && e.state !== 'lost')),
    game.bus.on('area', () => void (bout = false)),
    game.bus.on('room', () => void (bout = false)),
    game.bus.on('talk', () => did.add('talk')),
    game.bus.on('scan', () => did.add('scan')),
    game.bus.on('sleep', () => did.add('sleep')),
  );
  const el = h('p', { class: 'ul-hint', role: 'status' });
  host.append(el);

  function write() {
    const l = now!;
    last = device();
    let text = typeof l.text === 'string' ? l.text : l.text();
    const caps = l.keys ? l.keys() : l.action ? [cap(l.action, game.input)] : [];
    // on touch the cap already says the button's name
    const name = l.action && !l.keys && last === 'touch' ? (caps[0] as HTMLElement).textContent + '. ' : '';
    if (name && text.startsWith(name)) text = text.slice(name.length);
    el.replaceChildren(h('span', { class: 'ul-hint-keys' }, ...caps), h('span', {}, text));
    el.classList.toggle('is-hot', l.id === 'struggle');
  }
  const flag = (id: string, n: number) => {
    if (n) game.save.flags['hint:' + id] = n;
    else delete game.save.flags['hint:' + id];
    since.set(id, age);
    (game as Loom).persist?.();
  };
  function start(l: Lesson) {
    if (now) end(false);
    now = l;
    was = stage(l.id);
    left = l.stay ?? 7;
    shownFor = 0;
    flag(l.id, key.has(l.id) && was < 2 ? 2 : 3);
    write();
    el.classList.add('is-in');
  }
  /** `spent`: it had its say. One cut off before it could be read hasn't been taught, and gets another chance. */
  function end(spent: boolean) {
    if (!spent && shownFor < READ) flag(now!.id, was);
    else if (learned(now!)) flag(now!.id, 1);
    now = null;
    gap = 1.6;
    el.classList.remove('is-in');
  }

  function inView(v: T.Vector3) {
    at.copy(v).project(game.camera);
    return at.z < 1 && Math.abs(at.x) < 0.94 && Math.abs(at.y) < 0.9;
  }
  /** On screen, with nothing solid between: no use teaching about a thing behind a wall. Its own outside isn't in the way. */
  function plain(e: Entity) {
    if (!inView(focusOf(e, spot))) return false;
    at.copy(game.player.pos).setY(game.player.pos.y + 1);
    if (game.solids.sight(at, spot)) return true;
    const far = at.distanceTo(spot),
      wall = game.solids.ray(at, way.subVectors(spot, at).normalize(), far);
    return !!wall && wall.distance > far - (e.radius ?? 0.5) - 0.3;
  }

  /** What's about that a lesson might be for. */
  function survey(p: Player) {
    near.stray = near.shelter = near.unread = near.hit = near.threat = near.prowler = near.bounce = false;
    for (const e of game.things.all as Beast[]) {
      if (e.gone || e === p || e === p.carrying) continue;
      const d = e.pos.distanceTo(p.pos);
      if (d > 20) continue;
      if (d <= 8 && 'sixth' in e && e.sixth) near.stray = true;
      const flat = Math.hypot(e.pos.x - p.pos.x, e.pos.z - p.pos.z);
      const level = Math.abs(e.pos.y - p.pos.y) < 3;
      if (d < 5 && e.tags.has('shelter')) near.shelter = true;
      if (d < 3.5 && level && (e.kind === 'bell' || e.kind === 'target') && plain(e)) near.hit = true;
      const alive = e.tags.has('creature') && (e.hp === undefined || e.hp > 0);
      if (flat < 2.6 && e.pos.y < p.pos.y - 0.4 && (alive || e.kind === 'bell' || e.kind === 'drum' || e.tags.has('pin'))) near.bounce = true;
      if (!alive) continue;
      if (d < 9 && e.scan && plain(e) && !game.save.log[e.scan().id]) near.unread = true;
      const after = e.target === p && (e.menace ?? 0) >= 0.4;
      if (after && d < 14) hunted = 1.5;
      if (e.asleep || (!after && (e.scan?.().tone !== 'threat' || !plain(e)))) continue;
      if (d < 9 && level) near.threat = near.hit = true;
      else if (d > 6 && !after) near.prowler = true;
    }
    // a wall ahead that would take a pin, and whether there's far enough to fall to be worth gliding
    way.set(Math.sin(p.yaw), 0, Math.cos(p.yaw));
    const wall = taught('pin') ? null : game.solids.ray(at.copy(p.pos).setY(p.pos.y + 1), way, 7);
    near.soft = !!wall && Math.abs(wall.normal.y) < 0.4 && !!SURFACES[wall.surface].soft;
    near.drop = !p.grounded && !taught('glide') && !game.solids.ray(at.copy(p.pos).setY(p.pos.y + 0.2), down, 3.5);
  }

  let sweep = 0;
  return {
    get fighting() {
      return bout || hunted > 0;
    },
    /** Something is being taught this moment. */
    get up() {
      return !!now && el.classList.contains('is-in') && !el.classList.contains('is-off');
    },
    /** What is up has been up long enough to be read. */
    get read() {
      return shownFor > READ;
    },
    /** Something elsewhere has a thing to say, once ever. Ids that have a lesson here are left to it. */
    show(id: string, text: string, action?: string) {
      if (key.has(id) || taught(id) || now?.id === id || queue.some((q) => q.l.id === id)) return;
      const a = action as Action | undefined;
      queue.push({ l: { id, text, action: a, when: () => true, done: () => !!a && game.input.pressed(a) }, left: STALE });
    },
    /**
     * `quiet`: a menu, talk or death has the screen. `later`: something small is showing; only what can't wait may speak. One thing at a time: whatever
     * had been read by then has had its say, and doesn't come back for the rest of it.
     */
    update(dt: number, quiet: boolean, later: boolean) {
      const p = game.player;
      el.classList.toggle('is-off', quiet || (later && !now?.rush?.(game, p)));
      // While a scene has the screen nothing is seen of it either: it keeps its time for afterwards.
      if (quiet || host.closest('.is-scene')) return;
      age += dt;
      // Before the waking there is one key, and the opening says itself what is to be said. What is done there isn't learned either: it is all gone afterwards.
      const dream = game.area?.ambience === 'opening';
      hunted -= dt;
      gripped = p.seizedBy ? gripped + dt : 0;
      if (p.grounded && !dream) walked += Math.hypot(p.vel.x, p.vel.z) * dt;
      look += Math.abs(game.input.look.x) + Math.abs(game.input.look.y);
      if (!dream) did.add(p.move);
      if (p.attack && p.attack.kind !== 'throw') did.add(p.attack.kind === 'plunge' ? 'plunge' : 'strike');
      if (p.lock) did.add('lock');
      if (!dream) awake += dt;
      met = near.unread ? met + dt : 0;
      if (sewn > 0.9 && !p.mending) did.add('mend');
      sewn = p.mending ?? 0;
      if (p.crouch) did.add('crouch');
      if (p.sprint) {
        did.add('run');
        ran += dt;
      }
      for (let i = queue.length; i--; ) if ((queue[i].left -= dt) <= 0) queue.splice(i, 1);
      if ((sweep -= dt) <= 0) {
        sweep = 0.25;
        survey(p);
      }
      if (later && now && shownFor > READ && Number.isFinite(now.stay ?? 7) && !now.rush?.(game, p)) end(true);
      const held = !!p.seizedBy,
        fighting = held || bout || hunted > 0;
      const pressing = !!now?.rush?.(game, p);
      for (const l of dream ? [] : lessons) {
        if (l === now) {
          if (pressing) break; // only what's above it matters more
          continue;
        }
        if (l.rush?.(game, p) && !taught(l.id) && !(held && l.id !== 'struggle')) {
          if (learned(l)) flag(l.id, 1);
          else return start(l);
        }
      }
      if (now) {
        if (!later || now.rush?.(game, p)) {
          shownFor += dt;
          left -= dt;
        }
        if (now.over?.(game, p) || (held && now.id !== 'struggle') || (fighting && !now.fight)) end(false);
        else if (left <= 0 || (shownFor > READ && learned(now))) end(true);
        else if (last !== device()) write();
        return;
      }
      gap -= dt;
      if (later || held || gap > 0) return;
      if (queue.length && !fighting) return start(queue.shift()!.l);
      if (dream) return;
      const can = (q: Lesson) => !taught(q.id) && (q.fight || !fighting) && q.when(game, p);
      const l = lessons.find(can);
      if (!l) return;
      if (learned(l)) flag(l.id, 1);
      else start(l);
    },
    dispose() {
      offs.forEach((f) => f());
      el.remove();
    },
  };
}
