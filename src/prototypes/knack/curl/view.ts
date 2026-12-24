import { hapticTick } from '../../../lib/haptics';
import type { Sound } from '../sound';
import { clamp, dice, lantern, mix, type Finger, type Run, type Toy } from '../toy';
import { levels, type CurlLevel } from './levels';
import { BEADS, Creature, RADIUS, STEP, type Point } from './sim';

interface Look { sky: [string, string]; sun: string; hills: [string, string]; earth: string; seam: string; rim: string }

const looks: Look[] = [
  { sky: ['#f7d9a8', '#f3a886'], sun: '#fdf0cf', hills: ['#e59a80', '#c9777a'], earth: '#4b2b46', seam: '#5b3752', rim: '#8e4f5f' },
  { sky: ['#f4c79a', '#ec8f7d'], sun: '#fde7bd', hills: ['#d67f78', '#b0627a'], earth: '#43284a', seam: '#523457', rim: '#8a4a66' },
  { sky: ['#cfb6c9', '#ee9f8c'], sun: '#fbe3c5', hills: ['#bd7e97', '#93628f'], earth: '#372649', seam: '#46335a', rim: '#7d4b73' },
  { sky: ['#8f8fbd', '#e79c96'], sun: '#fbe8d2', hills: ['#8b6c9f', '#685488'], earth: '#2c2444', seam: '#3a3056', rim: '#6d4d7d' },
  { sky: ['#39406f', '#d98a93'], sun: '#f8ecda', hills: ['#6c5b92', '#4a4377'], earth: '#241f3d', seam: '#322b51', rim: '#61497a' },
];

const inside = (points: readonly Point[], x: number, y: number) => {
  let odd = false;
  points.forEach(([ax, ay], i) => {
    const [bx, by] = points[(i + 1) % points.length];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) odd = !odd;
  });
  return odd;
};

/** The parts of an outline that face open air, so overlapping ground has no seams. */
function openEdges(points: readonly Point[], all: readonly (readonly Point[])[]) {
  const path = new Path2D(), others = all.filter((q) => q !== points);
  points.forEach(([ax, ay], i) => {
    const [bx, by] = points[(i + 1) % points.length];
    const length = Math.hypot(bx - ax, by - ay), steps = Math.max(1, Math.ceil(length / 0.25));
    let drawing = false;
    for (let k = 0; k < steps; k++) {
      const t = (k + 0.5) / steps, x = ax + (bx - ax) * t, y = ay + (by - ay) * t;
      if (others.some((q) => inside(q, x, y))) { drawing = false; continue; }
      if (!drawing) path.moveTo(ax + ((bx - ax) * k) / steps, ay + ((by - ay) * k) / steps);
      path.lineTo(ax + ((bx - ax) * (k + 1)) / steps, ay + ((by - ay) * (k + 1)) / steps);
      drawing = true;
    }
  });
  return path;
}

class CurlRun implements Run {
  time = 0;
  done = false;
  protected readonly body: Creature;
  protected readonly level: CurlLevel;
  private readonly look: Look;
  private readonly sound: Sound | null;
  private readonly shapes: { slick: boolean; fill: Path2D; rim: Path2D; box: [number, number, number, number]; peg: Point | null; seams: Path2D }[];
  private camX: number;
  private camY: number;
  private clock = 0;
  private started = false;
  private scale = 45;
  private offX = 0;
  private offY = 0;
  private last: Finger | null = null;
  private readonly trail: Finger[] = [];
  private surprise = 0;
  private blink = 2;
  private readonly dust: { x: number; y: number; u: number; v: number; age: number }[] = [];

  constructor(level: CurlLevel, look: Look, sound: Sound | null) {
    this.level = level;
    this.look = look;
    this.sound = sound;
    this.body = new Creature(level);
    [this.camX, this.camY] = this.body.centre;
    const roll = dice(level.name.length * 131);
    const all = [...(level.slick ?? []), ...level.solids];
    this.shapes = all.map((points) => {
      const slick = !!level.slick?.includes(points);
      const fill = new Path2D(), seams = new Path2D();
      points.forEach(([x, y], i) => fill[i ? 'lineTo' : 'moveTo'](x, y));
      fill.closePath();
      const xs = points.map((p) => p[0]), ys = points.map((p) => p[1]);
      const box: [number, number, number, number] = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
      const peg = points.length === 14 && box[2] - box[0] < 0.6 ? ([(box[0] + box[2]) / 2, (box[1] + box[3]) / 2] as const) : null;
      if (!peg) {
        for (let k = 0; k < (box[2] - box[0]) * (box[3] - box[1]) * 0.16; k++) {
          const x = mix(box[0], box[2], roll()), y = mix(box[1], box[3], roll()), long = 0.25 + roll() * 0.9;
          seams.moveTo(x, y); seams.quadraticCurveTo(x + long / 2, y + 0.12, x + long, y);
        }
      }
      return { slick, fill, rim: openEdges(points, all), box, peg, seams };
    });
  }

