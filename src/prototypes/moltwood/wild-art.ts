import { Brush, ink, paint } from './ink.ts';
import type { Atlas } from './ink.ts';
import { kiteFlight } from './weir-art.ts';
import { school } from './comet.ts';
import { forms, offered, REST_RING, REST_TIME, ROOT_TIME, ROOT_TRAVEL } from './wild.ts';
import type { Wild } from './wild.ts';
import type { Game, Hero } from './game.ts';
import type { Family } from './traits.ts';
import type { Point } from './world.ts';
import { clamp, sq, TAU } from './world.ts';

const {round,sin,cos}=Math;
type Ctx=CanvasRenderingContext2D;
const cream='#fffad0', pear='#ffd24e', saffron='#f78e32';
const dark='#233b54';
function glint(c:Ctx,x:number,y:number,r:number,color=cream) {
  x=round(x);y=round(y);
  c.fillStyle=color;
  c.fillRect(x-r,y,2*r+1,1);c.fillRect(x,y-r,1,2*r+1);
}

function sunflower(b:Brush,x:number,y:number,r:number,twist:number) {
  for(let i=0;i<8;i++) {
    const a=i*TAU/8+twist;
    const px=x+round(cos(a)*r), py=y+round(sin(a)*r);
    b.oval(i%2?saffron:'#ffbf36',px,py,round(r*.52),round(r*.52));
    b.oval(i%2?pear:'#ffed72',px,py-1,round(r*.35),round(r*.35));
  }
  b.oval('#8d4253',x,y,r*.84,r*.84);
  b.oval('#bc5540',x,y-1,r*.62,r*.6);
  for(const side of [-1,1])b.dot('#ffd46b',x+side,y-1);
  b.dot('#722e42',x,y+1);
}

/** A large moving emblem that reads from the map down to a single world pixel. */
export function crest(family:Family,pose=0) {
  const b=new Brush(40,40,20,20);
  const tilt=pose-1;
  if(family==='Hunter'){
    for(const side of [-1,1]) {
      b.oval('#b33339',side*4,3,5,5);
      b.oval('#fc692e',side*4,2,4,4);
      for(const i of [0,1]){
        const x=side*(4+i*6),y=-8+i*5;
        b.oval('#bd4139',x,y,3,4);
        b.oval('#ff7852',x,y-1,2,3);
        b.line(pear,x-1,y-3,x,y-3);
      }
    }
    b.oval('#dd4238',0,5,5,4);
    b.oval('#ff8e35',0,3,5,4);
    b.poly(pear,-3,6,-4,1,-2,2,0,-4+tilt,3,3,4,1,3,6);
    b.oval(cream,0,5,1,2);
  }else if(family==='Skipper'){
    b.poly('#2c5d83',-9,11,-8,0,1,-10,11,-13,10,-3,2,5);
    b.poly('#38b9c5',-7,6,-6,-2,2,-10,11,-13,8,-6,4,-2);
    b.poly('#6df7e7',-6,5,0,-4,10,-11,6,-1,1,3);
    b.line('#337899',0,1,7,0);
    b.line(dark,-5,2,-5,-5);
    b.line(cream,-11,13,7,-8,2);
    b.stroke('#2d94af',2,-2,11,5,10,10,6+tilt,12,7);
    b.line('#a5f5f2',0,9,6,8);
  }else if(family==='Keeper'){
    b.poly('#663c45',-11,-8,0,-12,11,-8,9,5,0,13,-9,5);
    b.poly('#cc8747',-10,-8,0,-11,10,-8,7,4,0,11,-7,4);
    b.poly('#406f57',-8,-6,0,-9,8,-6,6,3,0,9,-6,3);
    b.poly('#6dac49',0,7,-5,2,-6,-5,0,-8,6,-5,5,2);
    b.poly('#b3dc4d',0,5,-4,1,0,-7,4,1);
    b.line('#2b6354',0,5,0,-2);b.stroke('#51803b',1,-4,-2,0,2,4,-2);
    b.line(cream,-9,-8,-3,-10);
  }else{
    b.stroke('#367965',3,-2,8,0,15,4,10);
    b.poly('#84c847',-2,14,-8,14,-12,8,-6,9);
    b.poly('#6bb552',1,13,5,9,12,8,8,13);
    sunflower(b,0,-2,7,tilt*.1);
  }
  b.outline(ink);
  return b.finish();
}

