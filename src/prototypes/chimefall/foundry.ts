import { DARK, SHADOW, R, halo, line, oval, poly, rect, rope, star, surface, type Ctx } from './ink.ts';
import { HEARTH, FLOOR, random, type Foundry } from './world.ts';
import { crane } from './bronze.ts';
import { blossom } from './gorge.ts';
import { ORIGIN_Y } from './valley.ts';

// The crane's camera can show 1,460 world pixels at very wide aspect ratios.
export const GROUND_X=-545;
const GROUND_W=1504;

function masonry(c: Ctx, x: number, y: number, w: number, h: number, seed: number) {
  const rng = random(seed);
  rect(c, DARK, x - 1, y - 1, w + 2, h + 1);
  for (let j = 0; j < h; j += 5) {
    let i = 0;
    while (i < w) {
      const n = Math.min(5 + Math.floor(rng() * 9), w - i);
      const body = rng() < .4 ? '#332937' : '#3d3243';
      rect(c, body, x + i, y + j, n - 1, 4);
      rect(c, rng() < .4 ? '#524555' : '#4b3c49', x + i + 1, y + j, n - 2, 1);
      rect(c, '#23243a', x + i, y + j + 3, n - 1);
      if (rng() < .4) rect(c, '#242439', x + i, y + j, 1, 2);
      i += n;
    }
  }
}

function pipe(c: Ctx, a: number, b: number, len: number, horizontal = false) {
  c.save();
  c.translate(a, b);
  if (horizontal) c.transform(0,1,1,0,0,0);
  rect(c, DARK, -1, -1, 9, len + 2);
  rect(c, '#723643', 0, 0, 7, len);
  rect(c, '#b65c40', 1, 0, 4, len);
  rect(c, '#df8a4a', 2, 0, 1, len);
  for (let i = 0; i < len - 2; i += 14) {
    rect(c, DARK, -1, i, 10, 4);
    rect(c, '#476067', 0, i, 8, 2);
    rect(c, '#9d9b7c', 1, i, 3);
  }
  c.restore();
}

function roof(c: Ctx, x: number, y: number, w: number, rise: number) {
  poly(c, DARK, [[x - w,y],[x,y - rise - 2],[x + w,y],[x + w - 3,y + 4],[x - w + 3,y + 4]]);
  for (let j = 1; j <= rise; j++) {
    const dx = R((j / rise) ** 1.27 * (w - 1));
    rect(c, j % 4 === 1 ? '#132334' : '#235361', x - dx, y - rise + j, 2 * dx + 1);
    rect(c, j % 4 === 1 ? '#1b3849' : '#35716f', x - dx, y - rise + j, dx);
    if (j % 4 === 0) rect(c, '#5d8980', x - dx, y - rise + j, dx - 1);
  }
  for (let i = -4; i <= 4; i++) line(c, '#16344b', x + i * 2, y - rise + 4, x + i * w / 5, y);
  for (const side of [-1,1]) {
    line(c, DARK, x + side * w * .65, y + 1, x + side * w, y - 3, 1, 3);
    line(c, '#ba7751', x + side * w * .65, y + 1, x + side * w, y - 3);
    rect(c, '#f2b671', x + side * w, y - 4, 1, 2);
  }
  rect(c, '#1b1c33', x - w + 3, y + 2, w * 2 - 5, 2);
  rect(c, '#ad6444', x - w + 4, y + 2, w * 2 - 7);
}

function windowPane(c: Ctx, x: number, y: number, n: number) {
  rect(c, DARK, x - 2, y - 2, n * 4 + 3, 13);
  for (let i = 0; i < n; i++) {
    rect(c, '#c65335', x + i * 4, y, 3, 8);
    rect(c, '#f39744', x + i * 4, y + 1, 2, 6);
    rect(c, '#f7cc64', x + i * 4, y + 1, 1, 4);
  }
  rect(c, '#59303e', x - 1, y + 4, n * 4 + 1);
  rect(c, '#a36049', x - 3, y + 9, n * 4 + 5);
  halo(c, x + n * 2, y + 4, 16, '#ed6129', .17);
}

