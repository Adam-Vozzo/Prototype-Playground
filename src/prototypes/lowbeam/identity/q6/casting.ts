import {Press,contour,circle,shade,glass,alloy,rubber,resin,cherry,type Ring,type Finish} from './mould.ts';
import type {Marks} from './print.ts';

export const LCD={width:42,height:62,middle:44.35,z:-1.42};
const lacquer:Finish=[0xd02017,.304,.047];
const ink:Finish=[0x500d0e,.58,.04];
const raised:Finish=[0xea4533,.32,.052];
const deep:Finish=[0x710c0b,.53,.034];
const lens:Finish=[0x10171a,.162,.046];

// Stock for both leaves. The join has a black gasket between two radiused
// returns. At the wrist end the mould narrows slightly before rounding over.
export function shell(p:Press,pad=false){
 function mould(inset:number,z:number,dye:Finish):Ring{
  const w=50-2*inset,h=86.5-2*inset;
  const points=contour(0,45.75,w,h,13.9-inset,10,3.26-inset);
  return [points.map(([x,y])=>[x*(1-.042*Math.pow(y/89,4)),y]),z,dye];
 }
 const seam=pad?-6.7:-5.25;
 p.spin(lacquer,[mould(.48,seam-.06,deep),mould(.14,seam+.19,cherry),mould(0,seam+.53,resin),
  mould(.04,-2.83,resin),mould(.21,-2.28,raised),mould(.58,-1.9,lacquer),mould(1.14,-1.72,lacquer),
  mould(1.58,-1.64,lacquer)]);
 p.spin(shade,[mould(.54,seam-.36,shade),mould(.31,seam-.23,shade),mould(.31,seam+.13,shade)],false,false);
 const bottom=pad?-13.5:-10.85;
 p.spin(resin,[mould(3.5,bottom,cherry),mould(2.6,bottom+.22,resin),
   mould(1.3,bottom+.97,resin),mould(.32,bottom+2.84,cherry),
   mould(.02,seam-.89,resin),mould(.1,seam-.56,cherry),mould(.48,seam-.31,deep)]);
}

function earpiece(p:Press){
 // Long perforated slot with an actual shadowed mesh below the top lip.
 p.plate(deep,0,82.25,-1.38,10.6,2.4,1.18,.32,.12);
 p.plate(shade,0,82.25,-1.32,10,1.83,.87,.16,.055);
 for(let i=-10;i<=10;i++){
  p.plate([0x434141,.51,.086],i*.432,82.25,-1.235,.158,Math.abs(i)===10?1.22:1.67,.075,.14,.04,2);
 }
 for(const y of [81.95,82.42])p.plate([0x2d2624,.59,.045],0,y,-1.192,9.1,.101,.046,.068,.021,2);
 for(const x of [-18.42,18.42]){
  p.plate(deep,x,81.2,-1.49,3.16,3,.8,.24,.09);
  p.plate([0x9d1817,.68,.031],x,81.2,-1.13,2.85,2.68,.62,.58,.19);
 }
 p.torus(deep,13.25,82.18,-1.35,.88,.54,.28);
 p.stud(glass,13.25,82.18,-1.29,.55,.39,.16);
 p.stud([0xffc080,.28,.17,.92],13.25,82.18,-1.2,.26,.21);
}

function windowSeal(p:Press,x:number,y:number,z:number,w:number,h:number,r:number){
 const line=(extra:number,height:number,mat:Finish):Ring=>
   [contour(x,y,w+2*extra,h+2*extra,r+extra,8),z+height,mat];
 p.spin(deep,[line(1.22,-.32,cherry),line(1.2,-.04,deep),line(1.06,.08,deep),
   line(.8,.18,rubber),line(.41,.16,glass),line(.16,.085,lens),line(.09,-.085,shade)],false,false);
 p.plate(lens,x,y,z-.024,w+.28,h+.28,r+.12,.37,.072,8);
}

// Broad, almost planar cuts meet the sub-display frame on the outside.
// The perimeter blends down to the rear casing. Its facets are solid stock.
function facets(p:Press){
 const lower:Finish=[0xb51a13,.32,.058];
 const outer=contour(0,-45.5,46,83.55,2.24,10,12.25);
 const inner=contour(0,-39.7,24.8,33.6,1.3,10);
 const stack:Ring[]=[
   [outer,-.75,cherry],
   [outer.map(([x,y])=>[x*.987,y*.982-.61]),-.31,resin],
   [outer.map(([x,y])=>[x*.961,y*.967-1.13]),-.11,lower],
   [inner.map(([x,y])=>[x*1.035,y*1.021+.25]),1.75,lacquer],[inner,1.84,resin]
 ];
 p.spin(lacquer,stack);
}

function flash(p:Press,x:number,y:number){
 const frost:Finish=[0xf5eee2,.29,.112,.19];
 p.stud(deep,x,y,1.75,3.06,1.68,.18);
 p.torus(alloy,x,y,1.91,2.88,2.55,.42,40);
 p.spin(frost,[[circle(x,y,2.55,40),1.78],[circle(x,y,2.46,40),2.04,[0xb5bcba,.24,.123]],
  [circle(x,y,2.21,40),2.22,frost],[circle(x,y,1.44,40),2.42,frost],[circle(x,y,.68,40),2.49,frost]]);
 // Small concentric mould lines in each diffuser.
 for(let i=1;i<=3;i++){
  p.torus([0xbbbdb8,.44,.092],x,y,2.52-.05*i*i,.68*i+.026,.68*i-.036,.07,32);
 }
}

function outer(p:Press,m:Marks){
 p.at(0,0,-10.85,Math.PI,0,0,()=>{
   facets(p);
   windowSeal(p,0,-39.7,2.03,22.48,31.46,.72);
   p.label(m.clock,0,-39.7,2.018,22.32,31.32,[0xffffff,.18,.064,.65]);
   flash(p,-6.21,-14.27);flash(p,6.21,-14.27);
   // A low relief mark lies on the inclined wrist facet.
   p.at(-6.67,-70.42,.843,.076,0,0,()=>{
    p.label(m.badge,0,-.11,.16,11.4,2.14,raised);
    p.label(m.badge,0,0,.17,11.4,2.14,deep);
   });
 });
}

export function lid(p:Press,m:Marks,standby:boolean){
 shell(p);
 const {width:w,height:h,middle:y,z}=LCD;
 windowSeal(p,0,y,z,w,h,.53);
 if(standby)p.label(m.wall,0,y,z-.012,w,h,[0xffffff,.14,.051,.62]);
 earpiece(p);
 p.label(m.maker,0,7.69,-1.613,15.8,2.41,ink);
 for(const x of [-20.63,20.63]){
  p.plate(deep,x,7.45,-1.43,2.73,2.57,.62,.29);
  p.plate([0xb51d17,.71,.018],x,7.45,-1.14,2.56,2.4,.52,.45,.21);
 }
 outer(p,m);
}
