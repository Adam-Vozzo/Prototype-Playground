import { DARK, halo, line, oval, poly, R, rect, rope, type Ctx } from './ink.ts';
import { random, type Foundry } from './world.ts';

// The shaft below the foundry becomes a second landscape on a portrait screen.
function bank(c: Ctx, side: number, rng: () => number) {
  const edge = side === 1 ? 294 : 150;
  const ox = side * 366;
  for (let y = 181; y < 400; y++) {
    const h = y - 181;
    const f = h < 38 ? .84 * h : 32 - (h - 38) * .59;
    const inner = edge - side * (f + 13 * Math.sin(h * .054));
    const cut = R(inner + 4 * Math.sin(y * .14) + (rng() - .5) * 3);
    rect(c, '#15182f', cut, y, ox, 1);
    if (h > 43) rect(c, '#17213b', cut, y, side * 10, 1);
    rect(c, '#293852', cut, y, side * (1 + rng() * 3), 1);
    if (rng() < .35) rect(c, '#334861', cut + side * 4, y, side * (3 + rng() * 22), 1);
  }
  for (let i = 0; i < 165; i++) {
    const px = edge + side * (rng() * 165 - 5);
    const py = 183 + rng() * 197;
    const h = 7 + rng() * 62;
    const w = Math.max(3,R(rng() * 15));
    poly(c, i % 2 ? '#191a33' : '#13142c', [[px,py],[px + side * w,py + 3],[px + side * w * 1.2,py + h * .76],[px - side * 5,py + h]]);
    line(c, i % 3 ? '#202743' : '#293650',px,py,px - side * 3,py + h * .65);
    if (i % 5 === 0) {
      rect(c, '#2a514e', px - 1, py - 1, 4, 2);
      rect(c, '#303c4d', px + 2,py,1,h * .41);
    }
  }
  for (let i = 0; i < 5; i++) {
    const x = edge + side * (i * 5 + 3);
    const y = 185 + rng() * 7;
    const end = (side === 1 ? 243 : 247) + rng() * 3;
    rect(c, '#153655', x - 1, y, 4, end - y);
    rect(c, '#236078', x, y, 2, end - y);
    rect(c, '#458a96', x + 1, y, 1, end - y - 4);
    oval(c, '#2d647d', x, end, 5, 2);
  }
  // Overhanging stone, timber balcony, abandoned waystation.
  const x = edge + side * 64, y = 267;
  rect(c, DARK, x, y, side * 110, 15);
  rect(c, '#2e2940', x, y, side * 105, 3);
  line(c, '#342840',x,y,x + side * 52,y + 47,3);
  line(c, DARK,x + side * 5,y,x + side * 44,y + 62,4);
  for (let j = 0; j < 8; j++) {
    const xx = x + j * side * 14;
    rect(c, '#18132a', xx, y - 13, 3, 13);
    rect(c, '#514058', xx, y - 13, 2);
    rect(c, '#eb9a50', xx, y - 12, 1, 2);
    if (j !== 7) rope(c, '#413449', [xx,y-9],[xx + side * 14,y-9], 3);
  }
}

