import { band, halo, line, oval, poly, rect, R, star, type Ctx, type Point } from './ink.ts';
import { random } from './world.ts';
import { BACK_W, ORIGIN_X, ORIGIN_Y, pine } from './valley.ts';

function arcY(x: number, i: number) {
  return 38 + Math.sin(x*.025+i)*22 + Math.sin(x*.057-i*.42)*5 - i*28;
}

function veil(c: Ctx,x: number,y: number,len: number,v: number) {
  c.globalAlpha=v*.14;
  rect(c,'#6846a5',x,y-len*1.38,1,len*.88);
  c.globalAlpha=v*.20;
  rect(c,'#6395bd',x,y-len*.93,1,len*.56);
  c.globalAlpha=v*.36;
  rect(c,'#20beb2',x,y-len*.59,1,len*.59);
  c.globalAlpha=v*.39;
  rect(c,'#56efc2',x,y-len*.31,1,len*.31);
  c.globalAlpha=v*.61;
  rect(c,'#a3f4bf',x,y-len*.12,1,len*.12);
  c.globalAlpha=v*.77;
  rect(c,'#cfffb9',x,y,1,1);
}

function summit(c: Ctx,x: number,y: number,w: number,base: number,body: string,shadow: string,ice:string, rng:()=>number) {
  const shoulder=x+w*.48, notch=y+(base-y)*.41;
  const main: Point[]=[[x-w,base],[x-w*.55,notch+9],[x-w*.36,notch+14],[x,y],[x+w*.24,notch+7],[shoulder,notch-3],[x+w,base]];
  poly(c,body,main);
  poly(c,shadow,[[x,y],[x+w*.24,notch+7],[shoulder,notch-3],[x+w,base],[x-w*.16,base],[x+w*.13,notch+23],[x-w*.04,y+12]]);
  poly(c,ice,[[x,y],[x+w*.11,y+(base-y)*.22],[x,y+7],[x+w*.08,notch-4],[x-1,y+18],[x-w*.07,y+26],[x-w*.1,y+19],[x-w*.2,notch],[x-w*.25,notch+1],[x-w*.15,y+23],[x-w*.27,notch-2]]);
  line(c,ice,shoulder,notch-3,x+w*.24,notch+7);
  for(let i=0;i<34;i++){
    const len=rng()*.65,xx=x-w*.72*len,yy=y+(base-y)*len;
    const trail=rng()*7+1;
    c.globalAlpha=.12+rng()*.28;
    line(c,ice,xx,yy,xx-trail,yy+trail*1.6,1+rng());
    rect(c,shadow,x+len*w*.22,yy,2+rng()*3,1+rng()*4);
  }
  c.globalAlpha=1;
}

function keep(c: Ctx,x: number,y: number) {
  for(const [dx,dy,w] of [[-12,21,8],[10,18,6],[0,0,11],[-16,35,7],[17,38,7]]) {
    const xx=x+dx, yy=y+dy;
    rect(c,'#283154',xx-w/2,yy,w,157-yy);
    rect(c,'#364972',xx-w/2,yy,w/2,157-yy);
    const apex=yy-w*1.4;
    poly(c,'#35345c',[[xx-w*.8,yy+1],[xx,apex],[xx+w*.8,yy+1]]);
    line(c,'#9ed0d4',xx-w*.8,yy,xx,apex,1,1);
    rect(c,'#99bacf',xx-w*.7,yy-1,w*1.4);
    rect(c,'#182b4e',xx,apex-5,1,6);
    rect(c,'#ffa95c',xx+1,apex-5,3);
    for(let j=0;j<4;j++){
      rect(c,'#152441',xx-1,yy+4+j*7,3,4);
      rect(c,j%2?'#8ac9d5':'#ffc275',xx,yy+5+j*7,1,2);
    }
  }
  for(let i=0;i<18;i++) {
    const xx=x-28+i*3;
    rect(c,'#1b2e4a',xx,y+49+(i%3),4,45);
    rect(c,'#537a9b',xx,y+49+(i%3),3);
  }
}

