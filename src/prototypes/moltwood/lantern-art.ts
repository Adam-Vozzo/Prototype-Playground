import { Brush, ink, paint, sheet } from './ink.ts';
import type { Atlas, Sheet } from './ink.ts';
import { CROSSING, KIT_RING, lampRise, TEND_TIME } from './lantern.ts';
import type { Kit, Lantern } from './lantern.ts';
import { clamp, sq, TAU } from './world.ts';
import type { Point } from './world.ts';

type Ctx=CanvasRenderingContext2D;
const {sin,cos,round}=Math;
const moon='#fff7d6', haze='#b3f9ff', honey='#ffd054', sky='#67cfef', plum='#432348';
const coats=[
  ['#403767','#665785','#a887bc','#e5bce4'],
  ['#2a4369','#476b94','#74b6c2','#c2e7c8'],
  ['#572e4b','#9c4947','#db734c','#f5b871'],
];

/** A sleeping kit tucks its muzzle under its own tail. The same markings
 * unfurl when the kit stands up to catch the first spark on its paw. */
export function kitSprite(coat:number,awake:boolean,frame:number) {
  const b=new Brush(60,48,30,42);
  const [dark,fur,mid,rim]=coats[coat];
  const raised=awake?[0,2,3,1][frame]:frame%2;
  const hx=awake?5:4, hy=awake?-16-raised:-10-raised;
  if(awake) {
    const tip=-17-raised;
    b.stroke(dark,8, -10,-6,-17,-7,-21,-13,-20,tip);
    b.stroke(mid,5, -11,-7,-18,-9,-20,tip);
    b.line(dark,-23,-12,-18,-13,3);
    b.oval(moon,-20,tip-1,4,4);
    b.line('#ffdca2',-23,tip+1,-20,tip+2,2);
  }
  b.oval(dark,-5,-8-raised,12,8);
  b.oval(fur,-6,-9-raised,11,7);
  b.oval(mid,-7,-11-raised,9,5);
  b.line(rim,-13,-13-raised,-7,-15-raised,2);
  b.oval(dark,-9,-3,5,3);
  b.oval(fur,-9,-4,4,3);
  b.oval('#f8c391',-7,-1,2,1);
  if(awake){
    b.oval('#ffce92',4,-8,7,7);
    b.oval(moon,3,-9,6,6);
    b.oval(dark,7,-2,4,2);
    b.oval(moon,7,-2,3,1);
  }
  for(const side of [-1,1]){
    const x=hx+side*8,y=hy-(awake?8:5);
    b.oval(dark,x,y,5,5);
    b.oval(mid,x+side,y-1,4,4);
    b.oval('#f09b88',x,y+1,3,3);
    b.dot(moon,x-1,y-4);
  }
  b.oval(dark,hx,hy,11,9);
  b.oval(fur,hx,hy-1,11,8);
  b.oval(mid,hx,hy-4,9,5);
  b.oval('#efab83',hx+1,hy+4,11,5);
  b.oval(moon,hx+1,hy+3,11,5);
  for(const s of [-1,1]){
    const x=hx+1+s*6;
    b.oval(dark,x,hy,4,4);
    b.line(dark,x+s*2,hy-3,x+s*5,hy,2);
    if(awake&&frame!==3) {
      b.oval(ink,x,hy,2,3);
      b.dot(moon,x+1,hy-2);
      b.dot(honey,x,hy+1);
    }else b.stroke('#fff1b5',1,x-2,hy,x,hy+1,x+2,hy);
    b.line('#ee897a',x+s,hy+4,x+3*s,hy+4,2);
  }
  b.poly(moon,hx-4,hy-8,hx,hy-12,hx+4,hy-8,hx+2,hy+3,hx-1,hy+3);
  b.oval(plum,hx+1,hy+2,2,1);
  b.dot('#fbac94',hx,hy+1);
  if(awake) {
    b.stroke(ink,1,hx-1,hy+5,hx+1,hy+6,hx+3,hy+5);
    b.line(fur,1,-7,1,-3,4);
    b.oval(moon,2,-3,2,2);
    const y=-8-raised*2;
    b.line(dark,9,-6,15,y,4);
    b.oval(moon,15,y,2,2);
    b.dot('#eea67e',15,y-1);
    b.line('#86b865',hx,hy-11,hx+4,hy-14,2);
    b.poly(honey,hx,hy-18,hx+2,hy-15,hx+6,hy-14,hx+2,hy-12,hx,hy-10,hx-2,hy-13,hx-5,hy-14,hx-2,hy-15);
    b.oval(moon,hx,hy-14,1,1);
  } else {
    b.stroke(dark,8,-14,-9,-19,-5,-11,-3,-3,-3);
    b.line(fur,-16,-5,-5,-4,6);
    b.line(mid,-16,-7,-6,-6,2);
    b.line(dark,-11,-7,-13,-2,3);
    b.oval(moon,-4,-4,4,3);
    b.dot('#ffeda2',-2,-6);
    b.oval('#ffe5bd',10,-2,3,2);
  }
  b.outline(ink);
  return b.finish();
}

