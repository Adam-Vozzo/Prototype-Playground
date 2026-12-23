import { ArrowLeft, ArrowRight, Camera, CameraOff, Check, Circle, CircleCheck, CircleX, Footprints, type IconNode, Play, RotateCcw, Ruler, ScanFace, SkipForward, Volume2, VolumeX } from 'lucide';
import * as THREE from 'three';
import { h } from '../../../lib/dom';
import { icon, setIcon } from '../../../lib/icon';
import type { PoseFrame } from '../camera';
import type { Sound } from '../sound';
import type { World } from '../world';
import { CHECKS, createEye, createSession, type CheckId, type Move, type Status } from './coach';
import { FORMS } from './forms';
import { createInstructor } from './instructor';
import { CHAPTERS, LESSONS, type Drill, type Label, type Lesson, type Step } from './lessons';
import { drawOverlay } from './overlay';
import { createVoice } from './voice';

/**
 * "Learn to snowboard": a list of short lessons. Each one shows the painted rider doing it, then gets
 * you up to try it while the coach watches through the camera.
 */
export interface Host {
  el: HTMLElement;
  cards: HTMLElement;
  cam: HTMLElement;
  stage: HTMLElement;
  video: HTMLVideoElement;
  bones: HTMLCanvasElement;
  signal: AbortSignal;
  calm: boolean;
  coarse: boolean;
  store: { get<T>(k: string, d: T): T; set(k: string, v: unknown): void };
  button(label: string, node: IconNode, kind: string, onclick: () => void): HTMLButtonElement;
  sound(): Sound | null;
  /** Unlock audio. Only works inside a tap. */
  wake(): void;
  /** Camera and tracker. `open` resolves with what went wrong, '' when all is well, or null if it was called off. */
  camera: { ready(): boolean; progress(): number; open(): Promise<string | null>; close(): void };
  toMenu(): void;
  ride(control: 'body' | 'hands'): void;
  refit(): void;
}
type Room = 'home' | 'watch' | 'ready' | 'try' | 'done';
const PRAISE = ['Good. Hold it there.', 'That’s it. Stay there.', 'Nice shape. Hold it.', 'Yes. Keep it there.'];

