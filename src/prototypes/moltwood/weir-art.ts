import { Brush, ink, paint } from './ink.ts';
import type { Atlas } from './ink.ts';
import { SWOOP } from './wild.ts';
import type { WeirBird } from './wild.ts';
import { clamp } from './world.ts';

const turquoise='#54eee8', pale='#c5fff9', blue='#258dbb', dark='#284474';

/** The long, divided tail and white brow continue onto the River kite crest. */
export function kiteSprite(frame:number,perched:boolean,carrying=perched) {
  const b=new Brush(54,48,27,29);
  const sweep=[-12,-16,-10,-3,6,11,6,-5][frame];
  const beat=perched ? frame<2?-1:0 : sweep*.07;
  const head=perched?-12:-9+beat, body=perched?-6:-7+beat;
  if(perched) {
    for(const x of [-2,3]){
      b.line('#f98546',x,-4,x,0,2);
      b.line('#ffbd5a',x-1,0,x+2,0);
    }
  } else {
    // Far wing arcs above the back, leaving a dark shoulder on the downbeat.
    const tip=[-17,-15,-13,-9,-6,-4,-5,-12][frame];
    b.poly(dark,0,-9,-8,tip-6,-2,tip-5,0,tip-7,5,tip-4,5,-8);
    b.line(blue,3,-11,0,tip-4,3);
    b.line(turquoise,4,-12,2,tip-3);
  }
  for(const side of [1,-1]){
    const tip=perched?5+(side===1?4:-2)+beat:-7+sweep*-.23+side*4.5;
    const end=perched?-14+(side===1?3:-2):-23;
    b.poly(dark,-4,body-2,end,tip,end+6,tip+2,-2,body+3);
    b.line(blue,-5,body,end+3,tip+1,2);
    b.line(turquoise,-4,body,end+1,tip);
    b.dot(pale,end,tip);
  }
  b.oval(dark,-1,body,perched?8:10,perched?6:5);
  b.oval(blue,-1,body-1,perched?7:10,4);
  b.oval('#ffcc75',2,body+2,5,3);
  b.oval('#fffcd8',3,body+1,5,3);
  b.oval(dark,5,head,6,5);
  b.oval(blue,5,head-2,5,3);
  b.line(turquoise,2,head-4,6,head-5,2);
  b.poly(blue,3,head-3,-4,head-8,-3,head-5,-7,head-6,0,head);
  b.line(turquoise,1,head-3,-4,head-7);
  if(carrying) {
    // A smaller version of the same forked feather hangs from the beak.
    // It remains identifiable even when Rye catches the drop immediately.
    const tip=perched && frame<4?20:22;
    b.poly('#2c5d83',14,head+3,19,head+4,tip+1,head+9,tip,head+16,15,head+13,13,head+8);
    b.poly('#35b6c8',15,head+4,19,head+5,tip,head+10,tip,head+14,15,head+10);
    b.poly('#6df7e7',14,head+5,17,head+5,tip,head+14,16,head+10);
    b.line('#2d6585',18,head+9,tip+1,head+8);
    b.line('#fffbd4',13,head+1,tip-1,head+12);
    b.dot('#ffffed',16,head+6);
  }
  b.poly('#ff9741',9,head,15,head+1,9,head+3);
  b.line('#ffe579',10,head+1,14,head+1);
  b.line(pale,0,head,8,head-2,2);
  b.oval('#fff7ca',6,head+3,4,2);
  if(perched && frame===6)b.line(ink,6,head,9,head);
  else {
    b.oval('#231933',7,head,2);
    b.dot('#ffffff',8,head-1);
  }
  b.line('#ff9964',1,head+2,4,head+2,2);
  if(perched) {
    b.poly(dark,-11,body+3,-9,body-2,-5,body-5,1,body-3,-2,body+1);
    b.line(blue,-8,body+1,-1,body-2,3);
    b.line(turquoise,-9,body,-2,body-3,2);
    b.dot(pale,-4,body-3);
  } else {
    const x=[-14,-11,-16,-20,-18,-13,-18,-18][frame], y=body+sweep;
    const sign=Math.sign(sweep);
    b.poly(dark,1,body,-4,y-sign*3,x,y,x+6,y-sign*4,x,y-sign*4,-9,body,0,body+2);
    b.poly(blue,-1,body,-5,y-sign*2,x+3,y,-7,body+1);
    b.line(turquoise,0,body,-5,y-sign*2,2);
    b.line(pale,-6,y-sign*2,x+2,y);
  }
  b.outline(ink);
  return b.finish();
}

export function kiteFlight(c:CanvasRenderingContext2D,a:Atlas,k:WeirBird,t:number) {
  if(k.age>1.13)return;
  const {aim,perch,heading,age}=k;
  const frame=Math.floor(t*(aim?18:3.6))%8;
  let x=perch.x,y=perch.y,face=1;
  if(aim) {
    const dive=clamp(age/SWOOP),lift=clamp((age-SWOOP)/.81);
    const advance=dive*(2-dive);
    const rise=t ? 16*Math.sin(dive*Math.PI):0;
    x+=(aim.x-x)*advance + lift*(heading.x*123+34);
    y+=(aim.y-y-18)*dive*dive - rise + lift*(heading.y*52-109);
    face=Math.sign(aim.x-perch.x)||1;
    c.globalAlpha=clamp((1.13-age)*3);
  }
  const carrying=!aim || age<SWOOP;
  const img=a.get('river kite'+Number(!aim)+Number(carrying)+frame,()=>kiteSprite(frame,!aim,carrying));
  paint(c,img,x,y,face,19);
  c.globalAlpha=1;
}
