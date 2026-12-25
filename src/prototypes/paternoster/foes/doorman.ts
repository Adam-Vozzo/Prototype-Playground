/** Doorman: a doorbell on a stick, and the whole of flat 9's front door. Take the door away and there isn't much left. */
import { clamp, easeIn, easeOut, wrapAngle, yawOf } from '../core/math';
import type { Foe, FoeDef, Game, HitInfo } from '../core/types';
import { Shape } from '../look/mesh';
import type { Stage } from '../look/stage';
import { drift, face, gapTo, go, habit, Machine, ready, sign, signOf, staff, staffModel, stalk, stand, tired, turn, unsign, walk } from './machine';

const WIND = 0.65;
const SLAM_LEN = 2.6;
const SLAM_W = 1.25;
/** Knocks the door can take. A light hit is one, a big one two. */
const DOOR = 3;
const FRONT = 1.2;

const COLORS = [0x3d72b4, 0x9a4f86, 0x4f8f6a] as const;
const arm = (side: number) => new Shape().bar([0, 0, 0], [side * 0.14, -0.12, 0.34], 0.04, { color: 0xd0a24a, tile: 'chrome', sides: 4 });
const leg = () => new Shape().bar([0, 0, 0], [0, -0.52, 0], 0.045, { color: 0x8a8f94, tile: 'steel', sides: 4 }).box(0.17, 0.1, 0.32, { at: [0, -0.54, 0.06], color: 0x6a4a34, top: 0x9a7048, tile: 'plank' });

const build = (paint: number, deep: number) =>
  staffModel({
    root: {},
    legL: { parent: 'root', at: [0.12, 0.6, 0], shape: leg() },
    legR: { parent: 'root', at: [-0.12, 0.6, 0], shape: leg() },
    // a hat stand with a coat of doormat
    body: {
      parent: 'root', at: [0, 0.56, 0],
      shape: new Shape()
        .cyl(0.055, 0.07, 1.0, { at: [0, 0, 0], base: true, sides: 5, color: 0x8a6038, top: 0xc99a5c, tile: 'plank' })
        .box(0.44, 0.5, 0.2, { at: [0, 0.36, -0.03], color: 0x7a5c30, top: 0xb8955a, tile: 'cable', taper: [0.75, 0.7] })
        .bar([-0.24, 0.8, -0.06], [0.24, 0.8, -0.06], 0.03, { color: 0xd0a24a, sides: 4 }),
    },
    // the bell: a brass dome with a button nose
    head: {
      parent: 'body', at: [0, 1.0, 0],
      shape: new Shape()
        .ball(0.24, { at: [0, 0.02, 0], seg: 7, cut: 0.5, color: 0xb8842e, top: 0xffdc84, tile: 'chrome' })
        .cyl(0.26, 0.26, 0.05, { at: [0, 0.02, 0], sides: 7, color: 0xe8bc58, tile: 'chrome' })
        .box(0.09, 0.1, 0.05, { at: [0.1, 0.1, 0.2], color: 0xeaf6ff, glow: 1, tile: 'plain' })
        .box(0.09, 0.1, 0.05, { at: [-0.1, 0.1, 0.2], color: 0xeaf6ff, glow: 1, tile: 'plain' }),
    },
    armL: { parent: 'body', at: [0.2, 0.72, 0], shape: arm(1) },
    armR: { parent: 'body', at: [-0.2, 0.72, 0], shape: arm(-1) },
    // hinged at the bottom edge, so it can come down like a drawbridge
    door: { parent: 'root', at: [0, 0.14, 0.46], shape: undefined },
    slab: {
      parent: 'door', at: [0, 0, 0],
      shape: new Shape()
        .box(1.12, 1.92, 0.1, { at: [0, 0.96, 0], color: deep, top: paint, tile: 'door', uv: 0.9 })
        .box(0.1, 0.1, 0.1, { at: [-0.42, 0.92, 0.09], color: 0xffd676, tile: 'chrome' }),
    },
    // the panels are what gives way
    panA: { parent: 'door', at: [0, 1.42, 0.06], shape: new Shape().box(0.74, 0.6, 0.06, { color: paint, tile: 'door' }).box(0.36, 0.1, 0.05, { at: [0, -0.18, 0.03], color: 0xffe08c, tile: 'plain', glow: 0.35 }) },
    panB: { parent: 'door', at: [0, 0.52, 0.06], shape: new Shape().box(0.74, 0.66, 0.06, { color: paint, tile: 'door' }) },
    hole: { parent: 'door', at: [0, 0.96, 0.055], shape: new Shape().quad([-0.34, -0.42, 0], [0.1, -0.3, 0], [0.3, 0.4, 0], [-0.16, 0.3, 0], { color: 0x15100e, tile: 'plain' }) },
    mat: { parent: 'door', at: [0, 1.74, 0.06], shape: new Shape().box(0.26, 0.14, 0.03, { color: 0xf4eedc, tile: 'number', uv: 0 }) },
  });
