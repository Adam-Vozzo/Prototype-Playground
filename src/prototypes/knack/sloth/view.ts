/** Sloth: your finger is the claw at the end of a very long, very strong arm. The body is heavy and swings. y points down. */
import { hapticTick } from '../../../lib/haptics';
import { round, Solids, trace, type Hit, type Solid } from '../solids';
import type { Sound } from '../sound';
import { clamp, dice, mix, type Finger, type Run, type Toy } from '../toy';

const STEP = 1 / 120;
const SUB = 4;
const SIT = 0.56;
const BODY = 0.72;
const BARK = 0, SMOOTH = 1, ROTTEN = 2;
const feel = {
  gravity: 34,
  /** The arm: how far it goes, how firmly it follows your finger, and the most it can pull. */
  reach: 4.8,
  firm: 900,
  ease: 44,
  most: 155,
  /** How near the claw must be to catch: generous just after you touch, then only what it brushes. */
  grab: 0.75,
  brush: 0.34,
  /** Fall too fast and the stretch pulls the claw off. */
  tear: 2.2,
  fastest: 42,
  bounce: 0.25,
  rot: 0.9,
};

interface Branch { solid: Solid; tip: [number, number]; root: number; side: number; n: number; held: number; lost: number }

class Swing implements Run {
  time = 0;
  readonly done = false;
  score = 0;
  protected x = 0;
  protected y = -BODY;
  protected w = 0;
  protected h = 0;
  protected s = 0;
  protected grip: { x: number; y: number; solid: Solid } | null = null;
  protected readonly branches: Branch[] = [];
  private vx = 0;
  private vy = 0;
  /** Where the claw is, from the body. */
  private hx = 0.6;
  private hy = -0.6;
  private camX = 0;
  private camY = 0;
  private wait = 0;
  private touched = 0;
  private tilt = 0;
  private legs = 0;
  private clock = 0;
  private quiet = 0;
  private last: [number, number] | null = null;
  private readonly solids = new Solids();
  private readonly roll = dice(23);
  private readonly hit: Hit = { d: 0, nx: 0, ny: 0, solid: null };
  private readonly leaves: { x: number; y: number; u: number; v: number; age: number; spin: number }[] = [];
  private readonly sound: Sound | null;

  constructor(sound: Sound | null) {
    this.sound = sound;
    this.solids.add([[-30, 0], [30, 0], [30, 20], [-30, 20]], BARK);
    this.solids.add([[-20, -9000], [-6.6, -9000], [-6.6, 1], [-20, 1]], SMOOTH);
    this.solids.add([[6.6, -9000], [20, -9000], [20, 1], [6.6, 1]], SMOOTH);
    this.grow(-40);
  }

  note() { return ''; }
  reading() { return `${Math.max(0, Math.round((-this.y - BODY) / 2))} m`; }

  private grow(top: number) {
    const { branches, roll } = this;
    let last = branches[branches.length - 1];
    while (!last || last.tip[1] > top) {
      const n = branches.length, hard = Math.min(1, n / 50), side = n % 2 ? -1 : 1;
      const y = (last ? last.tip[1] : -0.4) - mix(3.2, 4.7, hard) - roll() * 0.7;
      const long = mix(6.6, 3.6, hard) + roll() * 1.4, tipX = side * (6.8 - long), root = y + mix(-0.3, 1.2, roll());
      const kind = n > 6 && roll() < 0.1 + hard * 0.2 ? ROTTEN : BARK;
      const solid = this.solids.add([[side * 6.8, root - 0.42], [tipX, y - 0.15], [tipX - side * 0.12, y], [tipX, y + 0.15], [side * 6.8, root + 0.42]], kind);
      last = { solid, tip: [tipX, y], root, side, n, held: 0, lost: 0 };
      branches.push(last);
      // Now and then something to grab on the open side.
      if (n > 2 && roll() < 0.35) this.solids.add(round(-side * (2.6 + roll() * 1.6), y + 1.4 + roll(), 0.36), BARK);
    }
  }

