import {clamp,damp} from '../route.ts';
import type {Face} from '../workshop/model.ts';
import type {Car} from '../chassis.ts';

type Edge={x:number;z:number;dx:number;dz:number;inv:number};
const radius=.261;
const cell=(x:number,z:number)=>Math.floor(x)+Math.floor(z)*80;

// In the bay the same faces used by the light bake define the walkable
// space. Project upright faces between boot and head height onto the slab.
// A one-metre broad phase keeps the thousands of tool edges out of a step.
export class Floor {
 private bins=new Map<number,Edge[]>();
 constructor(faces:Face[]){
   const seen=new Set<string>();
   const edge=(x:number,z:number,u:number,v:number)=>{
     const digit=(n:number)=>Math.round(n*28);
     const key=digit(x)+','+digit(z)+'/'+digit(u)+','+digit(v);
     if(seen.has(key))return;
     seen.add(key);
     const dx=u-x,dz=v-z;
     const wall={x,z,dx,dz,inv:1/Math.max(.0000001,dx*dx+dz*dz)};
     for(let i=Math.floor(Math.min(x,u)-.421);i<=Math.floor(Math.max(x,u)+.421);i++){
       for(let j=Math.floor(Math.min(z,v)-.421);j<=Math.floor(Math.max(z,v)+.421);j++){
         const id=cell(i,j);
         let bucket=this.bins.get(id);
         if(!bucket)this.bins.set(id,bucket=[]);
         bucket.push(wall);
       }
     }
   };
   for(const f of faces){
     const {a,b,c,d}=f,lo=Math.min(a[1],b[1],c[1],d[1]),hi=Math.max(a[1],b[1],c[1],d[1]);
     if(lo>1.86||hi<.104||hi-lo<.004||f.zone==='contact'||f.zone==='floor')continue;
     if(Math.min(a[2],b[2],c[2],d[2])>20||Math.min(a[0],b[0],c[0],d[0])>10.6)continue;
     const corners=[a,b,c,d];
     // Horizontal edges of a vertical quad coincide in the projection.
     // Keep its longest edge. The short end of a stanchion is a point.
     let p=a,q=a,length=-1;
     for(let i=0;i<4;i++)for(let j=i+1;j<4;j++){
       const h=corners[i],k=corners[j],l=(h[0]-k[0])**2+(h[2]-k[2])**2;
       if(l>length){length=l;p=h;q=k;}
     }
     if(q[0]<p[0]||q[0]===p[0]&&q[2]<p[2])[p,q]=[q,p];
     edge(p[0],p[2],q[0],q[2]);
   }
   // The chain, containers and threshold delimit the working berth.
   edge(.64,10,.64,20);edge(10,10,10,20);edge(.64,19.58,10,19.58);
   edge(-10,10,2.56,10);edge(8.42,10,10,10);
   edge(-24.94,-29.56,-19.84,-29.56);
   edge(-23.27,-29.24,-22.01,-29.24);
 }
 // Clearance tests for the walking guide use the same broad phase and
 // vehicle silhouette as boots. Ease away from a wall at the start.
 clear(a:{x:number;z:number},b:{x:number;z:number},car:Car,pad=.153){
   const dx=b.x-a.x,dz=b.z-a.z,span=Math.hypot(dx,dz);
   const n=Math.ceil(span/.133),probe={x:a.x,z:a.z};
   for(let i=1;i<=n;i++){
     const t=i/n;
     const x=a.x+dx*t,z=a.z+dz*t;probe.x=x;probe.z=z;
     this.resolve(probe,car,Math.min(pad,i*.024));
     if((probe.x-x)**2+(probe.z-z)**2>1e-8)return false;
   }
   return true;
 }
 resolve(p:{x:number;z:number},car:Car,pad=0){
   const limit=radius+pad;
   for(let loop=0;loop<4;loop++){
     const startX=p.x,startZ=p.z;
     const brush=(x:number,z:number,r:number)=>{
       const dx=p.x-x,dz=p.z-z,l2=dx*dx+dz*dz;
       if(l2>=r*r||l2<1e-14)return;
       const push=r/Math.sqrt(l2)-1;
       p.x+=dx*push;p.z+=dz*push;
     };
     // The mirrors and the lips of the splitters are outside the body.
     brush(clamp(p.x,-.79,.79),clamp(p.z,car===2?-1.725:-2.063,car===0?2.107:car===1?1.937:1.718),limit+.214);
     brush(clamp(p.x,-.992,.992),-.619,limit+.056);
     const bucket=this.bins.get(cell(p.x,p.z));
     if(bucket)for(const w of bucket){
       const t=clamp(((p.x-w.x)*w.dx+(p.z-w.z)*w.dz)*w.inv);
       brush(w.x+w.dx*t,w.z+w.dz*t,limit);
     }
     if((startX-p.x)**2+(startZ-p.z)**2<1e-12)return true;
   }
   return false;
 }
}

