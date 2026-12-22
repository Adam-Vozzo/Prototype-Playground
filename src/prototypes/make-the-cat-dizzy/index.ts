import { h, useStyles } from '../../lib/dom';
import type { MountFn } from '../../types';
import meta from './meta';
import css from './style.css?inline';

export const mount: MountFn = (container, { slug, signal }) => {
  useStyles(css, signal);
  // The original game owns its document, deferred script order and animation
  // clocks. A local frame preserves all three and its relative asset paths.
  const game = h('iframe', {
    class: 'mtcd-game',
    title: meta.title,
    src: `${import.meta.env.BASE_URL}${slug}/index.html`,
  });
  container.append(game);
  return () => game.remove();
};
