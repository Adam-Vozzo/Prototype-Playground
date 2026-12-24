/** Digger: the tracks are dead, but the arm still works. Push, hook and haul the whole machine uphill. y points down. */
import { hapticTick } from '../../../lib/haptics';
import { round, Solids, trace, type Hit, type Solid, type Spot } from '../solids';
import type { Sound } from '../sound';
import { clamp, dice, mix, type Finger, type Run, type Toy } from '../toy';

const STEP = 1 / 120;
const SUB = 4;
const SIT = [0.44, 0.52] as const;
const TIP = 0.28;
/** The machine's outline, as circles: x, y, radius. */
const PARTS = [[-0.85, 0.42, 0.42], [0, 0.46, 0.38], [0.85, 0.42, 0.42], [-0.35, -0.55, 0.55]] as const;
const SHOULDER = [0.45, -0.25] as const;
const START = 0.84;
const feel = {
  gravity: 32,
  reach: 4.7,
  shortest: 0.9,
  /** Thumb travel to bucket travel. */
  gear: 1.3,
  /** The arm: how firmly it holds, and the most it can push. */
  firm: 3400,
  ease: 95,
  most: 112,
  /** How well the bucket and the tracks bite. */
  bite: 1.1,
  tracks: 0.85,
  /** Share of the arm's twist that reaches the body. Real diggers tip over far more. */
  twist: 0.3,
  upright: 7,
};

class Dig implements Run {
  time = 0;
  readonly done = false;
  score = 0;
  /** Where the bucket is asked to be, from the shoulder. */
  protected goalX = 2.6;
  protected goalY = -0.4;
  private w = 0;
  private h = 0;
  private s = 0;
  private x = 0;
  private y = -START;
  private a = 0;
  private vx = 0;
  private vy = 0;
  private va = 0;
  private ox = 2.6;
  private oy = -0.4;
  private tipX = 3;
  private tipY = -1.5;
  private biting = false;
  private camX = 0;
  private camY = -1;
  private last: Finger | null = null;
  private quiet = 0;
  private edge: Spot = [0, 0];
  private readonly solids = new Solids();
  private readonly ground: Solid[] = [];
  private readonly roll = dice(61);
  private readonly hit: Hit = { d: 0, nx: 0, ny: 0, solid: null };
  private readonly dust: { x: number; y: number; u: number; v: number; age: number }[] = [];
  private readonly sound: Sound | null;
  private readonly easy: boolean;

  constructor(sound: Sound | null, easy = false) {
    this.sound = sound;
    this.easy = easy;
    this.lay([[-12, -14], [-5, -14], [-4.4, -1], [-3.6, 0], [5, 0]]);
    this.grow(50);
  }

  note() { return ''; }
  reading() { return `${Math.max(0, Math.round(-this.y - START))} m`; }

  /** Ground under a line of points, carrying on from the last piece. */
  private lay(line: Spot[]) {
    const end = line[line.length - 1], floor = Math.max(...line.map((p) => p[1])) + 26, n = line.length;
    this.ground.push(this.solids.add([...line, [end[0], floor], [line[0][0], floor]], 0, [n - 1, n, n + 1]));
    this.edge = end;
  }

