import { Orbit, radius } from './orbit.ts';
import { dreams } from './dreams.ts';

// World units, seconds, +z facing the starting camera. Run at 60 Hz.
type Point = { x: number; z: number };
type Body = Point & { vx: number; vz: number };
export const releaseTime = 0.11;
type Flight = {
  from: Point & { y: number };
  via: Point;
  side: number;
  to: Point;
  t: number;
  duration: number;
};
export type Fuzzy = Body & {
  y: number;
  state: 'wild' | 'following' | 'flying' | 'tuned';
  stolen: boolean;
  flight: Flight | null;
  phase: number;
  orbit: number;
  heading: number;
  speed: number;
  rethink: number;
  scatter: number;
  loyalty: number;
  hop: number;
};

const count = 300;
const edge = 27;
const tau = Math.PI * 2;
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);

function confine(a: Body, width?: number) {
  if (width) {
    if (Math.abs(a.x) > width) {
      a.x = Math.sign(a.x) * width;
      a.vx *= -0.23;
    }
    if (Math.abs(a.z) > edge) {
      a.z = Math.sign(a.z) * edge;
      a.vz *= -0.23;
    }
    return;
  }
  const d = Math.hypot(a.x, a.z);
  if (d < edge - 2) return;
  const x = a.x / d,
    z = a.z / d;
  const force = Math.max(0, a.vx * x + a.vz * z) * Math.min(1, (d - edge + 2) * 0.5);
  a.vx -= x * force;
  a.vz -= z * force;
  if (d > edge) {
    a.x = x * edge;
    a.z = z * edge;
  }
}

function keepClear(a: Point, b: Point, radius: number) {
  const dx = a.x - b.x,
    dz = a.z - b.z;
  const d = Math.hypot(dx, dz);
  if (d >= radius) return;
  a.x = b.x + (d ? dx / d : 0) * radius;
  a.z = b.z + (d ? dz / d : 1) * radius;
}

export class Flock {
  readonly dream: number;
  readonly width?: number;
  readonly orbit?: Orbit;
  station = 0;
  switched = -10;
  side = 0;
  get rush() {
    return this.dream === 5 && Math.abs(Math.abs(this.player.x) - 4.5) < 1.4;
  }
  get changing() {
    return this.time - this.switched < 1.6;
  }
  readonly goal: number;
  readonly fuzzies: Fuzzy[] = [];
  player = { x: 0, z: 10, vx: 0, vz: 0, angle: Math.PI };
  tv = { x: 0, z: -9 };
  rival: Body | null = null;
  echo: Point | null = null;
  time = 0;
  following = 12;
  tuned = 0;
  thrown = 0;
  // Separate strokes let one wing finish its follow-through during a volley.
  readonly castAt = [-Infinity, -Infinity];
  recruited = 0;
  stolen = 0;
  radius = 0;
  panic: number;
  get won() {
    return this.tuned >= this.goal;
  }
  get inRange() {
    return !this.changing && distance(this.player, this.tv) <= (this.orbit ? 7 : this.width ? 9 : 13);
  }

  private seed: number;
  private cooldown = 0;
  private pending = 0;
  private holding = false;
  private inTransit = 0;
  private heads = new Int16Array(64 * 64);
  private next = new Int16Array(count);

