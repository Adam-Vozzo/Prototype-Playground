import type { Sheet } from './ink.ts';
import { cell, TAU, wet } from './world.ts';
import type { Land, Point } from './world.ts';

type Context = CanvasRenderingContext2D;
const { round, sin, cos } = Math;

/** The mirrored bands sit below the real sprite. Use the same source pose as the bank,
 * so every crest and mutation survives in the broken reflection. */
export function reflect(c: Context, s: Sheet, x: number, y: number, face: number, clock: number,
  base: number, depth: number, amount: number) {
  c.save();
  c.translate(round(x), round(y));
  c.scale(face < 0 ? -1 : 1, -1);
  for (let j = 0; j < depth; j += 2) {
    const u = j / depth;
    const shift = round(sin(clock * 3.2 + x + j * 1.2) * (1 + u * 2));
    const line = base - 3 * (j + 2) / 2;
    if (line < 0) break;
    c.globalAlpha = amount * (1 - u);
    c.drawImage(s, 0, line, s.width, 3, shift - (s.width >> 1), -j - 3, s.width, 2);
  }
  c.restore();
}

/** A tight V gathers at the muzzle; its long outer branch dies at the bank. */
export function bowWave(c: Context, land: Land, h: Point & { vx: number; vy: number }, stride: number) {
  const speed = Math.hypot(h.vx, h.vy);
  if (speed < 24) return;
  // Construct the wave in the plane of the water, then squash its depth into the screen.
  const bearing = Math.atan2(h.vy * 1.55, h.vx);
  const dx = cos(bearing), dy = sin(bearing);
  const pulse = sin(stride * .55);
  const scale = Math.min(1, speed / 100);
  for (const side of [-1, 1]) {
    for (let arc = 0; arc < 2; arc++) {
      c.fillStyle = arc ? '#99eee6' : '#f2ffea';
      c.globalAlpha = scale * (arc ? .58 : .91);
      for (let j = 0; j <= 18; j++) {
        if (arc ? j === 6 || j === 14 || j > 15 : j === 16) continue;
        const u = j / 18;
        const length = 15 + arc * 5 + pulse * .75 - 24 * u * u;
        const span = (23 + 3 * arc) * side * (1.45 * u - .45 * u * u);
        const x = round(h.x + dx * length - dy * span);
        const y = round(h.y + .6 * (dy * length + dx * span));
        if (wet(land, x, y)) c.fillRect(x, y, arc || j > 11 ? 1 : 2, 1);
      }
    }
  }
  c.globalAlpha = 1;
}

export function swim(c: Context, s: Sheet, x: number, y: number, face: number, r: number, time: number,
  opacity = 1, rim?: Sheet) {
  const cut = Math.max(2, round(r * .32));
  const line = round(y), xx = round(x);
  const trim = s.height - 6 - cut;
  const wave = sin(time * 4 + x * .1);
  c.save();
  // Contact prints a darker, elliptical hollow into the lighter water.
  c.fillStyle = '#15587b91';
  c.beginPath(); c.ellipse(xx, line, r * 1.28, r * .34, 0, 0, TAU); c.fill();
  reflect(c, s, xx, line, face, time, trim, Math.ceil(r * .88), .42);
  c.translate(xx, line);
  if (face < 0) c.scale(-1, 1);
  const left = -(s.width >> 1);
  if (rim) {
    c.globalAlpha = .78;
    c.drawImage(rim, 0, 0, rim.width, trim, left, -trim, rim.width, trim);
  }
  c.globalAlpha = opacity;
  c.drawImage(s, 0, 0, s.width, trim, left, -trim, s.width, trim);
  c.globalAlpha = 1;
  const edge = round(r + wave);
  c.fillStyle = '#72e3df';
  c.fillRect(-edge, -1, edge * 2 + 1, 1);
  c.fillRect(3, 0, edge - 2, 1);
  c.fillRect(-edge - 3, 2, round(r * .47), 1);
  c.fillStyle = '#dcffed';
  c.fillRect(round(wave * 2), -1, edge - 1, 1);
  c.fillRect(edge + 1, -2, 3, 1);
  c.fillRect(-edge - 1, 0, 4, 1);
  c.fillRect(-4, 3, round(r * .44), 1);
  c.restore();
}

function minnows(c: Context, land: Land, x: number, y: number, t: number, hero: Point) {
  const cycle = t * .57 + y * .14;
  const mx = x + cos(cycle) * 22, my = y + sin(cycle * 1.9) * 12;
  const dx = mx - hero.x, dy = my - hero.y;
  const scare = Math.max(0, 1 - Math.hypot(dx, dy) / 63);
  const direction = scare > .3 ? Math.sign(dx) : -Math.sign(sin(cycle));
  const wiggle = sin(t * 7 + x);
  for (let i = 0; i < 3; i++) {
    const xx = round(mx - i * 10 * direction + dx * scare * .6);
    const yy = round(my + [0, 7, -5][i] + dy * scare * .6 + wiggle * 1.25);
    if (land.terrain[cell(xx, yy)] > -13 || !wet(land, xx - direction * 6, yy)) continue;
    const tail = xx - 5 * direction;
    c.fillStyle = '#12496a64';
    c.fillRect(xx - 3, yy, 7, 1); c.fillRect(xx - 2, yy - 1, 5, 3);
    c.fillRect(tail - 1, yy - 1 + round(wiggle), 2, 3);
    c.fillStyle = '#bfeac74d'; c.fillRect(xx, yy - 1, 2, 1);
  }
}

export function surface(c: Context, land: Land, start: Point, width: number, height: number, t: number, hero: Point) {
  for (let yi = Math.floor(start.y / 22) * 22; yi < start.y + height + 15; yi += 22) {
    for (let xi = Math.floor(start.x / 30) * 30; xi < start.x + width + 15; xi += 30) {
      const x = xi + Math.floor((sin(yi * 2 + xi) + 1) * 12);
      const y = yi + Math.floor((sin(xi * 4 + yi) + 1) * 8);
      const floor = land.terrain[cell(x, y)];
      if (floor >= 0) continue;
      if (floor < -25 && (xi / 30 * 7 + yi / 22) % 47 === 9) minnows(c, land, x, y, t, hero);
      const pulse = sin(t * 2 + xi + yi * 7);
      if (pulse > .22) {
        c.globalAlpha = pulse * .68;
        c.fillStyle = '#cbfff4';
        c.fillRect(round(x + pulse * 4), y, round(pulse * 8), 1);
        c.fillRect(x - 1, y + 2, 3, 1);
        if (pulse > .92) {
          c.fillStyle = '#fffdd4';
          c.fillRect(x + 5, y, 3, 1); c.fillRect(x + 6, y - 1, 1, 3);
        }
        c.globalAlpha = 1;
      } else if (floor < -12) {
        // Refracted threads in the shallows. Pixel-sized offsets avoid dampening the artwork.
        const bend = round(sin(x + t) * 3);
        c.fillStyle = floor < -35 ? '#7ceadf23' : '#daf9b22c';
        c.fillRect(x + bend, y, 6, 1);
        c.fillRect(x - 5 + bend, y - 1, 5, 1);
        c.fillRect(x + 3, y + 1, 4, 1);
        c.fillRect(x + 5, y + 2, 4, 1);
      }
    }
  }
}
