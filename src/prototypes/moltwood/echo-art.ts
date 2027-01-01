import { ahead, echoVisible } from './afterimage.ts';
import type { Echo } from './afterimage.ts';
import { rye } from './animal.ts';
import { paint, sheet } from './ink.ts';
import type { Atlas, Sheet } from './ink.ts';
import type { Build } from './traits.ts';
import { TAU } from './world.ts';
import type { Point } from './world.ts';

const palette = [
  [42,19,64], [78,28,103], [122,48,150], [177,69,169],
  [238,102,174], [255,164,203], [174,236,253], [237,252,253],
];

export function memorySprite(parts: Build, pose=0, run=false, leap=false, aim=0) {
  const bearing = aim<-.85?'north':aim<-.36?'uphill':aim>.85?'south':aim>.36?'downhill':'across';
  const art=rye(parts,pose,run,leap,false,false,bearing);
  const c=art.getContext('2d')!;
  const pixels=c.getImageData(0,0,art.width,art.height);
  const v=pixels.data;
  for(let i=0; i<v.length; i+=4) {
    if (!v[i+3]) continue;
    const value=(v[i]*3+v[i+1]*4+v[i+2])/8;
    const color=palette[value<70 ? 0 : value<109 ? 1 : value<145 ? 2 : value<180 ? 3 :
      value<210 ? 4 : value<228 ? 5 : value<248 ? 6 : 7];
    v[i]=color[0];v[i+1]=color[1];v[i+2]=color[2];
  }
  c.putImageData(pixels,0,0);
  return art;
}

function aura(art: Sheet) {
  const out=sheet(art.width,art.height);
  const c=out.getContext('2d')!;
  for(const [x,y] of [[1,0],[0,-1],[-1,0],[0,1]]) c.drawImage(art,x,y);
  c.globalCompositeOperation='source-in';
  c.fillStyle='#ff54a9'; c.fillRect(0,0,out.width,out.height);
  return out;
}

type Ctx=CanvasRenderingContext2D;
const {round,sin,cos}=Math;

/** The dotted line shows which path the shade is about to take. Pink dashes become
 * an arrow for a copied pounce, while the white outline always belongs to the player. */
export function drawTrace(c:Ctx, e:Echo, t:number) {
  if (!echoVisible(e)) return;
  if (e.chase) {
    const {from,to,age,warn}=e.chase;
    const angle=Math.atan2(to.y-from.y,to.x-from.x);
    const d=Math.hypot(to.x-from.x,to.y-from.y);
    const q=Math.min(1,age/warn);
    c.save();
    c.translate(from.x,from.y);
    c.rotate(angle);
    c.beginPath();
    c.arc(d,0,18,-Math.PI/2,Math.PI/2);
    c.arc(0,0,18,Math.PI/2,Math.PI*1.5);
    c.closePath();
    c.fillStyle='#42164466';c.fill();
    c.strokeStyle='#50194c';c.lineWidth=4;c.stroke();
    c.strokeStyle=q<.68?'#ffadce':'#fff1a0';c.lineWidth=2;c.stroke();
    c.beginPath();
    c.moveTo(0,0);c.lineTo(d,0);
    c.setLineDash([4,7]);c.lineDashOffset=-t*20;
    c.strokeStyle='#ff82c4';c.lineWidth=1.5;c.stroke();c.setLineDash([]);
    for (let i=0;i<4;i++) {
      const x=d*((i+q)%4)/4;
      c.beginPath();c.moveTo(x-4,-9);c.lineTo(x+4,0);c.lineTo(x-4,9);
      c.strokeStyle='#481634';c.lineWidth=4;c.stroke();
      c.strokeStyle='#ffb5eb'; c.lineWidth=2;c.stroke();
    }
    c.beginPath();c.arc(d,0,16*q,0,TAU);
    c.strokeStyle='#fff3cc';c.lineWidth=1.6;c.stroke();
    c.restore();
    return;
  }
  c.save();
  c.globalAlpha=e.grace>0?.36:.67;
  for (let i=1; i<e.length; i+=6) {
    const p=ahead(e,i);
    if (p.leap) {
      const q=ahead(e,Math.min(i+3,e.length-1));
      c.beginPath(); c.moveTo(p.x,p.y); c.lineTo(q.x,q.y);
      c.lineWidth=4; c.strokeStyle='#6b2454'; c.stroke();
      c.lineWidth=2; c.strokeStyle='#ffa2ca'; c.stroke();
    } else {
      c.fillStyle='#5d2153';c.fillRect(round(p.x)-1,round(p.y)-1,3,3);
      c.fillStyle='#ffbdde';c.fillRect(round(p.x),round(p.y),2,2);
    }
  }
  for(let i=0; i<28; i++) {
    if (!ahead(e,i).leap) continue;
    const p=ahead(e,i), q=ahead(e,i+10);
    const a=Math.atan2(q.y-p.y,q.x-p.x);
    c.globalAlpha=.85+.14*sin(t*14);
    c.translate(p.x,p.y); c.rotate(a);
    c.beginPath(); c.moveTo(0,-6);c.lineTo(7,0);c.lineTo(0,6);
    c.lineWidth=5;c.strokeStyle='#3a1a49';c.stroke();
    c.lineWidth=2;c.strokeStyle='#ff9dc3';c.stroke();
    break;
  }
  c.restore();
}

