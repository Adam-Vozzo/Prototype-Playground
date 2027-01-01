import { DARK, LIGHT, R, halo, line, oval, rect, rope, star, type Ctx } from './ink.ts';
import { X as CENTER, type Foundry } from './world.ts';
import { ASCENT, CABLE_TIME, LIFT_CAP, sections } from './yard.ts';
import { pennant } from './livery.ts';
import { fleet } from './fleet.ts';
import { lookout } from './lookout.ts';
import { connectingRod, firingDeck } from './boilerdeck.ts';
import { bagTop, clothEdge, Vessel } from './ship.ts';

const X=144, Y=-11;
const copper='#b26746', gold='#eab15f', iron='#382436';
const clamp=(n:number)=>Math.min(1,Math.max(0,n));

function streamer(c: Ctx,x: number,y: number,t: number) {
  rect(c,DARK,x-1,y-2,2,23);
  rect(c,copper,x,y,1,21);
  star(c,LIGHT,x,y-1,1);
  for(let i=1;i<=24;i++) {
    const offset=R(i*.12*Math.sin(t*5-i*.42));
    const h=R(10-i*.33);
    rect(c,'#6f3342',x-i,y+offset+1,1,h);
    rect(c,'#dd5640',x-i,y+offset+1,1,h-2);
    rect(c,i%3?gold:'#ffdb90',x-i,y+offset+1);
  }
  star(c,LIGHT,x-6,y+5,2);
}

function fin(c: Ctx,x:number,y:number,phase:number,len:number) {
  // A wooden airscrew seen obliquely. The blade tips swing through the hub.
  for(const s of [-1,1]) {
    const a=x+R(3*s*Math.sin(phase)), b=y+R(len*s*Math.cos(phase));
    line(c,DARK,x,y,a,b,3,2);
    line(c,'#b46a4d',x+1,y,a+1,b,1,2);
    rect(c,gold,a,b,2,2);
  }
  oval(c,DARK,x+1,y,3,3);
  oval(c,gold,x,y-1,2,2);
  rect(c,LIGHT,x-1,y-2);
}

function engines(c: Ctx,t: number,heat: number,flight: number) {
  // Integrate the propeller acceleration so launch never flips its phase.
  const spin=t?6*t+18*(flight-.72*(1-Math.exp(-flight/.72))):0;
  for (const [x,threshold] of [[-40,.63],[-17,.9]]) {
    if(heat<threshold)continue;
    for(let n=0;n<4;n++) {
      const a=spin+n*Math.PI*.5;
      line(c,'#b86743',x,-3,x+5*Math.cos(a),-3+5*Math.sin(a),2);
    }
    oval(c,gold,x,-3,2);
    rect(c,LIGHT,x-1,-4);
    halo(c,x,-3,12,'#ff8237',.36+Math.sin(t*8)*.065);
  }
  if(heat>=.965)connectingRod(c,spin);
  if (heat>.12) fin(c,-71,-4,spin,13);
  if (heat>.6) {
    for(let i=0;i<8;i++) {
      const k=(i/8+t*.94)%1;
      c.globalAlpha=(1-k)*.61;
      oval(c,i%2?'#e3b996':'#bc91a1',-41-17*k,-20-15*k,2+k*5,2+k*3);
    }
    c.globalAlpha=1;
  }
  if (heat>=1) {
    halo(c,0,-43,24,'#ffbb4d',.25+.14*Math.sin(t*3));
    halo(c,61,-16,13,'#ffcc57',.47);
  }
  if(flight>0) {
    for(let i=0;i<26;i++) {
      const k=(i/26+t*(.82+i%2*.2))%1;
      const x=-76-64*k, y=-4+Math.sin(t*3+i*2.71)*k*12;
      rect(c,i%3?gold:LIGHT,x,y,1+R(4*(1-k)));
    }
  }
}

function worker(c: Ctx,x:number,y:number,t:number,number:number) {
  const phase=t*9+number*2.3,hat=sections[number%3].tint;
  const up=R(Math.sin(phase)*1.3);
  rect(c,DARK,x-4,y-8+up,9,6);
  rect(c,DARK,x-3,y-7+up,7,7-up);
  rect(c,'#352039',x-3,y-4+up,7,2);
  rect(c,DARK,x-3,y,2);
  rect(c,DARK,x+1,y,2);
  rect(c,hat,x-5,y-9+up,10,2);
  rect(c,hat,x-3,y-11+up,6,2);
  rect(c,LIGHT,x-2,y-11+up,3);
  rect(c,'#95f8d4',x-1,y-7+up,1,2);
  rect(c,'#95f8d4',x+2,y-7+up,1,2);
  const a=x+6+2*up,b=y-6+4*up;
  line(c,'#9d644e',x+4,y-3,a,b);
  rect(c,DARK,a-2,b-2,6,4);
  rect(c,'#92878b',a-1,b-1,4,2);
  if(up===1)star(c,LIGHT,a+3,b-1,1);
}

