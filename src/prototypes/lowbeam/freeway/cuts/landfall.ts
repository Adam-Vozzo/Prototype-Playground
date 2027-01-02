import * as T from 'three';
import {seaLevel} from '../view.ts';
import type {Blocks} from '../city/blocks.ts';
import {bulkhead,islandWidth,position,rim,serviceDeck,shellEdge,type Cut} from './survey.ts';
import {ventSignals} from './ventilation.ts';

// Along d points under the bay. On the approach the apron is in two
// separate wings. Behind the doors they close over the double tunnel.
// Subdivide the long edges on exactly the same stations as their handrails.
export function courses(run:number){
  const turns=[-54,-45,-24,0,3,29,94,135,158,160,run-14,run];
  const marks=[turns[0]];
  for(let j=1;j<turns.length;j++){
    const a=turns[j-1],b=turns[j],n=Math.ceil((b-a)/6);
    for(let i=1;i<=n;i++)marks.push(a+(b-a)*i/n);
  }
  return marks;
}

export function lamps(run:number){
  return [-46,-23,1,27,53,79,105,131,157,183,209,run-4];
}

// Keep at least a full metre of water over the shell where the outer
// wall ends. The sea renderer can then span the channel continuously.
export function immersed(c:Cut,city:Blocks){
  const points:number[]=[],uv:number[]=[],tri:number[]=[];
  const p=new T.Vector3();
  for(const dir of [1,-1]){
    const at=dir===1?c.start:c.end;
    const run=bulkhead(c,dir);
    const place=(x:number,d:number)=>position(c,at+dir*d,x*dir,0,p);
    const strip=(k:number,a:number[],b:number[],x:number[],y:number[])=>{
      const i=points.length/3;
      for(const [u,d,h] of [a,b,x,y]){
        const v=place(u,d);
        points.push(v.x,h,v.z);
        uv.push(k,u,d);
      }
      tri.push(i,i+1,i+2,i,i+2,i+3);
    };
    const section=(d:number,open=false)=>{
      const s=at+dir*d,top=serviceDeck(d,run);
      const base=place(0,d).y;
      const cap=base+rim(c,s);
      const roof=!open&&d<=run?Math.max(top+.14,cap):cap;
      const width=islandWidth(d,run);
      const floor=Math.min(seaLevel-4,base-2);
      const station=(x:number,y:number)=>[x,d,y];
      const corner=(side:number)=>({
        outer:station(side*width,top),toe:station(side*(width+.82),floor),
        deck:station(side*shellEdge,top),cap:station(side*shellEdge,roof),
        sill:station(side*shellEdge,floor),foot:station(side*shellEdge,Math.min(roof-.15,top-.12))
      });
      return [corner(-1),corner(1)];
    };
    const marks=courses(run),mid=(c.end-c.start)/2;
    let prev=section(marks[0]);
    // Carry the crown under water past the end of both cofferdams.
    for(let n=0;n<2;n++){
      const a=n===0?run:run+2,b=n===0?run+2:mid;
      for(let i=1,total=Math.ceil((b-a)/6);i<=total;i++)marks.push(a+(b-a)*i/total);
    }
    for(const d of marks){
      const next=section(d);
      if(d>0)strip(-2,prev[0].cap,prev[1].cap,next[1].cap,next[0].cap);
      for(const side of [0,1]){
        const a=prev[side],b=next[side];
        if(d>0)strip(-1,a.cap,b.cap,b.foot,a.foot);
        if(d>run)continue;
        if(d===-54){
          strip(-1,b.sill,b.deck,b.outer,b.toe);
          continue;
        }
        strip(dir>0?-3:-4,a.outer,b.outer,b.deck,a.deck);
        strip(-1,a.toe,b.toe,b.outer,a.outer);
        if(d<=0)strip(-1,a.deck,b.deck,b.sill,a.sill);
        if(d===run)strip(-1,b.deck,b.sill,b.toe,b.outer);
      }
      if(d===run)strip(-1,next[0].cap,next[1].cap,next[1].sill,next[0].sill);
      prev=d===run?section(d,true):next;
    }
    // An amber mark on the port edge, cold white on the other. Only the
    // fittings on open water throw a long reflection. Interior task lamps
    // are occluded by the high walls.
    for(const side of [-1,1])for(const d of lamps(run)){
      const edge=islandWidth(d,run),v=place(side*(edge-.58),d);
      const warm=side<0;
      const y=serviceDeck(d,run)+2.16;
      const frame=c.link.frame(at+dir*d);
      const slope=(islandWidth(d+.1,run)-islandWidth(d-.1,run))*5;
      const outward=frame.r.multiplyScalar(dir*side).addScaledVector(frame.f,-slope*dir);
      city.lamp([v.x,y,v.z],warm?[1,.41,.118]:[.25,.76,1],1.42,2.57,true,0,
        Math.atan2(outward.z,outward.x));
    }
    for(const [x,y,z] of ventSignals(dir)){
      const v=place(x,-z);
      city.beacon(v.x,serviceDeck(-z,run)+y,v.z,1+Math.abs(x));
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(points,3));
  g.setAttribute('soil',new T.Float32BufferAttribute(uv,3));
  g.setIndex(tri);g.computeVertexNormals();g.computeBoundingSphere();
  return g;
}
