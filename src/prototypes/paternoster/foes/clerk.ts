/** Clerk: a filing cabinet with a typewriter for a mouth. Serves notices at speed. */
import * as THREE from 'three';
import { clamp, ease, easeOut } from '../core/math';
import type { Foe, FoeDef, Game } from '../core/types';
import { Shape } from '../look/mesh';
import type { Stage } from '../look/stage';
import { beat, drift, face, gapTo, go, habit, Machine, ready, sign, signOf, staff, staffModel, stalk, stand, tired, unsign, walk } from './machine';

const WIND = 0.7;
const SPEED = 5.6;
const NOTICES = 3;
const SPREAD = 0.36;
/** As far as a notice flies, so the lines end where they do. */
const RANGE = 7.8;
const AIM = ['aim0', 'aim1', 'aim2'] as const;

const drawer = (label: number) =>
  new Shape()
    .box(0.62, 0.32, 0.5, { at: [0, 0, -0.2], color: 0x5c4a30, tile: 'steel' })
    .box(0.68, 0.36, 0.06, { at: [0, 0, 0.08], color: 0xb99a55, top: 0xd6b970, tile: 'steel' })
    .box(0.24, 0.1, 0.03, { at: [0, 0.05, 0.12], color: label, tile: 'plain' })
    .box(0.26, 0.05, 0.06, { at: [0, -0.07, 0.13], color: 0x3a3028, tile: 'plain' });
const leg = () => new Shape().bar([0, 0.02, 0], [0, -0.16, 0], 0.05, { color: 0x4a4038 }).cyl(0.09, 0.09, 0.08, { at: [0, -0.18, 0], rot: [0, 0, 1.57], sides: 6, color: 0x2c2826, tile: 'rubber' });

const model = staffModel({
  root: {},
  legL: { parent: 'root', at: [0.22, 0.27, 0], shape: leg() },
  legR: { parent: 'root', at: [-0.22, 0.27, 0], shape: leg() },
  body: {
    parent: 'root', at: [0, 0.25, 0],
    shape: new Shape().box(0.76, 1.22, 0.62, { at: [0, 0.61, 0], color: 0x7d673c, top: 0xcdb06a, tile: 'steel' }),
  },
  low: { parent: 'body', at: [0, 0.22, 0.27], shape: drawer(0xf4eedc) },
  mid: { parent: 'body', at: [0, 0.6, 0.27], shape: drawer(0xf4eedc) },
  // the top drawer is a jaw, and what it says is typed
  jaw: {
    parent: 'body', at: [0, 0.93, 0.32],
    shape: new Shape()
      .box(0.6, 0.12, 0.44, { at: [0, -0.08, 0.16], color: 0x2e2c30, top: 0x4a4850, tile: 'grime', taper: [0.94, 0.9] })
      .box(0.52, 0.05, 0.1, { at: [0, 0.0, 0.31], color: 0xf4eedc, tile: 'plain' })
      .box(0.46, 0.05, 0.1, { at: [0, 0.03, 0.17], color: 0xf4eedc, tile: 'plain' }),
  },
  roller: { parent: 'jaw', at: [0, 0.12, 0.02], shape: new Shape().cyl(0.07, 0.07, 0.72, { rot: [0, 0, 1.57], sides: 6, color: 0x3a383e, tile: 'rubber' }).box(0.06, 0.16, 0.06, { at: [0.38, 0.06, 0], color: 0xd8dce0, tile: 'chrome' }) },
  page: { parent: 'roller', at: [0, 0.03, 0], shape: new Shape().box(0.46, 0.44, 0.02, { at: [0, 0.22, 0], color: 0xfff8e4, tile: 'notice', uv: 2, glow: 0.25 }) },
  eyes: {
    parent: 'body', at: [0, 1.31, 0.24],
    // a pair of desk bells, watching
    shape: new Shape().cyl(0.055, 0.12, 0.11, { at: [0.19, 0.05, 0], sides: 6, color: 0xeaf6ff, glow: 0.9, tile: 'plain' }).cyl(0.055, 0.12, 0.11, { at: [-0.19, 0.05, 0], sides: 6, color: 0xeaf6ff, glow: 0.9, tile: 'plain' }),
  },
  tray: {
    parent: 'body', at: [0, 1.25, -0.12],
    shape: new Shape().box(0.5, 0.15, 0.34, { at: [0, 0.07, 0], rot: [0, 0.2, 0], color: 0xf2ead2, tile: 'paper' }),
  },
  // one arm, with the stamp
  arm: { parent: 'body', at: [-0.42, 1.0, -0.02], shape: new Shape().bar([0, 0, 0], [-0.16, 0.42, 0.02], 0.045, { color: 0x4a4850 }) },
  stamp: { parent: 'arm', at: [-0.16, 0.42, 0.02], shape: new Shape().bar([0, 0, 0], [0.4, 0.06, 0], 0.04, { color: 0x4a4850 }).cyl(0.05, 0.08, 0.16, { at: [0.42, -0.02, 0], sides: 5, color: 0xa8743c, tile: 'plank' }).box(0.22, 0.08, 0.2, { at: [0.42, -0.12, 0], color: 0xd23c3c, tile: 'plain' }) },
});