  step(finger: Finger | null, fresh: boolean) {
    if (!this.s) return;
    this.clock += STEP;
    if (finger || this.time) this.time += STEP;
    this.wait -= STEP;
    this.quiet -= STEP;
    let ox = 0, oy = 0, u = 0, v = 0;
    if (finger) {
      ox = (finger.x - this.w / 2) / this.s;
      oy = (finger.y - this.h * SIT) / this.s;
      const far = Math.max(1, Math.hypot(ox, oy) / feel.reach);
      ox /= far; oy /= far;
      this.touched += STEP;
      if (fresh) { this.last = null; this.grip = null; this.wait = this.touched = 0; }
      if (this.last) { u = (ox - this.last[0]) / STEP; v = (oy - this.last[1]) / STEP; }
      this.last = [ox, oy];
    } else {
      if (this.grip) { this.sound?.spring(Math.hypot(this.vx, this.vy) / 12); this.grip = null; }
      this.last = null;
    }

    if (!this.grip) {
      const k = 1 - Math.exp(-(finger ? 42 : 9) * STEP);
      this.hx = mix(this.hx, finger ? ox : 0.75, k);
      this.hy = mix(this.hy, finger ? oy : 0.5, k);
      const there = Math.hypot(this.hx - ox, this.hy - oy) < 0.5, reach = there && this.touched < 0.25 ? feel.grab : feel.brush;
      if (finger && this.wait <= 0 && this.solids.near(this.x + this.hx, this.y + this.hy, reach, this.hit) && this.hit.solid!.kind !== SMOOTH) {
        const { d, nx, ny, solid } = this.hit;
        this.grip = { x: this.x + this.hx - nx * d, y: this.y + this.hy - ny * d, solid: solid! };
        this.sound?.clack();
        hapticTick();
        for (let i = 0; i < 3; i++) this.leaf(this.grip.x, this.grip.y);
      }
    }

    for (let i = 0; i < SUB; i++) {
      const dt = STEP / SUB;
      this.vy += feel.gravity * dt;
      if (this.grip) {
        // The claw stays put, so the arm moves the body to wherever your finger says it should be.
        let fx = feel.firm * (this.grip.x - this.x - ox) - feel.ease * (this.vx + u);
        let fy = feel.firm * (this.grip.y - this.y - oy) - feel.ease * (this.vy + v) - feel.gravity;
        const f = Math.max(1, Math.hypot(fx, fy) / feel.most);
        fx /= f; fy /= f;
        this.vx += fx * dt;
        this.vy += fy * dt;
      }
      const fast = Math.hypot(this.vx, this.vy) / feel.fastest;
      if (fast > 1) { this.vx /= fast; this.vy /= fast; }
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      if (!this.solids.near(this.x, this.y, BODY, this.hit)) continue;
      const { d, nx, ny, solid } = this.hit, into = this.vx * nx + this.vy * ny;
      // Branches only stop a fall. You can swing up through them, so your own branch is never in the way.
      if (solid!.box[0] > -8 && solid!.box[2] < 8 && (solid === this.grip?.solid || this.vy <= 0 || ny > -0.4 || d < 0.25)) continue;
      this.x += nx * (BODY - d);
      this.y += ny * (BODY - d);
      if (into >= 0) continue;
      const push = -into * (1 + (into < -4 ? feel.bounce : 0)), slide = -this.vx * ny + this.vy * nx, rub = clamp(-slide, -0.35 * push, 0.35 * push);
      this.vx += nx * push - ny * rub;
      this.vy += ny * push + nx * rub;
      if (into < -7 && this.quiet < 0) {
        this.quiet = 0.1;
        this.sound?.thud(-into / 6);
        hapticTick();
        for (let k = 0; k < 5; k++) this.leaf(this.x - nx, this.y - ny);
      }
    }

    if (this.grip) {
      this.hx = this.grip.x - this.x;
      this.hy = this.grip.y - this.y;
      if (Math.hypot(this.hx, this.hy) > feel.reach + feel.tear) { this.grip = null; this.wait = 0.16; this.sound?.dip(); }
    }
    for (const b of this.branches) {
      if (this.grip?.solid === b.solid && b.solid.kind === ROTTEN) b.held += STEP;
      if (b.held > feel.rot && !b.lost) {
        b.lost = STEP;
        b.solid.gone = true;
        this.grip = null;
        this.sound?.thud(4);
        for (let k = 0; k < 10; k++) this.leaf(mix(b.tip[0], b.side * 6, Math.random()), b.tip[1]);
      } else if (b.lost && (b.lost += STEP) > 7) { b.lost = b.held = 0; b.solid.gone = false; }
    }
    const k = 1 - Math.exp(-26 * STEP);
    this.camX = mix(this.camX, this.x, k);
    this.camY = mix(this.camY, this.y, k);
    const hang = clamp(Math.atan2(this.hx, Math.max(0.6, -this.hy)) * 0.6, -0.9, 0.9);
    this.tilt = mix(this.tilt, this.grip ? hang : clamp(this.vx * 0.03, -0.7, 0.7), 1 - Math.exp(-9 * STEP));
    this.legs = mix(this.legs, clamp(-this.vx * 0.05, -1, 1), 1 - Math.exp(-6 * STEP));
    this.score = Math.max(this.score, Math.round((-this.y - BODY) / 2));
    this.grow(this.y - 40);
    for (const l of this.leaves) {
      l.age += STEP;
      l.v += 5 * STEP;
      l.u *= 1 - 2 * STEP;
      l.v *= 1 - 2 * STEP;
      l.x += (l.u + Math.sin(l.age * 6 + l.spin)) * STEP;
      l.y += l.v * STEP;
    }
    while (this.leaves.length && this.leaves[0].age > 1.6) this.leaves.shift();
    this.sound?.rush(this.grip ? 0 : clamp((Math.hypot(this.vx, this.vy) - 9) / 60, 0, 0.6), 0.4);
  }

