import { tiers, type Tier } from './wardrobe.ts';
import type { Sweep } from './voices.ts';

// One measured roll fits from the hinge opening to the latch. Schedule
// its accents on the audio clock so a slow paint never bunches them up.
// The reel's individual clicks still follow the visible portraits.
export function openChest(hit: Sweep, beat: number) {
  const span = beat * 8;
  // The lid throws a chord of bright brass and a scattering of coins.
  hit(1490, 7100, .415, .32, 0, 'air', .031);
  hit(260, 262, .29, .096);
  for (const [i, f] of [392, 588, 784, 980, 1176, 1568].entries()) {
    hit(f * .994, f, .52 - i * .03, .071 - i * .005, .012 + i * .019, 'sine', .01, i % 2 ? .61 : -.61);
  }
  for (const pan of [-.6, .6]) {
    hit(402, 5480, span * .786, .068, .24, 'air', span * .68, pan);
    hit(1764, 1800, .41, .036, .15 + .037 * pan, 'sine', .006, pan);
  }
  // One common crescendo. Layer the bells as the reel turns, saving the
  // tier-specific chords for the reveal. Leave air just before the lock.
  const lift = [392, 490, 588, 784, 880, 980, 1176, 1470];
  for (const [i, f] of lift.entries()) {
    const t = i * beat, pan = (i % 2 ? .48 : -.48);
    const body = i < 4 ? 196 : 220;
    hit(body, body, .15, .069, t, 'sine', .006);
    hit(1800, 4400, .061, .11, t, 'air', .006, -pan);
    hit(f, f * 1.003, .35, .086, t, 'triangle', .009, pan);
    hit(f * 1.5, f * 1.51, .165, .062, t + .5 * beat, 'sine', .006, -pan);
    if (i >= 2) hit(f * 2, f * 2, .256, .044, t, 'sine', .006, -pan);
    if (i >= 4) {
      hit(2460, 7200, .095, .136, t + beat * .75, 'air', .018, pan);
      hit(f * 1.25, f * 1.26, .18, .046, t + .25 * beat, 'triangle', .004, pan);
    }
    if (i >= 6) {
      hit(f * 2.5, f * 2.5, .17, .035, t + beat * .75, 'sine', .005, -pan);
      hit(body * 2, body * 2, .215, .058, t + beat * .5, 'triangle', .008);
    }
  }
}

// These sounds have their own tuning. The model's in-game call can sigh,
// crackle or growl, but collecting it should always resolve upwards.
export function rewardSound(hit: Sweep, tier: Tier, mode: 'reveal' | 'skip' | 'collect') {
  const { rank } = tiers[tier];
  const full = mode === 'reveal';
  const speed = full ? 1 : mode === 'skip' ? .56 : .4;
  const gain = full ? 1 : .72;
  const root = mode === 'collect' ? 659 : 523;
  function glint(ratio: number, delay: number, tail: number, level: number, pan = 0) {
    const f = root * ratio, t = delay * speed, duration = tail * speed;
    hit(f * .989, f, duration, level * gain, t, 'sine', .006, pan);
    hit(f * 1.99, f * 2, duration * .62, level * gain * .28, t, 'sine', .004, -pan);
  }

  if (mode === 'collect') {
    // Keep both choice buttons snappy, even on a restored or skipped chest.
    glint(1, 0, .46, .114);
    glint(1.5, .135, .69, .129);
    if (rank) glint(2, .275, .78, .078);
    if (rank > 1) glint(2.5, .37, .83, .057, .34);
    if (rank > 2) glint(3, .46, 1, .053, -.34);
    return;
  }

  // Start with a rounded, bright impact, then give each tier more space
  // across the stereo field and a longer shower of sparks.
  hit(980, 4900, .24 * speed, .172 * gain, 0, 'air', .022);
  hit(root * .499, root * .5, .42 * speed, .102 * gain);
  if (full) {
    // A wider wash behind the last bell makes the hit linger without
    // masking the next click.
    const { peak } = tiers[tier];
    hit(1300, 7400, .48, .23, peak, 'air', .045);
    for (const [i, ratio] of [1, 1.25, 1.5, 2].entries()) {
      const f = root * ratio;
      hit(f * .998, f, .76 + rank * .14, .044, peak + i * .021, 'sine', .019, i % 2 ? .59 : -.59);
    }
    // A ripple of bright coin strikes fans out from the last accent.
    for (let i = 0; i <= rank; i++) {
      const delay = peak + .079 + i * .075;
      const f = root * [3, 4, 5, 6][i];
      hit(f, f * 1.005, .43, .05 - .005 * i, delay, 'sine', .005, i % 2 ? -.7 : .7);
      hit(f * 2.63, f * 2.66, .127, .015, delay, 'sine', .003);
    }
  }
  glint(1, 0, .51, .117);
  glint(1.25, .091, .53, .111, -.16);
  glint(1.5, .19, .82, .123, .16);
  if (rank >= 1) {
    hit(1300, 6390, .36 * speed, .138 * gain, .088 * speed, 'air', .116 * speed);
    glint(2, .31, .96, .12);
    if (!full && rank === 1) glint(2.5, .378, .67, .045, -.49);
  }
  if (rank >= 2) {
    for (const pan of [-.69, .69]) {
      hit(1560, 6220, .53 * speed, .158 * gain, (.18 + pan * .041) * speed, 'air', .19 * speed, pan);
      glint(2.5, .464 + pan * .027, 1.08, .073, pan);
    }
    glint(3, .57, 1.05, .097);
  }
  if (rank === 3) {
    // Let the last pair of fireworks lift a broad, bright octave above the prize.
    hit(1900, 7880, .61 * speed, .214 * gain, .37 * speed, 'air', .284 * speed);
    glint(3.75, .67, .86, .069, -.56);
    glint(4, .81, 1.36, .098);
    for (const pan of [-.82, .82]) {
      glint(5, .935 + pan * .041, .92, .036, pan);
      glint(6, 1.057 + pan * .044, .9, .028, -pan);
    }
  }
}
