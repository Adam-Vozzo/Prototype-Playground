import { pixel } from './ink.ts';
import type { Brush } from './ink.ts';
import { cell, HEIGHT, random, WIDTH } from './world.ts';
import type { Land } from './world.ts';

// Each grove keeps its own undertone beneath the snow.
export const snowTurf = [
  ['#9db9ce','#accede','#bfdeea','#cde9eb','#d6f4ed','#e6fffe'],
  ['#72a7c0','#88bcd3','#aed9e5','#bfe9ec','#cbf8ee','#defdf6'],
  ['#b899ad','#c5b2c4','#e4cdd3','#f1dbda','#ffebdf','#fff5e4'],
  ['#757caa','#929dc5','#a8b2d3','#bbc8e2','#c5d6eb','#d1e6fa'],
];
export const iceTones = ['#35629b','#3f79b3','#589acc','#69b5d9','#78cde1','#95e2ec','#ccffff'];
export const frostTufts = [
  ['#6d91ab','#8cabc2','#ccf2ff','#fbffff','#e4ffff'],
  ['#4a89a0','#80aec3','#bcebed','#ffffef','#e3fff6'],
  ['#9c7686','#bf97a2','#ffded1','#fff6de','#fffbeb'],
  ['#666990','#8c89af','#cfceec','#f9d5f3','#cefffc'],
];

/** Thin silver fractures, low-angle glints and long patches of polished blue ice. */
export function fractures(b: Brush, land: Land) {
  const seed = random(land.seed ^ 3891);
  const tones = ['#8be7f2', '#87d0ea', '#bffaff', '#5ea7d5', '#dbfeff'].map(pixel);
  const dot = (x: number, y: number, n: number) => {
    if (x < 1 || y < 1 || x >= WIDTH - 1 || y >= HEIGHT - 1 || land.terrain[cell(x, y)] >= -7) return;
    b.data[y * WIDTH + x] = tones[n];
  };
  for (let i = 0; i < 8800; i++) {
    const x = Math.floor(seed() * WIDTH), y = Math.floor(seed() * HEIGHT);
    const bed = land.terrain[cell(x,y)];
    if (bed > -10 || (bed < -28 && i%3!==0)) continue;
    if (i % 7 === 0) {
      let xx = x, yy = y;
      for (let q = 0; q < 4; q++) {
        const sign = seed() < .45 ? -1 : 1;
        const tilt = seed() * .95 + .3;
        const length = 3 + Math.floor(seed() * 8);
        for (let j = 0; j < length; j++) {
          xx += sign; yy += tilt;
          dot(xx, Math.floor(yy) + 1, 3);
          dot(xx, Math.floor(yy), q < 2 ? 2 : 1);
        }
      }
    } else {
      const size = Math.floor(4 + seed() * 15), tone = i % 17 === 0 ? 4 : i % 3;
      for (let q = 0; q < size; q++) {
        const yy = y - Math.floor(q * .4);
        dot(x + q, yy, tone);
        if (size > 9) dot(x + q, yy + 1, tone);
      }
    }
  }
  // Clusters form in the shallows. Leave a clear blue run down the channel.
  for (let i=0; i<5200; i++) {
    const x=Math.floor(seed()*WIDTH), y=Math.floor(seed()*HEIGHT);
    const depth=land.terrain[cell(x,y)];
    if (depth < -13 || depth > -3) continue;
    const cluster = seed() < .48 ? 1 : 3;
    for (let j=0;j<cluster;j++) {
      const ax=x+Math.round((seed()-.5)*14), ay=y+Math.round((seed()-.5)*9);
      const phase=seed()*Math.PI*2;
      for(let stem=0;stem<5;stem++) {
        const length = 3 + Math.floor(seed() * 7);
        const dx = Math.cos(phase + stem * 1.26), dy = Math.sin(phase + stem * 1.26);
        for (let q=0;q<length;q++) {
          const xx=Math.round(ax+dx*q), yy=Math.round(ay+dy*q*.72);
          dot(xx, yy+2, 3);
          dot(xx, yy, q<2 ? 1 : q===length-1 ? 4 : 2);
          if (q<3 || q%2===0 || q===length-1) continue;
          for (const side of [-1,1]) {
            dot(xx + Math.round(dx-dy*side), yy + Math.round(dy+dx*side), 2);
            dot(xx + Math.round(2*dx-dy*side), yy + Math.round(2*dy+dx*side), 4);
          }
        }
      }
    }
  }
}

/** Cold light from the sky, then snow sitting on exposed upward-facing branches. */
export function snowCaps(b: Brush, type: string, variant: number) {
  const deep = pixel('#516995'), shade = pixel('#75adc9'), edge = pixel('#a1dbea');
  const white = pixel('#f5fff8'), pale = pixel('#c4f0f2');
  const seed = random(9403 + variant * 2693);
  const tree = type === 'tree' || type === 'fungus';
  const max = tree ? 6 : type === 'lily' || type === 'reeds' ? 1 : 3;
  for (let x = 1; x < b.w - 1; x++) {
    let cap = 0, fresh = false;
    for (let y = 1; y < b.h - 1; y++) {
      const i = x + y * b.w, p = b.data[i];
      if (!p) { cap = 0; fresh = true; continue; }
      const r = p & 255, g = p >> 8 & 255, blue = p >> 16 & 255;
      const bright = (r + g * 2 + blue) / 4;
      const high = tree && bright > 155 && g > 168 && seed() < .80;
      if (fresh && (b.data[i-1] || b.data[i+1])) {
        cap = Math.round(max * (.56 + .22 * Math.sin(x * .6) + .42 * seed()));
        if (cap) b.data[i - b.w] = white;
      }
      if (cap || high) {
        b.data[i] = cap > 2 ? white : cap === 2 ? pale : high ? pale : edge;
        if (cap > 0) cap--;
      } else if (bright < 44) b.data[i] = deep;
      else if (bright > 182) b.data[i] = shade;
      else {
        const red = Math.floor(r * .65 + 21), green = Math.floor(g * .68 + 33), cold = Math.floor(blue * .62 + 68);
        b.data[i] = 0xff000000 | (cold << 16) | (green << 8) | red;
      }
      fresh = false;
    }
  }
}
