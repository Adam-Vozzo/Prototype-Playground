import { MathUtils, Vector3 } from 'three';
import type { Hillside } from './hillside';

export const colours = ['#00dcdd', '#ffb516', '#a568ff', '#ff5055'];
export const rest = colours.map((_, i) => new Vector3(i % 2 ? 0.81 : -0.81, 0, i < 2 ? -0.7 : 0.7));

export interface Platform {
  x: number;
  z: number;
  w: number;
  d: number;
  y: number;
  kind: 'deck' | 'bridge' | 'step' | 'finish';
  tint: number;
}

// Metres. Both skins build their geometry from these same contact surfaces.
export const course: Platform[] = [
  { x: 0, z: 0, w: 3.12, d: 2.76, y: 0.32, kind: 'deck', tint: 0 },
  { x: 2.43, z: -0.1, w: 1.36, d: 2.38, y: 0.58, kind: 'deck', tint: 1 },
  { x: 3.97, z: -0.31, w: 1.28, d: 2.22, y: 0.84, kind: 'deck', tint: 2 },
  { x: 5.64, z: -0.36, w: 1.72, d: 2.3, y: 1.05, kind: 'deck', tint: 0 },
  ...[0.98, 0.91, 0.88, 0.97, 1.12].map((y, i): Platform => ({
    x: 6.99 + i * 0.75,
    z: -0.3 + 0.15 * i,
    w: 0.51,
    d: 2,
    y,
    kind: 'bridge',
    tint: [1, 2, 0, 3, 1][i],
  })),
  { x: 11.35, z: 0.35, w: 1.98, d: 2.34, y: 1.36, kind: 'deck', tint: 3 },
  ...[-0.61, 0.79].map((z, i): Platform => ({
    x: 13.15,
    z,
    w: 1.12,
    d: 0.93,
    y: 1.62,
    kind: 'step',
    tint: i + 1,
  })),
  { x: 15.4, z: 0, w: 2.94, d: 2.74, y: 1.88, kind: 'finish', tint: 0 },
];

export function platform(x: number, z: number) {
  return course.find((p) => Math.abs(p.x - x) <= p.w / 2 && Math.abs(p.z - z) <= p.d / 2);
}

export const heightAt = (x: number, z: number) => platform(x, z)?.y ?? 0;
const torso = 0.53;
const clamp = MathUtils.clamp;
const up = new Vector3(0, 1, 0);
const angle = (r: number) => Math.atan2(Math.sin(r), Math.cos(r));
export type Cue = 'lift' | 'plant' | 'miss' | 'slip' | 'skid' | 'finish' | 'biscuit' | 'blocked' | 'bump';

class Leg {
  // Anchor is the last load-bearing contact. Never integrate a joystick
  // velocity or move a planted paw just because another player is stepping.
  pos: Vector3;
  anchor: Vector3;
  origin = new Vector3();
  reachCenter = new Vector3();
  reach = 0;
  state: 'planted' | 'raised' | 'lowering' | 'dangling' = 'planted';
  lift = 0;
  velocity = 0;
  park?: Hillside;
  blocked = false;
  constructor(at: Vector3, park?: Hillside) {
    this.park = park;
    this.pos = at.clone();
    this.pos.y = this.floor;
    this.anchor = this.pos.clone();
  }
  get floor() {
    return (this.park?.heightAt ?? heightAt)(this.pos.x, this.pos.z);
  }
  get muddy() {
    return !this.blocked && !!this.park?.muddy(this.pos.x, this.pos.z);
  }
  get safe() {
    if (this.park) return !this.blocked && !this.muddy && this.floor >= this.anchor.y - 0.63;
    return this.floor > 0 && this.floor <= this.lift + 0.001;
  }
}

