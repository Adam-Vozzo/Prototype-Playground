import { Experience } from './experience';
import { Routes } from './routes';
import { mutations, type Mutation, choices, type Upgrade, type Role } from './upgrades';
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
  kind: 'wing' | 'manta' | 'boss' | 'sniper' | 'dart' | 'roller' | 'warden' | 'weaver';
  escort?: { lead: Enemy; side: number };
  field?: Point & { age: number };
  vx: number;
  vy: number;
  roll: number;
  heading: number;
  wind: number;
  rush: number;
  cool: number;
  pattern: number;
  turn: number;
  age: number;
  flash: number;
  heavy: boolean;
};
const bosses = [
  { name: 'Curator', light: '#ffac28', order: [1, 0, 2, 3] },
  { name: 'Harrier', light: '#ff2540', order: [0, 1, 0, 2, 0, 3] },
  { name: 'Eclipse', light: '#b053ff', order: [2, 1, 2, 3] },
  { name: 'Compass', light: '#20ff87', order: [4, 0, 4, 3] },
  { name: 'Cascade', light: '#268aff', order: [5, 2, 5, 0, 3] },
];
// Shot count, angular offset, spacing and speed. Warnings draw the same lanes.
type Salvo = [number, number, number, number];
const cross: Salvo[] = Array.from({ length: 4 }, (_, i) => [3, (i * Math.PI) / 2, 0.145, 214]);
const tide: Salvo[] = [
  [7, 0, 0.32, 232],
  [8, 0, 0.32, 146],
  [7, 0, 0.32, 98],
];
export function salvos(pattern: number, type: number): Salvo[] {
  const density = Math.min(type, 2);
  const n = 12 + 4 * density;
  switch (pattern) {
    case 1:
      return [[5 + 2 * density, 0, 0.21, 184]];
    case 2:
      return [[n, 0, (2 * Math.PI) / n, 132]];
    case 4:
      return cross;
    case 5:
      return tide;
    default:
      return [];
  }
}
export const shieldUp = (e: Enemy) => e.kind === 'warden' && e.age % 4.8 < 3.1;
function deflects(e: Enemy, dx: number, dy: number) {
  return shieldUp(e) && dx * Math.cos(e.heading) + dy * Math.sin(e.heading) < -0.36;
}
export const arrivalTime = 1.6;
function targetable(e: Enemy) {
  return e.hp > 0 && e.kind !== 'manta' && (e.kind !== 'boss' || e.age >= arrivalTime);
}
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

export const breachRadius = 83,
  lockTime = 3.25,
  breachTime = lockTime + 1.05;
export class Game {
  h = 800;
  seed = Math.floor(Math.random() * 4294967296);
  claimed = new Set<string>();
  relays = 0;
  routes = new Routes();
  nextPack = 16;
  notice = '';
  noticeTime = 0;
  sites: Site[] = [];
  walls: Wall[] = [];
  cycle = 0;
  nextWave = 30;
  experience = new Experience();
  surgeTime = 0;
  get limp() {
    return Math.max(0, (4 - this.hp) / 3);
  }
  handoff: (Point & { at: number; angle: number; id: string; declined?: boolean }) | null = null;
  fishGift: { attack: Upgrade; motion: Upgrade; until: number } | null = null;
  get bossName() {
    return this.theme.name;
  }
  get bossType() {
    return this.cycle % bosses.length;
  }
  get theme() {
    return bosses[this.bossType];
  }
  get waveNumber() {
    return this.cycle * 3 + this.wave + 1;
  }
  levels: Partial<Record<Upgrade, number>> = {};
  rank(key: Upgrade) {
    return this.levels[key] ?? 0;
  }

  mutations = new Set<Mutation>();
  pact: { key: Mutation; site: Site; ready: Role | null } | null = null;
  vote(role: Role, accept: boolean) {
    const pact = this.pact;
    if (!pact || this.state !== 'upgrade') return;
    this.sounds.push('select');
    if (accept && (!pact.ready || pact.ready === role)) {
      pact.ready = pact.ready ? null : role;
      return;
    }
    const { x, y, id } = pact.site;
    this.handoff = {
      x,
      y,
      id,
      declined: !accept,
      at: this.time,
      angle: Math.atan2(y - this.bot.y, this.bot.x - x),
    };
    if (accept) {
      this.mutations.add(pact.key);
      this.sounds.push('reward');
      this.relays++;
      this.burst(this.bot, '#ffe3aa', 32, 2);
    }
    if (!accept) this.notice = 'Koi released';
    else this.notice = mutations[pact.key][0];
    this.noticeTime = 1.6;
    this.pact = null;
    this.state = 'play';
    this.immune = Math.max(this.immune, 1.2);
  }
  get dashCooldown() {
    return this.cooldownAt(this.rank('tide'));
  }
  cooldownAt(level: number) {
    // Keep a vulnerable interval even after several shield and engine upgrades.
    return (
      (1.6 + (2.4 * 0.72 ** level) / (1 + 0.8 * this.rank('jet'))) * (this.mutations.has('current') ? 0.5 : 1)
    );
  }
  get prismThreshold() {
    return 5.5 - this.rank('split') * 1.5;
  }
  get splitting() {
    return this.prism > this.prismThreshold;
  }
  core = false;
  options: Record<Role, Upgrade[]> = { attack: [], motion: [] };
  picked: Partial<Record<Role, Upgrade>> = {};
  drop: (Point & { age: number }) | null = null;
  get coreFlight() {
    if (!this.drop) return null;
    const u = Math.min(1, Math.max(0, (this.drop.age - 0.32) / 0.86)) ** 2;
    return {
      x: this.drop.x + (this.bot.x - this.drop.x) * u,
      y: this.drop.y + (this.bot.y - this.drop.y) * u,
      u,
    };
  }

