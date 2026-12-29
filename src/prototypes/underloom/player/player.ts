import * as T from 'three';
import type { Game, Hit, Player } from '../game/types';
import type { Loom } from '../game/game';
import type { Tuned } from '../game/tuning';
import { thing } from '../game/registry';
import { shake } from '../sim/elements';
import { SURFACES } from '../game/surfaces';
import { makeHero } from './hero';
import { RISE } from './hero/acting';
import { makeBars } from './bars';
import { makeCombat } from './combat';
import { makeDeep } from './deep';
import { makeEyes } from './eyes';
import { makeFlight } from './flight';
import { makeHands } from './hands';
import { makeLesson } from './lesson';
import { makeLine } from './line';
import { makeMoves } from './moves';
import { makePins } from './pins';
import { makeToll } from './toll';
import { makeTurn } from './turn';
import { makeTricks } from './tricks';
import { makeUnpick } from './unpick';
import { headOf } from './heads';
import { makeWeather } from './weather';
import { makeWick } from './wick';
import { fitNotions } from '../sim/notions';
import { met } from '../world/need';
import { ahead, damp, DOWN, massOf, STAND, turnTo, UP, type Me } from './me';

/**
 * Ravel. This file holds the state everyone may read and the order things happen in each step:
 * look, hands, line, pins, blows, legs, then the pose. The parts are in the files next to it.
 */
