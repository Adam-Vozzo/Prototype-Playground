import { type Yard, type District, sides, timber, steel, stone, rubber, paint, lit,
  nickel, iron, black, opal, walnut } from '../freeway/waysides/joinery.ts';
import { parkingBadge } from './lettering.ts';
import { flat, stud } from './furniture-stock.ts';

const back=-39.755,front=-31.845,cut=-33.81;
const web=0x293a40,trim=0x66787a;
const lining=[0xc39e73,0xc7a57d,0xd2ad83,0xb99471,0xcda379];

function post(f:Yard,x:number,z:number,d:District,rear:boolean,cantilever:boolean){
  const w=rear?.19:.156;
  const colour=rear?iron:d.color;
  f.block(x,1.892,z,w,3.127,w,colour,paint);
  if(!rear){
    f.slab(x,.237,z,.291,.165,.291,.018,0x938f82,stone);
    f.block(x,.332,z,.277,.026,.277,iron,steel);
    if(f.fine){
      flat(f,x,.163,z,.31,.31,0x5d584c,rubber);
      for(const k of sides)for(const j of sides)stud(f,x+k*.109,.345,z+j*.109,.017,.022,nickel);
      f.block(x,.428,z,.176,.175,.176,0x566168,steel);
      f.block(x,.524,z,.185,.023,.185,0x919791,steel);
    }
  }else f.block(x,.275,z,.253,.253,.253,iron,steel);
  // The first frame beside the stairs has no front upright. A deeper
  // knee on its rear post picks up the shortened cantilever.
  const h=rear?2.353:2.63,v=rear?(cantilever?3.69:1.74):-1.19;
  if(f.fine){
    f.block(x,3.343,z,w+.09,.111,w+.11,web,steel);
    f.block(x,3.398,z,w+.128,.037,w+.155,trim,steel);
    f.block(x,h,z,w+.038,.218,w+.042,iron,steel);
    const length=Math.hypot(v,3.48-h);
    f.pitch(x,(3.48+h)/2,z+v/2,-Math.atan2(3.48-h,v),()=>{
      f.block(0,0,0,.095,.093,length,0x747f80,steel);
      for(const k of sides)f.block(0,0,k*(length/2-.147),.108,.117,.087,web,steel);
    });
    f.block(x,3.392,z+v*.952,.21,.067,.247,web,steel);
    for(const k of sides){
      f.block(x+(w/2+.013)*k,h,z,.016,.142,.233,0x4e6267,steel);
      f.ring(x,h,z+(w/2+.023)*k,.025,z+(w/2+.036)*k,.025,nickel,steel,1,6);
      f.ring(x,h,z+(w/2+.036)*k,.025,z+(w/2+.036)*k,0,nickel,steel,1,6);
    }
  }else f.pipe([[x,h,z],[x,3.48,z+v]],.059,trim,steel,1,4);
}

export function columnLine(f:Yard,x:number,d:District,short:boolean,rain:boolean){
  const end=short?cut:front,z=(back+end)/2,depth=end-back;
  post(f,x,-39.5,d,true,short);
  if(!short)post(f,x,-32.34,d,false,false);
  if(!f.fine){f.block(x,3.54,z,.214,.284,depth,iron,steel);return;}
  f.block(x,3.545,z,.065,.246,depth,web,steel);
  for(const k of sides)f.block(x,3.545+k*.132,z,.241,.031,depth,iron,steel);
  if(!rain)return;
  // Downpipe, offsets, clips and the shoe at the rear slot drain.
  const gutter=back-.113;
  f.pipe([[x,3.769,gutter],[x,3.542,gutter],[x,3.412,-39.683],
    [x,.447,-39.683],[x,.258,-39.967],[x,.183,-39.967]],.049,0x626e6c,steel,1,8);
  for(const y of [1.234,2.917]){
    f.block(x,y,-39.63,.079,.062,.104,web,steel);
    f.turn(x,0,-39.683,[[y-.027,.056],[y+.027,.056]],nickel,steel,8);
  }
  f.block(x,.184,-39.967,.153,.042,.153,web,steel);
}