class ClerkView extends Machine<Exclude<keyof typeof model.parts & string, 'root'>> {
  private out = 0;
  constructor(stage: Stage, f: Foe) {
    super(model, stage, f);
    this.stride = 7;
    this.give = 0.8;
  }
  protected move(f: Foe, dt: number, t: number): void {
    const { n } = this;
    const k = clamp(this.speed / 1.8, 0, 1.1);
    const s = Math.sin(this.phase);
    const idle = 1 - this.alert;
    // walks the way you walk a wardrobe across a room: one corner, then the other
    n.root.rotation.z = s * 0.11 * k;
    n.root.rotation.y = -Math.cos(this.phase) * 0.12 * k;
    n.legL.position.y += Math.max(0, -s) * 0.07 * k;
    n.legR.position.y += Math.max(0, s) * 0.07 * k;
    // drawers slide about as it goes
    n.low.position.z += Math.max(0, Math.sin(this.phase * 0.5 + 1)) * 0.16 * k;
    n.mid.position.z += Math.max(0, -Math.sin(this.phase * 0.5)) * 0.12 * k;
    n.eyes.rotation.y = this.look * 0.35;
    n.eyes.scale.y = habit(t, 4.2, 0.13, this.rnd(1) * 4) ? 0.15 : 1;

    // paperwork: stamp, stamp, consider, stamp
    const beatT = t * 1.7 + this.rnd(2) * 4;
    const on = Math.floor(beatT) % 4 !== 2 ? 1 : 0;
    const hit = Math.max(0, Math.sin((beatT % 1) * Math.PI * 2)) * on * idle;
    n.stamp.rotation.z = 0.5 - hit * 0.55 - this.alert * 0.25;
    n.arm.rotation.z = -hit * 0.08;
    n.tray.scale.y = 1 - (hit > 0.9 ? 0.25 : 0);
    n.page.scale.y = 0.35 + 0.3 * (drift(t, this.rnd(3) * 9) * 0.5 + 0.5) * idle + 0.65 * this.tell;

    // wind: the jaw comes out, the carriage chatters across, the page rears up
    const w = this.tell;
    this.out = f.state === 'rest' ? ease(this.out, 0, 0.2, dt) : ease(this.out, f.state === 'wind' ? 1 : 0, 0.07, dt);
    n.jaw.position.z += 0.22 * this.out;
    n.jaw.rotation.x = 0.22 * this.out;
    n.roller.position.x = w > 0 ? -0.22 + 0.44 * w + Math.sin(t * 60) * 0.015 : 0;
    n.body.rotation.x = -0.2 * easeOut(w);
    n.page.rotation.x = -0.5 + 0.5 * w;
    if (w > 0) n.root.position.y += Math.abs(Math.sin(f.st * 28)) * 0.03;
    if (f.state === 'fire') {
      const d = Math.exp(-f.st * 9);
      n.body.rotation.x = 0.34 * d;
      n.jaw.position.z += 0.16 * d;
      n.roller.position.x = 0.24;
      n.page.scale.y = 0.05;
    }
    if (f.state === 'rest') {
      // carriage return, and it has to file a copy: every drawer hangs open
      const d = beat(f.st, 1.05);
      n.roller.position.x = 0.24 * Math.max(0, 1 - f.st * 3);
      n.page.scale.y = 0.05 + 0.3 * clamp(f.st, 0, 1);
      n.low.position.z += 0.34 * d;
      n.mid.position.z += 0.26 * beat(f.st - 0.1, 0.95);
      n.body.rotation.x = 0.14 * d;
      n.stamp.rotation.z = 0.2 - Math.abs(Math.sin(f.st * 12)) * 0.5 * (f.st < 0.6 ? 1 : 0);
    }
  }
}

