/** Keys, mouse, pad and thumbs, turned into one frame of Input. Anything a finger does between two frames is kept until one has seen it. */
import type { App } from '../core/app';
import type { Input, Spot } from '../core/types';
import { noInput } from '../sim/game';

export type Device = 'keys' | 'pad' | 'touch';
export type Act = 'tool' | 'gun' | 'dodge' | 'soup' | 'use' | 'd0' | 'd1' | 'd2' | 'wave' | 'bag' | 'map' | 'pause';
/** What a pad or the arrow keys ask of an open panel. */
export type MenuAct = 'up' | 'down' | 'left' | 'right' | 'ok' | 'back' | 'use' | 'prev' | 'next' | 'pause' | 'bag' | 'map';

const KEYS: Record<string, Act> = {
  KeyJ: 'tool', KeyK: 'gun', Space: 'dodge', ShiftLeft: 'dodge', ShiftRight: 'dodge', KeyQ: 'soup', KeyE: 'use',
  Digit1: 'd0', Digit2: 'd1', Digit3: 'd2', Numpad1: 'd0', Numpad2: 'd1', Numpad3: 'd2',
  KeyG: 'wave', KeyI: 'bag', Tab: 'bag', KeyM: 'map', Escape: 'pause', KeyP: 'pause',
};
const MOVE: Record<string, [number, number]> = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
const ARROW: Record<string, 'up' | 'down' | 'left' | 'right' | undefined> = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
/** Standard mapping. */
const PAD: Record<number, Act> = { 0: 'dodge', 1: 'soup', 2: 'tool', 3: 'use', 4: 'd0', 5: 'd2', 6: 'd1', 7: 'gun', 8: 'bag', 9: 'pause', 12: 'wave', 13: 'map' };
const PAD_MENU: Record<number, MenuAct> = { 0: 'ok', 1: 'back', 3: 'use', 4: 'prev', 5: 'next', 8: 'bag', 9: 'pause', 12: 'up', 13: 'down', 14: 'left', 15: 'right' };

/** What to print on a prompt. */
export const GLYPH: Record<Act | 'move' | 'aim', Record<Device, string>> = {
  move: { keys: 'W A S D', pad: 'Left stick', touch: 'Left thumb' },
  aim: { keys: 'Mouse', pad: 'Right stick', touch: '' },
  tool: { keys: 'J', pad: 'X', touch: 'Hit' },
  gun: { keys: 'K', pad: 'RT', touch: 'Shoot' },
  dodge: { keys: 'Space', pad: 'A', touch: 'Dodge' },
  soup: { keys: 'Q', pad: 'B', touch: 'Soup' },
  use: { keys: 'E', pad: 'Y', touch: 'Use' },
  d0: { keys: '1', pad: 'LB', touch: '1' },
  d1: { keys: '2', pad: 'LT', touch: '2' },
  d2: { keys: '3', pad: 'RB', touch: '3' },
  wave: { keys: 'G', pad: 'D-pad up', touch: '' },
  bag: { keys: 'I', pad: 'Back', touch: 'Bag' },
  map: { keys: 'M', pad: 'D-pad down', touch: 'Map' },
  pause: { keys: 'Esc', pad: 'Start', touch: 'Pause' },
};
const MENU_ACTS = new Set<Act>(['bag', 'map', 'pause']);

export class Controls {
  device: Device;
  /** The mouse has done something in the last few seconds, so it aims. */
  mouse = 0;
  /** Written by the floating stick. */
  readonly stick = { x: 0, z: 0 };
  /** Which gadget was asked for last: a refusal belongs to its button. */
  lastDevice = 0;
  /** False while a panel is up: keys go to the panel. */
  free = false;
  onmenu: (a: 'bag' | 'map' | 'pause') => void = () => {};
  onpanel: (a: MenuAct) => void = () => {};
  ondevice: (d: Device) => void = () => {};
  /** Right stick, for scrolling a panel. */
  scroll = 0;

  private down = new Map<string, Act>();
  private walk = new Set<string>();
  /** Walk keys pressed since the last step, so a quick tap still takes one. */
  private nudge = new Set<string>();
  private tapped = new Set<Act>();
  private px = 0;
  private py = 0;
  private still = 0;
  private pad = new Map<number, boolean>();
  private rep: { a: MenuAct; at: number } | null = null;