export class Walk {
  readonly park?: Hillside;
  readonly found = new Set<number>();
  readonly legs: Leg[];
  readonly feet: Vector3[];
  readonly body: Vector3;
  constructor(makePark?: () => Hillside) {
    const park = makePark?.();
    this.park = park;
    this.legs = rest.map((p) => new Leg(p, park));
    this.feet = this.legs.map((l) => l.pos);
    this.body = new Vector3(0, (park?.heightAt(0, 0) ?? course[0].y) + torso, 0);
  }
  yaw = 0;
  pitch = 0;
  roll = 0;
  time = 0;
  steps = 0;
  slips = 0;
  won = false;
  balanceMode = false;
  private onePawTime = 0;
  private unstable = 0;
  private rebound = 0;
  private center = new Vector3();
  private balancePoint = new Vector3();
  private ideal = new Vector3();
  private fall?: {
    age: number;
    start: Vector3[];
    end: Vector3[];
    yaw: number;
    turn: number;
    slideTime?: number;
    dropFrom?: Vector3;
  };

  get falling() {
    return !!this.fall;
  }
  get sliding() {
    return !!this.fall?.slideTime;
  }
  cue: (event: Cue, leg: number) => void = () => {};

  lift(i: number) {
    const l = this.legs[i];
    if (this.fall || this.won || l.state === 'raised') return false;
    l.origin.copy(l.pos);
    // Freeze the drag's coordinate frame. A teammate planting a paw mid-drag
    // must not change the destination or snap this foot away from an edge.
    l.reachCenter.copy(rest[i]).applyAxisAngle(up, -this.yaw).add(this.body).setY(l.pos.y);
    l.reach = Math.max(1.08, l.reachCenter.distanceTo(l.origin));
    l.lift = Math.max(l.anchor.y, this.body.y - torso) + 0.52;
    l.blocked = false;
    l.state = 'raised';
    this.cue('lift', i);
    return true;
  }

  move(i: number, dx: number, dz: number) {
    const l = this.legs[i];
    if (l.state !== 'raised' || this.fall) return;
    // Absolute finger displacement in the ground plane, stopped only by reach.
    const target = l.reachCenter;
    const x = l.origin.x + dx - target.x,
      z = l.origin.z + dz - target.z;
    const scale = Math.max(1, Math.hypot(x, z) / l.reach);
    l.pos.x = target.x + x / scale;
    l.pos.z = target.z + z / scale;
    this.checkStep(l);
  }

  private checkStep(l: Leg) {
    if (this.park) {
      l.blocked = !this.park.inside(l.pos.x, l.pos.z);
      // A high wall between two low spots must also stop a long stride.
      for (let j = 1; j <= 10 && !l.blocked; j++) {
        const px = MathUtils.lerp(l.anchor.x, l.pos.x, j / 10);
        const pz = MathUtils.lerp(l.anchor.z, l.pos.z, j / 10);
        l.blocked = this.park.heightAt(px, pz) > l.lift + 0.001;
      }
    }
  }

  release(i: number) {
    const l = this.legs[i];
    if (l.state !== 'raised' || this.fall) return;
    if (l.blocked) {
      // A ledge that is out of reach rejects the step. Only drops lose
      // support and can pull the rest of the team downhill.
      l.pos.x = l.anchor.x;
      l.pos.z = l.anchor.z;
      l.blocked = false;
      this.cue('blocked', i);
    }
    // Even a quick tap between two render frames gives a small hop.
    l.velocity = l.pos.y < l.floor + 0.05 ? 1.9 : -0.2;
    l.state = 'lowering';
  }

  private footstep(l: Leg, i: number, dt: number) {
    if (l.state === 'raised') {
      // Even a stationary finger may be aiming at a rising seesaw.
      if (this.park) this.checkStep(l);
      l.pos.y = Math.max(l.blocked ? 0 : l.floor + 0.025, Math.min(l.lift, l.pos.y + dt * 4.4));
    } else if (l.state === 'lowering') {
      l.velocity -= 24 * dt;
      const stop = l.safe || l.muddy ? l.floor : Math.max(l.floor, l.anchor.y - 0.57);
      l.pos.y = Math.max(stop, l.pos.y + dt * l.velocity);
      if (l.pos.y <= stop) {
        if (l.muddy && this.park) {
          this.slide(this.park);
        } else if (l.safe) {
          l.state = 'planted';
          this.onePawTime = 0;
          if (l.anchor.distanceToSquared(l.pos) > 0.0025) this.steps++;
          this.park?.push(l.anchor, l.pos);
          l.anchor.copy(l.pos);
          this.rebound = -0.038;
          this.cue('plant', i);
        } else {
          l.state = 'dangling';
          this.cue('miss', i);
        }
      }
    }
  }