function mill(c: Ctx) {
  masonry(c, 34, 137, 96, 40, 19);
  masonry(c, 59, 100, 59, 61, 192);
  masonry(c, 68, 85, 37, 20, 39);
  masonry(c, 75, 61, 15, 35, 67);
  for (const y of [61,66,77,88]) {
    rect(c, DARK, 72, y - 1, 21, 6);
    rect(c, '#4f4f5d', 73, y, 19, 3);
    rect(c, '#795551', 73, y, 5);
    rect(c, '#d88851', 75, y, 10);
    rect(c, '#212338', 85, y + 1, 6);
  }
  rect(c, '#db6833', 76, 59, 13, 1);
  pipe(c, 58, 73, 85);
  pipe(c, 97, 84, 57);
  rect(c, DARK, 56, 71, 11, 5);
  rect(c, '#998076', 57, 71, 9, 1);
  roof(c, 86, 101, 34, 13);
  roof(c, 71, 135, 41, 15);
  windowPane(c, 73, 108, 4);
  windowPane(c, 95, 108, 3);
  windowPane(c, 60, 143, 5);
  pipe(c, 37, 158, 58, true);
  pipe(c, 45, 131, 31);
  pipe(c, 38, 132, 33, true);
  oval(c, DARK, 45, 135, 6);
  oval(c, '#ac633f', 45, 134, 4);
  oval(c, '#f8a548', 44, 133, 2);
  // Hot arch, the lip of the furnace overlaps a dark apron where the porters turn.
  oval(c, DARK, 120, 143, 18, 17);
  oval(c, '#65505a', 120, 143, 16);
  rect(c, '#453748', 104, 143, 33, 19);
  for (let i = 0; i <= 12; i++) {
    const a = i * Math.PI / 12;
    line(c, '#271d33', 120 + 11 * Math.cos(a), 143 - 11 * Math.sin(a), 120 + 17 * Math.cos(a), 143 - 17 * Math.sin(a));
  }
  oval(c, '#261632', 120, 144, 12);
  rect(c, '#261632', 108, 144, 25, 18);
  oval(c, '#862c2f', 120, 145, 10);
  rect(c, '#862c2f', 110, 145, 21, 16);
  oval(c, '#dc4327', 120, 146, 9);
  rect(c, '#dc4327', 111, 146, 19, 15);
  for (const x of [102,133]) {
    rect(c, DARK, x, 141, 6, 20);
    rect(c, '#684754', x + 1, 141, 4, 20);
    for (const y of [142,151,158]) {
      rect(c, DARK, x - 1, y, 8, 4);
      rect(c, '#6f6570', x, y, 6, 2);
      rect(c, '#dd8750', x + 1, y, 3);
    }
  }
  for (let x = 110; x < 131; x += 5) rect(c, '#4e2337', x, 140, 1, 20);
  rect(c, '#371a31', 110, 141, 21);
  rect(c, '#e48538', 110, 161, 22);
  oval(c, DARK, 120, 127, 5);
  oval(c, '#a24d3e', 120, 126, 4);
  oval(c, '#ffc45a', 120, 126, 2);
  rect(c, DARK, 118, 126, 5);
  halo(c, 120, 154, 26, '#ff662a', .25);
}

