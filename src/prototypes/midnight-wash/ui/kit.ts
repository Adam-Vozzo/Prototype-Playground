import { h } from '../../../lib/dom';
import { type IconNode, icon } from '../../../lib/icon';
import { el, text } from './bits';

/**
 * What every menu is made of (docs/midnight-wash/MENUS.md). Ink is where you are: night-blue laid over one side of the
 * picture, with cream words on it. Paper is what you can have: cards. Red is the one thing to press next.
 */
type Kid = Node | string | null | undefined | false; type Kids = Kid | Kid[]; const all = (k: Kids): Kid[] => (Array.isArray(k) ? k : [k]);

/** A page over the picture: words and buttons on the ink, and room beside it for cards, or for the picture itself. */
export function inked(cls: string, panel: Kid[], rest: Kid[] = []): HTMLElement { return el(`mw-page mw-inked ${cls}`, el('mw-panel', ...panel), el('mw-rest', ...rest)); }

/** The page's name, with a pull of red under it. */
export const heading = (words: string, ...more: Kid[]): HTMLElement => el('mw-heading', text('h2', '', words), ...more);

/** One line of a menu. The red brush sits on the first, and goes with you to whichever you're on. */
export function item(label: string, art: IconNode, onclick: () => void, o: { first?: boolean; class?: string; more?: Kid } = {}): HTMLButtonElement {
  return h('button', { type: 'button', class: `mw-item ${o.class ?? ''}`, onclick, ...(o.first && { 'data-first': true }) }, icon(art, 22), h('span', {}, label), o.more);
}
export const menu = (...items: Kid[]): HTMLElement => h('nav', { class: 'mw-menu' }, ...items);

/** Something on paper. `art` gets a painted evening behind it, along the top. */
export const card = (cls: string, art: Kid, ...kids: Kid[]): HTMLElement => el(`mw-card ${cls}`, art && el('mw-card-art', art), ...kids);
/** A number with its name over it. */
export const stat = (name: string, value: Kid, cls = ''): HTMLElement => el(`mw-stat ${cls}`, text('span', '', name), h('b', {}, value));

/** What sort of thing it is, as the colour it's painted on. The same everywhere that sort turns up. */
export const TINT = { engine: '#d98a5b', air: '#7fb0c4', tyres: '#8f97c9', legs: '#a98bc0', shell: '#7fa7a3', cabin: '#d9b25f', care: '#9fb27a' } as const; // the six places a part can go, and everything else
export type Tint = keyof typeof TINT;
/** Something you can take or buy, on its own card: its picture on a wash, its name, what it does, and along the foot what it costs. The whole card is the button. */
export function offer(o: { art: Kids; tint: Tint; name: string; by?: Kid; does: Kid; foot?: Kids; label: string; id: string; class?: string; onclick: () => void }): HTMLButtonElement {
  const art = el('mw-offer-art', ...all(o.art)); art.style.setProperty('--tint', TINT[o.tint]);
  return h('button', { type: 'button', class: `mw-offer ${o.class ?? ''}`, 'data-id': o.id, 'aria-label': o.label, onclick: o.onclick }, art, el('mw-offer-head', text('b', '', o.name), o.by), el('mw-offer-does', o.does), o.foot && el('mw-offer-foot', ...all(o.foot)));
}
/** What something costs, in yen, street cred or charms. `off`: you can't have it, and the tag says so. */
export const price = (words: string, art?: IconNode | HTMLElement, off = false): HTMLElement => el(`mw-tag${off ? ' is-off' : ''}`, art instanceof HTMLElement ? art : art && icon(art, 15), text('b', '', words));
/** Pages of the same book, side by side along the top of the ink. */
export function tabs<T extends string>(all: [T, string, IconNode][], at: T, on: (t: T) => void): HTMLElement {
  const box = el('mw-tabs', ...all.map(([id, name, art]) => h('button', { type: 'button', role: 'tab', id: `mw-tab-${id}`, class: 'mw-tab', 'aria-selected': String(id === at), onclick: () => on(id) }, icon(art, 19), h('span', {}, name)))); box.setAttribute('role', 'tablist'); return box;
}
