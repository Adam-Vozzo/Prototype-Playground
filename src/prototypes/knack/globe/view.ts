/** Snow Globe: turn the whole world and let gravity do the rest. The middle holds another one. World units, y points down. */
import { hapticTick } from '../../../lib/haptics';
import type { Sound } from '../sound';
import { clamp, dice, mix, type Finger, type Run, type Toy } from '../toy';

const STEP = 1 / 120;
const SUB = 4;
const GLASS = 10;
const CORE = 2.2;
const BALL = 0.45;
const THICK = 0.17;
const feel = { gravity: 26, bounce: 0.3, grip: 0.7, fastest: 40, spin: 9, coast: 0.55, zoom: 0.75 };

interface World { rings: { r: number; gap: number; half: number }[]; walls: { a: number; r0: number; r1: number }[]; look: Look }
interface Look { sky: string; deep: string; wall: string; bit: string; fall: number }

const looks: Look[] = [
  { sky: '#cfe6f5', deep: '#8fbfe0', wall: '#3c6c96', bit: '#ffffff', fall: 1 },
  { sky: '#ffd9a0', deep: '#f0a85e', wall: '#a4502c', bit: '#fff3cf', fall: 1.6 },
  { sky: '#1f3a6e', deep: '#12224a', wall: '#7fd0e6', bit: '#b8f4ff', fall: -0.7 },
  { sky: '#d6ecc0', deep: '#8fc07a', wall: '#3f6d3c', bit: '#f2813f', fall: 0.7 },
  { sky: '#2c1f4d', deep: '#150d2b', wall: '#c79bff', bit: '#ffe9a6', fall: 0 },
  { sky: '#ffc9d6', deep: '#ee8ba6', wall: '#9c2f57', bit: '#ffffff', fall: 0.5 },
];
const turnTo = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** Every ring has a gap beside a wall. Scoop the ball along the wall and it rolls in. */
function build(n: number): World {
  const roll = dice(n * 97 + 5), count = Math.min(3, 1 + Math.floor((n + 1) / 2)), wide = (GLASS - CORE) / (count + 1);
  const world: World = { rings: [], walls: [], look: looks[n % looks.length] };
  let a = n ? roll() * 6.28 : -1.57, avoid = 99, clear = 0;
  for (let i = 0; i <= count; i++) {
    const outer = GLASS - wide * i, inner = i === count ? CORE : outer - wide;
    if (i) do a = roll() * 6.28; while (Math.abs(turnTo(a - avoid)) < clear);
    world.walls.push({ a, r0: inner, r1: outer });
    if (i === count) break;
    const half = mix(1.35, 0.95, Math.min(1, n / 10)) / inner, side = n ? (roll() < 0.5 ? -1 : 1) : 1;
    avoid = a + side * (half + 0.3 / inner);
    clear = half + 0.5;
    world.rings.push({ r: inner, gap: avoid, half });
  }
  return world;
}

class Globe implements Run {
  time = 0;
  readonly done = false;
  score = 1;
  protected turn = 0;
  protected goal = 0;
  private spin = 0;
  private n = 0;
  private world = build(0);
  private next = build(1);
  private x = 0;
  private y = 8.6;
  private vx = 0;
  private vy = 0;
  private w = 0;
  private h = 0;
  private size = 1;
  private roll = 0;
  private angle = 0;
  private zoom = -1;
  private last: Finger | null = null;
  private quiet = 0;
  private readonly bits: { x: number; y: number; u: number; v: number; r: number }[];
  private readonly sound: Sound | null;
  private readonly calm: boolean;

  constructor(sound: Sound | null, calm: boolean) {
    this.sound = sound;
    this.calm = calm;
    const any = dice(9);
    this.bits = Array.from({ length: 90 }, () => { const a = any() * 6.3, d = Math.sqrt(any()) * 9.4; return { x: Math.cos(a) * d, y: Math.sin(a) * d, u: 0, v: 0, r: 0.05 + any() * 0.08 }; });
  }

  note() { return ''; }
  reading() { return `Globe ${this.n + 1}`; }

  step(finger: Finger | null, fresh: boolean) {
    if (!this.w) return;
    if (finger || this.time) this.time += STEP;
    this.quiet = Math.max(0, this.quiet - STEP);
    const old = this.turn;
    if (finger) {
      const px = (finger.x - this.w / 2) / this.size, py = (finger.y - this.h / 2) / this.size;
      if (fresh || !this.last) this.goal = this.turn;
      else {
        const ax = (this.last.x - this.w / 2) / this.size, ay = (this.last.y - this.h / 2) / this.size;
        this.goal += (ax * py - ay * px) / Math.max(px * px + py * py, 12);
      }
      this.last = finger;
      this.turn += clamp((this.goal - this.turn) * 0.42, -feel.spin * STEP, feel.spin * STEP);
      this.spin = (this.turn - old) / STEP;
    } else {
      this.last = null;
      this.coast();
    }
    const spin = (this.turn - old) / STEP;

    if (this.zoom >= 0) {
      this.zoom += STEP / (this.calm ? 0.25 : feel.zoom);
      if (this.zoom >= 1) this.enter();
    } else for (let i = 1; i <= SUB && this.zoom < 0; i++) this.tumble(mix(old, this.turn, i / SUB), spin, STEP / SUB);
    this.angle += this.roll * STEP;

    for (const b of this.bits) {
      const k = STEP * 1.8;
      b.u += (-b.y * spin * 0.55 - b.u) * k;
      b.v += (b.x * spin * 0.55 + this.world.look.fall * (0.5 + b.r * 8) - b.v) * k;
      b.x += b.u * STEP;
      b.y += b.v * STEP;
      const d = Math.hypot(b.x, b.y);
      if (d > 9.6) { if (Math.abs(spin) < 0.4) { b.y *= -0.97; b.x *= 0.97; } else { b.x *= 9.6 / d; b.y *= 9.6 / d; } }
    }
    this.sound?.rush(clamp(Math.abs(spin) / 14, 0, 0.45), clamp(Math.abs(spin) / 12, 0, 0.6));
  }

