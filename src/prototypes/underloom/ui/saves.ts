/** Three games side by side on the title screen: where each one slept, for how long it has been going, and what it has learned. */
import { Copy, Play, Plus, RotateCcw, Trash2, X } from 'lucide';
import { h } from '../../../lib/dom';
import { setBusy } from '../../../lib/feedback';
import { icon, type IconNode } from '../../../lib/icon';
import { begun, current, erase, peek, put, SLOTS } from '../game/save';
import type { Loom } from '../game/game';
import type { Game, Save } from '../game/types';
import { regions } from '../world/plan';
import { stitches } from '../world/plan/stitches';
import { button } from './parts';
import { pen } from './pix';
import { inks, print, VIEW } from './plate';
import { hung, motif } from './smock';

/** What a link may carry on to the next mounting of the game. */
const KEEP = ['debug', 'halt', 'pixels', 'blind'];
const asked = () => new URLSearchParams(location.hash.split('?')[1] ?? '');
/**
 * Put the game up again from the beginning, without loading the page: the browser still counts it as the same visit, so sound may start at once.
 * `play` goes straight in, `title` shows the title.
 */
export function again(what: 'play' | 'title') {
  const q = new URLSearchParams([...asked()].filter(([k]) => KEEP.includes(k)));
  // never the same address twice running, or nothing would happen
  q.set(what, String(Date.now() % 1e7));
  location.hash = '#/underloom?' + q;
}
/** Someone has come straight in by such a link: the address is tidied, so that a reload shows the title. */
export function tidy() {
  const q = asked();
  if (!q.has('play')) return;
  q.delete('play');
  // `index.ts` has already read what it needs
  history.replaceState(null, '', `${location.pathname}${location.search}#/underloom${q.size ? '?' + q : ''}`);
}

const place = (s: Save) => {
  const [region, room] = (s.bedRoom || s.room).split('.'),
    r = regions.find((g) => g.id === region);
  const name = r?.rooms[room]?.name ?? '';
  // some rooms are called after the region they are the middle of
  return { region: r?.title ?? '', tint: r?.tint, room: name === r?.title ? '' : name };
};
const time = (t: number) => (t < 3600 ? `${Math.max(1, Math.round(t / 60))}\u00a0min` : `${Math.floor(t / 3600)}\u00a0h ${Math.floor((t % 3600) / 60)}\u00a0min`);
const day = (when: number) => {
  if (!when) return '';
  const days = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(when).setHours(0, 0, 0, 0)) / 864e5);
  return days <= 0 ? 'Today' : days === 1 ? 'Yesterday' : days < 7 ? `${days} days ago` : new Date(when).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
};
/** A loose thread for an empty slot, a wound bobbin until the first picture. */
function blank(empty: boolean) {
  const p = pen(VIEW.w, VIEW.h);
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) p.dot(x, y, empty ? ((x + y) % 2 ? '#1d1813' : '#221c16') : (x + y) % 2 ? '#4a3f30' : '#3f3528');
  if (empty) {
    for (let i = 6; i < p.w - 8; i += 5) for (const y of [6, p.h - 7]) p.box(i, y, 3, 1, '#6f6450');
    for (let j = 6; j < p.h - 8; j += 5) for (const x of [6, p.w - 7]) p.box(x, j, 1, 3, '#6f6450');
    p.line(38, 46, 65, 19, '#938466');
    p.disc(66, 18, 3, '#938466', 1.5);
    p.line(66, 18, 78, 24, '#ab7234');
    p.line(78, 24, 83, 21, '#ab7234');
  } else {
    const gold = '#efb94c', wood = '#b58554', dark = '#2b2018';
    p.line(24, 48, 33, 44, gold);
    p.line(33, 44, 42, 47, gold);
    p.line(42, 47, 55, 40, gold);
    p.box(43, 20, 26, 24, dark);
    for (let y = 22; y < 43; y += 2) {
      p.line(44, y, 67, y - 2, '#bf7432', 2);
      p.line(46, y, 61, y - 1, gold);
      p.box(49, y, 4, 1, '#ffe297');
    }
    for (const y of [15, 43]) p.plate(39, y, 34, 6, wood, '#e5c38b', dark);
    p.line(62, 37, 80, 15, '#fff0c2');
    p.disc(81, 14, 3, '#fff0c2', 1.5);
  }
  return p.canvas;
}
const icons = (n: IconNode) => icon(n, 18) as unknown as Node;
const nth = ['first', 'second', 'third'];
const all = Array.from({ length: SLOTS }, (_, i) => i + 1);
/** The last game deleted, until another is played. Outlives the title screen being put up again. */
let binned: { n: number; save: Save } | null = null;