function spillway(c: Ctx, side: number, rng: () => number) {
  const px = side < 0 ? 138 : 306;
  const py = side < 0 ? 249 : 245;
  const out = px - side * 23;
  const bottom = side < 0 ? 313 : 322;
  // A stepped stone catch basin: water enters from the bridge above, then
  // spills over the narrow riverward lip rather than ending against the cliff.
  poly(c,'#11172c',[[px+side*35,py-5],[out,py-2],[out-side*3,py+7],[px+side*8,py+31],[px+side*30,py+47]]);
  for(let j=0;j<12;j++){
    const x=out+side*(3+j*4),y=py+1+R(rng()*4),h=R(8+rng()*24);
    rect(c,j%2?'#20243d':'#161d35',x,y,side*5,h);
    rect(c,'#30364f',x,y,side*3,h*.72);
    rect(c,'#313f53',x,y,side*5);
    if(j%3)rect(c,'#28655f',x,y,side*2,3);
  }
  oval(c,'#183144',px,py+1,24,5);
  oval(c,'#396783',px,py-1,24,3);
  oval(c,'#58979c',px,py-2,20,2);
  for (let i=0;i<24;i++){
    const x=R(px+(rng()-.5)*42),y=R(py-2+(rng()-.5)*4);
    rect(c,i%4?'#6897a5':'#9ac2ba',x,y,1+rng()*5);
  }
  for (let i=0;i<9;i++){
    const x=out+side*(i-3), y=py-2+R(rng()*3);
    const finish=bottom+R(2*Math.sin(i));
    rect(c,i%2?'#255874':'#17415b',x,y,1,finish-y);
    rect(c,i%3?'#4a8a9a':'#6bb7b9',x,y,1,5+rng()*23);
    if(i%2)rect(c,'#3e7786',x,y+22+rng()*12,1,13);
  }
  oval(c,'#1c3a54',out,bottom,15,5);
  oval(c,'#306979',out,bottom,11,3);
  oval(c,'#65a2a4',out,bottom-1,8,2);
  for(let j=0;j<16;j++) {
    const y=bottom+R(rng()*18);
    rect(c,j%2?'#3a7184':'#335475',out+(rng()-.5)*28-3,y,3+rng()*9);
  }
}

export function ravine(c: Ctx) {
  const rng = random(89019);
  for (const s of [-1,1]) bank(c, s, rng);
  const x = 222;
  for (let y = 221; y <= 405; y++) {
    const h = y - 221;
    const w = R(29 + h * .53 + 12 * Math.sin(h * .066) + 5 * Math.sin(h * .12));
    const shift = R(8 * Math.sin(h * .041 + .6));
    c.globalAlpha = .95 - .54 * Math.min(1,h / 182);
    const water = h < 9 ? '#436b81' : h < 34 ? '#2a5268' : h < 83 ? '#1a3853' : '#142341';
    rect(c, water, x + shift - w, y, w * 2);
    if (rng() < .83) rect(c, '#416273', x + shift + rng() * w * 1.7 - w * .83, y, 3 + rng() * 9);
  }
  c.globalAlpha = 1;
  for (let i = 0; i < 5; i++) {
    const xx = 185 + rng() * 84, yy = 299 + rng() * 69;
    const w = 3 + rng() * 15;
    oval(c, '#152039', xx, yy, w, 3);
    rect(c, '#31485e', xx - w, yy, 2 * w);
  }
  for(const side of [-1,1]) spillway(c,side,rng);
  // A lower gondola cable guides the eye back into the valley.
  rope(c, '#110f25', [70,246], [346,224], 40);
  rope(c, '#151427', [70,250], [346,228], 40);
}

function skiff(c: Ctx, x: number, y: number, t: number) {
  poly(c, DARK, [[x - 12,y - 4],[x - 3,y - 2],[x + 11,y - 4],[x + 6,y + 1],[x - 8,y + 1]]);
  rect(c, '#92564c', x - 9,y-2,18);
  rect(c, '#efac5a',x-8,y-2,9);
  const swing=Math.sin(t*1.9);
  line(c,'#bb8a65',x-2,y-4,x+4+8*swing,y+3);
  rect(c,'#c5986b',x+4+8*swing,y+3,2);
  if(swing<0)rect(c,'#537287',x+2+8*swing,y+4,6);
  line(c,DARK,x-4,y-3,x-6,y-12);
  line(c,'#553646',x-5,y-11,x+3,y-9);
  rect(c, '#c06639', x+1, y-9, 3,4);
  rect(c, '#ffe67e', x+1, y-8, 2,2);
  halo(c,x+2,y-8,19,'#ff812f',.45);
}

