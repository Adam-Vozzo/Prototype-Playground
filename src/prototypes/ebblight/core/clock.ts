// The world clock: tick counter, tide cycle, Lw(t), the Heart's beats, the priming knock, pin.
// WORLD.md 2.1. Node-safe, erasable syntax, allocation-free per tick.
//
// Time. The clock is a pure function of the tick, the world seed and the tide parameters:
//   absolute tick A = tick + offset, where offset starts at round(startCycleT * 60), so tick 0
//   is cycle 0 at second `startCycleT` (the game opens at cycle second 200).
//   Cycle 0 has the nominal slacks (45 s each). Cycle k >= 1 draws each slack in
//   45 +/- slackJitter s from the world seed (a lattice hash of the seed and k, quantised to
//   whole ticks), so a cycle is 250 to 290 s; flood and ebb stay 90 s.
// Level. Low slack Lw = low; flood low - (low - high) s(u); high slack Lw = high; ebb
//   high + (low - high) s(u); s(u) = u^2 (3 - 2u). TideState.level is in world px (tiles x 5).
// Beats. Flood: the first beat lands on the first tick of the flood, then one beat per
//   interval, the interval following the rise rate: 3.2 s at the ends, 1.8 s at mid-flood
//   (3.2 - 1.4 x rate / max rate). High slack: one slow beat every 8 s, the phase carried on
//   from the flood. Ebb and low slack: silent (beatInterval 0).
// Knock. Two thuds 0.6 s apart, `knockAt` s into a nominal low slack, i.e. 10 s before the
//   flood. When a cycle's low slack is jittered the knock moves with the flood, so it always
//   leads it by (lowSlack - knockAt) s (RULINGS R6: "10 s before the flood").
// Pin. pin(t) holds the cycle at second t (ticks still count; beats continue at the interval
//   of that second; no knock); pin(null) releases and the clock continues from that second.
import { DT, PHASE, TICK_HZ, TILE, type Clock, type Phase, type TideParams, type TideState } from '../contracts';
import { hashU32 } from './rng';

/** The foundation's clock: the contract plus what core/sim.ts needs for save, load and hash. */
export interface WorldClock extends Clock {
  setTick(tick: number): void;      // load and the jump after death: recomputes everything
  readonly offset: number;          // absolute ticks at tick 0 (changes when a pin is released)
  readonly beatPhase: number;       // 0..1 toward the next beat (part of the state hash)
}

const KNOCK_GAP = 0.6;               // s between the two thuds
const HIGH_BEAT = 8;                 // s between beats at high slack
const BEAT_ENDS = 3.2, BEAT_MID = 1.8;

const smooth = (u: number) => u * u * (3 - 2 * u);
const smoothD = (u: number) => 6 * u * (1 - u);     // ds/du, 1.5 at u = 0.5

