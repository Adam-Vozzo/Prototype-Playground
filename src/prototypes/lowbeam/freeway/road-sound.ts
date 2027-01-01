import { Vector3 } from 'three';
import type { Drive } from '../drive.ts';
import type { MotorState } from '../engine-audio/index.ts';
import { approach } from '../engine-audio/pursuit.ts';
import { clamp, smooth } from '../route.ts';

const ear = new Vector3(), forward = new Vector3(), offset = new Vector3(), heading = new Vector3();
const reach = 36;

// The contact proxies exclude the opposite carriageway. Read the same
// population as the mirrors, including on replay, without loading the survey.
export function oncoming(d: Drive, tunnel: number): MotorState['oncoming'] {
  const trip = d.freeway;
  if (!trip || !d.racing || trip.servicing || trip.visit.inside || tunnel >= 1) return;
  const { link, s, flow } = trip;
  link.at(s, d.x, 0, ear);
  link.tangent(s, forward);
  const flat = Math.hypot(forward.x, forward.z);
  let loudest: MotorState['oncoming'];
  for (const car of flow.nearby) {
    const closing = d.signedSpeed + car.speed;
    if (car.link === link || car.link.code !== link.code || car.speed <= 1 || closing <= 3) continue;
    car.link.at(car.s, car.x, 0, offset).sub(ear);
    if (offset.lengthSq() >= reach * reach) continue;
    // Measure height above the local road plane. A flying junction or a
    // separate tunnel bore can put another set of headlights very close.
    const z = offset.dot(forward);
    const height = Math.abs(offset.y - z * forward.y) / flat;
    if (height >= 3 || car.link.tangent(car.s, heading).dot(forward) > -.95) continue;
    const x = (forward.x * offset.z - forward.z * offset.x) / flat;
    const sound = approach(x, z, d.signedSpeed, -car.speed);
    const open = 1 - Math.max(tunnel, car.link.enclosure(car.s));
    const motion = Math.sqrt(clamp((closing - 3) / 64)) * clamp((car.speed - 1) / 10);
    const freight = car.kind >= 4;
    const level = sound.level ** 2 * smooth((reach - sound.radius) / 14) * smooth((3 - height) / 2)
      * open * motion * (freight ? 1.18 : 1);
    if (level <= (loudest?.level ?? 0)) continue;
    loudest = {
      pan: sound.pan, level,
      rate: (.39 + .016 * car.speed) * (freight ? .76 : 1) * sound.ratio,
      frequency: (freight ? 670 : 885) * (1 + .15 * sound.bearing) * sound.ratio,
    };
  }
  return loudest;
}
