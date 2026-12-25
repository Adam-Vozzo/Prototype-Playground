/**
 * What an animal knows. It never reads the world directly: it reads its ghosts, one per thing it has noticed.
 * While you are in view the ghost is pinned to you. When you slip away the ghost runs on by the animal's guess,
 * stops, and is hunted around for until the animal gives up.
 */
import * as T from 'three';
import type { Entity, Events, V3 } from '../game/types';
import { focusOf } from '../game/registry';
import type { Creature } from './creature';
import { kindOf, regard } from './relations';

export interface Ghost {
  who: Entity;
  pos: V3;
  vel: V3;
  /** 0..1; 1 = looking straight at it. */
  certainty: number;
  /** Builds while something is half seen. Becomes knowledge at 1. */
  notice: number;
  visible: boolean;
  /** In sight this moment, even if it hasn't sunk in yet. */
  glimpsed: boolean;
  seenAt: number;
}
export interface Heard {
  at: V3;
  /** 0..1 at this animal's ears. */
  loud: number;
  kind: string;
  source: Entity | null;
  when: number;
}
const FORGET = 12;
const GUESS = 1.5;
const eye = new T.Vector3();
const spot = new T.Vector3();
const to = new T.Vector3();

/** 0 hidden .. 1 in plain view. The hero works out their own; for the rest it depends on moving, hiding and shade. */
export function exposure(e: Entity, self: Creature): number {
  const own = (e as { visibility?: number }).visibility;
  if (own !== undefined) return own;
  return self.game.solids.zone('shade', e.pos) ? 0.5 : 1;
}

export class Senses {
  ghosts = new Map<number, Ghost>();
  /** Most interesting recent sound. */
  heard: Heard | null = null;
  private owner: Creature;
  constructor(owner: Creature) {
    this.owner = owner;
  }

  /** Look around. Called about five times a second. */
  look(dt: number) {
    const c = this.owner,
      { game, society } = c,
      keen = game.tuning.life?.senses ?? 1,
      sight = c.nature.sight,
      asleep = c.asleep;
    c.eyes(eye);
    const fx = Math.sin(c.gaze),
      fz = Math.cos(c.gaze);
    for (const g of this.ghosts.values()) g.visible = g.glimpsed = false;
    if (!asleep)
      for (const e of society.bodies) {
        if (e === c || e.gone || e.carriedBy === c) continue;
        focusOf(e, spot);
        to.copy(spot).sub(eye);
        const range = sight.range * keen * (c.tucked ? 0.2 : 1),
          d = to.length();
        if (d > range || (e as Partial<Creature>).tucked || (c.rapt !== null && d > c.rapt && e === game.player)) continue;
        const r = regard(c, e);
        if (r.bond === 'ignores') continue;
        const old = this.ghosts.get(e.id);
        // Three cones in one: tight circle always, wide view if known already, else in front.
        const flat = Math.hypot(to.x, to.z) || 1,
          facing = (to.x * fx + to.z * fz) / flat;
        if (d > 1.8 && facing < (old && old.certainty > 0.4 ? sight.cone - 0.3 : sight.cone)) continue;
        const shown = exposure(e, c) * (0.65 + 0.35 * Math.min(1, e.vel.length() / 2.5));
        const near = 1 - d / range;
        if (d > 1.8 && shown * (0.35 + near) < 0.12) continue;
        if (!game.solids.sight(eye, spot) || society.veiled(eye, spot)) continue;
        const g = old ?? this.ghost(e);
        g.glimpsed = true;
        g.notice = Math.min(1, g.notice + (dt / 0.7) * (d < 1.8 ? 3 : shown * (0.3 + near * 1.6)));
        if (g.notice >= 1 || g.certainty > 0.45) {
          g.visible = true;
          g.certainty = 1;
          g.seenAt = game.time;
          g.pos.copy(e.pos);
          g.vel.copy(e.vel);
        } else if (g.notice > 0.4 && g.certainty < 0.3) {
          // A shape at the edge of sight: worth a look, not worth running from.
          g.certainty = 0.3;
          g.pos.copy(e.pos);
          g.vel.set(0, 0, 0);
          g.seenAt = game.time;
        }
      }
    for (const [id, g] of this.ghosts) {
      if (g.who.gone) {
        this.ghosts.delete(id);
        continue;
      }
      if (g.visible) continue;
      if (!g.glimpsed) g.notice = Math.max(0, g.notice - dt * 0.15);
      const since = game.time - g.seenAt;
      if (since < GUESS) {
        spot.copy(g.pos).addScaledVector(g.vel, dt);
        spot.y += 0.4;
        to.copy(g.pos).setY(g.pos.y + 0.4);
        if (g.vel.lengthSq() > 0.2 && game.solids.sight(to, spot)) g.pos.copy(spot).setY(spot.y - 0.4);
      }
      g.certainty -= dt / (FORGET * (c.asleep ? 0.4 : 1));
      if (g.certainty < 0) g.certainty = 0;
      if (!g.certainty && !g.notice) this.ghosts.delete(id);
    }
    if (this.heard && game.time - this.heard.when > 10) this.heard = null;
  }

