import * as T from 'three';
import type { Drive, Motorist } from '../drive.ts';
import type { Options } from '../world.ts';
import { shapes } from '../fleet/dimensions.ts';
import { clamp, HALF, randomStream, route, smooth } from '../route.ts';
import { createBatch, MIST, SPARK, SPRAY } from './batch.ts';
import { createRain, maxRain } from './rain.ts';

const maxContact = 1536;
const trail = () => ({ s: 0, x: 0, yaw: 0, brake: 0, tailS: 0, tailX: 0, next: 0, frame: -1 });
type Trail = ReturnType<typeof trail>;
const heroAxles = [-1.34, 1.24], ibisAxles=[-1.29,1.23], tobiAxles=[-1.115,1.205], rivalAxles = [-1.33, 1.295];

export function createWeather(scene: T.Scene, course: Drive['road'] = route, network = false) {
  const batch = createBatch(scene, maxContact + maxRain, course);
  const rain = createRain(scene, batch, course !== route || network, network ? s=>course.tunnel(s) : undefined);
  let width = 'half' in course ? course.half : HALF;
  let link = -1;
  const random = randomStream(30403);
  const hero = trail(), rival = trail();
  const traffic = new WeakMap<Motorist, Trail>();
  const ground = new T.Vector3();
  const pool = Array.from({length: maxContact}, () => ({
    owner: hero, kind: MIST, s: 0, x: 0, h: 0, forward: 0, outward: 0, rise: 0,
    age: 0, life: 0, seed: 0, amount: 0,
  }));
  let size = 0, frame = 0, elapsed = 0, clock = 0, cameraS = 0;
  let lastDrive: Drive | undefined, lastS = 0, lastPark = false;
  let railSide = 0, nextSpark = 0;

  // Meter the water by distance swept, distributing births between the two
  // actual wheel poses. A slow frame must not leave a row of disconnected puffs.
  function tyres(car: Trail, s: number, x: number, yaw: number, speed: number, brake: number,
    axles: number[], track: number, density: number, load: number, rearZ = 2.2) {
    const continuous = car.frame === frame - 1 && Math.abs(s - car.s) < 12;
    const ds = continuous ? s - car.s : Math.min(6, speed * .16);
    const dx = continuous ? x - car.x : 0;
    const turn = continuous ? yaw - car.yaw : 0;
    const interval = continuous ? elapsed : ds / Math.max(1, speed);
    car.s = s; car.x = x; car.yaw = yaw; car.brake = brake; car.frame = frame;
    car.tailS = s - rearZ * Math.cos(yaw);
    car.tailX = x + rearZ * Math.sin(yaw);
    if (speed < 4 || ds <= 0 || !density) return;
    const power = smooth((speed - 4) / 27) * (.52 + .48 * clamp(speed / 62));
    // Much of the spray is subpixel beyond the next few cars. Spend the
    // pool first on the treads that the player can actually distinguish.
    const far = smooth((s - cameraS - 16) / 36);
    const wet = load * power * (1 - .78 * course.enclosure(s)) * (1 + .67 * far);
    const slip = clamp(dx / Math.max(interval, .001), -13, 13);
    const spacing = 1 / (density * (1 - .69 * far));
    for (; car.next < ds && size < maxContact - 32; car.next += spacing * (.52 + .96 * random())) {
      const back = 1 - car.next / ds;
      const angle = yaw - turn * back, sin = Math.sin(angle), cos = Math.cos(angle);
      const side = random() < .5 ? -1 : 1;
      const rear = random() < .7;
      const wheel = side * (track + (random() - .5) * .17);
      const z = axles[rear ? 1 : 0] + .13;
      const p = pool[size++];
      p.owner = car;
      p.s = s - ds * back + wheel * sin - z * cos;
      p.x = x - dx * back + wheel * cos + z * sin;
      p.h = .027;
      const mist = random() < .51;
      p.kind = mist ? MIST : SPRAY;
      p.seed = random();
      p.age = back * interval;
      p.life = mist ? .18 + random() * .19 : .075 + random() * .14;
      p.forward = speed * (.15 + random() * .49);
      // The heavier tread spray fans out. Some entrained water curls
      // back in behind the boot, where the air pressure is lower.
      const fan = rear && mist ? .21 * random() - .073 : .215 * random();
      p.outward = slip * .43 + side * (.76 + speed * fan);
      p.rise = (.68 + speed * (.029 + .105 * random())) * (rear ? 1 : .64);
      const patch = 1 + .17 * Math.sin(p.s * .67 + p.x) + .19 * Math.cos(p.s * 1.38 - p.x * 1.7);
      p.amount = wet * patch * (rear ? 1 : .76) * (.5 + random());
    }
    car.next = Math.max(0, car.next - ds);
  }

  function scrape(d: Drive) {
    // Drive keeps a decay tail for sound and shake. Only a fresh contact
    // at the actual parapet may strike metal, even if that tail is still hot.
    const side = -d.side;
    if (d.scrape < .83 || d.x * side < width - 1.04 || d.speed <= 5) {
      railSide = 0;
      return;
    }
    const distance = railSide === side ? Math.max(0, d.s - lastS) : .14;
    if (railSide !== side) nextSpark = 0;
    railSide = side;
    while (nextSpark < distance && size < pool.length) {
      const back = distance - nextSpark;
      const n = 2 + Math.floor(random() * 5);
      const contact = d.yaw * side < -.075 && random() < .72 ? 1.32 : -1.47;
      for (let i = 0; i < n && size < pool.length; i++) {
        const p = pool[size++];
        p.kind = SPARK;
        p.s = d.s - back + contact + random() * .22;
        p.x = side * (width - .008);
        p.h = .26 + random() * .21;
        p.age = back / d.speed;
        p.life = .07 + random() * .15;
        p.seed = random();
        p.forward = d.speed * (.19 + .56 * random());
        p.outward = -side * (.1 + random() * 2.8);
        p.rise = -1.3 + random() * 5.8;
        p.amount = (.31 + random() * .65) * clamp(d.speed / 37);
      }
      nextSpark += .24 + random() * .95;
    }
    nextSpark -= distance;
  }

  function retire(i: number) {
    const p = pool[i];
    pool[i] = pool[--size];
    pool[size] = p;
  }

  function particles(wet: number, motion: number) {
    for (let i = 0; i < size;) {
      const p = pool[i];
      const t = p.age, spark = p.kind === SPARK, mist = p.kind === MIST;
      const drag = 1 / (1 + t * (mist ? 4.5 : 1.7));
      const s = p.s + p.forward * t * drag, x = p.x + p.outward * t * drag;
      const gravity = mist ? 3.8 : 9.81;
      const h = p.h + t * (p.rise * drag - .5 * gravity * t);
      if (t >= p.life || s < cameraS + .8 || h <= 0 || Math.abs(x) > width + .1 || (!spark && !wet)) {
        retire(i);
        continue;
      }
      i++;
      const age = t / p.life;
      const gap = p.owner.tailS - s;
      const stop = spark ? 0 : (.53 + 1.35 * p.owner.brake) * smooth((gap + .94) / .86)
        / (1 + 1.14 * gap * gap + 1.9 * (Math.abs(x - p.owner.tailX) - .62) ** 2);
      const radius = mist ? Math.min(.36, .037 + t * (1.43 + p.seed * 1.6)) : spark ? .007 : .004;
      const alpha = spark ? (.51 + motion * .49) : wet * wet * (mist ? .18 : .72);
      const fade = (1 - age) * (mist ? 1 / (1 + t * 8) : 1 - age * age);
      batch.add(p.kind, s, x, h, p.forward * drag * drag, p.outward * drag * drag,
        p.rise * drag * drag - gravity * t, radius, p.amount * alpha * fade, p.seed, stop);
    }
  }

  function update(d: Drive, dt: number, cam: T.PerspectiveCamera, opt: Options, park: boolean) {
    // Replays exchange their complete road history on a seek. Keep the GPU
    // buffers, but don't carry old wheel spray over a lane-frame change.
    const current = d.freeway?.link.id ?? -1;
    if (network) {
      course = d.road;
      width = d.width;
      batch.follow(course);
    }
    const reset = link !== current || d !== lastDrive || park !== lastPark || Math.abs(d.s - lastS) > 12 || d.clock < clock;
    link = current;
    elapsed = reset ? 0 : clamp(d.clock - clock, 0, .1);
    if (reset) { size = 0; railSide = 0; frame++; }
    const wet = clamp(opt.wet);
    cameraS = d.s - course.at(d.s, 0, 0, ground).sub(cam.position).dot(course.frame(d.s).f);
    if (reset || elapsed > 0) {
      frame++;
      for (let i = size - 1; i >= 0; i--) {
        const p = pool[i];
        p.age += elapsed;
        if (p.age >= p.life) retire(i);
      }
      if (!park) {
        scrape(d);
        const detail = opt.quality === 0 ? .62 : 1;
        if (wet > 0 && opt.cam < 2) {
          tyres(hero, d.s, d.x, d.yaw, d.speed, d.brake, d.car===2?tobiAxles:d.car?ibisAxles:heroAxles, d.car===2?.719:d.car?.834:.799,
            54 * detail, 1 + .33 * d.slide,d.car===2?1.84:d.car?2.14:2.2);
        }
        const lead = d.rivalS - d.s;
        if (wet > 0 && d.mode === 'duel' && lead > -9 && lead < 65) {
          tyres(rival, d.rivalS, d.rivalX, -.11 * d.rivalSteer, d.rivalSpeed, d.rivalBrake,
            rivalAxles, .775, 27 * detail, 1.37 * (1 - smooth((lead - 39) / 26)));
        }
        if (wet > 0) for (const v of d.vehicles) {
          const ahead = course.distance(v.s, d.s);
          if (d.s + ahead < cameraS - 1.6 || ahead > 65 || v.speed < 4) continue;
          let car = traffic.get(v);
          if (!car) { car = trail(); traffic.set(v, car); }
          const shape = shapes[v.kind];
          const truck = v.kind === 5;
          const range = 1 - smooth((ahead - 39) / 26);
          tyres(car, d.s + ahead, v.x, -.052 * v.indicator, v.speed, v.brake, shape.axles,
            truck ? 1.01 : shape.w - .12, 24 * detail, (truck ? 2.14 : 1.48) * range, v.long);
        }
      }
    }
    particles(wet, opt.motion);
    rain(d.s, d.x, cameraS, elapsed, wet, opt.quality);
    batch.draw(d, dt, cam, opt.motion, park);
    lastDrive = d; lastS = d.s; clock = d.clock; lastPark = park;
  }
  return {update, rainAt:rain.amountAt, hide:batch.hide, dispose: batch.dispose};
}
