import { ArrowDown, ArrowLeft, ArrowRight, Camera, GraduationCap, House, type IconNode, Pause, Play, RotateCcw, Volume2, VolumeX, X } from 'lucide';
import * as THREE from 'three';
import type { MountFn } from '../../types';
import { h, useStyles } from '../../lib/dom';
import { setBusy } from '../../lib/feedback';
import { hapticTick } from '../../lib/haptics';
import { icon, setIcon } from '../../lib/icon';
import { keepAwake } from '../../lib/sensors';
import boughUrl from './assets/boughs.webp?url';
import normalUrl from './assets/boughs-normal.webp?url';
import riderUrl from './assets/rider.bin?url';
import { CameraError, openCamera, startTracker, type PoseFrame, type Tracker } from './camera';
import { createDirector, type Shot } from './cameras';
import { reached, RUN_END } from './flags';
import learnCss from './learn/style.css?inline';
import { createSchool, type School } from './learn/school';
import { biome, clamp, FINISH, LIPS, smooth } from './mountain';
import { createReader } from './reader';
import { createRide, type Copy, type Ride } from './ride';
import { speedOf, type Input, type SimEvent } from './sim';
import { createSound, type Sound } from './sound';
import css from './style.css?inline';
import { createWorld, type World } from './world';

type View = 'loading' | 'menu' | 'setup' | 'ride' | 'paused' | 'results' | 'learn' | 'error';
type Control = 'body' | 'hands';

const store = {
  get<T>(k: string, d: T): T {
    try {
      const v = localStorage.getItem(`carve:${k}`);
      return v == null ? d : (JSON.parse(v) as T);
    } catch {
      return d;
    }
  },
  set(k: string, v: unknown) {
    try {
      localStorage.setItem(`carve:${k}`, JSON.stringify(v));
    } catch {
      /* private mode */
    }
  },
};
const num = (n: number) => Math.round(n).toLocaleString('en-US');