  /** Nobody is holding it, so it runs on for a moment. */
  protected coast() {
    this.spin *= Math.exp(-STEP / feel.coast);
    this.turn += this.spin * STEP;
    this.goal = this.turn;
  }

  private tumble(turn: number, spin: number, dt: number) {
    this.vy += feel.gravity * dt;
    const fast = Math.hypot(this.vx, this.vy);
    if (fast > feel.fastest) { this.vx *= feel.fastest / fast; this.vy *= feel.fastest / fast; }
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    const far = Math.hypot(this.x, this.y);
    if (far < CORE + BALL + 0.05) {
      this.zoom = 0;
      this.sound?.found();
      hapticTick();
      return;
    }
    if (far > GLASS - THICK - BALL) this.hit(-this.x / far, -this.y / far, far - (GLASS - THICK - BALL), spin);
    for (const ring of this.world.rings) {
      const d = Math.hypot(this.x, this.y), off = turnTo(Math.atan2(this.y, this.x) - turn - ring.gap);
      if (Math.abs(d - ring.r) > BALL + THICK) continue;
      if (Math.abs(off) > ring.half) {
        const side = d > ring.r ? 1 : -1;
        this.hit((this.x / d) * side, (this.y / d) * side, BALL + THICK - Math.abs(d - ring.r), spin);
      } else for (const end of [-1, 1]) {
        const a = ring.gap + turn + end * ring.half;
        this.knock(Math.cos(a) * ring.r, Math.sin(a) * ring.r, spin);
      }
    }
    for (const wall of this.world.walls) {
      const c = Math.cos(wall.a + turn), s = Math.sin(wall.a + turn), along = clamp(this.x * c + this.y * s, wall.r0, wall.r1);
      this.knock(c * along, s * along, spin);
    }
  }

  /** Bump against a rounded point on something. */
  private knock(px: number, py: number, spin: number) {
    const dx = this.x - px, dy = this.y - py, d = Math.hypot(dx, dy) || 1e-6;
    if (d < BALL + THICK) this.hit(dx / d, dy / d, BALL + THICK - d, spin);
  }

  private hit(nx: number, ny: number, deep: number, spin: number) {
    this.x += nx * deep;
    this.y += ny * deep;
    // Everything solid turns with the globe, so it drags the ball along.
    const cx = this.x - nx * BALL, cy = this.y - ny * BALL;
    const ux = this.vx + cy * spin, uy = this.vy - cx * spin, into = ux * nx + uy * ny;
    if (into >= 0) return;
    const push = -into * (1 + (into < -3 ? feel.bounce : 0));
    const slip = -ux * ny + uy * nx - this.roll * BALL, rub = clamp(-slip / 3, -feel.grip * push, feel.grip * push);
    this.vx += nx * push - ny * rub;
    this.vy += ny * push + nx * rub;
    this.roll -= (2 * rub) / BALL;
    if (into < -5 && !this.quiet) { this.quiet = 0.08; this.sound?.thud(-into / 7); if (into < -10) hapticTick(); }
  }

  /** The middle becomes the whole world. */
  private enter() {
    this.zoom = -1;
    this.n++;
    this.world = this.next;
    this.next = build(this.n + 1);
    const d = Math.hypot(this.x, this.y) || 1, r = GLASS - THICK - BALL - 0.3;
    this.x *= r / d;
    this.y *= r / d;
    this.vx = this.vy = this.roll = 0;
    this.score = Math.max(this.score, this.n + 1);
  }