  shield = 0;
  slow = 0;
  dashPulse = 0;
  nova = 0;
  pods = 0;
  trail: (Point & { life: number; stroke: number })[] = [];
  stroke = 0;
  hostile: (Point & { dx: number; dy: number; life: number })[] = [];
  offer(core = false) {
    this.core = core;
    this.options = {
      attack: choices('attack', core, this.levels),
      motion: choices('motion', core, this.levels),
    };
    this.picked = {};
    this.state = 'upgrade';
    this.sounds.push('reward');
  }
  applyPair(attack: Upgrade, motion: Upgrade) {
    for (const k of [attack, motion]) this.levels[k] = this.rank(k) + 1;

    this.boost = 1 + 0.15 * this.rank('current') + 0.48 * (1 - 0.83 ** this.rank('mend'));
    if (motion === 'mend') this.hp = Math.min(8, this.hp + 4);
  }
  deselect(role: Role, key: Upgrade): boolean {
    if (this.state !== 'upgrade' || this.pact || this.picked[role] !== key) return false;
    delete this.picked[role];
    this.sounds.push('select');
    return true;
  }
  choose(role: Role, key: Upgrade): boolean {
    if (this.state !== 'upgrade' || this.pact || this.picked[role] || !this.options[role].includes(key))
      return false;
    this.picked[role] = key;
    this.sounds.push('select');
    const { attack, motion } = this.picked;
    if (!attack || !motion) return true;
    this.applyPair(attack, motion);
    if (this.core) {
      this.cycle++;
      this.wave = 0;
      this.nextWave = this.time + 30;
      this.dash = this.prism = this.shield = 0;
      this.spawn = 0.8;
      this.trail = [];
      this.dashPulse = 0;
      this.v = { x: 0, y: 0 };
    }
    this.immune = Math.max(this.immune, 1.2);
    this.notice = this.core
      ? 'Cycle ' + (this.cycle + 1) + ' · Surge'
      : attack === 'tempo' && this.laser
        ? 'Laser online'
        : 'Systems online';
    this.noticeTime = 1.7;
    this.state = 'play';
    return true;
  }
  impact = { x: 0, y: 0, age: 1 };
  damage(amount: number, dx = -this.face.x, dy = -this.face.y) {
    if (this.immune > 0 || this.hp <= 0) return;
    if (this.rank('aegis') && this.shield <= 0) {
      this.shield = 1.5 + 6.5 / this.rank('aegis');
      this.immune = 0.7;
      this.ring(this.bot, '#a1ffed', 94);
      this.sounds.push('repair');
      return;
    }
    this.hp = Math.max(0, this.hp - amount - Number(this.mutations.has('ember')));
    const angle = dx || dy ? Math.atan2(dy, dx) : Math.atan2(-this.face.y, -this.face.x);
    const push = amount > 1 ? 22 : 15;
    this.impact = { x: Math.cos(angle) * push, y: Math.sin(angle) * push, age: 0 };
    this.shake = 7;
    this.sounds.push('hurt');
    this.immune = 0.95;
    this.ring(this.bot, '#ff493a', 100);
    if (!this.hp) {
      this.state = 'collapsing';
      this.freeze = this.immune = this.kick = this.dashPulse = 0;
      this.v = { x: 0, y: 0 };
      this.bolts = [];
      this.beams = [];
      this.trail = [];
      this.burst(this.bot, '#ffce89', 14, 3);
      this.ring(this.bot, '#9cdde0', 146);
    }
  }
  specialFire(dt: number) {
    const p = this.bot;
    const shoot = (a: number, color: string, power: number, pierce = 0) => {
      this.bolts.push({
        ...p,
        dx: Math.cos(a),
        dy: Math.sin(a),
        life: 1.05,
        color,
        damage: power * this.power,
        chain: false,
        pierce,
      });
    };
    if (this.rank('halo') && (this.nova -= dt) <= 0) {
      this.nova = 2;
      this.ring(p, '#ffda94', 148);
      for (let i = 0; i < 18; i++) shoot((i * Math.PI) / 9 + this.time, '#ffc26e', 12 * this.rank('halo'), 1);
    }
    if (this.rank('seeker') && (this.pods -= dt) <= 0) {
      const nearby = this.enemies
        .filter((e) => targetable(e) && distance(e, p) < 500)
        .sort((a, b) => distance(a, p) - distance(b, p));
      if (nearby.length) {
        this.pods = 0.42;
        for (let i = 0; i < 2; i++) {
          const e = nearby[i % nearby.length];
          shoot(
            Math.atan2(e.y - p.y, e.x - p.x) + (nearby.length === 1 ? (i - 0.5) * 0.06 : 0),
            '#be99ff',
            9 * this.rank('seeker'),
          );
        }
      }
    }
  }
  volley(e: Enemy, n: number, angle: number, spacing: number, speed: number) {
    for (let i = 0; i < n && this.hostile.length < 84; i++) {
      const a = angle + (i - (n - 1) * 0.5) * spacing;
      this.hostile.push({ x: e.x, y: e.y, dx: speed * Math.cos(a), dy: speed * Math.sin(a), life: 4 });
    }
  }
  spawnBoss() {
    // Prefer the far side of the court, with space for the wings to unfold.
    const radius = Math.min(248, this.h * 0.25);
    for (const clearance of [94, 64, 38, 0]) {
      for (let i = 0; i < 24; i++) {
        const a = (Math.ceil(i / 2) * (i % 2 ? 1 : -1) * Math.PI) / 12;
        const x = this.bot.x + Math.sin(a) * radius,
          y = this.bot.y - Math.cos(a) * radius;
        if (
          clearance &&
          (Math.abs(x - this.bot.x) > 198 ||
            this.walls.some((w) => block({ x, y }, w, clearance)) ||
            this.sites.some((s) => distance(s, { x, y }) < clearance + 90))
        )
          continue;
        this.add(x, y, 'boss');
        return;
      }
    }
  }
  bossAttack(e: Enemy, dt: number) {
    let summon = false;
    const aim = Math.atan2(this.bot.y - e.y, this.bot.x - e.x);
    const type = this.bossType;
    if (e.wind > 0) {
      e.wind -= dt;
      if (e.wind <= 0) {
        if (e.pattern === 0) {
          e.rush = 0.53;
          this.ring(e, this.theme.light, 90);
        }
        for (const [count, offset, spacing, speed] of salvos(e.pattern, type))
          this.volley(e, count, e.heading + offset, spacing, speed);
        if (e.pattern === 3) summon = true;
        e.cool = (e.hp < e.max * 0.45 ? 1.05 : 1.65) / (1 + 0.06 * this.cycle);
      }
    } else if (e.rush > 0) {
      e.rush -= dt;
      e.x += Math.cos(e.heading) * dt * 610;
      e.y += Math.sin(e.heading) * dt * 610;
    } else if ((e.cool -= dt) <= 0) {
      const order = this.theme.order;
      e.pattern = order[e.turn++ % order.length];
      e.heading = aim;
      e.wind = 0.82;
    }
    if (type === 2 && Math.floor(e.age * 4) > Math.floor((e.age - dt) * 4))
      this.volley(e, 2, e.age * 1.8, Math.PI, 118);
    return summon;
  }
  clearGlass(p: Point) {
    const r = breachRadius + 3;
    return (
      !this.floors.some((w) => block(p, w, r)) &&
      !this.walls.some((w) => block(p, w, r)) &&
      !this.sites.some((s) => distance(p, s) < r + (s.kind === 'relay' ? 92 : s.r))
    );
  }
  onTimber(p: Point) {
    return this.floors.some((f) => p.x >= f.x && p.x < f.x + f.w && p.y >= f.y && p.y < f.y + f.h);
  }
  private stalk(e: Enemy, dt: number) {
    const p = this.bot;
    const d = distance(e, p);
    if (d > 2) e.heading = Math.atan2(p.y - e.y, p.x - e.x);
    const travel = Math.min(1, (dt * (e.age < 1 ? 355 : 235)) / (d || 1));
    e.x += travel * (p.x - e.x);
    e.y += travel * (p.y - e.y);
    if (e.age >= lockTime) {
      // Stay in pursuit under timber. Only start the warning clock on glass.
      if (this.onTimber(p)) {
        e.age = lockTime - 1e-6;
        return true;
      }
      // The full clearance radius is only for spawning. If a corner or a
      // dash left the manta under cover, lock onto the walker's glass.
      if (
        this.onTimber(e) ||
        this.walls.some((w) => block(e, w, 1)) ||
        this.sites.some((s) => s.kind === 'relay' && distance(e, rimPoint(s, e)) < 1)
      ) {
        e.x = p.x;
        e.y = p.y;
      }
      this.sounds.push('rise');
    }
    return true;
  }
  floors: Wall[] = [];
  bolts: (Point & {
    dx: number;
    dy: number;
    life: number;
    color: string;
    damage: number;
    chain: boolean;
    pierce?: number;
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
  beams: (Point & { a: number; length: number; color: string; impact: boolean })[] = [];
  get laser() {
    return this.rank('tempo') >= 4;
  }
  // Intersect the full ray with cover first. Every lane uses its own origin
  // so one barrel can see around a corner while the others stay blocked.
  laserFire(dt: number) {
    const { angle, bot } = this;
    const pulse = this.cool <= 0;
    if (pulse) this.cool = 0.12;
    const cast = (side: number, off: number, color: string, piercing = false) => {
      const a = angle + off,
        dx = Math.cos(a),
        dy = Math.sin(a);
      const x = bot.x - Math.sin(angle) * side,
        y = bot.y + Math.cos(angle) * side;
      let length = 685;
      const ix = 1 / (dx || 1e-9),
        iy = 1 / (dy || 1e-9);
      for (const w of this.walls) {
        const l = (w.x - x) * ix,
          r = (w.x + w.w - x) * ix,
          top = (w.y - y) * iy,
          bottom = (w.y + w.h - y) * iy;
        const start = Math.max(0, Math.min(l, r), Math.min(top, bottom));
        if (start < length && start <= Math.min(Math.max(l, r), Math.max(top, bottom))) length = start;
      }
      const hits: { enemy: Enemy; at: number }[] = [];
      for (const enemy of this.enemies) {
        if (!targetable(enemy)) continue;
        const u = enemy.x - x,
          v = enemy.y - y;
        const along = u * dx + v * dy,
          across = u * dy - v * dx;
        const radius = enemy.kind === 'boss' ? 54 : enemy.heavy ? 31 : 23;
        if (along < 0 || across * across > radius * radius) continue;
        const at = Math.max(0, along - Math.sqrt(radius * radius - across * across));
        if (at < length) hits.push({ enemy, at });
      }
      hits.sort((a, b) => a.at - b.at);
      const damage = dt * 45 * this.power * (piercing ? this.rank('lance') : 1);
      const limit = piercing ? 4 : 1;
      for (const { enemy, at } of hits.slice(0, limit)) {
        if (deflects(enemy, dx, dy)) {
          if (pulse) this.burst({ x: x + at * dx, y: y + at * dy }, this.theme.light, 4, 0.25);
          length = at;
          break;
        }
        enemy.hp -= damage;
        if (pulse) enemy.flash = 0.045;
        this.splash(enemy, damage);
        if (!piercing && this.rank('arc') && pulse) {
          const other = this.enemies.find((f) => f !== enemy && targetable(f) && distance(f, enemy) < 230);
          if (other) {
            const d = distance(other, enemy) || 1;
            this.bolts.push({
              x: enemy.x,
              y: enemy.y,
              dx: (other.x - enemy.x) / d,
              dy: (other.y - enemy.y) / d,
              life: 0.36,
              damage: 5.4 * this.power * (0.5 + 0.25 * this.rank('arc')),
              chain: false,
              ignore: enemy,
              color: '#ffbc46',
            });
          }
        }
        if (pulse) this.burst({ x: x + dx * at, y: y + dy * at }, color, 3, 0.35);
      }
      if (hits.length >= limit) length = Math.min(length, hits[limit - 1].at);
      this.beams.push({ x, y, a, length, color, impact: length < 685 });
    };
    for (const side of this.rank('twin') === 2 ? [-12, 0, 12] : this.rank('twin') ? [-8, 8] : [0]) {
      cast(side, 0, '#31efff');
      if (this.splitting) {
        cast(side, -0.29, '#ff607c');
        cast(side, 0.29, '#b584ff');
      }
    }
    if (this.rank('lance')) for (const side of [-1, 1]) cast(side * 9, side * 0.18, '#ffb749', true);
  }
  splash(enemy: Enemy, damage: number) {
    if (!this.rank('blast')) return;
    for (const other of this.enemies)
      if (other !== enemy && targetable(other) && distance(other, enemy) < 88)
        other.hp -= 0.24 * damage * this.rank('blast');
  }
  fire(dt: number, aim: Point) {
    const p = this.bot;
    this.beams.length = 0;
    this.cool -= dt;
    this.kick = Math.max(0, this.kick - dt * 13);
    if (Math.hypot(aim.x, aim.y) > 0.12) {
      this.angle = Math.atan2(aim.y, aim.x);
      if (this.laser) this.laserFire(dt);
      else if (this.cool <= 0) {
        this.cool = Math.max(-dt, this.cool) + 1 / (4 + 0.8 * this.rank('tempo'));
        this.kick = 1;
        this.sounds.push(this.splitting ? 'split' : 'shot');
        this.shake = Math.max(this.shake, 1.25);
        const split = this.splitting;
        if (this.rank('lance'))
          for (const side of [-1, 1]) {
            const a = this.angle + side * 0.18;
            this.bolts.push({
              ...p,
              dx: Math.cos(a),
              dy: Math.sin(a),
              life: 1.05,
              color: '#ffc68c',
              damage: 5 * this.power * this.rank('lance'),
              pierce: 3,
              chain: false,
            });
          }
        for (const off of split ? [-0.29, 0, 0.29] : [0]) {
          for (const side of this.rank('twin') === 2 ? [-1, 0, 1] : this.rank('twin') ? [-1, 1] : [0]) {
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
              chain: this.rank('arc') > 0,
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
          (e) =>
            targetable(e) && e !== b.ignore && distance(e, b) < (e.kind === 'boss' ? 54 : e.heavy ? 31 : 23),
        );
        if (!e) continue;
        spent = true;
        if (deflects(e, b.dx, b.dy)) {
          this.burst(b, this.theme.light, 6, 0.35);
          this.sounds.push('hit');
          break;
        }
        e.hp -= b.damage;
        if (b.pierce) {
          b.pierce--;
          b.ignore = e;
          spent = false;
        }
        this.splash(e, b.damage);
        e.flash = 0.075;
        if (e.kind === 'wing') {
          e.x += b.dx * 6;
          e.y += b.dy * 6;
        }
        this.burst(b, b.spread ? b.color : '#ffe6a2', 8, 1.8);
        this.sounds.push('hit');
        if (b.chain) {
          const other = this.enemies.find((f) => f !== e && targetable(f) && distance(f, b) < 230);
          if (other) {
            const d = distance(other, b) || 1;
            next.push({
              ...b,
              dx: (other.x - b.x) / d,
              dy: (other.y - b.y) / d,
              chain: false,
              color: '#ffbc46',
              life: 0.36,
              damage: b.damage * (0.5 + 0.25 * this.rank('arc')),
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
      this.routes.reset(this.walls, this.sites);
      this.floors = galleries(p, this.h, this.seed);
      this.sectorKey = key;
    }
    this.noticeTime -= dt;
    if (this.fishGift && this.time >= this.fishGift.until) this.fishGift = null;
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
      if (
        relay
          ? distance(p, contact) > pickupReach
          : Math.abs(p.x - site.x) > 96 || Math.abs(p.y - site.y) > 65
      )
        continue;
      if (site.kind === 'cache' && this.hp === 8) continue;
      const available = site.black
        ? (Object.keys(mutations) as Mutation[]).filter((k) => !this.mutations.has(k))
        : [];
      this.claimed.add(site.id);
      if (site.black && available.length) {
        this.picked = {};
        this.pact = { key: available[Math.floor(Math.random() * available.length)], site, ready: null };
        this.state = 'upgrade';
        this.core = false;
        this.sounds.push('rise');
        return;
      }
      this.sounds.push(site.kind === 'cache' ? 'repair' : 'reward');
      this.burst(contact, '#ffda85', 26, 3);
      this.ring(contact, '#ffef99', relay ? 65 : 135);
      this.noticeTime = 2.4;
      if (site.kind === 'cache') {
        this.hp = 8;
        this.notice = 'Fully repaired';
      } else {
        const attack = choices('attack', false, this.levels)[0];
        const motion = choices('motion', false, this.levels)[0];
        this.applyPair(attack, motion);
        this.noticeTime = 0;
        this.handoff = {
          x: site.x,
          y: site.y,
          id: site.id,
          at: this.time,
          angle: Math.atan2(site.y - p.y, p.x - site.x),
        };
        this.fishGift = { attack, motion, until: this.time + 3.6 };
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
  spawn = 3;
  immune = 0;
  dash = 0;
  prism = 0;
  get power() {
    return (
      (1 + 0.35 * this.rank('lens')) *
      (this.mutations.has('ember') ? 1.6 : 1) *
      (this.mutations.has('current') ? 0.75 : 1)
    );
  }
  boost = 1;
  // Only visual time advances after the last hit. Survival time and scoring stop there.
  collapse = 0;
  get sceneTime() {
    return this.time + this.collapse;
  }
  state: 'intro' | 'play' | 'pause' | 'upgrade' | 'collapsing' | 'lost' = 'intro';
  enemies: Enemy[] = [];
  wake: { enemy: Enemy; at: number } | null = null;
  fractures: (Point & { at: number })[] = [];
  rings: (Point & { age: number; color: string; r: number })[] = [];
  deployWedge(x: number, y: number) {
    this.add(x, y, 'warden');
    const lead = this.enemies.at(-1)!;
    const dx = Math.cos(lead.heading),
      dy = Math.sin(lead.heading);
    for (const side of [-1, 1]) {
      this.add(x - 42 * dx - 36 * side * dy, y - 42 * dy + 36 * side * dx, 'wing');
      this.enemies.at(-1)!.escort = { lead, side };
    }
  }
  add(x: number, y: number, kind: Enemy['kind']) {
    let heading = 0;
    if (kind === 'manta') {
      if (this.enemies.some((e) => e.kind === 'manta') || !this.clearGlass({ x, y })) return false;
      heading = Math.random() * Math.PI * 2;
      x -= Math.cos(heading) * 324;
      y -= Math.sin(heading) * 324;
    }
    if (kind === 'roller' && !this.routes.clear({ x, y })) return false;
    if (kind === 'boss') this.sounds.push('boss');
    if (kind === 'warden') heading = Math.atan2(this.bot.y - y, this.bot.x - x);
    const heavy = kind === 'warden' || (kind === 'wing' && this.time > 14 && Math.random() < 0.16);
    const hp =
      kind === 'boss'
        ? 490 * (1 + this.cycle) ** 1.55
        : kind === 'roller'
          ? 5 + this.cycle * 3
          : kind === 'manta'
            ? 24
            : ((heavy ? 28 : kind === 'sniper' ? 20 : 10) + this.wave * 2) * (1 + 0.48 * this.cycle);
    this.enemies.push({
      x,
      y,
      kind,
      hp,
      max: hp,
      age: 0,
      heavy,
      flash: 0,
      vx: 0,
      vy: 0,
      roll: 0,
      heading,
      wind: 0,
      rush: 0,
      pattern: 0,
      cool: 1.25,
      turn: 0,
    });
    return true;
  }
  returnToTitle() {
    Object.assign(this, new Game(), { h: this.h });
  }
  start() {
    this.returnToTitle();
    this.state = 'play';
    this.explore(0);
  }
  ring(p: Point, color: string, r: number) {
    this.rings.push({ ...p, color, r, age: 0 });
  }
  ability(gun: boolean) {
    if (this.state !== 'play' || this.drop || this.surgeTime) return;
    if (gun) {
      if (this.prism <= 0) {
        this.prism = 9;
        this.sounds.push('refract');
      }
      return;
    }
    if (this.dash > 0) return;
    this.dash = this.dashCooldown;
    this.dashPulse = 0.6;
    if (this.rank('jet')) this.trail.push({ ...this.bot, life: 2.4, stroke: ++this.stroke });
    this.slow = this.rank('frost') * 1.6;
    this.sounds.push('dash');
    this.shake = 3;
    this.immune = Math.max(this.immune, 0.55 + 0.3 * this.rank('shell'));
    const radius = 98 + 18 * this.rank('surge');
    this.ring(this.bot, '#fff', radius);
    for (const e of this.enemies) {
      const d = distance(e, this.bot) || 1;
      if (d < radius && e.kind !== 'boss' && targetable(e)) {
        if (e.kind === 'wing') {
          e.x += ((e.x - this.bot.x) * 80) / d;
          e.y += ((e.y - this.bot.y) * 80) / d;
        }
        e.hp -= 5 + 12 * this.rank('surge');
      }
    }
  }
  step(dt: number, move: Point, aim: Point) {
    if (this.state !== 'play' && this.state !== 'collapsing') return;
    if (this.surgeTime > 0) {
      this.surgeTime = Math.max(0, this.surgeTime - dt);
      if (!this.surgeTime) this.offer();
      return;
    }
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
    if (this.state === 'collapsing') {
      const prior = this.collapse;
      this.collapse = Math.min(1.55, prior + dt);
      this.impact.age = this.collapse;
      if (this.wake && this.sceneTime - this.wake.at >= 1.05) this.wake = null;
      this.rings = this.rings.filter((r) => (r.age += dt) < 0.45);
      // Give the disabled walker room to settle, even after a boss charge.
      for (const e of this.enemies) {
        if (e.kind === 'manta') continue;
        e.flash = Math.max(0, e.flash - dt);
        const d = distance(e, this.bot);
        const push = ((e.kind === 'boss' ? 162 : 96) - d) * (1 - Math.exp(-dt * 6));
        if (push <= 0) continue;
        const a = Math.atan2(e.y - this.bot.y, e.x - this.bot.x);
        e.x += push * Math.cos(a);
        e.y += push * Math.sin(a);
        if (e.kind === 'roller') {
          this.routes.constrain(e);
          e.roll -= push / 12;
        }
      }
      if (prior < 0.51 && this.collapse >= 0.51) {
        this.burst(this.bot, '#efb171', 9, 2.1);
        this.sounds.push(this.onTimber(this.bot) ? 'wood' : 'step', 'lost');
      }
      if (this.collapse >= 1.55) this.state = 'lost';
      return;
    }
    if (this.drop) {
      if ((this.drop.age += dt) >= 1.25) {
        this.drop = null;
        this.offer(true);
      }
      return;
    }
    this.time += dt;
    if (this.wake && this.time - this.wake.at >= 1.05) this.wake = null;
    if (this.handoff && this.time - this.handoff.at >= 1.4) this.handoff = null;
    this.shield -= dt;
    this.slow -= dt;
    this.dashPulse -= dt;
    this.immune -= dt;
    this.spawn -= dt;
    this.dash -= dt;
    this.prism -= dt;
    const p = this.bot;
    const m = Math.hypot(move.x, move.y);
    if (m > 0.1) this.face = { x: move.x / m, y: move.y / m };
    const dashing = this.dashPulse > 0.42;
    // Integrate a short impulse separately from steering, before normal collision resolution.
    const kick = this.impact;
    const push = Math.exp(-kick.age * 21) * (1 - Math.exp(-dt * 21));
    kick.age = Math.min(1, kick.age + dt);
    for (const axis of ['x', 'y'] as const) {
      p[axis] += kick[axis] * push;
      this.v[axis] +=
        ((move[axis] * 155 * this.boost * (this.mutations.has('hunger') ? 0.8 : 1)) / Math.max(1, m) -
          this.v[axis]) *
        (1 - Math.exp(-16 * dt));
      p[axis] += dt * (dashing ? this.face[axis] * 650 : this.v[axis]);
    }
    this.explore(dt);
    if (this.pact) return;
    if (dashing && !this.rank('jet') && !this.rings.some((r) => r.r === 27 && r.age < 0.048))
      this.ring(p, '#bafffa', 27);
    this.rings = this.rings.filter((r) => (r.age += dt) < 0.45);
    if (this.wave < 3 && this.time + 1e-8 >= this.nextWave) {
      this.wave++;
      this.nextWave += 30;
      if (this.wave === 3) this.spawnBoss();
    }
    const gained = this.experience.update(p, dt, this.time, this.mutations.has('hunger') ? 2 : 1);
    if (gained) {
      this.sounds.push('mote');
      this.burst(p, '#94fff3', Math.min(12, 3 + gained), 0);
    }
    if (this.experience.levelUp()) {
      if (gained) this.surgeTime = 0.32;
      else this.offer();
      return;
    }
    const pressure = Math.min(1, this.time / 90);
    const cap = Math.min(42, 5 + Math.floor(pressure * 24) + this.cycle * 9);
    if (this.time >= this.nextPack && this.enemies.length + 3 <= cap) {
      const size = Math.min(cap - this.enemies.length, 3 + this.wave + this.cycle, 8);
      const sign = Math.random() < 0.5 ? -1 : 1;
      const y = p.y + (Math.random() - 0.5) * Math.min(450, this.h * 0.55);
      let deployed = 0;
      for (let k = 0; k < 24 && deployed < size; k++) {
        const dx = 332 + Math.floor(k / 4) * 38;
        if (this.add(p.x + sign * dx, y + ((k % 4) - 1.5) * 38, 'roller')) deployed++;
      }
      this.nextPack = this.time + Math.max(6, 15 - this.wave * 2 - this.cycle * 2);
      if (deployed) this.spawn = Math.max(this.spawn, 1.5);
    }
    if (this.spawn <= 0 && this.enemies.length < cap) {
      this.spawn = Math.max(0.5, 2.25 - 1.36 * pressure - this.cycle * 0.17);
      const count = Math.min(
        cap - this.enemies.length,
        1 + Number(this.time >= 28) + Number(this.time >= 70) + Number(this.cycle > 0),
      );
      for (let j = 0; j < count; j++) {
        if (this.time > 12 && Math.random() < 0.105 && this.add(p.x, p.y, 'manta')) continue;
        const intercept = Math.hypot(this.v.x, this.v.y) > 95 && Math.random() < 0.45;
        const heading = intercept
          ? Math.atan2(this.v.y, this.v.x) + (Math.random() - 0.5) * 0.84
          : Math.random() * Math.PI * 2;
        const x = Math.cos(heading),
          y = Math.sin(heading);
        const radius = Math.min(340 / Math.abs(x), (this.h * 0.5 + 40) / Math.abs(y));
        const roll = Math.random();
        // A wedge replaces three normal spawns, never exceeding the existing cap.
        if (
          this.time > 42 &&
          cap - this.enemies.length >= 3 &&
          roll > 0.78 &&
          !this.enemies.some((e) => e.kind === 'warden')
        ) {
          this.deployWedge(p.x + radius * x, p.y + radius * y);
          break;
        }
        const kind =
          this.time > 26 && roll > 0.82 && !this.enemies.some((e) => e.kind === 'weaver')
            ? 'weaver'
            : this.cycle && roll < 0.18
              ? 'sniper'
              : this.cycle && roll < 0.39
                ? 'dart'
                : 'wing';
        this.add(p.x + radius * x, p.y + radius * y, kind);
      }
    }
    this.specialFire(dt);
    this.fire(dt, aim);
    this.hostile = this.hostile.filter((b) => {
      b.x += b.dx * dt;
      b.y += b.dy * dt;
      if ((b.life -= dt) <= 0 || this.walls.some((w) => block(b, w, 4))) return false;
      if (distance(b, p) > 24) return true;
      this.damage(1, b.dx, b.dy);
      return false;
    });
    if (!this.hp) return;
    this.trail = this.trail.filter((f) => (f.life -= dt) > 0);
    if (
      dashing &&
      this.rank('jet') &&
      (!this.trail.length || distance(p, this.trail[this.trail.length - 1]) > 5)
    )
      this.trail.push({ ...p, life: 2.4, stroke: this.stroke });
    // Separate nearby drones before resolving ground contacts for the pack.
    for (let i = 0; i < this.enemies.length; i++) {
      const a = this.enemies[i];
      if (a.kind === 'boss' || a.kind === 'manta' || a.wind > 0 || a.rush > 0) continue;
      for (let j = 0; j < i; j++) {
        const b = this.enemies[j];
        if (b.kind === 'boss' || b.kind === 'manta' || b.wind > 0 || b.rush > 0) continue;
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
    if (this.enemies.some((e) => e.kind === 'roller')) this.routes.update(p, this.h);
    let summon = false;
    this.enemies = this.enemies.filter((e) => {
      if (!this.hp) return true;
      const before = e.age;
      e.age += dt;
      e.flash -= dt;
      const boss = e.kind === 'boss',
        manta = e.kind === 'manta';
      if (e.hp <= 0) {
        this.hits++;
        if (!boss && !manta && this.experience.drops()) {
          const point = { x: e.x, y: e.y };
          for (const wall of this.walls) slide(point, wall, 10);
          for (const s of this.sites) if (s.kind === 'relay') keepOnGlass(s, point, 12);
          const worth = e.heavy ? 2 : 1;
          this.experience.drop(point, worth, this.time);
        }
        this.burst(e, this.theme.light, 17, 4);
        this.sounds.push('kill');
        this.freeze = boss ? 0.09 : 0.025;

        if (boss) {
          this.drop = { x: e.x, y: e.y, age: 0 };
          this.immune = 2;
          this.noticeTime = 0;
          this.sounds.push('won');
        } else if (this.hp > 0 && this.hits % (30 + 60 * this.cycle) === 0)
          this.hp = Math.min(8, this.hp + 1);
        return false;
      }
      const d = distance(e, p) || 1;
      if (!boss && !manta && d > this.h * 0.65 + 370) return false;
      if (boss && before < arrivalTime) {
        if (e.age >= arrivalTime) {
          this.ring(e, this.theme.light, 162);
          this.burst(e, this.theme.light, 36, 4);
          this.sounds.push('breach');
        }
        return true;
      }
      if (boss) summon = this.bossAttack(e, dt);
      if (manta) {
        if (before < lockTime) return this.stalk(e, dt);
        if (e.age < breachTime) return true;
        this.wake = { enemy: e, at: this.time };
        this.fractures.push({ x: e.x, y: e.y, at: this.time });
        this.burst(e, '#adfaff', 24, 3);
        this.sounds.push('breach');
        if (d < breachRadius && !this.onTimber(p)) this.damage(1, p.x - e.x, p.y - e.y);
        return false;
      }
      let speed = boss
        ? e.wind > 0 || e.rush > 0
          ? 0
          : Math.min(345, Math.max(-65, (d - 192) * 2))
        : (e.heavy ? 48 : 65) + this.wave * 9 + Math.min(90, this.cycle * 16) + 8 * Math.sin(e.age * 3);
      if (e.kind === 'sniper') {
        speed = Math.max(-60, Math.min(125, d - 234));
        if (e.wind > 0) {
          speed = 0;
          if ((e.wind -= dt) <= 0) {
            this.volley(e, 3, e.heading, 0.17, 172);
            e.cool = 2.8;
          }
        } else if ((e.cool -= dt) <= 0 && d < 330) {
          e.wind = 0.7;
          e.heading = Math.atan2(p.y - e.y, p.x - e.x);
          e.pattern = 1;
        }
      }
      let angle = Math.atan2(p.y - e.y, p.x - e.x);
      if (e.kind === 'warden') {
        const delta = angle - e.heading;
        e.heading += Math.max(-dt * 0.92, Math.min(dt * 0.92, Math.atan2(Math.sin(delta), Math.cos(delta))));
        speed = shieldUp(e) ? 52 : 27;
      }
      if (e.escort) {
        const { lead, side } = e.escort;
        if (lead.hp <= 0 || !this.enemies.includes(lead) || distance(p, lead) < 145 || !shieldUp(lead)) {
          e.escort = undefined;
          e.rush = 0.65;
        } else {
          const dx = Math.cos(lead.heading),
            dy = Math.sin(lead.heading);
          const tx = lead.x - 42 * dx - 36 * side * dy - e.x,
            ty = lead.y - 42 * dy + 36 * side * dx - e.y;
          angle = Math.atan2(ty, tx);
          speed = Math.min(162, Math.hypot(tx, ty) * 7);
        }
      }
      if (e.kind === 'wing' && e.rush > 0) {
        e.rush -= dt;
        speed = 175;
      }
      if (e.kind === 'weaver') {
        speed = Math.max(-55, Math.min(103, d - 210));
        if (e.field) {
          const f = e.field;
          f.age += dt;
          if (
            f.age >= 1.3 &&
            Math.abs(p.x - f.x) < halfPane.x &&
            Math.abs(p.y - f.y) < halfPane.y &&
            !this.onTimber(p)
          ) {
            this.damage(1, p.x - f.x, p.y - f.y);
            e.field = undefined;
          } else if (f.age >= 3.4) e.field = undefined;
        } else if ((e.cool -= dt) <= 0 && d < 345 && !this.onTimber(p)) {
          e.field = { x: Math.round(p.x / 135) * 135, y: (Math.floor(p.y / 122.4) + 0.5) * 122.4, age: 0 };
          e.cool = 3;
          this.sounds.push('rise');
        }
      }
      if (e.kind === 'sniper' && e.wind <= 0 && d < 320) angle += Math.sin(e.age * 1.6) * 0.7;
      if (e.kind === 'dart') {
        if (e.rush > 0) {
          angle = e.heading;
          speed = 398;
          e.rush -= dt;
        } else if (e.wind > 0) {
          speed = 0;
          if ((e.wind -= dt) <= 0) {
            e.rush = 0.58;
            e.cool = 1.8;
          }
        } else if ((e.cool -= dt) <= 0 && d < 280) {
          e.heading = angle;
          e.wind = 0.68;
        }
      }
      if (e.kind === 'roller')
        speed = Math.min(208, 142 + this.wave * 8 + this.cycle * 12) + 9 * Math.sin(e.age * 5 + e.x * 0.01);

      if (!boss && this.slow > 0 && d < 280) speed *= 0.34;
      if (e.kind === 'roller') {
        this.routes.constrain(e);
        const to = this.routes.aim(e, p),
          dir = Math.atan2(to.y - e.y, to.x - e.x);
        const follow = 1 - Math.exp(-dt * 12);
        e.vx += (Math.cos(dir) * speed - e.vx) * follow;
        e.vy += (Math.sin(dir) * speed - e.vy) * follow;
        const ox = e.x,
          oy = e.y;
        e.x += dt * e.vx;
        e.y += dt * e.vy;
        this.routes.constrain(e);
        const moved = Math.hypot(e.x - ox, e.y - oy);
        e.roll += moved / 12;
        if (moved > 0.01) e.heading = Math.atan2(e.y - oy, e.x - ox);
      } else {
        e.x += dt * speed * Math.cos(angle);
        e.y += dt * speed * Math.sin(angle);
      }
      if (this.rank('blades') && Math.abs(d - 68) < (boss ? 52 : 25)) {
        const diff = angle + Math.PI - this.time * 4;
        if (Math.cos(3 * diff) > (boss ? -0.5 : 0.4)) e.hp -= dt * 102 * this.rank('blades');
      }
      if (this.trail.some((f) => distance(e, f) < 50)) e.hp -= dt * 68 * this.rank('jet');
      if (e.hp > 0 && distance(e, p) < (boss ? 68 : 35) && this.immune <= 0) {
        this.damage(boss || e.heavy ? 2 : 1, p.x - e.x, p.y - e.y);
        if (!boss) return false;
      }
      return true;
    });
    if (!this.hp) return;
    if (summon && !this.drop && !this.add(p.x, p.y, 'manta')) {
      const owner = this.enemies.find((e) => e.kind === 'boss');
      if (owner) this.volley(owner, 12, owner.heading, Math.PI / 6, 132);
    }
    if (this.drop) {
      this.hostile = [];
      this.enemies = [];
      this.bolts = [];
      this.beams = [];
    }
  }
}