export function lampSprite(lit:boolean,gold:boolean,frame:number,rise=0) {
  const b=new Brush(46,69+rise,23,63);
  const edge=lit?honey:sky, core=lit?moon:haze;
  b.oval('#3b4554',9,-2+rise,7,3);
  b.oval('#6e7772',9,-3+rise,6,2);
  b.line('#c0d5ab',7,-4+rise,10,-4+rise);
  b.stroke('#542f4d',5,11,-4+rise,13,-29,11,-42,6,-47,0,-47,-2,-44);
  b.stroke('#a7674b',3,10,-5+rise,12,-30,10,-41,6,-46,0,-46,-2,-44);
  b.stroke('#f7ac5c',1,10,-7+rise,11,-31,9,-40,6,-45,0,-45);
  if(rise>=10){
    b.poly('#4b884c',10,rise-5,4,rise-12,2,rise-15,7,rise-14,11,rise-9);
    b.line('#c2eb71',4,rise-14,9,rise-9);
    b.oval('#c74f48',8,rise-12,2,2);
    b.dot(honey,7,rise-13);
  }
  b.line('#bc713f',-2,-46,-2,-39,2);
  for (const s of [-1,1]) {
    const x=11+s*6;
    b.poly('#22716b',11,-12,x,-21,x+s*3,-22,x+s*2,-15,11,-9);
    b.line('#84cb7e',11,-11,x+s*2,-21);
  }
  // Metal scallops bracket a teardrop of cool glass or a living flame.
  b.oval('#492855',-2,-31,9,10);
  b.oval(lit?'#df6336':'#4267a8',-2,-31,8,9);
  b.oval(lit?'#ff9136':'#368dca',-2,-32,7,7);
  b.line(edge,-8,-34,-8,-31);
  b.line(core,3,-35,4,-32);
  b.box('#b37145',-8,-41,13,3);b.box('#f7cd70',-6,-41,8,1);
  b.box('#7a4446',-7,-23,11,3);b.box('#f8ba57',-5,-22,7,1);
  b.poly(edge,-2,-37-frame,-6,-30,-4,-26,-1,-25,2,-27,2,-31);
  b.oval(core,-2,-29,2,3);
  if(gold) {
    b.poly(honey,-2,-56,0,-52,4,-50,0,-48,-2,-44,-4,-48,-8,-50,-4,-52);
    b.oval(moon,-2,-50,2,2);
  }
  b.outline(ink);
  return b.finish();
}

function star(c:Ctx,x:number,y:number,r:number,tint:string) {
  x=round(x);y=round(y);
  c.fillStyle=tint;c.fillRect(x-r,y,r*2+1,1);c.fillRect(x,y-r,1,r*2+1);
  c.fillStyle=moon;c.fillRect(x,y,1,1);
}

