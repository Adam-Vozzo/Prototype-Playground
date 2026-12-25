/** Radiator: cast iron, five hundredweight, somebody's washing still on it. Charges, or lets off steam. */
import { clamp, easeOut, Spring } from '../core/math';
import type { Foe, FoeDef } from '../core/types';
import { Shape } from '../look/mesh';
import type { Stage } from '../look/stage';
import { drift, face, go, habit, Machine, ready, sign, signOf, staff, staffModel, stalk, stand, tired, unsign } from './machine';

const CHARGE_WIND = 0.95;
const CHARGE_LEN = 7;
const CHARGE_SPEED = 10;
const STEAM_WIND = 0.8;
const STEAM_LEN = 1.0;
const CONE = 3.1;
const CONE_ARC = 80;

const ribs = (from: number, n: number, mid: number) => {
  const s = new Shape();
  for (let i = from; i < from + n; i++) s.cyl(0.125, 0.125, 0.98, { at: [(i - 3) * 0.245 - mid, 0.5, 0], sides: 6, scale: [0.94, 1, 1.75], color: 0x9c6a4c, top: 0xdccfb0, tile: 'enamel' });
  // caps that bind the columns
  const w = n * 0.245 - 0.05;
  s.box(w, 0.12, 0.2, { at: [(from + (n - 1) / 2 - 3) * 0.245 - mid, 0.98, 0], color: 0xd6c9a8, tile: 'enamel' });
  return s;
};
const feet = (pairs: readonly [number, number][]) => {
  const s = new Shape();
  for (const [x, z] of pairs) s.box(0.24, 0.3, 0.26, { at: [x * 0.6, -0.12, z * 0.17], color: 0x6a4a3a, top: 0xb08a68, tile: 'rust', taper: 0.74 });
  return s;
};

const model = staffModel({
  root: {},
  feetA: { parent: 'root', at: [0, 0.27, 0], shape: feet([[1, 1], [-1, -1]]) },
  feetB: { parent: 'root', at: [0, 0.27, 0], shape: feet([[-1, 1], [1, -1]]) },
  // three sections, so it can come apart
  body: { parent: 'root', at: [0, 0.27, 0], shape: ribs(2, 3, 0) },
  endL: { parent: 'body', at: [0.61, 0, 0], shape: ribs(5, 2, 0.61) },
  endR: { parent: 'body', at: [-0.61, 0, 0], shape: ribs(0, 2, -0.61) },
  // embers between the ribs: pushed out through the front when it's cross
  hot: {
    parent: 'body', at: [0, 0.5, 0],
    shape: new Shape().box(1.4, 0.74, 0.38, { color: 0xff5a30, glow: 1, tile: 'plain' }),
  },
  valve: { parent: 'body', at: [0.92, 0.2, 0], shape: new Shape().bar([-0.1, 0, 0], [0.12, 0, 0], 0.06, { color: 0xc08a50, tile: 'chrome' }).torus(0.15, 0.045, { at: [0.15, 0, 0], rot: [0, 1.57, 0], seg: 5, sides: 3, color: 0xd8483c, tile: 'enamel' }) },
  eyes: { parent: 'body', at: [0, 0.76, 0.24], shape: new Shape().cyl(0.09, 0.09, 0.08, { at: [0.26, 0, 0], rot: [1.57, 0, 0], sides: 5, color: 0xfff0c8, glow: 1, tile: 'plain' }).cyl(0.09, 0.09, 0.08, { at: [-0.26, 0, 0], rot: [1.57, 0, 0], sides: 5, color: 0xfff0c8, glow: 1, tile: 'plain' }) },
  // a striped towel, still damp
  towel: {
    parent: 'body', at: [-0.3, 1.06, 0],
    shape: new Shape().box(0.66, 0.05, 0.46, { color: 0x5b8fd0, tile: 'knit' }).box(0.2, 0.055, 0.47, { at: [0.02, 0.002, 0], color: 0xf4f0e4, tile: 'knit' }),
  },
  flap: { parent: 'towel', at: [0, 0, 0.24], shape: new Shape().box(0.66, 0.44, 0.05, { at: [0, -0.21, 0], color: 0x5b8fd0, tile: 'knit' }).box(0.2, 0.45, 0.055, { at: [0.02, -0.21, 0], color: 0xf4f0e4, tile: 'knit' }) },
});

