/** Tannoy: a bunch of loudspeakers on a trolley. Never lays a finger on you. Everyone near it works harder. */
import * as THREE from 'three';
import { clamp, easeOut } from '../core/math';
import type { Foe, FoeDef, Game } from '../core/types';
import { Shape } from '../look/mesh';
import type { Stage } from '../look/stage';
import { drift, face, gapTo, go, habit, Machine, staff, staffModel, stand, walk } from './machine';

const LINK = 8.5;
const BREAK = 11;
const WIND = 0.7;

const horn = (r: number, l: number) =>
  new Shape()
    .lathe([[0.05, 0], [r * 0.45, l * 0.5], [r, l], [r * 0.82, l * 0.98], [0.07, l * 0.35]], { rot: [1.57, 0, 0], sides: 7, color: 0x96a4b0, top: 0xd2dce2, tile: 'enamel' })
    .geo(new THREE.CircleGeometry(r * 0.72, 7), { at: [0, 0, l * 0.75], color: 0xb0303a, tile: 'plain' });

const model = staffModel({
  root: {},
  base: {
    parent: 'root', at: [0, 0.16, 0],
    shape: new Shape().box(0.56, 0.36, 0.6, { at: [0, 0.2, 0], color: 0x3f5a86, top: 0x6f94c8, tile: 'grime', taper: 0.88 }).box(0.36, 0.1, 0.04, { at: [0, 0.24, 0.28], color: 0xf0ead6, tile: 'speaker' }),
  },
  wheelL: { parent: 'root', at: [0.33, 0.17, -0.05], shape: new Shape().cyl(0.18, 0.18, 0.1, { rot: [0, 0, 1.57], sides: 7, color: 0x34302e, tile: 'rubber' }).box(0.12, 0.1, 0.1, { color: 0xd8dce0, tile: 'plain' }) },
  wheelR: { parent: 'root', at: [-0.33, 0.17, -0.05], shape: new Shape().cyl(0.18, 0.18, 0.1, { rot: [0, 0, 1.57], sides: 7, color: 0x34302e, tile: 'rubber' }).box(0.12, 0.1, 0.1, { color: 0xd8dce0, tile: 'plain' }) },
  pole: { parent: 'base', at: [0, 0.36, 0], shape: new Shape().cyl(0.045, 0.06, 1.15, { base: true, sides: 5, color: 0x8a949c, top: 0xd0d8dc, tile: 'steel' }) },
  crown: { parent: 'pole', at: [0, 1.12, 0], shape: new Shape().box(0.18, 0.2, 0.18, { color: 0x4a5560, tile: 'grime' }) },
  hornA: { parent: 'crown', at: [0, 0.02, 0.06], rot: [-0.22, 0, 0], shape: horn(0.4, 0.52) },
  hornB: { parent: 'crown', at: [0.08, 0.06, 0], rot: [-0.55, 2.0, 0], shape: horn(0.29, 0.44) },
  hornC: { parent: 'crown', at: [-0.08, 0.0, 0], rot: [-0.3, -1.9, 0], shape: horn(0.29, 0.44) },
  lamp: { parent: 'crown', at: [0, 0.2, -0.02], shape: new Shape().cyl(0.06, 0.09, 0.16, { sides: 6, color: 0xff4a38, glow: 1, tile: 'plain' }) },
  // the lines to whoever it's shouting at; stretched each frame, one metre long at rest
  wireA: { parent: 'root', at: [0, 0, 0], shape: new Shape().box(0.07, 0.07, 1, { at: [0, 0, 0.5], color: 0xff6a4a, glow: 1, tile: 'plain' }) },
  wireB: { parent: 'root', at: [0, 0, 0], shape: new Shape().box(0.07, 0.07, 1, { at: [0, 0, 0.5], color: 0xff6a4a, glow: 1, tile: 'plain' }) },
});

/** Who each one is shouting at. */
const LINKS = new WeakMap<Foe, [Foe | null, Foe | null]>();
const linksOf = (f: Foe): [Foe | null, Foe | null] => {
  let l = LINKS.get(f);
  if (!l) LINKS.set(f, (l = [null, null]));
  return l;
};

