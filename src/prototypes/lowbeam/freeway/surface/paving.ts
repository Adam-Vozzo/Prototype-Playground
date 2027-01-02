import { centreLine, type Opening } from '../layout/returns.ts';
import * as T from 'three';
import type { Frame } from '../../route.ts';
import { allLinks, type Link } from '../layout/index.ts';
import { placeSite, vergeWidth } from '../service-sites.ts';
import { divider, plan, roofLights, type Field } from './plan.ts';
import { frameCount } from './atlas.ts';

export type Span = {link:Link; a:number; b:number; steps:number; indoor:boolean; opening?:Opening; station?:number; bay?:boolean};

// Road, girder and barrier all use the same station breaks at each LOD.
// Skipping a row only on the barrier exposes daylight on a tight bend.
export const fineLimit=94,mediumLimit=286;
type Indices=Uint16Array|Uint32Array;
export type Patch={order:Indices;girder:number[]};

// 32 intervals of five samples. A 60 m throat also has 21 pairs of
// inner edges, above and below, that close the slab between the ramps.
// A service span has 14 intervals with 5 through and 6 apron columns.
// Both fit the normal slot, without reserving apron data on every road.
const stride=16, vertices=192, indices=768;
// Sample the two canopy lamp axes and the boundary with the through road.
const apronColumns=[1,.78,6.95/11.2,4.3/11.2,.178,0];
// Place full-width samples directly under both gallery rows with a
// centre sample so the two colours stay distinct in the wet concrete.
const roofColumns=[1,(-roofLights.outer-4.8)/11.2,5.75/11.2,(-roofLights.inner-4.8)/11.2,.167,0];

