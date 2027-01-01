import type { MeshWriter } from './roadworks.ts';
import { mod, route } from './route.ts';

// A circuit feeds each pair of casings. Narrow service bays and sections
// with ageing tubes have lower output. Geometry, paint, concrete and tarmac
// all use the same station number. Lamp temperatures never move with the eye.
const lamps=route.length/12;
export function tubePower(metres:number,side:number){
  const bank=mod(Math.round((metres-8)/12),lamps);
  const circuit=mod(bank+(side>0?7:0),19);
  if(circuit===4)return .072;
  if(circuit===3||circuit===10)return .53;
  return bank%4===1?.82:1;
}

export function tubeColour(metres:number){
  const n=mod(Math.round((metres-8)/12),lamps);
  if(n>=408&&n<432)return 0xffaa54;
  if(n>=271&&n<275)return 0xffc68b;
  return n%6===1?0xc2ffe8:0xc4edff;
}

export const tubeGL=/* glsl */`
float circuitPower(float s,float x){
  float bank=floor((s-2.)/12.);
  float circuit=mod(bank+step(0.,x)*7.,19.);
  if(circuit==4.)return .072;
  if(circuit==3.||circuit==10.)return .53;
  return mod(bank,4.)==1.?.82:1.;
}
vec3 circuitColour(float s){
  float n=floor((s-2.)/12.);
  if(n>=408.&&n<432.)return vec3(1.,.402,.089);
  if(n>=271.&&n<275.)return vec3(1.,.565,.258);
  return mod(n,6.)==1.?vec3(.54,1.,.807):vec3(.552,.847,1.);
}
float lampBand(float offset){
  float t=max(0.,abs(offset)-1.24);
  return 1./(1.+t*t*.355);
}
`;

// The long immersed section has a flat roof. The shorter older cutting
// has a flared concrete vault and twin conduits along its shoulders.
export function tunnelSection(g:MeshWriter,start:number,end:number,k:number){
 const older=start>=408*12;
 const tile=older?0xd7b893:0xaea993, backing=0x272c2c, steel=0x767d7b;
 const x=(m:number)=>k*m;
 const shell=older?0x776859:0x686d68;
 const top=older?4.31:5.14;
 g.sheet(x(6.93),1,x(6.93),top,start,end,tile,2);
 if(older){
   let last=6.93,h=top;
   for(let j=1;j<=8;j++){
     const a=j*Math.PI/16;
     const next=6.93*Math.cos(a),u=top+2.96*Math.sin(a);
     g.sheet(x(last),h,x(next),u,start,end,shell,0);
     last=next;h=u;
   }
 }else{
   g.sheet(x(6.93),top,x(5.79),6.49,start,end,shell,0);
   g.sheet(x(5.79),6.49,0,6.49,start,end,0x535553,0);
   // Recessed extraction grille and brackets over the centre lane.
   g.sheet(x(1.54),6.48,x(1.54),6.24,start,end,steel,3);
   g.sheet(x(1.54),6.24,x(1.43),6.24,start,end,0x827d6f,3);
   g.sheet(x(1.43),6.32,0,6.32,start,end,0x272724,4);
 }
 const accent=older?0x387e85:0xe19732;
 g.sheet(x(6.912),1.34,x(6.912),1.997,start,end,accent,2);
 g.sheet(x(6.904),2.045,x(6.904),2.135,start,end,0x373739,2);
 g.sheet(x(6.878),top-.42,x(6.878),top-.19,start,end,backing,3);
 g.sheet(x(6.878),top-.19,x(6.63),top-.19,start,end,steel,3);
 g.sheet(x(6.63),top-.19,x(6.63),top-.27,start,end,0x575e5d,3);
 g.sheet(x(6.63),top-.27,x(6.86),top-.36,start,end,backing,4);
 // Long rigid busbars above the glints. Foreground cable trays provide
 // parallax at speed and a dark surround for the luminous tubes.
 g.sheet(x(4.85),6.48,x(4.85),6.16,start,end,0x3c3e3e,3);
 g.sheet(x(4.85),6.16,x(4.32),6.16,start,end,0x292c2c,3);
 g.sheet(x(4.32),6.16,x(4.32),6.48,start,end,steel,3);
 for(let j=start;j<end;j+=12){
   const s=j+8,energy=tubePower(s,k);
   g.box(x(6.81),(1+top)*.5,j,.207,top-1,.194,0x696e68,0);
   g.box(x(6.69),(1+top)*.5,j,.055,top-1,.29,0x848680,3);
   g.box(x(6.71),top-.23,j+4.2,.47,.46,.1,0x666960);
   g.box(x(6.71),top-.23,j+8.4,.47,.46,.1,0x666960);
   if(!older){
     g.box(x(2.96),6.35,j,5.91,.25,.22,0x434748,3);
     g.box(x(1.04),6.204,j,2.08,.089,.22,0x676b6b,3);
     for(let r=0;r<3;r++)g.box(x(.72),6.257,j+2.05+r*.51,1.44,.085,.12,0x6c706a,4);
   }
   const len=older?2.23:3.08;
   g.box(x(4.6),6.08,s,.87,.265,len+.39,0x50534f,3);
   g.box(x(4.6),5.935,s,.71,.061,len+.165,0x1b2022,3);
   for(const lug of [-1,1]){
     g.box(x(4.6+.465*lug),6.068,s,.067,.14,len+.18,steel,3);
     g.box(x(4.6+.134*lug),5.885,s,.192,.047,len,0xfffdf2,-1,(older?5.2:4.32)*energy);
     g.box(x(4.6),5.85,s+lug*len*.467,.67,.044,.046,0x46484b,3);
   }
 }
 if(!route.tunnel(start-1)){
   g.box(x(3.9),7.56,start,7.8,2.36,1.6,0x8b8a80,0);
   g.box(x(7.52),3.39,start,1.26,6.6,1.6,0x8b8a80,0);
   g.sheet(0,6.365,x(6.88),6.365,start-.8,start+1.3,0x353937,3);
 }
}
