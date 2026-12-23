/** Doomscroll: grab a button on an endless feed, flick it down, and you go flying up. World units, y points down. */
import { hapticTick } from '../../../lib/haptics';
import type { Sound } from '../sound';
import { clamp, dice, mix, type Finger, type Run, type Toy } from '../toy';
import { ads, posts } from './posts';

const STEP = 1 / 120;
/** Where the climber sits on screen, as a share of its height. */
const SIT = 0.6;
const feel = {
  gravity: 42,
  fastestFall: 46,
  fastestFlight: 85,
  /** Flick speed to flight speed. */
  gain: 1.2,
  boost: 1.5,
  /** Finger-sized reach around a button, and how long an early press keeps looking for one. */
  grab: 1.35,
  early: 0.28,
  /** Seconds a crumbling ad lasts. */
  crumble: 0.75,
  edge: 3.2,
};

type Kind = 'heart' | 'play' | 'ad' | 'scrub';
interface Hold { kind: Kind; x: number; y: number; home: number; post: Post; used: boolean; age: number }
interface Post { y: number; h: number; who: string; lines: string[]; holds: Hold[]; hue: number; art: number; ad: boolean; gone: number; stamp: string; night: number }

const wrap = (text: string, width: number) => {
  const out = [''];
  for (const word of text.split(' ')) {
    if ((out[out.length - 1] + ' ' + word).length > width) out.push('');
    out[out.length - 1] = `${out[out.length - 1]} ${word}`.trim();
  }
  return out;
};

class Climb implements Run {
  time = 0;
  readonly done = false;
  score = 0;
  protected x = 0;
  protected y = 0;
  protected vx = 0;
  protected vy = 0;
  protected hold: Hold | null = null;
  protected w = 0;
  protected h = 0;
  protected s = 0;
  protected readonly feed: Post[] = [];
  private readonly roll = dice(41);
  private readonly trail: [number, number][] = [];
  private seek = 0;
  private carry = 0;
  private held = 0;
  private clock = 0;
  private hand: [number, number] | null = null;
  private miss: { x: number; y: number; age: number } | null = null;
  private readonly bits: { x: number; y: number; u: number; v: number; age: number }[] = [];
  private readonly sound: Sound | null;

  constructor(sound: Sound | null) {
    this.sound = sound;
    this.grow(-60);
  }

  note() { return ''; }
  reading() { return `${Math.max(0, Math.round(-this.y / 2))} m`; }

  /** Write more feed until it reaches `top`. */
  private grow(top: number) {
    while (!this.feed.length || this.feed[this.feed.length - 1].y > top) {
      const { feed, roll } = this, n = feed.length;
      const floor = n ? feed[n - 1].y - 0.5 : -1.6;
      const far = Math.min(1, n / 55);
      const ad = n > 5 && roll() < 0.16 + far * 0.14;
      const h = ad ? 6 + far * 2 : mix(6, 12.5, far) + roll() * 2.5;
      const own = n - feed.filter((p) => p.ad).length;
      const [who, text] = ad ? ads[Math.floor(roll() * ads.length)] : posts[own < posts.length ? own : posts.length - 1 - Math.floor(roll() * 14)];
      const minutes = 21 * 60 + 41 + n * 9, hour = Math.floor(minutes / 60) % 24;
      const post: Post = {
        y: floor - h, h, who, lines: wrap(text, 31), holds: [], hue: Math.floor(roll() * 360), art: Math.floor(roll() * 5), ad, gone: 0,
        stamp: `${hour % 12 || 12}:${String(minutes % 60).padStart(2, '0')} ${hour < 12 ? 'am' : 'pm'}`, night: far,
      };
      const add = (kind: Kind, x: number, y: number) => post.holds.push({ kind, x, y, home: x, post, used: false, age: 0 });
      if (ad) add('ad', roll() < 0.5 ? -3.4 : 3.4, post.y + 1.1);
      else {
        add('heart', (roll() < 0.5 ? -1 : 1) * (1.2 + roll() * 2.3), post.y + h - 1);
        if (n > 3 && roll() < 0.4) add(roll() < 0.5 ? 'play' : 'scrub', n % 2 ? 1.4 : -1.4, post.y + h - 4.4);
        else if (n < 5) add('heart', -post.holds[0].x, post.y + h - 3.7);
      }
      feed.push(post);
    }
  }

