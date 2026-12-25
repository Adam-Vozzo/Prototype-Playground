/**
 * Tatter: small people. They work by day, keep what they find, trade by pointing, and remember.
 *
 * What each one thinks of you is its own until it has walked over to another and told it (fauna/trade.ts keeps the score for the band).
 * It shows in how they stand long before it shows in a needle: knot up, knot flat, needle out, needle butt on the floor, and then.
 */
import { Vector3 } from 'three';
import type { Entity, V3 } from '../game/types';
import { dread, foremost, home, panic, shelter, sleep, wander, type Behaviour, type Known } from './brain';
import { Creature, type Nature } from './creature';
import type { Mushroom } from './crop';
import { opine, opinion, regard } from './relations';
import { clamp, flat, forward, yawTo } from './society';
import { bandOf, hire, hiredBy, postOf, settle, stallOf } from './trade';

const REACH = 1.15;
/** Who is being told something just now, by whom. */
const ears = new WeakMap<Creature, { from: Creature; until: number }>();
const kin = (c: Creature, reach: number) => c.society.creatures.filter((o) => o !== c && o.species === 'tatter' && !o.dead && !o.asleep && o.pos.distanceTo(c.pos) < reach);
const eye = new Vector3(),
  chest = new Vector3();
/** Nothing in the way of a needle? */
const clearTo = (c: Creature, p: V3) => c.game.solids.sight(eye.copy(c.pos).setY(c.pos.y + 0.6), chest.copy(p).setY(p.y + 0.6));

/** The one attack: up on its toes with the needle over its head, then all of it goes forward at once. */
function needle(c: Creature) {
  let phase: 'ready' | 'up' | 'in' | 'back' = 'ready',
    who: Entity | null = null,
    met = false;
  const aim = c.pos.clone(),
    way = c.pos.clone();
  return {
    get busy() {
      return phase !== 'ready';
    },
    start(e: Entity, at: V3) {
      if (phase !== 'ready' || !c.landing(at) || !c.society.mayAttack(c, e)) return false;
      who = e;
      aim.copy(at);
      met = false;
      phase = 'up';
      c.busy = 2.2;
      c.halt();
      c.play('windup', 0.66 - 0.1 * c.self.temper.bold, true);
      c.say('tatter.tell', 8, 'needle');
      return true;
    },
    cancel() {
      phase = 'ready';
    },
    /** Returns true while it lasts. */
    run(ghost: V3 | null) {
      c.menace = 1;
      if (phase === 'up') {
        if (ghost && c.actTime < 0.4) aim.copy(ghost);
        c.watch(aim, 1.3);
        c.play('windup');
        if (!c.over) return true;
        phase = 'in';
        forward(yawTo(c.pos, aim), way);
        const far = clamp(flat(aim, c.pos), 1, 2.6);
        c.launch(way.x * far * 4.2, 1.6, way.z * far * 4.2, 0.24);
        c.play('stab', 0.3, true);
        return true;
      }
      if (phase === 'in') {
        c.play('stab');
        if (!met)
          for (const e of c.society.bodies) {
            if (e === c || e.gone || e.carriedBy || (e instanceof Creature && (e.dead || e.tucked || e.species === 'tatter'))) continue;
            const dx = e.pos.x - c.pos.x,
              dz = e.pos.z - c.pos.z,
              d = Math.hypot(dx, dz);
            if (d > REACH + e.radius || dx * way.x + dz * way.z < d * 0.6 || e.pos.y > c.pos.y + 1.2 || e.pos.y + e.height < c.pos.y + 0.2) continue;
            met = true;
            c.strike(e, 'strike', 1, 5);
            c.vel.multiplyScalar(0.3);
            break;
          }
        if (!c.over) return true;
        phase = 'back';
        c.play('guard', met ? 0.7 : 1.1, true);
        return true;
      }
      c.play('guard');
      if (who) c.watch(ghost ?? who.pos, 0.5);
      if (!c.over) return true;
      phase = 'ready';
      c.busy = 0;
      return false;
    },
  };
}

