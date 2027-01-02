import { RotateCcw } from 'lucide';
import { type PerspectiveCamera, Vector3 } from 'three';
import { h, useStyles } from '../../lib/dom';
import { keepAwake } from '../../lib/sensors';
import type { Cleanup, MountFn } from '../../types';
import signs from './assets/sign.woff2?url';
import { Sound } from './audio/audio';
import { fetchCar, loadCars } from './cars/cars';
import { FrameClock } from './core/clock';
import { Input } from './core/input';
import { Game } from './game';
import { disposeMaterials } from './paint/materials';
import { wears } from './run/cars';
import css from './style.css?inline';
import kit from './ui/kit.css?inline';
import pages from './ui/pages/css';
import pedals from './ui/pedals.css?inline';
import { button, el, library, nameKeys, text } from './ui/bits';
import { loadFonts } from './ui/fonts';
import { card } from './ui/kit';
import { title } from './ui/lettering';
import { stationery } from './ui/paper';
import { Ui } from './ui/ui';
import { Sharpness } from './paint/sharpness';
import { View } from './view';

/** Something's wrong: say what, and leave two ways out. */
const sorry = (title: string, why: string): HTMLElement => { const e = el('mw-page mw-over mw-sorry', card('', null, text('h2', '', title), text('p', '', why), el('mw-foot', button('Try again', () => location.reload(), { kind: 'go', icon: RotateCcw }), library()))); e.setAttribute('role', 'alert'); return e; };
/** Asked before anything big is fetched. */
const canPaint = (): boolean => { const g = h('canvas').getContext('webgl2'); g?.getExtension('WEBGL_lose_context')?.loseContext(); return !!g; };
const rest = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

export const mount: MountFn = (root, ctx) => play(root, ctx).catch((e: unknown) => { root.querySelector('.mw')?.remove(); throw e; }); // whoever's outside says so; not from behind "Loading…"

