import { hapticTick } from '../../../lib/haptics';
import type { Sound } from '../sound';
import { clamp, dice, lantern, mix, type Finger, type Run, type Toy } from '../toy';
import { levels } from './levels';
import { BEAM, Canoe, HULL, River, STEP, feel, type PaddleLevel, type Vec } from './sim';

interface Look {
  land: string; tuft: string; tree: [string, string, string]; bank: string; sand: string;
  shallow: string; water: string; deep: string; foam: string; reeds?: boolean;
}

const looks: Look[] = [
  { land: '#7f9d5c', tuft: '#92b069', tree: ['#4d7049', '#668c54', '#86a964'], bank: '#5b6f43', sand: '#d9c691', shallow: '#76b5a6', water: '#4c9a97', deep: '#3d8689', foam: '#eaf6ec' },
  { land: '#8c9a4c', tuft: '#b0b259', tree: ['#6d7a3a', '#8b9645', '#b3b35a'], bank: '#5e6a34', sand: '#8f8a4b', shallow: '#6d9c7e', water: '#4b8272', deep: '#3d7066', foam: '#eef3d6', reeds: true },
  { land: '#6c9560', tuft: '#82a96c', tree: ['#3f6a50', '#54835a', '#75a267'], bank: '#4b6a48', sand: '#cdbf92', shallow: '#63abab', water: '#378c97', deep: '#2a7685', foam: '#f2fbf6' },
  { land: '#76745f', tuft: '#8b8a6d', tree: ['#46594f', '#5a6f5b', '#77876a'], bank: '#4b4a42', sand: '#a39a84', shallow: '#5b97a5', water: '#33748a', deep: '#265f76', foam: '#f4fafa' },
  { land: '#6c9560', tuft: '#82a96c', tree: ['#3f6a50', '#54835a', '#75a267'], bank: '#4b6a48', sand: '#cdbf92', shallow: '#5fa7a9', water: '#378c97', deep: '#2a7685', foam: '#f2fbf6' },
];

interface Tree { x: number; y: number; r: number; turn: number }
interface Ring { x: number; y: number; age: number; size: number; spin: number }
const STREAKS = 260;

/** Everything that doesn't move, worked out once per level. */
class Scenery {
  readonly water: Path2D[];
  readonly trees: Tree[] = [];
  readonly tufts: Tree[] = [];
  readonly rocks: { x: number; y: number; r: number; shape: Path2D; top: Path2D }[];

  constructor(river: River, look: Look) {
    const roll = dice(river.level.name.length * 977);
    const shore = (grow: number) => {
      const p = new Path2D();
      for (const [x, y, w] of river.line) if (w + grow > 0) { p.moveTo(x + w + grow, y); p.arc(x, y, w + grow, 0, 7); }
      return p;
    };
    this.water = [0.62, 0.3, 0, -0.45, -1.3].map(shore);
    const area = (river.right - river.left + 16) * (river.bottom - river.top + 16);
    for (let i = 0; i < area * 0.5; i++) {
      const x = mix(river.left - 8, river.right + 8, roll()), y = mix(river.top - 8, river.bottom + 8, roll());
      const inland = -river.depth(x, y, false);
      if (river.level.rocks.some(([rx, ry, r]) => Math.hypot(x - rx, y - ry) < r + 0.3)) continue;
      if (inland < 0.35 || inland > 12) continue;
      const r = 0.5 + roll() * 0.75;
      const crowd = this.trees.some((t) => Math.hypot(t.x - x, t.y - y) < (t.r + r) * 0.8);
      if (!look.reeds && inland > r + 0.35 && !crowd && roll() < 0.6) this.trees.push({ x, y, r, turn: roll() * 7 });
      else if (inland < (look.reeds ? 5 : 2.4) || roll() < 0.3) this.tufts.push({ x, y, r: 0.14 + roll() * 0.16, turn: roll() - 0.5 });
    }
    if (look.reeds) {
      for (const [x, y, w] of river.line) {
        for (let k = 0; k < 9; k++) {
          const a = roll() * 7, q = w + 0.15 + roll() * 0.8, px = x + Math.cos(a) * q, py = y + Math.sin(a) * q;
          if (river.depth(px, py, false) < -0.1) this.tufts.push({ x: px, y: py, r: 0.3 + roll() * 0.25, turn: roll() - 0.5 });
        }
      }
    }
    this.tufts.sort((a, b) => a.y - b.y);
    this.rocks = river.level.rocks.map(([x, y, r]) => {
      const bumps = Array.from({ length: 11 }, () => 0.93 + roll() * 0.12);
      const outline = (scale: number, ox: number, oy: number) => {
        const p = new Path2D();
        bumps.forEach((b, i) => {
          const a = (i / bumps.length) * Math.PI * 2;
          p[i ? 'lineTo' : 'moveTo'](x + ox + Math.cos(a) * r * b * scale, y + oy + Math.sin(a) * r * b * scale);
        });
        p.closePath();
        return p;
      };
      return { x, y, r, shape: outline(1.02, 0, 0), top: outline(0.72, -r * 0.1, -r * 0.13) };
    });
  }
}

