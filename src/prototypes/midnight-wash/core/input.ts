import { clamp } from './rng';
import type { DriveInput } from './types';

export type InputMode = 'keys' | 'touch' | 'pad';
export type TouchId = 'boost' | 'brake' | 'flash';
/** A round touch button, in CSS px from the top left of the game's box. Input decides where it is and whether it's down; ui/ draws it there. */
export interface TouchButton { id: TouchId; x: number; y: number; r: number; down: boolean; show: boolean }
/** For ui/ to draw. All in CSS px from the top left of the game's box. */
export interface TouchState {
  /** The left thumb: where it went down (x0, y0), where it is, and how far from x0 is full lock. `on` false = nobody's steering. */
  steer: { on: boolean; x0: number; y0: number; x: number; y: number; reach: number; /** -1…1 after the curve. */ value: number };
  /**
   * boost: hold to spend nerve. brake: hold to slow; steer hard while holding it and the car slides (that's the handbrake).
   * flash: only `show`n when it does something, see Input.offerFlash.
   */
  buttons: TouchButton[];
}

const DEAD = 0.14;

/** Keys, touch and gamepad, boiled down to one DriveInput a frame. Whichever was used last is `mode`. */
export class Input {
  readonly state: DriveInput = { steer: 0, throttle: 0, brake: 0, slide: false, boost: false, flash: false, lookBack: false };
  mode: InputMode = 'keys';
  readonly touch: TouchState;
  /** Touches and driving keys are only taken while this is true. Set it false for menus, so their buttons and arrows work. */
  get driving(): boolean { return this.wheel; }
  /** Whatever's already held down when the road starts counts from the first frame: nobody lets go of W to press it again. (Not boost, slide or flash: those you ask for.) */
  set driving(on: boolean) { if (on && !this.wheel) for (const k of this.pressed) if (/^(Arrow\w+|Key[WASD])$/.test(k)) this.keys.add(k); this.wheel = on; }
  private wheel = true;
  /** Always on the throttle, for anyone who'd rather not hold a key down. Touch does this anyway. */
  autoThrottle = false;
  /** 0.6 calm … 1.6 twitchy. Touch and stick only. */
  sensitivity = 1;
  /** Called when `mode` changes, so hints can switch. */
  onMode: (mode: InputMode) => void = () => {};
  private keys = new Set<string>(); /** Every key that's physically down, menus or not. */ private pressed = new Set<string>();
  private thumb = -1;
  private fingers = new Map<number, TouchButton>();
  private flashNow = false; private padFlash = false;