/** Its nerve is its friends: two together will see off what one would run from. */
function flee(c: Creature): Behaviour {
  let to: V3 | null = null,
    again = 0,
    cried = 0;
  return {
    name: 'running for it',
    want() {
      const d = dread(c);
      if (!d) return 0;
      const level = d.level - 0.12 * Math.min(2, kin(c, 6).length);
      return level > 0.24 ? 0.55 + 0.42 * level : 0;
    },
    enter() {
      to = null;
      again = 0;
      c.release(1);
    },
    run(dt) {
      const d = dread(c);
      if (d) c.target = d.of.who;
      if (c.game.time > cried && d) {
        cried = c.game.time + 7 + c.rand() * 5;
        c.say('tatter.alert', 14, 'alarm');
      }
      if (home(c) || (c.den && flat(c.den, c.pos) < 1.3)) {
        c.doing = 'home, with its hands over its button';
        return c.play('cower');
      }
      if (d && ((again -= dt) <= 0 || !to)) {
        again = 1.6 + c.rand();
        to = c.den && flat(c.den, c.pos) < 26 && flat(c.den, d.of.ghost.pos) > 3 ? c.den : (c.nav?.refuge(c.pos, d.of.ghost.pos, c.body, c.rand, c.home) ?? null);
      }
      if (!to || c.go(to, c.nature.pace.run, 0.7, 'flee') !== 'going') c.play('cower');
    },
  };
}

/** Those it has had enough of, and those who are bothering somebody it walks with. */
function fight(c: Creature): Behaviour {
  const stab = needle(c);
  let foe: Known | null = null,
    side = c.rand() < 0.5 ? 1 : -1;
  const at = c.pos.clone();
  const nerve = () => kin(c, 14).length > 0 || c.self.temper.bold > 0.52 || !!postOf(c);
  const pick = (): Known | null => {
    const boss = hiredBy(c, c.game.time)?.by;
    if (boss) for (const k of c.known) if (k.who instanceof Creature && k.who.target === boss && k.who.menace > 0.35 && k.d < 12 && k.who.species !== 'tatter') return k;
    const k = foremost(c, 'rivals', 16);
    if (!k) return null;
    const sore = c.sore?.who === k.who && c.game.time - c.sore.when < 8;
    return k.force > 0.58 || (sore && k.force > 0.3) ? k : null;
  };
  return {
    name: 'having it out',
    want() {
      if (stab.busy) return 0.95;
      if (c.game.time < c.wary) return 0;
      foe = pick();
      return foe && (nerve() || foe.d < 2) ? 0.74 : 0;
    },
    enter() {
      c.release(1);
      c.say('tatter.offend', 12, 'alarm');
    },
    run() {
      const ghost = foe?.ghost.pos ?? null;
      if (stab.busy) return void stab.run(ghost);
      if (!foe || !ghost) return c.play('guard');
      c.target = foe.who;
      c.look = ghost;
      c.menace = 0.6;
      if (foe.d < 2.7 && foe.ghost.visible && clearTo(c, ghost) && stab.start(foe.who, ghost)) return;
      // No room at the front: go round and look dangerous.
      const waiting = foe.d < 4.4 && !c.society.mayAttack(c, foe.who);
      if (waiting) {
        const a = yawTo(ghost, c.pos) + side * 0.5;
        at.set(ghost.x + Math.sin(a) * 3.4, ghost.y, ghost.z + Math.cos(a) * 3.4);
        if (c.go(at, c.nature.pace.walk * 1.3, 0.5, 'sneak') !== 'going') side = -side;
        return void c.watch(ghost);
      }
      if (c.go(ghost, c.nature.pace.run * 0.85, 1.6, 'charge') === 'lost') c.play('warn');
    },
    leave: () => stab.cancel(),
  };
}

