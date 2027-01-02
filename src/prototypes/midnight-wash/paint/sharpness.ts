/**
 * How many pixels to paint. Fewer when the graphics card can't keep up, but only if that helps: a phone saving its battery shows 30 pictures a second
 * however little there is to paint, and taking pixels away from it just makes the painting blocky. So it tries three steps down (a screen only shows 60, 30 or 20 a second, so one step may not tell), and if the pictures
 * come no faster it goes back to where it was and leaves it there. Judged by the middle frame of a second or so (at a few pictures a second, of four seconds), so a hitch never counts.
 */
export class Sharpness {
  private times: number[] = []; private spent = 0; private from = 0; private at = 0; private tries = 0; private content = 0;
  /** `best`: pixels per CSS pixel on a good day. Dense screens never go below 0.8, where trees start to look like stairs. */
  constructor(best: number, private least = best >= 1.5 ? 0.8 : 0.6) { this.now = best; }
  now: number;
  /** One frame took this many seconds. True if `now` changed. */
  frame(seconds: number): boolean {
    if (seconds > 1) return false;
    this.times.push(seconds); this.spent += seconds; if (this.times.length < 45 && (this.spent < 4 || this.times.length < 9)) return false;
    const mid = this.times.sort((a, b) => a - b)[this.times.length >> 1]!, was = this.now; this.times.length = this.spent = 0;
    if (mid < 0.021 || mid < this.content * 1.25) { this.tries = 0; return false; }
    if (this.tries && mid < this.at * 0.88) this.tries = 0; // it helped: carry on from here
    if (!this.tries) { this.from = this.now; this.at = mid; }
    if (this.tries === 3 || (this.tries && this.now <= this.least)) { this.now = this.from; this.content = mid; this.tries = 0; }
    else if (this.now > this.least) { this.now = Math.max(this.least, this.now * 0.85); this.tries++; }
    return this.now !== was;
  }
}
