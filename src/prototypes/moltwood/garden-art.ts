import { Brush, paint } from './ink.ts';
import type { Atlas } from './ink.ts';
import { TAU, clamp } from './world.ts';
import type { Point } from './world.ts';
import type { Effect, Shot } from './game.ts';

type Ctx = CanvasRenderingContext2D;
const { cos, sin, round } = Math;
const deep = '#512342', petal = '#ff679b', light = '#ffe7c7';

/** A pointed rose blade has a different silhouette from a returning dart or a seed. */
function spine(heading: number,sun=false) {
  const b = new Brush(18,18,9,9);
  const a = heading * TAU / 24;
  function at(d: number, w: number): [number,number] {
    return [cos(a)*d-sin(a)*w,sin(a)*d+cos(a)*w];
  }
  b.poly(sun?'#a25221':'#b7346b',...at(-6,0),...at(-3,-3),...at(7,0),...at(-3,3));
  b.poly(sun?'#ffc13e':petal,...at(-4,0),...at(-2,-3),...at(6,0),...at(-2,1));
  b.line(light,...at(-2,-1),...at(6,0));
  b.line('#9ecb5e',...at(-5,0),...at(-6,2));
  b.dot('#fffeec',...at(3,0));
  b.outline(deep);
  return b.finish();
}

export function petalShot(c: Ctx, atlas: Atlas, s: Shot) {
  const heading = (round(Math.atan2(s.vy, s.vx) * 24 / TAU) + 24) % 24;
  const sun=s.hue==='#ffdd68';
  const art = atlas.get((sun?'sunseed':'rose') + heading, () => spine(heading,sun));
  c.globalAlpha = .34;
  paint(c,art,s.x-s.vx*.05,s.y-s.vy*.05,1,9);
  c.globalAlpha = 1;
  paint(c,art,s.x,s.y,1,9);
}

/** The shield opens into six petals in two concentric tiers, then scatters. */
export function blossom(c: Ctx, atlas: Atlas, p: Point, remaining: number, calm: boolean) {
  const q = 1-remaining;
  for(let i=0;i<12;i++){
    const angle = i * TAU/12 + (calm ? 0 : q * .72);
    const r = (i%2 ? 17 : 26) * (calm ? 1 : .32+.8*Math.sin(Math.min(1,q*1.85)*Math.PI/2)) + q*6;
    const art = atlas.get('rosePetal'+i, () => {
      const b = new Brush(25,25,12,12);
      const a = i*TAU/12;
      const pt = (d:number,w:number):[number,number]=>[d*cos(a)-w*sin(a),d*sin(a)+w*cos(a)];
      const w = i%2 ? 4 : 5;
      b.poly('#a4326e',...pt(-9,0),...pt(3,-w),...pt(9,-3),...pt(10,0),...pt(6,w),...pt(0,w));
      b.poly(petal,...pt(-6,0),...pt(3,-w+1),...pt(9,-1),...pt(5,w-1));
      b.line('#ffbfd1',...pt(-4,0),...pt(8,-1),2);
      b.line(light,...pt(8,-1),...pt(8,1));
      b.outline(deep);
      return b.finish();
    });
    paint(c,art,p.x+r*cos(angle),p.y-9+r*sin(angle)*.84,1,13);
  }
}

function bud() {
  const b = new Brush(12,10,6,5);
  b.poly('#477f58',-4,3,-5,-1,-2,-2,2,0,4,-2,4,2);
  b.line('#b4e783',-4,0,-2,1);
  b.oval('#ba3d75',0,-1,2,3);
  b.oval('#ff93b5',-1,-2,2,1);
  b.dot('#ffe4c5',0,-3);
  b.outline('#284b40');
  return b.finish();
}

/** Raised buds signal an armed bramble. The same leaves close around its catch. */
export function bramble(c: Ctx, atlas: Atlas, p: Point, radius: number, time: number, locked = false) {
  const art = atlas.get('bindBud',bud);
  const x=round(p.x),y=round(p.y);
  c.beginPath(); c.ellipse(x,y,radius,radius,0,0,TAU);
  c.fillStyle='#307d5868';c.fill();
  c.lineWidth=3; c.strokeStyle='#2f4236';c.stroke();
  c.lineWidth=1.5; c.strokeStyle='#b8ec67';c.stroke();
  const points = locked ? 5 : 7;
  for (let i=0;i<points;i++) {
    const a=i*TAU/points+.28+sin(time*2)*.08;
    const dx=radius*cos(a),dy=radius*sin(a);
    const px=x+dx,py=y+dy;
    const grow=2+sin(3*time+i*2)*1.25;
    c.beginPath();c.moveTo(px,py);
    c.quadraticCurveTo(px+dy*.3,py-dx*.3-grow,px+3,py-2-grow);
    c.lineWidth=2;c.strokeStyle='#63b954';c.stroke();
    paint(c,art,px+3,py-3-grow,dx>0?1:-1,5);
  }
}

export function gardenMark(c: Ctx, atlas: Atlas, effect: Effect, a: number, t: number, calm: boolean) {
  if (effect.cue==='briar') blossom(c,atlas,effect,a,calm);
  if (effect.cue==='bind') {
    const p=effect.target ?? effect;
    bramble(c,atlas,p,17 + (calm ? 0 : 10*clamp(1-(1-a)*4)),t,true);
  }
}

function bellFlower(frame:number) {
  const b=new Brush(40,36,20,30);
  const sway=[-1,0,1,0][frame];
  for(const side of [-1,1]){
    b.poly('#1e6649',0,0,side*8,2,side*15,-3,side*10,-5,side*5,-4);
    b.poly('#70c14d',side*2,-1,side*8,0,side*13,-3,side*9,-4);
    b.line('#d2ea62',side*5,-1,side*11,-3);
  }
  b.stroke('#30614a',3,0,0,-2,-8,sway,-13);
  b.stroke('#b5e95c',1,0,0,-2,-8,sway,-13);
  for(const side of [-1,1]) {
    b.line('#458852',-1,-4,side*8,-9,2);
    b.oval('#d15165',side*8,-9,3,3);
    b.oval('#ffa467',side*8,-10,2,2);
    b.dot(light,side*8-1,-11);
  }
  for(let i=0;i<6;i++){
    const a=i*TAU/6;
    const x=sway+cos(a)*5,y=-15+sin(a)*5;
    b.oval('#ce6d34',x,y,3.1);
    b.oval('#ffcf43',x,y-1,2.6);
    b.line(light,x-1,y-2,x+1,y-2);
  }
  b.oval('#7e3c4c',sway,-15,4);
  b.oval('#f79145',sway,-16,3);
  b.oval(light,sway-1,-17,1);
  b.outline('#284441');
  return b.finish();
}

export function flower(c:Ctx,atlas:Atlas,p:Point,time:number) {
  const frame=Math.floor(time*3+p.x)%4;
  c.fillStyle='#28544a66';
  c.beginPath();c.ellipse(p.x,p.y,16,5,0,0,TAU);c.fill();
  paint(c,atlas.get('sunBud'+frame,()=>bellFlower(frame)),p.x,p.y,1,6);
  for(let i=0;i<5;i++){
    const q=(time*.72+i*.2)%1;
    const x=round(p.x+sin(i*2+time+q)*(7+q*8));
    const y=round(p.y-11-q*20);
    c.fillStyle=i%2?light:'#ffda54';
    c.fillRect(x,y,1+Number(q<.4),1+Number(q<.6));
  }
}