  step(finger: Finger | null, fresh: boolean) {
    if (!this.s) return;
    this.clock += STEP;
    if (finger || this.time) this.time += STEP;
    const { trail } = this;
    const fx = finger ? (finger.x - this.w / 2) / this.s : 0, fy = finger ? (finger.y - this.h * SIT) / this.s : 0;

    for (const p of this.feed) {
      if (p.y > this.y + 40 || p.y + p.h < this.y - 40) continue;
      if (p.gone) p.gone = p.gone + STEP > 6 ? 0 : p.gone + STEP;
      for (const q of p.holds) if (q.kind === 'scrub' && q !== this.hold) q.x = 3.1 * Math.sin(this.clock * 0.9 + p.hue);
    }

    if (fresh) { trail.length = 0; this.seek = feel.early; this.hold = null; }
    if (finger) {
      trail.push([fx, fy]);
      if (trail.length > 16) trail.shift();
    }
    this.hand = finger ? [fx, fy] : null;

    if (finger && !this.hold && this.seek > 0) {
      this.seek -= STEP;
      let near = feel.grab, found: Hold | null = null;
      for (const p of this.feed) {
        if (p.gone) continue;
        for (const q of p.holds) {
          const d = Math.hypot(q.x - this.x - fx, q.y - this.y - fy);
          if (d < near) { near = d; found = q; }
        }
      }
      if (found) this.catch(found);
      else if (this.seek <= 0) this.miss = { x: this.x + fx, y: this.y + fy, age: 0 };
    }

    if (this.hold && !finger) this.fling();
    if (this.hold) {
      const q = this.hold;
      // The button stays under your finger, so the climber moves instead.
      const k = 1 - Math.exp(-55 * STEP);
      const nx = clamp(mix(this.x, q.x - fx, k), -feel.edge, feel.edge), ny = Math.min(0, mix(this.y, q.y - fy, k));
      this.vx = (nx - this.x) / STEP;
      this.vy = (ny - this.y) / STEP;
      this.x = nx;
      this.y = ny;
      this.held += STEP;
      this.carry *= Math.exp(-STEP / 0.3);
      q.age += STEP;
      if (q.kind === 'ad' && q.age > feel.crumble) {
        q.post.gone = STEP;
        this.hold = null;
        this.vx = this.vy = 0;
        this.sound?.thud(3);
        for (let i = 0; i < 14; i++) this.puff(q.x, q.y, 9);
      }
    } else {
      this.vy = Math.min(feel.fastestFall, this.vy + feel.gravity * STEP);
      this.vx *= 1 - 1.4 * STEP;
      this.x += this.vx * STEP;
      this.y += this.vy * STEP;
      if (Math.abs(this.x) > feel.edge) { this.x = Math.sign(this.x) * feel.edge; this.vx *= -0.5; }
      if (this.y >= 0) {
        if (this.vy > 8) { this.sound?.thud(this.vy / 7); hapticTick(); for (let i = 0; i < 10; i++) this.puff(this.x, 1.2, 6); }
        this.y = 0;
        this.vy = 0;
        this.vx *= 1 - 12 * STEP;
      }
    }

    this.score = Math.max(this.score, Math.round(-this.y / 2));
    this.grow(this.y - 60);
    if (this.miss && (this.miss.age += STEP) > 0.35) this.miss = null;
    for (const b of this.bits) { b.age += STEP; b.v += 30 * STEP; b.x += b.u * STEP; b.y += b.v * STEP; }
    while (this.bits.length && this.bits[0].age > 0.7) this.bits.shift();
    this.sound?.rush(this.hold ? 0 : clamp((Math.abs(this.vy) - 8) / 60, 0, 0.8), clamp(Math.abs(this.vy) / 70, 0, 1));
  }

