import { h, useStyles } from '../../lib/dom';
import type { MountFn } from '../../types';
import { compose } from './engine/compose';
import { unpack } from './engine/pack';
import { BIOMES, type BiomeId, type Recipe } from './engine/world';
import css from './style.css?inline';
import { app } from './ui/app';
import { clean } from './ui/names';

export const mount: MountFn = async (root, { signal, slug }) => {
  useStyles(css, signal);
  const q = new URLSearchParams(location.hash.split('?')[1] ?? '');
  let ui: ReturnType<typeof app>;
  try {
    ui = app(root, signal, slug);
  } catch (e) {
    if ((e as Error).message !== 'no-webgl2') throw e;
    root.replaceChildren(h('div', { class: 's s-sorry' }, h('p', {}, 'This needs WebGL 2, which this browser has turned off or doesn’t have. A recent version of Chrome, Safari or Firefox will open it.')));
    return;
  }
  // A link carries a whole world (?w=) or just a name and a place (?seed=&biome=).
  let recipe: Recipe | null = null;
  let shared = false;
  const biome = BIOMES.includes(q.get('biome') as BiomeId) ? (q.get('biome') as BiomeId) : 'bells';
  if (q.has('w')) recipe = await unpack(q.get('w')!);
  else if (q.has('seed')) recipe = compose(biome, clean(q.get('seed')!) || 'quiet copper 1');
  if (recipe) {
    shared = true;
    // Reloading should bring back your own work, not the link again.
    history.replaceState(null, '', `#/${slug}`);
  } else {
    const saved = localStorage.getItem('strata:world');
    if (saved) recipe = await unpack(saved);
  }
  if (signal.aborted) return;
  if (q.has('debug') || q.has('test')) Object.assign(window, { strata: ui });
  if (q.has('debug')) {
    const out = h('output', { class: 's-debug' });
    root.querySelector('.s')?.append(out);
    let was = ui.stage.view.resolves;
    const timer = setInterval(() => {
      const { frameMs, view, items } = ui.stage;
      out.textContent = `${frameMs.toFixed(1)} ms, ${Math.round(1000 / (frameMs || 1))} fps\n${view.vw}×${view.vh} at ${view.scale}×\n${(view.resolves - was) * 2} redraws/s, ${items.length} things`;
      was = view.resolves;
    }, 500);
    signal.addEventListener('abort', () => clearInterval(timer), { once: true });
  }
  await ui.open({ recipe, shared });
};