const scenes = new Map<PaddleLevel, { river: River; scenery: Scenery }>();
function scene(level: PaddleLevel, look: Look) {
  let s = scenes.get(level);
  if (!s) {
    const river = new River(level);
    s = { river, scenery: new Scenery(river, look) };
    scenes.set(level, s);
  }
  return s;
}

class PaddleRun implements Run {
  time = 0;
  readonly canoe: Canoe;
  protected scale = 40;
  private readonly look: Look;
  private readonly scenery: Scenery;
  private readonly sound: Sound | null;
  private readonly calm: boolean;
  private readonly dusk: boolean;
  private camX: number;
  private camY: number;
  private originX = 0;
  private originY = 0;
  private clock = 0;
  private reachShown = 0;
  private readonly rings: Ring[] = [];
  private readonly wake: { x: number; y: number; a: number; age: number; v: number }[] = [];
  private readonly streaks: { x: number; y: number; life: number; u: number; v: number }[] = [];
  private readonly flowAt: [number, number] = [0, 0];

  constructor(level: PaddleLevel, look: Look, sound: Sound | null, calm: boolean) {
    const s = scene(level, look);
    this.look = look;
    this.scenery = s.scenery;
    this.canoe = new Canoe(s.river);
    this.sound = sound;
    this.calm = calm;
    this.dusk = level.river.length > 12;
    this.camX = this.canoe.x;
    this.camY = this.canoe.y;
  }

  get done() { return this.canoe.done; }
  note() { return `${this.canoe.strokes} ${this.canoe.strokes === 1 ? 'stroke' : 'strokes'}`; }

  /** Screen pixels to river units. */
  protected toRiver(f: Finger): Vec {
    return [(f.x - this.originX) / this.scale, (f.y - this.originY) / this.scale];
  }

  step(finger: Finger | null, fresh: boolean) {
    this.advance(finger && this.toRiver(finger), fresh);
  }

