import { keepsakes } from './keepsakes.ts';
import { DARK, LIGHT, SHADOW, R, halo, line, oval, poly, rect, rope, star, surface, type Ctx } from './ink.ts';
import { BELL, LIP, random, type Foundry } from './world.ts';
import { gild } from './gilding.ts';
import {sling,ironwood,type Beam} from './striker.ts';

const BRONZE = ['#3c2236','#683343','#a94f37','#cf713d','#ec9d53','#ffc976','#ffe6a0'];
const OLD = ['#18293c','#214354','#326668','#578876','#82ad82','#a3c88d','#efdda4'];

export function chain(c: Ctx, x: number, y: number, len: number, slope = 0) {
  for (let i = 0; i < len; i += 6) {
    const xx = R(x + slope * i), yy = y + i;
    rect(c, DARK, xx - 3, yy + 1, 7, 7);
    rect(c, DARK, xx - 2, yy, 5, 9);
    rect(c, '#4c4952', xx - 2, yy + 1, 5, 7);
    rect(c, '#9a7360', xx - 2, yy + 2, 1, 5);
    rect(c, '#ca8955', xx - 1, yy + 1, 2);
    rect(c, DARK, xx - 1, yy + 2, 3, 5);
    rect(c, '#34283c', xx - 1, yy + 5, 3, 5);
    rect(c, '#815052', xx - 1, yy + 5, 1, 4);
  }
}

function emboss(c: Ctx, x: number, y: number, r: number, metal: string[], sx = 0) {
  oval(c, DARK, x, y + 1, r + 1);
  oval(c, metal[1], x, y, r);
  oval(c, metal[3], x - .5, y - 1, Math.max(0, r - 1));
  rect(c, metal[5], x - 1 + sx, y - r + 1, 1 + r / 3);
}

function profile(y: number) {
  if (y < 9) return R(Math.sqrt(1 - ((9 - y) / 9) ** 2) * 20);
  if (y < 22) return 20;
  const p = (y - 22) / 34;
  return 20 + R(9 * p * p * p);
}

export function bellImage() {
  const c = surface(86, 92), rng = random(890);
  c.translate(43, 78);
  // Crown and clevis. The open eye belongs to the bell, the pin stays on the chain.
  oval(c, DARK, 0, -65, 9, 10);
  oval(c, BRONZE[3], 0, -65, 7, 8);
  oval(c, DARK, 0, -65, 5, 6);
  line(c, BRONZE[6], -7, -68, -3, -73);
  rect(c, DARK, -11, -60, 23, 7);
  rect(c, BRONZE[3], -10, -59, 21, 5);
  rect(c, BRONZE[5], -9, -59, 7, 1);
  rect(c, BRONZE[0], 5, -58, 6, 4);
  oval(c, DARK, 0, 0, 34, 6);
  for (let row = 0; row <= 56; row++) {
    const w = profile(row);
    for (let x = -w - 2; x <= w + 2; x++) {
      const u = x / Math.max(1,w);
      const y = row - 56 + R((1 - u * u) * 3);
      if (Math.abs(x) > w) { rect(c, DARK, x, y); continue; }
      const light = .95 - Math.abs(u + .58) * .72 + Math.sin(row * .061 + x) * .016;
      const green = (row >= 11 && row < 16) || (row >= 36 && row < 42)
        || (row > 16 && row < 38 && Math.cos(x * .63 + row * .21) + Math.sin(row * .78) + rng() * .75 > 1.71);
      let level = R(5 * light - (green ? .8 : 1.28));
      if (x === -w || x === -w + 1) level = 5 - row % 5 % 2;
      if (x === w) level = 2;
      if (Math.abs(u + .52) < .061 && row < 49) level++;
      if (rng() < .07) level += rng() < .5 ? 1 : -1;
      if ([8,10,16,34,36,42,44,51,54].includes(row)) level += 2;
      if ([9,11,17,35,37,43,45,52,55].includes(row)) level -= 2;
      const tones = green ? OLD : BRONZE;
      rect(c, tones[Math.min(6, Math.max(0,level))], x, y);
    }
  }
  for (const s of [-1,1]) {
    for (let i = 0; i < 3; i++) {
      const x = (12 + i * 3) * s;
      rect(c, BRONZE[0], x, -35 + i, 1, 12 - 2 * i);
      rect(c, BRONZE[s < 0 ? 5 : 2], x - 1, -35 + i, 1, 11 - 2 * i);
    }
    for (const r of [0,1]) for (let j = 0; j < 3; j++) {
      emboss(c, (4 + j * 6) * s, -40 - (j === 2 ? 1 : 0) + r * 23, 1, BRONZE, 0);
    }
    for (let i = 0; i < 4; i++) {
      const x = s * (5 + i * 6), y = -6 - R(i * .45);
      line(c, BRONZE[0], x - 2, y, x, y - 3);
      line(c, BRONZE[s < 0 ? 5 : 3], x, y - 3, x + 2, y);
      rect(c, OLD[2], x, y - 1);
    }
  }
  // Recessed star and raised ornamental bands.
  oval(c, DARK, 0, -28, 12, 12);
  oval(c, BRONZE[4], 0, -29, 11, 11);
  oval(c, BRONZE[2], 1, -28, 11, 11);
  oval(c, OLD[1], 0, -29, 10, 10);
  oval(c, DARK, 0, -30, 9, 9);
  for (let i = 0; i < 8; i++) {
    const a = Math.PI * i / 4;
    line(c, '#d08248', 11 * Math.cos(a), -29 + 11 * Math.sin(a), 13 * Math.cos(a), -29 + 13 * Math.sin(a));
    rect(c, '#ffd687', 10 * Math.cos(a), -29 + 10 * Math.sin(a));
  }
  poly(c, '#d07739', [[0,-38],[3,-32],[8,-29],[3,-26],[0,-20],[-3,-26],[-8,-29],[-3,-32]]);
  poly(c, '#f7bb5f', [[0,-37],[1,-30],[7,-29],[1,-28],[0,-21],[-1,-28],[-7,-29],[-1,-30]]);
  star(c, LIGHT, 0, -29, 3);
  // Heavy, flared rim with warm reflected light inside.
  oval(c, DARK, 0, -2, 34, 6);
  oval(c, BRONZE[2], 0, -3, 33, 5);
  oval(c, BRONZE[4], -5, -4, 27, 4);
  oval(c, BRONZE[6], -17, -4, 15, 2);
  oval(c, BRONZE[1], 0, 0, 32, 4);
  oval(c, '#321c33', 0, 1, 30, 4);
  oval(c, '#af4534', -2, 0, 26, 2);
  oval(c, '#f88731', -4, 1, 21, 1);
  rect(c, '#ffd265', -13, 0, 21, 1);
  for (let i = 0; i < 10; i++) {
    const x = Math.floor(rng() * 59) - 29;
    rect(c, i % 2 ? '#a55234' : '#7e3f39', x, -6 + R(2 * x * x / 900), 1, 2);
  }
  return c.canvas;
}

