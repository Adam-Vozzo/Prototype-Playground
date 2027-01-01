import * as T from 'three';
import type { Drive, Motorist } from '../drive.ts';
import type { Options } from '../world.ts';
import type { Link } from '../freeway/layout/index.ts';
import { TAIL } from '../cars/fascia.ts';
import { IBIS_TAIL } from '../cars/ibis-spec.ts';
import { TOBI_TAIL } from '../cars/tobi-spec.ts';
import { runningGear } from '../cars/wheel-angles.ts';
import { shapes } from '../fleet/dimensions.ts';
import { viewDelay } from '../presentation.ts';
import { clamp, HALF, randomStream, route, smooth } from '../route.ts';
import { createBatch, MIST, SPARK, SPRAY } from './batch.ts';
import { createRain, maxRain } from './rain.ts';
import { openAir } from './cover.ts';

const maxContact = 1536;
const sky = new T.Vector3(0, 1, 0);
type Lens = {x: number; y: number; z: number};
const tail: Lens[] = [TAIL, IBIS_TAIL, TOBI_TAIL];
const trail = () => ({
  origin: new T.Vector3(), forward: new T.Vector3(), right: new T.Vector3(),
  brake: 0, lamp: tail[0], next: 0, frame: -1, side: 1,
});
type Trail = ReturnType<typeof trail>;
type Road = Drive['road'] | Link;
type Wheels = { axles: number[]; track: readonly number[]; lamp: Lens; dual?: boolean };
const heroWheels: Wheels[] = runningGear.map(({body, halfTrack}, i) => ({
  axles: [body.frontZ, body.rearZ], track: halfTrack, lamp: tail[i],
}));
const rivalWheels: Wheels = {axles: [-1.33, 1.295], track: [.775, .775], lamp: TAIL};
const fleetWheels: Wheels[] = shapes.map(shape => {
  const dual = shape.kind === 5;
  const inset = .018 + .5 * (dual ? .255 : shape.kind === 4 ? .215 : .195);
  // Mirror the six rear clusters used for the wet road's red reflections.
  const lamp = {x: [.62, .55, .58, .73, .81, .793][shape.kind],
    y: [.682, .707, .706, .792, .771, .756][shape.kind], z: dual ? 3.644 : shape.rear - .05};
  return {axles: shape.axles, track: [shape.w - inset, (dual ? 1.164 : shape.w) - inset], lamp, dual};
});

// Uneven films on the road pick out short runs of tread. Sample in world
// metres so the same damp patch affects the next vehicle and both wheels.
const pattern = randomStream(139);
const water = Float32Array.from({length: 256}, pattern);
function patch(x: number) {
  const i = Math.floor(x);
  return water[i & 255] + (water[(i+1) & 255] - water[i & 255]) * smooth(x-i);
}

