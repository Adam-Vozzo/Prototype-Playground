import {eyeY} from './cut.ts';
import {alloy,cos,ease,enamel,knit,max,PI,sides,sin,v,type Pattern,type Strand} from './pattern.ts';
import type {Rig} from './rig.ts';

// Open eye port, rolled gasket, protruding chin bar and a raised smoked
// shield. The blade pivots about the same lateral axle on both temples.
export function helmet(m:Pattern,r:Rig){
 const {cut:c,head}=r;
 const slate=0x242733,ink=0x151922,white=c.shell;
 const profile=[
  [-111,81,116,87,ink],[-114,93,131,106,slate],[-111,99,141,111,ink],
  [-105,101,145,117,ink],[-99,103,148,119,white],[-87,104,150,121,white],
  [-63,104,149,124,white],[-41,103,145,127,white],[-34,103,143,128,slate],
  [-28,102,141,128,ink],[20,105,124,128,ink],[27,106,125,127,slate],
  [33,106,127,126,white],[51,104,126,124,white],[72,100,119,118,white],
  [92,94,109,108,white],[109,82,93,94,white],[124,66,71,75,white],
  [135,46,45,51,white],[141,21,21,23,white]
 ];
 const shell=(a:number,j:number,d=0)=>{
  const [y,w,f,b]=profile[j],front=cos(a);
  const lift=ease(4,0,j)*(1-front)*14;
  const rim=j===9?-4*sin(a)**2+7*max(0,cos(3*a)):j===10?5*max(0,front):0;
  return v((w+d)*sin(a),eyeY+y+lift+rim,((front>0?f:b)+d)*front-4);
 };
 const angle=(i:number)=>(i-18)*PI/18;
 const rings=profile.map((p,j)=>Array.from({length:36},(_,i)=>
  m.put(shell(angle(i),j),p[4],head,enamel,.86+.14*ease(0,10,j))));
 for(let j=0;j<rings.length-1;j++){
  for(let i=0;i<36;i++){
   if(j===9&&i>=12&&i<24)continue;
   const next=(i+1)%36;
   m.quad(rings[j][i],rings[j][next],rings[j+1][next],rings[j+1][i]);
  }
 }
 const center=m.put(v(0,eyeY+142,-4),white,head,enamel);
 for(let i=0;i<36;i++)m.tri(rings[19][i],rings[19][(i+1)%36],center);
 for(const j of [9,10]){
  const seal:Strand[]=[];
  for(let i=12;i<=24;i++)seal.push([shell(angle(i),j,1),3.2]);
  m.sweep(seal,v(0,1),ink,head,knit,6);
  m.grid(12,2,(i,k)=>{
   const p=shell(angle(i+12),j,-12*k);
   p.y+=(j===9?-1:1)*k*4;
   return m.put(p,slate,head,knit);
  },j===10);
 }
 const vents=[[-.38,-.28],[-.24,-.14],[-.10,-.03],[.03,.1],[.14,.24],[.28,.38]];
 for(const [left,right] of vents){
  m.grid(1,1,(i,j)=>{
   const p=shell(i?right:left,j+5,2);
   p.y+=j?-5:7;
   return m.put(p,ink,head,knit);
  });
 }
 for(const s of sides){
  m.grid(2,1,(i,j)=>m.put(shell(s*PI/3,j+9,-14*i),slate,head,knit),s<0);
  // Dark cheek pads run behind the temples to close the open eye port.
  m.grid(5,4,(i,j)=>{
   const t=i/5;
   const p=shell(s*PI/3,9,0).lerp(shell(s*PI/3,10),j/4);
   p.x-=s*41*t;p.y+=17*t*(j/2-1);
   p.z-=28*t+4*sin(PI*t);
   return m.put(p,ink,head,knit,.51+.33*sin(PI*t));
  },s>0);
  // Sample in register with the shell to keep both edges tangent across
  // the seam at the nape, even when seen at a grazing angle.
  m.grid(13,2,(i,j)=>{
   const a=s*(5+i)*PI/18;
   const lift=.96*ease(1.25,2.81,a*s);
   const level=5+[.24,.79,.99][j]+lift;
   const low=Math.floor(level);
   const p=shell(a,low,1.2).lerp(shell(a,low+1,1.2),level-low);
   return m.put(p,j===2?c.tape:slate,head,enamel);
  },s<0);
  const pivot=(x:number)=>v(x*s,eyeY+19,16);
  m.sweep([[pivot(99),21],[pivot(111),21],[pivot(115),18],[pivot(116),2]],v(0,1),slate,head,enamel,16);
  m.sweep([[pivot(116),10],[pivot(119),9],[pivot(120),2]],v(0,1),0x9b9995,head,alloy,12);
 }
 m.grid(36,2,(i,j)=>{
  const p=shell(angle(i),0,-23*j);
  p.y+=10*j;
  return m.put(p,ink,head,knit,.48);
 },true,true);
 const shield=(a:number,q:number,pad=0)=>{
  const ca=cos(a),sa=sin(a),h=max(0,ca);
  const width=110-15*q*h+pad;
  return v(width*sa,eyeY+13+18*h+q*(18+55*h),21+ca*(119-23*q+pad));
 };
 const rim:Strand[]=[];
 for(let i=0;i<=28;i++)rim.push([shield((i-14)*PI/28,0),2.35]);
 m.sweep(rim,v(0,1),0x93949d,head,alloy,6);
 m.grid(28,5,(i,j)=>{
  const a=(i-14)*PI/28,p=shield(a,j/5);
  const tint=[0x182130,0x303c53,0x384559,0x282d42,0x202530,0x131824][j];
  return m.put(p,tint,head,alloy);
 },false,false,'both');
 for(const s of sides){
  m.grid(5,1,(i,j)=>{
   const t=(i+1)/6;
   const a=s*t*.87;
   const p=shield(a,.60+t*.18+.055*j,3);
   return m.put(p,c.tape,head,enamel);
  },s<0);
 }
}