  // Count actual contacts before integrating a step. A released paw still
  // in the air can't catch the dog when the last supporting paw lifts.
  private checkBalance(dt: number) {
    let planted = 0;
    for (const leg of this.legs) if (leg.state === 'planted') planted++;
    this.onePawTime = planted === 1 ? this.onePawTime + dt : 0;
    if (planted && this.onePawTime <= 2 + 1e-9) return;

    const { x, z } = this.body;
    if (this.park?.muddy(x, z)) return this.slide(this.park);
    if ((!this.park && !heightAt(x, z)) || this.legs.some((l) => l.state === 'dangling')) {
      return this.slip();
    }
    // On solid ground flop onto the belly in place. Reaching four paws
    // forward at once shouldn't buy a free stride.
    this.slip(this.legs.map((leg) => leg.anchor.clone()), { dropFrom: this.body.clone() });
  }

  // Find the closest rigid pose to the four planted points. The 2D fit
  // uses both side-to-side and fore/aft spread, so turning is continuous.
  private balance(dt: number) {
    let dot = 0,
      cross = 0,
      pitch = 0,
      roll = 0,
      misses = 0,
      raised = 0;
    const center = this.center.set(0, 0, 0);
    const support = this.balancePoint.set(0, 0, 0);
    this.legs.forEach(({ anchor, state }, i) => {
      const { x, z } = rest[i];
      center.add(anchor);
      dot += x * anchor.x + z * anchor.z;
      cross += x * anchor.z - z * anchor.x;
      const miss = state === 'dangling';
      if (miss) misses++;
      if (state !== 'planted') raised++;
      else support.add(anchor);
      const h = anchor.y - (miss ? 0.68 : state === 'planted' ? 0 : 0.075);
      pitch += Math.sign(x) * h;
      roll += Math.sign(z) * h;
    });
    center.multiplyScalar(0.25);
    this.rebound *= Math.exp(-dt * 10);
    center.y += torso - 0.14 * misses - 0.012 * raised * raised + this.rebound;
    const mix = 1 - Math.exp(-dt * 13);
    this.yaw += angle(Math.atan2(cross, dot) - this.yaw) * mix;
    // Shift weight onto the remaining supports. Opposite diagonals are
    // steady together, two feet on the same side make the torso tip.
    if (raised > 0 && raised < 4) {
      support
        .multiplyScalar(1 / (4 - raised))
        .sub(center)
        .setY(0);
      center.addScaledVector(support, 0.19);
      support.applyAxisAngle(up, this.yaw);
      pitch += support.x * 0.7;
      roll += support.z * 0.7;
      // The last supporting leg starts to wobble before giving way.
      const wobble = MathUtils.smoothstep(this.onePawTime, 0.65, 2);
      roll += wobble * 0.4 * Math.sin(13 * this.onePawTime);
      pitch += wobble * 0.24 * Math.cos(13 * this.onePawTime);
    }
    if (this.park) {
      const under = this.park.heightAt(center.x, center.z);
      center.y = Math.max(center.y, under + 0.28);
    }
    this.body.lerp(center, mix);
    this.pitch += (clamp(pitch / 3.24, -0.6, 0.6) - this.pitch) * mix;
    this.roll += (clamp(roll / 2.8, -0.6, 0.6) - this.roll) * mix;
    // One miss can be rescued. Taking the weight off its diagonal
    // partners for too long, two lost footholds, or splits cause a fall.
    const splits = this.legs.some(
      ({ anchor }, i) =>
        this.ideal.copy(rest[i]).applyAxisAngle(up, -this.yaw).add(center).setY(anchor.y).distanceTo(anchor) >
        1.27,
    );
    const overGap = !this.park && !heightAt(center.x, center.z);
    const tipping = raised >= 3 || (raised === 2 && support.length() > 0.76);
    if (misses > 1 || splits || (misses && raised >= 3) || (overGap && tipping)) {
      this.unstable += dt;
      if (this.unstable > (misses > 1 ? 0.13 : overGap ? 0.95 : 0.55)) this.slip();
    } else this.unstable = 0;
  }

