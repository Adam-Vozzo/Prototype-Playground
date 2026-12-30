import { h, useStyles } from '../../lib/dom';
import type { PrototypeContext } from '../../types';
import { Fight, distance, step, type Actor, type Key, type Point } from './fight';
import type { Camera as FlatCamera } from './camera';
import type { Tuning } from './tuning/tuning.js';
import { settings } from './settings';
import { TEST, createControls } from './tuning/runtime';
import { createCues } from './sound';
import { createPause } from './pause';

const skills = [
  ['q', 'Guard', 'guard.cooldown', 'Block attacks and reflect daggers.'],
  ['w', 'Blink', 'blink.cooldown', 'Jump to a point and shake off daggers.'],
  ['e', 'Wave', 'wave.cooldown', 'Fire along a line. Blink first for extra reach.'],
  ['d', 'Stone', 'stone.cooldown', 'Become invulnerable. Right-click ground to leave.'],
  ['f', 'Dagger', 'dagger.cooldown', 'Throw a tracking blade at your rival.'],
] as const;
type Aimed = 'w' | 'e' | 'f';
const aimPrompt = { w: 'Click to blink', e: 'Click to fire a wave', f: 'Click your rival to throw' };

// A court pairs a lens with a renderer. Combat and input use the same
// projection in both the library and the single-file Studio builds.
interface Court<Lens> {
  Camera: new () => Lens;
  createView(canvas: HTMLCanvasElement, tuning: Tuning, camera: Lens): {
    resize(): void;
    paint(game: Fight, time: number, reduced: boolean, target?: Actor | null): void;
    modelTarget?(game: Fight, x: number, y: number): Actor | null;
    dispose?(): void;
  };
  abilityIcon(key: Key): Element;
  labelText(el: HTMLElement, text: string, color?: string, size?: number): void;
  css: string;
}

