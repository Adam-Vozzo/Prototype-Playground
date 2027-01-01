import { models, type Car } from '../chassis.ts';
import { dot, hot, label, line, mint, mute, paper, rad, ring, shape, stamp, stops, type Ink } from './ink.ts';

// Mounting centres in the glass. Each assembly gets its own collar and
// illumination. The smaller instruments have a little more rake.
export const tach={x:219,y:106,r:99,from:142*rad,sweep:256*rad};
export const boost={x:72,y:112,r:54,from:143*rad,sweep:253*rad};
export const coolant={x:106,y:40,r:39,from:168*rad,sweep:200*rad};
export const discs={x:42,y:191,r:35,from:159*rad,sweep:202*rad};
const lume=['#ffce83','#a2e6ff','#a4ffd0'];

export function collar(c:Ink,r:number,colour:string){
  const band=r>70?6:4;
  const steel=stops(c.createLinearGradient(-r*.55,-r,r*.55,r),
    '#998f82','#343d45','#111b25','#6e7174','#20222a','#0b0d12','#454950');
  dot(c,0,2,r+1,'#06080ddc');
  dot(c,0,0,r,steel);
  ring(c,r-1.5,0,Math.PI*2,1.8,'#15191f');
  ring(c,r-3,0,Math.PI*2,.85,'#05080aba');
  ring(c,r-1,3.32,5.26,.7,'#fff2db95');
  const glass=stops(c.createRadialGradient(0,-r*.13,1,0,0,r),
    '#1c1c21','#13151c','#0a0d13','#080b12','#11141b');
  dot(c,0,0,r-band,glass);
  ring(c,r-band-1,0,Math.PI*2,1,colour+'52');
  // Faint concentric tooling on the unprinted part of the face.
  for(let i=.17;i<.5;i+=.032)ring(c,r*i,0,Math.PI*2,.5,'#afc8e016');
  const flare=stops(c.createLinearGradient(0,-r,r*.04,0),'#f4fbff19','#bfcce60a','#c5ddff00');
  dot(c,0,0,r-band,flare);
}

function tick(c:Ink,angle:number,outer:number,inner:number,w:number,colour:string){
  const co=Math.cos(angle),si=Math.sin(angle);
  line(c,outer*co,outer*si,inner*co,inner*si,w,colour);
}

function main(c:Ink,car:Car){
  const {r,from,sweep}=tach;
  const body=models[car],startRed=from+sweep*body.redline/9000;
  const white=lume[car];
  collar(c,r,white);
  ring(c,86,from,startRed,5,white+'24');
  ring(c,86,startRed,from+sweep,9,'#e92b20c9');
  ring(c,89,from,startRed,1.5,white+'c0');
  ring(c,90,startRed,from+sweep,2,'#ff9071');
  const px=c.canvas.width/340;
  c.shadowColor=white+'a0';c.shadowBlur=4*px;
  for(let i=0;i<=90;i++){
    const a=from+i*sweep/90,marked=i%10===0,half=i%5===0;
    const colour=a>=startRed?half?'#ffd4ba':'#ff785f':white;
    tick(c,a,88,marked?72:half?77:83,marked?3.4:half?2:1.05,colour);
    if(marked){
      const x=Math.cos(a)*61.5,y=Math.sin(a)*61.5;
      label(c,String(i/10),x-.8,y+6,18,a>=startRed?'#ff8465':white,'center',19,.14);
    }
  }
  c.shadowBlur=0;
  // A witness mark on the outside of the bezel is set to the car's limit.
  c.save();c.rotate(startRed);
  shape(c,hot,100,-4,100,4,90,0);line(c,98,-2,98,2,1.7,paper);c.restore();
  label(c,'×1000 r/min',0,30,10,white,'center',70,.08,true);
  stamp(c,-29,-26,white,.71);
  label(c,body.name.split(' ')[1],-12,-26,14,paper,'left',42,.24);
  line(c,-28,-22,25,-22,.9,white+'c2');
  // A fixed scale behind the shift lamps.
  for(let i=0;i<7;i++){
    const x=(i-3)*9;
    dot(c,x,43,3.65,'#030509');dot(c,x,43,2.6,i<4?'#283635':i<6?'#433323':'#402421');
  }
}

