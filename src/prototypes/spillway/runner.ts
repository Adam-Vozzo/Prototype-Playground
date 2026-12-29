import { center, finish, hasIntake, gates, height, track, walls } from './course.ts';
import { boostPads } from './boosts.ts';
import {
  body,
  ceiling,
  CollisionWorld,
  floor,
  ledge,
  safeFooting,
  sweep,
  top,
  wallAt,
  type Face,
  type Solid,
} from './collision.ts';

export const step = 1 / 120;
export const tune = {
  run: 7.2,
  max: 19,
  boostMax: 24,
  boostDuration: 1.5,
  slideCatch: 14,
  gravity: 24,
  takeoff: 8.4,
  lowTakeoff: 7.2,
  kick: 9, // m/s or m/s²
  steering: 15,
  air: 4.7,
  slideTurn: 4.2,
  buffer: 0.15,
  reboundWindow: 0.1,
  grace: 0.115,
  wallReach: 1.75,
  wallTime: 0.72,
  reach: 1.52,
  radius: body.radius,
};
export type Action = 'jump' | 'kick' | 'mantle' | 'land' | 'fall' | 'gate' | 'finish' | 'boost';
export interface Input {
  forward: number;
  right: number;
  jump: boolean;
  held: boolean;
  slide: boolean;
}
type Emit = (name: Action, strength?: number) => void;
type Climb = NonNullable<ReturnType<typeof ledge>> & {
  time: number;
  duration: number;
  vx: number;
  vd: number;
};
export const idle = (): Input => ({ forward: 0, right: 0, jump: false, held: false, slide: false });
export const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const ease = (v: number, goal: number, k: number) => v + (goal - v) * (1 - Math.exp(-k * step));
const smooth = (t: number) => t * t * (3 - 2 * t);
const boostTicks = Math.round(tune.boostDuration / step);
// Compare on the simulation grid, even late in a run when accumulated
// fractional seconds can move a tap exactly on the edge by one tick.
const onBeat = (delta: number) => Math.abs(delta) < tune.reboundWindow + step / 2;

export class Runner {
  x = 0;
  d = 0;
  y = 0;
  vx = 0;
  vd = 0;
  vy = 0;
  yaw = 0;
  pitch = -0.245;
  grounded = true;
  groundGrade = 0;
  sliding = false;
  tucked = false;
  blocked = false;
  ledge = false;
  eyeLimit = 1.68;
  coyote = 0;
  queued = 0;
  airTime = 0;
  private wall: ReturnType<typeof wallAt>;
  private wallTime = 0;
  private kicked = false;
  private lastSlide = -1;
  private skid = 0;
  private lastTap = -1;
  private touchdown = -1;
  private lastRebound = -1;
  private climb?: Climb;
  private retry?: Pick<Runner, 'x' | 'd' | 'y' | 'groundGrade' | 'yaw'>;
  private world: CollisionWorld;
  private pads = boostPads();
  private boostedThrough = 0;
  private remaining = 0;
  gate = 0;
  time = 0;
  falls = 0;
  falling = 0;
  finished = false;
  started = false;

  constructor(solids: Solid[] = []) {
    this.world = new CollisionWorld(solids);
    this.reset(true);
  }
  get speed() {
    return Math.hypot(this.vx, this.vd);
  }
  get rebound() {
    return Math.max(0, 1 - (this.time - this.lastRebound) / 0.24);
  }
  get boost() {
    return this.remaining / boostTicks;
  }
  private get limit() {
    return tune.max + (tune.boostMax - tune.max) * smooth(Math.min(1, this.boost * 3));
  }
  private boostContact(emit: Emit) {
    if (this.remaining || this.vd < 2.8 || this.vd < this.speed * 0.72) return;
    for (const pad of this.pads) {
      if (pad.d > this.d) break;
      if (pad.d <= this.boostedThrough || this.d > pad.d + pad.depth || Math.abs(this.x - pad.x) > pad.width / 2)
        continue;
      if (Math.abs(this.y - pad.y - pad.dy * (this.d - pad.d)) > 0.025) continue;
      // One impulse along the line the runner chose. A turn, brake or
      // collision can spend it immediately. Never force the camera or steer.
      const ratio = tune.boostMax / this.speed;
      this.vx *= ratio;
      this.vd *= ratio;
      this.remaining = boostTicks;
      this.boostedThrough = pad.d;
      emit('boost');
      break;
    }
  }
  private capSpeed() {
    const speed = this.speed;
    if (speed > this.limit) {
      const ratio = this.limit / speed;
      this.vx *= ratio;
      this.vd *= ratio;
    }
  }
  get mantling() {
    return !!this.climb;
  }
  get wallRunning() {
    return !!this.wall;
  }
  get kickSide() {
    return this.wall ? this.wall.nx * Math.cos(this.yaw) - this.wall.nd * Math.sin(this.yaw) : 0;
  }

