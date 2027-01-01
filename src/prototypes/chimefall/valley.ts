import { random } from './world.ts';
import { ravine } from './gorge.ts';
import { band, halo, oval, poly, rect, line, rope, star, surface, R, DARK, type Ctx, type Point } from './ink.ts';

export const ORIGIN_X = -197, ORIGIN_Y = -182, BACK_W = 808, BACK_H = 576;
export const peaksAt: Point[] = [[34,74],[162,96],[374,53],[335,95],[59,43],[187,68],[140,111]];

export function pine(c: Ctx, x: number, y: number, h: number, body: string, light: string, rng: () => number) {
  rect(c, body, x, y - h, Math.max(1, h / 19), h);
  const n = Math.ceil(h / 4);
  for (let i = 1; i <= n; i++) {
    const f = i / n, w = h * .22 * f ** .8 * (.72 + rng() * .48), yy = y - h + f * h * .81;
    poly(c, body, [[x - w, yy + 2], [x, yy - h / n * 1.8], [x + w * .9, yy + 1]]);
    if (h > 14 && i % 3 !== 0) line(c, light, x - w, yy + 2, x - w * .35, yy - 1);
  }
}

export function ridge(c: Ctx, seed: number, base: number, scale: number, colour: string, lit: string, trees = false) {
  const rng = random(seed);
  let rough = 0;
  for (let x = ORIGIN_X; x < ORIGIN_X + BACK_W; x++) {
    rough = .87 * rough + (rng() - .5) * 2;
    const f = Math.sin(.036 * x + seed) + .63 * Math.sin(.073 * x + seed * 3) + .29 * Math.cos(.12 * x - seed);
    const y = R(base + scale * f + rough);
    rect(c, colour, x, y, 1, 400 - y);
    if (f < -.6 && rng() < .75) rect(c, lit, x, y, 1, 1 + rng() * 4);
    if (trees && rng() < .18) pine(c, x, y + 2, 4 + rng() * 10, colour, lit, rng);
  }
}

function spire(c: Ctx, x: number, y: number, rng: () => number, size: number, body: string, edge: string) {
  const w = R(size);
  for (let i = -w; i <= w; i++) {
    const yy = y + 17 + Math.abs(i) * .9 + rng() * 4;
    rect(c, body, x + i, yy, 1, 195 - yy);
    if (i < 0 && rng() < .3) rect(c, edge, x + i, yy, 1, rng() * 31);
  }
  rect(c, body, x - 4, y + 6, 9, 21);
  rect(c, edge, x - 3, y + 7, 1, 14);
  rect(c, body, x, y - 4, 1, 10);
  for (const row of [5, 12]) {
    poly(c, body, [[x - 8, y + row + 1],[x - 4,y + row],[x,y + row - 5],[x + 4, y + row],[x + 8, y + row + 1],[x + 5, y + row + 3],[x - 5, y + row + 3]]);
    line(c, edge, x - 6, y + row, x - 1, y + row - 4);
    rect(c, edge, x - 3, y + row + 3, 1, 2);
  }
}

export function cloud(c: Ctx, x: number, y: number, w: number, h: number, color: string, rng: () => number) {
  for (let i = 0; i < 10; i++) {
    const p = i / 10;
    const dx = p * w, dy = h * (1 - (p - .47) ** 2 * 3) * (.4 + .6 * rng());
    oval(c, color, x + dx, y - dy / 2, w * (.08 + .12 * rng()), dy * .6);
  }
  rect(c, color, x - w * .25, y, w * 1.25, 2);
  rect(c, color, x + w * .24, y + 4, w * .32, 1);
}

function waterfall(c: Ctx, x: number, y: number, w: number, bottom: number, rng: () => number) {
  for (let i = 0; i < w; i++) {
    const colour = i < 3 || rng() < .2 ? '#357792' : rng() < .4 ? '#265b76' : '#21455e';
    rect(c, colour, x + i, y, 1, bottom - y);
    if (rng() > .4) rect(c, '#458fa0', x + i, y, 1, rng() * 15);
  }
  for (let i = 0; i < 10; i++) oval(c, '#458fa0', x + rng() * w, bottom - rng() * 3, rng() * 8, 2);
}

function cliff(c: Ctx, a: number, b: number, top: number, rng: () => number) {
  const direction = Math.sign(b - a);
  for (let i = 0; i < Math.abs(b - a); i++) {
    const x = a + direction * i, h = Math.floor(i / 4) * 3;
    const y = top + h + 5 * Math.sin(i * .11) + rng() * 3;
    rect(c, '#14172e', x, y, 1, 400 - y);
    if (rng() < .27) rect(c, '#202744', x, y, 1, 4 + rng() * 65);
    if (rng() < .5) rect(c, '#30485a', x, y, 1, 1 + rng() * 3);
    if (rng() < .15) pine(c, x, y + 2, 12 + rng() * 38, '#171c35', '#2d4656', rng);
  }
}