class TannoyView extends Machine<Exclude<keyof typeof model.parts & string, 'root'>> {
  private roll = 0;
  constructor(stage: Stage, f: Foe) {
    super(model, stage, f);
    this.stride = 0;
    this.give = 0.9;
  }
  protected move(f: Foe, dt: number, t: number): void {
    const { n } = this;
    const idle = 1 - this.alert;
    const links = LINKS.get(f);
    const talking = links && (links[0] || links[1]) ? 1 : 0;
    this.roll += this.speed * dt * 5.5;
    n.wheelL.rotation.x = n.wheelR.rotation.x = this.roll;
    // top-heavy: the pole leans back when it sets off, and whips when it turns
    n.pole.rotation.x = -this.speed * 0.05 + Math.sin(t * 9) * 0.02 * Math.min(1, this.speed);
    n.pole.rotation.z = clamp(this.turn * 0.05, -0.3, 0.3) + drift(t, this.rnd(1) * 9) * 0.04;
    n.base.rotation.z = Math.sin(this.roll * 2.3) * 0.03 * Math.min(1, this.speed);
    // testing, testing: each horn looks about on its own
    n.crown.rotation.y = this.look * 0.8 + drift(t * 0.7, this.rnd(2) * 9) * 0.9 * idle;
    n.hornB.rotation.z = drift(t, 3 + this.rnd(3) * 5) * 0.2;
    n.hornC.rotation.z = drift(t, 6 + this.rnd(4) * 5) * 0.2;
    const cough = habit(t, 5.5, 0.5, this.rnd(5) * 5) * idle;
    const w = this.tell;
    const word = Math.max(0, Math.sin(t * 13 + this.rnd(6) * 6)) * Math.max(0, Math.sin(t * 2.7 + 1) + 0.45);
    const loud = Math.max(talking * word, Math.sin(cough * Math.PI * 3) * 0.5 * (cough > 0 ? 1 : 0));
    const breath = 1 - 0.22 * easeOut(w);
    n.hornA.scale.set(breath + loud * 0.24, breath + loud * 0.24, breath + loud * 0.12);
    n.hornB.scale.setScalar(breath + loud * 0.18);
    n.hornC.scale.setScalar(breath + loud * 0.18);
    n.pole.scale.y = 1 - 0.12 * w;
    n.crown.rotation.x = -0.35 * w + loud * 0.1;
    n.lamp.scale.setScalar(talking || w > 0 ? 1 + 0.25 * Math.sin(t * 6) : 0.6);
    if (f.state === 'announce') {
      const d = Math.exp(-f.st * 6);
      n.pole.scale.y = 1 + 0.14 * d;
      n.hornA.scale.multiplyScalar(1 + 0.5 * d);
      n.hornB.scale.multiplyScalar(1 + 0.4 * d);
      n.hornC.scale.multiplyScalar(1 + 0.4 * d);
    }
    if (f.mem.alone) {
      // nobody left to tell. Folds up and creeps off
      n.pole.rotation.x += 0.4;
      n.crown.rotation.x += 0.35 + Math.sin(t * 21) * 0.05;
    }
    this.wire(n.wireA, links?.[0], f, t);
    this.wire(n.wireB, links?.[1], f, t + 1.7);
  }
  private wire(o: (typeof this.n)['wireA'], q: Foe | null | undefined, f: Foe, t: number): void {
    if (!q || q.dead) {
      o.scale.setScalar(0.001);
      return;
    }
    const k = this.object.scale.x;
    const s = Math.sin(f.yaw);
    const c = Math.cos(f.yaw);
    const wx = (q.x - f.x) / k;
    const wz = (q.z - f.z) / k;
    const y0 = 1.66;
    const x = wx * c - wz * s;
    const z = wx * s + wz * c;
    const y = (q.y - f.y + q.h * 0.75) / k - y0;
    const len = Math.hypot(x, y, z) || 1;
    o.position.set(0, y0, 0);
    o.rotation.set(-Math.asin(y / len), Math.atan2(x, z), 0, 'YXZ');
    const fat = 1 + 0.55 * Math.sin(t * 11);
    o.scale.set(fat, fat, len);
  }
  protected collapse(f: Foe): void {
    const l = LINKS.get(f);
    if (l) l[0] = l[1] = null;
    this.n.wireA.scale.setScalar(0.001);
    this.n.wireB.scale.setScalar(0.001);
  }
}

const LINES = [
  'Would the tenant with the lamp please stop.',
  'Staff are reminded that tenants are a slip hazard.',
  'This announcement is for training purposes.',
  'The lift is not in use. Please stop using it.',
  'Unattended tenants will be collected.',
  'Thank you for holding. Nobody is holding.',
];
let lastSaid = -99;

function shout(g: Game, f: Foe): void {
  if (g.time < lastSaid) lastSaid = -99; // a new game
  if (g.time - lastSaid < 14) return;
  lastSaid = g.time;
  g.say(LINES[Math.floor(g.rng() * LINES.length)], f.def.name);
}