export function paving(slots:number,field:Field) {
  const road=new T.BufferGeometry();
  const data=new Float32Array(slots*vertices*stride);
  const vbo=new T.InterleavedBuffer(data,stride).setUsage(T.DynamicDrawUsage);
  for (const [name,size,start] of [
    ['position',3,0],['normal',3,3],['uv',2,6],['mark',4,8],['pool',4,12],
  ] as const) road.setAttribute(name,new T.InterleavedBufferAttribute(vbo,size,start));
  const Index=slots*vertices<65535?Uint16Array:Uint32Array;
  const order=new T.BufferAttribute(new Index(slots*indices),1).setUsage(T.DynamicDrawUsage);
  road.setIndex(order);
  road.setDrawRange(0,0);
  const p=new T.Vector3(), left=new T.Vector3(), right=new T.Vector3(), colour=new T.Color();
  let used=0;
  function fill(slot:number, span:Span, frames:Frame[]) {
    const {link,a,b,steps,station,bay,opening}=span, {entry,exit,runs}=plan(link);
    const bore=span.indoor?runs.find(t=>t.indoor&&a>=t.start&&b<=t.end):undefined;
    const place=bay?placeSite(link.id):undefined;
    const plaza=place?.kind==='rest';
    const roof=place?.kind==='garage'||place?.kind==='meet';
    const first=(a+b)*.5<link.length*.5;
    const side=first?entry:exit;
    const common=first?link.prev.length===2:link.next.length===2;
    // Marking codes remain constant on a whole section. A signed distance
    // would interpolate through zero halfway down an unrelated straight.
    const code=side ? side*(first?2:3) : common ? (first?-1:1) : 0;
    const start=slot*vertices;
    const stops:number[]=[];
    let i=start;
    function write(frame:Frame,pos:T.Vector3,s:number,x:number,half:number,d:number,kind:number,cover:number,gap=0) {
      let k=i++*stride;
      const up=frame.u;
      data[k++]=pos.x;data[k++]=pos.y;data[k++]=pos.z;
      data[k++]=up.x;data[k++]=up.y;data[k++]=up.z;
      // The film accepts one road-width strip of reflection coordinates.
      // Give the second pour its own strip. Paint and grain still use
      // the actual metre offset stored in mark.x across that seam.
      data[k++]=kind===7||kind>=9?(x+10.4)*.85:x;data[k++]=s;
      data[k++]=gap;data[k++]=half;data[k++]=d;data[k++]=kind;
      field.sample(frame.p,pos,colour,link,cover>0);
      data[k++]=colour.r;data[k++]=colour.g;data[k++]=colour.b;data[k]=cover;
    }
    const throat=side!==0 && (first?b<=divider+.001:a>=link.length-divider-.001);
    const commonLink=throat?allLinks[(first?link.prev:link.next)[0]]:undefined;
    const mate=commonLink?allLinks[(first?commonLink.next:commonLink.prev)[side===1?1:0]]:undefined;
    const row=station!==undefined?11:mate && side===1?9:5;
    for (let j=0;j<=steps;j++) {
      const s=j===steps?b:a+(b-a)*j/steps;
      const f=frames[j],half=link.half(s),d=first?s:link.length-s,cover=link.enclosure(s);
      const other=mate && !first?mate.length-d:d;
      const extra=station===undefined?0:vergeWidth(link.id,s);
      // In a bore this channel is free. Measure from the nearer mouth
      // and give wet tyres more run after entering than before leaving.
      let gap=bore?-Math.min(s-bore.start,2.25*(bore.end-s),128):0;
      if (mate) {
        link.at(s,side*half,0,left);
        mate.at(other,-side*mate.half(other),0,right);
        gap=left.distanceTo(right)*.5;
      }
      for (let k=-2;k<=2;k++) {
        const x=k===2&&opening?centreLine+.019:half*k*.5;
        p.copy(f.p).addScaledVector(f.r,x);
        if (opening&&k>0) write(f,p,s,x,half,station!==undefined?s-station:d,station!==undefined?bay?8:6:code,
          cover,256+s-opening.start);
        else if (station!==undefined) write(f,p,s,x,half,s-station,bay?8:6,cover,extra);
        else write(f,p,s,x,half,d,code,cover,gap);
      }
      if (station!==undefined) {
        for (const u of bay?roofColumns:apronColumns) {
          const x=-half-u*extra;
          p.copy(f.p).addScaledVector(f.r,x);
          write(f,p,s,x,half+extra,s-station,roof?10:plaza?9.25:bay?9:7,cover,x);
        }
      } else if (mate && side===1) {
        // Join exact surveyed edges. Mirroring a planar wedge here leaves
        // a crack as soon as the two approaches differ in grade or radius.
        const w=gap;
        const q=i;
        write(f,left,s,-w,w,d,first?4:-4,0);
        write(f,right,s,w,w,d,first?4:-4,0);
        link.at(s,half,-1.25,left);
        mate.at(other,-mate.half(other),-1.25,right);
        write(f,left,s,-w,w,d,5,0);
        write(f,right,s,w,w,d,5,0);
        if (first?j===steps:j===0) {
          if (first) stops.push(q,q+1,q+2,q+2,q+1,q+3);
          else stops.push(q,q+2,q+1,q+1,q+2,q+3);
        }
      }
    }
    vbo.addUpdateRange(start*stride,(i-start)*stride);
    vbo.needsUpdate=true;
    function patch(step:number):Patch {
      const columns=step===3?2:1;
      const base=slot*frameCount;
      const indices:number[]=[],girder:number[]=[];
      // Keep both halves of the shared throat at the same resolution,
      // even when the two tile centres fall on different sides of a cut.
      if (throat||opening) step=1;
      for (let j=0;j<steps;j+=step) {
        const next=Math.min(j+step,steps);
        const t=start+j*row,q=start+next*row;
        girder.push(base+j,base+next,1,1);
        for (let k=0;k<4;k+=columns) {
          const l=t+k,r=q+k;
          indices.push(l,l+columns,r,r,l+columns,r+columns);
        }
        if (row===11) {
          for (let k=5;k<10;k+=columns) {
            const l=t+k,r=q+k,w=Math.min(columns,10-k);
            indices.push(l,l+w,r,r,l+w,r+w);
          }
        } else if (row===9) {
          const x=t+5,y=q+5;
          indices.push(x,x+1,y,y,x+1,y+1,x+2,y+2,x+3,x+3,y+2,y+3);
        }
      }
      indices.push(...stops);
      return {order:new Index(indices),girder};
    }
    return [patch(1),patch(2),patch(3)];
  }
  return {road,fill,
    get used(){return used;},
    include(batch:Indices) {
      order.array.set(batch,used);used+=batch.length;
    },
    commit() {
      order.clearUpdateRanges();
      order.addUpdateRange(0,used);
      order.needsUpdate=true;
      road.setDrawRange(0,used);
      used=0;
    }
  };
}
