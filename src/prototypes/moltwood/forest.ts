import { drift, lagoon, littoral, saltgrass } from './strand.ts';
import { fractures, frostTufts, iceTones, snowCaps, snowTurf } from './snow.ts';
import { Brush, pixel } from './ink.ts';
import { fruitFork, fruitTree } from './windfall.ts';
import { CELL, COLS, HEIGHT, noise, random, ROWS, TAU, WIDTH, cell } from './world.ts';
import type { Habitat, Land, Prop } from './world.ts';

const turf = [
  ['#6aba74', '#74bf70', '#80c569', '#90ca68', '#94ce6a', '#9dd46a'],
  ['#459e81', '#4bad85', '#59b887', '#6bc28b', '#7bc987', '#83ca85'],
  ['#c5795f', '#d68658', '#e69c5b', '#eca659', '#f4b45c', '#f9be61'],
  ['#655694', '#7261a2', '#7c6caa', '#8777b5', '#947ebc', '#998ac9'],
];
const tufts = [
  ['#429e62', '#5bb15a', '#a9db75', '#cee680', '#fbefad'],
  ['#2a8063', '#479d6f', '#91d981', '#abedb0', '#fff1a7'],
  ['#b45f50', '#cc7858', '#ffbf67', '#ffdd88', '#fff8b9'],
  ['#46487c', '#655395', '#aa82d6', '#e7a1d9', '#9be9e0'],
];
const woods = [
  ['#185048', '#246447', '#358447', '#54aa4d', '#85c747', '#b8db55', '#e0ec77'],
  ['#164958', '#1d645e', '#227e68', '#27a679', '#51be75', '#8ad578', '#b6ef88'],
  ['#6a3744', '#974246', '#b8493c', '#d96639', '#f18a37', '#ffa545', '#ffcf6e'],
  ['#392e5e', '#4e3776', '#7651a1', '#9954bd', '#bd68bf', '#e987d2', '#ffa8db'],
];
// The orchard keeps a warm silhouette at a distance. Up close the pine's
// dark needles, lemon willows and rusty plums should separate immediately.
const orchardTones = [
  ['#6d3b43','#92443c','#ae553b','#d77737','#e99435','#fcb944','#ffda83'],
  ['#364340','#414f41','#596544','#757a46','#8c9348','#b5b657','#eee493'],
  ['#612e47','#893749','#a63d43','#c84d3e','#e86c3b','#fc8b49','#ffbc72'],
  ['#633044','#863244','#9e3d48','#b84d3f','#d76039','#ec803e','#fbb95f'],
  ['#6d3c44','#895043','#b36932','#cd8738','#df9d36','#ffc849','#ffde80'],
];
const bracken=['#793f3a','#965040','#ac5d44','#c47642','#dd8b39','#e9a449','#f7ce67'];
const edges = ['#2a5242', '#154d52', '#753243', '#3e326a'];
const water = ['#217bae', '#289ac0', '#31add1', '#3dbbd3', '#4bcbd2', '#63dcd0', '#8ce7cf'];
type Random = () => number;

function grass(b: Brush, x: number, y: number, zone: number, r: Random, type: number, winter = false, coast = false) {
  const [shade, leaf, gleam, petal, dust] = (winter ? frostTufts : coast ? saltgrass : tufts)[zone];
  if (type === 0) {
    b.box(shade, x - 2, y, 5, 1);
    b.line(shade, x, y, x - 2, y - 3);
    b.line(leaf, x + 1, y, x + 3, y - 2);
    b.line(leaf, x, y - 1, x + 1, y - 4);
    b.dot(gleam, x - 2, y - 3);
    b.dot(gleam, x + 1, y - 4);
  } else if (type === 1) {
    b.box(leaf, x - 1, y, 4, 1);
    b.line(shade, x + 1, y, x + 1, y - 3);
    const h = r() > .5 ? petal : dust;
    b.box(h, x, y - 4, 3, 2);
    b.dot(shade, x + 2, y - 1);
    b.dot(h, x - 2, y - 1);
  } else {
    const tone = r() < .6 ? leaf : gleam;
    b.box(tone, x, y, 2 + r() * 3, 1);
    b.dot(tone, x + 2, y - 1);
    if (r() < .4) b.box(tone, x - 3, y + 1, 2, 1);
  }
}

// Mix a small, fixed ramp on each side of a climate boundary. Preserve hard pixel clusters
// and avoid a straight sheet of orange against a straight sheet of green.
function mixPixel(a: number, b: number, q: number) {
  const s = 1 - q;
  const red = (a & 255) * s + (b & 255) * q;
  const green = (a >> 8 & 255) * s + (b >> 8 & 255) * q;
  const blue = (a >> 16 & 255) * s + (b >> 16 & 255) * q;
  return 0xff000000 | (blue << 16) | (green << 8) | (red | 0);
}

