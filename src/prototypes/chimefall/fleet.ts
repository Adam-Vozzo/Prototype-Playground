import { DARK, LIGHT, R, halo, line, oval, poly, rect, star, surface, type Ctx } from './ink.ts';
import { branches } from './companions.ts';
import { crest, weaves } from './livery.ts';
import type { Branch } from './places.ts';
import { X } from './world.ts';
import { REGATTA } from './yard.ts';

const cache=new Map<Branch,HTMLCanvasElement>();
const copper='#ad623f',gold='#f4bf61';

// The escorts are small enough to lose windows, seams and rigging if the
// flagship is scaled down. Give them their own short hull and broad canvas.
function escort(id:Branch) {
  const previous=cache.get(id);
  if(previous)return previous;
  const c=surface(87,48),weave=weaves[id];
  c.translate(44,24);
  for(const s of [-1,1]){
    const y=-7+s*3;
    poly(c,DARK,[[-26,y],[-42,-7+s*14],[-38,-7],[-29,-7]]);
    poly(c,weave.silk[3],[[-27,y],[-40,-7+s*12],[-37,-7],[-29,-7]]);
    line(c,gold,-28,y,-40,-7+s*12);
    for(const x of [6,17,26]) {
      const xx=x*s;
      line(c,DARK,xx,-4,s*(x-4),14);
      line(c,copper,xx,4,s*(x-7),15);
    }
  }
  for(let i=-33;i<=33;i++){
    const h=R(13*Math.sqrt(1-(i/33)**2));
    if(!h)continue;
    const colors=Math.abs(i)<25 ? weave.silk : weave.linen;
    rect(c,DARK,i,-8-h,1,3+2*h);
    for(let j=-h;j<=h;j++){
      const r=R(3-2.6*j/h+Math.sin(i*.48)*.43);
      rect(c,colors[Math.max(0,Math.min(6,r))],i,-7+j);
    }
    rect(c,weave.field,i,-7,1,2);
    rect(c,i%3?weave.thread:LIGHT,i,-8);
    if([15,25].includes(Math.abs(i))) {
      rect(c,'#663438',i,-7-h,1,h*2);
      rect(c,gold,i,-7-h,1,h);
      rect(c,LIGHT,i,-7);
    }
  }
  oval(c,DARK,0,-7,11);
  oval(c,gold,0,-7,10);
  oval(c,weave.field,0,-7,9);
  c.save();c.translate(0,-7);c.scale(.66,.66);crest(c,id,0,0);c.restore();
  poly(c,DARK,[[-29,12],[22,12],[29,9],[22,20],[-20,20]]);
  poly(c,'#703840',[[-27,13],[22,13],[26,11],[20,19],[-20,19]]);
  rect(c,copper,-21,15,42,3);
  rect(c,gold,-25,13,48);
  for(let x=-16;x<=18;x+=5) {
    rect(c,DARK,x,14,4,4);
    rect(c,'#ff8b32',x+1,15,2,2);
    rect(c,LIGHT,x+1,15);
  }
  rect(c,DARK,-15,7,8,6);
  rect(c,copper,-14,7,6,4);
  rect(c,gold,-15,7,9);
  rect(c,DARK,5,8,10,5);
  rect(c,weave.thread,6,8,8);
  rect(c,'#ffb24d',7,10,2,2);
  rect(c,'#ffb24d',11,10,2,2);
  line(c,DARK,23,12,24,4);
  star(c,LIGHT,24,5,1);
  cache.set(id,c.canvas);
  return c.canvas;
}

export function fleet(c:Ctx,main:Branch|undefined,seconds:number,t:number){
  if(seconds>=REGATTA)return;
  const span=Math.min(890,c.canvas.width),narrow=span<495;
  const crews=branches.filter(id=>id!==main);
  const slots=narrow?[[.15,-89],[.12,-29],[.88,-32],[.87,-90]]
    :[[.106,-40],[.249,-25],[.80,-42],[.91,-23]];
  const d=seconds-4.6;
  const drift=d<0 ? d*23-d*d*31 : d*16+d*d*(9+Math.max(0,c.canvas.width-925)/178);
  for(let i=0;i<crews.length;i++) {
    const id=crews[i],color=weaves[id].thread;
    const [u,alt]=slots[i];
    const x=R(X+(u-.5)*span+drift), y=R(alt+3*Math.sin(t*1.52+i*2.2));
    if(Math.abs(x-X)>c.canvas.width*.5+54)continue;
    c.save();c.translate(x,y);
    const size=(narrow?.69:1)*(i%2===0?.96:.78);
    c.scale(size,size);
    for(let j=0;j<18;j++) {
      const k=(j*.17+t*(.66+j%3*.17))%1;
      const xx=-24-42*k, yy=14+k*(j%7-3)*1.8;
      c.globalAlpha=.95-k*.9;
      rect(c,j%3?color:LIGHT,xx,yy,2,1);
    }
    c.globalAlpha=.87;
    c.drawImage(escort(id),-44,-24);
    const prop=t*21+i*2;
    line(c,DARK,-26,14,-30,14,2);
    line(c,copper,-30+2*Math.sin(prop),14-7*Math.cos(prop),-30-2*Math.sin(prop),14+7*Math.cos(prop),2);
    rect(c,LIGHT,-30,14,2,2);
    halo(c,22,7,9,color,.46);
    c.restore();
  }
}