const play = async (root: HTMLElement, { signal }: { signal: AbortSignal }): Promise<Cleanup | void> => {
  useStyles(css + pedals + kit + pages, signal); useStyles('html { overscroll-behavior: none; }', signal); // pulling a page down must not load it again
  const box = h('div', { class: 'mw', 'data-bare': '' });
  const word = h('p', { role: 'status' }, 'Loading'), much = h('span', { class: 'mw-loading-much', 'aria-hidden': 'true' }), out = library(); out.classList.add('mw-loading-out'); out.style.visibility = 'hidden';
  const wait = el('mw-loading', el('mw-loading-row', el('mw-loading-dabs', h('i'), h('i'), h('i')), word, much), out); box.append(wait); root.append(box);
  const slow = setTimeout(() => { out.style.visibility = ''; }, 5000); signal.addEventListener('abort', () => clearTimeout(slow));
  const query = new URLSearchParams(location.hash.split('?')[1] ?? ''), qa = query.has('qa'); void nameKeys();
  void fetch(signs, { signal }).then((r) => r.arrayBuffer()).catch(() => {}); // the road signs' lettering comes along with the rest, or they'd change once you were looking at them
  const paper = loadFonts(signal).then(() => stationery(box, signal)), fail = async (title: string, why: string): Promise<void> => { await paper; if (signal.aborted) return; wait.remove(); const s = sorry(title, why); box.append(s); s.querySelector('button')?.focus({ preventScroll: true }); };
  if (!canPaint()) return fail('Can’t show the game', 'It needs WebGL, which is off in this browser. Turn on hardware acceleration, or try another browser.');
  try { await Promise.all([loadCars((share) => { much.textContent = `${Math.round(share * 100)}%`; }), paper]); }
  catch (e) { console.warn(e); return fail('Can’t load the game', 'Check your connection, then try again.'); }
  if (signal.aborted) return;
  word.textContent = 'Almost ready'; much.textContent = '';

  // The name goes up as soon as there's ink to write it with, in the same place as on the title page: the one fades into the other.
  const art = title(Math.min(2, devicePixelRatio || 1) > 1 ? 2 : 1.5), name = h('canvas', { class: 'mw-lettering', width: art.width, height: art.height, 'aria-hidden': 'true' }); name.getContext('2d')!.drawImage(art, 0, 0); wait.prepend(el('mw-loading-name', name)); wait.classList.add('is-named');
  await new Promise((f) => setTimeout(f, 30)); if (signal.aborted) return;

  const game = new Game(); await Promise.all([game.save.car, game.run.car].map((id) => fetchCar(wears(id, game.save.paint[id])))); if (signal.aborted) return;
  let canvas!: HTMLCanvasElement, view!: View;
  /** A canvas and everything painted on it. Made again from nothing whenever the browser takes the graphics memory back: what was sent there isn't kept anywhere else. */
  const open = (): void => {
    const c = h('canvas', { class: 'mw-canvas', role: 'img', 'aria-label': 'The road' }); view = new View(c, game); canvas = c; box.prepend(c);
    c.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (c === canvas && !signal.aborted) void mend(); });
  };
  try { open(); } catch (e) { console.warn(e); return fail('Can’t show the game', 'The browser couldn’t start the graphics. Close other tabs, then try again.'); }
  const sound = new Sound(signal), input = new Input(box, signal), calm = matchMedia('(prefers-reduced-motion: reduce)');
  let wearing = '';
  /** `on`: a skin to try on, without choosing it. */
  const look = (on?: number): void => {
    const home = game.phase === 'garage' || game.phase === 'title' || game.phase === 'shrine', id = game.visit?.came ?? (home ? game.save.car : game.run.car), skin = on ?? game.save.paint[id] ?? 0, parts = home ? [] : game.run.fitted().map((p) => p.id), key = [id, skin, ...parts].join();
    if (key !== wearing) { wearing = key; view.drive({ ...wears(id, skin), parts }); }
  };
  const apply = (): void => {
    const S = game.save.set;
    view.chase.shakeOn = S.shake && !calm.matches; view.fx.calm = calm.matches; ui.still = ui.calm = calm.matches; game.films = !calm.matches && !qa; input.sensitivity = S.steer; input.autoThrottle = S.auto; sound.volume({ music: S.music, sound: S.sound });
    for (const u of box.querySelectorAll('.mw-unit')) u.textContent = S.units === 'mph' ? 'mph' : 'km/h';
  };
  const ui = new Ui(game, { signal, input, sound, apply, look, art, shot: (w, t) => view.shot(w, t), hero: () => view.hero }); box.append(ui.root);
  apply(); calm.addEventListener('change', apply, { signal });

  const scene = (): void => { const p = game.phase, s = game.sim.leg.spec; sound.scene(p === 'reward' ? 'drive' : p, { place: s.place, clock: game.clock }); };
  game.onRoad = () => { look(); view.reset(); if (!qa) view.fill(); };
  const place = (): void => { look(); view.override = game.phase === 'title' ? wander : null; view.park(game.phase === 'garage' || game.phase === 'parking' || game.phase === 'shrine'); };
  game.onPhase = () => { place(); ui.phase(); scene(); if (game.phase === 'drive') guard(); };
  for (const tap of ['pointerdown', 'pointerup'] as const) box.addEventListener(tap, () => sound.start(), { signal }); addEventListener('keydown', () => sound.start(), { signal });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); ui.escape(); } else if (e.code === 'KeyP' && game.phase === 'drive' && !e.ctrlKey && !e.metaKey) ui.pause(!game.paused); }, { signal });
  if (!qa) { addEventListener('blur', () => ui.pause(true), { signal }); document.addEventListener('visibilitychange', () => { if (document.hidden) ui.pause(true); }, { signal }); }
  input.onMode = (m) => { if (m === 'pad') sound.start(); }; input.onLost = () => ui.pause(true);
  // Open in two tabs: whatever the other one saved counts here too.
  const sync = (): void => { if (game.sync()) { apply(); game.onPhase(); } }; addEventListener('storage', sync, { signal }); document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); }, { signal });
  // Back, on a phone, is a swipe in from the edge, which is where the steering thumb is. So a race puts a step of its own in the history: the first time back pauses, the next one leaves.
  const here = location.hash, guard = (): void => { if (!qa && !history.state?.mw) history.pushState({ mw: true }, ''); };
  addEventListener('popstate', () => { if (location.hash !== here || history.state?.mw) return; if (game.phase === 'drive' && !game.paused) { ui.pause(true); guard(); } else history.back(); }, { signal });
  /** The picture's gone, which phones do to a game in the background. Stop, and paint it again. */
  let mending = false;
  const mend = async (): Promise<void> => {
    if (mending) return; mending = true; cancelAnimationFrame(raf); raf = 0; ui.pause(true); word.textContent = 'Bringing the picture back'; wait.classList.remove('leaving'); box.append(wait);
    for (let go = 0; go < 4; go++) {
      await rest(250 + 1200 * go); if (document.hidden) await new Promise<void>((r) => { document.addEventListener('visibilitychange', () => r(), { once: true }); }); if (signal.aborted) return;
      try {
        const old = canvas, cat = view.riding, hero = view.hero; view.dispose(); disposeMaterials(); open(); old.remove(); view.hero = hero;
        view.rides(cat); wearing = ''; view.painter.scale = qa ? 1 : sharp.now; apply(); place(); size(); view.fill(); await view.warm(); if (signal.aborted) { view.dispose(); disposeMaterials(); return; }
        if (!view.painter.renderer.getContext().isContextLost()) { mending = false; show(); return; }
      } catch (e) { console.warn(e); }
    }
    wait.remove(); ui.root.inert = true; const s = sorry('The game stopped', 'The browser ran out of graphics memory. Your cars and money are saved.'); box.append(s); s.querySelector('button')?.focus({ preventScroll: true });
  };

  // Behind the title the camera wanders: round the car, out over the water side, and back. Slow enough that you don't catch it moving.
  let drift = 0;
  const wander = (cam: PerspectiveCamera): void => {
    const c = game.sim.car, t = drift, tall = cam.aspect < 1, still = calm.matches ? 0 : 1, a = Math.sin(t * 0.071) * still, b = Math.sin(t * 0.047 + 1.2) * still, side = tall ? -0.5 + a * 0.9 : -2.3 + a * 0.8, back = tall ? -7.6 + b * 0.7 : -8.6 + b * 0.8;
    const e = c.leg.place(c.s + back, c.d + side, 1.15 + (b + 1) * 0.35), x = e[0]!, y = e[1]!, z = e[2]!, g = c.leg.place(c.s + 14, c.d + (tall ? -0.1 : -1.9 + a * 0.4), tall ? -0.9 : 2.5);
    cam.position.set(x, y, z); cam.up.set(0, 1, 0); cam.lookAt(g[0]!, g[1]!, g[2]!); cam.fov = tall ? 62 : 44; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
  };
  let raf = 0, last = 0; const clock = new FrameClock();
  const size = (): void => { const w = box.clientWidth || 2, t = box.clientHeight || 2; view.size(w, t); const was = box.classList.contains('is-tall'); if (box.classList.toggle('is-tall', t > w) !== was) ui.turned(); };
  view.patient = !qa; const sharp = new Sharpness(Math.min(devicePixelRatio || 1, 2)); view.painter.scale = qa ? 1 : sharp.now;
  // A canvas is wiped when its size changes, so that waits for the next frame, which paints it again at once.
  let fits = true; const watch = new ResizeObserver(() => { if (raf) fits = false; else size(); }); watch.observe(box); size();

  // Whoever you're chasing carries their seal over the roof, so they aren't one more pair of tail lamps.
  const roof = new Vector3();
  const mark = (): void => {
    const m = view.rival; if (!m?.root.visible) { ui.hudBox.mark(0, 0, false); return; }
    const cam = view.chase.camera; cam.updateMatrixWorld(); roof.copy(m.root.position); roof.y += 1.9; roof.project(cam); ui.hudBox.mark(roof.x, roof.y, roof.z < 1 && Math.abs(roof.x) < 0.97);
  };
  const tick = (dt: number): void => {
    const i = input.poll(dt), driving = game.phase === 'drive' && !game.paused;
    game.step(dt, i); input.done();
    if (driving) sound.drive(game.sim, dt, game.run.car); else if (view.rolling) sound.lot(game.sim, view.rolling, dt, view.engine ?? game.run.car, view.click);
    ui.hud(dt); drift += dt;
    view.update(game.paused ? 0 : dt * (game.phase === 'reward' ? 0 : 1), i.lookBack); if (driving) mark();
  };
  /** Pictures still to paint. Paused, nothing moves, so after a few the one that's there stays, and the phone cools down. */
  let fresh = 3; document.addEventListener('visibilitychange', () => { fresh = 3; }, { signal });
  /** The screen stays on while you drive: with a gamepad, or the gas on automatic, nobody touches it for minutes. */
  let awake: AbortController | null = null; const stayUp = (on: boolean): void => { if (on === !!awake) return; if (on) void keepAwake((awake = new AbortController()).signal); else { awake?.abort(); awake = null; } };
  const loop = (now: number): void => {
    raf = requestAnimationFrame(loop);
    const raw = (now - last) / 1000; last = now; stayUp(game.phase === 'drive' && !game.paused);
    if (document.hidden || raw > 1) return;
    if (fresh && sharp.frame(raw)) { view.painter.scale = sharp.now; fits = false; } if (!fits) { fits = true; size(); fresh = 3; }
    ui.menu(raw); tick(Math.min(clock.step(raw), 0.05)); if (!game.paused) fresh = 3; if (fresh) { fresh--; view.draw(); }
  };
  const show = (): void => { clearTimeout(slow); out.style.visibility = 'hidden'; wait.classList.add('leaving'); setTimeout(() => { if (!mending) wait.remove(); }, 420); if (!qa) { cancelAnimationFrame(raf); fresh = 3; last = performance.now(); raf = requestAnimationFrame(loop); } };
  await view.warm(); // the last of the paint is mixed while there's still something to read
  if (signal.aborted) { watch.disconnect(); view.dispose(); disposeMaterials(); return; }
  if (!qa) game.attract(); if (!mending) show();
  if (qa) { look(); ui.phase(); view.fill(); (await import('./dev/stage')).install({ game, view, sound, ui, input, tick, size }, signal); }

  return () => { cancelAnimationFrame(raf); stayUp(false); watch.disconnect(); view.dispose(); disposeMaterials(); };
};