  private grow(to: number) {
    const { roll } = this;
    while (this.edge[0] < to) {
      const [x, y] = this.edge, n = this.ground.length, hard = Math.min(1, n / 26), up = (k: number) => y - k * mix(0.8, 1.25, hard);
      const at = (...line: Spot[]) => this.lay([[x, y], ...line.map(([px, py]) => [x + px, up(py)] as const)]);
      const bar = (px: number, py: number, long: number) => this.solids.add([[x + px, up(py)], [x + px + long, up(py)], [x + px + long, up(py) + 0.4], [x + px, up(py) + 0.4]], 1);
      const ball = (px: number, py: number, r: number, kind: number) => this.solids.add(round(x + px, up(py), r), kind);
      const pick = this.easy ? 0 : n < 9 ? n - 1 : 1 + Math.floor(roll() * 7);
      if (pick <= 0) at([3, 0.7], [5, 0.5], [8, 1.1]);
      else if (pick === 1) at([2, 0], [2, 1.2], [4.8, 1.2], [4.8, 2.5], [7.6, 2.5], [7.6, 3.9], [10.4, 3.9]);
      else if (pick === 2) at([3.4, 0], [3.4, 2.1], [4, 2.1], [4, 3.9], [7.6, 3.9]);
      else if (pick === 3) { // a pit with girders over it
        at([1.6, 0], [2.4, -2.6], [9.4, -2.9], [9.8, -0.6], [10.6, -0.6], [10.6, 1.7], [14, 1.7]);
        bar(3.6, 0.4, 2.1);
        bar(7, 1.1, 1.9);
      } else if (pick === 4) at([3.6, 0], [3.8, 2], [2.9, 2.5], [2.9, 3.3], [6.8, 3.3]); // hook over the lip
      else if (pick === 5) { // boulders
        at([2, 0.2], [9, 2.4], [11.5, 2.4]);
        ball(3.4, 1.2, 1.05, 2);
        ball(6.4, 2.3, 1.3, 2);
      } else if (pick === 6) { // posts
        at([1.8, 0], [2.2, -2.2], [3.4, -2.2], [3.4, 0.9], [4.2, 0.9], [4.2, -2], [6, -2], [6, 1.8], [6.8, 1.8], [6.8, -1.6], [8.8, -1.6], [8.8, 2.7], [12, 2.7]);
      } else { // a steep face with pegs to hook
        at([2.5, 0], [6.4, 5.2], [9.4, 5.2]);
        ball(2.5, 2.6, 0.3, 1);
        ball(4.4, 5.2, 0.3, 1);
      }
    }
  }

  step(finger: Finger | null, fresh: boolean) {
    if (!this.s) return;
    if (finger || this.time) this.time += STEP;
    this.quiet -= STEP;
    if (finger && this.last && !fresh) {
      this.goalX += ((finger.x - this.last.x) / this.s) * feel.gear;
      this.goalY += ((finger.y - this.last.y) / this.s) * feel.gear;
    }
    this.last = finger;
    const far = Math.hypot(this.goalX, this.goalY) || 1, fit = clamp(far, feel.shortest, feel.reach) / far;
    this.goalX *= fit;
    this.goalY *= fit;
    const k = 1 - Math.exp(-38 * STEP), nx = mix(this.ox, this.goalX, k), ny = mix(this.oy, this.goalY, k);
    const u = (nx - this.ox) / STEP, v = (ny - this.oy) / STEP;
    for (let i = 1; i <= SUB; i++) this.push(mix(this.ox, nx, i / SUB), mix(this.oy, ny, i / SUB), u, v, STEP / SUB);
    this.ox = nx;
    this.oy = ny;

    this.camX = mix(this.camX, this.x + clamp(this.vx * 0.08, -1, 1) + 0.4, 1 - Math.exp(-7 * STEP));
    this.camY = mix(this.camY, this.y, 1 - Math.exp(-(Math.abs(this.y - this.camY) > 4 ? 16 : 7) * STEP));
    this.score = Math.max(this.score, Math.round(-this.y - START));
    this.grow(this.x + 50);
    for (const d of this.dust) { d.age += STEP; d.x += d.u * STEP; d.y += d.v * STEP; d.v += 9 * STEP; }
    while (this.dust.length && this.dust[0].age > 0.6) this.dust.shift();
    this.sound?.rush(clamp(Math.hypot(u, v) / 60, 0, 0.35), 0.05 + clamp(Math.hypot(u, v) / 90, 0, 0.3));
  }

