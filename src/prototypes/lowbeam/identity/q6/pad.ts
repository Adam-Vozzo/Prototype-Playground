import {Press,contour,circle,shade,alloy,rubber,keycap,cherry,resin,white,type Finish} from './mould.ts';
import {shell} from './casting.ts';
import type {Marks} from './print.ts';

const dark:Finish=[0x10161d,.49,.061];
const grey:Finish=[0x39404a,.38,.059];
const light:Finish=[0xe3f7ff,.41,.034,.5];
const trimming:Finish=[0x525556,.4,.17];
const inset:Finish=[0x620e10,.41,.039];
const PI=Math.PI;

// Distances to the centres of the keycaps below the pin. These positions
// drive both the injection mould and the pointer/keyboard hit projections.
export const keys=[
 ['soft',-15.7,9.61],['back',15.7,9.61],['call',-15.7,19],['end',15.7,19],
 ['up',0,8.02],['right',6.27,14.29],['down',0,20.56],['left',-6.27,14.29],['ok',0,14.29],
 ...Array.from('123456789*0#',(d,i)=>[d,(i%3-1)*13.36,32.39+Math.floor(i/3)*11.43] as const)
] as const;
export function capNumber(id:string,side=false){
 return 1+keys.findIndex(([k])=>k===(side?'end':id==='fold'?'back':id));
}

function button(p:Press,m:Marks,i:number){
 const [code,x,down]=keys[i],y=-down;
 p.stud(inset,x,y,-1.31,3.86,.54,.18);
 p.torus(shade,x,y,-1.08,3.51,3.04,.29);
 p.key=i+1;
 p.spin(keycap,[[circle(x,y,3.1),-1.56,dark],[circle(x,y,3.11),-.96,dark],
  [circle(x,y,2.99),-.59,keycap],[circle(x,y,2.51),-.31,grey],[circle(x,y,2.12),-.255,keycap]]);
 p.at(x,y,0,0,0,i===2?.47:0,()=>{
   if(code==='call'||code==='end'){
     p.label(m.call,0,0,-.236,4.3,2.75,code==='call'?[0x4bf395,.38,.031,.9]:[0xff4333,.37,.027,1.05]);
   }else p.plate(light,0,0,-.223,3.19,.49,.201,.095,.045);
 });
 p.key=0;
}

function cross(p:Press,m:Marks){
 p.at(0,-14.29,0,0,0,0,()=>{
  p.stud(inset,0,0,-1.35,9.87,.68,.24,64);
  p.torus(shade,0,0,-1.13,9.58,8.91,.66,64);
  p.torus(trimming,0,0,-.84,9.33,8.86,.49,64);
  p.stud(dark,0,0,-.6,8.91,1.11,.22,64);
  p.torus(keycap,0,0,-.41,8.85,8.43,.5,64);
  for(let i=0;i<4;i++)p.at(0,0,0,0,0,-i*PI/2,()=>{
    // Finger saddle runs from the central square to the rim. A narrow
    // nickel surround leaves a split between independently moving keys.
    p.plate(shade,0,5.87,-.53,6.22,5.57,1.39,.73,.144);
    p.key=5+i;
    p.spin(grey,[[contour(0,5.9,5.81,5.34,1.36),-1.08,dark],[contour(0,5.9,5.81,5.34,1.36),-.5,trimming],
     [contour(0,5.9,5.56,5.08,1.22),-.21,grey],[contour(0,5.81,5.11,4.26,1.03),-.154,keycap]]);
    p.label(m.arrow,0,6.21,-.137,2,1.45,light);
    p.key=0;
  });
  p.plate(rubber,0,0,-.619,6.67,6.67,.81,.97,.26);
  p.key=9;
  p.plate(keycap,0,0,-.15,6.12,6.12,.92,1.13,.45,7);
  p.label(m.ok,0,0,-.137,3.68,1.84,[0xffe4a1,.44,.041,.72]);
  p.key=0;
 });
}