  private ghost(who: Entity): Ghost {
    const g: Ghost = {
      who,
      pos: who.pos.clone(),
      vel: new T.Vector3(),
      certainty: 0,
      notice: 0,
      visible: false,
      glimpsed: false,
      seenAt: this.owner.game.time,
    };
    this.ghosts.set(who.id, g);
    return g;
  }
  /** Told about something rather than seeing it: a cry, a ring, a blow in the back. */
  told(who: Entity, at: V3, certainty: number) {
    if (who === this.owner || !kindOf(who)) return;
    const g = this.ghosts.get(who.id) ?? this.ghost(who);
    if (g.visible || g.certainty > certainty) return;
    g.pos.copy(at);
    g.vel.set(0, 0, 0);
    g.certainty = certainty;
    g.seenAt = this.owner.game.time;
  }

  /** Perceived for certain, here and now, by whatever sense. */
  felt(who: Entity) {
    const { rapt, game, pos } = this.owner;
    if (rapt !== null && who === game.player && who.pos.distanceTo(pos) > rapt) return;
    const g = this.ghosts.get(who.id) ?? this.ghost(who);
    g.visible = g.glimpsed = true;
    g.certainty = g.notice = 1;
    g.seenAt = this.owner.game.time;
    g.pos.copy(who.pos);
    g.vel.copy(who.vel);
  }

  /** Returns how loud it was here, 0 = not heard. */
  hear(n: Events['noise']): number {
    const c = this.owner;
    if (n.source === c) return 0;
    c.eyes(eye);
    const reach = n.radius * c.nature.hearing * (c.game.tuning.life?.senses ?? 1) * (c.asleep ? 0.5 : 1),
      d = eye.distanceTo(n.at);
    if (d > reach) return 0;
    spot.copy(n.at).setY(n.at.y + 0.4);
    const loud = 1 - d / (c.game.solids.sight(eye, spot) ? reach : reach * 0.6);
    if (loud <= 0) return 0;
    if (!this.heard || loud >= this.heard.loud * 0.8 || c.game.time - this.heard.when > 4)
      this.heard = { at: n.at.clone(), loud, kind: n.kind, source: n.source, when: c.game.time };
    if (n.source && !(c.rapt !== null && n.source === c.game.player && loud < 0.45)) {
      const r = regard(c, n.source);
      if (r.bond !== 'ignores' && r.bond !== 'tolerates') {
        // A sound says roughly where, never exactly.
        const off = (1 - loud) * 3;
        spot.copy(n.at);
        spot.x += (c.rand() - 0.5) * off;
        spot.z += (c.rand() - 0.5) * off;
        this.told(n.source, spot, 0.3 + 0.35 * loud);
      }
    }
    return loud;
  }
  /** Been there, nobody home: lower hopes and try close by. */
  missed(g: Ghost) {
    g.certainty -= 0.3;
    const c = this.owner,
      next = c.stroll(g.pos, 2 + c.rand() * 4);
    if (next) g.pos.copy(next);
  }
}
