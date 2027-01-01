import { band, halo, line, oval, poly, rect, R, rope, type Ctx } from './ink.ts';
import { random } from './world.ts';
import { BACK_W, ORIGIN_X, ORIGIN_Y, cloud, ridge } from './valley.ts';

const vent = [151,67] as const;
const seams=new Map<number,{start:number,path:number[]}>();

function cone(c: Ctx, x: number, y: number, width: number, body: string, light: string, rng: () => number) {
  for(let i=-width;i<=width;i++) {
    const g=Math.abs(i)/width;
    const f=R(y+Math.max(0,g-.14)**.73*width*.63 + Math.sin(i*.56)*1.3 + rng()*1.7);
    rect(c,body,x+i,f,1,180-f);
    const h=1+(1-g)*rng()*8;
    rect(c,light,x+i,f,1,h);
    if(rng()>.79) line(c,light,x+i,f+5,x+i*1.4,f+24+h);
  }
  oval(c,'#ed5841',x,y+1,width*.14,2);
  rect(c,'#ffb966',x-width*.12,y,width*.24);
}

function lava(c: Ctx, startX: number, startY: number, seed: number, len: number, turn: number, rng: () => number) {
  let x=startX;
  const path:number[]=[];
  for(let j=0;j<len;j++) {
    path.push(R(x+.8));
    const dx=turn+.82*Math.sin(j*.39 + seed)+rng()*2-1;
    rect(c,'#7c3042',x-1,startY+j,6);
    rect(c,'#bb3f36',x,startY+j,4);
    rect(c,'#f56839',x+.5,startY+j,Math.max(1,2.6-1.7*j/len));
    if(j<len*.4&&rng()<.69)rect(c,'#ffb556',x+.55,startY+j);
    x+=dx;
  }
  seams.set(seed,{start:startY,path});
}

function pitHead(c: Ctx,x: number,y: number,h: number) {
  for(const j of [-1,1]){
    line(c,'#231c35',x+4*j,y,x+j*h*.29,y+h,3);
    line(c,'#4a243d',x+4*j,y,x+j*h*.29,y+h);
  }
  for(let i=0;i<h-9;i+=9) {
    const a=4+i*.23,b=4+(i+9)*.23;
    line(c,'#241931',x-a,y+i,x+b,y+i+9,2,2);
    line(c,'#241931',x+a,y+i,x-b,y+i+9,1,1);
    rect(c,'#4a2940',x-a,y+i,a*2);
  }
  rect(c,'#241a33',x-9,y-4,19,8);
  rect(c,'#714153',x-10,y-3,21);
  rect(c,'#ed8055',x-5,y-1,3,2);
  rect(c,'#ed8055',x+2,y-1,3,2);
  oval(c,'#301c35',x,y-9,5);
  oval(c,'#80405a',x,y-9,3);
  oval(c,'#2b1835',x,y-9,2);
}

