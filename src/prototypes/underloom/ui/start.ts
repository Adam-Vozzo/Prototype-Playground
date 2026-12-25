/** The first screen: the place itself, live, with the name hung from the loom above it. Also the waiting card. */
import { ArrowLeft, Play, SlidersHorizontal, Swords } from 'lucide';
import * as T from 'three';
import { setBusy } from '../../../lib/feedback';
import { h } from '../../../lib/dom';
import { icon } from '../../../lib/icon';
import type { Game } from '../game/types';
import { button, type Desk, type Layer } from './parts';
import { again, makeSaves } from './saves';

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

export function makeStart(host: HTMLElement, game: Game, desk: Desk, begin: () => void, onsettings: () => void) {
  const controls = h('p', { class: 'ul-start-keys' });
  const go = () => {
    close();
    begin();
  };
  const saves = makeSaves(game, go),
    some = saves.any(),
    first = button('Begin', go, { icon: Play, class: 'is-main is-big' });
  const practise = button('Practise', () => {
    setBusy(practise, true);
    setTimeout(() => again('practise'), 30);
  }, { icon: Swords, class: 'is-quiet', name: 'Practise in the Sampler, with every stitch' });
  const row = h(
    'div',
    { class: 'ul-start-row' },
    !some && first,
    practise,
    button('Settings', onsettings, { icon: SlidersHorizontal, class: 'is-quiet' }),
    h('a', { class: 'ul-btn is-quiet', href: '#/' }, icon(ArrowLeft) as unknown as Node, h('span', { class: 'ul-btn-text' }, 'Library')),
  );
  const el = h(
    'section',
    { class: 'ul-start' + (some ? ' has-saves' : ''), role: 'dialog', 'aria-label': 'Underloom' },
    h('h1', { class: 'ul-start-name' }, wordmark(), h('span', { class: 'ul-hear' }, 'Underloom')),
    !some && h('p', { class: 'ul-start-line' }, 'You are small. The building is not. The animals have their own business.'),
    some && saves.el,
    row,
    !some && controls,
  );
  let open = false,
    t = 0,
    device = '';
  const layer: Layer = {
    el,
    back: saves.back,
    first: () => (some ? saves.first() : first),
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
