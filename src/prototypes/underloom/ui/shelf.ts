/** Tabs over a page: arrows along them, [ and ] or the pad's shoulders from anywhere on it. */
import { h } from '../../../lib/dom';
import type { Nav } from './parts';

/** A page of the menu that keeps some of the controls for itself. */
export interface PageKeys {
  nav?(n: Nav): boolean;
  key?(e: KeyboardEvent): boolean;
  back?(): boolean;
  close?(): void;
}
export function makeTabs<K extends string>(name: string, labels: [K, string][], panel: string, open: (id: K) => void) {
  const tabs = new Map(
    labels.map(([id, label]) => [
      id,
      h('button', { type: 'button', role: 'tab', class: 'ul-tab is-' + id, 'aria-controls': panel, onclick: () => open(id) }, h('span', {}, label), h('span', { class: 'ul-tab-new' })),
    ] as const),
  );
  let on = labels[0][0];
  // some are only there when the screen is too small for everything at once
  const shown = () => labels.map(([id]) => id).filter((id) => tabs.get(id)!.offsetParent);
  const go = (id: K) => {
    open(id);
    tabs.get(id)!.focus();
  };
  const step = (n: number) => {
    const all = shown(),
      i = Math.max(0, all.indexOf(on));
    go(all[(i + n + all.length) % all.length]);
  };
  return {
    el: h('div', { class: 'ul-tabs', role: 'tablist', 'aria-label': name }, ...tabs.values()),
    shown,
    set(id: K) {
      on = id;
      for (const [k, b] of tabs) {
        b.setAttribute('aria-selected', String(k === id));
        b.tabIndex = k === id ? 0 : -1;
      }
      tabs.get(id)!.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    },
    /** How many things on it haven't been looked at. */
    mark(id: K, n: number) {
      const el = tabs.get(id)!.lastElementChild as HTMLElement;
      el.textContent = n ? String(n) : '';
      if (n) el.setAttribute('aria-label', n + ' new');
    },
    nav(n: Nav) {
      if (n === 'prev' || n === 'next') return step(n === 'prev' ? -1 : 1), true;
      const a = document.activeElement;
      if (a instanceof HTMLElement && a.role === 'tab' && (n === 'left' || n === 'right')) {
        const all = shown(),
          to = all[all.indexOf(on) + (n === 'left' ? -1 : 1)];
        // off the left end is the menu itself
        if (!to) return n === 'right';
        go(to);
        return true;
      }
      return false;
    },
    key(e: KeyboardEvent) {
      if (e.code !== 'BracketLeft' && e.code !== 'BracketRight') return false;
      if (!e.repeat) step(e.code === 'BracketLeft' ? -1 : 1);
      return true;
    },
  };
}
