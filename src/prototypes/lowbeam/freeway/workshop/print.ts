import * as T from 'three';
import type { Print } from '../stations/print.ts';
import type { Kit } from '../stations/stock.ts';
import { workshop } from '../visit.ts';

export const fascia:Print=[8,8,1264,208];
export const works:Print=[8,232,728,204], bay:Print=[752,232,276,204];
export const night:Print=[222,353,489,54], fire:Print=[1120,920,144,20];
export const oil:Print=[1044,232,228,132], plate:Print=[1044,380,228,56];
export const hazard:Print=[984,452,120,480], dial:Print=[1120,452,144,144];
export const limit:Print=[1120,612,144,98], kit:Print=[1120,726,144,186];
export const auto:Print=[984,948,280,64];
// One continuous paint job. Each formed steel face takes its own strip.
export const slat=(i:number):Print=>[8,998-14*(i+1),960,14];

const ivory='#fff1d0',navy='#102f38',orange='#ec5b26',ink='#18262a',ochre='#feb537';
type Pen=CanvasRenderingContext2D;

function words(c:Pen,label:string,x:number,y:number,w:number,h:number,color:string) {
  c.save();
  c.fillStyle=color;c.font='900 100px "Arial Black",Arial,sans-serif';c.textBaseline='alphabetic';
  const m=c.measureText(label);
  c.translate(x,y);c.scale(w/m.width,h/(m.actualBoundingBoxAscent+m.actualBoundingBoxDescent));
  c.fillText(label,0,m.actualBoundingBoxAscent);
  c.restore();
}

function brine(c:Pen,x:number,y:number,w:number,h:number,colour:string) {
  c.save();c.translate(x,y);c.scale(w/146,h/80);
  c.fillStyle=colour;
  for(let i=0;i<3;i++){
    c.fill(new Path2D('M0 0H30L47 37 23 80H-7L17 37Z'));
    c.translate(36,0);
  }
  c.fill(new Path2D('M-7 80L17 39 37 80Z'));
  c.restore();
}

// Cut corners and narrow bridges follow the depot stencil in the tuning room.
function number(c:Pen,x:number,y:number,w:number,h:number,colour:string) {
  c.save();c.translate(x,y);c.scale(w/180,h/100);c.fillStyle=colour;
  const pieces=[
    'M39 0V20H27L22 25V75L27 80H39V100H16L0 85V15L16 0Z',
    'M44 0H68L84 15V85L68 100H44V80H57L62 75V25L57 20H44Z',
    'M135 0V20H122L117 25V42H135V60H117V75L122 80H135V100H111L95 85V15L111 0Z',
    'M140 0H163L179 15V28H157V25L152 20H140ZM140 42H164L179 56V85L163 100H140V80H152L157 75V64L152 60H140Z',
  ];
  for(const p of pieces)c.fill(new Path2D(p));
  c.restore();
}

function name(c:Pen) {
  brine(c,38,49,176,109,orange);
  c.save();c.translate(252,34);c.scale(1.5,1.4);
  c.fillStyle=ivory;
  c.fill(new Path2D('M0 0H65L80 14V39L70 49 82 60V86L68 100H0ZM23 19V40H54L58 36V23L54 19ZM23 59V81H55L59 77V63L55 59Z'),'evenodd');
  c.fill(new Path2D('M91 100L121 0H155L185 100H160L155 81H120L115 100ZM125 62H150L138 20Z'),'evenodd');
  c.fill(new Path2D('M177 0H204L223 38 243 0H269L235 60V100H211V60Z'));
  c.restore();
  number(c,690,34,253,140,ivory);
  c.fillStyle=orange;c.fillRect(984,0,280,208);
  c.fillStyle=navy;c.fillRect(998,0,8,208);
  // Open jaw and a hexagonal eye, cut through a diagonal handle.
  c.save();c.translate(1135,72);c.fillStyle=ivory;
  c.fill(new Path2D('M-51 27L-7 -9Q-10 -42 30 -46L11 -24 17 -9 34 -6 54 -26Q56 9 19 13L-30 49Q-50 58 -56 41ZM-46 36L-43 43 -35 44 -30 38 -33 31 -41 30Z'),'evenodd');
  c.restore();
  words(c,'GARAGE',1030,136,214,45,ivory);
}

// Scars are concentrated along the bottom, at the guide rubs and around
// handles. The paint stays attached to each moving slat, including its wear.
function scuff(c:Pen,w:number,h:number,count:number,seed:number) {
  const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  c.save();
  for(let i=0;i<count;i++){
    const x=i%3?w*rnd():(i%2?w:0)+(rnd()-.5)*w*.12;
    const y=h*(1-rnd()**1.55);
    c.globalAlpha=.1+rnd()*.45;
    c.fillStyle=i%4?'#18262a':'#eed6a7';
    c.fillRect(x,y,.5+rnd()**3*7,.8+rnd()*2.1);
    if(i%17===0)c.fillRect(x,y+2,.8,rnd()*18);
  }
  c.restore();
}

// Two receiver strips in the sign sheet, along the inside faces of the hall.
export const shadow={left:8,top:1032,width:1264,height:112,stride:128,rise:4.4};

