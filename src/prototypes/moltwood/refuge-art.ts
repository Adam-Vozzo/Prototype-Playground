import { Brush, paint } from './ink.ts';
import type { Atlas } from './ink.ts';
import type { Beast } from './game.ts';
import { clamp, TAU } from './world.ts';
import { DIVE, RETREAT } from './refuge.ts';
import type { Escort } from './refuge.ts';

type Context=CanvasRenderingContext2D;
const {round,sin}=Math;

function pleas(){
  // A single drop in a speech balloon, with ink outside the white shape.
  const b=new Brush(25,23,12,11);
  b.oval('#c7faf6',0,-1,9,7);
  b.oval('#fffcea',0,-2,9,6);
  b.poly('#c7faf6',-3,4,2,4,-2,8);
  b.poly('#416891',0,-6,3,-1,3,1,1,3,-1,3,-3,1,-3,-1);
  b.oval('#57bedd',0,0,2,2);
  b.dot('#e2fff6',-1,-1);
  b.outline('#432648');
  return b.finish();
}
function heart(){
  const b=new Brush(15,15,7,7);
  b.oval('#b23967',-2,-1,2.3);
  b.oval('#b23967',2,-1,2.3);
  b.poly('#b23967',-4,-1,0,4,4,-1);
  b.oval('#ff8793',-2,-2,2);
  b.oval('#ff8793',2,-2,2);
  b.poly('#ff8793',-4,-1,0,2,4,-1);
  b.line('#fff1de',-3,-2,-2,-3);
  b.outline('#552245');
  b.outline('#fffbce');
  return b.finish();
}

/** The call shares the animal's depth. Only the balloon protrudes above it,
 * so the hunter's path stays visible beside, and sometimes across, the ring. */
export function asking(c:Context,atlas:Atlas,b:Beast,time:number) {
  const r=b.r+8+sin(time*5)*1.5;
  const y=b.kind==='hare'?27:b.kind==='peep'?18:21;
  c.save();
  c.beginPath();c.ellipse(b.x,b.y,r,r*.55,0,0,TAU);
  c.lineWidth=2.6;
  c.strokeStyle='#27509bbb';c.stroke();
  c.lineWidth=1.3;
  c.strokeStyle='#a2ffff';c.stroke();
  c.fillStyle='#b7ffff29';c.fill();
  const bubble=atlas.get('plea',pleas);
  paint(c,bubble,b.x-b.face*2,b.y-y+Math.abs(sin(time*5))*2,b.face,3);
  c.restore();
}

function print(c:Context,x:number,y:number,size:number){
  c.fillRect(round(x)-size,round(y),2*size+1,1);
  c.fillRect(round(x),round(y)-size,1,2*size+1);
}

/** Keep the original animal and its animation. The guest jumps in an arc,
 * crosses the picture once, then makes a smaller hop to a safe patch. */
export function helping(c:Context,atlas:Atlas,ally:Escort,draw:()=>void,reduced:boolean){
  const a=ally.animal,jump=ally.stage==='jump',follow=ally.stage==='follow';
  const arc=jump?DIVE:RETREAT;
  const t=clamp(ally.age/arc);
  const lift=follow?(a.kind==='peep'?7:0):Math.sin(t*Math.PI)*(reduced?5:jump?28:17);
  c.save();
  c.fillStyle='#27264648';
  c.beginPath();c.ellipse(a.x,a.y,a.r+(1-lift/13),a.r*.45,0,0,TAU);c.fill();
  if(!follow&&!reduced){
    const u=jump?t:1-(1-t)**2;
    const dx=ally.from.x-ally.to.x,dy=ally.from.y-ally.to.y;
    const color=a.kind==='ray'?'#ffb0db':a.kind==='hare'?'#ffdd76':'#8bfbff';
    for(let j=1;j<=6;j++){
      const v=clamp(u-j*.046),pos=jump?v:1-Math.sqrt(1-v);
      c.globalAlpha=(1-j/7)*(jump?.91:.59);
      c.fillStyle=j%2?'#fff9db':color;
      print(c,ally.to.x+dx*(1-v),ally.to.y+dy*(1-v)-7-
        (jump?28:17)*Math.sin(pos*Math.PI),j<3?2:1);
    }
    c.globalAlpha=1;
  }
  c.translate(0,-round(lift));
  draw();
  if(follow){
    const rise=ally.age<.6?1-ally.age/.6:0;
    const y=a.y-(a.kind==='hare'?28:21)-(reduced?0:rise*6+sin(ally.age*4)*1.3);
    paint(c,atlas.get('rescued',heart),a.x-a.face*5,y,a.face,5);
  }
  c.restore();
}

/** A saved animal leaves an unmistakable trace when it acts. Keep the
 * inside clear for Rye and any enemy that survived the contact. */
export function reply(c:Context,p:{actor?:Beast['kind'],x:number,y:number},life:number,reduced:boolean){
  const t=1-life;
  const bird=p.actor==='peep',hare=p.actor==='hare';
  c.save();
  c.translate(round(p.x),round(p.y-5));
  c.globalAlpha=Math.min(1,life*2.4);
  if(bird){
    for(let i=0;i<4;i++){
      const angle=i*TAU/4+(reduced?0:t*2.4);
      const radius=24+(reduced?11:t*24);
      c.strokeStyle=i%2?'#cfffff':'#75e6fe';c.lineWidth=1.3;
      c.beginPath();c.ellipse(0,0,radius,radius*.69,0,angle,angle+.79);c.stroke();
      const x=round(Math.cos(angle+.79)*radius),y=round(sin(angle+.79)*radius*.69);
      c.fillStyle='#4b95bd';c.fillRect(x-2,y-1,5,4);
      c.fillStyle='#ecfffc';c.fillRect(x-2,y-2,5,3);
      c.fillRect(x+1,y-3,3,3);
      c.fillStyle='#b5f5fa';c.fillRect(x-4,y+2,4,1);
    }
  }else if(hare){
    for(let i=0;i<9;i++){
      const angle=i*TAU/9+1.67,d=reduced?29:17+t*(16+i%3*6);
      const x=round(Math.cos(angle)*d),y=round(sin(angle)*d*.68-(reduced?3:sin(t*Math.PI)*(13+4*(i%4))));
      c.fillStyle='#63383f';c.fillRect(x-2,y-1,5,4);
      c.fillStyle=i%2?'#d3854d':'#a45e37';c.fillRect(x-2,y-2,4,4);
      c.fillStyle='#ffdc70';c.fillRect(x-2,y-2,3,1);
      c.fillStyle='#fffac2';print(c,x-6,y-4,1);
    }
  }else{
    for(let i=0;i<7;i++){
      const angle=i*TAU/7-t*.44,d=reduced?27:22+t*22;
      const x=round(Math.cos(angle)*d),y=round(sin(angle)*d*.71-(reduced?0:t*13));
      c.beginPath();c.arc(x,y,i%2?3.7:2.8,0,TAU);
      c.fillStyle='#f6caff54';c.fill();
      c.strokeStyle='#ffbade';c.lineWidth=1.1;c.stroke();
      c.fillStyle='#ffeef6';c.fillRect(x-2,y-2,2,1);
    }
  }
  c.restore();
}

