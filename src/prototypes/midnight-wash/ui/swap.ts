import { ArrowDown, ArrowRight, ArrowUp, ChevronsUp, Coins, Disc3, Dumbbell, Flame, Flashlight, Fuel, Gauge, Link, MoveHorizontal, Octagon, Package, Shield, ShipWheel, Siren, Snowflake, Spline, Swords, Tag, Thermometer, Wind, Wrench } from 'lucide';
import { h } from '../../../lib/dom';
import { type IconNode, icon } from '../../../lib/icon';
import { type Change, type Key, type Line, shortlist } from '../run/change';
import { HABITS, type Part } from '../run/parts';
import { yen } from '../run/run';
import { el, text } from './bits';
import { partSketch } from './things';

/** What changes on the car if you take this: the old part's picture turning into the new one, and one list of numbers. The same wherever a part can come or go. */

const PICTURES: [IconNode, Key[]][] = [
  [Flame, ['boostPower', 'boostCost', 'tunnelBoost', 'rainBoost', 'behindBoost', 'hotBoost', 'hurtBoost', 'nearNerve', 'slideNerve', 'nerveMax', 'nearFree', 'slideFree', 'passFree']],
  [Fuel, ['nerveDrip', 'wallNerve', 'rainNerve', 'tunnelNerve', 'oncomingNerve', 'behindNerve', 'aheadNerve', 'hotNerve', 'hitNerve']],
  [ChevronsUp, ['accel', 'hotPower', 'hurtPower', 'rainPower', 'tunnelPower', 'nervePower', 'slideKick']], [Gauge, ['top', 'wallScrub', 'slideScrub']], [Octagon, ['brake']], [ShipWheel, ['boostGrip']], [Spline, ['loose']],
  [Disc3, ['grip', 'rainGrip', 'hotGrip', 'fastGrip', 'brakeGrip', 'slideGrip', 'draftGrip']], [Snowflake, ['cooling', 'nearCool', 'slideCool', 'rainCool', 'tunnelCool']], [Thermometer, ['heatLimit', 'boostHeat', 'draftHeat', 'cookedTime']],
  [Shield, ['bodyMax', 'fragile', 'wallDamage', 'hitDamage', 'guard']], [Wrench, ['mend', 'nearHeal', 'slideHeal']], [Dumbbell, ['mass', 'bully']], [Link, ['chainTime', 'chainPower']], [MoveHorizontal, ['nearReach']], [Wind, ['draftReach', 'draftWide', 'draftPower', 'draftShield']],
  [Swords, ['nearSpirit', 'passSpirit', 'flashSpirit', 'theirDrain']], [Flashlight, ['flashClears']], [Siren, ['notice', 'shake']], [Package, ['jolt']], [Coins, ['cash', 'nearCash', 'kmCash', 'hitCash']], [Tag, ['price']],
];
const PICTURE = new Map(PICTURES.flatMap(([i, keys]) => keys.map((k) => [k, i] as const)));
/** As many lines as you can take in at a glance. */
const ROOM = 6;

/** The old one, small and faded, turning into the new one. With room to spare there's only the new one. `scrap` is what the old one fetches; `to` stands in for a new part when there isn't one. */
export function turns(c: Change, size: number, scrap = 0, to?: HTMLElement): HTMLElement {
  return el('mw-swap', c.off && el('mw-from', partSketch(c.off.id, Math.round(size * 0.46)), text('small', '', c.off.name), scrap > 0 && el('mw-coin', icon(Coins, 13), text('b', '', `+¥${yen(scrap)}`))), c.off && icon(ArrowRight, 18), to ?? (c.on && partSketch(c.on.id, size)));
}
const line = (l: Line, more: boolean): HTMLElement => el(`mw-change ${l.tone < 0 ? 'is-worse' : 'is-better'}${more ? ' is-more' : ''}`, icon(l.tone < 0 ? ArrowDown : ArrowUp, 14), icon(PICTURE.get(l.key) ?? Gauge, 14), h('span', {}, l.name, l.tag && h('i', { class: `mw-setdot s${l.dot}` })), text('b', '', l.value));
/** One line for every number that changes: gains, then losses. Past six, the biggest, and the rest when you look at it. */
export function changes(c: Change): HTMLElement {
  const top = shortlist(c.rows, c.rows.length > ROOM ? ROOM - 1 : ROOM), rest = c.rows.filter((l) => !top.includes(l));
  return el('mw-changes', ...c.rows.map((l) => line(l, rest.includes(l))), rest.length > 0 && el('mw-change mw-and', h('span', {}, rest.some((l) => l.tone > 0) && icon(ArrowUp, 14), rest.some((l) => l.tone < 0) && icon(ArrowDown, 14)), h('span', {}, `+${rest.length} more`)));
}
/** A finger held on a card opens its whole list, and then lifting it doesn't count as taking the part. True if that's what just happened. */
export function holds(b: HTMLElement, c: Change): () => boolean {
  let wait = 0, held = false; if (c.rows.length <= ROOM) return () => false;
  b.addEventListener('pointerdown', () => { held = false; clearTimeout(wait); wait = window.setTimeout(() => { held = true; b.classList.add('is-open'); }, 320); });
  for (const t of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(t, () => clearTimeout(wait)); b.addEventListener('contextmenu', (e) => e.preventDefault());
  return () => { const was = held; held = false; return was; };
}
/** One to three stars. */
export const grade = (p: Part): HTMLElement => { const s = h('span', { class: 'mw-grade', role: 'img', 'aria-label': `${p.tier} ${p.tier > 1 ? 'stars' : 'star'}` }); for (let i = 0; i < p.tier; i++) s.append(h('i')); return s; };
/** All of it in a few sentences, for people who can't see the arrows. */
export function spoken(c: Change, scrap = 0): string {
  const say = (t: 1 | -1): string => c.rows.filter((l) => l.tone === t).map((l) => `${l.name} ${l.value}`).join(', '), out: string[] = []; if (c.off) out.push(`Replaces ${c.off.name}`);
  if (say(1)) out.push(`Better: ${say(1)}`); if (say(-1)) out.push(`Worse: ${say(-1)}`); for (const t of c.made) out.push(`Completes the ${HABITS[t].word} set`); for (const t of c.broke) out.push(`Breaks the ${HABITS[t].word} set`);
  if (scrap) out.push(`¥${yen(scrap)} for scrap`); return `${out.join('. ')}.`;
}