function bridge(c: Ctx) {
  // A chain truss carries both the timber deck and the guide rail underneath it.
  for (let x = 108; x < 336; x += 26) {
    rect(c, DARK, x, 167, 5, 19);
    line(c, DARK, x, 167, x + 11, 182, 4, 3);
    line(c, DARK, x + 13, 182, x + 25, 167, 4, 3);
    line(c, '#413044', x + 1, 168, x + 13, 183, 2, 1);
    line(c, '#6f464d', x + 13, 182, x + 25, 168, 2, 1);
    rect(c, '#372a3c', x + 1, 168, 2, 15);
    rect(c, '#9c6050', x + 2, 171);
  }
  rect(c, DARK, 94, 184, 254, 4);
  rect(c, '#43354b', 97, 184, 250);
  for (let x = 112; x < 310; x += 52) {
    rope(c, DARK, [x,187],[x+52,187], 11);
    rope(c, '#382c43', [x,188],[x+52,188], 11);
  }
  rect(c, DARK, GROUND_X, FLOOR, GROUND_W, 8);
  rect(c, '#865455', GROUND_X, FLOOR, GROUND_W, 2);
  rect(c, '#473040', GROUND_X, FLOOR + 2, GROUND_W, 4);
  const rng = random(9901);
  for (let k = 0; k < 169; k++) {
    const i = k < 130 ? k : 129 - k;
    const x = -200 + 9 * i;
    rect(c, '#e4975a', x, FLOOR, 5 + rng() * 3);
    rect(c, '#34253a', x, FLOOR + 1, 1, 5);
    rect(c, '#5d3f48', x + 2, FLOOR + 2, rng() * 4 + 1);
    if (i % 3) continue;
    rect(c, DARK, x - 1, FLOOR + 2, 7, 9);
    rect(c, '#2f3f55', x, FLOOR + 2, 5, 7);
    rect(c, '#548181', x + 1, FLOOR + 3, 2, 2);
    rect(c, '#ce8651', x + 1, FLOOR + 3);
  }
  // Side parapets recede behind the walking line.
  for (let x = 146; x < 331; x += 19) {
    rect(c, '#202038', x, FLOOR - 13, 3, 13);
    rect(c, '#574761', x, FLOOR - 13, 1, 10);
    rect(c, '#7c615b', x - 1, FLOOR - 13, 5, 1);
    if (x < 315) rope(c, '#242339', [x + 1,FLOOR-10],[x + 20,FLOOR-10], 3);
  }
}

function ledges(c: Ctx) {
  const rng = random(3210);
  for (const [x, len] of [[-210,346],[318,305],[GROUND_X,335],[623,336]]) {
    masonry(c, x, 170, len, 18, x);
    for (let i = 0; i < len; i++) {
      const xx = x + i, y = 187 + Math.floor(rng() * 8);
      rect(c, '#161529', xx, y, 1, rng() * 57);
      if (rng() < .1) rect(c, '#20434c', xx, y - 3, 1, rng() * 15);
      if (rng() < .2) rect(c, '#356060', xx, 184, 1 + rng() * 3, 2);
      if ((xx > 36 && xx < 344) || rng() > .19) continue;
      blossom(c,xx,161,rng);
    }
  }
}

function signalTower(c: Ctx,x:number,y:number) {
  const base=FLOOR-y;
  for(let i=0;i<2;i++) {
    const s=i?1:-1;
    line(c,DARK,x+s*4,y+2,x+s*10,FLOOR,4,1);
    line(c,'#4c394a',x+s*4+1,y+2,x+s*10+1,FLOOR);
    line(c,'#211b30',x+s*10,FLOOR,x+s*30,FLOOR-34,2);
    line(c,DARK,x+s*30,FLOOR-34,x+s*30,FLOOR,3);
  }
  for(let i=0;i<4;i++) {
    const h=R(y+base*i/4), next=R(y+base*(i+1)/4);
    const half=4+i*1.5;
    line(c,'#201a30',x-half,h,x+half+3,next,3);
    line(c,'#473045',x+half+1,h,x-half,next,2);
    rect(c,DARK,x-half-1,h,half*2+5,3);
    rect(c,'#5e464d',x-half,h,half*2+3);
  }
  rect(c,DARK,x-11,y-2,24,5);
  rect(c,'#8e554e',x-10,y-1,22);
  rect(c,DARK,x-5,y-13,12,11);
  rect(c,'#ab5541',x-3,y-11,8,8);
  windowPane(c,x-3,y-11,2);
  roof(c,x+1,y-15,10,6);
}

function telegraph(c:Ctx,x:number,y:number) {
  rect(c,DARK,x-3,y-5,6,FLOOR-y+5);
  rect(c,'#4e3945',x-2,y-5,2,FLOOR-y+4);
  rect(c,'#281f34',x-8,y-2,16,4);
  rect(c,'#9b6e52',x-6,y-2,11,1);
}