  private leaf(x: number, y: number) {
    if (this.leaves.length < 60) this.leaves.push({ x, y, u: (Math.random() - 0.5) * 7, v: -Math.random() * 4, age: 0, spin: Math.random() * 6 });
  }

  draw(ctx: CanvasRenderingContext2D, w: number, h: number) {
    this.w = w;
    this.h = h;
    const s = (this.s = clamp(Math.min(w / 10.4, h / 14), 20, 56)), high = Math.max(0, -this.y);
    // Forest floor, canopy, dusk, night.
    const at = clamp(high / 90, 0, 2.99), i = Math.floor(at), t = at - i;
    const hues = [150, 96, 28, 250], sat = [32, 46, 62, 42], light = [24, 74, 70, 16];
    const tone = (d: number) => `hsl(${mix(hues[i], hues[i + 1], t)} ${mix(sat[i], sat[i + 1], t)}% ${mix(light[i], light[i + 1], t) + d}%)`;
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, tone(8));
    sky.addColorStop(1, tone(-4));
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    // Far trunks
    ctx.fillStyle = tone(-9);
    ctx.globalAlpha = 0.45;
    for (let k = 0; k < 7; k++) {
      const x = ((((k * 0.325 - (this.camX * s * 0.25) / w) % 1.3) + 1.3) % 1.3) * w - 0.15 * w;
      ctx.fillRect(x, 0, 14 + (k % 3) * 12, h);
    }
    ctx.globalAlpha = 1;

    ctx.save();
    ctx.translate(w / 2 - this.camX * s, h * SIT - this.camY * s);
    ctx.scale(s, s);
    ctx.lineCap = ctx.lineJoin = 'round';
    const top = this.camY - (h * SIT) / s - 2, bottom = this.camY + (h * (1 - SIT)) / s + 2;
    for (const side of [-1, 1]) {
      ctx.fillStyle = '#4a3226';
      ctx.fillRect(side > 0 ? 6.6 : -30, top, 23.4, bottom - top);
      ctx.fillStyle = '#6b4a35';
      ctx.fillRect(side > 0 ? 6.6 : -6.85, top, 0.25, bottom - top);
    }
    ctx.fillStyle = '#3b5a34';
    ctx.fillRect(-30, 0, 60, 20);
    ctx.fillStyle = '#5b8a45';
    ctx.fillRect(-30, 0, 60, 0.25);

