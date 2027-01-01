import { clamp, ease, habitat, noise, random, TAU } from './world.ts';
import type { Game } from './game.ts';
import { tuning, WINTER_DAWN } from './game.ts';
import { sheet } from './ink.ts';
import type { Sheet } from './ink.ts';
import { LocalLight } from './light.ts';
import { CROSSING, lampRise } from './lantern.ts';

type Context = CanvasRenderingContext2D;
const round = Math.round;

/** Large, soft cookie, reused for the player lantern, dusk insects and luminous fruit. */
function halo(tint: string, core: number) {
  const side = 96;
  const s = sheet(side), c = s.getContext('2d')!;
  const g = c.createRadialGradient(48, 48, 0, 48, 48, 48);
  g.addColorStop(0, tint); g.addColorStop(core, tint + 'c0'); g.addColorStop(.72, tint + '35');
  g.addColorStop(1, tint + '00');
  c.fillStyle = g;
  c.fillRect(0, 0, side, side);
  return s;
}
function rays() {
  const s = sheet(512, 384), c = s.getContext('2d')!;
  const rand = random(5317);
  c.fillStyle = '#fff5b3';
  // Parallelograms leave bright mottled breaks in the morning mist.
  for (let i = 0; i < 21; i++) {
    const x = rand() * 600 - 175;
    const width = 3 + rand() ** 3 * 59;
    const shear = 165 + rand() * 8;
    c.beginPath();
    c.moveTo(x, 0); c.lineTo(x + width, 0);
    c.lineTo(x + shear + width * 1.16, s.height); c.lineTo(x + shear, s.height);
    c.closePath();
    c.globalAlpha = .07 + rand() * .13; c.fill();
  }
  c.globalAlpha = 1;
  c.globalCompositeOperation = 'destination-in';
  const gradient = c.createLinearGradient(0, 0, 175, s.height);
  gradient.addColorStop(0, '#ffffff'); gradient.addColorStop(.44, '#ffffffa0'); gradient.addColorStop(1, '#ffffff00');
  c.fillStyle = gradient; c.fillRect(0, 0, s.width, s.height);
  return s;
}

function canopyShadow() {
  // A looping cloud mask. Mirroring the noise coordinates keeps the four edges continuous.
  const side = 352;
  const s = sheet(side), c = s.getContext('2d')!;
  const buffer = c.createImageData(side, side);
  const low = noise(74455, 34), mid = noise(5276, 12), high = noise(815, 5);
  for (let y = 0; y < side; y++) for (let x = 0; x < side; x++) {
    const u = x < side / 2 ? x : side - x, v = y < side / 2 ? y : side - y;
    const n = low(u, v) * .6 + mid(u, v) * .26 + high(u, v) * .14;
    const i = (y * side + x) * 4;
    const strength = ease(clamp((n - .35) * 4.2));
    buffer.data[i] = 18; buffer.data[i + 1] = 59; buffer.data[i + 2] = 83;
    buffer.data[i + 3] = round(strength * 255);
  }
  c.putImageData(buffer, 0, 0);
  return s;
}
function vignette(w: number, h: number) {
  const s = sheet(w, h), c = s.getContext('2d')!;
  c.translate(w / 2, h / 2);
  c.scale(w, h);
  const g = c.createRadialGradient(0, 0, .23, 0, 0, .7);
  g.addColorStop(0, '#160e4000');
  g.addColorStop(.78, '#1c14567c');
  g.addColorStop(1, '#251648e3');
  c.fillStyle = g;
  c.fillRect(-.5, -.5, 1, 1);
  return s;
}
function light(c: Context, shape: Sheet, x: number, y: number, radius: number) {
  const d = round(radius * 2);
  c.drawImage(shape, round(x - radius), round(y - radius), d, d);
}

