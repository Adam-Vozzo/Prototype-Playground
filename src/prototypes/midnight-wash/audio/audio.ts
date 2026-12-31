import type { Sim } from '../sim/sim';

export interface Volumes { music: number; sound: number }
export type Scene = 'title' | 'garage' | 'drive' | 'duel' | 'parking' | 'over' | 'dawn';

/** All sound. Made on the first tap; every call before that is ignored. */
export class Sound {
  constructor(private signal: AbortSignal) {}
  /** Call inside a tap or key press. Safe to call again. */
  start(): void { void this.signal; }
  /** Which music and ambience should be playing. */
  scene(_name: Scene, _opts: { place?: string; clock?: number } = {}): void {}
  /** Per frame while driving: engine, tyres, wind, traffic, and one-shots from sim.events. */
  drive(_sim: Sim, _dt: number, _engine: string): void {}
  /** UI sounds. */
  ui(_what: 'move' | 'pick' | 'back' | 'buy' | 'deny' | 'page'): void {}
  volume(_v: Volumes): void {}
  pause(_on: boolean): void {}
}
