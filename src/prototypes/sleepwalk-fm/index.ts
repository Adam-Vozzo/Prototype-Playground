import { ArrowLeft, Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide';
import { useStyles } from '../../lib/dom';
import { icon, setIcon } from '../../lib/icon';
import type { MountFn } from '../../types';
import { dreams } from './dreams';
import { Flock } from './flock';
import { display } from './view';
import { sound } from './sound';
import css from './style.css?inline';
import { createTuning } from './tuning/tuning.js';

const alien = `<svg viewBox="0 0 54 54" aria-hidden="true" stroke="#201039" stroke-width="3.5">
  <path d="M26 20L30 7" /><circle cx="31" cy="6" r="5" fill="#ffdd45"/>
  <path fill="#ff527c" d="M5 35Q6 15 26 15T49 34Q51 47 28 47Q2 48 5 35Z"/>
  <path d="M12 29 Q15 22 22 22" stroke="#ffced7" fill="none" stroke-linecap="round"/>
  <g fill="#201039" stroke="none"><ellipse cx="21" cy="34" rx="3.1" ry="5.8"/><ellipse cx="35" cy="34" rx="3.1" ry="5.8"/></g>
</svg>`;
const radio = `<svg viewBox="0 0 54 54" aria-hidden="true" stroke="#201039" stroke-width="3.5" stroke-linecap="round">
  <path d="M16 4L28 17 39 4" fill="none"/><rect x="3" y="13" width="48" height="34" rx="8" fill="#ff9a33"/>
  <rect x="9" y="19" width="28" height="22" rx="5" fill="#65e9ec"/>
  <path d="M15 32L22 26 27 32 32 28M43 24V25M43 32V35" fill="none"/>
</svg>`;

const keys = [
  'KeyW',
  'KeyS',
  'KeyA',
  'KeyD',
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
  'KeyQ',
  'KeyE',
  'Space',
  'KeyF',
];

export const mount: MountFn = (container, { signal }) => {
  useStyles(css, signal);
  const root = document.createElement('div');
  root.className = 'sfm';
  root.innerHTML = `
    <canvas aria-label="Sleepwalk FM. Walk with WASD, hold Space to whistle and F to fling. Drag to turn. Escape pauses."></canvas>
    <div class="heads">
      <div class="count" aria-label="Following">${alien}<span id="flock">12</span></div>
      <div class="count" id="channel" aria-label="On air">${radio}<span><b style="font-weight:400" id="score">0</b><small id="goal">/32</small></span></div>
    </div>
    <div class="dream"><i>✦</i><span id="number">Dream 01</span><i>✦</i></div>
    <div class="tools">
      <button class="button" id="sound" aria-label="Mute"></button>
      <button class="button" id="pause" aria-label="Pause"></button>
    </div>
    <div class="line"></div>
    <div class="bearing" hidden>${radio}<i></i></div>
    <div class="keys">
      <label><kbd>WASD</kbd> Move</label>
      <label><kbd>SPACE</kbd> Whistle</label>
      <label><kbd>F</kbd> Fling</label>
      <label><kbd>Q E</kbd> Look</label>
    </div>
    <div class="touch">
      <div class="stick" aria-label="Walk"><div></div></div>
      <div class="pad"><button class="button" id="call">Whistle</button><button class="button" id="fling">Fling</button></div>
    </div>
    <div class="screen" hidden>
      <div class="panel" role="dialog" aria-modal="true" aria-label="Sleepwalk FM">
        <h1 class="brand">Sleepwalk <em>FM</em></h1>
        <p></p><button id="play">Resume</button>
        <button id="restart">Restart dream</button>
        <button id="browse">Choose dream</button>
        <div class="dial" hidden></div>
        <button id="motion"></button>
        <a href="#/" id="back">Library</a>
      </div>
    </div>`;
  container.append(root);
  const el = <E extends HTMLElement = HTMLElement>(s: string) => root.querySelector<E>(s)!;
  const canvas = el<HTMLCanvasElement>('canvas'),
    audio = sound(),
    view = display(canvas);
  const line = el('.line'),
    count = el('#flock'),
    score = el('#score'),
    channel = el('#channel');
  const bearing = el('.bearing'),
    arrow = el('.bearing i'),
    screen = el('.screen'),
    play = el('#play');
  const labels = [...root.querySelectorAll('.keys label')];
  el('#pause').append(icon(Pause, 21));
  el('#sound').append(icon(Volume2, 22));
  el('#restart').prepend(icon(RotateCcw));
  el('#back').prepend(icon(ArrowLeft));
  if (!container.matches('.host-stage')) el('#back').hidden = true;
  const tuning = createTuning({
    game: 'Sleepwalk FM',
    build: '2026-12-31-g',
    test: import.meta.env.MODE !== 'production',
    settings: [
      { tab: 'Dream', id: 'zoom', label: 'Camera distance', default: 1, min: 0.75, max: 1.7, step: 0.05 },
      { tab: 'Dream', id: 'bend', label: 'Signal distortion', default: 1, min: 0, max: 2, step: 0.05 },
      { tab: 'Dream', id: 'pace', label: 'Dream speed', default: 1, min: 0.4, max: 1.6, step: 0.05 },
      { tab: 'Velvet', id: 'flow', label: 'Wing sweep and lean (×)', default: 1, min: 0, max: 1.35, step: 0.05 },
      { tab: 'Velvet', id: 'coast', label: 'Coast time (ms)', default: 118, min: 60, max: 175, step: 1 },
    ],
  });
  let panel: { remove(): void } | undefined;
  if (import.meta.env.MODE !== 'production' && new URLSearchParams(location.search).has('tune')) {
    void import('./tuning/tuning-panel.js').then(({ showTuningPanel }) => {
      if (!signal.aborted)
        panel = showTuningPanel(tuning, { parent: root, arrows: 'game', place: () => `Dream ${game.dream + 1}` });
    });
  }
  let game: Flock, draw: ReturnType<typeof view.build>;
  let yaw = 0,
    cut = 0,
    paused = false,
    ended = false,
    muted = false,
    started = false;
  let calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let stickX = 0,
    stickZ = 0,
    drag = -1,
    lastX = 0,
    stickId = -1;
  const pressed = new Set<string>(),
    fingers = new Map<number, string>();
  const stick = el('.stick'),
    knob = el('.stick div');
  const down = (k: string) => pressed.has(k) || [...fingers.values()].includes(k);
  const clear = () => {
    pressed.clear();
    fingers.clear();
    stickX = stickZ = 0;
    stickId = drag = -1;
    knob.style.transform = '';
    el('#call').classList.remove('pressed');
    el('#fling').classList.remove('pressed');
  };
  const reset = (dream: number) => {
    game = new Flock(dream);
    draw = view.build(dream);
    el('#number').textContent = 'Dream 0' + (dream + 1);
    el('#goal').textContent = '/' + game.goal;
    cut = 0;
    yaw = 0;
    ended = false;
  };
  const start = () => {
    started = true;
    audio.start();
  };
  function pause(open: boolean) {
    paused = open;
    screen.hidden = !open;
    el('.dial').hidden = true;
    el('#browse').textContent = 'Choose dream';
    for (const child of root.children) if (child instanceof HTMLElement && child !== screen) child.inert = open;
    clear();
    if (open) {
      audio.pause();
      el('.panel p').textContent = ended
        ? 'The broadcast is over. You wake up with 300 new messages.'
        : 'Hold your whistle to gather strays. Fling a friend to call the others. Drag to look around.';
      play.textContent = ended ? 'Dream again' : 'Resume';
      play.prepend(icon(Play));
      el('#restart').hidden = ended;
      el('#motion').textContent = calm ? 'Motion reduced' : 'Full motion';
      play.focus({ preventScroll: true });
    } else {
      play.blur();
      start();
    }
  }
  const dial = el('.dial');
  dreams.forEach(({ name }, i) => {
    const b = document.createElement('button');
    b.textContent = '0' + (i + 1) + '  ' + name;
    b.onclick = () => {
      reset(i);
      pause(false);
    };
    dial.append(b);
  });
  el('#browse').onclick = () => {
    dial.hidden = !dial.hidden;
    el('#browse').textContent = dial.hidden ? 'Choose dream' : 'Close dream dial';
    if (!dial.hidden) {
      [...dial.children].forEach((b, i) => b.setAttribute('aria-current', String(i === game.dream)));
      dial.scrollIntoView({ block: 'nearest' });
    }
  };
  el('#pause').onclick = () => pause(true);
  play.onclick = () => {
    if (ended) reset(0);
    pause(false);
  };
  el('#restart').onclick = () => {
    reset(game.dream);
    pause(false);
  };
  el('#motion').onclick = () => {
    calm = !calm;
    el('#motion').textContent = calm ? 'Motion reduced' : 'Full motion';
  };
  el('#sound').onclick = () => {
    muted = !muted;
    audio.mute(muted);
    if (!muted) audio.start();
    setIcon(el('#sound'), muted ? VolumeX : Volume2, 22);
    el('#sound').setAttribute('aria-label', muted ? 'Unmute' : 'Mute');
    el('#sound').blur();
  };
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.code === 'Escape' && !e.repeat && !ended) {
        pause(!paused);
        return;
      }
      if (paused || e.metaKey || e.ctrlKey || e.altKey || !keys.includes(e.code)) return;
      if (e.code === 'Space' && document.activeElement?.matches('button:focus-visible')) return;
      e.preventDefault();
      if (!e.repeat) {
        start();
        pressed.add(e.code);
      }
    },
    { signal },
  );
  window.addEventListener('keyup', (e) => pressed.delete(e.code), { signal });
  window.addEventListener(
    'blur',
    () => {
      if (started && !paused) pause(true);
      else clear();
    },
    { signal },
  );
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden && !paused) pause(true);
    },
    { signal },
  );
  for (const [id, key] of [
    ['#call', 'Space'],
    ['#fling', 'KeyF'],
  ]) {
    const b = el(id);
    b.onpointerdown = (e) => {
      e.preventDefault();
      start();
      b.setPointerCapture(e.pointerId);
      fingers.set(e.pointerId, key);
      b.classList.add('pressed');
    };
    b.onlostpointercapture = (e) => {
      fingers.delete(e.pointerId);
      b.classList.toggle('pressed', down(key));
    };
  }
  const moveStick = (e: PointerEvent) => {
    if (e.pointerId !== stickId) return;
    const rect = stick.getBoundingClientRect();
    const x = e.clientX - rect.left - rect.width / 2,
      z = e.clientY - rect.top - rect.height / 2;
    const len = Math.max(34, Math.hypot(x, z));
    stickX = x / len;
    stickZ = z / len;
    knob.style.transform = `translate(${stickX * 34}px,${stickZ * 34}px)`;
  };
  stick.onpointerdown = (e) => {
    start();
    stickId = e.pointerId;
    stick.setPointerCapture(stickId);
    moveStick(e);
  };
  stick.onpointermove = moveStick;
  stick.onlostpointercapture = () => {
    stickX = stickZ = 0;
    stickId = -1;
    knob.style.transform = '';
  };
  canvas.onpointerdown = (e) => {
    start();
    drag = e.pointerId;
    lastX = e.clientX;
    canvas.setPointerCapture(drag);
  };
  canvas.onpointermove = (e) => {
    if (drag === e.pointerId) {
      yaw += (e.clientX - lastX) * 0.006;
      lastX = e.clientX;
    }
  };
  canvas.onlostpointercapture = () => {
    drag = -1;
  };
  root.oncontextmenu = (e) => e.preventDefault();

  function caption() {
    const { time, dream, panic, following, tuned, inRange } = game;
    const level = dreams[dream];
    if (cut > 0) return level.exit;
    if (game.time - game.switched < 3) {
      if (dream === 3)
        return game.station === 1
          ? game.side === -1
            ? 'I meant my left.'
            : 'We agreed on the left.'
          : 'That was last week’s left.';
      if (dream === 4) return 'Your ceiling is leaking upwards.';
      if (dream === 5) return game.station === 1 ? 'Mind the gap in time.' : 'You missed your stop.';
      if (dream === 6) return 'We tucked the rest under the bed.';
      if (dream === 7) return 'The signal went around the back.';
      return 'We will be right back. You won’t.';
    }
    if (panic < 1.6) return level.panic;
    if (time < 4.4) return level.lines[0];
    if (game.rush) return 'Wheeeeeeeeeeeee!';
    if (dream === 3 && game.side && time < 6.6)
      return game.side === -1 ? 'Excellent. That was a test.' : 'That is a very unusual left.';
    if (time < 6.6 || time % 10 > 6.9) return '';
    if (following === 0) return 'Hold the whistle. They know that sound.';
    if (tuned === 0 && time > 20)
      return inRange ? 'Fling them. The eye is listening.' : 'Get closer. The TV can’t hear us.';
    if (game.rival && game.stolen > 10) return 'Let go. Whistle them back.';
    if (game.thrown > 0 && game.echo && !inRange && time % 20 > 10) return 'I can whistle from here!';
    return level.lines[1 + (Math.floor(time / 10) % 2)];
  }
  let last = performance.now(),
    lag = 0,
    clock = 0,
    raf = 0;
  const query = new URLSearchParams(location.hash.split('?')[1] || location.search);
  reset(Math.max(0, Math.min(dreams.length - 1, Math.floor(Number(query.get('dream')) || 1) - 1)));
  function tick(now: number) {
    const dt = Math.max(0, Math.min(0.1, (now - last) / 1000));
    last = now;
    raf = requestAnimationFrame(tick);
    if (paused) return;
    const x = Number(down('KeyD') || down('ArrowRight')) - Number(down('KeyA') || down('ArrowLeft')) + stickX;
    const z = Number(down('KeyS') || down('ArrowDown')) - Number(down('KeyW') || down('ArrowUp')) + stickZ;
    const turn = Number(down('KeyQ')) - Number(down('KeyE'));
    const call = down('Space'),
      fling = down('KeyF');
    yaw += turn * dt * 2.42;
    clock += dt;
    if (!game.won) {
      lag += dt * tuning.values.pace;
      while (lag >= 1 / 60) {
        const cs = Math.cos(yaw),
          sn = Math.sin(yaw);
        game.step(1 / 60, x * cs + z * sn, z * cs - x * sn, call, fling, tuning.values.coast);
        lag -= 1 / 60;
      }
      audio.tick(game, call);
    } else {
      cut += dt / 1.67;
      if (cut >= 1) {
        if (game.dream === dreams.length - 1) {
          ended = true;
          pause(true);
          return;
        }
        reset(game.dream + 1);
      }
    }
    const dir = draw(
      game,
      yaw,
      call,
      clock,
      dt,
      calm ? cut * 0.1 : cut,
      calm,
      tuning.values.zoom,
      tuning.values.bend,
      tuning.values.flow,
    );
    const off =
      (!!game.orbit && Math.hypot(game.tv.x, game.tv.z) > 11) ||
      (!!game.width && Math.hypot(game.tv.x - game.player.x, game.tv.z - game.player.z) > 20) ||
      (game.tv.x - game.player.x) * Math.sin(yaw) + (game.tv.z - game.player.z) * Math.cos(yaw) > 0 ||
      dir.z > 1 ||
      Math.abs(dir.x) > 0.94 ||
      Math.abs(dir.y) > 0.9;
    bearing.hidden = !off;
    if (off) {
      const a = Math.atan2(game.tv.x - game.player.x, game.player.z - game.tv.z) + yaw;
      const side = Math.sin(a),
        front = Math.cos(a);
      // Reserve the lower centre for the captain, subtitles and controls.
      const edge = front < 0 && Math.abs(side) < 0.48 ? (side < -0.01 ? -0.48 : 0.48) : side;
      bearing.style.left = 50 + 42 * edge + '%';
      bearing.style.top = 46 - 21 * front + '%';
      arrow.style.transform = 'rotate(' + a + 'rad)';
    }
    if (count.textContent !== String(game.following)) count.textContent = String(game.following);
    if (score.textContent !== String(game.tuned)) score.textContent = String(game.tuned);
    channel.classList.toggle('live', game.inRange);
    const text = caption();
    if (line.textContent !== text) line.textContent = text;
    line.classList.toggle('alarm', game.panic < 1.6);
    [!!(x || z), call, fling, !!turn].forEach((on, i) => labels[i].classList.toggle('down', on));
  }
  tick(last);
  return () => {
    cancelAnimationFrame(raf);
    panel?.remove();
    view.dispose();
    audio.dispose();
    root.remove();
  };
};
