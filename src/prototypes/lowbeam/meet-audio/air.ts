import { sequence } from '../bay-audio/foley.ts';
import { friends, kiosk, local, site, type XY } from '../meet/layout.ts';
import { clamp, smooth } from '../route.ts';
import type { MeetSoundState } from './index.ts';
import type { Stage, Voice } from './stage.ts';
import { blip, horn, texture } from './textures.ts';
import { traffic } from './traffic.ts';

const grille = local(kiosk, -.386, 1.534), hatch = local(kiosk, 0, 1.518);
// Terminal at (1420,103), feeder centre (1578,127), mast 47 m aft.
const shipX = 127 - site.z, shipZ = site.x - 1531;
const c = Math.cos(kiosk.yaw), s = Math.sin(kiosk.yaw);

// Active time and the previous car survive a trip to the menu. Re-entry
// must not replay a horn or reset the neighbours to their first blip.
export function waterfront(ctx: AudioContext) {
  const random = sequence(538347);
  let time = 0, shipDue = 21 + 9 * random(), revDue = 7 + 8 * random(), lastCar = -1;
  return (field: Stage) => {
    const wind = texture(ctx, 'wind');
    const left = field.voice(wind, .91, random()), right = field.voice(wind, 1.07, random());
    let road: ReturnType<typeof traffic> | undefined;
    let basin: Voice | undefined, fan: Voice | undefined, shower: Voice[] | undefined;
    let ship: Voice | undefined, rev: Voice | undefined, pipe: XY = friends[0];
    let gear: AudioBuffer | undefined, door: Voice | undefined, tray: Voice | undefined;
    let first = true, lastRain = 0;

    function move(motor: Voice | undefined, progress: number, pitch: number, going: number, shutter: boolean) {
      if (!going || progress <= 0 || progress >= 1) {
        motor?.stop();
        return;
      }
      gear ??= texture(ctx, 'gear');
      motor ??= field.voice(gear, pitch, shutter ? 0 : .39, 'point');
      // Velocity of the same cubic smoothstep as the shutter and rails.
      const speed = 4 * progress * (1 - progress), pose = smooth(progress);
      const dz = shutter ? 0 : -.061 - .409 * (1 - pose);
      const rate = pitch * (.69 + .38 * speed) * (going < 0 ? 1.24 : 1);
      motor.at(hatch.x + dz * s, shutter ? .967 + .351 * pose : .84, hatch.z + dz * c,
        (shutter ? .103 : .093) * Math.sqrt(speed), 3.65, rate, 5380, .013);
      return motor;
    }

    return (dt: number, state: MeetSoundState, before: number) => {
      const { x, z, seconds: t, serve } = state;
      time += clamp(dt, 0, .25);
      const rain = smooth((state.wet - .85) / .15);
      // Warm a single bed per frame during the opening. Build the shower
      // and both actuator play heads only when they can actually be heard.
      if (first) first = false;
      else if (!road) road = traffic(field, texture(ctx, 'road'));
      else if (!basin) basin = field.voice(texture(ctx, 'port'), .92, random(), 'point');
      else if (!fan) fan = field.voice(texture(ctx, 'vent'), 1, random(), 'point');
      else if (rain && !shower) {
        const drops = texture(ctx, 'rain');
        shower = [field.voice(drops, .91, random()), field.voice(drops, 1.046, random())];
      }
      const dx = x - kiosk.x, dz = z - kiosk.z;
      const width = Math.abs(dx * c - dz * s), depth = dx * s + dz * c;
      const cover = smooth((4.18 - width) / .64) * smooth((3.86 - depth) / .68) * smooth(depth);
      road?.(state, cover);
      const rail = smooth(Math.max((Math.abs(x) - 26) / 5, (Math.abs(z) - 11) / 4));
      const gust = .5 * Math.sin(t * .57 + .9) + .32 * Math.sin(t * 1.47) + .18 * Math.sin(t * .19);
      const air = (.019 + .006 * gust + .005 * rail + .003 * rain) * (1 - .4 * cover);
      left.mix(air, -.72);
      right.mix(air * (.93 + .17 * Math.sin(t * .88)), .72);
      if (shower) {
        const water = rain * (.025 - .014 * cover + .003 * gust);
        shower[0].mix(water, -.59, .147);
        shower[1].mix(water * .94, .59, .147);
        if (rain) lastRain = time;
        else if (time - lastRain > .74) {
          for (const side of shower) side.stop();
          shower = undefined;
        }
      }
      fan?.at(grille.x, .36, grille.z, .061 + .014 * serve, 2.41, 1, 3730);
      basin?.at(-48, -20, 197, .032 + .004 * Math.sin(t * .51), 314, .92, 1060);
      const going = dx * dx + dz * dz < 196 ? serve - before : 0;
      door = move(door, (serve - .24) / .35, .883, going, true);
      tray = move(tray, (serve - .51) / .41, 1.172, going, false);

      if (time >= shipDue) {
        ship = field.voice(horn(ctx), .97 + random() * .06, 0, 'event');
        shipDue = time + 53 + 34 * random();
        revDue = Math.max(revDue, time + 5);
      }
      if (ship?.live) ship.at(shipX, 2.77, shipZ, .097, 550, undefined, 1630);
      else ship = undefined;
      if (time >= revDue) {
        let best = -1, id = 0;
        for (let i = 0; i < friends.length; i++) {
          if (i === lastCar) continue;
          const p = friends[i], d2 = (p.x - x) ** 2 + (p.z - z) ** 2;
          const weight = random() / (1 + d2 / 173);
          if (weight > best) { best = weight; id = i; }
        }
        lastCar = id;
        pipe = local(friends[id], -.45, 2.01);
        rev = field.voice(blip(ctx, id % 3 === 1), .91 + random() * .17, 0, 'event');
        revDue = time + 16 + 15 * random();
        shipDue = Math.max(shipDue, time + 4);
      }
      if (rev?.live) rev.at(pipe.x, .32, pipe.z, state.focus < 0 ? .191 : .146, 8.52, undefined, 3960);
      else rev = undefined;
      return cover;
    };
  };
}
