import { Brush, ink, paint } from './ink.ts';
import type { Atlas } from './ink.ts';
import { clamp, TAU, wet } from './world.ts';
import type { Point } from './world.ts';
import { tuning } from './game.ts';
import type { Game } from './game.ts';
import { weather } from './migration.ts';
import type { Hatchling } from './migration.ts';

type Context = CanvasRenderingContext2D;
const { round, sin, cos } = Math;
const sun = '#ffef91';
const cream = '#fffde8';
const mist = '#adfff0';
const wrap = (n: number, side: number) => (n % side + side) % side;

function leaf(seed: number, edge: boolean) {
  const b = new Brush(10, 10, 5, 5);
  if (edge) b.line(seed ? '#ec7338' : '#ffdf56', -2, 0, 2, -1);
  else {
    b.poly(seed ? '#d45540' : '#e69925', -2, 2, -3, 0, 0, -2, 3, -2, 2, 1, 0, 2);
    b.line(seed ? '#ffb341' : '#ffdb56', -2, 1, 2, -2, 2);
    b.line('#ffec94', 1, -2, 2, -2);
    b.dot('#af504d', -3, 2);
  }
  return b.finish();
}

/** Slow curtains of pale light glide across the snow. The top edge stays behind the HUD. */
function snowfall(c: Context, g: Game, x: number, y: number, w: number, h: number, t: number, calm: boolean) {
  c.save();
  if (g.boss || g.timer < 6) {
    const glow = g.boss ? 1 : 1 - g.timer / 6;
    const wash = c.createLinearGradient(x, y, x, y + h);
    wash.addColorStop(0, '#6affe5a0');
    wash.addColorStop(.55, '#6999ec26');
    wash.addColorStop(1, '#a288ff00');
    c.globalCompositeOperation = 'lighter';
    c.fillStyle = wash;
    for (let i = -48; i < w + 48; i += 5) {
      const f = i + x * .169;
      const strength = Math.max(0, .13 + .11 * sin(t * .59 + f * .023) + .09 * cos(f * .042 - t * .64));
      c.globalAlpha = strength * glow;
      c.beginPath(); c.moveTo(x + i, y); c.lineTo(x + i + 5, y);
      c.lineTo(x + i - 27, y + h); c.lineTo(x + i - 32, y + h); c.fill();
    }
    c.globalCompositeOperation = 'source-over';
  }
  if (!calm) {
    for (let i = 0; i < 93; i++) {
      const speed = .57 + (i % 5) * .15;
      const xx = x + round(wrap(i * 127.612 - 12 * speed * t - x + sin(i + t * 1.35) * 5, w + 8)) - 4;
      const yy = y + round(wrap(i * 68.12 + 27 * speed * t - y, h + 8)) - 4;
      const size = i % 4 ? 1 : 2;
      c.globalAlpha = .45 + .35 * cos(i + t * 2);
      c.fillStyle = '#faffff';
      c.fillRect(xx, yy, size, size);
      if (!(i % 15)) {
        c.fillRect(xx - 1, yy, 3, 1);
        c.fillRect(xx, yy - 1, 1, 3);
      }
      if (i % 3 === 0 || !wet(g.land, xx, yy)) continue;
      const age = (t * .7 + i * .174) % 1;
      if (age > .18) continue;
      c.fillRect(xx - 2, yy, 5, 1);
      c.fillRect(xx, yy - 2, 1, 5);
    }
  }
  c.restore();
}

/** Weather textures are world-anchored. Distant rain and leaves cross behind the hero. */
export function season(c: Context, atlas: Atlas, g: Game, pos: Point, w: number, h: number, clock: number, calm: boolean) {
  const sky = weather(g);
  if (sky === 'fair') return;
  if (sky === 'snow') return snowfall(c, g, pos.x, pos.y, w, h, calm ? 0 : clock, calm);
  const amount = clamp((tuning.daylight - g.timer) / 2.45) * clamp(g.timer / 6);
  const x = pos.x, y = pos.y;
  c.save();
  c.fillStyle = sky === 'rain' ? '#39639a' : '#ffa54d';
  c.globalAlpha = amount * (sky === 'rain' ? .165 : .11);
  c.fillRect(x, y, w, h);
  if (!calm) {
    if (sky === 'rain') {
      for (let i = 0; i < 103; i++) {
        const speed = .73 + (i % 5) * .11;
        const xx = x + round(wrap(i * 317.5 - 74 * speed * clock - x, w + 12)) - 6;
        const yy = y + round(wrap(i * 41.8 + 265 * speed * clock - y, h + 20)) - 10;
        c.globalAlpha = (.24 + .06 * (i % 4)) * amount;
        c.fillStyle = '#defffe';
        c.fillRect(xx, yy, 1, 4);
        c.fillRect(xx - 1, yy + 3, 1, 3);
        if (i % 3 === 0) c.fillRect(xx - 2, yy + 6, 1, 4);
      }
      for (let i = 0; i < 62; i++) {
        const xx = x + round(wrap(i * 123.8 - x, w)), yy = y + round(wrap(i * 59.3 - y, h));
        const age = (clock * 1.65 + i * .1111) % 1;
        if (age > .51 || !wet(g.land, xx, yy)) continue;
        c.globalAlpha = amount * (.75 - age * 1.42);
        c.beginPath(); c.ellipse(xx, yy, 1 + age * 19, 1 + age * 7, 0, 0, TAU);
        c.lineWidth = 1;
        c.strokeStyle = '#e6fff3'; c.stroke();
      }
    } else {
      for (let i = 0; i < 39; i++) {
        const speed = .66 + (i % 7) * .065;
        const phase = clock * speed * 4.4 + i * .38;
        const xx = x + wrap(i * 71.43 + 105 * speed * clock - x, w + 24) - 12;
        const yy = y + wrap(i * 115.7 + 28 * speed * clock + sin(phase) * 6 - y, h + 24) - 12;
        const edge = cos(phase) > .26;
        const art = atlas.get('leaf' + (i % 2) + Number(edge), () => leaf(i % 2, edge));
        c.globalAlpha = (.42 + .09 * (i % 6)) * amount;
        if (i % 4 === 0) {
          c.fillStyle = '#faf0a3';
          c.fillRect(round(xx) - 13, round(yy), 7, 1);
          c.fillRect(round(xx) - 21, round(yy) + 1, 5, 1);
        }
        paint(c, art, xx, yy, sin(phase) > 0 ? 1 : -1, 5);
      }
    }
  }
  c.restore();
}

