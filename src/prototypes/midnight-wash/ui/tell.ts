import { HABITS, type Part } from '../run/parts';
import { effects } from '../run/change';
import type { Run } from '../run/run';
import { h } from '../../../lib/dom';
import { el, text } from './bits';
import { grade, list } from './swap';

/** How far along the sets a part belongs to are, and what each does once there are three. */
const sets = (p: Part, run: Run): { word: string; n: number; does: string }[] => { const have = run.tags(); return p.tags.map((t) => ({ word: HABITS[t].word, n: Math.min(3, have.get(t) ?? 0), does: effects(HABITS[t]) })); };
/** The same in words, for the sticker's own label. */
export const told = (p: Part, run: Run): string => `${p.name}. ${effects(p)}. ${sets(p, run).map((s) => `${s.word} set, ${s.n} of 3: ${s.does}`).join('. ')}`;

/** What a sticker in the row along the top is: point at it, tap it or go to it with the keys, where there's time to read. One at a time, under its sticker. */
export class Tell {
  readonly root = el('mw-card mw-tell off'); private of: HTMLElement | null = null;
  constructor() { this.root.setAttribute('aria-hidden', 'true'); } // the sticker's own label says all of it
  get open(): boolean { return !!this.of; }
  show(node: HTMLElement, p: Part, run: Run): void {
    if (this.of === node) return; this.hide(); this.of = node; node.classList.add('is-told');
    this.root.replaceChildren(el('mw-tell-top', text('b', '', p.name), grade(p)), list(p), ...sets(p, run).map((s) => el(`mw-tell-set${s.n === 3 ? ' is-on' : ''}`, el('mw-pips', ...[0, 1, 2].map((i) => h('i', { class: i < s.n ? 'on' : '' }))), text('span', '', `${s.word} set`, text('small', '', `${s.n === 3 ? '' : '3 parts: '}${s.does}`)))));
    this.root.classList.remove('off');
    const a = node.getBoundingClientRect(), box = this.root.offsetParent!.getBoundingClientRect(), w = this.root.offsetWidth, tall = this.root.offsetHeight, x = Math.max(10, Math.min(box.width - w - 10, a.x - box.x + a.width / 2 - w / 2)), y = a.bottom - box.y + 8;
    this.root.style.left = `${x}px`; this.root.style.top = `${Math.max(10, Math.min(box.height - tall - 10, y))}px`; this.root.style.setProperty('--tip', `${a.x - box.x + a.width / 2 - x}px`);
  }
  hide(): void { this.of?.classList.remove('is-told'); this.of = null; this.root.classList.add('off'); }
}
