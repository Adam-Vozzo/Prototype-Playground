import { CELL, clamp, COLS, ROWS, TAU, WIDTH } from './world.ts';
import { Atlas, Brush, paint } from './ink.ts';
import type { Sheet } from './ink.ts';
import type { Point } from './world.ts';
import type { Clam, Tide } from './tide.ts';
import type { Shot } from './game.ts';

type Context=CanvasRenderingContext2D;
const round=Math.round;

/** Reveal the high-water painting to the same four-pixel edge used in
 * motion. Through dry land the overlay stays clear, down to each grain. */
export function waveFront(c:Context,t:Tide,flood:Sheet,x:number,y:number,w:number,h:number,time:number) {
  if(t.stage==='low'||x>=t.edge+80)return;
  if(t.stage==='high'||x+w<t.edge-80) {
    c.drawImage(flood,x,y,w,h,x,y,w,h);
    return;
  }
  const lo=clamp((y>>2)-1,0,ROWS-1),hi=clamp(((y+h)>>2)+2,0,ROWS);
  c.save();c.beginPath();
  for(let i=lo;i<hi;i++) {
    const right=t.rows[i]*CELL;
    if(right>x)c.rect(x,i*CELL,right-x,CELL);
  }
  c.clip();
  c.drawImage(flood,x,y,w,h,x,y,w,h);
  c.restore();

  // A narrow retreating lip, then a trailing fringe of broken foam.
  const front=t.direction>0;
  for(let i=lo;i<hi;i++) {
    const edge=t.rows[i],j=i*COLS+edge;
    if(edge<=0||edge>=COLS||t.high[j]>1||t.low[j]<-27)continue;
    const yy=i*CELL,xx=edge*CELL;
    const n=Math.sin(i*.81+time*4.7)+Math.cos(i*.29-time*2.1);
    const length=Math.max(1,round(6+3.8*n));
    const wedge=t.rows[Math.max(0,i-1)]-edge;
    c.fillStyle=front?'#c2f6ea96':'#a7ecd5ab';
    c.fillRect(xx-12-length,yy,14+length,CELL);
    c.fillStyle='#fbffe9';
    c.fillRect(xx-1,yy,2,CELL);
    c.fillRect(xx,yy,wedge*CELL,1);
    if(n>-.55){
      c.fillRect(xx-length,yy+1,length,1);
      c.fillStyle='#e6fff7d8';
      c.fillRect(xx-19-length,yy+2,4,1);
      c.fillRect(xx-9,yy+1,3,2);
      if(front&&n>.62) {
        c.fillRect(xx+4,yy,2,1);
        c.fillRect(xx+6,yy+3,1,1);
      }
    }
    if(n>.3&&xx<WIDTH-1){
      c.fillStyle='#fffdf1b5';
      c.fillRect(xx-24-length,yy+1,round(1+n*3),1);
    }
  }
}