export function drawEcho(c:Ctx, atlas:Atlas, e:Echo, t:number) {
  if (!echoVisible(e)) return;
  const size=e.contact>0 ? 21 : 16;
  const key='echo'+e.pose+Number(e.running)+Number(e.leap)+'-'+Math.round(e.aim*2);
  const sprite=atlas.get(key,()=>memorySprite(e.parts,e.pose,e.running,e.leap,e.aim));
  const light=atlas.get(key+'edge',()=>aura(sprite));
  const y=e.y-(e.leap?7:3)+sin(t*5)*1.3;
  c.save();
  c.globalAlpha=e.grace>0 ? .28+.42*(1-e.grace/.8) : .86;
  c.beginPath();c.ellipse(e.x,e.y,size,6,0,0,TAU);
  c.fillStyle='#501e5aa1';c.fill();
  c.strokeStyle='#fd86c7';c.lineWidth=1.2;c.stroke();
  if(e.contact>0) {
    c.beginPath(); c.arc(e.x,e.y-10,20,-Math.PI/2,-Math.PI/2+TAU*Math.min(1,e.contact/.37));
    c.lineWidth=4; c.strokeStyle='#562250';c.stroke();
    c.lineWidth=2; c.strokeStyle='#ffef95';c.stroke();
  }
  paint(c,light,e.x,y,e.face,6);
  paint(c,sprite,e.x,y,e.face,6);
  c.fillStyle='#ffccde';
  for(let i=0;i<8;i++){
    const life=(i*.125+t*.74)%1;
    c.globalAlpha=1-life;
    c.fillRect(round(e.x+sin(t*2+3.4*i)*21),round(e.y-36*life),2,2);
  }
  const x=round(e.x),top=round(y-41+cos(t*3));
  c.globalAlpha=.97;
  c.beginPath();c.moveTo(x,top-5);c.lineTo(x-4,top);c.lineTo(x,top+5);c.lineTo(x+4,top);c.closePath();
  c.fillStyle='#ff86c4'; c.fill(); c.lineWidth=1.5; c.strokeStyle='#50204c'; c.stroke();
  c.fillStyle='#fff2ce';c.fillRect(x-1,top-2,2,4);
  if (e.family==='Hunter' && e.leap && !e.chase && e.whisper>0) {
    // The pink seed gathers at the muzzle during the copied jump.
    let frames=0;
    while(frames<12 && ahead(e,frames).leap) frames++;
    const r=frames>7?1:frames>3?2:3;
    const mx=x+e.face*16, my=round(y)-10;
    c.fillStyle='#542043';c.fillRect(mx-r-1,my-r-1,2*r+3,2*r+3);
    c.fillStyle='#ff5584';c.fillRect(mx-r,my-r,2*r+1,2*r+1);
    c.fillStyle='#fff9c9';c.fillRect(mx-r-2,my,2*r+5,1);c.fillRect(mx,my-r-2,1,2*r+5);
  }
  c.restore();
}

/** A cyan double has been earned. Only the rose form can hurt Rye. */
export function drawBorrowed(c:Ctx, atlas:Atlas, e:Echo, hero:Point, t:number) {
  const p=e.partner;
  if (p) {
    const pose=Math.floor(p.age*28)%8;
    const sprite=atlas.get('borrow'+pose+'-'+Math.round(p.aim.y*2),()=>{
      const s=memorySprite(e.parts,pose,true,true,p.aim.y);
      const ctx=s.getContext('2d')!;
      const colors=ctx.getImageData(0,0,s.width,s.height);
      const data=colors.data;
      for(let i=0;i<data.length;i+=4) {
        if (!data[i+3]) continue;
        const r=data[i];
        data[i]=data[i+1];data[i+1]=r;data[i+2]=Math.min(255,data[i+2]+31);
      }
      ctx.putImageData(colors,0,0);
      return s;
    });
    const face=p.aim.x<0?-1:1;
    c.save();
    for(let i=2;i>=0;i--) {
      const d=9*i;
      const x=p.x-p.aim.x*d,y=p.y-p.aim.y*d-12;
      c.globalAlpha=Math.min(1,(.44-p.age)*14)*(i===0?.96:i===1?.38:.19);
      paint(c,sprite,x,y,face,6);
    }
    c.restore();
  }
  if (e.ready) {
    const x=round(hero.x+10*cos(t*3)),y=round(hero.y-40+2*sin(t*4));
    c.beginPath();c.moveTo(x-6,y);c.lineTo(x,y-5);c.lineTo(x+6,y);c.lineTo(x,y+5);c.closePath();
    c.lineWidth=3;c.strokeStyle='#442152';c.stroke();
    c.fillStyle='#96fff9';c.fill();c.fillStyle='#fffed4';c.fillRect(x-1,y-3,2,6);
  }
}
