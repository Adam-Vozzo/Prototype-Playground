import type { Walk } from './game';
import type { OrthographicCamera, Vector3 } from 'three';

export function centerCamera(camera: OrthographicCamera, body: Vector3, heading: number) {
  // Explicit rotation keeps screen-up well defined even looking straight down.
  camera.rotation.set(-Math.PI / 2, -heading, 0, 'YXZ');
  camera.position.set(body.x, body.y + 25, body.z);
}

// Screen and ground differ only by a rotation, regardless of paw height.
export function dragStep(right: number, down: number, heading: number) {
  const c = Math.cos(heading),
    s = Math.sin(heading);
  return { x: right * c - down * s, z: right * s + down * c };
}

export function groundPoint(game: Walk, i: number, ppm: number, heading: number) {
  const leg = game.legs[i];
  const dx = leg.pos.x - game.body.x,
    dz = leg.pos.z - game.body.z;
  const c = Math.cos(heading),
    s = Math.sin(heading);
  return {
    x: (dx * c + dz * s) * ppm,
    y: (dz * c - dx * s) * ppm,
  };
}