  constructor(private surface: HTMLElement, signal: AbortSignal) {
    const b = (id: TouchId, show = true): TouchButton => ({ id, x: 0, y: 0, r: 40, down: false, show });
    this.touch = { steer: { on: false, x0: 0, y0: 0, x: 0, y: 0, reach: 64, value: 0 }, buttons: [b('boost'), b('brake'), b('flash', false)] };
    const typing = (e: Event): boolean => !!(e.target as HTMLElement | null)?.closest?.('input, textarea, select');
    // Listens first and misses nothing: the pages swallow some keys before they get any further, and a key that went up unheard would stick.
    addEventListener('keydown', (e) => { if (!typing(e) && !e.metaKey) this.pressed.add(e.code); }, { signal, capture: true });
    addEventListener('keyup', (e) => { this.pressed.delete(e.code); this.keys.delete(e.code); if (e.key === 'Meta') this.pressed.clear(); }, { signal, capture: true });
    addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || typing(e) || !this.driving || !/^(Arrow\w+|Space|Shift\w+|Key[WASDFC])$/.test(e.code)) return;
      this.use('keys');
      if (!e.repeat && e.code === 'KeyF') this.flashNow = true;
      this.keys.add(e.code);
      if (/^Arrow|^Space/.test(e.code) && !(e.target as HTMLElement | null)?.closest?.('button, a')) e.preventDefault();
    }, { signal });
    addEventListener('blur', () => { this.pressed.clear(); this.clear(); }, { signal });
    document.addEventListener('visibilitychange', () => { if (document.hidden) { this.pressed.clear(); this.clear(); } }, { signal });
    surface.addEventListener('pointerdown', (e) => this.down(e), { signal });
    surface.addEventListener('pointermove', (e) => this.move(e), { signal });
    for (const end of ['pointerup', 'pointercancel'] as const) addEventListener(end, (e) => this.up(e), { signal });
    surface.addEventListener('contextmenu', (e) => { if (this.driving) e.preventDefault(); }, { signal });
    const watch = new ResizeObserver(() => this.layout()); watch.observe(surface); signal.addEventListener('abort', () => watch.disconnect());
    this.layout();
    if (matchMedia('(pointer: coarse)').matches) this.mode = 'touch';
  }

  /** Let go of everything (a menu opened, the window lost focus). */
  clear(): void {
    this.keys.clear(); this.fingers.clear(); this.thumb = -1; this.flashNow = false;
    this.touch.steer.on = false; this.touch.steer.value = 0;
    for (const b of this.touch.buttons) b.down = false;
  }
  /** Show the touch flash button while there's someone to flash at. */
  offerFlash(on: boolean): void { const f = this.touch.buttons[2]!; f.show = on; if (!on) f.down = false; }

  private use(mode: InputMode): void { if (mode !== this.mode) { this.mode = mode; this.onMode(mode); } }

  /** Big round buttons under the right thumb: boost in the corner, brake beside it, flash above (beside them both in a tall window). */
  private layout(): void {
    const w = this.surface.clientWidth || 390, h = this.surface.clientHeight || 844, wide = w > h, [boost, brake, flash] = this.touch.buttons as [TouchButton, TouchButton, TouchButton];
    // style.css may hand the notch over as --mw-safe-right / --mw-safe-bottom: env(safe-area-inset-…).
    const css = getComputedStyle(this.surface), safe = (n: string): number => parseFloat(css.getPropertyValue(n)) || 0;
    const right = Math.max(16, safe('--mw-safe-right') + 8), bottom = Math.max(wide ? 18 : 30, safe('--mw-safe-bottom') + 14);
    const r = clamp(Math.min(w, h) * 0.115, 38, 54);
    boost.r = r * 1.12; brake.r = r; flash.r = Math.max(28, r * 0.72);
    // Side by side along the bottom, whichever way up it's held: in a tall window the car swings wide just above them.
    boost.x = w - right - boost.r; boost.y = h - bottom - boost.r; brake.x = boost.x - boost.r - brake.r - (wide ? 14 : 10); brake.y = h - bottom - brake.r;
    flash.x = wide ? boost.x + 4 : brake.x - brake.r - flash.r - 10; flash.y = wide ? boost.y - boost.r - flash.r - 14 : h - bottom - flash.r;
    this.touch.steer.reach = clamp(w * (wide ? 0.09 : 0.17), 52, 84);
  }

  private down(e: PointerEvent): void {
    if (!this.driving || e.pointerType === 'mouse' || (e.target as HTMLElement).closest('button, a, input, select, [data-ui]')) return;
    const box = this.surface.getBoundingClientRect(), x = e.clientX - box.left, y = e.clientY - box.top;
    this.use('touch'); e.preventDefault();
    try { this.surface.setPointerCapture(e.pointerId); } catch { /* already gone */ }
    // The nearest button within a generous halo wins; otherwise the left half steers.
    let best: TouchButton | null = null, near = 26;
    // In the half that steers, only a touch on the button itself counts: a thumb come down to steer mustn't start a race.
    for (const b of this.touch.buttons) { if (!b.show) continue; const gap = Math.hypot(x - b.x, y - b.y) - b.r; if (gap < (b.x < box.width * 0.5 ? Math.min(near, 4) : near)) { near = gap; best = b; } }
    if (best) { best.down = true; this.fingers.set(e.pointerId, best); if (best.id === 'flash') this.flashNow = true; return; }
    const S = this.touch.steer;
    if (x < box.width * 0.5 && this.thumb < 0) { this.thumb = e.pointerId; S.on = true; S.x0 = S.x = x; S.y0 = S.y = y; S.value = 0; }
  }
  private move(e: PointerEvent): void {
    const box = this.surface.getBoundingClientRect(), x = e.clientX - box.left, y = e.clientY - box.top;
    if (e.pointerId === this.thumb) {
      const S = this.touch.steer; S.x = x; S.y = y;
      // Past full lock the middle follows the thumb, so changing your mind answers at once.
      const over = S.x - S.x0; if (Math.abs(over) > S.reach) S.x0 = S.x - Math.sign(over) * S.reach;
      S.value = curve(((S.x - S.x0) / S.reach) * this.sensitivity, 0.05);
      return;
    }
    // A thumb can roll from brake to boost without lifting.
    const on = this.fingers.get(e.pointerId);
    if (on && Math.hypot(x - on.x, y - on.y) > on.r + 10) {
      const to = this.touch.buttons.find((b) => b.show && b.id !== 'flash' && b !== on && Math.hypot(x - b.x, y - b.y) < b.r + 4);
      if (to) { this.fingers.set(e.pointerId, to); to.down = true; on.down = this.held(on); }
    }
  }
  private up(e: PointerEvent): void {
    if (e.pointerId === this.thumb) { this.thumb = -1; this.touch.steer.on = false; this.touch.steer.value = 0; }
    const b = this.fingers.get(e.pointerId);
    if (b) { this.fingers.delete(e.pointerId); b.down = this.held(b); }
  }
  private held(b: TouchButton): boolean { for (const f of this.fingers.values()) if (f === b) return true; return false; }

  /** Read once a frame, before stepping the sim. */
  poll(_dt: number): DriveInput {
    const s = this.state, pad = this.pad();
    if (this.flashNow) { s.flash = true; this.flashNow = false; }
    if (!this.driving) { s.steer = s.throttle = s.brake = 0; s.slide = s.boost = s.flash = s.lookBack = false; return s; }
    if (this.mode === 'pad' && pad) {
      const b = (i: number): number => pad.buttons[i]?.value ?? 0;
      s.steer = b(14) || b(15) ? b(15) - b(14) : curve((pad.axes[0] ?? 0) * this.sensitivity, DEAD);
      s.brake = b(6); s.throttle = Math.max(b(7), this.autoThrottle && s.brake < 0.05 ? 1 : 0);
      s.slide = b(0) > 0.5 || b(4) > 0.5; s.boost = b(5) > 0.5 || b(1) > 0.5; s.lookBack = b(11) > 0.5 || (pad.axes[3] ?? 0) > 0.75;
      const f = b(3) > 0.5 || b(2) > 0.5; if (f && !this.padFlash) s.flash = true; this.padFlash = f;
    } else if (this.mode === 'touch') {
      const [boost, brake] = this.touch.buttons as [TouchButton, TouchButton], v = Math.abs(this.touch.steer.value);
      s.steer = this.touch.steer.value; s.boost = boost.down; s.lookBack = false;
      // One button for both: straight it's the brake, leaning hard on the wheel it's the handbrake.
      s.slide = brake.down && (v > 0.6 || (s.slide && v > 0.2));
      s.brake = brake.down ? (s.slide ? 0.2 : 1) : 0; s.throttle = brake.down && !s.slide ? 0 : 1;
    } else {
      s.steer = this.key('ArrowRight', 'KeyD') - this.key('ArrowLeft', 'KeyA'); s.brake = this.key('ArrowDown', 'KeyS');
      s.throttle = this.autoThrottle ? 1 - s.brake : this.key('ArrowUp', 'KeyW');
      s.slide = this.keys.has('Space'); s.boost = !!this.key('ShiftLeft', 'ShiftRight'); s.lookBack = this.keys.has('KeyC');
    }
    return s;
  }
  /** After stepping: one-shot presses are used up. */
  done(): void { this.state.flash = false; }

  private key(a: string, b: string): number { return this.keys.has(a) || this.keys.has(b) ? 1 : 0; }
  private pad(): Gamepad | null {
    for (const g of navigator.getGamepads?.() ?? []) {
      if (!g?.connected) continue;
      if (this.mode !== 'pad' && (g.buttons.some((b) => b.pressed) || Math.abs(g.axes[0] ?? 0) > 0.4)) this.use('pad');
      return g;
    }
    if (this.mode === 'pad') this.use('keys');
    return null;
  }
}

/** Fine near the middle, everything at the end. */
function curve(v: number, dead: number): number {
  const a = clamp((Math.abs(v) - dead) / (1 - dead), 0, 1);
  return Math.sign(v) * (0.55 * a + 0.45 * a * a);
}
