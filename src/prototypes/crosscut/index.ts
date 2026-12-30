import type { MountFn } from '../../types';
import { h } from '../../lib/dom';
import { mountDuel } from './duel';

export const mount: MountFn = async (root, context) => {
  const route = '#/' + context.slug;
  const pixel = new URLSearchParams(location.hash.split('?')[1]).get('look') === 'pixel';
  if (!pixel) {
    const court = await import('./looks/three/presentation');
    if (context.signal.aborted) return;
    // Only fall back on a renderer failure. A game error should reach the host.
    let gpu;
    try {
      gpu = court.renderer();
    } catch {
      // The pixel court also works without WebGL 2.
    }
    if (gpu) {
      const renderer = gpu;
      return mountDuel(root, context, {
        ...court,
        createView: (canvas, tuning, camera) => court.createView(canvas, tuning, camera, renderer),
      }, h('a', { href: route + '?look=pixel' }, 'New duel in pixel art'));
    }
  }

  const court = await import('./looks/pixel/presentation');
  if (context.signal.aborted) return;
  return mountDuel(root, context, court, pixel ? h('a', { href: route }, 'New duel in 3D') : undefined);
};
