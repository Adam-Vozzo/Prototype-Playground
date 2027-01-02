import { ArrowDown, ArrowRight, ArrowUp } from 'lucide';
import { h } from '../../../lib/dom';
import { icon } from '../../../lib/icon';
import type { Change, Line } from '../run/change';
import { HABITS } from '../run/parts';
import { yen } from '../run/run';
import { el, text, tier } from './bits';
import { partSketch } from './things';

/** What a swap does, where you decide on it. Above the line what you gain, below it what you lose: red, with an arrow down, and struck out if it went with the old part. */

const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);
const list = (l: Line[]): string => l.map((x) => x.text).join(', ');
const moved = (l: Line): boolean => l.to !== undefined, own = (l: Line): boolean => !l.gone && !moved(l);
const row = (tone: 1 | -1, ...what: (Node | string)[]): HTMLElement => h('span', { class: `mw-turn ${tone < 0 ? 'is-worse' : 'is-better'}` }, icon(tone < 0 ? ArrowDown : ArrowUp, 13), h('span', {}, ...what));
/** "Your grip +7% → 0%": what the whole car has, before and after. */
const net = (l: Line): HTMLElement => row(l.tone, `${l.text} `, h('b', {}, l.from!, icon(ArrowRight, 11), l.to!));
/** So many out of three, with the one you lose struck through. */
const dots = (was: number, now: number): HTMLElement => el('mw-pips', ...Array.from({ length: 3 }, (_, i) => h('i', { class: i < now ? 'on' : i < was ? 'gone' : '' })));

/** What you end up better off for, and a set it completes. */
export const gains = (c: Change): HTMLElement[] => {
  const plain = c.gain.filter((l) => own(l));
  return [...(plain.length ? [text('span', 'mw-part-does', cap(list(plain)))] : []), ...c.gain.filter(moved).map(net), ...c.made.map((s) => el('mw-set is-better', dots(3, 3), text('span', '', cap(list(s.lines)) || `${HABITS[s.tag].word} set`)))];
};
/** The old part crossed out, and what you end up worse off for. */
export function losses(c: Change, scrap = 0): HTMLElement | null {
  if (!c.off) return null; const gone = c.lose.filter((l) => l.gone), words = c.off.name.split(' '), last = words.pop()!;
  return el('mw-lose', el('mw-lose-head', h('span', { class: 'mw-crossed', 'aria-hidden': 'true' }, partSketch(c.off.id, 40)), el('', h('b', {}, words.length ? `${words.join(' ')} ` : '', h('span', { class: 'mw-last' }, last, tier(c.off.tier))), scrap > 0 && text('span', 'mw-scrap', `+¥${yen(scrap)} scrap`))),
    ...c.lose.filter(moved).map(net), ...c.lose.filter(own).map((l) => row(-1, cap(l.text))), gone.length > 0 && row(-1, h('s', {}, cap(list(gone)))),
    ...c.broke.map((s) => el('mw-set is-worse', dots(s.was, s.now), h('s', {}, cap(list(s.lines)) || `${HABITS[s.tag].word} set`))));
}
/** All of it in a few sentences, for people who can't see the arrows. */
export function spoken(c: Change, scrap = 0): string {
  const say = (l: Line): string => (moved(l) ? `${l.text} from ${l.from} to ${l.to}` : l.text), out: string[] = [], lost = c.lose.map(say);
  if (c.gain.length) out.push(`You gain: ${c.gain.map(say).join(', ')}`); for (const s of c.made) out.push(`Completes the ${HABITS[s.tag].word} set: ${list(s.lines) || HABITS[s.tag].does}`);
  if (c.off) out.push(`Replaces ${c.off.name}, grade ${c.off.tier}`); if (lost.length) out.push(`You lose: ${lost.join(', ')}`);
  for (const s of c.broke) out.push(`Breaks the ${HABITS[s.tag].word} set, ${s.was} parts to ${s.now}${s.lines.length ? `. You lose: ${list(s.lines)}` : ''}`);
  if (scrap) out.push(`¥${yen(scrap)} for scrap`); return `${out.join('. ')}.`;
}