export function kitCamp(c:Ctx,a:Atlas,path:Lantern,k:Kit,hero:Point,t:number) {
  const near=path.near===k;
  const ready=path.origin!==null;
  const phase=t*4.6+k.number*3;
  const blink=k.lit && (k.joy>.1||t===0) ? 1 : Math.floor(phase)%4;
  const x=round(k.x),y=round(k.y);
  c.save();
  if(!k.lit) {
    c.beginPath();c.arc(x,y,KIT_RING,0,TAU);
    c.fillStyle=ready?'#9ceeff1b':'#2b1d481c';c.fill();
    c.strokeStyle='#33204c';c.lineWidth=3;c.stroke();
    c.strokeStyle=ready?'#92fffc':'#98bfec';c.lineWidth=1;c.stroke();
    if(near && path.tending>0){
      c.beginPath();c.arc(x,y,KIT_RING,-Math.PI/2,TAU*path.tending/TEND_TIME-Math.PI/2);
      c.strokeStyle=moon;c.lineWidth=4;c.stroke();
    }
    for(let i=0;i<4;i++){
      const a=i*TAU/4+phase*.08;
      star(c,x+KIT_RING*cos(a),y+KIT_RING*sin(a),ready?2:1,haze);
    }
  } else {
    const radius=k.gold?116:82;
    const pulse=clamp(1-k.joy/1.45);
    for(let i=0;i<29;i++) {
      const theta=TAU*i/29+.02*phase;
      const r=radius*(.95+sin(phase+i)*.025);
      c.globalAlpha=.65+.2*cos(i*13+phase);
      star(c,x+r*cos(theta),y+r*sin(theta),i%4===0?1:0,honey);
      if(k.joy>0) {
        c.globalAlpha=clamp(1-pulse)*.96;
        const d=radius*pulse;
        star(c,x+d*cos(theta),y+d*sin(theta)-16*pulse,i%3?1:2,moon);
      }
    }
    c.globalAlpha=1;
  }
  const side=k.number%2?1:-1;
  const px=x-side*19,py=y-7;
  c.fillStyle='#27183f80';
  c.beginPath();c.ellipse(x,y,33,8,0,0,TAU);c.fill();
  const rise=lampRise(k);
  const lamp=a.get('camp'+Number(k.lit)+Number(k.gold)+blink%2+'-'+rise,()=>lampSprite(k.lit,k.gold,blink%2,rise));
  const pole=x+side*23;
  const overlap=Math.hypot(pole-hero.x,py-19-rise-hero.y);
  const clear=clamp((overlap-13)/23);
  c.globalAlpha=k.lit?.76+.24*clear:.36+.64*clear;
  paint(c,lamp,pole,py,side,6);
  c.globalAlpha=1;
  const animal=a.get('kit'+k.coat+Number(k.lit)+blink,()=>kitSprite(k.coat,k.lit,blink));
  const hop=k.joy>.45 ? 13*Math.sin((k.joy-.45)*Math.PI)**2 : 0;
  const shiver=!k.lit&&blink===0 ? sin(t*33)*1.3:0;
  paint(c,animal,px+shiver,py-hop,side,6);
  if(k.chirp>0 || k.joy>0) {
    const r=round(k.chirp>0?1+3*k.chirp:2+sin(phase));
    star(c,px+side*9,py-hop-(k.lit?37:28),r,k.lit?honey:haze);
  }
  if(k.heart>0) {
    const sx=px+side*7,sy=round(py-hop-46+9*k.heart);
    c.globalAlpha=clamp(k.heart*3);
    c.fillStyle=plum;
    c.fillRect(sx-5,sy-3,11,5);c.fillRect(sx-3,sy,7,4);c.fillRect(sx-1,sy+3,3,3);
    c.fillStyle='#ff8789';
    c.fillRect(sx-4,sy-2,4,3);c.fillRect(sx+1,sy-2,4,3);
    c.fillRect(sx-2,sy,6,3);c.fillRect(sx,sy+2,1,2);
    c.fillStyle=moon;c.fillRect(sx-3,sy-2,2,1);
    c.globalAlpha=1;
  }
  if(!k.lit&&near&&ready&&path.tending>0) {
    const q=path.tending/TEND_TIME;
    for(let i=0;i<3;i++) {
      const u=clamp(q*1.3-i*.15);
      star(c,hero.x+(px-hero.x)*u,hero.y-19+(py-hero.y)*u-17*sin(u*Math.PI),2,honey);
    }
  }
  c.restore();
}

/** A full wick draws the three stray sparks into one little traveling lantern. */
export function wickSprite(gold:boolean,frame:number) {
  const b=new Brush(24,28,12,22);
  const mid=gold?'#fa9533':'#3aaad4',edge=gold?'#ffdf54':'#7df6ff';
  b.stroke('#67344b',2,-2,-13,-3,-16,0,-18,3,-16,2,-13);
  b.line('#ffdc7a',-1,-18,2,-17);
  b.oval('#69324e',0,-8,6,6);
  b.oval(gold?'#df5338':'#2957a5',0,-8,5,5);
  b.oval(mid,0,-8,4,4);
  b.poly(edge,0,-13-frame,-3,-8,-1,-5,1,-5,3,-8);
  b.oval(moon,0,-8,1,2);
  b.box('#bc6440',-4,-14,9,2);
  b.line(honey,-3,-14,1,-14);
  b.box('#a04a40',-4,-3,9,2);
  b.line(honey,-2,-3,2,-3);
  b.dot(moon,-3,-9);
  b.outline('#391e3d');
  return b.finish();
}

export function carriedLight(c:Ctx,a:Atlas,path:Lantern,h:Point,t:number,wick:Point|null) {
  const lit=path.reach>=CROSSING;
  const color=lit?honey:haze;
  if(wick) {
    const u=path.tending/TEND_TIME;
    const {x,y}=wick;
    const frame=Math.floor(t*7)%2;
    const lamp=a.get('wick'+Number(lit)+frame,()=>wickSprite(lit,frame));
    c.save();
    c.globalAlpha=clamp((1-u)*3);
    paint(c,lamp,x,y,1,6);
    star(c,x+7*cos(t*5),y-8+5*sin(t*5),1,color);
    c.restore();
    return;
  }
  for(let i=0;i<path.sparks;i++){
    const ph=t*2.3+TAU*i/3;
    const x=round(h.x+24*cos(ph)),y=round(h.y-15+19*sin(ph));
    c.fillStyle=plum;c.fillRect(x-2,y-2,5,5);
    c.fillStyle=color;c.fillRect(x-1,y-2,3,4);
    c.fillRect(x+1,y-3,1,1);
    c.fillStyle=moon;c.fillRect(x,y,1,1);
  }
}