/** Ambient light is composited beneath combat marks and over the physical world. */
export class Sky {
  darkness = 0;
  afternoon = 0;
  mask = sheet(2);
  shadows = canopyShadow();
  beams = rays();
  edge = sheet(2);
  glow = halo('#ffcf57', .17);
  ice = halo('#7ae7f1', .14);
  light = halo('#ffffff', .24);
  local = new LocalLight();
  accents = {fire:halo('#ff7d23',.16),ice:this.ice,bloom:halo('#ff739d',.14),leaf:halo('#baff60',.15)};
  advance(g: Game, dt: number) {
    this.local.age(dt);
    const id = habitat(g.land, g.hero.x, g.hero.y);
    const remaining = g.boss ? 0 : g.timer / (g.winter ? WINTER_DAWN : tuning.daylight);
    const dusk = ease(clamp((.285 - remaining) / .28));
    const night = Math.max(dusk, g.lantern ? .91 : id === 3 ? .31 : 0) * tuning.darkness;
    if(g.lantern) this.darkness=Math.max(this.darkness,.91*tuning.darkness);
    const sunset = Math.sin(Math.PI * clamp((.71 - remaining) / .62)) * (g.boss ? 0 : 1);
    // A shortened day can otherwise put a night gauge over a fully sunlit grove.
    if (g.boss) this.darkness = Math.max(this.darkness, .83 * tuning.darkness);
    this.darkness += (night - this.darkness) * (1 - Math.exp(-dt / .85));
    this.afternoon += (sunset - this.afternoon) * (1 - Math.exp(-dt / 1.5));
  }
  apply(c: Context, g: Game, x: number, y: number, w: number, h: number, clock: number, reduced: boolean) {
    const t = reduced ? 0 : clock;
    if (this.edge.width !== w || this.edge.height !== h) {
      this.edge = vignette(w, h);
      this.mask = sheet(w, h);
    }
    const dark = this.darkness;
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    const side = this.shadows.width * 2;
    const startX = (round(t * 4) - x) % side, startY = (round(t * 1.5) - y) % side;
    c.globalAlpha = .135 * (1 - dark) * tuning.dapple;
    for (let yy = startY > 0 ? startY - side : startY; yy < h; yy += side) {
      for (let xx = startX > 0 ? startX - side : startX; xx < w; xx += side) {
        c.drawImage(this.shadows, xx, yy, side, side);
      }
    }
    if (this.afternoon > .012) {
      c.globalAlpha = .155 * this.afternoon;
      c.fillStyle = g.winter ? '#fd96bb' : '#ff9251';
      c.fillRect(0, 0, w, h);
    }
    if (dark < .86) {
      c.globalAlpha = (.28 + this.afternoon * .14) * (1 - dark) * tuning.dapple;
      const drift = Math.sin(t / 6) * 8 - x * .043;
      c.drawImage(this.beams, round(drift) - 12, -5, w + 108, h + 15);
    }
    c.globalAlpha = .14 + dark * .60;
    c.drawImage(this.edge, 0, 0);
    if (dark > .005) {
      const m = this.mask.getContext('2d')!;
      m.globalCompositeOperation = 'source-over';
      m.globalAlpha = 1;
      m.fillStyle = g.winter ? '#1d2953' : g.lantern ? g.day===1 ? '#1e204b' : '#221744'
        : g.day === 0 ? '#272554' : g.day === 1 ? '#291b58' : '#162a50';
      m.fillRect(0, 0, w, h);
      m.globalCompositeOperation = 'destination-out';
      m.globalAlpha = .72;
      const radius = (g.lantern ? 93+g.lantern.sparks*21 : 103) + g.hero.parts.glow * 26 + Math.sin(t * 2.4) * 3;
      light(m, this.light, g.hero.x - x, g.hero.y - y - 8, radius);
      if(g.lantern)for(const k of g.lantern.kits) {
        if (k.x<x-195||k.y<y-195||k.x>x+w+195||k.y>y+h+195)continue;
        m.globalAlpha=k.lit?.9:.55;
        const pool=k.lit ? (k.gold?182:144)+k.joy*28 : 67+13*k.chirp;
        light(m,this.light,k.x-x,k.y-y-12,pool);
      }
      for (const b of g.beasts) {
        if (!b.boss && b.mode !== 'warn' && b.mode !== 'rush') continue;
        m.globalAlpha = b.boss ? .6 : .42;
        light(m, this.light, b.x - x, b.y - y - 8, b.boss ? 77 : 48);
      }
      m.globalAlpha = .75;
      for (const site of g.land.sites) light(m, this.light, site.x - x, site.y - y - 25, 82);
      m.globalAlpha = .58;
      for (const f of g.fruits) {
        if (f.x < x - 31 || f.x > x + w + 31 || f.y < y - 31 || f.y > y + h + 31) continue;
        light(m, this.light, f.x - x, f.y - y - 5, f.kind === 'moon' ? 44 : 26);
      }
      this.local.shine(m,this.light);
      c.globalAlpha = dark * (g.lantern ? .89 : .71);
      c.drawImage(this.mask, 0, 0);
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha = .31 * dark;
      for (const f of g.fruits) {
        if (f.x < x - 24 || f.x > x + w + 24 || f.y < y - 24 || f.y > y + h + 24) continue;
        light(c, f.kind === 'pear' ? this.ice : this.glow, f.x - x, f.y - y - 4, 17 + Math.sin(t * 2.8 + f.id) * 2);
      }
      if(g.lantern) {
        for(const k of g.lantern.kits) {
          if (k.x<x-158||k.y<y-158||k.x>x+w+158||k.y>y+h+158)continue;
          c.globalAlpha=k.lit?.18+.16*k.joy:.20;
          light(c,k.lit?this.glow:this.ice,k.x-x,k.y-y-17,k.lit?(k.gold?138:106):56);
          c.globalAlpha=k.lit?.44:.35;
          light(c,k.lit?this.glow:this.ice,k.x-x+(k.number%2?21:-21),k.y-y-38-lampRise(k),29+Math.sin(4*t)*3);
        }
        c.globalAlpha=.037*g.lantern.sparks;
        light(c,g.lantern.reach>=CROSSING?this.glow:this.ice,g.hero.x-x,g.hero.y-y-13,radius*.8);
      }
      c.globalAlpha = dark * .13;
      light(c, this.glow, g.hero.x - x, g.hero.y - y - 8, 42 + g.hero.parts.glow * 10);
      if (!reduced) {
        for (let i = 0; i < 22; i++) {
          const a = i * 1.47;
          const ox = (i * 163 + Math.cos(t + a) * 9 - x + w * 10) % w;
          const oy = (i * 67 + Math.sin(t * .87 + a) * 12 - y + h * 10) % h;
          const d = (Math.sin(t * 2 + i * .7 * TAU) + 1) * .48;
          c.globalAlpha = d * dark * .4;
          light(c, this.glow, ox, oy, 6 + 4 * d);
          c.globalAlpha = d * dark;
          c.fillStyle = '#fff992';
          c.fillRect(round(ox), round(oy), 1 + i % 2, 1);
        }
      }
    }
    c.globalCompositeOperation='lighter';
    this.local.shine(c,this.accents);
    c.restore();
  }
}