let page: THREE.BufferGeometry | null = null;
/** One eviction notice: a big page with a red stamp on it. */
function notice(g: Game): THREE.Mesh {
  page ??= new Shape()
    .box(0.5, 0.03, 0.66, { color: 0xfff6dc, tile: 'notice', uv: 1.6, glow: 0.45 })
    .box(0.24, 0.035, 0.16, { at: [0.08, 0.006, -0.16], color: 0xe03a30, tile: 'plain', glow: 0.6 })
    .build();
  return new THREE.Mesh(page, g.stage.matLoose);
}
/** Where a notice lands it sticks, corner down, until somebody files it. */
function lodge(g: Game, x: number, z: number): void {
  const o = new THREE.Group();
  const m = notice(g);
  m.rotation.set(g.rng.range(0.7, 1.2), g.rng.range(-2, 2), 0, 'YXZ');
  m.scale.setScalar(0.9);
  o.add(m);
  g.shoot({ from: 'foe', x, z, y: g.land.heightAt(x, z) + 0.2, vx: 0, vz: 0, vy: -0.03, r: -99, dmg: 0, life: 4.5, object: o });
}

export function serve(g: Game, f: Foe, yaw: number, count: number, spread: number): void {
  for (let i = 0; i < count; i++) {
    const a = yaw + (count > 1 ? i / (count - 1) - 0.5 : 0) * spread * (count - 1);
    const sx = Math.sin(a);
    const sz = Math.cos(a);
    g.shoot({
      from: 'foe', owner: f, x: f.x + sx * (f.r + 0.35), z: f.z + sz * (f.r + 0.35), y: f.y + 1.05, vx: sx * SPEED, vz: sz * SPEED, vy: 1.1, gravity: 2.7,
      r: 0.26, dmg: f.bite, life: 2.4, push: 3, spin: 7, object: notice(g), onLand: (q, s) => lodge(q, s.x, s.z),
    });
  }
}

export const clerk: FoeDef = staff({
  kind: 'clerk', name: 'Clerk', role: 'ranged', toughness: 1.8, bite: 0.1, speed: 2.3, r: 0.42, h: 1.6, mass: 1.4, cost: 2, overtime: 7, stuff: 'paper',
  view: (stage, f) => new ClerkView(stage, f),
  think(f, g, dt) {
    const h = g.hero;
    const m = f.mem;
    switch (f.state) {
      case 'wind': {
        stand(f);
        f.tell = Math.min(1, f.st / WIND);
        // aims at where you are, then holds the last quarter so you can step off the line
        if (f.tell < 0.72) face(f, g, dt, 0.07);
        // a line per notice, so the gaps between them show
        for (let i = 0; i < NOTICES; i++) {
          const a = f.yaw + (i - (NOTICES - 1) / 2) * SPREAD;
          const s = signOf(f, AIM[i]) ?? sign(f, AIM[i], g.fx.lane(f.x, f.z, a, RANGE, 0.42));
          s.move(f.x + Math.sin(a) * f.r, f.z + Math.cos(a) * f.r, a);
          s.set(f.tell);
        }
        if (f.tell < 1) return;
        for (const k of AIM) unsign(f, k);
        f.tell = 0;
        serve(g, f, f.yaw, NOTICES, SPREAD);
        f.kx -= Math.sin(f.yaw) * 3;
        f.kz -= Math.cos(f.yaw) * 3;
        g.fx.burst('paper', f.x + Math.sin(f.yaw) * 0.7, f.y + 1.2, f.z + Math.cos(f.yaw) * 0.7, { dx: Math.sin(f.yaw), dz: Math.cos(f.yaw), power: 0.3, n: 4 });
        g.bus.emit('foeAct', { foe: f, kind: 'notice' });
        go(f, 'fire');
        return;
      }
      case 'fire':
        stand(f);
        if (f.st > 0.2) go(f, 'rest');
        return;
      case 'rest':
        stand(f);
        if (f.st > 1.05) {
          go(f, 'idle');
          tired(f, g, 0.8, 2);
        }
        return;
      default: {
        const gap = gapTo(f, g);
        const see = g.land.sight(f.x, f.z, h.x, h.z);
        if (gap < 2.8 && see) {
          // rather not. Backs off, but can't keep it up
          const d = Math.hypot(h.x - f.x, h.z - f.z) || 1;
          m.puff = Math.min(1, (m.puff ?? 0) + dt / 1.8);
          walk(f, g, -(h.x - f.x) / d, -(h.z - f.z) / d, f.def.speed * (1.15 - 0.75 * m.puff));
        } else {
          m.puff = Math.max(0, (m.puff ?? 0) - dt / 3);
          stalk(f, g, f.def.speed, 5, 1.1);
        }
        face(f, g, dt, 0.14);
        if (see && gap < 7 && gap > 1.2 && f.st > 0.3 && ready(f, g) && g.claim(f, 'ranged', 1.1)) {
          go(f, 'wind');
          g.bus.emit('tell', { foe: f, kind: 'notice' });
        }
      }
    }
  },
});