export function workshop() {
  const c = surface(GROUND_W, 448);
  c.translate(-GROUND_X,-ORIGIN_Y);
  crane(c);
  bridge(c);
  ledges(c);
  mill(c);
  // The shipyard extends to a pair of lighted stations on the outer piers.
  signalTower(c,-205,65);
  signalTower(c,634,77);
  telegraph(c,-163,89);
  telegraph(c,-60,83);
  telegraph(c,490,102);
  telegraph(c,749,110);
  rope(c, '#21152c', [332,114],[490,102],20);
  rope(c, '#21152c', [490,102],[634,77],25);
  rope(c, '#21152c', [634,77],[749,110],19);
  rope(c, '#21152c', [749,110],[971,104],18);
  rope(c, '#21152c', [-556,88],[-205,65],37);
  rope(c, '#21152c', [-205,65],[-60,83], 18);
  rope(c, '#21152c', [-60,83],[55,111], 23);
  rope(c, '#271931', [105,87],[155,155], 20);
  rope(c, '#271931', [138,145],[155,155], 4);
  return c.canvas;
}

function wheel(c: Ctx, x: number, y: number, r: number, time: number, level=0) {
  oval(c, DARK, x, y, r + 2);
  oval(c, '#a25d49', x, y - 1, r);
  oval(c, '#271c30', x, y - 1, r - 2);
  for (let i = 0; i < 8; i++) {
    const a = time + i * Math.PI / 4, dx = Math.cos(a), dy = Math.sin(a);
    const plated=((i*3)%8)<level;
    line(c, plated?'#b56a45':'#754450', x, y, x + (r - 1) * dx, y + (r - 1) * dy, 2, 2);
    if(plated){
      line(c,'#e7a153',x+dx*4,y+dy*4,x+dx*(r-3),y+dy*(r-3));
      rect(c,'#fff095',x+dx*(r-2),y+dy*(r-2),2,2);
    }
    rect(c, '#412e42', x + dx * (r + 1) - 1, y + dy * (r + 1) - 1, 3, 3);
    rect(c, '#ea9051', x + dx * (r + 1), y + dy * (r + 1));
  }
  oval(c, DARK, x, y, 4);
  oval(c, '#bd6938', x, y - 1, 3);
  rect(c, '#ffce67', x - 1, y - 3, 2, 2);
  if(level>=9){
    oval(c,'#fac461',x,y,3);
    rect(c,'#fff3a7',x-1,y-2,2,3);
    halo(c,x,y,12,'#ffab34',.27);
  }
}

