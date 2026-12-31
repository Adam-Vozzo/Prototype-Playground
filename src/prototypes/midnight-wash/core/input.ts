import { damp } from './rng';
import type { DriveInput } from './types';

/** Keys, touch and gamepad, boiled down to one DriveInput a frame. */
export class Input {
  readonly state: DriveInput = { steer: 0, throttle: 0, brake: 0, slide: false, boost: false, flash: false, lookBack: false };
  private keys = new Set<string>();
  constructor(_surface: HTMLElement, signal: AbortSignal) {
    addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).closest?.('input, textarea, select')) return;
      if (!e.repeat && e.code === 'KeyF') this.state.flash = true;
      this.keys.add(e.code); if (/^Arrow|^Space/.test(e.code) && !(e.target as HTMLElement).closest?.('button, a')) e.preventDefault();
    }, { signal });
    addEventListener('keyup', (e) => this.keys.delete(e.code), { signal });
    addEventListener('blur', () => this.keys.clear(), { signal });
  }
  /** Read once a frame, before stepping the sim. */
  poll(dt: number): DriveInput {
    const k = (...c: string[]): number => (c.some((x) => this.keys.has(x)) ? 1 : 0), s = this.state;
    s.steer = damp(s.steer, k('ArrowRight', 'KeyD') - k('ArrowLeft', 'KeyA'), 0.05, dt);
    s.throttle = k('ArrowUp', 'KeyW'); s.brake = k('ArrowDown', 'KeyS'); s.slide = !!k('Space'); s.boost = !!k('ShiftLeft', 'ShiftRight'); s.lookBack = !!k('KeyC');
    return s;
  }
  /** After stepping: one-shot presses are used up. */
  done(): void { this.state.flash = false; }
}
