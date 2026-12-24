import * as T from 'three';
import type { Game } from '../game/types';
import type { Tuned } from '../game/tuning';
import { focusOf } from '../game/registry';
import { clamp, damp, flat, headingOf, toward, turnTo } from './me';

export interface Rigging {
  yaw: number;
  /** Radians, + looks down on the hero. */
  pitch: number;
  update(dt: number, game: Game, shake: number): void;
  reset(game: Game): void;
}

const BALL = 0.2; // the camera is a ball this big, so the near plane never reaches a wall
const REST = 0.24; // pitch it settles to by itself

/**
 * Follows from behind. The player's hand always wins: everything automatic waits until they stop turning it.
 * Small hops don't move it, walls pull it in at once and let it out slowly.
 */
export function makeCamera(game: Game): Rigging {
  const at = new T.Vector3(),
    chest = new T.Vector3(),
    pivot = new T.Vector3(),
    dir = new T.Vector3(),
    right = new T.Vector3(),
    q = new T.Vector3(),
    look = new T.Vector3(),
    focus = new T.Vector3();
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let boom = 5,
    side = 0.35,
    level = 0, // the height it holds while the hero hops
    fall = 0,
    fov = 60,
    idle = 9, // seconds since the player last turned it
    out = 9, // seconds since a wall last pulled it in
    aim = 0,
    lock = 0,
    talk = 0,
    hang = 0,
    lying = 0,
    time = 0;

  /** Slide the pivot from the hero's chest toward where it wants to be, stopping at walls. */
  function reachOut(to: T.Vector3) {
    q.copy(to).sub(pivot);
    const len = q.length();
    if (len < 1e-4) return;
    q.divideScalar(len);
    pivot.addScaledVector(q, game.solids.sweep(pivot, q, len, BALL * 0.9));
  }

  const r: Rigging = {
    yaw: 0,
    pitch: REST,
    reset(g) {
      const p = g.player;
      r.yaw = p.yaw;
      r.pitch = REST;
      at.copy(p.pos);
      level = p.pos.y;
      boom = (g.tuning as Tuned).camera.back;
      fall = lock = aim = talk = hang = lying = 0;
      r.update(0, g, 0);
    },
    update(dt, g, shake) {
      const c = (g.tuning as Tuned).camera,
        p = g.player,
        i = g.input,
        speed = flat(p.vel);
      time += dt;

      /* the player's hand */
      const turned = Math.abs(i.look.x) + Math.abs(i.look.y) > 1e-4;
      idle = turned ? 0 : idle + dt;
      const slower = 1 - 0.45 * aim;
      r.yaw -= i.look.x * slower;
      r.pitch = clamp(r.pitch + i.look.y * slower, -1.05, 1.3);

      /* following */
      const partner = g.ui.talking ?? null;
      aim += ((p.aiming ? 1 : 0) - aim) * damp(14, dt);
      lock += ((p.lock && !p.aiming ? 1 : 0) - lock) * damp(6, dt);
      talk += ((partner ? 1 : 0) - talk) * damp(4, dt);
      const k = damp(c.ease * 1.7, dt);
      at.x += (p.pos.x - at.x) * k;
      at.z += (p.pos.z - at.z) * k;
      const resting = p.grounded || p.move === 'ledge' || p.move === 'cling' || p.move === 'pole' || p.move === 'swim';
      const want = resting ? p.pos.y - (p.stepped ?? 0) : clamp(level, p.pos.y - 1.5, p.pos.y + 0.25);
      level += (want - level) * damp(resting ? 9 : 20, dt);
      at.y += (level - at.y) * damp(resting ? 9 : 16, dt);
      // Never so far behind that the hero leaves the picture.
      at.y = clamp(at.y, p.pos.y - 2.1, p.pos.y + 1.2);
      const lagX = at.x - p.pos.x,
        lagZ = at.z - p.pos.z,
        lag = Math.hypot(lagX, lagZ);
      if (lag > 1.6) {
        at.x = p.pos.x + (lagX / lag) * 1.6;
        at.z = p.pos.z + (lagZ / lag) * 1.6;
      }

      /* turning by itself */
      let back = c.back;
      if (p.lock && !p.aiming) {
        focusOf(p.lock, focus);
        const dx = focus.x - p.pos.x,
          dz = focus.z - p.pos.z,
          apart = Math.hypot(dx, dz);
        back = clamp(c.back * 0.9 + apart * 0.22, c.back * 0.9, c.back * 1.45);
        if (apart > 0.6 && idle > 0.25) r.yaw += turnTo(r.yaw, Math.atan2(dx, dz)) * damp(5.5, dt);
        // Look down a little on small things close by, level at tall ones.
        const slope = Math.atan2(p.pos.y + c.up - focus.y, Math.max(2, apart));
        if (idle > 0.25) r.pitch += (clamp(0.26 + slope * 0.55, -0.17, 0.61) - r.pitch) * damp(3.5, dt);
      } else if (partner && partner !== p) {
        // Over the hero's shoulder at whoever is speaking.
        const h = headingOf(q.copy(partner.pos).sub(p.pos));
        r.yaw += turnTo(r.yaw, h + 0.55) * damp(3, dt);
        r.pitch += (0.1 - r.pitch) * damp(3, dt);
        back = 3.4 + partner.height * 0.45;
      } else if (idle > (i.device === 'keys' ? 2.5 : 1) && speed > 2 && !p.aiming && !p.seizedBy && !(i.device === 'keys' && i.locked)) {
        // Swing round behind a runner, but not when they run at the camera.
        const gap = turnTo(r.yaw, headingOf(p.vel));
        const pull = Math.abs(gap) > 2.5 ? 0 : Math.sin(clamp(gap, -Math.PI / 2, Math.PI / 2));
        r.yaw += pull * Math.min(1, speed / 6) * 1.05 * dt * clamp(idle - 0.8, 0, 1);
        r.pitch += (REST - r.pitch) * damp(0.5, dt);
      }

      /* looking where you are about to land */
      const dropping = !resting && p.vel.y < -5 && p.move !== 'glide' && p.move !== 'swing';
      fall = toward(fall, dropping ? clamp((-p.vel.y - 5) / 21, 0, 1) : 0, dt * (dropping ? 1.6 : 3));
      // On the line it looks up a little instead, toward the next thing to catch.
      hang += ((p.move === 'swing' ? 1 : 0) - hang) * damp(3.5, dt);
      // Over whoever is lying on the floor.
      lying += ((p.move === 'dead' ? 1 : 0) - lying) * damp(2.2, dt);
      const tip = fall * 0.3 * (1 - lock) + (p.move === 'glide' ? 0.08 : 0) - hang * 0.2 + lying * 0.42;
      const pitch = clamp(r.pitch + tip, -1.05, 1.35);

      /* where it stands */
      back += (c.aimBack - back) * aim;
      if (p.crouch) back *= 0.85;
      back *= 1 + hang * 0.18;
      // Locked on, step aside far enough to see past the hero.
      side += (c.side + (c.aimSide - c.side) * aim + 0.5 * lock - side) * damp(12, dt);
      right.set(-Math.cos(r.yaw), 0, Math.sin(r.yaw));
      dir.set(-Math.sin(r.yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(r.yaw) * Math.cos(pitch));
      chest.copy(p.pos);
      chest.y += Math.max(0.35, p.height - 0.35);
      g.solids.nudge(pivot.copy(chest), BALL + 0.01);
      const up = p.crouch ? c.up * 0.72 : c.up;
      reachOut(look.set(at.x, at.y + up + aim * 0.05, at.z));
      reachOut(look.copy(pivot).addScaledVector(right, side));
      const free = g.solids.sweep(pivot, dir, back, BALL);
      if (free < boom) {
        if (free < back - 0.02) out = 0;
        boom = free;
      } else {
        out += dt;
        if (out > 0.12) boom += (free - boom) * damp(3.2 + aim * 8, dt);
      }
      g.camera.position.copy(pivot).addScaledVector(dir, boom);

      /* what it looks at */
      look.copy(pivot);
      if (lock > 0.01 && p.lock) look.lerp(focus, 0.3 * lock);
      if (talk > 0.01 && partner) look.lerp(focusOf(partner, focus), 0.5 * talk);
      look.y -= lying * 0.9;
      if (boom < 0.05) look.copy(g.camera.position).sub(dir);
      g.camera.lookAt(look);
      const s = calm.matches ? 0 : shake * shake * 0.5 + shake * 0.12;
      if (s > 1e-3) {
        const n = (a: number) => Math.sin(time * 47 + a * 13) * 0.6 + Math.sin(time * 83 + a * 7) * 0.4;
        g.camera.rotateX(n(1) * s * 0.05);
        g.camera.rotateY(n(2) * s * 0.05);
        g.camera.rotateZ(n(3) * s * 0.035);
      }

      /* the lens */
      const fast = p.move === 'dash' ? 1 : p.move === 'swing' ? clamp((p.vel.length() - 8) / 12, 0, 1.2) : clamp((speed - 7) / 3, 0, 1) * 0.7;
      const zoom = c.fov + (calm.matches ? 0 : fast * c.kick) - aim * 9 - talk * 8;
      fov += (zoom - fov) * damp(fast > 0 ? 9 : 5, dt);
      if (dt === 0) fov = c.fov;
      if (Math.abs(g.camera.fov - fov) > 0.01) {
        g.camera.fov = fov;
        g.camera.updateProjectionMatrix();
      }

      /* the hero thins out when the camera is nearly on top of them, and while nothing can hurt them */
      if (p.skin) {
        const near = T.MathUtils.smoothstep(g.camera.position.distanceTo(chest), 0.45, 1.15);
        p.skin.uniforms.uFade.value = Math.min(near, (p.mercy ?? 0) > 0 ? 0.76 : 1);
      }
      g.camera.updateMatrixWorld();
    },
  };
  return r;
}
