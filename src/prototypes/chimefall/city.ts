import { band, DARK, halo, line, oval, poly, rect, R, rope, star, type Ctx } from './ink.ts';
import { random } from './world.ts';
import { BACK_W, ORIGIN_X, ORIGIN_Y, cloud } from './valley.ts';

const DIAL_X=152,DIAL_Y=61;

function island(c: Ctx, x: number,y: number,w: number,h: number,seed: number,far: boolean) {
  const rng=random(seed), dark=far?'#3a4266':'#29223f', body=far?'#485273':'#463353';
  for(let j=0;j<Math.round(w*.45);j++) {
    const dx=(rng()-.5)*w*1.72;
    const height=(1-Math.abs(dx/w)*.7)*h*(.35+.84*rng());
    const xx=x+dx, yy=y-height, width=R(3+rng()*5);
    rect(c,body,xx-width*.5,yy,width,height);
    rect(c,dark,xx,yy,width*.5,height);
    if(j%2===0) {
      poly(c,dark,[[xx-width*.74,yy],[xx,yy-width*1.4],[xx+width*.79,yy]]);
      rect(c,dark,xx,yy-width*1.9,1,width);
    }
    for(let i=0;i<height/6;i++) {
      if(rng()>.61)continue;
      rect(c,far?'#797396':rng()>.23?'#dea16a':'#76b2cc',xx+width*.21,yy+3+i*5,1,2);
    }
  }
  for(let i=-w;i<=w;i++){
    const f=(1-Math.abs(i/w))**.57;
    const deep=(w*.52+rng()*6+Math.sin(i*.5)*5)*f;
    rect(c,dark,x+i,y,1,deep);
    rect(c,body,x+i,y+1,1,deep*(i<0?.64:.26));
    rect(c,far?'#6b6681':'#975866',x+i,y);
    if(i%5===0)rect(c,body,x+i,y+deep,1,3+rng()*7);
    if(i%13===0)rect(c,far?'#726487':'#ac635f',x+i,y+2,1,rng()*5);
  }
}

function tower(c: Ctx) {
  const x=DIAL_X, y=DIAL_Y;
  for(let side=-1;side<=1;side+=2) {
    const xx=x+11*side;
    rect(c,'#2e2644',xx-3,y-7,7,57);
    rect(c,'#504064',xx-3,y-7,3,56);
    rect(c,'#916075',xx-2,y-5,1,50);
    line(c,'#9c6470',xx,y-29,xx,y,1);
    poly(c,'#27213f',[[xx-6,y-10],[xx,y-26],[xx+6,y-10]]);
    line(c,'#bb826c',xx-6,y-10,xx,y-26);
    rect(c,'#fbc76c',xx,y-28);
    for(let i=0;i<4;i++)rect(c,'#ffd68c',xx-1,y+17+i*7,2,3);
  }
  rect(c,'#382950',x-7,y-20,15,63);
  rect(c,'#694562',x-7,y-19,4,60);
  poly(c,'#292242',[[x-10,y-18],[x,y-42],[x+10,y-18]]);
  line(c,'#c68372',x-10,y-18,x,y-42);
  rect(c,'#30233f',x,y-49,1,11);
  rect(c,'#f6ad55',x+1,y-48,6,3);
  rect(c,'#cf6a43',x+1,y-46,4);
  rect(c,'#efbd69',x-4,y-16,9,3);
  for(let i=0;i<4;i++)rect(c,'#8e605f',x-8,y+15+i*8,17,2);
  oval(c,'#18172e',x,y,16);
  oval(c,'#bf7862',x,y,15);
  oval(c,'#39223d',x,y,14);
  oval(c,'#eeae60',x,y,12);
  oval(c,'#ffd685',x,y,10);
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    line(c,'#743844',x+9*Math.cos(a),y-9*Math.sin(a),x+11*Math.cos(a),y-11*Math.sin(a));
    if(i%3===0)rect(c,'#ffd98a',x+14*Math.cos(a),y-14*Math.sin(a),2,2);
  }
  halo(c,x,y,27,'#ff9244',.22);
}

