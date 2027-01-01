import { CatmullRomCurve3, Vector3 } from 'three';
import { bridgePath, site } from '../meet/layout.ts';
import { clamp, mod, route, smooth } from '../route.ts';
import type { MeetSoundState } from './index.ts';
import type { Stage, Voice } from './stage.ts';

export function traffic(field: Stage, road: AudioBuffer) {
  // Same centripetal curve and arc-length table as meet/deck.ts. Keep each
  // audible play head with its vehicle, even while two vehicles cross.
  const bridge = new CatmullRomCurve3(bridgePath.map(([x, y, z]) => new Vector3(x, y, z)));
  bridge.arcLengthDivisions = 600;
  const length = bridge.getLength(), p = new Vector3(), f = new Vector3();
  const fleet: (Voice | undefined)[] = [];
  let last = -1, exposure = 1;

  function drive(s: MeetSoundState, id: number, heavy: boolean, speed: number,
    x: number, y: number, z: number, fx: number, fy: number, fz: number) {
    const dx = x - s.x, dy = y - s.height, dz = z - s.z;
    const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);
    const lower = id >= 15, range = lower ? 48 : 53;
    if (distance >= range) {
      fleet[id]?.stop();
      fleet[id] = undefined;
      return;
    }
    const radial = speed * (dx * fx + dy * fy + dz * fz) / distance;
    const rate = (heavy ? .69 : .91) + .049 * (id % 5);
    const pitch = rate * 343 / (343 + radial);
    const wet = clamp(s.wet), edge = exposure * (lower ? .51 + .31 * smooth((-s.z - 1) / 12) : 1);
    const level = (heavy ? .189 : .146) * (.82 + .31 * wet) * edge * smooth((range - distance) / 17);
    const car = fleet[id] ??= field.voice(road, pitch, (id * .618034) % 1, 'point');
    car.at(x, y, z, level, heavy ? 15 : 13, pitch, (2060 + 2130 * wet) * edge);
  }

  return (s: MeetSoundState, cover = 0) => {
    const t = s.seconds;
    if (t > last && t - last < .026) return;
    last = t;
    exposure = 1 - .32 * cover;
    // The alternating lanes have different speeds and travel in opposite
    // directions. The far ends wrap offstage beyond the 53 m audible range.
    for (let i = 0; i < 15; i++) {
      const dir = i % 2 ? -1 : 1, speed = i % 2 ? -21.84 : 17.6;
      const u = mod(i * .069 * length + speed * t, length) / length;
      bridge.getPointAt(u, p);
      bridge.getTangentAt(u, f);
      drive(s, i, i % 7 === 3, speed, p.x + f.z * dir * 2.073, p.y + .19, p.z - f.x * dir * 2.073,
        f.x, f.y, f.z);
    }
    // The quieter motorway runs below the opposite rail. The court's
    // -pi/2 rotation maps world +Z to local +X and world +X to local -Z.
    for (let i = 0; i < 11; i++) {
      const speed = i % 3 === 0 ? 25 : i % 3 === 1 ? 32 : 27;
      const along = site.s - 268 + mod(55 * i + t * speed, 552);
      route.at(along, 3.62 * (i % 3 - 1), .19, p);
      route.tangent(along, f);
      drive(s, i + 15, i % 6 === 2, speed, p.z - site.z, p.y - site.y, site.x - p.x, f.z, f.y, -f.x);
    }
  };
}