/** Each mantle grows behind the ordinary mutations. Ears and face are painted last. */
export function mantle(b:Brush,form:Family,pose:number,leap:boolean) {
  const phase=pose*Math.PI*.25;
  const bob=round(2*sin(phase));
  if(form==='Hunter') {
    const x=-21+round(2*cos(phase)),y=(leap?-17:-23)+bob;
    b.stroke('#ae3c42',10,-7,-8,-17,-12,x,y+4,x+3,y-1);
    b.stroke('#fb7337',7,-7,-9,-16,-13,x,y+4,x+4,y-1);
    b.poly('#ffc439',x-2,y+3,x-3,y-3,x+2,y-2,x+6,y-7,x+6,y-3,x+9,y-4,x+5,y+3);
    b.poly(cream,x,y+3,x+1,y-1,x+4,y-2,x+3,y+2);
    b.line('#fca643',x-1,y-7,x+1,y-9);
  } else if(form==='Skipper') {
    const tip=leap?-17:-26+bob;
    b.poly('#285480',-9,-5,-25,-11,-28,-18,-20,-14,-25,tip,-24,tip-6,-14,-19,-5,-15);
    b.poly('#279594',-8,-8,-24,-12,-26,-16,-18,-13,-23,tip,-23,tip-4,-10,-16);
    b.poly('#61dfdf',-9,-10,-19,-16,-23,tip-3,-16,tip+3,-8,-14);
    b.line(cream,-12,-14,-21,tip,1);
    b.line('#9cffff',-20,-13,-23,-13);
  } else if(form==='Keeper'){
    for(const i of [0,1,2]) {
      const x=-18+i*7,y=-15-i*3+round(sin(phase+i));
      b.poly('#673e4a',x-4,y+6,x-6,y-3,x-10,y-9,x-4,y-8,x+4,y-2,x+6,y+6);
      b.poly('#bc7848',x-3,y+5,x-4,y-5,x-8,y-8,x-3,y-7,x+3,y-1,x+4,y+5);
      b.poly('#7daa52',x-4,y-4,x-5,y-10,x+3,y-5,x+2,y);
      b.line('#d9ef79',x-4,y-8,x+1,y-4);
    }
  } else {
    const x=-16+bob,y=-24+round(cos(phase));
    b.line('#3b7742',x,y,-11,-9,3);
    b.poly('#77be48',x+2,y+9,x-4,y+4,x-7,y+5,x-5,y+9);
    sunflower(b,x,y,5,phase*.22);
  }
}

function circle(c:Ctx,p:Point,r:number,tint:string,width=1,fraction=1) {
  c.lineWidth=width;c.strokeStyle=tint;
  c.beginPath();c.arc(round(p.x),round(p.y),r,-Math.PI*.5,TAU*fraction-Math.PI*.5);c.stroke();
}

