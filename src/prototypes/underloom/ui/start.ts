/** The first screen: the place itself, live, with the name hung from the loom above it. Also the waiting card. */
import { ArrowLeft, Play, Spool, X } from 'lucide';
import * as T from 'three';
import { h } from '../../../lib/dom';
import { icon } from '../../../lib/icon';
import { setBusy } from '../../../lib/feedback';
import { begun, current, erase, peek, SLOTS } from '../game/save';
import type { Loom } from '../game/game';
import type { Game } from '../game/types';
import { regions } from '../world/plan';
import { button, type Desk, type Layer } from './parts';

/** The name, each letter tied to its own warp thread. */
export function wordmark(cls = '') {
  const el = h('span', { class: 'ul-mark ' + cls, 'aria-hidden': 'true' });
  [...'Underloom'].forEach((ch, i) => {
    const drop = [0, 3, 1, 4, 2, 1, 5, 4, 0][i],
      tie = [0.24, 0.2, 0.36, 0.42, 0.38, 0.36, 0.5, 0.5, 0.2][i];
    el.append(h('span', { class: 'ul-mark-l' + (ch === 'o' ? ' is-o' : ''), style: `--i:${i};--drop:${drop};--tie:${tie}` }, ch));
  });
  return el;
}

/** 'The Thrums, the Heap. ' */
function placeOf(id: string) {
  const [region, room] = id.split('.'),
    r = regions.find((g) => g.id === region),
    p = r?.rooms[room];
  return p ? `${r!.title}, ${p.name}. ` : '';
}

