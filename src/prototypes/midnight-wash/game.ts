import { Run } from './run/run';
import { Sim } from './sim/sim';

export type Phase = 'title' | 'garage' | 'drive' | 'reward' | 'parking' | 'over' | 'dawn';

/** The whole evening: which screen is up, the current run, and the sim it drives. No drawing in here. */
export class Game {
  phase: Phase = 'title';
  run: Run;
  sim: Sim;
  paused = false;
  /** The view and UI hook in here. */
  onPhase: () => void = () => {};
  /** A new sim was made: throw away the old road. */
  onRoad: () => void = () => {};
  constructor(seed = 1) { this.run = new Run(seed); this.sim = this.drive(); }
  private drive(): Sim { return new Sim(this.run.plan, this.run.stats(), (id) => this.run.rival(id), this.run.seed); }
  /** Put another run under the wheels, e.g. a fixed one for tests. */
  use(run: Run): void { this.run = run; this.sim = this.drive(); this.onRoad(); }
  go(phase: Phase): void { this.phase = phase; this.onPhase(); }
  begin(seed = (Math.random() * 1e9) | 0): void { this.use(new Run(seed)); this.go('drive'); }
  /** After every sim step while driving. */
  after(): void { if (this.sim.over && this.phase === 'drive') this.go('title'); }
}
