import * as T from 'three';
import type { Entity, Hit, HitKind, HitResult, V3 } from '../game/types';
import type { Creature } from '../fauna/creature';
import { applyElement, chemistry } from '../sim/elements';
import { pickup } from '../sim/goods/pickup';
import { STAND, UP, type Me } from './me';
import type { Head, Swing } from './heads';
import type { Pins } from './pins';

/** What the notions do that isn't a matter of legs: the ones that keep time, bear a grudge, or go off. */
export interface Tricks {
  update(dt: number): void;
  draw(dt: number): void;
  /** The button went down for a blow. */
  begun(): void;
  /** The Crook is passing in front: remember it, for whoever is following. */
  swung(s: Swing, reach: number, damage: number): void;
  /** How much a blow is worth, given who it is for and how far along the Crook they are, 0 at the hand .. 1 at the tip. */
  worth(e: Entity, kind: HitKind, along: number): number;
  /** It landed. */
  landed(e: Entity, kind: HitKind, at: V3, r: HitResult, last: boolean): void;
  /** Something is about to hurt. True if it doesn't, after all. */
  spared(hit: Hit): boolean;
  /** It did. */
  hurt(): void;
  mended(): void;
}
/** Metronome: 143 to the minute. */
export const TICK = 60 / 143;
const ON = 0.085; // seconds either side that count

