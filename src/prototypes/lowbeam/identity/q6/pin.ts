import {Press,circle,shade,rubber,alloy,glass,resin,cherry,type Finish} from './mould.ts';

const ring:Finish=[0x942016,.32,.063];
const cut:Finish=[0xd13225,.32,.065];
const flange:Finish=[0x47100f,.42,.057];
const rim:Finish=[0x373d45,.24,.21];

// The end bearings are moulded into the lower leaf. The two sleeves behind
// the raised knuckle belong to the lid and rotate around the fixed camera.
export function barrel(p:Press,moving:boolean){
 const radius=4.05;
 const section=(a:number,b:number,r:number,f:Finish)=>{
  p.at(0,0,0,0,Math.PI/2,0,()=>{
   p.spin(f,[[circle(0,0,r-.36,56),a,ring],[circle(0,0,r-.08,56),a+.22,f],
    [circle(0,0,r,56),a+.58,f],[circle(0,0,r,56),b-.58,f],[circle(0,0,r-.1,56),b-.23,f],
    [circle(0,0,r-.4,56),b,ring]]);
  });
 };
 for(const sign of [-1,1]){
   if(moving){
     const x=sign*10.76;
     p.plate(cherry,x,4.66,-2.2,7.38,6.15,.94,3.6,.52);
     section(x-3.785,x+3.785,radius,resin);
   }else{
     const x=sign*19.5;
     p.plate(resin,x,-4.56,-1.79,9.35,6.57,1.18,4.1,.63);
     section(x-4.78,x+4.78,radius,cut);
     p.at(x+sign*4.18,0,0,0,sign*Math.PI/2,0,()=>{
       p.stud(cherry,0,0,.8,3.66,1.07,.34);
       p.torus(flange,0,0,.9,2.57,2.22,.2);
       p.stud(ring,0,0,.973,2.17,.53,.2);
     });
   }
 }
 if(moving)return;
 section(-22,22,radius-.43,shade);
 section(-6.832,6.832,radius+.12,resin);
 // Serrations allow the camera to be turned with a fingertip.
 for(const sign of [-1,1]){
  const x=5.9*sign;
  for(let i=0;i<24;i++)p.at(x,0,0,i*Math.PI/12,0,0,()=>{
    p.plate(ring,0,0,4.24,.5,.36,.115,.27,.069,2);
  });
 }
 // Concentric retaining rings, iris, coated lens and two pin highlights.
 p.stud(flange,0,0,4.06,3.59,2.08,.26,48);
 p.torus(cherry,0,0,4.29,3.45,3.04,.86,48);
 p.torus(alloy,0,0,4.31,3.075,2.865,.41,48);
 p.torus(rubber,0,0,4.35,2.87,2.31,.56,48);
 p.torus(rim,0,0,4.24,2.31,2.15,.38,48);
 p.torus(shade,0,0,4.18,2.16,1.63,.59,48);
 p.stud(glass,0,0,4.18,1.645,.38,.122);
 p.torus([0x31646b,.21,.18],0,0,4.275,1.41,1.12,.167);
 p.stud([0x031328,.112,.029],0,0,4.37,1.125,.245,.14);
 p.stud([0x86d8dc,.16,.21,.56],-.62,.76,4.431,.25,.103,.045);
 p.stud([0xedefff,.19,.27,.88],-.31,1.11,4.377,.117,.107,.03);
}

// The rubber boot is seated behind the keypad. It clears the display
// knuckle for the full swing, and ends in a slightly crowned cap.
export function aerial(p:Press){
 // The aerial rises behind the hinge. Blend the socket into the rear
 // shoulder and leave a clear path for the moving display at full lift.
 p.at(20.6,-9.35,-11.02,0,Math.PI,0,()=>{
   p.plate(resin,0,0,4.03,7.39,12.76,2.22,7.48,1.18,8);
 });
 p.at(20.6,-8,-14.56,-Math.PI/2,0,0,()=>{
   p.stud(cherry,0,0,6.2,3.4,12,.28);
   p.torus(rubber,0,0,6.345,3.19,2.65,.46);
   p.spin(resin,[[circle(0,0,2.9),6.16,cherry],[circle(0,0,2.78),6.59,resin],
    [circle(0,0,2.56),19.19,resin],[circle(0,0,2.54),19.46,cherry],
    [circle(0,0,2.53),19.64,resin],[circle(0,0,2.33),20.09,cut],[circle(0,0,1.86),20.27,resin]]);
 });
}
