type Actions = {
  browse(step: number): void;
  filter(step: number): void;
  confirm(): void;
  back(): void;
  dismiss(): void;
  clear(): void;
  nearestFuel(): void;
  pan(x: number, y: number): void;
  zoom(amount: number): void;
  locate(): void;
  followRoute(): void;
  home(): void;
};

export function controls(root: HTMLElement, a: Actions, signal: AbortSignal) {
  const keys = new Set<string>();
  const input = (source: string) => { if (root.dataset.input !== source) root.dataset.input = source; };
  root.addEventListener('pointerdown', e => input(e.pointerType === 'touch' ? 'touch' : 'keys'), { signal });
  root.addEventListener('wheel', () => input('keys'), { signal, capture: true, passive: true });
  window.addEventListener('keydown', e => {
    if (e.altKey || e.metaKey || e.ctrlKey || e.isComposing) return;
    input('keys');
    const key = e.code;
    if (key === 'Tab') {
      const buttons = [...root.querySelectorAll<HTMLButtonElement>('button:not(:disabled):not([tabindex="-1"])')]
        .filter(b => b.getClientRects().length && !b.closest('[inert]'));
      const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
      if (index === -1 || (e.shiftKey ? index === 0 : index === buttons.length - 1)) {
        e.preventDefault();
        buttons[e.shiftKey ? buttons.length - 1 : 0]?.focus({ preventScroll: true });
      }
      return;
    }
    if (['Enter', 'Space', 'NumpadEnter'].includes(key) && document.activeElement instanceof HTMLButtonElement
        && root.contains(document.activeElement)) {
      // Use the native activation for Tab focus, including the Back button.
      if (e.repeat) e.preventDefault();
      e.stopPropagation();
      return;
    }
    const once = (fn: () => void) => { if (!e.repeat) fn(); };
    switch (key) {
      case 'Escape': once(a.back); break;
      case 'KeyM': once(a.dismiss); break;
      case 'Enter': case 'NumpadEnter': case 'Space': once(a.confirm); break;
      case 'KeyX': once(a.clear); break;
      case 'ArrowDown': a.browse(1); break;
      case 'ArrowUp': a.browse(-1); break;
      case 'ArrowLeft': a.filter(-1); break;
      case 'ArrowRight': a.filter(1); break;
      case 'Equal': case 'NumpadAdd': a.zoom(1.32); break;
      case 'Minus': case 'NumpadSubtract': a.zoom(1 / 1.32); break;
      case 'Home': case 'Digit0': once(a.home); break;
      case 'KeyF': once(a.locate); break;
      case 'KeyG': once(a.nearestFuel); break;
      case 'KeyR': once(a.followRoute); break;
      case 'KeyW': case 'KeyA': case 'KeyS': case 'KeyD': keys.add(key); break;
      default: return;
    }
    e.preventDefault();
    e.stopImmediatePropagation();
  }, { signal, capture: true });
  window.addEventListener('keyup', e => keys.delete(e.code), { signal, capture: true });

  // Snapshot already-held driving inputs (especially View/Select) on entry.
  // Also require neutral on the axes so a held throttle cannot zoom the map.
  function pad() {
    try { return navigator.getGamepads?.().find(p => p?.connected && p.buttons.length >= 12); }
    catch { return undefined; }
  }
  const held = (p: Gamepad, i: number) => !!p.buttons[i]?.pressed || p.buttons[i]?.value > .5;
  const bits = (p: Gamepad) => p.buttons.reduce((v, _, i) => held(p, i) ? v | (1 << i) : v, 0);
  const initial = pad();
  let previous = initial ? bits(initial) : 0, index = initial?.index;
  let ready = false, lastStep = 0, repeat = 0;
  let dpadReady = !initial || (!held(initial, 12) && !held(initial, 13));
  window.addEventListener('blur', () => { keys.clear(); ready = false; index = undefined; }, { signal });

  return (dt: number) => {
    const key = (code: string) => Number(keys.has('Key' + code));
    const dx = key('D') - key('A'), dy = key('S') - key('W');
    if (dx || dy) a.pan(dx * dt * 510, dy * dt * 510);
    const p = pad();
    if (!p) { index = undefined; ready = false; return; }
    const mask = bits(p);
    if (p.index !== index) { index = p.index; previous = mask; ready = false; dpadReady = false; }
    const hit = mask & ~previous;
    previous = mask;
    const axis = (i: number) => Math.abs(p.axes[i] || 0) > .23 ? p.axes[i] : 0;
    const x = axis(0), y = axis(1), zoom = (p.buttons[7]?.value || 0) - (p.buttons[6]?.value || 0);
    if (!x && !y && Math.abs(zoom) < .12) ready = true;
    if (hit || (ready && (x || y || Math.abs(zoom) > .12))) input('pad');
    const pressed = (id: number) => hit & (1 << id);
    if (pressed(8)) return a.dismiss();
    if (pressed(9)) return a.nearestFuel();
    if (pressed(1)) return a.back();
    if (pressed(0)) return a.confirm();
    if (pressed(2)) return a.clear();
    if (pressed(3)) a.locate();
    if (pressed(10)) a.home();
    if (pressed(11)) a.followRoute();
    if (pressed(14) || pressed(4)) a.filter(-1);
    if (pressed(15) || pressed(5)) a.filter(1);
    const step = Number(held(p, 13)) - Number(held(p, 12));
    repeat -= dt;
    if (!step) dpadReady = true;
    if (dpadReady && step && (step !== lastStep || repeat <= 0)) {
      a.browse(step);
      repeat = step !== lastStep ? .38 : .14;
    }
    lastStep = step;
    if (ready && (x || y)) a.pan(x * dt * 570, y * dt * 570);
    if (ready && Math.abs(zoom) > .12) a.zoom(Math.exp(zoom * dt * 1.95));
  };
}