/** Not a fight yet. The needle comes out, then its butt goes on the floor, and it stands where you were going. */
function warn(c: Creature): Behaviour {
  let heat = 0,
    said = 0,
    whom: Known | null = null;
  const at = c.pos.clone();
  const pick = () => {
    const p = postOf(c);
    if (p) {
      let near: Known | null = null;
      for (const k of c.known) {
        if (k.who.kind === 'tatter' || k.bond === 'fears' || p.lets?.(k.who) || flat(k.ghost.pos, p.at) > p.radius + 1.5 || Math.abs(k.ghost.pos.y - p.at.y) > 4) continue;
        if (!near || k.d < near.d) near = k;
      }
      if (near) return near;
    }
    return foremost(c, 'rivals', 8);
  };
  return {
    name: 'making itself plain',
    want() {
      whom = pick();
      if (!whom) {
        heat = Math.max(0, heat - 0.12);
        return 0;
      }
      return 0.6;
    },
    run(dt) {
      if (!whom) return;
      const p = postOf(c),
        { ghost } = whom,
        close = p ? flat(ghost.pos, p.at) < p.radius : whom.d < 2.8;
      c.target = whom.who;
      c.menace = 0.3;
      c.look = ghost.pos;
      heat = clamp(heat + dt * (close ? 0.2 : -0.12), 0, 1.2);
      if (p) {
        // Between it and them.
        const a = yawTo(p.at, ghost.pos);
        at.set(p.at.x + Math.sin(a) * 1.5, p.at.y, p.at.z + Math.cos(a) * 1.5);
        if (flat(at, c.pos) > 0.9 && c.go(at, c.nature.pace.walk * 1.8, 0.6, 'sneak') === 'going') return void c.watch(ghost.pos);
      }
      c.watch(ghost.pos);
      c.play(close ? 'warn' : 'guard');
      c.doing = close ? 'telling somebody to go away' : 'watching somebody it does not care for';
      if (close && c.game.time > said) {
        said = c.game.time + 1.7;
        c.say('tatter.offend', 7, 'chatter');
      }
      // It has been said as plainly as it can be said without words.
      if (heat >= 1) {
        heat = 0.4;
        opine(c, whom.who, -0.62 - Math.min(0, opinion(c, whom.who)));
      }
    },
  };
}

/** Bad news or good, it has to be told to somebody, in person, with hands. */
function gossip(c: Creature): Behaviour {
  let about: Entity | null = null,
    to: Creature | null = null,
    told = 0,
    rest = 0;
  const news = () => {
    const b = bandOf(c);
    let best: Entity | null = null,
      most = 0.16;
    for (const [id, o] of c.opinions) {
      const gap = Math.abs(o - (b.told.get(id) ?? 0));
      if (gap <= most) continue;
      const e = c.senses.ghosts.get(id)?.who;
      if (!e || e.kind === 'tatter') continue;
      most = gap;
      best = e;
    }
    return best;
  };
  return {
    name: 'looking for somebody to tell',
    want() {
      if (told > 0) return 0.7;
      if (c.game.time < rest) return 0;
      about = news();
      if (!about) return 0;
      const near = kin(c, 60).filter((o) => bandOf(o) === bandOf(c) && !o.carriedBy);
      to = near.sort((a, b) => a.pos.distanceToSquared(c.pos) - b.pos.distanceToSquared(c.pos))[0] ?? null;
      // Bad news can't wait, not even for the one it is about, unless they are on top of it.
      return to ? (opinion(c, about) < -0.25 ? 0.69 : 0.41) : 0;
    },
    enter() {
      told = 0;
    },
    run(dt) {
      if (!to || to.dead || !about) return void ((told = 0), (rest = c.game.time + 3));
      const bad = opinion(c, about) < -0.25;
      if (!told) {
        const went = c.go(to.pos, bad ? c.nature.pace.run : c.nature.pace.walk * 1.5, 1.25, bad ? 'flee' : undefined);
        if (went === 'lost') return void ((rest = c.game.time + 8), (about = null), (to = null));
        if (went !== 'there') return;
        told = 0.01;
        c.say('tatter.talk', 6, 'chatter');
      }
      c.doing = `telling ${to.name} about it`;
      ears.set(to, { from: c, until: c.game.time + 0.4 });
      c.watch(to.pos);
      c.play('tell');
      if ((told += dt) < 2) return;
      // Now it is not only its own business.
      const view = opinion(c, about);
      settle(c, about, view);
      to.opinions.set(about.id, clamp((to.opinions.get(about.id) ?? 0) * 0.3 + view * 0.7, -1, 1));
      to.senses.told(about, c.senses.ghosts.get(about.id)?.pos ?? about.pos, 0.5);
      c.society.note(`${c.name} told ${to.name} about ${about.name ?? about.kind}`);
      told = 0;
      about = null;
      rest = c.game.time + 12;
    },
    leave() {
      told = 0;
    },
  };
}
function listen(c: Creature): Behaviour {
  const said = () => {
    const e = ears.get(c);
    return e && e.until > c.game.time && !e.from.dead ? e.from : null;
  };
  return {
    name: 'being told something',
    want: () => (said() ? 0.63 : 0),
    run() {
      const who = said();
      if (who) c.watch(who.pos);
      c.play('listen');
    },
  };
}