export function wildGround(c:Ctx,a:Atlas,g:Game,t:number,visible:(p:Point,pad:number)=>boolean) {
  const h=g.hero,w=g.wild,k=g.kite;
  c.save();
  if(k && !g.boss && (k.aim || visible(k.perch,36)))kiteFlight(c,a,k,t);
  if(w && !w.form && !g.boss && w.formsReady) {
    for(const roost of g.land.sites) {
      if(!visible(roost,114)||!offered(g,roost))continue;
      const family=school(roost),color=forms[family].hue;
      const token=a.get('crest'+family,()=>crest(family));
      c.globalAlpha=roost.awake?1:.85;
      const headY=round(roost.y-59+sin(t*4)*2);
      c.fillStyle=ink;c.beginPath();c.arc(roost.x,headY,17,0,TAU);c.fill();
      circle(c,{x:roost.x,y:headY},17,color,2);
      paint(c,token,roost.x,headY,1,20);
      if(!roost.awake)continue;
      circle(c,roost,REST_RING,ink,3);circle(c,roost,REST_RING,color);
      for(let i=0;i<4;i++) {
        const angle=t*.65+TAU*i/4;
        glint(c,roost.x+cos(angle)*REST_RING,roost.y+sin(angle)*REST_RING,2,cream);
      }
      if(w.near===roost && w.rest)circle(c,roost,REST_RING,cream,4,w.rest/REST_TIME);
    }
  }
  c.globalAlpha=1;
  if(w?.print) {
    const p=w.print;
    c.globalAlpha=clamp(p.ttl*2);
    circle(c,p,19,'#822c52',2);circle(c,p,18,'#ffcd60');
    paint(c,a.get('crestHunter',()=>crest('Hunter')),p.x,p.y,1,20);
    for(let i=0;i<5;i++)glint(c,p.x+sin(i*2+t)*13,p.y-6-((t*25+i*6)%23),i%2,pear);
  }
  const feather=w?.feather??k?.feather;
  if(feather) {
    const p=feather;
    c.globalAlpha=clamp(p.ttl*2);
    circle(c,p,16,dark,3);circle(c,p,16,'#8bfff5');
    paint(c,a.get('crestSkipper',()=>crest('Skipper')),p.x,p.y+sin(t*7)*2,1,20);
    for(let i=1;i<=3;i++)glint(c,p.x-h.aim.x*(18+i*5),p.y-h.aim.y*(18+i*5),1,'#83f6fd');
  }
  if(w?.stump && visible(w.stump,24)) {
    const p=w.stump;
    c.globalAlpha=.88;
    const stump=a.get('bark stump',()=>{
      const b=new Brush(34,27,17,22);
      b.poly('#794150',-14,1,-9,-5,-9,-13,9,-13,10,-4,14,1,5,1,1,3,-5,1);
      b.line('#b06a3f',-8,-9,-9,-2,3);
      b.oval('#d18c4d',0,-12,10,4);b.oval('#ffdd95',0,-12,7,3);b.oval('#b9684f',1,-12,4,1);
      b.outline(ink);return b.finish();
    });
    paint(c,stump,p.x,p.y,1,5);
    circle(c,p,19,'#c3ea88',2,clamp(Math.sqrt(sq(h,p))/ROOT_TRAVEL));
  }
  c.globalAlpha=1;
  for(const p of g.blooms)if(p.sun && visible(p,29)) {
    circle(c,p,19,'#765342',2);circle(c,p,18,pear);
    paint(c,a.get('crestGatherer',()=>crest('Gatherer')),p.x,p.y-5+sin(t*6),1,20);
    glint(c,p.x+cos(t*5)*17,p.y-10+sin(t*5)*11,2,cream);
  }
  c.restore();
}

export function wildAura(c:Ctx,a:Atlas,w:Wild|null,h:Hero,t:number,ride=w?.ride??0) {
  c.save();
  if(ride && !h.leap) {
    const frame=Math.floor(t*15)%8;
    c.globalAlpha=clamp(ride*3)*clamp(Math.hypot(h.vx,h.vy)/68);
    const dx=h.aim.x,dy=h.aim.y;
    for(const side of [-1,1]) {
      for(let j=0;j<16;j++) {
        const d=7+j*2;
        const q=side*(6+sin(t*14+j*.35)*2+j*.53);
        const x=round(h.x-d*dx-q*dy),y=round(h.y-d*dy+q*dx);
        c.fillStyle=j%4?'#42e3ef':'#dfffff';c.fillRect(x-1,y-1,3,2);
      }
    }
    c.globalAlpha=clamp(ride*3);
    paint(c,a.get('kite wave'+frame,()=>waveSprite(frame)),h.x,h.y,h.face,8);
  }
  if(w && w.root>0) {
    const height=w.root/ROOT_TIME;
    for(const side of [-1,1]) {
      const shield=a.get('crestKeeper',()=>crest('Keeper'));
      c.globalAlpha=clamp(height*1.5);
      paint(c,shield,h.x+side*(13+6*height),h.y+7-height*14,side,20);
    }
  }
  if(w?.form && w.flourish>0) {
    const color=forms[w.form].hue;
    const q=w.flourish/1.26;
    c.globalAlpha=clamp(q*3);
    if(t && q>.24) {
      const form=w.form;
      c.globalAlpha=clamp((q-.24)*2);
      paint(c,a.get('crest'+form,()=>crest(form)),h.x,h.y-41-14*(1-q),1,20);
      c.globalAlpha=clamp(q*3);
    }
    for(let i=0;i<16;i++) {
      const angle=TAU*i/16+.52*t, r=21+(1-q)*38;
      glint(c,h.x+r*cos(angle),h.y-15+r*sin(angle),i%3?1:3,i%2?color:cream);
    }
  }
  c.restore();
}

