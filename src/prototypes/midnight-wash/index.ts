import { h, useStyles } from '../../lib/dom';
import type { MountFn } from '../../types';
import { Sound } from './audio/audio';
import { loadCars } from './cars/cars';
import { Input } from './core/input';
import { Game } from './game';
import css from './style.css?inline';
import { Ui } from './ui/ui';
import { disposeMaterials } from './paint/materials';
import { View } from './view';

export const mount: MountFn = async (root, { signal }) => {
  useStyles(css, signal);
  const canvas = h('canvas', { class: 'mw-canvas', 'aria-label': 'The road' }), box = h('div', { class: 'mw', 'data-bare': '' }, canvas);
  root.append(box);
  await loadCars();
  if (signal.aborted) return;
  const game = new Game(), view = new View(canvas, game), sound = new Sound(signal), input = new Input(box, signal), ui = new Ui(game);
  box.append(ui.root);
  game.onRoad = () => view.reset();
  game.onPhase = () => { ui.phase(); if (game.phase === 'drive') view.fill(); };
  box.addEventListener('pointerdown', () => sound.start(), { signal }); addEventListener('keydown', () => sound.start(), { signal });
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const settle = (): void => { view.chase.shakeOn = !calm.matches; view.fx.calm = calm.matches; };
  settle(); calm.addEventListener('change', settle, { signal });

  const qa = new URLSearchParams(location.hash.split('?')[1] ?? '').has('qa');
  let raf = 0, last = 0, slow = 0;
  const size = (): void => view.size(box.clientWidth || 2, box.clientHeight || 2);
  const cap = Math.min(devicePixelRatio || 1, 2); view.painter.scale = qa ? 1 : cap;
  const watch = new ResizeObserver(size); watch.observe(box); size();
  view.fill();

  const tick = (dt: number): void => {
    const i = input.poll(dt);
    if (game.phase === 'drive' && !game.paused) { game.sim.advance(dt, i); input.done(); sound.drive(game.sim, dt, 'hachi'); game.after(); ui.hud(dt); }
    view.update(game.paused ? 0 : dt, i.lookBack);
  };
  const loop = (now: number): void => {
    raf = requestAnimationFrame(loop);
    const raw = (now - last) / 1000; last = now;
    if (document.hidden || raw > 1) return;
    // Paint fewer pixels when the frame runs long, and never go back up mid-drive: a changing brush size shows.
    slow = raw > 0.021 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 40 && view.painter.scale > 0.6) { view.painter.scale = Math.max(0.6, view.painter.scale * 0.85); slow = 0; size(); }
    tick(Math.min(raw, 0.05)); view.draw();
  };
  ui.phase();
  if (!qa) raf = requestAnimationFrame(loop);
  else (await import('./dev/stage')).install({ game, view, sound, ui, input, tick, size }, signal);

  return () => { cancelAnimationFrame(raf); watch.disconnect(); view.dispose(); disposeMaterials(); };
};
