/** Geyser: a gas water heater with short legs and one idea. */
import { clamp, easeIn, easeOut } from '../core/math';
import type { Foe, FoeDef, Game } from '../core/types';
import { Shape } from '../look/mesh';
import type { Stage } from '../look/stage';
import { drift, face, go, habit, Machine, sign, signOf, staff, staffModel, stalk, stand, unsign, walk } from './machine';

const FUSE = 1.35;
const BLAST = 2.35;

const leg = () => new Shape().cyl(0.055, 0.05, 0.26, { at: [0, -0.12, 0], sides: 4, open: true, color: 0xa89060, tile: 'chrome' }).box(0.2, 0.1, 0.3, { at: [0, -0.24, 0.05], color: 0x4a4a50, top: 0x7c7c84, tile: 'grime' });
const pipe = (side: number) => new Shape().bar([0, 0, 0], [side * 0.18, -0.06, 0.02], 0.05, { color: 0xd0b070, tile: 'chrome' }).bar([side * 0.18, -0.04, 0.02], [side * 0.22, -0.36, 0.1], 0.05, { color: 0xa08048, top: 0xd8b878, tile: 'chrome' }).box(0.13, 0.1, 0.13, { at: [side * 0.22, -0.38, 0.1], color: 0xe6c070, tile: 'chrome' });

const model = staffModel({
  root: {},
  legL: { parent: 'root', at: [0.16, 0.3, 0], shape: leg() },
  legR: { parent: 'root', at: [-0.16, 0.3, 0], shape: leg() },
  tank: {
    parent: 'root', at: [0, 0.28, 0],
    shape: new Shape()
      .cyl(0.36, 0.38, 0.74, { base: true, sides: 8, color: 0xa8a69c, top: 0xe4e2d4, tile: 'enamel' })
      .cyl(0.2, 0.36, 0.16, { at: [0, 0.74, 0], base: true, sides: 8, color: 0xe4e2d4, tile: 'enamel' })
      .cyl(0.4, 0.4, 0.08, { at: [0, 0.1, 0], sides: 8, open: true, color: 0x5a88c8, tile: 'plain' }),
  },
  // red-hot seams, folded away until it lights
  seams: {
    parent: 'tank', at: [0, 0.4, 0],
    shape: new Shape().box(0.79, 0.1, 0.24, { color: 0xffa040, glow: 1, tile: 'plain' }).box(0.24, 0.1, 0.79, { color: 0xffa040, glow: 1, tile: 'plain' }).box(0.12, 0.72, 0.77, { color: 0xffd070, glow: 1, tile: 'plain' }).box(0.77, 0.72, 0.12, { color: 0xffd070, glow: 1, tile: 'plain' }),
  },
  // window with the pilot light in it, and a thermometer over the top like an eyebrow
  door: { parent: 'tank', at: [0, 0.34, 0.35], shape: new Shape().cyl(0.17, 0.19, 0.06, { rot: [1.57, 0, 0], sides: 7, color: 0x2a2826, tile: 'plain' }) },
  pilot: { parent: 'door', at: [0, -0.03, 0.05], shape: new Shape().cone(0.1, 0.22, { sides: 4, color: 0x5ab0ff, top: 0xeaf6ff, glow: 1, tile: 'plain' }) },
  gauge: { parent: 'tank', at: [0, 0.62, 0.35], shape: new Shape().box(0.3, 0.1, 0.05, { color: 0xffffff, tile: 'plain' }).box(0.09, 0.11, 0.055, { at: [0.1, 0, 0], color: 0xe04438, tile: 'plain' }) },
  flue: {
    parent: 'tank', at: [0, 0.88, 0],
    shape: new Shape().cyl(0.12, 0.12, 0.24, { at: [0, 0.1, 0], sides: 6, open: true, color: 0x98a4aa, tile: 'steel' }).cyl(0.12, 0.12, 0.34, { at: [0, 0.25, -0.1], rot: [-1.25, 0, 0], sides: 6, color: 0xc6d2d8, tile: 'steel' }).cyl(0.17, 0.17, 0.07, { at: [0, 0.31, -0.28], rot: [-1.25, 0, 0], sides: 6, color: 0x5c666c, tile: 'steel' }),
  },
  armL: { parent: 'tank', at: [0.36, 0.56, 0], shape: pipe(1) },
  armR: { parent: 'tank', at: [-0.36, 0.56, 0], shape: pipe(-1) },
  drip: { parent: 'armL', at: [0.22, -0.46, 0.1], shape: new Shape().box(0.08, 0.13, 0.08, { color: 0x9ad0f0, glow: 0.5, tile: 'plain' }) },
});