export function chick(type: Hatchling['coat'], stage: number) {
  const b = new Brush(36, 35, 18, 29);
  const rain = type === 'rain';
  const shadow = rain ? '#436d97' : '#ab5343';
  const vivid = rain ? '#53cbee' : '#ff9940';
  const highlight = rain ? mist : sun;
  const y = -8;
  const flap = [-2, -5, -7, -4, -1, 2, 4, 1][stage];
  // A split crest and butter-yellow scarf distinguish the two travellers from wild skypips.
  b.poly(shadow, -4, y + 5, -11, y + 3, -8, y + 2, -11, y - 1, -3, y - 1);
  b.poly(highlight, -5, y + 3, -9, y, -5, y + 1);
  b.oval(shadow, 0, y + 2, 7, 6);
  b.oval(vivid, 0, y, 7, 6);
  b.oval('#fff7cd', 3, y + 2, 5, 5);
  b.oval(cream, 5, y + 1, 4, 3);
  b.poly(highlight, 0, y - 3, -3, y - 10, 1, y - 7, 3, y - 11, 4, y - 7, 5, y - 5);
  b.line(cream, -3, y - 4, 0, y - 5);
  b.oval(ink, 4, y, 1, 2); b.dot(cream, 4, y - 1);
  b.poly('#f09b3b', 7, y, 10, y + 1, 7, y + 2);
  b.oval('#fe9892', 1, y + 2, 1.5, 1);
  b.box('#a94a43', -3, y + 4, 10, 2);
  b.line('#ffdd5d', -3, y + 4, 6, y + 4);
  b.line('#fe733e', -3, y + 4, -9, y + 7, 2);
  b.poly(shadow, -2, y + 1, -10, y + flap - 2, -13, y + flap, -10, y + flap + 5, -5, y + 4);
  b.poly(vivid, -3, y + 1, -10, y + flap - 1, -12, y + flap, -9, y + flap + 3);
  b.line(highlight, -5, y + 1, -10, y + flap);
  b.outline(ink);
  return b.finish();
}

export function homeRing(c: Context, p: Point, clock: number, type: Hatchling['coat']) {
  c.save();
  c.translate(p.x, p.y);
  c.strokeStyle = type === 'rain' ? mist : sun;
  for (let i = 0; i < 2; i++) {
    const a = (clock * .8 + i * .5) % 1;
    c.globalAlpha = .96 - a * .83;
    c.lineWidth = 2;
    c.beginPath(); c.ellipse(0, 0, 22 + 17 * a, 10 + a * 7, 0, 0, TAU); c.stroke();
  }
  c.fillStyle = cream;
  for (let i = 0; i < 14; i++) {
    const a = (i * .2471 + clock * .49) % 1;
    c.globalAlpha = 1 - a;
    c.fillRect(round(sin(i * 91) * 23), round(-a * 33), 2, 2);
  }
  c.restore();
}

export function paintFlock(c: Context, atlas: Atlas, g: Game, clock: number) {
  const draw = (b: Hatchling, seeking: boolean) => {
    const stage = Math.floor(clock * 12) % 8;
    const art = atlas.get('chick' + b.coat + stage, () => chick(b.coat, stage));
    const y = b.y - 8 + sin(clock * 4) * 2;
    c.save();
    c.fillStyle = '#141a4447';
    c.beginPath(); c.ellipse(b.x + 1, b.y, 8, 2.8, 0, 0, TAU); c.fill();
    const hue = b.coat === 'wind' ? sun : mist;
    if (!b.rest) {
      const glow = c.createRadialGradient(b.x, y - 7, 1, b.x, y - 7, 27);
      glow.addColorStop(0, hue + 'bf'); glow.addColorStop(1, hue + '00');
      c.fillStyle = glow; c.fillRect(b.x - 28, y - 35, 56, 56);
    }
    c.globalAlpha = b.rest ? .74 : 1;
    paint(c, art, b.x, y, b.face, 6);
    if (seeking) {
      const px = round(b.x), py = round(y - 26 + cos(clock * 6));
      c.beginPath(); c.ellipse(px, py, 6, 7, 0, 0, TAU);
      c.fillStyle = hue; c.fill(); c.lineWidth = 1.5; c.strokeStyle = ink; c.stroke();
      c.fillStyle = ink;
      c.fillRect(px - 2, py - 4, 5, 2); c.fillRect(px + 1, py - 2, 2, 2);
      c.fillRect(px - 1, py, 3, 1); c.fillRect(px - 1, py + 3, 2, 1);
    }
    c.restore();
  };
  for (const b of g.flock) draw(b, false);
  if (g.flight) draw(g.flight.bird, !g.flight.joined);
}
