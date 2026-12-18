import { selection, engraving } from './selection';
import { elapsed, upgrades } from './upgrades';
import { settings } from './settings';
import { magnet, arrival, jets, breaches, wave, lightShow } from './effects';
import { audio } from './sound';
import { Pause, Waves, Triangle, Play, ArrowLeft } from 'lucide';
import { icon } from '../../lib/icon';
import { useStyles } from '../../lib/dom';
import type { MountFn } from '../../types';
import { beacon } from './map';

import { Game, arrivalTime } from './game';
import { makeStage } from './rig';

import css from './style.css?inline';
export const mount: MountFn = (root, { signal }) => {
  useStyles(css, signal);
  const el = document.createElement('section');
  el.className = 'sw';
  const pad = (gun: boolean) => `<div class="sw-pad ${gun ? 'sw-top' : ''}">
<div class="sw-zone"><div class="sw-hint"><span>Touch here to ${gun ? 'aim' : 'steer'}</span></div><div class="sw-stick"><i></i></div></div>
<div class="sw-status"><aside class="sw-gift" aria-live="polite" hidden></aside><em></em><time></time></div>
<button class="sw-skill" aria-label="${gun ? 'Prism burst' : 'Dash'}"><b></b></button></div>`;
  el.innerHTML = `<canvas></canvas><canvas></canvas><canvas></canvas>${pad(true)}${pad(false)}
<button class="sw-pause" aria-label="Pause"></button>
<div class="sw-menu"><a href="#/">Library</a>
<div class="sw-main">
<header><svg class="sw-mark" viewBox="0 0 80 42" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M23 22a17 17 0 0 1 34 0M5 24Q16 19 29 24T55 24T76 24M12 30Q23 26 34 30T69 30M25 36Q39 39 55 35"/></svg>
<small></small><h1></h1></header>
<footer><p></p><div class="sw-reboot" hidden>Tap anywhere to reboot</div><section class="sw-audio"><div class="sw-tools"><button></button><button>Dev tweaks</button></div><div class="sw-basic"></div></section>
<div class="sw-actions"><button></button><button></button></div></footer></div>
<div class="sw-panel" hidden><div class="sw-tools"><button class="sw-action">Back</button><button class="sw-action">Reset audio</button></div><small>Dev tweaks</small><h2>Audio</h2><div class="sw-list"></div></div></div>`;
  const [water, models, fx] = el.querySelectorAll('canvas');
  const stage = makeStage(models),
    under = water.getContext('2d')!,
    c = fx.getContext('2d')!;
  water.style.visibility = 'hidden';
  root.append(el);
  const game = new Game(),
    sound = audio();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) stop();
    },
    { signal },
  );
  const get = (s: string) => el.querySelector<HTMLElement>(s)!;
  const menu = get('.sw-menu'),
    pause = get('.sw-pause'),
    buttons = menu.querySelectorAll<HTMLButtonElement>('.sw-actions button');
  const controls = settings(menu, sound);
  pause.append(icon(Pause));
  get('a').prepend(icon(ArrowLeft, 16));
  const keys = new Set<string>();
  const pads = Array.from(el.querySelectorAll<HTMLElement>('.sw-pad'), (pad, i) => {
    const zone = pad.querySelector<HTMLElement>('.sw-zone')!;
    const stick = pad.querySelector<HTMLElement>('.sw-stick')!,
      thumb = pad.querySelector('i')!,
      skill = pad.querySelector('button')!;
    skill.prepend(icon(i ? Waves : Triangle, 26));
    const value = { x: 0, y: 0 };
    let id = -1,
      originX = 0,
      originY = 0;
    function clear() {
      id = -1;
      zone.classList.remove('held');
      value.x = value.y = 0;
      thumb.style.transform = '';
    }
    function drag(e: PointerEvent) {
      if (e.pointerId !== id) return;
      const r = stick.getBoundingClientRect(),
        x = e.clientX - originX,
        y = e.clientY - originY;
      if (Math.hypot(x, y) > 4) zone.classList.add('used');
      const d = Math.max(r.width * 0.31, Math.hypot(x, y));
      value.x = x / d;
      value.y = y / d;
      const travel = r.width * (i ? 0.3 : -0.3);
      thumb.style.transform = `translate(${value.x * travel}px,${value.y * travel}px)`;
    }
    zone.onpointerdown = (e) => {
      if (id !== -1) return;
      id = e.pointerId;
      const r = zone.getBoundingClientRect();
      originX = e.clientX;
      originY = e.clientY;
      stick.style.left = (i ? originX - r.left : r.right - originX) + 'px';
      stick.style.top = (i ? originY - r.top : r.bottom - originY) + 'px';
      zone.classList.add('held');
      zone.setPointerCapture(id);
      drag(e);
    };
    zone.onpointermove = drag;
    zone.onpointerup =
      zone.onpointercancel =
      zone.onlostpointercapture =
        (e) => {
          if (e.pointerId === id) clear();
        };
    skill.onpointerdown = () => game.ability(!i);
    skill.onclick = (e) => {
      if (!e.detail) game.ability(!i);
    };
    return {
      value,
      zone,
      clear,
      skill,
      clock: pad.querySelector('time')!,
      goal: pad.querySelector('em')!,
      popup: pad.querySelector<HTMLElement>('.sw-gift')!,
    };
  });
  const mobile = navigator.maxTouchPoints > 0 || matchMedia('(pointer:coarse)').matches;
  let quality = 0,
    slow = 0,
    fast = 0;
  const densities = [1.65, 1.35, 1.05];
  function resize() {
    const w = el.clientWidth,
      h = el.clientHeight,
      scale = Math.min(mobile ? densities[quality] : 2, devicePixelRatio);
    if (!w || !h) return;

    game.h = (600 * h) / w;

    for (const canvas of [water, fx]) {
      const density = canvas === water ? (mobile ? 1.25 : 2) : Math.min(2, devicePixelRatio);
      canvas.width = w * density;
      canvas.height = h * density;
      canvas.getContext('2d')!.scale(canvas.width / 600, canvas.height / game.h);
    }
    stage.resize(game.h, Math.round(w * scale), Math.round(h * scale));
  }
  const observer = new ResizeObserver(resize);
  observer.observe(el);
  resize();
  const showChoices = selection(el, game, updateMenu);
  let lastState = '';
  function updateMenu() {
    const state = game.state;
    if (lastState === state) return;
    lastState = state;
    controls.close();
    keys.clear();
    pads.forEach((p) => p.clear());
    el.dataset.state = state;
    pads.forEach((p) => (p.skill.tabIndex = state === 'play' ? 0 : -1));
    showChoices();
    if (state === 'collapsing' || state === 'upgrade' || state === 'play') return;
    const intro = state === 'intro',
      paused = state === 'pause';
    get('header small').textContent = intro
      ? '01   /   The glass atrium'
      : paused
        ? 'Cycle ' +
          (game.cycle + 1) +
          '  /  ' +
          (game.wave === 3 ? game.bossName : 'Wave ' + game.waveNumber)
        : game.hits + (game.hits === 1 ? ' drone down' : ' drones down');
    get('h1').textContent = intro ? 'Stillwater' : paused ? 'Paused' : 'Signal lost';
    get('p').textContent = intro
      ? 'Tap anywhere to start'
      : paused
        ? 'Audio'
        : 'Survived ' +
          elapsed(game.time) +
          (game.cycle ? ' · ' + game.cycle + (game.cycle === 1 ? ' boss defeated' : ' bosses defeated') : '');
    get('.sw-reboot').hidden = state !== 'lost';
    buttons[0].hidden = !paused;
    buttons[0].textContent = 'Resume';
    buttons[0].prepend(icon(Play, 16));
    buttons[1].hidden = intro;
    buttons[1].textContent = paused ? 'Restart' : 'Return to title';
  }
  function restart() {
    for (const pad of pads) pad.zone.classList.remove('used');
    game.start();
  }
  function begin() {
    sound.enable();
    if (game.state === 'pause') game.state = 'play';
    else restart();
    game.sounds.push('select');
    updateMenu();
  }
  buttons[0].onclick = begin;
  menu.addEventListener('click', (e) => {
    if ((game.state === 'intro' || game.state === 'lost') && !(e.target as Element).closest('a,button'))
      begin();
  });
  buttons[1].onclick = () => {
    sound.enable();
    if (game.state === 'pause') restart();
    else if (game.state === 'lost') game.returnToTitle();

    game.sounds.push('select');
    updateMenu();
  };
  function stop() {
    if (game.state === 'play') {
      game.state = 'pause';
      updateMenu();
    }
  }
  pause.onclick = stop;
  window.addEventListener('blur', stop, { signal });
  window.addEventListener(
    'keydown',
    (e) => {
      if (
        (game.state === 'intro' || game.state === 'lost') &&
        !e.repeat &&
        (e.code === 'Enter' || e.code === 'Space') &&
        !(e.target as Element).closest?.('a,button')
      ) {
        e.preventDefault();
        begin();
        return;
      }
      if (e.code === 'Escape') {
        if (controls.back()) return;
        if (game.state === 'pause') buttons[0].click();
        else stop();
        return;
      }
      if (game.state !== 'play' || e.ctrlKey || e.metaKey) return;
      if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
      if (e.code.startsWith('Arrow')) pads[0].zone.classList.add('used');
      if (/^Key[WASD]$/.test(e.code)) pads[1].zone.classList.add('used');
      keys.add(e.code);
      if (!e.repeat && ['Space', 'ShiftRight', 'KeyE'].includes(e.code)) game.ability(e.code !== 'Space');
    },
    { signal },
  );
  window.addEventListener('keyup', (e) => keys.delete(e.code), { signal });
  const key = (k: string) => +keys.has(k);
  let frame = 0,
    prev = performance.now(),
    t = 0;
  function render(now: number) {
    const dt = Math.max(0, Math.min(0.05, (now - prev) / 1000));
    prev = now;
    // Sustain a lower 3D resolution under pressure, keeping controls and
    // tracers sharp. Avoid resizing for a single long frame or a short burst.
    if (mobile && game.state === 'play') {
      slow = quality === densities.length - 1 ? 0 : Math.max(0, slow + (dt > 0.023 ? dt : -dt * 0.8));
      fast = dt < 0.019 ? fast + dt : 0;
      if ((slow > 0.62 && quality < densities.length - 1) || (fast > 4 && quality > 0)) {
        quality += slow > 0.62 ? 1 : -1;
        slow = fast = 0;
        stage.resize(
          game.h,
          Math.round(el.clientWidth * Math.min(devicePixelRatio, densities[quality])),
          Math.round(el.clientHeight * Math.min(devicePixelRatio, densities[quality])),
        );
      }
    }
    const active =
      (game.state === 'intro' && !reduced.matches) || game.state === 'play' || game.state === 'collapsing';
    if (active) t += dt;
    const [a, m] = pads.map((p) => p.value);
    game.step(
      dt,
      { x: m.x + key('KeyD') - key('KeyA'), y: m.y + key('KeyS') - key('KeyW') },
      { x: a.x + key('ArrowRight') - key('ArrowLeft'), y: a.y + key('ArrowDown') - key('ArrowUp') },
    );
    updateMenu();
    const { bot: p, h } = game;
    sound.play(game);
    const j = reduced.matches || !active ? 0 : game.shake;
    const left = p.x - 300 + j * Math.sin(t * 143),
      top = p.y - h / 2 + j * Math.cos(t * 178);
    for (const ctx of [under, c]) {
      ctx.clearRect(0, 0, 600, h);
      ctx.save();
      ctx.translate(-left, -top);
    }

    if (game.hp || game.wake) breaches(under, game);

    // Project effects on the same horizontal plane as the corresponding 3D object.
    function atHeight(z: number) {
      const scale = stage.scaleAt(z);
      c.save();
      c.translate(left + 300, top + h / 2);
      c.scale(scale, scale);
      c.translate(-left - 300, -top - h / 2);
    }

    stage.walk(p.x, p.y, t, active ? dt : 0, game.dashPulse, game);
    let count = 0;
    for (const e of game.enemies) {
      const boss = e.kind === 'boss';
      if (e.kind === 'manta') continue;
      const padding = boss ? 105 : 45;
      if (
        e.x < left - padding ||
        e.x > left + 600 + padding ||
        e.y < top - padding ||
        e.y > top + h + padding
      )
        continue;
      if (e.kind === 'roller') continue;
      const height = stage.drone(
        count++,
        e.x,
        e.y,
        e.wind > 0 || e.kind === 'warden' || (e.rush > 0 && e.kind !== 'wing')
          ? e.heading
          : Math.atan2(p.y - e.y, p.x - e.x),
        boss ? 2.45 : e.heavy ? 1.42 : 1,
        boss,
        t,
        e.flash > 0,
        e.heavy,
        boss
          ? game.bossType
          : e.kind === 'warden'
            ? 3
            : e.kind === 'weaver'
              ? 4
              : e.kind === 'dart'
                ? 1
                : e.kind === 'sniper'
                  ? 2
                  : 0,
        e.age,
      );
      if (boss && game.hp) {
        atHeight(height);
        if (e.age < arrivalTime) arrival(c, e.x, e.y, e.age / arrivalTime, game.theme.light);
        else wave(c, e.x, e.y, 14, game.theme.light, t * 2, 0.93);
        c.restore();
      }
    }
    stage.draw(count, left, top, game, t);
    el.style.backgroundColor = game.wave === 3 ? '#526587' : '#699e91';
    el.classList.toggle('sw-night', game.wave === 3);
    for (const r of game.rings) {
      const u = r.age / 0.45;
      wave(
        c,
        r.x,
        r.y,
        r.r * (1 - (1 - u) ** 2),
        r.color === '#fff' ? '#b5f6ff' : r.color,
        u * 1.25,
        (1 - u) * (r.r === 27 ? 0.52 : 1),
      );
    }
    if (game.trail.length) {
      atHeight(12);
      jets(c, game);
      c.restore();
    }
    if (game.immune > 0) wave(c, p.x, p.y, 44, '#a8faff', t * 3, Math.min(0.75, game.immune * 3));
    atHeight(13);
    if (game.hp) magnet(c, game);
    c.restore();
    atHeight(38);
    lightShow(c, game);
    c.restore();
    if (game.state === 'play') beacon(c, game);
    under.restore();
    c.restore();
    const time = elapsed(game.time);
    const objective = game.noticeTime > 0 ? game.notice : '';
    pads.forEach(({ skill, goal, clock, popup }, i) => {
      const gift = game.fishGift;
      popup.hidden = !gift;
      if (gift && popup.dataset.id !== String(gift.until)) {
        popup.dataset.id = String(gift.until);
        const key = i ? gift.motion : gift.attack;
        const [title, detail] = upgrades[key];
        const laser = key === 'tempo' && game.laser;
        popup.innerHTML =
          engraving(key) +
          '<div><strong>' +
          (laser ? 'Laser' : title) +
          '</strong><small>' +
          (laser ? 'Continuous fire' : detail) +
          '</small></div>';
      }
      if (goal.textContent !== objective) goal.textContent = objective;
      const cd = i ? game.dash : game.prism;
      skill.classList.toggle('sw-cooling', cd > 0);
      const timer = skill.querySelector('b')!,
        remaining = cd > 0 ? String(Math.ceil(cd)) : '';
      if (timer.textContent !== remaining) timer.textContent = remaining;
      if (clock.textContent !== time) clock.textContent = time;
    });
    frame = requestAnimationFrame(render);
  }
  render(prev);
  return () => {
    cancelAnimationFrame(frame);
    observer.disconnect();
    sound.dispose();
    stage.dispose();
    el.remove();
  };
};
