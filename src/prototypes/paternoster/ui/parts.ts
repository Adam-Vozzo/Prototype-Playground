/** The Authority's stationery: buttons, forms, stamps, key caps, and the pile of open panels. */
import { ArrowDown, ArrowUp, Equal, X } from 'lucide';
import { h } from '../../../lib/dom';
import { setBusy } from '../../../lib/feedback';
import { icon, type IconNode } from '../../../lib/icon';
import type { Versus } from './words';

type Kid = Node | string | null | undefined | false;
export const ic = (n: IconNode, size = 18): Node => icon(n, size) as unknown as Node;

/** Sets something only when it has changed: the DOM is touched a few times a second, not sixty. */
export class Cell<T> {
  private last: T | undefined;
  constructor(private fn: (v: T) => void) {}
  set(v: T): void {
    if (v === this.last) return;
    this.last = v;
    this.fn(v);
  }
}
export const textCell = (el: HTMLElement): Cell<string> => new Cell((v) => (el.textContent = v));

export interface Btn {
  icon?: IconNode;
  kind?: 'primary' | 'plain' | 'quiet' | 'stop';
  /** Survives a redraw: focus goes back to the button with the same key. */
  k?: string;
  hint?: HTMLElement | null;
  disabled?: boolean;
  class?: string;
  label?: string;
}
export function btn(text: string, fn: (e: MouseEvent) => void, o: Btn = {}): HTMLButtonElement {
  return h(
    'button',
    { type: 'button', class: `pn-btn is-${o.kind ?? 'plain'} ${o.class ?? ''}`, onclick: ((e: MouseEvent) => fn(e)) as EventListener, disabled: !!o.disabled, 'data-k': o.k, 'aria-label': o.label },
    o.icon ? ic(o.icon) : null, h('span', {}, text), o.hint ?? null,
  );
}
/** Say so at once on the button that was pressed: the next floor takes a moment to build. */
export function riding(e: Event, go: () => unknown): void {
  const b = e.currentTarget as HTMLButtonElement;
  setBusy(b.querySelector<HTMLElement>('.pn-floor-n') ?? b, true);
  b.setAttribute('aria-busy', 'true');
  void go();
}
/** A key cap. Hidden from readers: the control's own label says what it does. */
export const cap = (text: string): HTMLElement => h('kbd', { class: 'pn-cap', 'aria-hidden': 'true' }, text);

/** Up, down or level, with the word. */
export function versusTag(v: Versus, small = false): HTMLElement {
  return h('span', { class: `pn-vs is-${v.dir}` }, ic(v.dir === 'up' ? ArrowUp : v.dir === 'down' ? ArrowDown : Equal, 14), small ? (v.by ? `${v.by > 0 ? '+' : '−'}${Math.abs(v.by)}` : 'Same') : v.text);
}

export const stamp = (text: string, tone: 'blue' | 'orange' = 'blue'): HTMLElement => h('span', { class: `pn-stamp is-${tone}` }, text);

/** The Authority's own mark: a stair, a door and one lit window. */
export function mark(size = 40): SVGElement {
  const t = document.createElement('template');
  t.innerHTML = `<svg class="pn-mark" width="${size}" height="${size}" viewBox="0 0 40 40" aria-hidden="true" focusable="false"><path d="M3 37V27h8v-8h8v-8h8V3h10v34z" fill="currentColor"/><path d="M29 8h4v5h-4zM21 16h4v5h-4zM13 24h4v5h-4z" fill="var(--pn-hole)"/><path d="M27 37v-8a3 3 0 0 1 6 0v8z" fill="var(--pn-lit)"/></svg>`;
  return t.content.firstElementChild as SVGElement;
}