class RadiatorView extends Machine<Exclude<keyof typeof model.parts & string, 'root'>> {
  private flap = new Spring(0, 80, 6);
  constructor(stage: Stage, f: Foe) {
    super(model, stage, f);
    this.stride = 3.6;
    this.give = 0.22;
    this.heatColor = 0xe62814;
  }
  protected move(f: Foe, dt: number, t: number): void {
    const { n } = this;
    const run = f.state === 'charge' ? 1 : 0;
    const k = clamp(this.speed / 1.6, 0, 1);
    const s = Math.sin(this.phase);
    const c = Math.cos(this.phase);
    const idle = 1 - this.alert;
    // each step is a small decision: up, over, thump
    n.feetA.position.z += s * 0.16 * k;
    n.feetB.position.z -= s * 0.16 * k;
    n.feetA.position.y += Math.max(0, c) * 0.1 * k;
    n.feetB.position.y += Math.max(0, -c) * 0.1 * k;
    n.root.rotation.z = c * 0.075 * k * (1 - run);
    n.body.position.y += Math.abs(s) * 0.05 * k;
    n.body.rotation.x = 0.05 * k;
    // off duty it ticks as it cools, and taps one foot
    const tick = habit(t, 2.7, 0.16, this.rnd(1) * 2.7);
    n.body.scale.y = 1 + Math.sin(tick * Math.PI) * 0.03 * idle + Math.sin(t * 1.2 + this.rnd(2) * 6) * 0.012;
    n.body.rotation.y = drift(t * 0.5, this.rnd(3) * 9) * 0.06 * idle;
    n.eyes.scale.y = idle > 0.5 ? 0.18 : habit(t, 5, 0.14, this.rnd(4) * 5) ? 0.1 : 1;
    n.eyes.position.x += this.look * 0.12;
    n.valve.rotation.x = t * 0.4 * idle + this.phase * 0.2;

    const w = this.tell;
    let hot = 0.02;
    if (f.mem.plan === 1 || run) {
      // charge: sits back on its heels, paws the floor, lowers its head
      if (f.state === 'wind') {
        const b = easeOut(Math.min(1, w * 1.6));
        n.body.rotation.x = -0.3 * b + 0.55 * clamp((w - 0.75) * 4, 0, 1);
        n.body.position.z -= 0.3 * b;
        n.feetA.position.z += Math.max(0, Math.sin(f.st * 15)) * 0.24 * w;
        n.feetA.position.y += Math.max(0, Math.cos(f.st * 15)) * 0.1 * w;
        hot = 0.3 * w;
      }
      if (run) {
        n.body.rotation.x = 0.34;
        n.root.position.y += Math.abs(Math.sin(this.phase * 0.7)) * 0.08;
        hot = 0.5;
      }
    } else if (f.state === 'wind') {
      // steam: swells, rattles and glows through the ribs
      n.body.scale.set(1 + 0.1 * w, 1 + 0.08 * w, 1 + 0.45 * w);
      n.root.position.x += Math.sin(t * 70) * 0.03 * w;
      n.body.rotation.x = -0.18 * w;
      n.valve.rotation.x = f.st * 14;
      hot = w;
    }
    if (f.state === 'steam') {
      n.body.rotation.x = 0.2 + Math.sin(t * 50) * 0.03;
      n.body.scale.z = 1.45 - 0.45 * clamp(f.st / STEAM_LEN, 0, 1);
      n.valve.rotation.x = f.st * 20;
      hot = 1 - 0.7 * clamp(f.st / STEAM_LEN, 0, 1);
    }
    if (f.state === 'crash') {
      // rings like a bell and can't find its feet
      const d = Math.exp(-f.st * 2.4);
      n.root.rotation.z += Math.sin(f.st * 22) * 0.16 * d;
      n.body.rotation.x = -0.3 * d + 0.12;
      n.eyes.scale.setScalar(1 + 0.5 * d);
      hot = 0.1;
    }
    if (f.state === 'rest') {
      n.body.position.y -= 0.1;
      n.body.rotation.x = 0.12 + Math.sin(f.st * 6) * 0.03;
      n.eyes.scale.y = 0.35;
      hot = 0.02;
    }
    n.hot.scale.set(1, hot > 0.03 ? 1 : 0.4, 0.3 + hot * 1.15);
    if (f.state === 'wind' && f.mem.plan !== 1) this.heat = 0.32 * w * w;
    this.flap.step(-this.speed * 0.12 - (f.state === 'crash' ? -0.8 * Math.exp(-f.st * 6) : 0) + n.body.rotation.x, dt);
    n.flap.rotation.x = clamp(-this.flap.x, -0.1, 1.5);
  }
  protected collapse(): void {
    this.n.hot.scale.setScalar(0.001);
  }
}

