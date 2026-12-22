import { h, useStyles } from '../../lib/dom';
import type { MountFn } from '../../types';
import { bestView } from './engine/compose';
import { BIOMES, type BiomeId } from './engine/world';
import css from './style.css?inline';
import { Stage } from './view/stage';

export const mount: MountFn = async (root, { signal }) => {
  useStyles(css, signal);
  const q = new URLSearchParams(location.hash.split('?')[1] ?? '');
  const canvas = h('canvas', { class: 's-canvas' });
  const box = h('div', { class: 's' }, canvas);
  root.append(box);
  const stage = new Stage(canvas, signal);
  const fit = () => {
    const d = devicePixelRatio || 1;
    const w = box.clientWidth;
    const hh = box.clientHeight;
    let s = Math.max(1, Math.round((Math.min(w, hh) * d) / 240));
    while (Math.ceil((hh * d) / s) > 530) s++;
    stage.size(w, hh, d, s);
  };
  fit();
  new ResizeObserver(fit).observe(box);
  const biome = (BIOMES.includes(q.get('biome') as BiomeId) ? q.get('biome') : 'bells') as BiomeId;
  const r = await stage.compose(biome, q.get('seed') ?? 'quiet copper 741');
  if (signal.aborted) return;
  if (q.has('time')) r.mood.time = Number(q.get('time'));
  if (q.has('w')) r.mood.weather = q.get('w') as typeof r.mood.weather;
  const v = bestView(r);
  stage.x = q.has('x') ? Number(q.get('x')) : v.x + 120 - stage.view.vw / 2;
  stage.y = 540;
  stage.clamp();
  stage.show(r, true);
  if (q.has('still')) (window as unknown as { strata: Stage }).strata = stage;
  stage.start();
  return () => {};
};