export function createWeather(scene: T.Scene, course: Drive['road'] = route, network = false) {
  const batch = createBatch(scene, maxContact + maxRain);
  const rain = createRain(scene, batch, course, network);
  let random = randomStream(30403);
  const hero = trail(), rival = trail();
  const traffic = new WeakMap<Motorist, Trail>();
  const pool = Array.from({length: maxContact}, () => ({
    owner: hero, kind: MIST, start: new T.Vector3(), velocity: new T.Vector3(),
    h: 0, rise: 0, edge: 0, age: 0, life: 0, seed: 0, amount: 0,
  }));
  const origin = new T.Vector3(), tangent = new T.Vector3(), across = new T.Vector3(), up = new T.Vector3();
  const forward = new T.Vector3(), right = new T.Vector3(), travel = new T.Vector3();
  const point = new T.Vector3(), velocity = new T.Vector3(), delta = new T.Vector3();
  const eye = new T.Vector3(), sight = new T.Vector3(), lastOrigin = new T.Vector3();
  let size = 0, frame = 0, elapsed = 0, clock = 0, detail = 1, nearest = 0;
  let lastDrive: Drive | undefined, lastS = 0, lastPark = false;
  let railSide = 0, nextSpark = 0;

  // Scratch frame for one vehicle, shared by the two axles and its lamps.
  let deck: Road = course, station = 0, exposure = 0;
  function pose(road: Road, s: number, x: number, yaw: number) {
    road.at(s, x, 0, origin);
    delta.subVectors(origin, eye);
    const distance = delta.lengthSq();
    if (distance > 66 * 66 || delta.dot(sight) < -7) return Infinity;
    deck = road;
    station = s;
    exposure = openAir(road.enclosure(s));
    road.tangent(s, tangent);
    across.crossVectors(tangent, sky).normalize();
    up.crossVectors(across, tangent);
    forward.copy(tangent).applyAxisAngle(up, yaw);
    right.crossVectors(forward, up);
    return Math.sqrt(distance);
  }

  // Interpolate the wheel positions in the world. Local road metres reset
  // at every join and run the other way on the opposite carriageway.
  function tyres(car: Trail, distance: number, speed: number, brake: number,
    wheels: Wheels, density: number, load: number, left: number, rightEdge: number) {
    const pace = Math.abs(speed);
    if (pace < 4 || distance >= 66) return;
    const backwards = speed < 0;
    let interval = elapsed;
    if (car.frame !== frame - 1 || origin.distanceToSquared(car.origin) > 144) {
      interval = Math.min(.16, 6 / pace);
      car.origin.copy(origin).addScaledVector(tangent, -speed * interval);
      car.forward.copy(forward);
      car.right.copy(right);
      car.next = 0;
      car.side = random() < .5 ? 1 : -1;
    }
    travel.subVectors(origin, car.origin);
    const ds = exposure > 0 ? travel.length() : 0;
    const along = travel.dot(tangent);
    const portal = exposure < 1 || deck.enclosure(station - along) > 0;
    const power = smooth((pace - 4) / 26) * (.52 + .48 * clamp(pace / 62));
    const far = smooth((distance - 16) / 36);
    const wet = load * power * (1 + .64 * far) * (1 - smooth((distance - 41) / 25));
    const spacing = 1 / (density * detail * (1 - .69 * far));
    for (; car.next < ds && size < maxContact - 32; car.next += spacing * (.57 + .86 * random())) {
      const back = 1 - car.next / ds;
      const side = car.side = -car.side;
      const trailing = random() < .72;
      const axle = trailing !== backwards ? 1 : 0;
      const twin = wheels.dual && axle === 1 && random() < .41;
      const wheel = side * (wheels.track[axle] - (twin ? .276 : 0) + (random() - .5) * .17);
      const z = wheels.axles[axle] + (backwards ? -.13 : .13);
      // A long vehicle can straddle a lip, especially at a low frame rate.
      // Do not backfill a new wake from the dry side of the exit.
      const air = portal ? Math.min(exposure, openAir(deck.enclosure(station - z - back * along))) : 1;
      if (!air) continue;
      const p = pool[size++];
      p.owner = car;
      p.start.copy(origin).addScaledVector(travel, -back)
        .addScaledVector(right, wheel * (1 - back)).addScaledVector(car.right, wheel * back)
        .addScaledVector(forward, -z * (1 - back)).addScaledVector(car.forward, -z * back);
      p.h = .028;
      p.start.y += p.h;
      const mist = random() < .56;
      p.kind = mist ? MIST : SPRAY;
      p.seed = random();
      p.age = back * interval;
      p.life = mist ? .235 + random() * .205 : .092 + random() * .126;
      // Coarse drops fan away from the tread. Entrain some fine water
      // into the low-pressure wake between the two rear tyre plumes.
      const fan = mist && trailing ? .169 * random() - .057 : .165 * random();
      const outward = side * (.67 + pace * fan);
      const launch = pace * (mist ? .24 + random() * .38 : .10 + random() * .43);
      p.rise = (.54 + pace * (.037 + .096 * random())) * (trailing ? 1 : .61);
      p.velocity.copy(travel).multiplyScalar(launch / ds)
        .addScaledVector(right, outward).addScaledVector(up, p.rise);
      const cross = p.velocity.dot(across);
      const x = delta.subVectors(p.start, origin).dot(across);
      p.edge = cross > 0 ? (rightEdge - x) / cross : cross < 0 ? (left - x) / cross : Infinity;
      const film = .52 + .6 * patch(p.start.x * .59 + p.start.z * .72)
        + .36 * patch(p.start.x * .47 - p.start.z * .31);
      p.amount = wet * air * film * (trailing ? 1 : .69) * (.54 + random() * .92);
    }
    car.next = Math.max(0, car.next - ds);
    car.frame = frame;
    car.brake = brake;
    car.lamp = wheels.lamp;
    car.origin.copy(origin);
    car.forward.copy(forward);
    car.right.copy(right);
  }

  function motorist(v: Motorist, road: Road, s: number, rain: boolean) {
    const distance = pose(road, s, v.x, -.052 * v.indicator);
    if (distance >= 66) return;
    if (rain && distance < nearest) {
      const facing = -delta.dot(forward) / Math.max(.1, distance);
      if (facing > .35) {
        const shape = shapes[v.kind];
        const height = v.kind === 5 ? .874 : v.kind === 4 ? .735 : shape.nose - .125;
        const nose = -shape.front - .06;
        const air = openAir(road.enclosure(s + nose));
        if (air) {
          point.copy(origin).addScaledVector(forward, nose).addScaledVector(up, height);
          const power = smooth((facing - .35) / .55) * air * smooth((50 - distance) / 18);
          batch.meet.set(point.x, point.y, point.z, power);
          batch.facing.set(forward.x, forward.y, forward.z, shape.w - .36);
          nearest = distance;
        }
      }
    }
    if (v.speed < 4) return;
    let car = traffic.get(v);
    if (!car) { car = trail(); traffic.set(v, car); }
    const half = !('half' in road) ? HALF : typeof road.half === 'number' ? road.half : road.half(s);
    const load = v.kind === 5 ? 2.12 : 1.45;
    tyres(car, distance, v.speed, v.brake, fleetWheels[v.kind], 24, load, -half - v.x, half - v.x);
  }

  function scrape(d: Drive) {
    // A fading contact timer alone must not start a fresh shower of metal.
    const side = -d.side;
    const wall = side > 0 ? d.rightLimit + 1.02 : d.leftLimit - 1.02;
    if (d.scrape < .83 || (wall - d.x) * side > 1.04 || d.speed <= 5) {
      railSide = 0;
      return;
    }
    const distance = railSide === side ? Math.abs(d.s - lastS) : .14;
    if (railSide !== side) nextSpark = 0;
    railSide = side;
    const sign = Math.sign(d.signedSpeed);
    const basis = course.frame(d.s);
    while (nextSpark < distance && size < pool.length) {
      const back = distance - nextSpark;
      const n = 2 + Math.floor(random() * 5);
      const contact = d.yaw * side < -.075 && random() < .72 ? 1.32 : -1.47;
      for (let i = 0; i < n && size < pool.length; i++) {
        const p = pool[size++];
        p.kind = SPARK;
        p.h = .26 + random() * .21;
        p.edge = Infinity;
        course.at(d.s - sign * back + contact + random() * .22, wall - side * .008, p.h, p.start);
        p.age = back / d.speed;
        p.life = .07 + random() * .15;
        p.seed = random();
        p.rise = -1.3 + random() * 5.8;
        p.velocity.copy(basis.f).multiplyScalar(d.signedSpeed * (.19 + .56 * random()))
          .addScaledVector(basis.r, -side * (.1 + random() * 2.8)).addScaledVector(basis.u, p.rise);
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

  function particles(wet: number, motion: number, advance: boolean) {
    for (let i = 0; i < size;) {
      const p = pool[i];
      const t = p.age, spark = p.kind === SPARK, mist = p.kind === MIST;
      const drag = 1 / (1 + t * (mist ? 4.5 : 1.7));
      const gravity = mist ? 3.8 : 9.81;
      const h = p.h + t * (p.rise * drag - .5 * gravity * t);
      point.copy(p.start).addScaledVector(p.velocity, t * drag);
      point.y -= .5 * gravity * t * t;
      const depth = delta.subVectors(point, eye).dot(sight);
      if (t >= p.life || depth < .6 || h <= 0 || t * drag >= p.edge || (!spark && !wet)) {
        // Looking back during a paused replay must not erase the forward wake.
        if (advance) retire(i);
        else i++;
        continue;
      }
      i++;
      const age = t / p.life;
      let stop = 0;
      if (!spark) {
        const car = p.owner;
        delta.subVectors(car.origin, point);
        const back = delta.dot(car.forward);
        const gap = back - car.lamp.z;
        const rim = Math.abs(delta.dot(car.right)) - car.lamp.x;
        const drop = delta.y - back * car.forward.y + car.lamp.y;
        stop = (.52 + 1.45 * car.brake) * smooth((gap + .94) / .86)
          / (1 + .97 * gap * gap + 1.9 * rim * rim + .68 * drop * drop);
      }
      const radius = mist ? Math.min(.46, .034 + t * (1.21 + p.seed * 1.66)) : spark ? .007 : .004;
      const alpha = spark ? .51 + motion * .49 : wet * wet * (mist ? .219 : .67);
      const fade = (1 - age) * (mist ? 1 / (1 + t * 7.5) : 1 - age * age);
      velocity.copy(p.velocity).multiplyScalar(drag * drag);
      velocity.y -= gravity * t;
      batch.add(p.kind, point, velocity, radius, p.amount * alpha * fade, p.seed, stop, age);
    }
  }

  function update(d: Drive, _dt: number, cam: T.PerspectiveCamera, opt: Options, park: boolean) {
    if (network) course = d.road;
    eye.copy(cam.position);
    sight.setFromMatrixColumn(cam.matrixWorld, 2).negate();
    course.at(d.s, d.x, 0, origin);
    const reset = d !== lastDrive || park !== lastPark || d.clock < clock || d.clock - clock >= .45
      || origin.distanceToSquared(lastOrigin) > 144;
    lastOrigin.copy(origin);
    course.tangent(d.s, tangent);
    const cameraS = d.s + delta.subVectors(eye, origin).dot(tangent);
    const backwards = tangent.dot(sight) < 0;
    elapsed = reset ? 0 : clamp(d.clock - clock, 0, .1);
    if (reset) {
      size = railSide = 0;
      frame++;
      random = randomStream(30403 + Math.floor(d.clock * 120));
    }
    const wet = clamp(opt.wet);
    const advance = reset || elapsed > 0;
    if (advance) {
      frame++;
      batch.meet.w = 0;
      nearest = 50;
      for (let i = size - 1; i >= 0; i--) {
        const p = pool[i];
        p.age += elapsed;
        if (p.age >= p.life) retire(i);
      }
      if (!park) {
        scrape(d);
        detail = opt.quality === 0 ? .62 : 1;
        if (wet > 0 && (opt.cam < 2 || backwards)) {
          const distance = pose(course, d.s, d.x, d.yaw);
          tyres(hero, distance, d.signedSpeed, d.brake, heroWheels[d.car], 52, 1 + .33 * d.slide,
            d.leftLimit - 1.02 - d.x, d.rightLimit + 1.02 - d.x);
        }
        if (wet > 0 && d.mode === 'duel') {
          const distance = pose(course, d.rivalS, d.rivalX, -.11 * d.rivalSteer);
          tyres(rival, distance, d.rivalSpeed, d.rivalBrake, rivalWheels, 27,
            1.37, -d.width - d.rivalX, d.width - d.rivalX);
        }
        if (wet > 0) {
          // Collision proxies omit the opposite deck and adjacent flyovers.
          // The visible fleet has the real carriageway and a local station.
          // Match the fleet's interpolation between simulation ticks.
          const delay = viewDelay(d);
          if (d.freeway) {
            for (const v of d.freeway.flow.nearby) motorist(v, v.link, Math.max(0, v.s - v.speed * delay), wet > .85);
          } else {
            for (const v of d.vehicles) motorist(v, course, v.s - v.speed * delay, wet > .85);
          }
        }
      }
    }
    particles(wet, opt.motion, advance);
    rain(d, cameraS, backwards, wet, opt.quality, reset);
    batch.draw(d, elapsed, cam, opt.motion, park);
    lastDrive = d; lastS = d.s; clock = d.clock; lastPark = park;
  }
  return {update, rainAt: rain.amountAt, hide: batch.hide, dispose: batch.dispose};
}