/** The simulation samples a four-pixel grid. Sample between the corners for
 * the painted depth bands, including the deeper contours below the waves.
 * A small indexed ramp keeps long shelves legible in the same pixel language
 * as the bank. Generating it up front keeps this out of the animation loop. */
function depthPalette(pond: number[]) {
  const cuts=[10,19,27,39,54];
  const out=new Uint32Array(129);
  for(let z=0;z<out.length;z++){
    let level=5;
    out[z]=pond[level];
    for(const cut of cuts){
      if(z<cut-1)break;
      const deep=pond[level-1];
      out[z]=z>cut+1 ? deep : mixPixel(pond[level],deep,.25*(z-cut+2));
      level--;
    }
  }
  return out;
}

/** Ebb marks are on solid ground. Follow the flecks to stay on a dry line. */
function shingle(b: Brush, land: Land) {
  const rand=random(land.seed ^ 6812);
  const glass=['#488b72','#66ae7a','#9ed08d','#b6df96','#f1ebb5'];
  const fen=['#634e7e','#876797','#a58cb7','#bea4c8','#eddabf'];
  for (let i=0;i<6400;i++) {
    const x=Math.floor(rand()*WIDTH), y=Math.floor(rand()*HEIGHT);
    const k=cell(x,y), edge=land.terrain[k], zone=land.zones[k];
    if ((zone!==1 && zone!==3) || edge<8 || edge>24) continue;
    const t=zone===1?glass:fen;
    const angle = rand()*Math.PI;
    const spread = 7+rand()*12;
    for (let j=0;j<16;j++) {
      const along=(rand()-.5)*2*spread, across=(rand()-.5)*9;
      const xx=x+Math.round(along*Math.cos(angle)-across*Math.sin(angle));
      const yy=y+Math.round((along*Math.sin(angle)+across*Math.cos(angle))*.66);
      const h=land.terrain[cell(xx,yy)];
      if (h<6 || h>27) continue;
      const w=rand()<.2?3:rand()<.3?2:1;
      b.box(t[w===3?0:1],xx,yy+1,w,1);
      b.box(t[rand()<.13?4:rand()<.45?3:2],xx,yy,w,1);
    }
  }
}

