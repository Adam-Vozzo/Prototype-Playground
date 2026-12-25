/** Chute: a rubbish-chute hatch that came away from its landing. Something keeps falling down it. */
import { clamp, easeIn, easeOut } from '../core/math';
import type { Foe, FoeDef } from '../core/types';
import { Shape } from '../look/mesh';
import type { Stage } from '../look/stage';
import { drift, face, go, habit, Machine, sign, signOf, staff, staffModel, stand, unsign } from './machine';

const WIND = 0.95;
const OPEN = 3;
const SHUT = 2.4;
const BATCH = 3;
/** Never more than this many of its own about, nor this many in all. */
const MINE = 6;
const TOTAL = 12;

const model = staffModel({
  root: {},
  duct: {
    parent: 'root', at: [0, 0, 0],
    shape: new Shape()
      .box(1.2, 0.2, 0.96, { at: [0, 0.1, 0], color: 0x5e5a5c, top: 0x8c8688, tile: 'concrete' })
      .box(1.04, 1.2, 0.72, { at: [0, 0.78, -0.06], color: 0x6b7680, top: 0xa9b7c0, tile: 'steel' })
      .cyl(0.36, 0.42, 0.42, { at: [0, 1.38, -0.08], base: true, sides: 7, color: 0x7c8890, top: 0xb4c2ca, tile: 'corrugated' })
      .cyl(0.43, 0.43, 0.1, { at: [0, 1.76, -0.08], sides: 7, color: 0x4c5358, tile: 'steel' }),
  },
  // the way down. Dark, and warm further in
  throat: { parent: 'duct', at: [0, 0.8, 0.31], shape: new Shape().box(0.84, 0.72, 0.04, { color: 0x1a1210, tile: 'plain' }).box(0.6, 0.4, 0.05, { at: [0, -0.04, 0], color: 0xff8a3a, glow: 0.9, tile: 'plain' }).box(0.36, 0.2, 0.06, { at: [0, -0.06, 0], color: 0xffe08a, glow: 1, tile: 'plain' }) },
  lid: {
    parent: 'duct', at: [0, 0.42, 0.34],
    shape: new Shape()
      .box(0.94, 0.8, 0.1, { at: [0, 0.4, 0.04], color: 0xffffff, tile: 'hazard' })
      .box(0.6, 0.09, 0.12, { at: [0, 0.68, 0.13], color: 0x2c2a2c, tile: 'chrome' }),
  },
  // cheeks, so the open lid is a scoop
  scoop: { parent: 'lid', at: [0, 0, 0], shape: new Shape().box(0.05, 0.5, 0.26, { at: [0.42, 0.3, -0.1], color: 0x8894a0, tile: 'steel' }).box(0.05, 0.5, 0.26, { at: [-0.42, 0.3, -0.1], color: 0x8894a0, tile: 'steel' }) },
  eyeL: { parent: 'duct', at: [0.3, 1.36, 0.28], shape: new Shape().cyl(0.12, 0.15, 0.12, { rot: [1.2, 0, 0], sides: 6, color: 0xeaf6ff, glow: 1, tile: 'plain' }) },
  eyeR: { parent: 'duct', at: [-0.3, 1.36, 0.28], shape: new Shape().cyl(0.1, 0.13, 0.12, { rot: [1.2, 0, 0], sides: 6, color: 0xff5a40, glow: 1, tile: 'plain' }) },
  bags: { parent: 'root', at: [0, 0, 0], shape: new Shape().lump(0.3, { at: [0.72, 0.2, 0.16], color: 0x3c3540, top: 0x7c7084, tile: 'rubber' }).lump(0.22, { at: [-0.7, 0.16, 0.3], color: 0x54483a, top: 0xa08a68, tile: 'cardboard' }) },
});

const isOpen = (f: Foe): boolean => f.state === 'open';

class ChuteView extends Machine<Exclude<keyof typeof model.parts & string, 'root'>> {
  private lid = 0;
  constructor(stage: Stage, f: Foe) {
    super(model, stage, f);
    this.stride = 0;
    this.give = 0.25;
  }
  protected move(f: Foe, _dt: number, t: number): void {
    const { n } = this;
    const idle = 1 - this.alert;
    const w = this.tell;
    // bored: the lid lifts an inch, breathes out, and drops
    const burp = habit(t, 4.6, 0.7, this.rnd(1) * 4.6);
    let open = 0.12 * Math.sin(burp * Math.PI) + 0.03 * Math.max(0, drift(t * 2, this.rnd(2) * 9));
    if (f.state === 'wind') {
      // something's coming down: the duct bulges and the lid chatters
      open = 0.1 * w + Math.max(0, Math.sin(f.st * 38)) * 0.14 * w;
      n.duct.scale.set(1 + 0.12 * w, 1 - 0.1 * w + Math.sin(f.st * 19) * 0.03, 1 + 0.12 * w);
    }
    if (isOpen(f)) {
      open = f.st < 0.12 ? easeOut(f.st / 0.12) * 1.1 : 1 + Math.sin(f.st * 16) * 0.08 * Math.exp(-f.st * 4);
      if (f.st > OPEN - 0.3) open *= 1 - easeIn(clamp((f.st - OPEN + 0.3) / 0.3, 0, 1));
      const pant = f.mem.dry ? Math.sin(t * 8) * 0.03 : Math.sin(t * 5) * 0.02;
      n.duct.scale.set(1 - pant, 1 + pant, 1 - pant);
      const cough = Math.exp(-((f.st % 0.22) * 14)) * (f.st < 0.66 ? 1 : 0);
      n.duct.rotation.x = 0.16 * cough;
      n.duct.scale.y += 0.1 * cough;
    }
    this.lid = open;
    n.lid.rotation.x = 1.75 * this.lid;
    n.throat.scale.setScalar(this.lid > 0.02 ? 1 : 0.94);
    n.eyeL.scale.setScalar(1 + 0.25 * w - 0.25 * idle);
    n.eyeR.scale.setScalar(0.8 + 0.5 * w - (habit(t, 1.8, 0.12, this.rnd(3)) ? 0.5 : 0) - 0.2 * idle);
    n.bags.scale.y = 1 + Math.sin(t * 1.7) * 0.03;
  }
}

