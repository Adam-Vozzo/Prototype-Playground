import type { Course, Waypoint, Point, Pad } from './course';
import type { Terrain } from './terrain';

export type Shot = {
  frames: Point[];
  landed: number; // Landmark index, array length for open ground, or -1 for a miss.
  events: { frame: number; kind: Pad }[];
  bounces: number[]; // Flight segments that start on impact and reset the tumble.
  slides: { start: number; end: number }[]; // Touchdown through the last frame on ordinary ground.
};

export const STEP = 1 / 120;
const GRAVITY = 36;
const RANGE = 10;
const SPRING_RANGE = 14.4;
const SPRING_TIME = 1.16;
const ICE_RANGE = 5.4;
const ICE_TIME = .64;
const STICKY_RANGE = .62;

// Carry most of the approach speed onto open ground. Ease off for tiny
// corrective hops and cap the speed coming out of powerful launch pads.
// Tight approaches spend more of the same pull range in the air.
export function landingSlide(speed: number, tight = false) {
  const carried = tight ? Math.min(speed * .44, 4.7) : Math.min(speed * .76, speed * speed * .15, 8.25);
  const duration = carried / (tight ? 20 : 15);
  return { duration, distance: carried * duration / 2 };
}

export const radiusOf = (stop: Waypoint) => stop.size * (stop.kind === 'spring' ? .39 : .4);
export function contains(stop: Waypoint, x: number, z: number) {
  return (x - stop.x) ** 2 + (z - stop.z) ** 2 <= radiusOf(stop) ** 2;
}

// The guide, camera framing, pickup highlights and power meter all read
// the same prefix. A later bounce or skid into water is still a good hit.
export function firstContact(shot: Shot) {
  const last = shot.frames.length - 1;
  const event = shot.events[0];
  const end = Math.min(shot.slides[0]?.start ?? last, event?.frame ?? last);
  const pad = event?.frame === end ? event.kind : undefined;
  return {
    frames: shot.frames.slice(0, end + 1),
    miss: pad === 'thorn' || (end === last && shot.landed < 0),
    pad,
  };
}

// The frame clock is exclusive. A frame of 12.5 has shown sample 12,
// and a frame of exactly 12 has shown sample 11.
export function isSliding(flight?: { shot: Shot; frame: number }) {
  return !!flight && flight.shot.slides.some(s => flight.frame > s.start && flight.frame <= s.end);
}

// Catch the currently displayed ground sample. Allow a press up to 100 ms
// early, but never pull the player out of the air, a pad or a hazard.
export function catchSlide(course: Course, shot: Shot, frame: number): Shot | undefined {
  const current = Math.ceil(frame) - 1;
  const skid = shot.slides.find(s => current >= s.start - .1 / STEP && current < s.end);
  if (!skid) return;
  const stop = Math.max(skid.start, current);
  const { x, z } = shot.frames[stop];
  const index = course.stops.findIndex(p => contains(p, x, z));
  return {
    frames: shot.frames.slice(0, stop + 1),
    landed: index < 0 ? course.stops.length : index,
    slides: shot.slides.filter(s => s.end < stop).concat({ start: skid.start, end: stop }),
    events: shot.events.filter(e => e.frame < stop),
    bounces: shot.bounces.filter(i => i < stop),
  };
}

// World yaw is measured from +Z. Trace back over a vertical fall against
// a wall, but never use the displacement between two portal doors.
export function landingYaw(shot: Shot, frame: number) {
  const to = shot.frames[frame];
  for (let i = frame - 1; i >= 0; i--) {
    if (shot.events.some(e => e.kind === 'portal' && e.frame === i)) return;
    const dx = to.x - shot.frames[i].x, dz = to.z - shot.frames[i].z;
    if (dx || dz) return Math.atan2(dx, dz);
  }
}

export function touchesGem(feet: Point, gem: Point) {
  return Math.abs(feet.y + .5 - gem.y) <= 1.65
    && (feet.x - gem.x) ** 2 + (feet.z - gem.z) ** 2 <= 1.2 ** 2;
}

// A landing needs space to take off as well as room for the body. A jump
// that clears the canopy only tests the voxels at its actual flight height.
function obstructed(terrain: Terrain, x: number, y: number, z: number) {
  return terrain.unsafeRest?.(x, y, z) ?? terrain.blocked?.(x, y, z) ?? false;
}