export function meadow(land: Land, winter = false, waterOnly=false) {
  const coast=!!land.coast&&!winter;
  const b = new Brush(WIDTH, HEIGHT);
  const field = noise(land.seed ^ 3619, 39);
  const silt = noise(land.seed ^ 7201, 13);
  const rand = random(land.seed ^ 3723);
  const terrain = land.terrain;
  const grassInks = (winter ? snowTurf : coast ? littoral : turf).map(colors => colors.map(pixel));
  const blend = grassInks.map(a => grassInks.map(b => a.map((ink, i) =>
    [.11,.23,.32,.43].map(q => mixPixel(ink,b[i],q)))));
  const probe = [2, -2, 2 * COLS, -2 * COLS, 4, -4, 4 * COLS, -4 * COLS, 7, -7, 7 * COLS, -7 * COLS];
  const pond = (winter ? iceTones : coast ? lagoon : water).map(pixel);
  const depths=depthPalette(pond);
  const glints=Float32Array.from({length:HEIGHT},(_,y)=>Math.sin(y*1.76)*.67+Math.cos(y*.78)*.42);
  const bank = ['#549367', '#508760', '#85564e', '#553e6b'].map(pixel);
  const sand = ['#c7d66b', '#a6d683', '#ffd07c', '#bd9fd2'].map(pixel);
  const soil = ['#9a8053', '#767151', '#c27a44', '#856386'].map(pixel);
  const shade = pixel(winter ? '#7ea7c5' : coast ? '#41baba' : '#2899a0'), foam = pixel(winter ? '#edffff' : coast ? '#fcffe7' : '#b2f3d7');
  if(coast) {
    bank.fill(pixel('#f1ce96')); sand.fill(pixel('#fce6ad')); soil.fill(pixel('#b77c5f'));
  }
  if (winter) {
    bank.fill(pixel('#6983a8')); sand.fill(pixel('#edf9ff')); soil.fill(pixel('#5d738f'));
  }
  for (let jy = 0; jy < ROWS; jy++) {
    for (let ix = 0; ix < COLS; ix++) {
      const x = ix * CELL, y = jy * CELL;
      const i = jy * COLS + ix;
      const zone = land.zones[i];
      const edge = terrain[i];
      if(waterOnly&&edge>6)continue;
      const light = field(x, y) * .68 + silt(x, y) * .32;
      const level = light < .24 ? 0 : light < .39 ? 1 : light < .68 ? 2 : light < .80 ? 3 : 4;
      if (edge > 9) {
        let color = grassInks[zone][level];
        if (ix > 7 && ix < COLS - 8 && jy > 7 && jy < ROWS - 8) {
          for (let q = 0; q < probe.length; q++) {
            const other = land.zones[i + probe[q]];
            if (other === zone) continue;
            const ramp = 2 - (q >> 2) + Number(light > .47);
            color = blend[zone][other][level][ramp];
            break;
          }
        }
        for (let k = y * WIDTH + x, j = 0; j < CELL; j++, k += WIDTH) {
          b.data[k] = b.data[k + 1] = b.data[k + 2] = b.data[k + 3] = color;
        }
        continue;
      }
      // Clamp neighbours along each axis to avoid sampling the far side of
      // the map in the final column and the bottom row.
      const rightIndex=ix+1<COLS?i+1:i;
      const down=jy+1<ROWS?COLS:0;
      const right=terrain[rightIndex],lower=terrain[i+down],corner=terrain[rightIndex+down];
      if (edge < -10) {
        const mid=light*2-1;
        if(edge< -58 && right< -58 && lower< -58 && corner< -58){
          for(let k=y*WIDTH+x,j=0;j<CELL;j++,k+=WIDTH){
            b.data[k]=b.data[k+1]=b.data[k+2]=b.data[k+3]=pond[0];
          }
          continue;
        }
        for(let j=0,k=y*WIDTH+x;j<CELL;j++,k+=WIDTH){
          const left=edge+(lower-edge)*j*.25;
          const slope=(right+(corner-right)*j*.25-left)*.25;
          const depth=Math.max(0,-left+glints[y+j]+mid+.5);
          for(let u=0;u<CELL;u++){
            b.data[k+u]=depths[Math.max(0,Math.min(128,(depth-slope*u)|0))];
          }
        }
        continue;
      }
      const cut = edge > lower;
      for (let py = 0; py < 4; py++) {
        for (let px = 0; px < 4; px++) {
          const d = edge + (right - edge) * px / 4 + (lower - edge) * py / 4 + (corner - lower - right + edge) * px * py / 16;
          const h = d + rand() * .62;
          b.data[(y + py) * WIDTH + x + px] = h > 6 ? (waterOnly ? 0 : grassInks[zone][level]) : h > 4.7 ? sand[zone]
            : h > 3.75 ? bank[zone] : h > 1.25 && cut ? soil[zone] : h > 0 ? bank[zone]
            : h > -.8 ? (rand() < .42 ? foam : shade) : h > -2.5 ? shade : h > -5 ? pond[6] : depths[Math.min(128,(-h+.5)|0)];
        }
      }
    }
  }
  for (let i = 0; i < 16800; i++) {
    const x = Math.floor(rand() * WIDTH), y = Math.floor(rand() * HEIGHT);
    const k = cell(x, y), depth = terrain[k], z = land.zones[k];
    if (depth < -5) {
      if (rand() < .40) {
        const color = winter ? '#afe3ef' : coast ? depth < -24 ? '#38a0b4' : '#90e8db' : depth < -24 ? '#3cbbda' : '#92e9da';
        b.box(color, x, y, rand() * 6 + 2, 1);
        if (rand() < .36) b.box(color, x - 3, y + 1, 2, 1);
      }
      continue;
    }
    if(waterOnly)continue;
    const patch = rand();
    const count = patch > .87 ? 3 + rand() * 6 : 1;
    for (let k = 0; k < count; k++) {
      const xx = x + (rand() - .5) * 18, yy = y + (rand() - .5) * 10;
      grass(b, xx, yy, z, rand, patch > .967 ? 1 : patch > .81 ? 0 : 2, winter, coast);
    }
  }
  if(waterOnly)return b.finish();
  // Faded stepping stones and mixed wildflowers carry the eye across a habitat edge.
  for (const p of land.glades) {
    const warm = p.region === 2;
    for (let i = -7; i <= 7; i++) {
      const offset = Math.round(7 * Math.sin(i * .61));
      const x = p.x + (p.horizontal ? i * 12 : offset);
      const y = p.y + (p.horizontal ? offset : i * 12);
      if (land.terrain[cell(x, y)] < 9) continue;
      const wide = 2 + rand() * 4;
      b.oval(warm ? '#b67554' : '#526b6b', x, y + 1, wide, 2.4);
      b.oval(warm ? '#e5a972' : '#9eb899', x, y, wide, 2);
      b.box(warm ? '#ffce80' : '#c5d69f', x - wide * .5, y - 1, 3, 1);
      for (const sign of [-1, 1]) {
        const dx = Math.round(x + (p.horizontal ? 0 : sign * (10 + rand() * 14)));
        const dy = Math.round(y + (p.horizontal ? sign * (10 + rand() * 14) : 0));
        if (land.terrain[cell(dx,dy)] > 6) grass(b, dx, dy, rand() < .46 ? p.region : 0, rand, rand() < .4 ? 1 : 0, winter, coast);
      }
    }
  }
  if(coast)drift(b,land);
  else if (winter) fractures(b, land);
  else shingle(b, land);
  return b.finish();
}