export function basin(c: Ctx) {
  const rng=random(3721);
  band(c,ORIGIN_Y,164,[[0,'#100b23'],[.45,'#23132f'],[.56,'#391b3a'],[.73,'#813348'],[.84,'#d65c4a'],[1,'#f1a255']]);
  for(let i=0;i<850;i++){
    const x=ORIGIN_X+BACK_W*rng(),y=ORIGIN_Y+rng()*224;
    c.globalAlpha=.13+rng()*.32;
    rect(c,'#ffd4ac',x,y);
  }
  c.globalAlpha=1;
  const sunX=115,sunY=39;
  halo(c,sunX,sunY,54,'#ff703b',.54);
  oval(c,'#ef8a53',sunX,sunY,20);
  oval(c,'#ffde94',sunX,sunY,19);
  oval(c,'#4a203e',sunX-2,sunY-1,18);
  for(let i=0;i<35;i++){
    const x=ORIGIN_X+rng()*BACK_W, y=ORIGIN_Y+rng()*276;
    c.globalAlpha=.37+rng()*.33;
    cloud(c,x,y,rng()*135+25,9+rng()*16,'#45233e',rng);
    if (y>13)rect(c,'#db684c',x-24,y+4,rng()*64+16);
  }
  c.globalAlpha=1;
  ridge(c,73,105,23,'#7a3548','#b94f50');
  cone(c,313,79,102,'#633044','#943f4a',rng);
  cone(c,32,91,72,'#71354b','#a44d53',rng);
  band(c,66,153,[[0,'#f2704100'],[1,'#ec714c66']]);
  for(let i=0;i<23;i++) {
    const f=i/23,x=vent[0]+Math.sin(f*5+2)*f*26+f*f*74,y=vent[1]-f*119;
    c.globalAlpha=.73-f*.47;
    oval(c,i%5===3?'#653047':'#321a31',x,y,6+f*33,4+f*12);
    oval(c,'#6f2e45',x+f*18,y+2,4+f*18,3+f*6);
  }
  c.globalAlpha=1;
  cone(c,vent[0],vent[1],98,'#44203b','#702d3d',rng);
  for(const [a,b,n,len,turn] of [[142,69,5,48,-.85],[147,68,4,62,.24],[155,69,1,54,.78],[161,69,3,51,1.2]]) lava(c,a,b,n,len,turn,rng);
  halo(c,...vent,45,'#ff5b23',.65);
  halo(c,144,85,35,'#a53925',.25);
  ridge(c,18,128,9,'#321d38','#60334e');
  for(let x=ORIGIN_X;x<640;x+=6){
    const top=124+rng()*19;
    rect(c,'#3a2036',x,top,7,195-top);
    if(rng()>.5)rect(c,'#9e473c',x+2,top+2,1,3);
  }
  band(c,105,180,[[0,'#eb623c00'],[.57,'#b6423b44'],[1,'#271328aa']]);
  pitHead(c,47,71,98); pitHead(c,369,92,86);
  rope(c,'#381f35',[47,62],[-111,21],19);
  rope(c,'#321d36',[370,82],[519,48],18);
  for(let i=0;i<20;i++){
    const x=ORIGIN_X+BACK_W*rng(),y=99+rng()*48;
    if(x>117&&x<321)continue;
    rect(c,'#221c34',x,y,6,172-y);
    rect(c,'#372238',x-1,y+3,8,3);
    rect(c,'#f69444',x,y,6);
    halo(c,x+2,y,9,'#dd4728',.33);
  }
}

function balloon(c: Ctx,x: number,y: number) {
  line(c,'#382038',x-5,y+2,x-2,y+16);
  line(c,'#382038',x+5,y+2,x+2,y+16);
  oval(c,'#3b2137',x,y,7,8);
  oval(c,'#9c4043',x,y-1,5,7);
  oval(c,'#d96a43',x-1,y-1,2,7);
  rect(c,'#5a2736',x-6,y,13,2);
  rect(c,'#ffd071',x-4,y-4,3);
  poly(c,'#4c2438',[[x-3,y+14],[x+4,y+14],[x+2,y+18],[x-2,y+18]]);
  rect(c,'#f89a48',x-1,y+15,2);
  halo(c,x,y+12,7,'#ef612c',.43);
}

export function eruption(c: Ctx,t: number,wave=0) {
  const [x,y]=vent;
  const pulse=.5+Math.sin(t*.64)*.42;
  for(let i=0;i<56;i++){
    const age=(i*.3271+t*(.36+.25*(i%5)/5))%1;
    const h=7+(i*17%18)+13*pulse;
    const dx=(i*73%39-19)*age,dy=-4*age*(1-age)*h;
    rect(c,age<.27?'#ffe186':age<.63?'#f88541':'#da5338',x+dx,y+dy,1,age<.25?3:1);
  }
  halo(c,x,y,22+pulse*12,'#ff7c27',.29+pulse*.24);
  if(wave>0){
    // Reuse the baked cracks in the cone. Small moving gaps reveal the
    // dark crust between orange seams as the heat reaches the foothills.
    const leading=(1-wave)*92;
    for(const [id,{start,path}] of seams){
      for(let j=0;j<path.length;j++) {
        const d=leading-j;
        if(d<0 || d>23 || Math.sin(j*1.14+id)<-.47)continue;
        c.globalAlpha=(1-d/23)*.91;
        rect(c,d<6?'#fff29e':'#ffad45',path[j],start+j,j%4===0?2:1);
      }
    }
    c.globalAlpha=1;
    halo(c,x,y,35,'#ff8038',wave*.47);
  }
  for(let i=0;i<110;i++){
    const f=(t*(.014+i%5*.002)+i*.371)%1;
    c.globalAlpha=Math.sin(f*Math.PI)*.7;
    const xx=(i*137)%570-71+26*Math.sin(i+t*.45);
    rect(c,i%3===0?'#ff9849':'#ca5850',xx,151-f*271,1,i%4===0?2:1);
  }
  c.globalAlpha=1;
  for (let i=0;i<3;i++) balloon(c,(t*3.11+i*183)%552-47,46+i*13+R(Math.sin(t*.8+i)*3));
}