    for (const q of this.solids.all) {
      if (q.points.length !== 16 || q.box[3] < top || q.box[1] > bottom) continue;
      const x = (q.box[0] + q.box[2]) / 2, y = (q.box[1] + q.box[3]) / 2;
      ctx.strokeStyle = '#6f8f3f'; ctx.lineWidth = 0.1;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 26); ctx.stroke();
      ctx.fillStyle = '#e2543f'; ctx.beginPath(); ctx.arc(x, y, 0.42, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffffff66'; ctx.beginPath(); ctx.arc(x - 0.13, y - 0.14, 0.11, 0, 7); ctx.fill();
    }
    for (const b of this.branches) if (b.tip[1] > top - 2 && b.tip[1] < bottom + 6) this.branch(ctx, b);
    for (const l of this.leaves) {
      ctx.globalAlpha = clamp(1.6 - l.age, 0, 1);
      ctx.fillStyle = l.spin > 3 ? '#8fbf4d' : '#5f9440';
      ctx.beginPath(); ctx.ellipse(l.x, l.y, 0.16, 0.08, l.age * 5 + l.spin, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
    this.sloth(ctx);
    ctx.restore();
  }

  private branch(ctx: CanvasRenderingContext2D, b: Branch) {
    const { solid, tip, side, n } = b, rotten = solid.kind === ROTTEN;
    ctx.save();
    if (b.lost) { ctx.globalAlpha = Math.max(0, 1 - b.lost); ctx.translate(0, b.lost * b.lost * 16); }
    else if (b.held) ctx.translate(0, Math.sin(this.clock * 80) * 0.05 * b.held);
    if (!rotten && n % 3 === 1) this.resident(ctx, mix(tip[0], side * 6.8, 0.4), mix(tip[1], b.root, 0.4) - 0.24, Math.floor(n / 3), side);
    ctx.fillStyle = rotten ? '#b09a83' : '#7a5238';
    trace(ctx, solid.points); ctx.fill();
    ctx.strokeStyle = rotten ? '#6d5c4d' : '#4a3226';
    ctx.lineWidth = 0.09;
    ctx.stroke();
    if (rotten) { // cracked: it won't hold for long
      ctx.beginPath();
      for (let k = 1; k < 5; k++) {
        const x = mix(tip[0], side * 6.8, k / 5), y = mix(tip[1], b.root, k / 5);
        ctx.moveTo(x - 0.12, y - 0.16); ctx.lineTo(x + 0.1, y); ctx.lineTo(x - 0.06, y + 0.16);
      }
      ctx.stroke();
    } else {
      ctx.fillStyle = `hsl(${mix(105, 60, (n % 7) / 7)} 40% 38%)`;
      for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.ellipse(tip[0] + side * (k * 0.3 - 0.1), tip[1] - 0.2 - (k % 2) * 0.12, 0.32, 0.15, side * (0.5 - k * 0.5), 0, 7); ctx.fill(); }
    }
    ctx.restore();
  }

