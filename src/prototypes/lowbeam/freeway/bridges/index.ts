import type * as T from 'three';
import type { FreewayLayer } from '../view.ts';
import { allLinks } from '../layout/index.ts';
import { crossings, span } from './plan.ts';
import { Stock, type Bundle } from './stock.ts';
import { viaduct } from './viaduct.ts';
import { spans } from './render.ts';
import { landmark } from './landmarks.ts';

let built: Bundle[] | undefined;
let pending: Promise<void> | undefined;

async function prepare() {
  const scheduler = (globalThis as { scheduler?: { yield?: () => Promise<void> } }).scheduler;
  const stock = new Stock();
  const openings = crossings();
  let start = performance.now();
  for (const link of allLinks) {
    const bridge = span(link);
    viaduct(stock, link, openings[link.id], bridge);
    if (bridge) landmark(stock, link, bridge);
    if (performance.now() - start > 6) {
      if (scheduler?.yield) await scheduler.yield();
      else await new Promise<void>(resolve => setTimeout(resolve, 0));
      start = performance.now();
    }
  }
  built = stock.finish();
}

export function prepareBridges(): Promise<void> {
  return pending ??= prepare().catch(error => {
    pending = undefined;
    throw error;
  });
}

export function createBridges(scene: T.Scene, grain: T.Texture): FreewayLayer {
  if (!built) throw Error('Await prepareBridges() before creating bridges');
  const members = spans(scene, grain, built);
  return {
    update(view, camera) {
      members.wet.value = view.wet;
      members.clock.value = view.seconds * view.motion;
      members.select(camera, view.quality);
    },
    dispose: members.dispose,
  };
}
