import { MathUtils, type Group } from 'three';
import { rangerStep } from './gait.ts';

const { sin, cos, PI, floor, atan2, hypot } = Math;
const { smoothstep, lerp } = MathUtils;
export type Surface = (x: number, z: number) => number;
type Plant = { x: number; z: number; yaw: number; step: number };
export type Print = { x: number; y: number; z: number; yaw: number; side: number };

// A free-moving ranger can turn or stop mid-stride. Keep each planted ankle
// fixed in world space, then lead the next step along the new bearing. Only
// the landing edge deposits a print, even if the camera revisits this pose.
export function fieldSteps(root: Group, footfalls: Print[]) {
  const planted = new Map<number, Plant>();
  const stance = [0, 0];
  let pivot: { leg: number; since: number } | undefined;
  const delta = (a: number, b: number) => atan2(sin(a - b), cos(a - b));
  let last = -1;
  let weight = 0;
  let clock = 0;
  return (time: number, metres: number, moving: boolean, surface: Surface) => {
    const n = metres / rangerStep;
    const dt = Math.max(0, time - clock);
    clock = time;
    if (last < 0 || dt >= 0.27) weight = Number(moving);
    else if (dt > 0) weight = MathUtils.damp(weight, Number(moving), 19, dt);
    const yaw = root.rotation.y,
      s = sin(yaw),
      c = cos(yaw);
    // A change of orders while standing is a step around a planted foot.
    // Set the older heel down first and let the second one catch up.
    if (moving || last < 0 || dt > 0.27) {
      stance.fill(yaw);
      pivot = undefined;
    } else {
      if (pivot && time - pivot.since >= 0.123) {
        stance[pivot.leg] = yaw;
        pivot = undefined;
      }
      if (!pivot) {
        const leg = Math.abs(delta(yaw, stance[0])) >= Math.abs(delta(yaw, stance[1])) ? 0 : 1;
        if (Math.abs(delta(yaw, stance[leg])) > 0.123) pivot = { leg, since: time };
      }
    }
    const target = (x: number, z: number, step: number): Plant => ({
      x: root.position.x + x * c + z * s,
      z: root.position.z - x * s + z * c,
      yaw,
      step,
    });
    const feet = [-1, 1].map((side, index) => {
      const parity = side < 0 ? 1 : 0;
      const step = floor((n - parity) * 0.5) * 2 + parity;
      const phase = (n - step) * 0.5;
      const swing = Math.max(0, (phase - 0.377) / 0.623);
      const blend = smoothstep(swing, 0, 1);
      const sideStep = side * 0.14;
      const reach = (n - step) * rangerStep - 0.28;
      const start = target(sideStep, reach, step);
      let plantedAt = planted.get(side);
      if (!plantedAt || plantedAt.step !== step || hypot(plantedAt.x - start.x, plantedAt.z - start.z) > 0.4) {
        plantedAt = start;
        planted.set(side, start);
        if (moving && step > last && last >= 0 && last >= step - 2) {
          const x = start.x - 0.066 * s,
            z = start.z - 0.066 * c;
          footfalls.push({ x, z, yaw, side, y: surface(x, z) });
        }
      }
      const next = target(sideStep, reach - 2 * rangerStep, step + 2);
      const shift = pivot?.leg === index ? smoothstep(time - pivot.since, 0, 0.123) : 0;
      const brace = yaw + delta(stance[index], yaw) * (1 - shift);
      const bx = root.position.x + side * (0.164 * cos(brace) + 0.093 * sin(brace));
      const bz = root.position.z + side * (0.093 * cos(brace) - 0.164 * sin(brace));
      const x = lerp(bx, lerp(plantedAt.x, next.x, blend), weight);
      const z = lerp(bz, lerp(plantedAt.z, next.z, blend), weight);
      const facing = lerp(brace - side * 0.105, yaw + delta(plantedAt.yaw, yaw) * (1 - blend), weight);
      const dx = sin(facing),
        dz = cos(facing);
      const toe = surface(x - dx * 0.21, z - dz * 0.21);
      const heel = surface(x + dx * 0.08, z + dz * 0.08);
      const rise = MathUtils.clamp((toe - heel) / 0.29, -0.6, 0.6);
      const across =
        (surface(x + dz * 0.085, z - dx * 0.085) - surface(x - dz * 0.085, z + dx * 0.085)) / 0.17;
      const rock =
        weight * (0.11 - 0.28 * smoothstep(phase, 0, 0.377) + 0.28 * blend - 0.54 * sin(PI * swing) * (1 - swing));
      const lift = weight * (0.159 * sin(PI * swing) + 0.045 * sin(2 * PI * swing)) + 0.082 * sin(PI * shift);
      // Pitch the sole along the trail, then roll it across the slope.
      // Project the actual boot's support edge back to the ankle. Treating
      // the ankle height as a vertical offset buried the uphill edge.
      const pitch = Math.atan(rise) + rock;
      const normal = cos(pitch) + rise * sin(pitch);
      const roll = atan2(MathUtils.clamp(across, -0.47, 0.47), normal);
      const end = (rock > 0 ? 0.0945 : -0.2414) * (sin(pitch) - rise * cos(pitch));
      const y = surface(x, z) + 0.114 * normal / cos(roll) + lift + end;
      return { x, y, z, pitch, roll, yaw: facing };
    });
    if (!moving) planted.clear();
    last = floor(n);
    return { feet, weight };
  };
}
