import { spur } from '../freeway/spur.ts';
import { Vector3 } from 'three';
import type { Link } from '../freeway/layout/index.ts';
import type { Navigation } from '../freeway/navigation.ts';
import { mint, paper, type Ink } from './ink.ts';

type Track={link:Link,path:Path2D,points:Float32Array,nearest:number,y:number};
type Span={track:Track,x:number,z:number,y:number};
const tile=960,span=360,step=24;
const key=(x:number,z:number)=>x*1024+z;

/** A compact index of world-space paths, built only on the first freeway
 * drive. Bins use span midpoints, so the query includes half a span of
 * margin. Stroke each visible carriageway once to keep the joins seamless. */
export function chart(links:readonly Link[],places:Navigation['places']){
  const bins=new Map<number,Span[]>();
  const visible:Track[]=[];
  const point=new Vector3();
  const pins=places.map(place=>{
    const {x,z}=links[place.link].at(place.s,0,0,point);
    return {place,x,z};
  });
  const tracks=links.map(link=>{
    const path=new Path2D(),points=new Float32Array(2*(Math.ceil(link.length/step)+1));
    for(let i=0;i<points.length;i+=2){
      link.at(Math.min(i*step*.5,link.length),0,0,point);
      points[i]=point.x;points[i+1]=point.z;
      path.lineTo(point.x,point.z);
    }
    const track={link,points,path,nearest:Infinity,y:0};
    for(let s=0;s<link.length;s+=span){
      const {x,y,z}=link.at(Math.min(s+span*.5,link.length),0,0,point);
      const k=key(Math.floor(x/tile),Math.floor(z/tile));
      let group=bins.get(k);
      if(!group)bins.set(k,group=[]);
      group.push({track,x,y,z});
    }
    return track;
  });

  function draw(c:Ink,nav:Navigation,origin:Vector3,scale:number){
    const reach=127/scale+span*.5;
    for(const road of visible)road.nearest=Infinity;
    visible.length=0;
    for(let i=Math.floor((origin.x-reach)/tile);i<=Math.floor((origin.x+reach)/tile);i++){
      for(let j=Math.floor((origin.z-reach)/tile);j<=Math.floor((origin.z+reach)/tile);j++){
        const group=bins.get(key(i,j));
        if(!group)continue;
        for(const p of group){
          const x=origin.x-p.x,z=origin.z-p.z,dist=x*x+z*z;
          if(dist>reach*reach||dist>=p.track.nearest)continue;
          if(p.track.nearest===Infinity)visible.push(p.track);
          p.track.nearest=dist;p.track.y=p.y;
        }
      }
    }
    // Higher flyovers get a casing that interrupts the lower road. Never
    // imply a turn across two decks just because they overlap in plan.
    visible.sort((a,b)=>a.y-b.y);
    for(const p of visible){
      const id=p.link.id,here=id===nav.link.id,branch=nav.link.next.includes(id);
      c.lineWidth=(here?9:7)/scale;c.strokeStyle='#030a13';c.stroke(p.path);
      c.lineWidth=(here?5:branch?4.3:3.2)/scale;
      c.strokeStyle=here?paper:branch?'#d1dedf':nav.visited[id]?'#a7bcc7':'#647d91';
      c.stroke(p.path);
    }
    if(!nav.target||!nav.path.length)return;
    // A target behind us may make a lap. Trim both copies of the same road
    // independently, and never paint a shortcut across the gap between them.
    let left=reach*1.5;
    c.beginPath();
    for(let i=0;i<nav.path.length&&left>0;i++){
      const part=nav.steps?.[i];
      const track=tracks[nav.path[i]];
      if(!track)continue;
      const {link,points}=track,from=i===0?nav.s:part?.from??0;
      const end=part?.to??(i===nav.path.length-1?nav.target.s:link.length);
      const dir=from<=end?1:-1;
      const travel=Math.min(Math.abs(end-from),left),to=from+travel*dir;
      link.at(from,0,0,point);
      if(i&&(nav.path[i-1]===spur.road||link.id===spur.road||nav.steps?.[i-1].turn))c.lineTo(point.x,point.z);
      else c.moveTo(point.x,point.z);
      const first=dir>0?Math.floor(from/step)+1:Math.ceil(from/step)-1;
      for(let j=first;dir*(to-j*step)>0;j+=dir)c.lineTo(points[2*j],points[2*j+1]);
      link.at(to,0,0,point);c.lineTo(point.x,point.z);
      left-=travel;
    }
    c.strokeStyle='#082b2c';c.lineWidth=10/scale;c.stroke();
    c.strokeStyle=mint;c.lineWidth=5.7/scale;c.stroke();
  }
  return {links,pins,draw};
}
