import { Brush, ink, paint } from './ink.ts';
import type { Atlas } from './ink.ts';
import { routePoint } from './comet.ts';
import type { Comet } from './comet.ts';
import { TAU } from './world.ts';
import type { Point } from './world.ts';

type Ctx = CanvasRenderingContext2D;
const { cos, sin, round } = Math;
const white = '#fffee2', foam = '#9afff0', dusk = '#363261';

/** Four scalloped wings. Each pair folds at a different rate around a lemon-white ruff. */
export function cometwing(frame: number, heading = 0) {
  const b = new Brush(64,52,32,35);
  const wide = [1,.79,.47,.25,.48,.81][frame%6];
  const rear = [.79,1,.82,.55,.33,.48][frame%6];
  const bob = [0,-1,-2,-1,1,1][frame%6];
  const y=(n:number)=>round(n+bob-4*(1-wide));
  for (const side of [-1,1]) {
    // The leading edge foreshortens as the courier banks into its route.
    const far = side === heading ? .77 : 1;
    const x=(n:number)=>round(n*side*wide*far);
    const z=(n:number)=>round(n*side*rear*far);
    b.poly(dusk,side*3,-6,z(18),-11,z(22),-6,z(20),2,z(17),4,z(18),10,z(13),7,z(9),8,z(6),4);
    b.poly('#3867a6',side*4,-5,z(19),-8,z(19),-2,z(15),2,z(16),7,z(12),5,z(8),6);
    b.poly('#66f6db',side*4,-5,z(15),-5,z(10),2,z(8),3);
    b.dot(white,z(16),1);b.dot(white,z(14),3);
    b.poly(dusk,side*2,-7,x(8),y(-18),x(19),y(-24),x(27),y(-25),x(27),y(-19),
      x(24),y(-16),x(24),y(-11),x(18),y(-8),x(13),y(-7));
    b.poly('#2476aa',side*3,-7,x(10),y(-17),x(19),y(-22),x(25),y(-23),
      x(24),y(-19),x(21),y(-16),x(22),y(-12),x(16),y(-9));
    b.poly('#40d3c5',side*4,-8,x(11),y(-16),x(21),y(-20),x(14),y(-10));
    b.line(foam,x(12),y(-17),x(23),y(-22));
    b.line(white,x(16),y(-19),x(20),y(-21));
    b.line('#2479a2',x(7),y(-9),x(19),y(-17));
    b.oval('#ffbb45',x(17),y(-14),wide*3,3);
    b.oval('#ffec84',x(17),y(-14),wide*2,2);
    b.dot(white,x(17),y(-15));
    b.dot(white,x(23),y(-20));
    b.dot(white,x(21),y(-18));
    b.line(dusk,z(15),4,z(21),10+bob,2);
    b.oval('#57dbc9',z(21),11+bob,1.4,2);
    b.dot(white,z(21),10+bob);
  }
  b.oval('#a64a43',0,0,5,7);
  b.oval('#ffd561',0,-2,4,7);
  b.line('#9e4d38',-4,0,4,0,2);
  b.line('#9e4d38',-3,4,3,4);
  for (const side of [-1,1]) {
    b.stroke(dusk,2,3*side,-10,6*side,y(-21),10*side,y(-22));
    b.oval('#ffb945',10*side,y(-22),2,2);
    b.dot(white,10*side,y(-23));
  }
  b.oval('#ed8038',0,-5,10,6);
  b.oval('#ffda63',0,-6,10,5);
  b.oval('#fffaa8',0,-9,8,6);
  b.oval('#743749',0,-11,8,7);
  b.oval(white,0,-12,8,6);
  b.box('#f3c088',-5,-9,11,2);
  for(const side of [-1,1]) {
    const eye = side*4 + heading*2;
    b.oval(ink,eye,-12,side===heading?1:2,3);
    b.dot(white,eye,-13);
    b.line('#f68475',side*5+heading,-9,side*7+heading,-9);
    b.box('#e2883e',side*6,1,2,3);
  }
  b.dot('#ac5846',heading*3,-10);
  b.box('#b65346',-6,3,13,8);
  b.box(white,-5,4,11,6);
  b.stroke('#d7924f',1,-5,4,0,7,5,4);
  b.oval('#db3757',0,7,1,1);
  b.dot('#ffb681',0,6);
  b.outline(ink);
  return b.finish();
}

function flash(c:Ctx,x:number,y:number,n:number) {
  c.fillRect(round(x)-n,round(y),n*2+1,1);
  c.fillRect(round(x),round(y)-n,1,n*2+1);
}

