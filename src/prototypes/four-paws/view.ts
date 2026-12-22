import type { Walk } from './game';
import type { OrthographicCamera, Vector3 } from 'three';

const tilt = (19 * Math.PI) / 180;
export const flat = Math.cos(tilt);
const rise = Math.sin(tilt);

export function centerCamera(camera: OrthographicCamera, body: Vector3, heading: number) {
  camera.rotation.set(tilt - Math.PI / 2, -heading, 0, 'YXZ');
  camera.position.set(
    body.x - 25 * rise * Math.sin(heading),
    body.y + 25 * flat,
    body.z + 25 * rise * Math.cos(heading),
  );
}

// The camera orbits the torso about +Y. The image's right and down axes
// in the park are (cos,sin) and (-sin,cos), with the latter foreshortened.
export function dragStep(right: number, down: number, heading: number) {
  const c = Math.cos(heading),
    s = Math.sin(heading);
  return { x: right * c - (down * s) / flat, z: right * s + (down * c) / flat };
}

export function groundPoint(game: Walk, i: number, ppm: number, heading: number) {
  const leg = game.legs[i];
  const dx = leg.pos.x - game.body.x,
    dz = leg.pos.z - game.body.z;
  const c = Math.cos(heading),
    s = Math.sin(heading);
  return {
    x: (dx * c + dz * s) * ppm,
    y: ((dz * c - dx * s) * flat + (game.body.y - leg.floor) * rise) * ppm,
  };
}
