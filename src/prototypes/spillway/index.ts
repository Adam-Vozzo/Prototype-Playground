import { h, useStyles } from '../../lib/dom';
import { setBusy } from '../../lib/feedback';
import { touchPad } from '../../lib/touchPad';
import type { MountFn } from '../../types';
import { Runner, idle, step, clamp, type Action } from './runner';
import { createView } from './view';
import { createSound } from './sound';
import { songs, soundtrack } from './music';
import { hud } from './hud';
import { generate, nextCourse, seed, layout, layoutFor, type Layout } from './course';
import css from './style.css?inline';

export const mount: MountFn = (root, { signal, slug }) => {
  useStyles(css, signal);
  const touch = matchMedia('(pointer: coarse)').matches;
  const media = matchMedia('(prefers-reduced-motion: reduce)');
  const el = h('div', { class: 'sw-game' + (touch ? ' sw-mobile' : '') });
  const canvas = h('canvas', {
    class: 'sw-view',
    tabindex: -1,
    'aria-label': 'Spillway. Choose a route across the rooftops and descend to the sea.',
  });
  el.append(canvas);
  root.append(el);
  function read(key: string) {
    try {
      return localStorage.getItem(slug + '-' + key);
    } catch {
      return null;
    }
  }
  function save(key: string, value: number | string) {
    try {
      localStorage.setItem(slug + '-' + key, String(value));
    } catch {
      /* Private browsing still supports the current session. */
    }
  }
  const saved = Number(read('course') ?? 1);
  generate(Number.isInteger(saved) && saved >= 0 && saved <= 0xffffffff ? saved : 1, layoutFor(read('layout')));
  let view = createView(canvas);
  const ui = hud(el, touch);
  let player = new Runner(view.solids);
  const keys = new Set<string>(),
    input = idle();
  const bestKey = () => 'best-v6-' + layout + '-' + seed;
  const scores = new Map<string, number>();
  const bestForSeed = () => scores.get(bestKey()) ?? Math.max(0, Number(read(bestKey())) || 0);
  let audio: ReturnType<typeof createSound> | undefined;
  let music: ReturnType<typeof soundtrack> | undefined;
  let songTimer = 0;
  let running = false,
    paused = false,
    muted = false,
    showDot = read('crosshair') !== '0',
    reduced = media.matches;
  let best = bestForSeed(),
    note = '',
    noteTime = 0,
    lookId = -1;
  let x = 0,
    z = 0,
    held = false,
    tucked = false;
  let last = performance.now(),
    debt = 0,
    frame = 0;
  let pending: { target: number; style: Layout; button: HTMLButtonElement; painted: boolean } | undefined;
  const message = (text: string, seconds = 0.88) => {
    note = text;
    noteTime = seconds;
  };
  const options = { signal };
  const savedSong = Number(read('song'));
  ui.song.selectedIndex = Number.isInteger(savedSong) && songs[savedSong] ? savedSong : 0;
  ui.gain.value = read('music') ?? '50';
  function showGain() {
    const value = ui.gain.valueAsNumber;
    ui.level.textContent = value ? value + '%' : 'Off';
    ui.gain.setAttribute('aria-valuetext', ui.level.textContent);
  }
  showGain();
  ui.gain.oninput = () => {
    showGain();
    save('music', ui.gain.value);
  };
  ui.nextSong.onclick = () => {
    ui.song.selectedIndex = (ui.song.selectedIndex + 1) % songs.length;
  };
  const playSound = () => {
    if (!audio) {
      audio = createSound(signal);
      audio.setFalls(view.falls);
    }
    audio.setActive(true);
    audio.setMuted(muted);
    if (!muted && ui.gain.valueAsNumber && audio.ctx) {
      try {
        music ??= soundtrack(audio.ctx, signal, (index) => {
          ui.song.selectedIndex = index;
          // A new visit starts on the following song. Retries carry on in place.
          save('song', (index + 1) % songs.length);
          ui.playing.textContent = songs[index].label;
          clearTimeout(songTimer);
          songTimer = window.setTimeout(() => ui.playing.replaceChildren(), 2800);
        }, () => message('Music unavailable'));
        music.resume(ui.song.selectedIndex, ui.gain.valueAsNumber);
      } catch {
        // A disabled media decoder shouldn't interrupt a run or its sound effects.
        message('Music unavailable');
      }
    }
  };
  const locked = () => document.pointerLockElement === canvas;
  function unlock() {
    if (locked()) document.exitPointerLock();
  }
  function lock() {
    if (touch || locked() || !canvas.requestPointerLock) return;
    // Embedded browsers can deny lock. Drag look and cursor keys remain available.
    try {
      void canvas.requestPointerLock()?.catch(() => {});
    } catch {
      /* drag fallback */
    }
  }
  function start(capture = true) {
    if (paused || player.finished || pending) return;
    if (!running) {
      playSound();
      running = true;
      ui.play(false);
      canvas.focus({ preventScroll: true });
      last = performance.now();
      debt = 0;
    }
    if (capture) lock();
  }
  function clear() {
    keys.clear();
    input.jump = false;
    held = tucked = false;
    x = z = 0;
    lookId = -1;
    clearMove();
    clearJump();
    clearSlide();
  }
  function pause() {
    if (paused || player.finished || pending) return;
    clear();
    paused = true;
    unlock();
    music?.pause();
    audio?.setActive(false);
    ui.menu(player, best, false, !running);
  }
  function resume(restart = false) {
    if (pending) return;
    clear();
    if (restart) {
      player.reset(true);
      view.reset();
      noteTime = 0;
    }
    paused = false;
    running = false;
    start();
  }
  // Leave the previous course visible until its replacement is ready. Reuse
  // the canvas and its event listeners, but retire the old Three.js resources.
  function choose(target: number, button: HTMLButtonElement) {
    if (pending) return;
    clear();
    unlock();
    music?.pause();
    audio?.setActive(false);
    setBusy(button, true);
    ui.loading.textContent = 'Building course';
    pending = { target, style: button === ui.roll ? layout : ui.selectedLayout(), button, painted: false };
  }
  function changeCourse(target: number, button: HTMLButtonElement, style: Layout) {
    if (target !== seed || layout !== style) {
      view.dispose();
      generate(target, style);
      save('layout', layout);
      view = createView(canvas);
      audio?.setFalls(view.falls);
      player = new Runner(view.solids);
      save('course', seed);
    } else {
      player.reset(true);
      view.reset();
    }
    best = bestForSeed();
    running = paused = false;
    noteTime = debt = 0;
    last = performance.now();
    ui.course(best);
    ui.play(true);
    ui.draw(player, '', true);
    view.render(player, 0, 0);
    setBusy(button, false);
    ui.loading.textContent = '';
    pending = undefined;
    if (button.matches(':focus-visible')) ui.start.focus({ preventScroll: true });
  }
  function event(kind: Action, strength?: number) {
    audio?.event(kind, strength);
    view.react(kind, strength, Math.sign(player.vx * Math.cos(player.yaw) - player.vd * Math.sin(player.yaw)));
    if (kind === 'kick') message('Wall kick', 0.55);
    if (kind === 'gate') ui.checkpoint(player.time);
    if (kind === 'fall') message(player.gate ? 'Back at checkpoint' : 'Back at the start', 1);
    if (kind === 'finish') {
      const pb = !best || player.time < best;
      if (pb) {
        best = player.time;
        save(bestKey(), best);
        scores.set(bestKey(), best);
      }
      clear();
      unlock();
      music?.pause();
      ui.menu(player, best, pb, false);
    }
  }

  ui.play(true);
  ui.course(best);
  const settings = () => ui.toggles(muted, reduced, showDot);
  settings();
  ui.editSeed.onclick = () => {
    pause();
    ui.seedInput.focus();
    ui.seedInput.select();
  };
  for (const button of [ui.shuffle, ui.roll]) {
    button.onclick = () => choose(nextCourse(button === ui.roll ? layout : ui.selectedLayout()), button);
  }
  ui.seedInput.oninput = () => {
    const value = ui.seedInput.value;
    ui.seedInput.setCustomValidity(
      /^\d+$/.test(value) && Number(value) <= 0xffffffff ? '' : 'Use a seed from 0 to 4294967295.',
    );
  };
  ui.form.onsubmit = (e) => {
    e.preventDefault();
    choose(Number(ui.seedInput.value), ui.load);
  };
  ui.crosshair.onclick = () => {
    showDot = !showDot;
    save('crosshair', Number(showDot));
    settings();
  };
  ui.start.onclick = () => start();
  ui.pause.onclick = pause;
  ui.resume.onclick = () => resume();
  ui.retry.onclick = () => {
    if (pending) return;
    player.reset();
    view.reset();
    message('Back at checkpoint');
    resume();
  };
  ui.restart.onclick = () => resume(true);
  ui.sound.onclick = () => {
    muted = !muted;
    audio?.setMuted(muted);
    settings();
  };
  ui.motion.onclick = () => {
    reduced = !reduced;
    settings();
  };
  media.addEventListener(
    'change',
    () => {
      reduced = media.matches;
      settings();
    },
    options,
  );

  const clearMove = touchPad(
    ui.stick,
    () => {},
    (dx, dy) => {
      const unit = Math.max(37, Math.hypot(dx, dy));
      x = dx / unit;
      z = -dy / unit;
      ui.stick.style.setProperty('--x', x * 30 + 'px');
      ui.stick.style.setProperty('--y', -z * 30 + 'px');
    },
    () => {
      x = z = 0;
      ui.stick.removeAttribute('style');
    },
  );
  const clearJump = touchPad(
    ui.jump,
    () => {
      held = input.jump = true;
    },
    () => {},
    () => {
      held = false;
    },
  );
  const clearSlide = touchPad(
    ui.slide,
    () => {
      tucked = true;
    },
    () => {},
    () => {
      tucked = false;
    },
  );
  function aim(dx: number, dy: number) {
    if (!running || paused || player.finished) return;
    player.yaw += dx;
    player.pitch = clamp(player.pitch - dy, -1.41, 1.36);
  }
  let lookX = 0,
    lookY = 0;
  canvas.addEventListener(
    'pointerdown',
    (e) => {
      if (e.button !== 0 || paused || player.finished || locked()) return;
      start(e.pointerType === 'mouse');
      if (!locked()) {
        lookId = e.pointerId;
        lookX = e.clientX;
        lookY = e.clientY;
        canvas.setPointerCapture(e.pointerId);
      }
    },
    options,
  );
  canvas.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerId !== lookId || locked()) return;
      const scale = e.pointerType === 'mouse' ? 0.003 : 0.005;
      aim((e.clientX - lookX) * scale, (e.clientY - lookY) * scale);
      lookX = e.clientX;
      lookY = e.clientY;
    },
    options,
  );
  const release = (e: PointerEvent) => {
    if (lookId === e.pointerId) lookId = -1;
  };
  canvas.addEventListener('pointerup', release, options);
  canvas.addEventListener('pointercancel', release, options);
  document.addEventListener(
    'mousemove',
    (e) => {
      if (locked()) aim(e.movementX * 0.0022, e.movementY * 0.0022);
    },
    options,
  );
  document.addEventListener(
    'pointerlockchange',
    () => {
      if (!locked()) {
        if (running) pause();
      } else if (paused || player.finished) unlock();
    },
    options,
  );
  const codes = [
    'KeyW',
    'KeyA',
    'KeyS',
    'KeyD',
    'KeyC',
    'ShiftLeft',
    'ShiftRight',
    'Space',
    'ArrowLeft',
    'ArrowRight',
    'ArrowUp',
    'ArrowDown',
  ];
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.ctrlKey || e.altKey || e.metaKey || pending) return;
      if (e.target === ui.seedInput && e.code !== 'Escape') return;
      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (!e.repeat && !player.finished) {
          if (paused && !running) {
            paused = false;
            ui.play(true);
            ui.start.focus({ preventScroll: true });
          } else if (paused) resume();
          else pause();
        }
        return;
      }
      if (player.finished || paused) return;
      if (running && e.code === 'KeyN' && !e.repeat) {
        music?.next();
        return;
      }
      if (e.target instanceof HTMLButtonElement && (e.code === 'Space' || e.code === 'Enter')) return;
      if (e.code === 'KeyR' && !e.repeat) {
        player.reset(e.shiftKey);
        view.reset();
        message(player.gate ? 'Back at checkpoint' : 'Restarted');
        return;
      }
      if (!codes.includes(e.code)) return;
      e.preventDefault();
      if (e.repeat) return;
      const first = !running;
      start(false);
      keys.add(e.code);
      if (first && !touch && e.code.startsWith('Key') && !locked()) message('Click to look', 1.45);
      if (e.code === 'Space') input.jump = true;
    },
    options,
  );
  window.addEventListener('keyup', (e) => keys.delete(e.code), options);
  function blur() {
    if (running && !player.finished) pause();
    else clear();
  }
  window.addEventListener('blur', blur, options);
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) blur();
      last = performance.now();
    },
    options,
  );
  function tick() {
    const key = (code: string) => Number(keys.has(code));
    aim(
      (key('ArrowRight') - key('ArrowLeft')) * step * 1.85,
      (key('ArrowDown') - key('ArrowUp')) * step * 1.45,
    );
    input.right = x + key('KeyD') - key('KeyA');
    input.forward = z + key('KeyW') - key('KeyS');
    input.slide = tucked || keys.has('ShiftLeft') || keys.has('ShiftRight') || keys.has('KeyC');
    input.held = held || keys.has('Space');
    const falling = player.falling;
    player.tick(input, event);
    input.jump = false;
    if (falling && !player.falling) view.reset();
  }
  const resize = new ResizeObserver(() => {
    view.resize();
    view.render(player, 0, 0);
  });
  resize.observe(canvas);
  function update(now: number) {
    frame = requestAnimationFrame(update);
    if (pending) {
      // Let the pressed state and status paint before synchronous generation.
      if (pending.painted) changeCourse(pending.target, pending.button, pending.style);
      else pending.painted = true;
      return;
    }
    const dt = clamp((now - last) / 1000, 0, 0.1);
    last = now;
    if (document.hidden || paused || player.finished) return;
    if (running) {
      debt += dt;
      while (debt + 1e-9 >= step && !player.finished) {
        tick();
        debt -= step;
      }
      noteTime -= dt;
      if (!player.finished)
        audio?.update(
          dt,
          player.speed,
          player.vy,
          player.grounded,
          player.sliding,
          player.x,
          player.y,
          player.d,
          player.yaw,
        );
    }
    ui.draw(player, noteTime > 0 ? note : '', !running);
    view.render(player, dt, reduced ? 0 : 1, debt);
  }
  frame = requestAnimationFrame(update);
  return () => {
    clearTimeout(songTimer);
    cancelAnimationFrame(frame);
    resize.disconnect();
    unlock();
    clear();
    view.dispose();
    el.remove();
  };
};