export function makeSaves(game: Game, onplay: () => void) {
  const loom = game as Loom,
    el = h('ul', { class: 'ul-saves' }),
    said = h('p', { class: 'ul-saves-say', role: 'status' });
  const used = (n: number) => {
    const s = n === current() ? game.save : peek(n);
    return s && begun(s) ? s : null;
  };
  /** The focus goes where the thing that was pressed has gone. */
  function draw(sure = 0, focus = 0, what = '') {
    el.replaceChildren(...all.map((n) => card(n, sure === n)));
    if (!focus) return;
    const li = el.children[focus - 1];
    ((what && li.querySelector<HTMLElement>(what)) || li.querySelector<HTMLElement>('button'))?.focus();
  }
  function play(n: number, b: HTMLButtonElement) {
    binned = null;
    if (n === current()) return onplay();
    setBusy(b, true);
    // A moment, so that the press is seen before everything is taken down.
    setTimeout(() => {
      loom.leave(n);
      again('play');
    }, 30);
  }
  function card(n: number, sure: boolean) {
    const s = used(n);
    if (!s) {
      const back = binned?.n === n;
      const b = h(
        'button',
        { type: 'button', class: 'ul-save-open', 'aria-label': `New game, in the ${nth[n - 1]} place`, onclick: () => play(n, b) },
        hung(blank(true), 1, 'ul-save-pic'),
        h('span', { class: 'ul-save-words' }, h('span', { class: 'ul-save-do' }, icons(Plus), 'New game'), h('span', { class: 'ul-save-more' }, back ? 'Deleted just now' : 'From the beginning')),
      );
      return h('li', { class: 'ul-save is-empty' }, b, h('div', { class: 'ul-save-acts' }, back && button('Undo', undo, { icon: RotateCcw, class: 'is-quiet', name: 'Undo: bring back the game you deleted' })));
    }
    const { region, room, tint } = place(s),
      m = s.map?.plates,
      pic = m?.bed ?? m?.['place:' + (s.bedRoom || s.room).split('.')[0]],
      rooms = Object.values(s.map?.rooms ?? {}).filter((v) => v === 2).length,
      know = Object.keys(stitches).filter((id) => s.stitches.includes(id)),
      far = `${know.length}\u00a0${know.length === 1 ? 'stitch' : 'stitches'}${rooms ? `, ${rooms}\u00a0${rooms === 1 ? 'room' : 'rooms'}` : ''}`;
    if (sure)
      return h(
        'li',
        { class: 'ul-save is-asking' },
        h('p', { class: 'ul-save-ask' }, `Delete this game? ${room || region}, ${time(s.played)}, ${far}.`),
        h('div', { class: 'ul-save-acts' }, button('Delete it', () => bin(n), { icon: Trash2, class: 'is-danger' }), button('Keep it', () => draw(0, n, '.is-delete'), { icon: X, class: 'is-keep' })),
      );
    const b = h(
      'button',
      { type: 'button', class: 'ul-save-open' + (n === current() ? ' is-on' : ''), 'aria-label': `Continue. ${room ? room + ', ' : ''}${region}. ${time(s.played)}, ${far}. ${day(s.when)}`, onclick: () => play(n, b) },
      hung(pic ? print(pic, tint, inks.night) : blank(false), 1, 'ul-save-pic'),
      h(
        'span',
        { class: 'ul-save-words' },
        h('span', { class: 'ul-save-do' }, icons(Play), 'Continue'),
        h('span', { class: 'ul-save-room' }, room || region),
        room && h('span', { class: 'ul-save-more' }, region),
        h('span', { class: 'ul-save-more' }, `${time(s.played)}, ${far}`),
        know.length > 0 && h('span', { class: 'ul-save-hoops', 'aria-hidden': 'true' }, ...know.map((id) => hung(motif(id), 1))),
        s.when > 0 && h('span', { class: 'ul-save-more is-when' }, day(s.when)),
      ),
    );
    return h(
      'li',
      { class: 'ul-save' },
      b,
      h(
        'div',
        { class: 'ul-save-acts' },
        button('Copy', () => copy(n), { icon: Copy, class: 'is-quiet', name: `Copy the ${nth[n - 1]} game` }),
        button('Delete', () => {
          said.textContent = '';
          draw(n, n, '.is-keep');
        }, { icon: Trash2, class: 'is-quiet is-delete', name: `Delete the ${nth[n - 1]} game` }),
      ),
    );
  }
  function copy(n: number) {
    const to = all.find((q) => !used(q));
    if (!to) {
      game.sound.play('ui-no');
      said.textContent = 'There is no empty place to copy it to. Delete one first.';
      return;
    }
    if (n === current()) loom.persist();
    put(to, peek(n)!);
    if (binned?.n === to) binned = null;
    game.sound.play('ui-ok');
    said.textContent = `Copied to the ${nth[to - 1]} place.`;
    draw(0, to);
  }
  function bin(n: number) {
    if (n === current()) loom.persist();
    binned = { n, save: peek(n)! };
    game.sound.play('ui-ok');
    if (n !== current()) {
      erase(n);
      said.textContent = 'Deleted. Undo brings it back.';
      return draw(0, n, '.ul-save-acts button');
    }
    // The one behind this screen. Put up whichever was played last instead, or the beginning.
    const next = all.filter((q) => q !== n && used(q)).sort((a, b) => used(b)!.when - used(a)!.when)[0];
    loom.leave(next ?? n);
    erase(n);
    again('title');
  }
  function undo() {
    if (!binned) return;
    const { n, save } = binned;
    binned = null;
    game.sound.play('ui-ok');
    if (n === current()) loom.leave(n);
    put(n, save);
    if (n === current()) return again('title');
    said.textContent = 'Back as it was.';
    draw(0, n);
  }
  draw();
  return {
    el: h('div', { class: 'ul-saves-box' }, el, said),
    any: () => !!binned || all.some((n) => used(n)),
    first: () => (el.querySelector<HTMLElement>('.is-on') ?? el.querySelector<HTMLElement>('.ul-save-open'))!,
    /** Esc out of a question. */
    back() {
      const i = [...el.children].findIndex((c) => c.classList.contains('is-asking'));
      if (i >= 0) draw(0, i + 1, '.is-delete');
    },
  };
}
