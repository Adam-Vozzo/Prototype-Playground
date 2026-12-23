/** Walking and looking. Keys and mouse, or two thumbs. */
import { clamp, NORTH, SOUTH } from './time';
import type { World } from './world';

export const EYE = 1.72;
const WALK = 7, RUN = 13;

export interface Player {
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  vy: number;
  yaw: number;
  pitch: number;
  /** 0 standing, 1 walking, ~1.8 running. */
  pace: number;
  still: number;
  /** Standing on: 'land' | 'solid' | 'shadow' | 'sea' | 'air'. */
  on: string;
  /** Set while the world puts you back after a fall. */
  caught: number;
  frozen: boolean;
  put(x: number, z: number, yaw?: number, y?: number): void;
  /** After put() without a height: stand on whatever is there. */
  settle(world: World): void;
  update(dt: number, world: World): void;
  /** For tests and gamepads: x right, y forward, −1…1. */
  drive: { x: number; y: number; run: boolean };
}

export interface ControlsOptions {
  surface: HTMLElement;
  signal: AbortSignal;
  stick: HTMLElement;
  knob: HTMLElement;
  sensitivity(): number;
  onLock(locked: boolean): void;
  /** True while menus are up. */
  blocked(): boolean;
}

export function createPlayer(o: ControlsOptions): Player {
  const keys = new Set<string>();
  const { surface, signal } = o;
  let stickId = -1, lookId = -1, sx = 0, sy = 0, lx = 0, ly = 0;
  const touch = { x: 0, y: 0 };
  let safe = { x: 0, y: 0, z: 0 };
  let safeAge = 0;

  const KEYS = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight'];
  addEventListener('keydown', (e) => {
    if (o.blocked() || e.metaKey || e.ctrlKey || e.altKey) return;
    if (!KEYS.includes(e.code)) return;
    if ((e.target as HTMLElement)?.closest?.('input,select,textarea')) return;
    keys.add(e.code);
    e.preventDefault();
  }, { signal });
  addEventListener('keyup', (e) => keys.delete(e.code), { signal });
  addEventListener('blur', () => keys.clear(), { signal });

  const turn = (dx: number, dy: number, k: number) => {
    p.yaw -= dx * k * o.sensitivity();
    p.pitch = clamp(p.pitch - dy * k * o.sensitivity(), -1.35, 1.45);
  };
  const fine = matchMedia('(pointer: fine)').matches;
  surface.addEventListener('pointerdown', (e) => {
    if (o.blocked()) return;
    if (e.pointerType === 'mouse') {
      if (e.button !== 0) return;
      if (fine && document.pointerLockElement !== surface && surface.requestPointerLock) {
        const r = surface.requestPointerLock() as unknown as Promise<void> | undefined;
        r?.catch?.(() => {});
      }
      lookId = e.pointerId;
      lx = e.clientX;
      ly = e.clientY;
      return;
    }
    e.preventDefault();
    surface.setPointerCapture(e.pointerId);
    const box = surface.getBoundingClientRect();
    if (stickId < 0 && e.clientX - box.left < box.width * 0.45) {
      stickId = e.pointerId;
      sx = e.clientX;
      sy = e.clientY;
      o.stick.style.transform = `translate(${sx - box.left}px, ${sy - box.top}px)`;
      o.stick.classList.add('is-on');
      o.knob.style.transform = '';
    } else if (lookId < 0) {
      lookId = e.pointerId;
      lx = e.clientX;
      ly = e.clientY;
    }
  }, { signal });
  surface.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') {
      if (o.blocked()) return;
      if (document.pointerLockElement === surface) turn(clamp(e.movementX, -160, 160), clamp(e.movementY, -160, 160), 0.0021);
      else if (e.pointerId === lookId) {
        turn(e.clientX - lx, e.clientY - ly, 0.0034);
        lx = e.clientX;
        ly = e.clientY;
      }
      return;
    }
    if (e.pointerId === stickId) {
      let dx = (e.clientX - sx) / 52, dy = (e.clientY - sy) / 52;
      const l = Math.hypot(dx, dy);
      if (l > 1) {
        dx /= l;
        dy /= l;
      }
      touch.x = dx;
      touch.y = -dy;
      o.knob.style.transform = `translate(${dx * 38}px, ${dy * 38}px)`;
      o.stick.classList.toggle('is-run', l > 1.45);
      touchRun = l > 1.45;
    } else if (e.pointerId === lookId) {
      turn(e.clientX - lx, e.clientY - ly, 0.0052);
      lx = e.clientX;
      ly = e.clientY;
    }
  }, { signal });
  let touchRun = false;
  const up = (e: PointerEvent) => {
    if (e.pointerId === stickId) {
      stickId = -1;
      touch.x = touch.y = 0;
      touchRun = false;
      o.stick.classList.remove('is-on', 'is-run');
    }
    if (e.pointerId === lookId) lookId = -1;
  };
  surface.addEventListener('pointerup', up, { signal });
  surface.addEventListener('pointercancel', up, { signal });
  surface.addEventListener('lostpointercapture', up, { signal });
  document.addEventListener('pointerlockchange', () => o.onLock(document.pointerLockElement === surface), { signal });
  signal.addEventListener('abort', () => document.pointerLockElement === surface && document.exitPointerLock(), { once: true });

  const p: Player = {
    x: 0, y: 0, z: 0, vx: 0, vz: 0, vy: 0, yaw: 0, pitch: 0.02, pace: 0, still: 0, on: 'land', caught: 0, frozen: false,
    drive: { x: 0, y: 0, run: false },
    put(x, z, yaw = p.yaw, y = NaN) {
      p.x = x;
      p.z = z;
      p.yaw = yaw;
      p.y = y;
      p.vx = p.vz = p.vy = 0;
      safeAge = 0;
    },
    settle(world) {
      if (!Number.isNaN(p.y)) return;
      p.y = world.floor(p.x, p.z, 1e3)?.y ?? 0;
      safe = { x: p.x, y: p.y, z: p.z };
      if (!world.land.inPit(p.x, p.z, 1.6)) return;
      // Arrived over a pit, on a shadow or on the night. That floor can leave, so be put back at the nearest edge.
      for (let r = 2; r < 60; r += 2) for (let i = 0; i < 16; i++) {
        const x = p.x + Math.cos((i * Math.PI) / 8) * r, z = p.z + Math.sin((i * Math.PI) / 8) * r;
        if (world.land.inPit(x, z, 1.6)) continue;
        safe = { x, y: world.floor(x, z, p.y + 3)?.y ?? p.y, z };
        return;
      }
    },
    update(dt, world) {
      p.settle(world);
      const k = (a: string, b: string) => (keys.has(a) || keys.has(b) ? 1 : 0);
      let mx = k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft') + touch.x + p.drive.x;
      let my = k('KeyW', 'ArrowUp') - k('KeyS', 'ArrowDown') + touch.y + p.drive.y;
      const l = Math.hypot(mx, my);
      if (l > 1) {
        mx /= l;
        my /= l;
      }
      if (p.frozen || p.caught > 0) mx = my = 0;
      const run = keys.has('ShiftLeft') || keys.has('ShiftRight') || touchRun || p.drive.run;
      const speed = run ? RUN : WALK;
      const s = Math.sin(p.yaw), c = Math.cos(p.yaw);
      // yaw 0 looks north (-z); positive yaw turns west.
      const tx = (mx * c - my * s) * speed, tz = (-mx * s - my * c) * speed;
      const grip = 1 - Math.exp(-dt * (l > 0.05 ? 7 : 10));
      p.vx += (tx - p.vx) * grip;
      p.vz += (tz - p.vz) * grip;
      if (Math.hypot(p.vx, p.vz) < 0.02) p.vx = p.vz = 0;
      const speedNow = Math.hypot(p.vx, p.vz);
      p.pace += (speedNow / WALK - p.pace) * Math.min(1, dt * 10);
      p.still = speedNow < 0.25 ? p.still + dt : 0;
      // Small steps, so nobody tunnels through a wall at a run.
      const steps = Math.max(1, Math.ceil((speedNow * dt) / 0.25));
      const over = p.z > SOUTH - 0.5;
      for (let i = 0; i < steps; i++) {
        p.x += (p.vx * dt) / steps;
        p.z += (p.vz * dt) / steps;
        // The land ends at its edges, unless you are already above it, on something that goes on.
        if (p.z < NORTH + 0.6 || !(world.day === 1 && (over || p.y > world.land.height(p.x, p.z) + 6))) p.z = clamp(p.z, NORTH + 0.6, SOUTH - 0.6);
        world.push(p);
      }
      const f = world.floor(p.x, p.z, p.y + 0.75);
      const want = f ? f.y : -Infinity;
      if (want >= p.y - 0.55 && p.vy <= 0) {
        p.y += (want - p.y) * (1 - Math.exp(-dt * 16));
        if (Math.abs(want - p.y) < 0.004) p.y = want;
        p.vy = 0;
        p.on = f!.on;
        const c = f!.by?.carry;
        if (c) {
          const rx = p.x - c.cx, rz = p.z - c.cz;
          p.x += (c.vx + c.w * rz) * dt;
          p.z += (c.vz - c.w * rx) * dt;
          p.yaw += c.w * dt;
        }
        if (p.on !== 'shadow') {
          safeAge += dt;
          if (safeAge > 0.35 && !world.land.inPit(p.x, p.z, 1.6) && (world.day !== 2 || world.land.kept(p.x, p.z) > 0.72)) {
            safeAge = 0;
            safe = { x: p.x, y: p.y, z: p.z };
          }
        }
      } else {
        p.on = 'air';
        p.vy -= 24 * dt;
        p.y += p.vy * dt;
        if (p.y < want) {
          p.y = want;
          p.vy = 0;
        }
      }
      if (p.caught > 0) {
        p.caught += dt;
        if (p.caught > 0.55 && p.caught - dt <= 0.55) {
          p.x = safe.x;
          p.z = safe.z;
          p.y = safe.y;
          p.vx = p.vz = p.vy = 0;
        }
        if (p.caught > 1.1) p.caught = 0;
      } else if (p.y < safe.y - 2.4 && (!f || world.land.inPit(p.x, p.z))) {
        p.caught = 1e-4;
        world.onCaught?.();
      }
    },
  };
  return p;
}
