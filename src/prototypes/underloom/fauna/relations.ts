/**
 * How one animal sees another. The table of kinds is web.ts, and the hero is one row in it among the others: brains ask
 * `regard(self, other)` and never look at who `other` is.
 *
 * On top of the table every animal keeps its own opinion of every individual it has met (-1 hates .. 1 trusts), and
 * each species keeps a fainter shared one, which newcomers inherit: word gets round.
 */
import type { Entity, Species } from '../game/types';
import { allSpecies, breeds } from './breeds';
import type { Creature } from './creature';
import { web, type Bond, type Kind } from './web';

export type { Bond, Kind } from './web';
export interface Regard {
  bond: Bond;
  /** 0..1 how much it matters. */
  force: number;
}
/** The web turned round for looking up: self, other -> what and how much. */
export const relations = Object.fromEntries(
  allSpecies.map((s) => [
    s,
    Object.fromEntries(Object.entries(web[s]).flatMap(([bond, whom]) => Object.entries(whom).map(([kind, force]) => [kind, [bond, force]]))),
  ]),
) as Record<Species, Partial<Record<Kind, [Bond, number]>>>;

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
      if (other.tags.has('kept')) return { bond: 'tolerates', force: 0 };
      return o > 0.6 ? { bond: 'tolerates', force: o } : { bond, force: clamp(force * (1 - Math.max(0, o)) - Math.min(0, o) * 0.2) };
    case 'rivals':
      return { bond, force: clamp(force - o * 0.7) };
    default:
      if (o < -0.3) return { bond: breeds[self.species].fights ? 'rivals' : 'fears', force: clamp(-o * 1.1) };
      return o > 0.4 ? { bond: 'curious', force: o } : { bond, force };
  }
}
export function opinion(self: Creature, other: Entity): number {
  return clamp((self.opinions.get(other.id) ?? 0) + (self.society.fame.get(self.species + other.id) ?? 0), -1, 1);
}
/** Something happened between them. A little of it becomes common knowledge among its kind. */
export function opine(self: Creature, other: Entity, change: number) {
  self.opinions.set(other.id, clamp((self.opinions.get(other.id) ?? 0) + change, -1, 1));
  if (breeds[self.species].tells) return;
  const key = self.species + other.id,
    fame = self.society.fame;
  fame.set(key, clamp((fame.get(key) ?? 0) + change * 0.12, -0.5, 0.5));
}
/** Saw or heard `by` hurt `victim`. Friends of the victim mind; its enemies approve. */
export function witness(self: Creature, victim: Entity, by: Entity, weight: number) {
  if (self === victim || self === by) return;
  const kind = kindOf(victim);
  if (!kind || !kindOf(by)) return;
  const care = breeds[self.species].cares[kind] ?? 0;
  if (care) {
    opine(self, by, -care * weight * 0.7);
    if (breeds[self.species].fights) return;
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
