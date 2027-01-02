import { ArrowDown, ArrowUp, ChevronDown, Trophy } from 'lucide';
import { h } from '../../../../lib/dom';
import { icon } from '../../../../lib/icon';
import type { ShrineBeat } from '../../world/shrine/visit';
import type { Hero } from '../../fx/hero';
import { type Game } from '../../game';
import type { GarageCar } from '../../run/cars';
import { Run } from '../../run/run';
import { button, el, flag, text } from '../bits';
import { charmSketch } from '../things';

/** What a page can ask for. */
export interface Desk { game: Game; /** Settings changed: tell sound, camera and hands. */ apply(): void; click(what: 'move' | 'pick' | 'back' | 'buy' | 'deny' | 'page'): void; /** Show another page over this one. */ open(page: HTMLElement): void; close(): void; look(skin?: number): void; /** The shrine: a beat of what's going on, heard (audio/shrine.ts). */ cue(what: ShrineBeat, n?: number): void; /** How the garage shows your car; null where there's no picture. */ readonly hero: Hero | null; /** Drives up to the shrine, from the title or the garage. */ shrine(): void; /** Stay there and open the door again. */ another(): void; /** A photograph of your car as it is this moment, where it is. Costs two frames: take it once. */ shot(w: number, h: number): HTMLCanvasElement; /** Shows which fitted part would have to go, and which set goes with it, in the row along the top. */ mark(id: string, broke?: string): void; still: boolean; begin(): void; carryOn(): void; home(): void; garage(): void; leave(): void; mode: 'keys' | 'touch' | 'pad' }

/** Starts a night. If there's one put down half way, asks first: only one can be kept. */
export function start(d: Desk, name: string, o: Parameters<typeof button>[2]): HTMLButtonElement {
  const b = button(name, () => { if (d.game.kept && !sure(b, 'Lose the saved night?')) { d.click('deny'); return; } d.click('pick'); d.begin(); }, o); return b;
}
/** Asks once more, on the button itself. False the first time; goes back to its old words if you leave it be. */
export function sure(b: HTMLElement, ask: string): boolean {
  if (b.dataset.sure) return true; const w = b.querySelector('span')!, was = w.textContent; b.dataset.sure = '1'; w.textContent = ask;
  setTimeout(() => { delete b.dataset.sure; w.textContent = was; }, 4000); return false;
}
/** While something that replaces a part has the pointer or the focus, that part is marked in the row along the top. */
export function marks(d: Desk, box: HTMLElement): void {
  const look = (e: Event): void => { const at = (s: string): HTMLElement | null => box.querySelector<HTMLElement>(`[data-id]:is(${s})`), key = e.type.startsWith('focus'), on = (key ? at(':focus') : null) ?? at(':active') ?? at(':hover') ?? at(':focus'); d.mark(on?.dataset.off ?? '', on?.dataset.broke ?? ''); };
  for (const t of ['pointerover', 'pointerout', 'pointerdown', 'pointerup', 'pointerleave', 'focusin', 'focusout']) box.addEventListener(t, look);
}
/** How much stronger somebody has got since you first met. */
export const up = (d: Desk, id: string): number => Run.up(id, d.game.save.met[id]?.beaten ?? 0, d.game.save.dawns);
/** Street cred, wherever it's written. */
export const cred = (n: number | string, word = 'street cred'): HTMLElement => el('mw-points', icon(Trophy, 18), text('b', '', String(n)), word && text('span', '', word));
/** Omamori, wherever they're counted: the charm itself, never an icon of something else. */
export const charms = (n: number | string, word = 'charms'): HTMLElement => el('mw-points mw-charms', charmSketch(26), text('b', '', String(n)), word && text('span', '', word));
/** An arrow over the foot of a list for as long as there's more of it below. */
export function cue(sheet: HTMLElement): HTMLElement {
  const list = sheet.querySelector<HTMLElement>('.mw-scroll')!, arrow = el('mw-more', icon(ChevronDown, 20)), look = (): void => flag(arrow, 'off', list.scrollHeight - list.clientHeight - list.scrollTop < 12);
  arrow.setAttribute('aria-hidden', 'true'); list.after(arrow); list.addEventListener('scroll', look, { passive: true }); requestAnimationFrame(look); return sheet;
}
/** So many out of so many, as dabs of ink. `fresh` of them are new. */
export const pips = (n: number, of: number, fresh = 0): HTMLElement => el('mw-pips', ...Array.from({ length: of }, (_, i) => h('i', { class: i < n ? 'on' : i < n + fresh ? 'on new' : '' })));
export const named = (e: HTMLElement, name: string): HTMLElement => { e.setAttribute('role', 'img'); e.setAttribute('aria-label', name); return e; };
/** What a car's good at, and what that costs you: a line each. */
export const traits = (c: GarageCar): HTMLElement => el('mw-traits', el('mw-trait is-good', icon(ArrowUp, 18), h('span', {}, c.good)), c.bad && el('mw-trait is-bad', icon(ArrowDown, 18), h('span', {}, c.bad)));
