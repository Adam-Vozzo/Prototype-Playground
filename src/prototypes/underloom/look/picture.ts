/** The saved choice is shared between slots. A poor run of frames is only for this visit. */
export const AUTO = 0, FULL = 1, LIGHT = 2;

export class Picture {
  private automatic = false;
  private elapsed = 0;
  private frames = 0;
  private slow = 0;
  private windows = 0;

  light(choice = AUTO) {
    return choice === LIGHT || (choice === AUTO && this.automatic);
  }

  /** Use presentation intervals, never simulation time. Two poor seconds, not one room load.
   * Keep a decision for this visit: an easier room mustn't make the next hard one stutter again. */
  watch(seconds: number, safe: boolean) {
    if (this.automatic || seconds > 0.25 || seconds <= 0) return false;
    this.frames++;
    this.elapsed += seconds;
    if (seconds >= 0.025) this.slow++;
    if (this.elapsed >= 1) {
      this.windows = this.slow * 2 >= this.frames ? this.windows + 1 : 0;
      this.elapsed = this.slow = this.frames = 0;
    }
    if (this.windows < 2 || !safe) return false;
    return (this.automatic = true);
  }
}