function butterfly(c:Ctx, atlas:Atlas, x:number, y:number, t:number, heading = 0) {
  const frame = Math.floor(t*16)%6;
  const image = atlas.get('cometwing'+frame+':'+heading,()=>cometwing(frame,heading));
  paint(c,image,x,y+sin(t*4)*2,1,17);
  c.fillStyle = white;
  for(let i=0;i<6;i++) {
    const p=(i/6+t*.67)%1;
    c.globalAlpha=1-p;
    flash(c,x+cos(i*5+t)*23,y+6+18*p,1);
  }
  c.globalAlpha=1;
}

function route(c:Ctx,path:Comet,scale:number,t:number) {
  const n=scale>1?34:round(path.span*11);
  c.save();
  for (let i=0;i<n;i++) {
    const q=(i+(t*2)%1)/n;
    const p=routePoint(path,q);
    const x=round(p.x/scale),y=round(p.y/scale);
    c.globalAlpha=scale>1?.98:.65;
    c.fillStyle=dusk;c.fillRect(x-1,y-1,3,3);
    c.fillStyle=foam;c.fillRect(x,y,2,2);
  }
  c.restore();
}

export function drawCometMap(c:Ctx,path:Comet,scale:number) {
  if (path.stage==='gone'||path.stage==='home') return;
  route(c,path,scale,0);
  c.save();
  for (const p of [path.from,path.to]) {
    c.beginPath(); c.arc(round(p.x/scale),round(p.y/scale),14,0,TAU);
    c.strokeStyle=dusk;c.lineWidth=5;c.stroke();
    c.strokeStyle=foam;c.lineWidth=2;c.stroke();
  }
  for (const p of path.gates) {
    if (p.caught) continue;
    c.fillStyle=dusk;c.fillRect(round(p.x/scale)-2,round(p.y/scale)-2,5,5);
    c.fillStyle=white;c.fillRect(round(p.x/scale)-1,round(p.y/scale)-1,3,3);
  }
  c.restore();
}

/** White diamond rings are for running through. Gold ground rings belong to the roosts. */
export function drawComet(c:Ctx, atlas:Atlas, path:Comet, t:number, visible:(p:Point)=>boolean, player:Point) {
  if (path.stage==='home'||path.stage==='gone') return;
  c.save();
  if (path.stage==='perched') {
    for (const p of [path.from,path.to]) {
      if (!visible(p)) continue;
      const phase=t*1.65+p.region;
      butterfly(c,atlas,p.x+cos(phase)*30,p.y-63+sin(phase)*6,t+p.region);
    }
  } else {
    route(c,path,1,t);
    for(const gate of path.gates) {
      if (!visible(gate)||gate.caught&&!gate.pulse) continue;
      const x=round(gate.x), y=round(gate.y);
      const r=gate.caught ? 22+24*(1-gate.pulse/.46) : 21+sin(t*6);
      c.globalAlpha=gate.caught ? gate.pulse/.46 : .94;
      c.beginPath(); c.ellipse(x,y,r,r*.73,0,0,TAU);
      c.strokeStyle=dusk;c.lineWidth=5;c.stroke();
      c.strokeStyle=foam;c.lineWidth=2.5;c.stroke();
      c.fillStyle='#9bfff94d';c.fill();
      c.fillStyle=white;
      for(let i=0;i<5;i++) {
        const phase=t*1.3+i*TAU/5;
        flash(c,x+cos(phase)*r,y+sin(phase)*r*.73,1);
      }
      c.beginPath();
      c.moveTo(x,y-15);c.lineTo(x+6,y-7);c.lineTo(x,y);c.lineTo(x-6,y-7);c.closePath();
      c.strokeStyle=dusk;c.lineWidth=3;c.stroke();
      c.fillStyle=white;c.fill();
      c.fillStyle='#279dbe';c.fillRect(x-1,y-11,2,7);
    }
    c.globalAlpha=1;
    if (visible(path.courier)) {
      const p=path.courier;
      c.beginPath();c.ellipse(p.x,p.y,16,6,0,0,TAU);c.fillStyle='#33234e52';c.fill();
      // Lift clear of the player's head at takeoff and when both are level.
      const gap=Math.hypot(p.x-player.x,(p.y-player.y-26)*.7);
      const lift=Math.max(0,1-gap/82);
      const height=path.progress>=1?63:36+39*lift;
      const side=path.to.x>=path.from.x ? 1 : -1;
      butterfly(c,atlas,p.x+side*22*lift+sin(t*2.9)*5,p.y-height,t,path.progress<1?side:0);
    }
  }
  c.restore();
}