export type Boots={forward:number;side:number;turn:number;look:number;quick:boolean};
export class Walker {
 x=3.15;z=4.22;yaw=-.637;pitch=-.169;
 aboard=false;hood=0;door=0;sealed=0;
 height=1.61;eye=1.61;roll=0;fov=59;low=false;
 vx=0;vz=0;speed=0;step=0;stride=0;odometer=0;lean=0;
 get surface(){return this.z>10?'Ferry berth':this.z< -10?'Loading lane':'Bay 06';}
 get facingX(){return Math.sin(this.yaw);}
 get facingZ(){return -Math.cos(this.yaw);}
 turn(right:number,up:number){
   this.yaw=(this.yaw+right)%(Math.PI*2);
   this.pitch=clamp(this.pitch+up,-1.293,1.29);
 }
 stepOn(floor:Pick<Floor,'resolve'>,car:Car,input:Boots,dt:number,motion:number,aspect:number){
   const {side,forward,turn,look,quick}=input;
   this.turn(dt*turn*2.24,dt*look*1.68);
   const s=this.facingX,c=-this.facingZ;
   const pace=(this.low?1.35:quick?4.53:2.49)/Math.max(1,Math.hypot(forward,side));
   const rate=forward||side?13:18;
   this.vx=damp(this.vx,(forward*s+side*c)*pace,rate,dt);
   this.vz=damp(this.vz,(side*s-forward*c)*pace,rate,dt);
   const n=Math.max(1,Math.ceil(dt*Math.hypot(this.vx,this.vz)/.071));
   const startX=this.x,startZ=this.z;
   for(let j=0;j<n;j++){
     const x=this.x,z=this.z;
     const dx=this.vx*dt/n,dz=this.vz*dt/n;
     this.x+=dx;this.z+=dz;
     // Opposing edges (a drum against a pillar, for example) can propose
     // incompatible exits. Never use that correction as a source of speed.
     if(!floor.resolve(this,car)||(this.x-x)**2+(this.z-z)**2>(dx*dx+dz*dz)*1.001+1e-12){
       this.x=x;this.z=z;break;
     }
   }
   const dx=this.x-startX,dz=this.z-startZ;
   const length=Math.hypot(dx,dz);
   this.odometer+=length;this.speed=length/Math.max(dt,.0001);
   this.stride+=length/(this.low?.514:quick?1.028:.754);
   this.step=Math.floor(this.stride+.21);
   this.height=damp(this.height,this.low?.78:1.61,12,dt);
   const normal=clamp(this.speed/2.49),phase=Math.PI*this.stride;
   this.eye=this.height+motion*(.016*Math.sin(phase*2-.9)*normal);
   this.lean=damp(this.lean,dz*s+dx*c,10,dt);
   this.roll=motion*(.0041*Math.cos(phase)*normal-.047*this.lean);
   this.fov=59+16*clamp((1.35-aspect)/.92)+motion*2.25*clamp((this.speed-2.49)/2.04);
 }
 stop(){this.vx=this.vz=this.speed=0;}
}
