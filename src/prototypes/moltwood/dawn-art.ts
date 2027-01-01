import { Brush, ink, paint } from './ink.ts';
import type { Atlas } from './ink.ts';
import type { Build } from './traits.ts';
import type { Game, Hero, Shot } from './game.ts';
import type { Point } from './world.ts';
import { clamp, sq, TAU } from './world.ts';
import { DIG_REACH, SNAP_AT } from './dawn.ts';

type Context = CanvasRenderingContext2D;
const {sin,cos,round}=Math;
const milk='#fffedd', moss='#287551', leaf='#7bc557', lime='#c7f568';
const violet='#913467', rose='#ec5b89', silk='#ffa6b4';
const deep='#284582', sea='#2ca6cd', ice='#85f7f0';

function crystal(b:Brush,x:number,y:number,w:number,h:number) {
  b.poly(deep,x,y-h,x+w,y,x,y+h,x-w,y);
  b.poly(sea,x,y-h+1,x+w-1,y,x,y+h-1,x-w+1,y);
  b.poly(ice,x,y-h+2,x+1,y,x-w+1,y);
  b.line(milk,x-1,y-h+2,x-w+2,y-1);
  b.line('#71c7fc',x+1,y+1,x+1,y+h-3);
}

function barb(b:Brush,x:number,y:number,s:number,large:boolean) {
  const reach=large?10:7, tip=x+s*reach;
  b.stroke(violet,5,x,y,tip-s*3,y-1,tip,y-6);
  b.stroke(rose,3,x,y-1,tip-s*3,y-2,tip,y-7);
  b.poly(violet,tip-s*4,y-3,tip+s*2,y-7,tip,y-12,tip-s*4,y-14,tip-s*1,y-8);
  b.stroke(silk,2,x+s*3,y-1,tip-s,y-5,tip,y-9,tip-s*2,y-12);
  b.line(milk,tip,y-9,tip-s*3,y-13);
  b.line(milk,tip-s*2,y-6,tip-s*6,y-8);
  if(large) {
    b.poly(violet,tip-s*7,y,tip-s*1,y-5,tip-s*9,y-10,tip-s*6,y-6);
    b.line(silk,tip-s*5,y-3,tip-s*8,y-8,2);
    b.box(milk,tip-s*4,y-4,2,2);
  }
}

function springLeaf(b:Brush,x:number,y:number,s:number,full:boolean) {
  b.stroke(moss,4,x,y,x+s*4,y+1,x+s*7,y-1,x+s*5,y-3);
  b.stroke(lime,2,x,y-1,x+s*4,y,x+s*6,y-2);
  b.oval('#ffd15b',x+s*4,y-3,2);
  b.dot(milk,x+s*3,y-4);
  if(!full)return;
  b.poly(moss,x+s*6,y-2,x+s*9,y-7,x+s*15,y-9,x+s*11,y-2,x+s*5,y+1);
  b.line(leaf,x+s*7,y-1,x+s*13,y-7,3);
  b.line(lime,x+s*7,y-3,x+s*13,y-8);
  b.stroke(moss,2,x+s*7,y,x+s*12,y-1,x+s*14,y-3);
  b.line(lime,x+s*8,y-1,x+s*12,y-2);
}

/** Mount the scales and heels beneath Rye's paws. Leave the eyes and
 * sprout clear when several late parts grow together. */
export function lateCoat(b:Brush,p:Build,y:number,step:number,rear:boolean,front:boolean,jump:boolean) {
  const spread=jump?2:0;
  if(p.scale) {
    const x=rear?-7:-10;
    crystal(b,x,y+1,4,6);
    crystal(b,x+5,y+4,4,5);
    if(p.scale===2) {
      crystal(b,x-5,y-2,4,7);
      crystal(b,x-3,y+4,4,5);
      crystal(b,x+1,y+6,3,5);
    }
    if(front || rear)crystal(b,9,y+1,4,6);
  }
  if(p.heel) {
    for(const side of [-1,1]) {
      const x=side*(5+spread)+(side<0?-step:step);
      springLeaf(b,x,Math.min(1,y+8+(side<0?step:-step)),side,p.heel===2);
    }
  }
  if(p.thread) {
    const f=front || rear?1:2;
    barb(b,6+f+spread,y+6+step*.5,1,p.thread===2);
    if(front || rear || p.thread===2)barb(b,-7-spread,y+6-step*.5,-1,false);
  }
}

export function snout(b:Brush,y:number,rank:number,pose:number,eat:boolean) {
  const lift=pose===1 || pose===6?-1:0;
  const mid=y+3+lift;
  if(rank===2) {
    for(const side of [-1,1]) {
      const x=4+side*6;
      b.oval('#b85341',x,y+4,4,3);
      b.oval('#f59755',x,y+3,4,2);
      b.line('#ffda85',x-1,y+2,x+1,y+2);
      b.line('#ffedab',x+side*3,y+3,x+side*6,y+2);
      b.dot(milk,x+side*5,y+5);
    }
  }
  b.oval('#853e4c',4,mid,rank===2?5:4,3);
  b.oval('#ff996b',4,mid,rank===2?4:3,2);
  b.line('#ffe798',3,mid-1,5,mid-1);
  b.line(ink,2,mid,2,mid+1);
  b.line(ink,6,mid,6,mid+1);
  if(eat)b.line('#f9677c',4,mid+3,5,mid+3);
}