  protected advance(point: Vec | null, fresh: boolean) {
    const { canoe } = this, { blade } = canoe;
    if (this.done) point = null;
    if (fresh) blade.hold = 'air';
    const before = blade.hold, lit = canoe.lit.filter(Boolean).length;
    const oldX = blade.x, oldY = blade.y, oldPull = blade.pull;
    canoe.step(point);
    if (canoe.strokes > 0 && !this.done) this.time += STEP;

    if (blade.hold !== before) {
      if (blade.hold === 'water' && before !== 'solid') { this.sound?.dip(); this.ring(blade.x, blade.y, 0.5, 0); }
      if (blade.hold === 'solid') { this.sound?.clack(); if (this.sound) hapticTick(); }
      if (blade.hold === 'air' && before === 'water') this.ring(oldX, oldY, 0.45 + oldPull * 0.08, 1);
    } else if (blade.hold === 'water' && blade.pull > 1.6 && Math.random() < 0.09) this.ring(blade.x, blade.y, 0.25 + blade.pull * 0.06, 1);
    if (canoe.knock > 0.5) this.sound?.thud(canoe.knock);
    canoe.knock = 0;
    if (canoe.lit.filter(Boolean).length > lit) this.sound?.found();
    canoe.river.flow(canoe.x, canoe.y, this.flowAt);
    this.sound?.rush(clamp(Math.hypot(...this.flowAt) * 0.13 + (blade.hold === 'water' ? blade.pull * 0.08 : 0), 0, 1), clamp(blade.pull / 9, 0, 1));
  }

  private ring(x: number, y: number, size: number, spin: number) {
    this.rings.push({ x, y, age: 0, size, spin });
    if (this.rings.length > 40) this.rings.shift();
  }

  draw(ctx: CanvasRenderingContext2D, w: number, h: number, dt: number) {
    const { canoe, look, scenery } = this;
    this.clock += dt;
    this.scale = clamp(Math.min(w / 9.4, h / 13.5), 28, 74);
    const follow = 1 - Math.exp(-dt * 7);
    this.camX += (canoe.x - this.camX) * follow;
    this.camY += (canoe.y - this.camY) * follow;
    const S = this.scale;
    this.originX = w / 2 - this.camX * S;
    this.originY = h * 0.57 - this.camY * S;
    const left = -this.originX / S, top = -this.originY / S, right = left + w / S, bottom = top + h / S;
    const seen = (x: number, y: number, r: number) => x > left - r && x < right + r && y > top - r && y < bottom + r;

    ctx.fillStyle = look.land;
    ctx.fillRect(0, 0, w, h);
    ctx.save();
    ctx.translate(this.originX, this.originY);
    ctx.scale(S, S);
    ctx.lineCap = ctx.lineJoin = 'round';

    [look.bank, look.sand, look.shallow, look.water, look.deep].forEach((colour, i) => {
      ctx.fillStyle = colour;
      ctx.fill(scenery.water[i]);
    });
    this.drawFlow(ctx, left, top, right, bottom, dt);
    this.drawWake(ctx, dt);
    this.drawRings(ctx, dt);

    canoe.river.level.lanterns.forEach(([x, y], i) => {
      if (!seen(x, y, 3)) return;
      ctx.strokeStyle = 'rgba(255,236,190,.4)';
      ctx.lineWidth = 0.05;
      ctx.beginPath();
      ctx.arc(x, y, this.calm ? 1.2 : 0.75 + ((this.clock * 0.5) % 1) * 0.8, 0, 7);
      ctx.stroke();
      ctx.fillStyle = '#8b5a30';
      ctx.beginPath();
      ctx.ellipse(x, y + 0.36, 0.6, 0.3, 0, 0, 7);
      ctx.fill();
      lantern(ctx, x, y, 0.42, this.clock, canoe.lit[i]);
    });

    for (const rock of scenery.rocks) if (seen(rock.x, rock.y, rock.r + 1)) this.drawRock(ctx, rock);
    if (this.dusk) this.drawCarousel(ctx);
    if (canoe.river.level.boom) this.drawBoom(ctx, canoe.river.level.boom);
    this.drawCanoe(ctx);
    this.drawPlants(ctx, seen);
    ctx.restore();

    if (this.dusk) {
      // The long river runs from afternoon into night.
      const t = clamp((-canoe.y - 14) / 66, 0, 1);
      ctx.globalCompositeOperation = 'multiply';
      ctx.fillStyle = `rgb(${mix(255, 98, t)},${mix(255, 92, t)},${mix(255, 158, t)})`;
      ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'source-over';
      if (t > 0.3) this.drawLights(ctx, S, (t - 0.3) / 0.7);
    }
  }

