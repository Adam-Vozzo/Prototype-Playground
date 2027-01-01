import type { Beast } from './game.ts';
import type { Sheet } from './ink.ts';
import { Brush, ink, paint } from './ink.ts';
import { clamp } from './world.ts';
import { THRUST } from './heron.ts';

const crest='#202443', navy='#263364', iris='#556ec0', wave='#738de3';
const ash='#b3c8ff', ice='#e4f3ff', milk='#fff9dc', yolk='#ffce53', mango='#ed7540';

function legs(b:Brush,step:number,low:number) {
  for(const side of [-1,1]){
    const sway=step*side,high=Math.max(0,sway)*.53;
    const foot=side*4+sway,knee=side*4-3+sway*.5;
    const root=-19+low;
    const tint=side<0?'#75629b':'#e79762';
    b.stroke(crest,3,side*4,root,knee,-10-high,foot,-high,foot+4,-high);
    b.stroke(tint,1,side*4,root,knee,-10-high,foot,-high,foot+4,-high);
    b.oval(tint,knee,-11-high,1);
    b.line(crest,foot,-high,foot+2,-high+2);
  }
}

function wing(b:Brush,y:number,spread:number){
  const tip=-19-spread*13,up=y-1-spread*16;
  b.poly(crest,6,y-4,-5,y-6,tip,up,-12,y+4,-17,y+7,0,y+6,7,y+1);
  // Layer the primaries over a dark trailing edge. The wing lifts in
  // counterbalance just before the bill reaches the water.
  for(let i=0;i<5;i++){
    const x=tip+i*2,yy=up+2+i*(1+spread*2);
    b.stroke(navy,5,0,y-2,-9,y-2+spread*i,x,yy);
    b.stroke(i%2?iris:wave,3,1,y-3,-8,y-3+spread*i,x,yy-1);
    b.line(ash,x,yy-1,x+4,yy+spread);
  }
  b.oval(iris,-3,y-2,10,5);
  b.poly(wave,6,y-4,-3,y-7,-12,y-6,-7,y-3,-10,y-1,1,y+1,6,y);
  b.stroke(ash,2,5,y-4,-3,y-6,-9,y-5);
  for(let i=0;i<4;i++)b.line(ash,1-i*3,y-3,0-i*3,y-1);
  b.dot(ice,1,y-5);
}

function neck(b:Brush,x:number,y:number,root:number,extend:number) {
  const bend=1-extend;
  const jx=6+(x-6)*.34+5*bend,jy=root+(y-root)*.33;
  const kx=6+(x-6)*.71-6*bend,ky=root+(y-root)*.72;
  b.stroke(navy,8,6,root,jx,jy,kx,ky,x,y);
  b.stroke(ash,6,6,root,jx,jy,kx,ky,x,y);
  b.stroke(ice,4,7,root,jx+1,jy,kx+1,ky,x,y);
  b.stroke(milk,2,7,root,jx+2,jy,kx+2,ky,x,y);
  b.line(ash,7,root-3,4,root+6);
  b.line(ice,9,root-1,7,root+7,2);
  b.line(ice,10,root-1,10,root+4);
}
function head(b:Brush,x:number,y:number,tipX:number,tipY:number,glare:boolean,closed:boolean){
  const dist=Math.max(1,Math.hypot(tipX-x,tipY-y));
  const dx=(tipX-x)/dist,dy=(tipY-y)/dist;
  b.poly(crest,x,y,x-6,y-2,x-15,y+1,x-6,y+2,x-12,y+5,x-2,y+2);
  b.line(wave,x-7,y+1,x-13,y+1);
  b.oval(navy,x,y,8,5);
  b.oval(ice,x,y-1,7,5);
  b.oval(milk,x+2,y+2,5,3);
  b.poly(crest,x-8,y,x-4,y-3,x+5,y-2,x+7,y+1,x,y,x-4,y+1);
  b.stroke(milk,2,x-4,y-5,x+3,y-5,x+6,y-3);
  const bx=x+dx*5,by=y+dy*4;
  b.poly('#933d45',bx+dy*3,by-dx*3,tipX,tipY,bx-dy*3,by+dx*3);
  b.poly(mango,bx+dy*2,by-dx*2,tipX,tipY,bx-dy*2,by+dx*2);
  b.line(yolk,bx+dy,by-dx,tipX,tipY,2);
  b.line(milk,bx+dy*2,by-dx*2,bx+dx*6+dy,by+dy*6-dx);
  b.line('#994340',bx,by+dx,tipX-dx*4,tipY-dy*4);
  b.oval(crest,x+2,y-1,3);
  if(closed){
    b.line(milk,x,y-1,x+4,y-1);
  }else{
    b.oval(glare?'#ff7546':yolk,x+2,y-1,2);
    b.box(crest,x+2,y-2,2,3);b.dot(milk,x+1,y-2);
    if(glare)b.line(crest,x-2,y-5,x+4,y-3,2);
  }
}