  /** Someone, or something, already up here. */
  private resident(ctx: CanvasRenderingContext2D, x: number, y: number, n: number, side: number) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(-side, 1);
    const ink = '#241d2b', what = n % 7;
    if (what === 0) { // toucan
      ctx.fillStyle = ink; ctx.beginPath(); ctx.ellipse(0, -0.45, 0.3, 0.45, 0.2, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0.12, -0.72, 0.16, 0, 7); ctx.fill();
      ctx.fillStyle = '#ff9d2e'; ctx.beginPath(); ctx.ellipse(0.52, -0.74, 0.38, 0.13, 0.15, 0, 7); ctx.fill();
      ctx.fillStyle = ink; ctx.beginPath(); ctx.arc(0.14, -0.76, 0.05, 0, 7); ctx.fill();
    } else if (what === 1) { // nest
      ctx.fillStyle = '#e8f1f5';
      for (const e of [-0.22, 0.05, 0.3]) { ctx.beginPath(); ctx.ellipse(e, -0.38, 0.14, 0.2, 0, 0, 7); ctx.fill(); }
      ctx.fillStyle = '#9b7447'; ctx.beginPath(); ctx.arc(0, -0.35, 0.55, 0, Math.PI); ctx.fill();
    } else if (what === 2) { // tent, light on
      ctx.fillStyle = '#e0673c'; ctx.beginPath(); ctx.moveTo(-0.9, 0); ctx.lineTo(0, -1.2); ctx.lineTo(0.9, 0); ctx.fill();
      ctx.fillStyle = '#ffe59a'; ctx.beginPath(); ctx.moveTo(-0.25, 0); ctx.lineTo(0, -0.8); ctx.lineTo(0.25, 0); ctx.fill();
    } else if (what === 3) { // grand piano
      ctx.fillStyle = ink; ctx.fillRect(-0.9, -0.75, 1.8, 0.35); ctx.fillRect(-0.8, -0.4, 0.12, 0.4); ctx.fillRect(0.68, -0.4, 0.12, 0.4);
      ctx.beginPath(); ctx.moveTo(-0.9, -0.75); ctx.lineTo(0.5, -1.6); ctx.lineTo(0.62, -1.5); ctx.lineTo(-0.6, -0.75); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.fillRect(0.55, -0.72, 0.35, 0.1);
    } else if (what === 4) { // another sloth, asleep
      ctx.fillStyle = '#a98a68'; ctx.beginPath(); ctx.ellipse(0, -0.4, 0.75, 0.42, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#e9d5b5'; ctx.beginPath(); ctx.arc(0.6, -0.5, 0.26, 0, 7); ctx.fill();
      ctx.strokeStyle = ink; ctx.lineWidth = 0.05;
      for (const e of [0.52, 0.7]) { ctx.beginPath(); ctx.arc(e, -0.52, 0.06, 0.2, 2.9); ctx.stroke(); }
    } else if (what === 5) { // telescope
      ctx.strokeStyle = '#5c4636'; ctx.lineWidth = 0.09; ctx.beginPath(); ctx.moveTo(-0.3, 0); ctx.lineTo(0, -0.7); ctx.lineTo(0.3, 0); ctx.stroke();
      ctx.strokeStyle = '#c99a3b'; ctx.lineWidth = 0.24; ctx.beginPath(); ctx.moveTo(-0.45, -0.5); ctx.lineTo(0.6, -1.15); ctx.stroke();
    } else { // a lost washing machine
      ctx.fillStyle = '#eef2f5'; ctx.beginPath(); ctx.roundRect(-0.55, -1.2, 1.1, 1.2, 0.1); ctx.fill();
      ctx.fillStyle = '#6aa5c9'; ctx.strokeStyle = '#9fb0bb'; ctx.lineWidth = 0.07;
      ctx.beginPath(); ctx.arc(0, -0.52, 0.33, 0, 7); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }

  private sloth(ctx: CanvasRenderingContext2D) {
    const fur = '#9c7b58', dark = '#5e4632', { x, y, hx, hy, tilt, legs } = this;
    const limb = (ax: number, ay: number, mx: number, my: number, bx: number, by: number, wide: number) => {
      for (const [colour, extra] of [[dark, 0.12], [fur, 0]] as const) {
        ctx.strokeStyle = colour; ctx.lineWidth = wide + extra;
        ctx.beginPath(); ctx.moveTo(ax, ay); ctx.quadraticCurveTo(mx, my, bx, by); ctx.stroke();
      }
    };
    ctx.save();
    ctx.translate(x, y);
    ctx.save();
    ctx.rotate(tilt);
    for (const e of [-1, 1]) limb(e * 0.32, 0.3, e * 0.6 + legs * 0.3, 0.5, e * 0.35 + legs * 0.8, 0.72, 0.26);
    limb(-0.5, -0.15, -0.95 + legs * 0.2, 0.2, -0.75 + legs * 0.6, 0.6, 0.24);
    ctx.fillStyle = fur; ctx.strokeStyle = dark; ctx.lineWidth = 0.09;
    ctx.beginPath(); ctx.ellipse(0, 0, 0.62, 0.68, 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#c3a380'; ctx.beginPath(); ctx.ellipse(0, 0.2, 0.38, 0.4, 0, 0, 7); ctx.fill();
    ctx.restore();

    // The arm goes in front, with a little slack when it isn't stretched.
    const far = Math.hypot(hx, hy) || 1, slack = clamp((feel.reach - far) * 0.16, 0, 0.6), aim = Math.atan2(hy, hx), hook = this.grip ? 0.9 : 0.3;
    limb(0.2, -0.2, hx / 2 - (hy / far) * slack, hy / 2 + (hx / far) * slack, hx, hy, 0.3);
    ctx.strokeStyle = '#f5ead6'; ctx.lineWidth = 0.09;
    ctx.beginPath();
    for (const e of [-0.5, 0, 0.5]) {
      ctx.moveTo(hx, hy);
      ctx.quadraticCurveTo(hx + Math.cos(aim + e) * 0.3, hy + Math.sin(aim + e) * 0.3, hx + Math.cos(aim + e * 0.5 + hook) * 0.36, hy + Math.sin(aim + e * 0.5 + hook) * 0.36);
    }
    ctx.stroke();

    // Utterly calm, whatever happens.
    ctx.rotate(tilt * 0.6);
    ctx.translate(0, -0.62);
    ctx.fillStyle = fur; ctx.strokeStyle = dark; ctx.lineWidth = 0.09;
    ctx.beginPath(); ctx.arc(0, 0, 0.47, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#efdcbd'; ctx.beginPath(); ctx.ellipse(0, 0.04, 0.37, 0.31, 0, 0, 7); ctx.fill();
    ctx.fillStyle = dark;
    for (const e of [-1, 1]) { ctx.beginPath(); ctx.ellipse(e * 0.18, 0.02, 0.13, 0.075, e * 0.5, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#fff';
    for (const e of [-1, 1]) { ctx.beginPath(); ctx.arc(e * 0.15, 0.005, 0.03, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#33241b'; ctx.beginPath(); ctx.ellipse(0, 0.12, 0.075, 0.05, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = '#33241b'; ctx.lineWidth = 0.035; ctx.beginPath(); ctx.arc(0, 0.12, 0.14, 0.5, Math.PI - 0.5); ctx.stroke();
    ctx.restore();
  }
}

/** The menu's sloth: reaches for the next branch, hauls, lets go. */
class SwingDemo extends Swing {
  private t = 0;
  private aim: [number, number] = [0, 0];
  private busy = false;
  constructor() { super(null); }
  override step() {
    if (!this.s) return;
    let fresh = false;
    this.t += STEP;
    if (!this.busy && this.t > 0.2) {
      const next = this.branches.find((b) => b.tip[1] < this.y - 0.8 && Math.hypot(b.tip[0] + b.side * 0.3 - this.x, b.tip[1] - this.y) < feel.reach);
      if (next) { this.aim = [next.tip[0] + next.side * 0.3 - this.x, next.tip[1] - this.y]; this.busy = fresh = true; this.t = 0; }
    }
    if (!this.busy) { super.step(null, false); return; }
    const pull = clamp((this.t - 0.25) / 0.45, 0, 1), k = pull * pull;
    super.step({ x: this.w / 2 + mix(this.aim[0], this.aim[0] * -0.35, k) * this.s, y: this.h * SIT + mix(this.aim[1], 3, k) * this.s }, fresh);
    if (this.t > 0.7) { this.busy = false; this.t = 0; }
  }
}

export const sloth: Toy = {
  id: 'sloth',
  name: 'Sloth',
  how: "Your finger is the claw on a sloth's very long arm. Grab, swing, let go.",
  desktop: 'Hold the mouse button to grab. Let go to fly.',
  levels: [{ name: 'Sloth', hint: 'Hold a branch, drag to swing the body, and let go to fly.' }],
  tally: (n) => `${n} m`,
  play: (_, sound) => new Swing(sound),
  demo: () => new SwingDemo(),
};