export const radiator: FoeDef = staff({
  kind: 'radiator', name: 'Radiator', role: 'tank', toughness: 8.5, bite: 0.2, speed: 1.8, r: 0.82, h: 1.4, mass: 6, cost: 6, overtime: 20, stuff: 'metal', startle: 0.6,
  view: (stage, f) => new RadiatorView(stage, f),
  think(f, g, dt) {
    const m = f.mem;
    const sx = Math.sin(f.yaw);
    const sz = Math.cos(f.yaw);
    switch (f.state) {
      case 'wind': {
        stand(f);
        const charge = m.plan === 1;
        f.tell = Math.min(1, f.st / (charge ? CHARGE_WIND : STEAM_WIND));
        if (f.tell < (charge ? 0.6 : 0.5)) face(f, g, dt, 0.1, charge ? 6 : 3);
        const s = signOf(f, 'hit') ?? sign(f, 'hit', charge ? g.fx.lane(f.x, f.z, f.yaw, m.len, f.r * 1.9) : g.fx.fan(f.x, f.z, f.yaw, CONE + f.r, CONE_ARC));
        s.move(f.x, f.z, f.yaw);
        s.set(f.tell);
        if (f.tell < 1) return;
        unsign(f, 'hit');
        f.tell = 0;
        m.bit = 0;
        m.lastX = m.fromX = f.x;
        m.lastZ = m.fromZ = f.z;
        g.bus.emit('foeAct', { foe: f, kind: charge ? 'charge' : 'steam' });
        go(f, charge ? 'charge' : 'steam');
        return;
      }
      case 'charge': {
        f.wx = sx * CHARGE_SPEED;
        f.wz = sz * CHARGE_SPEED;
        if (!m.bit && g.heroIn(f.x + sx * 0.35, f.z + sz * 0.35, f.r + 0.12)) {
          m.bit = 1;
          // thrown off to whichever side you were nearer
          const side = (g.hero.x - f.x) * sz - (g.hero.z - f.z) * sx > 0 ? 1 : -1;
          if (g.hurtHero(f.bite, f, sx * 0.7 + sz * side * 0.7, sz * 0.7 - sx * side * 0.7, { push: 10 })) g.impact(0.5, sx, sz);
        }
        // colleagues are no obstacle
        for (const q of g.foes) {
          if (q === f || q.dead || q.away || q.def.mass > 5) continue;
          const dx = q.x - f.x;
          const dz = q.z - f.z;
          if (dx * dx + dz * dz > (f.r + q.r + 0.15) ** 2) continue;
          const side = dx * sz - dz * sx > 0 ? 1 : -1;
          q.kx = sz * side * 7 + sx * 3;
          q.kz = -sx * side * 7 + sz * 3;
          q.ouch = Math.max(q.ouch, 0.8);
        }
        // nor is a crate
        for (const c of g.land.props) if (c.hp > 0 && !c.used && (c.x - f.x - sx * 0.4) ** 2 + (c.z - f.z - sz * 0.4) ** 2 < (f.r + c.r + 0.2) ** 2) g.blast(c.x, c.z, 0.05, 'foe', 0);
        if ((m.puffT = (m.puffT ?? 0) - dt) <= 0) {
          m.puffT = 0.06;
          g.fx.burst('dust', f.x - sx * 0.5, g.land.heightAt(f.x - sx * 0.5, f.z - sz * 0.5) + 0.1, f.z - sz * 0.5, { power: 0.25, n: 2 });
        }
        // did we get anywhere? If not, that was a wall
        if (f.st > 0.18) {
          const got = (f.x - m.lastX) * sx + (f.z - m.lastZ) * sz;
          if (got < CHARGE_SPEED * dt * 0.35) {
            g.impact(0.45, sx, sz);
            g.fx.burst('chip', f.x + sx * f.r, g.land.heightAt(f.x + sx * f.r, f.z + sz * f.r) + 0.8, f.z + sz * f.r, { dx: -sx, dz: -sz, power: 0.8, n: 10 });
            g.bus.emit('foeAct', { foe: f, kind: 'crash' });
            f.kx = -sx * 6;
            f.kz = -sz * 6;
            g.afflict(f, 'rusty', 1.6);
            go(f, 'crash');
            return;
          }
        }
        m.lastX = f.x;
        m.lastZ = f.z;
        // by distance, not time: hyped or damp, it stops where the lane does
        if (Math.hypot(f.x - m.fromX, f.z - m.fromZ) > m.len - 0.8 || f.st > (2 * m.len) / CHARGE_SPEED) go(f, 'rest');
        return;
      }
      case 'steam': {
        stand(f);
        if ((m.puffT = (m.puffT ?? 0) - dt) <= 0) {
          m.puffT = 0.05;
          // rolls out until it fills the whole cone, so what you see is what scalds
          const a = f.yaw + g.rng.range(-0.62, 0.62);
          const d = f.r + 0.2 + g.rng.range(0, 0.85) * CONE * clamp(f.st / 0.25, 0.1, 1);
          g.fx.burst('steam', f.x + Math.sin(a) * d, g.land.heightAt(f.x + Math.sin(a) * d, f.z + Math.cos(a) * d) + 0.5, f.z + Math.cos(a) * d, { dx: Math.sin(a) * 2.6, dz: Math.cos(a) * 2.6, power: 0.4, n: 5 });
        }
        if (f.st > (m.bit ?? 0) * 0.42 && m.bit < 2 && g.heroInFan(f.x, f.z, f.yaw, CONE + f.r, CONE_ARC) && g.land.sight(f.x, f.z, g.hero.x, g.hero.z)) {
          m.bit++;
          g.hurtHero(f.bite * 0.55, f, sx, sz, { push: 7, status: 'damp' });
        }
        if (f.st > STEAM_LEN) go(f, 'rest');
        return;
      }
      case 'crash':
      case 'rest':
        stand(f);
        if (f.st > (f.state === 'crash' ? 1.7 : 1)) {
          go(f, 'idle');
          tired(f, g, 0.7, 1.8);
        }
        return;
      default: {
        const gap = stalk(f, g, f.def.speed, 0.7, 0.5);
        face(f, g, dt, 0.3, 2.2);
        if (!ready(f, g) || !g.land.sight(f.x, f.z, g.hero.x, g.hero.z)) return;
        const near = gap < 2.3;
        if ((near || (gap > 2.6 && gap < 7)) && g.claim(f, 'melee', 2.2)) {
          m.plan = near ? 2 : 1;
          m.len = clamp(gap + 3.2, 5, CHARGE_LEN);
          go(f, 'wind');
          g.bus.emit('tell', { foe: f, kind: m.plan === 1 ? 'charge' : 'steam' });
        }
      }
    }
  },
});
