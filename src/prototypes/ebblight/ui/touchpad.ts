// The on-screen touch pad (ENGINE.md section 7 assignment 11; CREATURES.md 3.4; RULINGS R8).
// Left thumb: an analog move pad 120 px across (80 px in the compact layout, R13), with a
// deflection ring at half travel (under it is sneak). Right thumb: labelled verb buttons, Jump
// (largest, lowest), Eat, and the glow rocker of two stacked buttons, Brighten and Dim, with the
// glow's level as a gauge strip along the rocker's inner edge (R13: neither face is filled). The pad's state goes to player/input.ts through `InputSource.pad()`; read() merges it
// with the keys. Only ui/shell.ts imports this file.
//
// Pointer handling: each control captures its own pointer, so two thumbs work at once. A
// pointerdown is the press (the held state and the edge); pointerup, pointercancel and lost
// capture release it. Clicks with `detail === 0` (Enter or Space on a focused button) are taps:
// they hand over a *Pressed edge only. `touch-action: none` is set on the pad's controls only.
import { h } from '../../../lib/dom';
import type { Input, InputSource } from '../contracts';

type Btn = 'jump' | 'eat' | 'glowUp' | 'glowDown';
const EDGE: Readonly<Record<Btn, 'jumpPressed' | 'eatPressed' | 'glowUpPressed' | 'glowDownPressed'>> = {
  jump: 'jumpPressed', eat: 'eatPressed', glowUp: 'glowUpPressed', glowDown: 'glowDownPressed',
};

/** The dead zone and the sneak ring, as fractions of the pad's travel (half its width, read on
 *  each press, so the compact 80 px pad works the same as the 120 px one). */
const DEAD = 0.1;
const SNEAK = 0.5;

export interface Touchpad {
  readonly move: HTMLElement;          // the left cluster: the move pad and its label
  readonly buttons: HTMLElement;       // the right cluster: Brighten, Dim, Eat, Jump
  setGlow(g: number): void;            // 0..1, the rocker's fill
  setEnabled(on: boolean): void;       // off while booting, paused or failed: releases everything
  release(): void;                     // let go of every control and hand a neutral state over
}

