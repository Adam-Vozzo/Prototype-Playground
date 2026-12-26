/**
 * Weather for a sound that goes on: gusts, lulls, a turn in the wind. The strip that goes round under it is as even as noise can be, and everything one could
 * notice about it is decided here, as it goes, so there is nothing to learn: no two gusts are as long, as far apart or as high. Pure; listen/ uses it as well.
 */
class Drift {
  private now: number;
  private to: number;
  private left = 0;
  private pace = 1;
  /** Seconds between changes of mind, more or less; and how quickly it follows them. */
  private every: number;
  private quick: number;
  private rand: () => number;
  constructor(every: number, quick: number, rand: () => number) {
    this.every = every;
    this.quick = quick;
    this.rand = rand;
    this.now = this.to = rand();
  }
  step(dt: number) {
    if ((this.left -= dt) <= 0) {
      this.to = this.rand();
      // Mostly soon, now and then not for a long time.
      this.left = this.every * (0.25 - Math.log(1 - 0.97 * this.rand()));
      this.pace = this.quick * (0.35 + 1.3 * this.rand());
    }
    return (this.now += (this.to - this.now) * (1 - Math.exp(-dt * this.pace)));
  }
}
export class Stray {
  private gust: Drift;
  private puff: Drift;
  private turn: Drift;
  private own: Drift;
  private out = { level: 1, pitch: 1, tone: 15000 };
  private far: number;
  constructor(far = 1, rand: () => number = Math.random) {
    this.far = far;
    this.gust = new Drift(3.1, 0.9, rand);
    this.puff = new Drift(0.7, 3.2, rand);
    this.turn = new Drift(5.3, 0.4, rand);
    this.own = new Drift(1.9, 1.3, rand);
  }
  /** `level` and `pitch` to multiply with, `tone` in Hz: what is let through. */
  step(dt: number) {
    const force = 0.75 * this.gust.step(dt) + 0.25 * this.puff.step(dt),
      { far, out } = this;
    out.level = 10 ** ((far * (force - 0.6) * 20) / 20);
    out.pitch = 2 ** (far * (this.turn.step(dt) - 0.5) * 0.7);
    // Harder is brighter, as it is round one's own ears; but not always by as much.
    out.tone = 420 * 2 ** (1.6 + far * (2.6 * (0.65 * force + 0.35 * this.own.step(dt)) - 1.3));
    return out;
  }
}