  note() {
    const { falls } = this.body;
    return this.level.burrow ? `${falls || 'no'} ${falls === 1 ? 'fall' : 'falls'}` : '';
  }

  step(finger: Finger | null, fresh: boolean) {
    const { body, trail, scale } = this;
    if (this.done) finger = null;
    if (finger && (fresh || !this.last)) {
      // Take whichever end is nearer. It moves with your finger, so you needn't touch it exactly.
      const x = (finger.x - this.offX) / scale, y = (finger.y - this.offY) / scale, head = BEADS - 1;
      body.grab(Math.hypot(body.x[head] - x, body.y[head] - y) < Math.hypot(body.x[0] - x, body.y[0] - y) ? 1 : 0);
      trail.length = 0;
      this.started = true;
      hapticTick();
    } else if (finger && this.last) body.drag((finger.x - this.last.x) / scale, (finger.y - this.last.y) / scale);
    if (finger) {
      trail.push(finger);
      if (trail.length > 14) trail.shift();
    } else if (this.last) {
      const span = 7;
      let u = 0, v = 0;
      for (let end = trail.length - 1; end >= Math.max(span, trail.length - 5); end--) {
        const a = (trail[end].x - trail[end - span].x) / (span * STEP * scale), b = (trail[end].y - trail[end - span].y) / (span * STEP * scale);
        if (Math.hypot(a, b) > Math.hypot(u, v)) { u = a; v = b; }
      }
      const how = body.release(u, v);
      if (how === 'stick') { this.sound?.clack(); hapticTick(); }
      if (how === 'leap') this.sound?.spring(2.5);
    }
    this.last = finger;
    this.advance();
  }

  protected advance() {
    const { body } = this;
    const flying = !body.touching.some(Boolean), { falls } = body;
    body.step();
    if (body.falls > falls) {
      this.surprise = 1;
      this.sound?.spring(4);
    }
    if (this.started && !this.done) this.time += STEP;
    if (body.knock > 3.2) {
      this.sound?.thud(body.knock * 0.4);
      this.surprise = Math.max(this.surprise, clamp(body.knock / 14, 0, 1));
      if (flying) this.puff();
    }
    body.knock = 0;
    this.surprise = Math.max(0, this.surprise - STEP * 1.6);
    if (!this.done && body.near(this.level.goal, 0.72)) {
      this.done = true;
      this.sound?.found();
    }
  }

  private puff() {
    const { body } = this;
    for (let i = 0; i < BEADS; i += 2) {
      if (!body.touching[i] || this.dust.length > 40) continue;
      for (const side of [-1, 1]) this.dust.push({ x: body.x[i], y: body.y[i] + RADIUS * 0.8, u: side * (0.4 + Math.random()), v: -0.3 - Math.random() * 0.6, age: 0 });
    }
  }