export function crane(c: Ctx) {
  // The load descends from above the valley. Guy ropes meet the upper trunnion.
  for (const s of [-1,1]) {
    rope(c, DARK, [BELL,27],[BELL + s * 330,-188], 53);
    rope(c, '#5c4150', [BELL,28],[BELL + s * 330,-187], 53);
    rope(c, '#402d47', [BELL,26],[BELL + s * 306,-191], 48);
  }
  chain(c, BELL, -186, 220);
  rect(c, DARK, BELL - 9, 13, 19, 8);
  rect(c, '#a56643', BELL - 7, 14, 15, 1);
  rect(c, '#694052', BELL - 7, 15, 15, 4);
  for (const s of [-1,1]) rect(c, '#ffc065', BELL + s * 6, 16, 2, 1);
  for (let j = 0; j < 2; j++) {
    const x = 318 + 10 * j;
    rect(c, DARK, x, 37, 7, 127);
    rect(c, '#453447', x + 1, 37, 4, 125);
    rect(c, '#87544c', x + 1, 37, 1, 125);
    for (let i = 0; i < 7; i++) {
      const y = 40 + 18 * i;
      rect(c, DARK, x - 1, y, 9, 6);
      rect(c, '#385568', x, y + 1, 7, 3);
      rect(c, '#9e735e', x + 1, y + 1, 2);
    }
  }
  line(c, DARK, 283, 35, 320, 63, 4, 5);
  line(c, '#8a544c', 284, 35, 320, 63, 2, 2);
  rect(c, DARK, 276, 31, 65, 9);
  rect(c, '#8e5750', 277, 32, 64, 2);
  rect(c, '#493748', 277, 34, 63, 3);
  for (let x = 280; x <= 338; x += 13) {
    rect(c, DARK, x, 30, 5, 11);
    rect(c, '#5c6661', x + 1, 31, 3, 7);
    rect(c, '#dbc188', x + 1, 31, 2);
  }
  for (let y = 62; y < 160; y += 7) rect(c, '#735052', 321, y, 11, 1);
  rope(c, '#241831', [335,33],[606,-161], 62);
  rope(c, SHADOW, [335,35],[621,-182], 54);
}

export function ringBell(c: Ctx, img: HTMLCanvasElement, game: Foundry, time: number, reduced: boolean, b:Beam & {swing:number}) {
  const swing=b.swing;
  const x=BELL+R(swing),y=LIP-R(Math.abs(swing)*.25);
  sling(c,b,game.levels.ram>0,time);
  ironwood(c,b);
  c.drawImage(img, x - 43, y - 78);
  gild(c,game,x,y,time,reduced);
  keepsakes(c,game.journey.atlas.count,x,y,time,reduced?0:game.wave);
  if (game.shower > 0) {
    halo(c, x, y - 28, 27, '#ff8d32', game.shower * .8);
    halo(c, x, y + 1, 35, '#fc7226', game.shower * .66);
    oval(c, '#ffb83b', x, y + 1, 23, 2);
    oval(c, '#fff6af', x, y + 1, 16, 1);
  }
  if (game.thump > 0) {
    const impact = BELL + 21 + R(swing);
    star(c, LIGHT, impact, LIP - 11, R(6 * game.thump));
    halo(c, impact, LIP - 11, 16, '#ffba60', game.thump * .58);
  }
  const clapper = x + R((reduced ? 0 : Math.sin(time * 3.4) * 1.6) - swing * 1.8);
  line(c, BRONZE[0], x - 1, y, clapper - 1, y + 8, 3, 1);
  emboss(c, clapper, y + 9, 4, BRONZE);
  halo(c, x, y - 29, 15, '#ffb14b', .19 + game.charge / 280 + .08 * Math.sin(time * 3));
  if (game.charge >= 100) {
    star(c, '#fffdd9', x, y - 29, R(4 + Math.sin(time * 4) * 2));
  }

}