export function lampMap(c:Ctx,path:Lantern,scale:number,h:Point) {
  for(const k of path.kits){
    const x=round(k.x/scale),y=round(k.y/scale);
    c.save();
    if(k.lit) {
      c.beginPath(); c.arc(x,y,(k.gold?116:82)/scale,0,TAU);
      c.fillStyle='#ffe4897c';c.fill();
    }
    const p=path.origin||h;
    const far=path.reach>=CROSSING || sq(k,p)>=CROSSING**2;
    c.translate(x,y);
    c.fillStyle=plum;c.fillRect(-8,-6,17,13);c.fillRect(-5,-8,11,2);c.fillRect(-2,-10,5,2);
    c.fillRect(-5,6,11,3);
    c.fillStyle=k.lit?honey:far?'#ffb763':haze;c.fillRect(-6,-4,13,9);
    c.fillStyle=plum;c.fillRect(-2,-2,5,5);c.fillRect(0,-3,2,2);
    c.fillStyle=moon;c.fillRect(-1,0,3,2);c.fillRect(-3,-7,7,1);
    if(k===path.goal){c.strokeStyle=moon;c.lineWidth=1.7;c.beginPath();c.arc(0,0,11,0,TAU);c.stroke();}
    c.restore();
  }
}

/** A keepsake made from this run's actual coats and Rye's final shape. */
export function lanternPortrait(path:Lantern,rye:Sheet,pose=0) {
  const out=sheet(258,87),c=out.getContext('2d')!;
  out.className='mw-entourage';
  out.setAttribute('aria-label',path.lit+' kits awake, '+path.gold+' with gold light');
  c.imageSmoothingEnabled=false;
  const sky=c.createLinearGradient(0,0,0,74);
  sky.addColorStop(0,'#20183b');sky.addColorStop(1,'#396f7d');
  c.fillStyle=sky;c.fillRect(0,0,out.width,out.height);
  for(let i=0;i<44;i++) {
    const x=(i*91+11)%257,y=(i*157+4)%54;
    c.globalAlpha=.38+.3*sin(i+pose*.78);
    star(c,x,y,i%5?0:1,i%2?haze:honey);
  }
  c.globalAlpha=1;
  c.translate(0,9);
  // Two slopes of tiny spruce behind the keepsake, darker near the edges.
  for(let i=0;i<30;i++) {
    const x=9*i,base=52-Math.abs(x-129)*.09;
    const height=8+(i*127%13);
    c.fillStyle=i%3?'#21385b':'#264861';
    for(let row=0;row<height;row+=2){
      const width=1+Math.floor(row/3);
      c.fillRect(x-width,round(base-height+row),width*2+1,4);
    }
  }
  c.fillStyle='#224155';c.beginPath();c.ellipse(129,76,170,37,0,0,TAU);c.fill();
  c.fillStyle='#2c5961';c.beginPath();c.ellipse(129,79,160,32,0,0,TAU);c.fill();
  for(let i=0;i<6;i++) {
    const k=path.kits[i], side=i%2?-1:1;
    const pair=i>>1;
    const x=129-side*(37+pair*31),y=63-pair*5;
    c.fillStyle='#162c46';c.beginPath();c.ellipse(x,y,20,5,0,0,TAU);c.fill();
    if(!k){star(c,x,y-6,2,haze);continue;}
    c.globalAlpha=k.lit?1:.56;
    const f=(pose+i*3)%8;
    paint(c,kitSprite(k.coat,k.lit,f===7?3:Math.min(2,f>>1)%3),x,y,side,6);
    c.globalAlpha=1;
    if(k.lit) {
      const sx=x+side*4,sy=y-43;
      const color=k.gold?honey:haze;
      c.fillStyle='#9d6872';c.fillRect(sx,-9,1,sy+7);
      c.fillStyle=k.gold?'#a95136':'#39699a';
      c.fillRect(sx-4,sy-4,9,9);
      c.fillStyle=color;c.fillRect(sx-3,sy-4,7,8);c.fillRect(sx-4,sy-2,9,4);
      c.fillStyle=moon;c.fillRect(sx-1,sy-3,2,4);
      c.fillStyle=plum;c.fillRect(sx-3,sy-5,7,2);c.fillRect(sx-3,sy+3,7,2);
      if(k.gold)star(c,sx+(f<4?5:-5),sy-4,1+(f===3?1:0),honey);
    }
  }
  c.fillStyle='#13283e';c.beginPath();c.ellipse(129,67,23,6,0,0,TAU);c.fill();
  c.drawImage(rye,84,11,90,72);
  return out;
}
