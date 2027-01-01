import { reverseId, type Link } from '../layout/index.ts';

type Source = { link:Link; s:number; px:number; pz:number };
type Survey = { sources:Source[]; limits:Float32Array[]; paired:boolean };
const surveys=new WeakMap<readonly Link[],Survey>();
const stride=20;

// The same survey is shared by the live drive and all tape checkpoints.
// Work backwards from turns at a comfortable 1.65 m/s² coast/brake, leaving
// room for the driver to notice the bend before reaching its tightest part.
export function survey(links:readonly Link[]):Survey {
  const old=surveys.get(links);
  if (old) return old;
  const paired=!!links[reverseId(0)];
  const sources:Source[]=[];
  const limits=links.map(link=>{
    // Stagger opposing sources in road metres. On a straight the two
    // streams should pass each other without looking like matched pairs.
    const count=Math.max(1,Math.round(link.length/(paired ? 132 : 149)));
    const phase=paired ? ((link.id*17)%11-5)*.032 : 0;
    for (let i=0;i<count;i++) {
      const s=(i+.5+phase)*link.length/count;
      const p=link.at(s);
      sources.push({link,s,px:p.x,pz:p.z});
    }
    const speeds=new Float32Array(Math.ceil(link.length/stride)+1);
    let v=34;
    for (let i=speeds.length-1;i>=0;i--) {
      const k=Math.abs(link.frame(Math.min(link.length,i*stride)).curve);
      v=Math.min(34,Math.sqrt(2.85/k),Math.sqrt(v*v+2*1.65*stride));
      speeds[i]=v;
    }
    return speeds;
  });
  // Continue each braking profile through the seam. A tight bend in
  // either exit should already be visible to a driver on the approach.
  for (const link of links) {
    const speeds=limits[link.id];
    let v=Math.min(...link.next.map(id=>limits[id][0]));
    for(let i=speeds.length-1;i>=0 && v<speeds[i];i--){
      speeds[i]=v;
      v=Math.sqrt(v*v+2*1.65*stride);
    }
  }
  const result={sources,limits,paired};
  surveys.set(links,result);
  return result;
}

// A cold start may include both decks at several nearby interchanges.
// Fill from the eye outward so a capacity limit can't starve the higher
// numbered carriageways. Keep the original order on the single network.
export function entrances(map:Survey,x:number,z:number,min:number,max:number) {
  const range=(p:Source)=>(p.px-x)**2+(p.pz-z)**2;
  const points=map.sources.filter(p=>{
    const r=range(p);
    return r>=min*min && r<=max*max;
  });
  if (map.paired) points.sort((a,b)=>range(a)-range(b));
  return points;
}

export function pace(survey:Survey,link:Link,s:number) {
  const speeds=survey.limits[link.id];
  const i=Math.max(0,Math.min(speeds.length-2,Math.floor(s/stride)));
  return speeds[i]+(speeds[i+1]-speeds[i])*(s/stride-i);
}
