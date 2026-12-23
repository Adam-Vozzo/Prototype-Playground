import { ArrowLeft, ArrowRight, Download, Map as MapIcon, Pause, RotateCcw, Undo2, Volume2, VolumeX, X, type IconNode } from 'lucide';
import { WebGLRenderer, LinearSRGBColorSpace } from 'three';
import { h, useStyles } from '../../lib/dom';
import { setBusy } from '../../lib/feedback';
import { hapticTick } from '../../lib/haptics';
import { icon, setIcon } from '../../lib/icon';
import type { MountFn } from '../../types';
import jostUrl from './assets/jost.woff2?url';
import { createDeep } from './deep';
import { createDrawing } from './drawing';
import { createHints } from './hints';
import { lineFor } from './lines';
import { createLitter } from './litter';
import { U } from './materials';
import { momentById, MOMENTS } from './moments';
import { PLACES } from './places';
import { createPacer } from './pacer';
import { createPlayer, EYE } from './player';
import { fresh, load, prefs, START, store, wipe, type Save } from './save';
import { createSound } from './sound';
import { createColossus } from './colossus';
import { createStatues } from './statues';
import css from './style.css?inline';
import { clamp, clock as sunClock, DAY_NAMES, hourOf, partOfDay, ROUND, smooth, wordClock, type Day } from './time';
import { createWalkers } from './walkers';
import { WILDS } from './wilds';
import { createWorld, type World } from './world';

