import { band, DARK, halo, line, oval, poly, rect, R, star, type Ctx } from './ink.ts';
import { random } from './world.ts';
import { BACK_W, ORIGIN_X, ORIGIN_Y, cloud, ridge } from './valley.ts';

function lighthouse(c: Ctx, x: number, y: number) {
  // Lantern room with cast-iron rail, a narrow tower and a wide granite foot.
  for (let i = 0; i < 65; i++) {
    const w = 4 + Math.floor((i / 65) ** 1.8 * 7);
    const red = Math.floor(i / 10) % 2;
    rect(c, '#392648', x - w - 1, y+i, w*2+3);
    rect(c, red ? '#ac4b53' : '#e5ad8a', x - w, y+i, w*2+1);
    rect(c, red ? '#773049' : '#a4706e', x, y+i, w+1);
    rect(c, red ? '#642e48' : '#75526b',x+w-1,y+i,2);
    rect(c, red ? '#ed7451' : '#f9d294',x-w,y+i);
    if (i % 10 === 9) rect(c,'#743a50',x-w-1,y+i,2*w+3);
    if (i % 5 === 0) rect(c,red ? '#873749' : '#d19375',x-(i%w),y+i,2);
  }
  for (const i of [6,24,43]) {
    rect(c,'#422843',x-2,y+i,3,6);
    rect(c,'#ffc05f',x-1,y+i+1,1,2);
  }
  for (let i=0;i<5;i++) rect(c,'#342440',x-5-i,y-i,11+i*2);
  rect(c,'#2d2544',x-10,y-6,21,3);
  rect(c,'#ce805e',x-10,y-6,21);
  rect(c,'#392a42',x-5,y-15,11,10);
  rect(c,'#ffba5d',x-4,y-14,9,8);
  rect(c,'#ffecae',x-3,y-14,5,7);
  for (const dx of [-3,3]) rect(c,'#97504f',x+dx,y-14,1,8);
  for (let i=-9;i<=9;i+=3) rect(c,'#382741',x+i,y-9,1,3);
  rect(c,'#35243e',x-9,y-10,19);
  poly(c,'#31243f',[[x-8,y-15],[x,y-23],[x+8,y-15],[x+6,y-13],[x-6,y-13]]);
  line(c,'#995251',x-6,y-16,x-1,y-21,2);
  rect(c,'#372642',x,y-26,1,5);
  rect(c,'#ffd393',x,y-26);
  rect(c,'#46334d',x-13,y+58,27,8);
  rect(c,'#875362',x-14,y+57,29);
}

function rock(c: Ctx, x: number, top: number, w: number, rng: () => number) {
  for (let i=-w;i<=w;i++) {
    const y = R(top + (i/w)**2 * (123-top) + Math.sin(i*.35)*2 + rng()*3);
    if(y>=125) continue;
    rect(c,'#26324d',x+i,y,1,125-y);
    if ((i + 50)%6 < 2) rect(c,'#37415e',x+i,y,1,122-y);
    rect(c,'#645070',x+i,y,1,1+rng()*3);
  }
}

function ship(c: Ctx, x: number, y: number, h: number, color: string) {
  const w = R(h*.45);
  rect(c,color,x,y-h,1,h);
  poly(c,color,[[x-w,y-3],[x+w,y-3],[x+w*.65,y],[x-w*.57,y]]);
  poly(c,'#f4ae74',[[x-1,y-h+2],[x-1,y-5],[x-w*.88,y-5]]);
  poly(c,'#ac656a',[[x+2,y-h+5],[x+w*.81,y-5],[x+2,y-6]]);
  rect(c,'#fed991',x,y-h,4,1);
}