  private puff(x: number, y: number, power: number) {
    const a = Math.random() * 6.3, v = power * (0.4 + Math.random() * 0.6);
    this.bits.push({ x, y, u: Math.cos(a) * v, v: Math.sin(a) * v - power * 0.4, age: 0 });
  }

  private catch(q: Hold) {
    this.hold = q;
    // Rising speed survives a quick catch, so fast chains build on each other.
    this.carry = Math.min(0, this.vy) * 0.65;
    this.held = 0;
    q.age = 0;
    if (!q.used && q.kind === 'heart') for (let i = 0; i < 8; i++) this.puff(q.x, q.y, 7);
    q.used = true;
    this.sound?.clack();
    hapticTick();
  }

  /** Let go: the fastest bit of the last few moments of the flick counts, as in any scrolling list. */
  private fling() {
    const { trail } = this, span = 7;
    let bx = 0, by = 0;
    for (let end = trail.length - 1; end >= Math.max(span, trail.length - 6); end--) {
      const u = (trail[end][0] - trail[end - span][0]) / (span * STEP), v = (trail[end][1] - trail[end - span][1]) / (span * STEP);
      if (Math.hypot(u, v) > Math.hypot(bx, by)) { bx = u; by = v; }
    }
    const power = feel.gain * (this.hold!.kind === 'play' ? feel.boost : 1);
    this.vx = -bx * power * 0.45;
    this.vy = -by * power + (by > 8 ? this.carry : 0);
    const fast = Math.hypot(this.vx, this.vy);
    if (fast > feel.fastestFlight) { this.vx *= feel.fastestFlight / fast; this.vy *= feel.fastestFlight / fast; }
    if (fast > 12) this.sound?.spring(fast / 18);
    this.hold = null;
  }