export function northworks(c: Ctx) {
  const rng=random(863);
  band(c,ORIGIN_Y,190,[[0,'#0b0c2d'],[.41,'#151f46'],[.63,'#183657'],[.76,'#326281'],[.83,'#517294'],[1,'#9c9abb']]);
  for(let i=0;i<2100;i++) {
    const x=ORIGIN_X+rng()*BACK_W,y=ORIGIN_Y+rng()*282;
    c.globalAlpha=.24+rng()*.67;
    if(i%32===0)star(c,'#fff8c8',x,y,i%160===0?2:1);else rect(c,'#b6ebfa',x,y);
  }
  c.globalAlpha=1;
  c.globalCompositeOperation='lighter';
  for(let j=0;j<5;j++) {
    for(let x=ORIGIN_X;x<ORIGIN_X+BACK_W;x++) {
      const y=arcY(x,j),h=22+12*Math.sin(x*.14)+Math.sin(x*.06)*18+rng()*4;
      const value=(.44+.32*Math.sin(.032*x+.9*j)+rng()*.08)*(j===0?.84:.52);
      veil(c,x,y,Math.max(8,h+13),value);
    }
  }
  c.globalCompositeOperation='source-over';
  c.globalAlpha=1;
  halo(c,176,44,45,'#69c4ca',.37);
  oval(c,'#d5eec6',176,44,13);
  oval(c,'#34607c',172,40,12);
  for(let i=0;i<4;i++) rect(c,'#538698',161+i,52+i*2,7+i);
  for(let i=0;i<14;i++)summit(c,ORIGIN_X+i*68,72+rng()*24,43+rng()*27,145,'#617aa5','#42587f','#a9c3dc',rng);
  for(let i=0;i<9;i++)summit(c,ORIGIN_X+i*108,64+rng()*41,56+rng()*35,168,'#415f83','#2b4364','#81aec1',rng);
  band(c,84,144,[[0,'#9ccddd00'],[1,'#9ccddd70']]);
  keep(c,146,73);
  keep(c,390,82);
  for(let i=0;i<340;i++) {
    const x=ORIGIN_X+rng()*BACK_W,y=154-Math.sin(x*.064)*5;
    pine(c,x,y,9+rng()*21,'#213a55','#325173',rng);
  }
  band(c,142,217,[[0,'#1d304e'],[.33,'#336381'],[.65,'#21395a'],[1,'#141e37']]);
  for(let i=0;i<235;i++){
    const x=ORIGIN_X+rng()*BACK_W;
    if(x>112&&x<346)continue;
    const h=14+rng()*59;
    pine(c,x,170,h,'#162643','#325577',rng);
    for(let j=0;j<5;j++){
      const dx=(j+1)*h/30;
      const yy=170-h*.88+j*h*.17;
      line(c,'#507e99',x-dx,yy+1,x,yy-3);
      rect(c,'#6d9db0',x-dx,yy,dx);
    }
  }
}

export function snowfall(c: Ctx,t: number) {
  c.globalCompositeOperation='lighter';
  for(let i=0;i<162;i++){
    const x=R(i*3-35+Math.cos(i*.073+t*.36)*18);
    const y=arcY(x,0)+Math.sin(t*.9+x*.043)*4;
    const f=(.1+.08*Math.cos(i*.34+t*.42))*(.5+.5*Math.sin(i*.11+t*.79));
    veil(c,x,y,17+Math.sin(t+i*.3)*8,f);
  }
  c.globalCompositeOperation='source-over';
  c.globalAlpha=1;
  for(let i=0;i<245;i++){
    const p=i*83%311;
    const x=i*113%612-72+Math.sin((t+p)*.42)*7, y=(p+t*(4+i%7))%338-183;
    c.globalAlpha=.14+(i%5)*.09;
    rect(c,i%4===0?'#e9fff6':'#9fcee5',x,y,1+i%2);
  }
  c.globalAlpha=1;
}