function reserve(c:Ink){
  const {from,sweep,r}=boost;
  collar(c,r,mint);
  ring(c,r-9,from,from+sweep,1.5,'#82efbf90');
  c.shadowBlur=3*c.canvas.width/340;c.shadowColor='#4effbfb0';
  for(let i=0;i<=20;i++){
    const a=from+sweep*i/20,major=i%5===0;
    tick(c,a,45,major?36:40,major?2.3:1.2,i<2?'#ff9b79':mint);
    if(major){
      const text=i===0?'E':i===20?'F':String(i*5);
      label(c,text,Math.cos(a)*29,Math.sin(a)*29+3.8,10.5,mint,'center',16,.1);
    }
  }
  label(c,'BOOST',0,29,11.7,mint,'center',48,.15);
  c.shadowBlur=0;
  for(let i=0;i<3;i++)line(c,-10+i*7,36,-5+i*7,36,2,'#355850');
}

function small(c:Ink,instrument:typeof coolant,title:string,colour:string){
  const {r,from,sweep}=instrument;
  collar(c,r,colour);
  ring(c,r-8,from,from+sweep*.78,1,colour+'c0');
  ring(c,r-9,from+sweep*.78,from+sweep,4,'#fa462fcb');
  c.shadowColor=colour+'af';c.shadowBlur=2.8*c.canvas.width/340;
  for(let i=0;i<=16;i++){
    const a=from+sweep*i/16,major=i%4===0;
    tick(c,a,r-7,r-(major?14:10),major?2:1.1,i>12?'#ff9474':colour);
  }
  label(c,'C',-r*.58,11,10,colour,'center');
  label(c,'H',r*.55,10,10,'#ff927a','center');
  label(c,title,0,r*.54,10.5,colour,'center',r,.1);
  c.shadowBlur=0;
}

function window(c:Ink,imperial:number){
  c.save();c.translate(83,164);c.transform(1,0,-.157,1,0,0);
  const rim=stops(c.createLinearGradient(0,0,4,63),'#949692','#2c3541','#121720','#434a4c','#090a0e');
  shape(c,'#04060a',5,0,199,0,207,9,207,54,199,63,6,63,-1,55,-1,6);
  shape(c,rim,6,0,198,0,205,8,205,53,198,60,6,60,0,54,0,6);
  shape(c,'#12151c',7,2,197,2,203,9,203,52,197,58,7,58,2,53,2,7);
  shape(c,'#06090d',9,6,194,6,199,10,199,50,194,54,9,54,6,51,6,9);
  const glass=stops(c.createLinearGradient(0,6,0,47),'#34465154','#101e2b36','#070b11bb');
  c.fillStyle=glass;c.fillRect(8,7,189,44);
  line(c,53,10,53,50,1,'#6471778f');
  label(c,'GEAR',30,49,9.3,'#ffcf81','center',33);
  label(c,imperial?'MPH':'KM/H',174,44,11.5,mute,'center',39);
  stamp(c,165,28,paper,.95);
  for(const x of [4,201]){
    dot(c,x,27,2,'#696962');line(c,x-1,28,x+1,26,1.3,'#15191e');
  }
  c.restore();
}

export const faceWidth=337,faceHeight=249;
export const border=8;

/** All graduated scales, glow, steel and lettering share a single blit.
 * A fresh face replaces the old one on a chassis, pixel size or unit change. */
export function paintFace(canvas:HTMLCanvasElement,scale:number,car:Car,imperial:number){
  canvas.width=Math.ceil(faceWidth*scale);canvas.height=Math.ceil(faceHeight*scale);
  const c=canvas.getContext('2d')!;
  c.scale(scale,scale);c.translate(border,border);
  for(const part of [coolant,boost,tach,discs]){
    c.save();c.translate(part.x,part.y);
    c.shadowOffsetY=3*scale;c.shadowBlur=9*scale;c.shadowColor='#04070bd9';
    dot(c,0,0,part.r,'#090d14');
    c.restore();
  }
  c.save();c.translate(coolant.x,coolant.y);small(c,coolant,'HEAT','#ffae73');c.restore();
  c.save();c.translate(boost.x,boost.y);reserve(c);c.restore();
  c.save();c.translate(tach.x,tach.y);main(c,car);c.restore();
  c.save();c.translate(discs.x,discs.y);small(c,discs,'DISC','#e1d5ff');c.restore();
  window(c,imperial);
}