/** Sit behind the mat. One thing on it, and one long arm for what it would take. */
function trade(c: Creature): Behaviour {
  let out: Entity | null = null,
    showing = -1,
    lonely = 0,
    turn = 0,
    busy: { act: string; t: number; then?: () => void } | null = null;
  const { game } = c,
    mat = c.pos.clone();
  const s = () => stallOf(c);
  const swap = () => {
    const st = s();
    return st && st.swaps[st.now];
  };
  const customer = () => {
    let best: Known | null = null;
    for (const k of c.known) if ((k.bond === 'tolerates' || k.bond === 'curious') && k.who.kind !== 'tatter' && !(k.who instanceof Creature) && k.d < 7 && (!best || k.d < best.d)) best = k;
    return best;
  };
  const clear = () => {
    if (out && out.carriedBy === c) {
      out.carriedBy = null;
      out.gone = true;
    }
    out = null;
    showing = -1;
  };
  const act = (name: string, seconds: number, then?: () => void) => {
    busy = { act: name, t: seconds, then };
    c.play(name, seconds, true);
  };
  c.ended = clear;
  c.slain = clear;
  c.interact = {
    get label() {
      const w = swap(),
        st = s();
      if (w && st) return w.wants.have(game, st.at) ? `Swap: ${w.wants.name} for ${w.gives.name}` : `${c.name} would take ${w.wants.name} for ${w.gives.name}`;
      return hiredBy(c, game.time) ? `Let ${c.name} go home` : `Give ${c.name} ${price()} lint to come with you`;
    },
    radius: 1.9,
    ready() {
      if (c.dead || c.asleep || c.carriedBy || busy) return false;
      const o = opinion(c, game.player);
      if (swap()) return !!out && o > -0.3;
      return !postOf(c) && !s() && (!!hiredBy(c, game.time) || (o > -0.05 && game.player.lint >= price()));
    },
    use(g) {
      const w = swap(),
        st = s();
      if (w && st) return void deal(g);
      if (hiredBy(c, g.time)) {
        hire(c, g.player, 0, g.time);
        return act('bow', 1.4);
      }
      g.player.lint -= price();
      g.save.lint = g.player.lint;
      opine(c, g.player, 0.35);
      hire(c, g.player, 240, g.time);
      c.say('tatter.trade');
      act('nod', 1.2);
    },
  };
  /** Friends are cheaper. */
  const price = () => (opinion(c, game.player) > 0.45 ? 3 : 6);
  const deal = (g: typeof game) => {
    const w = swap()!,
      st = s()!;
    if (!w.wants.have(g, st.at)) {
      c.say('tatter.talk');
      return act('refuse', 1.1);
    }
    w.wants.take(g, mat, c);
    c.say('tatter.trade', 5, 'chatter');
    act('nod', 0.9, () => {
      const e = out;
      out = null;
      showing = -1;
      if (e) {
        // Pushed across the mat with both hands.
        e.carriedBy = null;
        const d = Math.max(0.5, flat(g.player.pos, e.pos));
        e.vel.set(((g.player.pos.x - e.pos.x) / d) * 1.8, 1.6, ((g.player.pos.z - e.pos.z) / d) * 1.8);
      }
      const mine = c.holding();
      if (mine) {
        c.release(0);
        mine.gone = true;
      }
      st.sold++;
      if (w.times === undefined || st.sold >= w.times) {
        st.now++;
        st.sold = 0;
      }
      w.done?.(g);
      act('bow', 1.4);
    });
    opine(c, g.player, 0.14);
  };
  return {
    name: 'keeping shop',
    want() {
      if (busy) return 0.66;
      return s() ? (customer() ? 0.45 : 0.3) : 0;
    },
    run(dt) {
      const st = s();
      if (busy) {
        c.watch(game.player.pos);
        c.play(busy.act);
        if ((busy.t -= dt) > 0) return;
        const { then } = busy;
        busy = null;
        then?.();
        return;
      }
      if (!st) return;
      if (flat(st.at, c.pos) > 0.5) return void c.go(st.at, c.nature.pace.walk * 1.4, 0.3);
      forward(st.yaw, mat).multiplyScalar(0.62).add(st.at);
      const w = swap(),
        k = customer();
      lonely = k ? 0 : lonely + dt;
      if (!w) {
        c.doing = 'sold out, and in no hurry';
        c.watch(k ? k.ghost.pos : mat);
        return c.play(k ? 'idle' : 'warm');
      }
      if (out?.gone) out = null;
      if (k && !out && showing !== st.now) {
        // Out of the hamper and on to the mat.
        showing = st.now;
        c.watch(mat);
        return act('lay', 0.9, () => {
          out = w.gives.make(game, mat.clone());
          out.carriedBy = c;
          out.pos.copy(mat);
          c.say('tatter.talk', 4, 'chatter');
        });
      }
      if (out && lonely > 12) {
        c.watch(mat);
        return act('pick', 0.8, clear);
      }
      if (!k) {
        c.watch(mat);
        c.doing = 'waiting for trade';
        return c.play('warm');
      }
      c.doing = `wants ${w.wants.name} for ${w.gives.name}`;
      turn += dt;
      const cycle = turn % 6.5;
      if (cycle > 3.6) {
        // That. That one. In your hand.
        const thing = game.things.all.find((e) => e.kind === w.wants.what && !e.gone && e !== out && e.pos.distanceTo(c.pos) < 7);
        c.watch(k.ghost.pos);
        c.look = thing?.pos ?? k.ghost.pos;
        c.play('point');
      } else {
        c.watch(k.ghost.pos);
        c.play('offer');
      }
    },
  };
}

