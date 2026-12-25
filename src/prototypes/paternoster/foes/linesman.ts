/** Linesman: pulleys, clothes props and somebody's bedsheets, up on the washing lines. It takes things in. */
import * as THREE from 'three';
import { clamp, ease, easeIn, easeOut, Spring } from '../core/math';
import type { Foe, FoeDef, Fx } from '../core/types';
import { Shape } from '../look/mesh';
import type { Stage } from '../look/stage';
import { drift, face, go, Machine, ready, sign, signOf, staff, staffModel, stand, tired, unsign } from './machine';

const UP = 4.3;
const WIND = 0.75;
const DROP = 0.17;
const DOWN = 2.1;
const CLIMB = 0.6;
const GRAB = 1.2;

const prop = () =>
  new Shape()
    .bar([0, 0, 0], [0.56, 0.42, 0], 0.045, { color: 0xc99a5c, top: 0xf0cf94, tile: 'plank', sides: 3 })
    .bar([0.54, 0.44, 0], [0.92, -0.74, 0], 0.045, { color: 0xb98848, top: 0xf0cf94, tile: 'plank', sides: 3 })
    .box(0.12, 0.12, 0.12, { at: [0.56, 0.43, 0], color: 0x3a3438, tile: 'plain' });
const STRIPE = 0x8f86c8;
/** Stripes only on the side that shows. */
const stripes = (s: Shape, l: number, z: number) => {
  for (const x of [0.22, -0.22]) s.geo(new THREE.PlaneGeometry(0.16, l).rotateX(-Math.PI / 2), { at: [x, 0.029, z], color: STRIPE, tile: 'plain' });
  return s;
};
const LINEN = 0xe6e2d8;
const ANGLES = [0.62, 0, -0.62] as const;
const legAt = (i: number): number => (i < 3 ? ANGLES[i] : Math.PI + ANGLES[i - 3]);

const model = staffModel({
  root: {},
  body: {
    parent: 'root', at: [0, 0.78, 0],
    shape: new Shape()
      .box(0.24, 0.34, 0.34, { color: 0x3e4650, tile: 'grime' })
      .box(0.44, 0.24, 0.1, { at: [0, 0.0, 0.32], color: 0x3e4650, tile: 'grime' })
      .box(0.13, 0.15, 0.05, { at: [0.12, 0.01, 0.38], color: 0xeaf6ff, glow: 1, tile: 'plain' })
      .box(0.13, 0.15, 0.05, { at: [-0.12, 0.01, 0.38], color: 0xeaf6ff, glow: 1, tile: 'plain' }),
  },
  wheel: { parent: 'body', at: [0, 0.16, 0], shape: new Shape().cyl(0.33, 0.33, 0.13, { rot: [0, 0, 1.57], sides: 8, color: 0xd84a4a, tile: 'enamel' }).cyl(0.14, 0.14, 0.2, { rot: [0, 0, 1.57], sides: 6, color: 0xf0e2b8, tile: 'cable' }) },
  leg0: { parent: 'body', at: [0.1, 0, 0.1], shape: prop() },
  leg1: { parent: 'body', at: [0.1, 0, 0], shape: prop() },
  leg2: { parent: 'body', at: [0.1, 0, -0.1], shape: prop() },
  leg3: { parent: 'body', at: [-0.1, 0, -0.1], shape: prop() },
  leg4: { parent: 'body', at: [-0.1, 0, 0], shape: prop() },
  leg5: { parent: 'body', at: [-0.1, 0, 0.1], shape: prop() },
  // a sheet across its back
  sheet: { parent: 'body', at: [0, 0.34, -0.2], shape: stripes(new Shape().box(0.9, 0.05, 0.66, { color: LINEN, tile: 'canvas' }), 0.66, 0) },
  tail: { parent: 'sheet', at: [0, 0, -0.32], shape: stripes(new Shape().box(0.9, 0.05, 0.6, { at: [0, 0, -0.29], color: LINEN, tile: 'canvas' }), 0.6, -0.29) },
  // let down first, to see if anyone's there
  drape: { parent: 'body', at: [0, -0.1, 0.05], shape: new Shape().box(0.74, 1.5, 0.05, { at: [0, -0.75, 0], color: LINEN, tile: 'canvas' }).box(0.15, 1.51, 0.056, { at: [0.18, -0.75, 0], color: STRIPE, tile: 'plain' }).box(0.15, 1.51, 0.056, { at: [-0.18, -0.75, 0], color: STRIPE, tile: 'plain' }) },
  rope: { parent: 'body', at: [0, 0.4, 0], shape: new Shape().box(0.06, 1, 0.06, { at: [0, 0.5, 0], color: 0xd8ccb0, tile: 'cable' }) },
});
/** The one on the ceiling throws a shadow; the app only draws them for things on the floor. */
const SHADOWS = new WeakMap<Foe, Fx>();
const LEGS = ['leg0', 'leg1', 'leg2', 'leg3', 'leg4', 'leg5'] as const;