class GeyserView extends Machine<Exclude<keyof typeof model.parts & string, 'root'>> {
  constructor(stage: Stage, f: Foe) {
    super(model, stage, f);
    this.stride = 6.6;
    this.heatColor = 0xf0402c;
  }
  protected move(_f: Foe, _dt: number, t: number): void {
    const { n } = this;
    const k = clamp(this.speed / 2.6, 0, 1.2);
    const s = Math.sin(this.phase);
    const c = Math.cos(this.phase);
    const idle = 1 - this.alert;
    // a toddler's run, arms out
    n.legL.rotation.x = -s * 0.9 * k;
    n.legR.rotation.x = s * 0.9 * k;
    n.root.position.y += Math.abs(s) * 0.1 * k;
    n.root.rotation.z = c * 0.17 * k;
    n.tank.rotation.x = 0.2 * k;
    n.tank.rotation.y = s * 0.2 * k + this.look * 0.25;
    n.armL.rotation.z = 0.8 * k + s * 0.35 * k;
    n.armR.rotation.z = -0.8 * k + s * 0.35 * k;
    n.flue.rotation.x = -0.12 * k - s * 0.08 * k;
    // off duty: rocks on its heels, drips, relights itself now and then
    n.tank.rotation.z = drift(t * 1.1, this.rnd(1) * 9) * 0.09 * idle;
    const drop = habit(t, 1.6, 0.4, this.rnd(2) * 1.6);
    n.drip.position.y -= easeIn(drop) * 0.35;
    n.drip.scale.setScalar(idle > 0.5 ? (drop ? 1 : 0.4) : 0.001);
    const flick = 1 + Math.sin(t * 17 + this.rnd(3) * 6) * 0.12 + Math.sin(t * 29) * 0.08;
    n.pilot.scale.set(1 + this.alert * 0.3, flick * (0.8 + this.alert * 0.6), 1);
    n.gauge.rotation.z = -0.12 * idle + 0.25 * this.alert;

    // lit: swells in gulps, faster and faster. Slow pulses, well under three a second, until the last gasp
    const w = this.tell;
    if (w > 0) {
      const gulp = 0.5 + 0.5 * Math.sin(w * w * 24 - 1.57);
      const g = w * 0.42 + gulp * 0.1 * w;
      n.tank.scale.set(1 + g * 1.15, 1 + g * 0.55, 1 + g * 1.15);
      n.tank.rotation.z += Math.sin(t * 46) * 0.05 * w;
      n.flue.rotation.x = -0.7 * w;
      n.flue.position.y += 0.1 * w;
      n.armL.rotation.z = 1.5 * easeOut(w);
      n.armR.rotation.z = -1.5 * easeOut(w);
      n.legL.rotation.z = 0.35 * w;
      n.legR.rotation.z = -0.35 * w;
      n.gauge.rotation.z = 0.5;
      n.pilot.scale.setScalar(1.5 + w * 1.4);
      this.heat = w * (0.22 + 0.4 * gulp);
    }
    n.seams.scale.setScalar(w > 0.05 ? 0.98 + 0.05 * w : 0.5);
  }
  protected collapse(): void {
    this.n.seams.scale.setScalar(0.001);
    this.n.drip.scale.setScalar(0.001);
    this.n.tank.scale.setScalar(1);
  }
}