function trunk(b: Brush, r: Random, x: number, y: number, h: number) {
  const shade = '#50394a', wood = '#90543f', light = '#c5814d';
  b.poly(shade, x - 15, y, x - 7, y - 8, x - 6, y - h, x + 6, y - h, x + 8, y - 8, x + 14, y - 2,
    x + 10, y + 1, x + 3, y, x, y + 3, x - 5, y, x - 13, y + 2);
  b.poly(wood, x - 12, y, x - 6, y - 8, x - 5, y - h, x + 3, y - h, x + 4, y - 5, x + 8, y - 1,
    x + 3, y - 2, x, y + 1, x - 4, y - 2);
  b.stroke(light, 2, x - 10, y - 2, x - 4, y - 7, x - 4, y - h);
  b.stroke('#633944', 2, x - 2, y - h + 5, x - 2, y - 9, x, y - 3);
  for (let i = 0; i < 5; i++) {
    const left = x - 5 + Math.round(r() * 9);
    const base = y - 1 - Math.floor(r() * 8);
    b.line(r() < .5 ? light : shade, left, base, left + 1, base - r() * 5);
  }
  b.oval(shade, x + 1, y - 10, 2, 3);
  b.line(light, x, y - 7, x + 2, y - 7);
}
function crown(b: Brush, r: Random, x: number, y: number, sz: number, palette: string[], step: number) {
  const rx = sz, ry = Math.round(sz * (.72 + r() * .2));
  b.oval(palette[0], x, y, rx + 1, ry + 2);
  b.oval(palette[1 + step], x, y, rx, ry);
  const count = Math.round(sz * .95);
  for (let j = 0; j < count; j++) {
    const theta = TAU * j / count;
    const xx = x + Math.cos(theta) * rx * .84, yy = y + Math.sin(theta) * ry * .9;
    const a = 2 + Math.round(r() * sz * .31);
    b.oval(palette[step], xx, yy + 1, a, a - 1);
    b.oval(palette[step + (yy > y || xx > x + 3 ? 1 : 2)], xx, yy - 1, a, a - 1);
  }
  b.oval(palette[2 + step], x - 1, y - 2, rx - 1, ry - 1);
  b.oval(palette[3 + step], x - 3, y - 4, rx - 3, ry - 3);
  for (let i = 0; i < sz * 2; i++) {
    const a = r() * TAU, radius = Math.sqrt(r());
    const xx = x + Math.cos(a) * radius * rx, yy = y + Math.sin(a) * radius * ry;
    const bright = xx * .45 + yy < x * .45 + y - 2;
    const color = palette[Math.min(6, (bright ? 3 : 1) + step + Math.floor(r() * 2))];
    const n = 1 + Math.round(r() * 3);
    b.box(color, xx - n, yy, n + 2, 1);
    b.box(color, xx - n + 1, yy - 1, n + 1, 1);
    if (r() < .65) b.dot(color, xx + 2, yy + 1);
  }
  for (let i = 0; i < sz * .5; i++) {
    const xx = x + (r() - .66) * rx * 1.5, yy = y - r() * ry * .85;
    b.stroke(palette[step + 4], 1, xx, yy, xx + 2, yy - 2, xx + 4, yy - 2);
    b.box(palette[step + 4], xx, yy, 3, 1);
  }
}
function flowers(b: Brush, r: Random, x: number, y: number, color: string) {
  for (let i = 0; i < 4; i++) {
    const xx = x + Math.round(r() * 13), yy = y - Math.round(r() * 6);
    b.oval('#7e3a55', xx, yy, 2, 1);
    b.oval(color, xx, yy - 1, 1.6, 1.4);
    b.dot('#fff8ce', xx - 1, yy - 2);
  }
}
function stone(b: Brush, r: Random, x: number, y: number, size: number) {
  const z = size;
  b.poly('#354557', x - z, y, x - z - 1, y - z * .45, x - z * .56, y - z, x + z * .48, y - z * .95, x + z, y - z * .6, x + z, y, x + z * .15, y + 2);
  b.poly('#6b7886', x - z + 1, y - 1, x - z + 1, y - z * .56, x, y - z * .8, x + z * .4, y - z * .6, x + z * .4, y, x, y + 1);
  b.poly('#9da2a1', x - z, y - z * .5, x - z * .56, y - z + 1, x + z * .33, y - z, x + z * .58, y - z * .6, x, y - z * .36);
  b.line('#c3bd9e', x - z * .5, y - z, x, y - z);
  for (let k = 0; k < 4; k++) b.box('#5f696f', x - z * r(), y - z * r() * .45, 2, 1);
}
function mushroom(b: Brush, x: number, y: number, r: number, tall: number, palette: string[]) {
  b.poly('#64516f', x - r / 3, y, x - r / 5, y - tall, x + r / 4, y - tall, x + r / 3, y, x, y + 2);
  b.poly('#fbc49f', x - r / 4, y, x - r / 6, y - tall + 4, x + r / 7, y - tall + 3, x + r / 8, y);
  b.line('#fff1cc', x - r / 5 + 1, y - 1, x - r / 7, y - tall + 7, 2);
  const v = y - tall;
  b.oval(palette[0], x, v, r, r * .4);
  b.oval('#da879e', x, v + 1, r - 1, r * .31);
  b.oval('#915182', x, v + 2, r - 4, r * .2);
  for (let i = -3; i <= 3; i++) b.line('#f9acb1', x, v, x + i * r * .24, v + (4 - Math.abs(i)));
  b.oval(palette[2], x, v - r * .32, r, r * .58);
  b.oval(palette[4], x - r * .06, v - r * .46, r * .86, r * .5);
  b.oval(palette[5], x - r * .23, v - r * .6, r * .54, r * .33);
  b.oval('#ffd2b2', x - r * .5, v - r * .64, r * .24, r * .14);
  b.oval('#ffeac2', x + r * .26, v - r * .42, r * .15, r * .1);
  b.dot('#ffc7bb', x + 4, v - r * .7);
}
function fern(b: Brush, rand: Random, x: number, y: number, palette: string[], size: number) {
  for (let i = 0; i < 5; i++) {
    const dx = (i - 2) * size * .38, dy = -size * (.97 - Math.abs(i - 2) * .19);
    for (let j = 0; j < 9; j++) {
      const n = j / 8;
      const xx = x + dx * n, yy = y + dy * n - Math.sin(n * Math.PI) * 4;
      const dir = j % 2 === 0 ? 1 : -1;
      const len = (1 - n) * 4 + 1;
      b.line(palette[0], xx, yy + 2, xx + len * dir, yy - 1, 3);
      b.line(palette[2 + i % 2], xx, yy + 1, xx + len * dir, yy - 2, 2);
      b.line(palette[4], xx, yy, xx + len * dir, yy - 2);
      if (rand() > .6) b.dot(palette[5], xx + len * dir, yy - 2);
    }
  }
}
function blossomBell(b: Brush, rand: Random, x: number, y: number, height: number, dir: number) {
  const bend = x + dir * 13;
  b.stroke('#423d72', 5, x, y, x - dir * 3, y - 8, x, y - height + 9, bend, y - height);
  b.stroke('#647acc', 3, x, y, x - dir * 3, y - 8, x, y - height + 9, bend, y - height);
  b.line('#bee7ff', x - 1, y - 12, x - 1, y - height + 9);
  const top = y - height;
  b.poly('#51416f', bend - 12, top + 1, bend - 7, top - 10, bend, top - 21, bend + 5, top - 11, bend + 14, top + 1);
  b.poly('#3676a4', bend - 11, top + 1, bend - 4, top - 12, bend, top - 19, bend + 6, top - 7, bend + 11, top);
  b.poly('#44bdc4', bend - 7, top - 3, bend - 5, top - 10, bend, top - 19, bend + 1, top - 10);
  b.line('#a3ffdb', bend - 5, top - 8, bend - 1, top - 16);
  b.oval('#a3f8d9', bend, top, 12, 4);
  b.oval('#286d8f', bend, top + 1, 10, 2);
  for (let i = -2; i <= 2; i++) {
    const ex = bend + 4 * i, ey = top + 7 + rand() * 5;
    b.line('#6175b4', ex, top + 1, ex, ey);
    b.oval('#4e93b2', ex, ey + 1, 2, 2);
    b.oval('#9af8e4', ex, ey, 1.5, 2);
    b.dot('#ecffcc', ex, ey - 1);
  }
}
function stump(b: Brush, rand: Random, p: string[], birch: boolean) {
  const shades = birch ? ['#543b50','#ac7d77','#d39b7c','#ffeab7'] : ['#513647','#77414a','#9f5940','#ce8551'];
  b.poly(shades[0], -19, 2, -11, -5, -10, -16, 10, -16, 12, -5, 19, 1, 10, -1, 7, 3, -3, 1, -8, 3);
  b.poly(shades[1], -16, 1, -10, -4, -9, -14, 8, -15, 11, -3, 15, 0, 6, -2, 4, 2, -2, -1, -6, 2);
  for (let i = 0; i < 9; i++) {
    const x = -9 + i * 2;
    b.line(shades[2 + Number(rand() > .73)], x, -15, x - 1, -2 - rand() * 5, 2);
  }
  b.oval(shades[0], 0, -15, 11, 5);
  b.oval(shades[3], -1, -16, 10, 4);
  b.oval('#a25c45', -1, -16, 7, 3);
  b.oval('#ffda8a', -1, -16, 5, 2);
  b.oval('#aa6a42', -1, -16, 2, 1);
  b.line('#58404a', 3, -15, 8, -13);
  crown(b, rand, -9, -5, 5, p, 1);
  if (birch) {
    b.box('#6d4251', 2, -9, 4, 1);
    b.box('#6d4251', -3, -6, 3, 1);
    for (const [x,y] of [[10,-10],[13,-7],[8,-4]]) {
      b.oval('#724155', x, y, 4, 2);
      b.oval('#ef805c', x, y - 1, 4, 1.5);
      b.line('#ffcc83', x - 1, y - 2, x + 2, y - 2);
    }
  }
}

