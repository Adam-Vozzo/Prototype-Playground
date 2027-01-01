import {alloy,cos,ease,fabric,lerp,max,min,mix,nylon,PI,sides,sin,v,type Bind,type Pattern,type Point,type Side,type Strand} from './pattern.ts';
import {twill} from './dye.ts';
import type {Rig} from './rig.ts';

// Height, half span, fore/aft fullness, bias, diagonal break, occlusion.
// Paired panels become one saddle through the rise. Below it the two
// inseams separate and each cuff pools over its own shoe.
const pattern=[
 [82,63,66,10,3,.44],[83,71,73,10,3,.65],[92,74,75,10,4,.87],
 [103,74,76,9,9,1],[121,70,71,8,17,.78],[135,80,82,5,18,1],
 [151,78,81,3,13,.84],[162,68,70,0,8,.69],[182,76,76,-3,-7,1],
 [192,72,72,-3,-9,.91],[218,71,73,-4,-9,1],[292,76,83,-9,-9,1],
 [363,78,85,-9,7,1],[398,78,81,-7,13,.98],[419,74,75,-5,16,.86],
 [433,82,78,-3,15,1],[448,77,75,-2,6,.78],[456,75,75,1,2,.94],
 [470,72,72,3,-10,.79],[482,78,81,4,-13,1],[495,82,84,5,-10,1],
 [512,79,80,6,4,.87],[531,83,85,5,8,1],[557,83,85,4,6,.96],
 [627,87,92,2,2,1],[710,92,102,1,2,1],[753,96,108,-1,7,.93],
 [781,98,110,-3,3,.88],[804,99,114,-6,0,.96],[841,100,121,-9,0,1],
 [883,98,122,-9,0,.96],[932,87,111,-6,0,.87],[968,76,98,-3,0,.61],
 [1000,67,88,-2,0,.41]
];
export function trousers(m:Pattern,r:Rig){
 const c=r.cut;
 const rain=c.id===1,courier=c.id===2,radio=c.id===3,race=c.id===4;
 const centers:number[][]=[];
 for(const leg of r.legs){
  const {thigh,shin,s}=leg;
  const at=(t:number,j:number,face:Side,pad=0)=>{
   const [y,w,d,bias,wave]=pattern[j];
   const rise=ease(781,879,y);
   const u=t*PI;
   const inner=sin(u);
   const sway=.81*cos(u)+face*.72*sin(2*u+s*.33)*inner;
   const ripple=sin(6*u+.011*y+s*.7)+.7*sin(3*u+.021*y+s*.73);
   const looseness=rain?4:courier?-11*ease(610,118,y):radio?10*ease(478,117,y):race?-8:0;
   const fullness=((2.6+2.5*ease(350,80,y))*ripple*(race?.48:1)+looseness)*(1-ease(700,781,y));
   const width=(w+fullness+pad)*c.hip/98;
   const dx=t===0&&y>=781?0:lerp(c.hip-width*cos(u),(c.hip+width)*sin(.5*u),rise);
   const dz=lerp(inner,cos(.5*u),rise)*(d+fullness+pad);
   const drape=ease(151,84,y)*inner*(courier?.09:1);
   const cropped=courier?85*ease(310,82,y):0;
   return v(s*dx,y+cropped+sway*wave*(race?.57:courier?.64:1)+(face>0?29:6)*drape,bias+face*(dz+15*drape));
  };
  const weight=(t:number,j:number):Bind=>{
   const [y]=pattern[j];
   if(y<610)return mix(shin,thigh,ease(439,555,y));
   return mix(thigh,r.hips,max(ease(801,930,y),ease(697,781,y)*(1-ease(.01,.57,t))));
  };
  const panels:number[][][]=[];
  for(const face of sides){
   const grid=m.grid(12,pattern.length-1,(i,j)=>{
    const t=i/12,[y,,,,,shade]=pattern[j];
    const crease=(.86+.14*ease(.01,.44,t))*(1-.14*ease(.88,1,t));
    const seam=i===12?.69:1;
    return m.put(at(t,j,face),c.pants,weight(t,j),rain?nylon:fabric,shade*crease*seam,twill(t,1-(y-82)/918));
   // Keep every height under the reflective ankle bands and the white
   // outseam. A long chord through a fold would cover the raised trim.
   },s!==face,false,race||rain?'across':'both');
   panels.push(grid);
   m.grid(12,2,(i,j)=>{
    const p=at(i/12,0,face,-j*15);
    p.y+=j*4;
    return m.put(p,c.pants,shin,fabric,.38);
   },s===face);
   centers.push(grid.map(row=>row[0]));
   if(race){
    m.grid(2,30,(i,j)=>{
     const t=(i+10)/12;
     return m.put(at(t,j+1,face,2),c.shell,weight(t,j+1),nylon,pattern[j+1][5]*.93,twill(i/2,j/30));
    },s!==face);
    m.grid(1,28,(i,j)=>{
     const t=(9.38+i*.28)/12;
     return m.put(at(t,j+2,face,3.1),c.tape,weight(t,j+2),nylon,.85);
    },s!==face);
   }
   if(courier||rain){
    const low=rain?9:1,high=rain?10:4;
    m.grid(12,high-low,(i,j)=>{
     const p=at(i/12,low+j,face,courier?5:1.8);
     return m.put(p,rain?c.tape:c.stitch,shin,fabric,j?.93:.68,twill(i/12,j/(high-low)));
    },s!==face);
   }
   // Reinforced, turned double-knee facing. Stitching follows the cloth
   // contour through the knee bend instead of hanging off the front.
   if(face===1&&!race&&!radio){
    const low=13,high=24;
    m.grid(7,high-low,(i,j)=>{
     const t=(i+2)/12;
     const p=at(t,j+low,face,1.8);
     return m.put(p,c.pants,weight(t,j+low),fabric,pattern[j+low][5]*1.12,twill(t,j/(high-low)));
    },s<0,false,'both');
    for(const i of [2,9]){
     const path:Strand[]=[];
     for(let j=low;j<=high;j++)path.push([at(i/12,j,face,2.4),1.15]);
     m.sweep(path,v(1),c.stitch,k=>weight(i/12,k+low),fabric,4);
    }
   }
  }
  const [rear,front]=panels;
  for(let j=0;j<pattern.length;j++){
   m.join(rear[j][12],front[j][12]);
   if(pattern[j][0]<781)m.join(rear[j][0],front[j][0]);
  }
  // The thigh pocket wraps over the outseam. Fold the cut back around its
  // opening so it still has a side when seen over the bonnet of the car.
  if(s<0&&c.id===0){
   const where=(i:number,j:number,pad=10)=>{
    const row=24+j;
    const front=i<3;
    const edge=front?i+9:15-i;
    return at(edge/12,row,front?1:-1,pad);
   };
   m.grid(8,6,(i,j)=>{
    const t=max(0,min(6,i-1)),k=max(0,min(4,j-1));
    const edge=!i||i===8||!j||j===6;
    const p=where(t,k,edge?-1:10);
    p.z+=!i?2.5:i===8?-2.5:0;p.y+=!j?-2.5:j===6?2.5:0;
    return m.put(p,c.pants,weight(.9,k+24),fabric,edge?.7:1.24,twill(i/8,j/6));
   },s<0);
   m.grid(6,2,(i,j)=>{
    const p=where(i,min(4,3+j),j===2?5:14);
    if(!j)p.y-=11-2.5*i;
    if(j===2)p.y+=5;
    return m.put(p,c.pants,weight(.9,min(28,27+j)),fabric,j?.98:.64);
   },s<0);
   const button=where(3,3,15);
   m.sweep([[button,4],[button.clone().add(v(-3)),4]],v(0,1),0xb0a284,thigh,alloy,6);
   const anchor=at(.76,30,1,5);
   const clip:Strand[]=[];
   for(let j=0;j<=14;j++){
    const t=j*PI/7;
    clip.push([anchor.clone().add(v(9*cos(t),22*sin(t),10*cos(t))),3]);
   }
   m.sweep(clip,v(-1,0,1),c.accent,r.hips,alloy,5);
   const loop:[Point,Point][]=[];
   for(const [y,gap] of [[16,0],[24,5],[37,5],[55,-4]]){
    const q=anchor.clone().add(v(-7-gap,y,gap-7));
    loop.push([q,q.clone().add(v(14,0,14))]);
   }
   m.strip(loop,c.yoke,r.hips,nylon);
   const joint=anchor.clone().add(v(0,-19,0));
   r.rest[r.tab].copy(joint);
   r.bones[r.tab].position.copy(joint).sub(r.rest[r.hips]);
   const tag:[Point,Point][]=[];
   for(let j=0;j<5;j++){
    const d=4-j;
    const q=joint.clone().add(v(-6-6*d,-26*d,-5+4*d));
    tag.push([q,q.clone().add(v(12,-1,10))]);
   }
   m.strip(tag,c.shell,r.tab,nylon);
   m.strip(tag,c.lining,r.tab,nylon,true);
  }
 }
 for(let j=27;j<pattern.length;j++){
  m.join(centers[0][j],centers[2][j]);
  m.join(centers[1][j],centers[3][j]);
 }
}
