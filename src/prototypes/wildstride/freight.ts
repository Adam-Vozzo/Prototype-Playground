import { ground } from './geography.ts';
import type { Route } from './echo.ts';

// The deck, all four passengers and the camera share one time line in sim
// seconds. No animation event has to fire for a mid-crossing save to work.
export type Traffic = { route: Route; stage: 'ready' | 'travel' | 'open'; elapsed: number };
const { min, max, abs, sin, atan2, hypot } = Math;

export function ease(t: number, a: number, b: number) {
  const f = min(1, max(0, (t - a) / (b - a)));
  return f * f * (3 - 2 * f);
}

// Short acceleration and braking, even gait through the middle of a walk.
function motion(t: number, a: number, b: number) {
  const f = min(1, max(0, (t - a) / (b - a)));
  return f < 0.1 ? (f * f) / 0.18 : f > 0.9 ? 1 - (1 - f) ** 2 / 0.18 : (f - 0.05) / 0.9;
}

export function deckZ(ferry: boolean, t: number) {
  return ferry
    ? 6.5 + 11 * ease(t, 22, 39)
    : 4.5 + 15 * (ease(t, 14, 25) - ease(t, 31, 39) + ease(t, 45, 56));
}

// The last markers fan out alongside the path, clear of panniers and feet.
export function lampGap(ferry: boolean, z: number) {
  return ferry ? 2.71 + 2.71 * ease(z, 33, 39) : 2.71 + 4.74 * ease(z, 24, 33);
}

export function berth(ferry: boolean, t: number, id: number) {
  const pony = id % 2 === 1,
    right = id >= 2,
    side = right ? 1 : -1,
    slot = pony ? -0.62 : 1.02,
    near = ferry ? 6.5 : 4.5,
    far = 24 - near;
  const start = ferry ? 4 + Number(right) * 0.6 : right ? 32.4 : 3.4;
  const ride = ferry ? 22 : right ? 45 : 14;
  const land = ferry ? 39 : right ? 56 : 25;
  const stop = ferry ? (right ? 65 : 62) : right ? 70 : 40;
  const step = motion(t, start, ride - 0.54),
    exit = motion(t, land + 0.25, stop);
  const approach = ferry ? -12.5 : -7.25,
    depot = (ferry ? 39.8 : 36.1) + 1.2 * side;
  // Keep clear of the mooring, its two flags and the four sheep by the
  // north landing. Spread out only once the hind hooves are off the ramp.
  const z =
    t < ride
      ? approach + slot + (near - approach) * step
      : t < land
        ? deckZ(ferry, t) + slot
        : far + slot + (depot - far) * exit;
  const spread = ease(z - slot, ferry ? 33 : 24, depot);
  const x = (ferry ? -32 : 32) + side * (0.625 + (ferry ? 2.95 : 4.75) * spread);
  const turn = ease(t, stop - 0.3, stop + 1.94);
  const along = (near - approach) * step + (depot - far) * exit;
  const pace =
    1.08 *
    (ease(t, start, start + 0.76) -
      ease(t, ride - 1.27, ride - 0.54) +
      ease(t, land + 0.25, land + 1.41) -
      ease(t, stop - 1, stop));
  const yaw =
    side *
    (atan2((ferry ? 2.95 : 4.75) * 6 * spread * (1 - spread), ferry ? 7 : 12) - turn * (pony ? 0.48 : 1.48));
  return {
    x,
    z,
    yaw,
    walk: min(1, max(0, pace)),
    metres: along + (ferry ? 0.67 : 1) * spread,
    aboard: t >= ride - 0.54 && t <= land + 0.25,
  };
}

// Step up onto the cap board instead of teleporting the whole rig by
// its thickness when the origin passes the lip of the slipway.
export function stepHeight(x: number, z: number) {
  const h = ground(x, z);
  const u = abs(z - 12);
  if (abs(x + 32) > 1.73 || u <= 20 || u > 20.72) return h;
  return h + (1.53 - h) * (1 - ease(u, 20, 20.72));
}

export function contact(ferry: boolean, t: number, id: number, clock: number) {
  const p = berth(ferry, t, id);
  const sway = ferry ? ease(p.z, 5, 5.52) - ease(p.z, 18.52, 19) : 0;
  const roll = 0.011 * sin(clock * 0.937) * sway;
  const deck = sway * 0.025 * sin(clock * 1.714) + (p.x + 32) * roll;
  const fore = stepHeight(p.x, p.z + 0.42),
    aft = stepHeight(p.x, p.z - 0.42);
  const base = stepHeight(p.x, p.z);
  const y = base + deck + (id % 2 ? p.walk * (0.5 * (fore + aft) - base) : 0);
  const slope = atan2(aft - fore, 0.84);
  return { ...p, y, slope, roll };
}

// A trading trip after the rescue uses the last loading slot on its own.
// Only dispatch between ranger trips. Even with steel studs, a direct
// sprint takes longer to reach either landing than it takes to disembark.
export function freightService() {
  let last = 0,
    leg = 0,
    phase = 0;
  return (elapsed: number, ferry: boolean, x: number, z: number) => {
    const near = ferry ? 6.5 : 4.5;
    const away = hypot(x - (ferry ? -32 : 32), max(0, abs(z - 12) - (12 - near)));
    const delay = 21,
      duration = 34,
      clear = away > 66;
    if (!last || elapsed < last) {
      leg = Math.floor(elapsed / (delay + duration));
      const at = elapsed % (delay + duration);
      phase = clear ? at : min(at, delay);
    } else if (phase > delay || clear) {
      phase += elapsed - last;
    } else phase = min(delay, phase + elapsed - last);
    last = elapsed;
    if (phase >= duration + delay) {
      phase %= duration + delay;
      leg++;
    }
    const back = leg % 2 === 0;
    const age = max(0, phase - delay);
    // Quicker runs on a familiar road. The shift before movement and
    // after arrival lets both animals turn on planted feet.
    const time = back ? duration - age : age;
    const b = ferry ? 4 : 32.4,
      c = ferry ? 22 : 45,
      d = ferry ? 39 : 56;
    const t =
      time <= 3
        ? (b * time) / 3
        : time <= 13
          ? b + (c - b) * ((time - 3) / 10)
          : time <= 21
            ? c + (d - c) * ((time - 13) / 8)
            : d + (72 - d) * ((time - 21) / 13);
    return {
      t,
      reverse: back ? ease(age, 0, 2) * (1 - ease(age, 32.8, 34)) : 0,
      active: phase > delay && age < 24.8,
    };
  };
}