const models = COLORS.map((c) => {
  const d = [((c >> 16) & 255) * 0.55, ((c >> 8) & 255) * 0.55, (c & 255) * 0.6].map(Math.round);
  return build(c, (d[0] << 16) | (d[1] << 8) | d[2]);
});
type Part = Exclude<keyof (typeof models)[0]['parts'] & string, 'root'>;

/** Between the hero and the rest of it? */
const shut = (f: Foe): boolean => (f.mem.door ?? DOOR) > 0 && f.state !== 'slam' && f.state !== 'down' && f.state !== 'open' && !(f.state === 'wind' && f.tell > 0.35) && !(f.status.dizzy > 0);

class DoormanView extends Machine<Part> {
  private lost = false;
  private shown = DOOR;
  private jolt = 0;
  constructor(stage: Stage, f: Foe) {
    super(models[f.id % models.length], stage, f);
    this.stride = 5.2;
  }
  protected move(f: Foe, dt: number, t: number): void {
    const { n } = this;
    const door = f.mem.door ?? DOOR;
    const k = clamp(this.speed / 2.2, 0, 1.15);
    const s = Math.sin(this.phase);
    const c = Math.cos(this.phase);
    const idle = 1 - this.alert;
    n.legL.rotation.x = -s * 0.75 * k;
    n.legR.rotation.x = s * 0.75 * k;
    n.root.position.y += Math.abs(s) * 0.05 * k;
    this.jolt = Math.max(0, this.jolt - dt * 5);

    if (door < this.shown) {
      this.jolt = 1;
      this.shown = door;
      this.kick(3);
    }
    if (door <= 0 && !this.lost) {
      this.lost = true;
      this.shed(['slab', 'panA', 'panB', 'mat'], f.mem.hitX ?? 0, f.mem.hitZ ?? -1, 4.5);
    }
    if (this.lost) {
      this.tumble(dt);
      n.hole.scale.setScalar(0.001);
      // nothing to hold. Everything flaps
      const fl = Math.sin(t * 17 + this.rnd(1) * 6);
      n.body.rotation.z = Math.sin(t * 5 + this.rnd(2) * 6) * 0.22 + c * 0.1 * k;
      n.body.rotation.x = 0.12 * k - 0.45 * easeOut(this.tell);
      n.head.rotation.z = -n.body.rotation.z * 1.6;
      n.head.rotation.y = this.look;
      n.armL.rotation.set(-0.5 + fl * 0.7, 0, 0.9 + fl * 0.5);
      n.armR.rotation.set(-0.5 - fl * 0.6, 0, -0.9 + fl * 0.5);
      if (f.state === 'slap') {
        n.body.rotation.y = f.st * 26;
        n.armL.rotation.set(-0.5, 0, 1.4);
        n.armR.rotation.set(-0.5, 0, -1.4);
      }
      if (f.state === 'rest') n.body.rotation.x = 0.55 * clamp((0.7 - f.st) * 5, 0, 1);
      n.legL.rotation.z = 0.1;
      n.legR.rotation.z = -0.1;
      return;
    }

    n.panA.scale.setScalar(door > 2 ? 1 : 0.001);
    n.panB.scale.setScalar(door > 1 ? 1 : 0.001);
    n.hole.scale.setScalar(door > 2 ? 0.001 : door > 1 ? 1 : 1.25);
    // carried upright, tipping from foot to foot. The bell looks out round the top
    n.door.rotation.z = c * 0.07 * k + drift(t, this.rnd(3) * 9) * 0.02;
    n.door.position.y += Math.abs(s) * 0.05 * k;
    n.door.rotation.x = -0.05 + 0.3 * this.jolt;
    n.door.position.z -= 0.16 * this.jolt;
    n.body.rotation.x = 0.06;
    n.armL.rotation.y = -0.35;
    n.armR.rotation.y = 0.35;
    n.head.rotation.y = this.look * 0.5;
    n.head.position.y += 0.03 + habit(t, 2.3, 0.3, this.rnd(4) * 2) * 0.04;
    // on nights: opens the door a crack, has a look, shuts it again
    const peep = Math.sin(clamp(habit(t, 6, 2.4, this.rnd(5) * 6), 0, 1) * Math.PI) * idle;
    n.door.rotation.y = -0.75 * peep;
    n.door.position.x += 0.3 * peep;
    n.head.rotation.z = -0.35 * peep;
    n.body.rotation.z = -0.12 * peep;

    const w = this.tell;
    if (f.state === 'wind') {
      // heaves it up over its head and back
      const b = easeOut(clamp(w * 1.25, 0, 1));
      n.door.position.y += 0.75 * b;
      n.door.position.z -= 0.36 * b;
      n.door.rotation.x = -0.42 * b + Math.sin(t * 45) * 0.02 * w;
      n.body.rotation.x = -0.26 * b;
      n.armL.rotation.x = n.armR.rotation.x = -1.7 * b;
      n.legL.rotation.x = -0.4 * b;
      n.legR.rotation.x = 0.4 * b;
    } else if (f.state === 'slam') {
      const q = easeIn(clamp(f.st / 0.09, 0, 1));
      n.door.position.y += 0.75 * (1 - q) - 0.06 * q;
      n.door.position.z += -0.36 + 0.42 * q;
      n.door.rotation.x = -0.42 + 1.95 * q;
      n.body.rotation.x = -0.26 + 0.9 * q;
      n.armL.rotation.x = n.armR.rotation.x = -1.7 + 1.9 * q;
    } else if (f.state === 'down') {
      // bent double, fingers still under it
      const up = clamp((f.st - 0.8) / 0.25, 0, 1);
      const settle = Math.exp(-f.st * 7) * Math.sin(f.st * 34) * 0.05;
      n.door.position.y -= 0.06 * (1 - up);
      n.door.position.z += 0.06 * (1 - up);
      n.door.rotation.x = 1.53 * (1 - up) - Math.abs(settle);
      n.body.rotation.x = 0.64 * (1 - up) + Math.sin(f.st * 16) * 0.03;
      n.head.rotation.x = -0.4 * (1 - up);
      n.armL.rotation.x = n.armR.rotation.x = 0.2 * (1 - up);
    } else if (f.state === 'open') {
      // knocked wide: the door swings right round and it hangs off the handle
      const q = easeOut(clamp(f.st / 0.14, 0, 1)) * clamp((1.25 - f.st) * 5, 0, 1);
      n.door.rotation.y = -2.1 * q + Math.sin(f.st * 13) * 0.12 * q;
      n.door.position.x += 0.62 * q;
      n.door.position.z -= 0.3 * q;
      n.body.rotation.z = -0.4 * q;
      n.head.rotation.z = Math.sin(f.st * 18) * 0.25 * q;
      n.armL.rotation.z = 1.1 * q;
    }
  }
}

