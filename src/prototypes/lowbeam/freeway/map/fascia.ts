import { h } from '../../../../lib/dom.ts';

/** The disc loader and printed markings sit outside the LCD. Only the
 * encoder and the illuminated keys below the glass take input. */
export function nameplate(direction: string) {
  return h('div', { class: 'lb-map-plate', 'aria-hidden': 'true' },
    h('i', { class: 'lb-map-screw' }),
    h('span', { class: 'lb-map-make' }, h('i'), 'Lowbeam'),
    h('span', { class: 'lb-map-system' }, 'Car navigation system'),
    h('div', { class: 'lb-map-loader' }, h('i'), h('span', {}, 'Map disc')),
    h('span', { class: 'lb-map-direction' }, direction),
    h('span', { class: 'lb-map-fix' }, h('i'), 'GPS'),
    h('b', {}, 'NV-97'),
    h('i', { class: 'lb-map-screw' }));
}

export function encoder() {
  return h('span', { class: 'lb-map-dial', 'aria-hidden': 'true' },
    h('i', { class: 'lb-map-knurl' }, h('i')),
    h('span', { class: 'lb-map-cap' }, h('small', {}, 'Push'), 'Enter'));
}

/** A detent is 18 degrees. A drag starting on the press cap can also be
 * linear, so a thumb need not trace a precise circle on a small screen. */
export function connectDial(key: HTMLButtonElement, dial: HTMLElement, browse: (step: number) => void, signal: AbortSignal) {
  type Turn = {
    id: number; x: number; y: number; cx: number; cy: number; radius: number;
    angle: number; travel: number; linear: boolean;
  };
  let turn: Turn | undefined;
  let dragged = false, angle = 0, wheel = 0;
  const detent = Math.PI / 10;
  key.addEventListener('pointerdown', e => {
    if (e.button !== 0 || !e.isPrimary) return;
    release();
    dragged = false;
    if (!dial.contains(e.target as Node)) return;
    const r = dial.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const x = e.clientX, y = e.clientY;
    turn = { id: e.pointerId, cx, cy, x, y, radius: r.width / 2, travel: 0,
      angle: Math.atan2(y - cy, x - cx), linear: Math.hypot(y - cy, x - cx) < r.width * .27 };
    key.setPointerCapture(e.pointerId);
  }, { signal });
  key.addEventListener('pointermove', e => {
    const t = turn;
    if (!t || t.id !== e.pointerId) return;
    const dx = e.clientX - t.x, dy = e.clientY - t.y;
    if (!dragged && Math.hypot(dx, dy) < 5) return;
    dragged = true;
    key.setAttribute('data-turning', '');
    const x = e.clientX - t.cx, y = e.clientY - t.cy;
    const next = Math.atan2(y, x), delta = next - t.angle;
    if (t.linear) t.travel += (Math.abs(dx) > Math.abs(dy) ? dx : -dy) / 17;
    else if (Math.hypot(x, y) > t.radius * .25) t.travel += Math.atan2(Math.sin(delta), Math.cos(delta)) / detent;
    t.x = e.clientX; t.y = e.clientY; t.angle = next;
    const steps = Math.trunc(t.travel);
    if (steps) { t.travel -= steps; browse(steps); }
  }, { signal });
  function release() { turn = undefined; key.removeAttribute('data-turning'); }
  const ended = (e: PointerEvent) => { if (e.pointerId === turn?.id) release(); };
  key.addEventListener('pointerup', ended, { signal });
  key.addEventListener('lostpointercapture', ended, { signal });
  key.addEventListener('pointercancel', ended, { signal });
  window.addEventListener('blur', release, { signal });
  // A quick tap just after turning the ring can lose the browser's
  // compatibility click. Own that tap on the cap and cancel its mouse
  // emulation before the paused game can receive it underneath.
  let tap: number | undefined;
  key.addEventListener('touchstart', e => {
    tap = undefined;
    if (!dial.contains(e.target as Node) || e.touches.length !== 1 || !e.cancelable) return;
    e.preventDefault();
    tap = e.touches[0].identifier;
  }, { signal, passive: false });
  key.addEventListener('touchcancel', () => { tap = undefined; }, { signal });
  key.addEventListener('touchend', e => {
    if (tap === undefined) return;
    const press = !dragged && !e.touches.length && tap === e.changedTouches[0]?.identifier;
    tap = undefined;
    if (e.cancelable) e.preventDefault();
    if (press) key.click();
  }, { signal, passive: false });
  key.addEventListener('click', e => {
    if (dragged && e.detail > 0) { e.preventDefault(); e.stopImmediatePropagation(); }
    dragged = false;
  }, { signal, capture: true });
  key.addEventListener('wheel', e => {
    e.preventDefault();
    const delta = e.deltaY || e.deltaX;
    wheel = Math.sign(wheel) === Math.sign(delta) ? wheel + delta : delta;
    if (e.deltaMode || Math.abs(wheel) >= 32) {
      browse(Math.sign(delta));
      wheel = 0;
    }
  }, { signal, passive: false });
  return (steps: number) => {
    angle += steps * 18;
    dial.style.setProperty('--turn', angle + 'deg');
  };
}

/** Keyboard and pad inputs light the same key as a finger press. Use the
 * paused drive's clock, so the unit has no separate timers or frame loop. */
export function keyLights() {
  let lit: HTMLElement | undefined, left = 0;
  return {
    press(el: HTMLElement | undefined) {
      if (!el) return;
      if (el !== lit) {
        lit?.removeAttribute('data-lit');
        lit = el;
        el.setAttribute('data-lit', '');
      }
      left = .14;
    },
    tick(dt: number) {
      if (lit && (left -= dt) <= 0) {
        lit.removeAttribute('data-lit');
        lit = undefined;
      }
    },
  };
}
