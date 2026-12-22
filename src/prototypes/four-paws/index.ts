import {
  ArrowLeft,
  Bone,
  Bot,
  Map as MapIcon,
  SlidersHorizontal,
  Flag,
  Hand,
  Pause,
  PawPrint,
  Play,
  RotateCcw,
  Trees,
  Volume2,
  VolumeX,
} from 'lucide';
import { h, useStyles } from '../../lib/dom';
import { setBusy } from '../../lib/feedback';
import { icon, setIcon } from '../../lib/icon';
import { touchPad } from '../../lib/touchPad';
import type { MountFn } from '../../types';
import { Walk, colours } from './game';
import { hillside, treats } from './hillside';
import { markers } from './feedback';
import { makeScene } from './scene';
import { dragStep } from './view';
import { footSounds } from './sound';
import css from './style.css?inline';

export const mount: MountFn = (root, { signal }) => {
  useStyles(css, signal);
  const canvas = h('canvas', { 'aria-label': 'Four Paws' }),
    fx = h('canvas', { 'aria-hidden': 'true' }),
    el = h('section', { class: 'fp' }, canvas, fx);
  const scene = makeScene(canvas),
    sound = footSounds(signal),
    hud = markers(fx);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = navigator.maxTouchPoints > 0 || matchMedia('(pointer:coarse)').matches;
  const padLayer = h('div', { class: 'fp-input' });
  const pauseBtn = h(
    'button',
    { class: 'fp-pause', 'aria-label': 'Pause', title: 'Pause and controls' },
    icon(Pause, 19),
  );
  const modes = [
    h('button', {}, icon(PawPrint, 18), 'Playground Dog'),
    h('button', {}, icon(Bot, 20), 'Robot Dog'),
  ];
  const places = [
    h('button', {}, icon(Trees, 18), 'Hillside Park'),
    h('button', {}, icon(Flag, 18), 'Test course'),
  ];
  const choose = h('button', {}, icon(MapIcon), 'Dog & location');
  const tweaks = h('button', {}, icon(SlidersHorizontal), 'Tweaks');
  const back = h('button', { class: 'fp-back' }, icon(ArrowLeft, 16), 'Back to pause');
  const count = h('div', { class: 'fp-count' });
  const chooserText = h('p');
  const apply = h('button', { class: 'fp-primary' }, icon(Play), 'Play');
  const chooser = h(
    'div',
    { class: 'fp-options', hidden: true },
    h('h2', { id: 'fp-choice' }, 'Dog & location'),
    h('div', { class: 'fp-switch', role: 'group', 'aria-label': 'Location' }, ...places),
    h('div', { class: 'fp-switch', role: 'group', 'aria-label': 'Dog' }, ...modes),
    chooserText,
    apply,
  );
  function tweak(name: string, label: string, description: string) {
    const key = 'four-paws.' + name;
    let enabled = false;
    try {
      enabled = localStorage.getItem(key) === 'true';
    } catch {
      /* Storage is optional. */
    }
    const button = h(
      'button',
      {
        class: 'fp-tweak',
        role: 'switch',
        'aria-checked': String(enabled),
        'aria-label': label,
        'aria-describedby': 'fp-' + name,
      },
      h('span', {}, h('strong', {}, label), h('small', { id: 'fp-' + name }, description)),
      h('i', { 'aria-hidden': 'true' }),
    );
    const option = { button, enabled };
    button.onclick = () => {
      option.enabled = !option.enabled;
      button.setAttribute('aria-checked', String(option.enabled));
      try {
        localStorage.setItem(key, String(option.enabled));
      } catch {
        /* Keep it for this walk. */
      }
      render();
    };
    return option;
  }
  const follow = tweak(
    'rotate-world',
    'Rotate world',
    'Keep the dog facing right as the world turns under its paws.',
  );
  const hideGuides = tweak(
    'hide-guides',
    'Hide landing guides',
    'Hide height numbers, rings and lines. Keep paw shadows and joysticks.',
  );
  const balanceMode = tweak(
    'balance-mode',
    'Balance mode',
    'The dog falls with no paws down or after two seconds on one paw.',
  );
  const settings = h(
    'div',
    { class: 'fp-options fp-tweaks', hidden: true },
    h('h2', { id: 'fp-tweaks' }, icon(SlidersHorizontal, 23), 'Tweaks'),
    h('ul', { class: 'fp-list' }, ...[follow, hideGuides, balanceMode].map((t) => h('li', {}, t.button))),
  );
  const tip = h('div', { class: 'fp-tip' }, icon(Hand, 18), 'Hold to lift, drag to aim, release to step');
  const status = h('div', { class: 'fp-tip', role: 'status', hidden: true });
  const restart = h('button', {}, icon(RotateCcw), 'Restart');
  const audio = h('button', { 'aria-pressed': 'true' }, icon(Volume2), 'Sound');
  const resume = h('button', { class: 'fp-primary' }, icon(Play), 'Resume');
  const title = h('h2', { id: 'fp-title' });
  const goal = h('p');
  const current = h('p', { class: 'fp-current' });
  const help = h(
    'div',
    { class: 'fp-help' },
    current,
    count,
    goal,
    h('p', {}, 'Hold to lift, drag to aim and release to step. Rescue a slipping paw before another slips.'),
    h('p', {}, 'Turn by stepping front and back paws in opposite directions.'),
    !mobile && h('p', {}, 'Mouse or keys 1–4 and arrows, numbered from top left.'),
  );
  const stats = h('p', { class: 'fp-stats' });
  const sheet = h(
    'div',
    { class: 'fp-sheet' },
    h('div', { class: 'fp-summary' }, title, help, stats),
    h(
      'div',
      { class: 'fp-controls' },
      resume,
      choose,
      tweaks,
      h('div', { class: 'fp-actions' }, restart, audio),
      h('a', { href: '#/' }, icon(ArrowLeft, 16), 'Library'),
    ),
  );
  const dialog = h(
    'dialog',
    { class: 'fp-dialog', 'aria-labelledby': 'fp-title' },
    sheet,
    chooser,
    settings,
    back,
  );
  el.append(padLayer, pauseBtn, tip, status, dialog);
  root.append(el);

  const params = new URLSearchParams(location.hash.split('?')[1]);
  let robot = params.get('mode') === 'robot';
  // Legacy robot links still open the industrial canyon.
  let park = params.has('place') ? params.get('place') === 'park' : !robot;
  const walks = { park: new Walk(hillside), course: new Walk() };
  let game = park ? walks.park : walks.course;
  const paused = () => dialog.open || switching;
  const heading = () => (follow.enabled ? game.yaw : 0);
  let ppm = 1,
    quality = 0,
    slow = 0,
    fast = 0,
    switching = false;
  let last = performance.now(),
    frame = 0,
    noticeUntil = 0,
    finishAt = Infinity;
  const keys = new Set<string>();
  const players = colours.map((color, i) => {
    const knob = h('i');
    const stick = h('div', { class: 'fp-stick' }, knob);
    const pad = h(
      'div',
      { class: 'fp-pad', 'data-leg': i },
      ...['outer', 'across', 'beside'].map((name) =>
        h('div', { class: 'fp-corner fp-' + name, 'aria-hidden': 'true' }),
      ),
      stick,
    );
    pad.style.setProperty('--leg', color);
    padLayer.append(pad);
    let keyboard = false,
      worldX = 0,
      worldZ = 0,
      dx = 0,
      dy = 0,
      startX = 0,
      startY = 0,
      size = 0;
    function start(x: number, y: number) {
      if (paused() || !game.lift(i)) return false;
      const r = pad.getBoundingClientRect();
      startX = x;
      startY = y;
      worldX = worldZ = dx = dy = 0;
      stick.style.left = x - r.left + 'px';
      stick.style.top = y - r.top + 'px';
      pad.classList.add('fp-held');
      size = stick.offsetWidth;
      tip.hidden = true;
      return true;
    }
    function drag(x: number, y: number) {
      // Transform each new bit of finger travel in the current view. Do not
      // rotate previously accumulated displacement when a teammate turns.
      const step = dragStep((x - dx) / ppm, (y - dy) / ppm, heading());
      worldX += step.x;
      worldZ += step.z;
      dx = x;
      dy = y;
      // Unlike a velocity stick, the paw follows every pixel of travel up
      // to its reach. The small joystick base follows a longer drag.
      const f = Math.min(1, (size * 0.31) / (Math.hypot(x, y) || 1));
      stick.style.transform = 'translate(' + x * (1 - f) + 'px,' + y * (1 - f) + 'px)';
      knob.style.transform = 'translate(' + x * f + 'px,' + y * f + 'px)';
      hud.stick(i, { x: startX + x * (1 - f), y: startY + y * (1 - f), w: size, h: size });
      game.move(i, worldX, worldZ);
    }
    function end() {
      pad.classList.remove('fp-held');
      hud.stick(i);
      game.release(i);
    }
    const clear = touchPad(
      pad,
      (x, y) => {
        if (keyboard) return false;
        sound.unlock();
        return start(x, y);
      },
      drag,
      end,
    );
    return {
      press() {
        if (pad.classList.contains('fp-held')) return;
        const r = pad.getBoundingClientRect();
        keyboard = start(r.left + r.width / 2, r.top + r.height / 2);
        if (keyboard) drag(0, 0);
      },
      keyMove(x: number, y: number) {
        if (keyboard && (x || y)) drag(dx + x, dy + y);
      },
      release() {
        if (keyboard) end();
        keyboard = false;
      },
      clear,
    };
  });
  function releaseAll() {
    keys.clear();
    players.forEach((p) => {
      p.clear();
      p.release();
    });
  }
  function notify(message: string, duration: number) {
    tip.hidden = true;
    status.textContent = message;
    status.hidden = false;
    noticeUntil = game.time + duration;
  }
  function startWalk(reset = false) {
    const place = park ? 'park' : 'course';
    if (reset) walks[place] = new Walk(park ? hillside : undefined);
    game = walks[place];
    hud.reset();
    finishAt = game.won ? game.time : Infinity;
    status.hidden = true;
    tip.hidden = game.steps > 0;
    game.cue = (event, i) => {
      sound.play(event, i, robot);
      if (event === 'plant' && i >= 0) {
        hud.land(i, game.time);
      }
      if (event === 'biscuit') {
        notify(treats[i].name + '  ·  ' + game.found.size + ' of ' + treats.length, 1.6);
      }
      if (event === 'blocked') notify('Out of reach. Try a smaller step.', 1.2);
      if (event === 'miss') notify('Lift the slipping leg back to safety', 1.5);
      if (event === 'slip' || event === 'skid') {
        releaseAll();
        if (event === 'skid') notify('Slippery mud! Land on the dry stones.', 2);
        else notify('Lost your footing!', 1.35);
      }
      if (event === 'finish') {
        status.hidden = true;
        finishAt = game.time + 0.62;
      }
    };
  }
  function showMenu() {
    if (paused()) return;
    releaseAll();
    title.replaceChildren(
      icon(game.won ? (park ? Bone : Flag) : PawPrint, 27),
      game.won ? (park ? 'All biscuits found!' : 'Made it!') : 'Four Paws',
    );
    current.textContent =
      (robot ? 'Robot Dog' : 'Playground Dog') +
      '  ·  ' +
      (park ? 'Hillside Park' : robot ? 'Industrial canyon' : 'Playground course');
    count.hidden = !park;
    count.replaceChildren(icon(Bone, 17), game.found.size + ' / ' + treats.length + ' biscuits');
    goal.textContent = park
      ? 'Nose each biscuit with three paws down. Find the rides past the slide and the muddy hill past the picnic table.'
      : 'Reach the flags with all four paws on the last platform.';
    help.hidden = game.won;
    stats.textContent =
      game.steps + ' steps  ·  ' + game.slips + ' ' + (game.slips === 1 ? 'tumble' : 'tumbles');
    stats.hidden = !game.won;
    resume.replaceChildren(icon(game.won ? RotateCcw : Play), game.won ? 'Play again' : 'Resume');
    restart.hidden = game.won;
    showPanel(sheet);
    dialog.showModal();
    resume.focus();
  }
  function closeMenu(reset: boolean) {
    if (reset) startWalk(true);
    dialog.close();
    last = performance.now();
  }
  function showPanel(panel: HTMLElement) {
    for (const page of [sheet, chooser, settings]) page.hidden = page !== panel;
    back.hidden = panel === sheet;
    dialog.classList.toggle('fp-submenu', !back.hidden);
    dialog.setAttribute('aria-labelledby', panel.querySelector('h2')!.id);
    dialog.scrollTop = 0;
  }
  tweaks.onclick = () => {
    showPanel(settings);
    follow.button.focus();
  };
  back.onclick = () => {
    if (switching) return;
    const source = settings.hidden ? choose : tweaks;
    showPanel(sheet);
    source.focus();
  };
  pauseBtn.onclick = showMenu;
  resume.onclick = () => closeMenu(game.won);
  restart.onclick = () => closeMenu(true);
  dialog.oncancel = (e) => {
    e.preventDefault();
    if (!back.hidden) back.click();
    else if (!game.won) closeMenu(false);
  };
  audio.onclick = () => {
    const enabled = sound.toggle();
    audio.setAttribute('aria-pressed', String(enabled));
    setIcon(audio, enabled ? Volume2 : VolumeX);
  };
  function setMode() {
    scene.skin(robot, park);
    startWalk();
    resize();
  }
  let nextRobot = robot,
    nextPark = park;
  function selection() {
    modes.forEach((b, i) => b.setAttribute('aria-pressed', String((i === 1) === nextRobot)));
    places.forEach((b, i) => b.setAttribute('aria-pressed', String((i === 0) === nextPark)));
    chooserText.textContent = nextPark
      ? 'Hunt for biscuits on the picnic table, tower, creek rock, roundabout, seesaw and muddy hill.'
      : nextRobot
        ? 'Cross steel gantries built into the rust-coloured canyon walls. Reach the flags with all four feet.'
        : 'Climb the wooden platforms and cross the rope bridge. Reach the flags with all four paws.';
  }
  choose.onclick = () => {
    nextRobot = robot;
    nextPark = park;
    selection();
    showPanel(chooser);
    places[park ? 0 : 1].focus();
  };
  places.forEach(
    (b, i) =>
      (b.onclick = () => {
        nextPark = i === 0;
        selection();
      }),
  );
  modes.forEach(
    (b, i) =>
      (b.onclick = () => {
        nextRobot = i === 1;
        selection();
      }),
  );
  apply.onclick = () => {
    if (switching) return;
    if (nextRobot === robot && nextPark === park) {
      closeMenu(game.won);
      return;
    }
    switching = true;
    setBusy(apply, true);
    // Paint the selection feedback before building new scene geometry.
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        if (signal.aborted) return;
        try {
          robot = nextRobot;
          park = nextPark;
          setMode();
        } finally {
          switching = false;
          setBusy(apply, false);
          closeMenu(game.won);
        }
      }),
    );
  };
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) releaseAll();
    },
    { signal },
  );
  window.addEventListener('blur', releaseAll, { signal });
  el.addEventListener('contextmenu', (e) => e.preventDefault(), { signal });
  window.addEventListener(
    'keydown',
    (e) => {
      if (paused() || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.code === 'Escape') {
        e.preventDefault();
        showMenu();
      }
      if (e.code.startsWith('Arrow')) {
        e.preventDefault();
        keys.add(e.code);
      }
      if (!e.repeat && /^Digit[1-4]$/.test(e.code)) {
        sound.unlock();
        players[Number(e.code.at(-1)) - 1].press();
      }
    },
    { signal },
  );
  window.addEventListener(
    'keyup',
    (e) => {
      keys.delete(e.code);
      if (/^Digit[1-4]$/.test(e.code)) players[Number(e.code.at(-1)) - 1].release();
    },
    { signal },
  );

  function resize() {
    const w = el.clientWidth,
      h = el.clientHeight;
    if (!w || !h) return;
    const scale = Math.min(devicePixelRatio, (mobile ? [1.75, 1.4, 1.1] : [2, 1.5, 1])[quality]);
    ppm = scene.resize(w, h, scale);
    hud.resize(w, h, ppm);
  }
  function render() {
    const view = heading();
    scene.draw(game, reduced.matches ? 0 : game.time, view);
    hud.draw(game, mobile, reduced.matches, view, hideGuides.enabled);
  }
  const observer = new ResizeObserver(() => {
    releaseAll();
    resize();
    render();
  });
  observer.observe(el);
  setMode();

  function draw(now: number) {
    frame = requestAnimationFrame(draw);
    if (paused() || document.hidden) return;
    const elapsed = now - last;
    last = now;
    const dt = Math.max(0, Math.min(0.085, elapsed / 1000));
    if (mobile) {
      slow = elapsed > 28 ? slow + 1 : Math.max(0, slow - 1);
      fast = elapsed < 19 ? fast + 1 : 0;
      if ((quality < 2 && slow > 32) || (quality > 0 && fast > 280)) {
        quality += slow > 32 ? 1 : -1;
        slow = fast = 0;
        resize();
      }
    }
    const x = +keys.has('ArrowRight') - +keys.has('ArrowLeft');
    const y = +keys.has('ArrowDown') - +keys.has('ArrowUp');
    if (x || y) players.forEach((p) => p.keyMove(x * dt * ppm * 1.45, y * dt * ppm * 1.45));
    game.balanceMode = balanceMode.enabled;
    for (let left = dt; left > 0; left -= 1 / 90) game.update(Math.min(1 / 90, left));
    render();
    if (!status.hidden && game.time > noticeUntil) status.hidden = true;
    if (game.time > 4.5) tip.hidden = true;
    if (game.time >= finishAt) showMenu();
  }
  draw(performance.now());
  return () => {
    cancelAnimationFrame(frame);
    observer.disconnect();
    releaseAll();
    dialog.close();
    scene.dispose();
    el.remove();
  };
};