/** Hired, or fond: a step behind, on the side away from the wall. */
function follow(c: Creature): Behaviour {
  const whom = () => {
    const h = hiredBy(c, c.game.time);
    if (h) return h.by;
    if (stallOf(c) || postOf(c)) return null;
    const k = foremost(c, 'curious', 12, (o) => !(o.who instanceof Creature));
    return k && k.force > 0.82 ? k.who : null;
  };
  let talk = 6;
  const at = c.pos.clone();
  return {
    name: 'coming along',
    want: () => (whom() ? 0.5 : 0),
    run(dt) {
      const who = whom();
      if (!who) return;
      const ghost = c.senses.ghosts.get(who.id)?.pos ?? who.pos,
        d = flat(ghost, c.pos);
      c.look = ghost;
      at.copy(ghost);
      if (c.go(at, d > 6 ? c.nature.pace.run : clamp(who.vel.length() * 1.1 + (d - 2) * 0.8, 1.2, c.nature.pace.run), 1.9, d > 5 ? 'run' : 'skip') !== 'there') return;
      c.watch(ghost, 0.5);
      if ((talk -= dt) < 0) {
        talk = 7 + c.rand() * 14;
        c.say('tatter.talk', 4, 'chatter');
        c.play('nod', 1, true);
      }
      if (c.over) c.play('idle');
    },
  };
}

/** Tend what grows, pick what is ready, take it home. */
function work(c: Creature): Behaviour {
  let to: V3 | null = null,
    crop: Mushroom | null = null,
    left = 0,
    look = 0;
  const ripe = () => {
    let best: Mushroom | null = null,
      score = 20;
    for (const e of c.game.things.all) {
      if (e.kind !== 'mushroom' || e.gone || e.carriedBy || !(e as Mushroom).rooted || (e as Mushroom).grown < 1) continue;
      if (c.home && !c.home.containsPoint(e.pos)) continue;
      const d = e.pos.distanceTo(c.pos) + (kin(c, 20).some((o) => flat(o.pos, e.pos) < 1) ? 9 : 0);
      if (d < score) {
        score = d;
        best = e as Mushroom;
      }
    }
    return best;
  };
  return {
    name: 'working',
    want() {
      if (stallOf(c) || postOf(c) || c.game.cycle.phase !== 'calm') return 0;
      if (c.holding()) return 0.42;
      if (to || crop) return 0.24;
      if ((look -= 0.2) > 0) return 0;
      look = 3;
      crop = ripe();
      return crop || c.haunts.length ? 0.22 : 0;
    },
    enter() {
      left = 4 + c.rand() * 7;
      if (!crop && c.haunts.length) to = c.haunts[(c.rand() * c.haunts.length) | 0];
    },
    run(dt) {
      const load = c.holding();
      if (load) {
        const at = c.den ?? c.trailhead;
        if (c.go(at, c.nature.pace.walk, 1.1) === 'going') return;
        c.play('lay', 0.9);
        if (c.actTime < 0.4) return;
        c.release(0);
        // Into the hamper, less one bite for the carrier.
        load.gone = true;
        c.feed(0.4, 'mushroom', 0);
        crop = null;
        to = null;
        look = 4 + c.rand() * 6;
        return;
      }
      if (crop && (crop.gone || crop.carriedBy)) crop = null;
      const at = crop?.pos ?? to;
      if (!at) return c.play('idle');
      const went = c.go(at, c.nature.pace.walk, crop ? 0.5 : 0.9);
      if (went === 'lost') {
        crop = to = null;
        look = 5;
        return;
      }
      if (went !== 'there') return;
      c.watch(at);
      if ((left -= dt) > 0) return c.play('work');
      if (crop) {
        c.play('pick', 0.9);
        if (c.actTime < 0.45) return;
        crop.rooted = false;
        const grown = crop;
        c.grab(grown);
        crop = null;
        return;
      }
      to = null;
      look = 2 + c.rand() * 5;
    },
    leave() {
      to = null;
    },
  };
}