function number(p:Press,m:Marks,i:number){
 const [code,x,d]=keys[i],y=-d;
 p.plate(inset,x,y,-1.51,13.37,8.87,1.3,.48,.12);
 p.plate(shade,x,y,-1.28,13.22,8.5,1.02,.63,.24);
 p.key=i+1;
 p.spin(keycap,[[contour(x,y,12.89,8.01,.84),-1.55,dark],[contour(x,y,12.96,7.95,.83),-1,dark],
  [contour(x,y,12.63,7.75,.77),-.621,grey],[contour(x,y,12.48,7.38,.69),-.49,keycap],
  [contour(x,y-.11,11.97,6.34,.6),-.41,keycap]]);
 p.label(m[code],x,y,-.388,10.8,4.99,white);
 if(code==='5')p.stud(trimming,x,y-2.74,-.226,.31,.29,.14,16);
 p.key=0;
}

function back(p:Press,m:Marks){
 p.at(0,0,-13.49,0,PI,0,()=>{
  p.plate(inset,0,-50.4,.13,40.4,65.24,7.9,.8,.24);
  p.plate(cherry,0,-50.4,.49,39.93,64.8,7.7,.961,.379);
  p.plate(resin,0,-50.45,.57,39.35,64.22,7.43,.43,.206);
  p.plate(rubber,0,-19.8,.68,8.46,2.83,.79,.37,.166);
  for(let i=-4;i<=4;i++)p.plate(trimming,i*.75,-19.8,.827,.23,1.88,.09,.23,.073);
  p.label(m.spec,0,-42.5,.59,15.56,9.29,[0x670c0a,.54,.043]);
  for(let i=-4;i<=4;i++)p.plate(i===0?inset:cherry,i*2.02,-70.7,.765,.74,5.39-Math.abs(i)*.69,.31,.28,.12);
  for(const x of [-15,15]){
    p.stud(shade,x,-11.98,.12,1.54,1.1);
    p.stud(alloy,x,-11.98,.27,1.19,.44,.14);
    for(let i=0;i<2;i++)p.plate(shade,x,-11.98,.29,i?.31:1.64,i?1.64:.31,.14,.21);
  }
 });
 // A recessed I/O flap and two independent rocker contacts.
 for(const side of [-1,1])p.at(24.83*side,-32,-7.32,0,PI*side/2,0,()=>{
  p.plate(inset,0,0,.136,5.21,21.67,2.18,1.16,.3);
  p.plate(rubber,0,0,.255,4.76,21.31,2,1.15,.31);
  if(side===1){
   for(const y of [-5.17,5.17]){
    p.plate(keycap,0,y,.81,4.17,9.82,1.47,1,.39);
    p.plate(trimming,0,y,.88,2.28,.36,.132,.19,.09);
    if(y>0)p.plate(trimming,0,y,.88,.36,2.28,.132,.19,.09);
   }
  }else {
   p.plate(cherry,0,0,.49,4.55,20.53,1.84,.78,.32);
   p.plate(inset,0,-7,.54,1.93,2.87,.76,.21);
  }
 });
 p.at(0,-88.45,-7.63,PI/2,0,0,()=>{
   p.plate(shade,0,0,.47,13.64,4.14,1.29,1,.46);
   p.plate(rubber,0,0,.56,13.3,3.71,1,1.1,.26);
   p.plate(inset,0,0,.64,11.49,2.81,.63,.36);
   for(let i=-6;i<=6;i++)p.plate([0xb58551,.25,.31],i*.777,0,.674,.35,1.5,.09,.21,.05,2);
 });
}

export function keypad(p:Press,m:Marks){
 p.at(0,0,0,0,0,PI,()=>shell(p,true));
 back(p,m);
 for(let i=0;i<4;i++)button(p,m,i);
 cross(p,m);
 for(let i=9;i<keys.length;i++)number(p,m,i);
 for(const side of [-1,1]){
  p.plate(cherry,19.7*side,-77.41,-1.41,2,2,.56,.55,.206);
  p.stud(inset,19.7*side,-77.41,-1.35,.68,.32,.14);
 }
 p.plate(inset,0,-80.04,-1.46,5.76,1.82,.87,.37);
 for(let i=-2;i<=2;i++)p.stud(shade,i*.91,-80.04,-1.39,.34,.24,.071,12);
 p.label(m.mark,0,-74.63,-1.59,7.8,4.43,[0x760d10,.49,.051]);
}
