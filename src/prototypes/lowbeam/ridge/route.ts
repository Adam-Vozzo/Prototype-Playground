import * as T from 'three';
import {clamp,smooth,type Frame} from '../route.ts';

// Nami Pass. Bearing is clockwise from -Z, the bay lies east (+X).
// Each entry is the length in metres then the net change of heading.
// The transition into an arc has continuous curvature and curvature rate.
const plan=[
  [180,0],[132,40],[66,0],[255,-102],[101,0],[212,86],[50,0],[98,-38],[160,0],
  [154,-60],[105,0],[220,163],[116,0],[168,-48],[137,0],[189,-135],[144,0],
  [140,52],[40,0],[174,73],[390,0],[138,-38],[62,0],[140,-79],[120,0],
  [162,-38],[112,0],[196,168],[120,0],[158,-158],[84,0],[214,120],[95,0],
  [142,-61],[114,0],[106,37],[48,0],[143,-46],[90,0],[263,141],[262,0],
] as const;
export const summit=6000, verge=4.8, apron=200, spanIn=2880, spanOut=3192;
const grade=[
  [-200,.009],[135,.009],[290,.045],[520,.067],[685,.023],[870,-.016],[991,.017],[1110,.016],
  [1230,.077],[1430,.102],[1585,.046],[1690,.042],[1800,.088],[2015,.111],
  [2140,.055],[2295,.051],[2460,.074],[2680,.028],[2790,-.032],[2870,-.009],
  [3200,-.009],[3320,.042],[3500,.089],[3750,.108],[3960,.067],[4140,.051],[4244,.094],
  [4380,.036],[4450,.039],[4540,.084],[4700,.075],[4860,.096],[5020,.063],
  [5170,.015],[5300,.028],[5440,.097],[5550,.059],[5670,.026],[5790,.006],[6200,.006]
];
export type Turn={start:number;end:number;arc:number;radius:number;ease:number};
const rad=Math.PI/180;
function build(){
 const turns:Turn[]=[];
 const frames:Frame[]=[];
 let bearing=0,index=-apron,gi=0;
 const p=new T.Vector3(0,49-.009*apron,apron*Math.sqrt(1-.009*.009));
 for(const [len,angle] of [[apron,0],...plan,[apron+1,0]]){
   const ease=Math.min(len*.21,36);
   // A sampled midpoint quadrature avoids an angular seam at the next straight.
   const weight=(x:number)=>smooth(Math.min(x,len-x)/ease);
   let sum=0;
   for(let j=0;j<len;j++)sum+=weight(j+.5);
   const k=angle*rad/sum;
   if(angle)turns.push({start:index,end:index+len,arc:angle,radius:1/Math.abs(k),ease});
   for(let j=0;j<len;j++,index++){
     while(gi+2<grade.length&&index>=grade[gi+1][0])gi++;
     const [s,h]=grade[gi],[end,v]=grade[gi+1];
     const slope=h+(v-h)*smooth((index-s)/(end-s));
     const c=Math.sqrt(1-slope*slope);
     const f=new T.Vector3(Math.sin(bearing)*c,slope,-Math.cos(bearing)*c);
     const r=new T.Vector3(Math.cos(bearing),0,Math.sin(bearing));
     const u=r.clone().cross(f);
     frames.push({p:p.clone(),f,r,u,yaw:-bearing,curve:k*weight(j),slope:Math.asin(slope)});
     const change=k*weight(j+.5);
     const rise=h+(v-h)*smooth((index+.5-s)/(end-s));
     const run=Math.sqrt(1-rise*rise);
     p.x+=Math.sin(bearing+change*.5)*run;
     p.y+=rise;
     p.z-=Math.cos(bearing+change*.5)*run;
     bearing+=change;
   }
 }
 return {frames,turns};
}
let source:ReturnType<typeof build>|undefined;
function data(){return source??=build();}
export const sectors=[
  [0,'Breakwater'],[660,'Mill Village'],[1200,'Cedar Steps'],[2090,'The Bluff'],
  [2730,'Kite Bridge'],[3290,'Cloud Forest'],[3880,'Paper Folds'],
  [4750,'Old Shrine'],[5430,'Sunrise Point']
] as const;
// Both races, the road mesh, the vegetation and pace notes all sample this
// same open centreline. Scenery coordinates are always for the ascent.
export class RidgeRoad {
 readonly length=summit;
 readonly half=verge;
 readonly descending:boolean;
 private reversed?:Frame[];
 private bends?:Turn[];
 constructor(descending=false){this.descending=descending;}
 world(s:number){return this.descending?summit-s:s;}
 private get table(){
    if(!this.descending)return data().frames;
    return this.reversed??=data().frames.map(({p,f,u,r,curve,slope,yaw})=>({
     p,u,f:f.clone().negate(),r:r.clone().negate(),curve:-curve,slope:-slope,yaw:yaw+Math.PI
    })).reverse();
 }
 get turns():readonly Turn[]{
   if(!this.descending)return data().turns;
   return this.bends??=data().turns.map(t=>({...t,start:summit-t.end,end:summit-t.start,arc:-t.arc})).reverse();
 }
 frame(s:number){return this.table[apron+clamp(Math.round(s),-apron,summit+apron)];}
 at(s:number,x=0,h=0,target=new T.Vector3()){
   const z=clamp(s+apron,0,summit+2*apron),n=Math.min(summit+2*apron-1,Math.floor(z)),t=z-n;
   const frames=this.table,a=frames[n],b=frames[n+1];
   target.lerpVectors(a.p,b.p,t);
   if(x)target.addScaledVector(a.r,x*(1-t)).addScaledVector(b.r,x*t);
   if(h)target.addScaledVector(a.u,h*(1-t)).addScaledVector(b.u,h*t);
   return target;
 }
 tangent(s:number,target=new T.Vector3()){
   const n=Math.floor(s);
   return target.lerpVectors(this.frame(n).f,this.frame(n+1).f,s-n).normalize();
 }
 distance(a:number,b:number){return a-b;}
 tunnel(_s:number){return false;}
 enclosure(_s:number){return 0;}
 bridge(s:number){const a=this.world(s);return a>=spanIn&&a<=spanOut;}
 district(s:number){
   const t=this.world(s);
   for(let i=sectors.length-1;i>0;i--)if(t>=sectors[i][0])return sectors[i][1];
   return sectors[0][1];
 }
}
export const ridge=new RidgeRoad(),descent=new RidgeRoad(true);