/** How much of the door a hit takes with it. Finishers, crits and blasts knock it wide open. */
const knock = (g: Game, amount: number, how: { via: HitInfo['via']; crit: boolean; splash: boolean }): number =>
  how.via === 'finisher' || how.crit || how.splash || amount > g.base() * 1.3 ? 2 : amount < g.base() * 0.55 ? 0.34 : 1;

export const doorman: FoeDef = staff({
  kind: 'doorman', name: 'Doorman', role: 'shield', toughness: 2.7, bite: 0.125, speed: 2.4, r: 0.48, h: 1.8, mass: 2, cost: 3, overtime: 10, stuff: 'wood',
  view: (stage, f) => new DoormanView(stage, f),
  init(f) {
    f.mem.door = f.promoted ? DOOR + 2 : DOOR;
  },
  guard(f, g, amount, dx, dz, how) {
    if (!shut(f) || Math.abs(wrapAngle(yawOf(-dx, -dz) - f.yaw)) > FRONT) return amount;
    const m = f.mem;
    const n = knock(g, amount, how);
    m.door -= n;
    const s = Math.sin(f.yaw);
    const c = Math.cos(f.yaw);
    m.hitX = dx * c - dz * s;
    m.hitZ = dx * s + dz * c;
    f.kx = dx * 2.4 * n;
    f.kz = dz * 2.4 * n;
    g.fx.burst('chip', f.x - dx * 0.5, f.y + 1, f.z - dz * 0.5, { dx: -dx, dz: -dz, power: 0.25 * n, n: 3 * n });
    if (m.door <= 0) {
      m.door = 0;
      f.tell = 0;
      unsign(f, 'hit');
      f.def = bare;
      f.h = 1.6;
      f.r *= 0.8;
      g.impact(0.4, dx, dz);
      g.fx.burst('chip', f.x, f.y + 1, f.z, { dx, dz, power: 0.8, n: 14 });
      g.bus.emit('foeAct', { foe: f, kind: 'doorbreak' });
      go(f, 'rest');
    } else if (n >= 2) {
      f.tell = 0;
      unsign(f, 'hit');
      g.bus.emit('foeAct', { foe: f, kind: 'dooropen' });
      go(f, 'open');
    }
    return 0;
  },
  think(f, g, dt) {
    switch (f.state) {
      case 'wind': {
        stand(f);
        f.tell = Math.min(1, f.st / WIND);
        if (f.tell < 0.55) face(f, g, dt, 0.1, 4);
        const s = signOf(f, 'hit') ?? sign(f, 'hit', g.fx.lane(f.x, f.z, f.yaw, SLAM_LEN, SLAM_W));
        s.move(f.x, f.z, f.yaw);
        s.set(f.tell);
        if (f.tell < 1) return;
        f.tell = 0;
        go(f, 'slam');
        return;
      }
      case 'slam': {
        stand(f);
        if (f.st < 0.08) return;
        unsign(f, 'hit');
        const sx = Math.sin(f.yaw);
        const sz = Math.cos(f.yaw);
        g.fx.burst('dust', f.x + sx * 1.6, g.land.heightAt(f.x + sx * 1.6, f.z + sz * 1.6) + 0.1, f.z + sz * 1.6, { power: 0.6, n: 10 });
        g.bus.emit('foeAct', { foe: f, kind: 'slam' });
        if (g.heroInLane(f.x, f.z, f.yaw, SLAM_LEN, SLAM_W)) g.hurtHero(f.bite, f, sx, sz, { push: 6 });
        else if (gapTo(f, g) < 4) g.impact(0.16, 0, 0);
        go(f, 'down');
        return;
      }
      case 'down':
        stand(f);
        if (f.st > 1.1) {
          go(f, 'idle');
          tired(f, g, 0.6, 1.6);
        }
        return;
      case 'open':
        stand(f);
        if (f.st > 1.25) go(f, 'idle');
        return;
      case 'rest':
        stand(f);
        if (f.st > 0.6) go(f, 'idle');
        return;
      case 'close': {
        const r = g.route(f.x, f.z);
        walk(f, g, r.x, r.z, f.def.speed * 1.15, 0.4);
        face(f, g, dt, 0.25, 2.6);
        if (gapTo(f, g) < 1.15 && turn(g)) {
          go(f, 'wind');
          g.bus.emit('tell', { foe: f, kind: 'slam' });
        } else if (f.st > 1.6) go(f, 'idle');
        return;
      }
      default: {
        // turns slowly behind all that wood: get round the side
        const gap = stalk(f, g, f.def.speed, 1.4);
        face(f, g, dt, 0.25, 2.3);
        if (gap < 2.3 && ready(f, g) && g.claim(f, 'melee', 2.4)) go(f, 'close');
      }
    }
  },
});