export function makeStart(host: HTMLElement, game: Game, desk: Desk, begin: () => void) {
  const old = begun(game.save);
  const controls = h('p', { class: 'ul-start-keys' });
  const go = button(
    old ? 'Continue' : 'Begin',
    () => {
      close();
      begin();
    },
    { icon: Play, class: 'is-main is-big' },
  );
  const lib = h('a', { class: 'ul-btn is-quiet', href: '#/' }, icon(ArrowLeft) as unknown as Node, h('span', { class: 'ul-btn-text' }, 'Library'));
  const row = h('div', { class: 'ul-start-row' }, go, button('Threads', () => threads(), { icon: Spool, class: 'is-quiet' }), lib);
  /** Three games side by side, each on its own bobbin. */
  const list = h('ul', { class: 'ul-slots' }),
    shelf = h('div', { class: 'ul-shelf-slots', hidden: true }, list, button('Back', () => front(), { icon: ArrowLeft, class: 'is-quiet' }));
  const names = ['First thread', 'Second thread', 'Third thread'],
    time = (s: number) => (s < 3600 ? `${Math.max(1, Math.round(s / 60))} min` : `${Math.floor(s / 3600)} h ${Math.round((s % 3600) / 60)} min`);
  function threads(sure = 0) {
    const loom = game as Loom;
    const rows = Array.from({ length: SLOTS }, (_, i) => {
      const n = i + 1,
        here = n === current(),
        s = peek(n),
        used = here ? old : !!s && begun(s),
        room = used ? placeOf(s!.bedRoom || s!.room) : '',
        open = button(
          used ? names[i] : 'An empty bobbin',
          () => {
            if (here) return go.click();
            open.querySelector('.ul-btn-text')!.textContent = used ? 'Winding on…' : 'Threading up…';
            setBusy(open, true);
            loom.leave(n);
            location.reload();
          },
          { class: 'ul-slot-open' + (here ? ' is-on' : ''), note: used ? `${room}${time(s!.played)}, ${s!.stitches.length} ${s!.stitches.length === 1 ? 'stitch' : 'stitches'}${here ? '. This one is on the loom' : ''}` : here ? 'On the loom now' : 'Begin another game here' },
        );
      if (sure === n)
        return h(
          'li',
          { class: 'ul-slot' },
          h('p', { class: 'ul-slot-ask' }, `Unpick the ${names[i].toLowerCase()}? It can't be wound up again.`),
          button('Unpick it', () => {
            if (here) {
              loom.unpick();
              location.reload();
              return;
            }
            erase(n);
            threads();
          }, { icon: X, class: 'is-danger' }),
          button('Keep it', () => threads()),
        );
      return h('li', { class: 'ul-slot' }, open, used && button('Unpick', () => threads(n), { icon: X, class: 'is-quiet', name: `Unpick the ${names[i].toLowerCase()}` }));
    });
    list.replaceChildren(...rows);
    row.hidden = controls.hidden = line.hidden = true;
    shelf.hidden = false;
    (list.querySelector<HTMLElement>(sure ? `li:nth-child(${sure}) button:last-child` : '.is-on') ?? list.querySelector('button'))?.focus();
  }
  function front() {
    row.hidden = controls.hidden = line.hidden = false;
    shelf.hidden = true;
    go.focus();
  }
  const line = h('p', { class: 'ul-start-line' }, 'You are small. The building is not. The animals have their own business.');
  const el = h(
    'section',
    { class: 'ul-start', role: 'dialog', 'aria-label': 'Underloom' },
    h('h1', { class: 'ul-start-name' }, wordmark(), h('span', { class: 'ul-hear' }, 'Underloom')),
    line,
    row,
    controls,
    shelf,
  );
  let open = false,
    t = 0,
    device = '';
  const layer: Layer = {
    el,
    back: () => (shelf.hidden ? undefined : front()),
    first: () => go,
    key(e) {
      return e.code === 'Escape' && !!shelf.hidden;
    },
  };
  function words() {
    device = game.input.device;
    controls.textContent =
      device === 'touch'
        ? 'Left thumb walks, right thumb looks round. Jump, Strike and the rest are buttons, and Use appears beside things. Sound helps.'
        : device === 'pad'
          ? 'Sticks to walk and look, A to jump, B to dash, X to strike, Y to talk, take or open. Start shows the rest. Sound helps.'
          : 'W A S D and mouse, Space to jump, Shift to dash, left-click to strike, F to talk, take or open. Esc shows the rest. Sound helps.';
  }
  function close() {
    if (!open) return;
    open = false;
    el.classList.add('is-out');
    setTimeout(() => el.remove(), 400);
    desk.close(layer);
    game.player.freeze(false);
  }
  const from = new T.Vector3(),
    to = new T.Vector3(),
    side = new T.Vector3();
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  return {
    get open() {
      return open;
    },
    show() {
      open = true;
      words();
      host.append(el);
      desk.open(layer);
      game.player.freeze(true);
    },
    update(dt: number) {
      if (!open) return;
      t += dt;
      if (device !== game.input.device) words();
    },
    /** Drift the camera round the area's own view of itself, or round the hero if it has none. */
    view(camera: T.PerspectiveCamera) {
      if (!open) return;
      const v = game.area.vista;
      const s = still.matches ? 0 : Math.sin(t * 0.09),
        r = still.matches ? 0 : Math.sin(t * 0.063 + 1);
      if (v) {
        from.copy(v.pos);
        to.copy(v.look);
      } else {
        const p = game.player,
          a = p.yaw + 0.5;
        to.copy(p.pos).setY(p.pos.y + 1.9);
        from.set(p.pos.x + Math.sin(a) * 4.6, p.pos.y + 0.9, p.pos.z + Math.cos(a) * 4.6);
      }
      side.subVectors(to, from);
      const reach = side.length();
      side.cross(camera.up).normalize();
      from.addScaledVector(side, s * Math.min(2.2, reach * 0.07));
      from.y += r * Math.min(0.7, reach * 0.02);
      camera.position.copy(from);
      camera.lookAt(to);
    },
    close,
  };
}
export type Start = ReturnType<typeof makeStart>;

/** Shown while a place is being built. Thread winds on to a bobbin as it goes. */
export function makeWait(host: HTMLElement) {
  const text = h('p', { class: 'ul-wait-text' }, 'Finding the end of the thread…'),
    fill = h('span', { class: 'ul-wait-fill' });
  const el = h('div', { class: 'ul-wait', role: 'status' }, h('div', { class: 'ul-wait-bar', 'aria-hidden': 'true' }, fill), text);
  host.append(el);
  return {
    el,
    say(words: string, done: number) {
      if (text.textContent !== words) text.textContent = words;
      fill.style.transform = `scaleX(${Math.max(0.02, Math.min(1, done))})`;
    },
    show(on: boolean) {
      el.classList.toggle('is-in', on);
      if (on) fill.style.transform = 'scaleX(0.02)';
    },
  };
}