export const mount: MountFn = (root, { signal }) => {
  useStyles(css + learnCss, signal);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const coarse = matchMedia('(pointer: coarse)').matches;
  const debug = /[?&]debug/.test(location.href);

  // ---------- page ----------
  const button = (label: string, node: IconNode, kind: string, onclick: () => void) => {
    const b = h('button', { type: 'button', class: `cv-btn ${kind}` }, h('span', {}, label));
    b.prepend(icon(node, kind.includes('cv-primary') ? 20 : 18));
    b.addEventListener('click', onclick, { signal });
    return b;
  };
  const canvas = h('canvas', { class: 'cv-canvas', 'aria-label': 'Snowboarding view' });
  const stage = h('div', { class: 'cv-stage' }, canvas);
  const video = h('video', { playsinline: true, muted: true, autoplay: true, 'aria-hidden': 'true' });
  const bones = h('canvas', { class: 'cv-bones', 'aria-hidden': 'true' });
  const cam = h('div', { class: 'cv-cam', hidden: true }, h('div', { class: 'cv-ghost' }, icon(Camera, 40)), video, bones);
  const cards = h('div', { class: 'cv-cards' }, cam, stage);

  const loadText = h('p', { class: 'cv-load-text', role: 'status' }, 'Shaping the mountain…');
  const loadBar = h('i');
  const loading = h('div', { class: 'cv-loading' }, loadText, h('div', { class: 'cv-bar', 'aria-hidden': 'true' }, loadBar));

  const bodyBtn = button('Play with your body', Camera, 'cv-primary', () => {
    guided = false;
    void beginBody();
  });
  const handBtn = button(coarse ? 'Play with touch' : 'Play with keys or mouse', Play, '', () => {
    guided = false;
    startRun('hands');
  });
  const learnBtn = button('Learn to snowboard', GraduationCap, 'cv-learn-btn', () => toLearn());
  const bestLine = h('p', { class: 'cv-best' });
  const menu = h(
    'section', { class: 'cv-menu', 'aria-label': 'Carve', hidden: true },
    h('h1', {}, 'Carve'),
    h('p', { class: 'cv-pitch' }, 'Stand side-on to your camera and lean. The mountain does the rest.'),
    h('div', { class: 'cv-row' }, bodyBtn, handBtn),
    h('div', { class: 'cv-row cv-learn-row' }, learnBtn, h('span', {}, 'Eight short lessons with a coach who watches your shape.')),
    h('p', { class: 'cv-fine' }, 'Camera video is read on this device and never uploaded.'),
    bestLine,
  );

  const say = h('h2', { class: 'cv-say', role: 'status', 'aria-live': 'polite' });
  const hint = h('p', { class: 'cv-hint' });
  const meter = (label: string) => {
    const fill = h('i');
    return { fill, el: h('div', { class: 'cv-meter' }, h('span', {}, label), h('div', { class: 'cv-bar' }, fill)) };
  };
  const mL = meter('Left');
  const mR = meter('Right');
  const mS = meter('Hold still');
  const meters = h('div', { class: 'cv-meters' }, mS.el, mL.el, mR.el);
  const dropBtn = button('Drop in', ArrowDown, 'cv-primary', () => startRun('body'));
  const retryBtn = button('Try again', RotateCcw, 'cv-primary', () => void beginBody());
  const skipBtn = button('Skip setup', ArrowDown, '', () => {
    reader.accept();
    startRun('body');
  });
  const handsInstead = button(coarse ? 'Use touch instead' : 'Use keys or mouse', Play, '', () => startRun('hands'));
  const leaveSetup = button('Back', X, 'cv-quiet', () => leave());
  const setup = h('section', { class: 'cv-setup', 'aria-label': 'Camera setup', hidden: true }, say, hint, meters, h('div', { class: 'cv-row' }, dropBtn, retryBtn, skipBtn, handsInstead, leaveSetup));

  const scoreEl = h('b', {}, '0');
  const chainEl = h('span', { class: 'cv-chain' });
  const pauseBtn = h('button', { type: 'button', class: 'cv-btn cv-pause', 'aria-label': 'Pause' }, icon(Pause, 20));
  pauseBtn.addEventListener('click', () => pause(), { signal });
  const toast = h('div', { class: 'cv-toast', role: 'status', 'aria-live': 'polite' });
  const tip = h('p', { class: 'cv-tip', role: 'status', 'aria-live': 'polite' });
  const line = h('i');
  const callArrow = h('span', { class: 'cv-call-arrow' }, icon(ArrowRight, 40));
  const callText = h('b', {});
  const callWhy = h('span', {});
  const call = h('div', { class: 'cv-call', role: 'status', 'aria-live': 'polite', hidden: true }, callArrow, h('div', {}, callText, callWhy));
  const jumpBtn = h('button', { type: 'button', class: 'cv-jump' }, 'Jump');
  const hud = h('div', { class: 'cv-hud', hidden: true }, h('div', { class: 'cv-score' }, scoreEl, chainEl), h('div', { class: 'cv-line', 'aria-hidden': 'true' }, line), pauseBtn, toast, tip, call, jumpBtn);

  const pauseTitle = h('h2', {}, 'Paused');
  const pauseWhy = h('p', { class: 'cv-hint', role: 'status', 'aria-live': 'polite' });
  const resumeBtn = button('Resume', Play, 'cv-primary', () => resume());
  const againBtn = button('Restart run', RotateCcw, '', () => startRun(control));
  const setupBtn = button('Set up camera again', Camera, '', () => enterSetup());
  const quitBtn = button('Quit to menu', House, '', () => toMenu());
  const soundBtn = button('Sound', Volume2, 'cv-toggle', () => setSound(!soundOn));
  const choice = (value: string, label: string) => {
    const r = h('input', { type: 'radio', name: 'cv-lens', value });
    r.addEventListener('change', () => setFilm(value === 'film'), { signal });
    return { r, el: h('label', {}, r, h('span', {}, label)) };
  };
  const follow = choice('follow', 'Follow');
  const filmy = choice('film', 'Film');
  const lens = h('fieldset', { class: 'cv-seg' }, h('legend', {}, 'Camera'), h('div', {}, follow.el, filmy.el));
  const lensNote = h('p', { class: 'cv-note' });
  const pausePanel = h('section', { class: 'cv-panel', 'aria-label': 'Paused', hidden: true }, pauseTitle, pauseWhy, resumeBtn, lens, lensNote, soundBtn, againBtn, setupBtn, quitBtn);

  const resTitle = h('h2', {});
  const resScore = h('p', { class: 'cv-big' });
  const resList = h('dl', {});
  const resHint = h('p', { class: 'cv-hint' });
  const results = h('section', { class: 'cv-panel cv-results', 'aria-label': 'Run finished', hidden: true }, resTitle, resScore, resList, resHint, h('div', { class: 'cv-row' }, button('Ride again', RotateCcw, 'cv-primary', () => startRun(control)), button('Menu', House, '', () => toMenu())));

  const failText = h('p', {});
  const failed = h('section', { class: 'cv-panel', role: 'alert', hidden: true }, h('h2', {}, 'The mountain could not load'), failText, button('Reload', RotateCcw, 'cv-primary', () => location.reload()));

  const el = h('div', { class: 'cv-root', 'data-view': 'loading' }, cards, loading, menu, setup, hud, pausePanel, results, failed);
  root.append(el);

  // ---------- state ----------
  let view: View = 'loading';
  let control: Control = 'hands';
  let world: World | null = null;
  let ride: Ride | null = null;
  let director: ReturnType<typeof createDirector> | null = null;
  let sound: Sound | null = null;
  let soundOn = store.get('sound', true);
  let film = store.get('film', !calm);
  let stream: MediaStream | null = null;
  let tracker: Tracker | null = null;
  let camOff: AbortController | null = null;
  const reader = createReader();
  const body = reader.body;
  let regular = true;
  let clock = 0;
  let lostFor = 0;
  let backFor = 0;
  let handsWere = false;
  let armed = 0;
  let guided = false; // the slow first run at the end of the lessons
  let school: School | null = null;
  let pausedBy: 'you' | 'lost' = 'you';
  let raf = 0;
  const input: Input = { steer: 0, crouch: 0, pop: 0, grab: 0 };
  const chest = new THREE.Vector3();

  const show = (v: View) => {
    view = v;
    el.dataset.view = v;
    el.dataset.control = control;
    loading.hidden = v !== 'loading';
    menu.hidden = v !== 'menu';
    setup.hidden = v !== 'setup';
    hud.hidden = v !== 'ride';
    pausePanel.hidden = v !== 'paused';
    results.hidden = v !== 'results';
    failed.hidden = v !== 'error';
    if (v !== 'learn') school?.close();
    call.hidden = !guided;
    el.dataset.guided = String(guided);
    cam.hidden = !stream || v === 'menu' || v === 'loading' || v === 'error' || v === 'learn';
    fit();
  };
  const focus = (b: HTMLElement) => b.focus({ preventScroll: true });

  const setSound = (on: boolean) => {
    soundOn = on;
    store.set('sound', on);
    soundBtn.setAttribute('aria-pressed', String(on));
    setIcon(soundBtn, on ? Volume2 : VolumeX);
    sound?.setOn(on && view !== 'paused');
  };
  const setFilm = (on: boolean) => {
    film = on;
    store.set('film', on);
    filmy.r.checked = on;
    follow.r.checked = !on;
    lensNote.textContent = on ? 'Cuts to other angles when the way ahead is clear, and steers around trees for you while it does.' : 'Stays behind you the whole way down.';
    if (!on) director?.set('chase');
  };
  /** Audio can only start from a tap or key press. */
  const wake = () => {
    if (!sound) {
      try {
        sound = createSound(signal);
      } catch {
        return;
      }
    }
    sound.setOn(soundOn);
  };

  // ---------- menu, setup, runs ----------
  const DEMO: [number, number][] = [[1500, 2330], [170, 545], [640, 1330]];
  let reel = 0;
  const DEMO_SHOTS: Shot[] = ['front', 'chase', 'side', 'top', 'chase', 'board', 'front'];
  let demoShot = 0;
  const demo = () => {
    ride?.reset(DEMO[reel][0]);
    if (ride) ride.state.vs = 12;
    demoShot = 0;
    director?.set(DEMO_SHOTS[0], 1);
    director?.snap();
  };
  const closeCamera = () => {
    camOff?.abort();
    camOff = null;
    tracker = null;
    stream?.getTracks().forEach((t) => t.stop());
    stream = null;
    video.srcObject = null;
    cam.hidden = true;
  };
  const toMenu = () => {
    const first = view === 'loading';
    closeCamera();
    control = 'hands';
    guided = false;
    world?.flags.set(false);
    const best = store.get('best', 0);
    bestLine.textContent = best ? `Best run ${num(best)}` : '';
    show('menu');
    sound?.setOn(soundOn);
    demo();
    if (!first) focus(bodyBtn);
  };

  /** Turn on the camera and tracker. Resolves with what went wrong, '' when all is well, or null if it was called off. */
  const connect = async (opened: () => void, lost: (why: string) => void): Promise<string | null> => {
    closeCamera();
    fetched = 0;
    const off = (camOff = new AbortController());
    signal.addEventListener('abort', () => off.abort(), { once: true });
    try {
      const s = await openCamera(video);
      if (off.signal.aborted || signal.aborted) return s.getTracks().forEach((t) => t.stop()), null;
      stream = s;
      s.getVideoTracks()[0].addEventListener('ended', () => {
        if (stream === s) lost('The camera stopped. Another app may have taken it.');
      }, { signal: off.signal });
      opened();
      tracker = await startTracker(video, off.signal, (p) => (fetched = p), onPose);
      return '';
    } catch (e) {
      if (off.signal.aborted || signal.aborted) return null;
      closeCamera();
      return {
        denied: 'Camera access is blocked. Allow it in your browser’s address bar or settings, then try again.',
        missing: 'No camera found. Plug one in and try again.',
        busy: 'The camera did not start. Close other apps that use it, then try again.',
        unsupported: 'This browser cannot open a camera here.',
        tracker: 'Body tracking could not start on this device.',
      }[e instanceof CameraError ? e.reason : 'tracker'];
    }
  };
  const beginBody = async () => {
    wake();
    control = 'body';
    const from = view === 'setup' ? retryBtn : bodyBtn;
    setBusy(from, true);
    const why = await connect(() => {
      trouble = '';
      enterSetup();
    }, (w) => {
      trouble = w;
      enterSetup();
    });
    setBusy(from, false);
    if (!why) return;
    trouble = why;
    enterSetup();
  };
  let trouble = '';
  let fetched = 0;
  const enterSetup = () => {
    control = 'body';
    reader.restart(guided);
    armed = 0;
    show('setup');
    ride?.reset(180);
    if (ride) ride.state.vs = 10;
    director?.set('chase');
    director?.snap();
    sound?.setOn(soundOn);
    said = '';
    narrate();
  };
  let said = '';
  const narrate = () => {
    const tell = (key: string, a: string, b: string) => {
      if (said === key) return;
      said = key;
      say.textContent = a;
      hint.textContent = b;
      const err = key === 'trouble';
      dropBtn.hidden = key !== 'ready';
      retryBtn.hidden = !err;
      skipBtn.hidden = !['find', 'still', 'side', 'lean'].includes(key);
      handsInstead.hidden = key === 'ready' || key === 'lean';
      mS.el.hidden = key !== 'still' && key !== 'side';
      mL.el.hidden = mR.el.hidden = key !== 'lean';
      if (key === 'ready') {
        focus(dropBtn);
        sound?.chime(4);
      } else if (key === 'lean') sound?.chime(2);
      else if (err) focus(retryBtn);
    };
    if (trouble) return tell('trouble', 'Camera trouble', trouble);
    if (!tracker) {
      const p = Math.round(fetched * 100);
      tell('load', 'Getting body tracking ready…', '');
      hint.textContent = p >= 100 ? 'Nearly there. Clear some space to stand.' : `Downloading ${p}% of 17 MB. It is kept for next time.`;
      return;
    }
    if (body.stage === 'find') {
      if (!body.seen) tell('find', 'Step back until I can see you', 'Prop your screen up at about waist height and stand 2 to 3 metres away.');
      else tell('find', 'A little further back', 'I would like to see your feet too.');
      if (body.seen && say.textContent !== 'A little further back') {
        say.textContent = 'A little further back';
        hint.textContent = 'I would like to see your feet too.';
      }
    } else if (body.stage === 'still') {
      if (body.sideways) tell('still', 'Good. Hold still', 'Knees soft, looking at the screen over your shoulder.');
      else tell('side', 'Turn side-on', 'Stand as if a snowboard under you pointed at the screen. Either foot forward.');
      mS.fill.style.transform = `scaleX(${body.still})`;
    } else if (body.stage === 'lean') {
      tell('lean', 'Lean one way, then the other', guided ? 'Press onto your toes, then sit back on your heels, just like the lessons.' : 'Tip over your toes, then your heels. Watch the rider follow.');
      mL.fill.style.transform = `scaleX(${body.leanLeft})`;
      mR.fill.style.transform = `scaleX(${body.leanRight})`;
    } else tell('ready', 'Raise both arms to drop in', 'Lean to steer. Crouch to go faster. Hop to jump, and reach for your board to grab.');
  };

  // ---------- lessons ----------
  const toLearn = () => {
    if (!school) return;
    wake();
    guided = false;
    control = 'hands';
    world!.flags.set(false);
    show('learn');
    school.open();
  };
  /** Back out of camera setup to wherever it was opened from. */
  const leave = () => {
    if (!guided) return toMenu();
    toLearn();
    school!.openRun();
  };
  const FLAG_RUN = 5.6; // metres a second, about the pace of a bicycle in a park
  let flagAt = 0;
  let flagsGot = 0;
  let called = '';
  const coachRun = (dt: number) => {
    const a = ride!.state;
    const flags = world!.flags.list;
    while (flagAt < flags.length && a.s > flags[flagAt].s) {
      const f = flags[flagAt] as (typeof flags)[number] & { got: boolean };
      f.got = reached(f, a.x);
      if (f.got) {
        flagsGot++;
        sound?.chime(flagsGot);
        if (coarse) hapticTick();
      }
      shout(f.got ? 'Got it' : 'Missed it. Next one', 0);
      flagAt++;
    }
    world!.flags.update(dt, flagAt, clock);
    scoreEl.textContent = `${flagsGot}/${flags.length}`;
    chainEl.textContent = 'flags';
    line.style.transform = `scaleX(${clamp(a.s / RUN_END)})`;
    const key = `${flagAt}`;
    if (called !== key) {
      called = key;
      const f = flags[flagAt];
      const way = f?.side > 0 ? 'right' : 'left';
      callText.textContent = !f ? 'Straight on' : f.toe ? 'Toes' : 'Heels';
      callWhy.textContent = !f ? 'Stand tall and roll out' : control === 'body' ? `Lean ${way} to the flag` : `Steer ${way} to the flag`;
      callArrow.hidden = !f;
      if (f) setIcon(callArrow, f.side > 0 ? ArrowRight : ArrowLeft, 40);
      call.classList.toggle('is-toe', !!f?.toe);
      school!.voice.say(callText.textContent);
    }
    if (a.s > RUN_END) {
      const [got, time] = [flagsGot, a.time];
      closeCamera();
      guided = false;
      world!.flags.set(false);
      show('learn');
      school!.ranFlags(got, flags.length, time);
    }
  };

  const startRun = (c: Control) => {
    if (!ride || !director) return;
    wake();
    if (c === 'hands') closeCamera();
    control = c;
    regular = c === 'body' ? body.regular : guided ? school!.regular : true;
    Object.assign(input, { steer: 0, crouch: 0, pop: 0, grab: 0 });
    drag = null;
    keys.clear();
    held = 0;
    runs++;
    tips.clear();
    lostFor = 0;
    cutFor = 0;
    sinceCut = 0;
    shownScore = 0;
    ride.reset(6);
    ride.state.cap = guided ? FLAG_RUN : 0;
    world!.flags.set(guided, regular);
    flagAt = flagsGot = 0;
    called = '';
    director.set('chase');
    director.snap();
    toast.className = 'cv-toast';
    show('ride');
    sound?.whoosh();
    setTip(c === 'body' ? 'Lean to steer' : coarse ? 'Drag left or right to steer' : 'Steer with the arrow keys, or drag');
    if (c === 'hands') canvas.focus({ preventScroll: true });
  };
  const pause = (by: 'you' | 'lost' = 'you') => {
    if (view !== 'ride') return;
    pausedBy = by;
    backFor = 0;
    pauseTitle.textContent = by === 'lost' ? 'I can’t see you' : 'Paused';
    pauseWhy.textContent = by === 'lost' ? 'Step back into view and the run carries on.' : '';
    pauseWhy.hidden = by !== 'lost';
    setupBtn.hidden = control !== 'body';
    show('paused');
    sound?.setOn(false);
    focus(resumeBtn);
  };
  const resume = () => {
    if (view !== 'paused') return;
    lostFor = -1.5; // a moment's grace to get back in frame
    held = 0;
    keys.clear();
    show('ride');
    sound?.setOn(soundOn);
    last = 0;
  };
  const finish = () => {
    const a = ride!.state;
    const best = store.get('best', 0);
    const record = a.score > best;
    if (record) store.set('best', a.score);
    resTitle.textContent = record && best ? 'New best run' : 'Made it down';
    resScore.textContent = num(a.score);
    const m = Math.floor(a.time / 60);
    const rows: [string, string][] = [
      ['Best trick', a.bestTrick ? `${a.bestTrick} (${num(a.bestTrickPoints)})` : 'None yet'],
      ['Linked turns', num(a.turns)],
      ['Longest air', `${a.bestAir.toFixed(1)} s`],
      ['Top speed', `${Math.round(a.topSpeed * 3.6)} km/h`],
      ['Falls', num(a.falls)],
      ['Time', `${m}:${String(Math.floor(a.time % 60)).padStart(2, '0')}`],
    ];
    if (!record && best) rows.unshift(['Best run', num(best)]);
    resList.replaceChildren(...rows.map(([k, v]) => h('div', {}, h('dt', {}, k), h('dd', {}, v))));
    resHint.textContent = control === 'body' ? 'Raise both arms to ride again.' : '';
    resHint.hidden = control !== 'body';
    armed = 0;
    show('results');
    focus(results.querySelector('button')!);
  };

  // ---------- body ----------
  let pending = 0;
  const onPose = (f: PoseFrame) => {
    if (view === 'learn') return school?.onPose(f);
    reader.feed(f.image, f.world, f.w, f.h, f.t);
    if (body.pop) pending = body.pop;
    drawBones(f);
    const up = body.handsUp && !handsWere;
    handsWere = body.handsUp;
    if (!up) return;
    if (view === 'setup' && body.stage === 'ready' && armed > 0.4) startRun('body');
    else if (view === 'results' && armed > 1.2) startRun('body');
    else if (view === 'paused' && pausedBy === 'you') resume();
  };
  const LINKS = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28], [27, 31], [28, 32]];
  const drawBones = (f: PoseFrame) => {
    const c = bones.getContext('2d')!;
    if (bones.width !== f.w || bones.height !== f.h) {
      bones.width = f.w;
      bones.height = f.h;
    }
    c.clearRect(0, 0, f.w, f.h);
    if (view !== 'setup' || !f.image) return;
    c.lineCap = 'round';
    for (const [w, col] of [[7, 'rgba(16,28,42,.75)'], [3.6, body.stage === 'ready' ? '#ffb45c' : '#fff3d6']] as const) {
      c.lineWidth = w;
      c.strokeStyle = col;
      c.beginPath();
      for (const [a, b] of LINKS) {
        const p = f.image[a];
        const q = f.image[b];
        if (!p || !q || Math.min(p.v, q.v) < 0.35) continue;
        c.moveTo(p.x * f.w, p.y * f.h);
        c.lineTo(q.x * f.w, q.y * f.h);
      }
      c.stroke();
    }
  };
  const copy = (): Copy | null => {
    if (control !== 'body' || !body.seen || (view !== 'ride' && view !== 'setup')) return null;
    const to = (v: { x: number; y: number; z: number }) => new THREE.Vector3(v.x, v.y, v.z);
    const sure = clamp((Math.max(body.arms[0].sure, body.arms[1].sure) - 0.3) / 0.4);
    return { arms: [0, 1].map((i) => ({ upper: to(body.arms[i].upper), fore: to(body.arms[i].fore) })) as Copy['arms'], bend: body.bend, tip: body.tip, twist: body.twist, weight: sure * 0.9 };
  };

  // ---------- touch, mouse and keys ----------
  let drag: { id: number; x: number; y: number; dx: number } | null = null;
  const keys = new Set<string>();
  let held = 0; // seconds the jump has been held, 0 when up
  const press = () => {
    if (view !== 'ride' || held) return;
    held = 0.001;
    jumpBtn.classList.add('is-down');
  };
  const release = () => {
    if (!held) return;
    if (!ride?.state.air) {
      pending = clamp(0.3 + held * 1.1, 0.3, 1);
      hapticTick();
    }
    held = 0;
    jumpBtn.classList.remove('is-down');
  };
  canvas.tabIndex = -1;
  canvas.addEventListener('pointerdown', (e) => {
    if (view !== 'ride' || control !== 'hands' || drag) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0 };
    canvas.setPointerCapture(e.pointerId);
  }, { signal });
  canvas.addEventListener('pointermove', (e) => {
    if (drag?.id === e.pointerId) drag.dx = e.clientX - drag.x;
  }, { signal });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture'] as const)
    canvas.addEventListener(t, (e) => {
      if (drag?.id === e.pointerId) drag = null;
    }, { signal });
  jumpBtn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    jumpBtn.setPointerCapture(e.pointerId);
    press();
  }, { signal });
  for (const t of ['pointerup', 'pointercancel'] as const) jumpBtn.addEventListener(t, release, { signal });
  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.code === 'Escape' || e.code === 'KeyP') {
      if (view === 'ride') pause();
      else if (view === 'paused' && !e.repeat) resume();
      else if (view === 'setup' && e.code === 'Escape') leave();
      else if (view === 'learn' && e.code === 'Escape') school?.escape();
      return;
    }
    if (view !== 'ride') return;
    if (/^(Arrow|Key[ADSW]|Space|Shift)/.test(e.code)) {
      if (e.code === 'Space' && document.activeElement === pauseBtn) return;
      e.preventDefault();
      if (e.repeat) return;
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') press();
      else keys.add(e.code);
    }
  }, { signal });
  addEventListener('keyup', (e) => {
    keys.delete(e.code);
    if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') release();
  }, { signal });
  addEventListener('blur', () => keys.clear(), { signal });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
    last = 0;
  }, { signal });

  const readInput = (dt: number) => {
    let steer: number;
    let k = 9;
    if (control === 'body') {
      steer = body.seen ? body.steer : 0;
      k = 16;
      input.crouch = body.crouch;
      input.grab = ride!.state.air ? body.grab : 0;
    } else {
      const left = keys.has('ArrowLeft') || keys.has('KeyA');
      const right = keys.has('ArrowRight') || keys.has('KeyD');
      steer = (right ? 1 : 0) - (left ? 1 : 0);
      k = steer ? 5.5 : 8;
      if (drag) {
        steer = clamp(drag.dx / Math.min(130, canvas.clientWidth * 0.3), -1, 1);
        k = 14;
      }
      const tuck = keys.has('ArrowDown') || keys.has('KeyS') || keys.has('ShiftLeft') || keys.has('ShiftRight');
      if (held) held += dt;
      input.crouch = tuck ? 1 : held && !ride!.state.air ? clamp(held * 3, 0, 0.9) : 0;
      input.grab = held && ride!.state.air ? (steer < -0.2 ? 1 : 2) : 0;
    }
    input.steer += (steer - input.steer) * Math.min(1, dt * k);
    if (pending) {
      input.pop = pending;
      pending = 0;
    }
  };

  // ---------- telling you things ----------
  let runs = 0;
  let toastFor = 0;
  let tipFor = 0;
  const tips = new Set<string>();
  const setTip = (t: string, once = t) => {
    if (guided || runs > 3 || tips.has(once) || ride?.state.done) return;
    tips.add(once);
    tip.textContent = t;
    tip.classList.add('is-on');
    tipFor = 3.6;
  };
  const shout = (name: string, points: number, big = false) => {
    toast.replaceChildren(h('span', {}, name), points ? h('b', {}, `+${num(points)}`) : '');
    toast.className = 'cv-toast';
    void toast.offsetWidth;
    toast.className = `cv-toast is-on${big ? ' is-big' : ''}`;
    toastFor = big ? 1.9 : 1.1;
  };
  let shownScore = 0;
  const react = (events: SimEvent[]) => {
    const live = view === 'ride';
    for (const e of events) {
      if (e.type === 'land') {
        director!.bump(e.impact / 14);
        sound?.land(e.impact / 12);
        if (!live) continue;
        if (e.name) {
          shout(e.name, e.points, e.points > 600);
          if (e.points > 600) sound?.chime(ride!.state.chain);
          if (coarse) hapticTick();
        }
      } else if (e.type === 'jump') sound?.jump(e.power);
      else if (e.type === 'crash') {
        sound?.crash();
        director!.set('chase');
        cutFor = 0;
        if (live) shout('Wipeout', 0);
      } else if (e.type === 'respawn') {
        director!.set('chase');
        director!.snap();
      } else if (!live) continue;
      else if (e.type === 'turn') {
        if (e.chain > 1) sound?.chime(e.chain - 1);
        if (e.chain > 2 && toastFor < 0.3) shout(`${e.chain} linked turns`, e.points);
      } else if (e.type === 'close') shout('Close one', e.points);
      else if (e.type === 'finish') {
        cutFor = 0;
        director!.set('portrait', 1);
        tip.classList.remove('is-on');
        shout('Finish', 0, true);
      }
    }
  };

  // ---------- the director's cuts ----------
  let cutFor = 0;
  let sinceCut = 0;
  let nextCut = 0;
  const CUTS: [Shot, number][] = [['front', 3.4], ['top', 3.0], ['side', 3.2], ['board', 2.3], ['front', 3.2]];
  const cutaways = (dt: number, danger: number) => {
    const a = ride!.state;
    if (!film || guided || a.done || a.tumble > 0) return;
    const d = director!;
    const lip = LIPS.find((l) => l.s > a.s && l.s - a.s < 75);
    if (d.shot === 'chase') {
      sinceCut += dt;
      if (a.air && a.vy > 3.2 && a.airTime > 0.06 && a.airTime < 0.3) {
        d.set(nextCut % 2 ? 'orbit' : 'side');
        cutFor = 9;
      } else if (!a.air && sinceCut > 11 && a.s > 90 && a.s < FINISH - 130 && danger === 0 && !lip && speedOf(a) > 9 && Math.abs(a.edge) > 0.22) {
        const [shot, len] = CUTS[nextCut % CUTS.length];
        // Film the open side of the carve, with the sun raking across.
        d.set(shot, shot === 'front' ? 1 : a.edge > 0 ? -1 : 1); // from the front, look into the sun
        cutFor = len;
        nextCut++;
      }
      return;
    }
    cutFor -= dt;
    const airShot = cutFor > 4;
    if (airShot && !a.air) cutFor = 0.55;
    if (cutFor <= 0 || (!airShot && !a.air && (danger > 0.45 || (lip && lip.s - a.s < 45)))) {
      d.set('chase');
      sinceCut = 0;
      cutFor = 0;
    }
  };

  // ---------- size and quality ----------
  const BUDGET = [2.3e6, 1.65e6, 1.15e6, 0.8e6, 0.55e6, 0.36e6];
  // `?debug&pixels=20000` pins a tiny picture, for driving the game on machines without a GPU.
  const pinned = debug ? Number(new URLSearchParams(location.search).get('pixels')) : 0;
  if (pinned) BUDGET.fill(pinned);
  let level = coarse ? 3 : 1;
  let floorLevel = 0; // never climb back past a level that was too slow
  let slow = 16;
  let judged = 0;
  const fit = () => {
    if (!world) return;
    const w = stage.clientWidth;
    const hh = stage.clientHeight;
    if (!w || !hh) return;
    const scale = Math.min(devicePixelRatio || 1, 2, Math.sqrt(BUDGET[level] / (w * hh)));
    world.resize(w, hh, scale);
    if (view === 'paused' || view === 'results') paint(0);
  };
  const judge = (ms: number) => {
    if (ms > 250) return;
    slow += (ms - slow) * 0.05;
    judged += ms;
    if (judged < 1500) return;
    if (slow > 21.5 && level < BUDGET.length - 1) {
      level++;
      floorLevel = level;
    } else if (slow < 17.4 && level > floorLevel && judged > 9000) level--;
    else return;
    judged = 0;
    slow = 16;
    world?.setTier(level < 3 ? 2 : level < 5 ? 1 : 0);
    fit();
  };

  let shiftX = 0;
  let shiftY = 0;
  const frameShift = (dt: number) => {
    // Slide the picture aside so the rider is never behind the menu.
    const w = stage.clientWidth;
    const hh = stage.clientHeight;
    const wide = w > hh * 1.05;
    const k = Math.min(1, dt * 5);
    const panel = view === 'results' || view === 'menu' || (view === 'learn' && school!.aside);
    shiftX += ((panel && wide ? 0.17 : 0) - shiftX) * k;
    shiftY += ((panel && !wide ? (view === 'learn' ? school!.covered / 2 - 0.03 : 0.17) : 0) - shiftY) * k;
    world!.camera.setViewOffset(w, hh, -shiftX * w, shiftY * hh, w, hh);
  };

  // ---------- the loop ----------
  let last = 0;
  const paint = (dt: number) => {
    const a = ride!.state;
    world!.render(ride!.pose, a.x, a.s, dt);
  };
  const loop = (now: number) => {
    raf = requestAnimationFrame(loop);
    if (!world || !ride || !director) return;
    const gap = last ? now - last : 16;
    last = now;
    const dt = Math.min(gap / 1000, 0.05);
    armed += dt;
    if (view === 'paused') {
      if (pausedBy === 'lost') {
        backFor = body.seen ? backFor + dt : 0;
        if (backFor > 0.9) resume();
      }
      return;
    }
    if (view === 'loading' || view === 'error') return;
    clock += dt;
    if (view === 'learn' && school) {
      school.update(dt, stage.clientWidth / Math.max(1, stage.clientHeight));
      frameShift(dt);
      sound?.ride({ speed: 4, edge: 0, air: true, warm: 0.2, ice: 0, tuck: 0 });
      world.render(school.pose, school.at.x, school.at.s, dt);
      school.after();
      judge(gap);
      return;
    }
    let a = ride.state;
    let cmd: Input;
    if (view === 'ride') {
      readInput(dt);
      const { steer, danger } = ride.sim.avoid(a);
      cutaways(dt, danger);
      // Help out while the lens is somewhere you cannot steer from, and a touch always for bodies.
      const help = director.shot !== 'chase' && !a.air ? 0.95 : control === 'body' ? 0.4 : 0;
      cmd = { ...input, steer: clamp(input.steer * (1 - help * 0.5 * danger) + steer * help, -1, 1) };
      input.pop = 0;
      if (control === 'body') {
        lostFor = body.seen ? Math.min(lostFor, 0) : lostFor + dt;
        if (lostFor > 1.6 && !a.done) pause('lost');
      }
    } else {
      const auto = ride.sim.pilot(a, clock);
      if (view === 'setup' && tracker && (body.stage === 'lean' || body.stage === 'ready')) cmd = { steer: clamp(body.steer + auto.steer * 0.2, -1, 1), crouch: body.crouch, pop: pending, grab: a.air ? body.grab : 0 };
      else cmd = auto;
      pending = 0;
      if (view === 'setup') regular = body.stage === 'find' || body.stage === 'still' ? true : body.regular;
      else if (view === 'menu') regular = true;
    }
    react(ride.update(cmd, dt, copy()));
    a = ride.state;

    if (view === 'menu') {
      if (a.s > DEMO[reel][1] || a.tumble > 0) {
        reel = (reel + 1) % DEMO.length;
        demo();
      } else if (director.held > (director.shot === 'board' ? 3 : 5.2) && !calm) {
        demoShot = (demoShot + 1) % DEMO_SHOTS.length;
        director.set(a.air ? 'side' : DEMO_SHOTS[demoShot]);
      }
    } else if (view === 'setup') {
      narrate();
      if (a.s > 540) {
        ride.reset(180);
        ride.state.vs = 12;
        director.snap();
      }
    } else if (view === 'ride') {
      if (a.done && a.doneTime > 3.4) finish();
      if (!guided) {
        shownScore += (a.score - shownScore) * Math.min(1, dt * 9);
        if (a.score - shownScore < 1) shownScore = a.score;
        scoreEl.textContent = num(shownScore);
        const mult = 1 + a.chain * 0.25;
        chainEl.textContent = a.chain > 1 ? `×${mult.toFixed(mult % 0.5 ? 2 : 1)}` : '';
        line.style.transform = `scaleX(${clamp(a.s / FINISH)})`;
      }
      jumpBtn.textContent = a.air ? 'Grab' : 'Jump';
      toastFor -= dt;
      if (toastFor <= 0) toast.classList.remove('is-on');
      tipFor -= dt;
      if (tipFor <= 0) tip.classList.remove('is-on');
      if (a.s > 75) setTip(control === 'body' ? 'Crouch to go faster' : coarse ? 'Hold Jump to crouch, let go to pop' : 'Hold Space to crouch, let go to jump', 'crouch');
      const lip = LIPS.find((l) => l.s > a.s && l.s - a.s < 60);
      if (lip) setTip(control === 'body' ? 'Hop off the lip ahead' : 'Jump off the lip ahead', 'lip');
      if (a.air && a.airTime > 0.25 && a.vy > 0) setTip(control === 'body' ? 'Lean to spin, reach down to grab' : 'Steer to spin, hold to grab', 'spin');
      if (guided) coachRun(dt);
    }
    if (sound) {
      const b = biome(a.s);
      sound.ride({ speed: a.tumble > 0 ? 3 : speedOf(a) * (view === 'menu' ? 0.55 : 1), edge: a.edge, air: a.air, warm: smooth(700, 1900, a.s), ice: b.ice, tuck: a.crouch });
    }
    chest.set(0, 0.98 - 0.3 * Math.max(0, ride.pose.crouch), 0).applyQuaternion(ride.pose.quaternion).add(ride.pose.position);
    frameShift(dt);
    director.update(a, chest, dt, stage.clientWidth / Math.max(1, stage.clientHeight));
    paint(dt);
    judge(gap);
  };

  // ---------- start ----------
  setSound(soundOn);
  setFilm(film);
  const sizer = new ResizeObserver(() => fit());
  sizer.observe(stage);
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    failText.textContent = 'The graphics card reset. Reload to carry on.';
    show('error');
  }, { signal });
  void keepAwake(signal);
  // Lessons show your whole picture, so the card needs its shape.
  const shapeCam = () => video.videoWidth && el.style.setProperty('--cam', `${video.videoWidth} / ${video.videoHeight}`);
  for (const t of ['loadedmetadata', 'resize']) video.addEventListener(t, shapeCam, { signal });

  void (async () => {
    try {
      const w = await createWorld(canvas, { rider: riderUrl, bough: boughUrl, normal: normalUrl }, {
        calm,
        high: !coarse,
        signal,
        onProgress: (p) => {
          loadBar.style.transform = `scaleX(${p})`;
          loadText.textContent = p < 0.55 ? 'Shaping the mountain…' : p < 0.8 ? 'Planting the forest…' : 'Waxing the board…';
        },
      });
      if (!w || signal.aborted) return w?.dispose();
      world = w;
      ride = createRide(w, () => regular);
      director = createDirector(w.camera, calm);
      school = createSchool({
        el, cards, cam, stage, video, bones, signal, calm, coarse, store, button, wake,
        sound: () => sound,
        camera: {
          ready: () => !!tracker,
          progress: () => fetched,
          open: () => connect(() => {}, (why) => school?.cameraLost(why)),
          close: closeCamera,
        },
        toMenu,
        ride(c) {
          guided = true;
          if (c === 'hands') startRun('hands');
          else if (tracker) enterSetup();
          else void beginBody();
        },
        refit: () => fit(),
      }, w);
      el.append(...school.parts);
      school.close();
      if (debug) Object.assign(window, { __carve: { world: w, ride, director, reader, input, school, pose: onPose, state: () => ({ view, control, level, slow, fps: tracker?.fps }), stop: () => cancelAnimationFrame(raf) } });
      toMenu();
      if (/[?&]learn/.test(location.hash)) toLearn();
      raf = requestAnimationFrame(loop);
    } catch (e) {
      if (signal.aborted) return;
      console.error(e);
      failText.textContent = 'This needs WebGL 2. Try an up-to-date browser with hardware acceleration on.';
      show('error');
    }
  })();

  return () => {
    cancelAnimationFrame(raf);
    sizer.disconnect();
    closeCamera();
    world?.dispose();
    world = null;
  };
};
