import { Rng } from '../core/rng';
import type { DriveInput } from '../core/types';
import { Driver } from '../sim/driver';
import type { Sim } from '../sim/sim';

/** Somebody else at the wheel: behind the title, through the sunrise, and while a page is being turned. Unhurried. */
export class Auto {
  private driver = new Driver({ brave: 0.72, think: 0.15, room: 0.8, line: 0.35, slides: 0, wander: 0.05, keys: false, sight: 3.6 }, new Rng(5));
  private branch = 0;
  /** `wish`: where across the road it would like to be, if anywhere. */
  step(sim: Sim, dt: number, cap = 40, wish: number | null = null): DriveInput {
    const c = sim.car; this.driver.cap = cap; this.driver.wish = wish; this.driver.wishWeight = wish === null ? 0 : 4;
    // At a fork, whichever side it's nearer.
    this.branch = c.leg.next.length > 1 && c.leg.length - c.s < 900 ? sim.heading() : 0; this.driver.branch = c.leg.next.length > 1 ? this.branch : null;
    const i = this.driver.step(c, sim.seen(c), dt); i.boost = false; i.flash = false; i.slide = false; return i;
  }
}