/** What's left when the door has gone. Same body, no plan. */
const bare: FoeDef = staff({
  ...doorman, guard: undefined, speed: 3.5, bite: 0.06, mass: 0.9, r: 0.38, h: 1.6,
  think(f, g, dt) {
    f.mem.readyAt ??= 0;
    switch (f.state) {
      case 'wind':
        stand(f);
        face(f, g, dt, 0.1);
        f.tell = Math.min(1, f.st / 0.42);
        if (f.tell < 1) return;
        f.tell = 0;
        g.bus.emit('foeAct', { foe: f, kind: 'slap' });
        if (g.heroIn(f.x, f.z, 1.15)) g.hurtHero(f.bite * 0.5, f, Math.sin(f.yaw), Math.cos(f.yaw), { push: 2 });
        go(f, 'slap');
        return;
      case 'slap':
        stand(f);
        if (f.st > 0.24) go(f, 'rest');
        return;
      case 'rest':
        stand(f);
        if (f.st > 0.75) {
          go(f, 'idle');
          tired(f, g, 0.4, 1.4);
        }
        return;
      default: {
        // runs about in a circle, then remembers it's at work
        const gap = gapTo(f, g);
        const r = g.route(f.x, f.z);
        const w = Math.sin(g.time * 2.1 + f.id) * 1.1;
        const k = ready(f, g) ? 1 : gap < 2.6 ? -0.6 : 0.1;
        walk(f, g, r.x * k + r.z * w, r.z * k - r.x * w, f.def.speed);
        face(f, g, dt, 0.1);
        if (gap < 0.8 && ready(f, g) && g.claim(f, 'melee', 1)) {
          go(f, 'wind');
          g.bus.emit('tell', { foe: f, kind: 'slap' });
        }
      }
    }
  },
});