  private drawFlow(ctx: CanvasRenderingContext2D, left: number, top: number, right: number, bottom: number, dt: number) {
    const { river } = this.canoe, still = river.level.flow === 0;
    const wanted = still ? 50 : STREAKS;
    while (this.streaks.length < wanted) this.streaks.push({ x: 0, y: 0, life: -1, u: 0, v: 0 });
    const paths = [new Path2D(), new Path2D(), new Path2D()];
    for (const p of this.streaks) {
      p.life -= dt;
      if (p.life <= 0 || p.x < left - 1 || p.x > right + 1 || p.y < top - 1 || p.y > bottom + 1) {
        p.x = mix(left - 1, right + 1, Math.random());
        p.y = mix(top - 1, bottom + 1, Math.random());
        p.life = river.depth(p.x, p.y) > 0.1 ? 0.7 + Math.random() * 2 : 0.02;
        p.u = p.v = 0;
        continue;
      }
      river.flow(p.x, p.y, this.flowAt);
      const [u, v] = this.flowAt;
      p.x += (u + (still ? 0.12 : 0)) * dt;
      p.y += v * dt;
      if (river.depth(p.x, p.y) < 0.05) { p.life = 0; continue; }
      p.u = mix(p.u, u, 0.2); p.v = mix(p.v, v, 0.2);
      const speed = Math.hypot(p.u, p.v);
      const path = paths[p.life < 0.3 ? 0 : speed > 1.7 ? 2 : speed > 0.7 ? 1 : 0];
      const long = still ? 0 : 0.3;
      path.moveTo(p.x, p.y);
      path.lineTo(p.x - p.u * long - (still ? 0.25 : 0.05), p.y - p.v * long);
    }
    ctx.strokeStyle = this.look.foam;
    [[0.2, 0.035], [0.42, 0.05], [0.8, 0.07]].forEach(([alpha, width], i) => {
      ctx.globalAlpha = alpha;
      ctx.lineWidth = width;
      ctx.stroke(paths[i]);
    });
    ctx.globalAlpha = 1;
  }

