/** The sewing basket: the smock with everything sewn on it, the stitches learned and how each is worked, what is worn, and what's on the Crook. */
import { h } from '../../../lib/dom';
import type { Game } from '../game/types';
import { commissions, commissionState, progress } from '../sim/commissions';
import { growth, setHead, totals, wear } from '../sim/items';
import { notions } from '../sim/notions';
import { heads, stitches } from '../world/plan/stitches';
import { bit } from './bits';
import { say, type Nav } from './parts';
import { drawSmock, headPicture, hung, motif, SMOCK } from './smock';

export type Shelf = 'smock' | 'stitches' | 'notions' | 'crook' | 'purse';
/** A page of the menu that keeps some of the controls for itself. */
export interface PageKeys {
  nav?(n: Nav): boolean;
  key?(e: KeyboardEvent): boolean;
  back?(): boolean;
  close?(): void;
}

/** How each stitch is worked. The words in braces turn into whatever key, button or patch of glass does it. */
export const working: Record<string, string[]> = {
  running: ['{dash} on the ground, or once in the air. Keep it held to run.', '{crouch} out of a run to slide under things.'],
  tacking: ['Hold {aim} to aim a pin, and let go to throw it.', 'Hold {use} with empty hands and they come back.'],
  catch: ['{line} at a ring to be pulled to it. Hold it to swing.', 'Light things come to you instead.'],
  ladder: ['{jump} at a wall to catch hold of it, and {jump} again to leave.'],
  bell: ['Keep {jump} held as you fall.'],
  toll: ['{toll}, and everything near stops to listen.'],
  wick: ['{wick} to light the Crook, and again to put it out.'],
  plumb: ['Under water, {crouch} to put on the lead.', 'Hold {jump} on the bottom to take it off.'],
  bias: ['{jump} again, off nothing.'],
  unpick: ['Hold {use} on red thread, and pull with the beat.'],
};
const words = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const upper = (s: string) => s.replace(/^./, (c) => c.toUpperCase());
let last: Shelf = 'stitches';

