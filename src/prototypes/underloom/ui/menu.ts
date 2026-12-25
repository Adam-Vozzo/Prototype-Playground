/** Stopped time: resume, logbook, pockets, controls, settings, travel, start over, and the way out. */
import { ArrowLeft, X } from 'lucide';
import { h } from '../../../lib/dom';
import { glyphs, type Action } from '../game/input';
import type { Game, ScanCard } from '../game/types';
import type { Loom } from '../game/game';
import { notions } from '../sim/notions';
import { commissions, commissionState, progress } from '../sim/commissions';
import { button, type Desk, type Layer } from './parts';
import { wordmark } from './start';
import { tones } from './glass';

type Page = 'log' | 'pockets' | 'controls' | 'settings' | 'travel' | 'over';

export function makeMenu(host: HTMLElement, game: Game, desk: Desk, onmap: () => void) {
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

  function item(label: string, onpress: () => void, note?: string) {
    return h('button', { type: 'button', class: 'ul-item', onclick: onpress }, h('span', {}, label), note && h('span', { class: 'ul-item-note' }, note));
  }
  function build() {
    tabs.clear();
    const tab = (id: Page, label: string, note?: string) => {
      const b = item(label, () => turn(id), note);
      b.setAttribute('aria-expanded', 'false');
      tabs.set(id, b);
      return b;
    };
    const cards = Object.keys(game.save.log).length;
    const rows = [
      item('Resume', close),
      game.area.id === 'sampler'
        ? null
        : item('Map', () => {
            close();
            onmap();
          }),
      tab('log', 'Logbook', cards ? String(cards) : undefined),
      tab('pockets', 'Pockets'),
      tab('controls', 'Controls'),
      tab('settings', 'Settings'),
      game.area.stations?.length ? tab('travel', 'Travel') : null,
      tab('over', 'Start over'),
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

  function turn(to: Page | null, focus = true) {
    const from = page;
    page = to;
    el.dataset.page = to ?? '';
    for (const [id, b] of tabs) b.setAttribute('aria-expanded', String(id === to));
    if (!to) {
      view.replaceChildren();
      if (from) tabs.get(from)?.focus();
      return;
    }
    game.sound.play('ui-move');
    const [title, body] = pages[to]();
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
  let opened = '';
  const order = ['threat', 'alive', 'use', 'lore'];
  const pages: Record<Page, () => [string, (Node | string)[]]> = {
    log() {
      const all = Object.entries(game.save.log);
      if (!all.length)
        return [
          'Logbook',
          [
            h('p', { class: 'ul-note' }, 'No slips yet. Hold up the Lens (', h('kbd', { class: 'ul-cap' }, glyphs.lens[game.input.device === 'pad' ? 'pad' : 'key']), ') and keep one thing in the middle until its buttonhole is sewn.'),
          ],
        ];
      const groups = new Map<string, [string, (typeof all)[number][1]][]>();
      for (const [id, c] of all) {
        const sort = c.sort.split('·')[0].trim().toLowerCase();
        groups.set(sort, [...(groups.get(sort) ?? []), [id, c]]);
      }
      const slip = h('article', { class: 'ul-slip is-in is-page' });
      const lines: HTMLElement[] = [];
      const pick = (id: string, go = true) => {
        const c = game.save.log[id];
        opened = id;
        slip.dataset.tone = c.tone;
        slip.replaceChildren(
          h('span', { class: 'ul-slip-pin', 'aria-hidden': 'true' }),
          h('p', { class: 'ul-slip-sort' }, c.sort.toLowerCase()),
          h('h3', { class: 'ul-slip-title' }, c.title),
          h('p', { class: 'ul-slip-text' }, c.text),
          h(
            'ul',
            { class: 'ul-slip-facts' },
            ...(c.facts ?? []).filter((f) => !/^(mood|now|hunger|target)/i.test(f)).map((f) => {
              const i = f.indexOf(':');
              return i > 0 && i < 24 ? h('li', {}, h('b', {}, f.slice(0, i)), ' ' + f.slice(i + 1).trim()) : h('li', {}, f);
            }),
          ),
        );
        for (const l of lines) l.setAttribute('aria-current', String(l.dataset.id === id));
        if (go) {
          game.sound.play('ui-move');
          if (matchMedia('(max-width: 719px)').matches) slip.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        }
      };
      const index = h('div', { class: 'ul-log-index' });
      for (const [sort, cards] of [...groups].sort((a, b) => order.indexOf(a[1][0][1].tone) - order.indexOf(b[1][0][1].tone) || a[0].localeCompare(b[0]))) {
        index.append(
          h('h3', { class: 'ul-log-sort' }, h('span', {}, sort), h('span', { class: 'ul-log-count' }, String(cards.length))),
          ...cards
            .sort((a, b) => a[1].title.localeCompare(b[1].title))
            .map(([id, c]) => {
              const b = h('button', { type: 'button', class: 'ul-log-line', 'data-id': id, 'data-tone': c.tone, onclick: () => pick(id) }, h('span', {}, c.title), h('span', { class: 'ul-hear' }, tones[c.tone as ScanCard['tone']]?.word ?? ''));
              lines.push(b);
              return b;
            }),
        );
      }
      pick(game.save.log[opened] ? opened : (lines[0].dataset.id as string), false);
      return ['Logbook', [h('div', { class: 'ul-log' }, index, h('div', { class: 'ul-log-slip' }, slip))]];
    },
    pockets() {
      const have = [...game.player.notions].filter(([, n]) => n > 0);
      const jobs = commissions.filter((c) => ['open', 'done'].includes(commissionState(game, c.id)));
      return [
        'Pockets',
        [
          h('p', { class: 'ul-note' }, `${game.player.lint} lint. ${have.length ? 'Everything else is pinned on where it can be seen.' : 'No notions yet: the Ha’penny Three sell them in Selvage, and odd jobs pay in them.'}`),
          ...(have.length
            ? [
                h(
                  'ul',
                  { class: 'ul-pocket' },
                  ...have.map(([id, n]) => {
                    const k = notions[id];
                    return h(
                      'li',
                      { style: `--tint:#${(k?.tint ?? 0xb3a686).toString(16).padStart(6, '0')}` },
                      h('span', { class: 'ul-pocket-name' }, k?.name ?? id, n > 1 && h('span', { class: 'ul-pocket-n' }, ` ×${n}`)),
                      h('span', { class: 'ul-pocket-what' }, k ? `${k.effect}. Worn ${k.worn}.` : ''),
                    );
                  }),
                ),
              ]
            : []),
          h('h3', { class: 'ul-log-sort' }, h('span', {}, 'odd jobs')),
          jobs.length
            ? h(
                'ul',
                { class: 'ul-pocket' },
                ...jobs.map((c) =>
                  h('li', {}, h('span', { class: 'ul-pocket-name' }, c.title), h('span', { class: 'ul-pocket-what' }, commissionState(game, c.id) === 'done' ? c.met : `For ${c.who}. ${progress(game, c.id)}.`)),
                ),
              )
            : h('p', { class: 'ul-note' }, 'None taken. The board in Selvage has some.'),
        ],
      ];
    },
    controls() {
      const rows: [string, Action | null, string?, string?][] = [
        ['Walk', null, 'W A S D', 'Left stick'],
        ['Look', null, 'Mouse', 'Right stick'],
        ['Jump. Hold as you fall to glide', 'jump'],
        ['Dash. Hold to run', 'dash'],
        ['Strike. In the air looking down: plunge', 'strike'],
        ['Hold to aim a pin, let go to throw', 'aim'],
        ['Hold, with empty hands, to call pins back', 'use'],
        ['Line. Tap to be pulled, hold to swing', 'line'],
        ['Talk, take, eat, ring, sleep', 'use'],
        ['Lens', 'lens'],
        ['Mend. Keep it held', 'mend'],
        ['Face one thing and circle it', 'lock'],
        ['Crouch. Quiet; slides out of a run', 'crouch'],
        ['Menu', 'menu'],
        ['Workbench', 'bench'],
      ];
      if (game.input.device === 'touch')
        return [
          'Controls',
          [
            h('p', { class: 'ul-note' }, 'Left thumb anywhere on the left half to walk. Right thumb anywhere on the right to look.'),
            h(
              'dl',
              { class: 'ul-keys is-touch' },
              ...[
                ['Jump', 'Hold to go higher; hold as you fall to glide'],
                ['Dash', 'Hold to run'],
                ['Strike', 'In the air looking down, or crouching: plunge'],
                ['Pin', 'Hold, drag to aim, let go to throw'],
                ['Line', 'Tap to be pulled to a ring, hold to swing'],
                ['Lens', 'Tap to raise it, tap again to lower it'],
                ['Mend', 'Keep it held, standing still'],
                ['Crouch', 'Tap to get down, tap again to get up'],
                ['Use', 'Appears beside anything you can talk to, take or ring'],
                ['Lock', 'Appears near creatures: face one and circle it'],
              ].flatMap(([a, b]) => [h('dt', {}, a), h('dd', {}, b)]),
            ),
          ],
        ];
      return [
        'Controls',
        [
          h(
            'table',
            { class: 'ul-keys' },
            h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'To'), h('th', { scope: 'col' }, 'Keys'), h('th', { scope: 'col' }, 'Pad'))),
            h(
              'tbody',
              {},
              ...rows.map(([what, a, k, p]) =>
                h('tr', {}, h('th', { scope: 'row' }, what), h('td', {}, h('kbd', { class: 'ul-cap' }, k ?? glyphs[a!].key)), h('td', {}, h('kbd', { class: 'ul-cap' }, p ?? glyphs[a!].pad))),
              ),
            ),
          ),
        ],
      ];
    },
    settings() {
      const s = game.save.settings,
        loom = game as Loom;
      const keep = () => loom.persist?.();
      return [
        'Settings',
        [
          slider('Sound', s.sound, 0, 1, 0.05, (v) => Math.round(v * 100) + '%', (v) => {
            s.sound = v;
            keep();
          }),
          slider('Music', s.music, 0, 1, 0.05, (v) => Math.round(v * 100) + '%', (v) => {
            s.music = v;
            keep();
          }),
          slider('Looking speed', s.sensitivity, 0.2, 3, 0.05, (v) => v.toFixed(2) + '×', (v) => {
            s.sensitivity = game.input.sensitivity = v;
            keep();
          }),
          toggle('Look up by pulling down', s.invertY, (on) => {
            s.invertY = game.input.invertY = on;
            keep();
          }),
          toggle('Screen shake', s.shake, (on) => {
            s.shake = on;
            keep();
          }),
          choice('Picture sharpness', [480, 720, 1080].map((n) => ({ value: n, label: n + ' lines' })), s.pixels, (v) => {
            s.pixels = v;
            const c = loom.renderer.domElement;
            loom.resize(c.clientWidth || 2, c.clientHeight || 2);
            keep();
          }),
          h('p', { class: 'ul-note' }, 'Fewer lines run faster, and look more like something painted by hand.'),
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
    over() {
      const n = Object.keys(game.save.log).length;
      return [
        'Start over',
        [
          h('p', { class: 'ul-note' }, `This unpicks everything: ${n} ${n === 1 ? 'slip' : 'slips'} in the logbook, your notions, your lint and every finished job. Settings stay as they are.`),
          h(
            'div',
            { class: 'ul-start-row is-left' },
            button('Unpick it all', () => {
              (game as Loom).unpick();
              // drop any test address, then begin again from the first screen
              history.replaceState(null, '', location.pathname + '#/underloom');
              location.reload();
            }, { icon: X, class: 'is-danger' }),
            button('Keep it', () => turn(null)),
          ),
        ],
      ];
    },
  };

  const layer: Layer = {
    el,
    pause: true,
    back() {
      if (page) turn(null);
      else close();
    },
    first: () => list.querySelector<HTMLElement>('.ul-item'),
    nav(n) {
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
    game.sound.play('ui-close');
    el.classList.remove('is-in');
    (game as Loom).persist?.();
    desk.close(layer);
  }
  return {
    get open() {
      return open;
    },
    show(at?: Page) {
      if (open) return;
      open = true;
      build();
      turn(null);
      host.append(el);
      game.sound.play('ui-open');
      desk.open(layer);
      void el.offsetWidth;
      el.classList.add('is-in');
      if (at) turn(at);
    },
    close,
  };
}
export type Menu = ReturnType<typeof makeMenu>;

/* ---------- fields, shared with the workbench ---------- */
let ids = 0;
export function slider(label: string, value: number, min: number, max: number, step: number, say: (v: number) => string, set: (v: number) => void) {
  const id = 'ul-f' + ids++;
  const out = h('output', { for: id, class: 'ul-field-val' }, say(value));
  const input = h('input', { id, type: 'range', min, max, step, value: String(value), class: 'ul-range' });
  const fill = () => input.style.setProperty('--at', String((+input.value - min) / (max - min || 1)));
  input.addEventListener('input', () => {
    out.textContent = say(+input.value);
    fill();
    set(+input.value);
  });
  fill();
  const el = h('div', { class: 'ul-field' }, h('label', { for: id }, label), out, input);
  return Object.assign(el, {
    write(v: number) {
      input.value = String(v);
      out.textContent = say(v);
      fill();
    },
    input,
  });
}
export function toggle(label: string, on: boolean, set: (on: boolean) => void) {
  const b = h(
    'button',
    {
      type: 'button',
      class: 'ul-toggle',
      role: 'switch',
      'aria-checked': String(on),
      onclick: () => {
        const now = b.getAttribute('aria-checked') !== 'true';
        b.setAttribute('aria-checked', String(now));
        set(now);
      },
    },
    h('span', {}, label),
    h('span', { class: 'ul-switch', 'aria-hidden': 'true' }, h('span', {})),
  );
  return b;
}
export function choice(label: string, options: { value: number; label: string }[], value: number, set: (v: number) => void) {
  const name = 'ul-r' + ids++;
  return h(
    'fieldset',
    { class: 'ul-seg' },
    h('legend', {}, label),
    h(
      'div',
      { class: 'ul-seg-row' },
      ...options.map((o) =>
        h(
          'label',
          {},
          h('input', { type: 'radio', name, value: String(o.value), checked: o.value === value, onchange: () => set(o.value) }),
          h('span', {}, o.label),
        ),
      ),
    ),
  );
}
