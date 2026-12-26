/**
 * Dealing with Tatters from outside: what a stall swaps, who stands guard, what counts as rude, what a band thinks of you, and who has been hired.
 * Rooms, shops and the ui use this. It doesn't load the animal.
 *
 *   stall(tatter, at, yaw, [{ gives: ware('spool', 'a spool'), wants: ware('mushroom', 'a mushroom') }]);
 *   post(tatter, { at: cup, radius: 4 });
 *   noticed(game, hero, bed, -0.3);        // whoever saw it thinks less of you, and will say so to the others
 *   standing(tatter, hero)                 // -1 hates .. 1 trusts
 *
 * A band is everybody who shares a home. What one of them sees is its own business until it has found another and told it; if it
 * never gets that far, nobody knows. What has been told is kept in the save, and moves by half at most between two Beats.
 */
import type { Entity, Game, V3 } from '../game/types';
import { root } from '../game/bus';
import { prop, type PropKind } from '../sim/props';
import { pickup } from '../sim/goods/pickup';
import { notions } from '../sim/notions';
import { payLint } from '../sim/purse';
import type { Creature } from './creature';
import { mushroom } from './crop';
import { opine, opinion } from './relations';
import { clamp, societyOf } from './society';

export interface Ware {
  /** 'lint', 'mushroom', a pickup ('stitch', 'food', a notion's id: those win over props of the same name), a prop, any `kind` of thing you can carry, or a flag '#key'. */
  what: string;
  count: number;
  /** As it reads in a sentence: 'a mushroom', '5 lint'. */
  name: string;
  /** Does the customer have it here? */
  have(game: Game, at: V3): boolean;
  /** Hand it over. */
  take(game: Game, at: V3, to: Creature): void;
  /** Make one to lie on the mat. It must keep still while `carriedBy` is set, and is let go of when it is yours. */
  make(game: Game, at: V3): Entity;
}
export interface Swap {
  gives: Ware;
  wants: Ware;
  /** How many times. Default 1. */
  times?: number;
  done?(game: Game): void;
}
export interface Stall {
  at: V3;
  yaw: number;
  swaps: Swap[];
  /** Which swap is on the mat. Past the end: sold out. */
  now: number;
  sold: number;
}
export interface Post {
  at: V3;
  /** Anybody nearer than this is told to go away, and then made to. */
  radius: number;
  /** Who may pass. */
  lets?(who: Entity): boolean;
}

/** Things of this kind in reach of `at`: in somebody's arms or on the floor. */
function lying(game: Game, what: string, at: V3): Entity[] {
  const p = game.player;
  return game.things.all.filter((e) => e.kind === what && !e.gone && !e.interact?.label.startsWith('Swap') && (e.carriedBy ? p.carrying === e : e.pos.distanceToSquared(at) < 2.4 * 2.4));
}
/** Something that can change hands. Give `more` for things with ways of their own, such as a planned item. */
export function ware(what: string, name: string, count = 1, more: Partial<Ware> = {}): Ware {
  return {
    what,
    name,
    count,
    have(game, at) {
      if (what === 'lint') return game.player.lint >= count;
      if (what[0] === '#') return !!game.save.flags[what] || !!game.save.events[what];
      return lying(game, what, at).length >= count;
    },
    take(game, at, to) {
      if (what === 'lint') return void payLint(game, -count);
      if (what[0] === '#') return;
      for (const e of lying(game, what, at).slice(0, count)) {
        if (game.player.carrying === e) game.player.carrying = null;
        e.carriedBy = null;
        if (!to.grab(e)) e.gone = true;
      }
    },
    make(game, at) {
      if (what === 'mushroom') return mushroom(game, at);
      if (what === 'lint' || what === 'stitch' || what === 'food' || what in notions) return pickup(game, what, at, count);
      return prop(game, what as PropKind, at);
    },
    ...more,
  };
}

const stalls = new WeakMap<Entity, Stall>(),
  posts = new WeakMap<Entity, Post>(),
  hired = new WeakMap<Entity, { by: Entity; until: number }>();