export const tannoy: FoeDef = staff({
  kind: 'tannoy', name: 'Tannoy', role: 'support', toughness: 3.5, bite: 0, speed: 2.7, r: 0.38, h: 2.1, mass: 1.6, cost: 4, overtime: 12, stuff: 'electric',
  view: (stage, f) => new TannoyView(stage, f),
  think(f, g, dt) {
    const h = g.hero;
    const m = f.mem;
    const links = linksOf(f);
    // keep the lines up: too far, dead or upstairs, and the line goes
    for (let i = 0; i < 2; i++) {
      const q = links[i];
      if (!q) continue;
      if (q.dead || q.away || Math.hypot(q.x - f.x, q.z - f.z) > BREAK) links[i] = null;
      else q.hyped = Math.max(q.hyped, 0.25);
    }
    let cx = 0;
    let cz = 0;
    let crew = 0;
    for (const q of g.foes) {
      if (q === f || q.dead || !q.awake || q.away || q.def.role === 'support' || q.def.role === 'boss') continue;
      const d = Math.hypot(q.x - f.x, q.z - f.z);
      if (d > 14) continue;
      cx += q.x;
      cz += q.z;
      crew++;
    }
    m.alone = crew ? 0 : 1;
    face(f, g, dt, 0.2);
    if (f.state === 'wind') {
      stand(f);
      f.tell = Math.min(1, f.st / WIND);
      if (f.tell < 1) return;
      f.tell = 0;
      // the two nearest who aren't being shouted at already
      for (let i = 0; i < 2; i++) {
        if (links[i]) continue;
        let best: Foe | null = null;
        let bd = LINK;
        for (const q of g.foes) {
          if (q === f || q.dead || q.away || !q.awake || q.hyped > 0 || q.def.role === 'support' || q.def.role === 'boss') continue;
          const d = Math.hypot(q.x - f.x, q.z - f.z) * (q.def.role === 'swarm' ? 1.6 : 1);
          if (d < bd && links[0] !== q && links[1] !== q) {
            bd = d;
            best = q;
          }
        }
        if (!best) break;
        links[i] = best;
        best.hyped = 0.25;
        g.bus.emit('hype', { foe: best });
        g.fx.ring(best.x, best.z, best.r + 0.7, 0xff6a4a, 0.3);
      }
      g.fx.ring(f.x, f.z, 1.6, 0xff6a4a, 0.35);
      g.bus.emit('foeAct', { foe: f, kind: 'announce' });
      shout(g, f);
      go(f, 'announce');
      return;
    }
    if (f.state === 'announce') {
      stand(f);
      if (f.st > 0.7) go(f, 'idle');
      return;
    }
    // behind the others, always: the far side of the crowd from you
    const gap = gapTo(f, g);
    const d = Math.hypot(h.x - f.x, h.z - f.z) || 1;
    if (!crew && (gap > 7 || !g.land.sight(f.x, f.z, h.x, h.z))) {
      // it can't stand having nobody to talk to. Never the last one in a locked room, hiding behind a tank
      const r = g.route(f.x, f.z);
      walk(f, g, r.x, r.z, f.def.speed);
    } else if (gap < 3.2 || !crew) {
      walk(f, g, -(h.x - f.x) / d, -(h.z - f.z) / d, f.def.speed * (crew ? 1 : 0.62), 0.5);
    } else {
      cx /= crew;
      cz /= crew;
      const ax = cx - h.x;
      const az = cz - h.z;
      const al = Math.hypot(ax, az) || 1;
      const want = Math.min(al + 2.6, 7.5);
      const tx = h.x + (ax / al) * want - f.x;
      const tz = h.z + (az / al) * want - f.z;
      const tl = Math.hypot(tx, tz);
      if (gap > 8) {
        const r = g.route(f.x, f.z);
        walk(f, g, r.x, r.z, f.def.speed);
      } else if (tl > 0.7) walk(f, g, tx / tl, tz / tl, f.def.speed * clamp(tl / 2, 0.35, 1));
      else stand(f);
    }
    const free = links[0] && links[1] ? 0 : Math.max(0, crew - (links[0] ? 1 : 0) - (links[1] ? 1 : 0));
    if (free && gap < 11 && f.st > (links[0] || links[1] ? 2.6 : 0.5)) {
      go(f, 'wind');
      g.bus.emit('tell', { foe: f, kind: 'announce' });
    }
  },
});