  constructor(private app: App, private canvas: HTMLElement, signal: AbortSignal) {
    this.device = matchMedia('(pointer: coarse)').matches && !matchMedia('(any-hover: hover)').matches ? 'touch' : 'keys';
    const typing = (e: Event) => e.target instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
    addEventListener('keydown', (e) => {
      if (e.metaKey || e.altKey || e.ctrlKey) return;
      this.use('keys');
      if (this.free) {
        if (e.code in KEYS || e.code in MOVE) e.preventDefault();
        if (e.code in MOVE) {
          this.walk.add(e.code);
          if (!e.repeat) this.nudge.add(e.code);
        }
        const a = KEYS[e.code];
        if (!a) return;
        if (MENU_ACTS.has(a)) return void (e.repeat || this.onmenu(a as 'bag'));
        if (a === 'tool' || a === 'gun') this.mouse = 0;
        this.press(`k${e.code}`, a, e.repeat);
        return;
      }
      if (e.code === 'Escape') {
        e.preventDefault();
        if (!e.repeat) this.onpanel('back');
        return;
      }
      const arrow = ARROW[e.code];
      if (arrow) {
        // a slider keeps its own left and right
        if (typing(e) && (arrow === 'left' || arrow === 'right')) return;
        e.preventDefault();
        this.onpanel(arrow);
      } else if (!e.repeat && !typing(e)) {
        if (e.code === 'KeyE') this.onpanel('use');
        else if (e.code === 'KeyI') this.onpanel('bag');
        else if (e.code === 'KeyM') this.onpanel('map');
        else if (e.code === 'KeyP') this.onpanel('pause');
      }
    }, { signal });
    addEventListener('keyup', (e) => {
      this.walk.delete(e.code);
      this.release(`k${e.code}`);
    }, { signal });
    addEventListener('blur', () => this.clear(), { signal });
    const mouse = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const moved = Math.hypot(e.clientX - this.px, e.clientY - this.py);
      this.px = e.clientX;
      this.py = e.clientY;
      this.still += moved;
      if (e.type === 'pointermove' && this.still > 6) {
        this.still = 0;
        this.use('keys');
        this.mouse = 2.5;
      }
      // a second button held with the first arrives as a move, so read the button bits every time
      const over = e.target === this.canvas;
      for (const [bit, id, a] of [[1, 'm0', 'tool'], [2, 'm2', 'gun']] as const) {
        if (e.buttons & bit) {
          if (over && this.free && !this.down.has(id) && e.type !== 'pointerup') {
            this.use('keys');
            this.mouse = 2.5;
            this.press(id, a);
          }
        } else this.release(id);
      }
    };
    addEventListener('pointerdown', mouse, { signal });
    addEventListener('pointermove', mouse, { signal });
    addEventListener('pointerup', mouse, { signal });
    addEventListener('pointerdown', (e) => e.pointerType !== 'mouse' && this.use('touch'), { signal, capture: true });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault(), { signal });
  }

  use(d: Device): void {
    if (d === this.device) return;
    this.device = d;
    this.ondevice(d);
  }
  press(id: string, a: Act, repeat = false): void {
    if (!this.free) return;
    this.down.set(id, a);
    if (!repeat) this.tapped.add(a);
    if (a === 'd0' || a === 'd1' || a === 'd2') this.lastDevice = +a[1];
  }
  release(id: string): void {
    this.down.delete(id);
  }
  clear(): void {
    this.down.clear();
    this.walk.clear();
    this.nudge.clear();
    this.tapped.clear();
    this.stick.x = this.stick.z = 0;
  }
  /** The stick has been let go since the panel opened. */
  private settled = false;
  /** Let go of everything when a panel opens, and take nothing in until it shuts. */
  setFree(on: boolean): void {
    if (on === this.free) return;
    this.free = on;
    this.settled = false;
    this.clear();
  }

  private stickOf(gp: Gamepad, i: number): Spot {
    const x = gp.axes[i] ?? 0;
    const z = gp.axes[i + 1] ?? 0;
    const d = Math.hypot(x, z);
    if (d < 0.2) return { x: 0, z: 0 };
    const k = Math.min(1, (d - 0.2) / 0.72) / d;
    return { x: x * k, z: z * k };
  }
  /** Read the pad. Buttons become presses in play and moves in a panel. */
  private readPad(now: number): { move: Spot; look: Spot } | null {
    let gp: Gamepad | null = null;
    for (const g of navigator.getGamepads?.() ?? []) if (g?.connected && g.buttons.length >= 12) gp = gp ?? g;
    this.scroll = 0;
    if (!gp) return null;
    const move = this.stickOf(gp, 0);
    const look = this.stickOf(gp, 2);
    let busy = !!(move.x || move.z || look.x || look.z);
    gp.buttons.forEach((b, i) => {
      const on = b.pressed || b.value > 0.35;
      const was = this.pad.get(i) ?? false;
      this.pad.set(i, on);
      if (on) busy = true;
      if (on === was) return;
      if (!on) return this.release(`p${i}`);
      this.use('pad');
      if (!this.free) {
        const m = PAD_MENU[i];
        if (m) {
          this.onpanel(m);
          if (i >= 12) this.rep = { a: m, at: now + 380 };
        }
        return;
      }
      const a = PAD[i];
      if (!a) return;
      if (MENU_ACTS.has(a)) this.onmenu(a as 'bag');
      else this.press(`p${i}`, a);
    });
    if (busy) this.use('pad');
    if (!this.free) {
      // the left stick walks through a panel like the d-pad, and both repeat
      const d = Math.max(Math.abs(move.x), Math.abs(move.z)) > 0.6 ? (Math.abs(move.x) > Math.abs(move.z) ? (move.x > 0 ? 'right' : 'left') : move.z > 0 ? 'down' : 'up') : null;
      const held = d ?? ([12, 13, 14, 15].map((i) => (this.pad.get(i) ? PAD_MENU[i] : null)).find(Boolean) as MenuAct | undefined) ?? null;
      // still walking when the panel opened: that isn't a choice
      if (!held) {
        this.rep = null;
        this.settled = true;
      } else if (!this.settled) this.rep = null;
      else if (this.rep?.a !== held) {
        this.onpanel(held);
        this.rep = { a: held, at: now + 380 };
      } else if (now >= this.rep.at) {
        this.onpanel(held);
        this.rep.at = now + 120;
      }
      this.scroll = look.z;
    }
    return { move, look };
  }

  /** A mouse left alone stops aiming. */
  update(dt: number): void {
    this.mouse = Math.max(0, this.mouse - dt);
  }
  read(): Input {
    const i = noInput();
    const pad = this.readPad(performance.now());
    if (!this.free) {
      this.tapped.clear();
      return i;
    }
    for (const c of new Set([...this.walk, ...this.nudge])) {
      i.mx += MOVE[c][0];
      i.mz += MOVE[c][1];
    }
    this.nudge.clear();
    i.mx += this.stick.x + (pad?.move.x ?? 0);
    i.mz += this.stick.z + (pad?.move.z ?? 0);
    const m = Math.hypot(i.mx, i.mz);
    if (m > 1) {
      i.mx /= m;
      i.mz /= m;
    }
    const held = new Set(this.down.values());
    const on = (a: Act) => held.has(a) || this.tapped.has(a);
    const hit = (a: Act) => this.tapped.has(a);
    i.tool = on('tool');
    i.gun = on('gun');
    i.dodge = hit('dodge');
    i.soup = hit('soup');
    i.use = hit('use');
    i.wave = hit('wave');
    i.device = [hit('d0'), hit('d1'), hit('d2')];
    this.tapped.clear();
    const h = this.app.sim.hero;
    if (pad && Math.hypot(pad.look.x, pad.look.z) > 0.3) i.aim = { x: h.x + pad.look.x * 8, z: h.z + pad.look.z * 8 };
    else if (this.device === 'keys' && (this.mouse > 0 || this.down.has('m0') || this.down.has('m2'))) {
      const r = this.canvas.getBoundingClientRect();
      i.aim = this.app.cam.ground((this.px - r.left) / r.width, (this.py - r.top) / r.height, h.y);
    }
    return i;
  }
}
