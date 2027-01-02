import { ArrowDown, ArrowRight, ArrowUp, ChevronsUp, Coins, Disc3, Dumbbell, Flame, Flashlight, Fuel, Gauge, Link, MoveHorizontal, Octagon, Package, Puzzle, Shield, ShipWheel, Siren, Snowflake, Spline, Swords, Tag, Thermometer, Wind, Wrench } from 'lucide';
import { h } from '../../../lib/dom';
import { type IconNode, icon } from '../../../lib/icon';
import { type Change, does, type Key, type Line } from '../run/change';
import { HABITS, type Part, type Tag as Set3 } from '../run/parts';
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
/** As many lines as you can take in at a glance, and as a card has room for. */
const ROOM = 6;

/** The old one, small and faded, turning into the new one. With room to spare there's only the new one. `to` stands in for a new part when there isn't one. */
export function turns(c: Change, size: number, to?: HTMLElement): HTMLElement {
  return el('mw-swap', c.off && el('mw-from', partSketch(c.off.id, Math.round(size * 0.46)), text('small', '', c.off.name)), c.off && icon(ArrowRight, 18), to ?? (c.on && partSketch(c.on.id, size)));
}
const line = (l: Line): HTMLElement => el(`mw-change ${l.tone < 0 ? 'is-worse' : 'is-better'}`, icon(l.tone < 0 ? ArrowDown : ArrowUp, 14), icon(PICTURE.get(l.key) ?? Gauge, 14), h('span', {}, l.name), text('b', '', l.value));
/** A line of its own for a set of three that this completes or breaks; what the set does stands under it. */
const set = (t: Set3, made: boolean): HTMLElement => el(`mw-change mw-setline ${made ? 'is-better' : 'is-worse'}`, icon(Puzzle, 14), h('span', {}, made ? `Completes your ${HABITS[t].word} set` : `Breaks your ${HABITS[t].word} set`));
/** One line for every number that changes: gains, then losses, then what comes and goes with a set. More than fit roll past by themselves. `sold`: what you're paid for the old part. */
export function changes(c: Change, sold = 0): HTMLElement {
  const of = (t?: Set3): HTMLElement[] => c.rows.filter((l) => l.tag === t).map(line), all = [...of(), ...c.made.flatMap((t) => [set(t, true), ...of(t)]), ...c.broke.flatMap((t) => [set(t, false), ...of(t)])];
  return el('mw-does', all.length > ROOM ? roll(all) : el('mw-changes', ...all), sold > 0 && el('mw-change mw-sells', icon(Coins, 14), h('span', {}, `You sell the ${c.off!.name}`), text('b', '', `+¥${yen(sold)}`)));
}
/** A list too long for its card goes down, waits, comes back up and waits, for as long as it's in sight. A finger on the card holds it still. The card itself stays one press, like all the others. */
function roll(lines: HTMLElement[]): HTMLElement {
  const list = el('mw-changes', ...lines), box = el('mw-roll', list);
  const look = (): void => { const far = list.scrollHeight - box.clientHeight; if (far < 4) { box.classList.remove('rolls'); return; } box.style.setProperty('--far', `${-far}px`); box.style.setProperty('--time', `${Math.max(7, far * 0.11).toFixed(1)}s`); };
  new ResizeObserver(look).observe(box); new IntersectionObserver(([e]) => { look(); box.classList.toggle('rolls', e!.isIntersecting); }, { threshold: 0.7 }).observe(box); return box;
}
/** What a part does by itself, line by line. */
export const list = (p: Part): HTMLElement => el('mw-changes', ...does(p).map(line));
/** One to three stars. */
export const grade = (p: Part): HTMLElement => { const s = h('span', { class: 'mw-grade', role: 'img', 'aria-label': `${p.tier} ${p.tier > 1 ? 'stars' : 'star'}` }); for (let i = 0; i < p.tier; i++) s.append(h('i')); return s; };
/** All of it in a few sentences, for people who can't see the arrows. */
export function spoken(c: Change, scrap = 0): string {
  const say = (t: 1 | -1): string => c.rows.filter((l) => l.tone === t).map((l) => `${l.name} ${l.value}`).join(', '), out: string[] = []; if (c.off) out.push(`Replaces ${c.off.name}`);
  if (say(1)) out.push(`Better: ${say(1)}`); if (say(-1)) out.push(`Worse: ${say(-1)}`); for (const t of c.made) out.push(`Completes the ${HABITS[t].word} set`); for (const t of c.broke) out.push(`Breaks the ${HABITS[t].word} set`);
  if (scrap) out.push(`You sell the old part for ¥${yen(scrap)}`); return `${out.join('. ')}.`;
}
