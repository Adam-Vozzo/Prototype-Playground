// Small interface parts shared by the tools.
import { h } from '../../../lib/dom';
import { icon, type IconNode } from '../../../lib/icon';

/** Icon above a word. Used for tools and actions. */
export function stack(label: string, node: IconNode, cls = '', on?: () => void): HTMLButtonElement {
  const b = h('button', { class: `s-stack ${cls}`, type: 'button' }, icon(node, 20), h('span', {}, label));
  if (on) b.addEventListener('click', on);
  return b;
}
export function btn(label: string, node: IconNode | null, cls = '', on?: () => void): HTMLButtonElement {
  const b = h('button', { class: `s-btn ${cls}`, type: 'button' }, node ? icon(node, 18) : null, h('span', {}, label));
  if (on) b.addEventListener('click', on);
  return b;
}

export interface Choice<T extends string> {
  id: T;
  label: string;
  node?: IconNode;
  art?: HTMLCanvasElement;
}
/** One of several, all visible. Arrow keys move, as in any radio group. */
export function radio<T extends string>(name: string, list: readonly Choice<T>[], now: T, pick: (id: T) => void, cls = 's-seg') {
  const el = h('div', { class: cls, role: 'radiogroup', 'aria-label': name });
  const all = new Map<T, HTMLButtonElement>();
  const set = (id: T) => {
    for (const [k, b] of all) {
      const on = k === id;
      b.setAttribute('aria-checked', String(on));
      b.tabIndex = on || (!all.has(id) && k === list[0].id) ? 0 : -1;
    }
  };
  for (const c of list) {
    const b = h('button', { type: 'button', role: 'radio', class: 's-opt' }, c.art, c.node && icon(c.node, 18), h('span', {}, c.label));
    b.addEventListener('click', () => {
      set(c.id);
      pick(c.id);
    });
    all.set(c.id, b);
    el.append(b);
  }
  el.addEventListener('keydown', (e) => {
    const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    e.stopPropagation();
    const bs = [...all.values()];
    const i = bs.indexOf(document.activeElement as HTMLButtonElement);
    const next = bs[(i + d + bs.length) % bs.length];
    next.focus({ preventScroll: true });
    next.click();
    reveal(next);
  });
  set(now);
  return { el, set, button: (id: T) => all.get(id) };
}

/** Bring an option into the middle of its strip, and move nothing else on the page. */
export function reveal(e: HTMLElement | null): void {
  const strip = e?.closest<HTMLElement>('.s-strip');
  if (!e || !strip) return;
  const a = e.getBoundingClientRect();
  const b = strip.getBoundingClientRect();
  strip.scrollLeft += a.left + a.width / 2 - b.left - b.width / 2;
}

export interface SliderOpts {
  min?: number;
  max?: number;
  show: (v: number) => string;
  input: (v: number) => void;
  done: () => void;
}
export function slider(label: string, value: number, o: SliderOpts) {
  const out = h('output', {});
  const min = o.min ?? 0;
  const max = o.max ?? 1;
  const range = h('input', { type: 'range', min, max, step: (max - min) / 100, 'aria-label': label });
  const paint = () => {
    const v = Number(range.value);
    out.textContent = o.show(v);
    range.setAttribute('aria-valuetext', o.show(v));
    range.style.setProperty('--at', `${((v - min) / (max - min)) * 100}%`);
  };
  range.addEventListener('input', () => {
    paint();
    o.input(Number(range.value));
  });
  range.addEventListener('change', o.done);
  const set = (v: number) => {
    range.value = String(v);
    paint();
  };
  set(value);
  return { el: h('label', { class: 's-slider' }, h('span', { class: 's-slider-name' }, label, out), range), set };
}

/** A bottom sheet on the browser's own dialog, which handles focus and Escape. */
export function sheet(title: string, closeIcon: IconNode, body: Node[], closed: () => void) {
  const x = h('button', { class: 's-close', type: 'button', 'aria-label': 'Close' }, icon(closeIcon, 20));
  const el = h('dialog', { class: 's-sheet', 'aria-label': title }, h('header', { class: 's-sheet-head' }, h('h2', {}, title), x), ...body);
  const shut = () => el.close();
  x.addEventListener('click', shut);
  el.addEventListener('click', (e) => e.target === el && shut());
  el.addEventListener('close', () => {
    el.remove();
    closed();
  });
  return { el, shut };
}

export const art = (w: number, hh: number) => h('canvas', { class: 's-art', width: w, height: hh, 'aria-hidden': 'true' });
