import * as T from 'three';
import type { AttackKind, Entity, Hit, HitKind, HitResult, V3 } from '../game/types';
import { focusOf } from '../game/registry';
import { SURFACES } from '../game/surfaces';
import type { Bar } from '../game/solids';
import { applyElement } from '../sim/elements';
import type { Bars } from './bars';
import type { Hands } from './hands';
import type { Moves } from './moves';
import type { Tricks } from './tricks';
import type { Wick } from './wick';
import { headOf, type Cut, type Head } from './heads';
import { TEMPER } from '../sim/notions';
import { ahead, clamp, damp, DOWN, flat, headingOf, turnTo, UP, type Me } from './me';

/** Giving blows and taking them: the Crook, the plunge, mending, being caught, dying. */
export interface Combat {
  /** Read the buttons. Before moving. */
  input(dt: number): void;
  /** Swing the Crook through what is there. After moving. */
  update(dt: number): void;
  /** Steer the fall of a plunge. Returns false once it is over. */
  dive(dt: number): void;
  /** Bounce off spikes or a bar while plunging. */
  bounce(power?: number): void;
  slam(): void;
  hurt(hit: Hit): HitResult;
  seize(by: Entity, hold: T.Object3D): boolean;
  /** While `seizedBy` is set: hang from the jaws and thrash. */
  held(dt: number): void;
  free(struggled: boolean): void;
  /** Deal a blow with all the trimmings: event, freeze, sparks, thread. */
  strike(e: Entity, kind: HitKind, damage: number, dir: V3, knock: number, at?: V3, weight?: number): HitResult;
  /** Seconds of grace left. */
  mercy: number;
  /** What being flung at somebody adds to a blow, 0 .. 0.8: player/turn.ts. */
  fury: number;
}

const DIVE = 25;
const SNUFF = 0x4fc3ff;

