import type { MountFn } from '../../types';
import { h, useStyles } from '../../lib/dom';
import css from './style.css?inline';
import boughUrl from './assets/boughs.webp?url';
import normalUrl from './assets/boughs-normal.webp?url';
import riderUrl from './assets/rider.bin?url';
import { createDirector } from './cameras';
import { createRide } from './ride';
import { createWorld } from './world';

export const mount: MountFn = (root, { signal }) => {
  useStyles(css, signal);
  const canvas = h('canvas', { class: 'cv-canvas' });
  root.append(h('div', { class: 'cv-root' }, canvas));
  void (async () => {
    const world = await createWorld(canvas, { rider: riderUrl, bough: boughUrl, normal: normalUrl }, { calm: false, high: true, signal, onProgress: () => {} });
    if (!world) return;
    const ride = createRide(world, () => true);
    const director = createDirector(world.camera, false);
    ride.reset();
    Object.assign(window, { __carve: { world, ride, director } });
  })();
  return () => {};
};
