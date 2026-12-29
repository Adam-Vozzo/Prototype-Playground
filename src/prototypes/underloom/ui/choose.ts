/** A list to pick from: the shop, the board, a gate. One woven panel, one row per choice. */
import { X } from 'lucide';
import { h } from '../../../lib/dom';
import type { ChooseOption, Game } from '../game/types';
import { hasNews } from '../story/news';
import { notions } from '../sim/notions';
import { requirement } from './requirements';
import { bit } from './bits';
import { hung } from './smock';
import { bell } from './bells';
import { button, type Desk, type Layer } from './parts';

export function choose(host: HTMLElement, game: Game, desk: Desk, title: string, options: ChooseOption[], note?: string) {
  return new Promise<string | null>((resolve) => {
    let open = true;
    const end = (id: string | null) => {
      if (!open) return;
      open = false;
      game.sound.play(id === null ? 'ui-close' : 'ui-ok');
      el.classList.remove('is-in');
      desk.close(layer);
      resolve(id);
    };
    // Talk stays beside the greeting even when the tray scrolls or is sold out.
    const talk = options.find((o) => o.id === ':talk');
    const rows = options.filter((o) => o !== talk).map((o, i) => {
      const need = o.cost && notions[o.id] ? requirement(game, o.id) : null;
      const short = talk && o.disabled && o.cost ? Number.parseInt(o.cost, 10) - game.player.lint : 0;
      return h(
        'button',
        {
          type: 'button',
          class: 'ul-row' + (need ? ' has-notion' : '') + (need?.early ? ' is-early' : ''),
          style: `--i:${Math.min(i, 7)}`,
          'aria-disabled': o.disabled ? 'true' : undefined,
          onclick: () => {
            if (!o.disabled) return end(o.id);
            game.sound.play('ui-no');
          },
        },
        need && hung(bit(o.id), 3, 'ul-tray-picture'),
        h('span', { class: 'ul-row-label' }, o.label),
        o.cost && h('span', { class: 'ul-row-cost' }, o.cost, short > 0 && h('span', { class: 'ul-short' }, `Need ${short} more`)),
        o.detail && h('span', { class: 'ul-row-detail' }, need ? need.effect + '.' : o.detail, ...(o.lines ?? []).map((l) => h('span', { class: 'ul-row-line' }, l))),
        need?.note && h('span', { class: 'ul-requires' }, need.note),
      );
    });
    const list = h('div', { class: 'ul-rows' }, ...rows);
    const chat = talk && button(talk.label, () => end(talk.id));
    if (chat && hasNews(game, 'threes', game.area.room ?? 'selvage.town')) {
      chat.prepend(bell());
      chat.setAttribute('aria-label', 'Talk, something new to say');
    }
    const el = h(
      'section',
      { class: 'ul-choose' + (talk ? ' is-shop' : ''), role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
      h('div', { class: 'ul-choose-head' }, h('h2', { class: 'ul-h' }, title), button('Close', () => end(null), { icon: X, class: 'is-quiet' })),
      chat
        ? h('div', { class: 'ul-shop-greeting' }, h('p', { class: 'ul-note' }, note), chat)
        : note && h('p', { class: 'ul-note' }, note),
      rows.length ? list : h('p', { class: 'ul-note' }, 'Nothing here today.'),
    );
    const layer: Layer = {
      el,
      back: () => end(null),
      first: () => chat ? rows[0] ?? chat : rows.find((r) => r.getAttribute('aria-disabled') !== 'true') ?? rows[0] ?? el.querySelector('button'),
      key(e) {
        if (e.code === 'Enter' && e.repeat) return true;
        const n = /^(?:Digit|Numpad)([1-9])$/.exec(e.code);
        if (n && rows[+n[1] - 1]) {
          if (!e.repeat) rows[+n[1] - 1].click();
          return true;
        }
        if (e.code === 'KeyF' && !e.repeat && el.contains(document.activeElement)) {
          (document.activeElement as HTMLElement).click();
          return true;
        }
        return false;
      },
    };
    host.append(h('div', { class: game.area.room === 'reed.hook' ? 'ul-veil is-last-row' : 'ul-veil' }, el));
    game.sound.play('ui-open');
    desk.open(layer);
    void el.offsetWidth;
    el.classList.add('is-in');
  });
}