  private drawWake(ctx: CanvasRenderingContext2D, dt: number) {
    const { canoe, wake } = this, speed = canoe.speed;
    const s = Math.sin(canoe.angle), c = Math.cos(canoe.angle);
    const last = wake[wake.length - 1], x = canoe.x - s * 1.2, y = canoe.y + c * 1.2;
    if (!last || Math.hypot(last.x - x, last.y - y) > 0.22) wake.push({ x, y, a: Math.atan2(canoe.vx, -canoe.vy), age: 0, v: speed });
    for (const p of wake) {
      p.age += dt;
      canoe.river.flow(p.x, p.y, this.flowAt);
      p.x += this.flowAt[0] * dt; p.y += this.flowAt[1] * dt;
    }
    while (wake.length && (wake[0].age > 1.3 || wake.length > 60)) wake.shift();
    ctx.strokeStyle = this.look.foam;
    ctx.lineWidth = 0.06;
    for (const side of [-1, 1]) {
      for (let i = 1; i < wake.length; i++) {
        const p = wake[i - 1], q = wake[i];
        const spread = (k: typeof p) => side * (0.22 + k.age * 0.55);
        ctx.globalAlpha = clamp(q.v / 4, 0, 1) * 0.55 * (1 - q.age / 1.3);
        ctx.beginPath();
        ctx.moveTo(p.x + Math.cos(p.a) * spread(p), p.y + Math.sin(p.a) * spread(p));
        ctx.lineTo(q.x + Math.cos(q.a) * spread(q), q.y + Math.sin(q.a) * spread(q));
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }

  private drawRings(ctx: CanvasRenderingContext2D, dt: number) {
    ctx.strokeStyle = this.look.foam;
    for (const r of this.rings) {
      r.age += dt;
      this.canoe.river.flow(r.x, r.y, this.flowAt);
      r.x += this.flowAt[0] * dt; r.y += this.flowAt[1] * dt;
      const t = r.age / 0.9;
      if (t >= 1) continue;
      ctx.globalAlpha = 0.75 * (1 - t);
      ctx.lineWidth = 0.07 * (1 - t * 0.5);
      ctx.beginPath();
      // Spent strokes leave a pair of little whirlpools, as real ones do.
      if (r.spin) for (const k of [0, Math.PI]) {
        const a = k + r.age * 5;
        ctx.moveTo(r.x + Math.cos(a) * r.size * (0.5 + t * 0.6), r.y + Math.sin(a) * r.size * (0.5 + t * 0.6));
        ctx.arc(r.x, r.y, r.size * (0.5 + t * 0.6), a, a + 2.1);
      } else ctx.arc(r.x, r.y, r.size * (0.4 + t * 1.6), 0, 7);
      ctx.stroke();
    }
    while (this.rings.length && this.rings[0].age > 0.9) this.rings.shift();
    ctx.globalAlpha = 1;
  }

  private drawRock(ctx: CanvasRenderingContext2D, rock: Scenery['rocks'][number]) {
    const { x, y, r } = rock;
    this.canoe.river.flow(x + r + 0.35, y, this.flowAt);
    const rush = Math.hypot(...this.flowAt);
    ctx.fillStyle = 'rgba(12,44,54,.3)';
    ctx.beginPath();
    ctx.ellipse(x + 0.12, y + 0.2, r * 1.09, r * 1.07, 0, 0, 7);
    ctx.fill();
    if (rush > 0.4) {
      ctx.strokeStyle = this.look.foam;
      ctx.globalAlpha = clamp(rush * 0.4, 0, 0.9);
      ctx.lineWidth = 0.13;
      ctx.beginPath();
      const from = Math.atan2(-this.flowAt[1], -this.flowAt[0]);
      ctx.arc(x, y, r * 1.08 + 0.04 * Math.sin(this.clock * 5 + x), from - 1.3, from + 1.3);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = '#6f7470';
    ctx.fill(rock.shape);
    ctx.fillStyle = '#9ba097';
    ctx.fill(rock.top);
    if (r > 0.9) {
      ctx.fillStyle = '#7e9860';
      ctx.beginPath();
      ctx.ellipse(x + r * 0.2, y - r * 0.28, r * 0.33, r * 0.2, 0.5, 0, 7);
      ctx.fill();
    }
  }

  private drawBoom(ctx: CanvasRenderingContext2D, [ax, ay, bx, by]: readonly [number, number, number, number]) {
    const line = (colour: string, width: number, lift: number) => {
      ctx.strokeStyle = colour;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(ax, ay + lift);
      ctx.lineTo(bx, by + lift);
      ctx.stroke();
    };
    line('rgba(12,44,54,.3)', 0.5, 0.14);
    line('#6d4a2c', 0.46, 0);
    line('#96693f', 0.2, -0.07);
  }

  private drawCanoe(ctx: CanvasRenderingContext2D) {
    const { canoe } = this, { blade } = canoe;
    const inWater = blade.hold === 'water', up = blade.hold === 'air' || blade.hold === 'canoe';
    const s = Math.sin(canoe.angle), c = Math.cos(canoe.angle);
    const bx = blade.x - canoe.x, by = blade.y - canoe.y;
    // Blade position in the canoe's own frame.
    let across = bx * c + by * s, along = bx * s - by * c;
    if (blade.hold === 'air') { across = 1.05; along = 0.55; }

    if (blade.hold === 'water' || blade.hold === 'solid') this.drawBlade(ctx, canoe.x, canoe.y, blade.x, blade.y, inWater);

    ctx.save();
    ctx.translate(canoe.x, canoe.y);
    ctx.rotate(canoe.angle);
    const hull = (scale: number) => {
      const b = BEAM * scale, l = (HULL + 0.12) * (0.4 + scale * 0.6);
      ctx.beginPath();
      ctx.moveTo(0, -l);
      ctx.bezierCurveTo(b * 1.05, -l * 0.55, b * 1.05, l * 0.55, 0, l);
      ctx.bezierCurveTo(-b * 1.05, l * 0.55, -b * 1.05, -l * 0.55, 0, -l);
    };
    ctx.save();
    ctx.translate(0.1, 0.12);
    hull(1.22);
    ctx.fillStyle = 'rgba(12,44,54,.28)';
    ctx.fill();
    ctx.restore();
    hull(1.25); ctx.fillStyle = '#a93a2c'; ctx.fill();
    hull(1.12); ctx.fillStyle = '#e8d3a4'; ctx.fill();
    hull(0.94); ctx.fillStyle = '#7d3a28'; ctx.fill();
    ctx.strokeStyle = '#d9b97f';
    ctx.lineWidth = 0.1;
    ctx.beginPath();
    for (const [y, half] of [[-0.85, 0.3], [0.8, 0.31]]) { ctx.moveTo(-half, y); ctx.lineTo(half, y); }
    ctx.stroke();

    // The paddler turns towards the blade.
    const twist = clamp(Math.atan2(along, Math.abs(across)) * Math.sign(across || 1) * -0.35, -0.5, 0.5);
    ctx.save();
    ctx.rotate(twist);
    ctx.fillStyle = '#c98f16';
    ctx.beginPath(); ctx.ellipse(0, 0.08, 0.37, 0.27, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#f0b429';
    ctx.beginPath(); ctx.ellipse(0, 0.03, 0.36, 0.25, 0, 0, 7); ctx.fill();
    ctx.restore();

    const d = Math.hypot(across, along) || 1, ux = across / d, uy = -along / d;
    const top = [ux * -0.35, uy * -0.35 - 0.08], low = [ux * Math.min(0.62, d * 0.5), uy * Math.min(0.62, d * 0.5) - 0.02];
    ctx.strokeStyle = '#f0b429';
    ctx.lineWidth = 0.15;
    ctx.beginPath();
    ctx.moveTo(-0.24 * Math.sign(across || 1), 0.03); ctx.lineTo(top[0], top[1]);
    ctx.moveTo(0.24 * Math.sign(across || 1), 0.03); ctx.lineTo(low[0], low[1]);
    ctx.stroke();
    ctx.strokeStyle = '#c08a4e';
    ctx.lineWidth = 0.085;
    ctx.beginPath(); ctx.moveTo(top[0], top[1]); ctx.lineTo(across, -along); ctx.stroke();
    ctx.fillStyle = '#c8372d';
    ctx.beginPath(); ctx.arc(0, -0.04, 0.2, 0, 7); ctx.fill();
    ctx.strokeStyle = '#e4574a'; ctx.lineWidth = 0.05;
    ctx.beginPath(); ctx.arc(0, -0.04, 0.13, 0, 7); ctx.stroke();
    ctx.fillStyle = '#f6e6cf';
    ctx.beginPath(); ctx.arc(0, -0.04, 0.065, 0, 7); ctx.fill();
    ctx.restore();
    if (up) this.drawBlade(ctx, canoe.x, canoe.y, canoe.x + across * c + along * s, canoe.y + across * s - along * c, false);
    this.drawReach(ctx);
  }

  private drawBlade(ctx: CanvasRenderingContext2D, cx: number, cy: number, x: number, y: number, wet: boolean) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.atan2(y - cy, x - cx));
    if (wet) {
      const load = this.canoe.blade.pull / feel.bladeMost;
      ctx.fillStyle = this.look.foam;
      ctx.globalAlpha = 0.15 + load * 0.5;
      ctx.beginPath(); ctx.ellipse(0, 0, 0.5 + load * 0.3, 0.4 + load * 0.3, 0, 0, 7); ctx.fill();
      ctx.globalAlpha = 0.75;
    }
    ctx.fillStyle = wet ? '#d9973a' : '#f2b13f';
    ctx.beginPath(); ctx.ellipse(0.05, 0, 0.4, 0.17, 0, 0, 7); ctx.fill();
    ctx.restore();
  }

  /** Show how far the arm goes, only while you are asking for more. */
  private drawReach(ctx: CanvasRenderingContext2D) {
    const { canoe } = this;
    const stretched = canoe.blade.hold !== 'air' && Math.hypot(canoe.blade.x - canoe.x, canoe.blade.y - canoe.y) > feel.reach - 0.25;
    this.reachShown += ((stretched ? 1 : 0) - this.reachShown) * 0.15;
    if (this.reachShown < 0.03) return;
    ctx.globalAlpha = this.reachShown * 0.4;
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 0.05;
    ctx.setLineDash([0.12, 0.22]);
    ctx.beginPath(); ctx.arc(canoe.x, canoe.y, feel.reach, 0, 7); ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
  }

  private drawPlants(ctx: CanvasRenderingContext2D, seen: (x: number, y: number, r: number) => boolean) {
    const { look, scenery } = this, sway = this.calm ? 0 : 1;
    const blades = new Path2D();
    for (const t of scenery.tufts) {
      if (!seen(t.x, t.y, 1)) continue;
      const lean = t.turn * 0.5 + 0.12 * sway * Math.sin(this.clock * 1.3 + t.x);
      for (const k of [-1, 0, 1]) {
        blades.moveTo(t.x + k * 0.07, t.y);
        blades.lineTo(t.x + k * 0.17 + lean * t.r * 2, t.y - t.r * (k ? 1.4 : 1.9));
      }
    }
    ctx.strokeStyle = look.tuft;
    ctx.lineWidth = 0.075;
    ctx.stroke(blades);
    for (const t of scenery.trees) {
      if (!seen(t.x, t.y, 1.6)) continue;
      ctx.fillStyle = 'rgba(20,40,34,.24)';
      ctx.beginPath(); ctx.arc(t.x + 0.2, t.y + 0.26, t.r, 0, 7); ctx.fill();
      look.tree.forEach((colour, i) => {
        const r = t.r * [1, 0.76, 0.42][i], o = t.r * [0, 0.12, 0.24][i];
        ctx.fillStyle = colour;
        ctx.beginPath();
        for (let k = 0; k < 7; k++) {
          const a = t.turn + (k / 7) * Math.PI * 2;
          const px = t.x - o + Math.cos(a) * r * 0.62, py = t.y - o * 1.2 + Math.sin(a) * r * 0.62;
          ctx.moveTo(px + r * 0.42, py);
          ctx.arc(px, py, r * 0.42, 0, 7);
        }
        ctx.arc(t.x - o, t.y - o * 1.2, r * 0.66, 0, 7);
        ctx.fill();
      });
    }
  }

  private carousel() {
    const rocks = this.canoe.river.level.rocks;
    return rocks[rocks.length - 1];
  }

  private drawCarousel(ctx: CanvasRenderingContext2D) {
    const [x, y, r] = this.carousel(), turn = this.calm ? 0 : this.clock * 0.35;
    if (Math.abs(y - this.canoe.y) > 20) return;
    ctx.fillStyle = '#6d5a3c';
    ctx.beginPath(); ctx.arc(x, y, r * 0.98, 0, 7); ctx.fill();
    for (let k = 0; k < 8; k++) {
      const a = turn + (k / 8) * Math.PI * 2;
      ctx.save();
      ctx.translate(x + Math.cos(a) * r * 0.9, y + Math.sin(a) * r * 0.9);
      ctx.rotate(a + Math.PI / 2);
      ctx.fillStyle = k % 2 ? '#f7efe2' : '#e9b7a0';
      ctx.beginPath(); ctx.ellipse(0, 0, 0.36, 0.13, 0, 0, 7); ctx.ellipse(0.36, 0, 0.15, 0.09, 0, 0, 7); ctx.fill();
      ctx.restore();
    }
    for (let k = 0; k < 16; k++) {
      const a = turn + (k / 16) * Math.PI * 2;
      ctx.fillStyle = k % 2 ? '#d8483c' : '#fbeecb';
      ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, r * 0.8, a, a + Math.PI / 8 + 0.01); ctx.fill();
    }
    ctx.fillStyle = '#e5b13e';
    ctx.beginPath(); ctx.arc(x, y, r * 0.13, 0, 7); ctx.fill();
  }

  private drawLights(ctx: CanvasRenderingContext2D, S: number, t: number) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const glow = (x: number, y: number, r: number, alpha: number) => {
      const px = this.originX + x * S, py = this.originY + y * S, g = ctx.createRadialGradient(px, py, 0, px, py, r * S);
      g.addColorStop(0, `rgba(255,190,96,${alpha * t})`);
      g.addColorStop(1, 'rgba(255,150,60,0)');
      ctx.fillStyle = g;
      ctx.fillRect(px - r * S, py - r * S, 2 * r * S, 2 * r * S);
    };
    const [x, y, r] = this.carousel();
    if (Math.abs(y - this.canoe.y) < 26) {
      glow(x, y, 8, 0.6);
      for (let k = 0; k < 16; k++) {
        const a = (this.calm ? 0 : this.clock * 0.35) + (k / 16) * Math.PI * 2;
        glow(x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8, 0.45, 0.9);
      }
    }
    for (const [lx, ly] of this.canoe.river.level.lanterns) if (Math.abs(ly - this.canoe.y) < 20) glow(lx, ly, 2.4, 0.42);
    glow(this.canoe.x, this.canoe.y, 2.6, 0.22);
    ctx.restore();
  }
}

