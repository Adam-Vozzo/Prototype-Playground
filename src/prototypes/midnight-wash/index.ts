import { RotateCcw } from 'lucide';
import { type PerspectiveCamera, Vector3 } from 'three';
import { h, useStyles } from '../../lib/dom';
import type { MountFn } from '../../types';
import { Sound } from './audio/audio';
import { loadCars } from './cars/cars';
import { FrameClock } from './core/clock';
import { Input } from './core/input';
import { Game } from './game';
import { disposeMaterials } from './paint/materials';
import { asLight, carById } from './run/save';
import css from './style.css?inline';
import kit from './ui/kit.css?inline';
import pages from './ui/pages/css';
import pedals from './ui/pedals.css?inline';
import { button, el, library, text } from './ui/bits';
import { loadFonts } from './ui/fonts';
import { card } from './ui/kit';
import { title } from './ui/lettering';
import { stationery } from './ui/paper';
import { Ui } from './ui/ui';
import { Sharpness } from './paint/sharpness';
import { View } from './view';

/** Something's wrong with the picture: say what, and leave two ways out. */
const sorry = (title: string, why: string): HTMLElement => el('mw-page mw-over mw-sorry', card('', null, text('h2', '', title), text('p', '', why), el('mw-foot', button('Try again', () => location.reload(), { kind: 'go', icon: RotateCcw }), library())));

