import * as T from 'three';
import type { Entity, V3 } from '../game/types';
import type { Bar } from '../game/solids';
import { focusOf } from '../game/registry';
import { worldMaterial } from '../look/materials';
import { applyElement, chemistry } from '../sim/elements';
import type { Bars } from './bars';
import type { Combat } from './combat';
import type { Eyes } from './eyes';
import { LIGHT } from './eyes';
import type { Hands } from './hands';
import type { Moves } from './moves';
import type { Pins } from './pins';
import { clamp, damp, DOWN, flat, headingOf, massOf, UP, type Me } from './me';

/** The thread: fired at a thing, it swings you, pulls you or fetches. */
export interface Line {
  input(dt: number): void;
  /** Physics while `move` is 'swing'. */
  swing(dt: number): void;
  /** Somebody else is doing the swinging (player/flight.ts), and wants the thread drawn to `at`. Null: it comes back to the hand. */
  lend(at: V3 | null): void;
  /** Let go cleanly. */
  release(): void;
  /** Something severed it: the thread is lost. */
  cut(): void;
  /** Move the thread's mesh. After the hero is posed. */
  draw(): void;
  dispose(): void;
}

const HAND = 0.96; // where the rope pulls from, above the feet
const PARTS = 20;

export function makeLine(
  me: Me,
  parts: { moves(): Moves; bars(): Bars; combat(): Combat; eyes(): Eyes; pins(): Pins; hands(): Hands },
): Line {
  const { p, g } = me;
  type Mode = 'fire' | 'swing' | 'zip' | 'yank' | 'back';
  let mode: Mode | null = null,
    target: Entity | null = null,
    bar: Bar | null = null,
    age = 0,
    since = 0,
    length = 0,
    blind = 0,
    stall = 0,
    grounded = 0,
    tapped = 9,
    owed = 0,
    trickle = 0,
    speed = 0;
  /** Where on the target it holds, relative to its focus or in the world for bars. */
  const goal = new T.Vector3(),
    tip = new T.Vector3(),
    hand = new T.Vector3(),
    dir = new T.Vector3(),
    d = new T.Vector3(),
    q = new T.Vector3(),
    was = new T.Vector3();
  const live = { to: tip, taut: 0, target: null as Entity | null, mode: 'fire' as Mode };

  const chest = () => hand.copy(p.pos).addScaledVector(UP, Math.min(HAND, p.height * 0.85));
  function set(m: Mode | null) {
    mode = m;
    since = 0;
    p.line = m ? live : null;
    if (m) {
      live.mode = m;
      live.target = target;
    }
  }
  /** Follow the far end as it moves. */
  function follow() {
    if (target) focusOf(target, goal);
  }

  /* ---------- firing ---------- */

  function fire() {
    parts.eyes().find();
    const cost = me.t.line.cost,
      r = p.reach;
    if (p.thread < cost) {
      g.sound.play('ui-no');
      g.ui.toast('No thread on the spool');
      return;
    }
    age = 0;
    chest();
    tip.copy(hand);
    if (p.attack && p.attack.kind !== 'plunge') p.attack = null;
    p.mending = 0;
    if (r) {
      target = r.target;
      bar = parts.eyes().bar;
      goal.copy(r.at);
      if (target?.tags.has('pin')) bar = parts.pins().barOf(target);
    } else {
      target = bar = null;
      dir.copy(p.aim).sub(hand).normalize();
      const h = g.solids.ray(hand, dir, me.t.line.range * 0.75);
      goal.copy(hand).addScaledVector(dir, h ? h.distance - 0.05 : me.t.line.range * 0.75);
    }
    live.taut = 0;
    set('fire');
    if (p.move === 'ground' || p.move === 'air') p.yaw = headingOf(q.copy(goal).sub(p.pos));
    g.sound.play('line-fire', p.pos);
    g.bus.emit('line', { at: hand.clone(), kind: 'fire' });
    me.noise(3, 'line');
  }
  function flying(dt: number) {
    follow();
    chest();
    d.copy(goal).sub(tip);
    const left = d.length(),
      step = me.t.line.shot * dt;
    if (left > step) {
      tip.addScaledVector(d, step / left);
      return;
    }
    tip.copy(goal);
    if (!target && !bar) {
      g.bus.emit('line', { at: tip.clone(), kind: 'miss' });
      const h = g.solids.ray(hand, dir, me.t.line.range * 0.75 + 0.2);
      if (h) g.fx.burst('dust', h.point, { dir: h.normal, count: 3 });
      return set('back');
    }
    if (target?.gone) return set('back');
    // Long enough to tell a tap from a hold.
    if (g.input.held('line') && age < 0.15) return;
    latch();
  }
  function spend() {
    p.thread = Math.max(0, p.thread - me.t.line.cost);
    owed += me.t.line.cost;
  }
  function refund() {
    if (!owed) return;
    owed -= me.t.line.cost;
    p.thread = Math.min(p.threadMax, p.thread + me.t.line.cost);
  }
  function latch() {
    const hold = g.input.held('line');
    g.sound.play('line-latch', tip);
    g.fx.burst('thread', tip, { count: 6, color: 0xe9b44c, speed: 2 });
    g.bus.emit('line', { at: tip.clone(), kind: 'latch' });
    me.noise(4, 'line');
    spend();
    const t = target;
    if (t && t.tags.has('pin') && !bar) {
      parts.pins().recall(t);
      refund();
      return set('back');
    }
    if (t && !t.tags.has('anchor') && (massOf(t) < LIGHT || t.carry || t.tags.has('pickup'))) return yank(t);
    const beast = t && t.tags.has('creature') && !t.tags.has('anchor');
    me.drop();
    parts.moves().refresh();
    if (hold && !beast && startSwing()) return;
    zip();
  }

  /* ---------- swinging ---------- */

  function startSwing(): boolean {
    chest();
    const gap = tip.distanceTo(hand),
      over = tip.y - hand.y;
    // Too low to swing from: the pull is more use.
    const floor = g.solids.ray(q.copy(hand), DOWN, 40),
      ground = floor ? hand.y - floor.distance : -1e3;
    if (over < 0.8 || tip.y - ground < 2.6) return false;
    length = Math.max(1.8, Math.min(gap, me.t.line.range));
    if (p.grounded) {
      p.vel.y = 0;
      parts.moves().toss(6.5);
      p.vel.addScaledVector(q.copy(tip).sub(hand).setY(0).normalize(), 2.5);
    } else if (p.move !== 'air') parts.moves().fall();
    blind = grounded = 0;
    live.taut = 0;
    set('swing');
    me.to('swing');
    return true;
  }
  function swing(dt: number) {
    if (!mode || mode === 'fire' || mode === 'back' || mode === 'yank') return parts.moves().fall();
    follow();
    tip.copy(goal);
    if (target?.gone || (bar && !g.solids.bars.has(bar))) return release();
    if (mode === 'zip') return zipping(dt);
    const t = me.t.line,
      i = g.input;
    chest();
    me.peak = p.pos.y;

    /* let go */
    if (i.pressed('jump')) tapped = 0;
    tapped += dt;
    if (!i.held('line') || (i.released('jump') && tapped < 0.2 && since > 0.1)) return letGo(tapped < 0.2);

    /* length: winch in, let out, and never so long that the feet drag */
    const winch = (i.held('jump') && tapped > 0.14) || i.held('dash');
    let len = length;
    if (winch) len -= t.winch * dt;
    else if (i.held('crouch')) len += t.winch * 0.8 * dt;
    const floor = g.solids.ray(hand, DOWN, 30);
    if (floor && floor.normal.y > 0.6) {
      const clear = tip.y - floor.point.y - HAND - 0.55;
      if (len > clear && floor.distance < HAND + 2.2) len = Math.max(clear, len - 9 * dt);
    }
    len = clamp(len, 1.6, t.range);

    /* fall, and lean into the swing */
    d.copy(tip).sub(hand);
    const far = d.length() || 1;
    dir.copy(d).divideScalar(far);
    const taut = far >= length - 0.03;
    p.vel.y -= t.weight * dt;
    if (p.wish.lengthSq() > 0.02 && ready()) {
      q.copy(p.wish).multiplyScalar(taut ? 11 : 9);
      if (taut) q.addScaledVector(dir, -q.dot(dir));
      // Pushing into speed fades out toward the cap.
      const with_ = p.vel.dot(q) > 0 ? clamp(1.3 - p.vel.length() / t.swing, 0, 1) : 1.2;
      p.vel.addScaledVector(q, with_ * dt);
    }
    p.vel.multiplyScalar(Math.exp(-0.1 * dt));
    if (taut) {
      const out = -p.vel.dot(dir);
      if (out > 0) {
        // The rope turns the fall into swing instead of eating it.
        const before = p.vel.length();
        p.vel.addScaledVector(dir, out);
        const keep = live.taut > 0.9 ? 1 : 0.7;
        const now = p.vel.length();
        if (now > 0.5) p.vel.multiplyScalar((now + (before - now) * keep) / now);
      }
    }
    if (len < length && taut) p.vel.multiplyScalar(Math.min(1.03, length / len));
    length = len;
    p.vel.clampLength(0, t.swing);
    was.copy(p.pos);
    const r = g.solids.move(p.pos, q.copy(p.vel).multiplyScalar(dt), p.radius, p.height, {});
    if (r.wall) {
      const into = p.vel.dot(r.wall);
      if (into < 0) p.vel.addScaledVector(r.wall, -into * 1.25);
    }
    if (r.ceiling && p.vel.y > 0) p.vel.y = 0;
    /* hold the length */
    chest();
    d.copy(tip).sub(hand);
    const now = d.length();
    if (now > length) g.solids.move(p.pos, d.multiplyScalar((now - length) / now), p.radius, p.height, {});
    live.taut = toward01(live.taut, now > length - 0.05 ? 1 : 0.3, dt * 9);

    /* reasons to stop */
    grounded = r.grounded ? grounded + dt : 0;
    if (r.grounded && p.vel.y < 0) p.vel.y = 0;
    if (grounded > 0.22 && flat(p.vel) < 4) return release();
    chest();
    d.copy(tip).sub(hand);
    const gap = d.length();
    blind = g.solids.ray(hand, d.divideScalar(gap || 1), Math.max(0, gap - 0.5)) ? blind + dt : 0;
    if (blind > 0.45) {
      g.sound.play('line-snap', p.pos, { gain: 0.6 });
      return release();
    }
    if (flat(p.vel) > 1.5) me.face(headingOf(p.vel), dt, 8);
  }
  const ready = () => !me.frozen && me.stun <= 0;
  const toward01 = (v: number, to: number, step: number) => (v < to ? Math.min(to, v + step) : Math.max(to, v - step));

  function letGo(jumped: boolean) {
    const v = q.copy(p.vel).multiplyScalar(1.04).clone();
    end();
    parts.moves().toss(0);
    p.vel.copy(v);
    // A little help upward, more if jump did it.
    p.vel.y = Math.max(p.vel.y + (jumped ? 6 : v.y > -3 ? 3 : 0.5), jumped ? 9.5 : -30);
    if (jumped) g.bus.emit('jump', { at: p.pos.clone(), kind: 'pole' });
    if (jumped) g.sound.play('jump', p.pos);
    else g.sound.play('jump-thread', p.pos, { gain: 0.62, pitch: 1.25 });
    me.hero.spring(0.85);
    unspool = true;
    g.input.consume('jump');
    parts.moves().refresh();
  }

  /* ---------- pulling ---------- */

  function zip() {
    speed = Math.max(6, p.vel.length() * 0.5);
    stall = 0;
    parts.moves().fall();
    set('zip');
    me.to('swing');
    live.taut = 1;
    g.sound.play('zip', p.pos);
  }
  function zipping(dt: number) {
    const t = me.t.line,
      i = g.input;
    chest();
    d.copy(tip).sub(hand);
    const far = d.length() || 1;
    dir.copy(d).divideScalar(far);
    me.peak = p.pos.y;
    if (i.pressed('jump')) {
      p.vel.copy(dir).multiplyScalar(speed * 0.75);
      return letGo(true);
    }
    speed = Math.min(t.reel, speed + 110 * dt);
    p.vel.copy(dir).multiplyScalar(speed);
    const body = target ? target.radius : 0;
    if (far < 0.9 + body + speed * dt) return arrive();
    was.copy(p.pos);
    g.solids.move(p.pos, q.copy(p.vel).multiplyScalar(dt), p.radius, p.height, { step: 0.4 });
    const went = was.distanceTo(p.pos) / dt;
    stall = went < speed * 0.35 ? stall + dt : 0;
    // The line runs from the chest. Where it is free and only the legs are caught, on a rail or an edge, it drags them over.
    const over = stall > 0 && stall < 0.3 && !g.solids.ray(hand, dir, far - 0.4);
    if (over) g.solids.move(p.pos, q.set(0, (5 - Math.min(0, p.vel.y)) * dt, 0), p.radius, p.height);
    if ((stall > 0.1 && !over) || since > 1.6) {
      // Up against something: hop, and let the hands find the edge.
      end();
      p.vel.copy(dir).multiplyScalar(4);
      parts.moves().toss(6.5);
      return;
    }
    if (flat(d) > 0.4) me.face(headingOf(d), dt, 20);
  }
  function arrive() {
    const t = target,
      b = bar,
      at = tip.clone(),
      go = dir.clone();
    if (b && g.solids.bars.has(b)) {
      end();
      p.vel.copy(go).multiplyScalar(5);
      p.vel.y = Math.min(p.vel.y, 0);
      parts.bars().grab(b, at);
      return;
    }
    end();
    parts.moves().refresh();
    if (t && t.tags.has('creature') && t.hit) {
      const r = parts.combat().strike(t, 'strike', 2, go, 3, at, 1.2);
      if (r === 'hurt' || r === 'dead') refund();
      p.vel.copy(go).multiplyScalar(-2.5);
      parts.moves().toss(9);
      return;
    }
    // Slung past the ring, still going where you were going.
    p.vel.copy(go).setY(0).multiplyScalar(7.5);
    parts.moves().toss(10.2);
  }

  function yank(e: Entity) {
    if (e.tags.has('creature') && e.hit) {
      const r = e.hit({ kind: 'strike', damage: 1, from: p, at: tip.clone(), dir: q.copy(p.pos).sub(e.pos).normalize().clone(), knock: 0 }, g);
      // The thread stays round its legs a while.
      if (r === 'hurt' || r === 'clink') applyElement(e, 'snared', 1, g, p);
      if (r === 'hurt' || r === 'dead') refund();
    } else refund();
    set('yank');
    live.taut = 1;
    g.sound.play('zip', tip, { pitch: 1.3 });
  }
  function yanking() {
    const e = target!;
    if (e.gone || since > 0.65) return set('back');
    follow();
    tip.copy(goal);
    chest();
    d.copy(hand).addScaledVector(UP, -0.4).sub(goal);
    const far = d.length();
    if (far < 1.15 + e.radius) {
      e.vel.multiplyScalar(0.15);
      if (e.carry && !p.carrying && !e.carriedBy && ready()) parts.hands().take(e);
      return set('back');
    }
    e.vel.copy(d.multiplyScalar(17 / far)).y += 2.5;
  }

  /* ---------- letting go ---------- */

  function end() {
    if (!mode) return;
    g.bus.emit('line', { at: p.pos.clone(), kind: 'release' });
    set('back');
  }
  function release() {
    if (mode === 'swing' || mode === 'zip') {
      const v = q.copy(p.vel).clone();
      end();
      parts.moves().fall();
      p.vel.copy(v);
      parts.moves().refresh();
    } else if (mode && mode !== 'back') set('back');
  }
  function cut() {
    if (!mode || mode === 'back') return;
    g.sound.play('line-snap', p.pos);
    g.fx.burst('thread', q.copy(tip).lerp(chest(), 0.5), { count: 14, color: 0xe9b44c, speed: 3 });
    owed = 0;
    const mine = mode === 'swing' || mode === 'zip';
    end();
    set(null);
    if (!mine) return;
    const v = q.copy(p.vel).clone();
    parts.moves().fall();
    p.vel.copy(v).multiplyScalar(0.6);
  }

  function input(dt: number) {
    age += dt;
    since += dt;
    // Thread comes back onto the spool once you are down; the last strands spin themselves.
    if (p.grounded && !mode) {
      while (owed > 0) refund();
      trickle = p.thread < 2 ? trickle + dt : 0;
      if (trickle > 4) {
        trickle = 0;
        p.thread++;
      }
    }
    if (g.input.buffered('line', 0.15) && ready() && (!mode || mode === 'back') && !p.seizedBy && p.move !== 'ledge') {
      g.input.consume('line');
      if (me.knows('catch')) fire();
      else {
        // The hand still goes out to it.
        parts.eyes().find();
        const at = p.reach?.at ?? null;
        p.reach = null;
        me.fumble('catch', at);
      }
    }
    if (mode === 'fire') flying(dt);
    else if (mode === 'yank') yanking();
    else if (mode === 'back') {
      chest();
      tip.lerp(hand, damp(16, dt));
      live.taut = 0.2;
      if (tip.distanceTo(hand) < 0.4 || since > 0.4) set(null);
    }
  }

  /* ---------- drawing ---------- */

  const geo = new T.BufferGeometry();
  const pos = new Float32Array((PARTS + 1) * 3 * 3),
    col = new Float32Array((PARTS + 1) * 3 * 3);
  {
    const lit = new T.Color(0xffc45a),
      dark = new T.Color(0xc07a24),
      index: number[] = [];
    for (let i = 0; i <= PARTS; i++)
      for (let k = 0; k < 3; k++) {
        // A twist of two colours along it reads as thread, not as a laser.
        const c = (i + k) % 3 ? lit : dark;
        col.set([c.r, c.g, c.b], (i * 3 + k) * 3);
        if (i < PARTS) {
          const a = i * 3 + k,
            b = i * 3 + ((k + 1) % 3);
          index.push(a, b, a + 3, b, b + 3, a + 3);
        }
      }
    geo.setAttribute('position', new T.BufferAttribute(pos, 3));
    geo.setAttribute('color', new T.BufferAttribute(col, 3));
    // Nothing lights thread from one side; having the attribute lets it share the walls' program.
    geo.setAttribute('normal', new T.BufferAttribute(new Float32Array(pos.length), 3));
    geo.setIndex(index);
  }
  const mesh = new T.Mesh(geo, worldMaterial(null, { double: true }));
  mesh.name = 'line';
  mesh.frustumCulled = false;
  mesh.visible = false;
  g.scene.add(mesh);
  const from = new T.Vector3(),
    last = new T.Vector3(),
    gold = new T.Color(0xffce69),
    side = new T.Vector3(),
    up2 = new T.Vector3(),
    c = new T.Vector3();

  let unspool = false;
  function draw() {
    if (mode !== 'back') unspool = false;
    mesh.visible = !!mode;
    if (!mode) return;
    me.hero.hand.getWorldPosition(from);
    d.copy(tip).sub(from);
    const len = d.length();
    if (len < 0.05) return void (mesh.visible = false);
    d.divideScalar(len);
    side.copy(d).cross(UP);
    if (side.lengthSq() < 1e-3) side.set(1, 0, 0);
    side.normalize();
    up2.copy(side).cross(d);
    const slack = mode === 'swing' ? Math.max(0, length - len) : mode === 'zip' || mode === 'yank' ? 0 : len * 0.02;
    const sag = Math.min(3, Math.sqrt(Math.max(0, slack) * len * 0.375));
    // Ripples: big while it flies, a hum when it snaps tight.
    const wave = mode === 'fire' ? 0.16 : mode === 'back' ? 0.3 : Math.exp(-since * 9) * 0.14;
    for (let i = 0; i <= PARTS; i++) {
      const k = i / PARTS,
        env = Math.sin(k * Math.PI),
        w = Math.sin(k * 15 - g.time * 55) * wave * env;
      c.copy(from)
        .addScaledVector(d, len * k)
        .addScaledVector(side, w)
        .addScaledVector(up2, Math.cos(k * 11 - g.time * 43) * wave * 0.6 * env);
      c.y -= sag * 4 * k * (1 - k);
      // On letting go, run a glint from the palm up the actual slack line.
      if (unspool) {
        const crest = 0.06 + since * 3.5, shine = 1 - Math.abs(k - crest) * 4;
        if (i && shine > 0) {
          const { strokes } = chemistry(g);
          strokes.line(last, c, 0.14, 'thread', 0, gold, shine, 0.48);
          if (i === Math.round(crest * PARTS)) strokes.card(c, 0.56, 'halo', 0, gold, 0.85, 0.8);
        }
        last.copy(c);
      }
      // Never thinner than a pixel and a bit, however far away.
      const r = Math.max(0.011, c.distanceTo(g.camera.position) * 0.0017);
      for (let j = 0; j < 3; j++) {
        const a = (j / 3) * Math.PI * 2 + i * 0.6,
          x = Math.cos(a) * r,
          y = Math.sin(a) * r,
          o = (i * 3 + j) * 3;
        pos[o] = c.x + side.x * x + up2.x * y;
        pos[o + 1] = c.y + side.y * x + up2.y * y;
        pos[o + 2] = c.z + side.z * x + up2.z * y;
      }
    }
    geo.attributes.position.needsUpdate = true;
  }
  function lend(at: V3 | null) {
    if (!at) return void (mode === 'swing' && set('back'));
    tip.copy(at);
    target = bar = null;
    if (mode !== 'swing') {
      set('swing');
      g.bus.emit('line', { at: p.pos.clone(), kind: 'latch' });
    }
    chest();
    length = tip.distanceTo(hand);
    live.taut = 1;
  }
  function dispose() {
    mesh.removeFromParent();
    geo.dispose();
    (mesh.material as T.Material).dispose();
  }
  return { input, swing, lend, release, cut, draw, dispose };
}