export function dawnBadge(b:Brush,part:'thread'|'scale'|'heel'|'snout') {
  if(part==='thread') {
    for(const s of [-1,1])barb(b,-s,6,s,true);
    b.oval(milk,0,5,2);
    b.stroke(silk,1,-5,-3,0,-6,6,-5);
  } else if(part==='scale') {
    crystal(b,0,-2,6,10);crystal(b,-6,2,5,7);crystal(b,6,2,5,7);crystal(b,0,4,5,7);
  } else if(part==='heel') {
    springLeaf(b,-7,2,1,true);
    b.stroke(moss,4,-7,-4,-10,-1,-6,4,3,6,9,4);
    b.stroke(lime,2,-7,-4,-10,-1,-6,3,3,5,9,3);
    b.line(moss,-9,8,3,8,2);
    b.line(leaf,-6,10,0,10);
    b.dot(milk,-8,-7);
  } else {
    b.oval('#af583b',0,1,11,8);
    b.oval('#ffba64',0,0,10,7);
    b.oval('#b6484b',0,2,8,6);
    b.oval('#fa906d',0,1,7,4);
    for(const s of [-1,1])b.oval(ink,3*s,2,1,2);
    b.line('#ffe891',-3,-1,2,-1,2);
    for(const s of [-1,1])b.line(leaf,0,-5,s*6,-10,3);
  }
}

function mound() {
  const b=new Brush(40,34,20,27);
  b.oval('#734039',0,0,14,4);
  b.oval('#b26538',0,-3,12,5);
  b.oval('#d7914d',-1,-5,10,4);
  b.line('#ffcf7d',-8,-6,-4,-8,2);
  b.line('#774640',1,-6,8,-3);
  b.oval('#713f3f',-10,-2,2,1);
  b.oval('#9b5137',4,-3,2,1);
  b.line(moss,0,-8,0,-16,3);
  for(const s of [-1,1]){
    b.poly(moss,0,-10,3*s,-16,9*s,-18,7*s,-12);
    b.line(leaf,1*s,-11,8*s,-17,3);
    b.line(lime,1*s,-12,7*s,-17);
  }
  b.oval('#a64442',0,-10,4,4);
  b.oval('#e87b4d',0,-11,3,3);
  b.box('#ffea7c',-2,-13,3,2);
  b.outline(ink);
  return b.finish();
}

function line(c:Context,x:number,y:number,w:number,color:string) {
  c.fillStyle=color;
  c.fillRect(round(x-w/2),round(y-w/2),w,w);
}
function scent(c:Context,a:Atlas,h:Hero,p:Point,t:number) {
  const dist=Math.sqrt(sq(h,p));
  const r=DIG_REACH;
  for(let i=0;i<18;i++) {
    const theta=TAU*i/18+t*.4;
    const x=p.x+r*cos(theta),y=p.y+r*sin(theta);
    line(c,x,y,3,'#884639');line(c,x,y,2,'#ffd476');
  }
  paint(c,a.get('root store',mound),p.x,p.y,1,7);
  const count=Math.max(3,Math.floor(dist*.071));
  for(let i=0;i<count;i++){
    const f=(i+t*1.7)%count/count;
    const u=1-f;
    if(u*dist<20 || f*dist<20)continue;
    const x=p.x*u+h.x*f;
    const y=p.y*u+h.y*f-10-4*sin(i*2+t*4)-8*sin(Math.PI*f);
    line(c,x,y,4,'#ad5349');
    line(c,x,y,2,'#ffde66');
  }
  const float=(t*11)%13;
  line(c,p.x-1,p.y-20-float,3,'#ffe37c');
  line(c,p.x+4,p.y-24-float,2,milk);
}
function cord(c:Context,h:Hero,p:Point,t:number,left:number) {
  const dx=p.x-h.x,dy=p.y-h.y;
  const d=Math.hypot(dx,dy),loose=clamp(1-d/SNAP_AT);
  const steps=Math.ceil(d/1.3);
  c.globalAlpha=clamp(left*2);
  for(let i=0;i<steps;i++){
    const f=i/steps;
    const x=h.x+dx*f;
    const y=h.y+dy*f-8+sin(Math.PI*f)*loose*(18+2*cos(t*5));
    line(c,x,y,3,'#66324e');
    line(c,x,y,1,loose<.24?milk:silk);
    if((i+Math.floor(t*31))%13===0){
      line(c,x,y,4,rose);line(c,x,y,2,milk);
    }
  }
  for(const s of [-1,1]){
    line(c,p.x+9*s,p.y-7,5,violet);
    line(c,p.x+9*s,p.y-8,3,silk);
  }
  c.globalAlpha=1;
}