  draw(ctx: CanvasRenderingContext2D, w: number, h: number, dt: number) {
    const { body, look, level } = this;
    this.clock += dt;
    const S = clamp(Math.min(w / 8.6, h / 11), 34, 74);
    const [cx, cy] = body.centre, follow = 1 - Math.exp(-dt * 6);
    this.camX += (cx + 0.7 - this.camX) * follow;
    this.camY += (cy - this.camY) * follow;
    const ox = w / 2 - this.camX * S, oy = h * 0.55 - this.camY * S;
    this.scale = S;
    this.offX = ox;
    this.offY = oy;
    const left = -ox / S, top = -oy / S, right = left + w / S, bottom = top + h / S;

    this.drawSky(ctx, w, h, S);
    ctx.save();
    ctx.translate(ox, oy);
    ctx.scale(S, S);
    ctx.lineCap = ctx.lineJoin = 'round';

    const [gx, gy] = level.goal;
    ctx.strokeStyle = 'rgba(60,34,60,.6)';
    ctx.lineWidth = 0.05;
    ctx.beginPath(); ctx.moveTo(gx, gy - 0.4); ctx.lineTo(gx, gy - 14); ctx.stroke();

    const shown = this.shapes.filter((s) => s.box[0] < right + 1 && s.box[2] > left - 1 && s.box[1] < bottom + 1 && s.box[3] > top - 1);
    ctx.fillStyle = look.earth;
    for (const s of shown) if (!s.peg) ctx.fill(s.fill);
    for (const s of shown) {
      if (s.peg) {
        this.drawPeg(ctx, s.peg);
        continue;
      }
      ctx.save();
      ctx.clip(s.fill);
      ctx.strokeStyle = look.seam;
      ctx.lineWidth = 0.06;
      ctx.stroke(s.seams);
      ctx.strokeStyle = s.slick ? '#bfe3e0' : look.rim;
      ctx.lineWidth = 0.26;
      ctx.stroke(s.rim);
      if (s.slick) {
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 0.09;
        ctx.setLineDash([0.9, 1.4]);
        ctx.stroke(s.rim);
        ctx.setLineDash([]);
      }
      ctx.restore();
    }

    if (level.burrow) {
      // Two ends of the same hole.
      this.drawHole(ctx, level.burrow[0] - 0.55, level.burrow[1] + 0.02, 0.62);
      this.drawHole(ctx, level.start[0] - 2.2, level.start[1] - 0.42, 0.5);
    }

    ctx.fillStyle = look.rim;
    for (const d of this.dust) {
      d.age += dt; d.x += d.u * dt; d.y += d.v * dt; d.v += 0.8 * dt;
      ctx.globalAlpha = clamp(0.6 - d.age, 0, 1);
      ctx.beginPath(); ctx.arc(d.x, d.y, 0.05 + d.age * 0.16, 0, 7); ctx.fill();
    }
    while (this.dust.length && this.dust[0].age > 0.6) this.dust.shift();
    ctx.globalAlpha = 1;

    this.drawBody(ctx, dt);
    lantern(ctx, gx, gy, 0.34, this.clock, this.done);
    this.drawEnds(ctx);
    ctx.restore();
  }

