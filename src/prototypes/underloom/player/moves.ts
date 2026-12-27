import * as T from 'three';
import type { Hit, Move, SurfaceName, V3 } from '../game/types';
import type { MoveResult, Mover, RayHit } from '../game/solids';
import { GROUND_Y } from '../game/solids';
import { SURFACES } from '../game/surfaces';
import { refuge } from '../game/footing';
import { chemistry, slowed } from '../sim/elements';
import type { Bars } from './bars';
import type { Combat } from './combat';
import type { Deep } from './deep';
import type { Line } from './line';
import type { Turn } from './turn';
import { ahead, clamp, damp, DOWN, flat, HANG, headingOf, LOW, STAND, toward, turnTo, UP, type Me } from './me';

/** Legs: running, jumping, dashing, sliding, walls, ledges and water. Everything that isn't a bar, the line or a blow. */
export interface Moves {
  update(dt: number): void;
  /** Leave whatever is underfoot or in hand, upward at `up` m/s. */
  leap(kind: 'ground' | 'wall' | 'air' | 'pole' | 'pogo', up: number): void;
  /** Let go and fall. */
  fall(): void;
  /** Give back the air dash and air jumps. */
  refresh(): void;
  /** Thrown off by a drum, a pogo or a line: rises without being cut short. */
  toss(up: number): void;
  /** On something, or in something, that hurts as long as one stays: `hit` once, and thrown clear of it on to the nearest good ground. */
  clear(hit: Hit): void;
  /** Up over the edge right ahead in direction `dir`, off the top of a ladder. */
  over(dir: V3): boolean;
  /** Dead weight. */
  limp(dt: number): void;
}

const STEP = 0.4,
  SLIDE_KEEP = 0.72, // share of a dash carried into a slide
  HOPS = 2, // up a wall with nothing behind it, before it has to be let go
  HOP = 8.4,
  EYE = 0.8; // chest height for feeling walls

const stepSounds: Record<SurfaceName, string> = {
  stone: 'step-stone',
  glass: 'step-stone',
  metal: 'step-metal',
  grate: 'step-metal',
  spikes: 'step-metal',
  wood: 'step-wood',
  cork: 'step-wood',
  cloth: 'step-cloth',
  web: 'step-cloth',
  drum: 'step-cloth',
  earth: 'step-earth',
};

interface Lip {
  lip: V3;
  n: V3;
  mover: Mover | null;
  /** Only room to crouch up there. */
  low: boolean;
}