export function makeCombat(
  me: Me,
  parts: { moves(): Moves; bars(): Bars; hands(): Hands; pitch(): number; wick(): Wick; tricks(): Tricks },
): Combat {
  const { p, g } = me;
  const seen = new Set<Entity>();
  const chest = new T.Vector3(),
    fwd = new T.Vector3(),
    q = new T.Vector3(),
    to = new T.Vector3(),
    mid = new T.Vector3(),
    norm = new T.Vector3();
  /** The head that was on when this blow began. */
  let head: Head = headOf('plain'),
    own: string | null = null, // the head to go back to, while another is on for one blow
    chain = 0, // plunges in a row without touching the floor
    dropped = 0, // how high this one started
    raked = 0,
    combo = 0,
    last = false, // the end of the row
    lull = 9,
    blows = 0,
    prey: Entity | null = null,
    rung: Bar | null = null,
    hold: T.Object3D | null = null,
    kicked = 9, // seconds since the last kick, while caught
    jerk = 1, // and the way it threw them
    denied = 0;
  const wag = { x: 0, y: 0 }; // which way the stick was last pushed

  const ready = () => !me.frozen && me.stun <= 0;
  const strikeable = (e: Entity) => e !== p && e !== p.carrying && !e.gone && !!e.hit && !e.tags.has('pin') && e.carriedBy !== p;

  /* ---------- dealing ---------- */

  const c: Combat = { input, update, dive, bounce, slam, hurt, seize, held, free, strike, mercy: 0, fury: 0 };

  /** What the Crook is worth, tempered as it is. */
  const might = () => ((1 + c.fury) * me.t.combat.damage * TEMPER[clamp(g.save.kit?.tempers ?? 0, 0, TEMPER.length - 1)]) / TEMPER[0];
  const half = (n: number) => Math.max(0.5, Math.round(n * 2) / 2);
  function strike(e: Entity, kind: HitKind, damage: number, dir: V3, knock: number, at?: V3, weight = 1): HitResult {
    const t = me.t.combat;
    const where = at ?? nearPoint(e, chest.copy(p.pos).addScaledVector(UP, 0.8), new T.Vector3());
    const hit: Hit = { kind, damage, from: p, at: where, dir: dir.clone(), knock };
    if (kind === 'plunge' && head.plunge.pierce) hit.pierce = true;
    const r = e.hit!(hit, g);
    g.bus.emit('hit', { target: e, hit, result: r });
    if (r === 'hurt' || r === 'dead') {
      g.hitstop(t.hitstop * weight * (r === 'dead' ? 1.6 : 1));
      g.rigging.kick(hit.dir, 0.35 * weight + (r === 'dead' ? 0.35 : 0));
      if (r === 'dead') g.shake(0.45, where);
      g.sound.play(kind === 'pin' || kind === 'throw' ? 'hit' : 'hit-' + head.voice, where, { pitch: 1.15 - weight * 0.12, gain: me.notion('muffle') ? 0.35 : 1 });
      g.fx.burst('pinhit', where, { dir: hit.dir, count: 7 + Math.round(weight * 5), speed: 4 });
      if (e.tags.has('creature') || e.kind === 'target') {
        if (p.thread < p.threadMax) g.fx.burst('thread', where, { count: 3, dir: hit.dir.clone().negate(), color: 0xe9b44c });
        p.thread = Math.min(p.threadMax, p.thread + t.threadPerHit * (kind === 'strike' ? head.thread : 1));
      }
    } else if (r === 'clink' || r === 'parry') {
      g.hitstop(0.035);
      g.rigging.kick(q.copy(hit.dir).negate(), 0.4);
      g.sound.play('clink', where);
      g.fx.burst('clink', where, { dir: hit.dir.clone().negate(), count: 9, speed: 5 });
      if (kind !== 'pin' && kind !== 'plunge') {
        // Armour throws the Crook, and you with it.
        p.vel.x -= dir.x * (r === 'parry' ? 8 : 5);
        p.vel.z -= dir.z * (r === 'parry' ? 8 : 5);
        if (r === 'parry') {
          me.stun = Math.max(me.stun, 0.24);
          p.attack = null;
        }
      }
    }
    if (r !== 'none') {
      me.since.hit = 0;
      if (kind !== 'pin') parts.wick().touch(e, 1);
    }
    return r;
  }
  /** Nearest point of a body's axis to `from`, brought out to its skin. */
  function nearPoint(e: Entity, from: V3, out: V3): V3 {
    out.set(e.pos.x, clamp(from.y, e.pos.y + Math.min(0.1, e.height / 2), e.pos.y + e.height), e.pos.z);
    const d = q.copy(from).sub(out),
      len = d.length();
    return len > e.radius ? out.addScaledVector(d, e.radius / len) : out;
  }

  /** What this swing should turn toward: the lock, or the likeliest thing ahead. */
  function mark(reach: number): Entity | null {
    if (p.lock && p.lock.hit && p.lock.pos.distanceTo(p.pos) < reach + p.lock.radius + 1.5) return p.lock;
    if (p.wish.lengthSq() > 0.09) q.copy(p.wish).normalize();
    else ahead(p.yaw, q);
    const way = to.copy(q);
    let best: Entity | null = null,
      top = 0.42;
    for (const e of g.things.near(chest.copy(p.pos).addScaledVector(UP, 0.7), reach + 1.3)) {
      if (!strikeable(e) || e.underfoot || e.tags.has('npc')) continue;
      const dx = e.pos.x - p.pos.x,
        dz = e.pos.z - p.pos.z,
        d = Math.hypot(dx, dz) || 1;
      const face = (dx * way.x + dz * way.z) / d;
      if (face < 0.25 && d > e.radius + 0.5) continue;
      const score = face + (1 - d / (reach + 2)) * 0.9 + (e.tags.has('creature') ? 0.35 : 0);
      if (score > top) {
        top = score;
        best = e;
      }
    }
    return best;
  }
  /** Some things only one head does anything to. Whoever owns it fits it for that one blow, and needn't go through the basket for it. */
  function fit(e: Entity | null) {
    const id = e?.wants;
    if (!id || id === p.crook || !(p.lent || g.save.kit?.crooks.includes(id))) return;
    own ??= p.crook ?? 'plain';
    p.crook = id;
    g.sound.play('hero.head', p.pos, { pitch: 1.5, gain: 0.8 });
  }
  function unfit() {
    if (own === null) return;
    // What is on in the basket: it may have been changed meanwhile.
    p.crook = p.lent ? own : (g.save.kit?.crook ?? own);
    own = null;
  }
  function begin(kind: AttackKind) {
    const at = mark(me.t.combat.reach + 0.4);
    if (at?.wants) {
      fit(at);
      // Its own two swings by turns, not wherever the other head had got to.
      if (own !== null && kind !== 'rise') kind = blows % 2 ? 'slash2' : 'slash1';
    } else unfit();
    head = headOf(p.crook);
    const s = head.swings[kind as Cut];
    seen.clear();
    raked = 0;
    parts.tricks().begun();
    p.attack = { kind, t: 0, dur: s.dur, hitAt: s.hitAt };
    p.sprint = false;
    lull = 0;
    blows++;
    const e = mark(me.t.combat.reach + s.reach);
    if (e) p.yaw = headingOf(q.copy(e.pos).sub(p.pos));
    else if (p.wish.lengthSq() > 0.09) p.yaw = headingOf(p.wish);
    // Step into it, but stop short of standing in them.
    ahead(p.yaw, fwd);
    const gap = e ? flat(q.copy(e.pos).sub(p.pos)) - e.radius - 0.85 : 0.6;
    const lunge = clamp(gap * 7, 0, s.lunge ?? (kind === 'slash3' ? 9 : 6));
    if (p.grounded || e) {
      const now = p.vel.x * fwd.x + p.vel.z * fwd.z;
      const more = Math.max(0, lunge - now) * (p.grounded ? 1 : 0.5);
      p.vel.x += fwd.x * more;
      p.vel.z += fwd.z * more;
    }
    if (!p.grounded && p.move !== 'pole') p.vel.y = Math.max(p.vel.y, -3);
    g.sound.play('swing-' + head.voice, p.pos, { gain: me.notion('muffle') ? 0.4 : 1, pitch: kind === 'slash3' ? 0.85 : kind === 'slash2' ? 1.12 : 1 });
    me.noise(4, 'swing');
  }

  function input(dt: number) {
    if (p.grounded) chain = 0;
    c.mercy = Math.max(0, c.mercy - dt);
    p.mercy = c.mercy;
    lull += dt;
    denied -= dt;
    mend(dt);
    const i = g.input;
    if (!i.buffered('strike', 0.2) || !ready() || p.aiming) return;
    if (p.carrying) {
      i.consume('strike');
      parts.hands().toss();
      return;
    }
    const a = p.attack;
    if (a && (a.kind === 'plunge' || a.t < (head.swings[a.kind as Cut]?.cancel ?? 0.2))) return;
    if (p.move === 'ledge' || p.move === 'swim' || p.move === 'cling' || p.move === 'swing' || (p.move === 'pole' && p.pole?.stance !== 'stand')) return;
    i.consume('strike');
    stopMending();
    const inAir = !p.grounded && p.move !== 'pole' && !p.deep;
    if (inAir) {
      const under = findPerch();
      if (i.held('crouch') || parts.pitch() > 0.95 || (under && p.vel.y < 5 && !mark(me.t.combat.reach))) return plunge(under);
    }
    if (p.grounded && i.held('crouch') && p.move !== 'slide') {
      combo = 0;
      return begin('rise');
    }
    if (lull > 0.55) combo = 0;
    // Out of a dash or a sprint, straight to the big one.
    const { cuts } = headOf(p.crook);
    if (p.move === 'dash' || p.sprint) combo = cuts.length - 1;
    combo %= cuts.length;
    last = combo === cuts.length - 1;
    begin(cuts[combo]);
    combo = (combo + 1) % cuts.length;
  }

  function update(dt: number) {
    const a = p.attack;
    if (!a) return unfit();
    a.t += dt;
    if (a.kind === 'plunge') {
      if (p.move !== 'plunge') p.attack = null;
      return;
    }
    lull = 0;
    if (a.t >= a.dur) {
      p.attack = null;
      return;
    }
    const s = head.swings[a.kind as Cut];
    if (!s) return;
    if (a.t >= s.hitAt && a.t - dt < s.hitAt) {
      ahead(p.yaw, fwd);
      chest.copy(p.pos).addScaledVector(UP, 0.72);
      norm.copy(UP).applyAxisAngle(fwd, s.roll);
      if (s.arm?.thrust) g.fx.streaks(chest.clone().addScaledVector(fwd, 0.9), fwd.clone(), a.kind === 'slash3' ? 9 : 5);
      else {
        g.fx.arc(chest.clone().addScaledVector(fwd, 0.25), fwd.clone(), norm.clone(), me.t.combat.reach + s.reach - 0.25);
        // All the way round takes two of them.
        if (s.arc <= -1) g.fx.arc(chest.clone(), fwd.clone().negate(), norm.clone(), me.t.combat.reach + s.reach - 0.25);
      }
      parts.tricks().swung(s, me.t.combat.reach + s.reach, half(might() * s.power));
      if (a.kind === 'rise' && p.grounded) {
        parts.moves().toss(8.6);
        me.peak = p.pos.y;
      }
      if (a.kind === 'slash3') scratch();
      // It goes off whether there is anybody there or not. Who is there gets the shock as well, below.
      if (me.notion('pinch') && blows % 3 === 0) {
        q.copy(chest).addScaledVector(fwd, me.t.combat.reach * 0.75);
        // In a blue that no other blow has: the swing itself is as pale as lint.
        g.fx.burst('spark', q, { count: 34, speed: 8, size: 2.1, dir: fwd, color: SNUFF });
        g.fx.burst('ring', q, { size: 1.1, dir: fwd, color: SNUFF });
        g.sound.play('shock', q, { gain: me.notion('muffle') ? 0.15 : 0.4, pitch: 1.3 });
      }
    }
    if (a.t < s.hitAt || a.t > s.hitAt + s.active) return;
    if (s.rakes && a.t - s.hitAt > ((raked + 1) * s.active) / s.rakes) {
      raked++;
      seen.clear();
    }
    ahead(p.yaw, fwd);
    chest.copy(p.pos).addScaledVector(UP, 0.72);
    const reach = me.t.combat.reach + s.reach;
    for (const e of g.things.near(chest, reach)) {
      if (seen.has(e) || e.underfoot) continue;
      if (!strikeable(e)) {
        // Cobweb and wax don't mind being hit. They do mind this.
        if (p.flame && !e.hit && e.matter && !e.tags.has('npc') && !e.tags.has('player')) {
          q.copy(e.pos).sub(p.pos);
          if (q.x * fwd.x + q.z * fwd.z < 0) continue;
          seen.add(e);
          parts.wick().touch(e, 1);
        }
        continue;
      }
      nearPoint(e, chest, mid);
      to.copy(mid).sub(chest);
      if (Math.abs(to.y) > (a.kind === 'rise' ? 2.4 : 1.6)) continue;
      const d = flat(to);
      // Bodies you are touching count whichever way they stand.
      q.copy(e.pos).sub(p.pos);
      if (d > 0.35 && (q.x * fwd.x + q.z * fwd.z) / (flat(q) || 1) < s.arc) continue;
      if (!g.solids.sight(chest, focusOf(e, new T.Vector3())) && !g.solids.sight(chest, mid)) {
        // What is solid itself stands in its own light.
        const f = to.copy(mid).sub(chest).normalize();
        if (g.solids.ray(chest, f, reach)?.mover?.owner !== e) continue;
      }
      seen.add(e);
      const dir = q.setY(0).lengthSq() > 1e-4 ? q.normalize().lerp(fwd, 0.35).normalize() : q.copy(fwd);
      if (a.kind === 'rise') dir.multiplyScalar(0.25).setY(1).normalize();
      else dir.y = 0.12;
      const r = strike(e, 'strike', half(might() * s.power * parts.tricks().worth(e, 'strike', d / reach)), dir, me.t.combat.knock * s.knock, mid.clone(), s.stop);
      parts.tricks().landed(e, 'strike', mid, r, last && a.kind !== 'rise');
      if (r === 'none') continue;
      // A blow in the air holds you up for a breath.
      if (!p.grounded && r !== 'parry') p.vel.y = Math.max(p.vel.y, 2.4);
      if (me.notion('pinch') && blows % 3 === 0 && (r === 'hurt' || r === 'dead')) {
        applyElement(e, 'charge', 1, g, p);
        g.fx.burst('spark', mid, { count: 22, speed: 8, size: 1.8, color: SNUFF });
        g.sound.play('shock', mid);
      }
    }
  }
  /** The big swing marks a wall it meets. */
  function scratch() {
    const h = g.solids.ray(chest, fwd, 1.7);
    if (!h) return;
    const soft = SURFACES[h.surface].soft;
    g.fx.burst(soft ? 'dust' : 'clink', h.point, { dir: h.normal, count: soft ? 5 : 7, speed: 3 });
    g.fx.decal('scuff', h.point, h.normal, 0.5);
    if (!soft) g.sound.play('clink', h.point, { gain: 0.5, pitch: 0.8 });
    me.noise(SURFACES[h.surface].loud, 'clink');
  }

  /* ---------- the plunge ---------- */

  /** Something below worth bouncing on: within 4.5 m and a 40 degree cone. */
  function findPerch(): Entity | null {
    let best: Entity | null = null,
      top = 0;
    rung = null;
    for (const e of g.things.near(q.copy(p.pos).addScaledVector(DOWN, 2), 3.6)) {
      if (!strikeable(e) || e.pogo === false || (e.tags.has('npc') && !e.pogo)) continue;
      to.set(e.pos.x, e.pos.y + e.height, e.pos.z).sub(p.pos);
      const d = to.length();
      if (d > 4.5 || to.y > 0.2) continue;
      const down = d < 0.3 ? 1 : (-to.y + Math.min(0.4, e.radius)) / d,
        score = down - d * 0.06;
      if (down < 0.77 || score < top) continue;
      top = score;
      best = e;
    }
    if (best) return best;
    for (const b of g.solids.bars) {
      const ab = to.copy(b.b).sub(b.a),
        k = clamp(q.copy(p.pos).sub(b.a).dot(ab) / (ab.lengthSq() || 1), 0, 1);
      const at = q.copy(b.a).addScaledVector(ab, k).sub(p.pos),
        d = at.length();
      if (d < 4 && -at.y / d > 0.82 && d > 0.3) rung = b;
    }
    return null;
  }
  function plunge(at: Entity | null) {
    prey = at;
    // Nobody to land on: then what is under that?
    const floor = at ? null : g.solids.ray(q.copy(p.pos).addScaledVector(UP, 0.2), DOWN, 14)?.mover?.owner;
    if (floor?.wants) fit(floor);
    else unfit();
    head = headOf(p.crook);
    dropped = p.pos.y;
    parts.tricks().begun();
    seen.clear();
    p.attack = { kind: 'plunge', t: 0, dur: 0.9, hitAt: 0.05 };
    p.vel.x *= 0.4;
    p.vel.z *= 0.4;
    p.vel.y = Math.max(p.vel.y * 0.2, 1.5);
    me.rising = false;
    me.to('plunge');
    g.sound.play('swing-' + head.voice, p.pos, { pitch: 0.7 });
  }
  /** Metres fallen, worth something only with lead on the belt. */
  const fallen = () => (me.notion('sinker') ? clamp(dropped - p.pos.y, 0, 14) : 0);
  function dive(dt: number) {
    const a = p.attack;
    if (!a || a.kind !== 'plunge' || a.t > a.dur) {
      p.attack = null;
      return parts.moves().fall();
    }
    if (a.t < a.hitAt) return;
    // Fall toward what was picked out, otherwise drift with the stick.
    if (prey && !prey.gone && prey.pos.y + prey.height < p.pos.y + 0.4) to.set(prey.pos.x, prey.pos.y + prey.height * 0.8, prey.pos.z).sub(p.pos);
    else if (rung && g.solids.bars.has(rung)) {
      const ab = q.copy(rung.b).sub(rung.a),
        k = clamp(to.copy(p.pos).sub(rung.a).dot(ab) / (ab.lengthSq() || 1), 0, 1);
      to.copy(rung.a).addScaledVector(ab, k).sub(p.pos);
    } else to.copy(p.wish).multiplyScalar(0.3).setY(-1);
    to.normalize();
    if (to.y > -0.75) {
      const h = flat(to) || 1;
      to.set((to.x / h) * 0.66, -0.75, (to.z / h) * 0.66);
    }
    p.vel.lerp(to.multiplyScalar(DIVE), damp(30, dt));
    // Did the Crook's heel find something?
    const heel = q.copy(p.pos).addScaledVector(UP, 0.1);
    for (const e of g.things.near(heel, 0.24 + Math.max(0, -p.vel.y) * dt)) {
      if (!strikeable(e) || seen.has(e)) continue;
      seen.add(e);
      const more = me.notion('thimble') * (2 + 1.5 * chain) + fallen() * 0.8,
        r = strike(e, 'plunge', half(might() * head.plunge.power * parts.tricks().worth(e, 'plunge', 1) + more), DOWN, me.t.combat.knock * 0.4, undefined, 1.2 + chain * 0.1);
      parts.tricks().landed(e, 'plunge', e.pos, r, false);
      if ((r !== 'none' && e.pogo !== false) || e.pogo) return bounce();
    }
    const b = g.solids.nearBar(p.pos, 0.36);
    if (b && b.at.y > p.pos.y - 0.32) {
      parts.bars().kick(b.bar, 3.2);
      g.sound.play('clink', b.at, { gain: 0.6, pitch: 1.4 });
      bounce();
    }
  }
  function bounce(power = 1) {
    p.attack = null;
    chain = Math.min(chain + 1, 6);
    const up = me.t.jump.pogo * power * head.plunge.bounce * (1 + me.notion('thimble') * (0.08 + 0.05 * Math.min(chain, 5)));
    parts.moves().refresh();
    parts.moves().leap('pogo', up);
    const run = me.t.move.run;
    p.vel.x = p.wish.x * run * 0.9;
    p.vel.z = p.wish.z * run * 0.9;
    // Leave the strike button able to plunge again straight away.
    lull = 9;
    g.fx.burst('ring', p.pos.clone(), { count: 1, size: 0.9 });
  }
  function slam() {
    p.attack = null;
    const at = p.pos.clone();
    const quake = head.plunge.quake + fallen() * 0.3,
      far = quake > 2;
    g.sound.play(head.plunge.sound, at);
    g.fx.burst('dust', at, { count: 18, speed: 3.5 });
    g.rigging.kick(DOWN, 0.5);
    if (far) {
      // The floor passes it on.
      g.fx.shockwave(at, quake);
      g.shake(0.55, at);
      g.hitstop(0.05);
    }
    me.noise(10 * 0.8 ** me.notion('felt'), 'plunge');
    for (const e of g.things.near(at, quake)) {
      if (far && Math.abs(e.pos.y - at.y) > 1.2) continue;
      if (!strikeable(e) || seen.has(e) || e.tags.has('npc')) continue;
      const dir = q.copy(e.pos).sub(at).setY(0);
      if (dir.lengthSq() < 1e-3) ahead(p.yaw, dir);
      const near = 1 - (0.5 * clamp(e.pos.distanceTo(at), 0, quake)) / quake;
      strike(e, 'plunge', half(might() * (far ? 0.7 * near * head.plunge.power : 0.4) + fallen() * 0.5), dir.normalize().setY(far ? 1.1 : 0.5).normalize().clone(), me.t.combat.knock * (far ? 1.1 : 0.7));
    }
  }

  /* ---------- mending ---------- */

  function stopMending() {
    p.mending = 0;
  }
  function mend(dt: number) {
    const i = g.input,
      t = me.t.combat;
    const can = ready() && p.grounded && p.move === 'ground' && !p.attack && !p.aiming && !p.carrying;
    if (!i.held('mend') || !can) return stopMending();
    if (p.hp >= p.hpMax || p.thread < t.mendCost) {
      if (i.pressed('mend') && denied <= 0) {
        denied = 2;
        g.sound.play('ui-no');
        g.ui.toast(p.hp >= p.hpMax ? 'Nothing to mend' : `Mending takes ${t.mendCost} thread`);
      }
      return stopMending();
    }
    if (!p.mending) {
      if (!i.pressed('mend') && me.since.hit < 0.3) return;
      g.sound.play('mend-start', p.pos);
      me.noise(3, 'mend');
    }
    p.mending = Math.min(1, (p.mending ?? 0) + dt / t.mendTime);
    if (Math.random() < dt * 20) g.fx.burst('thread', q.copy(p.pos).addScaledVector(UP, 0.6 + Math.random() * 0.5), { count: 1, color: 0xe9b44c, speed: 1 });
    if (p.mending < 1) return;
    p.mending = 0;
    p.thread -= t.mendCost;
    p.heal(t.mendHeal);
    parts.tricks().mended();
    g.sound.play('mend', p.pos);
    g.fx.burst('thread', q.copy(p.pos).addScaledVector(UP, 0.8), { count: 20, color: 0xe9b44c, speed: 3 });
  }

  /* ---------- taking ---------- */

  let owed = 0;
  function hurt(hit: Hit): HitResult {
    if (g.cheats.god || p.hp <= 0 || p.move === 'dead') return 'none';
    const slow = hit.kind === 'burn' || hit.kind === 'shock' || hit.kind === 'beat' || hit.kind === 'drown';
    // The first moments of a dash slip through teeth and claws, not through fire.
    if (!slow && (c.mercy > 0 || (p.move === 'dash' && me.since.dash < 0.14))) return 'none';
    if (slow && c.mercy > me.t.combat.mercy * 0.5) return 'none';
    if (parts.tricks().spared(hit)) {
      c.mercy = p.mercy = me.t.combat.mercy * 0.8;
      return 'none';
    }
    // One stitch, unless whoever did it meant two and you could see it coming (docs/underloom/world.md §4).
    const dmg = clamp(Math.round(hit.damage), 1, 2);
    // Whoever asked for gentler teeth is still hit, but stitches go one by one, so what is left of a half waits for the next.
    owed += dmg * clamp(g.save.settings.assist?.hurt ?? 1, 0, 1);
    const gone = Math.floor(owed + 1e-6);
    owed -= gone;
    p.hp = Math.max(0, p.hp - gone);
    c.mercy = p.mercy = me.t.combat.mercy;
    stopMending();
    g.sound.play('hurt', p.pos);
    g.fx.burst('blood', hit.at, { dir: hit.dir, count: 8 + dmg * 3 });
    g.hitstop(0.09 + 0.02 * dmg);
    g.rigging.kick(hit.dir, 0.7 + 0.15 * dmg);
    g.shake(0.6 + 0.12 * dmg);
    p.skin?.flash(0.62); // held white by the pause that follows, so it starts nearly spent
    me.noise(6, 'hurt');
    parts.tricks().hurt();
    if (p.hp <= 0) {
      if (p.seizedBy) free(false);
      die(hit);
      return 'dead';
    }
    if (p.seizedBy) return 'hurt';
    if (!slow) {
      me.drop();
      p.attack = null;
      if (hit.knock > 0) {
        const k = Math.min(hit.knock, 14);
        parts.moves().fall();
        p.vel.set(hit.dir.x * k, Math.max(4.5, hit.dir.y * k), hit.dir.z * k);
        if (flat(p.vel) > 0.5) p.yaw = headingOf(p.vel) + Math.PI;
      }
      me.stun = 0.26;
      me.to('stagger');
    }
    return 'hurt';
  }
  function die(hit: Hit) {
    me.drop();
    p.attack = null;
    p.lock = null;
    const k = Math.min(hit.knock, 9);
    parts.moves().fall();
    p.vel.set(hit.dir.x * k, 4 + Math.max(0, hit.dir.y * k), hit.dir.z * k);
    me.to('dead');
    g.sound.play('death', p.pos);
    g.hitstop(0.25);
    g.bus.emit('death', { who: p, by: hit.from, cause: hit.kind });
  }

  function seize(by: Entity, at: T.Object3D): boolean {
    if (g.cheats.god || p.seizedBy || p.move === 'dead' || p.move === 'dash' || c.mercy > 0 || me.since.escape < 1.5 || me.frozen) return false;
    me.drop();
    p.attack = null;
    p.lock = null;
    parts.moves().fall();
    p.seizedBy = by;
    p.struggle = 0;
    hold = at;
    kicked = 9;
    // The way it is already leaning when they are caught isn't a kick.
    Object.assign(wag, g.input.move);
    me.to('stagger');
    g.rigging.kick(q.copy(p.pos).sub(by.pos), 0.9);
    g.shake(0.75);
    g.sound.play('jaw-bite', p.pos);
    return true;
  }
  /** Has the stick been thrown over since last asked? */
  function wagged(): boolean {
    const { x, y } = g.input.move,
      far = Math.hypot(x, y);
    if (far < 0.3) wag.x = wag.y = 0;
    if (far < 0.6 || x * wag.x + y * wag.y > 0.2 * far * Math.hypot(wag.x, wag.y)) return false;
    wag.x = x;
    wag.y = y;
    return true;
  }
  /**
   * Caught. Any button, or throwing the stick about, is a kick: free in about four seconds at two a second, two at five.
   * Whatever has hold goes on biting meanwhile, so doing nothing is fatal.
   */
  function held(dt: number) {
    const by = p.seizedBy!;
    c.mercy = p.mercy = Math.max(0, c.mercy - dt);
    if (by.gone || (by.hp !== undefined && by.hp <= 0) || !hold) return free(false);
    hold.getWorldPosition(q);
    p.pos.lerp(q.addScaledVector(UP, -0.72), damp(30, dt));
    p.vel.set(0, 0, 0);
    p.grounded = false;
    p.yaw += turnTo(p.yaw, by.yaw + Math.PI / 2) * damp(8, dt);
    me.peak = p.pos.y;
    const i = g.input;
    let kick = wagged();
    for (const a of ['jump', 'strike', 'dash', 'use', 'line', 'aim', 'crouch', 'mend', 'lock'] as const)
      // Buffered, not pressed: a bite freezes the world for a moment, and a press in it must count.
      if (i.buffered(a, 0.12)) {
        i.consume(a);
        kick = true;
      }
    kicked += dt;
    let struggle = p.struggle ?? 0;
    if (kick) {
      // The longer the gather, the harder the kick, so a slow hand isn't lost.
      struggle += (0.084 + 0.084 * Math.min(kicked, 0.5)) * (1 + 1.6 * me.notion('soap'));
      kicked = 0;
      g.sound.play('swing', p.pos, { pitch: 1.4, gain: 0.5 });
      jerk = -jerk;
      g.rigging.kick(q.set(Math.cos(by.yaw) * jerk, 0.3, -Math.sin(by.yaw) * jerk), 0.4);
      me.noise(6, 'struggle');
    } else if (kicked > 0.7) struggle -= dt * 0.2;
    p.struggle = clamp(struggle, 0, 1);
    if (p.struggle >= 1) free(true);
  }
  function free(struggled: boolean) {
    const by = p.seizedBy;
    if (!by) return;
    p.seizedBy = null;
    p.struggle = 0;
    hold = null;
    me.since.escape = 0;
    me.stun = 0;
    // The hold may have been pushed through a wall: come out where there is room.
    g.solids.move(p.pos, q.set(0, 0.02, 0), p.radius, p.height);
    parts.moves().fall();
    if (!struggled) return;
    ahead(by.yaw + Math.PI / 2, to);
    p.vel.set(to.x * 5, 0, to.z * 5);
    parts.moves().toss(9);
    parts.moves().refresh();
    c.mercy = p.mercy = 1;
    if (by.hit) strike(by, 'strike', 2, to.negate().clone(), 4, undefined, 1.5);
  }

  return c;
}