export function city(c: Ctx) {
  const rng=random(92);
  band(c,ORIGIN_Y,202,[[0,'#071029'],[.34,'#132251'],[.53,'#182960'],[.69,'#384d84'],[.77,'#655895'],[.89,'#c47798'],[1,'#ffa58a']]);
  for(let i=0;i<2500;i++) {
    const x=ORIGIN_X+rng()*BACK_W, y=ORIGIN_Y+rng()*281;
    c.globalAlpha=.16+rng()*.68;
    if(i%39===0)star(c,'#ffe3af',x,y,1);
    else rect(c,i%4?'#d8d9fe':'#efb6c6',x,y,1,1);
  }
  c.globalAlpha=1;
  for(let i=0;i<50;i++) {
    const x=ORIGIN_X+rng()*BACK_W, y=-141+rng()*271;
    c.globalAlpha=.21+rng()*.32;
    cloud(c,x,y,21+rng()*65,5+rng()*17,y<30?'#3a3e72':'#b7739e',rng);
  }
  c.globalAlpha=1;
  for(let i=0;i<8;i++) {
    island(c,-134+i*103,63+i%3*29,18+i%4*5,8+i%3*10,83*i,true);
    island(c,ORIGIN_X+i*119,-63+R(rng()*76),12+i%3*12,14+i%3*12,871*i,true);
  }
  band(c,67,127,[[0,'#b98dc500'],[1,'#bd85bd75']]);
  for(let i=0;i<26;i++){
    const x=ORIGIN_X+38*i,y=99+R(18*Math.sin(i*2));
    island(c,x,y,14+i%3*3,16+i%3*6,31*i,true);
  }
  for(let i=0;i<7;i++){
    const x=ORIGIN_X+125*i;
    if(Math.abs(x-DIAL_X)<86)continue;
    island(c,x,101,52,42,i*73,false);
  }
  island(c,151,111,43,26,201,false);
  tower(c);
  for(let i=0;i<5;i++) {
    const y=83+i*4;
    rope(c,i%2?'#534361':'#443450',[162,y],[302,y-13],26);
    rope(c,'#392949',[133,y+7],[50,y-17],12);
  }
  for(let i=0;i<18;i++){
    const x=167+i*7;
    const f=(x-162)/140;
    const y=83-f*13+f*(1-f)*104;
    rect(c,'#633e5b',x,y,1,17);
    if(i%2)rect(c,'#fdba7c',x,y+6,1,2);
  }
  band(c,98,176,[[0,'#34305800'],[.44,'#47355bb3'],[1,'#24345a']]);
  for(let x=-180;x<688;x+=8){
    const h=R(7+rng()*24);
    rect(c,'#232645',x,153-h,7+rng()*4,h+38);
    if(x%3===0)rect(c,'#715576',x+1,155-h,1,3);
    if(x%5===0)rect(c,'#a77972',x+3,157-h,2);
  }
}

function airship(c: Ctx, x: number, y: number) {
  poly(c,'#402e51',[[x-11,y-2],[x-22,y-9],[x-19,y+1],[x-22,y+7],[x-9,y+3]]);
  oval(c,'#2d294c',x,y,17,7);
  oval(c,'#a45267',x,y-1,15,6);
  oval(c,'#df8059',x+1,y-2,14,4);
  oval(c,'#f3af76',x+3,y-3,11,2);
  for(const dx of [-10,-3,5,11]) {
    rect(c,'#562e4e',x+dx,y-5,1,10);
    line(c,'#392949',x+dx,y+4,x+Math.sign(dx)*6,y+10);
  }
  rect(c,DARK,x-8,y+9,16,4);
  rect(c,'#fbae6f',x-6,y+10,12,1);
  rect(c,'#7f3851',x+11,y+1,4,3);
  halo(c,x+12,y+2,8,'#ffa052',.32);
}

export function timekeeper(c: Ctx,t: number) {
  const a=t*.21;
  line(c,'#3a2242',DIAL_X,DIAL_Y,DIAL_X+R(Math.cos(a)*8),DIAL_Y+R(Math.sin(a)*8));
  line(c,'#431c39',DIAL_X-1,DIAL_Y-1,DIAL_X+R(Math.cos(a/12-1.6)*4),DIAL_Y+R(Math.sin(a/12-1.6)*4),2,2);
  rect(c,'#8e374e',DIAL_X-1,DIAL_Y-1,3,3);
  airship(c,R((t*4.5+172)%580)-72,31+R(Math.sin(t*.82)*2));
  for(let i=0;i<22;i++) {
    const p=(i*73%46/46+t*.012)%1;
    const x=19+i*113%405+R(Math.cos(t*.71+i)*3),y=132-p*239;
    c.globalAlpha=Math.sin(Math.PI*p)*.82;
    rect(c,'#ffbb65',x,y,2,3);
    rect(c,'#ffec94',x,y);
    halo(c,x,y,5,'#f5814f',.38);
  }
  c.globalAlpha=1;
}