const ALL = [...PLACES, ...WILDS];
type View = 'loading' | 'title' | 'walk' | 'menu' | 'map' | 'end';
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export const mount: MountFn = async (root, { signal }) => {
  useStyles(css, signal);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const coarse = matchMedia('(pointer: coarse)').matches;
  const query = new URLSearchParams(location.search || location.hash.split('?')[1] || '');
  const debug = query.has('debug');
  const manual = debug && query.has('manual');

  const font = new FontFace('Jost', `url(${jostUrl})`, { weight: '100 900' });
  document.fonts.add(font);
  signal.addEventListener('abort', () => document.fonts.delete(font), { once: true });

  // ---------------------------------------------------------------- page
  const button = (label: string, node: IconNode | null, kind: string, onclick: () => void) => {
    const b = h('button', { type: 'button', class: `nn-btn ${kind}` }, h('span', {}, label));
    if (node) b.prepend(icon(node, kind.includes('nn-primary') ? 20 : 18));
    b.addEventListener('click', onclick, { signal });
    return b;
  };
  const canvas = h('canvas', { class: 'nn-canvas', tabindex: '0', 'aria-label': 'The world. Use W A S D or arrow keys to walk and the mouse to look.' });
  const knob = h('i');
  const stick = h('div', { class: 'nn-stick', 'aria-hidden': 'true' }, knob);
  const veil = h('div', { class: 'nn-veil', 'aria-hidden': 'true' });

  const clockHour = h('b');
  const clockDay = h('span');
  const clock = h('div', { class: 'nn-clock' }, clockHour, clockDay);
  const mapBtn = button('Map', MapIcon, 'nn-chip', () => show('map'));
  const menuBtn = button('Pause', Pause, 'nn-chip', () => show('menu'));
  const corner = h('div', { class: 'nn-corner' }, mapBtn, menuBtn);
  const card = h('div', { class: 'nn-card', role: 'status', 'aria-live': 'polite' });
  const say = h('p', { class: 'nn-say', role: 'status', 'aria-live': 'polite' });
  const hint = h('p', { class: 'nn-hint', role: 'status' });
  const hud = h('div', { class: 'nn-hud', hidden: true }, clock, corner, card, h('div', { class: 'nn-low' }, say, hint));

  const loadText = h('p', { role: 'status' }, 'Setting the sun in place…');
  const loading = h('div', { class: 'nn-loading' }, loadText, h('div', { class: 'nn-bar', 'aria-hidden': 'true' }, h('i')));
  const goBtn = button('Start walking', ArrowRight, 'nn-primary', () => begin());
  const overBtn = button('Start over', RotateCcw, 'nn-quiet', () => startOver());
  const undoBtn = button('Undo starting over', Undo2, 'nn-quiet', () => void bringBack());
  const keysLine = h('p', { class: 'nn-keys' }, coarse ? 'Left thumb walks, right thumb looks. Push the left one further to run.' : 'WASD or arrows to walk, mouse to look, Shift to run.');
  const progress = h('p', { class: 'nn-progress' });
  const pitch = h('p', { class: 'nn-pitch' });
  const title = h('section', { class: 'nn-title', 'aria-label': 'Noon Is a Place', hidden: true },
    h('h1', {}, 'Noon Is ', h('br'), 'a Place'),
    pitch,
    h('div', { class: 'nn-row' }, goBtn, overBtn, undoBtn), progress, keysLine);

  const soundBtn = button('Sound', Volume2, 'nn-toggle', () => setSound(!soundOn));
  const look = h('input', { type: 'range', min: '0.4', max: '2', step: '0.1', id: 'nn-look' });
  const resumeBtn = button('Keep walking', ArrowRight, 'nn-primary', () => show('walk'));
  const menu = h('section', { class: 'nn-panel nn-menu', role: 'dialog', 'aria-label': 'Paused', hidden: true },
    h('h2', {}, 'Paused'), resumeBtn, button('Open the map', MapIcon, '', () => show('map')), soundBtn,
    h('label', { class: 'nn-slide', for: 'nn-look' }, h('span', {}, 'Look speed'), look),
    button('Start over', RotateCcw, 'nn-quiet', () => startOver()),
    h('a', { class: 'nn-btn nn-quiet', href: '#/' }, icon(ArrowLeft, 18), h('span', {}, 'Back to the library')),
    h('p', { class: 'nn-keys' }, coarse ? 'Left thumb walks, right thumb looks.' : 'WASD or arrows walk. Mouse looks. Shift runs. M opens the map. Esc lets go of the mouse.'));

  const sound = createSound(signal);
  const drawing = createDrawing(signal, (id) => goTo(id));
  const hints = createHints(signal);
  drawing.el.append(hints.el);
  const closeMap = button('Close', X, 'nn-chip', () => show('walk'));
  const mapPanel = h('section', { class: 'nn-panel nn-map', role: 'dialog', 'aria-label': 'Map', hidden: true }, h('header', {}, h('h2', {}, 'Where you have been'), closeMap), drawing.el);

  const endText = h('div', { class: 'nn-endtext' });
  const keepBtn = button('Keep the drawing', Download, 'nn-primary', () => void keep());
  const end = h('section', { class: 'nn-panel nn-end', 'aria-label': 'The end', hidden: true }, endText, h('div', { class: 'nn-row' }, keepBtn, button('Go back to today', ArrowRight, '', () => backToToday())));

  const ui = h('div', { class: 'nn' }, canvas, stick, hud, veil, title, menu, mapPanel, end, loading);
  root.append(ui);

  // ---------------------------------------------------------------- state
  let view: View = 'loading';
  let save: Save = load() ?? fresh();
  let soundOn = prefs.get('sound', true);
  let sensitivity = prefs.get('look', 1);
  look.value = String(sensitivity);
  look.addEventListener('input', () => {
    sensitivity = Number(look.value);
    prefs.set('look', sensitivity);
  }, { signal });

  await Promise.race([font.load().catch(() => {}), new Promise((r) => setTimeout(r, 2500))]);
  if (signal.aborted) return;

  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: debug });
  } catch {
    loadText.textContent = 'This world needs WebGL 2, which this browser could not start. Try another browser, or turn on hardware acceleration.';
    loading.classList.add('is-error');
    return;
  }
  renderer.outputColorSpace = LinearSRGBColorSpace; // the shaders write sRGB themselves
  U.uCalm.value = calm ? 1 : 0;

  const player = createPlayer({
    surface: canvas, signal, stick, knob, sensitivity: () => sensitivity, blocked: () => view !== 'walk',
    onLock(locked) {
      ui.classList.toggle('is-locked', locked);
      // The browser may grant the mouse after a panel has opened.
      if (locked && view !== 'walk') document.exitPointerLock();
      // Esc, or switching away, lets go of the mouse: treat that as a pause.
      if (!locked && view === 'walk') show('menu');
    },
  });
  let world: World = make();
  /** Falls off the edge of tomorrow since the page opened. */
  let fallen = 0;
  function make(): World {
    const w = createWorld({
      places: ALL, save, shadowSize: coarse ? 1024 : 2048, detail: coarse ? 64 : 80,
      events: {
        sound: (n, x, y, z, g, p) => sound.play(n, x, y, z, g, p),
        say: (t) => caption(t),
        moment(id, orb) {
          const m = momentById.get(id)!;
          save.found.push({ id, at: save.metres, x: orb.pos.x, y: orb.pos.y + 46, z: orb.pos.z });
          world.showSuns();
          world.stale();
          world.figure.grow(id);
          sound.moment(id);
          hapticTick();
          showCard(m.name, m.line, `${save.found.length} of ${MOMENTS.length} moments. This one is ${wordClock(world.hour)}.`, 8);
          if (save.found.length === 1) setTimeout(() => !signal.aborted && caption(id === 'midnight' || id === 'voice' ? 'You have changed a little. Look at your shadow, when you have one.' : 'You have changed a little. Look at your shadow.', 6), 6500);
          store(save);
        },
        arrive(spec, day) {
          // Two doors, one place: it says its name once a day.
          const told = ALL.some((p) => p.id !== spec.id && p.name === spec.name && save.seen.includes(`${day}:${p.id}`));
          if (view === 'walk' && !told) showCard(spec.name, lineFor(spec.id, spec.line, day), '', 4.5);
          store(save);
        },
        finish: () => show('end'),
        travel(x, z, yaw) {
          player.put(x, z, yaw);
          breakWalk = true;
          sound.play('chime', x, 2, z);
        },
      },
    });
    w.onCaught = () => {
      if (w.day === 2) fallen++;
      veil.className = 'nn-veil is-caught';
      sound.play('fall', player.x, player.y, player.z);
      setTimeout(() => (veil.className = 'nn-veil'), 620);
    };
    w.figure.reset(save.found.map((f) => f.id));
    for (const seg of save.walks[1]) for (let i = 2; i < seg.length; i += 2) w.land.tread(seg[i - 2], seg[i - 1], seg[i], seg[i + 1]);
    for (const s of save.seen) {
      const p = s.startsWith('1:') && ALL.find((q) => q.id === s.slice(2));
      if (p) w.land.keep(p.x, p.z, p.r);
    }
    w.land.flush();
    w.showSuns();
    return w;
  }

  let walkers = createWalkers(world), deep = createDeep(world), litter = createLitter(world), statues = createStatues(world), colossus = createColossus(world);

  // ---------------------------------------------------------------- words
  let cardTimer = 0, sayTimer = 0;
  function showCard(name: string, line: string, small: string, seconds: number) {
    card.replaceChildren(h('b', {}, name), line ? h('span', {}, line) : '', small ? h('small', {}, small) : '');
    card.classList.remove('is-on');
    void card.offsetWidth;
    card.classList.add('is-on');
    cardTimer = seconds;
  }
  function caption(t: string, seconds = 5) {
    say.textContent = t;
    say.classList.add('is-on');
    sayTimer = seconds;
  }

  // ---------------------------------------------------------------- views
  const panels: Record<View, HTMLElement | null> = { loading, title, walk: hud, menu, map: mapPanel, end };
  function show(v: View) {
    if (view === v) return;
    view = v;
    for (const [k, el] of Object.entries(panels)) if (el) el.hidden = k !== v && !(el === hud && (v === 'menu' || v === 'map'));
    hud.inert = v !== 'walk';
    ui.dataset.view = v;
    // Out in the world there is only the world. Pause has its own way back to the library.
    ui.toggleAttribute('data-bare', v === 'walk' || v === 'menu' || v === 'map');
    if (v !== 'walk' && document.pointerLockElement) document.exitPointerLock();
    sound.setPaused(v === 'menu' || v === 'title');
    if (v === 'map') hints.update(save);
    if (v === 'map') drawing.draw(save, { day: world.day, x: player.x, z: player.z, yaw: player.yaw });
    if (v === 'end') ending();
    if (v === 'walk') {
      canvas.focus({ preventScroll: true });
      if (matchMedia('(pointer: fine)').matches && navigator.userActivation?.isActive) void (canvas.requestPointerLock?.() as unknown as Promise<void> | undefined)?.catch?.(() => {});
    }
    if (v === 'menu') resumeBtn.focus({ preventScroll: true });
    if (v === 'map') closeMap.focus({ preventScroll: true });
    if (v !== 'walk') remember();
  }
  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.code === 'Escape' && (view === 'menu' || view === 'map')) show('walk');
    else if (e.code === 'Escape' && view === 'walk' && !document.pointerLockElement) show('menu');
    else if (e.code === 'KeyM' && view === 'walk') show('map');
    else if (e.code === 'KeyM' && view === 'map') show('walk');
    else if (e.code === 'KeyP' && view === 'walk') show('menu');
  }, { signal });

  function setSound(on: boolean) {
    soundOn = on;
    prefs.set('sound', on);
    sound.setOn(on);
    soundBtn.setAttribute('aria-pressed', String(on));
    setIcon(soundBtn, on ? Volume2 : VolumeX);
  }
  setSound(soundOn);

  function begin() {
    sound.start();
    sound.setOn(soundOn);
    show('walk');
    if (save.metres && old) prefs.set('old', (old = null));
    if (!save.metres) {
      hint.textContent = coarse ? 'Left thumb walks. Right thumb looks.' : 'W A S D to walk. Click, then move the mouse to look. Shift to run.';
      hint.classList.add('is-on');
    }
  }
  /** The walk before the last "Start over", until the new one is under way. */
  let old = prefs.get<Save | null>('old', null);
  function startOver() {
    old = save.metres ? save : old;
    prefs.set('old', old);
    wipe();
    return reopen(fresh());
  }
  function bringBack() {
    if (!old) return;
    const back = old;
    old = null;
    prefs.set('old', null);
    store(back);
    return reopen(back);
  }
  async function reopen(next: Save) {
    save = next;
    freed = save.found.length === MOMENTS.length ? 40 : 0;
    sunClock.shift = save.shift ?? 0;
    for (const x of [walkers, litter, statues, colossus]) x.dispose();
    world.dispose();
    show('loading');
    world = make();
    walkers = createWalkers(world);
    deep = createDeep(world);
    litter = createLitter(world);
    statues = createStatues(world);
    colossus = createColossus(world);
    breakWalk = true;
    last = null;
    await arriveAt(save.day, save.x, save.z, save.yaw);
    titleState();
    show('title');
  }
  function titleState() {
    const n = save.found.length;
    pitch.textContent = n < MOMENTS.length ? 'The sun here never moves. You do. Walk east and it gets later.' : 'You put the day back together, and the sun has started to move.';
    goBtn.querySelector('span')!.textContent = save.metres ? 'Keep walking' : 'Start walking';
    overBtn.hidden = !save.metres;
    undoBtn.hidden = !old || save.metres > 0;
    progress.hidden = !save.metres;
    progress.textContent = `${cap(wordClock(hourOf(save.x)))}, ${DAY_NAMES[save.day]}. ${n} of ${MOMENTS.length} moments, ${(save.metres / 1000).toFixed(1)} km walked.`;
  }
  async function goTo(id: string) {
    const f = save.found.find((q) => q.id === id);
    const spec = PLACES.find((p) => p.id === id);
    if (!f || !spec) return;
    const m = momentById.get(id)!;
    const day: Day = m.day === 'any' ? 1 : m.day;
    veil.className = 'nn-veil is-dark';
    show('walk');
    await new Promise((r) => setTimeout(r, 380));
    breakWalk = true;
    await arriveAt(day, clamp(spec.x - spec.r * 0.75, 4, ROUND - 4), spec.z + spec.r * 0.3, -Math.PI / 2);
    veil.className = 'nn-veil';
  }
  function pump() {
    if (dead || !world.busy()) return;
    world.update(player, 0.001, time);
    setTimeout(pump, 0);
  }
  async function arriveAt(day: Day, x: number, z: number, yaw: number) {
    player.put(x, z, yaw);
    const done = world.enter(day, x, z);
    // Behind the loading screen no frames are drawn, so build without waiting for them.
    if (view === 'loading') {
      player.y = 0;
      pump();
    }
    await done;
    if (view === 'loading' && !manual) await Promise.race([world.warm(renderer), new Promise((r) => setTimeout(r, 6000))]);
    player.y = NaN;
  }
  function ending() {
    save.ended = true;
    store(save);
    const km = (save.metres / 1000).toFixed(1), n = save.found.length;
    endText.replaceChildren(
      h('h2', {}, 'The day after'),
      h('p', {}, `You walked ${km} km through three days and found ${n} of ${MOMENTS.length} moments. ${Math.round(world.land.share() * 100)}% of tomorrow exists because you went there today.`),
      ...(n < MOMENTS.length ? [h('p', {}, 'Each empty circle still has something in it.')] : []),
    );
    end.prepend(drawing.el);
    drawing.draw(save, { day: 3, x: player.x, z: player.z, yaw: player.yaw });
  }
  async function keep() {
    setBusy(keepBtn, true);
    try {
      const url = URL.createObjectURL(await drawing.png(save));
      h('a', { href: url, download: 'noon-is-a-place.png' }).click();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    } finally {
      setBusy(keepBtn, false);
    }
  }
  async function backToToday() {
    mapPanel.append(drawing.el);
    show('loading');
    breakWalk = true;
    await arriveAt(1, START.x, START.z, START.yaw);
    show('walk');
  }

  // ---------------------------------------------------------------- memory
  let last: { x: number; z: number } | null = null;
  let breakWalk = true;
  let sinceStore = 0;
  function remember() {
    save.day = world.day;
    save.x = player.x;
    save.z = player.z;
    save.yaw = player.yaw;
    store(save);
  }
  function record(dt: number) {
    if (player.on === 'air' || player.caught) return;
    if (!last || breakWalk) {
      last = { x: player.x, z: player.z };
      save.walks[world.day].push([Math.round(last.x), Math.round(last.z)]);
      breakWalk = false;
    }
    const d = Math.hypot(player.x - last.x, player.z - last.z);
    if (d > 4) {
      const seg = save.walks[world.day][save.walks[world.day].length - 1];
      const x = Math.round(player.x), z = Math.round(player.z);
      if (world.day === 1) world.land.tread(seg[seg.length - 2], seg[seg.length - 1], x, z);
      seg.push(x, z);
      save.metres += d;
      last = { x: player.x, z: player.z };
    }
    sinceStore += dt;
    if (sinceStore > 8) {
      sinceStore = 0;
      remember();
    }
  }
  document.addEventListener('visibilitychange', () => document.hidden && view === 'walk' && remember(), { signal });

  function crossings() {
    const east = player.x >= ROUND, west = player.x < 0;
    if (!east && !west) return;
    const from = world.day;
    if (east && from === 3) return;
    player.x += east ? -ROUND : ROUND;
    breakWalk = true;
    if (west && from === 0) {
      caption('There is no day before this one.');
      return;
    }
    const to = (from + (east ? 1 : -1)) as Day;
    save.far = Math.max(save.far, to) as Day;
    void world.enter(to, player.x, player.z).then(() => !dead && !manual && world.warm(renderer));
    sound.cross(to);
    // A moment found on the line keeps its card: the clock already says which day it is.
    if (!(cardTimer > 1 && card.querySelector('small'))) showCard(cap(DAY_NAMES[to]), '', '', 4);
  }

  /** Said once each, the first time they are true. */
  function tips() {
    const once = (id: string, text: string, seconds = 6) => {
      if (save.flags.includes(`tip:${id}`) || sayTimer > 0) return;
      save.flags.push(`tip:${id}`);
      caption(text, seconds);
    };
    const { x, z } = player;
    if (world.day === 1 && Math.abs(x - START.x) > 90 && save.metres > 60) once('sun', x > START.x ? 'Later here. The sun has not moved. You have.' : 'Earlier here. The sun has not moved. You have.');
    if (player.on === 'shadow') once('shadow', 'It holds.', 4);
    if (U.uHigh.value > 0.9 && Math.cos(player.yaw) > 0.3) once('high', 'That is today. The pale part is where you have been.', 9);
    if (colossus.seen) once('other', 'That one is wearing your shadow.');
    if (world.day < 2 && Math.abs(z) > 398 && player.on !== 'solid' && player.on !== 'air') once('edge', 'A day is only this wide.', 5);
    if (world.day === 0 && x < 2330) once('sea', 'Yesterday was the sea. It will carry you.');
    if (world.day === 2 && x > 40 && x < 400) {
      const f = player.yaw, ax = x - Math.sin(f) * 14, az = z - Math.cos(f) * 14;
      if (world.land.kept(ax, az) < 0.5) once('gap', 'Nothing here. You never came this way today.', 7);
      else if (x > 90) once('kept', 'All of this is here because you walked it today.', 7);
    }
    if (world.day === 2 && fallen > 1) once('cross', 'Go back to today and walk across there. Then tomorrow will have it.', 9);
  }

  // ---------------------------------------------------------------- frame
  let scale = 1;
  const pace = createPacer();
  function resize() {
    const w = root.clientWidth, hgt = root.clientHeight;
    if (!w || !hgt) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, coarse ? 2 : 1.75) * scale);
    renderer.setSize(w, hgt, false);
    world.camera.aspect = w / hgt;
    world.camera.fov = w / hgt < 0.8 ? 80 : w / hgt < 1.2 ? 72 : 64;
    world.camera.updateProjectionMatrix();
  }
  let ready = false;
  const watcher = new ResizeObserver(() => {
    resize();
    // Resizing wipes the canvas: paint again before the browser shows it.
    if (ready && view !== 'loading') world.render(renderer);
  });
  watcher.observe(root);

  let lastWords = '', bob = 0;
  function interfaceTick(dt: number) {
    const w = world.day === 3 ? 'no time at all' : wordClock(world.hour);
    const line = `${w}|${world.day}|${partOfDay(world.hour)}`;
    if (line !== lastWords) {
      lastWords = line;
      clockHour.textContent = cap(w);
      clockDay.textContent = world.day === 3 ? cap(DAY_NAMES[3]) : `${cap(DAY_NAMES[world.day])}${partOfDay(world.hour) ? `, ${partOfDay(world.hour)}` : ''}`;
      ui.classList.toggle('is-dim', world.day < 3 && (world.hour < 5.6 || world.hour > 17.9));
      ui.classList.toggle('is-night', world.day < 3 && (world.hour < 4.9 || world.hour > 19));
    }
    if (cardTimer > 0 && (cardTimer -= dt) <= 0) card.classList.remove('is-on');
    if (sayTimer > 0 && (sayTimer -= dt) <= 0) say.classList.remove('is-on');
    if (save.metres > 25) hint.classList.remove('is-on');
  }

  let time = 0, prev = 0, dead = false;
  /**
   * With all thirteen moments back in the day, nothing holds the sun any more. It
   * goes at walking pace, so walking west keeps the light as it is.
   */
  const PACE = 0.07;
  let freed = save.found.length === MOMENTS.length ? 40 : 0;
  function runClock(dt: number) {
    if (save.found.length < MOMENTS.length) freed = sunClock.shift = 0;
    else if (dt && world.day !== 3) {
      const was = freed;
      freed += dt;
      save.shift = (save.shift ?? 0) + dt * PACE * smooth(11, 26, freed);
      if (was < 11 && freed >= 11) {
        sound.play('chord', player.x, player.y + 40, player.z);
        showCard('The whole day', 'Nothing is missing from it now. Stand still, and watch the sun.', '', 11);
      }
      if (freed > 48 && world.day === 1 && !save.flags.includes('tip:keep') && sayTimer <= 0) {
        save.flags.push('tip:keep');
        caption('Walk west, and you can keep this light.', 8);
      }
      if (freed > 85 && world.day === 1 && !save.flags.includes('tip:three') && sayTimer <= 0) {
        save.flags.push('tip:three');
        caption('Be near Loose Parts, soon after three.', 9);
      }
    }
    sunClock.shift = save.shift ? save.shift % 24 || 1e-4 : 0;
  }
  function step(dt: number) {
    time += dt;
    const walking = view === 'walk';
    if (walking) {
      player.update(dt, world);
      crossings();
      record(dt);
      tips();
    } else player.settle(world);
    runClock(walking ? dt : 0);
    const dHour = hourOf(player.x) - world.hour;
    world.update(player, dt, time);
    player.settle(world); // a door may just have put you somewhere else
    walkers.update(save, dt, time, player.x, player.z);
    deep.update(player.x);
    litter.update(player.x, player.z);
    statues.update(save);
    colossus.update(save, player, dt);
    const cam = world.camera;
    bob += dt * player.pace * 7.4;
    const lift = calm ? 0 : Math.sin(bob) * 0.028 * Math.min(1, player.pace);
    cam.position.set(player.x, player.y + EYE + lift, player.z);
    cam.rotation.set(player.pitch, player.yaw, 0);
    interfaceTick(dt);
    sound.update({
      hour: world.hour, dHour: Math.abs(dHour) > 12 ? 0 : dHour, day: world.day, x: player.x, y: player.y, z: player.z, yaw: player.yaw, pace: walking ? player.pace : 0, on: player.on, dt, time,
      found: save.found.map((f) => f.id), flags: save.flags,
      orbs: world.orbs().filter((o) => !o.found && o.visible).map((o) => ({ x: o.pos.x, y: o.pos.y, z: o.pos.z, heat: o.heat, moment: momentById.has(o.id) })),
    });
  }
  function frame(now: number) {
    if (dead) return;
    requestAnimationFrame(frame);
    const raw = (now - prev) / 1000;
    prev = now;
    if (document.hidden || view === 'loading' || manual) return;
    const dt = Math.min(0.05, Math.max(0.001, raw));
    step(dt);
    world.render(renderer);
    if (view === 'walk' && !debug) {
      const want = pace(raw);
      if (want) {
        scale = want;
        resize();
      }
    }
  }

  // ---------------------------------------------------------------- go
  resize();
  sunClock.shift = save.shift ?? 0;
  const booted = arriveAt(save.day, save.x, save.z, save.yaw);
  const tidy = () => {
    dead = true;
    watcher.disconnect();
    world.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  };
  // Leaving while it loads stops the building, so do not wait for it to finish.
  await Promise.race([booted, new Promise<void>((r) => signal.addEventListener('abort', () => r(), { once: true }))]);
  if (signal.aborted) return tidy;
  step(1 / 60);
  world.render(renderer);
  titleState();
  show('title');
  ready = true;
  if (debug) {
    Object.assign(window, {
      __noon: {
        world, player, renderer, places: ALL, U,
        get save() { return save; },
        get view() { return view; },
        show, begin,
        step(n = 1, dt = 1 / 60) { for (let i = 0; i < n; i++) step(dt); world.render(renderer); },
        /** Step without drawing, for walking the world in tests. */
        tick(n = 1, dt = 1 / 60) { for (let i = 0; i < n; i++) step(dt); },
        async go(day: Day, x: number, z: number, yaw = 0, pitch = 0) {
          breakWalk = true;
          const p = arriveAt(day, x, z, yaw);
          while (world.busy()) world.update(player, 0.001, time);
          await p;
          player.pitch = pitch;
          if (view !== 'walk') show('walk');
          step(1 / 60);
          step(1 / 60);
          world.render(renderer);
        },
      },
    });
  }
  requestAnimationFrame((t) => {
    prev = t;
    requestAnimationFrame(frame);
  });

  return () => {
    remember();
    tidy();
  };
};
