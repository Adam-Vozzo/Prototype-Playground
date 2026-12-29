/** Stopped time: resume, map, logbook, sewing basket, settings, travel, the way back to bed, and the way out. */
import { ArrowLeft, BedSingle, BookOpen, Footprints, Library, LogOut, Map as MapIcon, Play, Save, Settings, ShoppingBasket } from 'lucide';
import { icon, type IconNode } from '../../../lib/icon';
import { h } from '../../../lib/dom';
import type { Game } from '../game/types';
import type { Loom } from '../game/game';
import { axis, thePad } from '../game/pads';
import { bed, home } from '../sim/rest';
import { basket } from './basket';
import { logbook, unread } from './logbook';
import type { PageKeys } from './shelf';
import { button, type Desk, type Layer } from './parts';
import { again } from './saves';
import { settings } from './settings';
import { purpose } from './purpose';
import { wordmark } from './start';

export type Page = 'log' | 'basket' | 'settings' | 'travel' | 'bed';

export function makeMenu(host: HTMLElement, game: Game, desk: Desk, onmap: (region?: string) => void, refit: () => void) {
  let open = false,
    page: Page | null = null;
  const list = h('nav', { class: 'ul-menu-list', 'aria-label': 'Menu' }),
    aim = h('p', { class: 'ul-purpose' }),
    view = h('div', { class: 'ul-menu-page' });
  const el = h(
    'section',
    { class: 'ul-menu', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Paused' },
    h('div', { class: 'ul-menu-side' }, h('p', { class: 'ul-menu-name' }, wordmark('is-small')), aim, list),
    view,
    h('div', { class: 'ul-menu-here' }),
  );
  const here = el.lastElementChild as HTMLElement;
  const tabs = new Map<Page, HTMLElement>();
  /** What the open page does with the controls, if it wants any. */
  let keys: PageKeys | undefined;

  const pictures: Record<Page, IconNode> = { travel: Footprints, log: BookOpen, basket: ShoppingBasket, settings: Settings, bed: BedSingle };
  function item(picture: IconNode, label: string, onpress: () => void, note?: string) {
    return h('button', { type: 'button', class: 'ul-item', onclick: onpress }, icon(picture) as unknown as Node, h('span', {}, label), note && h('span', { class: 'ul-item-note' }, note));
  }
  function build() {
    tabs.clear();
    aim.textContent = purpose(game);
    // A new game begins there too, for as long as the fall lasts. That one is written down, and there is nowhere to travel to.
    const practice = game.area.id === 'sampler';
    const tab = (id: Page, label: string, note?: string) => {
      const b = item(pictures[id], label, () => turn(id), note);
      b.setAttribute('aria-expanded', 'false');
      tabs.set(id, b);
      return b;
    };
    const news = unread(game),
      cards = Object.keys(game.save.log).length;
    const rows = [
      item(Play, 'Resume', close),
      practice || game.area.id === 'dream'
        ? null
        : item(MapIcon, 'Map', () => {
            close();
            onmap();
          }),
      tab('log', 'Logbook', news ? `${news} new` : undefined),
      tab('basket', 'Sewing basket'),
      tab('settings', 'Settings'),
      practice && game.area.stations?.length ? tab('travel', 'Travel') : null,
      bed(game) ? tab('bed', 'Back to your bed') : null,
      item(practice ? LogOut : Save, practice ? 'Leave' : 'Save and leave', () => {
        (game as Loom).persist();
        again('title');
      }),
      h('a', { class: 'ul-item', href: '#/' }, icon(Library) as unknown as Node, h('span', {}, 'Library')),
    ].filter((r) => r !== null);
    const p = game.player,
      worn = [...p.notions.values()].reduce((a, b) => a + b, 0);
    here.replaceChildren(
      h('p', { class: 'ul-menu-place' }, game.area.title),
      h('p', { class: 'ul-menu-sub' }, game.area.subtitle),
      h('p', { class: 'ul-menu-tally' }, `${p.lint} lint, ${worn} ${worn === 1 ? 'notion' : 'notions'}, ${cards} ${cards === 1 ? 'Logbook entry' : 'Logbook entries'}`),
    );
    list.replaceChildren(...rows);
    rows.forEach((r, i) => r.style.setProperty('--i', String(i)));
  }

  let alone = false;
  function showUnread(news: number) {
    const note = tabs.get('log')?.querySelector('.ul-item-note');
    if (note) note.textContent = news ? `${news} new` : '';
  }
  function turn(to: Page | null, focus = true) {
    if (!to && alone && page) return close();
    const from = page;
    page = to;
    el.dataset.page = to ?? '';
    for (const [id, b] of tabs) b.setAttribute('aria-expanded', String(id === to));
    showUnread(unread(game));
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
        h('header', { class: 'ul-leaf-head' },
          button('Back', () => turn(null), { icon: ArrowLeft, class: 'is-quiet ul-leaf-back' }), h('h2', { class: 'ul-h' }, title),
          own && h('p', { class: 'ul-page-keys' },
            h('span', { class: 'is-pad' }, 'LB / RB change tabs · Right stick scrolls · B goes back'),
            h('span', { class: 'is-keys' }, '[ ] change tabs · PgUp / PgDn scroll · Esc goes back')),
        ),
        h('div', { class: 'ul-leaf-body' }, ...body),
      ),
    );
    // On a phone the page replaces the list, so focus follows it there.
    if (focus) {
      const back = view.querySelector<HTMLElement>('.ul-leaf-back')!;
      (back.offsetParent ? back : view.querySelector<HTMLElement>('.ul-tab[aria-selected="true"]'))?.focus();
    }
  }

  /* ---------- pages ---------- */
  const pages: Record<Page, () => [string, (Node | string)[], PageKeys?]> = {
    log: () =>
      logbook(game, (region) => {
        close();
        onmap(region);
      }, showUnread),
    basket: () => basket(game),
    settings: () => settings(game, refit),
    bed() {
      const r = game.world!.atlas.rooms.get(bed(game)!)!,
        scene = !!(game as Loom).director?.on,
        name = r.plan.name === r.region.title ? r.plan.name : `${r.plan.name}, ${r.region.title}`;
      return [
        'Back to your bed',
        [
          h('p', { class: 'ul-note' }, 'You last slept in ', h('strong', {}, name), '.'),
          h('p', { class: 'ul-note' }, scene ? 'Not in the middle of this. Wait until it is over.' : 'You keep everything you carry, and nothing heals. The way back here is yours to walk.'),
          button(
            'Go back to bed',
            () => {
              close();
              void home(game);
            },
            { icon: BedSingle, class: 'is-main ul-bed-go', disabled: scene },
          ),
        ],
      ];
    },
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

  // Text-only leaves (stitches, the purse, a long letter) have no buttons to steer to.
  function scrollByPage(step: number) {
    const leaf = view.querySelector<HTMLElement>('.ul-log-slip, .ul-shelf, .ul-set');
    if (!leaf || !leaf.offsetParent || leaf.scrollHeight <= leaf.clientHeight) return false;
    leaf.scrollTop += step * leaf.clientHeight;
    return true;
  }
  const layer: Layer = {
    el,
    pause: true,
    back() {
      if (keys?.back?.()) return;
      if (page) turn(null);
      else close();
    },
    first: () => list.querySelector<HTMLElement>('.ul-item'),
    key: (e) => !!keys?.key?.(e) || ((e.code === 'PageUp' || e.code === 'PageDown') && scrollByPage(e.code === 'PageUp' ? -0.8 : 0.8)),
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
      if (at) turn(at);
    },
    scroll(dt: number) {
      if (!page || !el.contains(document.activeElement)) return;
      const pad = thePad();
      if (pad) {
        const y = axis(pad, 3);
        if (y) scrollByPage(y * dt * 1.4);
      }
    },
    close,
  };
}
export type Menu = ReturnType<typeof makeMenu>;