export function makeTricks(me: Me, parts: { pins(): Pins; head(): Head }): Tricks {
  const { p, g } = me;
  const a = new T.Vector3(),
    b = new T.Vector3(),
    q = new T.Vector3(),
    fwd = new T.Vector3(),
    soot = new T.Color(0x57525f),
    spark = new T.Color(0x9df0e0),
    brass = new T.Color(0xffdc8a);
  /* metronome */
  let clock = 0,
    ticking = 0,
    onBeat = false;
  /* and the rest of them */
  let quilt = 0,
    sprout = 0,
    puffed = false,
    charged = 0,
    empty = 0,
    gap = 0;
  const cloud: { at: V3; t: number }[] = [];
  const arcs: { a: V3; b: V3; t: number }[] = [];
  /** What the partner has still to do. */
  const steps: { t: number; pos: V3; yaw: number; s: Swing; reach: number; damage: number; done: boolean }[] = [];

  const beasts = (at: V3, r: number) => g.things.near(at, r, 'creature').filter((e) => !e.gone && !!e.hit && !e.resident);
  /** Has it any idea? */
  const unaware = (e: Entity) => {
    const c = e as Partial<Creature>;
    return !!c.senses && !c.dead && c.target !== p && (c.senses.ghosts.get(p.id)?.certainty ?? 0) < 0.45;
  };

  function update(dt: number) {
    /* the tick, while there is something to keep time for */
    if (me.notion('metronome')) {
      const was = clock;
      clock = (clock + dt) % TICK;
      ticking = beasts(p.pos, 13).some((e) => e.target === p) || me.since.hit < 2.5 ? 1.5 : Math.max(0, ticking - dt);
      if (ticking && clock < was) g.sound.play('notion.tick', p.pos);
    }
    if (quilt > 0 && (quilt -= dt) <= 0) {
      g.sound.play('get.sewn', p.pos, { gain: 0.5 });
      g.fx.burst('thread', a.copy(p.pos).addScaledVector(UP, 0.9), { count: 14, color: 0xb0685a, speed: 2 });
    }
    if (charged > 0) charged -= dt;
    /* green things like a soaking */
    if (me.notion('seed') && p.hp > 0 && p.hp < p.hpMax && ((p.matter?.wet ?? 0) > 0.3 || p.deep || p.move === 'swim')) {
      if ((sprout += dt) > 8) {
        sprout = 0;
        p.heal(1);
        g.sound.play('mend', p.pos, { gain: 0.6, pitch: 1.25 });
        g.fx.burst('thread', a.copy(p.pos).addScaledVector(UP, 1.15), { count: 10, color: 0x8fb04a, speed: 1.6 });
      }
    } else sprout = Math.max(0, sprout - dt * 0.5);
    /* the pincushion wants them back */
    empty = me.notion('cushion') && p.pinsMax && p.pins === 0 && !p.aiming && p.move !== 'pole' ? empty + dt : 0;
    if (empty > 0.9) {
      empty = 0;
      parts.pins().recallAll();
    }
    if (me.notion('eyelet')) bridge(dt);
    for (const s of steps) if ((s.t -= dt) <= 0 && !s.done) follow(s);
    while (steps.length && steps[0].t < -0.24) steps.shift();
  }
  /** Two pins standing near each other: the air between them isn't empty. */
  function bridge(dt: number) {
    if ((gap -= dt) > 0) return;
    gap = 0.85;
    const up = g.things.tagged('pin').filter((e) => (e as Entity & { state?: string }).state === 'stuck' || (e as Entity & { state?: string }).state === 'flesh');
    for (let i = 0; i < up.length; i++)
      for (let k = i + 1; k < up.length; k++) {
        const from = up[i].focus!(new T.Vector3()),
          to = up[k].focus!(new T.Vector3()),
          d = from.distanceTo(to);
        if (d > 7.5 || !g.solids.sight(from, to)) continue;
        arcs.push({ a: from, b: to, t: 0.3 });
        g.sound.play('shock', a.copy(from).lerp(to, 0.5), { gain: 0.3, pitch: 1.5 });
        for (const e of g.things.near(a, d / 2 + 0.6)) {
          if (e === p || e === up[i] || e === up[k] || !e.matter || e.resident) continue;
          b.copy(to).sub(from);
          const m = Math.min(1, Math.max(0, q.copy(e.pos).setY(e.pos.y + e.height / 2).sub(from).dot(b) / (d * d)));
          q.copy(from).addScaledVector(b, m);
          if (Math.hypot(q.x - e.pos.x, q.z - e.pos.z) < e.radius + 0.35 && q.y > e.pos.y - 0.3 && q.y < e.pos.y + e.height + 0.4) applyElement(e, 'charge', 0.8, g, p);
        }
      }
  }

  function begun() {
    onBeat = !!me.notion('metronome') && ticking > 0 && Math.min(clock, TICK - clock) < ON;
  }
  function swung(s: Swing, reach: number, damage: number) {
    if (!me.notion('partner')) return;
    steps.push({ t: 0.24, pos: p.pos.clone(), yaw: p.yaw, s, reach, damage: Math.max(1, Math.round(damage * 0.45)), done: false });
  }
  /** Half a beat late, in the same place. */
  function follow(s: (typeof steps)[number]) {
    s.done = true;
    fwd.set(Math.sin(s.yaw), 0, Math.cos(s.yaw));
    a.copy(s.pos).addScaledVector(UP, 0.72);
    g.fx.arc(a.clone().addScaledVector(fwd, 0.25), fwd.clone(), UP.clone().applyAxisAngle(fwd, s.s.roll), s.reach - 0.25, 0x6f6878);
    g.sound.play('swing', s.pos, { gain: 0.45, pitch: 0.7 });
    for (const e of beasts(a, s.reach)) {
      q.copy(e.pos).sub(s.pos).setY(0);
      const d = q.length() || 1;
      if (d > e.radius + 0.4 && q.dot(fwd) / d < s.s.arc) continue;
      const at = a.clone().lerp(b.copy(e.pos).setY(e.pos.y + e.height / 2), 0.8),
        hit: Hit = { kind: 'strike', damage: s.damage, from: p, at, dir: q.divideScalar(d).clone(), knock: 2 },
        r = e.hit!(hit, g);
      g.bus.emit('hit', { target: e, hit, result: r });
      if (r === 'none') continue;
      g.sound.play('hit', at, { gain: 0.5, pitch: 0.75 });
      g.fx.burst('dust', at, { count: 6, color: 0x57525f });
    }
  }

  function worth(e: Entity, kind: HitKind, along: number): number {
    let k = 1;
    if (me.notion('metronome') && ticking > 0 && kind === 'strike') {
      k *= onBeat ? 1.8 : 0.85;
      if (onBeat) g.sound.play('notion.tick-hit', e.pos);
    }
    if (me.notion('tape') && kind === 'strike') k *= along > 0.68 ? 1.5 : 0.8;
    if (me.notion('muffle') && (kind === 'strike' || kind === 'plunge' || kind === 'pin') && e.tags.has('creature') && unaware(e)) {
      k *= 3;
      g.fx.burst('lint', a.copy(e.pos).setY(e.pos.y + e.height), { count: 8, color: 0x4f7a58 });
      g.hitstop(0.05);
    }
    return k;
  }
  function landed(e: Entity, kind: HitKind, at: V3, r: HitResult, last: boolean) {
    if (kind === 'pin' || r === 'none') return;
    const m = p.matter;
    if (charged > 0) {
      charged = 0;
      applyElement(e, 'charge', 1, g, p);
    }
    if (me.notion('salt') && m && e.matter) {
      if (m.wet > 0.25) applyElement(e, 'wet', 0.9, g, p);
      if (m.heat > 0.25) applyElement(e, 'heat', 1, g, p);
      if (m.charge > 0.15) applyElement(e, 'charge', 0.8, g, p);
    }
    if (last && me.notion('bobbin') && p.thread >= p.threadMax && e.tags.has('creature')) {
      applyElement(e, 'snared', 1, g, p);
      g.fx.burst('thread', at, { count: 14, color: 0xe9b44c, speed: 3 });
    }
    if (me.notion('magpie') && e.tags.has('creature') && (last || r === 'dead' || kind === 'plunge') && Math.random() < (r === 'dead' ? 1 : 0.4))
      pickup(g, 'lint', a.copy(at).addScaledVector(UP, 0.2).clone(), r === 'dead' ? 3 : 1);
  }

  function spared(hit: Hit): boolean {
    if (hit.kind === 'shock' && me.notion('lightningrod')) {
      p.thread = p.threadMax;
      charged = 12;
      g.sound.play('shock', p.pos, { pitch: 0.8 });
      g.fx.burst('spark', a.copy(p.pos).addScaledVector(UP, STAND), { count: 22, speed: 5 });
      return true;
    }
    if (me.notion('patchwork') && quilt <= 0 && hit.kind !== 'drown' && hit.kind !== 'fall') {
      quilt = 30;
      g.sound.play('line-snap', p.pos, { pitch: 0.7 });
      g.fx.burst('lint', a.copy(p.pos).addScaledVector(UP, 0.9), { count: 22, color: 0xb0685a, speed: 4 });
      g.hitstop(0.07);
      return true;
    }
    return false;
  }
  function hurt() {
    if (!me.notion('spore') || puffed) return;
    puffed = true;
    const at = p.pos.clone().addScaledVector(UP, 0.6);
    g.sound.play('steam', at, { pitch: 0.7 });
    for (let i = 0; i < 9; i++) cloud.push({ at: at.clone().add(q.set(Math.sin(i * 2.4) * (0.5 + 0.22 * i), 0.1 + 0.12 * (i % 4), Math.cos(i * 2.4) * (0.5 + 0.22 * i))), t: 0 });
    for (const e of beasts(at, 3.4)) applyElement(e, 'snared', 1, g, p);
  }

  function draw(dt: number) {
    const { strokes } = chemistry(g);
    if (ticking > 0 && me.notion('metronome')) {
      // A bright bead at the belt that swells on the beat.
      const k = Math.exp(-clock * 11);
      a.copy(p.pos).addScaledVector(UP, 0.62).add(q.set(-Math.cos(p.yaw), 0, Math.sin(p.yaw)).multiplyScalar(0.2));
      strokes.card(a, 0.24 + 0.5 * k, 'halo', 0, brass, 0.25 + 0.7 * k, 1);
    }
    if (charged > 0) {
      me.hero.tip.getWorldPosition(a);
      const f = Math.floor(g.time * 24);
      for (let i = 0; i < 2; i++) strokes.line(q.copy(a).add(b.set(Math.sin(f * 2.1 + i * 3), Math.cos(f * 1.7 + i), Math.sin(f * 3.3 + i)).multiplyScalar(0.22)), a, 0.12, 'arc', f + i, spark, 1, 0.7);
    }
    for (const c of arcs) {
      c.t -= dt;
      const n = Math.max(2, Math.round(c.a.distanceTo(c.b) / 0.7)),
        f = Math.floor(g.time * 30);
      a.copy(c.a);
      for (let i = 1; i <= n; i++) {
        q.copy(c.a).lerp(c.b, i / n);
        if (i < n) q.add(b.set(Math.sin(f * 3.1 + i * 1.7), Math.sin(f * 2.3 + i * 2.9), Math.cos(f * 1.9 + i * 2.1)).multiplyScalar(0.12));
        strokes.line(a, q, 0.26, 'arc', f + i, spark, Math.min(1, c.t * 6), 0.7);
        a.copy(q);
      }
    }
    while (arcs.length && arcs[0].t <= 0) arcs.shift();
    for (const c of cloud) {
      c.t += dt;
      const k = c.t / 1.6;
      soot.setHex(0xcdbfa0);
      strokes.card(c.at, 0.7 + k * 1.3, 'puff', (c.at.x * 7) | 0, soot, 0.8 * (1 - k) ** 1.5, -1);
    }
    while (cloud.length && cloud[0].t > 1.6) cloud.shift();
    soot.setHex(0x57525f);
    for (const s of steps) {
      // Somebody drawn quickly with the side of the charcoal.
      const show = s.t > 0 ? 0.35 + 0.4 * (1 - s.t / 0.24) : Math.max(0, 0.85 + s.t * 4);
      const at = (side: number, y: number, z: number, out: V3) => out.set(s.pos.x + Math.sin(s.yaw) * z + Math.cos(s.yaw) * side, s.pos.y + y, s.pos.z + Math.cos(s.yaw) * z - Math.sin(s.yaw) * side);
      const k = s.t > 0 ? -1 : 1;
      const limb = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, w: number) => strokes.line(at(x0, y0, z0, a), at(x1, y1, z1, b), w, 'thread', 0, soot, show, 0);
      limb(0.1, 0.02, -0.22, 0.05, 0.5, 0, 0.26);
      limb(-0.1, 0.02, 0.24, -0.05, 0.5, 0, 0.26);
      limb(0, 0.48, 0, 0, 0.95, 0.06, 0.6);
      limb(0, 0.98, 0.08, 0, 1.32, 0.08, 0.72);
      limb(-0.12, 0.88, 0.05, -0.34 * k, 0.84, 0.36, 0.2);
      limb(-0.34 * k, 0.84, 0.36, -1.0 * k, 0.95, 0.95, 0.14);
    }
  }
  return { update, draw, begun, swung, worth, landed, spared, hurt, mended: () => (puffed = false) };
}
