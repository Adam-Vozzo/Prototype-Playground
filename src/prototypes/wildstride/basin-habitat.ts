import * as T from 'three';
import { habitat, type Biome } from './geography';
const { sin, cos, abs } = Math;
const { smoothstep } = T.MathUtils;

// The travel boundary is precise, the vegetation boundary is porous. Pick
// whole species per clump from locally modulated densities rather than
// fading each leaf from one palette to the next.
export function species(x: number, z: number, roll: number): Biome {
  const { ice, bog, red } = habitat(x, z);
  const wind = sin(x * 0.43 + z * 0.19) * cos(z * 0.34 - x * 0.13);
  const r = roll + 0.22 * wind * roll * (1 - roll);
  return r < ice ? 'frost' : r < ice + bog ? 'fen' : r < ice + bog + red ? 'crag' : 'vale';
}

// Green banks widen into dark pools on the fen floor. Both the terrain
// pigment and the sedges use this field so the reed beds follow the water.
export function runnel(x: number, z: number, y: number) {
  const deep = smoothstep(-y + 0.08 * sin(0.19 * z + 0.26 * x), 1.35, 1.78);
  const bend = x * 0.109 + 0.091 * z + 1.14 * sin(z * 0.143) + 0.39 * cos(x * 0.31 + z * 0.27) + y * 0.28;
  const creek = 1 - smoothstep(abs(sin(bend)), 0.058, 0.28);
  return Math.max(deep, creek * (0.71 + 0.29 * smoothstep(-y, -0.05, 1.37)));
}