export function harbour(c: Ctx) {
  const rng=random(510);
  band(c,ORIGIN_Y,158,[[0,'#071736'],[.46,'#132848'],[.63,'#283f62'],[.77,'#925676'],[.86,'#eb7860'],[.91,'#f5b160'],[1,'#efbea2']]);
  for(let i=0;i<1240;i++) {
    const x=ORIGIN_X+rng()*BACK_W,y=ORIGIN_Y+rng()*232;
    c.globalAlpha=.16+rng()*.59;
    if(i%32===0)star(c,'#fef6cc',x,y,1);else rect(c,'#f2d0ca',x,y);
  }
  c.globalAlpha=1;
  const sunX=193, sunY=88;
  halo(c,sunX,sunY,57,'#ffba6c',.52);
  oval(c,'#ffe39a',sunX,sunY,19);
  oval(c,'#fff2ba',sunX,sunY-2,17,15);
  for(let i=0;i<8;i++) rect(c,'#ffaa65',sunX-21,sunY+4+i*2,42);
  for(let i=0;i<45;i++) {
    const y=-124+rng()*212,x=ORIGIN_X+rng()*BACK_W,w=38+rng()*102,h=4+rng()*14;
    c.globalAlpha=.35+rng()*.37;
    cloud(c,x,y,w,h,y<26?'#2e4265':'#975266',rng);
    if(y>28) {
      rect(c,'#fa866a',x-w*.08,y+2,w*.86);
      rect(c,'#e4675a',x+w*.23,y+5,w*.56);
    }
  }
  c.globalAlpha=1;
  ridge(c,48,111,7,'#76475e','#905564');
  band(c,101,219,[[0,'#a8616b'],[.03,'#ad6a62'],[.13,'#6a4f6a'],[.28,'#2a405c'],[.55,'#193c51'],[1,'#16405b']]);
  for(let i=0;i<1236;i++){
    const y=101+rng()**1.3*69,x=ORIGIN_X+rng()*BACK_W;
    const hot=Math.abs(x-sunX)<(y-91)*.48+rng()*4;
    rect(c,hot?(rng()<.4?'#ffb260':'#f38a56'):(y<108?'#d07369':y<119?'#8b5a6c':'#395471'),x,y,2+rng()*12);
  }
  // Fairway markers, layered rocks and a distant string of houses.
  for(let i=0;i<10;i++){
    const x=ORIGIN_X+i*99, w=17+rng()*33;
    rock(c,x,101-rng()*6,w,rng);
    for(let j=0;j<8;j++){
      const dx=x+rng()*w-w*.5,dy=91+rng()*11;
      rect(c,'#4a3650',dx,dy,5+rng()*4,105-dy);
      rect(c,'#ffad6b',dx+1,dy+1);
    }
  }
  ship(c,67,111,26,'#46354e');
  ship(c,273,110,16,'#49384e');
  ship(c,324,109,29,'#493950');
  ship(c,393,119,38,'#3b3553');
  for(let i=0;i<8;i++) rock(c,-175+103*i,109,19+rng()*23,rng);
  rock(c,149,95,34,rng);
  lighthouse(c,148,38);
  rect(c,'#3b2944',156,89,19,17);
  poly(c,'#412643',[[155,90],[165,82],[177,91]]);
  for(let i=0;i<3;i++) rect(c,'#ffb95a',158+i*5,93,2,3);
  band(c,85,144,[[0,'#e79b7c00'],[.5,'#bf738622'],[1,'#24214444']]);
  for(let i=0;i<24;i++){
    const x=ORIGIN_X+i*39;
    if(x>85&&x<345)continue;
    rect(c,'#231f39',x,116,4,58);
    line(c,'#302a45',x+1,118,x+41,118,2);
    line(c,'#302a45',x+1,121,x+18,138,2);
    line(c,'#302a45',x+38,121,x+19,138,2);
  }
  for(let i=0;i<128;i++){
    const x=ORIGIN_X+rng()*BACK_W;
    if(x>127&&x<320)continue;
    const y=124-rng()*18,w=3+rng()*11;
    rect(c,'#1c223d',x,y,w,176-y);
    poly(c,'#2c2b46',[[x-2,y+1],[x+w*.5,y-5],[x+w+2,y+1]]);
    if(i%4===0)rect(c,'#ffb568',x+2,y+2,2,3);
  }
}

export function sweepBeacon(c: Ctx,t: number) {
  const phase=t*Math.PI*2/7.5;
  const dx=R(Math.cos(phase)*174),dy=R(Math.sin(phase)*10);
  c.globalAlpha=.18;
  poly(c,'#ffe7ad',[[148,26],[148+dx,16+dy],[148+dx,37+dy],[148,29]]);
  c.globalAlpha=1;
  const direct=Math.max(0, Math.sin(phase))**21;
  halo(c,148,27,25+19*direct,'#ffd06c',.44+direct*.36);
  star(c,'#ffffcc',148,27,2+R(3*direct));
  for(let i=0;i<42;i++){
    const x=173+(i*63+t*9)%156,y=102+i*43%39;
    c.globalAlpha=.29+Math.sin(t*3+i)*.18;
    rect(c, x<215?'#ffd075':'#72a1ad',x,y,2+i%7);
  }
  c.globalAlpha=1;
  const x=(t*5+220)%600-65;
  ship(c,x,118+R(Math.sin(t*1.65)*.74),21,DARK);
}