  draw(ctx: CanvasRenderingContext2D, w: number, h: number) {
    this.w = w;
    this.h = h;
    this.size = (Math.min(w, h * 0.86) * 0.475) / GLASS;
    const t = clamp(this.zoom, 0, 1), ease = t * t * (3 - 2 * t), z = (GLASS / CORE) ** ease;
    ctx.fillStyle = '#2a2140';
    ctx.fillRect(0, 0, w, h);
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.scale(this.size, this.size);
    // Stand
    ctx.fillStyle = '#6b4128';
    ctx.beginPath(); ctx.moveTo(-5.4, 8.2); ctx.lineTo(5.4, 8.2); ctx.lineTo(6.6, 11.6); ctx.lineTo(-6.6, 11.6); ctx.fill();
    ctx.fillStyle = '#8a5836';
    ctx.fillRect(-7, 11.3, 14, 0.7);
    ctx.save();
    ctx.beginPath(); ctx.arc(0, 0, GLASS + 0.25, 0, 7); ctx.clip();
    ctx.scale(z, z);
    this.globe(ctx, this.world, true);
    ctx.scale(CORE / GLASS, CORE / GLASS);
    this.globe(ctx, this.next, false);
    ctx.restore();

    ctx.fillStyle = this.world.look.bit;
    ctx.globalAlpha = 0.85 * (1 - ease);
    ctx.beginPath();
    for (const b of this.bits) { ctx.moveTo(b.x + b.r, b.y); ctx.arc(b.x, b.y, b.r, 0, 7); }
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(255,255,255,.75)';
    ctx.lineWidth = 0.34;
    ctx.beginPath(); ctx.arc(0, 0, GLASS + 0.05, 0, 7); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.5)';
    ctx.lineWidth = 0.4;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(0, 0, GLASS - 0.9, -2.7, -2.15); ctx.stroke();

    const d = Math.hypot(this.x, this.y) || 1, r = this.zoom < 0 ? d : mix(d, GLASS - THICK - BALL - 0.3, ease);
    this.you(ctx, (this.x / d) * r, (this.y / d) * r);
    ctx.restore();
  }

  private globe(ctx: CanvasRenderingContext2D, world: World, glow: boolean) {
    const { look } = world;
    const sky = ctx.createLinearGradient(0, -GLASS, 0, GLASS);
    sky.addColorStop(0, look.sky);
    sky.addColorStop(1, look.deep);
    ctx.fillStyle = sky;
    ctx.beginPath(); ctx.arc(0, 0, GLASS, 0, 7); ctx.fill();
    ctx.save();
    ctx.rotate(this.turn);
    ctx.lineCap = 'round';
    ctx.strokeStyle = look.wall;
    ctx.lineWidth = THICK * 2;
    for (const ring of world.rings) { ctx.beginPath(); ctx.arc(0, 0, ring.r, ring.gap + ring.half, ring.gap - ring.half + Math.PI * 2); ctx.stroke(); }
    ctx.beginPath();
    for (const wall of world.walls) { const c = Math.cos(wall.a), s = Math.sin(wall.a); ctx.moveTo(c * wall.r0, s * wall.r0); ctx.lineTo(c * wall.r1, s * wall.r1); }
    ctx.stroke();
    ctx.restore();
    if (glow) {
      const light = ctx.createRadialGradient(0, 0, CORE, 0, 0, CORE * 1.7);
      light.addColorStop(0, 'rgba(255,240,180,.8)');
      light.addColorStop(1, 'rgba(255,240,180,0)');
      ctx.fillStyle = light;
      ctx.beginPath(); ctx.arc(0, 0, CORE * 1.7, 0, 7); ctx.fill();
    } else {
      ctx.fillStyle = this.next.look.wall;
      ctx.beginPath(); ctx.arc(0, 0, CORE, 0, 7); ctx.fill();
      ctx.strokeStyle = '#fff6d2';
      ctx.lineWidth = 0.7;
      ctx.beginPath(); ctx.arc(0, 0, GLASS, 0, 7); ctx.stroke();
    }
  }

  /** A snowball with opinions. */
  private you(ctx: CanvasRenderingContext2D, x: number, y: number) {
    const fast = Math.hypot(this.vx, this.vy);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(this.angle);
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = '#2a2140';
    ctx.lineWidth = 0.09;
    ctx.beginPath(); ctx.arc(0, 0, BALL * 1.06, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#2a2140';
    for (const e of [-0.15, 0.15]) { ctx.beginPath(); ctx.arc(e, -0.1, fast > 9 ? 0.08 : 0.055, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#ff7a2e';
    ctx.beginPath(); ctx.moveTo(-0.05, 0); ctx.lineTo(0.3, 0.07); ctx.lineTo(-0.05, 0.13); ctx.fill();
    ctx.restore();
  }
}

/** The menu's globe rocks itself. */
class GlobeDemo extends Globe {
  constructor() { super(null, false); }
  private t = 0;
  protected override coast() {
    this.t += STEP;
    this.turn += (1.7 * Math.sin(this.t * 0.55) + 0.7 * Math.sin(this.t * 1.9)) * STEP;
    this.goal = this.turn;
  }
}

export const globe: Toy = {
  id: 'globe',
  name: 'Snow Globe',
  how: 'Turn the whole world. Tumble to the middle, where there is another one.',
  desktop: 'Drag round the globe with the mouse.',
  levels: [{ name: 'Snow Globe', hint: 'Drag to turn the globe. Get the snowball to the glowing middle.' }],
  tally: (n) => `Globe ${n}`,
  play: (_, sound, calm) => new Globe(sound, calm),
  demo: () => new GlobeDemo(),
};
