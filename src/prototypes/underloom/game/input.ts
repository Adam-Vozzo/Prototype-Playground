/**
 * One place for keys, mouse, pad and touch. Everything else asks for actions, never for keys.
 * Touch controls write to `virtual`; see ui/touch.ts.
 */
import { axis, padsDown, thePad } from './pads';

export type Action =
  | 'jump'
  | 'dash'
  | 'strike'
  | 'aim' // hold to aim, release/strike to throw a pin
  | 'line'
  | 'lens'
  | 'use'
  | 'lock'
  | 'crouch'
  | 'mend'
  | 'toll' // ring your own bell, once known
  | 'wick' // light or put out the lamp on the Crook, once known
  | 'map'
  | 'menu'
  | 'bench'; // Sampler workbench panel

export const keys: Record<Action, string[]> = {
  jump: ['Space'],
  dash: ['ShiftLeft', 'ShiftRight'],
  strike: ['Mouse0', 'KeyJ'],
  aim: ['Mouse2', 'KeyK'],
  line: ['KeyE'],
  lens: ['KeyQ'],
  use: ['KeyF', 'Enter'],
  lock: ['Tab', 'Mouse1'],
  crouch: ['KeyC', 'ControlLeft'],
  mend: ['KeyR'],
  toll: ['KeyT'],
  wick: ['KeyG'],
  map: ['KeyM'],
  menu: ['Escape', 'KeyP'],
  bench: ['Backquote', 'KeyB'],
};
/** What to print in hints. Pad glyphs follow the standard mapping. `Input.bind` rewrites these when somebody changes a key. */
export const glyphs: Record<Action, { key: string; pad: string }> = {
  jump: { key: 'Space', pad: 'A' },
  dash: { key: 'Shift', pad: 'B' },
  strike: { key: 'Click', pad: 'X' },
  aim: { key: 'Right-click', pad: 'LT' },
  line: { key: 'E', pad: 'RB' },
  lens: { key: 'Q', pad: 'LB' },
  use: { key: 'F', pad: 'Y' },
  lock: { key: 'Tab', pad: 'R3' },
  crouch: { key: 'C', pad: 'L3' },
  mend: { key: 'R', pad: 'D-pad up' },
  toll: { key: 'T', pad: 'D-pad down' },
  wick: { key: 'G', pad: 'D-pad left' },
  map: { key: 'M', pad: 'Back' },
  menu: { key: 'Esc', pad: 'Start' },
  bench: { key: 'B', pad: 'Back' },
};
export const pad: Record<Action, number[]> = {
  jump: [0],
  dash: [1],
  strike: [2, 7],
  use: [3],
  lens: [4],
  line: [5],
  aim: [6],
  lock: [11],
  crouch: [10],
  mend: [12],
  toll: [13],
  wick: [14],
  map: [8],
  menu: [9],
  bench: [], // where there is a workbench there is no map, so Back opens it: see ui/ui.ts
};
export const actions = Object.keys(keys) as Action[];
const own = { keys: structuredClone(keys), pad: structuredClone(pad), glyphs: structuredClone(glyphs) };

/** Your own keys and buttons, and which actions stay on after one press. Lives in the settings; absent = as built. */
export interface Binds {
  keys?: Partial<Record<Action, string[]>>;
  pad?: Partial<Record<Action, number[]>>;
  stay?: Partial<Record<Stay, boolean>>;
}
/** Actions that can be held, or pressed once to stay on. */
export type Stay = 'crouch' | 'lens' | 'aim' | 'dash';

const PAD = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'Back', 'Start', 'L3', 'R3', 'D-pad up', 'D-pad down', 'D-pad left', 'D-pad right', 'Home'];
const KEY: Record<string, string> = {
  Mouse0: 'Click', Mouse1: 'Middle-click', Mouse2: 'Right-click', Mouse3: 'Mouse 4', Mouse4: 'Mouse 5',
  ShiftLeft: 'Shift', ShiftRight: 'Right Shift', ControlLeft: 'Ctrl', ControlRight: 'Right Ctrl', Escape: 'Esc', Backquote: '`',
  ArrowUp: 'Up', ArrowDown: 'Down', ArrowLeft: 'Left', ArrowRight: 'Right', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']',
  Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/', Backslash: '\\', CapsLock: 'Caps',
};
export const padName = (b: number) => PAD[b] ?? 'Button ' + (b + 1);
export const keyName = (code: string) => KEY[code] ?? code.replace(/^(Key|Digit)/, '').replace(/^Numpad(.+)/, 'Num $1');

export class Input {
  /** -1..1, x right, y forward. */
  move = { x: 0, y: 0 };
  /** Radians to turn this frame. */
  look = { x: 0, y: 0 };
  device: 'keys' | 'pad' | 'touch' = 'keys';
  sensitivity = 1;
  invertY = false;
  /** Written by touch controls. */
  virtual = { x: 0, y: 0, lookX: 0, lookY: 0, down: new Set<Action>() };
  /** While true (menus, talking) game actions read as released; menu keys still work. */
  blocked = false;
  locked = false;
  /** The mouse turns the picture without having been caught first: for the opening, which nobody has clicked on yet. */
  loose = false;