export function mountDuel<Lens extends Pick<FlatCamera, keyof FlatCamera>>(
  root: HTMLElement, { signal }: PrototypeContext,
  { Camera, createView, abilityIcon, labelText, css }: Court<Lens>,
  otherCourt?: HTMLAnchorElement,
) {
  useStyles(css, signal);
  const params = new URLSearchParams(location.search);
  const seed = Number(params.get('seed') ?? 7) >>> 0;
  let game: Fight;
  const tuning = createControls(settings, () => 'Duel ' + game.round, signal);
  const values = tuning.values;
  const sound = createCues(signal, tuning);
  const newGame = (round: number) => new Fight(tuning, seed, round, sound.play);
  game = newGame(1);

  const canvas = h('canvas', { 'aria-label': 'Crosscut duel. Right-click to move or attack. S stops an order or cast.' });
  const message = h('strong', { class: 'cc-message' });
  const advice = h('span', { class: 'cc-advice' });
  const feedback = h('div', { class: 'cc-feedback', role: 'status' });
  const strip = h('div', { class: 'cc-skills', role: 'group', 'aria-label': 'Skills' });
  const space = h('kbd'), again = h('span');
  labelText(space, 'Space');
  labelText(again, 'Play again');
  const retry = h('button', { class: 'cc-retry', type: 'button' }, space, again);
  const result = h('div', { class: 'cc-result', role: 'status', hidden: true }, h('div', {}, message, advice), retry);
  const field = h('div', { class: 'cc-field' }, canvas, feedback, strip, result);
  const stage = h('div', { class: 'cc-stage' }, field);
  root.append(stage);
  const camera = new Camera();
  const view = createView(canvas, tuning, camera);
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  // An attack can hold the button without steering. S cancels either order,
  // then only a button still down can issue a fresh ground move.
  let rightDown = false, holding = false, stopHeld = false, resumeTicks = 0;
  let armed: Aimed | null = null, helpFor: Key | null = null;
  let barWidth = 0, barHeight = 0;
  let left = 0, top = 0;
  let pointerAt: { clientX: number, clientY: number } | null = null;
  let blinkAim: { cursor: Point, body: Point, aim: Point, target: Actor } | null = null;
  let last = performance.now(), debt = 0, frame = 0;

  let pausedAt = 0, idleTime = 0;
  const menu = createPause(stage, field, sound, tuning, signal, paused => {
    last = performance.now();
    if (paused) {
      pausedAt = last;
      helpFor = null;
      // Pause freezes the camera and its target grace. Release held inputs,
      // but keep a stationary Blink aim until the simulation resumes.
      release();
      stopHeld = false;
    } else {
      idleTime += last - pausedAt;
    }
  }, otherCourt);

  function release() {
    rightDown = holding = false;
    resumeTicks = 0;
  }

  function resetInput() {
    release();
    stopHeld = false;
    blinkAim = null;
  }

  // The tap delay and the S key are independent. Once both have cleared,
  // resume steering toward the current pointer, never the cancelled attack.
  function resumeWalk() {
    if (rightDown && !stopHeld && !resumeTicks && !game.over && !game.player.stone) {
      holding = game.move(game.aim, false);
    }
  }

  function advance(now: number) {
    if (menu.paused || now <= last) return;
    debt += Math.max(0, Math.min((now - last) / 1000, 0.1));
    last = now;
    while (debt + 1e-9 >= step) {
      game.tick();
      debt -= step;
      if (resumeTicks > 0 && --resumeTicks === 0) resumeWalk();
    }
  }

  function cast(key: Key) {
    advance(performance.now());
    sound.open();
    helpFor = null;
    if (key !== 'q') armed = null;
    if (stopHeld && key === 'w') return game.notify('Release S to Blink.');
    const previous = game.player.cast;
    game.press(key);
    if (game.player.cast !== previous || game.player.stone) trackBlink();
    if (game.player.stone) release();
    // A stationary held button still orders movement when the cast finishes.
    else if (holding && game.player.cast && game.player.cast !== previous) game.move(game.aim, false);
  }

  const slots = skills.map(([key, name, cooldown, help]) => {
    const count = h('span', { class: 'cc-count' });
    const meter = h('i');
    const title = h('b'), bind = h('kbd');
    labelText(title, name, '#ffe08a');
    labelText(bind, key.toUpperCase());
    const tip = h('span', { class: 'cc-tip', role: 'tooltip' }, title, h('span', {}, help));
    const slot = h('button', { type: 'button', class: 'cc-slot', 'aria-keyshortcuts': key, 'aria-label': name },
      abilityIcon(key), count, bind, meter, tip);
    // Releasing a captured right-click can fire pointerenter under a stationary mouse.
    slot.addEventListener('pointermove', e => {
      if (!e.buttons && !holding && !armed) helpFor = key;
    }, { signal });
    slot.addEventListener('focus', () => { if (slot.matches(':focus-visible')) helpFor = key; }, { signal });
    const dismiss = () => { if (helpFor === key) helpFor = null; };
    slot.addEventListener('pointerleave', dismiss, { signal });
    slot.addEventListener('blur', dismiss, { signal });
    slot.addEventListener('click', () => {
      advance(performance.now());
      dismiss();
      if (key === 'q' || key === 'd' || game.player.cooldowns[key] || game.player.stone) cast(key);
      else {
        armed = armed === key ? null : key;
        game.notice = '';
      }
    }, { signal });
    strip.append(slot);
    return () => {
      const wait = game.player.cooldowns[key];
      const boosted = key === 'e' && game.player.boost > 0 && !wait;
      const time = wait ? (Math.ceil(wait * 10) / 10).toFixed(1) : '';
      labelText(count, time, '#fffbe4');
      slot.classList.toggle('cc-pressed', game.pressed[key] > 0);
      slot.classList.toggle('cc-cooling', wait > 0);
      slot.classList.toggle('cc-boosted', boosted);
      slot.classList.toggle('cc-armed', armed === key);
      slot.classList.toggle('cc-explain', helpFor === key && !game.notice && !holding && !armed);
      const fraction = boosted ? game.player.boost / values['boost.window'] : 1 - wait / values[cooldown];
      const scale = 'scaleX(' + Math.max(0, Math.min(1, fraction)) + ')';
      if (meter.style.transform !== scale) meter.style.transform = scale;
    };
  });

  // Perspective can put a helmet outside the floor hit area. Only sword
  // orders pick a model. Movement and spell aim stay on the original ray.
  function modelTarget() {
    return pointerAt && view.modelTarget?.(game, pointerAt.clientX - left, pointerAt.clientY - top);
  }

  function playerBlink() {
    for (let i = game.effects.length - 1; i >= 0; i--) {
      const fx = game.effects[i];
      if (fx.age > .3) break;
      if (fx.type === 'blink' && fx.owner === 'player') return fx;
    }
  }

  function trackBlink() {
    const target = game.player.cast?.kind === 'blink' && !holding && (modelTarget() ?? game.attackTargetAt(game.aim));
    blinkAim = target && pointerAt ? {
      cursor: { x: pointerAt.clientX - left, y: pointerAt.clientY - top },
      body: camera.screen(target), aim: game.aim, target,
    } : null;
  }

  function pointer(e: { clientX: number, clientY: number }) {
    pointerAt = { clientX: e.clientX, clientY: e.clientY };
    game.aim = camera.world(e.clientX - left, e.clientY - top);
    if (game.player.cast?.kind === 'blink') trackBlink();
    else if (blinkAim) {
      // A mouse sample can straddle the frame of the jump. Accept the same
      // pixel or the fighter's last visible body, never a drag onto the floor.
      const cursor = { x: e.clientX - left, y: e.clientY - top };
      if (distance(cursor, blinkAim.cursor) > 3 && distance(cursor, blinkAim.body) > 50 * camera.scale) {
        blinkAim = null;
      }
    }
  }

  // A close Blink can pan the floor by hundreds of pixels between W and
  // right-click. Keep the last visible target for the follow-up window.
  // Leave ground orders and every spell's aim in world space.
  function blinkTarget() {
    if (!blinkAim) return null;
    const { target, aim } = blinkAim;
    if (game.over || !target.alive || !game.canSee(game.player, target)) {
      blinkAim = null;
      return null;
    }
    if (game.player.cast?.kind === 'blink') {
      blinkAim.body = camera.screen(target);
      return null;
    }
    const landing = playerBlink();
    const grace = values['melee.blinkClick'];
    if (!grace || !landing || landing.age > grace ||
        distance(game.player, target) > values['melee.reach'] + values['run.speed'] * grace) {
      blinkAim = null;
      return null;
    }
    // While the view is still at the departure point, use normal picking
    // without discarding the target needed a few frames into the pan.
    return distance(aim, game.aim) < 30 ? null : target;
  }

  function updateCamera() {
    const { left: oldX, top: oldY, scale } = camera;
    camera.follow(game.player, values['camera.zoom'], motion.matches ? undefined : playerBlink());
    if (pointerAt && (camera.left !== oldX || camera.top !== oldY || camera.scale !== scale)) {
      pointer(pointerAt);
      if (holding && !game.over) game.move(game.aim, false);
    }
  }

  function fit() {
    blinkAim = null;
    const box = canvas.getBoundingClientRect();
    if (!box.width || !box.height) return;
    const bar = strip.getBoundingClientRect();
    left = box.left;
    top = box.top;
    barWidth = bar.width;
    barHeight = box.bottom - bar.top;
    camera.resize(box.width, box.height);
    updateCamera();
    if (pointerAt) pointer(pointerAt);
    view.resize();
    view.paint(game, 0, motion.matches);
  }

  function liftHelp() {
    // Stack the hint above any fighter standing immediately over the icons.
    let lift = 0;
    const pixels = camera.scale, bottom = camera.height - barHeight;
    for (const a of [...game.actors].sort((a, b) => b.y - a.y)) {
      if (!a.alive || !game.canSee(game.player, a)) continue;
      const screen = camera.screen(a);
      if (Math.abs(screen.x - camera.width / 2) > barWidth / 2 + 120 + 86 * pixels) continue;
      const gap = bottom - screen.y - lift;
      if (gap < 110 + 90 * pixels && gap > -140 * pixels) lift = bottom - screen.y + 140 * pixels;
    }
    field.style.setProperty('--lift', Math.max(0, Math.ceil(lift)) + 'px');
  }

  function restart() {
    if (!game.over) return;
    sound.restart();
    game = newGame(game.round + 1);
    armed = null;
    helpFor = null;
    resetInput();
    fit();
  }
  retry.addEventListener('click', restart, { signal });

  field.addEventListener('contextmenu', e => e.preventDefault(), { signal });
  field.addEventListener('wheel', e => {
    if (menu.paused || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    blinkAim = null;
    camera.scroll(e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? camera.height : 1));
    updateCamera();
    pointer(e);
  }, { signal, passive: false });
  field.addEventListener('pointerdown', e => {
    if (menu.paused) return;
    if (game.over) {
      if (e.button === 0 && e.target === canvas) restart();
      return;
    }
    if (e.button === 0 && e.target === canvas && armed) {
      pointer(e);
      cast(armed);
      return;
    }
    if (e.button !== 2) return;
    e.preventDefault();
    advance(performance.now());
    pointer(e);
    sound.open();
    armed = null;
    helpFor = null;
    field.setPointerCapture(e.pointerId);
    rightDown = true;
    if (stopHeld) return;
    resumeTicks = 0;
    holding = game.move(blinkTarget() ?? modelTarget() ?? game.aim);
  }, { signal });
  field.addEventListener('pointermove', e => {
    if (menu.paused) return;
    if (rightDown && !(e.buttons & 2)) release();
    if (holding || resumeTicks) advance(performance.now());
    // Hotkeys still aim at the pointer when it happens to be over the strip.
    pointer(e);
    if (holding) game.move(game.aim, false);
  }, { signal });
  field.addEventListener('lostpointercapture', release, { signal });
  field.addEventListener('pointercancel', release, { signal });
  field.addEventListener('pointerup', () => {
    if (resumeTicks) advance(performance.now());
    release();
  }, { signal });
  window.addEventListener('blur', resetInput, { signal });
  window.addEventListener('keyup', e => {
    if (e.code !== 'KeyS' || !stopHeld) return;
    advance(performance.now());
    stopHeld = false;
    resumeWalk();
  }, { signal });
  window.addEventListener('keydown', e => {
    if (menu.paused || e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented || e.repeat) return;
    const target = e.composedPath()[0];
    if (target instanceof HTMLElement && (target.isContentEditable || target.matches('input:not([type=range]),textarea,select'))) return;
    if (e.code === 'Escape') {
      e.preventDefault();
      menu.open();
    } else if (game.over && e.code === 'Space') {
      e.preventDefault();
      restart();
    } else if (e.code === 'KeyS') {
      e.preventDefault();
      advance(performance.now());
      stopHeld = true;
      holding = false;
      resumeTicks = rightDown && !game.over && !game.player.stone
        ? Math.round(values['run.resume'] / step) : 0;
      blinkAim = null;
      armed = null;
      helpFor = null;
      game.stop();
    } else if (/^Key[QWEDF]$/.test(e.code)) {
      e.preventDefault();
      cast(e.code.slice(3).toLowerCase() as Key);
    }
  }, { signal });

  const inspect = window as Window & { crosscut?: unknown };
  if (TEST) {
    inspect.crosscut = {
      snapshot: () => ({ ...game.snapshot(), armed, holding, paused: menu.paused, camera: {
        width: camera.width, height: camera.height, scale: camera.scale, left: camera.left, top: camera.top,
      } }), tuning,
      world: (x: number, y: number) => camera.world(x - left, y - top),
      screen(x: number, y: number) {
        const s = camera.screen({ x, y });
        return { x: left + s.x, y: top + s.y };
      },
    };
  }
  fit();
  const resize = new ResizeObserver(fit);
  resize.observe(canvas);
  document.addEventListener('visibilitychange', () => {
    last = performance.now();
    resetInput();
  }, { signal });

  function paint(now: number) {
    frame = requestAnimationFrame(paint);
    if (menu.paused) return;
    advance(now);
    updateCamera();
    if (field.dataset.phase !== game.phase) {
      field.dataset.phase = game.phase;
      result.hidden = !game.over;
      if (game.over) {
        armed = null;
        release();
        const lost = game.phase === 'lost';
        labelText(message, lost ? 'Defeat' : 'Victory', lost ? '#ff8a68' : '#46f7df', 3);
        const rival = game.opponents[0].id === 'hunter' ? 'Hunter' : 'Warden';
        const counter = lost && game.cause.endsWith('sword') &&
          game.effects.some(fx => fx.meleeBlock && fx.owner !== 'player');
        advice.textContent = counter ? rival + ' blocked your sword and struck back.'
          : lost ? game.cause : rival + ' defeated';
      }
    }
    const text = game.over ? '' : armed ? aimPrompt[armed] : game.notice;
    labelText(feedback, text);
    if (text || (helpFor && game.phase === 'ready')) liftHelp();
    for (const update of slots) update();
    strip.classList.toggle('cc-stone', game.player.stone > 0);
    view.paint(game, motion.matches ? 0 : (now - idleTime) / 1000, motion.matches, blinkTarget() ?? modelTarget());
  }
  paint(last);
  return () => {
    cancelAnimationFrame(frame);
    resize.disconnect();
    view.dispose?.();
    stage.remove();
    if (TEST) delete inspect.crosscut;
  };
}