/** Folded neck, dark streamers, a white brow and a long ochre bill. */
export function needlebill(pose:number,glare:boolean,sleep:boolean,action:number) {
  const b=new Brush(88,74,44,68);
  const step=[0,3,5,3,0,-3,-5,-3][pose];
  const diving=action>=4;
  const low=sleep?5:diving?5:action*1.25;
  const y=-24+low+Math.abs(step)*.24;
  legs(b,glare||sleep?0:step,low);
  b.poly(crest,-6,y-5,-20,y+6,-10,y+6,-16,y+9,0,y+5);
  b.oval(navy,-1,y,14,9);
  b.oval(ash,0,y,13,8);
  b.oval(ice,3,y+1,10,6);
  b.line(milk,3,y+6,10,y+3,2);
  wing(b,y,sleep?0:diving?1:action*.13);
  if(!diving) {
    const hx=sleep?1:action===3?0:action?4:8+step*.34;
    const hy=sleep?y-7:action?y-18+action*1.5:y-21;
    neck(b,hx,hy,y,0);
    head(b,hx,hy,hx+20,hy+(sleep?7:glare?6:1),glare,sleep);
    if(glare) {
      b.line(yolk,hx+17,hy+5,hx+22,hy+7);
      b.dot(milk,hx+20,hy+5);
    }
  }
  b.outline(ink);
  return b.finish();
}

const throat=new WeakMap<Beast,{turn:number; poses:Map<number,Sheet>}>();

/** The tip reaches the locked world coordinate. A short-lived pose cache
 * belongs to this one strike, so arbitrary attack angles never fill the atlas. */
export function castBill(c:CanvasRenderingContext2D,b:Beast) {
  // Hold the end of the jab for a few display frames. Even a 20 Hz
  // playback then shows the tip touching the centre of the ring.
  const p=b.mode==='rush'?1-b.timer/THRUST:(b.retract??0)/.18;
  const frame=Math.round(clamp(p)*8);
  let record=throat.get(b);
  if(!record||record.turn!==b.turn) {
    record={turn:b.turn,poses:new Map()};
    throat.set(b,record);
  }
  let sprite=record.poses.get(frame);
  if(!sprite) {
    const t=frame/8;
    const tx=(b.target.x-b.x)*b.face,ty=b.target.y-b.y-(b.swimming?4:0);
    const d=Math.max(1,Math.hypot(tx-7,ty+19));
    const dx=(tx-7)/d,dy=(ty+19)/d;
    const hx=(tx-dx*24)*t,hy=-34*(1-t)+(ty-dy*24)*t;
    const brush=new Brush(208,210,104,107);
    neck(brush,hx,hy,-19,Math.min(.81,t));
    const shoulderX=6+dx*10*t,shoulderY=-19+dy*9*t;
    brush.stroke(iris,11,4,-20,shoulderX,shoulderY);
    brush.stroke(ash,8,6,-19,shoulderX+2,shoulderY);
    brush.stroke(ice,5,8,-19,shoulderX+3,shoulderY);
    head(brush,hx,hy,20*(1-t)+tx*t,-28*(1-t)+ty*t,true,false);
    brush.outline(ink);
    sprite=brush.finish();
    record.poses.set(frame,sprite);
  }
  paint(c,sprite,b.x,b.y+(b.swimming?4:0),b.face,103);
}