function cast(c:Pen,f:Kit,first:number) {
  const {left,top,width,height,stride,rise}=shadow;
  const mask=document.createElement('canvas');mask.width=width;mask.height=stride+height;
  const p=mask.getContext('2d')!;
  const xyz=f.xyz,ix=f.indices;
  const shape=new Path2D();
  // Project the actual fixtures down and away from the centre of each
  // work light. Skip the wall skin and the flush backs of the cabinets.
  function drop(i:number){
    const x=xyz[i],y=xyz[i+1],z=xyz[i+2];
    const depth=Math.max(0,4.36-Math.abs(z));
    const side=z>0?stride:0;
    const dx=x-5*(Math.floor(x/5)+.5);
    return [(x+workshop.end+.31*depth*dx)*width/(2*workshop.end),side+(rise-y+.81*depth)*height/rise];
  }
  for(let j=first;j<ix.length;j+=3){
    const i=ix[j]*3,k=ix[j+1]*3,l=ix[j+2]*3;
    const edge=Math.min(Math.abs(xyz[i+2]),Math.abs(xyz[k+2]),Math.abs(xyz[l+2]));
    if(edge<4.01||edge>4.29||xyz[i+1]>rise)continue;
    const [a,b]=drop(i),[d,e]=drop(k),[g,h]=drop(l);
    if((d-a)*(h-b)<(e-b)*(g-a))continue;
    shape.moveTo(a,b);shape.lineTo(d,e);shape.lineTo(g,h);shape.closePath();
  }
  p.fillStyle='#52626c';p.fill(shape);
  c.save();
  c.fillStyle='#fff';c.fillRect(0,1024,1280,256);
  c.filter='blur(3px)';c.globalAlpha=.55;c.drawImage(mask,left,top);
  c.filter='blur(1px)';c.globalAlpha=.62;c.drawImage(mask,left,top);
  c.restore();
  mask.width=mask.height=1;
}

export function paint(f:Kit,first:number){
  const canvas=document.createElement('canvas');canvas.width=1280;canvas.height=1280;
  const c=canvas.getContext('2d',{alpha:false})!;
  c.fillStyle=navy;c.fillRect(0,0,1280,1024);
  function tile([x,y,w,h]:Print,base:string,draw:()=>void){
    c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip();
    c.fillStyle=base;c.fillRect(0,0,w,h);draw();c.restore();
  }
  tile(fascia,navy,()=>{name(c);scuff(c,1264,208,225,171);});
  tile(works,navy,()=>{
    brine(c,33,50,154,99,orange);
    words(c,'SHIOHAMA',224,33,461,76,ivory);
    words(c,'N O R T H   Q U A Y      /      N I G H T   S E R V I C E',226,134,455,31,ivory);
    scuff(c,728,204,363,931);
  });
  tile(bay,navy,()=>{number(c,18,34,240,134,ivory);scuff(c,276,204,713,912);});
  tile([8,452,960,546],'#688083',()=>{
    c.fillStyle=navy;c.fillRect(0,209,960,165);
    c.fillStyle=orange;c.fillRect(0,380,960,18);
    brine(c,114,252,127,77,orange);
    words(c,'SHIOHAMA',266,245,334,59,ivory);
    words(c,'N O R T H   Q U A Y     /     W O R K S',268,319,330,21,ivory);
    number(c,649,238,194,109,ivory);
    c.fillStyle=navy;c.fillRect(0,505,960,41);
    for(let i=0;i<27;i++){
      c.save();c.translate(i*38,505);c.fillStyle=ochre;
      c.fill(new Path2D('M0 0H20L-10 41H-30Z'));c.restore();
    }
    scuff(c,960,546,1151,971);
  });
  tile(hazard,ink,()=>{
    c.save();c.transform(1,-.61,0,1,0,0);c.fillStyle=ochre;
    for(let i=0;i<5;i++)c.fillRect(0,i*133,120,73);
    c.restore();scuff(c,120,480,575,97);
  });
  tile(oil,navy,()=>{
    c.fillStyle=ivory;c.fillRect(5,5,218,122);
    c.fillStyle=navy;c.fillRect(11,11,206,110);
    words(c,'NQ   5W-40',23,28,180,39,ivory);
    words(c,'SYNTHETIC   /   4 L',25,83,180,17,ochre);
  });
  tile(plate,'#bebfae',()=>{
    words(c,'NQ    462',9,10,99,18,ink);words(c,'BRINE    /    WORKS',9,35,99,9,ink);
    c.fillStyle=ink;
    for(let i=0;i<23;i++)c.fillRect(122+4.2*i,12,1+i%3,32);
  });
  tile(dial,ivory,()=>{
    c.save();c.translate(72,72);
    for(let i=0;i<=30;i++){
      c.save();c.rotate((i-15)*.146);c.fillStyle=i>25?orange:ink;
      c.fillRect(-1.5,-61,3,i%5===0?15:8);c.restore();
    }
    words(c,'bar',-13,25,26,10,ink);
    c.fillStyle='#a22d18';c.fill(new Path2D('M-6 4L30 -39 5 5 -10 14Z'));
    c.restore();
  });
  tile(limit,ochre,()=>{words(c,'4.2 m',13,14,118,40,ink);words(c,'CLEARANCE',14,68,116,16,ink);});
  tile(kit,'#ded7b6',()=>{
    c.fillStyle=orange;c.fillRect(0,0,144,34);
    words(c,'JOB   /   APR 97',9,9,125,14,ivory);
    for(let i=0;i<5;i++){
      c.fillStyle='#66706b';c.fillRect(8,59+i*26,128,1);
      words(c,['NQ     462','BR     023','CL     673','R6     096','RT     161'][i],11,43+i*26,112,12,ink);
    }
    scuff(c,144,186,38,13);
  });
  tile(auto,navy,()=>{words(c,'AUTO   DOOR',11,12,258,40,ivory);});
  tile(fire,'#b7281d',()=>words(c,'FIRE    HOSE',9,3,126,14,ivory));
  cast(c,f,first);
  const map=new T.CanvasTexture(canvas);
  map.name='Bay 06 / painted steel & signs';
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return map;
}
