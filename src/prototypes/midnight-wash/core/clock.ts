/** Frames kept to work the screen's refresh out from, and how many it needs before it trusts itself. */
const KEEP = 120, SURE = 24;

/**
 * How long each frame is really on screen. Browsers round and jitter the time they hand out, but a screen refreshes like clockwork:
 * so learn its period and count in whole refreshes. Anything that doesn't fit (a new screen, one without a fixed rate) is passed on as it came.
 */
export class FrameClock {
  private raw = new Float64Array(KEEP); private beats = new Float64Array(KEEP);
  private at = 0; private n = 0; private time = 0; private count = 0; private odd = 0;
  /** Seconds between refreshes, 0 until it's known. */
  period = 0;

  step(raw: number): number {
    if (!(raw > 0)) return 0;
    if (!this.period) { this.raw[this.n++] = raw; if (this.n >= SURE) this.learn(); return raw; }
    const p = this.period, k = Math.round(raw / p), fits = k > 0 && Math.abs(raw - k * p) < Math.min(0.0013, p * 0.3);
    if (!fits) { this.odd += 1; if (this.odd > 6) { this.odd = this.n = this.at = this.time = this.count = this.period = 0; } return raw; }
    this.odd = Math.max(0, this.odd - 0.1);
    this.keep(raw, k); this.period = this.time / this.count;
    return k * this.period;
  }
  /** The middle one of the first frames is about right; the ones that agree with it make it exact. */
  private learn(): void {
    const first = Array.from(this.raw.subarray(0, this.n)), p = [...first].sort((a, b) => a - b)[this.n >> 1]!;
    this.n = this.at = this.time = this.count = this.odd = 0;
    for (const raw of first) { const k = Math.round(raw / p); if (k > 0 && Math.abs(raw - k * p) < Math.min(0.0013, p * 0.3)) this.keep(raw, k); }
    if (this.n >= SURE / 2) this.period = this.time / this.count; else this.n = this.at = this.time = this.count = 0;
  }
  private keep(raw: number, k: number): void {
    const i = this.at; if (this.n === KEEP) { this.time -= this.raw[i]!; this.count -= this.beats[i]!; } else this.n++;
    this.raw[i] = raw; this.beats[i] = k; this.time += raw; this.count += k; this.at = (i + 1) % KEEP;
  }
}
