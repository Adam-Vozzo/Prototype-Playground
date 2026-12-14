// What a dust bunny does to the air, and what the air does back. Pure: only three's math and an
// injected random(), so scripts/test-soft-cube.mjs can run it under node.
//
// Two things live here.
//  - air(): the bunny's own flight. It weighs nothing, so drag is everything: thrown, it stops
//    in a hand's width, then rides on the air it dragged along (the wake) and sinks like a
//    feather in syrup.
//  - step(): the fluff that comes off it. Motes hang and die out. Wisps drift down on the wake
//    and the room's draught, land as tufts, get rolled along the floor by a near miss, and jump
//    back onto the bunny (static) when it passes close: it grows; shedding shrinks it.
import { Vector3 } from 'three';

export const MOTE = 0;
export const WISP = 1;
export const DEAD = 0;
export const AIR = 1;
export const LANDED = 2;

/** Seconds a shed wisp must be clear of the bunny before it can cling to it again. */
export const CLING_AFTER = 3.5;
/** How far past its own radius the bunny's static reaches. */
export const CLING_REACH = 0.34;
export const MASS_MIN = 0.62;
export const MASS_MAX = 1.5;
const MAX_EVENTS = 12;

export interface DustEvent { x: number; y: number; z: number; size: number }
export type DustSim = ReturnType<typeof dustSim>;

