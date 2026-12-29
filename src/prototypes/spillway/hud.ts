import {
  ArrowDownRight,
  ChevronDown,
  Crosshair,
  Shuffle,
  ArrowLeft,
  ArrowRight,
  Flag,
  Mouse,
  Music2,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  Timer,
  Volume2,
  VolumeX,
  Waves,
} from 'lucide';
import { h } from '../../lib/dom';
import { icon } from '../../lib/icon';
import { neighbourhood } from './neighbourhood';
import { songs } from './music';
import {
  layout,
  layouts,
  type Layout,
  center,
  finish,
  finale,
  destinations,
  stations,
  forks,
  gates,
  hasIntake,
  height,
  hurdles,
  lips,
  seed,
  shutters,
  slabs,
  track,
  walls,
  yards,
} from './course';
import { clamp, tune, type Runner } from './runner';

export const format = (s: number) => {
  const h = Math.floor(s * 100 + 0.0001);
  const two = (x: number) => String(x).padStart(2, '0');
  return two(Math.floor(h / 6000)) + ':' + two(Math.floor(h / 100) % 60) + '.' + two(h % 100);
};

export function hud(el: HTMLElement, touch: boolean) {
  const group = (name: string, ...nodes: (HTMLElement | SVGElement | string)[]) =>
    h('div', { class: 'sw-' + name }, ...nodes);
  const key = (text: string) => h('kbd', {}, text);
  const button = (kind: string, ...nodes: (HTMLElement | SVGElement | string)[]) =>
    h('button', { type: 'button', class: 'sw-button sw-' + kind }, ...nodes);
  const pause = button('pause', icon(Pause, 18));
  pause.setAttribute('aria-label', 'Pause');
  const logo = group('wordmark', h('i', { 'aria-hidden': 'true' }), 'Spillway');
  const time = h('span', {}, format(0));
  const header = group('head', logo, group('timer', icon(Timer, 20), time), pause);
  const start = button('go', 'Start descent', icon(ArrowRight, 19));
  const controls = touch
    ? group('controls', 'Left thumb to run · Drag to look')
    : group(
        'controls',
        group('pair', key('WASD'), 'Run'),
        group('pair', icon(Mouse, 18), 'Look'),
        group('pair', key('Space'), 'Jump'),
        group('pair', key('Shift'), 'Slide'),
      );
  const launch = group('launch', start, controls);
  const seedLabel = h('span');
  const editSeed = button('edit', seedLabel, icon(ChevronDown, 15));
  editSeed.setAttribute('aria-haspopup', 'dialog');
  const roll = button('roll', icon(Shuffle, 16), 'New course');
  const record = h('small');
  const picker = group('picker', group('select', editSeed, roll), record);
  const readout = h('strong', {}, '0');
  const speedBar = group('meter');
  const boost = group('boost', 'Boost');
  boost.hidden = true;
  const velocity = group('speed', readout, h('b', {}, 'km/h'), speedBar, boost);
  const remain = h('strong', {}, String(finish));
  const progress = group('progress');
  const rail = group('rail', progress);
  const passed = h('span', { class: 'sw-split', role: 'status' });
  const distance = group('distance', icon(Flag, 19), remain, h('b', {}, 'm'), rail, passed);
  const prompt = group('hint');
  prompt.setAttribute('role', 'status');
  const playing = group('playing');
  playing.setAttribute('role', 'status');
  const dot = group('reticle');
  const shade = group('shade');
  const stick = group('stick', h('i'));
  stick.setAttribute('aria-label', 'Drag to move');
  const jump = button('jump', 'Jump'),
    slide = button('slide', 'Slide');
  const mobile = group('touch', stick, slide, jump);
  const face = group('face', header, dot, velocity, distance, launch, picker, prompt, mobile, playing);
  const resume = button('go', icon(Play, 17), 'Resume');
  const retry = button('retry', icon(Flag, 17), 'Checkpoint');
  retry.setAttribute('aria-label', 'Return to last checkpoint');
  const restart = button('secondary', icon(RotateCcw, 17), 'Restart');
  const sound = button('secondary'),
    motion = button('secondary'),
    crosshair = button('secondary');
  const shuffle = button('secondary', icon(Shuffle, 16), 'New course');
  const song = h('select', { 'aria-label': 'Music track' }, ...songs.map(({ label }) => h('option', {}, label)));
  const nextSong = button('music-next', 'Next', icon(SkipForward, 15));
  const gain = h('input', { type: 'range', min: 0, max: 100, step: 1, 'aria-label': 'Music volume' });
  const level = h('span');
  const music = group('music',
    group('mix', icon(Music2, 16), 'Music', gain, level),
    group('album', song, nextSong),
  );
  music.setAttribute('role', 'group');
  music.setAttribute('aria-label', 'Gravity in Bloom');
  const seedInput = h('input', {
    id: 'sw-seed',
    type: 'text',
    inputmode: 'numeric',
    maxlength: 10,
    pattern: '[0-9]{1,10}',
    autocomplete: 'off',
    required: true,
  });
  const load = button('load', 'Load', icon(ArrowRight, 16));
  load.type = 'submit';
  const form = h('form', { class: 'sw-form' }, h('label', { for: 'sw-seed' }, 'Seed'), seedInput, load);
  const notes: Record<Layout, string> = {
    City: 'Mixed streets, gardens and roof crossings',
    Flow: 'Longer approaches, wider gaps and sweeping turns',
    Switchbacks: 'Tighter turns, narrow alleys and more wall runs',
  };
  let selected: Layout = layout;
  const choices = layouts.map((style) => {
    const b = button('variant', style);
    b.onclick = () => pick(style);
    return b;
  });
  const description = group('description');
  const options = group('layouts', ...choices);
  options.setAttribute('role', 'group');
  options.setAttribute('aria-label', 'Course layout');
  function pick(style: Layout) {
    selected = style;
    choices.forEach((b, i) => b.setAttribute('aria-pressed', String(layouts[i] === style)));
    description.textContent = notes[style];
  }
  const library = h('a', { class: 'sw-button sw-back', href: '#/' }, icon(ArrowLeft, 16), 'Library');
  const summary = group('summary');
  const caption = h('h2');
  const tag = group('tag', icon(ArrowDownRight, 18), 'Spillway');
  const help = h(
    'details',
    { class: 'sw-help' },
    h('summary', {}, 'Controls', icon(ChevronDown, 16)),
    h(
      'p',
      {},
      touch
        ? 'Drag the left stick to run. Drag the view to look around.'
        : 'Run with WASD. Look with the mouse or arrow keys. Space jumps and Shift slides. R returns to the checkpoint. Shift + R restarts the course.',
    ),
    h(
      'p',
      {},
      'Take any roof toward the rings. Hold jump and push into a ledge to climb. Hold slide and jump together to hop on landing.',
    ),
    h(
      'p',
      {},
      'Tap jump as you land to gain speed. Slide into the next jump for a lower arc. Steer away during a wall kick to reach across an alley.',
    ),
    h(
      'p',
      {},
      'Jump along a striped wall. Tap jump again to kick or hold it for an assisted kick. Slide to drop off. The lower roof takes two jumps.',
    ),
    h('p', {}, 'Run across green chevrons on the outer routes for a short speed boost.'),
    h('p', {}, 'Music · Gravity in Bloom. Set the volume to zero for effects only.' + (touch ? '' : ' Press N during a run to skip a track.')),
  );
  const sheet = group(
    'sheet',
    tag,
    caption,
    summary,
    group('actions', resume, retry, restart),
    group('style', options, description),
    form,
    group('options', shuffle, sound),
    group('options', crosshair, motion),
    music,
    group('links', help, library),
  );
  const overlay = group('overlay', sheet);
  sheet.setAttribute('role', 'dialog');
  sheet.setAttribute('aria-modal', 'true');
  caption.id = 'sw-caption';
  sheet.setAttribute('aria-labelledby', caption.id);
  overlay.hidden = mobile.hidden = true;
  el.append(shade, face, overlay);

  const loading = h('div', { class: 'sw-loading', role: 'status' });
  el.append(loading);

  function course(best: number) {
    seedLabel.textContent = (layout === 'City' ? '' : layout + ' · ') + 'Seed ' + seed;
    pick(layout);
    seedInput.value = String(seed);
    seedInput.setCustomValidity('');
    record.textContent =
      destinations[finale] + ' · ' + (best ? 'Best ' + format(best) : Math.round(finish) + ' m');
    rail.replaceChildren(progress);
    for (const d of gates.slice(1)) {
      const tick = h('i');
      tick.style.left = (d / finish) * 100 + '%';
      rail.append(tick);
    }
    passed.textContent = '';
    splitTime = 0;
  }
  function toggles(mute: boolean, reduced: boolean, showDot: boolean) {
    sound.replaceChildren(icon(mute ? VolumeX : Volume2, 17), mute ? 'Unmute' : 'Mute');
    motion.replaceChildren(icon(Waves, 17), reduced ? 'Full motion' : 'Less motion');
    crosshair.replaceChildren(icon(Crosshair, 17), showDot ? 'Hide crosshair' : 'Show crosshair');
    dot.hidden = !showDot;
    el.classList.toggle('sw-no-dot', !showDot);
  }
  function menu(p: Runner, best: number, pb: boolean, ready: boolean) {
    face.hidden = true;
    pick(layout);
    overlay.hidden = false;
    caption.textContent = p.finished ? format(p.time) : ready ? 'Course settings' : 'Paused';
    tag.replaceChildren(
      icon(p.finished ? Flag : Pause, 17),
      (p.finished ? (pb ? 'New best' : 'At the sea') : 'Spillway') + ' · Seed ' + seed,
    );
    const falls = p.falls + (p.falls === 1 ? ' fall' : ' falls');
    const result = best ? 'Best ' + format(best) : Math.ceil(finish) + ' m to the sea';
    summary.textContent = destinations[finale] + ' · ' + result + (ready ? '' : '  ·  ' + falls);
    resume.hidden = p.finished;
    retry.hidden = !touch || ready || p.finished || p.gate === 0;
    restart.hidden = ready;
    resume.replaceChildren(icon(Play, 17), ready ? 'Start descent' : 'Resume');
    restart.className = 'sw-button ' + (p.finished ? 'sw-go' : 'sw-secondary');
    restart.replaceChildren(icon(RotateCcw, 17), p.finished ? 'Run again' : 'Restart');
    seedInput.value = String(seed);
    seedInput.setCustomValidity('');
    help.open = false;
    overlay.scrollTop = 0;
    (p.finished ? restart : resume).focus({ preventScroll: true });
  }
  function play(ready: boolean) {
    if (ready) playing.replaceChildren();
    face.hidden = false;
    overlay.hidden = true;
    picker.hidden = launch.hidden = !ready;
    mobile.hidden = !touch || ready;
  }
  let priorHint = '';
  let splitTime = 0;
  function checkpoint(time: number) {
    splitTime = time + 0.9;
  }
  let surveyed = -1,
    lastLayout: Layout = layout;
  let jumps: ReturnType<typeof neighbourhood> = [];
  function hintFor(p: Runner, note: string) {
    if (p.falling) return 'Missed the landing';
    const jumpKey = touch ? 'Jump' : 'Space',
      slideKey = touch ? 'Slide' : 'Shift';
    if (p.wallRunning) return jumpKey + ' to kick · ' + slideKey + ' to drop';
    if (p.mantling) return 'Climbing';
    if (surveyed !== seed || layout !== lastLayout) {
      lastLayout = layout;
      surveyed = seed;
      jumps = neighbourhood().filter((roof) => roof.jump);
    }
    const road = track(p.d);
    const offset = Math.abs(p.x - center(road, p.d));
    const along = p.speed > 1 ? p.vd / p.speed : Math.cos(p.yaw);
    const away = offset > road.width / 2 + 0.24 || p.y > height(road, p.d) + 3;
    if (
      p.blocked ||
      (!away && along > 0.38 && !p.sliding && shutters.some((d) => p.d > d - 11 && p.d < d - 0.1))
    ) {
      return touch ? 'Hold Slide' : 'Hold Shift to slide';
    }
    if (
      p.ledge ||
      (p.grounded &&
        !away &&
        along > 0.38 &&
        hurdles.some(
          (h) => p.d > h.start - 10 && p.d < h.start && Math.abs(p.x - center(h, h.start)) < h.width / 2 + 0.2,
        ))
    ) {
      return 'Push into the ledge and hold ' + jumpKey;
    }
    if (p.grounded && along > 0.38 && !away) {
      const yard = yards.find(({ first, last }) => p.d >= first.start - 4 && p.d < last.start);
      if (yard) {
        const { first, side, portal, reach, halfLane } = yard;
        const v = p.d - first.start,
          u = (p.x - first.x) * side;
        if (v < portal - 0.2 && v > portal - 6) {
          if (u >= reach - halfLane) return jumpKey + ' to vault';
          if (u < -0.55) return jumpKey + ' to jump onto the loading dock';
          if (!p.sliding && u < 5.6) return 'Slide under the shutter or jump beside it';
        }
        if (v < portal - 6 && Math.abs(p.yaw) < 0.8)
          return side < 0
            ? 'Alley left · Delivery bay ahead · Dock right'
            : 'Dock left · Delivery bay ahead · Alley right';
        if (p.d > first.end - 5) return jumpKey + ' to cross the gap';
      }
    }
    if (p.started && p.grounded && along > 0.38) {
      const fork = forks.find((f) => p.d > f.entry.start - 2 && p.d < f.run.start);
      if (fork)
        return fork.side > 0 ? 'Jump the roofs left · Slide right' : 'Slide left · Jump the roofs right';
      const station = stations.find((z) => p.d > z.ramp.start - 4 && p.d < z.ramp.start + 4.7);
      if (station) return station.side > 0 ? 'High line left · Tunnel ahead' : 'Tunnel ahead · High line right';
      if (
        forks.some((f) =>
          f.shortcut
            .slice(0, 2)
            .some((s) => p.d > s.end - 6 && p.d < s.end && Math.abs(p.x - center(s, p.d)) < s.width / 2),
        )
      )
        return jumpKey + ' to cross the gap';
    }
    if (hasIntake) {
      if (p.d < 12 && p.started) return 'Hug the tree or take the outer roofs';
      if (away && p.grounded && p.d >= 35 && p.d < 42 && along > 0.38) return 'Stay wide or cut across here';
    }
    if (p.grounded && away && along > 0.38) {
      const roof = jumps.find((t) => {
        const u = p.d - t.d;
        return (
          u > Math.max(0, t.depth - (t.transfer ? 17 : 8)) &&
          u < t.depth &&
          Math.abs(p.x - t.x - u * t.dx) < t.width * 0.5 &&
          Math.abs(p.y - t.y - u * t.dy) < 0.38
        );
      });
      if (roof?.transfer)
        return p.speed < 10.5
          ? 'Long jump · Build speed or cut inside'
          : p.sliding
            ? 'Release ' + slideKey + ' and jump at the edge'
            : 'Jump from the outer edge';
      if (roof) return jumpKey + ' to cross the gap';
    }
    if (p.grounded && !away && along > 0.38) {
      const wall = walls.find((w) => p.d > w.lip - 21 && p.d < w.lip + 0.3);
      if (wall) {
        const near = (p.x - wall.x) * wall.side;
        if (near < 2) return 'Hold ' + jumpKey + ' at the edge to wall-run';
        if (near > 5.6) return jumpKey + ' to hop to the lower roof';
        return wall.side > 0
          ? 'Wall kick on the left · Two jumps on the right'
          : 'Two jumps on the left · Wall kick on the right';
      }
      if (slabs.some((s) => s.step && p.d >= s.start - 0.3 && p.d <= s.end + 0.3))
        return jumpKey + ' to jump again';
      if ((p.d < 90 || p.falls > 0) && lips.some((s) => p.d > s.end - 10 && p.d < s.end + 0.3)) {
        return touch ? 'Jump at the stripe' : 'Space · Jump at the stripe';
      }
    }
    return !p.started && !touch ? 'W to run' : note;
  }
  function draw(p: Runner, note: string, ready: boolean) {
    time.textContent = format(p.time);
    readout.textContent = String(Math.round(p.speed * 3.6));
    speedBar.style.setProperty('--rebound', String(p.rebound));
    boost.hidden = !p.boost;
    speedBar.style.setProperty('--amount', Math.max(0.04, p.boost || Math.min(1, p.speed / tune.max)) * 100 + '%');
    remain.textContent = String(Math.max(0, Math.ceil(finish - p.d)));
    progress.style.transform = 'scaleX(' + clamp(p.d / finish, 0, 1) + ')';
    if (splitTime) {
      const text = p.gate && p.time < splitTime ? 'Checkpoint' : '';
      if (passed.textContent !== text) passed.textContent = text;
      if (!text) splitTime = 0;
    }
    shade.style.opacity = p.falling ? '1' : '0';
    dot.classList.toggle('sw-ready', p.wallRunning || p.ledge);
    const hint = ready ? '' : hintFor(p, note);
    if (hint !== priorHint) {
      prompt.textContent = priorHint = hint;
    }
  }
  return {
    pause,
    start,
    slide,
    jump,
    stick,
    playing,
    song,
    nextSong,
    gain,
    level,
    sound,
    motion,
    restart,
    retry,
    resume,
    toggles,
    crosshair,
    editSeed,
    selectedLayout: () => selected,
    seedInput,
    roll,
    shuffle,
    form,
    load,
    course,
    loading,
    menu,
    play,
    draw,
    checkpoint,
  };
}