  draw(ctx: CanvasRenderingContext2D, w: number, h: number) {
    this.w = w;
    this.h = h;
    const s = (this.s = clamp(Math.min(w / 10, h / 15), 22, 56));
    const late = clamp(-this.y / 420, 0, 1);
    ctx.fillStyle = `hsl(${mix(225, 262, late)} ${mix(38, 45, late)}% ${mix(24, 7, late)}%)`;
    ctx.fillRect(0, 0, w, h);
    ctx.save();
    ctx.translate(w / 2 - this.x * s, h * SIT - this.y * s);
    ctx.scale(s, s);
    const top = this.y - (h * SIT) / s - 1, bottom = this.y + (h * (1 - SIT)) / s + 1;
    ctx.fillStyle = '#141225';
    ctx.fillRect(-60, 1.3, 120, 40);
    ctx.fillStyle = '#ffffff30';
    ctx.fillRect(-60, 1.3, 120, 0.08);
    for (const p of this.feed) if (p.y < bottom + 12 && p.y + p.h > top) this.card(ctx, p);
    for (const p of this.feed) if (!p.gone && p.y < bottom && p.y + p.h > top) for (const q of p.holds) this.button(ctx, q);
    for (const b of this.bits) {
      ctx.globalAlpha = 1 - b.age / 0.7;
      ctx.fillStyle = '#ff6b8b';
      ctx.beginPath(); ctx.arc(b.x, b.y, 0.14, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (this.miss) {
      ctx.strokeStyle = `rgba(255,255,255,${0.6 - this.miss.age * 1.7})`;
      ctx.lineWidth = 0.08;
      ctx.beginPath(); ctx.arc(this.miss.x, this.miss.y, 0.5 + this.miss.age * 2, 0, 7); ctx.stroke();
    }
    this.climber(ctx);
    ctx.restore();
    // Speed lines
    const rush = clamp((Math.abs(this.vy) - 26) / 50, 0, 1);
    if (!this.hold && rush > 0) {
      ctx.strokeStyle = `rgba(255,255,255,${0.35 * rush})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < 12; i++) {
        const x = ((i * 0.618) % 1) * w, y = ((((i * 0.37 + (-this.y * s) / h) % 1.3) + 1.3) % 1.3) * h - 0.15 * h;
        ctx.moveTo(x, y); ctx.lineTo(x, y + 40 + 90 * rush);
      }
      ctx.stroke();
    }
  }

  private card(ctx: CanvasRenderingContext2D, p: Post) {
    ctx.save();
    if (p.gone) {
      const back = clamp((p.gone - 5.6) / 0.4, 0, 1);
      ctx.globalAlpha = back || Math.max(0, 1 - p.gone * 1.6);
      if (!back) { ctx.translate(0, p.gone * p.gone * 24); ctx.rotate(p.gone * 0.12); }
    }
    const dark = p.night > 0.45;
    ctx.fillStyle = p.ad ? '#ffe27a' : dark ? `hsl(255 24% ${mix(28, 15, p.night)}%)` : '#fdfbff';
    ctx.beginPath(); ctx.roundRect(-4.7, p.y, 9.4, p.h, 0.5); ctx.fill();
    const ink = dark && !p.ad ? '#efeaff' : '#241f38', soft = dark && !p.ad ? '#b5abd6' : '#67607f';
    ctx.fillStyle = `hsl(${p.hue} 65% 60%)`;
    ctx.beginPath(); ctx.arc(-3.85, p.y + 0.95, 0.45, 0, 7); ctx.fill();
    const shift = p.ad && p.holds[0].x < 0 ? 1.3 : 0;
    if (shift) { ctx.fillStyle = '#ffe27a'; ctx.fillRect(-4.4, p.y + 0.4, 1.1, 1.1); }
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillStyle = ink;
    ctx.font = '700 0.46px system-ui, sans-serif';
    ctx.fillText(p.who, -3.2 + shift * 0.7, p.y + 0.8);
    ctx.fillStyle = soft;
    ctx.font = '500 0.36px system-ui, sans-serif';
    ctx.fillText(p.ad ? 'Sponsored' : p.stamp, -3.2 + shift * 0.7, p.y + 1.28);
    ctx.fillStyle = ink;
    ctx.font = '500 0.54px system-ui, sans-serif';
    p.lines.forEach((line, i) => ctx.fillText(line, -4.2, p.y + 2.25 + i * 0.7));
    const y = p.y + 2.3 + p.lines.length * 0.7, room = p.h - (y - p.y) - (p.ad ? 0.5 : 1.9);
    if (room > 1) this.art(ctx, p, y, room);
    ctx.restore();
  }

  /** A quick picture for the post. */
  private art(ctx: CanvasRenderingContext2D, p: Post, y: number, room: number) {
    ctx.save();
    ctx.beginPath(); ctx.roundRect(-4.2, y, 8.4, room, 0.3); ctx.clip();
    ctx.fillStyle = `hsl(${p.hue} 48% ${mix(72, 30, p.night)}%)`;
    ctx.fillRect(-4.2, y, 8.4, room);
    const mid = y + room / 2, r = Math.min(room * 0.34, 2.2), deep = `hsl(${p.hue + 40} 50% ${mix(45, 18, p.night)}%)`;
    ctx.fillStyle = deep;
    ctx.beginPath();
    if (p.art === 0) { // hills
      ctx.moveTo(-4.2, y + room); ctx.lineTo(-4.2, mid + r * 0.4); ctx.quadraticCurveTo(-2, mid - r, 0.4, mid + r * 0.5); ctx.quadraticCurveTo(2.4, mid - r * 0.3, 4.2, mid + r * 0.3); ctx.lineTo(4.2, y + room);
    } else if (p.art === 1) { // a cat, doing it
      ctx.ellipse(0, mid + r * 0.5, r * 0.8, r * 0.7, 0, 0, 7); ctx.moveTo(r * 0.5, mid - r * 0.4); ctx.arc(0, mid - r * 0.4, r * 0.5, 0, 7);
      ctx.moveTo(-r * 0.5, mid - r * 0.4); ctx.lineTo(-r * 0.42, mid - r * 1.15); ctx.lineTo(0, mid - r * 0.8); ctx.lineTo(r * 0.42, mid - r * 1.15); ctx.lineTo(r * 0.5, mid - r * 0.4);
    } else if (p.art === 2) { // a loaf
      ctx.ellipse(0, mid + r * 0.2, r * 1.25, r * 0.62, 0, Math.PI, 0); ctx.lineTo(r * 1.2, mid + r * 0.55); ctx.lineTo(-r * 1.2, mid + r * 0.55);
    } else if (p.art === 3) { // a chart that only goes one way
      for (let i = 0; i < 6; i++) ctx.rect(-3.3 + i * 1.12, y + room - (room * (i + 1)) / 7.5, 0.8, room);
    } else { // a duck
      ctx.ellipse(-r * 0.1, mid + r * 0.35, r, r * 0.55, 0, 0, 7); ctx.moveTo(r * 1.1, mid - r * 0.4); ctx.arc(r * 0.68, mid - r * 0.4, r * 0.42, 0, 7);
      ctx.moveTo(r, mid - r * 0.5); ctx.lineTo(r * 1.6, mid - r * 0.28); ctx.lineTo(r, mid - r * 0.15);
    }
    ctx.fill();
    ctx.restore();
  }

  private button(ctx: CanvasRenderingContext2D, q: Hold) {
    const on = q === this.hold, shake = on && q.kind === 'ad' ? Math.sin(this.clock * 90) * 0.1 * q.age : 0;
    if (q.kind === 'scrub') {
      ctx.fillStyle = 'rgba(20,16,36,.45)';
      ctx.beginPath(); ctx.roundRect(-3.9, q.y - 0.12, 7.8, 0.24, 0.12); ctx.fill();
    }
    ctx.save();
    ctx.translate(q.x + shake, q.y);
    ctx.scale(on ? 1.18 : 1, on ? 1.18 : 1);
    ctx.fillStyle = q.kind === 'heart' ? (q.used ? '#ff3d6b' : '#fff') : q.kind === 'play' ? '#17b890' : q.kind === 'ad' ? '#241f38' : '#4d7cff';
    ctx.strokeStyle = q.kind === 'heart' ? '#ff3d6b' : 'rgba(255,255,255,.85)';
    ctx.lineWidth = 0.12;
    ctx.beginPath(); ctx.arc(0, 0, 0.78, 0, 7); ctx.fill(); ctx.stroke();
    ctx.beginPath();
    if (q.kind === 'heart') {
      ctx.fillStyle = q.used ? '#fff' : '#ff3d6b';
      ctx.moveTo(0, 0.4); ctx.bezierCurveTo(-0.75, -0.08, -0.36, -0.62, 0, -0.2); ctx.bezierCurveTo(0.36, -0.62, 0.75, -0.08, 0, 0.4); ctx.fill();
    } else if (q.kind === 'play') {
      ctx.fillStyle = '#fff'; ctx.moveTo(-0.24, -0.38); ctx.lineTo(0.42, 0); ctx.lineTo(-0.24, 0.38); ctx.fill();
    } else if (q.kind === 'ad') {
      ctx.lineWidth = 0.15; ctx.lineCap = 'round'; ctx.moveTo(-0.27, -0.27); ctx.lineTo(0.27, 0.27); ctx.moveTo(0.27, -0.27); ctx.lineTo(-0.27, 0.27); ctx.stroke();
    } else {
      ctx.lineWidth = 0.13; ctx.lineCap = 'round'; ctx.moveTo(-0.14, -0.26); ctx.lineTo(-0.42, 0); ctx.lineTo(-0.14, 0.26); ctx.moveTo(0.14, -0.26); ctx.lineTo(0.42, 0); ctx.lineTo(0.14, 0.26); ctx.stroke();
    }
    ctx.restore();
  }

  private climber(ctx: CanvasRenderingContext2D) {
    const { x, y, hold, clock } = this, air = !hold && y < 0;
    const lean = clamp(this.vx * 0.012, -0.5, 0.5), flap = Math.sin(clock * 22) * (air ? clamp(this.vy / 30, 0, 1) : 0);
    const limb = (ax: number, ay: number, bx: number, by: number, colour: string, wide: number) => {
      ctx.strokeStyle = colour; ctx.lineWidth = wide; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
    };
    ctx.save();
    ctx.translate(x, y);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const reach: [number, number] = hold ? [hold.x - x, hold.y - y] : this.hand && this.seek > 0 ? this.hand : [-0.75, air ? -0.9 - flap * 0.4 : 0.55];
    const kick = clamp(-this.vy / 60, -0.4, 0.5);
    for (const wide of [0.62, 0.36]) { // outline first, then colour, so the climber reads on any post
      const skin = wide > 0.5 ? '#14112a' : '#f2b28a', trousers = wide > 0.5 ? '#14112a' : '#3f6fd8', top = wide > 0.5 ? '#14112a' : '#ff9c2e';
      limb(-0.14, 0.45, -0.3 - lean - (air ? 0.2 : 0), 1.12 + kick * 0.5 - flap * 0.2, trousers, wide);
      limb(0.14, 0.45, 0.32 - lean + (air ? 0.2 : 0), 1.12 + kick * 0.3 + flap * 0.2, trousers, wide);
      limb(0.24, -0.35, 0.75, air ? -0.8 + flap * 0.5 : hold ? 0.3 : 0.5, skin, wide * 0.85);
      limb(0, -0.32, 0, 0.35, top, wide + 0.36);
      limb(-0.2, -0.4, reach[0], reach[1], skin, wide * 0.85);
      ctx.fillStyle = skin;
      ctx.beginPath(); ctx.arc(lean * 0.6, -1.02, 0.4 + (wide > 0.5 ? 0.13 : 0), 0, 7); ctx.fill();
    }
    ctx.fillStyle = '#5a2f2a';
    ctx.beginPath(); ctx.arc(lean * 0.6, -1.1, 0.42, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#14112a';
    const look = clamp(this.vy * 0.004, -0.1, 0.14), wide = air && this.vy > 14 ? 0.09 : 0.06;
    for (const e of [-0.14, 0.14]) { ctx.beginPath(); ctx.arc(lean * 0.6 + e, -0.95 + look, wide, 0, 7); ctx.fill(); }
    ctx.restore();
  }
}

/** The menu's climber: grabs whatever is above, and flicks. */
class ClimbDemo extends Climb {
  private at: [number, number] | null = null;
  private t = 0;
  constructor() { super(null); }
  override step() {
    if (!this.s) return;
    let fresh = false;
    if (!this.at && this.vy > -6) {
      let pick: Hold | null = null;
      for (const p of this.feed) for (const q of p.holds) {
        const up = this.y - q.y;
        if (!p.gone && q.kind !== 'ad' && up > -1 && up < 5.6 && (!pick || q.y < pick.y)) pick = q;
      }
      if (pick) { this.at = [this.w / 2 + (pick.x - this.x) * this.s, this.h * SIT + (pick.y - this.y) * this.s]; this.t = 0; fresh = true; }
    }
    if (this.at) {
      this.t += STEP;
      const pull = clamp(this.t - 0.16, 0, 1);
      super.step({ x: this.at[0], y: this.at[1] + pull * pull * 95 * this.s }, fresh);
      if (this.t > 0.34) this.at = null;
    } else super.step(null, false);
  }
}

export const doomscroll: Toy = {
  id: 'doom',
  name: 'Doomscroll',
  how: 'Grab a button, flick down, and you go flying up the feed.',
  desktop: 'Drag and flick with the mouse.',
  levels: [{ name: 'Doomscroll', hint: 'Grab a heart, flick it down and let go. Catch another on the way past.' }],
  tally: (n) => `${n} m`,
  play: (_, sound) => new Climb(sound),
  demo: () => new ClimbDemo(),
};
