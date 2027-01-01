import { fractions } from './fractions';
import type { Weather } from './types';

/**
 * The weather as it is right now. A road's own weather (`leg.spec.weather`) is what it's coming to: the night is planned by that, but
 * tyres, pictures and sound go by this, so driving from one road onto the next never switches the rain in a frame. Rain walks in as a front, the road wets just behind it and dries long after.
 */
interface Sky { readonly time: number; readonly car: { readonly leg: { readonly spec: { readonly weather: Weather } } } }
interface Now { at: number; readonly now: Weather; readonly pace: Weather }
/** How fast each comes and goes, a second. Half way is 1.7 of these in, nine tenths 3.9. */
const COMES: Weather = { rain: 1.1, wet: 0.8, fog: 0.8 }, GOES: Weather = { rain: 1, wet: 0.17, fog: 0.7 };
const all = new WeakMap<Sky, Now>();

/** Leans into the change, and out of it: no jolt at either end. The same however the seconds are cut up. */
function ease(w: Now, what: keyof Weather, to: number, dt: number): void {
  const off = w.now[what] - to, k = off < 0 ? COMES[what] : GOES[what], e = Math.exp(-k * dt), n = (w.pace[what] + k * off) * dt, x = to + (off + n) * e;
  w.pace[what] = (w.pace[what] - k * n) * e; w.now[what] = x < 0 ? 0 : x > 1 ? 1 : x;
}
/** One answer for everyone who asks, on the sim's own clock: it holds when the game's paused. A new sim starts in its road's weather, so a cut is a cut. Read it, don't keep it. */
export function weatherNow(sim: Sky): Weather {
  const W = sim.car.leg.spec.weather; let w = all.get(sim);
  if (!w) all.set(sim, (w = { at: sim.time, now: fractions({ rain: W.rain, wet: W.wet, fog: W.fog }), pace: fractions({ rain: 0, wet: 0, fog: 0 }) }));
  const dt = sim.time - w.at; if (dt > 0) { w.at = sim.time; ease(w, 'rain', W.rain, dt); ease(w, 'wet', W.wet, dt); ease(w, 'fog', W.fog, dt); }
  return w.now;
}