  reset(all = false) {
    if (all) {
      this.gate = this.time = this.falls = 0;
      this.started = false;
      this.retry = undefined;
    }
    if (this.retry) {
      Object.assign(this, this.retry);
    } else {
      this.d = gates[this.gate];
      const road = track(this.d);
      this.x = center(road, this.d);
      this.y = height(road, this.d);
      this.groundGrade = road.dy;
      // Main route retries face the inside line to bring the wall into reach.
      const wall = this.gate && walls.find((w) => w.lip > this.d && w.lip - this.d < 50);
      this.yaw = wall
        ? Math.atan2(wall.x + wall.side * 0.69 - this.x, wall.lip - this.d)
        : !this.gate && !hasIntake ? Math.atan(track(4).dx)*.78 : Math.atan(road.dx) * 0.6;
    }
    this.wall = undefined;
    this.pitch = -0.245;
    this.grounded = true;
    this.finished = this.sliding = this.tucked = this.blocked = this.ledge = this.kicked = false;
    this.airTime = this.wallTime = this.falling = this.vx = this.vd = this.vy = this.queued = this.coyote = 0;
    this.lastSlide = this.lastTap = this.touchdown = this.lastRebound = -1;
    this.skid = 0;
    this.remaining = 0;
    this.boostedThrough = this.d;
    this.eyeLimit = 1.68;
    this.climb = undefined;
  }

  private steer(wx: number, wd: number) {
    const before = this.speed;
    const alignment = before ? (wx * this.vx + wd * this.vd) / before : 1;
    const run = tune.run - 2.1 * this.groundGrade * wd;
    // A tuck accelerates on a grade, then a long skid scrubs off speed.
    // Briefly unweight the shoes with a hop to preserve the fast line.
    this.skid = clamp(this.skid + (this.sliding ? step : -step * 2.4), 0, 2);
    if (this.sliding && before > 3.2 && alignment > -0.1) {
      const drag = Math.max(0, this.skid - 0.86) * Math.max(0, before - 3.6) * 2.4;
      const gain = ((-this.groundGrade * this.vd) / before) * 22 - 1.1 - drag;
      const impulse = this.time - this.lastSlide > 0.8 ? 1.15 : 0;
      const speed = Math.min(this.limit, before + gain * step + impulse);
      this.lastSlide = this.time;
      if (wx || wd) {
        this.vx = ease(this.vx, wx * speed, tune.slideTurn);
        this.vd = ease(this.vd, wd * speed, tune.slideTurn);
      }
      const ratio = speed / Math.max(0.01, this.speed);
      this.vx *= ratio;
      this.vd *= ratio;
    } else if (this.grounded) {
      const steer = alignment < 0 ? 21 : tune.steering;
      // Keep the first footfall light. A fresh jump just after contact
      // should carry as much speed as one buffered just before impact.
      const speed = Math.max(run, this.remaining || onBeat(this.time - this.touchdown) ? before : before - 0.85);
      this.vx = ease(this.vx, wx * speed, steer);
      this.vd = ease(this.vd, wd * speed, steer);
      if (!wx && !wd && this.speed < 0.03) this.vx = this.vd = 0;
    } else if (wx || wd) {
      const speed = Math.max(tune.run * 0.93, before);
      const k = this.kicked && this.airTime < 0.28 ? 1.25 : tune.air;
      this.vx = ease(this.vx, wx * speed, k);
      this.vd = ease(this.vd, wd * speed, k);
      // Tuck and carve a shallow arc to keep your speed. Turning across
      // the flight path or pulling back still brakes for a short landing.
      if (this.tucked && alignment > 0.5 && before > tune.run) {
        const turn = 1 + (before / this.speed - 1) * smooth((alignment - 0.5) * 2);
        this.vx *= turn;
        this.vd *= turn;
      }
    }
    // A controlled carve can hold overspeed, even where the high route
    // curves away immediately. A sharp reversal still applies full brakes.
    if (this.remaining && before > tune.max && !this.sliding) {
      const after = this.speed;
      const direction = (wx * this.vx + wd * this.vd) / before;
      const carry = smooth(clamp((direction - 0.4) / 0.52, 0, 1));
      if (carry > 0 && after < before) {
        const gain = 1 + (before / after - 1) * carry;
        this.vx *= gain;
        this.vd *= gain;
      }
    }
  }