export function createClock(p: TideParams, startCycleT: number, seed: number): WorldClock {
  const lowPx = p.low * TILE, highPx = p.high * TILE, rangePx = lowPx - highPx;
  const nominalLow = Math.round(p.lowSlack * TICK_HZ);
  const nominalHigh = Math.round(p.highSlack * TICK_HZ);
  const floodT = Math.round(p.flood * TICK_HZ), ebbT = Math.round(p.ebb * TICK_HZ);
  const jitterT = p.slackJitter * TICK_HZ;
  const knockLead = (p.lowSlack - p.knockAt) * TICK_HZ;   // ticks from the knock to the flood

  const slackTicks = (cycle: number, which: number, nominal: number) => {
    if (cycle === 0 || jitterT === 0) return nominal;
    const h = hashU32(cycle, which, (seed ^ 0x7ea1) >>> 0) / 4294967295;
    return nominal + Math.round((h * 2 - 1) * jitterT);
  };

  // Present cycle, in absolute ticks.
  let cycle = 0, cycleStart = 0, lowT = nominalLow, highT = nominalHigh, periodT = lowT + floodT + highT + ebbT;
  const setCycle = (k: number, start: number) => {
    cycle = k;
    cycleStart = start;
    lowT = slackTicks(k, 1, nominalLow);
    highT = slackTicks(k, 2, nominalHigh);
    periodT = lowT + floodT + highT + ebbT;
  };

  let offset = Math.round(startCycleT * TICK_HZ);
  let pinnedAt = -1;                 // ticks into the cycle while pinned, else -1
  let beatPhase = 0;

  const tide: TideState = {
    tick: 0, cycle: 0, t: 0, period: periodT / TICK_HZ, phase: PHASE.LOW_SLACK, u: 0,
    level: lowPx, rate: 0, beat: false, knock: false, knocked: false, beatInterval: 0, step6: 0, pinned: false,
  };

  /** Seconds between beats at `inT` ticks into the present cycle; 0 when silent. */
  const intervalAt = (inT: number): number => {
    if (inT < lowT) return 0;
    if (inT < lowT + floodT) {
      const u = (inT - lowT) / floodT;
      return BEAT_ENDS - (BEAT_ENDS - BEAT_MID) * (smoothD(u) / 1.5);
    }
    if (inT < lowT + floodT + highT) return HIGH_BEAT;
    return 0;
  };

  /** Fill level, phase, u, rate, step6 for `inT` ticks into the present cycle. */
  const fillLevel = (inT: number) => {
    let phase: Phase, u: number, level: number, rate: number;
    if (inT < lowT) {
      phase = PHASE.LOW_SLACK; u = inT / lowT; level = lowPx; rate = 0;
    } else if (inT < lowT + floodT) {
      phase = PHASE.FLOOD; u = (inT - lowT) / floodT;
      level = lowPx - rangePx * smooth(u);
      rate = (rangePx * smoothD(u)) / p.flood;
    } else if (inT < lowT + floodT + highT) {
      phase = PHASE.HIGH_SLACK; u = (inT - lowT - floodT) / highT; level = highPx; rate = 0;
    } else {
      phase = PHASE.EBB; u = (inT - lowT - floodT - highT) / ebbT;
      level = highPx + rangePx * smooth(u);
      rate = -(rangePx * smoothD(u)) / p.ebb;
    }
    tide.phase = phase;
    tide.u = u;
    tide.knocked = inT >= Math.round(lowT - knockLead);   // round 2: from the first thud to the end of the cycle
    tide.level = level;
    tide.rate = rate;
    tide.step6 = Math.min(5, Math.max(0, Math.floor(((lowPx - level) / rangePx) * 6)));
    tide.t = inT / TICK_HZ;
    tide.cycle = cycle;
    tide.period = periodT / TICK_HZ;
    tide.beatInterval = intervalAt(inT);
  };

  /** Advance the beat phase over the tick that ends at `inT`; true if a beat lands. */
  const beatStep = (inT: number): boolean => {
    const iv = intervalAt(inT);
    if (iv === 0) { beatPhase = 0; return false; }
    if (inT === lowT && pinnedAt < 0) { beatPhase = 0; return true; }   // the flood's first tick
    beatPhase += DT / iv;
    if (beatPhase >= 1) { beatPhase -= 1; return true; }
    return false;
  };

  const knockAt = (inT: number): boolean => {
    const k0 = Math.round(lowT - knockLead);
    const k1 = k0 + Math.round(KNOCK_GAP * TICK_HZ);
    return inT === k0 || inT === k1;
  };

  /** Move the present cycle so that it holds absolute tick `a`. */
  const locate = (a: number) => {
    if (a < cycleStart) setCycle(0, 0);
    while (a >= cycleStart + periodT) setCycle(cycle + 1, cycleStart + periodT);
  };

  const clock: WorldClock = {
    tide,
    get offset() { return offset; },
    get beatPhase() { return beatPhase; },
    step() {
      tide.tick++;
      if (pinnedAt >= 0) {
        tide.beat = beatStep(pinnedAt);
        tide.knock = false;
        fillLevel(pinnedAt);
        return;
      }
      const a = tide.tick + offset;
      locate(a);
      const inT = a - cycleStart;
      tide.beat = beatStep(inT);
      tide.knock = knockAt(inT);
      fillLevel(inT);
    },
    pin(cycleT: number | null) {
      if (cycleT === null) {
        if (pinnedAt < 0) return;
        // Continue from the pinned second: shift the offset so the present tick lands there.
        offset = cycleStart + pinnedAt - tide.tick;
        pinnedAt = -1;
        tide.pinned = false;
        return;
      }
      const t = Math.max(0, Math.min(periodT - 1, Math.round(cycleT * TICK_HZ)));
      pinnedAt = t;
      tide.pinned = true;
      tide.beat = false;
      tide.knock = false;
      fillLevel(t);
    },
    levelAt(cycleT: number): number {
      // The nominal cycle (no jitter), Lw in world px.
      const T = p.lowSlack + p.flood + p.highSlack + p.ebb;
      const t = ((cycleT % T) + T) % T;
      if (t < p.lowSlack) return lowPx;
      if (t < p.lowSlack + p.flood) return lowPx - rangePx * smooth((t - p.lowSlack) / p.flood);
      if (t < p.lowSlack + p.flood + p.highSlack) return highPx;
      return highPx + rangePx * smooth((t - p.lowSlack - p.flood - p.highSlack) / p.ebb);
    },
    setTick(tick: number) {
      // Recompute everything from scratch (load, the jump after death). Beat phase is
      // replayed from the start of the present cycle, so the result equals stepping.
      pinnedAt = -1;
      tide.pinned = false;
      tide.tick = tick;
      const a = tick + offset;
      setCycle(0, 0);
      locate(a);
      const inT = a - cycleStart;
      beatPhase = 0;
      let beat = false;
      for (let s = lowT; s <= inT; s++) beat = beatStep(s);
      tide.beat = beat;
      tide.knock = knockAt(inT);
      fillLevel(inT);
    },
  };
  clock.setTick(0);
  tide.beat = false;
  tide.knock = false;
  return clock;
}
