/**
 * Who is what to whom. This table is the only place an animal's attitude to a kind is written down, and the hero is
 * one row among the others: brains ask `regard(self, other)` and never look at who `other` is.
 *
 * On top of the table every animal keeps its own opinion of every individual it has met (-1 hates .. 1 trusts), and
 * each species keeps a fainter shared one, which newcomers inherit: word gets round.
 */
import type { Entity, Species } from '../game/types';
import type { Creature } from './creature';

export type Kind = Species | 'hero' | 'people';
export type Bond =
  | 'eats'
  | 'fears'
  | 'rivals' // drives it off, or fights it
  | 'mobs' // gangs up to harass it
  | 'curious' // comes to look
  | 'tolerates' // may stand near
  | 'ignores';
export interface Regard {
  bond: Bond;
  /** 0..1 how much it matters. */
  force: number;
}
type Row = Partial<Record<Kind, [Bond, number]>>;

export const relations: Record<Species, Row> = {
  nib: {
    nib: ['tolerates', 0.6],
    shuttlejaw: ['fears', 1],
    snips: ['fears', 0.3],
    heddle: ['tolerates', 0.9],
    beadle: ['fears', 0.4],
    hero: ['fears', 0.5],
    people: ['tolerates', 0.3],
  },
  shuttlejaw: {
    nib: ['eats', 0.8],
    shuttlejaw: ['rivals', 0.7],
    snips: ['eats', 0.35],
    heddle: ['ignores', 0],
    beadle: ['fears', 0.35],
    hero: ['eats', 0.85],
    people: ['ignores', 0],
  },
  snips: {
    nib: ['ignores', 0],
    shuttlejaw: ['mobs', 0.75],
    snips: ['tolerates', 0.5],
    heddle: ['curious', 0.3],
    beadle: ['ignores', 0],
    hero: ['curious', 0.5],
    people: ['ignores', 0],
  },
  heddle: {
    nib: ['tolerates', 0.4],
    shuttlejaw: ['ignores', 0],
    snips: ['ignores', 0],
    heddle: ['tolerates', 0.4],
    beadle: ['ignores', 0],
    hero: ['tolerates', 0.2],
    people: ['tolerates', 0.2],
  },
  // A Beadle minds nobody until they make a noise; see hears() in beadle.ts.
  beadle: {
    nib: ['tolerates', 0.1],
    shuttlejaw: ['tolerates', 0.1],
    snips: ['tolerates', 0.1],
    heddle: ['tolerates', 0.3],
    beadle: ['tolerates', 0.8],
    hero: ['tolerates', 0.1],
    people: ['tolerates', 0.6],
  },
};

/** Whose hurts it takes personally. */
const cares: Record<Species, Partial<Record<Kind, number>>> = {
  nib: { nib: 0.45, heddle: 0.8 },
  shuttlejaw: {},
  snips: { snips: 0.7 },
  heddle: { heddle: 1, nib: 0.5 },
  beadle: { beadle: 0.7, people: 0.7 },
};
/** What a wronged animal does about it. */
const fights: Record<Species, boolean> = { nib: false, shuttlejaw: true, snips: true, heddle: false, beadle: true };

export function kindOf(e: Entity): Kind | null {
  if (e.tags.has('player')) return 'hero';
  if (e.tags.has('npc')) return 'people';
  return e.kind in relations ? (e.kind as Species) : null;
}
const nothing: Regard = { bond: 'ignores', force: 0 };
const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));

/** How `self` sees `other` right now: the table, bent by what has happened between them. */
export function regard(self: Creature, other: Entity): Regard {
  const kind = kindOf(other);
  if (!kind || other === self) return nothing;
  const [bond, force] = relations[self.species][kind] ?? ['ignores', 0];
  const o = opinion(self, other);
  switch (bond) {
    case 'fears': {
      const f = clamp(force - o * 0.9);
      if (f > 0.12) return { bond, force: f };
      return { bond: o > 0.4 ? 'curious' : 'tolerates', force: clamp(o) };
    }
    case 'eats':
    case 'mobs':
      return o > 0.6 ? { bond: 'tolerates', force: o } : { bond, force: clamp(force * (1 - Math.max(0, o)) - Math.min(0, o) * 0.2) };
    case 'rivals':
      return { bond, force: clamp(force - o * 0.7) };
    default:
      if (o < -0.3) return { bond: fights[self.species] ? 'rivals' : 'fears', force: clamp(-o * 1.1) };
      return o > 0.4 ? { bond: 'curious', force: o } : { bond, force };
  }
}
export function opinion(self: Creature, other: Entity): number {
  return clamp((self.opinions.get(other.id) ?? 0) + (self.society.fame.get(self.species + other.id) ?? 0), -1, 1);
}
/** Something happened between them. A little of it becomes common knowledge among its kind. */
export function opine(self: Creature, other: Entity, change: number) {
  self.opinions.set(other.id, clamp((self.opinions.get(other.id) ?? 0) + change, -1, 1));
  const key = self.species + other.id,
    fame = self.society.fame;
  fame.set(key, clamp((fame.get(key) ?? 0) + change * 0.12, -0.5, 0.5));
}
/** Saw or heard `by` hurt `victim`. Friends of the victim mind; its enemies approve. */
export function witness(self: Creature, victim: Entity, by: Entity, weight: number) {
  if (self === victim || self === by) return;
  const kind = kindOf(victim);
  if (!kind || !kindOf(by)) return;
  const care = cares[self.species][kind] ?? 0;
  if (care) {
    opine(self, by, -care * weight * 0.7);
    if (fights[self.species]) return;
    self.fright = { who: by, until: self.game.time + 5 + 6 * weight };
    self.needs.fear = clamp(self.needs.fear + care * weight * 1.5);
    self.senses.told(by, by.pos, 0.9);
    return;
  }
  const r = regard(self, victim);
  if (r.bond === 'fears' || r.bond === 'mobs') opine(self, by, r.force * weight * 0.35);
}
/** Grudges and gratitude both fade; about half is left after four minutes. */
export function fade(self: Creature, dt: number) {
  const k = Math.exp(-dt / 340);
  for (const [id, v] of self.opinions) {
    if (Math.abs(v) < 0.03) self.opinions.delete(id);
    else self.opinions.set(id, v * k);
  }
}
