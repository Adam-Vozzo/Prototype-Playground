import * as T from 'three';
import type { Game } from '../game/types';
import type { Tuned } from '../game/tuning';

export interface Rigging {
  yaw: number;
  pitch: number;
  update(dt: number, game: Game, shake: number): void;
  reset(game: Game): void;
}
/** STAND-IN orbit camera. The player agent owns this file. */
export function makeCamera(_game: Game): Rigging {
  const at = new T.Vector3(),
    dir = new T.Vector3();
  const r: Rigging = {
    yaw: 0,
    pitch: 0.2,
    reset(game) {
      r.yaw = game.player.yaw;
      at.copy(game.player.pos);
    },
    update(dt, game, shake) {
      const c = (game.tuning as Tuned).camera;
      r.yaw -= game.input.look.x;
      r.pitch = Math.min(1.35, Math.max(-1.1, r.pitch + game.input.look.y));
      at.lerp(game.player.pos, 1 - Math.exp(-dt * c.ease * 1.6));
      const eye = at.clone();
      eye.y += c.up;
      dir.set(-Math.sin(r.yaw) * Math.cos(r.pitch), Math.sin(r.pitch), -Math.cos(r.yaw) * Math.cos(r.pitch));
      const hit = game.solids.ray(eye, dir, c.back + 0.3);
      const d = hit ? Math.max(0.6, hit.distance - 0.3) : c.back;
      game.camera.position.copy(eye).addScaledVector(dir, d);
      game.camera.position.y += (Math.random() - 0.5) * shake * 0.3;
      game.camera.lookAt(eye);
      game.camera.fov = c.fov;
      game.camera.updateProjectionMatrix();
    },
  };
  return r;
}
