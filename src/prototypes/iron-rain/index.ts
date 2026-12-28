import { h, useStyles } from '../../lib/dom';
import type { MountFn } from '../../types';
import meta from './meta';
import css from './style.css?inline';

export const mount: MountFn = (container, { slug, signal }) => {
  useStyles(css, signal);
  // Keep the game's canvas, input listeners and audio in one local document.
  // It sets data-bare on the frame during waves and restores Library on pause.
  const game = h('iframe', {
    class: 'ir-game',
    title: meta.title,
    src: `${import.meta.env.BASE_URL}${slug}/index.html?view=45`,
    allowfullscreen: true,
  });
  game.addEventListener('load', () => game.focus({ preventScroll: true }), { once: true, signal });
  container.append(game);
  return () => game.remove();
};