export async function makePlayer(game: Game): Promise<Player> {
  const hero = await makeHero();
  const g = game as Loom;
  const mid = new T.Vector3();
  const p: Player = {
    ...thing('hero', hero.node, ['player']),
    radius: 0.24,
    height: STAND,
    move: 'air',
    moveTime: 0,
    grounded: false,
    groundSurface: 'stone',
    groundNormal: new T.Vector3(0, 1, 0),
    wallNormal: null,
    wish: new T.Vector3(),
    attack: null,
    aiming: false,
    aim: new T.Vector3(),
    lens: false,
    using: null,
    reach: null,
    lock: null,
    line: null,
    pole: null,
    ledge: null,
    carrying: null,
    crouch: false,
    visibility: 1,
    landed: 0,
    hp: 5,
    hpMax: 5,
    thread: 4,
    threadMax: 9,
    pins: 0,
    pinsMax: 0,
    notions: new Map(),
    lint: game.save.lint,
    stitches: new Set(game.save.stitches ?? []),
    has: (need) => met(need, (id) => (id[0] === '#' ? !!game.save.events?.[id] : me.knows(id) || !!game.save.keys?.includes(id) || !!game.save.kit?.crooks.includes(id))),
    lent: false,
    crook: 'plain',
    fumble: null,
    matter: { wet: 0, heat: 0, charge: 0, snared: 0 },
    traits: { flammable: 3 },
    mass: 34,
    seizedBy: null,
    skin: hero.skin,
    hit: (hit) => combat.hurt(hit),
    hurt: (hit) => combat.hurt(hit),
    heal(n) {
      p.hp = Math.min(p.hpMax, p.hp + n);
    },
    place(pos, yaw) {
      p.chute = undefined;
      if (p.seizedBy) combat.free(false);
      me.drop();
      unpick.stop();
      line.release();
      moves.fall();
      p.pos.copy(pos);
      p.vel.set(0, 0, 0);
      p.yaw = yaw;
      p.lain = null;
      p.attack = null;
      p.lock = null;
      p.height = STAND;
      p.crouch = p.sprint = p.deep = false;
      p.stepped = 0;
      me.stun = 0;
      me.regrab = 0;
      me.flung = 0;
      p.turn = null;
      me.peak = pos.y;
      me.safe.pos.copy(pos);
      me.safe.yaw = yaw;
      // Whoever is taken somewhere in the middle of a fall has been fetched already.
      lost = 0;
      open.ago = 9;
      p.astray = false;
      me.to('air');
      hero.node.position.copy(pos);
    },
    shift(m, turn) {
      const { y } = p.pos,
        speed = p.vel.length();
      line.release();
      p.pos.applyMatrix4(m);
      p.vel.transformDirection(m).multiplyScalar(speed);
      p.yaw += turn;
      me.peak += p.pos.y - y;
      open.ago = 9;
      me.safe.pos.copy(p.pos);
      me.safe.yaw = p.yaw;
      hero.node.position.copy(p.pos);
    },
    freeze(on) {
      held = on;
      me.frozen = on || lesson.busy();
      if (on) {
        pins.lower();
        p.mending = 0;
      }
    },
    lie(on) {
      if (on) {
        me.drop();
        p.lain = -1;
        p.attack = null;
        p.vel.set(0, 0, 0);
      } else if ((p.lain ?? 0) < 0) up();
    },
    launch(v) {
      line.release();
      moves.toss(v.y);
      p.vel.copy(v);
    },
    cutLine: () => line.cut(),
    seize: (by, hold) => combat.seize(by, hold),
    letGo: () => combat.free(false),
    update,
    dispose() {
      line.dispose();
      pins.dispose();
      lesson.dispose();
      deep.dispose();
      weather.dispose();
      wick.dispose();
      hero.dispose();
    },
  };
  const me: Me = {
    p,
    g,
    hero,
    t: game.tuning as Tuned,
    view: 0,
    since: { ground: 9, wall: 9, hit: 9, jump: 9, escape: 9, dash: 9 },
    lastWall: new T.Vector3(0, 0, 1),
    ride: null,
    rising: false,
    turns: 0,
    flung: 0,
    airDash: true,
    peak: 0,
    carried: 0,
    stun: 0,
    regrab: 0,
    frozen: false,
    slow: 1,
    safe: { pos: new T.Vector3(), yaw: 0 },
    flow: new T.Vector3(),
    to(move) {
      if (p.move === move) return;
      p.move = move;
      p.moveTime = 0;
    },
    notion: (id) => p.notions.get(id) ?? 0,
    knows: (id) => !!p.lent || p.stitches.has(id),
    fumble(id, to = null) {
      // Once is a try; mashing it shouldn't make a rattle.
      if (p.fumble && p.fumble.t < 0.3) return;
      p.fumble = { id, t: 0, to: to?.clone() ?? null };
      g.sound.play('hero.fumble', p.pos);
      me.noise(2, 'fumble');
    },
    face(yaw, dt, rate = me.t.move.turn) {
      p.yaw += turnTo(p.yaw, yaw) * damp(rate, dt);
    },
    noise(radius, kind) {
      if (me.notion('muffle') && /swing|clink|plunge/.test(kind)) return;
      if (radius > 0.4) g.bus.emit('noise', { at: p.pos.clone(), radius, source: p, kind });
    },
    drop() {
      if (p.carrying) hands.drop();
      pins.lower();
      p.mending = 0;
    },
  };
  let held = false;
  /** Up off the floor: the hat needs a hand, and a shake shows whether all of it is still on. */
  function up() {
    p.lain = 0;
    g.sound.play('step-cloth', p.pos, { gain: 0.8, pitch: 0.8 });
  }
  function rising(dt: number) {
    if (p.lain == null) return;
    if (p.lain < 0) return void (held || up());
    const was = p.lain;
    // While somebody is telling it, it takes its time.
    p.lain += dt * (held ? 0.75 : 1);
    if (was < 0.62 && p.lain >= 0.62) g.sound.play('bell-low', p.pos, { gain: 0.12, pitch: 2.4 });
    if (was < 1 && p.lain >= 1) g.sound.play('step-cloth', p.pos, { gain: 0.6 });
    // In a hurry: the last of it is only standing up straight.
    if (p.lain > RISE || (p.lain > 1.1 && !held && Math.hypot(g.input.move.x, g.input.move.y) > 0.3)) p.lain = null;
  }
  const lesson = makeLesson(me);
  const eyes = makeEyes(me);
  const moves = makeMoves(me, () => ({ bars, combat, deep, line, turn }));
  const turn = makeTurn(me, { combat: () => combat });
  const deep = makeDeep(me);
  const weather = makeWeather(me);
  const bars = makeBars(me, () => moves);
  const pins = makePins(me, { eyes: () => eyes, bars: () => bars, combat: () => combat, tricks: () => tricks });
  const tricks = makeTricks(me, { pins: () => pins, head: () => headOf(p.crook) });
  const toll = makeToll(me, () => pins);
  const wick = makeWick(me);
  const unpick = makeUnpick(me);
  const hands = makeHands(me, () => pins.recallAll());
  const combat = makeCombat(me, {
    wick: () => wick,
    tricks: () => tricks,
    moves: () => moves,
    bars: () => bars,
    hands: () => hands,
    pitch: () => g.rigging?.pitch ?? 0,
  });
  const line = makeLine(me, {
    moves: () => moves,
    bars: () => bars,
    combat: () => combat,
    eyes: () => eyes,
    pins: () => pins,
    hands: () => hands,
  });

  // Everything is lent on the testing floor and in the dream, and handed back.
  g.bus.on('area', ({ id }) => {
    p.lent = id === 'sampler' || id === 'dream';
    fitNotions(g);
    p.pins = p.pinsMax;
  });

  p.flight = makeFlight(me, { line: () => line, moves: () => moves, turn: () => turn });

  let safeWait = 0,
    lost = 0;
  /** Remember good ground to come back to: still, level, wide enough and not about to hurt. Not what one fell on to: that is where one is fetched from. */
  function remember(dt: number) {
    const good = p.move === 'ground' && !lost && !p.astray && !p.deep && !me.ride && p.groundNormal.y > 0.86 && !SURFACES[p.groundSurface].hurt && me.since.hit > 0.8;
    safeWait = good ? safeWait + dt : 0;
    if (safeWait < 0.25) return;
    safeWait = 0;
    for (const [x, z] of [
      [0.55, 0],
      [-0.55, 0],
      [0, 0.55],
      [0, -0.55],
    ]) {
      const h = g.solids.ray(mid.set(p.pos.x + x, p.pos.y + 0.4, p.pos.z + z), DOWN, 0.8);
      if (!h || h.mover || SURFACES[h.surface].hurt) return;
    }
    if (g.solids.harm(mid.copy(p.pos).setY(p.pos.y + 0.3), 1)) return;
    me.safe.pos.copy(p.pos).y += 0.03;
    me.safe.yaw = p.yaw;
  }
  /** Out of the bottom of the world: one stitch, and back to where you last stood. */
  function rescue(dt: number) {
    const below = !p.guest && p.pos.y < g.area.floor;
    if (!below && !p.astray) return;
    if (!lost) {
      line.release();
      void g.ui.fade(back, 0.35);
    }
    lost += dt;
    // Past an edge they go on falling into the dark, but not on to whatever is down there.
    if (below || p.grounded || lost > 0.4) p.vel.set(0, 0, 0);
    if (below) p.pos.y = g.area.floor - 1;
    if (lost > 0.8) back();
  }
  function back() {
    if (!lost) return;
    lost = 0;
    p.astray = false;
    let { pos, yaw } = me.safe;
    // It may have gone: through a door, over an edge, and the door has shut on the room one stood in. Then the nearest door of this one.
    if (!g.solids.ray(mid.copy(pos).setY(pos.y + 0.4), DOWN, 1.2)) {
      const near = Object.values(g.area.spawns).sort((a, b) => a.pos.distanceToSquared(pos) - b.pos.distanceToSquared(pos))[0];
      if (near) ({ pos, yaw } = near);
    }
    const at = pos.clone();
    p.place(at, yaw);
    combat.mercy = 0;
    const hit: Hit = { kind: 'fall', damage: 1, from: null, at, dir: UP.clone(), knock: 0 };
    combat.hurt(hit);
    g.rigging.reset(g);
  }

  /** Where the middle of the body last was in the open, and the feet with it. */
  const open = { mid: new T.Vector3(), feet: new T.Vector3(), ago: 9, shut: -1 };
  function outdoors() {
    open.feet.copy(p.pos);
    open.mid.copy(p.pos).y += STAND / 2;
    open.ago = 0;
  }
  /**
   * Whatever brought it about, nobody ends up inside something solid: whose middle has come through a skin, and is behind it now, is back on the side they came
   * from, without hold of anything, and nothing is lost by it. A skin alone may be a cloth, and there are ways through some of those. Whoever has been put into
   * something (a save, a scene, a wall that is newer than the note) comes out at its nearest side after a moment; who walked into a hollow place may stay.
   */
  function skin(dt: number) {
    const now = mid.copy(p.pos).setY(p.pos.y + STAND / 2);
    // Taken somewhere, and not gone there.
    if (open.ago > 1 || now.distanceToSquared(open.mid) > 9) {
      open.shut = Object.values(g.area.spawns).some((s) => s.pos.distanceToSquared(p.pos) < 2) ? -1 : 0;
      return outdoors();
    }
    if (open.shut >= 0) {
      // Running about in there one is not walled in at every step, but there is still a top over one, seen from below.
      if (g.solids.buried(now)) {
        if ((open.shut += dt) > 0.5) return dig(now.clone());
      } else if (!g.solids.ray(now, UP, 12)?.behind) open.shut = -1;
    }
    // Pulling themselves up over an edge: past its corner, to a place that was looked at before.
    if (p.ledge?.climb) return void (open.ago = 0);
    const through = g.solids.crossed(open.mid, now);
    if (!through || !g.solids.buried(now) || g.solids.buried(open.mid)) return outdoors();
    const held = p.move === 'pole' || p.move === 'ledge' || p.move === 'cling' || p.move === 'swing';
    // It may have been the solid that moved: then it pushes.
    if (through !== 'fixed') through.carry(open.feet);
    const away = open.feet.clone().sub(p.pos).setY(0);
    p.pos.copy(open.feet);
    open.mid.copy(p.pos).y += STAND / 2;
    if (away.lengthSq() > 1e-6) away.normalize();
    if (held) {
      line.release();
      moves.fall();
      p.vel.copy(away).multiplyScalar(2);
      me.regrab = 0.25;
    } else {
      const into = p.vel.dot(away);
      if (into < 0) p.vel.addScaledVector(away, -into);
    }
  }

  function dig(from: T.Vector3) {
    open.shut = 0; // no way yet: again in a moment, from wherever they are by then
    let best = 12;
    const to = new T.Vector3();
    for (let i = 0; i < 16; i++) {
      const dir = ahead((i * Math.PI) / 8, new T.Vector3()),
        h = g.solids.ray(from, dir, best);
      if (!h?.behind) continue;
      const at = from.clone().addScaledVector(dir, h.distance + p.radius + 0.12);
      if (g.solids.buried(at) || !g.solids.fits(at.setY(p.pos.y + 0.05), p.radius, STAND)) continue;
      best = h.distance;
      to.copy(at);
    }
    if (best === 12) {
      // Walls all round it: out at the top.
      const h = g.solids.ray(from, UP, best);
      if (!h?.behind || !g.solids.fits(to.copy(h.point).setY(h.point.y + 0.05), p.radius, STAND) || g.solids.buried(h.point.setY(h.point.y + STAND / 2))) return;
    }
    line.release();
    moves.fall();
    open.shut = -1;
    p.pos.copy(to);
    p.vel.set(0, 0, 0);
    outdoors();
  }

  let square = 0;
  /**
   * Locked on, the camera stands to one side to show both fighters, so "up" is taken from the foe, not the picture:
   * forward always closes in, and left and right always circle. Returns how far to turn the camera's yaw for that.
   */
  function facing(dt: number): number {
    const e = p.aiming ? null : p.lock,
      dx = e ? e.pos.x - p.pos.x : 0,
      dz = e ? e.pos.z - p.pos.z : 0;
    const on = e && Math.hypot(dx, dz) > 0.6;
    square += ((on ? 1 : 0) - square) * damp(10, dt);
    if (!on) return 0;
    const off = turnTo(g.rigging.yaw, Math.atan2(dx, dz));
    // Not while the player has turned the camera right away to look at something else.
    return off * square * (1 - T.MathUtils.smoothstep(Math.abs(off), 1, 1.6));
  }

  function update(dt: number) {
    const i = g.input;
    p.landed = 0;
    p.moveTime += dt;
    open.ago++;
    for (const k in me.since) me.since[k as keyof typeof me.since] += dt;
    me.carried = Math.max(0, me.carried - dt);
    me.stun = Math.max(0, me.stun - dt);
    me.regrab = Math.max(0, me.regrab - dt);
    if (p.fumble && (p.fumble.t += dt) > 0.6) p.fumble = null;
    if (p.scrabble !== undefined && (p.scrabble += dt) > 0.6) p.scrabble = undefined;
    lesson.update(dt);
    rising(dt);
    me.frozen = held || lesson.busy() || p.lain != null;

    /* which way */
    me.view = g.rigging.yaw + facing(dt);
    const { x, y } = i.move,
      up = me.view + g.rigging.stick(x, y),
      sin = Math.sin(up),
      cos = Math.cos(up);
    if (me.frozen || p.move === 'dead' || (p.mending ?? 0) > 0 || p.unpicking) p.wish.set(0, 0, 0);
    else p.wish.set(sin * y - cos * x, 0, cos * y + sin * x);
    p.lens = i.held('lens') && !me.frozen && p.move !== 'dead' && !p.seizedBy;

    if (p.move === 'dead') {
      if (p.hp > 0) me.to(p.grounded ? 'ground' : 'air');
      else moves.limp(dt);
    } else if (p.chute) {
      // Like the bucket, the tray carries the body. Leave the stick and both camera axes live.
      if (p.move !== 'slide') {
        line.release();
        me.drop();
        moves.fall();
        me.to('slide');
      }
      me.peak = p.pos.y;
      if (!p.chute.step(dt)) {
        p.chute = undefined;
        moves.fall();
      }
    } else if (p.seizedBy) {
      eyes.update(dt);
      combat.held(dt);
    } else {
      /* what slows the legs */
      const wading = !p.deep && g.solids.zone('water', mid.copy(p.pos).setY(p.pos.y + 0.2));
      me.slow = wading ? 0.72 : 1;
      if (p.carrying) me.slow *= massOf(p.carrying) > 12 ? 0.75 : 0.92;
      if (p.attack && p.grounded && p.attack.t < p.attack.dur * 0.75) me.slow *= 0.5;
      if (p.lens) me.slow *= 0.6;

      weather.update(dt);
      eyes.update(dt);
      unpick.input(dt);
      if (!p.unpicking) hands.update(dt);
      toll.input(dt);
      wick.input(dt);
      line.input(dt);
      pins.input(dt);
      combat.input(dt);
      p.flight?.input(dt);
      moves.update(dt);
      turn.update(dt);
      combat.update(dt);
      tricks.update(dt);
      skin(dt);
      hands.hold();
      const zone = g.solids.zone('hurt', mid.copy(p.pos).setY(p.pos.y + 0.4));
      if (zone) moves.clear({ kind: 'burn', damage: Math.max(1, Math.round((zone.force ?? 1) * 0.6)), from: null, at: mid.clone(), dir: UP.clone(), knock: 0 });
      if (p.move === 'dash' && p.moveTime < dt * 1.5 && me.notion('wax')) shake(p);
      remember(dt);
    }
    bars.spring(dt);
    deep.breathe(dt);
    rescue(dt);

    hero.skin.light(g.light, mid.copy(p.pos).setY(p.pos.y + 0.8), dt);
    if (p.matter) hero.skin.matter(p.matter);
    hero.update(dt, p, g);
    line.draw();
    pins.draw();
    deep.draw(dt);
    weather.draw(dt);
    turn.draw(dt);
    toll.draw();
    wick.draw(dt);
    unpick.draw(dt);
    tricks.draw(dt);
    lesson.draw(dt);
  }
  return p;
}
