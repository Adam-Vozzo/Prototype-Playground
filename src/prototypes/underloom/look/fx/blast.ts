/** What a blow of the reed does to the air: a wall of dust stands up all round, closes on the hero and rolls over them. */
import * as T from 'three';
import { air, calm } from '../air';

/** Metres off it starts, seconds it takes to arrive. */
const FAR = 46,
  RUN = 0.8;

export class Blast {
  private age = 9;
  private power = 0;
  private at = new T.Vector3();

  /** `turn` is the way the camera looks: the dust's pattern has its seam behind that. */
  start(at: T.Vector3, power: number, turn: number) {
    this.at.copy(at);
    this.power = power;
    this.age = 0;
    air.uDust.value.z = turn;
    this.update(0);
  }
  update(dt: number) {
    const s = (this.age += dt),
      dust = air.uDust.value;
    if (s > 3) {
      dust.x = dust.y = 0;
      return;
    }
    // It comes in fast and slows, as air does. On the first frame it already stands at its full height.
    const near = calm ? 0 : FAR * (1 - Math.min(1, s / RUN)) ** 1.35,
      gone = Math.exp(-Math.max(0, s - RUN) * 2.6);
    air.uFront.value.set(this.at.x, this.at.y, this.at.z, Math.max(0.5, near));
    dust.x = T.MathUtils.smoothstep(near, 6, 10);
    dust.y = (1 - T.MathUtils.smoothstep(near, 5, 15)) * gone * 0.85 * this.power;
  }
}
