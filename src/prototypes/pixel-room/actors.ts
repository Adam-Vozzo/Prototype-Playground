// Everything that moves. Nothing here is a sprite sheet: the player, vines, lamp,
// flame and particles are simulated and then drawn pixel by pixel into a
// 384×216 buffer every frame (albedo + emission), which the GPU lights like the room.

import type { Lamp } from './gfx';
import { W, H, TILE, RAMP, tileAt, isSolidTile, isOneWay, hash2, vnoise, BRAZIER, SPAWN, CAGE_ANCHOR, VINE_COLS } from './room';

export const EMIT = { SEEN_AND_LIGHT: 0, SEEN_ONLY: 1, LIGHT_ONLY: 2 } as const;

const srgbLin = (c: number, k: number): [number, number, number] =>
  [((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255].map((v) => v ** 2.2 * k) as [number, number, number];

// ---------- the per-frame pixel layer ----------
export class DynLayer {
  alb = new Uint8Array(W * H * 4);
  emis = new Uint8Array(W * H * 4);
  clear() { this.alb.fill(0); this.emis.fill(0); }
  put(x: number, y: number, c: number) {
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const i = (y * W + x) * 4, a = this.alb;
    a[i] = (c >> 16) & 255; a[i + 1] = (c >> 8) & 255; a[i + 2] = c & 255; a[i + 3] = 255;
  }
  /**
   * strength is in radiance units (how bright the pixel looks, 0..63).
   * mode: SEEN_AND_LIGHT also feeds the cascades. Everything that moves uses
   * SEEN_ONLY: a small moving emitter is hit or missed by different probe rays
   * from frame to frame, which makes the whole room's light crawl. Moving lights
   * that matter are sent as lamps instead (see lamps()).
   */
  glow(x: number, y: number, c: number, strength: number, mode: number = EMIT.SEEN_AND_LIGHT) {
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const i = (y * W + x) * 4, e = this.emis;
    e[i] = (c >> 16) & 255; e[i + 1] = (c >> 8) & 255; e[i + 2] = c & 255;
    e[i + 3] = (mode << 6) | Math.max(1, Math.min(63, Math.round(strength)));
  }
  lit(x: number, y: number, c: number, strength: number, mode: number = EMIT.SEEN_AND_LIGHT) { this.put(x, y, c); this.glow(x, y, c, strength, mode); }
  line(x0: number, y0: number, x1: number, y1: number, c: number) {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
    for (let k = 0; k <= n; k++) this.put(x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n, c);
  }
}

export interface Input { left: boolean; right: boolean; down: boolean; jump: boolean; jumpPressed: boolean; }

const T = {
  RUN: 92, ACCEL: 900, DECEL: 1100, AIR: 0.65,
  GRAVITY: 820, APEX_GRAV: 0.5, APEX_V: 40, MAX_FALL: 280,
  JUMP: 255, CUT: 0.45, COYOTE: 0.1, BUFFER: 0.12, CORNER: 3,
  HW: 3.5, HGT: 14,
};

const solidAt = (px: number, py: number) => isSolidTile(tileAt(Math.floor(px / TILE), Math.floor(py / TILE)));

interface Point { x: number; y: number; px: number; py: number; }
const pt = (x: number, y: number): Point => ({ x, y, px: x, py: y });

interface Particle { x: number; y: number; vx: number; vy: number; life: number; max: number; kind: 0 | 1; }

export class World {
  // player
  x = SPAWN.x; y = SPAWN.y; vx = 0; vy = 0;
  ground = false; coyote = 0; buffer = 0; drop = 0; facing = 1;
  phase = 0; squash = 0; blink = 2; landed = 0;
  lantern = { a: 0, v: 0 };
  scarf: Point[] = [];
  // scene
  vines: { pts: Point[]; seg: number; bud: boolean }[] = [];
  cage = { a: 0.3, v: 0, len: 42 };
  parts: Particle[] = [];
  flies: { x: number; y: number; vx: number; vy: number; ph: number }[] = [];
  t = 0;
  emberClock = 0;
  lanternAt: [number, number] = [SPAWN.x, SPAWN.y - 8];

  /**
   * The moving lights, handed to the GPU as analytic lamps: lit per pixel with a
   * marched shadow, every frame, at full resolution. Flicker is slow noise so the
   * room breathes instead of strobing.
   */
  lamps(motion: number): Lamp[] {
    const t = this.t * motion;
    const c = this.cage;
    const fl = (s: number, sp: number, amt: number) => 1 - amt + amt * 2 * vnoise(t * sp, s, 31);
    return [
      { x: this.lanternAt[0] + 0.5, y: this.lanternAt[1] + 0.5, radius: 72, color: srgbLin(RAMP.ember[5], 9 * fl(1, 2, 0.03)) },
      { x: CAGE_ANCHOR.x + Math.sin(c.a) * c.len + 0.5, y: CAGE_ANCHOR.y + Math.cos(c.a) * c.len + 1, radius: 84, color: srgbLin(RAMP.wisp[2], 8) },
      { x: BRAZIER.x + 0.5, y: BRAZIER.y - 16, radius: 120, color: srgbLin(RAMP.ember[3], 16 * fl(3, 2.5, 0.08)) },
    ];
  }

  constructor() {
    for (let k = 0; k < 6; k++) this.scarf.push(pt(this.x, this.y - 11));
    for (const [n, col] of VINE_COLS.entries()) {
      let y = 0;
      const x = col * TILE + 3 + Math.floor(hash2(col, 0, 7) * 3);
      while (y < H && solidAt(x, y)) y++;
      const len = 6 + Math.floor(hash2(col, 1, 7) * 10);
      const pts: Point[] = [];
      for (let k = 0; k < len; k++) pts.push(pt(x, y + k * 3));
      this.vines.push({ pts, seg: 3, bud: n % 2 === 0 });
    }
    for (let k = 0; k < 8; k++) {
      this.flies.push({ x: 40 + hash2(k, 0, 9) * 300, y: 40 + hash2(k, 1, 9) * 130, vx: 0, vy: 0, ph: hash2(k, 2, 9) * 10 });
    }
  }

  // ---------- simulation (fixed 120 Hz) ----------
  step(dt: number, inp: Input) {
    this.t += dt;
    this.stepPlayer(dt, inp);
    this.stepScarf(dt);
    this.stepVines(dt);
    this.stepCage(dt);
    this.stepParticles(dt);
  }

  private stepPlayer(dt: number, inp: Input) {
    const dir = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
    if (dir) this.facing = dir;
    const target = dir * T.RUN;
    const accel = (dir && Math.sign(dir) === Math.sign(this.vx || dir) ? T.ACCEL : T.DECEL) * (this.ground ? 1 : T.AIR);
    const prevVx = this.vx;
    if (this.vx < target) this.vx = Math.min(target, this.vx + accel * dt);
    else if (this.vx > target) this.vx = Math.max(target, this.vx - accel * dt);

    if (inp.jumpPressed) this.buffer = T.BUFFER;
    this.buffer = Math.max(0, this.buffer - dt);
    this.coyote = this.ground ? T.COYOTE : Math.max(0, this.coyote - dt);
    this.drop = Math.max(0, this.drop - dt);
    if (this.buffer > 0 && this.coyote > 0) {
      const onPlank = isOneWay(tileAt(Math.floor(this.x / TILE), Math.floor((this.y + 1) / TILE)));
      if (inp.down && onPlank) { this.drop = 0.2; this.y += 1; }
      else { this.vy = -T.JUMP; this.squash = -0.12; }
      this.buffer = 0; this.coyote = 0; this.ground = false;
    }
    if (!inp.jump && this.vy < 0) this.vy *= Math.pow(T.CUT, dt * 30); // short hop when released

    const apex = Math.abs(this.vy) < T.APEX_V && inp.jump;
    this.vy = Math.min(T.MAX_FALL, this.vy + T.GRAVITY * (apex ? T.APEX_GRAV : 1) * dt);

    // move X
    this.x += this.vx * dt;
    const top = () => this.y - T.HGT + 0.01, bot = () => this.y - 0.01;
    for (const side of [-1, 1]) {
      const ex = this.x + side * T.HW;
      if (solidAt(ex, top()) || solidAt(ex, (top() + bot()) / 2) || solidAt(ex, bot())) {
        const tx = Math.floor(ex / TILE);
        this.x = side > 0 ? tx * TILE - T.HW - 0.001 : (tx + 1) * TILE + T.HW + 0.001;
        this.vx = 0;
      }
    }
    // move Y
    const prevBottom = this.y;
    this.y += this.vy * dt;
    const wasGround = this.ground;
    this.ground = false;
    const xs = [this.x - T.HW + 0.01, this.x, this.x + T.HW - 0.01];
    if (this.vy >= 0) {
      for (const sx of xs) {
        const ty = Math.floor(this.y / TILE);
        const c = tileAt(Math.floor(sx / TILE), ty);
        const tileTop = ty * TILE;
        if (isSolidTile(c) || (isOneWay(c) && this.drop <= 0 && prevBottom <= tileTop + 0.5)) {
          if (this.vy > 160 && !wasGround) this.land(this.vy);
          this.y = tileTop; this.vy = 0; this.ground = true;
          break;
        }
      }
    } else {
      const ty = Math.floor((this.y - T.HGT) / TILE);
      const hit = xs.map((sx) => solidAt(sx, this.y - T.HGT));
      if (hit.some(Boolean)) {
        // corner correction: nudge round a ceiling corner we only clipped
        let fixed = false;
        for (let n = 1; n <= T.CORNER && !fixed; n++) {
          for (const s of [-1, 1]) {
            const nx = this.x + s * n;
            if (!solidAt(nx - T.HW + 0.01, this.y - T.HGT) && !solidAt(nx + T.HW - 0.01, this.y - T.HGT) && !solidAt(nx, this.y - T.HGT)) {
              this.x = nx; fixed = true; break;
            }
          }
        }
        if (!fixed) { this.y = (ty + 1) * TILE + T.HGT; this.vy = 0; }
      }
    }
    if (!this.ground && wasGround === true && this.vy >= 0) {
      // walked off a ledge: probe one pixel down to stay grounded on slopes of 1px
      const c = tileAt(Math.floor(this.x / TILE), Math.floor((this.y + 1) / TILE));
      if (isSolidTile(c)) this.ground = true;
    }

    // run cycle, dust, squash
    if (this.ground && Math.abs(this.vx) > 5) {
      const before = this.phase;
      this.phase += Math.abs(this.vx) * dt * 0.16;
      if (Math.floor(before / Math.PI) !== Math.floor(this.phase / Math.PI)) this.dust(this.x - this.facing * 2, this.y - 1, 1);
    }
    this.squash *= Math.pow(0.0001, dt);
    this.blink -= dt;
    if (this.blink < -0.12) this.blink = 2 + hash2(Math.floor(this.t), 3) * 3;

    // the hand-held lantern swings on its handle like a pendulum
    const ax = (this.vx - prevVx) / dt;
    const L = this.lantern;
    L.v += (-60 * Math.sin(L.a) - 6 * L.v - ax * 0.012) * dt;
    L.a = Math.max(-1.2, Math.min(1.2, L.a + L.v * dt));
  }

  private land(v: number) {
    this.squash = Math.min(0.3, v / 900);
    this.dust(this.x - 3, this.y - 1, 3);
    this.dust(this.x + 3, this.y - 1, 3);
    this.landed = 0.15;
  }

  private dust(x: number, y: number, n: number) {
    for (let k = 0; k < n; k++) {
      this.parts.push({ x, y, vx: (Math.random() - 0.5) * 30, vy: -Math.random() * 18, life: 0, max: 0.35 + Math.random() * 0.25, kind: 1 });
    }
  }

  private stepScarf(dt: number) {
    const s = this.scarf;
    s[0].x = this.x - this.facing * 1; s[0].y = this.y - 11 + (this.ground ? 0 : 1);
    s[0].px = s[0].x; s[0].py = s[0].y;
    for (let k = 1; k < s.length; k++) {
      const p = s[k];
      const vx = (p.x - p.px) * 0.9, vy = (p.y - p.py) * 0.9;
      p.px = p.x; p.py = p.y;
      p.x += vx + Math.sin(this.t * 5 + k) * 0.03 - this.facing * 0.02;
      p.y += vy + 90 * dt * dt;
    }
    this.constrain(s, 2);
  }

  private constrain(pts: Point[], seg: number) {
    for (let it = 0; it < 3; it++) {
      for (let k = 1; k < pts.length; k++) {
        const a = pts[k - 1], b = pts[k];
        const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
        const f = (d - seg) / d;
        if (k === 1) { b.x -= dx * f; b.y -= dy * f; }
        else { a.x += dx * f * 0.5; a.y += dy * f * 0.5; b.x -= dx * f * 0.5; b.y -= dy * f * 0.5; }
      }
    }
  }

  private stepVines(dt: number) {
    for (const v of this.vines) {
      const p0 = v.pts[0];
      for (let k = 1; k < v.pts.length; k++) {
        const p = v.pts[k];
        const vx = (p.x - p.px) * 0.97, vy = (p.y - p.py) * 0.97;
        p.px = p.x; p.py = p.y;
        p.x += vx + Math.sin(this.t * 0.7 + p0.x * 0.1 + k * 0.3) * 0.0005; // a light draught
        p.y += vy + 60 * dt * dt;
        // the player brushes through
        if (Math.abs(p.x - this.x) < 5 && p.y > this.y - T.HGT && p.y < this.y) p.x += this.vx * dt * 0.6;
      }
      p0.x = p0.px; p0.y = p0.py;
      this.constrain(v.pts, v.seg);
    }
  }

  private stepCage(dt: number) {
    const c = this.cage;
    c.v += (-(200 / c.len) * Math.sin(c.a) - 0.25 * c.v) * dt;
    const lx = CAGE_ANCHOR.x + Math.sin(c.a) * c.len, ly = CAGE_ANCHOR.y + Math.cos(c.a) * c.len;
    if (Math.abs(lx - this.x) < 6 && ly > this.y - T.HGT - 3 && ly < this.y + 3) c.v += this.vx * dt * 0.06;
    c.a += c.v * dt;
  }

  private stepParticles(dt: number) {
    this.emberClock -= dt;
    while (this.emberClock < 0) {
      this.emberClock += 0.07;
      this.parts.push({ x: BRAZIER.x + (Math.random() - 0.5) * 8, y: BRAZIER.y - 14, vx: (Math.random() - 0.5) * 10, vy: -20 - Math.random() * 25, life: 0, max: 1 + Math.random() * 1.4, kind: 0 });
    }
    for (const p of this.parts) {
      p.life += dt;
      if (p.kind === 0) { p.vx += (vnoise(p.x * 0.05, this.t * 0.8, 3) - 0.5) * 120 * dt; p.vy -= 4 * dt; }
      else { p.vy += 60 * dt; p.vx *= 1 - 4 * dt; }
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (solidAt(p.x, p.y)) p.life = p.max;
    }
    this.parts = this.parts.filter((p) => p.life < p.max);
    for (const f of this.flies) {
      f.vx += (vnoise(f.ph, this.t * 0.3, 5) - 0.5) * 60 * dt;
      f.vy += (vnoise(f.ph, this.t * 0.3, 6) - 0.5) * 60 * dt;
      f.vx *= 1 - 0.8 * dt; f.vy *= 1 - 0.8 * dt;
      const nx = f.x + f.vx * dt, ny = f.y + f.vy * dt;
      if (solidAt(nx, f.y) || nx < 20 || nx > W - 20) f.vx = -f.vx; else f.x = nx;
      if (solidAt(f.x, ny) || ny < 20 || ny > H - 20) f.vy = -f.vy; else f.y = ny;
    }
  }

  // ---------- drawing ----------
  draw(L: DynLayer, ambient: number) {
    L.clear();
    this.drawVines(L);
    this.drawCage(L);
    this.drawFlame(L);
    this.drawPlayer(L);
    for (const p of this.parts) {
      const k = 1 - p.life / p.max;
      if (p.kind === 0) {
        const c = k > 0.6 ? RAMP.ember[5] : k > 0.3 ? RAMP.ember[3] : RAMP.ember[1];
        L.lit(p.x, p.y, c, 3 * k + 1, EMIT.SEEN_ONLY);
      } else if (k > 0.2) L.put(p.x, p.y, k > 0.6 ? RAMP.stone[4] : RAMP.stone[2]);
    }
    for (const f of this.flies) {
      const b = Math.max(0, Math.sin(this.t * 1.3 * ambient + f.ph * 3));
      if (b > 0.15) L.lit(f.x, f.y, b > 0.7 ? RAMP.wisp[3] : RAMP.wisp[2], 8 * b * b, EMIT.SEEN_ONLY);
    }
  }

  private drawVines(L: DynLayer) {
    for (const [n, v] of this.vines.entries()) {
      const pts = v.pts;
      for (let k = 1; k < pts.length; k++) {
        L.line(pts[k - 1].x, pts[k - 1].y, pts[k].x, pts[k].y, k % 4 === 0 ? RAMP.moss[2] : RAMP.moss[1]);
        if (k % 3 === 1) L.put(pts[k].x + ((k + n) % 2 ? 1 : -1), pts[k].y, RAMP.moss[3]);
      }
      const tip = pts[pts.length - 1];
      if (v.bud) { L.lit(tip.x, tip.y + 1, RAMP.teal[5], 6, EMIT.SEEN_ONLY); L.lit(tip.x, tip.y, RAMP.teal[4], 3, EMIT.SEEN_ONLY); }
    }
  }

  private drawCage(L: DynLayer) {
    const c = this.cage;
    const sx = Math.sin(c.a), cy = Math.cos(c.a);
    for (let d = 0; d < c.len - 3; d += 1) {
      const x = CAGE_ANCHOR.x + sx * d, y = CAGE_ANCHOR.y + cy * d;
      L.put(x, y, d % 3 === 0 ? RAMP.stone[3] : RAMP.stone[1]);
    }
    const lx = Math.round(CAGE_ANCHOR.x + sx * c.len), ly = Math.round(CAGE_ANCHOR.y + cy * c.len);
    for (let dy = -3; dy <= 4; dy++) for (let dx = -2; dx <= 2; dx++) {
      const frame = Math.abs(dx) === 2 || dy === -3 || dy === 4;
      if (frame) { if (Math.abs(dx) !== 2 || dy % 2 === 0 || dy === -3 || dy === 4) L.put(lx + dx, ly + dy, dy === -3 ? RAMP.stone[4] : RAMP.stone[2]); }
      else {
        const core = Math.abs(dx) + Math.abs(dy - 0.5) < 1.6;
        L.lit(lx + dx, ly + dy, core ? RAMP.wisp[3] : RAMP.wisp[2], core ? 26 : 7, EMIT.SEEN_ONLY);
      }
    }
    L.put(lx, ly - 4, RAMP.stone[4]);
  }

  private drawFlame(L: DynLayer) {
    const cx = BRAZIER.x, by = BRAZIER.y - 10;
    for (let dy = 0; dy < 22; dy++) {
      for (let dx = -7; dx <= 7; dx++) {
        const h = dy / 22;
        const sway = 0.8 * Math.sin(this.t * 3 + dy * 0.35) * h;
        const shape = 1 - Math.abs(dx + sway) / (7 * (1 - h * 0.8));
        const n = vnoise(dx * 0.45 + 10, dy * 0.3 + this.t * 7, 17) * 0.55 + vnoise(dx * 0.9, dy * 0.6 + this.t * 11, 18) * 0.25;
        const v = shape * (1.15 - h * 1.1) + n - 0.6;
        if (v <= 0.1) continue;
        const [c, s] = v > 0.78 ? [RAMP.ember[6], 22] : v > 0.55 ? [RAMP.ember[5], 16] : v > 0.36 ? [RAMP.ember[4], 10] : v > 0.22 ? [RAMP.ember[3], 6] : [RAMP.ember[2], 3];
        L.lit(cx + dx, by - dy, c, s, EMIT.SEEN_ONLY);
      }
    }
  }

  private drawPlayer(L: DynLayer) {
    // 1. rasterise body parts into a small local grid (tone ids), facing right
    const GW = 32, GH = 32, OX = 16, OY = 27;
    const g = new Uint8Array(GW * GH);
    const set = (x: number, y: number, tone: number) => {
      const gx = Math.round(x) + OX, gy = Math.round(y) + OY;
      if (gx >= 1 && gy >= 1 && gx < GW - 1 && gy < GH - 1) g[gy * GW + gx] = tone;
    };
    const lineG = (x0: number, y0: number, x1: number, y1: number, tone: number) => {
      const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
      for (let k = 0; k <= n; k++) set(x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n, tone);
    };
    const f = this.facing;
    const sq = 1 - this.squash; // >1 stretched (jumping), <1 squashed (landing)
    const sy = (y: number) => y * sq;
    const run = this.ground && Math.abs(this.vx) > 5;
    const air = !this.ground;
    const lean = Math.max(-1, Math.min(1, this.vx / T.RUN));

    // tones: 1 shadow, 2 mid, 3 hi, 4 void, 5 scarf dark, 6 scarf, 7 leg, 8 brass
    // scarf (world-space verlet chain → local)
    for (let k = 1; k < this.scarf.length; k++) {
      const a = this.scarf[k - 1], b = this.scarf[k];
      const ax = (a.x - this.x) * f, ay = a.y - this.y, bx = (b.x - this.x) * f, by = b.y - this.y;
      lineG(ax, ay, bx, by, 6);
      lineG(ax, ay + 1, bx, by + 1, 5);
    }
    // legs
    for (const side of [-1, 1]) {
      const hipX = side * 1, hipY = sy(-5);
      let fx = hipX, fy = 0;
      if (run) { const ph = this.phase + (side > 0 ? 0 : Math.PI); fx = hipX + Math.sin(ph) * 2.6; fy = -Math.max(0, Math.cos(ph)) * 1.8; }
      else if (air) { fx = hipX - 1 + side * 0.5; fy = this.vy < 0 ? -2 : -1; }
      lineG(hipX, hipY, fx, fy, 7);
      set(fx + 1, fy, 7);
    }
    // cloak: a trapezoid that flares and trails with speed
    const shoulder = sy(-12), hem = sy(-4);
    for (let y = Math.round(shoulder); y <= Math.round(hem); y++) {
      const t = (y - shoulder) / (hem - shoulder || 1);
      const hw = 2.2 + t * (air ? 2.8 : 2.1) + (Math.sin(this.t * 2) * 0.2);
      const cx = -lean * t * 1.6 - (air ? t * 0.8 : 0);
      for (let x = Math.round(cx - hw); x <= Math.round(cx + hw); x++) {
        if (y === Math.round(hem) && (x + Math.floor(this.t * 6)) % 2 === 0) continue; // ragged hem
        const tone = x >= Math.round(cx + hw) - 1 && t < 0.6 ? 3 : x <= Math.round(cx - hw) ? 1 : y === Math.round(hem) ? 1 : 2;
        set(x, y, tone);
      }
    }
    // hood with a pointed tip behind
    const hy = sy(-14.5);
    for (let y = -5; y <= 4; y++) for (let x = -5; x <= 5; x++) {
      const d = Math.hypot(x - 0.5, y);
      if (d < 3.4) set(x + 0.5, hy + y, x > 1 && y < 0 ? 3 : x < -1 ? 1 : 2);
    }
    set(-3, hy - 2, 2); set(-4, hy - 1, 1); set(-4, hy - 2, 1); set(-5, hy - 1, 1);
    // face: a dark void with two glowing eyes
    for (let y = -1; y <= 1; y++) for (let x = 1; x <= 3; x++) if (!(x === 3 && y === 1)) set(x, hy + y, 4);
    // arm and lantern handle
    const handX = 3.5 + (run ? Math.sin(this.phase) * 0.6 : 0), handY = sy(-8);
    lineG(1, sy(-11), handX, handY, 2);

    // 2. outline: every empty pixel touching the body gets the outline colour
    const tones = [0, RAMP.stone[1], RAMP.stone[2], RAMP.stone[3], RAMP.ink[0], RAMP.ember[1], RAMP.ember[2], RAMP.ink[1], RAMP.earth[3]];
    const OUT = RAMP.ink[0];
    const wx = Math.round(this.x), wy = Math.round(this.y);
    const toWorld = (gx: number, gy: number): [number, number] => [wx + (gx - OX) * f, wy + (gy - OY)];
    for (let gy = 1; gy < GH - 1; gy++) for (let gx = 1; gx < GW - 1; gx++) {
      const v = g[gy * GW + gx];
      const [x, y] = toWorld(gx, gy);
      if (v) L.put(x, y, tones[v]);
      else if (g[gy * GW + gx - 1] || g[gy * GW + gx + 1] || g[(gy - 1) * GW + gx] || g[(gy + 1) * GW + gx]) L.put(x, y, OUT);
    }
    // eyes
    if (this.blink > 0) {
      for (const ex of [2, 3]) {
        const [x, y] = toWorld(ex + OX, Math.round(hy) + OY);
        L.lit(x, y, RAMP.teal[5], 3, EMIT.SEEN_ONLY);
      }
    }
    // 3. lantern: brass frame and a bright wick, hanging from the hand
    const la = this.lantern.a;
    const lx = handX + Math.sin(la) * 3, ly = handY + Math.cos(la) * 3;
    const hand = toWorld(Math.round(handX) + OX, Math.round(handY) + OY);
    const lc = toWorld(Math.round(lx) + OX, Math.round(ly) + OY);
    this.lanternAt = [lx * f + wx, ly + wy];
    L.line(hand[0], hand[1], lc[0], lc[1] - 2, RAMP.earth[2]);
    for (let dy = -2; dy <= 2; dy++) for (let dx = -1; dx <= 1; dx++) {
      const x = lc[0] + dx, y = lc[1] + dy;
      if (dy === -2 || dy === 2) L.put(x, y, RAMP.earth[dy < 0 ? 4 : 2]);
      else if (dx === 0) L.lit(x, y, dy === 0 ? RAMP.ember[6] : RAMP.ember[5], dy === 0 ? 40 : 20, EMIT.SEEN_ONLY);
      else L.lit(x, y, RAMP.ember[4], 4, EMIT.SEEN_ONLY);
    }
  }
}