function light(f:Yard,x:number){
  // A sealed twin fitting hangs below the beams. The lamps keep their
  // surveyed centre at (x, 3.355, -35.24) on both roof depths.
  f.set(x,0,-35.24,0,()=>{
    f.block(0,3.432,0,1.51,.115,.244,iron,steel);
    if(!f.fine){f.block(0,3.355,0,1.416,.066,.165,opal,lit+1);return;}
    f.slab(0,3.383,0,1.485,.044,.241,.04,0xc6c5b5,paint);
    for(const k of sides){
      f.block(.571*k,3.552,0,.046,.19,.162,trim,steel);
      f.block(.571*k,3.638,0,.132,.031,.201,iron,steel);
      f.slab(0,3.355,.049*k,1.416,.056,.082,.024,opal,lit+1);
      f.block(.718*k,3.359,0,.044,.071,.203,trim,steel);
      for(const j of sides)f.block(.51*j,3.379,k*.122,.038,.056,.013,nickel,steel);
    }
    f.pipe([[.741,3.445,0],[.876,3.445,0],[.928,3.52,0],[.928,3.599,0],[2.92,3.599,0]],.014,trim,steel,1,6);
  });
}

export function roof(f:Yard,x:number,d:District,short:boolean){
  const edge=short?cut:front,z=(back+edge)/2,depth=edge-back;
  f.block(x,3.726,z,6,.151,depth,0x5c6464,steel);
  // Coloured fascia with a separate shadow line and a turned lower lip.
  for(const t of [edge,back])f.block(x,3.754,t,6,.384,.139,d.color,paint);
  f.block(x,3.526,edge+.078,5.946,.058,.058,d.accent,lit);
  if(f.fine){
    f.block(x,3.571,edge+.046,6,.087,.098,iron,steel);
    f.block(x,3.473,edge+.029,5.996,.038,.168,web,steel);
    f.block(x,3.95,edge+.005,6,.038,.18,trim,steel);
    for(const k of sides){
      f.block(x+2.946*k,3.755,edge+.073,.062,.371,.018,trim,steel);
      for(const y of [3.65,3.875])f.disc(x+2.946*k,y,edge+.092,.013,.011,nickel,steel,6);
    }
    // The metal sheet falls to an open gutter, independent of the level
    // timber lining. A narrow shadow gap separates tongue-and-groove boards.
    f.pitch(x,3.869+(z+35.8)*.014,z,-.014,()=>{
      f.block(0,0,0,5.996,.048,depth-.11,0x677571,steel);
      for(let i=-5;i<=5;i++)f.block(i*.537,.036,0,.032,.047,depth-.14,trim,steel);
    });
    const count=Math.round((depth-.18)/.202),pitch=(depth-.18)/count;
    for(let i=0;i<count;i++)flat(f,x,3.642,back+.09+(i+.5)*pitch,5.77,pitch-.008,
      lining[(i*7+Math.floor(Math.abs(x))+d.id)%5],timber);
    for(const gap of [-1.94,0,1.94]){
      f.block(x+gap,3.59,z,.073,.117,depth-.164,walnut,timber);
      for(const k of sides)f.block(x+gap,3.58,z+k*(depth/2-.155),.104,.134,.146,web,steel);
    }
    f.block(x,3.722,back-.117,6,.051,.182,web,steel);
    f.block(x,3.79,back-.196,6,.135,.031,trim,steel);
    f.block(x,3.678,back+.02,6,.146,.123,iron,steel);
    if(short)f.block(x-3,3.761,(cut+front)/2,.176,.395,front-cut,iron,steel);
  }else{
    f.block(x,3.642,z,5.789,.024,depth-.18,0xc8a176,timber);
    f.block(x,3.868,z,6,.133,depth-.14,trim,steel);
  }
  light(f,x);
}

export function sign(f:Yard,k:number,d:District){
  const x=24*k,y=4.665,z=-32.295;
  f.block(x,y,z,7.63,1.35,.23,iron,steel);
  f.panel(x,y,z+.135,7.454,1.25,.054,parkingBadge(d.id),1.18);
  for(const t of sides){
    const u=x+t*2.744;
    f.block(u,4.53,z-.146,.136,1.242,.123,web,steel);
    if(f.fine){
      f.block(u,3.953,z-.195,.364,.071,.493,iron,steel);
      f.pipe([[u,4.981,z-.196],[u,3.911,z-1.073]],.042,trim,steel,1,6);
      f.block(u,3.931,z-1.073,.213,.065,.294,web,steel);
      f.block(x,y+.641*t,z+.103,7.606,.034,.099,trim,steel);
      for(let j=-2;j<=2;j++)f.block(x+j*1.44,y+.347*t,z-.129,.044,.624,.048,iron,steel);
    }
  }
  // The aisle lamp is suspended from the soffit. Keep the fixture in
  // both representations so the eaves remain readable across the switch.
  const u=k*22.4;
  f.block(u,3.386,-32.73,.85,.36,.223,iron,paint);
  f.block(u,3.166,-32.73,.83,.083,.194,opal,lit+1);
  for(const t of sides)f.block(u+t*.304,3.589,-32.73,.044,.14,.068,black,steel);
}
