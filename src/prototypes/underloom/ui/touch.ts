/** Thumbs. A floating stick on the left, look anywhere on the right, and a cluster of named buttons under the right thumb. */
import { ArrowUp, Bell, ChevronsDown, ChevronsRight, Crosshair, Flame, Hand, Map as MapIcon, Menu as MenuIcon, Pin, ScanSearch, Spline, Swords, Wrench, HeartPulse } from 'lucide';
import { h } from '../../../lib/dom';
import { icon, type IconNode } from '../../../lib/icon';
import type { Action } from '../game/input';
import type { Game } from '../game/types';
import { tapDrops } from './parts';

const TURN = 0.0062; // radians per pixel of thumb
const REACH = 50; // stick radius, px

export function makeTouch(host: HTMLElement, game: Game, onmenu: () => void, onbench: () => void, onmap: () => void) {
  const { input } = game,
    v = input.virtual;
  const nub = h('span', { class: 'ul-nub' }),
    stick = h('div', { class: 'ul-stick', 'aria-hidden': 'true' }, nub);
  const walk = h('div', { class: 'ul-walk' }, stick),
    look = h('div', { class: 'ul-look' }),
    thumbs = h('div', { class: 'ul-thumbs', role: 'group', 'aria-label': 'Actions' });
  const top = h('div', { class: 'ul-touch-top' });
  const el = h('div', { class: 'ul-touch', hidden: true }, walk, look, thumbs, top);
  host.append(el);

  let shown = false;
  /** Actions to let go of after they've been seen by one step. */
  const pulses: { a: Action; steps: number; then?: () => void }[] = [];
  const held = new Map<Action, number>();
  const caps = new Map<Action, HTMLButtonElement>();

  /* ---------- walking ---------- */
  let walkId = -1,
    ox = 0,
    oy = 0;
  const place = (x: number, y: number) => {
    const r = el.getBoundingClientRect();
    stick.style.transform = `translate(${x - r.left}px, ${y - r.top}px)`;
  };
  walk.addEventListener('pointerdown', (e) => {
    if (walkId !== -1) return;
    walkId = e.pointerId;
    walk.setPointerCapture(e.pointerId);
    ox = e.clientX;
    oy = e.clientY;
    place(ox, oy);
    nub.style.transform = '';
    stick.classList.add('is-on');
  });
  walk.addEventListener('pointermove', (e) => {
    if (e.pointerId !== walkId) return;
    let dx = e.clientX - ox,
      dy = e.clientY - oy;
    const d = Math.hypot(dx, dy);
    if (d > REACH * 1.6) {
      // the stick follows a thumb that has wandered off
      ox += dx * (1 - (REACH * 1.6) / d);
      oy += dy * (1 - (REACH * 1.6) / d);
      dx = e.clientX - ox;
      dy = e.clientY - oy;
      place(ox, oy);
    }
    const m = Math.hypot(dx, dy) || 1,
      k = Math.min(1, m / REACH),
      push = k < 0.16 ? 0 : (k - 0.16) / 0.84;
    v.x = (dx / m) * push;
    v.y = (-dy / m) * push;
    nub.style.transform = `translate(${(dx / m) * k * REACH}px, ${(dy / m) * k * REACH}px)`;
  });
  const stopWalk = (e: PointerEvent) => {
    if (e.pointerId !== walkId) return;
    walkId = -1;
    v.x = v.y = 0;
    stick.classList.remove('is-on');
    if (running) run(false);
  };
  walk.addEventListener('pointerup', stopWalk);
  walk.addEventListener('pointercancel', stopWalk);

  /* ---------- looking ---------- */
  const eyes = new Map<number, { x: number; y: number; slack: number }>();
  function follow(node: HTMLElement, slack: number) {
    node.addEventListener('pointerdown', (e) => {
      eyes.set(e.pointerId, { x: e.clientX, y: e.clientY, slack });
      node.setPointerCapture(e.pointerId);
    });
    node.addEventListener('pointermove', (e) => {
      const p = eyes.get(e.pointerId);
      if (!p) return;
      const dx = e.clientX - p.x,
        dy = e.clientY - p.y,
        d = Math.hypot(dx, dy);
      // a button only turns the camera once the thumb has clearly moved, and then by what's past the slack
      if (d < p.slack) return;
      const k = p.slack > 0 ? 1 - p.slack / d : 1;
      p.slack = 0;
      v.lookX += dx * k * TURN;
      v.lookY += dy * k * TURN;
      p.x = e.clientX;
      p.y = e.clientY;
    });
    const stop = (e: PointerEvent) => eyes.delete(e.pointerId);
    node.addEventListener('pointerup', stop);
    node.addEventListener('pointercancel', stop);
  }
  follow(look, 0);

  /* ---------- buttons ---------- */
  let running = false,
    calling = false;
  function run(on: boolean) {
    running = on;
    caps.get('dash')!.classList.toggle('is-on', on);
    if (!on) v.down.delete('dash');
  }
  function make(a: Action, label: string, glyph: IconNode, how: 'hold' | 'flip' = 'hold') {
    const b = h('button', { type: 'button', class: `ul-thumb ul-thumb-${a}` }, icon(glyph, 20) as unknown as Node, h('span', {}, label));
    if (how === 'flip') b.setAttribute('aria-pressed', 'false');
    caps.set(a, b);
    follow(b, a === 'aim' ? 4 : 12);
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      b.classList.add('is-down');
      if (navigator.vibrate) navigator.vibrate(6);
      if (how === 'flip') {
        const on = !v.down.has(a);
        if (on) v.down.add(a);
        else v.down.delete(a);
        b.setAttribute('aria-pressed', String(on));
        return;
      }
      held.set(a, performance.now());
      if (a === 'dash' && running) {
        // already running: let go for a step so this counts as a fresh press
        run(false);
        pulses.push({ a, steps: 2, then: () => held.has('dash') && v.down.add('dash') });
      } else v.down.add(a);
    });
    const up = () => {
      b.classList.remove('is-down');
      if (how === 'flip' || !held.has(a)) return;
      const long = performance.now() - held.get(a)! > 320;
      held.delete(a);
      // Dash held while walking keeps you running, so the thumb is free to jump.
      if (a === 'dash' && long && walkId !== -1) return run(true);
      // a quick tap must be seen by at least one step
      pulses.push({ a, steps: a === 'use' && calling ? 34 : 2, then: () => !held.has(a) && !(a === 'dash' && running) && v.down.delete(a) });
    };
    b.addEventListener('pointerup', up);
    b.addEventListener('pointercancel', up);
    b.addEventListener('contextmenu', (e) => e.preventDefault());
    // switch and keyboard users arrive as a click with no pointer
    b.addEventListener('click', (e) => {
      if (e.detail !== 0) return;
      v.down.add(a);
      pulses.push({ a, steps: 3, then: () => v.down.delete(a) });
    });
    thumbs.append(b);
    return b;
  }
  make('jump', 'Jump', ArrowUp);
  make('strike', 'Strike', Swords);
  make('line', 'Line', Spline);
  make('dash', 'Dash', ChevronsRight);
  make('aim', 'Pin', Pin);
  make('lens', 'Lens', ScanSearch, 'flip');
  make('mend', 'Mend', HeartPulse);
  make('crouch', 'Crouch', ChevronsDown, 'flip');
  make('toll', 'Bell', Bell);
  make('wick', 'Lamp', Flame);
  const use = make('use', 'Use', Hand),
    lock = make('lock', 'Lock', Crosshair);
  use.classList.add('is-maybe');
  lock.classList.add('is-maybe');
  /** A thumb's worth of screen is only given to what the hero can do. */
  const NEEDS: [Action, string][] = [
    ['line', 'catch'],
    ['aim', 'tacking'],
    ['toll', 'toll'],
    ['wick', 'wick'],
  ];
  const pause = h('button', { type: 'button', class: 'ul-thumb ul-thumb-menu', onclick: onmenu }, icon(MenuIcon, 20) as unknown as Node, h('span', {}, 'Menu'));
  const bench = h('button', { type: 'button', class: 'ul-thumb ul-thumb-bench', onclick: onbench }, icon(Wrench, 20) as unknown as Node, h('span', {}, 'Bench'));
  const map = h('button', { type: 'button', class: 'ul-thumb ul-thumb-map', onclick: onmap }, icon(MapIcon, 20) as unknown as Node, h('span', {}, 'Map'));
  top.append(pause, map, bench);

  function letGo() {
    v.down.clear();
    held.clear();
    v.x = v.y = 0;
    walkId = -1;
    eyes.clear();
    pulses.length = 0;
    running = false;
    stick.classList.remove('is-on');
    for (const b of caps.values()) {
      b.classList.remove('is-down', 'is-on');
      if (b.hasAttribute('aria-pressed')) b.setAttribute('aria-pressed', 'false');
    }
  }
  return {
    el,
    /** Tap an action from elsewhere, e.g. the prompt that hangs on a thing. */
    tap(a: Action) {
      v.down.add(a);
      pulses.push({ a, steps: 3, then: () => v.down.delete(a) });
    },
    update(busy: boolean, near: boolean) {
      const want = input.device === 'touch' && !busy;
      if (want !== shown) {
        shown = want;
        el.hidden = !want;
        letGo();
      }
      for (let i = pulses.length; i--; )
        if (--pulses[i].steps <= 0) {
          pulses[i].then?.();
          pulses.splice(i, 1);
        }
      if (!shown) return;
      const p = game.player;
      // Empty hands and pins out there: holding Use calls them home, so one tap here holds it for you.
      const out = !p.using && !p.carrying && p.pins < p.pinsMax;
      calling = out;
      use.classList.toggle('is-off', !p.using && !p.carrying && !out);
      const word = out ? 'Recall' : tapDrops(p) ? 'Drop' : 'Use';
      if (use.lastElementChild!.textContent !== word) use.lastElementChild!.textContent = word;
      caps.get('strike')!.lastElementChild!.textContent = p.carrying ? 'Throw' : 'Strike';
      for (const [a, id] of NEEDS) caps.get(a)!.classList.toggle('is-off', !p.has(id));
      lock.classList.toggle('is-off', !near && !p.lock);
      lock.classList.toggle('is-on', !!p.lock);
      const lens = caps.get('lens')!;
      // the hero can be made to drop the lens; the button must not go on claiming it's up
      if (lens.getAttribute('aria-pressed') === 'true' && !v.down.has('lens')) lens.setAttribute('aria-pressed', 'false');
      bench.hidden = game.area.id !== 'sampler';
      map.hidden = !bench.hidden || game.area.id === 'dream';
    },
    letGo,
    dispose() {
      letGo();
      el.remove();
    },
  };
}