  private mantle(c: Climb, keys: Input, wx: number, wd: number) {
    c.time += step;
    const t = Math.min(1, c.time / c.duration);
    const into = wx * (c.endX - c.x) + wd * (c.endD - c.d);
    // Back off or tuck before committing to the landing. The body is still
    // clear of the face throughout the lift, so cancellation never teleports.
    if (t < 0.56 && (keys.slide || into < -0.12 || !keys.held)) {
      this.climb = undefined;
      this.queued = 0;
      this.vx = wx * 2;
      this.vd = wd * 2;
      return;
    }
    const lift = smooth(Math.min(1, t / 0.56)),
      over = smooth(Math.max(0, (t - 0.56) / 0.44));
    this.y = c.y + lift * (c.peak - c.y) + over * (c.endY - c.peak);
    this.x = c.x + over * (c.endX - c.x);
    this.d = c.d + over * (c.endD - c.d);
    // On a downhill roof the lip can be above the final foot placement.
    const support = over ? floor(this.world.near(this.d), this.x, this.d, c.peak) : undefined;
    if (support) this.y = Math.max(this.y, top(support, this.d));
    if (t === 1) {
      this.climb = undefined;
      this.vx = c.vx;
      this.vd = c.vd;
      this.capSpeed();
      this.grounded = true;
      this.kicked = false;
      this.airTime = this.wallTime = 0;
      this.groundGrade = support?.dy ?? 0;
    }
  }

  private tryMantle(boxes: Solid[], face: Face, keys: Input, wx: number, wd: number, emit: Emit) {
    const rise = top(face.box, this.d) - this.y;
    if (rise <= 0 || rise > tune.reach + 1.45 || wx * face.nx + wd * face.nd > -0.38) return false;
    this.ledge = true;
    if (this.grounded || !keys.held || keys.slide || rise > tune.reach) return false;
    // Let an ordinary hop clear a low obstacle under its own power.
    if (this.vy > 0 && this.vy ** 2 / (2 * tune.gravity) > rise + 0.04) return false;
    const path = ledge(boxes, face, this.x, this.d, this.y);
    if (!path) return false;
    const carry = Math.max(4.3, this.speed * 0.9);
    this.climb = { ...path, time: 0, duration: 0.21 + rise * 0.09, vx: wx * carry, vd: wd * carry };
    this.vy = this.coyote = this.queued = 0;
    this.ledge = this.tucked = false;
    this.eyeLimit = 1.68;
    emit('mantle', rise / tune.reach);
    return true;
  }