export interface FormOpts {
  /** Printed small in the corner: "Form LN-4". */
  no: string;
  title: string;
  class?: string;
  onclose?: () => void;
  /** Goes beside the title. */
  side?: Kid;
  body: Kid[];
  foot?: Kid[];
}
let formId = 0;
/** A sheet of cream paper with a punched edge. */
export function form(o: FormOpts): HTMLElement {
  const id = `pn-f${++formId}`;
  const sheet = h(
    'section',
    { class: `pn-form ${o.class ?? ''}`, role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': id, tabindex: '-1' },
    h('header', { class: 'pn-form-head' }, mark(34) as unknown as Node,
      h('div', { class: 'pn-form-title' }, h('span', { class: 'pn-no' }, h('span', { class: 'pn-ha' }, 'Housing Authority · '), `Form ${o.no}`), h('h2', { id }, o.title)),
      o.side ?? null,
      o.onclose ? h('button', { type: 'button', class: 'pn-x', 'aria-label': 'Close', onclick: o.onclose, 'data-k': 'close' }, ic(X, 20)) : null),
    h('div', { class: 'pn-form-body' }, ...o.body),
    o.foot ? h('footer', { class: 'pn-form-foot' }, ...o.foot) : null,
  );
  // a tap on the glass around the sheet puts it away, if that's where it began: sliding off a button is changing your mind
  let from: EventTarget | null = null;
  return h('div', { class: `pn-veil ${o.class ? o.class.split(' ').map((c) => `${c}-veil`).join(' ') : ''}`, onpointerdown: (e: Event) => (from = e.target), onclick: (e: Event) => e.target === e.currentTarget && from === e.target && o.onclose?.() }, sheet);
}

export interface Layer {
  id: string;
  el: HTMLElement;
  /** Take Esc, B or Back first. Return true if it was used up. */
  back?: () => boolean;
  /** False: Esc does nothing (the title, the tally). */
  shuts?: boolean;
  /** Extra buttons on a pad or keys: E / Y, shoulder buttons. */
  act?: (a: 'use' | 'prev' | 'next') => void;
  /** Focus starts here. */
  first?: () => HTMLElement | null;
  onclose?: () => void;
}

const FOCUS = 'button:not(:disabled), a[href], input:not(:disabled), select, [tabindex="0"]';
/** Panels stack. Only the top one can be touched or tabbed into. */
export class Layers {
  readonly list: { l: Layer; from: HTMLElement | null }[] = [];
  onchange: () => void = () => {};
  constructor(private root: HTMLElement, private under: HTMLElement[]) {}
  get top(): Layer | null {
    return this.list[this.list.length - 1]?.l ?? null;
  }
  has(id: string): boolean {
    return this.list.some((e) => e.l.id === id);
  }
  open(l: Layer): void {
    if (this.has(l.id)) return;
    const from = document.activeElement instanceof HTMLElement && this.root.contains(document.activeElement) ? document.activeElement : null;
    l.el.classList.add('pn-layer');
    this.list.push({ l, from });
    this.root.append(l.el);
    this.sync();
    void l.el.offsetWidth;
    l.el.classList.add('is-in');
    this.focusFirst(l);
    this.onchange();
  }
  /** Set by the owner: thumbs don't need a ring round the first button. */
  quiet: () => boolean = () => false;
  focusFirst(l: Layer): void {
    if (this.quiet()) return void (l.el.querySelector<HTMLElement>('[tabindex="-1"]') ?? l.el).focus({ preventScroll: true });
    (l.first?.() ?? l.el.querySelector<HTMLElement>('.is-primary') ?? l.el.querySelector<HTMLElement>(`.pn-form-body :is(${FOCUS})`) ?? l.el.querySelector<HTMLElement>(FOCUS) ?? l.el.querySelector<HTMLElement>('[tabindex="-1"]') ?? l.el).focus({ preventScroll: true });
  }
  close(id?: string, quiet = false): void {
    const i = id ? this.list.findIndex((e) => e.l.id === id) : this.list.length - 1;
    if (i < 0) return;
    const [{ l, from }] = this.list.splice(i, 1);
    l.el.inert = true;
    l.el.classList.remove('is-in');
    l.el.classList.add('is-out');
    setTimeout(() => l.el.remove(), 200);
    l.onclose?.();
    this.sync();
    if (!quiet) {
      if (from?.isConnected && this.top?.el.contains(from)) from.focus({ preventScroll: true });
      else if (this.top) this.focusFirst(this.top);
      else (document.activeElement as HTMLElement | null)?.blur?.();
    }
    this.onchange();
  }
  clear(): void {
    while (this.list.length) this.close(undefined, true);
    (document.activeElement as HTMLElement | null)?.blur?.();
  }
  back(): boolean {
    const t = this.top;
    if (!t) return false;
    if (t.back?.()) return true;
    if (t.shuts === false) return false;
    this.close();
    return true;
  }
  private sync(): void {
    this.list.forEach((e, i) => (e.l.el.inert = i < this.list.length - 1));
    for (const u of this.under) u.inert = this.list.length > 0;
  }

  /** Move focus to the nearest control that way. A slider moves its own thumb. */
  move(dir: 'up' | 'down' | 'left' | 'right'): void {
    const l = this.top;
    if (!l) return;
    const cur = document.activeElement as HTMLElement | null;
    if (!cur || cur.tabIndex < 0 || !l.el.contains(cur)) return this.focusFirst(l);
    const dx = dir === 'left' ? -1 : dir === 'right' ? 1 : 0;
    const dy = dir === 'up' ? -1 : dir === 'down' ? 1 : 0;
    if (dx && cur instanceof HTMLInputElement && cur.type === 'range') {
      cur.value = String(+cur.value + dx * (+cur.step || 1) * 1);
      cur.dispatchEvent(new Event('input', { bubbles: true }));
      cur.dispatchEvent(new Event('change', { bubbles: true }));
      return;
    }
    const a = cur.getBoundingClientRect();
    let best: HTMLElement | null = null;
    let score = Infinity;
    for (const el of l.el.querySelectorAll<HTMLElement>(FOCUS)) {
      if (el === cur || el.closest('[inert]') || !el.checkVisibility()) continue;
      const b = el.getBoundingClientRect();
      if (!b.width) continue;
      const along = dx ? (dx > 0 ? b.left - a.right : a.left - b.right) : dy > 0 ? b.top - a.bottom : a.top - b.bottom;
      if (along < -6) continue;
      const across = dx ? Math.max(0, b.top - a.bottom, a.top - b.bottom) : Math.max(0, b.left - a.right, a.left - b.right);
      const mid = dx ? Math.abs(b.top + b.bottom - a.top - a.bottom) / 2 : Math.abs(b.left + b.right - a.left - a.right) / 2;
      const s = Math.max(0, along) + across * 3 + mid * 0.35;
      if (s < score) {
        score = s;
        best = el;
      }
    }
    if (!best) return;
    best.focus({ preventScroll: true });
    best.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  ok(): void {
    const cur = document.activeElement as HTMLElement | null;
    if (cur && this.top?.el.contains(cur) && cur.tabIndex >= 0) cur.click();
    else if (this.top) this.focusFirst(this.top);
  }
  scroll(v: number, dt: number): void {
    if (!v || !this.top) return;
    const cur = document.activeElement as HTMLElement | null;
    let el: HTMLElement | null = cur && this.top.el.contains(cur) ? cur : this.top.el.querySelector('.pn-form-body');
    while (el && el !== this.top.el.parentElement) {
      if (el.scrollHeight > el.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(el).overflowY)) return void (el.scrollTop += v * 900 * dt);
      el = el.parentElement;
    }
  }
}
/** Redraw part of a panel and keep the keyboard where it was. */
export function redraw(box: HTMLElement, ...kids: Kid[]): void {
  const cur = document.activeElement as HTMLElement | null;
  const k = cur && box.contains(cur) ? cur.dataset.k : undefined;
  const top = box.scrollTop;
  box.replaceChildren(...(kids.filter((c) => c !== null && c !== undefined && c !== false) as (Node | string)[]));
  box.scrollTop = top;
  if (!k) return;
  // the same button, or if it's gone the thing that's picked, or failing that the first one you can see
  const seen = (sel: string) => [...box.querySelectorAll<HTMLElement>(sel)].find((e) => e.checkVisibility());
  (seen(`[data-k="${CSS.escape(k)}"]:not(:disabled)`) ?? seen('button[aria-pressed="true"], button[aria-current="true"], [aria-selected="true"]') ?? seen('button:not(:disabled)'))?.focus({ preventScroll: true });
}
