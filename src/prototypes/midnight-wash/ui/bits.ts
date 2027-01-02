import { type IconNode, icon } from '../../../lib/icon';
import { h } from '../../../lib/dom';
import type { InputMode } from '../core/input';
import { legNo, LEGS } from '../run/night';
import { type Rival, RIVALS } from '../run/rivals';
import { seal } from './paper';

type Kid = Node | string | null | undefined | false;
export const el = (cls: string, ...kids: Kid[]): HTMLElement => h('div', { class: cls }, ...kids);
export const text = (tag: 'p' | 'span' | 'b' | 'small' | 'h1' | 'h2' | 'h3', cls: string, ...kids: Kid[]): HTMLElement => h(tag, cls ? { class: cls } : {}, ...kids);

/** The one thing to do is a pull of red paint; everything else is a plate with a hairline round it (ui/kit.css). */
export function button(label: string, onclick: () => void, o: { kind?: 'go' | 'slip' | 'bare'; icon?: IconNode; class?: string; auto?: boolean } = {}): HTMLButtonElement {
  return h('button', { type: 'button', class: `mw-b mw-b-${o.kind ?? 'slip'} ${o.class ?? ''}`, onclick, ...(o.auto && { 'data-first': true }) }, o.icon && icon(o.icon, o.kind === 'go' ? 20 : 18), h('span', {}, label));
}
export const library = (): HTMLAnchorElement => h('a', { class: 'mw-b mw-b-bare', href: '#/' }, h('span', {}, 'Library'));

const seals = new Map<string, string>();
/** A name seal as an image. Painted once each. */
export function stamp(chars: string, size: number, round = false, color?: string): HTMLElement {
  const key = `${chars}${round}${color ?? ''}`; let u = seals.get(key); if (!u) { u = seal(chars, 144, chars.charCodeAt(0) % 97, color, round).toDataURL(); seals.set(key, u); }
  const s = h('i', { class: 'mw-seal', 'aria-hidden': 'true' }); s.style.cssText = `width:${size}px;height:${size}px;background-image:url(${u})`; return s;
}
/** Whoever it is, as their seal: two characters of their name. */
export const rivalSeal = (r: Rival, size: number): HTMLElement => stamp([...r.jp.replace(/\s/g, '')].slice(0, 2).join(''), size);
/** Paints one more seal that hasn't been needed yet, while nothing much is going on: each takes longer than a frame can spare. */
export function sealAhead(): void { const r = RIVALS.find((q) => !done.has(q)); if (r) { done.add(r); rivalSeal(r, 20); } }
const done = new Set<Rival>();
/** How much of the night is left: a dot for every road, the sun at the end. */
export function nightDots(legId: string): HTMLElement {
  const at = legNo(legId) - 1, box = el('mw-night', ...Array.from({ length: LEGS }, (_, i) => h('i', { class: `${i % 4 === 3 ? 'boss' : ''} ${i < at ? 'done' : i === at ? 'now' : ''}` })), h('i', { class: 'sun' }));
  box.setAttribute('role', 'img'); box.setAttribute('aria-label', `Road ${at + 1} of ${LEGS}`); return box;
}

/** What to press, in the words of whatever's in your hands. */
export type Act = 'go' | 'steer' | 'boost' | 'flash' | 'slide' | 'brake' | 'look';
const KEYS: Record<InputMode, Record<Act, string>> = {
  keys: { go: 'W', steer: 'A D', boost: 'Shift', flash: 'F', slide: 'Space', brake: 'S', look: 'C' },
  pad: { go: 'RT', steer: 'Left stick', boost: 'RB', flash: 'Y', slide: 'A', brake: 'LT', look: 'Right stick' },
  touch: { go: 'Gas pedal', steer: 'Left thumb', boost: 'Gas, past the top', flash: 'Headlamp', slide: 'Brake, past the top', brake: 'Brake pedal', look: 'Mirror' },
};
/** Where W, A, S and D are, other letters may be: on a French keyboard, Z, Q, S and D. Calls them what's printed on them, in browsers that know. */
export async function nameKeys(): Promise<void> {
  const board = (navigator as Navigator & { keyboard?: { getLayoutMap?(): Promise<ReadonlyMap<string, string>> } }).keyboard, map = await board?.getLayoutMap?.().catch(() => null); if (!map) return;
  const name = (code: string, or: string): string => { const k = map.get(code); return k && /^\p{L}$/u.test(k) ? k.toUpperCase() : or; };
  Object.assign(KEYS.keys, { go: name('KeyW', 'W'), steer: `${name('KeyA', 'A')} ${name('KeyD', 'D')}`, flash: name('KeyF', 'F'), brake: name('KeyS', 'S'), look: name('KeyC', 'C') });
}
export const press = (m: InputMode, a: Act): HTMLElement => h('kbd', { class: 'mw-key' }, KEYS[m][a]);

/** Sets text only when it changes, so a still HUD costs nothing. */
export class Words { private was: string | null = null; constructor(readonly node: HTMLElement) {} set(v: string): void { if (v !== this.was) { this.was = v; this.node.textContent = v; } } }
/** Same for a class. */
export const flag = (e: Element, name: string, on: boolean): void => { if (e.classList.contains(name) !== on) e.classList.toggle(name, on); };
