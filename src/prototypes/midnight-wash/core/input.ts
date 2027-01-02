import { clamp } from './rng';
import type { DriveInput } from './types';

export type InputMode = 'keys' | 'touch' | 'pad';
export type TouchId = 'gas' | 'brake' | 'flash' | 'look';
/** Something painted for a thumb, in CSS px from the top left of the game's box: the picture is x, y, w, h, and what it hears is a good deal wider. */
export interface TouchPad { id: TouchId; x: number; y: number; w: number; h: number; down: boolean; show: boolean }
/** For ui/pedals.ts to draw. Input decides where things are and what's being done to them. */
export interface TouchState {
  /** The left thumb: where it went down (x0, y0), where it is, and how far from x0 is full lock. `on` false = nobody's steering. */
  steer: { on: boolean; x0: number; y0: number; x: number; y: number; reach: number; /** -1…1 after the curve. */ value: number };
  gas: TouchPad; brake: TouchPad;
  /** There while there's somebody to flash at, and somebody behind to look at: see `offer`. */
  flash: TouchPad; look: TouchPad;
  /** How far down the gas is, 0…1. */
  push: number;
  /** How hard the brake's being squeezed, 0…1. */
  squeeze: number;
  /** The thumb has slid up past the top of the gas pedal: it's on the floor, and that's the boost. */
  floor: boolean;
  /** The same on the brake: past its top it's the handbrake, and the back steps out. */
  hand: boolean;
  /** Goes up by one each time the layout changes. */
  laid: number;
}

const DEAD = 0.14;
/** Things a finger presses for themselves, and not to drive. */
const PRESSED = 'button, a, input, select, [data-ui]';

/** The gas pedal is flat out from halfway up: nobody can feel the edge of a picture. Right at the foot of it is a third. */
const LIGHT = 0.34, FULL = 0.5;
/** How far below the top of the picture the floor starts (the pedal's sunk a little by then), how far down you have to come to be off it again, and how far above the picture still counts, in px. */
const FLOOR = { on: 4, off: 16, tall: 76 };
/** The same for the handbrake, above the brake. `tall` is also how much room its lever gets: the lamp and the mirror sit over that. */
const LEVER = { on: 4, off: 16, tall: 46 };
/** A thumb that leaves the gas for the lamp or the mirror leaves its foot where it was: this long to get there, and this long to get back, in seconds. */
const FOOT = 0.7;