export function createTouchpad(input: InputSource, signal: AbortSignal): Touchpad {
  const state: Partial<Input> = { moveX: 0, moveY: 0, jump: false, eat: false, glowUp: false, glowDown: false };
  let enabled = false;
  const send = (edge?: Btn) => {
    if (edge) input.pad({ ...state, [EDGE[edge]]: true });
    else input.pad({ ...state });
  };

  /* ---------- the move pad ---------- */
  const knob = h('span', { class: 'eb-pad-knob', 'aria-hidden': 'true' });
  const ring = h('span', { class: 'eb-pad-ring', 'aria-hidden': 'true' });
  const padLabel = h('span', { class: 'eb-pad-label', 'aria-hidden': 'true' }, 'Move');
  const pad = h('div', {
    class: 'eb-pad',
    role: 'group',
    'aria-label': 'Move pad. Drag to move, climb and swim; inside the ring you sneak. On a keyboard use the arrow keys.',
  }, ring, knob);
  const move = h('div', { class: 'eb-move is-off' }, pad, padLabel);

  let padPointer = -1;
  let travel = 60;
  const setMove = (x: number, y: number) => {
    const d = Math.hypot(x, y);
    const out = d > 1 ? 1 / d : 1;
    let mx = x * out, my = y * out;
    const defl = d * out;
    if (defl < DEAD) mx = my = 0;
    state.moveX = mx;
    state.moveY = my;
    knob.style.transform = `translate(${(x * out * travel).toFixed(1)}px, ${(y * out * travel).toFixed(1)}px)`;
    const sneaking = defl >= DEAD && defl < SNEAK;
    pad.classList.toggle('is-sneak', sneaking);
    pad.classList.toggle('is-run', defl >= SNEAK);
    padLabel.textContent = sneaking ? 'Sneak' : 'Move';
    send();
  };
  const padAt = (e: PointerEvent) => {
    const r = pad.getBoundingClientRect();
    travel = r.width > 0 ? r.width / 2 : 60;
    setMove((e.clientX - (r.left + r.width / 2)) / travel, (e.clientY - (r.top + r.height / 2)) / travel);
  };
  const padUp = (e: PointerEvent) => {
    if (e.pointerId !== padPointer) return;
    padPointer = -1;
    pad.classList.remove('is-held');
    setMove(0, 0);
  };
  pad.addEventListener('pointerdown', (e) => {
    if (!enabled || padPointer !== -1) return;
    e.preventDefault();
    padPointer = e.pointerId;
    pad.setPointerCapture(e.pointerId);
    pad.classList.add('is-held');
    padAt(e);
  }, { signal });
  pad.addEventListener('pointermove', (e) => { if (e.pointerId === padPointer) padAt(e); }, { signal });
  pad.addEventListener('pointerup', padUp, { signal });
  pad.addEventListener('pointercancel', padUp, { signal });
  pad.addEventListener('lostpointercapture', padUp, { signal });

  /* ---------- the buttons ---------- */
  const held: Record<Btn, number> = { jump: -1, eat: -1, glowUp: -1, glowDown: -1 };
  const btnEls = {} as Record<Btn, HTMLButtonElement>;
  const button = (b: Btn, label: string, cls: string, hint: string) => {
    const el = h('button', { type: 'button', class: `eb-btn eb-pad-btn ${cls}`, 'aria-keyshortcuts': hint }, h('span', {}, label));
    const up = (e: PointerEvent) => {
      if (e.pointerId !== held[b]) return;
      held[b] = -1;
      el.classList.remove('is-held');
      state[b] = false;
      send();
    };
    el.addEventListener('pointerdown', (e) => {
      if (!enabled || held[b] !== -1) return;
      e.preventDefault();                          // no focus, no text selection: the keys stay the game's
      held[b] = e.pointerId;
      el.setPointerCapture(e.pointerId);
      el.classList.add('is-held');
      state[b] = true;
      send();
    }, { signal });
    el.addEventListener('pointerup', up, { signal });
    el.addEventListener('pointercancel', up, { signal });
    el.addEventListener('lostpointercapture', up, { signal });
    el.addEventListener('click', (e) => {
      // Keyboard activation of a focused pad button: a tap, an edge without a hold.
      if (e.detail === 0 && enabled && held[b] === -1) send(b);
    }, { signal });
    el.addEventListener('contextmenu', (e) => e.preventDefault(), { signal });
    el.disabled = true;                            // until the shell enables the pad after boot
    btnEls[b] = el;
    return el;
  };

  // The glow read-out (CREATURES.md 3.4, R13): a level strip in its track, not a button face.
  const fill = h('span', { class: 'eb-rocker-level' });
  const gauge = h('span', { class: 'eb-rocker-gauge', 'aria-hidden': 'true' }, fill);
  const rocker = h('div', { class: 'eb-rocker', role: 'group', 'aria-label': 'Glow' },
    gauge,
    button('glowUp', 'Brighten', 'eb-btn-brighten', 'C K'),
    button('glowDown', 'Dim', 'eb-btn-dim', 'V L'),
  );
  const buttons = h('div', { class: 'eb-buttons is-off', role: 'group', 'aria-label': 'Actions' },
    rocker,
    button('eat', 'Eat', 'eb-btn-eat', 'X J'),
    button('jump', 'Jump', 'eb-btn-jump', 'Space Z'),
  );
  pad.addEventListener('contextmenu', (e) => e.preventDefault(), { signal });

  const release = () => {
    padPointer = -1;
    pad.classList.remove('is-held', 'is-sneak', 'is-run');
    knob.style.transform = '';
    padLabel.textContent = 'Move';
    for (const b of Object.keys(held) as Btn[]) {
      held[b] = -1;
      state[b] = false;
      btnEls[b].classList.remove('is-held');
    }
    state.moveX = 0;
    state.moveY = 0;
    send();
  };
  addEventListener('blur', release, { signal });
  signal.addEventListener('abort', () => input.pad({}), { once: true });

  let lastFill = -1;
  return {
    move,
    buttons,
    setGlow(g) {
      const v = Math.round((g !== g ? 0 : g < 0 ? 0 : g > 1 ? 1 : g) * 100);
      if (v === lastFill) return;
      lastFill = v;
      fill.style.transform = `scaleY(${v / 100})`;
      rocker.dataset.glow = String(v);
      rocker.setAttribute('aria-label', `Glow, ${v} percent`);
    },
    setEnabled(on) {
      if (on === enabled) return;
      enabled = on;
      if (!on) release();
      move.classList.toggle('is-off', !on);
      buttons.classList.toggle('is-off', !on);
      for (const el of Object.values(btnEls)) el.disabled = !on;
    },
    release,
  };
}
