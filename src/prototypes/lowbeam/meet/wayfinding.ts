import { features, crowd, halfX, halfZ, local, type XY } from './layout.ts';

const dist=(p:XY,q:XY)=>Math.hypot(q.x-p.x,q.z-p.z);
const boxes=features.map(o=>({...o,s:Math.sin(o.yaw),c:Math.cos(o.yaw)}));
const within=(v:number,e:number)=>Math.abs(v)<e;
function touches(x:number,z:number,dx:number,dz:number,r:number){
 const t=Math.max(0,Math.min(1,-(x*dx+z*dz)/(dx*dx+dz*dz||1)));
 return (x+t*dx)**2+(z+t*dz)**2<r*r;
}
// Sweep the walker's disc against the same rounded car bodies as Terrace.
// For navigation, extra clearance at the corner keeps the arrow from
// alternating between two nearly equal routes as the walker turns.
export function clear(a:XY,b:XY,r=.312){
 const dx=b.x-a.x,dz=b.z-a.z;
 for(const o of crowd){
   if(touches(a.x-o.x,a.z-o.z,dx,dz,o.r+r))return false;
 }
 for(const o of boxes){
   const x=a.x-o.x,z=a.z-o.z;
   const u=x*o.c-z*o.s,v=x*o.s+z*o.c;
   const du=dx*o.c-dz*o.s,dv=dx*o.s+dz*o.c;
   const hx=o.width*.5-.17,hz=o.depth*.5-.17,pad=r+.17;
   if(Math.abs(u+du*.5)>hx+pad+Math.abs(du*.5)||Math.abs(v+dv*.5)>hz+pad+Math.abs(dv*.5))continue;
   // Segment versus both middle rectangles, then the four round ends.
   const h=Math.abs(u*dv-v*du);
   if(h<Math.abs(du)*hz+Math.abs(dv)*(hx+pad)&&within(v+dv*.5,hz+Math.abs(dv*.5)))return false;
   if(h<Math.abs(du)*(hz+pad)+Math.abs(dv)*hx&&within(u+du*.5,hx+Math.abs(du*.5)))return false;
   if(!dx&&!dz&&(within(u,hx)||within(v,hz)))return false;
   for(const i of [-hx,hx])for(const j of [-hz,hz])if(touches(u-i,v-j,du,dv,pad))return false;
 }
 return true;
}

function graph(){
 const nodes:XY[]=[];
 function add(q:XY){
   if(within(q.x,halfX-.78)&&within(q.z,halfZ-.77)&&clear(q,q,.36)&&!nodes.some(o=>dist(o,q)<.32))nodes.push(q);
 }
 for(const box of boxes){
   const x=box.width/2+.46,z=box.depth/2+.46;
   for(const i of [-x,x])for(const j of [-z,z])add(local(box,i,j));
 }
 for(const o of crowd)for(const i of [-.76,.76])for(const j of [-.76,.76])add({x:o.x+i,z:o.z+j});
 // The 64 m deck is static. Cache only sightlines between nearby corners.
 const links=nodes.map(()=>[] as {i:number;length:number}[]);
 for(let i=0;i<nodes.length;i++)for(let j=0;j<i;j++){
   const length=dist(nodes[i],nodes[j]);
   if(length>19||!clear(nodes[i],nodes[j],.34))continue;
   links[i].push({i:j,length});links[j].push({i,length});
 }
 return {nodes,links};
}
let shared:ReturnType<typeof graph>|undefined;
export class Directions {
 private end?:XY;
 private target?:XY;
 private facing=false;
 private aim:XY={x:0,z:0};
 private remainder=0;
 private last={x:Infinity,z:Infinity};
 private cost:number[]=[];
 private paths(q:XY){
   const {nodes,links}=shared??=graph();
   const open=new Set<number>();
   this.cost=nodes.map((o,i)=>{
     if(!clear(o,q))return Infinity;
     open.add(i);
     return dist(o,q);
   });
   while(open.size){
     let best=-1;
     for(const i of open)if(best<0||this.cost[i]<this.cost[best])best=i;
     open.delete(best);
     for(const {i,length} of links[best]){
       const lengthHere=length+this.cost[best];
       if(lengthHere>=this.cost[i])continue;
       this.cost[i]=lengthHere;open.add(i);
     }
   }
   this.end=q;
 }
 direction(p:XY&{yaw:number},end:XY,face:XY,close:boolean){
   if(end!==this.target||this.facing!==close||dist(p,this.last)>.18||dist(p,this.aim)<.31){
     this.target=end;this.facing=close;
     this.last.x=p.x;this.last.z=p.z;
     this.aim=close?face:end;this.remainder=0;
     if(!close&&!clear(p,end,.272)){
       if(end!==this.end)this.paths(end);
       let best=Infinity;
       const {nodes}=shared!;
       for(const margin of [.35,.272]){
         for(let i=0;i<nodes.length;i++){
           const q=nodes[i],span=dist(q,p),cost=this.cost[i]+span;
           if(cost>=best||span<.14||!clear(p,q,margin))continue;
           best=cost;this.aim=q;this.remainder=this.cost[i];
         }
         if(best!==Infinity)break;
       }
     }
   }
   return {bearing:Math.atan2(this.aim.x-p.x,p.z-this.aim.z)-p.yaw,
     distance:Math.max(1,Math.ceil(dist(p,this.aim)+this.remainder))};
 }
}