export function animateMill(c: Ctx, w: Foundry, t: number) {
  // Chimney vapour breaks up as it rises. Keep the background quiet over the bridge.
  for (let i = 0; i < 15; i++) {
    const f = (i / 15 + t * .24) % 1, x = 82 - f ** 1.5 * 29 + 3 * Math.sin(i + t * 2) * f;
    c.globalAlpha = .52 * (1 - f);
    oval(c, i % 2 ? '#8f7281' : '#4f435e', x, 57 - 54 * f, 5 + f * 12, 4 + f * 8);
  }
  c.globalAlpha = 1;
  for (let i = 0; i < 8; i++) {
    const f = (i / 8 + t * .48) % 1;
    rect(c, f < .52 ? '#ef9557' : '#a75750', 82 + Math.sin(i * 93 + t * 3) * 4 - f * f * 26, 58 - f * 39);
  }
  for (let i = 0; i < 18; i++) {
    const h = R(5 + 4 * Math.sin(i * .35) + 2.4 * Math.sin(i * 3.57 + t * 12) + 4 * w.heat);
    rect(c, '#fa732f', 111 + i, 160 - h, 1, h);
    rect(c, '#ffc553', 111 + i, 160 - h * .64, 1, h * .64);
    rect(c, '#ffec8a', 111 + i, 160 - h * .3, 1, h * .3);
  }
  halo(c, HEARTH - 8, FLOOR - 8, 31, '#ff6527', .24 + w.heat * .47 + Math.sin(t * 8) * .04);
  // The joints fill from the sill to the keystone. The last stone is the
  // player's signal to set off a peal from the furnace itself.
  const ready=w.canPeal;
  for(let i=0;i<5;i++){
    const a=(i+.5)*Math.PI/12;
    const lit=w.charge>=10+i*20;
    for(const side of [-1,1]){
      const x=119+side*14*Math.cos(a),y=142-14*Math.sin(a);
      rect(c,lit?'#e2762e':'#372b3f',x,y,3,3);
      if(lit)rect(c,ready?'#ffffbe':'#ffc34f',x,y,2,2);
    }
  }
  if(ready){
    const pulse=.5+.5*Math.cos(t*5);
    halo(c,120,126,20,'#ffad38',.36+.24*pulse);
    star(c,'#b54116',120,126,6);
    star(c,'#ffca47',120,126,5);
    star(c,'#fffbc9',120,126,3+pulse);
    rect(c,'#ffffee',119,125,3,3);
    for(const side of [-1,1]){
      const x=120+side*(7+pulse*2);
      rect(c,'#fed067',x,124,1,4);
      rect(c,'#fffada',x+side,125,1,2);
    }
  }
  // Surplus embers turn the upper moulding room white-hot. Each lit pane
  // represents a quarter of another base bonus, up to all four windows.
  if (w.pealExtra>0) {
    const panels=Math.min(4,Math.ceil(4*w.pealExtra/(w.pealBonus-w.pealExtra)));
    for(let i=0;i<panels;i++) {
      const x=73+4*i;
      rect(c,'#ffab39',x,108,3,8);
      rect(c,'#fffaa6',x,109,2,6);
      rect(c,'#cd6639',x,112,3);
    }
    halo(c,73+panels*2,112,8+panels*3,'#ff9744',.15+panels*.06+Math.sin(t*5)*.035);
  }
  if (w.levels.ram) wheel(c, 327, 126, 11, t * (1.3 + w.levels.ram * .23));
  if (w.levels.wheel) {
    const level=w.levels.wheel;
    const time=t*(.93+.081*level);
    wheel(c, 88, 145, 13, -time,level);
    wheel(c, 78, 160, 6, time*2);
    if(t&&w.arrival('wheel')<1)halo(c,88,145,23,'#ffb840',.68*(1-w.arrival('wheel')));
  }
  if (w.levels.flue) {
    pipe(c, 327, 136, 25);
    pipe(c, 307, 134, 19, true);
    oval(c, DARK, 307, 137, 3, 6);
    oval(c, '#cc4b27', 307, 137, 2, 3);
    rect(c, '#ffbf44', 306, 135, 1, 4);
    halo(c, 306, 137, 22, '#ff723d', w.blastClock * .75);
    // A rib for every pressure chamber. The hot edge drops to the bottom
    // each time a load shoots out and rises again as the pipe recharges.
    rect(c,DARK,310,141,18,9);
    rect(c,'#803739',311,142,16,7);
    const level=R(w.blastClock*5);
    for(let i=0;i<w.levels.flue;i++){
      const x=311+i*2;
      rect(c,'#351c36',x,142,2,7);
      rect(c,'#c67845',x,142,1,7);
      rect(c,'#ff9039',x,148-level,1,level+1);
      rect(c,'#ffe18b',x,148-level);
    }
    if(t&&w.arrival('flue')<1)halo(c,318,144,18,'#ff8745',.63*(1-w.arrival('flue')));
  }
  if (w.catchChance) {
    line(c, SHADOW, 97, 82, 137, 100, 3, 3);
    line(c, '#c4693f', 97, 82, 137, 100);
    oval(c, DARK, 139, 101, 8);
    oval(c, '#2d7185', 139, 101, 6);
    oval(c, '#123049', 139, 101, 4);
    rect(c, '#82f4d6', 137, 99, 5, 4);
    for(let i=0;i<w.levels.magnet;i++){
      const a=t*.57+(i*3%7)*Math.PI*2/7;
      const x=R(139+7*Math.cos(a)),y=R(101+7*Math.sin(a));
      rect(c,'#102536',x-1,y-1,4,4);
      rect(c,'#2f958f',x,y,2,2);
      rect(c,w.choices[3]===0?'#ffe494':'#92ffe4',x,y,2);
    }
    if(t&&w.arrival('magnet')<1)halo(c,139,101,20,'#63ffde',.7*(1-w.arrival('magnet')));
    halo(c, 139, 101, 21, '#35ceb8', .31 + w.magnetHeat * .47 + Math.sin(t * 4) * .12);
  }
}