class LinesmanView extends Machine<Exclude<keyof typeof model.parts & string, 'root'>> {
  private tail = new Spring(0, 70, 6);
  private curl = 1;
  constructor(stage: Stage, f: Foe) {
    super(model, stage, f);
    this.stride = 4;
  }
  protected move(f: Foe, dt: number, t: number): void {
    const { n } = this;
    const hop = f.mem.hop ?? 0;
    const up = clamp(hop / UP, 0, 1);
    const w = this.tell;
    const hung = f.away || f.state === 'climb';
    // folded up like a deckchair on the line, spread on the floor
    this.curl = ease(this.curl, f.state === 'climb' ? 0.7 : up > 0.5 ? 0.85 - 0.75 * w : 0, 0.07, dt);
    const c = this.curl;
    const k = clamp(this.speed / 2, 0, 1);
    LEGS.forEach((name, i) => {
      const o = n[name];
      const step = Math.sin(this.phase * 2 + (i % 2) * Math.PI + i * 0.4);
      const fret = f.state === 'down' ? Math.sin(t * 13 + i * 2.1) * 0.12 * clamp(1 - Math.abs(f.st - 1) * 0.9, 0, 1) : 0;
      o.rotation.set(0, legAt(i) + step * 0.25 * k, c * 0.95 + Math.max(0, step) * 0.2 * k + fret + Math.sin(t * 1.3 + i) * 0.04, 'YXZ');
    });
    n.wheel.rotation.x = this.phase * 0.8 + hop * 4;
    n.body.rotation.y = up > 0.5 ? Math.sin(t * 0.9 + this.rnd(1) * 6) * 0.5 * (1 - w) : 0;
    n.body.rotation.z = drift(t, this.rnd(2) * 9) * (0.06 + 0.12 * up);
    this.tail.step(-this.speed * 0.1 - (f.state === 'drop' ? -1.4 : 0) + (f.state === 'climb' ? 0.8 : 0.55), dt);
    n.tail.rotation.x = clamp(-this.tail.x, -1.5, 1.3);
    n.sheet.rotation.z = drift(t * 1.4, 4) * 0.08;

    // hint: the sheet comes down first, feeling about
    const let_ = f.away ? 0.35 + 0.65 * easeOut(w) + (f.awake ? 0.12 : 0) : 0.001;
    n.drape.scale.set(f.away ? 1 : 0.001, f.state === 'drop' ? 0.4 : let_ * 1.35, 1);
    n.drape.rotation.z = Math.sin(t * 2.1 + this.rnd(3) * 6) * 0.14;
    n.drape.rotation.x = Math.sin(t * 1.6 + this.rnd(4) * 6) * 0.12;
    n.rope.scale.set(hung ? 1 : 0.001, hung ? 8 : 0.001, hung ? 1 : 0.001);

    // shadow: faint and small while it's only passing; dark, wide and still when it means it
    if (f.away) SHADOWS.get(f)?.shadow(f.x, f.y, f.z, 0.45 + 0.08 * Math.sin(t * 2) * (1 - w) + 0.65 * w);

    if (f.state === 'down') {
      // folded over whatever it caught, then can't find which leg is which
      const q = Math.exp(-f.st * 5);
      n.body.position.y -= 0.3 * q + 0.12;
      n.body.scale.y = 1 - 0.3 * q;
      n.body.rotation.x = Math.sin(f.st * 5) * 0.1;
    }
    if (f.state === 'climb') n.body.position.y -= 0.25 * (1 - easeOut(clamp(f.st / 0.25, 0, 1)));
  }
  protected collapse(): void {
    this.n.rope.scale.setScalar(0.001);
    this.n.drape.scale.setScalar(0.001);
  }
}