  private random() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0;
    return this.seed / 4294967296;
  }

  constructor(dream: number) {
    this.dream = dream;
    const level = dreams[dream];
    this.width = level.width;
    if (dream === 7) {
      this.orbit = new Orbit();
      this.player.z = 0;
    }
    this.goal = level.goal;
    const first = level.stations?.[0];
    if (first) {
      this.tv.x = first[1];
      this.tv.z = first[2];
    }
    this.seed = 577 + 83 * dream;
    if (this.orbit) this.orbit.station(1.13, this.tv);
    this.panic = this.width || this.orbit ? 10 : 8 - dream;
    if (dream === 2 || dream === 8) this.rival = { x: -8, z: 0, vx: 0, vz: 0 };

    // Leave a loose procession down the middle and pockets on both flanks.
    const camps = [
      [-6, 8],
      [6, 10],
      [1, 3],
      [-8, -4],
      [9, -6],
      [-15, 1],
      [15, 2],
    ];
    for (let i = 0; i < count; i++) {
      const joined = i < this.following;
      const camp = camps[i % camps.length];
      let x: number, z: number;
      do {
        const angle = this.random() * tau;
        const r = Math.sqrt(this.random());
        const clustered = i < (this.width ? 112 : 172);
        const span = joined ? 1.5 + 1.5 * r : (clustered ? 4.4 : 25) * r;
        x = (joined || !clustered ? 0 : camp[0]) + Math.cos(angle) * span;
        z = (joined ? 10 : clustered ? camp[1] : 0) + Math.sin(angle) * span;
        if (this.orbit) {
          const dist = joined ? span : radius * Math.acos(this.random() * 2 - 1);
          x = dist * Math.cos(angle);
          z = dist * Math.sin(angle);
        }
        if (this.width && !joined) {
          if (clustered) x *= Math.min(this.width / 20, 1);
          else {
            x = (this.random() * 2 - 1) * (this.width - 0.5);
            z = this.random() * 52 - 26;
          }
        }
      } while (
        Math.hypot(x, z - this.player.z) < 1.45 ||
        this.fuzzies.some((t) => Math.hypot(t.x - x, t.z - z) < 0.66)
      );
      this.fuzzies.push({
        x,
        z,
        y: 0,
        vx: 0,
        vz: 0,
        state: joined ? 'following' : 'wild',
        stolen: false,
        flight: null,
        phase: this.random() * tau,
        orbit: Math.sqrt(this.random()),
        heading: this.random() * tau,
        speed: 1 + 2 * this.random(),
        rethink: this.random(),
        scatter: 0,
        loyalty: 6 + 9 * this.random(),
        hop: 0,
      });
    }
  }

  private move(dt: number, dx: number, dz: number, coastMs: number) {
    const p = this.player,
      t = this.time;
    const speed = (this.rush ? 11.6 : 7.8) / Math.max(1, Math.hypot(dx, dz));
    // A little more travel on release, but full grip when steering or reversing.
    const grip = 1 - Math.exp(-dt * (dx || dz ? 15 : 1000 / coastMs));
    p.vx += (dx * speed - p.vx) * grip;
    p.vz += (dz * speed - p.vz) * grip;
    if (dx || dz) {
      const turn = Math.atan2(dx, dz) - p.angle;
      p.angle += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-dt * 23));
    }
    p.x += p.vx * dt;
    p.z += p.vz * dt;
    confine(p, this.width);
    if (this.dream === 3 && !this.side && Math.abs(p.x) > 2 && this.station === 0) this.side = Math.sign(p.x);
    const stops = dreams[this.dream].stations;
    if (stops) {
      const next = stops[this.station + 1];
      if (next && this.tuned >= next[0]) {
        this.station++;
        this.switched = t;
      }
      const [at, x, z] = stops[this.station];
      const [, fromX, fromZ] = stops[Math.max(0, this.station - 1)];
      const u = Math.min(1, (t - this.switched) / 1.6);
      const ease = u * u * (3 - 2 * u);
      // The clerk moves the filing window away from the side you picked.
      const flip = this.dream === 3 && this.side === -1 ? -1 : 1;
      this.tv.x = (fromX + (x - fromX) * ease) * flip;
      this.tv.z = fromZ + (z - fromZ) * ease;
      if (this.dream === 4) this.tv.x += 3 * Math.sin(t * 0.87);
      if (this.dream === 5) this.tv.x += 3.6 * Math.sin(t + at);
      if (this.dream === 8) this.tv.x += 4.2 * Math.sin(t * 0.76 + at);
      if (this.orbit) this.orbit.station(1.13 + 2.16 * (this.station - 1 + ease), this.tv);
    }
    if (this.dream === 1) {
      this.tv.x = Math.sin(t * 0.34) * 13;
      this.tv.z = -4 - Math.cos(t * 0.54) * 5;
    }
    keepClear(p, this.tv, 2.8);
    if (this.orbit) {
      const globe = this.orbit;
      globe.travel(p.x, p.z);
      p.x = p.z = 0;
      globe.carry(this.tv);
      if (this.echo) globe.carry(this.echo);
      for (const f of this.fuzzies) {
        if (f.state === 'tuned') continue;
        globe.carry(f);
        if (f.flight) {
          globe.carry(f.flight.from);
          globe.carry(f.flight.via);
          if (f.flight.to !== this.tv) globe.carry(f.flight.to);
        }
      }
    }
    const r = this.rival;
    if (r) {
      // Trio lunges through the crowd and retreats with its catch.
      const reach = 5 + 4.5 * Math.cos(t * 1.3);
      const x = p.x + Math.cos(t * 0.68) * reach - r.x;
      const z = p.z + Math.sin(t * 0.68) * reach - r.z;
      const pull = Math.min(3, 8 / Math.hypot(x, z));
      r.vx += (x * pull - r.vx) * dt * 9;
      r.vz += (z * pull - r.vz) * dt * 9;
      r.x += r.vx * dt;
      r.z += r.vz * dt;
      keepClear(r, p, 1.5);
      confine(r, this.width);
    }
  }

  private launch(fuzzy: Fuzzy) {
    const p = this.player;
    const to = this.inRange ? this.tv : { x: p.x + Math.sin(p.angle) * 8, z: p.z + Math.cos(p.angle) * 8 };
    if (to === this.tv) this.inTransit++;
    else {
      const limit = this.width
        ? Math.max(1, Math.abs(to.x) / this.width, Math.abs(to.z) / edge)
        : Math.max(1, Math.hypot(to.x, to.z) / (edge - 0.5));
      to.x /= limit;
      to.z /= limit;
    }
    const wing = (this.thrown + 1) % 2;
    this.castAt[wing] = this.time;
    fuzzy.flight = {
      from: { x: fuzzy.x, y: fuzzy.y, z: fuzzy.z },
      via: { x: p.x, z: p.z },
      side: wing ? 1 : -1,
      to,
      t: 0,
      duration: (this.orbit ? 0.77 : this.dream === 4 ? 0.68 : 0.46) + distance(p, to) * 0.025,
    };
    fuzzy.state = 'flying';
    this.thrown++;
    this.following--;
    this.cooldown = 0.16;
    this.pending = 0;
  }

  private fly(a: Fuzzy, f: Flight, dt: number) {
    f.t += dt;
    const lift = Math.min(1, f.t / releaseTime);
    const u = Math.min(1, Math.max(0, (f.t - releaseTime) / f.duration));
    const target = f.to === this.tv;
    // Catch at the outer hem, then sweep up and forward with the casting
    // wing. Freeze the release point even if Velvet turns mid-flight.
    if (f.t - dt < releaseTime) {
      const p = this.player,
        cos = Math.cos(p.angle),
        sin = Math.sin(p.angle);
      const arc = Math.max(0, lift * 2 - 1);
      const across = f.side * (0.87 + 0.23 * Math.sin(arc * Math.PI * 0.7));
      const ahead = -0.35 + 0.87 * arc;
      f.via.x = p.x + cos * across + sin * ahead;
      f.via.z = p.z - sin * across + cos * ahead;
    }
    const gather = 1 - (1 - lift) ** 3;
    const x = f.from.x + (f.via.x - f.from.x) * gather + (f.to.x - f.via.x) * u;
    const z = f.from.z + (f.via.z - f.from.z) * gather + (f.to.z - f.via.z) * u;
    a.vx = (x - a.x) / dt;
    a.vz = (z - a.z) / dt;
    a.x = x;
    a.z = z;
    a.y =
      f.from.y * (1 - lift) +
      1.4 * lift * lift * (1 - u) +
      (target ? 3.5 * u : 0) +
      (this.dream === 4 ? 16 : 11) * u * (1 - u);
    if (u < 1) return;
    a.flight = null;
    a.vx = a.vz = 0;
    if (target) {
      this.inTransit--;
      this.tuned++;
      a.state = 'tuned';
    } else {
      // Thrown out of range, a fuzzy whistles back where it lands.
      this.echo = f.to;
      a.state = 'wild';
    }
  }

  private run(a: Fuzzy, dt: number, mutiny: boolean, echo: Point | null, lastRadius: number) {
    const p = this.player,
      r = this.rival;
    const d = distance(a, p);
    a.rethink -= dt;
    a.scatter -= dt;
    a.loyalty -= dt;
    if (mutiny && this.random() < 0.55) {
      a.state = 'wild';
      a.stolen = false;
      a.scatter = 0.65 + this.random() * 0.6;
      a.heading = Math.atan2(a.x - p.x, a.z - p.z) + this.random() - 0.5;
    } else if (a.scatter <= 0) {
      const heard = d <= this.radius;
      const answer = echo && distance(a, echo) < 3.5;
      // A fresh wave wrests back strays even from under Trio's nose.
      // Holding a note maintains the procession but won't repel another raid.
      const wave = heard && d > lastRadius;
      if (r && distance(a, r) < 3 && a.loyalty < 8 && !wave && !answer) {
        a.stolen = true;
        a.state = 'wild';
        a.loyalty = 1;
      } else if (heard || answer) {
        if (a.state === 'wild') {
          this.recruited++;
          a.hop = 0.32;
        }
        a.state = 'following';
        a.stolen = false;
        a.loyalty = wave || answer ? 9 + a.orbit : Math.max(a.loyalty, 5 + 2 * a.orbit);
      } else if (a.loyalty <= 0 || d > 15) {
        a.state = 'wild';
      }
    }

    let vx, vz;
    if (a.state === 'following' || a.stolen) {
      const leader = a.stolen && r ? r : p;
      const angle = a.phase + this.time * (0.35 + a.orbit * 0.21);
      const radius = 1.2 + a.orbit * Math.sqrt(a.stolen ? this.stolen : this.following) * 0.41;
      const x = leader.x + Math.cos(angle) * radius - leader.vx * 0.22 - a.x;
      const z = leader.z + Math.sin(angle) * radius - leader.vz * 0.22 - a.z;
      const pull = Math.min(4, ((this.rush ? 13 : 9) + a.speed) / Math.hypot(x, z));
      vx = x * pull;
      vz = z * pull;
      a.hop = Math.max(0, a.hop - dt);
      const jump = 22 * a.hop * (0.32 - a.hop);
      a.y = this.panic < 1.6 ? 0.42 * Math.abs(Math.sin(this.panic * 10)) : jump;
    } else {
      if (a.scatter <= 0 && a.rethink <= 0) {
        a.heading += this.random() * 5 - 2.5;
        if (Math.hypot(a.x, a.z) > 22) a.heading = Math.atan2(-a.x, -a.z) + this.random() * 2 - 1;
        a.speed = this.random() < 0.18 ? 0 : 0.7 + 3.7 * this.random();
        a.rethink = 0.25 + this.random() * 1.4;
      }
      const angle = a.heading + 0.5 * Math.sin(this.time * 7 + a.phase);
      const speed = a.scatter > 0 ? 10 : this.dream === 6 && a.orbit > 0.55 ? 0 : a.speed;
      if (this.width && (Math.abs(a.x) > this.width - 1 || Math.abs(a.z) > 26))
        a.heading = Math.atan2(-a.x, -a.z);
      vx = Math.sin(angle) * speed;
      vz = Math.cos(angle) * speed;
      a.y = a.scatter > 0 ? 0.62 * Math.abs(Math.sin(a.scatter * 8)) : 0;
    }
    a.vx += (vx - a.vx) * dt * 10;
    a.vz += (vz - a.vz) * dt * 10;
    a.x += a.vx * dt;
    a.z += a.vz * dt;
  }

  // One-unit bins. Visit each close pair only once, without per-frame lists.
  private separate(a: Fuzzy, i: number) {
    const cell = Math.floor(a.x + 32) + 64 * Math.floor(a.z + 32);
    for (let row = cell - 64; row <= cell + 64; row += 64) {
      for (let b = row - 1; b <= row + 1; b++) {
        for (let j = this.heads[b]; j !== -1; j = this.next[j]) {
          const other = this.fuzzies[j];
          const dx = a.x - other.x,
            dz = a.z - other.z;
          const d = dx * dx + dz * dz;
          if (d >= 0.62 * 0.62) continue;
          const push = 0.45 * (0.62 / Math.sqrt(d || 0.001) - 1);
          a.x += dx * push;
          a.z += dz * push;
          other.x -= dx * push;
          other.z -= dz * push;
        }
      }
    }
    this.next[i] = this.heads[cell];
    this.heads[cell] = i;
  }

  step(dt: number, dx: number, dz: number, call: boolean, fling: boolean, coastMs = 118) {
    if (this.won) return;
    this.time += dt;
    this.move(dt, dx, dz, coastMs);
    const reachLimit = fling ? 3 : this.dream === 6 ? 10 : 7;
    const lastRadius = this.radius;
    this.radius = call ? Math.min(reachLimit, Math.max(1, this.radius) + dt * 8) : 0;
    this.panic -= dt;
    const mutiny = this.panic <= 0;
    if (mutiny) this.panic = 12 + 5 * this.random() - Math.min(this.dream, 2) * 2;
    this.pending = fling && !this.holding ? 0.12 : this.pending - dt;
    this.holding = fling;
    this.cooldown -= dt;
    const previous = this.echo;
    for (const a of this.fuzzies) if (a.flight) this.fly(a, a.flight, dt);
    const echo = this.echo !== previous ? this.echo : null;

    this.heads.fill(-1);
    let following = 0,
      stolen = 0;
    let nearest: Fuzzy | null = null,
      reach = 7.5;
    for (let i = 0; i < this.fuzzies.length; i++) {
      const a = this.fuzzies[i];
      if (a.state === 'tuned' || a.state === 'flying') continue;
      this.run(a, dt, mutiny, echo, lastRadius);
      this.separate(a, i);
      if (a.stolen) stolen++;
      if (a.state === 'following') {
        following++;
        const d = distance(a, this.player);
        if (d < reach) {
          nearest = a;
          reach = d;
        }
      }
    }
    for (const a of this.fuzzies) {
      if (a.state === 'tuned' || a.state === 'flying') continue;
      keepClear(a, this.player, 1.16);
      confine(a, this.width);
    }
    this.following = following;
    this.stolen = stolen;
    if (
      (fling || this.pending > 0) &&
      this.cooldown <= 0 &&
      nearest &&
      this.tuned + this.inTransit < (dreams[this.dream].stations?.[this.station + 1]?.[0] ?? this.goal)
    ) {
      this.launch(nearest);
    }
  }
}