export const mount: MountFn = async (root, { signal }) => {
  useStyles(css + pedals + kit + pages, signal);
  const canvas = h('canvas', { class: 'mw-canvas', 'aria-label': 'The road' }), box = h('div', { class: 'mw', 'data-bare': '' }, canvas);
  const wait = el('mw-loading', el('mw-loading-dabs', h('i'), h('i'), h('i')), h('p', { role: 'status' }, 'Loading')); box.append(wait); root.append(box);
  const query = new URLSearchParams(location.hash.split('?')[1] ?? ''), qa = query.has('qa');
  await Promise.all([loadFonts(signal).then(() => stationery(box, signal)), loadCars()]);
  if (signal.aborted) return;

  // The name goes up as soon as there's ink to write it with, in the same place as on the title page: the one fades into the other.
  const art = title(Math.min(2, devicePixelRatio || 1) > 1 ? 2 : 1.5), name = h('canvas', { class: 'mw-lettering', width: art.width, height: art.height, 'aria-hidden': 'true' }); name.getContext('2d')!.drawImage(art, 0, 0); wait.prepend(el('mw-loading-name', name)); wait.classList.add('is-named');
  await new Promise((f) => setTimeout(f, 30)); if (signal.aborted) return;

  const game = new Game(); let view: View;
  try { view = new View(canvas, game); }
  catch { wait.remove(); box.append(sorry('Can’t show the game', 'It needs WebGL, which is off in this browser. Turn on hardware acceleration, or try another browser.')); return; }
  const sound = new Sound(signal), input = new Input(box, signal), calm = matchMedia('(prefers-reduced-motion: reduce)');
  let wearing = '';
  const look = (): void => {
    const id = game.phase === 'garage' || game.phase === 'title' ? game.save.car : game.run.car, paint = carById(id).paints[game.save.paint[id] ?? 0]!, parts = game.phase === 'garage' || game.phase === 'title' ? [] : game.run.fitted().map((p) => p.id), key = [id, paint.name, ...parts].join();
    if (key !== wearing) { wearing = key; view.drive({ id, paint: asLight(paint.rgb), parts }); }
  };
  const apply = (): void => {
    const S = game.save.set;
    view.chase.shakeOn = S.shake && !calm.matches; view.fx.calm = calm.matches; ui.still = calm.matches; input.sensitivity = S.steer; input.autoThrottle = S.auto; sound.volume({ music: S.music, sound: S.sound });
    for (const u of box.querySelectorAll('.mw-unit')) u.textContent = S.units === 'mph' ? 'mph' : 'km/h';
  };
  const ui = new Ui(game, { signal, input, sound, apply, look, art, shot: (w, t) => view.shot(w, t) }); box.append(ui.root);
  apply(); calm.addEventListener('change', apply, { signal });

  const scene = (): void => { const p = game.phase, s = game.sim.leg.spec; sound.scene(p === 'reward' ? 'drive' : p, { place: s.place, clock: game.clock }); };
  game.onRoad = () => { look(); view.reset(); if (!qa) view.fill(); };
  game.onPhase = () => { look(); view.override = game.phase === 'title' ? wander : null; view.park(game.phase === 'garage' || game.phase === 'parking'); ui.phase(); scene(); };
  box.addEventListener('pointerdown', () => sound.start(), { signal }); addEventListener('keydown', () => sound.start(), { signal });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); ui.escape(); } else if (e.code === 'KeyP' && game.phase === 'drive' && !e.ctrlKey && !e.metaKey) ui.pause(!game.paused); }, { signal });
  if (!qa) { addEventListener('blur', () => ui.pause(true), { signal }); document.addEventListener('visibilitychange', () => { if (document.hidden) ui.pause(true); }, { signal }); }
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); cancelAnimationFrame(raf); if (!signal.aborted) box.append(sorry('The game stopped', 'The browser ran out of graphics memory. Your cars and money are saved.')); }, { signal });

  // Behind the title the camera wanders: round the car, out over the water side, and back. Slow enough that you don't catch it moving.
  let drift = 0;
  const wander = (cam: PerspectiveCamera): void => {
    const c = game.sim.car, t = drift, tall = cam.aspect < 1, still = calm.matches ? 0 : 1, a = Math.sin(t * 0.071) * still, b = Math.sin(t * 0.047 + 1.2) * still, side = tall ? -0.5 + a * 0.9 : -2.3 + a * 0.8, back = tall ? -7.6 + b * 0.7 : -8.6 + b * 0.8;
    const e = c.leg.place(c.s + back, c.d + side, 1.15 + (b + 1) * 0.35), x = e[0]!, y = e[1]!, z = e[2]!, g = c.leg.place(c.s + 14, c.d + (tall ? -0.1 : -1.9 + a * 0.4), tall ? -0.9 : 2.5);
    cam.position.set(x, y, z); cam.up.set(0, 1, 0); cam.lookAt(g[0]!, g[1]!, g[2]!); cam.fov = tall ? 62 : 44; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
  };
  let raf = 0, last = 0; const clock = new FrameClock();
  const size = (): void => { const w = box.clientWidth || 2, t = box.clientHeight || 2; view.size(w, t); box.classList.toggle('is-tall', t > w); };
  const sharp = new Sharpness(Math.min(devicePixelRatio || 1, 2)); view.painter.scale = qa ? 1 : sharp.now;
  const watch = new ResizeObserver(size); watch.observe(box); size();

  // Whoever you're chasing carries their seal over the roof, so they aren't one more pair of tail lamps.
  const roof = new Vector3();
  const mark = (): void => {
    const m = view.rival; if (!m?.root.visible) { ui.hudBox.mark(0, 0, false); return; }
    const cam = view.chase.camera; cam.updateMatrixWorld(); roof.copy(m.root.position); roof.y += 1.9; roof.project(cam); ui.hudBox.mark(roof.x, roof.y, roof.z < 1 && Math.abs(roof.x) < 0.97);
  };
  const tick = (dt: number): void => {
    const i = input.poll(dt), driving = game.phase === 'drive' && !game.paused;
    game.step(dt, i); input.done();
    if (driving) sound.drive(game.sim, dt, game.run.car);
    ui.hud(dt); drift += dt;
    view.update(game.paused ? 0 : dt * (game.phase === 'reward' ? 0 : 1), i.lookBack); if (driving) mark();
  };
  const loop = (now: number): void => {
    raf = requestAnimationFrame(loop);
    const raw = (now - last) / 1000; last = now;
    if (document.hidden || raw > 1) return;
    if (sharp.frame(raw)) { view.painter.scale = sharp.now; size(); }
    ui.menu(raw); tick(Math.min(clock.step(raw), 0.05)); view.draw();
  };
  await view.warm(); // the last of the paint is mixed while there's still something to read
  if (signal.aborted) { watch.disconnect(); view.dispose(); disposeMaterials(); return; }
  wait.classList.add('leaving'); setTimeout(() => wait.remove(), 420);
  if (!qa) { game.attract(); raf = requestAnimationFrame(loop); }
  else { look(); ui.phase(); view.fill(); (await import('./dev/stage')).install({ game, view, sound, ui, input, tick, size }, signal); }

  return () => { cancelAnimationFrame(raf); watch.disconnect(); view.dispose(); disposeMaterials(); };
};