  private raw = new Set<string>();
  private now = new Set<Action>();
  private was = new Set<Action>();
  private at = new Map<Action, number>();
  private clock = 0;
  private stay: Partial<Record<Stay, boolean>> = {};
  /** For actions that stay on: which are on, and which keys were down last time. */
  private on = new Set<Action>();
  private pushed = new Set<Action>();
  private idle = 0;
  private dx = 0;
  private dy = 0;
  private canvas: HTMLElement;
  /** The browser wouldn't give us the mouse, so clicks must strike without it. */
  refused = false;
  /** Should the game have the mouse? It is asked for again at the next key or click for as long as this is so and it hasn't got it. */
  wanted = true;
  private asking = false;
  private asked = -1e9;
  /** The mouse's own movement, without the system's acceleration, and without the jumps some browsers make putting the pointer back in the middle. */
  private plain = true;
  private polled = 0;

  constructor(canvas: HTMLElement, signal: AbortSignal) {
    this.canvas = canvas;
    const typing = (e: Event) => e.target instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
    addEventListener(
      'keydown',
      (e) => {
        if (typing(e) || e.metaKey || e.altKey) return;
        this.hands();
        const onButton = e.target instanceof HTMLButtonElement;
        if (onButton && (e.code === 'Enter' || e.code === 'Space')) return;
        this.raw.add(e.code);
        // Esc gives the mouse back and must not take it again; nor may a key that opens something.
        if (!this.locked && this.wanted && !this.blocked && e.code !== 'Escape' && !['menu', 'map', 'bench'].some((a) => keys[a as Action].includes(e.code))) this.grab();
        if (!onButton && ['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code) && !this.blocked)
          e.preventDefault();
      },
      { signal },
    );
    addEventListener('keyup', (e) => this.raw.delete(e.code), { signal });
    addEventListener('blur', () => this.raw.clear(), { signal });
    canvas.addEventListener(
      'pointerdown',
      (e) => {
        if (e.pointerType !== 'mouse') return;
        this.hands();
        if (!this.locked && !this.blocked) {
          this.grab();
          if (e.button === 0 && !this.refused) return; // the click that takes the mouse isn't an attack
        }
        this.raw.add('Mouse' + e.button);
      },
      { signal },
    );
    addEventListener('pointerup', (e) => this.raw.delete('Mouse' + e.button), { signal });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault(), { signal });
    addEventListener(
      'mousemove',
      (e) => {
        if (!this.locked && !this.loose && !(e.buttons & 1 && e.target === canvas)) return;
        const { movementX: x, movementY: y } = e;
        // Out of the window and in again somewhere else is one jump, and nobody meant it.
        if (!this.locked && (Math.abs(x) > innerWidth * 0.25 || Math.abs(y) > innerHeight * 0.25)) return;
        // Only putting the pointer back in the middle moves it a third of the window at once.
        if (!this.plain && (Math.abs(x) > innerWidth * 0.33 || Math.abs(y) > innerHeight * 0.33)) return;
        this.dx += x;
        this.dy += y;
        if (this.device === 'pad' && Math.abs(this.dx) + Math.abs(this.dy) > 6) this.hands();
      },
      { signal },
    );
    document.addEventListener(
      'pointerlockchange',
      () => {
        this.locked = document.pointerLockElement === canvas;
        this.asking = false;
        this.dx = this.dy = 0;
        if (!this.locked) return;
        this.refused = false;
        // It came after something had opened over the game: nobody could reach that without the mouse.
        if (!this.wanted) this.release();
      },
      { signal },
    );
    document.addEventListener('pointerlockerror', () => this.denied(), { signal });
  }
  /** Use these keys and buttons from now on. Every hint, prompt and list then prints them. */
  bind(b: Binds | undefined) {
    this.stay = b?.stay ?? {};
    this.on.clear();
    for (const a of actions) {
      const k = b?.keys?.[a],
        p = b?.pad?.[a];
      keys[a] = k?.length ? [...k] : [...own.keys[a]];
      pad[a] = p ? [...p] : [...own.pad[a]];
      glyphs[a].key = k?.length ? keyName(k[0]) : own.glyphs[a].key;
      glyphs[a].pad = p ? (p.length ? padName(p[0]) : 'none') : own.glyphs[a].pad;
    }
  }
  /** What an action is on as the game was built, for a Reset. */
  static own = own;
  /** The keyboard or the mouse is being used. */
  private hands() {
    this.device = 'keys';
    padsDown();
  }
  /** Not allowed here, or not yet: dragging still turns the camera. */
  private denied() {
    this.asking = false;
    this.refused = true;
  }
  /** Take the mouse. Should follow a click or a key; if it is refused, the next one asks again. */
  grab() {
    if (this.device === 'touch') return;
    this.wanted = true;
    const now = performance.now();
    if (this.locked || (this.asking && now - this.asked < 1000) || now - this.asked < 250) return;
    this.asking = true;
    this.asked = now;
    const self = this;
    const ask = (plain: boolean) => {
      this.plain = false;
      // A browser that has never heard of this doesn't say so. It just never looks.
      const how = {
        get unadjustedMovement() {
          self.plain = true;
          return true;
        },
      };
      try {
        const p = (this.canvas.requestPointerLock as (o?: object) => Promise<void> | undefined).call(this.canvas, plain ? how : undefined);
        p?.catch?.((e: Error) => (plain && e?.name === 'NotSupportedError' ? ask(false) : this.denied()));
      } catch {
        this.denied();
      }
    };
    ask(true);
  }
  release() {
    this.wanted = false;
    if (document.pointerLockElement === this.canvas) document.exitPointerLock();
  }

  /** Once per simulation step, before anything reads it. `first` is false on extra steps within one frame. */
  poll(dt: number, first = true) {
    this.clock += dt;
    [this.was, this.now] = [this.now, this.was];
    this.now.clear();
    const gp = thePad();
    // The game stood still for a while, loading perhaps: what the mouse did meanwhile was not meant for it.
    const now = performance.now();
    if (now - this.polled > 250) this.dx = this.dy = 0;
    this.polled = now;
    if (this.blocked) this.on.clear();
    for (const a of actions) {
      const pressed = keys[a].some((k) => this.raw.has(k)) || !!(gp && pad[a].some((b) => gp.buttons[b]?.pressed));
      let on = pressed;
      if (this.stay[a as Stay] && !this.blocked) {
        const edge = pressed && !this.pushed.has(a);
        if (a === 'dash') {
          // a press is still a dash; what stays on is the running, until you stand still
          if (edge) this.on.add(a);
          on = this.on.has(a) && !(edge && this.was.has(a));
        } else {
          if (edge && !this.on.delete(a)) this.on.add(a);
          on = this.on.has(a);
        }
      }
      if (pressed) this.pushed.add(a);
      else this.pushed.delete(a);
      const down = on || this.virtual.down.has(a);
      if (down && (!this.blocked || a === 'menu')) {
        this.now.add(a);
        if (!this.was.has(a)) this.at.set(a, this.clock);
      }
    }
    let x = +(this.raw.has('KeyD') || this.raw.has('ArrowRight')) - +(this.raw.has('KeyA') || this.raw.has('ArrowLeft'));
    let y = +(this.raw.has('KeyW') || this.raw.has('ArrowUp')) - +(this.raw.has('KeyS') || this.raw.has('ArrowDown'));
    x += this.virtual.x;
    y += this.virtual.y;
    let lx = 0,
      ly = 0;
    if (first) {
      lx = this.dx * 0.0024 * this.sensitivity + this.virtual.lookX * this.sensitivity;
      ly = this.dy * 0.0024 * this.sensitivity + this.virtual.lookY * this.sensitivity;
      this.dx = this.dy = this.virtual.lookX = this.virtual.lookY = 0;
    }
    if (gp) {
      const [ax, ay, bx, by] = [0, 1, 2, 3].map((i) => axis(gp, i));
      if (ax || ay || bx || by || gp.buttons.some((b) => b.pressed)) this.device = 'pad';
      x += ax;
      y -= ay;
      lx += bx * Math.abs(bx) * 3.4 * dt * this.sensitivity;
      ly += by * Math.abs(by) * 2.4 * dt * this.sensitivity;
    }
    const len = Math.hypot(x, y);
    this.idle = len > 0.2 ? 0 : this.idle + dt;
    if (this.idle > 0.25) this.on.delete('dash');
    this.move.x = this.blocked ? 0 : len > 1 ? x / len : x;
    this.move.y = this.blocked ? 0 : len > 1 ? y / len : y;
    this.look.x = this.blocked ? 0 : lx;
    this.look.y = this.blocked ? 0 : ly * (this.invertY ? -1 : 1);
  }
  held(a: Action) {
    return this.now.has(a);
  }
  pressed(a: Action) {
    return this.now.has(a) && !this.was.has(a);
  }
  released(a: Action) {
    return !this.now.has(a) && this.was.has(a);
  }
  /** Pressed within the last `s` seconds and not used up yet (jump buffering). */
  buffered(a: Action, s: number) {
    return this.clock - (this.at.get(a) ?? -9) <= s;
  }
  /** Use up a buffered press. */
  consume(a: Action) {
    this.at.set(a, -9);
  }
  /** Tests and touch: tap an action for one step. */
  press(a: Action, down = true) {
    if (down) this.virtual.down.add(a);
    else this.virtual.down.delete(a);
  }
}