/** The brake's squeezed, not switched: a dab scrubs a little off, and it's all the way down three tenths of a second later. An average driver wins one duel in ten more for it. */
const SQUEEZE = { from: 0.35, time: 0.45 };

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
  /** Always on the throttle, for anyone who'd rather not hold a key down. */
  autoThrottle = false;
  /** 0.6 calm … 1.6 twitchy. Touch and stick only. */
  sensitivity = 1;
  /** Called when `mode` changes, so hints can switch. */
  onMode: (mode: InputMode) => void = () => {};
  /** The gamepad you were driving with has gone. */
  onLost: () => void = () => {};
  private keys = new Set<string>(); /** Every key that's physically down, menus or not. */ private pressed = new Set<string>();
  /** What's driven with when there's no gamepad. */ private home: InputMode = 'keys'; private held = -1;
  private thumb = -1;
  private fingers = new Map<number, TouchPad>(); private pads: TouchPad[];
  /** Where the gas was last held, how long ago, and how long it still counts. */
  private foot = 0; private since = 9; private stays = 0;
  private flashNow = false; private padFlash = false;

  constructor(private surface: HTMLElement, signal: AbortSignal) {
    const pad = (id: TouchId, show = true): TouchPad => ({ id, x: 0, y: 0, w: 80, h: 80, down: false, show }), gas = pad('gas'), brake = pad('brake'), flash = pad('flash', false), look = pad('look', false);
    this.touch = { steer: { on: false, x0: 0, y0: 0, x: 0, y: 0, reach: 64, value: 0 }, gas, brake, flash, look, push: 0, squeeze: 0, floor: false, hand: false, laid: 0 }; this.pads = [flash, look, gas, brake];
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
    // Nothing else may come of a thumb held down on the road: no magnifying glass, no selecting, and no going back a page from the edge.
    surface.addEventListener('touchstart', (e) => { if (this.driving && e.cancelable && !(e.target as HTMLElement).closest(PRESSED)) e.preventDefault(); }, { signal, passive: false });
    surface.addEventListener('pointermove', (e) => this.move(e), { signal });
    for (const end of ['pointerup', 'pointercancel'] as const) addEventListener(end, (e) => this.up(e), { signal });
    surface.addEventListener('contextmenu', (e) => { if (this.driving) e.preventDefault(); }, { signal });
    const watch = new ResizeObserver(() => this.layout()); watch.observe(surface); signal.addEventListener('abort', () => watch.disconnect());
    this.layout();
    if (matchMedia('(pointer: coarse)').matches) this.mode = this.home = 'touch';
  }

  /** Let go of everything (a menu opened, the window lost focus). */
  clear(): void {
    this.keys.clear(); this.fingers.clear(); this.thumb = -1; this.flashNow = false; this.stays = 0; this.since = 9;
    const T = this.touch; T.steer.on = false; T.steer.value = T.push = T.squeeze = 0; T.floor = T.hand = false;
    for (const b of this.pads) b.down = false;
  }
  /** The headlamp and the mirror are only there while they do something. */
  offer(flash: boolean, look: boolean): void {
    const T = this.touch, both = flash && look; if (T.flash.show === flash && T.look.show === look) return;
    for (const [p, on] of [[T.flash, flash], [T.look, look]] as const) { p.show = on; if (!on) { p.down = false; for (const [id, b] of this.fingers) if (b === p) this.fingers.delete(id); } }
    if (both !== this.stacked) { this.stacked = both; this.layout(); }
  }
  private stacked = false;

  private use(mode: InputMode): void { if (mode !== this.mode) { this.mode = mode; this.onMode(mode); } }

  /** The gas in the corner under the right thumb, the brake beside it, whichever way up it's held. The handbrake's lever sticks up out of the brake, which is the shorter of the two, and the lamp and the mirror sit over that. */
  private layout(): void {
    const w = this.surface.clientWidth || 390, h = this.surface.clientHeight || 844, wide = w > h, { gas, brake, flash, look, steer } = this.touch;
    // style.css may hand the notch over as --mw-safe-right / --mw-safe-bottom: env(safe-area-inset-…). On anything as big as an unfolded phone, what's on the right is a clock in the top corner: nothing down here has to move for it.
    const css = getComputedStyle(this.surface), safe = (n: string): number => parseFloat(css.getPropertyValue(n)) || 0;
    const right = Math.max(wide ? 22 : 14, (Math.min(w, h) > 480 ? 0 : safe('--mw-safe-right')) + 8), bottom = Math.max(wide ? 16 : 26, safe('--mw-safe-bottom') + 8), k = clamp(Math.min(w, h) / 560, 0.86, 1.12);
    const put = (p: TouchPad, x: number, y: number, W: number, H: number): void => { p.x = Math.round(x); p.y = Math.round(y); p.w = Math.round(W * k); p.h = Math.round(H * k); };
    put(gas, w - right - 90 * k, h - bottom - 164 * k, 90, 164); put(brake, gas.x - (12 + 112) * k, h - bottom - 92 * k, 112, 92);
    const mid = brake.x + brake.w / 2, top = brake.y - (LEVER.tall + 10) * k; put(flash, mid - 32 * k, top - 64 * k, 64, 64);
    put(look, mid - 50 * k, (this.stacked ? flash.y - 12 * k : top) - 46 * k, 100, 46);
    steer.reach = clamp(w * (wide ? 0.09 : 0.17), 52, 84); this.touch.laid++;
  }

  /** What a thumb at x, y would be on. The gas hears everything from the seam to the edge of the screen and a good way past its top; in the half that steers, only a touch on the picture itself counts. */
  private under(x: number, y: number, half: number): TouchPad | null {
    const { gas, brake } = this.touch, seam = this.seam();
    for (const p of this.pads) {
      if (!p.show) continue; let l = p.x - 14, r = p.x + p.w + 14, t = p.y - 12, b = p.y + p.h + 12;
      if (p === gas) { l = seam; r = b = 1e5; t = p.y - FLOOR.tall; } else if (p === brake) { l = p.x - 22; r = seam; b = 1e5; t = p.y - LEVER.tall; }
      if (x < half) { l = p.x; t = p.y; }
      if (x >= l && x < r && y >= t && y < b) return p;
    }
    return null;
  }
  private seam(): number { const { gas, brake } = this.touch; return (brake.x + brake.w + gas.x) / 2; }
  /** How hard a thumb at this height is on the gas. */
  private press(y: number): void {
    const T = this.touch, p = T.gas, up = (p.y + p.h - y) / p.h;
    T.push = clamp(LIGHT + (1 - LIGHT) * (up / FULL), LIGHT, 1); T.floor = y < p.y + (T.floor ? FLOOR.off : FLOOR.on);
  }

  /** Past the top of the brake or not. */
  private pull(y: number): void { const T = this.touch, p = T.brake; T.hand = y < p.y + (T.hand ? LEVER.off : LEVER.on); }

  private down(e: PointerEvent): void {
    if (!this.driving || e.pointerType === 'mouse' || (e.target as HTMLElement).closest(PRESSED)) return;
    const box = this.surface.getBoundingClientRect(), x = e.clientX - box.left, y = e.clientY - box.top, half = box.width * 0.5;
    this.use('touch'); e.preventDefault();
    try { this.surface.setPointerCapture(e.pointerId); } catch { /* already gone */ }
    const p = this.under(x, y, half);
    if (p) { p.down = true; this.fingers.set(e.pointerId, p); if (p.id === 'gas') this.press(y); else if (p.id === 'brake') this.pull(y); else if ( this.since < FOOT) this.stays = FOOT; if (p.id === 'flash') this.flashNow = true; return; }
    const S = this.touch.steer;
    if (x < half && this.thumb < 0) { this.thumb = e.pointerId; S.on = true; S.x0 = S.x = x; S.y0 = S.y = y; S.value = 0; }
  }
  private move(e: PointerEvent): void {
    const box = this.surface.getBoundingClientRect(), x = e.clientX - box.left, y = e.clientY - box.top, T = this.touch;
    if (e.pointerId === this.thumb) {
      const S = T.steer; S.x = x; S.y = y;
      // Past full lock the middle follows the thumb, so changing your mind answers at once.
      const over = S.x - S.x0; if (Math.abs(over) > S.reach) S.x0 = S.x - Math.sign(over) * S.reach;
      S.value = curve(((S.x - S.x0) / S.reach) * this.sensitivity, 0.05);
      return;
    }
    // A thumb rolls from one pedal to the other without lifting: what matters is which side of the seam it's on.
    let on = this.fingers.get(e.pointerId); if (on !== T.gas && on !== T.brake) return;
    const to = x < this.seam() + (on === T.gas ? -6 : 6) ? T.brake : T.gas;
    if (to !== on) { this.fingers.set(e.pointerId, to); to.down = true; this.leave(on); on = to; }
    if (on === T.gas) this.press(y); else this.pull(y);
  }
  private up(e: PointerEvent): void {
    if (e.pointerId === this.thumb) { this.thumb = -1; this.touch.steer.on = false; this.touch.steer.value = 0; }
    const p = this.fingers.get(e.pointerId); if (p) { this.fingers.delete(e.pointerId); this.leave(p); }
  }
  /** One finger's off it. Another may still be on. */
  private leave(p: TouchPad): void {
    p.down = false; for (const f of this.fingers.values()) if (f === p) p.down = true;
    if (p === this.touch.gas && !p.down) { this.touch.push = 0; this.touch.floor = false; }
    if (p === this.touch.brake && !p.down) this.touch.hand = false;
  }

  /** Read once a frame, before stepping the sim. */
  poll(dt: number): DriveInput {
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
      const T = this.touch, brake = T.brake.down;
      if (T.gas.down) { this.foot = T.push; this.since = this.stays = 0; } else { this.since += dt; if (brake) this.stays = 0; else if (!T.look.down) this.stays -= dt; }
      s.steer = T.steer.value; s.boost = T.floor; s.lookBack = T.look.down;
      // The pedal only ever slows you down. Past its top it's the handbrake, and the engine keeps pulling.
      s.slide = brake && T.hand;
      T.squeeze = brake ? Math.min(1, Math.max(SQUEEZE.from, T.squeeze + dt / SQUEEZE.time)) : 0; s.brake = brake ? (s.slide ? 0.2 : T.squeeze) : 0;
      s.throttle = s.slide ? 1 : this.autoThrottle && !brake ? 1 : T.gas.down ? T.push : this.stays > 0 ? this.foot : 0;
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
    const g = this.gamepad();
    if (g) { if (this.mode !== 'pad' && (pressing(g) || Math.abs(g.axes[0] ?? 0) > 0.4)) this.use('pad'); } else if (this.mode === 'pad') { this.use(this.home); this.onLost(); }
    return g;
  }
  /** The one in somebody's hands: the last that had a button pressed, or the first there is. Some mice and headsets say they're gamepads too. */
  gamepad(): Gamepad | null {
    const all = navigator.getGamepads?.() ?? []; let mine: Gamepad | null = null, first: Gamepad | null = null;
    for (const g of all) if (g?.connected) { first ??= g; if (g.index === this.held) mine = g; }
    if (!mine || !pressing(mine)) for (const g of all) if (g?.connected && pressing(g)) { mine = g; this.held = g.index; break; }
    return mine ?? first;
  }
}

const pressing = (g: Gamepad): boolean => g.buttons.some((b) => b.pressed);

/** Fine near the middle, everything at the end. */
function curve(v: number, dead: number): number {
  const a = clamp((Math.abs(v) - dead) / (1 - dead), 0, 1);
  return Math.sign(v) * (0.55 * a + 0.45 * a * a);
}