// Older checkpoints can be tucked beneath eaves or branches. Preserve the
// shot count and pickups by moving a covered lie to nearby open ground.
export function safeLanding(terrain: Terrain, point: Point): Point | undefined {
  const { x, y, z } = point;
  if (terrain.wet(x, z) || Math.abs(terrain.height(x, z) - y) >= .1) return;
  if (!obstructed(terrain, x, y, z)) return point;
  for (let radius = .125; radius <= 3; radius += .125) {
    for (let i = 0; i < 32; i++) {
      const a = i * Math.PI / 16;
      const u = x + radius * Math.cos(a), v = z + radius * Math.sin(a);
      const h = terrain.height(u, v);
      if (Math.abs(h - y) > .5 || terrain.wet(u, v) || obstructed(terrain, u, h, v)) continue;
      if (terrain.devices.some(({ stop }) => contains(stop, u, v))) continue;
      return { x: u, y: h, z: v };
    }
  }
}

// A wall kills forward speed. If the sprout was above a roof or branch,
// back up along this arc to the last clear drop. Never erase a pad contact.
function fallClear(frames: Point[], terrain: Terrain, takeoff: number) {
  while (frames.length > takeoff + 1) {
    const { x, y, z } = frames.at(-1)!;
    const ground = terrain.height(x, z);
    if (obstructed(terrain, x, ground, z)) {
      frames.pop();
      continue;
    }
    const start = frames.length;
    const vy = Math.min(0, (y - frames[start - 2].y) / STEP);
    for (let i = 1; ; i++) {
      const t = i * STEP;
      const feet = Math.max(ground, y + t * (vy - GRAVITY / 2 * t));
      if (terrain.blocked?.(x, feet, z)) break;
      frames.push({ x, y: feet, z });
      if (feet === ground) return false;
    }
    frames.length = start - 1;
  }
  // A shot straight into a wall at arm's length still has a landing frame.
  frames.push({ ...frames[takeoff] });
  return false;
}

// The prediction and the real flight share the whole path, including the
// contact frame on each pad. Allow a little clearance when taking off
// uphill from a narrow shoreline or a ramp at the end of a bridge.
function arc(frames: Point[], terrain: Terrain, vx: number, vz: number, duration: number, rise = 0) {
  const takeoff = frames.length - 1, start = frames[takeoff];
  const vy = duration * GRAVITY / 2 + rise / duration;
  const height = (t: number) => start.y + t * (vy - GRAVITY / 2 * t);
  const airborne = (t: number, y: number, floor: number) =>
    y > floor || (t * GRAVITY < vy && floor <= start.y + 1.05);
  for (let i = 1; ; i++) {
    const t = i * STEP;
    const x = start.x + vx * t, y = height(t), z = start.z + vz * t;
    const floor = terrain.height(x, z);
    if (airborne(t, y, floor)) {
      if (terrain.blocked?.(x, Math.max(y, floor), z)) return fallClear(frames, terrain, takeoff);
      frames.push({ x, y: Math.max(y, floor), z });
      continue;
    }
    let lo = t - STEP, hi = t;
    for (let j = 0; j < 16; j++) {
      const mid = (lo + hi) / 2;
      const ground = terrain.height(start.x + vx * mid, start.z + vz * mid);
      if (airborne(mid, height(mid), ground)) lo = mid;
      else hi = mid;
    }
    const a = start.x + vx * hi, b = start.z + vz * hi;
    const ground = terrain.height(a, b);
    if (obstructed(terrain, a, ground, b)) return fallClear(frames, terrain, takeoff);
    frames.push({ x: a, y: ground, z: b });
    return true;
  }
}

// Ground travel shares the flight timeline, including pickup and pad tests.
// Ice carries through the far edge. A normal landing eases to rest.
function skid(frames: Point[], terrain: Terrain, dx: number, dz: number, duration: number, from?: Waypoint) {
  const start = frames[frames.length - 1];
  const ticks = Math.ceil(duration / STEP);
  for (let j = 1; j <= ticks; j++) {
    const t = j / ticks, d = from ? t * (1.65 - .65 * t) : t * (2 - t);
    const x = start.x + d * dx, z = start.z + d * dz, y = terrain.height(x, z);
    if (obstructed(terrain, x, y, z)) return;
    const wet = terrain.wet(x, z);
    // Follow one terrain step, but never climb a cliff during a slide.
    if (!from && !wet && Math.abs(y - frames.at(-1)!.y) > .25 + 1e-5) return;
    frames.push({ x, y, z });
    if (wet || terrain.devices.some(({ stop }) => stop !== from && contains(stop, x, z))) return;
  }
}

