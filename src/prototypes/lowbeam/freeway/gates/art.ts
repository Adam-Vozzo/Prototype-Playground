import * as T from 'three';
import type { Place } from '../navigation.ts';
import { allLinks as links } from '../layout/index.ts';

type Paint=CanvasRenderingContext2D;
export type Plate=[x:number,y:number,w:number,h:number];
const width=1024, nameTop=320, row=88;
export const start:Plate=[8,8,1008,152], open:Plate=[8,176,464,128];
export const flag:Plate=[488,176,52,128], radio:Plate=[556,176,128,128];
export const passage:Plate=[700,176,56,128], timing:Plate=[772,176,56,128];
export const name:Plate=[8,nameTop+8,496,72];

function label(c:Paint,text:string,x:number,y:number,size:number,span:number,ink:string,slant=0) {
  c.save();
  c.translate(x,y);c.transform(1,0,-slant,1,0,0);
  c.font='900 '+size+'px "Arial Black", Arial, sans-serif';
  c.fillStyle=ink;c.textAlign='center';c.textBaseline='alphabetic';
  const m=c.measureText(text);
  c.scale(span/m.width,1);
  c.fillText(text,0,(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)*.5);
  c.restore();
}

function checks(c:Paint,w:number,h:number,n:number,rows:number) {
  c.fillStyle='#171923';c.fillRect(0,0,w,h);
  c.fillStyle='#fff1cd';
  for (let j=0;j<rows;j++) for (let i=j%2;i<n;i+=2) c.fillRect(i*w/n,j*h/rows,w/n,h/rows);
}

// A cut metal race stencil with a swept upper edge and two chequered
// wings. Keep the distance in the same sightline as START in portrait.
function flying(c:Paint,w:number,h:number) {
  c.fillStyle='#cf3724';c.fillRect(0,0,w,h);
  c.save();c.transform(1,0,-.24,1,23,0);
  for (const x of [-42,876]) {
    c.save();c.translate(x,0);checks(c,176,h,5,4);c.restore();
  }
  c.fillStyle='#211b25';c.fillRect(609,10,254,h-20);
  c.fillStyle='#ffac38';c.fillRect(601,10,9,h-20);
  c.restore();
  label(c,'START',366,h*.5,138,415,'#fffce5',.24);
  label(c,'1',669,h*.5,139,66,'#ffc03e',.24);
  label(c,'km',777,h*.57,95,135,'#fff6db',.24);
}

// The down arrow is part of the panel. Neither lane has a stop indication.
function aperture(c:Paint,w:number,h:number) {
  c.fillStyle='#061626';c.fillRect(0,0,w,h);
  c.fillStyle='#45ffbb';
  c.beginPath();
  for (const [x,y] of [[53,14],[79,14],[79,67],[105,42],[121,59],
    [66,114],[11,59],[27,42],[53,67]]) c.lineTo(x,y);
  c.fill();
  label(c,'OPEN',293,h*.5,112,297,'#7bffcd');
}

function waves(c:Paint,x:number,y:number,scale:number) {
  c.save();c.translate(x,y);c.scale(scale,scale);
  c.fillStyle=c.strokeStyle='#f3faff';c.lineCap='round';c.lineWidth=7;
  c.beginPath();c.arc(-29,0,7,0,2*Math.PI);c.fill();
  for (let i=1;i<=3;i++) {
    c.beginPath();c.arc(-29,0,4+20*i,-.82,.82);c.stroke();
  }
  c.restore();
}

// Stamped vertical lettering, drawn as strokes so the two placards
// also work on systems without Japanese fonts. 通行 (passage), 計時 (timing).
function stencil(c:Paint,sprint:boolean) {
  const paths=sprint?[
    'M9 3l6 3M3 11h19M6 18h14M6 25h14M6 44V32h14v11H6M24 19h22M35 3v43',
    'M3 42V7h12v33H3M3 23h12M21 9h21M31 2v16M18 18h28M18 27h28M39 19v23q0 3-7 2M22 32l5 5',
  ]:[
    'M4 5l6 6M2 22h8v15M2 43l8-6q4 6 15 6h21M16 5h25l-12 9M22 10l8 5M16 37V16h27v19q0 3-5 2M17 23h25M17 30h25M29 16v21',
    'M17 3Q11 12 3 15M18 15Q11 25 2 29M12 22v24M24 7h19M20 21h26M36 22v19q0 4-9 3',
  ];
  c.fillStyle=sprint?'#92251c':'#302770';c.fillRect(0,0,56,128);
  c.strokeStyle='#fff7df';c.lineWidth=3.3;c.lineJoin='bevel';
  c.translate(4,11);
  for (const path of paths) { c.stroke(new Path2D(path));c.translate(0,58); }
}

export function artwork(events:readonly Place[]) {
  const canvas=document.createElement('canvas');
  const height=nameTop+row*Math.ceil(events.length/2);
  canvas.width=width;canvas.height=height;
  const c=canvas.getContext('2d',{alpha:false})!;
  c.fillStyle='#101824';c.fillRect(0,0,width,height);
  function at([x,y,w,h]:Plate,draw:(c:Paint,w:number,h:number)=>void) {
    c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip();
    draw(c,w,h);c.restore();
  }
  at(start,flying);at(open,aperture);
  at(passage,c=>stencil(c,false));at(timing,c=>stencil(c,true));
  at(flag,(c,w,h)=>{
    checks(c,w,h,4,10);
    c.fillStyle='#fa5518';c.fillRect(0,0,w,11);c.fillRect(0,h-11,w,11);
  });
  at(radio,(c,w,h)=>{
    c.fillStyle='#41329a';c.fillRect(0,0,w,h);waves(c,w/2,h/2,1.08);
  });
  const offsets=events.map((place,i)=>{
    const x=(i%2)*512,y=Math.floor(i/2)*row;
    at([name[0]+x,name[1]+y,name[2],name[3]],(c,w,h)=>{
      const toll=place.kind==='toll';
      c.fillStyle=toll?'#433598':'#20212a';c.fillRect(0,0,w,h);
      if (toll) {
        waves(c,33,36,.49);
        label(c,'TOLL',128,36,55,122,'#ffffff',.12);
        c.fillStyle='#ab9aff';c.fillRect(203,12,3,48);
      } else {
        c.fillStyle='#ffb83e';c.fillRect(0,0,92,h);
        label(c,links[place.link].code,46,36,49,72,'#171822',.19);
      }
      const left=toll?221:110;
      label(c,place.name.toUpperCase(),(w+left-15)/2,36,49,w-left-15,
        toll?'#edecff':'#ffcf60',toll?0:.14);
    });
    return new T.Vector2(x/width,-y/height);
  });
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=4;
  map.name='Port gates / silkscreen, indicators and pennants';
  return {map,offsets};
}
