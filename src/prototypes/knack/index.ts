import { ArrowRight, ChevronLeft, LayoutGrid, Play, RotateCcw, Trophy, Volume2 } from 'lucide';
import { h, useStyles } from '../../lib/dom';
import { icon } from '../../lib/icon';
import type { MountFn } from '../../types';
import { curl } from './curl/view';
import { digger } from './digger/view';
import { doomscroll } from './doomscroll/view';
import { globe } from './globe/view';
import { paddle } from './paddle/view';
import { rug } from './rug/view';
import { sloth } from './sloth/view';
import { Sound } from './sound';
import css from './style.css?inline';
import type { Finger, Run, Toy } from './toy';

/** The games on the menu. To add one, write a Toy (see toy.ts) and list it here. */
const toys: Toy[] = [digger, sloth, curl, doomscroll, rug, globe, paddle];

const STEP = 1 / 120;
const recall = (key: string) => { try { return localStorage.getItem(`knack:${key}`); } catch { return null; } };
const remember = (key: string, value: string) => { try { localStorage.setItem(`knack:${key}`, value); } catch { /* private browsing */ } };
const clock = (s: number) => `${Math.floor(s / 60)}:${(Math.floor((s % 60) * 10) / 10).toFixed(1).padStart(4, '0')}`;
const best = (toy: Toy, level: number) => Number(recall(`${toy.id}.${level}`)) || 0;

