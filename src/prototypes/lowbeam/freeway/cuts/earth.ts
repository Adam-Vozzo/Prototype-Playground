import * as T from 'three';
import {rockArmour} from './revetment.ts';
import type {Blocks} from '../city/blocks.ts';
import type {Parcels} from '../city/parcels.ts';
import {randomStream} from '../../route.ts';
import {seaLevel} from '../view.ts';
import {approachLength,centre,cuts,grade,position,rim,type Cut} from './survey.ts';

// Share the survey with the city generator. A Tern ridge can run well
// outside the reach of the ordinary motorway cutting. Nothing in a tree
// line, vent building or wing wall should sprout a second shop or beacon.
export function reserveBanks(sites:Parcels){
  for(const c of cuts){
    const run=approachLength(c);
    for(let s=c.start-run;s<c.end+run+24;s+=24){
      const p=position(c,s,0,0);
      const wide=c.kind==='forest'?c.span*.84:c.kind==='bay'?40:c.span*.8;
      const w=20+2*wide;
      sites.reserve(p.x,p.z,w,w);
    }
  }
}

const shoulders=[0,1.5,3,5,8,12,17,23,32,44,59,77,98,120,146,176,218] as const;
const edge=12.5;
export function sideFront(c:Cut,s:number){
  const d=Math.max(0,c.start-s,s-c.end);
  return edge+Math.min(d,approachLength(c))*(c.kind==='forest'?.22:.125);
}

// A single indexed surface for both crowns. Outside the headwall the two
// banks continue as separate cuts. Force shared samples at the brow, base
// and sill, where a long triangle would otherwise cut across a portal.
export function banks(c:Cut,city:Blocks){
  const points:number[]=[],tone:number[]=[],tri:number[]=[];
  const pine=c.kind==='forest',wet=c.kind==='bay',marsh=c.kind==='marsh';
  const cultivated=c.kind==='quay'||c.kind==='park'||c.kind==='freight';
  const fill=marsh||pine?1:cultivated?.74:wet?.06:.32;
  const rng=randomStream(c.id*4157+613);
  const run=approachLength(c);
  const stations:number[]=[];
  const add=(a:number,b:number,step:number)=>{
    const n=Math.ceil((b-a)/step);
    for(let i=0;i<n;i++)stations.push(a+(b-a)*i/n);
  };
  add(c.start-run,c.start,3);
  add(c.start,c.start+44,2.75);
  add(c.start+44,c.end-44,pine?7:10);
  add(c.end-44,c.end,2.75);
  add(c.end,c.end+run,3);stations.push(c.end+run);
  const offsets=shoulders.filter(t=>t<=c.span*1.25+6);
  const wings=[...offsets].reverse().map(t=>-t-edge);
  const across=[...wings,-8,-3.6,0,3.6,8,...offsets.map(t=>t+edge)];
  const n=across.length;
  const first=wings.length-1,last=n-1-first;
  for(const s of stations){
    const f=c.link.frame(s),y=f.p.y;
    const h=rim(c,s),distance=Math.min(s-c.start,c.end-s);
    const indoors=distance>=0;
    const base=points.length/3;
    const cut=sideFront(c,s);
    const strip=new T.Vector3();
    for(let i=0;i<n;i++){
      const x=across[i];
      const outside=i<=first||i>=last;
      const sign=x<0?-1:1;
      // The inner edge is a surveyed line. Rock and scrub farther out have
      // irregular profiles so a tilted camera never reveals a regular grid.
      const maxJitter=outside?Math.max(0,Math.min(1,(Math.abs(x)-edge)*.17)):0;
      const at=(outside?x+sign*(cut-edge):x)+(rng()-.5)*maxJitter*1.16;
      const q=grade(c,s,at,h,y);
      const skirt=i===0||i===n-1;
      const face=skirt?Math.min(seaLevel-5-y,-4):q.height;
      const ledge=(rng()-.5)*maxJitter*(pine?1.92:.87);
      const rise=face+ledge;
      strip.copy(f.p).addScaledVector(f.r,at+centre).addScaledVector(f.f,(rng()-.5)*maxJitter*1.8);
      strip.y+=rise;
      points.push(strip.x,strip.y,strip.z);
      const patch=Math.sin(.04*s-.104*at)+Math.cos(.071*s+.169*at);
      const shadow=.74+.22*rng()+.14*patch;
      const rock=outside?q.rock+.1*patch:0;
      tone.push(fill,shadow,rock);
      const id=base+i;
      if(base&&i&&(outside&&i!==last||indoors&&s!==c.start)){
        tri.push(id-(n+4)-1,id-(n+4),id-1,id-(n+4),id,id-1);
      }
      if(!outside||skirt||strip.y<seaLevel+2.3||distance< -run*.61||wet)continue;
      const close=distance<31;
      if(cultivated&&Math.abs(x)<19||!pine&&!marsh&&Math.abs(x)>28)continue;
      // Root placement uses the actual mesh vertices. Clustered evergreens
      // silhouette the two northern cuts. Low salt shrubs bind the flats.
      const cover=close?.42:pine?.26:marsh?.19:.09;
      if(rng()>cover*(1+.45*patch)||Math.abs(x)<15)continue;
      const scrub=marsh||!pine||rng()<.38;
      const height=(scrub?3.5:11)*(.47+.79*rng());
      const width=Math.min(Math.abs(x)-11.7,height*(scrub?.58:.24));
      city.tree(strip.x,strip.y-.24,strip.z,height,width,(scrub?4:0)+Math.floor(rng()*4),
        scrub?0:height*(.11+.15*rng()),.74+rng()*.41);
    }
    // End the wing with a vertical retaining face. Twin concrete copings
    // track the first 24 m, and exposed basalt takes over down the cut.
    for(const [i,side] of [[first,-1],[last,1]]){
      const id=(base+i)*3;
      const p=points.length/3;
      const inner=position(c,s,side*cut,-Math.max(12,13+y));
      points.push(inner.x,inner.y,inner.z,points[id],points[id+1],points[id+2]);
      tone.push(0,.4,1,.08,.71,1);
      if(base&&(distance<0||s===c.start)){
        const back=p-(n+4);
        tri.push(back,p,p+1,back,p+1,back+1);
      }
    }
  }
  if(wet)rockArmour(stations.length,n,points,tone,tri);
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
  geo.setAttribute('soil',new T.Float32BufferAttribute(tone,3));
  geo.setIndex(tri);geo.computeVertexNormals();geo.computeBoundingSphere();
  return geo;
}
