import { Brush, ink, paint } from './ink.ts';
import type { Atlas } from './ink.ts';
import type { Beast } from './game.ts';
import type { Tactic } from './tactics.ts';
import { mouth } from './tactics.ts';
import { TAU } from './world.ts';

const { round, sin, cos } = Math;
const glow = '#ffeb84';
const white = '#fffbdc';

function relic(kind: Tactic['kind']) {
  const b = new Brush(34,40,17,36);
  if (kind==='roots') {
    // Bright root bulbs open away from the guardian's head.
    b.poly('#743e54', -5,-4, -8,-9, -5,-16, 2,-19, 7,-14, 8,-9, 1,-4);
    b.poly('#f4922b', -6,-9, -5,-15, 1,-18, 6,-14, 7,-10, 0,-5);
    b.oval('#ffdb55',-1,-12,5,4);
    b.oval(white,-2,-13,2,2);
    for (const sign of [-1,1]) {
      b.stroke('#9b5947',3,0,-6,5*sign,-3,10*sign,-3,13*sign,0);
      b.stroke(glow,1,0,-6,5*sign,-4,10*sign,-4,13*sign,-1);
      b.poly('#2c895c',0,-16,sign*4,-22,sign*11,-24,sign*10,-20,sign*6,-17);
      b.line('#bcf67c',sign*3,-18,sign*9,-22,2);
    }
    b.line('#cfef77',0,-18,-2,-25,2);
  } else if (kind==='gust') {
    b.poly('#a96542',-7,-1,-8,-15,-6,-20,-1,-19,0,-24,7,-29,9,-21,7,-14,2,-13,4,-11,0,-7);
    b.poly('#ffd243',-6,-3,-7,-14,-5,-19,0,-17,1,-23,6,-27,7,-20,5,-15,0,-14,3,-11,0,-9);
    b.poly(white,-5,-6,0,-19,6,-27,4,-20);
    b.line('#ffe58b',-9,-1,1,-15,2);
    b.line(white,-8,-2,2,-17);
    b.line('#f8a259',-6,-11,-2,-10);
    b.line('#f8a259',-5,-15,0,-13);
  } else {
    b.poly('#4269ae',-9,-8,-1,-33,6,-23,9,-6,1,-1);
    b.poly('#58cfe6',-8,-9,-1,-32,3,-25,1,-10,-1,-3);
    b.poly('#cafffb',-1,-31,0,-15,-7,-8);
    b.poly('#9bfbf5',3,-23,7,-8,3,-9);
    b.poly('#f9bd48',-10,-7,-5,-11,-1,-9,8,-14,8,-8,3,-3,-2,-2);
    b.poly(glow,-5,-9,0,-8,7,-13,3,-5,-1,-4);
    b.line(white,-6,-9,0,-7,2);
    b.line(white,0,-7,6,-11,2);
    b.line(white,1,-22,5,-26,2);
  }
  b.outline(ink);
  return b.finish();
}

function target(c: CanvasRenderingContext2D, x: number, y: number, r: number, t: number, ripe=true) {
  c.beginPath(); c.ellipse(x,y,r,r * .58,0,0,TAU);
  c.lineWidth=4; c.strokeStyle='#472b59'; c.stroke();
  c.lineWidth=2; c.strokeStyle=ripe?glow:'#a9fdff'; c.stroke();
  c.fillStyle=white;
  for (let q=0;q<4;q++) {
    const phase=t*1.89+TAU*q/4;
    c.fillRect(round(x+cos(phase)*r)-1,round(y+sin(phase)*r*.58)-1,3,3);
  }
}

export function drawTactic(c: CanvasRenderingContext2D, atlas: Atlas, b: Beast, a: Tactic, quiet: boolean) {
  const t=quiet?0:a.age;
  c.save();
  if (a.kind==='gulp') {
    const p=mouth(b);
    const x=round(p.x), y=round(p.y);
    const ripe=a.age>=a.span*.5;
    const color=ripe?glow:'#c6fbfd';
    c.strokeStyle=color;
    for(let i=0;i<5;i++){
      const q=1-((t*.62+i*.2)%1);
      const radius=30+q*120;
      c.globalAlpha=.4*(1-q);
      c.lineWidth=1;
      c.beginPath(); c.ellipse(x,y,radius,radius*.84,0,.76+t+i*.9,3.6+t+i*.9); c.stroke();
      for (let k=0;k<6;k++) {
        const angle=k*TAU/6+i*.95+q*.65;
        const px=x+radius*cos(angle), py=y+radius*sin(angle)*.84;
        c.globalAlpha=.76*(1-q);
        c.fillStyle=color;
        c.fillRect(round(px),round(py),2,2);
        c.beginPath(); c.moveTo(px,py); c.lineTo(px+cos(angle)*8,py+sin(angle)*7); c.stroke();
      }
    }
    c.globalAlpha=1;
    target(c,x,y,29,t,ripe);
  } else {
    const y=b.y-a.lift-11;
    const glyph=atlas.get('ward'+a.kind,()=>relic(a.kind));
    for (const p of a.wards) {
      if (p.broken) continue;
      const dx=p.x-b.x,dy=p.y-y-6;
      const count=Math.max(4,Math.floor(Math.hypot(dx,dy)/6));
      for (let i=0; i<count; i++) {
        const step=((i+t*7)%count)/count;
        c.fillStyle=i%3===0?white:glow;
        c.globalAlpha=.7;
        c.fillRect(round(b.x+dx*step),round(y+dy*step+sin(Math.PI*step)*4),2,2);
      }
      c.globalAlpha=1;
      target(c,p.x,p.y,16,t);
      c.fillStyle='#fff78baa';
      const h=round(p.y-2+1.5*sin(t*4+p.angle));
      paint(c,glyph,p.x,h,cos(p.angle)<0?-1:1,4);
      c.fillStyle=white;
      for (let j=0; j<5; j++) {
        const q=(j*.2+t*.73)%1;
        c.globalAlpha=1-q;
        const xx=round(p.x+sin(j*4.94+t*.75)*12);
        c.fillRect(xx,round(h-16-q*21),2,2);
      }
    }
  }
  c.restore();
}

/** A timed arc under the body matches the tinted health bar during the guard. */
export function guardArc(c: CanvasRenderingContext2D, b: Beast, a: Tactic) {
  c.save();
  const x=round(b.x),y=round(b.y-a.lift)-12;
  const hue=a.kind==='roots'?'#ffe975':a.kind==='gust'?'#d3b7fd':a.kind==='gulp'?'#99ffbf':'#a6ffff';
  c.beginPath();
  c.ellipse(x,y,b.r*1.36, b.r*.95,0,.12, .14+Math.PI*.91*(1-a.age/a.span));
  c.strokeStyle='#33234f'; c.lineWidth=4; c.stroke();
  c.strokeStyle=hue; c.lineWidth=2; c.stroke();
  c.restore();
}