export function simulate(course: Course, terrain: Terrain, origin: Point, dx: number, dz: number, power: number): Shot {
  const { stops } = course;
  const frames = [{ x: origin.x, y: origin.y, z: origin.z }];
  const bounces: number[] = [], events: Shot['events'] = [];
  const slides: Shot['slides'] = [];
  const result = (landed: number): Shot => ({ frames, bounces, events, slides, landed });
  function jump(vx: number, vz: number, time: number, rise = 0) {
    const speed = Math.hypot(vx, vz);
    const takeoff = frames.length - 1;
    // Reserve the end of the aimed range for the glide. If touching down
    // early would clip scenery, hit a pad or miss a narrow bank, take the
    // longer aerial approach instead. Only the chosen path fires events.
    for (const tight of [false, true]) {
      frames.length = takeoff + 1;
      const slide = landingSlide(speed, tight);
      const coast = speed > 0 ? slide.distance / speed : 0;
      const air = 1 - coast / time;
      if (!arc(frames, terrain, vx * air, vz * air, time, rise)) continue;
      const start = frames.length - 1, { x, z } = frames[start];
      if (!coast || terrain.wet(x, z) || terrain.devices.some(({ stop }) => contains(stop, x, z))) continue;
      skid(frames, terrain, vx * coast, vz * coast, slide.duration);
      const end = frames.length - 1;
      if (!tight && end - start < Math.ceil(slide.duration / STEP)) continue;
      if (end > start) slides.push({ start, end });
      return;
    }
  }
  const length = Math.hypot(dx, dz) || 1;
  let ux = dx / length, uz = dz / length;
  const sticky = terrain.devices.some(({ stop }) => stop.kind === 'brake' && contains(stop, origin.x, origin.z));
  const strength = Math.max(0, Math.min(1, power));
  const duration = .36 + .59 * strength;
  const speed = RANGE * strength / duration * (sticky ? STICKY_RANGE : 1);
  jump(ux * speed, uz * speed, duration);

  // A pad can fire at most once in a chain. A low-power shot straight back
  // onto the same pad ends safely instead of trapping the player.
  const used = new Set<Waypoint>();
  for (;;) {
    const frame = frames.length - 1;
    const { x, y, z } = frames[frame];
    if (terrain.wet(x, z)) return result(-1);
    const index = stops.findIndex(p => contains(p, x, z));
    const device = terrain.devices.find(({ stop }) => contains(stop, x, z));
    const pad = device?.stop;
    const landed = index < 0 ? stops.length : index;
    if (!pad?.kind || used.has(pad)) return result(landed);
    used.add(pad);
    events.push({ frame, kind: pad.kind });
    if (pad.kind === 'thorn') return result(-1);
    if (pad.kind === 'brake') return result(landed);
    if (pad.kind === 'ice') {
      skid(frames, terrain, ux * ICE_RANGE, uz * ICE_RANGE, ICE_TIME, pad);
      continue;
    }
    if (pad.kind === 'spring') {
      bounces.push(frame);
      jump(ux * SPRING_RANGE / SPRING_TIME, uz * SPRING_RANGE / SPRING_TIME, SPRING_TIME);
      continue;
    }
    const exit = device?.target;
    if (!exit) return result(landed);
    if (pad.kind === 'portal') {
      // Adjacent samples are the two doors. No sweep through the intervening ground.
      const ground = terrain.height(exit.x, exit.z);
      if (obstructed(terrain, exit.x, ground, exit.z)) {
        events.pop();
        return result(landed);
      }
      frames.push({ x: exit.x, y: ground, z: exit.z });
      continue;
    }
    // Fans centre the landing high over the far bank. A low bank shot
    // preserves the entry offset, so a wide approach stays wide on exit.
    const fan = pad.kind === 'fan';
    const vx = exit.x - (fan ? x : pad.x), vz = exit.z - (fan ? z : pad.z);
    const distance = Math.hypot(vx, vz) || 1;
    ux = vx / distance;
    uz = vz / distance;
    const travel = fan ? 1.38 : .81;
    bounces.push(frame);
    jump(vx / travel, vz / travel, travel, terrain.height(exit.x, exit.z) - y);
  }
}
