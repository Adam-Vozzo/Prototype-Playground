/** Under the Rug: your finger is a lump under a stair carpet, and a ball rides on top. World units, heights point up. */
import { hapticTick } from '../../../lib/haptics';
import type { Sound } from '../sound';
import { clamp, dice, mix, type Finger, type Run, type Toy } from '../toy';

const STEP = 1 / 120;
const R = 0.62;
/** Where the ball sits on screen, as a share of its size. */
const SIT = [0.42, 0.5] as const;
const feel = {
  gravity: 30,
  fastest: 34,
  bounce: 0.38,
  roll: 0.25,
  /** The lump's top sits this far above your finger, so you can see it. */
  above: 0.9,
  tallest: 6,
  /** How much each stair tilts back down. Leave the ball alone and it wanders off. */
  tilt: 0.05,
};

interface Stair { x: number; end: number; top: number; landing: boolean; n: number }
const smooth = (t: number) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

class Rug implements Run {
  time = 0;
  readonly done = false;
  score = 0;
  protected x = 1;
  protected y = 4;
  protected vx = 0;
  protected vy = 0;
  protected w = 0;
  protected h = 0;
  protected s = 0;
  protected cx = 1;
  protected cy = 1;
  private angle = 0;
  /** The lump: where its top is, and how tall it stands. */
  private tip = 0;
  private tall = 0;
  private touching = false;
  private now = 0;
  private worry = 0;
  private readonly stairs: Stair[] = [];
  private readonly roll = dice(77);
  private readonly sound: Sound | null;

  constructor(sound: Sound | null) {
    this.sound = sound;
    this.grow(80);
  }

  note() { return ''; }
  reading() { return this.now ? `Stair ${this.now}` : 'The bottom'; }

  private grow(to: number) {
    const { stairs, roll } = this;
    while (!stairs.length || stairs[stairs.length - 1].end < to) {
      const n = stairs.length, last = stairs[n - 1], landing = n % 8 === 0;
      const hard = Math.min(1, n / 60);
      const long = landing ? 11 : mix(6.5, 4.6, hard) + roll() * 2;
      const rise = n ? mix(1.5, 3.1, hard) + roll() * 0.6 : 0;
      const x = last ? last.end : -6;
      stairs.push({ x, end: x + long, top: last ? this.flat(last, last.end) + rise : 0, landing, n });
    }
  }

  private flat(q: Stair, x: number) {
    // Landings dip in the middle, so a runaway ball can stop there.
    return q.landing ? q.top - 0.55 * Math.sin(Math.PI * clamp((x - q.x) / (q.end - q.x), 0, 1)) : q.top + (x - q.x) * feel.tilt;
  }