/** The menu's canoe: ordinary strokes, picked by looking at where it's pointing. */
class PaddleDemo extends PaddleRun {
  private beat = 0;
  private side = 1;

  constructor() {
    super(pondForDemo, looks[0], null, false);
    this.scale = 30;
  }

  override get done() { return false; }

  override step() {
    const { canoe } = this;
    const LONG = 0.62, REST = 0.42;
    this.beat += STEP;
    if (this.beat > LONG + REST) {
      this.beat = 0;
      const home = Math.atan2(-canoe.x, 6);
      this.side = Math.sin(canoe.angle - home) > 0 ? 1 : -1;
    }
    const t = this.beat / LONG, s = Math.sin(canoe.angle), c = Math.cos(canoe.angle);
    const across = this.side * (0.85 + Math.max(0, t - 0.6) * 1.6), along = 1.9 - 3.6 * t;
    this.advance(t < 1 ? [canoe.x + across * c + along * s, canoe.y + across * s - along * c] : null, this.beat === 0);
  }
}

const pondForDemo: PaddleLevel = {
  name: 'Demo', hint: '', flow: 0, start: [0, 0, 0.2], lanterns: [],
  river: [[0, 12, 5], [0, -60, 4.6], [0, -130, 5]],
  rocks: [-6, -24, -43, -61, -80, -98].map((y, i) => [i % 2 ? -3.4 : 3.5, y, 0.9 + (i % 3) * 0.2] as const),
};

export const paddle: Toy = {
  id: 'paddle',
  name: 'Paddle',
  how: 'The glass is the water and your finger is the paddle.',
  desktop: 'Hold the mouse button to put the paddle in.',
  levels,
  play: (n, sound, calm) => new PaddleRun(levels[n], looks[n], sound, calm),
  demo: () => new PaddleDemo(),
};
