/**
 * Trades sharpness for smoothness. Feed it the time each frame took; it answers
 * with a scale for the resolution, or 0 for "leave it".
 *
 * Some browsers never go above 30 frames a second (phones saving power). A smaller
 * picture does not help there, so once it has been tried for nothing it is given back.
 */
const LEAST = 0.55;
const SETTLED = 0.88;

export function createPacer() {
  let scale = 1, top = 1, slow = 0, quick = 0, avg = 0, first = 0, fixed = false;
  const set = (v: number) => {
    slow = quick = 0;
    return (scale = v);
  };
  return (raw: number): number => {
    if (raw <= 0 || raw > 1.5) return 0; // the tab was away
    const t = Math.min(raw, 0.12);
    avg = avg ? avg + (raw - avg) * 0.12 : raw;
    if (fixed) return 0;
    if (t > 0.024) slow += t;
    else if (t < 0.0175) quick += t;
    slow = Math.max(0, slow - t * 0.15);
    if (slow > 1.6) {
      if (scale === 1) first = avg;
      if (scale > LEAST) {
        top = scale - 0.06; // that was too much, so do not go back to it
        return set(Math.max(LEAST, scale - 0.12));
      }
      slow = 0;
      if (avg > first * 0.9) {
        fixed = true;
        return set(SETTLED);
      }
    } else if (quick > 14 && scale < top) return set(Math.min(top, scale + 0.06));
    return 0;
  };
}