  /** Everything that happens in one small slice of time. */
  private push(ox: number, oy: number, u: number, v: number, dt: number) {
    const { hit } = this;
    let c = Math.cos(this.a), s = Math.sin(this.a);
    const rx = SHOULDER[0] * c - SHOULDER[1] * s, ry = SHOULDER[0] * s + SHOULDER[1] * c;
    const wantX = this.x + rx + ox, wantY = this.y + ry + oy, oldX = this.tipX, oldY = this.tipY;
    let dx = wantX - oldX, dy = wantY - oldY, bite = false, nx = 0, ny = 0;

    // The bucket heads for where it's wanted. Against a surface it sticks until pushed more along it than into it.
    if (this.solids.near(oldX, oldY, TIP + 0.03, hit)) {
      const into = -(dx * hit.nx + dy * hit.ny);
      if (into > 0) {
        bite = true;
        nx = hit.nx;
        ny = hit.ny;
        const along = -dx * ny + dy * nx, slip = Math.sign(along) * Math.max(0, Math.abs(along) - feel.bite * into);
        dx = -ny * slip;
        dy = nx * slip;
      }
    }
    const limit = Math.min(1, (70 * dt) / (Math.hypot(dx, dy) || 1));
    this.tipX += dx * limit;
    this.tipY += dy * limit;
    for (let i = 0; i < 2 && this.solids.near(this.tipX, this.tipY, TIP, hit); i++) {
      this.tipX += hit.nx * (TIP - hit.d);
      this.tipY += hit.ny * (TIP - hit.d);
      if (!bite) { bite = true; nx = hit.nx; ny = hit.ny; }
    }
    if (bite && !this.biting && this.quiet < 0) {
      const hard = Math.hypot(this.vx + u, this.vy + v);
      this.quiet = 0.12;
      if (hard > 4) { this.sound?.clack(); hapticTick(); this.puff(this.tipX, this.tipY, Math.min(7, hard / 4)); }
    }
    this.biting = bite;

    this.vy += feel.gravity * dt;
    if (bite) {
      // What the bucket can't do to the ground, it does to the digger.
      const slideX = (this.tipX - oldX) / dt, slideY = (this.tipY - oldY) / dt;
      const wx = feel.firm * (this.tipX - wantX) - feel.ease * (this.vx + u - slideX), wy = feel.firm * (this.tipY - wantY) - feel.ease * (this.vy + v - slideY);
      const out = Math.max(0, wx * nx + wy * ny), along = clamp(-wx * ny + wy * nx, -feel.bite * out, feel.bite * out);
      let fx = nx * out - ny * along, fy = ny * out + nx * along;
      const f = Math.max(1, Math.hypot(fx, fy) / feel.most);
      fx /= f; fy /= f;
      this.vx += fx * dt;
      this.vy += fy * dt;
      this.va += (rx * fy - ry * fx) * feel.twist * dt;
    }
    this.va -= (Math.sin(this.a) * feel.upright + this.va * 1.6) * dt;

    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.a += this.va * dt;
    c = Math.cos(this.a); s = Math.sin(this.a);
    for (const [px, py, r] of PARTS) {
      const qx = px * c - py * s, qy = px * s + py * c;
      if (!this.solids.near(this.x + qx, this.y + qy, r, hit)) continue;
      const { nx: ax, ny: ay } = hit, deep = r - hit.d, cx = qx - ax * r, cy = qy - ay * r;
      this.x += ax * deep * 0.6;
      this.y += ay * deep * 0.6;
      const sx = this.vx - this.va * cy, sy = this.vy + this.va * cx, into = sx * ax + sy * ay;
      if (into >= 0) continue;
      const lever = cx * ay - cy * ax, side = cx * ax + cy * ay, j = -into / (1 + lever * lever);
      const slide = -sx * ay + sy * ax, rub = clamp(-slide / (1 + side * side), -feel.tracks * j, feel.tracks * j);
      this.vx += ax * j - ay * rub;
      this.vy += ay * j + ax * rub;
      this.va += lever * j + side * rub;
      if (into < -6 && this.quiet < 0) { this.quiet = 0.12; this.sound?.thud(-into / 5); hapticTick(); this.puff(this.x + cx, this.y + cy, 6); }
    }
  }

  private puff(x: number, y: number, n: number) {
    for (let i = 0; i < n && this.dust.length < 60; i++) this.dust.push({ x, y, u: (Math.random() - 0.5) * 6, v: -Math.random() * 3, age: 0 });
  }