export function dawnGround(c:Context,a:Atlas,g:Game,t:number) {
  const d=g.dawn,h=g.hero;
  if(d.scent && h.parts.snout)scent(c,a,h,d.scent,t);
  if(d.thread && d.thread.hp>0)cord(c,h,d.thread,t,d.slack);
  if(d.knot) {
    const k=d.knot;
    cord(c,h,k,t,d.slack);
    const knot=a.get('silk bobbin',()=>{
      const b=new Brush(26,24,13,19);
      b.oval(violet,0,-6,8,7);
      for(let i=0;i<5;i++) {
        b.line(i%2?silk:rose,-6,-7+i*2,6,-11+i*2,2);
      }
      b.line(milk,-4,-7,4,-10);
      b.stroke('#d47f40',3,0,-6,0,0);
      b.outline(ink);return b.finish();
    });
    c.globalAlpha=clamp(d.slack*2);
    paint(c,knot,k.x,k.y,1,5);
    c.globalAlpha=1;
  }
}
function facet(a:Atlas) {
  return a.get('orbit gem',()=>{
    const b=new Brush(18,22,9,11);
    crystal(b,0,0,6,9);
    b.line('#fcf1e4',0,-6,0,6);
    b.dot(milk,3,0);
    b.outline(ink);
    return b.finish();
  });
}
export function castFacet(c:Context,a:Atlas,s:Shot) {
  for(let i=1;i<=3;i++)line(c,s.x-s.vx*i*.022,s.y-s.vy*i*.022,6-i,ice);
  paint(c,facet(a),s.x,s.y,1,11);
}
export function dawnOrbit(c:Context,a:Atlas,g:Game,t:number) {
  const d=g.dawn,h=g.hero;
  for(let i=0;i<d.darts;i++){
    const th=t*3.3+i*Math.PI;
    const x=h.x+30*cos(th),y=h.y-13+21*sin(th);
    for(let k=1;k<=4;k++){
      const before=th-k*.139;
      line(c,h.x+30*cos(before),h.y-13+21*sin(before),5-k,k<3?ice:sea);
    }
    paint(c,facet(a),x,y,1,11);
    line(c,x+3,y-5,3,milk);
  }
  if(h.parts.heel && d.coil>0) {
    const full=d.coil===1;
    const lift=full?sin(t*8)*2:0;
    const bright=full?milk:lime;
    const count=full?4:Math.floor(d.coil*4);
    for(const s of [-1,1]) {
      for(let i=0;i<count;i++) {
        const x=h.x+s*(10+i*3),y=h.y+2-i*i*.5+lift;
        line(c,x,y,4,moss);line(c,x,y-1,2,bright);
      }
      if(full){
        const x=h.x+s*20,y=h.y-7+lift;
        line(c,x,y,5,lime);line(c,x,y,3,milk);
      }
    }
  }
}


/** Broken threads draw back to both attachment points. The landing marks run
 * under every attack strip, so their flourish never covers a live warning. */
export function dawnMark(c:Context,p:Point,kind:string,left:number,quiet:boolean,end?:Point) {
  const age=quiet?.5:1-left;
  c.save();
  c.globalAlpha=clamp(left*2);
  if(kind==='tear' && end) {
    const mx=(end.x+p.x)*.5,my=(end.y+p.y)*.5-10;
    for(const tip of [end,p]) {
      for(let i=0;i<22;i++) {
        const f=i/21*(1-age)**2;
        const x=tip.x+(mx-tip.x)*f;
        const y=tip.y-9+(my-tip.y)*f+sin(i*.44)*4*age;
        line(c,x,y,3,violet);line(c,x,y,2,silk);
      }
    }
    for(let i=0;i<9;i++){
      const a=i*TAU/9, r=age*(i%2?15:24);
      line(c,mx+cos(a)*r,my+sin(a)*r,3,i%2?milk:rose);
    }
  } else if(kind==='dig') {
    for(let i=0;i<11;i++) {
      const a=i*TAU/11,r=10+age*(i%2?18:24);
      const x=p.x+cos(a)*r, y=p.y+sin(a)*r*.47-Math.sin(age*Math.PI)*(i%3?13:21);
      line(c,x,y,5,'#743748');
      line(c,x,y-1,3,i%3?'#d99444':lime);
    }
  } else {
    for(const s of [-1,1]) {
      const x=p.x+s*(10+13*age);
      const y=p.y+2-7*age;
      for(let i=0;i<5;i++) {
        line(c,x+i*s,y-i*2,4,moss);
        line(c,x+i*s,y-i*2-1,2,lime);
      }
      line(c,x+s*5,y-10,3,milk);
    }
  }
  c.restore();
}