export function dustSim(count: number, random: () => number) {
  const p = new Float32Array(count * 3);
  const v = new Float32Array(count * 3);
  const age = new Float32Array(count);
  const life = new Float32Array(count);
  const size = new Float32Array(count);
  const seed = new Float32Array(count);
  const kind = new Uint8Array(count);
  const mode = new Uint8Array(count);
  /** The air the bunny has dragged along with it, room units / s. */
  const wake = new Vector3();
  /** Tufts the bunny picked up since the host last looked. */
  const events: DustEvent[] = Array.from({ length: MAX_EVENTS }, () => ({ x: 0, y: 0, z: 0, size: 0 }));
  const state = { mass: 1, eventCount: 0, gathered: 0, motes: 0, airborne: 0, landed: 0 };
  let cursor = 0;

  /** Let one piece go. `fromBody` wisps are taken out of the bunny's own mass. Returns the slot, or -1. */
  function shed(x: number, y: number, z: number, vx: number, vy: number, vz: number, what: number, fromBody: boolean): number {
    if (what === WISP && fromBody && state.mass <= MASS_MIN) what = MOTE; // nothing left to lose but dust
    // Prefer a free slot; never evict fluff that is lying on the floor for a mote.
    let slot = -1;
    for (let tries = 0; tries < count; tries++) {
      const i = cursor++ % count;
      if (mode[i] === DEAD || (tries >= 16 && kind[i] === MOTE) || (tries >= count - 1 && what === WISP)) { slot = i; break; }
    }
    if (slot < 0) return -1;
    const j = slot * 3;
    p[j] = x; p[j + 1] = y; p[j + 2] = z;
    v[j] = vx; v[j + 1] = vy; v[j + 2] = vz;
    age[slot] = 0;
    seed[slot] = random();
    kind[slot] = what;
    mode[slot] = AIR;
    if (what === WISP) {
      size[slot] = 0.055 + 0.075 * random() * random();
      life[slot] = 0;
      if (fromBody) state.mass = Math.max(MASS_MIN, state.mass - size[slot] * 0.2);
    } else {
      size[slot] = 0.006 + 0.009 * random();
      life[slot] = 5 + 9 * random();
    }
    return slot;
  }

  /** Fluff that was already in the room: along the skirting and in the corners, where it collects. */
  function scatter(half: Vector3, n: number): void {
    for (let i = 0; i < n; i++) {
      const edge = random() < 0.7;
      const x = (random() * 2 - 1) * half.x * (edge ? 0.92 : 0.6);
      const z = edge ? -half.z * (0.55 + 0.4 * random()) : (random() * 2 - 1) * half.z * 0.7;
      const slot = shed(random() < 0.5 && edge ? Math.sign(x || 1) * half.x * (0.8 + 0.15 * random()) : x, 0, z, 0, 0, 0, WISP, false);
      if (slot < 0) return;
      size[slot] *= 1.25;
      p[slot * 3 + 1] = -half.y + size[slot] * 0.25;
      mode[slot] = LANDED;
      life[slot] = 1e9; // it was here before you were
    }
  }

  function clear(): void {
    mode.fill(DEAD);
    wake.set(0, 0, 0);
    state.eventCount = state.motes = state.airborne = state.landed = 0;
  }

  /**
   * The bunny's flight for one physics substep: changes `vel` and `spin` in place.
   * `sag` is the steady downward pull, room units / s² (the host's spring holds it up).
   */
  function air(vel: Vector3, spin: Vector3, dt: number, t: number, sag: number, calm: boolean): void {
    // The air around it gets going too, late, and keeps going after it has stopped.
    // It is a small thing in a big room, so the air only ever takes up part of its speed, and
    // loses that again within a second or so.
    const f = 1 - Math.exp(-dt / 0.25), fade = Math.exp(-dt / 0.8);
    wake.x = (wake.x + (vel.x - wake.x) * f) * fade;
    wake.y = (wake.y + (vel.y - wake.y) * f) * fade;
    wake.z = (wake.z + (vel.z - wake.z) * f) * fade;
    // Drag against air that is already moving with it: brutal on a throw, gentle on a drift.
    const rx = vel.x - wake.x * 0.7, ry = vel.y - wake.y * 0.7, rz = vel.z - wake.z * 0.7;
    const rel = Math.hypot(rx, ry, rz);
    const k = 1 - Math.exp(-dt * (2 + 6 * rel));
    vel.x -= rx * k;
    vel.y -= ry * k;
    vel.z -= rz * k;
    vel.y -= sag * dt;
    if (!calm) {
      // The room is never quite still.
      vel.x += 0.1 * Math.sin(t * 0.23 + 1.7) * Math.sin(t * 0.071 + 0.4) * dt;
      vel.y += 0.05 * Math.sin(t * 0.31) * dt;
      vel.z += 0.04 * Math.sin(t * 0.17 + 2.6) * dt;
    }
    // It tumbles like a weed: the wind it feels rolls it over, and the same air stops it.
    const w = spin.length();
    spin.multiplyScalar(Math.exp(-dt * (1.6 + 0.9 * w)));
    spin.x += rz * 2.5 * dt;
    spin.z -= rx * 2.5 * dt;
  }

  /** Advance the loose fluff. `pos` and `radius` are the bunny's. */
  function step(dt: number, pos: Vector3, radius: number, t: number, half: Vector3, calm: boolean): void {
    const core = radius * 0.8;
    const cling = radius + CLING_REACH;
    const wind = wake.length();
    const still = calm ? 0.3 : 1;
    let motes = 0, airborne = 0, landed = 0;
    for (let i = 0; i < count; i++) {
      if (mode[i] === DEAD) continue;
      const j = i * 3;
      const wisp = kind[i] === WISP;
      age[i] += dt;
      const rx = p[j] - pos.x, ry = p[j + 1] - pos.y, rz = p[j + 2] - pos.z;
      const d = Math.hypot(rx, ry, rz) || 1e-6;
      const near = Math.exp(-(d * d) / 0.4);

      if (mode[i] === LANDED) {
        if (age[i] >= life[i]) { mode[i] = DEAD; continue; }
        landed++;
        if (d < cling) {
          // Static: it stands up and jumps.
          mode[i] = AIR;
          age[i] = CLING_AFTER;
          v[j] = 0; v[j + 1] = 0.3; v[j + 2] = 0;
        } else if (wind * near > 0.3) {
          // A near miss rolls it along the floor; a real gust lifts it.
          p[j] = clamp(p[j] + wake.x * near * 0.6 * dt, half.x - size[i] * 0.3);
          p[j + 2] = clamp(p[j + 2] + wake.z * near * 0.6 * dt, half.z - size[i] * 0.3);
          if (wind * near > 1.1) {
            mode[i] = AIR;
            age[i] = 0;
            v[j] = wake.x * 0.3; v[j + 1] = 0.25 + 0.3 * seed[i]; v[j + 2] = wake.z * 0.3;
          }
        }
        continue;
      }

      if (!wisp && age[i] >= life[i]) { mode[i] = DEAD; continue; }
      if (wisp) airborne++; else motes++;
      // The air here: the bunny's wake, plus the room's slow draught.
      const ph = seed[i] * 40;
      let ux = wake.x * near * 0.9 + still * 0.05 * Math.sin(t * 0.4 + ph + p[j + 1] * 1.3);
      let uy = wake.y * near * 0.9 + still * 0.03 * Math.sin(t * 0.33 + ph * 1.7);
      let uz = wake.z * near * 0.9 + still * 0.04 * Math.cos(t * 0.37 + ph * 0.6 + p[j] * 1.1);
      if (wisp) {
        // It falls like a feather: slowly, slipping from side to side.
        uy -= 0.1 + 0.16 * seed[i];
        ux += still * 0.07 * Math.sin(t * 2.1 + ph);
        uz += still * 0.05 * Math.cos(t * 1.7 + ph * 1.3);
        if (age[i] >= CLING_AFTER && d < cling) {
          if (d < core) {
            // Home again.
            state.mass = Math.min(MASS_MAX, state.mass + size[i] * 0.2);
            state.gathered++;
            if (state.eventCount < MAX_EVENTS) {
              const e = events[state.eventCount++];
              e.x = p[j]; e.y = p[j + 1]; e.z = p[j + 2]; e.size = size[i];
            }
            mode[i] = DEAD;
            airborne--;
            continue;
          }
          const pull = (0.5 + 1.9 * (1 - (d - core) / (cling - core))) / d;
          ux -= rx * pull;
          uy -= ry * pull;
          uz -= rz * pull;
        }
      } else {
        uy -= 0.012;
        if (d < radius) { ux += (rx / d) * 0.4; uy += (ry / d) * 0.4; uz += (rz / d) * 0.4; } // swept aside
      }
      const k = 1 - Math.exp(-dt * (wisp ? 5 : 3.2));
      v[j] += (ux - v[j]) * k;
      v[j + 1] += (uy - v[j + 1]) * k;
      v[j + 2] += (uz - v[j + 2]) * k;
      p[j] += v[j] * dt;
      p[j + 1] += v[j + 1] * dt;
      p[j + 2] += v[j + 2] * dt;
      const m = size[i] * 0.25;
      for (let a = 0; a < 3; a++) {
        const lim = (a === 0 ? half.x : a === 1 ? half.y : half.z) - m;
        if (p[j + a] > lim) { p[j + a] = lim; v[j + a] = 0; }
        else if (p[j + a] < -lim) {
          p[j + a] = -lim;
          v[j + a] = 0;
          if (a !== 1) continue;
          // The floor.
          if (wisp) {
            mode[i] = LANDED;
            age[i] = 0;
            life[i] = 40 + 40 * seed[i];
            v[j] = v[j + 2] = 0;
          } else age[i] = Math.max(age[i], life[i] - 0.8);
        }
      }
    }
    state.motes = motes;
    state.airborne = airborne;
    state.landed = landed;
  }

  return { p, v, age, life, size, seed, kind, mode, wake, events, state, count, shed, scatter, clear, air, step };
}

function clamp(x: number, lim: number): number {
  return x > lim ? lim : x < -lim ? -lim : x;
}