/** The leading lip curls over, then splits into three beads. A moving wake
 * trails behind the actual velocity, matching the dart response zone. */
export function waveSprite(frame:number) {
  const b=new Brush(64,34,32,26);
  const curl=[0,1,3,5,4,3,2,1][frame];
  b.poly('#2068a0',-23,-3,-10,0,5,-1,15,-5,23,-7,21,1,14,4,-10,4,-26,1);
  b.poly('#208fc1',-26,-1,-17,-5,-6,-1,8,-3,15,-8,22,-7,17,3,-16,3);
  b.stroke('#38bad8',6,8,-2,15,-6,19,-12,18,-14,16,-15);
  b.stroke('#4fe2df',4,0,1,12,-4,17,-10,15+curl,-13,12+curl,-14);
  b.poly('#6ff4e9',-24,0,-18,-6,-17,-3,-12,-2,-13,-6,-6,-2,5,1,-16,2);
  b.stroke('#d6fff9',2,10,-5,15,-10,14+curl,-13,9+curl,-12);
  b.line('#a1ffeb',-17,3,-5,3);
  b.line(cream,-23,0,-17,-3);
  b.box('#f3ffff',20+frame%4,-16-curl,2,2);
  b.box('#beffff',23,-8-frame%4,3,2);
  b.line('#5fcee5',-15,-8,-19,-8+frame%3);
  b.outline('#294d73');
  return b.finish();
}

export function sparkSprite(frame:number) {
  const b=new Brush(22,27,11,23);
  const x=[0,2,3,-1,-2,0][frame],y=[-13,-17,-19,-17,-14,-10][frame];
  b.oval('#c33349',0,-5,7,6);
  b.poly('#eb4534',-6,-6,-5,-14,-3,-11,x,y,x+4,-10,6,-12,5,-4);
  b.oval('#ff8b26',0,-5,5,5);
  b.poly('#ffb732',-4,-5,x,y+5,0,-8,3,-10,4,-4);
  b.oval('#ffeb66',0,-4,3,4);
  b.oval(cream,0,-3,2,2);
  b.dot(pear,x-3,-18);
  b.outline('#813048');
  return b.finish();
}

export function wildMark(c:Ctx,a:Atlas,p:Point,kind:string,left:number,calm:boolean) {
  const q=1-left;
  c.save();
  c.globalAlpha=clamp(left*2);
  if(kind==='surf') {
    const lift=calm?.5:1-left*left;
    const r=14+lift*20;
    for(let i=0;i<7;i++) {
      const angle=TAU*i/7+.18;
      const x=round(p.x+cos(angle)*r),y=round(p.y+sin(angle)*r*.48-8-lift*13);
      c.fillStyle='#2287c8';c.fillRect(x-2,y,5,4);
      c.fillStyle='#84fff0';c.fillRect(x-1,y-2,4,5);
      glint(c,x-2,y-2,2,'#faffdf');
    }
    c.restore();
    return;
  }
  for(let i=0;i<9;i++) {
    const phase=TAU*i/9;
    const life=calm?.6:q;
    const r=kind==='ignite'?17+42*(1-(1-life)**3):12+26*life;
    const x=p.x+cos(phase)*r,y=p.y+sin(phase)*r*(kind==='ignite'?1:.7);
    if(kind==='ignite') {
      const frame=(i+Math.floor(life*11))%6;
      paint(c,a.get('cinder'+frame,()=>sparkSprite(frame)),x,y,i%2?1:-1,4);
      glint(c,x+4,y-8-life*16,1,pear);
    } else {
      const bark=kind==='brace';
      c.fillStyle=bark?'#925537':'#ef8d3c';
      c.fillRect(round(x-3),round(y-7),6,4);
      c.fillStyle=bark?'#c3ec73':'#ffda4e';
      c.fillRect(round(x-2),round(y-8),5,3);
      glint(c,x+3,y-9,1);
    }
  }
  c.restore();
}