/** Somebody has come round the corner. Whatever is known about them is in how it stands up. */
function greet(c: Creature): Behaviour {
  const met = new Map<number, number>();
  let whom: Known | null = null,
    t = 0;
  return {
    name: 'seeing who that is',
    want() {
      if (whom && t < 2.2) return 0.4;
      whom = null;
      if (hiredBy(c, c.game.time)) return 0;
      for (const k of c.known) {
        if (k.who instanceof Creature || !k.ghost.visible || k.d > 8 || k.bond === 'rivals' || k.bond === 'fears') continue;
        const now = c.game.time;
        if ((met.get(k.who.id) ?? -1e9) > now - 70) continue;
        whom = k;
        return 0.4;
      }
      return 0;
    },
    enter() {
      t = 0;
      if (!whom) return;
      met.set(whom.who.id, c.game.time);
      if (opinion(c, whom.who) > 0.3) c.say('tatter.talk', 4, 'chatter');
    },
    run(dt) {
      if (!whom) return;
      t += dt;
      c.watch(whom.ghost.pos);
      const o = opinion(c, whom.who);
      c.play(o > 0.3 ? 'wave' : o < -0.12 ? 'guard' : 'alert');
    },
    leave() {
      t = 9;
    },
  };
}

const tatter: Nature = {
  species: 'tatter',
  body: { radius: 0.22, height: 0.95, step: 0.4, up: 1.2, across: 2.6, drop: 3.5, climb: false, wade: 0.5 },
  hp: 9,
  mass: 14,
  nourish: 0,
  traits: { flammable: 5, soft: true },
  poise: 4,
  daze: 1.1,
  pace: { walk: 1.25, run: 4.2, accel: 26, turn: 10 },
  sight: { range: 16, cone: -0.2 },
  hearing: 1,
  appetite: 260,
  stamina: 420,
  voice: { hurt: 'tatter.hurt', death: 'tatter.death' },
  mind(c) {
    // What the band knows, every one of them knows by and by; and a newcomer has been told already.
    for (const [id, v] of bandOf(c).told) c.opinions.set(id, v);
    let slow = c.rand();
    c.each = (dt) => {
      if ((slow -= dt) > 0) return;
      slow = 1;
      for (const [id, v] of bandOf(c).told) {
        const o = c.opinions.get(id) ?? 0;
        // Its own quarrels keep; hearsay settles in over a minute.
        if (Math.abs(o) < Math.abs(v) || Math.sign(o) !== Math.sign(v)) c.opinions.set(id, o + (v - o) * 0.07);
      }
    };
    c.heard = (n, loud) => {
      if (n.kind !== 'alarm' || !(n.source instanceof Creature) || n.source.species !== 'tatter' || !n.source.target) return;
      const of = n.source.target;
      c.senses.told(of, n.source.senses.ghosts.get(of.id)?.pos ?? of.pos, 0.4 + 0.3 * loud);
      if (regard(c, of).bond === 'fears') c.needs.fear = clamp(c.needs.fear + 0.25 * loud);
    };
    return [
      panic(c),
      shelter(c, { speed: 3.6, resting: 'cower' }),
      flee(c),
      fight(c),
      listen(c),
      gossip(c),
      warn(c),
      trade(c),
      follow(c),
      greet(c),
      work(c),
      sleep(c, { speed: 1.3 }),
      wander(c, {
        speed: 1.15,
        far: 6,
        pause: [2, 7],
        idle: () => {
          if (c.over && c.rand() < 0.004) c.play(c.rand() < 0.5 ? 'dance' : 'warm', 2.4, true);
        },
      }),
    ];
  },
};
export default tatter;
