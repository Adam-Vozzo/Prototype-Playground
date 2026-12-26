/**
 * Behind the loading screen: one of each shape that comes up later while somebody is playing, too faint to see. A browser makes the tools for
 * a slanted sheet, a shadow, a dashed ring or a cut corner the first time it has to paint one, and stands still for a tenth of a second or two
 * while it does. The first card under the Lens is a poor moment for that, and a loading screen a good one.
 *
 * What belongs here is anything with a slant, a filter, a clip-path or a round edge. What is only words and straight paper costs nothing.
 */
import { Bell } from 'lucide';
import { h } from '../../../lib/dom';
import { icon } from '../../../lib/icon';
import { makeGlass } from './glass';
import { ink } from './pix';

/** Long enough for a busy machine to have painted it, s. */
const UP = 2.5;

export function rehearse(root: HTMLElement) {
  // A pane of its own with one of every mark on it: the game's is wiped too soon.
  const glass = makeGlass(),
    lens = h('canvas', { class: 'ul-lens' });
  glass.size(root.clientWidth, root.clientHeight, 2);
  glass.mark('use', 20, 20, false, 0.5);
  glass.corners(60, 60, 12, 12, ink.bone);
  glass.buttonhole(60, 60, 10, 0.5, ink.bone);
  glass.reticle(100, 60, { aiming: true, sticks: true, pins: true });
  glass.eyelet(140, 60, 4, 0.4);
  glass.drawFrame(lens, glass.w, glass.h);
  const tones = ['threat', 'use', 'alive', 'dim'].map((t) => h('p', { class: 'ul-log-line' + (t === 'dim' ? ' is-dim' : ''), 'data-tone': t }, t));
  const el = h(
    'div',
    { class: 'ul-rehearsal', 'aria-hidden': 'true' },
    glass.canvas,
    lens,
    h('div', { class: 'ul-slip is-in' }, h('span', { class: 'ul-slip-pin' }), h('div', { class: 'ul-slip-scroll' }, h('p', { class: 'ul-slip-title' }, 'Nib'), h('p', { class: 'ul-slip-facts' }, 'lint'))),
    h('div', { class: 'ul-ring is-struck' }, icon(Bell, 20) as unknown as Node, h('span', {}, 'Bell')),
    h('p', { class: 'ul-toast is-good is-in' }, 'So'),
    h('p', { class: 'ul-toast is-bad is-in' }, 'No'),
    ...tones,
    h('input', { type: 'range', class: 'ul-range', tabindex: '-1' }),
  );
  root.append(el);
  const away = setTimeout(() => el.remove(), UP * 1000);
  return () => (clearTimeout(away), el.remove());
}