export function makeMoves(me: Me, parts: () => { bars: Bars; combat: Combat; deep: Deep; line: Line; turn: Turn }): Moves {
  const { p, g } = me;
  const d = new T.Vector3(),
    q = new T.Vector3(),
    q2 = new T.Vector3(),
    was = new T.Vector3(),
    lift = new T.Vector3(),
    way = new T.Vector3();
  const dash = { dir: new T.Vector3(), left: 0, cool: 0 };
  const wall = { n: new T.Vector3(), surface: 'stone' as SurfaceName, mover: null as Mover | null, away: 0, grip: 0, hops: HOPS, from: 0, hopped: new T.Vector3(), across: new T.Vector3(), gone: 9 };
  const edge = { lip: new T.Vector3(), n: new T.Vector3(), from: new T.Vector3(), time: 0.3, away: 0, low: false };
  let stride = 0,
    landedAt = -1,
    falling = 0,
    pressed = 9,
    fresh = false,
    wedged = 0,
    poise = 0,
    slideSpeed = 0,
    stoop = 0,
    lost = 0, // times thrown up again with no good ground in reach
    pricked = false, // it has hurt once already, and they haven't had good ground underfoot since
    cut = 0.45; // speed kept when jump is let go early: more of it off a wall, where a tap should still get you up
  /** Where the floor stopped, for the chalk. */
  const rim = new T.Vector3();
  /** Which way it threw them, m/s. A rim in the way on the first of it only holds them up until they are over it. */
  const thrown = new T.Vector3();

  const ready = () => !me.frozen && me.stun <= 0;
  const land = (s: SurfaceName) => SURFACES[s];
  const quiet = () => 0.6 ** me.notion('felt');
  const wants = (a: 'jump' | 'dash' | 'crouch') => ready() && g.input.buffered(a, me.t.move.buffer);

  function refresh() {
    me.turns = me.knows('bias') ? 1 + me.notion('chalk') : 0;
    me.airDash = true;
    poise = 0.7;
    if (p.move !== 'air' && p.move !== 'cling') wall.hopped.set(0, 0, 0);
    if (p.grounded) wall.hops = HOPS;
  }

  /* ---------- leaving things ---------- */

  function inherit() {
    if (!me.ride) return;
    me.ride.velocityAt(p.pos, lift);
    p.vel.x += lift.x;
    p.vel.z += lift.z;
    p.vel.y += Math.max(0, lift.y);
    me.ride = null;
  }
  function fall() {
    inherit();
    p.grounded = false;
    p.wallNormal = null;
    p.ledge = null;
    p.pole = null;
    me.rising = false;
    falling = 0;
    me.peak = p.pos.y;
    if (me.stun <= 0) me.to('air');
  }
  function leap(kind: 'ground' | 'wall' | 'pole' | 'pogo', up: number) {
    // Catch the first few steps after real contact, including a jump buffered before landing.
    const hop = kind === 'ground' && p.move === 'ground' && g.time - landedAt <= 0.08 && flat(p.vel) >= me.t.move.run - 0.01;
    if (kind === 'pogo') parts().turn.bounced(me.peak - p.pos.y);
    g.input.consume('jump');
    fresh = false;
    const push = me.ride ? Math.max(0, me.ride.velocityAt(p.pos, lift).y) : 0;
    p.vel.y = 0;
    fall();
    p.vel.y = up + push;
    me.rising = kind !== 'pogo';
    cut = kind === 'wall' ? 0.82 : me.t.jump.cut;
    me.since.ground = 9;
    me.since.jump = 0;
    const at = p.pos.clone();
    g.bus.emit('jump', { at, kind });
    g.sound.play(kind === 'pogo' ? 'pogo' : 'jump', at, { pitch: kind === 'wall' ? 1.08 : 1 });
    if (kind !== 'pogo') g.fx.burst('dust', at, { count: 5, speed: 1.2 });
    if (kind === 'ground') {
      me.noise(land(p.groundSurface).loud * 0.6 * quiet(), 'jump');
      // A hop echoes the first leap more softly, even if it kept all the speed.
      const strength = hop ? 0.6 : flat(p.vel) > me.t.move.sprint + 0.01 ? 1 : 0;
      if (strength) {
        me.hero.spring(strength);
        g.sound.play('jump-thread', at, { gain: strength, pitch: hop ? 1.12 : 1 });
      }
    }
  }
  function toss(up: number) {
    if (up > 6) parts().turn.bounced(me.peak - p.pos.y);
    fall();
    p.vel.y = up;
    me.since.ground = 9;
    me.since.jump = 0;
  }

  /* ---------- the floor ---------- */

  function height(low: boolean) {
    if (low) p.height = LOW;
    else if (p.height < STAND && g.solids.fits(p.pos, p.radius, STAND)) p.height = STAND;
    p.crouch = p.height < STAND;
  }
  /** Slide `vel` along what was hit, never faster than the body really went. */
  function clip(r: MoveResult, dt: number) {
    if (r.wall) {
      const into = p.vel.x * r.wall.x + p.vel.z * r.wall.z;
      if (into < 0) {
        const n = r.wall.x * r.wall.x + r.wall.z * r.wall.z || 1;
        p.vel.x -= (r.wall.x * into) / n;
        p.vel.z -= (r.wall.z * into) / n;
        const went = Math.hypot(p.pos.x - was.x, p.pos.z - was.z) / dt,
          goes = flat(p.vel);
        if (goes > went + 1) {
          p.vel.x *= (went + 1) / goes;
          p.vel.z *= (went + 1) / goes;
        }
      }
      if (Math.abs(r.wall.y) < 0.35) {
        me.lastWall.copy(r.wall).setY(0).normalize();
        me.since.wall = 0;
        wall.surface = r.wallSurface;
      }
    }
    if (r.ceiling && p.vel.y > 0) p.vel.y = Math.min(p.vel.y, Math.max(0, (p.pos.y - was.y) / dt));
  }
  function settle(r: MoveResult) {
    p.grounded = true;
    p.groundSurface = r.surface;
    me.ride = r.mover;
    // The true slope under the middle of the body; corners of steps don't count as slopes.
    const c = g.solids.ray(q.copy(p.pos).addScaledVector(UP, 0.25), DOWN, 0.7);
    if (c && c.normal.y > GROUND_Y) p.groundNormal.copy(c.normal);
    else p.groundNormal.set(0, 1, 0);
  }
  function touchdown(r: MoveResult, impact: number) {
    const info = land(r.surface),
      drop = me.peak - p.pos.y,
      at = p.pos.clone(),
      soft = quiet();
    p.landed = impact;
    settle(r);
    if (me.ride) {
      me.ride.velocityAt(p.pos, lift);
      p.vel.x -= lift.x;
      p.vel.z -= lift.z;
    }
    p.vel.y = 0;
    me.rising = false;
    refresh();
    if (me.flung) {
      // Heels in, unless they mean to slide on it.
      const most = g.input.held('crouch') && me.knows('running') ? 17 : me.t.move.sprint,
        was = flat(p.vel);
      if (was > most) p.vel.multiplyScalar(most / was);
      if (was > 11) g.fx.burst('dust', at, { count: 14, dir: q.copy(p.vel).negate().normalize(), speed: 5 });
      me.flung = 0;
    }
    height(g.input.held('crouch') && ready());
    g.bus.emit('land', { at, surface: r.surface, speed: impact });
    me.noise(info.loud * clamp(impact / 13, 0.25, 1.7) * soft * (p.crouch ? 0.5 : 1), 'land');
    if (info.bounce && !p.crouch) {
      // Jump pressed or held on the skin goes half as high again.
      const big = ready() && (g.input.held('jump') || g.input.buffered('jump', me.t.move.buffer));
      g.input.consume('jump');
      toss(info.bounce * (big ? 1.24 : 1));
      g.sound.play('beat', at, { pitch: big ? 0.8 : 1 });
      g.fx.burst('ring', at, { count: 1, size: 1.4 });
      g.bus.emit('jump', { at, kind: 'pogo' });
      return;
    }
    if (info.hurt) return thorn(UP);
    pricked = false;
    if (drop > 13 + 5 * me.notion('felt')) {
      // Dash or slide out of it to keep running.
      if (!wants('dash') && !(g.input.held('crouch') && flat(p.vel) > 4)) {
        me.stun = 0.35;
        me.to('stagger');
        p.vel.multiplyScalar(0.2);
      }
      g.rigging.kick(DOWN, 0.8);
      g.shake(0.6);
      g.sound.play('land-hard', at);
      g.fx.burst('dust', at, { count: 22, speed: 4 });
      return;
    }
    if (impact > 5) landedAt = g.time;
    g.sound.play(impact > 20 ? 'land-hard' : 'land', at, { gain: clamp(impact / 16, 0.2, 1) * soft });
    g.sound.play(stepSounds[r.surface], at);
    if (impact > 5) g.fx.burst('dust', at, { count: Math.round(clamp(impact, 5, 20)), speed: 1.2 + Math.max(0, impact - 8) * 0.28 });
    if (impact > 14) g.rigging.kick(DOWN, 0.55 * T.MathUtils.smoothstep(impact, 12, 26));
    me.to('ground');
  }
  /** Spikes: a stitch lost, and off them. `n`: the way they push. */
  const thorn = (n: V3) => clear({ kind: 'fall', damage: land('spikes').hurt ?? 1, from: null, at: p.pos.clone(), dir: n.clone(), knock: 0 });
  function clear(hit: Hit) {
    // Already on the way.
    if (pricked && !p.grounded && p.vel.y > 2) return;
    if (!pricked) {
      lost = 0;
      p.hurt(hit, g);
    }
    if (p.hp <= 0) return;
    pricked = true;
    const to = refuge(g.solids, p.pos, d.copy(hit.dir).setY(0), { r: p.radius, h: STAND });
    let up = 9.5;
    if (to) {
      // Just as far as that, however long it takes to come down there.
      const far = d.copy(to).sub(p.pos).setY(0).length();
      up += Math.max(0, far - 3) * 0.7;
      const top = (up * up) / (2 * me.t.jump.rise),
        long = up / me.t.jump.rise + Math.sqrt((2 * Math.max(0.1, top + p.pos.y - to.y)) / me.t.jump.fall);
      p.vel.copy(d.multiplyScalar(1 / long));
      // Nobody steers until they are nearly down.
      me.stun = Math.max(me.stun, long * 0.9);
      me.carried = Math.max(me.carried, long);
    } else {
      // Nothing near enough: at least back towards where they came from. And if that doesn't get them off, they are fetched.
      if (++lost > 3) p.astray = true;
      d.copy(me.safe.pos).sub(p.pos).setY(0).normalize().multiplyScalar(6);
      p.vel.set(d.x + hit.dir.x * 3, 0, d.z + hit.dir.z * 3);
    }
    thrown.copy(p.vel).setY(0);
    refresh();
    me.to('stagger');
    toss(up);
  }

  const sprinting = () => g.input.held('dash') && ready() && !p.crouch && !p.attack && !p.aiming && p.wish.lengthSq() > 0.25;
  function ground(dt: number) {
    const t = me.t.move,
      i = g.input;
    refresh();
    me.since.ground = 0;
    if (wants('jump')) {
      if (p.height < STAND) height(false);
      // Straight out of a dash, a jump keeps some of the speed.
      return leap('ground', me.t.jump.speed);
    }
    if (tryDash()) return;
    if (wants('crouch') && flat(p.vel) > t.run * 0.8 && me.knows('running')) return startSlide();
    height(i.held('crouch') && ready());
    p.sprint = sprinting();
    const slick = land(p.groundSurface).slick;
    const top = (p.crouch ? t.crouch : p.sprint ? t.sprint : p.aiming ? t.run * 0.6 : t.run) * me.slow * slowed(p);
    d.copy(p.wish).multiplyScalar(ready() ? top : 0);
    // Up to a stiff wind you lean on it. Past that it carries you off.
    const gale = flat(me.flow);
    shoved((0.3 + (Math.max(0, gale - 9) * 0.8) / (gale || 1)) * (p.crouch ? 0.5 : 1));
    // Boots grip, up to a point.
    if (d.lengthSq() < 0.01 && flat(push) < 1.1) push.set(0, 0, 0);
    p.vel.sub(push);
    const along = d.x * p.vel.x + d.z * p.vel.z;
    let a = d.lengthSq() < 0.01 ? t.brake : along < 0 ? t.accel * 1.5 : flat(p.vel) > d.length() + 0.3 ? 26 : t.accel;
    if (me.stun > 0) a = 18;
    if (slick) a *= d.lengthSq() < 0.01 ? 0.05 : 0.2;
    d.sub(p.vel).setY(0).clampLength(0, a * dt);
    p.vel.x += d.x + push.x;
    p.vel.z += d.z + push.z;
    p.vel.y = 0;
    if (p.lock && !p.sprint) me.face(headingOf(q.copy(p.lock.pos).sub(p.pos)), dt, 14);
    else if (p.aiming) me.face(me.view, dt, 18);
    else if (p.wish.lengthSq() > 0.01 && ready() && !p.attack) me.face(headingOf(p.wish), dt);
    walk(dt);
    if (p.grounded) {
      footsteps(dt);
      if (p.move === 'dash' || p.move === 'slide') return;
      if (me.stun <= 0) me.to('ground');
    }
  }
  /** What the wind takes with it of a body that is only `share` sail. */
  const push = new T.Vector3(),
    CHALK = new T.Color(0xf4f1e6);
  const shoved = (share: number) => push.copy(me.flow).setY(0).multiplyScalar(share);
  /** One step along the floor at the present velocity. */
  function walk(dt: number) {
    const n = p.groundNormal;
    d.set(p.vel.x * dt, 0, p.vel.z * dt);
    d.y = -(n.x * d.x + n.z * d.z) / n.y;
    const expect = p.pos.y + d.y,
      rise = d.y / dt;
    was.copy(p.pos);
    const r = g.solids.move(p.pos, d, p.radius, p.height, { step: STEP, snap: 0.42 });
    clip(r, dt);
    if (r.grounded) {
      const pop = p.pos.y - expect;
      if (Math.abs(pop) > 0.04) p.stepped = clamp((p.stepped ?? 0) + pop, -0.45, 0.45);
      settle(r);
      const s = land(r.surface);
      if (s.hurt) thorn(UP);
      else if (r.wall && land(r.wallSurface).hurt) thorn(r.wall);
      return;
    }
    const surface = p.groundSurface;
    fall();
    p.groundSurface = surface;
    p.vel.y = clamp(rise, 0, 7); // running off the top of a ramp
  }
  function footsteps(dt: number) {
    const sp = flat(p.vel);
    if (sp < 0.6) {
      stride = 0.6;
      return;
    }
    stride += sp * dt;
    const len = p.crouch ? 0.85 : 1.1 + sp * 0.105;
    if (stride < len) return;
    stride %= len;
    const at = p.pos.clone(),
      s = p.groundSurface,
      pace = p.crouch ? 0.18 : sp < 3.6 ? 0.45 : sp > 7.5 ? 1.6 : 1;
    g.bus.emit('step', { at, surface: s, speed: sp });
    g.sound.play(stepSounds[s], at, { gain: clamp(pace, 0.25, 1) * quiet() });
    me.noise(land(s).loud * pace * quiet(), 'step');
    if (sp > 7.5) g.fx.burst('dust', at, { count: 3, speed: 1.2 });
  }

  /* ---------- dash and slide ---------- */

  function tryDash(): boolean {
    if (dash.cool > 0 || !wants('dash') || p.carrying && massOver(12)) return false;
    if (!me.knows('running')) {
      // On foot the same button runs flat out, which needs no teaching.
      g.input.consume('dash');
      if (!p.grounded || p.wish.lengthSq() < 0.04) me.fumble('running');
      return false;
    }
    if (!p.grounded && p.move !== 'cling' && p.move !== 'pole' && !me.airDash) return false;
    if (p.move === 'ground' && g.input.held('crouch') && flat(p.vel) > 2) {
      g.input.consume('dash');
      startSlide();
      return true;
    }
    g.input.consume('dash');
    const c = me.t.dash;
    if (p.wish.lengthSq() > 0.04) dash.dir.copy(p.wish).normalize();
    else ahead(p.lock ? p.yaw + Math.PI : p.yaw, dash.dir);
    // Off a wall or a perch, never into it.
    if (p.wallNormal && dash.dir.dot(p.wallNormal) < 0.2) dash.dir.copy(p.wallNormal).setY(0).normalize();
    const airborne = !p.grounded;
    if (airborne) me.airDash = false;
    if (p.move !== 'ground') fall();
    p.grounded = !airborne;
    dash.left = c.time * (1 + 0.18 * me.notion('wax'));
    dash.cool = c.cool;
    me.since.dash = 0;
    me.rising = false;
    p.vel.copy(dash.dir).multiplyScalar(c.speed);
    if (!p.lock) p.yaw = headingOf(dash.dir);
    me.to('dash');
    const at = p.pos.clone();
    g.bus.emit('dash', { at, dir: dash.dir.clone() });
    g.sound.play('dash', at);
    g.fx.burst('dust', at, { count: 8, dir: dash.dir.clone().negate(), speed: 3 });
    me.noise(5 * quiet(), 'dash');
    return true;
  }
  const massOver = (kg: number) => (p.carrying?.mass ?? 5) > kg;
  function dashing(dt: number) {
    if (wants('jump')) {
      const late = p.grounded || me.since.ground < me.t.move.coyote;
      const near = !late && touching();
      if (!late && !near && me.turns > 0) return turnAbout();
      if (late || near) {
        p.vel.setLength(me.t.move.sprint * 1.14);
        return near ? wallJump(near) : leap('ground', me.t.jump.speed);
      }
    }
    if (p.grounded && wants('crouch')) return startSlide();
    p.vel.x = dash.dir.x * me.t.dash.speed;
    p.vel.z = dash.dir.z * me.t.dash.speed;
    if (p.grounded) {
      walk(dt);
      if (p.move === 'air') me.to('dash');
    } else {
      p.vel.y = 0;
      was.copy(p.pos);
      d.copy(p.vel).multiplyScalar(dt);
      const r = g.solids.move(p.pos, d, p.radius, p.height, { step: STEP });
      clip(r, dt);
      if (r.grounded) touchdown(r, 0);
      if (p.move === 'ground') me.to('dash');
      if (r.wall && Math.abs(r.wall.y) < 0.35 && p.wish.dot(r.wall) < -0.3 && (tryLedge() || tryCling())) return;
    }
    if (p.move !== 'dash') return;
    dash.left -= dt;
    if (dash.left > 1e-4 && flat(p.vel) > 4) return;
    const keep = Math.min(flat(p.vel), g.input.held('dash') && p.wish.lengthSq() > 0.25 ? me.t.move.sprint : me.t.move.run);
    if (flat(p.vel) > 0.1) p.vel.setLength(keep);
    if (p.wish.lengthSq() < 0.04) p.vel.multiplyScalar(0.45);
    me.peak = p.pos.y;
    falling = 0;
    me.to(p.grounded ? 'ground' : 'air');
  }

  function startSlide() {
    g.input.consume('crouch');
    if (flat(p.vel) > 0.5) way.copy(p.vel).setY(0).normalize();
    else ahead(p.yaw, way);
    slideSpeed = Math.max(flat(p.vel) * (p.move === 'dash' ? SLIDE_KEEP : 1), me.t.dash.slide);
    p.grounded = true;
    p.sprint = false;
    height(true);
    me.to('slide');
    g.sound.play('slide', p.pos);
    me.noise(land(p.groundSurface).loud * 0.8 * quiet(), 'slide');
  }
  function sliding(dt: number) {
    me.since.ground = 0;
    refresh();
    if (wants('jump')) {
      height(false);
      if (p.height === STAND) {
        // Keep downhill speed, but don't add the little kick on top of a full dash-slide.
        const kick = Math.min(Math.max(slideSpeed, me.t.dash.slide), me.t.dash.speed * SLIDE_KEEP) + 0.8;
        p.vel.copy(way).multiplyScalar(Math.max(slideSpeed, kick));
        return leap('ground', me.t.jump.speed * 0.96);
      }
    }
    if (p.height === STAND && tryDash()) return;
    // Steer a little, slope pulls, floor drags.
    if (p.wish.lengthSq() > 0.04) {
      const turn = turnTo(headingOf(way), headingOf(p.wish));
      way.applyAxisAngle(UP, clamp(turn, -1.6 * dt, 1.6 * dt));
    }
    const n = p.groundNormal,
      down = n.x * way.x + n.z * way.z;
    const drag = me.notion('soap') ? 0.6 : land(p.groundSurface).slick ? 1.5 : (me.t.dash.slide - 4.5) / me.t.dash.slideTime;
    slideSpeed = Math.min(20, slideSpeed + down * 34 * dt - (down > 0.12 ? drag * 0.25 : drag) * dt);
    p.vel.set(way.x * slideSpeed, 0, way.z * slideSpeed);
    walk(dt);
    slideSpeed = Math.min(slideSpeed, flat(p.vel));
    p.yaw = headingOf(way);
    if (p.move !== 'slide') return void (p.move === 'air' && height(false));
    if (Math.random() < dt * 24) g.fx.burst('dust', p.pos, { count: 2, speed: 1.4 });
    if (slideSpeed < 4.5 || (p.moveTime > 0.22 && !g.input.held('crouch'))) {
      height(g.input.held('crouch'));
      me.to('ground');
    }
  }

  /* ---------- the air ---------- */

  /** Jump held while falling, with a hat that is still only a hat: it has to be held on. */
  function holdHat() {
    if (p.fumble?.id === 'bell') p.fumble.t = Math.min(p.fumble.t, 0.3);
    else me.fumble('bell');
  }
  const below = (far: number) => g.solids.ray(q.copy(p.pos).addScaledVector(UP, 0.1), DOWN, far + 0.1);
  function gliding(): boolean {
    // There the same key has hold of something better.
    if (p.flight?.on) return false;
    // The button does up the chin strap, and leaves a hand free.
    if (!g.input.held('jump') || !ready() || ((p.attack || p.aiming) && !me.notion('button'))) return false;
    if (p.move === 'glide') return true;
    if (p.vel.y > -0.5 && !g.solids.zone('updraft', p.pos) && me.flow.y < 2) return false;
    // A fresh press opens the bell at once; a jump still held from the ground only after a real fall.
    if (fresh ? pressed < me.t.move.buffer : falling < 0.3) return false;
    if (below(Math.max(0.9, -p.vel.y * 0.16))) return false;
    if (me.knows('bell')) return true;
    holdHat();
    return false;
  }
  function turnAbout() {
    g.input.consume('jump');
    fresh = false;
    falling = stoop = 0;
    me.turns--;
    parts().turn.begin();
  }
  function aloft(dt: number) {
    if (parts().turn.hang(dt)) return;
    const t = me.t,
      i = g.input;
    if (wants('jump')) {
      if (me.since.ground < (me.notion('chalk') && p.vel.y === 0 ? 0.55 : t.move.coyote) && me.since.jump > 0.2) return leap('ground', t.jump.speed);
      const n = touching();
      if (n) return wallJump(n);
      // This close to the floor they mean the jump after. After a long fall the last moment is the best one, so it is a short moment.
      if (me.turns > 0 && !below(parts().turn.fallen() > 5 ? 0.9 : Math.max(0.25, -p.vel.y * t.move.buffer))) return turnAbout();
      // The coat goes round and the hero doesn't.
      if (p.vel.y > 0 && !me.knows('bias') && i.pressed('jump')) me.fumble('bias');
    }
    if (tryDash()) return;

    /* up and down */
    const draught = g.solids.zone('updraft', q.copy(p.pos).addScaledVector(UP, EYE)),
      rise = draught?.force ?? 0;
    const glide = gliding();
    if (glide && p.move !== 'glide') {
      me.to('glide');
      g.sound.play('glide-open', p.pos);
    } else if (!glide && p.move === 'glide') me.to('air');
    const vy = p.vel.y;
    let dy: number;
    if (glide) {
      // Air going past holds you up; air going up takes you with it.
      const sink = -t.jump.glide * 0.8 ** me.notion('button') + Math.min(t.jump.glide * 1.1, flat(me.flow) * 0.24) + me.flow.y * 0.95;
      const diving = !!me.notion('kitetail') && i.held('crouch') && ready();
      if (diving) {
        // Nose down. What is lost in height is kept in hand.
        stoop = Math.min(1, stoop + dt * 1.6);
        p.vel.y += (-17 - p.vel.y) * damp(4, dt);
        ahead(p.yaw, q2);
        const on = p.vel.x * q2.x + p.vel.z * q2.z;
        p.vel.addScaledVector(q2, Math.max(0, 14 - on) * damp(2.2, dt));
      } else if (stoop > 0) {
        p.vel.y = Math.min(14.5, -p.vel.y * 0.85 * (0.4 + 0.6 * stoop));
        stoop = 0;
        g.sound.play('glide-open', p.pos, { pitch: 1.25 });
        g.fx.burst('ring', p.pos.clone(), { count: 1, size: 0.8 });
      } else if (rise) p.vel.y = Math.min(p.vel.y < 0 ? p.vel.y + rise * 2.4 * dt : p.vel.y + rise * dt, Math.min(10, rise * 0.6));
      else p.vel.y += (sink - p.vel.y) * damp(p.vel.y > 1 && me.notion('kitetail') ? 1.6 : 9, dt);
      dy = ((vy + p.vel.y) / 2) * dt;
      me.peak = p.pos.y;
      falling = 0;
    } else {
      if (me.rising && vy > 0 && !i.held('jump')) {
        me.rising = false;
        p.vel.y *= cut;
      }
      // Thrown on the bias, down is as gentle as up: one long even arc.
      let a = p.flight?.on ? p.flight.weight : p.vel.y > 0 || me.flung ? t.jump.rise : t.jump.fall;
      if (Math.abs(p.vel.y) < 2 && i.held('jump') && me.since.jump < 1) a *= t.jump.hang;
      if (me.since.ground < t.move.coyote && me.since.jump > 0.2) a *= 0.25;
      // Drawn on the air with the chalk, and it holds for as long as you don't look down.
      if (me.notion('chalk') && me.since.jump > 0.5 && me.since.ground < 0.5 && flat(p.vel) > 2.5 && !i.held('crouch') && me.regrab <= 0) {
        a = 0;
        p.vel.y = 0;
        falling = 0;
        const { strokes } = chemistry(g);
        strokes.line(rim, q.copy(p.pos), 0.16, 'thread', 0, CHALK, 0.9 * (1 - me.since.ground), 0.1);
        if (Math.random() < dt * 30) g.fx.burst('dust', p.pos, { count: 1, color: 0xe9e6da, size: 0.5, speed: 0.5 });
      }
      a -= rise * 0.5 + Math.max(0, me.flow.y);
      dy = p.vel.y * dt - 0.5 * a * dt * dt;
      p.vel.y = Math.max(p.vel.y - a * dt, -t.jump.max);
      // Drawing back a pin in the air holds you there for a breath.
      if (p.aiming && p.vel.y < -2 && poise > 0) {
        poise -= dt;
        p.vel.y = toward(p.vel.y, -2, 160 * dt);
        dy = p.vel.y * dt;
      }
      falling = p.vel.y < 0 ? falling + dt : 0;
    }
    me.peak = Math.max(me.peak, p.pos.y);

    /* sideways */
    steer(dt, glide);
    if (pricked && p.vel.y > 0) p.vel.set(thrown.x, p.vel.y, thrown.z);

    was.copy(p.pos);
    d.set(p.vel.x * dt, dy, p.vel.z * dt);
    const r = g.solids.move(p.pos, d, p.radius, p.height, { step: p.vel.y < 1 ? STEP : 0 });
    const impact = -p.vel.y;
    clip(r, dt);
    height(p.height < STAND && !g.solids.fits(p.pos, p.radius, STAND));
    if (r.wall && land(r.wallSurface).hurt) return thorn(q2.copy(r.wall));
    if (r.grounded && p.vel.y <= 0) return touchdown(r, impact);
    // Stuck in a crack: call it ground.
    wedged = impact > 3 && was.distanceTo(p.pos) < 0.2 * dt ? wedged + dt : 0;
    if (wedged > 0.12) return touchdown(r, 0);
    if (p.lock && !p.attack) me.face(headingOf(q.copy(p.lock.pos).sub(p.pos)), dt, 10);
    else if (p.aiming) me.face(me.view, dt, 18);
    else if (p.wish.lengthSq() > 0.04 && ready() && me.carried <= 0 && !p.attack) me.face(headingOf(p.wish), dt, t.move.turn * 0.6);
    if (inWater()) return enterWater();
    if (!ready() || me.regrab > 0 || p.move === 'plunge') return;
    if (p.vel.y < 2.5 && tryLedge()) return;
    if (!p.carrying && !p.aiming && (parts().bars.take(was) || (p.vel.y < 1.5 && !g.input.held('crouch') && tryCling()))) return;
  }
  function steer(dt: number, glide: boolean) {
    const t = me.t.move;
    if (!g.input.held('dash')) p.sprint = false;
    // Everything below is about the air you are in, and the air may be going somewhere.
    shoved(glide ? 1 : 0.5);
    p.vel.sub(push);
    const cap = glide ? t.run * 1.2 : p.sprint ? t.sprint : p.aiming ? t.run * 0.7 : t.run;
    const w = ready() ? p.wish.length() : 0,
      sp = flat(p.vel);
    let a = t.airAccel * (glide ? 0.8 : 1);
    if (w > 0.05) {
      // What a turn has thrown carries further, though not for long under the hat.
      const drag = me.flung ? (glide ? 10 : 1) : t.overrun,
        top = sp > cap ? Math.max(cap, sp - drag * dt) : cap;
      d.copy(p.wish).multiplyScalar(top);
      if (d.x * p.vel.x + d.z * p.vel.z < 0) a *= 1.35;
    } else {
      // Nobody stops in the air of the opening, unless they pull back.
      if (p.flight?.on && me.flung) d.set(p.vel.x, 0, p.vel.z);
      else d.set(0, 0, 0);
      a *= 0.45;
    }
    if (me.carried > 0) a *= 0.12;
    if (me.stun > 0) a *= 0.2;
    d.x -= p.vel.x;
    d.z -= p.vel.z;
    d.setY(0).clampLength(0, a * dt);
    p.vel.x += d.x + push.x;
    p.vel.z += d.z + push.z;
  }

  /** A plunge in progress: combat steers it, this carries it down. */
  function plunging(dt: number) {
    parts().combat.dive(dt);
    if (p.move !== 'plunge') return;
    if (p.attack!.t < p.attack!.hitAt) p.vel.y -= 14 * dt;
    was.copy(p.pos);
    const r = g.solids.move(p.pos, d.copy(p.vel).multiplyScalar(dt), p.radius, p.height, {}),
      impact = -p.vel.y;
    clip(r, dt);
    if ((r.grounded && land(r.surface).hurt) || (r.wall && land(r.wallSurface).hurt)) {
      // The Crook meets the spikes first.
      g.sound.play('clink', p.pos);
      g.fx.burst('clink', p.pos, { count: 8 });
      return parts().combat.bounce(0.95);
    }
    if (r.grounded && p.vel.y <= 0) {
      if (!land(r.surface).bounce) parts().combat.slam();
      p.attack = null;
      return touchdown(r, impact);
    }
    if (inWater()) {
      p.attack = null;
      enterWater();
    }
  }
  function limp(dt: number) {
    p.wish.set(0, 0, 0);
    p.vel.y -= me.t.jump.fall * 0.7 * dt;
    was.copy(p.pos);
    const r = g.solids.move(p.pos, d.copy(p.vel).multiplyScalar(dt), p.radius, LOW, { snap: p.grounded ? 0.3 : 0 });
    p.grounded = r.grounded;
    if (!r.grounded) return;
    p.vel.y = 0;
    p.vel.multiplyScalar(Math.exp(-7 * dt));
  }

  /* ---------- walls ---------- */

  /** Inside something solid, where every face is the back of one: nothing to hold on to. */
  const walled = () => g.solids.buried(q.copy(p.pos).addScaledVector(UP, STAND / 2));
  /** A real wall that way: both chest and shins touch it. */
  function feel(dir: V3, far: number): RayHit | null {
    const h = g.solids.ray(q.copy(p.pos).addScaledVector(UP, EYE), dir, p.radius + far);
    if (!h || Math.abs(h.normal.y) > 0.35) return null;
    const s = g.solids.ray(q.copy(p.pos).addScaledVector(UP, 0.3), dir, p.radius + far + 0.12);
    return s && Math.abs(s.normal.y) < 0.35 && !(h.behind && walled()) ? h : null;
  }
  /** Can this be held? Webs and lattices by anybody; a plain wall once you know how. */
  const holds = (s: SurfaceName) => !land(s).slick && (!!land(s).climb || me.knows('ladder'));
  /** Normal of a wall that can be jumped off right now. */
  function touching(): V3 | null {
    if (me.since.wall < 0.15 && holds(wall.surface)) return me.lastWall;
    for (const dir of [p.wish, p.vel]) {
      if (flat(dir) < 0.3) continue;
      const h = feel(q2.copy(dir).setY(0).normalize(), 0.22);
      if (h && holds(h.surface)) return me.lastWall.copy(h.normal).setY(0).normalize();
      if (h && !land(h.surface).slick && g.input.pressed('jump')) me.fumble('ladder', h.point);
    }
    return null;
  }
  function wallJump(n: V3) {
    const t = me.t.jump,
      k = n.clone(),
      into = p.wish.dot(k);
    p.vel.set(k.x * t.wall + (p.wish.x - k.x * into) * 4.5, 0, k.z * t.wall + (p.wish.z - k.z * into) * 4.5);
    leap('wall', t.wallUp);
    p.yaw = headingOf(p.vel);
    wall.across.copy(k);
    wall.gone = 0;
    me.carried = 0.16;
    me.since.wall = 9;
    me.airDash = true;
    me.noise(4 * quiet(), 'jump');
  }
  function tryCling(): boolean {
    let h = p.wish.lengthSq() < 0.09 ? null : feel(q2.copy(p.wish).normalize(), 0.12);
    if (h && h.normal.dot(p.wish) > -0.35 * p.wish.length()) h = null;
    // Thrown from one wall at another: the hands take that by themselves, unless the stick is pulling back.
    if (!h && wall.gone < 1.1 && p.wish.dot(wall.across) > -0.35 && (h = feel(wall.across, 0.12)) && h.normal.dot(wall.across) > -0.6) h = null;
    if (!h || !holds(h.surface)) return false;
    if (below(0.45)) return false;
    wall.n.copy(h.normal);
    wall.surface = h.surface;
    wall.mover = h.mover;
    wall.away = 0;
    wall.grip = p.vel.y < -12 ? 0 : 0.32;
    me.ride = h.mover;
    p.vel.set(0, Math.min(0, p.vel.y), 0);
    p.wallNormal = wall.n;
    p.grounded = false;
    me.rising = false;
    refresh();
    // Another wall, another two. The same one again is the same one.
    if (wall.hopped.dot(h.normal) < 0.5) wall.hops = HOPS;
    me.to('cling');
    g.sound.play('cling', p.pos);
    g.fx.burst('dust', h.point, { count: 4, speed: 1 });
    return true;
  }
  function clinging(dt: number) {
    const t = me.t;
    if (me.ride) {
      way.copy(wall.n).applyAxisAngle(UP, me.ride.yawStep());
      wall.n.copy(way);
    }
    me.peak = p.pos.y;
    // Leaning into a plain wall, a jump goes up it, one after the other however fast they press. Leaning any other way, or out of hops, off it.
    const upward = wall.hops > 0 && !land(wall.surface).climb && -p.wish.dot(wall.n) > 0.5;
    // They press before they turn the stick, so a turn just after a hop was a jump across all along.
    if ((p.scrabble ?? 9) < 0.34 && p.wish.dot(wall.n) > 0.3) {
      wall.hops++;
      const got = Math.max(0, p.pos.y - wall.from);
      wallJump(q2.copy(wall.n).setY(0).normalize());
      // No higher than if they had gone at once.
      p.vel.y = Math.sqrt(Math.max(30, t.jump.wallUp ** 2 - 2 * t.jump.rise * got));
      return;
    }
    if (wants('jump') && !upward && ((p.scrabble ?? 9) > 0.25 || -p.wish.dot(wall.n) < 0.5)) return wallJump(q2.copy(wall.n).setY(0).normalize());
    if (upward && wants('jump') && p.vel.y < 1.5) {
      g.input.consume('jump');
      wall.hops--;
      wall.hopped.copy(wall.n);
      wall.from = p.pos.y;
      wall.grip = 0.3;
      p.vel.set(0, HOP, 0);
      p.scrabble = 0;
      g.bus.emit('jump', { at: p.pos.clone(), kind: 'pole' });
      g.sound.play('jump', p.pos, { pitch: 1.25, gain: 0.6 });
      g.sound.play(stepSounds[wall.surface], p.pos);
      g.fx.burst('dust', q.copy(p.pos).addScaledVector(wall.n, -p.radius).clone(), { count: 5, speed: 1.4 });
      me.noise(land(wall.surface).loud * 0.5 * quiet(), 'jump');
    }
    if (tryDash()) return;
    if (wants('crouch') || !ready()) {
      g.input.consume('crouch');
      me.regrab = 0.35;
      return fall();
    }
    const h = feel(q2.copy(wall.n).negate().setY(0).normalize(), 0.3);
    if (!h || !holds(h.surface)) {
      if (!tryLedge()) {
        const up = p.vel.y;
        fall();
        p.vel.y = clamp(up * 1.6, -9, 5);
      }
      return;
    }
    wall.n.copy(h.normal);
    wall.surface = h.surface;
    me.ride = wall.mover = h.mover;
    me.lastWall.copy(h.normal).setY(0).normalize();
    me.since.wall = 0;
    const n = me.lastWall,
      into = -p.wish.dot(n);
    wall.away = into < -0.35 ? wall.away + dt : 0;
    if (wall.away > 0.13) {
      p.vel.copy(p.wish).multiplyScalar(2);
      return fall();
    }
    const sideX = p.wish.x + n.x * into,
      sideZ = p.wish.z + n.z * into;
    if (land(wall.surface).climb) {
      const up = Math.abs(into) > 0.15 ? into * t.move.climb : 0;
      d.set(sideX * t.move.climb * 0.8, up, sideZ * t.move.climb * 0.8);
      p.vel.lerp(d, damp(18, dt));
      stride += p.vel.length() * dt;
      if (stride > 0.8) {
        stride = 0;
        g.sound.play(stepSounds[wall.surface], p.pos, { gain: 0.4 });
      }
    } else {
      if (p.vel.y <= 0) wall.grip -= dt;
      const to = wall.grip > 0 ? 0 : -t.jump.skid * (into > 0.2 ? 1 : 1.5);
      p.vel.y = toward(p.vel.y, to, (p.vel.y < to ? 90 : p.vel.y > 0 ? 38 : 14) * dt);
      p.vel.x = sideX * 0.8;
      p.vel.z = sideZ * 0.8;
      if (p.vel.y < -1 && Math.random() < dt * 14) g.fx.burst('dust', h.point, { count: 1, speed: 0.6 });
    }
    d.copy(p.vel).multiplyScalar(dt);
    // Keep the shoulder on the wall round gentle corners.
    d.addScaledVector(n, clamp(p.radius + 0.015 - h.distance * -h.normal.dot(q2), -0.05, 0.05));
    was.copy(p.pos);
    const r = g.solids.move(p.pos, d, p.radius, p.height, {});
    if (!me.knows('ladder')) {
      // Climbing a web: stop at its edge, don't crawl off it onto bare wall.
      const next = feel(q2.copy(n).negate(), 0.3);
      if (next && !holds(next.surface)) {
        p.pos.copy(was);
        p.vel.set(0, 0, 0);
      }
    }
    me.face(headingOf(n) + Math.PI, dt, 20);
    p.wallNormal = wall.n;
    if (r.grounded && p.vel.y <= 0) {
      p.wallNormal = null;
      return touchdown(r, -p.vel.y);
    }
    if (into > 0.2 && tryLedge()) return;
    if (inWater()) enterWater();
  }

  /* ---------- ledges ---------- */

  /** An edge within reach of the hands, in direction `dir`. */
  function findLip(dir: V3, lo: number, hi: number, reach = 0.34): Lip | null {
    const s = g.solids;
    for (const out of reach > 0.5 ? [0.12, 0.45, reach] : [0.12, reach]) {
      const o = q.copy(p.pos).addScaledVector(dir, p.radius + out);
      o.y = p.pos.y + hi + 0.02;
      const top = s.ray(o, DOWN, hi - lo);
      if (!top || top.normal.y < 0.75) continue;
      // Looked for from inside something overhead, its underside is no edge.
      if (top.behind && s.buried(o)) continue;
      const y = top.point.y;
      // The way to it is open above the edge...
      if (s.ray(q2.set(p.pos.x, y + 0.12, p.pos.z), dir, p.radius + out)) continue;
      if (s.ray(q2.set(p.pos.x, p.pos.y + p.height * 0.7, p.pos.z), UP, Math.max(0.05, y + 0.1 - p.pos.y - p.height * 0.7))) continue;
      // ...and there is a face under it.
      const face = s.ray(q2.set(p.pos.x, y - 0.05, p.pos.z), dir, p.radius + out + 0.1);
      if (face?.behind && walled()) return null;
      const n = new T.Vector3();
      if (face) n.copy(face.normal).setY(0).normalize();
      else n.copy(dir).negate();
      if (n.dot(dir) > -0.4) return null;
      const lip = new T.Vector3(p.pos.x, y, p.pos.z).addScaledVector(dir, face ? face.distance : p.radius + out - 0.05);
      q2.copy(lip).addScaledVector(n, -p.radius - 0.08).y += 0.03;
      const tall = s.fits(q2, p.radius, STAND);
      if (!tall && !s.fits(q2, p.radius, LOW)) return null;
      // A post or a wall thicker than a body has room inside it. Nobody is pulled through its face to get there.
      const over = q2.sub(p.pos).setY(0),
        far = over.length();
      if (far > 0.01 && s.ray(q.copy(p.pos).setY(y + 0.12), over.divideScalar(far), far)) return null;
      return { lip, n, mover: top.mover, low: !tall };
    }
    return null;
  }
  function tryLedge(): boolean {
    if (me.regrab > 0 || g.input.held('crouch') || p.aiming) return false;
    const pushing = p.wish.lengthSq() > 0.09;
    if (pushing) way.copy(p.wish).normalize();
    else if (flat(p.vel) > 1) way.copy(p.vel).setY(0).normalize();
    else return false;
    const f = findLip(way, 0.3, HANG + 0.12);
    if (!f || (f.lip.y - p.pos.y < 0.75 && !pushing)) return false;
    // One would hang inside something: an edge that sticks out of a heap, or a shelf let into a post.
    if (f.lip.y - p.pos.y >= 0.95 && !walled() && g.solids.buried(q.copy(f.lip).addScaledVector(f.n, p.radius + 0.02).addScaledVector(UP, STAND / 2 - HANG))) return false;
    take(f);
    return true;
  }
  function take(f: Lip) {
    const h = f.lip.y - p.pos.y;
    edge.lip.copy(f.lip);
    edge.n.copy(f.n);
    edge.low = f.low;
    edge.away = 0;
    me.ride = f.mover;
    p.vel.set(0, 0, 0);
    p.grounded = false;
    p.wallNormal = edge.n;
    p.yaw = headingOf(f.n) + Math.PI;
    p.ledge = { lip: edge.lip, climb: 0 };
    p.sprint = false;
    me.rising = false;
    me.peak = p.pos.y;
    refresh();
    me.to('ledge');
    g.sound.play('grab', f.lip);
    // Low enough to vault without stopping.
    if (h < 0.95) pull(0.2);
  }
  function over(dir: V3): boolean {
    const f = findLip(dir, 0.35, 1.4, 0.8);
    if (!f) return false;
    take(f);
    if (!p.ledge!.climb) pull(0.42);
    return true;
  }
  function pull(time: number) {
    edge.time = time;
    edge.from.copy(p.pos);
    p.ledge!.climb = 1e-3;
    g.input.consume('jump');
    me.noise(3 * quiet(), 'climb');
  }
  function hanging(dt: number) {
    const L = p.ledge!;
    if (me.ride) {
      me.ride.carry(edge.lip);
      me.ride.carry(edge.from);
      edge.n.applyAxisAngle(UP, me.ride.yawStep());
    }
    const n = edge.n,
      into = -p.wish.dot(n);
    if (L.climb > 0) {
      L.climb = Math.min(1, L.climb + dt / edge.time);
      const k = L.climb,
        up = 1 - (1 - Math.min(1, k / 0.68)) ** 2,
        over = T.MathUtils.smoothstep(k, 0.4, 1);
      q.copy(edge.lip).addScaledVector(n, -p.radius - 0.08);
      p.pos.set(
        edge.from.x + (q.x - edge.from.x) * over,
        edge.from.y + (edge.lip.y + 0.01 - edge.from.y) * up,
        edge.from.z + (q.z - edge.from.z) * over,
      );
      if (k < 1) return;
      if (edge.low) height(true);
      p.ledge = null;
      p.wallNormal = null;
      p.grounded = true;
      me.since.ground = 0;
      p.sprint = sprinting() && !g.input.held('crouch');
      p.vel.copy(p.wish).multiplyScalar(p.sprint ? me.t.move.sprint * me.slow * slowed(p) : me.t.move.run * 0.8);
      me.to('ground');
      return;
    }
    // Settle into the hang.
    q.copy(edge.lip).addScaledVector(n, p.radius + 0.02).y -= HANG;
    p.pos.lerp(q, damp(28, dt));
    if (!ready()) return;
    if (wants('jump') && into < -0.3) return wallJump(q2.copy(n));
    if ((into > 0.35 && p.moveTime > 0.09) || wants('jump')) return pull(0.3);
    if (wants('crouch')) {
      g.input.consume('crouch');
      me.regrab = 0.4;
      return fall();
    }
    edge.away = into < -0.5 ? edge.away + dt : 0;
    if (edge.away > 0.16) {
      me.regrab = 0.3;
      p.vel.copy(p.wish).multiplyScalar(2.5);
      return fall();
    }
    // Hand over hand.
    const x = p.wish.x + n.x * into,
      z = p.wish.z + n.z * into;
    if (Math.hypot(x, z) > 0.3) {
      was.copy(p.pos);
      p.pos.x += x * 1.9 * dt;
      p.pos.z += z * 1.9 * dt;
      const f = findLip(way.copy(n).negate(), HANG - 0.3, HANG + 0.3);
      if (f && g.solids.fits(p.pos, p.radius * 0.9, p.height)) {
        edge.lip.copy(f.lip);
        edge.n.copy(f.n);
        edge.low = f.low;
        me.face(headingOf(f.n) + Math.PI, dt, 14);
      } else p.pos.copy(was);
    }
  }

  /* ---------- water ---------- */

  /** Deep enough to swim. A swimmer stays one in water that wouldn't yet lift a walker. */
  const inWater = () => {
    const z = g.solids.zone('water', q.copy(p.pos).addScaledVector(UP, 0.55));
    return z && z.box.max.y - p.pos.y > (p.move === 'swim' ? 0.58 : 1.02) ? z : null;
  };
  function enterWater() {
    if (me.since.jump < 0.18) return;
    const hard = -p.vel.y;
    p.vel.multiplyScalar(0.45);
    p.grounded = false;
    p.ledge = p.pole = null;
    p.wallNormal = null;
    me.ride = null;
    refresh();
    me.to('swim');
    const z = inWater();
    const at = p.pos.clone().setY(z ? z.box.max.y : p.pos.y);
    g.sound.play('splash', at, { gain: clamp(hard / 14, 0.25, 1) });
    g.fx.burst('splash', at, { count: Math.round(clamp(hard * 1.6, 6, 30)), speed: 2 + hard * 0.15 });
    me.noise(clamp(hard, 4, 16) * quiet(), 'splash');
  }
  function swim(dt: number) {
    const i = g.input,
      z = inWater();
    if (!z) {
      const under = below(0.5);
      if (under && under.normal.y > GROUND_Y) return me.to('ground'), void (p.grounded = true);
      const up = p.vel.y;
      fall();
      p.vel.y = Math.min(up, 3);
      return;
    }
    const top = z.box.max.y,
      deep = top - p.pos.y;
    me.peak = p.pos.y;
    refresh();
    const surface = deep < 1.25;
    if (surface && wants('jump')) {
      toss(9.9);
      i.consume('jump');
      p.vel.x *= 1.25;
      p.vel.z *= 1.25;
      me.rising = true;
      g.bus.emit('jump', { at: p.pos.clone(), kind: 'ground' });
      g.sound.play('splash', p.pos, { gain: 0.5 });
      g.fx.burst('splash', p.pos.clone().setY(top), { count: 10, speed: 2.5 });
      return;
    }
    let speed = me.t.move.swim;
    if (dash.cool <= 0 && wants('dash') && me.knows('running')) {
      i.consume('dash');
      dash.cool = 0.7;
      const dir = p.wish.lengthSq() > 0.04 ? d.copy(p.wish).normalize() : ahead(p.yaw, d);
      p.vel.addScaledVector(dir, 7);
      g.sound.play('splash', p.pos, { gain: 0.35, pitch: 1.3 });
    }
    if (ready() && i.held('dash')) speed *= 1.35;
    let up = clamp((top - 0.66 - p.pos.y) * 5, -2, 2.6);
    if (ready() && i.pressed('crouch') && me.knows('plumb')) return parts().deep.sink();
    else if (ready() && i.pressed('crouch') && surface) {
      // Head down, heels up, and back like a cork.
      me.fumble('plumb');
      p.vel.y = -3.4;
      g.sound.play('hero.under', p.pos, { gain: 0.4 });
    }
    else if (ready() && i.held('jump') && !surface) up = 4.2;
    d.copy(p.wish).multiplyScalar(ready() ? speed : 0).add(shoved(1));
    const k = damp(4.2, dt);
    p.vel.x += (d.x - p.vel.x) * k;
    p.vel.z += (d.z - p.vel.z) * k;
    p.vel.y += (up - p.vel.y) * damp(5, dt);
    was.copy(p.pos);
    const r = g.solids.move(p.pos, d.copy(p.vel).multiplyScalar(dt), p.radius, p.height, { step: 0.2 });
    clip(r, dt);
    if (p.wish.lengthSq() > 0.04) me.face(headingOf(p.wish), dt, 7);
    stride += flat(p.vel) * dt;
    if (stride > 1.6 && surface) {
      stride = 0;
      g.sound.play('splash', p.pos, { gain: 0.12, pitch: 1.2 });
      g.fx.burst('splash', p.pos.clone().setY(top), { count: 3, speed: 1 });
      me.noise(4, 'swim');
    }
    if (surface && !i.held('crouch') && tryLedge()) return;
  }

  /* ---------- */

  function update(dt: number) {
    const i = g.input;
    dash.cool -= dt;
    pressed += dt;
    wall.gone = p.grounded ? 9 : wall.gone + dt;
    if (i.pressed('jump')) {
      pressed = 0;
      fresh = true;
    }
    p.stepped = toward(p.stepped ?? 0, 0, Math.max(0.6, Math.abs(p.stepped ?? 0) * 14) * dt);
    if (Math.abs(p.stepped) < 1e-3) p.stepped = 0;
    if (me.ride) {
      me.ride.carry(p.pos);
      if (p.move !== 'cling' && p.move !== 'ledge') p.yaw += me.ride.yawStep();
    }
    const move: Move = p.move;
    if (p.grounded) {
      rim.copy(p.pos).y += 0.02;
      stoop = 0;
    }
    if (p.deep) {
      if (move === 'ground' || move === 'air' || move === 'stagger') return parts().deep.step(dt);
      if (move === 'swim') p.deep = false;
    }
    // Whoever has caught hold of something is off them as well.
    if (pricked && move !== 'air' && move !== 'stagger' && move !== 'plunge' && move !== 'glide') pricked = p.grounded && !!land(p.groundSurface).hurt;
    if (move === 'ground' && inWater()) return enterWater();
    if (move === 'dash') dashing(dt);
    else if (move === 'slide') sliding(dt);
    else if (move === 'cling') clinging(dt);
    else if (move === 'ledge') hanging(dt);
    else if (move === 'pole') parts().bars.update(dt);
    else if (move === 'swing') p.flight?.holds ? p.flight.swing(dt) : parts().line.swing(dt);
    else if (move === 'plunge') plunging(dt);
    else if (move === 'swim') swim(dt);
    else if (move === 'sit') {
      p.vel.set(0, 0, 0);
      if (!me.frozen && !p.sewing) me.to('ground');
    } else if (p.grounded) ground(dt);
    else aloft(dt);
    if (!p.grounded && p.move !== 'pole') p.sprint = p.sprint && p.move === 'air';
  }
  return { update, leap, fall, refresh, toss, clear, over, limp };
}
