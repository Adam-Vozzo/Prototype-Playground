import type { Cue } from './sound';
import {
  sectors,
  galleries,
  block,
  slide,
  keepOnGlass,
  rimPoint,
  walkerClearance,
  pickupReach,
  halfPane,
  type Wall,
  type Site,
} from './world';
export type Point = { x: number; y: number };
type Enemy = Point & {
  hp: number;
  max: number;
  kind: 'wing' | 'manta' | 'boss';
  age: number;
  flash: number;
  heavy: boolean;
};
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

export const breachRadius = 83,
  breachTime = 1.75;
export class Game {
  h = 800;
  seed = Math.floor(Math.random() * 4294967296);
  claimed = new Set<string>();
  relays = 0;
  notice = '';
  noticeTime = 0;
  sites: Site[] = [];
  walls: Wall[] = [];
  get reward() {
    return ['Twin bolts', 'Chain hits', 'Fire rate +50%'][this.relays] ?? 'Damage +50%';
  }
  bolts: (Point & {
    dx: number;
    dy: number;
    life: number;
    color: string;
    damage: number;
    chain: boolean;
    ignore?: Enemy;
    splitAt?: number;
    spread?: number;
  })[] = [];
  sparks: (Point & { dx: number; dy: number; life: number; color: string })[] = [];
  sounds: Cue[] = [];
  kick = 0;
  shake = 0;
  cool = 0;
  freeze = 0;
  angle = 0;
  burst(p: Point, color: string, count: number, force = 1) {
    this.shake = Math.max(this.shake, force);
    for (let i = 0; i < count && this.sparks.length < 180; i++) {
      const a = Math.random() * 6.283,
        v = 60 + Math.random() * 230;
      this.sparks.push({
        x: p.x,
        y: p.y,
        dx: v * Math.cos(a),
        dy: v * Math.sin(a),
        color,
        life: 0.08 + Math.random() * 0.24,
      });
    }
  }
  fire(dt: number, aim: Point) {
    const p = this.bot;
    this.cool -= dt;
    this.kick = Math.max(0, this.kick - dt * 13);
    if (Math.hypot(aim.x, aim.y) > 0.12) {
      this.angle = Math.atan2(aim.y, aim.x);
      if (this.cool <= 0) {
        this.cool = Math.max(-dt, this.cool) + 1 / (this.relays >= 3 ? 12 : 8);
        this.kick = 1;
        this.sounds.push(this.prism > 5.5 ? 'split' : 'shot');
        this.shake = Math.max(this.shake, 1.25);
        const split = this.prism > 5.5;
        for (const off of split ? [-0.29, 0, 0.29] : [0]) {
          for (const side of this.relays ? [-1, 1] : [0]) {
            const a = this.angle + (Math.random() - 0.5) * 0.023;
            const dx = Math.cos(a),
              dy = Math.sin(a);
            this.bolts.push({
              x: p.x + dx * 16 - dy * side * 8,
              y: p.y + dy * 16 + dx * side * 8,
              dx,
              dy,
              life: 1.05,
              splitAt: split ? 46 : undefined,
              spread: off,
              damage: 5 * this.power,
              color: off < 0 ? '#ff6588' : off > 0 ? '#bb83ff' : '#00eaff',
              chain: this.relays >= 2,
            });
          }
        }
      }
    }
    const next: typeof this.bolts = [];
    for (const b of this.bolts) {
      b.life -= dt;
      if (b.life <= 0) continue;
      // Substeps keep the projectile inside even narrow cover at low frame rates.
      let travel = dt * 650,
        spent = false;
      while (travel > 0 && !spent) {
        const step = Math.min(9, travel, b.splitAt ?? Infinity);
        b.x += step * b.dx;
        b.y += step * b.dy;
        travel -= step;
        if (b.splitAt !== undefined) {
          b.splitAt -= step;
          if (b.splitAt <= 0) {
            const a = Math.atan2(b.dy, b.dx) + (b.spread ?? 0);
            b.dx = Math.cos(a);
            b.dy = Math.sin(a);
            b.splitAt = undefined;
          }
        }
        if (this.walls.some((w) => block(b, w, 3))) {
          this.burst(b, b.color, 4, 0.3);
          spent = true;
          break;
        }
        const e = this.enemies.find(
          (e) => e !== b.ignore && e.hp > 0 && distance(e, b) < (e.kind === 'boss' ? 54 : e.heavy ? 31 : 23),
        );
        if (!e) continue;
        spent = true;
        e.hp -= b.damage;
        e.flash = 0.075;
        if (e.kind === 'wing') {
          e.x += b.dx * 6;
          e.y += b.dy * 6;
        }
        this.burst(b, b.spread ? b.color : '#ffe6a2', 8, 1.8);
        this.sounds.push('hit');
        if (b.chain) {
          const other = this.enemies.find((f) => f !== e && f.hp > 0 && distance(f, b) < 230);
          if (other) {
            const d = distance(other, b) || 1;
            next.push({
              ...b,
              dx: (other.x - b.x) / d,
              dy: (other.y - b.y) / d,
              chain: false,
              color: '#ffbc46',
              life: 0.36,
              damage: b.damage * 0.75,
              ignore: e,
            });
          }
        }
      }
      if (!spent) next.push(b);
    }
    this.bolts = next;
  }
  sectorKey = '';
  get destination() {
    let best = Infinity,
      target;
    for (const site of this.sites) {
      if (site.kind !== 'relay' || this.claimed.has(site.id)) continue;
      const d = distance(site, this.bot);
      if (d < best) {
        target = site;
        best = d;
      }
    }
    return target;
  }
  explore(dt: number) {
    const p = this.bot;
    const key = Math.floor(p.x / 300) + ',' + Math.floor(p.y / 300) + ',' + this.h;
    if (key !== this.sectorKey) {
      const area = sectors(p, this.h, this.seed);
      this.sites = area.sites;
      this.walls = area.walls;
      this.sectorKey = key;
    }
    this.noticeTime -= dt;
    for (const w of this.walls) slide(p, w, 24);
    for (const site of this.sites) {
      const relay = site.kind === 'relay';
      if (relay) {
        if (
          Math.abs(site.x - p.x) > halfPane.x + pickupReach ||
          Math.abs(site.y - p.y) > halfPane.y + pickupReach
        )
          continue;
        keepOnGlass(site, p, walkerClearance);
      }
      if (this.claimed.has(site.id)) continue;
      const contact = relay ? rimPoint(site, p) : site;
      if (distance(p, contact) > (relay ? pickupReach : site.r + 16)) continue;
      if (site.kind === 'cache' && this.hp === 8) continue;
      this.claimed.add(site.id);
      this.sounds.push(site.kind === 'cache' ? 'repair' : 'reward');
      this.burst(contact, '#ffda85', 26, 3);
      this.ring(contact, '#ffef99', relay ? 65 : 135);
      this.noticeTime = 2.4;
      if (site.kind === 'cache') {
        this.hp = 8;
        this.notice = 'Fully repaired';
      } else {
        this.notice = this.reward + ' online';
        if (this.relays >= 3) this.power *= 1.5;
        this.relays++;
      }
    }
  }
  bot = { x: 300, y: 400 };
  v = { x: 0, y: 0 };
  face = { x: 0, y: -1 };
  hp = 8;
  time = 0;
  hits = 0;
  wave = 0;
  spawn = 0;
  immune = 0;
  dash = 0;
  prism = 0;
  power = 1;
  boost = 1;
  state: 'intro' | 'play' | 'pause' | 'upgrade' | 'won' | 'lost' = 'intro';
  enemies: Enemy[] = [];
  fractures: (Point & { at: number })[] = [];
  rings: (Point & { age: number; color: string; r: number })[] = [];
  constructor() {
    for (const [x, y] of [
      [123, 296],
      [453, 336],
      [362, 556],
    ])
      this.add(x, y, 'wing');
  }
  add(x: number, y: number, kind: Enemy['kind']) {
    if (kind === 'manta') {
      const center = { x, y };
      const r = breachRadius + 3;
      if (
        galleries(center, this.h, this.seed).some((w) => block(center, w, r)) ||
        this.walls.some((w) => block(center, w, r)) ||
        this.sites.some((s) => distance(center, s) < r + (s.kind === 'relay' ? 91 : s.r)) ||
        this.enemies.some((e) => e.kind === 'manta' && distance(center, e) < 2 * r)
      )
        return false;
    }
    if (kind === 'manta') this.sounds.push('rise');
    if (kind === 'boss') this.sounds.push('boss');
    const heavy = kind === 'wing' && this.time > 6 && Math.random() < 0.19;
    const hp = kind === 'boss' ? 540 : kind === 'wing' ? (heavy ? 30 : 10) + this.wave * 2 : 18;
    this.enemies.push({ x, y, kind, hp, max: hp, age: 0, heavy, flash: 0 });
    return true;
  }
  start() {
    Object.assign(this, new Game(), { h: this.h, bot: { x: 300, y: 400 }, state: 'play' });
    this.explore(0);
    for (let i = 0; i < 5; i++)
      this.add(300 + Math.cos(i * 1.257) * 265, 400 + Math.sin(i * 1.257) * 265, 'wing');
  }
  ring(p: Point, color: string, r: number) {
    this.rings.push({ ...p, color, r, age: 0 });
  }
  ability(gun: boolean) {
    if (this.state !== 'play') return;
    if (gun) {
      if (this.prism <= 0) {
        this.prism = 9;
        this.sounds.push('refract');
      }
      return;
    }
    if (this.dash > 0) return;
    this.dash = 4;
    this.sounds.push('dash');
    this.shake = 3;
    this.immune = 0.55;
    this.ring(this.bot, '#fff', 156);
    for (const e of this.enemies) {
      const d = distance(e, this.bot) || 1;
      if (d < 156 && e.kind !== 'boss') {
        if (e.kind === 'wing') {
          e.x += ((e.x - this.bot.x) * 80) / d;
          e.y += ((e.y - this.bot.y) * 80) / d;
        }
        e.hp -= 5;
      }
    }
  }
  step(dt: number, move: Point, aim: Point) {
    if (this.state !== 'play') return;
    this.shake = Math.max(0, this.shake - dt * 32);
    this.freeze -= dt;
    if (this.freeze > 0) return;
    this.sparks = this.sparks.filter((s) => {
      const drag = Math.exp(-3.2 * dt);
      s.dx *= drag;
      s.dy *= drag;
      s.x += s.dx * dt;
      s.y += s.dy * dt;
      return (s.life -= dt) > 0;
    });
    this.time += dt;
    this.immune -= dt;
    this.spawn -= dt;
    this.dash -= dt;
    this.prism -= dt;
    const p = this.bot;
    const m = Math.hypot(move.x, move.y);
    if (m > 0.1) this.face = { x: move.x / m, y: move.y / m };
    const dashing = this.dash > 3.82;
    for (const axis of ['x', 'y'] as const) {
      this.v[axis] +=
        ((move[axis] * 155 * this.boost) / Math.max(1, m) - this.v[axis]) * (1 - Math.exp(-16 * dt));
      p[axis] += dt * (dashing ? this.face[axis] * 650 : this.v[axis]);
    }
    this.explore(dt);
    if (dashing && !this.rings.some((r) => r.r === 27 && r.age < 0.048)) this.ring(p, '#bafffa', 27);
    this.rings = this.rings.filter((r) => (r.age += dt) < 0.45);
    if (this.time >= (this.wave + 1) * 35 && this.wave < 3) {
      this.wave++;
      if (this.wave === 3) this.add(p.x, p.y - this.h * 0.23, 'boss');
      else {
        this.sounds.push('reward');
        this.state = 'upgrade';
        return;
      }
    }
    if (this.spawn <= 0 && this.enemies.length < 42) {
      this.spawn = 1.1 - this.wave * 0.14;
      for (let j = 0; j < 2 + (this.wave >= 2 ? 1 : 0); j++) {
        // Intercept a travelling team instead of leaving the entire wave behind them.
        if (Math.hypot(this.v.x, this.v.y) > 95 && Math.random() < 0.55) {
          const heading = Math.atan2(this.v.y, this.v.x) + (Math.random() - 0.5) * 0.74;
          const x = Math.cos(heading),
            y = Math.sin(heading);
          const radius = Math.min(318 / Math.abs(x), (this.h * 0.51) / Math.abs(y));
          this.add(p.x + radius * x, p.y + radius * y, 'wing');
        } else if (this.time > 9 && Math.random() < 0.085 && this.add(p.x, p.y, 'manta')) continue;
        else {
          const side = Math.random() < 0.5;
          this.add(
            p.x + (side ? (Math.random() < 0.5 ? -312 : 312) : Math.random() * 540 - 270),
            p.y +
              (side ? (Math.random() - 0.5) * this.h * 0.75 : (Math.random() < 0.5 ? -1 : 1) * this.h * 0.5),
            'wing',
          );
        }
      }
    }
    this.fire(dt, aim);
    let ambush: Enemy | undefined;
    // Drones fly over partitions. Separate nearby wings to keep silhouettes readable.
    for (let i = 0; i < this.enemies.length; i++) {
      const a = this.enemies[i];
      if (a.kind !== 'wing') continue;
      for (let j = 0; j < i; j++) {
        const b = this.enemies[j];
        if (b.kind !== 'wing') continue;
        const d = distance(a, b);
        if (d < 39 && d > 0.01) {
          const push = ((39 - d) * Math.min(0.5, dt * 8)) / d;
          const dx = (a.x - b.x) * push,
            dy = (a.y - b.y) * push;
          a.x += dx;
          a.y += dy;
          b.x -= dx;
          b.y -= dy;
        }
      }
    }
    this.enemies = this.enemies.filter((e) => {
      const before = e.age;
      e.age += dt;
      e.flash -= dt;
      const boss = e.kind === 'boss',
        manta = e.kind === 'manta';
      if (e.hp <= 0) {
        this.hits++;
        this.burst(e, '#ff9a42', 17, 4);
        this.sounds.push('kill');
        this.freeze = 0.036;

        if (boss) {
          this.state = 'won';
          this.sounds.push('won');
        } else if (this.hits % 30 === 0) this.hp = Math.min(8, this.hp + 1);
        return false;
      }
      const d = distance(e, p) || 1;
      if (!boss && d > this.h * 0.65 + 370) return false;
      if (boss && Math.floor(e.age / 4) > Math.floor(before / 4)) {
        ambush = e;
      }
      const speed = boss
        ? Math.max(32, (d - 155) * 2)
        : manta
          ? 0
          : (e.heavy ? 48 : 65) + this.wave * 9 + 8 * Math.sin(e.age * 3);
      e.x += (dt * speed * (p.x - e.x)) / d;
      e.y += (dt * speed * (p.y - e.y)) / d;
      if (manta) {
        if (e.age < breachTime) return true;
        this.fractures.push({ x: e.x, y: e.y, at: this.time });
        this.burst(e, '#adfaff', 24, 3);
        this.sounds.push('breach');
      }
      if (d < (boss ? 76 : manta ? breachRadius : 38) && this.immune <= 0) {
        this.hp = Math.max(0, this.hp - (boss || e.heavy ? 2 : 1));
        this.shake = 7;
        this.sounds.push('hurt');
        this.immune = 0.95;
        if (!manta) this.ring(p, '#ff493a', 100);
        if (this.hp <= 0) {
          this.state = 'lost';
          this.sounds.push('lost');
        }
        if (!boss) return false;
      }
      return !manta;
    });
    if (ambush && this.add(p.x, p.y, 'manta')) this.ring(ambush, '#ff7652', 150);
  }
}