  private index(x: number) {
    let lo = 0, hi = this.stairs.length - 1;
    while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (this.stairs[mid].x <= x) lo = mid; else hi = mid - 1; }
    return lo;
  }

  protected base(x: number) {
    const i = this.index(x), q = this.stairs[i], here = this.flat(q, x), next = this.stairs[i + 1], before = this.stairs[i - 1], soft = 0.5;
    if (next && x > q.end - soft) return mix(here, this.flat(next, next.x), smooth((x - q.end + soft) / (2 * soft)));
    if (before && x < q.x + soft) return mix(this.flat(before, before.end), here, smooth((x - q.x + soft) / (2 * soft)));
    return here;
  }

  private lump(x: number, tip: number, tall: number) {
    const d = (x - tip) / (1.5 + 0.5 * tall);
    return Math.abs(d) < 1 ? tall * (1 - d * d) ** 2 : 0;
  }

  step(finger: Finger | null, fresh: boolean) {
    if (!this.s) return;
    if (finger || this.time) this.time += STEP;
    const oldTip = this.tip, oldTall = this.tall;
    if (finger) {
      const fx = this.cx + (finger.x - this.w * SIT[0]) / this.s, fy = this.cy - (finger.y - this.h * SIT[1]) / this.s + feel.above;
      if (fresh) { this.tip = fx; this.tall = Math.min(this.tall, 0.2); }
      const k = 1 - Math.exp(-60 * STEP);
      this.tip = mix(this.tip, fx, k);
      this.tall = mix(this.tall, clamp(fy - this.base(this.tip), 0, feel.tallest), k);
    } else this.tall *= Math.exp(-9 * STEP);

    for (let half = 1; half <= 2; half++) {
      const tip = fresh ? this.tip : mix(oldTip, this.tip, half / 2), tall = mix(oldTall, this.tall, half / 2), dt = STEP / 2;
      const was = fresh ? this.tip : mix(oldTip, this.tip, (half - 1) / 2), wasTall = mix(oldTall, this.tall, (half - 1) / 2);
      this.vy -= feel.gravity * dt;
      const speed = Math.hypot(this.vx, this.vy);
      if (speed > feel.fastest) { this.vx *= feel.fastest / speed; this.vy *= feel.fastest / speed; }
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      if (this.x < -4.6) { this.x = -4.6; this.vx = Math.abs(this.vx) * 0.5; }
      const floor = (x: number) => this.base(x) + this.lump(x, tip, tall);
      let deep = 0, at = 0;
      for (let i = -6; i <= 6; i++) {
        const o = (i / 6) * R * 0.98, p = floor(this.x + o) - (this.y - Math.sqrt(R * R - o * o));
        if (p > deep) { deep = p; at = this.x + o; }
      }
      const before = this.touching;
      this.touching = deep > 0;
      if (deep <= 0) continue;
      const slope = (floor(at + 0.03) - floor(at - 0.03)) / 0.06, size = Math.hypot(slope, 1), nx = -slope / size, ny = 1 / size;
      this.x += nx * deep * ny;
      this.y += ny * deep * ny;
      const lift = clamp((this.lump(at, tip, tall) - this.lump(at, was, wasTall)) / dt, -50, 50);
      const into = this.vx * nx + (this.vy - lift) * ny;
      if (into < 0) {
        const push = -into * (1 + (into < -5 ? feel.bounce : 0));
        this.vx += nx * push;
        this.vy += ny * push;
        if (into < -5 && !before) { this.sound?.thud(-into / 6); if (into < -11) hapticTick(); }
      }
      this.vx *= 1 - feel.roll * dt;
      this.vy *= 1 - feel.roll * dt;
    }

    this.angle += (this.vx * STEP) / R;
    this.now = this.index(this.x);
    this.score = Math.max(this.score, this.now);
    this.worry = mix(this.worry, clamp(-this.vx / 5, 0, 1), 1 - Math.exp(-4 * STEP));
    this.grow(this.x + 80);
    this.cx = mix(this.cx, this.x + clamp(this.vx * 0.12, -1.5, 1.5), 1 - Math.exp(-6 * STEP));
    this.cy = mix(this.cy, this.y, 1 - Math.exp(-(Math.abs(this.y - this.cy) > 4 ? 14 : 6) * STEP));
    this.sound?.rush(this.touching ? clamp(Math.abs(this.vx) / 26, 0, 0.4) : 0, 0.12);
  }

  draw(ctx: CanvasRenderingContext2D, w: number, h: number) {
    this.w = w;
    this.h = h;
    const s = (this.s = clamp(Math.min(w / 11, h / 14), 20, 60));
    const left = this.cx - (w * SIT[0]) / s - 1, right = this.cx + (w * (1 - SIT[0])) / s + 1;
    const storey = Math.max(0, this.index(this.cx)) / 8, hue = (28 + storey * 47) % 360;
    ctx.fillStyle = `hsl(${hue} 42% 84%)`;
    ctx.fillRect(0, 0, w, h);
    ctx.save();
    ctx.translate(w * SIT[0] - this.cx * s, h * SIT[1] + this.cy * s);
    ctx.scale(s, s);

    // Wallpaper
    ctx.fillStyle = `hsl(${hue} 40% 79%)`;
    for (let x = Math.floor(left / 3) * 3; x < right; x += 3) ctx.fillRect(x, -this.cy - 40, 1.5, 80);
    const from = Math.max(0, this.index(left) - 1), to = Math.min(this.stairs.length - 1, this.index(right) + 1);
    for (let i = from; i <= to; i++) this.scenery(ctx, this.stairs[i], hue);

    // Carpet
    const line = new Path2D();
    const points: [number, number][] = [];
    for (let x = left; x <= right; x += 0.14) points.push([x, -(this.base(x) + this.lump(x, this.tip, this.tall))]);
    points.forEach(([x, y], i) => line[i ? 'lineTo' : 'moveTo'](x, y));
    const body = new Path2D(line);
    body.lineTo(right, -this.cy + 40);
    body.lineTo(left, -this.cy + 40);
    body.closePath();
    ctx.fillStyle = '#7a2038';
    ctx.fill(body);
    ctx.save();
    ctx.clip(body);
    ctx.lineJoin = 'round';
    for (const [wide, down, colour] of [[0.9, 0.3, '#a92e48'], [0.16, 0.5, '#f3c45c'], [0.1, 0.95, '#d9576d']] as const) {
      ctx.save(); ctx.translate(0, down); ctx.strokeStyle = colour; ctx.lineWidth = wide; ctx.stroke(line); ctx.restore();
    }
    ctx.restore();
    ctx.strokeStyle = '#4b1024';
    ctx.lineWidth = 0.1;
    ctx.lineJoin = 'round';
    ctx.stroke(line);

    // Ball
    const ground = this.base(this.x) + this.lump(this.x, this.tip, this.tall), gap = clamp(this.y - R - ground, 0, 12);
    ctx.fillStyle = `rgba(40,8,24,${0.35 * (1 - gap / 12)})`;
    ctx.beginPath(); ctx.ellipse(this.x, -ground + 0.05, R * (0.95 - gap * 0.04), 0.14, 0, 0, 7); ctx.fill();
    ctx.translate(this.x, -this.y);
    ctx.save();
    ctx.rotate(this.angle);
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i % 2 ? '#fff4d9' : '#2f7fd6';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, R, (i * Math.PI) / 3, ((i + 1) * Math.PI) / 3); ctx.fill();
    }
    ctx.restore();
    ctx.strokeStyle = '#1c2a4a';
    ctx.lineWidth = 0.08;
    ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); ctx.stroke();
    ctx.fillStyle = '#fff4d9';
    ctx.beginPath(); ctx.arc(0, 0, R * 0.58, 0, 7); ctx.fill();
    ctx.fillStyle = '#1c2a4a';
    const look = clamp(this.vx * 0.012, -0.1, 0.1);
    for (const e of [-0.13, 0.13]) { ctx.beginPath(); ctx.arc(e + look, -0.06, 0.055 + this.worry * 0.025, 0, 7); ctx.fill(); }
    ctx.beginPath();
    if (this.worry > 0.45) ctx.ellipse(look, 0.15, 0.06, 0.08, 0, 0, 7); else { ctx.lineWidth = 0.05; ctx.arc(look, 0.07, 0.1, 0.3, Math.PI - 0.3); ctx.stroke(); }
    ctx.fill();
    ctx.restore();
  }

  /** Something on the wall above each landing, and a banister post on each stair. */
  private scenery(ctx: CanvasRenderingContext2D, q: Stair, hue: number) {
    const mid = (q.x + q.end) / 2, y = -q.top, kind = (q.n / 8) % 5;
    ctx.fillStyle = `hsl(${hue} 34% 70%)`;
    if (!q.landing) {
      ctx.fillRect(mid - 0.12, y - 3.6, 0.24, 3.6);
      ctx.beginPath(); ctx.arc(mid, y - 3.7, 0.24, 0, 7); ctx.fill();
      return;
    }
    const dark = `hsl(${hue + 180} 28% 34%)`, frame = '#8a5a33';
    ctx.fillStyle = frame;
    if (kind === 0) { // door
      ctx.fillRect(mid - 1.8, y - 6.2, 3.6, 6.6); ctx.fillStyle = dark; ctx.fillRect(mid - 1.5, y - 5.9, 3, 6.3);
      ctx.fillStyle = '#f3c45c'; ctx.beginPath(); ctx.arc(mid + 1, y - 2.8, 0.18, 0, 7); ctx.fill();
      if (q.n) { ctx.globalAlpha = 0.8; ctx.fillRect(mid - 1.5, y + 0.05, 3, 0.2); ctx.globalAlpha = 1; }
    } else if (kind === 1) { // window at night
      ctx.fillRect(mid - 2, y - 6.6, 4, 3.8); ctx.fillStyle = '#1f2b57'; ctx.fillRect(mid - 1.7, y - 6.3, 3.4, 3.2);
      ctx.fillStyle = '#fff2c4'; ctx.beginPath(); ctx.arc(mid + 0.7, y - 5.4, 0.5, 0, 7); ctx.fill();
      ctx.fillStyle = frame; ctx.fillRect(mid - 0.08, y - 6.3, 0.16, 3.2);
    } else if (kind === 2) { // portrait of a previous ball
      ctx.fillRect(mid - 1.6, y - 6.8, 3.2, 3.9); ctx.fillStyle = '#e9dcc0'; ctx.fillRect(mid - 1.3, y - 6.5, 2.6, 3.3);
      ctx.fillStyle = '#c4473a'; ctx.beginPath(); ctx.arc(mid, y - 4.7, 0.85, 0, 7); ctx.fill();
      ctx.fillStyle = '#2b2236'; for (const e of [-0.25, 0.25]) { ctx.beginPath(); ctx.arc(mid + e, y - 4.8, 0.09, 0, 7); ctx.fill(); }
      ctx.fillRect(mid - 0.35, y - 4.45, 0.7, 0.1);
    } else if (kind === 3) { // clock
      ctx.beginPath(); ctx.roundRect(mid - 1, y - 6.6, 2, 7, 0.4); ctx.fill();
      ctx.fillStyle = '#fff4d9'; ctx.beginPath(); ctx.arc(mid, y - 5.5, 0.75, 0, 7); ctx.fill();
      ctx.strokeStyle = '#2b2236'; ctx.lineWidth = 0.1; ctx.beginPath(); ctx.moveTo(mid, y - 6); ctx.lineTo(mid, y - 5.5); ctx.lineTo(mid + 0.35, y - 5.3); ctx.stroke();
    } else { // plant
      ctx.fillStyle = '#c56b45'; ctx.beginPath(); ctx.moveTo(mid - 0.7, y - 1.2); ctx.lineTo(mid + 0.7, y - 1.2); ctx.lineTo(mid + 0.5, y + 0.5); ctx.lineTo(mid - 0.5, y + 0.5); ctx.fill();
      ctx.fillStyle = '#3d7a4e'; for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.ellipse(mid + i * 0.42, y - 2.4 + Math.abs(i) * 0.28, 0.24, 1.3, i * 0.3, 0, 7); ctx.fill(); }
    }
  }
}

/** The menu's lump: gets behind the ball and pops it up the stairs. */
class RugDemo extends Rug {
  private t = 0;
  private from = 0;
  constructor() { super(null); }
  override step() {
    if (!this.s) return;
    this.t = (this.t + STEP) % 1.5;
    const pop = this.t - 0.7;
    if (pop < 0 || pop > 0.24) { this.from = this.x; super.step(null, false); return; }
    const x = this.from - 0.5, y = this.base(x) - 0.9 + smooth(pop / 0.2) * 2.6;
    super.step({ x: this.w * SIT[0] + (x - this.cx) * this.s, y: this.h * SIT[1] - (y - this.cy) * this.s }, pop < STEP * 1.5);
  }
}

export const rug: Toy = {
  id: 'rug',
  name: 'Under the Rug',
  how: 'Your finger is a lump under the carpet. Get the ball up the stairs.',
  desktop: 'Hold the mouse button and move.',
  levels: [{ name: 'Under the Rug', hint: 'Get under the ball and shove. Flick up to throw it.' }],
  tally: (n) => `Stair ${n}`,
  play: (_, sound) => new Rug(sound),
  demo: () => new RugDemo(),
};