export function valley(won: boolean) {
  const ctx = surface(BACK_W, BACK_H);
  ctx.translate(-ORIGIN_X, -ORIGIN_Y);
  const c = ctx, rng = random(451);
  band(c, ORIGIN_Y, 151, [
    [0,'#07091f'],[.44,won ? '#2d4768' : '#131632'],[.64,won ? '#885b7d' : '#252a52'],
    [.75,won ? '#ec8b7a' : '#4d4775'],[.84,won ? '#f9c68d' : '#996681'],[1,won ? '#ffecaa' : '#dec391'],
  ]);
  for (let i = 0; i < 1680; i++) {
    const x = ORIGIN_X + BACK_W * rng(), y = ORIGIN_Y + 232 * rng();
    c.globalAlpha = (.13 + .65 * rng()) * (won ? .32 : 1);
    if (rng() < .032) star(c, '#f3eee0', x, y, 1);
    else rect(c, '#d6deff', x, y);
  }
  c.globalAlpha = 1;
  const sunX = 142, sunY = 62;
  halo(c, sunX, sunY, 67, won ? '#ffb371' : '#d6718f', .55);
  oval(c, won ? '#fff8ba' : '#f2bf9e', sunX, sunY, 15);
  oval(c, won ? '#fffad0' : '#ffe4bb', sunX - 1, sunY - 1, 13);
  if (!won) {
    for (let i = 0; i < 13; i++) {
      const a = rng() * 6.28, d = 5 + rng() * 7;
      oval(c, '#f7cda6', sunX + Math.cos(a) * d, sunY + Math.sin(a) * d, rng() * 3, 1);
    }
  }
  for (let i = 0; i < 32; i++) {
    const x = ORIGIN_X + rng() * BACK_W, y = -90 + rng() * 184;
    c.globalAlpha = .16 + rng() * .17;
    cloud(c, x, y, 25 + rng() * 100, 3 + rng() * 18, y < 20 ? '#333460' : '#e6a3a7', rng);
  }
  c.globalAlpha = .65;
  cloud(c, 114, 69, 32, 3, won ? '#ffc28c' : '#b47488', rng);
  c.globalAlpha = 1;
  ridge(c, 6, 102, 14, won ? '#ae7c94' : '#746189', won ? '#f69c8a' : '#a27189');
  band(c, 80, 152, [[0,'#b66b8900'],[1,'#f69c9966']]);
  ridge(c, 17, 116, 9, won ? '#815f87' : '#4b5074', won ? '#bb7c96' : '#74628e');
  for (let i = 0; i < peaksAt.length; i++) {
    const [x,y] = peaksAt[i];
    spire(c, x, y, rng, 7 + i % 3 * 4, won ? '#715d80' : '#424765', won ? '#bb7c96' : '#795c79');
  }
  for (let i = 0; i < 20; i++) {
    c.globalAlpha = .15;
    cloud(c, ORIGIN_X + rng() * BACK_W, 88 + rng() * 32, 45 + rng() * 90, 8, '#ffa2a2', rng);
  }
  c.globalAlpha = 1;
  band(c, 98, 167, [[0,'#af7da500'],[1,'#af7da5a0']]);
  ridge(c, 30, 132, 11, '#333b59', '#544f71', true);
  for (let x = -180; x < 650; x += 54) {
    rect(c, '#303553', x, 131, 6, 65);
    for (let i = 0; i < 27; i++) {
      const h = 29 - Math.sqrt(27 ** 2 - (27-i) ** 2);
      rect(c, '#303553', x + i, 131, 1, 4 + h);
      rect(c, '#303553', x + 53 - i, 131, 1, 4 + h);
    }
    rect(c, '#514d6b', x, 130, 54);
    rect(c, '#484862', x, 127, 1, 3);
    rope(c, '#454264', [x,127], [x+54,127], 4);
  }
  band(c, 107, 225, [[0,'#31406400'],[.45,'#32566f88'],[1,'#39667b']]);
  ridge(c, 46, 181, 17, '#242e48', '#34485e', true);
  for (let i = 0; i < 92; i++) {
    const x = ORIGIN_X + rng() * BACK_W, y = 195 + rng() * 19;
    rect(c, '#2a4058', x, y, 2 + rng() * 42);
  }
  waterfall(c, 158, 157, 10, 220, rng);
  waterfall(c, 286, 153, 8, 221, rng);
  band(c, 220, 400, [[0,'#3b6f7e'],[.12,'#274861'],[.47,'#19213e'],[1,'#0c1328']]);
  for (let i = 0; i < 680; i++) {
    const x = ORIGIN_X + BACK_W * rng(), y = 220 + rng() * 78;
    c.globalAlpha = .1 + rng() * .24;
    rect(c, rng() > .45 ? '#4c8091' : '#142544', x, y, rng() * 23 + 2);
  }
  c.globalAlpha = 1;
  cliff(c, 135, 208, 161, rng);
  cliff(c, 324, 250, 143, rng);
  rect(c, '#14172e', -220, 164, 358, 280);
  rect(c, '#14172e', 324, 149, 315, 280);
  for (let i = 0; i < 187; i++) {
    const x = rng() < .5 ? -200 + rng() * 280 : 339 + rng() * 295;
    const y = 140 + rng() * 28;
    pine(c, x, y, 10 + rng() * 63, '#151a35', '#263449', rng);
  }
  for (let i = 0; i < 140; i++) {
    const x = rng() < .5 ? -200 + rng() * 300 : 356 + rng() * 255;
    const y = 184 + rng() * 32;
    pine(c, x, y, 28 + rng() * 53, DARK, '#191d36', rng);
  }
  ravine(c);
  band(c, 225, 400, [[0,'#10112900'],[1,'#0b0b20b8']]);
  return c.canvas;
}

export function weather(c: Ctx, time: number, count: number) {
  for (let i = 0; i < 22; i++) {
    const x = 20 + (i * 137) % 375, y = -105 + (i * 53) % 162;
    c.globalAlpha = .43 + Math.sin(time * 1.8 + i * 28) * .4;
    star(c, '#b3e3fa', x, y, i % 3 ? 0 : 1);
  }
  c.globalAlpha = 1;
  for (let i = 0; i < count; i++) {
    const [x,y] = peaksAt[i];
    halo(c, x, y, 25, '#f09863', .47);
    rect(c, '#ffbd65', x - 3, y + 8, 2, 2);
    rect(c, '#ffd883', x + 2, y + 8, 2, 2);
    star(c, '#ffedaf', x, y - 5, 2 + R(Math.sin(time * 3.3 + i)));
  }
}