// Feathered tiers, hanging tassels and exposed forks separate silhouettes in a crowd.
function spruce(b: Brush, rand: Random, p: string[], height: number, lean:number) {
  trunk(b, rand, 0, 0, 27);
  const levels = 5, root=b.ox;
  for (let i = 0; i < levels; i++) {
    // Heavy lower branches resist the breeze. The leader bends farthest.
    b.ox=root+Math.round(lean*i*.43);
    const wide = 23 - i * 4, base = -12 - i * (height / levels);
    const top = base - 24 + i;
    b.poly(p[0], -wide, base - 3, -3, top, 4, top, wide, base - 2, wide - 6, base - 1, wide - 7, base + 1,
      5, base, 0, base + 4, -8, base + .5, -wide + 3, base + 2, -wide + 6, base - 1);
    b.poly(p[2], -wide + 2, base - 4, 0, top - 4, wide - 2, base - 3, wide / 2, base - 4, 4, base, 1,
      base - 3, -6, base, -12 + i * 2, base - 3);
    b.poly(p[3], -wide + 3, base - 6, 0, top - 3, wide * .6, base - 6, 6 - i, base - 8,
      0, base - 5, -4, base - 2, -5, base - 8);
    b.poly(p[4], -wide + 4, base - 7, 0, top - 2, 2, top + 7, -5 + i, base - 6, -4, base - 11);
    for (let j = 0; j < wide * 1.7; j++) {
      const side = rand() > .5 ? -1 : 1;
      const dx = rand() * wide * .8;
      const a = top + (base - top) * (dx / wide);
      const y = a + (base - a) * rand() - 3;
      const len = 1 + Math.floor(rand() * 4);
      const light = side < 0 && y < base - 5;
      b.line(p[light ? rand() < .27 ? 5 : 4 : rand() < .33 ? 1 : 3], side * dx, y, side * (dx + len), y + len);
    }
  }
  b.stroke(p[5], 1, -5, -height - 7, -1, -height - 15, lean*.5, -height - 18);
  b.ox=root;
  grass(b, -10, 0, 0, rand, 0);
}
function willow(b: Brush, rand: Random, p: string[], lean:number) {
  trunk(b, rand, 0, 0, 26);
  b.stroke('#513747', 5, 2, -13, 15, -27, 18, -34);
  b.stroke('#93573d', 3, 1, -15, 13, -28, 17, -35);
  b.stroke('#684140', 5, -3, -19, -17, -27, -19, -39);
  const root=b.ox;
  b.ox+=lean;
  for (let i = 0; i < 6; i++) {
    const x = i * 10 - 24;
    crown(b, rand, x, -40 + Math.abs(x) * .3, 10 + rand() * 3, p, i % 2);
  }
  crown(b, rand, -5+lean, -46, 16, p, 1);
  crown(b, rand, 10+lean, -45, 13, p, 1);
  for (let i = 0; i < 27; i++) {
    if (rand() < .16) continue;
    const x = -31 + 2.35 * i;
    const start = -39 + Math.abs(x) * .28 + rand() * 7;
    const len = 12 + rand() * 13 - (Math.abs(x) < 11 ? 7 : 0) + Math.sin(i * .62) * 4;
    const light = i % 3 === 0 ? 4 : i % 3 === 1 ? 2 : 3;
    const sweep=lean*(.82+len*.052+Math.sin(i*1.63)*.29);
    b.stroke(p[1], 2, x, start + 3, x - 1+sweep*.38, start + len * .58, x + 1+sweep, start + len);
    for (let y = start; y < start + len - 1; y += 2) {
      const w = rand() > .5 ? 1 : 2;
      const xx=x+sweep*((y-start)/len)**1.6;
      b.box(p[light], xx - 1, y, w + 1, 3);
      b.dot(p[light + 1], xx - 2, y);
      b.dot(p[light - 1], xx + w - 1, y + 2);
    }
    if (i % 5 === 0) b.line('#f9b4aa', x+sweep, start + len - 1, x+sweep, start + len + 2, 2);
  }
  b.ox=root;
}
function orchard(b: Brush, rand: Random, p: string[], zone: Habitat, variant:number, lean:number) {
  const f=fruitFork(variant);
  trunk(b, rand, 0, 0, variant===2?29:22);
  const high = f.top + rand() * 3;
  const joint=variant===3?-7:variant===2?1:-2;
  b.stroke('#583342', 8, 1, -11, joint, -24, f.leader, high);
  b.stroke('#9a5b43', 5, 0, -11, joint-1, -24, f.leader-1, high);
  b.stroke('#583342', 5, -2, -16, f.left*.68, f.west*.68, f.left, f.west);
  b.stroke('#b37244', 2, -5, -18, f.left*.68, f.west*.68-2, f.left, f.west);
  b.stroke('#573442', 5, joint, -21, f.right*.46, -20, f.right, f.east);
  b.stroke('#885147', 2, joint+3, -22, f.right*.46, -22, f.right, f.east);
  if(variant===3) {
    b.oval('#55303a',-4,-15,3,4);
    b.line('#ca8447',-6,-11,-3,-10,2);
  }
  b.ox+=lean;
  crown(b, rand, f.left, f.west, f.width, p, 1);
  crown(b, rand, f.right, f.east, f.width, p, 0);
  if(variant===2)crown(b,rand,-6+lean,high+14,13,p,0);
  crown(b, rand, (variant===3?0:10)+lean, high+6, variant===2?10:12, p, 1);
  crown(b, rand, f.leader+lean, high, variant===2?12:14, p, 2);
  const fruitTone = zone === 2 ? '#ffe791' : '#ff6f69';
  const pairs=[[f.left-4,f.west+2],[f.right+4,f.east+4],[f.leader+lean,high+6]];
  if(variant!==2)pairs.push([f.left+6,f.west+5],[f.right-5,f.east]);
  if(variant!==3)pairs.push([9+lean,high+11]);
  for (const [x, y] of pairs) {
    b.line('#493445', x, y - 4, x, y + 1);
    b.oval('#932c49', x, y + 2, 3, 3);
    b.oval(fruitTone, x, y + 1, 2, 2);
    b.dot('#fff0c0', x - 1, y);
  }
  b.ox-=lean;
}
export function canopy(type: Prop['type'], zone: Habitat, variant: number, winter = false, lean = 0) {
  const b = new Brush(92, 94, 46, 87);
  const rand = random(619 + variant * 7045 + zone * 371);
  const palette = zone===2 && type==='tree' ? orchardTones[variant]
    : zone===2 && type==='shrub' ? bracken : woods[zone];
  if (type === 'tree' && (variant === 1 || (zone === 0 && variant === 3))) {
    const needles = zone === 0 ? ['#174444', '#216050', '#287958', '#389653', '#63b64e', '#96cf68'] : palette;
    spruce(b, rand, needles, variant === 1 ? 49 : 43, lean);
  } else if (type === 'tree' && ((zone === 1 && variant === 3) || variant === 4)) {
    willow(b, rand, palette, lean);
  } else if (type === 'tree' && fruitTree(zone,variant)) {
    orchard(b, rand, palette, zone, variant, lean);
  } else if (type === 'tree') {
    const h = 22 + Math.round(rand() * 8);
    const w = 16 + Math.round(rand() * 5);
    trunk(b, rand, 0, 0, h + 5);
    b.stroke('#513747', 5, -2, -10, -13, -19, -15, -h - 9);
    b.stroke('#85433e', 3, -3, -11, -13, -20, -15, -h - 9);
    b.stroke('#553547', 5, 3, -14, 14, -23, 14, -h - 5);
    b.ox+=lean;
    crown(b, rand, -w + 5, -h, w * .81, palette, 0);
    crown(b, rand, w - 4, -h - 3, w * .91, palette, 0);
    crown(b, rand, -1, -h - 2, w * .76, palette, 1);
    crown(b, rand, w * .52+lean, -h - 13, w * .87, palette, 1);
    crown(b, rand, -w * .71+lean, -h - 14, w * .81, palette, 1);
    crown(b, rand, -3+lean, -h - 22+Math.abs(lean)*.5, w * .82, palette, 2);
    if (variant % 2 === 0) {
      flowers(b, rand, 8, -h, zone === 2 ? '#ffe47e' : '#ff9787');
      flowers(b, rand, -18, -h - 9, zone === 2 ? '#ffe47e' : '#ff9787');
    }
    b.ox-=lean;
    for (let i = 0; i < 4; i++) grass(b, -12 + i * 7, i % 2, zone, rand, 0);
  } else if (type === 'shrub' && (variant === 1 || variant === 3)) {
    fern(b, rand, -2, 1, palette, variant === 1 ? 13 : 18);
    if (variant === 3) {
      fern(b, rand, 5, 1, palette, 10);
      flowers(b, rand, -5, -3, zone === 2 ? '#ffeb72' : '#f9c0a0');
    }
  } else if (type === 'shrub') {
    crown(b, rand, -6, -5, 8, palette, 0);
    crown(b, rand, 7, -5, 7, palette, 1);
    crown(b, rand, 0, -10, 9, palette, 1);
    if (variant === 4) flowers(b, rand, -8, -6, '#ffb48c');
  } else if (type === 'stone') {
    stone(b, rand, 1, -1, 4 + variant);
    stone(b, rand, -7, 0, 3);
    grass(b, -10, 1, zone, rand, 0);
  } else if (type === 'log' && variant % 2 === 0) {
    stump(b, rand, palette, variant === 2);
    grass(b, 4, 2, zone, rand, 0);
    if (variant === 4) mushroom(b, 11, -1, 5, 7, palette);
  } else if (type === 'log') {
    b.poly('#573647', -18, -10, 12, -9, 15, -6, 12, 0, -16, -1, -20, -5);
    b.box('#935346', -17, -9, 30, 6);
    b.box('#b9724d', -17, -9, 28, 2);
    b.line('#623944', -14, -5, 10, -4);
    b.line('#573647', 2, -8, -3, -14, 4);
    b.line('#a36252', 1, -9, -4, -15, 2);
    b.oval('#573647', 13, -5, 5, 6);
    b.oval('#efa968', 13, -5, 4, 5);
    b.oval('#a45b4c', 13, -5, 2, 3);
    b.dot('#ffcc86', 14, -6);
    crown(b, rand, -10, -10, 5, palette, 1);
    grass(b, -14, 2, zone, rand, 0);
    grass(b, 6, 1, zone, rand, 0);
  } else if (type === 'fungus') {
    if (variant === 1 || variant === 4) {
      blossomBell(b, rand, 3, -1, variant === 1 ? 39 : 49, variant === 1 ? -1 : 1);
      if (variant === 4) blossomBell(b, rand, -10, 1, 25, -1);
      fern(b, rand, -5, 0, palette, 13);
      mushroom(b, 9, 0, 7, 10, palette);
    } else if (variant === 3) {
      trunk(b, rand, -2, 0, 33);
      mushroom(b, 3, -26, 18, 27, palette);
      mushroom(b, 13, -14, 11, 18, palette);
      mushroom(b, -8, -8, 15, 13, palette);
      fern(b, rand, 8, 2, palette, 11);
    } else {
      if (variant === 2) mushroom(b, -9, -4, 14, 28, palette);
      mushroom(b, 4, 0, variant === 2 ? 22 : 15, variant === 2 ? 38 : 24, palette);
      mushroom(b, 14, 0, 8, 12, palette);
      grass(b, -8, 2, zone, rand, 0);
    }
  } else if (type === 'reeds') {
    for (let i = 0; i < 11; i++) {
      const x = Math.floor(rand() * 17 - 8);
      const h = 6 + rand() * 9;
      const a = Math.floor(rand() * 8 - 4);
      b.line('#28695b', x, 0, x + a, -h, 2);
      b.line('#98d25f', x - 1, -1, x + a - 1, -h);
      if (i % 3 === 0) {
        b.line('#8b4c42', x + a, -h + 1, x + a + 1, -h - 3, 3);
        b.line('#e58a43', x + a, -h, x + a, -h - 3);
      }
    }
    b.line('#baffdb', -7, 1, 1, 1);
  } else {
    b.oval('#206873', 0, 1, 10, 5);
    b.oval('#258166', 0, -1, 10, 5);
    b.oval('#69b95b', -1, -2, 9, 4);
    b.line('#a9dd63', -7, -4, 2, -4);
    b.poly('#217f79', 1, -1, 9, 0, 6, 2);
    if (variant % 2 === 0) {
      b.oval('#ac4866', -2, -4, 4, 2);
      b.poly('#ff9cb1', -6, -8, -3, -6, -1, -9, 0, -6, 3, -7, 1, -4, -4, -4);
      b.line('#ffeb90', -3, -5, -1, -5);
    }
  }
  if (winter) snowCaps(b, type, variant);
  if (type !== 'lily' && type !== 'reeds') b.outline(winter ? '#354f76' : edges[zone]);
  return b.finish();
}
