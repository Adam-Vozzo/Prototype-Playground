/** Stopped time: resume, map, logbook, sewing basket, settings, travel, and the way out. */
import { ArrowLeft } from 'lucide';
import { h } from '../../../lib/dom';
import type { Game } from '../game/types';
import type { Loom } from '../game/game';
import { basket } from './basket';
import { logbook, unread } from './logbook';
import type { PageKeys } from './shelf';
import { button, type Desk, type Layer } from './parts';
import { again } from './saves';
import { settings } from './settings';
import { wordmark } from './start';

export type Page = 'log' | 'basket' | 'settings' | 'travel';

export function makeMenu(host: HTMLElement, game: Game, desk: Desk, onmap: (region?: string) => void, refit: () => void) {
  let open = false,
    page: Page | null = null;
  const list = h('nav', { class: 'ul-menu-list', 'aria-label': 'Menu' }),
    view = h('div', { class: 'ul-menu-page' });
  const el = h(
    'section',
    { class: 'ul-menu', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Paused' },
    h('div', { class: 'ul-menu-side' }, h('p', { class: 'ul-menu-name' }, wordmark('is-small')), list),
    view,
    h('div', { class: 'ul-menu-here' }),
  );
  const here = el.lastElementChild as HTMLElement;
  const tabs = new Map<Page, HTMLElement>();
  /** What the open page does with the controls, if it wants any. */
  let keys: PageKeys | undefined;

  function item(label: string, onpress: () => void, note?: string) {
    return h('button', { type: 'button', class: 'ul-item', onclick: onpress }, h('span', {}, label), note && h('span', { class: 'ul-item-note' }, note));
  }
  function build() {
    tabs.clear();
    // A new game begins there too, for as long as the fall lasts. That one is written down, and there is nowhere to travel to.
    const practice = game.area.id === 'sampler' && game.save.station !== 'opening';
    const tab = (id: Page, label: string, note?: string) => {
      const b = item(label, () => turn(id), note);
      b.setAttribute('aria-expanded', 'false');
      tabs.set(id, b);
      return b;
    };
    const news = unread(game),
      cards = Object.keys(game.save.log).length;
    const rows = [
      item('Resume', close),
      game.area.id === 'sampler'
        ? null
        : item('Map', () => {
            close();
            onmap();
          }),
      tab('log', 'Logbook', news ? `${news} new` : undefined),
      tab('basket', 'Sewing basket'),
      tab('settings', 'Settings'),
      practice && game.area.stations?.length ? tab('travel', 'Travel') : null,
      item(practice ? 'Leave' : 'Save and leave', () => {
        (game as Loom).persist();
        again('title');
      }),
      h('a', { class: 'ul-item', href: '#/' }, h('span', {}, 'Library')),
    ].filter((r) => r !== null);
    const p = game.player,
      worn = [...p.notions.values()].reduce((a, b) => a + b, 0);
    here.replaceChildren(
      h('p', { class: 'ul-menu-place' }, game.area.title),
      h('p', { class: 'ul-menu-sub' }, game.area.subtitle),
      h('p', { class: 'ul-menu-tally' }, `${p.lint} lint, ${worn} ${worn === 1 ? 'notion' : 'notions'}, ${cards} ${cards === 1 ? 'slip' : 'slips'}`),
    );
    list.replaceChildren(...rows);
    rows.forEach((r, i) => r.style.setProperty('--i', String(i)));
  }

  let alone = false;
  function turn(to: Page | null, focus = true) {
    if (!to && alone && page) return close();
    const from = page;
    page = to;
    el.dataset.page = to ?? '';
    for (const [id, b] of tabs) b.setAttribute('aria-expanded', String(id === to));
    const news = unread(game),
      was = tabs.get('log')?.querySelector('.ul-item-note');
    if (was) was.textContent = news ? `${news} new` : '';
    keys?.close?.();
    keys = undefined;
    if (!to) {
      view.replaceChildren();
      if (from) tabs.get(from)?.focus();
      return;
    }
    game.sound.play('ui-move');
    const [title, body, own] = pages[to]();
    keys = own;
    view.replaceChildren(
      h(
        'div',
        { class: 'ul-leaf ul-leaf-' + to },
        h('header', { class: 'ul-leaf-head' }, button('Back', () => turn(null), { icon: ArrowLeft, class: 'is-quiet ul-leaf-back' }), h('h2', { class: 'ul-h' }, title)),
        h('div', { class: 'ul-leaf-body' }, ...body),
      ),
    );
    // On a phone the page replaces the list, so focus follows it there.
    if (focus && getComputedStyle(view.querySelector('.ul-leaf-back')!).display !== 'none') view.querySelector<HTMLElement>('.ul-leaf-back')!.focus();
  }

  /* ---------- pages ---------- */
  const pages: Record<Page, () => [string, (Node | string)[], PageKeys?]> = {
    log: () =>
      logbook(game, (region) => {
        close();
        onmap(region);
      }),
    basket: () => basket(game),
    settings: () => settings(game, refit),
    travel() {
      return [
        'Travel',
        [
          h('p', { class: 'ul-note' }, 'Every stitch in this place, in order.'),
          h(
            'div',
            { class: 'ul-rows' },
            ...(game.area.stations ?? []).map((s, i) =>
              h(
                'button',
                {
                  type: 'button',
                  class: 'ul-row',
                  style: `--i:${Math.min(i, 7)}`,
                  onclick: () => {
                    close();
                    void game.ui.fade(() => {
                      const at = game.area.spawns[s.id];
                      if (!at) return;
                      game.player.place(at.pos, at.yaw);
                      (game as Loom).rigging.reset(game);
                    }, 0.3);
                  },
                },
                h('span', { class: 'ul-row-label' }, s.label),
                s.detail && h('span', { class: 'ul-row-detail' }, s.detail),
              ),
            ),
          ),
        ],
      ];
    },
  };

  const layer: Layer = {
    el,
    pause: true,
    back() {
      if (keys?.back?.()) return;
      if (page) turn(null);
      else close();
    },
    first: () => list.querySelector<HTMLElement>('.ul-item'),
    key: (e) => !!keys?.key?.(e),
    nav(n) {
      if (keys?.nav?.(n)) return true;
      // Left from a page goes back to the list beside it.
      if (n === 'left' && page && view.contains(document.activeElement) && !(document.activeElement instanceof HTMLInputElement)) {
        const a = document.activeElement!.getBoundingClientRect();
        const others = [...view.querySelectorAll('button')].some((b) => b.getBoundingClientRect().right < a.left && b.offsetParent);
        if (!others) {
          tabs.get(page)?.focus();
          return true;
        }
      }
      return false;
    },
  };
  function close() {
    if (!open) return;
    open = false;
    keys?.close?.();
    keys = undefined;
    game.sound.play('ui-close');
    el.classList.remove('is-in');
    (game as Loom).persist?.();
    desk.close(layer);
  }
  return {
    get open() {
      return open;
    },
    /** `only`: just that page, over the title screen, and back to it. */
    show(at?: Page, only = false) {
      if (open) return;
      open = true;
      alone = only;
      el.classList.toggle('is-only', only);
      build();
      turn(null);
      host.append(el);
      game.sound.play('ui-open');
      desk.open(layer);
      void el.offsetWidth;
      el.classList.add('is-in');
      if (at) {
        turn(at);
        if (tabs.get(at)?.offsetParent) tabs.get(at)!.focus();
      }
    },
    close,
  };
}
export type Menu = ReturnType<typeof makeMenu>;