  private wallContact(boxes: Solid[], keys: Input, wx: number, wd: number, emit: Emit) {
    if (keys.slide || this.grounded || this.kicked || this.wallTime > tune.wallTime || this.speed < 3.2) return;
    const hit = wallAt(boxes, this.x, this.d, this.y);
    if (!hit) return;
    const { nx, nd } = hit;
    const along = nx * this.vd - nd * this.vx;
    if (Math.abs(along) < 3.2) return;
    this.wall = hit;
    this.wallTime += step;
    const stripe = this.vd > 0 && hit.box.stripe?.side === nx ? hit.box.stripe : undefined;
    const assist = stripe ? this.d >= stripe.lip && this.airTime > 0.42 : this.wallTime > 0.38;
    // On a marked crossing, hold an early tap for the edge instead of
    // spending the kick while most of the roof is still underfoot.
    const ready = !stripe || (this.d >= stripe.lip && this.airTime >= 0.38);
    if ((this.queued && ready) || (keys.held && assist)) {
      // A deliberate kick can be aimed across the alley. The assisted
      // kick stays parallel to the wall and clears the ordinary crossing.
      const out = 5.65 + (this.queued ? Math.max(0, wx * nx + wd * nd) * 7 : 0);
      const limit = Math.sqrt(this.limit ** 2 - out ** 2);
      const push = Math.sign(along) * clamp(Math.abs(along) + 0.85, 11.5, limit);
      this.vx = nx * out - nd * push;
      this.vd = nd * out + nx * push;
      this.vy = tune.kick;
      this.wall = undefined;
      this.queued = this.airTime = this.coyote = 0;
      this.kicked = true;
      emit('kick');
    }
  }