export function waters(c: Ctx, t: number, w: Foundry, bottom: number) {
  if (bottom < 194) return;
  for (let i = 0; i < 34; i++) {
    const x = i < 17 ? 149 - i * 23 % 26 : 295 + i * 23 % 26;
    const y = 189 + (i * 41 + t * 63) % 51;
    rect(c, i % 2 ? '#476e89' : '#346072', x, y, 1, 1 + i % 5);
  }
  if (bottom < 226) return;
  for (let i = 0; i < 45; i++) {
    const shift = (i * 17 + t * 5) % 40;
    rect(c, '#40677d', 195 + shift, 222 + i * 52 % 36, 1 + i % 5);
  }
  const glint = w.heat * .3 + w.shower * .36 + w.wave * .45;
  if (glint > .01) {
    for (let i = 0; i < 29; i++) {
      const x = 223 + Math.cos(i * 2 + t * 2) * (4 + i * .2);
      c.globalAlpha = glint * (.44 + Math.sin(t + i * .3) * .26);
      rect(c, '#ffaa5f', x - 4, 220 + i * 1.7, 4 + i % 8);
    }
    c.globalAlpha = 1;
  }
  if (bottom < 240) return;
  for (const side of [-1,1]) {
    const px = side<0?138:306, py = side<0?249:245;
    const out = px-side*23, foot=side<0?313:322;
    for(let i=0;i<17;i++) {
      const u=(t*1.28+i*.313)%1;
      const xx=out+(i*5%8)-3;
      const yy=py+(foot-py-6)*u**1.43;
      rect(c,i%3?'#397689':'#538998',xx,yy,1,1+R(5*u));
      const phase=(t*1.54+i*.511)%1;
      const seed=Math.sin(i*1.739);
      const h=(1-phase)*phase*24;
      const x=(i%2?out:px)+seed*(phase*7+(i%2?3:13));
      const y=(i%2?foot:py)-2-h;
      rect(c,i%3?'#6a9ca5':'#b3cabe',x,y);
      if(i%4===1) {
        c.globalAlpha=.64*(1-phase);
        oval(c,'#51899a',x,y+1,2+phase*4,2);
        c.globalAlpha=1;
      }
    }
    for(let j=0;j<4;j++) {
      const u=(t*.64+j*.25)%1;
      c.globalAlpha=(1-u)*.64;
      rect(c,'#538da1',out-12*u-3,foot+2+u*8,6+24*u);
    }
    c.globalAlpha=1;
  }
  if (bottom < 258) return;
  const x = R(223 + Math.sin(t * .22) * 34), y = R(Math.min(320,Math.max(309,bottom-16)) + Math.sin(t * .8) * 1.6);
  if (bottom>=313) skiff(c, x, y, t);
  for (let i = 0; i < 15 && bottom>=313; i++) {
    c.globalAlpha = .48 * (1 - i / 15);
    rect(c, '#ec9e4b', x + Math.sin(i * .81 + t * 1.41) * i * .5 - 3, y + 2 + i * 2, 5 + i % 4);
  }
  c.globalAlpha = 1;
  const p = Math.sin(t * .13 + 1.1) * .42 + .5;
  const bx = R(70 + 276 * p), by = R(246 - 22 * p + p * (1 - p) * 160);
  rect(c, DARK, bx - 4, by - 2, 9, 6);
  rect(c, '#886156', bx - 3, by - 1, 7);
  for (const side of [-1,1]) line(c,DARK,bx,by+2,bx+side*5,by+11);
  rect(c,DARK,bx-7,by+10,15,9);
  rect(c,'#863e41',bx-6,by+11,13,5);
  for (let i=0;i<3;i++) rect(c,'#ffb356',bx-5+i*4,by+11,3,3);
  halo(c,bx,by+12,15,'#ff8b35',.31);
}

export function blossom(c: Ctx, x: number, y: number, rng: () => number) {
  const h = R(3 + rng() * 7);
  oval(c, '#172339', x, y - 2, 6, 3);
  for (let j = 0; j < 5; j++) {
    const xx = R(x - 6 + rng() * 12), yy = R(y - h * (.4 + rng() * .68));
    line(c, '#235058', x, y, xx, yy, 2, 1);
    line(c, '#4e8270', x, y - 1, xx, yy - 1);
    rect(c, '#2d5d5c',xx-1,yy,3,2);
    if (j % 2 === 0) rect(c, '#88a66c', xx,yy-2,2);
    if (j === 1 && h > 7) {
      rect(c,'#ba5545',xx-1,yy-3,3,3);
      rect(c,'#f28e59',xx,yy-4,2,2);
      rect(c,'#ffe081',xx,yy-2);
    }
  }
}
