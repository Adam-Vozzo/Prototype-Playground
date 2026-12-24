/**
 * One place for keys, mouse, pad and touch. Everything else asks for actions, never for keys.
 * Touch controls write to `virtual`; see ui/touch.ts.
 */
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
  menu: ['Escape', 'KeyP'],
  bench: ['Backquote', 'KeyB'],
};
/** What to print in hints. Pad glyphs follow the standard mapping. */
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
  menu: { key: 'Esc', pad: 'Start' },
  bench: { key: 'B', pad: 'Back' },
};
const pad: Partial<Record<Action, number[]>> = {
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
  menu: [9],
  bench: [8],
};
const actions = Object.keys(keys) as Action[];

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

  private raw = new Set<string>();
  private now = new Set<Action>();
  private was = new Set<Action>();
  private at = new Map<Action, number>();
  private clock = 0;
  private dx = 0;
  private dy = 0;
  private canvas: HTMLElement;
  /** The browser wouldn't give us the mouse, so clicks must strike without it. */
  private refused = false;

  constructor(canvas: HTMLElement, signal: AbortSignal) {
    this.canvas = canvas;
    const typing = (e: Event) => e.target instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
    addEventListener(
      'keydown',
      (e) => {
        if (typing(e) || e.metaKey || e.altKey) return;
        this.device = 'keys';
        const onButton = e.target instanceof HTMLButtonElement;
        if (onButton && (e.code === 'Enter' || e.code === 'Space')) return;
        this.raw.add(e.code);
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
        this.device = 'keys';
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
        if (!this.locked && !(e.buttons & 1 && e.target === canvas)) return;
        this.dx += e.movementX;
        this.dy += e.movementY;
      },
      { signal },
    );
    document.addEventListener(
      'pointerlockchange',
      () => {
        this.locked = document.pointerLockElement === canvas;
        if (this.locked) this.refused = false;
      },
      { signal },
    );
  }
  /** Take the mouse. Must follow a click. */
  grab() {
    if (this.device === 'touch') return;
    try {
      const p = this.canvas.requestPointerLock() as unknown as Promise<void> | undefined;
      p?.catch?.(() => (this.refused = true));
    } catch {
      this.refused = true; // not allowed here: dragging still turns the camera
    }
  }
  release() {
    if (document.pointerLockElement === this.canvas) document.exitPointerLock();
  }

  /** Once per simulation step, before anything reads it. `first` is false on extra steps within one frame. */
  poll(dt: number, first = true) {
    this.clock += dt;
    [this.was, this.now] = [this.now, this.was];
    this.now.clear();
    const gp = navigator.getGamepads?.().find((g) => g && g.mapping === 'standard') ?? null;
    for (const a of actions) {
      const down =
        keys[a].some((k) => this.raw.has(k)) ||
        this.virtual.down.has(a) ||
        (gp && pad[a]?.some((b) => gp.buttons[b]?.pressed));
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
      const dead = (v: number) => (Math.abs(v) < 0.16 ? 0 : (v - Math.sign(v) * 0.16) / 0.84);
      const [ax, ay, bx, by] = [0, 1, 2, 3].map((i) => dead(gp.axes[i] ?? 0));
      if (ax || ay || bx || by || gp.buttons.some((b) => b.pressed)) this.device = 'pad';
      x += ax;
      y -= ay;
      lx += bx * Math.abs(bx) * 3.4 * dt * this.sensitivity;
      ly += by * Math.abs(by) * 2.4 * dt * this.sensitivity;
    }
    const len = Math.hypot(x, y);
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