/** Give a Tatter a place to trade from. It lays out one swap at a time, in order. Again, with other swaps, to restock. */
export function stall(who: Entity, at: V3, yaw: number, swaps: Swap[]): Stall {
  const s = { at: at.clone(), yaw, swaps, now: 0, sold: 0 };
  stalls.set(who, s);
  return s;
}
export const stallOf = (who: Entity) => stalls.get(who);
export function post(who: Entity, p: Post | null) {
  if (p) posts.set(who, p);
  else posts.delete(who);
}
export const postOf = (who: Entity) => posts.get(who);
/** What it is offering now, for whoever draws it. Null when it has nothing out. */
export function dealOf(who: Entity, game: Game): (Swap & { have: boolean }) | null {
  const s = stalls.get(who),
    swap = s?.swaps[s.now];
  return swap ? { ...swap, have: swap.wants.have(game, s.at) } : null;
}
/** It goes where `by` goes, and minds who bothers them, for this long. 0 lets it go. */
export function hire(who: Entity, by: Entity, seconds: number, now: number) {
  if (seconds > 0) hired.set(who, { by, until: now + seconds });
  else hired.delete(who);
}
export const hiredBy = (who: Entity, now: number) => {
  const h = hired.get(who);
  return h && h.until > now && !h.by.gone ? h : null;
};

/* ---------- what is known ---------- */

export interface Band {
  key: string;
  /** What everybody has been told about each individual, -1..1, and how far that has moved since the last Beat. */
  told: Map<number, number>;
  moved: Map<number, number>;
}
const bands = new WeakMap<Game, Map<string, Band>>();
const keyOf = (c: Creature) => {
  const { area } = c.game;
  return `band:${c.home?.min.toArray().map(Math.round).join() ?? area.id}`;
};
export function bandOf(c: Creature): Band {
  const game = root(c.game);
  let all = bands.get(game);
  if (!all) {
    bands.set(game, (all = new Map()));
    const kept = all;
    game.bus.on('cycle', ({ phase }) => {
      if (phase === 'hush') for (const b of kept.values()) b.moved.clear();
    });
    // Put up afresh, a place remembers only what is in the save.
    game.bus.on('area', () => kept.clear());
  }
  const key = keyOf(c);
  let b = all.get(key);
  if (!b) {
    all.set(key, (b = { key, told: new Map(), moved: new Map() }));
    const kept = c.society.grounds.size && game.save.flags[key];
    if (kept) b.told.set(game.player.id, kept / 100);
  }
  return b;
}
/** Somebody has said what they think. The band moves towards it, but only so far in one day. */
export function settle(c: Creature, about: Entity, view: number) {
  const b = bandOf(c),
    game = root(c.game),
    was = b.told.get(about.id) ?? 0,
    moved = b.moved.get(about.id) ?? 0,
    change = clamp(moved + (view - was) * 0.75, -0.5, 0.5) - moved;
  b.told.set(about.id, clamp(was + change, -1, 1));
  b.moved.set(about.id, moved + change);
  // The Sampler and Selvage start afresh each time.
  if (about === game.player && c.society.grounds.size) game.save.flags[b.key] = Math.round(b.told.get(about.id)! * 100);
}
/** What a Tatter thinks of somebody. */
export const standing = (tatter: Creature, about: Entity) => opinion(tatter, about);
/**
 * Something was done where Tatters could see it. Negative is rude, positive is kind; 0.3 is a trampled row, 0.6 is theft. Says how many saw.
 * Blows and killings are noticed without this.
 */
export function noticed(game: Game, by: Entity, at: V3, change: number, reach = 16): number {
  let n = 0;
  for (const c of societyOf(game).creatures) {
    if (c.species !== 'tatter' || c.dead || c.asleep || c.pos.distanceToSquared(at) > reach * reach) continue;
    if (!c.senses.ghosts.get(by.id)?.visible) continue;
    opine(c, by, change);
    n++;
  }
  return n;
}