const ivory='#fffde9',plum='#41295a',nacre='#fff1fc';
function pearl(b:Brush,x:number,y:number,r:number) {
  b.oval(plum,x,y,r+1);
  b.oval('#bd8bda',x,y,r);
  b.oval('#f7bee4',x-1,y-1,r-1);
  b.oval('#d8f6ff',x,y-1,r-1,r-1.5);
  b.oval('#ffffff',x-1,y-2,r*.48);
  b.dot('#fff8a7',x+1,y+r-1);
}
function valves(wet:boolean,open:boolean,lift:number) {
  const b=new Brush(52,46,26,39);
  const edge=wet?'#246582':'#793e6f';
  const body=wet?'#258c98':'#c95379';
  const light=wet?'#6ee2c4':'#ff9185';
  const rib=wet?'#b2ffe6':'#ffc081';
  const lip=wet?'#dafff4':'#fff1b1';
  const gap=open?0:lift;
  // The two halves meet in a repeated fluted edge around a dark mantle.
  for(let i=-18;i<=18;i++){
    const flare=1-i*i/(19*19);
    const y=-4-Math.round(2.3*Math.cos(i*.69));
    const top=Math.round(y-9*flare-gap),mid=Math.round(y-3*flare),base=Math.round(y+5*flare);
    b.box(edge,i,top,1,base-top+2);
    b.box(body,i,top,1,5);
    b.box(light,i,top,1,2);
    b.dot(lip,i,top);
    b.box(plum,i,top+3,1,mid-top);
    if(Math.abs(i)<16){
      b.dot('#967acc',i,top+3);
      b.dot('#62d7d8',i,mid-1);
    }
    b.box(body,i,mid+2,1,base-mid-1);
    b.box(light,i,mid+1,1,2);
    b.dot(lip,i,mid);
    if(i%4===0)b.box(rib,i,mid+2,1,Math.min(3,base-mid));
    if(i%3===0)b.dot('#fff8f1',i,top-1);
  }
  if(!open)pearl(b,0,-9-gap,6);
  else {
    b.box('#d8eff1',-3,-8,4,1);
    b.dot('#a6efeb',7,-11);b.dot('#dafffb',-9,-9);
  }
  b.outline(plum);
  return b.finish();
}
function die(c:Context,atlas:Atlas,x:number,y:number,r:number) {
  const sprite=atlas.get('pearl'+r,()=>{
    const n=r+2,b=new Brush(n*2,n*2,n,n);
    pearl(b,0,0,r);return b.finish();
  });
  paint(c,sprite,x,y,1,r+2);
}
function gleam(c:Context,x:number,y:number,r:number) {
  c.fillStyle=ivory;
  c.fillRect(round(x-r),round(y),2*r+1,1);
  c.fillRect(round(x),round(y-r-1),1,2*r+3);
}
function arc(c:Context,x:number,y:number,r:number,ry:number,tone:string,wide:number) {
  c.lineWidth=wide;c.strokeStyle=tone;
  c.beginPath();c.ellipse(x,y,r,ry,0,0,TAU);c.stroke();
}
export function shellBed(c:Context,a:Atlas,q:Clam,hero:Point,time:number) {
  const {x,y,opened,submerged}=q;
  const breath=Math.sin(time*4+q.region*2);
  const rise=opened?0:round(3.5+breath*1.8);
  const shell=a.get('valves'+Number(submerged)+Number(opened)+rise,()=>valves(submerged,opened,rise));
  c.fillStyle='#2b285848';
  c.beginPath();c.ellipse(x+1,y,20,6,0,0,TAU);c.fill();
  if(!opened){
    const tone=submerged?'#b9fffc':'#ffec86';
    arc(c,x,y,24,17,'#53274491',3.5);
    arc(c,x,y,24,17,tone,1.5);
    const glow=c.createRadialGradient(x,y-11,1,x,y-11,32);
    glow.addColorStop(0,'#ffffcfbb');glow.addColorStop(1,tone+'00');
    c.fillStyle=glow;c.fillRect(x-32,y-43,64,64);
  } else c.globalAlpha=.72;
  paint(c,shell,x,y,1,7);
  c.globalAlpha=1;
  if(!opened){
    if(!submerged){
      for(const s of [-1,1]){
        const dx=x+s*(25+round(2*breath));
        c.fillStyle=plum;c.fillRect(dx-2,y-3,5,7);
        c.fillStyle='#fff8bb';
        for(let j=-2;j<=2;j++)c.fillRect(dx+s*Math.abs(j)-s,y+j,2,1);
      }
    }else{
      for(let i=0;i<5;i++){
        const f=(time*.75+i*.23)%1;
        c.globalAlpha=.9*(1-f*f);
        arc(c,x+(i%2?-1:1)*(9+i+2*Math.cos(f*5)),y-8-f*26,i%2+1,i%2+1,'#d8fff7',1);
      }
      c.globalAlpha=1;
      c.fillStyle='#9af7da';c.fillRect(x-21,y-1,14,1);c.fillRect(x+5,y,15,1);
    }
    gleam(c,x-4,y-13-rise,breath>.5?3:1);
    if(breath<.1)gleam(c,x+9,y-18-rise,1);
  }
  if(q.glow>0){
    const p=1-q.glow;
    c.globalAlpha=clamp(2.2*q.glow);
    arc(c,x,y,17+24*p,8+17*p,nacre,q.glow*2);
    die(c,a,x+(hero.x-x)*p,y-(28+Math.sin(p*Math.PI)*29)+p*(hero.y-y),4);
    c.globalAlpha=1;
  }
}
export function pearlChain(c:Context,a:Atlas,t:Tide,h:Point,time:number) {
  for(let i=0;i<t.charge;i++){
    const f=.36*(i-(t.charge-1)*.5);
    const x=h.x+23*Math.sin(f),y=h.y+11*Math.cos(f)+Math.sin(time*6+i)*1.4;
    die(c,a,x,y,2);
  }
}
export function pearlShot(c:Context,a:Atlas,s:Shot) {
  for(let i=4;i>0;i--){
    const k=i*.021;
    c.globalAlpha=(1-i*.18)*.83;
    die(c,a,s.x-s.vx*k,s.y-s.vy*k,round(3.8-i*.58));
  }
  c.globalAlpha=1;
  die(c,a,s.x,s.y,4);
  gleam(c,s.x-2,s.y-2,2);
}


export function pearlPortrait(){
  return valves(false,false,5);
}
export function tideMap(c:Context,t:Tide,scale:number) {
  if(t.direction){
    c.lineWidth=1.5;c.strokeStyle='#ffffc3';c.setLineDash([4,2]);
    c.beginPath();
    for(let y=0;y<ROWS;y+=2)c.lineTo(t.rows[y]*CELL/scale,y*CELL/scale);
    c.stroke();c.setLineDash([]);
  }
  for(const clam of t.clams) {
    const {opened,submerged}=clam,x=round(clam.x/scale),y=round(clam.y/scale);
    if(opened) {
      c.strokeStyle=plum;c.lineWidth=4;c.beginPath();c.moveTo(x-4,y-1);c.lineTo(x-1,y+2);c.lineTo(x+4,y-4);c.stroke();
      c.strokeStyle='#fffabe';c.lineWidth=2;c.stroke();
      continue;
    }
    const tone=submerged?'#7dfff6':'#ffb1ad';
    c.fillStyle=plum;c.beginPath();c.arc(x,y,9,0,TAU);c.fill();
    c.fillStyle=tone;
    c.beginPath();c.arc(x,y,7,0,TAU);c.fill();
    c.fillStyle=plum;c.beginPath();c.arc(x,y,4,0,TAU);c.fill();
    c.fillStyle=nacre;c.beginPath();c.arc(x-1,y-1,2.8,0,TAU);c.fill();
    gleam(c,x+4,y-6,1);
  }
}