export function createSchool(o: Host, world: World) {
  const { button, store, signal } = o;
  const teacher = createInstructor(world, o.calm);
  let regular = store.get('regular', true);
  let finished = new Set(store.get<string[]>('lessons', []));
  let room: Room = 'home';
  let lesson: Lesson = LESSONS[0];
  let step = 0;
  let wrong = false;
  let time = 0;
  const eye = createEye(() => regular);
  let session: { status: Status; skip(): void } | null = null;
  let live: ReturnType<typeof createSession> | null = null;
  let frame: PoseFrame | null = null;
  let seenAt = 0;
  let mirror = false; // practising with the camera on

  let voiceOn = store.get('voice', true);
  const voice = createVoice(signal, (talking) => o.sound()?.setMusic(talking ? 0.12 : 0.3));
  voice.setOn(voiceOn);

  // ---------- lesson list ----------
  const goBtn = button('Start', Play, 'cv-primary', () => openLesson(LESSONS.find((l) => !finished.has(l.id)) ?? LESSONS[0]));
  const goLabel = goBtn.querySelector('span')!;
  const list = h('div', { class: 'cv-chapters' });
  const rows = new Map<string, { el: HTMLButtonElement; mark: HTMLElement }>();
  CHAPTERS.forEach((c) => {
    const ol = h('ol', {});
    c.lessons.forEach((l) => {
      const mark = h('span', { class: 'cv-mark', 'aria-hidden': 'true' });
      const el = h('button', { type: 'button', class: 'cv-lesson' }, mark, h('span', { class: 'cv-lesson-text' }, h('b', {}, l.title), h('span', {}, l.blurb)));
      el.addEventListener('click', () => openLesson(l), { signal });
      rows.set(l.id, { el, mark });
      ol.append(h('li', {}, el));
    });
    list.append(h('section', {}, h('h3', {}, c.title), ol));
  });
  const feet = footPicker('cv-foot-home');
  const home = h(
    'section', { class: 'cv-school', 'aria-label': 'Learn to snowboard', hidden: true },
    h('div', { class: 'cv-school-head' }, button('Menu', ArrowLeft, 'cv-quiet cv-back', () => o.toMenu())),
    h('h2', {}, 'Learn to snowboard'),
    h('p', { class: 'cv-lede' }, 'Never stood on a board? Start here. Watch each move, then get up and try it while I check your shape through the camera.'),
    goBtn, feet.el, list,
    h('p', { class: 'cv-fine' }, 'This teaches your body the shapes before you go. On the mountain, stick to the beginner slope and take a lesson if you can.'),
  );

  /** Left or right foot at the front. Shown on the list and in the first lesson. */
  function footPicker(name: string) {
    const make = (value: boolean, label: string) => {
      const r = h('input', { type: 'radio', name, value: value ? 'left' : 'right' });
      r.addEventListener('change', () => setFeet(value), { signal });
      return { r, value, el: h('label', {}, r, h('span', {}, label)) };
    };
    const all = [make(true, 'Left'), make(false, 'Right')];
    return { all, el: h('fieldset', { class: 'cv-seg cv-feet' }, h('legend', {}, 'Front foot'), h('div', {}, ...all.map((a) => a.el))) };
  }

  // ---------- watching ----------
  const where = h('p', { class: 'cv-where' });
  const title = h('h2', {});
  const text = h('p', { class: 'cv-step-text' });
  const compare = (() => {
    const make = (bad: boolean, label: string, node: IconNode) => {
      const r = h('input', { type: 'radio', name: 'cv-compare', value: bad ? 'wrong' : 'right' });
      r.addEventListener('change', () => setWrong(bad), { signal });
      return { r, el: h('label', {}, r, h('span', {}, icon(node, 16), label)) };
    };
    const good = make(false, 'Like this', CircleCheck);
    const bad = make(true, 'Not like this', CircleX);
    return { good, bad, el: h('fieldset', { class: 'cv-seg cv-compare' }, h('legend', { class: 'cv-sr' }, 'Compare'), h('div', {}, good.el, bad.el)) };
  })();
  const pick = footPicker('cv-foot-step');
  const pips = h('div', { class: 'cv-pips', 'aria-hidden': 'true' });
  const backBtn = button('Back', ArrowLeft, '', () => (step ? showStep(step - 1) : toHome()));
  const nextBtn = button('Next', ArrowRight, 'cv-primary', () => next());
  const keysBtn = button(o.coarse ? 'Ride with touch' : 'Ride with keys', Play, '', () => o.ride('hands'));
  const nextLabel = nextBtn.querySelector('span')!;
  const labels = h('div', { class: 'cv-labels', 'aria-hidden': 'true' });
  const lines = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  labels.append(lines);
  const turnHint = h('p', { class: 'cv-turn-hint', 'aria-hidden': 'true' }, icon(RotateCcw, 16), 'Drag to look around');
  const offBtn = button('Turn camera off', CameraOff, 'cv-quiet cv-back', () => {
    o.camera.close();
    offBtn.hidden = true;
    focus(nextBtn);
  });
  const panel = h('div', { class: 'cv-watch-panel' }, where, title, text, compare.el, pick.el, h('div', { class: 'cv-row' }, backBtn, nextBtn, keysBtn), pips);
  const watch = h(
    'section', { class: 'cv-watch', 'aria-label': 'Lesson', hidden: true },
    labels,
    h('div', { class: 'cv-watch-top' }, button('Lessons', ArrowLeft, 'cv-quiet cv-back', () => toHome()), turnHint, offBtn),
    panel,
  );

  // ---------- getting set up ----------
  const readyTitle = h('h2', {});
  const readyIntro = h('p', {});
  const readySafety = h('p', { class: 'cv-care' });
  const readyFail = h('p', { class: 'cv-fail', role: 'alert' });
  const point = (node: IconNode, words: string) => h('li', {}, icon(node, 20), words);
  const camBtn = button('Turn on camera', Camera, 'cv-primary', () => void openCamera());
  const ready = h(
    'section', { class: 'cv-panel cv-ready', 'aria-label': 'Get ready to practise', hidden: true },
    readyTitle, readyIntro,
    h('ul', { class: 'cv-points' }, point(Ruler, 'Prop your screen up at about waist height.'), point(Footprints, 'Stand 2 to 3 metres back, with your feet in the picture.'), point(ScanFace, 'Clear the floor around you and turn the sound up.')),
    readySafety, readyFail, camBtn,
    button('Practise without it', Play, '', () => startTry(false)),
    button('Back', ArrowLeft, 'cv-quiet', () => openLesson(lesson, lesson.steps.length - 1)),
    h('p', { class: 'cv-fine' }, 'Your video is read on this device and never uploaded. The first time downloads 17 MB.'),
  );

  // ---------- trying it ----------
  const count = h('p', { class: 'cv-where' });
  const cueEl = h('h2', { class: 'cv-cue', role: 'status', 'aria-live': 'polite' });
  const whyEl = h('p', { class: 'cv-why' });
  const holdFill = h('i');
  const holdBar = h('div', { class: 'cv-bar cv-hold', 'aria-hidden': 'true' }, holdFill);
  const checks = h('ul', { class: 'cv-checks', 'aria-label': 'What I am checking' });
  const skipBtn = button('Skip this move', SkipForward, '', () => {
    if (!session) return;
    session.skip();
    react(lesson.drill!, session.status, 0);
  });
  const voiceBtn = button('Voice', Volume2, 'cv-toggle', () => setVoice(!voiceOn));
  const stopBtn = button('Stop', ArrowLeft, 'cv-quiet', () => openLesson(lesson, lesson.steps.length - 1));
  const trying = h('section', { class: 'cv-try', 'aria-label': 'Practice', hidden: true }, count, cueEl, whyEl, holdBar, checks, h('div', { class: 'cv-row' }, skipBtn, voiceBtn, stopBtn));
  const tagYou = h('span', { class: 'cv-tag' }, 'You');
  const tagCoach = h('span', { class: 'cv-tag' }, 'Copy this');
  o.cam.append(tagYou);
  o.stage.append(tagCoach);

  // ---------- done ----------
  const doneTitle = h('h2', {});
  const doneText = h('p', {});
  const doneNotes = h('ul', { class: 'cv-notes' });
  const doneHint = h('p', { class: 'cv-hint' });
  const onBtn = button('Next lesson', ArrowRight, 'cv-primary', () => onward());
  const onLabel = onBtn.querySelector('span')!;
  const againBtn = button('Do it again', RotateCcw, '', () => (lesson.run ? openLesson(lesson) : startTry(mirror && o.camera.ready())));
  const done = h('section', { class: 'cv-panel cv-done', 'aria-label': 'Lesson finished', hidden: true }, doneTitle, doneText, doneNotes, doneHint, onBtn, againBtn, button('All lessons', ArrowLeft, 'cv-quiet', () => toHome()));

  // The practice text sits in the same grid as the two pictures.
  o.cards.append(trying);
  const parts = [home, watch, ready, done];

  // ---------- moving around ----------
  const enter = (r: Room) => {
    room = r;
    o.el.dataset.room = r;
    home.hidden = r !== 'home';
    watch.hidden = r !== 'watch';
    offBtn.hidden = !o.camera.ready();
    turnHint.hidden = !offBtn.hidden;
    ready.hidden = r !== 'ready';
    trying.hidden = r !== 'try';
    done.hidden = r !== 'done';
    tagYou.hidden = tagCoach.hidden = r !== 'try' || !mirror;
    o.cam.hidden = r !== 'try' || !mirror;
    o.el.dataset.mirror = String(mirror);
    if (r !== 'try') voice.hush();
    o.bones.getContext('2d')?.clearRect(0, 0, o.bones.width, o.bones.height);
    o.refit();
  };
  const focus = (e: HTMLElement) => e.focus({ preventScroll: true });
  const paintList = () => {
    const now = LESSONS.find((l) => !finished.has(l.id));
    LESSONS.forEach((l, i) => {
      const { el, mark } = rows.get(l.id)!;
      const ok = finished.has(l.id);
      mark.replaceChildren(ok ? icon(Check, 16) : String(i + 1));
      el.classList.toggle('is-done', ok);
      el.classList.toggle('is-next', l === now);
      el.setAttribute('aria-label', `Lesson ${i + 1}: ${l.title}. ${l.blurb}${ok ? ' Done.' : ''}`);
    });
    goLabel.textContent = finished.size === 0 ? 'Start' : now ? `Carry on: ${now.title}` : 'Start again';
  };
  const setFeet = (left: boolean) => {
    const changed = left !== regular;
    regular = left;
    store.set('regular', left);
    for (const p of [feet, pick]) p.all.forEach((a) => (a.r.checked = a.value === left));
    if (changed) room === 'watch' ? play() : teacher.play(HELLO, regular);
  };
  const setVoice = (on: boolean) => {
    voiceOn = on;
    store.set('voice', on);
    voice.setOn(on);
    voiceBtn.setAttribute('aria-pressed', String(on));
    setIcon(voiceBtn, on ? Volume2 : VolumeX);
  };
  const HELLO = { kind: 'demo', demo: { kind: 'still', form: 'ready', sway: 'soft', even: true }, view: { turn: 32, up: 1.0, dist: 4.2, aim: 0.82 } } as const;

  const toHome = () => {
    o.camera.close();
    mirror = false;
    session = live = null;
    paintList();
    enter('home');
    teacher.play(HELLO, regular);
    focus(goBtn);
  };
  const openLesson = (l: Lesson, at = 0) => {
    o.wake();
    lesson = l;
    session = live = null;
    mirror = false;
    enter('watch');
    showStep(at);
  };
  const setWrong = (bad: boolean) => {
    wrong = bad;
    compare.good.r.checked = !bad;
    compare.bad.r.checked = bad;
    const st = lesson.steps[step];
    text.textContent = bad && st.wrong ? st.wrong.text : st.text;
    watch.classList.toggle('is-wrong', bad);
    play();
  };
  const play = () => {
    const st = lesson.steps[step];
    teacher.play({ kind: 'demo', demo: st.demo, view: st.view, wrong: wrong ? st.wrong?.form : undefined }, regular);
    setLabels(wrong ? [] : (st.labels ?? []));
  };
  const showStep = (i: number) => {
    step = i;
    const st: Step = lesson.steps[i];
    const last = i === lesson.steps.length - 1;
    where.textContent = `${LESSONS.indexOf(lesson) + 1}. ${lesson.title}`;
    title.textContent = st.title;
    compare.el.hidden = !st.wrong;
    pick.el.hidden = !st.pick;
    keysBtn.hidden = !(lesson.run && last);
    nextLabel.textContent = !last ? 'Next' : lesson.run ? 'Ride with your body' : lesson.drill ? 'Now you try' : 'Next lesson';
    setIcon(nextBtn, last && (lesson.run || lesson.drill) ? Camera : ArrowRight, 20);
    pips.replaceChildren(...lesson.steps.map((_, k) => h('i', { class: k === i ? 'is-on' : '' })));
    pips.hidden = lesson.steps.length < 2;
    setWrong(false);
    title.classList.remove('cv-fresh');
    void title.offsetWidth;
    title.classList.add('cv-fresh');
    focus(nextBtn);
  };
  const next = () => {
    if (step < lesson.steps.length - 1) return showStep(step + 1);
    if (lesson.run) return o.ride('body');
    if (lesson.drill) return getReady();
    finish(lesson);
    onward();
  };
  const onward = () => {
    const i = LESSONS.indexOf(lesson);
    if (i + 1 < LESSONS.length) openLesson(LESSONS[i + 1]);
    else o.toMenu();
  };
  const finish = (l: Lesson) => {
    finished = new Set([...finished, l.id]);
    store.set('lessons', [...finished]);
  };
  const getReady = (stopped = false) => {
    const d = lesson.drill;
    if (!d) return;
    if (o.camera.ready() && !stopped) return startTry(true);
    mirror = false;
    session = live = null;
    readyTitle.textContent = 'Now you try';
    readyIntro.textContent = d.intro;
    readySafety.textContent = d.safety ?? '';
    readySafety.hidden = !d.safety;
    readyFail.hidden = true;
    enter('ready');
    const m = d.moves.find((x) => FORMS[x.form].arms !== 'rest') ?? d.moves[0];
    teacher.play({ kind: 'move', from: m.from ?? 'tall', to: m.form, face: m.face }, !regular);
    focus(camBtn);
  };
  const openCamera = async () => {
    o.wake();
    voice.say('Here we go.'); // speech has to start from a tap on some phones
    readyFail.hidden = true;
    const opening = o.camera.open(); // puts any old picture away first, so ask before showing it
    startTry(true, true);
    const trouble = await opening;
    if (trouble === null || (room !== 'try' && room !== 'ready')) return;
    if (trouble) lostCamera(trouble);
  };
  const lostCamera = (why: string) => {
    getReady(true);
    readyFail.textContent = why;
    readyFail.hidden = false;
  };

  /** Wide pictures are cropped to fit, so slide the crop along with whoever is in it. */
  let pan = 0.5;
  const keepInView = (f: PoseFrame) => {
    const j = eye.joints;
    const part = o.cam.clientWidth / Math.max(1, o.cam.clientHeight) / (f.w / f.h);
    if (!j || !eye.reading.seen || part >= 0.99) return;
    const x = 1 - (j.hips[0].x + j.hips[1].x) / 2 / f.w; // the page mirrors the video, this undoes it
    pan += (THREE.MathUtils.clamp((x - part / 2) / (1 - part), 0, 1) - pan) * 0.05;
    o.el.style.setProperty('--pan', `${(pan * 100).toFixed(1)}%`);
  };

  // ---------- practising ----------
  let spoken = '';
  let cueShown = '';
  let cueFor = 0;
  let ticked = 0;
  let praised = 0;
  let shownMove: Move | null = null;
  const heard = new Set<string>();

  const startTry = (withCamera: boolean, loading = false) => {
    const d = lesson.drill!;
    if (!loading) o.wake();
    mirror = withCamera;
    heard.clear();
    spoken = cueShown = '';
    ticked = 0;
    shownMove = null;
    teacherLive = false;
    frame = null;
    if (withCamera) {
      live = createSession(d.moves, eye, () => regular);
      live.restart();
      session = live;
    } else {
      live = null;
      session = createClock(d.moves);
    }
    enter('try');
    count.textContent = '';
    checks.replaceChildren();
    showMove(d, session.status.move);
    if (!withCamera) announce(session.status.move);
    focus(skipBtn);
  };
  const showMove = (d: Drill, m: Move) => {
    if (m === shownMove) return;
    shownMove = m;
    // Shown as a mirror image: they stand the opposite way round, so their left is on your left.
    if (d.live) {
      if (teacherLive) return;
      teacherLive = true;
      teacher.play({ kind: 'live' }, regular);
    } else {
      teacherLive = false;
      teacher.play({ kind: 'move', from: m.from ?? 'tall', to: m.form, face: m.face }, !regular);
    }
  };
  let teacherLive = false;
  const announce = (m: Move, lead = '') => {
    const first = !heard.has(m.title);
    heard.add(m.title);
    voice.say(lead + (first ? `${m.title}. ${m.hint}` : m.title));
    spoken = m.title;
  };
  const chip = (id: CheckId, ok: boolean) => h('li', { class: ok ? 'is-ok' : '' }, icon(ok ? CircleCheck : Circle, 20), CHECKS[id].label, h('span', { class: 'cv-sr' }, ok ? ' good' : ' not yet'));
  let chipKey = '';

  const updateTry = (dt: number) => {
    if (!session) return;
    const d = lesson.drill!;
    const loading = mirror && !o.camera.ready();
    if (loading) {
      const p = Math.round(o.camera.progress() * 100);
      setCue('Getting body tracking ready', p <= 0 ? 'Say yes if your browser asks to use the camera.' : p >= 100 ? 'Nearly there. Go and find your spot.' : `Downloading ${p}% of 17 MB. It is kept for next time.`);
      holdFill.style.transform = `scaleX(${o.camera.progress()})`;
      skipBtn.hidden = true;
      return;
    }
    skipBtn.hidden = false;
    if (!live) (session as ReturnType<typeof createClock>).tick(dt);
    const st = session.status;
    react(d, st, dt);
  };

  const setCue = (a: string, b: string) => {
    if (cueEl.textContent !== a) cueEl.textContent = a;
    if (whyEl.textContent !== b) whyEl.textContent = b;
  };
  /** Turn what the coach sees into words, sound and colour. */
  const react = (d: Drill, st: Status, dt: number) => {
    if (st.phase === 'done') return wrapUp(d, st);
    showMove(d, st.move);
    count.textContent = st.phase === 'move' ? `Move ${st.index + 1} of ${st.total}` : 'Getting your measurements';
    const cue = st.cue;
    if (cue) setCue(cue.text, cue.why);
    else if (st.good && st.move.hold > 1.5) setCue('Good. Hold it', st.move.title);
    else if (st.good) setCue('Good', st.move.title);
    else setCue(st.move.title, st.move.hint);
    trying.classList.toggle('is-good', st.good);
    trying.classList.toggle('is-fix', !!cue && st.phase === 'move');
    o.cam.classList.toggle('is-good', st.good);
    holdFill.style.transform = `scaleX(${st.hold})`;
    const key = `${st.index}${st.phase}${st.checks.map((c) => c.id + c.ok).join()}`;
    if (key !== chipKey) {
      chipKey = key;
      const now = st.phase === 'move' ? (st.checks.length ? st.checks : st.move.checks.map((id) => ({ id, ok: false }))) : [];
      checks.replaceChildren(...now.map((c) => chip(c.id, c.ok)));
    }
    teacher.praise(st.good);
    if (d.live) teacher.steer(live ? (eye.reading.seen && eye.reading.facing === 'side' ? THREE.MathUtils.clamp(eye.reading.edge / 0.085, -1, 1) : 0) : Math.sign(FORMS[st.move.form].edge) * st.hold ** 0.4);

    // ---------- out loud ----------
    if (st.event === 'measured' || st.event === 'next' || (st.event === 'begin' && st.phase === 'move')) {
      if (st.event !== 'measured') o.sound()?.chime(Math.min(8, st.index + 1));
      ticked = 0;
      if (st.phase === 'move') announce(st.move, st.excused ? 'Close enough. ' : '');
    }
    if (cue) {
      cueFor = cue.id === cueShown ? cueFor + dt : 0;
      const fresh = cue.id !== cueShown;
      cueShown = cue.id;
      if (fresh && spoken !== cue.text) {
        voice.say(cue.text);
        spoken = cue.text;
      } else if (cueFor > 5 && spoken !== cue.why && !voice.talking) {
        voice.say(cue.why);
        spoken = cue.why;
      } else if (cueFor > 13 && !voice.talking) {
        voice.say(cue.text);
        cueFor = 5.5;
        spoken = cue.why;
      }
    } else {
      cueShown = '';
      cueFor = 0;
    }
    if (st.event === 'good' && time - praised > 3) {
      praised = time;
      voice.say(PRAISE[Math.floor(time) % PRAISE.length]);
      spoken = '';
    }
    // A soft note for each second held.
    const beats = Math.floor(st.hold * st.move.hold);
    if (st.phase === 'move' && st.move.hold > 1.5 && beats > ticked) o.sound()?.chime(Math.min(8, beats));
    ticked = beats;
    st.event = '';
  };

  const wrapUp = (d: Drill, st: Status) => {
    finish(lesson);
    session = live = null;
    doneTitle.textContent = 'Nicely done';
    doneText.textContent = d.praise;
    const used = [...new Set(d.moves.flatMap((m) => m.checks))];
    const worst = [...st.reminders].sort((a, b) => b[1] - a[1])[0];
    const best = used.find((id) => !st.reminders.has(id));
    const notes: HTMLElement[] = [];
    if (mirror && best) notes.push(h('li', { class: 'is-ok' }, icon(CircleCheck, 20), h('span', {}, h('b', {}, 'Strong: '), CHECKS[best].label.toLowerCase())));
    if (mirror && worst) notes.push(h('li', {}, icon(Circle, 20), h('span', {}, h('b', {}, 'Keep working on: '), CHECKS[worst[0]].label.toLowerCase())));
    doneNotes.replaceChildren(...notes);
    doneNotes.hidden = !notes.length;
    const cam = mirror;
    showDone();
    doneHint.textContent = 'Raise both arms for the next lesson.';
    doneHint.hidden = !cam;
    // Say it after the room change, which quiets anything left over from practice.
    voice.say(d.praise);
    o.sound()?.chime(6);
  };
  const showDone = () => {
    onLabel.textContent = LESSONS.indexOf(lesson) + 1 < LESSONS.length ? 'Next lesson' : 'Try the whole mountain';
    doneAt = time;
    enter('done');
    teacher.play({ kind: 'demo', demo: { kind: 'still', form: 'cheer', sway: 'ready' }, view: { turn: 24, up: 1.0, dist: 5.0, aim: 1.0 } }, regular);
    focus(onBtn);
  };
  let doneAt = 0;
  let handsWere = false;

  // ---------- labels pinned to the rider ----------
  let pins: { l: Label; el: HTMLElement; line: SVGLineElement; dot: SVGCircleElement }[] = [];
  const setLabels = (all: Label[]) => {
    for (const p of pins) p.el.remove();
    lines.replaceChildren();
    const ns = 'http://www.w3.org/2000/svg';
    pins = all.map((l) => {
      const el = h('span', { class: 'cv-pin' }, l.text);
      const line = document.createElementNS(ns, 'line');
      const dot = document.createElementNS(ns, 'circle');
      dot.setAttribute('r', '4');
      labels.append(el);
      lines.append(line, dot);
      return { l, el, line, dot };
    });
  };
  const p3 = new THREE.Vector3();
  const pinLabels = () => {
    const w = o.stage.clientWidth;
    const hh = o.stage.clientHeight;
    labels.classList.toggle('is-off', !teacher.inShape);
    // Goofy riders are filmed from their own front, which flips the picture, so the labels swap sides too.
    const reach = THREE.MathUtils.clamp(w * 0.11, 34, 120);
    // Keep them off the words, which sit below on tall screens and to the left on wide ones.
    const wide = w > hh * 1.05;
    const top = panel.offsetTop;
    const right = panel.offsetLeft + panel.offsetWidth;
    for (const p of pins) {
      p3.copy(teacher.spot(p.l.at)).project(world.camera);
      const x = ((p3.x + 1) / 2) * w;
      const y = ((1 - p3.y) / 2) * hh;
      const side = p.l.side * (regular ? 1 : -1);
      const bw = p.el.offsetWidth;
      const bh = p.el.offsetHeight;
      let lx = x + side * reach + (side < 0 ? -bw : 0);
      const ly = THREE.MathUtils.clamp(y + (p.l.dy ?? 0) - bh / 2, 64, (wide ? hh : top) - bh - 8);
      lx = THREE.MathUtils.clamp(lx, wide && ly + bh > top - 8 ? right + 10 : 10, w - bw - 10);
      p.el.style.transform = `translate(${lx.toFixed(1)}px, ${ly.toFixed(1)}px)`;
      p.line.setAttribute('x1', x.toFixed(1));
      p.line.setAttribute('y1', y.toFixed(1));
      p.line.setAttribute('x2', THREE.MathUtils.clamp(x, lx, lx + bw).toFixed(1));
      p.line.setAttribute('y2', (ly + bh / 2).toFixed(1));
      p.dot.setAttribute('cx', x.toFixed(1));
      p.dot.setAttribute('cy', y.toFixed(1));
    }
  };

  // ---------- dragging round the rider ----------
  let drag: { id: number; x: number } | null = null;
  const canvas = o.stage.querySelector('canvas')!;
  canvas.addEventListener('pointerdown', (e) => {
    if (o.el.dataset.view !== 'learn' || room !== 'watch' || drag) return;
    drag = { id: e.pointerId, x: e.clientX };
    canvas.setPointerCapture(e.pointerId);
  }, { signal });
  canvas.addEventListener('pointermove', (e) => {
    if (drag?.id !== e.pointerId) return;
    teacher.turnBy((e.clientX - drag.x) * (regular ? 0.45 : -0.45));
    drag.x = e.clientX;
    turnHint.classList.add('is-used');
  }, { signal });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) canvas.addEventListener(t, (e) => drag?.id === e.pointerId && (drag = null), { signal });

  setFeet(regular);
  setVoice(voiceOn);
  if (!voice.able) voiceBtn.hidden = true;

  return {
    parts,
    voice,
    get regular() {
      return regular;
    },
    /** True when text covers one side, so the picture should slide over. */
    get aside() {
      return room !== 'try';
    },
    get room() {
      return room;
    },
    /** Share of the picture's height with words over it, on a tall screen. */
    get covered() {
      const el = room === 'watch' ? panel : room === 'ready' ? ready : room === 'done' ? done : null;
      return el ? Math.min(0.72, (el.offsetHeight + 18) / Math.max(1, o.stage.clientHeight)) : room === 'home' ? 0.34 : 0;
    },
    /** What the coach sees right now, for the debug handle. */
    get status() {
      return session?.status ?? null;
    },
    pose: teacher.pose,
    get at() {
      return teacher.at;
    },
    open() {
      o.sound()?.setMusic(0.3);
      toHome();
    },
    openRun() {
      openLesson(LESSONS[LESSONS.length - 1]);
    },
    close() {
      session = live = null;
      voice.hush();
      for (const p of parts) p.hidden = true;
      trying.hidden = tagYou.hidden = tagCoach.hidden = true;
      delete o.el.dataset.room;
      o.cam.classList.remove('is-good');
      o.sound()?.setMusic(0.55);
    },
    /** After the guided run down the hill. */
    ranFlags(got: number, total: number, seconds: number) {
      finish(lesson);
      mirror = false;
      doneTitle.textContent = got === total ? 'Every single flag' : 'You made it down';
      doneText.textContent = got > total / 2 ? 'That was real snowboarding: edge, flat, other edge, all the way down. The whole mountain is open to you now.' : 'You stayed up and kept moving, and that is the hard part. Hold each edge a little longer to reach the flags.';
      doneNotes.replaceChildren(h('li', { class: got ? 'is-ok' : '' }, icon(got ? CircleCheck : Circle, 20), h('span', {}, h('b', {}, `${got} of ${total} `), 'flags')), h('li', { class: 'is-ok' }, icon(CircleCheck, 20), h('span', {}, h('b', {}, `${Math.round(seconds)} seconds `), 'on your feet')));
      doneNotes.hidden = false;
      doneHint.hidden = true;
      showDone();
    },
    onPose(f: PoseFrame) {
      const dt = seenAt ? Math.min(0.2, Math.max(0.005, (f.t - seenAt) / 1000)) : 0.033;
      seenAt = f.t;
      frame = f;
      const r = eye.feed(f.image, f.w, f.h, f.t);
      if (live && room === 'try') {
        const st = live.update(r, dt);
        // Events last for one picture, so deal with them now rather than on the next screen refresh.
        if (st.event) react(lesson.drill!, st, 0);
      }
      const up = r.handsUp && !handsWere;
      handsWere = r.handsUp;
      if (up && room === 'done' && time - doneAt > 1.5 && o.camera.ready()) onward();
    },
    /** Pose and film the rider. The caller paints the picture afterwards, then calls `after`. */
    update(dt: number, aspect: number) {
      time += dt;
      const free = aspect < 1.05 ? 0.94 - this.covered : 1; // and a little off the top for the buttons
      if (room === 'try') updateTry(dt);
      teacher.update(dt, world.camera, aspect, free);
    },
    after() {
      if (room === 'watch') pinLabels();
      if (room === 'try' && mirror && frame && o.camera.ready()) {
        const st = live?.status;
        keepInView(frame);
        drawOverlay(o.bones, { eye, w: frame.w, h: frame.h, move: st?.phase === 'move' && eye.reading.facing === st.move.face ? st.move : null, cue: st?.phase === 'move' ? st.cue : null, good: !!st?.good, regular, time, calm: o.calm });
      }
    },
    /** The camera stopped part-way through. */
    cameraLost(why: string) {
      if (room === 'try') lostCamera(why);
    },
    escape() {
      if (room === 'home') o.toMenu();
      else if (room === 'try' || room === 'ready') openLesson(lesson, lesson.steps.length - 1);
      else toHome();
    },
  };
}
export type School = ReturnType<typeof createSchool>;

/** Practising without a camera: the same moves, on a timer, checking yourself. */
function createClock(moves: Move[]) {
  const st: Status = { phase: 'move', index: 0, total: moves.length, move: moves[0], cue: null, checks: [], hold: 0, good: false, event: '', excused: false, reminders: new Map() };
  let t = 0;
  const lead = () => (st.move.hold > 0.9 ? 3.4 : 1.9);
  const skip = () => {
    t = 0;
    st.hold = 0;
    st.good = false;
    if (st.index + 1 >= moves.length) {
      st.phase = 'done';
      st.event = 'done';
      return;
    }
    st.move = moves[++st.index];
    st.event = 'next';
  };
  return {
    status: st,
    skip,
    tick(dt: number) {
      if (st.phase === 'done') return;
      t += dt;
      const n = st.move.checks.length;
      st.checks = st.move.checks.map((id, i) => ({ id, label: CHECKS[id].label, ok: t > (lead() * (i + 1)) / n }));
      const was = st.good;
      st.good = t > lead();
      if (st.good && !was && st.move.hold > 1.5) st.event = 'good';
      st.hold = Math.min(1, Math.max(0, (t - lead()) / st.move.hold));
      if (st.hold >= 1) skip();
    },
  };
}
