import { models } from '../chassis.ts';
import type { Drive } from '../drive.ts';
import { clamp } from '../route.ts';
import { border, boost, coolant, discs, faceHeight, faceWidth, paintFace, tach } from './faces.ts';
import { casework, createCase, screw, windowGlass } from './hardware.ts';
import { dot, hot, label, line, mint, mute, paper, ring, shape, sodium, speedUnit, stamp, velocity, type Ink } from './ink.ts';
import { numeral } from './type.ts';

function pointer(c:Ink,meter:typeof tach,value:number,colour:string){
  const {x,y,r,from,sweep}=meter;
  const hub=r*.084+1,reach=r-(r>70?12:8);
  c.save();c.translate(x,y);c.rotate(from+clamp(value)*sweep);
  shape(c,'#000000a1',-r*.23,2-hub*.46,reach,2,reach,4,-r*.23,2+hub*.46);
  shape(c,colour+'49',0,-hub*.72,reach+1,-1.5,reach+1,1.5,0,hub*.72);
  shape(c,colour,-r*.21,-hub*.45,reach,-.9,reach,.9,-r*.21,hub*.45);
  shape(c,'#ffe9bd',3,-hub*.20,reach,-.8,reach,.35,3,.10);
  dot(c,0,1,hub+1.6,'#02050b');dot(c,0,0,hub,colour);
  dot(c,0,0,hub*.82,'#202129');dot(c,0,0,hub*.55,'#0d1015');
  dot(c,0,0,hub*.24,'#b09c81');dot(c,0,-.5,hub*.13,paper);
  c.restore();
}

function lamps(c:Ink,d:Drive){
  const body=models[d.car];
  if(d.reverse||d.gear>=body.gears.length-1)return;
  const rpm=d.revs/body.redline;
  for(let i=0;i<7;i++){
    if(rpm<.74+i*.04)break;
    const x=tach.x+(i-3)*9,y=tach.y+43;
    const colour=i<4?mint:i<6?sodium:hot;
    dot(c,x,y,5.5,colour+'22');dot(c,x,y,2.9,colour);dot(c,x,y,1.3,paper);
  }
}

function digits(c:Ink,d:Drive,imperial:number,motion:number){
  const hit=clamp(d.shift/.15),bright=hit*hit;
  const n=velocity(d.speed,imperial);
  if(hit>0){
    c.globalAlpha=bright*.75;
    c.fillStyle=sodium;c.fillRect(9,7,41,34);
    c.globalAlpha=1;
  }
  numeral(c,d.reverse?10:d.gear,30,39,28+3*bright*motion,bright>.49?'#18171a':sodium,0);
  for(let i=0,base=100;i<3;i++,base/=10){
    const off=n<base&&i<2;
    numeral(c,off?8:Math.floor(n/base)%10,73+i*30,49,39,off?'#192128':paper,0);
  }
}

/** In the forward cockpit the driver's real needles remain visible. A
 * small auxiliary readout still carries the shift, boost and heat signals. */
export function createStrip(){
  const housing=createCase((c,w,h)=>{
    casework(c,w,h,[9,7,9,7]);windowGlass(c,5,5,w-10,h-9,3);
    screw(c,3.1,9,-.64);screw(c,w-3.2,h-9,.4);
    line(c,40,11,38,36,1.4,'#7790a186');
    line(c,10,7.2,138,7.2,2.5,'#405057');
    line(c,51,43,138,43,4.2,'#42525a');
    line(c,51,54,138,54,3.7,'#3d4349');
  });
  return (c:Ink,d:Drive,imperial:number,motion:number,pixels:number)=>{
    const colour=d.hot?hot:mint;
    housing(c,148,63,pixels);
    const rev=d.revs/models[d.car].redline;
    line(c,10,7.2,10+128*clamp(rev),7.2,2.6,rev>.95?hot:sodium);
    c.save();c.translate(7,5);c.scale(.645,.645);c.transform(1,0,-.157,1,0,0);
    digits(c,d,imperial,motion);c.restore();
    stamp(c,114,21,rev>.95?hot:paper,.82);
    label(c,speedUnit(imperial),138,35,11.5,mute,'right',33,.09);
    label(c,d.hot?'HOT':'BOOST',9,47,11.5,colour);
    if(d.charge>0)line(c,51,43,51+d.charge*87,43,4.2,colour);
    label(c,'HEAT',9,57,10.8,d.hot?hot:mute);
    if(d.heat>0)line(c,51,54,51+d.heat*87,54,3.7,d.heat>.77?hot:sodium);
  };
}

export function createCluster(){
  const face=document.createElement('canvas');
  let lastCar=-1,lastUnits=-1,lastScale=0,lastFont=false;
  return (c:Ink,d:Drive,imperial:number,scale:number,motion:number)=>{
    const loaded=document.fonts.status==='loaded';
    if(lastCar!==d.car||lastUnits!==imperial||lastScale!==scale||lastFont!==loaded){
      paintFace(face,scale,d.car,imperial);
      lastCar=d.car;lastUnits=imperial;lastScale=scale;lastFont=loaded;
    }
    c.drawImage(face,-border,-border,faceWidth,faceHeight);
    pointer(c,tach,d.revs/9000,'#ff513c');
    pointer(c,coolant,d.heat,'#ff6436');
    // The hottest friction ring drives this dial, independent of boost heat.
    pointer(c,discs,Math.max(d.rotors.front.glow,d.rotors.rear.glow),'#ff885f');
    pointer(c,boost,d.charge,'#4affcf');
    if(d.push>.04){
      c.save();c.translate(boost.x,boost.y);c.globalAlpha=d.push;
      ring(c,boost.r-6,boost.from,boost.from+boost.sweep,2,mint);
      for(let i=0;i<3;i++)line(c,-10+i*7,36,-5+i*7,36,2.6,paper);
      c.restore();
    }
    if(d.hot||d.heat>.8){
      c.save();c.translate(coolant.x,coolant.y);
      ring(c,coolant.r-4,coolant.from,coolant.from+coolant.sweep,2.7,hot);
      dot(c,0,-14,3,hot);
      if(d.hot){
        shape(c,'#d72b16',-18,24,-15,12,18,12,15,24);
        label(c,'HOT',0,22,12,paper,'center',30,.16);
      }
      c.restore();
    }
    lamps(c,d);
    c.save();c.translate(83,164);c.transform(1,0,-.157,1,0,0);
    digits(c,d,imperial,motion);c.restore();
  };
}