export const linesman: FoeDef = staff({
  kind: 'linesman', name: 'Linesman', role: 'ambush', toughness: 2.7, bite: 0.14, speed: 4.4, r: 0.5, h: 1.2, mass: 1, cost: 2, overtime: 8, stuff: 'cloth', startle: 0,
  view: (stage, f) => new LinesmanView(stage, f),
  init(f, g) {
    SHADOWS.set(f, g.fx);
    f.away = true;
    f.mem.hop = UP;
  },
  think(f, g, dt) {
    const h = g.hero;
    const m = f.mem;
    const dx = h.x - f.x;
    const dz = h.z - f.z;
    const d = Math.hypot(dx, dz) || 1;
    switch (f.state) {
      case 'wind': {
        f.tell = Math.min(1, f.st / WIND);
        // slides along the line to stay over you, then the sheet touches down and it stops
        const k = f.tell < 0.5 ? Math.min(1, d / 0.5) * 1.15 : 0;
        f.wx = (dx / d) * f.def.speed * k;
        f.wz = (dz / d) * f.def.speed * k;
        const s = signOf(f, 'hit') ?? sign(f, 'hit', g.fx.circle(f.x, f.z, GRAB));
        s.move(f.x, f.z);
        s.set(f.tell);
        if (f.tell < 1) return;
        f.tell = 0;
        go(f, 'drop');
        return;
      }
      case 'drop': {
        stand(f);
        const k = Math.min(1, f.st / DROP);
        m.hop = UP * (1 - easeIn(k));
        if (k < 1) return;
        m.hop = 0;
        f.away = false;
        unsign(f, 'hit');
        g.fx.burst('dust', f.x, f.y + 0.15, f.z, { power: 0.5, n: 8 });
        g.fx.ring(f.x, f.z, GRAB, 0xf4ecd8, 0.25);
        const caught = g.heroIn(f.x, f.z, GRAB) && g.hurtHero(f.bite, f, dx / d, dz / d, { push: 1.5, status: 'damp' });
        if (caught) g.fx.burst('splash', h.x, h.y + 1, h.z, { power: 0.5, n: 8 });
        g.bus.emit('foeAct', { foe: f, kind: caught ? 'wrap' : 'land' });
        go(f, 'down');
        return;
      }
      case 'down':
        // on the floor among the props, all legs. This is your turn
        stand(f);
        face(f, g, dt, 0.3, 3);
        if (f.st > DOWN) {
          go(f, 'climb');
          g.bus.emit('foeAct', { foe: f, kind: 'climb' });
        }
        return;
      case 'climb': {
        stand(f);
        const k = clamp((f.st - 0.25) / (CLIMB - 0.25), 0, 1);
        m.hop = UP * easeIn(k) * easeIn(k) ** 0.2;
        if (k > 0.45) f.away = true;
        if (k < 1) return;
        m.hop = UP;
        tired(f, g, 1.2, 2.6);
        go(f, 'idle');
        return;
      }
      default: {
        // landed in the wrong state (dazed on the way down): find the line again
        if (!f.away) {
          go(f, 'down');
          return;
        }
        m.hop = UP;
        const go_ = ready(f, g);
        // ready: right over you. Not ready: hanging about off to one side
        const want = go_ ? 0.2 : 3.4;
        const r = g.route(f.x, f.z);
        const k = d > want + 0.4 ? 1 : d < want - 0.6 ? -0.6 : 0;
        const side = Math.sin(g.time * 0.9 + f.id) * 0.35 * (go_ ? 0 : 1);
        f.wx = (r.x * k + (dz / d) * side) * f.def.speed;
        f.wz = (r.z * k - (dx / d) * side) * f.def.speed;
        face(f, g, dt, 0.4);
        if (go_ && d < 1.1 && f.st > 0.4 && g.claim(f, 'melee', 1.3)) {
          go(f, 'wind');
          g.bus.emit('tell', { foe: f, kind: 'drop' });
        }
      }
    }
  },
});