/** One light hit's worth, at this foe's strength. */
const unit = (f: Foe): number => f.hpMax / f.def.toughness / (f.promoted ? 4 : 1);
function scald(g: Game, f: Foe, r: number, hits: number): void {
  for (const q of g.foesIn(f.x, f.z, r)) {
    if (q === f) continue;
    const d = Math.hypot(q.x - f.x, q.z - f.z) || 1;
    g.hurtFoe(q, unit(f) * hits, (q.x - f.x) / d, (q.z - f.z) / d, { via: 'implant', push: 10, daze: 0.8 });
  }
}
function puff(g: Game, f: Foe, r: number): void {
  g.fx.burst('ember', f.x, f.y + 0.7, f.z, { power: 1, n: 14 });
  g.fx.burst('steam', f.x, f.y + 0.8, f.z, { power: 0.9, n: 14 });
  g.fx.ring(f.x, f.z, r, 0xffb060, 0.35);
  g.fx.mark('scorch', f.x, f.z, r * 0.7);
}

export const geyser: FoeDef = staff({
  kind: 'geyser', name: 'Geyser', role: 'exploder', toughness: 1.8, bite: 0.33, speed: 3.5, r: 0.42, h: 1.35, mass: 1.1, cost: 2, overtime: 6, stuff: 'metal',
  view: (stage, f) => new GeyserView(stage, f),
  think(f, g, dt) {
    const m = f.mem;
    if (f.state === 'wind') {
      f.tell = Math.min(1, f.st / FUSE);
      m.lit = f.tell;
      const h = g.hero;
      const d = Math.hypot(h.x - f.x, h.z - f.z) || 1;
      // still coming, slower, until it plants its feet for the last bit
      const k = f.tell < 0.7 ? 0.62 : 0;
      walk(f, g, (h.x - f.x) / d, (h.z - f.z) / d, f.def.speed * k, 0.1);
      face(f, g, dt, 0.12);
      const s = signOf(f, 'hit') ?? sign(f, 'hit', g.fx.circle(f.x, f.z, BLAST));
      s.move(f.x, f.z);
      s.set(f.tell);
      if (f.tell < 1) return;
      unsign(f, 'hit');
      g.bus.emit('foeAct', { foe: f, kind: 'burst' });
      puff(g, f, BLAST);
      g.impact(0.6, 0, 0);
      m.lit = 0;
      m.boom = 1;
      const sx = Math.sin(f.yaw);
      const sz = Math.cos(f.yaw);
      g.blast(f.x, f.z, BLAST, 'foe', f.bite, { push: 10 });
      scald(g, f, BLAST, 3);
      f.hp = Math.min(f.hp, 1);
      g.hurtFoe(f, 9, sx, sz, { via: 'implant', push: 0, quiet: true });
      return;
    }
    const gap = stalk(f, g, f.def.speed * (m.hot ? 1.12 : 1), 0.6, 0.6);
    face(f, g, dt, 0.12);
    if (gap < 1.7 && f.st > 0.25 && g.land.sight(f.x, f.z, g.hero.x, g.hero.z)) {
      // one or two lit at a time is a puzzle; four is a lottery
      let lit = 0;
      for (const q of g.foes) if (q !== f && !q.dead && q.kind === 'geyser' && q.state === 'wind') lit++;
      if (lit >= 2) {
        stand(f);
        return;
      }
      go(f, 'wind');
      g.bus.emit('tell', { foe: f, kind: 'fuse' });
    }
  },
  // put out while lit: it still goes off, a moment later, wherever you knocked it. Only the staff mind
  onDeath(f, g) {
    if (!((f.mem.lit ?? 0) > 0.12)) return;
    g.after(0.32, () => {
      if (!g.foes.includes(f)) return;
      g.bus.emit('foeAct', { foe: f, kind: 'pop' });
      puff(g, f, 1.8);
      g.impact(0.35, 0, 0);
      scald(g, f, 1.8, 2.2);
    });
  },
});