  private courseLanding() {
    // Trace backwards to a lower stretch that fits a whole stance. Feet
    // can come to rest on different boards, including the dip in the bridge.
    let x = Math.max(-0.45, this.body.x - 2.1);
    const level = Math.max(...this.legs.map((l) => l.anchor.y));
    let end: Vector3[];
    for (;;) {
      const near = course.reduce((a, b) => (Math.abs(a.x - x) < Math.abs(b.x - x) ? a : b));
      end = rest.map((r) => new Vector3(x + r.x, heightAt(x + r.x, near.z + r.z), near.z + r.z));
      if (x <= 0 || end.every((p) => p.y && p.y <= level - 0.13)) break;
      x -= 0.05;
    }
    return end;
  }

  // In the park there is no "backwards". Look for a stable stance near
  // the actual impact, favouring the side and elevation of the missed feet.
  private parkLanding(park: Hillside) {
    const lost = this.legs.filter((l) => l.state === 'dangling');
    const impact = lost.length
      ? lost.reduce((p, l) => p.add(l.pos), new Vector3()).divideScalar(lost.length)
      : this.body;
    const target = lost.length ? Math.min(...lost.map((l) => l.floor)) : park.heightAt(impact.x, impact.z);
    const offsets = rest.map((r) => r.clone().applyAxisAngle(up, -this.yaw));
    let best = Infinity,
      end = this.legs.map((l) => l.anchor.clone());
    for (let ring = 0; ring <= 12; ring++) {
      const distance = ring * 0.24;
      if (distance > best) break;
      for (let n = 0; n < (ring ? 16 : 1); n++) {
        const x = impact.x + distance * Math.cos((n * Math.PI) / 8),
          z = impact.z + distance * Math.sin((n * Math.PI) / 8);
        let high = 0,
          low = Infinity;
        for (const p of offsets) {
          if (!park.inside(x + p.x, z + p.z) || park.muddy(x + p.x, z + p.z)) {
            high = Infinity;
            break;
          }
          const h = park.heightAt(x + p.x, z + p.z);
          high = Math.max(high, h);
          low = Math.min(low, h);
        }
        const middle = park.heightAt(x, z);
        if (!Number.isFinite(high) || high - low > 0.52 || middle > high + 0.12) continue;
        const score = distance + 3 * Math.abs(high - target) + Math.abs(middle - target);
        if (score >= best) continue;
        best = score;
        end = offsets.map((p) => new Vector3(x + p.x, park.heightAt(x + p.x, z + p.z), z + p.z));
      }
    }
    return end;
  }

  // One paw touching mud loses purchase for the team. Keep the heading
  // and skid back to the terrace with all four paws clear of the slope.
  private slide(park: Hillside) {
    const offsets = rest.map((r) => r.clone().applyAxisAngle(up, -this.yaw));
    const dry = park.hill.start - Math.max(...offsets.map((r) => r.x)) - 0.17;
    const x = Math.min(this.body.x, dry);
    const z = clamp(this.body.z, park.hill.z - 0.64, park.hill.z + 0.64);
    const end = offsets.map((r) => new Vector3(x + r.x, park.heightAt(x + r.x, z + r.z), z + r.z));
    const duration = 0.54 + 0.46 * Math.sqrt(Math.max(0, this.body.x - x));
    this.slip(end, { slideTime: duration });
  }

  private slip(
    end = this.park ? this.parkLanding(this.park) : this.courseLanding(),
    motion: { slideTime?: number; dropFrom?: Vector3 } = {},
  ) {
    this.onePawTime = 0;
    this.slips++;
    this.fall = {
      age: 0,
      start: this.feet.map((v) => v.clone()),
      end,
      yaw: this.yaw,
      turn: this.roll > 0 ? -1 : 1,
      ...motion,
    };
    this.cue(motion.slideTime ? 'skid' : 'slip', -1);
  }