function dock(c:Ctx,w:Foundry,t:number,played?:Float64Array) {
  const y=4;
  // The taller mast stands just outside the furnace, below the bow rigging.
  const inset=Math.max(0,Math.min(24,R(190-c.canvas.width*.5)));
  c.save();c.translate(inset,0);
  for(let j=0;j<8;j++){
    const h=y+19*j;
    line(c,iron,22,h,42,h+19,3);
    line(c,'#6f4345',22,h,42,h+19);
    line(c,DARK,42,h,22,h+19,2);
    rect(c,'#201c31',21,h,23,3);
    rect(c,copper,22,h,21);
  }
  for(const x of [21,41]){
    rect(c,DARK,x,y-6,5,164);
    rect(c,'#6b4245',x+1,y-6,2,162);
    for(let j=0;j<8;j++) {
      rect(c,iron,x-1,y+j*19,7,4);
      rect(c,gold,x+1,y+j*19,2);
    }
  }
  line(c,iron,44,56,90-inset,y,5);
  line(c,'#965444',46,57,92-inset,y,2);
  c.restore();
  rope(c,DARK,[22,y],[-163,89],15);
  rect(c,DARK,17,y,208,5);
  rect(c,'#af6147',18,y,206,2);
  rect(c,'#f1b55f',18,y,204);
  for (let x=55;x<220;x+=12) {
    rect(c,'#634049',x,y+2,5,2);
    rect(c,DARK,x,y+5,3,2);
  }
  for(const x of [58,69]) {
    rect(c,'#26182d',x,y+4,2,86);
    rect(c,'#77483d',x,y+5,1,82);
  }
  for(const lift of w.yard.lifts) {
    const p=lift.elapsed/CABLE_TIME;
    const b=R(84-74*p);
    rect(c,DARK,55,b-2,19,12);
    rect(c,'#713c3c',56,b,17,9);
    for (let k=0;k<3;k++){
      rect(c,iron,57+5*k,b,4,6);
      const fill=R(6*Math.sqrt(lift.work[k]/(LIFT_CAP*w.yard.rate(k))));
      if (fill) {
        rect(c,sections[k].tint,57+5*k,b+6-fill,4,fill);
        rect(c,LIGHT,57+5*k,b+6-fill,3);
      }
    }
    rect(c,'#e19c52',56,b+8,16);
    halo(c,65,b+3,14,'#ff9e40',.26);
  }
  oval(c,DARK,64,y+1,9,9);
  oval(c,copper,64,y+1,7,7);
  oval(c,'#452d40',64,y+1,5,5);
  const angle=w.yard.working?-t*4:0;
  for(let i=0;i<4;i++)line(c,gold,64,y+1,64+4*Math.cos(angle+i*1.57),y+1+4*Math.sin(angle+i*1.57));
  if (!w.yard.aloft) {
    worker(c,81+R(4*Math.sin(t*2)),3,t,0);
    const many=w.yard.hires[0]+w.yard.hires[1]+w.yard.hires[2];
    for(let i=0;i<many;i++)worker(c,96+i*14,3,t,i+1);
    if(w.yard.ready)streamer(c,219,-16,t);
  } else {
    streamer(c,36,-17,t);
    lookout(c,t,played);
  }
}

export class Dock {
  private vessel?: Vessel;
  paint(c:Ctx,w:Foundry,t:number,reduced:boolean,onPost=false,played?:Float64Array) {
    const a=w.yard;
    const colors=w.journey.commissions.flying;
    if(colors)pennant(c,colors,86,31,t);
    else if (w.journey.launches) {
      c.save();c.translate(86,37);c.scale(-1,1);streamer(c,0,0,t);c.restore();
    }
    if(!a.open)return;
    if(onPost&&a.aloft&&a.flight>=ASCENT){dock(c,w,t,played);return;}
    const ship=this.vessel??=new Vessel();
    let x=X,y=Y,scale=1,flight=0;
    if(a.aloft) {
      flight=reduced?ASCENT:a.flight;
      if(flight<ASCENT) {
        const k=clamp((flight-1.15)/(ASCENT-1.15));
        scale=1-.59*k;
        // At ultrawide aspect ratios the bow must clear the far edge
        // before the small looping silhouette can enter from the left.
        const extra=Math.max(0, CENTER+c.canvas.width*.5+79-X-555);
        x+=R(555*k*k+extra*k*k*k*k);
        y-=R(14*clamp(flight/1.55)+26*k-17*clamp((k-.2)/.34));
        if(flight<3) {
          const rise=flight/3;
          for(let i=0;i<36;i++){
            const xx=145+Math.cos(i*2.73)*(40+rise*68);
            const yy=2+(i%7)-rise*13;
            c.globalAlpha=(1-rise)*.6;
            oval(c,i%3?'#e3a67e':'#f9ddd0',xx,yy,2+rise*8,2+rise*5);
          }
          c.globalAlpha=1;
        }
      } else {
        scale=.41;
        const pass=Math.max(906,c.canvas.width+170);
        x=reduced?223:R(CENTER-pass*.5+((flight-ASCENT)*31)%pass);
        y=R(-45+4*Math.sin(t*.9));
      }
    }
    if(a.aloft && w.journey.commissions.complete)fleet(c,colors,reduced?4.6:a.flight,t);
    c.save();
    c.translate(x,y);
    c.scale(scale,scale);
    ship.paint(c,a.part(0),a.part(1),a.part(2),colors);
    engines(c,t,a.part(2),flight);
    if (a.working && a.part(1)>.12 && a.part(1)<.88) {
      // A weaver travels along the unfinished seam in a two-rope cradle.
      const edge=clothEdge(a.part(1))+5;
      const h=Math.max(bagTop(edge)+15,R(-43+8*Math.sin(t*.79)));
      for(const side of [-1,1]){
        const anchor=edge+side*3,top=bagTop(anchor);
        line(c,DARK,edge+side*5,h+1,anchor,top);
        line(c,'#9d6c57',edge+side*5,h+1,anchor-side,top);
        rect(c,gold,anchor-1,top,3,2);
      }
      rect(c,DARK,edge-7,h,15,5);
      rect(c,copper,edge-6,h+1,13,3);
      rect(c,gold,edge-6,h+1,13);
      c.save();c.translate(edge,h);c.scale(-1,1);
      worker(c,0,-1,t*.64,1);c.restore();
    }
    if(a.part(0)>.925&&a.part(2)>.965)firingDeck(c,t);
    c.restore();
    dock(c,w,t,played);
  }
}