export function basket(game: Game): [string, Node[], PageKeys] {
  const canvas = document.createElement('canvas');
  const tally = h('dl', { class: 'ul-tally' }),
    figure = h('div', { class: 'ul-smock' }, canvas, tally),
    shelf = h('div', { class: 'ul-shelf', role: 'tabpanel', id: 'ul-shelf' }),
    told = h('p', { role: 'status' }),
    /** The odd remark about whatever has the focus. */
    about = h('p', { class: 'ul-notion-text' }),
    foot = h('div', { class: 'ul-basket-say' }, told, about);
  const labels: [Shelf, string][] = [
    ['smock', 'Smock'],
    ['stitches', 'Stitches'],
    ['notions', 'Notions'],
    ['crook', 'Crook'],
    ['purse', 'Purse'],
  ];
  const tabs = new Map(
    labels.map(([id, label]) => [id, h('button', { type: 'button', role: 'tab', class: 'ul-tab is-' + id, 'aria-controls': 'ul-shelf', onclick: () => open(id) }, label)] as const),
  );
  const body = h('div', { class: 'ul-basket' }, h('div', { class: 'ul-tabs', role: 'tablist', 'aria-label': 'Sewing basket' }, ...tabs.values()), figure, shelf, foot);
  let on: Shelf = last,
    /** A notion waiting for something else to come off. */
    swap: string | null = null;

  /** Whole screen pixels per texel, as large as there's room for. */
  function fit() {
    const box = figure.getBoundingClientRect();
    if (!box.width) return;
    const dpr = devicePixelRatio || 1,
      tall = body.clientHeight - (body.dataset.shelf === 'smock' ? 60 : 0),
      side = getComputedStyle(figure).flexDirection === 'row',
      want = side ? Math.min((box.width - 170) / SMOCK.w, tall / SMOCK.h) : Math.min(box.width / SMOCK.w, (tall - 170) / SMOCK.h);
    hung(canvas, Math.max(1, Math.floor(want * dpr) / dpr), 'ul-smock-pic');
  }
  const watch = new ResizeObserver(fit);

  function draw() {
    const g = growth(game);
    drawSmock(
      { patches: g.patches, spools: g.spools, temper: g.temper, pockets: g.pockets, pins: g.pinsMax, worn: g.worn.map((id) => notions[id]?.tint ?? 0xb3a686), room: g.room, head: g.crook },
      canvas,
    );
    const row = (name: string, n: number, of: number, what: string) => h('div', {}, h('dt', {}, name), h('dd', {}, h('b', {}, String(n)), ' of ' + of), h('dd', { class: 'ul-tally-what' }, what));
    tally.replaceChildren(
      row('Patches', g.patches, totals.patches, g.patches >= totals.patches - 1 ? 'Every stitch they had in them' : `${upper(words[3 - g.towards])} more for a stitch`),
      row('Spools', g.spools, totals.spools, `You hold ${game.player.threadMax} thread`),
      row('Tempers', g.temper, totals.tempers, 'Each one hits harder'),
      row('Pockets', g.pockets, totals.pockets, `Room for ${words[g.room] ?? g.room} notions`),
      row('Pins', g.pinsMax, totals.pins, g.stitches.includes('tacking') ? 'Long ones, for throwing' : 'Nowhere to carry them yet'),
    );
  }

  /* ---------- the shelves ---------- */
  const shelves: Record<Shelf, () => Node[]> = {
    smock: () => [],
    stitches() {
      const g = growth(game),
        have = Object.keys(stitches).filter((id) => g.stitches.includes(id)),
        left = Object.keys(stitches).length - have.length;
      return [
        ...(have.length ? [] : [h('p', { class: 'ul-note' }, 'No stitches yet. They are learned by meeting whoever knows them.')]),
        h(
          'ul',
          { class: 'ul-hoops' },
          ...have.map((id) =>
            h(
              'li',
              {},
              hung(motif(id), 2),
              h('div', {}, h('h3', {}, stitches[id].name), h('p', { class: 'ul-hoop-gives' }, stitches[id].gives), ...working[id].map((t) => h('p', { class: 'ul-hoop-how' }, ...say(t, game.input)))),
            ),
          ),
        ),
        ...(left
          ? [
              h(
                'div',
                { class: 'ul-hoops-left' },
                ...Array.from({ length: left }, () => hung(motif(null), 2)),
                h('p', { class: 'ul-note' }, left === 1 ? 'One hoop, still empty.' : `${upper(words[left])} hoops, still empty.`),
              ),
            ]
          : []),
      ];
    },
    notions() {
      const g = growth(game),
        own = Object.keys(notions).filter((id) => g.owned[id] > 0),
        off = own.filter((id) => !g.worn.includes(id)),
        free = Math.max(0, g.room - g.worn.length);
      const row = (id: string, worn: boolean) => {
        const n = notions[id];
        return h(
          'button',
          {
            type: 'button',
            class: 'ul-notion' + (worn ? ' is-worn' : '') + (swap === id ? ' is-next' : ''),
            'data-id': id,
            'aria-pressed': String(worn),
            onclick: () => change(id, worn),
          },
          hung(bit(id), 3),
          h(
            'span',
            { class: 'ul-notion-words' },
            h('span', { class: 'ul-notion-name' }, n.name),
            h('span', { class: 'ul-notion-what' }, n.effect + '.'),
          ),
          h('span', { class: 'ul-notion-do' }, worn ? (swap ? 'Swap out' : 'Take off') : swap === id ? 'Leave it' : 'Wear'),
        );
      };
      if (!own.length)
        return [h('p', { class: 'ul-note' }, 'No notions yet. They are small sewing goods, each good for one thing. The Ha’penny Three sell some in Selvage, odd jobs pay in them, and the rest are lying about.')];
      return [
        h('h3', { class: 'ul-log-sort' }, h('span', {}, swap ? `Swap ${notions[swap].name} for` : 'Worn'), h('span', { class: 'ul-log-count' }, `${g.worn.length} of ${g.room}`)),
        h(
          'div',
          { class: 'ul-notions' + (swap ? ' is-swapping' : '') },
          ...g.worn.filter((id) => notions[id]).map((id) => row(id, true)),
          free > 0 && h('p', { class: 'ul-notion-free' }, h('span', { class: 'ul-notion-holes', 'aria-hidden': 'true' }, ...Array.from({ length: Math.min(free, 8) }, () => h('i', {}))), free > 9 ? 'Room for all of them' : `Room for ${words[free]} more`),
        ),
        ...(off.length ? [h('h3', { class: 'ul-log-sort' }, h('span', {}, 'In the basket'), h('span', { class: 'ul-log-count' }, String(off.length))), h('div', { class: 'ul-notions' }, ...off.map((id) => row(id, false)))] : []),
      ];
    },
    crook() {
      const g = growth(game),
        have = Object.keys(heads).filter((id) => g.crooks.includes(id)),
        left = Object.keys(heads).length - have.length;
      return [
        h('p', { class: 'ul-note' }, 'The head decides how it hits. Changing it takes no time at all, and can be done anywhere.'),
        h(
          'div',
          { class: 'ul-heads', role: 'radiogroup', 'aria-label': 'Head of the Crook' },
          ...have.map((id) =>
            h(
              'button',
              { type: 'button', role: 'radio', class: 'ul-head', 'data-id': id, 'aria-checked': String(g.crook === id), onclick: () => head(id) },
              hung(headPicture(id), 2),
              h('span', { class: 'ul-notion-words' }, h('span', { class: 'ul-notion-name' }, heads[id].name), h('span', { class: 'ul-notion-what' }, heads[id].does)),
              h('span', { class: 'ul-notion-do' }, g.crook === id ? 'On the Crook' : 'Put on'),
            ),
          ),
        ),
        ...(left ? [h('p', { class: 'ul-note' }, left === 1 ? 'There is one more somewhere.' : `There are ${words[left]} more, in other people’s keeping.`)] : []),
      ];
    },
    purse() {
      const g = growth(game),
        jobs = commissions.filter((c) => ['open', 'done'].includes(commissionState(game, c.id)));
      const list = (rows: [string, string][]) => h('ul', { class: 'ul-odds' }, ...rows.map(([a, b]) => h('li', {}, h('b', {}, a), h('span', {}, b))));
      return [
        h('p', { class: 'ul-purse' }, h('b', {}, String(game.player.lint)), ' lint'),
        h('h3', { class: 'ul-log-sort' }, h('span', {}, 'Keys')),
        g.keys.length ? list(g.keys.map((k) => [k.name, k.text])) : h('p', { class: 'ul-note' }, 'No keys. Most doors here want something else.'),
        h('h3', { class: 'ul-log-sort' }, h('span', {}, 'Odd jobs')),
        jobs.length
          ? list(jobs.map((c) => [c.title, commissionState(game, c.id) === 'done' ? c.met : `For ${c.who}. ${progress(game, c.id)}.`]))
          : h('p', { class: 'ul-note' }, 'None taken. The board in Selvage has some.'),
      ];
    },
  };

  /* ---------- doing things ---------- */
  const tell = (e: Event) => {
    const id = (e.target as HTMLElement).closest<HTMLElement>('.ul-notion')?.dataset.id;
    if (id && !swap) about.textContent = notions[id].text;
  };
  shelf.addEventListener('focusin', tell);
  shelf.addEventListener('pointerover', tell);
  function fill() {
    shelf.replaceChildren(...shelves[on]());
  }
  function open(id: Shelf, focus = false) {
    if (id !== on) game.sound.play('ui-tab');
    // the smock is only a page of its own where there isn't room for it beside the others
    on = last = id;
    swap = null;
    told.textContent = about.textContent = '';
    body.dataset.shelf = id;
    for (const [k, b] of tabs) {
      b.setAttribute('aria-selected', String(k === id));
      b.tabIndex = k === id ? 0 : -1;
    }
    fill();
    shelf.scrollTop = 0;
    if (focus) tabs.get(id)!.focus();
    tabs.get(id)!.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    fit();
  }
  /** After a change the same thing keeps the focus, wherever it has gone. */
  function again(id: string) {
    const top = shelf.scrollTop;
    fill();
    draw();
    shelf.scrollTop = top;
    const b = shelf.querySelector<HTMLElement>(`[data-id="${id}"]`);
    b?.focus({ preventScroll: true });
    b?.scrollIntoView({ block: 'nearest' });
  }
  function change(id: string, worn: boolean) {
    const n = notions[id];
    if (swap && worn) {
      const next = swap;
      if (wear(game, id, false) === 'fight') return no();
      swap = null;
      wear(game, next, true);
      told.textContent = `${notions[next].name} on, worn ${notions[next].worn}. ${n.name} off.`;
      return again(next);
    }
    if (swap === id) {
      swap = null;
      told.textContent = '';
      return again(id);
    }
    const did = wear(game, id, !worn);
    if (did === 'fight') return no();
    if (did === 'full') {
      swap = id;
      game.sound.play('ui-no');
      told.textContent = 'Every pocket is taken. Choose what comes off.';
      about.textContent = '';
      fill();
      shelf.scrollTop = 0;
      shelf.querySelector<HTMLElement>('.is-worn')?.focus();
      return;
    }
    told.textContent = worn ? `${n.name} off.` : `${n.name} on, worn ${n.worn}.`;
    again(id);
  }
  function no() {
    game.sound.play('ui-no');
    told.textContent = 'Not while something is after you.';
  }
  function head(id: string) {
    if (growth(game).crook === id) return;
    if (!setHead(game, id)) return no();
    told.textContent = `${heads[id].name} on.`;
    again(id);
  }
  const shown = () => labels.map(([id]) => id).filter((id) => tabs.get(id)!.offsetParent);
  const step = (n: number) => {
    const all = shown(),
      i = Math.max(0, all.indexOf(on));
    open(all[(i + n + all.length) % all.length], true);
  };

  draw();
  open(on);
  watch.observe(body);
  queueMicrotask(() => {
    if (!shown().includes(on)) open('stitches');
    fit();
  });
  return [
    'Sewing basket',
    [body],
    {
      nav(n) {
        if (n === 'prev' || n === 'next') return step(n === 'prev' ? -1 : 1), true;
        const a = document.activeElement;
        if (a instanceof HTMLElement && a.role === 'tab' && (n === 'left' || n === 'right')) {
          const all = shown(),
            i = all.indexOf(on) + (n === 'left' ? -1 : 1);
          if (!all[i]) return n === 'right';
          open(all[i], true);
          return true;
        }
        return false;
      },
      key(e) {
        if (e.code !== 'BracketLeft' && e.code !== 'BracketRight') return false;
        step(e.code === 'BracketLeft' ? -1 : 1);
        return true;
      },
      back() {
        if (!swap) return false;
        change(swap, false);
        return true;
      },
      close: () => watch.disconnect(),
    },
  ];
}