  draw(ctx: CanvasRenderingContext2D, w: number, h: number) {
    this.w = w;
    this.h = h;
    const s = (this.s = clamp(Math.min(this.w / 10.4, this.h / 14), 20, 56)), high = clamp(-this.camY / 130, 0, 1);
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, `hsl(${mix(198, 246, high)} ${mix(52, 44, high)}% ${mix(74, 24, high)}%)`);
    sky.addColorStop(1, `hsl(${mix(42, 330, high)} ${mix(70, 45, high)}% ${mix(86, 58, high)}%)`);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    for (const [depth, hue, light, base] of [[0.1, 200, 72, 0.62], [0.22, 190, 60, 0.74]]) {
      ctx.fillStyle = `hsl(${mix(hue, 262, high)} 25% ${mix(light, light / 2, high)}%)`;
      ctx.beginPath(); ctx.moveTo(0, h);
      for (let x = 0; x <= w + 14; x += 14) { const p = (x + this.camX * s * depth) / 130; ctx.lineTo(x, h * base - Math.abs(Math.sin(p) * 46 + Math.sin(p * 2.7) * 18)); }
      ctx.lineTo(w + 14, h); ctx.fill();
    }

    ctx.save();
    ctx.translate(w * SIT[0] - this.camX * s, h * SIT[1] - this.camY * s);
    ctx.scale(s, s);
    ctx.lineCap = ctx.lineJoin = 'round';
    const left = this.camX - (w * SIT[0]) / s - 1, right = this.camX + (w * (1 - SIT[0])) / s + 1;
    this.ground.forEach((solid, n) => {
      if (solid.box[2] < left || solid.box[0] > right) return;
      const hue = (28 + n * 9) % 360, line = solid.points.slice(0, -2);
      const follow = (down: number) => { ctx.beginPath(); line.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](x, y + down)); ctx.stroke(); };
      ctx.fillStyle = `hsl(${hue} 34% 36%)`;
      trace(ctx, solid.points); ctx.fill();
      ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 0.03; ctx.stroke(); // hides the joins
      ctx.save(); ctx.clip();
      ctx.strokeStyle = `hsl(${hue} 32% 31%)`; ctx.lineWidth = 0.5;
      for (const down of [2, 4.4, 7.2]) follow(down);
      ctx.strokeStyle = `hsl(${hue + 50} 38% 50%)`; ctx.lineWidth = 0.42;
      follow(0);
      ctx.restore();
      if (n > 1) this.buried(ctx, (solid.box[0] + solid.box[2]) / 2, line[0][1] + 3.6, n);
    });
    for (const q of this.solids.all) {
      if (!q.kind || q.box[2] < left || q.box[0] > right) continue;
      ctx.fillStyle = q.kind === 1 ? '#d9553b' : '#8d8a93';
      ctx.strokeStyle = q.kind === 1 ? '#8c2f22' : '#5f5c68';
      ctx.lineWidth = 0.1;
      trace(ctx, q.points); ctx.fill(); ctx.stroke();
      if (q.points.length > 4) continue;
      ctx.beginPath();
      for (let x = q.box[0] + 0.3; x < q.box[2] - 0.2; x += 0.5) { ctx.moveTo(x, q.box[1] + 0.1); ctx.lineTo(x + 0.2, q.box[3] - 0.1); }
      ctx.stroke();
    }
    ctx.fillStyle = '#e8d6b4';
    for (const d of this.dust) { ctx.globalAlpha = clamp(0.8 - d.age * 1.3, 0, 1); ctx.beginPath(); ctx.arc(d.x, d.y, 0.08 + d.age * 0.35, 0, 7); ctx.fill(); }
    ctx.globalAlpha = 1;
    this.machine(ctx);
    ctx.restore();
  }

  /** Things nobody has dug up yet. */
  private buried(ctx: CanvasRenderingContext2D, x: number, y: number, n: number) {
    const ink = '#29222e', what = n % 6;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(((n * 37) % 11) * 0.06 - 0.3);
    ctx.fillStyle = ctx.strokeStyle = '#efe3c6';
    ctx.lineWidth = 0.16;
    ctx.beginPath();
    if (what === 2) { // bones
      ctx.moveTo(-1.8, 0); ctx.quadraticCurveTo(0, -0.7, 1.7, 0);
      for (let i = -3; i <= 3; i++) { ctx.moveTo(i * 0.42, -0.32); ctx.quadraticCurveTo(i * 0.42 + 0.3, 0.3, i * 0.42, 0.75); }
      ctx.stroke();
      ctx.beginPath(); ctx.ellipse(2.1, 0.1, 0.55, 0.36, 0.2, 0, 7); ctx.fill();
      ctx.fillStyle = ink; ctx.beginPath(); ctx.arc(2.2, 0, 0.1, 0, 7); ctx.fill();
    } else if (what === 3) { // chest
      ctx.fillStyle = '#9c6a35'; ctx.fillRect(-0.8, -0.4, 1.6, 0.9);
      ctx.fillStyle = '#7b4f24'; ctx.arc(0, -0.4, 0.8, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#ffd35c'; ctx.fillRect(-0.14, -0.5, 0.28, 0.34);
    } else if (what === 4) { // a car, parked in 1974
      ctx.fillStyle = '#4f8fb0'; ctx.roundRect(-1.5, -0.3, 3, 0.7, 0.2); ctx.roundRect(-0.8, -0.85, 1.5, 0.7, 0.25); ctx.fill();
      ctx.fillStyle = ink;
      for (const e of [-0.85, 0.9]) { ctx.beginPath(); ctx.arc(e, 0.42, 0.3, 0, 7); ctx.fill(); }
    } else if (what === 5) { // a worm, reading
      ctx.strokeStyle = '#e88f98'; ctx.lineWidth = 0.4;
      ctx.moveTo(-1, 0.5); ctx.quadraticCurveTo(-0.5, 0.7, -0.3, 0.1); ctx.quadraticCurveTo(-0.1, -0.5, 0.2, -0.4); ctx.stroke();
      ctx.fillStyle = ink; ctx.beginPath(); ctx.arc(0.25, -0.46, 0.06, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.fillRect(0.6, -0.5, 0.5, 0.6);
      ctx.fillStyle = '#4f8fb0'; ctx.fillRect(1.1, -0.5, 0.08, 0.6);
    } else if (what === 0) { // another digger, much older
      ctx.fillStyle = ctx.strokeStyle = '#b08a3a'; ctx.lineWidth = 0.22;
      ctx.fillRect(-1, -0.6, 1.1, 0.8);
      ctx.moveTo(0, -0.3); ctx.lineTo(1, -1); ctx.lineTo(1.8, 0); ctx.stroke();
      ctx.fillStyle = '#4a3a2a'; ctx.beginPath(); ctx.roundRect(-1.2, 0.2, 1.7, 0.45, 0.2); ctx.fill();
    } else { // a door, with a light on behind it
      ctx.fillStyle = '#3d6f63'; ctx.fillRect(-0.6, -1.1, 1.2, 2.1);
      ctx.fillStyle = '#ffe6a3'; ctx.fillRect(-0.6, 0.94, 1.2, 0.1); ctx.arc(0.4, 0, 0.09, 0, 7); ctx.fill();
    }
    ctx.restore();
  }

  private machine(ctx: CanvasRenderingContext2D) {
    const c = Math.cos(this.a), s = Math.sin(this.a), ink = '#2c2430', paint = '#f5b921';
    const sx = this.x + SHOULDER[0] * c - SHOULDER[1] * s, sy = this.y + SHOULDER[0] * s + SHOULDER[1] * c;
    const dx = this.tipX - sx, dy = this.tipY - sy;
    // Two-part arm with the elbow up.
    const A = 2.6, B = 2.35, reach = clamp(Math.hypot(dx, dy), A - B + 0.01, A + B - 0.01), bend = Math.acos(clamp((A * A + reach * reach - B * B) / (2 * A * reach), -1, 1));
    const base = Math.atan2(dy, dx) + (dx >= 0 ? -bend : bend), ex = sx + Math.cos(base) * A, ey = sy + Math.sin(base) * A;

    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.a);
    ctx.fillStyle = ink;
    ctx.beginPath(); ctx.roundRect(-1.27, 0.02, 2.54, 0.82, 0.41); ctx.fill();
    ctx.fillStyle = '#6a6070';
    for (const e of [-0.85, -0.28, 0.28, 0.85]) { ctx.beginPath(); ctx.arc(e, 0.43, 0.2, 0, 7); ctx.fill(); }
    ctx.fillStyle = paint; ctx.strokeStyle = ink; ctx.lineWidth = 0.09;
    ctx.beginPath(); ctx.roundRect(-1.15, -0.5, 1.95, 0.6, 0.12); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.roundRect(-0.85, -1.2, 1.1, 0.85, 0.14); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#cdeaf2'; ctx.beginPath(); ctx.roundRect(-0.62, -1.06, 0.74, 0.56, 0.08); ctx.fill(); ctx.stroke();
    // The driver, more worried the faster you fall
    const scared = clamp(this.vy / 16, 0, 1);
    ctx.fillStyle = '#e9a97c'; ctx.beginPath(); ctx.arc(-0.24, -0.72, 0.2, 0, 7); ctx.fill();
    ctx.fillStyle = '#ff7a2e'; ctx.beginPath(); ctx.arc(-0.24, -0.79, 0.21, Math.PI, 0); ctx.fill();
    ctx.fillStyle = ink;
    for (const e of [-0.27, -0.13]) { ctx.beginPath(); ctx.arc(e, -0.72, 0.028 + scared * 0.02, 0, 7); ctx.fill(); }
    ctx.beginPath(); ctx.ellipse(-0.2, -0.61, 0.045, 0.012 + scared * 0.05, 0, 0, 7); ctx.fill();
    ctx.restore();

    for (const [colour, extra] of [[ink, 0.14], [paint, 0]] as const) {
      ctx.strokeStyle = colour;
      ctx.lineWidth = 0.36 + extra; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.stroke();
      ctx.lineWidth = 0.27 + extra; ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(this.tipX, this.tipY); ctx.stroke();
    }
    ctx.strokeStyle = '#d8dbe2'; ctx.lineWidth = 0.11;
    ctx.beginPath(); ctx.moveTo(mix(sx, ex, 0.35), mix(sy, ey, 0.35)); ctx.lineTo(mix(ex, this.tipX, 0.3), mix(ey, this.tipY, 0.3)); ctx.stroke();
    ctx.fillStyle = ink;
    for (const [x, y] of [[sx, sy], [ex, ey]]) { ctx.beginPath(); ctx.arc(x, y, 0.13, 0, 7); ctx.fill(); }
    // Bucket
    ctx.save();
    ctx.translate(this.tipX, this.tipY);
    ctx.rotate(Math.atan2(this.tipY - ey, this.tipX - ex) - Math.PI / 2);
    if (dx < 0) ctx.scale(-1, 1);
    ctx.fillStyle = this.biting ? '#a3a9b8' : '#757b8b'; ctx.strokeStyle = ink; ctx.lineWidth = 0.08;
    ctx.beginPath(); ctx.moveTo(0.28, -0.3); ctx.quadraticCurveTo(0.42, 0.3, -0.05, 0.3); ctx.lineTo(-0.42, 0.18); ctx.lineTo(-0.3, 0.02); ctx.lineTo(-0.2, -0.3); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
}

/** The menu's digger rows itself along. */
class DigDemo extends Dig {
  private t = 0;
  constructor() { super(null, true); }
  override step() {
    this.t += STEP;
    this.goalX = 0.2 + 2.7 * Math.cos(this.t * 3.4);
    this.goalY = 0.25 + 1.5 * Math.sin(this.t * 3.4);
    super.step(null, false);
  }
}

export const digger: Toy = {
  id: 'digger',
  name: 'Digger',
  how: 'The tracks are broken. Climb a mountain with nothing but the arm.',
  desktop: 'Hold the mouse button and move.',
  levels: [{ name: 'Digger', hint: 'Drag anywhere to move the bucket. Push off the ground, or hook a ledge and pull.' }],
  tally: (n) => `${n} m`,
  play: (_, sound) => new Dig(sound),
  demo: () => new DigDemo(),
};
