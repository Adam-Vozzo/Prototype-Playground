import { CircleHelp, Hand, MousePointer2, Orbit, RotateCcw, Shuffle, Volume2, VolumeX, X } from 'lucide';
import { h, useStyles } from '../../lib/dom';
import { icon, setIcon } from '../../lib/icon';
import type { MountFn } from '../../types';
import { Game, materials } from './game';
import type { MatterChoice, Particle } from './game';
import { Sound } from './sound';
import { View } from './view';
import css from './style.css?inline';

const soundKey = 'meltagerie.sound';
const materialKey = 'meltagerie.material';
const options = [...materials, 'random'] as const;
const specimens: Record<MatterChoice, [string, string]> = {
  wax: ['Hot wax', 'Spreads on impact and sets as it cools'],
  cartilage: ['Cartilage', 'Springs back when released'],
  foam: ['Foam', 'Inflates after landing'],
  mercury: ['Mercury', 'Flows into dense metallic beads'],
  random: ['Random', 'Pick a random material for each throw'],
};
type Gesture = 'pending' | 'throw' | 'orbit' | 'pull';
type GestureState = {
  id: number; x: number; y: number; lastX: number; lastY: number;
  pick?: Particle; mode: Gesture;
};

export const mount: MountFn = (root, { signal }) => {
  useStyles(css, signal);
  const game = new Game(), sound = new Sound();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const coarse = matchMedia('(pointer: coarse)').matches;
  try {
    sound.enabled = localStorage.getItem(soundKey) !== 'off';
    const saved = localStorage.getItem(materialKey);
    const choice = options.find(option => option === saved);
    if (choice) game.selectMatter(choice);
  } catch { /* Optional preferences. */ }

  const canvas = h('canvas', {
    class: 'vs-stage', tabindex: 0,
    'aria-label': 'Viscera. 1 to 4 choose material, 5 randomizes. Arrows aim, Space throws. Shift and arrows pull. H opens controls.',
  });
  const guide = h('canvas', { class: 'vs-guide', 'aria-hidden': true });
  const toggle = h('button', { class: 'vs-btn vs-sound', 'aria-pressed': String(sound.enabled), 'aria-label': 'Sound', title: 'Sound' },
    icon(sound.enabled ? Volume2 : VolumeX), 'Sound');
  const restart = h('button', { class: 'vs-btn vs-reset', title: 'Restart (R)', 'aria-label': 'Restart' },
    icon(RotateCcw, 16), 'Restart');
  const empty = h('button', { class: 'vs-btn vs-empty', title: 'Begin with an empty vessel' }, 'Start empty');
  const status = h('span', { class: 'vs-status', role: 'status' });
  const choices = options.map((matter, i) => {
    const [label, detail] = specimens[matter];
    return h('button', {
      class: 'vs-sample', 'data-matter': matter, title: detail + ' (' + (i + 1) + ')',
      'aria-description': detail,
      'aria-keyshortcuts': String(i + 1),
    }, matter === 'random' ? icon(Shuffle, 19) : h('i', { 'aria-hidden': true }), label);
  });
  const palette = h('div', { class: 'vs-palette', role: 'group', 'aria-label': 'Throw material' }, ...choices);
  const hint = h('button', { class: 'vs-hint', title: 'Controls (H)', 'aria-label': 'Controls', 'aria-haspopup': 'dialog' },
    h('span', {}, icon(MousePointer2, 16), coarse ? 'Tap to throw' : 'Click to throw'),
    h('span', {}, icon(Orbit, 17), 'Drag to orbit'),
    h('span', {}, icon(Hand, 16), 'Pull to tear'), icon(CircleHelp, 16));
  const close = h('button', { class: 'vs-btn vs-close', 'aria-label': 'Close controls' }, icon(X));
  const help = h('dialog', { class: 'vs-help', 'aria-labelledby': 'vs-how' },
    close, h('h2', { id: 'vs-how' }, 'Handling the material'),
    h('p', {}, h('b', {}, 'Throw. '), 'Click or tap where you want to land. You can also drag the loose blob to aim and release to throw.'),
    h('p', {}, h('b', {}, 'Orbit. '), 'Drag the bowl or the space around it. Right-drag works anywhere. Scroll to zoom.'),
    h('p', {}, h('b', {}, 'Mix. '), 'Wax spreads, cartilage springs back, foam swells and mercury pools. Your choice sticks until you change it. Random picks a material for each new shape.'),
    h('p', {}, h('b', {}, 'Watch. '), 'Follow the long shape moving under the skin. As one end sinks out of sight, the other can still be curling through a fold.'),
    h('p', {}, h('b', {}, 'Tear. '), 'Drag a lobe well away from the mass and keep it stretched until the ring fills. Bring the torn edges together to rejoin them.'),
    h('p', { class: 'vs-keys' }, '1–4 choose material, 5 selects Random. Arrows aim, Space throws, Q and E orbit. Shift and arrows pull. R restarts.'));
  const stage = h('div', { class: 'vs-game' }, canvas, guide,
    h('h1', { class: 'vs-title' }, 'Viscera'), toggle, h('div', { class: 'vs-options' }, empty, restart), palette, hint, status, help);
  const view = new View(game, canvas, guide);
  root.append(stage);

  let pointer: GestureState | undefined;
  let last = 0, frame = 0, tension = 0;
  let keyboardGrip = false, gripX = 0, gripY = 0;
  const keys = new Set<string>();

  function showSelection() {
    const rolled = game.selection === 'random';
    const next = game.shot[0].matter;
    choices.forEach((el, i) => {
      el.setAttribute('aria-pressed', String(options[i] === game.selection));
      el.toggleAttribute('data-next', rolled && options[i] === next);
    });
    palette.setAttribute('aria-label', rolled ? 'Random material. Next up, ' + specimens[next][0] : 'Throw material');
  }

  function select(matter: MatterChoice) {
    if (pointer || keyboardGrip) return;
    game.selectMatter(matter);
    try { localStorage.setItem(materialKey, matter); } catch { /* Optional preference. */ }
    showSelection();
    status.textContent = matter === 'random' ? 'Random. Next up, ' + specimens[game.shot[0].matter][0] + '.' :
      specimens[matter].join('. ') + '.';
    canvas.focus({ preventScroll: true });
  }

  choices.forEach((el, i) => el.addEventListener('click', () => select(options[i]), { signal }));

  function cancel() {
    const id = pointer?.id;
    pointer = undefined;
    if (id !== undefined && canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
    if (view.grip) {
      game.release();
      sound.release();
      view.grip = undefined;
    }
    keyboardGrip = false;
    view.orbiting = view.pressed = false;
    canvas.style.cursor = '';
    tension = 0;
    keys.clear();
    stage.removeAttribute('data-gesture');
  }

  function reset(clear = false) {
    cancel();
    if (help.open) help.close();
    sound.unlock();
    sound.reset();
    game.reset(clear);
    showSelection();
    view.reset();
    status.textContent = clear ? 'Empty bowl.' : 'Restored the starting mass.';
    canvas.focus({ preventScroll: true });
  }

  function showHelp() {
    cancel();
    help.showModal();
  }

  function toss() {
    sound.unlock();
    if (game.toss(view.aim.x, view.aim.z, view.yaw)) {
      sound.toss(game.active[0].matter);
      showSelection();
      status.textContent = 'Throw ' + game.throws + '.';
    }
  }

  restart.addEventListener('click', () => reset(), { signal });
  empty.addEventListener('click', () => reset(true), { signal });
  toggle.addEventListener('click', () => {
    sound.enabled = !sound.enabled;
    toggle.setAttribute('aria-pressed', String(sound.enabled));
    setIcon(toggle, sound.enabled ? Volume2 : VolumeX);
    try { localStorage.setItem(soundKey, sound.enabled ? 'on' : 'off'); } catch { /* Optional. */ }
    sound.unlock();
    if (sound.enabled) sound.reset();
  }, { signal });
  hint.addEventListener('click', showHelp, { signal });
  close.addEventListener('click', () => help.close(), { signal });
  help.addEventListener('click', e => {
    if (e.target !== help) return;
    const r = help.getBoundingClientRect();
    if (e.clientX < r.left || e.clientY < r.top || e.clientX > r.right || e.clientY > r.bottom) help.close();
  }, { signal });

  canvas.addEventListener('contextmenu', e => e.preventDefault(), { signal });
  canvas.addEventListener('pointerdown', e => {
    if (pointer || !e.isPrimary || keyboardGrip) return;
    sound.unlock();
    canvas.focus({ preventScroll: true });
    canvas.setPointerCapture(e.pointerId);
    const x = e.clientX, y = e.clientY;
    const mode = e.button !== 0 || e.altKey ? 'orbit' : view.onShot(x, y) ? 'throw' : 'pending';
    const pick = mode === 'orbit' ? undefined : view.point(x, y);
    pointer = { id: e.pointerId, x, y, lastX: x, lastY: y, pick, mode };
    view.pressed = mode !== 'orbit';
    view.orbiting = mode === 'orbit';
    stage.dataset.gesture = mode;
  }, { signal });

  canvas.addEventListener('pointermove', e => {
    const x = e.clientX, y = e.clientY, p = pointer;
    if (!p) {
      if (e.pointerType === 'touch' || keyboardGrip) return;
      const shot = view.onShot(x, y);
      const hit = view.point(x, y);
      canvas.style.cursor = shot || hit ? 'grab' : 'crosshair';
      return;
    }
    if (p.id !== e.pointerId) return;
    if (p.mode === 'pending' && Math.hypot(x - p.x, y - p.y) > 7) {
      p.mode = p.pick ? 'pull' : 'orbit';
      view.orbiting = p.mode === 'orbit';
      view.pressed = false;
      if (p.pick) view.grab(p.pick, p.x, p.y);
      stage.dataset.gesture = p.mode;
    }
    if (p.mode === 'orbit') {
      canvas.style.cursor = 'grabbing';
      view.orbit((x - p.lastX) * 0.008, (y - p.lastY) * 0.005);
    } else if (p.mode === 'pull') {
      canvas.style.cursor = 'grabbing';
      view.pull(x, y);
      tension = Math.min(1, 0.18 + Math.hypot(x - p.lastX, y - p.lastY) * 0.045);
    } else {
      view.point(x, y);
    }
    p.lastX = x; p.lastY = y;
  }, { signal });
  canvas.addEventListener('pointerup', e => {
    if (!pointer || pointer.id !== e.pointerId) return;
    const { mode } = pointer;
    if (mode === 'throw' || mode === 'pending' || e.pointerType === 'mouse') view.point(e.clientX, e.clientY);
    cancel();
    if (mode === 'throw' || mode === 'pending') toss();
  }, { signal });
  canvas.addEventListener('lostpointercapture', e => { if (pointer?.id === e.pointerId) cancel(); }, { signal });
  canvas.addEventListener('pointercancel', cancel, { signal });
  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    if (!view.grip) view.zoom *= Math.exp(-e.deltaY * 0.00088);
  }, { signal, passive: false });
  window.addEventListener('blur', cancel, { signal });
  document.addEventListener('visibilitychange', () => { cancel(); last = 0; }, { signal });

  function nearestParticle() {
    return game.particles.reduce((a, b) => a.pos.distanceToSquared(view.aim) <
      b.pos.distanceToSquared(view.aim) ? a : b);
  }

  function steer(dt: number) {
    const dx = Number(keys.has('arrowright')) - Number(keys.has('arrowleft'));
    const dy = Number(keys.has('arrowdown')) - Number(keys.has('arrowup'));
    const spin = Number(keys.has('e')) - Number(keys.has('q'));
    if (spin) view.orbit(spin * 1.6 * dt, 0);
    if (keyboardGrip) {
      gripX += dx * 290 * dt;
      gripY += dy * 290 * dt;
      view.pull(gripX, gripY);
      if (dx || dy) tension = 0.6;
    } else if (dx || dy) view.aimBy(dx * 4 * dt, dy * 4 * dt);
  }
  window.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey || help.open || e.repeat) return;
    const key = e.key.toLowerCase();
    if (key === 'escape') { cancel(); return; }
    if (key === 'h') { showHelp(); return; }
    if (key === 'r') { reset(); return; }
    if (pointer) return;
    if (/^[1-5]$/.test(key)) { select(options[Number(key) - 1]); return; }
    if (key === ' ' || key === 'enter') {
      if (e.target instanceof Element && e.target.closest('button,a')) return;
      e.preventDefault();
      toss();
    } else if (['q', 'e', 'arrowleft', 'arrowright', 'arrowup', 'arrowdown'].includes(key)) {
      e.preventDefault();
      canvas.focus({ preventScroll: true });
      if (e.shiftKey && !view.grip && game.particles.length) {
        sound.unlock();
        gripX = canvas.clientWidth / 2; gripY = canvas.clientHeight / 2;
        view.grab(nearestParticle(), gripX, gripY);
        stage.dataset.gesture = 'pull';
        keyboardGrip = true;
      }
      keys.add(key);
      steer(0.04);
    }
  }, { signal });
  window.addEventListener('keyup', e => {
    keys.delete(e.key.toLowerCase());
    if (keyboardGrip && e.key === 'Shift') cancel();
  }, { signal });

  const observer = new ResizeObserver(() => view.resize());
  observer.observe(stage);
  function tick(now: number) {
    frame = requestAnimationFrame(tick);
    const dt = last ? Math.min(Math.max(0, now - last) / 1000, 0.085) : 0;
    last = now;
    if (help.open || document.hidden) return;
    if (keys.size) steer(dt);
    view.reduced = reduced.matches;
    game.step(dt);
    for (const e of game.events) {
      view.effect(e);
      if (e.type === 'impact') sound.impact(e.speed, game.active[0].matter);
      else if (e.type === 'tear') {
        sound.tear();
        status.textContent = 'Material torn. The threads are recoiling.';
      }
      else {
        sound.meld();
        status.textContent = 'Material joined. A new fold is growing.';
      }
    }
    game.events.length = 0;
    if (view.grip) sound.pull(Math.max(tension, game.tearProgress));
    tension *= Math.exp(-dt * 9);
    const snaps = view.frame(dt);
    if (snaps) sound.snaps(snaps);
  }

  showSelection();
  view.resize();
  tick(performance.now());
  return () => {
    cancelAnimationFrame(frame);
    observer.disconnect();
    help.close();
    view.dispose();
    sound.dispose();
  };
};