  tick(keys: Input, emit: Emit) {
    if (this.finished) return;
    if (keys.jump || keys.forward || keys.right) this.started = true;
    if (this.started) this.time += step;
    // Ease back to the regular ceiling over the last half second, even
    // in mid-flight. Only the simulation clock spends this time.
    if (this.remaining) {
      --this.remaining;
      this.capSpeed();
    }
    if (keys.jump) this.lastTap = this.time;
    if (this.falling > 0) {
      this.falling -= step;
      if (this.falling <= 0) this.reset();
      return;
    }

    const len = Math.max(1, Math.hypot(keys.forward, keys.right));
    const cos = Math.cos(this.yaw),
      sin = Math.sin(this.yaw);
    const wx = (keys.right * cos + keys.forward * sin) / len;
    const wd = (keys.forward * cos - keys.right * sin) / len;
    if (this.climb) {
      // A separate tap as the hands pull over the edge is for the next
      // take-off. A held button alone must never cause a second jump.
      this.queued = keys.jump ? tune.buffer : Math.max(0, this.queued - step);
      this.mantle(this.climb, keys, wx, wd);
      return;
    }

    const boxes = this.world.near(this.d);
    const room = ceiling(boxes, this.x, this.d, this.y) - this.y;
    this.tucked = room < body.stand || keys.slide;
    this.sliding = this.grounded && this.tucked;
    this.queued = keys.jump ? tune.buffer : Math.max(0, this.queued - step);
    this.coyote = this.grounded ? tune.grace : Math.max(0, this.coyote - step);
    this.steer(wx, wd);

    if (this.queued && this.coyote && room >= body.stand) {
      const speed = this.speed;
      const low = keys.slide && speed > 3.2;
      // Holding jump and slide can repeat hops for accessibility. Only a
      // new press on either side of real ground contact earns the impulse.
      if (
        this.grounded &&
        onBeat(this.time - this.touchdown) &&
        onBeat(this.lastTap - this.touchdown) &&
        speed > 4.2 &&
        wx * this.vx + wd * this.vd > speed * 0.5
      ) {
        const ratio = Math.min(this.limit, speed + (low ? 3.1 : 2.2)) / speed;
        this.vx *= ratio;
        this.vd *= ratio;
        this.lastRebound = this.time;
      }
      this.grounded = this.sliding = this.tucked = false;
      this.vy = low ? tune.lowTakeoff : tune.takeoff;
      this.coyote = this.queued = this.airTime = 0;
      emit('jump');
    }

    // Jump and steer away in the same frame. Keep the foot planted for
    // the launch, then require real contact again after the sweep.
    if (this.wall && this.queued && !keys.slide) {
      const { nx, nd } = this.wall;
      const away = Math.max(0, this.vx * nx + this.vd * nd);
      this.vx -= away * nx;
      this.vd -= away * nd;
    }
    // Guide an airborne approach onto the marked wall, never kick from air.
    // Tucking or steering away breaks adhesion immediately.
    if (!this.grounded && !this.kicked && !keys.slide && this.wallTime < tune.wallTime) {
      for (const w of walls) {
        const gap = (this.x - w.x) * w.side;
        if (
          this.d >= w.start &&
          this.d <= w.end &&
          this.y + body.stand / 2 <= w.y + 5 &&
          gap > 0 &&
          gap < tune.wallReach &&
          wx * w.side < 0.25 &&
          this.vd > 2
        ) {
          this.vx = -w.side * 4.6;
          this.vd = Math.min(this.vd, Math.sqrt(this.limit ** 2 - this.vx ** 2));
          break;
        }
      }
    }
    const size = this.tucked ? body.crouch : body.stand;
    const previousD = this.d;
    this.ledge = this.blocked = false;
    this.wall = undefined;
    let dt = step;
    for (let i = 0; i < 3; i++) {
      const dx = this.vx * dt,
        dd = this.vd * dt;
      const hit = sweep(boxes, this.x, this.d, this.y, dx, dd, size, this.grounded);
      const fraction = hit?.time ?? 1;
      this.x += dx * fraction;
      this.d += dd * fraction;
      if (!hit) break;
      if (this.tryMantle(boxes, hit, keys, wx, wd, emit)) return;
      const below = top(hit.box, this.d) - hit.box.height - this.y;
      if (below >= body.crouch && below < body.stand) this.blocked = true;
      const dot = this.vx * hit.nx + this.vd * hit.nd;
      this.vx -= hit.nx * dot;
      this.vd -= hit.nd * dot;
      dt *= 1 - fraction;
    }
    this.wallContact(boxes, keys, wx, wd, emit);

    const road = track(this.d);
    const fallLimit = height(road, this.d) - 7;
    const support = floor(boxes, this.x, this.d, this.y + (this.grounded ? body.step : 0.001), previousD);
    const ground = support ? top(support, this.d) : -Infinity;
    if (this.grounded && this.y - ground > body.step) {
      this.grounded = this.sliding = false;
      this.vy = this.groundGrade * this.vd;
    }
    if (this.grounded) {
      this.y = ground;
    } else {
      this.airTime += step;
      this.vy -= tune.gravity * step * (this.wallRunning ? 0.46 : 1);
      if (this.wallRunning) this.vy = Math.max(-2.6, this.vy);
      const roof = ceiling(boxes, this.x, this.d, this.y);
      this.y += this.vy * step;
      if (this.y > roof - size) {
        this.y = roof - size;
        this.vy = Math.min(this.vy, 0);
      }
      if (this.y <= ground && ground >= fallLimit) {
        const impact = clamp((-this.vy - 2) / 15, 0, 1);
        this.touchdown = this.airTime >= 0.2 ? this.time : -1;
        this.grounded = true;
        this.sliding = this.tucked;
        this.kicked = false;
        this.y = ground;
        this.wall = undefined;
        this.vy = this.airTime = this.wallTime = 0;
        const speed = this.speed;
        if (this.sliding && speed > 0.03) {
          // Convert the drop once. An automatic hop keeps earned speed
          // without farming the initial slide impulse on every landing.
          const ratio = Math.min(Math.max(tune.slideCatch, speed), speed + impact * 1.5) / speed;
          this.vx *= ratio;
          this.vd *= ratio;
          this.lastSlide = this.time;
          if (keys.held && keys.slide) this.queued = tune.buffer;
        }
        emit('land', impact);
      }
    }
    this.groundGrade = this.grounded ? (support?.dy ?? 0) : 0;
    this.eyeLimit = Math.min(1.68, ceiling(boxes, this.x, this.d, this.y) - this.y - 0.15);

    if (this.y < fallLimit) {
      this.remaining = 0;
      this.capSpeed();
      ++this.falls;
      this.falling = 0.28;
      emit('fall');
    } else if (this.grounded && support) {
      this.boostContact(emit);
      while (this.d >= gates[this.gate + 1]) {
        if (support.roof === road) {
          this.retry = undefined;
        } else {
          const { x, d, y, groundGrade, yaw } = this;
          if (!safeFooting(boxes, support, x, d, y)) break;
          this.retry = { x, d, y, groundGrade, yaw };
        }
        ++this.gate;
        emit('gate');
      }
      if (
        this.d >= finish &&
        support.roof === track(finish) &&
        this.d <= support.roof.end &&
        Math.abs(this.x - center(support.roof, this.d)) <= support.roof.width / 2
      ) {
        this.finished = true;
        emit('finish');
      }
    }
  }
}