  private tumble(dt: number, fall: NonNullable<Walk['fall']>) {
    fall.age += dt;
    const t = Math.min(1, fall.age / (fall.slideTime ?? 0.87)),
      u = fall.slideTime ? t ** 3 * (4 - 3 * t) : t * t * (3 - 2 * t);
    const bump = Math.sin(Math.PI * t);
    const impact = Math.min(1, t * 3.8) ** 2;
    const sprawl = impact * (1 - MathUtils.smoothstep(t, 0.42, 1));
    this.body.set(0, 0, 0);
    this.legs.forEach((l, i) => {
      l.pos.lerpVectors(fall.start[i], fall.end[i], fall.dropFrom ? impact : u);
      if (fall.dropFrom) {
        const outward = Math.sign(rest[i].z) * 0.18 * sprawl;
        l.pos.x -= outward * Math.sin(fall.yaw);
        l.pos.z += outward * Math.cos(fall.yaw);
      } else if (fall.slideTime) {
        // Paws scrabble across the slope and skim over the stones.
        l.pos.z += bump * 0.1 * Math.sin(i * 3 + t * 22);
        l.pos.y = Math.max(l.floor, l.pos.y + bump * 0.08);
      } else l.pos.y += bump * (0.26 + 0.13 * Math.sin(i * 3 + t * 10));
      this.body.add(fall.dropFrom ? fall.end[i] : l.pos);
      if (t === 1) {
        l.pos.copy(fall.end[i]);
        l.pos.y = l.floor;
        l.anchor.copy(l.pos);
        l.blocked = false;
        l.state = 'planted';
      }
    });
    this.body.multiplyScalar(0.25);
    this.body.y += torso - (fall.dropFrom ? 0 : 0.21 * bump);
    this.yaw = this.park || fall.dropFrom ? fall.yaw : fall.yaw + angle(-fall.yaw) * u;
    if (fall.dropFrom) {
      this.body.lerp(fall.dropFrom, 1 - impact);
      this.body.y -= 0.26 * sprawl;
      if (this.park) {
        this.body.y = Math.max(this.body.y, this.park.heightAt(this.body.x, this.body.z) + 0.26);
      }
      this.pitch = -0.12 * sprawl;
      this.roll = fall.turn * 0.46 * sprawl;
    } else if (fall.slideTime) {
      this.pitch = bump * (0.33 * Math.cos(fall.yaw) + 0.07 * Math.sin(t * 16));
      this.roll = bump * (-0.33 * Math.sin(fall.yaw) + 0.15 * Math.sin(t * 20));
    } else {
      this.pitch = -0.48 * Math.sin(t * 2 * Math.PI);
      this.roll = fall.turn * bump * 0.76;
    }
    if (t === 1) {
      this.unstable = 0;
      this.fall = undefined;
      this.rebound = -0.12;
      this.cue('plant', -1);
    }
  }

  private sniff(park: Hillside) {
    // Three paws brace the dog. Check the nose in the horizontal plane
    // and the supporting forepaws in height, so treats can't be eaten
    // through the side of the table or from beneath the play tower.
    if (this.legs.filter((l) => l.state === 'planted').length < 3) return;
    const x = this.body.x + 1.11 * Math.cos(this.yaw),
      z = this.body.z + 1.11 * Math.sin(this.yaw);
    park.treats.forEach((treat, i) => {
      if (this.found.has(i) || Math.hypot(x - treat.x, z - treat.z) > 0.75) return;
      if (
        !this.legs.some(
          (l, k) =>
            k % 2 &&
            l.state === 'planted' &&
            park.supports(treat.ride, l.anchor) &&
            Math.abs(l.anchor.y - treat.y) < 0.3,
        )
      )
        return;
      this.found.add(i);
      this.cue('biscuit', i);
    });
  }

  update(dt: number) {
    this.time += dt;
    if (this.park?.update(dt, this.fall ? [] : this.legs)) this.cue('bump', -1);
    if (this.fall) return this.tumble(dt, this.fall);
    if (this.balanceMode && !this.won) {
      this.checkBalance(dt);
      if (this.fall) return;
    } else this.onePawTime = 0;
    for (let i = 0; i < this.legs.length; i++) {
      this.footstep(this.legs[i], i, dt);
      if (this.fall) return;
    }
    this.balance(dt);
    if (this.won || this.fall) return;
    if (this.park) this.sniff(this.park);
    const complete = this.park
      ? this.found.size === this.park.treats.length
      : this.legs.every((l) => l.state === 'planted' && platform(l.pos.x, l.pos.z)?.kind === 'finish');
    if (complete) {
      this.won = true;
      this.cue('finish', -1);
    }
  }
}