export const chute: FoeDef = staff({
  kind: 'chute', name: 'Chute', role: 'spawner', toughness: 5, bite: 0, speed: 0, r: 0.66, h: 1.8, mass: Infinity, cost: 4, overtime: 14, stuff: 'metal', startle: 0.5,
  view: (stage, f) => new ChuteView(stage, f),
  init(f) {
    f.mem.left = f.promoted ? 15 : 9;
  },
  guard(f, g, amount, dx, dz) {
    if (isOpen(f)) return amount;
    // shut, it's half an inch of steel. Something still gets through
    g.bus.emit('clang', { foe: f, x: f.x - dx * f.r, z: f.z - dz * f.r });
    return amount * 0.2;
  },
  think(f, g, dt) {
    const m = f.mem;
    stand(f);
    switch (f.state) {
      case 'wind': {
        f.tell = Math.min(1, f.st / WIND);
        for (let i = 0; i < m.batch; i++) signOf(f, `spot${i}`)?.set(f.tell);
        if (f.tell < 1) return;
        f.tell = 0;
        m.out = 0;
        go(f, 'open');
        g.bus.emit('foeAct', { foe: f, kind: 'open' });
        return;
      }
      case 'open':
        while (m.out < m.batch && f.st > 0.06 + m.out * 0.22) {
          const i = m.out++;
          unsign(f, `spot${i}`);
          const mx = f.x + Math.sin(f.yaw) * 0.6;
          const mz = f.z + Math.cos(f.yaw) * 0.6;
          const q = g.spawn('meter', mx, mz, { enc: f.enc, awake: true });
          Object.assign(q.mem, { met: 1, chute: f.id, fromX: mx, fromZ: mz, toX: m[`x${i}`], toZ: m[`z${i}`], readyAt: g.time + 1 });
          q.away = true;
          q.yaw = f.yaw;
          go(q, 'tossed');
          m.left--;
          g.fx.burst('smoke', mx, g.land.heightAt(mx, mz) + 0.9, mz, { dx: Math.sin(f.yaw), dz: Math.cos(f.yaw), power: 0.3, n: 4 });
          g.bus.emit('foeAct', { foe: f, kind: 'cough' });
        }
        // once it's empty it can only stand there with its mouth open
        m.dry = m.left <= 0 ? 1 : 0;
        if (f.st > OPEN && !m.dry) {
          go(f, 'idle');
          g.bus.emit('foeAct', { foe: f, kind: 'shut' });
        }
        return;
      default: {
        // the base grinds round to keep its mouth toward you
        face(f, g, dt, 0.3, 1.1);
        if (f.st < SHUT) return;
        let mine = 0;
        let all = 0;
        for (const q of g.foes) {
          if (q.dead || !q.awake) continue;
          all++;
          if (q.mem.chute === f.id) mine++;
        }
        const n = Math.min(BATCH, MINE - mine, TOTAL - all, m.left);
        if (n <= 0) return;
        m.batch = 0;
        for (let i = 0; i < n; i++) {
          for (let tries = 0; tries < 6; tries++) {
            const a = f.yaw + (i - (n - 1) / 2) * 0.75 + g.rng.range(-0.25, 0.25) * (1 + tries);
            const r = g.rng.range(1.9, 3) - tries * 0.12;
            const x = f.x + Math.sin(a) * r;
            const z = f.z + Math.cos(a) * r;
            if (!g.land.sight(f.x, f.z, x, z)) continue;
            m[`x${m.batch}`] = x;
            m[`z${m.batch}`] = z;
            sign(f, `spot${m.batch}`, g.fx.circle(x, z, 0.42, 0xf0c040));
            m.batch++;
            break;
          }
        }
        if (!m.batch) return;
        go(f, 'wind');
        g.bus.emit('tell', { foe: f, kind: 'cough' });
      }
    }
  },
});