export const mount: MountFn = (root, { slug, signal }) => {
  useStyles(css, signal);
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const sound = new Sound(signal, recall('sound') !== 'off');
  const el = h('section', { class: 'kn' });
  const said = h('p', { class: 'kn-sr', role: 'status' });
  root.append(el, said);

  /** Undo whatever is on screen before showing something else. */
  let leave: () => void = () => {};
  const show = (path: string) => history.replaceState(null, '', `#/${slug}${path}`);

  function fit(canvas: HTMLCanvasElement) {
    const { clientWidth: w, clientHeight: hh } = canvas, ratio = Math.min(devicePixelRatio || 1, 2);
    const pw = Math.round(w * ratio), ph = Math.round(hh * ratio);
    if (canvas.width !== pw || canvas.height !== ph) { canvas.width = pw; canvas.height = ph; }
    const ctx = canvas.getContext('2d')!;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    return { ctx, w, h: hh };
  }

  /** Call `frame` every animation frame until the returned function runs. */
  function loop(frame: (dt: number) => void) {
    let id = 0, last = 0;
    const tick = (now: number) => {
      id = requestAnimationFrame(tick);
      const dt = Math.min(0.05, last ? (now - last) / 1000 : STEP);
      last = now;
      frame(dt);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }

  // ---- menu

  function menu() {
    leave();
    sound.rush(0, 0);
    show('');
    const demos: { canvas: HTMLCanvasElement; toy: Toy; run: Run; age: number; owed: number; drawn: boolean }[] = [];

    const soundBtn = h('button', { type: 'button', class: 'kn-sound', 'aria-pressed': String(sound.on), onclick: () => {
      sound.toggle(!sound.on);
      remember('sound', sound.on ? 'on' : 'off');
      soundBtn.setAttribute('aria-pressed', String(sound.on));
      if (sound.on) sound.found();
    } }, icon(Volume2), 'Sound');

    const cards = toys.map((toy) => {
      const canvas = h('canvas', { class: 'kn-demo', 'aria-hidden': 'true' });
      demos.push({ canvas, toy, run: toy.demo(), age: 0, owed: 0, drawn: false });
      return h('article', { class: `kn-card kn-${toy.id}` },
        canvas,
        h('div', { class: 'kn-about' },
          h('h3', {}, toy.name),
          h('p', {}, toy.how),
          h('p', { class: 'kn-desktop' }, toy.desktop),
          h('ol', { class: 'kn-levels' }, ...toy.levels.map((level, i) => {
            const time = best(toy, i);
            if (toy.tally) return h('li', {}, h('button', { type: 'button', class: 'kn-level', 'aria-label': `Play ${toy.name}`, onclick: () => play(toy, i) },
              h('b', {}, icon(Play)), h('span', {}, 'Play', h('small', {}, time ? `Best: ${toy.tally(time)}` : 'Endless'))));
            return h('li', {}, h('button', { type: 'button', class: 'kn-level', onclick: () => play(toy, i) },
              h('b', { 'aria-hidden': 'true' }, String(i + 1)),
              h('span', {}, level.name, h('small', {}, time ? h('span', { class: 'kn-sr' }, 'Best time ') : null, time ? clock(time) : 'New'))));
          })),
        ));
    });

    el.replaceChildren(h('div', { class: 'kn-menu' },
      h('header', { class: 'kn-head' },
        h('div', {}, h('h2', {}, 'Knack'), h('p', {}, 'One simple control each. Easy to understand, hard to get good at.')),
        soundBtn),
      h('div', { class: 'kn-cards' }, ...cards)));

    leave = loop((dt) => {
      for (const d of demos) {
        if (calm.matches && d.drawn && d.canvas.width === Math.round(d.canvas.clientWidth * Math.min(devicePixelRatio || 1, 2))) continue;
        const r = d.canvas.getBoundingClientRect();
        if (r.bottom < 0 || r.top > innerHeight) continue;
        d.age += dt;
        if (d.age > 28) { d.run = d.toy.demo(); d.age = 0; }
        if (calm.matches && !d.drawn) for (let i = 0; i < 240; i++) d.run.step(null, false);
        for (d.owed += dt; d.owed >= STEP; d.owed -= STEP) d.run.step(null, false);
        const { ctx, w, h: hh } = fit(d.canvas);
        d.run.draw(ctx, w, hh, calm.matches ? 10 : dt);
        d.drawn = true;
      }
    });
  }

  // ---- a level

  function play(toy: Toy, level: number) {
    leave();
    sound.wake();
    show(`?game=${toy.id}&level=${level + 1}`);
    const info = toy.levels[level];
    const ac = new AbortController();
    let run = toy.play(level, sound, calm.matches), top = best(toy, level);

    const canvas = h('canvas', { class: 'kn-stage', 'aria-label': `${toy.name}: ${info.name}`, tabindex: '0' });
    const time = h('span', { class: 'kn-time' }, run.reading?.() ?? clock(0));
    const hint = h('p', { class: 'kn-hint' }, info.hint);
    const end = h('div', { class: 'kn-end', role: 'dialog', 'aria-label': 'Level finished', hidden: true });
    const back = h('button', { type: 'button', class: 'kn-btn', onclick: menu }, icon(ChevronLeft), 'Menu');
    const again = h('button', { type: 'button', class: 'kn-btn', onclick: () => restart() }, icon(RotateCcw), 'Restart');
    el.replaceChildren(h('div', { class: `kn-play kn-${toy.id}` }, canvas,
      h('div', { class: 'kn-bar' }, back, h('div', { class: 'kn-title' }, h('strong', {}, info.name), time), again), hint, end));
    said.textContent = `${info.name}. ${info.hint}`;
    canvas.focus({ preventScroll: true });

    // The newest finger wins, so two thumbs can take turns.
    let fingers: { id: number; x: number; y: number }[] = [];
    let holding = -1, fresh = false, from: Finger | null = null, owed = 0, finished = false;

    function restart() {
      run = toy.play(level, sound, calm.matches);
      fingers = [];
      holding = -1;
      from = null;
      finished = false;
      end.hidden = true;
      hint.classList.remove('is-gone');
      canvas.focus({ preventScroll: true });
    }

    function finish() {
      finished = true;
      const old = best(toy, level), record = !old || run.time < old;
      if (record) remember(`${toy.id}.${level}`, run.time.toFixed(2));
      const next = level + 1 < toy.levels.length;
      const note = run.note();
      const headline = record ? (old ? 'New best' : 'Made it') : 'Made it again';
      const on = h('button', { type: 'button', class: 'kn-btn kn-main', onclick: () => (next ? play(toy, level + 1) : menu()) },
        next ? 'Next level' : 'More levels', icon(next ? ArrowRight : LayoutGrid));
      end.replaceChildren(
        h('h3', {}, record && old ? icon(Trophy, 20) : null, headline),
        h('p', {}, h('b', {}, clock(run.time)), old ? ` · ${record ? 'was' : 'best'} ${clock(old)}` : '', note ? ` · ${note}` : ''),
        h('div', { class: 'kn-row' },
          h('button', { type: 'button', class: 'kn-btn', onclick: () => restart() }, icon(RotateCcw), 'Go again'), on));
      said.textContent = `${headline}. ${clock(run.time)}. ${note}`;
      // Let the arrival land first, and don't put a button under a moving thumb.
      setTimeout(() => { if (finished && !ac.signal.aborted) { end.hidden = false; on.focus({ preventScroll: true }); } }, 650);
    }

    const at = (e: PointerEvent) => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    const opts = { signal: ac.signal };
    canvas.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      canvas.setPointerCapture(e.pointerId);
      fingers.push({ id: e.pointerId, ...at(e) });
      sound.wake();
      hint.classList.add('is-gone');
    }, opts);
    canvas.addEventListener('pointermove', (e) => { const f = fingers.find((q) => q.id === e.pointerId); if (f) Object.assign(f, at(e)); }, opts);
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
      canvas.addEventListener(type, (e) => { fingers = fingers.filter((q) => q.id !== e.pointerId); }, opts);
    }
    canvas.addEventListener('contextmenu', (e) => e.preventDefault(), opts);

    const down = new Set<string>();
    const steer = () => run.keys?.(+down.has('ArrowRight') - +down.has('ArrowLeft'), +down.has('ArrowUp') - +down.has('ArrowDown'));
    addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'Escape') menu();
      else if (e.key === 'r' || e.key === 'R') restart();
      else if (run.keys && e.key.startsWith('Arrow')) { e.preventDefault(); down.add(e.key); steer(); hint.classList.add('is-gone'); }
    }, opts);
    addEventListener('keyup', (e) => { if (down.delete(e.key)) steer(); }, opts);
    addEventListener('blur', () => { down.clear(); steer(); fingers = []; }, opts);
    document.addEventListener('visibilitychange', () => { if (document.hidden) { fingers = []; sound.rush(0, 0); } }, opts);

    const stop = loop((dt) => {
      const now = fingers[fingers.length - 1] ?? null;
      if (now && now.id !== holding) { fresh = true; from = { x: now.x, y: now.y }; }
      holding = now ? now.id : -1;
      if (!now) from = null;
      owed += dt;
      const steps = Math.floor(owed / STEP);
      owed -= steps * STEP;
      // Spread the finger's movement over the steps, so a stroke is smooth at any frame rate.
      for (let i = 1; i <= steps; i++) {
        const t = i / steps;
        run.step(now && from && { x: from.x + (now.x - from.x) * t, y: from.y + (now.y - from.y) * t }, fresh);
        fresh = false;
      }
      if (now && steps) from = { x: now.x, y: now.y };
      const { ctx, w, h: hh } = fit(canvas);
      run.draw(ctx, w, hh, dt);
      const text = run.reading?.() ?? clock(run.time);
      if (time.textContent !== text) time.textContent = text;
      if (run.score && run.score > top) { top = run.score; remember(`${toy.id}.${level}`, String(top)); }
      if (run.done && !finished) finish();
    });

    leave = () => { stop(); ac.abort(); };
  }

  const asked = new URLSearchParams(location.hash.split('?')[1] ?? '');
  const toy = toys.find((t) => t.id === asked.get('game')), level = Number(asked.get('level') ?? 1) - 1;
  if (toy?.levels[level]) play(toy, level);
  else menu();

  return () => leave();
};