  /** A ring on each end: solid while it holds, dashed while loose, filled when letting go would stick. */
  private drawEnds(ctx: CanvasRenderingContext2D) {
    const { body } = this;
    if (this.done) return;
    for (const e of [0, 1]) {
      const i = body.end(e), led = body.pulled === e, ready = led && !!body.hold(e);
      ctx.globalAlpha = led || !this.started ? 0.95 : 0.5;
      ctx.strokeStyle = ready ? '#b9ffd0' : '#fffaee';
      ctx.lineWidth = led ? 0.07 : 0.05;
      ctx.setLineDash(body.stuck[e] || ready ? [] : [0.13, 0.13]);
      ctx.beginPath(); ctx.arc(body.x[i], body.y[i], led ? 0.46 : 0.38 + (this.started ? 0 : 0.05 * Math.sin(this.clock * 4)), 0, 7); ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
  }

  private drawSky(ctx: CanvasRenderingContext2D, w: number, h: number, S: number) {
    const { look } = this;
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, look.sky[0]);
    sky.addColorStop(1, look.sky[1]);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    const rise = -this.camY * S;
    ctx.fillStyle = look.sun;
    ctx.beginPath();
    ctx.arc(w * 0.72 - this.camX * S * 0.02, h * 0.24 + rise * 0.04, Math.min(w, h) * 0.13, 0, 7);
    ctx.fill();
    look.hills.forEach((colour, i) => {
      const depth = [0.12, 0.26][i], base = h * [0.56, 0.68][i] + rise * depth * 0.6;
      ctx.fillStyle = colour;
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let x = 0; x <= w + 12; x += 12) {
        const p = (x + this.camX * S * depth) / (150 + i * 40);
        ctx.lineTo(x, base - (Math.sin(p) * 26 + Math.sin(p * 2.3 + 1 + i) * 14 + Math.sin(p * 0.43) * 30));
      }
      ctx.lineTo(w + 12, h);
      ctx.fill();
    });
  }

  private drawHole(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
    ctx.fillStyle = this.look.rim;
    ctx.beginPath(); ctx.ellipse(x, y, r * 1.22, r * 1.18, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#170f22';
    ctx.beginPath(); ctx.ellipse(x + 0.04, y + 0.03, r, r * 0.96, 0, 0, 7); ctx.fill();
  }

  private drawPeg(ctx: CanvasRenderingContext2D, [x, y]: Point) {
    ctx.fillStyle = 'rgba(60,34,60,.25)';
    ctx.beginPath(); ctx.arc(x + 0.08, y + 0.12, 0.29, 0, 7); ctx.fill();
    ctx.fillStyle = '#8a5530';
    ctx.beginPath(); ctx.arc(x, y, 0.27, 0, 7); ctx.fill();
    ctx.fillStyle = '#d9a25c';
    ctx.beginPath(); ctx.arc(x - 0.02, y - 0.02, 0.21, 0, 7); ctx.fill();
    ctx.strokeStyle = '#a56c39';
    ctx.lineWidth = 0.035;
    ctx.beginPath(); ctx.arc(x - 0.02, y - 0.02, 0.12, 0.4, 5.6); ctx.stroke();
  }

  /** Points and normals along the body, a few per bead so curves stay round. */
  private spine() {
    const { x, y } = this.body, out: { x: number; y: number; nx: number; ny: number; t: number }[] = [];
    const PER = 4;
    for (let i = 0; i < BEADS - 1; i++) {
      const a = Math.max(0, i - 1), d = Math.min(BEADS - 1, i + 2);
      for (let k = 0; k < PER + (i === BEADS - 2 ? 1 : 0); k++) {
        const t = k / PER;
        const at = (v: Float64Array) => 0.5 * (2 * v[i] + (v[i + 1] - v[a]) * t + (2 * v[a] - 5 * v[i] + 4 * v[i + 1] - v[d]) * t * t + (3 * v[i] - v[a] - 3 * v[i + 1] + v[d]) * t * t * t);
        out.push({ x: at(x), y: at(y), nx: 0, ny: 0, t: (i + t) / (BEADS - 1) });
      }
    }
    out.forEach((p, i) => {
      const a = out[Math.max(0, i - 1)], b = out[Math.min(out.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      p.nx = -(b.y - a.y) / l; p.ny = (b.x - a.x) / l;
    });
    return out;
  }

  private drawBody(ctx: CanvasRenderingContext2D, dt: number) {
    const spine = this.spine(), { body } = this;
    const width = (t: number) => RADIUS * (0.62 + 0.38 * Math.min(1, t * 4)) * (1 + 0.1 * Math.sin(t * Math.PI));
    const tube = (from: number, to: number) => {
      // from/to run across the body: -1 is the back, 1 is the belly.
      ctx.beginPath();
      spine.forEach((p, i) => ctx[i ? 'lineTo' : 'moveTo'](p.x + p.nx * width(p.t) * from, p.y + p.ny * width(p.t) * from));
      for (let i = spine.length - 1; i >= 0; i--) { const p = spine[i]; ctx.lineTo(p.x + p.nx * width(p.t) * to, p.y + p.ny * width(p.t) * to); }
      ctx.closePath();
    };
    const tail = spine[0], head = spine[spine.length - 1];
    // Little feet on the belly side.
    ctx.strokeStyle = '#7e2f38';
    ctx.lineWidth = 0.075;
    ctx.beginPath();
    for (let i = 5; i < spine.length - 6; i += 5) {
      const p = spine[i];
      ctx.moveTo(p.x + p.nx * 0.12, p.y + p.ny * 0.12);
      ctx.lineTo(p.x + p.nx * 0.235, p.y + p.ny * 0.235);
    }
    ctx.stroke();

    ctx.fillStyle = '#ef7048';
    ctx.beginPath(); ctx.arc(tail.x, tail.y, width(0), 0, 7); ctx.fill();
    tube(-1, 1); ctx.fill();
    ctx.fillStyle = '#ffd59a';
    tube(0.4, 1); ctx.fill();
    ctx.strokeStyle = '#c94a3c';
    ctx.lineWidth = 0.055;
    ctx.beginPath();
    for (let i = 4; i < spine.length - 7; i += 5) {
      const p = spine[i], r = width(p.t);
      ctx.moveTo(p.x - p.nx * r * 0.95, p.y - p.ny * r * 0.95);
      ctx.lineTo(p.x + p.nx * r * 0.3, p.y + p.ny * r * 0.3);
    }
    ctx.stroke();

    const fx = head.ny, fy = -head.nx, R = 0.25;
    const at = (f: number, n: number) => [head.x + fx * f + head.nx * n, head.y + fy * f + head.ny * n] as const;
    ctx.strokeStyle = '#7e2f38';
    ctx.lineWidth = 0.045;
    ctx.beginPath();
    for (const k of [0.02, 0.14]) {
      const [ax, ay] = at(k, -0.2), [bx, by] = at(k + 0.12, -0.44);
      ctx.moveTo(ax, ay); ctx.lineTo(bx, by);
    }
    ctx.stroke();
    ctx.fillStyle = '#7e2f38';
    for (const k of [0.02, 0.14]) { const [bx, by] = at(k + 0.12, -0.44); ctx.beginPath(); ctx.arc(bx, by, 0.05, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#f58a58';
    ctx.beginPath(); ctx.arc(head.x, head.y, R, 0, 7); ctx.fill();
    this.blink -= dt;
    if (this.blink < -0.12) this.blink = 1.6 + Math.random() * 3;
    const [ex, ey] = at(0.08, -0.05), wide = 1 + this.surprise * 0.5;
    if (this.done || this.blink < 0) {
      ctx.strokeStyle = '#4a1d2a'; ctx.lineWidth = 0.045;
      const [a, b] = at(0.01, -0.03), [c, d] = at(0.15, -0.03), [m, n] = at(0.08, -0.11);
      ctx.beginPath(); ctx.moveTo(a, b); ctx.quadraticCurveTo(m, n, c, d); ctx.stroke();
    } else {
      ctx.fillStyle = '#fff8ea';
      ctx.beginPath(); ctx.arc(ex, ey, 0.092 * wide, 0, 7); ctx.fill();
      // It keeps an eye on the lantern.
      const gx = this.level.goal[0] - head.x, gy = this.level.goal[1] - head.y, g = Math.hypot(gx, gy) || 1;
      ctx.fillStyle = '#3b1626';
      ctx.beginPath(); ctx.arc(ex + (gx / g) * 0.032, ey + (gy / g) * 0.032, 0.054, 0, 7); ctx.fill();
    }
    ctx.fillStyle = 'rgba(214,66,66,.4)';
    const [kx, ky] = at(-0.02, 0.09);
    ctx.beginPath(); ctx.arc(kx, ky, 0.055, 0, 7); ctx.fill();
    const [mx, my] = at(0.15, 0.09);
    ctx.fillStyle = ctx.strokeStyle = '#4a1d2a';
    ctx.lineWidth = 0.035;
    ctx.beginPath();
    if (this.surprise > 0.25 || !body.touching.some(Boolean)) { ctx.arc(mx, my, 0.04, 0, 7); ctx.fill(); }
    else { const [a, b] = at(0.09, 0.09), [c, d] = at(0.2, 0.06), [m, n] = at(0.16, 0.13); ctx.moveTo(a, b); ctx.quadraticCurveTo(m, n, c, d); ctx.stroke(); }
  }

}

const lawn: CurlLevel = {
  name: 'Demo', hint: '', start: [0, -0.3], goal: [400, -3],
  solids: [[...Array.from({ length: 110 }, (_, i) => [i - 8, 0.28 * Math.sin(i * 0.62) + 0.16 * Math.sin(i * 0.31)] as const), [102, 14], [-8, 14]]],
};

/** The menu's caterpillar: head, then tail, then head. */
class CurlDemo extends CurlRun {
  constructor() { super(lawn, looks[0], null); }
  override step() {
    const { body } = this, t = body.time % 1.5, which = t < 0.75 ? 1 : 0, u = (t % 0.75) / 0.55;
    if (body.time > 0.4) {
      if (u < 1 && body.pulled !== which) body.grab(which);
      if (u < 1) body.drag((1.45 / 0.55) * STEP, 5.4 * (u - 0.42) * STEP);
      else if (body.pulled >= 0) body.release(0, 0);
    }
    this.advance();
  }
}

export const curl: Toy = {
  id: 'curl',
  name: 'Curl',
  how: 'Drag either end of a caterpillar. The other end holds on.',
  desktop: 'Drag with the mouse.',
  levels,
  play: (n, sound) => new CurlRun(levels[n], looks[n], sound),
  demo: () => new CurlDemo(),
};
